// AETHERDRIFT — entry point: game state, loop, input, screens and shots.
// One clear job: own the state machine and wire the other modules together.

import { mulberry32, range, clamp } from './rng.js';
import { WORLDS, STATIONS, RESOURCES, RELIC_SITES, nearestWorld, nearestStation } from './worlds.js';
import { buyFuel, buyUpgrade, cargoCap, cargoUsed, fuelCap, repairHull,
  sellAllCargo, sellPrice, upgradeDef, upgradeLevel } from './economy.js';
import { MISSIONS, ENDINGS, addLog, checkEndings, checkMissions, formatClock } from './missions.js';
import { newHazards, newShip, newSurface, stepShip, stepSurface,
  thrustShip, fireLaser, nearbyTarget } from './ship.js';
import { sfx, setSound, soundOn } from './audio.js';
import { VIEW_W, VIEW_H, drawMap, drawSurface, drawDock, drawTitle,
  drawVictory, drawGameOver, drawMissionOverlay, drawLogOverlay } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// --- state -----------------------------------------------------------------

export function newGame(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * VIEW_H,
      size: rng() < 0.85 ? 1 : 2, par: 0.2 + rng() * 0.6,
      color: rng() < 0.7 ? '#ffffff' : rng() < 0.5 ? '#9fc4ff' : '#ffd9a0',
      twinkle: rng() < 0.3 });
  }
  const nebulae = [];
  const nebColors = ['#27407a', '#5a2a6a', '#1a4a3a', '#6a3a1a'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: range(rng, 0, 2000), y: range(rng, 0, 1100),
      r: range(rng, 120, 260), color: nebColors[i % nebColors.length] });
  }
  return {
    seed, screen: 'title', paused: false,
    clock: 0, credits: 120, fuel: 100, hull: 100, data: 0,
    cargo: { ferrite: 0, cryonite: 0, aurum: 0, helion: 0, bio: 0, relic: 0 },
    mined: {}, delivered: {}, upgrades: {},
    surveyed: new Set(), missionsDone: new Set(),
    relics: 0, landedCount: 0, flaresSurvived: 0, piratesDown: 0,
    ship: newShip(), hazards: newHazards(seed),
    pirateShots: [], stars, nebulae,
    surface: null, docked: null, nearby: null,
    log: [], ending: null, gameOverReason: null,
    scanCooldown: 0, drillSoundT: 0,
  };
}

let state = newGame(1);
addLog(state, 'SS Kestrel enters the Aethermoor Reach. Twelve worlds wait.');
addLog(state, 'Port Meridian buys ore. Drydock Vesta sells upgrades.');

// --- events from the simulation -------------------------------------------

// Collision and hit sounds are throttled: a rock grinding the hull for a
// second should thud once, not sixty times.
let lastHitSound = 0;
function throttledHit() {
  const now = performance.now();
  if (now - lastHitSound > 350) { lastHitSound = now; sfx.hit(); }
}

function onEvent(ev) {
  if (ev === 'asteroid') { throttledHit(); }
  else if (ev === 'pirate-fire') { /* distant shot */ }
  else if (ev === 'pirate-hit') { throttledHit(); }
  else if (ev === 'pirate-down') {
    state.piratesDown += 1;
    addLog(state, 'Pirate drone destroyed. Salvage sold for 25 cr.');
    sfx.mission();
  } else if (ev === 'ship-hit') { throttledHit(); }
  else if (ev === 'flare-warning') {
    addLog(state, 'WARNING: solar flare inbound. Shield up!');
    sfx.flare();
  } else if (ev === 'flare-storm') { addLog(state, 'Solar flare hits the Reach. Hull burning.'); }
  else if (ev === 'flare-survived') {
    addLog(state, 'Solar flare survived. The hull holds.');
    sfx.discovery();
  } else if (ev === 'surface-storm') { addLog(state, 'Surface storm on ' + state.surface.world.name + '!'); }
  else if (ev === 'drill') {
    state.drillSoundT -= 1;
    if (state.drillSoundT <= 0) { sfx.mine(); state.drillSoundT = 12; }
  } else if (ev.startsWith('mined:')) {
    const ore = ev.slice(6);
    addLog(state, `Mined 1 ${RESOURCES[ore].name}. Cargo ${cargoUsed(state)}/${cargoCap(state)}.`);
    sfx.pickup();
  } else if (ev.startsWith('relic:')) {
    const site = RELIC_SITES.find((r) => r.id === ev.slice(6));
    if (site) addLog(state, site.text);
    addLog(state, `RELIC RECOVERED (${state.relics}/5). The Reach remembers.`);
    sfx.discovery();
  }
}

// --- actions ---------------------------------------------------------------

function scanWorld(state) {
  if (state.scanCooldown > 0) return;
  const t = nearbyTarget(state);
  if (!t || t.kind !== 'world') { sfx.error(); return; }
  const w = t.place;
  state.scanCooldown = 1.5;
  if (!state.surveyed.has(w.id)) {
    state.surveyed.add(w.id);
    const gain = 2 + (state.upgrades.scanner || 0);
    state.data += gain;
    addLog(state, `SURVEYED ${w.name}: ${w.find} (+${gain} Data)`);
    sfx.scan();
    sfx.discovery();
  } else {
    addLog(state, `${w.name} already surveyed. ${w.blurb}`);
    sfx.scan();
  }
  checkMissions(state, (s, m) => addLog(s, m));
  const ending = checkEndings(state);
  if (ending) { state.ending = ending; state.screen = 'victory'; sfx.mission(); }
}

function landOrDock(state) {
  const t = nearbyTarget(state);
  if (!t) { sfx.error(); return; }
  if (t.kind === 'world') {
    state.surface = newSurface(t.place);
    state.screen = 'surface';
    state.landedCount += 1;
    state.ship.autopilot = null;
    addLog(state, `Landed on ${t.place.name}. Rover deployed. ${t.place.hazardText}`);
    sfx.land();
    checkMissions(state, (s, m) => addLog(s, m));
  } else {
    state.docked = t.place;
    state.screen = 'dock';
    addLog(state, `Docked at ${t.place.name}.`);
    sfx.dock();
  }
}

function launchFromSurface(state) {
  const w = state.surface.world;
  state.surface = null;
  state.screen = 'map';
  addLog(state, `Launched from ${w.name}. Back to the black.`);
  sfx.land();
}

function handleDockAction(state, action) {
  const st = state.docked;
  if (!st) return;
  if (action === 'sell-all') {
    // Ferrite delivered to a station counts toward the Ferrite Run mission.
    state.delivered.ferrite = (state.delivered.ferrite || 0) + (state.cargo.ferrite || 0);
    const gain = sellAllCargo(state, st.id);
    if (gain > 0) {
      addLog(state, `Sold all cargo at ${st.name} for ${gain} cr.`);
      sfx.trade();
    } else sfx.error();
  } else if (action === 'buy-fuel') {
    const n = buyFuel(state, 20);
    if (n > 0) { addLog(state, `Bought ${n} fuel at ${st.name}.`); sfx.trade(); }
    else sfx.error();
  } else if (action === 'repair') {
    const n = repairHull(state, 100);
    if (n > 0) { addLog(state, `Hull repaired +${n} at ${st.name}.`); sfx.trade(); }
    else sfx.error();
  } else if (action === 'sell-data') {
    if (state.data > 0) {
      const gain = state.data * 10;
      addLog(state, `Sold ${state.data} Data at ${st.name} for ${gain} cr.`);
      state.credits += gain; state.data = 0; sfx.trade();
    } else sfx.error();
  } else if (action.startsWith('upgrade:')) {
    const id = action.slice(8);
    if (buyUpgrade(state, id)) {
      addLog(state, `Installed ${upgradeDef(id).name} Lv ${upgradeLevel(state, id)}.`);
      sfx.mission();
    } else sfx.error();
  } else if (action === 'undock') {
    state.docked = null;
    state.screen = 'map';
    sfx.dock();
  }
  // Dock actions can complete missions or reach an ending too.
  checkMissions(state, (s, m) => addLog(s, m));
  const ending = checkEndings(state);
  if (ending) { state.ending = ending; state.screen = 'victory'; sfx.mission(); }
}

// --- input -----------------------------------------------------------------

const keys = new Set();
let uiButtons = [];
let mouse = { x: 0, y: 0, down: false };

function toMapCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const sx = VIEW_W / rect.width, sy = VIEW_H / rect.height;
  return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
}

function worldPointAt(px, py) {
  const camX = clamp(state.ship.x - VIEW_W / 2, 0, 2000 - VIEW_W);
  const camY = clamp(state.ship.y - VIEW_H / 2, 0, 1100 - VIEW_H);
  return { x: px + camX, y: py - 46 + camY };
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Enter' && state.screen === 'title') { state.screen = 'map'; addLog(state, 'Launch! The Kestrel is underway.'); }
  else if (e.code === 'KeyR' && (state.screen === 'victory' || state.screen === 'gameover')) {
    state = newGame(state.seed + 1);
    addLog(state, 'SS Kestrel enters the Aethermoor Reach. Twelve worlds wait.');
  }
  else if (e.code === 'KeyP' && state.screen === 'map') { state.paused = !state.paused; }
  else if (e.code === 'KeyS') { setSound(!soundOn()); addLog(state, soundOn() ? 'Sound on.' : 'Sound off.'); }
  else if (e.code === 'KeyM' && (state.screen === 'map' || state.screen === 'missions')) {
    state.screen = state.screen === 'missions' ? 'map' : 'missions';
  }
  else if (e.code === 'KeyL' && (state.screen === 'map' || state.screen === 'log')) {
    state.screen = state.screen === 'log' ? 'map' : 'log';
  }
  else if (e.code === 'KeyE') {
    if (state.screen === 'map') landOrDock(state);
    else if (state.screen === 'surface') launchFromSurface(state);
    else if (state.screen === 'dock') handleDockAction(state, 'undock');
  }
  else if (e.code === 'KeyQ' && state.screen === 'map') scanWorld(state);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('mousemove', (e) => {
  const p = toMapCoords(e.clientX, e.clientY);
  mouse.x = p.x; mouse.y = p.y;
});
canvas.addEventListener('mousedown', (e) => {
  const p = toMapCoords(e.clientX, e.clientY);
  mouse.down = true;
  // UI buttons first.
  for (const b of uiButtons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.action === 'start') { state.screen = 'map'; addLog(state, 'Launch! The Kestrel is underway.'); }
      else if (b.action === 'restart') { state = newGame(state.seed + 1); addLog(state, 'SS Kestrel enters the Aethermoor Reach. Twelve worlds wait.'); }
      else handleDockAction(state, b.action);
      return;
    }
  }
  if (state.screen === 'title') { state.screen = 'map'; addLog(state, 'Launch! The Kestrel is underway.'); return; }
  if (state.screen !== 'map' || state.paused) return;
  // Click a world/station to autopilot; click a pirate to shoot; else set course.
  const wp = worldPointAt(p.x, p.y);
  for (const pr of state.hazards.pirates) {
    if (pr.alive && Math.hypot(pr.x - wp.x, pr.y - wp.y) < 26) {
      fireLaser(state, wp.x, wp.y); sfx.laser(); return;
    }
  }
  for (const w of WORLDS) {
    if (Math.hypot(w.x - wp.x, w.y - wp.y) < w.r + 18) {
      state.ship.autopilot = { x: w.x, y: w.y - w.r - 40, label: w.name };
      addLog(state, `Course set: ${w.name} (${w.kind}).`);
      return;
    }
  }
  for (const s of STATIONS) {
    if (Math.hypot(s.x - wp.x, s.y - wp.y) < 40) {
      state.ship.autopilot = { x: s.x, y: s.y - 40, label: s.name };
      addLog(state, `Course set: ${s.name}.`);
      return;
    }
  }
  state.ship.autopilot = { x: wp.x, y: wp.y, label: 'waypoint' };
});
window.addEventListener('mouseup', () => { mouse.down = false; });

// --- staged screenshots ----------------------------------------------------
// ?shot=start|play|surface|end&seed=N renders a deterministic, real game
// state through the same code the player sees. No fake images: the game
// itself draws every screenshot.

function applyShot(shot, seed) {
  state = newGame(seed || 1);
  const rng = mulberry32((seed || 1) * 31 + 7);
  if (shot === 'start') {
    state.screen = 'title';
  } else if (shot === 'play') {
    state.screen = 'map';
    state.clock = 754;
    state.credits = 1840;
    state.fuel = 62;
    state.hull = 84;
    state.data = 14;
    state.cargo = { ferrite: 12, cryonite: 8, aurum: 5, helion: 0, bio: 3, relic: 1 };
    state.mined = { ferrite: 18, cryonite: 11, aurum: 6, bio: 3 };
    state.delivered = { ferrite: 20 };
    state.upgrades = { engine: 1, tank: 1, drill: 2, scanner: 1 };
    state.relics = 1;
    state.landedCount = 4;
    state.flaresSurvived = 1;
    state.piratesDown = 1;
    for (const id of ['virelle', 'kargath', 'nymphaea', 'dustfall', 'glaciem', 'thornwood']) {
      state.surveyed.add(id);
    }
    state.missionsDone = new Set(['m1', 'm2', 'm3', 'm5', 'm6']);
    state.ship.x = 700; state.ship.y = 260; state.ship.angle = 0.4;
    state.ship.autopilot = { x: 980, y: 220, label: 'Nymphaea' };
    state.log = [];
    addLog(state, 'SURVEYED Thornwood: A flower that opens only when a ship passes overhead. (+3 Data)');
    addLog(state, 'MISSION COMPLETE — The Derelict (+150 cr)');
    addLog(state, 'RELIC RECOVERED (1/5). The Reach remembers.');
    addLog(state, 'Mined 1 Aurum. Cargo 24/70.');
    addLog(state, 'Pirate drone destroyed. Salvage sold for 25 cr.');
    addLog(state, 'Solar flare survived. The hull holds.');
    addLog(state, 'Docked at Port Meridian.');
    addLog(state, 'Course set: Nymphaea (Ocean world).');
  } else if (shot === 'surface') {
    state.screen = 'surface';
    state.clock = 1180;
    state.credits = 960;
    state.fuel = 48;
    state.hull = 91;
    state.data = 9;
    state.cargo = { ferrite: 6, cryonite: 4, aurum: 3, helion: 0, bio: 0, relic: 0 };
    state.mined = { ferrite: 9, cryonite: 4, aurum: 3 };
    state.upgrades = { drill: 1, engine: 1 };
    state.relics = 0;
    state.landedCount = 3;
    for (const id of ['virelle', 'kargath', 'dustfall']) state.surveyed.add(id);
    state.missionsDone = new Set(['m1', 'm2']);
    state.surface = newSurface(WORLDS.find((w) => w.id === 'kargath'));
    state.surface.roverX = 700;
    state.surface.nodes[0].done = true;
    state.surface.nodes[1].depth = 1.2;
    state.log = [];
    addLog(state, 'Landed on Kargath. Rover deployed. Eruptions rain molten rock; hull takes damage on the surface.');
    addLog(state, 'Mined 1 Aurum. Cargo 13/40.');
    addLog(state, 'Mined 1 Aurum. Cargo 12/40.');
    addLog(state, 'SURVEYED Kargath: A vein of aurum so pure it reads as one solid ingot. (+2 Data)');
    addLog(state, 'Surface storm on Kargath!');
  } else if (shot === 'end') {
    state.screen = 'victory';
    state.clock = 3420;
    state.credits = 10480;
    state.fuel = 88;
    state.hull = 76;
    state.data = 31;
    state.cargo = { ferrite: 4, cryonite: 2, aurum: 1, helion: 2, bio: 1, relic: 1 };
    state.mined = { ferrite: 42, cryonite: 26, aurum: 18, helion: 6, bio: 9 };
    state.upgrades = { engine: 3, tank: 2, drill: 3, shield: 2, scanner: 3, cargo: 2 };
    state.relics = 5;
    state.landedCount = 14;
    state.flaresSurvived = 3;
    state.piratesDown = 3;
    for (const w of WORLDS) state.surveyed.add(w.id);
    for (const m of MISSIONS) state.missionsDone.add(m.id);
    state.ending = ENDINGS[0];
    state.log = [];
    addLog(state, 'SURVEYED The Maw: A Relic: a probe that fell in and came back out, changed. (+5 Data)');
    addLog(state, 'MISSION COMPLETE — Grand Survey (+500 cr)');
    addLog(state, 'RELIC RECOVERED (5/5). The Reach remembers.');
    addLog(state, 'MISSION COMPLETE — Relic Hunter (+300 cr)');
    addLog(state, 'Sold all cargo at Port Meridian for 412 cr.');
    addLog(state, 'Solar flare survived. The hull holds.');
  }
  state.paused = false;
}

// --- main loop --------------------------------------------------------------

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(shot, Number(params.get('seed') || 1));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.screen === 'map' && !state.paused) {
    state.clock += dt;
    state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    const dx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const dy = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    if (dx || dy) { state.ship.autopilot = null; thrustShip(state, dx, dy, dt); if (Math.random() < 0.2) sfx.thrust(); }
    stepShip(state, dt, onEvent);
    state.nearby = nearbyTarget(state);
    checkMissions(state, (s, m) => addLog(s, m));
    const ending = checkEndings(state);
    if (ending) { state.ending = ending; state.screen = 'victory'; sfx.mission(); }
    if (state.hull <= 0) {
      state.gameOverReason = 'Hull integrity zero — the Kestrel broke apart in the dark.';
      state.screen = 'gameover';
    } else if (state.fuel <= 0 && !state.ship.autopilot && Math.hypot(state.ship.vx, state.ship.vy) < 5) {
      // Out of fuel and adrift: a rescue tug costs 100 credits or ends the run.
      if (state.credits >= 100) {
        state.credits -= 100; state.fuel = 40;
        addLog(state, 'Out of fuel — rescue tug refuels you for 100 cr.');
        sfx.error();
      } else {
        state.gameOverReason = 'Out of fuel, out of credits, adrift in the Reach.';
        state.screen = 'gameover';
      }
    }
  } else if (state.screen === 'surface' && !state.paused) {
    state.clock += dt;
    stepSurface(state, dt, keys, onEvent);
    if (state.hull <= 0) {
      state.gameOverReason = 'The rover was lost to the surface of ' + state.surface.world.name + '.';
      state.surface = null;
      state.screen = 'gameover';
    }
  }

  uiButtons = [];
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') drawTitle(state, ctx, uiButtons);
  else if (state.screen === 'map') drawMap(state, ctx, uiButtons);
  else if (state.screen === 'surface') drawSurface(state, ctx, uiButtons);
  else if (state.screen === 'dock') drawDock(state, ctx, uiButtons);
  else if (state.screen === 'missions') { drawMap(state, ctx, uiButtons); drawMissionOverlay(state, ctx); }
  else if (state.screen === 'log') { drawMap(state, ctx, uiButtons); drawLogOverlay(state, ctx); }
  else if (state.screen === 'victory') drawVictory(state, ctx, uiButtons);
  else if (state.screen === 'gameover') drawGameOver(state, ctx, uiButtons);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Fit the 1280x480 canvas to the window while keeping its aspect.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
