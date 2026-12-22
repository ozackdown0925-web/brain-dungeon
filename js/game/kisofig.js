// 基礎トレの図（2026-12-21 保護者「図なしで聞くのは無理がある。塾の解き方を知らない大人でも何を聞かれているかわからない」）。
// 塾の「学習の留意点」でかいている図と同じ形を、数に合わせて SVG でかく：
//   senbun 線分図（和差算・平均）・tree 計算の順序（トーナメント）・tape 分数のテープ図・ueki 植木算・ban 番号の旗・
//   nori テープとのりしろ・shuki 周期を長方形に・cal 日暦算の長方形・tousa 等差数列・venn ベン図・menseki 面積図・
//   line 数直線（倍数の個数）・bus 時間の線（公倍数）・pairs かけ算の組（約数）
//   box 直方体の見取り図（角を取る・角すい）・prism 角柱・cyl 円柱・nprism N角柱・conenet 円すいの展開図・circ 円・ougi おうぎ形・lens レンズ型・en3 3つの円・nito 円と二等辺三角形（角をタップ）・rpoly 多角形・t30 30度の三角形（2026-12-21 下期の図形）・table 表・jun 大小くらべ・heimen 平均の面積図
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
    f.rows.forEach(function (r) { L = Math.max(L, 12 + String(r.n).length * 14); });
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


  // ---- 立体（2026-12-21 下期の図形）：斜めから見た見取り図。x＝横、y＝おく（たて）、z＝高さ ----
  function proj(o, sc) { return function (x, y, z) { return [o[0] + (x + y * 0.55) * sc, o[1] - (z + y * 0.45) * sc]; }; }
  function seg(svg, P, a, b, cls) { var p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); line(svg, p[0], p[1], q[0], q[1], cls || "kf-line"); }
  function lab(svg, P, a, b, t, dx, dy, cls) { var p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); text(svg, (p[0] + q[0]) / 2 + (dx || 0), (p[1] + q[1]) / 2 + (dy || 0), t, cls || "kf-diff"); }
  function poly(svg, P, pts, cls) { svg.appendChild(mk("polygon", { points: pts.map(function (v) { var p = P(v[0], v[1], v[2]); return p[0] + "," + p[1]; }).join(" "), "class": cls })); }
  // f: { b 横, a おく, c 高さ, lb, la, lc（ラベル）, cut（角から取る立方体の1辺）, pyr: "sq" | "tri" }
  function box(f) {
    var W = 340, H = 170, b = f.b, a = f.a, c = f.c;
    var sc = Math.min(200 / (b + a * 0.55), 130 / (c + a * 0.45)), P = proj([40, H - 22], sc), svg = svgOf(W, H, "立体の見取り図");
    var hid = "kf-hidden";
    if (f.pyr) {
      poly(svg, P, f.pyr === "sq" ? [[0, 0, 0], [b, 0, 0], [b, a, 0], [0, a, 0]] : [[0, 0, 0], [b, 0, 0], [0, a, 0]], "kf-hi-face");
    }
    var soft = f.pyr ? "kf-soft-line" : "kf-line";
    if (!f.cut) {
      [[[0, 0, 0], [b, 0, 0]], [[b, 0, 0], [b, a, 0]], [[b, a, 0], [b, a, c]], [[0, a, c], [b, a, c]], [[0, 0, 0], [0, 0, c]], [[0, 0, c], [0, a, c]], [[0, 0, c], [b, 0, c]], [[b, 0, c], [b, 0, 0]], [[b, 0, c], [b, a, c]]].forEach(function (e) { seg(svg, P, e[0], e[1], soft); });
    } else {
      var s = f.cut;
      [[[0, 0, 0], [b, 0, 0]], [[b, 0, 0], [b, a, 0]], [[b, a, 0], [b, a, c]], [[0, a, c], [b, a, c]], [[0, 0, 0], [0, 0, c]], [[0, 0, c], [0, a, c]],
       [[0, 0, c], [b - s, 0, c]], [[b - s, 0, c], [b - s, 0, c - s]], [[b - s, 0, c - s], [b, 0, c - s]], [[b, 0, c - s], [b, 0, 0]],
       [[b, 0, c - s], [b, s, c - s]], [[b, s, c - s], [b, s, c]], [[b, s, c], [b, a, c]], [[b - s, 0, c], [b - s, s, c]], [[b - s, s, c], [b, s, c]],
       [[b - s, s, c - s], [b - s, s, c]], [[b - s, s, c - s], [b - s, 0, c - s]], [[b - s, s, c - s], [b, s, c - s]]].forEach(function (e) { seg(svg, P, e[0], e[1]); });
      lab(svg, P, [b - s, 0, c - s], [b, 0, c - s], f.ls || s + "cm", 0, 16);
    }
    [[[0, a, 0], [b, a, 0]], [[0, a, 0], [0, 0, 0]], [[0, a, 0], [0, a, c]]].forEach(function (e) { seg(svg, P, e[0], e[1], hid); });
    if (f.pyr) {
      var top = [0, 0, c], base = f.pyr === "sq" ? [[b, 0, 0], [b, a, 0], [0, a, 0], [0, 0, 0]] : [[b, 0, 0], [0, a, 0], [0, 0, 0]];
      base.forEach(function (v) { seg(svg, P, top, v, v[1] === a && v[0] === 0 ? "kf-hidden-red" : "kf-red"); });
      for (var i = 0; i < base.length; i++) { var u = base[i], v = base[(i + 1) % base.length]; seg(svg, P, u, v, (u[1] === a && u[0] === 0) || (v[1] === a && v[0] === 0) ? "kf-hidden-red" : "kf-red"); }
      var pt = P(0, 0, c / 2); text(svg, pt[0] - 6, pt[1] + 4, "高さ", "kf-addt", "end");
    }
    lab(svg, P, [0, 0, 0], [b, 0, 0], f.lb, 0, 18);
    lab(svg, P, [b, 0, 0], [b, a, 0], f.la, 22, 10);
    lab(svg, P, [b, a, 0], [b, a, c], f.lc, 26, 0);
    return svg;
  }
  // ---- 角柱：底面（front）を正面に、高さはおくへ。pts＝底面の頂点（cm）、labs＝辺のラベル（pts[i]→pts[i+1]）、h＝高さ ----
  function prism(f) {
    var W = 340, H = 170, mxx = 0, mxy = 0;
    f.pts.forEach(function (p) { mxx = Math.max(mxx, p[0]); mxy = Math.max(mxy, p[1]); });
    var d = f.h, sc = Math.min(190 / (mxx + d * 0.55), 120 / (mxy + d * 0.45)), P = proj([40, H - 24], sc), svg = svgOf(W, H, "角柱の見取り図");
    var front = f.pts.map(function (p) { return [p[0], 0, p[1]]; }), back = f.pts.map(function (p) { return [p[0], d, p[1]]; });
    poly(svg, P, front, "kf-hi-face");
    var n = front.length;
    for (var i = 0; i < n; i++) {
      seg(svg, P, front[i], front[(i + 1) % n]);
      var hb = !!f.hide && f.hide.indexOf(i) >= 0, hb2 = !!f.hide && f.hide.indexOf((i + 1) % n) >= 0;
      seg(svg, P, back[i], back[(i + 1) % n], hb || hb2 ? "kf-hidden" : "kf-line");
      seg(svg, P, front[i], back[i], hb ? "kf-hidden" : "kf-line");
      if (f.labs && f.labs[i]) { var p = P(front[i][0], 0, front[i][1]), q = P(front[(i + 1) % n][0], 0, front[(i + 1) % n][1]); var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; var ox = f.lo ? f.lo[i][0] : 0, oy = f.lo ? f.lo[i][1] : 0; text(svg, mx + ox, my + oy, f.labs[i], "kf-diff"); }
    }
    var e = f.he || 0; lab(svg, P, front[e], back[e], "高さ " + f.lh, 34, 4, "kf-addt");
    if (!f.noBase) { var ctr = P(mxx * 0.4, 0, mxy * 0.35); text(svg, ctr[0], ctr[1], "底面", "kf-soft"); }
    return svg;
  }
  // ---- 円柱：r（半径ラベル）、h（高さラベル）----
  function cyl(f) {
    var W = 340, H = 170, cx = 130, rx = 70, ry = 20, top = 30, bot = 140, svg = svgOf(W, H, "円柱の見取り図");
    svg.appendChild(mk("ellipse", { cx: cx, cy: top, rx: rx, ry: ry, "class": "kf-hi-face" }));
    svg.appendChild(mk("path", { d: "M" + (cx - rx) + " " + bot + " A" + rx + " " + ry + " 0 0 0 " + (cx + rx) + " " + bot, "class": "kf-arcline" }));
    svg.appendChild(mk("path", { d: "M" + (cx - rx) + " " + bot + " A" + rx + " " + ry + " 0 0 1 " + (cx + rx) + " " + bot, "class": "kf-hidden" }));
    line(svg, cx - rx, top, cx - rx, bot); line(svg, cx + rx, top, cx + rx, bot);
    line(svg, cx, top, cx + rx, top, "kf-tick"); svg.appendChild(mk("circle", { cx: cx, cy: top, r: 3, "class": "kf-stop" }));
    text(svg, cx + rx / 2, top - 6, f.r, "kf-diff");
    text(svg, cx + rx + 10, (top + bot) / 2 + 5, f.h, "kf-addt", "start");
    if (f.note) text(svg, 250, 160, f.note, "kf-soft");
    return svg;
  }
  // ---- N角柱の形（面・辺・頂点の数）：n ----
  function nprism(f) {
    var W = 340, H = 160, n = f.n, cx = 120, rx = 70, ry = 24, top = 36, bot = 124, svg = svgOf(W, H, n + "角柱");
    var pts = [];
    for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2 + Math.PI / 2 + Math.PI / n; pts.push([cx + rx * Math.cos(t), ry * Math.sin(t)]); }
    var minX = 1e9, maxX = -1e9;
    pts.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); });
    for (var j = 0; j < n; j++) {
      var p = pts[j], q = pts[(j + 1) % n], back = p[1] < 0.5 && q[1] < 0.5 && !((p[0] <= minX + 0.5 || p[0] >= maxX - 0.5) && (q[0] <= minX + 0.5 || q[0] >= maxX - 0.5)) && (p[1] < -0.5 || q[1] < -0.5);
      line(svg, p[0], top + p[1], q[0], top + q[1]);
      line(svg, p[0], bot + p[1], q[0], bot + q[1], p[1] < -0.5 || q[1] < -0.5 ? (back ? "kf-hidden" : "kf-line") : "kf-line");
      var edge = p[0] <= minX + 0.5 || p[0] >= maxX - 0.5;
      line(svg, p[0], top + p[1], p[0], bot + p[1], p[1] < -0.5 && !edge ? "kf-hidden" : "kf-line");
    }
    svg.appendChild(mk("polygon", { points: pts.map(function (p) { return p[0] + "," + (top + p[1]); }).join(" "), "class": "kf-hi-face" }));
    text(svg, 218, 34, "上と下：底面", "kf-soft", "start");
    text(svg, 218, 52, f.nm || n + "角形", "kf-name", "start");
    text(svg, 218, 90, "まわり（側面）：", "kf-soft", "start");
    text(svg, 218, 108, "長方形", "kf-name", "start");
    return svg;
  }
  // ---- 円すいの展開図：bo（母線ラベル）、r（半径ラベル）、deg（中心角、なければ ？）----
  function conenet(f) {
    var W = 340, R = 66, ox = 100, oy = 76, r = 22, cy = oy + R + r + 8, H = cy + r + 8, svg = svgOf(W, H, "円すいの展開図");
    var deg = f.deg || 120, a0 = Math.PI / 2 - deg / 2 * Math.PI / 180, a1 = Math.PI / 2 + deg / 2 * Math.PI / 180;
    var p0 = [ox + R * Math.cos(a0), oy + R * Math.sin(a0)], p1 = [ox + R * Math.cos(a1), oy + R * Math.sin(a1)];
    svg.appendChild(mk("path", { d: "M" + ox + " " + oy + " L" + p0[0] + " " + p0[1] + " A" + R + " " + R + " 0 " + (deg > 180 ? 1 : 0) + " 1 " + p1[0] + " " + p1[1] + " Z", "class": "kf-hi-face" }));
    svg.appendChild(mk("circle", { cx: ox, cy: oy, r: 3, "class": "kf-stop" }));
    text(svg, ox, oy - 8, f.degl === "" ? "" : (f.degl || "？°"), "kf-addt");
    var r = 22;
    svg.appendChild(mk("circle", { cx: ox, cy: cy, r: r, "class": "kf-box" }));
    line(svg, ox, cy, ox + r, cy, "kf-tick"); text(svg, ox + r + 6, cy + 5, f.r, "kf-diff", "start");
    text(svg, 196, 40, f.bo, "kf-diff", "start");
    text(svg, 196, 58, "（おうぎ形の半径）", "kf-soft", "start");
    text(svg, 196, 96, "側面：おうぎ形", "kf-soft", "start"); text(svg, 196, 114, "底面：円", "kf-soft", "start");
    text(svg, 196, 150, "弧の長さ＝", "kf-name", "start"); text(svg, 196, 168, "底面の円周", "kf-name", "start");
    return svg;
  }

  // ---- 円（2026-12-21 下期の図形）：show "r"（半径）か "d"（直径）、lab ----
  function circ(f) {
    var W = 340, H = 150, cx = 120, cy = 75, R = 60, svg = svgOf(W, H, "円");
    svg.appendChild(mk("circle", { cx: cx, cy: cy, r: R, "class": f.area ? "kf-hi-face" : "kf-ringline" }));
    svg.appendChild(mk("circle", { cx: cx, cy: cy, r: 3, "class": "kf-stop" }));
    if (f.show === "d") { line(svg, cx - R, cy, cx + R, cy, "kf-tick"); text(svg, cx, cy - 8, f.lab, "kf-diff"); }
    else { line(svg, cx, cy, cx + R, cy, "kf-tick"); text(svg, cx + R / 2, cy - 8, f.lab, "kf-diff"); }
    text(svg, 200, 50, f.show === "d" ? "直径＝はしからはしまで" : "半径＝中心から円まで", "kf-soft", "start");
    text(svg, 200, 74, "直径＝半径×2", "kf-name", "start");
    text(svg, 200, 104, f.area ? "面積：中の黄色" : "円周：まわりの長さ", "kf-soft", "start");
    return svg;
  }
  // ---- おうぎ形：r（ラベル）、deg、arc（弧を太く）----
  function ougi(f) {
    var W = 340, H = 150, cx = 110, cy = 130, R = 90, svg = svgOf(W, H, "おうぎ形"), deg = f.deg;
    var a1 = -deg * Math.PI / 180, p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)];
    if (deg > 180) { cx = 110; cy = 76; R = 62; a1 = -deg * Math.PI / 180; p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)]; }
    var big = deg > 180 ? 1 : 0;
    svg.appendChild(mk("path", { d: "M" + cx + " " + cy + " L" + (cx + R) + " " + cy + " A" + R + " " + R + " 0 " + big + " 0 " + p1[0] + " " + p1[1] + " Z", "class": f.arc ? "kf-box" : "kf-hi-face" }));
    if (f.arc) svg.appendChild(mk("path", { d: "M" + (cx + R) + " " + cy + " A" + R + " " + R + " 0 " + big + " 0 " + p1[0] + " " + p1[1], "class": "kf-arc-hi" }));
    text(svg, cx + R / 2, cy + 18, f.r, "kf-diff");
    var am = a1 / 2;
    svg.appendChild(mk("path", { d: "M" + (cx + 18) + " " + cy + " A18 18 0 " + big + " 0 " + (cx + 18 * Math.cos(a1)) + " " + (cy + 18 * Math.sin(a1)), "class": "kf-arc" }));
    text(svg, cx + 34 * Math.cos(am), cy + 34 * Math.sin(am) + 5, deg + "°", "kf-addt");
    text(svg, 210, 30, f.arc ? "弧＝曲がった線（赤）" : "面積＝黄色の部分", "kf-soft", "start");
    text(svg, 210, 52, "中心角 " + deg + "°", "kf-name", "start");
    text(svg, 210, 74, "円の " + deg + "/360", "kf-name", "start");
    return svg;
  }
  // ---- 正方形の中の四分円2つ（レンズ型）：a（ラベル）----
  function lens(f) {
    var W = 340, H = 164, x0 = 40, y0 = 15, s = 120, svg = svgOf(W, H, "正方形と四分円");
    svg.appendChild(mk("path", { d: "M" + (x0 + s) + " " + y0 + " A" + s + " " + s + " 0 0 0 " + x0 + " " + (y0 + s) + " A" + s + " " + s + " 0 0 0 " + (x0 + s) + " " + y0 + " Z", "class": "kf-hi-face" }));
    rect(svg, x0, y0, s, s, "kf-box-open");
    svg.appendChild(mk("path", { d: "M" + (x0 + s) + " " + y0 + " A" + s + " " + s + " 0 0 0 " + x0 + " " + (y0 + s), "class": "kf-arcline" }));
    svg.appendChild(mk("path", { d: "M" + x0 + " " + (y0 + s) + " A" + s + " " + s + " 0 0 1 " + (x0 + s) + " " + y0, "class": "kf-arcline" }));
    text(svg, x0 + s / 2, y0 + s + 18, f.a, "kf-diff");
    text(svg, 190, 40, "四分円＝円の1/4", "kf-soft", "start");
    text(svg, 190, 64, "四分円が2つ重なった", "kf-soft", "start");
    text(svg, 190, 84, "ところが黄色", "kf-soft", "start");
    return svg;
  }
  // ---- 3つの円（大円の直径＝中円の直径＋小円の直径）：R, m（大・中の半径ラベル）----
  function en3(f) {
    var W = 340, H = 196, cy = 98, A = 22, C = 202, Bx = A + (C - A) * f.ratio, svg = svgOf(W, H, "3つの円");
    svg.appendChild(mk("circle", { cx: (A + C) / 2, cy: cy, r: (C - A) / 2, "class": "kf-ringline" }));
    svg.appendChild(mk("circle", { cx: (A + Bx) / 2, cy: cy, r: (Bx - A) / 2, "class": "kf-ringline" }));
    svg.appendChild(mk("circle", { cx: (Bx + C) / 2, cy: cy, r: (C - Bx) / 2, "class": "kf-ringline" }));
    line(svg, A, cy, C, cy, "kf-tick");
    [[A, "A"], [Bx, "B"], [C, "C"]].forEach(function (p) { svg.appendChild(mk("circle", { cx: p[0], cy: cy, r: 3, "class": "kf-stop" })); text(svg, p[0], cy + 18, p[1], "kf-name"); });
    text(svg, 216, 40, "大円：直径AC", "kf-soft", "start"); text(svg, 216, 58, f.big, "kf-diff", "start");
    text(svg, 216, 86, "中円：直径AB", "kf-soft", "start"); text(svg, 216, 104, f.mid, "kf-diff", "start");
    text(svg, 216, 132, "小円：直径BC", "kf-soft", "start");
    return svg;
  }
  // ---- 円の中心と半径の三角形：top（中心の角のラベル）、base（A の角のラベル）、tap（角をタップ）----
  function nito(f) {
    var W = 340, H = 200, cx = 105, cy = 98, R = 92, svg = svgOf(W, H, "円と三角形");
    svg.appendChild(mk("circle", { cx: cx, cy: cy, r: R, "class": "kf-ringline" }));
    var th = (f.deg || 100) * Math.PI / 180, aA = Math.PI / 2 + th / 2, aB = Math.PI / 2 - th / 2;
    var O = [cx, cy], Ap = [cx + R * Math.cos(aA), cy + R * Math.sin(aA)], Bp = [cx + R * Math.cos(aB), cy + R * Math.sin(aB)];
    svg.appendChild(mk("polygon", { points: [O, Ap, Bp].map(function (p) { return p[0] + "," + p[1]; }).join(" "), "class": "kf-hi-face" }));
    function corner(P, Q1, Q2, lab, cls, v) {
      var u1 = [Q1[0] - P[0], Q1[1] - P[1]], u2 = [Q2[0] - P[0], Q2[1] - P[1]];
      var l1 = Math.sqrt(u1[0] * u1[0] + u1[1] * u1[1]), l2 = Math.sqrt(u2[0] * u2[0] + u2[1] * u2[1]);
      var m = [u1[0] / l1 + u2[0] / l2, u1[1] / l1 + u2[1] / l2], lm = Math.sqrt(m[0] * m[0] + m[1] * m[1]);
      var dd = P === O ? 30 : 26, x = P[0] + m[0] / lm * dd, y = P[1] + m[1] / lm * dd;
      if (v) { var g = mk("g", { "class": "kf-tap", "data-v": v }); g.appendChild(mk("circle", { cx: x, cy: y, r: 12, "class": "kf-tapc" })); g.appendChild(mk("text", { x: x, y: y + 5, "text-anchor": "middle", "class": "kf-name" }, "")); svg.appendChild(g); }
      else if (lab) text(svg, x, y + 5, lab, cls);
    }
    corner(O, Ap, Bp, f.top, "kf-addt", f.tap ? "角AOB" : null);
    corner(Ap, O, Bp, f.base, "kf-addt", f.tap ? "角OAB" : null);
    corner(Bp, O, Ap, f.other || "", "kf-addt", f.tap ? "角OBA" : null);
    text(svg, cx, cy - 8, "O", "kf-name"); text(svg, Ap[0] - 10, Ap[1] + 14, "A", "kf-name"); text(svg, Bp[0] + 10, Bp[1] + 14, "B", "kf-name");
    text(svg, 206, 40, "O：円の中心", "kf-soft", "start");
    text(svg, 206, 62, "OA・OB：半径", "kf-soft", "start");
    if (f.tap) text(svg, 206, 100, "角をタップ", "kf-name", "start");
    return svg;
  }

  // ---- 正多角形：n、mode "center"（中心と結ぶ）/ "diag"（1つの頂点から対角線）/ "tri"（三角形に分ける）/ "ext"（外角）、labs ----
  function rpoly(f) {
    var W = 340, H = 180, cx = 105, cy = 92, R = 78, n = f.n, svg = svgOf(W, H, "多角形"), P = [];
    for (var i = 0; i < n; i++) { var t = -Math.PI / 2 + i * 2 * Math.PI / n + (n % 2 ? 0 : Math.PI / n); P.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
    var cls = f.mode === "center" || f.mode === "tri" ? "kf-hi-face" : "kf-box";
    svg.appendChild(mk("polygon", { points: P.map(function (p) { return p[0] + "," + p[1]; }).join(" "), "class": cls }));
    if (f.mode === "center") {
      P.forEach(function (p) { line(svg, cx, cy, p[0], p[1], "kf-tick"); });
      svg.appendChild(mk("circle", { cx: cx, cy: cy, r: 3, "class": "kf-stop" }));
      var a = P[0], b = P[1];
      text(svg, cx + (a[0] + b[0] - 2 * cx) * 0.2, cy + (a[1] + b[1] - 2 * cy) * 0.2 + 5, "ア", "kf-addt");
      text(svg, a[0] + (cx - a[0]) * 0.15 + (b[0] - a[0]) * 0.12, a[1] + (cy - a[1]) * 0.15 + (b[1] - a[1]) * 0.12 + 5, "イ", "kf-diff");
    }
    if (f.mode === "diag" || f.mode === "tri") {
      for (var j = 2; j < n - 1; j++) line(svg, P[0][0], P[0][1], P[j][0], P[j][1], "kf-red");
      svg.appendChild(mk("circle", { cx: P[0][0], cy: P[0][1], r: 5, "class": "kf-flag" }));
      if (f.mode === "tri") for (var k = 1; k < n - 1; k++) { var gx = (P[0][0] + P[k][0] + P[k + 1][0]) / 3, gy = (P[0][1] + P[k][1] + P[k + 1][1]) / 3; text(svg, gx, gy + 5, "" + k, "kf-name"); }
    }
    if (f.mode === "ext") {
      var hi = Math.floor(n / 2), A = P[hi], B = P[(hi + 1) % n], dx = B[0] - A[0], dy = B[1] - A[1];
      line(svg, B[0], B[1], B[0] + dx * 0.6, B[1] + dy * 0.6, "kf-hidden");
      text(svg, B[0] + dx * 0.3, B[1] + dy * 0.3 + 18, "外角", "kf-addt");
      var C2 = P[(hi + 2) % n]; text(svg, B[0] + (C2[0] - B[0]) * 0.25 + 18, B[1] + (C2[1] - B[1]) * 0.25, "内角", "kf-diff");
    }
    (f.notes || []).forEach(function (t, i) { text(svg, 196, 34 + i * 22, t, i === (f.notes.length - 1) ? "kf-name" : "kf-soft", "start"); });
    return svg;
  }
  // ---- 30度の三角形：p（30°の角をはさむ辺 BC 側）、q（AB 側）----
  function t30(f) {
    var W = 340, H = 160, svg = svgOf(W, H, "30度の三角形"), B = [30, 130], C = [200, 130], L = 150, ang = 30 * Math.PI / 180;
    var A = [B[0] + L * Math.cos(ang), B[1] - L * Math.sin(ang)];
    svg.appendChild(mk("polygon", { points: [A, B, C].map(function (p) { return p[0] + "," + p[1]; }).join(" "), "class": "kf-hi-face" }));
    svg.appendChild(mk("path", { d: "M" + (B[0] + 30) + " " + B[1] + " A30 30 0 0 0 " + (B[0] + 30 * Math.cos(ang)) + " " + (B[1] - 30 * Math.sin(ang)), "class": "kf-arc" }));
    text(svg, B[0] + 44, B[1] - 6, "30°", "kf-addt");
    text(svg, (B[0] + C[0]) / 2, B[1] + 18, f.p, "kf-diff");
    text(svg, (A[0] + B[0]) / 2 - 14, (A[1] + B[1]) / 2 - 4, f.q, "kf-diff");
    text(svg, A[0], A[1] - 6, "A", "kf-name"); text(svg, B[0] - 10, B[1] + 4, "B", "kf-name"); text(svg, C[0] + 10, C[1] + 4, "C", "kf-name");
    if (f.h) {
      var D = [A[0], B[1]];
      line(svg, A[0], A[1], D[0], D[1], "kf-red");
      rect(svg, D[0] - 8, D[1] - 8, 8, 8, "kf-box-open");
      text(svg, D[0] + 14, (A[1] + D[1]) / 2 + 4, "高さ", "kf-diff", "start");
      text(svg, D[0], D[1] + 18, "D", "kf-name");
      text(svg, 232, 36, "ABD は正三角形を", "kf-soft", "start"); text(svg, 232, 54, "半分にした形", "kf-soft", "start");
      text(svg, 232, 84, "高さは", "kf-name", "start"); text(svg, 232, 104, "AB の半分", "kf-name", "start");
    }
    return svg;
  }

  // ---- 表（2026-12-21 下期）：head（見出し）、rows（行）、hi（[行, 列] の強調）、note、cw（列のはば）----
  function table(f) {
    var cols = (f.head || f.rows[0]).length, cw = f.cw || Math.min(70, Math.floor(300 / cols)), rh = f.rh || 30, W = 340;
    var nr = f.rows.length + (f.head ? 1 : 0), H = nr * rh + 20 + (f.note ? 24 : 0), x0 = (W - cw * cols) / 2, y0 = 10, svg = svgOf(W, H, "表");
    var all = (f.head ? [f.head] : []).concat(f.rows);
    all.forEach(function (row, i) {
      row.forEach(function (c, j) {
        var isHead = f.head && i === 0, ri = f.head ? i - 1 : i;
        var hi = (f.hi || []).some(function (h) { return h[0] === ri && h[1] === j && !isHead; });
        rect(svg, x0 + j * cw, y0 + i * rh, cw, rh, isHead ? "kf-tape" : hi ? "kf-hi" : "kf-box");
        text(svg, x0 + j * cw + cw / 2, y0 + i * rh + rh / 2 + 5, String(c), isHead || hi ? "kf-name" : "");
      });
    });
    if (f.note) text(svg, W / 2, H - 8, f.note, "kf-soft");
    return svg;
  }
  // ---- 大小くらべ（基準をまんなかに）：items [{ n, v（基準との差）, l（ラベル）}] ----
  function jun(f) {
    var W = 340, H = 170, x = 90, mid = 85, sc = 60 / Math.max.apply(null, f.items.map(function (it) { return Math.abs(it.v) || 1; })), svg = svgOf(W, H, "大小くらべ");
    line(svg, x, 15, x, 155, "kf-soft-line");
    text(svg, x, 12, "重い・多い", "kf-soft"); text(svg, x, 168, "軽い・少ない", "kf-soft");
    f.items.forEach(function (it) {
      var y = mid - it.v * sc;
      line(svg, x - 8, y, x + 8, y, "kf-line");
      text(svg, x - 14, y + 5, it.n, "kf-name", "end");
      if (it.l) text(svg, x + 16, y + 5, it.l, "kf-diff", "start");
    });
    if (f.brace) { var ya = mid - f.brace[0] * sc, yb = mid - f.brace[1] * sc; brace(svg, x + 120, Math.min(ya, yb), Math.max(ya, yb), f.braceL || "？"); }
    return svg;
  }
  // ---- 平均の面積図：a（今までの平均）、b（全体の平均）、c（次の点）----
  function heimen(f) {
    var W = 340, H = 160, L = 50, bot = 135, top = 20, svg = svgOf(W, H, "平均の面積図"), sc = (bot - top) / f.c;
    var xs = L + 170, xe = xs + 50;
    var ya = bot - f.a * sc, yb = bot - f.b * sc, yc = bot - f.c * sc;
    rect(svg, L, ya, xs - L, bot - ya, "kf-box");
    rect(svg, xs, yc, xe - xs, bot - yc, "kf-box");
    rect(svg, L, yb, xs - L, ya - yb, "kf-hi");
    rect(svg, xs, yc, xe - xs, yb - yc, "kf-hi");
    line(svg, L, yb, xe, yb, "kf-gapline");
    text(svg, (L + xs) / 2, (ya + yb) / 2 + 5, "ア", "kf-name"); text(svg, (xs + xe) / 2, (yc + yb) / 2 + 5, "イ", "kf-name");
    var near = ya - yb < 16;
    text(svg, L - 6, near ? ya + 14 : ya + 5, f.a + "点", "kf-name", "end"); text(svg, L - 6, near ? yb - 3 : yb + 2, f.b + "点", "kf-diff", "end"); text(svg, xe + 6, yc + 10, f.c + "点", "kf-name", "start");
    text(svg, (L + xs) / 2, bot + 16, "今までの回数 ？回", "kf-soft"); text(svg, (xs + xe) / 2, bot + 16, "1回", "kf-soft");
    text(svg, xe + 10, 70, "アとイは", "kf-diff", "start"); text(svg, xe + 10, 88, "同じ面積", "kf-diff", "start");
    return svg;
  }

  var KINDS = { senbun: senbun, tree: tree, tape: tape, ueki: ueki, ban: ban, nori: nori, shuki: shuki, cal: cal, tousa: tousa, venn: venn, menseki: menseki, line: numline, bus: bus, pairs: pairs, box: box, prism: prism, cyl: cyl, nprism: nprism, conenet: conenet, circ: circ, ougi: ougi, lens: lens, en3: en3, nito: nito, rpoly: rpoly, t30: t30, table: table, jun: jun, heimen: heimen };
  function draw(f) { var fn = KINDS[f && f.kind]; return fn ? fn(f) : null; }
  return { draw: draw };
})();
if (typeof module !== "undefined") module.exports = KisoFig;
