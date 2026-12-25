// accounts.js — local profiles.
// There is no server behind this site: every account lives in this browser's
// localStorage. Nothing syncs, nothing leaves the device, and signing in on
// another phone is not possible. The PIN is a lock on this device, not security.

const KEY = 'chess.accounts.v1';
const LEGACY = 'chess.save.v1';
const SAVE_PREFIX = 'chess.save.v1:';

export const COLORS = ['#7fa650', '#e0a83c', '#d35f5f', '#6d9ee8', '#a97fd8', '#4fb6a6', '#e07f4f', '#c9c04a'];

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.list)) return { v: 1, current: d.current || null, list: d.list };
    }
  } catch (e) { /* private mode */ }
  return { v: 1, current: null, list: [] };
}

function persist(d) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ }
}

function uid() {
  return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function pinHash(pin) {
  const s = 'ch' + String(pin);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function accounts() { return load().list; }
export function currentId() { return load().current; }
export function current() {
  const d = load();
  return d.list.find((a) => a.id === d.current) || null;
}
export function byId(id) { return load().list.find((a) => a.id === id) || null; }

export function saveKey(id) { return SAVE_PREFIX + (id || 'guest'); }
export function hasLegacy() {
  try { return !!localStorage.getItem(LEGACY); } catch (e) { return false; }
}

// the rating shown next to each account on the picker, without loading it
export function ratingOf(id) {
  try {
    const raw = localStorage.getItem(saveKey(id));
    if (!raw) return null;
    const d = JSON.parse(raw);
    return typeof d.rating === 'number' ? d.rating : null;
  } catch (e) { return null; }
}

export function create({ name, color, pin }) {
  const d = load();
  const ac = {
    id: uid(),
    name: String(name || '').trim().slice(0, 18) || 'Player',
    color: COLORS.includes(color) ? color : COLORS[d.list.length % COLORS.length],
    pin: pin ? pinHash(pin) : null,
    created: new Date().toISOString(),
  };
  // the very first account takes over whatever progress already exists
  if (!d.list.length && hasLegacy()) {
    try {
      const old = localStorage.getItem(LEGACY);
      if (old && !localStorage.getItem(saveKey(ac.id))) {
        localStorage.setItem(saveKey(ac.id), old);
        localStorage.removeItem(LEGACY);
      }
    } catch (e) { /* nothing to migrate */ }
  }
  d.list.push(ac);
  d.current = ac.id;
  persist(d);
  return ac;
}

export function checkPin(id, pin) {
  const ac = byId(id);
  if (!ac) return false;
  if (!ac.pin) return true;
  return ac.pin === pinHash(pin || '');
}

export function signIn(id, pin) {
  const d = load();
  const ac = d.list.find((a) => a.id === id);
  if (!ac) return false;
  if (ac.pin && ac.pin !== pinHash(pin || '')) return false;
  d.current = ac.id;
  persist(d);
  return true;
}

export function signOut() {
  const d = load();
  d.current = null;
  persist(d);
}

export function update(id, patch) {
  const d = load();
  const ac = d.list.find((a) => a.id === id);
  if (!ac) return null;
  Object.assign(ac, patch);
  persist(d);
  return ac;
}

export function remove(id) {
  const d = load();
  d.list = d.list.filter((a) => a.id !== id);
  if (d.current === id) d.current = null;
  persist(d);
  try { localStorage.removeItem(saveKey(id)); } catch (e) { /* ignore */ }
}
