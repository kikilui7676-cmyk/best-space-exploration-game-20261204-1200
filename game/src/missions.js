// AETHERDRIFT — missions, endings and the discovery log.
// One clear job: what the player is asked to do, what counts as winning,
// and the running record of everything found.

export const MISSIONS = [
  { id: 'm1', name: 'First Light', text: 'Land on any world of the Reach.',
    check: (s) => s.landedCount >= 1, reward: 40 },
  { id: 'm2', name: 'Ferrite Run', text: 'Deliver 20 Ferrite to Port Meridian.',
    check: (s) => s.delivered.ferrite >= 20, reward: 80 },
  { id: 'm3', name: 'Ice Harvest', text: 'Mine 15 Cryonite on Glaciem or Nymphaea.',
    check: (s) => s.mined.cryonite >= 15, reward: 120 },
  { id: 'm4', name: 'Golden Vein', text: 'Mine 10 Aurum on Kargath or Emberdeep.',
    check: (s) => s.mined.aurum >= 10, reward: 160 },
  { id: 'm5', name: 'The Derelict', text: 'Find a Relic at Hollowstar or a wreck.',
    check: (s) => s.relics >= 1, reward: 150 },
  { id: 'm6', name: 'Storm Rider', text: 'Survive a solar flare in open space.',
    check: (s) => s.flaresSurvived >= 1, reward: 100 },
  { id: 'm7', name: 'Cartographer', text: 'Survey 6 different worlds.',
    check: (s) => s.surveyed.size >= 6, reward: 200 },
  { id: 'm8', name: 'Deep Scan', text: 'Scan The Maw and live to tell it.',
    check: (s) => s.surveyed.has('themaw'), reward: 180 },
  { id: 'm9', name: 'Relic Hunter', text: 'Collect 3 Relics from the Reach.',
    check: (s) => s.relics >= 3, reward: 300 },
  { id: 'm10', name: 'Grand Survey', text: 'Survey all 12 worlds of the Reach.',
    check: (s) => s.surveyed.size >= 12, reward: 500 },
];

export const ENDINGS = [
  { id: 'cartographer', name: 'GRAND CARTOGRAPHER',
    text: 'All twelve worlds surveyed. The Reach finally has a map — and your name is on it.',
    check: (s) => s.surveyed.size >= 12 },
  { id: 'relic', name: 'RELIC HUNTER',
    text: 'Five relics recovered. The lost history of the Reach is yours to tell.',
    check: (s) => s.relics >= 5 },
  { id: 'tycoon', name: 'DRIFT TYCOON',
    text: '10,000 credits in the hold. The Reach runs on your ore now.',
    check: (s) => s.credits >= 10000 },
];

export function checkMissions(state, log) {
  const done = [];
  for (const m of MISSIONS) {
    if (!state.missionsDone.has(m.id) && m.check(state)) {
      state.missionsDone.add(m.id);
      state.credits += m.reward;
      log(state, `MISSION COMPLETE — ${m.name} (+${m.reward} cr)`);
      done.push(m);
    }
  }
  return done;
}

export function checkEndings(state) {
  for (const e of ENDINGS) {
    if (e.check(state)) return e;
  }
  return null;
}

// Append a line to the discovery log (newest first, capped at 40).
export function addLog(state, text) {
  state.log.unshift({ t: state.clock, text });
  if (state.log.length > 40) state.log.length = 40;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `SOL ${String(m + 1).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
