// 書庫の「知識の棚」（2026-11-04）：塾のプリント（確認テスト・言語知識テストなど）の一問一答を、覚えるまで間をあけて出す。
// ・問題は GAS の「問題」シートの kind が "shelf" のもの（shelfQuestions）。塾の教材なので、このリポジトリには置かない。
// ・答えは「書庫の記録」シート（shelfHistory・saveShelfAnswer）。知恵の試練の「記録」とは分ける。
// ・出し方（docs/game-design.md の 6.7。2026-11-04 に「キャッチアップを先に」へ変更）：
//   1日 DAILY 問まで。①前にまちがえて、まだ2回目を解いていない問題（次の日に1回だけ）→ ②まだ解いていない問題（1周目）
//   → ③1周目が終わったあとの、間をあけたたしかめ。教科はまぜて回す（子どもに選ばせない）。同じ図・表・指示の小問（group）はまとめて続けて出し、教科ごとの小問の数がそろうように回す。
//   はじめて見て正解した問題は「知っている」（14日たったら1回たしかめ、正解なら「覚えた」）。
//   2回目もまちがえた問題は「苦手」（1周目のあいだは追わない。そのあとは 3日後→1週間後→2週間後 と正解を続けたら「覚えた」。まちがえたら翌日）。
//   新しい問題は、塾でいちばん最近習った回のプリントから先に（2026-11-09。プリントの中は問題の順）。休んだ日があっても、たまるのは1周目の残りだけ。
// ・日本地図の棚（2026-11-09）：47都道府県の名前と県庁所在地（js/game/chizu.js。問題はこのリポジトリで作る）。
//   出し方は知識の棚と同じだが、1日 MAP_DAILY 問の別の枠にする（1,500問をこえる知識の棚にうもれないように）。記録は同じ「書庫の記録」（qid が "map-"）。
// ・自分で○×をつける問題のごまかし対策（2026-11-27 保護者と決定）：
//   ①「答えを見る」は、問題を出してから THINK_MS たつまで押せない（考えずに答えを見て○×をつけるのを止める）。
//   ②「○ 思い出せた」にした問題の SPOT_RATE 問に1問を、SPOT_AFTER 日あとに4択で出し直す（抜き打ち。1日 SPOT_DAILY 問まで）。
//     まちがいの選択肢は、同じ教科のほかの問題の答えから作る。4択で×なら「まちがえた」扱いにもどす（次の日にもう1回）。
//     記録は同じ「書庫の記録」で、parts[0].spot が true（GAS は変えない）。保護者画面に「自分で○→4択で×」の数が出る。
// ・2026-12-27 保護者：「思い出して答える」問題も、はじめから4択で出す（塾の先生「一問一答くらいでよい」。答えられないのは
//   まったく見当がつかないとき）。まちがいの選択肢の作り方は抜き打ちと同じ（spotQuestion）。作れない問題だけ、今までどおり自分で○×。
//   記録は parts[0].mc が true（GAS は変えない）。自分で○×ではないので、抜き打ちのたしかめは、もう新しくは出ない。
// ・保護者のデバッグ用の枠では、答えを GAS に送らない（この画面を開いているあいだだけ覚える）。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Shelf = (function () {
  var DAILY = 30;            // 1日に解く問題の数（数字は遊んでみてから直す）
  var MAP_DAILY = 5;         // 日本地図の棚の1日の数（名前・県庁所在地・場所のタップなど、全部で159問）。2026-12-22 保護者：知識30・算数5・地図5の1日40問に（前は15）
  var KNOWN_CHECK = 14;      // 「知っている」問題を、たしかめるまでの日数
  var LADDER = [3, 7, 14];   // 「苦手」問題：正解が続いた回数ごとの、次に出すまでの日数。全部続けたら「覚えた」
  var THINK_MS = 5000;       // 「答えを見る」を押せるまでの時間
  var SPOT_RATE = 3;         // 「○ 思い出せた」の何問に1問を、4択でたしかめるか
  var SPOT_AFTER = 3;        // 何日あとにたしかめるか
  var SPOT_DAILY = 5;        // 1日に出す4択のたしかめの数（1日の問題の数にふくむ）
  var ORDER = ["japanese", "science", "social", "math"];
  // しばらくのあいだ、1日の数とは別に先に出すプリント（出典の書き出しで見分ける）。until の日まで、1日 extra 問まで。
  // 2026-12-08 保護者：組分けテスト（12/12週末）の前に、算数の基本（速さ・平均・消去算を1ステップ1問にした129問）を終わらせたい。
  // 日がすぎたら自然にもとにもどる。
  var BOOST = { prefix: "算数の基本", until: "2026-12-13", extra: 25 };
  // 冬休み・冬期講習のあいだは、1日の数とごほうびをふやす（2026-12-21 保護者「その期間は書庫の問題とご褒美を増やしてもいいかも」）。
  // from〜until の日だけ。数は遊んでみてから直す。
  // 2026-12-22 保護者：1日は知識30・基礎トレ5・地図5の40問、ごほうびは10問ごとに1回（1日4回）にそろえたので、冬休みもふやさない。
  // また冬休みにふやすときは、ここを { from: "…", until: "…", daily: 40, kiso: 8, reward: 2 } のようにもどす。
  var WINTER = null;
  function winter(d) { return !!(WINTER && d >= WINTER.from && d <= WINTER.until); }
  function dailyFor(d) { return winter(d) ? WINTER.daily : DAILY; }
  function kisoFor(d) { return winter(d) ? WINTER.kiso : (window.Kiso ? Kiso.DAILY : 10); }
  // 書庫の算数は「基礎トレ」（js/game/kiso.js）にした（2026-12-21 保護者）。知識の棚の算数の問題と記録は消さず、出さないだけ。
  var KISO_ON = true;
  var PENDING_STORE = "bd-shelf-pending";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pad(n) { return ("0" + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addDays(date, n) { var d = new Date(date.replace(/-/g, "/")); d.setDate(d.getDate() + n); return ymd(d); }
  function subjectName(k) { return DrillCore.subjectName(k); }
  function hash(str) {   // 文字列から決まった数（日や問題ごとに、同じ選び方・同じ並びになるように）
    var h = 2166136261; str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  function normAns(v) { return String(v == null ? "" : v).normalize("NFKC").replace(/[\s。、，,・]/g, ""); }
  // 4択のたしかめの記録か（GAS の列は変えないので、parts[0].spot で見分ける）
  function isSpot(r) { return !!(r && (r.spot || (Array.isArray(r.parts) && r.parts.some(function (p) { return p && p.spot; })))); }
  // 自分で○×をつけた記録か（自分で○×をつけた欄があれば）
  function isSelf(r) { return !!(r && (r.self === true || r.self === "○" || (Array.isArray(r.parts) && r.parts.some(function (p) { return p && p.self; })))); }
  // 答えが1つだけの「思い出して答える」問題の答え（4択にできる問題）
  function recallAnswer(q) {
    var ps = DrillCore.asList(q && q.parts);
    if (ps.length !== 1 || !ps[0] || ps[0].type !== "recall") return "";
    var a = DrillCore.asList(ps[0].answer)[0];
    return a == null ? "" : String(a).trim();
  }

  // ---------- 出し方（画面とは別。node でもためせるように、ここは DOM を使わない） ----------
  // 問題ごとの今の様子：{ kind（"known" 知っている／"retry" 次の日にもう1回／"weak" 苦手／"mastered" 覚えた）, box（苦手の問題で正解が続いた回数）,
  //   due（次に出す日）, last（最後に解いた日）, tries }
  function states(records) {
    var st = {};
    (records || []).slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : (String(a.answeredAt) < String(b.answeredAt) ? -1 : String(a.answeredAt) > String(b.answeredAt) ? 1 : 0);
    }).forEach(function (r) {
      if (!r || !r.qid || !r.date) return;
      var s = st[r.qid];
      if (!s) {   // はじめて解いた
        st[r.qid] = r.correct ? { kind: "known", box: 0, due: addDays(r.date, KNOWN_CHECK), last: r.date, tries: 1 }
          : { kind: "retry", box: 0, due: addDays(r.date, 1), last: r.date, tries: 1 };
        return;
      }
      s.tries++; s.last = r.date;
      if (isSpot(r)) {
        // 4択のたしかめ：正解ならそのまま。×なら、はじめにまちがえたのと同じ扱い（次の日にもう1回）にもどす
        if (!r.correct) { s.kind = "retry"; s.box = 0; s.due = addDays(r.date, 1); }
        return;
      }
      if (!r.correct) { s.kind = "weak"; s.box = 0; s.due = addDays(r.date, 1); return; }
      if (s.kind === "known" || s.kind === "mastered") { s.kind = "mastered"; s.due = ""; return; }
      // retry・weak で正解：苦手の段を1つ上げる
      s.kind = "weak"; s.box++;
      if (s.box > LADDER.length) { s.kind = "mastered"; s.due = ""; return; }
      s.due = addDays(r.date, LADDER[s.box - 1]);
    });
    return st;
  }
  // 教科をまぜる（2026-11-04 保護者と決定）：同じ図・表・指示を使う小問（データの group が同じで、並びが続いているもの）は
  // 「まとまり」として続けて出す。教科はまとまりごとに回し、それまでに出した小問の数がいちばん少ない教科を次にする
  // （同じなら ORDER の順）。国語で8問のまとまりを出したら、理科・社会も8問くらいになるまで続けて出る。
  // もどり値の項目には unit（まとまりの番号）をつける。1日の数で切るときに、まとまりを途中で切らないため。
  function units(list) {
    var out = [], last = null;
    list.forEach(function (q) {
      var g = q.group ? String(q.group) : "";
      if (g && last && last.group === g) last.qs.push(q);
      else { last = { group: g, qs: [q] }; out.push(last); }
    });
    return out;
  }
  function mix(list) {
    var by = {}, out = [], count = {}, n = 0;
    list.forEach(function (q) { (by[q.subject] || (by[q.subject] = [])).push(q); });
    var keys = ORDER.filter(function (k) { return by[k]; }).concat(Object.keys(by).filter(function (k) { return ORDER.indexOf(k) < 0; }));
    keys.forEach(function (k) { by[k] = units(by[k]); count[k] = 0; });
    for (;;) {
      var pick = null;
      keys.forEach(function (k) { if (by[k].length && (pick === null || count[k] < count[pick])) pick = k; });
      if (pick === null) break;
      var u = by[pick].shift();
      u.qs.forEach(function (q) { out.push(q); });
      count[pick] += u.qs.length;
      out.unit = (out.unit || []).concat(u.qs.map(function () { return n; }));
      n++;
    }
    return out;
  }
  // mix の結果に why をつけて並べる（unit はまとまりの番号。ほかの list と重ならないように start からかぞえる）
  function tag(list, why, start) {
    var m = mix(list);
    return m.map(function (q, i) { return { q: q, why: why, unit: start + (m.unit ? m.unit[i] : i) }; });
  }
  // 1日の数で切る。まとまりは途中で切らない（さいごのまとまりは、数を少しこえても最後まで出す）
  function cut(list, room) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (out.length >= room && !(out.length && list[i].unit === out[out.length - 1].unit)) break;
      out.push(list[i]);
    }
    return out;
  }
  // プリント名（出典の最初の空白まで）と、そのプリントを取りこんだ日時（同じプリントの問題でいちばん早い書きこみ日時）
  function sheetOf(q) { return String(q.source || "").split(" ")[0]; }
  // プリント名の「上第N回」「下第N回」から、習った順の数（大きいほど新しい）。読めなければ -1。
  function lessonRank(sheet) {
    var m = /(上|下)第?(\d+)回/.exec(String(sheet || "").replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }));
    if (!m) return -1;
    return (m[1] === "下" ? 1000 : 0) + Number(m[2]);
  }
  // 4択のたしかめにする問題：いちばん新しい答えが「自分で○」で、SPOT_AFTER 日以上たっていて、SPOT_RATE 問に1問にあたるもの（新しい答えが先）
  function spotTargets(questions, records, today) {
    var last = {}, limit = addDays(today, -SPOT_AFTER), byQ = {};
    (questions || []).forEach(function (q) { if (q && q.id) byQ[q.id] = q; });
    (records || []).forEach(function (r) {
      if (!r || !r.qid || !r.date) return;
      var l = last[r.qid];
      if (!l || r.date > l.date || (r.date === l.date && String(r.answeredAt) > String(l.answeredAt))) last[r.qid] = r;
    });
    var out = [];
    Object.keys(last).forEach(function (id) {
      var r = last[id], q = byQ[id];
      if (!q || !r.correct || isSpot(r) || !isSelf(r) || r.date > limit) return;
      if (hash(id + "|" + r.date) % SPOT_RATE) return;
      var sq = spotQuestion(q, questions);
      if (sq) out.push({ q: sq, at: r.date });
    });
    out.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : (a.q.id < b.q.id ? -1 : 1); });
    return out.map(function (x) { return x.q; });
  }
  // 「思い出して答える」問題から4択の問題を作る。まちがいの選択肢は、同じ教科のほかの問題の答えから
  // （同じ単元・同じプリント・答えの最後の字が同じ（県・市・山 など）ものを先に）。作れないときは null
  // 答えの字の種類：h ひらがなだけ・k カタカナだけ・d 数字だけ・x それ以外（漢字まじりなど）
  function shape(a) {
    var t = String(a).normalize("NFKC").replace(/[\s（）()・ー]/g, "");
    if (/^[ぁ-ゖ]+$/.test(t)) return "h";
    if (/^[ァ-ヺ]+$/.test(t)) return "k";
    if (/^[0-9.]+$/.test(t)) return "d";
    return "x";
  }
  function spotQuestion(q, pool) {
    var ans = recallAnswer(q);
    if (!ans) return null;
    var seen = {}, cands = [];
    seen[normAns(ans)] = true;
    var tail = ans.slice(-1);
    (pool || []).forEach(function (c) {
      if (!c || c.id === q.id || c.subject !== q.subject || c.enabled === false) return;
      var a = recallAnswer(c), k = normAns(a);
      if (!a || seen[k]) return;
      seen[k] = true;
      // ひらがなだけ・カタカナだけ・数字の答えには、同じ字の種類の答えだけをまぜる（2026-12-27。「ひより／今朝」のように見た目で答えがわからないように）
      if (shape(ans) !== "x" && shape(a) !== shape(ans)) return;
      if (/[→]/.test(a) !== /[→]/.test(ans)) return;
      var dl = Math.abs(a.length - ans.length);
      var score = (c.unit && c.unit === q.unit ? 4 : 0) + (sheetOf(c) === sheetOf(q) ? 2 : 0) + (a.slice(-1) === tail ? 1 : 0) +
        (shape(a) === shape(ans) ? 2 : 0) + (dl <= 1 ? 2 : dl <= 3 ? 1 : 0);
      cands.push({ a: a, score: score, h: hash(q.id + "|" + c.id) });
    });
    if (cands.length < 3) return null;
    cands.sort(function (x, y) { return (y.score - x.score) || (x.h - y.h); });
    var opts = [ans].concat(cands.slice(0, 3).map(function (x) { return x.a; }));
    opts.sort(function (x, y) { return hash(q.id + x) - hash(q.id + y); });
    var p = DrillCore.asList(q.parts)[0];
    var out = {};
    Object.keys(q).forEach(function (k) { out[k] = q[k]; });
    out.parts = [{ label: p.label || "", prompt: p.prompt || "", images: p.images, type: "choice", options: opts, answer: ans }];
    out.spot = true;
    return out;
  }
  // その日の分：{ list: [{ q, why（"retry"・"new"・"check"） }], doneToday, left（1周目の残り）, caughtUp（1周目が終わった） }
  function plan(questions, records, today, daily) {
    var st = states((records || []).filter(function (r) { return r.date < today; }));
    var todayIds = {};
    (records || []).forEach(function (r) { if (r && r.date === today && r.qid) todayIds[r.qid] = true; });
    var doneToday = Object.keys(todayIds).length;
    var Q = (questions || []).filter(function (q) { return q && q.id && q.enabled !== false && !todayIds[q.id]; });
    // 先に出すプリント（BOOST）：今日解いた分のうち extra 問までは1日の数にふくめない
    var boostOn = !!(BOOST && today <= BOOST.until), boostDone = 0;
    function boosted(q) { return boostOn && String(q.source || "").indexOf(BOOST.prefix) === 0; }
    if (boostOn) (questions || []).forEach(function (q) { if (q && todayIds[q.id] && boosted(q)) boostDone++; });
    var boostRoom = boostOn ? Math.max(0, BOOST.extra - boostDone) : 0;
    var room = Math.max(0, (daily == null ? dailyFor(today) : daily) - (doneToday - Math.min(boostDone, boostOn ? BOOST.extra : 0)));
    // ①前にまちがえて、まだ2回目を解いていない問題
    var retry = Q.filter(function (q) { var s = st[q.id]; return s && s.kind === "retry"; });
    retry.sort(function (a, b) { return st[a.id].last < st[b.id].last ? -1 : st[a.id].last > st[b.id].last ? 1 : (a.id < b.id ? -1 : 1); });
    // ②まだ解いていない問題（最近習った回のプリントが先）
    var sheetAt = {};
    (questions || []).forEach(function (q) { if (!q) return; var k = q.subject + "|" + sheetOf(q), at = String(q.updatedAt || ""); if (!sheetAt[k] || (at && at < sheetAt[k])) sheetAt[k] = at; });
    var fresh = Q.filter(function (q) { return !st[q.id]; });
    // 2026-11-09 保護者の希望：取りこんだ順ではなく、塾でいちばん最近習った回（下第10回 → 下第9回 → … → 上第1回）を先に。
    // 回が読めないプリントは、回のあるプリントのあと（その中は取りこんだのが新しい順）。
    fresh.sort(function (a, b) {
      var ra = lessonRank(sheetOf(a)), rb = lessonRank(sheetOf(b));
      if (ra !== rb) return rb - ra;
      var x = sheetAt[a.subject + "|" + sheetOf(a)] || "", y = sheetAt[b.subject + "|" + sheetOf(b)] || "";
      return (x < y ? 1 : x > y ? -1 : 0) || (sheetOf(a) < sheetOf(b) ? -1 : sheetOf(a) > sheetOf(b) ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    // ③1周目が終わったあとの、たしかめ（知っている問題の1回・苦手の問題）
    var check = Q.filter(function (q) { var s = st[q.id]; return s && (s.kind === "known" || s.kind === "weak") && s.due && s.due <= today; });
    check.sort(function (a, b) { var x = st[a.id], y = st[b.id]; return (x.due < y.due ? -1 : x.due > y.due ? 1 : 0) || (a.id < b.id ? -1 : 1); });
    // ⓪「○ 思い出せた」にした問題の、4択のたしかめ（2026-11-27）
    var spots = spotTargets(questions, (records || []).filter(function (r) { return r.date < today; }), today)
      .filter(function (q) { return !todayIds[q.id]; }).slice(0, SPOT_DAILY);
    var spotIds = {};
    spots.forEach(function (q) { spotIds[q.id] = true; });
    check = check.filter(function (q) { return !spotIds[q.id]; });
    // 1つの文章題のステップ（同じ group）は途中で切らない
    var boost = [], boostIds = {};
    fresh.filter(boosted).forEach(function (q) {
      var last = boost[boost.length - 1];
      if (boost.length < boostRoom || (last && q.group && last.group === q.group)) boost.push(q);
    });
    boost.forEach(function (q) { boostIds[q.id] = true; });
    var rest = fresh.filter(function (q) { return !boostIds[q.id]; });
    var list = spots.map(function (q, i) { return { q: q, why: "spot", unit: 300000 + i }; });
    list = list.concat(tag(retry, "retry", 0));
    list = list.concat(tag(rest, "new", 100000));
    if (!fresh.length) list = list.concat(tag(check, "check", 200000));
    var first = boost.map(function (q, i) { return { q: q, why: "new", unit: 400000 + i }; });
    return { list: first.concat(room > 0 ? cut(list, room) : []), doneToday: doneToday, left: fresh.length, caughtUp: !fresh.length };
  }
  // 教科ごとの数：{ 教科: { total, mastered（覚えた）, known（知っている）, weak（苦手・もう1回）, unseen（まだ） } }
  function summary(questions, records) {
    var st = states(records), out = {};
    (questions || []).forEach(function (q) {
      if (!q || q.enabled === false) return;
      var o = out[q.subject] || (out[q.subject] = { total: 0, mastered: 0, known: 0, weak: 0, unseen: 0 });
      var s = st[q.id];
      o.total++;
      if (!s) o.unseen++; else if (s.kind === "mastered") o.mastered++; else if (s.kind === "known") o.known++; else o.weak++;
    });
    return out;
  }

  // ---------- データ ----------
  var MQ = window.Chizu ? Chizu.questions() : [];   // 日本地図の棚の問題
  function isMap(r) { return !!(r && window.Chizu && Chizu.isMapId(r.qid)); }
  function isKisoRec(r) { return !!(window.Kiso && Kiso.isKiso(r)); }
  function notMap(r) { return !isMap(r) && !isKisoRec(r); }   // 知識の棚の記録（地図と基礎トレをのぞく）
  var KW = null;   // 基礎トレの、テストの結果からの重み（「問題」シートの kiso-weights。成績管理側が作る）
  var key = "", today = "", Q = [], byId = {}, R = [], loaded = false, loading = null, debug = false;
  var queue = [], pos = 0, sessionDone = 0, sessionOk = 0, sessionGot = [];
  var writeChain = Promise.resolve();

  function readPending() { try { var v = JSON.parse(localStorage.getItem(PENDING_STORE) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function writePending(list) { try { if (list.length) localStorage.setItem(PENDING_STORE, JSON.stringify(list)); else localStorage.removeItem(PENDING_STORE); } catch (e) { /* そのまま */ } }
  function sameRec(a, b) { return a.date === b.date && a.qid === b.qid && a.answeredAt === b.answeredAt; }

  // しばらく出さないプリント（出典の書き出しで見分ける）。塾でやっていないジャンプアップ問題（2026-11-11 保護者）。
  // 問題と記録は消さないので、ここから外せばまた出る。
  var HIDE_SOURCES = ["ジャンプアップ"];
  function hidden(q) {
    var s = String(q.source || "");
    return HIDE_SOURCES.some(function (h) { return s.indexOf(h) === 0; });
  }

  // 問題と記録を読む（書庫を開くたびに読み直す）
  function load() {
    key = BDApi.getKey("player"); today = ymd(new Date());
    debug = !!(window.Sync && Sync.isDebug && Sync.isDebug());
    if (!key) return Promise.reject(new Error("鍵が入っていません"));
    var qs = BDApi.call("shelfQuestions", {}, key, { timeout: 60000 });
    var rs = BDApi.call("shelfHistory", {}, key, { timeout: 60000 });
    loading = qs.then(function (q) { return rs.then(function (r) { return { q: q.questions || [], r: r.records || [] }; }); }).then(function (got) {
      KW = null;
      got.q.forEach(function (q) { if (q && q.id === "kiso-weights" && q.kisoWeights) KW = q.kisoWeights; });
      Q = got.q.filter(function (q) { return q && q.id && q.enabled !== false && !hidden(q) && q.id !== "kiso-weights" && !(KISO_ON && window.Kiso && q.subject === "math"); });
      byId = {}; Q.forEach(function (q) { byId[q.id] = q; });
      var mine = readPending().filter(function (x) { return (x._k || key) === key; });
      // 送れていない答えのうち、もう GAS に入っているものは重ねない
      R = got.r.concat(mine.filter(function (p) { return !got.r.some(function (r) { return sameRec(r, p); }); }));
      if (debug) R = R.concat(debugRecs);
      loaded = true; loading = null;
      if (readPending().length) flushPending();
      return true;
    }, function (err) { loading = null; throw err; });
    return loading;
  }
  var debugRecs = [];   // デバッグ用の枠で解いた答え（送らない）

  // 闘技場の挑戦権（2026-11-09）：今日の書庫（知識の棚と日本地図の棚）で解いた数と、今日の分が全部おわったかを知らせる
  function passArena() {
    if (!window.GameState || !GameState.setArenaPass) return;
    var a = plan(Q, R.filter(notMap), today), b = MQ.length ? plan(MQ, R.filter(isMap), today, MAP_DAILY) : { list: [], doneToday: 0 };
    var c = kisoPlan() || { list: [], doneToday: 0 };
    var allDone = !a.list.length && !b.list.length && !c.list.length, done = a.doneToday + b.doneToday + c.doneToday;
    GameState.setArenaPass(done, allDone);
    // 出発＋1（2026-12-23 保護者）：今日の書庫（知識・基礎トレ・地図）を全部、答えを入れて終えたら、冒険の出発が1回ふえる。
    // 空欄のまま答え合わせした問題が今日1つでもあれば、ふえない（急いで空欄で終わらせても得にならないように）。
    if (GameState.setShelfBonus) GameState.setShelfBonus(allDone && done > 0 && !blanksToday());
  }
  // 今日、空欄のまま答え合わせした問題の数（基礎トレの「わからない」は答えとして数える）
  function blanksToday() {
    return R.filter(function (r) {
      if (!r || r.date !== today || r.correct || r.self || isKisoRec(r)) return false;
      var ps = Array.isArray(r.parts) ? r.parts : [];
      return ps.length > 0 && ps.every(function (x) { var v = x && x.value; return x && !x.self && (v == null || v === "" || (Array.isArray(v) && !v.length)); });
    }).length;
  }
  function saveAnswer(rec) {
    R.push(rec);
    passArena();
    if (debug) { debugRecs.push(rec); return; }
    var body = {}; Object.keys(rec).forEach(function (k) { body[k] = rec[k]; });
    body._k = key;
    var list = readPending(); list.push(body); writePending(list);
    flushPending();
  }
  function flushPending() {
    writeChain = writeChain.then(function () {
      var list = readPending(), failed = false;
      return list.reduce(function (p, rec) {
        return p.then(function () {
          return send(rec, failed ? 0 : 2).then(function (ok) {
            if (ok) writePending(readPending().filter(function (r) { return !sameRec(r, rec); }));
            if (!ok) failed = true;
          });
        });
      }, Promise.resolve()).then(function () {
        if (failed) notice("答えをまだ送れていません。この iPad に控えてあるので、インターネットにつながったときに送られます。");
      });
    });
    return writeChain;
  }
  function send(rec, tries) {
    var r = {}; Object.keys(rec).forEach(function (k) { if (k !== "_k") r[k] = rec[k]; });
    return BDApi.call("saveShelfAnswer", { record: r }, rec._k || key).then(function () { return true; }, function (err) {
      if (err.kind === "forbidden") return "drop";
      if (tries <= 0) return false;
      return new Promise(function (ok) { setTimeout(ok, 2000); }).then(function () { return send(rec, tries - 1); });
    });
  }

  // ごほうび（state.js の shelfReward）。解いた数＝書庫の記録の数
  function rewardText(r) { return r ? "ごほうび：鉱石 +" + r.iron + "　魔石 +" + r.stone + (r.gem ? "　宝玉 +" + r.gem : "") : ""; }
  function payReward() { return window.GameState && GameState.shelfReward ? GameState.shelfReward(R.length, winter(today) ? WINTER.reward : 1) : null; }
  function kisoPlan() { return KISO_ON && window.Kiso ? Kiso.plan(R, today, kisoFor(today), KW) : null; }
  // 「手に入れた！」の知らせ（宝箱の音つき）。OK で then()
  function rewardPopup(r, head, then) {
    var t = (head || "") + "鉱石を " + r.iron + " こ、魔石を " + r.stone + " こ 手に入れた！" + (r.gem ? "\n宝玉も " + r.gem + " こ 手に入れた！" : "") +
      "\n次のごほうびまで、あと " + toNext() + " 問。";
    try { Sound.play("chest"); } catch (e) { /* そのまま */ }
    if (window.Dialog) Dialog.alert(t, then); else if (then) then();
  }
  function toNext() { return window.GameState && GameState.shelfToNext ? GameState.shelfToNext(R.length) : 0; }

  var imgCache = {};
  function loadImage(id) {
    var drawn = window.Chizu ? Chizu.image(id) : null;   // 日本地図の棚の地図は、ここで描く
    if (drawn) return Promise.resolve(drawn);
    if (!imgCache[id]) {
      imgCache[id] = BDApi.call("image", { id: id }, key).then(function (r) { return r.src; });
      imgCache[id].catch(function () { delete imgCache[id]; });
    }
    return imgCache[id];
  }

  // ---------- 書庫の中の「知識の棚」の欄（town.js の書庫から呼ぶ） ----------
  function panel(box) {
    box.textContent = "";
    box.appendChild(el("h3", "", "知識の棚"));
    var body = el("div", "shelf-panel"); box.appendChild(body);
    body.appendChild(el("p", "sub", "棚の本を読みこんでいます…"));
    load().then(function () { fillPanel(body); }, function (err) {
      body.textContent = "";
      body.appendChild(el("p", "sub", "棚の本を読みこめませんでした（" + err.message + "）。"));
      var b = el("button", "btn small-btn", "もう一度"); b.type = "button";
      b.addEventListener("click", function () { panel(box); });
      body.appendChild(b);
    });
  }
  function fillPanel(body) {
    body.textContent = "";
    passArena();
    var got = payReward();
    if (got) { body.appendChild(el("p", "shelf-today", "これまで解いた分の" + rewardText(got))); rewardPopup(got, "これまで解いた分のごほうび！\n"); }
    if (window.GameState && GameState.shelfBonusToday) body.appendChild(el("p", "shelf-today", GameState.shelfBonusToday() ?
      "今日の書庫は全部おわり！ 冒険の出発が1回ふえた。" :
      "知識の棚・基礎トレ・日本地図の今日の分を、答えを入れて全部おわらせると、冒険の出発が1回ふえる！（空欄のまま答え合わせした問題があると、ふえない）"));
    if (winter(today)) body.appendChild(el("p", "shelf-today", "冬休みのあいだ（" + WINTER.until.slice(5).replace("-", "/").replace(/^0/, "") + " まで）は、問題がふえて、ごほうびが " + WINTER.reward + " 倍！"));
    fillKiso(body);
    fillMap(body);
    body.appendChild(el("h4", "shelf-sub", "プリントの棚"));
    if (!Q.length) { body.appendChild(el("p", "sub", "まだ棚に本がない。塾のプリントの問題が入ると、ここで覚えられるようになる。")); return; }
    var p = plan(Q, R.filter(notMap), today), n = p.list.length;
    var nr = p.list.filter(function (x) { return x.why === "retry"; }).length;
    body.appendChild(el("p", "shelf-today", n ? "今日の分：" + n + " 問" + (nr ? "（そのうち、前にまちがえた問題 " + nr + " 問）" : "") + (p.doneToday ? "　今日はもう " + p.doneToday + " 問解いた" : "") :
      (p.doneToday ? "今日の分はおわり！ また明日。" : "今日解く問題はない。")));
    body.appendChild(el("p", "sub", p.caughtUp ? "棚の本は全部1回読んだ。これからは、間をあけてたしかめる。" : "まだ読んでいない本：あと " + p.left + " 問"));
    body.appendChild(el("p", "sub", "解いた数 " + GameState.SHELF_STEP + " 問ごとに、鉱石と魔石。3回ごとに宝玉も。次のごほうびまで、あと " + toNext() + " 問。"));
    if (debug) body.appendChild(el("p", "sub", "（デバッグ用の枠：答えは送らない）"));
    if (n) {
      var b = el("button", "btn", "今日の問題を解く（" + n + " 問）"); b.type = "button";
      b.addEventListener("click", function () { open(p); });
      body.appendChild(b);
    }
    // 教科ごとの本棚：覚えた数／棚の問題の数
    var sm = summary(Q, R), shelves = el("div", "shelf-rows");
    ORDER.forEach(function (k) {
      var o = sm[k]; if (!o) return;
      var row = el("div", "shelf-row"); row.dataset.s = k;
      row.appendChild(el("span", "shelf-name", subjectName(k)));
      var bar = el("span", "shelf-books");
      var shown = Math.min(o.total, 40);
      for (var i = 0; i < shown; i++) {
        var part = i < Math.round(shown * o.mastered / o.total) ? "got" : i < Math.round(shown * (o.mastered + o.known) / o.total) ? "known" :
          i < Math.round(shown * (o.mastered + o.known + o.weak) / o.total) ? "learn" : "";
        bar.appendChild(el("i", "book" + (part ? " " + part : "")));
      }
      row.appendChild(bar);
      row.appendChild(el("span", "shelf-count", "覚えた・知っている " + (o.mastered + o.known) + " / " + o.total + (o.weak ? "　もう少し " + o.weak : "")));
      shelves.appendChild(row);
    });
    body.appendChild(shelves);
    body.appendChild(el("p", "sub", "「○ 思い出せた」にした問題は、何日かあとに4つから選ぶ形でたしかめが出ることがある。そこでまちがえたら、覚え直し。"));
    body.appendChild(el("p", "sub", "1日 " + dailyFor(today) + " 問。まちがえた問題は、次の日にもう1回出る。はじめて見て正解できた本は「知っている」（金のふち）、2週間たっても正解できたら「覚えた」（金）。"));
  }

  // 基礎トレ（算数）：今日の分と、型の数（2026-12-21）
  function fillKiso(body) {
    var p = kisoPlan();
    if (!p) return;
    body.appendChild(el("h4", "shelf-sub", "基礎トレ（算数の考え方）"));
    var n = p.list.length;
    body.appendChild(el("p", "shelf-today", n ? "今日の分：" + n + " 問" + (p.doneToday ? "　今日はもう " + p.doneToday + " 問解いた" : "") :
      (p.doneToday ? "今日の基礎トレはおわり！ また明日。" : "今日の基礎トレはない。")));
    if (n) {
      var b = el("button", "btn", "今日の基礎トレを解く（" + n + " 問）"); b.type = "button";
      b.addEventListener("click", function () { open(p); });
      body.appendChild(b);
    }
    var rep = Kiso.report(R, today, KW), grad = rep.filter(function (x) { return x.kind === "卒業"; }).length, seen = rep.filter(function (x) { return x.kind !== "まだ"; }).length;
    body.appendChild(el("p", "sub", "型 " + p.total + " こ：一度解いた " + seen + "・卒業 " + grad + (p.left ? "　まだ解いていない型 あと " + p.left : "　全部の型を1回解いた！")));
    body.appendChild(el("p", "sub", "1問で1つの型を、ステップごとに選んで答える。数は毎回かわる。まちがえた型は、次の日に数を変えてもう1回。日をまたいで " + 3 + " 回続けて正解したら卒業。"));
  }

  // 日本地図の棚：今日の分と、都道府県の本棚（47冊。その都道府県の問題が全部「覚えた」なら金）
  function fillMap(body) {
    if (!MQ.length) return;
    body.appendChild(el("h4", "shelf-sub", "日本地図の棚（都道府県と県庁所在地）"));
    var p = plan(MQ, R.filter(isMap), today, MAP_DAILY), n = p.list.length;
    body.appendChild(el("p", "shelf-today", n ? "今日の分：" + n + " 問" + (p.doneToday ? "　今日はもう " + p.doneToday + " 問解いた" : "") :
      (p.doneToday ? "今日の地図はおわり！ また明日。" : "今日の地図の問題はない。")));
    if (n) {
      var b = el("button", "btn", "今日の地図を解く（" + n + " 問）"); b.type = "button";
      b.addEventListener("click", function () { open(p); });
      body.appendChild(b);
    }
    var st = states(R.filter(isMap)), row = el("div", "shelf-row"), bar = el("span", "shelf-books map-books"), good = 0;
    row.dataset.s = "social";
    row.appendChild(el("span", "shelf-name", "47"));
    Chizu.PREFS.forEach(function (x) {
      // その都道府県の問題（名前・県庁所在地・場所のタップ・県庁所在地のタップ）が全部「覚えた」なら金
      var mine = MQ.filter(function (q) { return q.group === "map-" + x[0] || q.tap === x[0] || q.tapCap === x[0]; });
      function lv(s) { return !s ? 0 : s.kind === "mastered" ? 3 : s.kind === "known" ? 2 : 1; }
      var lvs = mine.map(function (q) { return lv(st[q.id]); });
      var m = Math.min.apply(null, lvs), any = Math.max.apply(null, lvs);
      if (m >= 2) good++;
      var bk = el("i", "book" + (m === 3 ? " got" : m === 2 ? " known" : m === 1 || any ? " learn" : ""));
      bk.title = x[1];
      bar.appendChild(bk);
    });
    row.appendChild(bar);
    row.appendChild(el("span", "shelf-count", "覚えた・知っている " + good + " / 47"));
    var rows = el("div", "shelf-rows"); rows.appendChild(row); body.appendChild(rows);
    body.appendChild(el("p", "sub", p.caughtUp ? "47都道府県を全部1回見た。これからは、間をあけてたしかめる。" :
      "1日 " + MAP_DAILY + " 問。名前・県庁所在地を思い出す問題と、地図をタップする問題。まだ見ていない問題：あと " + p.left + " 問"));
  }

  // ---------- 問題を解く画面 ----------
  var screen = $("shelfScreen");
  function notice(t) { var n = $("shelfNotice"); n.textContent = t || ""; n.hidden = !t; }
  function open(p) {
    Sound.bgm("trial");
    queue = p.list.slice();
    pos = 0; sessionDone = 0; sessionOk = 0; sessionGot = [];
    Hissan.reset();
    screen.hidden = false;
    ["base", "worldScreen", "town"].forEach(function (id) { var e = $(id); if (e) e.hidden = true; });
    notice("");
    show();
  }
  function close() {
    Hissan.close();
    screen.hidden = true;
    Sound.bgm("town");
    Town.open("book");
  }
  $("shelfBack").addEventListener("click", close);
  Hissan.attach("shelfHissan");   // 筆算パッド（2026-11-27）

  function show() {
    var card = $("shelfCard"), ans = $("shelfAnswer"), done = $("shelfDone");
    screen.scrollTop = 0;
    if (pos >= queue.length) {
      card.hidden = true; ans.hidden = true; done.hidden = false;
      $("shelfProgress").textContent = "";
      $("shelfDoneText").textContent = sessionDone ? sessionDone + " 問解いて、" + sessionOk + " 問正解。" + (sessionOk < sessionDone ? "まちがえた問題は、次の日にもう1回出てくる。" : "") +
        (sessionGot.length ? "　" + rewardText(sessionGot.reduce(function (a, b) { return { iron: a.iron + b.iron, stone: a.stone + b.stone, gem: a.gem + b.gem }; }, { iron: 0, stone: 0, gem: 0 })) + "。" : "") +
        "　次のごほうびまで、あと " + toNext() + " 問。" + (window.GameState && GameState.shelfBonusToday && GameState.shelfBonusToday() ? "　今日の書庫は全部おわり。冒険の出発が1回ふえた！" : "") : "";
      Sound.play("trialDone");
      return;
    }
    done.hidden = true; card.hidden = false; ans.hidden = false;
    var it = queue[pos], q = it.q;
    // 「思い出して答える」問題は4択にして出す（2026-12-27）。作れないときはそのまま
    if (!q.kiso && !q.spot && recallAnswer(q)) { var mq = spotQuestion(q, window.Chizu && Chizu.isMapId(q.id) ? MQ : Q); if (mq) { mq.spot = false; mq.mc = true; q = mq; } }
    Hissan.memoKey("shelf:" + q.id);   // 式メモは問いごとに1枚（2026-11-29）
    var WHY = { retry: "（前にまちがえた問題）", "new": "（はじめての問題）", check: "（たしかめ）", spot: "（「思い出せた」のたしかめ・4つから選ぶ）" };
    $("shelfProgress").textContent = "今日の分 " + (pos + 1) + " / " + queue.length + WHY[it.why];
    screen.dataset.s = q.subject; card.dataset.s = q.subject; ans.dataset.s = q.subject;
    var holder = el("div"); card.textContent = ""; card.appendChild(holder);
    // 日本地図の棚の「タップして答える」問題は chizu.js で出す（自動で○×）
    var render = q.kiso ? function (h, qq, o) { Kiso.render(h, ans, qq, o); } :
      (q.tap || q.tapCap) && window.Chizu ? function (h, qq, o) { Chizu.renderTap(h, ans, qq, o); } : DrillCore.renderQuestion;
    var allRecall = !q.kiso && DrillCore.asList(q.parts).length > 0 && DrillCore.asList(q.parts).every(function (x) { return x && x.type === "recall"; });
    render(holder, q, {
      answerRoot: ans, keypad: true, imageLoader: loadImage,
      review: it.why === "retry",
      extraMeta: it.why === "spot" ? ["前に「○ 思い出せた」にした問題。4つの中から正しい答えを選ぼう"] : [],
      minThink: allRecall ? THINK_MS : 0,
      onFinish: function (res) {
        var parts = res.parts || [];
        if (it.why === "spot" || q.mc) { parts = parts.map(function (x) { var o = {}; Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; }); return o; }); if (parts[0]) parts[0][it.why === "spot" ? "spot" : "mc"] = true; }
        var rec = { date: today, subject: q.subject, qid: q.id, input: (it.why === "spot" ? "4択でたしかめ：" : "") + (res.input || ""), correct: !!res.correct,
          self: parts.some(function (x) { return x && x.self; }), answeredAt: new Date().toISOString(), parts: parts };
        if (it.why === "spot") rec.spot = true;
        saveAnswer(rec);
        sessionDone++; if (rec.correct) sessionOk++;
        Sound.play(rec.correct ? "correct" : "wrong");
        var got = payReward();
        if (got) { sessionGot.push(got); ans.appendChild(el("p", "shelf-reward", rewardText(got))); }
        var next = el("button", "dq-btn", pos + 1 < queue.length ? "次の問題へ" : "おわり");
        next.type = "button";
        next.addEventListener("click", function () {
          if (got) rewardPopup(got, "知識の棚で解いた数が " + R.length + " 問になった！\n", function () { pos++; show(); });
          else { pos++; show(); }
        });
        ans.appendChild(next);
        try { next.scrollIntoView({ block: "nearest" }); } catch (e) { /* そのまま */ }
      }
    });
  }
  $("shelfDoneBack").addEventListener("click", close);

  return { panel: panel, plan: plan, states: states, summary: summary, mix: mix, isSpot: isSpot, spotQuestion: spotQuestion, DAILY: DAILY };
})();
