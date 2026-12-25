// Move coach: judges the player's move with a real search and says why, in plain Arabic.
import { legalMoves, makeMove, moveToSAN, inCheck, sqName, colorOf, attacksFrom, isAttacked, kingSquare } from './engine.js';
import { think, MATE, findMateInOne } from './ai.js';

export const PIECE_AR = { P: 'البيدق', N: 'الحصان', B: 'الفيل', R: 'الرخ', Q: 'الوزير', K: 'الملك' };
export const PIECE_BARE = { P: 'بيدق', N: 'حصان', B: 'فيل', R: 'رخ', Q: 'وزير', K: 'ملك' };
export const PIECE_EN = { P: 'the pawn', N: 'the knight', B: 'the bishop', R: 'the rook', Q: 'the queen', K: 'the king' };
export const PIECE_EN_BARE = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

export const LABELS = {
  brilliant: { ar: 'عبقرية', en: 'Brilliant', color: '#1baca6', icon: '!!' },
  great: { ar: 'ممتازة', en: 'Great', color: '#5b8baf', icon: '!' },
  best: { ar: 'أفضل نقلة', en: 'Best move', color: '#81b64c', icon: '★' },
  good: { ar: 'كويسة', en: 'Good', color: '#95bb4a', icon: '✓' },
  inaccuracy: { ar: 'مش دقيقة', en: 'Inaccuracy', color: '#f7c631', icon: '?!' },
  mistake: { ar: 'غلطة', en: 'Mistake', color: '#e58f2a', icon: '?' },
  blunder: { ar: 'غلطة كبيرة', en: 'Blunder', color: '#ca3431', icon: '??' },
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

// A brilliant move is a real sacrifice, not merely a good move:
// material is left hanging, the opponent's own best reply is to take it,
// we are still clearly winning after that, and no quiet move is nearly as good.
export const BRILL_DEBUG = { candidates: 0, scoreFail: 0, hangFail: 0, tookFail: 0, altFail: 0, passed: 0 };

function brilliantOk(st, move, after, reply, scoreBefore, scoreAfter, depth, time) {
  BRILL_DEBUG.candidates++;
  if (!(scoreAfter >= 50)) { BRILL_DEBUG.scoreFail++; return false; }
  const hang = hangingPiece(after, st.turn);
  if (!hang || hang.net < 150) { BRILL_DEBUG.hangFail++; return false; }
  const tookIt = reply.move && reply.move.to === hang.move.to && !!after.board[reply.move.from];
  if (!tookIt) { BRILL_DEBUG.tookFail++; return false; }
  // a simpler move that keeps the material must not be nearly as good as this one
  const quiet = legalMoves(st).filter((m) => !m.cap && !(m.from === move.from && m.to === move.to)).slice(0, 4);
  const altTime = time || 400;
  for (const alt of quiet) {
    const r = think(makeMove(st, alt), { depth: Math.min(depth, 2), noise: 0, random: 0, time: altTime });
    const altScore = r.move ? -r.score : -MATE;
    if (altScore >= scoreAfter - 50) { BRILL_DEBUG.altFail++; return false; }
  }
  BRILL_DEBUG.passed++;
  return true;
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
    label = isBest ? 'best' : 'good';
    if (isBest && sac >= 100 && brilliantOk(st, move, after, reply, scoreBefore, scoreAfter, depth, opts.time ? Math.round(opts.time / 3) : 400)) label = 'brilliant';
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
  const pe = PIECE_EN[piece];
  const parts = [];
  const add = (ar, en) => parts.push({ ar, en });

  if (f.tags.includes('mate')) {
    const cap = pe.charAt(0).toUpperCase() + pe.slice(1);
    return { ar: `كش مات! ${pn} قفلها خلاص — مفيش نقلة للخصم.`, en: `Checkmate. ${cap} shuts it down — the opponent has no move left.` };
  }
  if (f.label === 'brilliant') {
    add(`نقلة عبقرية: ضحيت بـ${pn} والوضع لسه في صالحك.`, `Brilliant: you gave up ${pe} and the position is still yours.`);
  }
  if (f.tags.includes('castle')) add('التبييت بيحمي ملكك وبيطلّع الرخ في اللعب.', 'Castling tucks your king away and brings the rook into the game.');
  if (f.tags.includes('promo')) add('الترقية! البيدق بقى وزير.', 'Promotion. The pawn is a queen now.');
  if (f.tags.includes('fork')) add(`شوكة: ${pn} بيهدد أكتر من قطعة في نفس الوقت.`, `A fork: ${pe} hits more than one piece at once.`);
  if (f.tags.includes('pin')) add('تثبيت: قطعة الخصم مش قادرة تتحرك من غير ما تكشف ملكه.', 'A pin: their piece cannot move without exposing the king.');
  if (f.tags.includes('check') && f.label !== 'brilliant') add('كش.', 'Check.');

  if (f.missedMate) {
    add(`كان عندك كش مات في نقلة: ${f.bestSan}.`, `You had mate in one: ${f.bestSan}.`);
  }
  if (f.allowsMate) {
    add('خد بالك: الخصم عنده كش مات في النقلة الجاية.', 'Careful: the opponent has mate next move.');
  } else if (f.label === 'blunder' || f.label === 'mistake') {
    const hang = hangingPiece(makeMove(st, move), us);
    if (hang && hang.net >= 100) {
      const t2 = hang.captured.toUpperCase();
      const a2 = hang.attacker.toUpperCase();
      add(`${PIECE_AR[t2]} بقى مكشوف في ${sqName(hang.move.to)} — الخصم هياخده بال${PIECE_BARE[a2]}.`,
        `Your ${PIECE_EN_BARE[t2]} on ${sqName(hang.move.to)} is hanging — their ${PIECE_EN_BARE[a2]} takes it.`);
    } else if (f.reply && f.lossCp >= 130) {
      add(`الخصم هيلعب ${f.reply.san} ويبقى وضعه أحسن.`, `They play ${f.reply.san} and come out better.`);
    }
  } else if (f.label === 'inaccuracy') {
    if (f.reply) add(`مش غلطة كبيرة، بس الخصم هيلعب ${f.reply.san} ويبقى وضعه أحسن.`, `Not a disaster, but ${f.reply.san} leaves them better.`);
  }

  if (f.tags.includes('capture') && !parts.length) {
    add(`خدت ${PIECE_AR[move.cap.toUpperCase()]}.`, `You took ${PIECE_EN[move.cap.toUpperCase()]}.`);
  }
  if (!parts.length) {
    if (f.label === 'best') add('أحسن نقلة في الوضع ده.', 'The best move in the position.');
    else add('نقلة معقولة، بتسيب لك كل الاختيارات مفتوحة.', 'A sensible move. It keeps all your options open.');
  }

  const take = parts.slice(0, 2);
  const ar = take.map((x) => x.ar).join(' ');
  const en = take.map((x) => x.en).join(' ');
  const tail = !f.missedMate && !f.isBest && f.label !== 'best' && f.bestSan !== f.playedSan;
  return {
    ar: ar + (tail ? ` الأحسن كان ${f.bestSan}.` : ''),
    en: en + (tail ? ` ${f.bestSan} was better.` : ''),
  };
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
  const add = (kind, ar, en) => tips.push({ kind, ar, en });
  const moves = legalMoves(st);

  if (inCheck(st)) {
    add('urgent',
      'أنت في كش. لازم ترد دلوقتي: حرّك الملك، أو حط قطعة في الطريق، أو خد القطعة اللي بتكش.',
      'You are in check. Answer it now: move the king, block the line, or take the piece giving check.');
  }
  const mate = findMateInOne(st, moves);
  if (mate) add('good', `فيه كش مات في نقلة واحدة: ${moveToSAN(st, mate)}.`, `There is mate in one: ${moveToSAN(st, mate)}.`);

  const loose = loosePieces(st);
  if (loose.length) {
    const l = loose[0];
    add('warn',
      `${PIECE_AR[l.type]} بتاعك على ${sqName(l.sq)} مكشوف ومش محمي — الخصم يقدر ياخده.`,
      `Your ${PIECE_EN_BARE[l.type]} on ${sqName(l.sq)} is attacked and undefended — they can just take it.`);
  }
  const free = hangingPiece(st, them);
  if (free && free.net >= 150) {
    const t2 = free.captured.toUpperCase();
    const a2 = free.attacker.toUpperCase();
    add('good',
      `${PIECE_AR[t2]} الخصم على ${sqName(free.move.to)} ممكن تكسبه بالـ${PIECE_BARE[a2]}.`,
      `Their ${PIECE_EN_BARE[t2]} on ${sqName(free.move.to)} is there for the taking with your ${PIECE_EN_BARE[a2]}.`);
  }

  const backRank = me === 'w' ? [56, 57, 58, 59, 60, 61, 62, 63] : [0, 1, 2, 3, 4, 5, 6, 7];
  const homeMinors = backRank.filter((sq) => {
    const p = st.board[sq];
    return p && colorOf(p) === me && 'NB'.includes(p.toUpperCase());
  }).length;
  const castleRight = (st.castling || '').match(me === 'w' ? /[KQ]/ : /[kq]/);
  if (st.full <= 12 && homeMinors >= 2) {
    add('idea',
      'لسه فيه قطع في مكانها. طلّع الحصان والفيل بدري عشان يدخلوا اللعب.',
      'You still have pieces at home. Get the knights and bishops out early so they do something.');
  } else if (st.full <= 14 && castleRight) {
    add('idea',
      'الملك لسه في النص. التبييت بيحميه وبيطلّع الرخ.',
      'Your king is still in the middle. Castling hides it and brings the rook out.');
  }

  if (!tips.length) {
    const r = opts.suggest === false ? null : think(st, { depth: 2, noise: 0, random: 0, time: 500 });
    if (r && r.move) {
      const san = moveToSAN(st, r.move);
      add('idea', `مفيش حاجة مستعجلة. أحسن نقلة عندك دلوقتي: ${san}.`, `Nothing is urgent. Your best move right now is ${san}.`);
    }
  }
  return tips.slice(0, 4);
}
