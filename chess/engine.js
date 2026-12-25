// Chess rules engine: board, legal move generation, SAN, game state.
// Board index: 0 = a8 ... 63 = h1. sq = rank*8 + file, rank 0 is the 8th rank.

export const FILES = 'abcdefgh';
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const inb = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
export const sqName = (sq) => FILES[sq & 7] + (8 - (sq >> 3));
export function nameToSq(s) {
  const f = FILES.indexOf(s[0]);
  const r = 8 - Number(s[1]);
  if (f < 0 || !(r >= 0 && r < 8)) return -1;
  return r * 8 + f;
}
export const colorOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
export const isWhite = (p) => !!p && p === p.toUpperCase();

const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const BISHOP_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function parseFEN(fen) {
  const parts = (fen || START_FEN).trim().split(/\s+/);
  const board = new Array(64).fill('');
  let r = 0, f = 0;
  for (const ch of parts[0]) {
    if (ch === '/') { r++; f = 0; continue; }
    if (ch >= '1' && ch <= '8') { f += Number(ch); continue; }
    if (r < 8 && f < 8) board[r * 8 + f] = ch;
    f++;
  }
  return {
    board,
    turn: parts[1] === 'b' ? 'b' : 'w',
    castling: parts[2] && parts[2] !== '-' ? parts[2] : '',
    ep: parts[3] && parts[3] !== '-' ? nameToSq(parts[3]) : -1,
    half: parts[4] ? Number(parts[4]) : 0,
    full: parts[5] ? Number(parts[5]) : 1,
  };
}

export function toFEN(st) {
  let out = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = st.board[r * 8 + f];
      if (!p) { empty++; continue; }
      if (empty) { out += empty; empty = 0; }
      out += p;
    }
    if (empty) out += empty;
    if (r < 7) out += '/';
  }
  return [out, st.turn, st.castling || '-', st.ep >= 0 ? sqName(st.ep) : '-', st.half || 0, st.full || 1].join(' ');
}

export function positionKey(st) {
  let s = '';
  for (let i = 0; i < 64; i++) s += st.board[i] || '.';
  return s + st.turn + (st.castling || '-') + (st.ep >= 0 ? sqName(st.ep) : '-');
}

export function kingSquare(st, color) {
  const k = color === 'w' ? 'K' : 'k';
  for (let i = 0; i < 64; i++) if (st.board[i] === k) return i;
  return -1;
}

export function isAttacked(st, sq, by) {
  const b = st.board;
  const r = sq >> 3, f = sq & 7;
  // pawns: a white pawn attacks upward, so it sits one rank below the target
  const pr = by === 'w' ? r + 1 : r - 1;
  const pawn = by === 'w' ? 'P' : 'p';
  for (const df of [-1, 1]) {
    const ff = f + df;
    if (inb(pr, ff) && b[pr * 8 + ff] === pawn) return true;
  }
  const kn = by === 'w' ? 'N' : 'n';
  for (const [dr, df] of KNIGHT_D) {
    const rr = r + dr, ff = f + df;
    if (inb(rr, ff) && b[rr * 8 + ff] === kn) return true;
  }
  const kg = by === 'w' ? 'K' : 'k';
  for (const [dr, df] of KING_D) {
    const rr = r + dr, ff = f + df;
    if (inb(rr, ff) && b[rr * 8 + ff] === kg) return true;
  }
  const bishops = by === 'w' ? 'BQ' : 'bq';
  const rooks = by === 'w' ? 'RQ' : 'rq';
  for (const [dr, df] of BISHOP_D) {
    let rr = r + dr, ff = f + df;
    while (inb(rr, ff)) {
      const p = b[rr * 8 + ff];
      if (p) { if (bishops.includes(p)) return true; break; }
      rr += dr; ff += df;
    }
  }
  for (const [dr, df] of ROOK_D) {
    let rr = r + dr, ff = f + df;
    while (inb(rr, ff)) {
      const p = b[rr * 8 + ff];
      if (p) { if (rooks.includes(p)) return true; break; }
      rr += dr; ff += df;
    }
  }
  return false;
}

export function inCheck(st, color = st.turn) {
  const k = kingSquare(st, color);
  return k >= 0 && isAttacked(st, k, color === 'w' ? 'b' : 'w');
}

// Squares a piece on `sq` attacks (empty board geometry, blocked by pieces).
export function attacksFrom(st, sq) {
  const b = st.board;
  const p = b[sq];
  if (!p) return [];
  const out = [];
  const r = sq >> 3, f = sq & 7;
  const white = isWhite(p);
  const t = p.toUpperCase();
  const add = (rr, ff) => { if (inb(rr, ff)) out.push(rr * 8 + ff); };
  if (t === 'P') {
    const dr = white ? -1 : 1;
    add(r + dr, f - 1); add(r + dr, f + 1);
  } else if (t === 'N') {
    for (const [dr, df] of KNIGHT_D) add(r + dr, f + df);
  } else if (t === 'K') {
    for (const [dr, df] of KING_D) add(r + dr, f + df);
  } else {
    const dirs = t === 'B' ? BISHOP_D : t === 'R' ? ROOK_D : BISHOP_D.concat(ROOK_D);
    for (const [dr, df] of dirs) {
      let rr = r + dr, ff = f + df;
      while (inb(rr, ff)) {
        out.push(rr * 8 + ff);
        if (b[rr * 8 + ff]) break;
        rr += dr; ff += df;
      }
    }
  }
  return out;
}

const mk = (from, to, piece, cap, promo, flag) => ({ from, to, piece, cap: cap || '', promo: promo || '', flag: flag || '' });

export function pseudoMoves(st) {
  const b = st.board, us = st.turn, them = us === 'w' ? 'b' : 'w';
  const moves = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (!p || colorOf(p) !== us) continue;
    const r = sq >> 3, f = sq & 7;
    const t = p.toUpperCase();
    if (t === 'P') {
      const dr = us === 'w' ? -1 : 1;
      const startRank = us === 'w' ? 6 : 1;
      const promoRank = us === 'w' ? 0 : 7;
      const one = (r + dr) * 8 + f;
      if (inb(r + dr, f) && !b[one]) {
        if (r + dr === promoRank) for (const pr of ['Q', 'R', 'B', 'N']) moves.push(mk(sq, one, p, '', us === 'w' ? pr : pr.toLowerCase(), 'promo'));
        else moves.push(mk(sq, one, p));
        const two = (r + 2 * dr) * 8 + f;
        if (r === startRank && !b[two]) moves.push(mk(sq, two, p, '', '', 'double'));
      }
      for (const df of [-1, 1]) {
        const rr = r + dr, ff = f + df;
        if (!inb(rr, ff)) continue;
        const to = rr * 8 + ff;
        const q = b[to];
        if (q && colorOf(q) === them) {
          if (rr === promoRank) for (const pr of ['Q', 'R', 'B', 'N']) moves.push(mk(sq, to, p, q, us === 'w' ? pr : pr.toLowerCase(), 'promo'));
          else moves.push(mk(sq, to, p, q));
        } else if (!q && to === st.ep) {
          moves.push(mk(sq, to, p, us === 'w' ? 'p' : 'P', '', 'ep'));
        }
      }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, df] of t === 'N' ? KNIGHT_D : KING_D) {
        const rr = r + dr, ff = f + df;
        if (!inb(rr, ff)) continue;
        const to = rr * 8 + ff, q = b[to];
        if (q && colorOf(q) === us) continue;
        moves.push(mk(sq, to, p, q));
      }
    } else {
      const dirs = t === 'B' ? BISHOP_D : t === 'R' ? ROOK_D : BISHOP_D.concat(ROOK_D);
      for (const [dr, df] of dirs) {
        let rr = r + dr, ff = f + df;
        while (inb(rr, ff)) {
          const to = rr * 8 + ff, q = b[to];
          if (q) { if (colorOf(q) === them) moves.push(mk(sq, to, p, q)); break; }
          moves.push(mk(sq, to, p));
          rr += dr; ff += df;
        }
      }
    }
  }
  // castling
  const rights = st.castling || '';
  const enemy = them;
  if (us === 'w') {
    if (rights.includes('K') && b[60] === 'K' && b[63] === 'R' && !b[61] && !b[62] &&
        !isAttacked(st, 60, enemy) && !isAttacked(st, 61, enemy) && !isAttacked(st, 62, enemy))
      moves.push(mk(60, 62, 'K', '', '', 'castleK'));
    if (rights.includes('Q') && b[60] === 'K' && b[56] === 'R' && !b[59] && !b[58] && !b[57] &&
        !isAttacked(st, 60, enemy) && !isAttacked(st, 59, enemy) && !isAttacked(st, 58, enemy))
      moves.push(mk(60, 58, 'K', '', '', 'castleQ'));
  } else {
    if (rights.includes('k') && b[4] === 'k' && b[7] === 'r' && !b[5] && !b[6] &&
        !isAttacked(st, 4, enemy) && !isAttacked(st, 5, enemy) && !isAttacked(st, 6, enemy))
      moves.push(mk(4, 6, 'k', '', '', 'castleK'));
    if (rights.includes('q') && b[4] === 'k' && b[0] === 'r' && !b[3] && !b[2] && !b[1] &&
        !isAttacked(st, 4, enemy) && !isAttacked(st, 3, enemy) && !isAttacked(st, 2, enemy))
      moves.push(mk(4, 2, 'k', '', '', 'castleQ'));
  }
  return moves;
}

export function makeMove(st, m) {
  const b = st.board.slice();
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  const piece = b[m.from];
  b[m.from] = '';
  b[m.to] = m.promo || piece;
  if (m.flag === 'ep') {
    const capSq = us === 'w' ? m.to + 8 : m.to - 8;
    b[capSq] = '';
  }
  if (m.flag === 'castleK') {
    if (us === 'w') { b[63] = ''; b[61] = 'R'; } else { b[7] = ''; b[5] = 'r'; }
  }
  if (m.flag === 'castleQ') {
    if (us === 'w') { b[56] = ''; b[59] = 'R'; } else { b[0] = ''; b[3] = 'r'; }
  }
  let castling = st.castling || '';
  const drop = (ch) => { castling = castling.replace(ch, ''); };
  if (piece === 'K') { drop('K'); drop('Q'); }
  if (piece === 'k') { drop('k'); drop('q'); }
  if (m.from === 63 || m.to === 63) drop('K');
  if (m.from === 56 || m.to === 56) drop('Q');
  if (m.from === 7 || m.to === 7) drop('k');
  if (m.from === 0 || m.to === 0) drop('q');
  const ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
  const resetHalf = piece.toUpperCase() === 'P' || !!m.cap;
  return {
    board: b,
    turn: them,
    castling,
    ep,
    half: resetHalf ? 0 : (st.half || 0) + 1,
    full: us === 'b' ? (st.full || 1) + 1 : (st.full || 1),
  };
}

export function legalMoves(st) {
  const out = [];
  const us = st.turn;
  for (const m of pseudoMoves(st)) {
    const ns = makeMove(st, m);
    const k = kingSquare(ns, us);
    if (k < 0 || !isAttacked(ns, k, us === 'w' ? 'b' : 'w')) out.push(m);
  }
  return out;
}

export function movesFrom(st, sq) {
  return legalMoves(st).filter((m) => m.from === sq);
}

export function insufficientMaterial(st) {
  const pieces = [];
  for (let i = 0; i < 64; i++) if (st.board[i]) pieces.push({ p: st.board[i].toUpperCase(), sq: i });
  if (pieces.length > 4) return false;
  const nonKings = pieces.filter((x) => x.p !== 'K');
  if (nonKings.length === 0) return true;
  if (nonKings.length === 1) return nonKings[0].p === 'B' || nonKings[0].p === 'N';
  if (nonKings.length === 2 && nonKings.every((x) => x.p === 'B')) {
    const colors = nonKings.map((x) => ((x.sq >> 3) + (x.sq & 7)) % 2);
    return colors[0] === colors[1];
  }
  return false;
}

// status: {over, reason, winner}
export function gameStatus(st, historyKeys) {
  const moves = legalMoves(st);
  if (moves.length === 0) {
    if (inCheck(st)) return { over: true, reason: 'checkmate', winner: st.turn === 'w' ? 'b' : 'w' };
    return { over: true, reason: 'stalemate', winner: null };
  }
  if (st.half >= 100) return { over: true, reason: 'fifty', winner: null };
  if (insufficientMaterial(st)) return { over: true, reason: 'material', winner: null };
  if (historyKeys && historyKeys.length) {
    const key = positionKey(st);
    let n = 0;
    for (const k of historyKeys) if (k === key) n++;
    if (n >= 3) return { over: true, reason: 'repetition', winner: null };
  }
  return { over: false, reason: '', winner: null };
}

// ---- SAN ----
export function moveToSAN(st, m) {
  const piece = st.board[m.from];
  const t = piece.toUpperCase();
  if (m.flag === 'castleK') return withCheck(st, m, 'O-O');
  if (m.flag === 'castleQ') return withCheck(st, m, 'O-O-O');
  let san = '';
  const target = sqName(m.to);
  if (t === 'P') {
    if (m.cap) san += FILES[m.from & 7] + 'x';
    san += target;
    if (m.promo) san += '=' + m.promo.toUpperCase();
  } else {
    san += t;
    const others = legalMoves(st).filter((x) => x.to === m.to && x.from !== m.from && st.board[x.from] === piece);
    if (others.length) {
      const sameFile = others.some((x) => (x.from & 7) === (m.from & 7));
      const sameRank = others.some((x) => (x.from >> 3) === (m.from >> 3));
      if (!sameFile) san += FILES[m.from & 7];
      else if (!sameRank) san += String(8 - (m.from >> 3));
      else san += sqName(m.from);
    }
    if (m.cap) san += 'x';
    san += target;
  }
  return withCheck(st, m, san);
}

function withCheck(st, m, san) {
  const ns = makeMove(st, m);
  if (inCheck(ns)) {
    const replies = legalMoves(ns);
    return san + (replies.length === 0 ? '#' : '+');
  }
  return san;
}

// Find a legal move by SAN-ish or coordinate text ("e2e4", "e2-e4", "Nf3").
export function findMove(st, text) {
  const clean = String(text || '').replace(/[-\s]/g, '');
  const moves = legalMoves(st);
  if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(clean)) {
    const from = nameToSq(clean.slice(0, 2));
    const to = nameToSq(clean.slice(2, 4));
    const promo = clean[4] ? clean[4].toUpperCase() : '';
    return moves.find((m) => m.from === from && m.to === to && (!m.promo || m.promo.toUpperCase() === promo)) || null;
  }
  const want = String(text || '').replace(/[+#!?]/g, '');
  return moves.find((m) => moveToSAN(st, m).replace(/[+#!?]/g, '') === want) || null;
}
