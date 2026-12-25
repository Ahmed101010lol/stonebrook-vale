import {
  START_FEN, parseFEN, toFEN, legalMoves, makeMove, moveToSAN, findMove,
  gameStatus, positionKey, sqName, nameToSq, colorOf, inCheck, kingSquare,
} from './engine.js';
import { LEVELS, think } from './ai.js';
import { analyzeMove, LABELS, PIECE_AR, PIECE_BARE, tacticTags, puzzleOk } from './coach.js';
import { pieceSVG, pieceInner, PIECE_ORDER } from './pieces.js';
import { LESSONS, DRILL_CATEGORIES } from './lessons.js';

const LEVEL_ELO = { 1: 400, 2: 600, 3: 850, 4: 1100, 5: 1400, 6: 1750 };
const SAVE = 'chess.save.v1';
const START_RATING = 400;

const defaults = () => ({
  rating: START_RATING,
  games: [],
  elo: [],
  lessons: {},
  puzzles: {},
  drills: {},
  game: null,
});

let S = defaults();
try {
  const raw = localStorage.getItem(SAVE);
  if (raw) S = Object.assign(defaults(), JSON.parse(raw));
} catch (e) { /* private mode: keep in memory */ }

function save() {
  try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {}
}

// ---------------- Elo ----------------
const expected = (r, o) => 1 / (1 + Math.pow(10, (o - r) / 400));
function eloChange(score, level) {
  const K = S.games.length < 8 ? 32 : 20;
  const opp = LEVEL_ELO[level] || 800;
  const delta = Math.max(-40, Math.min(40, Math.round(K * (score - expected(S.rating, opp)))));
  S.rating = Math.max(100, S.rating + delta);
  return delta;
}

// ---------------- worker ----------------
let worker = null;
let seq = 0;
const waiting = new Map();
function initWorker() {
  try {
    worker = new Worker('./worker.js', { type: 'module' });
    worker.onmessage = (ev) => {
      const { id, ...rest } = ev.data || {};
      const w = waiting.get(id);
      if (w) { waiting.delete(id); w(rest); }
    };
    worker.onerror = (e) => { window.__workerError = (e && (e.message || e.filename)) || 'error'; worker = null; };
  } catch (e) { worker = null; }
}
function ask(type, payload) {
  if (!worker) {
    // no worker: let the frame paint first, then search
    return new Promise((resolve) => setTimeout(() => {
      try {
        if (type === 'ai') {
          const st = parseFEN(payload.fen);
          const r = think(st, LEVELS.find((l) => l.id === payload.level) || LEVELS[1]);
          resolve({ move: r.move, score: r.score });
          return;
        }
        const st = parseFEN(payload.fen);
        const m = payload.move;
        const move = legalMoves(st).find((x) => x.from === m.from && x.to === m.to && (x.promo || '') === (m.promo || ''));
        if (!move) { resolve({ facts: null }); return; }
        const f = analyzeMove(st, move, { depth: 3 });
        resolve({ facts: f });
      } catch (e) { resolve({}); }
    }, 40));
  }
  const id = ++seq;
  return new Promise((res) => { waiting.set(id, res); worker.postMessage({ id, type, ...payload }); });
}

// ---------------- helpers ----------------
const el = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function toast(msg, ms = 1900) {
  const t = el('toast');
  t.innerHTML = `<div class="t">${esc(msg)}</div>`;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

const ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/></svg>',
  learn: '<svg viewBox="0 0 24 24"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/><path d="M4 9h7M13 9h7"/></svg>',
  stats: '<svg viewBox="0 0 24 24"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>',
};

function tabbar(active) {
  const tabs = [
    ['home', 'الرئيسية', ICONS.home],
    ['play', 'العب', ICONS.play],
    ['learn', 'اتعلم', ICONS.learn],
    ['stats', 'تقدمي', ICONS.stats],
  ];
  el('tabbar').innerHTML = tabs.map(([k, n, ic]) => `<button class="tab ${k === active ? 'on' : ''}" data-go="${k}">${ic}<span>${n}</span></button>`).join('');
  el('tabbar').querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  topnav(active);
}

function ratingPill() {
  el('ratingPill').innerHTML = `⭐ <b>${S.rating}</b>`;
}

function topnav(active) {
  const items = [['home', 'الرئيسية'], ['play', 'العب'], ['learn', 'اتعلم'], ['stats', 'تقدمي']];
  const nav = document.getElementById('topnav');
  if (!nav) return;
  nav.innerHTML = items.map(([k, n]) => `<button class="tnav ${k === active ? 'on' : ''}" data-go="${k}">${n}</button>`).join('');
  nav.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
}

// ---------------- board ----------------
const SQ = 100;

function boardSVG(fen, view) {
  const st = parseFEN(fen);
  const sel = view.sel, moves = view.moves || [], last = view.last, hint = view.hint;
  const showCheck = view.showCheck;
  let out = `<svg class="bsvg" viewBox="-30 0 830 830" preserveAspectRatio="xMidYMid meet">`;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const light = (r + f) % 2 === 0;
      out += `<rect x="${f * SQ}" y="${r * SQ}" width="${SQ}" height="${SQ}" fill="${light ? '#ebecd0' : '#779556'}"/>`;
    }
  }
  // coordinates in the gutter outside the board
  for (let r = 0; r < 8; r++) {
    out += `<text x="-8" y="${r * SQ + 56}" text-anchor="end" font-size="18" font-weight="700" fill="#8b8884" font-family="system-ui,sans-serif">${8 - r}</text>`;
  }
  for (let f = 0; f < 8; f++) {
    out += `<text x="${f * SQ + 50}" y="822" text-anchor="middle" font-size="18" font-weight="700" fill="#8b8884" font-family="system-ui,sans-serif">${'abcdefgh'[f]}</text>`;
  }
  if (last) {
    for (const sq of last) {
      const r = sq >> 3, f = sq & 7;
      out += `<rect x="${f * SQ}" y="${r * SQ}" width="${SQ}" height="${SQ}" fill="#ffff33" opacity=".38"/>`;
    }
  }
  if (sel >= 0) {
    const r = sel >> 3, f = sel & 7;
    out += `<rect x="${f * SQ}" y="${r * SQ}" width="${SQ}" height="${SQ}" fill="#ffff33" opacity=".55"/>`;
  }
  const k = kingSquare(st, st.turn);
  if (showCheck && k >= 0 && inCheck(st)) {
    const r = k >> 3, f = k & 7;
    out += `<circle cx="${f * SQ + 50}" cy="${r * SQ + 50}" r="46" fill="#ff3b30" opacity=".55"/>`;
  }
  for (const m of moves) {
    const r = m.to >> 3, f = m.to & 7;
    const cx = f * SQ + 50, cy = r * SQ + 50;
    if (m.cap) out += `<circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="#1b1b1b" stroke-opacity=".22" stroke-width="10"/>`;
    else out += `<circle cx="${cx}" cy="${cy}" r="15" fill="#1b1b1b" opacity=".22"/>`;
  }
  if (hint != null) {
    const r = hint >> 3, f = hint & 7;
    out += `<circle cx="${f * SQ + 50}" cy="${r * SQ + 50}" r="18" fill="#f7c631" opacity=".95"/>`;
  }
  for (let sq = 0; sq < 64; sq++) {
    const p = st.board[sq];
    if (!p) continue;
    const r = sq >> 3, f = sq & 7;
    out += `<g transform="translate(${f * SQ + 4},${r * SQ + 4}) scale(.92)">${pieceInner(p.toLowerCase(), colorOf(p))}</g>`;
  }
  out += `</svg>`;
  return out;
}

function mountBoard(host, cfg) {
  const state = { fen: cfg.fen, sel: -1, moves: [], last: cfg.last || null, hint: null };
  host.innerHTML = `<div class="board" id="bd">${boardSVG(state.fen, { ...state, showCheck: cfg.showCheck })}</div>`;
  const board = host.querySelector('.board');
  const st = () => parseFEN(state.fen);
  const paint = () => {
    board.innerHTML = boardSVG(state.fen, { ...state, showCheck: cfg.showCheck });
  };
  const squareAt = (ev) => {
    const svg = board.querySelector('svg');
    if (!svg || !svg.getScreenCTM) return -1;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const f = Math.floor(p.x / SQ);
    const r = Math.floor(p.y / SQ);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 8 + f;
  };
  function select(sq) {
    const s = st();
    const p = s.board[sq];
    if (p && colorOf(p) === s.turn) {
      state.sel = sq;
      state.moves = legalMoves(s).filter((m) => m.from === sq);
      paint();
      return true;
    }
    return false;
  }
  function tryMove(to) {
    const cands = state.moves.filter((m) => m.to === to);
    if (!cands.length) return false;
    if (cands.length > 1 && cands[0].promo) {
      pickPromotion(st().turn, (piece) => {
        const m = cands.find((x) => x.promo.toUpperCase() === piece);
        if (m) commit(m);
      });
      return true;
    }
    commit(cands[0]);
    return true;
  }
  function commit(m) {
    const s = st();
    const san = moveToSAN(s, m);
    state.fen = toFEN(makeMove(s, m));
    state.last = [m.from, m.to];
    state.sel = -1;
    state.moves = [];
    state.hint = null;
    paint();
    cfg.onMove && cfg.onMove(m, san, state.fen);
  }
  let drag = null;
  board.addEventListener('pointerdown', (e) => {
    const sq = squareAt(e);
    if (sq < 0) return;
    const s = st();
    if (cfg.mode === 'name') { cfg.onSquare && cfg.onSquare(sqName(sq)); return; }
    if (state.sel >= 0 && state.moves.some((m) => m.to === sq)) { tryMove(sq); return; }
    if (s.board[sq] && colorOf(s.board[sq]) === s.turn) {
      select(sq);
      const svgEl = board.querySelector('svg');
      const box = svgEl ? svgEl.getBoundingClientRect() : board.getBoundingClientRect();
      drag = { from: sq, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, size: (box.width * 800) / 830 / 8, piece: s.board[sq] };
      return;
    }
    state.sel = -1; state.moves = []; paint();
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      const g = document.createElement('div');
      g.className = 'dragging';
      g.style.width = drag.size + 'px';
      g.style.height = drag.size + 'px';
      g.innerHTML = pieceSVG(drag.piece.toLowerCase(), colorOf(drag.piece));
      document.body.appendChild(g);
      drag.ghost = g;
    }
    drag.ghost.style.left = (e.clientX - drag.size / 2) + 'px';
    drag.ghost.style.top = (e.clientY - drag.size / 2) + 'px';
  });
  const endDrag = (e) => {
    if (!drag) return;
    const wasMoved = drag.moved;
    if (drag.ghost) drag.ghost.remove();
    drag = null;
    if (!wasMoved) return;
    const to = squareAt(e);
    if (to >= 0 && state.moves.some((m) => m.to === to)) { tryMove(to); return; }
    state.sel = -1; state.moves = []; paint();
  };
  board.addEventListener('pointerup', endDrag);
  board.addEventListener('pointercancel', endDrag);
  return {
    setFen(fen, last) { state.fen = fen; state.last = last || null; state.sel = -1; state.moves = []; state.hint = null; paint(); },
    hint(sq) { state.hint = sq; paint(); },
    getFen() { return state.fen; },
    reset(fen) { this.setFen(fen || cfg.fen); },
    repaint: paint,
  };
}

function pickPromotion(color, cb) {
  const ov = el('overlay');
  ov.innerHTML = `<div class="sheet"><div class="card">
    <h3>اختار القطعة</h3>
    <p>البيدق وصل لآخر صف. الوزير هو الاختيار المعتاد.</p>
    <div class="promo-row">${['q', 'r', 'b', 'n'].map((t) => `<button data-p="${t}">${pieceSVG(t, color)}</button>`).join('')}</div>
  </div></div>`;
  ov.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => {
    ov.innerHTML = '';
    cb(b.dataset.p.toUpperCase());
  });
}

// ---------------- game ----------------
let G = null;

function newGame(level) {
  G = { level, fen: START_FEN, keys: [], sans: [], last: null, over: false, blunders: 0, mistakes: 0, moves: 0, thinking: false };
  S.game = { level, sans: [] };
  save();
  go('game');
}

function restoreGame() {
  const g = S.game;
  if (!g || !g.sans) return false;
  let st = parseFEN(START_FEN);
  const keys = [];
  for (const san of g.sans) {
    const m = findMove(st, san);
    if (!m) break;
    keys.push(positionKey(st));
    st = makeMove(st, m);
  }
  G = { level: g.level, fen: toFEN(st), keys, sans: g.sans.slice(), last: null, over: false, blunders: g.blunders || 0, mistakes: g.mistakes || 0, moves: g.sans.length };
  const status = gameStatus(st, keys);
  G.over = status.over;
  G.status = status;
  return true;
}

function pushSan(san) {
  G.sans.push(san);
  S.game = { level: G.level, sans: G.sans.slice(), blunders: G.blunders, mistakes: G.mistakes };
  save();
}

function endGame(status) {
  G.over = true;
  G.status = status;
  S.game = null;
  const playerWon = status.reason === 'checkmate' && status.winner === 'w';
  const score = playerWon ? 1 : status.reason === 'checkmate' ? 0 : 0.5;
  const delta = eloChange(score, G.level);
  S.games.push({ level: G.level, result: playerWon ? 'win' : status.reason === 'checkmate' ? 'loss' : 'draw', delta, rating: S.rating, blunders: G.blunders, mistakes: G.mistakes, plies: G.sans.length, at: Date.now(), reason: status.reason });
  S.elo.push({ r: S.rating, at: Date.now() });
  save();
  ratingPill();
  const titles = {
    win: ['كسبت', 'الملك بتاع الخصم وقع.'],
    loss: ['خسرت', 'معلش، ده جزء من التعلم. شوف فين غلطت وهاتها تاني.'],
    draw: ['تعادل', 'محدش كسب.'],
  };
  const kind = playerWon ? 'win' : status.reason === 'checkmate' ? 'loss' : 'draw';
  const reasons = {
    checkmate: 'كش مات',
    stalemate: 'الملك مش قادر يتحرك ومش في كش (ستيلميت)',
    fifty: '٥٠ نقلة من غير أخذ ولا بيدق اتحرك',
    repetition: 'نفس الوضع اتكرر ٣ مرات',
    material: 'القطع مش كفاية لكش مات',
  };
  const ov = el('overlay');
  ov.innerHTML = `<div class="sheet"><div class="card">
    <h3>${titles[kind][0]}</h3>
    <p>${esc(reasons[status.reason] || '')} — ${titles[kind][1]}</p>
    <div class="tiles" style="margin-bottom:14px">
      <div class="tile"><b><bdi dir="ltr">${delta > 0 ? '+' : ''}${delta}</bdi></b><span>تقييمك</span></div>
      <div class="tile"><b>${S.rating}</b><span>التقييم الجديد</span></div>
      <div class="tile"><b>${G.blunders + G.mistakes}</b><span>أخطاء</span></div>
    </div>
    <div class="btn-row">
      <button class="btn alt" data-act="levels">مستوى تاني</button>
      <button class="btn" data-act="again">لعبة جديدة</button>
    </div>
  </div></div>`;
  ov.querySelector('[data-act="again"]').onclick = () => { ov.innerHTML = ''; newGame(G.level); };
  ov.querySelector('[data-act="levels"]').onclick = () => { ov.innerHTML = ''; go('play'); };
}

async function playerMove(m) {
  const st = parseFEN(G.fen);
  const san = moveToSAN(st, m);
  G.keys.push(positionKey(st));
  G.fen = toFEN(makeMove(st, m));
  G.last = [m.from, m.to];
  pushSan(san);
  const boardEl = el('bd');
  if (boardEl && boardEl.parentElement.__board) boardEl.parentElement.__board.setFen(G.fen, G.last);
  renderMoveList();
  setStatus('بيفكر…');

  const status = gameStatus(parseFEN(G.fen), G.keys);
  if (status.over) { endGame(status); return; }

  const before = { fen: toFEN(st), move: { from: m.from, to: m.to, promo: m.promo } };
  const coachP = ask('coach', before).then((r) => { if (r && r.facts) showCoach(r.facts); });

  const level = LEVELS.find((l) => l.id === G.level) || LEVELS[1];
  const aiP = ask('ai', { fen: G.fen, level: G.level });

  const [ai] = await Promise.all([aiP, coachP.catch(() => {})]);
  await new Promise((r) => setTimeout(r, Math.max(220, 620 - (level.depth * 60))));
  if (!ai || !ai.move) { setStatus('حصلت مشكلة في الكمبيوتر، جرّب تاني'); return; }
  const st2 = parseFEN(G.fen);
  const mv = legalMoves(st2).find((x) => x.from === ai.move.from && x.to === ai.move.to && (x.promo || '') === (ai.move.promo || ''));
  if (!mv) { setStatus('نقلة الكمبيوتر مش مفهومة'); return; }
  const aiSan = moveToSAN(st2, mv);
  G.keys.push(positionKey(st2));
  G.fen = toFEN(makeMove(st2, mv));
  G.last = [mv.from, mv.to];
  pushSan(aiSan);
  const bd2 = el('bd');
  if (bd2 && bd2.parentElement.__board) bd2.parentElement.__board.setFen(G.fen, G.last);
  renderMoveList();
  const st3 = gameStatus(parseFEN(G.fen), G.keys);
  if (st3.over) { endGame(st3); return; }
  setStatus(inCheck(parseFEN(G.fen)) ? 'كش! دورك' : 'دورك');
}

function setStatus(text) {
  const n = el('turnState');
  if (n) n.textContent = text;
  const bar = el('barMe');
  if (bar) bar.classList.toggle('turn', !G.over);
}

function coachHTML(f) {
  const L = LABELS[f.label] || LABELS.good;
  return `<div class="badge" style="background:${L.color}">${L.icon}</div>
    <div class="ctext">${esc(f.text)}<small>${L.ar}${f.bestSan && !f.isBest ? ` · الأحسن كان ${esc(f.bestSan)}` : ''}</small></div>`;
}

function showCoach(f) {
  if (G) G.coach = f;
  const card = el('coach');
  if (!card) return;
  const L = LABELS[f.label] || LABELS.good;
  if (f.label === 'blunder') G.blunders++;
  else if (f.label === 'mistake') G.mistakes++;
  G.moves++;
  card.className = 'coach';
  card.innerHTML = coachHTML(f);
}

function renderMoveList() {
  const box = el('moves');
  if (!box) return;
  let out = '';
  for (let i = 0; i < G.sans.length; i += 2) {
    out += `<span class="mv"><i>${i / 2 + 1}.</i>${esc(G.sans[i])}</span>`;
    if (G.sans[i + 1]) out += `<span class="mv ${i + 1 === G.sans.length - 1 ? 'last' : ''}">${esc(G.sans[i + 1])}</span>`;
  }
  box.innerHTML = out;
  box.scrollLeft = box.scrollWidth;
}

function capturedOf(fen, byWhite) {
  const st = parseFEN(fen);
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (let i = 0; i < 64; i++) {
    const p = st.board[i];
    if (!p) continue;
    const t = p.toLowerCase();
    if (t === 'k') continue;
    count[colorOf(p)][t]++;
  }
  const lost = { w: [], b: [] };
  for (const c of ['w', 'b']) for (const t of ['q', 'r', 'b', 'n', 'p']) {
    const missing = Math.max(0, start[t] - count[c][t]);
    for (let i = 0; i < missing; i++) lost[c].push(t);
  }
  return byWhite ? lost.b : lost.w;
}

function renderGame() {
  if (!G) { go('play'); return; }
  tabbar('play');
  const level = LEVELS.find((l) => l.id === G.level) || LEVELS[1];
  const opp = LEVEL_ELO[G.level];
  const oppCap = capturedOf(G.fen, false);
  const myCap = capturedOf(G.fen, true);
  const val = (arr) => arr.reduce((n, t) => n + ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[t] || 0), 0);
  const adv = val(myCap) - val(oppCap);
  el('screen').innerHTML = `<div class="screen game">
    <div class="game-main">
    <div class="playerbar" id="barOpp">
      <div class="avatar opp">${pieceSVG('n', 'b')}</div>
      <div class="pinfo"><b>الكمبيوتر · ${level.name}</b><span>${opp} تقييم</span></div>
      <div class="captured">${oppCap.map((t) => pieceSVG(t, 'w')).join('')}${adv < 0 ? `<span class="adv">+${-adv}</span>` : ''}</div>
    </div>
    <div class="boardwrap" id="boardHost"></div>
    <div class="playerbar" id="barMe">
      <div class="avatar me">أ</div>
      <div class="pinfo"><b>أنت</b><span id="turnState">دورك</span></div>
      <div class="captured">${myCap.map((t) => pieceSVG(t, 'b')).join('')}${adv > 0 ? `<span class="adv">+${adv}</span>` : ''}</div>
    </div>
    </div>
    <div class="game-side">
    <div class="info-card" style="display:flex;align-items:center;gap:10px;padding:10px 12px">
      <div class="avatar opp" style="width:30px;height:30px">${pieceSVG('k', 'b')}</div>
      <div style="flex:1"><b style="font-size:13px">${level.name} · ${opp}</b><div style="font-size:11.5px;color:#8b8884">${level.note}</div></div>
      <button class="btn ghost small" id="changeLevel" style="width:auto;padding:7px 10px">غيّر</button>
    </div>
    <div class="coach ${G.coach ? '' : 'idle'}" id="coach">${G.coach ? coachHTML(G.coach) : '<div class="badge" style="background:#5b8baf">?</div><div class="ctext">العب نقلة وأنا هقولك رأيي فيها، ولو فيه أحسن هقوله لك.</div>'}</div>
    <div class="moves" id="moves"></div>
    <div class="actions">
      <button class="btn alt small" id="undo"><svg viewBox="0 0 24 24"><path d="M9 7H5v-4M5 7a8 8 0 1 1-1.6 8"/></svg>تراجع</button>
      <button class="btn alt small" id="hint"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5V16H8v-2.5A6 6 0 0 1 12 3z"/></svg>مساعدة</button>
      <button class="btn alt small" id="resign"><svg viewBox="0 0 24 24"><path d="M5 21V4h9l-1 3h6l-2 5 2 5h-7l-1-3H5"/></svg>استسلم</button>
    </div>
    </div>
  </div>`;
  const host = el('boardHost');
  host.__board = mountBoard(host, {
    fen: G.fen,
    mode: 'play',
    showCheck: true,
    last: G.last,
    onMove: (m) => playerMove(m),
  });
  renderMoveList();
  setStatus(G.over ? '' : 'دورك');
  el('changeLevel').onclick = () => { if (G && !G.over && G.sans.length) { if (!confirm('تسيب اللعبة وتغيّر المستوى؟')) return; } go('play'); };
  el('undo').onclick = undo;
  el('hint').onclick = hint;
  el('resign').onclick = () => { if (G && !G.over) endGame({ over: true, reason: 'checkmate', winner: 'b', resigned: true }); };
}

async function hint() {
  if (!G || G.over) return;
  toast('بفكر…', 900);
  const r = await ask('ai', { fen: G.fen, level: 4 });
  if (r && r.move && el('boardHost')) {
    el('boardHost').__board.hint(r.move.from);
    const san = moveToSAN(parseFEN(G.fen), legalMoves(parseFEN(G.fen)).find((m) => m.from === r.move.from && m.to === r.move.to) || r.move);
    toast(`جرّب ${san}`);
  }
}

function undo() {
  if (!G || G.sans.length < 2) { toast('مفيش نقلات ترجعها'); return; }
  G.sans = G.sans.slice(0, -2);
  const level = G.level;
  const saved = { level, sans: G.sans };
  S.game = saved;
  restoreGame();
  save();
  renderGame();
}

// ---------------- screens ----------------
function go(route) {
  if (route === 'game' && !G) {
    if (S.game && restoreGame()) { /* resumed */ } else { go('play'); return; }
  }
  location.hash = '#/' + route;
  render(route);
}

function render(route) {
  const r = route || 'home';
  if (r === 'home') renderHome();
  else if (r === 'play') renderLevels();
  else if (r === 'game') renderGame();
  else if (r === 'learn') renderLessons();
  else if (r === 'stats') renderStats();
  ratingPill();
}

function lessonsDone() { return Object.keys(S.lessons).filter((k) => S.lessons[k] && S.lessons[k].done).length; }
function puzzlesDone() { return Object.keys(S.puzzles).length; }
function wins() { return S.games.filter((g) => g.result === 'win').length; }

function renderHome() {
  tabbar('home');
  const next = LESSONS.find((l) => !(S.lessons[l.id] && S.lessons[l.id].done));
  el('screen').innerHTML = `<div class="screen">
    <div class="hero">
      <h2>${S.games.length ? 'يلا نكمل' : 'أهلاً يا أحمد'}</h2>
      <p>العب على مستوى يناسبك، وأنا هقولك رأيي في كل نقلة، وأشرح لك الغلط وإزاي تصلحه.</p>
      <div class="btn-row" style="margin-bottom:10px">
        <button class="btn" data-go="play">العب دلوقتي</button>
        <button class="btn alt" data-go="learn">اتعلم</button>
      </div>
      <div class="tiles" dir="rtl">
        <div class="tile"><b>${S.rating}</b><span>تقييمك</span></div>
        <div class="tile"><b>${lessonsDone()}/${LESSONS.length}</b><span>حصص</span></div>
        <div class="tile"><b>${wins()}</b><span>انتصارات</span></div>
      </div>
    </div>
    ${S.game && S.game.sans && S.game.sans.length ? `<button class="btn ghost" data-act="resume">كمّل اللعبة اللي وقفتها (${S.game.sans.length} نقلة)</button>` : ''}
    ${next ? `<div class="section-title"><h3>الحصة اللي بعدها</h3><a href="#/learn">كل الحصص</a></div>
      <button class="lesson-row next" data-lesson="${next.id}">
        <div class="num">${LESSONS.indexOf(next) + 1}</div>
        <div class="ltxt"><b>${esc(next.title)}</b><span>${esc(next.lines[0].slice(0, 60))}…</span></div>
        <div class="tag">${esc(next.tag)}</div>
      </button>` : ''}
    <div class="section-title"><h3>تدريب سريع</h3><a href="#/learn">الألغاز</a></div>
    <div class="tiles">
      <button class="tile" data-drill="mate"><b>♛</b><span>كش مات</span></button>
      <button class="tile" data-drill="fork"><b>♞</b><span>شوكة</span></button>
      <button class="tile" data-drill="win"><b>♜</b><span>اكسب قطعة</span></button>
    </div>
    <div class="info-card">
      <h4>إزاي بتشتغل</h4>
      <ul>
        <li>تلعب على مستوى، وتقييمك بيتحرك مع نتايجك زي الشطرنج الحقيقي.</li>
        <li>بعد كل نقلة بتاعتك، المدرب يقولك كانت كويسة ولا غلطة، وإيه الأحسن.</li>
        <li>الحصص من أول حركة البيدق لحد الشوكة والتثبيت، وكل حصة فيها لغز تحله.</li>
      </ul>
    </div>
  </div>`;
  wire();
  const res = el('screen').querySelector('[data-act="resume"]');
  if (res) res.onclick = () => { if (restoreGame()) go('game'); };
}

function wire() {
  el('screen').querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  el('screen').querySelectorAll('[data-lesson]').forEach((b) => b.onclick = () => go('lesson/' + b.dataset.lesson));
  el('screen').querySelectorAll('[data-drill]').forEach((b) => b.onclick = () => go('drill/' + b.dataset.drill));
  el('screen').querySelectorAll('[data-level]').forEach((b) => b.onclick = () => newGame(Number(b.dataset.level)));
}

function renderLevels() {
  tabbar('play');
  const byLevel = {};
  for (const g of S.games) byLevel[g.level] = (byLevel[g.level] || 0) + (g.result === 'win' ? 1 : 0);
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><h3>اختار المستوى</h3><span class="pill">تقييمك <b>${S.rating}</b></span></div>
    ${LEVELS.map((l) => {
      const elo = LEVEL_ELO[l.id];
      const gap = elo - S.rating;
      const hint = gap <= -150 ? 'أسهل منك' : gap < 120 ? 'قريب من مستواك' : gap < 350 ? 'أصعب منك' : 'تحدي كبير';
      return `<button class="level l${l.id}" data-level="${l.id}">
        <div class="face">${l.id}</div>
        <div class="lmeta"><b>${l.name} · ${elo}</b><span>${l.note} · ${hint}${byLevel[l.id] ? ` · فزت ${byLevel[l.id]}` : ''}</span></div>
        <div class="lgo">العب</div>
      </button>`;
    }).join('')}
    <p style="color:#8b8884;font-size:12px;line-height:1.7;margin:6px 2px 0">التقييم بيتحرك مع نتايجك. كل ما تكسب مستوى أعلى، التقييم بيطلع أسرع.</p>
  </div>`;
  wire();
}

function renderLessons() {
  tabbar('learn');
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><h3>الحصص</h3><span class="pill">${lessonsDone()} من ${LESSONS.length}</span></div>
    ${LESSONS.map((l, i) => {
      const done = S.lessons[l.id] && S.lessons[l.id].done;
      const isNext = !done && LESSONS.slice(0, i).every((x) => S.lessons[x.id] && S.lessons[x.id].done);
      return `<button class="lesson-row ${done ? 'done' : ''} ${isNext ? 'next' : ''}" data-lesson="${l.id}">
        <div class="num">${done ? '✓' : i + 1}</div>
        <div class="ltxt"><b>${esc(l.title)}</b><span>${esc(l.lines[0].slice(0, 54))}…</span></div>
        <div class="tag">${esc(l.tag)}</div>
      </button>`;
    }).join('')}
    <div class="section-title" style="margin-top:8px"><h3>تدريبات</h3></div>
    <div class="tiles">
      ${DRILL_CATEGORIES.map((c) => `<button class="tile" data-drill="${c.id}"><b>${c.id === 'mate' ? '♛' : c.id === 'fork' ? '♞' : c.id === 'pin' ? '♝' : c.id === 'win' ? '♜' : '★'}</b><span>${esc(c.name)}</span></button>`).join('')}
    </div>
  </div>`;
  wire();
}

let L = null;
function renderLesson(id) {
  tabbar('learn');
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) { go('learn'); return; }
  const prog = S.lessons[id] || {};
  const idx = LESSONS.indexOf(lesson);
  const nextLesson = LESSONS[idx + 1];
  L = { lesson, puz: 0, tries: 0, solved: false };
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><a href="#/learn">‹ كل الحصص</a><span class="pill">${esc(lesson.tag)} · ${idx + 1}/${LESSONS.length}</span></div>
    <div class="lesson-head">
      <h2>${esc(lesson.title)}</h2>
      <div class="body">${lesson.lines.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </div>
    <div class="task" id="task">${esc(lesson.demo.task)}</div>
    <div class="boardwrap" id="demoHost"></div>
    <div class="btn-row"><button class="btn ghost small" id="demoReset">رجّع الرقعة</button></div>
    ${lesson.puzzles.length ? `<div class="section-title"><h3>دورك: ${esc(puzzleTitle(lesson.puzzles[0].goal))}</h3><span class="pill" id="puzCount">1 من ${lesson.puzzles.length}</span></div>
    <div class="task" id="puzTask">${esc(lesson.puzzles[0].hint ? 'فكر الأول. لو مش لاقي، فيه تلميح.' : '')}</div>
    <div class="boardwrap" id="puzHost"></div>
    <div class="btn-row"><button class="btn alt small" id="puzHint">تلميح</button><button class="btn alt small" id="puzAgain">من الأول</button></div>` : ''}
    <div class="btn-row" style="margin-top:6px">
      ${nextLesson ? `<button class="btn" id="nextLesson">الحصة اللي بعدها: ${esc(nextLesson.title)}</button>` : `<button class="btn" id="backLearn">خلصت، ارجع للحصص</button>`}
    </div>
  </div>`;
  const demoHost = el('demoHost');
  demoHost.__board = mountBoard(demoHost, {
    fen: lesson.demo.fen,
    mode: lesson.demo.mode === 'name' ? 'name' : 'play',
    onSquare: (name) => { el('task').textContent = `المربع ده اسمه ${name}`; },
    onMove: () => {},
  });
  if (lesson.demo.mode === 'name') el('task').textContent = lesson.demo.task;
  el('demoReset').onclick = () => demoHost.__board.reset();
  if (lesson.puzzles.length) setupPuzzle();
  const nx = el('nextLesson');
  if (nx) nx.onclick = () => { go('lesson/' + nextLesson.id); };
  const bl = el('backLearn');
  if (bl) bl.onclick = () => go('learn');
  wire();
}

function puzzleTitle(goal) {
  return {
    mate: 'كش مات في نقلة',
    win: 'اكسب قطعة',
    fork: 'اعمل شوكة',
    pin: 'اعمل تثبيت',
    skewer: 'اعمل التفاف',
    discovered: 'اعمل كشف',
    escape: 'اهرب من الكش',
    castle: 'بيّت الملك',
    promo: 'رقّي البيدق',
    capture: 'خد القطعة',
  }[goal] || 'حل اللغز';
}

function setupPuzzle() {
  const lesson = L.lesson;
  const p = lesson.puzzles[L.puz];
  L.tries = 0;
  L.solved = false;
  const host = el('puzHost');
  if (!host) return;
  el('puzCount').textContent = `${L.puz + 1} من ${lesson.puzzles.length}`;
  el('puzTask').className = 'task';
  el('puzTask').textContent = 'دورك. جرب النقلة اللي انت شايفها.';
  host.__board = mountBoard(host, {
    fen: p.fen,
    mode: 'play',
    onMove: (m, san) => checkPuzzle(m, san, p),
  });
  el('puzHint').onclick = () => {
    el('puzTask').className = 'task';
    el('puzTask').textContent = p.hint;
  };
  el('puzAgain').onclick = () => { setupPuzzle(); };
}

function checkPuzzle(m, san, p) {
  const st = parseFEN(p.fen);
  const good = puzzleOk(st, m, p.goal);

  const task = el('puzTask');
  if (good) {
    L.solved = true;
    task.className = 'task ok';
    task.textContent = `صح! ${p.why}`;
    const key = `${L.lesson.id}:${L.puz}`;
    S.puzzles[key] = (S.puzzles[key] || 0) + 1;
    const lp = S.lessons[L.lesson.id] || {};
    lp.puzzles = lp.puzzles || {};
    lp.puzzles[L.puz] = true;
    if (L.puz >= L.lesson.puzzles.length - 1) lp.done = true;
    S.lessons[L.lesson.id] = lp;
    save();
    if (L.puz < L.lesson.puzzles.length - 1) {
      setTimeout(() => { L.puz++; setupPuzzle(); }, 1500);
    } else {
      setTimeout(() => { if (el('puzTask')) { el('puzTask').className = 'task ok'; el('puzTask').textContent = 'خلصت الحصة. الحصة اللي بعدها مستنياك.'; } }, 1200);
    }
  } else {
    L.tries++;
    task.className = 'task bad';
    task.textContent = L.tries >= 2 ? `مش دي. ${p.hint}` : 'مش دي، جرّب تاني.';
    setTimeout(() => { if (el('puzHost')) el('puzHost').__board.reset(p.fen); }, 700);
  }
}

const sameMove = (a, b) => a && b && a.from === b.from && a.to === b.to && (a.promo || '') === (b.promo || '');

function renderDrill(cat) {
  tabbar('learn');
  const pool = [];
  for (const lesson of LESSONS) for (const [i, p] of lesson.puzzles.entries()) {
    if (cat === 'all' || p.goal === cat) pool.push({ ...p, id: `${lesson.id}:${i}`, title: lesson.title });
  }
  if (!pool.length) { go('learn'); return; }
  const order = pool.slice().sort(() => Math.random() - 0.5);
  let at = 0, tries = 0, solvedCount = 0;
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><a href="#/learn">‹ رجوع</a><span class="pill" id="drillCount"></span></div>
    <div class="task" id="drillTask"></div>
    <div class="boardwrap" id="drillHost"></div>
    <div class="btn-row"><button class="btn alt small" id="drillHint">تلميح</button><button class="btn alt small" id="drillSkip">واحد تاني</button></div>
  </div>`;
  const show = () => {
    const p = order[at % order.length];
    tries = 0;
    el('drillCount').textContent = `اتحل ${solvedCount} · ${p.title}`;
    el('drillTask').className = 'task';
    el('drillTask').textContent = puzzleTitle(p.goal) + ' — دورك.';
    const host = el('drillHost');
    host.__board = mountBoard(host, {
      fen: p.fen, mode: 'play',
      onMove: (m, san) => {
        const st = parseFEN(p.fen);
        const good = puzzleOk(st, m, p.goal);
        const t = el('drillTask');
        if (good) {
          solvedCount++;
          t.className = 'task ok';
          t.textContent = `صح! ${p.why}`;
          S.drills[cat] = (S.drills[cat] || 0) + 1;
          save();
          setTimeout(() => { at++; show(); }, 1400);
        } else {
          tries++;
          t.className = 'task bad';
          t.textContent = tries >= 2 ? `مش دي. ${p.hint}` : 'مش دي، جرّب تاني.';
          setTimeout(() => host.__board.reset(p.fen), 650);
        }
      },
    });
  };
  el('drillHint').onclick = () => { el('drillTask').className = 'task'; el('drillTask').textContent = order[at % order.length].hint; };
  el('drillSkip').onclick = () => { at++; show(); };
  show();
}

function renderStats() {
  tabbar('stats');
  const games = S.games.slice(-12);
  const maxR = Math.max(600, ...S.elo.map((e) => e.r), S.rating);
  const minR = Math.min(...S.elo.map((e) => e.r), S.rating) - 40;
  const pts = S.elo.slice(-24);
  const spark = pts.length > 1 ? pts.map((p, i) => {
    const x = (i / (pts.length - 1)) * 300;
    const y = 70 - ((p.r - minR) / Math.max(1, maxR - minR)) * 60;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ') : '';
  const blunders = games.map((g) => g.blunders || 0);
  const maxB = Math.max(1, ...blunders);
  const accuracy = games.length ? Math.round(100 - (games.reduce((n, g) => n + (g.blunders || 0) * 8 + (g.mistakes || 0) * 3, 0) / games.length)) : null;
  el('screen').innerHTML = `<div class="screen">
    <div class="stat-card">
      <h4>تقييمك</h4>
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px">
        <div style="font-size:34px;font-weight:800">${S.rating}</div>
        <div style="color:#8b8884;font-size:12px">${S.games.length ? `آخر ${S.games.length} مباراة` : 'لسه مفيش مباريات'}</div>
      </div>
      ${spark ? `<svg viewBox="0 0 300 80" style="width:100%;height:80px">
        <polyline points="${spark}" fill="none" stroke="#81b64c" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>` : '<div style="color:#8b8884;font-size:12px">الخط هيظهر بعد أول مباراة.</div>'}
    </div>
    <div class="stat-card">
      <h4>الأخطاء في آخر ${games.length || 0} مباراة</h4>
      <div class="bars">${games.length ? games.map((g) => `<div class="bar" style="height:${Math.max(4, ((g.blunders || 0) / maxB) * 100)}%"></div>`).join('') : '<div class="bar empty" style="height:8%"></div>'}</div>
      <div class="barlabels">${games.map((g, i) => `<span>${i + 1}</span>`).join('')}</div>
      <div style="color:#8b8884;font-size:12px;margin-top:8px">كل عمود مباراة، وكل ما العمود يقصر يبقى أخطاءك بتقل.${accuracy != null ? ` متوسط دقتك ${accuracy}٪.` : ''}</div>
    </div>
    <div class="tiles">
      <div class="tile"><b>${lessonsDone()}</b><span>حصة خلصتها</span></div>
      <div class="tile"><b>${puzzlesDone()}</b><span>لغز حليته</span></div>
      <div class="tile"><b>${wins()}</b><span>مباراة كسبتها</span></div>
    </div>
    <div class="stat-card">
      <h4>مبارياتك على كل مستوى</h4>
      ${LEVELS.map((l) => {
        const gs = S.games.filter((g) => g.level === l.id);
        const w = gs.filter((g) => g.result === 'win').length;
        const d = gs.filter((g) => g.result === 'draw').length;
        const lo = gs.filter((g) => g.result === 'loss').length;
        return `<div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05)">
          <span>${l.name} · ${LEVEL_ELO[l.id]}</span><span style="color:#b3b0ab">${w} كسب · ${d} تعادل · ${lo} خسر</span></div>`;
      }).join('')}
    </div>
  </div>`;
}

// ---------------- boot ----------------
initWorker();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

function boot() {
  el('brandMark').innerHTML = pieceSVG('n', 'w');
  ratingPill();
  const route = (location.hash || '#/home').replace('#/', '');
  if (route.startsWith('lesson/')) { renderLesson(route.split('/')[1]); return; }
  if (route.startsWith('drill/')) { renderDrill(route.split('/')[1]); return; }
  if (route === 'game') { if (!G && !restoreGame()) { go('play'); return; } render('game'); return; }
  render(route || 'home');
}

window.addEventListener('hashchange', () => {
  const route = (location.hash || '#/home').replace('#/', '');
  if (route.startsWith('lesson/')) { renderLesson(route.split('/')[1]); return; }
  if (route.startsWith('drill/')) { renderDrill(route.split('/')[1]); return; }
  if (route === 'game') { if (!G && !restoreGame()) { go('play'); return; } renderGame(); return; }
  render(route || 'home');
});

function devAuto() {
  const q = new URLSearchParams(location.search);
  if (!q.has('dev')) return false;
  const level = Number(q.get('level') || 3);
  newGame(level);
  const moves = (q.get('moves') || '').split(',').filter(Boolean);
  let st = parseFEN(START_FEN);
  G.sans = [];
  for (const t of moves) {
    const m = findMove(st, t);
    if (!m) continue;
    G.sans.push(moveToSAN(st, m));
    st = makeMove(st, m);
  }
  G.fen = toFEN(st);
  renderGame();
  if (q.has('auto')) {
    const n = Number(q.get('auto') || 6);
    setTimeout(async () => {
      for (let i = 0; i < n; i++) {
        if (!G || G.over) break;
        const st = parseFEN(G.fen);
        const ms = legalMoves(st);
        if (!ms.length) break;
        const mv = ms[Math.floor(Math.random() * ms.length)];
        await playerMove(mv);
        await new Promise((r) => setTimeout(r, 60));
      }
      const d = document.createElement('div');
      d.id = 'autoOut';
      d.style.cssText = 'position:fixed;bottom:0;left:0;z-index:999;background:#000;color:#0f0;font:10px monospace;padding:3px;max-width:100%';
      d.textContent = JSON.stringify({ worker: !!worker, werr: window.__workerError || null, plies: G ? G.sans.length : -1, over: G ? G.over : null, rating: S.rating, games: S.games.length, coach: (document.querySelector('.ctext') || {}).textContent });
      document.body.appendChild(d);
    }, 150);
  }
  if (q.has('sheet')) {
    const which = q.get('sheet');
    if (which === 'promo') setTimeout(() => pickPromotion('w', () => {}), 400);
    if (which === 'end') setTimeout(() => { G.blunders = 2; G.mistakes = 1; endGame({ over: true, reason: 'checkmate', winner: 'w' }); }, 400);
  }
  if (q.has('solved')) {
    const lid = q.get('solved');
    setTimeout(() => {
      if (!L || L.lesson.id !== lid) { go('lesson/' + lid); }
      setTimeout(() => {
        if (!L) return;
        const pz = L.lesson.puzzles[0];
        const st = parseFEN(pz.fen);
        const mv = findMove(st, pz.solution);
        if (mv) checkPuzzle(mv, pz.solution, pz);
      }, 500);
    }, 200);
  }
  if (q.has('measure')) {
    setTimeout(() => {
      const b = document.querySelector('.board');
      const sqs = [...document.querySelectorAll('.sq')].slice(0, 9).map((d) => Math.round(d.getBoundingClientRect().height));
      const svg = document.querySelector('.sq svg');
      const info = { board: Math.round(b.getBoundingClientRect().height), width: Math.round(b.getBoundingClientRect().width), rows: sqs, svg: svg ? [Math.round(svg.getBoundingClientRect().width), Math.round(svg.getBoundingClientRect().height)] : null };
      const d = document.createElement('div');
      d.id = 'measureOut';
      d.style.cssText = 'position:fixed;top:0;left:0;z-index:999;background:#000;color:#0f0;font:11px monospace;padding:4px';
      d.textContent = JSON.stringify(info);
      document.body.appendChild(d);
    }, 200);
  }
  if (q.get('coach')) {
    setTimeout(() => devCoach(q.get('coach')), 600);
  }
  return true;
}

function devCoach(spec) {
    const parts = spec.split(',');
    const last = parts[parts.length - 1];
    let prev = parseFEN(START_FEN);
    for (let i = 0; i < parts.length - 1; i++) {
      const m = findMove(prev, parts[i]);
      if (m) prev = makeMove(prev, m);
    }
    const mv = findMove(prev, last);
    if (mv) {
      const f = analyzeMove(prev, mv, { depth: 3 });
      showCoach(f);
    }
}

if (!devAuto()) boot();

// test hook: drive the app from a screenshot run
window.__app = { go, newGame, get G() { return G; }, get S() { return S; }, renderGame };
