// ワールドマップ（段階5-2②）：地方の地図の上に、拠点とダンジョンが点在する（ロマサガ2の地図のイメージ。保護者の案）。
// 流れ：拠点 →（森の門）→ ワールドマップ → ダンジョンを選ぶ → 何階に挑むか → 知恵の試練（trial.js）→ ダンジョン。
// 終わったら（クリア・時間切れ・全滅・メニューでやめる）、いつも拠点にもどる。
// 地図の絵は、保護者が Gemini で作ったもの（assets/maps/forestveil.png、2026-10-18）。地方はこれから増える。
// 部屋の当たり判定の World（world.js）とは別もの：こちらは WorldMap。
var WorldMap = (function () {
  var el = document.getElementById("worldScreen");
  var cv = document.getElementById("worldMap");
  var dlg = document.getElementById("worldDialog");
  var trialEl = document.getElementById("trialScreen");
  var MW = 320, MH = 180;

  // 地方ごとの地図の上の場所（地方2の段階1、2026-10-27）。拠点1つとダンジョン、となりの地方への道（kind: road）。
  // ダンジョンの階の数・ボス・開く条件は GameData.DUNGEONS。前のダンジョンの主をたおすと次が開く（2026-10-21 保護者と決定）
  // locked：まだ作っていない場所（いつも「？？？」）
  var SPOTS = {
    // フォレストヴェール（2026-10-18 決定）
    forestveil: [
      { id: "base", kind: "base", x: 61, y: 124 },
      // 新緑の樹海は右下の森（2026-10-18 保護者が決定）
      { id: "forest1", kind: "dungeon", x: 283, y: 122,
        note: "7階に大オオカミ、14階に森の主がいる。" },
      // 瘴気の森は左上の沼。樹海の主をたおすと開く
      { id: "shouki", kind: "dungeon", x: 94, y: 60,
        note: "5階と10階に、強い魔物がいる。" },
      // 原生の秘境はまんなかの大木の森。沼の魔女をたおすと開く（2026-10-25）
      { id: "hikyo", kind: "dungeon", x: 200, y: 76,
        note: "足もとの落とし穴に気をつけて。8階と15階に、強い魔物がいる。" },
      // 次の地方への道：北の山なみ。ダークエルフをたおすと開く（2026-10-27）
      { id: "to_frost", kind: "road", to: "frostcrest", x: 150, y: 16 }
    ],
    // フロストクレスト（地方2。名前は仮）：洞窟 → 山 → 雪山。地図の絵は保護者が Gemini で作ったもの（2026-10-27）
    // 町は左下、坑道は町の上の岩山の穴、山はまんなかの茶色い山、雪山は右上
    frostcrest: [
      { id: "base", kind: "base", x: 60, y: 124 },
      { id: "kodo", kind: "dungeon", x: 76, y: 80,
        note: "6階と12階に、強い魔物がいる。" },
      // 山（烈風の峰）はまんなかの茶色い山。ドワーフキングをたおすと開く（2026-11-08）。説明文は data.js の DUNGEONS.yama.intro
      { id: "yama", kind: "dungeon", x: 196, y: 62,
        note: "6階と12階に、強い魔物がいる。" },
      // 雪山（白銀の霊峰）は右上の白い山。大怪鳥をたおすと開く（2026-11-09）。説明文は data.js の DUNGEONS.yuki.intro
      { id: "yuki", kind: "dungeon", x: 282, y: 52,
        note: "6階と12階に、強い魔物がいる。" },
      // 前の地方への道：南西のはし（線路が地図の外へ出ていくところ）
      { id: "to_forest", kind: "road", to: "forestveil", x: 22, y: 166 },
      // 次の地方への道：東のはし（雪山の向こう）。氷牙獣をたおすと開く（2026-11-14）
      { id: "to_volca", kind: "road", to: "volcamarine", x: 306, y: 108 }
    ],
    // ヴォルカマリン（地方3。火と水の地方。2026-11-14 段階1）：水晶の鍾乳洞 → しずみの湖底神殿 → 紅蓮の火山。
    // 地図の絵は保護者が Gemini で作ったもの（2026-11-14）：町は左の川ぞい、鍾乳洞は湖の北の水晶の洞くつ、神殿は湖のまんなか、
    // 火山は右の赤い火山。湖底神殿は 2026-11-18 から、火山は 2026-11-20 から
    volcamarine: [
      { id: "base", kind: "base", x: 80, y: 110 },
      { id: "shonyu", kind: "dungeon", x: 192, y: 58,
        note: "5階と10階に、強い魔物がいる。" },
      { id: "kotei", kind: "dungeon", x: 184, y: 98,
        note: "6階と12階に、強い魔物がいる。" },
      { id: "kazan", kind: "dungeon", x: 298, y: 50,
        note: "6階と12階に、強い魔物がいる。" },
      // 前の地方への道：右下の雪山（白銀の霊峰を越えてきた）
      { id: "to_frost", kind: "road", to: "frostcrest", x: 300, y: 124 },
      // 地方4ノクトガルドへの道（2026-11-21 紅蓮の火山の段階5）：右上の暗い雲（いなずまの空）。紅蓮の竜をたおすと開く（2026-11-21 地方4の段階1）
      { id: "to_noct", kind: "road", to: "noctgard", x: 262, y: 14 }
    ],
    // ノクトガルド（地方4。魔王の地方。2026-11-21 段階1）：ダンジョンは魔王城だけ。
    // 地図の絵は保護者が Gemini で作ったもの（2026-11-21）：村は右下のがけの下、魔王城は右上、左の廃墟と噴水はむかしの城下町、
    // 左上の火山はヴォルカマリンの紅蓮の火山（そちらへもどる道）
    noctgard: [
      { id: "base", kind: "base", x: 262, y: 140 },
      { id: "castle", kind: "dungeon", x: 226, y: 58,
        note: "3階ごとに、よみがえった強い魔物がいる。28階は玉座の間。" },
      // 幻獣の祠（2026-11-22 から1体ずつ）：魔王城のその階の主をたおすと開く（2026-12-03 にヴォルカマリンの仮の場所から、左の城下町の廃墟へ移した）。
      // デバッグ用のセーブと全開放の試しのときは、いつでも見せる（shrine。下の isOpen・spots）
      { id: "gj_cerberus", kind: "dungeon", shrine: true, x: 70, y: 112,
        note: "幻獣ケルベロスがいる。たおすと最強の防具が手に入り、召喚士が呼べるようになる。" },
      { id: "gj_levia", kind: "dungeon", shrine: true, x: 160, y: 104,
        note: "幻獣リヴァイアサンがいる。たおすと最強の防具が手に入り、召喚士が呼べるようになる。" },
      { id: "gj_garuda", kind: "dungeon", shrine: true, x: 104, y: 100,
        note: "幻獣ガルーダがいる。たおすと最強の防具が手に入り、召喚士が呼べるようになる。" },
      { id: "gj_phoenix", kind: "dungeon", shrine: true, x: 60, y: 142,
        note: "幻獣フェニックスがいる。たおすと大事なもの「不死鳥の羽」が手に入り、召喚士が呼べるようになる。" },
      { id: "gj_jormun", kind: "dungeon", shrine: true, x: 104, y: 152,
        note: "幻獣ヨルムンガンドがいる。たおすと大事なもの「世界蛇のうろこ」が手に入り、召喚士が呼べるようになる。" },
      { id: "gj_gaia", kind: "dungeon", shrine: true, x: 160, y: 146,
        note: "幻獣ガイアがいる。たおすと大事なもの「大地のめぐみ」が手に入り、召喚士が呼べるようになる。" },
      // 玉座の間（試し。2026-12-02）：魔王の階だけを試す場所（廃墟の噴水）。魔王城の28階と同じ。デバッグ用のセーブと全開放の試しのとき（と魔王城28階をたおしたあと）に出す
      { id: "maou_trial", kind: "dungeon", shrine: true, x: 130, y: 128,
        note: "魔王が待つ玉座の間（試し）。魔王城の28階と同じ魔王の階だけを試せる。" },
      // 前の地方への道：左上の火山（紅蓮の火山をこえてきた）
      { id: "to_volca", kind: "road", to: "volcamarine", x: 40, y: 56 }
    ]
  };
  function region() { return GameData.regionOf(GameState.region()); }
  function spots() { return (SPOTS[region().id] || SPOTS.forestveil).filter(function (s) { return !s.shrine || isOpen(s); }); }   // 開いていない幻獣の祠は出さない
  // 幻獣の祠が開いているか：魔王城のその階（主）をたおしている。魔王城ができるまでは、デバッグ用のセーブと全開放の試しのときだけ開く
  function shrineOpen(id) {
    var D = GameData.dungeonOf(id);
    if (GameData.DUNGEONS.castle && GameState.castleFloor() >= D.castle) return true;
    return GameState.inSandbox() || !!(window.Sync && Sync.isDebug());
  }
  // 闇の闘技場が開いているか：魔王城のいちばん上の階（魔王）をたおした。デバッグ用のセーブと全開放の試しでは、いつでも
  function darkArenaOpen() {
    if (GameState.castleFloor() >= GameData.DUNGEONS.castle.floors) return true;
    return GameState.inSandbox() || !!(window.Sync && Sync.isDebug());
  }
  // 開いているか（作っていない場所はいつも閉じている）と、地図に出す名前
  function isOpen(s) {
    if (s.kind === "base") return true;
    if (s.soon) return GameState.progressOf(s.soon).deepest >= GameData.dungeonOf(s.soon).floors;
    if (s.shrine) return shrineOpen(s.id);
    if (s.kind === "road") return GameState.regionOpen(s.to);
    return !s.locked && GameState.unlocked(s.id);
  }
  function nameOf(s) {
    if (s.kind === "base") return region().base;
    if (s.kind === "road") return isOpen(s) ? (s.name || GameData.regionOf(s.to).name) + "へ" : "？？？";
    return isOpen(s) ? GameData.dungeonOf(s.id).name : "？？？";
  }
  function floorsOf(s) { return GameData.dungeonOf(s.id).floors; }
  var hover = null;

  function open() {
    Sound.bgm("world");
    el.hidden = false; dlg.hidden = true;
    document.getElementById("base").hidden = true;
    document.getElementById("worldTitle").textContent = region().name;
    draw();
    showRegionIntro();
  }
  // その地方にはじめて来たとき（2026-11-04）：地方の短い文を1回だけ出す
  function showRegionIntro() {
    var R = region();
    if (!R.intro || GameState.introSeen(R.id)) return;
    GameState.seenIntro(R.id);
    Dialog.alert(R.intro.join("\n"));
  }
  function close() { el.hidden = true; Base.showBase(null); }
  document.getElementById("worldBack").addEventListener("click", close);

  // ---------- 地図の絵 ----------
  function draw() {
    var dpr = window.devicePixelRatio || 1;
    var cssW = Math.min(el.querySelector(".panel").clientWidth - 40 || 600, 760, Math.max(280, (window.innerHeight - 120) * MW / MH));
    var cssH = Math.round(cssW * MH / MW);
    cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    var ctx = cv.getContext("2d");
    ctx.setTransform(cv.width / MW, 0, 0, cv.height / MH, 0, 0);
    ctx.imageSmoothingEnabled = false;
    function r(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
    function circle(x, y, rad, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
    // 地図の絵（mapart.js。読みこめたら描き直す）
    var art = MapArt.get(region().art.world, draw);
    if (art) ctx.drawImage(art, 0, 0, MW, MH); else r(0, 0, MW, MH, "#6a9a4a");
    // 場所の印
    spots().forEach(function (s) {
      var lit = hover === s.id;
      // 印：絵の上に、場所がわかる小さな印（村は絵に描いてあるので、指したときだけ光る輪）
      ctx.lineWidth = 1.5;
      if (s.kind === "base") {
        if (lit) { ctx.strokeStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2); ctx.stroke(); }
      } else if (s.kind === "road" && isOpen(s)) {
        // となりの地方への道：矢印の印
        var rc = lit ? "#f2c14e" : s.soon ? "#c8a0ff" : "#9fe0ff";   // まだ通れない道はむらさき
        circle(s.x, s.y, 7, "rgba(10,12,18,0.7)");
        ctx.strokeStyle = rc; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = rc; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("➜", s.x, s.y + 0.5);
      } else if (isOpen(s)) {
        ctx.strokeStyle = lit ? "#f2c14e" : "#ffe066"; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.stroke();
        circle(s.x, s.y, 3, lit ? "#f2c14e" : "#ffe066"); r(s.x - 1, s.y - 16, 2, 6, "#ffe066");
      } else {
        circle(s.x, s.y, 8, "rgba(20,20,30,0.7)");
        ctx.fillStyle = "#a3a8bd"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", s.x, s.y + 0.5);
      }
      ctx.font = "bold 8px \"Hiragino Maru Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic\", sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      var open = isOpen(s);
      var label = s.kind === "dungeon" && open ? nameOf(s) + "（" + reached(s) + "/" + floorsOf(s) + "階）" : nameOf(s);
      var tw = Furi.width(ctx, label) + 6, ly = s.y + (s.y > MH - 30 ? -22 : 12), rh = Furi.has(label) ? Furi.rubyHeight(8) : 0;   // ふりがなの分だけ札を上にのばす
      var lx = Math.max(tw / 2 + 2, Math.min(MW - tw / 2 - 2, s.x));   // 名前の札が地図からはみ出さないように
      r(lx - tw / 2, ly - rh, tw, 11 + rh, lit ? "rgba(242,193,78,0.95)" : "rgba(10,12,18,0.78)");
      ctx.fillStyle = lit ? "#1a1408" : !open ? "#a3a8bd" : "#ece7da"; Furi.draw(ctx, label, lx, ly + 1.5, 8);
    });
  }
  function reached(s) { return GameState.progressOf(s.id).deepest; }

  function spotAt(ev) {
    var rect = cv.getBoundingClientRect();
    var x = (ev.clientX - rect.left) / rect.width * MW, y = (ev.clientY - rect.top) / rect.height * MH;
    var list = spots();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (Math.abs(x - s.x) <= 22 && y >= s.y - 16 && y <= s.y + 24) return s;
    }
    return null;
  }
  cv.addEventListener("click", function (ev) {
    var s = spotAt(ev);
    if (!s) return;
    if (s.kind === "base") { close(); return; }
    if (!isOpen(s)) { showNote("まだ行けない場所。先のダンジョンの主をたおすと、道が開けるかも…？"); return; }
    if (s.soon) { showNote(s.note); return; }
    if (s.kind === "road") { goRegion(s.to); return; }
    // 休みの日と、1日に出発できる回数（保護者画面で決める。テスト用の設定で外せる）
    if (!GameState.unlimited() && !GameState.inSandbox()) {
      if (GameState.restToday()) { toRestTrial(); return; } // 休みの日：知恵の試練だけ
      if (GameState.adventuredToday()) { showNote("今日の冒険は終了しました。また明日！"); return; }
    }
    showFloors(s);
  });
  cv.addEventListener("mousemove", function (ev) {
    var s = spotAt(ev), id = s ? s.id : null;
    cv.style.cursor = s ? "pointer" : "default";
    if (id !== hover) { hover = id; draw(); }
  });
  window.addEventListener("resize", function () { if (!el.hidden) draw(); });

  // となりの地方へ移る（2026-10-27 保護者と決定：地図の端の道から）。移った先の地方の地図を出す。
  // 拠点にもどると、その地方の町に入る
  function goRegion(id) {
    hover = null;
    GameState.setRegion(id);
    Loading.show(GameData.regionOf(id).name + "へ", function () { open(); showNote(GameData.regionOf(id).name + "に着いた。"); });
  }
  function showNote(t) { document.getElementById("worldNote").textContent = t; }

  // ---------- 何階に挑むか ----------
  function showFloors(s) {
    showNote("");
    var floors = floorsOf(s), deepest = reached(s), next = Math.min(floors, deepest + 1);
    document.getElementById("dlgTitle").textContent = nameOf(s);
    // ダンジョンの説明（data.js の intro。2026-11-04 保護者が書いた文）と、ボスの階のお知らせ（s.note）
    document.getElementById("dlgNote").textContent = (GameData.dungeonOf(s.id).intro || []).join("") + "\n" + s.note;
    var go = document.getElementById("dlgNext");
    go.textContent = deepest >= floors ? "主をたおした！ 好きな階を選ぼう" : next + "階に挑む" + (GameData.isBossFloor(s.id, next) ? "（ボス）" : "");
    go.disabled = deepest >= floors;
    go.onclick = function () { toTrial(s.id, next); };
    var sel = document.getElementById("dlgFloor"); sel.textContent = "";
    for (var f = 1; f <= Math.max(1, deepest); f++) {
      var o = document.createElement("option"); o.value = f; o.textContent = GameData.floorName(f, s.id); if (f === deepest) o.selected = true; sel.appendChild(o);
    }
    document.getElementById("dlgAgain").disabled = deepest < 1;
    document.getElementById("dlgAgain").onclick = function () { toTrial(s.id, Number(sel.value) || 1); };
    document.getElementById("dlgCancel").onclick = function () { dlg.hidden = true; };
    // 闇の闘技場（2026-12-03）：魔王をたおすと、魔王城の中に開く。ダンジョンと同じく知恵の試練から
    document.getElementById("dlgDarkRow").hidden = !(s.id === "castle" && darkArenaOpen());
    document.getElementById("dlgDark").onclick = function () { toTrial("darkarena", 1); };
    dlg.hidden = false;
  }

  // ---------- 知恵の試練（段階6-1）----------
  function toTrial(dungeon, floor) {
    dlg.hidden = true;
    el.hidden = true;
    // 全開放の試し：知恵の試練はなし（4問正解・4教科の加護あり）。もどると出発する前にもどり、記録にもセーブにも残らない
    if (GameState.inSandbox()) { Base.depart(floor, null, { minutes: 10, correct: 4, subjects: ["math", "japanese", "science", "social"] }, dungeon); return; }
    // 保護者のデバッグ用の枠（2026-10-29）：知恵の試練はとばす。正解数は保護者画面で選ぶ（加護は算数から順に）。記録には入れない
    if (window.Sync && Sync.isDebug()) {
      var n = Sync.debugCorrect();
      Base.depart(floor, { correct: n, subjects: ["math", "japanese", "science", "social"].slice(0, n) }, null, dungeon);
      return;
    }
    // 出発ごとに新しい4問（1日に出発できる回数まで。テスト用に回数の制限をはずしたときは、最後の回をくり返す）
    var round = Math.min(GameState.adventuresToday() + 1, GameState.perDayToday());   // 土日は4回まで（2026-10-25）
    Trial.open(floor, function (res) { Base.depart(floor, res, null, dungeon); }, { round: round, dungeon: dungeon });
  }

  // 休みの日（保護者画面で決める）：ダンジョンは閉じていて、知恵の試練だけ解ける（段階6-2）
  function toRestTrial() {
    dlg.hidden = true;
    el.hidden = true;
    Trial.open(0, function (res) {
      GameState.logRest(res);
      Base.showBase(null);
      document.getElementById("baseNote").textContent = "今日はお休みの日。知恵の試練、おつかれさま！ ダンジョンはまた明日。";
    }, { rest: true });
  }

  return { open: open, close: close };
})();
