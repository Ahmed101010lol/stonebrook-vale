// online.js — two humans, two browsers, one game.
// There is no server of ours: the page is static, so the two browsers talk
// directly over WebRTC and only use PeerJS's public broker to find each other.

const CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX = 'stonebrookvale-';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let peer = null;
let conn = null;
let handlers = { move: () => {}, end: () => {}, chat: () => {}, ready: () => {}, closed: () => {}, status: () => {} };

export function on(evt, fn) { if (handlers[evt]) handlers[evt] = fn; }

function loadPeer() {
  if (window.Peer) return Promise.resolve(window.Peer);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = CDN;
    s.onload = () => resolve(window.Peer);
    s.onerror = () => reject(new Error('peerjs failed to load'));
    document.head.appendChild(s);
  });
}

export function makeCode() {
  let out = '';
  for (let i = 0; i < 5; i++) out += ALPHA[Math.floor(Math.random() * ALPHA.length)];
  return out;
}

export function roomLink(code) {
  return location.origin + location.pathname + '#/online?code=' + code;
}

function wire(c) {
  conn = c;
  c.on('open', () => { handlers.status('connected'); send('hello', {}); });
  c.on('data', (msg) => {
    if (!msg || !msg.t) return;
    if (msg.t === 'move') handlers.move(msg.san);
    else if (msg.t === 'end') handlers.end(msg.reason);
    else if (msg.t === 'chat') handlers.chat(msg.text);
    else if (msg.t === 'hello') handlers.ready(msg.name || '');
  });
  c.on('close', () => handlers.closed());
  c.on('error', () => handlers.closed());
}

export async function host() {
  const Peer = await loadPeer();
  const code = makeCode();
  await new Promise((resolve, reject) => {
    peer = new Peer(PREFIX + code, { debug: 0 });
    peer.on('open', resolve);
    peer.on('error', (e) => reject(new Error((e && e.type) || 'peer error')));
    setTimeout(() => reject(new Error('broker timeout')), 15000);
  });
  peer.on('connection', (c) => wire(c));
  return code;
}

export async function join(code) {
  const Peer = await loadPeer();
  const clean = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 4) throw new Error('bad code');
  await new Promise((resolve, reject) => {
    peer = new Peer({ debug: 0 });
    peer.on('open', resolve);
    peer.on('error', (e) => reject(new Error((e && e.type) || 'peer error')));
    setTimeout(() => reject(new Error('broker timeout')), 15000);
  });
  const c = peer.connect(PREFIX + clean, { reliable: true });
  wire(c);
  await new Promise((resolve, reject) => {
    c.on('open', resolve);
    setTimeout(() => reject(new Error('could not reach that room')), 15000);
  });
  return clean;
}

export function send(type, payload) {
  try {
    if (conn && conn.open) conn.send({ t: type, ...payload });
  } catch (e) { /* dropped connection: the game notices and stops */ }
}

export function isOpen() { return !!(conn && conn.open); }

export function close() {
  try { if (conn) conn.close(); } catch (e) { /* already gone */ }
  try { if (peer) peer.destroy(); } catch (e) { /* already gone */ }
  conn = null;
  peer = null;
}
