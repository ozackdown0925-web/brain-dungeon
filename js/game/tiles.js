// 地面と部屋のドット絵（段階7-2a）。すべてプログラムで1点ずつ描く（素材は使っていない）。
// 部屋に入ったときに、部屋全体を1枚の絵（canvas）に描いて覚えておき、毎フレームはその絵を写すだけにする。
// 木の葉は別の絵（行ごとの帯）にして、キャラより奥の行の葉はキャラの前に描く（木の後ろを歩けるように）。
// タイル（16×16点）の文字：. 地面　: となりの部屋への道　* 草むら　~ 水　= 橋　T 木　# 壁　L 鍵のかかった扉　V つる　P 毒の沼（通れる。瘴気の森）
//   I 崩れた石柱（原生の秘境）：1つだけなら折れて立っている柱、横に2つ以上ならぶと、たおれた柱
//   K 水晶のかたまり（水晶の鍾乳洞。通れない）：青か紫に光る水晶の柱が3〜4本。まわりの床がうすく光る
// 部屋の色合い（room.theme）：forest（新緑の樹海）・swamp（瘴気の森。2026-10-21 保護者の案：同じ絵を青・紫の色にして、枯れた木をまぜる）
//   wild（原生の秘境。2026-10-25 保護者と決定：樹海の絵を、少し深く暗い緑にして「奥地」らしく。水は深い青緑、岩は苔むした灰色）
//   cave（黒鉄の坑道。2026-10-27：暗い岩の床。まわりの壁も岩のがけ）
//   crystal（水晶の鍾乳洞。2026-11-14：青紫の暗い岩の床に、光る水晶（K）と光る地底湖。まわりの壁も岩のがけ）
//   volcano（紅蓮の火山。2026-11-20：黒い溶岩の岩の床に、赤く光るひび。水のかわりに溶岩。まわりの壁も黒い岩のがけ）
//   temple（しずみの湖底神殿。2026-11-18：青緑の石だたみの床に、白い石柱（I）と水路、海藻。まわりの壁も石のがけ）
//   peak（烈風の峰。2026-11-08：茶色がかった岩の地面に、うすく雪がのる。がけの上は雪。木は暗い緑の針葉樹の色。まわりの壁も岩のがけ）
// 壁は2種類：部屋のまわりの壁（外とつながっている）は「森のしげみ」、部屋の中の壁は「岩のがけ」（上が草、南の面が岩）。
// 水・草むら・木・壁のさかい目は、となりのタイルを見て丸くつなぐ。光は左上から（影は右下）。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Tiles = (function () {
  var T = 16;

  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function pal(list) { return list.map(hex); }
  var OUT = hex("#140c1c");
  var THEMES = {
    forest: {
      GRASS: pal(["#2b4424", "#3a5c2e", "#4a7036", "#5e8a3e", "#82aa4a"]),     // 地面の草（暗い→明るい）
      DIRT: pal(["#4a3420", "#6a4c2e", "#8a6840", "#a88452"]),                 // 土の道
      TALL: pal(["#1e3a1e", "#2e5428", "#467634", "#6a9a40", "#9cc458"]),      // 草むら
      WATER: pal(["#16304e", "#1f4a72", "#2a6090", "#4a88b8", "#a8d8ec"]),     // 水
      LEAF: pal(["#0e2416", "#183a20", "#24522a", "#3a7034", "#5c9440"]),      // 木の葉
      BARK: pal(["#2a1a12", "#4a3020", "#6e4a2c", "#94683c"]),                 // 木のみき・橋の板
      ROCK: pal(["#2c2834", "#4a4452", "#6a6474", "#8e8a96", "#b4b0b8"]),      // 岩
      FLOWER: pal(["#e8e0c8", "#f0d860", "#d86a8a"]),
      VINE: pal(["#0e1e10", "#1f3a1c", "#2f6a2a", "#4d8a3c"]),
      WITHER: null
    },
    // 瘴気の森：青・紫の色合い。枯れた木（WITHER＝枯れかけの葉）をまぜる
    swamp: {
      GRASS: pal(["#1c1f30", "#262c42", "#313a54", "#3e4a66", "#56658a"]),
      DIRT: pal(["#2a2232", "#3a3046", "#4c405a", "#62546e"]),
      TALL: pal(["#151a2c", "#20283e", "#2c3856", "#3c4c70", "#56688e"]),
      WATER: pal(["#10162a", "#1a2440", "#243256", "#3a4c74", "#8a9cc4"]),
      LEAF: pal(["#100c20", "#1a1532", "#272048", "#382e60", "#4e4280"]),
      BARK: pal(["#1a161e", "#2e2832", "#463e4a", "#605866"]),
      ROCK: pal(["#221f2e", "#363248", "#4c4862", "#68647e", "#8c88a2"]),
      FLOWER: pal(["#c8c0e0", "#a890d8", "#b85a9a"]),
      VINE: pal(["#120c1c", "#22183a", "#382a5a", "#544278"]),
      WITHER: pal(["#16121a", "#241e28", "#36303a", "#4a424c", "#605862"])
    },
    // 原生の秘境：深く暗い緑。水は深い青緑、岩（石柱も）は苔むした灰色
    wild: {
      GRASS: pal(["#1a2c1c", "#24402a", "#2f5434", "#3c683e", "#58864a"]),
      DIRT: pal(["#382a1c", "#523e28", "#6c5638", "#866e48"]),
      TALL: pal(["#122416", "#1b3820", "#28502c", "#3e6a38", "#5e8a46"]),
      WATER: pal(["#0c2630", "#143c48", "#1e525e", "#367486", "#8cc4cc"]),
      LEAF: pal(["#07170e", "#0e2716", "#183a20", "#24522a", "#3a6a34"]),
      BARK: pal(["#20150e", "#3a2818", "#563c24", "#765632"]),
      ROCK: pal(["#262a2a", "#3e4442", "#5a605a", "#7c8278", "#a2a89c"]),
      FLOWER: pal(["#e0e8c8", "#c8d860", "#c86a6a"]),
      VINE: pal(["#0a1a0e", "#183218", "#265e26", "#427e36"]),
      WITHER: null
    },
    // 黒鉄の坑道（地方2の段階1、2026-10-27）：暗い灰色の岩の床。まわりの壁も岩のがけ（森のしげみではない）。
    // 花のかわりに小さな鉱石の光（水色・紫・金）、草むらは暗い苔
    cave: {
      GRASS: pal(["#1c1a20", "#27242c", "#322e38", "#3e3a44", "#544e5a"]),
      DIRT: pal(["#261f18", "#372d22", "#493d2e", "#5b4e3a"]),
      TALL: pal(["#121a1c", "#1c2829", "#263637", "#344c48", "#4a6a5e"]),
      WATER: pal(["#08101e", "#101c34", "#182a4a", "#284670", "#7aa0cc"]),
      LEAF: pal(["#100e14", "#1a1820", "#26232c", "#35313c", "#47424e"]),
      BARK: pal(["#1e1814", "#33291f", "#4a3c2c", "#64523c"]),
      ROCK: pal(["#16141a", "#28252e", "#3c3842", "#544f5a", "#706a76"]),
      FLOWER: pal(["#9fe0ff", "#c8a0ff", "#f0d070"]),
      VINE: pal(["#0c140e", "#18281a", "#244a26", "#3a6a36"]),
      WITHER: null
    },
    // 烈風の峰（地方2の山。段階1、2026-11-08）：茶色がかった灰色の岩の地面。ところどころ雪がのる（SNOW）。
    // がけの上は雪。木は暗い緑（針葉樹の色）、草むらは枯れ色の高山の草、花は白・紫・黄色の高山の花。水は冷たい渓流
    peak: {
      GRASS: pal(["#2e2824", "#433a32", "#574c40", "#6b5e4e", "#8a7a64"]),
      DIRT: pal(["#3a2e22", "#54422e", "#6c583e", "#86704e"]),
      TALL: pal(["#2a3020", "#3c4628", "#525e32", "#6c7840", "#8c9656"]),
      WATER: pal(["#0e2234", "#16344c", "#224c68", "#3a7090", "#a8d4e8"]),
      LEAF: pal(["#0a1612", "#12241c", "#1c3428", "#284836", "#3a5e46"]),
      BARK: pal(["#1e1610", "#36281c", "#4e3a28", "#6a5036"]),
      ROCK: pal(["#2a2626", "#423c3a", "#5c5550", "#7a726a", "#a09888"]),
      FLOWER: pal(["#f0f0e8", "#b090d8", "#f0d070"]),
      VINE: pal(["#0a1a0e", "#183218", "#265e26", "#427e36"]),
      WITHER: null,
      SNOW: pal(["#a8b4c4", "#c8d2de", "#e2e8f0", "#f6f8fc"])
    },
    // 烈風の峰6階の湯けむりの谷（ラフレシアの部屋。2026-11-08 保護者：ラフレシアが雪の中はおかしい）：地熱で雪がとけて、
    // 苔と草が育つあたたかい谷。雪はなく、地面は少し緑がかった土、水は青緑のお湯、花は赤・桃色
    peakwarm: {
      GRASS: pal(["#262a1e", "#36402a", "#465434", "#58683e", "#74844e"]),
      DIRT: pal(["#3a2e22", "#54422e", "#6c583e", "#86704e"]),
      TALL: pal(["#18301c", "#22452a", "#2e5c34", "#3e7640", "#5a944e"]),
      WATER: pal(["#0e3036", "#164a50", "#20666a", "#3a8e8a", "#bce8e0"]),
      LEAF: pal(["#0a1612", "#12241c", "#1c3428", "#284836", "#3a5e46"]),
      BARK: pal(["#1e1610", "#36281c", "#4e3a28", "#6a5036"]),
      ROCK: pal(["#2a2626", "#423c3a", "#5c5550", "#7a726a", "#a09888"]),
      FLOWER: pal(["#e05a6a", "#f0a0c0", "#f0d070"]),
      VINE: pal(["#0a1a0e", "#183218", "#265e26", "#427e36"]),
      WITHER: null
    },
    // 白銀の霊峰（地方2の雪山。段階1、2026-11-09）：一面の雪（GRASS が雪の色）。道はふみ固めた雪（少し灰色）。
    // 木は雪をかぶった針葉樹（明るい面が白い）、草むらは雪をかぶった低木。水は黒っぽい冷たい水、岩は青みがかった灰色。
    // 凍った湖（F。歩ける）は ICE の色
    snow: {
      GRASS: pal(["#7a8aa2", "#b8c6d8", "#ccd8e6", "#dee6f0", "#f4f8fc"]),
      DIRT: pal(["#6e7c90", "#8e9cb0", "#a6b2c4", "#bcc6d4"]),
      TALL: pal(["#1c2e30", "#28403e", "#36524c", "#c4d2de", "#eef4fa"]),
      WATER: pal(["#0a1626", "#12243a", "#1c3450", "#30506e", "#a8c8e0"]),
      LEAF: pal(["#0a1a1a", "#12302a", "#1e443a", "#4a6c66", "#eef4fa"]),
      BARK: pal(["#1e1814", "#36281e", "#4e3c2c", "#6a5440"]),
      ROCK: pal(["#262c3a", "#3a4254", "#525c70", "#727c90", "#98a2b4"]),
      FLOWER: pal(["#ffffff", "#d8ecff", "#a8d4f0"]),
      VINE: pal(["#0a1a0e", "#183218", "#265e26", "#427e36"]),
      WITHER: null,
      ICE: pal(["#3a6a90", "#6ea4c8", "#94c4e0", "#b8dcf0", "#e8f6ff"])
    },
    // 水晶の鍾乳洞（地方3の最初のダンジョン。段階1、2026-11-14）：湖の下につながる、光る水晶の洞くつ。
    // 床は青紫の暗い岩（坑道の灰色・霊峰の雪と見分けがつく）。草むらは青緑に光る苔、花のかわりに小さな水晶のかけら。
    // 水は地底湖（深い青に、明るい水色の光）。水晶のかたまり（K）は CRYSTAL（青）と CRYSTAL2（紫）
    crystal: {
      GRASS: pal(["#10121e", "#181c2c", "#20263a", "#2a3248", "#3a4562"]),
      DIRT: pal(["#1c1a28", "#282638", "#36344a", "#46445e"]),
      TALL: pal(["#0a1a20", "#10302e", "#18463e", "#26685a", "#4eb09a"]),
      WATER: pal(["#04102a", "#082048", "#0e3270", "#1c5aa0", "#8ee4ff"]),
      LEAF: pal(["#0e0e1a", "#181828", "#222236", "#2e2e46", "#3e3e5a"]),
      BARK: pal(["#1e1814", "#33291f", "#4a3c2c", "#64523c"]),
      ROCK: pal(["#0e1020", "#1a1e34", "#282e4a", "#3a4264", "#56608a"]),
      FLOWER: pal(["#9ff0ff", "#cfa8ff", "#ffffff"]),
      VINE: pal(["#0c140e", "#18281a", "#244a26", "#3a6a36"]),
      WITHER: null,
      CRYSTAL: pal(["#14204a", "#24509a", "#3c8ad8", "#80d0ff", "#e4faff"]),
      CRYSTAL2: pal(["#24164a", "#4a3296", "#7a5ad8", "#bc9cff", "#f4ecff"])
    },
    // しずみの湖底神殿（地方3の2つ目のダンジョン。段階1、2026-11-18）：湖の底にしずんだ古い神殿。
    // 床は青緑の石だたみ（GRASS。四角い石のつなぎ目は「地面の模様」で描く）。草むらは海藻、花のかわりに小さな貝と泡。
    // 水は神殿の水路（明るい青緑）。石柱（I）とかべは青みがかった白い石（ROCK）。木とつるは使わない
    temple: {
      GRASS: pal(["#0c2228", "#163238", "#1e4248", "#2a5458", "#3e6e6e"]),
      DIRT: pal(["#14282c", "#1e363a", "#2a464a", "#38585a"]),
      TALL: pal(["#06180e", "#0c2c1a", "#164428", "#26663a", "#56a060"]),
      WATER: pal(["#03182a", "#062a44", "#0a4462", "#18708a", "#9ef0f0"]),
      LEAF: pal(["#0a1a1c", "#12282a", "#1c3a3a", "#284e4c", "#3a6a64"]),
      BARK: pal(["#1e1814", "#33291f", "#4a3c2c", "#64523c"]),
      ROCK: pal(["#16262e", "#2a4048", "#466068", "#6e8c8e", "#a8c4c0"]),
      FLOWER: pal(["#f0b0a0", "#fff0d8", "#bff4ff"]),
      VINE: pal(["#06180e", "#0c2c1a", "#164428", "#26663a"]),
      WITHER: null
    }
  };
  // 紅蓮の火山（地方3の3つ目のダンジョン。段階1、2026-11-20）：床は黒っぽい溶岩の岩（GRASS）に、赤く光るひび（地面の模様で描く）。
  // 水のかわりに溶岩（WATER。赤〜だいだい〜黄色に光る）。草むらは焦げた草、花のかわりに火の粉と灰。岩の柱（I）とかべは黒い岩（ROCK）
  THEMES.volcano = {
    GRASS: pal(["#140c0c", "#1e1412", "#2a1c18", "#36261f", "#4a3428"]),
    DIRT: pal(["#1a100c", "#281812", "#3a2218", "#4e2e1e"]),
    TALL: pal(["#120a06", "#26160c", "#3e2412", "#5a361a", "#7a4e26"]),
    WATER: pal(["#3a0a04", "#9a1e08", "#d84410", "#f88a1c", "#ffe060"]),
    LEAF: pal(["#1a0e0a", "#2a1810", "#3a2216", "#4e2e1c", "#64402a"]),
    BARK: pal(["#1e1814", "#33291f", "#4a3c2c", "#64523c"]),
    ROCK: pal(["#100a0a", "#22181a", "#3a2c2c", "#584440", "#7a6058"]),
    FLOWER: pal(["#d83a10", "#ff9a28", "#8a8078"]),
    VINE: pal(["#120a06", "#26160c", "#3e2412", "#5a361a"]),
    WITHER: null
  };
  // 魔王城（地方4。2026-12-03 保護者「魔王城の絵を」）：黒むらさきの石だたみの床（湖底神殿と同じ石の形）。石柱（I）は黒い石、
  // 水は底の見えない闇のみぞ（むらさきに光る）。花や貝のかわりに、床のひびと、むらさきの小さな光。かべは城の黒い石かべ（castleWalls）
  THEMES.castle = {
    GRASS: pal(["#100c18", "#2a2438", "#322a42", "#3a324c", "#4c4260"]),
    DIRT: pal(["#16101e", "#2c2438", "#342a42", "#40344e"]),
    TALL: pal(["#0a0610", "#16101e", "#241a30", "#342646", "#4a3a60"]),
    WATER: pal(["#05020a", "#0e0618", "#1a0c2c", "#3a1a5a", "#b48ae8"]),
    LEAF: pal(["#0a0610", "#140e1c", "#201828", "#2c2238", "#3a2e4a"]),
    BARK: pal(["#16101a", "#261c2a", "#382c3c", "#4c3e50"]),
    ROCK: pal(["#0e0a14", "#1e1828", "#30283e", "#4a4058", "#6e6280"]),
    FLOWER: pal(["#7a52a8", "#c89ae0", "#ff3040"]),
    VINE: pal(["#0a0610", "#16101e", "#241a30", "#342646"]),
    WITHER: null
  };
  var GRASS, DIRT, TALL, WATER, LEAF, BARK, ROCK, FLOWER, VINE, WITHER, SNOW, ICE, CRYSTAL, CRYSTAL2, THEME = "forest";
  var ICE0 = pal(["#3a6a90", "#6ea4c8", "#94c4e0", "#b8dcf0", "#e8f6ff"]);   // 凍った湖（テーマに ICE がないとき）
  function useTheme(name) {
    var th = THEMES[name] || THEMES.forest;
    THEME = THEMES[name] ? name : "forest";
    GRASS = th.GRASS; DIRT = th.DIRT; TALL = th.TALL; WATER = th.WATER; LEAF = th.LEAF; BARK = th.BARK; ROCK = th.ROCK; FLOWER = th.FLOWER; VINE = th.VINE; WITHER = th.WITHER; SNOW = th.SNOW || null; ICE = th.ICE || ICE0;
    CRYSTAL = th.CRYSTAL || THEMES.crystal.CRYSTAL; CRYSTAL2 = th.CRYSTAL2 || THEMES.crystal.CRYSTAL2;
  }
  // 雪の色（烈風の峰）：草の地面の明るさ（GRASS の 1〜4）を、同じ明るさの雪の色にかえる
  function snowy(c) {
    if (!SNOW) return c;
    for (var i = 1; i < 5; i++) if (c === GRASS[i]) return SNOW[i - 1];
    return c;
  }
  useTheme("forest");
  var GOLD = pal(["#7a5a18", "#c8a040", "#f0d070"]);
  var POISON = [120, 60, 140];   // 毒の沼（罠の毒の沼と同じ色。床の上に 75% 重ねる）
  // 枯れた木の枝（16×16。みきの上に、キャラより前の帯で描く）。数字は BARK の明るさ、A はふち
  var DEAD_TREE = [
    ".....A..A.......",
    "A...A3AA2A..A...",
    "A2A.A3A.A2AA2A..",
    ".A2AA32A2A.A2A..",
    "..A2A32A2AA2A...",
    ".A.A2332A2A2A...",
    "A3AA.A321A2A....",
    ".A33AA321AA.A...",
    "..AA3A3221AA2A..",
    ".....A3221A2A...",
    ".....A3221AA....",
    ".....A3221A.....",
    ".....A3221A.....",
    ".....A3221A.....",
    ".....A3221A.....",
    ".....A3221A....."
  ];

  // ---------- 乱数とノイズ（場所で決まる。同じ部屋はいつも同じ絵） ----------
  function hash(x, y, s) {
    var h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise(x, y, s) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
    var a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }
  // 市松もようのまぜ方（2×2）
  var BAYER = [[0, 0.5], [0.75, 0.25]];
  function dither(v, x, y) { return v + (BAYER[y & 1][x & 1] - 0.375) * 0.5; }

  // ---------- 部屋1つを絵にする ----------
  function render(room) {
    useTheme(room.theme);
    var W = room.pxW, H = room.pxH, w = room.w, h = room.h;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var img = ctx.createImageData(W, H), D = img.data;
    function put(x, y, c) {
      if (x < 0 || y < 0 || x >= W || y >= H || !c) return;
      var i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
    }
    function get(x, y) {
      var i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2]];
    }
    function dark(c, k) { return [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)]; }
    function tile(tx, ty) { return room.tile(tx, ty); }

    // 外とつながっている壁（森のしげみ）と、部屋の中の壁（岩のがけ）を分ける
    var outer = {};
    var stack = [];
    for (var i = 0; i < w; i++) { stack.push([i, 0]); stack.push([i, h - 1]); }
    for (i = 0; i < h; i++) { stack.push([0, i]); stack.push([w - 1, i]); }
    while (stack.length) {
      var p = stack.pop(), k = p[0] + "," + p[1];
      if (p[0] < 0 || p[1] < 0 || p[0] >= w || p[1] >= h || outer[k] || tile(p[0], p[1]) !== "#") continue;
      outer[k] = true;
      stack.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    // 部屋のまわりの壁：ふつうは森のしげみ。坑道（cave）は岩のがけ
    var OUTER = THEME === "cave" || THEME === "peak" || THEME === "peakwarm" || THEME === "snow" || THEME === "crystal" || THEME === "temple" || THEME === "volcano" || THEME === "castle" ? "rock" : "forest";
    // 種類：forest（しげみ）・rock（がけ）・tree・water・tall・path・ground など
    // 種類は先に表にしておく（まわり2マスぶんも）。何度も聞くので速くする
    var KB = 2, KW = w + KB * 2, kindGrid = [];
    function kindRaw(tx, ty) {
      var t = tile(tx, ty);
      if (t === "#") {
        if (tx < 0 || ty < 0 || tx >= w || ty >= h) {
          // 部屋の外：となりが崖の下の空なら、外も空（崖の外に岩の壁を描かない）
          if (tile(Math.max(0, Math.min(w - 1, tx)), Math.max(0, Math.min(h - 1, ty))) === "C") return "sky";
          return OUTER;
        }
        return outer[tx + "," + ty] ? OUTER : "rock";
      }
      if (t === "T") return "tree";
      if (t === "~") return "water";
      if (t === "*") return "tall";
      if (t === "=") return "bridge";
      if (t === ":") return "path";
      if (t === "L") return "lock";
      if (t === "V") return "vine";
      if (t === "P") return "poison";
      if (t === "I") return THEME === "castle" ? "ground" : "pillar";   // 魔王城の柱は、火のともった柱（core.js の drawTorches）
      if (t === "C") return "sky";
      if (t === "F") return "ice";
      if (t === "K") return "crystal";
      return "ground";
    }
    for (var ky = -KB; ky < h + KB; ky++) for (var kx = -KB; kx < w + KB; kx++) kindGrid.push(kindRaw(kx, ky));
    function kind(tx, ty) {
      if (tx < -KB || ty < -KB || tx >= w + KB || ty >= h + KB) return OUTER;
      return kindGrid[(ty + KB) * KW + tx + KB];
    }
    // 1点ごとの「その種類の中か」：タイルのまんなかの値（中＝1・外＝0）を、なめらかにつないで 0.5 で切る。
    // まっすぐなさかい目はタイルの境目のまま、角はななめに丸くなる。jit で少しゆらす
    function field(test, gx, gy) {
      var u = (gx + 0.5) / T - 0.5, v = (gy + 0.5) / T - 0.5;
      var x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
      var a = test(x0, y0) ? 1 : 0, b = test(x0 + 1, y0) ? 1 : 0, c = test(x0, y0 + 1) ? 1 : 0, d = test(x0 + 1, y0 + 1) ? 1 : 0;
      fx = smooth(fx); fy = smooth(fy);
      return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
    }
    // inside の答えを、種類ごとに部屋全体ぶん覚えておく（test 関数に名前 test.key をつけたものだけ）
    var masks = {};
    function inside(gx, gy, test, jit, seed) {
      if (test.key && gx >= 0 && gy >= 0 && gx < W && gy < H) {
        var mk = test.key + "|" + jit + "|" + seed, m = masks[mk];
        if (!m) { m = masks[mk] = new Int8Array(W * H); }
        var idx = gy * W + gx, v0 = m[idx];
        if (v0) return v0 > 0;
        var r = insideRaw(gx, gy, test, jit, seed);
        m[idx] = r ? 1 : -1;
        return r;
      }
      return insideRaw(gx, gy, test, jit, seed);
    }
    // タイルのまわり8マスが全部「中」なら 1、全部「外」なら -1、まざっていれば 0（覚えておく）
    var uni = {};
    function uniform(test, tx, ty) {
      var key3 = (test.key || "") + "|" + tx + "," + ty;
      if (test.key && uni[key3] !== undefined) return uni[key3];
      var me0 = test(tx, ty), res = me0 ? 1 : -1;
      for (var qy = -1; qy <= 1 && res; qy++) for (var qx = -1; qx <= 1; qx++) if (test(tx + qx, ty + qy) !== me0) { res = 0; break; }
      if (test.key) uni[key3] = res;
      return res;
    }
    function insideRaw(gx, gy, test, jit, seed) {
      // 速く決まるとき：まわり8マスが全部同じなら、中か外かはすぐわかる
      var qtx = Math.floor(gx / T), qty = Math.floor(gy / T), u = uniform(test, qtx, qty);
      if (u !== 0) return u > 0;
      if (!test(Math.floor(gx / T), Math.floor(gy / T)) && field(test, gx, gy) < 0.5) return false;
      var th = 0.5 + (jit ? (noise(gx / 3, gy / 3, seed || 0) - 0.5) * jit : 0);
      return field(test, gx, gy) >= th;
    }
    function edgeOf(gx, gy, test, jit, seed) {
      return !inside(gx - 1, gy, test, jit, seed) || !inside(gx + 1, gy, test, jit, seed) || !inside(gx, gy - 1, test, jit, seed) || !inside(gx, gy + 1, test, jit, seed);
    }
    function isK(name) { var f = function (tx, ty) { return kind(tx, ty) === name; }; f.key = name; return f; }

    // ---------- 1. 地面（どこにもまず草の地面を敷く） ----------
    // 道：部屋の出入口のまわりは土
    var doors = [];
    for (var ty = 0; ty < h; ty++) for (var tx = 0; tx < w; tx++) if (tile(tx, ty) === ":" || tile(tx, ty) === "L" || tile(tx, ty) === "V") doors.push([tx * T + 8, ty * T + 8]);
    // 出入口から遠いタイルは、計算しないで「道ではない」とする
    var nearTiles = {};
    doors.forEach(function (d0) { var dtx = Math.floor(d0[0] / T), dty = Math.floor(d0[1] / T); for (var a1 = -3; a1 <= 3; a1++) for (var b1 = -3; b1 <= 3; b1++) nearTiles[(dtx + a1) + "," + (dty + b1)] = 1; });
    var nearCache = {};
    function nearDoor(gx, gy) { var key2 = Math.floor(gx / T) + "," + Math.floor(gy / T); return !!nearTiles[key2]; }
    function pathAmount(gx, gy) {
      var best = 99;
      for (var d = 0; d < doors.length; d++) {
        var dx = gx - doors[d][0], dy = gy - doors[d][1], dd = Math.sqrt(dx * dx + dy * dy);
        if (dd < best) best = dd;
      }
      return best;
    }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      // 草の地面：大きなまだらに、細かい点（市松もよう）をまぜる（SFC の地面のように、点が見える）
      var n = noise(x / 14, y / 14, 1) * 0.55 + noise(x / 4.5, y / 4.5, 2) * 0.45;
      var gv = dither(n, x, y);
      var c = gv < 0.34 ? GRASS[1] : gv < 0.6 ? GRASS[2] : gv < 0.8 ? GRASS[3] : GRASS[4];
      // 短い草の葉：明るい点の下に暗い点
      var hb = hash(x, y, 41);
      if (hb < 0.035) c = GRASS[4]; else if (hb < 0.05) c = GRASS[0];
      if (hash(x, y - 1, 41) < 0.035) c = GRASS[1];
      // 烈風の峰：ところどころに小さく雪が残る（雪山「白銀の霊峰」は一面の雪にして、見分けがつくようにする）
      if (SNOW && noise(x / 30, y / 30, 9) * 0.8 + noise(x / 7, y / 7, 8) * 0.2 + (hash(x, y, 42) - 0.5) * 0.08 > 0.80) c = snowy(c);
      // 道（土）
      var pa = doors.length && nearDoor(x, y) ? pathAmount(x, y) : 99;
      var lim = 22 + noise(x / 4, y / 4, 3) * 10;
      if (pa < lim) {
        var dv = dither(noise(x / 5, y / 5, 4), x, y);
        c = dv < 0.35 ? DIRT[1] : dv < 0.75 ? DIRT[2] : DIRT[3];
        if (pa > lim - 2) c = GRASS[1];
      }
      // しずみの湖底神殿：石だたみ（たて8点・よこ16点の石。1段ごとに半分ずらす）。つなぎ目は暗く、石の左上のふちは明るい。
      //   石ごとに少し明るさがちがい、ところどころ欠けている
      if (THEME === "temple" || THEME === "castle") {   // 魔王城も同じ石だたみ（色だけちがう）
        var SH = THEME === "castle" ? 16 : 8;   // 魔王城は大きな四角い石（城かべのれんがと見分けやすく）
        var row8 = Math.floor(y / SH), sx16 = x + (row8 % 2) * 8, col16 = Math.floor(sx16 / 16);
        var lx = sx16 - col16 * 16, ly = y - row8 * SH, sv = hash(col16, row8, 43);
        if (pa >= lim) c = sv < 0.3 ? GRASS[2] : sv < 0.8 ? GRASS[3] : GRASS[4];
        if (pa >= lim && dither(noise(x / 6, y / 6, 5), x, y) < 0.22) c = GRASS[2];   // しみ
        if (lx === 15 || ly === SH - 1) c = GRASS[0];
        else if ((lx === 0 || ly === 0) && sv < 0.85) c = pa < lim ? DIRT[3] : GRASS[4];
        if (hash(col16, row8, 44) < 0.06 && lx > 3 && lx < 11 && ly > 1 && ly < 6 && hash(x, y, 45) < 0.5) c = GRASS[1];   // 欠け
      }
      // 紅蓮の火山：黒い岩に、赤く光るひび（なめらかな模様の「さかい目」をひびにする。まわりは少し赤くにじむ）
      if (THEME === "volcano") {
        var cr = Math.abs(noise(x / 11, y / 11, 47) - 0.5) + (hash(x, y, 48) - 0.5) * 0.004;
        if (cr < 0.009) c = FLOWER[0];
        else if (cr < 0.016) c = WATER[0];
        else if (pa >= lim && dither(noise(x / 5, y / 5, 49), x, y) < 0.18) c = GRASS[0];
      }
      put(x, y, c);
    }
    // 小さな草・花・小石
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      var kk = kind(tx, ty);
      if (kk !== "ground" && kk !== "path") continue;
      for (var s = 0; s < 3; s++) {
        var r0 = hash(tx, ty, 10 + s), px = tx * T + Math.floor(hash(tx, ty, 20 + s) * 13) + 1, py = ty * T + Math.floor(hash(tx, ty, 30 + s) * 12) + 2;
        var onDirt = nearDoor(px, py) && pathAmount(px, py) < 22;
        if (THEME === "snow") {            // 雪山：草や花のかわりに、雪のきらめき（白い点）と小さなくぼみ（雪の影）
          if (r0 < 0.3 && !onDirt) put(px, py, GRASS[4]);
          else if (r0 < 0.42 && !onDirt) { put(px, py, GRASS[1]); put(px + 1, py, GRASS[2]); put(px, py - 1, GRASS[4]); }
          else if (r0 < 0.47) { put(px, py, ROCK[3]); put(px + 1, py, ROCK[2]); put(px, py - 1, GRASS[4]); put(px + 1, py - 1, GRASS[4]); }   // 雪から頭を出した小石
          continue;
        }
        if (THEME === "volcano") {         // 紅蓮の火山：草のかわりに、火の粉（だいだいの点）と灰（灰色の点）と、黒い小石
          if (r0 < 0.06 && !onDirt) put(px, py, FLOWER[1]);
          else if (r0 < 0.16) put(px, py, FLOWER[2]);
          else if (r0 < 0.22) { put(px, py, ROCK[3]); put(px + 1, py, ROCK[2]); put(px, py + 1, ROCK[1]); put(px + 1, py + 1, ROCK[0]); }
          continue;
        }
        if (THEME === "castle") {          // 魔王城：小さなひび（暗い3点）と、むらさきの小さな光
          if (r0 < 0.08 && !onDirt) { put(px, py, GRASS[0]); put(px + 1, py + 1, GRASS[0]); put(px + 2, py + 1, GRASS[0]); }
          else if (r0 < 0.12) put(px, py, FLOWER[0]);
          continue;
        }
        if (THEME === "temple") {          // しずみの湖底神殿：草のかわりに、小さな貝（2点）と泡（白い点）
          if (r0 < 0.07 && !onDirt) { put(px, py, FLOWER[0]); put(px + 1, py, FLOWER[1]); put(px, py + 1, GRASS[0]); put(px + 1, py + 1, GRASS[0]); }
          else if (r0 < 0.14) put(px, py, FLOWER[2]);
          continue;
        }
        if (THEME === "crystal") {         // 水晶の鍾乳洞：草のかわりに、小さな水晶のかけら（とがった2〜3点）と、光る粒
          if (r0 < 0.16 && !onDirt) { var fc2 = FLOWER[Math.floor(hash(tx, ty, 40 + s) * 2)]; put(px, py - 1, fc2); put(px, py, fc2); put(px + 1, py, GRASS[4]); put(px, py + 1, GRASS[0]); }
          else if (r0 < 0.3) put(px, py, FLOWER[2]);
          else if (r0 < 0.36) { put(px, py, ROCK[3]); put(px + 1, py, ROCK[2]); put(px, py + 1, ROCK[1]); put(px + 1, py + 1, ROCK[0]); }
          continue;
        }
        if (r0 < 0.45 && !onDirt) {        // 草の葉（V の形）
          put(px, py, GRASS[4]); put(px + 2, py, GRASS[4]); put(px + 1, py + 1, GRASS[3]); put(px, py + 1, GRASS[0]); put(px + 2, py + 1, GRASS[0]);
        } else if (r0 < 0.53 && !onDirt) { // 花
          var fc = FLOWER[Math.floor(hash(tx, ty, 40 + s) * 3)];
          put(px, py, fc); put(px + 1, py + 1, GRASS[0]);
        } else if (r0 < 0.57) {            // 小石
          put(px, py, ROCK[3]); put(px + 1, py, ROCK[2]); put(px, py + 1, ROCK[1]); put(px + 1, py + 1, ROCK[0]);
        }
      }
    }

    // ---------- 1.5 崖の下の空（烈風の峰のボスの部屋。2026-11-08 保護者の案） ----------
    // 部屋の上のほうが切り立った崖になっていて、その先は空。はるか下に雲が流れる。崖のふちは岩（ROCK）で、少しだけ欠けている。
    var isSky = isK("sky");
    var hasSky = false;
    for (ty = 0; ty < h && !hasSky; ty++) for (tx = 0; tx < w; tx++) if (kind(tx, ty) === "sky") { hasSky = true; break; }
    if (hasSky) {
      var SKY = [hex("#5f86b4"), hex("#7ea2cc"), hex("#a3c2e2"), hex("#cfe0f2"), hex("#f4f8fc")];
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var inS = inside(x, y, isSky, 0.3, 91);
        if (!inS) {
          // 崖のふち：空のすぐ南の地面に、岩のふちを2点
          if (inside(x, y - 1, isSky, 0.3, 91)) put(x, y, ROCK[4]);
          else if (inside(x, y - 2, isSky, 0.3, 91)) put(x, y, ROCK[2]);
          else if (inside(x, y - 3, isSky, 0.3, 91) && hash(x, y, 92) < 0.5) put(x, y, ROCK[1]);
          continue;
        }
        // 空：崖に近いほど少し暗い（崖のかげ）。雲は大きなまだらで、ふちは市松もようでぼかす
        var nearCliff = !inside(x, y + 3, isSky, 0.3, 91) || !inside(x, y + 6, isSky, 0.3, 91);
        var sv = dither(0.35 + y / H * 0.5 + noise(x / 20, y / 9, 93) * 0.25, x, y);
        var sc = sv < 0.45 ? SKY[0] : sv < 0.7 ? SKY[1] : SKY[2];
        var cv2 = noise(x / 22, y / 8, 94) * 0.7 + noise(x / 7, y / 4, 95) * 0.3;
        var cd = dither(cv2, x, y);
        if (cd > 0.72) sc = SKY[4]; else if (cd > 0.62) sc = SKY[3];
        if (nearCliff) sc = SKY[0];
        put(x, y, sc);
      }
    }

    // ---------- 2. 水（北の岸は土の段、ほかの岸は細いふち） ----------
    var isWater = function (tx, ty) { var k2 = kind(tx, ty); return k2 === "water" || k2 === "bridge"; };
    isWater.key = "water+bridge";
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!inside(x, y, isWater, 0.3, 21)) continue;
      // 北の岸からの深さ（上が水でないところから下へ何点か）
      var depth = 0;
      while (depth < 6 && inside(x, y - depth - 1, isWater, 0.3, 21)) depth++;
      var c2;
      if (depth === 0) c2 = OUT;
      else if (depth <= 2) c2 = DIRT[depth === 1 ? 1 : 0];        // 岸の土の面
      else if (depth === 3) c2 = WATER[0];
      else {
        var wv = dither(noise(x / 6, y / 3, 5), x, y);
        c2 = wv < 0.35 ? WATER[1] : wv < 0.85 ? WATER[2] : WATER[3];
        if (hash(x, y, 6) < 0.012) c2 = WATER[4];
        // さざ波：横に短い明るい線
        if (noise(x / 4, y, 7) > 0.78 && (y % 4 === 0)) c2 = WATER[3];
      }
      if (depth > 0 && edgeOf(x, y, isWater, 0.3, 21)) c2 = depth <= 3 ? OUT : WATER[0];
      put(x, y, c2);
    }
    // 岸のまわりの草を少し暗く（ぬれた土）
    // 橋：両はしが陸になる向きにわたす（上下が陸なら縦にわたる橋）。手すりは、橋のかたまりの外がわにだけつける
    var isBridge = function (tx, ty) { return kind(tx, ty) === "bridge"; };
    function landEnd(tx, ty, dx, dy) {
      var x0 = tx, y0 = ty;
      while (isBridge(x0, y0)) { x0 += dx; y0 += dy; }
      return !isWater(x0, y0);
    }
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isBridge(tx, ty)) continue;
      var vert = landEnd(tx, ty, 0, -1) && landEnd(tx, ty, 0, 1);
      var railA = vert ? !isBridge(tx - 1, ty) : !isBridge(tx, ty - 1);   // 左（または上）の手すり
      var railB = vert ? !isBridge(tx + 1, ty) : !isBridge(tx, ty + 1);   // 右（または下）の手すり
      for (y = 0; y < T; y++) for (x = 0; x < T; x++) {
        var gx = tx * T + x, gy = ty * T + y, bc;
        var across = vert ? x : y, along = vert ? y : x;          // across：橋のはばの方向
        if (railA && across <= 1) bc = across === 0 ? OUT : BARK[3];
        else if (railB && across >= 14) bc = across === 15 ? OUT : BARK[1];
        else {
          // 板：わたる向きに直角に並ぶ。板の境目は暗く、左上が明るい
          var plank = (along + (vert ? 0 : 0)) % 4;
          bc = plank === 3 ? BARK[0] : plank === 0 ? BARK[3] : BARK[2];
          if (hash(Math.floor((vert ? gy : gx) / 4), vert ? gx >> 3 : gy >> 3, 90) < 0.15 && plank !== 3) bc = BARK[1];
        }
        put(gx, gy, bc);
      }
      // 手すりの柱（4点ごと）
      for (var k8 = 2; k8 < T; k8 += 6) {
        if (railA) put(vert ? tx * T + 1 : tx * T + k8, vert ? ty * T + k8 : ty * T + 1, BARK[0]);
        if (railB) put(vert ? tx * T + 14 : tx * T + k8, vert ? ty * T + k8 : ty * T + 14, BARK[0]);
      }
    }

    // ---------- 2b. 毒の沼（P。瘴気の森）：地面の上に、罠の毒の沼と同じ紫を重ねる。ふちは少し丸く、暗いふちどり ----------
    var isPoison = isK("poison");
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!isPoison(Math.floor(x / T), Math.floor(y / T)) && field(isPoison, x, y) < 0.3) continue;
      if (!inside(x, y, isPoison, 0.35, 51)) continue;
      var pg = get(x, y), pc = [Math.round(pg[0] * 0.25 + POISON[0] * 0.75), Math.round(pg[1] * 0.25 + POISON[1] * 0.75), Math.round(pg[2] * 0.25 + POISON[2] * 0.75)];
      if (edgeOf(x, y, isPoison, 0.35, 51)) pc = dark(pc, 0.55);
      else if (hash(x, y, 52) < 0.01) pc = [200, 154, 224];        // 小さな泡
      put(x, y, pc);
    }

    // ---------- 2c. 凍った湖（F。白銀の霊峰、2026-11-09）：歩ける氷。うす青の面に、ななめの光の筋と白いひび。ふちは雪が少しのる ----------
    var isIce = isK("ice");
    var hasIce = false;
    for (ty = 0; ty < h && !hasIce; ty++) for (tx = 0; tx < w; tx++) if (kind(tx, ty) === "ice") { hasIce = true; break; }
    if (hasIce) {
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        if (!inside(x, y, isIce, 0.35, 101)) continue;
        var ic;
        if (edgeOf(x, y, isIce, 0.35, 101)) ic = ICE[0];
        else if (!inside(x, y - 1, isIce, 0.35, 101) || !inside(x, y - 2, isIce, 0.35, 101)) ic = GRASS[1];   // 北の岸：雪の段のかげ
        else {
          var iv = dither(noise(x / 16, y / 10, 102) * 0.7 + noise(x / 5, y / 5, 103) * 0.3, x, y);
          ic = iv < 0.4 ? ICE[1] : iv < 0.78 ? ICE[2] : ICE[3];
          // ななめの光の筋（左上から右下へ）
          var band = ((x + y * 2) % 46 + 46) % 46;
          if (band < 2 && noise(x / 12, y / 12, 104) > 0.45) ic = ICE[4];
          else if (band < 4 && noise(x / 12, y / 12, 104) > 0.45) ic = ICE[3];
          // 白いひび：細い線のノイズ
          var cr = noise(x / 9, y / 9, 105);
          if (Math.abs(cr - 0.5) < 0.012) ic = ICE[4];
          else if (Math.abs(cr - 0.5) < 0.024 && hash(x, y, 106) < 0.5) ic = ICE[0];
          if (hash(x, y, 107) < 0.004) ic = ICE[4];
        }
        put(x, y, ic);
      }
    }

    // ---------- 3. 影（木・しげみ・がけの南と東の地面を暗く） ----------
    function solidKind(k3) { return k3 === "tree" || k3 === "forest" || k3 === "rock" || k3 === "lock" || k3 === "vine"; }
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      var k4 = kind(tx, ty);
      if (k4 !== "ground" && k4 !== "path" && k4 !== "tall") continue;
      // 木の影は、木のところで丸く落とす（ここでは、しげみとがけの影だけ）
      var ku = kind(tx, ty - 1), kl = kind(tx - 1, ty);
      var nUp = solidKind(ku) && ku !== "tree" && ku !== "rock", nLf = solidKind(kl) && kl !== "tree" && kl !== "rock";
      if (!nUp && !nLf) continue;
      for (var ly = 0; ly < T; ly++) for (var lx = 0; lx < T; lx++) {
        var x5 = tx * T + lx, y5 = ty * T + ly;
        var depthU = (ku === "forest" ? 5 : 3) + Math.round(noise(x5 / 4, ty, 8) * 3);
        if ((nUp && ly < depthU) || (nLf && lx < 1 + Math.round(noise(tx, y5 / 4, 9) * 2))) put(x5, y5, dark(get(x5, y5), 0.62));
      }
    }

    // ---------- 4. 草むら：タイルごとの丸をつなげた、でこぼこの形。暗い下地に草の束を立てる ----------
    var isTall = isK("tall");
    var tallM = new Uint8Array(W * H);
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isTall(tx, ty)) continue;
      // まわりも草むらなら大きな丸、はしのタイルは少し小さく（形にばらつき）
      var nb = (isTall(tx - 1, ty) ? 1 : 0) + (isTall(tx + 1, ty) ? 1 : 0) + (isTall(tx, ty - 1) ? 1 : 0) + (isTall(tx, ty + 1) ? 1 : 0);
      var ccx = tx * T + 8 + (hash(tx, ty, 50) - 0.5) * 5, ccy = ty * T + 8 + (hash(tx, ty, 51) - 0.5) * 5;
      var rad = (nb >= 3 ? 12 : 9.5) + hash(tx, ty, 52) * 2.5;
      for (y = Math.floor(ccy - rad - 2); y <= ccy + rad + 2; y++) for (x = Math.floor(ccx - rad - 2); x <= ccx + rad + 2; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        var kq = kind(Math.floor(x / T), Math.floor(y / T));
        if (kq !== "ground" && kq !== "tall" && kq !== "path") continue;   // 木や水の上にははみ出さない
        var ddx = x + 0.5 - ccx, ddy = (y + 0.5 - ccy) * 1.15;
        var rr = rad + (noise(x / 3, y / 3, 53) - 0.5) * 3;
        if (ddx * ddx + ddy * ddy <= rr * rr) tallM[y * W + x] = 1;
      }
    }
    function inTall(x6, y6) { return x6 >= 0 && y6 >= 0 && x6 < W && y6 < H && tallM[y6 * W + x6] === 1; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!inTall(x, y)) continue;
      var tv2 = noise(x / 8, y / 8, 31);
      var edge7 = !inTall(x - 1, y) || !inTall(x + 1, y) || !inTall(x, y - 1) || !inTall(x, y + 1);
      put(x, y, edge7 ? (inTall(x, y - 1) ? OUT : TALL[0]) : tv2 < 0.45 ? TALL[1] : TALL[2]);
    }
    var tufts = [];
    for (y = 0; y < H + 4; y += 4) for (x = (y / 4) % 2 ? 0 : 3; x < W; x += 5) {
      var jx = x + Math.floor(hash(x, y, 23) * 3) - 1, jy = y + Math.floor(hash(x, y, 24) * 2);
      if (inTall(jx, jy) && inTall(jx - 2, jy) && inTall(jx + 2, jy)) tufts.push([jx, jy, 1]);
      // 草むらのすぐ外にも、ときどき草の束
      else if (!inTall(jx, jy) && (inTall(jx, jy - 4) || inTall(jx - 4, jy) || inTall(jx + 4, jy)) && hash(jx, jy, 54) < 0.35) {
        var kq2 = kind(Math.floor(jx / T), Math.floor(jy / T));
        if (kq2 === "ground" || kq2 === "path") tufts.push([jx, jy, 0]);
      }
    }
    tufts.forEach(function (tf) {
      var lv2 = noise(tf[0] / 10, tf[1] / 10, 25);
      var hi = lv2 > 0.55 ? 4 : 3;
      var small = !tf[2];
      var blades = small ? [[-1, 2, -1], [0, 3, 0], [1, 2, 1]] : [[-2, 3, -1], [0, 5, 0], [2, 3, 1]];
      if (!small) { put(tf[0] - 1, tf[1] + 1, TALL[0]); put(tf[0], tf[1] + 1, TALL[0]); put(tf[0] + 1, tf[1] + 1, TALL[0]); }
      blades.forEach(function (bl) {
        for (var k6 = 0; k6 < bl[1]; k6++) {
          var bx2 = tf[0] + bl[0] + (k6 === bl[1] - 1 ? bl[2] : 0), by2 = tf[1] - k6;
          put(bx2, by2, k6 === bl[1] - 1 ? TALL[hi] : k6 > bl[1] / 2 ? TALL[hi - 1] : TALL[2]);
        }
        put(tf[0] + bl[0] + bl[2], tf[1] - bl[1], OUT);
      });
    });

    // ---------- 5. 岩のがけ（部屋の中の壁） ----------
    var isRock = isK("rock");
    var rockVis = new Uint8Array(W * H);   // 高台を描いた点（影をつけるため）
    // 高台：上は草の台地。タイルごとの丸をつなげて角を大きく丸める（岩のタイルの外へは出さない）。
    // 南のはしのタイルは、上3点が草で、その下が岩の面
    var platM = new Uint8Array(W * H);
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isRock(tx, ty)) continue;
      var nbR = (isRock(tx - 1, ty) ? 1 : 0) + (isRock(tx + 1, ty) ? 1 : 0) + (isRock(tx, ty - 1) ? 1 : 0) + (isRock(tx, ty + 1) ? 1 : 0);
      var radR = nbR >= 4 ? 13 : nbR === 3 ? 8.5 + hash(tx, ty, 75) * 3.5 : 9.5;
      // 角のタイルは、丸の中心を内側へずらして、角を大きく丸める
      var shR = nbR <= 2 ? 2.5 + hash(tx, ty, 76) * 2.5 : 0;
      var pcx = tx * T + 8 + ((isRock(tx + 1, ty) ? 1 : 0) - (isRock(tx - 1, ty) ? 1 : 0)) * shR + (hash(tx, ty, 77) - 0.5) * 3;
      var pcy = ty * T + 8 + ((isRock(tx, ty + 1) ? 1 : 0) - (isRock(tx, ty - 1) ? 1 : 0)) * shR + (hash(tx, ty, 78) - 0.5) * 3;
      if (nbR <= 2) radR = 9.5 + hash(tx, ty, 79) * 2;
      for (y = ty * T - T; y < ty * T + 2 * T; y++) for (x = tx * T - T; x < tx * T + 2 * T; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || !isRock(Math.floor(x / T), Math.floor(y / T))) continue;
        var ddx = x + 0.5 - pcx, ddy = y + 0.5 - pcy, rr = radR + (noise(x / 7, y / 7, 80) - 0.5) * 5 + (noise(x / 3, y / 3, 60) - 0.5) * 1.6;
        if (ddx * ddx + ddy * ddy <= rr * rr) platM[y * W + x] = 1;
      }
    }
    function plateau(gx, gy) {
      if (gx < 0 || gy < 0 || gx >= W || gy >= H) return false;
      var tx3 = Math.floor(gx / T), ty3 = Math.floor(gy / T);
      if (!isRock(tx3, ty3)) return false;
      if (!isRock(tx3, ty3 + 1) && gy >= rimY(gx, ty3)) return false;
      return platM[gy * W + gx] === 1;
    }
    // 南のふち（草と岩の面のさかい目）の高さ：ゆるく波打たせる
    // 横どなりの高台が下へ続いているタイル（でっぱり）は、ふちを下げて上の草を広くする（となりのタイルとはなめらかにつなぐ）
    function rimOff(tx3, ty3) {
      if (!isRock(tx3, ty3) || isRock(tx3, ty3 + 1)) return 0;
      return (isRock(tx3 - 1, ty3) && isRock(tx3 - 1, ty3 + 1)) || (isRock(tx3 + 1, ty3) && isRock(tx3 + 1, ty3 + 1)) ? 5 : 0;
    }
    function rimY(gx, ty3) {
      var u = (gx + 0.5) / T - 0.5, t0 = Math.floor(u), f = smooth(u - t0);
      var a = rimOff(t0, ty3), b = rimOff(t0 + 1, ty3);
      // となりが岩の面でないときは、そのタイルの値をそのまま使う
      if (!isRock(t0, ty3) || isRock(t0, ty3 + 1)) a = b;
      if (!isRock(t0 + 1, ty3) || isRock(t0 + 1, ty3 + 1)) b = a;
      return ty3 * T + 1 + Math.round(noise(gx / 7, ty3, 82) * 5 + a * (1 - f) + b * f);
    }
    // 岩の面がある列か（ふちの少し上の行で、台地が続いているか）
    function faceCol(gx, ty3) {
      if (gx < 0 || gx >= W || !isRock(Math.floor(gx / T), ty3) || isRock(Math.floor(gx / T), ty3 + 1)) return false;
      return platM[(ty3 * T + 1) * W + gx] === 1;
    }
    // 岩の面の下のはし（でこぼこ）
    function faceBottom(gx, ty3) { return rimY(gx, ty3) + 9 + Math.round(noise(gx / 6, ty3, 81) * 2 + noise(gx / 2.5, ty3, 61) * 1.5); }
    for (y = 0; y < H + T; y++) for (x = 0; x < W; x++) {
      var tx3 = Math.floor(x / T), ty3 = Math.floor(y / T);
      // 岩の面は、南のはしのタイルから下へ少しはみ出してよい
      var faceTy = isRock(tx3, ty3) && !isRock(tx3, ty3 + 1) ? ty3 : (isRock(tx3, ty3 - 1) && !isRock(tx3, ty3)) ? ty3 - 1 : -1;
      if (y >= H) break;
      var c4 = null;
      if (faceTy >= 0 && faceCol(x, faceTy) && y >= rimY(x, faceTy)) {
        // ---- 岩の面：丸い岩をつみ重ねた形。上のふちから草が垂れる ----
        // 両はしは、下のはしを丸く上げる（岩の面が丸みをおびて見える）
        var dL = 0, dR = 0;
        while (dL < 5 && faceCol(x - dL - 1, faceTy)) dL++;
        while (dR < 5 && faceCol(x + dR + 1, faceTy)) dR++;
        var endD = Math.min(dL, dR);
        var fb = faceBottom(x, faceTy) - (endD < 4 ? [4, 2, 1, 0][endD] : 0);
        if (y > fb) continue;
        var ly3 = y - rimY(x, faceTy) + 3;   // 3 が岩の面の上のはし（ふちに沿って石の段も波打つ）
        var left = !faceCol(x - 1, faceTy), right = !faceCol(x + 1, faceTy);
        // 岩のかたまり：行ごとに幅のちがう岩（4〜8点）をならべ、岩ごとにかげをつける
        var rowR = Math.floor((ly3 - 3) / 4), lyR = (ly3 - 3) % 4, cxR = 0, lxR = 0, wR = 6;
        var sx0 = (faceTy * 13 + rowR * 5) % 7, blk = Math.floor((x + sx0) / 24), pos = blk * 24;
        for (var st = 0; st < 8; st++) {
          wR = 4 + Math.floor(hash(blk * 8 + st, rowR + faceTy * 31, 62) * 5);
          if (pos + wR > blk * 24 + 24 || st === 7) wR = blk * 24 + 24 - pos;
          if (x + sx0 < pos + wR) { cxR = blk * 8 + st; lxR = x + sx0 - pos; break; }
          pos += wR;
        }
        var shadeR = 2;
        if (lxR === 0 || lyR === 3) shadeR = 0;               // すきま
        else if (lyR === 0 || lxR === 1) shadeR = 3;          // 光が当たる面
        else if (lxR === wR - 1) shadeR = 1;
        if (hash(cxR, rowR + faceTy * 7, 63) < 0.3 && shadeR === 2) shadeR = 1;
        if (hash(cxR, rowR + faceTy * 7, 63) > 0.85 && shadeR === 2) shadeR = 3;
        // 下ほど暗い
        if (ly3 > 9 && shadeR > 1) shadeR -= 1;
        if (dR < 3 && shadeR > 1) shadeR -= 1;           // 東のはしは暗い
        if (dL < 2 && shadeR > 0 && shadeR < 3) shadeR += 1;  // 西のはしは明るい
        c4 = ROCK[shadeR];
        if (y === fb || left || right || (y === fb - 1 && endD < 4 && hash(x, y, 74) < 0.5)) c4 = y === fb || left || right ? OUT : c4;
        // 草が垂れる
        var drip = Math.floor(hash(x, faceTy, 64) * 4) - 1;
        if (ly3 - 3 < drip) c4 = ly3 - 3 === drip - 1 ? GRASS[1] : GRASS[2];
        else if (ly3 - 3 === Math.max(0, drip)) c4 = ROCK[0];   // 草の下の影
        if (ly3 === 3 && !left && !right) c4 = drip > 0 ? GRASS[2] : OUT;
        put(x, y, snowy(c4)); rockVis[y * W + x] = 1;   // 垂れる草は、烈風の峰では雪
        // 下のはしに小石
        if (y === fb && hash(x, faceTy, 65) < 0.12) { put(x, y + 1, ROCK[2]); put(x + 1, y + 1, ROCK[1]); put(x, y + 2, OUT); }
        continue;
      }
      if (!isRock(tx3, ty3) || !plateau(x, y)) continue;
      // ---- 台地の上：地面と同じ点もようで、少し明るい ----
      var n8 = noise(x / 14, y / 14, 1) * 0.55 + noise(x / 4.5, y / 4.5, 2) * 0.45;
      var gv8 = dither(n8, x, y);
      c4 = gv8 < 0.3 ? GRASS[2] : gv8 < 0.72 ? GRASS[3] : GRASS[4];
      if (hash(x, y, 66) < 0.03) c4 = GRASS[4]; else if (hash(x, y - 1, 66) < 0.03) c4 = GRASS[1];
      var up = plateau(x, y - 1), lf = plateau(x - 1, y), rt = plateau(x + 1, y), dn = plateau(x, y + 1);
      if (!up || !lf || !rt || !dn) c4 = OUT;
      else if (!plateau(x, y - 2) || !plateau(x - 2, y)) c4 = GRASS[4];        // 北と西のふちは明るい
      else if (!plateau(x + 2, y)) c4 = GRASS[1];                              // 東のふちは暗い
      else if (!plateau(x, y + 2)) c4 = GRASS[2];
      put(x, y, snowy(c4)); rockVis[y * W + x] = 1;   // 烈風の峰では、がけの上は雪
    }
    // 高台の影：高台の形を右下へずらした形で、地面を暗くする
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (rockVis[y * W + x]) continue;
      var sx9 = x - 2, sy9 = y - 3;
      if (sx9 < 0 || sy9 < 0 || !rockVis[sy9 * W + sx9]) continue;
      var k9 = kind(Math.floor(x / T), Math.floor(y / T));
      if (k9 === "ground" || k9 === "path" || k9 === "tall" || k9 === "rock") put(x, y, dark(get(x, y), 0.62));
    }
    // 台地の上にも草の葉と花
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isRock(tx, ty)) continue;
      for (var s9 = 0; s9 < 2; s9++) {
        var px9 = tx * T + 2 + Math.floor(hash(tx, ty, 67 + s9) * 11), py9 = ty * T + 2 + Math.floor(hash(tx, ty, 69 + s9) * (isRock(tx, ty + 1) ? 12 : 1));
        if (!plateau(px9 - 1, py9) || !plateau(px9 + 3, py9 + 2) || !plateau(px9, py9 - 1)) continue;
        if (hash(tx, ty, 71 + s9) < 0.75) { put(px9, py9, GRASS[4]); put(px9 + 2, py9, GRASS[4]); put(px9 + 1, py9 + 1, GRASS[3]); put(px9, py9 + 1, GRASS[1]); put(px9 + 2, py9 + 1, GRASS[1]); }
        else { put(px9, py9, FLOWER[Math.floor(hash(tx, ty, 73) * 3)]); put(px9 + 1, py9 + 1, GRASS[1]); }
      }
    }

    // ---------- 6. 木と、森のしげみ ----------
    // 葉のかたまり：丸い葉の山をならべる。手前（下）の山ほど前。山ごとに左上が明るく、山の境目は暗い
    // 木の葉は、地面とは別の絵（帯）に描く。帯は「どの行の木か」で分け、キャラより前か後ろかを行で決める
    var over = new Uint8ClampedArray(W * H * 4), overBand = new Int16Array(W * H).fill(-99);
    function putOver(x, y, c, band) {
      if (x < 0 || y < 0 || x >= W || y >= H || !c) return;
      var i = (y * W + x) * 4; over[i] = c[0]; over[i + 1] = c[1]; over[i + 2] = c[2]; over[i + 3] = 255; overBand[y * W + x] = band;
    }
    function crowns(list, palette, bright) {
      list.sort(function (p1, p2) { return p1[1] - p2[1]; });
      var put = function (x, y, c) { putOver(x, y, c, list[own[y * W + x]][3]); };
      var own = new Int16Array(W * H).fill(-1);
      function o(ax, ay) { return ax < 0 || ay < 0 || ax >= W || ay >= H ? -2 : own[ay * W + ax]; }
      list.forEach(function (cr, idx) {
        var r = cr[2];
        for (var yy = Math.floor(cr[1] - r - 1); yy <= cr[1] + r + 1; yy++) for (var xx = Math.floor(cr[0] - r - 1); xx <= cr[0] + r + 1; xx++) {
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          var dx = xx + 0.5 - cr[0], dy = yy + 0.5 - cr[1];
          var rr = r + (noise(xx / 2.5, yy / 2.5, 27) - 0.5) * 2.2;
          if (dx * dx + dy * dy <= rr * rr) own[yy * W + xx] = idx;
        }
      });
      for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
        var me = own[yy * W + xx];
        if (me < 0) continue;
        var cr = list[me];
        var l1 = o(xx - 1, yy), r1 = o(xx + 1, yy), u1 = o(xx, yy - 1), d1 = o(xx, yy + 1);
        if (l1 === -1 || r1 === -1 || u1 === -1 || d1 === -1) { put(xx, yy, OUT); continue; }
        // 前の山との境目 → 暗い
        if (d1 > me || r1 > me) { put(xx, yy, palette[0]); continue; }
        var dx = (xx + 0.5 - cr[0]) / cr[2], dy = (yy + 0.5 - cr[1]) / cr[2];
        var lit = -dx * 0.5 - dy * 0.85 + bright;
        var gx3 = ((xx + (Math.floor(yy / 3) % 2) * 2) % 4), gy3 = yy % 3;
        if (gx3 === 0 && gy3 === 0) lit += 0.35; else if (gx3 === 2 && gy3 === 2) lit -= 0.3;
        var li = lit > 0.55 ? 4 : lit > 0.15 ? 3 : lit > -0.35 ? 2 : 1;
        put(xx, yy, palette[li]);
      }
    }
    // みき（木のかたまりの下のはし）
    var isTree = isK("tree");
    var treeCrowns = [];
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isTree(tx, ty)) continue;
      var jx2 = (hash(tx, ty, 28) - 0.5) * 3, jy2 = (hash(tx, ty, 29) - 0.5) * 2;
      // 瘴気の森：木の4割くらいは枯れた木（葉がなく、枝だけ）。まわりも木の、かたまりの中の木は葉のまま
      var dead = WITHER && hash(tx, ty, 77) < 0.42 && !(isTree(tx, ty - 1) && isTree(tx, ty + 1)) && !isTree(tx, ty + 1);
      if (dead) {
        for (y = 0; y < DEAD_TREE.length; y++) for (x = 0; x < 16; x++) {
          var dch = DEAD_TREE[y].charAt(x);
          if (dch === ".") continue;
          putOver(tx * T + x, ty * T - 8 + y, dch === "A" ? OUT : BARK[+dch], ty);
        }
      } else treeCrowns.push([tx * T + 8 + jx2, ty * T + 2 + jy2, 9, ty]);
      if (isTree(tx, ty + 1)) continue;
      if (isTree(tx - 1, ty) && !isTree(tx - 1, ty + 1) && (tx % 2 === 1) && isTree(tx + 1, ty)) continue;
      // 木の影：根もとに丸く
      var scx = tx * T + 9, scy = ty * T + 15;
      for (y = scy - 4; y <= scy + 4; y++) for (x = scx - 10; x <= scx + 10; x++) {
        var ex = (x + 0.5 - scx) / 10, ey = (y + 0.5 - scy) / 3.6;
        if (ex * ex + ey * ey > 1 || x < 0 || y < 0 || x >= W || y >= H) continue;
        var ks = kind(Math.floor(x / T), Math.floor(y / T));
        if (ks === "ground" || ks === "path" || ks === "tall" || ks === "tree") put(x, y, dark(get(x, y), 0.6));
      }
      // みきと根（根は左右に広がって、地面にもぐる）
      var TRUNK = ["..A3221A..", "..A3221A..", "..A3221A..", "..A3221A..", ".A332211A.", "A13A2211A.", "AA.A21A1AA", "....AA.A.."];
      var bx = tx * T + 3, by = ty * T + 8;
      for (y = 0; y < TRUNK.length; y++) for (x = 0; x < 10; x++) {
        var ch2 = TRUNK[y].charAt(x);
        if (ch2 === ".") continue;
        put(bx + x, by + y, ch2 === "A" ? OUT : BARK[+ch2]);
      }
      // 根もとの草
      [[bx + 1, by + 7], [bx + 6, by + 8], [bx + 9, by + 7]].forEach(function (g2) {
        put(g2[0], g2[1], GRASS[4]); put(g2[0], g2[1] + 1, GRASS[2]);
      });
    }
    // 森のしげみ（部屋のまわり）：部屋に面した南のはしには、みきが並んで見える
    var isForest = function (tx5, ty5) { var k5 = kind(tx5, ty5); return k5 === "forest" || k5 === "lock" || k5 === "vine"; };
    var forestCrowns = [], witherCrowns = [];
    for (ty = -1; ty <= h; ty++) for (tx = -1; tx <= w; tx++) {
      if (kind(tx, ty) !== "forest") continue;
      var southOpen = ty + 1 < h && ty >= 0 && !isForest(tx, ty + 1);
      if (southOpen) {
        // 葉の下に見える、しげみの奥（暗い）と、みき。下のはしはでこぼこ
        for (x = 0; x < T; x++) {
          var gx4 = tx * T + x, tr = (gx4 + 3) % 8, trunkNo = Math.floor((gx4 + 3) / 8);
          var isTr = tr <= 4;
          var bottom = isTr ? 13 + Math.floor(hash(trunkNo, ty, 36) * 3) : 10 + Math.round(noise(gx4 / 3, ty, 37) * 3);
          for (y = 7; y <= bottom && y < T + 1; y++) {
            var cc2 = isTr ? (tr === 0 || tr === 4 ? OUT : BARK[tr === 1 ? 3 : tr === 2 ? 2 : 1]) : LEAF[0];
            if (y === bottom) cc2 = OUT;
            put(gx4, ty * T + y, cc2);
          }
          // 根もとが少し広がる
          if (isTr && (tr === 0 || tr === 4)) { put(gx4 + (tr === 0 ? -1 : 1), ty * T + bottom, OUT); put(gx4 + (tr === 0 ? -1 : 1), ty * T + bottom - 1, BARK[1]); }
        }
      }
      for (var q = 0; q < 2; q++) {
        var fx2 = tx * T + 4 + q * 8 + (hash(tx, ty, 30 + q) - 0.5) * 3, fy2 = ty * T + (southOpen ? 2 : 6) + (hash(tx, ty, 32 + q) - 0.5) * 4;
        (WITHER && hash(tx, ty, 78 + q) < 0.3 ? witherCrowns : forestCrowns).push([fx2, fy2, 7.5 + hash(tx, ty, 34 + q) * 2, ty]);
      }
    }
    if (witherCrowns.length) crowns(witherCrowns, WITHER, -0.25);   // 瘴気の森：しげみに、枯れかけの葉をまぜる
    crowns(forestCrowns, LEAF, -0.25);
    crowns(treeCrowns, LEAF, 0.05);

    // ---------- 6b. 崩れた石柱（I。原生の秘境、2026-10-25） ----------
    // 1つだけの I：折れて立っている柱（台座の上に、みぞのある柱。上のはしはぎざぎざに折れている）。
    //   柱は木の葉と同じ帯（その行）に描く。キャラが柱の後ろ（北）にいるときは、柱がキャラの前に見える。
    // 横に2つ以上ならぶ I：たおれた柱（横に寝た円柱。輪切りの石のつなぎ目があり、左のはしは切り口、右のはしは折れ口）。
    // どちらも苔（GRASS の色）が少しついていて、まわりに小石がちらばる。
    var isPillar = function (tx6, ty6) { return kind(tx6, ty6) === "pillar"; };
    function moss(x7, y7, s7) { return hash(x7, y7, s7) < 0.5 ? GRASS[3] : GRASS[2]; }
    function pebbles(tx7, ty7, n7) {
      for (var q7 = 0; q7 < n7; q7++) {
        var px7 = tx7 * T + Math.floor(hash(tx7, ty7, 120 + q7) * 20) - 2, py7 = ty7 * T + 12 + Math.floor(hash(tx7, ty7, 124 + q7) * 6);
        var k7 = kind(Math.floor(px7 / T), Math.floor(py7 / T));
        if (k7 !== "ground" && k7 !== "path" && k7 !== "tall") continue;
        put(px7, py7, ROCK[3]); put(px7 + 1, py7, ROCK[2]); put(px7, py7 + 1, ROCK[1]); put(px7 + 1, py7 + 1, OUT);
      }
    }
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      if (!isPillar(tx, ty)) continue;
      var runL = isPillar(tx - 1, ty), runR = isPillar(tx + 1, ty);
      if (runL || runR) {
        if (runL) continue;   // たおれた柱は、左はしのタイルからまとめて描く
        var tx8 = tx; while (isPillar(tx8 + 1, ty)) tx8++;
        var x0p = tx * T + 1, x1p = tx8 * T + 14, top8 = ty * T + 3, bot8 = ty * T + 13;
        // 影（下に1〜2点）
        for (x = x0p + 1; x <= x1p + 1; x++) for (y = bot8 + 1; y <= bot8 + 2; y++) if (y < H) put(x, y, dark(get(x, y), 0.55));
        for (x = x0p; x <= x1p; x++) {
          // 右のはしは折れ口（列ごとに上と下が少し欠ける）
          var brk = x1p - x < 3 ? Math.floor(hash(x, ty, 130) * 4) : 0;
          for (y = top8 + brk; y <= bot8 - (x1p - x < 2 ? Math.floor(hash(x, ty, 131) * 3) : 0); y++) {
            var ly8 = y - top8, c8;
            if (y === top8 + brk || y === bot8 || x === x0p || x === x1p) c8 = OUT;
            else c8 = ly8 <= 1 ? ROCK[4] : ly8 <= 3 ? ROCK[3] : ly8 <= 6 ? ROCK[2] : ly8 <= 8 ? ROCK[1] : ROCK[0];
            // 輪切りの石のつなぎ目（14点ごと）
            if ((x - x0p) % 14 === 13 && y > top8 + brk && y < bot8) c8 = ROCK[0];
            // 左のはしは切り口（丸い面が見える）
            if (x - x0p >= 1 && x - x0p <= 3 && y > top8 && y < bot8) c8 = x - x0p === 3 ? ROCK[1] : ROCK[3];
            // 上の面に苔
            if (ly8 >= 1 && ly8 <= 3 && x !== x0p && x !== x1p && noise(x / 3, ty, 132) > 0.62) c8 = moss(x, y, 133);
            // ひび
            if (hash(x, y, 134) < 0.025 && ly8 > 1 && ly8 < 9) c8 = ROCK[0];
            put(x, y, c8);
          }
        }
        pebbles(tx8, ty, 2);
        continue;
      }
      // 立っている柱：台座（はば14）＋柱（はば10）。高さは柱ごとに 14〜26 点
      var bx8 = tx * T + 1, base8 = ty * T + 15, shaftH = 14 + Math.floor(hash(tx, ty, 140) * 13);
      var sx8 = bx8 + 2, top9 = base8 - 4 - shaftH;
      // 影（右下へ、地面を暗く）
      for (y = base8 - 2; y <= base8 + 2; y++) for (x = bx8 + 2; x <= bx8 + 17; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        var ks8 = kind(Math.floor(x / T), Math.floor(y / T));
        if (ks8 === "ground" || ks8 === "path" || ks8 === "tall" || ks8 === "pillar") put(x, y, dark(get(x, y), 0.6));
      }
      // 台座（下の4点）：上の面が明るい
      for (y = base8 - 3; y <= base8; y++) for (x = bx8; x <= bx8 + 13; x++) {
        var cb = y === base8 || x === bx8 || x === bx8 + 13 ? OUT : y === base8 - 3 ? ROCK[4] : y === base8 - 2 ? ROCK[3] : ROCK[1];
        if (y === base8 - 3 && (x === bx8 || x === bx8 + 13)) continue;   // 角を丸く
        if (cb !== OUT && hash(x, y, 141) < 0.18) cb = moss(x, y, 142);
        putOver(x, y, cb, ty);
      }
      // 柱：左が明るく右が暗い。みぞ（3本）。上のはしはぎざぎざに折れている
      for (x = 0; x < 10; x++) {
        var jag = Math.floor(hash(tx * 10 + x, ty, 143) * 4) + (x > 5 ? 1 : 0);
        for (y = top9 + jag; y <= base8 - 4; y++) {
          var c9;
          if (x === 0 || x === 9 || y === top9 + jag) c9 = OUT;
          else if (y === top9 + jag + 1) c9 = ROCK[4];                      // 折れ口の面
          else c9 = x <= 2 ? ROCK[3] : x <= 5 ? ROCK[2] : x <= 7 ? ROCK[1] : ROCK[0];
          if ((x === 3 || x === 6) && y > top9 + jag + 1) c9 = ROCK[x === 3 ? 1 : 0];   // みぞ
          // 下ほど苔が多い。ところどころ、ひび
          var mossK = (y - top9) / (base8 - top9);
          if (c9 !== OUT && y > top9 + jag + 1 && noise((sx8 + x) / 2.5, y / 3, 144) + mossK * 0.35 > 0.88) c9 = moss(x, y, 145);
          if (c9 !== OUT && hash(sx8 + x, y, 146) < 0.03) c9 = ROCK[0];
          putOver(sx8 + x, y, c9, ty);
        }
      }
      pebbles(tx, ty, 2 + Math.floor(hash(tx, ty, 147) * 2));
    }

    // ---------- 6c. 水晶のかたまり（K。水晶の鍾乳洞、2026-11-14） ----------
    // 1マスに、とがった水晶の柱を3〜4本（まんなかがいちばん高い）。色はかたまりごとに青（CRYSTAL）か紫（CRYSTAL2）。
    // 左の面が明るく右の面が暗い。左のふちに白い光の線。柱は木の葉と同じ帯に描く（キャラが後ろにいると、水晶が前に見える）。
    // まわりの床（半径 22 点）は、水晶の色でうすく光る（洞くつの明かり）
    var isCry = function (tx9, ty9) { return kind(tx9, ty9) === "crystal"; };
    function mix(c, g, k) { return [Math.round(c[0] + (g[0] - c[0]) * k), Math.round(c[1] + (g[1] - c[1]) * k), Math.round(c[2] + (g[2] - c[2]) * k)]; }
    var cryList = [];
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) if (isCry(tx, ty)) cryList.push([tx, ty]);
    // 床の光（先に全部の水晶の分を描いてから、柱を描く）
    cryList.forEach(function (q) {
      var CP = hash(q[0], q[1], 150) < 0.6 ? CRYSTAL : CRYSTAL2, gcx = q[0] * T + 8, gcy = q[1] * T + 11;
      for (var yy = gcy - 22; yy <= gcy + 22; yy++) for (var xx = gcx - 22; xx <= gcx + 22; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        var kg = kind(Math.floor(xx / T), Math.floor(yy / T));
        if (kg !== "ground" && kg !== "path" && kg !== "tall" && kg !== "crystal") continue;
        var dd9 = Math.sqrt((xx - gcx) * (xx - gcx) + (yy - gcy) * (yy - gcy) * 1.6) / 22;
        if (dd9 >= 1) continue;
        var kk9 = dither((1 - dd9) * 0.75, xx, yy);
        if (kk9 > 0.2) put(xx, yy, mix(get(xx, yy), CP[kk9 > 0.55 ? 2 : 1], kk9 > 0.55 ? 0.45 : 0.28));
      }
    });
    cryList.forEach(function (q) {
      var qx = q[0], qy = q[1], CP = hash(qx, qy, 150) < 0.6 ? CRYSTAL : CRYSTAL2;
      var baseY = qy * T + 15, n9 = 3 + (hash(qx, qy, 151) < 0.5 ? 1 : 0);
      // 柱：dx（まんなかからのずれ）・高さ・はば・かたむき。まんなかの柱を最後に描く（いちばん前）
      var spikes = [];
      for (var k9 = 0; k9 < n9; k9++) {
        var side = k9 === n9 - 1 ? 0 : (k9 % 2 ? 1 : -1) * (3 + Math.floor(hash(qx, qy, 152 + k9) * 3));
        spikes.push({ dx: side, hgt: (side === 0 ? 22 : 13) + Math.floor(hash(qx, qy, 156 + k9) * 7), wid: side === 0 ? 7 : 5, lean: side * 0.1 });
      }
      // 根もとの影
      for (var sy9 = baseY - 1; sy9 <= baseY + 1; sy9++) for (var sx9 = qx * T; sx9 <= qx * T + 17; sx9++) if (sx9 < W && sy9 < H) put(sx9, sy9, dark(get(sx9, sy9), 0.6));
      spikes.forEach(function (sp) {
        var cx9 = qx * T + 8 + sp.dx;
        for (var yy = 0; yy < sp.hgt; yy++) {
          var gy9 = baseY - yy, tipK = (sp.hgt - yy) / 5;               // 先の5点はとがる
          var half = Math.max(0, Math.min(sp.wid / 2, tipK * sp.wid / 2));
          var mid = cx9 + sp.lean * yy;
          var x0 = Math.round(mid - half), x1 = Math.round(mid + half);
          for (var xx = x0 - 1; xx <= x1 + 1; xx++) {
            var c9;
            if (xx < x0 || xx > x1) c9 = CP[0];                                  // ふち
            else {
              var f9 = x1 > x0 ? (xx - x0) / (x1 - x0) : 0.5;
              c9 = f9 < 0.25 ? CP[4] : f9 < 0.5 ? CP[3] : f9 < 0.75 ? CP[2] : CP[1];
              if (f9 >= 0.25 && f9 < 0.5 && (gy9 + xx) % 7 === 0) c9 = CP[4];    // 中の光
            }
            putOver(xx, gy9, c9, qy);
          }
          if (yy === sp.hgt - 1) putOver(Math.round(mid), gy9 - 1, CP[0], qy);
        }
      });
      // きらりと光る点
      putOver(qx * T + 7, baseY - 14 - Math.floor(hash(qx, qy, 160) * 4), CP[4], qy);
    });

    // ---------- 7. 鍵のかかった扉と、つる ----------
    for (ty = 0; ty < h; ty++) for (tx = 0; tx < w; tx++) {
      var t7 = tile(tx, ty);
      if (t7 === "L") {
        for (y = 0; y < T; y++) for (x = 0; x < T; x++) {
          var lc = (x % 5 === 0) ? BARK[0] : x % 5 === 1 ? BARK[3] : BARK[2];
          if (y === 3 || y === 12) lc = BARK[0];
          if (y === 2 || y === 11) lc = BARK[1];
          if (y === 0 || y === T - 1) lc = OUT;
          put(tx * T + x, ty * T + y, lc);
        }
        // まんなかの扉なら錠をつける
        if (tile(tx - 1, ty) === "L" && tile(tx + 1, ty) === "L" || tile(tx, ty - 1) === "L" && tile(tx, ty + 1) === "L") {
          var ox = tx * T + 5, oy = ty * T + 5;
          for (y = 0; y < 6; y++) for (x = 0; x < 6; x++) put(ox + x, oy + y, x === 0 || y === 0 ? GOLD[2] : x === 5 || y === 5 ? GOLD[0] : GOLD[1]);
          put(ox + 2, oy + 2, OUT); put(ox + 3, oy + 2, OUT); put(ox + 2, oy + 3, OUT); put(ox + 2, oy + 4, OUT);
        }
      }
      if (t7 === "V") {
        for (y = 0; y < T; y++) for (x = 0; x < T; x++) {
          var a = Math.sin((x + tx * T) * 0.55 + y * 0.35) + Math.sin((x + tx * T) * 0.3 - y * 0.6 + 2);
          var vc = a > 1.0 ? VINE[3] : a > 0.3 ? VINE[2] : a > -0.6 ? VINE[1] : VINE[0];
          if (Math.abs(a - 0.3) < 0.08) vc = OUT;
          if (hash(x + tx * T, y + ty * T, 16) < 0.02) vc = FLOWER[2];
          put(tx * T + x, ty * T + y, vc);
        }
      }
    }

    // 魔王城の部屋（room.dark。2026-11-21）：もとのダンジョンの絵を、魔王の力でむらさきがかった暗い色にする（地面も木の葉の帯も）
    if (room.dark) { duskify(D); duskify(over); }
    // 魔王城のかべ（2026-12-03）：魔王の階（castle）はすべてのかべ、ほかの階（dark）は部屋のまわりのかべを、城の黒い石かべにする
    if (THEME === "castle" || room.dark) castleWalls(THEME === "castle" ? function (tx, ty) { return tile(tx, ty) === "#"; } : function (tx, ty) { return !!outer[tx + "," + ty]; });
    function castleWalls(isWall) {
      function wall(tx, ty) { return tx < 0 || ty < 0 || tx >= w || ty >= h ? true : isWall(tx, ty); }
      var TOP = hex("#0a060e"), TOPB = hex("#150e1c"), FACE = hex("#2e2240"), FACEH = hex("#3e2e54"), MORT = hex("#140c1c"), BASE = hex("#07040b"), LEDGE = hex("#4a3a60");
      for (var cty = 0; cty < h; cty++) for (var ctx2 = 0; ctx2 < w; ctx2++) {
        if (!wall(ctx2, cty)) continue;
        var face = !wall(ctx2, cty + 1);
        for (var ly = 0; ly < T; ly++) for (var lx = 0; lx < T; lx++) {
          var gx = ctx2 * T + lx, gy = cty * T + ly, n8 = Math.floor(gy / 8), off = (n8 % 2) ? 0 : 12;
          var bx = ((gx - off) % 24 + 24) % 24, by = gy % 8, mortar = bx === 23 || by === 7, col;
          if (!face) col = mortar ? TOP : TOPB;   // かべの上：部屋の外と同じ、暗いれんが
          else if (ly >= T - 2) col = BASE;       // かべの足もとの影
          else if (ly === 0) col = LEDGE;         // かべの上のふち
          else col = mortar ? MORT : (by === 0 || bx === 0 ? FACEH : FACE);   // かべの面：少し明るいれんが（上と左のふちが明るい）
          put(gx, gy, col);
          overBand[gy * W + gx] = -99;   // かべの上に木の葉は重ねない
        }
        // かべの面に、ところどころ、むらさきの火のたいまつ
        if (face && ctx2 % 4 === 2 && hash(ctx2, cty, 77) < 0.6) {
          var fx = ctx2 * T + 7, fy = cty * T + 4;
          put(fx, fy + 6, BASE); put(fx + 1, fy + 6, BASE); put(fx, fy + 5, hex("#6a5a40")); put(fx + 1, fy + 5, hex("#8a7450"));
          put(fx, fy + 4, hex("#7a52a8")); put(fx + 1, fy + 4, hex("#7a52a8")); put(fx, fy + 3, hex("#c89ae0")); put(fx + 1, fy + 3, hex("#f0d8ff")); put(fx + 1, fy + 2, hex("#c89ae0")); put(fx, fy + 2, hex("#7a52a8")); put(fx + 1, fy + 1, hex("#7a52a8"));
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    // 木の葉の帯を、行ごとに別の絵にする
    var bands = [], byRow = {};
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var bnd = overBand[y * W + x];
      if (bnd === -99) continue;
      var bb = byRow[bnd];
      if (!bb) bb = byRow[bnd] = { row: bnd, y0: y, y1: y };
      if (y > bb.y1) bb.y1 = y;
    }
    Object.keys(byRow).forEach(function (kb) {
      var bb = byRow[kb], bh = bb.y1 - bb.y0 + 1;
      var bc = document.createElement("canvas"); bc.width = W; bc.height = bh;
      var bctx = bc.getContext("2d"), bimg = bctx.createImageData(W, bh), BD = bimg.data;
      for (var yy = 0; yy < bh; yy++) for (var xx = 0; xx < W; xx++) {
        var gi = (bb.y0 + yy) * W + xx;
        if (overBand[gi] !== bb.row) continue;
        var si = gi * 4, di = (yy * W + xx) * 4;
        BD[di] = over[si]; BD[di + 1] = over[si + 1]; BD[di + 2] = over[si + 2]; BD[di + 3] = 255;
      }
      bctx.putImageData(bimg, 0, 0);
      bands.push({ base: (bb.row + 1) * T, y0: bb.y0, canvas: bc });
    });
    bands.sort(function (a2, b2) { return a2.base - b2.base; });
    return { ground: cv, bands: bands };
  }

  // むらさきがかった暗い色にする（もとの色は残して暗くし、赤と青を少し足す。もとの場所だとわかるように）
  function duskify(A) {
    for (var i = 0; i < A.length; i += 4) {
      A[i] = Math.round(A[i] * 0.6 + 14);
      A[i + 1] = Math.round(A[i + 1] * 0.58 + 4);
      A[i + 2] = Math.round(A[i + 2] * 0.64 + 32);
    }
  }
  // 部屋ごとに覚えておく（扉を開けるなどでタイルが変わったら、描き直す）。{ ground：地面の絵, bands：木の葉の帯 }
  function canvasFor(room) {
    var ver = room.ver || 0;
    if (!room._tilesCanvas || room._tilesVer !== ver) { room._tilesCanvas = render(room); room._tilesVer = ver; }
    return room._tilesCanvas;
  }

  return { canvasFor: canvasFor, render: render };
})();
