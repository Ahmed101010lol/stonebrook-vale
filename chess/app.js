import {
  START_FEN, parseFEN, toFEN, legalMoves, makeMove, moveToSAN, findMove,
  gameStatus, positionKey, sqName, nameToSq, colorOf, inCheck, kingSquare,
} from './engine.js';
import { LEVELS, think } from './ai.js';
import { analyzeMove, advice, LABELS, PIECE_AR, PIECE_BARE, tacticTags, puzzleOk } from './coach.js';
import { pieceSVG, pieceInner, PIECE_ORDER } from './pieces.js';
import { LESSONS as LESSONS1, DRILL_CATEGORIES } from './lessons.js';
import { LESSONS2 } from './lessons2.js';
import { BOTS, botById, botConfig, avatarSVG, STYLE_AR } from './bots.js';
import { mountBoard } from './board.js';

const LESSONS = [...LESSONS1, ...LESSONS2];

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
  if (new URLSearchParams(location.search).has('noworker')) { worker = null; return; }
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
          const cfg = botConfig({ level: payload.level || 3, style: payload.style || '' });
          const r = think(st, cfg);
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
// The board lives in board.js now: real pieces that slide, captures that fade.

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

function boardEl() {
  const h = el('boardHost');
  return h && h.__board ? h.__board : null;
}

function newGame(botId) {
  const bot = botById(botId);
  G = {
    bot: bot.id, level: bot.level, fen: START_FEN, keys: [], sans: [], last: null,
    over: false, blunders: 0, mistakes: 0, moves: 0, history: [], coach: null, thinking: false,
  };
  saveGame();
  go('game');
}

function saveGame() {
  if (!G) { S.game = null; save(); return; }
  S.game = {
    bot: G.bot, level: G.level, sans: G.sans.slice(), blunders: G.blunders, mistakes: G.mistakes,
    history: G.history.slice(-60),
  };
  save();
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
  const fallback = BOTS.find((b) => b.level === g.level) || BOTS[0];
  const bot = botById(g.bot || fallback.id);
  G = {
    bot: bot.id, level: bot.level, fen: toFEN(st), keys, sans: g.sans.slice(), last: null, over: false,
    blunders: g.blunders || 0, mistakes: g.mistakes || 0, moves: g.sans.length,
    history: g.history || [], coach: null,
  };
  const status = gameStatus(st, keys);
  G.over = status.over;
  G.status = status;
  return true;
}

function endGame(status) {
  G.over = true;
  G.status = status;
  S.game = null;
  const playerWon = status.reason === 'checkmate' && status.winner === 'w';
  const score = playerWon ? 1 : status.reason === 'checkmate' ? 0 : 0.5;
  const delta = eloChange(score, G.level);
  const bot = botById(G.bot);
  const result = playerWon ? 'win' : status.reason === 'checkmate' ? 'loss' : 'draw';
  S.games.push({
    bot: bot.id, level: G.level, result, delta, rating: S.rating, blunders: G.blunders,
    mistakes: G.mistakes, plies: G.sans.length, at: Date.now(), reason: status.reason,
  });
  S.elo.push({ r: S.rating, at: Date.now() });
  save();
  ratingPill();
  const titles = {
    win: ['كسبت', 'الملك بتاع الخصم وقع.'],
    loss: ['خسرت', 'معلش، ده جزء من التعلم. شوف فين غلطت وهاتها تاني.'],
    draw: ['تعادل', 'محدش كسب.'],
  };
  const reasons = {
    checkmate: 'كش مات',
    stalemate: 'الملك مش قادر يتحرك ومش في كش (ستيلميت)',
    fifty: '٥٠ نقلة من غير أخذ ولا بيدق اتحرك',
    repetition: 'نفس الوضع اتكرر ٣ مرات',
    material: 'القطع مش كفاية لكش مات',
  };
  const kind = result;
  const line = bot.say && bot.say[kind === 'win' ? 'lose' : kind === 'loss' ? 'win' : 'lose'];
  const ov = el('overlay');
  ov.innerHTML = `<div class="sheet"><div class="card">
    <div class="endhead"><div class="endface">${avatarSVG(bot)}</div>
      <div><h3>${titles[kind][0]}</h3><p style="margin:0">${esc(reasons[status.reason] || '')} — ${titles[kind][1]}</p></div>
    </div>
    ${line ? `<div class="quote">«${esc(line)}» <span>— ${esc(bot.name)}</span></div>` : ''}
    <div class="tiles" style="margin:12px 0">
      <div class="tile"><b><bdi dir="ltr">${delta > 0 ? '+' : ''}${delta}</bdi></b><span>تقييمك</span></div>
      <div class="tile"><b>${S.rating}</b><span>التقييم الجديد</span></div>
      <div class="tile"><b>${G.blunders + G.mistakes}</b><span>أخطاء</span></div>
    </div>
    <div class="btn-row">
      <button class="btn alt" data-act="levels">خصم تاني</button>
      <button class="btn" data-act="again">نفس الخصم</button>
    </div>
  </div></div>`;
  ov.querySelector('[data-act="again"]').onclick = () => { ov.innerHTML = ''; newGame(bot.id); };
  ov.querySelector('[data-act="levels"]').onclick = () => { ov.innerHTML = ''; go('play'); };
}

function addHistory(san, facts) {
  if (!G || !facts) return;
  G.history.push({
    ply: G.sans.length, san, label: facts.label, text: facts.text,
    bestSan: facts.bestSan, isBest: facts.isBest,
  });
  saveGame();
}

function coachFor(st, m) {
  return ask('coach', { fen: toFEN(st), move: { from: m.from, to: m.to, promo: m.promo || '' } })
    .then((r) => (r && r.facts ? r.facts : null))
    .catch(() => null);
}

async function playerMove(m) {
  if (!G || G.over || G.thinking) return;
  G.thinking = true;
  const st = parseFEN(G.fen);
  const san = moveToSAN(st, m);
  G.keys.push(positionKey(st));
  const fen1 = toFEN(makeMove(st, m));
  G.last = [m.from, m.to];
  G.sans.push(san);
  const bd = boardEl();
  if (bd) bd.setFen(fen1, G.last, m);
  G.fen = fen1;
  renderMoveList();
  saveGame();
  setStatus('بيفكر…');

  const status = gameStatus(parseFEN(G.fen), G.keys);
  const coachP = coachFor(st, m).then((facts) => {
    if (facts) { addHistory(san, facts); showCoach(facts); }
    return facts;
  });
  if (status.over) {
    await coachP;
    G.thinking = false;
    endGame(status);
    return;
  }

  const bot = botById(G.bot);
  const aiP = ask('ai', { fen: G.fen, level: G.level, style: bot.style });
  const [ai] = await Promise.all([aiP, coachP.catch(() => {})]);
  if (!ai || !ai.move) { G.thinking = false; setStatus('حصلت مشكلة في الكمبيوتر، جرّب تاني'); return; }
  const st2 = parseFEN(G.fen);
  const mv = legalMoves(st2).find((x) => x.from === ai.move.from && x.to === ai.move.to && (x.promo || '') === (ai.move.promo || ''));
  if (!mv) { G.thinking = false; setStatus('نقلة الكمبيوتر مش مفهومة'); return; }
  const aiSan = moveToSAN(st2, mv);
  G.keys.push(positionKey(st2));
  const fen2 = toFEN(makeMove(st2, mv));
  G.last = [mv.from, mv.to];
  G.sans.push(aiSan);
  const bd2 = boardEl();
  if (bd2) bd2.setFen(fen2, G.last, mv);
  G.fen = fen2;
  renderMoveList();
  saveGame();
  G.thinking = false;
  const st3 = gameStatus(parseFEN(G.fen), G.keys);
  if (st3.over) { endGame(st3); return; }
  setStatus(inCheck(parseFEN(G.fen)) ? 'كش! دورك' : 'دورك');
  if (coachOpen()) renderCoachPanel();
}

function setStatus(text) {
  const n = el('turnState');
  if (n) n.textContent = text;
  const bar = el('barMe');
  if (bar) bar.classList.toggle('turn', !G || !G.over);
}

function coachHTML(f) {
  const L = LABELS[f.label] || LABELS.good;
  return `<div class="badge" style="background:${L.color}">${L.icon}</div>
    <div class="ctext">${esc(f.text)}<small>${L.ar}${f.bestSan && !f.isBest ? ` · الأحسن كان ${esc(f.bestSan)}` : ''}</small></div>`;
}

function showCoach(f) {
  if (!G) return;
  G.coach = f;
  if (f.label === 'blunder') G.blunders++;
  else if (f.label === 'mistake') G.mistakes++;
  G.moves++;
  saveGame();
  const card = el('coach');
  if (!card) return;
  card.className = 'coach live';
  card.innerHTML = coachHTML(f);
  card.classList.add('pop');
  setTimeout(() => card.classList.remove('pop'), 420);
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
  const bot = botById(G.bot);
  const opp = LEVEL_ELO[G.level] || 800;
  const oppCap = capturedOf(G.fen, false);
  const myCap = capturedOf(G.fen, true);
  const val = (arr) => arr.reduce((n, t) => n + ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[t] || 0), 0);
  const adv = val(myCap) - val(oppCap);
  el('screen').innerHTML = `<div class="screen game">
    <div class="game-main">
    <div class="playerbar" id="barOpp">
      <div class="avatar opp">${avatarSVG(bot)}</div>
      <div class="pinfo"><b>${esc(bot.name)}</b><span>${opp} · ${STYLE_AR[bot.style] || ''}</span></div>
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
    <div class="info-card oppcard" style="display:flex;align-items:center;gap:10px;padding:9px 11px">
      <div class="avatar opp" style="width:34px;height:34px">${avatarSVG(bot)}</div>
      <div style="flex:1;min-width:0"><b style="font-size:13px">${esc(bot.name)} · ${opp}</b>
        <div style="font-size:11.5px;color:#8b8884;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(bot.blurb)}</div></div>
      <button class="btn ghost small" id="changeLevel" style="width:auto;padding:7px 10px">غيّر</button>
    </div>
    <button class="coach ${G.coach ? 'live' : 'idle'}" id="coach" style="text-align:start">${G.coach ? coachHTML(G.coach) : '<div class="badge" style="background:#5b8baf">?</div><div class="ctext">العب نقلة وأنا هقولك رأيي فيها، ولو فيه أحسن هقوله لك.<small>دوس هنا تفتح المدرب</small></div>'}</button>
    <div class="moves" id="moves"></div>
    <div class="actions">
      <button class="btn alt small" id="undo"><svg viewBox="0 0 24 24"><path d="M9 7H5v-4M5 7a8 8 0 1 1-1.6 8"/></svg>تراجع</button>
      <button class="btn alt small" id="hint"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5V16H8v-2.5A6 6 0 0 1 12 3z"/></svg>مساعدة</button>
      <button class="btn alt small" id="resign"><svg viewBox="0 0 24 24"><path d="M5 21V4h9l-1 3h6l-2 5 2 5h-7l-1-3H5"/></svg>استسلم</button>
    </div>
    <button class="btn ghost small" id="openCoach"><svg viewBox="0 0 24 24" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1-5a8 8 0 1 1 17-6z"/></svg>افتح المدرب</button>
    </div>
  </div>`;
  const host = el('boardHost');
  host.__board = mountBoard(host, {
    fen: G.fen,
    mode: 'play',
    showCheck: true,
    last: G.last,
    onMove: (m) => playerMove(m),
    onPromote: pickPromotion,
  });
  renderMoveList();
  setStatus(G.over ? '' : G.thinking ? 'بيفكر…' : 'دورك');
  el('changeLevel').onclick = () => { if (G && !G.over && G.sans.length) { if (!confirm('تسيب اللعبة وتغيّر الخصم؟')) return; } go('play'); };
  el('undo').onclick = undo;
  el('hint').onclick = hint;
  el('resign').onclick = () => { if (G && !G.over) endGame({ over: true, reason: 'checkmate', winner: 'b', resigned: true }); };
  el('coach').onclick = openCoach;
  el('openCoach').onclick = openCoach;
}

// ---------------- coach panel ----------------
const TIP_ICON = { urgent: '!', warn: '!', good: '✓', idea: '★' };

function coachOpen() { return !!document.querySelector('.coach-panel'); }

function openCoach() {
  if (!G) return;
  const ov = el('overlay');
  if (ov.querySelector('.coach-panel')) return;
  ov.innerHTML = `<div class="sheet side"><div class="card coach-panel">
    <div class="panel-head">
      <h3>المدرب</h3>
      <button class="x" id="coachClose" aria-label="اقفل">✕</button>
    </div>
    <div class="panel-body" id="coachBody"></div>
  </div></div>`;
  ov.onclick = (e) => { if (e.target === ov) closeCoach(); };
  el('coachClose').onclick = closeCoach;
  renderCoachPanel();
}

function closeCoach() {
  const ov = el('overlay');
  const p = ov.querySelector('.coach-panel');
  if (p) ov.innerHTML = '';
  ov.onclick = null;
}

function renderCoachPanel() {
  const body = el('coachBody');
  if (!body || !G) return;
  const st = parseFEN(G.fen);
  const tips = advice(st);
  const last = G.coach;
  const hist = G.history.slice().reverse();
  const L = last ? (LABELS[last.label] || LABELS.good) : null;
  body.innerHTML = `
    <div class="pnl-block">
      <h4>آخر نقلة ليك</h4>
      ${last ? `<div class="coach live" style="margin:0">
          <div class="badge" style="background:${L.color}">${L.icon}</div>
          <div class="ctext">${esc(last.text)}<small>${L.ar}${last.bestSan && !last.isBest ? ` · الأحسن كان ${esc(last.bestSan)}` : ''}</small></div>
        </div>`
      : '<p class="muted">لسه مالعبتش نقلة. العب وأنا هحلل كل نقلة بتاعتك.</p>'}
    </div>
    <div class="pnl-block">
      <h4>بص على إيه دلوقتي</h4>
      <ul class="tips">${tips.map((t) => `<li class="tip ${t.kind}"><i>${TIP_ICON[t.kind] || '•'}</i><span>${esc(t.text)}</span></li>`).join('')}</ul>
    </div>
    <div class="pnl-block">
      <h4>نقلاتك في اللعبة <span class="muted">(${G.history.length})</span></h4>
      ${hist.length ? `<div class="hist">${hist.map((h) => {
        const lb = LABELS[h.label] || LABELS.good;
        return `<details class="hrow">
          <summary><span class="hnum">${Math.ceil(h.ply / 2)}.</span><b>${esc(h.san)}</b>
            <span class="hbadge" style="background:${lb.color}">${lb.ar}</span></summary>
          <p>${esc(h.text)}${h.bestSan && !h.isBest ? ` <b>الأحسن كان ${esc(h.bestSan)}.</b>` : ''}</p>
        </details>`;
      }).join('')}</div>` : '<p class="muted">مفيش نقلات لسه.</p>'}
    </div>
    <p class="muted" style="font-size:11.5px;line-height:1.7">الحكم على كل نقلة جاي من بحث حقيقي على الوضع، مش تخمين. لو النقلة كسبت مادة أو ماتت الملك بتتسجل على طول.</p>`;
}

async function hint() {
  if (!G || G.over || G.thinking) return;
  toast('بفكر…', 900);
  const r = await ask('ai', { fen: G.fen, level: 4, style: '' });
  const bd = boardEl();
  if (r && r.move && bd) {
    bd.hint(r.move.from);
    const st = parseFEN(G.fen);
    const mv = legalMoves(st).find((m) => m.from === r.move.from && m.to === r.move.to);
    if (mv) toast(`جرّب ${moveToSAN(st, mv)}`);
  }
}

function undo() {
  if (!G || G.sans.length < 2) { toast('مفيش نقلات ترجعها'); return; }
  G.sans = G.sans.slice(0, -2);
  G.history = G.history.filter((h) => h.ply <= G.sans.length);
  S.game = { bot: G.bot, level: G.level, sans: G.sans.slice(), blunders: G.blunders, mistakes: G.mistakes, history: G.history };
  restoreGame();
  save();
  closeCoach();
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
  else if (r === 'play') renderBots();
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
  el('screen').querySelectorAll('[data-bot]').forEach((b) => b.onclick = () => newGame(b.dataset.bot));
}

function renderBots() {
  tabbar('play');
  const rec = {};
  for (const g of S.games) {
    const k = g.bot || '';
    rec[k] = rec[k] || { w: 0, l: 0, d: 0 };
    rec[k][g.result === 'win' ? 'w' : g.result === 'loss' ? 'l' : 'd']++;
  }
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><h3>اختار اللي تلعب ضده</h3><span class="pill">تقييمك <b>${S.rating}</b></span></div>
    <p class="lead">كل واحد ليه أسلوب مختلف. الأسهل فوق، والأقوى تحت خالص.</p>
    <div class="bot-grid">${BOTS.map((b) => {
      const elo = LEVEL_ELO[b.level];
      const r = rec[b.id];
      const gap = elo - S.rating;
      const fit = gap <= -150 ? 'أسهل منك' : gap < 120 ? 'قريب من مستواك' : gap < 350 ? 'أصعب منك' : 'تحدي كبير';
      return `<button class="bot-card lv${b.level}" data-bot="${b.id}">
        <div class="bf">${avatarSVG(b)}</div>
        <div class="bi">
          <div class="bname"><b>${esc(b.name)}</b><em>${elo}</em></div>
          <div class="brow">${STYLE_AR[b.style] || ''} · ${fit}</div>
          <p>${esc(b.blurb)}</p>
          ${r ? `<div class="brec">${r.w} كسب · ${r.d} تعادل · ${r.l} خسر</div>` : ''}
        </div>
        <span class="bplay">العب</span>
      </button>`;
    }).join('')}</div>
    <p class="muted" style="font-size:12px;line-height:1.7;margin:2px 2px 0">تقييمك بيتحرك مع نتايجك. كل ما تكسب واحد أعلى، التقييم بيطلع أسرع.</p>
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
window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(String((e && e.message) || e)));
window.addEventListener('unhandledrejection', (e) => window.__errs.push('promise: ' + String((e && e.reason && e.reason.message) || (e && e.reason))));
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
  const lvl = Number(q.get('level') || 3);
  const pick = BOTS.find((b) => b.level === lvl) || BOTS[0];
  newGame(q.get('bot') || pick.id);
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
  if (q.has('panel')) setTimeout(() => openCoach(), Number(q.get('panel')) || 1400);
  if (q.has('tap')) {
    const taps = q.get('tap').split(',');
    setTimeout(async () => {
      const bd = document.querySelector('.bd');
      const rect = bd.getBoundingClientRect();
      const hit = (name) => {
        const f = 'abcdefgh'.indexOf(name[0]);
        const r = 8 - Number(name[1]);
        return { x: rect.left + (f + 0.5) * rect.width / 8, y: rect.top + (r + 0.5) * rect.height / 8 };
      };
      for (let i = 0; i < taps.length; i += 2) {
        for (const type of ['pointerdown', 'pointerup']) {
          const pt = hit(taps[i]);
          bd.dispatchEvent(new PointerEvent(type, { clientX: pt.x, clientY: pt.y, bubbles: true, pointerId: 1 }));
        }
        await new Promise((r) => setTimeout(r, 60));
        const pt2 = hit(taps[i + 1]);
        for (const type of ['pointerdown', 'pointerup']) {
          bd.dispatchEvent(new PointerEvent(type, { clientX: pt2.x, clientY: pt2.y, bubbles: true, pointerId: 1 }));
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
      window.__tapped = true;
    }, 900);
  }
  if (q.has('report')) setTimeout(() => {
    const d = document.createElement('pre');
    d.id = 'rep';
    d.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;background:#000;color:#0f0;font:10px monospace;padding:3px;max-width:100%;white-space:pre-wrap';
    d.textContent = 'REP:' + JSON.stringify({
      fen: G && G.fen, sans: G && G.sans, coach: (document.querySelector('.coach .ctext') || {}).textContent,
      hist: G && G.history.map((h) => h.label + ':' + h.san), errs: window.__errs,
      panel: !!document.querySelector('.coach-panel'),
    });
    document.body.appendChild(d);
  }, Number(q.get('report')) || 6000);
  if (q.has('err')) setTimeout(() => {
    const d = document.createElement('div');
    d.id = 'errOut';
    d.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;background:#000;color:#f66;font:10px monospace;padding:4px;max-width:100%';
    d.textContent = 'ERRS:' + JSON.stringify(window.__errs);
    document.body.appendChild(d);
  }, Number(q.get('err')) || 4000);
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
window.__app = { go, newGame, openCoach, closeCoach, advice, get G() { return G; }, get S() { return S; }, renderGame };
