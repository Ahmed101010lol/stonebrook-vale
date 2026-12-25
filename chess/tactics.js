// The tactics library: named patterns he can open any time, each with an
// explanation, a board showing it, and puzzles to practise it.
// Every puzzle is checked by test/tactics.mjs against the engine.
export const TACTICS = [
  {
    id: 'fork',
    icon: '♞',
    name: { ar: 'الشوكة', en: 'The fork' },
    idea: {
      ar: 'قطعة واحدة بتهدد قطعتين في نفس الوقت. الخصم يقدر ينقذ واحدة بس، فالتانية بتضيع. الحصان أشهر واحد بيعملها لأن الخصم مش شايفه بسهولة، ولو الشوكة على الملك لازم يرد على الكش الأول.',
      en: 'One piece attacks two things at once. They can only save one, so the other falls. The knight is the classic forker because it is easy to miss, and if the fork checks the king they have to answer the check first.',
    },
    demo: { fen: '4k3/3q1r2/8/4N3/8/8/8/4K3 w - - 0 1', task: { ar: 'الحصان على e5 بيهدد الوزير والرخ مع بعض. دوس عليه.', en: 'The knight on e5 hits the queen and the rook together. Tap it.' } },
    puzzles: [
      { fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Nc7+', hint: { ar: 'كش مع تهديد الرخ.', en: 'Check and a rook threat.' }, why: { ar: 'كش، والملك لما يبعد الحصان بياخد الرخ.', en: 'Check; the king steps away and the knight takes the rook.' } },
      { fen: '2r1k3/8/8/1N6/8/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Nd6+', hint: { ar: 'مربع واحد بيهدد الملك والرخ.', en: 'One square hits the king and the rook.' }, why: { ar: 'كش وتهديد للرخ في نفس النقلة.', en: 'Check and a rook threat in one move.' } },
    ],
  },
  {
    id: 'pawnfork',
    icon: '♟',
    name: { ar: 'شوكة البيدق', en: 'The pawn fork' },
    idea: {
      ar: 'أرخص قطعة على الرقعة بتكسب أغلى القطع. البيدق بيهدد المربعين اللي قدامه بالجنب، فلو حطيت قطعتين للخصم هناك، واحدة منهم بتضيع. ولو البيدق محمي، الملك نفسه مش هيقدر ياخده.',
      en: 'The cheapest piece on the board wins the most expensive ones. A pawn attacks the two squares diagonally in front of it, so two enemy pieces there are two targets. If the pawn is defended, even the king cannot take it.',
    },
    demo: { fen: '7k/8/8/3n1b2/8/4P3/8/4K3 w - - 0 1', task: { ar: 'دوس على البيدق e3 وشوف هو بيهدد إيه لو طلع e4.', en: 'Tap the e3 pawn and see what it hits on e4.' } },
    puzzles: [
      { fen: '7k/8/8/3n1b2/8/4P3/8/4K3 w - - 0 1', goal: 'fork', solution: 'e4', hint: { ar: 'خطوة واحدة قدام، وقطعة على كل جنب.', en: 'One step forward, a piece on each diagonal.' }, why: { ar: 'البيدق بيهدد الحصان والفيل في نفس الوقت.', en: 'The pawn hits the knight and the bishop at once.' } },
      { fen: '8/8/8/2k1q3/8/2BP4/8/7K w - - 0 1', goal: 'fork', solution: 'd4', hint: { ar: 'البيدق محمي بالفيل.', en: 'The bishop defends the pawn.' }, why: { ar: 'شوكة على الملك والوزير، والبيدق محمي فالملك مش هياخده.', en: 'A fork on king and queen, and the pawn is defended so the king cannot take it.' } },
    ],
  },
  {
    id: 'pin',
    icon: '♝',
    name: { ar: 'التثبيت', en: 'The pin' },
    idea: {
      ar: 'قطعة الخصم ممنوعة تتحرك لأن وراها حاجة أغلى. لو وراها الملك، دي قطعة مثبتة تماماً: تقدر تهاجمها وهي مش قادرة تهرب. الفيل والرخ والوزير بيعملوا التثبيت من بعيد.',
      en: 'An enemy piece cannot move because something more valuable stands behind it. If the king is behind it, the piece cannot move at all, so you can attack it knowing it will not run. Bishops, rooks and queens pin from a distance.',
    },
    demo: { fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', task: { ar: 'الفيل يقدر يطلع b5 ويقفل الحصان. جرّب.', en: 'The bishop can go to b5 and freeze the knight. Try it.' } },
    puzzles: [
      { fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', goal: 'pin', solution: 'Bb5', hint: { ar: 'نفس قُطر الملك.', en: 'The king’s diagonal.' }, why: { ar: 'الحصان مثبت على الملك ومش قادر يتحرك.', en: 'The knight is pinned to the king and cannot move.' } },
      { fen: '4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1', goal: 'pin', solution: 'Re1', hint: { ar: 'نفس عمود الملك والحصان.', en: 'The king and knight’s file.' }, why: { ar: 'الحصان مثبت على العمود e.', en: 'The knight is pinned on the e-file.' } },
    ],
  },
  {
    id: 'skewer',
    icon: '♜',
    name: { ar: 'الالتفاف', en: 'The skewer' },
    idea: {
      ar: 'التثبيت بالمقلوب: الغالي قدام والرخيص وراه. بتكش القطعة الغالية، فلما تهرب بتاخد اللي وراها. أكتر حاجة بتحصل مع الملك قدام الوزير أو الرخ.',
      en: 'A pin with the order swapped: the valuable piece is in front and the cheap one behind. You check the valuable piece, it moves, and you take what was behind it. It shows up most with a king in front of a queen or rook.',
    },
    demo: { fen: 'qk6/8/8/8/8/8/8/3R3K w - - 0 1', task: { ar: 'الملك قدام والوزير وراه. دوس على الرخ.', en: 'The king is in front with the queen behind. Tap the rook.' } },
    puzzles: [
      { fen: 'qk6/8/8/8/8/8/8/3RK3 w - - 0 1', goal: 'skewer', solution: 'Rd8+', hint: { ar: 'الرخ جنب الملك على الصف التامن.', en: 'The rook next to the king on the eighth rank.' }, why: { ar: 'كش، والملك لما يبعد الرخ بياخد الوزير.', en: 'Check; the king moves and the rook takes the queen.' } },
      { fen: '4r3/8/8/4k3/8/8/8/3R2K1 w - - 0 1', goal: 'skewer', solution: 'Re1+', hint: { ar: 'كش على العمود، والرخ التاني وراه.', en: 'Check down the file with the other rook behind.' }, why: { ar: 'كش، والرخ اللي ورا الملك بيضيع.', en: 'Check, and the rook behind the king is lost.' } },
    ],
  },
  {
    id: 'discovered',
    icon: '✦',
    name: { ar: 'الهجوم المكتشف', en: 'The discovered attack' },
    idea: {
      ar: 'قطعة تتحرك وتفتح الطريق لقطعة تانية وراها. الاتنين بيهددوا في نفس الوقت، والخصم بيشوف واحدة بس. أقوى شكل ليها لما القطعة اللي ورا بتكش الملك.',
      en: 'One piece steps aside and opens the line for the piece behind it. Both are attacking at once and they only see one. The strongest version is when the piece behind gives check.',
    },
    demo: { fen: '4k3/8/8/8/4N3/8/8/4R2K w - - 0 1', task: { ar: 'الحصان قافل طريق الرخ. حرّكه.', en: 'The knight blocks the rook. Move it.' } },
    puzzles: [
      { fen: '8/6k1/7r/8/3N4/8/1B6/4K3 w - - 0 1', goal: 'discovered', solution: 'Nf5+', hint: { ar: 'الحصان يبعد عن قُطر الفيل.', en: 'Move the knight off the bishop’s diagonal.' }, why: { ar: 'كش مكتشف من الفيل، والحصان بيهدد الرخ.', en: 'Discovered check from the bishop, and the knight hits the rook.' } },
      { fen: '4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Bc6+', hint: { ar: 'الفيل يبعد عن عمود الرخ ويبقى هو كمان بيكش.', en: 'The bishop leaves the rook’s file and checks itself.' }, why: { ar: 'كش من الفيل وكش مكتشف من الرخ.', en: 'The bishop checks and the rook’s check appears too.' } },
    ],
  },
  {
    id: 'doublecheck',
    icon: '⚡',
    name: { ar: 'الكش المزدوج', en: 'Double check' },
    idea: {
      ar: 'قطعتين بيكشوا في نفس اللحظة. الخصم مش قادر يسد الطريق ولا ياخد واحدة منهم، لأن التانية لسه بتكش. الحل الوحيد إن الملك يتحرك، وده بيخلي الكش المزدوج أقوى كش في الشطرنج.',
      en: 'Two pieces give check at the same moment. They cannot block or capture their way out, because the other piece is still checking. The only answer is to move the king, which makes it the strongest check in chess.',
    },
    demo: { fen: '4k3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', task: { ar: 'الحصان قافل الرخ. حرّكه بعيد.', en: 'The knight blocks the rook. Move it away.' } },
    puzzles: [
      { fen: '4k3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Nc6+', hint: { ar: 'الحصان يبعد ويبقى هو نفسه بيهدد.', en: 'The knight steps off and threatens something itself.' }, why: { ar: 'كش مكتشف من الرخ، والحصان بيهدد مربعات مهمة.', en: 'Discovered check from the rook, and the knight hits key squares.' } },
      { fen: '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Bb5+', hint: { ar: 'الفيل يبعد عن العمود ويبقى هو كمان بيكش.', en: 'The bishop leaves the file and checks as well.' }, why: { ar: 'كش من الفيل وكش من الرخ: كش مزدوج.', en: 'The bishop checks and the rook checks: double check.' } },
    ],
  },
  {
    id: 'backrank',
    icon: '▤',
    name: { ar: 'كش مات الصف الأخير', en: 'Back-rank mate' },
    idea: {
      ar: 'ملك محبوس ورا بيادقه في الصف الأخير: أي كش بالرخ أو الوزير على الصف ده بيبقى مات. عشان تحمي نفسك، سيب مربع فاضي لملكك بنقلة بيدق صغيرة قبل ما تحتاجها.',
      en: 'A king boxed in behind its own pawns on the back rank: any rook or queen check along that rank is mate. To stay safe, give your king an escape square with a quiet pawn move before you need it.',
    },
    demo: { fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', task: { ar: 'بص على الصف التامن، ودوس على الرخ.', en: 'Look at the eighth rank, then tap the rook.' } },
    puzzles: [
      { fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', goal: 'mate', solution: 'Re8#', hint: { ar: 'الصف التامن فاضي.', en: 'The eighth rank is empty.' }, why: { ar: 'الرخ قفل الصف، والبيادق حبست الملك.', en: 'The rook takes the rank and their own pawns trap the king.' } },
      { fen: '6k1/5ppp/8/3Q4/8/8/5PPP/6K1 w - - 0 1', goal: 'mate', solution: 'Qd8#', hint: { ar: 'نفس الفكرة بالوزير.', en: 'The same idea with the queen.' }, why: { ar: 'الوزير على d8 قفل الصف كله.', en: 'The queen on d8 owns the whole rank.' } },
    ],
  },
  {
    id: 'smothered',
    icon: '♘',
    name: { ar: 'كش مات محبوس', en: 'The smothered mate' },
    idea: {
      ar: 'لما ملك الخصم يبقى محبوس بقطعه هو نفسه، الحصان بيعمل مات لوحده. الحصان بيكش من مربع الملك مش قادر يوصله، وكل مربعات الهروب مقفولة بقطع الخصم.',
      en: 'When a king is smothered by its own pieces, a knight mates alone. The knight checks from a square the king cannot reach, and every escape square is blocked by their own pieces.',
    },
    demo: { fen: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1', task: { ar: 'الملك محبوس في h8. دوس على الحصان.', en: 'The king is boxed in on h8. Tap the knight.' } },
    puzzles: [
      { fen: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1', goal: 'mate', solution: 'Nf7#', hint: { ar: 'الحصان بيكش ومفيش مربع هروب.', en: 'The knight checks and there is no escape.' }, why: { ar: 'الرخ والبيادق حبسوا الملك، والحصان عمل المات.', en: 'The rook and pawns trapped the king and the knight mated.' } },
      { fen: 'kr6/pp6/8/1N6/8/8/8/6K1 w - - 0 1', goal: 'mate', solution: 'Nc7#', hint: { ar: 'نفس الفكرة على الناحية التانية.', en: 'The same idea on the other side.' }, why: { ar: 'الملك في a8 محبوس، والحصان بيعمل مات من c7.', en: 'The king on a8 is smothered and the knight mates from c7.' } },
    ],
  },
  {
    id: 'removedefender',
    icon: '✂',
    name: { ar: 'شيل المدافع', en: 'Removing the defender' },
    idea: {
      ar: 'قطعة بتحمي قطعة تانية. لو شلت الحامي الأول، اللي وراه بيبقى مجاني. ساعات بتضحي بحاجة صغيرة عشان تكسب الوزير أو الرخ اللي كان محمي.',
      en: 'One piece guards another. Take the guard away and what it was guarding is free. Sometimes you give up something small to win the queen or rook it was protecting.',
    },
    demo: { fen: '4r1k1/4q3/8/8/3Q4/8/8/4R1K1 w - - 0 1', task: { ar: 'الوزير قدام والرخ وراه على نفس العمود. دوس على الرخ.', en: 'The queen is in front with the rook behind on the same file. Tap the rook.' } },
    puzzles: [
      { fen: '4r1k1/4q3/8/8/3Q4/8/8/4R1K1 w - - 0 1', goal: 'win', solution: 'Rxe7', hint: { ar: 'خد الوزير، والرخ اللي هياخدك مش هيعوّض.', en: 'Take the queen; the rook that recaptures does not make up for it.' }, why: { ar: 'خدت الوزير وفقدت الرخ: مكسب كبير.', en: 'You win the queen for a rook: a big gain.' } },
      { fen: '4k3/8/5n2/3q4/7B/2N5/8/Q5K1 w - - 0 1', goal: 'win', solution: 'Bxf6', hint: { ar: 'الفيل بياخد الحصان اللي بيحمي الوزير.', en: 'The bishop takes the knight that guards the queen.' }, why: { ar: 'شلت الحامي، والوزير بقى مكشوف للرخ.', en: 'The guard is gone and the queen is exposed to the rook.' } },
    ],
  },
];
