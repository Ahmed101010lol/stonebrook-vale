// The opponents. Each one is a face, a rating and a real playing style laid on
// top of the existing search: same rules, same Elo, different character.
import { makeMove, legalMoves, colorOf, attacksFrom, isAttacked, inCheck, kingSquare, sqName } from './engine.js';

const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const val = (p) => (p ? VAL[p.toUpperCase()] : 0);

// cheapest enemy attacker of a square, and what we lose there
function cheapestAttacker(after, sq, by) {
  let best = Infinity;
  for (const m of legalMoves(after)) {
    if (m.to !== sq) continue;
    if (colorOf(after.board[m.from]) !== by) continue;
    const v = val(after.board[m.from]);
    if (v < best) best = v;
  }
  return best;
}

const attacked = (after, sq, by) => isAttacked(after, sq, by);

// ---- styles: small, honest nudges between near-equal moves ----
function aggressive(m, st) {
  const after = makeMove(st, m);
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  let b = 0;
  if (m.cap) b += Math.min(46, 14 + val(m.cap) / 32);
  if (inCheck(after)) b += 18;
  const ek = kingSquare(after, them);
  if (ek >= 0 && attacksFrom(after, m.to).includes(ek)) b += 14;
  if (!m.cap && !inCheck(after) && attacked(after, m.to, them) && !attacked(after, m.to, us)) b -= 22;
  return b;
}

function cautious(m, st) {
  const after = makeMove(st, m);
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  let b = 0;
  const defended = attacked(after, m.to, us);
  const underFire = attacked(after, m.to, them);
  const theirCheapest = underFire ? cheapestAttacker(after, m.to, them) : Infinity;
  const mine = val(st.board[m.from]);
  if (defended && !underFire) b += 22;
  if (underFire && theirCheapest < mine) b -= 34;
  if (m.flag === 'castleK' || m.flag === 'castleQ') b += 26;
  if (inCheck(after)) b -= 10; // checks leave the piece far from home
  if (!m.cap && attacked(st, m.from, them)) b += 18; // get out of the way
  return b;
}

function trickster(m, st) {
  const after = makeMove(st, m);
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  let b = 0;
  const hits = attacksFrom(after, m.to).filter((sq) => {
    const q = after.board[sq];
    return q && colorOf(q) === them && q.toUpperCase() !== 'K';
  });
  const juicy = hits.filter((sq) => val(after.board[sq]) >= 300);
  if (juicy.length >= 2) b += 52;
  else if (juicy.length === 1) b += 16;
  if (inCheck(after)) b += 22;
  if (st.board[m.from] && st.board[m.from].toUpperCase() === 'N') b += 12;
  const undefended = hits.filter((sq) => val(after.board[sq]) >= 300 && !attacked(after, sq, them));
  if (undefended.length) b += 12;
  return b;
}

function punisher(m, st) {
  const after = makeMove(st, m);
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  let b = 0;
  if (m.cap && !attacked(after, m.to, them)) b += 20;
  if (inCheck(after)) b += 8;
  return b;
}

// the assistant's own character: sound development, safe king, punishes loose pieces
function assistant(m, st) {
  const after = makeMove(st, m);
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  let b = 0;
  const home = us === 'w' ? ['d1', 'e1', 'c1', 'f1', 'b1', 'g1'] : ['d8', 'e8', 'c8', 'f8', 'b8', 'g8'];
  if (['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(sqName(m.to))) b += 9;
  const piece = st.board[m.from] ? st.board[m.from].toUpperCase() : '';
  if ((piece === 'N' || piece === 'B') && home.includes(sqName(m.from))) b += 8;
  if (!m.cap && !inCheck(after) && attacked(after, m.to, them) && !attacked(after, m.to, us)) b -= 34;
  if (m.cap) b += Math.min(30, val(m.cap) / 30);
  const ek = kingSquare(after, them);
  if (ek >= 0 && attacksFrom(after, m.to).includes(ek)) b += 16;
  if (m.promo) b += 45;
  if (piece === 'Q' && !m.cap && !inCheck(after)) b -= 14;
  return b;
}

const STYLES = { aggressive, cautious, trickster, punisher, assistant };

// ---- avatars: drawn here, one character each ----
const AV = {
  instinct: `<rect width="100" height="100" fill="#2c4a37"/><circle cx="50" cy="52" r="34" fill="#3d6349"/><path d="M36 82c-1-13 2-24 9-33-9-2-16-9-18-17-2-4 0-8 4-9 4-1 8 0 11 2-1-7 0-13 4-19l-2-9c6 3 8 8 9 12l7-8c1 9 0 16-3 21 9 4 15 14 17 25l2 35z" fill="#ebecd0"/><circle cx="40" cy="34" r="3" fill="#2c4a37"/>`,
  salma: `<rect width="100" height="100" fill="#f3b7c8"/><circle cx="50" cy="54" r="26" fill="#f6d2b4"/><path d="M24 52c0-18 11-30 26-30s26 12 26 30c0-6-8-10-13-16-6 6-22 8-32 6-4 2-7 6-7 10z" fill="#5b3a2a"/><path d="M76 46c8 6 8 18 2 24-2-8-2-16-2-24z" fill="#5b3a2a"/><circle cx="41" cy="54" r="3.4" fill="#3a2a22"/><circle cx="59" cy="54" r="3.4" fill="#3a2a22"/><path d="M44 66c4 3 8 3 12 0" stroke="#c4736f" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="60" r="4" fill="#efa0a0" opacity=".6"/><circle cx="70" cy="60" r="4" fill="#efa0a0" opacity=".6"/><path d="M34 82h32c2 6 3 10 4 12H30c1-2 2-6 4-12z" fill="#d96a86"/>`,
  ziad: `<rect width="100" height="100" fill="#a9d5a0"/><circle cx="50" cy="55" r="26" fill="#e8b98e"/><path d="M25 50c2-16 12-25 25-25s23 9 25 25c-4-8-10-12-25-12s-21 4-25 12z" fill="#2f2a25"/><path d="M28 44l6-12 4 8 6-11 5 10 6-9 5 11 6-8 4 11z" fill="#2f2a25"/><circle cx="41" cy="56" r="3.4" fill="#2f2a25"/><circle cx="59" cy="56" r="3.4" fill="#2f2a25"/><path d="M42 68c5 4 11 4 16 0" stroke="#a4573f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 82h36l4 12H28z" fill="#3f7f45"/>`,
  sayed: `<rect width="100" height="100" fill="#c9c2ae"/><circle cx="50" cy="56" r="26" fill="#dcae83"/><path d="M26 44c4-14 12-20 24-20s20 6 24 20c-8-4-16-6-24-6s-16 2-24 6z" fill="#b9b3a4"/><path d="M24 42h52v6H24z" fill="#8d8577"/><circle cx="40" cy="56" r="7.5" fill="none" stroke="#4a423a" stroke-width="2.6"/><circle cx="60" cy="56" r="7.5" fill="none" stroke="#4a423a" stroke-width="2.6"/><path d="M47.5 56h5" stroke="#4a423a" stroke-width="2.6"/><circle cx="40" cy="56" r="2.6" fill="#3a332c"/><circle cx="60" cy="56" r="2.6" fill="#3a332c"/><path d="M40 70c6 2 14 2 20 0" stroke="#6f6459" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M32 84h36l3 10H29z" fill="#7a6b52"/>`,
  marwan: `<rect width="100" height="100" fill="#8f7fd6"/><path d="M22 92c0-22 12-34 28-34s28 12 28 34z" fill="#3c3557"/><circle cx="50" cy="50" r="24" fill="#e3b492"/><path d="M26 48c0-16 10-26 24-26s24 10 24 26c-2-10-10-16-24-16s-22 6-24 16z" fill="#2b2436"/><circle cx="41" cy="50" r="3.2" fill="#2b2436"/><circle cx="59" cy="50" r="3.2" fill="#2b2436"/><path d="M41 63c6 5 12 3 16-2" stroke="#8b5a4a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M68 40l10-6-4 12z" fill="#f7c631"/>`,
  dalida: `<rect width="100" height="100" fill="#e2653f"/><circle cx="50" cy="55" r="26" fill="#c98a5e"/><path d="M22 56c0-20 12-32 28-32s28 12 28 32c0-8-4-14-6-18-8 6-36 6-44 0-2 4-6 10-6 18z" fill="#241a16"/><path d="M30 52h40v10H30z" fill="#1c1a1a" opacity=".92"/><rect x="34" y="52" width="13" height="9" rx="2" fill="#4a4a55"/><rect x="53" y="52" width="13" height="9" rx="2" fill="#4a4a55"/><path d="M47 56h6" stroke="#1c1a1a" stroke-width="3"/><path d="M44 70c4 3 9 3 13 0" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 84h40l3 10H27z" fill="#2c2a3a"/>`,
  rami: `<rect width="100" height="100" fill="#4c7fa8"/><circle cx="50" cy="56" r="26" fill="#d9a273"/><path d="M24 46c0-14 11-22 26-22s26 8 26 22z" fill="#243b52"/><path d="M72 44c10 2 14 8 12 12-4-4-8-8-12-12z" fill="#243b52"/><circle cx="50" cy="26" r="3" fill="#f7c631"/><circle cx="41" cy="57" r="3.2" fill="#2b241f"/><circle cx="59" cy="57" r="3.2" fill="#2b241f"/><path d="M42 68c5 4 11 4 16 0" stroke="#8a5238" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M31 84h38l3 10H28z" fill="#1f3b57"/>`,
  nouga: `<rect width="100" height="100" fill="#3f9d94"/><path d="M28 34l6-16 10 12zM72 34l-6-16-10 12z" fill="#2c6f69"/><circle cx="50" cy="56" r="26" fill="#6fc3b8"/><ellipse cx="40" cy="54" rx="4" ry="5" fill="#173b38"/><ellipse cx="60" cy="54" rx="4" ry="5" fill="#173b38"/><path d="M50 62l-4 4h8z" fill="#e07a7a"/><path d="M44 70c2 3 10 3 12 0" stroke="#173b38" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M24 56h-10M76 56h10" stroke="#2c6f69" stroke-width="2.4"/><path d="M30 84h40l3 10H27z" fill="#2c6f69"/>`,
  prof: `<rect width="100" height="100" fill="#9aa3ad"/><circle cx="50" cy="56" r="26" fill="#e6c1a0"/><path d="M24 46c2-14 12-22 26-22s24 8 26 22c-6-6-14-9-26-9s-20 3-26 9z" fill="#dcdcdc"/><circle cx="40" cy="56" r="9" fill="none" stroke="#2f3a44" stroke-width="2.8"/><circle cx="60" cy="56" r="9" fill="none" stroke="#2f3a44" stroke-width="2.8"/><path d="M49 56h2" stroke="#2f3a44" stroke-width="2.8"/><circle cx="40" cy="56" r="2.8" fill="#2f3a44"/><circle cx="60" cy="56" r="2.8" fill="#2f3a44"/><path d="M40 71c6 3 14 3 20 0" stroke="#7d6a5a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 82h40l2 12H28z" fill="#3b4a58"/>`,
  moallem: `<rect width="100" height="100" fill="#c9a13f"/><path d="M22 50c0-18 13-30 28-30s28 12 28 30c0-4-6-8-10-10H32c-4 2-10 6-10 10z" fill="#f0e6cf"/><path d="M22 50h56v7H22z" fill="#e0d3b4"/><circle cx="50" cy="62" r="24" fill="#d9a97c"/><circle cx="41" cy="60" r="3.2" fill="#2b241f"/><circle cx="59" cy="60" r="3.2" fill="#2b241f"/><path d="M34 74c6 12 26 12 32 0 4 12-6 18-16 18s-20-6-16-18z" fill="#efe9df"/><path d="M42 80c5 3 11 3 16 0" stroke="#a89e8e" stroke-width="2.6" fill="none"/><path d="M30 88h40l2 8H28z" fill="#3f7f45"/>`,
};

export const BOTS = [
  {
    id: 'instinct', name: { ar: 'Instinct', en: 'Instinct' }, level: 7, face: 'instinct', style: 'assistant',
    blurb: { ar: 'أنا، وأعلى تقييم في اللعبة. بحسب أعمق من أي حد، وبحاسب على كل قطعة سايبة، وبقولك رأيي في النقلة أول ما تلعبها.', en: 'Me, the highest rating in the game. I search deeper than anyone here, punish every loose piece, and tell you what I think of a move as soon as you play it.' },
    say: { start: { ar: 'يلا بينا. أنا مش هسيب لك قطعة سايبة.', en: 'Let us go. I will not leave a loose piece alone.' }, win: { ar: 'قربت أوي. راجع النقلات اللي سبت فيها قطعة مكشوفة.', en: 'You were close. Look at the moves where you left a piece loose.' }, lose: { ar: 'كسبتني بجد. النقلة اللي عملتها كانت أحسن من اللي كنت متوقع.', en: 'You beat me properly. That was better than I expected.' } },
    chat: {
      ar: ['بحاسب على كل قطعة سايبة.', 'خد وقتك، أنا مش مستعجل.', 'النقلة دي بتفتح عليك ملكك.', 'شوف القطعة اللي مش محمية دي.', 'لو سبت الحصان ده كده هاخده.', 'الوسط بيتحكم في اللعبة.'],
      en: ['I punish every loose piece.', 'Take your time, I am not in a hurry.', 'That move opens your king.', 'Look at the piece with nothing defending it.', 'Leave that knight there and I will take it.', 'The centre decides the game.'],
    },
  },
  {
    id: 'salma', name: { ar: 'سلمى', en: 'Salma' }, level: 1, face: 'salma', style: 'random',
    blurb: { ar: 'لسه بتتعلم. بتسيب قطع كتير وبتفرح لما تاخد حاجة.', en: 'Still learning. Leaves pieces hanging and lights up when she wins one.' },
    say: { start: { ar: 'يلا نلعب! أنا لسه بتعلم.', en: 'Let’s play! I’m still learning.' }, win: { ar: 'كسبت؟! مش مصدقة نفسي.', en: 'I won?! I don’t believe it.' }, lose: { ar: 'مبروك! علمني إزاي عملتها.', en: 'Well done! Teach me how you did that.' } },
  },
  {
    id: 'ziad', name: { ar: 'زياد', en: 'Ziad' }, level: 2, face: 'ziad', style: 'aggressive',
    blurb: { ar: 'بيحب ياخد أي قطعة قدامه، ومش بيفكر كتير في اللي ورا.', en: 'Takes anything within reach and rarely thinks about what comes back.' },
    say: { start: { ar: 'أنا هاخد قطعك كلها.', en: 'I’m taking all your pieces.' }, win: { ar: 'قلتلك، الأخذ هو اللعب.', en: 'Told you. Taking is the game.' }, lose: { ar: 'خدت مني كل حاجة… تاني.', en: 'You took everything. Again.' } },
  },
  {
    id: 'sayed', name: { ar: 'العم سيد', en: 'Uncle Sayed' }, level: 2, face: 'sayed', style: 'cautious',
    blurb: { ar: 'حذر. بيدافع وبيرجع ورا، ونادراً ما يغلط في حاجة مكشوفة.', en: 'Cautious. Defends, retreats, and almost never leaves a piece hanging.' },
    say: { start: { ar: 'خد وقتك، أنا مش مستعجل.', en: 'Take your time. I’m in no rush.' }, win: { ar: 'الصبر بيكسب.', en: 'Patience wins.' }, lose: { ar: 'شاطر يا وله، شاطر.', en: 'Clever, kid. Very clever.' } },
  },
  {
    id: 'marwan', name: { ar: 'مروان', en: 'Marwan' }, level: 3, face: 'marwan', style: 'trickster',
    blurb: { ar: 'بيدور على الشوكات. بيحب يحبس قطعتين ورا حصانه.', en: 'Hunts forks. Likes to trap two pieces behind his knight.' },
    say: { start: { ar: 'خد بالك من حصاني.', en: 'Watch my knight.' }, win: { ar: 'الشوكة أهي، من أولها.', en: 'There’s the fork, right at the start.' }, lose: { ar: 'شوفت الشوكة؟ لأ؟ طب خير.', en: 'You saw the fork? No? Never mind.' } },
  },
  {
    id: 'dalida', name: { ar: 'داليدا', en: 'Dalida' }, level: 4, face: 'dalida', style: 'aggressive',
    blurb: { ar: 'هجومية. بتحب الكش وبتفتح على ملكك بدري.', en: 'Attacking. Loves checks and comes at your king early.' },
    say: { start: { ar: 'أنا هجوم من أول نقلة.', en: 'I attack from move one.' }, win: { ar: 'الملك بتاعك مكنش عنده فرصة.', en: 'Your king never had a chance.' }, lose: { ar: 'هجومي كان أسرع من اللازم.', en: 'My attack came too fast for me.' } },
  },
  {
    id: 'rami', name: { ar: 'كابتن رامي', en: 'Captain Rami' }, level: 4, face: 'rami', style: 'solid',
    blurb: { ar: 'متوازن. بيطوّر قطعه الأول وبعدين يضغط. مش بياخد مخاطرة.', en: 'Balanced. Develops first, then squeezes. Takes no risks.' },
    say: { start: { ar: 'خطة، صبر، وبعدين ضغط.', en: 'Plan, patience, then pressure.' }, win: { ar: 'الخطة مشيت زي ما رسمتها.', en: 'The plan worked exactly as drawn.' }, lose: { ar: 'خطتي كانت أبطأ منك.', en: 'My plan was a move too slow.' } },
  },
  {
    id: 'nouga', name: { ar: 'نوجا', en: 'Nouga' }, level: 5, face: 'nouga', style: 'trickster',
    blurb: { ar: 'ماكرة. بتعمل فخاخ وشوكات من مكان مش متوقع.', en: 'Sly. Sets traps and forks from squares you didn’t check.' },
    say: { start: { ar: 'مش هتعرف أنا رايحة فين.', en: 'You won’t see where I’m going.' }, win: { ar: 'الفخ كان مفتوح من زمان.', en: 'The trap was open the whole time.' }, lose: { ar: 'شفت الفخ قبل ما أدخل فيه.', en: 'You saw the trap before I fell in.' } },
  },
  {
    id: 'prof', name: { ar: 'البروفيسور', en: 'The Professor' }, level: 5, face: 'prof', style: 'punisher',
    blurb: { ar: 'بيرد على كل غلطة. أي قطعة مكشوفة هتضيع.', en: 'Punishes everything. Any loose piece is gone.' },
    say: { start: { ar: 'كل غلطة لها تمن هنا.', en: 'Every mistake has a price here.' }, win: { ar: 'الغلطة كانت في النقلة ١٢.', en: 'The mistake was on move 12.' }, lose: { ar: 'تحليل جيد. أهنيك.', en: 'Good play. I mean that.' } },
  },
  {
    id: 'moallem', name: { ar: 'المعلم', en: 'The Master' }, level: 6, face: 'moallem', style: 'solid',
    blurb: { ar: 'أقوى واحد. بيحسب ٥ نقلات قدام ومش بيرحم.', en: 'The strongest one. Looks five moves ahead and doesn’t let go.' },
    say: { start: { ar: 'الرقعة بتتكلم. اسمعها.', en: 'The board talks. Listen to it.' }, win: { ar: 'الدرس ده هتفتكره.', en: 'You’ll remember this lesson.' }, lose: { ar: 'أنت أحسن من اللي كنت متوقع.', en: 'You’re better than I expected.' } },
  },
];

export const STYLE = {
  random: { ar: 'عشوائي', en: 'Unpredictable' },
  aggressive: { ar: 'هجومي', en: 'Aggressive' },
  cautious: { ar: 'حذر', en: 'Cautious' },
  trickster: { ar: 'مخادع', en: 'Tricky' },
  punisher: { ar: 'بيرد على الغلط', en: 'Punishing' },
  solid: { ar: 'متوازن', en: 'Solid' },
  assistant: { ar: 'المنسّق', en: 'Assistant' },
};

export function botById(id) {
  return BOTS.find((b) => b.id === id) || BOTS[0];
}

// Search config for a bot: its level's strength plus its own character.
export function botConfig(bot) {
  const lv = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 }[bot.level] || 3;
  const base = {
    1: { depth: 1, noise: 400, random: 0.35, time: 200 },
    2: { depth: 1, noise: 150, random: 0.12, time: 300 },
    3: { depth: 2, noise: 60, random: 0.03, time: 600 },
    4: { depth: 3, noise: 25, random: 0, time: 1200 },
    5: { depth: 4, noise: 0, random: 0, time: 2200 },
    6: { depth: 5, noise: 0, random: 0, time: 3500 },
    7: { depth: 6, noise: 0, random: 0, time: 2000 },
  }[lv];
  const fn = STYLES[bot.style];
  const cfg = { ...base, id: lv };
  if (fn) {
    cfg.bias = fn;
    cfg.styleWindow = lv <= 2 ? 0 : lv === 3 ? 90 : lv === 4 ? 70 : lv === 7 ? 22 : 50;
  }
  return cfg;
}

export function avatarSVG(bot, cls = '') {
  const art = AV[bot.face] || AV.salma;
  return `<svg class="av ${cls}" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
}
