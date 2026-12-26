// 保護者画面（段階6-2）：拠点の「保護者」から、4けたの暗証番号で入る。
// できること：冒険の時間・1日に出発できる回数、休みの日、知恵の試練の正解率（drillchart.js）、書庫の結果（shelfreport.js）、遊んだ記録、セーブの復元、試しモード。
// 決まりはセーブ（GameState.get().parent）に入り、変えたら GAS に送る。
// 暗証番号は固定（スプレッドシートのメニューから入れる）で、GAS で確かめる（G-2）。セーブの復元は GAS の「セーブの控え」から。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Parent = (function () {
  var screen = document.getElementById("parentScreen");
  var pinBox = document.getElementById("parentPin");
  var body = document.getElementById("parentBody");
  var input1 = document.getElementById("parentPinInput");
  var WEEK = ["日", "月", "火", "水", "木", "金", "土"];
  var SUBJECTS = [
    { id: "math", name: "算数" }, { id: "japanese", name: "国語" }, { id: "science", name: "理科" }, { id: "social", name: "社会" }
  ];
  var KIND = { clear: "クリア", timeout: "時間切れ", wipe: "3人ともたおれた", quit: "やめた", escape: "玉座の間から脱出", refused: "扉が開かなかった（試練を急いで答えた）" };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function fillSelect(id, values, cur, label) {
    var s = document.getElementById(id); s.textContent = "";
    values.forEach(function (v) { var o = el("option", "", label(v)); o.value = v; if (v === cur) o.selected = true; s.appendChild(o); });
  }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

  // ---------- 開く・閉じる ----------
  function open() {
    ["base", "worldScreen", "town", "trialScreen"].forEach(function (id) { var e = document.getElementById(id); if (e) e.hidden = true; });
    screen.hidden = false;
    body.hidden = true;
    showPin();
    window.scrollTo(0, 0);
  }
  function close() {
    lastPin = "";
    screen.hidden = true;
    Base.showBase(null);
  }
  document.getElementById("parentBack").addEventListener("click", close);

  // ---------- 暗証番号（GAS で確かめる） ----------
  function showPin() {
    pinBox.hidden = false;
    input1.value = "";
    document.getElementById("parentPinLead").textContent = "暗証番号（4けた）を入れてください。";
    document.getElementById("parentPinMsg").textContent = "";
    try { input1.focus(); } catch (e) { /* そのまま */ }
  }
  // 答え（{ match, locked, notSet }）を、画面に出す言葉にする。合っていれば ""
  function pinMessage(r) {
    if (r.notSet) return "まだ暗証番号が入っていません。スプレッドシートのメニュー「Brain Dungeon」から入れてください。";
    if (r.locked) return "まちがえすぎたので、あと " + Math.ceil(r.locked / 60) + " 分たってから入れてください。";
    return r.match ? "" : "番号がちがいます";
  }
  function pinGo() {
    var a = input1.value, msg = document.getElementById("parentPinMsg");
    if (!/^[0-9]{4}$/.test(a)) { msg.textContent = "4けたの数字を入れてください"; return; }
    msg.textContent = "たしかめています…";
    Sync.checkPin(a).then(function (r) {
      var m = pinMessage(r);
      if (m) { msg.textContent = m; input1.value = ""; return; }
      lastPin = a;
      unlocked("");
    }, function (err) {
      msg.textContent = err.kind === "network" ? "インターネットにつながりませんでした。つないでから、もう一度。" : "たしかめられませんでした（" + err.message + "）";
    });
  }
  document.getElementById("parentPinGo").addEventListener("click", pinGo);
  input1.addEventListener("keydown", function (e) { if (e.key === "Enter") pinGo(); });
  // 保護者画面に入ったときの暗証番号（画面を閉じるまで覚えておき、「親のチェック」を GAS に送るときにいっしょに送る。2026-12-21）
  var lastPin = "";
  // 暗証番号がいる操作：覚えていればそれを、なければ聞いてから ok(pin) を呼ぶ。やめたら cancel()
  function withPin(ok, cancel) {
    if (lastPin) { ok(lastPin); return; }
    Dialog.prompt("保護者の暗証番号（4けた）", function (a) { lastPin = String(a); ok(lastPin); }, cancel || null, { password: true, numeric: true, maxLength: 4 });
  }
  // キャラクリの画面のセーブの復元など、ほかの画面から確かめる。合っていたら ok() を呼ぶ
  function askPin(ok) {
    Dialog.prompt("保護者の暗証番号（4けた）", function (a) {
      Sync.checkPin(String(a)).then(function (r) {
        var m = pinMessage(r);
        if (m) { Dialog.alert(m); return; }
        ok();
      }, function (err) { Dialog.alert("たしかめられませんでした（" + err.message + "）"); });
    }, null, { password: true, numeric: true, maxLength: 4 });
  }

  function unlocked(note) {
    pinBox.hidden = true;
    body.hidden = false;
    render(note);
    DrillChart.show(document.getElementById("parentChart"));   // 正解率のグラフ（2026-10-29）
    ShelfReport.show(document.getElementById("parentShelf"));  // 書庫の結果（2026-11-16）
  }

  // ---------- 中身 ----------
  function render(note) {
    document.getElementById("parentNote").textContent = note || "";
    var g = GameState.get();
    if (!g) return;
    var p = GameState.parent();

    // 冒険の決まり
    fillSelect("parentMinutes", [3, 5, 7, 10, 15], p.minutes, function (n) { return n + "分"; });
    fillSelect("parentPerDay", [1, 2, 3, 4, 5, 6, 7, 8, 9], p.perDay, function (n) { return n + "回"; });
    fillSelect("parentPerWeekend", [1, 2, 3, 4, 5, 6, 7, 8, 9], p.perWeekend || 4, function (n) { return n + "回"; });
    document.getElementById("parentToday").textContent = "今日の出発：" + GameState.adventuresToday() + " / " + GameState.perDayToday() + " 回" +
      (GameState.isWeekend() ? "（土日）" : "") +
      (GameState.restToday() ? "　（今日は休みの日）" : "") +
      (Sync.isDebug() ? "　※デバッグ用のセーブなので、回数・休みの日の決まりはない" : GameState.unlimited() ? "　※この端末は、テスト用の設定で回数の制限をはずしている" : "");

    // 休みの日
    var week = document.getElementById("parentWeek"); week.textContent = "";
    WEEK.forEach(function (w, i) {
      var lb = el("label"), cb = el("input"); cb.type = "checkbox"; cb.checked = p.restWeek.indexOf(i) >= 0;
      cb.addEventListener("change", function () {
        var list = GameState.parent().restWeek.filter(function (x) { return x !== i; });
        if (cb.checked) list.push(i);
        GameState.setParent({ restWeek: list }); changed("休みの曜日を変えました");
      });
      lb.appendChild(cb); lb.appendChild(document.createTextNode(w + "曜"));
      week.appendChild(lb);
    });
    // 過ぎた日は消す
    var today = GameState.todayStr();
    var dates = p.restDates.filter(function (d) { return d >= today; });
    if (dates.length !== p.restDates.length) GameState.setParent({ restDates: dates });
    var dbox = document.getElementById("parentDates"); dbox.textContent = "";
    dates.forEach(function (d) {
      var row = el("div", "item-line");
      row.appendChild(el("span", "item-name", dateLabel(d)));
      var b = el("button", "btn small-btn", "消す"); b.type = "button";
      b.onclick = function () { GameState.setParent({ restDates: GameState.parent().restDates.filter(function (x) { return x !== d; }) }); changed("休みの日を消しました"); };
      row.appendChild(b);
      dbox.appendChild(row);
    });
    if (!document.getElementById("parentDate").value) document.getElementById("parentDate").value = today;

    renderLog();
    renderHistory();
    renderDiag();
    renderConnect();
    renderSlots();

    // 試しモード
    Base.fillFloorSelect("tryFloor");
    fillSelect("tryCorrect", [0, 1, 2, 3, 4], 4, function (n) { return n + "問"; });
    fillSelect("tryMinutes", [5, 10, 30, 60], 10, function (n) { return n + "分"; });
  }
  // 決まりを変えたら、GAS にも送る
  function changed(note) { render(note); Sync.save("", ""); }
  function dateLabel(d) {
    var p = d.split("-"), dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return Number(p[1]) + "/" + Number(p[2]) + "（" + WEEK[dt.getDay()] + "）";
  }

  document.getElementById("parentMinutes").addEventListener("change", function (e) {
    GameState.setParent({ minutes: Number(e.target.value) || 5 }); changed("冒険の時間を変えました（次の出発から）");
  });
  document.getElementById("parentPerDay").addEventListener("change", function (e) {
    GameState.setParent({ perDay: Number(e.target.value) || 2 }); changed("1日に出発できる回数を変えました");
  });
  document.getElementById("parentPerWeekend").addEventListener("change", function (e) {
    GameState.setParent({ perWeekend: Number(e.target.value) || 4 }); changed("土日に出発できる回数を変えました（知恵の試練も同じ回数まで）");
  });
  document.getElementById("parentDateAdd").addEventListener("click", function () {
    var v = document.getElementById("parentDate").value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
    if (v < GameState.todayStr()) { document.getElementById("parentNote").textContent = "過ぎた日は足せません"; return; }
    var list = GameState.parent().restDates.slice();
    if (list.indexOf(v) < 0) list.push(v);
    GameState.setParent({ restDates: list }); changed(dateLabel(v) + "を休みの日にしました");
  });

  // 遊んだ記録：日ごとに、知恵の試練の結果と、出発した回
  function renderLog() {
    var box = document.getElementById("parentLog"); box.textContent = "";
    var list = GameState.log();
    if (!list.length) { box.appendChild(el("p", "note", "まだ記録がない（試しモードとテスト用の出発は記録しない）")); return; }
    var days = [], byDay = {};
    list.forEach(function (r) {
      if (!byDay[r.date]) { byDay[r.date] = []; days.push(r.date); }
      byDay[r.date].push(r);
    });
    days.slice(0, 30).forEach(function (d) {
      var trips = byDay[d].slice().reverse(); // 朝 → 夜の順
      var div = el("div", "log-day");
      div.appendChild(el("b", "", dateLabel(d)));
      var n = 0;
      trips.forEach(function (r) {
        // 出発ごとに知恵の試練の結果（2026-10-17：出発ごとに新しい4問）
        var at = new Date(r.at);
        var hm = at.getHours() + ":" + ("0" + at.getMinutes()).slice(-2);
        var line = el("div", "log-line");
        if (r.kind === "rest") line.appendChild(document.createTextNode("休みの日（知恵の試練だけ）　" + hm + "　"));
        else { n++; line.appendChild(document.createTextNode(n + "回目　" + hm + "　" + GameData.floorLabel(r.floor, r.dungeon) + "　" + (r.wins !== undefined ? "勝ちぬき " + r.wins + "回" : KIND[r.kind] || r.kind) + "　")); }
        if (r.skipped) { line.appendChild(el("span", "ng", "試練なし（問題を読みこめず、とばした）")); div.appendChild(line); return; }
        line.appendChild(document.createTextNode("試練 " + r.correct + " / 4　"));
        SUBJECTS.forEach(function (s) {
          var ok = (r.subjects || []).indexOf(s.id) >= 0;
          line.appendChild(el("span", ok ? "ok" : "ng", s.name + (ok ? "○" : "×") + " "));
        });
        div.appendChild(line);
      });
      box.appendChild(div);
    });
  }

  // セーブの復元：GAS の「セーブの控え」（最近の10回分）から
  // 知恵の試練の問題の読みこみの記録（2026-10-22：読みこめない原因を調べるため。この端末の最近20回）
  function renderDiag() {
    var box = document.getElementById("parentDiag"); if (!box) return;
    box.textContent = "";
    var list = [];
    try { list = JSON.parse(localStorage.getItem("bd-trial-diag") || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list) || !list.length) { box.appendChild(el("p", "note", "まだ記録がない")); return; }
    function sec(ms) { return typeof ms === "number" ? (Math.round(ms / 100) / 10) + "秒" : "－"; }
    list.forEach(function (d) {
      var at = new Date(d.at), t = (at.getMonth() + 1) + "/" + at.getDate() + " " + at.getHours() + ":" + ("0" + at.getMinutes()).slice(-2);
      var line = el("div", "log-line");
      line.appendChild(el("span", d.ok ? "ok" : "ng", (d.ok ? "○ 読みこめた" : "× 読みこめない") + "　"));
      line.appendChild(document.createTextNode(t + "　問題 " + sec(d.q) + "・記録 " + sec(d.r) +
        (d.ok ? "　（問題 " + d.nq + "問・記録 " + d.nr + "件）" : "　" + (d.what || ""))));
      box.appendChild(line);
    });
  }
  function renderHistory() {
    var box = document.getElementById("historyList"); box.textContent = "";
    box.appendChild(el("p", "note", "読みこんでいます…"));
    Sync.checkpoints().then(function (list) {
      box.textContent = "";
      if (!list.length) { box.appendChild(el("p", "note", "まだ控えがない")); return; }
      list.forEach(function (h) {
        var row = el("div", "item-line");
        row.appendChild(el("span", "item-name", h.at.slice(5, 16).replace("-", "/") + "　" + h.label));
        row.appendChild(el("span", "item-extra", h.summary));
        var b = el("button", "btn small-btn", "このセーブにもどす"); b.type = "button";
        b.onclick = function () {
          Dialog.confirm("この時のセーブにもどします。今のセーブは、一覧に残っている時点までもどります。よいですか？", function () {
            // 終わるまで画面をおおって、目の前に結果を出す（2026-12-27：前はボタンから見えない所に出ていて、終わる前に画面を離れてしまった）
            b.disabled = true;
            Dialog.busy("セーブをもどしています…\n終わるまで、この画面のまま待ってください（1分ほどかかることがあります）。");
            Sync.restore(h.id, h.label).then(function () {
              Dialog.alert("セーブをもどしました（" + h.label + "）。\nほかに開いている画面があれば、閉じてから開き直してください。", function () { render("セーブを復元した"); });
            }, function (err) {
              b.disabled = false;
              Dialog.alert("もどせませんでした（" + err.message + "）。\nもう一度ためしてください。", function () { render("復元できませんでした（" + err.message + "）"); });
            });
          }, null, { yes: "もどす" });
        };
        row.appendChild(b);
        box.appendChild(row);
      });
    }, function (err) {
      box.textContent = "";
      box.appendChild(el("p", "note", err.kind === "network" ? "インターネットにつながりませんでした" : "読みこめませんでした（" + err.message + "）"));
    });
  }

  // 保護者のセーブの枠（2026-10-29）：対戦用とデバッグ用を切りかえる。保護者の端末だけに出す
  // セーブの枠のボタンのしっぱいは、ボタンのすぐ下に出す（上の parentNote は画面の外で見えないことがある。2026-11-12）
  function slotError(msg) {
    render(msg);
    document.getElementById("slotMsg").textContent = msg;
  }
  function renderSlots() {
    var sec = document.getElementById("slotSection");
    sec.hidden = Sync.player() !== "parent";
    if (sec.hidden) return;
    var dbg = Sync.isDebug(), box = document.getElementById("slotBox");
    document.getElementById("slotNow").textContent = "今のセーブ：" + (dbg ? "デバッグ用" : "対戦用");
    document.getElementById("slotDebugFoot").hidden = !dbg;
    if (dbg) fillSelect("slotCorrect", [0, 1, 2, 3, 4], Sync.debugCorrect(), function (n) { return n + "問"; });
    box.textContent = "";
    box.appendChild(el("p", "note", "読みこんでいます…"));
    Sync.saveSlots().then(function (r) {
      box.textContent = "";
      var main = r.main || {}, debug = r.debug || {};
      function line(name, x) { return name + "：" + (x.exists ? "あり（" + x.savedAt + " に保存）" : "まだない"); }
      box.appendChild(el("p", "note", line("対戦用", main) + "　／　" + line("デバッグ用", debug)));
      var foot = el("div", "test-foot");
      if (!debug.exists && main.exists && !dbg) {
        var mv = el("button", "btn small-btn", "今のセーブをデバッグ用に移す"); mv.type = "button";
        mv.onclick = function () {
          Dialog.confirm("今のセーブ（と、セーブの控え）をデバッグ用に移します。\n対戦用は空になり、キャラクリから始めます。よいですか？", function () {
            mv.disabled = true; document.getElementById("slotMsg").textContent = "移しています…";
            Sync.moveToDebug().then(null, function (err) { mv.disabled = false; slotError("移せませんでした（" + err.message + "）"); });
          }, null, { yes: "移す" });
        };
        foot.appendChild(mv);
      }
      // 今のセーブをデバッグ用にコピー（2026-11-09）：対戦用・子ども。コピーもとは変わらない
      function copyBtn(from, name) {
        var b = el("button", "btn small-btn", name + "をデバッグ用にコピー"); b.type = "button";
        b.onclick = function () {
          Dialog.confirm(name + "を、デバッグ用のセーブにコピーします。" + name + "は変わりません。\n" +
            (debug.exists ? "今のデバッグ用のセーブは上書きされます（セーブの控えに残すので、セーブの復元でもどせます）。\n" : "") +
            "コピーしたら、デバッグ用に切りかえます。よいですか？", function () {
            b.disabled = true;
            Sync.copyToDebug(from).then(null, function (err) {
              b.disabled = false;
              var m = String(err && err.message || "");
              slotError(m.indexOf("unknown action") >= 0 ? "コピーできませんでした。GAS がまだ古い版です（clasp push のあと、今のデプロイを新しい版にする）" :
                m.indexOf("no save") >= 0 ? name + "がまだありません" : "コピーできませんでした（" + m + "）");
            });
          }, null, { yes: "コピーする" });
        };
        return b;
      }
      if (main.exists) foot.appendChild(copyBtn("main", "対戦用のセーブ"));
      foot.appendChild(copyBtn("child", "子どものセーブ"));
      var to = dbg ? "" : "debug";
      var sw = el("button", "btn small-btn", dbg ? "対戦用に切りかえる" : "デバッグ用に切りかえる"); sw.type = "button";
      sw.onclick = function () {
        var target = to ? debug : main;
        Dialog.confirm((to ? "デバッグ用" : "対戦用") + "のセーブに切りかえます。" + (target.exists ? "" : "\nまだセーブがないので、キャラクリから始めます。") + "よいですか？", function () {
          sw.disabled = true; document.getElementById("slotMsg").textContent = "切りかえています…";
          Sync.switchSlot(to).then(null, function (err) { sw.disabled = false; slotError("切りかえられませんでした（" + err.message + "）"); });
        }, null, { yes: "切りかえる" });
      };
      foot.appendChild(sw);
      box.appendChild(foot);
    }, function (err) {
      box.textContent = "";
      var m = String(err && err.message || "");
      box.appendChild(el("p", "note", m.indexOf("unknown action") >= 0 ? "GAS を新しくすると使えるようになります" :
        err.kind === "network" ? "インターネットにつながりませんでした" : "読みこめませんでした（" + m + "）"));
    });
  }
  document.getElementById("slotCorrect").addEventListener("change", function (e) {
    Sync.setDebugCorrect(Number(e.target.value)); document.getElementById("parentNote").textContent = "デバッグ用の試練の正解数を変えました";
  });

  // つなぎ先
  function renderConnect() {
    document.getElementById("parentConnect").textContent = "この端末は「" + (Sync.player() === "parent" ? "保護者" : "子ども") + "」としてつながっています。";
  }
  document.getElementById("parentReconnect").addEventListener("click", function () {
    Dialog.confirm("つなぎ先（URL と鍵）を入れ直します。別のプレイヤーの鍵を入れると、この端末のゲームは、そのプレイヤーのセーブに切りかわります。よいですか？", function () {
      screen.hidden = true;
      Sync.reconnect("");
    }, null, { yes: "入れ直す" });
  });

  // 全開放の試し（2026-10-20）
  document.getElementById("sandboxGo").addEventListener("click", function () {
    if (GameState.inSandbox()) { document.getElementById("parentNote").textContent = "もう全開放の試しのとちゅうです"; return; }
    Dialog.confirm("全開放の試しをはじめますか？\n3人とも、全部の職業とスキルが開放されます。\nこのあいだはセーブも記録も残りません。「試しを終える」で、もとのセーブにもどります。", function () {
      if (!GameState.beginSandbox()) { document.getElementById("parentNote").textContent = "はじめられませんでした"; return; }
      screen.hidden = true;
      Base.showBase(null);
      document.getElementById("baseNote").textContent = "全開放の試しをはじめた。転職の神殿と宿屋で、職業とスキルを自由にセットしてから、森の門へ。";
    }, null, { yes: "はじめる" });
  });
  function endSandbox() {
    if (!GameState.inSandbox()) { document.getElementById("parentNote").textContent = "全開放の試しはしていません"; return; }
    GameState.endSandbox();
    screen.hidden = true;
    Base.showBase(null);
    document.getElementById("baseNote").textContent = "全開放の試しを終えた。もとのセーブにもどした。";
  }
  document.getElementById("sandboxEnd").addEventListener("click", endSandbox);
  document.getElementById("sandboxEnd2").addEventListener("click", endSandbox);

  // 試しモードで出発
  document.getElementById("tryGo").addEventListener("click", function () {
    var tf = Base.readFloorSelect("tryFloor");
    var correct = Number(document.getElementById("tryCorrect").value) || 0;
    var minutes = Number(document.getElementById("tryMinutes").value) || 10;
    screen.hidden = true;
    Base.depart(tf.floor, null, {
      minutes: minutes, correct: correct,
      subjects: SUBJECTS.slice(0, correct).map(function (s) { return s.id; })
    }, tf.dungeon);
  });

  return { open: open, close: close, askPin: askPin, withPin: withPin, forgetPin: function () { lastPin = ""; } };
})();
