// Move coach: judges the player's move with a real search and says why, in plain Arabic.
import { legalMoves, makeMove, moveToSAN, inCheck, sqName, colorOf, attacksFrom, isAttacked, kingSquare } from './engine.js';
import { think, MATE, findMateInOne } from './ai.js';

export const PIECE_AR = { P: 'البيدق', N: 'الحصان', B: 'الفيل', R: 'الرخ', Q: 'الوزير', K: 'الملك' };
export const PIECE_BARE = { P: 'بيدق', N: 'حصان', B: 'فيل', R: 'رخ', Q: 'وزير', K: 'ملك' };
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

export const LABELS = {
  brilliant: { ar: 'عبقرية', color: '#1baca6', icon: '!!' },
  great: { ar: 'ممتازة', color: '#5b8baf', icon: '!' },
  best: { ar: 'أفضل نقلة', color: '#81b64c', icon: '★' },
  good: { ar: 'كويسة', color: '#95bb4a', icon: '✓' },
  inaccuracy: { ar: 'مش دقيقة', color: '#f7c631', icon: '?!' },
  mistake: { ar: 'غلطة', color: '#e58f2a', icon: '?' },
  blunder: { ar: 'غلطة كبيرة', color: '#ca3431', icon: '??' },
};

const val = (p) => (p ? VAL[p.toUpperCase()] : 0);
const sameMove = (a, b) => a && b && a.from === b.from && a.to === b.to && (a.promo || '') === (b.promo || '');

// What does this move do, tactically? Facts only, from the position itself.
export function tacticTags(st, move) {
  const tags = [];
  const after = makeMove(st, move);
  const us = st.turn;
  const them = us === 'w' ? 'b' : 'w';
  const piece = st.board[move.from];
  if (inCheck(after)) {
    tags.push(legalMoves(after).length === 0 ? 'mate' : 'check');
  }
  if (move.flag === 'castleK' || move.flag === 'castleQ') tags.push('castle');
  if (move.promo) tags.push('promo');
  if (move.cap) tags.push('capture');
  const targets = attacksFrom(after, move.to).filter((sq) => {
    const q = after.board[sq];
    return q && colorOf(q) === them && q.toUpperCase() !== 'K';
  });
  const big = targets.filter((sq) => val(after.board[sq]) >= 300);
  // a fork hits two pieces, or the king plus one piece (a royal fork)
  if (big.length >= 2 || (inCheck(after) && big.length >= 1)) tags.push('fork');
  if (inCheck(after)) {
    const theirK = kingSquare(after, them);
    // the piece giving check, if it is not the one we just moved, is a discovered check
    for (let sq = 0; sq < 64; sq++) {
      const p = after.board[sq];
      if (!p || colorOf(p) !== us) continue;
      const t = p.toUpperCase();
      if (t === 'P' || t === 'N' || t === 'K') continue;
      const r = sq >> 3, f = sq & 7;
      for (const [dr, df] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]) {
        if (dr !== 0 && df !== 0 && t === 'R') continue;
        if ((dr === 0 || df === 0) && t === 'B') continue;
        let rr = r + dr, ff = f + df, hit = -1;
        while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
          const at = rr * 8 + ff;
          if (after.board[at]) { hit = at; break; }
          rr += dr; ff += df;
        }
        if (hit === theirK) {
          if (sq !== move.to) tags.push('discovered');
          // skewer: a valuable enemy piece sits behind the checked king on the same ray
          let rr2 = rr + dr, ff2 = ff + df;
          while (rr2 >= 0 && rr2 < 8 && ff2 >= 0 && ff2 < 8) {
            const at2 = rr2 * 8 + ff2;
            const q = after.board[at2];
            if (q) {
              if (colorOf(q) === them && val(q) >= 300) tags.push('skewer');
              break;
            }
            rr2 += dr; ff2 += df;
          }
        }
      }
    }
  }
  // pin: after our move, one of our line pieces pins an enemy piece to its king
  const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
  const theirKing = kingSquare(after, them);
  for (let sq = 0; sq < 64; sq++) {
    const p = after.board[sq];
    if (!p || colorOf(p) !== us) continue;
    const t = p.toUpperCase();
    if (!'QRB'.includes(t)) continue;
    const r = sq >> 3, f = sq & 7;
    for (const [dr, df] of dirs) {
      const diagonal = dr !== 0 && df !== 0;
      if (diagonal && t === 'R') continue;
      if (!diagonal && t === 'B') continue;
      let rr = r + dr, ff = f + df, first = -1;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        const at = rr * 8 + ff;
        if (after.board[at]) {
          if (first < 0) { first = at; }
          else {
            if (at === theirKing && after.board[first] && colorOf(after.board[first]) === them) {
              tags.push(sq === move.to ? 'pin' : 'pin');
            }
            break;
          }
        }
        rr += dr; ff += df;
      }
    }
  }
  return [...new Set(tags)];
}

// A piece of ours that the opponent can win right now, with a cheap recapture check.
export function hangingPiece(st, color) {
  const them = color === 'w' ? 'b' : 'w';
  let worst = null;
  for (const m of legalMoves(st)) {
    if (!m.cap) continue;
    if (colorOf(st.board[m.from]) !== them) continue;
    const gained = val(m.cap);
    const after = makeMove(st, m);
    let recapture = 0;
    for (const r of legalMoves(after)) {
      if (r.to === m.to && r.cap) { recapture = val(r.cap); break; }
    }
    const net = gained - recapture;
    if (net >= 100 && (!worst || net > worst.net)) worst = { net, move: m, captured: m.cap, attacker: st.board[m.from] };
  }
  return worst;
}

// Does this move satisfy a puzzle's goal? One rule set, used by lessons and drills.
export function puzzleOk(st, move, goal) {
  const after = makeMove(st, move);
  const tags = tacticTags(st, move);
  if (goal === 'mate') return legalMoves(after).length === 0 && inCheck(after);
  if (goal === 'escape') return !inCheck(after, st.turn);
  if (goal === 'castle') return move.flag === 'castleK' || move.flag === 'castleQ';
  if (goal === 'promo') return !!move.promo;
  if (goal === 'capture') return !!move.cap;
  if (goal === 'center') return ['d4', 'e4', 'd5', 'e5'].includes(sqName(move.to)) && !move.cap;
  if (goal === 'develop') {
    const piece = st.board[move.from];
    if (!piece || !'NB'.includes(piece.toUpperCase())) return false;
    const home = st.turn === 'w' ? [57, 58, 61, 62] : [1, 2, 5, 6];
    return home.includes(move.from) && !home.includes(move.to);
  }
  if (goal === 'win') {
    const score = -think(after, { depth: 2, noise: 0, random: 0, time: 500 }).score;
    return score >= 150;
  }
  return tags.includes(goal);
}

export function analyzeMove(st, move, opts = {}) {
  const depth = opts.depth || 3;
  const us = st.turn;
  const before = think(st, { depth: Math.min(depth + 1, 4), noise: 0, random: 0, time: opts.time || 1400 });
  const after = makeMove(st, move);
  const reply = think(after, { depth, noise: 0, random: 0, time: opts.time || 1200 });
  const playedSan = moveToSAN(st, move);
  const bestSan = before.move ? moveToSAN(st, before.move) : playedSan;
  const scoreBefore = before.score;
  const scoreAfter = reply.move ? -reply.score : -MATE;
  const lossCp = Math.max(0, Math.round(scoreBefore - scoreAfter));
  const isBest = sameMove(move, before.move);
  const tags = tacticTags(st, move);

  const givesMate = tags.includes('mate');
  const allowsMate = reply.score >= MATE - 20;
  const hang = hangingPiece(after, us);
  const hangNet = hang ? hang.net : 0;
  const missedMate = before.score >= MATE - 20 && !givesMate;
  let label;
  if (givesMate) label = 'best';
  else if (allowsMate) label = 'blunder';
  else if (missedMate) label = 'mistake';
  else if (hangNet >= 500) label = 'blunder';
  else if (hangNet >= 200) label = 'mistake';
  else if (isBest || lossCp <= 40) {
    const sac = materialGiven(st, move);
    label = isBest && sac >= 200 && scoreAfter > -50 ? 'brilliant' : isBest ? 'best' : 'good';
  } else if (lossCp <= 120) label = 'good';
  else if (lossCp <= 250) label = 'inaccuracy';
  else if (scoreAfter < -100) label = 'mistake';
  else label = 'inaccuracy';

  const facts = { label, lossCp, playedSan, bestSan, isBest, tags, scoreAfter, allowsMate, missedMate, reply: reply.move ? { san: moveToSAN(after, reply.move), move: reply.move } : null };
  facts.text = explain(st, move, facts);
  return facts;
}

function materialGiven(st, move) {
  const piece = st.board[move.from];
  const gained = val(move.cap);
  const lost = val(piece);
  return Math.max(0, lost - gained);
}

function explain(st, move, f) {
  const us = st.turn;
  const piece = st.board[move.from].toUpperCase();
  const pn = PIECE_AR[piece];
  const parts = [];

  if (f.tags.includes('mate')) {
    return `كش مات! ${pn} قفلها خلاص — مفيش نقلة للخصم.`;
  }
  if (f.label === 'brilliant') {
    parts.push(`نقلة عبقرية: ضحيت بـ${pn} والوضع لسه في صالحك.`);
  }
  if (f.tags.includes('castle')) parts.push('التبييت بيحمي ملكك وبيطلّع الرخ في اللعب.');
  if (f.tags.includes('promo')) parts.push('الترقية! البيدق بقى وزير.');
  if (f.tags.includes('fork')) parts.push(`شوكة: ${pn} بيهدد أكتر من قطعة في نفس الوقت.`);
  if (f.tags.includes('pin')) parts.push('تثبيت: قطعة الخصم مش قادرة تتحرك من غير ما تكشف ملكه.');
  if (f.tags.includes('check') && f.label !== 'brilliant') parts.push('كش.');

  if (f.missedMate) {
    parts.push(`كان عندك كش مات في نقلة: ${f.bestSan}.`);
  }
  if (f.allowsMate) {
    parts.push('خد بالك: الخصم عنده كش مات في النقلة الجاية.');
  } else if (f.label === 'blunder' || f.label === 'mistake') {
    const hang = hangingPiece(makeMove(st, move), us);
    if (hang && hang.net >= 100) {
      parts.push(`${PIECE_AR[hang.captured.toUpperCase()]} بقى مكشوف في ${sqName(hang.move.to)} — الخصم هياخده بال${PIECE_BARE[hang.attacker.toUpperCase()]}.`);
    } else if (f.reply && f.lossCp >= 130) {
      parts.push(`الخصم هيلعب ${f.reply.san} ويبقى وضعه أحسن.`);
    }
  } else if (f.label === 'inaccuracy') {
    if (f.reply) parts.push(`مش غلطة كبيرة، بس الخصم هيلعب ${f.reply.san} ويبقى وضعه أحسن.`);
  }

  if (f.tags.includes('capture') && !parts.length) {
    parts.push(`خدت ${PIECE_AR[move.cap.toUpperCase()]}.`);
  }
  if (!parts.length) {
    if (f.label === 'best') parts.push('أحسن نقلة في الوضع ده.');
    else parts.push('نقلة معقولة، بتسيب لك كل الاختيارات مفتوحة.');
  }

  let text = parts.slice(0, 2).join(' ');
  if (!f.missedMate && !f.isBest && f.label !== 'best' && f.bestSan !== f.playedSan) {
    text += ` الأحسن كان ${f.bestSan}.`;
  }
  return text;
}


// Pieces of the side to move that are attacked and not defended.
function loosePieces(st) {
  const me = st.turn;
  const them = me === 'w' ? 'b' : 'w';
  const out = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = st.board[sq];
    if (!p || colorOf(p) !== me) continue;
    if (p.toUpperCase() === 'K') continue;
    if (isAttacked(st, sq, them) && !isAttacked(st, sq, me)) out.push({ sq, type: p.toUpperCase() });
  }
  return out;
}

// What to look at right now. Facts from the position only, no guessing.
export function advice(st, opts = {}) {
  const me = st.turn;
  const them = me === 'w' ? 'b' : 'w';
  const tips = [];
  const moves = legalMoves(st);

  if (inCheck(st)) {
    tips.push({ kind: 'urgent', text: 'أنت في كش. لازم ترد دلوقتي: حرّك الملك، أو حط قطعة في الطريق، أو خد القطعة اللي بتكش.' });
  }
  const mate = findMateInOne(st, moves);
  if (mate) tips.push({ kind: 'good', text: `فيه كش مات في نقلة واحدة: ${moveToSAN(st, mate)}.` });

  const loose = loosePieces(st);
  if (loose.length) {
    const p = loose[0];
    tips.push({ kind: 'warn', text: `${PIECE_AR[p.type]} بتاعك على ${sqName(p.sq)} مكشوف ومش محمي — الخصم يقدر ياخده.` });
  }
  const free = hangingPiece(st, them);
  if (free && free.net >= 150) {
    tips.push({ kind: 'good', text: `${PIECE_AR[free.captured.toUpperCase()]} الخصم على ${sqName(free.move.to)} ممكن تكسبه بالـ${PIECE_BARE[free.attacker.toUpperCase()]}.` });
  }

  const backRank = me === 'w' ? [56, 57, 58, 59, 60, 61, 62, 63] : [0, 1, 2, 3, 4, 5, 6, 7];
  const homeMinors = backRank.filter((sq) => {
    const p = st.board[sq];
    return p && colorOf(p) === me && 'NB'.includes(p.toUpperCase());
  }).length;
  const castleRight = (st.castling || '').match(me === 'w' ? /[KQ]/ : /[kq]/);
  if (st.full <= 12 && homeMinors >= 2) {
    tips.push({ kind: 'idea', text: 'لسه فيه قطع في مكانها. طلّع الحصان والفيل بدري عشان يدخلوا اللعب.' });
  } else if (st.full <= 14 && castleRight) {
    tips.push({ kind: 'idea', text: 'الملك لسه في النص. التبييت بيحميه وبيطلّع الرخ.' });
  }

  if (!tips.length) {
    const r = opts.suggest === false ? null : think(st, { depth: 2, noise: 0, random: 0, time: 500 });
    if (r && r.move) tips.push({ kind: 'idea', text: `مفيش حاجة مستعجلة. أحسن نقلة عندك دلوقتي: ${moveToSAN(st, r.move)}.` });
  }
  return tips.slice(0, 4);
}
