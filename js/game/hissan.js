// 筆算パッド（2026-11-27 保護者の希望）：知恵の試練・書庫の問題を解くときに、画面で筆算する道具。
// 手で書くのではなく、数字のボタンで入れる。計算の種類ごとに「箱」（わる数・わられる数・商・ひく数・のこり など）があり、
// 1つの箱に好きなけた数の数を入れて「つぎへ」で次の箱へ進む。けたの縦は自動でそろう（2026-11-28 保護者の案）。
// 答えの行（たし算・ひき算の答え、かけ算のとちゅうの行と答え）は、筆算と同じように右から入る。◀ ▶ は入れる場所（わく）を動かす。
// くり上がり・くり下がり（2026-11-28 保護者の案）：どの数字も、わくを合わせて（またはタップして）
//   「くり上がり」を押して2けたを入れると、上のけたが左上の小さい数（くり上がり）、下のけたがマスに入る（8×3 なら くり上がり→2→4。書くときと同じ順。2026-11-28 保護者の案）、
//   「✕ なおす」を押すと、ななめの線が引かれて右上に小さい数（ひき算のくり下がりなど）を入れられる。
// 答え合わせはしない（自分で計算するための紙のかわり。答えを出す電卓にはしない）。記録も送らない。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Hissan = (function () {
  var OPS = [
    { key: "add", sign: "＋", name: "たし算" },
    { key: "sub", sign: "－", name: "ひき算" },
    { key: "mul", sign: "×", name: "かけ算" },
    { key: "div", sign: "÷", name: "わり算" }
  ];
  var MAXLEN = 9;   // 1つの箱に入れられるけた数

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // 状態。v[箱]＝{ d: 数字の列（左から。" " は空き）, dot: 小数点の左にある数字の数（-1 はなし） }
  // pos[箱]＝入れる場所。右から入る箱は右から数えて何番目、左から入る箱は左から数えて何番目
  var st = null, side = "right", panel = null, openers = [];
  // 道具（2026-11-28 保護者の希望）：筆算のほかに、連除法と樹形図（js/game/dogu.js）。上のタブで切りかえる
  var TOOLS = [{ key: "memo", name: "式メモ" }, { key: "hissan", name: "筆算" }, { key: "sudare", name: "連除法" }, { key: "jukei", name: "樹形図" }, { key: "senbun", name: "線分図" }];
  var tool = "memo";   // はじめは式メモ
  function other() { return tool !== "hissan" && typeof KeisanDogu !== "undefined" ? KeisanDogu.get(tool) : null; }   // はじめは右（左の問いが見えるように）
  // mk[箱][列]＝右上の小さい数（ななめの線つき）、ca[箱][列]＝左上の小さい数（くり上がり。線なし）、mark＝いま小さい数を入れている所 { t: "mk"|"ca", key, col }
  function fresh(op) { st = { op: op || (st ? st.op : "add"), v: {}, pos: {}, cur: "", steps: 1, mk: {}, ca: {}, mark: null, pend: null }; st.cur = order()[0]; }
  function val(k) { if (!st.v[k]) st.v[k] = { d: [], dot: -1 }; return st.v[k]; }
  function digitsStr(k) { return val(k).d.join("").replace(/ /g, "0"); }

  // ---------- 箱 ----------
  function partCount() {   // かけ算のとちゅうの行の数（かける数のけた数。0.3 のような先頭の0は数えない。1けたならなし）
    var d = digitsStr("b").replace(/^0+/, "");
    return d.length > 1 ? d.length : 0;
  }
  function order() {       // 「つぎへ」で進む順
    var o = st.op, i, list;
    if (o === "add" || o === "sub") return ["a", "b", "ans"];
    if (o === "mul") { list = ["a", "b"]; for (i = 1; i <= partCount(); i++) list.push("p" + i); list.push("ans"); return list; }
    list = ["n", "d", "q"];   // わられる数 → わる数 → 商（いつもの書く順。2026-11-28）
    for (i = 1; i <= st.steps; i++) { list.push("s" + i); list.push("t" + i); list.push("o" + i); }
    list.push("r");
    return list;
  }
  // 入れる向きは、その数をどう計算するかで決める（2026-11-28 保護者の案）：
  //   たし算・ひき算・かけ算の答え（わり算の「ひく数」＝かけ算、「のこり」＝ひき算もふくむ）は一の位から → 右から入り、わくは左へ進む
  //   問題の数（わられる数・わる数など）と商は → 左から入り、わくは右へ進む
  function rtl(k) {
    if (st.op === "div") return k.charAt(0) === "s" || k.charAt(0) === "t";   // おろす数（o）は左から
    return k === "ans" || k.charAt(0) === "p";
  }
  function label(k) {
    var L = {
      add: { a: "たされる数", b: "たす数", ans: "答え" },
      sub: { a: "ひかれる数", b: "ひく数", ans: "答え" },
      mul: { a: "かけられる数", b: "かける数", ans: "答え" },
      div: { d: "わる数", n: "わられる数", q: "商", r: "あまり" }
    }[st.op];
    if (L[k]) return L[k];
    if (k.charAt(0) === "p") return "とちゅう" + k.slice(1);
    if (k.charAt(0) === "s") return "ひく数";
    if (k.charAt(0) === "t") return "のこり";
    if (k.charAt(0) === "o") return "おろす数";
    return k;
  }

  // ---------- 数をマスにならべる ----------
  function frac(k) { var v = val(k); return v.dot >= 0 ? Math.max(0, v.d.length - v.dot) : 0; }
  // 最後の数字が列 end に来るようにならべる。行：{ key, cells: { 列: { ch, dot } }, start, end, n }
  function placeEnd(k, end) {
    var v = val(k), cells = {}, n = v.d.length, start = end - n + 1;
    for (var i = 0; i < n; i++) cells[start + i] = { ch: v.d[i] === " " ? "" : v.d[i], dot: v.dot >= 1 && i === v.dot - 1 };
    if (v.dot === 0 && n) cells[start - 1] = { ch: "0", dot: true, ghost: true };   // 「.5」のように始めたとき
    return { key: k, cells: cells, start: start, end: end, n: n };
  }
  function placeStart(k, start) {   // 最初の数字が列 start に来るようにならべる（商・あまり）。空のときも、わくは start に出す
    var r = placeEnd(k, start + Math.max(val(k).d.length, 1) - 1);
    r.start = start;
    return r;
  }

  function layout() {
    var o = st.op, rows = [], i, r;
    function add(row) { rows.push(row); return row; }
    if (o === "add" || o === "sub") {
      // 上の2つは小数点の位置でそろえる（一の位を列0に）。答えは右はしを上の2つの右はしに合わせ、右から入る
      add(placeEnd("a", frac("a")));
      r = add(placeEnd("b", frac("b"))); r.sign = o === "add" ? "＋" : "－"; r.line = true;
      add(placeEnd("ans", Math.max(frac("a"), frac("b"))));
    } else if (o === "mul") {
      // 右はしでそろえる（小数点は数えない）。とちゅうの行は1つずつ左へ
      add(placeEnd("a", 0)); r = add(placeEnd("b", 0)); r.sign = "×"; r.line = true;
      var pc = partCount();
      for (i = 1; i <= pc; i++) { r = add(placeEnd("p" + i, -(i - 1))); if (i === pc) { r.line = true; r.sign = "＋"; } }
      add(placeEnd("ans", 0));
    } else {
      // わり算：わられる数を列0から右へ。わる数はその左（列-1 はかっこ）
      var nd = val("n").d, last = Math.max(nd.length - 1, 0);
      // 商のはじめの数字は、わる数以上になるところの上（商を0から書いたら、わられる数の左はしから）
      var qs = 0, dv = parseInt(digitsStr("d").replace(/^0+/, "") || "0", 10), qd = val("q").d;
      if (qd[0] !== "0" && dv > 0) {
        qs = last;
        for (i = 0; i < nd.length; i++) if (parseInt(digitsStr("n").slice(0, i + 1), 10) >= dv) { qs = i; break; }
      }
      var q = add(placeStart("q", qs));
      var nr = add(placeEnd("n", last)); nr.top = true;
      // わる数はかっこの左。入れているあいだは、右はしに入れる場所（わく）を出す（2026-11-29 保護者の感想：わる数の場所が見えない）
      var dEdit = st.cur === "d" && (st.pos.d || 0) >= val("d").d.length;
      var dp = placeEnd("d", dEdit ? -3 : -2); nr.divisor = dp.cells; nr.dstart = dp.start;
      nr.dcaret = st.cur === "d" ? (dEdit ? -2 : dp.start + (st.pos.d || 0)) : null;
      if (nr.dcaret != null && nr.dcaret < nr.dstart) nr.dstart = nr.dcaret;
      // 商を1けたずつ書きながら進めても、先に全部書いてもそろうように（2026-11-28 保護者の感想）：
      //  1番目の「ひく数」は商のはじめの数字の列（わる数以上になるところ）の下で右はしをそろえる。
      //  「のこり」（引き算の答え）はひく数の真下。その右に、わられる数の次の数字を自分で「おろす」（おろす数の箱 o。2026-11-28 保護者の希望。
      //  前は自動でおろしていた）。次の「ひく数」は、おろした数の右はしにそろえる。
      //  まだおろしていないときは、前と同じ見当（1つ。その列の上の商が0なら、もう1つ）でそろえておく。
      var nAll = placeEnd("n", last).cells, nEnd = last;
      for (var cn in nAll) if (+cn > nEnd) nEnd = +cn;
      var qAt = function (col) { var x = q.cells[col]; return x ? x.ch : ""; };
      var se = Math.min(qs, last);
      for (i = 1; i <= st.steps; i++) {
        r = add(placeEnd("s" + i, se)); r.line = true;
        var tr = add(placeEnd("t" + i, se)), te = se, od = val("o" + i);
        if (se < nEnd) { te = se + 1; while (te < nEnd && qAt(te) === "0") te++; }
        // おろす数は「のこり」と同じ行で、そのすぐ右から左から入る（ほかの行には出さない）
        var orow = placeStart("o" + i, se + 1); orow.merged = true; orow.left = se < nEnd; orow.nEnd = nEnd;
        for (var c2 in orow.cells) tr.cells[c2] = orow.cells[c2];
        tr.o = orow; add(orow);
        if (od.d.length) te = se + od.d.length;
        se = te;
      }
      r = add(placeStart("r", 0)); r.free = true;   // あまりは下に別に書く
    }
    rows.forEach(function (row) {   // 入れる場所（わく）の列
      var p = st.pos[row.key] || 0;
      row.caret = rtl(row.key) ? row.end - p : row.start + p;
      // わり算のひく数・のこりは右はしでそろうので、まだ空のときは、わくをその右はしに出す
      if (!row.n && st.op === "div" && /^[st]\d/.test(row.key)) row.caret = row.end;
    });
    return rows;
  }

  // ---------- 入れる ----------
  function trim(k) {   // はしの空きを消す
    var v = val(k);
    if (rtl(k)) { while (v.d.length && v.d[0] === " ") { v.d.shift(); if (v.dot > 0) v.dot--; } }
    else { while (v.d.length && v.d[v.d.length - 1] === " ") v.d.pop(); }
    if (v.dot > v.d.length) v.dot = -1;
  }
  function typeDigit(k, ch) {
    var v = val(k), p = st.pos[k] || 0, n = v.d.length;
    if (rtl(k)) {
      if (p >= n) { if (n >= MAXLEN) return; while (v.d.length < p) { v.d.unshift(" "); if (v.dot >= 0) v.dot++; } v.d.unshift(ch); if (v.dot >= 0) v.dot++; }
      else v.d[n - 1 - p] = ch;
    } else {
      if (p >= n) { if (n >= MAXLEN) return; while (v.d.length < p) v.d.push(" "); v.d.push(ch); }
      else v.d[p] = ch;
    }
    st.pos[k] = p + 1;   // 次のマスへ（右から入る箱は左へ、左から入る箱は右へ）
  }
  // ⌫：わくの所の数字を消して、あいた所を詰める（2026-11-28 保護者の希望）。わくが数字のないところ（入れた数のとなり）なら、1つ前の数字を消す。
  // 1つの数字だけ直したいときは、わくをそこに合わせて新しい数字を押せば書きかわる（消さなくてよい）
  function backspace(k) {
    var v = val(k), p = st.pos[k] || 0, n = v.d.length;
    if (p >= n) { if (p <= 0) return; p = n - 1; }
    var i = rtl(k) ? n - 1 - p : p;
    if (i < 0 || i >= n) return;
    v.d.splice(i, 1);
    if (v.dot > i) v.dot--;
    if (v.dot > v.d.length) v.dot = -1;
    st.pos[k] = Math.min(p, v.d.length);
    trim(k);
  }
  function moveCaret(k, dir) {   // dir：-1 左・+1 右
    var v = val(k), p = st.pos[k] || 0, n = v.d.length;
    p += rtl(k) ? -dir : dir;
    st.pos[k] = Math.max(0, Math.min(p, Math.min(n + 1, MAXLEN)));
  }
  function toggleDot(k) {   // わくの左に小数点（右から入る箱）／わくの左に小数点（左から入る箱は、いま入れた数字の右）
    var v = val(k), p = st.pos[k] || 0, at = rtl(k) ? v.d.length - p : p;
    if (at < 0 || at > v.d.length) return;
    v.dot = v.dot === at ? -1 : at;
  }
  // ---------- くり上がり・なおす ----------
  var lastRows = [];
  function rowOf(key) { for (var i = 0; i < lastRows.length; i++) if (lastRows[i].key === key) return lastRows[i]; return null; }
  function tapCell(key, col) {   // マスをタップ：くり上がりのマスならそこに入れる。数の行なら、わくをそこへ
    st.mark = null; st.cur = key;
    var r = rowOf(key); if (!r) return;
    var n = val(key).d.length, p = rtl(key) ? r.end - col : col - r.start;
    st.pos[key] = Math.max(0, Math.min(p, n));
  }
  // t："mk"＝わくの数字に、ななめの線と右上の小さい数（もう一度押すと消す）
  //    "ca"＝わくのマスの左上にくり上がりの小さい数。次に押す数字が左上へ、その次の数字はふつうにマスへ入る
  function markAt(key, t) {
    var r = rowOf(key); if (!r || r.free || r.merged) return;
    var col = r.caret, x = r.cells[col];
    if (col == null) return;
    if (!st[t][key]) st[t][key] = {};
    if (t === "mk") {
      if (!x || !x.ch || x.ghost) return;   // 線を引くのは数字だけ
      if (st.mk[key][col] != null) { delete st.mk[key][col]; return; }
      st.mk[key][col] = "";
    } else if (st.ca[key][col] == null) st.ca[key][col] = "";
    st.mark = { t: t, key: key, col: col };
  }
  // 答えの行の数字が、どの数から計算されるか（その数の数字がある列を返す）。いちばん上のけたを見分けるのにつかう
  function srcCols(key) {
    var cols = {}, o = st.op, i, c, r, src = [], shift = 0;
    function put(k, sh) { var rr = rowOf(k); if (!rr) return; for (var cc in rr.cells) if (rr.cells[cc].ch && !rr.cells[cc].ghost) cols[+cc + sh] = true; }
    if (o === "add" && key === "ans") src = ["a", "b"];
    else if (o === "mul" && key === "ans" && partCount()) { for (i = 1; i <= partCount(); i++) src.push("p" + i); }
    else if (o === "mul" && (key === "ans" || key.charAt(0) === "p")) { src = ["a"]; shift = key === "ans" ? 0 : -(+key.slice(1) - 1); }
    else if (o === "div" && key.charAt(0) === "s") {   // ひく数＝わる数×商の1けた。わる数を右はしでそろえて見る
      r = rowOf(key); var nr = rowOf("n");
      if (!r || !nr || !nr.divisor) return null;
      for (c in nr.divisor) if (nr.divisor[c].ch) cols[+c + r.end + 2] = true;
      c = 0; for (i in cols) c++;
      return c ? cols : null;
    }
    else return null;
    for (i = 0; i < src.length; i++) put(src[i], shift);
    c = 0; for (i in cols) c++;
    return c ? cols : null;
  }
  // いちばん上のけた：その列には数があって、1つ左の列にはない
  function isTopCol(key, col) { var s = srcCols(key); return !!(s && s[col] && !s[col - 1]); }
  function typeMark(k) {
    var m = st.mark, o = st[m.t][m.key] || {}, cur = o[m.col] || "";
    if (o[m.col] == null) return;
    if (m.t === "ca") {   // くり上がり：1けただけ入れて、マスへの入力にもどる。⌫ はくり上がりを消す
      if (k === "back") delete o[m.col]; else o[m.col] = k;
      st.mark = null;
      // いちばん上のけたなら、次にマスの数字を入れたとき、くり上がりの数をそのまま左のマスに入れる（8＋5 の 13 など。2026-11-28 保護者の希望）
      if (k !== "back" && isTopCol(m.key, m.col)) st.pend = { key: m.key, col: m.col, pos: st.pos[m.key] || 0, d: k };
      return;
    }
    if (k === "back") cur = cur.slice(0, -1); else cur = cur.length >= 2 ? k : cur + k;   // 2けたまで（10・12 など）
    o[m.col] = cur;
  }
  function dropEmptyCarry() {   // 入れずに終えたくり上がりの空きを消す
    var m = st.mark;
    if (m && m.t === "ca" && st.ca[m.key] && st.ca[m.key][m.col] === "") delete st.ca[m.key][m.col];
  }
  function act(k) {
    var pend = st.pend; if (k !== "side") st.pend = null;   // いちばん上のけたのくり上がりは、すぐ次の数字のときだけ
    if (k === "close") { close(); return; }
    if (k === "side") { side = side === "left" ? "right" : "left"; render(); return; }
    if (k.indexOf("tool:") === 0) { tool = k.slice(5); render(); return; }
    if (k === "guide") { if (typeof KeisanDogu !== "undefined") KeisanDogu.toggleGuide(); render(); return; }
    if (other()) { other().act(k); render(); return; }
    if (k.indexOf("op:") === 0) { fresh(k.slice(3)); render(); return; }
    if (k === "new") { fresh(st.op); render(); return; }
    if (k.indexOf("box:") === 0) { dropEmptyCarry(); st.cur = k.slice(4); st.mark = null; render(); return; }
    if (k.indexOf("cell:") === 0) { dropEmptyCarry(); tapCell(k.split(":")[1], +k.split(":")[2]); render(); return; }
    var key = st.cur;
    if (st.mark && (/^\d$/.test(k) || k === "back")) { typeMark(k); render(); return; }
    dropEmptyCarry(); st.mark = null;
    if (k === "fix" || k === "carry") { markAt(key, k === "fix" ? "mk" : "ca"); render(); return; }
    if (k === "next") {
      var o = order(), i = o.indexOf(key);
      if (st.op === "div" && key.charAt(0) === "t") {
        // わり算：「のこり」のあとは、おろす数へ（もうおろす数字がなければ、あまりへ）
        var orr = rowOf("o" + key.slice(1));
        if (orr && orr.left) { st.cur = "o" + key.slice(1); st.pos[st.cur] = val(st.cur).d.length; }
        else st.cur = "r";
      } else if (st.op === "div" && key.charAt(0) === "o") {
        // おろしたら商にもどって次の数字を書く（商をもう書いてあれば、もう一度「つぎへ」で次のひく数へ）
        if (key === "o" + st.steps) st.steps++;
        st.cur = "q"; st.pos.q = val("q").d.length;
      } else if (st.op === "div" && key === "q") {
        var j = 1; while (j <= st.steps && val("s" + j).d.length) j++;
        // 商に0を書いたら（まだわれない）、もう1つおろしにもどる
        var po = rowOf("o" + (j - 1)), qd = val("q").d;
        if (po && po.n && qd[qd.length - 1] === "0" && po.start + po.n - 1 < po.nEnd) { st.cur = po.key; st.pos[po.key] = po.n; }
        else { if (j > st.steps) st.steps = j; st.cur = "s" + j; }
      } else if (i >= 0 && i + 1 < o.length) st.cur = o[i + 1];
    } else if (k === "left" || k === "right") moveCaret(key, k === "left" ? -1 : 1);
    else if (k === "clear") { st.v[key] = { d: [], dot: -1 }; st.pos[key] = 0; st.mk[key] = {}; st.ca[key] = {}; }
    else if (k === "back") backspace(key);
    else if (k === "dot") toggleDot(key);
    else if (/^\d$/.test(k)) {
      var top = pend && pend.key === key && (st.pos[key] || 0) === pend.pos;
      typeDigit(key, k);
      if (top) { if (st.ca[key]) delete st.ca[key][pend.col]; typeDigit(key, pend.d); }   // 13 のように左のマスへ
    }
    render();
  }

  // ---------- 画面 ----------
  function btn(text, k, cls) { var b = el("button", "hs-b" + (cls ? " " + cls : ""), text); b.type = "button"; b.setAttribute("data-k", k); return b; }
  function make() {
    panel = el("div", "hissan"); panel.id = "hissanPanel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "筆算");
    document.body.appendChild(panel);
    panel.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== panel && !t.getAttribute("data-k")) t = t.parentNode;
      if (!t || t === panel) return;
      act(t.getAttribute("data-k"));
    });
    panel.addEventListener("change", function (e) {   // プルダウン
      var t = e.target;
      if (t && t.tagName === "SELECT" && t.getAttribute("data-pre")) act(t.getAttribute("data-pre") + t.value);
    });
    document.addEventListener("keydown", function (e) {   // PC で試すとき用
      if (!panel || panel.hidden) return;
      var tg = e.target && e.target.tagName;
      if (e.target && e.target.id === "dgKbdInput" && e.key === "Enter") { e.preventDefault(); act("kbdok"); return; }   // 文字の欄で改行＝入れる
      if ((tg === "INPUT" || tg === "TEXTAREA") && !e.target.readOnly) return;
      var map = { Backspace: "back", Delete: "clear", ".": "dot", Enter: "next", ArrowLeft: "left", ArrowRight: "right", Escape: "close", "*": "times", "=": "eq", x: "x", "(": "t:(", ")": "t:)", "+": "t:＋", "-": "t:－", "/": "t:÷" };
      var k = /^\d$/.test(e.key) ? e.key : map[e.key];
      if (!k) return;
      e.preventDefault(); e.stopPropagation();
      act(k);
    }, true);
  }

  function render() {
    if (!panel) return;
    panel.className = "hissan " + side;
    panel.textContent = "";
    var tabs = el("div", "hs-bar hs-tabs"), ot = other();
    // 道具のタブは、道具（js/game/dogu.js）を読みこんでいるときだけ出す
    if (typeof KeisanDogu !== "undefined") TOOLS.forEach(function (x) {
      var b = btn(x.name, "tool:" + x.key, "hs-tab"); b.setAttribute("aria-pressed", String(x.key === tool)); tabs.appendChild(b);
    });
    tabs.appendChild(el("span", "hs-sep"));
    var sd = btn(side === "left" ? "▶" : "◀", "side"); sd.setAttribute("aria-label", side === "left" ? "右へうごかす" : "左へうごかす");
    tabs.appendChild(sd);
    tabs.appendChild(btn("とじる", "close", "hs-close"));
    if (typeof KeisanDogu !== "undefined") panel.appendChild(tabs);
    var bar = el("div", "hs-bar");
    if (ot) {   // 連除法・樹形図
      ot.bar(bar);
      panel.appendChild(bar);
      if (ot.steps) panel.appendChild(ot.steps());   // 書く順番の手引き
      var oa = el("div", "hs-area hs-" + tool); oa.appendChild(ot.sheet()); panel.appendChild(oa);
      var ow = el("div", "hs-kwrap"), okp = el("div", "hs-keys");
      ow.appendChild(el("p", "hs-now", ot.hint())); ot.keys(okp); ow.appendChild(okp);
      panel.appendChild(ow);
      var oc = oa.querySelector(".caret, .sel");
      if (oc && oc.scrollIntoView) { try { oc.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) { /* 古い Safari */ } }
      return;
    }
    var sl = el("select", "dg-sel"); sl.setAttribute("data-pre", "op:"); sl.setAttribute("aria-label", "計算");   // プルダウン（2026-11-29）
    OPS.forEach(function (x) { var o = el("option", null, x.sign + "　" + x.name); o.value = x.key; if (x.key === st.op) o.selected = true; sl.appendChild(o); });
    bar.appendChild(sl);
    bar.appendChild(el("span", "hs-sep"));
    bar.appendChild(btn("あたらしく", "new"));
    if (typeof KeisanDogu === "undefined") { bar.appendChild(sd); bar.appendChild(btn("とじる", "close", "hs-close")); }   // 道具のタブがないときは、この行に
    panel.appendChild(bar);

    var area = el("div", "hs-area");
    area.appendChild(sheet());
    panel.appendChild(area);
    panel.appendChild(keypad());
    var c = area.querySelector(".hs-row.cur");
    if (c && c.scrollIntoView) { try { c.scrollIntoView({ block: "nearest" }); } catch (e) { /* 古い Safari */ } }
  }

  function sheet() {
    var rows = layout(), lo = 0, hi = 0, i;
    lastRows = rows;
    rows.forEach(function (r) {
      if (r.free || (r.merged && !r.n && r.key !== st.cur)) return;   // まだ空のおろす数は、はばに入れない
      for (var c in r.cells) { c = +c; if (c < lo) lo = c; if (c > hi) hi = c; }
      if (r.end > hi) hi = r.end; if (r.start < lo) lo = r.start;
      if (r.key === st.cur) { if (r.caret < lo) lo = r.caret; if (r.caret > hi) hi = r.caret; }
      if (r.dstart != null && r.dstart < lo) lo = r.dstart;
    });
    var signCol = st.op === "div" ? null : lo - 1;
    if (signCol != null) lo = signCol;
    var box = el("div", "hs-sheet hs-" + st.op);
    rows.forEach(function (r) {
      if (r.merged) return;   // おろす数は「のこり」の行の中に出す
      var cur = r.key === st.cur, oCur = !!(r.o && r.o.key === st.cur);
      var mks = st.mk[r.key] || {}, cas = st.ca[r.key] || {}, hasMk = false;
      for (var mm in mks) hasMk = true;
      for (mm in cas) hasMk = true;
      var line = el("div", "hs-row" + (cur || oCur || (r.divisor && st.cur === "d") ? " cur" : "") + (r.free ? " free" : "") + (hasMk ? " mk" : ""));
      line.setAttribute("data-k", "box:" + r.key);
      line.appendChild(el("span", "hs-lab", r.divisor ? (st.cur === "d" ? "わる数" : "わる数）わられる数") : label(r.key)));
      var cellsBox = el("span", "hs-cells");
      if (r.free) {   // あまり：左から
        var v = val(r.key), p = st.pos[r.key] || 0;
        for (i = 0; i < Math.max(v.d.length, p + 1, 1); i++) {
          var fc = cellEl(v.d[i] && v.d[i] !== " " ? v.d[i] : "", v.dot >= 1 && i === v.dot - 1, cur);
          if (cur && i === p) fc.className += " caret";
          cellsBox.appendChild(fc);
        }
      } else {
        for (var c = lo; c <= hi; c++) {
          var x = r.cells[c], d;
          if (r.sign && c === signCol) { d = cellEl(r.sign, false, false); d.className += " sign"; }
          else if (r.divisor && c === -1) { d = cellEl(")", false, false); d.className += " brk"; }
          else if (r.divisor && (r.divisor[c] || c === r.dcaret || (c === -2 && !val("d").d.length))) {
            var dc = r.divisor[c];
            d = cellEl(dc ? dc.ch : "", dc && dc.dot, st.cur === "d");
            if (c === r.dcaret) d.className += " caret";
            else if (!dc) d.className += " ph";   // まだ書いていないわる数の場所
            d.setAttribute("data-k", "box:d");
          }
          else {
            var inO = !!(r.o && c >= r.o.start && (c <= r.o.end || c === r.o.caret));
            d = cellEl(x ? x.ch : "", x && x.dot, inO ? oCur : cur);
            if (x && x.ghost) d.className += " ghost";
            if (cur && c === r.caret && (!st.mark || st.mark.t === "ca")) d.className += " caret";
            if (oCur && c === r.o.caret) d.className += " caret";
            d.setAttribute("data-k", "cell:" + (inO ? r.o.key : r.key) + ":" + c);
            if (mks[c] != null) {
              d.className += " x";
              var sm = el("span", "hs-sm", mks[c]);
              if (st.mark && st.mark.t === "mk" && st.mark.key === r.key && st.mark.col === c) sm.className += " mking";
              d.appendChild(sm);
            }
            if (cas[c] != null) {
              var sc = el("span", "hs-sm ca", cas[c]);   // 左上
              if (st.mark && st.mark.t === "ca" && st.mark.key === r.key && st.mark.col === c) sc.className += " mking";
              d.appendChild(sc);
            }
            var inSpan = r.n && c >= r.start && c <= r.end;
            if (r.line && (st.op === "div" ? inSpan : true)) d.className += " line";
            if (r.top && c >= 0) d.className += " top";
          }
          cellsBox.appendChild(d);
        }
      }
      line.appendChild(cellsBox);
      box.appendChild(line);
    });
    return box;
  }
  function cellEl(ch, dot, on) { return el("span", "hs-cell" + (dot ? " dot" : "") + (on && ch ? " on" : ""), ch); }
  function keypad() {
    var kp = el("div", "hs-keys");
    ["1", "2", "3", "4", "5", "back", "6", "7", "8", "9", "0", "dot"].forEach(function (k) {
      kp.appendChild(btn(k === "back" ? "⌫" : k === "dot" ? "." : k, k, k === "back" ? "hs-back" : ""));
    });
    kp.appendChild(btn("◀", "left", "hs-shift"));
    kp.appendChild(btn("▶", "right", "hs-shift"));
    kp.appendChild(btn("くり上がり", "carry", "hs-fix hs-ca"));
    kp.appendChild(btn("✕ なおす", "fix", "hs-fix"));
    kp.appendChild(btn("消す", "clear", "hs-clear"));
    kp.appendChild(btn("つぎへ ↵", "next", "hs-next"));
    var now = el("p", "hs-now", st.mark ? (st.mark.t === "ca" ? "くり上がりの数 → マスの数 の順に押す（8×3 なら 2 → 4）" : "右上に小さい数を入れる（10 などの2けたも）") :
      "いま：" + label(st.cur) + (rtl(st.cur) ? "（右から入る）" : st.cur.charAt(0) === "o" && st.op === "div" ? "（わられる数から、次の数字をおろす）" : "") + "　◀ ▶ でわくを動かせる");
    var wrap = el("div", "hs-kwrap"); wrap.appendChild(now); wrap.appendChild(kp);
    return wrap;
  }

  // ---------- ひらく・とじる ----------
  function open() {
    if (!panel) make();
    if (!st) fresh("add");
    panel.hidden = false;
    openers.forEach(function (b) { b.setAttribute("aria-pressed", "true"); });
    render();
  }
  function close() {
    if (panel) panel.hidden = true;
    openers.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
  }
  function toggle() { if (panel && !panel.hidden) close(); else open(); }
  // 新しい試練・書庫をひらいたときに白紙にもどす
  function reset() { close(); st = null; if (typeof KeisanDogu !== "undefined") KeisanDogu.reset(); }
  // 画面の「筆算」ボタンをつなぐ
  function attach(id) {
    var b = $(id); if (!b) return;
    openers.push(b);
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", toggle);
  }

  // メモは問いごとに1枚（key＝問いを見分ける文字。試練なら教科、書庫なら問いの id）
  function memoKey(k) { if (typeof KeisanDogu !== "undefined") KeisanDogu.memoKey(k); if (panel && !panel.hidden && tool === "memo") render(); }
  return { open: open, close: close, reset: reset, attach: attach, memoKey: memoKey };
})();
