// エンディングのエンドロール（2026-12-03 に作り、2026-12-04 保護者の希望でエンドロールに）。
// ボタンなし・タップで次へ・画面のスクロールなし。BGM はずっとタイトルの曲。
//   物語の文（絵なし、1文字ずつ）
//   → ノクトガルドの地図 → その地図を暗くして「旅の記録」（全体）
//   → ヴォルカマリンの地図 → 暗くして仲間1人目 → フロストクレスト → 仲間2人目 → フォレストヴェール → 仲間3人目
//   → 朝のタイトルの絵と Thank You For Playing → タップでおわり（バルコニーにもどり、宝箱と出口へ）
// 知恵の試練は、正解の数や割合は出さず、解いた問題の数だけ（2026-12-04 保護者：これだけがんばった、をほめる）。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Ending = (function () {
  var root = document.getElementById("endRoll");
  var bg = document.getElementById("rollBg");
  var storyEl = document.getElementById("endStory");
  var content = document.getElementById("rollContent");
  var hint = document.getElementById("rollHint");
  var MAPS = ["assets/maps/noctgard.png", "assets/maps/volcamarine.png", "assets/maps/frostcrest.png", "assets/maps/forestveil.png"];
  var MORNING = "assets/title_morning.jpg";
  var VER = (/v=(\d+)/.exec((document.getElementById("titleArt") || {}).getAttribute ? document.getElementById("titleArt").getAttribute("src") : "") || [0, "0"])[1];
  var CHAR_MS = 55, PARA_MS = 700, TAP_GUARD = 700, HINT_MS = 1800;
  var pages = [], page = -1, done = null, records = null;
  var paras = [], pi = 0, ci = 0, timer = null, telling = false, shownAt = 0, hintTimer = null;
  storyEl.setAttribute("data-src", storyEl.innerHTML);

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function row(label, value) { var d = el("div", "er-row"); d.appendChild(el("span", "", label)); d.appendChild(el("b", "", value)); return d; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function daysBetween(a, b) { var t = (new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000; return isFinite(t) ? Math.round(t) + 1 : 0; }
  function loadRecords() {
    var k = BDApi.getKey("player"), opts = { timeout: 30000 };
    function safe(p) { return p.then(function (r) { return r; }, function () { return null; }); }
    return Promise.all([safe(BDApi.call("history", {}, k, opts)), safe(BDApi.call("shelfHistory", {}, k, opts)), safe(BDApi.call("adventures", {}, k, opts))]);
  }

  // ---------- はじめる ----------
  function play(names, then) {
    done = then;
    storyEl.innerHTML = storyEl.getAttribute("data-src").replace("{names}", names);
    var g = GameState.get();
    pages = [{ kind: "story" }, { kind: "map", img: MAPS[0] }, { kind: "summary", img: MAPS[0] }];
    g.party.forEach(function (h, i) {
      var m = MAPS[Math.min(MAPS.length - 1, i + 1)];
      pages.push({ kind: "map", img: m }, { kind: "hero", img: m, hero: i });
    });
    pages.push({ kind: "thanks", img: MORNING });
    records = loadRecords();   // 知恵の試練・書庫・冒険の記録は、文を読んでいるあいだに読みこんでおく
    page = -1;
    root.hidden = false;
    Sound.bgm("title");
    next();
  }

  // ---------- ページをめくる ----------
  function next() {
    page++;
    if (page >= pages.length) { finishAll(); return; }
    var P = pages[page];
    shownAt = Date.now();
    hint.classList.remove("on");
    if (hintTimer) clearTimeout(hintTimer);
    root.className = "endroll " + P.kind;
    setBg(P.img || "", P.kind === "summary" || P.kind === "hero");
    storyEl.hidden = P.kind !== "story";
    content.textContent = "";
    content.classList.remove("on");
    if (P.kind === "story") { tell(); return; }
    if (P.kind === "summary") showSummary();
    else if (P.kind === "hero") showHero(GameState.get().party[P.hero]);
    else if (P.kind === "thanks") showThanks();
    if (window.Furi) Furi.apply(content);
    // 文字は、絵が暗くなってから出す
    setTimeout(function () { content.classList.add("on"); }, P.kind === "map" ? 0 : 500);
    hintTimer = setTimeout(function () { hint.classList.add("on"); }, P.kind === "map" ? HINT_MS + 600 : HINT_MS);
  }
  function setBg(src, dim) {
    if (!src) { bg.classList.remove("on"); bg.removeAttribute("src"); return; }
    var url = src + "?v=" + VER;
    bg.classList.toggle("dim", !!dim);
    bg.classList.toggle("pixel", src.indexOf("maps/") >= 0);
    if (bg.getAttribute("src") === url) { bg.classList.add("on"); return; }   // 同じ地図なら、暗くするだけ
    bg.classList.remove("on");
    setTimeout(function () { bg.src = url; bg.classList.add("on"); }, bg.getAttribute("src") ? 350 : 0);
  }
  root.addEventListener("click", function () {
    var P = pages[page];
    if (!P) return;
    if (telling) { skipPara(); return; }
    if (Date.now() - shownAt < TAP_GUARD) return;   // 続けてタップして、読まずにとばさないように
    next();
  });
  function finishAll() {
    root.hidden = true;
    root.className = "endroll";
    bg.classList.remove("on"); bg.removeAttribute("src");
    content.textContent = "";
    Sound.unlock();
    var f = done; done = null;
    if (f) f();
  }

  // ---------- 物語の文を1文字ずつ（タイトルと同じ。タップで早送り） ----------
  function tell() {
    paras = Array.prototype.slice.call(storyEl.querySelectorAll("p")).map(Title.split);
    pi = 0; ci = 0; telling = true;
    timer = setTimeout(step, 1200);
  }
  function step() {
    timer = null;
    if (pi >= paras.length) { telling = false; shownAt = Date.now(); hintTimer = setTimeout(function () { hint.classList.add("on"); }, 800); return; }
    var u = paras[pi];
    if (ci < u.length) { u[ci++].classList.add("on"); timer = setTimeout(step, CHAR_MS); return; }
    pi++; ci = 0;
    timer = setTimeout(step, pi >= paras.length ? 0 : PARA_MS);
  }
  function skipPara() {
    if (timer) clearTimeout(timer);
    if (pi < paras.length) { paras[pi].forEach(function (s) { s.classList.add("on"); }); pi++; ci = 0; }
    step();
  }

  // ---------- 旅の記録（全体） ----------
  function showSummary() {
    var g = GameState.get(), tok = page;
    content.appendChild(el("h2", "", "旅の記録"));
    var cols = el("div", "roll-cols"), left = el("div", "roll-col"), right = el("div", "roll-col");
    cols.appendChild(left); cols.appendChild(right); content.appendChild(cols);
    left.appendChild(el("div", "er-head", "仲間"));
    g.party.forEach(function (h) { left.appendChild(row(h.name + "（" + GameData.JOBS[h.job].name + "）", "Lv " + h.level)); });
    var kills = 0, kinds = 0;
    Object.keys(g.book.monsters || {}).forEach(function (k) { var n = g.book.monsters[k].kills || 0; kills += n; if (n > 0) kinds++; });
    var advHead = el("div", "er-head", "冒険");
    left.appendChild(advHead);
    left.appendChild(row("たおした魔物", num(kills) + "体（" + kinds + "種類）"));
    left.appendChild(row("集めた装備", (g.book.items || []).length + "種類"));
    var titleRow = row("手に入れた称号", (g.titles || []).length + "こ");
    left.appendChild(titleRow);
    var wait = el("p", "note", "知恵の試練と書庫の記録を読みこんでいます…");
    right.appendChild(wait);
    records.then(function (rs) {
      if (page !== tok || root.hidden) return;
      right.removeChild(wait);
      var hist = rs[0] && rs[0].records, shelf = rs[1] && rs[1].records, adv = rs[2] && rs[2].adventures;
      var dates = [], total = 0;
      if (adv) {
        var trips = adv.filter(function (a) { return a.kind !== "rest" && a.kind !== "refused"; });
        left.insertBefore(row("出発した回数", num(trips.length) + "回"), titleRow.nextSibling);
        adv.forEach(function (a) { if (a.date) dates.push(a.date); });
      }
      if (hist && hist.length) {
        right.appendChild(el("div", "er-head", "知恵の試練"));
        right.appendChild(row("解いた問題", num(hist.length) + "問"));
        var by = {};
        hist.forEach(function (r) { by[r.subject] = (by[r.subject] || 0) + 1; });
        DrillCore.SUBJECTS.forEach(function (S) {
          var n = by[S.key] || by[S.name];
          if (n) right.appendChild(row("　" + S.name, num(n) + "問"));
        });
        hist.forEach(function (r) { if (r.date) dates.push(r.date); });
        total += hist.length;
      }
      if (shelf && shelf.length) {
        right.appendChild(el("div", "er-head", "書庫"));
        right.appendChild(row("答えた問題", num(shelf.length) + "問"));
        shelf.forEach(function (r) { if (r.date) dates.push(r.date); });
        total += shelf.length;
      }
      dates = dates.map(function (d) {   // 「2026/11/3」なども「2026-11-03」にそろえる
        var m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(String(d));
        return m ? m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2) : "";
      }).filter(function (d) { return d; }).sort();
      if (dates.length) left.insertBefore(row("旅をはじめた日", dates[0].replace(/-/g, "/") + "（" + daysBetween(dates[0], GameState.todayStr()) + "日の旅）"), advHead.nextSibling);
      if (!hist && !shelf && !adv) right.appendChild(el("p", "note", "知恵の試練と書庫の記録は、読みこめなかった。"));
      if (total) content.appendChild(el("p", "er-end", "毎日の試練と書庫で、あわせて " + num(total) + "問も考えぬいた。よくがんばったね！"));
      if (window.Furi) Furi.apply(content);
    });
  }

  // ---------- 仲間1人のくわしい記録：さいごのステータス・装備・職ごとの熟練度（どこまで極めたか） ----------
  function showHero(h) {
    var cols = el("div", "roll-cols"), left = el("div", "roll-col"), right = el("div", "roll-col");
    cols.appendChild(left); cols.appendChild(right); content.appendChild(cols);
    var top = el("div", "eh-top");
    var fc = document.createElement("canvas"), dpr = window.devicePixelRatio || 1;
    fc.width = fc.height = Math.round(72 * dpr); fc.className = "eh-face";
    var fx = fc.getContext("2d"); fx.imageSmoothingEnabled = false; Faces.draw(fx, h.face, 0, 0, 72 * dpr);
    top.appendChild(fc);
    var who = el("div", "eh-who");
    who.appendChild(el("b", "", h.name));
    who.appendChild(el("div", "eh-job", GameData.JOBS[h.job].name + "　Lv " + h.level));
    top.appendChild(who);
    left.appendChild(top);

    var s = GameState.heroStats(h);
    left.appendChild(el("div", "er-head", "さいごのステータス"));
    var grid = el("div", "eh-stats");
    [["HP", "hp"], ["MP", "mp"], ["物攻", "patk"], ["物防", "pdef"], ["魔攻", "matk"], ["魔防", "mdef"]].forEach(function (p) {
      var c = el("div", "eh-stat"); c.appendChild(el("span", "", p[0])); c.appendChild(el("b", "", num(s[p[1]] || 0))); grid.appendChild(c);
    });
    left.appendChild(grid);
    left.appendChild(row("武器", h.equip.weapon ? Loot.label(h.equip.weapon) : "なし"));
    left.appendChild(row("防具", h.equip.armor ? Loot.label(h.equip.armor) : "なし"));

    var all = Object.keys(GameData.JOBS), max = GameState.MAX_STAR;
    var full = all.filter(function (j) { return GameState.stars(h, j) >= max; }).length;
    right.appendChild(el("div", "er-head", "職の熟練度"));
    right.appendChild(row("極めた職（★" + max + "）", full + " / " + all.length));
    [[1, "基本職"], [2, "上級職"], [3, "最上級職"]].forEach(function (t) {
      var jobs = all.filter(function (j) { return GameData.tierOf(j) === t[0]; });
      if (!jobs.length) return;
      right.appendChild(el("div", "eh-tier", t[1]));
      var wrap = el("div", "eh-jobs");
      jobs.forEach(function (j) {
        var st = GameState.stars(h, j), m = h.mastery[j] || 0;
        var chip = el("span", "eh-chip" + (st >= max ? " max" : m > 0 ? "" : " none"));
        chip.appendChild(el("span", "", GameData.JOBS[j].name));
        chip.appendChild(el("b", "", m > 0 ? "★" + st : "－"));
        wrap.appendChild(chip);
      });
      right.appendChild(wrap);
    });
  }

  function showThanks() {
    content.appendChild(el("p", "end-thanks", "Thank You For Playing"));
    content.appendChild(el("p", "er-end", "さいごまで遊んでくれて、ありがとう！"));
  }

  return { play: play };
})();
