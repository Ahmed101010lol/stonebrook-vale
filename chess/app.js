import {
  START_FEN, parseFEN, toFEN, legalMoves, makeMove, moveToSAN, findMove,
  gameStatus, positionKey, sqName, nameToSq, colorOf, inCheck, kingSquare,
} from './engine.js';
import { LEVELS, think } from './ai.js';
import { analyzeMove, advice, LABELS, PIECE_AR, PIECE_BARE, tacticTags, puzzleOk } from './coach.js';
import { pieceSVG, pieceInner, PIECE_ORDER } from './pieces.js';
import { LESSONS as LESSONS1, DRILL_CATEGORIES } from './lessons.js';
import { LESSONS2 } from './lessons2.js';
import { BOTS, botById, botConfig, avatarSVG, STYLE } from './bots.js';
import { t, p as T, pl, getLang, isAr, setLang, toggleLang } from './i18n.js';
import { mountBoard } from './board.js';
import { TACTICS } from './tactics.js';
import { sfx, moveSound, verdictSound, isMuted, toggleMute, unlock } from './sound.js';
import * as AC from './accounts.js';
import * as ON from './online.js';

const LESSONS = [...LESSONS1, ...LESSONS2];

// sound: one small click for every real button, and the first tap unlocks audio
document.addEventListener('pointerdown', () => unlock(), { once: true });
document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('button') : null;
  if (btn && btn.id !== 'sndBtn') sfx('tap');
}, true);

// the language can also come from the URL, before anything renders
try {
  const lq = new URLSearchParams(location.search).get('lang');
  if (lq) setLang(lq);
} catch (e) { /* no URL access */ }

const LEVEL_ELO = { 1: 400, 2: 600, 3: 850, 4: 1100, 5: 1400, 6: 1750, 7: 2200 };
const saveKeyNow = () => AC.saveKey(AC.currentId());
const START_RATING = 400;

const defaults = () => ({
  rating: START_RATING,
  games: [],
  elo: [],
  lessons: {},
  puzzles: {},
  drills: {},
  tactics: {},
  game: null,
});

let S = defaults();
function reloadSave() {
  S = defaults();
  try {
    const raw = localStorage.getItem(saveKeyNow());
    if (raw) S = Object.assign(defaults(), JSON.parse(raw));
  } catch (e) { /* private mode: keep in memory */ }
}
reloadSave();

function save() {
  try { localStorage.setItem(saveKeyNow(), JSON.stringify(S)); } catch (e) {}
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
    ['home', t('الرئيسية','Home'), ICONS.home],
    ['play', t('العب','Play'), ICONS.play],
    ['learn', t('اتعلم','Learn'), ICONS.learn],
    ['stats', t('تقدمي','Progress'), ICONS.stats],
  ];
  el('tabbar').innerHTML = tabs.map(([k, n, ic]) => `<button class="tab ${k === active ? 'on' : ''}" data-go="${k}">${ic}<span>${n}</span></button>`).join('');
  el('tabbar').querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  topnav(active);
}

function ratingPill() {
  const pill = el('ratingPill');
  const ac = AC.current();
  pill.innerHTML = ac
    ? `<span class="av" style="background:${ac.color}">${esc(ac.name.trim().slice(0, 1).toUpperCase())}</span><b>${S.rating}</b>`
    : `<b>${S.rating}</b><span class="av plus">+</span>`;
  const ob = el('outBtn');
  if (ob) {
    ob.hidden = !ac;
    ob.title = t('خروج من الحساب','Sign out');
    ob.setAttribute('aria-label', ob.title);
    ob.onclick = () => { AC.signOut(); reloadSave(); renderGate(); ratingPill(); };
  }
  pill.title = ac ? ac.name : t('اعمل حساب','Create an account');
  pill.style.cursor = 'pointer';
  pill.onclick = () => go('account');
  const sb = el('sndBtn');
  if (sb) {
    const on = !isMuted();
    sb.innerHTML = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/>${on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M16 9l5 6"/><path d="M21 9l-5 6"/>'}</svg>`;
    sb.title = on ? t('اقفل الصوت','Mute') : t('شغّل الصوت','Unmute');
    sb.setAttribute('aria-label', sb.title);
    sb.onclick = () => { toggleMute(); ratingPill(); };
  }
  const b = el('langBtn');
  if (b) {
    b.textContent = isAr() ? 'EN' : 'عربي';
    b.title = isAr() ? 'Switch to English' : 'Switch to Arabic';
    b.onclick = () => {
      toggleLang();
      const acn = AC.current();
      if (acn) AC.update(acn.id, { lang: getLang() });
      rerender();
    };
  }
}

function rerender() {
  const route = (location.hash || '#/home').replace('#/', '');
  ratingPill();
  if (route.startsWith('lesson/')) { renderLesson(route.split('/')[1]); return; }
  if (route.startsWith('drill/')) { renderDrill(route.split('/')[1]); return; }
  if (route.startsWith('tactic/')) { renderTactic(route.split('/')[1]); return; }
  if (route.startsWith('replay/')) { renderReplay(route.split('/')[1]); return; }
  if (route === 'replays') { renderReplays(); return; }
  if (route.startsWith('online')) { renderOnline(); return; }
  if (route === 'game') { if (!G && !restoreGame()) { go('play'); return; } renderGame(); return; }
  render(route || 'home');
}

function topnav(active) {
  const items = [['home', t('الرئيسية','Home')], ['play', t('العب','Play')], ['learn', t('اتعلم','Learn')], ['stats', t('تقدمي','Progress')]];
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
    <h3>${t('اختار القطعة','Choose a piece')}</h3>
    <p>${t('البيدق وصل لآخر صف. الوزير هو الاختيار المعتاد.','Your pawn reached the last rank. The queen is the usual choice.')}</p>
    <div class="promo-row">${['q', 'r', 'b', 'n'].map((t) => `<button data-p="${t}">${pieceSVG(t, color)}</button>`).join('')}</div>
  </div></div>`;
  ov.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => {
    ov.innerHTML = '';
    cb(b.dataset.p.toUpperCase());
  });
}

// ---------------- game ----------------
let G = null;

// ---------------- match clock ----------------
let clockTimer = null;

function stopClock() {
  if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
}

function fmtClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return m + ':' + String(sec).padStart(2, '0');
}

function paintClocks() {
  const me = el('clkMe');
  const bt = el('clkBot');
  if (!G || !G.clock || !G.clock.tc) {
    if (me) me.textContent = '';
    if (bt) bt.textContent = '';
    return;
  }
  if (me) {
    me.textContent = fmtClock(G.clock.me);
    me.classList.toggle('low', G.clock.me <= 20000);
    me.classList.toggle('ticking', !G.over && parseFEN(G.fen).turn === 'w');
  }
  if (bt) {
    bt.textContent = fmtClock(G.clock.bot);
    bt.classList.toggle('low', G.clock.bot <= 20000);
    bt.classList.toggle('ticking', !G.over && parseFEN(G.fen).turn === 'b');
  }
}

function startClock() {
  stopClock();
  if (!G || !G.clock || !G.clock.tc || G.over) { paintClocks(); return; }
  G.clock.at = Date.now();
  clockTimer = setInterval(() => {
    if (!G || G.over || !G.clock || !G.clock.tc) { stopClock(); return; }
    const now = Date.now();
    const dt = now - G.clock.at;
    G.clock.at = now;
    const mine = parseFEN(G.fen).turn === 'w';
    const side = mine ? 'me' : 'bot';
    G.clock[side] = Math.max(0, G.clock[side] - dt);
    paintClocks();
    if (G.clock[side] <= 0) {
      stopClock();
      endGame({ over: true, reason: 'time', winner: mine ? 'b' : 'w' });
    }
  }, 250);
  paintClocks();
}


function boardEl() {
  const h = el('boardHost');
  return h && h.__board ? h.__board : null;
}

function newGame(botId) {
  sfx('start');
  const bot = botById(botId);
  const tc = typeof S.tc === 'number' ? S.tc : 10; // minutes; 0 = untimed
  const side = S.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : (S.side === 'b' ? 'b' : 'w');
  G = {
    bot: bot.id, level: bot.level, fen: START_FEN, keys: [], sans: [], last: null,
    over: false, blunders: 0, mistakes: 0, moves: 0, history: [], botHistory: [], coach: null, thinking: false,
    clock: { tc, me: tc * 60000, bot: tc * 60000, at: Date.now() },
    side,
  };
  saveGame();
  go('game');
}

function saveGame() {
  if (!G) { S.game = null; save(); return; }
  S.game = {
    bot: G.bot, level: G.level, sans: G.sans.slice(), blunders: G.blunders, mistakes: G.mistakes,
    history: G.history.slice(-60), clock: G.clock ? { ...G.clock } : null,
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
    history: g.history || [], botHistory: [], coach: null,
    clock: g.clock ? { ...g.clock, at: Date.now() } : null,
  };
  const status = gameStatus(st, keys);
  G.over = status.over;
  G.status = status;
  return true;
}

async function botOpening() {
  if (!G || G.over || G.thinking || G.online || G.sans.length) return;
  G.thinking = true;
  setStatus(t('بيفكر…','Thinking…'));
  const bot = botById(G.bot);
  const ai = await ask('ai', { fen: G.fen, level: G.level, style: bot.style });
  if (!G || G.over) { if (G) G.thinking = false; return; }
  const st = parseFEN(G.fen);
  const mv = legalMoves(st).find((x) => ai && ai.move && x.from === ai.move.from && x.to === ai.move.to && (x.promo || '') === (ai.move.promo || ''));
  G.thinking = false;
  if (!mv) return;
  const san = moveToSAN(st, mv);
  G.keys.push(positionKey(st));
  G.last = [mv.from, mv.to];
  G.sans.push(san);
  G.fen = toFEN(makeMove(st, mv));
  const bd = boardEl();
  if (bd) bd.setFen(G.fen, G.last, mv);
  renderMoveList();
  saveGame();
  sfx(moveSound(san));
  queueBotAnalysis(st, mv, san);
  const st2 = gameStatus(parseFEN(G.fen), G.keys);
  if (st2.over) { endGame(st2); return; }
  setStatus(t('دورك','Your move'));
}

async function endGame(status) {
  stopClock();
  G.over = true;
  G.status = status;
  S.game = null;
  const playerWon = status.winner === 'w';
  const score = status.winner === 'w' ? 1 : status.winner === 'b' ? 0 : 0.5;
  const delta = G.online ? 0 : eloChange(score, G.level);
  const bot = G.online ? ONLINE_BOT : botById(G.bot);
  const result = playerWon ? 'win' : status.winner === 'b' ? 'loss' : 'draw';
  sfx(result === 'win' ? 'win' : result === 'loss' ? 'loss' : 'draw');
  S.games.push({
    bot: bot.id, level: G.level, result, delta, rating: S.rating, blunders: G.blunders,
    mistakes: G.mistakes, plies: G.sans.length, at: Date.now(), reason: status.reason,
    sans: G.sans.slice(),
    tc: G.clock ? G.clock.tc : 0,
    hist: (G.history || []).map((h) => ({ ply: h.ply, san: h.san, label: h.label, text: h.text, bestSan: h.bestSan, lossCp: h.lossCp })),
  });
  // keep the full move lists on the recent games only, so storage stays small
  for (let i = 0; i < S.games.length - 40; i++) {
    const old = S.games[i];
    if (old && old.sans) { delete old.sans; delete old.hist; }
  }
  if (G.online) ON.send('end', { reason: status.reason || 'resign' });
  S.elo.push({ r: S.rating, at: Date.now() });
  save();
  ratingPill();
  const titles = {
    win: [t('كسبت','You won'), t('الملك بتاع الخصم وقع.','Your opponent\'s king went down.')],
    loss: [t('خسرت','You lost'), t('معلش، ده جزء من التعلم. شوف فين غلطت وهاتها تاني.','It happens. Find where it went wrong and take it again.')],
    draw: [t('تعادل','Draw'), t('محدش كسب.','Nobody won.')],
  };
  const reasons = {
    checkmate: t('كش مات','Checkmate'),
    stalemate: t('الملك مش قادر يتحرك ومش في كش (ستيلميت)','The king can\'t move and isn\'t in check (stalemate)'),
    fifty: t('٥٠ نقلة من غير أخذ ولا بيدق اتحرك','Fifty moves with no capture and no pawn move'),
    repetition: t('نفس الوضع اتكرر ٣ مرات','The same position came up three times'),
    material: t('القطع مش كفاية لكش مات','Not enough material left to mate'),
    time: t('الوقت خلص','Out of time'),
  };
  const kind = result;
  const line = bot.say && T(bot.say[kind === 'win' ? 'lose' : kind === 'loss' ? 'win' : 'lose']);

  // let the last of the opponent's moves finish being judged before we show numbers
  await botJob.catch(() => {});
  const myAcc = accuracyOf(G.history);
  const botAcc = accuracyOf(G.botHistory);
  const myCounts = countLabels(G.history);
  const botCounts = countLabels(G.botHistory);
  const rec = S.games[S.games.length - 1];
  if (rec) { rec.acc = Math.round(myAcc); rec.bacc = Math.round(botAcc); save(); }
  const order = ['brilliant', 'best', 'good', 'inaccuracy', 'mistake', 'blunder'];
  const worst = (G.history || [])
    .filter((h) => (h.lossCp || 0) >= 100)
    .sort((a, b) => b.lossCp - a.lossCp)
    .slice(0, 2);
  const clsRows = order.map((k) => {
    const L2 = LABELS[k];
    const mine = myCounts[k] || 0;
    const theirs = botCounts[k] || 0;
    if (!mine && !theirs) return '';
    return `<div class="clsrow">
      <span class="clbadge" style="background:${L2.color}">${L2.icon}</span>
      <span class="clname">${esc(T(L2))}</span>
      <span class="clme">${mine}</span>
      <span class="clbot">${theirs}</span>
    </div>`;
  }).join('');

  const ov = el('overlay');
  ov.innerHTML = `<div class="sheet"><div class="card endsheet">
    <div class="endhead"><div class="endface">${avatarSVG(bot)}</div>
      <div><h3>${titles[kind][0]}</h3><p style="margin:0">${esc(reasons[status.reason] || '')} — ${titles[kind][1]}</p></div>
    </div>
    ${line ? `<div class="quote">«${esc(line)}» <span>— ${esc(T(bot.name))}</span></div>` : ''}
    <div class="accrow">
      <div class="accbox me"><b>${myAcc == null ? '—' : myAcc + '%'}</b><span>${t('دقتك','Your accuracy')}</span></div>
      <div class="accbox bot"><b>${botAcc == null ? '—' : botAcc + '%'}</b><span>${t('دقة الخصم','Opponent')}</span></div>
      <div class="accbox rt"><b><bdi dir="ltr">${delta > 0 ? '+' : ''}${delta}</bdi></b><span>${t('تقييمك','Rating')} · ${S.rating}</span></div>
    </div>
    ${clsRows ? `<div class="clstable">
      <div class="clshead"><span></span><span>${t('انت','You')}</span><span>${t('الخصم','Bot')}</span></div>
      ${clsRows}
    </div>` : ''}
    ${worst.length ? `<h4 class="wtitle">${worst.length > 1 ? t('أغلى غلطتين','The costliest moves') : t('أغلى غلطة','What cost you most')}</h4>
      <div class="worst">${worst.map((w) => `<div class="wrow">
        <div class="wmove"><b>${esc(w.san)}</b>${w.bestSan && !w.isBest ? ` <span>→ ${esc(w.bestSan)}</span>` : ''}</div>
        <p>${esc(T(w.text))}</p>
      </div>`).join('')}</div>` : `<p class="muted" style="font-size:12px">${t('مفيش غلطة كبيرة في اللعبة دي.','No big mistakes in this one.')}</p>`}
    <div class="btn-row" style="margin-top:14px">
      <button class="btn alt" data-act="levels">${t('خصم تاني','Another opponent')}</button>
      <button class="btn" data-act="again">${t('نفس الخصم','Same opponent')}</button>
    </div>
  </div></div>`;
  ov.querySelector('[data-act="again"]').onclick = () => { ov.innerHTML = ''; newGame(bot.id); };
  ov.querySelector('[data-act="levels"]').onclick = () => { ov.innerHTML = ''; go('play'); };
}

function addHistory(san, facts) {
  if (!G || !facts) return;
  G.history.push({
    ply: G.sans.length, san, label: facts.label, text: facts.text,
    bestSan: facts.bestSan, isBest: facts.isBest, lossCp: facts.lossCp || 0,
    scoreAfter: typeof facts.scoreAfter === 'number' ? facts.scoreAfter : 0, side: 'me',
  });
  saveGame();
}

// the opponent's moves get judged too, quietly, so the post-game summary is real
let botJob = Promise.resolve();
function addBotHistory(san, facts) {
  if (!G || !facts) return;
  G.botHistory = G.botHistory || [];
  G.botHistory.push({ ply: G.sans.length, san, label: facts.label, text: facts.text, bestSan: facts.bestSan, isBest: facts.isBest, lossCp: facts.lossCp || 0, scoreAfter: typeof facts.scoreAfter === 'number' ? facts.scoreAfter : 0, side: 'bot' });
}
function queueBotAnalysis(st, mv, san) {
  botJob = botJob
    .then(() => coachFor(st, mv))
    .then((f) => { if (f) addBotHistory(san, f); })
    .catch(() => {});
  return botJob;
}

// Accuracy the way Lichess measures it: each move costs win-percentage points,
// and the drop in win chance is turned into an accuracy figure.
// win% = 50 + 50 * (2 / (1 + e^(-0.00368208 * cp)) - 1)
// acc  = 103.1668 * e^(-0.04354 * drop) - 3.1669
const winPct = (cp) => {
  const c = Math.max(-1200, Math.min(1200, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
};
function accuracyOf(entries) {
  const moves = (entries || []).filter((e) => typeof e.lossCp === 'number');
  if (!moves.length) return null;
  let sum = 0;
  for (const e of moves) {
    const after = typeof e.scoreAfter === 'number' ? e.scoreAfter : 0;
    const before = after + (e.lossCp || 0);
    const drop = Math.max(0, winPct(before) - winPct(after));
    const acc = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
    sum += Math.max(0, Math.min(100, acc));
  }
  return Math.round(sum / moves.length);
}

function countLabels(entries) {
  const out = {};
  for (const e of entries || []) out[e.label] = (out[e.label] || 0) + 1;
  return out;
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
  if (G.side && colorOf(st.board[m.from]) !== G.side) return;
  const san = moveToSAN(st, m);
  G.keys.push(positionKey(st));
  const fen1 = toFEN(makeMove(st, m));
  G.last = [m.from, m.to];
  G.sans.push(san);
  const bd = boardEl();
  if (bd) bd.setFen(fen1, G.last, m);
  sfx(moveSound(san));
  G.fen = fen1;
  renderMoveList();
  saveGame();
  setStatus(t('بيفكر…','Thinking…'));

  const status = gameStatus(parseFEN(G.fen), G.keys);
  if (G.online) {
    G.thinking = false;
    ON.send('move', { san });
    if (status.over) { endGame(status); return; }
    setStatus(t('دور الخصم','Opponent move'));
    return;
  }
  const coachP = coachFor(st, m).then((facts) => {
    if (facts) { addHistory(san, facts); showCoach(facts, m); }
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
  if (!ai || !ai.move) { G.thinking = false; setStatus(t('حصلت مشكلة في الكمبيوتر، جرّب تاني','Something went wrong with the computer. Try again.')); return; }
  const st2 = parseFEN(G.fen);
  const mv = legalMoves(st2).find((x) => x.from === ai.move.from && x.to === ai.move.to && (x.promo || '') === (ai.move.promo || ''));
  if (!mv) { G.thinking = false; setStatus(t('نقلة الكمبيوتر مش مفهومة','The computer\'s move made no sense')); return; }
  const aiSan = moveToSAN(st2, mv);
  G.keys.push(positionKey(st2));
  const fen2 = toFEN(makeMove(st2, mv));
  G.last = [mv.from, mv.to];
  G.sans.push(aiSan);
  const bd2 = boardEl();
  if (bd2) bd2.setFen(fen2, G.last, mv);
  sfx(moveSound(aiSan));
  if (bot.chat && Math.random() < 0.32) {
    const lines = T(bot.chat);
    if (lines && lines.length) toast(lines[Math.floor(Math.random() * lines.length)], 2600);
  }
  G.fen = fen2;
  renderMoveList();
  saveGame();
  G.thinking = false;
  queueBotAnalysis(st2, mv, aiSan);
  const st3 = gameStatus(parseFEN(G.fen), G.keys);
  if (st3.over) { endGame(st3); return; }
  setStatus(inCheck(parseFEN(G.fen)) ? t('كش! دورك','Check! Your move') : t('دورك','Your move'));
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
    <div class="ctext">${esc(T(f.text))}<small>${T(L)}${f.bestSan && !f.isBest ? ` · ${t('الأحسن كان','best was')} ${esc(f.bestSan)}` : ''}</small></div>`;
}

function showCoach(f, m) {
  if (!G) return;
  G.coach = f;
  if (f.label === 'blunder') G.blunders++;
  else if (f.label === 'mistake') G.mistakes++;
  sfx(verdictSound(f.label));
  G.moves++;
  saveGame();
  const card = el('coach');
  if (!card) return;
  card.className = 'coach live';
  card.innerHTML = coachHTML(f);
  card.classList.add('pop');
  setTimeout(() => card.classList.remove('pop'), 420);
  const bd = boardEl();
  const vlabel = LABELS[f.label] || LABELS.good;
  if (bd && m) bd.setVerdict(f.label, m.from, m.to, vlabel.color, vlabel.icon);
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
      <div class="pinfo"><b>${esc(T(bot.name))}</b><span>${opp} · ${T(STYLE[bot.style]) || ''}</span></div>
      <span class="clk" id="clkBot"></span>
      <div class="captured">${oppCap.map((t) => pieceSVG(t, 'w')).join('')}${adv < 0 ? `<span class="adv">+${-adv}</span>` : ''}</div>
    </div>
    <div class="boardwrap" id="boardHost"></div>
    <div class="playerbar" id="barMe">
      <div class="avatar me">${t('أ','A')}</div>
      <div class="pinfo"><b>${t('أنت','You')}</b><span id="turnState">${t('دورك','Your move')}</span></div>
      <span class="clk" id="clkMe"></span>
      <div class="captured">${myCap.map((t) => pieceSVG(t, 'b')).join('')}${adv > 0 ? `<span class="adv">+${adv}</span>` : ''}</div>
    </div>
    </div>
    <div class="game-side">
    <div class="info-card oppcard" style="display:flex;align-items:center;gap:10px;padding:9px 11px">
      <div class="avatar opp" style="width:34px;height:34px">${avatarSVG(bot)}</div>
      <div style="flex:1;min-width:0"><b style="font-size:13px">${esc(T(bot.name))} · ${opp}</b>
        <div style="font-size:11.5px;color:#8b8884;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(T(bot.blurb))}</div></div>
      <button class="btn ghost small" id="changeLevel" style="width:auto;padding:7px 10px">${t('غيّر','Change')}</button>
    </div>
    <button class="coach ${G.coach ? 'live' : 'idle'}" id="coach" style="text-align:start">${G.coach ? coachHTML(G.coach) : `<div class="badge" style="background:#5b8baf">?</div><div class="ctext">${t('العب نقلة وأنا هقولك رأيي فيها، ولو فيه أحسن هقوله لك.','Play a move and I\'ll tell you what I make of it, and what was better.')}<small>${t('دوس هنا تفتح المدرب','Tap here to open the coach')}</small></div>`}</button>
    <div class="moves" id="moves"></div>
    <div class="actions">
      <button class="btn alt small" id="undo"><svg viewBox="0 0 24 24"><path d="M9 7H5v-4M5 7a8 8 0 1 1-1.6 8"/></svg>${t('تراجع','Undo')}</button>
      <button class="btn alt small" id="hint"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5V16H8v-2.5A6 6 0 0 1 12 3z"/></svg>${t('مساعدة','Hint')}</button>
      <button class="btn alt small" id="watchBtn">${G.watch ? t('وقّف','Stop') : t('يلعب بدالك','Plays for you')}</button>
      <button class="btn alt small" id="resign"><svg viewBox="0 0 24 24"><path d="M5 21V4h9l-1 3h6l-2 5 2 5h-7l-1-3H5"/></svg>${t('استسلم','Resign')}</button>
    </div>
    <button class="btn ghost small" id="openCoach"><svg viewBox="0 0 24 24" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1-5a8 8 0 1 1 17-6z"/></svg>${t('افتح المدرب','Open the coach')}</button>
    </div>
  </div>`;
  const host = el('boardHost');
  host.__board = mountBoard(host, {
    fen: G.fen,
    mode: 'play',
    showCheck: true,
    flip: G.side === 'b' || !!(G.online && G.online.role === 'guest'),
    only: G.side || 'w',
    last: G.last,
    onMove: (m) => playerMove(m),
    onPromote: pickPromotion,
  });
  if (G.online) {
    ['undo', 'hint', 'watchBtn', 'coach', 'openCoach'].forEach((id) => { const n = el(id); if (n) n.style.display = 'none'; });
    setStatus(G.over ? '' : parseFEN(G.fen).turn === (G.online.role === 'host' ? 'w' : 'b') ? t('دورك','Your move') : t('دور الخصم','Opponent move'));
  }
  renderMoveList();
  startClock();
  if (!G.online && G.side === 'b' && !G.over && !G.thinking && !G.sans.length) setTimeout(botOpening, 400);
  setStatus(G.over ? '' : G.thinking ? t('بيفكر…','Thinking…') : t('دورك','Your move'));
  el('changeLevel').onclick = () => { if (G && !G.over && G.sans.length) { if (!confirm(t('تسيب اللعبة وتغيّر الخصم؟','Leave this game and change opponent?'))) return; } go('play'); };
  el('watchBtn').onclick = toggleWatch;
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
      <h3>${t('المدرب','Coach')}</h3>
      <button class="x" id="coachClose" aria-label="${t('اقفل','Close')}">✕</button>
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
      <h4>${t('آخر نقلة ليك','Your last move')}</h4>
      ${last ? `<div class="coach live" style="margin:0">
          <div class="badge" style="background:${L.color}">${L.icon}</div>
          <div class="ctext">${esc(T(last.text))}<small>${T(L)}${last.bestSan && !last.isBest ? ` · ${t('الأحسن كان','best was')} ${esc(last.bestSan)}` : ''}</small></div>
        </div>`
      : `<p class="muted">${t('لسه مالعبتش نقلة. العب وأنا هحلل كل نقلة بتاعتك.','You haven\'t moved yet. Play, and I\'ll judge every move you make.')}</p>`}
    </div>
    <div class="pnl-block">
      <h4>${t('بص على إيه دلوقتي','What to look at now')}</h4>
      <ul class="tips">${tips.map((t) => `<li class="tip ${t.kind}"><i>${TIP_ICON[t.kind] || '•'}</i><span>${esc(T(t))}</span></li>`).join('')}</ul>
    </div>
    <div class="pnl-block">
      <h4>${t('نقلاتك في اللعبة','Your moves in this game')} <span class="muted">(${G.history.length})</span></h4>
      ${hist.length ? `<div class="hist">${hist.map((h) => {
        const lb = LABELS[h.label] || LABELS.good;
        return `<details class="hrow">
          <summary><span class="hnum">${Math.ceil(h.ply / 2)}.</span><b>${esc(h.san)}</b>
            <span class="hbadge" style="background:${lb.color}">${T(lb)}</span></summary>
          <p>${esc(T(h.text))}${h.bestSan && !h.isBest ? ` <b>${t('الأحسن كان','best was')} ${esc(h.bestSan)}.</b>` : ''}</p>
        </details>`;
      }).join('')}</div>` : `<p class="muted">${t('مفيش نقلات لسه.','No moves yet.')}</p>`}
    </div>
    <p class="muted" style="font-size:11.5px;line-height:1.7">${t('الحكم على كل نقلة جاي من بحث حقيقي على الوضع، مش تخمين. لو النقلة كسبت مادة أو ماتت الملك بتتسجل على طول.','Every verdict comes from a real search of the position, not a guess. If a move wins material or mates, it is recorded straight away.')}</p>`;
}

async function hint() {
  if (!G || G.over || G.thinking) return;
  toast(t('بفكر…','Thinking…'), 900);
  const r = await ask('ai', { fen: G.fen, level: 4, style: '' });
  const bd = boardEl();
  if (r && r.move && bd) {
    bd.hint(r.move.from);
    const st = parseFEN(G.fen);
    const mv = legalMoves(st).find((m) => m.from === r.move.from && m.to === r.move.to);
    if (mv) toast(`${t('جرّب','Try')} ${moveToSAN(st, mv)}`);
  }
}

function undo() {
  if (!G || G.sans.length < 2) { toast(t('مفيش نقلات ترجعها','There is nothing to undo')); return; }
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
  if (!AC.current() && !gateOff()) { renderGate(); return; }
  if (r === 'home') renderHome();
  else if (r === 'play') renderBots();
  else if (r === 'game') renderGame();
  else if (r === 'learn') renderLessons();
  else if (r === 'stats') renderStats();
  else if (r === 'tactics') renderTactics();
  else if (r === 'account') renderAccount();
  else if (r === 'replays') renderReplays();
  else if (r === 'online') renderOnline();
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
      <h2>${S.games.length ? t('يلا نكمل','Let\'s keep going') : t('أهلاً يا أحمد','Hey Ahmed')}</h2>
      <p>${t('العب على مستوى يناسبك، وأنا هقولك رأيي في كل نقلة، وأشرح لك الغلط وإزاي تصلحه.','Play at your own level. I\'ll judge every move and explain what went wrong and how to fix it.')}</p>
      <div class="btn-row" style="margin-bottom:10px">
        <button class="btn" data-go="play">${t('العب دلوقتي','Play now')}</button>
        <button class="btn alt" data-go="learn">${t('اتعلم','Learn')}</button>
        <button class="btn ghost" data-go="replays">${t('ماتشاتك','Your games')}</button>
      </div>
      <div class="tiles" dir="rtl">
        <div class="tile"><b>${S.rating}</b><span>${t('تقييمك','Your rating')}</span></div>
        <div class="tile"><b>${lessonsDone()}/${LESSONS.length}</b><span>${t('حصص','Lessons')}</span></div>
        <div class="tile"><b>${wins()}</b><span>${t('انتصارات','Wins')}</span></div>
      </div>
    </div>
    ${AC.current() ? '' : `<button class="acct-banner" data-go="account">
      <span class="av plus">+</span>
      <span class="btxt"><b>${t('اعمل حسابك','Make an account')}</b><span>${t('تقدمك وتقييمك يتحفظوا باسمك، وتقدر تعمل أكتر من حساب','Your progress and rating saved under your name. You can keep more than one.')}</span></span>
    </button>`}
    ${S.game && S.game.sans && S.game.sans.length ? `<button class="btn ghost" data-act="resume">${t('كمّل اللعبة اللي وقفتها (','Resume your game (')}${S.game.sans.length} ${t('نقلة)','moves)')}</button>` : ''}
    ${next ? `<div class="section-title"><h3>${t('الحصة اللي بعدها','Next lesson')}</h3><a href="#/learn">${t('كل الحصص','All lessons')}</a></div>
      <button class="lesson-row next" data-lesson="${next.id}">
        <div class="num">${LESSONS.indexOf(next) + 1}</div>
        <div class="ltxt"><b>${esc(T(next.title))}</b><span>${esc(pl(next.lines)[0].slice(0, 60))}…</span></div>
        <div class="tag">${esc(T(next.tag))}</div>
      </button>` : ''}
    <div class="section-title"><h3>${t('تدريب سريع','Quick practice')}</h3><a href="#/learn">${t('الألغاز','Puzzles')}</a></div>
    <div class="tiles">
      <button class="tile" data-drill="mate"><b>♛</b><span>${t('كش مات','Checkmate')}</span></button>
      <button class="tile" data-drill="fork"><b>♞</b><span>${t('شوكة','Fork')}</span></button>
      <button class="tile" data-drill="win"><b>♜</b><span>${t('اكسب قطعة','Win a piece')}</span></button>
    </div>
    <div class="info-card">
      <h4>${t('إزاي بتشتغل','How it works')}</h4>
      <ul>
        <li>${t('تلعب على مستوى، وتقييمك بيتحرك مع نتايجك زي الشطرنج الحقيقي.','You play at a level, and your rating moves with your results like real chess.')}</li>
        <li>${t('بعد كل نقلة بتاعتك، المدرب يقولك كانت كويسة ولا غلطة، وإيه الأحسن.','After each of your moves the coach says whether it was good or a mistake, and what was better.')}</li>
        <li>${t('الحصص من أول حركة البيدق لحد الشوكة والتثبيت، وكل حصة فيها لغز تحله.','Lessons run from the first pawn move to forks and pins, and every lesson has a puzzle.')}</li>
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
  el('screen').querySelectorAll('[data-side]').forEach((b) => b.onclick = () => { S.side = b.dataset.side; save(); renderBots(); });
  const ol = el('goOnline');
  if (ol) ol.onclick = () => go('online');
  el('screen').querySelectorAll('[data-tc]').forEach((b) => b.onclick = () => { S.tc = Number(b.dataset.tc); save(); renderBots(); });
  el('screen').querySelectorAll('[data-bot]').forEach((b) => b.onclick = () => newGame(b.dataset.bot));
  el('screen').querySelectorAll('[data-tac]').forEach((b) => b.onclick = () => go('tactic/' + b.dataset.tac));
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
    <div class="section-title"><h3>${t('اختار اللي تلعب ضده','Choose your opponent')}</h3><span class="pill">${t('تقييمك','Your rating')} <b>${S.rating}</b></span></div>
    <div class="side-row">${[['w', t('أبيض','White')], ['b', t('أسود','Black')], ['random', t('عشوائي','Random')]].map(([k, n]) => `<button class="tc${(S.side || 'w') === k ? ' on' : ''}" data-side="${k}">${n}</button>`).join('')}</div>
    <div class="tc-row">${[3, 5, 10, 30, 0].map((m) => `<button class="tc${(typeof S.tc === 'number' ? S.tc : 10) === m ? ' on' : ''}" data-tc="${m}">${m ? m + ' ' + t('دقيقة','min') : t('بدون وقت','Untimed')}</button>`).join('')}</div>
    <p class="lead">${t('فوق خالص أنا — أعلى تقييم في اللعبة وأصعب خصم. بعد كده الأسهل فوق والأقوى تحت.','I sit at the top: the highest rating here and the hardest opponent. Below me, easiest first, strongest last.')}</p>
    <div class="bot-grid">${BOTS.map((b) => {
      const elo = LEVEL_ELO[b.level];
      const r = rec[b.id];
      const gap = elo - S.rating;
      const fit = gap <= -150 ? t('أسهل منك','Easier than you') : gap < 120 ? t('قريب من مستواك','Around your level') : gap < 350 ? t('أصعب منك','Harder than you') : t('تحدي كبير','A big challenge');
      return `<button class="bot-card lv${b.level}" data-bot="${b.id}">
        <div class="bf">${avatarSVG(b)}</div>
        <div class="bi">
          <div class="bname"><b>${esc(T(b.name))}</b><em>${elo}</em></div>
          <div class="brow">${T(STYLE[b.style]) || ''} · ${fit}</div>
          <p>${esc(T(b.blurb))}</p>
          ${r ? `<div class="brec">${r.w} ${t('كسب','won')} · ${r.d} ${t('تعادل','Draw')} · ${r.l} ${t('خسر','lost')}</div>` : ''}
        </div>
        <span class="bplay">${t('العب','Play')}</span>
      </button>`;
    }).join('')}</div>
    <p class="muted" style="font-size:12px;line-height:1.7;margin:2px 2px 0">${t('تقييمك بيتحرك مع نتايجك. كل ما تكسب واحد أعلى، التقييم بيطلع أسرع.','Your rating moves with your results. Beat someone above you and it climbs faster.')}</p>
  </div>`;
  wire();
}

function renderLessons() {
  tabbar('learn');
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><h3>${t('الحصص','Lessons')}</h3><span class="pill">${lessonsDone()} ${t('من','of')} ${LESSONS.length}</span></div>
    ${LESSONS.map((l, i) => {
      const done = S.lessons[l.id] && S.lessons[l.id].done;
      const isNext = !done && LESSONS.slice(0, i).every((x) => S.lessons[x.id] && S.lessons[x.id].done);
      return `<button class="lesson-row ${done ? 'done' : ''} ${isNext ? 'next' : ''}" data-lesson="${l.id}">
        <div class="num">${done ? '✓' : i + 1}</div>
        <div class="ltxt"><b>${esc(T(l.title))}</b><span>${esc(pl(l.lines)[0].slice(0, 54))}…</span></div>
        <div class="tag">${esc(T(l.tag))}</div>
      </button>`;
    }).join('')}
    <div class="section-title" style="margin-top:8px"><h3>${t('مكتبة التكتيكات','Tactics library')}</h3><a href="#/tactics">${t('افتحها','Open')}</a></div>
    <button class="lesson-row next" data-tac="${TACTICS[0].id}">
      <div class="num">${TACTICS.length}</div>
      <div class="ltxt"><b>${t('تسعة أنماط تكتيكية','Nine tactical patterns')}</b><span>${t('شوكة، تثبيت، التفاف، كشف، كش مزدوج، ومات الصف الأخير — كل واحد بلوح وألغاز.','Fork, pin, skewer, discovered attack, double check, back-rank and more — each with a board and puzzles.')}</span></div>
      <div class="tag">${t('جديد','New')}</div>
    </button>
    <div class="section-title" style="margin-top:8px"><h3>${t('تدريبات','Practice')}</h3></div>
    <div class="tiles">
      ${DRILL_CATEGORIES.map((c) => `<button class="tile" data-drill="${c.id}"><b>${c.id === 'mate' ? '♛' : c.id === 'fork' ? '♞' : c.id === 'pin' ? '♝' : c.id === 'win' ? '♜' : '★'}</b><span>${esc(T(c.name))}</span></button>`).join('')}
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
    <div class="section-title"><a href="#/learn">‹ ${t('كل الحصص','All lessons')}</a><span class="pill">${esc(T(lesson.tag))} · ${idx + 1}/${LESSONS.length}</span></div>
    <div class="lesson-head">
      <h2>${esc(T(lesson.title))}</h2>
      <div class="body">${pl(lesson.lines).map((line) => `<p>${esc(line)}</p>`).join('')}</div>
    </div>
    <div class="task" id="task">${esc(T(lesson.demo.task))}</div>
    <div class="boardwrap" id="demoHost"></div>
    <div class="btn-row"><button class="btn ghost small" id="demoReset">${t('رجّع الرقعة','Reset the board')}</button></div>
    ${lesson.puzzles.length ? `<div class="section-title"><h3>${t('دورك:','Your turn:')} ${esc(puzzleTitle(lesson.puzzles[0].goal))}</h3><span class="pill" id="puzCount">1 ${t('من','of')} ${lesson.puzzles.length}</span></div>
    <div class="task" id="puzTask">${esc(lesson.puzzles[0].hint ? t('فكر الأول. لو مش لاقي، فيه تلميح.','Think first. There\'s a hint if you get stuck.') : '')}</div>
    <div class="boardwrap" id="puzHost"></div>
    <div class="btn-row"><button class="btn alt small" id="puzHint">${t('تلميح','Hint')}</button><button class="btn alt small" id="puzAgain">${t('من الأول','From the start')}</button></div>` : ''}
    <div class="btn-row" style="margin-top:6px">
      ${nextLesson ? `<button class="btn" id="nextLesson">${t('الحصة اللي بعدها:','Next lesson:')} ${esc(T(nextLesson.title))}</button>` : `<button class="btn" id="backLearn">${t('خلصت، ارجع للحصص','Done, back to lessons')}</button>`}
    </div>
  </div>`;
  const demoHost = el('demoHost');
  demoHost.__board = mountBoard(demoHost, {
    fen: lesson.demo.fen,
    mode: lesson.demo.mode === 'name' ? 'name' : 'play',
    onSquare: (name) => { el('task').textContent = `${t('المربع ده اسمه','That square is')} ${name}`; },
    onMove: () => {},
  });
  if (lesson.demo.mode === 'name') el('task').textContent = T(lesson.demo.task);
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
    mate: t('كش مات في نقلة','Mate in one'),
    win: t('اكسب قطعة','Win a piece'),
    fork: t('اعمل شوكة','Make a fork'),
    pin: t('اعمل تثبيت','Make a pin'),
    skewer: t('اعمل التفاف','Make a skewer'),
    discovered: t('اعمل كشف','Make a discovered attack'),
    escape: t('اهرب من الكش','Get out of check'),
    castle: t('بيّت الملك','Castle'),
    promo: t('رقّي البيدق','Promote the pawn'),
    capture: t('خد القطعة','Take the piece'),
  }[goal] || t('حل اللغز','Solve the puzzle');
}

function setupPuzzle() {
  const lesson = L.lesson;
  const p = lesson.puzzles[L.puz];
  L.tries = 0;
  L.solved = false;
  const host = el('puzHost');
  if (!host) return;
  el('puzCount').textContent = `${L.puz + 1} ${t('من','of')} ${lesson.puzzles.length}`;
  el('puzTask').className = 'task';
  el('puzTask').textContent = t('دورك. جرب النقلة اللي انت شايفها.','Your turn. Try the move you have in mind.');
  host.__board = mountBoard(host, {
    fen: p.fen,
    mode: 'play',
    onMove: (m, san) => checkPuzzle(m, san, p),
  });
  el('puzHint').onclick = () => {
    el('puzTask').className = 'task';
    el('puzTask').textContent = T(p.hint);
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
    task.textContent = `${t('صح!','Correct!')} ${T(p.why)}`;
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
      setTimeout(() => { if (el('puzTask')) { el('puzTask').className = 'task ok'; el('puzTask').textContent = t('خلصت الحصة. الحصة اللي بعدها مستنياك.','Lesson done. The next one is waiting for you.'); } }, 1200);
    }
  } else {
    L.tries++;
    task.className = 'task bad';
    task.textContent = L.tries >= 2 ? `${t('مش دي.','Not that one.')} ${T(p.hint)}` : t('مش دي، جرّب تاني.','Not that one. Try again.');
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
    <div class="section-title"><a href="#/learn">‹ ${t('رجوع','Back')}</a><span class="pill" id="drillCount"></span></div>
    <div class="task" id="drillTask"></div>
    <div class="boardwrap" id="drillHost"></div>
    <div class="btn-row"><button class="btn alt small" id="drillHint">${t('تلميح','Hint')}</button><button class="btn alt small" id="drillSkip">${t('واحد تاني','Another one')}</button></div>
  </div>`;
  const show = () => {
    const p = order[at % order.length];
    tries = 0;
    el('drillCount').textContent = `${t('اتحل','Solved')} ${solvedCount} · ${T(p.title)}`;
    el('drillTask').className = 'task';
    el('drillTask').textContent = puzzleTitle(p.goal) + ' — ' + t('دورك.','Your turn.');
    const host = el('drillHost');
    host.__board = mountBoard(host, {
      fen: p.fen, mode: 'play',
      onMove: (m, san) => {
        const st = parseFEN(p.fen);
        const good = puzzleOk(st, m, p.goal);
        const taskEl = el('drillTask');
        if (good) {
          solvedCount++;
          taskEl.className = 'task ok';
          taskEl.textContent = `${t('صح!','Correct!')} ${T(p.why)}`;
          S.drills[cat] = (S.drills[cat] || 0) + 1;
          save();
          setTimeout(() => { at++; show(); }, 1400);
        } else {
          tries++;
          taskEl.className = 'task bad';
          taskEl.textContent = tries >= 2 ? `${t('مش دي.','Not that one.')} ${T(p.hint)}` : t('مش دي، جرّب تاني.','Not that one. Try again.');
          setTimeout(() => host.__board.reset(p.fen), 650);
        }
      },
    });
  };
  el('drillHint').onclick = () => { el('drillTask').className = 'task'; el('drillTask').textContent = T(order[at % order.length].hint); };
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
      <h4>${t('تقييمك','Your rating')}</h4>
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px">
        <div style="font-size:34px;font-weight:800">${S.rating}</div>
        <div style="color:#8b8884;font-size:12px">${S.games.length ? `${t('آخر','your last')} ${S.games.length} ${t('مباراة','games')}` : t('لسه مفيش مباريات','No games yet')}</div>
      </div>
      ${spark ? `<svg viewBox="0 0 300 80" style="width:100%;height:80px">
        <polyline points="${spark}" fill="none" stroke="#81b64c" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>` : `<div style="color:#8b8884;font-size:12px">${t('الخط هيظهر بعد أول مباراة.','The line shows up after your first game.')}</div>`}
    </div>
    <div class="stat-card">
      <h4>${t('الأخطاء في آخر','Mistakes in')} ${games.length || 0} ${t('مباراة','games')}</h4>
      <div class="bars">${games.length ? games.map((g) => `<div class="bar" style="height:${Math.max(4, ((g.blunders || 0) / maxB) * 100)}%"></div>`).join('') : '<div class="bar empty" style="height:8%"></div>'}</div>
      <div class="barlabels">${games.map((g, i) => `<span>${i + 1}</span>`).join('')}</div>
      <div style="color:#8b8884;font-size:12px;margin-top:8px">${t('كل عمود مباراة، وكل ما العمود يقصر يبقى أخطاءك بتقل.','Each bar is a game. Shorter bars mean fewer mistakes.')}${accuracy != null ? ` ${t('متوسط دقتك','Your average accuracy is')} ${accuracy}${t('٪.','%.')}` : ''}</div>
    </div>
    <div class="tiles">
      <div class="tile"><b>${lessonsDone()}</b><span>${t('حصة خلصتها','Lessons done')}</span></div>
      <div class="tile"><b>${puzzlesDone()}</b><span>${t('لغز حليته','Puzzles solved')}</span></div>
      <div class="tile"><b>${wins()}</b><span>${t('مباراة كسبتها','Games won')}</span></div>
    </div>
    <div class="stat-card">
      <h4>${t('مبارياتك على كل مستوى','Your games by opponent')}</h4>
      ${LEVELS.map((l) => {
        const gs = S.games.filter((g) => g.level === l.id);
        const w = gs.filter((g) => g.result === 'win').length;
        const d = gs.filter((g) => g.result === 'draw').length;
        const lo = gs.filter((g) => g.result === 'loss').length;
        return `<div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05)">
          <span>${l.name} · ${LEVEL_ELO[l.id]}</span><span style="color:#b3b0ab">${w} ${t('كسب','won')} · ${d} ${t('تعادل','Draw')} · ${lo} ${t('خسر','lost')}</span></div>`;
      }).join('')}
    </div>
  </div>`;
}

// ---------------- tactics library ----------------
function tacticsDone() {
  return TACTICS.filter((c) => (S.tactics[c.id] || {}).solved >= c.puzzles.length).length;
}

// ---------------- accounts ----------------
let pickedColor = AC.COLORS[0];

function avHTML(ac, size) {
  const c = ac ? ac.color : '#5a5a5a';
  const ch = ac ? esc(ac.name.trim().slice(0, 1).toUpperCase()) : '?';
  const sz = size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.44)}px` : '';
  return `<span class="av" style="background:${c};${sz}">${ch}</span>`;
}

function readSaveOf(id) {
  try { return JSON.parse(localStorage.getItem(AC.saveKey(id)) || '{}') || {}; } catch (e) { return {}; }
}

function acctStats(id) {
  const d = readSaveOf(id);
  const games = Array.isArray(d.games) ? d.games : [];
  const lessons = d.lessons || {};
  const tactics = d.tactics || {};
  return {
    rating: typeof d.rating === 'number' ? d.rating : START_RATING,
    games: games.length,
    wins: games.filter((g) => g.result === 'win').length,
    lessons: Object.keys(lessons).filter((k) => lessons[k] && lessons[k].done).length,
    puzzles: Object.keys(d.puzzles || {}).length,
    tactics: Object.keys(tactics).filter((k) => tactics[k] && (tactics[k].done || tactics[k].solved || (tactics[k].solvedCount || 0) > 0)).length,
  };
}

function enterAccount() {
  const a = AC.current();
  if (a && a.lang) setLang(a.lang);
  reloadSave();
  rerender();
}

function askPin(ac, cb) {
  const ov = el('overlay');
  ov.innerHTML = `<div class="sheet"><div class="card pin-card">
    <h3>${avHTML(ac, 34)} ${esc(ac.name)}</h3>
    <p>${t('اكتب الرمز السري بتاع الحساب.','Enter this account\'s PIN.')}</p>
    <input id="pinIn" class="pinin" inputmode="numeric" maxlength="4" autocomplete="off">
    <div class="btn-row"><button class="btn" id="pinOk">${t('دخول','Enter')}</button>
      <button class="btn alt" id="pinNo">${t('إلغاء','Cancel')}</button></div>
  </div></div>`;
  const submit = () => {
    const v = (el('pinIn').value || '').trim();
    if (AC.signIn(ac.id, v)) { ov.innerHTML = ''; cb(); }
    else { el('pinIn').value = ''; el('pinIn').placeholder = t('الرمز غلط','Wrong PIN'); }
  };
  el('pinOk').onclick = submit;
  el('pinIn').onkeydown = (e) => { if (e.key === 'Enter') submit(); };
  el('pinNo').onclick = () => { ov.innerHTML = ''; };
  setTimeout(() => { try { el('pinIn').focus(); } catch (e) {} }, 60);
}

// ---------------- first screen: make an account or sign in ----------------
function gateOff() {
  const q = new URLSearchParams(location.search);
  return q.has('dev') || q.has('noworker') || q.has('gateoff');
}

function renderGate() {
  const tabs = el('tabbar');
  if (tabs) tabs.innerHTML = '';
  const nav = el('topnav');
  if (nav) nav.innerHTML = '';
  const list = AC.accounts();
  el('screen').innerHTML = `<div class="screen gate">
    <div class="gate-top">
      <div class="gate-mark">${pieceSVG('n', 'w')}</div>
      <h2>${t('أهلاً بيك','Welcome')}</h2>
      <p>${t('اعمل حساب باسمك الأول، وتقييمك وماتشاتك ودروسك وكل حاجة هتتحفظ على الحساب ده. تقدر تعمل أكتر من حساب وتنقل بينهم في أي وقت.','Make your account first. Your rating, games, lessons and everything else are saved on it. You can keep more than one account and switch whenever you like.')}</p>
    </div>
    ${list.length ? `<div class="section-title"><h3>${t('ادخل على حساب موجود','Sign in to an account')}</h3></div>
      <div class="acct-list">${list.map((a) => `<button class="acct-row" data-in="${a.id}">
        ${avHTML(a)}
        <span class="aname"><b>${esc(a.name)}</b><span>${AC.ratingOf(a.id) == null ? START_RATING : AC.ratingOf(a.id)} · ${t('تقييم','rating')}</span></span>
        <span class="aarrow">${a.pin ? t('رمز','PIN') : '›'}</span>
      </button>`).join('')}</div>` : ''}
    <div class="section-title"><h3>${t('حساب جديد','New account')}</h3></div>
    <div class="card acct-form">
      <label class="fl"><span>${t('الاسم','Name')}</span><input id="gateName" maxlength="18" autocomplete="off" placeholder="${t('اكتب اسمك','Type your name')}"></label>
      <div class="fl"><span>${t('اللون','Colour')}</span><div class="swatches">${AC.COLORS.map((c) => `<button class="sw${c === pickedColor ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
      <label class="fl"><span>${t('رمز سري (اختياري)','PIN (optional)')}</span><input id="gatePin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></label>
      <button class="btn" id="gateCreate">${t('اعمل الحساب وابدأ','Create account and start')}</button>
      ${AC.hasLegacy() ? `<p class="muted small">${t('تقدمك الحالي هيتنقل على الحساب الجديد.','Your current progress moves into the new account.')}</p>` : ''}
    </div>
    <p class="note">${t('الحسابات بتتحفظ في المتصفح ده بس، لأن اللعبة شغالة من غير سيرفر. مفيش مزامنة بين الأجهزة، والرمز السري قفل على الجهاز ده مش حماية على النت.','Accounts are saved in this browser only. The game runs with no server, so nothing syncs between devices, and the PIN is a lock on this device rather than online security.')}</p>
  </div>`;

  el('screen').querySelectorAll('[data-in]').forEach((b) => b.onclick = () => {
    const a = AC.byId(b.dataset.in);
    if (!a) return;
    if (a.pin) askPin(a, enterAccount);
    else { AC.signIn(a.id); enterAccount(); }
  });
  el('screen').querySelectorAll('.sw').forEach((b) => b.onclick = () => {
    pickedColor = b.dataset.c;
    el('screen').querySelectorAll('.sw').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
  });
  el('gateCreate').onclick = () => {
    const name = (el('gateName').value || '').trim();
    const pin = (el('gatePin').value || '').trim();
    if (!name) { toast(t('اكتب اسم الأول','Write a name first')); el('gateName').focus(); return; }
    if (pin && !/^[0-9]{4}$/.test(pin)) { toast(t('الرمز ٤ أرقام','The PIN is four digits')); return; }
    AC.create({ name, color: pickedColor, pin: pin || null });
    enterAccount();
    toast(t('اتعمل الحساب','Account created'));
  };
}

function renderAccount() {
  tabbar('home');
  const ac = AC.current();
  const list = AC.accounts();
  const note = t('الحسابات بتتحفظ في المتصفح ده بس، لأن اللعبة شغالة من غير سيرفر. مفيش مزامنة بين الأجهزة، والرمز السري قفل على الجهاز ده مش حماية على النت.', 'Accounts are saved in this browser only. The game runs with no server, so nothing syncs between devices, and the PIN is a lock on this device rather than online security.');

  if (!ac) {
    el('screen').innerHTML = `<div class="screen">
      <h2>${t('حسابك','Your account')}</h2>
      <p class="note">${note}</p>
      ${list.length ? `<div class="section-title"><h3>${t('اختار حساب','Pick an account')}</h3></div>
      <div class="acct-list">${list.map((a) => `<button class="acct-row" data-in="${a.id}">
        ${avHTML(a)}
        <span class="aname"><b>${esc(a.name)}</b><span>${AC.ratingOf(a.id) == null ? START_RATING : AC.ratingOf(a.id)} · ${t('تقييم','rating')}</span></span>
        <span class="aarrow">${a.pin ? t('رمز','PIN') : '›'}</span>
      </button>`).join('')}</div>` : ''}
      <div class="section-title"><h3>${t('حساب جديد','New account')}</h3></div>
      <div class="card acct-form">
        <label class="fl"><span>${t('الاسم','Name')}</span><input id="acName" maxlength="18" autocomplete="off" placeholder="${t('اسمك','Your name')}"></label>
        <div class="fl"><span>${t('اللون','Colour')}</span><div class="swatches">${AC.COLORS.map((c) => `<button class="sw${c === pickedColor ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
        <label class="fl"><span>${t('رمز سري (اختياري)','PIN (optional)')}</span><input id="acPin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></label>
        <button class="btn" id="acCreate">${t('اعمل الحساب','Create account')}</button>
        ${AC.hasLegacy() ? `<p class="muted small">${t('تقدمك الحالي هيتنقل للحساب الجديد.','Your current progress moves into the new account.')}</p>` : ''}
      </div>
    </div>`;
    el('screen').querySelectorAll('[data-in]').forEach((b) => b.onclick = () => {
      const a = AC.byId(b.dataset.in);
      if (!a) return;
      if (a.pin) askPin(a, enterAccount);
      else { AC.signIn(a.id); enterAccount(); }
    });
    el('screen').querySelectorAll('.sw').forEach((b) => b.onclick = () => { pickedColor = b.dataset.c; renderAccount(); });
    el('acCreate').onclick = () => {
      const name = (el('acName').value || '').trim();
      const pin = (el('acPin').value || '').trim();
      if (!name) { toast(t('اكتب اسم الأول','Write a name first')); el('acName').focus(); return; }
      if (pin && !/^[0-9]{4}$/.test(pin)) { toast(t('الرمز ٤ أرقام','The PIN is four digits')); return; }
      AC.create({ name, color: pickedColor, pin: pin || null });
      enterAccount();
      toast(t('اتعمل الحساب','Account created'));
    };
    return;
  }

  const st = acctStats(ac.id);
  const others = list.filter((a) => a.id !== ac.id);
  el('screen').innerHTML = `<div class="screen">
    <div class="profile">
      ${avHTML(ac, 64)}
      <div class="pmeta"><h2>${esc(ac.name)}</h2><span>${st.rating} ${t('تقييم','rating')} · ${st.games} ${t('ماتش','games')}</span></div>
      <button class="btn ghost sm" id="acOut">${t('خروج','Sign out')}</button>
    </div>
    <div class="tiles">
      <div class="tile"><b>${st.wins}</b><span>${t('انتصارات','Wins')}</span></div>
      <div class="tile"><b>${st.lessons}/${LESSONS.length}</b><span>${t('حصص','Lessons')}</span></div>
      <div class="tile"><b>${st.puzzles}</b><span>${t('ألغاز','Puzzles')}</span></div>
      <div class="tile"><b>${st.tactics}</b><span>${t('أنماط','Patterns')}</span></div>
    </div>
    <div class="section-title"><h3>${t('إعدادات الحساب','Account settings')}</h3></div>
    <div class="card acct-form">
      <label class="fl"><span>${t('الاسم','Name')}</span><input id="acName2" maxlength="18" value="${esc(ac.name)}"></label>
      <div class="fl"><span>${t('اللون','Colour')}</span><div class="swatches">${AC.COLORS.map((c) => `<button class="sw${c === ac.color ? ' on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
      <button class="btn" id="acSave">${t('احفظ','Save')}</button>
    </div>
    ${others.length ? `<div class="section-title"><h3>${t('حسابات تانية','Other accounts')}</h3></div>
      <div class="acct-list">${others.map((a) => `<button class="acct-row" data-in="${a.id}">
        ${avHTML(a)}
        <span class="aname"><b>${esc(a.name)}</b><span>${AC.ratingOf(a.id) == null ? START_RATING : AC.ratingOf(a.id)} · ${t('تقييم','rating')}</span></span>
        <span class="aarrow">${a.pin ? t('رمز','PIN') : '›'}</span>
      </button>`).join('')}</div>` : ''}
    <div class="btn-row" style="margin-top:14px">
      <button class="btn alt" id="acNew">${t('حساب جديد','New account')}</button>
      <button class="btn danger" id="acDel">${t('امسح الحساب','Delete account')}</button>
    </div>
    <p class="note">${note}</p>
  </div>`;

  el('acOut').onclick = () => { AC.signOut(); reloadSave(); renderAccount(); ratingPill(); };
  el('acNew').onclick = () => { AC.signOut(); renderAccount(); ratingPill(); };
  el('acSave').onclick = () => {
    const name = (el('acName2').value || '').trim();
    if (name) AC.update(ac.id, { name });
    const cur = el('screen').querySelector('.sw.on');
    if (cur) AC.update(ac.id, { color: cur.dataset.c });
    renderAccount();
    ratingPill();
    toast(t('اتحفظ','Saved'));
  };
  el('screen').querySelectorAll('.sw').forEach((b) => b.onclick = () => {
    el('screen').querySelectorAll('.sw').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
  });
  el('screen').querySelectorAll('[data-in]').forEach((b) => b.onclick = () => {
    const a = AC.byId(b.dataset.in);
    if (!a) return;
    if (a.pin) askPin(a, enterAccount);
    else { AC.signIn(a.id); enterAccount(); }
  });
  el('acDel').onclick = () => {
    if (!window.confirm(t('هتمسح الحساب وكل تقدمه من الجهاز. متأكد؟', 'This deletes the account and all its progress from this device. Sure?'))) return;
    AC.remove(ac.id);
    reloadSave();
    renderAccount();
    ratingPill();
  };
}

// ---------------- watch mode: the assistant plays his side ----------------
async function watchTurn() {
  if (!G || !G.watch || G.over) return;
  const st = parseFEN(G.fen);
  if (G.thinking) { setTimeout(watchTurn, 500); return; }
  if (st.turn !== 'w') { setTimeout(watchTurn, 450); return; }
  setStatus(t('المنسّق بيلعب بدالك…','The assistant is playing your side…'));
  // his side is played at full Instinct strength: the same level as the 2200 opponent
  const r = await ask('ai', { fen: G.fen, level: 7, style: 'assistant' });
  if (!G || !G.watch || G.over) return;
  const st2 = parseFEN(G.fen);
  const mv = legalMoves(st2).find((x) => r.move && x.from === r.move.from && x.to === r.move.to && (x.promo || '') === (r.move.promo || ''));
  if (!mv) { G.watch = false; renderGame(); return; }
  const san = moveToSAN(st2, mv);
  await playerMove(mv);
  if (G && !G.over) toast(t('المنسّق لعب ', 'The assistant played ') + san, 1400);
  if (G && G.watch && !G.over) setTimeout(watchTurn, 550);
  else if (G && G.watch && G.over) G.watch = false;
}

function toggleWatch() {
  if (!G || G.over) return;
  G.watch = !G.watch;
  if (G.watch) {
    toast(t('المنسّق بيلعب بدالك. دوس «وقّف» في أي وقت ترجع تلعب.','The assistant plays your side now. Tap Stop any time to take back control.'), 3200);
    watchTurn();
  } else {
    setStatus(t('دورك','Your move'));
  }
  renderGame();
}

// ---------------- online: two humans over WebRTC ----------------
const ONLINE_BOT = {
  id: 'online',
  name: { ar: 'لاعب أونلاين', en: 'Online player' },
  style: 'solid',
  blurb: { ar: 'حد تاني بيلعب معاك من جهاز تاني.', en: 'Another person playing from another device.' },
  say: { start: { ar: '', en: '' }, win: { ar: '', en: '' }, lose: { ar: '', en: '' } },
};

function botOf(g) {
  return g && g.bot === 'online' ? ONLINE_BOT : botById(g && g.bot);
}

function renderOnline() {
  tabbar('play');
  const hash = location.hash || '';
  const qs = hash.includes('?') ? hash.split('?')[1] : '';
  const pre = new URLSearchParams(qs).get('code') || '';
  el('screen').innerHTML = `<div class="screen">
    <h2>${t('لعب أونلاين','Play online')}</h2>
    <p class="note">${t('اتنين بيلعبوا من جهازين. الاتصال مباشر بين المتصفحين، ومحتاج الاتنين يكونوا فاتحين الصفحة في نفس الوقت. مفيش مدرب ولا تلميحات ولا ألوان حكم في الأونلاين — لعب عادل للطرفين.','Two people on two devices. The connection is direct between the browsers and both have to keep the page open. No coach, no hints, no verdict colours online: fair play for both sides.')}</p>
    <div class="section-title"><h3>${t('افتح غرفة','Open a room')}</h3></div>
    <div class="card acct-form">
      <button class="btn" id="olHost">${t('افتح غرفة وهات كود','Open a room and get a code')}</button>
      <p class="muted small" id="olStatus"></p>
    </div>
    <div class="section-title"><h3>${t('ادخل بكود','Join with a code')}</h3></div>
    <div class="card acct-form">
      <label class="fl"><span>${t('الكود','Code')}</span><input id="olCode" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="ABC12" value="${esc(pre)}"></label>
      <button class="btn alt" id="olJoin">${t('ادخل الغرفة','Join the room')}</button>
    </div>
  </div>`;
  const status = (msg) => { const n = el('olStatus'); if (n) n.textContent = msg; };
  el('olHost').onclick = async () => {
    status(t('بفتح الغرفة…','Opening the room…'));
    try {
      const code = await ON.host();
      const link = ON.roomLink(code);
      status('');
      el('screen').innerHTML = `<div class="screen">
        <h2>${t('غرفتك جاهزة','Your room is ready')}</h2>
        <p class="note">${t('ابعت الكود ده لصاحبك، وأول ما يدخل اللعبة تبدأ لوحدها.','Send this code to the other player. The game starts by itself the moment they join.')}</p>
        <div class="roomcode">${code}</div>
        <div class="btn-row"><button class="btn alt" id="olCopy">${t('انسخ اللينك','Copy the link')}</button>
          <button class="btn ghost" id="olCancel">${t('إلغاء','Cancel')}</button></div>
        <p class="note" id="olWait">${t('مستني حد يدخل…','Waiting for someone to join…')}</p>
      </div>`;
      el('olCopy').onclick = () => {
        try { navigator.clipboard.writeText(link); toast(t('اتنسخ','Copied')); } catch (e) { toast(link, 4000); }
      };
      el('olCancel').onclick = () => { ON.close(); renderOnline(); };
      ON.on('ready', () => startOnline('host'));
    } catch (e) {
      status(t('مش قادر أفتح غرفة دلوقتي. اتأكد من النت وجرّب تاني.','Could not open a room right now. Check the connection and try again.'));
    }
  };
  el('olJoin').onclick = async () => {
    const code = (el('olCode').value || '').trim();
    if (!code) { toast(t('اكتب الكود','Type the code')); return; }
    status(t('بدور على الغرفة…','Looking for the room…'));
    try {
      await ON.join(code);
      startOnline('guest');
    } catch (e) {
      status(t('مش لاقي الغرفة دي. اتأكد من الكود إن صاحبك لسه فاتح الصفحة.','Could not find that room. Check the code, and that the other player still has the page open.'));
    }
  };
}

function startOnline(role) {
  G = {
    bot: 'online', level: 6, fen: START_FEN, keys: [], sans: [], last: null, over: false,
    blunders: 0, mistakes: 0, moves: 0, history: [], botHistory: [], coach: null, thinking: false, clock: null,
    online: { role, name: '' },
  };
  ON.on('move', applyRemoteMove);
  ON.on('end', (reason) => {
    if (G && !G.over) endGame({ over: true, reason: reason || 'resign', winner: G.online.role === 'host' ? 'w' : 'b' });
  });
  ON.on('closed', () => {
    if (G && !G.over) {
      G.over = true;
      toast(t('الاتصال اتقطع. اللعبة وقفت.','The connection dropped. The game stopped.'), 4000);
      renderGame();
    }
  });
  saveGame();
  go('game');
}

function applyRemoteMove(san) {
  if (!G || !G.online || G.over) return;
  const st = parseFEN(G.fen);
  const mv = findMove(st, san);
  if (!mv) return;
  G.keys.push(positionKey(st));
  G.last = [mv.from, mv.to];
  G.sans.push(san);
  G.fen = toFEN(makeMove(st, mv));
  const bd = boardEl();
  if (bd) bd.setFen(G.fen, G.last, mv);
  renderMoveList();
  saveGame();
  sfx(moveSound(san));
  const st2 = gameStatus(parseFEN(G.fen), G.keys);
  if (st2.over) { endGame(st2); return; }
  setStatus(inCheck(parseFEN(G.fen)) ? t('كش! دورك','Check! Your move') : t('دورك','Your move'));
}

// ---------------- replays ----------------
const RESULT_TXT = {
  win: { ar: 'كسبت', en: 'Won', cls: 'rwin' },
  loss: { ar: 'خسرت', en: 'Lost', cls: 'rloss' },
  draw: { ar: 'تعادل', en: 'Draw', cls: 'rdraw' },
};

function replayList() {
  return S.games.map((g, i) => ({ g, i })).filter((x) => x.g && Array.isArray(x.g.sans) && x.g.sans.length).reverse();
}

function whenTxt(at) {
  try {
    const d = new Date(at || Date.now());
    return d.toLocaleDateString(isAr() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }) + ' · ' +
      d.toLocaleTimeString(isAr() ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function renderReplays() {
  tabbar('home');
  const rows = replayList();
  el('screen').innerHTML = `<div class="screen">
    <h2>${t('ماتشاتك','Your games')}</h2>
    <p class="note">${t('كل ماتش بيتحفظ بنقلاته، وتقدر تفتحه وتتنقل نقلة نقلة، وتشوف حكم المدرب على كل نقلة على الرقعة نفسها.','Every game is kept with its moves. Open one and step through it: the coach verdict shows on the board for each move.')}</p>
    ${rows.length ? `<div class="replay-list">${rows.map(({ g, i }) => {
      const bot = botOf(g);
      const rt = RESULT_TXT[g.result] || RESULT_TXT.draw;
      return `<button class="replay-row" data-replay="${i}">
        <div class="avatar opp" style="width:34px;height:34px">${avatarSVG(bot)}</div>
        <span class="rline"><b>${esc(T(bot.name))}</b><span>${whenTxt(g.at)} · ${g.sans.length} ${t('نقلة','moves')}${g.acc ? ` · ${g.acc}% ${t('دقة','accuracy')}` : ''}</span></span>
        <span class="rtag ${rt.cls}">${esc(T(rt))}</span>
      </button>`;
    }).join('')}</div>` : `<div class="card"><p class="muted">${t('لسه مفيش ماتشات محفوظة. العب ماتش وارجع هنا.','No saved games yet. Play one and come back.')}</p></div>`}
  </div>`;
  el('screen').querySelectorAll('[data-replay]').forEach((b) => b.onclick = () => go('replay/' + b.dataset.replay));
}

function renderReplay(i) {
  const g = S.games[Number(i)];
  if (!g || !Array.isArray(g.sans) || !g.sans.length) { go('replays'); return; }
  tabbar('home');
  const bot = botOf(g);
  const steps = [{ fen: START_FEN, san: null, from: null, to: null, h: null }];
  const byPly = {};
  (g.hist || []).forEach((h) => { byPly[h.ply] = h; });
  let st = parseFEN(START_FEN);
  for (let k = 0; k < g.sans.length; k++) {
    const m = findMove(st, g.sans[k]);
    if (!m) break;
    const san = moveToSAN(st, m);
    st = makeMove(st, m);
    steps.push({ fen: toFEN(st), san, from: m.from, to: m.to, h: byPly[k + 1] || null });
  }
  let at = steps.length - 1;
  const rt = RESULT_TXT[g.result] || RESULT_TXT.draw;

  el('screen').innerHTML = `<div class="screen game">
    <div class="game-main">
      <div class="playerbar">
        <div class="avatar opp">${avatarSVG(bot)}</div>
        <div class="pinfo"><b>${esc(T(bot.name))}</b><span>${T(STYLE[bot.style]) || ''} · ${g.sans.length} ${t('نقلة','moves')}${g.tc ? ` · ${g.tc} ${t('دقيقة','min')}` : ''}</span></div>
        <span class="rtag ${rt.cls}">${esc(T(rt))}</span>
      </div>
      <div class="boardwrap" id="boardHost"></div>
      <div class="playerbar">
        <div class="avatar me">${t('أ','A')}</div>
        <div class="pinfo"><b>${t('أنت','You')}</b><span id="repStep">—</span></div>
      </div>
      <div class="repctl">
        <button class="btn alt small" id="repFirst">⏮</button>
        <button class="btn alt small" id="repPrev">◀</button>
        <input id="repRange" type="range" min="0" max="${steps.length - 1}" value="${at}">
        <button class="btn alt small" id="repNext">▶</button>
        <button class="btn alt small" id="repLast">⏭</button>
      </div>
    </div>
    <div class="game-side">
      <div class="coach live" id="repCard"></div>
      <div class="moves" id="moves"></div>
      <button class="btn ghost small" id="repBack">${t('كل الماتشات','All games')}</button>
    </div>
  </div>`;

  const host = el('boardHost');
  const bd = mountBoard(host, { fen: steps[0].fen, mode: 'view', showCheck: true, onMove: () => {} });
  host.__board = bd;

  const show = (k) => {
    at = clamp(k, 0, steps.length - 1);
    const s = steps[at];
    bd.setFen(s.fen, s.from != null ? [s.from, s.to] : null);
    const L = s.h && LABELS[s.h.label];
    if (L && s.from != null) bd.setVerdict(s.h.label, s.from, s.to, L.color, L.icon);
    else bd.setVerdict(null);
    el('repStep').textContent = at ? `${t('نقلة','Move')} ${at}/${steps.length - 1}` : t('البداية','Start');
    el('repRange').value = String(at);
    const card = el('repCard');
    if (!at) card.innerHTML = `<div class="badge" style="background:#5b8baf">i</div><div class="ctext">${t('دي بداية الماتش. دوس ▶ عشان تتنقل نقلة نقلة.','This is the start. Tap ▶ to step through the game.')}</div>`;
    else if (s.h) {
      card.innerHTML = `<div class="badge" style="background:${L.color}">${L.icon}</div>
        <div class="ctext">${esc(s.san)} · ${esc(T(L))}<small>${esc(T(s.h.text))}${s.h.bestSan && s.h.label !== 'best' ? ` · ${t('الأحسن كان','best was')} ${esc(s.h.bestSan)}` : ''}</small></div>`;
    } else {
      card.innerHTML = `<div class="badge" style="background:#5b8baf">·</div><div class="ctext">${esc(s.san)}<small>${t('النقلة دي من الخصم.','That move was the opponent\'s.')}</small></div>`;
    }
    renderReplayMoves(steps, at);
  };

  function renderReplayMoves(list, cur) {
    const box = el('moves');
    if (!box) return;
    let html = '';
    for (let k = 1; k < list.length; k++) {
      const s = list[k];
      const L = s.h && LABELS[s.h.label];
      if (k % 2 === 1) html += `<span class="mvnum">${(k + 1) / 2}.</span>`;
      html += `<button class="mv${k === cur ? ' on' : ''}${L ? ' vd-' + s.h.label : ''}" data-at="${k}">${esc(s.san)}</button>`;
    }
    box.innerHTML = html;
    box.querySelectorAll('[data-at]').forEach((b) => b.onclick = () => show(Number(b.dataset.at)));
  }

  el('repFirst').onclick = () => show(0);
  el('repPrev').onclick = () => show(at - 1);
  el('repNext').onclick = () => show(at + 1);
  el('repLast').onclick = () => show(steps.length - 1);
  el('repRange').oninput = (e) => show(Number(e.target.value));
  el('repBack').onclick = () => go('replays');
  show(at);
}

function renderTactics() {
  tabbar('learn');
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><h3>${t('مكتبة التكتيكات','Tactics library')}</h3><span class="pill">${tacticsDone()} / ${TACTICS.length}</span></div>
    <p class="lead">${t('كل نمط لوحده، مش لازم تمشي بالترتيب. افتح أي واحد واتمرن عليه.','One pattern at a time, in any order you like. Open any card and drill it.')}</p>
    <div class="tac-grid">${TACTICS.map((c) => {
      const done = (S.tactics[c.id] || {}).solved || 0;
      return `<button class="tac-card" data-tac="${c.id}">
        <div class="ticon">${c.icon}</div>
        <div class="tmeta">
          <b>${esc(T(c.name))}</b>
          <p>${esc(T(c.idea))}</p>
        </div>
        <div class="tgo">${done}/${c.puzzles.length}</div>
      </button>`;
    }).join('')}</div>
  </div>`;
  wire();
}

let TK = null;

function renderTactic(id) {
  tabbar('learn');
  const card = TACTICS.find((c) => c.id === id);
  if (!card) { go('tactics'); return; }
  TK = { card, i: 0, tries: 0 };
  const done = (S.tactics[card.id] || {}).solved || 0;
  el('screen').innerHTML = `<div class="screen">
    <div class="section-title"><a href="#/tactics">‹ ${t('المكتبة','Library')}</a><span class="pill">${done}/${card.puzzles.length}</span></div>
    <div class="tac-head">
      <div class="ticon big">${card.icon}</div>
      <h2>${esc(T(card.name))}</h2>
    </div>
    <div class="lesson-head"><div class="body"><p>${esc(T(card.idea))}</p></div></div>
    <div class="task" id="tacTask">${esc(T(card.demo.task))}</div>
    <div class="boardwrap" id="tacDemo"></div>
    <div class="btn-row"><button class="btn ghost small" id="tacReset">${t('رجّع الرقعة','Reset the board')}</button></div>
    <div class="section-title"><h3>${t('دورك:','Your turn:')} ${esc(puzzleTitle(card.puzzles[0].goal))}</h3><span class="pill" id="tacCount">1 ${t('من','of')} ${card.puzzles.length}</span></div>
    <div class="task" id="tacPuz"></div>
    <div class="boardwrap" id="tacHost"></div>
    <div class="btn-row"><button class="btn alt small" id="tacHint">${t('تلميح','Hint')}</button><button class="btn alt small" id="tacAgain">${t('من الأول','From the start')}</button></div>
  </div>`;
  const demo = el('tacDemo');
  demo.__board = mountBoard(demo, { fen: card.demo.fen, mode: 'moves', onMove: () => {} });
  el('tacReset').onclick = () => demo.__board.reset();
  el('tacHint').onclick = () => { const pz = card.puzzles[TK.i]; el('tacPuz').className = 'task'; el('tacPuz').textContent = T(pz.hint); };
  el('tacAgain').onclick = () => setupTacticPuzzle();
  setupTacticPuzzle();
  wire();
}

function setupTacticPuzzle() {
  const card = TK.card;
  const pz = card.puzzles[TK.i];
  TK.tries = 0;
  const host = el('tacHost');
  if (!host) return;
  el('tacCount').textContent = `${TK.i + 1} ${t('من','of')} ${card.puzzles.length}`;
  const task = el('tacPuz');
  task.className = 'task';
  task.textContent = t('دورك. جرب النقلة اللي انت شايفها.','Your turn. Try the move you have in mind.');
  host.__board = mountBoard(host, {
    fen: pz.fen,
    mode: 'play',
    onMove: (m) => {
      const st = parseFEN(pz.fen);
      if (puzzleOk(st, m, pz.goal)) {
        task.className = 'task ok';
        task.textContent = `${t('صح!','Correct!')} ${T(pz.why)}`;
        const rec = S.tactics[card.id] || { solved: 0 };
        if (TK.i >= rec.solved) rec.solved = TK.i + 1;
        S.tactics[card.id] = rec;
        save();
        if (TK.i < card.puzzles.length - 1) setTimeout(() => { TK.i++; setupTacticPuzzle(); }, 1600);
        else setTimeout(() => { task.textContent = t('خلصت النمط ده. جرّب واحد تاني من المكتبة.','Pattern done. Try another one from the library.'); }, 1400);
      } else {
        TK.tries++;
        task.className = 'task bad';
        task.textContent = TK.tries >= 2 ? `${t('مش دي.','Not that one.')} ${T(pz.hint)}` : t('مش دي، جرّب تاني.','Not that one. Try again.');
        setTimeout(() => { if (el('tacHost')) el('tacHost').__board.reset(pz.fen); }, 700);
      }
    },
  });
}

// ---------------- boot ----------------
window.__errs = [];
window.addEventListener('error', (e) => window.__errs.push(String((e && e.message) || e)));
window.addEventListener('unhandledrejection', (e) => window.__errs.push('promise: ' + String((e && e.reason && e.reason.message) || (e && e.reason))));
initWorker();

// ---------------- build stamp + self-update ----------------
const BUILD = 'v15';
const BUILD_KEY = 'chess.build.seen';

function stampBuild() {
  let n = document.getElementById('buildStamp');
  if (!n) {
    n = document.createElement('div');
    n.id = 'buildStamp';
    n.className = 'buildstamp';
    document.body.appendChild(n);
  }
  n.textContent = 'build ' + BUILD;
}

async function checkForNewBuild() {
  try {
    const res = await fetch('./build.json?ts=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const j = await res.json();
    if (!j || !j.build || j.build === BUILD) return;
    const seen = sessionStorage.getItem(BUILD_KEY);
    if (seen === j.build) return;
    sessionStorage.setItem(BUILD_KEY, j.build);
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    } catch (e) { /* no worker */ }
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (e) { /* no cache */ }
    location.replace(location.pathname + '?fresh=' + encodeURIComponent(j.build));
  } catch (e) { /* offline: stay on this build */ }
}

if ('serviceWorker' in navigator) {
  let hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      reg.update().catch(() => {});
      setInterval(() => reg.update().catch(() => {}), 15 * 60 * 1000);
    }).catch(() => {});
    checkForNewBuild();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForNewBuild();
  });
}
stampBuild();

function boot() {
  try { boot2(); } catch (e) { document.title = 'ERR ' + (e && e.message); }
}
function boot2() {
  const q = new URLSearchParams(location.search);
  if (q.get('lang')) setLang(q.get('lang'));
  document.title = t('شطرنج', 'Chess');
  const h1 = document.querySelector('.brand h1');
  if (h1) h1.textContent = t('شطرنج', 'Chess');
  const sub = el('brandSub');
  if (sub) sub.textContent = t('اتعلم والعب على مستواك', 'Learn and play at your level');
  el('brandMark').innerHTML = pieceSVG('n', 'w');
  ratingPill();
  if (!AC.current() && !gateOff()) { renderGate(); return; }
  const route = (location.hash || '#/home').replace('#/', '');
  if (route.startsWith('lesson/')) { renderLesson(route.split('/')[1]); return; }
  if (route.startsWith('drill/')) { renderDrill(route.split('/')[1]); return; }
  if (route.startsWith('tactic/')) { renderTactic(route.split('/')[1]); return; }
  if (route.startsWith('replay/')) { renderReplay(route.split('/')[1]); return; }
  if (route === 'replays') { renderReplays(); return; }
  if (route.startsWith('online')) { renderOnline(); return; }
  if (route === 'game') { if (!G && !restoreGame()) { go('play'); return; } render('game'); return; }
  render(route || 'home');
}

window.addEventListener('hashchange', () => {
  if (!AC.current() && !gateOff()) { renderGate(); return; }
  const route = (location.hash || '#/home').replace('#/', '');
  if (route.startsWith('lesson/')) { renderLesson(route.split('/')[1]); return; }
  if (route.startsWith('drill/')) { renderDrill(route.split('/')[1]); return; }
  if (route.startsWith('tactic/')) { renderTactic(route.split('/')[1]); return; }
  if (route.startsWith('replay/')) { renderReplay(route.split('/')[1]); return; }
  if (route === 'replays') { renderReplays(); return; }
  if (route.startsWith('online')) { renderOnline(); return; }
  if (route === 'game') { if (!G && !restoreGame()) { go('play'); return; } renderGame(); return; }
  render(route || 'home');
});

function devAuto() {
  const q = new URLSearchParams(location.search);
  if (!q.has('dev')) return false;
  if (q.has('side')) { S.side = q.get('side'); }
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
  if (q.has('fakeend')) {
    setTimeout(() => {
      G.history = [
        { ply: 2, san: 'Qxf7+', label: 'blunder', text: { ar: '\u063a\u0644\u0637\u0629 \u0643\u0628\u064a\u0631\u0629', en: 'A blunder' }, bestSan: 'Bc4', isBest: false, lossCp: 420, side: 'me' },
        { ply: 4, san: 'Nf3', label: 'best', text: { ar: '\u0623\u062d\u0633\u0646 \u0646\u0642\u0644\u0629', en: 'Best move' }, bestSan: 'Nf3', isBest: true, lossCp: 0, side: 'me' },
        { ply: 6, san: 'd4', label: 'good', text: { ar: '\u0643\u0648\u064a\u0633\u0629', en: 'Good' }, bestSan: 'd4', isBest: true, lossCp: 18, side: 'me' },
        { ply: 8, san: 'Bg5', label: 'mistake', text: { ar: '\u063a\u0644\u0637\u0629', en: 'Mistake' }, bestSan: 'Be2', isBest: false, lossCp: 190, side: 'me' },
      ];
      G.botHistory = [
        { ply: 1, san: 'e5', label: 'good', text: { ar: '\u0643\u0648\u064a\u0633\u0629', en: 'Good' }, lossCp: 20, side: 'bot' },
        { ply: 3, san: 'Nc6', label: 'inaccuracy', text: { ar: '\u0645\u0634 \u062f\u0642\u064a\u0642\u0629', en: 'Inaccuracy' }, lossCp: 90, side: 'bot' },
        { ply: 5, san: 'Nf6', label: 'best', text: { ar: '\u0623\u0641\u0636\u0644 \u0646\u0642\u0644\u0629', en: 'Best move' }, lossCp: 0, side: 'bot' },
      ];
      endGame({ over: true, reason: 'checkmate', winner: 'w' });
    }, 700);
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

// ---------------- dev hooks: accounts (headless checks only) ----------------
function acctTest() {
  const out = [];
  try {
    localStorage.clear();
    localStorage.setItem('chess.save.v1', JSON.stringify({ rating: 777, games: [{ result: 'win' }], elo: [], lessons: {}, puzzles: {}, drills: {}, tactics: {}, game: null }));
    const a = AC.create({ name: 'Ahmed', color: AC.COLORS[0], pin: '1234' });
    out.push('createdA:' + !!a.id);
    out.push('migrated:' + AC.ratingOf(a.id));
    out.push('legacyGone:' + !localStorage.getItem('chess.save.v1'));
    const b = AC.create({ name: 'Ziad', color: AC.COLORS[1], pin: null });
    out.push('twoAccounts:' + AC.accounts().length);
    out.push('currentIsB:' + (AC.currentId() === b.id));
    out.push('pinWrong:' + AC.signIn(a.id, '0000'));
    out.push('pinRight:' + AC.signIn(a.id, '1234'));
    out.push('backOnA:' + (AC.currentId() === a.id));
    out.push('isolated:' + AC.ratingOf(a.id) + '/' + AC.ratingOf(b.id));
    AC.update(a.id, { name: 'Ahmed M' });
    out.push('renamed:' + AC.current().name);
    AC.signOut();
    out.push('signedOut:' + (AC.current() === null));
    out.push('stillListed:' + AC.accounts().length);
  } catch (e) { out.push('ERR ' + (e && e.message)); }
  const d = document.createElement('pre');
  d.id = 'actest';
  d.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#000;color:#0f0;font:10px monospace;padding:2px;white-space:pre-wrap';
  d.textContent = 'ACT:' + out.join(' | ');
  document.body.appendChild(d);
  document.title = 'ACT done';
}

{
  const qd = new URLSearchParams(location.search);
  if (qd.has('actest')) setTimeout(acctTest, 400);
  if (qd.has('acscreen')) setTimeout(() => {
    try { localStorage.clear(); } catch (e) {}
    localStorage.setItem('chess.save.v1', JSON.stringify({ rating: 512, games: [{ result: 'win' }, { result: 'loss' }], elo: [], lessons: { l1: { done: true } }, puzzles: { p1: 1, p2: 1 }, drills: {}, tactics: {}, game: null }));
    AC.create({ name: 'Ahmed', color: AC.COLORS[0], pin: '1234' });
    AC.create({ name: 'Ziad', color: AC.COLORS[3], pin: null });
    AC.signIn(AC.accounts()[0].id, '1234');
    reloadSave(); renderAccount(); ratingPill();
  }, 400);
  if (qd.has('acnew')) setTimeout(() => {
    try { localStorage.clear(); } catch (e) {}
    go('account'); renderAccount(); ratingPill();
  }, 400);
}

// ---------------- dev hooks: replays + watch (headless checks only) ----------------
function seedReplay() {
  try { localStorage.clear(); } catch (e) {}
  reloadSave();
  S.games.push({
    bot: 'instinct', level: 6, result: 'win', delta: 12, rating: 512, blunders: 1, mistakes: 1,
    plies: 8, at: Date.now(), reason: 'checkmate', acc: 68, bacc: 74,
    sans: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Qxf7', 'Kxf7'],
    hist: [
      { ply: 1, san: 'e4', label: 'best', text: { ar: 'أفضل نقلة', en: 'Best move' }, bestSan: 'e4', lossCp: 0 },
      { ply: 3, san: 'Nf3', label: 'good', text: { ar: 'كويسة', en: 'Good' }, bestSan: 'Nf3', lossCp: 15 },
      { ply: 5, san: 'Bc4', label: 'inaccuracy', text: { ar: 'مش دقيقة', en: 'Inaccuracy' }, bestSan: 'd4', lossCp: 80 },
      { ply: 7, san: 'Qxf7', label: 'blunder', text: { ar: 'غلطة كبيرة', en: 'A blunder' }, bestSan: 'd3', lossCp: 430 },
    ],
  });
  save();
}

{
  const qw = new URLSearchParams(location.search);
  if (qw.has('reptest')) setTimeout(() => {
    seedReplay();
    go('replays');
    const n = document.querySelectorAll('[data-replay]').length;
    document.title = 'REP list:' + n;
  }, 400);
  if (qw.has('replayopen')) setTimeout(() => {
    seedReplay();
    go('replay/0');
    setTimeout(() => {
      const mv = document.querySelectorAll('.moves .mv').length;
      document.title = 'REP open moves:' + mv + ' step:' + (document.getElementById('repStep') || {}).textContent;
    }, 300);
  }, 400);
  if (qw.has('plies')) setTimeout(() => {
    document.title = 'PLIES ' + (G ? G.sans.length : -1) + ' side:' + (G ? G.side : '?') + ' turn:' + (G ? parseFEN(G.fen).turn : '?');
  }, Number(qw.get('pms') || 8000));
  if (qw.has('clocktest')) setTimeout(() => {
    try { localStorage.clear(); } catch (e) {}
    reloadSave();
    newGame(qw.get('bot') || 'salma');
    G.clock = { tc: 1, me: 2000, bot: 2000, at: Date.now() };
    renderGame();
    setTimeout(() => {
      document.title = 'CLOCK ' + (G ? (G.over ? 'over:' + ((G.status && G.status.reason) || '') : 'running:' + fmtClock(G.clock.me) + '/' + fmtClock(G.clock.bot)) : 'none');
    }, Number(qw.get('cms') || 6000));
  }, 500);
  if (qw.has('watch')) setTimeout(() => {
    try { localStorage.clear(); } catch (e) {}
    reloadSave();
    newGame(qw.get('bot') || 'instinct');
    if (qw.has('wclock')) { G.clock = { tc: 1, me: Number(qw.get('wclock')) || 20000, bot: Number(qw.get('wclock')) || 20000, at: Date.now() }; renderGame(); }
    setTimeout(() => { if (G) { G.watch = true; watchTurn(); } }, 800);
    setTimeout(() => {
      if (G) G.watch = false;
      const d = document.createElement('pre');
      d.id = 'watchout';
      d.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;background:#000;color:#0f0;font:10px monospace;padding:2px';
      d.textContent = 'WATCH:' + JSON.stringify({ plies: G ? G.sans.length : -1, over: G ? G.over : null, watch: G ? !!G.watch : null, games: S.games.length, last: S.games.length ? S.games[S.games.length - 1].result : null, sans: G ? G.sans.slice(0, 8).join(' ') : '' });
      document.body.appendChild(d);
      document.title = 'WATCH ' + (G ? G.sans.length : -1);
    }, Number(qw.get('wms') || 14000));
  }, 500);
}

// dev hook: walk the first screen for real (headless check only)
if (new URLSearchParams(location.search).has('gatetest')) setTimeout(() => {
  const nameEl = el('gateName');
  if (!nameEl) { document.title = 'GATE missing:' + (document.querySelector('.screen') ? 'screen' : 'none'); return; }
  nameEl.value = 'Ahmed';
  el('gateCreate').click();
  setTimeout(() => {
    document.title = 'GATE after:' + (AC.current() ? AC.current().name : 'none') + '|' + (document.querySelector('.gate') ? 'gate' : 'home') + '|out:' + (el('outBtn') ? !el('outBtn').hidden : 'no');
  }, 400);
}, 700);
