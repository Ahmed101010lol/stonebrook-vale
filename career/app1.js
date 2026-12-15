/* حكاية كورة - data.js
   Five countries, two divisions each, plus names, formations and text templates. */
(function (root) {
  'use strict';

  var CLUBS = [
    { id: "ahly", name: "الأهلي", short: "الأهلي", country: "EGY", tier: 1, region: "EGY", rep: 89, c1: "#c8102e", c2: "#ffffff", stadium: "استاد القاهرة", cap: 75000 },
    { id: "zamalek", name: "الزمالك", short: "الزمالك", country: "EGY", tier: 1, region: "EGY", rep: 87, c1: "#f2f2f2", c2: "#c8102e", stadium: "استاد القاهرة", cap: 75000 },
    { id: "pyramids", name: "بيراميدز", short: "بيراميدز", country: "EGY", tier: 1, region: "EGY", rep: 93, c1: "#1b3a8f", c2: "#f5c518", stadium: "استاد الدفاع الجوي", cap: 30000 },
    { id: "masry", name: "المصري", short: "المصري", country: "EGY", tier: 1, region: "EGY", rep: 74, c1: "#0a7a3d", c2: "#ffffff", stadium: "استاد بورسعيد", cap: 18000 },
    { id: "ceramica", name: "سيراميكا كليوباترا", short: "سيراميكا", country: "EGY", tier: 1, region: "EGY", rep: 78, c1: "#123a63", c2: "#e8b63a", stadium: "استاد السويس", cap: 12000 },
    { id: "ittihad", name: "الاتحاد السكندري", short: "الاتحاد", country: "EGY", tier: 1, region: "EGY", rep: 75, c1: "#0f9b4a", c2: "#ffffff", stadium: "استاد الإسكندرية", cap: 13000 },
    { id: "smouha", name: "سموحة", short: "سموحة", country: "EGY", tier: 1, region: "EGY", rep: 72, c1: "#1a5fb4", c2: "#ffffff", stadium: "استاد الإسكندرية", cap: 13000 },
    { id: "farco", name: "فاركو", short: "فاركو", country: "EGY", tier: 1, region: "EGY", rep: 69, c1: "#e04a1a", c2: "#111111", stadium: "استاد بتروسبورت", cap: 8000 },
    { id: "enppi", name: "إنبي", short: "إنبي", country: "EGY", tier: 1, region: "EGY", rep: 68, c1: "#123a7a", c2: "#e0e0e0", stadium: "استاد بتروسبورت", cap: 8000 },
    { id: "mokawloon", name: "المقاولون العرب", short: "المقاولون", country: "EGY", tier: 1, region: "EGY", rep: 72, c1: "#f0c400", c2: "#111111", stadium: "استاد عثمان أحمد عثمان", cap: 9000 },
    { id: "talaia", name: "طلائع الجيش", short: "الطلائع", country: "EGY", tier: 1, region: "EGY", rep: 67, c1: "#7a1a1a", c2: "#ffffff", stadium: "استاد جهاز الرياضة", cap: 7000 },
    { id: "bank", name: "البنك الأهلي", short: "البنك", country: "EGY", tier: 1, region: "EGY", rep: 71, c1: "#0d5c4a", c2: "#f2d06b", stadium: "استاد القاهرة", cap: 75000 },
    { id: "modern", name: "مودرن سبورت", short: "مودرن", country: "EGY", tier: 1, region: "EGY", rep: 72, c1: "#5b2a86", c2: "#ffffff", stadium: "استاد السلام", cap: 12000 },
    { id: "gouna", name: "الجونة", short: "الجونة", country: "EGY", tier: 1, region: "EGY", rep: 61, c1: "#0d6b8f", c2: "#f7e04b", stadium: "استاد الجونة", cap: 6000 },
    { id: "zed", name: "زد", short: "زد", country: "EGY", tier: 1, region: "EGY", rep: 76, c1: "#1c1c1c", c2: "#e8b63a", stadium: "استاد القاهرة", cap: 75000 },
    { id: "haras", name: "حرس الحدود", short: "الحرس", country: "EGY", tier: 1, region: "EGY", rep: 64, c1: "#2f5d2f", c2: "#ffffff", stadium: "استاد المكس", cap: 5000 },
    { id: "petrojet", name: "بتروجت", short: "بتروجت", country: "EGY", tier: 1, region: "EGY", rep: 64, c1: "#0b6ea8", c2: "#f5c518", stadium: "استاد السويس", cap: 8000 },
    { id: "aswan", name: "أسوان", short: "أسوان", country: "EGY", tier: 1, region: "EGY", rep: 62, c1: "#1c6bb0", c2: "#ffffff", stadium: "استاد أسوان", cap: 5000 },
    { id: "cegy201", name: "بلدية المحلة", short: "المحلة", country: "EGY", tier: 2, region: "EGY", rep: 66, c1: "#1f6f43", c2: "#ffffff", stadium: "استاد المحلة", cap: 15000 },
    { id: "cegy202", name: "الأوليمبي", short: "الأوليمبي", country: "EGY", tier: 2, region: "EGY", rep: 64, c1: "#0f4c81", c2: "#ffffff", stadium: "استاد الإسكندرية", cap: 13000 },
    { id: "cegy203", name: "الشرقية", short: "الشرقية", country: "EGY", tier: 2, region: "EGY", rep: 63, c1: "#8a6d1f", c2: "#ffffff", stadium: "استاد الشرقية", cap: 8000 },
    { id: "cegy204", name: "القناة", short: "القناة", country: "EGY", tier: 2, region: "EGY", rep: 62, c1: "#0a6b6b", c2: "#ffffff", stadium: "استاد الإسماعيلية", cap: 10000 },
    { id: "cegy205", name: "كفر الشيخ", short: "كفر الشيخ", country: "EGY", tier: 2, region: "EGY", rep: 61, c1: "#2c7a3f", c2: "#f2d06b", stadium: "استاد كفر الشيخ", cap: 7000 },
    { id: "cegy206", name: "دكرنس", short: "دكرنس", country: "EGY", tier: 2, region: "EGY", rep: 60, c1: "#7a2f2f", c2: "#ffffff", stadium: "استاد دكرنس", cap: 5000 },
    { id: "cegy207", name: "المنصورة", short: "المنصورة", country: "EGY", tier: 2, region: "EGY", rep: 60, c1: "#1c4f8f", c2: "#ffffff", stadium: "استاد المنصورة", cap: 9000 },
    { id: "cegy208", name: "منتخب السويس", short: "السويس", country: "EGY", tier: 2, region: "EGY", rep: 59, c1: "#b23a1a", c2: "#ffffff", stadium: "استاد السويس", cap: 8000 },
    { id: "cegy209", name: "جمهورية شبين", short: "شبين", country: "EGY", tier: 2, region: "EGY", rep: 58, c1: "#3f6f2f", c2: "#ffffff", stadium: "استاد شبين", cap: 5000 },
    { id: "cegy210", name: "بروكسي", short: "بروكسي", country: "EGY", tier: 2, region: "EGY", rep: 57, c1: "#4a3f8f", c2: "#ffffff", stadium: "استاد بروكسي", cap: 4000 },
    { id: "cegy211", name: "راية", short: "راية", country: "EGY", tier: 2, region: "EGY", rep: 57, c1: "#0f6f5f", c2: "#ffffff", stadium: "استاد القاهرة", cap: 75000 },
    { id: "cegy212", name: "لافيينا", short: "لافيينا", country: "EGY", tier: 2, region: "EGY", rep: 56, c1: "#8f3f1f", c2: "#ffffff", stadium: "استاد لافيينا", cap: 4000 },
    { id: "cegy213", name: "سبورتنج", short: "سبورتنج", country: "EGY", tier: 2, region: "EGY", rep: 56, c1: "#1f3f6f", c2: "#ffffff", stadium: "استاد الإسكندرية", cap: 13000 },
    { id: "cegy214", name: "دمنهور", short: "دمنهور", country: "EGY", tier: 2, region: "EGY", rep: 55, c1: "#6f1f3f", c2: "#ffffff", stadium: "استاد دمنهور", cap: 6000 },
    { id: "cegy215", name: "شربين", short: "شربين", country: "EGY", tier: 2, region: "EGY", rep: 55, c1: "#2f5f3f", c2: "#ffffff", stadium: "استاد شربين", cap: 4000 },
    { id: "cegy216", name: "طنطا", short: "طنطا", country: "EGY", tier: 2, region: "EGY", rep: 54, c1: "#1f5f6f", c2: "#ffffff", stadium: "استاد طنطا", cap: 8000 },
    { id: "cegy217", name: "الحمام", short: "الحمام", country: "EGY", tier: 2, region: "EGY", rep: 53, c1: "#5f5f1f", c2: "#ffffff", stadium: "استاد الحمام", cap: 3000 },
    { id: "cegy218", name: "المنيا", short: "المنيا", country: "EGY", tier: 2, region: "EGY", rep: 53, c1: "#7f1f1f", c2: "#ffffff", stadium: "استاد المنيا", cap: 7000 },
    { id: "city", name: "مانشستر سيتي", short: "السيتي", country: "ENG", tier: 1, region: "ENG", rep: 92, c1: "#6cabdd", c2: "#1c2c5b", stadium: "الاتحاد", cap: 53000 },
    { id: "arsenal", name: "أرسنال", short: "أرسنال", country: "ENG", tier: 1, region: "ENG", rep: 94, c1: "#ef0107", c2: "#ffffff", stadium: "الإمارات", cap: 60000 },
    { id: "liverpool", name: "ليفربول", short: "ليفربول", country: "ENG", tier: 1, region: "ENG", rep: 91, c1: "#c8102e", c2: "#00b2a9", stadium: "أنفيلد", cap: 61000 },
    { id: "manutd", name: "مانشستر يونايتد", short: "يونايتد", country: "ENG", tier: 1, region: "ENG", rep: 80, c1: "#da291c", c2: "#fbe122", stadium: "أولد ترافورد", cap: 74000 },
    { id: "chelsea", name: "تشيلسي", short: "تشيلسي", country: "ENG", tier: 1, region: "ENG", rep: 86, c1: "#034694", c2: "#ffffff", stadium: "ستامفورد بريدج", cap: 40000 },
    { id: "tottenham", name: "توتنهام", short: "توتنهام", country: "ENG", tier: 1, region: "ENG", rep: 82, c1: "#f2f2f2", c2: "#132257", stadium: "توتنهام هوتسبير", cap: 62000 },
    { id: "newcastle", name: "نيوكاسل", short: "نيوكاسل", country: "ENG", tier: 1, region: "ENG", rep: 83, c1: "#241f20", c2: "#ffffff", stadium: "سانت جيمس بارك", cap: 52000 },
    { id: "villa", name: "أستون فيلا", short: "فيلا", country: "ENG", tier: 1, region: "ENG", rep: 83, c1: "#95bfe5", c2: "#670e36", stadium: "فيلا بارك", cap: 42000 },
    { id: "brighton", name: "برايتون", short: "برايتون", country: "ENG", tier: 1, region: "ENG", rep: 85, c1: "#0057b8", c2: "#ffffff", stadium: "أمكس", cap: 31000 },
    { id: "westham", name: "وست هام", short: "وست هام", country: "ENG", tier: 1, region: "ENG", rep: 70, c1: "#7a263a", c2: "#1bb1e7", stadium: "لندن", cap: 62000 },
    { id: "ceng111", name: "كريستال بالاس", short: "بالاس", country: "ENG", tier: 1, region: "ENG", rep: 74, c1: "#1b458f", c2: "#c4122e", stadium: "سيلهرست بارك", cap: 25000 },
    { id: "ceng112", name: "إيفرتون", short: "إيفرتون", country: "ENG", tier: 1, region: "ENG", rep: 77, c1: "#003399", c2: "#ffffff", stadium: "جوديسون بارك", cap: 39000 },
    { id: "ceng113", name: "فولهام", short: "فولهام", country: "ENG", tier: 1, region: "ENG", rep: 74, c1: "#ffffff", c2: "#000000", stadium: "كرافن كوتيج", cap: 22000 },
    { id: "ceng114", name: "برينتفورد", short: "برينتفورد", country: "ENG", tier: 1, region: "ENG", rep: 82, c1: "#e30613", c2: "#ffffff", stadium: "بريانت ماتش", cap: 17000 },
    { id: "ceng115", name: "نوتنغهام فورست", short: "فورست", country: "ENG", tier: 1, region: "ENG", rep: 74, c1: "#dd0000", c2: "#ffffff", stadium: "سيتي جراوند", cap: 30000 },
    { id: "ceng116", name: "بورنموث", short: "بورنموث", country: "ENG", tier: 1, region: "ENG", rep: 79, c1: "#da291c", c2: "#000000", stadium: "فيتاليتي", cap: 11000 },
    { id: "ceng117", name: "ولفرهامبتون", short: "وولفز", country: "ENG", tier: 1, region: "ENG", rep: 69, c1: "#fdb913", c2: "#231f20", stadium: "مولينو", cap: 31000 },
    { id: "ceng118", name: "ليستر سيتي", short: "ليستر", country: "ENG", tier: 1, region: "ENG", rep: 69, c1: "#003090", c2: "#fdbe11", stadium: "كينج باور", cap: 32000 },
    { id: "ceng119", name: "ليدز يونايتد", short: "ليدز", country: "ENG", tier: 1, region: "ENG", rep: 80, c1: "#ffffff", c2: "#1d428a", stadium: "إيلاند رود", cap: 37000 },
    { id: "ceng120", name: "ساوثهامبتون", short: "ساوثهامبتون", country: "ENG", tier: 1, region: "ENG", rep: 68, c1: "#d71920", c2: "#130c0e", stadium: "سانت ماري", cap: 32000 },
    { id: "ceng201", name: "بيرنلي", short: "بيرنلي", country: "ENG", tier: 2, region: "ENG", rep: 72, c1: "#6c1d45", c2: "#99d6ea", stadium: "تيرف مور", cap: 21000 },
    { id: "ceng202", name: "شيفيلد يونايتد", short: "شيفيلد", country: "ENG", tier: 2, region: "ENG", rep: 71, c1: "#ee2737", c2: "#000000", stadium: "برامال لين", cap: 32000 },
    { id: "ceng203", name: "نورويتش سيتي", short: "نورويتش", country: "ENG", tier: 2, region: "ENG", rep: 70, c1: "#fff200", c2: "#00a650", stadium: "كارو رود", cap: 27000 },
    { id: "ceng204", name: "واتفورد", short: "واتفورد", country: "ENG", tier: 2, region: "ENG", rep: 69, c1: "#fbee23", c2: "#ed2127", stadium: "فيكارج رود", cap: 22000 },
    { id: "ceng205", name: "ميدلسبره", short: "ميدلسبره", country: "ENG", tier: 2, region: "ENG", rep: 68, c1: "#e21c38", c2: "#ffffff", stadium: "ريفرسايد", cap: 34000 },
    { id: "ceng206", name: "كوفنتري", short: "كوفنتري", country: "ENG", tier: 2, region: "ENG", rep: 72, c1: "#6bc4e8", c2: "#0b1c3d", stadium: "كوفنتري أرينا", cap: 32000 },
    { id: "ceng207", name: "ستوك سيتي", short: "ستوك", country: "ENG", tier: 2, region: "ENG", rep: 66, c1: "#e03a3e", c2: "#ffffff", stadium: "بيت365", cap: 30000 },
    { id: "ceng208", name: "سوانزي", short: "سوانزي", country: "ENG", tier: 2, region: "ENG", rep: 65, c1: "#ffffff", c2: "#000000", stadium: "ليبرتي", cap: 21000 },
    { id: "ceng209", name: "كارديف سيتي", short: "كارديف", country: "ENG", tier: 2, region: "ENG", rep: 65, c1: "#0070b5", c2: "#ffffff", stadium: "كارديف سيتي", cap: 33000 },
    { id: "ceng210", name: "بريستون", short: "بريستون", country: "ENG", tier: 2, region: "ENG", rep: 64, c1: "#ffffff", c2: "#1b3a6b", stadium: "ديب ديل", cap: 23000 },
    { id: "ceng211", name: "ميلوول", short: "ميلوول", country: "ENG", tier: 2, region: "ENG", rep: 63, c1: "#001e5e", c2: "#ffffff", stadium: "ذا دين", cap: 20000 },
    { id: "ceng212", name: "هال سيتي", short: "هال", country: "ENG", tier: 2, region: "ENG", rep: 70, c1: "#f5a12d", c2: "#000000", stadium: "إم كيه إم", cap: 25000 },
    { id: "ceng213", name: "بلاكبيرن", short: "بلاكبيرن", country: "ENG", tier: 2, region: "ENG", rep: 62, c1: "#009ee0", c2: "#ffffff", stadium: "إيوود بارك", cap: 31000 },
    { id: "ceng214", name: "بريستول سيتي", short: "بريستول", country: "ENG", tier: 2, region: "ENG", rep: 62, c1: "#e31b23", c2: "#ffffff", stadium: "أشتون جيت", cap: 27000 },
    { id: "ceng215", name: "ريدينغ", short: "ريدينغ", country: "ENG", tier: 2, region: "ENG", rep: 61, c1: "#004494", c2: "#ffffff", stadium: "سيليكت كار", cap: 24000 },
    { id: "ceng216", name: "ديربي كاونتي", short: "ديربي", country: "ENG", tier: 2, region: "ENG", rep: 61, c1: "#ffffff", c2: "#000000", stadium: "برايد بارك", cap: 33000 },
    { id: "ceng217", name: "بورتسموث", short: "بورتسموث", country: "ENG", tier: 2, region: "ENG", rep: 60, c1: "#001489", c2: "#ffffff", stadium: "فراتون بارك", cap: 20000 },
    { id: "ceng218", name: "إيبسويتش", short: "إيبسويتش", country: "ENG", tier: 2, region: "ENG", rep: 72, c1: "#3a64a3", c2: "#ffffff", stadium: "بورتمان رود", cap: 30000 },
    { id: "ceng219", name: "بليموث", short: "بليموث", country: "ENG", tier: 2, region: "ENG", rep: 58, c1: "#00563b", c2: "#ffffff", stadium: "هوم بارك", cap: 17000 },
    { id: "ceng220", name: "روثرهام", short: "روثرهام", country: "ENG", tier: 2, region: "ENG", rep: 57, c1: "#e30613", c2: "#ffffff", stadium: "نيويورك", cap: 12000 },
    { id: "real", name: "ريال مدريد", short: "ريال", country: "ESP", tier: 1, region: "ESP", rep: 94, c1: "#f2f2f2", c2: "#e0b32a", stadium: "سانتياجو برنابيو", cap: 81000 },
    { id: "barca", name: "برشلونة", short: "برشلونة", country: "ESP", tier: 1, region: "ESP", rep: 96, c1: "#a50044", c2: "#004d98", stadium: "كامب نو", cap: 99000 },
    { id: "atletico", name: "أتلتيكو مدريد", short: "أتلتيكو", country: "ESP", tier: 1, region: "ESP", rep: 89, c1: "#cb3524", c2: "#ffffff", stadium: "متروبوليتانو", cap: 68000 },
    { id: "bilbao", name: "أتلتيك بلباو", short: "بلباو", country: "ESP", tier: 1, region: "ESP", rep: 82, c1: "#ee2523", c2: "#ffffff", stadium: "سان ماميس", cap: 53000 },
    { id: "sociedad", name: "ريال سوسيداد", short: "سوسيداد", country: "ESP", tier: 1, region: "ESP", rep: 81, c1: "#0067b1", c2: "#ffffff", stadium: "أنويتا", cap: 39000 },
    { id: "villarreal", name: "فياريال", short: "فياريال", country: "ESP", tier: 1, region: "ESP", rep: 82, c1: "#ffe667", c2: "#005187", stadium: "لا سيراميكا", cap: 23000 },
    { id: "betis", name: "ريال بيتيس", short: "بيتيس", country: "ESP", tier: 1, region: "ESP", rep: 85, c1: "#00954c", c2: "#ffffff", stadium: "بينيتو فيامارين", cap: 60000 },
    { id: "sevilla", name: "إشبيلية", short: "إشبيلية", country: "ESP", tier: 1, region: "ESP", rep: 84, c1: "#ffffff", c2: "#d81920", stadium: "رامون سانشيز بيزخوان", cap: 43000 },
    { id: "valencia", name: "فالنسيا", short: "فالنسيا", country: "ESP", tier: 1, region: "ESP", rep: 76, c1: "#ffffff", c2: "#f18e00", stadium: "ميستايا", cap: 49000 },
    { id: "girona", name: "جيرونا", short: "جيرونا", country: "ESP", tier: 1, region: "ESP", rep: 70, c1: "#cd2534", c2: "#ffffff", stadium: "مونتيليفي", cap: 14000 },
    { id: "cesp111", name: "سيلتا فيجو", short: "سيلتا", country: "ESP", tier: 1, region: "ESP", rep: 74, c1: "#8ac3ee", c2: "#ffffff", stadium: "بالايدوس", cap: 29000 },
    { id: "cesp112", name: "أوساسونا", short: "أوساسونا", country: "ESP", tier: 1, region: "ESP", rep: 75, c1: "#d91a21", c2: "#0a346f", stadium: "ال سادار", cap: 23000 },
    { id: "cesp113", name: "رايو فاييكانو", short: "رايو", country: "ESP", tier: 1, region: "ESP", rep: 74, c1: "#ffffff", c2: "#e53027", stadium: "فاليكاس", cap: 14000 },
    { id: "cesp114", name: "مايوركا", short: "مايوركا", country: "ESP", tier: 1, region: "ESP", rep: 70, c1: "#e20613", c2: "#000000", stadium: "سون مواش", cap: 23000 },
    { id: "cesp115", name: "خيتافي", short: "خيتافي", country: "ESP", tier: 1, region: "ESP", rep: 72, c1: "#005999", c2: "#ffffff", stadium: "كولسيوم", cap: 17000 },
    { id: "cesp116", name: "ألافيس", short: "ألافيس", country: "ESP", tier: 1, region: "ESP", rep: 77, c1: "#0761af", c2: "#ffffff", stadium: "مينديزوروزا", cap: 19000 },
    { id: "cesp117", name: "إسبانيول", short: "إسبانيول", country: "ESP", tier: 1, region: "ESP", rep: 73, c1: "#0072bc", c2: "#ffffff", stadium: "كورنيا", cap: 40000 },
    { id: "cesp118", name: "لاس بالماس", short: "لاس بالماس", country: "ESP", tier: 1, region: "ESP", rep: 68, c1: "#ffe400", c2: "#0055a5", stadium: "جران كاناريا", cap: 32000 },
    { id: "cesp119", name: "ليغانيس", short: "ليغانيس", country: "ESP", tier: 1, region: "ESP", rep: 67, c1: "#005ca9", c2: "#ffffff", stadium: "بوتاركي", cap: 12000 },
    { id: "cesp120", name: "بلد الوليد", short: "بلد الوليد", country: "ESP", tier: 1, region: "ESP", rep: 66, c1: "#921131", c2: "#ffffff", stadium: "خوسيه زوريا", cap: 27000 },
    { id: "cesp201", name: "راسينغ سانتاندير", short: "راسينغ", country: "ESP", tier: 2, region: "ESP", rep: 72, c1: "#ffffff", c2: "#00843d", stadium: "ال ساردينيرو", cap: 22000 },
    { id: "cesp202", name: "ريال سرقسطة", short: "سرقسطة", country: "ESP", tier: 2, region: "ESP", rep: 67, c1: "#ffffff", c2: "#004a9c", stadium: "لا روماريدا", cap: 33000 },
    { id: "cesp203", name: "سبورتنغ خيخون", short: "خيخون", country: "ESP", tier: 2, region: "ESP", rep: 66, c1: "#ffffff", c2: "#e2231a", stadium: "ال مولينون", cap: 30000 },
    { id: "cesp204", name: "ديبورتيفو", short: "ديبورتيفو", country: "ESP", tier: 2, region: "ESP", rep: 70, c1: "#0b5aa5", c2: "#ffffff", stadium: "ريازور", cap: 32000 },
    { id: "cesp205", name: "ليفانتي", short: "ليفانتي", country: "ESP", tier: 2, region: "ESP", rep: 68, c1: "#004b9b", c2: "#b4053a", stadium: "سيوتات دي فالنسيا", cap: 26000 },
    { id: "cesp206", name: "ألميريا", short: "ألميريا", country: "ESP", tier: 2, region: "ESP", rep: 64, c1: "#e30613", c2: "#ffffff", stadium: "الألعاب المتوسطية", cap: 15000 },
    { id: "cesp207", name: "غرناطة", short: "غرناطة", country: "ESP", tier: 2, region: "ESP", rep: 63, c1: "#c4122e", c2: "#ffffff", stadium: "لوس كارمينيس", cap: 19000 },
    { id: "cesp208", name: "قادش", short: "قادش", country: "ESP", tier: 2, region: "ESP", rep: 63, c1: "#ffd700", c2: "#0033a0", stadium: "نويفو ميراندييا", cap: 20000 },
    { id: "cesp209", name: "هويسكا", short: "هويسكا", country: "ESP", tier: 2, region: "ESP", rep: 61, c1: "#004a9c", c2: "#ffffff", stadium: "ال الكوراس", cap: 7600 },
    { id: "cesp210", name: "تينيريفي", short: "تينيريفي", country: "ESP", tier: 2, region: "ESP", rep: 61, c1: "#0055a5", c2: "#ffffff", stadium: "هيليودورو", cap: 22000 },
    { id: "cesp211", name: "إيبار", short: "إيبار", country: "ESP", tier: 2, region: "ESP", rep: 60, c1: "#004a9c", c2: "#e30613", stadium: "إيبوروا", cap: 7000 },
    { id: "cesp212", name: "مالقا", short: "مالقا", country: "ESP", tier: 2, region: "ESP", rep: 66, c1: "#0055a5", c2: "#ffffff", stadium: "لا روزاليدا", cap: 30000 },
    { id: "cesp213", name: "ألباسيتي", short: "ألباسيتي", country: "ESP", tier: 2, region: "ESP", rep: 58, c1: "#ffffff", c2: "#0033a0", stadium: "كارلوس بلمونتي", cap: 17000 },
    { id: "cesp214", name: "بورغوس", short: "بورغوس", country: "ESP", tier: 2, region: "ESP", rep: 58, c1: "#ffffff", c2: "#000000", stadium: "ال بلانتير", cap: 12000 },
    { id: "cesp215", name: "كارتاخينا", short: "كارتاخينا", country: "ESP", tier: 2, region: "ESP", rep: 57, c1: "#000000", c2: "#ffffff", stadium: "كارتاجونوفا", cap: 15000 },
    { id: "cesp216", name: "إلتشي", short: "إلتشي", country: "ESP", tier: 2, region: "ESP", rep: 68, c1: "#ffffff", c2: "#007a33", stadium: "مارتينيز فاليرو", cap: 31000 },
    { id: "cesp217", name: "أندورا", short: "أندورا", country: "ESP", tier: 2, region: "ESP", rep: 56, c1: "#ffd700", c2: "#0033a0", stadium: "إستادي ناسيونال", cap: 5000 },
    { id: "cesp218", name: "ميرانديس", short: "ميرانديس", country: "ESP", tier: 2, region: "ESP", rep: 55, c1: "#e30613", c2: "#000000", stadium: "أندوفا", cap: 6000 },
    { id: "cesp219", name: "ريال أوفييدو", short: "أوفييدو", country: "ESP", tier: 2, region: "ESP", rep: 55, c1: "#0055a5", c2: "#ffffff", stadium: "كارلوس تارتيري", cap: 30000 },
    { id: "cesp220", name: "كاستيون", short: "كاستيون", country: "ESP", tier: 2, region: "ESP", rep: 54, c1: "#000000", c2: "#ffffff", stadium: "كاستاليا", cap: 15000 },
    { id: "inter", name: "إنتر ميلان", short: "إنتر", country: "ITA", tier: 1, region: "ITA", rep: 90, c1: "#0068a8", c2: "#111111", stadium: "سان سيرو", cap: 80000 },
    { id: "milan", name: "ميلان", short: "ميلان", country: "ITA", tier: 1, region: "ITA", rep: 89, c1: "#fb090b", c2: "#111111", stadium: "سان سيرو", cap: 80000 },
    { id: "juve", name: "يوفنتوس", short: "يوفنتوس", country: "ITA", tier: 1, region: "ITA", rep: 88, c1: "#ffffff", c2: "#111111", stadium: "أليانز", cap: 41000 },
    { id: "napoli", name: "نابولي", short: "نابولي", country: "ITA", tier: 1, region: "ITA", rep: 86, c1: "#12a0d7", c2: "#ffffff", stadium: "دييجو مارادونا", cap: 54000 },
    { id: "roma", name: "روما", short: "روما", country: "ITA", tier: 1, region: "ITA", rep: 89, c1: "#8e1f2f", c2: "#f0bc42", stadium: "الأولمبي", cap: 70000 },
    { id: "lazio", name: "لاتسيو", short: "لاتسيو", country: "ITA", tier: 1, region: "ITA", rep: 90, c1: "#87d8f7", c2: "#ffffff", stadium: "الأولمبي", cap: 70000 },
    { id: "atalanta", name: "أتالانتا", short: "أتالانتا", country: "ITA", tier: 1, region: "ITA", rep: 84, c1: "#1e71b8", c2: "#000000", stadium: "جيويس", cap: 25000 },
    { id: "fiorentina", name: "فيورنتينا", short: "فيورنتينا", country: "ITA", tier: 1, region: "ITA", rep: 76, c1: "#592c82", c2: "#ffffff", stadium: "أرتميو فرانكي", cap: 43000 },
    { id: "cita109", name: "بولونيا", short: "بولونيا", country: "ITA", tier: 1, region: "ITA", rep: 81, c1: "#a21c26", c2: "#1a2f5a", stadium: "ريناتو دال آرا", cap: 38000 },
    { id: "cita110", name: "تورينو", short: "تورينو", country: "ITA", tier: 1, region: "ITA", rep: 76, c1: "#8a1e03", c2: "#ffffff", stadium: "الأولمبي الكبير", cap: 28000 },
    { id: "cita111", name: "أودينيزي", short: "أودينيزي", country: "ITA", tier: 1, region: "ITA", rep: 73, c1: "#000000", c2: "#ffffff", stadium: "داتشيا أرينا", cap: 25000 },
    { id: "cita112", name: "جنوى", short: "جنوى", country: "ITA", tier: 1, region: "ITA", rep: 76, c1: "#a81c2b", c2: "#1c3f94", stadium: "لويجي فيراريس", cap: 36000 },
    { id: "cita113", name: "ليتشي", short: "ليتشي", country: "ITA", tier: 1, region: "ITA", rep: 71, c1: "#ffe400", c2: "#d2001e", stadium: "فيا ديل ماري", cap: 31000 },
    { id: "cita114", name: "كالياري", short: "كالياري", country: "ITA", tier: 1, region: "ITA", rep: 73, c1: "#b1192b", c2: "#1c3f94", stadium: "أونيبول", cap: 16000 },
    { id: "cita115", name: "إمبولي", short: "إمبولي", country: "ITA", tier: 1, region: "ITA", rep: 69, c1: "#00579c", c2: "#ffffff", stadium: "كاستيلاني", cap: 16000 },
    { id: "cita116", name: "هيلاس فيرونا", short: "فيرونا", country: "ITA", tier: 1, region: "ITA", rep: 69, c1: "#ffe400", c2: "#1c3f94", stadium: "بينتيغودي", cap: 39000 },
    { id: "cita117", name: "مونزا", short: "مونزا", country: "ITA", tier: 1, region: "ITA", rep: 70, c1: "#e30613", c2: "#ffffff", stadium: "بريانتيو", cap: 18000 },
    { id: "cita118", name: "كومو", short: "كومو", country: "ITA", tier: 1, region: "ITA", rep: 79, c1: "#0055a5", c2: "#ffffff", stadium: "سينيغاليا", cap: 13000 },
    { id: "cita119", name: "بارما", short: "بارما", country: "ITA", tier: 1, region: "ITA", rep: 68, c1: "#ffe400", c2: "#1c3f94", stadium: "إنيو تارديني", cap: 22000 },
    { id: "cita120", name: "فينيسيا", short: "فينيسيا", country: "ITA", tier: 1, region: "ITA", rep: 67, c1: "#000000", c2: "#f58220", stadium: "بينزو", cap: 11000 },
    { id: "cita201", name: "سامبدوريا", short: "سامبدوريا", country: "ITA", tier: 2, region: "ITA", rep: 66, c1: "#0055a5", c2: "#ffffff", stadium: "لويجي فيراريس", cap: 36000 },
    { id: "cita202", name: "ساليرنيتانا", short: "ساليرنو", country: "ITA", tier: 2, region: "ITA", rep: 65, c1: "#6b1c2b", c2: "#ffffff", stadium: "أريتشي", cap: 37000 },
    { id: "cita203", name: "سبيزيا", short: "سبيزيا", country: "ITA", tier: 2, region: "ITA", rep: 63, c1: "#ffffff", c2: "#000000", stadium: "ألبرتو بيكو", cap: 10000 },
    { id: "cita204", name: "باري", short: "باري", country: "ITA", tier: 2, region: "ITA", rep: 62, c1: "#ffffff", c2: "#d2001e", stadium: "سان نيكولا", cap: 58000 },
    { id: "cita205", name: "بريشيا", short: "بريشيا", country: "ITA", tier: 2, region: "ITA", rep: 62, c1: "#0055a5", c2: "#ffffff", stadium: "ماريو ريغامونتي", cap: 16000 },
    { id: "cita206", name: "باليرمو", short: "باليرمو", country: "ITA", tier: 2, region: "ITA", rep: 61, c1: "#e8a0b4", c2: "#000000", stadium: "رينزو باربيرا", cap: 36000 },
    { id: "cita207", name: "كاتانيا", short: "كاتانيا", country: "ITA", tier: 2, region: "ITA", rep: 60, c1: "#1c6bb0", c2: "#e30613", stadium: "أنجيلو ماسيمينو", cap: 23000 },
    { id: "cita208", name: "كروتوني", short: "كروتوني", country: "ITA", tier: 2, region: "ITA", rep: 59, c1: "#e30613", c2: "#1c3f94", stadium: "إزيو شييدا", cap: 16000 },
    { id: "cita209", name: "بيسكارا", short: "بيسكارا", country: "ITA", tier: 2, region: "ITA", rep: 59, c1: "#0055a5", c2: "#ffffff", stadium: "أدرياتيكو", cap: 20000 },
    { id: "cita210", name: "سبال", short: "سبال", country: "ITA", tier: 2, region: "ITA", rep: 58, c1: "#0055a5", c2: "#ffffff", stadium: "باولو مازا", cap: 16000 },
    { id: "cita211", name: "تشيزينا", short: "تشيزينا", country: "ITA", tier: 2, region: "ITA", rep: 57, c1: "#ffffff", c2: "#000000", stadium: "مانوزي", cap: 23000 },
    { id: "cita212", name: "أسكولي", short: "أسكولي", country: "ITA", tier: 2, region: "ITA", rep: 57, c1: "#000000", c2: "#ffffff", stadium: "ديل دوكا", cap: 20000 },
    { id: "cita213", name: "ريجينا", short: "ريجينا", country: "ITA", tier: 2, region: "ITA", rep: 56, c1: "#6b1c2b", c2: "#ffffff", stadium: "غرانيلو", cap: 27000 },
    { id: "cita214", name: "كوزنسا", short: "كوزنسا", country: "ITA", tier: 2, region: "ITA", rep: 56, c1: "#e30613", c2: "#1c3f94", stadium: "سان فيتو", cap: 20000 },
    { id: "cita215", name: "مودينا", short: "مودينا", country: "ITA", tier: 2, region: "ITA", rep: 55, c1: "#ffe400", c2: "#1c3f94", stadium: "ألبرتو براليا", cap: 21000 },
    { id: "cita216", name: "فروزينوني", short: "فروزينوني", country: "ITA", tier: 2, region: "ITA", rep: 66, c1: "#ffe400", c2: "#1c3f94", stadium: "ستيرلينو", cap: 16000 },
    { id: "cita217", name: "بيروجيا", short: "بيروجيا", country: "ITA", tier: 2, region: "ITA", rep: 54, c1: "#e30613", c2: "#ffffff", stadium: "ريناتو كوري", cap: 23000 },
    { id: "cita218", name: "تيرنانا", short: "تيرنانا", country: "ITA", tier: 2, region: "ITA", rep: 54, c1: "#007a33", c2: "#ffffff", stadium: "ليبراتي", cap: 20000 },
    { id: "cita219", name: "كريمونيزي", short: "كريمونيزي", country: "ITA", tier: 2, region: "ITA", rep: 53, c1: "#8a1e1e", c2: "#ffffff", stadium: "زيني", cap: 20000 },
    { id: "cita220", name: "بادوفا", short: "بادوفا", country: "ITA", tier: 2, region: "ITA", rep: 53, c1: "#e30613", c2: "#ffffff", stadium: "يوجانيو", cap: 32000 },
    { id: "psg", name: "باريس سان جيرمان", short: "باريس", country: "FRA", tier: 1, region: "FRA", rep: 94, c1: "#004170", c2: "#da291c", stadium: "بارك دي برانس", cap: 48000 },
    { id: "marseille", name: "مارسيليا", short: "مارسيليا", country: "FRA", tier: 1, region: "FRA", rep: 86, c1: "#ffffff", c2: "#2faee0", stadium: "فيلودروم", cap: 67000 },
    { id: "monaco", name: "موناكو", short: "موناكو", country: "FRA", tier: 1, region: "FRA", rep: 84, c1: "#e63946", c2: "#ffffff", stadium: "لويس الثاني", cap: 18000 },
    { id: "lille", name: "ليل", short: "ليل", country: "FRA", tier: 1, region: "FRA", rep: 82, c1: "#e30613", c2: "#1c3f94", stadium: "بيير موروا", cap: 50000 },
    { id: "lyon", name: "ليون", short: "ليون", country: "FRA", tier: 1, region: "FRA", rep: 82, c1: "#ffffff", c2: "#1c3f94", stadium: "غروباما", cap: 59000 },
    { id: "nice", name: "نيس", short: "نيس", country: "FRA", tier: 1, region: "FRA", rep: 78, c1: "#e30613", c2: "#000000", stadium: "أليانز ريفييرا", cap: 35000 },
    { id: "lens", name: "لانس", short: "لانس", country: "FRA", tier: 1, region: "FRA", rep: 79, c1: "#ffe400", c2: "#e30613", stadium: "بولايرت", cap: 38000 },
    { id: "rennes", name: "رين", short: "رين", country: "FRA", tier: 1, region: "FRA", rep: 80, c1: "#e30613", c2: "#000000", stadium: "رواز بارك", cap: 29000 },
    { id: "cfra109", name: "ستراسبورغ", short: "ستراسبورغ", country: "FRA", tier: 1, region: "FRA", rep: 72, c1: "#0055a5", c2: "#ffffff", stadium: "لا مينو", cap: 29000 },
    { id: "cfra110", name: "تولوز", short: "تولوز", country: "FRA", tier: 1, region: "FRA", rep: 76, c1: "#5b2a86", c2: "#ffffff", stadium: "تولوز", cap: 33000 },
    { id: "cfra111", name: "مونبلييه", short: "مونبلييه", country: "FRA", tier: 1, region: "FRA", rep: 65, c1: "#0055a5", c2: "#f58220", stadium: "لا موسون", cap: 32000 },
    { id: "cfra112", name: "نانت", short: "نانت", country: "FRA", tier: 1, region: "FRA", rep: 66, c1: "#ffe400", c2: "#007a33", stadium: "لا بوجوار", cap: 37000 },
    { id: "cfra113", name: "بريست", short: "بريست", country: "FRA", tier: 1, region: "FRA", rep: 74, c1: "#e30613", c2: "#ffffff", stadium: "فرانسيس لو بلي", cap: 15000 },
    { id: "cfra114", name: "رينس", short: "رينس", country: "FRA", tier: 1, region: "FRA", rep: 65, c1: "#e30613", c2: "#ffffff", stadium: "أوغست دولون", cap: 21000 },
    { id: "cfra115", name: "سانت إتيان", short: "سانت إتيان", country: "FRA", tier: 1, region: "FRA", rep: 66, c1: "#007a33", c2: "#ffffff", stadium: "جوفروا جيشار", cap: 41000 },
    { id: "cfra116", name: "أوكسير", short: "أوكسير", country: "FRA", tier: 1, region: "FRA", rep: 70, c1: "#0055a5", c2: "#ffffff", stadium: "أبي ديشامب", cap: 21000 },
    { id: "cfra117", name: "أنجيه", short: "أنجيه", country: "FRA", tier: 1, region: "FRA", rep: 67, c1: "#000000", c2: "#ffffff", stadium: "ريموند كوبا", cap: 18000 },
    { id: "cfra118", name: "لوهافر", short: "لوهافر", country: "FRA", tier: 1, region: "FRA", rep: 65, c1: "#87c6e8", c2: "#1c3f94", stadium: "أوشيان", cap: 25000 },
    { id: "cfra201", name: "بوردو", short: "بوردو", country: "FRA", tier: 2, region: "FRA", rep: 66, c1: "#1c3f94", c2: "#ffffff", stadium: "ماتمور أتلانتيك", cap: 42000 },
    { id: "cfra202", name: "ميتز", short: "ميتز", country: "FRA", tier: 2, region: "FRA", rep: 65, c1: "#6b1c2b", c2: "#ffffff", stadium: "سان سيمفوريان", cap: 30000 },
    { id: "cfra203", name: "لوريان", short: "لوريان", country: "FRA", tier: 2, region: "FRA", rep: 70, c1: "#f58220", c2: "#000000", stadium: "موستوار", cap: 18000 },
    { id: "cfra204", name: "كليرمون", short: "كليرمون", country: "FRA", tier: 2, region: "FRA", rep: 63, c1: "#e30613", c2: "#1c3f94", stadium: "غابرييل مونبيد", cap: 12000 },
    { id: "cfra205", name: "باستيا", short: "باستيا", country: "FRA", tier: 2, region: "FRA", rep: 62, c1: "#0055a5", c2: "#ffffff", stadium: "أرماند سيزار", cap: 16000 },
    { id: "cfra206", name: "كاين", short: "كاين", country: "FRA", tier: 2, region: "FRA", rep: 61, c1: "#e30613", c2: "#1c3f94", stadium: "ميشيل دورنانو", cap: 21000 },
    { id: "cfra207", name: "غانغان", short: "غانغان", country: "FRA", tier: 2, region: "FRA", rep: 60, c1: "#e30613", c2: "#000000", stadium: "رودورو", cap: 18000 },
    { id: "cfra208", name: "أميان", short: "أميان", country: "FRA", tier: 2, region: "FRA", rep: 60, c1: "#ffffff", c2: "#000000", stadium: "لا ليكورن", cap: 12000 },
    { id: "cfra209", name: "تروا", short: "تروا", country: "FRA", tier: 2, region: "FRA", rep: 66, c1: "#0055a5", c2: "#ffffff", stadium: "أوب", cap: 20000 },
    { id: "cfra210", name: "غرونوبل", short: "غرونوبل", country: "FRA", tier: 2, region: "FRA", rep: 58, c1: "#0055a5", c2: "#ffffff", stadium: "بارك دي سبور", cap: 20000 },
    { id: "cfra211", name: "أجاكسيو", short: "أجاكسيو", country: "FRA", tier: 2, region: "FRA", rep: 58, c1: "#ffffff", c2: "#e30613", stadium: "فرانسوا كوتي", cap: 10000 },
    { id: "cfra212", name: "ديجون", short: "ديجون", country: "FRA", tier: 2, region: "FRA", rep: 57, c1: "#e30613", c2: "#ffffff", stadium: "غاستون جيرار", cap: 16000 },
    { id: "cfra213", name: "باريس إف سي", short: "باريس إف سي", country: "FRA", tier: 2, region: "FRA", rep: 73, c1: "#0055a5", c2: "#ffffff", stadium: "شارليتي", cap: 20000 },
    { id: "cfra214", name: "روديز", short: "روديز", country: "FRA", tier: 2, region: "FRA", rep: 55, c1: "#e30613", c2: "#000000", stadium: "بول لينيون", cap: 6000 },
    { id: "cfra215", name: "بولوني", short: "بولوني", country: "FRA", tier: 2, region: "FRA", rep: 55, c1: "#e30613", c2: "#ffffff", stadium: "ليبراسيون", cap: 15000 },
    { id: "cfra216", name: "مارتيغ", short: "مارتيغ", country: "FRA", tier: 2, region: "FRA", rep: 54, c1: "#0055a5", c2: "#ffffff", stadium: "فرانسيس توركان", cap: 9000 },
    { id: "cfra217", name: "أنيسي", short: "أنيسي", country: "FRA", tier: 2, region: "FRA", rep: 53, c1: "#e30613", c2: "#ffffff", stadium: "بارك دي سبور", cap: 15000 },
    { id: "cfra218", name: "لافال", short: "لافال", country: "FRA", tier: 2, region: "FRA", rep: 53, c1: "#f58220", c2: "#000000", stadium: "فرانسيس لو باس", cap: 18000 }
,
    { id: "cpor11", name: "سبورتنغ لشبونة", short: "سبورتنغ", country: "POR", tier: 1, region: "POR", rep: 90, c1: "#1a7a3c", c2: "#ffffff", stadium: "خوسيه ألفالادي", cap: 50000 },
    { id: "cpor12", name: "بنفيكا", short: "بنفيكا", country: "POR", tier: 1, region: "POR", rep: 90, c1: "#c8102e", c2: "#ffffff", stadium: "النور", cap: 64642 },
    { id: "cpor13", name: "بورتو", short: "بورتو", country: "POR", tier: 1, region: "POR", rep: 89, c1: "#0b3b8c", c2: "#ffffff", stadium: "الدراجاو", cap: 50033 },
    { id: "cpor14", name: "براغا", short: "براغا", country: "POR", tier: 1, region: "POR", rep: 82, c1: "#c8102e", c2: "#ffffff", stadium: "براغا البلدي", cap: 30286 },
    { id: "cpor15", name: "فيتوريا غيماريش", short: "فيتوريا", country: "POR", tier: 1, region: "POR", rep: 76, c1: "#ffffff", c2: "#000000", stadium: "د. أفونسو هنريكس", cap: 30029 },
    { id: "cpor16", name: "فاماليكاو", short: "فاماليكاو", country: "POR", tier: 1, region: "POR", rep: 74, c1: "#0b3b8c", c2: "#ffffff", stadium: "فاماليكاو", cap: 5186 },
    { id: "cpor17", name: "موريرينسي", short: "موريرينسي", country: "POR", tier: 1, region: "POR", rep: 72, c1: "#0a7d3c", c2: "#ffffff", stadium: "خواكيم دي ألميدا فريتاس", cap: 6153 },
    { id: "cpor18", name: "سانتا كلارا", short: "سانتا كلارا", country: "POR", tier: 1, region: "POR", rep: 70, c1: "#c8102e", c2: "#ffffff", stadium: "ساو ميغيل", cap: 12500 },
    { id: "cpor19", name: "إستوريل", short: "إستوريل", country: "POR", tier: 1, region: "POR", rep: 70, c1: "#ffd700", c2: "#0b3b8c", stadium: "أنطونيو كويمبرا دا موتا", cap: 5000 },
    { id: "cpor110", name: "ريو أفي", short: "ريو أفي", country: "POR", tier: 1, region: "POR", rep: 69, c1: "#0a7d3c", c2: "#ffffff", stadium: "أركوس", cap: 5000 },
    { id: "cpor111", name: "أروكا", short: "أروكا", country: "POR", tier: 1, region: "POR", rep: 69, c1: "#ffd700", c2: "#000000", stadium: "أروكا", cap: 5600 },
    { id: "cpor112", name: "كازا بيا", short: "كازا بيا", country: "POR", tier: 1, region: "POR", rep: 67, c1: "#000000", c2: "#ffffff", stadium: "كازا بيا", cap: 4000 },
    { id: "cpor113", name: "ناسيونال", short: "ناسيونال", country: "POR", tier: 1, region: "POR", rep: 67, c1: "#000000", c2: "#ffffff", stadium: "ماديرا", cap: 5132 },
    { id: "cpor114", name: "جيل فيسنتي", short: "جيل فيسنتي", country: "POR", tier: 1, region: "POR", rep: 67, c1: "#c8102e", c2: "#ffffff", stadium: "أديلينو ريبيرو نوفو", cap: 12000 },
    { id: "cpor115", name: "إستريلا أمادورا", short: "إستريلا", country: "POR", tier: 1, region: "POR", rep: 66, c1: "#c8102e", c2: "#ffffff", stadium: "خوسيه غوميز", cap: 9288 },
    { id: "cpor116", name: "أفيس", short: "أفيس", country: "POR", tier: 1, region: "POR", rep: 65, c1: "#0b3b8c", c2: "#ffffff", stadium: "أفيس", cap: 6000 },
    { id: "cpor117", name: "ألفيركا", short: "ألفيركا", country: "POR", tier: 1, region: "POR", rep: 65, c1: "#ffd700", c2: "#000000", stadium: "ألفيركا", cap: 4500 },
    { id: "cpor118", name: "تونجيلا", short: "تونجيلا", country: "POR", tier: 1, region: "POR", rep: 64, c1: "#0a7d3c", c2: "#ffffff", stadium: "تونجيلا", cap: 5000 },
    { id: "cpor21", name: "فيتوريا سيتوبال", short: "سيتوبال", country: "POR", tier: 2, region: "POR", rep: 63, c1: "#0a7d3c", c2: "#ffffff", stadium: "بونفيم", cap: 21000 },
    { id: "cpor22", name: "فيزيلا", short: "فيزيلا", country: "POR", tier: 2, region: "POR", rep: 62, c1: "#0b3b8c", c2: "#ffffff", stadium: "فيزيلا", cap: 6000 },
    { id: "cpor23", name: "بينافييل", short: "بينافييل", country: "POR", tier: 2, region: "POR", rep: 61, c1: "#c8102e", c2: "#ffffff", stadium: "بينافييل", cap: 5200 },
    { id: "cpor24", name: "شافيس", short: "شافيس", country: "POR", tier: 2, region: "POR", rep: 61, c1: "#c8102e", c2: "#ffffff", stadium: "إنغينheiro مانويل برانكو", cap: 8000 },
    { id: "cpor25", name: "ليشويس", short: "ليشويس", country: "POR", tier: 2, region: "POR", rep: 60, c1: "#0a7d3c", c2: "#ffffff", stadium: "دو بولو", cap: 5000 },
    { id: "cpor26", name: "أونياو دي لييريا", short: "لييريا", country: "POR", tier: 2, region: "POR", rep: 60, c1: "#c8102e", c2: "#ffffff", stadium: "كامبو دا مارينيا", cap: 9600 },
    { id: "cpor27", name: "ماريتيمو", short: "ماريتيمو", country: "POR", tier: 2, region: "POR", rep: 60, c1: "#000000", c2: "#ffd700", stadium: "باركيروس", cap: 10500 },
    { id: "cpor28", name: "توريينسي", short: "توريينسي", country: "POR", tier: 2, region: "POR", rep: 59, c1: "#ffd700", c2: "#000000", stadium: "توريس", cap: 3000 },
    { id: "cpor29", name: "فييرينسي", short: "فييرينسي", country: "POR", tier: 2, region: "POR", rep: 58, c1: "#0b3b8c", c2: "#ffffff", stadium: "ماركولينو كاسترو", cap: 5000 },
    { id: "cpor210", name: "أكاديميكو فيزيو", short: "فيزيو", country: "POR", tier: 2, region: "POR", rep: 58, c1: "#000000", c2: "#ffffff", stadium: "فونتينيلو", cap: 9000 },
    { id: "cpor211", name: "مافرا", short: "مافرا", country: "POR", tier: 2, region: "POR", rep: 57, c1: "#0a7d3c", c2: "#ffffff", stadium: "مافرا", cap: 5000 },
    { id: "cpor212", name: "أوليفيرينسي", short: "أوليفيرينسي", country: "POR", tier: 2, region: "POR", rep: 56, c1: "#c8102e", c2: "#ffffff", stadium: "كارلوس أوسوريو", cap: 4000 },
    { id: "cpor213", name: "ألمادا", short: "ألمادا", country: "POR", tier: 2, region: "POR", rep: 55, c1: "#0b3b8c", c2: "#ffffff", stadium: "ألمادا", cap: 3000 },
    { id: "cpor214", name: "بيلينينسيس", short: "بيلينينسيس", country: "POR", tier: 2, region: "POR", rep: 55, c1: "#0b3b8c", c2: "#ffffff", stadium: "ريستيلو", cap: 3000 },
    { id: "cpor215", name: "فارينسي", short: "فارينسي", country: "POR", tier: 2, region: "POR", rep: 54, c1: "#000000", c2: "#ffffff", stadium: "فارو", cap: 4000 },
    { id: "cpor216", name: "بورتيمونينسي", short: "بورتيمونينسي", country: "POR", tier: 2, region: "POR", rep: 54, c1: "#000000", c2: "#ffffff", stadium: "بورتيمون", cap: 4000 },
    { id: "cpor217", name: "أكاديميكا", short: "أكاديميكا", country: "POR", tier: 2, region: "POR", rep: 53, c1: "#000000", c2: "#ffffff", stadium: "سيداد دي كويمبرا", cap: 30000 },
    { id: "cpor218", name: "أمورا", short: "أمورا", country: "POR", tier: 2, region: "POR", rep: 52, c1: "#0a7d3c", c2: "#ffffff", stadium: "أمورا", cap: 3000 }
  ];

  var LEAGUES = [
    { id: "EGY1", country: "EGY", tier: 1, name: "الدوري المصري", size: 18 },
    { id: "EGY2", country: "EGY", tier: 2, name: "دوري المحترفين", size: 18 },
    { id: "ENG1", country: "ENG", tier: 1, name: "الدوري الإنجليزي", size: 20 },
    { id: "ENG2", country: "ENG", tier: 2, name: "التشامبيونشيب", size: 20 },
    { id: "ESP1", country: "ESP", tier: 1, name: "الدوري الإسباني", size: 20 },
    { id: "ESP2", country: "ESP", tier: 2, name: "الدرجة الثانية", size: 20 },
    { id: "ITA1", country: "ITA", tier: 1, name: "الدوري الإيطالي", size: 20 },
    { id: "ITA2", country: "ITA", tier: 2, name: "الدرجة الثانية", size: 20 },
    { id: "FRA1", country: "FRA", tier: 1, name: "الدوري الفرنسي", size: 18 },
    { id: "FRA2", country: "FRA", tier: 2, name: "الدرجة الثانية", size: 18 },
    { id: "POR1", country: "POR", tier: 1, name: "الدوري البرتغالي", size: 18 },
    { id: "POR2", country: "POR", tier: 2, name: "الدرجة الثانية البرتغالية", size: 18 }
  ];

  var COUNTRIES = [
    { code: "EGY", name: "مصر", flag: "🇪🇬", tiers: ["EGY1", "EGY2"] },
    { code: "ENG", name: "إنجلترا", flag: "🏴", tiers: ["ENG1", "ENG2"] },
    { code: "ESP", name: "إسبانيا", flag: "🇪🇸", tiers: ["ESP1", "ESP2"] },
    { code: "ITA", name: "إيطاليا", flag: "🇮🇹", tiers: ["ITA1", "ITA2"] },
    { code: "FRA", name: "فرنسا", flag: "🇫🇷", tiers: ["FRA1", "FRA2"] },
    { code: "POR", name: "البرتغال", flag: "🇵🇹", tiers: ["POR1", "POR2"] }
  ];

  var POSITIONS = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  var POS_AR = { GK: 'حارس', CB: 'قلب دفاع', LB: 'ظهير أيسر', RB: 'ظهير أيمن', DM: 'وسط مدافع', CM: 'وسط ملعب', CAM: 'صانع ألعاب', LW: 'جناح أيسر', RW: 'جناح أيمن', ST: 'مهاجم' };
  var POS_GROUP = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', DM: 'MID', CM: 'MID', CAM: 'MID', LW: 'ATT', RW: 'ATT', ST: 'ATT' };

  var ATTRS = ['speed', 'shooting', 'passing', 'dribbling', 'defending', 'physical'];
  var ATTR_AR = { speed: 'سرعة', shooting: 'تسديد', passing: 'تمرير', dribbling: 'مراوغة', defending: 'دفاع', physical: 'بدنية' };

  var WEIGHTS = {
    GK: { speed: 0.05, shooting: 0.02, passing: 0.10, dribbling: 0.03, defending: 0.55, physical: 0.25 },
    CB: { speed: 0.14, shooting: 0.03, passing: 0.14, dribbling: 0.04, defending: 0.45, physical: 0.20 },
    LB: { speed: 0.22, shooting: 0.05, passing: 0.18, dribbling: 0.12, defending: 0.30, physical: 0.13 },
    RB: { speed: 0.22, shooting: 0.05, passing: 0.18, dribbling: 0.12, defending: 0.30, physical: 0.13 },
    DM: { speed: 0.12, shooting: 0.08, passing: 0.28, dribbling: 0.12, defending: 0.28, physical: 0.12 },
    CM: { speed: 0.14, shooting: 0.12, passing: 0.30, dribbling: 0.18, defending: 0.14, physical: 0.12 },
    CAM: { speed: 0.16, shooting: 0.20, passing: 0.28, dribbling: 0.24, defending: 0.05, physical: 0.07 },
    LW: { speed: 0.28, shooting: 0.20, passing: 0.16, dribbling: 0.26, defending: 0.03, physical: 0.07 },
    RW: { speed: 0.28, shooting: 0.20, passing: 0.16, dribbling: 0.26, defending: 0.03, physical: 0.07 },
    ST: { speed: 0.24, shooting: 0.36, passing: 0.10, dribbling: 0.18, defending: 0.02, physical: 0.10 }
  };

  var FORMATIONS = {
    '4-3-3': [['GK', 0, 0], ['LB', -22, -20], ['CB', -8, -24], ['CB', 8, -24], ['RB', 22, -20], ['CM', -14, -6], ['DM', 0, -10], ['CM', 14, -6], ['LW', -20, 20], ['ST', 0, 26], ['RW', 20, 20]],
    '4-4-2': [['GK', 0, 0], ['LB', -22, -20], ['CB', -8, -24], ['CB', 8, -24], ['RB', 22, -20], ['LM', -20, -2], ['CM', -6, -8], ['CM', 8, -8], ['RM', 20, -2], ['ST', -7, 22], ['ST', 7, 22]],
    '4-2-3-1': [['GK', 0, 0], ['LB', -22, -20], ['CB', -8, -24], ['CB', 8, -24], ['RB', 22, -20], ['DM', -7, -12], ['DM', 7, -12], ['LW', -20, 8], ['CAM', 0, 6], ['RW', 20, 8], ['ST', 0, 24]],
    '3-5-2': [['GK', 0, 0], ['CB', -14, -24], ['CB', 0, -26], ['CB', 14, -24], ['LM', -24, -4], ['CM', -8, -8], ['DM', 0, -14], ['CM', 8, -8], ['RM', 24, -4], ['ST', -8, 22], ['ST', 8, 22]],
    '5-3-2': [['GK', 0, 0], ['LB', -24, -16], ['CB', -12, -25], ['CB', 0, -27], ['CB', 12, -25], ['RB', 24, -16], ['CM', -10, -6], ['CM', 0, -10], ['CM', 10, -6], ['ST', -7, 22], ['ST', 7, 22]]
  };

  var FIRST = ['محمد', 'أحمد', 'كريم', 'عمر', 'يوسف', 'مصطفى', 'محمود', 'حسين', 'علي', 'طارق', 'شادي', 'زياد', 'أنس', 'مروان', 'سيف', 'أدهم', 'ياسين', 'فارس', 'حمزة', 'إسلام', 'عمرو', 'هاني', 'وليد', 'شريف', 'مجدي', 'سامح', 'أيمن', 'بلال', 'رمضان', 'خالد', 'نادر', 'تامر'];
  var LAST = ['عبد الله', 'مصطفى', 'حسن', 'السيد', 'فتحي', 'عبد الرحمن', 'الشناوي', 'مرسي', 'جابر', 'سليمان', 'حجازي', 'النني', 'رمضان', 'زيزو', 'عادل', 'بدوي', 'شلبي', 'عواض', 'غالي', 'متعب', 'فتح الله', 'سالم', 'درويش', 'منصور', 'رفعت', 'عاشور', 'الحضري', 'صبحي', 'كمال', 'الشحات', 'تريزيجيه', 'حمدي'];
  var FOREIGN_FIRST = ['لامين', 'ماتيو', 'لوكا', 'دييجو', 'كاي', 'نوا', 'يونس', 'أندريه', 'رافاييل', 'ميلان', 'تيو', 'إريك', 'إيفان', 'صامويل', 'عمر', 'آدم', 'ليو', 'ماركو', 'نونو', 'تياجو', 'سفين', 'جوليان', 'إلياس', 'روبن'];
  var FOREIGN_LAST = ['سيلفا', 'مورينو', 'دياز', 'كايزر', 'نوفاك', 'لوران', 'برونو', 'سانتوس', 'فيريرا', 'هيرمان', 'دومينجيز', 'إيكي', 'أوليفيرا', 'كاسترو', 'بيرج', 'مارتينز', 'روميرو', 'فوجت', 'ألونسو', 'باتيستا'];

  var COMMENT_TEMPLATES = {
    hat_trick: ['هاتريك؟ ده مش طبيعي 😱', 'تلاتة في ماتش واحد، أنا مش مصدق', 'اللاعب ده محتاج حراسة شخصية', 'هاتريك وياخد رجل الماتش، طبعاً', 'أنا حضرت التاريخ النهاردة', 'بيعمل إيه ده! تلاتة!', 'الولد ده مش من الدنيا دي'],
    goal: ['جولllll 🔥', 'شوف الشغل ده!', 'أنا قلت من الأول إنه موهبة', 'الجون ده يستاهل تتفرج عليه عشر مرات', 'هدف عالمي والله', 'بيسجل وهو مغمض'],
    assist: ['التمريرة دي أحلى من الهدف', 'بص شوف الرؤية دي', 'بيلعب بعينه مقفولة', 'تمريرة بمقاس'],
    motm: ['رجل الماتش ومن غير كلام', 'مستوى ثابت كل أسبوع', 'لو مش رجل الماتش يبقى فيه ظلم'],
    win: ['ماتش كبير، والفريق كسب', 'أداء يفرح', 'كده بنحب الكورة', 'تلات نقاط ومش مهم الأداء'],
    loss: ['أداء بيضايق، بجد', 'مين المسؤول عن اللي بيحصل ده؟', 'خسارة توجع', 'الفريق محتاج وقفة'],
    draw: ['تعادل مش مفهوم', 'كنا نستاهل أكتر', 'نقطة ومش عارف أفرح ولا أزعل'],
    red: ['الكارت الأحمر ده غباء', 'طرد في وقت حرج', 'ده ضيع الفريق'],
    injury: ['ربنا يقومه بالسلامة', 'إصابة في وقت غلط', 'الفريق مش ناقص'],
    transfer: ['انتقال كبير، ربنا يوفقه', 'مش عايزينه يمشي', 'اللاعب ده يستاهل أكبر من كده'],
    scout: ['سمعت إن كشافين كانوا في المدرجات', 'في ناس بتتفرج عليك من فوق', 'الطريق لأوروبا بدأ'],
    general: ['متابع من أول يوم', 'الكورة محتاجة صبر', 'يلا بينا', 'الجاي أحلى', 'ثق في الفريق']
  };

  var NEWS_TEMPLATES = {
    form_hot: ['{player} في أفضل حالاته قبل مواجهة {opponent}', 'تقارير: {club} يعتمد على {player} في الفترة الجاية'],
    form_cold: ['ضغط على {player} بعد تراجع المستوى', 'الجمهور يطالب بتغيير في مركز {player}'],
    transfer: ['{club} يدرس ضم {player}', 'سوق الانتقالات: {player} على رادار الأندية'],
    table: ['{club} يقفز للمركز {rank} بعد الفوز', 'الجدول يتغير: {club} في المركز {rank}'],
    injury: ['إصابة تُبعد {player} عن الملاعب', 'الجهاز الطبي يعلن غياب {player}'],
    record: ['{player} يدخل تاريخ {club}', 'رقم جديد باسم {player}']
  };



  var DATA = {
    CLUBS: CLUBS, LEAGUES: LEAGUES, COUNTRIES: COUNTRIES,
    POSITIONS: POSITIONS, POS_AR: POS_AR, POS_GROUP: POS_GROUP,
    ATTRS: ATTRS, ATTR_AR: ATTR_AR, WEIGHTS: WEIGHTS, FORMATIONS: FORMATIONS,
    FIRST: FIRST, LAST: LAST, FOREIGN_FIRST: FOREIGN_FIRST, FOREIGN_LAST: FOREIGN_LAST,
    COMMENTS: COMMENT_TEMPLATES, NEWS: NEWS_TEMPLATES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - engine.js
   State, players, squads, leagues, fixtures, tables, transfers, training, injuries. */
(function (root) {
  'use strict';
  var D = root.DATA;
  var E = {};

  /* ---------- rng ---------- */
  E.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function rint(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  E.clamp = clamp; E.rint = rint; E.pick = pick;

  E.club = function (id) {
    for (var i = 0; i < D.CLUBS.length; i++) if (D.CLUBS[i].id === id) return D.CLUBS[i];
    return null;
  };
  E.country = function (code) {
    for (var i = 0; i < D.COUNTRIES.length; i++) if (D.COUNTRIES[i].code === code) return D.COUNTRIES[i];
    return null;
  };
  E.leagueInfo = function (id) {
    for (var i = 0; i < D.LEAGUES.length; i++) if (D.LEAGUES[i].id === id) return D.LEAGUES[i];
    return null;
  };
  E.clubsOf = function (code) { return D.CLUBS.filter(function (c) { return c.country === code; }); };
  E.clubsIn = function (leagueId) { return D.CLUBS.filter(function (c) { return (c.country + c.tier) === leagueId; }); };
  E.leagueOfClub = function (clubId) { var c = E.club(clubId); return c ? c.country + c.tier : 'EGY1'; };

  /* ---------- players ---------- */
  E.overall = function (pos, a) {
    var w = D.WEIGHTS[pos] || D.WEIGHTS.CM, s = 0;
    for (var k in w) s += (a[k] || 50) * w[k];
    return Math.round(clamp(s, 20, 99));
  };

  E.makePlayer = function (r, club, opts) {
    opts = opts || {};
    var pos = opts.pos || pick(r, ['GK', 'CB', 'CB', 'LB', 'RB', 'DM', 'CM', 'CM', 'CAM', 'LW', 'RW', 'ST', 'ST']);
    var age = opts.age || rint(r, 17, 34);
    var regAdj = club.country === 'EGY' ? 0 : 5;
    var base = opts.overall || clamp(60 + (club.rep - 62) * 0.52 + regAdj + rint(r, -6, 6) - (age < 21 ? 5 : 0) + (age > 31 ? 2 : 0), 40, 90);
    var attrs = {};
    D.ATTRS.forEach(function (k) { attrs[k] = clamp(base + rint(r, -9, 9), 25, 97); });
    if (pos === 'GK') { attrs.defending = clamp(base + rint(r, 4, 10), 25, 97); attrs.shooting = clamp(base - 25, 20, 70); }
    if (pos === 'ST') { attrs.shooting = clamp(base + rint(r, 5, 12), 25, 97); attrs.defending = clamp(base - 22, 20, 70); }
    if (pos === 'CB') { attrs.defending = clamp(base + rint(r, 5, 12), 25, 97); attrs.shooting = clamp(base - 20, 20, 70); }
    if (pos === 'LW' || pos === 'RW') { attrs.speed = clamp(base + rint(r, 4, 12), 25, 97); }
    if (pos === 'CAM') { attrs.passing = clamp(base + rint(r, 4, 12), 25, 97); }
    var ov = E.overall(pos, attrs);
    var pot = ov + (age <= 20 ? rint(r, 3, 24) : age <= 24 ? rint(r, 1, 13) : rint(r, 0, 4));
    var name = opts.name || (club.country !== 'EGY' && r() < 0.8
      ? pick(r, D.FOREIGN_FIRST) + ' ' + pick(r, D.FOREIGN_LAST)
      : pick(r, D.FIRST) + ' ' + pick(r, D.LAST));
    var p = {
      id: 'p' + Math.floor(r() * 1e9).toString(36) + Math.floor(Math.random() * 1000).toString(36),
      name: name, pos: pos, age: age, attrs: attrs, overall: ov, potential: clamp(pot, ov, 96),
      clubId: club.id, form: rint(r, 40, 75), morale: rint(r, 55, 85),
      fitness: 100, injury: 0, cards: 0, ban: 0, value: 0, wage: 0,
      goals: 0, assists: 0, apps: 0, motm: 0, ratingSum: 0, seasonGoals: 0, seasonAssists: 0,
      history: [], isUser: false, trained: 0
    };
    p.value = E.playerValue(p);
    p.wage = Math.round(p.value * 0.0025 / 1000) * 1000 + 3000;
    return p;
  };

  E.playerValue = function (p) {
    var ageF = p.age <= 21 ? 1.9 : p.age <= 25 ? 1.45 : p.age <= 29 ? 1.0 : p.age <= 32 ? 0.55 : 0.25;
    var q = Math.pow(Math.max(0, p.overall - 45) / 40, 2.6);
    return Math.max(25000, Math.round(q * ageF * 18000000 / 10000) * 10000);
  };

  E.makeSquad = function (r, club) {
    var squad = [];
    var need = ['GK', 'GK', 'CB', 'CB', 'CB', 'LB', 'LB', 'RB', 'RB', 'DM', 'CM', 'CM', 'CM', 'CAM', 'CAM', 'LW', 'LW', 'RW', 'RW', 'ST', 'ST', 'ST'];
    need.forEach(function (pos) { squad.push(E.makePlayer(r, club, { pos: pos, age: rint(r, 18, 33) })); });
    for (var i = 0; i < 3; i++) squad.push(E.makePlayer(r, club, { age: rint(r, 17, 20), overall: clamp(56 + (club.rep - 62) * 0.4 - rint(r, 6, 14), 38, 72) }));
    var nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
    squad.forEach(function (p, i) { p.shirt = nums[i] || (26 + i); });
    return squad;
  };

  E.ensureSquad = function (st, clubId) {
    if (st.squads[clubId]) return st.squads[clubId];
    var club = E.club(clubId);
    if (!club) return [];
    var r = E.rng((st.seed || 1) + clubId.length * 977 + clubId.charCodeAt(0) * 31);
    st.squads[clubId] = E.makeSquad(r, club);
    return st.squads[clubId];
  };

  /* ---------- fixtures ---------- */
  E.roundRobin = function (teams, r) {
    var t = teams.slice();
    for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = t[i]; t[i] = t[j]; t[j] = x; }
    var n = t.length, rounds = [], half = n / 2, arr = t.slice();
    for (var rd = 0; rd < n - 1; rd++) {
      var pairs = [];
      for (var k = 0; k < half; k++) {
        var home = arr[k], away = arr[n - 1 - k];
        if (rd % 2 === 1) { var tmp = home; home = away; away = tmp; }
        pairs.push({ home: home.id, away: away.id });
      }
      rounds.push(pairs);
      arr.splice(1, 0, arr.pop());
    }
    var second = rounds.map(function (pairs) { return pairs.map(function (m) { return { home: m.away, away: m.home }; }); });
    return rounds.concat(second);
  };

  E.emptyTable = function (teams) {
    var t = {};
    teams.forEach(function (c) { t[c.id] = { id: c.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
    return t;
  };

  E.standings = function (table) {
    return Object.keys(table).map(function (k) { return table[k]; }).sort(function (a, b) {
      if (b.pts !== a.pts) return b.pts - a.pts;
      var gd = (b.gf - b.ga) - (a.gf - a.ga);
      if (gd !== 0) return gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.id < b.id ? -1 : 1;
    });
  };

  E.rankOf = function (table, clubId) {
    var s = E.standings(table);
    for (var i = 0; i < s.length; i++) if (s[i].id === clubId) return i + 1;
    return 0;
  };

  /* ---------- new game ---------- */
  E.newGame = function (opts) {
    var seed = opts.seed || (Date.now() % 1000000);
    var r = E.rng(seed);
    var st = {
      version: 3, seed: seed, mode: opts.mode, week: 0, season: 1,
      squads: {}, leagues: {}, cups: {}, europe: null,
      feed: [], news: [], offers: [], scouts: [], inbox: [],
      stadium: { pitch: 1, medical: 1, gym: 1, academy: 1, shop: 1 },
      tactics: { formation: '4-3-3', mentality: 'متوازن', pressing: 'متوسط' },
      history: [], transfers: [], finances: { balance: 0, wageBill: 0, income: 0 },
      seasonStats: { goals: 0, assists: 0, apps: 0, motm: 0, wins: 0, draws: 0, losses: 0 },
      trust: { coach: 60, board: 60, trend: 0, reason: 'بداية الموسم' },
      unlocked: {}, log: [], country: opts.country || 'EGY', nationality: opts.nationality || opts.country || 'EGY'
    };

    D.LEAGUES.forEach(function (lg) {
      var teams = E.clubsIn(lg.id);
      st.leagues[lg.id] = {
        id: lg.id, name: lg.name, country: lg.country, tier: lg.tier,
        teams: teams.map(function (c) { return c.id; }),
        fixtures: E.roundRobin(teams, r), table: E.emptyTable(teams), results: []
      };
    });

    st.clubId = opts.clubId;
    st.country = E.club(opts.clubId).country;
    st.user = null;

    // squads only for the league the player starts in (others are generated when needed)
    E.clubsIn(E.leagueOfClub(opts.clubId)).forEach(function (c) { E.ensureSquad(st, c.id); });

    if (opts.mode === 'player') {
      var attrs = {};
      var base = 48;
      D.ATTRS.forEach(function (k) { attrs[k] = clamp(base + rint(r, -5, 5), 30, 70); });
      var pos = opts.pos || 'ST';
      if (pos === 'GK') { attrs.defending = 62; attrs.shooting = 32; }
      if (pos === 'ST') { attrs.shooting = 64; attrs.defending = 32; }
      if (pos === 'CB') { attrs.defending = 64; attrs.shooting = 34; }
      if (pos === 'LW' || pos === 'RW') attrs.speed = 66;
      if (pos === 'CAM') attrs.passing = 64;
      var me = {
        name: opts.name || 'لاعب جديد', pos: pos, age: opts.age || 16,
        attrs: attrs, overall: E.overall(pos, attrs), potential: rint(r, 80, 96),
        clubId: opts.clubId, shirt: 10, form: 60, morale: 80, fitness: 100, injury: 0,
        cards: 0, ban: 0, goals: 0, assists: 0, apps: 0, motm: 0, ratingSum: 0,
        seasonGoals: 0, seasonAssists: 0, reputation: 5, followers: 300, wage: 6000,
        contract: 3, value: 250000, caps: 0, ntGoals: 0, trophies: [], awards: [],
        trained: 0, isUser: true, history: [], energy: 100, nationality: st.nationality,
        money: 0, assets: [], youth: true, youthApps: 0, youthGoals: 0, youthRating: 0
      };
      st.user = me;
      st.squads[opts.clubId].push(me);
      st.squads[opts.clubId].sort(function (a, b) { return b.overall - a.overall; });
    } else {
      st.finances.balance = Math.round(E.club(opts.clubId).rep * 420000);
    }

    st.lineupClub = opts.clubId;
    st.lineup = E.autoLineup(st, opts.clubId);
    E.seedFeed(st);
    E.makeSeasonCups(st, r);
    return st;
  };

  E.makeSeasonCups = function (st, r) {
    // domestic cup per country: top 16 clubs of that country (tier 1 + strongest tier 2)
    D.COUNTRIES.forEach(function (co) {
      var teams = D.CLUBS.filter(function (c) { return c.country === co.code; })
        .sort(function (a, b) { return b.rep - a.rep; }).slice(0, 16).map(function (c) { return c.id; });
      for (var i = teams.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = teams[i]; teams[i] = teams[j]; teams[j] = x; }
      var cupName = ({ EGY: 'كأس مصر', ENG: 'كأس الاتحاد الإنجليزي (FA Cup)', ESP: 'كأس ملك إسبانيا (Copa del Rey)', ITA: 'كأس إيطاليا (Coppa Italia)', FRA: 'كأس فرنسا (Coupe de France)' })[co.code] || ('كأس ' + co.name);
      st.cups[co.code] = { key: co.code, name: cupName, round: 0, alive: teams, rounds: [], winner: null, roundNames: ['دور الـ16', 'ربع النهائي', 'نصف النهائي', 'النهائي'] };
    });
    // champions cup: strongest 32 clubs across every country
    var all = D.CLUBS.slice().sort(function (a, b) { return b.rep - a.rep; }).slice(0, 32).map(function (c) { return c.id; });
    for (var i = all.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = all[i]; all[i] = all[j]; all[j] = x; }
    var cwc = [];
    D.COUNTRIES.forEach(function (co) {
      var best = D.CLUBS.filter(function (c) { return c.country === co.code; }).sort(function (a, b) { return b.rep - a.rep; })[0];
      if (best) cwc.push(best.id);
    });
    D.CLUBS.slice().sort(function (a, b) { return b.rep - a.rep; }).forEach(function (c) {
      if (cwc.length < 8 && cwc.indexOf(c.id) < 0) cwc.push(c.id);
    });
    st.cwc = { key: 'cwc', name: 'كأس العالم للأندية', round: 0, alive: cwc, rounds: [], winner: null, roundNames: ['ربع النهائي', 'نصف النهائي', 'النهائي'] };
    st.europe = { key: 'europe', name: 'دوري أبطال أوروبا', round: 0, alive: all, rounds: [], winner: null, roundNames: ['دور الـ32', 'دور الـ16', 'ربع النهائي', 'نصف النهائي', 'النهائي'] };
  };

  /* ---------- lineup ---------- */
  E.autoLineup = function (st, clubId) {
    var squad = E.ensureSquad(st, clubId);
    var form = (st.tactics && st.tactics.formation) || '4-3-3';
    var slots = D.FORMATIONS[form] || D.FORMATIONS['4-3-3'];
    var used = {}, out = [];
    slots.forEach(function (slot) {
      var pos = slot[0], best = null, bestScore = -1;
      squad.forEach(function (p) {
        if (used[p.id] || p.injury > 0 || p.ban > 0 || p.youth) return;
        var same = p.pos === pos ? 30 : (D.POS_GROUP[p.pos] === D.POS_GROUP[pos] ? 12 : 0);
        var sc = p.overall + same + p.form * 0.12;
        if (sc > bestScore) { bestScore = sc; best = p; }
      });
      if (best) { used[best.id] = 1; out.push(best.id); }
    });
    if (st.mode === 'player' && st.user && st.user.clubId === clubId && st.user.injury === 0 && st.user.ban === 0 && !st.user.youth) {
      if (out.indexOf(st.user.id) < 0) {
        var weakest = -1, wScore = 1e9;
        out.forEach(function (id, i) {
          var p = squad.filter(function (x) { return x.id === id; })[0];
          if (!p || p.isUser) return;
          if (D.POS_GROUP[p.pos] === D.POS_GROUP[st.user.pos] && p.overall < wScore) { wScore = p.overall; weakest = i; }
        });
        var canCompete = true;
        if (weakest >= 0) {
          var wk = squad.filter(function (x) { return x.id === out[weakest]; })[0];
          canCompete = !wk || st.user.overall >= wk.overall - 6;
          if (canCompete) out[weakest] = st.user.id;
        }
        st.user.onBench = !canCompete;
      }
    }
    return out;
  };

  E.lineupPlayers = function (st, clubId) {
    var lu = (st.lineupClub === clubId && st.lineup) ? st.lineup : E.autoLineup(st, clubId);
    var squad = E.ensureSquad(st, clubId);
    var out = lu.map(function (id) { return squad.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
    if (out.length < 11) {
      squad.forEach(function (p) { if (out.length < 11 && out.indexOf(p) < 0 && p.injury === 0 && p.ban === 0 && !p.youth) out.push(p); });
    }
    return out;
  };


  /* ---------- calendar ---------- */
  E.MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  E.DAYS_AR = ['الأحد','الاتنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  E.dateOfWeek = function (st, week) {
    var w = (week == null ? st.week : week);
    var year = 2026 + ((st.season || 1) - 1);
    var base = Date.UTC(year, 7, 15); // 15 August
    var d = new Date(base + w * 7 * 86400000);
    var day = E.DAYS_AR[d.getUTCDay()], dd = d.getUTCDate(), mm = E.MONTHS_AR[d.getUTCMonth()];
    return { y: d.getUTCFullYear(), d: dd, m: mm, day: day, label: day + ' ' + dd + ' ' + mm, full: day + ' ' + dd + ' ' + mm + ' ' + d.getUTCFullYear() };
  };

  /* ---------- ratings ---------- */
  E.teamStrength = function (st, clubId) {
    var xi = E.lineupPlayers(st, clubId);
    if (!xi.length) return E.repStrength(clubId);
    var g = { GK: [], DEF: [], MID: [], ATT: [] };
    xi.forEach(function (p) { (g[D.POS_GROUP[p.pos]] || g.MID).push(p.overall * (0.9 + p.form / 500) * (0.92 + p.morale / 800)); });
    function avg(a, fb) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : fb; }
    var gk = avg(g.GK, 60), def = avg(g.DEF, 58), mid = avg(g.MID, 58), att = avg(g.ATT, 58);
    return {
      gk: gk, def: def, mid: mid, att: att,
      attack: att * 0.55 + mid * 0.45,
      defence: def * 0.6 + gk * 0.2 + mid * 0.2,
      control: mid * 0.7 + def * 0.15 + att * 0.15,
      overall: Math.round(att * 0.3 + mid * 0.3 + def * 0.28 + gk * 0.12)
    };
  };

  E.repStrength = function (clubId) {
    var c = E.club(clubId);
    var base = 60 + (c.rep - 62) * 0.52 + (c.country === 'EGY' ? 0 : 5);
    return { gk: base, def: base, mid: base, att: base, attack: base, defence: base, control: base, overall: Math.round(base) };
  };

  /* ---------- week flow ---------- */
  E.weekFixtures = function (st, leagueId, week) {
    var lg = st.leagues[leagueId];
    if (!lg) return [];
    return lg.fixtures[week % lg.fixtures.length] || [];
  };

  E.applyResult = function (st, leagueId, m, res) {
    var lg = st.leagues[leagueId];
    if (!lg) return;
    var t = lg.table, h = t[m.home], a = t[m.away];
    if (!h || !a) return;
    h.p++; a.p++;
    h.gf += res.score[0]; h.ga += res.score[1];
    a.gf += res.score[1]; a.ga += res.score[0];
    if (res.score[0] > res.score[1]) { h.w++; a.l++; h.pts += 3; }
    else if (res.score[0] < res.score[1]) { a.w++; h.l++; a.pts += 3; }
    else { h.d++; a.d++; h.pts++; a.pts++; }
    lg.results.push({ week: st.week, home: m.home, away: m.away, score: res.score });
  };

  E.trainPlayer = function (st, playerId, focus) {
    var p = E.findPlayer(st, playerId);
    if (!p) return null;
    var gain = 0.9 + st.stadium.gym * 0.35;
    if (p.age > 30) gain *= 0.5;
    if (p.overall >= p.potential) gain *= 0.25;
    var a = p.attrs;
    var map = { shooting: ['shooting'], passing: ['passing'], speed: ['speed'], dribbling: ['dribbling'], defending: ['defending'], physical: ['physical'] };
    var keys = map[focus] || D.ATTRS;
    keys.forEach(function (k) { a[k] = clamp(a[k] + gain * (0.8 + Math.random() * 0.7), 20, Math.min(99, p.potential + 4)); });
    p.overall = E.overall(p.pos, a);
    p.trained = (p.trained || 0) + 1;
    return p;
  };

  E.findPlayer = function (st, id) {
    for (var c in st.squads) {
      var s = st.squads[c];
      for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i];
    }
    return null;
  };
  E.clubOfPlayer = function (st, id) {
    for (var c in st.squads) if (st.squads[c].some(function (p) { return p.id === id; })) return c;
    return null;
  };

  E.injuryChance = function (st) { return clamp(0.055 - st.stadium.medical * 0.008, 0.012, 0.06); };

  E.healSquad = function (st, clubId) {
    (st.squads[clubId] || []).forEach(function (p) {
      if (p.injury > 0) p.injury = Math.max(0, p.injury - 1);
      if (p.ban > 0) p.ban = Math.max(0, p.ban - 1);
      p.fitness = clamp(p.fitness + 8, 0, 100);
    });
  };

  /* ---------- feed ---------- */
  E.seedFeed = function (st) {
    st.feed = [];
    var club = E.club(st.clubId);
    E.pushFeed(st, { type: 'news', author: club.name, handle: '@' + club.id, text: 'الموسم الجديد بيبدأ. كل حاجة ممكنة.', likes: rint(Math.random, 40, 400), comments: [] });
  };

  E.pushFeed = function (st, post) {
    post.id = 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    post.time = st.week;
    post.likes = post.likes || 0;
    post.comments = post.comments || [];
    st.feed.unshift(post);
    if (st.feed.length > 60) st.feed.length = 60;
  };

  E.pushNews = function (st, text, kind) {
    st.news.unshift({ text: text, kind: kind || 'general', week: st.week });
    if (st.news.length > 60) st.news.length = 60;
  };

  E.comment = function (r, kind, n) {
    var pool = D.COMMENTS[kind] || D.COMMENTS.general;
    var out = [];
    for (var i = 0; i < n; i++) out.push({ user: pick(r, D.FIRST) + ' ' + pick(r, D.LAST), text: pick(r, pool), likes: rint(r, 0, 220) });
    return out;
  };

  /* ---------- season end ---------- */
  E.endSeason = function (st) {
    var out = { awards: [] };
    var myLeague = E.leagueOfClub(st.clubId);
    var table = E.standings(st.leagues[myLeague].table);
    out.champion = E.club(table[0].id).name;
    out.myRank = E.rankOf(st.leagues[myLeague].table, st.clubId);
    var top = null;
    Object.keys(st.squads).forEach(function (c) {
      st.squads[c].forEach(function (p) { if (!top || p.seasonGoals > top.seasonGoals) top = p; });
    });
    out.topScorer = top ? { name: top.name, goals: top.seasonGoals } : null;
    // awards
    var allP = [];
    Object.keys(st.squads).forEach(function (c) { st.squads[c].forEach(function (p) { allP.push(p); }); });
    function contrib(p) { return (p.seasonGoals || 0) + (p.seasonAssists || 0); }
    var byContrib = allP.slice().sort(function (a, b) { return contrib(b) - contrib(a) || b.overall - a.overall; });
    var best = byContrib[0] || null;
    var young = allP.filter(function (p) { return p.age <= 21; }).sort(function (a, b) { return contrib(b) - contrib(a) || b.overall - a.overall; })[0] || null;
    var champClub = E.club(table[0].id);
    out.awards = [];
    if (best) out.awards.push({ key: 'ballon', name: 'الكرة الذهبية', winner: best.name, club: E.club(best.clubId).name, val: contrib(best) + ' مساهمة' });
    if (best) out.awards.push({ key: 'best', name: 'أحسن لاعب', winner: best.name, club: E.club(best.clubId).name, val: best.seasonGoals + ' هدف · ' + best.seasonAssists + ' صناعة' });
    if (young) out.awards.push({ key: 'young', name: 'أحسن لاعب شاب', winner: young.name, club: E.club(young.clubId).name, val: young.age + ' سنة · ' + contrib(young) + ' مساهمة' });
    if (best) out.awards.push({ key: 'contrib', name: 'أكتر مساهمات تهديفية', winner: best.name, club: E.club(best.clubId).name, val: contrib(best) + ' مساهمة' });
    out.awards.push({ key: 'coach', name: 'أحسن مدرب', winner: (st.mode === 'manager' && st.clubId === table[0].id) ? (st.user && st.user.name ? st.user.name : 'أنت') : 'الجهاز الفني', club: champClub.name, val: 'بطل ' + E.leagueInfo(myLeague).name });
    out.awards.forEach(function (a) { if (a.key === 'ballon' || a.key === 'best') st.user && (st.user.money = st.user.money); });
    st.awardShow = out.awards;

    // promotion / relegation in every country
    out.moves = [];
    D.COUNTRIES.forEach(function (co) {
      var top1 = E.standings(st.leagues[co.code + '1'].table);
      var top2 = E.standings(st.leagues[co.code + '2'].table);
      var relegated = top1.slice(-3).map(function (x) { return x.id; });
      var promoted = top2.slice(0, 3).map(function (x) { return x.id; });
      relegated.forEach(function (id) { E.club(id).tier = 2; });
      promoted.forEach(function (id) { E.club(id).tier = 1; });
      out.moves.push({ country: co.code, up: promoted, down: relegated });
    });

    // growth & ageing
    Object.keys(st.squads).forEach(function (c) {
      st.squads[c].forEach(function (p) {
        var growth = p.age < 21 ? rint(Math.random, 1, 5) : p.age < 25 ? rint(Math.random, 0, 3) : p.age < 30 ? rint(Math.random, -1, 1) : rint(Math.random, -3, 0);
        if (p.overall + growth > p.potential) growth = Math.max(0, p.potential - p.overall);
        D.ATTRS.forEach(function (k) { p.attrs[k] = clamp(p.attrs[k] + growth, 20, 99); });
        p.overall = E.overall(p.pos, p.attrs);
        p.age++;
        p.seasonGoals = 0; p.seasonAssists = 0;
        p.form = rint(Math.random, 45, 70);
        p.value = E.playerValue(p);
      });
    });
    if (st.mode === 'player' && st.user) {
      var u = st.user;
      u.age++;
      var g = u.age < 21 ? rint(Math.random, 2, 5) : u.age < 25 ? rint(Math.random, 1, 4) : u.age < 29 ? rint(Math.random, 0, 2) : rint(Math.random, -2, 0);
      if (u.overall + g > u.potential) g = Math.max(0, u.potential - u.overall);
      D.ATTRS.forEach(function (k) { u.attrs[k] = clamp(u.attrs[k] + g, 20, 99); });
      u.overall = E.overall(u.pos, u.attrs);
      u.seasonGoals = 0; u.seasonAssists = 0;
      u.value = E.playerValue(u);
    }
    return out;
  };

  E.newSeason = function (st) {
    var r = E.rng(st.seed + st.season * 77);
    st.season++;
    st.week = 0;
    D.LEAGUES.forEach(function (lg) {
      var teams = E.clubsIn(lg.id);
      st.leagues[lg.id] = {
        id: lg.id, name: lg.name, country: lg.country, tier: lg.tier,
        teams: teams.map(function (c) { return c.id; }),
        fixtures: E.roundRobin(teams, r), table: E.emptyTable(teams), results: []
      };
    });
    E.makeSeasonCups(st, r);
    st.seasonStats = { goals: 0, assists: 0, apps: 0, motm: 0, wins: 0, draws: 0, losses: 0 };
    st.finances.balance += Math.round(E.club(st.clubId).rep * 90000);
    st.lineupClub = st.clubId;
    st.lineup = E.autoLineup(st, st.clubId);
  };

  E.advanceWeek = function (st) { st.week++; E.healSquad(st, st.clubId); };

  E.fmtMoney = function (v) {
    if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1) + ' مليون';
    if (Math.abs(v) >= 1e3) return Math.round(v / 1e3) + ' ألف';
    return Math.round(v).toString();
  };

  E.save = function (st) {
    try { localStorage.setItem('korastory.save.v3', JSON.stringify(st)); return true; } catch (e) { return false; }
  };
  E.load = function () {
    try {
      var raw = localStorage.getItem('korastory.save.v3');
      if (!raw) return null;
      var st = JSON.parse(raw);
      if (!st || !st.clubId) return null;
      // migrate older saves instead of dropping them
      if (st.version !== 3) {
        st.settings = st.settings || {};
        st.opinion = st.opinion || null;
        st.formLog = st.formLog || [];
        st.ach = st.ach || {};
        st.news = st.news || [];
        st.feed = st.feed || [];
        st.seasonStats = st.seasonStats || { goals: 0, assists: 0, apps: 0, motm: 0, wins: 0, draws: 0, losses: 0 };
        st.finances = st.finances || { balance: 0, wageBill: 0, income: 0 };
        st.version = 3;
      }
      st.settings = st.settings || {};
      st.formLog = st.formLog || [];
      st.ach = st.ach || {};
      return st;
    } catch (e) { return null; }
  };
  E.wipe = function () {
    try { localStorage.removeItem('korastory.save.v3'); localStorage.removeItem('korastory.save.v2'); } catch (e) {}
  };

  root.Engine = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - match.js
   Minute by minute match engine: real stats, ratings, cards, injuries. */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine;
  var M = {};

  function weighted(r, list) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].w;
    var x = r() * total;
    for (i = 0; i < list.length; i++) { x -= list[i].w; if (x <= 0) return list[i].p; }
    return list[list.length - 1].p;
  }

  function rolePool(xi, kind) {
    var out = [];
    xi.forEach(function (p) {
      var g = D.POS_GROUP[p.pos];
      var w = 0;
      if (kind === 'shot') {
        if (p.pos === 'ST') w = 5; else if (g === 'ATT') w = 4;
        else if (p.pos === 'CAM') w = 2.6; else if (g === 'MID') w = 1.2; else if (g === 'DEF') w = 0.3;
        w *= 0.6 + p.attrs.shooting / 120;
      } else if (kind === 'assist') {
        if (p.pos === 'CAM') w = 5; else if (g === 'ATT') w = 4;
        else if (p.pos === 'LB' || p.pos === 'RB') w = 2.4; else if (g === 'MID') w = 2.8; else if (g === 'DEF') w = 0.8;
        w *= 0.6 + p.attrs.passing / 120;
      } else if (kind === 'foul') {
        if (g === 'DEF') w = 4; else if (p.pos === 'DM') w = 3.4; else if (g === 'MID') w = 2.2; else if (g === 'ATT') w = 1; else w = 0.2;
      }
      if (w > 0) out.push({ p: p, w: w });
    });
    if (!out.length) out.push({ p: xi[0], w: 1 });
    return out;
  }

  /* ---------------- resumable match ---------------- */
  M.begin = function (st, homeId, awayId, opts) {
    opts = opts || {};
    var r = E.rng((opts.seed || (Date.now() % 1e6)) + homeId.length * 31 + awayId.length * 17 + (st ? st.week * 7 : 0));
    var home = E.club(homeId), away = E.club(awayId);
    var m = {
      st: st, home: homeId, away: awayId, homeName: home.name, awayName: away.name,
      r: r, neutral: !!opts.neutral, score: [0, 0], events: [], ratings: {}, pstats: {},
      stats: {
        home: { shots: 0, on: 0, corners: 0, fouls: 0, offsides: 0, yellow: 0, red: 0, saves: 0, xg: 0, poss: 50 },
        away: { shots: 0, on: 0, corners: 0, fouls: 0, offsides: 0, yellow: 0, red: 0, saves: 0, xg: 0, poss: 50 }
      },
      minute: 0, totalMins: 90 + (r() < 0.5 ? 0 : 1 + Math.floor(r() * 4)),
      possAcc: 0, possCount: 0, subs: { home: 0, away: 0 }, done: false,
      tactics: { home: opts.mentalityH || ((st && st.tactics && st.tactics.mentality) || 'متوازن'), away: opts.mentalityA || 'متوازن' },
      bench: { home: opts.benchH || [], away: opts.benchA || [] }
    };
    m.hXI = E.lineupPlayers(st, homeId);
    m.aXI = E.lineupPlayers(st, awayId);
    if (opts.lineupH && opts.lineupH.length === 11) m.hXI = opts.lineupH.map(function (id) { return E.findPlayer(st, id); }).filter(Boolean);
    if (opts.lineupA && opts.lineupA.length === 11) m.aXI = opts.lineupA.map(function (id) { return E.findPlayer(st, id); }).filter(Boolean);
    function padXI(xi, side, clubId) {
      var out = (xi || []).filter(Boolean).slice();
      var gi = 0;
      while (out.length < 11) {
        gi++;
        out.push({
          id: 'fill_' + side + '_' + gi, name: 'لاعب ' + (out.length + 1), pos: out.length === 0 ? 'GK' : 'CM',
          attrs: { shooting: 58, passing: 58, speed: 58, defending: 56, physical: 58, dribbling: 58 },
          overall: 58, form: 60, morale: 60, fitness: 100, shirt: 0, age: 24, clubId: clubId,
          look: { skin: '#c98d5b', hair: '#14100c', build: 1, height: 1, hairStyle: 0 }
        });
      }
      return out;
    }
    m.hXI = padXI(m.hXI, 'h', homeId);
    m.aXI = padXI(m.aXI, 'a', awayId);
    m.stam = {};
    [m.hXI, m.aXI].forEach(function (xi) { xi.forEach(function (p) { if (p) m.stam[p.id] = p.fitness || 100; }); });
    m.weather = opts.weather || (r() < 0.62 ? 'صحو' : (r() < 0.55 ? 'مطر' : 'حر'));
    M.recalc(m);
    [m.hXI, m.aXI].forEach(function (xi, idx) {
      var side = idx === 0 ? 'home' : 'away';
      xi.forEach(function (p) {
        m.ratings[p.id] = 6.4 + (r() - 0.5) * 0.3;
        m.pstats[p.id] = { goals: 0, assists: 0, shots: 0, passes: 0, tackles: 0, saves: 0, bigSaves: 0, yellow: 0, red: 0, side: side, name: p.name, pos: p.pos, rating: 6.5, cleanSheet: 0 };
      });
    });
    return m;
  };

  M.recalc = function (m) {
    var st = m.st;
    var hS = E.teamStrength(st, m.home), aS = E.teamStrength(st, m.away);
    // strength from the actual XI on the pitch (accounts for substitutions)
    function xiStrength(xi) {
      var g = { GK: [], DEF: [], MID: [], ATT: [] };
      xi.forEach(function (p) {
        if (!p) return;
        var stam = m.stam && m.stam[p.id] != null ? m.stam[p.id] : 100;
        var stamF = 0.78 + 0.22 * (stam / 100);
        (g[D.POS_GROUP[p.pos]] || g.MID).push(p.overall * (0.9 + p.form / 500) * stamF);
      });
      function avg(a, fb) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : fb; }
      var gk = avg(g.GK, 60), def = avg(g.DEF, 58), mid = avg(g.MID, 58), att = avg(g.ATT, 58);
      return { gk: gk, attack: att * 0.55 + mid * 0.45, defence: def * 0.6 + gk * 0.2 + mid * 0.2, control: mid * 0.7 + def * 0.15 + att * 0.15 };
    }
    var hX = xiStrength(m.hXI), aX = xiStrength(m.aXI);
    var homeAdv = m.neutral ? 0 : 3.2;
    var mentMod = { 'دفاعي': { atk: -4, def: 5 }, 'متوازن': { atk: 0, def: 0 }, 'هجومي': { atk: 5, def: -4 } };
    var mh = mentMod[m.tactics.home] || mentMod['متوازن'], ma = mentMod[m.tactics.away] || mentMod['متوازن'];
    m.hAtk = hX.attack + homeAdv + mh.atk;
    m.hDef = hX.defence + homeAdv * 0.4 + mh.def;
    m.aAtk = aX.attack + ma.atk;
    m.aDef = aX.defence + ma.def;
    m.hMid = hX.control + homeAdv * 0.5;
    m.aMid = aX.control;
    m.hGK = hX.gk; m.aGK = aX.gk;
  };

  M.step = function (m) {
    if (m.done) return m;
    var r = m.r;
    m.minute++;
    var min = m.minute;
    var midDiff = (m.hMid - m.aMid) / 100;
    var isHome = r() < 0.5 + midDiff * 0.55;
    m.possAcc += isHome ? 1 : 0; m.possCount++;

    var atk = isHome ? m.hAtk : m.aAtk, def = isHome ? m.aDef : m.hDef;
    var xi = isHome ? m.hXI : m.aXI, oppXI = isHome ? m.aXI : m.hXI;
    var side = isHome ? 'home' : 'away';
    var stx = m.stats[side], ostx = m.stats[isHome ? 'away' : 'home'];
    var pShot = E.clamp(0.128 * Math.exp((atk - def) / 32), 0.05, 0.28);
    if (r() < pShot) {
      var shooter = weighted(r, rolePool(xi, 'shot')) || xi[0] || { id: 'p_fill', name: 'لاعب', attrs: { shooting: 58 } };
      var assister = weighted(r, rolePool(xi.filter(function (p) { return p && p.id !== shooter.id; }), 'assist'));
      stx.shots++; m.pstats[shooter.id].shots++;
      var stQ = m.stam && m.stam[shooter.id] != null ? (m.stam[shooter.id] - 100) / 100 * 0.12 : 0;
      var wxQ = m.weather === 'مطر' ? -0.045 : (m.weather === 'حر' ? -0.025 : 0);
      var quality = E.clamp(0.30 + (shooter.attrs.shooting - 60) / 260 + stQ + wxQ + (r() - 0.5) * 0.25, 0.06, 0.72);
      stx.xg += Math.round(quality * 100) / 100;
      var how = M.howOf(m, side, r);
      var spot = M.spot(r, quality, how);
      if (r() < quality + 0.12) {
        stx.on++;
        var gk = oppXI.filter(function (p) { return p && p.pos === 'GK'; })[0] || oppXI[0] || { id: 'gk_fill', overall: 60, name: 'حارس', pos: 'GK' };
        var goalP = E.clamp(0.34 - (gk.overall - 70) * 0.005 + (shooter.attrs.shooting - 70) * 0.003, 0.14, 0.62);
        if (r() < goalP) {
          m.score[isHome ? 0 : 1]++;
          m.pstats[shooter.id].goals++;
          if (assister && m.pstats[assister.id]) m.pstats[assister.id].assists++;
          m.ratings[shooter.id] += 1.05; if (assister && m.pstats[assister.id]) m.ratings[assister.id] += 0.5;
          M.ev(m, min, 'goal', side, { playerId: shooter.id, player: shooter.name, assistId: assister ? assister.id : null, assist: assister ? assister.name : '', score: m.score.slice(), how: how, spot: spot, goalSpot: spot });
        } else {
          ostx.saves++;
          if (m.pstats[gk.id]) {
            m.pstats[gk.id].saves++;
            m.ratings[gk.id] += 0.16;
            if (quality > 0.42) { m.pstats[gk.id].bigSaves++; m.ratings[gk.id] += 0.22; }
          }
          m.ratings[shooter.id] += 0.08;
          M.ev(m, min, 'save', side, { playerId: shooter.id, player: shooter.name, gk: gk.name, gkId: gk.id, how: how, spot: spot, dive: spot.x < 0 ? -1 : 1, big: quality > 0.42 });
        }
      } else {
        m.ratings[shooter.id] -= 0.06;
        var missSpot = { x: spot.x, y: spot.y };
        if (r() < 0.5) missSpot.x = missSpot.x < 0 ? -1.15 : 1.15; else missSpot.y = 1.18;
        M.ev(m, min, 'miss', side, { playerId: shooter.id, player: shooter.name, how: how, spot: missSpot });
      }
    }
    if (r() < 0.055) {
      stx.corners++;
      M.ev(m, min, 'corner', side, {});
      if (r() < 0.46) M.headerAttempt(m, side, xi, oppXI, stx, ostx, min);
    }
    if (r() < 0.115) {
      stx.fouls++;
      var fouler = weighted(r, rolePool(xi, 'foul'));
      if (r() < 0.135) { stx.yellow++; m.pstats[fouler.id].yellow++; m.ratings[fouler.id] -= 0.25; M.ev(m, min, 'yellow', side, { playerId: fouler.id, player: fouler.name }); }
      else if (r() < 0.012) { stx.red++; m.pstats[fouler.id].red++; m.ratings[fouler.id] -= 1.4; M.ev(m, min, 'red', side, { playerId: fouler.id, player: fouler.name }); }
    }
    if (r() < 0.115) {
      var tk = weighted(r, rolePool(xi, 'foul'));
      if (tk) { m.pstats[tk.id].tackles++; m.ratings[tk.id] += 0.06; M.ev(m, min, 'tackle', side, { playerId: tk.id, player: tk.name }); }
    }
    if (r() < 0.06) {
      var blk = weighted(r, rolePool(xi, 'foul'));
      if (blk) { m.ratings[blk.id] += 0.04; M.ev(m, min, 'block', side, { playerId: blk.id, player: blk.name }); }
    }
    if (r() < 0.045) {
      var mk = weighted(r, rolePool(xi, 'foul'));
      if (mk) { m.ratings[mk.id] -= 0.14; M.ev(m, min, 'mistake', side, { playerId: mk.id, player: mk.name }); }
    }
    if (r() < 0.022) {
      stx.offsides++;
      var off = weighted(r, rolePool(xi, 'shot'));
      M.ev(m, min, 'offside', side, { playerId: off.id, player: off.name });
    }
    if (m.stam) {
      [m.hXI, m.aXI].forEach(function (xi) {
        xi.forEach(function (p) {
          if (!p || m.stam[p.id] == null) return;
          var drain = (0.13 + (p.attrs.speed || 60) / 1100) * (m.weather === 'حر' ? 1.3 : (m.weather === 'مطر' ? 1.08 : 1));
          m.stam[p.id] = Math.max(45, m.stam[p.id] - drain);
        });
      });
      if (m.minute % 10 === 0) M.recalc(m);
    }
    if (m.minute >= m.totalMins) m.done = true;
    return m;
  };

  M.ev = function (m, min, type, side, data) {
    var e = { min: min, type: type, side: side };
    for (var k in data) e[k] = data[k];
    m.events.push(e);
    return e;
  };

  /* how a chance was taken, and where the ball was aimed inside the goal */
  M.howOf = function (m, side, r) {
    var last = m.events.length ? m.events[m.events.length - 1] : null;
    if (last && last.type === 'corner' && last.side === side && (m.minute - last.min) <= 1) return 'رأسية';
    var x = r();
    if (x < 0.14) return 'رأسية';
    if (x < 0.28) return 'تسديدة بعيدة';
    if (x < 0.38) return 'حرة';
    return 'تسديدة';
  };

  M.spot = function (r, quality, how) {
    var side = r() < 0.5 ? -1 : 1;
    var y;
    if (quality > 0.45) y = 0.5 + r() * 0.45;
    else if (r() < 0.5) y = 0.04 + r() * 0.22;
    else y = r() * 0.9;
    var x = side * (0.28 + r() * 0.62);
    if (how === 'رأسية') { y = Math.max(0.16, y * 0.78); x = x * 0.86; }
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  };

  M.headerAttempt = function (m, side, xi, oppXI, stx, ostx, min) {
    var r = m.r;
    var pool = xi.filter(function (p) { return p && (p.pos === 'CB' || p.pos === 'ST' || D.POS_GROUP[p.pos] === 'DEF' || D.POS_GROUP[p.pos] === 'ATT'); });
    if (!pool.length) pool = xi;
    var p = pool[Math.floor(r() * pool.length)];
    if (!p) return;
    stx.shots++;
    stx.xg += 0.18;
    if (m.pstats[p.id]) m.pstats[p.id].shots++;
    var spot = M.spot(r, 0.55, 'رأسية');
    if (r() > 0.56) {
      var off = { x: spot.x, y: spot.y };
      if (r() < 0.5) off.y = 1.2; else off.x = off.x < 0 ? -1.12 : 1.12;
      M.ev(m, min, 'header', side, { playerId: p.id, player: p.name, spot: off, result: 'off' });
      return;
    }
    stx.on++;
    var gk = oppXI.filter(function (x) { return x && x.pos === 'GK'; })[0] || oppXI[0] || { id: 'gk_fill', name: 'حارس', pos: 'GK' };
    if (r() < 0.3) {
      m.score[side === 'home' ? 0 : 1]++;
      if (m.pstats[p.id]) m.pstats[p.id].goals++;
      if (m.ratings[p.id] != null) m.ratings[p.id] += 1.05;
      M.ev(m, min, 'goal', side, { playerId: p.id, player: p.name, assist: '', how: 'رأسية', header: 1, spot: spot, goalSpot: spot, score: m.score.slice() });
    } else {
      ostx.saves++;
      if (m.pstats[gk.id]) { m.pstats[gk.id].saves++; m.ratings[gk.id] += 0.18; }
      M.ev(m, min, 'save', side, { playerId: p.id, player: p.name, gk: gk.name, gkId: gk.id, how: 'رأسية', spot: spot, dive: spot.x < 0 ? -1 : 1, big: true });
    }
  };

  M.substitute = function (m, side, outId, inId) {
    var xi = side === 'home' ? m.hXI : m.aXI;
    if (m.subs[side] >= 5) return { ok: false, msg: 'خلصت التبديلات الخمسة' };
    var idx = -1;
    for (var i = 0; i < xi.length; i++) if (xi[i] && xi[i].id === outId) idx = i;
    if (idx < 0) return { ok: false, msg: 'اللاعب مش في الملعب' };
    var bench = m.bench[side] || [];
    var inP = null;
    for (var j = 0; j < bench.length; j++) if (bench[j].id === inId) inP = bench[j];
    if (!inP) return { ok: false, msg: 'اللاعب مش على الدكة' };
    var outP = xi[idx];
    xi[idx] = inP;
    m.bench[side] = bench.filter(function (p) { return p.id !== inId; });
    m.bench[side].push(outP);
    m.subs[side]++;
    m.ratings[inP.id] = 6.4;
    m.pstats[inP.id] = { goals: 0, assists: 0, shots: 0, passes: 0, tackles: 0, saves: 0, bigSaves: 0, yellow: 0, red: 0, side: side, name: inP.name, pos: inP.pos, rating: 6.5, cleanSheet: 0, sub: 1 };
    if (m.stam) m.stam[inP.id] = inP.fitness || 100;
    M.ev(m, m.minute, 'sub', side, { playerId: inP.id, player: inP.name, outName: outP.name });
    M.recalc(m);
    return { ok: true, msg: outP.name + ' ← ' + inP.name };
  };

  M.setTactic = function (m, side, mentality) {
    if (side === 'home') m.tactics.home = mentality; else m.tactics.away = mentality;
    M.recalc(m);
  };

  M.finish = function (m) {
    var r = m.r, st = m.st;
    var injChance = st ? E.injuryChance(st) : 0.04;
    [m.hXI, m.aXI].forEach(function (xi, idx) {
      if (r() < injChance) {
        var p = xi[Math.floor(r() * xi.length)];
        var weeks = E.rint(r, 1, 6);
        if (st) { var real = E.findPlayer(st, p.id); if (real) real.injury = weeks; }
        M.ev(m, E.rint(r, Math.max(1, m.minute - 20), m.minute), 'injury', idx === 0 ? 'home' : 'away', { playerId: p.id, player: p.name, weeks: weeks });
      }
    });
    Object.keys(m.pstats).forEach(function (id) {
      if (m.pstats[id].pos !== 'GK') return;
      var conceded = m.pstats[id].side === 'home' ? m.score[1] : m.score[0];
      if (conceded === 0) { m.pstats[id].cleanSheet = 1; m.ratings[id] += 0.55; }
      m.ratings[id] += m.pstats[id].saves * 0.05;
    });
    var best = null;
    Object.keys(m.ratings).forEach(function (id) {
      var rating = E.clamp(m.ratings[id], 3.2, 10);
      if (m.score[0] > m.score[1] && m.pstats[id].side === 'home') rating += 0.25;
      if (m.score[1] > m.score[0] && m.pstats[id].side === 'away') rating += 0.25;
      if (m.score[0] < m.score[1] && m.pstats[id].side === 'home') rating -= 0.2;
      if (m.score[1] < m.score[0] && m.pstats[id].side === 'away') rating -= 0.2;
      rating = Math.round(E.clamp(rating, 3.2, 10) * 10) / 10;
      m.pstats[id].rating = rating;
      if (m.pstats[id].goals > 0) rating += m.pstats[id].goals * 0.15;
      if (!best || rating > best.rating) best = { id: id, rating: rating, name: m.pstats[id].name, goals: m.pstats[id].goals, side: m.pstats[id].side };
    });
    Object.keys(m.pstats).forEach(function (id) {
      var ps = m.pstats[id];
      if (ps.pos !== 'GK') return;
      var bonus = ps.saves * 0.04 + ps.bigSaves * 0.06 + ps.cleanSheet * 0.22;
      if (bonus > 0.12 && (!best || m.ratings[id] + bonus > best.rating + 0.55)) best = { id: id, rating: Math.min(10, m.ratings[id] + bonus), name: ps.name, goals: 0, side: ps.side, keeper: true };
    });
    var scorers = Object.keys(m.pstats).filter(function (id) { return m.pstats[id].goals > 0; });
    if (scorers.length) {
      var topScorer = scorers.sort(function (a, b) { return m.pstats[b].goals - m.pstats[a].goals; })[0];
      if (m.pstats[topScorer].goals >= 2) best = { id: topScorer, rating: m.pstats[topScorer].rating, name: m.pstats[topScorer].name, goals: m.pstats[topScorer].goals, side: m.pstats[topScorer].side };
    }
    m.stats.home.poss = Math.round(m.possAcc / Math.max(1, m.possCount) * 100);
    m.stats.away.poss = 100 - m.stats.home.poss;

    if (st) {
      Object.keys(m.pstats).forEach(function (id) {
        var p = E.findPlayer(st, id);
        if (!p) return;
        p.apps++; p.ratingSum += m.pstats[id].rating;
        p.goals += m.pstats[id].goals; p.seasonGoals += m.pstats[id].goals;
        p.assists += m.pstats[id].assists; p.seasonAssists += m.pstats[id].assists;
        if (m.pstats[id].yellow) { p.cards += m.pstats[id].yellow; if (p.cards >= 3) { p.ban = 1; p.cards = 0; } }
        if (m.pstats[id].red) p.ban = 2;
        p.form = E.clamp(p.form + (m.pstats[id].rating - 6.5) * 6 + (r() - 0.5) * 4, 10, 99);
        if (best && best.id === id) p.motm++;
        p.fitness = E.clamp(p.fitness - E.rint(r, 8, 18), 0, 100);
      });
    }

    return {
      home: m.home, away: m.away, homeName: m.homeName, awayName: m.awayName,
      score: m.score, stats: m.stats, events: m.events, ratings: m.pstats, motm: best,
      week: st ? st.week : 0, neutral: m.neutral, subs: m.subs
    };
  };

  M.simulate = function (st, homeId, awayId, opts) {
    var m = M.begin(st, homeId, awayId, opts);
    while (!m.done) M.step(m);
    return M.finish(m);
  };

  M.extend = function (m, mins) {
    m.totalMins = (m.totalMins || 90) + (mins || 30);
    m.done = false;
    m.extraTime = (m.extraTime || 0) + 1;
    return m;
  };


  /* ---------- referee & VAR ---------- */
  M.argue = function (m, side) {
    m.argue = m.argue || { home: 0, away: 0 };
    m.argue[side]++;
    var r = m.r;
    if (m.argue[side] >= 3) { m.sentOff = m.sentOff || {}; m.sentOff[side] = true; return { ok: false, msg: 'الحكم طرد المدرب! هتكمل الماتش من المدرجات' }; }
    if (r() < 0.22) return { ok: true, msg: 'الحكم اتأثر… بس محذّرك' };
    return { ok: true, msg: 'الحكم قالك اسكت وكمّل' };
  };
  M.varReview = function (m, side) {
    m.varUsed = m.varUsed || {};
    if (m.varUsed[side]) return { ok: false, msg: 'استخدمت الـVAR خلاص في الماتش ده' };
    m.varUsed[side] = true;
    var r = m.r;
    var lastOff = null;
    for (var i = m.events.length - 1; i >= 0; i--) {
      if (m.events[i].type === 'offside' || m.events[i].type === 'foul') { lastOff = m.events[i]; break; }
    }
    if (r() < 0.34) {
      m.score[side === 'home' ? 0 : 1]++;
      M.ev(m, m.minute, 'goal', side, { player: (lastOff && lastOff.player) || 'لاعبك', var: true });
      return { ok: true, msg: 'VAR راجع اللعبة… وحسبالك الهدف! 🎉' };
    }
    if (r() < 0.5) {
      m.stats[side === 'home' ? 'away' : 'home'].yellow++;
      return { ok: true, msg: 'VAR مالقيش حاجة… وبالعكس اتاخد كارت على لاعبك' };
    }
    return { ok: true, msg: 'VAR أكد قرار الحكم. مفيش تغيير' };
  };

  M.penalties = function (r, a, b) {
    var x = 0, y = 0;
    for (var i = 0; i < 5; i++) { if (r() < 0.72 + a / 500) x++; if (r() < 0.72 + b / 500) y++; }
    while (x === y) { if (r() < 0.72) x++; if (r() < 0.72) y++; }
    return [x, y];
  };

  /* text for the ticker */
  M.line = function (e, st) {
    var name = e.player || '';
    switch (e.type) {
      case 'goal': return 'جول' + (e.how === 'رأسية' ? ' بالراس' : '') + '! ' + name + (e.assist ? ' بصناعة ' + e.assist : '') + ' — ' + e.score[0] + '-' + e.score[1];
      case 'header': return 'رأسية من ' + name + (e.result === 'off' ? ' برة المرمى' : '');
      case 'save': return 'تصدي! ' + (e.gk || 'الحارس') + ' يمنع ' + name;
      case 'miss': return name + ' يسدد بعيد';
      case 'corner': return 'ركنية';
      case 'yellow': return 'كارت أصفر لـ' + name;
      case 'red': return 'كارت أحمر! ' + name + ' خارج الملعب';
      case 'offside': return 'أوفسايد على ' + name;
      case 'tackle': return 'تدخل قوي من ' + name;
      case 'block': return name + ' يصد الكورة بجسمه';
      case 'mistake': return 'غلطة من ' + name + '! الكورة اتسرقت';
      case 'injury': return 'إصابة: ' + name + ' مش قادر يكمل';
      default: return '';
    }
  };

  root.Match = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - season.js
   Week flow, leagues, cups, youth, social reactions, scouts, offers, transfers. */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine, M = root.Match;
  var S = {};

  S.CUP_WEEKS = { EGY: [5, 11, 17, 23], ENG: [6, 12, 18, 24], ESP: [6, 12, 18, 24], ITA: [6, 12, 18, 24], FRA: [6, 12, 18, 24] };
  S.EUR_WEEKS = [7, 13, 19, 25, 31];
  S.CWC_WEEKS = [9, 16, 23];
  S.YOUTH_WEEKS = true;

  S.leagueId = function (st) { return E.leagueOfClub(st.clubId); };

  S.leagueWeek = function (st) {
    var id = S.leagueId(st);
    var lg = st.leagues[id];
    return lg.fixtures[st.week % lg.fixtures.length] || [];
  };

  S.myLeagueFixture = function (st) {
    var round = S.leagueWeek(st);
    for (var i = 0; i < round.length; i++) if (round[i].home === st.clubId || round[i].away === st.clubId) return round[i];
    return null;
  };

  /* ---------------- quick results for leagues we do not track in detail ---------------- */
  S.quickResult = function (st, homeId, awayId, r) {
    var h = E.repStrength(homeId), a = E.repStrength(awayId);
    var ha = 3;
    var lamH = Math.max(0.25, 1.35 * Math.exp((h.attack + ha - a.defence) / 26));
    var lamA = Math.max(0.2, 1.1 * Math.exp((a.attack - h.defence - ha * 0.4) / 26));
    function pois(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
    return [Math.min(6, pois(lamH)), Math.min(6, pois(lamA))];
  };

  /* ---------------- cups ---------------- */
  S.cupOf = function (st, key) {
    if (key === 'europe') return st.europe;
    if (key === 'cwc') return st.cwc;
    return st.cups[key];
  };

  S.cupTies = function (st, compKey) {
    var comp = S.cupOf(st, compKey);
    if (!comp) return [];
    if (comp.currentRound === comp.round && comp.ties) return comp.ties;
    var r = E.rng(st.seed + comp.round * 991 + st.season * 31 + compKey.length);
    var alive = comp.alive.slice();
    for (var i = alive.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = alive[i]; alive[i] = alive[j]; alive[j] = x; }
    var ties = [];
    for (var k = 0; k + 1 < alive.length; k += 2) ties.push({ home: alive[k], away: alive[k + 1], played: false, score: null, pens: null });
    if (alive.length % 2 === 1) ties.push({ home: alive[alive.length - 1], away: null, bye: true, played: true, winner: alive[alive.length - 1] });
    comp.ties = ties;
    comp.currentRound = comp.round;
    return ties;
  };

  S.myCupTie = function (st, compKey) {
    var comp = S.cupOf(st, compKey);
    if (!comp || comp.winner) return null;
    if (comp.round >= comp.roundNames.length) return null;
    var ties = S.cupTies(st, compKey);
    for (var i = 0; i < ties.length; i++) if (ties[i].home === st.clubId || ties[i].away === st.clubId) return ties[i];
    return null;
  };

  S.resolveCupTie = function (st, compKey, tie, result, pensOverride) {
    tie.played = true;
    tie.score = result.score.slice();
    if (result.score[0] === result.score[1]) {
      var r = E.rng((st.seed + tie.home.length * 7 + st.week) >>> 0);
      var pens = pensOverride || M.penalties(r, 0, 0);
      tie.pens = pens;
      tie.winner = pens[0] > pens[1] ? tie.home : tie.away;
    } else tie.winner = result.score[0] > result.score[1] ? tie.home : tie.away;
    return tie.winner;
  };

  S.playCupRound = function (st, compKey) {
    var comp = S.cupOf(st, compKey);
    if (!comp || comp.winner) return;
    if (comp.lastPlayedWeek === st.week) return;
    comp.lastPlayedWeek = st.week;
    var ties = S.cupTies(st, compKey);
    var r = E.rng((st.seed + st.week * 13 + comp.round) >>> 0);
    var alive = [];
    ties.forEach(function (tie) {
      if (tie.bye) { alive.push(tie.home); return; }
      if (!tie.played) {
        var res = { score: S.quickResult(st, tie.home, tie.away, r) };
        if (st.clubId === tie.home || st.clubId === tie.away) {
          var xi = E.lineupPlayers(st, st.clubId);
          res = M.simulate(st, tie.home, tie.away, { neutral: true, seed: r() * 1e6 });
        }
        tie.played = true; tie.score = res.score.slice();
        if (res.score[0] === res.score[1]) {
          var pens = M.penalties(r, 0, 0);
          tie.pens = pens;
          tie.winner = pens[0] > pens[1] ? tie.home : tie.away;
        } else tie.winner = res.score[0] > res.score[1] ? tie.home : tie.away;
      }
      alive.push(tie.winner);
    });
    comp.rounds.push({ name: comp.roundNames[comp.round], ties: ties.slice() });
    comp.alive = alive;
    comp.round++;
    comp.ties = null;
    comp.currentRound = -1;
    if (alive.length === 1) {
      comp.winner = alive[0];
      comp.rounds.push({ name: 'البطل', ties: [], champion: alive[0] });
    }
  };

  /* ---------------- match result handling ---------------- */
  S.afterMatch = function (st, compKey, homeId, awayId, res) {
    var r = E.rng((st.seed + st.week * 37 + res.score[0] * 11 + res.score[1]) >>> 0);
    var myClub = st.clubId;
    var isHome = homeId === myClub;
    var myGoals = isHome ? res.score[0] : res.score[1];
    var oppGoals = isHome ? res.score[1] : res.score[0];
    var won = myGoals > oppGoals, drew = myGoals === oppGoals;

    st.seasonStats.apps++;
    if (won) st.seasonStats.wins++; else if (drew) st.seasonStats.draws++; else st.seasonStats.losses++;
    var myMotm = res.motm && res.motm.side === (isHome ? 'home' : 'away');
    if (myMotm) st.seasonStats.motm++;

    var u = st.user;
    if (u) {
      var mine = res.ratings[u.id];
      if (mine) {
        u.apps++; u.ratingSum += mine.rating;
        u.goals += mine.goals; u.seasonGoals += mine.goals;
        u.assists += mine.assists; u.seasonAssists += mine.assists;
        u.form = E.clamp(u.form + (mine.rating - 6.5) * 8, 10, 99);
        if (mine.goals) st.seasonStats.goals += mine.goals;
        if (mine.assists) st.seasonStats.assists += mine.assists;
        if (res.motm && res.motm.id === u.id) u.motm++;
        u.reputation = E.clamp(u.reputation + (mine.rating - 6.6) * 1.6 + mine.goals * 2.2 + mine.assists * 1.2, 1, 100);
        u.followers = Math.round(u.followers * (1 + (mine.rating - 6.5) * 0.012 + mine.goals * 0.03));
        u.value = E.playerValue(u);
        // match money: win bonus + goal bonus
        var bonus = (won ? 1 : drew ? 0.4 : 0) * u.wage * 0.15 + mine.goals * u.wage * 0.1 + (res.motm && res.motm.id === u.id ? u.wage * 0.2 : 0);
        u.money = (u.money || 0) + Math.round(bonus);
        st.lastPay = {
          bonus: Math.round(bonus), wage: Math.round(u.wage), money: Math.round(u.money),
          goals: mine.goals, rating: Math.round(mine.rating * 10) / 10,
          result: won ? 'فوز' : (drew ? 'تعادل' : 'خسارة')
        };
      }
      var scoutP = 0.06 + (mine && mine.rating > 7.2 ? 0.22 : 0) + (mine && mine.goals >= 2 ? 0.18 : 0) + u.reputation / 400;
      if (r() < scoutP) {
        var suitors = D.CLUBS.filter(function (c) { return c.rep > E.club(myClub).rep + 6 && c.id !== myClub; });
        if (suitors.length) {
          var sc = suitors[Math.floor(r() * suitors.length)];
          st.scouts.unshift({ clubId: sc.id, week: st.week, text: 'كشاف من ' + sc.name + ' كان في المدرجات بيتفرج عليك', seen: false });
          E.pushNews(st, 'كشاف من ' + sc.name + ' يراقب ' + u.name, 'scout');
        }
      }
      var repCap = 58 + u.reputation * 0.5 + u.overall * 0.15;
      if (u.reputation > 25 && r() < 0.10 + u.reputation / 600) {
        var buyer = D.CLUBS.filter(function (c) { return c.rep > E.club(myClub).rep + 4 && c.id !== myClub && c.rep <= repCap; });
        if (buyer.length) {
          var b = buyer[Math.floor(r() * buyer.length)];
          st.offers.unshift({
            id: 'o' + Date.now().toString(36) + Math.floor(r() * 999),
            clubId: b.id, fee: Math.round(u.value * (1.1 + r() * 0.8) * (1 + u.reputation / 220)),
            wage: Math.round(u.wage * (1.4 + r() * 1.2)), week: st.week
          });
          E.pushNews(st, b.name + ' يقدم عرض رسمي لضم ' + u.name, 'transfer');
        }
      }
    }

    S.rivalWeek(st, r);
    S.boardReview(st);
    var __r = st.user && res.ratings[st.user.id] ? res.ratings[st.user.id] : null;
    S.trustUpdate(st, { rating: __r ? __r.rating : 0, goals: __r ? __r.goals : 0, won: won });
    S.socialAfter(st, res, { won: won, drew: drew, myGoals: myGoals, oppGoals: oppGoals, isHome: isHome, myMotm: myMotm, compKey: compKey }, r);
    if (st.user) {
      var uu = st.user;
      uu.opinion = uu.opinion || { love: 50, hate: 50 };
      var r0 = res.ratings[uu.id] ? res.ratings[uu.id].rating : 6.5;
      var swing = (r0 - 6.5) * 4 + (won ? 2 : (drew ? 0 : -2));
      uu.opinion.love = Math.round(E.clamp(uu.opinion.love + swing, 5, 95));
      uu.opinion.hate = 100 - uu.opinion.love;
    }
    st.formLog = st.formLog || [];
    st.formLog.push(won ? 'W' : (drew ? 'D' : 'L'));
    if (st.formLog.length > 5) st.formLog.shift();
    S.checkAchievements(st, { goals: st.user && res.ratings[st.user.id] ? res.ratings[st.user.id].goals : 0, motm: myMotm, won: won });

    var oppName = E.club(isHome ? awayId : homeId).name;
    if (won) E.pushNews(st, E.club(myClub).name + ' يفوز على ' + oppName + ' ' + myGoals + '-' + oppGoals, 'result');
    else if (drew) E.pushNews(st, 'تعادل ' + myGoals + '-' + oppGoals + ' مع ' + oppName, 'result');
    else E.pushNews(st, E.club(myClub).name + ' يخسر من ' + oppName + ' ' + oppGoals + '-' + myGoals, 'result');

    st.lastResult = { compKey: compKey, home: homeId, away: awayId, res: res };
    return res;
  };

  S.socialAfter = function (st, res, ctx, r) {
    var u = st.user;
    var club = E.club(st.clubId);
    var mine = u ? res.ratings[u.id] : null;
    var n = 3 + Math.floor(r() * 4);

    if (mine && mine.goals >= 3) {
      E.pushFeed(st, { type: 'post', author: 'أنا في المدرجات', handle: '@curva', text: 'هاتريك! ' + u.name + ' عمل حاجة مش طبيعية النهاردة 🤯', likes: 1200 + Math.floor(r() * 4000), comments: E.comment(r, 'hat_trick', 8) });
      E.pushFeed(st, { type: 'news', author: 'كورة اليوم', handle: '@koraToday', text: 'رسمياً: ' + u.name + ' أول لاعب في ' + club.name + ' يسجل هاتريك الموسم ده', likes: 800 + Math.floor(r() * 2000), comments: E.comment(r, 'hat_trick', 4) });
      u.followers = Math.round(u.followers * 1.08);
    } else if (mine && mine.goals >= 1) {
      E.pushFeed(st, { type: 'post', author: 'أنا في المدرجات', handle: '@curva', text: 'هدف ' + u.name + ' النهاردة! 🔥', likes: 400 + Math.floor(r() * 1500), comments: E.comment(r, 'goal', 5) });
    } else if (ctx.won) {
      E.pushFeed(st, { type: 'post', author: club.name, handle: '@' + club.id, text: 'تلات نقاط. شغل تمام.', likes: 300 + Math.floor(r() * 900), comments: E.comment(r, 'win', n) });
    } else if (!ctx.won && !ctx.drew) {
      E.pushFeed(st, { type: 'post', author: 'أنا في المدرجات', handle: '@curva', text: 'مش عارف أقول إيه. أداء بيضايق.', likes: 200 + Math.floor(r() * 600), comments: E.comment(r, 'loss', n) });
    } else {
      E.pushFeed(st, { type: 'post', author: club.name, handle: '@' + club.id, text: 'تعادل ' + ctx.myGoals + '-' + ctx.oppGoals + '. مكملين.', likes: 150 + Math.floor(r() * 500), comments: E.comment(r, 'draw', n) });
    }
    if (mine && mine.red) E.pushFeed(st, { type: 'post', author: 'تحليل كورة', handle: '@analysis', text: 'الكارت الأحمر غيّر الماتش بالكامل', likes: 300, comments: E.comment(r, 'red', 4) });
    if (ctx.myMotm && u) E.pushFeed(st, { type: 'post', author: 'رجل الماتش', handle: '@motm', text: u.name + ' رجل الماتش بجدارة', likes: 600 + Math.floor(r() * 1200), comments: E.comment(r, 'motm', 5) });
  };

  /* ---------------- week ---------------- */
  S.endWeek = function (st) {
    var myLeague = S.leagueId(st);
    var r = E.rng((st.seed + st.week * 71) >>> 0);
    D.LEAGUES.forEach(function (lg) {
      var round = E.weekFixtures(st, lg.id, st.week);
      round.forEach(function (m) {
        if (lg.id === myLeague && (st.clubId === m.home || st.clubId === m.away)) return;
        if (lg.id === myLeague) {
          var res = M.simulate(st, m.home, m.away, { seed: r() * 1e6 });
          E.applyResult(st, lg.id, m, res);
        } else {
          E.applyResult(st, lg.id, m, { score: S.quickResult(st, m.home, m.away, r) });
        }
      });
    });

    D.COUNTRIES.forEach(function (co) {
      if ((S.CUP_WEEKS[co.code] || []).indexOf(st.week) >= 0) S.playCupRound(st, co.code);
    });
    if (S.EUR_WEEKS.indexOf(st.week) >= 0) S.playCupRound(st, 'europe');
    if (S.CWC_WEEKS.indexOf(st.week) >= 0) S.playCupRound(st, 'cwc');

    st.trainingUsed = 0;
    E.healSquad(st, st.clubId);
    if (root.NT && st.mode === 'player') { var ntm = root.NT.window(st); if (ntm) st.lastNT = ntm; }
    st.week++;

    (st.squads[st.clubId] || []).forEach(function (p) { p.form = E.clamp(p.form + (Math.random() - 0.5) * 6, 10, 99); });
    if (st.user) st.user.money = (st.user.money || 0) + Math.round(st.user.wage / 4);
    if (st.mode === 'manager') S.weeklyFinances(st);

    if (st.week >= st.leagues[myLeague].fixtures.length) return 'season_end';
    return 'ok';
  };

  /* ---------------- transfers ---------------- */
  S.marketList = function (st, limit) {
    var out = [];
    Object.keys(st.squads).forEach(function (cid) {
      if (cid === st.clubId) return;
      st.squads[cid].forEach(function (p) { out.push(p); });
    });
    if (out.length < 30) {
      D.CLUBS.slice(0, 40).forEach(function (c) {
        if (c.id === st.clubId) return;
        E.ensureSquad(st, c.id).forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); });
      });
    }
    out.sort(function (a, b) { return b.overall - a.overall; });
    return out.slice(0, limit || 40);
  };

  S.buyPlayer = function (st, playerId) {
    var p = E.findPlayer(st, playerId);
    if (!p) return { ok: false, msg: 'اللاعب مش موجود' };
    var from = E.clubOfPlayer(st, playerId);
    var price = Math.round(p.value * 1.25);
    if (st.finances.balance < price) return { ok: false, msg: 'الميزانية مش كافية' };
    st.finances.balance -= price;
    st.squads[from] = st.squads[from].filter(function (x) { return x.id !== playerId; });
    p.clubId = st.clubId;
    E.ensureSquad(st, st.clubId).push(p);
    st.transfers.unshift({ week: st.week, type: 'in', player: p.name, from: from, to: st.clubId, fee: price });
    E.pushNews(st, E.club(st.clubId).name + ' يتعاقد مع ' + p.name + ' مقابل ' + E.fmtMoney(price), 'transfer');
    return { ok: true, msg: 'تم التعاقد مع ' + p.name };
  };

  S.sellPlayer = function (st, playerId) {
    var p = E.findPlayer(st, playerId);
    if (!p || p.clubId !== st.clubId) return { ok: false, msg: 'اللاعب مش في فريقك' };
    var r = E.rng((st.seed + st.week * 3 + playerId.length) >>> 0);
    var buyers = D.CLUBS.filter(function (c) { return c.id !== st.clubId && c.rep >= E.club(st.clubId).rep - 15; });
    var b = buyers[Math.floor(r() * buyers.length)];
    var fee = Math.round(p.value * (0.85 + r() * 0.4));
    st.squads[st.clubId] = st.squads[st.clubId].filter(function (x) { return x.id !== playerId; });
    p.clubId = b.id;
    E.ensureSquad(st, b.id).push(p);
    st.finances.balance += fee;
    st.transfers.unshift({ week: st.week, type: 'out', player: p.name, from: st.clubId, to: b.id, fee: fee });
    E.pushNews(st, b.name + ' يضم ' + p.name + ' من ' + E.club(st.clubId).name, 'transfer');
    return { ok: true, msg: 'اتبيع لـ' + b.name + ' بـ' + E.fmtMoney(fee) };
  };

  S.acceptOffer = function (st, offerId) {
    var o = st.offers.filter(function (x) { return x.id === offerId; })[0];
    if (!o || !st.user) return { ok: false, msg: 'العرض مش موجود' };
    var u = st.user;
    var oldClub = u.clubId;
    st.squads[oldClub] = st.squads[oldClub].filter(function (x) { return x.id !== u.id; });
    u.clubId = o.clubId;
    u.wage = o.wage;
    u.contract = 4;
    u.reputation = E.clamp(u.reputation + 8, 1, 100);
    E.ensureSquad(st, o.clubId).push(u);
    st.squads[o.clubId].sort(function (a, b) { return b.overall - a.overall; });
    st.clubId = o.clubId;
    st.country = E.club(o.clubId).country;
    st.lineupClub = o.clubId;
    st.lineup = E.autoLineup(st, o.clubId);
    st.offers = [];
    st.transfers.unshift({ week: st.week, type: 'move', player: u.name, from: oldClub, to: o.clubId, fee: o.fee });
    E.pushNews(st, 'رسمياً: ' + u.name + ' ينتقل إلى ' + E.club(o.clubId).name, 'transfer');
    E.pushFeed(st, { type: 'news', author: 'سوق الانتقالات', handle: '@transfers', text: u.name + ' في ' + E.club(o.clubId).name + ' رسمياً. صفقة كبيرة.', likes: 3000, comments: E.comment(E.rng(st.seed + st.week), 'transfer', 6) });
    return { ok: true, msg: 'انتقلت إلى ' + E.club(o.clubId).name };
  };

  /* ---------------- transfer requests + agent ---------------- */
  S.requestTransfer = function (st) {
    var u = st.user;
    if (!u) return { ok: false, msg: 'مش في مسيرة لاعب' };
    var club = E.club(u.clubId);
    var r = E.rng((st.seed + st.week * 17 + 3) >>> 0);
    var loyalty = (u.contract || 0) * 0.12;
    var power = (u.reputation / 100) * 0.7 + (u.overall - club.rep + 60) / 100 * 0.4;
    var acceptP = E.clamp(0.15 + power - loyalty, 0.05, 0.85);
    if (r() < acceptP) {
      u.transferListed = true;
      var suitors = D.CLUBS.filter(function (c) { return c.id !== u.clubId && c.rep >= club.rep - 4; })
        .sort(function (a, b) { return b.rep - a.rep; }).slice(0, 12);
      var n = 0;
      suitors.forEach(function (c) {
        if (n >= 3) return;
        if (r() < 0.45) {
          st.offers.push({ id: 'o' + Date.now().toString(36) + n, clubId: c.id, fee: Math.round(u.value * (1.0 + r() * 0.7)), wage: Math.round(u.wage * (1.3 + r() * 1.1)), week: st.week });
          n++;
        }
      });
      E.pushNews(st, u.name + ' يطلب الرحيل و' + club.name + ' يوافق على وضعه في قائمة الانتقالات', 'transfer');
      return { ok: true, msg: 'النادي وافق. فيه ' + st.offers.length + ' عرض على الطاولة' };
    }
    E.pushNews(st, club.name + ' يرفض طلب رحيل ' + u.name, 'transfer');
    return { ok: false, msg: 'النادي رفض. قالك عقدك معانا لسه.' };
  };

  S.agentForceMove = function (st) {
    var u = st.user;
    if (!u) return { ok: false, msg: 'مش في مسيرة لاعب' };
    var fee = Math.round((u.wage || 10000) * 6);
    if ((u.money || 0) < fee) return { ok: false, msg: 'الوكيل عايز ' + E.fmtMoney(fee) + ' ومش معاك' };
    u.money -= fee;
    var r = E.rng((st.seed + st.week * 29 + 11) >>> 0);
    var targets = D.CLUBS.filter(function (c) { return c.rep > E.club(u.clubId).rep + 3; }).sort(function (a, b) { return b.rep - a.rep; });
    if (!targets.length) return { ok: false, msg: 'مفيش نادي أكبر عايزك دلوقتي' };
    var t = targets[Math.floor(r() * Math.min(6, targets.length))];
    st.offers.unshift({ id: 'o' + Date.now().toString(36) + 'a', clubId: t.id, fee: Math.round(u.value * 1.4), wage: Math.round(u.wage * 1.6), week: st.week, forced: true });
    u.followers = Math.round(u.followers * 0.94);
    E.pushNews(st, 'وكيل ' + u.name + ' يحرك الأمور: ' + t.name + ' يدخل الخط', 'transfer');
    return { ok: true, msg: 'الوكيل جاب عرض من ' + t.name };
  };

  /* ---------------- dressing room ---------------- */
  S.bustUp = function (st) {
    if (st.mode !== 'manager') return null;
    var squad = st.squads[st.clubId] || [];
    if (!squad.length) return null;
    var r = E.rng((st.seed + st.week * 53 + 7) >>> 0);
    var badRun = (st.seasonStats.losses || 0) > (st.seasonStats.wins || 0);
    if (r() > (badRun ? 0.34 : 0.12)) return null;
    var unhappy = squad.filter(function (p) { return !p.youth && p.morale < 62; });
    var p = unhappy.length ? unhappy[Math.floor(r() * unhappy.length)] : squad[Math.floor(r() * squad.length)];
    var lines = [
      'أنا مش بقالي دور في الفريق. عايز أعرف أنا هنا ليه.',
      'النتايج مش ماشية، ولازم حد يقول الحقيقة في وش بعض.',
      'كل أسبوع على الدكة. أنا محتاج ألعب أو أمشي.',
      'الخطة مش مناسبة للاعيبة اللي عندنا، وده رأيي.'
    ];
    return { playerId: p.id, player: p.name, line: lines[Math.floor(r() * lines.length)] };
  };

  S.resolveBustUp = function (st, playerId, choice) {
    var p = E.findPlayer(st, playerId);
    if (!p) return { msg: 'اللاعب مش موجود' };
    var r = E.rng((st.seed + st.week * 61 + choice.length) >>> 0);
    if (choice === 'support') {
      p.morale = E.clamp(p.morale + 12, 0, 100);
      (st.squads[st.clubId] || []).forEach(function (x) { x.morale = E.clamp(x.morale + 2, 0, 100); });
      return { msg: 'اتكلمت معاه بهدوء. الفريق حاسس بالدعم.', morale: p.morale };
    }
    if (choice === 'discipline') {
      p.morale = E.clamp(p.morale - 10, 0, 100);
      p.form = E.clamp(p.form + 4, 0, 99);
      (st.squads[st.clubId] || []).forEach(function (x) { x.morale = E.clamp(x.morale - 1, 0, 100); });
      return { msg: 'عاقبته قدام الفريق. الانضباط عالي بس الجو مش هادي.', morale: p.morale };
    }
    if (r() < 0.55) {
      p.morale = E.clamp(p.morale + 6, 0, 100);
      return { msg: 'وعدته بدور أكبر في الماتش الجاي. اقتنع.', morale: p.morale };
    }
    p.morale = E.clamp(p.morale - 6, 0, 100);
    return { msg: 'مقتنعش، والموضوع ساب أثر.', morale: p.morale };
  };

  /* ---------------- finances ---------------- */
  S.weeklyFinances = function (st) {
    if (st.mode !== 'manager') return null;
    var club = E.club(st.clubId);
    var gate = Math.round(club.cap * 0.7 * (18 + st.stadium.pitch * 6));
    var shop = st.stadium.shop * 45000;
    var wageBill = (st.squads[st.clubId] || []).reduce(function (s, p) { return s + (p.wage || 0); }, 0);
    var net = gate + shop - wageBill;
    st.finances.balance += net;
    st.finances.lastWeek = { gate: gate, shop: shop, wages: wageBill, net: net };
    return st.finances.lastWeek;
  };

  /* ---------------- stadium ---------------- */
  S.upgradeCost = function (st, key) { return Math.round(400000 * Math.pow(1.8, (st.stadium[key] || 1) - 1)); };

  S.upgradeStadium = function (st, key) {
    var cost = S.upgradeCost(st, key);
    if (st.finances.balance < cost) return { ok: false, msg: 'الميزانية مش كافية' };
    st.finances.balance -= cost;
    st.stadium[key] = (st.stadium[key] || 1) + 1;
    return { ok: true, msg: 'تم التطوير' };
  };

  S.ASSETS = [
    { id: 'flat', name: 'شقة في مدينة نصر', price: 900000, rep: 1, text: 'شقة صغيرة قريبة من النادي' },
    { id: 'house', name: 'فيلا في الشيخ زايد', price: 6500000, rep: 3, text: 'فيلا بحمام سباحة وجراج' },
    { id: 'car', name: 'عربية رياضية', price: 3200000, rep: 2, text: 'عربية بتلف الراس' },
    { id: 'suv', name: 'عربية عائلية', price: 1500000, rep: 1, text: 'عربية عملية للعيلة' },
    { id: 'watch', name: 'ساعة فاخرة', price: 700000, rep: 2, text: 'ساعة بتلمع في الصور' },
    { id: 'jet', name: 'رحلة بطيارة خاصة', price: 2500000, rep: 3, text: 'تأجرها للمصيف مع الصحاب' },
    { id: 'invest', name: 'استثمار في مطعم', price: 4000000, rep: 2, text: 'مطعم باسمك بيدخل دخل شهري' }
  ];

  S.buyAsset = function (st, id) {
    var u = st.user;
    if (!u) return { ok: false, msg: 'مش في مسيرة لاعب' };
    var a = S.ASSETS.filter(function (x) { return x.id === id; })[0];
    if (!a) return { ok: false, msg: 'مش موجود' };
    if ((u.money || 0) < a.price) return { ok: false, msg: 'فلوسك مش كفاية' };
    u.money -= a.price;
    u.assets = u.assets || [];
    u.assets.push(a.id);
    u.reputation = E.clamp(u.reputation + a.rep, 1, 100);
    u.followers = Math.round(u.followers * (1 + a.rep * 0.03));
    E.pushNews(st, u.name + ' اشترى ' + a.name, 'life');
    E.pushFeed(st, { type: 'post', author: 'لايف ستايل كورة', handle: '@life', text: u.name + ' ظهر بـ' + a.name + ' — ' + a.text, likes: 200 + a.rep * 300, comments: E.comment(E.rng(st.seed + st.week), 'general', 4) });
    return { ok: true, msg: 'مبروك! ' + a.name };
  };

  S.stadiumLabel = {
    pitch: { name: 'الملعب', effect: 'جمهور أكبر ودخل أعلى' },
    medical: { name: 'المركز الطبي', effect: 'إصابات أقل وشفاء أسرع' },
    gym: { name: 'الجيم', effect: 'تطور أسرع في التدريب' },
    academy: { name: 'الأكاديمية', effect: 'مواهب صغيرة أفضل' },
    shop: { name: 'متجر النادي', effect: 'دخل إضافي كل أسبوع' }
  };

  /* ---------------- youth career ---------------- */
  S.youthMatch = function (st) {
    var u = st.user;
    if (!u || !u.youth) return null;
    var r = E.rng((st.seed + st.week * 131 + 7) >>> 0);
    var opps = D.CLUBS.filter(function (c) { return c.country === E.club(u.clubId).country; });
    var opp = opps[Math.floor(r() * opps.length)];
    var level = 42 + st.stadium.academy * 3;
    var perf = (u.overall - level) / 10;
    var goals = r() < 0.32 + perf * 0.25 ? 1 + (r() < 0.25 ? 1 : 0) : 0;
    var rating = E.clamp(6.2 + perf * 0.6 + goals * 0.5 + (r() - 0.5) * 0.6, 4.5, 9.6);
    u.youthApps = (u.youthApps || 0) + 1;
    u.youthGoals = (u.youthGoals || 0) + goals;
    u.youthRating = Math.round(((u.youthRating || 6.5) * (u.youthApps - 1) + rating) / u.youthApps * 10) / 10;
    var growth = rating > 7 ? 1.4 : rating > 6.5 ? 0.9 : 0.4;
    D.ATTRS.forEach(function (k) { u.attrs[k] = E.clamp(u.attrs[k] + growth * (0.6 + r()), 20, Math.min(99, u.potential)); });
    u.overall = E.overall(u.pos, u.attrs);
    var match = { opp: opp.name, goals: goals, rating: Math.round(rating * 10) / 10, week: st.week };
    st.youthLog = st.youthLog || [];
    st.youthLog.unshift(match);
    if (st.youthLog.length > 20) st.youthLog.length = 20;
    // promotion to the first team
    var senior = E.ensureSquad(st, u.clubId).filter(function (p) { return !p.youth; }).sort(function (a, b) { return a.overall - b.overall; });
    var weakest = senior[0] ? senior[0].overall : 55;
    var ready = u.youthApps >= 5 && ((u.overall >= weakest - 4 && u.youthRating >= 6.6) || u.youthRating >= 7.4 || u.overall >= weakest + 2);
    if (ready) {
      u.youth = false;
      E.pushNews(st, 'الأكاديمية: ' + u.name + ' يوقّع أول عقد احترافي مع ' + E.club(u.clubId).name, 'youth');
      E.pushFeed(st, { type: 'news', author: E.club(u.clubId).name, handle: '@' + u.clubId, text: 'من الأكاديمية للفريق الأول: ' + u.name + ' ✍️', likes: 500, comments: E.comment(r, 'general', 5) });
      return { match: match, promoted: true };
    }
    return { match: match, promoted: false };
  };


  /* ---------- trust (coach / board) ---------- */
  S.trustUpdate = function (st, ctx) {
    st.trust = st.trust || { coach: 60, board: 60, trend: 0, reason: '' };
    var delta = 0, reason = '';
    if (st.mode === 'player') {
      var u = st.user;
      if (u && u.injury > 0) { delta = -2; reason = 'مصاب ومش متاح للمدرب'; }
      else if (u && u.onBench) { delta = -1; reason = 'قاعد على الدكة'; }
      else if (ctx && ctx.rating) {
        if (ctx.rating >= 7.5) { delta = 4; reason = 'ماتش كبير بتقييم ' + ctx.rating.toFixed(1); }
        else if (ctx.rating >= 6.5) { delta = 1; reason = 'أداء ثابت (' + ctx.rating.toFixed(1) + ')'; }
        else { delta = -4; reason = 'أداء ضعيف (' + ctx.rating.toFixed(1) + ')'; }
        if (ctx.goals >= 2) { delta += 3; reason = 'أهداف (' + ctx.goals + ') رفعت ثقة المدرب'; }
        if (ctx.won) delta += 1;
      }
      st.trust.coach = E.clamp(st.trust.coach + delta, 0, 100);
    } else {
      var b = st.board || S.boardReview(st);
      var prev = st.trust.board;
      st.trust.board = b ? Math.round(b.mood) : prev;
      delta = st.trust.board - prev;
      reason = b && b.ok ? 'مركزك ' + b.rank + ' وده في حدود المطلوب (' + b.target + ')' : (b ? 'مركزك ' + b.rank + ' برّه المطلوب (' + b.target + ')' : '');
    }
    st.trust.trend = delta;
    st.trust.reason = reason;
    st.trustLog = st.trustLog || [];
    st.trustLog.unshift({ week: st.week, delta: delta, reason: reason, coach: st.trust.coach, board: st.trust.board });
    if (st.trustLog.length > 12) st.trustLog.length = 12;
    return st.trust;
  };

  /* ---------- achievements ---------- */
  S.ACH = [
    { id: 'goal1', name: 'أول هدف', desc: 'سجل أول هدف رسمي', money: 20000 },
    { id: 'hat', name: 'هاتريك', desc: '3 أهداف في ماتش واحد', money: 60000 },
    { id: 'motm5', name: 'نجم الماتش', desc: '5 مرات رجل الماتش', money: 40000 },
    { id: 'streak3', name: '3 انتصارات ورا بعض', desc: 'اكسب 3 ماتشات متتالية', money: 25000 },
    { id: 'apps50', name: '50 ماتش', desc: 'العب 50 ماتش', money: 70000 },
    { id: 'cap1', name: 'أول كاب', desc: 'أول استدعاء للمنتخب', money: 50000 },
    { id: 'rich', name: 'مليونير', desc: 'رصيدك يوصل مليون', money: 100000 },
    { id: 'goals20', name: '20 هدف', desc: 'سجل 20 هدف في مسيرتك', money: 80000 }
  ];
  S.checkAchievements = function (st, ctx) {
    st.ach = st.ach || {};
    var u = st.user;
    var got = [];
    if (!u) return got;
    function give(id) {
      if (st.ach[id]) return;
      st.ach[id] = st.week;
      var a = null;
      S.ACH.forEach(function (x) { if (x.id === id) a = x; });
      if (!a) return;
      u.money = (u.money || 0) + a.money;
      got.push(a);
      E.pushNews(st, 'إنجاز جديد: ' + a.name + ' (+' + E.fmtMoney(a.money) + ')', 'ach');
    }
    ctx = ctx || {};
    if ((u.goals || 0) >= 1) give('goal1');
    if ((u.goals || 0) >= 20) give('goals20');
    if ((ctx.goals || 0) >= 3) give('hat');
    if ((u.motm || 0) >= 5) give('motm5');
    if ((u.apps || 0) >= 50) give('apps50');
    if ((u.caps || 0) >= 1) give('cap1');
    if ((u.money || 0) >= 1000000) give('rich');
    var f = st.formLog || [];
    if (f.length >= 3 && f[f.length - 1] === 'W' && f[f.length - 2] === 'W' && f[f.length - 3] === 'W') give('streak3');
    return got;
  };


  /* ---------- transfer windows ---------- */
  S.WINDOWS = [{ from: 1, to: 4, name: 'سوق الصيف' }, { from: 18, to: 21, name: 'سوق الشتا' }];
  S.windowInfo = function (st) {
    var w = st.week || 1;
    for (var i = 0; i < S.WINDOWS.length; i++) {
      var x = S.WINDOWS[i];
      if (w >= x.from && w <= x.to) return { open: true, name: x.name, left: x.to - w + 1 };
    }
    var next = null;
    for (var j = 0; j < S.WINDOWS.length; j++) { if (S.WINDOWS[j].from > w) { next = S.WINDOWS[j]; break; } }
    if (!next) next = S.WINDOWS[0];
    return { open: false, name: next.name, in: Math.max(1, next.from - w) };
  };
  S.windowOpen = function (st) { return S.windowInfo(st).open; };


  /* ---------- rival ---------- */
  S.rivalOf = function (st) {
    var u = st.user;
    if (!u) return null;
    if (st.rival) return st.rival;
    var r = E.rng((st.seed + 991) >>> 0);
    var mates = E.ensureSquad(st, st.clubId).filter(function (p) { return p.id !== u.id && !p.youth; });
    var pool = mates.length ? mates : E.ensureSquad(st, st.clubId);
    var pick = pool[Math.floor(r() * pool.length)] || null;
    st.rival = {
      id: pick ? pick.id : 'r1', name: pick ? pick.name : 'منافسك',
      clubId: st.clubId, goals: 0, overall: pick ? pick.overall : u.overall,
      lines: []
    };
    return st.rival;
  };
  S.rivalWeek = function (st, r) {
    var u = st.user;
    if (!u) return;
    var rv = S.rivalOf(st);
    if (!rv) return;
    var add = r() < 0.35 ? 1 : (r() < 0.12 ? 2 : 0);
    rv.goals += add;
    if (add > 0 && rv.goals >= u.seasonGoals && r() < 0.5) {
      var l = 'المنافس ' + rv.name + ' بقى متقدم عليك في الأهداف (' + rv.goals + ' مقابل ' + u.seasonGoals + '). قال: «مش شايف حد بياخد مكاني».';
      rv.lines.unshift(l);
      E.pushFeed(st, { type: 'news', author: 'كورة اليوم', handle: '@koraToday', text: l, likes: 500 + Math.floor(r() * 900), comments: E.comment(r, 'general', 3) });
    } else if (add >= 2) {
      var l2 = rv.name + ' سجل ' + add + ' النهاردة وبيقول إنه مستحق يلعب أساسي مكانك.';
      rv.lines.unshift(l2);
      E.pushFeed(st, { type: 'post', author: rv.name, handle: '@rival', text: l2, likes: 300 + Math.floor(r() * 700), comments: E.comment(r, 'general', 3) });
    }
    if (rv.lines.length > 8) rv.lines.length = 8;
  };


  /* ---------- board objectives ---------- */
  S.boardTarget = function (st) {
    var club = E.club(st.clubId);
    var clubs = E.clubsIn(club.country + club.tier).slice().sort(function (a, b) { return b.rep - a.rep; });
    var pos = 0;
    clubs.forEach(function (c, i) { if (c.id === club.id) pos = i + 1; });
    var n = clubs.length;
    var target;
    if (pos <= 3) target = 3;                                    // title contender: top three
    else if (pos <= Math.ceil(n / 2)) target = Math.ceil(n / 2);  // upper mid-table: top half
    else if (pos <= Math.round(n * 0.75)) target = Math.round(n * 0.6); // lower mid-table: comfortable
    else target = Math.max(1, n - 2);                            // relegation candidate: just survive
    return { target: target, pos: pos, text: 'مجلس الإدارة عايز مركز ' + target + ' أو أحسن' };
  };
  S.boardReview = function (st) {
    if (st.mode !== 'manager') return null;
    var myLeague = E.leagueOfClub(st.clubId);
    var rank = E.rankOf(st.leagues[myLeague].table, st.clubId);
    var bt = S.boardTarget(st);
    if (!st.week) { st.board = { rank: bt.pos, target: bt.target, mood: 72, ok: true }; return st.board; }
    var ok = rank <= bt.target;
    var gap = rank - bt.target;
    var mood = gap <= 0 ? E.clamp(72 + (-gap) * 6, 0, 100) : E.clamp(72 - gap * 8, 0, 100);
    st.board = { rank: rank, target: bt.target, mood: mood, ok: ok };
    return st.board;
  };

  root.Season = S;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
/* حكاية كورة - nt.js
   National teams: call-ups, caps, goals, tournaments (World Cup, Euros, AFCON). */
(function (root) {
  'use strict';
  var D = root.DATA, E = root.Engine;
  var NT = {};

  NT.NAMES = {
    EGY: 'مصر', ENG: 'إنجلترا', ESP: 'إسبانيا', ITA: 'إيطاليا', FRA: 'فرنسا'
  };

  NT.tournamentFor = function (code) {
    if (code === 'EGY') return { name: 'كأس الأمم الأفريقية', short: 'أمم أفريقيا', every: 2 };
    return { name: code === 'ENG' ? 'كأس أوروبا' : 'كأس أوروبا', short: 'اليورو', every: 4 };
  };

  /* pool of the best players of a country */
  NT.pool = function (st, code) {
    var clubs = D.CLUBS.filter(function (c) { return c.country === code && c.tier === 1; });
    var all = [];
    clubs.forEach(function (c) {
      E.ensureSquad(st, c.id).forEach(function (p) { if (!p.youth && p.pos !== 'GK' || (p.pos === 'GK' && !p.youth)) all.push(p); });
    });
    all.sort(function (a, b) { return b.overall - a.overall; });
    var xi = [], used = {};
    var need = { GK: 2, DEF: 6, MID: 6, ATT: 5 };
    all.forEach(function (p) {
      var g = D.POS_GROUP[p.pos];
      if ((need[g] || 0) > 0 && !used[p.id]) { used[p.id] = 1; need[g]--; xi.push(p); }
    });
    return xi;
  };

  NT.strength = function (st, code) {
    var pool = NT.pool(st, code);
    if (!pool.length) return 65;
    var top = pool.slice(0, 11);
    var avg = top.reduce(function (s, p) { return s + p.overall; }, 0) / top.length;
    return Math.round(avg);
  };

  NT.isCalled = function (st) {
    var u = st.user;
    if (!u) return false;
    var code = u.nationality || st.nationality || st.country;
    var pool = NT.pool(st, code);
    if (!pool.length) return false;
    var weakest = pool[pool.length - 1].overall;
    var best = pool[0].overall;
    return u.overall >= Math.max(66, weakest - 2) || u.overall >= best - 6;
  };

  NT.squadList = function (st) {
    var u = st.user;
    var code = u ? (u.nationality || st.country) : st.country;
    var pool = NT.pool(st, code);
    if (u && !u.youth && NT.isCalled(st) && pool.indexOf(u) < 0) {
      pool.push(u);
      pool.sort(function (a, b) { return b.overall - a.overall; });
      pool = pool.slice(0, 23);
    }
    return pool;
  };

  NT.playMatch = function (st, oppCode, r, opts) {
    opts = opts || {};
    var u = st.user;
    var code = u ? (u.nationality || st.country) : st.country;
    var mine = NT.strength(st, code), theirs = NT.strength(st, oppCode);
    var lamA = Math.max(0.3, 1.3 * Math.exp((mine - theirs) / 24));
    var lamB = Math.max(0.2, 1.1 * Math.exp((theirs - mine) / 24));
    function pois(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
    var score = [Math.min(6, pois(lamA)), Math.min(6, pois(lamB))];
    var played = u && !u.youth && NT.isCalled(st);
    var goals = 0;
    if (played) {
      u.caps = (u.caps || 0) + 1;
      if (r() < 0.35 + (u.attrs.shooting - 60) / 200) goals = 1 + (r() < 0.18 ? 1 : 0);
      u.ntGoals = (u.ntGoals || 0) + goals;
      score[0] += goals;
      u.reputation = E.clamp((u.reputation || 0) + goals * 2 + 1, 1, 100);
      u.followers = Math.round((u.followers || 0) * (1 + goals * 0.02 + 0.01));
    }
    return { code: code, opp: oppCode, score: score, goals: goals, played: played, name: (opts.name || 'ماتش دولي') };
  };

  NT.window = function (st) {
    var u = st.user;
    if (!u || u.youth) return null;
    if (st.week % 10 !== 3) return null;
    var code = u.nationality || st.country;
    var others = D.COUNTRIES.filter(function (c) { return c.code !== code; });
    var r = E.rng((st.seed + st.week * 41) >>> 0);
    var opp = others[Math.floor(r() * others.length)].code;
    var res = NT.playMatch(st, opp, r, { name: 'ماتش ودي دولي' });
    st.ntLog = st.ntLog || [];
    st.ntLog.unshift(res);
    if (st.ntLog.length > 20) st.ntLog.length = 20;
    return res;
  };

  /* ---------------- tournaments ---------------- */
  NT.due = function (st) {
    var u = st.user;
    var code = u ? (u.nationality || st.country) : st.country;
    var season = st.season;
    var wc = season === 1 || season % 4 === 2;   // 2026/27 season 1 = World Cup summer
    var afcon = code === 'EGY' && season % 2 === 1;
    var euros = code !== 'EGY' && season % 4 === 0;
    if (wc) return { key: 'wc', name: 'كأس العالم', teams: 16 };
    if (afcon) return { key: 'afcon', name: 'كأس الأمم الأفريقية', teams: 16 };
    if (euros) return { key: 'euros', name: 'كأس أوروبا', teams: 16 };
    return null;
  };

  NT.runTournament = function (st, info) {
    var u = st.user;
    var code = u ? (u.nationality || st.country) : st.country;
    var r = E.rng((st.seed + st.season * 313) >>> 0);
    var teams = D.COUNTRIES.map(function (c) { return c.code; });
    // fill up to 16 with generated sides from the strongest countries
    while (teams.length < info.teams) teams.push(teams[teams.length % 5]);
    teams = teams.slice(0, info.teams);
    // groups of four
    var groups = [], per = info.teams / 4;
    for (var i = 0; i < 4; i++) groups.push(teams.slice(i * per, (i + 1) * per));
    var qualified = [];
    groups.forEach(function (g) {
      var table = {};
      g.forEach(function (c) { table[c] = { code: c, pts: 0, gf: 0, ga: 0 }; });
      for (var a = 0; a < g.length; a++) for (var b = a + 1; b < g.length; b++) {
        var res = NT.playMatch(st, g[b], r, {});
        var s = res.score;
        table[g[a]].gf += s[0]; table[g[a]].ga += s[1];
        table[g[b]].gf += s[1]; table[g[b]].ga += s[0];
        if (s[0] > s[1]) table[g[a]].pts += 3; else if (s[0] < s[1]) table[g[b]].pts += 3; else { table[g[a]].pts++; table[g[b]].pts++; }
      }
      var order = Object.keys(table).map(function (k) { return table[k]; }).sort(function (x, y) { return (y.pts - x.pts) || ((y.gf - y.ga) - (x.gf - x.ga)); });
      qualified.push(order[0].code, order[1].code);
    });
    var rounds = [], alive = qualified, roundNames = ['دور الـ8', 'ربع النهائي', 'نصف النهائي', 'النهائي'];
    var ri = 0;
    while (alive.length > 1) {
      var next = [];
      for (var k = 0; k + 1 < alive.length; k += 2) {
        var a2 = alive[k], b2 = alive[k + 1];
        var rr = NT.playMatch(st, b2, r, {});
        var sc = rr.score;
        var winner = sc[0] >= sc[1] ? a2 : b2;
        if (sc[0] === sc[1]) winner = r() < 0.5 ? a2 : b2;
        rounds.push({ round: roundNames[ri] || 'دور', a: a2, b: b2, score: sc, winner: winner });
        next.push(winner);
      }
      alive = next; ri++;
    }
    var champ = alive[0];
    var result = { name: info.name, champion: champ, championName: NT.NAMES[champ] || champ, rounds: rounds, myCountry: code };
    if (champ === code && u) {
      u.trophies = u.trophies || [];
      u.trophies.push(info.name + ' ' + (st.season + 2025));
      E.pushNews(st, '🏆 ' + (NT.NAMES[code] || code) + ' بطل ' + info.name + '!', 'nt');
    }
    st.ntHistory = st.ntHistory || [];
    st.ntHistory.unshift(result);
    if (st.ntHistory.length > 8) st.ntHistory.length = 8;
    return result;
  };

  root.NT = NT;
  if (typeof module !== 'undefined' && module.exports) module.exports = NT;
})(typeof window !== 'undefined' ? window : globalThis);
