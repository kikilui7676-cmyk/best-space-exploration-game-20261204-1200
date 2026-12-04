// AETHERDRIFT — the Reach: every world, station and relic site in the game.
// One clear job: the static catalogue of places. All names, resources and
// hazards are original to this game.

// Resource keys used across the economy.
export const RESOURCES = {
  ferrite: { name: 'Ferrite', color: '#c98a4b', price: 6 },
  cryonite: { name: 'Cryonite', color: '#7fd4ff', price: 14 },
  aurum: { name: 'Aurum', color: '#ffd94a', price: 30 },
  helion: { name: 'Helion-3', color: '#b78cff', price: 22 },
  bio: { name: 'Bio-sample', color: '#7dff8a', price: 18 },
  relic: { name: 'Relic', color: '#ff8ad8', price: 120 },
  data: { name: 'Data', color: '#9fb4d8', price: 10 },
};

// The twelve survey worlds. x/y are map coordinates (0..2000, 0..1100).
export const WORLDS = [
  { id: 'virelle', name: 'Virelle', kind: 'Garden world', color: '#58c96b', r: 34,
    x: 260, y: 300, ore: 'ferrite', yield: 3, hazard: 'Pollen haze',
    hazardText: 'Drifting pollen clouds cut drill speed in half.',
    blurb: 'Meadows of glass-grass under a green sun. First colony candidate.',
    find: 'Glass-grass seeds that hum when the wind crosses them.' },
  { id: 'kargath', name: 'Kargath', kind: 'Volcanic world', color: '#ff6a3d', r: 30,
    x: 620, y: 180, ore: 'aurum', yield: 2, hazard: 'Lava storms',
    hazardText: 'Eruptions rain molten rock; hull takes damage on the surface.',
    blurb: 'Rivers of gold run through black basalt. The ground itself burns.',
    find: 'A vein of aurum so pure it reads as one solid ingot.' },
  { id: 'nymphaea', name: 'Nymphaea', kind: 'Ocean world', color: '#3fa8d8', r: 36,
    x: 980, y: 260, ore: 'cryonite', yield: 3, hazard: 'Deep trenches',
    hazardText: 'Trench ice hides cryonite, but pressure cracks drill bits.',
    blurb: 'One endless sea. Cryonite bergs drift like slow cathedrals.',
    find: 'A cryonite berg carved by currents into a perfect spiral.' },
  { id: 'dustfall', name: 'Dustfall', kind: 'Desert world', color: '#d8b25a', r: 32,
    x: 1330, y: 190, ore: 'ferrite', yield: 4, hazard: 'Dust storms',
    hazardText: 'Static-charged dust blinds the scanner for a while.',
    blurb: 'Dunes of rust-red sand bury the ruins of a first landing.',
    find: 'A buried lander beacon, still blinking after forty years.' },
  { id: 'glaciem', name: 'Glaciem', kind: 'Ice world', color: '#cfe8ff', r: 30,
    x: 1680, y: 300, ore: 'cryonite', yield: 4, hazard: 'Blizzards',
    hazardText: 'White-out blizzards freeze the rover treads.',
    blurb: 'A frozen ocean under aurora skies. The ice sings at dawn.',
    find: 'Ice cores holding bubbles of air from a warmer age.' },
  { id: 'thornwood', name: 'Thornwood', kind: 'Jungle world', color: '#3fae5a', r: 33,
    x: 420, y: 640, ore: 'bio', yield: 3, hazard: 'Spore clouds',
    hazardText: 'Spores clog the air filters; mining slows.',
    blurb: 'A canopy that never ends. Every leaf is a different species.',
    find: 'A flower that opens only when a ship passes overhead.' },
  { id: 'emberdeep', name: 'Emberdeep', kind: 'Magma world', color: '#e03a2a', r: 28,
    x: 780, y: 700, ore: 'aurum', yield: 3, hazard: 'Eruptions',
    hazardText: 'Magma fountains erupt without warning on the surface.',
    blurb: 'The crust is a thin skin over a sea of fire. Aurum pools in cracks.',
    find: 'Aurum that cooled mid-drip into a frozen fountain.' },
  { id: 'hollowstar', name: 'Hollowstar', kind: 'Derelict ring', color: '#9aa7bd', r: 26,
    x: 1120, y: 660, ore: 'relic', yield: 1, hazard: 'Radiation',
    hazardText: 'The dead reactor leaks radiation; hull decays while docked.',
    blurb: 'A ring station, dead for a century. Someone left in a hurry.',
    find: 'A Relic: a star-chart etched on a plate of unknown metal.' },
  { id: 'zephyria', name: 'Zephyria', kind: 'Gas giant', color: '#e8a34a', r: 52,
    x: 1480, y: 620, ore: 'helion', yield: 3, hazard: 'Storm bands',
    hazardText: 'Storm bands toss the ship; autopilot cannot hold course.',
    blurb: 'Bands of amber cloud wider than whole continents. Helion-3 scoops here.',
    find: 'A storm eye that has held its shape for two hundred years.' },
  { id: 'obsidiana', name: 'Obsidiana', kind: 'Dark rock', color: '#5a5f7a', r: 27,
    x: 1820, y: 660, ore: 'aurum', yield: 2, hazard: 'Meteor showers',
    hazardText: 'Meteor showers pepper the surface without warning.',
    blurb: 'A world of black glass, struck by meteors every hour.',
    find: 'A meteor shard that is warm to the touch, years after impact.' },
  { id: 'lumen', name: 'Lumen', kind: 'Crystal world', color: '#8afff0', r: 29,
    x: 240, y: 900, ore: 'cryonite', yield: 3, hazard: 'Resonance',
    hazardText: 'Crystal resonance scrambles the scanner readings.',
    blurb: 'Crystal spires ring like bells in the wind. Light bends oddly here.',
    find: 'A crystal that stores a full day of sunlight and releases it at dusk.' },
  { id: 'themaw', name: 'The Maw', kind: 'Black hole', color: '#1a1030', r: 44,
    x: 1600, y: 920, ore: 'relic', yield: 1, hazard: 'Gravity well',
    hazardText: 'The well drags the ship inward; thrust hard to escape.',
    blurb: 'A black hole wearing a ring of doomed light. Something orbits it.',
    find: 'A Relic: a probe that fell in and came back out, changed.' },
];

// The three stations.
export const STATIONS = [
  { id: 'meridian', name: 'Port Meridian', kind: 'Trade hub', color: '#ffd94a', r: 22,
    x: 880, y: 470, blurb: 'The market of the Reach. Buy fuel, sell ore, hear rumors.',
    services: ['trade', 'fuel'] },
  { id: 'vesta', name: 'Drydock Vesta', kind: 'Shipyard', color: '#ff9a5a', r: 22,
    x: 560, y: 920, blurb: 'Welders, engineers, upgrades. Your ship, only better.',
    services: ['upgrades', 'repair'] },
  { id: 'kestrel', name: 'Relay Kestrel', kind: 'Mission relay', color: '#7fd4ff', r: 20,
    x: 1180, y: 920, blurb: 'The survey board. Missions, bounties, and the long view.',
    services: ['missions', 'data'] },
];

// Five relic caches hidden in deep space (drifting wrecks / anomalies).
export const RELIC_SITES = [
  { id: 'wreck-1', name: 'Wreck of the Lantern', x: 380, y: 480, found: false,
    text: 'Relic recovered: the Lantern’s log, last entry — “it was beautiful”.' },
  { id: 'wreck-2', name: 'Wreck of the Gull', x: 1560, y: 420, found: false,
    text: 'Relic recovered: a captain’s medal, polished by vacuum.' },
  { id: 'wreck-3', name: 'The Silent Bell', x: 700, y: 980, found: false,
    text: 'Relic recovered: a bell that rings in no air at all.' },
  { id: 'wreck-4', name: 'Wreck of the Cartographer', x: 1900, y: 880, found: false,
    text: 'Relic recovered: a map of stars that do not exist yet.' },
  { id: 'wreck-5', name: 'The Pale Beacon', x: 1050, y: 120, found: false,
    text: 'Relic recovered: a beacon still calling a dead home port.' },
];

export function worldById(id) { return WORLDS.find((w) => w.id === id); }
export function stationById(id) { return STATIONS.find((s) => s.id === id); }
export function nearestWorld(x, y, maxDist) {
  let best = null; let bestD = maxDist;
  for (const w of WORLDS) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) { bestD = d; best = w; }
  }
  return best ? { place: best, dist: bestD, kind: 'world' } : null;
}
export function nearestStation(x, y, maxDist) {
  let best = null; let bestD = maxDist;
  for (const s of STATIONS) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best ? { place: best, dist: bestD, kind: 'station' } : null;
}
