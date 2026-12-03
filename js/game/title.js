// タイトル画面（段階7-1）：1枚の絵と、短い物語。「はじめる」を押すと、つなぎ先・拠点へ（Base.boot）。
// 絵は assets/title.jpg（2026-11-04 保護者が Gemini で作った絵。題名の文字も絵の中）。画面に合わせて広げる。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Title = (function () {
  var W = 1024, H = 585;   // 絵の大きさ（点）。エンディングでは地図（320×180）にもなる
  var screen = document.getElementById("titleScreen");
  var cv = document.getElementById("titleArt");
  var done = null;

  function draw() {
    // 絵・題名・物語（3段落。2026-11-04 に長くなった）・「はじめる」が1画面に入る大きさに（横長の低い画面では、絵を左・文を右に並べる）
    var side = window.innerHeight < 560 && window.innerWidth > window.innerHeight;
    var room = side ? window.innerHeight - 40 : window.innerHeight - 400;
    if (ending && !side) room = Math.max(160, window.innerHeight * 0.4);   // エンディングの記録のページは、地図を小さめにして記録を多く見せる
    var cssW = side ? Math.min(window.innerWidth * 0.5, room * W / H) : Math.max(200, Math.min(cv.parentNode.clientWidth || 640, 900, room * W / H));
    var cssH = Math.round(cssW * H / W);
    cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
  }

  // ---------- 物語を1文字ずつ出す（2026-11-04 保護者の案） ----------
  // 1段落ずつ順番に、1文字ずつ出す。出しきったら「はじめる」が出る。
  // タップで早送り：今の段落をすぐに全部出して、次の段落へ進む。
  // 文字は先に全部置いておき、見えなくしておくだけ（文字の場所が動かないように）。ふりがなのついた言葉は、言葉ごとに出す。
  var CHAR_MS = 55, PARA_MS = 700;
  var storyEl = document.getElementById("titleStory");
  var goBtn = document.getElementById("titleGo");
  var paras = [], pi = 0, ci = 0, timer = null, telling = false;
  var endEl = document.getElementById("endStory"), cache = {}, ending = false;
  // 魔王をたおしたあと（この端末で）は、タイトルの絵が朝の景色になる（2026-12-03。絵は仮：もとの絵の色を変えたもの）
  var MORNING_KEY = "bd-morning";
  function morning() { try { return localStorage.getItem(MORNING_KEY) === "1"; } catch (e) { return false; } }
  function setMorning() { try { localStorage.setItem(MORNING_KEY, "1"); } catch (e) { /* そのまま */ } }
  function setArt() { cv.src = (morning() ? "assets/title_morning.jpg" : "assets/title.jpg") + "?v=" + ((/v=(\d+)/.exec(cv.getAttribute("src")) || [0, "0"])[1]); }
  // 段落を、1つずつ出す部品（1文字、または、ふりがなのついた言葉1つ）に分ける
  function split(p) {
    if (window.Furi) Furi.apply(p);
    var units = [];
    Array.prototype.slice.call(p.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var t = n.nodeValue, frag = document.createDocumentFragment();
        for (var i = 0; i < t.length; i++) {
          var s = document.createElement("span"); s.className = "tc"; s.textContent = t.charAt(i);
          frag.appendChild(s); units.push(s);
        }
        p.replaceChild(frag, n);
      } else if (n.nodeType === 1) { n.classList.add("tc"); units.push(n); }
    });
    return units;
  }
  function prepare() {
    var el = ending ? endEl : storyEl, id = ending ? "end" : "title";
    if (!cache[id]) cache[id] = Array.prototype.slice.call(el.querySelectorAll("p")).map(split);
    paras = cache[id];
    paras.forEach(function (u) { u.forEach(function (s) { s.classList.remove("on"); }); });
    pi = 0; ci = 0;
    goBtn.classList.add("wait");
  }
  function step() {
    timer = null;
    if (pi >= paras.length) { finish(); return; }
    var u = paras[pi];
    if (ci < u.length) { u[ci++].classList.add("on"); timer = setTimeout(step, CHAR_MS); return; }
    pi++; ci = 0;
    timer = setTimeout(step, pi >= paras.length ? 0 : PARA_MS);
  }
  function finish() {
    if (timer) clearTimeout(timer);
    timer = null; telling = false;
    paras.forEach(function (u) { u.forEach(function (s) { s.classList.add("on"); }); });
    goBtn.classList.remove("wait");
  }
  // タップで早送り：今の段落を全部出して、すぐに次の段落へ
  screen.addEventListener("click", function (ev) {
    if (!telling || (ev.target.closest && ev.target.closest("button"))) return;
    if (timer) clearTimeout(timer);
    if (pi < paras.length) { paras[pi].forEach(function (s) { s.classList.add("on"); }); pi++; ci = 0; }
    step();
  });

  function show(then) {
    done = then;
    // テストのときは、タイトルを出さない（この端末の設定。ふだんは使わない）
    var skip = false; try { skip = localStorage.getItem("bd-skip-title") === "1"; } catch (e) { skip = false; }
    if (skip) { go(); return; }
    ending = false; screen.classList.remove("ending"); setPicture("assets/title.jpg", 1024, 585, false); setArt();
    storyEl.hidden = false; endEl.hidden = true; resultEl.hidden = true; goBtn.textContent = "はじめる";
    screen.hidden = false;
    draw();
    Sound.bgm("title");
    prepare(); telling = true;
    timer = setTimeout(step, 600);
  }
  // ---------- エンディング（2026-12-03。2026-12-04 保護者の希望で、ページを順に見せる形に） ----------
  // 1. 絵なしで、物語の文を1文字ずつ → 2. 旅の記録（全体）とノクトガルドの地図 → 3〜5. 仲間1人ずつのくわしい記録と、
  //   ヴォルカマリン・フロストクレスト・フォレストヴェールの地図（旅を逆にたどる） → 6. 朝のタイトルの絵と Thank You For Playing。
  //   BGM はずっとタイトルの曲。names：仲間の名前。real：本当にたおした（試しでない）ら、タイトルの絵も朝にする
  var MAPS = ["assets/maps/noctgard.png", "assets/maps/volcamarine.png", "assets/maps/frostcrest.png", "assets/maps/forestveil.png"];
  var pages = [], page = 0, records = null;
  function setPicture(src, w, h, pixel) {
    var box = cv.parentNode;
    box.hidden = !src;
    if (!src) return;
    W = w; H = h;
    box.classList.toggle("pixel", !!pixel);
    cv.src = src + "?v=" + ((/v=(\d+)/.exec(cv.getAttribute("src")) || [0, "0"])[1]);
    draw();
  }
  function showEnding(names, real, then) {
    done = then;
    if (real) setMorning();
    ending = true;
    screen.classList.add("ending");
    setPicture(null);
    endEl.innerHTML = endEl.getAttribute("data-src").replace("{names}", names); cache.end = null;   // 名前を入れて、作り直す
    var g = GameState.get();
    pages = ["story", "summary"];
    g.party.forEach(function (h, i) { pages.push(i); });
    pages.push("thanks");
    page = 0;
    records = loadRecords();   // 知恵の試練・書庫・冒険の記録は、文を読んでいるあいだに読みこんでおく
    storyEl.hidden = true; endEl.hidden = false; resultEl.hidden = true; goBtn.textContent = "つづける";
    screen.hidden = false; screen.scrollTop = 0;
    Sound.bgm("title");
    prepare(); telling = true;
    timer = setTimeout(step, 1200);
  }
  endEl.setAttribute("data-src", endEl.innerHTML);

  var resultEl = document.getElementById("endResult");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function row(label, value) { var d = el("div", "er-row"); d.appendChild(el("span", "", label)); d.appendChild(el("b", "", value)); return d; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function daysBetween(a, b) { var t = (new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000; return isFinite(t) ? Math.round(t) + 1 : 0; }
  function loadRecords() {
    var k = BDApi.getKey("player"), opts = { timeout: 30000 };
    function safe(p) { return p.then(function (r) { return r; }, function () { return null; }); }
    return Promise.all([safe(BDApi.call("history", {}, k, opts)), safe(BDApi.call("shelfHistory", {}, k, opts)), safe(BDApi.call("adventures", {}, k, opts))]);
  }
  function nextPage() {
    page++;
    var kind = pages[page];
    endEl.hidden = true; resultEl.hidden = false; resultEl.textContent = "";
    screen.scrollTop = 0;
    if (kind === "summary") { setPicture(MAPS[0], 320, 180, true); showSummary(); }
    else if (kind === "thanks") { setPicture("assets/title_morning.jpg", 1024, 585, false); showThanks(); }
    else { setPicture(MAPS[Math.min(MAPS.length - 1, kind + 1)], 320, 180, true); showHero(GameState.get().party[kind]); }
    if (window.Furi) Furi.apply(resultEl);
  }

  // 旅の記録（全体）：知恵の試練は、正解の数や割合は出さず、解いた問題の数だけ（2026-12-04 保護者：これだけがんばった、をほめる）
  function showSummary() {
    var g = GameState.get(), tok = page;
    resultEl.appendChild(el("h2", "", "旅の記録"));
    resultEl.appendChild(el("div", "er-head", "仲間"));
    g.party.forEach(function (h) { resultEl.appendChild(row(h.name + "（" + GameData.JOBS[h.job].name + "）", "Lv " + h.level)); });
    var kills = 0, kinds = 0;
    Object.keys(g.book.monsters || {}).forEach(function (k) { var n = g.book.monsters[k].kills || 0; kills += n; if (n > 0) kinds++; });
    var advHead = el("div", "er-head", "冒険");
    resultEl.appendChild(advHead);
    resultEl.appendChild(row("たおした魔物", num(kills) + "体（" + kinds + "種類）"));
    resultEl.appendChild(row("集めた装備", (g.book.items || []).length + "種類"));
    var titleRow = row("手に入れた称号", (g.titles || []).length + "こ");
    resultEl.appendChild(titleRow);
    var wait = el("p", "note", "知恵の試練と書庫の記録を読みこんでいます…");
    resultEl.appendChild(wait);
    records.then(function (rs) {
      if (page !== tok || !ending) return;
      resultEl.removeChild(wait);
      var hist = rs[0] && rs[0].records, shelf = rs[1] && rs[1].records, adv = rs[2] && rs[2].adventures;
      var dates = [], total = 0;
      if (adv) {
        var trips = adv.filter(function (a) { return a.kind !== "rest" && a.kind !== "refused"; });
        resultEl.insertBefore(row("出発した回数", num(trips.length) + "回"), titleRow.nextSibling);
        adv.forEach(function (a) { if (a.date) dates.push(a.date); });
      }
      if (hist && hist.length) {
        resultEl.appendChild(el("div", "er-head", "知恵の試練"));
        resultEl.appendChild(row("解いた問題", num(hist.length) + "問"));
        var by = {};
        hist.forEach(function (r) { by[r.subject] = (by[r.subject] || 0) + 1; });
        DrillCore.SUBJECTS.forEach(function (S) {
          var n = by[S.key] || by[S.name];
          if (n) resultEl.appendChild(row("　" + S.name, num(n) + "問"));
        });
        hist.forEach(function (r) { if (r.date) dates.push(r.date); });
        total += hist.length;
      }
      if (shelf && shelf.length) {
        resultEl.appendChild(el("div", "er-head", "書庫"));
        resultEl.appendChild(row("答えた問題", num(shelf.length) + "問"));
        shelf.forEach(function (r) { if (r.date) dates.push(r.date); });
        total += shelf.length;
      }
      dates = dates.map(function (d) {   // 「2026/11/3」なども「2026-11-03」にそろえる
        var m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(String(d));
        return m ? m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2) : "";
      }).filter(function (d) { return d; }).sort();
      if (dates.length) resultEl.insertBefore(row("旅をはじめた日", dates[0].replace(/-/g, "/") + "（" + daysBetween(dates[0], GameState.todayStr()) + "日の旅）"), advHead.nextSibling);
      if (!hist && !shelf && !adv) resultEl.appendChild(el("p", "note", "知恵の試練と書庫の記録は、読みこめなかった。"));
      if (total) resultEl.appendChild(el("p", "er-end", "毎日の試練と書庫で、あわせて " + num(total) + "問も考えぬいた。よくがんばったね！"));
      if (window.Furi) Furi.apply(resultEl);
    });
  }

  // 仲間1人のくわしい記録：さいごのステータス・装備・職ごとの熟練度（どこまで極めたか）
  function showHero(h) {
    var top = el("div", "eh-top");
    var fc = document.createElement("canvas"), dpr = window.devicePixelRatio || 1;
    fc.width = fc.height = Math.round(64 * dpr); fc.className = "eh-face";
    var fx = fc.getContext("2d"); fx.imageSmoothingEnabled = false; Faces.draw(fx, h.face, 0, 0, 64 * dpr);
    top.appendChild(fc);
    var who = el("div", "eh-who");
    who.appendChild(el("b", "", h.name));
    who.appendChild(el("div", "eh-job", GameData.JOBS[h.job].name + "　Lv " + h.level));
    top.appendChild(who);
    resultEl.appendChild(top);

    var s = GameState.heroStats(h);
    resultEl.appendChild(el("div", "er-head", "さいごのステータス"));
    var grid = el("div", "eh-stats");
    [["HP", "hp"], ["MP", "mp"], ["物攻", "patk"], ["物防", "pdef"], ["魔攻", "matk"], ["魔防", "mdef"]].forEach(function (p) {
      var c = el("div", "eh-stat"); c.appendChild(el("span", "", p[0])); c.appendChild(el("b", "", num(s[p[1]] || 0))); grid.appendChild(c);
    });
    resultEl.appendChild(grid);
    resultEl.appendChild(row("武器", h.equip.weapon ? Loot.label(h.equip.weapon) : "なし"));
    resultEl.appendChild(row("防具", h.equip.armor ? Loot.label(h.equip.armor) : "なし"));

    var all = Object.keys(GameData.JOBS), max = GameState.MAX_STAR;
    var full = all.filter(function (j) { return GameState.stars(h, j) >= max; }).length;
    resultEl.appendChild(el("div", "er-head", "職の熟練度"));
    resultEl.appendChild(row("極めた職（★" + max + "）", full + " / " + all.length));
    [[1, "基本職"], [2, "上級職"], [3, "最上級職"]].forEach(function (t) {
      var jobs = all.filter(function (j) { return GameData.tierOf(j) === t[0]; });
      if (!jobs.length) return;
      resultEl.appendChild(el("div", "eh-tier", t[1]));
      var wrap = el("div", "eh-jobs");
      jobs.forEach(function (j) {
        var st = GameState.stars(h, j), m = h.mastery[j] || 0;
        var chip = el("span", "eh-chip" + (st >= max ? " max" : m > 0 ? "" : " none"));
        chip.appendChild(el("span", "", GameData.JOBS[j].name));
        chip.appendChild(el("b", "", m > 0 ? "★" + st : "－"));
        wrap.appendChild(chip);
      });
      resultEl.appendChild(wrap);
    });
  }

  function showThanks() {
    resultEl.appendChild(el("p", "end-thanks", "Thank You For Playing"));
    resultEl.appendChild(el("p", "er-end", "さいごまで遊んでくれて、ありがとう！"));
    goBtn.textContent = "おわる";
  }

  function go() {
    if (telling) return;   // 物語を出しきるまでは押せない
    if (ending && page < pages.length - 1) { nextPage(); return; }
    screen.hidden = true;
    if (ending) { ending = false; screen.classList.remove("ending"); resultEl.hidden = true; setPicture("assets/title.jpg", 1024, 585, false); setArt(); }
    Sound.unlock();
    var f = done; done = null;
    if (f) f();
  }
  document.getElementById("titleGo").addEventListener("click", go);
  window.addEventListener("resize", function () { if (!screen.hidden) draw(); });

  return { show: show, draw: draw, ending: showEnding, setMorning: setMorning };
})();
