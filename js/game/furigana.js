// ふりがな（段階7-3）。
// 小4までに習わない漢字に、自動でふりがなをつける。
// - 読みは下の辞書 WORDS に、言葉ごとに書く（左が画面の言葉、右が読み）。長い言葉から先に当てはめる。
// - 辞書で決まらない読みは、文の中に直接 {漢字|よみ} と書いてもよい。
// - ふつうの画面（HTML の文字）は、画面に文字が出たときに自動でつける（data-noruby のついた所の中はつけない）。
// - キャンバスに描く文字（ダンジョンの中、町・地図の名前の札）は Furi.draw で描く。
// - つけ忘れは  node tools/check-furigana.js  で確かめる。
var Furi = (function () {
  "use strict";

  // ふりがなは言葉ごとにつける（2026-10-18 保護者の希望。1文字だけに出ると読みにくいため）。
  // ・漢字だけの言葉（例「経験値」）：言葉全体の上に読みをつける。
  // ・漢字＋ひらがなの言葉（例「移す」）：右の読みは漢字の部分の読み（ひらがなはそのまま）。読みが変わる言葉を見分けるため。
  // ・習った言葉とくっついているとき（例「装備強化」）は、習っていない言葉にだけつける。
  // 新しい言葉を足したら、node tools/check-furigana.js で確かめる。
  var WORDS = {
    // 冒険・ダンジョン
    "冒険": "ぼうけん", "終了": "しゅうりょう", "拠点": "きょてん", "階層": "かいそう", "宝箱": "たからばこ", "鍵": "かぎ", "扉": "とびら", "罠": "わな",
    "敵": "てき", "猛毒": "もうどく", "爆弾": "ばくだん", "煙": "けむり", "毒": "どく", "毒消": "どくけ", "毒矢": "どくや", "沼": "ぬま", "穴": "あな", "奥": "おく", "霧": "きり", "壁": "かべ",
    "炎": "ほのお", "蜂": "はち", "株": "かぶ", "樹海": "じゅかい", "瘴気": "しょうき", "骸骨": "がいこつ", "魔女": "まじょ", "泡立": "あわだ", "泡": "あわ", "紫": "むらさき", "木像": "もくぞう", "石像": "せきぞう", "銅像": "どうぞう", "像": "ぞう", "半減": "はんげん", "魔導士": "まどうし", "霊": "れい", "浮き": "う", "枯れ": "か", "秘境": "ひきょう", "遺跡": "いせき", "巨人": "きょじん", "崩れ": "くず", "回廊": "かいろう", "苔": "こけ", "胸": "むね", "若葉": "わかば",
    "鉱山": "こうざん", "坑道": "こうどう", "玉座": "ぎょくざ", "枝分": "えだわ", "洞": "ほら", "端": "はし", "盗賊": "とうぞく", "鎚": "つち", "精": "せい",   // 地方2（2026-10-27）
    "県庁所在地": "けんちょうしょざいち",   // 日本地図の棚（2026-11-09）
    "連除法": "れんじょほう", "樹形図": "じゅけいず", "素因数分解": "そいんすうぶんかい", "枝": "えだ", "裏": "うら", "太郎": "たろう",   // メモ・道具（2026-11-29）
    "突如": "とつじょ", "恐怖": "きょうふ", "絶望": "ぜつぼう", "支配": "しはい", "怯え": "おび", "終焉": "しゅうえん", "囲まれ": "かこ", "導かれ": "みちび", "若者": "わかもの", "彼ら": "かれ", "払う": "はら", "絆": "きずな", "救う": "すく", "幕": "まく",   // タイトルの物語（2026-11-04）
    "豊か": "ゆた", "故郷": "こきょう", "険し": "けわ", "掛か": "か", "薄れ": "うす", "薄暗": "うすぐら", "凍て": "い", "越え": "こ", "採掘": "さいくつ", "悩ま": "なや", "子供": "こども", "頃": "ころ", "無邪気": "むじゃき", "駆け": "か", "懐か": "なつ", "不穏": "ふおん", "凶暴": "きょうぼう", "現し": "あらわ", "澱ん": "よど", "込め": "こ", "徘徊": "はいかい", "不吉": "ふきつ", "噂": "うわさ", "囁か": "ささや", "踏み": "ふ", "込み": "こ", "拒む": "こば", "鬱蒼": "うっそう", "茂る": "しげ", "誰": "だれ", "潜ん": "ひそ", "貴重": "きちょう", "現在": "げんざい", "築い": "きず", "誇り": "ほこ", "暮ら": "く",   // ダンジョン・町の説明（2026-11-04）
    "魔物": "まもの", "魔王": "まおう", "幻獣": "げんじゅう", "祠": "ほこら", "探検": "たんけん", "途中": "とちゅう", "移動": "いどう", "一時停止": "いちじていし", "停止": "ていし",
    "花粉": "かふん", "知恵": "ちえ", "加護": "かご", "報酬": "ほうしゅう", "正解": "せいかい", "正解数": "せいかいすう", "正答率": "せいとうりつ",
    "神殿": "しんでん", "掲示板": "けいじばん", "鍛冶": "かじ", "鍛冶屋": "かじや", "図鑑": "ずかん", "称号": "しょうごう", "棚": "たな", "知識": "ちしき", "塾": "じゅく", "復習": "ふくしゅう", "翌日": "よくじつ",
    "解放": "かいほう", "分解": "ぶんかい",
    "突風": "とっぷう", "烈風": "れっぷう", "峰": "みね", "頂上": "ちょうじょう", "覇者": "はしゃ", "怪鳥": "かいちょう", "恐れ": "おそ", "近寄ら": "ちかよ",   // 烈風の峰（2026-11-08）
    "咲い": "さ", "咲く": "さ",   // ラフレシア（2026-11-08）
    "竜巻": "たつまき", "舞い": "ま", "急降下": "きゅうこうか", "巻き": "ま",   // 大怪鳥（2026-11-09）
    "阻む": "はば", "過酷": "かこく", "山岳": "さんがく", "吹雪": "ふぶき", "巨大": "きょだい", "獣": "けもの", "凍っ": "こお", "跡": "あと", "吹き": "ふ", "頂": "いただき", "分厚い": "ぶあつ", "氷牙獣": "ひょうがじゅう", "降っ": "ふ",   // 白銀の霊峰（2026-11-09）
    "威光": "いこう", "天性": "てんせい", "闘気": "とうき", "発勁": "はっけい", "武": "ぶ", "慈愛": "じあい", "恵み": "めぐ", "聖光剣": "せいこうけん", "一閃": "いっせん", "聖槍陣": "せいそうじん", "呼び": "よ", "呼べ": "よ",
    "魔導": "まどう", "循環": "じゅんかん", "鱗": "うろこ", "竜牙": "りゅうが", "竜": "りゅう", "咆哮": "ほうこう", "剛腕": "ごうわん", "闘魂": "とうこん", "地裂撃": "ちれつげき", "審判": "しんぱん", "鎧": "よろい", "聖域": "せいいき",   // 最上級職のスキル（2026-11-16）
    "湖畔": "こはん", "交易": "こうえき", "鍾乳洞": "しょうにゅうどう", "石筍": "せきじゅん", "光苔": "ひかりごけ", "鍾乳石": "しょうにゅうせき", "突いて": "つ",   // ヴォルカマリン・水晶の鍾乳洞（2026-11-14）
    "海藻": "かいそう", "礼拝堂": "れいはいどう", "迷路": "めいろ", "祭壇": "さいだん",   // しずみの湖底神殿（2026-11-18）
    "床": "ゆか", "墨": "すみ",   // 大ダコ（2026-11-18）
    "水竜": "すいりゅう",   // 水竜（2026-11-19）
    "紅蓮": "ぐれん", "溶岩": "ようがん", "灰": "はい", "燃え": "も", "大丈夫": "だいじょうぶ", "火山弾": "かざんだん", "噴火": "ふんか",   // 紅蓮の火山（2026-11-20）
    "地獄": "じごく", "番犬": "ばんけん", "毛皮": "けがわ",   // 幻獣ケルベロス（2026-11-22）
    "暴風": "ぼうふう", "雷": "かみなり", "嵐": "あらし", "羽衣": "はごろも",   // 幻獣ガルーダ（2026-11-30）
    // 熟語は言葉まるごとで読む（1文字ずつだと「霊峰→れい・みね」「鉄壁→てつ・かべ」になる。2026-11-12）
    "霊峰": "れいほう", "鉄壁": "てっぺき", "火炎": "かえん", "最奥": "さいおう", "毒霧": "どくぎり", "洞窟": "どうくつ", "洞く": "どう", "四捨五入": "ししゃごにゅう", "白髪": "しらが",
    "割れ": "わ", "割っ": "わ", "割る": "わ",
    "崖": "がけ", "吊り": "つ", "針葉樹": "しんようじゅ", "渓流": "けいりゅう", "銀翼": "ぎんよく", "鎖": "くさり",
    // 装備・素材・道具
    "装備": "そうび", "軽装備": "けいそうび", "重装備": "じゅうそうび", "武器": "ぶき", "防具": "ぼうぐ", "属性": "ぞくせい",
    "剣": "けん", "剣士": "けんし", "大剣": "たいけん", "斧": "おの", "杖": "つえ", "拳": "けん", "槍兵": "そうへい", "銅": "どう", "鋼": "はがね", "水晶": "すいしょう", "革": "かわ", "布": "ぬの", "絹": "きぬ",
    "鉱石": "こうせき", "魔石": "ませき", "素材": "そざい", "回復": "かいふく", "回復薬": "かいふくやく", "復活": "ふっかつ", "復活薬": "ふっかつやく",
    "復元": "ふくげん", "個": "こ", "使用済": "しようずみ", "済": "すみ",
    // 仲間・強さ
    "職業": "しょくぎょう", "転職": "てんしょく", "上級職": "じょうきゅうしょく", "基本職": "きほんしょく", "戦士": "せんし", "魔術師": "まじゅつし",
    "狩人": "かりゅうど", "武術家": "ぶじゅつか", "僧侶": "そうりょ", "熟練度": "じゅくれんど", "威力": "いりょく", "経験値": "けいけんち", "能力": "のうりょく",
    "筋力": "きんりょく", "魔力": "まりょく", "魔法": "まほう", "物攻": "ぶっこう", "物防": "ぶつぼう", "魔攻": "まこう", "魔防": "まぼう",
    "攻撃": "こうげき", "一撃": "いちげき", "連撃": "れんげき", "防御": "ぼうぎょ", "突進": "とっしん", "大突進": "だいとっしん", "大技": "おおわざ",
    "呼吸": "こきゅう", "応急手当": "おうきゅうてあて", "系統": "けいとう", "条件": "じょうけん", "無効": "むこう", "効果音": "こうかおん",
    "斬": "ざん", "刺": "し", "姿": "すがた", "髪": "かみ", "得意": "とくい", "平均": "へいきん",
    // 上級職・最上級職（2026-10-19）
    // 組み合わせの上級職のスキル（2026-10-20）
    "不屈": "ふくつ", "忍術": "にんじゅつ", "魔剣": "まけん", "風塵剣": "ふうじんけん", "吸収": "きゅうしゅう", "炎舞": "えんぶ", "手裏剣": "しゅりけん", "枚": "まい",
    "影分身": "かげぶんしん", "影": "かげ", "術": "じゅつ", "疾走": "しっそう", "身躱": "みかわ", "確率": "かくりつ", "火遁": "かとん", "乱撃": "らんげき",
    "背水": "はいすい", "捨": "す", "旋風撃": "せんぷうげき", "闘志": "とうし", "破衝撃": "はしょうげき", "斬撃": "ざんげき", "迅雷斬": "じんらいざん",
    "守護": "しゅご", "刃": "やいば", "隕石": "いんせき",
    "職": "しょく", "騎士": "きし", "聖騎士": "せいきし", "竜騎士": "りゅうきし", "黒魔道士": "くろまどうし", "白魔道士": "しろまどうし",
    "大魔導師": "だいまどうし", "魔剣聖": "まけんせい", "修行僧": "しゅぎょうそう", "忍者": "にんじゃ", "剣闘士": "けんとうし", "剣闘王": "けんとうおう", "無双乱舞": "むそうらんぶ", "魔炎連舞": "まえんれんぶ",
    "瞑想": "めいそう", "貫通矢": "かんつうや", "貫通": "かんつう", "誓い": "ちか", "突く": "つ", "盾": "たて", "疾風脚": "しっぷうきゃく", "疾風": "しっぷう",
    "狙撃": "そげき", "爆裂矢": "ばくれつや", "爆裂": "ばくれつ", "爆発": "ばくはつ", "与え": "あた", "渦": "うず", "吸い": "す", "泉": "いずみ", "全快": "ぜんかい", "金剛": "こんごう",
    "挑め": "いど", "挑ん": "いど", "挑も": "いど",
    "心得": "こころえ", "枠": "わく", "宝玉": "ほうぎょく", "眠ら": "ねむ", "扇": "おうぎ", "降ら": "ふ",
    "賢者": "けんじゃ", "聖剣士": "せいけんし", "武神": "ぶしん", "召喚士": "しょうかんし", "槍": "やり", "闇": "やみ", "状態異常": "じょうたいいじょう",
    "大旋風": "だいせんぷう", "一段": "いちだん", "段": "だん",
    "支え": "ささ", "聖な": "せい", "減ら": "へ", "減る": "へ", "減り": "へ", "現れ": "あらわ", "呼ん": "よ", "呼ぶ": "よ",
    // 設定
    "保護者": "ほごしゃ", "設定": "せってい", "制限": "せいげん", "端末": "たんまつ", "暗証番号": "あんしょうばんごう", "準備": "じゅんび", "売却": "ばいきゃく", "切替": "きりかえ",
    // 漢字＋ひらがな（読みは漢字の部分）
    "移す": "うつ", "移せ": "うつ", "移し": "うつ", "移そ": "うつ", "移る": "うつ", "移り": "うつ",
    "撃つ": "う", "撃て": "う", "撃ち": "う", "撃と": "う", "撃っ": "う",
    "斬る": "き", "斬り": "き", "斬れ": "き", "効き": "き", "効か": "き", "効く": "き", "効け": "き",
    "解く": "と", "解き": "と", "解け": "と", "解こ": "と", "解い": "と",
    "拳で": "こぶし", "割り": "わ", "割": "わり", "突き": "つ", "突かれ": "つ", "構え": "かま", "眠り": "ねむ", "眠っ": "ねむ", "眠る": "ねむ",
    "祈り": "いの", "伸び": "の", "押し": "お", "押す": "お", "倒れ": "たお", "忘れ": "わす", "隠れ": "かく", "閉じ": "と",
    "逃げ": "に", "飾ら": "かざ", "飾る": "かざ", "迷い": "まよ", "挑む": "いど", "挑み": "いど", "控え": "ひか", "増え": "ふ", "増や": "ふ",
    "闘技場": "とうぎじょう", "降参": "こうさん", "挑戦": "ちょうせん", "挑戦権": "ちょうせんけん", "正解率": "せいかいりつ", "空欄": "くうらん", "解説": "かいせつ"
  };

  // 長い言葉から先に当てはめるための並び
  var keys = [];
  function build() {
    keys = [];
    for (var k in WORDS) if (WORDS.hasOwnProperty(k)) keys.push(k);
    keys.sort(function (a, b) { return b.length - a.length; });
  }
  build();

  // "{漢字|よみ}" の書きこみを、部品に分ける
  function parseMarkup(str, out) {
    var re = /\{([^|{}]+)\|([^|{}]+)\}/g, m, last = 0;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push({ t: str.slice(last, m.index) });
      out.push({ t: m[1], r: m[2] });
      last = re.lastIndex;
    }
    if (last < str.length) out.push({ t: str.slice(last) });
    return out;
  }

  function isKanji(c) { return /[\u4e00-\u9fff々]/.test(c); }
  // 言葉の漢字の部分の長さ（「移す」なら1）
  function kanjiLen(k) { var n = 0; while (n < k.length && isKanji(k.charAt(n))) n++; return n; }

  // 文を部品（{t:文字} か {t:漢字, r:よみ}）に分ける。{漢字|よみ} の書きこみはそのまま使う
  function parse(str) {
    str = String(str);
    var first = parseMarkup(str, []), out = [];
    for (var i = 0; i < first.length; i++) {
      var seg = first[i];
      if (seg.r != null) { out.push(seg); continue; }
      var s = seg.t, plain = "", p = 0;
      while (p < s.length) {
        var hit = null;
        if (isKanji(s.charAt(p))) {
          for (var j = 0; j < keys.length; j++) {
            if (s.substr(p, keys[j].length) === keys[j]) { hit = keys[j]; break; }
          }
        }
        if (hit) {
          var n = kanjiLen(hit);
          if (plain) { out.push({ t: plain }); plain = ""; }
          out.push({ t: hit.substr(0, n), r: WORDS[hit] });
          p += n;   // ひらがなの部分は、ふつうの文字として続ける
        } else { plain += s.charAt(p); p++; }
      }
      if (plain) out.push({ t: plain });
    }
    return out;
  }

  function has(segs) { for (var i = 0; i < segs.length; i++) if (segs[i].r != null) return true; return false; }
  // ふりがなをはずした文字
  function plain(str) { return String(str).replace(/\{([^|{}]+)\|([^|{}]+)\}/g, "$1"); }
  // 確かめ用：ふりがなを {漢字|よみ} の形で見せる
  function markup(str) {
    return parse(str).map(function (s) { return s.r != null ? "{" + s.t + "|" + s.r + "}" : s.t; }).join("");
  }

  // ---------- ふつうの画面（HTML） ----------
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, SELECT: 1, RUBY: 1, RT: 1, RP: 1, INPUT: 1, CANVAS: 1, TITLE: 1 };
  function skipped(node) {
    for (var e = node; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP_TAGS[e.tagName]) return true;
      if (e.hasAttribute("data-noruby")) return true;
      if (e.classList && e.classList.contains("fr")) return true;   // もうふりがなをつけた所
      if (e.isContentEditable) return true;
    }
    return false;
  }
  function fixText(tn) {
    var v = tn.nodeValue;
    if (!v || !/[一-鿿{]/.test(v)) return;
    var p = tn.parentNode;
    if (!p || skipped(p)) return;
    var segs = parse(v);
    if (!has(segs)) {
      var pl = plain(v);
      if (pl !== v) tn.nodeValue = pl;
      return;
    }
    var frag = document.createDocumentFragment();
    segs.forEach(function (s) {
      if (s.r == null) { frag.appendChild(document.createTextNode(s.t)); return; }
      // ふりがなは漢字の上に重ねて置く（ruby だと、読みが長いときに漢字の間が広がってしまうため。2026-10-19）
      var rb = document.createElement("span"); rb.className = "fr";
      rb.appendChild(document.createTextNode(s.t));
      var rt = document.createElement("span"); rt.className = "fr-t";
      rt.appendChild(document.createTextNode(s.r));
      // 読みが漢字よりかなり長いときは、横を少しちぢめる（読みは漢字の半分の大きさ）
      var room = s.t.length + 0.8, need = s.r.length * 0.5;
      if (need > room) rt.style.transform = "translateX(-50%) scaleX(" + (room / need).toFixed(2) + ")";
      rb.appendChild(rt);
      frag.appendChild(rb);
    });
    p.replaceChild(frag, tn);
  }
  function apply(node) {
    if (!node) return;
    if (node.nodeType === 3) { fixText(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    var list = [], w = document.createTreeWalker(node, 4, null, false), t;
    while ((t = w.nextNode())) list.push(t);
    for (var i = 0; i < list.length; i++) fixText(list[i]);
  }
  var observer = null;
  function start() {
    apply(document.body);
    if (!window.MutationObserver) return;
    observer = new MutationObserver(function (muts) {
      observer.disconnect();   // 自分で入れかえた分には反応しない
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === "characterData") apply(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) apply(m.addedNodes[j]);
      }
      watch();
    });
    watch();
  }
  function watch() { observer.observe(document.body, { childList: true, subtree: true, characterData: true }); }

  // ---------- キャンバス ----------
  // 文の幅（ふりがなは入れない）。ctx.font はあらかじめ決めておく
  function width(ctx, str) { return ctx.measureText(plain(str)).width; }
  // ふりがなの分の高さ（文字の大きさ size に対して）
  function rubyHeight(size) { return Math.max(3, Math.round(size * 0.5)); }
  // ふりがなつきで描く。ctx.font・textAlign・fillStyle はあらかじめ決めておき、size（文字の大きさ）を渡す。
  // textBaseline は "top" か "middle" を想定。ふりがなは文字のすぐ上に、半分の大きさで描く。
  function draw(ctx, str, x, y, size) {
    var segs = parse(str);
    if (!has(segs)) { ctx.fillText(plain(str), x, y); return; }
    var align = ctx.textAlign, base = ctx.textBaseline, font = ctx.font;
    var total = 0, i, ws = [];
    for (i = 0; i < segs.length; i++) { ws.push(ctx.measureText(segs[i].t).width); total += ws[i]; }
    var cx = align === "center" ? x - total / 2 : align === "right" || align === "end" ? x - total : x;
    var top = base === "middle" ? y - size / 2 : base === "bottom" || base === "alphabetic" ? y - size : y;
    var rs = rubyHeight(size);
    ctx.textAlign = "left";
    for (i = 0; i < segs.length; i++) {
      ctx.font = font;
      ctx.fillText(segs[i].t, cx, y);
      if (segs[i].r != null) {
        ctx.font = font.replace(/[0-9.]+px/, rs + "px");
        var rw = ctx.measureText(segs[i].r).width, sx = 1;
        var rx = cx + ws[i] / 2;
        // ふりがなが漢字より長いときは、横を少しちぢめる
        if (rw > ws[i] + rs) sx = (ws[i] + rs) / rw;
        ctx.save();
        ctx.textBaseline = "bottom";
        ctx.translate(rx, top + 0.5);
        ctx.scale(sx, 1);
        ctx.textAlign = "center";
        ctx.fillText(segs[i].r, 0, 0);
        ctx.restore();
      }
      cx += ws[i];
    }
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base;
  }

  var api = { WORDS: WORDS, parse: parse, plain: plain, markup: markup, has: function (str) { return has(parse(str)); },
    apply: apply, start: start, width: width, draw: draw, rubyHeight: rubyHeight };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
  return api;
})();
