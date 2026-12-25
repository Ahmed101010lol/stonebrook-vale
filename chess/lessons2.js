// The second half of the lessons: openings, more tactics, mates, endgames.
// Same shape as lessons.js, both languages, and every puzzle is engine-checked.
export const LESSONS2 = [
  {
    id: 'principles',
    tag: { ar: 'افتتاح', en: 'Opening' },
    title: { ar: 'أول نقلة: النص', en: 'First move: take the centre' },
    lines: {
      ar: [
        'البداية الصح إنك تحط بيدق في النص، في e4 أو d4.',
        'اللي بيحكم النص بيحكم اللعبة: قطعه بتوصل لمربعات أكتر.',
        'متطلعش الوزير بدري ومتقدمش بيادق كتير من غير سبب.',
      ],
      en: [
        'Start by putting a pawn in the centre, on e4 or d4.',
        'Whoever controls the centre controls the game: their pieces reach more squares.',
        'Do not bring the queen out early, and do not push pawns without a reason.',
      ],
    },
    demo: { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', mode: 'moves', task: { ar: 'جرّب e4 و d4 وشوف الفرق في عدد المربعات اللي قطعك بتوصلها.', en: 'Try e4 and d4 and watch how many more squares your pieces reach.' } },
    puzzles: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', goal: 'center', solution: 'e4', hint: { ar: 'بيدق في النص.', en: 'A pawn into the centre.' }, why: { ar: 'e4 بيحط بيدق في النص ويفتح الطريق للفيل والوزير.', en: 'e4 puts a pawn in the centre and opens the way for the bishop and queen.' } },
      { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', goal: 'develop', solution: 'Nf3', hint: { ar: 'طلّع حصان ناحية النص.', en: 'Bring a knight towards the centre.' }, why: { ar: 'الحصان بيطوّر قطعة ويهدد بيدق e5.', en: 'The knight develops a piece and hits the e5 pawn.' } },
    ],
  },
  {
    id: 'development',
    tag: { ar: 'افتتاح', en: 'Opening' },
    title: { ar: 'طوّر قطعك بسرعة', en: 'Develop your pieces' },
    lines: {
      ar: [
        'كل نقلة في الافتتاح المفروض تطلّع قطعة جديدة.',
        'الحصان والفيل قبل الرخ والوزير.',
        'القطعة اللي قافلة في مكانها مش بتعمل حاجة.',
      ],
      en: [
        'Every move in the opening should bring out a new piece.',
        'Knights and bishops first, rooks and queen later.',
        'A piece stuck at home is doing nothing.',
      ],
    },
    demo: { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', mode: 'moves', task: { ar: 'شوف الحصانين والفيلين: دول أول اللي لازم يطلعوا.', en: 'Look at the two knights and two bishops: those are the ones to bring out first.' } },
    puzzles: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', goal: 'develop', solution: 'Nf3', hint: { ar: 'حصان يطلع من مكانه.', en: 'A knight leaving its square.' }, why: { ar: 'الحصان دخل اللعب بدل ما يقف في مكانه.', en: 'The knight is in the game instead of sitting at home.' } },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', goal: 'develop', solution: 'Bc4', hint: { ar: 'الفيل على c4 بيبص على f7.', en: 'The bishop on c4 looks straight at f7.' }, why: { ar: 'الفيل طلع وبقى بيبص على مربع ضعيف جنب ملك الخصم.', en: 'The bishop is out and already eyeing a weak square next to their king.' } },
    ],
  },
  {
    id: 'knightfork',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'شوكة الحصان على الوزير', en: 'The knight fork on the queen' },
    lines: {
      ar: [
        'الحصان أخطر شوكة لأنه بينط ومحدش شايفه.',
        'لو الشوكة على الملك، الخصم لازم يرد على الكش، وانت بتاخد الوزير.',
        'دور على مربعات الحصان الغريبة، مش بس اللي قدامك.',
      ],
      en: [
        'The knight is the most dangerous forker because it jumps and nobody sees it coming.',
        'If the fork checks the king, they must answer the check and you take the queen.',
        'Look at the odd squares a knight can reach, not just the ones in front of you.',
      ],
    },
    demo: { fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الحصان وشوف المربع اللي بيهدد منه الملك والرخ.', en: 'Tap the knight and find the square that hits the king and the rook at once.' } },
    puzzles: [
      { fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Nc7+', hint: { ar: 'كش مع تهديد الرخ.', en: 'Check and a rook threat.' }, why: { ar: 'كش، والملك لما يبعد الحصان بياخد الرخ.', en: 'Check; when the king steps away, the knight takes the rook.' } },
      { fen: '2r1k3/8/8/1N6/8/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Nd6+', hint: { ar: 'الحصان بيهدد الملك والرخ من نفس المربع.', en: 'One square hits the king and the rook.' }, why: { ar: 'كش مزدوج التهديد: الملك يهرب والرخ يضيع.', en: 'Check and a rook threat: the king moves and the rook is lost.' } },
    ],
  },
  {
    id: 'pawnfork',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'شوكة البيدق', en: 'The pawn fork' },
    lines: {
      ar: [
        'البيدق أضعف قطعة، وبيربح قطع كبيرة بالشوكة.',
        'البيدق بيهدد مربعين قدامه بالجنب، فحط قطعتين الخصم في المربعين دول.',
        'لو البيدق محمي، الخصم مش هيقدر ياخده.',
      ],
      en: [
        'The pawn is the cheapest piece and it wins big ones with a fork.',
        'A pawn attacks the two squares diagonally in front of it, so put two enemy pieces there.',
        'If the pawn is defended, they cannot simply take it.',
      ],
    },
    demo: { fen: '7k/8/8/3n1b2/8/4P3/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على البيدق e3 وشوف هو بيهدد إيه لو طلع e4.', en: 'Tap the e3 pawn and see what it hits if it goes to e4.' } },
    puzzles: [
      { fen: '7k/8/8/3n1b2/8/4P3/8/4K3 w - - 0 1', goal: 'fork', solution: 'e4', hint: { ar: 'خطوة واحدة قدام، والقطعتين في الجناب.', en: 'One step forward, with a piece on each diagonal.' }, why: { ar: 'البيدق بيهدد الحصان والفيل في نفس الوقت.', en: 'The pawn hits the knight and the bishop at once.' } },
      { fen: '8/8/8/2k1q3/8/2BP4/8/7K w - - 0 1', goal: 'fork', solution: 'd4', hint: { ar: 'البيدق محمي بالفيل، فالملك مش هيقدر ياخده.', en: 'The bishop defends the pawn, so the king cannot take it.' }, why: { ar: 'شوكة على الملك والوزير، والبيدق محمي فالملك لازم يبعد.', en: 'A fork on king and queen, and the pawn is defended, so the king must move.' } },
    ],
  },
  {
    id: 'rookfork',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'شوكة الرخ', en: 'The rook fork' },
    lines: {
      ar: [
        'الرخ بيهدد صف وعمود كاملين، فأي قطعتين على نفس الصف بيبقوا هدفين.',
        'كش بالرخ على الصف بيبقى شوكة على كل حاجة على الصف ده.',
        'الرخ بيشتغل أحسن لما الصفوف تبقى فاضية.',
      ],
      en: [
        'A rook controls a whole rank and file, so two pieces on one rank are two targets.',
        'A rook check along a rank forks everything else on that rank.',
        'Rooks work best when the ranks are open.',
      ],
    },
    demo: { fen: 'q5k1/8/8/8/8/8/8/4R1K1 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الرخ وشوف الصف التامن.', en: 'Tap the rook and look along the eighth rank.' } },
    puzzles: [
      { fen: 'q5k1/8/8/8/8/8/8/4R1K1 w - - 0 1', goal: 'fork', solution: 'Re8+', hint: { ar: 'كش في نفس الوقت بيهدد الوزير.', en: 'Check and a queen threat in one move.' }, why: { ar: 'الرخ بيكش الملك وبياخد الوزير بعدها.', en: 'The rook checks the king and takes the queen next move.' } },
      { fen: '1q4k1/8/8/8/8/8/8/4R1K1 w - - 0 1', goal: 'fork', solution: 'Re8+', hint: { ar: 'نفس الفكرة: الصف التامن.', en: 'Same idea: the eighth rank.' }, why: { ar: 'كش، والوزير على f8 مش هيلحق يتحرك.', en: 'Check, and the queen on f8 has no time to move.' } },
    ],
  },
  {
    id: 'pin2',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'التثبيت على الملك', en: 'Pinning to the king' },
    lines: {
      ar: [
        'القطعة المثبتة على الملك ممنوعة تتحرك خالص.',
        'يعني تقدر تهاجمها وهي مش قادرة تهرب.',
        'الفيل والرخ والوزير بيعملوا التثبيت من بعيد.',
      ],
      en: [
        'A piece pinned to its king cannot move at all.',
        'So you can attack it knowing it will not run away.',
        'Bishops, rooks and queens pin from a distance.',
      ],
    },
    demo: { fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', mode: 'moves', task: { ar: 'الفيل على f1 يقدر يطلع b5. جرّب وشوف الحصان بيعمل إيه.', en: 'The bishop on f1 can go to b5. Try it and watch the knight.' } },
    puzzles: [
      { fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', goal: 'pin', solution: 'Bb5', hint: { ar: 'الفيل يقف على نفس قُطر الملك.', en: 'Put the bishop on the king’s diagonal.' }, why: { ar: 'الحصان على c6 بقى مثبت على الملك ومش قادر يتحرك.', en: 'The knight on c6 is pinned to the king and cannot move.' } },
      { fen: '4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1', goal: 'pin', solution: 'Re1', hint: { ar: 'الرخ في نفس عمود الملك والحصان.', en: 'The rook belongs on the king and knight’s file.' }, why: { ar: 'الحصان مثبت على الملك في العمود e.', en: 'The knight is pinned to the king on the e-file.' } },
    ],
  },
  {
    id: 'skewer2',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'الالتفاف على الوزير', en: 'Skewering the queen' },
    lines: {
      ar: [
        'الالتفاف بيكش القطعة الغالية عشان تاخد اللي وراها.',
        'لو الملك قدام الوزير على نفس الخط، الكش بيكسب الوزير.',
        'بيفرق عن التثبيت في الترتيب: هنا الغالي قدام.',
      ],
      en: [
        'A skewer checks the valuable piece so you can take what stands behind it.',
        'If the king is in front of the queen on one line, the check wins the queen.',
        'It is a pin with the order swapped: the valuable piece is in front.',
      ],
    },
    demo: { fen: '7q/8/8/4k3/8/8/8/2B3K1 w - - 0 1', mode: 'moves', task: { ar: 'الملك والوزير على نفس القُطر. جرّب الفيل.', en: 'King and queen sit on one diagonal. Try the bishop.' } },
    puzzles: [
      { fen: '7q/8/8/4k3/8/8/8/2B3K1 w - - 0 1', goal: 'skewer', solution: 'Bb2+', hint: { ar: 'الفيل يقف على القُطر اللي فيه الملك والوزير.', en: 'Put the bishop on the diagonal through the king and queen.' }, why: { ar: 'كش، والملك لما يبعد الفيل بياخد الوزير.', en: 'Check; the king moves and the bishop takes the queen.' } },
      { fen: '4q3/8/8/4k3/8/8/8/3R2K1 w - - 0 1', goal: 'skewer', solution: 'Re1+', hint: { ar: 'الرخ في العمود اللي فيه الملك والوزير.', en: 'The rook goes on the file through the king and queen.' }, why: { ar: 'كش على العمود، والوزير ورا الملك.', en: 'A check down the file, with the queen behind the king.' } },
    ],
  },
  {
    id: 'queenmate',
    tag: { ar: 'كش مات', en: 'Checkmate' },
    title: { ar: 'كش مات بالوزير', en: 'Mating with the queen' },
    lines: {
      ar: [
        'الوزير لوحده مش بيعمل مات، محتاج ملكك أو قطعة تانية تغطي الهروب.',
        'أشهر شكل: الوزير على الصف الأخير والملك محبوس ورا بيادقه.',
        'قبل ما تلعب، عدّ مربعات هروب الملك: لو مفيش ولا واحد، دي مات.',
      ],
      en: [
        'A queen alone cannot mate. She needs your king or another piece to cover the escapes.',
        'The classic shape: the queen lands on the back rank while the king is boxed in by its pawns.',
        'Before you move, count the king’s escape squares. None left means mate.',
      ],
    },
    demo: { fen: '6k1/5ppp/8/3Q4/8/8/5PPP/6K1 w - - 0 1', mode: 'moves', task: { ar: 'الوزير بيشوف الصف التامن. جرّب وشوف الملك بيهرب فين.', en: 'The queen sees the eighth rank. Try it and see where the king can run.' } },
    puzzles: [
      { fen: '6k1/5ppp/8/3Q4/8/8/5PPP/6K1 w - - 0 1', goal: 'mate', solution: 'Qd8#', hint: { ar: 'الصف التامن فاضي تماماً.', en: 'The eighth rank is completely empty.' }, why: { ar: 'الوزير قفل الصف التامن، والبيادق حبست الملك.', en: 'The queen owns the eighth rank and their own pawns trap the king.' } },
      { fen: '6k1/6pp/8/8/8/8/8/4Q1K1 w - - 0 1', goal: 'mate', solution: 'Qe8#', hint: { ar: 'الوزير يطلع للصف التامن.', en: 'The queen goes to the eighth rank.' }, why: { ar: 'كش مات: الملك محبوس في g8 ومفيش مربع فاضي.', en: 'Mate: the king is stuck on g8 with no square to go to.' } },
    ],
  },
  {
    id: 'laddermate',
    tag: { ar: 'كش مات', en: 'Checkmate' },
    title: { ar: 'كش مات بالرخين', en: 'The ladder mate' },
    lines: {
      ar: [
        'رخين بيقدروا يعملوا مات لوحدهم من غير ملك.',
        'واحد بيقفل صف والملك بيتحرك، والتاني بيقفل الصف اللي بعده.',
        'زي السلم: كل رخ بيقفل درجة، لحد ما الملك يبقى على الحرف.',
      ],
      en: [
        'Two rooks mate on their own, without the king.',
        'One rook takes a rank, the king steps back, the other rook takes the next rank.',
        'It works like a ladder: each rook closes a rung until the king is on the edge.',
      ],
    },
    demo: { fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', mode: 'moves', task: { ar: 'رخ على a7 ورخ على b1. جرّب تلعب بالرخ اللي تحت.', en: 'One rook on a7, one on b1. Try moving the lower rook.' } },
    puzzles: [
      { fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', solution: 'Rb8#', hint: { ar: 'الرخ التاني يطلع للصف التامن.', en: 'The other rook goes to the eighth rank.' }, why: { ar: 'الصف السابع والثامن مقفولين: مات.', en: 'Ranks seven and eight are both closed: mate.' } },
      { fen: 'k7/7R/8/8/8/8/8/6R1 w - - 0 1', goal: 'mate', solution: 'Rg8#', hint: { ar: 'الصف التامن فاضي.', en: 'The eighth rank is empty.' }, why: { ar: 'الرخ على a8 قفل الصف، والرخ على g7 قفل السابع.', en: 'The rook on a8 closes the eighth rank and the one on g7 closes the seventh.' } },
    ],
  },
  {
    id: 'smothered',
    tag: { ar: 'كش مات', en: 'Checkmate' },
    title: { ar: 'كش مات محبوس', en: 'The smothered mate' },
    lines: {
      ar: [
        'لما ملك الخصم يبقى محبوس بقطعه هو نفسه، الحصان بيعمل مات لوحده.',
        'الحصان بيكش من مربع الملك مش قادر ياخده فيه.',
        'دي أجمل مات في الشطرنج، وبتظهر كتير في المباريات.',
      ],
      en: [
        'When a king is smothered by its own pieces, a knight can mate alone.',
        'The knight checks from a square the king cannot reach.',
        'It is the prettiest mate in chess, and it turns up in real games.',
      ],
    },
    demo: { fen: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1', mode: 'moves', task: { ar: 'الملك محبوس في h8. دوس على الحصان وشوف المربع اللي بيكش منه.', en: 'The king is boxed in on h8. Tap the knight and find the checking square.' } },
    puzzles: [
      { fen: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1', goal: 'mate', solution: 'Nf7#', hint: { ar: 'الحصان بيكش الملك وملكش مكان يهرب فيه.', en: 'The knight checks and the king has nowhere to go.' }, why: { ar: 'الرخ والبيادق حبسوا الملك، والحصان عمل المات.', en: 'The rook and pawns trapped the king and the knight delivered mate.' } },
      { fen: 'kr6/pp6/8/1N6/8/8/8/6K1 w - - 0 1', goal: 'mate', solution: 'Nc7#', hint: { ar: 'نفس الفكرة على الناحية التانية.', en: 'The same idea on the other side.' }, why: { ar: 'الملك في a8 محبوس، والحصان على c7 بيعمل مات.', en: 'The king on a8 is smothered and the knight on c7 mates.' } },
    ],
  },
  {
    id: 'promo2',
    tag: { ar: 'نهاية', en: 'Endgame' },
    title: { ar: 'الترقية بالتهديد', en: 'Promotion with a threat' },
    lines: {
      ar: [
        'البيدق اللي قرب من آخر صف بيبقى خطر حقيقي.',
        'الترقية بتبقى أقوى لما تكون بتاخد قطعة في نفس الوقت.',
        'الوزير مش دايمًا الاختيار الوحيد، بس هو اللي بيكسب في الأغلب.',
      ],
      en: [
        'A pawn near the last rank is a real threat.',
        'Promotion is strongest when it comes with a capture.',
        'The queen is not always the only choice, but it is usually the winning one.',
      ],
    },
    demo: { fen: '1r6/P7/8/8/8/8/8/k6K w - - 0 1', mode: 'moves', task: { ar: 'البيدق على a7 والرخ الأسود جنبه. جرّب.', en: 'The pawn is on a7 with the black rook beside it. Try it.' } },
    puzzles: [
      { fen: '8/1P6/8/8/8/8/8/1k5K w - - 0 1', goal: 'promo', solution: 'b8=Q', hint: { ar: 'خطوة واحدة لآخر صف.', en: 'One square to the last rank.' }, why: { ar: 'البيدق بقى وزير.', en: 'The pawn is a queen.' } },
      { fen: '1r6/P7/8/8/8/8/8/k6K w - - 0 1', goal: 'promo', solution: 'axb8=Q', hint: { ar: 'خد الرخ ورقّي في نفس النقلة.', en: 'Take the rook and promote in one move.' }, why: { ar: 'خدت الرخ وبقى عندك وزير في نقلة واحدة.', en: 'You take the rook and get a queen in a single move.' } },
    ],
  },
  {
    id: 'defense',
    tag: { ar: 'دفاع', en: 'Defence' },
    title: { ar: 'الدفاع ضد الكش', en: 'Defending against check' },
    lines: {
      ar: [
        'أول حاجة تعملها لما تكون في كش: عدّ الحلول الثلاثة.',
        'خد القطعة اللي بتكش، أو سد الطريق، أو حرّك الملك.',
        'أحسن حل هو اللي بيسيبك في وضع أحسن، مش بس اللي بيخلص من الكش.',
      ],
      en: [
        'When you are in check, count the three answers first.',
        'Take the checking piece, block the line, or move the king.',
        'The best answer leaves you better, not merely out of check.',
      ],
    },
    demo: { fen: '5R2/8/8/8/8/8/8/r5K1 w - - 0 1', mode: 'moves', task: { ar: 'الرخ الأسود بيكش على الصف الأول. شوف كل الحلول.', en: 'The black rook checks along the first rank. Look at every answer.' } },
    puzzles: [
      { fen: '5R2/8/8/8/8/8/8/r5K1 w - - 0 1', goal: 'escape', solution: 'Rf1', hint: { ar: 'حط الرخ في الطريق.', en: 'Put the rook in the way.' }, why: { ar: 'سدّيت الكش بالرخ، وملكك بقى آمن.', en: 'You blocked the check with the rook and your king is safe.' } },
      { fen: '4r3/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'escape', solution: 'Kd1', hint: { ar: 'ابعد الملك عن العمود.', en: 'Get the king off the file.' }, why: { ar: 'الملك خرج من العمود اللي فيه الرخ.', en: 'The king steps off the rook’s file.' } },
    ],
  },
  {
    id: 'doublecheck',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'الكش المزدوج', en: 'Double check' },
    lines: {
      ar: [
        'الكش المزدوج: قطعتين بيكشوا في نفس الوقت.',
        'الخصم مش قادر يسد الطريق ولا ياخد القطعة، لازم يحرك الملك.',
        'ده أقوى كش في الشطرنج، وغالباً بيجيب مات.',
      ],
      en: [
        'Double check: two pieces give check at the same time.',
        'They cannot block or capture their way out. The king has to move.',
        'It is the strongest check in chess and it often ends in mate.',
      ],
    },
    demo: { fen: '4k3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', mode: 'moves', task: { ar: 'الحصان قافل طريق الرخ. جرّب تحرّكه بعيد.', en: 'The knight blocks the rook. Move it away.' } },
    puzzles: [
      { fen: '4k3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Nc6+', hint: { ar: 'الحصان يبعد عن العمود ويبقى هو نفسه بيهدد.', en: 'The knight steps off the file and threatens something itself.' }, why: { ar: 'كش مكتشف من الرخ، والحصان بقى بيهدد مربعات مهمة.', en: 'Discovered check from the rook, and the knight now hits key squares.' } },
      { fen: '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Bb5+', hint: { ar: 'الفيل يبعد عن العمود ويبقى هو كمان بيكش.', en: 'The bishop leaves the file and checks as well.' }, why: { ar: 'كش من الفيل وكش من الرخ: كش مزدوج.', en: 'The bishop checks and the rook’s check appears too: double check.' } },
    ],
  },
  {
    id: 'queenfork',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'شوكة الوزير', en: 'The queen fork' },
    lines: {
      ar: [
        'الوزير بيوصل لأي حاجة تقريباً، فشوكته صعبة جداً تتشاف.',
        'دور على مربع الوزير منه بيلمس قطعتين غاليين.',
        'خد بالك: الوزير نفسه لازم يبقى في أمان.',
      ],
      en: [
        'The queen reaches almost everything, so her forks are hard to spot.',
        'Look for a queen square that touches two valuable pieces.',
        'Watch out: the queen herself has to be safe.',
      ],
    },
    demo: { fen: '3r2k1/r7/8/8/8/4Q3/8/6K1 w - - 0 1', mode: 'moves', task: { ar: 'فيه رخين للخصم. جرّب تلاقي مربع الوزير اللي بيلمس الاتنين.', en: 'There are two black rooks. Find the queen square that touches both.' } },
    puzzles: [
      { fen: '3r2k1/r7/8/8/8/4Q3/8/6K1 w - - 0 1', goal: 'fork', solution: 'Qd4', hint: { ar: 'مربع الوزير بيشوف الصف والعمود والقُطر.', en: 'The queen square sees a rank, a file and a diagonal.' }, why: { ar: 'الوزير بيهدد الرخين في نفس الوقت، وواحد منهم هيضيع.', en: 'The queen hits both rooks at once and one of them is lost.' } },
      { fen: '3r2k1/8/8/8/8/4Q3/r7/6K1 w - - 0 1', goal: 'fork', solution: 'Qe8+', hint: { ar: 'كش مع تهديد الرخ.', en: 'Check and a rook threat.' }, why: { ar: 'كش، والملك يبعد والرخ على a8 يضيع.', en: 'Check; the king moves and the rook on a8 falls.' } },
    ],
  },
];
