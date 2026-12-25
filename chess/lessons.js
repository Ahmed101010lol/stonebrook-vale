// Lessons and puzzles, Arabic and English. Every puzzle is checked by test/puzzles.mjs
// against the engine: the solution must be legal and must actually reach the goal.
export const LESSONS = [
  {
    id: 'board',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الرقعة والأسماء', en: 'The board and its names' },
    lines: {
      ar: [
        'الرقعة ٨ مربعات في ٨. الصفوف الأفقية اسمها أرقام من ١ لـ٨، والأعمدة الرأسية اسمها حروف من a لـh.',
        'كل مربع ليه اسم: الحرف الأول وبعده الرقم. المربع اللي في النص ده e4.',
        'القطع البيضا بتبدأ تحت، والسودا فوق. البيضا بتحرك الأول.',
      ],
      en: [
        'The board is eight squares by eight. The rows are numbered 1 to 8, and the columns are lettered a to h.',
        'Every square has a name: its letter first, then its number. The square in the middle is e4.',
        'White starts at the bottom, Black at the top, and White moves first.',
      ],
    },
    demo: { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', mode: 'name', task: { ar: 'دوس على أي مربع وهتلاقي اسمه ظهر.', en: 'Tap any square and its name appears.' } },
    puzzles: [],
  },
  {
    id: 'pawn',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'البيدق', en: 'The pawn' },
    lines: {
      ar: [
        'البيدق بيمشي خطوة واحدة لقدام على طول. أول نقلة بس ليه يتحرك خطوتين.',
        'بياخد بالجنب (قطرياً) مش لقدام. لو فيه قطعة قدامه بالظبط بيسدّ الطريق.',
        'البيدق أضعف قطعة، بس هو اللي بيصنع الهجوم.',
      ],
      en: [
        'A pawn moves one square forward. On its first move it may go two.',
        'It captures diagonally, not straight ahead, and a piece in front of it blocks it completely.',
        'The pawn is the weakest piece, and it is the one that builds the attack.',
      ],
    },
    demo: { fen: '4k3/8/8/3p4/4P3/8/4P3/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على البيدق e4 وشوف بيتحرك فين، وجرّب تخد البيدق الأسود.', en: 'Tap the e4 pawn to see where it can go, then try taking the black pawn.' } },
    puzzles: [
      { fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', goal: 'capture', solution: 'exd5', hint: { ar: 'البيدق بياخد بالجنب.', en: 'Pawns capture diagonally.' }, why: { ar: 'خدت البيدق من غير ما تسيب حاجة.', en: 'You took the pawn and gave nothing back.' } },
    ],
  },
  {
    id: 'knight',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الحصان', en: 'The knight' },
    lines: {
      ar: [
        'الحصان بيتحرك على شكل L: مربعين في اتجاه، ومربع في اتجاه تاني.',
        'ده الحصان الوحيد اللي بينط فوق القطع. مفيش حاجة بتقف في طريقه.',
        'الحصان قوي في النص وضعيف على الحرف.',
      ],
      en: [
        'The knight moves in an L: two squares one way, then one square across.',
        'It is the only piece that jumps. Nothing can block it.',
        'A knight is strong in the middle of the board and weak on the edge.',
      ],
    },
    demo: { fen: '4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الحصان d4 وشوف الـ٨ مربعات اللي بيوصلهم.', en: 'Tap the knight on d4 and see all eight squares it reaches.' } },
    puzzles: [
      { fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Nc7+', hint: { ar: 'دور على مربع الحصان منه بيهدد الملك والرخ في نفس الوقت.', en: 'Find the square where the knight hits the king and the rook at once.' }, why: { ar: 'كش في نفس الوقت بيهدد الرخ: ملك الخصم لازم يهرب والرخ هيروح.', en: 'Check and a rook threat together: the king must move, and the rook is lost.' } },
    ],
  },
  {
    id: 'bishop',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الفيل', en: 'The bishop' },
    lines: {
      ar: [
        'الفيل بيمشي قُطرياً أي عدد من المربعات.',
        'الفيل اللي بيبدأ على المربع الأبيض بيفضل على المربعات البيضا طول اللعبة.',
        'الفيلين مع بعض بيغطوا الرقعة كلها.',
      ],
      en: [
        'A bishop moves any number of squares diagonally.',
        'A bishop that starts on a light square stays on light squares for the whole game.',
        'The two bishops together cover the whole board.',
      ],
    },
    demo: { fen: '4k3/8/8/8/8/8/8/2B1K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الفيل وشوف القُطرين اللي بيمشي عليهم.', en: 'Tap the bishop and follow the two diagonals it controls.' } },
    puzzles: [
      { fen: '4k3/8/7r/8/8/8/8/2B1K3 w - - 0 1', goal: 'win', solution: 'Bxh6', hint: { ar: 'القُطر من c1 رايح على h6 فاضي.', en: 'The diagonal from c1 runs straight to h6.' }, why: { ar: 'الفيل خد الرخ المجاني.', en: 'The bishop takes a free rook.' } },
    ],
  },
  {
    id: 'rook',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الرخ', en: 'The rook' },
    lines: {
      ar: [
        'الرخ بيمشي أفقياً ورأسياً أي عدد من المربعات، من غير ما ينط.',
        'الرخ قوي في الأعمدة والصفوف الفاضية، وأقوى حاجة في الصف الأخير.',
        'رخين بيقدروا يعملوا كش مات لوحدهم.',
      ],
      en: [
        'A rook moves any number of squares along a rank or a file, but cannot jump.',
        'Rooks are strong on open files and ranks, and strongest of all on the back rank.',
        'Two rooks can mate on their own.',
      ],
    },
    demo: { fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الرخ وشوف العمود والصف اللي بيوصلهم.', en: 'Tap the rook and see the rank and file it controls.' } },
    puzzles: [
      { fen: '4k3/q7/8/8/8/8/8/R3K3 w - - 0 1', goal: 'win', solution: 'Rxa7', hint: { ar: 'الوزير واقف لوحده في العمود a.', en: 'The queen is sitting alone on the a-file.' }, why: { ar: 'الرخ خد الوزير، وده أكبر مكسب في اللعبة.', en: 'The rook takes the queen, the biggest prize on the board.' } },
    ],
  },
  {
    id: 'queen',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الوزير', en: 'The queen' },
    lines: {
      ar: [
        'الوزير بيمشي زي الرخ والفيل مع بعض: أفقياً ورأسياً وقُطرياً.',
        'أقوى قطعة على الرقعة، فخلي بالك منه. ماتطلعوش بدري وتخسره.',
        'الوزير لوحده مش بيعمل كش مات، محتاج مساعدة.',
      ],
      en: [
        'The queen moves like a rook and a bishop together: ranks, files and diagonals.',
        'She is the strongest piece on the board, so do not bring her out early and lose her.',
        'A queen alone cannot mate. She needs help.',
      ],
    },
    demo: { fen: '4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الوزير وشوف قد إيه مربعات بيوصلها من نص الرقعة.', en: 'Tap the queen and see how much of the board she covers from the middle.' } },
    puzzles: [
      { fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', goal: 'mate', solution: 'Qd8#', hint: { ar: 'الصف التامن فاضي، وملك الخصم محبوس ورا بيادقه.', en: 'The eighth rank is empty and their king is stuck behind its pawns.' }, why: { ar: 'الوزير على d8 قفل الصف كله وملك الخصم مش لاقي مكان.', en: 'The queen on d8 takes the whole rank and the king has nowhere to go.' } },
    ],
  },
  {
    id: 'king',
    tag: { ar: 'أساسيات', en: 'Basics' },
    title: { ar: 'الملك', en: 'The king' },
    lines: {
      ar: [
        'الملك بيتحرك مربع واحد في أي اتجاه. ممنوع يروح مربع عليه هجوم من الخصم.',
        'الملك هو اللعبة: لو بقى في وضع مش قادر يهرب منه، اللعبة خلصت.',
        'في آخر اللعبة، الملك بيطلع يلعب ويساعد.',
      ],
      en: [
        'The king moves one square in any direction, and may never step onto a square the opponent attacks.',
        'The king is the game: if he cannot escape, the game is over.',
        'In the endgame the king comes out and fights.',
      ],
    },
    demo: { fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الملك وشوف المربعات اللي بيقدر يروحها.', en: 'Tap the king and see the squares he can reach.' } },
    puzzles: [
      { fen: '4r3/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'escape', solution: 'Kd1', hint: { ar: 'الملك لازم يبعد عن العمود اللي فيه الرخ.', en: 'The king has to leave the rook’s file.' }, why: { ar: 'الملك خرج من الكش. أي نقلة تبعده عن العمود e صح.', en: 'The king steps out of check. Any move off the e-file works.' } },
    ],
  },
  {
    id: 'capture',
    tag: { ar: 'مهارات', en: 'Skills' },
    title: { ar: 'الأخذ والدفاع', en: 'Taking and defending' },
    lines: {
      ar: [
        'خد قطعة الخصم لما تكون مجانية أو لما تكسب أكتر من اللي بتدي.',
        'قبل ما تحرك، بص: هل القطعة اللي هتتحرك محمية؟',
        'القطعة اللي من غير حماية بنسميها "مكشوفة"، ودي أول حاجة الخصم بياخدها.',
      ],
      en: [
        'Take an enemy piece when it is free, or when you give less than you get.',
        'Before you move, look: is the piece you are moving defended?',
        'A piece with nothing defending it is hanging, and that is the first thing an opponent takes.',
      ],
    },
    demo: { fen: '4k3/8/8/8/4q3/8/8/3QK3 w - - 0 1', mode: 'moves', task: { ar: 'الوزيرين قدام بعض في العمود d. دوس على الوزير بتاعك وشوف مين بياخد مين.', en: 'The two queens face each other on the d-file. Tap yours and see who takes whom.' } },
    puzzles: [
      { fen: '4k3/8/8/3n4/8/8/6B1/3QK3 w - - 0 1', goal: 'win', solution: 'Qxd5', hint: { ar: 'الحصان الأسود لوحده، وفيه قطعتين بيوصلوله.', en: 'The black knight is on its own and two of your pieces reach it.' }, why: { ar: 'كسبت الحصان. الوزير والفيل كانوا بيحموا بعض.', en: 'You win the knight. The queen and bishop were covering each other.' } },
    ],
  },
  {
    id: 'check',
    tag: { ar: 'مهارات', en: 'Skills' },
    title: { ar: 'الكش والهروب منه', en: 'Check, and getting out of it' },
    lines: {
      ar: [
        'الكش معناه إن ملكك مهدد. لازم ترد عليه في نفس النقلة.',
        'فيه ٣ حلول: تحرك الملك، تحط قطعة في الطريق، أو تاخد القطعة اللي بتكش.',
        'الكش لوحده مش فوز. الفوز هو الكش مات.',
      ],
      en: [
        'Check means your king is attacked, and you must answer it on the same move.',
        'There are three answers: move the king, block the line, or take the piece giving check.',
        'Check is not a win. Mate is a win.',
      ],
    },
    demo: { fen: '4r3/8/8/8/8/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'الملك في كش. دوس عليه وشوف فين يقدر يهرب.', en: 'The king is in check. Tap him and see where he can go.' } },
    puzzles: [
      { fen: '4k3/8/8/8/8/5n2/4P1P1/4K3 w - - 0 1', goal: 'escape', solution: 'gxf3', hint: { ar: 'البيدق بياخد بالجنب.', en: 'The pawn takes diagonally.' }, why: { ar: 'أحسن رد على الكش: خد القطعة اللي بتكش.', en: 'The best answer to a check: take the piece giving it.' } },
    ],
  },
  {
    id: 'castle',
    tag: { ar: 'مهارات', en: 'Skills' },
    title: { ar: 'التبييت', en: 'Castling' },
    lines: {
      ar: [
        'التبييت نقلة واحدة بتحط ملكك في الأمان وبتطلّع الرخ.',
        'شروطه: الملك والرخ ما اتحركوش قبل كده، مفيش قطع بينهم، والملك مش في كش ولا بيعدي على مربع عليه هجوم.',
        'بيتبييت ناحية الملك (قصير) أو ناحية الوزير (طويل).',
      ],
      en: [
        'Castling is one move that hides your king and brings a rook out at the same time.',
        'The king and rook must not have moved, nothing may stand between them, and the king cannot castle out of, through, or into check.',
        'You can castle short (king side) or long (queen side).',
      ],
    },
    demo: { fen: 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1', mode: 'moves', task: { ar: 'الملك والرخ ما اتحركوش والمربعات بينهم فاضية — دوس على الملك وشوف التبييت بيظهر كحركة.', en: 'The king and rook have not moved and the squares between them are empty. Tap the king and castling appears as a move.' } },
    puzzles: [
      { fen: 'r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', goal: 'castle', solution: 'O-O', hint: { ar: 'الملك بيقفز ناحيتين ناحية الرخ.', en: 'The king jumps two squares towards the rook.' }, why: { ar: 'تبييت قصير: الملك في الأمان والرخ دخل اللعب.', en: 'Short castling: the king is safe and the rook is in the game.' } },
    ],
  },
  {
    id: 'promo',
    tag: { ar: 'مهارات', en: 'Skills' },
    title: { ar: 'الترقية', en: 'Promotion' },
    lines: {
      ar: [
        'البيدق لما يوصل آخر صف، بيتحوّل لأي قطعة تختارها (إلا الملك).',
        'اختار الوزير في ٩٩٪ من الحالات.',
        'ده السبب إن البيدق الواحد في آخر اللعبة بيبقى قيمته كبيرة.',
      ],
      en: [
        'When a pawn reaches the far rank it becomes any piece you choose, except a king.',
        'Pick the queen in 99% of cases.',
        'That is why a single pawn matters so much late in the game.',
      ],
    },
    demo: { fen: '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'البيدق على b7 — حرّكه خطوة واحدة لآخر صف وشوف بيبقى إيه.', en: 'The pawn is on b7. Move it one square and see what it becomes.' } },
    puzzles: [
      { fen: 'k7/6P1/8/8/8/8/8/7K w - - 0 1', goal: 'promo', solution: 'g8=Q', hint: { ar: 'خطوة واحدة لآخر صف.', en: 'One square to the last rank.' }, why: { ar: 'البيدق بقى وزير، واللعبة اتقلبت لصالحك.', en: 'The pawn is a queen and the game has turned your way.' } },
    ],
  },
  {
    id: 'fork',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'الشوكة', en: 'The fork' },
    lines: {
      ar: [
        'الشوكة: قطعة واحدة بتهدد قطعتين في نفس الوقت.',
        'الحصان أشهر واحد بيعملها، لأن الخصم مش شايفه بسهولة.',
        'لو الشوكة على الملك، الخصم لازم يرد على الكش وبعدها تاخد القطعة التانية.',
      ],
      en: [
        'A fork is one piece attacking two things at once.',
        'The knight is the classic forker, because it is easy to miss.',
        'If the fork hits the king, they must answer the check first, and you take the other piece next move.',
      ],
    },
    demo: { fen: '4k3/3q1r2/8/4N3/8/8/8/4K3 w - - 0 1', mode: 'moves', task: { ar: 'الحصان على e5 بيهدد الوزير والرخ في نفس الوقت. دوس عليه وشوف بيوصل لفين.', en: 'The knight on e5 hits the queen and the rook together. Tap it to see where it reaches.' } },
    puzzles: [
      { fen: '4k3/3q1r2/8/8/2N5/8/8/4K3 w - - 0 1', goal: 'fork', solution: 'Ne5', hint: { ar: 'فيه مربع واحد الحصان منه يهدد الوزير والرخ.', en: 'There is one square where the knight hits both the queen and the rook.' }, why: { ar: 'شوكة: الوزير والرخ الاتنين مهددين، وواحد منهم هيضيع.', en: 'A fork: queen and rook are both attacked, and one of them is lost.' } },
      { fen: '7k/5r2/4q3/8/8/7N/8/6K1 w - - 0 1', goal: 'fork', solution: 'Ng5', hint: { ar: 'الحصان محتاج يقف بحيث يلمس الوزير والرخ.', en: 'The knight needs a square that touches both the queen and the rook.' }, why: { ar: 'الشوكة من g5 بتاخد الوزير أو الرخ.', en: 'The fork on g5 wins the queen or the rook.' } },
    ],
  },
  {
    id: 'pin',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'التثبيت', en: 'The pin' },
    lines: {
      ar: [
        'التثبيت: قطعة الخصم ممنوعة تتحرك لأن وراها حاجة أهم.',
        'لو وراها الملك، دي قطعة مثبتة تماماً ومش قادرة تتحرك خالص.',
        'الفيل والرخ والوزير هما اللي بيعملوا التثبيت.',
      ],
      en: [
        'A pin freezes an enemy piece because something more valuable stands behind it.',
        'If the king is behind it, the piece cannot move at all.',
        'Bishops, rooks and queens do the pinning.',
      ],
    },
    demo: { fen: '4k3/8/8/4n3/8/8/8/4R2K w - - 0 1', mode: 'moves', task: { ar: 'الحصان ده مثبت: الرخ بيهدده، ولو اتحرك هيكشف ملكه. دوس على الحصان وشوف.', en: 'That knight is pinned: the rook attacks it, and moving it would expose the king. Tap the knight.' } },
    puzzles: [
      { fen: '4k3/8/5p2/4n3/8/8/8/R6K w - - 0 1', goal: 'pin', solution: 'Re1', hint: { ar: 'الرخ يقف في العمود e، تحت الحصان والملك.', en: 'The rook belongs on the e-file, below the knight and the king.' }, why: { ar: 'الحصان على e5 بقى مثبت: لو اتحرك هيكشف ملكه.', en: 'The knight on e5 is pinned: moving it would expose the king.' } },
      { fen: '7k/8/8/7n/8/8/6K1/R7 w - - 0 1', goal: 'pin', solution: 'Rh1', hint: { ar: 'حط الرخ في نفس عمود الملك.', en: 'Put the rook on the king’s file.' }, why: { ar: 'الحصان مثبت على الملك في العمود h.', en: 'The knight is pinned to the king on the h-file.' } },
    ],
  },
  {
    id: 'skewer',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'الالتفاف', en: 'The skewer' },
    lines: {
      ar: [
        'الالتفاف عكس التثبيت: القطعة الغالية قدام، والرخيصة وراها.',
        'بتكش الملك فيضطر يتحرك، وبعدها بتاخد اللي وراه.',
        'الرخ والوزير والفيل بيعملوا الالتفاف.',
      ],
      en: [
        'A skewer is the pin reversed: the valuable piece is in front and the cheap one behind it.',
        'You check the king, he has to move, and you take what was behind him.',
        'Rooks, queens and bishops do the skewering.',
      ],
    },
    demo: { fen: 'qk6/8/8/8/8/8/8/3R3K w - - 0 1', mode: 'moves', task: { ar: 'الملك قدام والوزير وراه على نفس الصف. دوس على الرخ وشوف هو بيوصل لفين.', en: 'The king is in front and the queen behind on the same rank. Tap the rook.' } },
    puzzles: [
      { fen: 'qk6/8/8/8/8/8/8/3RK3 w - - 0 1', goal: 'skewer', solution: 'Rd8+', hint: { ar: 'الرخ يقف في الصف التامن جنب الملك.', en: 'The rook goes to the eighth rank, next to the king.' }, why: { ar: 'كش للملك، ولما يهرب الرخ بياخد الوزير.', en: 'Check, and when the king steps aside the rook takes the queen.' } },
      { fen: '4r3/8/8/4k3/8/8/8/3R2K1 w - - 0 1', goal: 'skewer', solution: 'Re1+', hint: { ar: 'كش الملك على العمود، والرخ التاني وراه.', en: 'Check the king on the file, with his rook behind him.' }, why: { ar: 'كش، والملك لما يبعد الرخ بياخد الرخ اللي وراه.', en: 'Check; when the king moves, the rook takes the rook behind him.' } },
    ],
  },
  {
    id: 'discovered',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'الهجوم المكتشف', en: 'The discovered attack' },
    lines: {
      ar: [
        'لما قطعة تتحرك وتفتح الطريق لقطعة تانية وراها، دي ضربة مكتشفة.',
        'القطعة اللي بتتحرك بتعمل حاجة (كش أو تهديد)، والقطعة اللي وراها بتعمل الحاجة التانية.',
        'أقوى شكل ليها: كش مكتشف، لأن الخصم لازم يرد على الكش ومش قادر يحمي الباقي.',
      ],
      en: [
        'When a piece steps aside and opens a line for the piece behind it, that is a discovered attack.',
        'The piece that moves does one job and the piece behind it does another.',
        'The strongest version is discovered check: they must answer the check and cannot save the rest.',
      ],
    },
    demo: { fen: '4k3/8/8/8/4N3/8/8/4R2K w - - 0 1', mode: 'moves', task: { ar: 'الحصان واقف في طريق الرخ. جرّب تحرّكه وشوف الرخ بيعمل إيه.', en: 'The knight is in the rook’s way. Move it and watch the rook.' } },
    puzzles: [
      { fen: '8/6k1/7r/8/3N4/8/1B6/4K3 w - - 0 1', goal: 'discovered', solution: 'Nf5+', hint: { ar: 'حرّك الحصان بعيد عن قُطر الفيل.', en: 'Move the knight off the bishop’s diagonal.' }, why: { ar: 'كش مكتشف من الفيل، والحصان نفسه بقى بيهدد الرخ.', en: 'Discovered check from the bishop, and the knight now hits the rook.' } },
      { fen: '4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', goal: 'discovered', solution: 'Bc6+', hint: { ar: 'الفيل يبعد عن عمود الرخ ويبقى هو نفسه بيكش.', en: 'The bishop steps off the rook’s file and gives check itself.' }, why: { ar: 'كش من الفيل وكش مكتشف من الرخ في نفس الوقت — كش مزدوج.', en: 'The bishop checks and the rook’s check is revealed too: a double check.' } },
    ],
  },
  {
    id: 'backrank',
    tag: { ar: 'تكتيك', en: 'Tactics' },
    title: { ar: 'كش مات الصف الأخير', en: 'Back-rank mate' },
    lines: {
      ar: [
        'ملك الخصم لما يتحبس ورا بيادقه في الصف الأخير، أي كش بالرخ أو الوزير على الصف ده بيبقى مات.',
        'عشان تحمي نفسك من الفكرة دي، سيب مربع فاضي لملكك (نقلة بيدق صغيرة).',
        'دي أكتر حاجة بتحصل في مباريات المبتدئين.',
      ],
      en: [
        'When a king is boxed in behind its own pawns on the back rank, a rook or queen check along that rank is mate.',
        'To stay safe from it, give your king an escape square with a quiet pawn move.',
        'It is the most common mate in beginner games.',
      ],
    },
    demo: { fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', mode: 'moves', task: { ar: 'دوس على الرخ وشوف الصف التامن.', en: 'Tap the rook and look at the eighth rank.' } },
    puzzles: [
      { fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', goal: 'mate', solution: 'Re8#', hint: { ar: 'الصف التامن فاضي وملك الخصم محبوس.', en: 'The eighth rank is empty and their king is trapped.' }, why: { ar: 'كش مات في الصف الأخير. البيادق نفسها هي اللي حبست الملك.', en: 'Back-rank mate. Their own pawns did the trapping.' } },
    ],
  },
];

export const DRILL_CATEGORIES = [
  { id: 'mate', name: { ar: 'كش مات في نقلة', en: 'Mate in one' } },
  { id: 'fork', name: { ar: 'شوكة', en: 'Fork' } },
  { id: 'pin', name: { ar: 'تثبيت', en: 'Pin' } },
  { id: 'win', name: { ar: 'اكسب قطعة', en: 'Win a piece' } },
  { id: 'all', name: { ar: 'كل حاجة', en: 'Everything' } },
];
