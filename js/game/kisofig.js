// 基礎トレの図（2026-12-21 保護者「図なしで聞くのは無理がある。塾の解き方を知らない大人でも何を聞かれているかわからない」）。
// 塾の「学習の留意点」でかいている図と同じ形を、数に合わせて SVG でかく：
//   senbun 線分図（和差算・平均）・tree 計算の順序（トーナメント）・tape 分数のテープ図・ueki 植木算・ban 番号の旗・
//   nori テープとのりしろ・shuki 周期を長方形に・cal 日暦算の長方形・tousa 等差数列・venn ベン図・menseki 面積図・
//   line 数直線（倍数の個数）・bus 時間の線（公倍数）・pairs かけ算の組（約数）
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var KisoFig = (function () {
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, at, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; }
  function svgOf(W, H, label) { return mk("svg", { viewBox: "0 0 " + W + " " + H, "class": "kiso-fig", role: "img", "aria-label": label }); }
  function line(svg, x1, y1, x2, y2, cls) { svg.appendChild(mk("line", { x1: x1, y1: y1, x2: x2, y2: y2, "class": cls || "kf-line" })); }
  function text(svg, x, y, t, cls, anchor) { svg.appendChild(mk("text", { x: x, y: y, "text-anchor": anchor || "middle", "class": cls || "" }, t)); }
  function rect(svg, x, y, w, h, cls) { svg.appendChild(mk("rect", { x: x, y: y, width: w, height: h, "class": cls || "kf-box" })); }
  function brace(svg, bx, y0, y1, label) {
    var ym = (y0 + y1) / 2;
    svg.appendChild(mk("path", { d: "M" + bx + " " + y0 + " q6 0 6 6 V" + (ym - 4) + " l4 4 l-4 4 V" + (y1 - 6) + " q0 6 -6 6", "class": "kf-brace" }));
    text(svg, bx + 14, ym + 5, label, "kf-total", "start");
  }
  // 横の大かっこ（下向き）
  function hbrace(svg, x0, x1, y, label, up) {
    var s = up ? -1 : 1, xm = (x0 + x1) / 2;
    svg.appendChild(mk("path", { d: "M" + x0 + " " + y + " q0 " + (6 * s) + " 6 " + (6 * s) + " H" + (xm - 4) + " l4 " + (4 * s) + " l4 " + (-4 * s) + " H" + (x1 - 6) + " q6 0 6 " + (-6 * s), "class": "kf-brace" }));
    text(svg, xm, y + (up ? -14 : 24), label, "kf-total");
  }

  // ---- 線分図：rows = [{ n, len, d, dl, add, cut, al }], total ----
  function senbun(f) {
    var W = 340, L = 40, R = 104, rowH = 34, top = 18, H = top + f.rows.length * rowH;
    var mx = 1;
    f.rows.forEach(function (r) { mx = Math.max(mx, r.len + (r.add || 0) + (r.cut || 0)); });
    var sc = (W - L - R) / mx, svg = svgOf(W, H, "線分図");
    f.rows.forEach(function (r, i) {
      var y = top + i * rowH + 10;
      text(svg, L - 8, y + 5, r.n, "kf-name", "end");
      var base = r.len - (r.d || 0), x = L + base * sc;
      line(svg, L, y, x, y); line(svg, L, y - 6, L, y + 6);
      if (r.d) {
        line(svg, x, y, x + r.d * sc, y); line(svg, x, y - 6, x, y + 6, "kf-tick");
        text(svg, x + r.d * sc / 2, y - 8, r.dl || "", "kf-diff");
        x += r.d * sc;
      }
      line(svg, x, y - 6, x, y + 6);
      var ex = r.add ? ["kf-add", "kf-addt", r.add] : r.cut ? ["kf-cut", "kf-cutt", r.cut] : null;
      if (ex) { line(svg, x, y, x + ex[2] * sc, y, ex[0]); text(svg, x + ex[2] * sc / 2, y - 8, r.al || "", ex[1]); }
    });
    brace(svg, W - R + 6, top + 2, top + (f.rows.length - 1) * rowH + 18, f.total);
    return svg;
  }

  // ---- 計算の順序（トーナメント）：leaves [3つ], first: 先に計算する組（0＝左の2つ、1＝右の2つ）, op1, op2, n1（先の答えの名前）, eq（右辺） ----
  function tree(f) {
    var W = 340, H = 150, svg = svgOf(W, H, "計算の順序のトーナメント");
    var xs = [70, 150, 230], yb = 128;
    f.leaves.forEach(function (t, i) { text(svg, xs[i], yb + 5, t, "kf-name"); });
    var pa = f.first === 0 ? [0, 1] : [1, 2], other = f.first === 0 ? 2 : 0;
    var x1 = (xs[pa[0]] + xs[pa[1]]) / 2, y1 = 88;
    line(svg, xs[pa[0]], yb - 12, x1, y1 + 8); line(svg, xs[pa[1]], yb - 12, x1, y1 + 8);
    svg.appendChild(mk("circle", { cx: x1, cy: y1, r: 13, "class": "kf-node" }));
    text(svg, x1, y1 + 5, f.op1, "kf-name");
    text(svg, x1 + (f.first === 0 ? -26 : 26), y1 + 5, "①", "kf-diff");
    if (f.n1) text(svg, x1 + (f.first === 0 ? 30 : -30), y1 + 5, f.n1, "kf-addt");
    var x2 = (x1 + xs[other]) / 2, y2 = 40;
    line(svg, x1, y1 - 13, x2, y2 + 8); line(svg, xs[other], yb - 12, x2, y2 + 8);
    svg.appendChild(mk("circle", { cx: x2, cy: y2, r: 13, "class": "kf-node" }));
    text(svg, x2, y2 + 5, f.op2, "kf-name");
    text(svg, x2 - 26, y2 + 5, "②", "kf-diff");
    line(svg, x2, y2 - 13, x2, 14); text(svg, x2 + 8, 16, "＝ " + f.eq, "kf-total", "start");
    text(svg, 300, 100, "①が先", "kf-soft");
    text(svg, 300, 52, "②が最後", "kf-soft");
    return svg;
  }

  // ---- 分数のテープ図：dn に分けて k こぬる。total（全体のラベル） ----
  function tape(f) {
    var W = 340, L = 20, R = 20, H = 84, svg = svgOf(W, H, "テープ図"), w = (W - L - R) / f.dn, y = 26;
    for (var i = 0; i < f.dn; i++) rect(svg, L + i * w, y, w, 26, i < f.k ? "kf-hi" : "kf-box");
    hbrace(svg, L, W - R, y - 4, f.total, true);
    text(svg, L + f.k * w / 2, y + 46, f.kl, "kf-addt");
    return svg;
  }

  // ---- 植木算：pat 0 両はし / 1 両はしに植えない / 2 まるく ----
  function ueki(f) {
    var W = 340, H = f.pat === 2 ? 170 : 150, svg = svgOf(W, H, "植木算の図");
    if (f.pat === 2) {
      var cx = 100, cy = 80, r = 52, n = 8;
      svg.appendChild(mk("circle", { cx: cx, cy: cy, r: r, "class": "kf-ring" }));
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2 - Math.PI / 2, b = (i + 0.5) / n * Math.PI * 2 - Math.PI / 2;
        svg.appendChild(mk("circle", { cx: cx + r * Math.cos(a), cy: cy + r * Math.sin(a), r: 6, "class": "kf-tree" }));
        text(svg, cx + (r + 14) * Math.cos(b), cy + (r + 14) * Math.sin(b) + 4, String(i + 1), "kf-soft");
      }
      text(svg, cx, cy + 5, f.where || "池", "kf-soft");
      text(svg, 180, 40, "● ＝ 木（8本）", "kf-name", "start");
      text(svg, 180, 64, "数字 ＝ 間（木と木の", "kf-name", "start");
      text(svg, 180, 84, "　　すきま）8か所", "kf-name", "start");
      text(svg, 180, 116, "まるいと、はしがない", "kf-soft", "start");
      text(svg, 180, 140, "木の数＝間の数", "kf-diff", "start");
      return svg;
    }
    var L = 34, R = 34, y = 44, gaps = 4, w = (W - L - R) / gaps, tn = 0;
    line(svg, L, y, W - R, y);
    for (var j = 0; j <= gaps; j++) {
      var x = L + j * w, end = j === 0 || j === gaps;
      if (end && f.pat === 1) { rect(svg, x - 7, y - 20, 14, 14, "kf-stop"); text(svg, x, y - 26, f.endName || "バス停", "kf-soft"); }
      else { svg.appendChild(mk("circle", { cx: x, cy: y, r: 6, "class": "kf-tree" })); tn++; text(svg, x, y - 14, "木" + tn, "kf-name"); }
      if (j < gaps) { text(svg, x + w / 2, y - 6, f.x + "m", "kf-diff"); text(svg, x + w / 2, y + 20, "間" + (j + 1), "kf-soft"); }
    }
    text(svg, W / 2, y + 48, "● ＝ 木（" + tn + "本）　間 ＝ すきま（" + gaps + "か所）", "kf-name");
    text(svg, W / 2, y + 72, f.pat === 0 ? "両はしに木があるので、木が1本多い" : "両はしはバス停なので、木が1本少ない", "kf-soft");
    text(svg, W / 2, y + 96, f.pat === 0 ? "木の数＝間の数＋1" : "木の数＝間の数－1", "kf-diff");
    return svg;
  }

  // ---- 番号の旗：a 番から b 番 ----
  function ban(f) {
    var W = 340, H = 92, L = 30, R = 30, y = 50, svg = svgOf(W, H, "番号の旗の図");
    var xs = [L, L + 70, W - R - 70, W - R], labs = [f.a + "番", (f.a + 1) + "番", (f.b - 1) + "番", f.b + "番"];
    line(svg, L, y, L + 70 + 30, y); line(svg, W - R - 70 - 30, y, W - R, y);
    text(svg, W / 2, y + 5, "……", "kf-soft");
    xs.forEach(function (x, i) { line(svg, x, y, x, y - 24); svg.appendChild(mk("path", { d: "M" + x + " " + (y - 24) + " l14 5 l-14 5 z", "class": "kf-flag" })); text(svg, x, y + 20, labs[i], "kf-name"); });
    text(svg, L + 35, y - 6, f.x + "m", "kf-diff"); text(svg, W - R - 35, y - 6, f.x + "m", "kf-diff");
    text(svg, W / 2, y + 38, "番号が1ふえると、間も1つ", "kf-soft");
    return svg;
  }

  // ---- テープとのりしろ ----
  function nori(f) {
    var W = 340, H = 104, svg = svgOf(W, H, "テープとのりしろの図"), tw = 100, ov = 24, x0 = 16, y = 30;
    for (var i = 0; i < 3; i++) rect(svg, x0 + i * (tw - ov), y + (i % 2) * 10, tw, 22, "kf-box kf-tape");
    for (var j = 1; j < 3; j++) rect(svg, x0 + j * (tw - ov), y + 10, ov, 12, "kf-hi");
    text(svg, x0 + (tw - ov) + ov / 2, y + 52, "のりしろ " + f.o + "cm", "kf-diff");
    text(svg, x0 + 3 * (tw - ov) + ov + 20, y + 20, "…" + f.n + "本", "kf-name", "start");
    text(svg, W / 2, y + 70, "テープとテープのあいだに、のりしろ", "kf-soft");
    return svg;
  }

  // ---- 周期を長方形に：p（1周期の中身の配列）, N（全体の個数）, hi（色をつける記号。なければなし） ----
  function shuki(f) {
    var k = f.p.length, q = Math.floor(f.N / k), m = f.N % k, cw = Math.min(34, 220 / k), W = 340, L = 74;
    var rows = [{ lab: "1周期目", n: k }, { lab: "2周期目", n: k }];
    if (q > 3) rows.push({ lab: "…", n: 0 });
    if (q >= 3) rows.push({ lab: q + "周期目", n: k });
    if (m) rows.push({ lab: "あまり", n: m, last: true });
    var rh = 30, H = 12 + rows.length * rh + 4, svg = svgOf(W, H, "周期を長方形にした図");
    rows.forEach(function (r, i) {
      var y = 10 + i * rh;
      text(svg, L - 8, y + 19, r.lab, r.last ? "kf-diff" : "kf-name", "end");
      if (!r.n) { text(svg, L + k * cw / 2, y + 19, "⋮", "kf-soft"); return; }
      for (var j = 0; j < r.n; j++) {
        var v = f.p[j], h = f.hi && v === f.hi;
        rect(svg, L + j * cw, y + 2, cw, 24, r.last ? "kf-hi" : "kf-box");
        text(svg, L + j * cw + cw / 2, y + 19, String(v), h ? "kf-diff" : "kf-name");
      }
    });
    text(svg, L + k * cw + 10, 30, "1周期 " + k + "個", "kf-soft", "start");
    return svg;
  }

  // ---- 日暦算の長方形：w1（1日目の曜日 0〜6）, days, q, m ----
  function cal(f) {
    var WD = ["日", "月", "火", "水", "木", "金", "土"], cw = 34, L = 74, W = 340;
    var rows = [{ lab: "1週目" }];
    if (f.q > 2) rows.push({ lab: "…" });
    if (f.q >= 2) rows.push({ lab: f.q + "週目" });
    if (f.m) rows.push({ lab: "あまり", last: true });
    var rh = 28, H = 34 + rows.length * rh, svg = svgOf(W, H, "日暦算の長方形の図");
    for (var j = 0; j < 7; j++) text(svg, L + j * cw + cw / 2, 22, WD[(f.w1 + j) % 7], "kf-name");
    rows.forEach(function (r, i) {
      var y = 30 + i * rh;
      text(svg, L - 8, y + 18, r.lab, r.last ? "kf-diff" : "kf-name", "end");
      if (r.lab === "…") { text(svg, L + 3.5 * cw, y + 18, "⋮", "kf-soft"); return; }
      var n = r.last ? f.m : 7;
      for (var c = 0; c < n; c++) rect(svg, L + c * cw, y + 2, cw, 22, r.last ? "kf-hi" : "kf-box");
    });
    return svg;
  }

  // ---- 等差数列：vals（はじめの数こ）, d, N（何番目まで）, last（N番目の数のラベル） ----
  function tousa(f) {
    var W = 340, H = 104, svg = svgOf(W, H, "等差数列の図"), xs = [30, 90, 150], y = 50;
    f.vals.slice(0, 3).forEach(function (v, i) { text(svg, xs[i], y, String(v), "kf-name"); text(svg, xs[i], y + 22, (i + 1) + "番目", "kf-soft"); });
    text(svg, 210, y, "……", "kf-soft");
    text(svg, 290, y, f.last, "kf-name"); text(svg, 290, y + 22, f.N + "番目", "kf-soft");
    for (var i = 0; i < 2; i++) { svg.appendChild(mk("path", { d: "M" + (xs[i] + 8) + " " + (y - 18) + " q22 -18 44 0", "class": "kf-arc" })); text(svg, xs[i] + 30, y - 30, "＋" + f.d, "kf-addt"); }
    text(svg, W / 2, H - 6, "はじめの数に ＋" + f.d + " を何回たす？（間の数と同じ）", "kf-diff");
    return svg;
  }

  // ---- ベン図 ----
  function venn(f) {
    var W = 340, H = 140, svg = svgOf(W, H, "ベン図");
    rect(svg, 8, 8, W - 16, H - 16, "kf-box");
    text(svg, 20, 28, "1〜" + f.N, "kf-soft", "start");
    svg.appendChild(mk("circle", { cx: 130, cy: 74, r: 48, "class": "kf-ringA" }));
    svg.appendChild(mk("circle", { cx: 200, cy: 74, r: 48, "class": "kf-ringB" }));
    text(svg, 104, 72, f.a + "の倍数", "kf-name"); text(svg, 104, 92, f.ca == null ? "" : f.ca + "個", "kf-soft");
    text(svg, 226, 72, f.b + "の倍数", "kf-name"); text(svg, 226, 92, f.cb == null ? "" : f.cb + "個", "kf-soft");
    text(svg, 165, 78, "両方", "kf-diff");
    text(svg, 300, 124, "どちらでもない", "kf-soft", "end");
    return svg;
  }

  // ---- 面積図（つるかめ算）：hi（大きい方の1つあたり）, lo, n（全部の個数）, hiName, loName, all（すべて○○にそろえたときの合計のラベル）, tot ----
  function menseki(f) {
    var W = 340, H = 150, L = 50, R = 120, top = 20, bot = 120, svg = svgOf(W, H, "面積図");
    var sc = (bot - top) / f.hi, yLo = bot - f.lo * sc, split = L + (W - L - R) * 0.45;
    // 実際の形：左が大きい方（たて hi）、右が小さい方（たて lo）
    rect(svg, L, top, split - L, bot - top, "kf-box");
    rect(svg, split, yLo, W - R - split, bot - yLo, "kf-box");
    if (f.allHi) rect(svg, split, top, W - R - split, yLo - top, "kf-gap");
    else rect(svg, L, top, split - L, yLo - top, "kf-gapline");
    text(svg, L - 6, top + 14, String(f.hi), "kf-name", "end");
    text(svg, W - R + 6, (yLo + bot) / 2 + 5, String(f.lo), "kf-name", "start");
    text(svg, (L + split) / 2, bot - 8, f.hiName + " ？", "kf-soft");
    text(svg, (split + W - R) / 2, bot - 8, f.loName + " ？", "kf-soft");
    hbrace(svg, L, W - R, bot + 4, "合わせて " + f.n, false);
    text(svg, W - R + 8, top + 18, f.allHi ? "点線の分が" : "", "kf-diff", "start");
    text(svg, W - R + 8, top + 36, f.allHi ? "たりない" : "", "kf-diff", "start");
    text(svg, W - R + 8, top + 64, "面積＝" + f.tot, "kf-name", "start");
    return svg;
  }

  // ---- 数直線（はんいの中の倍数）：L, H ----
  function numline(f) {
    var W = 340, Hh = 108, x0 = 20, x1 = W - 20, y = 50, svg = svgOf(W, Hh, "数直線");
    var xa = x0 + (x1 - x0) * 0.42;
    line(svg, x0, y, x1, y);
    [[x0, "1"], [xa - 14, String(f.L - 1)], [xa + 14, String(f.L)], [x1, String(f.H)]].forEach(function (p) { line(svg, p[0], y - 6, p[0], y + 6); text(svg, p[0], y + 22, p[1], "kf-name"); });
    svg.appendChild(mk("rect", { x: xa + 14, y: y - 8, width: x1 - xa - 14, height: 16, "class": "kf-hi" }));
    hbrace(svg, x0, x1, y - 12, "1〜" + f.H + " の倍数", true);
    text(svg, (x0 + xa - 14) / 2, y + 42, "ひく分（1〜" + (f.L - 1) + "）", "kf-cutt");
    text(svg, (xa + x1) / 2, y + 42, "求める分", "kf-addt");
    return svg;
  }

  // ---- 時間の線（バス）：a, b, l ----
  function bus(f) {
    var W = 340, H = 110, x0 = 40, x1 = W - 40, svg = svgOf(W, H, "バスが出る時こくの図"), span = f.l * 2, sc = (x1 - x0) / span;
    [[f.a, 34, "A"], [f.b, 70, "B"]].forEach(function (r) {
      text(svg, x0 - 10, r[1] + 5, r[2], "kf-name", "end");
      line(svg, x0, r[1], x1, r[1], "kf-soft-line");
      for (var t = 0; t <= span; t += r[0]) svg.appendChild(mk("circle", { cx: x0 + t * sc, cy: r[1], r: 4.5, "class": t % f.l === 0 ? "kf-tree-hi" : "kf-tree" }));
    });
    for (var t = 0; t <= span; t += f.l) { line(svg, x0 + t * sc, 22, x0 + t * sc, 82, "kf-gapline"); text(svg, x0 + t * sc, 100, t === 0 ? "始発" : t + "分後", "kf-diff"); }
    return svg;
  }

  // ---- かけ算の組（約数）：pairs（["1×12", …]）----
  function pairs(f) {
    var W = 340, n = f.pairs.length, cols = Math.min(4, n), rows = Math.ceil(n / cols), H = 20 + rows * 34, svg = svgOf(W, H, "かけ算の組"), cw = (W - 20) / cols;
    f.pairs.forEach(function (p, i) { var c = i % cols, r = Math.floor(i / cols); rect(svg, 10 + c * cw + 4, 10 + r * 34, cw - 8, 26, "kf-box"); text(svg, 10 + c * cw + cw / 2, 28 + r * 34, p, "kf-name"); });
    return svg;
  }

  var KINDS = { senbun: senbun, tree: tree, tape: tape, ueki: ueki, ban: ban, nori: nori, shuki: shuki, cal: cal, tousa: tousa, venn: venn, menseki: menseki, line: numline, bus: bus, pairs: pairs };
  function draw(f) { var fn = KINDS[f && f.kind]; return fn ? fn(f) : null; }
  return { draw: draw };
})();
if (typeof module !== "undefined") module.exports = KisoFig;
