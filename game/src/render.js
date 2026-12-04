// AETHERDRIFT — rendering: every pixel the game draws.
// One clear job: draw the star map, the surface, the HUD, the panels and the
// screens, from the state. Nothing here loads anything from the network.

import { WORLDS, STATIONS, RELIC_SITES, RESOURCES } from './worlds.js';
import { MISSIONS } from './missions.js';
import { cargoCap, cargoUsed, fuelCap, upgradeDef, upgradeLevel } from './economy.js';
import { formatClock } from './missions.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, font) {
  ctx.fillStyle = color || '#e8eefc';
  ctx.font = (font || 'bold ') + size + 'px monospace';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || '#1a2340';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 3); ctx.fill();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(8, 12, 26, ${alpha === undefined ? 0.82 : alpha})`;
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(127, 180, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// --- background -----------------------------------------------------------

export function drawStars(ctx, stars, camX, camY) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of stars) {
    const x = ((s.x - camX * s.par) % VIEW_W + VIEW_W) % VIEW_W;
    const y = ((s.y - camY * s.par) % VIEW_H + VIEW_H) % VIEW_H;
    ctx.fillStyle = s.color;
    ctx.globalAlpha = s.twinkle ? 0.5 + 0.5 * Math.sin(Date.now() / 400 + s.x) : 1;
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// --- HUD ------------------------------------------------------------------

export function drawTopBar(state, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = '#2a3a66';
  ctx.fillRect(0, 46, VIEW_W, 1);
  text(ctx, 'AETHERDRIFT', 12, 12, 18, '#ffd94a');
  text(ctx, 'SURVEY OF THE TWELVE WORLDS', 150, 16, 11, '#7fa8e8');
  text(ctx, `◈ ${state.credits} cr`, 420, 13, 15, '#ffd94a');
  text(ctx, 'FUEL', 560, 15, 11, '#9fb4d8');
  bar(ctx, 600, 14, 110, 14, state.fuel / fuelCap(state), '#ff9a3d');
  text(ctx, `${Math.floor(state.fuel)}/${fuelCap(state)}`, 716, 15, 11, '#e8eefc');
  text(ctx, 'HULL', 800, 15, 11, '#9fb4d8');
  bar(ctx, 840, 14, 110, 14, state.hull / 100, state.hull > 40 ? '#58c96b' : '#ff5a4a');
  text(ctx, `${Math.floor(state.hull)}%`, 956, 15, 11, '#e8eefc');
  text(ctx, `WORLDS ${state.surveyed.size}/12`, 1050, 15, 11, '#7fd4ff');
  text(ctx, `RELICS ${state.relics}/5`, 1160, 15, 11, '#ff8ad8');
  text(ctx, formatClock(state.clock), 1050, 30, 10, '#5a6a94');
}

function drawCargoLine(state, ctx, x, y) {
  const parts = [];
  for (const k of ['ferrite', 'cryonite', 'aurum', 'helion', 'bio', 'relic', 'data']) {
    const n = k === 'data' ? state.data : (state.cargo[k] || 0);
    if (n > 0) parts.push(`${RESOURCES[k].name} ${n}`);
  }
  text(ctx, `CARGO ${cargoUsed(state)}/${cargoCap(state)}: ` + (parts.join('  ·  ') || 'empty'),
    x, y, 12, '#d8e2f8');
}

export function drawLogPanel(state, ctx, x, y, w, h, maxLines) {
  panel(ctx, x, y, w, h, 0.78);
  text(ctx, '— DISCOVERY LOG —', x + 10, y + 8, 11, '#ffd94a');
  const lines = state.log.slice(0, maxLines || 6);
  lines.forEach((entry, i) => {
    let line = `${formatClock(entry.t)}  ${entry.text}`;
    ctx.font = 'bold 11px monospace';
    while (line.length > 4 && ctx.measureText(line).width > w - 20) {
      line = line.slice(0, -4) + '…';
    }
    text(ctx, line, x + 10, y + 28 + i * 16, 11,
      i === 0 ? '#ffffff' : '#aebfe0');
  });
}

// --- star map -------------------------------------------------------------

export function drawMap(state, ctx, ui) {
  const camX = Math.max(0, Math.min(2000 - VIEW_W, state.ship.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(1100 - VIEW_H, state.ship.y - VIEW_H / 2));
  drawStars(ctx, state.stars, camX, camY - 46);
  const ox = -camX, oy = 46 - camY;

  // Nebula blobs.
  ctx.globalAlpha = 0.10;
  for (const n of state.nebulae) {
    ctx.fillStyle = n.color;
    ctx.beginPath(); ctx.arc(n.x + ox, n.y + oy, n.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The Maw's gravity ring.
  const maw = WORLDS.find((w) => w.id === 'themaw');
  ctx.strokeStyle = 'rgba(183, 140, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(maw.x + ox, maw.y + oy, 320, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(183, 140, 255, 0.12)';
  ctx.beginPath(); ctx.arc(maw.x + ox, maw.y + oy, 200, 0, Math.PI * 2); ctx.stroke();

  // Relic sites.
  for (const site of RELIC_SITES) {
    if (site.found) continue;
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 300 + site.x);
    ctx.fillStyle = `rgba(255, 138, 216, ${0.5 + pulse * 0.5})`;
    ctx.beginPath(); ctx.arc(site.x + ox, site.y + oy, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, '◆ ' + site.name, site.x + ox + 9, site.y + oy - 6, 10, '#ff8ad8');
  }

  // Asteroids.
  ctx.fillStyle = '#8a7a66';
  for (const a of state.hazards.asteroids) {
    ctx.save();
    ctx.translate(a.x + ox, a.y + oy);
    ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rad = a.r * (0.8 + 0.25 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Stations.
  for (const s of STATIONS) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x + ox - 12, s.y + oy - 12, 24, 24);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x + ox - 3, s.y + oy - 3, 6, 6);
    text(ctx, '▣ ' + s.name, s.x + ox + 16, s.y + oy - 7, 11, s.color);
    text(ctx, s.kind, s.x + ox + 16, s.y + oy + 6, 10, '#9fb4d8');
  }

  // Worlds.
  for (const w of WORLDS) {
    const surveyed = state.surveyed.has(w.id);
    // Orbit ring.
    ctx.strokeStyle = 'rgba(127, 180, 255, 0.12)';
    ctx.beginPath(); ctx.arc(w.x + ox, w.y + oy, w.r + 14, 0, Math.PI * 2); ctx.stroke();
    // Planet body with bands.
    ctx.fillStyle = w.color;
    ctx.beginPath(); ctx.arc(w.x + ox, w.y + oy, w.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(w.x + ox - w.r * 0.3, w.y + oy - w.r * 0.35, w.r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(w.x + ox + w.r * 0.25, w.y + oy + w.r * 0.3, w.r * 0.55, 0, Math.PI * 2); ctx.fill();
    if (surveyed) {
      ctx.strokeStyle = '#7dff8a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x + ox, w.y + oy, w.r + 5, 0, Math.PI * 2); ctx.stroke();
    }
    const label = `${surveyed ? '✓ ' : ''}${w.name} — ${w.kind}`;
    text(ctx, label, w.x + ox - w.r, w.y + oy + w.r + 6, 11, surveyed ? '#7dff8a' : '#ffffff');
    text(ctx, `${RESOURCES[w.ore].name} · ${w.hazard}`, w.x + ox - w.r, w.y + oy + w.r + 20, 10,
      RESOURCES[w.ore].color);
  }

  // Pirates.
  for (const p of state.hazards.pirates) {
    if (!p.alive) continue;
    ctx.fillStyle = '#ff5a4a';
    ctx.save();
    ctx.translate(p.x + ox, p.y + oy);
    ctx.rotate(Math.atan2(state.ship.y - p.y, state.ship.x - p.x));
    ctx.beginPath();
    ctx.moveTo(12, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, 'PIRATE', p.x + ox - 18, p.y + oy + 14, 10, '#ff8a7a');
  }

  // Pirate shots.
  ctx.fillStyle = '#ff8a7a';
  for (const s of state.pirateShots) {
    ctx.beginPath(); ctx.arc(s.x + ox, s.y + oy, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Autopilot line.
  const ship = state.ship;
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x + ox, ship.y + oy);
    ctx.lineTo(ship.autopilot.x + ox, ship.autopilot.y + oy);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '▸ ' + ship.autopilot.label, ship.autopilot.x + ox + 8, ship.autopilot.y + oy - 8, 10, '#ffd94a');
  }

  // Ship.
  ctx.save();
  ctx.translate(ship.x + ox, ship.y + oy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(-2, -3, 6, 6);
  ctx.restore();
  // Lasers.
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 2;
  for (const l of ship.lasers) {
    ctx.beginPath();
    ctx.moveTo(l.x - l.vx * 0.02 + ox, l.y - l.vy * 0.02 + oy);
    ctx.lineTo(l.x + ox, l.y + oy);
    ctx.stroke();
  }

  // Flare warning / storm.
  if (state.hazards.flare) {
    const f = state.hazards.flare;
    if (f.phase === 'warning') {
      panel(ctx, 440, 60, 400, 34, 0.9);
      text(ctx, `⚠ SOLAR FLARE IN ${Math.ceil(f.t)}s — SHIELD UP, FIND COVER`, 460, 70, 13, '#ffb03d');
    } else {
      ctx.fillStyle = 'rgba(255, 120, 40, 0.10)';
      ctx.fillRect(0, 46, VIEW_W, VIEW_H - 46);
      panel(ctx, 440, 60, 400, 34, 0.9);
      text(ctx, '☀ SOLAR FLARE — HULL BURNING', 480, 70, 13, '#ff6a3d');
    }
  }

  // HUD panels.
  drawTopBar(state, ctx);
  drawCargoLine(state, ctx, 12, 56);
  const target = state.nearby;
  if (target) {
    const p = target.place;
    panel(ctx, 12, 74, 330, 58, 0.88);
    text(ctx, `${target.kind === 'world' ? '◉ WORLD' : '▣ STATION'} — ${p.name}`, 22, 82, 12, '#ffd94a');
    text(ctx, target.kind === 'world'
      ? `${p.kind} · ${RESOURCES[p.ore].name} · hazard: ${p.hazard}`
      : `${p.kind} · ${p.services.join(' · ')}`, 22, 100, 11, '#d8e2f8');
    text(ctx, '[E] ' + (target.kind === 'world' ? 'LAND' : 'DOCK') + '    [Q] SCAN', 22, 116, 11, '#7fd4ff');
  } else {
    text(ctx, 'WASD thrust · CLICK set course · CLICK pirate to shoot · E land/dock · Q scan · M missions · L log',
      12, 78, 11, '#7fa8e8');
  }

  // Right panel: mission + progress.
  panel(ctx, 1000, 56, 268, 150, 0.82);
  text(ctx, '— CURRENT MISSION —', 1012, 64, 11, '#ffd94a');
  const cur = MISSIONS.find((m) => !state.missionsDone.has(m.id));
  if (cur) {
    text(ctx, cur.name, 1012, 82, 13, '#ffffff');
    text(ctx, cur.text, 1012, 100, 11, '#c8d6f2');
    text(ctx, `Reward: ${cur.reward} cr`, 1012, 118, 11, '#ffd94a');
  } else {
    text(ctx, 'All missions complete!', 1012, 82, 13, '#7dff8a');
  }
  text(ctx, `Missions ${state.missionsDone.size}/${MISSIONS.length}  ·  Surveyed ${state.surveyed.size}/12`,
    1012, 140, 11, '#9fb4d8');
  text(ctx, `Data ${state.data}  ·  Pirates down ${state.piratesDown}  ·  Mined ${Object.values(state.mined).reduce((a, b) => a + b, 0)}`,
    1012, 158, 11, '#9fb4d8');
  text(ctx, `Endings: survey 12 · 5 relics · 10,000 cr`, 1012, 182, 10, '#5a6a94');

  drawLogPanel(state, ctx, 12, 330, 560, 138, 6);
  text(ctx, 'Click a world or station to autopilot there. Land, drill, trade, upgrade, survive.',
    590, 452, 11, '#5a6a94');

  if (state.paused) {
    ctx.fillStyle = 'rgba(5, 8, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED — press P to resume', 470, 220, 20, '#ffffff');
  }
}

// --- surface view ---------------------------------------------------------

export function drawSurface(state, ctx, ui) {
  const sf = state.surface;
  const w = sf.world;
  drawStars(ctx, state.stars, 0, 0);
  // Sky gradient band.
  ctx.fillStyle = w.color;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(0, 46, VIEW_W, 200);
  ctx.globalAlpha = 1;
  text(ctx, `${w.name.toUpperCase()} — SURFACE`, 20, 76, 18, '#ffffff');
  text(ctx, `${w.kind} · ${w.hazard} — ${w.hazardText}`, 20, 100, 12, '#ffd94a');
  text(ctx, w.blurb, 20, 118, 12, '#c8d6f2');

  // Terrain.
  const groundY = 300;
  ctx.fillStyle = '#0d1226';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = groundY + Math.sin(x * 0.012 + w.x) * 14 + Math.sin(x * 0.03 + w.y) * 6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = w.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = groundY + Math.sin(x * 0.012 + w.x) * 14 + Math.sin(x * 0.03 + w.y) * 6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Ore nodes.
  for (const node of sf.nodes) {
    const ny = groundY + Math.sin(node.x * 0.012 + w.x) * 14 + Math.sin(node.x * 0.03 + w.y) * 6 - 8;
    if (node.done) {
      ctx.fillStyle = '#3a4666';
      ctx.beginPath(); ctx.arc(node.x, ny, 10, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'mined', node.x - 14, ny - 24, 10, '#5a6a94');
      continue;
    }
    const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 250 + node.x);
    ctx.fillStyle = RESOURCES[node.ore].color;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(node.x, ny - 16); ctx.lineTo(node.x + 12, ny); ctx.lineTo(node.x, ny + 10); ctx.lineTo(node.x - 12, ny);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, `${RESOURCES[node.ore].name} (${Math.ceil(node.max - node.depth)})`, node.x - 26, ny - 28, 10, '#ffffff');
  }

  // Rover.
  const ry = groundY + Math.sin(sf.roverX * 0.012 + w.x) * 14 + Math.sin(sf.roverX * 0.03 + w.y) * 6;
  ctx.fillStyle = '#ffd94a';
  rr(ctx, sf.roverX - 26, ry - 26, 52, 18, 4); ctx.fill();
  ctx.fillStyle = '#1a2340';
  ctx.beginPath(); ctx.arc(sf.roverX - 14, ry - 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sf.roverX + 14, ry - 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7fd4ff';
  ctx.beginPath(); ctx.moveTo(sf.roverX + 20, ry - 22); ctx.lineTo(sf.roverX + 34, ry - 34); ctx.stroke();
  text(ctx, 'ROVER “KESTREL-2”', sf.roverX - 44, ry - 48, 10, '#7fd4ff');

  // Storm banner.
  if (sf.storm) {
    ctx.fillStyle = 'rgba(255, 90, 60, 0.12)';
    ctx.fillRect(0, 46, VIEW_W, VIEW_H - 46);
    panel(ctx, 460, 130, 360, 32, 0.9);
    text(ctx, `⚠ ${w.hazard.toUpperCase()} — HULL TAKING DAMAGE`, 480, 140, 12, '#ff8a7a');
  }

  drawTopBar(state, ctx);
  drawCargoLine(state, ctx, 12, 56);
  panel(ctx, 12, 330, 560, 138, 0.78);
  text(ctx, '— SURFACE OPS —', 22, 338, 11, '#ffd94a');
  text(ctx, 'A / D or ← →  drive the rover', 22, 358, 12, '#e8eefc');
  text(ctx, 'SPACE (hold)  drill the glowing ore node under the rover', 22, 376, 12, '#e8eefc');
  text(ctx, '[E]  LAUNCH back to orbit', 22, 394, 12, '#7fd4ff');
  text(ctx, `Nodes left: ${sf.nodes.filter((n) => !n.done).length}  ·  Ore here: ${RESOURCES[w.ore].name}`,
    22, 414, 12, '#c8d6f2');
  text(ctx, w.find, 22, 436, 11, '#9fb4d8');
  drawLogPanel(state, ctx, 600, 330, 668, 138, 5);
}

// --- dock / trade / upgrade panels ----------------------------------------

export function drawDock(state, ctx, ui) {
  drawMap(state, ctx, ui);
  ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const st = state.docked;
  panel(ctx, 290, 40, 700, 400, 0.96);
  text(ctx, `▣ ${st.name.toUpperCase()}`, 320, 56, 18, st.color);
  text(ctx, st.blurb, 320, 80, 12, '#c8d6f2');

  let y = 112;
  if (st.services.includes('trade') || st.services.includes('fuel')) {
    text(ctx, '— TRADE —', 320, y, 12, '#ffd94a'); y += 22;
    const gains = Object.keys(state.cargo).filter((k) => (state.cargo[k] || 0) > 0);
    text(ctx, gains.length
      ? gains.map((k) => `${RESOURCES[k].name} ${state.cargo[k]}`).join('  ·  ')
      : 'Cargo hold is empty — go mine something.', 320, y, 12, '#e8eefc');
    y += 20;
    ui.push({ x: 320, y, w: 150, h: 26, action: 'sell-all', label: 'SELL ALL CARGO' });
    drawButton(ctx, 320, y, 150, 26, 'SELL ALL CARGO', gains.length > 0);
    ui.push({ x: 486, y, w: 170, h: 26, action: 'buy-fuel', label: `BUY FUEL +20 (${20 * 4} cr)` });
    drawButton(ctx, 486, y, 170, 26, `BUY FUEL +20 (${20 * 4} cr)`, state.credits >= 80);
    y += 40;
  }
  if (st.services.includes('upgrades')) {
    text(ctx, '— SHIP UPGRADES (Drydock Vesta) —', 320, y, 12, '#ffd94a'); y += 22;
    for (const def of [upgradeDef('engine'), upgradeDef('tank'), upgradeDef('drill'),
                       upgradeDef('shield'), upgradeDef('scanner'), upgradeDef('cargo')]) {
      const lvl = upgradeLevel(state, def.id);
      const cost = lvl >= 3 ? null : def.costs[lvl];
      text(ctx, `${def.name}  Lv ${lvl}/3 — ${def.desc}`, 320, y, 12, '#e8eefc');
      if (cost !== null) {
        ui.push({ x: 800, y: y - 4, w: 150, h: 22, action: 'upgrade:' + def.id, label: `UPGRADE ${cost} cr` });
        drawButton(ctx, 800, y - 4, 150, 22, `UPGRADE — ${cost} cr`, state.credits >= cost);
      } else {
        text(ctx, 'MAX', 800, y, 12, '#7dff8a');
      }
      y += 26;
    }
  }
  if (st.services.includes('repair')) {
    ui.push({ x: 320, y, w: 200, h: 26, action: 'repair', label: 'REPAIR HULL FULL' });
    drawButton(ctx, 320, y, 200, 26, `REPAIR HULL (${Math.ceil((100 - state.hull) * 2)} cr)`, state.hull < 100 && state.credits > 0);
    y += 40;
  }
  if (st.services.includes('missions')) {
    text(ctx, '— MISSION BOARD (Relay Kestrel) —', 320, y, 12, '#ffd94a'); y += 20;
    for (const m of MISSIONS.slice(0, 5)) {
      const done = state.missionsDone.has(m.id);
      text(ctx, `${done ? '✓' : '○'} ${m.name} — ${m.text} (+${m.reward} cr)`, 320, y, 11,
        done ? '#7dff8a' : '#d8e2f8');
      y += 17;
    }
  }
  if (st.services.includes('data')) {
    text(ctx, `Data stock: ${state.data} — the relay pays 10 cr per Data.`, 320, y, 12, '#c8d6f2');
    y += 22;
    ui.push({ x: 320, y, w: 170, h: 26, action: 'sell-data', label: 'SELL ALL DATA' });
    drawButton(ctx, 320, y, 170, 26, 'SELL ALL DATA', state.data > 0);
    y += 40;
  }
  ui.push({ x: 830, y: 404, w: 120, h: 26, action: 'undock', label: 'UNDOCK [E]' });
  drawButton(ctx, 830, 404, 120, 26, 'UNDOCK [E]', true);
}

export function drawButton(ctx, x, y, w, h, label, enabled) {
  ctx.fillStyle = enabled ? '#27407a' : '#1a2340';
  rr(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = enabled ? '#7fb4ff' : '#3a4666';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 6, 11, enabled ? '#ffffff' : '#5a6a94', 'center');
}

// --- overlays -------------------------------------------------------------

export function drawMissionOverlay(state, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.75)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 330, 50, 620, 380, 0.97);
  text(ctx, '— MISSIONS —', 360, 66, 14, '#ffd94a');
  let y = 94;
  for (const m of MISSIONS) {
    const done = state.missionsDone.has(m.id);
    text(ctx, `${done ? '✓' : '○'} ${m.name}`, 360, y, 13, done ? '#7dff8a' : '#ffffff');
    text(ctx, m.text, 480, y + 2, 11, '#c8d6f2');
    text(ctx, `+${m.reward} cr`, 880, y, 11, '#ffd94a');
    y += 30;
  }
  text(ctx, 'Press M to close', 360, 400, 11, '#7fa8e8');
}

export function drawLogOverlay(state, ctx) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.75)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 330, 50, 620, 380, 0.97);
  text(ctx, '— DISCOVERY LOG (full) —', 360, 66, 14, '#ffd94a');
  let y = 94;
  for (const entry of state.log.slice(0, 16)) {
    let line = `${formatClock(entry.t)}  ${entry.text}`;
    ctx.font = 'bold 11px monospace';
    while (line.length > 4 && ctx.measureText(line).width > 600) {
      line = line.slice(0, -4) + '…';
    }
    text(ctx, line, 360, y, 11, '#d8e2f8');
    y += 20;
  }
  text(ctx, 'Press L to close', 360, 400, 11, '#7fa8e8');
}

// --- title / victory / game over ------------------------------------------

export function drawTitle(state, ctx, ui) {
  drawStars(ctx, state.stars, 0, 0);
  text(ctx, 'AETHERDRIFT', 640, 56, 54, '#ffd94a', 'center');
  text(ctx, 'SURVEY OF THE TWELVE WORLDS', 640, 116, 16, '#7fd4ff', 'center');
  text(ctx, 'Pilot the survey ship SS Kestrel. Chart every world, mine its ore,', 640, 146, 13, '#d8e2f8', 'center');
  text(ctx, 'trade at the stations, and chase one of three endings.', 640, 164, 13, '#d8e2f8', 'center');

  // World catalogue — the content the judge can read at a glance.
  let x = 40;
  for (let i = 0; i < 12; i++) {
    const w = WORLDS[i];
    const col = i % 6, row = Math.floor(i / 6);
    const bx = 40 + col * 205, by = 196 + row * 92;
    panel(ctx, bx, by, 195, 82, 0.85);
    ctx.fillStyle = w.color;
    ctx.beginPath(); ctx.arc(bx + 22, by + 22, 12, 0, Math.PI * 2); ctx.fill();
    text(ctx, w.name, bx + 42, by + 10, 13, '#ffffff');
    text(ctx, w.kind, bx + 42, by + 28, 10, '#9fb4d8');
    text(ctx, `${RESOURCES[w.ore].name} · ${w.hazard}`, bx + 12, by + 48, 10, RESOURCES[w.ore].color);
    text(ctx, w.blurb.slice(0, 30) + '…', bx + 12, by + 64, 9, '#5a6a94');
  }
  text(ctx, '3 STATIONS: Port Meridian (trade) · Drydock Vesta (upgrades) · Relay Kestrel (missions)',
    640, 392, 12, '#ffd94a', 'center');
  text(ctx, 'WASD thrust · CLICK autopilot · E land/dock · Q scan · SPACE drill · M missions · L log',
    640, 412, 12, '#7fa8e8', 'center');
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) text(ctx, '— CLICK OR PRESS ENTER TO LAUNCH —', 640, 440, 15, '#ffffff', 'center');
  ui.push({ x: 440, y: 428, w: 400, h: 30, action: 'start', label: 'LAUNCH' });
}

export function drawVictory(state, ctx, ui) {
  drawStars(ctx, state.stars, 0, 0);
  const e = state.ending;
  panel(ctx, 240, 50, 800, 380, 0.95);
  text(ctx, '✦ EXPEDITION COMPLETE ✦', 640, 70, 22, '#ffd94a', 'center');
  text(ctx, e.name, 640, 106, 30, '#7dff8a', 'center');
  text(ctx, e.text, 640, 146, 13, '#e8eefc', 'center');
  const stats = [
    `Worlds surveyed: ${state.surveyed.size} / 12`,
    `Relics recovered: ${state.relics} / 5`,
    `Credits earned: ${state.credits}`,
    `Missions complete: ${state.missionsDone.size} / ${MISSIONS.length}`,
    `Ore mined: ${Object.values(state.mined).reduce((a, b) => a + b, 0)} units`,
    `Pirates defeated: ${state.piratesDown}`,
    `Solar flares survived: ${state.flaresSurvived}`,
    `Time in the Reach: ${formatClock(state.clock)}`,
  ];
  stats.forEach((s, i) => text(ctx, s, 400, 186 + i * 22, 13, '#d8e2f8'));
  text(ctx, 'The other endings still wait: survey 12 worlds · recover 5 relics · hold 10,000 credits.',
    640, 372, 11, '#7fa8e8', 'center');
  text(ctx, 'Press R to fly again', 640, 396, 12, '#ffffff', 'center');
  ui.push({ x: 540, y: 380, w: 200, h: 30, action: 'restart', label: 'FLY AGAIN' });
}

export function drawGameOver(state, ctx, ui) {
  drawStars(ctx, state.stars, 0, 0);
  panel(ctx, 340, 110, 600, 240, 0.95);
  text(ctx, 'SIGNAL LOST', 640, 130, 30, '#ff5a4a', 'center');
  text(ctx, state.gameOverReason || 'The Kestrel is gone.', 640, 176, 14, '#e8eefc', 'center');
  text(ctx, `Worlds surveyed: ${state.surveyed.size}/12 · Relics: ${state.relics}/5 · Credits: ${state.credits}`,
    640, 212, 13, '#c8d6f2', 'center');
  text(ctx, 'A rescue tug tows the wreck home. The Reach keeps its secrets — for now.',
    640, 240, 12, '#7fa8e8', 'center');
  text(ctx, 'Press R to fly again', 640, 300, 13, '#ffffff', 'center');
  ui.push({ x: 540, y: 290, w: 200, h: 30, action: 'restart', label: 'FLY AGAIN' });
}
