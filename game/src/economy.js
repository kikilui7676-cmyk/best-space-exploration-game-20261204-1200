// AETHERDRIFT — economy: prices, fuel, upgrades, trade.
// One clear job: everything that turns ore into credits and credits into a
// better ship. Pure functions over the game state where possible.

import { RESOURCES } from './worlds.js';

export const FUEL_PRICE = 4;          // credits per unit of fuel
export const FUEL_TANK_BASE = 100;    // base fuel capacity
export const CARGO_BASE = 40;         // base cargo capacity (ore units)
export const REPAIR_PRICE = 2;        // credits per hull point

// Six upgrade tracks, three levels each. Cost rises per level.
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine', desc: '+35% thrust per level', costs: [80, 200, 420],
    apply: (lvl) => 1 + 0.35 * lvl },
  { id: 'tank', name: 'Fuel Tank', desc: '+60 fuel capacity per level', costs: [60, 150, 320],
    apply: (lvl) => FUEL_TANK_BASE + 60 * lvl },
  { id: 'drill', name: 'Drill Rig', desc: '+50% mining speed per level', costs: [70, 170, 380],
    apply: (lvl) => 1 + 0.5 * lvl },
  { id: 'shield', name: 'Shield Array', desc: '-25% hazard damage per level', costs: [90, 220, 460],
    apply: (lvl) => Math.max(0.25, 1 - 0.25 * lvl) },
  { id: 'scanner', name: 'Deep Scanner', desc: '+scan range, +data per survey', costs: [50, 130, 300],
    apply: (lvl) => 1 + lvl },
  { id: 'cargo', name: 'Cargo Racks', desc: '+30 cargo per level', costs: [55, 140, 310],
    apply: (lvl) => CARGO_BASE + 30 * lvl },
];

export function upgradeDef(id) { return UPGRADES.find((u) => u.id === id); }
export function upgradeLevel(state, id) { return state.upgrades[id] || 0; }
export function upgradeCost(id, lvl) {
  const def = upgradeDef(id);
  return lvl >= 3 ? null : def.costs[lvl];
}
export function buyUpgrade(state, id) {
  const lvl = upgradeLevel(state, id);
  const cost = upgradeCost(id, lvl);
  if (cost === null || state.credits < cost) return false;
  state.credits -= cost;
  state.upgrades[id] = lvl + 1;
  return true;
}

// Prices drift a little per station so trading has a reason to exist.
export function sellPrice(stationId, resKey) {
  const base = RESOURCES[resKey].price;
  const drift = stationId === 'meridian' ? 1.0 : stationId === 'vesta' ? 0.9 : 1.1;
  return Math.max(1, Math.round(base * drift));
}

export function cargoUsed(state) {
  return ['ferrite', 'cryonite', 'aurum', 'helion', 'bio', 'relic']
    .reduce((sum, k) => sum + (state.cargo[k] || 0), 0);
}
export function cargoCap(state) {
  return upgradeDef('cargo').apply(upgradeLevel(state, 'cargo'));
}
export function fuelCap(state) {
  return upgradeDef('tank').apply(upgradeLevel(state, 'tank'));
}
export function thrustFactor(state) {
  return upgradeDef('engine').apply(upgradeLevel(state, 'engine'));
}
export function drillFactor(state) {
  return upgradeDef('drill').apply(upgradeLevel(state, 'drill'));
}
export function hazardFactor(state) {
  return upgradeDef('shield').apply(upgradeLevel(state, 'shield'));
}
export function scanBonus(state) {
  return upgradeDef('scanner').apply(upgradeLevel(state, 'scanner'));
}

export function sellCargo(state, stationId, resKey) {
  const n = state.cargo[resKey] || 0;
  if (n <= 0) return 0;
  const gain = n * sellPrice(stationId, resKey);
  state.cargo[resKey] = 0;
  state.credits += gain;
  return gain;
}
export function sellAllCargo(state, stationId) {
  let total = 0;
  for (const k of Object.keys(state.cargo)) total += sellCargo(state, stationId, k);
  return total;
}
export function buyFuel(state, units) {
  const cap = fuelCap(state);
  const room = cap - state.fuel;
  const n = Math.min(units, room);
  const cost = n * FUEL_PRICE;
  if (n <= 0 || state.credits < cost) return 0;
  state.credits -= cost;
  state.fuel += n;
  return n;
}
export function repairHull(state, points) {
  const missing = 100 - state.hull;
  const n = Math.min(points, missing);
  const cost = n * REPAIR_PRICE;
  if (n <= 0 || state.credits < cost) return 0;
  state.credits -= cost;
  state.hull += n;
  return n;
}
