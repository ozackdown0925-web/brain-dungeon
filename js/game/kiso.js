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
      return { text: a + "－□×" + b + "＝" + c + "　□にあてはまる数を求めなさい。", ans: x, steps: [
        S("左の式で、最後にする計算は？", "ひき算", ["かけ算", "わり算"], "計算の順序を考えてトーナメントを書く。かけ算（□×" + b + "）が先なので、最後はひき算（" + a + "から □×" + b + " をひく）。"),
        S("「□×" + b + "」の答えを○とすると、" + a + "－○＝" + c + "。○は？", a + "－" + c + "＝" + (a - c), [a + "＋" + c + "＝" + (a + c), c + "－" + a], "○＝" + a + "－" + c + "。ひかれる数－答え＝ひく数。"),
        S("□は？", (a - c) + "÷" + b + "＝" + x, [(a - c) + "×" + b + "＝" + ((a - c) * b), (a - c) + "－" + b + "＝" + (a - c - b)], "□×" + b + "＝" + (a - c) + " なので □＝" + (a - c) + "÷" + b + "。")
      ] };
    }
    var p = r.int(2, 9), y = r.int(2, 6), d = (x + p) * y;
    return { text: "(□＋" + p + ")×" + y + "＝" + d + "　□にあてはまる数を求めなさい。", ans: x, steps: [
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
    return { text: text, ans: ans, steps: steps };
  });

  // 上12 植木算：植木算の認識 → どのパターンか見分ける → 間の数と木の数に気をつける
  var PAT = ["両はしに植える（木＝間＋1）", "両はしに植えない（木＝間－1）", "まるく植える（木＝間）"];
  function ueki(r, pat) {
    var x = r.pick([4, 5, 6, 8, 10, 12, 15, 20, 25]), gaps = r.int(6, 24), L = x * gaps;
    var trees = pat === 0 ? gaps + 1 : pat === 1 ? gaps - 1 : gaps;
    var place = pat === 2 ? "池のまわり（1周 " + L + "m）" : pat === 0 ? "まっすぐな道（はしからはしまで " + L + "m、両はしにも植える）" : "2つのバス停のあいだ " + L + "m（バス停には植えない）";
    var mode = r.int(0, 2), steps = [S("どのパターン？", PAT[pat], PAT.filter(function (p, i) { return i !== pat; }), "まっすぐ・両はしに植える／植えない、まるく植える、のどれかを見分ける。")];
    var rel = pat === 0 ? "木の数＝間の数＋1" : pat === 1 ? "木の数＝間の数－1" : "木の数＝間の数";
    if (mode === 0) {   // 木の数を求める
      steps.push(S("間の数は？", L + "÷" + x + "＝" + gaps + "（か所）", [L + "×" + x, L + "÷" + x + "＋1＝" + (gaps + 1) + "（か所）"], "道のり÷間かく＝間の数。"));
      steps.push(S("木の数は？", trees + "本", [gaps - 1, gaps, gaps + 1].filter(function (v) { return v !== trees; }).map(function (v) { return v + "本"; }), rel + "。"));
      return { text: place + "に、" + x + "m おきに木を植えます。木は何本いりますか。", ans: trees, steps: steps };
    }
    if (mode === 1) {   // 長さを求める
      var pl = pat === 2 ? "池のまわり" : pat === 0 ? "まっすぐな道（両はしにも植える）" : "2つのバス停のあいだ（バス停には植えない）";
      steps.push(S("間の数は？", gaps + "か所", [(gaps + 1) + "か所", (gaps - 1) + "か所"], rel + "。木が" + trees + "本なら間は" + gaps + "か所。"));
      steps.push(S("長さの式は？", x + "×" + gaps + "＝" + L + "m", [x + "×" + trees + "＝" + (x * trees) + "m", trees + "÷" + x], "間かく×間の数。"));
      return { text: pl + "に、" + trees + " 本の木を " + x + "m おきに植えました。" + (pat === 2 ? "池のまわりの長さ" : "はしからはしまで") + "は何mですか。", ans: L, steps: steps };
    }
    steps.push(S("間の数は？", gaps + "か所", [(gaps + 1) + "か所", (gaps - 1) + "か所"], rel + "。木が" + trees + "本なら間は" + gaps + "か所。"));
    steps.push(S("間かくの式は？", L + "÷" + gaps + "＝" + x + "m", [L + "÷" + trees, L + "×" + gaps], "長さ÷間の数。"));
    return { text: place + "に、" + trees + " 本の木を同じ間かくで植えました。間かくは何mですか。", ans: x, steps: steps };
  }
  T("ueki1", "上12", "植木算（両はしに植える）", "規則性", function (r) { return ueki(r, 0); });
  T("ueki2", "上12", "植木算（両はしに植えない）", "規則性", function (r) { return ueki(r, 1); });
  T("ueki3", "上12", "植木算（まるく植える）", "規則性", function (r) { return ueki(r, 2); });
  T("uekiban", "上12", "植木算（番号の旗のきょり）", "規則性", function (r) {
    var x = r.pick([3, 4, 5, 6, 8, 9, 10]), a = r.int(2, 15), b = a + r.int(5, 25), g = b - a;
    return { text: "まっすぐな道に、1番から順に番号のついた旗が " + x + "m おきに立っています。" + a + "番の旗と " + b + "番の旗は何mはなれていますか。", ans: g * x, steps: [
      S(a + "番から" + b + "番まで、間の数は？", b + "－" + a + "＝" + g + "（か所）", [b + "－" + a + "＋1＝" + (g + 1) + "（か所）", b + "－" + a + "－1＝" + (g - 1) + "（か所）"], "間の数だけ番号も増える。" + a + "番→" + b + "番で " + g + " 増えたので、間は " + g + " か所。"),
      S("きょりの式は？", x + "×" + g + "＝" + (x * g) + "m", [x + "×" + (g + 1) + "＝" + (x * (g + 1)) + "m", x + "×" + b + "＝" + (x * b) + "m"], "間かく×間の数。")
    ] };
  });
  T("norishiro", "上12", "植木算（テープとのりしろ）", "規則性", function (r) {
    var t = r.int(6, 15), n = r.int(5, 14), o = r.int(1, Math.min(4, t - 2)), tot = t * n - o * (n - 1);
    return { text: "長さ " + t + "cm のテープを、のりしろを " + o + "cm にして " + n + " 本まっすぐにつなぎます。全体の長さは何cmですか。", ans: tot, steps: [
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
    return { text: "あるきまりで数をならべます。" + seq + "，……　左から " + N + " 番目の数はいくつですか。", ans: v, steps: [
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
    return { text: "あるきまりで ○ と ● を " + N + " 個ならべました。" + p + p + p + "……　● は全部で何個ありますか。", ans: ans, steps: [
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
    return { text: "あるきまりで数をならべます。" + p.concat(p).join("，") + "，……　左から " + N + " 番目までの数をすべて加えると、いくつですか。", ans: ans, steps: [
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
    return { text: "ある年の " + m1 + "月" + d1 + "日は " + WD[w1] + "曜日です。この年の " + m2 + "月" + d2 + "日は何曜日ですか。", ans: WD[w2], steps: [
      S(m1 + "月" + d1 + "日を1日目とすると、" + m2 + "月" + d2 + "日は何日目？", days + "日目", [(days - 1) + "日目", (days + 1) + "日目"],
        "当日から数える（〜日目・〜日間は当日をふくむ）。" + m1 + "月は " + MD[m1 - 1] + "－" + (d1 - 1) + "＝" + (MD[m1 - 1] - d1 + 1) + " 日間（" + MD[m1 - 1] + "日間から" + (d1 - 1) + "日間をひく）。"),
      S(days + "÷7 は？", q + "週あまり" + m, [(q + 1) + "週あまり" + m, q + "週あまり" + ((m + 1) % 7)], "曜日は7日の周期。7でわる。"),
      S("何曜日？", WD[w2] + "曜日", [WD[(w2 + 1) % 7] + "曜日", WD[(w2 + 6) % 7] + "曜日"], "1週目を「" + WD[w1] + WD[(w1 + 1) % 7] + WD[(w1 + 2) % 7] + "…」と長方形にかく。" + (m ? "あまり" + m + "は左から" + m + "番目" : "あまり0は週のさいご") + "＝" + WD[w2] + "曜日。")
    ] };
  });

  // 上14 等差数列：公式暗記より考えさせる（植木算を使う）
  T("tousan", "上14", "等差数列（○番目の数）", "規則性", function (r) {
    var a = r.int(1, 12), d = r.int(2, 9), N = r.int(10, 40), v = a + d * (N - 1);
    return { text: "あるきまりで数をならべます。" + [a, a + d, a + 2 * d, a + 3 * d, a + 4 * d].join("，") + "，……　左から " + N + " 番目の数はいくつですか。", ans: v, steps: [
      S("いくつずつ増えている？", d + "ずつ", [(d + 1) + "ずつ", a + "ずつ"], "となりどうしの差を見る。"),
      S("はじめの" + a + "に、＋" + d + "を何回する？", (N - 1) + "回", [N + "回", (N + 1) + "回"], N + "番目まで、間の数は " + N + "－1（植木算と同じ）。"),
      S("答えの式は？", a + "＋" + d + "×" + (N - 1) + "＝" + v, [a + "＋" + d + "×" + N + "＝" + (a + d * N), d + "×" + N + "＝" + (d * N)], "はじめの数＋増える数×（N－1）。")
    ] };
  });
  T("tousaban", "上14", "等差数列（何番目か）", "規則性", function (r) {
    var a = r.int(1, 12), d = r.int(2, 9), k = r.int(10, 35), v = a + d * k;
    return { text: "あるきまりで数をならべます。" + [a, a + d, a + 2 * d, a + 3 * d].join("，") + "，……　" + v + " は左から何番目ですか。", ans: k + 1, steps: [
      S("最初の数から、いくつ増えた？", v + "－" + a + "＝" + (v - a), [v + "＋" + a + "＝" + (v + a), String(v)], "①最初の数から最後の数まで、いくつ増えたかを見つける。"),
      S("何回増えた？", (v - a) + "÷" + d + "＝" + k + "（回）", [(v - a) + "÷" + a, (v - a) + "×" + d], "②1回に" + d + "ずつ増えるので、" + (v - a) + "÷" + d + "。"),
      S("何番目？", k + "＋1＝" + (k + 1) + "番目", [k + "番目", k + "－1＝" + (k - 1) + "番目"], "③増えた回数は間の数なので、＋1する。")
    ] };
  });
  T("tousawa", "上14", "等差数列の和", "規則性", function (r) {
    var a = r.int(1, 10), d = r.int(2, 6), N = r.int(8, 30), last = a + d * (N - 1), sum = (a + last) * N / 2;
    return { text: "あるきまりで数を " + N + " 個ならべます。" + [a, a + d, a + 2 * d, a + 3 * d].join("，") + "，……　ならべた数をすべて加えると、いくつですか。", ans: sum, steps: [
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
    return { text: n + " の約数は何個ありますか。", ans: ds.length, steps: [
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
    return { text: L + " から " + H + " までの整数の中に、" + k + " の倍数は何個ありますか。", ans: ans, steps: [
      S("1から" + H + "までに何個？", H + "÷" + k + "＝" + amari(H, k) + " → " + cH + "個", [(cH + 1) + "個", Math.round(H / k * 10) / 10 + "個"], "1〜N の中の倍数の個数＝N÷□ の商。"),
      S("ひくのは、1からいくつまでの個数？", "1から" + (L - 1) + "まで", ["1から" + L + "まで", "1から" + (L + 1) + "まで"], L + " はふくむので、ひくのは " + L + " の1つ前（" + (L - 1) + "）まで。"),
      S("答えの式は？", cH + "－" + cL + "＝" + ans, [cH + "－" + Math.floor(L / k) + "＝" + (cH - Math.floor(L / k)), cH + "＋" + cL], (L - 1) + "÷" + k + "＝" + amari(L - 1, k) + " → " + cL + "個。")
    ] };
  });
  // 上17 公倍数（バス）：最小公倍数ごとに同時。N回目は 最小公倍数×(N－1)
  T("bus", "上17", "公倍数の文章題（バスが同時に出る）", "数の性質", function (r) {
    var pairs = [[6, 8], [8, 10], [6, 10], [12, 16], [9, 12], [10, 15], [12, 18], [8, 12]], p = r.pick(pairs), a = p[0], b = p[1], l = lcm(a, b), N = r.int(3, 5), start = r.pick([7, 8]) * 60;
    var after = l * (N - 1);
    return { text: "駅からAとBの2つのバスが出ています。どちらも始発は " + hm(start) + " で、Aは " + a + " 分ごと、Bは " + b + " 分ごとに出ます。始発を1回目として、" + N + " 回目に同時に出るのは何時何分ですか。", ans: hm(start + after), steps: [
      S("同時に出るのは何分ごと？", l + "分ごと（" + a + "と" + b + "の最小公倍数）", [(a * b) + "分ごと（" + a + "×" + b + "）", (a + b) + "分ごと（" + a + "＋" + b + "）"].filter(function (v) { return v.indexOf(l + "分ごと") !== 0; }), "公倍数は最小公倍数の倍数。連除法で最小公倍数。"),
      S(N + "回目は始発の何分後？", l + "×" + (N - 1) + "＝" + after + "分後", [l + "×" + N + "＝" + (l * N) + "分後", l + "×" + (N + 1) + "＝" + (l * (N + 1)) + "分後"], "始発が1回目なので、" + N + "回目まで間は " + N + "－1。"),
      S("何時何分？", hm(start + after), [hm(start + l * N), hm(start + after - 10)], after + "分＝" + Math.floor(after / 60) + "時間" + (after % 60) + "分。")
    ] };
  });
  // 上17 ベン図：どちらでもわり切れない数
  T("venn", "上17", "倍数とベン図（どちらでもわり切れない）", "数の性質", function (r) {
    var p = r.pick([[4, 6], [6, 9], [6, 15], [4, 10], [6, 8], [9, 12]]), a = p[0], b = p[1], N = r.pick([50, 60, 80, 100, 120]), l = lcm(a, b);
    var ca = Math.floor(N / a), cb = Math.floor(N / b), cab = Math.floor(N / l), any = ca + cb - cab, ans = N - any;
    return { text: "1 から " + N + " までの整数のうち、" + a + " でも " + b + " でもわり切れない数は何個ありますか。", ans: ans, steps: [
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
    return { text: text, ans: ans, steps: [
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

  var byType = {};
  TYPES.forEach(function (t) { byType[t.id] = t; });
  var KAI_ORDER = function (k) { var m = /(上|下)(\d+)/.exec(k); return m ? (m[1] === "下" ? 100 : 0) + Number(m[2]) : 999; };

  // 1問を作る：選択肢をまぜて、同じ文字をのぞく
  function make(typeId, seed) {
    var t = byType[typeId];
    if (!t) return null;
    var r = rng(seed), g = t.gen(r);
    var steps = g.steps.map(function (s) {
      var seen = {}, opts = [];
      [s.a].concat(s.w).forEach(function (o) { if (o && !seen[o]) { seen[o] = true; opts.push(o); } });
      return { p: s.p, a: s.a, opts: r.shuffle(opts), h: s.h, f: s.f };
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
  // 線分図をかく（SVG）。長さは数に合わせて、いちばん長い線が横いっぱい
  function figure(f) {
    var NS = "http://www.w3.org/2000/svg";
    function mk(tag, at, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; }
    var W = 340, L = 40, R = 104, rowH = 34, top = 18, H = top + f.rows.length * rowH;
    var mx = 1;
    f.rows.forEach(function (r) { mx = Math.max(mx, r.len + (r.add || 0) + (r.cut || 0)); });
    var sc = (W - L - R) / mx;
    var svg = mk("svg", { viewBox: "0 0 " + W + " " + H, "class": "kiso-fig", role: "img", "aria-label": "線分図" });
    f.rows.forEach(function (r, i) {
      var y = top + i * rowH + 10;
      svg.appendChild(mk("text", { x: L - 8, y: y + 5, "text-anchor": "end", "class": "kf-name" }, r.n));
      var base = r.len - (r.d || 0), x = L + base * sc;
      svg.appendChild(mk("line", { x1: L, x2: x, y1: y, y2: y, "class": "kf-line" }));
      svg.appendChild(mk("line", { x1: L, x2: L, y1: y - 6, y2: y + 6, "class": "kf-line" }));
      if (r.d) {
        svg.appendChild(mk("line", { x1: x, x2: x + r.d * sc, y1: y, y2: y, "class": "kf-line" }));
        svg.appendChild(mk("line", { x1: x, x2: x, y1: y - 6, y2: y + 6, "class": "kf-tick" }));
        svg.appendChild(mk("text", { x: x + r.d * sc / 2, y: y - 8, "text-anchor": "middle", "class": "kf-diff" }, r.dl || ""));
        x += r.d * sc;
      }
      svg.appendChild(mk("line", { x1: x, x2: x, y1: y - 6, y2: y + 6, "class": "kf-line" }));
      var ex = r.add ? ["kf-add", "kf-addt", r.add] : r.cut ? ["kf-cut", "kf-cutt", r.cut] : null;
      if (ex) {
        svg.appendChild(mk("line", { x1: x, x2: x + ex[2] * sc, y1: y, y2: y, "class": ex[0] }));
        svg.appendChild(mk("text", { x: x + ex[2] * sc / 2, y: y - 8, "text-anchor": "middle", "class": ex[1] }, r.al || ""));
      }
    });
    var bx = W - R + 6, y0 = top + 2, y1 = top + (f.rows.length - 1) * rowH + 18, ym = (y0 + y1) / 2;
    svg.appendChild(mk("path", { d: "M" + bx + " " + y0 + " q6 0 6 6 V" + (ym - 4) + " l4 4 l-4 4 V" + (y1 - 6) + " q0 6 -6 6", "class": "kf-brace" }));
    svg.appendChild(mk("text", { x: bx + 14, y: ym + 5, "class": "kf-total" }, f.total));
    return svg;
  }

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
      if (s.f) li.appendChild(figure(s.f));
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
      s.opts.forEach(function (o) {
        var b = el("button", "dq-opt kiso-opt", o); b.type = "button"; b.dataset.v = o;
        b.addEventListener("click", function () { pick(o, false); });
        row.appendChild(b); btns.push(b);
      });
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
