// AETHERDRIFT — sound: tiny WebAudio synth, no audio files, no network.
// One clear job: every beep, thud and chime the game makes.

let ctx = null;
let enabled = true;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type, vol, slideTo) {
  if (!enabled) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.08, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}

export const sfx = {
  thrust() { tone(90, 0.12, 'sawtooth', 0.03, 140); },
  mine() { tone(220, 0.08, 'square', 0.05, 160); },
  pickup() { tone(520, 0.12, 'sine', 0.07, 780); },
  trade() { tone(660, 0.15, 'triangle', 0.07, 990); },
  scan() { tone(440, 0.35, 'sine', 0.06, 880); },
  discovery() { tone(523, 0.2, 'sine', 0.08); setTimeout(() => tone(784, 0.25, 'sine', 0.08), 140); },
  mission() { tone(392, 0.15, 'triangle', 0.08); setTimeout(() => tone(523, 0.15, 'triangle', 0.08), 120); setTimeout(() => tone(659, 0.3, 'triangle', 0.08), 240); },
  laser() { tone(880, 0.1, 'sawtooth', 0.05, 220); },
  hit() { tone(160, 0.2, 'sawtooth', 0.09, 60); },
  flare() { tone(110, 0.6, 'sawtooth', 0.07, 330); },
  land() { tone(300, 0.25, 'triangle', 0.07, 180); },
  dock() { tone(330, 0.2, 'sine', 0.07, 495); },
  error() { tone(140, 0.18, 'square', 0.06, 110); },
};
