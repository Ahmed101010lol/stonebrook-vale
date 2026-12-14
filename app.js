/* Stonebrook Vale 2 - bosses, bots and an admin panel.
   Plain JS so the page can mount it on a canvas with no dependencies. */

const TAU = Math.PI * 2;
const WORLD_W = 2400;
const WORLD_H = 2400;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function angTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

const REGIONS = [
  { id: 'vale', ar: 'وادي ستونبروك', en: 'Verdant Vale', x: 820, y: 820, w: 760, h: 760, ground: 'grass', danger: 0 },
  { id: 'barrow', ar: 'مدفن بونكويل', en: "Bonecoil's Barrow", x: 120, y: 860, w: 700, h: 660, ground: 'sand', danger: 2 },
  { id: 'hollow', ar: 'جوف الجمر', en: 'Ember Hollow', x: 1580, y: 860, w: 700, h: 660, ground: 'ember', danger: 3 },
  { id: 'ridge', ar: 'حرف السماء', en: 'Sky Ridge', x: 900, y: 120, w: 600, h: 700, ground: 'stone', danger: 3 },
  { id: 'marsh', ar: 'مستنقع الرماد', en: 'Ash Marsh', x: 900, y: 1580, w: 600, h: 700, ground: 'marsh', danger: 2 }
];

const PATHS = [
  [[1200, 1420], [1200, 1200], [980, 1190], [700, 1175], [470, 1190]],
  [[1200, 1200], [1450, 1180], [1700, 1185], [1930, 1190]],
  [[1200, 1200], [1190, 960], [1195, 700], [1200, 470]],
  [[1200, 1200], [1215, 1420], [1205, 1700], [1200, 1930]]
];

const BOSS_SPOTS = {
  bonecoil: { x: 470, y: 1190, region: 'barrow', ar: 'بونكويل', en: 'Bonecoil', hp: 190, key: 'sigilBone' },
  terravore: { x: 1930, y: 1190, region: 'hollow', ar: 'تيرافور', en: 'Terravore', hp: 220, key: 'sigilTerra' },
  cinderwing: { x: 1200, y: 470, region: 'ridge', ar: 'سايندروينج', en: 'Cinderwing', hp: 210, key: 'sigilCinder' }
};

const WAYPOINTS = [
  { id: 'vale', ar: 'الوادي', x: 1200, y: 1420 },
  { id: 'barrow', ar: 'المدفن', x: 700, y: 1175 },
  { id: 'hollow', ar: 'الجمر', x: 1700, y: 1185 },
  { id: 'ridge', ar: 'الحرف', x: 1195, y: 700 },
  { id: 'marsh', ar: 'المستنقع', x: 1205, y: 1700 }
];

function regionAt(x, y) {
  for (const r of REGIONS) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return REGIONS[0];
}

function distToPaths(x, y) {
  let best = 1e9;
  for (const line of PATHS) {
    for (let i = 0; i < line.length - 1; i++) {
      const ax = line[i][0], ay = line[i][1], bx = line[i + 1][0], by = line[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const len = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / len, 0, 1);
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < best) best = d;
    }
  }
  return best;
}

function roundRectPath(x, rx, ry, rw, rh, r) {
  x.beginPath();
  x.moveTo(rx + r, ry);
  x.lineTo(rx + rw - r, ry);
  x.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
  x.lineTo(rx + rw, ry + rh - r);
  x.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
  x.lineTo(rx + r, ry + rh);
  x.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
  x.lineTo(rx, ry + r);
  x.quadraticCurveTo(rx, ry, rx + r, ry);
  x.closePath();
}

function paintRegionGround(x, reg, rng) {
  x.save();
  roundRectPath(x, reg.x - 30, reg.y - 30, reg.w + 60, reg.h + 60, 150);
  x.clip();
  if (reg.ground === 'sand') {
    x.fillStyle = '#c3ab7d'; x.fillRect(reg.x - 40, reg.y - 40, reg.w + 80, reg.h + 80);
    for (let i = 0; i < 320; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      x.strokeStyle = `rgba(${150 + rng() * 40 | 0},${132 + rng() * 30 | 0},${92 + rng() * 30 | 0},${0.2 + rng() * 0.3})`;
      x.lineWidth = 1 + rng() * 2;
      x.beginPath(); x.arc(px, py, 12 + rng() * 40, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
    }
  } else if (reg.ground === 'ember') {
    x.fillStyle = '#332a2e'; x.fillRect(reg.x - 40, reg.y - 40, reg.w + 80, reg.h + 80);
    for (let i = 0; i < 90; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      x.fillStyle = `rgba(${40 + rng() * 20 | 0},${34 + rng() * 16 | 0},${38 + rng() * 16 | 0},0.85)`;
      x.beginPath(); x.ellipse(px, py, 22 + rng() * 50, 16 + rng() * 40, rng() * TAU, 0, TAU); x.fill();
    }
    for (let i = 0; i < 34; i++) {
      let px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      x.strokeStyle = `rgba(${220 + rng() * 30 | 0},${90 + rng() * 60 | 0},30,${0.35 + rng() * 0.4})`;
      x.lineWidth = 1.5 + rng() * 2.5;
      x.shadowColor = '#ff7a1a'; x.shadowBlur = 12;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (rng() - 0.5) * 70; py += (rng() - 0.5) * 70; x.lineTo(px, py); }
      x.stroke();
      x.shadowBlur = 0;
    }
  } else if (reg.ground === 'stone') {
    x.fillStyle = '#767b85'; x.fillRect(reg.x - 40, reg.y - 40, reg.w + 80, reg.h + 80);
    for (let i = 0; i < 140; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      const s = 24 + rng() * 54;
      x.fillStyle = `rgba(${96 + rng() * 34 | 0},${100 + rng() * 34 | 0},${112 + rng() * 34 | 0},0.9)`;
      x.beginPath();
      const sides = 5 + Math.floor(rng() * 3);
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * TAU;
        const rr = s * (0.7 + rng() * 0.5);
        const vx = px + Math.cos(a) * rr, vy = py + Math.sin(a) * rr * 0.7;
        if (k === 0) x.moveTo(vx, vy); else x.lineTo(vx, vy);
      }
      x.closePath(); x.fill();
    }
  } else if (reg.ground === 'marsh') {
    x.fillStyle = '#33483d'; x.fillRect(reg.x - 40, reg.y - 40, reg.w + 80, reg.h + 80);
    for (let i = 0; i < 26; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      const rr = 30 + rng() * 60;
      x.fillStyle = 'rgba(28,52,52,0.85)';
      x.beginPath(); x.ellipse(px, py, rr, rr * 0.66, rng() * TAU, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(120,190,170,0.18)'; x.lineWidth = 2;
      x.beginPath(); x.ellipse(px, py, rr * 0.8, rr * 0.5, rng() * TAU, 0, TAU); x.stroke();
    }
    for (let i = 0; i < 120; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      x.strokeStyle = `rgba(${60 + rng() * 40 | 0},${110 + rng() * 40 | 0},${80 + rng() * 30 | 0},0.5)`;
      x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rng() - 0.5) * 8, py - 8 - rng() * 14); x.stroke();
    }
  } else {
    x.fillStyle = '#3f6b46'; x.fillRect(reg.x - 40, reg.y - 40, reg.w + 80, reg.h + 80);
    for (let i = 0; i < 200; i++) {
      const px = reg.x + rng() * reg.w, py = reg.y + rng() * reg.h;
      x.fillStyle = `rgba(${48 + rng() * 40 | 0},${96 + rng() * 40 | 0},${60 + rng() * 34 | 0},0.5)`;
      x.beginPath(); x.ellipse(px, py, 18 + rng() * 50, 12 + rng() * 34, rng() * TAU, 0, TAU); x.fill();
    }
  }
  x.restore();
}

function paintWorld() {
  const cv = document.createElement('canvas');
  cv.width = WORLD_W; cv.height = WORLD_H;
  const x = cv.getContext('2d');
  const rng = mulberry32(20261214);
  x.fillStyle = '#35563c'; x.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 3000; i++) {
    const rr = 24 + rng() * 100;
    x.fillStyle = `rgba(${44 + rng() * 34 | 0},${84 + rng() * 44 | 0},${50 + rng() * 34 | 0},${0.05 + rng() * 0.09})`;
    x.beginPath(); x.ellipse(rng() * WORLD_W, rng() * WORLD_H, rr, rr * 0.72, rng() * TAU, 0, TAU); x.fill();
  }
  for (const reg of REGIONS) paintRegionGround(x, reg, mulberry32(reg.x * 13 + reg.y * 7 + 11));

  // pond in the vale
  x.save();
  x.beginPath(); x.ellipse(1330, 1030, 128, 96, -0.2, 0, TAU);
  x.fillStyle = '#2d4f5c'; x.fill();
  x.strokeStyle = 'rgba(190,220,215,0.35)'; x.lineWidth = 6; x.stroke();
  x.fillStyle = 'rgba(120,200,210,0.10)';
  x.beginPath(); x.ellipse(1300, 1000, 70, 44, -0.2, 0, TAU); x.fill();
  x.restore();

  // dirt paths
  for (const line of PATHS) {
    x.save();
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = 'rgba(96,78,54,0.55)'; x.lineWidth = 62;
    x.beginPath(); x.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length; i++) x.lineTo(line[i][0], line[i][1]);
    x.stroke();
    x.strokeStyle = 'rgba(146,124,88,0.55)'; x.lineWidth = 44; x.stroke();
    x.strokeStyle = 'rgba(176,156,116,0.30)'; x.lineWidth = 22; x.stroke();
    x.restore();
  }

  // grass tufts and path stones, baked into the ground
  for (let i = 0; i < 2600; i++) {
    const px = rng() * WORLD_W, py = rng() * WORLD_H;
    const reg = regionAt(px, py);
    if (reg.ground === 'grass' || reg.ground === 'marsh') {
      const h = 4 + rng() * 7;
      x.strokeStyle = `rgba(${70 + rng() * 40 | 0},${130 + rng() * 50 | 0},${80 + rng() * 40 | 0},${0.25 + rng() * 0.3})`;
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + (rng() - 0.5) * 4, py - h * 0.6, px + (rng() - 0.5) * 7, py - h);
      x.stroke();
    } else if (reg.ground === 'stone' || reg.ground === 'ember') {
      x.fillStyle = `rgba(${20 + rng() * 30 | 0},${18 + rng() * 26 | 0},${20 + rng() * 26 | 0},${0.18 + rng() * 0.2})`;
      x.beginPath(); x.ellipse(px, py, 2 + rng() * 5, 1.4 + rng() * 3, rng() * TAU, 0, TAU); x.fill();
    } else {
      x.fillStyle = `rgba(${120 + rng() * 40 | 0},${104 + rng() * 30 | 0},${74 + rng() * 26 | 0},${0.2 + rng() * 0.22})`;
      x.beginPath(); x.ellipse(px, py, 2 + rng() * 4, 1.2 + rng() * 2.4, rng() * TAU, 0, TAU); x.fill();
    }
  }
  // pebbles along the paths
  for (const line of PATHS) {
    for (let i = 0; i < line.length - 1; i++) {
      const ax = line[i][0], ay = line[i][1], bx = line[i + 1][0], by = line[i + 1][1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(2, Math.floor(len / 26));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const px = ax + (bx - ax) * t + (rng() - 0.5) * 34;
        const py = ay + (by - ay) * t + (rng() - 0.5) * 34;
        x.fillStyle = `rgba(${150 + rng() * 40 | 0},${140 + rng() * 30 | 0},${120 + rng() * 30 | 0},${0.18 + rng() * 0.22})`;
        x.beginPath(); x.ellipse(px, py, 2 + rng() * 3.4, 1.4 + rng() * 2, rng() * TAU, 0, TAU); x.fill();
      }
    }
  }

  // arena rings around boss spots
  for (const key in BOSS_SPOTS) {
    const b = BOSS_SPOTS[key];
    x.save();
    x.strokeStyle = 'rgba(20,18,20,0.35)'; x.lineWidth = 10;
    x.beginPath(); x.arc(b.x, b.y, 210, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(240,220,170,0.10)'; x.lineWidth = 3;
    x.beginPath(); x.arc(b.x, b.y, 196, 0, TAU); x.stroke();
    x.restore();
  }

  // dark border so the world edge reads as deep forest
  const edge = x.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.32, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.62);
  edge.addColorStop(0, 'rgba(10,16,12,0)');
  edge.addColorStop(1, 'rgba(8,14,10,0.85)');
  x.fillStyle = edge; x.fillRect(0, 0, WORLD_W, WORLD_H);
  return cv;
}

function buildProps() {
  const rng = mulberry32(77123);
  const props = [];
  const solids = [];
  const avoid = (x, y, pad) => {
    if (dist(x, y, 1200, 1250) < 150 + pad) return true;      // shrine plaza
    if (dist(x, y, 1200, 1420) < 110 + pad) return true;      // spawn
    if (distToPaths(x, y) < 46 + pad) return true;
    for (const key in BOSS_SPOTS) {
      const b = BOSS_SPOTS[key];
      if (dist(x, y, b.x, b.y) < 190 + pad) return true;
    }
    for (const p of props) if (dist(x, y, p.x, p.y) < 34) return true;
    return false;
  };
  const add = (type, x, y, extra) => {
    const p = Object.assign({ type, x, y, seed: rng() }, extra || {});
    props.push(p);
    if (type === 'tree') solids.push({ x, y: y - 4, r: 15 });
    if (type === 'deadtree') solids.push({ x, y: y - 3, r: 10 });
    if (type === 'rock') solids.push({ x, y: y - 2, r: 16 });
    if (type === 'spike') solids.push({ x, y: y - 2, r: 12 });
    return p;
  };

  for (let i = 0; i < 260; i++) {
    const x = 60 + rng() * (WORLD_W - 120), y = 60 + rng() * (WORLD_H - 120);
    if (avoid(x, y, 10)) continue;
    const reg = regionAt(x, y);
    if (reg.id === 'vale' || reg.id === 'marsh') {
      add('tree', x, y, { scale: 0.85 + rng() * 0.5 });
    } else if (reg.id === 'barrow') {
      add(rng() < 0.6 ? 'deadtree' : 'bone', x, y, { scale: 0.8 + rng() * 0.5 });
    } else if (reg.id === 'ridge') {
      add(rng() < 0.7 ? 'rock' : 'deadtree', x, y, { scale: 0.8 + rng() * 0.6 });
    } else {
      add(rng() < 0.7 ? 'spike' : 'rock', x, y, { scale: 0.8 + rng() * 0.6 });
    }
  }
  // hand placed scenery for the shrine plaza
  add('pillar', 1050, 1180); add('pillar', 1350, 1180);
  add('pillar', 1050, 1320); add('pillar', 1350, 1320);
  solids.push({ x: 1050, y: 1180, r: 14 }, { x: 1350, y: 1180, r: 14 }, { x: 1050, y: 1320, r: 14 }, { x: 1350, y: 1320, r: 14 });
  return { props, solids };
}

/* ---------------- audio ---------------- */
function makeAudio() {
  let ac = null;
  let muted = false;
  const ensure = () => {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };
  const tone = (freq, dur, type, gain, slideTo) => {
    const a = ensure(); if (!a || muted) return;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), a.currentTime + dur);
    gn.gain.setValueAtTime(0.0001, a.currentTime);
    gn.gain.exponentialRampToValueAtTime(gain || 0.08, a.currentTime + 0.012);
    gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(gn); gn.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  };
  const noise = (dur, gain, filterFreq) => {
    const a = ensure(); if (!a || muted) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const gn = a.createGain(); gn.gain.value = gain || 0.15;
    src.connect(f); f.connect(gn); gn.connect(a.destination);
    src.start();
  };
  return {
    play(name) {
      if (muted) return;
      switch (name) {
        case 'swing': noise(0.09, 0.09, 2400); break;
        case 'hit': tone(220, 0.1, 'square', 0.06, 120); noise(0.06, 0.1, 900); break;
        case 'hurt': tone(160, 0.22, 'sawtooth', 0.09, 70); break;
        case 'pickup': tone(880, 0.09, 'sine', 0.07, 1320); break;
        case 'coin': tone(1180, 0.07, 'triangle', 0.05, 1500); break;
        case 'shoot': tone(520, 0.08, 'square', 0.04, 260); break;
        case 'boss': tone(90, 0.7, 'sawtooth', 0.12, 55); noise(0.5, 0.1, 400); break;
        case 'boom': noise(0.32, 0.22, 500); tone(70, 0.3, 'sine', 0.1, 40); break;
        case 'win': tone(523, 0.14, 'sine', 0.08); setTimeout(() => tone(659, 0.14, 'sine', 0.08), 140); setTimeout(() => tone(784, 0.3, 'sine', 0.09), 290); break;
        case 'ui': tone(660, 0.05, 'triangle', 0.04); break;
        case 'dash': noise(0.14, 0.07, 1600); break;
        default: break;
      }
    },
    setMuted(v) { muted = v; },
    isMuted() { return muted; },
    unlock() { ensure(); }
  };
}

/* ---------------- icons ---------------- */
const ICON = {
  gem: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M8 1l4.5 5L8 15 3.5 6z" fill="#8ef2ff"/><path d="M8 1l2 5-2 9-2-9z" fill="#d8f7ff"/></svg>',
  coin: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="#ffcf4d"/><circle cx="8" cy="8" r="3.6" fill="#e0a63c"/></svg>',
  flask: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M6.2 1h3.6v3.4l3 7.2A2.2 2.2 0 0 1 10.8 15H5.2a2.2 2.2 0 0 1-2-3.4l3-7.2z" fill="#3fae6b"/></svg>',
  bot: '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><rect x="2.6" y="5.4" width="10.8" height="8" rx="2.2" fill="#8ef2ff"/><circle cx="8" cy="3" r="1.7" fill="#8ef2ff"/><circle cx="6" cy="9.4" r="1.1" fill="#123"/><circle cx="10" cy="9.4" r="1.1" fill="#123"/></svg>',
  bag: '<svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><path d="M3.2 6.4h11.6a1 1 0 0 1 1 1.1l-.7 7a1.4 1.4 0 0 1-1.4 1.2H4.3a1.4 1.4 0 0 1-1.4-1.2l-.7-7a1 1 0 0 1 1-1.1z" fill="#e0c48a"/><path d="M6.2 6.4V5a2.8 2.8 0 0 1 5.6 0v1.4" fill="none" stroke="#e0c48a" stroke-width="1.5" stroke-linecap="round"/><path d="M3.6 9.2h10.8" stroke="#8a6b34" stroke-width="1"/></svg>',
  botBig: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="3.4" fill="#8ef2ff"/><circle cx="12" cy="4.6" r="2.6" fill="#8ef2ff"/><circle cx="9" cy="14" r="1.7" fill="#123"/><circle cx="15" cy="14" r="1.7" fill="#123"/></svg>'
};

function buildDom(container) {
  const root = document.createElement('div');
  root.className = 'vale-root';
  root.innerHTML = [
    '<canvas class="vale-canvas" aria-label="Stonebrook Vale"></canvas>',
    '<div class="vale-hud">',
    '  <div class="vale-topbar">',
    '    <div class="vale-stats">',
    '      <div class="vale-hearts" aria-label="القلوب"></div>',
    '      <div class="vale-chips">',
    '        <span class="vale-chip" data-chip="stones">' + ICON.gem + ' <b>0</b><i>/24</i></span>',
    '        <span class="vale-chip" data-chip="coins">' + ICON.coin + ' <b>0</b></span>',
    '        <span class="vale-chip" data-chip="potions">' + ICON.flask + ' <b>0</b></span>',
    '        <span class="vale-chip" data-chip="bots">' + ICON.bot + ' <b>0</b></span>',
    '      </div>',
    '    </div>',
    '    <div class="vale-topright">',
    '      <canvas class="vale-minimap" width="150" height="150"></canvas>',
    '      <div class="vale-tools">',
    '        <button type="button" class="vale-ic vale-bag-btn" title="الشنطة">' + ICON.bag + '</button>',
    '        <button type="button" class="vale-ic vale-gear" title="لوحة الأدمن">⚙</button>',
    '        <button type="button" class="vale-ic vale-sound" title="الصوت">🔊</button>',
    '        <button type="button" class="vale-ic vale-pause" title="إيقاف">⏸</button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '  <div class="vale-bossbar hidden"><div class="vale-bossname"></div><div class="vale-bossfill"><i></i></div></div>',
    '  <div class="vale-region"></div>',
    '  <div class="vale-toast"></div>',
    '  <div class="vale-pads">',
    '    <div class="vale-joy"><div class="vale-knob"></div></div>',
    '    <div class="vale-actions">',
    '      <button type="button" class="vale-atk">⚔</button>',
    '      <button type="button" class="vale-dash">»</button>',
    '      <button type="button" class="vale-summon" aria-label="بوت مساعد">' + ICON.botBig + '</button>',
    '    </div>',
    '  </div>',
    '  <div class="vale-skills">',
    '    <button type="button" class="vale-skill" data-skill="spin"><span class="vale-skill-fill"></span><span class="vale-skill-ico">↻</span></button>',
    '    <button type="button" class="vale-skill" data-skill="shield"><span class="vale-skill-fill"></span><span class="vale-skill-ico">◈</span></button>',
    '    <button type="button" class="vale-skill" data-skill="fire"><span class="vale-skill-fill"></span><span class="vale-skill-ico">✦</span></button>',
    '  </div>',
    '  <div class="vale-bag hidden" role="dialog" aria-label="الشنطة">',
    '    <div class="vale-bag-head"><b>الشنطة</b><span class="vale-bag-gear"></span><button type="button" class="vale-bag-x">✕</button></div>',
    '    <div class="vale-bag-grid"></div>',
    '    <div class="vale-bag-detail"></div>',
    '  </div>',
    '  <div class="vale-admin hidden" role="dialog" aria-label="لوحة الأدمن">',
    '    <div class="vale-admin-head"><b>⚙ لوحة الأدمن</b><span class="vale-admin-tag">أدوات تجربة</span><button type="button" class="vale-x">✕</button></div>',
    '    <div class="vale-admin-body"></div>',
    '  </div>',
    '  <div class="vale-menu hidden" role="dialog" aria-label="القائمة">',
    '    <div class="vale-menu-card"><b>إيقاف مؤقت</b><div class="vale-menu-body"></div></div>',
    '  </div>',
    '  <div class="vale-start">',
    '    <div class="vale-start-inner">',
    '      <div class="vale-start-title">Stonebrook Vale 2</div>',
    '      <div class="vale-start-sub">عالم مفتوح · 3 بوسات · بوتات · لوحة أدمن</div>',
    '      <button type="button" class="vale-start-btn">ابدأ اللعب</button>',
    '      <div class="vale-start-hint">العصا شمال للمشي · ⚔ للسوط · » للانطلاق · 🤖 ينادي بوت مساعد</div>',
    '    </div>',
    '  </div>',
    '  <div class="vale-win hidden"><div class="vale-win-card"><b class="vale-win-title"></b><p class="vale-win-text"></p><button type="button" class="vale-win-btn">امشي تاني</button></div></div>',
    '</div>'
  ].join('\n');
  container.appendChild(root);
  const q = (s) => root.querySelector(s);
  const ui = {
    root,
    canvas: q('.vale-canvas'),
    hud: q('.vale-hud'),
    hearts: q('.vale-hearts'),
    chip: (name) => q('[data-chip="' + name + '"] b'),
    minimap: q('.vale-minimap'),
    bossbar: q('.vale-bossbar'),
    bossname: q('.vale-bossname'),
    bossfill: q('.vale-bossfill i'),
    region: q('.vale-region'),
    toast: q('.vale-toast'),
    joy: q('.vale-joy'),
    knob: q('.vale-knob'),
    atk: q('.vale-atk'),
    dash: q('.vale-dash'),
    summon: q('.vale-summon'),
    gear: q('.vale-gear'),
    bagBtn: q('.vale-bag-btn'),
    skills: q('.vale-skills'),
    bag: q('.vale-bag'),
    bagGrid: q('.vale-bag-grid'),
    bagDetail: q('.vale-bag-detail'),
    bagClose: q('.vale-bag-x'),
    bagGear: q('.vale-bag-gear'),
    sound: q('.vale-sound'),
    pause: q('.vale-pause'),
    admin: q('.vale-admin'),
    adminBody: q('.vale-admin-body'),
    adminClose: q('.vale-x'),
    menu: q('.vale-menu'),
    menuBody: q('.vale-menu-body'),
    start: q('.vale-start'),
    startBtn: q('.vale-start-btn'),
    win: q('.vale-win'),
    winTitle: q('.vale-win-title'),
    winText: q('.vale-win-text'),
    winBtn: q('.vale-win-btn')
  };
  return ui;
}

function toast(ui, msg, ms) {
  ui.toast.textContent = msg;
  ui.toast.classList.add('show');
  clearTimeout(ui.toast._t);
  ui.toast._t = setTimeout(() => ui.toast.classList.remove('show'), ms || 1900);
}

/* ---------------- entities ---------------- */
const ENEMY_TYPES = {
  gloom:   { hp: 6,  speed: 62,  dmg: 1, r: 12, coins: 3, color: '#4d6b8c', label: 'غمامة' },
  spitter: { hp: 5,  speed: 46,  dmg: 1, r: 12, coins: 4, color: '#7a5a9c', label: 'بصّاق', ranged: true },
  brute:   { hp: 18, speed: 42,  dmg: 2, r: 19, coins: 9, color: '#7a5138', label: 'جلمود', charger: true },
  shade:   { hp: 4,  speed: 112, dmg: 1, r: 11, coins: 5, color: '#41335c', label: 'ظل', blinker: true },
  scrap:   { hp: 11, speed: 54,  dmg: 1, r: 14, coins: 7, color: '#8d939d', label: 'بوت خربان', ranged: true, robot: true }
};

function makePlayer() {
  return {
    x: 1200, y: 1420, vx: 0, vy: 0, r: 13, face: 0.7,
    hp: 5, maxHp: 5, inv: 0, atkCd: 0, atkT: 0, dashT: 0, dashCd: 0,
    coins: 0, potions: 2, stones: 0, bots: 0, relics: {}, walkPhase: 0, moving: false,
    atkTimer: 0, atkHit: true, reach: 0, xp: 0, level: 1, bag: [], gear: { weapon: 'sword_wood', charm: null },
    abilities: { spin: false, shield: false, fire: false }, cds: { spin: 0, shield: 0, fire: 0 }, shieldT: 0,
    speed: 172, dmg: 2, regen: 0
  };
}

function spawnEnemy(g, type, x, y) {
  const T = ENEMY_TYPES[type] || ENEMY_TYPES.gloom;
  const e = {
    kind: 'enemy', type, x, y, vx: 0, vy: 0, r: T.r, hp: T.hp, maxHp: T.hp,
    speed: T.speed, dmg: T.dmg, coins: T.coins, color: T.color, label: T.label,
    t: Math.random() * 6, cd: 0.6 + Math.random(), windup: 0, flash: 0,
    state: 'idle', wander: Math.random() * TAU, ranged: !!T.ranged, charger: !!T.charger,
    blinker: !!T.blinker, robot: !!T.robot, homeX: x, homeY: y, hurt: 0
  };
  g.enemies.push(e);
  return e;
}

function spawnBot(g, x, y, opts) {
  const b = {
    kind: 'ally', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30,
    vx: 0, vy: 0, r: 11, hp: 8, maxHp: 8, cd: 0.4, t: Math.random() * 4, flash: 0,
    dead: false, respawn: 0
  };
  Object.assign(b, opts || {});
  g.bots.push(b);
  return b;
}

function spawnProj(g, o) {
  if (!Number.isFinite(o.x) || !Number.isFinite(o.y) || !Number.isFinite(o.vx) || !Number.isFinite(o.vy)) return null;
  const p = Object.assign({
    x: 0, y: 0, vx: 0, vy: 0, r: 5, dmg: 1, team: 'enemy', life: 3,
    color: '#ffcf6b', kind: 'orb', pierce: false, gravity: 0, targetY: 0, aoe: 0, trail: []
  }, o);
  g.projectiles.push(p);
  return p;
}

function spawnParticles(g, x, y, n, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = o.angle !== undefined ? o.angle + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * TAU;
    const sp = (o.speed || 90) * (0.35 + Math.random() * 0.85);
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: (o.life || 0.5) * (0.6 + Math.random() * 0.7), maxLife: o.life || 0.5,
      color: o.color || '#ffd479', size: (o.size || 3) * (0.6 + Math.random() * 0.8),
      gravity: o.gravity || 0, drag: o.drag === undefined ? 2.2 : o.drag, kind: o.kind || 'spark'
    });
  }
}

function floatText(g, x, y, text, color) {
  g.particles.push({
    x, y, vx: (Math.random() - 0.5) * 20, vy: -48, life: 0.9, maxLife: 0.9,
    color: color || '#fff2c8', size: 15, gravity: 0, drag: 0.6, kind: 'text', text
  });
}

function spawnPickup(g, x, y, type, value) {
  g.pickups.push({
    x, y, vx: (Math.random() - 0.5) * 90, vy: -60 - Math.random() * 50,
    type, value: value || 1, t: 0, r: 11, ground: y
  });
}

function hurtPlayer(g, dmg, sx, sy) {
  const p = g.player;
  if (!Number.isFinite(sx) || !Number.isFinite(sy)) { sx = p.x + 1; sy = p.y; }
  if (g.flags.god || p.inv > 0 || p.dead) return;
  if (p.shieldT > 0) {
    spawnParticles(g, p.x, p.y, 8, { color: '#8ef2ff', speed: 120, life: 0.4 });
    g.audio.play('hit');
    return;
  }
  p.hp -= dmg;
  p.inv = 1.05;
  const a = angTo(sx, sy, p.x, p.y);
  p.vx += Math.cos(a) * 210; p.vy += Math.sin(a) * 210;
  g.cam.shake = Math.max(g.cam.shake, 9);
  spawnParticles(g, p.x, p.y, 10, { color: '#ff5b5b', speed: 150, life: 0.5 });
  floatText(g, p.x, p.y - 26, '-' + dmg, '#ff8080');
  g.audio.play('hurt');
  if (p.hp <= 0) killPlayer(g);
  syncHud(g);
}

function killPlayer(g) {
  const p = g.player;
  p.dead = true;
  const lost = Math.floor(p.coins * 0.25);
  p.coins -= lost;
  spawnParticles(g, p.x, p.y, 40, { color: '#ff8a5b', speed: 220, life: 0.9 });
  g.cam.shake = 16;
  setTimeout(() => {
    const wp = g.lastWaypoint || WAYPOINTS[0];
    p.x = wp.x; p.y = wp.y + 40;
    p.hp = p.maxHp; p.inv = 1.6; p.dead = false; p.vx = 0; p.vy = 0;
    g.enemies.forEach((e) => { if (dist(e.x, e.y, p.x, p.y) < 340) { e.x = e.homeX; e.y = e.homeY; } });
    g.bosses.forEach((b) => { if (b.active && dist(b.x, b.y, p.x, p.y) < 420) { b.active = false; b.hp = b.maxHp; b.t = 0; } });
    toast(g.ui, lost > 0 ? 'رجعت للطريق وخسرت ' + lost + ' عملة' : 'رجعت للطريق', 2200);
    syncHud(g);
  }, 700);
}

function damageEnemy(g, e, dmg, kx, ky) {
  if (e.dead) return;
  e.hp -= dmg;
  e.flash = 0.16;
  const a = Math.atan2(ky || 0, kx || 0);
  e.vx += Math.cos(a) * 90; e.vy += Math.sin(a) * 90;
  spawnParticles(g, e.x, e.y, 6, { color: '#ffe1a0', speed: 130, life: 0.35 });
  floatText(g, e.x, e.y - e.r - 8, String(dmg), '#fff0bd');
  g.audio.play('hit');
  if (e.hp <= 0) {
    e.dead = true;
    g.stats.kills++;
    spawnParticles(g, e.x, e.y, 16, { color: e.color, speed: 180, life: 0.6 });
    for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) spawnPickup(g, e.x, e.y, 'coin', 1);
    if (Math.random() < 0.12) spawnPickup(g, e.x, e.y, 'potion', 1);
    if (Math.random() < 0.3) spawnPickup(g, e.x, e.y, 'item', rollDrop(g, 'enemy'));
    g.enemies = g.enemies.filter((x) => x !== e);
  }
}

function updatePlayer(g, dt) {
  const p = g.player;
  if (p.dead) return;
  const inp = g.input;
  let ax = inp.jx, ay = inp.jy;
  if (inp.keyX || inp.keyY) { ax = inp.keyX; ay = inp.keyY; }
  const mag = Math.hypot(ax, ay);
  if (mag > 1) { ax /= mag; ay /= mag; }
  p.moving = mag > 0.08;
  p.inv = Math.max(0, p.inv - dt);
  p.atkCd = Math.max(0, p.atkCd - dt);
  p.atkT = Math.max(0, p.atkT - dt);
  if (p.atkTimer > 0) {
    p.atkTimer -= dt;
    if (!p.atkHit && p.atkTimer <= 0.25) { p.atkHit = true; applyAttackHit(g); }
    if (p.atkTimer < 0) p.atkTimer = 0;
  }
  p.dashCd = Math.max(0, p.dashCd - dt);

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += Math.cos(p.face) * 620 * dt;
    p.y += Math.sin(p.face) * 620 * dt;
    if (Math.random() < 0.7) spawnParticles(g, p.x, p.y, 1, { color: '#bfe9ff', speed: 30, life: 0.3, size: 3 });
  } else {
    const sp = p.speed * (inp.sprint ? 1.12 : 1);
    p.vx = lerp(p.vx, ax * sp, Math.min(1, dt * 12));
    p.vy = lerp(p.vy, ay * sp, Math.min(1, dt * 12));
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.moving) {
      p.face = Math.atan2(ay, ax);
      p.walkPhase += dt * 11;
    }
  }

  // collision with props
  for (const s of g.solids) {
    if (dist2(p.x, p.y, s.x, s.y) < (s.r + p.r) * (s.r + p.r)) {
      const a = angTo(s.x, s.y, p.x, p.y);
      const d = s.r + p.r;
      p.x = s.x + Math.cos(a) * d;
      p.y = s.y + Math.sin(a) * d;
    }
  }
  p.x = clamp(p.x, 40, WORLD_W - 40);
  p.y = clamp(p.y, 40, WORLD_H - 40);
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { p.x = 1200; p.y = 1420; }
  if (!Number.isFinite(p.vx)) p.vx = 0;
  if (!Number.isFinite(p.vy)) p.vy = 0;
}

function playerAttack(g) {
  const p = g.player;
  if (p.atkCd > 0 || p.dead) return;
  p.atkCd = 0.44;
  p.atkTimer = 0.34;
  p.atkHit = false;
  g.audio.play('swing');
}

function applyAttackHit(g) {
  const p = g.player;
  const reach = 58 + (p.reach || 0), arc = 1.2;
  for (const e of g.enemies.slice()) {
    const d = dist(p.x, p.y, e.x, e.y);
    if (d < reach + e.r && Math.abs(angDiff(angTo(p.x, p.y, e.x, e.y), p.face)) < arc) {
      damageEnemy(g, e, p.dmg, e.x - p.x, e.y - p.y);
      g.hitStop = Math.max(g.hitStop || 0, 0.05);
    }
  }
  for (const b of g.bosses) {
    if (!b.active || b.dead) continue;
    const airborne = b.flying && b.altitude > 40;
    if (airborne) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < reach + b.r && Math.abs(angDiff(angTo(p.x, p.y, b.x, b.y), p.face)) < arc) {
      damageBoss(g, b, p.dmg);
      g.hitStop = Math.max(g.hitStop || 0, 0.075);
    }
  }
  for (const c of g.crates) {
    if (c.hp <= 0) continue;
    if (dist(p.x, p.y, c.x, c.y) < reach + 16 && Math.abs(angDiff(angTo(p.x, p.y, c.x, c.y), p.face)) < arc) {
      c.hp--; c.shake = 0.2;
      spawnParticles(g, c.x, c.y - 6, 6, { color: '#c9a06a', speed: 120, life: 0.4 });
      if (c.hp <= 0) {
        for (let i = 0; i < 5; i++) spawnPickup(g, c.x, c.y - 6, 'coin', 1);
        if (Math.random() < 0.5) spawnPickup(g, c.x, c.y - 6, 'potion', 1);
        if (Math.random() < 0.35) spawnPickup(g, c.x, c.y - 6, 'item', rollDrop(g, 'crate'));
        g.audio.play('boom');
      }
    }
  }
  spawnParticles(g, p.x + Math.cos(p.face) * 34, p.y + Math.sin(p.face) * 34, 4, {
    color: '#ffe9b0', speed: 90, life: 0.24, angle: p.face, spread: 0.7
  });
}

function playerDash(g) {
  const p = g.player;
  if (p.dashCd > 0 || p.dead) return;
  p.dashCd = 1.05;
  p.dashT = 0.17;
  p.inv = Math.max(p.inv, 0.3);
  g.audio.play('dash');
}

function usePotion(g) {
  const p = g.player;
  if (p.potions <= 0 || p.hp >= p.maxHp) { toast(g.ui, p.potions <= 0 ? 'مفيش جرعات' : 'قلبك مليان', 1200); return; }
  p.potions--;
  p.hp = Math.min(p.maxHp, p.hp + 2);
  spawnParticles(g, p.x, p.y, 14, { color: '#8ef0a8', speed: 90, life: 0.6 });
  g.audio.play('pickup');
  syncHud(g);
}

function summonBot(g) {
  const p = g.player;
  const alive = g.bots.filter((b) => !b.dead).length;
  if (p.bots <= 0) { toast(g.ui, 'معندكش بوتات. اشتريها من التاجر أو من لوحة الأدمن', 2000); return; }
  if (alive >= p.bots) { toast(g.ui, 'كل البوتات بتاعتك شغالة', 1400); return; }
  spawnBot(g, p.x, p.y);
  g.audio.play('shoot');
  toast(g.ui, 'بوت مساعد نزل الميدان', 1400);
}

function updateEnemies(g, dt) {
  const p = g.player;
  for (const e of g.enemies) {
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt);
    const target = nearestTarget(g, e.x, e.y, 420);
    if (!target) {
      // idle wander around home
      e.wander += (Math.random() - 0.5) * dt * 3;
      const d = dist(e.x, e.y, e.homeX, e.homeY);
      const a = d > 150 ? angTo(e.x, e.y, e.homeX, e.homeY) : e.wander;
      e.vx = lerp(e.vx, Math.cos(a) * e.speed * 0.4, dt * 3);
      e.vy = lerp(e.vy, Math.sin(a) * e.speed * 0.4, dt * 3);
    } else {
      const d = dist(e.x, e.y, target.x, target.y);
      const a = angTo(e.x, e.y, target.x, target.y);
      if (e.ranged) {
        const want = 165;
        const push = d < want - 25 ? -1 : d > want + 25 ? 1 : 0;
        e.vx = lerp(e.vx, Math.cos(a) * e.speed * push, dt * 4);
        e.vy = lerp(e.vy, Math.sin(a) * e.speed * push, dt * 4);
        e.cd -= dt;
        if (e.cd <= 0 && d < 320) {
          e.cd = e.robot ? 1.5 : 1.9;
          const shots = e.robot ? 3 : 1;
          for (let i = 0; i < shots; i++) {
            setTimeout(() => {
              if (e.dead) return;
              spawnProj(g, {
                x: e.x, y: e.y - 6, vx: Math.cos(a + (Math.random() - 0.5) * 0.14) * 235,
                vy: Math.sin(a + (Math.random() - 0.5) * 0.14) * 235, r: 5, dmg: e.dmg,
                color: e.robot ? '#7fe0ff' : '#c89bff', team: 'enemy', life: 2.2
              });
              g.audio.play('shoot');
            }, i * 130);
          }
        }
      } else if (e.charger) {
        if (e.windup > 0) {
          e.windup -= dt;
          e.vx *= 0.86; e.vy *= 0.86;
          if (e.windup <= 0) {
            e.charge = 0.55;
            e.chargeAngle = a;
          }
        } else if (e.charge > 0) {
          e.charge -= dt;
          e.vx = Math.cos(e.chargeAngle) * 330;
          e.vy = Math.sin(e.chargeAngle) * 330;
          if (Math.random() < 0.4) spawnParticles(g, e.x, e.y + 10, 1, { color: '#b99a7a', speed: 40, life: 0.35, size: 4 });
        } else {
          e.vx = lerp(e.vx, Math.cos(a) * e.speed, dt * 3);
          e.vy = lerp(e.vy, Math.sin(a) * e.speed, dt * 3);
          if (d < 210 && e.cd <= 0) { e.windup = 0.65; e.cd = 2.4; }
        }
        e.cd -= dt;
      } else {
        if (e.blinker && d > 150 && e.cd <= 0) {
          e.cd = 2.6;
          spawnParticles(g, e.x, e.y, 10, { color: '#6b4fa0', speed: 120, life: 0.4 });
          const aa = a + (Math.random() - 0.5) * 0.6;
          e.x += Math.cos(aa) * Math.min(170, d - 60);
          e.y += Math.sin(aa) * Math.min(170, d - 60);
          spawnParticles(g, e.x, e.y, 10, { color: '#6b4fa0', speed: 120, life: 0.4 });
        }
        e.cd -= dt;
        const sp = e.type === 'shade' ? 1 : 1;
        e.vx = lerp(e.vx, Math.cos(a) * e.speed * sp, dt * 4);
        e.vy = lerp(e.vy, Math.sin(a) * e.speed * sp, dt * 4);
      }
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    for (const s of g.solids) {
      if (dist2(e.x, e.y, s.x, s.y) < (s.r + e.r) * (s.r + e.r)) {
        const a = angTo(s.x, s.y, e.x, e.y);
        e.x = s.x + Math.cos(a) * (s.r + e.r);
        e.y = s.y + Math.sin(a) * (s.r + e.r);
      }
    }
    e.x = clamp(e.x, 40, WORLD_W - 40); e.y = clamp(e.y, 40, WORLD_H - 40);
    if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) { e.x = e.homeX; e.y = e.homeY; e.vx = 0; e.vy = 0; }
    // contact damage to player
    if (!p.dead && dist(e.x, e.y, p.x, p.y) < e.r + p.r) {
      if (e.charge > 0) hurtPlayer(g, e.dmg, e.x, e.y);
      else hurtPlayer(g, e.dmg, e.x, e.y);
    }
    // damage ally bots
    for (const b of g.bots) {
      if (b.dead) continue;
      if (dist(e.x, e.y, b.x, b.y) < e.r + b.r) {
        b.hp -= e.dmg * dt * 2.2; b.flash = 0.1;
        if (b.hp <= 0) {
          b.dead = true; b.respawn = 9;
          spawnParticles(g, b.x, b.y, 14, { color: '#7fe0ff', speed: 160, life: 0.6 });
        }
      }
    }
  }
}

function nearestTarget(g, x, y, range) {
  const p = g.player;
  let best = null, bestD = range;
  if (!p.dead) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) { best = p; bestD = d; }
  }
  for (const b of g.bots) {
    if (b.dead) continue;
    const d = dist(x, y, b.x, b.y);
    if (d < bestD * 0.9) { best = b; bestD = d; }
  }
  return best;
}

function updateBots(g, dt) {
  const p = g.player;
  for (const b of g.bots) {
    b.flash = Math.max(0, b.flash - dt);
    if (b.dead) {
      b.respawn -= dt;
      if (b.respawn <= 0) { b.dead = false; b.hp = b.maxHp; b.x = p.x + 30; b.y = p.y; }
      continue;
    }
    b.t += dt;
    // find target
    let target = null, bestD = 300;
    for (const e of g.enemies) {
      const d = dist(b.x, b.y, e.x, e.y);
      if (d < bestD) { target = e; bestD = d; }
    }
    for (const bo of g.bosses) {
      if (!bo.active || bo.dead) continue;
      const d = dist(b.x, b.y, bo.x, bo.y);
      if (d < bestD) { target = bo; bestD = d; }
    }
    const followDist = dist(b.x, b.y, p.x, p.y);
    let tx = p.x, ty = p.y;
    if (target) {
      const a = angTo(b.x, b.y, target.x, target.y);
      const keep = 150;
      tx = target.x - Math.cos(a) * keep;
      ty = target.y - Math.sin(a) * keep;
      b.cd -= dt;
      if (b.cd <= 0 && bestD < 290) {
        b.cd = 0.62;
        const aa = angTo(b.x, b.y, target.x, target.y) + (Math.random() - 0.5) * 0.1;
        spawnProj(g, {
          x: b.x, y: b.y - 4, vx: Math.cos(aa) * 380, vy: Math.sin(aa) * 380,
          r: 4, dmg: 1, color: '#8ef2ff', team: 'ally', life: 1.2
        });
        g.audio.play('shoot');
      }
    } else if (followDist > 90) {
      const a = angTo(b.x, b.y, p.x, p.y);
      tx = p.x - Math.cos(a) * 55; ty = p.y - Math.sin(a) * 55;
    } else { tx = b.x; ty = b.y; }
    const a = angTo(b.x, b.y, tx, ty);
    const sp = followDist > 320 ? 230 : 150;
    b.vx = lerp(b.vx, Math.cos(a) * sp, dt * 5);
    b.vy = lerp(b.vy, Math.sin(a) * sp, dt * 5);
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.x = clamp(b.x, 40, WORLD_W - 40); b.y = clamp(b.y, 40, WORLD_H - 40);
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) { b.x = p.x + 40; b.y = p.y + 20; }
  }
}

function updateProjectiles(g, dt) {
  const p = g.player;
  for (const pr of g.projectiles) {
    pr.life -= dt;
    if (pr.gravity) {
      pr.vy += pr.gravity * dt;
      if (pr.y >= pr.targetY && pr.vy > 0) {
        pr.life = 0;
        if (pr.aoe) {
          spawnParticles(g, pr.x, pr.y, 20, { color: '#ffb066', speed: 220, life: 0.5 });
          if (dist(pr.x, pr.y, p.x, p.y) < pr.aoe) hurtPlayer(g, pr.dmg, pr.x, pr.y);
          g.audio.play('boom');
          g.cam.shake = Math.max(g.cam.shake, 7);
        }
        continue;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.team === 'none') continue;
    if (pr.trail) { pr.trail.push({ x: pr.x, y: pr.y }); if (pr.trail.length > 6) pr.trail.shift(); }
    if (pr.team === 'enemy' || pr.team === 'boss') {
      if (!p.dead && dist(pr.x, pr.y, p.x, p.y) < pr.r + p.r) {
        hurtPlayer(g, pr.dmg, pr.x, pr.y);
        if (!pr.pierce) pr.life = 0;
      }
      for (const b of g.bots) {
        if (b.dead) continue;
        if (dist(pr.x, pr.y, b.x, b.y) < pr.r + b.r) {
          b.hp -= pr.dmg; b.flash = 0.12;
          if (b.hp <= 0) { b.dead = true; b.respawn = 9; spawnParticles(g, b.x, b.y, 12, { color: '#7fe0ff', speed: 150, life: 0.5 }); }
          if (!pr.pierce) pr.life = 0;
        }
      }
    } else {
      for (const e of g.enemies.slice()) {
        if (dist(pr.x, pr.y, e.x, e.y) < pr.r + e.r) {
          damageEnemy(g, e, pr.dmg, pr.vx, pr.vy);
          if (!pr.pierce) { pr.life = 0; break; }
        }
      }
      for (const bo of g.bosses) {
        if (!bo.active || bo.dead) continue;
        if (dist(pr.x, pr.y, bo.x, bo.y) < pr.r + bo.r) {
          damageBoss(g, bo, pr.dmg);
          if (!pr.pierce) { pr.life = 0; break; }
        }
      }
    }
  }
  g.projectiles = g.projectiles.filter((pr) => pr.life > 0);
}

function updateParticles(g, dt) {
  for (const pa of g.particles) {
    pa.life -= dt;
    pa.x += pa.vx * dt; pa.y += pa.vy * dt;
    pa.vy += (pa.gravity || 0) * dt;
    const d = 1 - (pa.drag || 0) * dt;
    pa.vx *= d; pa.vy *= d;
  }
  g.particles = g.particles.filter((pa) => pa.life > 0);
}

function updatePickups(g, dt) {
  const p = g.player;
  for (const pk of g.pickups) {
    pk.t += dt;
    pk.vy += 620 * dt;
    pk.x += pk.vx * dt; pk.y += pk.vy * dt;
    if (pk.y > pk.ground) { pk.y = pk.ground; pk.vy *= -0.42; pk.vx *= 0.7; if (Math.abs(pk.vy) < 26) pk.vy = 0; }
    const d = dist(pk.x, pk.y, p.x, p.y);
    if (d < 90 && !p.dead) {
      const a = angTo(pk.x, pk.y, p.x, p.y);
      pk.x += Math.cos(a) * 240 * dt; pk.y += Math.sin(a) * 240 * dt;
    }
    if (d < 20 && !p.dead) {
      pk.dead = true;
      if (pk.type === 'coin') { p.coins += pk.value; g.audio.play('coin'); }
      else if (pk.type === 'stone') { p.stones++; g.audio.play('pickup'); g.cam.shake = 4; syncHud(g); checkShrine(g); }
      else if (pk.type === 'potion') { p.potions++; g.audio.play('pickup'); syncHud(g); }
      else if (pk.type === 'heart') { p.maxHp++; p.hp = p.maxHp; g.audio.play('win'); syncHud(g); }
      else if (pk.type === 'key') { g.keys[pk.value] = true; g.audio.play('win'); syncHud(g); }
      else if (pk.type === 'item') { addItem(g, pk.value, 1); g.audio.play('pickup'); }
    }
  }
  g.pickups = g.pickups.filter((pk) => !pk.dead);
}

function syncHud(g) {
  const ui = g.ui, p = g.player;
  const hearts = [];
  for (let i = 0; i < p.maxHp; i++) hearts.push('<span class="vale-heart' + (i < p.hp ? '' : ' off') + '">♥</span>');
  ui.hearts.innerHTML = hearts.join('');
  ui.chip('stones').textContent = String(p.stones);
  ui.chip('coins').textContent = String(p.coins);
  ui.chip('potions').textContent = String(p.potions);
  ui.chip('bots').textContent = String(p.bots);
}

/* ---------------- bosses ---------------- */
const BOSS_ORDER = ['terravore', 'bonecoil', 'cinderwing'];

function spawnBoss(g, id, x, y) {
  const spot = BOSS_SPOTS[id];
  if (!spot) return null;
  const b = {
    kind: 'boss', id, x: x === undefined ? spot.x : x, y: y === undefined ? spot.y : y,
    homeX: spot.x, homeY: spot.y,
    r: id === 'terravore' ? 46 : id === 'bonecoil' ? 38 : 40,
    hp: spot.hp, maxHp: spot.hp, active: false, dead: false, flash: 0,
    t: Math.random() * 3, angle: 0, state: 'idle', stateT: 2.4, enraged: false,
    flying: id === 'cinderwing', altitude: 0, wings: 0, phase: 1,
    name: spot.ar, en: spot.en, key: spot.key, summonT: 0, hitCd: 0, trail: []
  };
  g.bosses.push(b);
  return b;
}

function activateBoss(g, b) {
  b.active = true;
  b.state = 'idle';
  b.stateT = 1.6;
  g.audio.play('boss');
  g.cam.shake = 14;
  toast(g.ui, b.name + ' صحي!', 2200);
  g.ui.bossbar.classList.remove('hidden');
  g.ui.bossname.textContent = b.name + ' · ' + b.en;
  syncBossBar(g, b);
}

function syncBossBar(g, b) {
  if (!b) return;
  const pct = Math.max(0, b.hp / b.maxHp) * 100;
  g.ui.bossfill.style.width = pct.toFixed(1) + '%';
  g.ui.bossfill.parentElement.classList.toggle('enraged', !!b.enraged);
}

function damageBoss(g, b, dmg) {
  if (!b.active || b.dead) return;
  b.hp -= dmg;
  b.flash = 0.14;
  g.hitStop = Math.max(g.hitStop || 0, 0.07);
  spawnParticles(g, b.x + (Math.random() - 0.5) * 30, b.y + (Math.random() - 0.5) * 30, 7, {
    color: b.id === 'cinderwing' ? '#ffb04a' : b.id === 'bonecoil' ? '#c8ffcf' : '#ffb27a',
    speed: 150, life: 0.45
  });
  g.audio.play('hit');
  syncBossBar(g, b);
  if (b.hp <= 0) killBoss(g, b);
}

function killBoss(g, b) {
  b.dead = true;
  b.active = false;
  g.stats.bossesKilled++;
  g.keys[b.key] = true;
  g.cam.shake = 20;
  g.audio.play('win');
  spawnParticles(g, b.x, b.y, 60, { color: '#ffd27a', speed: 260, life: 1.1, size: 4 });
  spawnParticles(g, b.x, b.y, 30, { color: '#fff', speed: 140, life: 0.8 });
  for (let i = 0; i < 22; i++) spawnPickup(g, b.x, b.y, 'coin', 2);
  spawnPickup(g, b.x, b.y, 'heart', 1);
  for (let i = 0; i < 2; i++) spawnPickup(g, b.x + (i ? 30 : -30), b.y, 'item', rollDrop(g, 'boss'));
  spawnPickup(g, b.x + 24, b.y, 'potion', 1);
  g.ui.bossbar.classList.add('hidden');
  toast(g.ui, b.name + ' اتهزم! خدت ختمه', 3000);
  syncHud(g);
  checkShrine(g);
}

function bossAoe(g, x, y, radius, dmg, color) {
  const p = g.player;
  spawnParticles(g, x, y, 18, { color: color || '#ffb066', speed: radius * 1.4, life: 0.5 });
  g.projectiles.push({ x, y, vx: 0, vy: 0, r: radius, dmg, team: 'none', life: 0.14, color, kind: 'burst' });
  if (!p.dead && dist(x, y, p.x, p.y) < radius) hurtPlayer(g, dmg, x, y);
}

function updateBosses(g, dt) {
  const p = g.player;
  for (const b of g.bosses) {
    if (b.dead) continue;
    b.flash = Math.max(0, b.flash - dt);
    b.hitCd = Math.max(0, b.hitCd - dt);
    const d = dist(b.x, b.y, p.x, p.y);
    if (!b.active) {
      if (d < 330 && !p.dead) activateBoss(g, b);
      continue;
    }
    if (d > 900) { b.active = false; b.hp = Math.min(b.maxHp, b.hp + 40); g.ui.bossbar.classList.add('hidden'); continue; }
    b.t += dt;
    b.angle = angTo(b.x, b.y, p.x, p.y);
    if (!b.enraged && b.hp < b.maxHp * 0.5) {
      b.enraged = true;
      toast(g.ui, b.name + ' اتجنن!', 2200);
      g.audio.play('boss');
      g.cam.shake = 12;
      syncBossBar(g, b);
    }
    if (b.id === 'terravore') updateTerravore(g, b, dt, d);
    else if (b.id === 'bonecoil') updateBonecoil(g, b, dt, d);
    else updateCinderwing(g, b, dt, d);
    // body contact damage
    if (!p.dead && d < b.r + p.r - 4 && b.hitCd <= 0) {
      hurtPlayer(g, 1, b.x, b.y);
      b.hitCd = 0.8;
    }
    b.x = clamp(b.x, 60, WORLD_W - 60);
    b.y = clamp(b.y, 60, WORLD_H - 60);
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) { b.x = b.homeX; b.y = b.homeY; }
  }
}

function bossMove(b, angle, speed, dt) {
  b.x += Math.cos(angle) * speed * dt;
  b.y += Math.sin(angle) * speed * dt;
}

function updateTerravore(g, b, dt, d) {
  const p = g.player;
  b.stateT -= dt;
  const rage = b.enraged ? 1.45 : 1;
  if (b.state === 'idle') {
    if (d > 95) bossMove(b, b.angle, 46 * rage, dt);
    if (b.stateT <= 0) {
      const opts = ['rocks', 'slam', 'charge'];
      if (b.enraged) opts.push('rain', 'rocks');
      b.state = opts[Math.floor(Math.random() * opts.length)];
      b.stateT = b.state === 'rocks' ? 1.0 : b.state === 'slam' ? 0.85 : b.state === 'charge' ? 0.7 : 1.0;
      b.acted = false;
      g.audio.play('boss');
    }
  } else if (b.state === 'rocks') {
    if (!b.acted && b.stateT < 0.35) {
      b.acted = true;
      for (let i = 0; i < 3; i++) {
        const tx = p.x + (Math.random() - 0.5) * 90, ty = p.y + (Math.random() - 0.5) * 90;
        const ang = angTo(b.x, b.y - 30, tx, ty);
        const sp = 300;
        spawnProj(g, {
          x: b.x, y: b.y - 30, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          r: 11, dmg: 1, team: 'boss', life: 2.4, color: '#c9a06a', kind: 'rock',
          gravity: 260, targetY: ty, aoe: 56
        });
      }
      g.audio.play('boom');
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.5 / rage; }
  } else if (b.state === 'slam') {
    if (!b.acted && b.stateT < 0.3) {
      b.acted = true;
      g.cam.shake = 18;
      g.audio.play('boom');
      bossAoe(g, b.x, b.y, 150, 2, '#ffb066');
      spawnProj(g, { x: b.x, y: b.y, vx: 0, vy: 0, r: 20, dmg: 0, team: 'none', life: 0.6, color: '#ffcf8a', kind: 'ring', aoe: 0, ringR: 150 });
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.4 / rage; }
  } else if (b.state === 'charge') {
    if (b.stateT > 0.1) { b.chargeAngle = b.angle; }
    else { bossMove(b, b.chargeAngle, 420, dt); if (Math.random() < 0.5) spawnParticles(g, b.x, b.y + 18, 1, { color: '#b99a7a', speed: 40, life: 0.4, size: 5 }); }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.7 / rage; }
  } else if (b.state === 'rain') {
    if (!b.acted) {
      b.acted = true;
      for (let i = 0; i < 8; i++) {
        const tx = p.x + (Math.random() - 0.5) * 260, ty = p.y + (Math.random() - 0.5) * 260;
        spawnProj(g, {
          x: tx, y: ty - 420, vx: 0, vy: 340, r: 10, dmg: 1, team: 'boss', life: 3,
          color: '#b98a5a', kind: 'rock', gravity: 0, targetY: ty, aoe: 48
        });
      }
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.6 / rage; }
  }
}

function updateBonecoil(g, b, dt, d) {
  const p = g.player;
  b.stateT -= dt;
  const rage = b.enraged ? 1.4 : 1;
  b.wings += dt * 4;
  if (b.state === 'idle') {
    // circle the player
    const orbit = b.angle + Math.PI / 2;
    if (d > 130) bossMove(b, b.angle, 70 * rage, dt);
    else bossMove(b, orbit, 90 * rage, dt);
    if (b.stateT <= 0) {
      const opts = ['lunge', 'spit', 'coil'];
      if (b.enraged) opts.push('lunge');
      b.state = opts[Math.floor(Math.random() * opts.length)];
      b.stateT = b.state === 'lunge' ? 0.75 : b.state === 'spit' ? 0.6 : 0.8;
      b.acted = false;
      g.audio.play('boss');
    }
    if (b.enraged && !b.summoned && b.hp < b.maxHp * 0.6) {
      b.summoned = true;
      for (let i = 0; i < 2; i++) spawnEnemy(g, 'shade', b.x + (i ? 60 : -60), b.y + 40);
      toast(g.ui, 'بونكويل نادى أعوانه', 1800);
    }
  } else if (b.state === 'lunge') {
    if (b.stateT > 0.15) { b.chargeAngle = b.angle; }
    else { bossMove(b, b.chargeAngle, 520, dt); if (Math.random() < 0.6) spawnParticles(g, b.x, b.y, 1, { color: '#9cffb0', speed: 30, life: 0.4 }); }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.5 / rage; }
  } else if (b.state === 'spit') {
    if (!b.acted && b.stateT < 0.25) {
      b.acted = true;
      for (let i = -1; i <= 1; i++) {
        const a = b.angle + i * 0.24;
        spawnProj(g, { x: b.x, y: b.y - 10, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, r: 6, dmg: 1, team: 'boss', life: 2, color: '#d8ffd0', kind: 'bone' });
      }
      g.audio.play('shoot');
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.4 / rage; }
  } else if (b.state === 'coil') {
    if (!b.acted && b.stateT < 0.3) {
      b.acted = true;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        spawnProj(g, { x: b.x, y: b.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 6, dmg: 1, team: 'boss', life: 2.2, color: '#c8ffcf', kind: 'bone' });
      }
      g.audio.play('boom');
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.8 / rage; }
  }
}

function updateCinderwing(g, b, dt, d) {
  const p = g.player;
  b.stateT -= dt;
  const rage = b.enraged ? 1.4 : 1;
  b.wings += dt * (b.state === 'dive' ? 6 : 3.4);
  b.altitude = lerp(b.altitude, b.state === 'dive' ? 0 : 62, dt * 2.4);
  if (b.state === 'idle') {
    // hover around the player
    const orbit = b.angle + Math.PI / 2.2;
    bossMove(b, orbit, 110 * rage, dt);
    if (d < 240) bossMove(b, b.angle + Math.PI, 60, dt);
    if (b.stateT <= 0) {
      const opts = ['breath', 'dive', 'rain'];
      b.state = opts[Math.floor(Math.random() * opts.length)];
      b.stateT = b.state === 'breath' ? 1.5 : b.state === 'dive' ? 1.25 : 1.1;
      b.acted = false;
      g.audio.play('boss');
    }
    if (!b.summoned && b.hp < b.maxHp * 0.5) {
      b.summoned = true;
      for (let i = 0; i < 2; i++) spawnEnemy(g, 'spitter', b.x + (i ? 70 : -70), b.y + 60);
      toast(g.ui, 'سايندروينج نادى جمراته', 1800);
    }
  } else if (b.state === 'breath') {
    if (b.stateT < 1.05) {
      const a = b.angle;
      for (let i = 0; i < 3; i++) {
        const aa = a + (Math.random() - 0.5) * 0.5;
        spawnParticles(g, b.x + Math.cos(a) * 26, b.y + Math.sin(a) * 26, 1, {
          color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd166', speed: 330, life: 0.55, angle: aa, spread: 0.5, size: 5
        });
      }
      if (!p.dead && d < 250 && Math.abs(angDiff(angTo(b.x, b.y, p.x, p.y), a)) < 0.42) {
        if (b.hitCd <= 0) { hurtPlayer(g, 1, b.x, b.y); b.hitCd = 0.55; }
      }
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.5 / rage; }
  } else if (b.state === 'dive') {
    if (b.stateT > 0.45) { b.diveX = p.x; b.diveY = p.y; bossMove(b, b.angle, 220, dt); }
    else {
      bossMove(b, angTo(b.x, b.y, b.diveX || p.x, b.diveY || p.y), 520, dt);
      if (!b.acted && (dist(b.x, b.y, b.diveX || p.x, b.diveY || p.y) < 40 || b.stateT < 0.1)) {
        b.acted = true;
        bossAoe(g, b.x, b.y, 130, 2, '#ff9b3a');
        g.cam.shake = 14;
        g.audio.play('boom');
      }
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.6 / rage; }
  } else if (b.state === 'rain') {
    if (!b.acted) {
      b.acted = true;
      for (let i = 0; i < 7; i++) {
        const tx = p.x + (Math.random() - 0.5) * 240, ty = p.y + (Math.random() - 0.5) * 240;
        spawnProj(g, {
          x: tx, y: ty - 380, vx: 0, vy: 300, r: 9, dmg: 1, team: 'boss', life: 3,
          color: '#ff9b3a', kind: 'ember', gravity: 0, targetY: ty, aoe: 44
        });
      }
      g.audio.play('boom');
    }
    if (b.stateT <= 0) { b.state = 'idle'; b.stateT = 1.5 / rage; }
  }
}

/* ---------------- drawing ---------------- */
function nightAmount(time) {
  // 0 = full day, 1 = deep night
  const t = time % 1;
  const day = Math.sin((t - 0.25) * TAU);
  return Math.pow(clamp(0.5 - day * 0.5, 0, 1), 1.35) * 0.72;
}

function drawTree(c, p) {
  const s = p.scale || 1;
  const sway = Math.sin(p.seed * 12 + 0) * 0.01;
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(7, 3, 22 * s, 8 * s, 0, 0, TAU); c.fill();
  // trunk with bark
  const trunk = c.createLinearGradient(-6 * s, 0, 6 * s, 0);
  trunk.addColorStop(0, '#3d2b1d');
  trunk.addColorStop(0.5, '#5a4028');
  trunk.addColorStop(1, '#33241a');
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(-5 * s, 4); c.quadraticCurveTo(-3 * s, -12 * s, -2.4 * s, -24 * s);
  c.lineTo(2.4 * s, -24 * s); c.quadraticCurveTo(3 * s, -12 * s, 5 * s, 4);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-1 * s, 2); c.lineTo(-0.6 * s, -18 * s); c.stroke();
  // canopy: dark base, mid, rim light
  c.rotate(sway);
  const layers = [
    { r: 26, y: -40, col: '#1f3d2b' },
    { r: 22, y: -46, col: '#2b5236' },
    { r: 17, y: -52, col: '#356444' }
  ];
  for (const L of layers) {
    c.fillStyle = L.col;
    c.beginPath();
    c.arc(-L.r * 0.55 * s, L.y * s + 4 * s, L.r * 0.62 * s, 0, TAU);
    c.arc(L.r * 0.55 * s, L.y * s + 4 * s, L.r * 0.6 * s, 0, TAU);
    c.arc(0, L.y * s, L.r * s, 0, TAU);
    c.fill();
  }
  const rim = c.createRadialGradient(-8 * s, -58 * s, 2, -4 * s, -52 * s, 26 * s);
  rim.addColorStop(0, 'rgba(150,220,150,0.35)');
  rim.addColorStop(1, 'rgba(150,220,150,0)');
  c.fillStyle = rim;
  c.beginPath(); c.arc(-4 * s, -52 * s, 26 * s, 0, TAU); c.fill();
  c.restore();
}

function drawDeadTree(c, p) {
  const s = p.scale || 1;
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(4, 2, 14 * s, 6 * s, 0, 0, TAU); c.fill();
  c.strokeStyle = '#6b5a45'; c.lineWidth = 4 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -30 * s); c.stroke();
  c.lineWidth = 2.4 * s;
  c.beginPath(); c.moveTo(0, -18 * s); c.lineTo(-13 * s, -30 * s); c.moveTo(0, -22 * s); c.lineTo(12 * s, -34 * s); c.stroke();
  c.restore();
}

function drawRock(c, p) {
  const s = p.scale || 1;
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(3, 2, 18 * s, 7 * s, 0, 0, TAU); c.fill();
  c.fillStyle = '#8b909a';
  c.beginPath();
  c.moveTo(-16 * s, 0); c.lineTo(-9 * s, -16 * s); c.lineTo(4 * s, -20 * s); c.lineTo(15 * s, -8 * s); c.lineTo(12 * s, 0);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.beginPath(); c.moveTo(-9 * s, -16 * s); c.lineTo(4 * s, -20 * s); c.lineTo(2 * s, -9 * s); c.closePath(); c.fill();
  c.restore();
}

function drawSpike(c, p) {
  const s = p.scale || 1;
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(2, 2, 14 * s, 6 * s, 0, 0, TAU); c.fill();
  c.fillStyle = '#2b2328';
  c.beginPath(); c.moveTo(-11 * s, 0); c.lineTo(0, -30 * s); c.lineTo(11 * s, 0); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,120,40,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-2 * s, -4 * s); c.lineTo(1 * s, -22 * s); c.stroke();
  c.restore();
}

function drawBone(c, p) {
  const s = p.scale || 1;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.seed * TAU);
  c.strokeStyle = '#d8cdb4'; c.lineWidth = 3 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-9 * s, 0); c.lineTo(9 * s, 0); c.stroke();
  c.beginPath(); c.arc(-10 * s, 0, 2.6 * s, 0, TAU); c.stroke();
  c.beginPath(); c.arc(10 * s, 0, 2.6 * s, 0, TAU); c.stroke();
  c.restore();
}

function drawPillar(c, p) {
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(4, 4, 16, 7, 0, 0, TAU); c.fill();
  c.fillStyle = '#8d8d92';
  c.fillRect(-9, -52, 18, 54);
  c.fillStyle = '#a5a5ab';
  c.fillRect(-11, -58, 22, 8);
  c.fillStyle = 'rgba(0,0,0,0.16)';
  c.fillRect(2, -52, 7, 54);
  c.restore();
}

function drawCrate(c, cr) {
  c.save();
  c.translate(cr.x, cr.y);
  if (cr.shake > 0) c.rotate(Math.sin(cr.shake * 60) * 0.08);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(2, 3, 14, 6, 0, 0, TAU); c.fill();
  c.fillStyle = cr.hp > 1 ? '#a97b46' : '#8a6136';
  c.fillRect(-13, -24, 26, 26);
  c.strokeStyle = '#6f4d28'; c.lineWidth = 2;
  c.strokeRect(-13, -24, 26, 26);
  c.beginPath(); c.moveTo(-13, -24); c.lineTo(13, 2); c.moveTo(13, -24); c.lineTo(-13, 2); c.stroke();
  c.restore();
}

function drawWaypoint(c, w, t) {
  c.save();
  c.translate(w.x, w.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(0, 4, 24, 10, 0, 0, TAU); c.fill();
  c.fillStyle = '#5c5f6a';
  c.beginPath(); c.ellipse(0, 0, 22, 13, 0, 0, TAU); c.fill();
  c.strokeStyle = w.active ? '#8ef2ff' : 'rgba(200,210,220,0.4)';
  c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(0, 0, 15, 8, 0, 0, TAU); c.stroke();
  if (w.active) {
    c.fillStyle = 'rgba(142,242,255,' + (0.25 + Math.sin(t * 3) * 0.12) + ')';
    c.beginPath(); c.ellipse(0, -2, 13, 8, 0, 0, TAU); c.fill();
  }
  c.restore();
}

function drawShrine(c, g, t) {
  const x = 1200, y = 1250;
  const done = g.keys.sigilTerra && g.keys.sigilBone && g.keys.sigilCinder;
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath(); c.ellipse(0, 8, 54, 20, 0, 0, TAU); c.fill();
  c.fillStyle = '#6f6f78';
  c.beginPath(); c.ellipse(0, 0, 50, 26, 0, 0, TAU); c.fill();
  c.fillStyle = '#7f7f8a';
  c.fillRect(-40, -12, 10, 12); c.fillRect(30, -12, 10, 12);
  // arch
  c.strokeStyle = '#8d8d96'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-30, -8); c.quadraticCurveTo(0, -92, 30, -8); c.stroke();
  // three sigil slots
  const slots = [
    { k: 'sigilTerra', a: -0.55, col: '#ff9b3a' },
    { k: 'sigilBone', a: 0, col: '#9cffb0' },
    { k: 'sigilCinder', a: 0.55, col: '#ffd166' }
  ];
  slots.forEach((s) => {
    const sx = Math.sin(s.a) * 34, sy = -34 - Math.cos(s.a) * 22;
    c.fillStyle = g.keys[s.k] ? s.col : 'rgba(20,20,24,0.75)';
    c.beginPath(); c.arc(sx, sy, 7, 0, TAU); c.fill();
    if (g.keys[s.k]) { c.shadowColor = s.col; c.shadowBlur = 16; c.fill(); c.shadowBlur = 0; }
  });
  // core
  const glow = done ? 0.55 + Math.sin(t * 2.5) * 0.2 : 0.16 + Math.sin(t * 1.6) * 0.05;
  const gr = c.createRadialGradient(0, -40, 2, 0, -40, 54);
  gr.addColorStop(0, 'rgba(255,236,180,' + glow + ')');
  gr.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = gr;
  c.beginPath(); c.arc(0, -40, 54, 0, TAU); c.fill();
  c.restore();
}

function drawNpc(c, n, t) {
  c.save();
  c.translate(n.x, n.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(0, 6, 12, 5, 0, 0, TAU); c.fill();
  c.fillStyle = n.color || '#c9a06a';
  c.beginPath(); c.moveTo(-9, 4); c.lineTo(-6, -18); c.lineTo(6, -18); c.lineTo(9, 4); c.closePath(); c.fill();
  c.fillStyle = '#e8c39a';
  c.beginPath(); c.arc(0, -24, 8, 0, TAU); c.fill();
  c.fillStyle = '#f4e6c8';
  c.beginPath(); c.arc(0, -28, 7, Math.PI, TAU); c.fill();
  if (n.marker) {
    c.fillStyle = 'rgba(255,220,120,' + (0.6 + Math.sin(t * 4) * 0.3) + ')';
    c.font = 'bold 16px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('!', 0, -44);
  }
  c.restore();
}

function drawPlayer(c, g) {
  const p = g.player;
  if (p.dead) return;
  const moving = p.moving;
  const phase = p.walkPhase;
  const bob = moving ? Math.abs(Math.sin(phase)) * 2.1 : Math.sin(g.t * 2) * 1.1;
  const lean = moving ? Math.sin(phase) * 0.05 : 0;
  c.save();
  c.translate(p.x, p.y);
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath(); c.ellipse(0, 9, 12.5, 5, 0, 0, TAU); c.fill();
  if (p.inv > 0 && Math.floor(g.t * 20) % 2 === 0) c.globalAlpha = 0.55;
  c.rotate(lean);
  // legs
  const swingA = moving ? Math.sin(phase) * 5 : 0;
  const swingB = moving ? Math.sin(phase + Math.PI) * 5 : 0;
  c.strokeStyle = '#2f2620'; c.lineWidth = 4.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-3, 5); c.lineTo(-3 + swingA, 12); c.stroke();
  c.beginPath(); c.moveTo(3, 5); c.lineTo(3 + swingB, 12); c.stroke();
  c.strokeStyle = '#4a3a2c'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-3 + swingA, 11); c.lineTo(-4 + swingA, 13); c.stroke();
  c.beginPath(); c.moveTo(3 + swingB, 11); c.lineTo(2 + swingB, 13); c.stroke();
  // cloak with shading
  const cg = c.createLinearGradient(-8, -16, 8, 10);
  cg.addColorStop(0, '#5a8ae0'); cg.addColorStop(0.55, '#3c66b4'); cg.addColorStop(1, '#243a6b');
  c.fillStyle = cg;
  c.beginPath();
  c.moveTo(-9.5, 7);
  c.quadraticCurveTo(-11, -8, -5, -13);
  c.quadraticCurveTo(0, -15.5, 5, -13);
  c.quadraticCurveTo(11, -8, 9.5, 7);
  c.quadraticCurveTo(0, 10, -9.5, 7);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(12,20,34,0.65)'; c.lineWidth = 1.2; c.stroke();
  // belt
  c.fillStyle = '#c9a06a';
  c.fillRect(-8, -1, 16, 2.6);
  c.fillStyle = '#e8c78a';
  c.fillRect(-2, -1, 4, 2.6);
  // head
  c.fillStyle = '#f2cda6';
  c.beginPath(); c.arc(0, -19 + bob, 7.6, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(90,60,40,0.35)'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#2b2118';
  c.beginPath(); c.arc(0, -22 + bob, 7.6, Math.PI * 1.02, Math.PI * 1.98); c.fill();
  c.fillStyle = '#3a2c1f';
  c.beginPath(); c.arc(-6, -20 + bob, 2.6, 0, TAU); c.arc(6, -20 + bob, 2.6, 0, TAU); c.fill();
  const fx = Math.cos(p.face) * 3, fy = Math.sin(p.face) * 2;
  c.fillStyle = '#20303f';
  c.beginPath(); c.arc(fx - 2.2, -19 + bob + fy, 1.35, 0, TAU); c.arc(fx + 2.2, -19 + bob + fy, 1.35, 0, TAU); c.fill();
  // sword with steel gradient and swing arc
  const swing = p.atkTimer > 0 ? 1 - p.atkTimer / 0.34 : 0;
  const arcAng = p.face + (p.atkTimer > 0 ? (swing < 0.35 ? -1.25 + swing * 1.4 : 0.75 - (swing - 0.35) * 1.9) : -0.35);
  c.save();
  c.translate(0, -6);
  c.rotate(arcAng);
  c.fillStyle = '#6b4a2a';
  c.fillRect(2, -1.6, 7, 3.2);
  c.fillStyle = '#c9a06a';
  c.fillRect(8.4, -2.6, 2.2, 5.2);
  const blade = c.createLinearGradient(10, 0, 32, 0);
  blade.addColorStop(0, '#e9eef2');
  blade.addColorStop(0.6, '#cfd8e0');
  blade.addColorStop(1, '#f8fbff');
  c.fillStyle = blade;
  c.beginPath();
  c.moveTo(10.5, -2.1); c.lineTo(28, -1.6); c.lineTo(32.5, 0); c.lineTo(28, 1.6); c.lineTo(10.5, 2.1);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,80,100,0.5)'; c.lineWidth = 0.8; c.stroke();
  c.restore();
  if (p.atkTimer > 0) {
    const a = p.atkTimer / 0.34;
    c.strokeStyle = 'rgba(255,246,210,' + (0.15 + (1 - a) * 0.5) + ')';
    c.lineWidth = 7.5; c.lineCap = 'round';
    c.beginPath(); c.arc(0, -6, 31, p.face - 1.15, p.face + 0.85); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,' + (0.1 + (1 - a) * 0.3) + ')';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(0, -6, 34, p.face - 1.0, p.face + 0.7); c.stroke();
  }
  c.restore();
}

function drawEnemy(c, e, t) {
  c.save();
  c.translate(e.x, e.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(0, e.r * 0.75, e.r * 0.9, e.r * 0.4, 0, 0, TAU); c.fill();
  const wob = Math.sin(t * 4 + e.t) * 1.6;
  if (e.type === 'gloom') {
    const gr = c.createRadialGradient(0, -4, 2, 0, 0, e.r + 6);
    gr.addColorStop(0, '#7fa6cf'); gr.addColorStop(1, '#2c3f57');
    c.fillStyle = gr;
    c.beginPath(); c.ellipse(0, wob, e.r, e.r * 0.95, 0, 0, TAU); c.fill();
    c.fillStyle = '#d9f2ff';
    c.beginPath(); c.arc(-4, -3 + wob, 2.1, 0, TAU); c.arc(4, -3 + wob, 2.1, 0, TAU); c.fill();
  } else if (e.type === 'spitter') {
    c.fillStyle = '#4a3a63';
    c.beginPath(); c.ellipse(0, 4, e.r * 0.9, e.r * 0.7, 0, 0, TAU); c.fill();
    c.fillStyle = '#9b6fd0';
    c.beginPath(); c.arc(0, -4 + wob, e.r * 0.85, Math.PI, TAU); c.fill();
    c.fillStyle = '#e6d2ff';
    c.beginPath(); c.arc(0, -6 + wob, 2.4, 0, TAU); c.fill();
  } else if (e.type === 'brute') {
    c.fillStyle = e.flash > 0 ? '#d0a184' : '#7a5138';
    c.beginPath(); c.roundRect ? c.roundRect(-e.r, -e.r, e.r * 2, e.r * 2, 6) : c.rect(-e.r, -e.r, e.r * 2, e.r * 2);
    c.fill();
    c.fillStyle = '#f4c25a';
    c.beginPath(); c.arc(-5, -6, 2.6, 0, TAU); c.arc(6, -6, 2.6, 0, TAU); c.fill();
    if (e.windup > 0) {
      c.strokeStyle = 'rgba(255,90,60,' + (0.4 + Math.sin(t * 24) * 0.3) + ')';
      c.lineWidth = 3; c.beginPath(); c.arc(0, 0, e.r + 7, 0, TAU); c.stroke();
    }
  } else if (e.type === 'shade') {
    c.globalAlpha = 0.85;
    const gr = c.createLinearGradient(0, -e.r * 1.6, 0, e.r);
    gr.addColorStop(0, '#8a6bc0'); gr.addColorStop(1, 'rgba(30,20,45,0.1)');
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(0, -e.r * 1.6 + wob);
    c.quadraticCurveTo(e.r, -e.r * 0.2, e.r * 0.6, e.r * 0.8);
    c.quadraticCurveTo(0, e.r * 0.4, -e.r * 0.6, e.r * 0.8);
    c.quadraticCurveTo(-e.r, -e.r * 0.2, 0, -e.r * 1.6 + wob);
    c.fill();
    c.fillStyle = '#e6c9ff';
    c.beginPath(); c.arc(-3, -6, 1.8, 0, TAU); c.arc(3, -6, 1.8, 0, TAU); c.fill();
  } else if (e.type === 'scrap') {
    c.fillStyle = e.flash > 0 ? '#dfe6ee' : '#8d939d';
    c.beginPath(); c.roundRect ? c.roundRect(-e.r, -e.r, e.r * 2, e.r * 1.7, 4) : c.rect(-e.r, -e.r, e.r * 2, e.r * 1.7);
    c.fill();
    c.fillStyle = '#3b4149';
    c.fillRect(-e.r, e.r * 0.4, e.r * 2, 4);
    c.fillStyle = '#7fe0ff';
    c.beginPath(); c.arc(0, -3, 3.2, 0, TAU); c.fill();
    c.strokeStyle = '#5b6169'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -e.r); c.lineTo(0, -e.r - 7); c.stroke();
    c.fillStyle = '#ff7a7a';
    c.beginPath(); c.arc(0, -e.r - 8, 2, 0, TAU); c.fill();
  }
  if (e.hp < e.maxHp) {
    const w = e.r * 2;
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fillRect(-w / 2, -e.r - 12, w, 4);
    c.fillStyle = '#ff6b6b';
    c.fillRect(-w / 2, -e.r - 12, w * (e.hp / e.maxHp), 4);
  }
  c.restore();
}

function drawBot(c, b, t) {
  c.save();
  c.translate(b.x, b.y);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(0, 8, 11, 5, 0, 0, TAU); c.fill();
  if (b.dead) { c.globalAlpha = 0.25; }
  c.fillStyle = b.flash > 0 ? '#ffffff' : '#5f6b7a';
  c.beginPath(); c.roundRect ? c.roundRect(-10, -10, 20, 18, 5) : c.rect(-10, -10, 20, 18);
  c.fill();
  c.fillStyle = '#8ef2ff';
  c.beginPath(); c.arc(0, -3, 3.4, 0, TAU); c.fill();
  c.strokeStyle = '#8ef2ff'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -15); c.stroke();
  c.fillStyle = 'rgba(142,242,255,' + (0.5 + Math.sin(t * 6) * 0.3) + ')';
  c.beginPath(); c.arc(0, -16, 2.4, 0, TAU); c.fill();
  if (b.hp < b.maxHp && !b.dead) {
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(-10, -22, 20, 3);
    c.fillStyle = '#8ef2ff'; c.fillRect(-10, -22, 20 * (b.hp / b.maxHp), 3);
  }
  c.restore();
}

function drawTerravore(c, b, t) {
  c.save();
  c.translate(b.x, b.y);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, 22, 44, 16, 0, 0, TAU); c.fill();
  const slam = b.state === 'slam' ? clamp(1 - b.stateT / 0.85, 0, 1) : 0;
  const armLift = b.state === 'slam' ? Math.sin(slam * Math.PI) * 26 : 0;
  const lean = b.state === 'charge' ? 0.12 : 0;
  c.rotate(lean);
  // legs
  c.fillStyle = '#5b524a';
  c.beginPath(); c.moveTo(-26, 18); c.lineTo(-14, -6); c.lineTo(-4, -4); c.lineTo(-12, 20); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(26, 18); c.lineTo(14, -6); c.lineTo(4, -4); c.lineTo(12, 20); c.closePath(); c.fill();
  // torso rocks
  const rocks = [[0, -34, 34, 26], [-20, -20, 20, 18], [20, -22, 18, 16], [0, -8, 30, 16]];
  rocks.forEach((r, i) => {
    c.fillStyle = i % 2 ? '#6b6259' : '#7a7067';
    c.beginPath();
    c.moveTo(r[0] - r[2], r[1] + r[3] * 0.4);
    c.lineTo(r[0] - r[2] * 0.6, r[1] - r[3] * 0.8);
    c.lineTo(r[0] + r[2] * 0.4, r[1] - r[3]);
    c.lineTo(r[0] + r[2], r[1] + r[3] * 0.2);
    c.lineTo(r[0] + r[2] * 0.5, r[1] + r[3]);
    c.closePath(); c.fill();
  });
  // ember core
  const pulse = 0.6 + Math.sin(t * 4) * 0.25 + (b.enraged ? 0.2 : 0);
  const gr = c.createRadialGradient(0, -22, 2, 0, -22, 26);
  gr.addColorStop(0, 'rgba(255,220,150,' + pulse + ')');
  gr.addColorStop(0.45, 'rgba(255,120,40,' + pulse * 0.8 + ')');
  gr.addColorStop(1, 'rgba(255,90,20,0)');
  c.fillStyle = gr;
  c.beginPath(); c.arc(0, -22, 26, 0, TAU); c.fill();
  // arms
  c.fillStyle = '#655c53';
  c.save(); c.translate(-30, -26 - armLift); c.rotate(-0.3);
  c.beginPath(); c.ellipse(0, 0, 13, 18, 0, 0, TAU); c.fill();
  c.restore();
  c.save(); c.translate(30, -26 - armLift); c.rotate(0.3);
  c.beginPath(); c.ellipse(0, 0, 13, 18, 0, 0, TAU); c.fill();
  c.restore();
  // head
  c.fillStyle = '#877c72';
  c.beginPath();
  c.moveTo(-14, -52); c.lineTo(-8, -74); c.lineTo(0, -66); c.lineTo(8, -74); c.lineTo(14, -52);
  c.closePath(); c.fill();
  c.fillStyle = '#ffca6a';
  c.beginPath(); c.arc(-5, -58, 2.8, 0, TAU); c.arc(5, -58, 2.8, 0, TAU); c.fill();
  // horns
  c.strokeStyle = '#9a8f83'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-12, -70); c.quadraticCurveTo(-24, -84, -14, -90); c.stroke();
  c.beginPath(); c.moveTo(12, -70); c.quadraticCurveTo(24, -84, 14, -90); c.stroke();
  if (b.state === 'slam') {
    c.strokeStyle = 'rgba(255,140,60,' + (0.25 + slam * 0.5) + ')';
    c.lineWidth = 4;
    c.beginPath(); c.arc(0, 10, 60 + slam * 90, 0, TAU); c.stroke();
  }
  if (b.flash > 0) { c.globalAlpha = b.flash * 4; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -30, 34, 0, TAU); c.fill(); }
  c.restore();
}

function drawBonecoil(c, b, t) {
  c.save();
  c.translate(b.x, b.y);
  c.fillStyle = 'rgba(0,0,0,0.32)';
  c.beginPath(); c.ellipse(0, 18, 34, 12, 0, 0, TAU); c.fill();
  const segs = 9;
  for (let i = segs; i >= 0; i--) {
    const d = i * 15;
    const wob = Math.sin(t * 3 - i * 0.6) * (4 + i * 1.6);
    const ang = b.angle + Math.PI + Math.sin(t * 2 - i * 0.5) * 0.25;
    const sx = Math.cos(ang) * d + Math.cos(ang + Math.PI / 2) * wob;
    const sy = Math.sin(ang) * d + Math.sin(ang + Math.PI / 2) * wob * 0.6;
    const rr = 13 - i * 0.7;
    c.fillStyle = i % 2 ? '#e8e0c8' : '#d6ccb2';
    c.beginPath(); c.ellipse(sx, sy, rr, rr * 0.86, ang, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,80,60,0.35)'; c.lineWidth = 1.4; c.stroke();
  }
  // skull head
  c.save();
  c.rotate(b.angle + Math.PI / 2);
  c.fillStyle = '#f2ecd8';
  c.beginPath(); c.ellipse(0, -6, 16, 19, 0, 0, TAU); c.fill();
  c.fillStyle = '#e2dac4';
  c.beginPath(); c.moveTo(-9, 6); c.lineTo(9, 6); c.lineTo(5, 18); c.lineTo(-5, 18); c.closePath(); c.fill();
  const eye = b.enraged ? '#ff5b5b' : '#9cffb0';
  c.fillStyle = eye;
  c.shadowColor = eye; c.shadowBlur = 12;
  c.beginPath(); c.ellipse(-6, -8, 3.4, 4, 0, 0, TAU); c.ellipse(6, -8, 3.4, 4, 0, 0, TAU); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = '#b9ae94'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-6, 10); c.lineTo(-4, 15); c.moveTo(0, 10); c.lineTo(0, 16); c.moveTo(6, 10); c.lineTo(4, 15); c.stroke();
  c.restore();
  if (b.state === 'lunge') {
    c.strokeStyle = 'rgba(156,255,176,' + (0.25 + Math.sin(t * 20) * 0.15) + ')';
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(b.chargeAngle || b.angle) * 150, Math.sin(b.chargeAngle || b.angle) * 150); c.stroke();
  }
  if (b.flash > 0) { c.globalAlpha = b.flash * 4; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); }
  c.restore();
}

function drawCinderwing(c, b, t) {
  const alt = b.altitude;
  c.save();
  c.translate(b.x, b.y);
  c.fillStyle = 'rgba(0,0,0,' + (0.34 - alt * 0.002) + ')';
  c.beginPath(); c.ellipse(0, 14, 38 - alt * 0.1, 14 - alt * 0.03, 0, 0, TAU); c.fill();
  c.translate(0, -alt);
  c.rotate(b.angle + Math.PI / 2);
  const flap = Math.sin(b.wings) * 0.55;
  // wings
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.rotate(-flap * 0.5);
    const wg = c.createLinearGradient(6, 0, 62, -18);
    wg.addColorStop(0, '#a8452a');
    wg.addColorStop(1, '#e0743a');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(6, -4);
    c.quadraticCurveTo(42, -34 - flap * 16, 66, -6 - flap * 8);
    c.quadraticCurveTo(44, 12, 12, 8);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,190,120,0.4)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(10, 0); c.lineTo(52, -12 - flap * 8); c.stroke();
    c.restore();
  }
  // body
  const bg = c.createLinearGradient(0, -18, 0, 20);
  bg.addColorStop(0, '#d9643a'); bg.addColorStop(1, '#8c3320');
  c.fillStyle = bg;
  c.beginPath(); c.ellipse(0, 0, 13, 22, 0, 0, TAU); c.fill();
  // tail
  c.strokeStyle = '#b8472a'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 18);
  c.quadraticCurveTo(Math.sin(t * 3) * 12, 34, Math.sin(t * 3 + 1) * 16, 46);
  c.stroke();
  // head
  c.fillStyle = '#e2703f';
  c.beginPath(); c.ellipse(0, -22, 9, 10, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffd166';
  c.beginPath(); c.arc(-3.4, -24, 1.9, 0, TAU); c.arc(3.4, -24, 1.9, 0, TAU); c.fill();
  // horns
  c.strokeStyle = '#f4e0c0'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(-5, -30); c.lineTo(-8, -38); c.moveTo(5, -30); c.lineTo(8, -38); c.stroke();
  // throat fire
  if (b.state === 'breath') {
    const gr = c.createRadialGradient(0, -32, 1, 0, -32, 26);
    gr.addColorStop(0, 'rgba(255,240,180,0.95)');
    gr.addColorStop(1, 'rgba(255,120,20,0)');
    c.fillStyle = gr;
    c.beginPath(); c.arc(0, -32, 26, 0, TAU); c.fill();
  }
  if (b.flash > 0) { c.globalAlpha = b.flash * 4; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); }
  c.restore();
}

function drawProjectile(c, pr) {
  c.save();
  if (pr.kind === 'burst') {
    c.globalAlpha = clamp(pr.life / 0.14, 0, 1) * 0.8;
    c.fillStyle = pr.color || '#ffb066';
    c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, TAU); c.fill();
  } else if (pr.kind === 'ring') {
    const p = 1 - pr.life / 0.6;
    c.globalAlpha = 1 - p;
    c.strokeStyle = pr.color || '#ffcf8a'; c.lineWidth = 8 * (1 - p) + 2;
    c.beginPath(); c.arc(pr.x, pr.y, pr.ringR * p + 10, 0, TAU); c.stroke();
  } else {
    const glow = pr.color || '#ffcf6b';
    c.shadowColor = glow; c.shadowBlur = 12;
    if (pr.kind === 'rock') {
      c.fillStyle = '#a4835c';
      c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.beginPath(); c.arc(pr.x - pr.r * 0.3, pr.y - pr.r * 0.3, pr.r * 0.4, 0, TAU); c.fill();
    } else if (pr.kind === 'bone') {
      c.fillStyle = '#e9e4d2';
      c.beginPath(); c.ellipse(pr.x, pr.y, pr.r * 1.8, pr.r * 0.7, Math.atan2(pr.vy, pr.vx), 0, TAU); c.fill();
    } else {
      c.fillStyle = glow;
      c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.7)';
      c.beginPath(); c.arc(pr.x, pr.y, pr.r * 0.45, 0, TAU); c.fill();
    }
  }
  c.restore();
}

function drawPickup(c, pk, t) {
  c.save();
  c.translate(pk.x, pk.y);
  const bob = Math.sin(t * 4 + pk.x * 0.05) * 2;
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(0, 6, 7, 3, 0, 0, TAU); c.fill();
  if (pk.type === 'coin') {
    c.fillStyle = '#ffcf4d';
    c.shadowColor = '#ffb800'; c.shadowBlur = 8;
    c.beginPath(); c.ellipse(0, -6 + bob, 5, 6, 0, 0, TAU); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath(); c.ellipse(-1.4, -8 + bob, 1.6, 2, 0, 0, TAU); c.fill();
  } else if (pk.type === 'stone') {
    const gr = c.createRadialGradient(0, -8 + bob, 1, 0, -8 + bob, 18);
    gr.addColorStop(0, 'rgba(150,240,255,0.9)');
    gr.addColorStop(1, 'rgba(80,180,255,0)');
    c.fillStyle = gr;
    c.beginPath(); c.arc(0, -8 + bob, 18, 0, TAU); c.fill();
    c.fillStyle = '#bff0ff';
    c.beginPath();
    c.moveTo(0, -20 + bob); c.lineTo(7, -8 + bob); c.lineTo(0, 3 + bob); c.lineTo(-7, -8 + bob);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.moveTo(0, -20 + bob); c.lineTo(3, -10 + bob); c.lineTo(0, -3 + bob); c.closePath(); c.fill();
  } else if (pk.type === 'potion') {
    c.fillStyle = '#3fae6b';
    c.beginPath(); c.arc(0, -7 + bob, 7, 0, TAU); c.fill();
    c.fillStyle = '#d8f5e0';
    c.fillRect(-2.4, -18 + bob, 4.8, 6);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath(); c.arc(-2.4, -9 + bob, 2, 0, TAU); c.fill();
  } else if (pk.type === 'heart') {
    c.fillStyle = '#ff6b8a';
    c.shadowColor = '#ff6b8a'; c.shadowBlur = 12;
    c.beginPath();
    c.moveTo(0, -2 + bob);
    c.bezierCurveTo(-9, -10 + bob, -4, -18 + bob, 0, -12 + bob);
    c.bezierCurveTo(4, -18 + bob, 9, -10 + bob, 0, -2 + bob);
    c.fill();
    c.shadowBlur = 0;
  } else if (pk.type === 'key') {
    const gr = c.createRadialGradient(0, -8 + bob, 1, 0, -8 + bob, 20);
    gr.addColorStop(0, 'rgba(255,230,150,0.95)');
    gr.addColorStop(1, 'rgba(255,180,60,0)');
    c.fillStyle = gr;
    c.beginPath(); c.arc(0, -8 + bob, 20, 0, TAU); c.fill();
    c.fillStyle = '#ffe9a8';
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * TAU / 5;
      const a2 = a + TAU / 10;
      c.lineTo(Math.cos(a) * 9, -8 + bob + Math.sin(a) * 9);
      c.lineTo(Math.cos(a2) * 4, -8 + bob + Math.sin(a2) * 4);
    }
    c.closePath(); c.fill();
  }
  c.restore();
}

function drawParticle(c, pa) {
  const a = clamp(pa.life / pa.maxLife, 0, 1);
  if (pa.kind === 'text') {
    c.globalAlpha = a;
    c.fillStyle = pa.color;
    c.font = 'bold ' + pa.size + 'px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(pa.text, pa.x, pa.y);
    c.globalAlpha = 1;
    return;
  }
  c.globalAlpha = a;
  c.fillStyle = pa.color;
  c.beginPath(); c.arc(pa.x, pa.y, pa.size * (0.4 + a * 0.8), 0, TAU); c.fill();
  c.globalAlpha = 1;
}

function drawMinimap(g) {
  const c = g.minimapCtx;
  if (!c) return;
  const S = 150, k = S / WORLD_W;
  c.clearRect(0, 0, S, S);
  c.fillStyle = 'rgba(16,24,20,0.9)';
  c.fillRect(0, 0, S, S);
  for (const r of REGIONS) {
    c.fillStyle = r.ground === 'sand' ? 'rgba(214,188,140,0.85)'
      : r.ground === 'ember' ? 'rgba(150,78,62,0.9)'
      : r.ground === 'stone' ? 'rgba(150,156,166,0.85)'
      : r.ground === 'marsh' ? 'rgba(74,118,98,0.9)'
      : 'rgba(88,148,100,0.85)';
    c.fillRect(r.x * k, r.y * k, r.w * k, r.h * k);
  }
  for (const w of g.waypoints) {
    c.fillStyle = w.active ? '#8ef2ff' : 'rgba(220,230,235,0.35)';
    c.beginPath(); c.arc(w.x * k, w.y * k, 2, 0, TAU); c.fill();
  }
  if (g.flags.reveal) {
    c.fillStyle = '#bff0ff';
    for (const pk of g.pickups) {
      if (pk.type === 'stone') { c.beginPath(); c.arc(pk.x * k, pk.y * k, 1.6, 0, TAU); c.fill(); }
    }
  }
  for (const b of g.bosses) {
    if (b.dead) continue;
    c.fillStyle = b.active ? '#ff6b4a' : 'rgba(255,107,74,0.45)';
    c.beginPath(); c.arc(b.x * k, b.y * k, 3.2, 0, TAU); c.fill();
  }
  const p = g.player;
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(p.x * k, p.y * k, 2.6, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(p.x * k, p.y * k);
  c.lineTo(p.x * k + Math.cos(p.face) * 7, p.y * k + Math.sin(p.face) * 7); c.stroke();
}

function inView(g, x, y, pad) {
  const m = pad || 120;
  return x > g.cam.x - m && x < g.cam.x + g.view.w + m && y > g.cam.y - m && y < g.cam.y + g.view.h + m;
}

function draw(g) {
  const c = g.ctx, v = g.view;
  c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
  c.clearRect(0, 0, v.w, v.h);
  c.fillStyle = '#1b2a20';
  c.fillRect(0, 0, v.w, v.h);
  const sh = g.cam.shake;
  const ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
  c.save();
  c.translate(-g.cam.x + ox, -g.cam.y + oy);

  const sx = clamp(Math.floor(g.cam.x) - 40, 0, WORLD_W), sy = clamp(Math.floor(g.cam.y) - 40, 0, WORLD_H);
  const sw = Math.min(WORLD_W - sx, Math.ceil(v.w) + 80), shh = Math.min(WORLD_H - sy, Math.ceil(v.h) + 80);
  if (sw > 0 && shh > 0) c.drawImage(g.worldCanvas, sx, sy, sw, shh, sx, sy, sw, shh);

  const list = [];
  for (const p of g.props) if (inView(g, p.x, p.y, 80)) list.push({ y: p.y, t: 'prop', r: p });
  for (const cr of g.crates) if (cr.hp > 0 && inView(g, cr.x, cr.y, 60)) list.push({ y: cr.y, t: 'crate', r: cr });
  for (const w of g.waypoints) if (inView(g, w.x, w.y, 60)) list.push({ y: w.y, t: 'wp', r: w });
  for (const n of g.npcs) if (inView(g, n.x, n.y, 80)) list.push({ y: n.y, t: 'npc', r: n });
  if (inView(g, 1200, 1250, 120)) list.push({ y: 1250, t: 'shrine' });
  for (const pk of g.pickups) if (inView(g, pk.x, pk.y, 60)) list.push({ y: pk.y, t: 'pick', r: pk });
  for (const e of g.enemies) if (inView(g, e.x, e.y, 80)) list.push({ y: e.y, t: 'enemy', r: e });
  for (const b of g.bots) if (inView(g, b.x, b.y, 80)) list.push({ y: b.y, t: 'bot', r: b });
  for (const b of g.bosses) if (!b.dead && inView(g, b.x, b.y, 140)) list.push({ y: b.y + (b.flying ? 40 : 0), t: 'boss', r: b });
  list.push({ y: g.player.y, t: 'player' });
  list.sort((a, b) => a.y - b.y);

  for (const it of list) {
    if (it.t === 'prop') {
      const p = it.r;
      if (p.type === 'tree') drawTree(c, p);
      else if (p.type === 'deadtree') drawDeadTree(c, p);
      else if (p.type === 'rock') drawRock(c, p);
      else if (p.type === 'spike') drawSpike(c, p);
      else if (p.type === 'bone') drawBone(c, p);
      else if (p.type === 'pillar') drawPillar(c, p);
    } else if (it.t === 'crate') drawCrate(c, it.r);
    else if (it.t === 'wp') drawWaypoint(c, it.r, g.t);
    else if (it.t === 'npc') drawNpc(c, it.r, g.t);
    else if (it.t === 'shrine') drawShrine(c, g, g.t);
    else if (it.t === 'pick') drawPickup(c, it.r, g.t);
    else if (it.t === 'enemy') drawEnemy(c, it.r, g.t);
    else if (it.t === 'bot') drawBot(c, it.r, g.t);
    else if (it.t === 'boss') {
      if (it.r.id === 'terravore') drawTerravore(c, it.r, g.t);
      else if (it.r.id === 'bonecoil') drawBonecoil(c, it.r, g.t);
      else drawCinderwing(c, it.r, g.t);
    } else if (it.t === 'player') drawPlayer(c, g);
  }

  if (g.player.shieldT > 0) {
    const p = g.player;
    c.save();
    c.globalAlpha = 0.35 + Math.sin(g.t * 10) * 0.15;
    c.strokeStyle = '#8ef2ff'; c.lineWidth = 3;
    c.beginPath(); c.arc(p.x, p.y - 4, 26, 0, TAU); c.stroke();
    c.globalAlpha = 0.12;
    c.fillStyle = '#8ef2ff';
    c.beginPath(); c.arc(p.x, p.y - 4, 26, 0, TAU); c.fill();
    c.restore();
  }
  for (const pr of g.projectiles) drawProjectile(c, pr);
  for (const pa of g.particles) drawParticle(c, pa);

  // fireflies at night
  const night = nightAmount(g.time);
  if (night > 0.25) {
    for (let i = 0; i < 26; i++) {
      const fx = (i * 373 + Math.sin(g.t * 0.7 + i) * 60) % WORLD_W;
      const fy = (i * 211 + Math.cos(g.t * 0.9 + i * 2) * 60) % WORLD_H;
      if (!inView(g, fx, fy, 20)) continue;
      const a = (0.35 + Math.sin(g.t * 3 + i) * 0.3) * (night / 0.78);
      c.fillStyle = 'rgba(220,255,160,' + Math.max(0, a) + ')';
      c.beginPath(); c.arc(fx, fy, 1.8, 0, TAU); c.fill();
    }
  }
  c.restore();

  // night overlay + lantern
  if (night > 0.03 && Number.isFinite(g.player.x - g.cam.x)) {
    const px = g.player.x - g.cam.x + ox, py = g.player.y - g.cam.y + oy;
    const radius = g.player.relics.lantern ? 340 : 235;
    const grad = c.createRadialGradient(px, py, radius * 0.25, px, py, radius);
    grad.addColorStop(0, 'rgba(6,10,20,0)');
    grad.addColorStop(1, 'rgba(6,10,20,' + night + ')');
    c.fillStyle = grad;
    c.fillRect(0, 0, v.w, v.h);
    const warm = c.createRadialGradient(px, py, 0, px, py, radius * 0.6);
    warm.addColorStop(0, 'rgba(255,210,140,' + (night * 0.16) + ')');
    warm.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = warm;
    c.fillRect(0, 0, v.w, v.h);
  }
  // vignette
  const vg = c.createRadialGradient(v.w / 2, v.h / 2, Math.min(v.w, v.h) * 0.35, v.w / 2, v.h / 2, Math.max(v.w, v.h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  c.fillStyle = vg;
  c.fillRect(0, 0, v.w, v.h);
  drawMinimap(g);
}

/* ---------------- world systems ---------------- */
const ACHIEVEMENTS = [
  { id: 'firstStone', ar: 'أول حجر شمس' },
  { id: 'collector', ar: 'جمعت الـ24 حجر' },
  { id: 'firstBoss', ar: 'أول بوس اتغلب' },
  { id: 'allBosses', ar: 'التلات بوسات' },
  { id: 'bots', ar: 'جيش بوتات' },
  { id: 'night', ar: 'عشت ليلة كاملة' },
  { id: 'rich', ar: '100 عملة' },
  { id: 'admin', ar: 'فتحت لوحة الأدمن' },
  { id: 'god', ar: 'وضع الخالد' },
  { id: 'win', ar: 'خلّصت اللعبة' }
];

function unlock(g, id) {
  if (g.achieved[id]) return;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return;
  g.achieved[id] = true;
  toast(g.ui, '🏆 ' + a.ar, 2000);
  g.audio.play('pickup');
}

function buildNpcs() {
  return [
    { x: 1130, y: 1195, name: 'العم رامي', color: '#c9a06a', marker: true,
      line: 'العم رامي: خد الجرعة دي. المقام بيولّع لما تجمع الـ24 حجر وتغلب التلاتة.' },
    { x: 640, y: 1080, name: 'ناسك المدفن', color: '#9c8f7a',
      line: 'ناسك المدفن: بونكويل بياخد نفس طويل قبل ما ينط. انط بعيد لما تشوف الخط.' },
    { x: 1740, y: 1080, name: 'حدّاد الجمر', color: '#a8613c',
      line: 'حدّاد الجمر: تيرافور بطيء بس ضربته بتزحزح الأرض. اجرِ بره الدايره.' },
    { x: 1300, y: 640, name: 'رقيب الحرف', color: '#8d939d',
      line: 'رقيب الحرف: سايندروينج بيطير. استنى لما ينزل عشان تسوطه.' },
    { x: 1060, y: 1880, name: 'ساحرة المستنقع', color: '#6f9c7a',
      line: 'ساحرة المستنقع: البوتات اللي معاك بتضرب لوحدها. نادي واحد وامشي وراه.' }
  ];
}

function initWorldState(g) {
  const rng = mulberry32(4242);
  g.waypoints = WAYPOINTS.map((w) => ({ id: w.id, ar: w.ar, x: w.x, y: w.y, active: false }));
  g.waypoints[0].active = true;
  g.lastWaypoint = g.waypoints[0];
  g.npcs = buildNpcs();
  g.crates = [];
  const crateSpots = [
    [1010, 1105], [1390, 1105], [1010, 1400], [1390, 1400],
    [400, 1000], [560, 1330], [2100, 1000], [1820, 1330],
    [1120, 320], [1290, 560], [1010, 1980], [1370, 2140], [820, 1640], [1620, 1620]
  ];
  for (const s of crateSpots) g.crates.push({ x: s[0], y: s[1], hp: 2, shake: 0 });

  // 24 sunstones spread over the five regions
  const stoneSpots = [
    [1100, 1330], [1320, 1180], [1450, 1060], [980, 960], [1240, 900],
    [300, 980], [520, 1080], [700, 1300], [420, 1440], [760, 950], [250, 1380],
    [1750, 980], [1980, 1080], [2150, 1350], [1820, 1450], [2050, 950], [2260, 1480],
    [980, 250], [1180, 180], [1420, 320], [1060, 760], [1400, 700],
    [1000, 1750], [1240, 2000], [1440, 2200], [880, 2100]
  ];
  for (const s of stoneSpots) {
    g.pickups.push({ x: s[0], y: s[1], vx: 0, vy: 0, type: 'stone', value: 1, t: 0, r: 11, ground: s[1] });
  }
  // starting enemies
  const startSpots = [
    ['gloom', 1650, 1000], ['gloom', 1750, 1400], ['spitter', 2000, 1250],
    ['brute', 2100, 1450], ['scrap', 1850, 950], ['scrap', 2250, 1150],
    ['gloom', 420, 1000], ['shade', 320, 1300], ['spitter', 600, 1400], ['gloom', 700, 1000],
    ['shade', 1050, 300], ['gloom', 1300, 250], ['brute', 1150, 620],
    ['gloom', 1100, 1800], ['spitter', 1300, 2050], ['shade', 1000, 2150],
    ['gloom', 1500, 1300], ['gloom', 900, 1250]
  ];
  for (const s of startSpots) spawnEnemy(g, s[0], s[1] + (rng() - 0.5) * 40, s[2] + (rng() - 0.5) * 40);
  for (const id of BOSS_ORDER) spawnBoss(g, id);
}

function updateSpawner(g, dt) {
  g.spawnT = (g.spawnT || 0) - dt;
  if (g.spawnT > 0) return;
  g.spawnT = 2.4;
  const caps = { barrow: 7, hollow: 8, ridge: 8, marsh: 7, vale: 5 };
  const counts = {};
  for (const e of g.enemies) {
    const r = regionAt(e.x, e.y);
    counts[r.id] = (counts[r.id] || 0) + 1;
  }
  for (const reg of REGIONS) {
    if ((counts[reg.id] || 0) >= caps[reg.id]) continue;
    const x = reg.x + 60 + Math.random() * (reg.w - 120);
    const y = reg.y + 60 + Math.random() * (reg.h - 120);
    if (dist(x, y, g.player.x, g.player.y) < 360) continue;
    const pool = reg.id === 'hollow' ? ['scrap', 'scrap', 'brute', 'gloom']
      : reg.id === 'ridge' ? ['shade', 'spitter', 'gloom']
      : reg.id === 'barrow' ? ['shade', 'gloom', 'brute']
      : reg.id === 'marsh' ? ['spitter', 'gloom', 'shade']
      : ['gloom', 'spitter'];
    spawnEnemy(g, pool[Math.floor(Math.random() * pool.length)], x, y);
  }
}

function updateInteractions(g, dt) {
  const p = g.player;
  for (const w of g.waypoints) {
    if (!w.active && dist(p.x, p.y, w.x, w.y) < 46) {
      w.active = true;
      g.lastWaypoint = w;
      g.audio.play('pickup');
      toast(g.ui, 'نقطة انتقال: ' + w.ar + ' اتفتحت', 1800);
    }
    if (w.active && dist(p.x, p.y, w.x, w.y) < 46) g.lastWaypoint = w;
  }
  for (const n of g.npcs) {
    if (!n.talked && dist(p.x, p.y, n.x, n.y) < 60) {
      n.talked = true;
      n.marker = false;
      toast(g.ui, n.line, 4200);
      if (n.name === 'العم رامي') { p.potions += 1; syncHud(g); }
      else { p.coins += 12; syncHud(g); }
    }
  }
  // achievements
  if (p.stones >= 1) unlock(g, 'firstStone');
  if (p.stones >= 24) unlock(g, 'collector');
  if (g.stats.bossesKilled >= 1) unlock(g, 'firstBoss');
  if (g.stats.bossesKilled >= 3) unlock(g, 'allBosses');
  if (g.bots.filter((b) => !b.dead).length >= 3) unlock(g, 'bots');
  if (p.coins >= 100) unlock(g, 'rich');
  const night = nightAmount(g.time);
  if (night > 0.55) unlock(g, 'night');
  const reg = regionAt(p.x, p.y);
  if (reg.id !== g.curRegion) {
    g.curRegion = reg.id;
    g.ui.region.textContent = reg.ar + ' · ' + reg.en;
    g.ui.region.classList.add('show');
    clearTimeout(g.ui.region._t);
    g.ui.region._t = setTimeout(() => g.ui.region.classList.remove('show'), 2400);
  }
}

function checkShrine(g) {
  const p = g.player;
  const all = g.keys.sigilTerra && g.keys.sigilBone && g.keys.sigilCinder;
  if (!all || p.stones < 24 || g.won) return;
  if (dist(p.x, p.y, 1200, 1250) > 120) {
    if (!g.shrineHinted) { g.shrineHinted = true; toast(g.ui, 'المقام مستني: خد الختوم التلاتة والحجارة للمقام', 3200); }
    return;
  }
  winGame(g);
}

function winGame(g) {
  g.won = true;
  unlock(g, 'win');
  g.audio.play('win');
  g.ui.winTitle.textContent = 'المقام ولّع';
  g.ui.winText.textContent = 'جمعت الـ24 حجر وغلبت التلات بوسات. خلصت Stonebrook Vale 2 في ' +
    Math.floor(g.playTime / 60) + ' دقيقة و' + Math.floor(g.playTime % 60) + ' ثانية.';
  g.ui.win.classList.remove('hidden');
}

/* ---------------- admin panel ---------------- */
function stripEmoji(t) { return t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/gu, '').replace(/^\s+/, ''); }

function buildAdmin(g) {
  const groups = [
    { label: 'البوسات', items: [
      ['boss-terravore', '👹 تيرافور'],
      ['boss-bonecoil', '🐍 بونكويل'],
      ['boss-cinderwing', '🐉 سايندروينج'],
      ['boss-reset', '♻️ رجّع كل البوسات']
    ] },
    { label: 'البوتات والوحوش', items: [
      ['bot-ally', '🤖 بوت مساعد'],
      ['bot-army', '🤖×3 جيش بوتات'],
      ['spawn-enemies', '👾 8 وحوش حواليك'],
      ['clear-enemies', '🧹 نظّف الوحوش']
    ] },
    { label: 'اللاعب', items: [
      ['heal', '❤️ شفاء كامل'],
      ['god', '🛡️ وضع الخالد'],
      ['coins', '🪙 +100 عملة'],
      ['potions', '🧪 +3 جرعات'],
      ['stones', '💎 +5 حجارة'],
      ['maxhp', '❤️+ قلب زيادة']
    ] },
    { label: 'العالم', items: [
      ['time-dawn', '🌅 فجر'],
      ['time-noon', '☀️ نهار'],
      ['time-dusk', '🌇 غروب'],
      ['time-night', '🌙 ليل'],
      ['time-auto', '🕒 دورة الوقت'],
      ['speed-1', '▶️ سرعة 1×'],
      ['speed-2', '⏩ سرعة 2×'],
      ['speed-3', '⏭️ سرعة 3×'],
      ['reveal', '🗺️ اكشف الخريطة'],
      ['debug', '📐 خطوط التصادم']
    ] },
    { label: 'انتقال سريع', items: [
      ['tp-vale', 'الوادي'],
      ['tp-barrow', 'المدفن'],
      ['tp-hollow', 'الجمر'],
      ['tp-ridge', 'الحرف'],
      ['tp-marsh', 'المستنقع']
    ] },
    { label: 'خطر', items: [
      ['reset', '🔄 ابدأ من الأول']
    ] }
  ];
  const html = groups.map((gr) => (
    '<div class="vale-admin-group"><div class="vale-admin-label">' + gr.label + '</div><div class="vale-admin-grid">' +
    gr.items.map((it) => '<button type="button" class="vale-admin-btn" data-act="' + it[0] + '">' + stripEmoji(it[1]) + '</button>').join('') +
    '</div></div>'
  )).join('');
  g.ui.adminBody.innerHTML = html;
  g.ui.adminBody.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    adminAction(g, btn.getAttribute('data-act'), btn);
    g.audio.play('ui');
  });
}

function adminAction(g, act, btn) {
  const p = g.player;
  const mark = (on) => { if (btn) btn.classList.toggle('on', !!on); };
  switch (act) {
    case 'boss-terravore': spawnBossAtPlayer(g, 'terravore'); break;
    case 'boss-bonecoil': spawnBossAtPlayer(g, 'bonecoil'); break;
    case 'boss-cinderwing': spawnBossAtPlayer(g, 'cinderwing'); break;
    case 'boss-reset':
      g.bosses.forEach((b) => { b.dead = false; b.hp = b.maxHp; b.active = false; b.enraged = false; b.state = 'idle'; b.stateT = 2; b.x = b.homeX; b.y = b.homeY; b.summoned = false; });
      g.ui.bossbar.classList.add('hidden');
      toast(g.ui, 'كل البوسات رجعت', 1600);
      break;
    case 'bot-ally': p.bots = Math.min(6, p.bots + 1); summonBot(g); syncHud(g); break;
    case 'bot-army':
      p.bots = 3; syncHud(g);
      for (let i = 0; i < 3; i++) spawnBot(g, p.x + (i - 1) * 40, p.y + 30);
      toast(g.ui, '3 بوتات معاك', 1600);
      break;
    case 'spawn-enemies': {
      const pool = ['gloom', 'spitter', 'brute', 'shade', 'scrap'];
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        spawnEnemy(g, pool[i % pool.length], p.x + Math.cos(a) * 190, p.y + Math.sin(a) * 190);
      }
      toast(g.ui, '8 وحوش حواليك', 1600);
      break;
    }
    case 'clear-enemies':
      for (const e of g.enemies) spawnParticles(g, e.x, e.y, 6, { color: e.color, speed: 120, life: 0.4 });
      g.enemies = [];
      toast(g.ui, 'الوحوش اختفت', 1400);
      break;
    case 'heal': p.hp = p.maxHp; syncHud(g); toast(g.ui, 'قلبك كامل', 1400); break;
    case 'god': g.flags.god = !g.flags.god; mark(g.flags.god); toast(g.ui, g.flags.god ? 'وضع الخالد شغال' : 'وضع الخالد اتقفل', 1600); if (g.flags.god) unlock(g, 'god'); break;
    case 'coins': p.coins += 100; syncHud(g); break;
    case 'potions': p.potions += 3; syncHud(g); break;
    case 'stones': for (let i = 0; i < 5; i++) spawnPickup(g, p.x, p.y, 'stone', 1); break;
    case 'maxhp': p.maxHp++; p.hp = p.maxHp; syncHud(g); break;
    case 'time-dawn': g.time = 0.26; g.autoTime = false; break;
    case 'time-noon': g.time = 0.5; g.autoTime = false; break;
    case 'time-dusk': g.time = 0.75; g.autoTime = false; break;
    case 'time-night': g.time = 0.0; g.autoTime = false; break;
    case 'time-auto': g.autoTime = !g.autoTime; mark(g.autoTime); toast(g.ui, g.autoTime ? 'الوقت بيمشي' : 'الوقت متوقف', 1400); break;
    case 'speed-1': g.speedMul = 1; break;
    case 'speed-2': g.speedMul = 2; break;
    case 'speed-3': g.speedMul = 3; break;
    case 'reveal': g.flags.reveal = !g.flags.reveal; mark(g.flags.reveal); break;
    case 'debug': g.flags.debug = !g.flags.debug; mark(g.flags.debug); break;
    case 'tp-vale': teleport(g, 1200, 1400); break;
    case 'tp-barrow': teleport(g, 700, 1175); break;
    case 'tp-hollow': teleport(g, 1700, 1185); break;
    case 'tp-ridge': teleport(g, 1195, 700); break;
    case 'tp-marsh': teleport(g, 1205, 1700); break;
    case 'reset': restart(g); break;
    default: break;
  }
  g.adminUsed = true;
  unlock(g, 'admin');
}

function spawnBossAtPlayer(g, id) {
  const p = g.player;
  const b = spawnBoss(g, id, p.x + 150, p.y - 40);
  if (b) {
    activateBoss(g, b);
    toast(g.ui, b.name + ' نزل جنبك', 1800);
  }
}

function teleport(g, x, y) {
  g.player.x = x; g.player.y = y;
  g.player.vx = 0; g.player.vy = 0;
  g.cam.x = clamp(x - g.view.w / 2, 0, Math.max(0, WORLD_W - g.view.w));
  g.cam.y = clamp(y - g.view.h / 2, 0, Math.max(0, WORLD_H - g.view.h));
  spawnParticles(g, x, y, 18, { color: '#8ef2ff', speed: 150, life: 0.6 });
  toast(g.ui, 'اتنقلت', 1200);
}

function restart(g) {
  const ui = g.ui;
  g.player = makePlayer();
  g.bagSel = null;
  g.enemies = []; g.bots = []; g.bosses = []; g.projectiles = []; g.particles = []; g.pickups = [];
  g.keys = {}; g.achieved = {}; g.stats = { kills: 0, bossesKilled: 0 }; g.won = false; g.playTime = 0;
  g.flags.god = false; g.flags.reveal = false; g.speedMul = 1; g.time = 0.42; g.autoTime = true;
  g.crates.forEach((c) => { c.hp = 2; });
  initWorldState(g);
  ui.bossbar.classList.add('hidden');
  ui.win.classList.add('hidden');
  ui.menu.classList.add('hidden');
  ui.admin.classList.add('hidden');
  g.paused = false;
  syncHud(g);
  toast(ui, 'لعبة جديدة', 1600);
}

/* ---------------- pause menu ---------------- */
function openMenu(g) {
  const p = g.player;
  const wp = g.waypoints.filter((w) => w.active);
  const ach = ACHIEVEMENTS.map((a) => (
    '<li class="' + (g.achieved[a.id] ? 'on' : '') + '">' + (g.achieved[a.id] ? '🏆' : '•') + ' ' + a.ar + '</li>'
  )).join('');
  const wps = wp.map((w) => '<button type="button" class="vale-admin-btn" data-tp="' + w.id + '">' + w.ar + '</button>').join('');
  g.ui.menuBody.innerHTML = [
    '<div class="vale-menu-row">',
    '  <button type="button" class="vale-admin-btn wide" data-menu="resume">▶ كمّل</button>',
    '  <button type="button" class="vale-admin-btn wide" data-menu="potion">جرعة شفاء (' + p.potions + ')</button>',
    '</div>',
    '<div class="vale-admin-label">انتقال سريع</div>',
    '<div class="vale-admin-grid">' + (wps || '<span class="vale-muted">لسه مفتحتش نقاط</span>') + '</div>',
    '<div class="vale-admin-label">الإنجازات (' + Object.keys(g.achieved).length + '/' + ACHIEVEMENTS.length + ')</div>',
    '<ul class="vale-ach">' + ach + '</ul>',
    '<div class="vale-admin-label">إحصائيات</div>',
    '<div class="vale-stats-row">وحوش: ' + g.stats.kills + ' · بوسات: ' + g.stats.bossesKilled + ' · حجارة: ' + p.stones + '/24</div>',
    '<div class="vale-menu-row">',
    '  <button type="button" class="vale-admin-btn wide" data-menu="sound">' + (g.audio.isMuted() ? 'الصوت مقفول' : 'الصوت شغال') + '</button>',
    '  <button type="button" class="vale-admin-btn wide danger" data-menu="restart">من الأول</button>',
    '</div>'
  ].join('');
  g.ui.menu.classList.remove('hidden');
  g.paused = true;
}

function closeMenu(g) {
  g.ui.menu.classList.add('hidden');
  g.paused = false;
}

function wireMenu(g) {
  g.ui.menuBody.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const tp = b.getAttribute('data-tp');
    if (tp) {
      const w = g.waypoints.find((x) => x.id === tp);
      if (w) { teleport(g, w.x, w.y + 30); closeMenu(g); }
      return;
    }
    const m = b.getAttribute('data-menu');
    if (m === 'resume') closeMenu(g);
    else if (m === 'potion') { usePotion(g); openMenu(g); }
    else if (m === 'sound') { g.audio.setMuted(!g.audio.isMuted()); g.ui.sound.textContent = g.audio.isMuted() ? '🔇' : '🔊'; openMenu(g); }
    else if (m === 'restart') { restart(g); }
    g.audio.play('ui');
  });
}

/* ---------------- input ---------------- */
function wireInput(g) {
  const ui = g.ui;
  const joy = ui.joy;
  let joyId = null;
  const joyCenter = () => {
    const r = joy.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  };
  const setKnob = (dx, dy) => {
    ui.knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  };
  const joyMove = (ev) => {
    const c = joyCenter();
    let dx = ev.clientX - c.x, dy = ev.clientY - c.y;
    const len = Math.hypot(dx, dy);
    const max = c.r * 0.72;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    setKnob(dx, dy);
    g.input.jx = dx / max;
    g.input.jy = dy / max;
  };
  joy.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    joyId = ev.pointerId;
    try { joy.setPointerCapture(ev.pointerId); } catch (e) { /* synthetic events */ }
    joyMove(ev);
  });
  joy.addEventListener('pointermove', (ev) => { if (joyId === ev.pointerId) joyMove(ev); });
  const joyEnd = (ev) => {
    if (joyId !== null && ev.pointerId !== joyId) return;
    joyId = null;
    g.input.jx = 0; g.input.jy = 0;
    setKnob(0, 0);
  };
  joy.addEventListener('pointerup', joyEnd);
  joy.addEventListener('pointercancel', joyEnd);

  const tap = (el, fn) => {
    el.addEventListener('pointerdown', (ev) => { ev.preventDefault(); fn(); });
  };
  if (ui.skills) {
    ui.skills.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('[data-skill]');
      if (!b) return;
      ev.preventDefault();
      castAbility(g, b.getAttribute('data-skill'));
      syncSkills(g);
    });
  }
  tap(ui.atk, () => playerAttack(g));
  tap(ui.dash, () => playerDash(g));
  tap(ui.summon, () => summonBot(g));
  tap(ui.gear, () => toggleAdmin(g));
  tap(ui.sound, () => {
    g.audio.setMuted(!g.audio.isMuted());
    ui.sound.textContent = g.audio.isMuted() ? '🔇' : '🔊';
  });
  tap(ui.pause, () => { if (g.paused) closeMenu(g); else openMenu(g); });
  tap(ui.adminClose, () => toggleAdmin(g, false));
  tap(ui.startBtn, () => startGame(g));
  tap(ui.winBtn, () => { ui.win.classList.add('hidden'); restart(g); });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') g.input.keyX = -1;
    else if (k === 'arrowright' || k === 'd') g.input.keyX = 1;
    else if (k === 'arrowup' || k === 'w') g.input.keyY = -1;
    else if (k === 'arrowdown' || k === 's') g.input.keyY = 1;
    else if (k === ' ' || k === 'j') { if (!ev.repeat) playerAttack(g); }
    else if (k === 'shift') playerDash(g);
    else if (k === 'b') summonBot(g);
    else if (k === 'q') usePotion(g);
    else if (k === 'p') toggleAdmin(g);
    else if (k === '1') castAbility(g, 'spin');
    else if (k === '2') castAbility(g, 'shield');
    else if (k === '3') castAbility(g, 'fire');
    else if (k === 'i') { if (g.bagOpen) closeBag(g); else openBag(g); }
    else if (k === 'escape') { if (g.paused) closeMenu(g); else openMenu(g); }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a' || k === 'arrowright' || k === 'd') g.input.keyX = 0;
    if (k === 'arrowup' || k === 'w' || k === 'arrowdown' || k === 's') g.input.keyY = 0;
  });
}

function toggleAdmin(g, force) {
  const open = force === undefined ? g.ui.admin.classList.contains('hidden') : force;
  g.ui.admin.classList.toggle('hidden', !open);
  g.adminOpen = open;
  if (open) unlock(g, 'admin');
}

function startGame(g) {
  g.started = true;
  g.ui.start.classList.add('hidden');
  g.audio.unlock();
  g.audio.play('ui');
}

/* ---------------- save ---------------- */
function snapshot(g) {
  const p = g.player;
  return {
    v: 2, coins: p.coins, potions: p.potions, maxHp: p.maxHp, bots: p.bots,
    relics: p.relics, keys: g.keys, achieved: g.achieved, won: g.won,
    stats: g.stats, time: g.time, playTime: g.playTime,
    stones: p.stones, bag: p.bag, gear: p.gear, abilities: p.abilities, bonusHp: p.bonusHp || 0,
    stonesTaken: g.pickups.filter((k) => k.type === 'stone').map((k) => [Math.round(k.x), Math.round(k.y)]),
    waypoints: g.waypoints.filter((w) => w.active).map((w) => w.id),
    x: Math.round(p.x), y: Math.round(p.y)
  };
}

function applySnapshot(g, s) {
  if (!s || s.v !== 2) return false;
  const p = g.player;
  p.coins = s.coins || 0; p.potions = s.potions || 0;
  p.maxHp = Math.max(5, s.maxHp || 5); p.hp = p.maxHp;
  p.bots = s.bots || 0; p.relics = s.relics || {}; p.stones = s.stones || 0;
  p.bag = Array.isArray(s.bag) ? s.bag : [];
  p.gear = s.gear || { weapon: 'sword_wood', charm: null };
  p.abilities = s.abilities || { spin: false, shield: false, fire: false };
  p.bonusHp = s.bonusHp || 0;
  const w0 = ITEMS[p.gear.weapon];
  if (w0) { p.dmg = w0.dmg; p.reach = w0.reach || 0; }
  applyCharms(g);
  g.keys = s.keys || {}; g.achieved = s.achieved || {};
  g.stats = s.stats || { kills: 0, bossesKilled: 0 };
  g.won = !!s.won;
  g.time = typeof s.time === 'number' ? s.time : 0.42;
  g.playTime = s.playTime || 0;
  const taken = new Set((s.stonesTaken || []).map((t) => t[0] + ',' + t[1]));
  g.pickups = g.pickups.filter((k) => !(k.type === 'stone' && taken.has(Math.round(k.x) + ',' + Math.round(k.y))));
  const act = new Set(s.waypoints || []);
  g.waypoints.forEach((w) => { if (act.has(w.id)) w.active = true; });
  if (typeof s.x === 'number') { p.x = s.x; p.y = s.y; }
  return true;
}

/* ---------------- mount ---------------- */
export function mountGame(container, options) {
  options = options || {};
  const ui = buildDom(container);
  const canvas = ui.canvas;
  const g = {
    ui, canvas, ctx: canvas.getContext('2d'), dpr: 1,
    view: { w: 390, h: 520 }, cam: { x: 1000, y: 1150, shake: 0 },
    t: 0, playTime: 0, time: 0.42, autoTime: true, speedMul: 1,
    started: false, paused: false, adminOpen: false, won: false,
    enemies: [], bots: [], bosses: [], projectiles: [], particles: [], pickups: [],
    props: [], solids: [], crates: [], npcs: [], waypoints: [],
    keys: {}, achieved: {}, stats: { kills: 0, bossesKilled: 0 },
    flags: { god: false, reveal: false, debug: false },
    input: { jx: 0, jy: 0, keyX: 0, keyY: 0 },
    audio: makeAudio(),
    storage: options.storage || null,
    saveT: 0, spawnT: 0, curRegion: null, hitStop: 0, bagOpen: false, bagSel: null, skillTick: 0
  };
  g.player = makePlayer();
  g.bagSel = null;
  const built = buildProps();
  g.props = built.props;
  g.solids = built.solids;
  g.worldCanvas = paintWorld();
  initWorldState(g);
  g.minimapCtx = ui.minimap.getContext('2d');
  syncHud(g);
  buildAdmin(g);
  wireMenu(g);
  wireBag(g);
  wireInput(g);

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    g.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * g.dpr);
    canvas.height = Math.round(rect.height * g.dpr);
    g.view.w = rect.width;
    g.view.h = rect.height;
    g.cam.x = clamp(g.player.x - rect.width / 2, 0, Math.max(0, WORLD_W - rect.width));
    g.cam.y = clamp(g.player.y - rect.height / 2, 0, Math.max(0, WORLD_H - rect.height));
  };
  resize();
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
  }
  window.addEventListener('resize', resize);

  // restore a saved run if the page passed storage
  if (options.storage && options.storage.get) {
    try {
      const raw = options.storage.get();
      if (raw) applySnapshot(g, JSON.parse(raw));
    } catch (e) { /* ignore a bad save */ }
  }
  if (options.demo) {
    g.started = true;
    ui.start.classList.add('hidden');
    if (options.demo.boss) {
      const b = spawnBoss(g, options.demo.boss, g.player.x + (options.demo.bossNear ? 70 : 140), g.player.y + (options.demo.bossNear ? -80 : -90));
      if (b) activateBoss(g, b);
    }
    if (options.demo.bots) for (let i = 0; i < options.demo.bots; i++) spawnBot(g, g.player.x + i * 26 - 30, g.player.y + 40);
    if (options.demo.night) g.time = 0.0;
    if (options.demo.enemies) {
      for (let i = 0; i < options.demo.enemies; i++) {
        const a = i / options.demo.enemies * TAU;
        spawnEnemy(g, ['gloom', 'spitter', 'brute', 'shade', 'scrap'][i % 5], g.player.x + Math.cos(a) * 160, g.player.y + Math.sin(a) * 160);
      }
    }
  }
  syncHud(g);

  const drawDebug = () => {
    if (!g.flags.debug) return;
    const c = g.ctx;
    c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    c.strokeStyle = 'rgba(120,255,180,0.6)'; c.lineWidth = 1;
    for (const s of g.solids) {
      if (!inView(g, s.x, s.y, 60)) continue;
      c.beginPath(); c.arc(s.x - g.cam.x, s.y - g.cam.y, s.r, 0, TAU); c.stroke();
    }
    c.strokeStyle = 'rgba(120,200,255,0.9)';
    c.beginPath(); c.arc(g.player.x - g.cam.x, g.player.y - g.cam.y, g.player.r, 0, TAU); c.stroke();
  };

  let last = 0;
  let raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    const raw = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const running = g.started && !g.paused && !g.adminOpen && !g.won;
    if (running && g.hitStop > 0) {
      g.hitStop = Math.max(0, g.hitStop - raw);
      draw(g);
      drawDebug();
      return;
    }
    if (running) {
      const dt = raw * g.speedMul;
      g.t += dt;
      g.playTime += raw;
      if (g.autoTime) g.time = (g.time + raw / 240) % 1;
      updatePlayer(g, dt);
      updateEnemies(g, dt);
      updateBots(g, dt);
      updateBosses(g, dt);
      updateProjectiles(g, dt);
      updateParticles(g, dt);
      updatePickups(g, dt);
      updateInteractions(g, dt);
      updateSpawner(g, dt);
      updateAbilities(g, dt);
      g.skillTick += raw;
      if (g.skillTick > 0.1) { g.skillTick = 0; syncSkills(g); }
      // camera
      const lookX = clamp(g.player.vx * 0.22, -55, 55);
      const lookY = clamp(g.player.vy * 0.22, -55, 55);
      const tx = clamp(g.player.x + lookX - g.view.w / 2, 0, Math.max(0, WORLD_W - g.view.w));
      const ty = clamp(g.player.y + lookY - g.view.h / 2, 0, Math.max(0, WORLD_H - g.view.h));
      g.cam.x = lerp(g.cam.x, tx, Math.min(1, raw * 8));
      g.cam.y = lerp(g.cam.y, ty, Math.min(1, raw * 8));
      g.cam.shake = Math.max(0, g.cam.shake - raw * 42);
      // active boss bar
      const act = g.bosses.find((b) => b.active && !b.dead);
      if (act) {
        g.ui.bossbar.classList.remove('hidden');
        g.ui.bossname.textContent = act.name + ' · ' + act.en;
        syncBossBar(g, act);
      } else if (!g.ui.bossbar.classList.contains('hidden')) {
        g.ui.bossbar.classList.add('hidden');
      }
      // autosave
      g.saveT += raw;
      if (g.saveT > 4) {
        g.saveT = 0;
        if (g.storage && g.storage.set) {
          try { g.storage.set(JSON.stringify(snapshot(g))); } catch (e) { /* storage is optional */ }
        }
      }
    } else {
      g.cam.shake = Math.max(0, g.cam.shake - raw * 42);
    }
    draw(g);
    drawDebug();
  };
  raf = requestAnimationFrame(frame);

  return {
    game: g,
    api: {
      addItem: (id, qty) => addItem(g, id, qty || 1),
      equipItem: (id) => equipItem(g, id),
      useItem: (id) => useItem(g, id),
      castAbility: (id) => castAbility(g, id),
      openBag: () => openBag(g),
      closeBag: () => closeBag(g)
    },
    destroy() {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      if (container.contains(ui.root)) container.removeChild(ui.root);
    }
  };
}

/* ================= v3: items, bag and abilities ================= */
const ITEMS = {
  sword_wood: { ar: 'عصا خشب', kind: 'weapon', dmg: 2, reach: 0, desc: 'اللي بدأت بيه. بتضرب قريب.' },
  sword_iron: { ar: 'سيف حديد', kind: 'weapon', dmg: 3, reach: 4, desc: 'أطول شوية وأقوى.' },
  sword_bone: { ar: 'نصل العظم', kind: 'weapon', dmg: 4, reach: 10, desc: 'من مدفن بونكويل. بيوصل بعيد.' },
  sword_ember: { ar: 'سيف الجمر', kind: 'weapon', dmg: 6, reach: 6, desc: 'حدّاد الجمر عمله من قلب تيرافور.' },
  charm_boots: { ar: 'تميمة الريح', kind: 'charm', speed: 26, desc: 'بتمشي أسرع.' },
  charm_heart: { ar: 'قلب حجري', kind: 'charm', maxHp: 1, desc: 'قلب زيادة.' },
  charm_lantern: { ar: 'فانوس الأرواح', kind: 'charm', lantern: true, desc: 'نورك بالليل بيوسّع.' },
  potion: { ar: 'جرعة شفاء', kind: 'potion', desc: 'بترجع قلبين.' },
  bone: { ar: 'عظمة', kind: 'material', desc: 'بتبيعها أو بتجمعها.' },
  ember: { ar: 'جمرة', kind: 'material', desc: 'حاجة سخنة من الجوف.' },
  scrap: { ar: 'خردة', kind: 'material', desc: 'قطع من بوت خربان.' },
  sigil: { ar: 'ختم بوس', kind: 'key', desc: 'بيفتح المقام.' }
};

const DROPS = {
  enemy: [['bone', 0.3], ['scrap', 0.22], ['ember', 0.18], ['potion', 0.1], ['sword_iron', 0.05]],
  crate: [['potion', 0.35], ['charm_boots', 0.08], ['charm_heart', 0.08], ['bone', 0.3], ['scrap', 0.25], ['sword_iron', 0.12]],
  boss: [['sword_ember', 0.5], ['sword_bone', 0.5], ['charm_lantern', 0.35], ['charm_heart', 0.4]]
};

function rollDrop(g, source) {
  const table = DROPS[source] || DROPS.enemy;
  let total = 0;
  for (const t of table) total += t[1];
  let roll = Math.random() * total;
  for (const t of table) {
    roll -= t[1];
    if (roll <= 0) return t[0];
  }
  return table[0][0];
}

function addItem(g, id, qty) {
  if (!ITEMS[id]) return;
  const p = g.player;
  const hit = p.bag.find((b) => b.id === id && ITEMS[id].kind !== 'weapon' && ITEMS[id].kind !== 'charm');
  if (hit) hit.qty += qty || 1;
  else p.bag.push({ id, qty: qty || 1 });
  const it = ITEMS[id];
  toast(g.ui, 'خدت: ' + it.ar, 1500);
  if (g.ui.bag && !g.ui.bag.classList.contains('hidden')) renderBag(g);
  syncHud(g);
}

function equipItem(g, id) {
  const it = ITEMS[id];
  const p = g.player;
  if (!it) return;
  if (it.kind === 'weapon') {
    p.gear.weapon = id;
    p.dmg = it.dmg;
    p.reach = it.reach || 0;
    toast(g.ui, 'جهّزت ' + it.ar, 1500);
  } else if (it.kind === 'charm') {
    if (p.gear.charm === id) { p.gear.charm = null; }
    else { p.gear.charm = id; }
    applyCharms(g);
    toast(g.ui, p.gear.charm === id ? 'لبست ' + it.ar : 'شلت ' + it.ar, 1500);
  }
  syncHud(g);
  renderBag(g);
}

function applyCharms(g) {
  const p = g.player;
  const base = 5;
  let maxHp = base + (p.bonusHp || 0);
  let speed = 172;
  let lantern = false;
  const c = p.gear.charm && ITEMS[p.gear.charm];
  if (c) {
    if (c.maxHp) maxHp += c.maxHp;
    if (c.speed) speed += c.speed;
    if (c.lantern) lantern = true;
  }
  p.maxHp = maxHp;
  p.hp = Math.min(p.hp, p.maxHp);
  p.speed = speed;
  p.relics.lantern = lantern;
}

function useItem(g, id) {
  const it = ITEMS[id];
  const p = g.player;
  if (!it) return;
  if (it.kind === 'potion') {
    if (p.hp >= p.maxHp) { toast(g.ui, 'قلبك مليان', 1200); return; }
    consume(g, id);
    p.hp = Math.min(p.maxHp, p.hp + 2);
    spawnParticles(g, p.x, p.y, 14, { color: '#8ef0a8', speed: 90, life: 0.6 });
    g.audio.play('pickup');
  } else if (it.kind === 'weapon' || it.kind === 'charm') {
    equipItem(g, id);
    return;
  } else {
    toast(g.ui, it.ar + ': ' + it.desc, 1800);
  }
  syncHud(g);
  renderBag(g);
}

function consume(g, id) {
  const p = g.player;
  const slot = p.bag.find((b) => b.id === id);
  if (!slot) return;
  slot.qty--;
  if (slot.qty <= 0) p.bag = p.bag.filter((b) => b !== slot);
}

function renderBag(g) {
  const p = g.player;
  const ui = g.ui;
  if (!ui.bagGrid) return;
  const slots = [];
  for (let i = 0; i < 16; i++) {
    const b = p.bag[i];
    if (!b) { slots.push('<div class="vale-slot empty"></div>'); continue; }
    const it = ITEMS[b.id];
    const equipped = p.gear.weapon === b.id || p.gear.charm === b.id;
    slots.push('<button type="button" class="vale-slot' + (equipped ? ' on' : '') + '" data-item="' + b.id + '">' +
      '<span class="vale-slot-ico">' + itemGlyph(it) + '</span>' +
      (b.qty > 1 ? '<span class="vale-slot-qty">' + b.qty + '</span>' : '') +
      (equipped ? '<span class="vale-slot-eq">✓</span>' : '') +
      '</button>');
  }
  ui.bagGrid.innerHTML = slots.join('');
  const w = p.gear.weapon && ITEMS[p.gear.weapon];
  const ch = p.gear.charm && ITEMS[p.gear.charm];
  ui.bagGear.textContent = 'سلاح: ' + (w ? w.ar : '—') + ' · تميمة: ' + (ch ? ch.ar : '—');
  ui.bagDetail.innerHTML = g.bagSel ? bagDetailHtml(g, g.bagSel) : '<span class="vale-muted">اختار حاجة من الشنطة</span>';
}

function itemGlyph(it) {
  if (!it) return '·';
  if (it.kind === 'weapon') return '⚔';
  if (it.kind === 'charm') return '◆';
  if (it.kind === 'potion') return '❤';
  if (it.kind === 'key') return '✦';
  if (it.ar === 'عظمة') return '☩';
  if (it.ar === 'جمرة') return '✹';
  return '▪';
}

function bagDetailHtml(g, id) {
  const it = ITEMS[id];
  if (!it) return '';
  const p = g.player;
  const equipped = p.gear.weapon === id || p.gear.charm === id;
  let action = '';
  if (it.kind === 'weapon' || it.kind === 'charm') action = '<button type="button" class="vale-admin-btn" data-act-item="equip">' + (equipped ? 'اشيله' : 'أجهّزه') + '</button>';
  else if (it.kind === 'potion') action = '<button type="button" class="vale-admin-btn" data-act-item="use">استخدم</button>';
  return '<div class="vale-bag-name">' + it.ar + '</div><div class="vale-bag-desc">' + it.desc + '</div>' + action;
}

function openBag(g) {
  g.ui.bag.classList.remove('hidden');
  g.bagOpen = true;
  g.paused = true;
  renderBag(g);
}

function closeBag(g) {
  g.ui.bag.classList.add('hidden');
  g.bagOpen = false;
  g.paused = false;
}

function wireBag(g) {
  const ui = g.ui;
  ui.bagBtn.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    if (g.bagOpen) closeBag(g); else openBag(g);
    g.audio.play('ui');
  });
  ui.bagClose.addEventListener('pointerdown', (ev) => { ev.preventDefault(); closeBag(g); });
  ui.bagGrid.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-item]');
    if (!b) return;
    g.bagSel = b.getAttribute('data-item');
    g.audio.play('ui');
    renderBag(g);
  });
  ui.bagDetail.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act-item]');
    if (!b || !g.bagSel) return;
    const act = b.getAttribute('data-act-item');
    if (act === 'equip') equipItem(g, g.bagSel);
    else if (act === 'use') useItem(g, g.bagSel);
  });
}

/* ---------- abilities ---------- */
const ABILITY_DEFS = {
  spin: { ar: 'لفة السيف', cd: 6, cost: 0, desc: 'لفة حواليك تضرب كل اللي قريب.' },
  shield: { ar: 'درع الحجر', cd: 12, cost: 40, desc: 'درع لمدة ثانيتين.' },
  fire: { ar: 'كرة جمر', cd: 8, cost: 40, desc: 'كرة نار بتطير قدامك.' }
};

function castAbility(g, id) {
  const p = g.player;
  const def = ABILITY_DEFS[id];
  if (!def) return;
  if (!p.abilities[id]) {
    if (p.coins < def.cost) { toast(g.ui, 'محتاج ' + def.cost + ' عملة تفتح ' + def.ar, 1800); return; }
    p.coins -= def.cost;
    p.abilities[id] = true;
    toast(g.ui, 'فتحت: ' + def.ar, 1800);
    g.audio.play('win');
    syncHud(g);
    return;
  }
  if (p.cds[id] > 0) return;
  p.cds[id] = def.cd;
  g.audio.play('swing');
  if (id === 'spin') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      spawnParticles(g, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, 1, { color: '#ffe9b0', speed: 60, life: 0.3 });
    }
    for (const e of g.enemies.slice()) {
      if (dist(p.x, p.y, e.x, e.y) < 84 + e.r) damageEnemy(g, e, p.dmg, e.x - p.x, e.y - p.y);
    }
    for (const b of g.bosses) {
      if (b.active && !b.dead && !(b.flying && b.altitude > 40) && dist(p.x, p.y, b.x, b.y) < 84 + b.r) damageBoss(g, b, p.dmg);
    }
    g.cam.shake = Math.max(g.cam.shake, 6);
  } else if (id === 'shield') {
    p.shieldT = 2.2;
    toast(g.ui, 'الدرع شغال', 1200);
  } else if (id === 'fire') {
    spawnProj(g, {
      x: p.x + Math.cos(p.face) * 20, y: p.y + Math.sin(p.face) * 20,
      vx: Math.cos(p.face) * 420, vy: Math.sin(p.face) * 420,
      r: 8, dmg: 3, color: '#ff9b3a', team: 'ally', life: 1.6, kind: 'ember', trail: []
    });
    g.audio.play('shoot');
  }
}

function updateAbilities(g, dt) {
  const p = g.player;
  for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] = Math.max(0, p.cds[k] - dt);
  if (p.shieldT > 0) {
    p.shieldT = Math.max(0, p.shieldT - dt);
    if (Math.random() < 0.4) spawnParticles(g, p.x + (Math.random() - 0.5) * 26, p.y + (Math.random() - 0.5) * 26, 1, { color: '#8ef2ff', speed: 20, life: 0.4, size: 2 });
  }
}

function syncSkills(g) {
  const p = g.player;
  const btns = g.ui.skills ? g.ui.skills.querySelectorAll('.vale-skill') : [];
  btns.forEach((b) => {
    const id = b.getAttribute('data-skill');
    const def = ABILITY_DEFS[id];
    const locked = !p.abilities[id];
    b.classList.toggle('locked', locked);
    const fill = b.querySelector('.vale-skill-fill');
    const pct = p.cds[id] > 0 ? p.cds[id] / def.cd : 0;
    if (fill) fill.style.setProperty('--p', (pct * 100).toFixed(0) + '%');
    b.classList.toggle('cooling', pct > 0.001);
  });
}
