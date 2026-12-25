// sound.js — everything is synthesised with the Web Audio API, so it works offline
// and nothing has to be downloaded. Quiet by default, mute toggle is remembered.

const KEY = 'chess.sound.v1';
let ctx = null;
let master = null;
let muted = false;

try {
  muted = localStorage.getItem(KEY) === 'off';
} catch (e) { /* private mode */ }

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.13; // never loud
  master.connect(ctx.destination);
  return ctx;
}

// one shaped tone
function tone(freq, dur, opts = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + (opts.delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.to), t0 + dur);
  const peak = (opts.gain == null ? 0.9 : opts.gain);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// a short noise thud, for captures and the dull verdict
function thud(dur, freq, gain) {
  if (!ensure()) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain == null ? 0.5 : gain;
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t0);
}

const NOTES = { C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, C6: 1046.5 };

const SOUNDS = {
  // a piece lands: soft wooden knock
  move() {
    tone(300, 0.07, { to: 190, type: 'triangle', gain: 0.55 });
    thud(0.05, 900, 0.12);
  },
  // something gets taken: lower, heavier
  capture() {
    tone(190, 0.1, { to: 110, type: 'triangle', gain: 0.8 });
    thud(0.11, 700, 0.35);
  },
  castle() {
    tone(262, 0.08, { type: 'triangle', gain: 0.6 });
    tone(392, 0.1, { type: 'triangle', gain: 0.6, delay: 0.09 });
  },
  check() {
    tone(523, 0.09, { type: 'square', gain: 0.35 });
    tone(698, 0.13, { type: 'square', gain: 0.35, delay: 0.1 });
  },
  promotion() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, { type: 'triangle', gain: 0.5, delay: i * 0.07 }));
  },
  start() {
    [392, 523, 659].forEach((f, i) => tone(f, 0.16, { type: 'sine', gain: 0.6, delay: i * 0.1 }));
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.65, delay: i * 0.13 }));
  },
  loss() {
    [392, 330, 262].forEach((f, i) => tone(f, 0.34, { type: 'sine', gain: 0.6, delay: i * 0.15 }));
  },
  draw() {
    tone(392, 0.3, { type: 'sine', gain: 0.55 });
    tone(392, 0.3, { type: 'sine', gain: 0.4, delay: 0.18 });
  },
  // verdicts: a good move is bright and rising, a bad one is dull and sinking
  good() {
    tone(880, 0.08, { type: 'sine', gain: 0.45 });
    tone(1174, 0.11, { type: 'sine', gain: 0.4, delay: 0.06 });
  },
  best() {
    tone(1046, 0.07, { type: 'sine', gain: 0.45 });
    tone(1318, 0.1, { type: 'sine', gain: 0.45, delay: 0.06 });
    tone(1568, 0.12, { type: 'sine', gain: 0.35, delay: 0.12 });
  },
  bad() {
    tone(196, 0.18, { to: 130, type: 'sawtooth', gain: 0.3 });
    thud(0.16, 420, 0.3);
  },
  worst() {
    tone(160, 0.26, { to: 90, type: 'sawtooth', gain: 0.34 });
    thud(0.24, 320, 0.4);
  },
  tap() {
    tone(660, 0.035, { type: 'sine', gain: 0.3 });
  },
};

export function sfx(name) {
  if (muted) return;
  const fn = SOUNDS[name];
  if (!fn) return;
  try { fn(); } catch (e) { /* audio is never worth breaking the game over */ }
}

// pick the sound a move deserves from its SAN
export function moveSound(san) {
  if (!san) return 'move';
  if (san.startsWith('O-O')) return 'castle';
  if (san.includes('=')) return 'promotion';
  if (san.includes('x')) return 'capture';
  if (san.includes('+')) return 'check';
  return 'move';
}

export function verdictSound(label) {
  if (label === 'brilliant') return 'best';
  if (label === 'best') return 'best';
  if (label === 'blunder') return 'worst';
  if (label === 'mistake') return 'bad';
  if (label === 'inaccuracy') return 'bad';
  return 'good';
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* private mode */ }
  if (!muted) sfx('tap');
  return muted;
}

// the first real gesture unlocks audio on iOS/Safari
export function unlock() { if (!muted) ensure(); }
