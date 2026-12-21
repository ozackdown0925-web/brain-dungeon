// 書庫の「基礎トレ」（算数。2026-12-21 保護者と決定）：算数の考え方（何を求めるか・どの数を使うか・どの図・式の形）を、
// 数を毎回変えて、1つの型を最初から最後までステップで選んで答える。計算そのものと丁寧に書く練習は紙でやる（ここではかんたんな数にする）。
// ・解き方・言葉は塾の「予習シリーズ算数 学習の留意点」の解説と【確認する項目】に合わせる（Claude の言い方やネットの解き方にしない）。
//   出すのは SA の到達目標「予習シリーズの基本問題まで」の型だけ。問題の文と数はここで作る（塾の問題そのものは置かない）。
// ・書庫の算数（知識の棚の算数）のかわりに出す。1日 DAILY 問（1問＝1つの型を最後まで）。記録は「書庫の記録」に qid "kiso-<型>"。
// ・出す順（2026-12-21 保護者「まずは一通り通しでやるのが優先」「もっと動的に」）：
//   ①前にまちがえた型（次の日以降に、数を変えてもう1回。1日 RETRY_MAX まで）
//   ②まだ解いていない型（苦手度の高い分野から。テストの結果は weights で受けとる）。まだの型があるあいだも、③を1日 WEAK_SLOTS 問まで入れる
//   ③解いたことのある型を「苦手度」の点の高い順（まちがい・時間・わからない・しばらく出ていない・テストで×）。
//     日をまたいで STREAK 回続けて正解したら「卒業」。卒業した型は GRAD_CHECK 日あとに1回たしかめる。
//   同じ分野が1日に FIELD_CAP 問をこえないようにする（ほかに出せる型があるとき）。
// ・テストの結果（どの型・分野をテストで落としたか）は、成績管理側で作って「問題」シートの id "kiso-weights" に入れる
//   （子どもの成績なので、このリポジトリには置かない）。{ kisoWeights: { types: { 型: 点 }, fields: { 分野: 点 }, note } }
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Kiso = (function () {
  var DAILY = 5;             // 2026-12-21 保護者「1問に時間がかかり10問は厳しい」で10から5に
  var RETRY_MAX = 3;
  var WEAK_SLOTS = 2;
  var STREAK = 3;            // 日をまたいで何回続けて正解したら卒業か
  var GAPS = [1, 2, 4];      // 正解が続いた回数ごとの、次に出すまでの日数（卒業まで）
  var GRAD_CHECK = 14;
  var FIELD_CAP = 4;
  var SLOW_MS = 40000;       // 1ステップの平均がこれより長いと「時間がかかった」
  var PREFIX = "kiso-";

  // ---------- 数のたね（同じ日・同じ回数なら同じ数） ----------
  function hash(str) {
    var h = 2166136261; str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    function next() { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    return {
      next: next,
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) { var a2 = arr.slice(); for (var i = a2.length - 1; i > 0; i--) { var j = Math.floor(next() * (i + 1)); var t = a2[i]; a2[i] = a2[j]; a2[j] = t; } return a2; }
    };
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function divisors(n) { var out = []; for (var i = 1; i <= n; i++) if (n % i === 0) out.push(i); return out; }
  function amari(a, b) { var q = Math.floor(a / b), r = a % b; return q + (r ? " あまり " + r : ""); }
  var WD = ["日", "月", "火", "水", "木", "金", "土"];
  var MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function hm(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 12 ? "午前" : "午後") + (h > 12 ? h - 12 : h) + "時" + (m ? m + "分" : ""); }
  // ステップ：p（問い）、a（正しい答え）、w（まちがいの選択肢）、h（まちがえたときに見せる塾の手順）
  function S(p, a, w, h, f) { return { p: p, a: String(a), w: w.map(String), h: h || "", f: f || null }; }
  // 線分図（塾の解説と同じ形）：rows = [{ n: 名前, len: 長さ, d: 差の部分の長さ, dl: 差のラベル, add: そろえて足した長さ, cut: そろえて消した長さ, al: そのラベル }], total: 右の和のラベル
  function SB(rows, total) { return { kind: "senbun", rows: rows, total: total }; }

  // ---------- 型 ----------
  // id・回（どの回の型か）・name・field（分野：文章題・規則性・数の性質・割合・計算）・gen(r) → { text, steps, ans }
  var TYPES = [];
  function T(id, kai, name, field, gen) { TYPES.push({ id: id, kai: kai, name: name, field: field, gen: gen }); }

  // 上2 □を求める計算（逆算）：計算の順序を考え、最後の計算から逆にもどる
  T("gyakusan", "上2", "□を求める計算（逆算）", "計算", function (r) {
    var x = r.int(3, 12), b = r.int(3, 9), c = r.int(4, 30), a = x * b + c;
    if (r.next() < 0.5) {
      return { fig: { kind: "tree", leaves: [String(a), "□", String(b)], first: 1, op1: "×", op2: "－", n1: "○", eq: String(c) }, figAt: 1, text: a + "－□×" + b + "＝" + c + "　□にあてはまる数を求めなさい。", ans: x, steps: [
        S("左の式で、最後にする計算は？", "ひき算", ["かけ算", "わり算"], "計算の順序を考えてトーナメントを書く。かけ算（□×" + b + "）が先なので、最後はひき算（" + a + "から □×" + b + " をひく）。"),
        S("「□×" + b + "」の答えを○とすると、" + a + "－○＝" + c + "。○は？", a + "－" + c + "＝" + (a - c), [a + "＋" + c + "＝" + (a + c), c + "－" + a], "○＝" + a + "－" + c + "。ひかれる数－答え＝ひく数。"),
        S("□は？", (a - c) + "÷" + b + "＝" + x, [(a - c) + "×" + b + "＝" + ((a - c) * b), (a - c) + "－" + b + "＝" + (a - c - b)], "□×" + b + "＝" + (a - c) + " なので □＝" + (a - c) + "÷" + b + "。")
      ] };
    }
    var p = r.int(2, 9), y = r.int(2, 6), d = (x + p) * y;
    return { fig: { kind: "tree", leaves: ["□", String(p), String(y)], first: 0, op1: "＋", op2: "×", n1: "○", eq: String(d) }, figAt: 1, text: "(□＋" + p + ")×" + y + "＝" + d + "　□にあてはまる数を求めなさい。", ans: x, steps: [
      S("左の式で、最後にする計算は？", "かけ算", ["たし算", "わり算"], "( ) の中（□＋" + p + "）が先。最後はかけ算（( )×" + y + "）。"),
      S("( ) の中の答えを○とすると、○×" + y + "＝" + d + "。○は？", d + "÷" + y + "＝" + (x + p), [d + "×" + y + "＝" + (d * y), d + "－" + y + "＝" + (d - y)], "○×" + y + "＝" + d + " なので ○＝" + d + "÷" + y + "。"),
      S("□は？", (x + p) + "－" + p + "＝" + x, [(x + p) + "＋" + p + "＝" + (x + 2 * p), (x + p) + "÷" + p], "□＋" + p + "＝" + (x + p) + " なので □＝" + (x + p) + "－" + p + "。")
    ] };
  });

  // 上4 和差算（2量）：線分図で「求めるものに長さをそろえる」
  T("wasa2", "上4", "和差算（2つの数）", "文章題", function (r) {
    var c = r.pick([["メダカ", "オス", "メス", "匹", "多い"], ["リボン", "長い方", "短い方", "cm", "長い"], ["カード", "兄", "弟", "まい", "多い"]]);
    var s = r.int(5, 20), d = r.int(2, 9), big = s + d, sum = big + s, wantBig = r.next() < 0.5, want = wantBig ? c[1] : c[2];
    var text = c[0] === "リボン" ? "長さ " + sum + "cm のリボンを2つに分けたところ、長い方が短い方より " + d + "cm 長くなりました。" + want + "は何cmですか。"
      : c[0] + "が合わせて " + sum + c[3] + " あります。" + c[1] + "は" + c[2] + "より " + d + c[3] + " " + c[4] + "です。" + want + "は何" + c[3] + "ですか。";
    var two = wantBig ? sum + d : sum - d;
    var fig0 = SB([{ n: c[1], len: big, d: d, dl: d + c[3] }, { n: c[2], len: s }], "合わせて " + sum + c[3]);
    var fig1 = wantBig ? SB([{ n: c[1], len: big }, { n: c[2], len: s, add: d, al: "＋" + d }], sum + "＋" + d)
      : SB([{ n: c[1], len: s, cut: d, al: "－" + d }, { n: c[2], len: s }], sum + "－" + d);
    return { text: text, ans: wantBig ? big : s, steps: [
      S("線分図をかく。長い線になるのは？", c[1], [c[2]], "①大小関係を確認して線をかく。" + c[1] + "の方が " + d + c[3] + " " + c[4] + "。"),
      S("線分図はこうなる。求めるのは「" + want + "」。どちらの線に長さをそろえる？", want, [wantBig ? c[2] : c[1]], "③求めるものに長さを合わせる。", fig0),
      S("「" + want + "」にそろえると、2本の線の長さの和はいくつ？", (wantBig ? sum + "＋" + d : sum + "－" + d) + "＝" + two, [(wantBig ? sum + "－" + d : sum + "＋" + d) + "＝" + (wantBig ? sum - d : sum + d), sum + "－" + d + "×2＝" + (sum - 2 * d)],
        wantBig ? "短い方を長い方にそろえると、差の分だけふえる（和＋差）。" : "長い方を短い方にそろえると、差の分だけへる（和－差）。", fig1),
      S("線分図で、" + two + " は「" + want + "」の線が何本分？", "2本分", ["1本分", "3本分"], "④線の本数でわる。" + want + "の線が2本になったので2本分。", fig1),
      S("答えの式は？", two + "÷2＝" + (two / 2), [sum + "÷2＝" + (sum / 2), two + "×2＝" + (two * 2)], "そろえた和 ÷ 線の本数。")
    ] };
  });

  // 上4 平均と合計：合計＝平均×個数、そのあと和差算
  T("heikin2", "上4", "平均と合計（2人の平均と差）", "文章題", function (r) {
    var s = r.int(8, 40), d = r.int(2, 10) * 2, big = s + d, avg = (s + big) / 2;
    if (avg !== Math.floor(avg)) { big += 1; d += 1; avg = (s + big) / 2; }
    var c = r.pick([["兄", "弟", "才", "年上"], ["姉", "妹", "円", "多く持っている"]]), u = c[2];
    var sum = avg * 2;
    var hf0 = SB([{ n: c[0], len: big, d: d, dl: d + u }, { n: c[1], len: s }], "合わせて " + sum + u);
    var hf1 = SB([{ n: c[0], len: big }, { n: c[1], len: s, add: d, al: "＋" + d }], sum + "＋" + d);
    return { text: c[0] + "は" + c[1] + "より " + d + u + " " + c[3] + "で、2人の平均は " + avg + u + " です。" + c[0] + "は何" + u + "ですか。", ans: big, steps: [
      S("まず、2人の合計は？", avg + "×2＝" + sum, [avg + "＋" + d + "＝" + (avg + d), avg + "÷2＝" + (avg / 2)], "合計＝平均×個数。平均 " + avg + u + " が2人分。"),
      S("合計と差がわかったので、線分図で和差算。求めるのは" + c[0] + "。どちらの線にそろえる？", c[0], [c[1]], "求めるものに長さをそろえる。", hf0),
      S(c[0] + "にそろえると、2本の線の長さの和は？", sum + "＋" + d + "＝" + (sum + d), [sum + "－" + d + "＝" + (sum - d), sum + "×" + d], c[1] + "の線を" + c[0] + "にそろえると、差の分ふえる。", hf1),
      S("答えの式は？", (sum + d) + "÷2＝" + big, [(sum + d) + "÷3", sum + "÷2＝" + avg], c[0] + "の線が2本分なので÷2。", hf1)
    ] };
  });

  // 上4 和差算（3量）：基準にそろえる（三郎を－2にしない）
  T("wasa3", "上4", "和差算（3つの数）", "文章題", function (r) {
    var b = r.int(5, 20), d1 = r.int(2, 8), d2 = r.int(2, 6), a = b + d1, c = a + d2, sum = a + b + c;
    var minus = sum - d1 - (d1 + d2);
    var wf0 = SB([{ n: "一", len: a, d: d1, dl: d1 + "まい" }, { n: "二", len: b }, { n: "三", len: c, d: d1 + d2, dl: "？" }], "合わせて " + sum + "まい");
    var wf1 = SB([{ n: "一", len: b, cut: d1, al: "－" + d1 }, { n: "二", len: b }, { n: "三", len: b, cut: d1 + d2, al: "－" + (d1 + d2) }], sum + "－" + d1 + "－" + (d1 + d2));
    return { text: "一郎、二郎、三郎の3人がカードを合わせて " + sum + " まい持っています。一郎は二郎より " + d1 + " まい多く、三郎は一郎より " + d2 + " まい多いです。二郎は何まい持っていますか。", ans: b, steps: [
      S("線分図（一・二・三）で、三郎は二郎より何まい多い？", d1 + "＋" + d2 + "＝" + (d1 + d2), [d2 + "まい", d2 + "－" + d1 + "＝" + Math.abs(d2 - d1)], "三は一より" + d2 + "多く、一は二より" + d1 + "多い。だから三は二より " + d1 + "＋" + d2 + "。", wf0),
      S("求めるのは二郎。3本の線を二郎の長さにそろえると、和は？", sum + "－" + d1 + "－" + (d1 + d2) + "＝" + minus, [sum + "－" + d1 + "－" + d2 + "＝" + (sum - d1 - d2), sum + "＋" + d1 + "＋" + (d1 + d2) + "＝" + (sum + 2 * d1 + d2)], "二郎にそろえる。三郎は二郎より" + (d1 + d2) + "多いので、－" + d2 + " にしない。", wf1),
      S("線分図で、" + minus + " は二郎の線が何本分？", "3本分", ["2本分", "4本分"], "3本の線を全部二郎の長さにそろえたので、二郎の線が3本分。", wf1),
      S("答えの式は？", minus + "÷3＝" + b, [minus + "÷2", sum + "÷3"], "そろえた和 ÷ 線の本数。")
    ] };
  });

  // 上7 分数（割合分数）：もとにする量を単位にそろえてから ÷分母×分子
  T("bunsu", "上7", "分数で表された量（〜の何分のいくつ）", "割合", function (r) {
    var c = r.pick([["L", "mL", 1000, 100], ["kg", "g", 1000, 100], ["m", "cm", 100, 10], ["時間", "分", 60, 60]]);
    var dn = c[2] === 60 ? r.pick([3, 4, 5, 6]) : r.pick([3, 4, 5, 7, 8]), nm = r.int(1, dn - 1);
    var base = dn * c[3] * r.int(1, c[2] === 60 ? 2 : 3);
    if (c[2] === 60) base = 60 * r.int(1, 2);
    var bigv = base / c[2], bigText = String(Math.round(bigv * 1000) / 1000), rest = r.next() < 0.4, k = rest ? dn - nm : nm, ans = base / dn * k;
    var text = rest ? bigText + c[0] + " のうち " + nm + "/" + dn + " を使いました。残りは何" + c[1] + "ですか。" : bigText + c[0] + " の " + nm + "/" + dn + " は何" + c[1] + "ですか。";
    var steps = [S(bigText + c[0] + " は何" + c[1] + "？", base + c[1], [(base / 10) + c[1], (base * 10) + c[1]], "求める単位にそろえてから計算する（1" + c[0] + "＝" + c[2] + c[1] + "）。")];
    if (rest) steps.push(S("残りは全体の何分のいくつ？", (dn - nm) + "/" + dn, [nm + "/" + dn, "1/" + dn], "全体を1とすると、残りは 1－" + nm + "/" + dn + "＝" + (dn - nm) + "/" + dn + "。"));
    steps.push(S("答えの式は？", base + "÷" + dn + "×" + k + "＝" + ans, [base + "×" + dn + "÷" + k, base + "÷" + k + "×" + dn], "□の" + k + "/" + dn + " は、□÷" + dn + "×" + k + "（" + dn + "つに分けた" + k + "つ分）。"));
    return { fig: { kind: "tape", dn: dn, k: k, total: bigText + c[0] + "（" + base + c[1] + "）", kl: rest ? "残り " + k + "/" + dn : k + "/" + dn }, figAt: steps.length - 1, text: text, ans: ans, steps: steps };
  });

  // 上12 植木算：植木算の認識 → どのパターンか見分ける → 間の数と木の数に気をつける
  var PAT = ["両はしに植える（木＝間＋1）", "両はしに植えない（木＝間－1）", "まるく植える（木＝間）"];
  function ueki(r, pat) {
    var x = r.pick([4, 5, 6, 8, 10, 12, 15, 20, 25]), gaps = r.int(6, 24), L = x * gaps;
    var trees = pat === 0 ? gaps + 1 : pat === 1 ? gaps - 1 : gaps;
    var place = pat === 2 ? "池のまわり（1周 " + L + "m）" : pat === 0 ? "まっすぐな道（はしからはしまで " + L + "m、両はしにも植える）" : "2つのバス停のあいだ " + L + "m（バス停には植えない）";
    var mode = r.int(0, 2), steps = [S("どのパターン？", PAT[pat], PAT.filter(function (p, i) { return i !== pat; }), "まっすぐ・両はしに植える／植えない、まるく植える、のどれかを見分ける。")];
    var GQ = pat === 1 ? "バス停と木・木と木のあいだ（すきま）は、全部で何か所？" : "木と木のあいだ（すきま）は何か所？";
    var rel = pat === 0 ? "木の数＝間の数＋1" : pat === 1 ? "木の数＝間の数－1" : "木の数＝間の数";
    if (mode === 0) {   // 木の数を求める
      steps.push(S(GQ, L + "÷" + x + "＝" + gaps + "（か所）", [L + "×" + x, L + "÷" + x + "＋1＝" + (gaps + 1) + "（か所）"], "木と木のあいだ（間かく）1つが " + x + "m。長さ÷間かく＝あいだの数（間の数）。"));
      steps.push(S("木の数は？", trees + "本", [gaps - 1, gaps, gaps + 1].filter(function (v) { return v !== trees; }).map(function (v) { return v + "本"; }), rel + "。"));
      return { fig: { kind: "ueki", pat: pat, x: x }, figAt: 0, text: place + "に、" + x + "m おきに木を植えます。木は何本いりますか。", ans: trees, steps: steps };
    }
    if (mode === 1) {   // 長さを求める
      var pl = pat === 2 ? "池のまわり" : pat === 0 ? "まっすぐな道（両はしにも植える）" : "2つのバス停のあいだ（バス停には植えない）";
      steps.push(S(GQ, gaps + "か所", [(gaps + 1) + "か所", (gaps - 1) + "か所"], rel + "（間の数＝すきまの数）。木が" + trees + "本なら、あいだは" + gaps + "か所。"));
      steps.push(S("長さの式は？", x + "×" + gaps + "＝" + L + "m", [x + "×" + trees + "＝" + (x * trees) + "m", trees + "÷" + x], "間かく×間の数。"));
      return { fig: { kind: "ueki", pat: pat, x: x }, figAt: 0, text: pl + "に、" + trees + " 本の木を " + x + "m おきに植えました。" + (pat === 2 ? "池のまわりの長さ" : "はしからはしまで") + "は何mですか。", ans: L, steps: steps };
    }
    steps.push(S(GQ, gaps + "か所", [(gaps + 1) + "か所", (gaps - 1) + "か所"], rel + "（間の数＝すきまの数）。木が" + trees + "本なら、あいだは" + gaps + "か所。"));
    steps.push(S("間かくの式は？", L + "÷" + gaps + "＝" + x + "m", [L + "÷" + trees, L + "×" + gaps], "長さ÷間の数。"));
    return { fig: { kind: "ueki", pat: pat, x: "？" }, figAt: 0, text: place + "に、" + trees + " 本の木を同じ間かくで植えました。間かくは何mですか。", ans: x, steps: steps };
  }
  T("ueki1", "上12", "植木算（両はしに植える）", "規則性", function (r) { return ueki(r, 0); });
  T("ueki2", "上12", "植木算（両はしに植えない）", "規則性", function (r) { return ueki(r, 1); });
  T("ueki3", "上12", "植木算（まるく植える）", "規則性", function (r) { return ueki(r, 2); });
  T("uekiban", "上12", "植木算（番号の旗のきょり）", "規則性", function (r) {
    var x = r.pick([3, 4, 5, 6, 8, 9, 10]), a = r.int(2, 15), b = a + r.int(5, 25), g = b - a;
    return { fig: { kind: "ban", a: a, b: b, x: x }, figAt: 0, text: "まっすぐな道に、1番から順に番号のついた旗が " + x + "m おきに立っています。" + a + "番の旗と " + b + "番の旗は何mはなれていますか。", ans: g * x, steps: [
      S(a + "番の旗から" + b + "番の旗まで、旗と旗のあいだ（すきま）は何か所？", b + "－" + a + "＝" + g + "（か所）", [b + "－" + a + "＋1＝" + (g + 1) + "（か所）", b + "－" + a + "－1＝" + (g - 1) + "（か所）"], "間の数だけ番号も増える。" + a + "番→" + b + "番で " + g + " 増えたので、間は " + g + " か所。"),
      S("きょりの式は？", x + "×" + g + "＝" + (x * g) + "m", [x + "×" + (g + 1) + "＝" + (x * (g + 1)) + "m", x + "×" + b + "＝" + (x * b) + "m"], "間かく×間の数。")
    ] };
  });
  T("norishiro", "上12", "植木算（テープとのりしろ）", "規則性", function (r) {
    var t = r.int(6, 15), n = r.int(5, 14), o = r.int(1, Math.min(4, t - 2)), tot = t * n - o * (n - 1);
    return { fig: { kind: "nori", o: o, n: n }, figAt: 0, text: "長さ " + t + "cm のテープを、のりしろを " + o + "cm にして " + n + " 本まっすぐにつなぎます。全体の長さは何cmですか。", ans: tot, steps: [
      S("のりしろの数は？", (n - 1) + "か所", [n + "か所", (n + 1) + "か所"], "テープ" + n + "本のあいだ＝間の数。両はしにはない（木＝間＋1）ので、のりしろは " + n + "－1。"),
      S("全体の長さの式は？", t + "×" + n + "－" + o + "×" + (n - 1) + "＝" + tot, [t + "×" + n + "－" + o + "×" + n + "＝" + (t * n - o * n), t + "×" + n + "＋" + o + "×" + (n - 1)], n + "本分の長さから、重なり（のりしろ）をひく。式に単位と「何の数か」を書く。")
    ] };
  });

  // 上13 周期算：周期を長方形でかく → 全体÷1周期＝□周期あまり△ → あまりは次の周期の左から△個目
  function pattern(r) {
    var pats = [[1, 2, 3, 2, 1], [3, 1, 2, 3], [2, 1, 2], [4, 2, 2, 3, 4], [1, 2, 3, 4], [5, 3, 1, 3]];
    return r.pick(pats);
  }
  T("shukiban", "上13", "周期算（○番目の数）", "規則性", function (r) {
    var p = pattern(r), k = p.length, N = r.int(20, 90), q = Math.floor(N / k), m = N % k, v = m ? p[m - 1] : p[k - 1];
    var seq = p.concat(p).concat(p.slice(0, 2)).join("，");
    return { fig: { kind: "shuki", p: p, N: N }, figAt: 2, text: "あるきまりで数をならべます。" + seq + "，……　左から " + N + " 番目の数はいくつですか。", ans: v, steps: [
      S("1周期は何個？", k + "個", [(k + 1) + "個", (k - 1) + "個"], "くり返すまとまりを見つける。「" + p.join("，") + "」の " + k + " 個。"),
      S(N + "÷" + k + " は？", q + "周期あまり" + m, [(q + 1) + "周期あまり" + m, q + "周期あまり" + ((m + 1) % k)], "全体の個数÷1周期の個数＝□周期あまり△。"),
      S(N + "番目の数は？", String(v), p.filter(function (x) { return x !== v; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 2).map(String),
        m ? "あまり" + m + "は、" + (q + 1) + "周期目の左から" + m + "個目。" : "あまり0は、" + q + "周期目のさいご。")
    ] };
  });
  T("shukikazu", "上13", "周期算（●の個数）", "規則性", function (r) {
    var pats = ["●●○●", "○●○●○○", "●○○", "●●○○○", "○●●○"], p = r.pick(pats), k = p.length, N = r.int(30, 100);
    var q = Math.floor(N / k), m = N % k, per = p.split("").filter(function (c) { return c === "●"; }).length, rest = p.slice(0, m).split("").filter(function (c) { return c === "●"; }).length;
    var ans = per * q + rest;
    return { fig: { kind: "shuki", p: p.split(""), N: N, hi: "●" }, figAt: 2, text: "あるきまりで ○ と ● を " + N + " 個ならべました。" + p + p + p + "……　● は全部で何個ありますか。", ans: ans, steps: [
      S("1周期は何個？", k + "個", [(k + 1) + "個", per + "個"], "くり返すまとまり「" + p + "」は " + k + " 個。"),
      S(N + "÷" + k + " は？", q + "周期あまり" + m, [(q + 1) + "周期あまり" + m, q + "周期"], "全体の個数÷1周期の個数。"),
      S("1周期の中の●と、あまりの中の●は？", "1周期に" + per + "個、あまりに" + rest + "個", ["1周期に" + per + "個、あまりに" + (rest + 1) + "個", "1周期に" + (k - per) + "個、あまりに" + rest + "個", "1周期に" + per + "個、あまりに" + m + "個"].filter(function (v) { return v !== "1周期に" + per + "個、あまりに" + rest + "個"; }),
        "あまりの " + m + " 個は、次の周期の左から " + m + " 個「" + p.slice(0, m) + "」。"),
      S("答えの式は？", per + "×" + q + "＋" + rest + "＝" + ans, [per + "×" + (q + 1) + "＝" + (per * (q + 1)), per + "×" + q + "＝" + (per * q)], "1周期の数×周期の数＋あまりの分。")
    ] };
  });
  T("shukiwa", "上13", "周期算（○番目までの和）", "規則性", function (r) {
    var p = pattern(r), k = p.length, N = r.int(20, 60), q = Math.floor(N / k), m = N % k;
    var s = p.reduce(function (a, b) { return a + b; }, 0), rs = p.slice(0, m).reduce(function (a, b) { return a + b; }, 0), ans = s * q + rs;
    return { fig: { kind: "shuki", p: p, N: N }, figAt: 2, text: "あるきまりで数をならべます。" + p.concat(p).join("，") + "，……　左から " + N + " 番目までの数をすべて加えると、いくつですか。", ans: ans, steps: [
      S("1周期の和は？", p.join("＋") + "＝" + s, [String(s + 1), String(s * 2)], "1周期「" + p.join("，") + "」をたす。"),
      S(N + "÷" + k + " は？", q + "周期あまり" + m, [(q + 1) + "周期あまり" + m, q + "周期あまり" + ((m + 1) % k)], "全体の個数÷1周期の個数。"),
      S("答えの式は？", s + "×" + q + "＋" + (m ? p.slice(0, m).join("＋") : "0") + "＝" + ans, [s + "×" + (q + 1) + "＝" + (s * (q + 1)), s + "×" + q + "＝" + (s * q)].filter(function (v) { return v !== s + "×" + q + "＋0＝" + ans; }), "1周期の和×周期の数＋あまりの分の和。")
    ] };
  });
  // 上13 日暦算：当日からの日数を求める → 7でわる → 長方形のあまりで曜日
  T("youbi", "上13", "日暦算（曜日）", "規則性", function (r) {
    var m1 = r.int(3, 9), d1 = r.int(5, MD[m1 - 1] - 2), w1 = r.int(0, 6), span = r.int(1, 2), m2 = m1 + span, d2 = r.int(3, 28);
    var days = (MD[m1 - 1] - d1 + 1);
    for (var mm = m1 + 1; mm < m2; mm++) days += MD[mm - 1];
    days += d2;
    var q = Math.floor(days / 7), m = days % 7, w2 = (w1 + days - 1) % 7;
    return { fig: { kind: "cal", w1: w1, q: q, m: m }, figAt: 2, text: "ある年の " + m1 + "月" + d1 + "日は " + WD[w1] + "曜日です。この年の " + m2 + "月" + d2 + "日は何曜日ですか。", ans: WD[w2], steps: [
      S(m1 + "月" + d1 + "日を1日目とすると、" + m2 + "月" + d2 + "日は何日目？", days + "日目", [(days - 1) + "日目", (days + 1) + "日目"],
        "当日から数える（〜日目・〜日間は当日をふくむ）。" + m1 + "月は " + MD[m1 - 1] + "－" + (d1 - 1) + "＝" + (MD[m1 - 1] - d1 + 1) + " 日間（" + MD[m1 - 1] + "日間から" + (d1 - 1) + "日間をひく）。"),
      S(days + "÷7 は？", q + "週あまり" + m, [(q + 1) + "週あまり" + m, q + "週あまり" + ((m + 1) % 7)], "曜日は7日の周期。7でわる。"),
      S("何曜日？", WD[w2] + "曜日", [WD[(w2 + 1) % 7] + "曜日", WD[(w2 + 6) % 7] + "曜日"], "1週目を「" + WD[w1] + WD[(w1 + 1) % 7] + WD[(w1 + 2) % 7] + "…」と長方形にかく。" + (m ? "あまり" + m + "は左から" + m + "番目" : "あまり0は週のさいご") + "＝" + WD[w2] + "曜日。")
    ] };
  });

  // 上14 等差数列：公式暗記より考えさせる（植木算を使う）
  T("tousan", "上14", "等差数列（○番目の数）", "規則性", function (r) {
    var a = r.int(1, 12), d = r.int(2, 9), N = r.int(10, 40), v = a + d * (N - 1);
    return { fig: { kind: "tousa", vals: [a, a + d, a + 2 * d], d: d, N: N, last: "？" }, figAt: 1, text: "あるきまりで数をならべます。" + [a, a + d, a + 2 * d, a + 3 * d, a + 4 * d].join("，") + "，……　左から " + N + " 番目の数はいくつですか。", ans: v, steps: [
      S("いくつずつ増えている？", d + "ずつ", [(d + 1) + "ずつ", a + "ずつ"], "となりどうしの差を見る。"),
      S("はじめの" + a + "に、＋" + d + "を何回する？", (N - 1) + "回", [N + "回", (N + 1) + "回"], N + "番目まで、間の数は " + N + "－1（植木算と同じ）。"),
      S("答えの式は？", a + "＋" + d + "×" + (N - 1) + "＝" + v, [a + "＋" + d + "×" + N + "＝" + (a + d * N), d + "×" + N + "＝" + (d * N)], "はじめの数＋増える数×（N－1）。")
    ] };
  });
  T("tousaban", "上14", "等差数列（何番目か）", "規則性", function (r) {
    var a = r.int(1, 12), d = r.int(2, 9), k = r.int(10, 35), v = a + d * k;
    return { fig: { kind: "tousa", vals: [a, a + d, a + 2 * d], d: d, N: "？", last: String(v) }, figAt: 1, text: "あるきまりで数をならべます。" + [a, a + d, a + 2 * d, a + 3 * d].join("，") + "，……　" + v + " は左から何番目ですか。", ans: k + 1, steps: [
      S("最初の数から、いくつ増えた？", v + "－" + a + "＝" + (v - a), [v + "＋" + a + "＝" + (v + a), String(v)], "①最初の数から最後の数まで、いくつ増えたかを見つける。"),
      S("何回増えた？", (v - a) + "÷" + d + "＝" + k + "（回）", [(v - a) + "÷" + a, (v - a) + "×" + d], "②1回に" + d + "ずつ増えるので、" + (v - a) + "÷" + d + "。"),
      S("何番目？", k + "＋1＝" + (k + 1) + "番目", [k + "番目", k + "－1＝" + (k - 1) + "番目"], "③増えた回数は間の数なので、＋1する。")
    ] };
  });
  T("tousawa", "上14", "等差数列の和", "規則性", function (r) {
    var a = r.int(1, 10), d = r.int(2, 6), N = r.int(8, 30), last = a + d * (N - 1), sum = (a + last) * N / 2;
    return { fig: { kind: "tousa", vals: [a, a + d, a + 2 * d], d: d, N: N, last: "？" }, figAt: 0, text: "あるきまりで数を " + N + " 個ならべます。" + [a, a + d, a + 2 * d, a + 3 * d].join("，") + "，……　ならべた数をすべて加えると、いくつですか。", ans: sum, steps: [
      S("さいご（" + N + "番目）の数は？", a + "＋" + d + "×" + (N - 1) + "＝" + last, [a + "＋" + d + "×" + N + "＝" + (a + d * N), d + "×" + N + "＝" + (d * N)], "はじめの数＋増える数×（N－1）。"),
      S("和の式は？", "(" + a + "＋" + last + ")×" + N + "÷2＝" + sum, ["(" + a + "＋" + last + ")×" + N + "＝" + ((a + last) * N), "(" + a + "＋" + last + ")÷2＝" + ((a + last) / 2)],
        "同じ数列を逆にならべてたすと、どのたての組も (はじめ＋さいご) になる。それが" + N + "組で、2回たしたので÷2。")
    ] };
  });

  // 上16 約数：かけてAになる2つの整数の組を、小さい順に書き出す
  T("yakusu", "上16", "約数の個数", "数の性質", function (r) {
    var n = r.pick([12, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 60, 64, 72, 80, 81, 90, 96, 100]);
    var ds = divisors(n), pairs = Math.ceil(ds.length / 2), sq = Math.round(Math.sqrt(n)) * Math.round(Math.sqrt(n)) === n;
    var list = []; for (var i = 0; i < pairs; i++) list.push(ds[i] + "×" + ds[ds.length - 1 - i]);
    return { fig: { kind: "pairs", pairs: list }, figAt: 1, text: n + " の約数は何個ありますか。", ans: ds.length, steps: [
      S("かけて" + n + "になる組を小さい順に書き出すと？", list.join("，"), [list.slice(0, -1).join("，"), list.concat([(ds[pairs] || n) + "×1"]).slice(0, list.length).join("，").replace(/1×/, "0×")].filter(function (v) { return v !== list.join("，"); }),
        "A＝B×C のとき、BとCはAの約数。1×" + n + " から順に、小さい方の数が大きい方の数をこえるまで書く。"),
      S("同じ数どうしの組（○×○）はある？", sq ? "ある" : "ない", [sq ? "ない" : "ある"], "同じ数をかけた数（平方数）は、約数が奇数個になる。"),
      S("約数は何個？", ds.length + "個", [(pairs * 2 === ds.length ? ds.length - 1 : ds.length + 1) + "個", pairs + "個"], pairs + "組 → " + (sq ? "同じ数の組が1つあるので " + pairs + "×2－1" : pairs + "×2") + "＝" + ds.length + "個。")
    ] };
  });
  // 上16 AでわるとBあまる整数：(A－B)の約数のうち、あまりBより大きいもの
  T("amari", "上16", "わるとあまりが出る数（約数）", "数の性質", function (r) {
    var B = r.int(2, 6), base = r.pick([18, 24, 30, 36, 40, 48, 60]), A = base + B, ds = divisors(base), ok = ds.filter(function (x) { return x > B; });
    return { text: A + " をわると " + B + " あまる整数は、全部で何個ありますか。", ans: ok.length, steps: [
      S(A + "÷●＝▲あまり" + B + "。あまりをひくと、●でわり切れる数は？", A + "－" + B + "＝" + base, [A + "＋" + B + "＝" + (A + B), String(A)], A + "÷●＝▲あまり" + B + " → ●×▲＝" + A + "－" + B + "。"),
      S(base + " の約数のうち、どれが答え？", B + "より大きいもの", [B + "より小さいもの", "全部"], "わる数は、あまりより大きい。"),
      S("全部で何個？", ok.length + "個（" + ok.join("，") + "）", [ds.length + "個", (ok.length - 1) + "個"], base + " の約数は " + ds.join("，") + "。そのうち " + B + " より大きいもの。")
    ] };
  });
  // 上16 公約数の文章題：配れた数を出してから公約数（あまりより大きい）
  T("kubaru", "上16", "公約数の文章題（同じ数ずつ配る）", "数の性質", function (r) {
    var g = r.pick([6, 8, 9, 10, 12, 14, 15]), a = g * r.int(2, 5), bb = g * r.int(3, 7), m = r.int(1, 4);
    if (bb === a) bb += g;
    var B = bb + m, cds = divisors(g).filter(function (x) { return x > m; });
    return { text: "赤い色紙 " + a + " まいと青い色紙 " + B + " まいを、子ども全員にそれぞれ同じ数ずつ配ったところ、赤はちょうど配れ、青は " + m + " まいあまりました。子どもの人数として考えられるのは何通りですか。", ans: cds.length, steps: [
      S("配った青い色紙は？", B + "－" + m + "＝" + bb, [B + "＋" + m + "＝" + (B + m), String(B)], "配れた数を出してから考える。"),
      S("赤 " + a + " まいも、配った青 " + bb + " まいも、人数でわり切れる。人数は？", a + "と" + bb + "の公約数", [a + "と" + bb + "の公倍数", a + "と" + B + "の公約数"], "どちらもちょうど配れた数を、人数でわり切れる。"),
      S("最大公約数は？", String(g), [String(g * 2), String(gcd(a, B))].filter(function (v) { return v !== String(g); }), "連除法で、共通の数でわっていく。公約数は最大公約数の約数。"),
      S("考えられる人数は？", cds.length + "通り（" + cds.join("人，") + "人）", [divisors(g).length + "通り", (cds.length + 1) + "通り"], g + " の約数のうち、あまりの " + m + " より大きいもの。")
    ] };
  });

  // 上17 倍数：1〜N の□の倍数の個数＝N÷□の商。○〜△は「1〜△から1〜(○－1)を引く」
  T("baisu", "上17", "はんいの中の倍数の個数", "数の性質", function (r) {
    var k = r.int(3, 9), L = r.int(20, 120), H = L + r.int(40, 150), cH = Math.floor(H / k), cL = Math.floor((L - 1) / k), ans = cH - cL;
    return { fig: { kind: "line", L: L, H: H }, figAt: 2, text: L + " から " + H + " までの整数の中に、" + k + " の倍数は何個ありますか。", ans: ans, steps: [
      S("1から" + H + "までに何個？", H + "÷" + k + "＝" + amari(H, k) + " → " + cH + "個", [(cH + 1) + "個", Math.round(H / k * 10) / 10 + "個"], "1〜N の中の倍数の個数＝N÷□ の商。"),
      S("ひくのは、1からいくつまでの個数？", "1から" + (L - 1) + "まで", ["1から" + L + "まで", "1から" + (L + 1) + "まで"], L + " はふくむので、ひくのは " + L + " の1つ前（" + (L - 1) + "）まで。"),
      S("答えの式は？", cH + "－" + cL + "＝" + ans, [cH + "－" + Math.floor(L / k) + "＝" + (cH - Math.floor(L / k)), cH + "＋" + cL], (L - 1) + "÷" + k + "＝" + amari(L - 1, k) + " → " + cL + "個。")
    ] };
  });
  // 上17 公倍数（バス）：最小公倍数ごとに同時。N回目は 最小公倍数×(N－1)
  T("bus", "上17", "公倍数の文章題（バスが同時に出る）", "数の性質", function (r) {
    var pairs = [[6, 8], [8, 10], [6, 10], [12, 16], [9, 12], [10, 15], [12, 18], [8, 12]], p = r.pick(pairs), a = p[0], b = p[1], l = lcm(a, b), N = r.int(3, 5), start = r.pick([7, 8]) * 60;
    var after = l * (N - 1);
    return { fig: { kind: "bus", a: a, b: b, l: l }, figAt: 1, text: "駅からAとBの2つのバスが出ています。どちらも始発は " + hm(start) + " で、Aは " + a + " 分ごと、Bは " + b + " 分ごとに出ます。始発を1回目として、" + N + " 回目に同時に出るのは何時何分ですか。", ans: hm(start + after), steps: [
      S("同時に出るのは何分ごと？", l + "分ごと（" + a + "と" + b + "の最小公倍数）", [(a * b) + "分ごと（" + a + "×" + b + "）", (a + b) + "分ごと（" + a + "＋" + b + "）"].filter(function (v) { return v.indexOf(l + "分ごと") !== 0; }), "公倍数は最小公倍数の倍数。連除法で最小公倍数。"),
      S(N + "回目は始発の何分後？", l + "×" + (N - 1) + "＝" + after + "分後", [l + "×" + N + "＝" + (l * N) + "分後", l + "×" + (N + 1) + "＝" + (l * (N + 1)) + "分後"], "始発が1回目なので、" + N + "回目まで間は " + N + "－1。"),
      S("何時何分？", hm(start + after), [hm(start + l * N), hm(start + after - 10)], after + "分＝" + Math.floor(after / 60) + "時間" + (after % 60) + "分。")
    ] };
  });
  // 上17 ベン図：どちらでもわり切れない数
  T("venn", "上17", "倍数とベン図（どちらでもわり切れない）", "数の性質", function (r) {
    var p = r.pick([[4, 6], [6, 9], [6, 15], [4, 10], [6, 8], [9, 12]]), a = p[0], b = p[1], N = r.pick([50, 60, 80, 100, 120]), l = lcm(a, b);
    var ca = Math.floor(N / a), cb = Math.floor(N / b), cab = Math.floor(N / l), any = ca + cb - cab, ans = N - any;
    return { fig: { kind: "venn", a: a, b: b, N: N, ca: ca, cb: cb }, figAt: 1, text: "1 から " + N + " までの整数のうち、" + a + " でも " + b + " でもわり切れない数は何個ありますか。", ans: ans, steps: [
      S(a + "の倍数と" + b + "の倍数は何個ずつ？", a + "の倍数" + ca + "個、" + b + "の倍数" + cb + "個", [a + "の倍数" + (ca + 1) + "個、" + b + "の倍数" + cb + "個", a + "の倍数" + ca + "個、" + b + "の倍数" + (cb + 1) + "個"], N + "÷" + a + "、" + N + "÷" + b + " の商。"),
      S("両方（ベン図の重なり）は何個？", l + "の倍数で" + cab + "個", [(a * b) + "の倍数で" + Math.floor(N / (a * b)) + "個", "0個"].filter(function (v) { return v !== l + "の倍数で" + cab + "個"; }), "両方でわり切れる＝公倍数＝最小公倍数 " + l + " の倍数。"),
      S("どちらかでわり切れる数は？", ca + "＋" + cb + "－" + cab + "＝" + any, [ca + "＋" + cb + "＝" + (ca + cb), ca + "＋" + cb + "＋" + cab + "＝" + (ca + cb + cab)], "重なりを2回数えているので、1回ひく。"),
      S("答えの式は？", N + "－" + any + "＝" + ans, [N + "－" + (ca + cb) + "＝" + (N - ca - cb), any + "個"], "ベン図の外（どちらでもない）＝全体－輪の中。")
    ] };
  });

  // 上18 つるかめ算：求めるのでない方に「すべてそろえる」。面積図
  T("tsurukame", "上18", "つるかめ算", "文章題", function (r) {
    var c = r.pick([["つる", "かめ", 2, 4, "羽", "匹", "頭の数", "足の数", "本"], ["50円切手", "80円切手", 50, 80, "まい", "まい", "まい数", "代金", "円"], ["赤玉（1点）", "青玉（3点）", 1, 3, "個", "個", "個数", "点数", "点"]]);
    var n = r.int(8, 20), y = r.int(2, n - 2), x = n - y, tot = c[2] * x + c[3] * y, askSmall = r.next() < 0.5;
    var want = askSmall ? c[0] : c[1], other = askSmall ? c[1] : c[0], ov = askSmall ? c[3] : c[2], all = ov * n, diff = c[3] - c[2], gap = Math.abs(all - tot), ans = askSmall ? x : y;
    var text = c[2] === 2 ? "つるとかめがいます。頭の数は合わせて " + n + "、足の数は合わせて " + tot + " 本です。" + want + "は何" + (askSmall ? "羽" : "匹") + "いますか。"
      : c[2] === 50 ? "50円切手と80円切手を合わせて " + n + " まい買ったところ、代金は " + tot + " 円でした。" + want + "は何まい買いましたか。"
        : "赤玉（1点）と青玉（3点）が合わせて " + n + " 個あり、点数の合計は " + tot + " 点です。" + want.replace(/（.*）/, "") + "は何個ありますか。";
    return { fig: { kind: "menseki", hi: c[3], lo: c[2], n: n, hiName: c[1].replace(/（.*）/, ""), loName: c[0].replace(/（.*）/, ""), allHi: askSmall, tot: tot + c[8] }, figAt: 2, text: text, ans: ans, steps: [
      S("これは何算？", "つるかめ算（2種類の個数がわからず、合計が2つわかっている）", ["和差算（和と差がわかっている）", "平均算"], "2種類のものがあり、それぞれの個数はわからないが、量の合計が2種類わかっている → つるかめ算。"),
      S(want + "を求める。すべて何にそろえる？", "すべて" + other, ["すべて" + want], "求めるのでない方にそろえる（つるを求めるなら、すべてかめ）。"),
      S("すべて" + other + "だとすると" + c[7] + "は？", ov + "×" + n + "＝" + all, [ov + "＋" + n + "＝" + (ov + n), (askSmall ? c[2] : c[3]) + "×" + n + "＝" + ((askSmall ? c[2] : c[3]) * n)], "面積図：たて " + ov + "、横 " + n + " の長方形。"),
      S("1つ取りかえると、いくつかわる？", c[3] + "－" + c[2] + "＝" + diff, [c[3] + "＋" + c[2] + "＝" + (c[2] + c[3]), String(c[3])], "たての長さの差。"),
      S("答えの式は？", "(" + (askSmall ? all + "－" + tot : tot + "－" + all) + ")÷" + diff + "＝" + ans, ["(" + (askSmall ? all + "－" + tot : tot + "－" + all) + ")÷" + (c[2] + c[3]), gap + "×" + diff], "（ちがい）÷（たての差）＝取りかえた数。")
    ] };
  });
  // 上18 弁償算：1つ失敗すると（もらえない分＋はらう分）へる
  T("bensho", "上18", "弁償算", "文章題", function (r) {
    var p = r.pick([10, 20, 30, 50]), q = r.pick([30, 40, 50, 70, 100]), N = r.pick([100, 150, 200]), k = r.int(2, 12), got = p * (N - k) - q * k;
    return { text: "お皿を1まいあらうと " + p + " 円もらえますが、わってしまうと " + p + " 円がもらえないだけでなく " + q + " 円はらいます。" + N + " まいあらって " + got + " 円もらいました。何まいわりましたか。", ans: k, steps: [
      S("1まいもわらなかったら？", p + "×" + N + "＝" + (p * N) + "円", [q + "×" + N + "＝" + (q * N) + "円", (p - q) + "×" + N], "全部うまくいったとして考える（つるかめ算と同じ）。"),
      S("1まいわると、もらえるお金はいくらへる？", p + "＋" + q + "＝" + (p + q) + "円", [q + "円", Math.abs(q - p) + "円"], "もらえたはずの " + p + " 円がなくなり、さらに " + q + " 円はらうので、" + p + "＋" + q + "。"),
      S("答えの式は？", "(" + (p * N) + "－" + got + ")÷" + (p + q) + "＝" + k, ["(" + (p * N) + "－" + got + ")÷" + q, "(" + (p * N) + "－" + got + ")÷" + Math.abs(q - p)], "（ちがい）÷（1まいでへる額）。")
    ] };
  });


  // ---------- 下期の図形（2026-12-21。留意点 下4・下11・下16 の例題と基本問題） ----------
  var KAN = ["", "", "", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
  function d2(x) { return String(Math.round(x * 100) / 100); }
  function d6(x) { return String(Math.round(x * 1000000) / 1000000); }
  function boxFig(b, a, c, extra) { var f = { kind: "box", b: b, a: a, c: c, lb: b + "cm", la: a + "cm", lc: c + "cm" }; for (var k in extra) f[k] = extra[k]; return f; }

  // 下4 体積：直方体＝たて×横×高さ、立方体＝1辺×1辺×1辺
  T("taiseki", "下4", "直方体・立方体の体積", "図形", function (r) {
    if (r.next() < 0.3) {
      var s = r.int(3, 9);
      return { fig: boxFig(s, s, s), text: "1辺が " + s + "cm の立方体の体積は何cm³ですか。", ans: s * s * s, steps: [
        S("立方体の体積の求め方は？", "1辺×1辺×1辺", ["1辺×1辺", "1辺×1辺×6"], "立方体の体積＝1辺×1辺×1辺。"),
        S("式は？", s + "×" + s + "×" + s + "＝" + (s * s * s) + "cm³", [s + "×" + s + "×6＝" + (s * s * 6) + "cm²", s + "×" + s + "＝" + (s * s) + "cm²"], "単位は cm³（立方センチメートル）。")
      ] };
    }
    var a = r.int(2, 8), b = r.int(a + 1, 12), c = r.int(2, 10);
    return { fig: boxFig(b, a, c), text: "たて " + a + "cm・横 " + b + "cm・高さ " + c + "cm の直方体の体積は何cm³ですか。", ans: a * b * c, steps: [
      S("直方体の体積の求め方は？", "たて×横×高さ", ["たて×横", "(たて×横＋横×高さ＋高さ×たて)×2"], "直方体の体積＝たて×横×高さ（底面積×高さ、とも言える）。"),
      S("式は？", a + "×" + b + "×" + c + "＝" + (a * b * c) + "cm³", [a + "×" + b + "＝" + (a * b) + "cm²", "(" + a + "×" + b + "＋" + b + "×" + c + "＋" + c + "×" + a + ")×2＝" + ((a * b + b * c + c * a) * 2) + "cm²"], "たて×横×高さ。単位は cm³。")
    ] };
  });
  // 下4 表面積：3方向の面積×2（最後に2倍）
  T("hyomen", "下4", "直方体・立方体の表面積", "図形", function (r) {
    if (r.next() < 0.3) {
      var s = r.int(3, 9);
      return { fig: boxFig(s, s, s), text: "1辺が " + s + "cm の立方体の表面積は何cm²ですか。", ans: s * s * 6, steps: [
        S("立方体の面は？", "同じ正方形が6まい", ["同じ正方形が4まい", "ちがう長方形が6まい"], "立方体は、1辺 " + s + "cm の正方形6面でかこまれている。"),
        S("表面積の式は？", s + "×" + s + "×6＝" + (s * s * 6) + "cm²", [s + "×" + s + "×" + s + "＝" + (s * s * s) + "cm³", s + "×" + s + "×4＝" + (s * s * 4) + "cm²"], "正方形1まい×6。")
      ] };
    }
    var a = r.int(2, 8), b = r.int(a + 1, 12), c = r.int(2, 10), sum = a * b + b * c + c * a;
    return { fig: boxFig(b, a, c), text: "たて " + a + "cm・横 " + b + "cm・高さ " + c + "cm の直方体の表面積は何cm²ですか。", ans: sum * 2, steps: [
      S("直方体の面は？", "3種類の長方形が2まいずつ", ["6種類の長方形が1まいずつ", "2種類の長方形が3まいずつ"], "前と後ろ・上と下・右と左が同じ形。3種類の長方形が2まいずつ。"),
      S("3種類の長方形の面積をたすと？", a + "×" + b + "＋" + b + "×" + c + "＋" + c + "×" + a + "＝" + sum, [a + "×" + b + "×" + c + "＝" + (a * b * c), a + "×" + b + "＋" + b + "×" + c + "＝" + (a * b + b * c)], "たて×横（上）・横×高さ（前）・高さ×たて（横）。"),
      S("表面積の式は？", sum + "×2＝" + (sum * 2) + "cm²", [sum + "cm²", sum + "×3＝" + (sum * 3) + "cm²"], "(たて×横＋横×高さ＋高さ×たて)×2。最後に2倍するのをわすれない。")
    ] };
  });
  // 下4 m³ と cm³：1m³＝1000000cm³（小数点を6つ動かす）
  T("tani", "下4", "m³ と cm³ のかんさん", "図形", function (r) {
    var first = S("1m³ は何cm³？", "100×100×100＝1000000cm³", ["100cm³", "1000cm³"], "1m＝100cm。1m³ は1辺100cm の立方体の体積。");
    if (r.next() < 0.5) {
      var x = r.pick([2, 3, 5, 8, 0.5, 0.2, 1.5, 0.04, 0.3]), y = Math.round(x * 1000000);
      return { text: x + "m³ は何cm³ ですか。", ans: y, steps: [first,
        S("m³ → cm³ は？", "1000000倍（小数点を右に6つ）", ["1000000でわる（小数点を左に6つ）", "1000倍（小数点を右に3つ）"], "cm³ にすると数は大きくなる。"),
        S("答えは？", y + "cm³", [Math.round(x * 1000) + "cm³", Math.round(x * 100) + "cm³"], x + "×1000000。")] };
    }
    var c = r.pick([40000, 300000, 2500000, 5000, 80000, 1200000]), m = d6(c / 1000000);
    return { text: c + "cm³ は何m³ ですか。", ans: m, steps: [first,
      S("cm³ → m³ は？", "1000000でわる（小数点を左に6つ）", ["1000000倍（小数点を右に6つ）", "1000でわる（小数点を左に3つ）"], "m³ にすると数は小さくなる。"),
      S("答えは？", m + "m³", [d6(c / 1000) + "m³", d6(c / 100) + "m³"], c + "÷1000000。")] };
  });
  // 下4 直方体から立方体を取りのぞいた立体：体積はひき算、表面積は3方向から見た形×2
  T("kezuru", "下4", "直方体から立方体を取った立体", "図形", function (r) {
    var a = r.int(6, 10), b = r.int(9, 14), c = r.int(6, 10), s = r.int(2, 4), V = a * b * c - s * s * s, sum = a * b + b * c + c * a;
    return { fig: boxFig(b, a, c, { cut: s }), text: "たて " + a + "cm・横 " + b + "cm・高さ " + c + "cm の直方体の角から、1辺 " + s + "cm の立方体を取りのぞきました。この立体の体積と表面積を求めます。", ans: V, steps: [
      S("体積の式は？", a + "×" + b + "×" + c + "－" + s + "×" + s + "×" + s + "＝" + V + "cm³", [a + "×" + b + "×" + c + "＋" + s + "×" + s + "×" + s + "＝" + (a * b * c + s * s * s) + "cm³", a + "×" + b + "×" + c + "－" + s + "×" + s + "＝" + (a * b * c - s * s) + "cm³"], "大きい直方体から、取りのぞいた立方体をひく。"),
      S("前・上・右から見た形は、もとの直方体とくらべて？", "もとの直方体と同じ", ["立方体の分だけ小さい", "立方体の分だけ大きい"], "へこんだ面は、おくにずれただけ。前・上・右から見ると、もとの直方体と同じ形に見える。"),
      S("表面積の式は？", "(" + a + "×" + b + "＋" + b + "×" + c + "＋" + c + "×" + a + ")×2＝" + (sum * 2) + "cm²", ["(" + a + "×" + b + "＋" + b + "×" + c + "＋" + c + "×" + a + ")×2－" + s + "×" + s + "×3＝" + (sum * 2 - s * s * 3) + "cm²", "(" + a + "×" + b + "＋" + b + "×" + c + "＋" + c + "×" + a + ")×2－" + s + "×" + s + "×6＝" + (sum * 2 - s * s * 6) + "cm²"], "1面ずつ求めない。3方向から見た形×2 で、もとの直方体の表面積と同じ。")
    ] };
  });
  // 下11 角柱の面・辺・頂点の数：面＝2＋N、辺＝N×3、頂点＝N×2
  T("chukazu", "下11", "角柱の面・辺・頂点の数", "図形", function (r) {
    var n = r.int(3, 10), mode = r.int(0, 4), nm = KAN[n] + "角";
    var base = [S("底面は？", nm + "形が2つ（上と下）", [nm + "形が1つ", "長方形が2つ"], "角柱は、上と下に同じ形の底面が2つ。"),
      S("側面の長方形はいくつ？", n + "こ", [(n + 2) + "こ", (n * 2) + "こ"], "側面の長方形の数＝底面の辺の数。")];
    if (mode === 0) return { fig: { kind: "nprism", n: n, nm: nm + "形" }, text: nm + "柱の面の数はいくつですか。", ans: n + 2, steps: base.concat([S("面の数の式は？", "2＋" + n + "＝" + (n + 2), [n + "＋1＝" + (n + 1), n + "×2＝" + (n * 2)], "底面2つ＋側面 " + n + " こ。")]) };
    if (mode === 1) return { fig: { kind: "nprism", n: n, nm: nm + "形" }, text: nm + "柱の辺の数はいくつですか。", ans: n * 3, steps: base.concat([S("辺の数の式は？", n + "×3＝" + (n * 3), [n + "×2＝" + (n * 2), n + "＋2＝" + (n + 2)], "上の面 " + n + " 本・下の面 " + n + " 本・上と下をつなぐ " + n + " 本で、" + n + "×3。")]) };
    if (mode === 2) return { fig: { kind: "nprism", n: n, nm: nm + "形" }, text: nm + "柱の頂点の数はいくつですか。", ans: n * 2, steps: base.concat([S("頂点の数の式は？", n + "×2＝" + (n * 2), [n + "×3＝" + (n * 3), n + "＋2＝" + (n + 2)], "上の面に " + n + " こ・下の面に " + n + " こ。")]) };
    var wrong = [KAN[Math.min(12, n + 1)] + "角柱", KAN[Math.max(3, n - 1)] + "角柱"];
    if (mode === 3) {
      var E = n * 3;
      return { fig: { kind: "nprism", n: 5, nm: "N角形" }, text: "辺の数が " + E + " の角柱は何角柱ですか。", ans: nm + "柱", steps: [
        S("辺の数は、底面の辺の数の何倍？", "3倍（上・下・上と下をつなぐ辺）", ["2倍（上と下）", "4倍"], "N角柱の辺の数は N×3。"),
        S("底面の辺の数の式は？", E + "÷3＝" + n, [E + "÷2", E + "－2＝" + (E - 2)], "辺の数÷3。"),
        S("答えは？", nm + "柱", wrong, "底面が " + nm + "形 なので " + nm + "柱。")] };
    }
    var F = n + 2;
    return { fig: { kind: "nprism", n: 5, nm: "N角形" }, text: "面の数が " + F + " の角柱は何角柱ですか。", ans: nm + "柱", steps: [
      S("底面はいくつ？", "2つ（上と下）", ["1つ", "3つ"], "角柱の底面は上と下の2つ。"),
      S("側面の長方形の数の式は？", F + "－2＝" + n, [F + "÷2＝" + d2(F / 2), F + "÷3"], "面の数－底面2つ＝側面の数。側面の数＝底面の辺の数。"),
      S("答えは？", nm + "柱", wrong, "側面が " + n + " こなので、底面は " + nm + "形。")] };
  });
  // 柱の底面（三角柱・台形の四角柱）：体積と表面積で使う
  function prismBase(r) {
    var k = r.pick([1, 2]), h = r.int(4, 10);
    if (r.next() < 0.5) {   // 直角三角形（3・4・5 の倍）
      var p = 3 * k, q = 4 * k, hy = 5 * k;
      var area = p * q / 2;
      return { name: "三角柱", h: h, area: area, areaQ: p + "×" + q + "÷2＝" + area, areaW: [p + "×" + q + "＝" + (p * q), "(" + p + "＋" + q + ")÷2＝" + d2((p + q) / 2)], round: p + q + hy, roundQ: p + "＋" + q + "＋" + hy,
        how: "直角三角形の面積＝底辺×高さ÷2。", fig: { kind: "prism", pts: [[0, 0], [q, 0], [0, p]], labs: [q + "cm", hy + "cm", p + "cm"], lo: [[0, 16], [-14, 2], [-18, 4]], hide: [0], noBase: true, h: h, lh: h + "cm", he: 1 } };
    }
    var t = 4 * k, d = 3 * k, sl = 5 * k, u = r.int(2, 6), l = u + d, area2 = (u + l) * t / 2;
    return { name: "四角柱（底面が台形）", h: h, area: area2, areaQ: "(" + u + "＋" + l + ")×" + t + "÷2＝" + area2, areaW: [u + "×" + l + "×" + t + "÷2", "(" + u + "＋" + l + ")×" + t + "＝" + ((u + l) * t)], round: u + l + t + sl, roundQ: u + "＋" + t + "＋" + l + "＋" + sl,
      how: "台形の面積＝(上底＋下底)×高さ÷2。", fig: { kind: "prism", pts: [[0, 0], [l, 0], [u, t], [0, t]], labs: [l + "cm", sl + "cm", u + "cm", t + "cm"], lo: [[0, 16], [26, 14], [0, -6], [-18, 4]], hide: [0], h: h, lh: h + "cm", he: 1 } };
  }
  // 下11 柱の体積：底面積×高さ（円柱は式を1本で）
  T("chutai", "下11", "角柱・円柱の体積", "図形", function (r) {
    var first = S("柱の体積の求め方は？", "底面積×高さ", ["底面のまわりの長さ×高さ", "底面積×高さ×1/3"], "角柱も円柱も、体積＝底面積×高さ。");
    if (r.next() < 0.35) {
      var R = r.int(3, 6), h = r.int(3, 10), m = R * R * h;
      return { fig: { kind: "cyl", r: R + "cm", h: h + "cm" }, text: "底面の半径が " + R + "cm、高さが " + h + "cm の円柱の体積は何cm³ですか。円周率は3.14とします。", ans: d2(m * 3.14), steps: [first,
        S("底面積は？", R + "×" + R + "×3.14", [R + "×2×3.14", R + "×" + R], "円の面積＝半径×半径×3.14。"),
        S("体積の式は？（1本で）", R + "×" + R + "×3.14×" + h + "＝" + m + "×3.14＝" + d2(m * 3.14) + "cm³", [R + "×2×3.14×" + h + "＝" + (R * 2 * h) + "×3.14＝" + d2(R * 2 * h * 3.14) + "cm³", R + "×" + R + "×3.14＝" + d2(R * R * 3.14) + "cm³"], "3.14 の計算があるので、式を1本で立て、●×3.14 にまとめてから最後に計算する。")] };
    }
    var B = prismBase(r);
    return { fig: B.fig, text: "図の" + B.name + "の体積は何cm³ですか。", ans: B.area * B.h, steps: [first,
      S("底面積の式は？", B.areaQ + "cm²", B.areaW, B.how),
      S("体積の式は？", B.area + "×" + B.h + "＝" + (B.area * B.h) + "cm³", [B.area + "×" + B.h + "×1/3", B.round + "×" + B.h + "＝" + (B.round * B.h) + "cm³"], "底面積×高さ。")] };
  });
  // 下11 柱の表面積：底面積×2＋側面積（側面積＝底面のまわりの長さ×高さ）
  T("chuhyo", "下11", "角柱・円柱の表面積", "図形", function (r) {
    var first = S("表面積は？", "底面積×2＋側面積", ["底面積＋側面積", "底面積×高さ"], "表面積は、底面2つと側面に分けて考える。");
    var sideH = "側面をはがして開くと長方形。たて＝高さ、横＝底面のまわりの長さ。";
    if (r.next() < 0.35) {
      var R = r.int(3, 6), h = r.int(3, 10), sd = R * 2 * h, bt = R * R * 2, tot = sd + bt;
      return { fig: { kind: "cyl", r: R + "cm", h: h + "cm" }, text: "底面の半径が " + R + "cm、高さが " + h + "cm の円柱の表面積は何cm²ですか。円周率は3.14とします。", ans: d2(tot * 3.14), steps: [first,
        S("側面積は？", R + "×2×3.14×" + h + "＝" + sd + "×3.14", [R + "×" + R + "×3.14×" + h + "＝" + (R * R * h) + "×3.14", R + "×2×3.14＝" + (R * 2) + "×3.14"], sideH + "円柱の底面のまわり＝直径×3.14。"),
        S("底面積2つ分は？", R + "×" + R + "×3.14×2＝" + bt + "×3.14", [R + "×" + R + "×3.14＝" + (R * R) + "×3.14", R + "×2×3.14×2＝" + (R * 4) + "×3.14"], "円の面積＝半径×半径×3.14。2つ分。"),
        S("表面積の式は？", "(" + bt + "＋" + sd + ")×3.14＝" + tot + "×3.14＝" + d2(tot * 3.14) + "cm²", ["(" + (R * R) + "＋" + sd + ")×3.14＝" + d2((R * R + sd) * 3.14) + "cm²", bt + "×" + sd + "×3.14"], "●×3.14 の形のまま足して、最後にまとめて計算する。")] };
    }
    var B = prismBase(r), side = B.round * B.h, tot2 = B.area * 2 + side;
    return { fig: B.fig, text: "図の" + B.name + "の表面積は何cm²ですか。", ans: tot2, steps: [first,
      S("底面のまわりの長さは？", B.roundQ + "＝" + B.round + "cm", [String(B.area) + "cm", (B.round - B.fig.labs[1].replace("cm", "") * 1) + "cm"], "底面の辺をぜんぶたす。"),
      S("側面積の式は？", B.round + "×" + B.h + "＝" + side + "cm²", [B.area + "×" + B.h + "＝" + (B.area * B.h) + "cm²", B.round + "×2＝" + (B.round * 2) + "cm²"], sideH),
      S("底面積の式は？", B.areaQ + "cm²", B.areaW, B.how),
      S("表面積の式は？", B.area + "×2＋" + side + "＝" + tot2 + "cm²", [B.area + "＋" + side + "＝" + (B.area + side) + "cm²", B.area + "×2×" + B.h + "＝" + (B.area * 2 * B.h) + "cm²"], "底面積×2＋側面積。")] };
  });
  // 下16 角すいの体積：底面とそれに垂直な高さを決めて、底面積×高さ×1/3
  T("suitai", "下16", "角すいの体積", "図形", function (r) {
    var sq = r.next() < 0.5, a = r.pick([3, 6, 9]), b = r.int(a + 1, 12), c = r.pick([4, 5, 7, 8, 10].filter(function (v) { return v !== a && v !== b; }));
    var base = sq ? a * b : a * b / 2, V = base * c / 3, nm = sq ? "四角すい" : "三角すい";
    return { fig: boxFig(b, a, c, { pyr: sq ? "sq" : "tri" }), text: "たて " + a + "cm・横 " + b + "cm・高さ " + c + "cm の直方体の頂点を結んで、赤い線の" + nm + "を作りました。体積は何cm³ですか。", ans: d2(V), steps: [
      S("角すいの体積の求め方は？", "底面積×高さ×1/3", ["底面積×高さ", "底面積×高さ÷2"], "すいの体積は、同じ底面と高さの柱の体積の 1/3。"),
      S("黄色の底面の面積は？", sq ? a + "×" + b + "＝" + base + "cm²" : a + "×" + b + "÷2＝" + base + "cm²", sq ? [a + "×" + b + "÷2＝" + d2(a * b / 2) + "cm²", a + "×" + c + "＝" + (a * c) + "cm²"] : [a + "×" + b + "＝" + (a * b) + "cm²", a + "×" + c + "÷2＝" + d2(a * c / 2) + "cm²"], sq ? "底面は長方形。" : "底面は長方形を半分にした直角三角形。"),
      S("高さはどの長さ？", c + "cm（底面に垂直な辺）", [b + "cm", a + "cm"], "底面に垂直な辺が高さ。黄色の面から、まっすぐ上にのびる辺。"),
      S("体積の式は？", base + "×" + c + "×1/3＝" + d2(V) + "cm³", [base + "×" + c + "＝" + (base * c) + "cm³", base + "×" + c + "÷2＝" + d2(base * c / 2) + "cm³"], "底面積×高さ×1/3。")
    ] };
  });
  // 下16 円すいの展開図：半径／母線＝中心角／360、側面積＝母線×半径×3.14
  T("ensui", "下16", "円すいの展開図（中心角・側面積）", "図形", function (r) {
    var cand = [];
    [6, 8, 9, 10, 12, 15, 18, 20].forEach(function (L) { for (var q = 1; q < L; q++) if ((360 * q) % L === 0) cand.push([L, q]); });
    var pr = r.pick(cand), L = pr[0], R = pr[1], deg = 360 * R / L;
    var arc = S("側面のおうぎ形の弧の長さは、どこの長さと同じ？", "底面の円周", ["母線", "底面の半径"], "組み立てると、おうぎ形の弧が底面の円周にぴったり重なる。");
    if (r.next() < 0.5) {
      return { fig: { kind: "conenet", bo: "母線 " + L + "cm", r: R + "cm", deg: deg }, text: "母線が " + L + "cm、底面の半径が " + R + "cm の円すいの展開図で、側面のおうぎ形の中心角は何度ですか。", ans: deg, steps: [arc,
        S("中心角／360 と同じものは？", "半径／母線（" + R + "/" + L + "）", ["母線／半径（" + L + "/" + R + "）", "半径／360（" + R + "/360）"], "半径／母線＝中心角／360（円すいの重要公式）。"),
        S("中心角の式は？", "360×" + R + "/" + L + "＝" + deg + "°", ["360×" + L + "/" + R + "", "180×" + R + "/" + L + "＝" + d2(180 * R / L) + "°"], "360 に 半径／母線 をかける。")] };
    }
    var m = L * R;
    return { fig: { kind: "conenet", bo: "母線 " + L + "cm", r: R + "cm", deg: deg, degl: "" }, text: "母線が " + L + "cm、底面の半径が " + R + "cm の円すいの側面積は何cm²ですか。円周率は3.14とします。", ans: d2(m * 3.14), steps: [arc,
      S("円すいの側面積の求め方は？", "母線×半径×3.14", ["母線×母線×3.14", "半径×半径×3.14"], "側面積＝母線×半径×3.14（円すいの重要公式）。"),
      S("側面積の式は？", L + "×" + R + "×3.14＝" + m + "×3.14＝" + d2(m * 3.14) + "cm²", [L + "×" + L + "×3.14＝" + d2(L * L * 3.14) + "cm²", R + "×" + R + "×3.14＝" + d2(R * R * 3.14) + "cm²"], "母線×半径×3.14。")] };
  });


  // ---------- 下期の円とおうぎ形（2026-12-21。留意点 下9・下3） ----------
  function fr(n, d) { var g = gcd(n, d); return (n / g) + "/" + (d / g); }
  // 下9 円周＝直径×3.14
  T("enshu", "下9", "円周の長さ", "図形", function (r) {
    var useR = r.next() < 0.6, rr = r.int(2, 12), d = useR ? rr * 2 : r.int(3, 20);
    var steps = [S("円周の求め方は？", "直径×3.14", ["半径×3.14", "半径×半径×3.14"], "円周＝直径×円周率（3.14）。")];
    if (useR) steps.push(S("直径は？", rr + "×2＝" + d + "cm", [rr + "÷2＝" + d2(rr / 2) + "cm", rr + "cm"], "直径＝半径×2。"));
    steps.push(S("円周の式は？", d + "×3.14＝" + d2(d * 3.14) + "cm", [(useR ? rr : d) + "×" + (useR ? rr : d) + "×3.14＝" + d2((useR ? rr * rr : d * d) * 3.14) + "cm²", (useR ? rr + "×3.14＝" + d2(rr * 3.14) : d + "÷2×3.14＝" + d2(d / 2 * 3.14)) + "cm"], "直径×3.14。"));
    return { fig: { kind: "circ", show: useR ? "r" : "d", lab: (useR ? rr : d) + "cm" }, text: (useR ? "半径" : "直径") + "が " + (useR ? rr : d) + "cm の円の円周の長さは何cmですか。円周率は3.14とします。", ans: d2(d * 3.14), steps: steps };
  });
  // 下9 円の面積＝半径×半径×3.14
  T("enmen", "下9", "円の面積", "図形", function (r) {
    var useD = r.next() < 0.5, rr = r.int(2, 10), d = rr * 2;
    var steps = [S("円の面積の求め方は？", "半径×半径×3.14", ["直径×3.14", "直径×直径×3.14"], "円の面積＝半径×半径×3.14。")];
    if (useD) steps.push(S("半径は？", d + "÷2＝" + rr + "cm", [d + "×2＝" + (d * 2) + "cm", d + "cm"], "半径＝直径÷2。"));
    steps.push(S("面積の式は？", rr + "×" + rr + "×3.14＝" + d2(rr * rr * 3.14) + "cm²", [d + "×3.14＝" + d2(d * 3.14) + "cm", (useD ? d + "×" + d + "×3.14＝" + d2(d * d * 3.14) : rr + "×2×3.14＝" + d2(d * 3.14)) + "cm²"], "半径×半径×3.14。"));
    return { fig: { kind: "circ", show: useD ? "d" : "r", lab: (useD ? d : rr) + "cm", area: true }, text: (useD ? "直径" : "半径") + "が " + (useD ? d : rr) + "cm の円の面積は何cm²ですか。円周率は3.14とします。", ans: d2(rr * rr * 3.14), steps: steps };
  });
  // 下9 おうぎ形：中心角／360 を約分して、円周や円の面積にかける。●×3.14 にまとめる
  T("ougi", "下9", "おうぎ形の弧の長さと面積", "図形", function (r) {
    var arc = r.next() < 0.5, cand = [];
    [45, 60, 72, 90, 120, 135, 144, 150, 180, 240, 270].forEach(function (deg) { [2, 3, 4, 5, 6, 8, 9, 10, 12].forEach(function (rr) {
      var g = gcd(deg, 360), n = deg / g, dd = 360 / g;
      if (arc ? (rr * 2 * n) % dd === 0 : (rr * rr * n) % dd === 0) cand.push([deg, rr]);
    }); });
    var pr = r.pick(cand), deg = pr[0], rr = pr[1], F = fr(deg, 360), g2 = gcd(deg, 360), n = deg / g2, dd = 360 / g2;
    var wrongF = [fr(Math.min(359, deg + 45), 360), fr(360 - deg === deg ? 90 : 360 - deg, 360)];
    var first = S("中心角／360 を約分すると？", deg + "/360＝" + F, wrongF.map(function (w) { return deg + "/360＝" + w; }), "360度に対する中心角の割合。" + deg + "/360 はすぐ約分できるようにしておく。");
    if (arc) {
      var m = rr * 2 * n / dd;
      return { fig: { kind: "ougi", r: rr + "cm", deg: deg, arc: true }, text: "半径 " + rr + "cm、中心角 " + deg + "° のおうぎ形の弧の長さは何cmですか。円周率は3.14とします。", ans: d2(m * 3.14), steps: [first,
        S("弧の長さの求め方は？", "半径×2×3.14×" + F, ["半径×半径×3.14×" + F, "半径×2×3.14"], "弧＝円周×中心角／360。円周＝半径×2×3.14。"),
        S("弧の長さの式は？", rr + "×2×3.14×" + F + "＝" + m + "×3.14＝" + d2(m * 3.14) + "cm", [rr + "×" + rr + "×3.14×" + F + "＝" + d2(rr * rr * n / dd * 3.14) + "cm", rr + "×2×3.14＝" + d2(rr * 2 * 3.14) + "cm"], "●×3.14 の形にまとめてから、最後に計算する。")] };
    }
    var m2 = rr * rr * n / dd;
    return { fig: { kind: "ougi", r: rr + "cm", deg: deg }, text: "半径 " + rr + "cm、中心角 " + deg + "° のおうぎ形の面積は何cm²ですか。円周率は3.14とします。", ans: d2(m2 * 3.14), steps: [first,
      S("おうぎ形の面積の求め方は？", "半径×半径×3.14×" + F, ["半径×2×3.14×" + F, "半径×半径×3.14"], "おうぎ形の面積＝円の面積×中心角／360。"),
      S("面積の式は？", rr + "×" + rr + "×3.14×" + F + "＝" + m2 + "×3.14＝" + d2(m2 * 3.14) + "cm²", [rr + "×2×3.14×" + F + "＝" + d2(rr * 2 * n / dd * 3.14) + "cm²", rr + "×" + rr + "×3.14＝" + d2(rr * rr * 3.14) + "cm²"], "●×3.14 の形にまとめてから、最後に計算する。")] };
  });
  // 下9 正方形の中の四分円2つの重なり（レンズ型）：四分円×2－正方形
  T("lens", "下9", "四分円2つの重なり（レンズ型）", "図形", function (r) {
    var a = r.pick([4, 6, 8, 10, 12, 20]), q = a * a / 4, sq = a * a, ans = d2(q * 2 * 3.14 - sq);
    return { fig: { kind: "lens", a: a + "cm" }, text: "1辺 " + a + "cm の正方形の中に、四分円を2つかきました。黄色の部分の面積は何cm²ですか。円周率は3.14とします。", ans: ans, steps: [
      S("どうやって求める？", "四分円2つ分－正方形", ["正方形－四分円1つ", "四分円2つ分＋正方形"], "四分円を2つたすと、黄色の部分が2回数えられる。そこから正方形をひくと、黄色の部分が1つ残る。"),
      S("四分円1つの面積は？", a + "×" + a + "×3.14×1/4＝" + q + "×3.14", [a + "×2×3.14×1/4＝" + (a / 2) + "×3.14", a + "×" + a + "×3.14＝" + sq + "×3.14"], "半径は正方形の1辺。円の面積×1/4。"),
      S("答えの式は？", q + "×3.14×2－" + a + "×" + a + "＝" + ans + "cm²", [q + "×3.14－" + a + "×" + a + "＝" + d2(q * 3.14 - sq) + "cm²", q + "×3.14×2＋" + a + "×" + a + "＝" + d2(q * 2 * 3.14 + sq) + "cm²"], "四分円×2－正方形。")
    ] };
  });
  // 下3 円の中の長さ：わかることを図に書きこむ。大円の直径＝中円の直径＋小円の直径
  T("en3", "下3", "円の中の長さ（3つの円）", "図形", function (r) {
    var R = r.int(5, 12), m = r.int(2, R - 2), s2 = R - m;
    return { fig: { kind: "en3", ratio: m / R, big: "半径 " + R + "cm", mid: "半径 " + m + "cm" }, text: "大中小3つの円があります。AC は大円の直径、AB は中円の直径、BC は小円の直径です。大円の半径は " + R + "cm、中円の半径は " + m + "cm です。小円の半径は何cmですか。", ans: s2, steps: [
      S("大円の直径 AC は？", R + "×2＝" + (R * 2) + "cm", [R + "cm", R + "÷2＝" + d2(R / 2) + "cm"], "わかることを図に書きこむ。直径＝半径×2。"),
      S("中円の直径 AB は？", m + "×2＝" + (m * 2) + "cm", [m + "cm", (R * 2 - m) + "cm"], "直径＝半径×2。"),
      S("小円の直径 BC は？", (R * 2) + "－" + (m * 2) + "＝" + (s2 * 2) + "cm", [(R * 2) + "＋" + (m * 2) + "＝" + (R * 2 + m * 2) + "cm", R + "－" + m + "＝" + s2 + "cm"], "大円の直径＝中円の直径＋小円の直径。"),
      S("小円の半径は？", (s2 * 2) + "÷2＝" + s2 + "cm", [(s2 * 2) + "cm", (s2 * 2) + "×2＝" + (s2 * 4) + "cm"], "半径＝直径÷2。")
    ] };
  });
  // 下3 半径2本の三角形は二等辺三角形：180－a×2 か (180－a)÷2
  T("nitohen", "下3", "円の中の二等辺三角形の角", "図形", function (r) {
    var mode = r.next() < 0.5, top = 2 * r.int(25, 65), base = (180 - top) / 2;
    var tapStep = S("角 " + (mode ? "OAB" : "OBA") + " と同じ大きさの角はどこ？図の角をタップ", mode ? "角OBA" : "角OAB", ["角AOB", mode ? "角OAB" : "角OBA"], "OA と OB が半径で等しいので、二等辺三角形。等しい辺の向かい（下の2つ）の角が等しい。");
    tapStep.tap = true;
    var figT = { kind: "nito", deg: top, top: "", base: "", tap: true };
    var first = S("三角形 OAB は何三角形？", "二等辺三角形（OA と OB は半径）", ["正三角形", "直角三角形"], "円の中心と円の上の2点を結ぶと、2つの辺が半径。半径を2つの辺とする三角形は二等辺三角形。");
    tapStep.f = figT;
    var given = mode ? { kind: "nito", deg: top, top: "ア", base: base + "°" } : { kind: "nito", deg: top, top: top + "°", base: "ア" };
    first.f = given;
    if (mode) {
      return { fig: given, figAt: 2, text: "O は円の中心です。角 OAB が " + base + "° のとき、角ア（角 AOB）は何度ですか。", ans: top, steps: [first, tapStep,
        S("角アの式は？", "180－" + base + "×2＝" + top + "°", ["(180－" + base + ")÷2＝" + d2((180 - base) / 2) + "°", "180－" + base + "＝" + (180 - base) + "°"], "三角形の角の和は180°。等しい2つの角をひく。")] };
    }
    return { fig: given, figAt: 2, text: "O は円の中心です。角 AOB が " + top + "° のとき、角ア（角 OAB）は何度ですか。", ans: base, steps: [first, tapStep,
      S("角アの式は？", "(180－" + top + ")÷2＝" + base + "°", ["180－" + top + "×2", "180－" + top + "＝" + (180 - top) + "°"], "180°から角 AOB をひいて、のこりを等しい2つの角で分ける。")] };
  });


  // ---------- 下期の角（2026-12-21。留意点 下3・下8） ----------
  var KAKU = { 3: "三角形", 4: "四角形", 5: "五角形", 6: "六角形", 7: "七角形", 8: "八角形", 9: "九角形", 10: "十角形", 12: "十二角形", 15: "十五角形", 18: "十八角形", 20: "二十角形" };
  // 下3 正五角形・正六角形の角：中心角 360÷N → 二等辺三角形の底角 → 内角
  T("seigo", "下3", "円と正五角形・正六角形の角", "図形", function (r) {
    var n = r.pick([5, 5, 6]), c = 360 / n, b = (180 - c) / 2, inner = b * 2, nm = "正" + KAKU[n];
    return { fig: { kind: "rpoly", n: n, mode: "center", notes: ["中心と頂点を結ぶと", "合同な二等辺三角形", "が " + n + " こ"] }, text: "円の中に" + nm + "をかき、中心と頂点を結びました。" + nm + "の1つの内角（角イ×2）は何度ですか。", ans: inner, steps: [
      S(nm + "は、合同な二等辺三角形がいくつ集まった形？", n + "こ", [(n - 2) + "こ", (n * 2) + "こ"], nm + "は、中心と頂点を結ぶと、合同な二等辺三角形 " + n + " こでできている（中心と頂点を結ぶ線は半径）。"),
      S("中心の角アの式は？", "360÷" + n + "＝" + c + "°", ["180÷" + n + "＝" + d2(180 / n) + "°", "360÷" + (n - 2) + "＝" + d2(360 / (n - 2)) + "°"], "中心のまわりは360°。" + n + " こで同じに分ける。"),
      S("角イ（二等辺三角形の下の角）の式は？", "(180－" + c + ")÷2＝" + b + "°", ["180－" + c + "×2＝" + (180 - c * 2) + "°", "180－" + c + "＝" + (180 - c) + "°"], "二等辺三角形の下の2つの角は等しい。180°から角アをひいて2で分ける。"),
      S("1つの内角の式は？", b + "×2＝" + inner + "°", [b + "°", b + "×" + n + "＝" + (b * n) + "°"], "内角は、となりの二等辺三角形の角イ2つ分。" + (n === 5 ? "正五角形の1つの内角＝108° は覚えておく。" : "正六角形の1つの内角＝120°。"))
    ] };
  });
  // 下8 対角線の本数：1つの頂点から N－3 本 → ×N → 2本ずつ重なるので ÷2
  T("taikaku", "下8", "多角形の対角線の本数", "図形", function (r) {
    var n = r.pick([5, 6, 7, 8, 9, 10, 12]), one = n - 3, ans = one * n / 2, nm = KAKU[n];
    return { fig: { kind: "rpoly", n: n <= 10 ? n : 6, mode: "diag", notes: n <= 10 ? ["赤い点から引く", "自分と両どなりには", "引けない"] : ["例：六角形", "自分と両どなりには", "引けない"] }, text: nm + "の対角線は全部で何本ですか。", ans: ans, steps: [
      S("1つの頂点から引ける対角線は？", n + "－3＝" + one + "本", [n + "－2＝" + (n - 2) + "本", n + "－1＝" + (n - 1) + "本"], "自分と両どなりの3つの頂点には引けないので、N－3 本。"),
      S("どの頂点からも引くと、のべで？", one + "×" + n + "＝" + (one * n) + "本", [one + "×" + (n - 3) + "＝" + (one * (n - 3)) + "本", one + "＋" + n + "＝" + (one + n) + "本"], "頂点は " + n + " こ。どの頂点からも " + one + " 本ずつ。"),
      S("答えの式は？", (one * n) + "÷2＝" + ans + "本", [(one * n) + "本", (one * n) + "÷3"], "ほかの頂点から引いた線と、2本ずつ重なっている。公式は (N－3)×N÷2。")
    ] };
  });
  // 下8 内角の和＝180×(N－2)、正多角形の1つの内角は外角（360÷N）から
  T("naikaku", "下8", "多角形の内角の和・正多角形の1つの角", "図形", function (r) {
    if (r.next() < 0.5) {
      var n = r.pick([5, 6, 7, 8, 9, 10, 12]), nm = KAKU[n];
      return { fig: { kind: "rpoly", n: n <= 10 ? n : 6, mode: "tri", notes: [n <= 10 ? "1つの頂点から" : "例：六角形", "対角線を引くと", "三角形に分かれる"] }, text: nm + "の内角の和は何度ですか。", ans: 180 * (n - 2), steps: [
        S("1つの頂点から対角線を引くと、三角形はいくつ？", n + "－2＝" + (n - 2) + "こ", [n + "－3＝" + (n - 3) + "こ", n + "こ"], "N角形は N－2 この三角形に分けられる（対角線の本数 N－3 より1つ多い）。"),
        S("内角の和の式は？", "180×" + (n - 2) + "＝" + (180 * (n - 2)) + "°", ["180×" + n + "＝" + (180 * n) + "°", "360×" + (n - 2) + "＝" + (360 * (n - 2)) + "°"], "三角形の内角の和は180°。三角形の数だけかける。")
      ] };
    }
    var m = r.pick([5, 6, 8, 9, 10, 12, 15, 18, 20]), ex = 360 / m, nm2 = "正" + KAKU[m];
    return { fig: { kind: "rpoly", n: m <= 10 ? m : 6, mode: "ext", notes: (m <= 10 ? [] : ["例：六角形"]).concat(["内角＋外角＝180°", "外角の和は", "いつも360°"]) }, text: nm2 + "の1つの内角は何度ですか。", ans: 180 - ex, steps: [
      S("多角形の外角の和は？", "いつも360°", ["180×(N－2)", "180°"], "どんな多角形でも、外角の和は360°。正多角形の1つの角は、外角から考える方を先にする。"),
      S("1つの外角の式は？", "360÷" + m + "＝" + ex + "°", ["180÷" + m + "＝" + d2(180 / m) + "°", "180×" + (m - 2) + "÷" + m], "正多角形は、外角がみんな同じ大きさ。"),
      S("1つの内角の式は？", "180－" + ex + "＝" + (180 - ex) + "°", ["360－" + ex + "＝" + (360 - ex) + "°", ex + "×2＝" + (ex * 2) + "°"], "内角＋外角＝180°。")
    ] };
  });
  // 下8 30度の三角形の面積：頂点から直角に線を引く → 正三角形の半分 → 高さ＝斜めの辺÷2
  T("sanju", "下8", "30度の角がある三角形の面積", "図形", function (r) {
    var p = r.int(4, 14), q = 2 * r.int(2, 8), h = q / 2;
    return { fig: { kind: "t30", p: p + "cm", q: q + "cm" }, text: "角 B が 30° の三角形 ABC で、AB＝" + q + "cm、BC＝" + p + "cm です。面積は何cm²ですか。", ans: d2(p * h / 2), steps: [
      S("高さを作るには？", "A から BC に直角に線を引く", ["A と BC のまん中を結ぶ", "B から AC に線を引く"], "底辺を BC にして、頂点 A から直角に線を引く（高さ）。", { kind: "t30", p: p + "cm", q: q + "cm", h: true }),
      S("できた三角形 ABD は？", "正三角形を半分にした形", ["二等辺三角形", "正方形を半分にした形"], "30°・60°・90° の三角形は、正三角形を半分にした形。だから AD は AB の半分。", { kind: "t30", p: p + "cm", q: q + "cm", h: true }),
      S("高さ AD は？", q + "÷2＝" + h + "cm", [q + "cm", q + "×2＝" + (q * 2) + "cm"], "高さ＝AB の半分。"),
      S("面積の式は？", p + "×" + h + "÷2＝" + d2(p * h / 2) + "cm²", [p + "×" + q + "÷2＝" + d2(p * q / 2) + "cm²", p + "×" + h + "＝" + (p * h) + "cm²"], "底辺×高さ÷2。")
    ] };
  });

  var byType = {};
  TYPES.forEach(function (t) { byType[t.id] = t; });
  var KAI_ORDER = function (k) { var m = /(上|下)(\d+)/.exec(k); return m ? (m[1] === "下" ? 100 : 0) + Number(m[2]) : 999; };

  // 1問を作る：選択肢をまぜて、同じ文字をのぞく
  function make(typeId, seed) {
    var t = byType[typeId];
    if (!t) return null;
    var r = rng(seed), g = t.gen(r);
    if (g.fig) { var at = g.figAt || 0; if (g.steps[at] && !g.steps[at].f) g.steps[at].f = g.fig; }
    var steps = g.steps.map(function (s) {
      var seen = {}, opts = [];
      [s.a].concat(s.w).forEach(function (o) { if (o && !seen[o]) { seen[o] = true; opts.push(o); } });
      return { p: s.p, a: s.a, opts: r.shuffle(opts), h: s.h, f: s.f, tap: !!s.tap };
    });
    return { id: PREFIX + typeId, kiso: true, type: typeId, subject: "math", name: t.name, kai: t.kai, field: t.field, text: g.text, ans: g.ans, steps: steps };
  }

  // ---------- 出す順 ----------
  function isKiso(r) { return !!(r && String(r.qid || "").indexOf(PREFIX) === 0); }
  function typeOf(qid) { return String(qid || "").slice(PREFIX.length); }
  function daysBetween(a, b) { return Math.round((new Date(b.replace(/-/g, "/")) - new Date(a.replace(/-/g, "/"))) / 86400000); }
  // 型ごとの今の様子：{ n, ok, wrong, idk, slow, last, lastOk, streak（日をまたいで続けて正解した回数）, grad }
  function states(records) {
    var st = {};
    (records || []).filter(isKiso).slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (String(a.answeredAt) < String(b.answeredAt) ? -1 : 1);
    }).forEach(function (r) {
      var id = typeOf(r.qid), s = st[id] || (st[id] = { n: 0, ok: 0, wrong: 0, idk: 0, slow: 0, last: "", lastOk: false, streak: 0, streakDay: "", grad: false });
      var parts = Array.isArray(r.parts) ? r.parts : [];
      var ms = 0, nstep = 0;
      parts.forEach(function (p) { if (p && p.ms) { ms += Number(p.ms) || 0; nstep++; } if (p && p.idk) s.idk++; });
      s.n++; s.last = r.date; s.lastOk = !!r.correct;
      if (nstep && ms / nstep > SLOW_MS) s.slow++;
      if (r.correct) {
        s.ok++;
        if (s.streakDay !== r.date) { s.streak++; s.streakDay = r.date; }
        if (s.streak >= STREAK) s.grad = true;
      } else { s.wrong++; s.streak = 0; s.streakDay = ""; s.grad = false; }
    });
    return st;
  }
  function wOf(weights, t) {
    var w = weights || {}, ty = w.types || {}, fi = w.fields || {};
    return (Number(ty[t.id]) || 0) + (Number(fi[t.field]) || 0);
  }
  // 苦手度の点（大きいほど先に出す）と、その理由
  function score(t, s, weights, today) {
    var why = [], v = 0, tw = wOf(weights, t);
    if (tw) { v += tw; why.push("テストで×"); }
    if (s) {
      var wr = s.wrong / Math.max(1, s.n);
      if (wr) { v += wr * 4; }
      if (!s.lastOk) { v += 3; why.push("前回×"); }
      if (s.idk) { v += Math.min(2, s.idk * 0.5); why.push("わからない"); }
      if (s.slow) { v += Math.min(2, s.slow * 0.7); why.push("時間がかかった"); }
      v -= s.streak * 1.5;
      var gap = daysBetween(s.last, today);
      v += Math.min(3, gap / 7);
      if (gap >= 7) why.push(gap + "日ぶり");
    }
    return { v: Math.round(v * 10) / 10, why: why };
  }
  // 次に出してよい日か
  function due(s, today) {
    if (!s) return true;
    if (s.last >= today) return false;
    var gap = daysBetween(s.last, today);
    if (!s.lastOk) return gap >= 1;
    if (s.grad) return gap >= GRAD_CHECK;
    return gap >= GAPS[Math.min(s.streak, GAPS.length - 1)];
  }
  // その日の分：{ list: [{ q, why, typeId }], doneToday, left（まだ解いていない型の数）, all（型ごとの { t, s, score, due }） }
  function plan(records, today, daily, weights) {
    var recs = (records || []).filter(isKiso);
    var st = states(recs.filter(function (r) { return r.date < today; }));
    var doneIds = {}, doneToday = 0;
    recs.forEach(function (r) { if (r.date === today) { doneIds[typeOf(r.qid)] = true; doneToday++; } });
    var room = Math.max(0, (daily == null ? DAILY : daily) - doneToday);
    var all = TYPES.map(function (t) { var s = st[t.id]; return { t: t, s: s, sc: score(t, s, weights, today), due: !doneIds[t.id] && due(s, today) }; });
    var avail = all.filter(function (x) { return x.due; });
    var retry = avail.filter(function (x) { return x.s && !x.s.lastOk; }).sort(function (a, b) { return b.sc.v - a.sc.v; });
    var fresh = avail.filter(function (x) { return !x.s; }).sort(function (a, b) { return (b.sc.v - a.sc.v) || (KAI_ORDER(a.t.kai) - KAI_ORDER(b.t.kai)); });
    var seen = avail.filter(function (x) { return x.s && x.s.lastOk; }).sort(function (a, b) { return b.sc.v - a.sc.v; });
    var picked = [], fieldN = {};
    function take(list, max, why, strict) {
      var n = 0;
      for (var i = 0; i < list.length && n < max && picked.length < room; i++) {
        var x = list[i];
        if (x.taken) continue;
        if (strict && (fieldN[x.t.field] || 0) >= FIELD_CAP) continue;
        x.taken = true; n++;
        fieldN[x.t.field] = (fieldN[x.t.field] || 0) + 1;
        picked.push({ x: x, why: why });
      }
    }
    take(retry, RETRY_MAX, "retry", false);
    if (fresh.length) {
      take(seen, WEAK_SLOTS, "weak", true);
      take(fresh, room, "new", true);
      take(fresh, room, "new", false);
    }
    take(seen, room, "weak", true);
    take(seen, room, "weak", false);
    var nth = {};
    recs.forEach(function (r) { var k = typeOf(r.qid); nth[k] = (nth[k] || 0) + 1; });
    var list = picked.map(function (p) {
      var id = p.x.t.id, q = make(id, hash(id + "|" + today + "|" + (nth[id] || 0)));
      q.whyText = p.why === "new" ? "まだ解いていない型" + (p.x.sc.why.length ? "（" + p.x.sc.why.join("・") + "）" : "") :
        p.why === "retry" ? "前にまちがえた型（数を変えてもう1回）" : (p.x.s && p.x.s.grad ? "卒業した型のたしかめ" : "練習中の型") + (p.x.sc.why.length ? "（" + p.x.sc.why.join("・") + "）" : "");
      return { q: q, why: p.why === "new" ? "new" : p.why === "retry" ? "retry" : "check", typeId: id };
    });
    return { list: list, doneToday: doneToday, left: TYPES.filter(function (t) { return !st[t.id] && !doneIds[t.id]; }).length, all: all, total: TYPES.length };
  }
  // 型ごとのまとめ（保護者画面）
  function report(records, today, weights) {
    var st = states(records);
    return TYPES.map(function (t) {
      var s = st[t.id], sc = score(t, s, weights, today);
      var kind = !s ? "まだ" : s.grad ? "卒業" : !s.lastOk ? "苦手" : "練習中";
      return { id: t.id, kai: t.kai, name: t.name, field: t.field, kind: kind, n: s ? s.n : 0, ok: s ? s.ok : 0, streak: s ? s.streak : 0, last: s ? s.last : "", score: sc.v, why: sc.why };
    }).sort(function (a, b) { return b.score - a.score || (KAI_ORDER(a.kai) - KAI_ORDER(b.kai)); });
  }

  // ---------- 解く画面（1ステップずつ選ぶ） ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // holder に問題文、ansRoot にステップ。opts.onFinish({ correct, input, parts })
  // 図は js/game/kisofig.js（塾の留意点と同じ形の図）
  function figure(f) { return window.KisoFig ? KisoFig.draw(f) : null; }

  function render(holder, ansRoot, q, opts) {
    opts = opts || {};
    holder.textContent = ""; ansRoot.textContent = "";
    var head = el("div", "kiso-head");
    head.appendChild(el("span", "kiso-tag", "基礎トレ・" + q.kai + "　" + q.name));
    if (q.whyText) head.appendChild(el("span", "kiso-why", q.whyText));
    holder.appendChild(head);
    holder.appendChild(el("p", "kiso-text", q.text));
    holder.appendChild(el("p", "kiso-note", "答えの数は出さなくてよい。考え方を1つずつ選ぼう（計算は紙でやってもよい）。"));
    var list = el("ol", "kiso-steps"); ansRoot.appendChild(list);
    var parts = [], i = 0, allOk = true, t0 = Date.now();
    function step() {
      if (i >= q.steps.length) return finish();
      var s = q.steps[i], li = el("li", "kiso-step"); list.appendChild(li);
      li.appendChild(el("p", "kiso-p", s.p));
      var fg = null;
      if (s.f) { fg = figure(s.f); if (fg) li.appendChild(fg); }
      var row = el("div", "dq-row kiso-opts"); li.appendChild(row);
      var start = Date.now(), done = false, btns = [];
      function pick(o, idk) {
        if (done) return; done = true;
        var ok = !idk && o === s.a, ms = Date.now() - start;
        btns.forEach(function (b) {
          b.disabled = true;
          if (b.dataset.v === s.a) b.classList.add("kiso-right");
          else if (b.dataset.v === o) b.classList.add("kiso-wrong");
        });
        parts.push({ label: String(i + 1), ok: ok, pick: idk ? "わからない" : o, ms: ms, idk: !!idk });
        if (!ok) {
          allOk = false;
          li.appendChild(el("p", "dq-mark ng", idk ? "答えは「" + s.a + "」" : "× 答えは「" + s.a + "」"));
          if (s.h) li.appendChild(el("p", "kiso-hint", "手順：" + s.h));
          var nx = el("button", "dq-btn small", i + 1 < q.steps.length ? "わかった。次のステップへ" : "わかった"); nx.type = "button";
          nx.addEventListener("click", function () { nx.disabled = true; i++; step(); });
          li.appendChild(nx);
          try { Sound.play("wrong"); } catch (e) { /* そのまま */ }
        } else {
          li.appendChild(el("p", "dq-mark ok", "○"));
          i++; setTimeout(step, 250);
        }
      }
      if (s.tap && fg) {   // 図の上をタップして答える（角など。2026-12-21）
        var taps = fg.querySelectorAll("[data-v]");
        for (var ti = 0; ti < taps.length; ti++) (function (g) {
          var v = g.getAttribute("data-v");
          g.addEventListener("click", function () { pick(v, false); });
          btns.push({ dataset: { v: v }, classList: g.classList, set disabled(x) { /* 図は押せないようにしない（done で止まる） */ } });
        })(taps[ti]);
      } else {
        s.opts.forEach(function (o) {
          var b = el("button", "dq-opt kiso-opt", o); b.type = "button"; b.dataset.v = o;
          b.addEventListener("click", function () { pick(o, false); });
          row.appendChild(b); btns.push(b);
        });
      }
      var idk = el("button", "dq-btn ghost small kiso-idk", "わからない"); idk.type = "button";
      idk.addEventListener("click", function () { pick("", true); });
      row.appendChild(idk); btns.push(idk);
      try { li.scrollIntoView({ block: "nearest" }); } catch (e) { /* そのまま */ }
    }
    function finish() {
      var ng = parts.filter(function (p) { return !p.ok; }).map(function (p) { return p.label; });
      ansRoot.appendChild(el("p", "kiso-result " + (allOk ? "ok" : "ng"), allOk ? "全部のステップができた！" : "ステップ " + ng.join("・") + " をまちがえた。次の日に、数を変えてもう1回出る。"));
      if (opts.onFinish) opts.onFinish({ correct: allOk, input: q.name + "：" + (allOk ? "全部○" : "×のステップ " + ng.join("・")) + "（" + Math.round((Date.now() - t0) / 1000) + "秒）", parts: parts });
    }
    step();
  }

  return { TYPES: TYPES, make: make, plan: plan, states: states, report: report, render: render, isKiso: isKiso, DAILY: DAILY, PREFIX: PREFIX, score: score };
})();
if (typeof module !== "undefined") module.exports = Kiso;
