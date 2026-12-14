// 数字の定義（たたき台 docs/draft.md から）。遊んでみて直すときは、まずここの数字を変える。
// 段階3：基本職5つ・武器・防具・スキル35・森の敵4種。
var GameData = (function () {
  // 属性の名前（表示用）
  // 弱点の倍率は ×1.3（2026-11-06 保護者と決定。前は ×1.5。ダメージの式で防御がほとんど引かれず、ふつうの攻撃の属性は武器で決まるので、
  //   弱点の合う武器だけでずっと1.5倍になり強すぎた）。「少し弱点」は ×1.25 のまま
  var ELEMENTS = { slash: "斬", pierce: "刺", strike: "打", fire: "火", water: "水", grass: "草", dark: "闇", light: "光", none: "なし" };   // 闇は 2026-10-19 に足した（黒魔道士）。光は 2026-10-20（聖騎士）。今は光が弱点の敵はいない

  // 武器（ノーマル・アイテムレベル1）。reach＝届く距離（ドット）、arc＝ふりの広さ（左右それぞれのラジアン）
  // shot：ふつうの攻撃が飛ぶもの（弓の矢、魔術師の系統の杖の魔法弾）
  // power：ふつうの攻撃の「1回の強さ」の倍率（2026-10-17 決定）。近い武器ほど1秒あたりのダメージが強く、遠い武器ほど弱い
  //   （レベルが上がるとダメージは能力でほぼ決まるので、間かくの長い大剣・斧が弱く、離れて戦える職と差がなかったため）
  var WEAPONS = {
    // item＝拾う・買う装備の名前（最初の地方。R以上は名前のあとに〈R〉〈SR〉〈UR〉がつく）、starter＝はじめから持っている武器の名前（2026-10-18 決定）
    sword:      { name: "剣",   item: "銅の剣",   starter: "古い剣", element: "slash",  patk: 8,  matk: 0, wait: 0.6, power: 1.0,  reach: 18, arc: 1.05 },
    greatsword: { name: "大剣", item: "銅の大剣", element: "slash",  patk: 13, matk: 0, wait: 1.0, power: 1.65, reach: 22, arc: 1.4, windup: 0.15, recover: 0.3 },   // windup：振る前のため、recover：振ったあとの動けない時間（2026-10-27 保護者の希望で、0.45秒のためを前と後ろに分けた）
    axe:        { name: "斧",   item: "銅の斧",   element: "slash",  patk: 11, matk: 0, wait: 0.9, power: 1.5,  reach: 20, arc: 1.3, windup: 0.08, recover: 0.17 },
    bow:        { name: "弓",   item: "木の弓",   starter: "古い弓", element: "pierce", patk: 9,  matk: 0, wait: 1.1, power: 0.85, shot: { speed: 170, range: 150, stat: "p" } },
    // 槍（2026-10-19。騎士の武器）：細く長く届く突き。刺
    // thrust：斬らずに突く。いちばん近い敵の方を向いてから、まっすぐ突く（2026-10-21 保護者の希望）
    spear:      { name: "槍",   item: "銅の槍",   starter: "古い槍", element: "pierce", patk: 10, matk: 0, wait: 0.75, power: 1.25, reach: 28, arc: 0.45, thrust: true },
    fist:       { name: "拳",   item: "革のこて", starter: "古いこて", element: "strike", patk: 6,  matk: 0, wait: 0.4, power: 0.7,  reach: 14, arc: 0.9 },
    // 杖：魔術師の系統の職なら魔法弾（魔攻・属性なし・中距離・倍率0.9・待ち1.0秒）、それ以外の職は近くをたたく（物攻・打・倍率1.15・待ち0.7秒）
    // 弓と魔法弾の待ち時間は 2026-10-18 保護者と決定（弓 0.8→1.1秒、魔法弾 0.7→1.0秒）
    staff:      { name: "杖",   item: "かしの杖", starter: "古い杖", element: "strike", patk: 4,  matk: 8, wait: 0.7, power: 1.15, reach: 16, arc: 1.0,
                  boltFor: "mage", bolt: { speed: 140, range: 90, stat: "m", element: "none", power: 0.9, wait: 1.0 } }
  };

  // 防具（ノーマル・アイテムレベル1）。宝箱・お店・鍛冶屋で手に入るもの（2026-10-17 案H：重装備は物理に、魔法装備は魔法に強い）
  var ARMORS = {
    heavy: { name: "重装備", item: "銅のよろい", pdef: 4, mdef: 1 },
    light: { name: "軽装備", item: "革の服", pdef: 3, mdef: 2 },
    magic: { name: "魔法装備", item: "布のローブ", pdef: 2, mdef: 4 }
  };
  // はじめから持っている防具：ふつうの防具より弱い（はじめの手ごたえ「約20回当たると倒れる」を保つため）
  var STARTER_ARMORS = {
    heavy: { name: "古いよろい", pdef: 3, mdef: 0 },
    light: { name: "古い服", pdef: 2, mdef: 1 },
    magic: { name: "古いローブ", pdef: 1, mdef: 3 }
  };

  // 職業。line＝系統（上級職ができたら、ここに上級職の名前を足す）
  var JOBS = {
    warrior: { name: "戦士",   weapons: ["sword", "greatsword", "axe"], armor: "heavy", color: "#5aa9ff",
               growth: { str: 2.0, vit: 2.0, mag: 0.5, int: 0.5 } },
    mage:    { name: "魔術師", weapons: ["staff"], armor: "magic", color: "#b48cf0",
               growth: { str: 0.5, vit: 1.0, mag: 2.0, int: 1.5 } },
    hunter:  { name: "狩人",   weapons: ["bow"], armor: "light", color: "#6fd08c",
               growth: { str: 1.5, vit: 1.5, mag: 1.0, int: 1.0 } },
    fighter: { name: "武術家", weapons: ["fist"], armor: "light", color: "#ff9a4d",
               growth: { str: 2.0, vit: 1.5, mag: 0.5, int: 1.0 } },
    priest:  { name: "僧侶",   weapons: ["staff"], armor: "magic", color: "#f2e6a0",
               growth: { str: 1.0, vit: 1.5, mag: 1.5, int: 1.0 } },
    // 一本道の上級職（2026-10-19）。tier：1 基本職・2 上級職。from：もとの職。伸び方は基本職より少しよい
    knight:    { name: "騎士",       weapons: ["spear", "sword"], armor: "heavy", color: "#c8ccd4", tier: 2, from: "warrior",
                 growth: { str: 2.0, vit: 2.5, mag: 0.5, int: 0.5 } },
    blackmage: { name: "黒魔道士",   weapons: ["staff"], armor: "magic", color: "#8a2a4a", tier: 2, from: "mage",
                 growth: { str: 0.5, vit: 1.0, mag: 2.5, int: 1.5 } },
    sniper:    { name: "スナイパー", weapons: ["bow"], armor: "light", color: "#9a7a50", tier: 2, from: "hunter",
                 growth: { str: 2.0, vit: 1.5, mag: 1.0, int: 1.0 } },
    monk:      { name: "修行僧",     weapons: ["fist"], armor: "light", color: "#d04648", tier: 2, from: "fighter",
                 growth: { str: 2.0, vit: 2.0, mag: 0.5, int: 1.5 } },
    whitemage: { name: "白魔道士",   weapons: ["staff"], armor: "magic", color: "#ffffff", tier: 2, from: "priest",
                 growth: { str: 1.0, vit: 1.5, mag: 2.0, int: 1.5 } },
    // 組み合わせの上級職（2026-10-20 保護者と決定）。from2：2つ目のもとの職
    magicknight: { name: "魔法剣士", weapons: ["sword", "greatsword"], armor: "heavy", color: "#7a5ad0", tier: 2, from: "warrior", from2: "mage",
                   growth: { str: 2.0, vit: 1.5, mag: 2.0, int: 1.0 } },
    ninja:       { name: "忍者",     weapons: ["sword", "greatsword", "axe", "spear", "bow", "fist", "staff"], armor: "light", color: "#4a4a5a", tier: 2, from: "warrior", from2: "hunter",
                   growth: { str: 2.0, vit: 1.5, mag: 1.0, int: 1.5 } },
    gladiator:   { name: "剣闘士",   weapons: ["sword", "axe"], armor: "light",   // 2026-10-26：重装備→軽装備（保護者。絵がはだかの胸なので）
                 color: "#c8643a", tier: 2, from: "warrior", from2: "fighter",
                   growth: { str: 2.5, vit: 2.0, mag: 0.5, int: 0.5 } },
    paladin:     { name: "聖騎士",   weapons: ["spear"], armor: "heavy", color: "#e8e0b0", tier: 2, from: "warrior", from2: "priest",
                   growth: { str: 1.5, vit: 2.5, mag: 1.5, int: 1.0 } },
    sage:        { name: "賢者",     weapons: ["staff"], armor: "magic", color: "#4ec0a0", tier: 2, from: "mage", from2: "priest",
                   growth: { str: 0.5, vit: 1.0, mag: 2.5, int: 2.0 } },
    // 魔物使い（2026-10-26 保護者と決定）：狩人＋魔術師。弓と杖／軽装備。たおしたダンジョンの主を呼んで、大技を使わせる
    tamer:       { name: "魔物使い", weapons: ["bow", "staff"], armor: "light", color: "#5c8a6a", tier: 2, from: "hunter", from2: "mage",
                   growth: { str: 1.5, vit: 1.0, mag: 2.0, int: 2.0 } },
    // 最上級職（2026-11-16 暫定で作った。名前・武器は 2026-11-08 保護者の表、スキルは 2026-11-15 の案）。tier 3。伸び方は上級職より少しよい。
    // 絵は 2026-11-10 の試作（保護者の手直し待ち）。なるには、もとの上級職を★7 と地方2のクリア（2026-11-03 決定）
    knightking:  { name: "騎士王",             weapons: ["greatsword"], armor: "heavy", color: "#ffd75a", tier: 3, from: "knight",
                   growth: { str: 2.5, vit: 2.5, mag: 1.0, int: 1.0 } },
    archmage:    { name: "大魔導師",           weapons: ["staff"], armor: "magic", color: "#5a2a8a", tier: 3, from: "blackmage",
                   growth: { str: 0.5, vit: 1.5, mag: 3.0, int: 2.0 } },
    grandarcher: { name: "グランドアーチャー", weapons: ["bow"], armor: "light", color: "#5ac860", tier: 3, from: "sniper",
                   growth: { str: 2.5, vit: 2.0, mag: 1.0, int: 1.5 } },
    wushen:      { name: "武神",               weapons: ["fist"], armor: "light", color: "#e0b030", tier: 3, from: "monk",
                   growth: { str: 2.5, vit: 2.5, mag: 0.5, int: 1.5 } },
    archbishop:  { name: "大司教",             weapons: ["staff"], armor: "magic", color: "#f4f4f6", tier: 3, from: "whitemage",
                   growth: { str: 1.0, vit: 2.0, mag: 2.5, int: 2.0 } },
    swordsaint:  { name: "魔剣聖",             weapons: ["sword"], armor: "heavy", color: "#6a3aa0", tier: 3, from: "magicknight",
                   growth: { str: 2.5, vit: 2.0, mag: 2.5, int: 1.0 } },
    dragoon:     { name: "竜騎士",             weapons: ["spear"], armor: "heavy", color: "#3a86c0", tier: 3, from: "ninja",
                   growth: { str: 2.5, vit: 2.0, mag: 1.0, int: 1.5 } },
    champion:    { name: "グラディエーター",   weapons: ["axe"], armor: "light", color: "#c81e34", tier: 3, from: "gladiator",
                   growth: { str: 3.0, vit: 2.5, mag: 0.5, int: 0.5 } },
    holylancer:  { name: "パラディン",         weapons: ["spear"], armor: "heavy", color: "#fff2a0", tier: 3, from: "paladin",
                   growth: { str: 2.0, vit: 3.0, mag: 1.5, int: 1.5 } },
    timesage:    { name: "時の賢者",           weapons: ["staff"], armor: "magic", color: "#4ec0a0", tier: 3, from: "sage",
                   growth: { str: 0.5, vit: 1.5, mag: 3.0, int: 2.5 } },
    summoner:    { name: "召喚士",             weapons: ["staff"], armor: "light", color: "#7ae0a8", tier: 3, from: "tamer",
                   growth: { str: 1.5, vit: 1.5, mag: 2.5, int: 2.5 } }
  };
  var JOB_ORDER = ["warrior", "mage", "hunter", "fighter", "priest"];
  var UPPER_ORDER = ["knight", "blackmage", "sniper", "monk", "whitemage", "magicknight", "ninja", "gladiator", "paladin", "sage", "tamer"];   // 作った上級職
  var TOP_ORDER = ["knightking", "archmage", "grandarcher", "wushen", "archbishop", "swordsaint", "dragoon", "champion", "holylancer", "timesage", "summoner"];   // 最上級職（2026-11-16 暫定）
  function tierOf(job) { return (JOBS[job] && JOBS[job].tier) || 1; }
  // 上級職・最上級職の一覧（2026-10-19 見直し。まだ転職はできない。転職の神殿のタブで、条件と今の★を見せる）
  // castle：魔王城のその階（主）をたおしていることも要る（召喚士＝2階。幻獣の祠が開くまで何もできないため。2026-11-24 保護者。12-03 に2階＝はじめの祠が開く階へ）
  // need：[職, ★の数]。一本道はもとの職が★7、組み合わせは2つの職がどちらも★5
  var UPPER_JOBS = [
    { id: "knight", name: "騎士",       need: [["warrior", 7]], arms: "剣・槍／重装備",               note: "槍も使える。守りが強い" },
    { id: "blackmage", name: "黒魔道士",   need: [["mage", 7]],    arms: "杖／魔法装備",                 note: "強い攻撃魔法と、闇・状態異常の魔法" },
    { id: "sniper", name: "スナイパー", need: [["hunter", 7]],  arms: "弓／軽装備",                   note: "遠くから強い一発。会心が出やすい" },
    { id: "monk", name: "修行僧",     need: [["fighter", 7]], arms: "拳／軽装備",                   note: "拳で戦いながら、自分も回復できる" },
    { id: "whitemage", name: "白魔道士",   need: [["priest", 7]],  arms: "杖／魔法装備",                 note: "回復と、仲間を強くする魔法" },
    { id: "magicknight", name: "魔法剣士", need: [["warrior", 5], ["mage", 5]],    arms: "剣・大剣／重装備", note: "剣に火・水・草の力をのせる。魔術師の魔法も使える" },
    { id: "ninja", name: "忍者",       need: [["warrior", 5], ["hunter", 5]],  arms: "どの武器も／軽装備",   note: "どの武器でも戦える。忍術で身をかくす" },
    { id: "gladiator", name: "剣闘士",     need: [["warrior", 5], ["fighter", 5]], arms: "剣・斧／軽装備",   note: "HPが少ないほど強くなる、連続の斬りわざ" },
    { id: "paladin", name: "聖騎士",     need: [["warrior", 5], ["priest", 5]],  arms: "槍／重装備",       note: "光の槍と守り。僧侶の魔法も使える" },
    { id: "sage", name: "賢者",       need: [["mage", 5], ["priest", 5]],     arms: "杖／魔法装備",     note: "大きな攻撃魔法と回復。魔術師と僧侶の魔法も使える" },
    { id: "tamer", name: "魔物使い",   need: [["hunter", 5], ["mage", 5]],     arms: "弓・杖／軽装備",   note: "たおしたダンジョンの主を呼んで、大技を使わせる。魔術師の魔法も使える" }
  ];
  // 最上級職（2026-11-08 保護者の表で名前・武器・スキル名を決めた）。skills は はじめ・★1〜★6 で覚える順（いまのスキルは SKILLS）。
  // 2026-11-22 保護者と決定：召喚士のほかは、パッシブ1つ＋アクティブ4つ（★7 の大技をふくむ）にしぼった。はじめ・★1・★2・★4・★6 で覚える
  // need：もとの上級職を★7。もう1つの条件「地方2のクリア」は state.js の canBecome
  var TOP_JOBS = [
    { id: "knightking", need: [["knight", 7]], name: "騎士王",             from: "騎士",       arms: "大剣", note: "大剣の大技で斬りすすむ",
      skills: ["斬り返し", "王者の威光", "クロスブレイク", null, "王の号令", null, "キングスブレード"] },
    { id: "archmage", need: [["blackmage", 7]], name: "大魔導師",           from: "黒魔道士",   arms: "杖",   note: "大きな攻撃魔法",
      skills: ["プロミネンス", "属性の極意", "テンペスト", null, "ダイヤモンドダスト", null, "アビスゲート"] },
    { id: "grandarcher", need: [["sniper", 7]], name: "グランドアーチャー", from: "スナイパー", arms: "弓",   note: "風の矢と、星の矢の雨",
      skills: ["ストームアロー", "風読み", "チェインアロー", null, "ラピッドショット", null, "アストラルレイン"] },
    { id: "wushen", need: [["monk", 7]], name: "武神",               from: "修行僧",     arms: "拳",   note: "大きな一撃と、止まらない連続攻撃",
      skills: ["岩石投げ", "不動心", "闘気解放", null, "メテオストライク", null, "無双乱舞"] },
    { id: "archbishop", need: [["whitemage", 7]], name: "大司教",             from: "白魔道士",   arms: "杖",   note: "仲間を生きかえらせ、聖なる光で守る",
      skills: ["サンクチュアリ", "天の恵み", "リザレクション", null, "アストラルオーラ", null, "セイクレッド"] },
    { id: "swordsaint", need: [["magicknight", 7]], name: "魔剣聖",             from: "魔法剣士",   arms: "剣",   note: "魔法の炎の連続の斬りわざ",
      skills: ["聖光剣", "魔剣の極意", "スプラッシュブレイド", null, "スペルブレイク", null, "魔炎連舞"] },
    { id: "dragoon", need: [["ninja", 7]], name: "竜騎士",             from: "忍者",       arms: "槍",   note: "ジャンプと、敵を通りぬける突進",
      skills: ["ドラゴンランス", "竜の心", "ドラゴンラッシュ", null, "竜の咆哮", null, "ドラゴンダイブ"] },
    { id: "champion", need: [["gladiator", 7]], name: "グラディエーター",   from: "剣闘士",     arms: "斧",   note: "斧で鉄も斬る",
      skills: ["大車輪", "不屈の闘魂", "斬鉄剣", null, "地裂撃", null, "ヴォルテックス"] },
    { id: "holylancer", need: [["paladin", 7]], name: "パラディン",         from: "聖騎士",     arms: "槍",   note: "槍で守りをかため、聖なる大技を使う",
      skills: ["審判の光", "守護者", "ファランクス", null, "聖槍陣", null, "ディバインエンド"] },
    { id: "timesage", need: [["sage", 7]], name: "時の賢者",           from: "賢者",       arms: "杖",   note: "時間をあやつる魔法。敵をおそくし、仲間を速くする",
      skills: ["ディレイ", "先読み", "アクセル", null, "タイムストップ", null, "クロノフォール"] },
    { id: "summoner", need: [["tamer", 7]], castle: 2, name: "召喚士",             from: "魔物使い",   arms: "杖",   note: "幻獣の祠でたおした幻獣を呼ぶ",
      skills: [null, "ケルベロス", "ガルーダ", "リヴァイアサン", "フェニックス", "ヨルムンガンド", "ガイア"] }
  ];

  // 系統：その職と、その職からつながる上級職・最上級職
  // 組み合わせの上級職（2026-10-20）：魔法剣士は魔術師の系統、聖騎士は僧侶の系統、賢者は両方の系統にも入る
  var LINES = { warrior: ["warrior", "knight"], mage: ["mage", "blackmage", "magicknight", "sage", "tamer"], hunter: ["hunter", "sniper", "tamer"], fighter: ["fighter", "monk"], priest: ["priest", "whitemage", "paladin", "sage"],
                knight: ["knight"], blackmage: ["blackmage"], sniper: ["sniper"], monk: ["monk"], whitemage: ["whitemage"],
                magicknight: ["magicknight"], ninja: ["ninja"], gladiator: ["gladiator"], paladin: ["paladin"], sage: ["sage"], tamer: ["tamer"] };
  // 最上級職は、もとの上級職が入っている系統に入る（竜騎士は忍者の系統、大司教は白魔道士と僧侶の系統 など）。自分の系統も持つ
  TOP_ORDER.forEach(function (t) {
    var up = JOBS[t].from;
    Object.keys(LINES).forEach(function (k) { if (LINES[k].indexOf(up) >= 0 && LINES[k].indexOf(t) < 0) LINES[k].push(t); });
  });
  TOP_ORDER.forEach(function (t) { LINES[t] = [t]; });

  // スキル（docs/draft.md 3.1）。star＝覚える★、cond＝使える条件（weapons：装備している武器、line：系統、null：条件なし）
  // fx＝効果の並び。t の種類：
  //   arc（前の扇）、around（まわり）、dash（踏みこむ）、shot（飛ばす）、rapid（何回も）、charge（ためる）、backstep（下がる）
  //   heal（回復）、cure（状態異常を治す）、regen（少しずつ回復）、revive（復活）、buff（強くする）、zone（その場に残る）、rain（降らせる）
  // vis＝見た目の種類（spin 回転・sweep 足もとを回る・smash たたきつけ・quake 地面の割れめ・tidal 大波。2026-10-19）
  // stat：p＝物攻、m＝魔攻。elem：weapon＝武器の属性。status：{ type: poison/para/sleep/break, chance, dur }
  var EDGE = ["sword", "greatsword", "axe"];
  var HEAVY = ["greatsword", "axe"];
  // 魔物使いの呼び出しの前のため（秒。2026-11-12 保護者：破衝撃の1.5秒くらいは待たせたい。すばやい構えの30%を引いても約1.5秒）
  var SUMMON_CHARGE = 2.2;
  var SKILLS = [
    // 戦士
    { id: "w.spin",   job: "warrior", star: 1, name: "回転ぎり", desc: "まわりの敵を、まとめて斬る。",   short: "回転",   cond: { weapons: EDGE }, mp: 6, ct: 4,
      fx: [{ t: "around", vis: "spin", stat: "p", mult: 1.2, radius: 26, elem: "weapon" }] },
    { id: "w.focus",  job: "warrior", star: 2, name: "気合い", desc: "自分のHPを少し回復する。",     short: "気合",   cond: null, mp: 5, ct: 20, fx: [{ t: "heal", pct: 0.15 }] },
    { id: "w.rush",   job: "warrior", star: 3, name: "とっしん", desc: "前へふみこんで斬る。",   short: "突進",   cond: { weapons: EDGE }, mp: 7, ct: 6,
      fx: [{ t: "dash", dist: 36 }, { t: "arc", stat: "p", mult: 1.5, elem: "weapon" }] },
    { id: "w.power",   job: "warrior", star: 4, name: "力の心得",   short: "力",     cond: null, passive: { patk: 0.10 }, desc: "物攻が、いつも10%上がる。" },
    { id: "w.crush",  job: "warrior", star: 5, name: "かぶと割り", desc: "強くたたいて、敵の守りを下げる。", short: "割り",   cond: { weapons: HEAVY }, mp: 8, ct: 8,
      fx: [{ t: "arc", vis: "smash", stat: "p", mult: 1.8, elem: "strike", status: { type: "break", chance: 1, dur: 10 } }] },
    { id: "w.guard",   job: "warrior", star: 6, name: "鉄の守り",   short: "鉄",     cond: null, passive: { pdef: 0.15 }, desc: "物防が、いつも15%上がる。" },
    { id: "w.quake",  job: "warrior", star: 7, name: "大地斬り", desc: "前の広いところを、強く斬る。",   short: "大地",   cond: { weapons: HEAVY }, mp: 14, ct: 15,
      fx: [{ t: "arc", vis: "quake", stat: "p", mult: 2.0, elem: "weapon", reach: 44, arc: 0.8 }] },
    // 魔術師
    { id: "m.fire",   job: "mage", star: 1, name: "ファイア", desc: "火の玉を飛ばす（火）。",         short: "ファイア", cond: { line: "mage" }, mp: 5, ct: 2,
      fx: [{ t: "shot", stat: "m", mult: 1.3, elem: "fire", speed: 150, range: 130, size: 3, color: "#ff8a3d" }] },
    { id: "m.heal",    job: "mage", star: 2, name: "めいそう",     short: "めいそう", cond: null, passive: { roomHp: 0.05, roomMp: 0.05 }, desc: "部屋の敵を全部たおすと、HPとMPが少し回復する。" },
    { id: "m.aqua",   job: "mage", star: 3, name: "アクア", desc: "前に水の波を出して、敵をおし返す（水）。",           short: "アクア",   cond: { line: "mage" }, mp: 7, ct: 5,
      fx: [{ t: "arc", stat: "m", mult: 1.0, elem: "water", reach: 36, arc: 0.7, push: 26, color: "#5aa9ff" }] },
    { id: "m.sleep",  job: "mage", star: 4, name: "スリープ", desc: "まわりの敵を眠らせる（ダメージはない）。",         short: "スリープ", cond: { line: "mage" }, mp: 8, ct: 15,
      fx: [{ t: "around", stat: "m", mult: 0, radius: 44, status: { type: "sleep", chance: 0.6, dur: 5 }, color: "#b48cf0" }] },
    { id: "m.barrier", job: "mage", star: 5, name: "魔法の守り",   short: "魔法守", cond: null, passive: { mdef: 0.15 }, desc: "魔防が、いつも15%上がる。" },
    { id: "m.wall",   job: "mage", star: 6, name: "フレイムウォール", desc: "前に炎の壁を出す。さわった敵が焼ける（火）。", short: "炎の壁",   cond: { line: "mage" }, mp: 12, ct: 12,
      fx: [{ t: "zone", stat: "m", mult: 0.5, elem: "fire", dist: 28, radius: 18, dur: 3, tick: 0.5, color: "#ff8a3d" }] },
    { id: "m.tidal",  job: "mage", star: 7, name: "タイダルウェーブ", desc: "まわりに大波を起こす（水）。", short: "大波",     cond: { line: "mage" }, mp: 16, ct: 18,
      fx: [{ t: "around", vis: "tidal", stat: "m", mult: 2.0, radius: 60, elem: "water", push: 20, color: "#5aa9ff" }] },
    // 狩人
    { id: "h.triple", job: "hunter", star: 1, name: "三本撃ち", desc: "矢を扇の形に3本撃つ。",   short: "三本",   cond: { weapons: ["bow"] }, mp: 5, ct: 3,
      fx: [{ t: "shot", stat: "p", mult: 0.8, elem: "weapon", count: 3, spread: 0.28 }] },
    { id: "h.aid",    job: "hunter", star: 2, name: "応急手当", desc: "自分のHPを少し回復する。",   short: "手当",   cond: null, mp: 5, ct: 20, fx: [{ t: "heal", pct: 0.15 }] },
    { id: "h.poison", job: "hunter", star: 3, name: "毒矢", desc: "敵を毒にする矢を撃つ。",       short: "毒矢",   cond: { weapons: ["bow"] }, mp: 5, ct: 6,
      fx: [{ t: "shot", stat: "p", mult: 1.0, elem: "weapon", status: { type: "poison", chance: 0.7, dur: 10 }, color: "#9be36a" }] },
    { id: "h.back",    job: "hunter", star: 4, name: "たかの目",   short: "たか",   cond: null, passive: { range: 0.25 }, desc: "弓の矢と魔法の玉が、いつもより25%遠くまでとどく。" },
    { id: "h.para",    job: "hunter", star: 5, name: "急所ねらい", short: "急所",   cond: null, passive: { crit: 0.08 }, desc: "会心が出やすくなる（＋8%）。" },
    { id: "h.aim",    job: "hunter", star: 6, name: "ねらい撃ち", desc: "力をためて、遠くまで強い一発を撃つ。会心が出やすい。", short: "ねらい", cond: { weapons: ["bow"] }, mp: 8, ct: 8,
      fx: [{ t: "charge", time: 1.0 }, { t: "shot", stat: "p", mult: 2.0, elem: "weapon", crit: 0.3, speed: 240, range: 200, size: 2 }] },   // 倍率 2.5→2.0（2026-11-01 保護者：一撃必殺になっていた。会心の出やすさはそのまま）
    { id: "h.rain",   job: "hunter", star: 7, name: "矢の雨", desc: "前のほうに、矢をたくさん降らせる。",     short: "矢の雨", cond: { weapons: ["bow"] }, mp: 14, ct: 15,
      fx: [{ t: "rain", stat: "p", mult: 0.6, elem: "weapon", count: 5, dist: 56, radius: 26 }] },
    // 武術家
    { id: "f.combo",  job: "fighter", star: 1, name: "れんげき", desc: "すばやく3回なぐる。",         short: "連撃",   cond: { weapons: ["fist"] }, mp: 4, ct: 3,
      fx: [{ t: "rapid", count: 3, interval: 0.09, hit: { t: "arc", stat: "p", mult: 0.6, elem: "weapon" } }] },
    { id: "f.breath", job: "fighter", star: 2, name: "いきをととのえる", desc: "自分のHPを少し回復する。", short: "呼吸",   cond: null, mp: 5, ct: 20, fx: [{ t: "heal", pct: 0.15 }] },
    { id: "f.sweep",  job: "fighter", star: 3, name: "足ばらい", desc: "まわりの敵をはらう。しびれさせることがある。",         short: "足ばらい", cond: { weapons: ["fist"] }, mp: 6, ct: 8,
      fx: [{ t: "around", vis: "sweep", stat: "p", mult: 0.5, radius: 24, elem: "weapon", status: { type: "para", chance: 0.5, dur: 2 } }] },
    { id: "f.stance",  job: "fighter", star: 4, name: "身軽",      short: "身軽",   cond: null, passive: { wait: 0.15 }, desc: "ふつうの攻撃の待ち時間が、いつも15%短くなる。" },
    { id: "f.punch",  job: "fighter", star: 5, name: "せいけん突き", desc: "強い一発。会心が出やすい。",     short: "突き",   cond: { weapons: ["fist"] }, mp: 7, ct: 6,
      fx: [{ t: "arc", stat: "p", mult: 2.0, elem: "weapon", crit: 0.2 }] },
    { id: "f.kick",    job: "fighter", star: 6, name: "ふんばり",   short: "ふんばり", cond: null, passive: { hp: 0.10 }, desc: "最大HPが、いつも10%上がる。" },
    { id: "f.barrage",job: "fighter", star: 7, name: "百れつけん", desc: "10回つづけてなぐる。",       short: "百れつ", cond: { weapons: ["fist"] }, mp: 15, ct: 18,
      fx: [{ t: "rapid", count: 10, interval: 0.07, hit: { t: "arc", stat: "p", mult: 0.4, elem: "weapon" } }] },
    // 僧侶
    { id: "p.heal",   job: "priest", star: 1, name: "ヒール", desc: "仲間みんなのHPを回復する。",           short: "ヒール", cond: { line: "priest" }, mp: 8, ct: 6,
      fx: [{ t: "heal", pct: 0.25, party: true }] },
    { id: "p.cure",   job: "priest", star: 2, name: "キュア", desc: "仲間みんなの毒・しびれ・眠りを治す。",           short: "キュア", cond: { line: "priest" }, mp: 5, ct: 6,
      fx: [{ t: "cure", party: true }] },
    { id: "p.calm",    job: "priest", star: 3, name: "いやしの力", short: "いやし力", cond: null, passive: { heal: 0.20 }, desc: "回復のスキルで回復する量が、いつも20%ふえる。" },
    { id: "p.protect", job: "priest", star: 4, name: "まもりの心", short: "まもり", cond: null, passive: { pdef: 0.08, mdef: 0.08 }, desc: "物防と魔防が、いつも8%上がる。" },
    { id: "p.regen",  job: "priest", star: 5, name: "ヒールウィンド", desc: "仲間みんなのHPが、しばらく少しずつ回復する。",         short: "ヒール風", cond: { line: "priest" }, mp: 10, ct: 20,
      fx: [{ t: "regen", pct: 0.2, dur: 10, party: true }] },
    { id: "p.revive", job: "priest", star: 6, name: "よみがえりの祈り", desc: "たおれた仲間を1人よみがえらせる。", short: "よみがえり", cond: { line: "priest" }, mp: 20, ct: 60,   // 2026-12-14 保護者：1回の冒険で1回 → 待ち60秒
      fx: [{ t: "revive", pct: 0.3 }] },
    { id: "p.grand",  job: "priest", star: 7, name: "大いなるいやし", desc: "仲間みんなのHPを大きく回復して、状態異常も治す。",   short: "大いやし", cond: { line: "priest" }, mp: 20, ct: 40,
      fx: [{ t: "heal", pct: 0.6, party: true }, { t: "cure", party: true }] },
    // ---------- 一本道の上級職（2026-10-19 保護者と決定。docs/game-design.md） ----------
    // 騎士：剣と槍が半々
    { id: "k.thrust", job: "knight", star: 1, name: "いなずま突き", desc: "槍で、前へ一直線に突く。", short: "突き", cond: { weapons: ["spear"] }, mp: 6, ct: 3,
      fx: [{ t: "arc", stat: "p", mult: 1.6, elem: "pierce", reach: 36, arc: 0.22, vis: "lance" }] },
    { id: "k.wall",   job: "knight", star: 2, name: "鉄壁", desc: "物防が、いつも20%上がる。", short: "鉄壁", cond: null, passive: { pdef: 0.20 } },
    { id: "k.cross",  job: "knight", star: 3, name: "十字斬り", desc: "たてと横に、すばやく2回斬る。", short: "十字", cond: { weapons: ["sword"] }, mp: 7, ct: 5,
      fx: [{ t: "rapid", count: 2, interval: 0.14, hit: { t: "arc", stat: "p", mult: 1.0, elem: "weapon" } }] },
    { id: "k.cry",    job: "knight", star: 4, name: "ときの声", desc: "仲間みんなの物攻と物防が、60秒のあいだ10%上がる。交代しても続く。", short: "ときの声", cond: null, mp: 10, ct: 30,
      fx: [{ t: "buff", stat: "patk", pct: 0.10, dur: 60, party: true }, { t: "buff", stat: "pdef", pct: 0.10, dur: 60, party: true }] },
    { id: "k.vow",    job: "knight", star: 5, name: "守りの誓い", desc: "受けるダメージが、いつも10%へる。", short: "誓い", cond: null, passive: { cut: 0.10 } },
    { id: "k.bash",   job: "knight", star: 6, name: "シールドバッシュ", desc: "盾でなぐる。しびれさせることがある。", short: "盾", cond: { weapons: ["sword"] }, mp: 7, ct: 7,
      fx: [{ t: "arc", stat: "p", mult: 1.2, elem: "strike", vis: "smash", status: { type: "para", chance: 0.4, dur: 2 } }] },
    { id: "k.charge", job: "knight", star: 7, name: "グランドチャージ", desc: "槍をかまえて長く突進し、通った敵をみんなつらぬく。", short: "突進", cond: { weapons: ["spear"] }, mp: 14, ct: 14,
      fx: [{ t: "pierceDash", dist: 72, stat: "p", mult: 2.4, elem: "pierce" }] },
    // 黒魔道士
    { id: "bm.bomb",  job: "blackmage", star: 1, name: "フレイムボム", desc: "大きな火の玉。当たると爆発して、まわりの敵にもダメージ（火）。", short: "ボム", cond: { line: "blackmage" }, mp: 9, ct: 4,
      fx: [{ t: "shot", stat: "m", mult: 2.0, elem: "fire", speed: 130, range: 140, size: 5, color: "#ff8a3d", explode: 20 }] },
    { id: "bm.mist",  job: "blackmage", star: 2, name: "ポイズンミスト", desc: "前に毒の霧を出す。中にいる敵が毒になる。", short: "毒霧", cond: { line: "blackmage" }, mp: 8, ct: 10,
      fx: [{ t: "zone", look: "mist", stat: "m", mult: 0.2, elem: "none", dist: 30, radius: 22, dur: 4, tick: 0.5, status: { type: "poison", chance: 0.5, dur: 8 } }] },
    { id: "bm.mana",  job: "blackmage", star: 3, name: "魔力の泉", desc: "最大MPが、いつも20%上がる。", short: "泉", cond: null, passive: { mp: 0.20 } },
    { id: "bm.dark",  job: "blackmage", star: 4, name: "ダーク", desc: "闇の玉を飛ばす（闇）。", short: "ダーク", cond: { line: "blackmage" }, mp: 7, ct: 3,
      fx: [{ t: "shot", stat: "m", mult: 1.8, elem: "dark", speed: 140, range: 130, size: 4, color: "#9a5ad0" }] },
    { id: "bm.focus", job: "blackmage", star: 5, name: "魔力集中", desc: "魔攻が、いつも15%上がる。", short: "集中", cond: null, passive: { matk: 0.15 } },
    { id: "bm.drain", job: "blackmage", star: 6, name: "ドレイン", desc: "闇の玉を飛ばす。与えたダメージの半分だけ、自分のHPが回復する（闇）。", short: "ドレイン", cond: { line: "blackmage" }, mp: 9, ct: 6,
      fx: [{ t: "shot", stat: "m", mult: 1.4, elem: "dark", speed: 140, range: 130, size: 4, color: "#d05a8a", drain: 0.5 }] },
    { id: "bm.hole",  job: "blackmage", star: 7, name: "ダークホール", desc: "前に闇の渦を出す。まわりの敵を吸いよせながらダメージ（闇）。", short: "ホール", cond: { line: "blackmage" }, mp: 16, ct: 16,
      fx: [{ t: "zone", look: "hole", stat: "m", mult: 0.6, elem: "dark", dist: 40, radius: 34, dur: 3, tick: 0.5, pull: 45 }] },
    // スナイパー
    { id: "s.pierce", job: "sniper", star: 1, name: "貫通矢", desc: "一直線に、何体でもつらぬく矢。", short: "貫通", cond: { weapons: ["bow"] }, mp: 6, ct: 4,
      fx: [{ t: "shot", stat: "p", mult: 1.5, elem: "weapon", speed: 230, range: 200, size: 2, pierce: true }] },
    { id: "s.crit",   job: "sniper", star: 2, name: "急所の心得", desc: "会心のときのダメージが、いつも30%ふえる。", short: "急所", cond: null, passive: { critDmg: 0.30 } },
    { id: "s.fire",   job: "sniper", star: 3, name: "炎の矢", desc: "火の矢を撃つ（火）。", short: "炎矢", cond: { weapons: ["bow"] }, mp: 6, ct: 4,
      fx: [{ t: "shot", stat: "p", mult: 1.6, elem: "fire", color: "#ff8a3d" }] },
    { id: "s.push",   job: "sniper", star: 4, name: "はじき矢", desc: "当たった敵を、大きくおし返す矢。", short: "はじき", cond: { weapons: ["bow"] }, mp: 5, ct: 5,
      fx: [{ t: "shot", stat: "p", mult: 1.0, elem: "weapon", push: 40, color: "#a8d8ff" }] },
    { id: "s.steady", job: "sniper", star: 5, name: "狙撃の構え", desc: "止まっているあいだ、物攻が20%上がる。", short: "構え", cond: null, passive: { still: 0.20 } },
    { id: "s.head",   job: "sniper", star: 6, name: "ヘッドショット", desc: "1.5秒ためて、強い一発を撃つ。会心が出やすい。", short: "ヘッド", cond: { weapons: ["bow"] }, mp: 10, ct: 10,
      fx: [{ t: "charge", time: 1.5 }, { t: "shot", stat: "p", mult: 2.3, elem: "weapon", crit: 0.4, speed: 260, range: 220, size: 2 }] },   // 倍率 3.0→2.3（2026-11-01 同上）
    { id: "s.blast",  job: "sniper", star: 7, name: "爆裂矢", desc: "当たると爆発して、まわりの敵にもダメージを与える矢。", short: "爆裂", cond: { weapons: ["bow"] }, mp: 14, ct: 12,
      fx: [{ t: "shot", stat: "p", mult: 2.5, elem: "weapon", speed: 200, range: 180, size: 2, color: "#ffb84a", explode: 28 }] },
    // 修行僧
    { id: "mk.chi",   job: "monk", star: 1, name: "気の拳", desc: "強くなぐって、自分のHPも少し回復する。", short: "気拳", cond: { weapons: ["fist"] }, mp: 6, ct: 4,
      fx: [{ t: "arc", stat: "p", mult: 1.6, elem: "weapon", color: "#ffe7a0" }, { t: "heal", pct: 0.05 }] },
    { id: "mk.flow",  job: "monk", star: 2, name: "気のめぐり", desc: "部屋の敵を全部たおすと、HPが8%回復する。", short: "めぐり", cond: null, passive: { roomHp: 0.08 } },
    { id: "mk.gale",  job: "monk", star: 3, name: "疾風脚", desc: "前へ、すばやく6回ける。", short: "疾風", cond: { weapons: ["fist"] }, mp: 8, ct: 7,
      fx: [{ t: "rapid", count: 6, interval: 0.08, hit: { t: "arc", stat: "p", mult: 0.5, elem: "weapon", color: "#a8d8ff" } }] },
    { id: "mk.zen",   job: "monk", star: 4, name: "瞑想", desc: "1.5秒だけ止まって、HPとMPを回復する。", short: "瞑想", cond: null, mp: 0, ct: 30,
      fx: [{ t: "charge", time: 1.5 }, { t: "heal", pct: 0.25 }, { t: "mpheal", pct: 0.15 }] },
    { id: "mk.body",  job: "monk", star: 5, name: "金剛の体", desc: "物防と魔防が、いつも12%上がる。", short: "金剛", cond: null, passive: { pdef: 0.12, mdef: 0.12 } },
    { id: "mk.wave",  job: "monk", star: 6, name: "気功波", desc: "前へ気の玉を飛ばす（打）。", short: "気功", cond: { weapons: ["fist"] }, mp: 8, ct: 5,
      fx: [{ t: "shot", stat: "p", mult: 1.5, elem: "strike", speed: 150, range: 120, size: 4, color: "#ffe7a0", orb: true }] },
    { id: "mk.heaven",job: "monk", star: 7, name: "天地の拳", desc: "力をためて、大きな一撃。まわりの敵もふきとばす。", short: "天地", cond: { weapons: ["fist"] }, mp: 16, ct: 16,
      fx: [{ t: "charge", time: 0.8 }, { t: "arc", stat: "p", mult: 3.0, elem: "weapon", reach: 24, arc: 0.9, vis: "smash" }, { t: "around", stat: "p", mult: 0.5, radius: 34, push: 30, color: "#ffe7a0" }] },
    // 白魔道士
    { id: "wm.high",  job: "whitemage", star: 1, name: "ハイヒール", desc: "仲間みんなのHPを40%回復する。", short: "ハイヒール", cond: { line: "whitemage" }, mp: 14, ct: 8,
      fx: [{ t: "heal", pct: 0.4, party: true }] },
    { id: "wm.protect",job: "whitemage", star: 2, name: "プロテクト", desc: "仲間みんなの物防が、60秒のあいだ12%上がる。交代しても続く。", short: "プロテクト", cond: { line: "whitemage" }, mp: 10, ct: 20,
      fx: [{ t: "buff", stat: "pdef", pct: 0.12, dur: 60, party: true }] },
    { id: "wm.barrier",job: "whitemage", star: 3, name: "マジックバリア", desc: "仲間みんなの魔防が、60秒のあいだ12%上がる。交代しても続く。", short: "バリア", cond: { line: "whitemage" }, mp: 10, ct: 20,
      fx: [{ t: "buff", stat: "mdef", pct: 0.12, dur: 60, party: true }] },
    { id: "wm.save",  job: "whitemage", star: 4, name: "MPの節約", desc: "スキルで使うMPが、いつも15%へる。", short: "節約", cond: null, passive: { mpcut: 0.15 } },
    { id: "wm.rapid", job: "whitemage", star: 5, name: "ラピッド", desc: "仲間みんなの攻撃の待ち時間が、60秒のあいだ10%短くなる。交代しても続く。", short: "ラピッド", cond: { line: "whitemage" }, mp: 12, ct: 20,
      fx: [{ t: "buff", stat: "wait", pct: -0.10, dur: 60, party: true }] },
    { id: "wm.holy",  job: "whitemage", star: 6, name: "聖なる守り", desc: "仲間みんなが、毒・しびれ・眠りにかかりにくくなる（これをつけた人が仲間にいれば効く）。", short: "聖なる", cond: null, passive: { aura: 0.5 } },
    { id: "wm.full",  job: "whitemage", star: 7, name: "フルケア", desc: "仲間みんなを全快にして、状態異常も治す。", short: "フルケア", cond: { line: "whitemage" }, mp: 30, ct: 90,   // 2026-12-14 保護者：1回の冒険で1回 → 待ち90秒
      fx: [{ t: "heal", pct: 1.0, party: true }, { t: "cure", party: true }] },
    // ---------- 組み合わせの上級職（2026-10-20 保護者と決定。docs/game-design.md） ----------
    // 魔法剣士：剣に火・水・草の力をのせる（enchant：15秒のあいだ、ふつうの攻撃と「武器の属性」のスキルがその属性になる。新しくかけると前のものは消える）
    { id: "mn.fire",  job: "magicknight", star: 1, name: "火炎剣", desc: "15秒のあいだ、剣の攻撃が火になる。", short: "火炎剣", cond: { weapons: ["sword", "greatsword"] }, mp: 6, ct: 15,
      fx: [{ t: "enchant", elem: "fire", dur: 15 }] },
    { id: "mn.mind",  job: "magicknight", star: 2, name: "魔剣の心得", desc: "物攻と魔攻が、いつも8%上がる。", short: "魔剣", cond: null, passive: { patk: 0.08, matk: 0.08 } },
    { id: "mn.water", job: "magicknight", star: 3, name: "水流剣", desc: "15秒のあいだ、剣の攻撃が水になる。", short: "水流剣", cond: { weapons: ["sword", "greatsword"] }, mp: 6, ct: 15,
      fx: [{ t: "enchant", elem: "water", dur: 15 }] },
    { id: "mn.wind",  job: "magicknight", star: 4, name: "風塵剣", desc: "15秒のあいだ、剣の攻撃が草になる。", short: "風塵剣", cond: { weapons: ["sword", "greatsword"] }, mp: 6, ct: 15,
      fx: [{ t: "enchant", elem: "grass", dur: 15 }] },
    { id: "mn.absorb",job: "magicknight", star: 5, name: "魔力吸収", desc: "ふつうの攻撃が当たると、MPが少し回復する（最大MPの1%）。", short: "吸収", cond: null, passive: { mpOnHit: 0.01 } },
    { id: "mn.dance", job: "magicknight", star: 6, name: "炎舞", desc: "まわりの敵を、炎の剣でまとめて斬る（火）。", short: "炎舞", cond: { weapons: ["sword", "greatsword"] }, mp: 10, ct: 7,
      fx: [{ t: "around", vis: "spin", stat: "p", mult: 1.8, radius: 28, elem: "fire", color: "#ff8a3d" }] },
    { id: "mn.break", job: "magicknight", star: 7, name: "エレメントブレイク", desc: "前を、火と水と草で3回斬る。", short: "エレメント", cond: { weapons: ["sword", "greatsword"] }, mp: 16, ct: 15,
      fx: [{ t: "rapid", count: 3, interval: 0.16, hits: [
        { t: "arc", stat: "p", mult: 1.2, elem: "fire", color: "#ff8a3d" },
        { t: "arc", stat: "p", mult: 1.2, elem: "water", color: "#5aa9ff" },
        { t: "arc", stat: "p", mult: 1.2, elem: "grass", color: "#9be36a" }] }] },
    // 忍者：どの武器でも戦える。忍術
    { id: "nj.star",  job: "ninja", star: 1, name: "手裏剣", desc: "手裏剣を3枚投げる。どの武器でも使える。", short: "手裏剣", cond: { line: "ninja" }, mp: 5, ct: 3,
      fx: [{ t: "shot", stat: "p", mult: 0.7, elem: "pierce", count: 3, spread: 0.25, speed: 190, range: 140, size: 2, look: "shuriken", color: "#d8dce8" }] },
    { id: "nj.shadow",job: "ninja", star: 2, name: "影分身", desc: "ふつうの攻撃が2回当たる（1回の強さは0.6倍）。弓と魔法の玉は2つ飛ぶ。スキルには効かない。", short: "影分身", cond: null, passive: { double: 0.6 } },
    { id: "nj.bind",  job: "ninja", star: 3, name: "影ぬい", desc: "影をぬいとめる手裏剣を投げる。しびれさせることが多い。", short: "影ぬい", cond: { line: "ninja" }, mp: 6, ct: 8,
      fx: [{ t: "shot", stat: "p", mult: 0.8, elem: "pierce", speed: 200, range: 150, size: 2, look: "shuriken", color: "#9a5ad0", status: { type: "para", chance: 0.8, dur: 3 } }] },
    { id: "nj.hide",  job: "ninja", star: 4, name: "隠れみの術", desc: "5秒のあいだ、敵にねらわれない。こちらから攻撃すると終わる。ボスには効かない。", short: "隠れみの", cond: { line: "ninja" }, mp: 6, ct: 20,
      fx: [{ t: "hide", dur: 5 }] },
    { id: "nj.run",   job: "ninja", star: 5, name: "疾走", desc: "歩く速さが、いつも15%上がる。", short: "疾走", cond: null, passive: { speed: 0.15 } },
    { id: "nj.dodge", job: "ninja", star: 6, name: "身躱しの術", desc: "10秒のあいだ、30%の確率で敵の攻撃をよける。", short: "身躱し", cond: { line: "ninja" }, mp: 8, ct: 25,
      fx: [{ t: "buff", stat: "evade", pct: 0.30, dur: 10 }] },
    { id: "nj.katon", job: "ninja", star: 7, name: "火遁の術", desc: "まわりを火で包む（火）。", short: "火遁", cond: { line: "ninja" }, mp: 14, ct: 14,
      fx: [{ t: "around", vis: "flame", stat: "p", mult: 2.4, radius: 40, elem: "fire", color: "#ff8a3d" }] },
    // 剣闘士：剣・斧。HPが少ないほど強い
    { id: "gl.rush",  job: "gladiator", star: 1, name: "乱撃", desc: "その場で、すばやく4回斬る。", short: "乱撃", cond: { weapons: ["sword", "axe", "greatsword"] }, mp: 6, ct: 4,
      fx: [{ t: "rapid", count: 4, interval: 0.1, hit: { t: "arc", stat: "p", mult: 0.6, elem: "weapon" } }] },
    { id: "gl.back",  job: "gladiator", star: 2, name: "背水", desc: "HPが半分より少ないと物攻が上がる。HPが少ないほど上がり、最大で30%。", short: "背水", cond: null, passive: { backwater: 0.30 } },
    { id: "gl.risk",  job: "gladiator", star: 3, name: "捨て身", desc: "15秒のあいだ、物攻が30%上がり、物防が30%下がる。", short: "捨て身", cond: { line: "gladiator" }, mp: 6, ct: 30,
      fx: [{ t: "buff", stat: "patk", pct: 0.30, dur: 15 }, { t: "buff", stat: "pdef", pct: -0.30, dur: 15 }] },
    { id: "gl.whirl", job: "gladiator", star: 4, name: "旋風撃", desc: "まわりを回転して斬ってから、正面を強く斬る。", short: "旋風撃", cond: { weapons: ["sword", "axe", "greatsword"] }, mp: 9, ct: 7,
      fx: [{ t: "around", vis: "spin", stat: "p", mult: 1.0, radius: 26, elem: "weapon" }, { t: "pause", time: 0.2 }, { t: "arc", vis: "smash", stat: "p", mult: 1.6, elem: "weapon" }] },
    { id: "gl.spirit",job: "gladiator", star: 5, name: "闘志", desc: "敵をたおすと、5秒のあいだ物攻が10%上がる。", short: "闘志", cond: null, passive: { fervor: 0.10 } },
    { id: "gl.impact",job: "gladiator", star: 6, name: "破衝撃", desc: "1.5秒ためて、遠くまでとどく斬撃を飛ばす。何体でもつらぬく。", short: "破衝撃", cond: { weapons: ["sword", "axe", "greatsword"] }, mp: 12, ct: 12,
      fx: [{ t: "charge", time: 1.5 }, { t: "shot", stat: "p", mult: 3.2, elem: "weapon", speed: 200, range: 170, size: 4, pierce: true, look: "crescent", color: "#ffe7a0", noAim: true }] },
    { id: "gl.thunder",job: "gladiator", star: 7, name: "迅雷斬", desc: "一歩ずつふみこみながら、6回斬る。", short: "迅雷斬", cond: { weapons: ["sword", "axe", "greatsword"] }, mp: 15, ct: 15,
      fx: [{ t: "rapid", count: 6, interval: 0.24, step: 10, hit: { t: "arc", stat: "p", mult: 0.7, elem: "weapon", color: "#fff3a0" } }] },   // 2026-10-21：一歩ふみこんでは斬る、をゆっくり6回
    // 聖騎士：光の槍と守り
    { id: "pl.spear", job: "paladin", star: 1, name: "ホーリースピア", desc: "光の槍で、前へ一直線に突く（光）。", short: "ホーリー", cond: { weapons: ["spear"] }, mp: 7, ct: 4,
      fx: [{ t: "arc", stat: "p", mult: 1.8, elem: "light", reach: 36, arc: 0.22, vis: "lance", color: "#fff2a0" }] },
    { id: "pl.heal",  job: "paladin", star: 2, name: "オートヒール", desc: "5秒ごとに、HPが最大HPの1%回復する。", short: "オートヒール", cond: null, passive: { autoHeal: 0.01 } },
    { id: "pl.guts",  job: "paladin", star: 3, name: "不屈の光", desc: "10秒のあいだ、HPが0になるダメージを受けても、HP1で持ちこたえる。", short: "不屈", cond: { line: "paladin" }, mp: 12, ct: 45,
      fx: [{ t: "guts", dur: 10 }] },
    { id: "pl.prayer",job: "paladin", star: 4, name: "守りの祈り", desc: "仲間みんなの物防と魔防が、60秒のあいだ10%上がる。交代しても続く。", short: "祈り", cond: { line: "paladin" }, mp: 10, ct: 30,
      fx: [{ t: "buff", stat: "pdef", pct: 0.10, dur: 60, party: true }, { t: "buff", stat: "mdef", pct: 0.10, dur: 60, party: true }] },
    { id: "pl.shield",job: "paladin", star: 5, name: "聖なる盾", desc: "受けるダメージが、いつも8%へる。HPが半分より少ないと15%へる。", short: "聖なる盾", cond: null, passive: { cut: 0.08, cutLow: 0.07 } },
    { id: "pl.guard", job: "paladin", star: 6, name: "守護の光", desc: "仲間みんなのHPを15%回復して、60秒のあいだ物防が10%上がる。", short: "守護", cond: { line: "paladin" }, mp: 14, ct: 30,
      fx: [{ t: "heal", pct: 0.15, party: true }, { t: "buff", stat: "pdef", pct: 0.10, dur: 60, party: true }] },
    { id: "pl.cross", job: "paladin", star: 7, name: "グランドクロス", desc: "十字の光から、前へ太い光のビームを放つ。とどくところの敵みんなに当たる（光）。", short: "クロス", cond: { weapons: ["spear"] }, mp: 16, ct: 15,
      fx: [{ t: "beam", stat: "p", mult: 2.5, elem: "light", length: 190, width: 16, color: "#fff2a0" }] },   // 2026-10-21：飛ぶ十字から、前へのびる光のビームに
    // 賢者：大きな攻撃魔法と回復
    { id: "sg.leaf",  job: "sage", star: 1, name: "リーフストーム", desc: "まわりに、大きな葉の刃のうずを起こす（草）。", short: "リーフ", cond: { line: "sage" }, mp: 12, ct: 6,
      fx: [{ t: "around", vis: "leaf", stat: "m", mult: 2.0, radius: 46, elem: "grass", color: "#9be36a" }] },
    { id: "sg.charge",job: "sage", star: 2, name: "オートチャージ", desc: "10秒ごとに、MPが最大MPの1%回復する。", short: "チャージ", cond: null, passive: { autoMp: 0.01 } },
    { id: "sg.charm", job: "sage", star: 3, name: "チャーム", desc: "近くの敵1体を、15秒のあいだ味方にする。部屋のほかの敵がいなくなると元にもどる。ボスには効かない。", short: "チャーム", cond: { line: "sage" }, mp: 10, ct: 25,
      fx: [{ t: "charm", dur: 15, range: 80 }] },
    { id: "sg.recover",job: "sage", star: 4, name: "リカバー", desc: "仲間みんなのHPを30%回復して、状態異常も治す。", short: "リカバー", cond: { line: "sage" }, mp: 16, ct: 15,
      fx: [{ t: "heal", pct: 0.3, party: true }, { t: "cure", party: true }] },
    { id: "sg.wisdom",job: "sage", star: 5, name: "賢者の知恵", desc: "スキルの待ち時間が、いつも15%短い。", short: "知恵", cond: null, passive: { ctcut: 0.15 } },
    { id: "sg.fire",  job: "sage", star: 6, name: "ファイアストーム", desc: "まわりに、炎のうずを起こす（火）。", short: "ストーム", cond: { line: "sage" }, mp: 16, ct: 10,
      fx: [{ t: "around", vis: "firestorm", stat: "m", mult: 2.2, radius: 50, elem: "fire", color: "#ff8a3d" }] },
    { id: "sg.meteor",job: "sage", star: 7, name: "メテオ", desc: "前の広いところに、隕石を3つ降らせる。", short: "メテオ", cond: { line: "sage" }, mp: 24, ct: 25,
      fx: [{ t: "charge", time: 0.8 }, { t: "rain", look: "meteor", stat: "m", mult: 1.0, elem: "none", count: 3, dist: 56, radius: 30, hitRadius: 22 }] },
    // 魔物使い（2026-10-26 保護者と決定）：はじめはパッシブ。★1〜★6 は各ダンジョンの主を呼ぶ。呼べるのは、その★になって、その主をたおしているとき（boss）。
    // 呼んだ主は、大技を1回敵に使って消える（呼ぶあいだは止まる）。強さは物攻と魔攻の高い方（stat: "best"。守りは使った方）。数字は仮（2026-10-26：弱かったので、MP・待ち時間を下げ、倍率を上げた。
    // 2026-11-12 保護者「強すぎる。威力は変えず、自分が止まる・出るまでのためとMPを大きく。少なくとも破衝撃（1.5秒ため）くらいは待たせたい」：
    //   呼ぶ前にため（SUMMON_CHARGE 2.2秒。すばやい構えで30%短くなっても約1.5秒）。MP 16・18・20 → 24・26・28。倍率と待ち時間は前のまま）
    // 2026-11-12 夕方 保護者「MP消費もっと増やしてもいい」：MP 36・38・40（Lv25 の MP 約126 で、続けて呼べるのは3回くらい）
    // 2026-11-13 保護者「クールダウンは1分くらいあってもいい」：待ち時間 15・15・18秒 → 3つとも60秒
    { id: "tm.quick", job: "tamer", star: 1, name: "すばやい構え", desc: "スキルの構えとための時間が、いつも30%短い。", short: "構え", cond: null, passive: { castcut: 0.3 } },
    { id: "tm.tree",  job: "tamer", star: 2, name: "よびだし：大木の魔物", desc: "ためてから、大木の魔物を呼ぶ。敵がいちばん多く入るところを中心に、十字の形で根の大波を起こし、通り道の敵みんなに当たる（草）。新緑の樹海の主をたおしていると覚える。", short: "大木", boss: "tree_boss", cond: { line: "tamer" }, mp: 36, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "tree_boss", stat: "best", color: "#7ae0a8", mult: 3.0, elem: "grass" }] },
    { id: "tm.witch", job: "tamer", star: 3, name: "よびだし：沼の魔女", desc: "ためてから、沼の魔女を呼ぶ。近くの敵の足もとに瘴気の柱を立てる（1体に当たるのは1回だけ）。毒になることがある。瘴気の森の主をたおしていると覚える。", short: "魔女", boss: "witch_boss", cond: { line: "tamer" }, mp: 38, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "witch_boss", stat: "best", color: "#7ae0a8", mult: 3.2, elem: "none", status: { type: "poison", chance: 0.5, dur: 8 } }] },
    { id: "tm.elf",   job: "tamer", star: 4, name: "よびだし：ダークエルフ", desc: "ためてから、ダークエルフを呼ぶ。まわりに闇の玉を6つ回して（さわった敵にも当たる）、近くの敵をねらって1つずつ撃つ。玉は敵をつらぬく（闇）。原生の秘境の主をたおしていると覚える。", short: "エルフ", boss: "elf_boss", cond: { line: "tamer" }, mp: 40, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "elf_boss", stat: "best", color: "#7ae0a8", mult: 1.0, orbs: 6, touch: 0.5, elem: "dark" }] },
    // ★5〜★7：地方2の主（2026-11-22 保護者と決定）。ため・MP・待ち時間は地方1の3体と同じ決まり（MP は★ごとに＋2）。倍率は★が上がるほど少し強い
    { id: "tm.dwarf", job: "tamer", star: 5, name: "よびだし：ドワーフキング", desc: "ためてから、ドワーフキングを呼ぶ。敵がいちばん多い方へ、扇の形に3本、地面から光の柱を順に立てる（木や岩は通りぬける。1体に当たるのは1回だけ。打）。黒鉄の坑道の主をたおしていると覚える。", short: "ドワーフ", boss: "dwarf_boss", cond: { line: "tamer" }, mp: 42, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "dwarf_boss", stat: "best", color: "#7ae0a8", mult: 3.4, elem: "strike" }] },
    { id: "tm.roc",   job: "tamer", star: 6, name: "よびだし：大怪鳥", desc: "ためてから、大怪鳥を呼ぶ。近くの敵のそばに竜巻を2つ起こす。竜巻は4秒のあいだ敵を追いかけて、巻きこむ（1体に当たるのは1秒に1回）。烈風の峰の主をたおしていると覚える。", short: "大怪鳥", boss: "roc_boss", cond: { line: "tamer" }, mp: 44, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "roc_boss", stat: "best", color: "#7ae0a8", mult: 0.9, elem: "none" }] },
    { id: "tm.icefang",job: "tamer", star: 7, name: "よびだし：氷牙獣", desc: "ためてから、氷牙獣を呼ぶ。近くの敵の足もとに、つららを7本次々に落とす（1体に当たるのは1回だけ。水）。おそくなることがある。白銀の霊峰の主をたおしていると覚える。", short: "氷牙獣", boss: "icefang_boss", cond: { line: "tamer" }, mp: 46, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "icefang_boss", stat: "best", color: "#7ae0a8", mult: 3.6, elem: "water", status: { type: "slow", chance: 0.4, dur: 3 } }] },
    // ---------- 最上級職（2026-11-16 暫定。名前は 2026-11-08 保護者の表と 2026-11-15 の案。数字はたたき台で、遊んでみて直す） ----------
    // ★7（star 7）の大技は職業専用（only。2026-11-09 決定）。★1〜★6 は条件が合えばほかの職でも使える
    // 2026-11-22 保護者と決定：召喚士のほかは star 1・3・5 にアクティブ、star 2 にパッシブ（上級職とかぶらないもの）、star 7 に大技。上級職とかぶるパッシブなど20個を消し、残したアクティブ（★7 のほか）の倍率を ×1.1
    // 2026-11-24 保護者と決定：おすすめで上級職の★7（×2.4〜4.2）に負けて選ばれなかったので、ダメージのある技を、1回に出せる合計で ★1 ×3.0・★3 ×3.5・★5 ×4.0 にそろえた（大技はそのまま）
    // 騎士王：大剣の大技（2026-12-02 保護者：最強技の武器がかたよらないよう、剣から大剣に）
    { id: "kk.counter", job: "knightking", star: 1, name: "斬り返し", desc: "1.5秒、大剣を構える（金色の盾が光る）。そのあいだに攻撃を受けると、ダメージを受けずに、まわりを強く斬り返す。受けなかったときは、前を斬る。", short: "斬り返し", cond: { weapons: ["greatsword"] }, mp: 8, ct: 8,
      fx: [{ t: "counter", time: 1.5, hit: { t: "around", vis: "spin", stat: "p", mult: 3, radius: 40, elem: "weapon", color: "#ffd75a" }, miss: { t: "arc", stat: "p", mult: 1.5, elem: "weapon" } }] },   // 2026-11-24 保護者「何が起きてるかわからない」：構えを大きく見せ、1.0→1.5秒
    { id: "kk.aura",  job: "knightking", star: 2, name: "王者の威光", desc: "これをつけた人が仲間にいれば、仲間みんなの物防が8%上がる。", short: "威光", cond: null, passive: { teamPdef: 0.08 } },
    { id: "kk.cross", job: "knightking", star: 3, name: "クロスブレイク", desc: "十字に2回斬る。斬った敵の物防を15秒下げる。", short: "クロス", cond: { weapons: ["greatsword"] }, mp: 12, ct: 8,
      fx: [{ t: "xslash", reach: 26, color: "#ffd75a" }, { t: "rapid", count: 2, interval: 0.16, hit: { t: "arc", stat: "p", mult: 1.75, elem: "weapon", color: "#ffd75a", status: { type: "break", chance: 1, dur: 15 } } }] },   // 2026-11-24 保護者：前に金色の X の斬りあと
    { id: "kk.order", job: "knightking", star: 5, name: "王の号令", desc: "仲間みんなの物攻と魔攻が、60秒のあいだ15%上がる。交代しても続く。", short: "号令", cond: null, mp: 14, ct: 30,
      fx: [{ t: "buff", stat: "patk", pct: 0.15, dur: 60, party: true }, { t: "buff", stat: "matk", pct: 0.15, dur: 60, party: true }] },
    { id: "x.kings",  job: "knightking", star: 7, name: "キングスブレード", desc: "1秒ためて、敵の方へ金色に光る大きな光の帯を放つ。太さは画面の上下の半分くらい、帯の中の敵みんなに当たる（光）。", short: "キングス", cond: { only: "knightking", weapons: ["greatsword"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.0 }, { t: "beam", stat: "p", mult: 4.2, elem: "light", length: 280, width: 135, noCross: true, noWall: true, show: 1.4, grow: 0.3, color: "#ffd75a" }] },   // 2026-11-22 保護者：太さを画面の縦半分（64→135）、十字なし。広くなったので ×4.6→×4.2
    // 大魔導師：大きな攻撃魔法
    { id: "am.prom",  job: "archmage", star: 1, name: "プロミネンス", desc: "前へ、炎の柱が次々にふき上がる（火）。", short: "プロミネンス", cond: { line: "archmage" }, mp: 14, ct: 6,
      fx: [{ t: "blasts", stat: "m", mult: 3, elem: "fire", count: 4, gap: 22, radius: 20, interval: 0.12, color: "#ff8a3d" }] },
    { id: "am.elem",  job: "archmage", star: 2, name: "属性の極意", desc: "弱点をついたときのダメージが、×1.3 から ×1.5 になる。", short: "属性", cond: null, passive: { weak: 0.2 } },
    { id: "am.tempest", job: "archmage", star: 3, name: "テンペスト", desc: "敵がいちばん多く入るところを中心に、十字の形に太い根を地面からつき上げる（草）。1体に当たるのは1回だけ。", short: "テンペスト", cond: { line: "archmage" }, mp: 18, ct: 10,
      fx: [{ t: "roots", stat: "m", mult: 3.5, elem: "grass" }] },   // 2026-11-24 保護者：ダークホールの色ちがいだったので、大木の魔物の根の大波に
    { id: "am.diamond", job: "archmage", star: 5, name: "ダイヤモンドダスト", desc: "まわりの広いところに氷のつぶをふらせる。当たった敵は6秒おそくなる（水）。", short: "ダスト", cond: { line: "archmage" }, mp: 20, ct: 14,
      fx: [{ t: "around", vis: "dust", stat: "m", mult: 4, radius: 110, elem: "water", color: "#bfe8ff", status: { type: "slow", chance: 1, dur: 6 } }] },
    { id: "x.abyss",  job: "archmage", star: 7, name: "アビスゲート", desc: "1.2秒ためて、自分のまわりに暗黒の扉を開く。2秒あまり開いていて、まわりの敵を吸いよせながら何回も当たる（闇）。", short: "アビス", cond: { only: "archmage" }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.2 }, { t: "around", vis: "abyss", stat: "m", mult: 4.0, radius: 72, elem: "dark", color: "#9a5ad0", dur: 2.4, ticks: 6, pull: 45 }] },
    // グランドアーチャー：風の矢と星の矢の雨
    { id: "ga.storm", job: "grandarcher", star: 1, name: "ストームアロー", desc: "風をまとった矢。何体でもつらぬき、はじめに当たったところ（当たらなければ矢の先）に竜巻を残す。竜巻は2.5秒、近くの敵を追いかける（草）。", short: "ストーム", cond: { weapons: ["bow"] }, mp: 8, ct: 5,
      fx: [{ t: "shot", stat: "p", mult: 1.5, elem: "grass", speed: 230, range: 200, size: 3, pierce: true, color: "#9be36a", tornado: { mult: 0.75, life: 2.5 } }] },   // 2026-11-24 保護者：大怪鳥の竜巻を残す。矢 ×1.5＋竜巻 ×0.75 を1秒ごと
    { id: "ga.wind",  job: "grandarcher", star: 2, name: "風読み", desc: "飛ばす攻撃は、遠くの敵ほどダメージが大きい（最大30%）。", short: "風読み", cond: null, passive: { far: 0.3 } },
    { id: "ga.chain", job: "grandarcher", star: 3, name: "チェインアロー", desc: "当たった敵から、近くの敵へ4回とびうつる矢（とびうつるたびに少し弱くなる）。たおした敵からもとびうつる。", short: "チェイン", cond: { weapons: ["bow"] }, mp: 9, ct: 5,
      fx: [{ t: "shot", stat: "p", mult: 3.5, elem: "weapon", speed: 200, range: 180, size: 2, chain: 4, chainRange: 120, chainDecay: 0.85, color: "#a8d8ff" }] },   // 2026-11-24 保護者：2→4回、とびうつる先を 80→120 に、光の線でつなぐ
    { id: "ga.rapid", job: "grandarcher", star: 5, name: "ラピッドショット", desc: "矢をすばやく6本撃つ。", short: "ラピッド", cond: { weapons: ["bow"] }, mp: 12, ct: 7,
      fx: [{ t: "rapid", count: 6, interval: 0.1, hit: { t: "shot", stat: "p", mult: 0.67, elem: "weapon", speed: 250, range: 180, size: 2, color: "#e8f4ff" } }] },
    { id: "x.astral", job: "grandarcher", star: 7, name: "アストラルレイン", desc: "1秒ためて、空から光の矢をななめに降らせる。矢の雨より強い（光）。", short: "アストラル", cond: { only: "grandarcher", weapons: ["bow"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.0 }, { t: "rain", look: "astral", stat: "p", mult: 0.55, elem: "light", count: 26, dist: 70, radius: 60, hitRadius: 20 }] },
    // 武神：大きな一撃と、止まらない連続攻撃
    { id: "ws.rock",  job: "wushen", star: 1, name: "岩石投げ", desc: "大きな岩を投げる。当たると割れて、まわりの敵にも当たる（打）。", short: "岩石", cond: { weapons: ["fist"] }, mp: 10, ct: 6,
      fx: [{ t: "shot", stat: "p", mult: 3, elem: "strike", speed: 150, range: 150, size: 8, rock: true, color: "#b08a60", explode: 28 }] },
    { id: "ws.calm",  job: "wushen", star: 2, name: "不動心", desc: "しびれと眠りに、かからない。", short: "不動心", cond: null, passive: { steady: 1 } },
    { id: "ws.spirit", job: "wushen", star: 3, name: "闘気解放", desc: "15秒のあいだ、ふつうの攻撃の待ち時間が30%短くなる。", short: "闘気", cond: null, mp: 10, ct: 30,
      fx: [{ t: "buff", stat: "wait", pct: -0.30, dur: 15, color: "#ffb84a" }] },
    { id: "ws.meteor", job: "wushen", star: 5, name: "メテオストライク", desc: "高くとんで、拳で地面を打つ。まわりの敵に大きなダメージ（打）。空中は敵の攻撃が当たらない。", short: "メテオ", cond: { weapons: ["fist"] }, mp: 16, ct: 12,
      fx: [{ t: "leap", stay: true, stat: "p", dive: 0, mult: 4, radius: 38, range: 0, up: 0.25, hang: 0.45, down: 0.16, height: 110, elem: "strike", color: "#ffb84a", ground: "#ffb84a" }] },
    { id: "x.musou",  job: "wushen", star: 7, name: "無双乱舞", desc: "0.6秒ためて、敵を追いかけながら7回打つ。", short: "無双乱舞", cond: { only: "wushen", weapons: ["fist"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 0.6 }, { t: "rapid", count: 7, interval: 0.24, chase: 30, hit: { t: "arc", stat: "p", mult: 0.8, elem: "weapon", reach: 22, color: "#ffb84a" } }] },
    // 大司教：生きかえらせ、聖なる光で守る
    { id: "ab.sanct", job: "archbishop", star: 1, name: "サンクチュアリ", desc: "その場に光の輪を20秒出す。中にいると1秒ごとにHPが5%回復し、受けるダメージが15%へる。", short: "聖域", cond: { line: "archbishop" }, mp: 18, ct: 40,
      fx: [{ t: "zone", look: "holy", stat: "m", mult: 0, elem: "light", dist: 0, radius: 40, dur: 20, tick: 1, sanct: { heal: 0.05, cut: 0.15 } }] },   // 2026-11-24 保護者「回復が少なく見える」：1秒 3%→5%、回復のたびに緑に光る
    { id: "ab.grace", job: "archbishop", star: 2, name: "天の恵み", desc: "これをつけた人が仲間にいれば、部屋の敵を全部たおしたとき、仲間みんなのHPが5%回復する。", short: "恵み", cond: null, passive: { teamRoomHp: 0.05 } },
    { id: "ab.resur", job: "archbishop", star: 3, name: "リザレクション", desc: "たおれた仲間みんなを、HP50%でよみがえらせる。", short: "リザレク", cond: { line: "archbishop" }, mp: 40, ct: 120,
      fx: [{ t: "revive", pct: 0.5, all: true }] },
    { id: "ab.astral", job: "archbishop", star: 5, name: "アストラルオーラ", desc: "仲間みんなの物攻・魔攻・物防・魔防が60秒のあいだ10%上がり、HPも少しずつ回復する。交代しても続く。", short: "オーラ", cond: { line: "archbishop" }, mp: 24, ct: 45,
      fx: [{ t: "buff", stat: "patk", pct: 0.10, dur: 60, party: true }, { t: "buff", stat: "matk", pct: 0.10, dur: 60, party: true },
           { t: "buff", stat: "pdef", pct: 0.10, dur: 60, party: true }, { t: "buff", stat: "mdef", pct: 0.10, dur: 60, party: true },
           { t: "regen", pct: 0.2, dur: 60, party: true }] },
    { id: "x.sacred", job: "archbishop", star: 7, name: "セイクレッド", desc: "1秒ためて、ねらった敵のまわりに大きい光の柱を立てる（光）。", short: "セイクレッド", cond: { only: "archbishop" }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.0 }, { t: "pillar", stat: "m", mult: 4.5, elem: "light", radius: 40, range: 170, color: "#fff2a0", dur: 1.8 }] },
    // 魔剣聖：魔法の剣
    { id: "ss.light", job: "swordsaint", star: 1, name: "聖光剣", desc: "15秒のあいだ、剣の攻撃が光になる。", short: "聖光剣", cond: { weapons: ["sword", "greatsword"] }, mp: 6, ct: 15,
      fx: [{ t: "enchant", elem: "light", dur: 15 }] },
    { id: "ss.art",   job: "swordsaint", star: 2, name: "魔剣の極意", desc: "剣に属性をのせる時間が2倍になり、火・水・草・光・闇のダメージがいつも15%強い。", short: "魔剣極意", cond: null, passive: { enchantMul: 1, elemDmg: 0.15 } },
    { id: "ss.wave",  job: "swordsaint", star: 3, name: "スプラッシュブレイド", desc: "自分のまわりに水の玉を6つよび出す。玉は回りながら、さわった敵に当たり、そのあと水の斬撃になって近くの敵へ1つずつ飛んでいく（水。つらぬく）。", short: "スプラッシュ", cond: { weapons: ["sword", "greatsword"] }, mp: 9, ct: 6,
      fx: [{ t: "orbs", stat: "p", mult: 0.6, touch: 0.3, elem: "water", count: 6, color: "#5ab8ff" }] },   // 2026-11-24 保護者：斬空波は地味なので、ダークエルフの大技（回る玉）を水の色で。2026-11-24 名前をスプラッシュブレイドにし、撃つと水の斬撃
    { id: "ss.break", job: "swordsaint", star: 5, name: "スペルブレイク", desc: "斬った敵の魔防を、20秒のあいだ下げる。", short: "スペル", cond: { weapons: ["sword", "greatsword"] }, mp: 8, ct: 8,
      fx: [{ t: "arc", stat: "p", mult: 4, elem: "weapon", color: "#c070ff", status: { type: "mbreak", chance: 1, dur: 20 } }] },
    { id: "x.maen",   job: "swordsaint", star: 7, name: "魔炎連舞", desc: "0.8秒ためて、敵を追いかけながら炎の回転斬りを5回くり返す。まわりの敵みんなに当たる（火）。", short: "魔炎連舞", cond: { only: "swordsaint", weapons: ["sword"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 0.8 }, { t: "rapid", count: 5, interval: 0.42, chase: 40, hit: { t: "around", vis: "spin", stat: "p", mult: 0.8, radius: 30, elem: "fire", color: "#ff8a3d" } }] },
    // 竜騎士：ジャンプと突進
    { id: "dg.fang",  job: "dragoon", star: 1, name: "ドラゴンランス", desc: "とび上がって、近くの敵1体に槍ごととびこむ。ドラゴンダイブを小さくしたもので、まわりには当たらない。空中は敵の攻撃が当たらない。", short: "ランス", cond: { weapons: ["spear"] }, mp: 8, ct: 5,
      fx: [{ t: "leap", stat: "p", dive: 3, mult: 0, noArea: true, track: true, radius: 14, up: 0.2, hang: 0.5, down: 0.14, height: 170, range: 130, elem: "weapon", color: "#7fc8ff" }] },   // 2026-11-24 保護者：竜牙突き（3回突く）は地味なので、1体へのジャンプ攻撃に。画面の上に消えて0.5秒待ってから、ねらった敵を追ってとびこむ
    { id: "dg.heart", job: "dragoon", star: 2, name: "竜の心", desc: "ボスへのダメージが、いつも15%大きい。", short: "竜の心", cond: null, passive: { bossDmg: 0.15 } },
    { id: "dg.rush",  job: "dragoon", star: 3, name: "ドラゴンラッシュ", desc: "敵を通りぬけて突進し、通った敵みんなに当たる。かべでは止まる。", short: "ラッシュ", cond: { weapons: ["spear"] }, mp: 12, ct: 7,
      fx: [{ t: "pierceDash", dist: 90, stat: "p", mult: 3.5, elem: "weapon" }] },
    { id: "dg.roar",  job: "dragoon", star: 5, name: "竜の咆哮", desc: "まわりの敵をしびれさせることがある。仲間みんなの物攻が、60秒のあいだ10%上がる。", short: "咆哮", cond: null, mp: 14, ct: 30,
      fx: [{ t: "around", stat: "p", mult: 0, radius: 56, elem: "none", color: "#7fc8ff", status: { type: "para", chance: 0.5, dur: 2 } }, { t: "buff", stat: "patk", pct: 0.10, dur: 60, party: true }] },
    { id: "x.dive",   job: "dragoon", star: 7, name: "ドラゴンダイブ", desc: "0.8秒ためて高くとび、近くの敵にとびこむ。着地したところに火柱が立ち、まわりに大ダメージ。空中は敵の攻撃が当たらない。", short: "ダイブ", cond: { only: "dragoon", weapons: ["spear"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 0.8 }, { t: "leap", stat: "p", dive: 1.5, mult: 3.5, radius: 48, crack: 80, up: 0.28, down: 0.2, height: 170, hang: 1.0, range: 150, elem: "weapon", color: "#7fc8ff" }] },   // 2026-11-22 保護者：上がり下がりを速く（0.5＋0.4→0.28＋0.2秒）、地割れを大きく（半径34→48）
    // グラディエーター：斧（2026-12-02 保護者：最強技の武器がかたよらないよう、大剣から斧に。もとの剣闘士も斧を持てる）
    { id: "ch.wheel", job: "champion", star: 1, name: "大車輪", desc: "武器をふり回してぐるぐる回りながら、1.6秒のあいだ前へ進む。まわりの敵に何回も当たる。", short: "大車輪", cond: { weapons: ["greatsword", "axe"] }, mp: 10, ct: 6,
      fx: [{ t: "rapid", count: 8, interval: 0.2, step: 7, spinWalk: true, hit: { t: "around", vis: "spin", stat: "p", mult: 0.375, radius: 28, elem: "weapon", push: 1 } }] },   // 2026-11-24 保護者：本当に回りながら進むように（向きが回る）
    { id: "ch.guts",  job: "champion", star: 2, name: "不屈の闘魂", desc: "HPが0になるときに1回だけ、HP1で持ちこたえる（1回の冒険で1回）。", short: "闘魂", cond: null, passive: { lastStand: 1 } },
    { id: "ch.zantetsu", job: "champion", star: 3, name: "斬鉄剣", desc: "1秒ためて、一閃。敵の物防をむしして斬る。盾・氷のよろいなどのかたい守りも斬りさく。", short: "斬鉄剣", cond: { weapons: ["greatsword", "sword", "axe"] }, mp: 12, ct: 9,
      fx: [{ t: "charge", time: 1.0 }, { t: "arc", stat: "p", mult: 3.5, elem: "weapon", reach: 28, arc: 0.9, vis: "issen", noDef: true, noGuard: true, color: "#e8f4ff" }] },   // 2026-11-24 保護者「効果がわかりづらい」：守りの技（ドワーフキングの盾・氷のよろい）もむしし、一閃の光と「斬鉄！」を出す
    { id: "ch.rift",  job: "champion", star: 5, name: "地裂撃", desc: "前の地面を一直線に割る。とどくところの敵みんなに当たる。", short: "地裂撃", cond: { weapons: ["greatsword", "axe"] }, mp: 14, ct: 10,
      fx: [{ t: "arc", stat: "p", mult: 4, elem: "weapon", reach: 72, arc: 0.22, vis: "quake" }] },
    { id: "x.vortex", job: "champion", star: 7, name: "ヴォルテックス", desc: "1秒ためて、破衝撃を2発飛ばしてから迅雷斬。", short: "ヴォルテックス", cond: { only: "champion", weapons: ["axe"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.0 },
           { t: "shot", stat: "p", mult: 1.2, elem: "weapon", speed: 220, range: 170, size: 4, pierce: true, look: "crescent", color: "#ffe7a0", noAim: true }, { t: "pause", time: 0.65 },
           { t: "shot", stat: "p", mult: 1.2, elem: "weapon", speed: 220, range: 170, size: 4, pierce: true, look: "crescent", color: "#ffe7a0", noAim: true }, { t: "pause", time: 0.65 },
           { t: "rapid", count: 6, interval: 0.28, step: 10, hit: { t: "arc", stat: "p", mult: 0.5, elem: "weapon", color: "#fff3a0" } }] },
    // パラディン：槍で守り、聖なる大技
    { id: "hl.judge", job: "holylancer", star: 1, name: "審判の光", desc: "近くの敵みんなの上に、光が落ちる（光）。", short: "審判", cond: { line: "holylancer" }, mp: 16, ct: 12,
      fx: [{ t: "judge", stat: "p", mult: 3, elem: "light", range: 170, radius: 14, color: "#fff2a0" }] },
    { id: "hl.guard", job: "holylancer", star: 2, name: "守護者", desc: "これをつけた人が仲間にいれば、仲間みんなの受けるダメージが5%へる。", short: "守護者", cond: null, passive: { teamCut: 0.05 } },
    { id: "hl.phalanx", job: "holylancer", star: 3, name: "ファランクス", desc: "槍と盾を構えて守りをかためる。8秒のあいだ、受けるダメージが40%へる。", short: "ファランクス", cond: { weapons: ["spear"] }, mp: 10, ct: 25,
      fx: [{ t: "buff", stat: "cut", pct: 0.40, dur: 8, color: "#fff2a0" }] },   // 守っているあいだは体のまわりに光の盾（core.js）
    { id: "hl.field", job: "holylancer", star: 5, name: "聖槍陣", desc: "槍を地面に立てて光を広げ、まわりの敵をおし返す（光）。10秒のあいだ、仲間みんなの受けるダメージが15%へる。", short: "聖槍陣", cond: { weapons: ["spear"] }, mp: 16, ct: 20,
      fx: [{ t: "holyspear", time: 1.2, color: "#fff2a0" }, { t: "lightring", radius: 40, time: 0.45, color: "#fff2a0" },
           { t: "around", stat: "p", mult: 4, radius: 40, elem: "light", push: 25, color: "#fff2a0" }, { t: "buff", stat: "cut", pct: 0.15, dur: 10, party: true }] },   // 2026-11-24 保護者「何が起きてるかわからない」：槍が立ち、光の輪が広がる
    { id: "x.divine", job: "holylancer", star: 7, name: "ディバインエンド", desc: "1.2秒ためて、自分のまわりに光の輪を広げてから、光になって画面のはしまで突進する。通った敵みんなをつらぬく（光）。突進のあいだは敵の攻撃が当たらない。", short: "ディバイン", cond: { only: "holylancer", weapons: ["spear"] }, mp: 24, ct: 20,
      fx: [{ t: "charge", time: 1.2 }, { t: "lightring", radius: 56, time: 0.45, color: "#fff2a0" }, { t: "pause", time: 0.35 }, { t: "pierceDash", stat: "p", mult: 5.0, elem: "light", dist: 300, beam: true, time: 0.55, color: "#fff2a0" }] },   // 2026-11-22 保護者：往復はやめ、0.55秒かけて進んで見えるように
    // 時の賢者：時間をあやつる魔法
    { id: "ts.delay", job: "timesage", star: 1, name: "ディレイ", desc: "まわりの敵の動きと攻撃を、15秒のあいだ半分の速さにする。", short: "ディレイ", cond: { line: "timesage" }, mp: 10, ct: 15,
      fx: [{ t: "around", stat: "m", mult: 0, radius: 64, elem: "none", color: "#8ad8ff", status: { type: "slow", chance: 1, dur: 15 } }] },
    { id: "ts.foresee", job: "timesage", star: 2, name: "先読み", desc: "10%の確率で、敵の攻撃をよける。", short: "先読み", cond: null, passive: { dodge: 0.10 } },
    { id: "ts.accel", job: "timesage", star: 3, name: "アクセル", desc: "仲間みんなが20秒のあいだ、歩く速さが20%上がり、ふつうの攻撃の待ち時間が20%短くなる。交代しても続く。", short: "アクセル", cond: { line: "timesage" }, mp: 14, ct: 30,
      fx: [{ t: "buff", stat: "wait", pct: -0.20, dur: 20, party: true }, { t: "buff", stat: "speed", pct: 0.20, dur: 20, party: true, color: "#8ad8ff" }] },
    { id: "ts.stop",  job: "timesage", star: 5, name: "タイムストップ", desc: "部屋の敵みんなの時間を3秒止める（ボスは1秒）。", short: "ストップ", cond: { line: "timesage" }, mp: 24, ct: 40,
      fx: [{ t: "timestop", dur: 3, boss: 1 }] },
    { id: "x.chrono", job: "timesage", star: 7, name: "クロノフォール", desc: "1.5秒ためて、時空をこえて隕石を画面じゅうに降らせる。部屋の敵みんなに1つずつ当たる。", short: "クロノ", cond: { only: "timesage" }, mp: 28, ct: 30,
      fx: [{ t: "charge", time: 1.5 }, { t: "chrono", stat: "m", mult: 3.0, elem: "none", extra: 10 }] },
    // 召喚士：幻獣を呼ぶ（幻獣は魔王城の主をたおすと開く祠でたおす。まだない）
    { id: "sm.bond",  job: "summoner", star: 1, name: "幻獣の絆", desc: "呼び出しのスキルの待ち時間が、いつも20%短い。", short: "絆", cond: null, passive: { summonCt: 0.2 } },
    // 幻獣を呼ぶ（2026-11-22 から1体ずつ）：魔物使いの呼び出しと同じ形（ため・その幻獣を祠でたおしていると覚える）。魔物使いより一段強く、MP も多い
    { id: "sm.cerberus", job: "summoner", star: 2, name: "よびだし：ケルベロス", desc: "ためてから、幻獣ケルベロスを呼ぶ。特大の火球を、まんなかの1発が近くの敵をねらい、その上下に1発ずつ。これを3回撃つ。火球は敵をつらぬく（1回の3発で1体に当たるのは1回だけ。火）。ケルベロスの祠でケルベロスをたおしていると覚える。", short: "ケルベロス", boss: "cerberus_gj", cond: { line: "summoner" }, mp: 50, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "cerberus_gj", stat: "best", color: "#ffa030", mult: 4.2, elem: "fire" }] },
    { id: "sm.garuda", job: "summoner", star: 3, name: "よびだし：ガルーダ", desc: "ためてから、幻獣ガルーダを呼ぶ。近くの敵に、黒い雷を次々に落とす（8回。1体に当たるのは2回まで。闇）。ガルーダの祠でガルーダをたおしていると覚える。", short: "ガルーダ", boss: "garuda_gj", cond: { line: "summoner" }, mp: 55, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "garuda_gj", stat: "best", color: "#b47aff", mult: 2.3, elem: "dark" }] },
    { id: "sm.levia", job: "summoner", star: 4, name: "よびだし：リヴァイアサン", desc: "ためてから、幻獣リヴァイアサンを呼ぶ。敵がいちばん集まっているところに大渦を起こし、まわりの敵を引きよせながら、何回もダメージを与える（1体に当たるのは0.5秒に1回。水）。リヴァイアサンの祠でリヴァイアサンをたおしていると覚える。", short: "リヴァイア", boss: "levia_gj", cond: { line: "summoner" }, mp: 60, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "levia_gj", stat: "best", color: "#5aa9ff", mult: 1.2, elem: "water" }] },
    { id: "sm.phoenix", job: "summoner", star: 5, name: "よびだし：フェニックス", desc: "ためてから、幻獣フェニックスを呼ぶ。火の鳥が敵の上を3回横切って焼き（1回ごとに1体に1回。火）、たおれていない仲間みんなに「不死鳥の加護」をつける（その階のあいだ、HPが0になったとき1回だけ、HP 1/4 でよみがえる）。フェニックスの祠でフェニックスをたおしていると覚える。", short: "フェニックス", boss: "phoenix_gj", cond: { line: "summoner" }, mp: 65, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "phoenix_gj", stat: "best", color: "#ff8a3d", mult: 2.0, elem: "fire" }] },
    { id: "sm.jormun", job: "summoner", star: 6, name: "よびだし：ヨルムンガンド", desc: "ためてから、幻獣ヨルムンガンドを呼ぶ。敵の多いところを中心に、縦・横・斜めの4本の地割れが2回起き、線の上の敵みんなにダメージ（1回の地割れで1体に1回。闇。毒になることがある）。ヨルムンガンドの祠でヨルムンガンドをたおしていると覚える。", short: "ヨルムン", boss: "jormun_gj", cond: { line: "summoner" }, mp: 70, ct: 60,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "jormun_gj", stat: "best", color: "#7aa84a", mult: 4.0, elem: "dark", status: { type: "venom", chance: 0.4, dur: 6 } }] },
    { id: "sm.gaia", job: "summoner", star: 7, name: "よびだし：ガイア", desc: "ためてから、幻獣ガイアを呼ぶ。部屋じゅうに大地の光の柱がふき出し、敵みんなにダメージ（1体に1回。草。おそくなることがある）。同時に、たおれていない仲間みんなの HP が全回復する。ガイアの祠でガイアをたおしていると覚える。", short: "ガイア", boss: "gaia_gj", cond: { line: "summoner" }, mp: 80, ct: 70,
      fx: [{ t: "charge", time: SUMMON_CHARGE }, { t: "summon", boss: "gaia_gj", stat: "best", color: "#9cff7a", mult: 3.5, elem: "grass", status: { type: "slow", chance: 0.5, dur: 5 } }] }
  ];
  var SKILL = {};
  SKILLS.forEach(function (s) { SKILL[s.id] = s; });

  // 森の敵（深さ1のとき）。res は属性ごとの倍率（1.5＝弱点、0.5＝半減、0＝無効。書いていない属性は1）
  // kind：melee＝近づいて斬る、spear＝少し離れて突く、archer＝離れて矢を撃つ、vine＝動かず、つるで打つ
  var ENEMIES = {
    goblin_sword: {
      name: "ゴブリンの剣士", kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2,
      res: { strike: 1.3, pierce: 0.5 }, speed: 24, r: 6,
      reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#6f8f3e"   // 2026-10-18：休み1.6→1.1秒、構え0.45→0.35秒、一歩ふみこむ
    },
    goblin_spear: {
      name: "ゴブリンの槍兵", kind: "spear", hp: 32, patk: 9, pdef: 3, mdef: 2,
      res: { slash: 1.3 }, speed: 28, r: 6,
      reach: 30, keep: 20, windup: 0.5, cooldown: 1.4, lunge: 4, color: "#7d8f4a"   // 2026-10-18：休み1.9→1.4秒、構え0.6→0.5秒
    },
    goblin_archer: {
      name: "ゴブリンの弓兵", kind: "archer", hp: 36, patk: 7, pdef: 2, mdef: 2,
      res: { pierce: 1.3 }, speed: 32, r: 6,
      keepMin: 64, keepMax: 120, windup: 0.5, cooldown: 2.3, arrowSpeed: 120, color: "#8a9a52"
    },
    vine: {
      name: "つる草の魔物", kind: "vine", hp: 36, patk: 7, pdef: 3, mdef: 4,
      res: { fire: 1.3, water: 0.5, grass: 0 }, speed: 0, r: 7,
      reach: 34, windup: 0.6, cooldown: 2.0, color: "#3f8a3a",
      onHit: { type: "para", chance: 0.2, dur: 3 }
    },
    // キノコの魔物（2026-10-18 保護者が選んだ）：のろい。近づくと、まわりに胞子をまく（毒）。火に弱い。浅い階から出る
    mushroom: {
      name: "キノコの魔物", kind: "spore", hp: 34, patk: 7, pdef: 3, mdef: 3,
      res: { fire: 1.3, strike: 0.5, grass: 0.5 }, speed: 14, r: 6,
      reach: 24, windup: 0.8, cooldown: 2.6, color: "#a85a8a",
      onHit: { type: "poison", chance: 0.6, dur: 6 }
    },
    // 大きな蜂（2026-10-18 保護者が選んだ）：飛んで、じぐざぐに近づき、毒の針でさす。速いが HP は少ない。8階から出る
    bee: {
      name: "大きな蜂", kind: "bee", hp: 18, patk: 8, pdef: 1, mdef: 2,
      res: { pierce: 1.3, fire: 1.3, strike: 0.75 }, speed: 46, r: 5,
      reach: 12, windup: 0.3, cooldown: 1.5, color: "#dad45e",
      onHit: { type: "poison", chance: 0.3, dur: 6 }
    },
    // ---- 瘴気の森（段階2、2026-10-21）。闇の骸骨は、打と光が弱点・刺は半減・闇は効かない ----
    // 骸骨の剣士：ゴブリンの剣士と同じ近づいて斬る敵。少しかたい
    skeleton_sword: {
      name: "骸骨の剣士", kind: "melee", hp: 42, patk: 8, pdef: 5, mdef: 3,
      res: { strike: 1.3, light: 1.3, pierce: 0.5, dark: 0 }, speed: 22, r: 6,
      reach: 14, windup: 0.4, cooldown: 1.2, lunge: 6, color: "#c8ccd4"
    },
    // 骸骨の弓兵：離れて矢を撃つ。紫のフード
    skeleton_archer: {
      name: "骸骨の弓兵", kind: "archer", hp: 34, patk: 7, pdef: 3, mdef: 3,
      res: { strike: 1.3, light: 1.3, pierce: 0.5, dark: 0 }, speed: 28, r: 6,
      keepMin: 64, keepMax: 120, windup: 0.55, cooldown: 2.4, arrowSpeed: 120, color: "#6a3a98"
    },
    // 毒ガエル：はねて近づき（はねているあいだだけ動く）、少し離れたところから毒のつばを吐く（中距離）。水は半減
    frog: {
      name: "毒ガエル", kind: "frog", hp: 30, patk: 7, pdef: 2, mdef: 2,
      res: { water: 0.5, strike: 0.75, slash: 1.25 }, speed: 0, r: 6,
      reach: 72, keep: 44, hopSpeed: 95, hopTime: 0.35, hopEvery: 1.1,
      windup: 0.5, cooldown: 2.4, spitSpeed: 100, color: "#4e8a40",
      onHit: { type: "poison", chance: 0.6, dur: 6 }
    },
    // ---- 瘴気の森の魔法の敵（段階3、2026-10-21）。matk＝魔攻。魔法の攻撃は、仲間の魔防で受ける ----
    // 影の魔導士：離れたところから、闇の玉を撃つ（ゆっくり飛ぶ。魔法のダメージ）。体は弱い。光が弱点
    shadow_mage: {
      name: "影の魔導士", kind: "caster", hp: 30, patk: 4, matk: 10, pdef: 2, mdef: 6,
      res: { light: 1.3, dark: 0, strike: 1.25 }, speed: 24, r: 6,
      keepMin: 70, keepMax: 130, windup: 0.8, cooldown: 2.6, orbSpeed: 85, color: "#6a3a98"
    },
    // 瘴気の霊（6階から）：ふわふわ浮いて近づき、まわりに瘴気をはじけさせる（魔法のダメージ。毒になることがある）。
    // 物理（斬・刺・打）は半減、光が大きな弱点、火も少し効く
    wisp: {
      name: "瘴気の霊", kind: "wisp", hp: 26, patk: 4, matk: 9, pdef: 6, mdef: 2,
      res: { slash: 0.5, pierce: 0.5, strike: 0.5, light: 1.75, fire: 1.25, dark: 0 }, speed: 30, r: 6,
      reach: 18, windup: 0.6, cooldown: 2.0, color: "#b49ad8",
      onHit: { type: "poison", chance: 0.3, dur: 6 }
    },
    // ---- 原生の秘境の物理の敵（段階2、2026-10-25 保護者と決定）。数字は遊んでみてから直す ----
    // オオカミ：2〜3びきの群れで出る（1階から）。速い。まわりを回りながら、すきを見てとびこんでかみつく
    wolf: {
      name: "オオカミ", kind: "wolf", hp: 30, patk: 8, pdef: 2, mdef: 2,
      res: { slash: 1.3, fire: 1.25 }, speed: 48, r: 5,
      reach: 12, circle: 34, windup: 0.35, cooldown: 1.6, lunge: 8, color: "#464c62"
    },
    // ワイルドボア（5階から）：ゆっくり近づき、赤い線で予告してから突進する（よけられる大きめの技。線は走り出す0.3秒前まで向きを合わせ直す）。
    // 壁や岩にぶつかると、2秒ふらつく（すきあり）。近くでは牙でつき上げる。かたくて HP が多い
    boar: {
      name: "ワイルドボア", kind: "boar", hp: 64, patk: 9, pdef: 5, mdef: 2,
      res: { pierce: 1.25, fire: 1.25, strike: 0.75 }, speed: 20, r: 7,
      reach: 12, windup: 0.5, cooldown: 1.8, color: "#7a5230",
      chargeMin: 24, chargeRange: 150, chargeMax: 180, chargeWarn: 0.8, chargeSpeed: 220, chargeMult: 2.2, chargeEvery: 4.5, tired: 2
    },
    // ---- 原生の秘境の魔法の敵（段階3、2026-10-25 保護者と決定）。数字は遊んでみてから直す ----
    // ダークウィスプ（6階から）：ふわふわ漂い、はなれたところから闇の玉を撃つ（ダーク。魔法のダメージ）。
    // ときどき消えて、べつの場所に現れ、すぐに闇の玉を撃つ（blinkEvery〜＋2秒ごと。近くにいられると fleeAfter 秒たてば早めに消える）。
    // 消えかけ・現れかけ（blinkTime 秒ずつ）は攻撃が当たらない。物理（斬・刺・打）は半減、光が大きな弱点
    dark_wisp: {
      name: "ダークウィスプ", kind: "dwisp", hp: 28, patk: 4, matk: 11, pdef: 6, mdef: 3,
      res: { slash: 0.5, pierce: 0.5, strike: 0.5, light: 1.75, dark: 0 }, speed: 22, r: 6,
      keepMin: 60, keepMax: 120, windup: 0.7, cooldown: 2.4, orbSpeed: 95, color: "#3a1a5a",
      blinkEvery: 5.5, blinkTime: 0.35, fleeGap: 26, fleeAfter: 2.5, appearMin: 70, appearMax: 130
    },
    // ---- 黒鉄の坑道の敵（地方2の段階2、2026-10-27 保護者と決定）。数字は遊んでみてから直す ----
    // 前半（1〜5階）は盗賊の子分（人間。絵は保護者が描く）に魔物、後半（7〜11階）はドワーフ（絵は保護者が描く）に魔物。
    // 盗賊の剣士とドワーフの戦士は刺が弱点（盗賊は軽い服、ドワーフはよろいのすき間を突く。ドワーフは斬が半減）。
    // 2026-11-06 保護者：刺が弱点の敵が多すぎて弓ばかり有利なので、弓使いは斬、大コウモリは火、鎚使いは打を弱点にした
    // 盗賊の剣士：短剣で近づいて斬る。すばやい
    thief_sword: {
      name: "盗賊の剣士", kind: "melee", hp: 34, patk: 8, pdef: 3, mdef: 2,
      res: { pierce: 1.3 }, speed: 34, r: 6,
      reach: 13, windup: 0.3, cooldown: 1.0, lunge: 8, color: "#5a4a6a"
    },
    // 盗賊の弓使い：離れて矢を撃つ。斬が弱点（近づいて斬る）
    thief_archer: {
      name: "盗賊の弓使い", kind: "archer", hp: 30, patk: 7, pdef: 2, mdef: 2,
      res: { slash: 1.3 }, speed: 34, r: 6,
      keepMin: 64, keepMax: 120, windup: 0.5, cooldown: 2.1, arrowSpeed: 130, color: "#4a5a3a"
    },
    // 大コウモリ：飛んで（水や穴の上も通る）、じぐざぐに近づいてかみつく。速いが HP は少ない。火が弱点、打は半減
    bat: {
      name: "大コウモリ", kind: "bee", fly: true, hp: 18, patk: 7, pdef: 1, mdef: 2,
      res: { fire: 1.3, strike: 0.5 }, speed: 54, r: 5,
      reach: 12, windup: 0.3, cooldown: 1.4, color: "#3a1a5a"
    },
    // 岩の虫：岩のからをかぶった虫。のろいが、かたくて HP が多い。打が弱点、斬と刺は半減
    rock_worm: {
      name: "岩の虫", kind: "melee", hp: 58, patk: 9, pdef: 7, mdef: 3,
      res: { strike: 1.3, slash: 0.5, pierce: 0.5 }, speed: 14, r: 7,
      reach: 13, windup: 0.55, cooldown: 1.7, lunge: 4, color: "#757161"
    },
    // ドワーフの戦士：斧で斬る。かたい
    dwarf_axe: {
      name: "ドワーフの戦士", kind: "melee", hp: 58, patk: 10, pdef: 7, mdef: 3,
      res: { pierce: 1.3, slash: 0.5 }, speed: 22, r: 6,
      reach: 14, windup: 0.45, cooldown: 1.4, lunge: 5, color: "#8a5428"
    },
    // ドワーフの鎚使い：ハンマーで重い一撃（当たるとしびれることがある）。構えが長い。打が弱点（重いよろいをへこませる）、斬は半減
    dwarf_hammer: {
      name: "ドワーフの鎚使い", kind: "melee", hp: 62, patk: 13, pdef: 7, mdef: 3,
      res: { strike: 1.3, slash: 0.5 }, speed: 18, r: 6,
      reach: 16, windup: 0.75, cooldown: 2.0, lunge: 4, color: "#6a6474",
      onHit: { type: "para", chance: 0.3, dur: 2 }
    },
    // 火トカゲ：少しはなれたところから、火の玉を吐く（とどく距離は短い）。水が弱点、火は効かない
    fire_lizard: {
      name: "火トカゲ", kind: "lizard", hp: 36, patk: 9, pdef: 3, mdef: 3,
      res: { water: 1.3, fire: 0, slash: 1.25 }, speed: 26, r: 6,
      reach: 70, keep: 46, windup: 0.6, cooldown: 2.2, fireSpeed: 115, color: "#d04648"
    },
    // 水のスライム：はねて近づき、水のつぶを飛ばす。斬と刺は半減、草が弱点、水は効かない
    slime: {
      name: "水のスライム", kind: "frog", hp: 40, patk: 8, pdef: 3, mdef: 3,
      res: { slash: 0.5, pierce: 0.5, grass: 1.3, water: 0 }, speed: 0, r: 6,
      reach: 60, keep: 40, hopSpeed: 80, hopTime: 0.4, hopEvery: 1.3,
      windup: 0.5, cooldown: 2.4, spitSpeed: 100, color: "#597dce", water: true
    },
    // 光の精（9階から）：ふわふわ浮いて近づき、まわりに光をはじけさせる（魔法のダメージ）。
    // 物理（斬・刺・打）は半減、闇が大きな弱点、光は効かない
    light_sprite: {
      name: "光の精", kind: "wisp", hp: 28, patk: 4, matk: 10, pdef: 6, mdef: 4,
      res: { slash: 0.5, pierce: 0.5, strike: 0.5, dark: 1.75, light: 0 }, speed: 30, r: 6,
      reach: 18, windup: 0.6, cooldown: 2.0, color: "#f0d070", glow: true
    },
    // ---- 烈風の峰の敵（地方2の山。段階2、2026-11-08 保護者と決定）。数字は遊んでみてから直す ----
    // 弱点がかたよらないように、火（ハーピー・雪オオカミ）・斬（山ヤギ）・打（岩の子ゴーレム）・闇（風の精）に分けた。刺が弱点の敵はいない
    // ハーピー：空を飛ぶ（水や崖の上も通る）。じぐざぐに近づいて、かぎづめで引っかく。火が弱点
    harpy: {
      name: "ハーピー", kind: "bee", fly: true, hp: 26, patk: 9, pdef: 2, mdef: 3,
      res: { fire: 1.3, strike: 0.75 }, speed: 50, r: 6,
      reach: 13, windup: 0.35, cooldown: 1.5, color: "#7a8ac0"
    },
    // 山ヤギ：ワイルドボアと同じく、赤い線で予告してから角で突進する。岩にぶつかるとふらつく。斬が弱点、打はいまひとつ
    goat: {
      name: "山ヤギ", kind: "boar", hp: 52, patk: 9, pdef: 4, mdef: 2,
      res: { slash: 1.3, strike: 0.75 }, speed: 26, r: 7,
      reach: 12, windup: 0.45, cooldown: 1.6, color: "#d8d0c0",
      chargeMin: 24, chargeRange: 160, chargeMax: 190, chargeWarn: 0.7, chargeSpeed: 240, chargeMult: 2.0, chargeEvery: 4, tired: 1.6
    },
    // 岩の子ゴーレム：岩の体。のろいが、かたくて HP が多い。こぶしで重い一撃。打が弱点、斬と刺は半減
    golem_kid: {
      name: "岩の子ゴーレム", kind: "melee", hp: 64, patk: 11, pdef: 8, mdef: 3,
      res: { strike: 1.3, slash: 0.5, pierce: 0.5 }, speed: 14, r: 7,
      reach: 14, windup: 0.7, cooldown: 1.9, lunge: 4, color: "#8a8478"
    },
    // 風の精（4階から）：ふわふわ浮いて、はなれたところから風の刃を飛ばす（魔法のダメージ）。
    // 体のまわりの風が矢をそらすので、刺は半減。斬・打もいまひとつ。闇が弱点
    wind_sprite: {
      name: "風の精", kind: "caster", fly: true, hp: 30, patk: 4, matk: 11, pdef: 4, mdef: 5,
      res: { pierce: 0.5, slash: 0.75, strike: 0.75, dark: 1.3 }, speed: 30, r: 6,
      keepMin: 60, keepMax: 120, windup: 0.6, cooldown: 2.3, orbSpeed: 120, color: "#a8e0c8", wind: true
    },
    // 雪オオカミ（7階から）：オオカミと同じく群れで回りこみ、すきを見てかみつく。オオカミより少し強い。火が弱点
    snow_wolf: {
      name: "雪オオカミ", kind: "wolf", hp: 36, patk: 9, pdef: 3, mdef: 2,
      res: { fire: 1.3, water: 0.75 }, speed: 50, r: 5,
      reach: 12, circle: 34, windup: 0.35, cooldown: 1.5, lunge: 8, color: "#dfe6ee"
    },
    // ---- 白銀の霊峰の敵（地方2の雪山。段階2、2026-11-09 保護者と決定）。数字は遊んでみてから直す ----
    // 弱点：火（雪男・氷のスライム）・打（氷の精）・刺（ペンギンの兵隊。刺が弱点の敵がいなかったので1種類だけ）
    // 雪男：のしのし近づいて、こぶしでなぐる。はなれていると、雪玉を投げる（throw*）。火が弱点、打はいまひとつ（分厚い毛皮）
    yeti: {
      name: "雪男", kind: "melee", hp: 60, patk: 11, pdef: 5, mdef: 2,
      res: { fire: 1.3, strike: 0.75 }, speed: 18, r: 7,
      reach: 14, windup: 0.55, cooldown: 1.8, lunge: 4, color: "#f4f8fc",
      throwRange: 110, throwEvery: 3.5, throwWindup: 0.7, ballSpeed: 110
    },
    // 氷の精：ふわふわ浮いて、はなれたところから氷のつぶてを撃つ（魔法のダメージ）。たたけばくだけるので打が弱点、刺は半減、水は効きにくい
    ice_sprite: {
      name: "氷の精", kind: "caster", fly: true, hp: 30, patk: 4, matk: 12, pdef: 4, mdef: 5,
      res: { strike: 1.3, pierce: 0.5, water: 0.5 }, speed: 30, r: 6,
      keepMin: 60, keepMax: 120, windup: 0.6, cooldown: 2.3, orbSpeed: 130, color: "#7ac8f0", ice: true
    },
    // 氷のスライム：はねて動き、氷のつぶを吐く。たおすと、小さい2つに分かれる（split。小さいほうは経験値や物を落とさない）。
    // 火が弱点、斬・刺はいまひとつ、水は効かない
    ice_slime: {
      name: "氷のスライム", kind: "frog", hp: 44, patk: 9, pdef: 3, mdef: 3,
      res: { fire: 1.3, slash: 0.75, pierce: 0.75, water: 0 }, speed: 0, r: 6,
      reach: 60, keep: 40, hopSpeed: 80, hopTime: 0.4, hopEvery: 1.3,
      windup: 0.5, cooldown: 2.4, spitSpeed: 100, color: "#bfe6f8", ice: true, split: "ice_slime_mini"
    },
    ice_slime_mini: {
      name: "氷のスライムの子", kind: "frog", hp: 16, patk: 6, pdef: 2, mdef: 2,
      res: { fire: 1.3, slash: 0.75, pierce: 0.75, water: 0 }, speed: 0, r: 4,
      reach: 50, keep: 30, hopSpeed: 90, hopTime: 0.35, hopEvery: 1.1,
      windup: 0.5, cooldown: 2.6, spitSpeed: 100, color: "#bfe6f8", ice: true
    },
    // ペンギンの兵隊：かぶとをかぶったペンギン。山ヤギと同じく、赤い線で予告してから腹ばいですべって突っこむ。
    // 岩にぶつかるとふらつく。刺が弱点（槍や弓が活きる）、水は効きにくい
    penguin: {
      name: "ペンギンの兵隊", kind: "boar", hp: 46, patk: 9, pdef: 4, mdef: 2,
      res: { pierce: 1.3, water: 0.5 }, speed: 22, r: 6,
      reach: 12, windup: 0.45, cooldown: 1.6, color: "#2a3248",
      chargeMin: 24, chargeRange: 170, chargeMax: 200, chargeWarn: 0.7, chargeSpeed: 260, chargeMult: 1.8, chargeEvery: 3.5, tired: 1.6, chargeWord: "すべりこみの構え！"
    },
    // ---- 水晶の鍾乳洞の敵（地方3の最初のダンジョン。段階2、2026-11-14 Claude の案）。数字は遊んでみてから直す ----
    // 弱点がかたよらないように、打（洞くつガニ）・草（地底の半魚人）・闇（水晶の精）・斬（水晶コウモリ）に分けた
    // 洞くつガニ：背中に水晶が生えた大きなカニ。のろいが、かたくて HP が多い。はさみで重い一撃。打が弱点（からをわる）、斬と刺と水は半減
    cave_crab: {
      name: "洞くつガニ", kind: "melee", hp: 58, patk: 10, pdef: 8, mdef: 3,
      res: { strike: 1.3, slash: 0.5, pierce: 0.5, water: 0.5 }, speed: 18, r: 7,
      reach: 14, windup: 0.5, cooldown: 1.6, lunge: 5, color: "#c84a3a"
    },
    // 地底の半魚人：三つまたの槍で、少しはなれたところから突く（ゴブリンの槍兵と同じ動き）。草が弱点、水は効かない
    fishman: {
      name: "地底の半魚人", kind: "spear", hp: 44, patk: 10, pdef: 4, mdef: 3,
      res: { grass: 1.3, water: 0 }, speed: 30, r: 6,
      reach: 32, keep: 22, windup: 0.5, cooldown: 1.4, lunge: 4, color: "#3a8a8a"
    },
    // 水晶の精（3階から）：ふわふわ浮いて、はなれたところから水晶のかけらを撃つ（魔法のダメージ）。
    // かたいので刺は半減、光は効かない（光をはね返す）、闇が弱点
    crystal_sprite: {
      name: "水晶の精", kind: "caster", fly: true, hp: 30, patk: 4, matk: 12, pdef: 5, mdef: 5,
      res: { dark: 1.3, light: 0, pierce: 0.5 }, speed: 30, r: 6,
      keepMin: 60, keepMax: 120, windup: 0.6, cooldown: 2.3, orbSpeed: 130, color: "#a8a0ff", ice: true
    },
    // 水晶コウモリ：大コウモリと同じく飛んで（水の上も通る）、じぐざぐに近づいてかみつく。うすい羽なので斬が弱点、打はいまひとつ
    crystal_bat: {
      name: "水晶コウモリ", kind: "bee", fly: true, hp: 20, patk: 8, pdef: 2, mdef: 2,
      res: { slash: 1.3, strike: 0.75 }, speed: 54, r: 5,
      reach: 12, windup: 0.3, cooldown: 1.4, color: "#4a7ad0"
    },
    // ---- しずみの湖底神殿の敵（地方3の2つ目のダンジョン。段階2、2026-11-18 Claude の案）。数字は遊んでみてから直す ----
    // 弱点がかたよらないように、水（神殿の石像兵）・刺（神殿ウツボ）・斬（神殿クラゲ）・光（しずみの神官）に分けた。地底の半魚人（草）も続けて出る
    // 神殿の石像兵：神殿を守る石の兵隊。剣でなぐる。かたくて、斬と刺は半減。水がしみこむと、もろくなる（水が弱点）
    stone_guard: {
      name: "神殿の石像兵", kind: "melee", hp: 56, patk: 10, pdef: 8, mdef: 4,
      res: { water: 1.3, slash: 0.5, pierce: 0.5 }, speed: 20, r: 6,
      reach: 14, windup: 0.5, cooldown: 1.5, lunge: 6, color: "#6e8c8e"
    },
    // 神殿ウツボ：石のすきまから、赤い線で予告してからまっすぐとびかかる（ワイルドボアと同じ動き。壁や柱にぶつかるとふらつく）。刺が弱点、水は効かない
    moray: {
      name: "神殿ウツボ", kind: "boar", hp: 44, patk: 9, pdef: 4, mdef: 2,
      res: { pierce: 1.3, water: 0 }, speed: 22, r: 6,
      reach: 12, windup: 0.45, cooldown: 1.6, color: "#a8a038",
      chargeMin: 24, chargeRange: 160, chargeMax: 190, chargeWarn: 0.75, chargeSpeed: 250, chargeMult: 1.8, chargeEvery: 4, tired: 1.6, chargeWord: "とびかかる構え！"
    },
    // 神殿クラゲ（3階から）：ふわふわ浮いて近づき、まわりに電気をはじけさせる（瘴気の霊と同じ動き。魔法のダメージ。しびれることがある）。
    // やわらかいので打は半減、うすい体は斬が弱点、水は効かない
    jelly: {
      name: "神殿クラゲ", kind: "wisp", hp: 30, patk: 4, matk: 11, pdef: 3, mdef: 4,
      res: { slash: 1.3, strike: 0.5, water: 0 }, speed: 26, r: 6,
      reach: 18, windup: 0.6, cooldown: 2.0, color: "#f0a0d8", zap: true,
      onHit: { type: "para", chance: 0.25, dur: 1.5 }
    },
    // しずみの神官（後半の6階から）：神殿にしずんだ神官のたましい。はなれたところから水の玉を撃つ（影の魔導士と同じ動き。魔法のダメージ）。
    // 光が弱点、闇と水は効かない
    priest: {
      name: "しずみの神官", kind: "caster", hp: 32, patk: 4, matk: 12, pdef: 2, mdef: 6,
      res: { light: 1.3, dark: 0, water: 0 }, speed: 24, r: 6,
      keepMin: 70, keepMax: 130, windup: 0.8, cooldown: 2.4, orbSpeed: 95, color: "#3a8ab0", water: true
    },
    // ---- 紅蓮の火山の敵（地方3の3つ目のダンジョン。段階2、2026-11-20 Claude の案）。数字は遊んでみてから直す ----
    // どれも火は効かない。弱点がかたよらないように、水（溶岩スライム・火トカゲ）・打（溶岩の岩人形）・刺（炎のコウモリ）・闇（炎の精）に分けた
    // 溶岩スライム：はねて動き、火のつぶを吐く。たおすと、小さい2つに分かれる（氷のスライムと同じ）。水が弱点、斬・刺はいまひとつ
    lava_slime: {
      name: "溶岩スライム", kind: "frog", hp: 46, patk: 9, pdef: 3, mdef: 3,
      res: { water: 1.3, slash: 0.75, pierce: 0.75, fire: 0 }, speed: 0, r: 6,
      reach: 60, keep: 40, hopSpeed: 80, hopTime: 0.4, hopEvery: 1.3,
      windup: 0.5, cooldown: 2.4, spitSpeed: 100, color: "#f06a18", fire: true, split: "lava_slime_mini"
    },
    lava_slime_mini: {
      name: "溶岩スライムの子", kind: "frog", hp: 16, patk: 6, pdef: 2, mdef: 2,
      res: { water: 1.3, slash: 0.75, pierce: 0.75, fire: 0 }, speed: 0, r: 4,
      reach: 50, keep: 30, hopSpeed: 90, hopTime: 0.35, hopEvery: 1.1,
      windup: 0.5, cooldown: 2.6, spitSpeed: 100, color: "#f06a18", fire: true
    },
    // 炎のコウモリ：飛んで（溶岩の上も通る）、じぐざぐに近づいてかみつく。刺が弱点（矢で落とす）、打はいまひとつ
    flame_bat: {
      name: "炎のコウモリ", kind: "bee", fly: true, hp: 22, patk: 8, pdef: 2, mdef: 2,
      res: { pierce: 1.3, strike: 0.75, fire: 0 }, speed: 54, r: 5,
      reach: 12, windup: 0.3, cooldown: 1.4, color: "#d84410"
    },
    // 溶岩の岩人形：体のすきまに溶岩が光る岩の人形。のろいが、かたくて HP が多い。打が弱点、斬と刺は半減
    magma_golem: {
      name: "溶岩の岩人形", kind: "melee", hp: 64, patk: 11, pdef: 8, mdef: 3,
      res: { strike: 1.3, slash: 0.5, pierce: 0.5, fire: 0 }, speed: 14, r: 7,
      reach: 14, windup: 0.7, cooldown: 1.9, lunge: 4, color: "#584440"
    },
    // 炎の精（3階から）：ふわふわ浮いて、はなれたところから大きな火の玉を撃つ（魔法のダメージ）。闇が弱点、刺は半減
    fire_sprite: {
      name: "炎の精", kind: "caster", fly: true, hp: 30, patk: 4, matk: 12, pdef: 4, mdef: 5,
      res: { dark: 1.3, pierce: 0.5, fire: 0 }, speed: 30, r: 6,
      keepMin: 60, keepMax: 120, windup: 0.6, cooldown: 2.3, orbSpeed: 120, color: "#f08a28", fire: true
    },
    // ---- 魔王城の敵（2026-12-14 保護者の案「闇の騎士、ガーゴイルはプラスでいてもいいかも」）。もとのダンジョンの敵にまぜて出す（dungeon.js の castleMix）。
    //   どちらも闇は効かない。弱点がかたよらないように、闇の騎士は光、ガーゴイルは打。数字は仮（遊んでみて直す）
    // 闇の騎士：黒いよろいの騎士。大剣で重い一撃（構えが長い）。かたい。光が弱点、斬と刺はいまひとつ
    dark_knight: {
      name: "闇の騎士", kind: "melee", castleFoe: true, hp: 66, patk: 13, pdef: 9, mdef: 5,
      res: { light: 1.3, slash: 0.75, pierce: 0.75, dark: 0 }, speed: 22, r: 7,
      reach: 18, windup: 0.6, cooldown: 1.5, lunge: 10, color: "#3a2a4e"
    },
    // ガーゴイル：石の体の魔物。飛んで（溶岩や穴の上も通る）、じぐざぐに近づいてかぎづめで引っかく。打が弱点、斬と刺はいまひとつ
    gargoyle: {
      name: "ガーゴイル", kind: "bee", fly: true, castleFoe: true, hp: 40, patk: 11, pdef: 6, mdef: 4,
      res: { strike: 1.3, slash: 0.75, pierce: 0.75, dark: 0 }, speed: 48, r: 6,
      reach: 13, windup: 0.35, cooldown: 1.4, color: "#6a6474"
    },
    // モンスターの巣（段階5、2026-10-22）：瘴気の森の寄り道の部屋に、ときどきある。泡立つ毒の沼。
    // 動かず攻撃もしないが、数秒ごとに敵を出す（core.js）。こわすと敵は出なくなる。
    // fixed：押されない・吸いよせられない・チャームが効かない。notInBook：図鑑に出さない。数字は遊んでみてから直す
    nest: {
      name: "モンスターの巣", kind: "nest", fixed: true, notInBook: true, hp: 120, patk: 0, pdef: 4, mdef: 4,
      res: {}, speed: 0, r: 13, color: "#6a3a98",
      every: 4.5, first: 1.5, roomMax: 5, total: 10
    },
    // ---- 訓練場の像（2026-10-21 保護者の案）。ゴブリンの剣士の形と強さで、深さ trainDepth のときと同じ。
    //   2026-11-30（保護者「弱すぎる」）：trainHp・trainAtk で HP と攻撃を上のせ。その深さのダンジョンのふつうの敵には foeHp（×1.9〜2.3）が
    //   かかるのに、像にはかかっていなかった。今は「その階のふつうの敵より少し強い」くらい（core.js の spawnStatue）。
    //   プラチナ（湖底神殿 1階）・黒曜（火山 1階）・ダイヤ（魔王城くらい）を足した（鉄・鋼・ミスリルは 2026-11-09）
    // 弱点・攻撃してくるかは、宿屋の訓練場で選ぶ。training：図鑑には出さない ----
    statue_wood:     { name: "木像", training: true, trainDepth: 1, trainHp: 1.5, trainAtk: 1.2, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#a87a4a" },
    statue_stone:    { name: "石像", training: true, trainDepth: 8, trainHp: 1.6, trainAtk: 1.2, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#8595a1" },
    statue_bronze:   { name: "銅像", training: true, trainDepth: 15, trainHp: 1.8, trainAtk: 1.2, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#c08440" },
    statue_iron:     { name: "鉄像", training: true, trainDepth: 25, trainHp: 2.3, trainAtk: 1.3, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#6e7482" },
    statue_steel:    { name: "鋼像", training: true, trainDepth: 40, trainHp: 2.2, trainAtk: 1.3, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#8ea4bc" },
    statue_mithril:  { name: "ミスリル像", training: true, trainDepth: 52, trainHp: 2.2, trainAtk: 1.3, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#a0e0e8" },
    statue_platinum: { name: "プラチナ像", training: true, trainDepth: 86, trainHp: 2.2, trainAtk: 1.3, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#e6e8f0" },
    statue_obsidian: { name: "黒曜像", training: true, trainDepth: 98, trainHp: 2.3, trainAtk: 1.35, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#3a2a3e" },
    statue_diamond:  { name: "ダイヤ像", training: true, trainDepth: 112, trainHp: 2.5, trainAtk: 1.4, kind: "melee", hp: 40, patk: 8, pdef: 5, mdef: 2, res: {}, speed: 24, r: 6, reach: 14, windup: 0.35, cooldown: 1.1, lunge: 6, color: "#bff4ff" },
    // 大オオカミが遠ぼえで呼ぶ。速いが弱い
    wolf_pup: {
      name: "子オオカミ", kind: "melee", hp: 20, patk: 6, pdef: 2, mdef: 1,
      res: { slash: 1.3 }, speed: 44, r: 5,
      reach: 12, windup: 0.35, cooldown: 1.3, color: "#8a8f9a"
    },
    // ボス（段階4-3）。HP はたたき台 docs/draft.md 2 のまま。物攻・物防・魔防は、たたき台にないので仮の数字（遊んでみて直す）
    // 2026-10-18 保護者と決定：攻撃を1.3倍に、ふつうの攻撃と大技の間かくを約2割短く（HP はそのまま）
    wolf_boss: {
      name: "大オオカミ", kind: "wolf_boss", boss: true, hp: 600, patk: 17, pdef: 6, mdef: 4,
      res: { slash: 1.3, fire: 1.3 }, speed: 34, r: 12,
      reach: 18, windup: 0.5, cooldown: 1.1, color: "#6e7280",
      chargeWarn: 0.9, chargeSpeed: 280, chargeMult: 3.5, chargeEvery: 5.5, howlEvery: 13
    },
    tree_boss: {
      name: "大木の魔物", kind: "tree_boss", boss: true, hp: 1500, patk: 23, pdef: 7, mdef: 5,
      res: { fire: 1.3, water: 0.5, grass: 0 }, speed: 0, r: 18,
      reach: 40, windup: 0.6, cooldown: 1.25, color: "#5a3d22",
      rootWarn: 1.2, rootMult: 3.0, rootEvery: 8, rootEveryHalf: 5, pollenEvery: 10, pollenRadius: 80, seedSpeed: 110
    }
  };

  // ---- 瘴気の森のボス（段階4、2026-10-21）。数字は仮（遊んでみてから直す） ----
  // 大ガマ（5階）：はねて近づき、舌でたたく。沼にもぐって、予告の輪のところから飛び出す（大技）。毒の雨。HP が半分になると毒ガエルを呼ぶ
  ENEMIES.frog_boss = {
    name: "大ガマ", kind: "frog_boss", boss: true, hp: 1400, patk: 26, matk: 0, pdef: 8, mdef: 6,
    res: { water: 0.5, strike: 0.75, slash: 1.25 }, speed: 0, r: 16,
    reach: 30, windup: 0.5, cooldown: 1.3, hopSpeed: 120, hopTime: 0.4, hopEvery: 1.1, color: "#4e7a3a",
    // 2026-10-22：かわせなかったので、予告 1.1→1.4秒、輪 30→26、輪がとまるのは出る 0.9 秒前（前は0.35秒前）
    // 2026-11-01 保護者の感想（簡単になった。2回に1回は当たるように）：輪 26→32、輪がとまるのは出る 0.9→0.75 秒前。
    //   止まっていると、輪がとまってから外へ出るのに 0.73 秒かかる（ほぼ当たる）。歩きつづけていれば輪が少しおくれるので、すぐ動けばよけられる
    diveEvery: 7, diveEveryHalf: 5, diveWarn: 1.4, diveLock: 0.75, diveRadius: 32, diveMult: 3.0,
    rainEvery: 9, rainWarn: 0.9, rainRadius: 16, rainMult: 0.8
  };
  // 沼の魔女（10階・主）：魔法が中心。離れたところから闇の玉を3つ。近づくと消えて、べつの場所に現れる。
  // 瘴気の柱（大技。地面の紫の輪で予告）、瘴気の霊を呼ぶ。光が弱点、闇は効かない、斬はいまひとつ
  ENEMIES.witch_boss = {
    name: "沼の魔女", kind: "witch_boss", boss: true, hp: 2600, patk: 18, matk: 32, pdef: 7, mdef: 12,
    res: { light: 1.3, dark: 0, strike: 1.25, slash: 0.6 }, speed: 20, r: 10,   // 斬はいまひとつ（2026-11-01 保護者の希望：剣で簡単にたおせたので）
    keepMin: 70, keepMax: 130, windup: 0.6, cooldown: 2.2, orbSpeed: 95, color: "#4a2e72",
    pillarEvery: 9, pillarEveryHalf: 6, pillarWarn: 1.2, pillarRadius: 22, pillarMult: 2.6,
    // 2026-10-22 保護者の感想（遠くから攻撃できないと当てられない）で、近くで戦えるようにした：
    // 近くに nearTime 秒いられてから消える（すぐには消えない）・消えたあとは近め（appearMin〜appearMax）に現れて、tired 秒ふらつく（すきあり）・
    // 瘴気の柱のあとも tired 秒ふらつく・はなれるのをゆっくりに（前は speed 30、keepMin 90、keepMax 150、消えるのは6秒ごと（HP半分から4秒）で近づくとすぐ）
    blinkEvery: 10, blinkEveryHalf: 7, nearTime: 1.5, appearMin: 60, appearMax: 110, tired: 2.0, summonEvery: 16
  };

  // ---- 黒鉄の坑道のボス（地方2の段階3、2026-11-03 保護者と決定）。数字は仮（遊んでみてから直す） ----
  // 盗賊のおかしら（6階・中ボス）：すばやく近づいて剣で2回斬る（HP半分から3回）。
  //   影走り：床に赤い線で予告 → その線を一気に走りぬけて斬る（線から出ればよけられる）。
  //   爆弾投げ：こちらの足もとに爆弾（落ちる場所に輪で予告。HP半分から3つ）。HP が半分になると、子分（盗賊の剣士と弓使い）を1回だけ呼ぶ。
  //   HP 半分から速くなる（動き・斬り・大技の間かく）。刺が弱点（子分と同じ）
  // 2026-11-11 保護者（子どもが Lv28 の剣闘士でおかしらを楽にたおし、爆弾で7・大技で30くらいしか受けなかった）：坑道と峰のボスの物攻が、
  //   深さで上がるまわりの敵より低かったので（霊峰のボスを 2026-11-09 に直したのと同じ理由）、大技がその階の体力の12〜17%になるように上げた：
  //   おかしら 36→58、ドワーフキング 40→62、ラフレシア 38→66、大怪鳥 42→70。氷牙獣のつららは ×2.2→×1.8（大怪鳥からの上がり方を小さく）
  ENEMIES.bandit_boss = {
    // 2026-11-03 保護者：Lv19（ゴーレムをたおしたところ）で普通に勝てた。斬が効きにくいゴーレムと、剣で戦うとほぼ同じだったので、
    //   坑道6階に来るころ（Lv24〜25くらい）に合わせて強くした：HP 3400→4800、物攻 30→36、物防 9→11
    name: "盗賊のおかしら", kind: "bandit_boss", boss: true, hp: 4800, patk: 58, matk: 0, pdef: 11, mdef: 8,
        res: { pierce: 1.3 }, speed: 40, speedHalf: 52, r: 12, color: "#8a5a36",
    reach: 20, windup: 0.4, windupHalf: 0.3, cooldown: 1.1, cooldownHalf: 0.75, slashes: 2, slashesHalf: 3, slashGap: 0.2, slashMult: 0.8,
    dashEvery: 8, dashEveryHalf: 6, dashWarn: 0.9, dashWarnHalf: 0.75, dashSpeed: 300, dashMult: 2.0,
    bombEvery: 10, bombEveryHalf: 7, bombCount: 1, bombCountHalf: 3, bombWindup: 0.5, bombWarn: 1.1, bombRadius: 26, bombMult: 1.8
  };

  // ドワーフキング（12階・主。2026-11-07。絵は保護者の Gemini の絵をもとに Claude が描きなおした）：おかしら（すばやく詰める）・ダークエルフ（はなれて撃つ）とちがい、
  //   重く、どっしり構えて、地面をたたく大技で押してくる。数字は仮（遊んでみてから直す）
  //   ハンマーの一撃：前へふり下ろす（重い）。
  //   盾がまえ（guardEvery 秒ごと、guardTime 秒）：盾を前に構えて、ゆっくりこちらへ向きなおる。前からの攻撃は guardCut 倍（横・後ろからはふつう）。
  //     終わりに、前にいれば盾でなぐる（bashMult）。弓や魔法で遠くから撃ち続けるだけでは勝ちにくく、まわりこむと楽になる
  //   大地たたき（slamEvery 秒ごと）：ハンマーを振り上げ（まわりに赤い輪で予告）→ 地面をたたく。まわり（slamNear）に当たり、
  //     こちらへ向かって slamLines 本（HP 半分から slamLinesHalf 本）の道に、光の柱が根もとから先へ順に立つ（立つ少し前に地面が光る。横へよければかわせる）
  //   トマホーク（axeEvery 秒ごと。少しはなれているとき）：振りかぶって、回しながらまっすぐ投げる（つらぬいて壁まで飛ぶ）。
  //     HP 半分からは扇に axeCountHalf 本投げて、すぐ大地たたき（連携）→ そのあとふらつく（すきあり）
  //     （はじめは大ジャンプだったが、2026-11-07 保護者：ジャンプはもっと身軽なボスにとっておく）
  //   HP が半分になると、子分（ドワーフの斧使いと鎚使い）を1回だけ呼び、少し速くなる。水が弱点、火はいまひとつ（鍛冶の民なので）
  //   強さ（tools/balance.js の式で試算）：坑道12階（Lv31・鋼R＋5）で剣 44振り・弓 55本（盾がまえで前からは減る）。おかしら（6階）は剣 39振り・弓 37本
  ENEMIES.dwarf_boss = {
    name: "ドワーフキング", kind: "dwarf_boss", boss: true, hp: 6000, patk: 62, matk: 0, pdef: 13, mdef: 9,
    res: { water: 1.3, fire: 0.5 }, speed: 24, speedHalf: 30, r: 14, color: "#a82a2a",
    reach: 22, windup: 0.6, windupHalf: 0.45, cooldown: 1.4, cooldownHalf: 1.1, swingMult: 1.3,
    guardEvery: 9, guardTime: 2.6, guardCut: 0.25, guardTurn: 1.4, bashReach: 26, bashMult: 1.0,
    slamEvery: 11, slamEveryHalf: 8, slamWarn: 0.9, slamNear: 36, slamMult: 1.7, slamLines: 3, slamLinesHalf: 5, slamSpread: 0.38,
    slamLen: 210, slamStep: 22, slamR: 13, slamGap: 0.1, quakeMult: 1.5,
    axeEvery: 7, axeEveryHalf: 9, axeWindup: 0.6, axeSpeed: 170, axeMult: 1.4, axeCountHalf: 3, axeSpread: 0.3, tired: 1.6
  };

  // ラフレシア（烈風の峰6階・中ボス。段階3、2026-11-08。数字は仮）：湯けむりの谷にさく、大きな毒の花。動かない（部屋のまんなかに根を張る）。
  //   おかしら（つめる）・ドワーフキング（重い大技）・大木の魔物（根の大波）とちがい、毒で「立つ場所」をうばい、吸いこみで引きよせて押してくる。
  //   ふつう：近くにいれば、つるのむちでまわりをなぎはらう（whipReach）。はなれていれば、毒の種を3つ吐く（当たると猛毒になることがある）のと、
  //     つるの一撃（大木の魔物の根の大波を1本だけ。プレイヤーのいる場所を通る帯が vineWarn 秒光ってから、つるがつき出る。2026-11-08 保護者の案）をかわりばんこに。
  //   毒はすべて猛毒（2026-11-08 保護者）。
  //   毒の霧（fogEvery 秒ごと）：地面に紫の輪（fogWarn 秒）→ 毒の霧が fogTime 秒のこる。中にいると少しずつダメージと猛毒。1つはいつもプレイヤーの足もと。
  //   吸いこみ（inhaleEvery 秒ごと）：大きく息を吸い、inhaleTime 秒のあいだ、仲間をまんなかへ引きよせる（歩けば逃げられる速さ）。
  //     そのあと、まわり（breathRadius）に毒の息を吐く（大ダメージと猛毒。赤い輪で予告）。
  //   つぼみ（budEvery 秒ごと。HP が 75% を切ってから）：まわりの地面に、つぼみ（raff_bud）を生やす。budTime 秒で咲いて、毒の霧をまく。先にこわせば咲かない。
  //   HP が半分：花びらが大きく開き、毒の種が5つになり、霧と吸いこみの間かくが短くなる。つぼみは3つ。
  //   斬が弱点（つるも花も切れる）。草は効かない、火は湯けむりでしめっているのでいまひとつ、水もいまひとつ
  ENEMIES.raff_boss = {
    name: "ラフレシア", kind: "raff_boss", boss: true, hp: 7400, patk: 66, matk: 0, pdef: 10, mdef: 10,
    res: { slash: 1.3, grass: 0, fire: 0.75, water: 0.75 }, speed: 0, r: 20, color: "#c83a3a",
    whipReach: 34, windup: 0.55, cooldown: 1.3, cooldownHalf: 1.0, whipMult: 1.2,
    seedSpeed: 115, seeds: 3, seedsHalf: 5, seedSpread: 0.32, seedMult: 0.8,
    vineW: 24, vineWarn: 1.0, vineMult: 1.6,
    fogEvery: 9, fogEveryHalf: 7, fogWarn: 1.0, fogTime: 5, fogR: 26, fogCount: 2, fogCountHalf: 3, fogMult: 0.25,
    inhaleEvery: 13, inhaleEveryHalf: 10, inhaleTime: 1.8, inhalePull: 34, breathWarn: 0.6, breathRadius: 62, breathMult: 2.0,
    budEvery: 12, budTime: 6, buds: 2, budsHalf: 3
  };
  // ラフレシアのつぼみ：動かない。budTime 秒で咲いて、毒の霧をまいて消える（咲いて消えたときは、経験値やごほうびは出ない）。斬が弱点
  ENEMIES.raff_bud = {
    name: "ラフレシアのつぼみ", kind: "bud", hp: 40, patk: 0, pdef: 2, mdef: 2,
    res: { slash: 1.3, grass: 0 }, speed: 0, r: 6, color: "#c83a3a"
  };
  // 大怪鳥（烈風の峰12階・主。段階4、2026-11-09。数字は仮）：峰のいただきに巣をつくる、空の覇者。空を飛ぶ（崖の外の空の上も通る）。
  //   ふつうの技（2026-11-09 保護者：急降下などはふつうの技、大技は竜巻）：
  //     かぎづめ：近くにいると、ひっかく（clawReach）。
  //     羽ばたき：はなれていると、風の刃を扇に飛ばす（風の精と同じ絵。HP 半分から5つ）。
  //     急降下（diveEvery 秒ごと）：高く舞い上がり、プレイヤーへ赤い線で予告（diveWarn 秒）→ 線にそって一気に突っこむ。
  //   大技「竜巻」（stormEvery 秒ごと）：崖の外の空へ飛んでいき、竜巻を起こす（2つ。HP 半分から3つ）。
  //     竜巻は部屋の中をうろうろ動き、ふれるとダメージと、外へはじき飛ばされる。stormTime 秒で消える。
  //     空にいるあいだは剣などは届かず、矢・魔法だけが当たる（崖の外まで歩けないので）。空からも風の刃を撃ってくる。
  //   火が弱点（つばさが燃える）。草はいまひとつ
  ENEMIES.roc_boss = {
    name: "大怪鳥", kind: "roc_boss", boss: true, fly: true, hp: 9000, patk: 70, matk: 0, pdef: 10, mdef: 9,
    res: { fire: 1.3, grass: 0.75 }, speed: 46, r: 16, color: "#8a6a3a",
    clawReach: 22, windup: 0.5, cooldown: 1.3, cooldownHalf: 1.0, clawMult: 1.2, keep: 64,
    bladeSpeed: 150, blades: 3, bladesHalf: 5, bladeSpread: 0.3, bladeMult: 0.8,
    diveEvery: 7, diveEveryHalf: 5.5, diveWarn: 0.8, diveSpeed: 340, diveMult: 1.8, diveMax: 280,
    stormEvery: 18, stormEveryHalf: 15, stormTime: 8, stormCount: 2, stormCountHalf: 3, stormWarn: 0.9,
    tornadoR: 13, tornadoSpeed: 42, tornadoMult: 1.0, tornadoPush: 70, skyShot: 1.6
  };

  // ヨロイガニ（水晶の鍾乳洞5階・中ボス。段階3、2026-11-15 Claude の案。数字は仮）：地底湖のほとりにすむ、よろいのようなからの大ガニ。
  //   今までのボスとちがい、「からにこもったら、たたいてわる」のが決め手。
  //   横歩き：こちらを向いたまま、横にずれながら近づく（カニなので）。
  //   はさみ：近くにいると、はさみを振り上げて2回はさむ（前にいると当たる）。
  //   あわはき（bubbleEvery 秒ごと。少しはなれているとき）：ゆっくり進む大きなあわを、扇に吐く（HP 半分から5つ）。
  //   からごもり（shellEvery 秒ごと）：はさみと足を引っこめて、shellTime 秒からにこもる。こもっているあいだは、打（こぶし・杖でたたく・かぶと割り・気功波など）以外の攻撃は shellCut 倍。
  //     打で shellBreak 回たたくと（打のないパーティでも、こもっているのは shellTime 秒だけなので、待てば出てくる）、からがわれて、ひっくりかえる（crackTime 秒ふらつき。そのあいだは受けるダメージが crackMult 倍）。
  //     わられずにこもり終わると、からのまま回って突進（大オオカミの大突進と同じく、赤い線で予告）。HP 半分からは2回続けて。
  //   HP が半分になると、洞くつガニを2体呼ぶ（1回だけ）。打が弱点、水は効きにくい（水の中にすむので）
  //   強さ：霊峰のスノーゴーレム（6階・HP 9000）・氷牙獣（12階・HP 11500）のあいだ。鍾乳洞5階（Lv48 くらい・ミスリル）で、剣で約45振り（からごもりの時間を入れずに。1振り約210）
  // 2026-11-17 段階5（数字の見直し）：tools/balance.js のボスの表で、ふつうの一撃が体力の約6%（氷牙獣と同じ）、大技が12〜17%になるように、物攻 84→100
  ENEMIES.crab_boss = {
    name: "ヨロイガニ", kind: "crab_boss", boss: true, hp: 9500, patk: 100, matk: 0, pdef: 16, mdef: 8,
    res: { strike: 1.3, water: 0.5 }, speed: 26, speedHalf: 32, r: 16, color: "#c84a3a",
    reach: 22, windup: 0.6, windupHalf: 0.45, cooldown: 1.4, cooldownHalf: 1.1, pinchMult: 0.9, pinchGap: 0.25,
    bubbleEvery: 7, bubbleEveryHalf: 5.5, bubbleWindup: 0.6, bubbles: 3, bubblesHalf: 5, bubbleSpread: 0.35, bubbleSpeed: 62, bubbleMult: 1.0, bubbleLife: 3.6,
    shellEvery: 13, shellEveryHalf: 10, shellTime: 4.5, shellCut: 0.3, shellBreak: 3, crackTime: 3.5, crackMult: 1.25,
    chargeWarn: 0.9, chargeSpeed: 250, chargeMult: 1.8, spins: 1, spinsHalf: 2,
    callHp: 500, callAtk: 75   // 2026-11-15：氷牙獣の子分（320）に近づけて 900→500
  };

  // 水晶の大グモ（水晶の鍾乳洞10階・主。段階4、2026-11-15 Claude の案。数字は仮）：おしりが大きな水晶の、洞くつの主。
  //   かみつき：近くにいると、きばでかむ（毒になることがある）。
  //   糸はき（webEvery 秒ごと）：糸のかたまりを飛ばす。当たると、糸にからまって少し動けなくなる（しびれ）。HP 半分から扇に3つ。
  //   天井へ（ceilEvery 秒ごと）：糸を出して天井へのぼり、見えなくなる（攻撃が当たらない）。足もとの影がこちらを追ってくる →
  //     影が止まって赤い輪になったら、そこへ落ちてくる（まわりに大ダメージ）。落ちたあとは少しふらつく（すきあり）。
  //   水晶の光線（beamEvery 秒ごと）：おしりの水晶に光をためて（赤い帯で予告）、まっすぐの光線を撃つ。HP 半分から扇に3本。
  //   HP が半分になると、子グモを3体よぶ（1回だけ）。火が弱点（糸もよく燃える）、光はいまひとつ（水晶がはね返す）
  //   強さ：氷牙獣（霊峰12階・HP 11500・物攻 90）より少し強く。鍾乳洞10階（Lv51 くらい・ミスリル）で剣で約55振り
  // 2026-11-17 段階5（数字の見直し）：物攻 92→108（ふつうの一撃が体力の約6%）。天井から落ちる一撃は ×2.0→×1.7（約17%。光線と同じくらい）
  ENEMIES.spider_boss = {
    name: "水晶の大グモ", kind: "spider_boss", boss: true, hp: 12500, patk: 108, matk: 0, pdef: 12, mdef: 10,
    res: { fire: 1.3, light: 0.5 }, speed: 44, speedHalf: 52, r: 16, color: "#7ad8f8",
    reach: 20, windup: 0.45, cooldown: 1.1, cooldownHalf: 0.85, biteMult: 1.2,
    webEvery: 6, webEveryHalf: 4.5, webWindup: 0.5, webSpeed: 130, webMult: 0.6, webs: 1, websHalf: 3, webSpread: 0.3,
    ceilEvery: 15, ceilEveryHalf: 12, climbTime: 0.6, ceilTime: 2.4, ceilFollow: 70, leapLock: 0.8, dropR: 34, dropMult: 1.7, tired: 1.6,
    beamEvery: 11, beamEveryHalf: 9, beamWarn: 1.0, beamLen: 240, beamW: 14, beamMult: 1.7, beams: 1, beamsHalf: 3, beamSpread: 0.5, beamTime: 0.35,
    kids: 3, kidHp: 300, kidAtk: 72
  };
  // 子グモ（水晶の大グモが呼ぶ）：すばやく近づいてかむ。火が弱点
  ENEMIES.crystal_spiderling = {
    name: "子グモ", kind: "melee", hp: 24, patk: 8, pdef: 2, mdef: 2,
    res: { fire: 1.3, light: 0.5 }, speed: 50, r: 5,
    reach: 12, windup: 0.3, cooldown: 1.2, lunge: 8, color: "#7ad8f8"
  };

  // 大ダコ（しずみの湖底神殿6階・中ボス。段階3、2026-11-18 Claude の案。数字は仮）：水の祭壇にすむ、大きな赤むらさきのタコ。
  //   決め手は「床から出てきた足を、全部切る」（ヨロイガニ＝打でわる、大グモ＝影から落ちる場所を見る、とはちがう答え）。
  //   足ばらい：近くにいると、2本の足で2回なぎはらう。
  //   足のたたきつけ（slamEvery 秒ごと）：こちらへ足をふり上げ（赤い帯で予告）、床にたたきつける。HP 半分から扇に3本。
  //   墨はき（inkEvery 秒ごと。少しはなれているとき）：扇の形に墨をはく（予告あり）。当たると、墨でべたべたになって守りが下がることがある（防御ダウン）。
  //   足を出す（armEvery 秒ごと）：床の石のすきまから、足を armCount 本（HP 半分から armCountHalf 本）出す。足はその場でむちのように打つ（つる草の魔物と同じ動き。しびれることがある）。
  //     出た足を全部切ると、大ダコがいたがってひるむ（stunTime 秒。そのあいだは受けるダメージが stunMult 倍）。armLife 秒たつと、のこった足は引っこむ。
  //   斬が弱点（足を切る）、打はいまひとつ（やわらかい）、水は効かない。
  //   強さ：神殿6階（Lv55 くらい・プラチナ）で、剣で約45振り（ヨロイガニの鍾乳洞と同じくらい）。ふつうの一撃が体力の約6%（tools/balance.js のボスの表）
  ENEMIES.octo_boss = {
    name: "大ダコ", kind: "octo_boss", boss: true, hp: 16000, patk: 120, matk: 0, pdef: 12, mdef: 10,
    res: { slash: 1.3, strike: 0.75, water: 0 }, speed: 22, speedHalf: 28, r: 18, color: "#c05a8a",
    reach: 26, windup: 0.55, windupHalf: 0.45, cooldown: 1.4, cooldownHalf: 1.1, sweepMult: 0.9, sweepGap: 0.3,
    slamEvery: 8, slamEveryHalf: 6.5, slamWarn: 0.9, slamLen: 120, slamW: 18, slamMult: 1.6, slams: 1, slamsHalf: 3, slamSpread: 0.45, slamTime: 0.4,
    inkEvery: 9, inkEveryHalf: 7, inkWarn: 0.8, inkLen: 110, inkSpread: 0.5, inkMult: 1.2,
    armFirst: 5, armEvery: 18, armEveryHalf: 15, armCount: 3, armCountHalf: 4, armHp: 420, armAtk: 80, armLife: 12, stunTime: 4, stunMult: 1.3
  };
  // 大ダコの足（大ダコが床から出す）：動かずに、むちのように打つ。しびれることがある。斬がよく効く
  ENEMIES.octo_arm = {
    name: "大ダコの足", kind: "vine", hp: 30, patk: 8, pdef: 3, mdef: 3,
    res: { slash: 1.5, strike: 0.75, water: 0 }, speed: 0, r: 6,
    reach: 34, windup: 0.6, cooldown: 1.8, color: "#c05a8a", arm: true,
    onHit: { type: "para", chance: 0.2, dur: 1.5 }
  };

  // 水竜（しずみの湖底神殿12階・主。段階4、2026-11-19 Claude の案。数字は仮）：神殿の奥の水の広間にすむ、青い竜。
  //   決め手は「大波を、柱のかげでよける」（ヨロイガニ＝打でわる、大グモ＝影を見る、大ダコ＝足を切る、とはちがう答え）。
  //   かみつき：近くにいると、かみつく。
  //   水のブレス（jetEvery 秒ごと）：口に水をため（赤い帯で予告）、まっすぐ水をふき出す。HP 半分からは、右から左へなぎはらう（帯が順に5本）。
  //   大波（waveEvery 秒ごと）：水にもぐって見えなくなり（攻撃が当たらない）、プレイヤーと反対がわの水路から、部屋のはばいっぱいの大波を起こす。
  //     波が来る向きの柱（I）のすぐうしろ（waveShade マス）にいれば当たらない。予告のあいだ、柱のかげが青く光る。
  //     波が通りすぎると、もぐった場所から飛び出し（まわりに予告の輪）、少しのあいだ、つかれて動かない（すきあり）。
  //   草が弱点、火はいまひとつ、水は効かない。
  //   強さ：神殿12階（Lv58 くらい・プラチナ）で、剣で約60振り（大ダコより少し長い。地方3のまんなかの主）。ふつうの一撃が体力の約6%
  ENEMIES.wdragon_boss = {
    name: "水竜", kind: "wdragon_boss", boss: true, hp: 18000, patk: 125, matk: 0, pdef: 12, mdef: 12,
    res: { grass: 1.3, fire: 0.5, water: 0 }, speed: 30, speedHalf: 36, r: 18, color: "#3a8ac8",
    reach: 24, windup: 0.5, windupHalf: 0.4, cooldown: 1.3, cooldownHalf: 1.0, biteMult: 1.2,
    jetFirst: 4, jetEvery: 8, jetEveryHalf: 7, jetWarn: 0.9, jetLen: 230, jetW: 16, jetMult: 1.5, jets: 1, jetsHalf: 5, jetSpread: 0.28, jetGap: 0.15, jetTime: 0.35,
    waveFirst: 11, waveEvery: 22, waveEveryHalf: 17, waveSink: 0.8, waveWarn: 2.4, waveSpeed: 140, waveMult: 2.4, waveShade: 3,
    riseWarn: 0.8, riseR: 34, riseMult: 1.4, tiredTime: 3
  };

  // 炎の巨人（紅蓮の火山6階・中ボス。段階3、2026-11-20 Claude の案。数字は仮）：溶岩の岩の体に、燃える髪の巨人。
  //   決め手は「炎のよろいを、たたいて消す（水だと早い）」（ヨロイガニ＝打でわる、大ダコ＝足を切る、水竜＝柱のかげ、とはちがう答え）。
  //   こぶし：近くにいると、こぶしでなぐる。
  //   地ならし（stompEvery 秒ごと。近くにいるとき）：両うでを上げて（まわりに赤い輪で予告）、地面をたたく。まわりから火がふき出す。
  //   溶岩の岩投げ（ballEvery 秒ごと）：溶岩の岩を頭の上に持ち上げ、プレイヤーのまわりへ balls 個（HP 半分から ballsHalf 個）投げる。
  //     落ちる場所に輪の予告。落ちたところは、少しのあいだ溶岩だまりになる（中にいると、ときどき少しダメージ）。
  //   炎のよろい（flameEvery 秒ごと）：体の炎が燃え上がる。燃えているあいだは、受けるダメージが flameCut 倍で、近くにいると熱い（heatTick 秒ごとに少しダメージ）。
  //     攻撃を flameHits 回当てると（水の攻撃は3回分）炎が消えて、stunTime 秒ふらつく（そのあいだは受けるダメージが stunMult 倍）。flameTime 秒たつと、自分で消える。
  //   水が弱点、火は効かない、闇はいまひとつ。
  //   強さ：火山6階（Lv62 くらい・プラチナ）で、剣で約50振り（大ダコより少し長い）＋炎のよろい。ふつうの一撃が体力の約6%
  ENEMIES.giant_boss = {
    name: "炎の巨人", kind: "giant_boss", boss: true, hp: 15500, patk: 128, matk: 0, pdef: 12, mdef: 10,
    res: { water: 1.3, fire: 0, dark: 0.75 }, speed: 20, speedHalf: 26, r: 18, color: "#c84a20",
    reach: 24, windup: 0.6, windupHalf: 0.5, cooldown: 1.5, cooldownHalf: 1.2, punchMult: 1.2,
    stompEvery: 9, stompEveryHalf: 7, stompWarn: 1.0, stompR: 58, stompMult: 1.6,
    ballFirst: 4, ballEvery: 8, ballEveryHalf: 6.5, ballLift: 0.7, ballWarn: 1.1, balls: 3, ballsHalf: 5, ballR: 16, ballMult: 1.3, poolTime: 4, poolMult: 0.35,
    flameFirst: 10, flameEvery: 24, flameEveryHalf: 18, flameTime: 10, flameCut: 0.5, flameHits: 12, heatR: 30, heatMult: 0.3, heatTick: 0.9,
    stunTime: 4, stunMult: 1.3
  };

  // 紅蓮の竜（紅蓮の火山12階・主。段階4、2026-11-20 Claude の案。数字は仮）：火口にすむ、つばさのある赤い竜。地方3の最後の主。
  //   決め手は「空からの突進を、岩の柱にぶつけさせる」（ヨロイガニ＝打でわる、大ダコ＝足を切る、水竜＝柱のかげ、炎の巨人＝炎を消す、とはちがう答え）。
  //   かみつき：近くにいると、かみつく。
  //   炎の息（fbreathEvery 秒ごと）：扇の形に予告してから、炎をはく。HP 半分から扇が広くなる。
  //   噴火（eruptEvery 秒ごと）：ほえると、火口の溶岩から溶岩の岩が erupts 個（HP 半分から eruptsHalf 個）ふってくる。落ちる場所に輪の予告。落ちたところは少しのあいだ溶岩だまり。
  //   空からの突進（soarEvery 秒ごと）：空へ舞い上がり（攻撃が当たらない）、赤い線で予告してから、線の先へまっすぐ突っこむ（溶岩の上も飛ぶ）。
  //     線の先に岩の柱（I）があると、柱にぶつかって crashTime 秒目を回す（そのあいだは受けるダメージが crashMult 倍）。線は、柱の前に立つと柱まで、そうでなければ壁までのびる。
  //     HP 半分からは、柱にぶつからなければ2回続けて突っこむ。
  //   水が弱点、火は効かない。
  //   強さ：火山12階（Lv65 くらい・プラチナ）で、剣で約65振り（水竜より少し長い。地方3の最後の主）。ふつうの一撃が体力の約6%
  ENEMIES.fdragon_boss = {
    name: "紅蓮の竜", kind: "fdragon_boss", boss: true, hp: 20500, patk: 132, matk: 0, pdef: 13, mdef: 12,
    res: { water: 1.3, fire: 0 }, speed: 28, speedHalf: 34, r: 18, color: "#c8381c",
    reach: 24, windup: 0.5, windupHalf: 0.4, cooldown: 1.3, cooldownHalf: 1.0, biteMult: 1.2,
    fbreathFirst: 4, fbreathEvery: 8, fbreathEveryHalf: 6.5, fbreathWarn: 0.9, fbreathLen: 125, fbreathSpread: 0.42, fbreathSpreadHalf: 0.62, fbreathMult: 1.5,
    eruptFirst: 8, eruptEvery: 15, eruptEveryHalf: 12, eruptWarn: 1.3, erupts: 5, eruptsHalf: 8, ballR: 16, eruptMult: 1.3, poolTime: 4, poolMult: 0.35,
    soarFirst: 13, soarEvery: 20, soarEveryHalf: 16, soarTime: 0.8, diveWarn: 1.4, diveSpeed: 300, diveMult: 2.0, dives: 1, divesHalf: 2, crashTime: 4.5, crashMult: 1.3, landTime: 0.8
  };

  // ---- 幻獣（召喚士の幻獣の祠。2026-11-22 保護者と決定：祠のボス戦と呼び出しのスキルを1体ずつ作る） ----
  // 祠は魔王城の主をたおすと開く（魔王城ができるまでは、デバッグ用のセーブと全開放の試しからだけ入れる）。たおすと、最強の防具かアクセサリ（loot.js の LEGENDS）と、
  // 召喚士の★が足りていれば、その幻獣を呼ぶスキル。強さは魔王城の4階目（最強武器を持っている前提）より少し上。数字は仮（遊んでみて直す）
  // ケルベロス（★2。2026-12-14 から、魔王城2階のよみがえったドワーフキングをたおすと、黒鉄の坑道の奥に祠が開く。2026-11-22 Claude の案）：3つの首を持つ、地獄の番犬。
  //   決め手は「3つの首の炎は、首と首のすきまでよける」と「地獄の炎は、光っていない床へ」。
  //   三連がみ：近くにいると、3つの首で続けてかみつく（1回ずつは弱い）。
  //   大突進：大オオカミと同じ（赤い線で予告）。
  //   三つ首の火球（tbreathEvery 秒ごと）：まんなかの1発がこちらをねらい、その上下に1発ずつ。これを tbreathVolleys 回（2026-11-22 保護者：合わせて9発・予告の線つき。大きさと速さはゴーレムの岩石投げくらい）。線は tbreathLock 秒前まで追ってきて、そのあと止まる。
  //   地獄の炎（hellEvery 秒ごと）：ほえると、床のあちこち（2組）が順に光って火柱が立つ。1組目が終わると2組目。光っていない場所へ動けばよけられる。
  //     終わると、つかれて少し動かない（すきあり）。HP 半分から3組。
  //   水が弱点、火は効かない。
  // ガルーダ（召喚士の幻獣・2体目。2026-11-30 保護者：大怪鳥を悪い感じにして）：黒い羽・角・赤い目の大怪鳥。いつも少し浮いている。
  //   かぎづめ：近くにいると、ひっかく。
  //   黒い羽根の矢（featherEvery 秒ごと・はなれているとき）：羽ばたいて、こちらへ羽根を扇に飛ばす（HP 半分から7本）。
  //   急降下（gdiveEvery 秒ごと）：大怪鳥と同じく赤い線で予告して突っこむ。
  //   黒い雷（thunderEvery 秒ごと。2026-12-01 保護者：主人公に印が出て、太い雷が何回も落ちる形に）：boltGap 秒おきに bolts 回（HP 半分から boltsHalf 回）、
  //     プレイヤーの足もとに印が出て追ってくる。落ちる boltLock 秒前に印が止まって赤くなり、太い雷が落ちる。走りつづけてよける。
  //   大技「暴風」（galeEvery 秒ごと）：部屋の上へ飛び、galeTime 秒のあいだ、上から下へ強い風（galePush ドット/秒でプレイヤーを下へ押す）。
  //     風の中で、上から羽根の矢がふってくる。部屋の下のはしには黒い雷の帯（ふれると 0.6 秒ごとにダメージ）。
  //     石柱のすぐ下（風上に柱がある）にいると、風も羽根もとどかない（柱のかげでしのぐ）。終わると下りてきて、少しつかれる（すきあり）。
  //   光が弱点、闇は効かない。
  ENEMIES.garuda_gj = {
    name: "ガルーダ", kind: "garuda_gj", boss: true, genju: true, fly: true, hp: 37000, patk: 163, matk: 0, pdef: 13, mdef: 13,
    res: { light: 1.3, dark: 0 }, speed: 48, r: 16, color: "#2e1a40",
    clawReach: 22, windup: 0.45, cooldown: 1.2, cooldownHalf: 0.95, clawMult: 1.2,
    featherFirst: 2, featherEvery: 3.2, featherEveryHalf: 2.6, feathers: 5, feathersHalf: 7, featherSpread: 0.22, featherSpeed: 170, featherMult: 0.8,
    gdiveFirst: 6, gdiveEvery: 8, gdiveEveryHalf: 6.5, diveWarn: 0.8, diveSpeed: 340, diveMult: 1.7, diveMax: 300,
    // 追ってくる印の lock（2026-12-03）：走って印の外（半径＋6）へ出られる時間の 1.05 倍（歩く速さ 52 ドット/秒）。0.35 秒だと走っても全部当たった。1.5 倍は楽すぎ、保護者「ギリギリ1発は当たるくらい」
    thunderFirst: 4, thunderEvery: 9, thunderEveryHalf: 7, bolts: 6, boltsHalf: 9, boltGap: 0.45, boltGapHalf: 0.38, boltR: 24, boltWarn: 1.26, boltLock: 0.61, boltMult: 1.3,
    galeFirst: 14, galeEvery: 22, galeEveryHalf: 18, galeTime: 5, galeTimeHalf: 6.5, galePush: 62, galeRain: 0.28, galeRainHalf: 0.2, galeBand: 40, galeBandMult: 0.9, tired: 2.5
  };
  // リヴァイアサン（召喚士の幻獣・3体目。2026-12-01）：水竜を、深い青黒の体・金の目・赤いふちのひれ・金のとげにした海の竜。
  //   かみつき：近くにいると、かみつく。
  //   水のブレス（jetEvery 秒ごと）：水竜と同じ赤い帯の予告で、いつもなぎはらい（5本。HP 半分から7本）。
  //   水柱（geyserEvery 秒ごと）：プレイヤーの足もとに青い印が出て追ってくる。落ちる geyserLock 秒前に止まり、水の柱がふき上がる。geyserGap 秒おきに geysers 回。
  //   大技「大渦」（whirlEvery 秒ごと）：部屋の上へもどり、部屋のまんなかに大渦（半径 whirlR）。中にいると、まんなかへ引きよせられる（whirlPull。歩く速さ52より弱いので、外へ歩けば出られる）。
  //     まんなかに近いほど大きなダメージ（0.6 秒ごと）。渦のあいだも水柱が出る。終わると、つかれて少し動かない（すきあり）。
  //   草が弱点、水は効かない。
  ENEMIES.levia_gj = {
    name: "リヴァイアサン", kind: "levia_gj", boss: true, genju: true, hp: 40800, patk: 168, matk: 0, pdef: 14, mdef: 13,
    res: { grass: 1.3, water: 0 }, speed: 32, speedHalf: 38, r: 18, color: "#132842",
    reach: 24, windup: 0.5, windupHalf: 0.4, cooldown: 1.3, cooldownHalf: 1.0, biteMult: 1.25,
    jetFirst: 3, jetEvery: 9, jetEveryHalf: 7.5, jetWarn: 0.9, jetLen: 260, jetW: 16, jetMult: 1.5, jets: 5, jetsHalf: 7, jetSpread: 0.26, jetGap: 0.13, jetTime: 0.35,
    geyserFirst: 7, geyserEvery: 10, geyserEveryHalf: 8, geysers: 5, geysersHalf: 7, geyserGap: 0.4, geyserWarn: 1.22, geyserLock: 0.57, geyserR: 22, geyserMult: 1.3,
    whirlFirst: 15, whirlEvery: 24, whirlEveryHalf: 19, whirlWarn: 1.2, whirlTime: 6, whirlTimeHalf: 7.5, whirlR: 150, whirlPull: 18, whirlPullIn: 36,
    whirlInner: 0.35, whirlMid: 0.7, whirlInnerMult: 1.4, whirlMidMult: 0.6, whirlGeyser: 1.1, tired: 3
  };
  // ガイア（召喚士の幻獣・6体目・★7。2026-12-01）：大地の女神。保護者の希望でダークエルフの顔をもとにした絵（monsters.js の GAIA）。少し浮いて、ゆっくり動く。
  //   近くによると、はなれようとする。そばで杖をふる（staffReach）。
  //   種の矢（gseedEvery 秒ごと）：杖をかかげて、光る種を扇に撃つ（魔法）。
  //   つるのしばり（gvineEvery 秒ごと）：足もとに緑の印が出て追ってくる。vineLock 秒前に止まり、根が出る。当たるとしびれ（動けない）。vines 回。
  //   花びらの舞（近くにいるとき。gpetalEvery 秒ごと）：まわり petalR に花びらがうずまく。中にいると少しダメージと眠り。
  //   大地へのとけこみ（gsinkEvery 秒ごと）：地面にしずんで消え、はなれた所に花が咲いて、そこから出てくる。
  //   大技「大地の怒り」（gwrathEvery 秒ごと。2026-12-01 保護者の希望）：杖をかかげて wrathCharge 秒ためる。部屋じゅうに光の柱がふき出し、よけられない。
  //     強さに関係なく、最大 HP の wrathPct（HP 半分から wrathPctHalf）をへらす。ためのあいだに回復しておく。そのあと tired 秒つかれる。
  //   火が弱点、草は効かない。
  ENEMIES.gaia_gj = {
    name: "ガイア", kind: "gaia_gj", boss: true, genju: true, hp: 61000, patk: 190, matk: 213, pdef: 14, mdef: 18,
    res: { fire: 1.3, grass: 0 }, speed: 34, speedHalf: 40, r: 16, color: "#4f9a48", keepAway: 70,
    staffReach: 26, windup: 0.55, windupHalf: 0.45, cooldown: 1.4, cooldownHalf: 1.1, staffMult: 1.2,
    gseedFirst: 2, gseedEvery: 3.6, gseedEveryHalf: 2.8, seedWarn: 0.5, seeds: 3, seedsHalf: 5, seedSpread: 0.25, seedSpeed: 150, seedMult: 0.9,
    gvineFirst: 6, gvineEvery: 10, gvineEveryHalf: 8, vines: 2, vinesHalf: 3, vineWarn: 1.47, vineLock: 0.57, vineR: 22, vineMult: 1.2, vineHold: 1.2, vineGap: 0.4,
    gpetalFirst: 4, gpetalEvery: 9, petalNear: 80, petalR: 70, petalWarn: 1.0, petalTime: 1.2, petalMult: 0.6, petalSleep: 0.5,
    gsinkFirst: 8, gsinkEvery: 12, gsinkEveryHalf: 9, sinkTime: 1.0,
    gwrathFirst: 16, gwrathEvery: 26, gwrathEveryHalf: 22, wrathCharge: 3.0, wrathPct: 0.45, wrathPctHalf: 0.55, wrathErupt: 0.8, tired: 2.5
  };
  // 魔王・第1形態「闇の王」（魔王城25階・玉座の間。2026-12-02。数字は仮）：フードとマントで全身がかくれた、大剣を持つ王。主人公の1.5倍くらい。
  //   3回切り（近いとき）：剣をふり上げてから comboHits 回、comboGap 秒ごとに切る。
  //   闇の玉（orbEvery 秒ごと・はなれているとき）：手をかざしてから、こちらへ闇の玉を扇に（HP 半分から5つ）。
  //   消えてうしろに出る（blinkEvery 秒ごと）：すっと消え、主人公のうしろに赤い印 → blinkWarn 秒後に出てきて、すぐ3回切り。
  //   大技「闇の大剣」（bladeEvery 秒ごと）：大剣をかかげる。主人公のいる所を中心に、床に十字の赤い剣の形 → 十字に斬撃（HP 半分からは、つづけて×の形も）。
  //     線の上にいなければ当たらない。そのあと tired 秒つかれる（すきあり）。
  //   HP が0になると、第2形態「鏡の王」に変身する（bosses.js の guardDeath）。第3形態は魔獣（maou_beast）。
  ENEMIES.darklord_boss = {
    name: "闇の王", kind: "darklord_boss", boss: true, maou: 1, hp: 50000, patk: 219, matk: 212, pdef: 15, mdef: 15,
    res: {}, speed: 42, speedHalf: 50, r: 11, color: "#3e2458",
    reach: 22, windup: 0.5, windupHalf: 0.4, comboHits: 3, comboGap: 0.28, comboMult: 0.75, cooldown: 1.3, cooldownHalf: 1.0,
    orbFirst: 3, orbEvery: 4.5, orbEveryHalf: 3.6, orbWarn: 0.5, orbs: 3, orbsHalf: 5, orbSpread: 0.32, orbSpeed: 130, orbMult: 0.9,
    blinkFirst: 8, blinkEvery: 11, blinkEveryHalf: 8, blinkOut: 0.4, blinkWarn: 0.7, blinkDist: 30,
    bladeFirst: 14, bladeEvery: 22, bladeEveryHalf: 18, bladeWarn: 1.5, bladeWarnHalf: 1.3, bladeGap: 0.9, bladeLen: 420, bladeW: 26, bladeErupt: 0.45, bladeMult: 2.0, tired: 2.2
  };
  // 魔王・第2形態「鏡の王」（2026-12-02。数字は仮）：闇の王をたおすと変身する。こちらの最上級職の影（黒むらさきのシルエット・赤い目・1.5倍）に、
  //   職を変えながら戦う。1回の戦いで mirrorJobs（召喚士をのぞく10職）からランダムに4職。HP は1本（darklord_boss の mirrorHp。2026-12-03 保護者：職ごとの HP は大変）。
  //   ふだんの技2つを skillsBeforeUlt 回（かわりばんこ）使ったら最強技（★7）を出して次の職へ。HP が 1/4 へるごとにも次の職へ。4職を順にまわる。
  //   技は仲間が使うときと同じ見た目・同じ動き（2026-12-03 保護者「技のエフェクトが違う」）。よけられるように、地面に予告を出す。
  //   HP が0になると、第3形態の魔獣に変わる（2026-12-03）。
  function mirrorDef(job, name, weapon, more) {
    var d = { name: name, defeatName: "鏡の王", kind: "mirror_boss", job: job, weapon: weapon, boss: true, maou: 2, hp: 3800, patk: 219, matk: 212, pdef: 15, mdef: 15,
              res: {}, speed: 48, r: 10, color: "#3e2458", keepAway: 0, reach: 22, windup: 0.45, cooldown: 1.2, hitMult: 0.9,
              skillFirst: 2.2, skillEvery: 3.4, skillsBeforeUlt: 4, tired: 1.8, changeTime: 1.4, ultMult: 2.0 };
    for (var k in more) d[k] = more[k];
    return d;
  }
  ENEMIES.mirror_knightking = mirrorDef("knightking", "騎士王の影", "greatsword", { crossLen: 54, crossW: 18, crossWarn: 0.6, crossMult: 0.9,
    guardTime: 1.5, counterR: 40, counterMult: 1.4, bladeW: 100, bladeLen: 330, bladeWarn: 1.6 });
  ENEMIES.mirror_dragoon = mirrorDef("dragoon", "竜騎士の影", "spear", { reach: 26, lanceUp: 0.45, lanceWarn: 0.75, lanceR: 16, lanceMult: 1.1,
    rushWarn: 0.7, rushW: 24, rushDist: 190, rushMult: 1.1, diveUp: 0.6, diveWarn: 3.0, diveLock: 1.3, diveR: 40 });
  ENEMIES.mirror_grandarcher = mirrorDef("grandarcher", "グランドアーチャーの影", "bow", { keepAway: 110, stormMult: 1.0,
    whirlR: 26, whirlWarn: 0.9, whirlMult: 0.8, rapidN: 6, rapidGap: 0.12, rapidMult: 0.5,
    astralCharge: 1.0, astralN: 26, astralGap: 0.06, astralR: 70, astralHit: 16, astralMult: 0.45 });
  ENEMIES.mirror_timesage = mirrorDef("timesage", "時の賢者の影", "staff", { keepAway: 100, delayR: 44, delayWarn: 1.6, delayLock: 1.1, delayMult: 0.4, delaySlow: 4,
    accelTime: 8, accelSpeed: 1.4, orbs: 3, orbSpread: 0.3, orbSpeed: 130, orbMult: 0.8,
    chronoCharge: 1.5, chronoSlow: 2.5, meteors: 16, meteorR: 26, meteorWarn: 2.2 });
  ENEMIES.mirror_archmage = mirrorDef("archmage", "大魔導師の影", "staff", { keepAway: 110, promN: 4, promNear: 30, promGap: 26, promR: 20, promWarn: 0.7, promStep: 0.15, promMult: 1.0,
    rootW: 30, rootWarn: 1.0, rootMult: 1.1, abyssR: 72, abyssWarn: 1.8, abyssTime: 2.4, abyssTick: 0.3, abyssPull: 30 });
  ENEMIES.mirror_wushen = mirrorDef("wushen", "武神の影", "fist", { speed: 56, reach: 20, windup: 0.35, cooldown: 0.9, hitMult: 0.7,
    rockMult: 1.1, meteorUp: 0.3, meteorWarn: 0.9, meteorR: 38, meteorMult: 1.3,
    musouN: 7, musouGap: 0.3, musouCharge: 0.6, musouR: 16, musouChase: 42, ultMult: 0.55 });
  ENEMIES.mirror_archbishop = mirrorDef("archbishop", "大司教の影", "staff", { keepAway: 100, sanctHeal: 0.06, sanctR: 46, sanctWarn: 0.8, sanctMult: 0.9,
    auraOrbs: 8, auraOrbSpeed: 120, auraOrbMult: 0.8, sacredCharge: 1.0, sacredGap: 0.8, sacredWarn: 1.2, sacredR: 40, ultMult: 1.4 });
  ENEMIES.mirror_swordsaint = mirrorDef("swordsaint", "魔剣聖の影", "sword", { spellR: 22, spellWarn: 0.55, spellMult: 1.2,
    splashN: 6, splashWarn: 1.0, splashSpeed: 150, splashMult: 0.7, danceN: 5, danceGap: 0.42, danceCharge: 0.8, danceR: 30, danceChase: 40, ultMult: 0.8 });
  ENEMIES.mirror_champion = mirrorDef("champion", "グラディエーターの影", "axe", { speed: 42, reach: 24, windup: 0.55, cooldown: 1.4, hitMult: 1.1,
    wheelN: 8, wheelGap: 0.2, wheelR: 28, wheelMult: 0.35, wheelSpeed: 35, ironLen: 60, ironW: 30, ironWarn: 1.0, ironMult: 1.6,
    vortexCharge: 1.0, vortexGap: 0.65, vortexDist: 200, vortexW: 26, vortexWarn: 0.6, ultMult: 1.2 });
  ENEMIES.mirror_holylancer = mirrorDef("holylancer", "パラディンの影", "spear", { reach: 26, judgeR: 18, judgeWarn: 0.8, judgeStep: 0.35, judgeMult: 1.0,
    spearR: 40, spearWarn: 1.0, spearMult: 1.2, divineR: 56, divineCharge: 1.2, divineRingMult: 1.0, divineDist: 300, divineW: 30 });
  ENEMIES.darklord_boss.mirrorJobs = ["knightking", "dragoon", "grandarcher", "timesage", "archmage", "wushen", "archbishop", "swordsaint", "champion", "holylancer"];
  ENEMIES.darklord_boss.mirrorCount = 4;
  ENEMIES.darklord_boss.mirrorHp = 50000;   // 2026-12-14：9000 → 30000 → 50000（よみがえったボスを強くしたので、24階のボス HP 55500 に近づけた）。はじめの直しは 9000 → 30000（保護者「ケルベロスが弱い」を受けて、魔王も24階のボス（HP 37000）と見くらべて上げた）
  // 鏡の王の HP は1本（2026-12-03 保護者）。1/4 へるごと・最強技のあとに次の職へ
  // 魔王・第3形態「魔獣」（2026-12-03。数字は仮）：鏡の王をたおすと、画面が光って白いシルエットが消え、メッセージのあと次元が裂けて出てくる（保護者の案）。
  //   絵は保護者が描いた魔獣（assets/maou/。裂け目・顔・左右の手に分けた）。部屋の上のまんなかの裂け目から顔を出し、裂け目のふちを左右の手がつかむ。
  //   戦いは3段階（2026-12-03 保護者の案）。魔獣の HP のバーは顔の HP（1・2段階目は顔に攻撃がとどかない）。
  //   1段階目：裂け目の左右の闇の水晶（beast_crystal。HP crystalHp）をこわす。水晶が闇の玉（扇に orbN こ）と闇の光線を撃つ。
  //   2段階目：手（beast_hand。HP handHp）をこわす。手は裂け目のふちをつかんでこじ開けているので、攻撃はしない（2026-12-03 保護者）。
  //     魔獣は闇にそまった幻獣の大技を順に（ultEvery 秒ごと）：リヴァイアサンの大渦 → ケルベロスの地獄の炎 → ガルーダの黒い雷。あいだに闇の息。
  //   3段階目：顔が descend ドット下りてきて、顔に攻撃がとどく。大技は 闇の光線（顔からキングスブレードのような帯を beams 回）→ 闇の半分（画面の左か右の半分 → 反対がわ）→ 闇の大地の怒り（よけられない。最大 HP の wrathPct）。あいだに闇の息。
  ENEMIES.maou_beast = { name: "魔獣", defeatName: "魔王", kind: "beast_boss", boss: true, sky: true, maou: 3, hp: 36000, patk: 225, matk: 225, pdef: 15, mdef: 15,
    res: {}, speed: 0, r: 30, color: "#3e2458", handHp: 6000, crystalHp: 5000, descend: 14, wakeDy: 90,
    yEnter: -60, y1: 40, y2: 62, y3: 86, railY: 100, railDx: 92, descendSpeed: 40, swayX: 70, swayTime: 9, blockRX: 40, blockRY: 34,   // 夜空の中の高さ（1→2→3段階）・左右のゆれ・顔のまわりの入れないところ（2026-12-03）
    crystalDx: 150, crystalY: 165, crystalOrbFirst: 2.5, crystalOrbEvery: 4, crystalBeamFirst: 4, crystalBeamEvery: 6.5, crystalBeamWarn: 1.0, crystalBeamLen: 420, crystalBeamW: 26, crystalBeamMult: 1.1,
    orbFirst: 3, orbEvery1: 4.5, orbEvery: 3.2,
    orbN: 5, orbSpread: 0.22, orbSpeed: 120, orbMult: 0.8,
    breathFirst: 5, breathEvery: 4.5, breathEvery1: 7, breathWarn: 1.0, breathSpread: 0.45, breathLen: 260, breathMult: 1.2,
    ultFirst: 3, ultEvery: 8.5, tired: 2.5,
    whirlR: 130, whirlWarn: 1.2, whirlTime: 6, whirlPull: 18, whirlPullIn: 36, whirlMid: 0.7, whirlInner: 0.35, whirlMidMult: 0.6, whirlInnerMult: 1.4,
    hellR: 24, hellSets: 3, hellStep: 1.2, hellWarn: 1.3, hellMult: 1.8,
    bolts: 10, vortexBolts: 5, vortexBoltGap: 1.1, wrathBolts: 4, wrathBoltGap: 0.5, boltR: 24, boltWarn: 1.26, boltLock: 0.61, boltGap: 0.45, boltMult: 1.2,
    beams: 3, beamLen: 520, beamW: 44, beamWarn: 1.0, beamGap: 1.3, beamMult: 1.8,
    halfWarn: 1.6, halfWarn2: 1.4, halfMult: 2.0,
    wrathCharge: 3.0, wrathErupt: 0.8, wrathPct: 0.4 };
  ENEMIES.beast_hand = { name: "魔獣の手", kind: "beast_hand", bossPart: true, hp: 13500, patk: 225, matk: 0, pdef: 15, mdef: 15, res: {}, speed: 0, r: 14, fixed: true, notInBook: true, color: "#3e2458" };
  ENEMIES.beast_crystal = { name: "闇の水晶", kind: "beast_crystal", bossPart: true, hp: 11250, patk: 225, matk: 225, pdef: 15, mdef: 15, res: {}, speed: 0, r: 14, fixed: true, notInBook: true, color: "#6a2aa8" };
  // フェニックス（召喚士の幻獣・4体目。2026-12-01）：大怪鳥の形を、赤とだいだいの羽・炎のとさか・燃える長い尾羽・水色の目にした火の鳥。いつも少し浮いている。
  //   かぎづめ：近くにいると、ひっかく。
  //   炎の羽（featherEvery 秒ごと・はなれているとき）：羽ばたいて、こちらへ火の羽を扇に飛ばす（HP 半分から7本）。
  //   火の鳥の突進（pdashEvery 秒ごと）：赤い線で予告して突っこむ。通ったあとに火の道が trailTime 秒のこる（ふむとダメージ）。
  //   火の雨（frainEvery 秒ごと）：部屋の上へ舞い上がり、frainTime 秒のあいだ、空から火の玉が降る。落ちる場所に赤い輪（半分はプレイヤーのまわり）。落ちたところに少し溶岩がのこる。終わるとつかれる（すきあり）。
  //   よみがえり（2026-12-01 Claude の案）：HP が0になると、1回だけ燃えるたまごになる（HP は eggHp。動かない）。eggTime 秒のうちにこわせば勝ち。
  //     こわせないと、HP rebornHp の割合で生き返り、少し速くなる。たまごのあいだ、まわりに火の粉が落ちる。
  //   水が弱点、火は効かない。
  ENEMIES.phoenix_gj = {
    name: "フェニックス", kind: "phoenix_gj", boss: true, genju: true, fly: true, hp: 39200, patk: 175, matk: 0, pdef: 13, mdef: 14,
    res: { water: 1.3, fire: 0 }, speed: 50, r: 16, color: "#e04a10",
    clawReach: 22, windup: 0.45, cooldown: 1.2, cooldownHalf: 0.95, clawMult: 1.2,
    featherFirst: 2, featherEvery: 3.4, featherEveryHalf: 2.8, feathers: 5, feathersHalf: 7, featherSpread: 0.22, featherSpeed: 170, featherMult: 0.8,
    pdashFirst: 5, pdashEvery: 8, pdashEveryHalf: 6.5, pdashWarn: 0.8, pdashSpeed: 340, pdashMult: 1.6, pdashMax: 320, trailTime: 3, trailR: 14, trailMult: 0.5, trailGap: 18,
    frainFirst: 12, frainEvery: 20, frainEveryHalf: 16, frainTime: 5, frainTimeHalf: 6.5, frainGap: 0.3, frainGapHalf: 0.22, frainR: 20, frainWarn: 1.1, frainMult: 1.3, tired: 2.5, poolTime: 2, poolMult: 0.35,
    eggHp: 0.12, eggTime: 10, rebornHp: 0.5, eggEmber: 0.8, eggEmberR: 18, eggEmberMult: 0.9, rebornSpeed: 1.15
  };
  // ヨルムンガンド（召喚士の幻獣・5体目。2026-12-01）：世界をとりまく大蛇。とがった頭（黒みどり・黄色い目・白いきば・むらさきのとげのひれ）と、長い節の体（頭のあとをくねくねついてくる。segs 個）。
  //   攻撃が当たるのは頭だけ。体にふれてもダメージはない（とぐろのときはべつ）。
  //   しっぽ払い：近くにいると、体をしならせてなぎはらう（まわり whipReach）。
  //   毒の息（jvenomEvery 秒ごと）：口をあけてためてから、こちらへ扇に毒の霧（のこる。猛毒になることがある）。
  //   地もぐり（jburrowEvery 秒ごと）：床にもぐり（攻撃が当たらない）、プレイヤーの足もとに土の印が出て追ってくる。burrowLock 秒前に止まり、そこから飛び出す（burrows 回）。
  //   大技「とぐろ」（jcoilEvery 秒ごと）：プレイヤーのまわりを体でぐるりと囲む（半径 coilR0 → coilRMin へ coilTime 秒でちぢむ）。体にふれると押しもどされて少しダメージ。
  //     頭（輪の上をゆっくり回る）に coilHits 回攻撃を当てると、ほどけてつかれる（すきあり）。間に合わないと、しめつけで大ダメージ。
  //   大技「地割れ」（2026-12-01 保護者の案。とぐろと bigMoves の順にかわるがわる）：頭を地面にたたきつけると、プレイヤーを中心に縦・横・斜め2本の4本の線が光り、
  //     quakeWarn 秒後に地面がさけて大ダメージ（線のあいだへにげる）。たたきつけは quakeWaves 回（2回目は線を 22.5 度回す。HP 半分から回数が増え、予告が短くなる）。
  //   光が弱点、闇は効かない。
  ENEMIES.jormun_gj = {
    name: "ヨルムンガンド", kind: "jormun_gj", boss: true, genju: true, hp: 54600, patk: 184, matk: 0, pdef: 15, mdef: 14,
    res: { light: 1.3, dark: 0 }, speed: 42, speedHalf: 50, r: 16, color: "#1e4024", segs: 22, segGap: 9,
    whipReach: 26, windup: 0.5, windupHalf: 0.4, cooldown: 1.4, cooldownHalf: 1.1, whipMult: 1.3,
    jvenomFirst: 3, jvenomEvery: 8, jvenomEveryHalf: 6.5, venomWarn: 0.7, venomClouds: 4, venomCloudsHalf: 6, venomSpread: 0.4, venomR: 22, venomTime: 3.5, venomMult: 0.5,
    jburrowFirst: 9, jburrowEvery: 13, jburrowEveryHalf: 10, burrows: 3, burrowsHalf: 4, burrowWarn: 1.5, burrowLock: 0.65, burrowR: 26, burrowMult: 1.6, burrowGap: 0.35,
    jcoilFirst: 18, jcoilEvery: 26, jcoilEveryHalf: 21, coilR0: 120, coilRMin: 30, coilTime: 7, coilTimeHalf: 6, coilSpin: 0.6, coilHits: 3, coilWallMult: 0.4, coilCrushMult: 2.5, tired: 3,
    bigMoves: ["quake", "coil"], quakeWaves: 2, quakeWavesHalf: 3, quakeW: 28, quakeWarn: 1.6, quakeWarnHalf: 1.35, quakeGap: 1.1, quakeErupt: 0.5, quakeMult: 2.0, quakeRest: 1.2
  };
  ENEMIES.cerberus_gj = {
    name: "ケルベロス", kind: "cerberus_gj", boss: true, genju: true, hp: 32200, patk: 156, matk: 0, pdef: 13, mdef: 12,
    res: { water: 1.3, fire: 0 }, speed: 34, speedHalf: 40, r: 18, color: "#3a3250",
    reach: 22, windup: 0.45, cooldown: 1.4, cooldownHalf: 1.1, biteMult: 0.55, bites: 3, biteGap: 0.18,
    chargeWarn: 0.85, chargeSpeed: 300, chargeMult: 1.8, chargeEvery: 9,
    tbreathFirst: 4, tbreathEvery: 9, tbreathEveryHalf: 7.5, tbreathWarn: 1.0, tbreathNext: 0.95, tbreathNextHalf: 0.8, tbreathLock: 0.55, tbreathVolleys: 3, tbreathGap: 0.5, tbreathMult: 1.3, fireSpeed: 140, fireSpeedHalf: 160, fireR: 10,
    hellFirst: 12, hellEvery: 20, hellEveryHalf: 16, hellHowl: 0.9, hellWarn: 1.3, hellStep: 1.2, hellR: 24, hellMult: 2.0, hellSets: 2, hellSetsHalf: 3, tired: 3
  };

  // ---- 原生の秘境のボス（段階4、2026-10-25 保護者と決定）。数字は仮（遊んでみてから直す） ----
  // 2026-10-26 見直し（保護者：簡単すぎるので強く、見た目を豪華に）：ゴーレムは HP・攻撃・岩の数を上げ、HP 半分から3回攻撃が4回、
  // 投げた岩は壁で3つのかけらに割れてはね返る（chipMult）。ダークエルフは HP を上げた。ダークアローは 2026-10-26 に、回る闇の玉を1つずつ撃つ形に作りなおした（上の ENEMIES.elf_boss）
  // くわしくは docs/game-design.md の「ボスの見直し」
  // ゴーレム（8階・中ボス）：ゆっくり歩く。近くでは、うでを広げてから、ぶん回し（まわりの広い範囲・打）。
  // 少しはなれると、ふみこみながらの3回攻撃（1回ずつ前へ出て、こぶしでたたく）。
  // 大技の岩石投げ：岩を持ち上げてから、まっすぐ投げる（rockCount〜＋1回。飛んでくる岩をよける。打の大ダメージ）。
  // 近すぎるときは、投げる前にずしんと後ろへ下がる。HP が半分を切ると、岩が rockCountHalf 回で速くなり、間かくも短くなる。投げ終わると、ふらつく（すきあり）。打と水が弱点（2026-10-26 に火から水へ）、斬と刺はいまひとつ
  ENEMIES.golem_boss = {
    name: "ゴーレム", kind: "golem_boss", boss: true, hp: 2600, patk: 28, matk: 0, pdef: 12, mdef: 5,
    res: { strike: 1.3, water: 1.3, slash: 0.75, pierce: 0.75 }, speed: 16, r: 16, cooldown: 1.6, color: "#6c665a",
    spinRange: 28, spinWarn: 0.8, spinRadius: 44, spinMult: 1.6,
    comboEvery: 6, comboHits: 3, comboHitsHalf: 4, comboRange: 80, comboWindup: 0.45, comboStep: 16, comboReach: 22, comboMult: 1.1,
    rockEvery: 11, rockEveryHalf: 7, rockCount: 4, rockCountHalf: 7, rockWindup: 0.6, rockWindupHalf: 0.45,
    rockSpeed: 140, rockSpeedHalf: 175, rockMult: 1.8, rockR: 10, chipMult: 0.6, tired: 2.0,
    backGap: 50, backTime: 0.5, backSpeed: 150   // 岩を投げるとき、近すぎたら先に後ろへ下がる
  };

  // スノーゴーレム（白銀の霊峰6階・中ボス。段階3、2026-11-09 保護者と決定。数字は仮）：ゴーレムがもと（動きは bosses.js の golem と snowGolem）。
  //   ぶん回し・3回攻撃はゴーレムと同じ。岩石投げのかわりに「雪玉ころがし」（大きな雪玉を地面に転がす。壁で3回まではね返る）。
  //   吹雪：画面が白くなり、まわりしか見えなくなる。HP 半分で1回だけ、くずれて雪だるまを3体出す（雪の山には攻撃が当たらない）。
  //   雪だるまを全部たおすと、もとにもどってふらつく。のこっていると、splitPile 秒で合体して回復する。
  //   火と打が弱点（雪がとける・くだける）、刺はいまひとつ、水は効きにくい。斬はふつう（ゴーレムとちがって、岩ではないので）。
  //   強さ：剣で約47回（Lv41・ミスリル R＋5で1振り約190）＋雪だるま。大怪鳥（約48回＋空の時間）より楽にならないように
  ENEMIES.snowgolem_boss = {
    name: "スノーゴーレム", kind: "snowgolem_boss", boss: true, snow: true, hp: 9000, patk: 70, matk: 0, pdef: 12, mdef: 6,
    res: { fire: 1.3, strike: 1.3, pierce: 0.75, water: 0.5 }, speed: 18, r: 16, cooldown: 1.5, color: "#dfe8f4",
    spinRange: 28, spinWarn: 0.8, spinRadius: 44, spinMult: 1.5,
    comboEvery: 6, comboHits: 3, comboHitsHalf: 4, comboRange: 80, comboWindup: 0.45, comboStep: 16, comboReach: 22, comboMult: 1.1,
    rockEvery: 10, rockEveryHalf: 8, rockCount: 2, rockCountHalf: 3, rockWindup: 0.7, rockWindupHalf: 0.55, tired: 2.0,
    ballSpeed: 120, ballSpeedHalf: 150, ballR: 12, ballMult: 1.6, ballBounce: 3, ballLife: 7,
    backGap: 50, backTime: 0.5, backSpeed: 150,
    blizzardEvery: 16, blizzardEveryHalf: 13, blizzardTime: 6,
    splitCount: 3, splitPile: 14, splitHeal: 0.05, reformTired: 3.0
  };
  // 雪だるま（スノーゴーレムがくずれたときに出る）：ちょこちょこ近づいて、体当たり。火と打が弱点
  ENEMIES.snowman = {
    name: "雪だるま", kind: "melee", hp: 420, patk: 65, pdef: 6, mdef: 4,
    res: { fire: 1.3, strike: 1.3, pierce: 0.75, water: 0.5 }, speed: 34, r: 6,
    reach: 14, windup: 0.5, cooldown: 1.4, lunge: 6, color: "#f4f8fc"
  };
  // 氷牙獣（白銀の霊峰12階・主。段階4、2026-11-09。数字は仮）：大オオカミがもと（動きは bosses.js の iceFang）。
  //   かみつき・大突進（赤い線で予告）は大オオカミと同じ。遠ぼえで雪オオカミを2匹呼ぶ（強さは pupHp・pupAtk）。
  //   大技「大遠ぼえ」（2026-11-09 保護者の案：遠ぼえでつららが降ってくる）：空を向いてほえると、部屋じゅうにつららが次々に降る。
  //     落ちる場所に影（輪）が出て、少しあとに落ちる。1本目はプレイヤーの足もと。HP 半分から本数が増える。いちばん大きなダメージ
  //   大ジャンプ：高くとび上がり、落ちる場所に影（輪）が出る → 着地でダメージ、まわりに氷のトゲが生える（少しおくれて）。
  //   こおりの息：扇の形に予告 → 吐く。当たるとダメージ、扇の床が frostLife 秒「すべる氷」になる。
  //   HP 半分から：氷のよろい（受けるダメージ armorCut 倍。火の攻撃を当てるか armorTime 秒でとける。armorEvery 秒ごとにまた着る）。大ジャンプが3回続けて。
  //   火が弱点（よろいもとける）、水は効きにくい。
  //   強さ：剣で約55回（Lv45・ミスリル R＋5で1振り約210）＋よろい。中ボスのスノーゴーレム（約47回）より楽にならないように
  //   2026-11-09 保護者（Lv27 で遊んで）：スノーゴーレムの攻撃がペンギンより弱かった。ボスの物攻は深さで上がらない決まった数字なのに、
  //     ふつうの敵は深さで上がる（霊峰では約7.8倍）ため。ボスと呼ばれる敵の物攻を上げ、ふつうの攻撃がペンギンの体当たりくらい、
  //     大技がすべりこみくらい（Lv45 で約90。つららは約145）になるようにした：スノーゴーレム 44→70、雪だるま 30→65、氷牙獣 46→90、雪オオカミ 22→75、つらら ×3.0→×2.2
  //   2026-11-11 保護者：つららより大ジャンプが痛い（よけられるようにするより、ダメージを下げてほしい）→ 着地 ×1.5→×1.0、氷のトゲ ×1.0→×0.7
  ENEMIES.icefang_boss = {
    name: "氷牙獣", kind: "icefang_boss", boss: true, hp: 11500, patk: 90, matk: 0, pdef: 12, mdef: 8,
    res: { fire: 1.3, water: 0.5 }, speed: 40, r: 14, color: "#dff0fa",
    reach: 20, windup: 0.45, cooldown: 1.0, cooldownHalf: 0.8,
    chargeWarn: 0.8, chargeSpeed: 300, chargeMult: 1.6, chargeEvery: 7,
    rainEvery: 14, rainEveryHalf: 11, rainHowl: 1.0, rainCount: 7, rainCountHalf: 11, rainWarn: 1.0, rainGap: 0.14, rainR: 22, rainMult: 1.8,
    howlEvery: 16, pups: 2, pupHp: 320, pupAtk: 75,
    leapEvery: 8, leapEveryHalf: 7, leapCrouch: 0.35, leapAir: 1.0, leapLock: 0.35, leapR: 30, leapMult: 1.0, leapsHalf: 3,
    spikeCount: 8, spikeDist: 46, spikeR: 12, spikeWarn: 0.35, spikeMult: 0.7,
    breathEvery: 10, breathWarn: 0.8, breathLen: 120, breathSpread: 0.45, breathMult: 1.3, frostLife: 6,
    armorCut: 0.5, armorTime: 8, armorEvery: 20
  };

  // ダークエルフ（15階・主。段階5、2026-10-26 保護者と決定）：はなれて回りながら、弓を引いて矢を撃つ（HP が半分を切ると扇に3本）。
  // ときどき闇の玉を扇に3つ（ダーク・魔法）。近づかれると回転斬り（まわり）→ 後ろへ宙返りして距離をとる（宙返りのあいだは当たらない）。
  // 大技のダークアロー（2026-10-26 保護者の案で作りなおし）：動きながら、まわりに闇の玉を daCount 個（3〜4。HP が半分を切ると daCountHalf の5〜6）
  // 回して（あらわれるのに daWindup 秒、そのあと daOrbit 秒回る。回っている玉にさわると daTouch のダメージ）、プレイヤーをねらって1つずつ撃つ（間かく daGap 秒）。
  // 撃った玉は、飛ぶ向きに長い光の尾をひく。終わるとふらつく（すきあり）。
  // HP が半分を切ると、弓が3本になる。光が弱点（刺も 2026-10-26 に足したが、2026-11-06 に外した）、闇は効かない
  ENEMIES.elf_boss = {
    // 2026-11-06 保護者：Lv24 のスナイパー（弓）でとても楽にたおせた（止まって安全に撃てて、刺の弱点で×1.5だった）。
    //   刺の弱点を外し（弱点は光だけ）、HP 3200→3800
    name: "ダークエルフ", kind: "elf_boss", boss: true, hp: 3800, patk: 24, matk: 30, pdef: 8, mdef: 12,
    res: { light: 1.3, dark: 0 }, speed: 34, r: 10, color: "#3c3058",
    keepMin: 80, keepMax: 140, aimTime: 0.45, cooldown: 1.5, arrowSpeed: 210, arrowMult: 1.0, fanHalf: 3,
    orbEvery: 7, orbCount: 3, orbCountHalf: 5, orbWindup: 0.6, orbSpeed: 100, orbMult: 0.9,
    spinRange: 22, spinWarn: 0.45, spinRadius: 34, spinMult: 1.4, spinEvery: 2.5, flipTime: 0.45, flipSpeed: 190,
    daEvery: 13, daEveryHalf: 9, daCount: [3, 4], daCountHalf: [5, 6], daWindup: 0.9, daOrbit: 1.4, daGap: 0.45, daGapHalf: 0.32, daSpeed: 175, daMult: 2.0, daR: 7, daTouch: 0.8, tired: 1.8
  };

  // ボスの階層（段階4-3）。前後の短い文章は Claude が書いた仮の文。保護者が直す。
  var BOSSES = {
    7: {
      enemy: "wolf_boss", title: "群れをしずめし者",
      before: ["森の奥から、低いうなり声がひびいてくる。", "群れの長、大オオカミが道をふさいでいる。", "「ここから先へは、通さぬ……！」"],
      after: ["大オオカミは、静かに森の奥へ去っていった。", "子オオカミたちも、そのあとを追っていく。", "森の道が、また少し先へ開けた。"]
    },
    14: {
      enemy: "tree_boss", title: "森の解放者",
      before: ["森のいちばん深いところに、古い大木が立っている。", "根が地面をゆらし、大木がゆっくりと目を開いた。", "森をおおう霧は、この大木から出ていたのだ！"],
      after: ["大木の魔物は、ふつうの古い木にもどった。", "森をおおっていた霧が晴れ、木もれ日がさしこむ。", "森は、ふたたび静けさをとりもどした。"]
    }
  };

  // 状態異常（docs/draft.md 1.7）
  var STATUS = {
    poison: { name: "毒", color: "#e070ff" },   // 2026-10-22：黄緑だと地面にまぎれるので、明るい紫に
    venom:  { name: "猛毒", color: "#ff3fb0" },   // 2026-11-01：瘴気の森のボスの毒。1秒ごとに最大HPの5%（毒の約3倍）。毒消しで治る
    para:   { name: "しびれ", color: "#ffe066" },
    sleep:  { name: "眠り", color: "#b48cf0" },
    "break": { name: "防御ダウン", color: "#ff9a4d" },
    mbreak: { name: "魔防ダウン", color: "#c070ff" },   // 2026-11-16 スペルブレイク（魔剣聖）：魔防が下がる
    slow:   { name: "おそくなった", color: "#8ad8ff" },   // 2026-11-16 ディレイ（時の賢者）・ダイヤモンドダスト：動きと攻撃が半分の速さ
    stop:   { name: "止まった", color: "#c8b0ff" }        // 2026-11-16 タイムストップ（時の賢者）：まったく動かない
  };

  // 基礎パラメーター（レベル1はどれも10。上がるたびに職業の伸びを足す。小数は持ちこす）
  function baseStats(job, level) {
    var g = JOBS[job].growth;
    return { str: 10 + g.str * (level - 1), vit: 10 + g.vit * (level - 1), mag: 10 + g.mag * (level - 1), int: 10 + g.int * (level - 1) };
  }

  // 戦闘パラメーター（docs/draft.md 1.2）
  // level：HP に (レベル−1)×3 を足す（2026-10-17 案H。深い階層でも打たれ強さが下がりすぎないように。Lv1 では 0）
  function combatStats(base, weapon, armor, level) {
    return {
      hp: Math.floor(30 + base.vit * 5 + ((level || 1) - 1) * 3),
      mp: Math.floor(10 + base.int * 2),
      patk: Math.floor(base.str + weapon.patk),
      pdef: Math.floor(base.str * 0.5 + armor.pdef),
      matk: Math.floor(base.mag + weapon.matk),
      mdef: Math.floor(base.mag * 0.5 + armor.mdef),
      crit: 0.05
    };
  }

  // 職の系統に入っているか
  function inLine(job, line) { return (LINES[line] || []).indexOf(job) >= 0; }
  // 場所の名前（2026-10-18 保護者が決定）。ダンジョン2・3は、前のダンジョンの主をたおすまで行けない（地図では「？？？」）
  var PLACES = { region: "フォレストヴェール", base: "エルム村", dungeon1: "新緑の樹海", dungeon2: "瘴気の森", dungeon3: "原生の秘境" };
  // 地方（地方2の段階1、2026-10-27 保護者と決定）。地方ごとに拠点の町とワールドマップがある。
  //   地方2の名前（フロストクレスト・鉱山の町ボルダ・黒鉄の坑道）は Claude の仮の名前（保護者があとで直す）
  //   needs：このダンジョンが開くと、その地方へ行ける（ワールドマップの端の道から。null ならはじめから）
  //   gate：町の出発の門の名前。art：町とワールドマップの絵（mapart.js）
  //   intro：その地方にはじめて着いたとき（ワールドマップを開いたとき）に1回だけ出す文。lore：町の名前の下にいつも出す文
  //   （2026-11-04 保護者が書いた文。最初の地方の intro はない：タイトルの物語がエルム村から始まるので）
  var REGIONS = {
    forestveil: { id: "forestveil", name: PLACES.region, base: PLACES.base, gate: "森の門", needs: null, art: { town: "town", world: "world" },
      lore: ["主人公たちが生まれ育った、豊かな緑に囲まれたのどかな村。", "ここから、世界を救うための長い旅が始まる。"] },
    frostcrest: { id: "frostcrest", name: "フロストクレスト", base: "鉱山の町ボルダ", gate: "山の門", needs: "kodo", art: { town: "town2", world: "world2" },
      intro: ["深い森の故郷を後にして、若者たちの旅路はいよいよ険しい雪山地方へと差し掛かる。", "豊かだった緑は次第に薄れ、冷たい風が世界の色を変えていく。", "魔王城への道を開くため、彼らはミスリルが眠る鉱山の街と、凍てつく雪山を越えなければならない。"],
      lore: ["かつて活気に満ちていた、ミスリル鉱石の採掘で栄える街。", "名産である坑道に突如として盗賊が住み着き、街の人々は頭を悩ませている。"],
      road: "ワールドマップの北の山道から行ける" },
    // ヴォルカマリン（地方3。火と水の地方。2026-11-14 段階1）：水晶の鍾乳洞 → しずみの湖底神殿 → 紅蓮の火山。氷牙獣（白銀の霊峰の主）をたおすと行ける。
    //   町と地図の絵は保護者が Gemini で作ったもの（2026-11-14）。intro と lore は Claude が書いた仮の文（保護者があとで直す）
    //   road：その地方への道が開けたときの知らせ（前の地方の地図のどこから行けるか）
    volcamarine: { id: "volcamarine", name: "ヴォルカマリン", base: "湖畔の街リムネ", gate: "湖の門", needs: "shonyu", art: { town: "town3", world: "world3" },
      intro: ["白い峰を越えると、あたたかい風がふいてきた。", "青く広い湖と、赤くけむりをはく火山。火と水がとなりあう不思議な土地、ヴォルカマリン。", "魔王城へ続く道は、この湖と火山の向こうにあるという。"],
      lore: ["大きな湖のほとりにある、漁と交易でにぎわう街。", "ちかごろ湖の底から光がもれ、火山がけむりをふき始めたと、人々はうわさしている。"],
      road: "ワールドマップの東のはしの道から行ける" },
    // ノクトガルド（地方4。魔王の地方。2026-11-21 段階1）：ダンジョンは魔王城だけ。紅蓮の竜（紅蓮の火山の主）をたおすと行ける。
    //   拠点は「最果ての村ノルン」（2026-11-21 保護者と決定。がけ下の小さな村。地図の左の廃墟は、むかしの城下町）。
    //   町と地図の絵は保護者が Gemini で作ったもの（2026-11-21）。intro と lore は Claude が書いた仮の文（保護者があとで直す）
    noctgard: { id: "noctgard", name: "ノクトガルド", base: "最果ての村ノルン", gate: "がけの坂道", needs: "castle", art: { town: "town4", world: "world4" },
      intro: ["火山をこえると、空は暗い雲におおわれていた。", "溶岩の光にてらされて、くずれた町の向こうに、黒い城がそびえている。", "魔王城。長い旅の終わりは、もうすぐそこだ。"],
      lore: ["がけの下にひっそりとある、世界のはての小さな村。", "むかしは魔王城のふもとに大きな城下町があったが、魔王がよみがえった夜にほろびたという。", "生きのこった人々が、がけの下にこの村を作った。"],
      road: "ワールドマップの右上の、ノクトガルドへの道から行ける" }
  };
  var REGION_ORDER = ["forestveil", "frostcrest", "volcamarine", "noctgard"];
  // ダンジョンの一覧（瘴気の森の段階1、2026-10-21）。階の数・ボスの階・開く条件・強さの深さはダンジョンごと。
  //   bosses：ボスの階 → BOSSES と同じ形（enemy・title・before・after）
  //   needs：このダンジョンの主をたおすと開く（null ならはじめから開いている）
  //   depthBase：強さの深さ＝depthBase＋階。敵の強さ・ごほうび・拾う装備のレベルに使う（樹海は 0 で、今までと同じ）
  //   theme：部屋の型と色合い（forest＝森の型・緑、swamp＝沼の型・青紫、wild＝遺跡と湖の型・深い緑。tiles.js・rooms.js）
  // 瘴気の森のボスは大ガマ（5階）と沼の魔女（10階）（段階4）。深さは仮（段階6で直す）。
  //   intro：ダンジョンの説明（2026-11-04 保護者が書いた文）。はじめて入ったときに1回だけ出す。ワールドマップの階を選ぶ窓にもいつも出す
  //   tagline：入るときのロード画面に、いつも出す1行（intro の1行目）
  var DUNGEONS = {
    forest1: { id: "forest1", tagline: "子供の頃、無邪気に駆け回って遊んだ懐かしい森。", intro: ["子供の頃、無邪気に駆け回って遊んだ懐かしい森。", "しかし、不穏な気配とともに最近は凶暴な魔物が姿を現し始めている。"],
      region: "forestveil", name: PLACES.dungeon1, short: "樹海", floors: 14, bosses: BOSSES, needs: null, depthBase: 0, theme: "forest", tier: 0 },
    shouki: {
      id: "shouki", tagline: "澱んだ毒沼が広がり、不気味な気配が立ち込める薄暗い森。", intro: ["澱んだ毒沼が広がり、不気味な気配が立ち込める薄暗い森。", "「夜な夜な骸骨たちが徘徊している」という不吉な噂が囁かれている。"],
      region: "forestveil", name: PLACES.dungeon2, short: "瘴気の森", floors: 10, needs: "forest1", depthBase: 14, theme: "swamp", tier: 1,
      bosses: {
        // 前後の文は Claude が書いた仮の文（保護者があとで直す）
        5: { enemy: "frog_boss", title: "沼をしずめし者",
             before: ["毒の沼が、ぶくぶくと泡を立てている。", "沼の底から、大きなカエルが顔を出した。", "「ゲロロ……この沼は、わしのものじゃ！」"],
             after: ["大ガマは、沼の底へもぐっていった。", "泡立っていた沼が、少し静かになった。", "森の奥へ、道が続いている。"] },
        10: { enemy: "witch_boss", title: "瘴気をはらう者",
              before: ["森のいちばん奥に、紫の霧がうずまいている。", "霧の中から、杖を持った魔女が現れた。", "「瘴気は、わたしの力。この森は、だれにもわたさないよ！」"],
              after: ["魔女は、霧といっしょに消えていった。", "森をおおっていた瘴気が晴れ、月の光がさしこむ。", "瘴気の森に、静けさがもどった。"] }
      }
    },
    // 原生の秘境（段階1、2026-10-25）：15階（8階にゴーレム、15階にダークエルフ）。沼の魔女をたおすと開く。
    // 深さは瘴気の森の続き（24＋階）。装備の段は鋼（段階6、2026-10-26。宝箱は鋼、開くとお店も鋼と特上の薬になる）
    hikyo: {
      id: "hikyo", tagline: "人の踏み込みを拒むかのように深く鬱蒼と茂る、誰も近づかない原生林。", intro: ["人の踏み込みを拒むかのように深く鬱蒼と茂る、誰も近づかない原生林。", "その最奥に何が潜んでいるのか、知る者は誰もいない。"],
      region: "forestveil", name: PLACES.dungeon3, short: "秘境", floors: 15, needs: "shouki", depthBase: 24, theme: "wild", tier: 2,
      // foeHp・foeAtk：ふつうの敵（ボスはのぞく）の HP・攻撃の上のせ（2026-11-01 保護者の感想：剣闘士の100こえの一撃で、ほぼみんな一撃でたおせた。
      //   装備が鋼の段になって攻撃がぐっと上がるのに、敵は深さの分しか強くならないため）。数字は遊んでみてから直す
      //   2026-11-01 昼（保護者：もうちょっと強くても。特にオオカミ）：HP 1.8→2.2、攻撃 1.2→1.3。オオカミはさらに HP ×1.4・攻撃 ×1.15（foeType）
      //   2026-11-03（保護者：攻撃も守りも高くて、クリアがぎりぎり）：少しだけ弱く。HP 2.2→2.0、攻撃 1.3→1.2、オオカミの上のせ HP 1.4→1.3・攻撃 1.15→1.1
      foeHp: 2.0, foeAtk: 1.2, foeType: { wolf: { hp: 1.3, atk: 1.1 } },
      bosses: {
        8: { enemy: "golem_boss", title: "岩をくだく者",         // ゴーレム（段階4、2026-10-25）。前後の文は Claude が書いた仮の文
             before: ["遺跡の広場に、苔むした大きな岩がころがっている。", "岩が音を立てて組み上がり、青い目が光った！"],
             after: ["ゴーレムは音を立ててくずれ、ただの岩にもどった。", "胸のしるしの光が、静かに消えていく。"] },
        15: { enemy: "elf_boss", title: "秘境をきわめし者",     // ダークエルフ（段階5、2026-10-26）。前後の文は Claude が書いた仮の文
              before: ["いちばん奥の遺跡に、白い髪の弓使いが立っている。", "「ここまで来たか。だが、秘境の守りはわたしが最後だ」"],
              after: ["ダークエルフはひざをつき、弓を下ろした。", "「……見事だ。秘境の道は、おまえたちに開こう」"] }
      }
    },
    // 黒鉄の坑道（地方2の段階1、2026-10-27）：地方2（フロストクレスト）の1つ目。12階（6階におかしら（盗賊）、12階にドワーフキング）。
    // ダークエルフ（原生の秘境の主）をたおすと開く。深さは秘境の続き（39＋階）。部屋は洞窟の型（theme: cave）。
    // 階の数は仮。ボスは6階がおかしら、12階がドワーフキング（前後の文は仮）。装備の段は仕上げの段階で決める（今は鋼）
    kodo: {
      id: "kodo", tagline: "貴重なミスリルを産出する薄暗い坑道。", intro: ["貴重なミスリルを産出する薄暗い坑道。", "現在は盗賊たちが根城を築いており、さらにその奥には「誇り高きドワーフたちが暮らしている」という噂もある。"],
      region: "frostcrest", name: "黒鉄の坑道", short: "坑道", floors: 12, needs: "hikyo", depthBase: 39, theme: "cave", tier: 2,
      // 敵の強さの上のせ（2026-11-03。原生の秘境と同じくらいの手ごたえに合わせた。装備は秘境と同じ鋼の段なので、同じように上のせがいる）：
      //   HP ×1.9・攻撃 ×1.25。ドワーフと岩の虫は、もとの HP が高い（盗賊の約1.8倍）ので HP の上のせを小さく、ドワーフは攻撃も少し小さく
      foeHp: 1.9, foeAtk: 1.25, foeType: { dwarf_axe: { hp: 0.75, atk: 0.9 }, dwarf_hammer: { hp: 0.75, atk: 0.85 }, rock_worm: { hp: 0.75 } },
      bosses: {
        6: { enemy: "bandit_boss", title: "盗賊をこらしめし者",   // 盗賊のおかしら（段階3、2026-11-03）。前後の文は Claude が書いた仮の文
             before: ["坑道の広間に、たいまつの明かりがゆれている。", "フードをかぶった男が、剣をくるりと回した。", "「ここはおれたち盗賊のなわばりだ。生きて帰れると思うなよ！」"],
             after: ["おかしらはひざをつき、剣を落とした。", "「くっ……おぼえてろ！」 煙といっしょに、おかしらは消えていった。", "坑道の奥へ、道が続いている。"] },
        12: { enemy: "dwarf_boss", title: "黒鉄をきわめし者",   // ドワーフキング（2026-11-07）。前後の文は Claude が書いた仮の文
              before: ["坑道のいちばん奥に、岩をけずった玉座がある。", "かんむりをかぶったドワーフが、大きなハンマーを地面に立てた。", "「わが坑道をあらす者よ。このハンマーで、たたきなおしてくれる！」"],
              after: ["ドワーフキングは、ハンマーを置いて、大きく息をついた。", "「……見事だ。おぬしの力、みとめよう。奥のミスリルは、持っていくがよい」", "山へ続く道が見えてきた。"] }
      }
    },
    // 烈風の峰（地方2の山。段階1、2026-11-08）：12階（6階にラフレシア、12階に大怪鳥。どちらもまだ作っていないので、
    // 今は大木の魔物とダークエルフを仮に使う）。ドワーフキング（黒鉄の坑道の主）をたおすと開く。深さは坑道の続き（51＋階）。
    // 部屋は山の型（theme: peak）。装備の段はミスリル（3。2026-11-06 に決めた足し算の伸び ×3.16）。
    // 説明は 2026-11-04 保護者が書いた山道の文。名前は仮（Claude の案）
    yama: {
      id: "yama", tagline: "雪山へと続く険しく冷たい一本道。", intro: ["雪山へと続く険しく冷たい一本道。", "頂上付近には「空の覇者である大怪鳥が巣食っている」と言い伝えられ、誰もが恐れて近寄らない。"],
      region: "frostcrest", name: "烈風の峰", short: "峰", floors: 12, needs: "kodo", depthBase: 51, theme: "peak", tier: 3,
      // 敵の強さの上のせ（段階2、2026-11-08。仮）：装備がミスリルの段（鋼の1.23倍）になる分だけ、坑道より上げた。
      //   HP ×2.3・攻撃 ×1.1（坑道は ×1.9・×1.25。山の敵はもとの攻撃が少し高いので、上のせは小さく）。tools/balance.js で、坑道と同じくらいの「何振りで」「何回で」になるようにした
      //   岩の子ゴーレムはもとの HP が高いので HP の上のせを小さく
      foeHp: 2.3, foeAtk: 1.1, foeType: { golem_kid: { hp: 0.75 } },
      bosses: {
        // room・theme：ボスの部屋をかえる（2026-11-08 保護者：ラフレシアは崖の部屋でなく、ふつうの部屋。雪の中はおかしいので、
        //   地熱で雪がとけた、湯けむりの谷にした。dungeon.js の BOSS_ROOMS と tiles.js の peakwarm）
        6: { enemy: "raff_boss", title: "峰の花をしずめし者", room: "warm", theme: "peakwarm",   // ラフレシア（段階3、2026-11-08）。前後の文は Claude が書いた仮の文
             before: ["雪がとけた谷に、湯けむりが立ちのぼっている。", "そのまんなかに、大きな花がさいている。", "あまいにおいが、あたりにただよってきた……。"],
             after: ["大きな花は、しおれて岩の間に消えた。", "峰の上へ、道が続いている。"] },
        12: { enemy: "roc_boss", title: "烈風をきわめし者",       // 大怪鳥（段階4、2026-11-09）。前後の文は Claude が書いた仮の文
              before: ["峰のいただきに、大きな巣がある。", "はげしい風が、ごうごうとふきつけてくる。", "空から、大きな影がおりてきた！"],
              after: ["風が、すっとやんだ。", "雲の切れ間から、白い雪山が見えてきた。"] }
      }
    },
    // 白銀の霊峰（地方2の雪山。段階1、2026-11-09）：12階（6階にスノーゴーレム、12階に氷牙獣。どちらもまだ作っていないので、
    // 12階はまだ作っていないので、ドワーフキングを仮に使う）。大怪鳥（烈風の峰の主）をたおすと開く。深さは峰の続き（63＋階）。
    // 部屋は雪山の型（theme: snow。一面の雪と凍った湖）。装備の段はミスリルのまま（坑道が秘境と同じ鋼だったのと同じ形。敵の上のせで強さを合わせる）。
    // 説明は 2026-11-04 保護者が書いた雪山の文。名前は仮（Claude の案）
    yuki: {
      id: "yuki", tagline: "魔王城へと続く道を阻む、凍てつくような寒さに支配された過酷な山岳地帯。", intro: ["魔王城へと続く道を阻む、凍てつくような寒さに支配された過酷な山岳地帯。", "吹雪の向こう側では、巨大な雪の獣がうごめいているという。"],
      region: "frostcrest", name: "白銀の霊峰", short: "霊峰", floors: 12, needs: "yama", depthBase: 63, theme: "snow", tier: 3,
      // 敵の強さの上のせ（段階2、2026-11-09。仮）：HP ×1.9・攻撃 ×1.1。雪山の敵はもとの HP が高め（ペンギン46・雪男60）なので、峰（×2.3）より小さく。
      //   tools/balance.js で、ペンギンの兵隊が剣で約4振り・受けて約22回（峰の雪オオカミ・岩の子ゴーレムのあいだくらい）。雪男は HP・攻撃を少し小さく（約4.5振り・約20回）
      foeHp: 1.9, foeAtk: 1.1, foeType: { yeti: { hp: 0.85, atk: 0.85 } },
      bosses: {
        6: { enemy: "snowgolem_boss", title: "雪の巨人をくだきし者", room: "snowfield",   // スノーゴーレム（段階3、2026-11-09。ゴーレムがもと）。部屋は雪原の広場。前後の文は Claude が書いた仮の文
             before: ["雪原のまんなかに、大きな雪の山がある。", "雪の山が、ゆっくりと立ち上がった！"],
             after: ["雪の巨人は、くずれて雪の山にもどった。", "霊峰の上へ、道が続いている。"] },
        12: { enemy: "icefang_boss", title: "白銀をきわめし者",   // 氷牙獣（段階4、2026-11-09。大オオカミがもと）。前後の文は Claude が書いた仮の文
              before: ["霊峰のいただきは、一面の氷だ。", "吹雪の向こうで、二つの青い目が光った。", "大きな獣のうなり声が、ひびいてくる……。"],
              after: ["獣は雪の上にたおれ、吹雪がやんだ。", "峰の向こうに、まだ見ぬ土地が広がっている。"] }
      }
    },
    // 水晶の鍾乳洞（地方3の最初のダンジョン。段階1、2026-11-14）：10階（5階・10階がボス）。氷牙獣（白銀の霊峰の主）をたおすと開く。
    //   深さは霊峰の続き（75＋階）。部屋は水晶の洞くつの型（theme: crystal。湖の下につながる、光る水晶の洞くつ。坑道と見分けがつくように）。
    //   装備の段はミスリルのまま（坑道が秘境と同じ鋼だったのと同じ形。プラチナは鍾乳洞の主をたおすと、の案）。
    //   敵は段階2（2026-11-14）で作った（洞くつガニ・地底の半魚人・水晶の精・水晶コウモリ）。5階のボスはヨロイガニ（段階3）。10階のボスは水晶の大グモ（段階4）。
    //   説明と前後の文は Claude が書いた仮の文（保護者があとで直す）
    shonyu: {
      id: "shonyu", tagline: "湖の下にひろがる、青く光る水晶の洞くつ。", intro: ["湖の下にひろがる、青く光る水晶の洞くつ。", "地底の湖には、水晶の光に引きよせられた魔物がすみついているという。"],
      // tierAfter：主（いちばん下の階）をたおしたあとの段（2026-11-17）。大グモをたおすと、鍾乳洞の宝箱とお店がプラチナになる
      region: "volcamarine", name: "水晶の鍾乳洞", short: "鍾乳洞", floors: 10, needs: "yuki", depthBase: 75, theme: "crystal", tier: 3, tierAfter: 4,
      // 敵の強さの上のせ（段階2、2026-11-14。仮）：HP ×1.9・攻撃 ×1.0。装備はミスリルのまま（深さで敵だけ強くなる）なので、攻撃は霊峰（×1.1）より少し小さく。
      //   tools/balance.js で、地底の半魚人が剣で約4振り・受けて約22回（霊峰のペンギンの兵隊と同じくらい）。洞くつガニは斬が半減なので、HP を少し小さく
      foeHp: 1.9, foeAtk: 1.0, foeType: { cave_crab: { hp: 0.8 } },
      bosses: {
        5: { enemy: "crab_boss", title: "よろいのからをわりし者", room: "lakeside",   // ヨロイガニ（段階3、2026-11-15）。部屋は地底湖のほとり。前後の文は Claude が書いた仮の文
             before: ["地底の湖のほとりに、赤い岩のようなものがある。", "岩がゆっくりと立ち上がり、大きなはさみをふり上げた！"],
             after: ["大ガニは、あわをはきながら、湖の底へしずんでいった。", "洞くつの奥へ、道が続いている。"] },
        10: { enemy: "spider_boss", title: "水晶をきわめし者",   // 水晶の大グモ（段階4、2026-11-15）。前後の文は Claude が書いた仮の文
              before: ["洞くつのいちばん奥は、天井まで水晶でおおわれている。", "水晶の光が、ふっと暗くなった……。", "天井から、大きな水晶をかかえたクモが下りてきた！"],
              after: ["大グモの水晶から光が消え、洞くつに静けさがもどった。", "地上へ出る道の先に、大きな湖が見えている。"] }
      }
    },
    // しずみの湖底神殿（地方3の2つ目のダンジョン。段階1、2026-11-18）：12階（6階・12階がボス）。水晶の大グモ（鍾乳洞の主）をたおすと開く。
    //   深さは鍾乳洞の続き（85＋階）。部屋は湖の底にしずんだ神殿の型（theme: temple。青緑の石だたみ・水路・石柱・海藻）。
    //   装備の段は、はじめからプラチナ（tier: 4。2026-11-17 段階5で決めた形）。
    //   敵は段階2（2026-11-18）で作った（神殿の石像兵・神殿ウツボ・神殿クラゲ・しずみの神官。地底の半魚人も出る）。
    //   6階のボスは大ダコ（段階3、2026-11-18）。12階の主は水竜（段階4、2026-11-19）。
    //   説明と前後の文は Claude が書いた仮の文（保護者があとで直す）
    kotei: {
      id: "kotei", tagline: "湖の底にしずんだ、古い神殿。", intro: ["湖のまんなかの底にしずんだ、古い神殿。", "ふしぎな力で水が入らない神殿の中には、湖の魔物がすみついているという。"],
      region: "volcamarine", name: "しずみの湖底神殿", short: "湖底神殿", floors: 12, needs: "shonyu", depthBase: 85, theme: "temple", tier: 4,
      // 敵の強さの上のせ（段階2、2026-11-18。仮）：HP ×1.8・攻撃 ×1.05。装備がプラチナに上がった（×1.19）ので、新しい段の最初の峰と同じく少し楽にする。
      //   tools/balance.js で、地底の半魚人が剣で約3.4振り・受けて約22回（鍾乳洞は約3.9振り・約22回）。石像兵は斬が半減なので、HP を少し小さく
      foeHp: 1.8, foeAtk: 1.05, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        6: { enemy: "octo_boss", title: "大ダコの足を切りし者", room: "altar",   // 大ダコ（段階3、2026-11-18）。部屋は水の祭壇。前後の文は Claude が書いた仮の文
             before: ["神殿の奥に、大きな水の祭壇がある。", "水の中から、赤むらさきの足が何本ものびてきた！", "大ダコが、祭壇からはい上がってきた！"],
             after: ["大ダコは、墨をはきながら、祭壇の水の底へにげていった。", "神殿の奥へ、道が続いている。"] },
        12: { enemy: "wdragon_boss", title: "湖底神殿をきわめし者",   // 水竜（段階4、2026-11-19）。前後の文は Claude が書いた仮の文
              before: ["神殿のいちばん奥は、水路にかこまれた広間だ。", "水面が大きくもり上がった……。", "青い水竜が、水しぶきを上げてあらわれた！"],
              after: ["神殿に、静けさがもどった。", "湖の向こうに、赤い火山が見えている。"] }
      }
    },
    // 紅蓮の火山（地方3の3つ目・最後のダンジョン。段階1、2026-11-20）：12階（6階・12階がボス）。水竜（湖底神殿の主）をたおすと開く。
    //   深さは湖底神殿の続き（97＋階）。部屋は火山の型（theme: volcano。黒い溶岩の岩・赤く光るひび・溶岩の川・岩の柱）。装備の段はプラチナ（tier: 4）。
    //   敵とボスはまだ仮：敵は湖底神殿の後半（石像兵・ウツボ・神官）、ボスは大ダコと水竜（段階2〜4で作る。案は炎の巨人 → 紅蓮の竜）。
    //   主（紅蓮の竜）をたおすと、エルダースタッフ（最強の杖。loot.js の LEGENDS）がもらえ、地図にノクトガルドへの道が出る（段階5、2026-11-21。地方4はまだなので通れない）。説明と前後の文は Claude が書いた仮の文（保護者があとで直す）
    kazan: {
      id: "kazan", tagline: "燃える溶岩が流れる、赤い火山。", intro: ["湖の東にそびえる、赤い火山。", "溶岩の川が流れる山の中には、炎の魔物がすみついているという。"],
      region: "volcamarine", name: "紅蓮の火山", short: "火山", floors: 12, needs: "kotei", depthBase: 97, theme: "volcano", tier: 4,
      foeHp: 1.8, foeAtk: 1.05, foeType: { magma_golem: { hp: 0.8 } },   // 岩人形はかたくて HP が多いので少し減らす（湖底神殿の石像兵と同じ）
      bosses: {
        6: { enemy: "giant_boss", title: "炎の巨人の火を消せし者", room: "magma",   // 炎の巨人（段階3、2026-11-20）。部屋は炎の巨人の広間。前後の文は Claude が書いた仮の文
             before: ["溶岩にかこまれた、広い岩の広間に出た。", "地ひびきがして、燃える髪の巨人が立ち上がった！"],
             after: ["巨人の体の火が消え、ただの岩になってくずれた。", "火山の上へ、道が続いている。"] },
        12: { enemy: "fdragon_boss", title: "紅蓮の火山をきわめし者",   // 紅蓮の竜（段階4、2026-11-20）。前後の文は Claude が書いた仮の文
              before: ["火山のいちばん上は、溶岩がうずまく火口だ。", "溶岩の中から、赤いつばさの竜が舞い上がった！"],
              after: ["火口に、静けさがもどった。", "火山の向こうに、暗い雲におおわれた土地が見えている。"] }
      }
    },
    // ---- 幻獣の祠（召喚士。2026-11-22 から1体ずつ作る） ----
    //   1階だけ（入口 → 祠の守りの魔物の部屋 → 幻獣の広間）。DUNGEON_ORDER には入れない。
    //   2026-12-03 保護者：もとのダンジョン（at）の最奥、ボスのいた階の次の階に出る（ワールドマップでそのダンジョンを選ぶと「〇階の奥：〜の祠」）。
    //   castle：魔王城のこの階（そのダンジョンのよみがえったボス）をたおすと開く。デバッグ用のセーブと全開放の試しでは、いつでも入れる（worldmap.js）。
    //   開く順（2026-12-14 保護者「召喚士の熟練度順に出ないとへん」）：召喚士の★の順に、ケルベロス 2階 → ガルーダ 6階 → リヴァイアサン 10階 →
    //     フェニックス 14階 → ヨルムンガンド 18階 → ガイア 22階（最強武器とかわりばんこ）。強さもこの順（よみがえったボスのその階の HP に合わせる）。祠の場所（at）は前のまま。
    //     幻獣の強さ（2026-12-14 保護者「ケルベロスが思ったより弱かった。Lv50 で回復なし・だれもたおれずにゴリ押しで勝てた」）：
    //       その階のよみがえったボスより強くする。HP はボスの約1.7倍（フェニックスはたまごのぶん少なめ）、攻撃は約1.15倍。数字は仮
    //     （2026-12-03〜12-14 は、ガイア 2階 → ヨルムンガンド 4階 → ケルベロス 12階 → ガルーダ 14階 → リヴァイアサン 22階 → フェニックス 24階だった）
    //   深さは魔王城のその階（109＋階）。部屋の型と道中の敵は、今は湖底神殿のもの（theme: temple）。装備の段はプラチナ（ダイヤの段ができたら上げる）。
    //   前後の文は Claude が書いた仮の文（保護者があとで直す）
    gj_cerberus: {
      id: "gj_cerberus", shrine: true, genju: "cerberus_gj", castle: 2, at: "kodo", tagline: "地獄の番犬がねむる祠。", intro: ["古い石の祠。奥から、低いうなり声がひびいてくる。", "ここには、3つの首を持つ地獄の番犬がいるという。"],
      region: "frostcrest", name: "ケルベロスの祠", short: "ケルベロス", floors: 1, needs: null, depthBase: 111, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "cerberus_gj", title: "地獄の番犬をしずめし者", room: "shrine",
             before: ["祠の奥の広間に、黒い大きな犬がねそべっている。", "3つの首が、いっせいにこちらを向いた！", "ケルベロスが、炎をまとって立ち上がった！"],
             after: ["ケルベロスは、しずかに頭を下げた。", "3つの首が、こちらを主とみとめたように見つめている……。"] }
      }
    },
    // リヴァイアサンの祠（3体目。2026-12-01）：魔王城10階（2026-12-14 から）のよみがえった水竜をたおすと、湖底神殿の奥（13階）に開く。広間は柱の少ない「幻獣の広間」（大渦から歩いてにげる）
    // ヨルムンガンドの祠（5体目。2026-12-01）：魔王城18階（2026-12-14 から）のよみがえった沼の魔女をたおすと、瘴気の森の奥（11階）に開く
    gj_jormun: {
      id: "gj_jormun", shrine: true, genju: "jormun_gj", castle: 18, at: "shouki", tagline: "世界をとりまく大蛇がねむる祠。", intro: ["床に大きなうろこのあとがのこる、長い長い祠。", "ここには、世界をひとまわりするほど大きな蛇がいるという。"],
      region: "forestveil", name: "ヨルムンガンドの祠", short: "ヨルムンガンド", floors: 1, needs: null, depthBase: 127, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "jormun_gj", title: "世界蛇をしずめし者", room: "shrine",
             before: ["床がゆれて、石のすきまから黒い霧がもれてきた。", "広間のまわりを、何かがぐるりと動いている……！", "ヨルムンガンドが、黄色い目を光らせて頭をもたげた！"],
             after: ["ヨルムンガンドは、ゆっくりと地の底へもどっていった。", "あとに、みどり色にかがやくうろこが1まい、のこっている……。"] }
      }
    },
    // 玉座の間（試し。2026-12-02）：魔王と戦ってみるための仮のダンジョン。本当は魔王城25階（玉座の間）。
    //   魔王城ができるまでは、幻獣の祠と同じく、デバッグ用のセーブと全開放の試しのときだけ地図に出す（worldmap.js）。魔王城ができたら消して、25階へ移す。
    //   第1形態（闇の王）→ 第2形態（鏡の王）→ 第3形態（魔獣）。前後の文は Claude が書いた仮の文（保護者があとで直す）
    maou_trial: {
      id: "maou_trial", shrine: true, castle: 25, tagline: "魔王が待つ玉座の間（試し）。", intro: ["黒い石の長い廊下。奥に、大きな扉がある。", "扉の向こうに、魔王が待っているという。"],
      region: "noctgard", name: "玉座の間（試し）", short: "玉座の間", floors: 1, needs: null, depthBase: 125, theme: "castle", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "darklord_boss", title: "魔王に挑みし者", room: "throne",
             before: ["玉座の間は、しんと静まりかえっている。", "玉座から、マントの影がゆっくりと立ち上がった。", "「よくぞ来た。だが、ここが旅の終わりだ」", "闇の王が、大剣をぬいた！"],
             after: ["魔獣は大きくほえると、次元の裂け目の向こうへ消えていった。", "裂け目がとじ、夜のバルコニーに静けさがもどった。"] }
      }
    },
    // ガイアの祠（6体目・★7。2026-12-01）：魔王城22階（2026-12-14 から）のよみがえった大木の魔物をたおすと、新緑の樹海の奥（15階）に開く。たおすと大事なもの「大地のめぐみ」
    gj_gaia: {
      id: "gj_gaia", shrine: true, genju: "gaia_gj", castle: 22, at: "forest1", tagline: "大地の女神がねむる祠。", intro: ["石の床のすきまから、草と花が生えている祠。", "ここには、大地そのものの女神がいるという。"],
      region: "forestveil", name: "ガイアの祠", short: "ガイア", floors: 1, needs: null, depthBase: 131, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "gaia_gj", title: "大地の女神にみとめられし者", room: "shrine",
             before: ["広間の床いっぱいに、花がさいている。", "花のまんなかから、緑の髪の女の人がしずかに浮かび上がった。", "ガイアが、杖をかかげてこちらを見た！"],
             after: ["ガイアは杖を下ろし、やさしくほほえんだ。", "「よくぞここまで。大地は、あなたたちの味方です」", "あとに、あたたかく光る緑の葉が1まい、のこっている……。"] }
      }
    },
    // フェニックスの祠（4体目。2026-12-01）：魔王城14階（2026-12-14 から）のよみがえった紅蓮の竜をたおすと、紅蓮の火山の奥（13階）に開く。たおすと大事なもの「不死鳥の羽」（防具やアクセサリではない）
    gj_phoenix: {
      id: "gj_phoenix", shrine: true, genju: "phoenix_gj", castle: 14, at: "kazan", tagline: "炎の鳥がねむる祠。", intro: ["床の石があたたかい、赤い祠。", "ここには、何度でもよみがえる火の鳥がいるという。"],
      region: "volcamarine", name: "フェニックスの祠", short: "フェニックス", floors: 1, needs: null, depthBase: 123, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "phoenix_gj", title: "不死の炎をしずめし者", room: "shrine",
             before: ["広間のまんなかで、小さな火がゆれている。", "火はみるみる大きくなり、つばさの形になった！", "フェニックスが、炎をまとって舞い上がった！"],
             after: ["フェニックスの炎が、しずかに消えていった。", "あとに、まだあたたかい赤い羽が1まい、のこっている……。"] }
      }
    },
    gj_levia: {
      id: "gj_levia", shrine: true, genju: "levia_gj", castle: 10, at: "kotei", tagline: "深い海の竜がねむる祠。", intro: ["床に海の水がしみ出している、古い祠。", "ここには、海をすべる大きな竜がいるという。"],
      region: "volcamarine", name: "リヴァイアサンの祠", short: "リヴァイアサン", floors: 1, needs: null, depthBase: 119, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "levia_gj", title: "深海の竜をしずめし者", room: "shrine",
             before: ["広間の水たまりが、ぐるぐるとうずをまきはじめた。", "水の中から、金色の目が2つ、こちらを見ている！", "リヴァイアサンが、水しぶきを上げて立ち上がった！"],
             after: ["リヴァイアサンは、しずかに水の中へしずんでいった。", "水面に、青くかがやくうろこが1まい、うかんでいる……。"] }
      }
    },
    // ガルーダの祠（2体目。2026-11-30）：魔王城6階（2026-12-14 から）のよみがえった大怪鳥をたおすと、烈風の峰の奥（13階）に開く。広間は柱の多い「嵐の広間」（暴風を柱のかげでしのぐ）
    gj_garuda: {
      id: "gj_garuda", shrine: true, genju: "garuda_gj", castle: 6, at: "yama", tagline: "黒い嵐の鳥がねむる祠。", intro: ["風の音がやまない、高い石の祠。", "ここには、黒い羽の大きな鳥がすんでいるという。"],
      region: "frostcrest", name: "ガルーダの祠", short: "ガルーダ", floors: 1, needs: null, depthBase: 115, theme: "temple", tier: 4,
      foeHp: 1.8, foeAtk: 1.1, foeType: { stone_guard: { hp: 0.8 } },
      bosses: {
        1: { enemy: "garuda_gj", title: "黒き嵐をしずめし者", room: "gale",
             before: ["広間の天井から、黒い羽がまいおちてくる。", "赤い目が、上からこちらを見下ろしている！", "ガルーダが、つばさを大きく広げた！"],
             after: ["ガルーダは、ゆっくりとつばさをたたんだ。", "黒い羽が1まい、手もとにまいおりた……。"] }
      }
    },
    // 魔王城（地方4のダンジョン。段階1、2026-11-21）：25階（2026-12-03 保護者：ごほうびのないボスははずし、「ふつうの階→ごほうびのボス」のくり返しに）。
    //   2階ひと組を12回：1階目はそのボスのダンジョンの部屋と敵（強い版。ボスの1つ前の階）、2階目に「よみがえった」ボス。25階は玉座の間の魔王。
    //   どのボスも、たおすと最強武器（6本）か、もとのダンジョンの奥の幻獣の祠（6体）が開く（ごほうびは下の revive のところに表）。
    //   深さは紅蓮の火山の続き（109＋階）。装備の段はダイヤ（tier: 5）。
    //   部屋は、もとのダンジョンの部屋を、魔王の力でむらさきがかった暗い色にしたもの（dark。tiles.js）。どのダンジョンの部屋と敵かは lookOf で決める。
    //   ボスは「よみがえった〜」（下の revive。技はもとのまま、強さだけ魔王城に合わせる。2026-12-03）。
    //   groups：組ごとのもとのダンジョン（from）と、そのダンジョンのどのボスか（boss：0＝中ボス・1＝主）。foeHp・foeAtk・foeType はその組のふつうの敵の上のせ
    //   説明と前後の文は Claude が書いた仮の文（保護者があとで直す）
    //   mul（2026-12-14 保護者「手応え的に弱かった」）：組ごとの、ふつうの敵の上のせ（foeHp・foeAtk・foeType にさらにかける）。
    //     もとのダンジョンの敵は、前のダンジョンほど HP と攻撃が低いので、組ごとにそろえた。めやすは「紅蓮の火山のふつうの敵の平均」に対して
    //     HP ×1.5（1組目）→ ×2.0（12組目）、攻撃 ×1.25 → ×1.5。数字は仮（遊んでみて直す）
    //   ふつうの敵は魔王城の闇の色にする（monsters.js の small の dark）。闇の騎士・ガーゴイルを、もとの敵にまぜて出す（dungeon.js の castleMix）
    castle: {
      id: "castle", tagline: "魔王がすむ、黒い城。", intro: ["溶岩の上にそびえる、黒い城。", "城の中では、魔王の力で、これまでの旅で通ってきた場所がよみがえっているという。", "たおしたはずの魔物たちも、また待ちかまえている……。"],
      region: "noctgard", name: "魔王城", short: "魔王城", floors: 25, needs: "kazan", depthBase: 109, theme: "forest", tier: 5,
      foeHp: 1.9, foeAtk: 1.1,
      groups: [
        // 2026-12-14 保護者「祠と最強装備の順番」：幻獣の祠と最強武器を、かわりばんこに置く。祠は召喚士の★の順（ケルベロス★2 → … → ガイア★7）、
        //   最強武器は旅の順（もとのダンジョンの順）。祠の階のボスは、その祠のあるダンジョンのボス。mul はその組の敵に合わせて組みなおした
        { mul: { hp: 1.4, atk: 1.2 }, from: "kodo", boss: 1, foeType: { dwarf_axe: { hp: 0.75, atk: 0.9 }, dwarf_hammer: { hp: 0.75, atk: 0.85 }, rock_worm: { hp: 0.75 } } },   // 2階 ドワーフキング → ケルベロスの祠（★2）
        { mul: { hp: 1.55, atk: 1.3 }, from: "hikyo", boss: 0, foeType: { wolf: { hp: 1.3, atk: 1.1 } } },   // 4階 ゴーレム → カイザーナックル
        { mul: { hp: 1.6, atk: 1.2 }, from: "yama", boss: 1, foeType: { golem_kid: { hp: 0.75 } } },   // 6階 大怪鳥 → ガルーダの祠（★3）
        { mul: { hp: 1.6, atk: 1.3 }, from: "hikyo", boss: 1, foeType: { wolf: { hp: 1.3, atk: 1.1 } } },   // 8階 ダークエルフ → イージスボウ
        { mul: { hp: 1.5, atk: 1.12 }, from: "kotei", boss: 1, foeType: { stone_guard: { hp: 0.8 } } },  // 10階 水竜 → リヴァイアサンの祠（★4）
        { mul: { hp: 1.95, atk: 1.45 }, from: "kodo", boss: 0, foeType: { dwarf_axe: { hp: 0.75, atk: 0.9 }, dwarf_hammer: { hp: 0.75, atk: 0.85 }, rock_worm: { hp: 0.75 } } },   // 12階 おかしら → デュランダル
        { mul: { hp: 1.5, atk: 1.12 }, from: "kazan", boss: 1, foeType: { magma_golem: { hp: 0.8 } } },   // 14階 紅蓮の竜 → フェニックスの祠（★5）
        { mul: { hp: 1.45, atk: 1.25 }, from: "yuki", boss: 1, foeType: { yeti: { hp: 0.85, atk: 0.85 } } },   // 16階 氷牙獣 → トールアックス
        { mul: { hp: 2.0, atk: 1.6 }, from: "shouki", boss: 1 },    // 18階 沼の魔女 → ヨルムンガンドの祠（★6）
        { mul: { hp: 1.55, atk: 1.1 }, from: "shonyu", boss: 1, foeType: { cave_crab: { hp: 0.8 } } },   // 20階 水晶の大グモ → グングニル
        { mul: { hp: 2.15, atk: 1.65 }, from: "forest1", boss: 1 },   // 22階 大木の魔物 → ガイアの祠（★7）
        { mul: { hp: 1.5, atk: 1.1 }, from: "kotei", boss: 0, foeType: { stone_guard: { hp: 0.8 } } }   // 24階 大ダコ → エクスカリバー
      ],
      throne: "kazan",   // いちばん上の階（25階）は魔王の階（throneFloor）。ここは lookOf がもとのダンジョンを返すためだけ
      bosses: {}   // 下の castleBosses() で、もとのダンジョンのボスから作る
    }
  };
  // 闇の闘技場（2026-12-03 保護者と決定）：魔王をたおすと、魔王城の中に開く（ワールドマップの魔王城から入る）。
  //   ダンジョンと同じく知恵の試練を解いて出発し、出発の回数に数える。相手は「最上級職の影」3人（鏡の王と同じ技）。
  //   5分の勝ちぬき。3人をたおすと次の3人（少し強い）。いちばんよい記録（勝ちぬいた回数）を残す。ごほうびはなし。
  //   DUNGEON_ORDER には入れない（core.js の startDarkArena で始まる。部屋は闘技場の部屋を魔王城の絵で）
  DUNGEONS.darkarena = {
    id: "darkarena", darkArena: true, tagline: "最上級職の影と戦う、魔王城の闘技場。", intro: ["魔王城の地下に、黒い闘技場がのこっている。", "影たちが、次の挑戦者を待っている。"],
    region: "noctgard", name: "闇の闘技場", short: "闇の闘技場", floors: 1, needs: null, depthBase: 134, theme: "castle", tier: 5, bosses: {}
  };
  // ---- よみがえったボス（魔王城の2階ひと組の2階目。2026-12-03）----
  //   2026-12-03 保護者「技の変更はなしで、強さだけ強く」：戦い方はもとのボスのまま、強さだけ魔王城に合わせる。
  //   同じ日に「ごほうびのないボスははずす」：12体だけ。どれも、たおすと最強武器か幻獣の祠。
  //   id は もとの id ＋ "_r"。名前は「よみがえった〜」（図鑑では別の魔物）。絵はもとのボスと同じで、足もとに闇のもや。
  //   強さのめやす（tools/balance.js と同じ式。戦士・剣・UR＋10）：HP は階ごとに少しずつ上がる（2階 19000 → 24階 37000）。
  //   ふつうの攻撃が体力の約4%、大技が約15%（物攻 134〜170）。もとの大技の倍率が 2.0 をこえるもの（大木の魔物・沼の魔女）は、
  //   低い物攻のための数字だったので 1.6〜1.7 に下げた。minionDepth：呼んだ子分の強さの深さ（魔王城の深さに合わせる）。数字は仮（遊んでみて直す）
  //   ごほうび：武器は loot.js の LEGENDS（from）、幻獣の祠は下の DUNGEONS.gj_*（castle：その階）
  function revive(id, o) {
    var base = ENEMIES[id], d = {}, k;
    for (k in base) d[k] = base[k];
    for (k in o) d[k] = o[k];
    d.revived = true; d.baseName = base.name; d.name = "よみがえった" + base.name;
    ENEMIES[id + "_r"] = d;
  }
  // 2026-12-14 ボスの順を祠の順に変えた（groups）。強さは「階」で決める：HP 2階 19000 → 24階 37000、物攻 136 → 170（前と同じ曲線）。
  //   魔攻のあるボス（沼の魔女・ダークエルフ）は、前の物攻と魔攻のわりあいのまま。もとの大技の倍率の直し（大木・魔女）と、呼ぶ子分の深さ（109＋階）は前と同じ考え
  // 2026-12-14 保護者「魔王城の復活したボスが弱い」：HP ×1.5・攻撃 ×1.15（HP 2階 28500 → 24階 55500）。数字は仮
  revive("dwarf_boss",     { hp: 28500, patk: 156, pdef: 15, mdef: 12, minionDepth: 111 });                    // 2階 → ケルベロスの祠
  revive("golem_boss",     { hp: 31000, patk: 161, pdef: 15, mdef: 11 });                                      // 4階 → カイザーナックル
  revive("roc_boss",       { hp: 33000, patk: 163, pdef: 13, mdef: 13 });                                      // 6階 → ガルーダの祠
  revive("elf_boss",       { hp: 35000, patk: 161, matk: 170, pdef: 13, mdef: 16, minionDepth: 117 });         // 8階 → イージスボウ
  revive("wdragon_boss",   { hp: 37000, patk: 168, pdef: 14, mdef: 14, waveMult: 1.9 });                       // 10階 → リヴァイアサンの祠
  revive("bandit_boss",    { hp: 39000, patk: 172, pdef: 14, mdef: 12, minionDepth: 121 });                    // 12階 → デュランダル
  revive("fdragon_boss",   { hp: 41000, patk: 175, pdef: 15, mdef: 14 });                                      // 14階 → フェニックスの祠
  revive("icefang_boss",   { hp: 43500, patk: 179, pdef: 14, mdef: 12, minionDepth: 125 });                    // 16階 → トールアックス
  revive("witch_boss",     { hp: 46500, patk: 160, matk: 195, pdef: 13, mdef: 16, pillarMult: 1.6, minionDepth: 127 });   // 18階 → ヨルムンガンドの祠
  // 地方3の大グモ・大ダコの呼ぶ子分（子グモ・大ダコの足）は、もとのまま（仕掛けの数字なので）
  revive("spider_boss",    { hp: 48000, patk: 186, pdef: 14, mdef: 12 });                                      // 20階 → グングニル
  revive("tree_boss",      { hp: 52000, patk: 190, pdef: 13, mdef: 11, rootMult: 1.7 });                       // 22階 → ガイアの祠
  revive("octo_boss",      { hp: 55500, patk: 195, pdef: 14, mdef: 12 });                                      // 24階 → エクスカリバー

  // 魔王城のボス（2階目ごと）：もとのダンジョンのボス（部屋も同じ）を、よみがえったボス（上の revive）にして出す。title と前後の文は魔王城のもの（仮の文）
  (function castleBosses() {
    var C = DUNGEONS.castle;
    C.groups.forEach(function (g, i) {
      var D = DUNGEONS[g.from], fl = Object.keys(D.bosses).map(Number).sort(function (a, b) { return a - b; });
      var B = D.bosses[fl[g.boss]], n = ENEMIES[B.enemy].name, R = ENEMIES[B.enemy + "_r"] ? B.enemy + "_r" : B.enemy;
      g.bossFloor = fl[g.boss];   // もとのダンジョンでのボスの階（lookOf と幻獣の祠の階の名前に使う）
      C.bosses[i * 2 + 2] = { enemy: R, room: B.room, theme: B.theme,
        title: g.boss ? "よみがえった" + n + "をたおせし者" : "よみがえった" + n + "をしずめし者",
        before: [D.name + "の景色が、暗い城の中に広がっている。", "たおしたはずの" + n + "が、魔王の力でよみがえった！"],
        after: [n + "は、黒いけむりになって消えた。", "城の上へ、階段が続いている。"] };
    });
    // いちばん上の階（25階）：魔王の階（大広間 → 玉座の間 → バルコニー。闇の王 → 鏡の王 → 魔獣）
    var M = DUNGEONS.maou_trial.bosses[1];
    C.bosses[C.floors] = { enemy: M.enemy, room: "throne", theme: "castle", title: "魔王をたおせし者", before: M.before,
      after: ["魔獣は大きくほえると、次元の裂け目の向こうへ消えていった。", "城をおおっていた黒い雲が、晴れていく。", "長い旅が、終わった。"] };
  })();
  var DUNGEON_ORDER = ["forest1", "shouki", "hikyo", "kodo", "yama", "yuki", "shonyu", "kotei", "kazan", "castle"];
  // どのダンジョンの部屋・敵・罠にするか（魔王城だけ、階ごとにもとのダンジョンに変わる。2026-11-21）
  //   { dungeon：もとのダンジョンの id, floor：もとのダンジョンでの階（前半・後半の敵や罠の数に使う）, group：魔王城の組（ほかは null）}
  //   2階ひと組（2026-12-03 に3階ひと組から）：1階目→そのボスの1つ前の階、2階目→ボスの階。25階は throne のダンジョンのいちばん上
  function lookOf(id, floor) {
    var D = dungeonOf(id);
    if (!D.groups) return { dungeon: D.id, floor: floor, group: null };
    var gi = Math.floor((floor - 1) / 2);
    if (gi >= D.groups.length) return { dungeon: D.throne, floor: DUNGEONS[D.throne].floors, group: null };
    var g = D.groups[gi], S = DUNGEONS[g.from];
    var sf = (floor - 1) % 2 === 0 ? Math.max(1, g.bossFloor - 1) : g.bossFloor;
    return { dungeon: S.id, floor: sf, group: g };
  }
  // 地方の中のダンジョン（ワールドマップに出す順）
  function regionOf(id) { return REGIONS[id] || REGIONS.forestveil; }
  function dungeonsIn(region) { return DUNGEON_ORDER.filter(function (d) { return DUNGEONS[d].region === region; }); }
  // 装備の段（2026-10-22）：0＝銅（新緑の樹海）、1＝鉄（瘴気の森）、2＝鋼（原生の秘境。2026-10-26）。段ごとの名前（書いていない段は item の名前）
  // 弓・杖・服・ローブは鉄ではないので、それらしい名前にした（保護者があとで直してよい）
  var TIER_NAMES = {
    1: { sword: "鉄の剣", greatsword: "鉄の大剣", axe: "鉄の斧", bow: "鉄の弓", spear: "鉄の槍", fist: "鉄のこて", staff: "銀の杖",
         heavy: "鉄のよろい", light: "なめし革の服", magic: "絹のローブ" },
    // 鋼の段（原生の秘境の段階6、2026-10-26）。弓・杖・服・ローブは、それらしい名前にした（保護者があとで直してよい）
    2: { sword: "鋼の剣", greatsword: "鋼の大剣", axe: "鋼の斧", bow: "風の長弓", spear: "鋼の槍", fist: "鋼のこて", staff: "水晶の杖",
         heavy: "鋼のよろい", light: "けものの皮の服", magic: "星のローブ" },
    // ミスリルの段（烈風の峰。2026-11-08。ドワーフキングをたおすと、宝箱とお店がミスリルになる）。名前は仮（保護者があとで直してよい）
    3: { sword: "ミスリルの剣", greatsword: "ミスリルの大剣", axe: "ミスリルの斧", bow: "銀翼の弓", spear: "ミスリルの槍", fist: "ミスリルのこて", staff: "月光の杖",
         heavy: "ミスリルのよろい", light: "ミスリルの鎖かたびら", magic: "銀糸のローブ" },
    // プラチナの段（地方3。2026-11-17。水晶の大グモ（鍾乳洞の主）をたおすと、宝箱とお店がプラチナになる）。名前は 2026-11-10 保護者と決めたもの
    4: { sword: "プラチナの剣", greatsword: "プラチナの大剣", axe: "プラチナの斧", bow: "プラチナの弓", spear: "プラチナの槍", fist: "プラチナのこて", staff: "太陽の杖",
         heavy: "プラチナのよろい", light: "プラチナの鎖かたびら", magic: "プラチナのローブ" },
    // ダイヤの段（魔王城。2026-11-21 段階1。はじめからダイヤ）。名前は 2026-11-10 保護者と決めたもの
    5: { sword: "ダイヤの剣", greatsword: "ダイヤの大剣", axe: "ダイヤの斧", bow: "ダイヤの弓", spear: "ダイヤの槍", fist: "ダイヤのこて", staff: "ダイヤの杖",
         heavy: "ダイヤのよろい", light: "ダイヤの鎖かたびら", magic: "ダイヤのローブ" }
  };
  var TIER_LABEL = ["銅", "鉄", "鋼", "ミスリル", "プラチナ", "ダイヤ"];
  function dungeonOf(id) { return DUNGEONS[id] || DUNGEONS.forest1; }
  function isBossFloor(id, floor) { return !!dungeonOf(id).bosses[floor]; }
  function bossInfo(id, floor) { return dungeonOf(id).bosses[floor] || null; }
  function depthOf(id, floor) { return dungeonOf(id).depthBase + floor; }
  // 「新緑の樹海 3階」のような階の名前。dungeon を省くと新緑の樹海
  function floorLabel(floor, dungeon) { return dungeonOf(dungeon).darkArena ? dungeonOf(dungeon).name : dungeonOf(dungeon).name + " " + floor + "階"; }
  // 「3階」「7階（ボス）」
  function floorName(floor, dungeon) { return floor + "階" + (isBossFloor(dungeon, floor) ? "（ボス）" : ""); }
  // ふつうの攻撃の待ち時間（杖で魔法弾をうつ職は、魔法弾の待ち時間）
  function weaponWait(weapon, job) {
    var w = WEAPONS[weapon];
    if (w.bolt && w.bolt.wait && inLine(job, w.boltFor)) return w.bolt.wait;
    return w.wait;
  }

  // スキルの条件に合うか（合わないスキルはセットできない）
  function canSet(skill, job, weapon) {
    var c = skill.cond;
    if (!c) return true;
    if (c.weapons && c.weapons.indexOf(weapon) < 0) return false;
    if (c.line && !inLine(job, c.line)) return false;
    if (c.only && job !== c.only) return false;   // 職業専用（最上級職の★6。2026-11-09 保護者と決定）
    return true;
  }
  function condText(skill) {
    var c = skill.cond;
    if (!c) return "条件なし";
    var t = c.weapons ? c.weapons.map(function (w) { return WEAPONS[w].name; }).join("・") + "を装備" : c.line ? JOBS[c.line].name + "の系統" : "";
    if (c.only) t = JOBS[c.only].name + "だけ" + (c.weapons ? "・" + t : "");
    return t;
  }

  return {
    ELEMENTS: ELEMENTS, WEAPONS: WEAPONS, ARMORS: ARMORS, STARTER_ARMORS: STARTER_ARMORS, JOBS: JOBS, JOB_ORDER: JOB_ORDER, UPPER_ORDER: UPPER_ORDER, TOP_ORDER: TOP_ORDER, tierOf: tierOf, UPPER_JOBS: UPPER_JOBS, TOP_JOBS: TOP_JOBS, LINES: LINES,
    SKILLS: SKILLS, SKILL: SKILL, ENEMIES: ENEMIES, STATUS: STATUS, BOSSES: BOSSES,
    baseStats: baseStats, combatStats: combatStats, inLine: inLine, weaponWait: weaponWait, PLACES: PLACES, floorLabel: floorLabel, floorName: floorName,
    DUNGEONS: DUNGEONS, DUNGEON_ORDER: DUNGEON_ORDER, REGIONS: REGIONS, REGION_ORDER: REGION_ORDER, regionOf: regionOf, dungeonsIn: dungeonsIn, TIER_NAMES: TIER_NAMES, TIER_LABEL: TIER_LABEL, dungeonOf: dungeonOf, lookOf: lookOf, isBossFloor: isBossFloor, bossInfo: bossInfo, depthOf: depthOf, canSet: canSet, condText: condText
  };
})();
