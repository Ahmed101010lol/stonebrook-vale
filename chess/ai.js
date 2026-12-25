// Computer opponent: negamax with alpha-beta, quiescence and simple evaluation.
import { legalMoves, makeMove, inCheck, kingSquare, isAttacked, colorOf } from './engine.js';

const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
export const MATE = 100000;

// Piece-square tables from white's point of view, index 0 = a8.
const PST = {
  P: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  N: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  B: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  R: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  Q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  K: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};
const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

const mirror = (sq) => (7 - (sq >> 3)) * 8 + (sq & 7);

export function evaluate(st) {
  const b = st.board;
  let score = 0, material = 0;
  const cnt = { w: 0, b: 0 };
  const heavy = { w: false, b: false };
  const kingSq = { w: -1, b: -1 };
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p) continue;
    const t = p.toUpperCase();
    const white = p === t;
    const side = white ? 'w' : 'b';
    const v = VAL[t];
    material += v;
    cnt[side]++;
    if (t === 'Q' || t === 'R') heavy[side] = true;
    if (t === 'K') kingSq[side] = i;
    const idx = white ? i : mirror(i);
    let pst = PST[t][idx];
    if (t === 'K' && material < 2400) pst = KING_END[idx];
    score += white ? v + pst : -(v + pst);
  }
  // lone king: drive it to the edge and bring our king in, so a won endgame is converted
  const cheb = (a, b2) => Math.max(Math.abs((a >> 3) - (b2 >> 3)), Math.abs((a & 7) - (b2 & 7)));
  for (const strong of ['w', 'b']) {
    const weak = strong === 'w' ? 'b' : 'w';
    if (cnt[strong] === 2 && cnt[weak] === 1 && heavy[strong]) {
      const wk = kingSq[weak], sk = kingSq[strong];
      const edge = Math.max(Math.abs((wk >> 3) - 3.5), Math.abs((wk & 7) - 3.5));
      const bonus = Math.round(edge * 60 + (7 - cheb(wk, sk)) * 25);
      score += strong === 'w' ? bonus : -bonus;
    }
  }
  return st.turn === 'w' ? score : -score;
}

function scoreMove(m, st) {
  let s = 0;
  if (m.cap) s += 1000 + VAL[m.cap.toUpperCase()] * 10 - VAL[st.board[m.from].toUpperCase()];
  if (m.promo) s += 800 + VAL[m.promo.toUpperCase()];
  if (m.flag === 'castleK' || m.flag === 'castleQ') s += 60;
  return s;
}

const order = (st, moves) => moves.map((m) => [scoreMove(m, st), m]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);

let nodes = 0;
let deadline = 0;
let aborted = false;

function quiesce(st, alpha, beta, depth) {
  nodes++;
  const stand = evaluate(st);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (depth <= 0) return alpha;
  const caps = legalMoves(st).filter((m) => m.cap || m.promo);
  for (const m of order(st, caps)) {
    const sc = -quiesce(makeMove(st, m), -beta, -alpha, depth - 1);
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function negamax(st, depth, alpha, beta, ply) {
  nodes++;
  if ((nodes & 1023) === 0 && Date.now() > deadline) { aborted = true; return alpha; }
  const moves = legalMoves(st);
  if (moves.length === 0) return inCheck(st) ? -MATE + ply : 0;
  if (st.half >= 100) return 0;
  if (depth <= 0) return quiesce(st, alpha, beta, 4);
  let best = -Infinity;
  for (const m of order(st, moves)) {
    const sc = -negamax(makeMove(st, m), depth - 1, -beta, -alpha, ply + 1);
    if (aborted) return alpha;
    if (sc > best) best = sc;
    if (sc > alpha) alpha = sc;
    if (alpha >= beta) break;
  }
  return best;
}

export const LEVELS = [
  { id: 1, name: 'مبتدئ', depth: 1, noise: 400, random: 0.35, time: 200, note: 'بيلعب عشوائي كتير' },
  { id: 2, name: 'سهل', depth: 1, noise: 150, random: 0.12, time: 300, note: 'بيشوف الأخذ اللي قدامه بس' },
  { id: 3, name: 'متوسط', depth: 2, noise: 60, random: 0.03, time: 600, note: 'بيحسب نقلتين قدام' },
  { id: 4, name: 'صعب', depth: 3, noise: 25, random: 0, time: 1200, note: 'بيحسب ٣ نقلات' },
  { id: 5, name: 'خبير', depth: 4, noise: 0, random: 0, time: 2200, note: 'بيحسب ٤ نقلات' },
  { id: 6, name: 'أستاذ', depth: 5, noise: 0, random: 0, time: 3500, note: 'أقوى مستوى' },
];

export function think(st, level) {
  const cfg = typeof level === 'number' ? LEVELS.find((l) => l.id === level) || LEVELS[1] : level;
  const t0 = Date.now();
  nodes = 0;
  aborted = false;
  deadline = t0 + (cfg.time || 1000);
  const moves = legalMoves(st);
  if (!moves.length) return { move: null, score: 0, nodes: 0, ms: 0 };
  if (moves.length === 1) return { move: moves[0], score: 0, nodes: 1, ms: Date.now() - t0 };

  if (cfg.random && Math.random() < cfg.random) {
    // a beginner's slip: play something legal, but never miss a mate in one
    const mateMove = findMateInOne(st, moves);
    const pick = mateMove || moves[Math.floor(Math.random() * moves.length)];
    return { move: pick, score: 0, nodes: moves.length, ms: Date.now() - t0, slip: true };
  }

  let scored = [];
  let alpha = -Infinity;
  const ordered = order(st, moves);
  const fullWindow = (cfg.noise || 0) > 0;
  for (let d = 1; d <= cfg.depth; d++) {
    scored = [];
    alpha = -Infinity;
    for (const m of ordered) {
      const beta = fullWindow || alpha === -Infinity ? Infinity : -alpha;
      const sc = -negamax(makeMove(st, m), d - 1, -Infinity, beta, 1);
      if (aborted) break;
      const exact = sc > alpha;
      scored.push({ move: m, score: sc, exact });
      if (exact) alpha = sc;
    }
    if (aborted) break;
    scored.sort((a, b) => b.score - a.score);
    ordered.length = 0;
    for (const s of scored) ordered.push(s.move);
    if (Date.now() > deadline) break;
  }
  if (!scored.length) {
    return { move: ordered[0] || moves[0], score: 0, nodes, ms: Date.now() - t0 };
  }
  const exacts = scored.filter((s) => s.exact);
  const ranked = (exacts.length ? exacts : scored).slice().sort((a, b) => b.score - a.score);
  const best = ranked[0].score;
  const window = Math.max(cfg.noise || 0, cfg.styleWindow || 0);
  const pool = ranked.filter((s) => s.score >= best - window);
  let chosen = pool[Math.floor(Math.random() * pool.length)];
  // a bot's character: nudge between moves that are already near-equal
  if (typeof cfg.bias === 'function' && pool.length > 1) {
    const weighted = pool.map((s) => {
      let b = 0;
      try { b = cfg.bias(s.move, st) || 0; } catch (e) { b = 0; }
      return { s, w: s.score + Math.max(-80, Math.min(80, b)) };
    }).sort((a, b) => b.w - a.w);
    chosen = weighted[0].s;
  }
  return { move: chosen.move, score: chosen.score, nodes, ms: Date.now() - t0, depth: cfg.depth };
}

export function findMateInOne(st, moves) {
  for (const m of moves || legalMoves(st)) {
    const ns = makeMove(st, m);
    if (legalMoves(ns).length === 0 && inCheck(ns)) return m;
  }
  return null;
}

// Static check: does the side to move have a forced mate in n plies? (n small)
export function mateIn(st, plies) {
  const moves = legalMoves(st);
  for (const m of moves) {
    const ns = makeMove(st, m);
    const replies = legalMoves(ns);
    if (replies.length === 0) {
      if (inCheck(ns)) return m;
      continue;
    }
    if (plies > 1) {
      let all = true;
      for (const r of replies) {
        const ns2 = makeMove(ns, r);
        if (!mateIn(ns2, plies - 2)) { all = false; break; }
      }
      if (all) return m;
    }
  }
  return null;
}
