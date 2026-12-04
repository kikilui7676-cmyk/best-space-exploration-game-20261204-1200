// AETHERDRIFT — ship, rover, pirates, asteroids and solar flares.
// One clear job: everything that moves, collides and damages in the game.

import { clamp, dist, mulberry32, range } from './rng.js';
import { hazardFactor, thrustFactor } from './economy.js';
import { WORLDS, STATIONS, RELIC_SITES, nearestWorld, nearestStation } from './worlds.js';

export const MAP_W = 2000;
export const MAP_H = 1100;

export function newShip() {
  return {
    x: 880, y: 560, vx: 0, vy: 0, angle: -Math.PI / 2,
    autopilot: null, // {x, y, label} or null
    lasers: [],      // {x, y, vx, vy, life}
    mining: 0,       // drill progress 0..1 on current node
  };
}

// Build the moving hazards for a fresh run from a seed.
export function newHazards(seed) {
  const rng = mulberry32(seed);
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    asteroids.push({
      x: range(rng, 80, MAP_W - 80), y: range(rng, 80, MAP_H - 80),
      r: range(rng, 6, 16), vx: range(rng, -8, 8), vy: range(rng, -8, 8),
      rot: range(rng, 0, Math.PI * 2), spin: range(rng, -0.4, 0.4),
    });
  }
  const pirates = [];
  for (let i = 0; i < 3; i++) {
    pirates.push({
      x: range(rng, 300, MAP_W - 300), y: range(rng, 200, MAP_H - 200),
      vx: 0, vy: 0, hp: 3, cooldown: range(rng, 1, 3), alive: true,
    });
  }
  return { asteroids, pirates, flare: null, flareTimer: range(rng, 45, 75) };
}

// Thrust in one of the four directions; burns fuel.
export function thrustShip(state, dx, dy, dt) {
  const ship = state.ship;
  const power = 260 * thrustFactor(state);
  ship.vx += dx * power * dt;
  ship.vy += dy * power * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  const max = 240 * thrustFactor(state);
  if (speed > max) { ship.vx *= max / speed; ship.vy *= max / speed; }
  if (dx || dy) {
    ship.angle = Math.atan2(dy, dx);
    state.fuel = Math.max(0, state.fuel - 2.2 * dt);
  }
}

// Fire a laser from the ship toward a map point.
export function fireLaser(state, tx, ty) {
  const ship = state.ship;
  const a = Math.atan2(ty - ship.y, tx - ship.x);
  ship.lasers.push({ x: ship.x + Math.cos(a) * 18, y: ship.y + Math.sin(a) * 18,
    vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.9 });
  return true;
}

// One simulation step for the ship, hazards and projectiles.
export function stepShip(state, dt, onEvent) {
  const ship = state.ship;

  // Autopilot: steer toward the target, arrive and stop.
  if (ship.autopilot) {
    const t = ship.autopilot;
    const d = dist(ship.x, ship.y, t.x, t.y);
    if (d < 26) { ship.autopilot = null; ship.vx *= 0.2; ship.vy *= 0.2; }
    else {
      const a = Math.atan2(t.y - ship.y, t.x - ship.x);
      thrustShip(state, Math.cos(a), Math.sin(a), dt);
      ship.angle = a;
    }
  }

  // Drag and motion.
  ship.vx *= Math.pow(0.4, dt);
  ship.vy *= Math.pow(0.4, dt);
  ship.x = clamp(ship.x + ship.vx * dt, 20, MAP_W - 20);
  ship.y = clamp(ship.y + ship.vy * dt, 20, MAP_H - 20);

  // The Maw drags the ship inward.
  const maw = WORLDS.find((w) => w.id === 'themaw');
  const dm = dist(ship.x, ship.y, maw.x, maw.y);
  if (dm < 320 && dm > 10) {
    const pull = (1 - dm / 320) * 90;
    ship.vx += ((maw.x - ship.x) / dm) * pull * dt;
    ship.vy += ((maw.y - ship.y) / dm) * pull * dt;
  }

  // Lasers.
  for (const l of ship.lasers) {
    l.x += l.vx * dt; l.y += l.vy * dt; l.life -= dt;
  }
  ship.lasers = ship.lasers.filter((l) => l.life > 0 && l.x > 0 && l.x < MAP_W && l.y > 0 && l.y < MAP_H);

  // Asteroids drift and bounce off the map edge.
  for (const a of state.hazards.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < 10 || a.x > MAP_W - 10) a.vx *= -1;
    if (a.y < 10 || a.y > MAP_H - 10) a.vy *= -1;
    // Ship collision: damage + bounce.
    if (dist(ship.x, ship.y, a.x, a.y) < a.r + 12) {
      state.hull = Math.max(0, state.hull - 6 * hazardFactor(state) * dt * 10);
      const push = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx += Math.cos(push) * 120 * dt * 10;
      ship.vy += Math.sin(push) * 120 * dt * 10;
      onEvent('asteroid');
    }
  }

  // Pirates chase the ship, shoot, and can be shot down.
  for (const p of state.hazards.pirates) {
    if (!p.alive) continue;
    const d = dist(ship.x, ship.y, p.x, p.y);
    const a = Math.atan2(ship.y - p.y, ship.x - p.x);
    if (d < 420) {
      p.vx += Math.cos(a) * 60 * dt; p.vy += Math.sin(a) * 60 * dt;
      p.cooldown -= dt;
      if (p.cooldown <= 0 && d < 300) {
        p.cooldown = 2.2;
        state.pirateShots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: 2 });
        onEvent('pirate-fire');
      }
    }
    p.vx *= Math.pow(0.5, dt); p.vy *= Math.pow(0.5, dt);
    p.x = clamp(p.x + p.vx * dt, 20, MAP_W - 20);
    p.y = clamp(p.y + p.vy * dt, 20, MAP_H - 20);
    // Lasers hit pirates.
    for (const l of ship.lasers) {
      if (dist(l.x, l.y, p.x, p.y) < 16) {
        l.life = 0; p.hp -= 1;
        onEvent('pirate-hit');
        if (p.hp <= 0) {
          p.alive = false;
          state.credits += 25;
          onEvent('pirate-down');
        }
      }
    }
  }

  // Pirate shots travel and can hit the ship.
  for (const s of state.pirateShots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (dist(s.x, s.y, ship.x, ship.y) < 14) {
      s.life = 0;
      state.hull = Math.max(0, state.hull - 8 * hazardFactor(state));
      onEvent('ship-hit');
    }
  }
  state.pirateShots = state.pirateShots.filter((s) => s.life > 0);

  // Solar flares: warning, then a damaging wave across the map.
  const hz = state.hazards;
  if (!hz.flare) {
    hz.flareTimer -= dt;
    if (hz.flareTimer <= 0) {
      hz.flare = { phase: 'warning', t: 3 };
      onEvent('flare-warning');
    }
  } else if (hz.flare.phase === 'warning') {
    hz.flare.t -= dt;
    if (hz.flare.t <= 0) { hz.flare = { phase: 'storm', t: 5 }; onEvent('flare-storm'); }
  } else {
    hz.flare.t -= dt;
    state.hull = Math.max(0, state.hull - 3 * hazardFactor(state) * dt);
    if (hz.flare.t <= 0) {
      hz.flare = null; hz.flareTimer = 50 + Math.random() * 40;
      state.flaresSurvived += 1;
      onEvent('flare-survived');
    }
  }

  // Relic sites: fly close to collect.
  for (const site of RELIC_SITES) {
    if (!site.found && dist(ship.x, ship.y, site.x, site.y) < 34) {
      site.found = true;
      state.relics += 1;
      state.cargo.relic = (state.cargo.relic || 0) + 1;
      onEvent('relic:' + site.id);
    }
  }
}

// What the player can interact with right now (landing / docking / scanning).
export function nearbyTarget(state) {
  const ship = state.ship;
  const w = nearestWorld(ship.x, ship.y, 90);
  if (w) return w;
  const s = nearestStation(ship.x, ship.y, 80);
  if (s) return s;
  return null;
}

// Surface rover state for a landed world.
export function newSurface(world) {
  const rng = mulberry32(world.x * 7 + world.y);
  const nodes = [];
  const n = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    nodes.push({ x: 120 + rng() * 1040, depth: 0, max: 2 + Math.floor(rng() * 3),
      ore: world.ore, done: false });
  }
  return { world, roverX: 640, roverVx: 0, nodes, hazardT: 6 + rng() * 6, storm: false };
}

export function stepSurface(state, dt, keys, onEvent) {
  const sf = state.surface;
  const accel = 500;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) sf.roverVx -= accel * dt;
  if (keys.has('ArrowRight') || keys.has('KeyD')) sf.roverVx += accel * dt;
  sf.roverVx *= Math.pow(0.2, dt);
  sf.roverVx = clamp(sf.roverVx, -260, 260);
  sf.roverX = clamp(sf.roverX + sf.roverVx * dt, 60, 1220);

  // Hazard storms on the surface.
  sf.hazardT -= dt;
  if (sf.hazardT <= 0) {
    sf.storm = !sf.storm;
    sf.hazardT = sf.storm ? 4 : 8 + Math.random() * 6;
    if (sf.storm) onEvent('surface-storm');
  }
  if (sf.storm) {
    state.hull = Math.max(0, state.hull - 2 * hazardFactor(state) * dt);
  }

  // Drilling: hold Space near a node.
  if (keys.has('Space')) {
    for (const node of sf.nodes) {
      if (!node.done && Math.abs(node.x - sf.roverX) < 46) {
        node.depth += dt * (1 + (state.upgrades.drill || 0) * 0.5);
        onEvent('drill');
        if (node.depth >= node.max) {
          node.done = true;
          const ore = node.ore;
          state.cargo[ore] = (state.cargo[ore] || 0) + 1;
          state.mined[ore] = (state.mined[ore] || 0) + 1;
          onEvent('mined:' + ore);
        }
        break;
      }
    }
  }
}
