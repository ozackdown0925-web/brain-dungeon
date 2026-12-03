// 攻撃とスキル：ふつうの攻撃、スキル35の効果、飛ぶもの（矢・魔法弾・ファイア）、その場に残るもの（炎の壁）、降らせるもの（矢の雨）。
// 敵に当たったときの計算はここの hitEnemy にまとめる。
var Combat = (function () {
  var shots = [];   // 飛んでいるもの
  var zones = [];   // その場に残るもの
  var queue = [];   // あとで起きること（ためる・何回も・降ってくる）
  var effects = []; // 見た目だけ（まわりの輪、回復の光など）
  var hooks = { onKill: function () {}, room: null };

  function A() { return Party.actor; }
  // ---------- 行動のゲージ（2026-10-27 保護者と決定。ふつうの攻撃もスキルも同じ形） ----------
  // 攻撃が出る前（ため・構え・詠唱）は、今までどおり体のまわりの黄色い輪。
  // 攻撃が出たあとは、足もとの1本のゲージで「動けない時間（オレンジ）」と「次のふつうの攻撃まで（黄色）」を色で分ける。
  // actStart で始め、actPre(t) で「t 秒後に攻撃が出る」と決める（ring：黄色い輪も出す）。
  // 動けない時間（busy）と次の攻撃までの時間（wait）は、core.js が毎フレーム読んでのばす
  function actStart() { A().act = { el: 0, pre: 0, busyEnd: 0, waitEnd: 0 }; }
  function actPre(t, noRing) {
    var a = A(); if (!a.act) actStart();
    a.act.pre = Math.max(a.act.pre, a.act.el + t);
    if (!noRing && t > 0) effects.push({ kind: "charge", t: t, max: t });
  }

  // ---------- 敵に当たる ----------
  // spec：{ stat, mult, elem, crit, status, push }、ox/oy：押し返す向きの元
  var RIVAL_CAP = 0.45;
  // ボスへの大きな一撃は、伸びがにぶる（2026-11-11 保護者：子どもが組み合わせを考えて出した大ダメージは、ナーフせずに残したい。
  //   ボスだけ、一撃が最大HPの BOSS_SOFT をこえた分は BOSS_SOFT_RATE 倍にする。ふつうの攻撃（今は最大HPの2〜4%）は変わらない。
  //   例：盗賊のおかしら（HP 4800）に 900 → 384＋516×0.5＝642。ドワーフキング（HP 6000）に 900 → 480＋420×0.5＝690）
  var BOSS_SOFT = 0.08, BOSS_SOFT_RATE = 0.5;
  function hitEnemy(e, c, spec, ox, oy) {
    if (e.dead) return 0;
    var dealt = 0;
    var weapon = GameData.WEAPONS[c.weapon];
    // 「武器の属性」：魔法剣士の火炎剣などがかかっていれば、その属性（2026-10-20）
    var elem = spec.elem === "weapon" ? (c.enchant ? c.enchant.elem : weapon.element) : spec.elem;
    var pdef = e.pdef * (e.status["break"] ? 0.7 : 1);
    // best：物攻と魔攻の高い方。守りは使った方（物攻なら物防、魔攻なら魔防）。魔物使いの呼ぶスキル（2026-10-26 保護者と決定）
    var st = spec.stat === "best" ? (Party.eff(c, "matk") > Party.eff(c, "patk") ? "m" : "p") : spec.stat;
    var atk = st === "m" ? Party.eff(c, "matk") : Party.eff(c, "patk");
    var def = st === "m" ? e.mdef * (e.status.mbreak ? 0.8 : 1) : pdef;   // mbreak：スペルブレイク（魔防ダウン）
    if (spec.noDef) def = 0;   // 斬鉄剣：守りをむしする
    if (spec.mult > 0) {
      var res = Battle.damage(atk, def, { mult: spec.mult, element: elem, res: e.res, crit: Party.eff(c, "crit") + (spec.crit || 0), critMul: 1.5 + (c.stats.critDmg || 0) });
      // 最上級職のパッシブ（2026-11-16）：属性の極意（弱点 ×1.3→×1.5）・魔剣の極意（属性のダメージ）・竜の心（ボス）
      var rv0 = Battle.resOf(e, elem), up = 1;
      if (c.stats.weak && rv0 > 1) up *= (rv0 + c.stats.weak) / rv0;
      if (c.stats.elemDmg && ELEM_COLOR[elem]) up *= 1 + c.stats.elemDmg;
      if (c.stats.bossDmg && (e.def.boss || e.def.bossPart)) up *= 1 + c.stats.bossDmg;
      if (spec.farMul) up *= spec.farMul;   // 風読み：遠くの敵ほど強い（飛ぶ攻撃）
      if (up !== 1) res.amount = Math.max(1, Math.round(res.amount * up));
      // 闘技場の相手：1回で HP の 45% までしかへらない（2026-11-01 保護者：ヘッドショットの会心などで一撃で倒せてしまった。どんな技でも3回は当てる）
      if (e.rival && res.amount > Math.ceil(e.maxHp * RIVAL_CAP)) res.amount = Math.ceil(e.maxHp * RIVAL_CAP);
      if ((e.def.boss || e.def.bossPart) && !e.rival) {   // bossPart：魔獣の水晶・手（2026-12-03。強い一撃でいっきにこわれないよう、魔獣の HP で考える）
        var soft = (e.def.bossPart && e.owner ? e.owner.maxHp : e.maxHp) * BOSS_SOFT;
        if (res.amount > soft) res.amount = Math.round(soft + (res.amount - soft) * BOSS_SOFT_RATE);
      }
      // ドワーフキングの盾がまえ（2026-11-07）：前からの攻撃は減る。横・後ろからはふつう
      var guarded = !spec.noGuard && Bosses.guardFront(e, ox, oy);   // 斬鉄剣は盾もむし（2026-11-24）
      if (guarded) { res.amount = Math.max(1, Math.round(res.amount * e.def.guardCut)); res.crit = false; }
      // 氷牙獣の氷のよろい（2026-11-09）：受けるダメージ半分。火の攻撃を当てるととける（その1回はふつうに当たる）
      if (e.armor > 0 && spec.noGuard) Bosses.meltArmor(e, true);   // 斬鉄剣：氷のよろいも斬りさく（2026-11-24）
      else if (e.armor > 0) {
        if (elem === "fire") Bosses.meltArmor(e, true);
        else {
          res.amount = Math.max(1, Math.round(res.amount * Bosses.armorMult(e))); res.crit = false;
          if (!(e.guardPop > Date.now())) { e.guardPop = Date.now() + 900; Battle.pop(e.x, e.y - 52, "かたい！", "#9ff4ff", 8); }
        }
      }
      // ヨロイガニのからごもり（2026-11-15）：打（こぶし・杖でたたく・かぶと割りなど）でたたくと、ひびが入って、何回かでわれる。打のほかは、ほとんど効かない。われたあとは少し多く効く
      if (e.def.kind === "crab_boss") {
        var sm = Bosses.shellMult(e, elem);
        if (e.shelled && elem === "strike") Bosses.crackShell(e);
        else if (sm < 1) {
          res.crit = false;
          if (!(e.guardPop > Date.now())) { e.guardPop = Date.now() + 900; Battle.pop(e.x, e.y - 52, "かたい！ たたいてわろう", "#c8d0dc", 8); }
        }
        if (sm !== 1) res.amount = Math.max(1, Math.round(res.amount * sm));
      }
      // 大ダコ（2026-11-18）：床から出た足を全部切ると、ひるむ。ひるんでいるあいだは多く効く
      if (e.def.kind === "octo_boss") { var om = Bosses.octoMult(e); if (om !== 1) res.amount = Math.max(1, Math.round(res.amount * om)); }
      // 炎の巨人（2026-11-20）：炎のよろいのあいだは、あまり効かない。当てた数で炎が消える（水は3回分）。消えてふらついているあいだは多く効く
      // 紅蓮の竜（2026-11-20）：柱にぶつかって目を回しているあいだは多く効く
      if (e.def.kind === "fdragon_boss") { var fm = Bosses.fdragonMult(e); if (fm !== 1) res.amount = Math.max(1, Math.round(res.amount * fm)); }
      if (e.def.kind === "giant_boss") {
        var gm = Bosses.giantMult(e, elem);
        Bosses.douse(e, elem);
        if (gm < 1) res.crit = false;
        if (gm !== 1) res.amount = Math.max(1, Math.round(res.amount * gm));
      }
      dealt = res.amount;
      GameState.noteHit(e.type, elem, Battle.resOf(e, elem)); // 図鑑：試した属性の効き方
      e.hp -= res.amount; e.flash = 0.1;
      if (spec.normal) legendOnHit(e, c, res);   // 最強武器のふつうの攻撃の効き目（デュランダル・トールアックス。2026-12-03）
      if (spec.noGuard) Battle.pop(e.x, e.y - 44, "斬鉄！", "#e8f4ff", 9);
      e.swingsTaken = (e.swingsTaken || 0) + 1;
      Battle.showHit(e.x, e.y - 20, res, false);
      Sound.play("hit");
      if (guarded) {   // 盾ではじいた：銀の火花と「ガード」
        effects.push({ kind: "spark", x: e.x + e.face.x * (e.r + 2), y: e.y - 10 + e.face.y * 6, t: 0.2, max: 0.2, ang: Math.random() * Math.PI, color: "#e6ecf4" });
        if (!(e.guardPop > Date.now())) { e.guardPop = Date.now() + 600; Battle.pop(e.x, e.y - 52, "ガード", "#c8d0dc", 8); }
      }
      // 当たったところに、火花（物理）か、はじける光（魔法）を出す。
      // 火・水・草・光・闇の攻撃は、属性ごとのエフェクト（2026-10-27 保護者と決定。魔法剣・魔法・スキルのどれでも）。
      // 弱点をついたときは大きく・長く、効かないときは小さく・うすく
      if (ELEM_COLOR[elem]) {
        var rv = Battle.resOf(e, elem), big = rv > 1, none = rv <= 0, dur = big ? 0.55 : none ? 0.3 : 0.42;
        effects.push({ kind: "elem", elem: elem, big: big, none: none, x: e.x, y: e.y - 6, t: dur, max: dur, ang: Math.random() * Math.PI * 2, seed: Math.random() * 100 });
      } else effects.push({ kind: spec.stat === "m" ? "burst" : "spark", x: e.x, y: e.y - 6, t: 0.2, max: 0.2, ang: Math.random() * Math.PI,
        color: spec.color || (spec.stat === "m" ? "#c9a8ff" : "#fff3c4") });
      if (e.status.sleep) delete e.status.sleep;
    }
    if (spec.status && Math.random() < spec.status.chance) Enemies.addStatus(e, spec.status.type, spec.status.dur);
    var push = spec.push === undefined ? 3 : spec.push;
    if (push && hooks.room && !(e.def && (e.def.boss || e.def.fixed))) { // ボスとモンスターの巣は押し返されない
      var dx = e.x - ox, dy = e.y - oy, d = Math.sqrt(dx * dx + dy * dy) || 1;
      hooks.room.move(e, dx / d * push, dy / d * push);
    }
    if (e.hp <= 0 && !Bosses.guardDeath(e)) {
      e.dead = true; Sound.play("kill"); hooks.onKill(e);
      // パッシブ「闘志」：敵をたおすと、少しのあいだ物攻が上がる（かけ直すと時間がのびる）
      if (c.stats.fervor) addBuff(c, { stat: "patk", pct: c.stats.fervor, dur: 5 }, "fervor");
      if (c.stats.mpOnKill && !c.down) c.mp = Math.min(c.stats.mp, c.mp + c.stats.mp * c.stats.mpOnKill);   // 魔力循環
    }
    return dealt;
  }
  // デュランダル（drain）：与えたダメージの一部だけ HP が回復。トールアックス（critBolt）：会心なら、その敵に雷が落ちる
  function legendOnHit(e, c, res) {
    if (c.stats.drain && !c.down) {
      var heal = Math.max(1, Math.round(res.amount * c.stats.drain));
      if (c.hp < c.stats.hp) { c.hp = Math.min(c.stats.hp, c.hp + heal); Battle.pop(A().x, A().y - 34, "+" + heal, "#7be08a", 7); }
    }
    if (c.stats.critBolt && res.crit) {
      var bolt = Math.max(1, Math.round(res.amount * c.stats.critBolt));
      e.hp -= bolt;
      effects.push({ kind: "elem", elem: "light", big: true, none: false, x: e.x, y: e.y - 6, t: 0.55, max: 0.55, ang: Math.random() * Math.PI * 2, seed: Math.random() * 100 });
      Battle.pop(e.x, e.y - 52, "雷！ " + bolt, "#fff27a", 9);
    }
  }
  var ELEM_COLOR = { fire: "#ff8a3d", water: "#5aa9ff", grass: "#9be36a", light: "#fff2a0", dark: "#9a5ad0" };
  // 強くする効果をかける（2026-10-20 保護者と決定）：同じスキルをかけ直すと時間がのびるだけ。
  // ちがうスキルの同じ効果は、2つまで足し算で重なる（3つ目をかけると、いちばん古いものが消える）
  function addBuff(m, f, src) {
    m.buffs = m.buffs.filter(function (b) { return !(b.stat === f.stat && b.src === src); });
    var same = m.buffs.filter(function (b) { return b.stat === f.stat; });
    if (same.length >= 2) m.buffs.splice(m.buffs.indexOf(same[0]), 1);
    m.buffs.push({ stat: f.stat, pct: f.pct, t: f.dur, src: src });
  }
  // 隠れみの術：こちらから攻撃すると終わる
  function unhide() { if (A().hidden > 0) { A().hidden = 0; Battle.pop(A().x, A().y - 30, "見つかった", "#a3a8bd", 7); } }
  // スキルで使うMP（パッシブ「MPの節約」でへる）
  function mpCost(c, s) { return Math.round((s.mp || 0) * (1 - ((c.stats && c.stats.mpcut) || 0))); }

  // 扇の範囲（reach・arc）の敵に当てる
  function hitArc(c, spec, reach, arc) {
    var a = A();
    var ang = Math.atan2(a.face.y, a.face.x);
    var n = 0;
    Enemies.hostile().forEach(function (e) {
      var dx = e.x - a.x, dy = e.y - a.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > reach + e.r + a.r) return;
      var da = Math.abs(Math.atan2(dy, dx) - ang);
      if (da > Math.PI) da = Math.PI * 2 - da;
      if (da > arc && dist > e.r + a.r + 2) return;
      hitEnemy(e, c, spec, a.x, a.y); n++;
    });
    return n;
  }
  function hitAround(c, spec, x, y, radius) {
    Enemies.hostile().forEach(function (e) {
      var dx = e.x - x, dy = e.y - y;
      if (Math.sqrt(dx * dx + dy * dy) <= radius + e.r) hitEnemy(e, c, spec, x, y);
    });
  }

  function addShot(c, spec, angle) {
    var a = A();
    var speed = spec.speed || 170, range = (spec.range || 150) * rangeMul(c);
    shots.push({
      c: c, spec: spec, x: a.x + Math.cos(angle) * 6, y: a.y - 3 + Math.sin(angle) * 6, x0: a.x, y0: a.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: range / speed,
      size: spec.size || 1, color: spec.color || (spec.stat === "m" ? "#c9a8ff" : "#e8d8b0"), arrow: !spec.size
    });
  }

  // ---------- 自動で狙う（飛ぶ攻撃） ----------
  // range より近い敵のうち、いちばん近い敵（向きに関係なく）。いなければ null
  function autoTarget(range) {
    var a = A(), best = null, bd = 0;
    Enemies.hostile().forEach(function (e) {
      var dx = e.x - a.x, dy = e.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > range + e.r) return;
      if (!best || d < bd) { best = e; bd = d; }
    });
    return best;
  }
  // range より近い敵がいれば、その方を向く（槍の突き。向きに関係なく、いちばん近い敵）
  function faceNearest(range) {
    var a = A(), t = autoTarget(range);
    if (!t) return;
    var dx = t.x - a.x, dy = t.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    a.face = { x: dx / d, y: dy / d };
  }
  // いちばん近い敵の方を向いて、その向き（角度）を返す。敵がいなければ今の向き
  function aimAt(range) {
    var a = A(), t = autoTarget(range);
    if (t) {
      var dx = t.x - a.x, dy = t.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      a.face = { x: dx / d, y: dy / d };
    }
    return Math.atan2(a.face.y, a.face.x);
  }
  // ふつうの攻撃が飛ぶ武器なら、その届く距離（飛ばない武器は 0）
  function shotRange(c) {
    var w = GameData.WEAPONS[c.weapon];
    if (w.shot) return w.shot.range * rangeMul(c);
    if (w.bolt && GameData.inLine(c.job, w.boltFor)) return w.bolt.range * rangeMul(c);
    return 0;
  }
  // 矢と魔法の玉のとどく距離の倍率（パッシブ「たかの目」）
  function rangeMul(c) { return (c && c.stats && c.stats.rangeMul) || 1; }
  // 今のキャラが狙っている敵（印を出すため）
  function targetFor(c) {
    var r = shotRange(c);
    return r ? autoTarget(r) : null;
  }

  // ---------- ふつうの攻撃 ----------
  // 遠くへ飛ばす攻撃（弓・魔法弾）は、狙いを定めるあいだ（撃つ前）と撃ったあと、少しのあいだ動けない
  // （逃げながら撃つと、敵が追いつけなかったため。2026-10-18 保護者の案）
  // 2026-10-18：まだ逃げられたので長くした（弓 0.25＋0.2 → 0.35＋0.3、魔法弾 0.2＋0.15 → 0.3＋0.25）
  var AIM = { bow: { before: 0.35, after: 0.3 }, bolt: { before: 0.3, after: 0.25 } };
  function shootAfterAim(c, aim, spec, n) {
    var a = A();
    a.busy = aim.before + aim.after;
    actPre(aim.before);
    later(aim.before, function () {
      if (Party.current() !== c || c.down) return;   // 狙っているあいだに入れかえた・たおれた
      Sound.play("swing");
      var r = shotRange(c), ang = r ? aimAt(r) : Math.atan2(a.face.y, a.face.x);   // 撃つときに狙い直す
      if ((n || 1) > 1) { addShot(c, spec, ang - 0.08); addShot(c, spec, ang + 0.08); }   // 影分身：2つ飛ぶ
      else addShot(c, spec, ang);
    });
  }
  // スキル用：狙う時間のあとに fn を行う（撃つ前後に止まる）。ため（charge）のあとでも同じ
  function aimThen(c, aim, fn) {
    var a = A(), k = castK(c), before = aim.before * k;
    a.busy = Math.max(a.busy, (aim.before + aim.after) * k);
    actPre(before);
    later(before, function () { if (Party.current() !== c || c.down) return; fn(); });
  }
  // パッシブ「すばやい構え」（魔物使い、2026-10-26）：スキルの構え・ための時間にかける数（0.7 なら30%短い）
  function castK(c) { return 1 - ((c && c.stats && c.stats.castcut) || 0); }
  function normalAttack(c) {
    var a = A();
    var w = GameData.WEAPONS[c.weapon];
    unhide();
    actStart();
    a.wait = GameData.weaponWait(c.weapon, c.job) * Party.eff(c, "wait");
    // パッシブ「影分身」（2026-10-20）：1回の強さを下げて2回当てる。弓と魔法の玉は2つ飛ぶ
    var dbl = c.stats.double || 0, k = (dbl ? dbl : 1) * (1 + (c.stats.normal || 0));   // normal：パッシブ「剣の極意」
    // 1回の強さは武器ごとの倍率（data.js の power）
    // イージスボウ（最強の弓、2026-12-03 保護者の希望）：影分身と同じく2本飛ぶ（1本の強さは twinShot 倍）。影分身と重ねても2本まで
    var twin = w.shot && c.stats.twinShot && !dbl;
    if (w.shot) { shootAfterAim(c, AIM.bow, { stat: "p", mult: (w.power || 1) * k * (twin ? c.stats.twinShot : 1), elem: "weapon", speed: w.shot.speed, range: w.shot.range, onHit: mpOnHit }, dbl || twin ? 2 : 1); return; }
    if (w.bolt && GameData.inLine(c.job, w.boltFor)) {
      shootAfterAim(c, AIM.bolt, { stat: "m", mult: (w.bolt.power || 1) * k, elem: "none", speed: w.bolt.speed, range: w.bolt.range, size: 2, color: "#c9a8ff", onHit: mpOnHit }, dbl ? 2 : 1);
      return;
    }
    // 大剣・斧（2026-10-26 保護者の希望）：振る前に少しためる（windup）、振ったあとは少し動けない（recover）。
    // 2026-10-27：ためが長いと、振る前に敵が動いて当てにくいので、前を短くして、残りを振ったあとに回した（合わせた長さは同じ）。
    // ためと動けない時間の分だけ次の攻撃もおそくなるので、1秒あたりの強さが剣とほぼ同じになる
    if (w.windup) {
      a.wait += w.windup + (w.recover || 0);
      a.busy = Math.max(a.busy, w.windup);
      actPre(w.windup);
      later(w.windup, function () { if (Party.current() !== c || c.down) return; meleeSwing(c, w, k, dbl); });
      return;
    }
    meleeSwing(c, w, k, dbl);
  }
  // 近くを斬る・たたく・突く（ふつうの攻撃）
  function meleeSwing(c, w, k, dbl) {
    var a = A();
    Sound.play("swing");
    // グングニル（最強の槍、2026-12-03）：突きが長くのびる（lanceLong）
    var reach = w.thrust && c.stats.lanceLong ? Math.round(w.reach * (1 + c.stats.lanceLong)) : w.reach;
    if (w.thrust) faceNearest(reach + 12);   // 槍：いちばん近い敵の方を向いてから突く（2026-10-21）
    a.swing = 0.15; a.swingMax = 0.15; a.swingFlip = !a.swingFlip; a.swingArc = w.arc; a.swingReach = reach;
    // 拳（2026-10-22）：斬る光ではなく、前へ打つ拳の衝撃
    var punch = c.weapon === "fist";
    a.swingKind = w.thrust ? "thrust" : punch ? "punch" : "";
    a.swingColor = c.enchant ? ELEM_COLOR[c.enchant.elem] : "#ffffff";
    if (w.thrust) effects.push({ kind: "lance", reach: reach, t: 0.16, max: 0.16, thin: reach === w.reach, color: c.enchant ? ELEM_COLOR[c.enchant.elem] : reach === w.reach ? "#e8f4ff" : "#ffe8a0" });
    if (punch) effects.push({ kind: "punch", reach: w.reach, t: 0.22, max: 0.22, flip: a.swingFlip, color: c.enchant ? ELEM_COLOR[c.enchant.elem] : "#ffd27a" });
    var spec = { stat: "p", mult: (w.power || 1) * k, elem: "weapon", normal: true };
    // カイザーナックル（最強の拳、2026-12-03）：ふつうの攻撃を comboCrit 回続けて当てると、次の1回はかならず会心。外れたら数えなおし
    var combo = c.stats.comboCrit && punch;
    if (combo && (c.combo || 0) >= c.stats.comboCrit) { spec.crit = 1; c.combo = -1; Battle.pop(a.x, a.y - 30, "カイザー！", "#ffd24a", 9); }
    if (hitArc(c, spec, reach, w.arc)) { mpOnHit(c); if (combo) c.combo = (c.combo || 0) + 1; }
    else if (combo) c.combo = 0;
    // エクスカリバー（最強の大剣、2026-12-03）：HP が8割以上のとき、前へ光の刃が飛ぶ
    if (c.stats.lightBlade && c.hp >= c.stats.hp * 0.8) {
      addShot(c, { stat: "p", mult: (w.power || 1) * k * c.stats.lightBlade, elem: "weapon", speed: 230, range: 150, size: 3, color: "#fff2a0" }, Math.atan2(a.face.y, a.face.x));
    }
    if (w.recover) a.busy = Math.max(a.busy, w.recover);   // 大剣・斧：振ったあと、少し動けない
    if (dbl) later(0.1, function () {   // 影分身：少しおくれて、もう1回
      if (Party.current() !== c || c.down) return;
      a.swing = 0.15; a.swingMax = 0.15; a.swingFlip = !a.swingFlip; a.swingColor = "#9a8ad0";
      if (w.thrust) effects.push({ kind: "lance", reach: reach, t: 0.16, max: 0.16, thin: true, color: "#9a8ad0" });
      if (punch) effects.push({ kind: "punch", reach: w.reach, t: 0.18, max: 0.18, flip: a.swingFlip, color: "#9a8ad0" });
      if (hitArc(c, { stat: "p", mult: spec.mult, elem: "weapon" }, reach, w.arc)) mpOnHit(c);
    });
  }
  // パッシブ「魔力吸収」：ふつうの攻撃が当たると、MPが少し回復する
  function mpOnHit(c) {
    if (!c.stats.mpOnHit || c.down) return;
    c.mp = Math.min(c.stats.mp, c.mp + c.stats.mp * c.stats.mpOnHit);
  }

  // ---------- スキル ----------
  // 使えないときは、その理由を返す（使えたら ""）
  function useSkill(c, id) {
    var s = GameData.SKILL[id];
    if (!s) return "";
    if (c.status.sleep) return "眠っている";
    if (s.once && c.used[id]) return "この冒険ではもう使った";
    if ((c.ct[id] || 0) > 0) return "まだ使えない";
    var cost = mpCost(c, s);
    if (c.mp < cost) return "MPがたりない";
    if (s.fx[0].t === "revive" && !Party.members().some(function (m) { return m.down; })) return "倒れた仲間がいない";
    c.mp -= cost;
    c.ct[id] = s.ct * (1 - (c.stats.ctcut || 0)) * (s.fx.some(function (f) { return f.t === "summon"; }) ? 1 - (c.stats.summonCt || 0) : 1);   // パッシブ「賢者の知恵」「幻獣の絆」
    if (s.fx[0].t !== "hide") unhide();
    if (s.once) c.used[id] = true;
    Sound.play("skill");
    // スキルの演出（2026-10-21 保護者の案）：構え（黄色い輪）→ 画面が少し暗くなり、使った仲間のまわりが光る → 技が出る。
    // どのスキルも 0.25 秒は構える。もともと構えやためが長いスキル（弓・魔法・ためる技）は、そのままの長さ。時間は止めない
    var own = ownWindup(s.fx) * castK(c), col = castColor(s), castT = CAST_TIME * castK(c);
    actStart();
    if (own > 0) {
      curSkill = id;
      run(c, s.fx, 0);
      afterSkillWait(c);
      later(own, function () { if (Party.current() === c && !c.down) castFlash(col, s.name); });
      return "";
    }
    var a = A();
    a.busy = Math.max(a.busy, castT);
    actPre(castT);
    later(castT, function () {
      if (Party.current() !== c || c.down || c.status.sleep) {   // 構えているあいだに入れかえた・たおれた・眠った：MP と待ち時間はもどす
        c.mp = Math.min(c.stats.mp, c.mp + cost); c.ct[id] = 0; if (s.once) c.used[id] = false;
        return;
      }
      castFlash(col, s.name);
      curSkill = id;
      run(c, s.fx, 0);
      afterSkillWait(c);
    });
    return "";
  }
  // スキルのあとは、ふつうの攻撃も武器の待ち時間だけ待つ（2026-10-22：スキルの直後にふつうの攻撃がつながり、
  // 大剣・斧の大きな一撃がすぐ出て強すぎたため）。スキルで動けないあいだ（busy）がすんでから数える
  function afterSkillWait(c) {
    var a = A(), ww = GameData.weaponWait(c.weapon, c.job) * Party.eff(c, "wait");
    a.wait = Math.max(a.wait, (a.busy || 0) + ww);
  }

  var CAST_TIME = 0.25;
  // もともとある構え・ための長さ（なければ 0）：ためる技（charge）、狙ってから撃つ技（shot・rain・zone）
  function ownWindup(fx) {
    var f = fx[0];
    if (f.t === "charge") return f.time;
    if (f.t === "shot") return f.stat === "m" ? AIM.bolt.before : AIM.bow.before;
    if (f.t === "rain") return AIM.bow.before;
    if (f.t === "zone") return AIM.bolt.before;
    return 0;
  }
  // 光の色：スキルの色があればその色。なければ魔法は青紫、回復・強くする技は緑、ほかは金色
  function castColor(s) {
    for (var i = 0; i < s.fx.length; i++) if (s.fx[i].color) return s.fx[i].color;
    var t = s.fx[0].t;
    if (t === "heal" || t === "buff" || t === "cure" || t === "revive" || t === "regen") return "#9fe8a0";
    for (var j = 0; j < s.fx.length; j++) if (s.fx[j].stat === "m") return "#b48cff";
    return "#ffe7a0";
  }
  // 画面が少し暗くなり、使った仲間のまわりが光る（0.4秒）。技の名前も、構えが終わって技が出るときに出す（2026-10-21 保護者の希望）
  var cast = null;
  function castFlash(color, name) {
    cast = { t: 0.4, max: 0.4, color: color, seed: Math.random() * 6 };
    if (name) Battle.pop(A().x, A().y - 30, name, "#ffe7a0", 8);
  }
  // 敵のあとで、キャラより先に描く（使った仲間は暗くならない）
  function drawCastBack(cam, view) {
    if (!cast) return;
    var ctx = Render.ctx, a = A(), q = 1 - cast.t / cast.max;
    var env = q < 0.15 ? q / 0.15 : q > 0.6 ? (1 - q) / 0.4 : 1;
    // 2026-10-21 保護者の感想で、暗さ 0.32 → 0.45、まわりの光を明るく大きく
    Render.rect(0, 0, view.w, view.h, "rgba(8,6,20," + (0.45 * env).toFixed(3) + ")");
    var x = a.x - cam.x, y = a.y - cam.y - 6;
    glowDot(ctx, x, y, 28 + 12 * q, "#ffffff", cast.color, 0.85 * env);
    glowDot(ctx, x, y, 12, "#ffffff", "#ffffff", 0.35 * env);
    ctx.strokeStyle = rgba(cast.color, Math.min(1, env)); ctx.lineWidth = 2;
    ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y + 11, 10 + 10 * q, (10 + 10 * q) * 0.4, 0, 0, Math.PI * 2); else ctx.arc(x, y + 11, 10 + 10 * q, 0, Math.PI * 2); ctx.stroke();
  }
  // キャラの前：のぼる光の粒
  function drawCastFront(ctx, cam) {
    if (!cast) return;
    var a = A(), q = 1 - cast.t / cast.max, env = q > 0.6 ? (1 - q) / 0.4 : 1;
    for (var n = 0; n < 8; n++) {
      var ph = (q * 1.6 + n / 8) % 1, ang = cast.seed + n * 0.785;
      var px = a.x - cam.x + Math.cos(ang) * (8 + 6 * ph), py = a.y - cam.y + 4 - ph * 26;
      glowDot(ctx, px, py, 3.5, "#ffffff", cast.color, Math.min(1, (1 - ph) * 1.3) * env);
    }
  }

  // 効果を順に行う。charge があれば、その時間だけ待ってから続ける
  function run(c, fx, from) {
    for (var i = from; i < fx.length; i++) {
      var f = fx[i];
      if (f.t === "charge" || f.t === "pause") {   // pause：見た目を出さずに少し待つ（旋風撃の回転のあと）
        var ft = f.t === "charge" ? f.time * castK(c) : f.time;   // ためは「すばやい構え」で短くなる
        A().busy = Math.max(A().busy, ft);
        actPre(ft, f.t !== "charge");   // ためのあとに技が出る（pause も、そのあとに出る。pause は輪を出さない）
        later(ft, (function (next) { return function () { run(c, fx, next); }; })(i + 1));
        return;
      }
      apply(c, f);
    }
  }

  var curSkill = "";   // いま使っているスキル（強くする効果の出どころ）
  function apply(c, f) {
    var a = A();
    var w = GameData.WEAPONS[c.weapon];
    var ang = Math.atan2(a.face.y, a.face.x);
    switch (f.t) {
      case "arc":
        var rch = f.reach || w.reach || 18;
        if (f.vis === "lance" || f.vis === "issen") { faceNearest(rch + 12); ang = Math.atan2(a.face.y, a.face.x); }   // 斬鉄剣も、ためのあとに近い敵の方を向く（2026-11-24）   // 槍の突きのスキルも、近い敵の方を向く
        a.swing = 0.18; a.swingMax = 0.18; a.swingFlip = !a.swingFlip; a.swingArc = f.arc || w.arc || 1; a.swingReach = rch; a.swingColor = f.color || "#ffe7a0";
        var fistArc = c.weapon === "fist" && !f.vis;   // 拳で打つスキル（気の拳など）も、拳の衝撃（2026-10-22）
        a.swingKind = f.vis === "lance" ? "thrust" : fistArc ? "punch" : "";
        if (fistArc) effects.push({ kind: "punch", reach: rch, t: 0.22, max: 0.22, big: true, flip: a.swingFlip, color: f.color || "#fff3c4" });
        if (f.vis === "smash") effects.push({ kind: "smash", x: a.x + a.face.x * rch * 0.7, y: a.y + a.face.y * rch * 0.7, t: 0.45, max: 0.45 });
        if (f.vis === "issen") {   // 斬鉄剣（2026-11-24）：前を横切る細い一閃の光
          effects.push({ kind: "beam", x: a.x - a.face.x * 6, y: a.y - 4 - a.face.y * 6, ang: ang, len: rch * 2 + 12, w: 5, t: 0.35, max: 0.35, color: "#e8f4ff" });
          effects.push({ kind: "smash", x: a.x + a.face.x * rch * 0.7, y: a.y + a.face.y * rch * 0.7, t: 0.45, max: 0.45 });
        }
        if (f.vis === "lance") effects.push({ kind: "lance", reach: rch, t: 0.22, max: 0.22, color: f.color });
        if (f.vis === "quake") effects.push({ kind: "crack", x: a.x, y: a.y, lines: crackLines(ang, rch * 1.3, f.arc || 0.8), t: 0.7, max: 0.7 });
        hitArc(c, f, rch, f.arc || w.arc || 1);
        break;
      case "around":
        if (f.vis === "abyss") { abyss(c, f); break; }
        if (f.vis === "spin" || f.vis === "sweep") {
          effects.push({ kind: "spin", low: f.vis === "sweep", r: f.radius, flip: (a.swingFlip = !a.swingFlip), t: 0.3, max: 0.3,
            color: f.color || (f.vis === "sweep" ? "#ffcf8a" : "#ffe7a0") });
        } else if (f.vis === "flame" || f.vis === "firestorm" || f.vis === "leaf") {
          // 火遁の術・ファイアストーム・リーフストーム：まわりを回るうず（2026-10-20）
          effects.push({ kind: "swirl", look: f.vis, x: a.x, y: a.y, r: f.radius, t: 0.8, max: 0.8, seed: Math.random() * 6 });
        } else if (f.vis === "dust") {   // ダイヤモンドダスト（2026-11-16）：まわりに氷のつぶ
          effects.push({ kind: "dust", x: a.x, y: a.y, r: f.radius, t: 1.4, max: 1.4, seed: Math.random() * 100 });
        } else if (f.vis === "tidal") {
          effects.push({ kind: "tidal", x: a.x, y: a.y, r: f.radius, t: 0.7, max: 0.7, seed: Math.random() * 6 });
        } else {
          effects.push({ kind: "wave", x: a.x, y: a.y, r: f.radius, t: f.stat === "m" ? 0.5 : 0.25, max: f.stat === "m" ? 0.5 : 0.25,
            color: f.color || "#ffe7a0", magic: f.stat === "m", seed: Math.random() * 6 });
        }
        hitAround(c, f, a.x, a.y, f.radius);
        break;
      case "dash":
      case "backstep":
        var dir = f.t === "dash" ? 1 : -1, go = f.dist;
        if (dir < 0) aimAt(150); // 下がるときは、いちばん近い敵の方を向いてから、その反対へ
        // 踏みこむときは、前にいる敵の手前で止まる（通りぬけない）
        if (dir > 0) { var front = nearestInFront(f.dist + 20, 0.6); if (front) go = Math.max(0, Math.min(go, front.dist - front.e.r - a.r - 4)); }
        var sx0 = a.x, sy0 = a.y;
        Enemies.moveBlocked(hooks.room, a, a.face.x * go * dir, a.face.y * go * dir); // 敵はすり抜けない
        a.inv = Math.max(a.inv, 0.2);
        effects.push({ kind: "trail", x0: sx0, y0: sy0, x1: a.x, y1: a.y, t: 0.35, max: 0.35 });   // 残像と土けむり
        break;
      case "shot":
        // 遠くへ飛ばすスキルも、ふつうの攻撃と同じく撃つ前後に少し止まる（2026-10-19 保護者の希望）
        aimThen(c, f.stat === "m" ? AIM.bolt : AIM.bow, function () {
          var ang2 = aimAt((f.range || 150) * rangeMul(c)); // いちばん近い敵へ向けて飛ばす
          var n = f.count || 1, spread = f.spread || 0;
          for (var k = 0; k < n; k++) addShot(c, f, ang2 + (k - (n - 1) / 2) * spread);
        });
        break;
      case "rapid":
        // hits：1回ごとにちがう斬り（エレメントブレイク）。step：1回ごとに前へ進む（迅雷斬。敵はすりぬけない）
        var walk0 = f.spinWalk ? { x: a.face.x, y: a.face.y } : null;   // 大車輪：進む向きは変えずに、体の向きだけ回す（2026-11-24）
        if (walk0) { var wt0 = nearestInFront(80, 0.3); if (!wt0) { var wn = autoTarget(80); if (wn) { var wd = Math.sqrt((wn.x - a.x) * (wn.x - a.x) + (wn.y - a.y) * (wn.y - a.y)) || 1; walk0 = { x: (wn.x - a.x) / wd, y: (wn.y - a.y) / wd }; } } }
        for (var r = 0; r < f.count; r++) later(r * f.interval, (function (r) { return function () {
          if (Party.current() !== c || c.down) return;
          if (walk0) {
            var wx0 = a.x, wy0 = a.y;
            Enemies.moveBlocked(hooks.room, a, walk0.x * f.step, walk0.y * f.step);
            effects.push({ kind: "trail", x0: wx0, y0: wy0, x1: a.x, y1: a.y, t: 0.25, max: 0.25 });
            var wa = Math.atan2(walk0.y, walk0.x) + (r + 1) * Math.PI / 2;
            apply(c, f.hit);
            a.face = { x: Math.cos(wa), y: Math.sin(wa) };   // 向きが前・横・後ろ・横と回る
            return;
          }
          if (f.chase) chaseNearest(f.chase, (f.hit && (f.hit.reach || f.hit.radius)) || 18);   // 無双乱舞・魔炎連舞：敵を追いかけながら
          if (f.step) {   // 迅雷斬：一歩ふみこむ（残像を少し残す）
            var sx0 = a.x, sy0 = a.y;
            Enemies.moveBlocked(hooks.room, a, a.face.x * f.step, a.face.y * f.step);
            effects.push({ kind: "trail", x0: sx0, y0: sy0, x1: a.x, y1: a.y, t: 0.25, max: 0.25 });
          }
          apply(c, f.hits ? f.hits[r % f.hits.length] : f.hit);
        }; })(r));
        a.busy = f.count * f.interval;
        if (f.step) a.inv = Math.max(a.inv, f.count * f.interval);
        if (f.chase) a.inv = Math.max(a.inv, f.count * f.interval * 0.5);
        break;
      case "rain":
        aimThen(c, AIM.bow, function () { rain(c, f); });
        break;
      case "zone":
        aimThen(c, AIM.bolt, function () {
          zones.push({ c: c, f: f, x: a.x + a.face.x * f.dist, y: a.y + a.face.y * f.dist, t: f.dur, max: f.dur, tick: 0 });
          if (f.sanct) Sound.play("heal");
        });
        break;
      case "leap":      // ドラゴンダイブ
        leap(c, f);
        break;
      case "pillar":    // セイクレッド
        pillar(c, f);
        break;
      case "orbs":      // スプラッシュブレイド（2026-11-24 保護者：ダークエルフの大技を水の色で）：まわりに水の玉が集まって回り、1つずつ水の斬撃にして近い敵へ撃つ
        orbRing = { c: c, f: f, n: f.count || 6, slots: [], ang: Math.random() * Math.PI * 2, t: 0, hitT: [] };
        for (var on = 0; on < orbRing.n; on++) orbRing.slots.push(on);
        Sound.play("skill");
        for (var on2 = 0; on2 < orbRing.n; on2++) later(ORB.gather + ORB.orbit + on2 * ORB.gap, orbShot);
        break;
      case "xslash":    // クロスブレイク（2026-11-24）：前に金色の X の斬りあと
        faceNearest((f.reach || 26) + 14);
        var xr = f.reach || 26;
        effects.push({ kind: "xslash", x: a.x + a.face.x * xr * 0.75, y: a.y - 4 + a.face.y * xr * 0.75, r: 14, t: 0.55, max: 0.55, color: f.color });
        break;
      case "roots":     // テンペスト（2026-11-24）：大木の魔物の根の大波（十字）を、自分の魔法で
        summonRoots(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 4 }, a);
        break;
      case "holyspear": // 聖槍陣（2026-11-24）：足もとに光の槍が立つ
        effects.push({ kind: "holyspear", x: a.x + a.face.x * 8, y: a.y + 2, t: f.time, max: f.time, color: f.color });
        break;
      case "lightring": // ディバインエンド：自分のまわりに広がる光の輪（2026-11-09）
        effects.push({ kind: "lightring", x: a.x, y: a.y, r: f.radius, t: f.time, max: f.time, color: f.color });
        Sound.play("skill");
        break;
      case "chrono":    // クロノフォール
        chrono(c, f);
        break;
      case "summon":    // 魔物使い：ダンジョンの主を呼ぶ（2026-10-26）
        summon(c, f);
        break;
      case "pierceDash":   // グランドチャージ：敵を通りぬけて突進し、通った敵みんなに1回ずつ当てる（かべでは止まる）
        if (f.beam) faceNearest(f.dist);   // ディバインエンド：ねらった敵の方へ
        if (f.time) { slowDash(c, f); break; }   // ディバインエンド：見えるように、時間をかけて進む（2026-11-22 保護者「一瞬すぎて」）
        var px0 = a.x, py0 = a.y, hitList = [], stepN = Math.ceil(f.dist / 3);
        for (var st = 0; st < stepN; st++) {
          var bx = a.x, by = a.y;
          hooks.room.move(a, a.face.x * 3, a.face.y * 3);
          if (Math.abs(a.x - bx) + Math.abs(a.y - by) < 0.5) break;   // かべ
          Enemies.hostile().forEach(function (e) {
            if (hitList.indexOf(e) >= 0) return;
            var ddx = e.x - a.x, ddy = e.y - a.y;
            if (ddx * ddx + ddy * ddy <= (e.r + a.r + 4) * (e.r + a.r + 4)) { hitList.push(e); hitEnemy(e, c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 6 }, px0, py0); }
          });
        }
        a.inv = Math.max(a.inv, f.beam ? 0.8 : 0.5);
        effects.push({ kind: "trail", x0: px0, y0: py0, x1: a.x, y1: a.y, t: 0.45, max: 0.45 });
        if (f.beam) {   // ディバインエンド（2026-11-08）：通ったあとに太い光の帯が残る（グランドクロスの大きい版）
          var bl = Math.sqrt((a.x - px0) * (a.x - px0) + (a.y - py0) * (a.y - py0));
          effects.push({ kind: "beam", x: px0, y: py0 - 4, ang: Math.atan2(a.face.y, a.face.x), len: bl + 10, w: 20, t: 0.7, max: 0.7, color: f.color });
          Sound.play("hit");
        }
        effects.push({ kind: "lance", reach: 22, t: 0.25, max: 0.25 });
        break;
      case "counter":   // 斬り返し（2026-11-16）：構えているあいだに攻撃を受けると、ダメージなしで斬り返す（core.js の hurtActive）
        c.counter = { t: f.time, hit: f.hit, miss: f.miss };
        a.busy = Math.max(a.busy, f.time);
        Battle.pop(a.x, a.y - 34, "かまえ！", "#ffd75a", 8);   // 2026-11-24：構えていることがわかるように
        effects.push({ kind: "guardpose", t: f.time, max: f.time, color: "#ffd75a" });
        later(f.time, function () {
          if (!c.counter || Party.current() !== c || c.down) { c.counter = null; return; }
          c.counter = null;
          if (f.miss) apply(c, f.miss);   // 受けなかったときは、前を斬る
        });
        break;
      case "blasts":    // プロミネンス（2026-11-16）：前へ、炎の柱が次々にふき上がる
        faceNearest(f.count * f.gap + 20);
        var bux = a.face.x, buy = a.face.y, bsx = a.x, bsy = a.y;
        for (var bi = 0; bi < f.count; bi++) later(bi * f.interval, (function (bi) { return function () {
          var px = bsx + bux * f.gap * (bi + 1), py = bsy + buy * f.gap * (bi + 1);
          if (hooks.room.blocksShot(Math.floor(px / World.TILE), Math.floor(py / World.TILE))) return;
          effects.push({ kind: "pillar", fire: true, x: px, y: py, r: f.radius, t: 0.6, max: 0.6, color: f.color });
          Sound.play("hit");
          hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 4, color: f.color }, px, py, f.radius);
        }; })(bi));
        a.busy = Math.max(a.busy, f.count * f.interval);
        break;
      case "judge":     // 審判の光（2026-11-16）：近くの敵みんなの上に光が落ちる
        Enemies.hostile().filter(function (e) {
          var dx = e.x - a.x, dy = e.y - a.y; return dx * dx + dy * dy <= f.range * f.range;
        }).forEach(function (e, n) {
          later(0.1 + n * 0.06, function () {
            if (e.dead) return;
            effects.push({ kind: "pillar", x: e.x, y: e.y, r: f.radius, t: 0.7, max: 0.7, color: f.color });
            Sound.play("hit");
            hitEnemy(e, c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 0, color: f.color }, e.x, e.y - 20);
          });
        });
        break;
      case "rewind":    // リワインド（2026-11-16）：自分のHPを、少し前の多さにもどす（party.js が HP の動きを覚えている）
        var past = Party.hpAgo(c, f.back);
        if (past > c.hp) { var gain = Math.round(past - c.hp); c.hp = Math.min(c.stats.hp, past); Battle.pop(a.x, a.y - 20, "+" + gain, "#6fd08c", 10); }
        else Battle.pop(a.x, a.y - 30, "もどらなかった（前より多い）", "#a3a8bd", 7);
        effects.push({ kind: "clock", x: a.x, y: a.y, t: 0.9, max: 0.9 });
        break;
      case "timestop":  // タイムストップ（2026-11-16）：部屋の敵みんなを止める（ボスは短い）
        effects.push({ kind: "clock", x: a.x, y: a.y, t: 1.2, max: 1.2 });
        effects.push({ kind: "timefreeze", t: f.dur, max: f.dur });
        Enemies.hostile().forEach(function (e) { Enemies.timeStatus(e, "stop", e.def.boss ? f.boss : f.dur); });
        break;
      case "mpheal":
        targets(c, f.party).forEach(function (m) {
          var amt = Math.round(m.stats.mp * f.pct);
          m.mp = Math.min(m.stats.mp, m.mp + amt);
          if (m === c || m === Party.current()) Battle.pop(a.x + 10, a.y - 28, "MP+" + amt, "#a3c8ff", 9);
        });
        effects.push({ kind: "glow", t: 0.5, max: 0.5, color: "#5aa9ff" });
        break;
      case "heal":
        targets(c, f.party).forEach(function (m) {
          var amt = Math.round(m.stats.hp * f.pct * (c.stats.healMul || 1)); // healMul：パッシブ「いやしの力」
          m.hp = Math.min(m.stats.hp, m.hp + amt);
          if (m === c || m === Party.current()) Battle.pop(a.x, a.y - 20, "+" + amt, "#6fd08c", 10);
        });
        effects.push({ kind: "glow", t: 0.5, max: 0.5, color: "#6fd08c" });
        break;
      case "cure":
        targets(c, f.party).forEach(function (m) { Party.cure(m); });
        effects.push({ kind: "glow", t: 0.4, max: 0.4, color: "#ffffff" });
        break;
      case "regen":
        targets(c, f.party).forEach(function (m) { m.regens.push({ perSec: m.stats.hp * f.pct * (c.stats.healMul || 1) / f.dur, t: f.dur }); });
        effects.push({ kind: "glow", t: 0.5, max: 0.5, color: "#9be36a" });
        break;
      case "buff":
        targets(c, f.party).forEach(function (m) { addBuff(m, f, f.src || curSkill); });
        effects.push({ kind: "glow", t: 0.4, max: 0.4, color: f.pct < 0 ? "#ff9a4d" : "#f2c14e" });
        break;
      case "beam":      // グランドクロス（2026-10-21）：十字の光のあと、前へ太い光のビーム。とどくところの敵みんなに1回ずつ当たる
        faceNearest(f.length);
        a.busy = Math.max(a.busy, 0.75);
        var bang = Math.atan2(a.face.y, a.face.x), bx0 = a.x, by0 = a.y - 4;
        if (!f.noCross) effects.push({ kind: "crossflash", t: 0.35, max: 0.35, color: f.color });   // キングスブレードは十字なし（2026-11-22 保護者）
        later(f.noCross ? 0.05 : 0.3, function () {
          if (Party.current() !== c || c.down) return;
          var ux = Math.cos(bang), uy = Math.sin(bang), len = f.length;
          for (var d0 = 8; !f.noWall && d0 < f.length; d0 += 4) {   // かべで止まる（キングスブレードは太いのでかべも木もこえる。2026-11-22）
            if (hooks.room.blocksShot(Math.floor((bx0 + ux * d0) / World.TILE), Math.floor((by0 + 4 + uy * d0) / World.TILE))) { len = d0; break; }
          }
          var show = f.show || 0.55, growT = show * (f.grow || 0.12);   // キングスブレードはゆっくり見せる（2026-11-22 保護者「一瞬すぎて」）
          effects.push({ kind: "beam", x: bx0, y: by0, ang: bang, len: len, w: f.width, grow: f.grow, t: show, max: show, color: f.color });
          Sound.play("hit");
          Enemies.hostile().forEach(function (e) {
            var ex = e.x - bx0, ey = (e.y - 3) - by0, along = ex * ux + ey * uy, side = Math.abs(-ex * uy + ey * ux);
            if (!(along > -e.r && along < len + e.r && side <= f.width / 2 + e.r)) return;
            var hitNow = function () { if (!e.dead) hitEnemy(e, c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 6, color: f.color }, bx0, by0); };
            if (f.grow) later(growT * Math.max(0, along) / len, hitNow); else hitNow();   // 光の先がとどいたときに当たる
          });
        });
        break;
      case "enchant":   // 魔法剣士：剣に属性をのせる（新しくかけると前のものは消える）
        c.enchant = { elem: f.elem, t: f.dur * (1 + (c.stats.enchantMul || 0)) };   // 魔剣の極意：時間が2倍
        effects.push({ kind: "glow", t: 0.5, max: 0.5, color: ELEM_COLOR[f.elem] || "#ffffff" });
        break;
      case "hide":      // 隠れみの術：敵にねらわれない（キャラは半分すける）
        a.hidden = f.dur;
        effects.push({ kind: "glow", t: 0.4, max: 0.4, color: "#a3a8bd" });
        break;
      case "guts":      // 不屈の光：HPが0になるダメージを受けても、HP1で持ちこたえる
        c.guts = f.dur;
        effects.push({ kind: "glow", t: 0.6, max: 0.6, color: "#fff2a0" });
        break;
      case "charm":     // チャーム：近くの敵1体を味方にする（ボスには効かない）
        var ce = null, cd = 0;
        Enemies.hostile().forEach(function (e) {
          if (e.def.boss || e.def.fixed) return;
          var dx = e.x - a.x, dy = e.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d <= f.range + e.r && (!ce || d < cd)) { ce = e; cd = d; }
        });
        if (ce) Enemies.charm(ce, f.dur); else Battle.pop(a.x, a.y - 40, "近くに敵がいない", "#a3a8bd", 8);
        effects.push({ kind: "glow", t: 0.4, max: 0.4, color: "#ff8ac8" });
        break;
      case "revive":
        var downs = Party.members().filter(function (m) { return m.down; });
        (f.all ? downs : downs.slice(0, 1)).forEach(function (who, n) {   // all：リザレクション（みんな）
          who.down = false; who.hp = Math.round(who.stats.hp * f.pct);
          Battle.pop(a.x, a.y - 40 - n * 10, who.name + " が復活！", "#6fd08c", 8);
        });
        effects.push({ kind: "glow", t: 0.6, max: 0.6, color: "#ffffff" });
        break;
    }
  }

  // 矢の雨：前にいるいちばん近い敵のところへ降らせる（いなければ前の決まった場所）
  function rain(c, f) {
    var a = A();
    var tgt = nearestInFront(f.dist + 50, 0.8);
    var cx = tgt ? tgt.e.x : a.x + a.face.x * f.dist, cy = tgt ? tgt.e.y : a.y + a.face.y * f.dist;
    if (f.look === "meteor") { meteors(c, f, cx, cy); return; }
    if (f.look === "astral") { astralRain(c, f, cx, cy); return; }
    effects.push({ kind: "ring", x: cx, y: cy, r: f.radius, t: 0.15 + f.count * 0.12 + 0.3, max: 0.15 + f.count * 0.12 + 0.3, color: "#e8d8b0" });
    for (var m = 0; m < f.count; m++) {
      later(0.05 + m * 0.12, function () {
        var px = cx + (Math.random() - 0.5) * f.radius * 1.4, py = cy + (Math.random() - 0.5) * f.radius * 1.4;
        // 空から矢が落ちてきて、刺さったときに当たる（2026-10-19）
        effects.push({ kind: "arrowfall", x: px, y: py, t: 0.45, max: 0.45 });
        later(0.12, function () { hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 0 }, px, py, 12); });
      });
    }
  }

  // アストラルレイン（2026-11-08）：空から光の矢（光のビーム）がななめに降りそそぐ。矢の雨より速く、数が多い
  function astralRain(c, f, cx, cy) {
    var gap = 0.06;
    effects.push({ kind: "ring", x: cx, y: cy, r: f.radius, t: 0.2 + f.count * gap + 0.4, max: 0.2 + f.count * gap + 0.4, color: "#fff2a0" });
    for (var m = 0; m < f.count; m++) {
      later(0.05 + m * gap, function () {
        var px = cx + (Math.random() - 0.5) * f.radius * 1.4, py = cy + (Math.random() - 0.5) * f.radius * 1.4;
        effects.push({ kind: "lightfall", x: px, y: py, t: 0.4, max: 0.4 });
        later(0.1, function () { hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 0 }, px, py, f.hitRadius || 12); });
      });
    }
  }
  // 無双乱舞・魔炎連舞：近くの敵の方へ、届くところまで走ってから打つ（敵はすりぬけない）
  function chaseNearest(maxGo, reach) {
    var a = A(), t = autoTarget(120);
    if (!t) return;
    var dx = t.x - a.x, dy = t.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    a.face = { x: dx / d, y: dy / d };
    var go = Math.min(maxGo, Math.max(0, d - t.r - a.r - reach * 0.5));
    if (go <= 0) return;
    var sx0 = a.x, sy0 = a.y;
    Enemies.moveBlocked(hooks.room, a, a.face.x * go, a.face.y * go);
    effects.push({ kind: "trail", x0: sx0, y0: sy0, x1: a.x, y1: a.y, t: 0.2, max: 0.2 });
  }
  // ドラゴンダイブ（2026-11-08。2026-11-09 保護者の希望で、空にいる時間を長く・着地に火柱）：
  // 高くとび（空中は当たらない）、いちばん高いところで敵の上へ動き、落ちてとびこむ。とびこんだ敵に1回、着地のまわりに1回
  var LEAP = { up: 0.5, down: 0.4, height: 80 };
  function leap(c, f) {
    var up = f.up || LEAP.up, down = f.down || LEAP.down;   // ドラゴンダイブは速く（2026-11-22 保護者）
    var hang = f.hang || 0;   // 画面の上に消えてから待つ時間（2026-11-22 保護者「1秒くらい待ってから降りて」）
    var a = A(), x0 = a.x, y0 = a.y, air = up + hang + down;
    var tgt = f.stay ? null : autoTarget(f.range);   // stay：その場でとぶ（スカイリープ・メテオストライク。2026-11-16）
    a.airT = air; a.airMax = air; a.airUp = up / air; a.airHang = hang / air; a.airH = f.height || LEAP.height;   // ドラゴンダイブは画面の上まで（2026-11-22 保護者）
    a.inv = Math.max(a.inv, air + 0.1); a.busy = Math.max(a.busy, air + 0.25);
    effects.push({ kind: "jump", x: x0, y: y0, t: up, max: up, color: f.color });
    var tx, ty;
    if (hang) later(up, function () {   // 空で待つあいだ、落ちるところに印
      if (Party.current() !== c || c.down) return;
      if (f.stay) { tx = a.x; ty = a.y; }   // メテオストライク：その場に落ちる（2026-11-24）
      else if (tgt && !tgt.dead) { tx = tgt.x; ty = tgt.y; } else { tx = a.x + a.face.x * 60; ty = a.y + a.face.y * 60; tgt = null; }
      var ringEf = { kind: "ring", x: tx, y: ty, r: f.radius, t: hang + down + 0.1, max: hang + down + 0.1, color: f.stay ? (f.ground || "#ff8a3d") : "#ff8a3d" };
      effects.push(ringEf);
      if (f.track && tgt) for (var tk = 1; tk <= 10; tk++) later(hang * tk / 10, function () {   // ドラゴンランス：空で待つあいだ、印がねらった敵を追う（2026-11-24）
        if (tgt && !tgt.dead) { tx = tgt.x; ty = tgt.y; ringEf.x = tx; ringEf.y = ty; }
      });
    });
    later(up + hang, function () {   // いちばん高いところで、ねらった敵の上へ
      if (Party.current() !== c || c.down) return;
      if (f.stay) { if (!hang) effects.push({ kind: "ring", x: a.x, y: a.y, r: f.radius, t: down + 0.1, max: down + 0.1, color: f.ground || "#ff8a3d" }); return; }
      if (hang && f.track) { if (tgt && !tgt.dead) { tx = tgt.x; ty = tgt.y; } else tgt = null; }
      else if (hang) { if (tgt && (tgt.dead || Math.abs(tgt.x - tx) + Math.abs(tgt.y - ty) > f.radius)) tgt = null; }   // 印のところに落ちる（敵がにげたら、とびこみは当たらない）
      else if (tgt && !tgt.dead) { tx = tgt.x; ty = tgt.y; } else { tx = a.x + a.face.x * 60; ty = a.y + a.face.y * 60; tgt = null; }
      var dx = tx - a.x, dy = ty - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      a.face = { x: dx / d, y: dy / d };
      var go = Math.max(0, d - (tgt ? tgt.r + a.r - 2 : 0)), n = Math.ceil(go / 3);
      for (var i = 0; i < n; i++) {   // 空中なので敵の上をこえる（かべでは止まる）
        var bx = a.x, by = a.y;
        hooks.room.move(a, a.face.x * Math.min(3, go - i * 3), a.face.y * Math.min(3, go - i * 3));
        if (Math.abs(a.x - bx) + Math.abs(a.y - by) < 0.3) break;
      }
      if (!hang) effects.push({ kind: "ring", x: a.x, y: a.y, r: f.radius, t: down + 0.1, max: down + 0.1, color: "#ff8a3d" });   // 落ちるところの印
    });
    later(air, function () {   // 着地
      if (Party.current() !== c || c.down) return;
      effects.push({ kind: "dive", x: a.x, y: a.y, t: 0.3, max: 0.3, color: f.color });
      if (tgt && !tgt.dead) hitEnemy(tgt, c, { stat: f.stat, mult: f.dive, elem: f.elem, push: 0, color: f.color }, a.x, a.y);
      if (f.noArea) {   // ドラゴンランス（2026-11-24）：1体だけ。槍の光と火花
        effects.push({ kind: "lance", reach: 18, t: 0.25, max: 0.25, color: f.color });
        Sound.play("hit");
        return;
      }
      later(0.08, function () {
        if (Party.current() !== c || c.down) return;
        if (!f.ground) effects.push({ kind: "pillar", fire: true, x: a.x, y: a.y, r: f.radius, t: 1.0, max: 1.0, color: "#ff8a3d" });   // 火柱（ドラゴンダイブだけ）
        effects.push({ kind: "shock", x: a.x, y: a.y, r: f.radius, t: 0.55, max: 0.55, color: f.ground || "#ffb84a" });
        effects.push({ kind: "crack", x: a.x, y: a.y, lines: f.crack ? crackLines(Math.random() * 6, f.crack, 0, 9) : crackLines(Math.random() * 6, f.radius, Math.PI), t: f.crack ? 1.1 : 0.8, max: f.crack ? 1.1 : 0.8 });
        Sound.play("hit");
        hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 8, color: f.ground || "#ff8a3d" }, a.x, a.y, f.radius);
      });
    });
  }
  // ディバインエンド（2026-11-22）：f.time 秒かけて進み、通った敵に当たる。通ったあとに光の帯
  function slowDash(c, f) {
    var a = A(), px0 = a.x, py0 = a.y, fx = a.face.x, fy = a.face.y, hitList = [], stepN = Math.ceil(f.dist / 3), dt = f.time / stepN, stopped = false;
    a.inv = Math.max(a.inv, f.time + 0.4); a.busy = Math.max(a.busy, f.time + 0.2);
    var band = { kind: "beam", x: px0, y: py0 - 4, ang: Math.atan2(fy, fx), len: 0, w: 24, grow: 0.001, t: 0.9, max: 0.9, color: f.color };   // 光の帯はキャラについてのびる（2026-11-22 保護者「移動とエフェクトの速さがあってない」）
    effects.push(band);
    Sound.play("skill");
    for (var st = 0; st < stepN; st++) later(st * dt, function () {
      if (stopped || Party.current() !== c || c.down) return;
      var bx = a.x, by = a.y;
      a.face = { x: fx, y: fy };
      hooks.room.move(a, fx * 3, fy * 3);
      if (Math.abs(a.x - bx) + Math.abs(a.y - by) < 0.5) { stopped = true; return; }   // かべ
      band.len = Math.sqrt((a.x - px0) * (a.x - px0) + (a.y - py0) * (a.y - py0)) + 10; band.t = band.max;   // 進むあいだは太いまま。止まると細くなって消える
      effects.push({ kind: "lance", reach: 22, t: 0.12, max: 0.12 });
      Enemies.hostile().forEach(function (e) {
        if (hitList.indexOf(e) >= 0) return;
        var ddx = e.x - a.x, ddy = e.y - a.y;
        if (ddx * ddx + ddy * ddy <= (e.r + a.r + 4) * (e.r + a.r + 4)) { hitList.push(e); hitEnemy(e, c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 6 }, px0, py0); }
      });
    });
    later(f.time, function () { if (Party.current() === c && !c.down) Sound.play("hit"); });
  }
  // 空にいるあいだの高さ（core.js がキャラを上にずらして描く）
  function airLift(a) {
    if (!(a.airT > 0)) return 0;
    var q = 1 - a.airT / a.airMax, u = a.airUp || 0.5, h = a.airHang || 0;
    if (q < u) return a.airH * Math.sin(q / u * Math.PI / 2);
    if (q < u + h) return a.airH;   // 空で待つ
    var k = (q - u - h) / (1 - u - h);
    return a.airH * (1 - k * k);
  }
  // アビスゲート（2026-11-08。2026-11-09 保護者の希望で、吸いこみを足し、開いている時間を長く）：
  // 自分のまわりに暗黒の扉が開き、まわりの敵を吸いよせながら、何回かに分けて当たる（ボスとモンスターの巣は吸いよせない）
  function abyss(c, f) {
    var a = A(), ax = a.x, ay = a.y, dur = f.dur || 2.0, ticks = f.ticks || 5;
    effects.push({ kind: "abyss", x: ax, y: ay, r: f.radius, t: dur + 0.4, max: dur + 0.4, seed: Math.random() * 100 });
    Sound.play("hit");
    for (var k = 0; k < ticks; k++) later(0.2 + k * dur / ticks, function () {
      hitAround(c, { stat: f.stat, mult: f.mult / ticks, elem: f.elem, push: 0, color: f.color }, ax, ay, f.radius);
    });
    var step = 0.05;
    for (var j = 0; j * step < dur; j++) later(j * step, function () {
      Enemies.hostile().forEach(function (e) {
        if (e.def && (e.def.boss || e.def.fixed)) return;
        var dx = ax - e.x, dy = ay - e.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > f.radius + e.r || d < 10) return;
        var go = Math.min(d - 10, (f.pull || 40) * step);
        hooks.room.move(e, dx / d * go, dy / d * go);
      });
    });
  }
  // セイクレッド（2026-11-08）：ねらった敵のまわりに大きい光の柱
  function pillar(c, f) {
    var a = A(), t = autoTarget(f.range);
    if (t) faceNearest(f.range);
    var px = t ? t.x : a.x + a.face.x * 60, py = t ? t.y : a.y + a.face.y * 60;
    effects.push({ kind: "pillar", x: px, y: py, r: f.radius, t: f.dur || 0.95, max: f.dur || 0.95, color: f.color });
    later(0.15, function () { Sound.play("hit"); hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 0, color: f.color }, px, py, f.radius); });
  }
  // クロノフォール（2026-11-08）：時空をこえて、隕石が画面じゅうに降る。部屋の敵みんなに1つずつ当たり、ほかにも景色の隕石が降る
  function chrono(c, f) {
    var a = A();
    effects.push({ kind: "clock", x: a.x, y: a.y, t: 1.6, max: 1.6 });
    Enemies.hostile().slice().forEach(function (e, i) {
      later(0.15 + i * 0.1, function () {
        if (e.dead) return;
        effects.push({ kind: "meteor", x: e.x, y: e.y, t: 0.75, max: 0.75 });
        later(0.3, function () {
          effects.push({ kind: "boom", x: e.x, y: e.y, r: 20, t: 0.45, max: 0.45 });
          Sound.play("hit");
          if (!e.dead) hitEnemy(e, c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 6 }, e.x, e.y - 20);
        });
      });
    });
    for (var k = 0; k < (f.extra || 0); k++) {
      later(0.1 + k * 0.13, function () {
        var mx = a.x + (Math.random() - 0.5) * 400, my = a.y + (Math.random() - 0.5) * 220;
        effects.push({ kind: "meteor", x: mx, y: my, t: 0.75, max: 0.75 });
        later(0.3, function () { effects.push({ kind: "boom", x: mx, y: my, r: 16, t: 0.4, max: 0.4 }); });
      });
    }
  }

  // メテオ：空から隕石が1つずつ落ちて、落ちたところのまわりに当たる（2026-10-20）
  function meteors(c, f, cx, cy) {
    effects.push({ kind: "ring", x: cx, y: cy, r: f.radius + 10, t: 0.3 + f.count * 0.3 + 0.4, max: 0.3 + f.count * 0.3 + 0.4, color: "#ff8a3d" });
    for (var m = 0; m < f.count; m++) {
      later(0.1 + m * 0.3, function () {
        var an = Math.random() * Math.PI * 2, dd = Math.random() * f.radius * 0.8;
        var px = cx + Math.cos(an) * dd, py = cy + Math.sin(an) * dd * 0.7;
        effects.push({ kind: "meteor", x: px, y: py, t: 0.75, max: 0.75 });
        later(0.3, function () {
          effects.push({ kind: "boom", x: px, y: py, r: f.hitRadius, t: 0.45, max: 0.45 });
          Sound.play("hit");
          hitAround(c, { stat: f.stat, mult: f.mult, elem: f.elem, push: 10 }, px, py, f.hitRadius);
        });
      });
    }
  }

  // 向いている方（左右 arc ラジアン以内）で、range より近いいちばん近い敵
  function nearestInFront(range, arc) {
    var a = A(), ang = Math.atan2(a.face.y, a.face.x), best = null;
    Enemies.hostile().forEach(function (e) {
      var dx = e.x - a.x, dy = e.y - a.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > range) return;
      var da = Math.abs(Math.atan2(dy, dx) - ang);
      if (da > Math.PI) da = Math.PI * 2 - da;
      if (da > arc) return;
      if (!best || dist < best.dist) best = { e: e, dist: dist };
    });
    return best;
  }

  // party：3人全員（倒れているキャラはのぞく。待機中もふくむ）、そうでなければ自分だけ
  function targets(c, party) {
    if (!party) return [c];
    return Party.members().filter(function (m) { return !m.down; });
  }

  function later(t, fn) { queue.push({ t: t, fn: fn }); }

  // ---------- 魔物使い：ダンジョンの主を呼ぶ（2026-10-26 保護者と決定） ----------
  // 魔法陣から主があらわれ（呼ぶあいだは止まる）、大技を1回、敵に使って消える。強さは呼んだ仲間の魔攻で決まる
  //   大木の魔物：根の大波（敵がいちばん多く入るところを中心に十字。2026-11-12 から自動。部屋のはしからはしまでの横と縦の帯）
  //   沼の魔女：瘴気の柱（近くの敵5体の足もと。毒になることがある）
  //   ダークエルフ：ダークアロー（まわりに闇の玉を6つ回して（さわった敵にも当たる）、少し回ってから近くの敵を1体ずつねらって撃つ。敵をつらぬく）
  //   （地方2の主。2026-11-22 保護者と決定。ため・MP・待ち時間は地方1の3体と同じ決まり）
  //   ドワーフキング：大地たたき（敵がいちばん多い方へ、扇に3本。光の柱が根もとから順に立つ。木や岩は通りぬける）
  //   大怪鳥：竜巻（近くの敵のそばに2つ。敵を追いかけて、巻きこむ。1体に当たるのは2つ合わせて1秒に1回）
  //   氷牙獣：つらら（近くの敵の足もとに、つららが次々に落ちる。1体に当たるのは1回だけ。おそくなることがある）
  var summons = [];   // 呼んだ主の絵：{ kind, x, y, t, max, face }
  var SUMMON = { appear: 0.3, stay: 1.4, stand: 0.6 };   // 2026-10-26：当たるまでを早く（あらわれる 0.5→0.3秒）
  function summon(c, f) {
    var a = A(), k = castK(c);
    a.busy = Math.max(a.busy, SUMMON.stand * k);
    var fx = a.face.x, fy = a.face.y;
    var sx = a.x - fx * 20 + (Math.abs(fy) > 0.5 ? 18 : 0), sy = a.y - fy * 14;   // 仲間の少し後ろ（たてを向いているときは横）
    var s = { kind: f.boss, x: sx, y: sy, t: 0, max: SUMMON.stay + (f.boss === "garuda_gj" ? GTHUNDER.n * GTHUNDER.every : f.boss === "levia_gj" ? LVORTEX.life : f.boss === "phoenix_gj" ? PPASS.n * PPASS.every + PPASS.life : f.boss === "jormun_gj" ? (JQUAKE.n - 1) * JQUAKE.every + JQUAKE.warn + JQUAKE.erupt : f.boss === "gaia_gj" ? GWRATH.warn + GWRATH.erupt : 0) + (f.boss === "elf_boss" ? ELF_ORB.gather + ELF_ORB.orbit + ELF_ORB.n * ELF_ORB.gap : 0), face: { x: fx >= 0 ? 1 : -1, y: 0 } };
    if (f.boss === "elf_boss") {
      s.orbN = ELF_ORB.n; s.slots = []; for (var o = 0; o < ELF_ORB.n; o++) s.slots.push(o); s.ang = Math.random() * Math.PI * 2;
      s.c = c; s.touch = { stat: f.stat, mult: f.touch, elem: f.elem, push: 3 }; s.hitT = [];
    }
    summons.push(s);
    Sound.play("skill");
    var spec = { stat: f.stat, mult: f.mult, elem: f.elem, status: f.status, push: 4 };
    later(SUMMON.appear, function () {
      if (f.boss === "tree_boss") summonRoots(c, spec, a);
      else if (f.boss === "witch_boss") summonPillars(c, spec, a);
      else if (f.boss === "dwarf_boss") summonQuake(c, spec, a);
      else if (f.boss === "roc_boss") summonTornado(c, spec, a);
      else if (f.boss === "icefang_boss") summonIcicles(c, spec, a);
      else if (f.boss === "cerberus_gj") summonHellBreath(c, spec, a, s);
      else if (f.boss === "garuda_gj") summonThunder(c, spec, a, s);
      else if (f.boss === "levia_gj") summonVortex(c, spec, a, s);
      else if (f.boss === "phoenix_gj") summonPhoenix(c, spec, a, s, f);
      else if (f.boss === "jormun_gj") summonFissure(c, spec, a, s);
      else if (f.boss === "gaia_gj") summonWrath(c, spec, a, s);
      else if (f.boss === "elf_boss") {
        for (var n = 0; n < ELF_ORB.n; n++) later(ELF_ORB.gather + ELF_ORB.orbit + n * ELF_ORB.gap, (function (k) { return function () { summonOrbShot(c, spec, s, k); }; })(n));
      }
    });
  }
  function summonRoots(c, spec, a) {
    // 2026-10-26 保護者の希望：向きが分かりにくいので、自分を中心に十字（横と縦の帯）に出す。まん中で重なっても、1体に当たるのは1回だけ
    // 2026-11-12 保護者の希望：呼ぶ前のためがのびて位置どりが難しくなったので、十字の中心は自動で合わせる（敵がいちばん多く入るところ。同じなら自分に近いところ）
    var room = hooks.room, W = 30, done = [], cp = rootsCenter(a, W);
    [true, false].forEach(function (across) {
      var h = across ? { kind: "rect", x: 0, y: cp.y - W / 2, w: room.pxW, h: W } : { kind: "rect", x: cp.x - W / 2, y: 0, w: W, h: room.pxH };
      h.warn = 0.3; h.erupt = 0.4;   // 予告 0.45→0.3秒（2026-10-26）
      h.ally = function (hz) {
        Sound.play("hit");
        Enemies.hostile().forEach(function (e) {
          if (done.indexOf(e) >= 0) return;
          if (e.x > hz.x - e.r && e.x < hz.x + hz.w + e.r && e.y > hz.y - e.r && e.y < hz.y + hz.h + e.r) { done.push(e); hitEnemy(e, c, spec, a.x, a.y); }
        });
      };
      Bosses.addAlly(h);
    });
  }
  // 根の十字の中心：敵の x と y の組み合わせから、横の帯と縦の帯に入る敵がいちばん多いところ。敵がいなければ自分
  function rootsCenter(a, W) {
    var list = Enemies.hostile(), best = { x: a.x, y: a.y }, bestN = 0, bestD = 0;
    function inBand(e, cx, cy) { return Math.abs(e.y - cy) < W / 2 + e.r || Math.abs(e.x - cx) < W / 2 + e.r; }
    list.forEach(function (ex) {
      list.forEach(function (ey) {
        var cx = ex.x, cy = ey.y, n = 0;
        list.forEach(function (e) { if (inBand(e, cx, cy)) n++; });
        var d = (cx - a.x) * (cx - a.x) + (cy - a.y) * (cy - a.y);
        if (n > bestN || (n === bestN && d < bestD)) { bestN = n; bestD = d; best = { x: cx, y: cy }; }
      });
    });
    return best;
  }
  function nearestFoes(x, y, n) {
    return Enemies.hostile().slice().sort(function (p, q) {
      return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) - (q.x - x) * (q.x - x) - (q.y - y) * (q.y - y);
    }).slice(0, n);
  }
  // ドワーフキングの大地たたき：敵がいちばん多い方へ扇に3本。光の柱が根もとから順に立つ。1体に当たるのは1回だけ
  // 2026-11-22 保護者と決定：森の木や岩で柱が止まって外れやすかったので、木や岩は通りぬけ（部屋のはしで止まる）、向きは敵がいちばん多く入る方へ
  var QUAKE = { lines: 3, spread: 0.38, near: 24, len: 210, step: 22, r: 13, warn: 0.3, gap: 0.06 };
  function quakeAngle(a) {
    var foes = Enemies.hostile(), best = Math.atan2(a.face.y, a.face.x), bestN = 0, bestD = 1e9;
    foes.forEach(function (t) {
      var a0 = Math.atan2(t.y - a.y, t.x - a.x), n = 0;
      foes.forEach(function (e) {
        var dx = e.x - a.x, dy = e.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d > QUAKE.len + e.r) return;
        var diff = Math.atan2(dy, dx) - a0;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= QUAKE.spread + Math.atan2(QUAKE.r + e.r, d)) n++;   // 扇の中（はしの線の柱にふれる分も入れる）
      });
      var td = (t.x - a.x) * (t.x - a.x) + (t.y - a.y) * (t.y - a.y);
      if (n > bestN || (n === bestN && td < bestD)) { bestN = n; bestD = td; best = a0; }
    });
    return best;
  }
  function summonQuake(c, spec, a) {
    var room = hooks.room, done = [], a0 = quakeAngle(a);
    for (var i = 0; i < QUAKE.lines; i++) {
      var an = a0 + (i - (QUAKE.lines - 1) / 2) * QUAKE.spread, ux = Math.cos(an), uy = Math.sin(an);
      for (var d = QUAKE.near, j = 0; d <= QUAKE.len; d += QUAKE.step, j++) {
        var x = a.x + ux * d, y = a.y + 6 + uy * d;
        if (x < 8 || y < 8 || x > room.pxW - 8 || y > room.pxH - 8) break;   // 部屋のはしで止まる（木や岩は通りぬける）
        var h = { kind: "circle", look: "quake", x: x, y: y, r: QUAKE.r, warn: QUAKE.warn + j * QUAKE.gap, erupt: 0.4 };
        h.ally = function (hz) {
          Enemies.hostile().forEach(function (e) {
            if (done.indexOf(e) >= 0) return;
            var dx = e.x - hz.x, dy = e.y - hz.y;
            if (dx * dx + dy * dy < (hz.r + e.r) * (hz.r + e.r)) { done.push(e); Sound.play("hit"); hitEnemy(e, c, spec, a.x, a.y); }
          });
        };
        Bosses.addAlly(h);
      }
    }
  }
  // 大怪鳥の竜巻（2026-11-22：群れに当たりにくかったので、半径 13→20）：近くの敵のそばに2つ。いちばん近い敵へふらふら寄っていき、さわった敵に当たる（1体に当たるのは2つ合わせて TORNADO.tick 秒に1回）
  var TORNADO = { n: 2, r: 20, warn: 0.5, life: 4, speed: 55, tick: 1.0 };
  function summonTornado(c, spec, a) {
    var room = hooks.room, foes = nearestFoes(a.x, a.y, TORNADO.n), last = [];
    for (var k = 0; k < TORNADO.n; k++) {
      var t = foes.length ? foes[k % foes.length] : null, x = a.x + a.face.x * 40, y = a.y + a.face.y * 40;
      if (t) { var an = Math.random() * Math.PI * 2; x = t.x + Math.cos(an) * 24; y = t.y + Math.sin(an) * 16; }
      if (room.hitsWall(x - 6, y - 6, 12, 12)) { x = t ? t.x : a.x; y = t ? t.y : a.y; }
      var h = { kind: "tornado", x: x, y: y, r: TORNADO.r, warn: TORNADO.warn, life: TORNADO.life, tick: 0, push: 0 };
      h.ally = true;
      h.allyMove = function (hz, dt) {
        var g = nearestFoes(hz.x, hz.y, 1)[0];
        if (g) {
          var an2 = Math.atan2(g.y - hz.y, g.x - hz.x) + Math.sin(hz.t * 1.3 + hz.seed) * 0.6;
          var nx = hz.x + Math.cos(an2) * TORNADO.speed * dt, ny = hz.y + Math.sin(an2) * TORNADO.speed * dt;
          if (!room.hitsWall(nx - 6, ny - 6, 12, 12)) { hz.x = nx; hz.y = ny; }
        }
        Enemies.hostile().forEach(function (e) {
          var dx = e.x - hz.x, dy = e.y - hz.y;
          if (dx * dx + dy * dy >= (hz.r + e.r) * (hz.r + e.r)) return;
          for (var m = 0; m < last.length; m++) if (last[m].e === e && hz.t - last[m].at < TORNADO.tick) return;   // 2つの竜巻は同時に出るので、t を共通の時計に使う
          last = last.filter(function (l) { return l.e !== e; });
          last.push({ e: e, at: hz.t });
          Sound.play("hit");
          hitEnemy(e, c, spec, hz.x, hz.y);
        });
      };
      Bosses.addAlly(h);
    }
  }
  // ストームアロー（2026-11-24）：大怪鳥の竜巻を1つ。近くの敵を追いかけ、さわった敵に1秒に1回当たる
  function arrowTornado(c, spec, x, y) {
    var room = hooks.room, last = [], tw = spec.tornado;
    if (room.hitsWall(x - 6, y - 6, 12, 12)) return;
    var h = { kind: "tornado", x: x, y: y, r: 16, warn: 0.15, life: tw.life, tick: 0, push: 0 };
    var hs = { stat: spec.stat, mult: tw.mult, elem: spec.elem, push: 2 };
    h.ally = true;
    h.allyMove = function (hz, dt) {
      var g = nearestFoes(hz.x, hz.y, 1)[0];
      if (g) {
        var an2 = Math.atan2(g.y - hz.y, g.x - hz.x) + Math.sin(hz.t * 1.3 + hz.seed) * 0.6;
        var nx = hz.x + Math.cos(an2) * TORNADO.speed * dt, ny = hz.y + Math.sin(an2) * TORNADO.speed * dt;
        if (!room.hitsWall(nx - 6, ny - 6, 12, 12)) { hz.x = nx; hz.y = ny; }
      }
      Enemies.hostile().forEach(function (e) {
        var dx = e.x - hz.x, dy = e.y - hz.y;
        if (dx * dx + dy * dy >= (hz.r + e.r) * (hz.r + e.r)) return;
        for (var m = 0; m < last.length; m++) if (last[m].e === e && hz.t - last[m].at < TORNADO.tick) return;
        last = last.filter(function (l) { return l.e !== e; });
        last.push({ e: e, at: hz.t });
        Sound.play("hit");
        hitEnemy(e, c, hs, hz.x, hz.y);
      });
    };
    Bosses.addAlly(h);
  }
  // 氷牙獣のつらら：近くの敵（4体まで）の足もとと、そのまわりに7本。次々に落ちる。1体に当たるのは1回だけ
  var ICICLE = { n: 7, aim: 4, r: 22, warn: 0.5, gap: 0.12 };
  function summonIcicles(c, spec, a) {
    var room = hooks.room, foes = nearestFoes(a.x, a.y, ICICLE.aim), done = [];
    for (var i = 0; i < ICICLE.n; i++) {
      var t = foes.length ? foes[i % foes.length] : null, bx = t ? t.x : a.x + a.face.x * 50, by = t ? t.y : a.y + a.face.y * 50, x = bx, y = by;
      if (i >= foes.length) {   // ねらう敵の数より多い分は、まわりに散らす
        for (var tries = 0; tries < 8; tries++) {
          var an = Math.random() * Math.PI * 2, rr = 26 + Math.random() * 40;
          x = bx + Math.cos(an) * rr; y = by + Math.sin(an) * rr * 0.8;
          if (!room.hitsWall(x - 6, y - 6, 12, 12)) break;
        }
      }
      var h = { kind: "circle", look: "icicle", x: x, y: y, r: ICICLE.r, warn: ICICLE.warn + i * ICICLE.gap, erupt: 0.45, track: i < foes.length ? t : null };
      h.ally = function (hz) {
        Enemies.hostile().forEach(function (e) {
          if (done.indexOf(e) >= 0) return;
          var dx = e.x - hz.x, dy = e.y - hz.y;
          if (dx * dx + dy * dy < (hz.r + e.r) * (hz.r + e.r)) { done.push(e); Sound.play("hit"); hitEnemy(e, c, spec, hz.x, hz.y); }
        });
      };
      Bosses.addAlly(h);
    }
  }
  // 召喚士の幻獣ケルベロス（2026-11-22）：特大の火球（大きさと速さはゴーレムの岩石投げくらい）を、まんなかの1発がいちばん近い敵をねらい、その上下に1発ずつ。
  // これを3回（合わせて9発。2026-11-22 保護者）。火球は敵をつらぬいて進む。1回の3発で1体に当たるのは1回だけ（3回とも当たると mult の合計になる）
  var HELLB = { volleys: 3, gap: 0.5, speed: 140, size: 10, life: 2.4, every: 0.4 };
  function hellAim(s, a, first) {
    var best = null, bd = 1e9;
    Enemies.hostile().forEach(function (e) {
      var d = (e.x - s.x) * (e.x - s.x) + (e.y - s.y) * (e.y - s.y);
      if (d < bd) { bd = d; best = e; }
    });
    if (best) return Math.atan2(best.y - (s.y - 12), best.x - s.x);
    return first ? quakeAngle(a) : null;
  }
  function summonHellBreath(c, spec, a, s) {
    s.frame = "breath";
    var last = quakeAngle(a);
    for (var v = 0; v < HELLB.volleys; v++) (function (k) {
      later(k * HELLB.every, function () {
        var a0 = hellAim(s, a, k === 0);
        if (a0 === null) a0 = last;
        last = a0;
        s.face = { x: Math.cos(a0) >= 0 ? 1 : -1, y: 0 };
        var done = [];
        for (var i = -1; i <= 1; i++) {
          var an = a0 + i * HELLB.gap;
          shots.push({ c: c, spec: { stat: spec.stat, mult: spec.mult / HELLB.volleys, elem: "fire", pierce: true, bigFire: true, push: 6 }, hitIds: done,
            x: s.x + Math.cos(an) * 10, y: s.y - 12 + Math.sin(an) * 6, vx: Math.cos(an) * HELLB.speed, vy: Math.sin(an) * HELLB.speed, life: HELLB.life, size: HELLB.size, color: "#ff6a1f", arrow: false });
        }
        Sound.play("skill");
      });
    })(v);
  }
  // 召喚士の幻獣リヴァイアサン（2026-12-01）：敵がいちばん集まっているところに大渦。まわりの敵（ボスはのぞく）をまんなかへ引きよせ、1体に tick 秒に1回当たる
  var LVORTEX = { r: 100, warn: 0.3, life: 2.0, tick: 0.5, pull: 55 };
  function summonVortex(c, spec, a, s) {
    var room = hooks.room, foes = Enemies.hostile(), best = null, bestN = -1;
    foes.forEach(function (t) {
      var n = 0;
      foes.forEach(function (e) { var dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy < LVORTEX.r * LVORTEX.r) n++; });
      var td = (t.x - a.x) * (t.x - a.x) + (t.y - a.y) * (t.y - a.y);
      if (td < 280 * 280 && n > bestN) { bestN = n; best = t; }
    });
    var x = best ? best.x : a.x + a.face.x * 60, y = best ? best.y : a.y + a.face.y * 60;
    s.frame = "roar"; s.face = { x: x >= s.x ? 1 : -1, y: 0 };
    var last = [];
    var h = { kind: "vortex", x: x, y: y, r: LVORTEX.r, warn: LVORTEX.warn, life: LVORTEX.life, tick: 0 };
    h.ally = true;
    h.allyMove = function (hz, dt) {
      Enemies.hostile().forEach(function (e) {
        var dx = hz.x - e.x, dy = hz.y - e.y, dd = Math.sqrt(dx * dx + dy * dy) || 0.001;
        if (dd > hz.r + e.r) return;
        if (!e.def.boss && dd > 6) room.move(e, dx / dd * LVORTEX.pull * dt, dy / dd * LVORTEX.pull * dt);
        for (var m = 0; m < last.length; m++) if (last[m].e === e && hz.t - last[m].at < LVORTEX.tick) return;
        last = last.filter(function (l) { return l.e !== e; });
        last.push({ e: e, at: hz.t });
        Sound.play("hit");
        hitEnemy(e, c, spec, hz.x, hz.y);
      });
    };
    Bosses.addAlly(h);
  }
  // 召喚士のヨルムンガンド（2026-12-01 保護者の希望でボスの大技「地割れ」と同じ形に）：いちばん多く巻きこめる敵を中心に、縦・横・斜め2本の4本の地割れ。1回の地割れで1体に1回だけ当たる
  var JQUAKE = { reach: 300, w: 30, warn: 0.5, erupt: 0.5, n: 2, every: 0.7 };   // 2回（2026-12-01 保護者の希望）。2回目は線を 22.5 度回し、そのときいちばん多く巻きこめる敵を中心にする
  function summonFissure(c, spec, a, s) {
    var room = hooks.room, QL = Math.sqrt(room.pxW * room.pxW + room.pxH * room.pxH);
    s.frame = "open";
    for (var w = 0; w < JQUAKE.n; w++) (function (w2) {
      later(w2 * JQUAKE.every, function () {
        var foes = Enemies.hostile(), best = null, bestN = -1, rot = w2 % 2 ? Math.PI / 8 : 0;
        function onLines(e, cx, cy) {
          var dx = e.x - cx, dy = e.y - cy;
          for (var k = 0; k < 4; k++) { var an = rot + k * Math.PI / 4; if (Math.abs(-dx * Math.sin(an) + dy * Math.cos(an)) < JQUAKE.w / 2 + e.r) return true; }
          return false;
        }
        foes.forEach(function (t) {
          var dx = t.x - a.x, dy = t.y - a.y, dl = Math.sqrt(dx * dx + dy * dy);
          if (dl > JQUAKE.reach) return;
          var n = foes.filter(function (e) { return onLines(e, t.x, t.y); }).length;
          if (n > bestN || (n === bestN && dl < best.dl)) { bestN = n; best = { x: t.x, y: t.y, dl: dl }; }
        });
        var cx = best ? best.x : a.x + a.face.x * 60, cy = best ? best.y : a.y + a.face.y * 60, done = [];   // 1回の地割れで1体に1回
        for (var k = 0; k < 4; k++) {
          Bosses.addAlly({ kind: "fissure", x: cx, y: cy, ang: rot + k * Math.PI / 4, len: QL, w: JQUAKE.w, rw: room.pxW, rh: room.pxH, warn: JQUAKE.warn, erupt: JQUAKE.erupt,
            ally: function (h) {
              Enemies.hostile().forEach(function (e) {
                if (done.indexOf(e) >= 0) return;
                var dx = e.x - h.x, dy = e.y - h.y;
                if (Math.abs(-dx * Math.sin(h.ang) + dy * Math.cos(h.ang)) < h.w / 2 + e.r) { done.push(e); Sound.play("hit"); hitEnemy(e, c, spec, e.x, e.y); }
              });
            } });
        }
      });
    })(w);
  }
  // 召喚士の幻獣ガイア（2026-12-01 保護者の希望）：ボスの大技「大地の怒り」と同じ、部屋じゅうの光の柱。敵みんなに1回ずつ当たり、たおれていない仲間みんなの HP が全回復する
  var GWRATH = { warn: 0.6, erupt: 0.8 };
  function summonWrath(c, spec, a, s) {
    var room = hooks.room;
    s.frame = "raise";
    Bosses.addAlly({ kind: "wrath", x: 0, y: 0, rw: room.pxW, rh: room.pxH, warn: GWRATH.warn, erupt: GWRATH.erupt,
      ally: function () {
        Enemies.hostile().forEach(function (e) { Sound.play("hit"); hitEnemy(e, c, spec, e.x, e.y); });
        Party.members().forEach(function (m) { if (!m.down) m.hp = m.stats.hp; });
        Sound.play("heal");
        Battle.pop(a.x, a.y - 34, "大地のめぐみ！ みんなの HP 全回復！", "#9cff7a", 9);
      } });
  }
  // 召喚士の幻獣フェニックス（2026-12-01）：火の鳥が、近くの敵のいる高さを n 回横切る（行ったり来たり）。1回ごとに1体に1回当たる。
  // 1回目で、たおれていない仲間みんなに「不死鳥の加護」（2026-12-01 保護者：全員に1回のよみがえり。HP 1/4。その階のあいだ。重ねがけはしない）
  var PPASS = { n: 3, every: 0.55, warn: 0.15, life: 0.5, band: 22, reach: 300, span: 230 };
  function summonPhoenix(c, spec, a, s, f) {
    var room = hooks.room;
    s.frame = "down";
    for (var k = 0; k < PPASS.n; k++) (function (k2) {
      later(k2 * PPASS.every, function () {
        var near = Enemies.hostile().filter(function (e) { var dx = e.x - a.x, dy = e.y - a.y; return dx * dx + dy * dy < PPASS.reach * PPASS.reach; })
          .sort(function (p, q) { return ((p.x - a.x) * (p.x - a.x) + (p.y - a.y) * (p.y - a.y)) - ((q.x - a.x) * (q.x - a.x) + (q.y - a.y) * (q.y - a.y)); });
        var t = near[k2 % Math.max(1, Math.min(2, near.length))] || near[0];
        var y = t ? t.y : a.y + a.face.y * 40, cx = t ? (t.x + a.x) / 2 : a.x, dir = k2 % 2 ? -1 : 1;
        var x0 = Math.max(0, cx - PPASS.span * dir), x1 = Math.min(room.pxW, cx + PPASS.span * dir);
        if (dir < 0) { x0 = Math.min(room.pxW, cx + PPASS.span); x1 = Math.max(0, cx - PPASS.span); }
        var done = [];
        var h = { kind: "pass", x: x0, y: y, x0: x0, x1: x1, dir: dir, warn: PPASS.warn, life: PPASS.life, ally: true };
        h.allyMove = function (hz, dt) {
          var q = Math.min(1, (hz.t - hz.warn) / hz.life);
          if (!hz.blessed && k2 === 0) {   // 1回目の横切りで、たおれていない仲間みんなに「不死鳥の加護」（HP が0になったとき1回だけ、HP 1/4 でよみがえる。その階のあいだ）
            hz.blessed = true; Sound.play("skill");
            Party.members().forEach(function (m) { if (!m.down && m.phoenix !== "feather") m.phoenix = true; });   // 不死鳥の羽の加護（HP 全回復）は上書きしない
            Battle.pop(a.x, a.y - 30, "不死鳥の加護！", "#ffb030", 10);
          }
          hz.x = hz.x0 + (hz.x1 - hz.x0) * q;
          Enemies.hostile().forEach(function (e) {
            if (done.indexOf(e) >= 0) return;
            if (Math.abs(e.y - hz.y) < PPASS.band + e.r && Math.abs(e.x - hz.x) < 14 + e.r) { done.push(e); Sound.play("hit"); hitEnemy(e, c, spec, hz.x - hz.dir * 20, hz.y); }
          });
        };
        Bosses.addAlly(h);
        s.face = { x: dir, y: 0 };
      });
    })(k);
  }
  // 召喚士の幻獣ガルーダ（2026-11-30）：近くの敵に、黒い雷を次々に落とす（every 秒おきに n 回。近い敵から順にねらい、1体に当たるのは max 回まで）
  var GTHUNDER = { n: 8, every: 0.18, warn: 0.3, r: 20, max: 2, reach: 260 };
  function summonThunder(c, spec, a, s) {
    var count = [];   // [敵, 当たった回数]
    function hits(e) { for (var i = 0; i < count.length; i++) if (count[i][0] === e) return count[i]; var r = [e, 0]; count.push(r); return r; }
    s.frame = "down";
    for (var k = 0; k < GTHUNDER.n; k++) (function (k2) {
      later(k2 * GTHUNDER.every, function () {
        var list = Enemies.hostile().filter(function (e) {
          var dx = e.x - a.x, dy = e.y - a.y;
          return dx * dx + dy * dy < GTHUNDER.reach * GTHUNDER.reach && hits(e)[1] < GTHUNDER.max;
        }).sort(function (p, q) { return hits(p)[1] - hits(q)[1] || ((p.x - a.x) * (p.x - a.x) + (p.y - a.y) * (p.y - a.y)) - ((q.x - a.x) * (q.x - a.x) + (q.y - a.y) * (q.y - a.y)); });
        var t = list[0], x = t ? t.x : a.x + a.face.x * 60 + (Math.random() - 0.5) * 40, y = t ? t.y : a.y + a.face.y * 60 + (Math.random() - 0.5) * 30;
        if (t) hits(t)[1] += 0.001;   // 同じ瞬間に2本が同じ敵へ行かないように（当たるまでの予約）
        var h = { kind: "circle", look: "bolt", x: x, y: y, r: GTHUNDER.r, warn: GTHUNDER.warn, erupt: 0.3, track: t || null };
        h.ally = function (hz) {
          Sound.play("hit");
          Enemies.hostile().forEach(function (e) {
            var dx = e.x - hz.x, dy = e.y - hz.y, rec = hits(e);
            if (Math.floor(rec[1]) >= GTHUNDER.max) return;
            if (dx * dx + dy * dy < (hz.r + e.r) * (hz.r + e.r)) { rec[1] = Math.floor(rec[1]) + 1; hitEnemy(e, c, spec, hz.x, hz.y); }
          });
        };
        Bosses.addAlly(h);
        s.face = { x: x >= s.x ? 1 : -1, y: 0 };
      });
    })(k);
  }
  function summonPillars(c, spec, a) {
    var list = Enemies.hostile().slice().sort(function (p, q) {
      return (p.x - a.x) * (p.x - a.x) + (p.y - a.y) * (p.y - a.y) - (q.x - a.x) * (q.x - a.x) - (q.y - a.y) * (q.y - a.y);
    }).slice(0, 5);
    var spots = list.map(function (e) { return { x: e.x, y: e.y, e: e }; });
    var done = [];
    if (!spots.length) spots.push({ x: a.x + a.face.x * 40, y: a.y + a.face.y * 40 });
    spots.forEach(function (sp) {
      // 予告 0.6→0.4秒。予告のあいだ、輪がねらった敵についていく（2026-10-26：動く敵に外れないように）
      var h = { kind: "circle", look: "pillar", x: sp.x, y: sp.y, r: 18, warn: 0.4, erupt: 0.5, track: sp.e || null };
      // 2026-11-22 保護者と決定：かたまった敵には柱が重なって1体に2〜3回当たっていたので、1回の呼び出しで1体に当たるのは1回だけ
      h.ally = function (hz) {
        Sound.play("hit");
        Enemies.hostile().forEach(function (e) {
          if (done.indexOf(e) >= 0) return;
          var dx = e.x - hz.x, dy = e.y - hz.y;
          if (dx * dx + dy * dy < (hz.r + e.r) * (hz.r + e.r)) { done.push(e); hitEnemy(e, c, spec, hz.x, hz.y); }
        });
      };
      Bosses.addAlly(h);
    });
  }
  // ダークエルフ（2026-10-26 作りなおし）：まわりに闇の玉を6つ回して、近くの敵をねらって1つずつ撃つ（敵をつらぬく）
  var ELF_ORB = { n: 6, gather: 0.4, orbit: 0.8, gap: 0.22 };   // 2026-10-26：そろってから0.8秒回って撃つ。回る玉は、さわった敵にも当たる
  function elfOrbPos(s, i) {
    var a = s.ang + s.slots[i] / s.orbN * Math.PI * 2;
    return { x: s.x + Math.cos(a) * 26, y: s.y - 18 + Math.sin(a) * 15 };
  }
  // k 番めの玉：近い順に敵をえらび、玉ごとにちがう敵をねらう（敵が少なければ、近い敵からくり返す。2026-10-26：1体だけにかたまっていたため）
  function summonOrbShot(c, spec, s, k) {
    if (!s.slots.length) return;
    var list = Enemies.hostile().slice().sort(function (p, q) {
      return (p.x - s.x) * (p.x - s.x) + (p.y - s.y) * (p.y - s.y) - (q.x - s.x) * (q.x - s.x) - (q.y - s.y) * (q.y - s.y);
    });
    var tgt = list.length ? list[k % list.length] : null, best = 0, bd = 1e9;
    for (var i = 0; i < s.slots.length; i++) {   // 玉は、ねらう敵にいちばん近いものから撃つ
      var op = elfOrbPos(s, i), d2 = tgt ? (tgt.x - op.x) * (tgt.x - op.x) + (tgt.y - op.y) * (tgt.y - op.y) : 0;
      if (d2 < bd) { bd = d2; best = i; }
    }
    var o = elfOrbPos(s, best);
    s.slots.splice(best, 1);
    var ang = tgt ? Math.atan2(tgt.y - 3 - o.y, tgt.x - o.x) : s.ang + best;
    var speed = 190;
    shots.push({ c: c, spec: { stat: spec.stat, mult: spec.mult, elem: spec.elem, pierce: true, dark: true, push: 4 },
      x: o.x, y: o.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 220 / speed, size: 4, color: "#a040ff", arrow: false });
    Sound.play("skill");
  }
  // スプラッシュブレイド（2026-11-24）：自分のまわりを回る水の玉。そろってから回って、1つずつ近い敵へ撃つ。回る玉はさわった敵にも当たる
  var ORB = { gather: 0.35, orbit: 0.7, gap: 0.16, R: 22, speed: 200 };
  var orbRing = null;
  function orbPos(i) {
    var r = orbRing, a = r.ang + r.slots[i] / r.n * Math.PI * 2;
    return { x: A().x + Math.cos(a) * ORB.R, y: A().y - 8 + Math.sin(a) * ORB.R * 0.6 };
  }
  function orbShown() { return Math.min(orbRing.slots.length, Math.ceil(orbRing.n * Math.min(1, (orbRing.t + 0.05) / ORB.gather))); }
  function orbShot() {
    var r = orbRing;
    if (!r || !r.slots.length || Party.current() !== r.c || r.c.down) return;
    var k = r.n - r.slots.length, list = nearestFoes(A().x, A().y, r.n);
    var tgt = list.length ? list[k % list.length] : null, best = 0, bd = 1e9;
    for (var i = 0; i < r.slots.length; i++) {
      var op = orbPos(i), d2 = tgt ? (tgt.x - op.x) * (tgt.x - op.x) + (tgt.y - op.y) * (tgt.y - op.y) : 0;
      if (d2 < bd) { bd = d2; best = i; }
    }
    var o = orbPos(best);
    r.slots.splice(best, 1);
    var ang = tgt ? Math.atan2(tgt.y - 3 - o.y, tgt.x - o.x) : Math.atan2(A().face.y, A().face.x);
    shots.push({ c: r.c, spec: { stat: r.f.stat, mult: r.f.mult, elem: r.f.elem, pierce: true, orbCol: r.f.color, push: 4 },
      x: o.x, y: o.y, vx: Math.cos(ang) * ORB.speed, vy: Math.sin(ang) * ORB.speed, life: 220 / ORB.speed, size: 4, color: r.f.color, arrow: false });
    Sound.play("skill");
    if (!r.slots.length) orbRing = null;
  }
  function updateOrbRing(dt) {
    var r = orbRing;
    if (!r) return;
    if (Party.current() !== r.c || r.c.down) { orbRing = null; return; }
    r.t += dt; r.ang += 3.6 * dt;
    r.hitT = r.hitT.filter(function (h) { h.t -= dt; return h.t > 0; });
    var shown = orbShown();
    for (var i = 0; i < shown; i++) {
      var op = orbPos(i), sl = r.slots[i];
      Enemies.hostile().forEach(function (e) {
        var dx = e.x - op.x, dy = (e.y - 3) - op.y;
        if (dx * dx + dy * dy > (e.r + 6) * (e.r + 6)) return;
        if (r.hitT.some(function (h) { return h.sl === sl && h.e === e; })) return;
        r.hitT.push({ sl: sl, e: e, t: 0.6 });
        hitEnemy(e, r.c, { stat: r.f.stat, mult: r.f.touch, elem: r.f.elem, push: 2, color: r.f.color }, op.x, op.y);
      });
    }
  }
  function drawElemOrb(ctx, x, y, col, glow) {
    var pulse = 0.85 + 0.15 * Math.sin(glow * 12 + x * 0.1);
    glowDot(ctx, x, y, 12 * pulse, "#ffffff", col, 0.7);
    ctx.fillStyle = rgba(col, 0.9); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(235,250,255,0.95)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(x - 2.5), Math.round(y - 2.5), 2, 2);
  }
  // 水の斬撃（2026-11-24 保護者）：飛ぶ向きに大きな三日月の水の刃。後ろに水しぶきの粒
  function drawWaterSlash(ctx, x, y, vx, vy, col, life) {
    var ang = Math.atan2(vy, vx), ph = (life || 0) * 40;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    for (var i = 1; i <= 6; i++) {   // しぶき
      var dy = Math.sin(ph + i * 2.1) * (3 + i * 1.3), al = 0.75 - i * 0.1;
      ctx.fillStyle = rgba(i % 2 ? "#ffffff" : col, al);
      ctx.fillRect(Math.round(-6 - i * 5), Math.round(dy), i % 3 ? 2 : 3, i % 3 ? 2 : 3);
    }
    glowDot(ctx, -2, 0, 16, "#ffffff", col, 0.45);
    ctx.fillStyle = rgba(col, 0.85);   // 水の刃（三日月）
    ctx.beginPath(); ctx.arc(-6, 0, 14, -1.25, 1.25); ctx.arc(-11, 0, 12, 1.15, -1.15, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(200,240,255,0.55)";
    ctx.beginPath(); ctx.arc(-6, 0, 14, -1.0, 1.0); ctx.arc(-9, 0, 12, 0.95, -0.95, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-6, 0, 14, -1.05, 1.05); ctx.stroke();
    ctx.restore();
  }
  function drawOrbRing(ctx, cam) {
    if (!orbRing) return;
    for (var i = 0; i < orbShown(); i++) {
      var op = orbPos(i);
      drawElemOrb(ctx, Math.round(op.x - cam.x), Math.round(op.y - cam.y), orbRing.f.color, clock);
    }
  }
  // 回っている玉：まわし、さわった敵に当てる（1つの玉が同じ敵に当たるのは0.6秒に1回まで）
  function updateSummonOrbs(s, dt) {
    if (!s.slots || !s.slots.length) return;
    s.ang += 3.2 * dt;
    if (s.t < SUMMON.appear) return;
    var shown = Math.min(s.slots.length, Math.ceil(s.orbN * Math.min(1, (s.t - SUMMON.appear + 0.1) / ELF_ORB.gather)));
    s.hitT = s.hitT.filter(function (h) { h.t -= dt; return h.t > 0; });
    for (var i = 0; i < shown; i++) {
      var op = elfOrbPos(s, i), sl = s.slots[i];
      Enemies.hostile().forEach(function (e) {
        var dx = e.x - op.x, dy = (e.y - 3) - op.y;
        if (dx * dx + dy * dy > (e.r + 6) * (e.r + 6)) return;
        if (s.hitT.some(function (h) { return h.sl === sl && h.e === e; })) return;
        s.hitT.push({ sl: sl, e: e, t: 0.6 });
        hitEnemy(e, s.c, s.touch, op.x, op.y);
      });
    }
  }
  function drawSummons(ctx, cam) {
    summons.forEach(function (s) {
      var x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y);
      var inK = Math.min(1, s.t / SUMMON.appear), outK = Math.min(1, (s.max - s.t) / 0.35), al = Math.max(0, Math.min(inK, outK));
      // 足もとの魔法陣（緑の光の輪）
      ctx.globalAlpha = al;
      ctx.strokeStyle = "rgba(150,240,190,0.85)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 22, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(220,255,230,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, 15, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
      for (var n = 0; n < 6; n++) {
        var an = clock * 2 + n * Math.PI / 3;
        glowDot(ctx, x + Math.cos(an) * 22, y + Math.sin(an) * 10, 3, "#ffffff", "#7ae0a8", 0.8);
      }
      // 主の絵：下からせり上がるように出て、少しすけている
      var rise = Math.round((1 - inK) * 10);
      ctx.save();
      ctx.beginPath(); ctx.rect(x - 70, y - 140, 140, 142); ctx.clip();   // 地面より下は見せない（せり上がる）
      ctx.globalAlpha = al * 0.85;
      Monsters.drawBoss(ctx, { def: { kind: s.kind }, face: s.face, flash: 0 }, x, y + rise, s.frame || "stand");
      ctx.restore();
      ctx.globalAlpha = 1;
      if (s.slots && s.slots.length) {   // ダークエルフ：まわりを回る闇の玉（1つずつあらわれる）
        var shown = Math.min(s.slots.length, Math.ceil(s.orbN * Math.min(1, (s.t - SUMMON.appear + 0.1) / ELF_ORB.gather)));
        for (var oi = 0; oi < shown; oi++) {
          var op = elfOrbPos(s, oi);
          ctx.globalAlpha = al * (op.y < s.y - 18 ? 0.6 : 1);
          Bosses.drawDarkOrb(ctx, Math.round(op.x - cam.x), Math.round(op.y - cam.y), 1.0, clock);
        }
        ctx.globalAlpha = 1;
      }
    });
  }

  // ---------- 毎フレーム ----------
  var clock = 0;
  function update(dt) {
    var room = hooks.room;
    clock += dt;
    if (cast) { cast.t -= dt; if (cast.t <= 0) cast = null; }
    if (A() && A().airT > 0) A().airT = Math.max(0, A().airT - dt);   // ドラゴンダイブで空にいる時間
    updateOrbRing(dt);
    for (var q = queue.length - 1; q >= 0; q--) {
      queue[q].t -= dt;
      if (queue[q].t <= 0) { var fn = queue[q].fn; queue.splice(q, 1); fn(); }
    }
    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      s.trail = s.trail || [];
      s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 7) s.trail.shift();
      if (s.spec.homing) homing(s, dt);   // ホーリーレイ：近くの敵を追いかける
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      var hit = null;
      Enemies.hostile().forEach(function (e) {
        if (hit) return;
        var dx = e.x - s.x, dy = (e.y - 3) - s.y;
        if (dx * dx + dy * dy <= (e.r + s.size + 1) * (e.r + s.size + 1)) hit = e;
      });
      if (hit && s.spec.tornado && !s.tornadoDone) { s.tornadoDone = true; arrowTornado(s.c, s.spec, hit.x, hit.y); }   // ストームアロー：はじめに当たったところに竜巻
      if (hit && s.spec.pierce) {   // つらぬく矢：同じ敵には1回だけ当たって、そのまま飛ぶ
        s.hitIds = s.hitIds || [];
        if (s.hitIds.indexOf(hit) < 0) { s.hitIds.push(hit); hitEnemy(hit, s.c, s.spec, s.x - s.vx, s.y - s.vy); }
        hit = null;
      }
      if (hit && c0far(s)) s.spec = farSpec(s);
      if (hit) {
        if (s.spec.chain) chainNext(s, hit);   // チェインアロー：次の敵へとびうつる
        if (s.spec.explode) {   // 当たると爆発：まわりの敵にもまとめて当てる
          if (s.spec.rock) Bosses.rockBreak(s.x, s.y + 4, true);   // 岩石投げ：岩がくだける（かけら・土けむり・ゆれ）
          else effects.push({ kind: "boom", x: s.x, y: s.y, r: s.spec.explode, t: 0.45, max: 0.45 });
          Sound.play("hit");
          hitAround(s.c, { stat: s.spec.stat, mult: s.spec.mult, elem: s.spec.elem, push: 8, color: s.spec.color }, s.x, s.y, s.spec.explode);
        } else {
          var got = hitEnemy(hit, s.c, s.spec, s.x - s.vx, s.y - s.vy);
          if (s.spec.onHit && got > 0) s.spec.onHit(s.c);
          if (s.spec.drain && got > 0 && !s.c.down) {   // ドレイン：与えたダメージの一部で回復
            var back = Math.max(1, Math.round(got * s.spec.drain));
            s.c.hp = Math.min(s.c.stats.hp, s.c.hp + back);
            if (s.c === Party.current()) Battle.pop(A().x, A().y - 20, "+" + back, "#6fd08c", 10);
          }
        }
        shots.splice(i, 1); continue;
      }
      if (room.blocksShot(Math.floor(s.x / World.TILE), Math.floor(s.y / World.TILE)) || s.life <= 0) {
        if (s.spec.rock) Bosses.rockBreak(s.x, s.y + 4, true);   // 岩石投げ：かべや地面に落ちても、くだける
        if (s.spec.tornado && !s.tornadoDone) { s.tornadoDone = true; arrowTornado(s.c, s.spec, s.x - s.vx * 0.05, s.y - s.vy * 0.05); }   // 当たらなければ矢の先に
        shots.splice(i, 1);
      }
    }
    for (var z = zones.length - 1; z >= 0; z--) {
      var zn = zones[z];
      zn.t -= dt; zn.tick -= dt;
      if (zn.tick <= 0) {
        zn.tick = zn.f.tick;
        if (zn.f.mult > 0 || zn.f.status) hitAround(zn.c, { stat: zn.f.stat, mult: zn.f.mult, elem: zn.f.elem, push: 0, status: zn.f.status }, zn.x, zn.y, zn.f.radius);
        if (zn.f.sanct && inZone(zn)) {   // サンクチュアリ：中にいる仲間（画面に出ている1人）が回復する
          var pc = Party.current();
          if (pc && !pc.down) { var amt = Math.round(pc.stats.hp * zn.f.sanct.heal * (zn.c.stats.healMul || 1)); pc.hp = Math.min(pc.stats.hp, pc.hp + amt); Battle.pop(A().x, A().y - 20, "+" + amt, "#6fd08c", 11); effects.push({ kind: "glow", t: 0.45, max: 0.45, color: "#6fd08c" }); }   // 回復が見えるように大きな数字と光（2026-11-24 保護者）
        }
      }
      if (zn.f.pull && hooks.room) {   // ダークホール：まわりの敵を、まんなかへ吸いよせる
        Enemies.hostile().forEach(function (e) {
          if (e.def && (e.def.boss || e.def.fixed)) return;
          var dx = zn.x - e.x, dy = zn.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 3 || d > zn.f.radius * 1.7) return;
          var mv = Math.min(d - 2, zn.f.pull * dt);
          hooks.room.move(e, dx / d * mv, dy / d * mv);
        });
      }
      if (zn.t <= 0) zones.splice(z, 1);
    }
    for (var k = effects.length - 1; k >= 0; k--) { effects[k].t -= dt; if (effects[k].t <= 0) effects.splice(k, 1); }
    for (var m = summons.length - 1; m >= 0; m--) { summons[m].t += dt; updateSummonOrbs(summons[m], dt); if (summons[m].t >= summons[m].max) summons.splice(m, 1); }
  }

  // 風読み（2026-11-16）：飛ぶ攻撃は、遠くの敵ほど強い（150ドットで最大）
  function c0far(s) { return s.c && s.c.stats && s.c.stats.far && !s.spec.farMul; }
  function farSpec(s) {
    var dx = s.x - s.x0, dy = s.y - s.y0, d = Math.sqrt(dx * dx + dy * dy), sp = {};
    for (var k in s.spec) sp[k] = s.spec[k];
    sp.farMul = 1 + s.c.stats.far * Math.min(1, d / 150);
    return sp;
  }
  // ホーリーレイ：いちばん近い敵の方へ、少しずつ向きを変える
  function homing(s, dt) {
    var best = null, bd = 0;
    Enemies.hostile().forEach(function (e) { var dx = e.x - s.x, dy = e.y - s.y, d = dx * dx + dy * dy; if (!best || d < bd) { best = e; bd = d; } });
    if (!best) return;
    var sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy), want = Math.atan2(best.y - 3 - s.y, best.x - s.x), cur = Math.atan2(s.vy, s.vx);
    var diff = want - cur; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    var turn = Math.max(-5 * dt, Math.min(5 * dt, diff));
    s.vx = Math.cos(cur + turn) * sp; s.vy = Math.sin(cur + turn) * sp;
  }
  // チェインアロー：当たった敵から、まだ当たっていない近くの敵へ、同じ矢がとびうつる
  function chainNext(s, hit) {
    var done = (s.chainHit || []).concat([hit]), best = null, bd = 0;
    Enemies.hostile().forEach(function (e) {
      if (done.indexOf(e) >= 0) return;
      var dx = e.x - hit.x, dy = e.y - hit.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= (s.spec.chainRange || 80) && (!best || d < bd)) { best = e; bd = d; }
    });
    if (!best) return;
    var sp = {}; for (var k in s.spec) sp[k] = s.spec[k];
    sp.chain = s.spec.chain - 1;
    if (s.spec.chainDecay) sp.mult = s.spec.mult * s.spec.chainDecay;   // とびうつるたびに少し弱く（2026-11-24）
    // 次の敵まで、光の線でつなぐ（どこへとんだかわかるように）
    var lx = best.x - hit.x, ly = best.y - hit.y;
    effects.push({ kind: "beam", x: hit.x, y: hit.y - 4, ang: Math.atan2(ly, lx), len: Math.sqrt(lx * lx + ly * ly), w: 3, t: 0.35, max: 0.35, color: s.spec.color || "#a8d8ff" });
    var ang = Math.atan2(best.y - hit.y, best.x - hit.x), v = s.spec.speed || 170;
    shots.push({ c: s.c, spec: sp, x: hit.x + Math.cos(ang) * (hit.r + 3), y: hit.y - 3 + Math.sin(ang) * (hit.r + 3), x0: s.x0, y0: s.y0,
      vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 100 / v, size: s.size, color: s.color, arrow: s.arrow, chainHit: done });
    effects.push({ kind: "spark", x: hit.x, y: hit.y - 6, t: 0.25, max: 0.25, ang: ang, color: "#a8d8ff" });
  }
  // サンクチュアリの中にいるか（受けるダメージがへる。core.js から使う）
  function inZone(zn) { var dx = A().x - zn.x, dy = A().y - zn.y; return dx * dx + dy * dy <= zn.f.radius * zn.f.radius; }
  function sanctCut() {
    var cut = 0;
    zones.forEach(function (zn) { if (zn.f.sanct && inZone(zn)) cut = Math.max(cut, zn.f.sanct.cut); });
    return cut;
  }
  // 斬り返し：構えているときに攻撃を受けた（core.js の hurtActive から）。ダメージは受けずに、まわりを斬る
  function counterHit(c) {
    if (!c.counter) return false;
    var f = c.counter; c.counter = null;
    for (var gi = effects.length - 1; gi >= 0; gi--) if (effects[gi].kind === "guardpose" && !effects[gi].e) effects.splice(gi, 1);   // 構えの光は消す（2026-11-24）
    effects.push({ kind: "lightring", x: A().x, y: A().y, r: 44, t: 0.4, max: 0.4, color: "#ffd75a" });
    A().inv = Math.max(A().inv, 0.5);
    Battle.pop(A().x, A().y - 34, "斬り返し！", "#ffd75a", 9);
    castFlash("#ffd75a");
    apply(c, f.hit);
    return true;
  }
  function clear() { shots.length = 0; zones.length = 0; queue.length = 0; effects.length = 0; summons.length = 0; cast = null; orbRing = null; }

  // ---------- 描画 ----------
  function draw(cam) {
    var ctx = Render.ctx, a = A();
    // 飛ぶ攻撃で狙っている敵の上に、小さな印
    var tg = targetFor(Party.current());
    if (tg) {
      var tx = Math.round(tg.x - cam.x), ty = Math.round(tg.y - cam.y) - 26;
      ctx.fillStyle = "#ffd24a";
      ctx.beginPath(); ctx.moveTo(tx - 3, ty); ctx.lineTo(tx + 3, ty); ctx.lineTo(tx, ty + 4); ctx.closePath(); ctx.fill();
    }
    zones.forEach(function (zn) { drawZone(ctx, zn, cam); });
    drawSummons(ctx, cam);
    drawOrbRing(ctx, cam);
    shots.forEach(function (s) { drawShot(ctx, s, cam); });
    effects.forEach(function (ef) { drawEffect(ctx, ef, a, cam); });
    drawCastFront(ctx, cam);
  }
  // 飛ぶもの1つをかく（闘技場の相手のスキルも、これで同じ見た目にする。2026-10-31）
  // s：{ x, y, vx, vy, trail, spec, color, size, arrow, life }
  function drawShot(ctx, s, cam) {
      var x = s.x - cam.x, y = s.y - cam.y;
      if (s.arrow) {   // 矢（今のまま）
        var len = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
        ctx.strokeStyle = s.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s.vx / len * 7, y - s.vy / len * 7); ctx.stroke();
        return;
      }
      if (s.spec.orbCol) { drawWaterSlash(ctx, x, y, s.vx, s.vy, s.spec.orbCol, s.life); return; }   // スプラッシュブレイドの撃った水の斬撃
      if (s.spec.dark) { Bosses.drawDarkBolt(ctx, x, y, s.vx, s.vy, s.life); return; }   // 呼んだダークエルフの撃った闇の玉
      if (s.spec.bigFire) { Bosses.drawBigFireball(ctx, x, y, s.vx, s.vy, s.size); return; }   // 呼んだケルベロスの特大の火球（2026-11-22）
      if (s.spec.look) { drawLook(ctx, s, x, y, cam); return; }   // 手裏剣・破衝撃・グランドクロス（2026-10-20）
      if (s.spec.rock) {   // 岩石投げ（2026-11-24 保護者：ゴーレムの岩と同じ絵）：地面にかげ、回りながら飛ぶ
        Render.rect(Math.round(x) - 9, Math.round(y) + 12, 18, 4, "rgba(0,0,0,0.35)");
        Bosses.drawRock(ctx, x, y - 8, 10, (s.life || 0) * 9);
        return;
      }
      if (s.spec.orb) { drawOrb(ctx, s, x, y, cam); return; }   // 気功波：気の玉
      if (s.spec.stat !== "m") {   // ねらい撃ちなどの大きな矢：光る矢と光の尾（2026-10-19）
        drawBigArrow(ctx, s, x, y, cam);
        return;
      }
      if (s.spec.elem === "fire") drawFireball(ctx, s, x, y, cam); else drawOrb(ctx, s, x, y, cam);
  }
  function addEffect(ef) { effects.push(ef); }
  // 呼び出しの主の絵だけを出す（闘技場の相手の魔物使い。2026-11-01）。face：1 なら右向き
  function showSummon(kind, x, y, face) { summons.push({ kind: kind, x: x, y: y, t: 0, max: SUMMON.stay, face: { x: face >= 0 ? 1 : -1, y: 0 } }); }

  // ---------- 絵の部品（2026-10-19。ドット絵ではなく、光とすけ感で表す） ----------
  function rgba(hex, al) {
    var r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16);
    return "rgba(" + r + "," + g + "," + b + "," + Math.max(0, Math.min(1, al)).toFixed(3) + ")";
  }
  function glowDot(ctx, x, y, r, inner, outer, al) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(inner, al)); g.addColorStop(0.45, rgba(outer, al * 0.7)); g.addColorStop(1, rgba(outer, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // 魔法の玉：すけた光の玉と、短い光の尾
  function drawOrb(ctx, s, x, y, cam) {
    var col = s.color || "#c9a8ff";
    (s.trail || []).forEach(function (t, i, all) {
      var k = (i + 1) / all.length;
      glowDot(ctx, t.x - cam.x, t.y - cam.y, 2 + 3 * k, "#ffffff", col, 0.25 * k);
    });
    var pulse = 0.85 + 0.15 * Math.sin(clock * 30);
    glowDot(ctx, x, y, 10 * pulse, "#ffffff", col, 0.7);
    ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
  // 火の玉：ゆらめく炎の玉と、火の粉
  function drawFireball(ctx, s, x, y, cam) {
    (s.trail || []).forEach(function (t, i, all) {
      var k = (i + 1) / all.length, jx = Math.sin(clock * 40 + i) * 1.5;
      glowDot(ctx, t.x - cam.x + jx, t.y - cam.y - (1 - k) * 3, 2 + 4 * k, "#ffd27a", "#ff5a1f", 0.35 * k);
    });
    var f = (0.85 + 0.2 * Math.sin(clock * 45)) * Math.max(1, (s.size || 3) / 3.5);   // フレイムボムは大きい
    glowDot(ctx, x, y, 10 * f, "#fff3c4", "#ff6a1f", 0.9);
    glowDot(ctx, x + Math.sin(clock * 50) * 1.2, y - 1, 4, "#ffffff", "#ffd27a", 0.9);
    for (var i = 0; i < 3; i++) {   // 火の粉
      var ph = (clock * 3 + i / 3) % 1;
      ctx.fillStyle = rgba("#ffd27a", 1 - ph);
      ctx.fillRect(Math.round(x - s.vx * 0.02 * ph * 6 + Math.sin(i * 7 + clock * 9) * 3), Math.round(y - ph * 6 - s.vy * 0.02 * ph * 6), 1, 1);
    }
  }
  // 炎の壁：ゆれる炎がいくつも並ぶ
  function drawZone(ctx, zn, cam) {
    var x = zn.x - cam.x, y = zn.y - cam.y, r = zn.f.radius;
    var life = Math.min(1, (zn.max - zn.t) / 0.2, zn.t / 0.3);   // 出てくるときと消えるときは、うすく
    if (zn.f.look === "mist") {   // ポイズンミスト：ゆっくり動く緑の霧
      for (var m = 0; m < 9; m++) {
        var am = m / 9 * Math.PI * 2 + clock * 0.6, dm = r * (0.25 + 0.55 * ((m * 7) % 9) / 9);
        glowDot(ctx, x + Math.cos(am) * dm, y + Math.sin(am) * dm * 0.7 - 2, r * 0.55, "#c8f0a0", "#5a9a3e", 0.35 * life);
      }
      for (var b2 = 0; b2 < 5; b2++) {   // 小さな泡
        var ph = (clock * 0.8 + b2 / 5) % 1;
        glowDot(ctx, x + Math.sin(b2 * 9) * r * 0.6, y - ph * 12, 2, "#ffffff", "#9be36a", (1 - ph) * life);
      }
      return;
    }
    if (zn.f.look === "holy") {   // サンクチュアリ（2026-11-16）：足もとの光の輪と、のぼる光の粒
      ctx.fillStyle = rgba("#fff2a0", 0.18 * life);
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); else ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba("#fff2a0", 0.8 * life); ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); else ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      for (var hq = 0; hq < 8; hq++) {
        var hph = (clock * 0.5 + hq / 8) % 1, han = hq / 8 * Math.PI * 2;
        glowDot(ctx, x + Math.cos(han) * r * 0.7, y + Math.sin(han) * r * 0.38 - hph * 22, 2.5, "#ffffff", "#fff2a0", (1 - hph) * life);
      }
      return;
    }
    if (zn.f.look === "hole" || zn.f.look === "storm") {   // ダークホール：回る闇の渦（テンペストは緑の竜巻。2026-11-16）
      var storm = zn.f.look === "storm";
      var hg = ctx.createRadialGradient(x, y, 0, x, y, r);
      if (storm) { hg.addColorStop(0, rgba("#e0ffb0", 0.35 * life)); hg.addColorStop(0.5, rgba("#5a9a3e", 0.3 * life)); hg.addColorStop(1, rgba("#9be36a", 0)); }
      else { hg.addColorStop(0, rgba("#000000", 0.85 * life)); hg.addColorStop(0.35, rgba("#3a1a5a", 0.6 * life)); hg.addColorStop(1, rgba("#6a3a98", 0)); }
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1.5;
      for (var k2 = 0; k2 < 4; k2++) {
        ctx.strokeStyle = rgba(storm ? (k2 % 2 ? "#ffffff" : "#9be36a") : (k2 % 2 ? "#c9a8ff" : "#9a5ad0"), 0.7 * life);
        ctx.beginPath();
        for (var q2 = 0; q2 <= 16; q2++) {
          var tq = q2 / 16, aq = k2 / 4 * Math.PI * 2 - clock * 4 + tq * 2.6, rq = r * (0.95 - tq * 0.85);
          if (q2 === 0) ctx.moveTo(x + Math.cos(aq) * rq, y + Math.sin(aq) * rq * 0.8); else ctx.lineTo(x + Math.cos(aq) * rq, y + Math.sin(aq) * rq * 0.8);
        }
        ctx.stroke();
      }
      return;
    }
    var base = ctx.createRadialGradient(x, y, 0, x, y, r);
    base.addColorStop(0, rgba("#ff8a3d", 0.35 * life)); base.addColorStop(1, rgba("#ff5a1f", 0));
    ctx.fillStyle = base; ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2); ctx.fill();
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2 + 0.4, d = r * (i % 2 ? 0.55 : 0.25);
      var fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.6;
      var h = (9 + 5 * Math.sin(clock * 9 + i * 1.7)) * life, w = 4 + (i % 3);
      var g = ctx.createLinearGradient(0, fy, 0, fy - h);
      g.addColorStop(0, rgba("#ff5a1f", 0.85)); g.addColorStop(0.5, rgba("#ffb84a", 0.8)); g.addColorStop(1, rgba("#fff3c4", 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(fx - w, fy);
      ctx.quadraticCurveTo(fx - w * 0.6, fy - h * 0.6, fx + Math.sin(clock * 7 + i) * 2, fy - h);
      ctx.quadraticCurveTo(fx + w * 0.6, fy - h * 0.6, fx + w, fy);
      ctx.closePath(); ctx.fill();
    }
  }
  // 大地斬りの割れめ：前の扇の中に、ぎざぎざの線を3本（作るときに形を決める）
  // count：まわりじゅうに何本も（ドラゴンダイブの地割れ。2026-11-22）
  function crackLines(ang, len, arc, count) {
    var out = [];
    for (var i = 0; i < (count || 3); i++) {
      var a0 = count ? ang + i / count * Math.PI * 2 + (Math.random() - 0.5) * 0.3 : ang + (i - 1) * arc * 0.55, pts = [{ d: 4, o: 0 }], n = 6;
      var ln = count ? len * (0.75 + Math.random() * 0.4) : len;
      for (var k = 1; k <= n; k++) pts.push({ d: 4 + ln * k / n, o: (Math.random() - 0.5) * (count ? 10 : 6) });
      out.push({ ang: a0, pts: pts });
    }
    return out;
  }
  function drawBigArrow(ctx, s, x, y, cam) {
    var len = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1, ux = s.vx / len, uy = s.vy / len;
    (s.trail || []).forEach(function (t, i, all) {
      var k = (i + 1) / all.length;
      glowDot(ctx, t.x - cam.x, t.y - cam.y, 2 + 4 * k, "#ffffff", "#ffe066", 0.3 * k);
    });
    glowDot(ctx, x, y, 9, "#ffffff", "#ffe066", 0.6);
    ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * 13, y - uy * 13); ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(x + ux * 4, y + uy * 4); ctx.lineTo(x - uy * 3, y + ux * 3); ctx.lineTo(x + uy * 3, y - ux * 3); ctx.closePath(); ctx.fill();
  }
  // 形のある飛ぶもの（2026-10-20）
  function drawLook(ctx, s, x, y, cam) {
    var len = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1, ang = Math.atan2(s.vy, s.vx);
    ctx.save(); ctx.translate(x, y);
    if (s.spec.look === "shuriken") {   // 手裏剣：回る4つの刃
      glowDot(ctx, 0, 0, 6, "#ffffff", s.color, 0.35);
      ctx.rotate(clock * 25);
      ctx.fillStyle = s.color;
      for (var i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(4, 0); ctx.lineTo(0, 1); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#30346d"; ctx.fillRect(-0.5, -0.5, 1, 1);
    } else if (s.spec.look === "crescent") {   // 破衝撃：飛んでいく三日月の斬撃
      ctx.rotate(ang);
      (s.trail || []).forEach(function (t, i, all) { glowDot(ctx, -(all.length - i) * 2.5, 0, 4, "#ffffff", s.color, 0.15 * (i + 1) / all.length); });
      ctx.fillStyle = rgba(s.color, 0.85);
      ctx.beginPath(); ctx.arc(-4, 0, 9, -1.2, 1.2); ctx.arc(-7, 0, 8, 1.1, -1.1, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(-4, 0, 9, -1.0, 1.0); ctx.stroke();
    } else if (s.spec.look === "cross") {   // グランドクロス：光の十字
      glowDot(ctx, 0, 0, 16, "#ffffff", s.color, 0.6);
      (s.trail || []).forEach(function (t, i, all) { glowDot(ctx, t.x - s.x, t.y - s.y, 4 + 6 * (i + 1) / all.length, "#ffffff", s.color, 0.2 * (i + 1) / all.length); });
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.fillRect(-1.5, -9, 3, 18); ctx.fillRect(-7, -2.5, 14, 3);
    }
    ctx.restore();
  }
  // ---------- 属性の当たりのエフェクト（2026-10-27 保護者と決定） ----------
  // 火：炎がぼっと上がり、火の粉が上へ散る　水：しぶきが飛び散り、水の輪が広がる　草：葉が舞い、つむじ風の線が回る
  // 光：十字の光がきらっと光り、光の粒が広がる　闇：黒紫のもやが渦を巻いて消える
  // ドット絵に合わせて、小さな四角（1〜3点）でつくる。big：弱点（大きく・長く）、none：効かない（小さく・うすく）
  function drawElemHit(ctx, ef, cam, p, q) {
    var x = Math.round(ef.x - cam.x), y = Math.round(ef.y - cam.y), S = ef.big ? 1.5 : ef.none ? 0.6 : 1, A = ef.none ? 0.45 : 1;
    function dot(dx, dy, sz, col, al) {
      ctx.fillStyle = rgba(col, Math.max(0, Math.min(1, al)) * A);
      ctx.fillRect(Math.round(x + dx) - (sz >> 1), Math.round(y + dy) - (sz >> 1), sz, sz);
    }
    function r(i) { return ((Math.sin(ef.seed + i * 12.9898) * 43758.5453) % 1 + 1) % 1; }   // 決まった乱数（0〜1）
    var i, n, an, d;
    if (ef.elem === "fire") {
      glowDot(ctx, x, y, (5 + 7 * q) * S, "#fff2a0", "#ff8a3d", 0.75 * p * A);
      // 炎：舌の形の炎がいくつか、ゆらゆら上へのぼって消える（下が太く黄色、上が細く赤い）
      n = ef.big ? 6 : 4;
      for (i = 0; i < n; i++) {
        var fx = ((i + 0.5) / n - 0.5) * 12 * S + (r(i) - 0.5) * 3, fy = 3 - 10 * q * (0.6 + 0.6 * r(i + 3)) * S;
        var fh = (7 + 5 * r(i + 6)) * S * (q < 0.25 ? q / 0.25 : 1 - (q - 0.25) * 0.8);
        for (var k = 0; k < fh; k++) {
          var kk = k / fh, wob = Math.sin(q * 16 + i * 2 + k * 0.5) * 1.5 * kk;
          dot(fx + wob, fy - k, kk < 0.35 ? 3 : kk < 0.7 ? 2 : 1, kk < 0.3 ? "#fff2a0" : kk < 0.65 ? "#ff8a3d" : "#d04648", p * 1.3 * (1 - kk * 0.5));
        }
      }
      // 火の粉：上へ散る
      n = ef.big ? 12 : 8;
      for (i = 0; i < n; i++) {
        an = -Math.PI / 2 + (r(i + 10) - 0.5) * 2.2; d = (6 + 16 * r(i + 20)) * q * S;
        dot(Math.cos(an) * d, Math.sin(an) * d - 4 * q, i % 3 ? 1 : 2, i % 2 ? "#ffd27a" : "#ff8a3d", p * 1.2);
      }
    } else if (ef.elem === "water") {
      // 水の輪：横長に広がる
      ctx.strokeStyle = rgba("#a8d8ff", 0.8 * p * A); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y + 4, (4 + 14 * q) * S, (2 + 5 * q) * S, 0, 0, Math.PI * 2); ctx.stroke();
      if (ef.big) { ctx.strokeStyle = rgba("#5aa9ff", 0.6 * p * A); ctx.beginPath(); ctx.ellipse(x, y + 4, (2 + 9 * q) * S, (1 + 3 * q) * S, 0, 0, Math.PI * 2); ctx.stroke(); }
      glowDot(ctx, x, y, (4 + 5 * q) * S, "#ffffff", "#5aa9ff", 0.6 * p * A);
      // しぶき：上へはねてから落ちる（放物線）
      n = ef.big ? 12 : 8;
      for (i = 0; i < n; i++) {
        an = -Math.PI / 2 + (r(i) - 0.5) * 2.6; var sp = (14 + 10 * r(i + 5)) * S;
        var dx = Math.cos(an) * sp * q, dy = Math.sin(an) * sp * q + 22 * q * q;
        dot(dx, dy, i % 3 ? 2 : 1, i % 2 ? "#5aa9ff" : "#deeed6", p * 1.3);
      }
    } else if (ef.elem === "grass") {
      // つむじ風：回る弧の線
      ctx.strokeStyle = rgba("#e0ffb0", 0.75 * p * A); ctx.lineWidth = 1;
      for (i = 0; i < 2; i++) {
        var a0 = ef.ang + i * Math.PI + q * 7, rr = (5 + 9 * q) * S;
        ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.6, 0, a0, a0 + 2.2); ctx.stroke();
      }
      // 葉：らせんにまわりながら外へ
      n = ef.big ? 9 : 6;
      for (i = 0; i < n; i++) {
        an = ef.ang + i / n * Math.PI * 2 + q * 5; d = (4 + 13 * q) * S;
        var lx = Math.cos(an) * d, ly = Math.sin(an) * d * 0.7 - 6 * q;
        var flip = Math.sin(q * 14 + i) > 0;
        dot(lx, ly, 2, "#9be36a", p * 1.3);
        dot(lx + (flip ? 1 : -1), ly - 1, 1, "#e0ffb0", p * 1.3);
        dot(lx + (flip ? -1 : 1), ly + 1, 1, "#3f8a3a", p * 1.3);
      }
    } else if (ef.elem === "light") {
      glowDot(ctx, x, y, (5 + 9 * q) * S, "#ffffff", "#fff2a0", 0.8 * p * A);
      // 十字のきらめき：のびてから細くなる
      var L = (5 + 9 * Math.min(1, q * 2.5)) * S * (q < 0.6 ? 1 : 1 - (q - 0.6) * 1.5);
      for (i = -L; i <= L; i++) {
        var w = Math.abs(i) < L * 0.3 ? 2 : 1;
        dot(i, 0, w, Math.abs(i) < 2 ? "#ffffff" : "#fff2a0", p * 1.3); dot(0, i, w, Math.abs(i) < 2 ? "#ffffff" : "#fff2a0", p * 1.3);
      }
      // 光の粒：まるく広がる
      n = ef.big ? 10 : 6;
      for (i = 0; i < n; i++) {
        an = ef.ang + i / n * Math.PI * 2; d = (6 + 12 * q) * S;
        dot(Math.cos(an) * d, Math.sin(an) * d * 0.8, (i + Math.floor(q * 8)) % 2 ? 1 : 2, "#fff2a0", p * 1.2);
      }
    } else {   // dark
      // もや：まん中へうずを巻いてしぼむ
      glowDot(ctx, x, y, (10 - 4 * q) * S, "#2a1040", "#9a5ad0", 0.65 * p * A);
      n = ef.big ? 14 : 10;
      for (i = 0; i < n; i++) {
        an = ef.ang + i / n * Math.PI * 2 + q * 6; d = (14 - 10 * q) * S * (0.6 + 0.4 * r(i));
        dot(Math.cos(an) * d, Math.sin(an) * d * 0.75, 2, i % 3 ? "#9a5ad0" : "#140c1c", p * 1.2);
        dot(Math.cos(an - 0.3) * d * 1.1, Math.sin(an - 0.3) * d * 0.8, 1, "#c9a8ff", p);
      }
    }
    if (ef.big && q < 0.35) {   // 弱点：はじめに白く光る輪
      ctx.strokeStyle = rgba("#ffffff", (1 - q / 0.35) * 0.8); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, 6 + 30 * q, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // 最上級職の大技の見た目（2026-11-08）。描いたら true
  function drawTopEffect(ctx, ef, a, cam, p, q) {
    var x, y, i, an, R;
    if (ef.kind === "abyss") {   // アビスゲート：黒い球の扉が開き、ふちに紫のいなずまが走る
      x = ef.x - cam.x; y = ef.y - cam.y - 6;
      R = ef.r * Math.min(1, q / 0.25) * (q > 0.75 ? 1 - (q - 0.75) / 0.25 * 0.3 : 1);
      var al = q > 0.75 ? 1 - (q - 0.75) / 0.25 : 1;
      var g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, rgba("#000000", 0.9 * al)); g.addColorStop(0.7, rgba("#1a0a2a", 0.85 * al)); g.addColorStop(0.92, rgba("#6a2aa0", 0.7 * al)); g.addColorStop(1, rgba("#9a5ad0", 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba("#c9a8ff", 0.8 * al); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, R * 0.97, 0, Math.PI * 2); ctx.stroke();
      var fr = Math.floor((ef.max - ef.t) * 14);   // いなずまは、こまめに形が変わる
      for (i = 0; i < 16; i++) {   // 吸いこまれていく光の粒
        var ph2 = ((ef.max - ef.t) * 0.9 + i / 16) % 1, an2 = ef.seed + i * 2.4 + ph2 * 2.2, rr2 = R * 1.35 * (1 - ph2);
        glowDot(ctx, x + Math.cos(an2) * rr2, y + Math.sin(an2) * rr2 * 0.8, 3, "#e0c8ff", "#9a5ad0", 0.8 * al * ph2);
      }
      ctx.lineWidth = 1.5; ctx.lineCap = "round";
      for (i = 0; i < 7; i++) {
        var sd = ef.seed + i * 13.7 + fr * 3.1;
        an = (Math.sin(sd) * 0.5 + 0.5) * Math.PI * 2;
        var r0 = R * 0.25, r1 = R * (0.85 + 0.15 * Math.sin(sd * 2.3));
        ctx.strokeStyle = rgba(i % 2 ? "#e0c8ff" : "#b06aff", 0.9 * al);
        ctx.beginPath();
        for (var k = 0; k <= 5; k++) {
          var rr = r0 + (r1 - r0) * k / 5, jit = (k === 0 || k === 5) ? 0 : Math.sin(sd * (k + 1) * 4.7) * 0.22;
          var px = x + Math.cos(an + jit) * rr, py = y + Math.sin(an + jit) * rr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.lineCap = "butt";
      glowDot(ctx, x, y, R * 0.3, "#9a5ad0", "#2a1040", 0.5 * al);
      return true;
    }
    if (ef.kind === "lightfall") {   // アストラルレイン：ななめ上から落ちる光の矢（光のビーム）
      x = ef.x - cam.x; y = ef.y - cam.y;
      var fall = Math.min(1, q / 0.3);
      if (fall < 1) {
        var hx = x + 30 * (1 - fall), hy = y - 70 * (1 - fall);
        var tl = ctx.createLinearGradient(hx + 18, hy - 42, hx, hy);
        tl.addColorStop(0, "rgba(255,255,255,0)"); tl.addColorStop(1, "rgba(255,242,160,0.9)");
        ctx.strokeStyle = tl; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(hx + 18, hy - 42); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(hx + 6, hy - 14); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.lineCap = "butt";
        glowDot(ctx, hx, hy, 6, "#ffffff", "#fff2a0", 0.9);
      } else {
        var st = (q - 0.3) / 0.7;
        glowDot(ctx, x, y - 2, 4 + 8 * st, "#ffffff", "#fff2a0", 0.9 * (1 - st));
        ctx.strokeStyle = rgba("#fff2a0", 0.8 * (1 - st)); ctx.lineWidth = 1;
        ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, 4 + 10 * st, (4 + 10 * st) * 0.45, 0, 0, Math.PI * 2); else ctx.arc(x, y, 4 + 10 * st, 0, Math.PI * 2); ctx.stroke();
      }
      return true;
    }
    if (ef.kind === "pillar") {   // セイクレッド：ねらった敵のまわりに、空までのびる大きい光の柱（ドラゴンダイブの火柱も）
      x = ef.x - cam.x; y = ef.y - cam.y;
      var grow = Math.min(1, q / 0.12), W = ef.r * (q < 0.2 ? 1.1 : 0.3 + 0.8 * p * p), H = (ef.fire ? 110 : 150) * grow;
      var lg = ctx.createLinearGradient(x - W, 0, x + W, 0);
      lg.addColorStop(0, rgba(ef.color, 0)); lg.addColorStop(0.3, rgba(ef.color, 0.5 * p + 0.1)); lg.addColorStop(0.5, rgba("#ffffff", 0.95 * Math.min(1, p * 1.4)));
      lg.addColorStop(0.7, rgba(ef.color, 0.5 * p + 0.1)); lg.addColorStop(1, rgba(ef.color, 0));
      ctx.fillStyle = lg; ctx.fillRect(x - W, y - H, W * 2, H);
      ctx.fillStyle = rgba(ef.color, 0.45 * p);
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, ef.r, ef.r * 0.45, 0, 0, Math.PI * 2); else ctx.arc(x, y, ef.r, 0, Math.PI * 2); ctx.fill();
      var el = ef.max - ef.t;
      for (i = 0; i < (ef.fire ? 18 : 14); i++) {   // のぼる光の粒（火柱はゆらめく炎）
        var ph = (el * 1.2 + i / (ef.fire ? 18 : 14)) % 1;
        if (ef.fire) glowDot(ctx, x + Math.sin(i * 7.3 + el * 9) * W * 0.6, y - ph * H, 6 * (1 - ph) + 2, "#fff3c4", i % 2 ? "#ff5a1f" : "#ffb84a", 0.95 * Math.min(1, p * 1.5));
        else glowDot(ctx, x + Math.sin(i * 7.3) * ef.r * 0.7, y - ph * H, 3, "#ffffff", ef.color, Math.min(1, p * 1.6));
      }
      return true;
    }
    if (ef.kind === "holyspear") {   // 聖槍陣：地面にささった光の槍（上から落ちてささり、光って消える）
      x = ef.x - cam.x; y = ef.y - cam.y;
      var drop = Math.max(0, 1 - q * 6), sy = y - 26 - drop * 40;
      glowDot(ctx, x, y - 12, 14, "#ffffff", ef.color, 0.6 * p);
      ctx.strokeStyle = rgba("#ffffff", p); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x, sy + 30); ctx.stroke();
      ctx.fillStyle = rgba(ef.color, p);
      ctx.beginPath(); ctx.moveTo(x, sy - 7); ctx.lineTo(x - 3, sy); ctx.lineTo(x + 3, sy); ctx.closePath(); ctx.fill();
      ctx.fillRect(Math.round(x) - 4, Math.round(sy) + 6, 8, 2);
      return true;
    }
    if (ef.kind === "lightring") {   // ディバインエンド：自分のまわりに広がる光の輪
      x = ef.x - cam.x; y = ef.y - cam.y; R = ef.r * Math.sqrt(q);
      glowDot(ctx, x, y - 6, 18 + 10 * q, "#ffffff", ef.color, 0.8 * p);
      ctx.strokeStyle = rgba("#ffffff", 0.95 * p); ctx.lineWidth = 3;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, R, R * 0.55, 0, 0, Math.PI * 2); else ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba(ef.color, 0.8 * p); ctx.lineWidth = 6;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, R * 0.92, R * 0.5, 0, 0, Math.PI * 2); else ctx.arc(x, y, R * 0.92, 0, Math.PI * 2); ctx.stroke();
      for (i = 0; i < 12; i++) { an = i / 12 * Math.PI * 2; glowDot(ctx, x + Math.cos(an) * R, y + Math.sin(an) * R * 0.55, 4, "#ffffff", ef.color, p); }
      return true;
    }
    if (ef.kind === "jump") {   // ドラゴンダイブ：足もとのかげと、空へのぼる光の線
      x = ef.x - cam.x; y = ef.y - cam.y;
      ctx.fillStyle = rgba("#000000", 0.35 * p);
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y + 10, 8 * p + 2, 3 * p + 1, 0, 0, Math.PI * 2); else ctx.arc(x, y + 10, 6, 0, Math.PI * 2); ctx.fill();
      var top = y - 10 - (y + 10) * q;   // 画面の上まで光がのびる（2026-11-22 保護者）
      var jg = ctx.createLinearGradient(0, top, 0, y);
      jg.addColorStop(0, rgba("#ffffff", 0.9)); jg.addColorStop(1, rgba(ef.color, 0));
      ctx.fillStyle = jg; ctx.fillRect(x - 3, top, 6, y - top);
      glowDot(ctx, x, top, 9, "#ffffff", ef.color, 0.9);
      return true;
    }
    if (ef.kind === "dive") {   // ドラゴンダイブ：空から落ちてくる光
      x = ef.x - cam.x; y = ef.y - cam.y;
      var dh = Math.max(110, y + 10);   // 画面の上から落ちてくる（2026-11-22 保護者）
      var dg = ctx.createLinearGradient(0, y - dh, 0, y);
      dg.addColorStop(0, rgba(ef.color, 0.35 * p)); dg.addColorStop(1, rgba("#ffffff", 0.95 * p));
      ctx.fillStyle = dg; ctx.fillRect(x - 5 * p - 1, y - dh, 10 * p + 2, dh);
      glowDot(ctx, x, y - 4, 16, "#ffffff", ef.color, p);
      return true;
    }
    if (ef.kind === "shock") {   // ドラゴンダイブの着地：広がる衝撃の輪
      x = ef.x - cam.x; y = ef.y - cam.y; R = ef.r * (0.3 + 0.9 * Math.sqrt(q));
      glowDot(ctx, x, y - 4, R * 0.8, "#ffffff", ef.color, 0.7 * p);
      ctx.strokeStyle = rgba("#ffffff", 0.9 * p); ctx.lineWidth = 2.5;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, R, R * 0.55, 0, 0, Math.PI * 2); else ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba(ef.color, 0.8 * p); ctx.lineWidth = 1.5;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, R * 1.2, R * 0.66, 0, 0, Math.PI * 2); else ctx.arc(x, y, R * 1.2, 0, Math.PI * 2); ctx.stroke();
      return true;
    }
    if (ef.kind === "clock") {   // クロノフォール：時計の文字ばんが広がり、針が速く回る
      x = a.x - cam.x; y = a.y - cam.y - 6; R = 20 + 60 * Math.min(1, q / 0.3);
      var ca = q < 0.8 ? 1 : (1 - q) / 0.2;
      ctx.strokeStyle = rgba("#9fe0ff", 0.7 * ca); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba("#ffffff", 0.35 * ca); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, R * 0.82, 0, Math.PI * 2); ctx.stroke();
      for (i = 0; i < 12; i++) {
        an = i / 12 * Math.PI * 2;
        ctx.strokeStyle = rgba("#ffffff", 0.7 * ca); ctx.lineWidth = i % 3 ? 1 : 2;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * R * 0.86, y + Math.sin(an) * R * 0.86); ctx.lineTo(x + Math.cos(an) * R * 0.97, y + Math.sin(an) * R * 0.97); ctx.stroke();
      }
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba("#ffffff", 0.85 * ca); ctx.lineWidth = 2;
      an = -Math.PI / 2 + q * Math.PI * 8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * R * 0.75, y + Math.sin(an) * R * 0.75); ctx.stroke();
      an = -Math.PI / 2 + q * Math.PI * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * R * 0.5, y + Math.sin(an) * R * 0.5); ctx.stroke();
      ctx.lineCap = "butt";
      glowDot(ctx, x, y, R * 0.5, "#ffffff", "#5aa9ff", 0.25 * ca);
      return true;
    }
    if (ef.kind === "dust") {   // ダイヤモンドダスト（2026-11-16）：広いところに、きらきら光る氷のつぶが降る
      x = ef.x - cam.x; y = ef.y - cam.y;
      // 2026-11-24 保護者「エフェクトが無いように見える」：青白い冷気が広がり、雪の結晶（十字）がたくさん舞う
      glowDot(ctx, x, y - 4, ef.r * (0.6 + 0.4 * q), "#ffffff", "#8ad8ff", 0.45 * p);
      var R2 = ef.r * Math.min(1, q * 2.5);
      ctx.strokeStyle = rgba("#e8f8ff", 0.8 * p); ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y, R2, R2 * 0.55, 0, 0, Math.PI * 2); else ctx.arc(x, y, R2, 0, Math.PI * 2); ctx.stroke();
      for (i = 0; i < 90; i++) {
        var rx = Math.sin(ef.seed + i * 12.99) * 0.5 + 0.5, ry = Math.sin(ef.seed + i * 78.23) * 0.5 + 0.5;
        var fx2 = x + (rx - 0.5) * ef.r * 2 * Math.min(1, q * 2.5), fall = ((q * 1.2 + ry) % 1), fy2 = y - ef.r * 0.7 + (ry - 0.5) * ef.r * 1.1 + fall * 36;
        var tw = 0.55 + 0.45 * Math.sin(q * 30 + i), col = rgba(i % 3 ? "#ffffff" : "#8ad8ff", p * tw), sz = i % 5 === 0 ? 3 : i % 2 ? 2 : 1;
        ctx.fillStyle = col;
        var fxr = Math.round(fx2), fyr = Math.round(fy2);
        ctx.fillRect(fxr - sz, fyr, sz * 2 + 1, 1); ctx.fillRect(fxr, fyr - sz, 1, sz * 2 + 1);   // 十字の雪の結晶
      }
      return true;
    }
    if (ef.kind === "guardpose") {   // 斬り返し：構えているあいだ、前に金色の盾、体のまわりに回る光（2026-11-24 大きく）
      x = a.x - cam.x; y = a.y - cam.y - 6;
      var pulse = 0.6 + 0.4 * Math.sin(q * 30);
      glowDot(ctx, x, y, 24, "#ffffff", ef.color, 0.35 * pulse);
      ctx.strokeStyle = rgba(ef.color, 0.9 * pulse); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
      for (i = 0; i < 4; i++) { an = q * 14 + i * Math.PI / 2; glowDot(ctx, x + Math.cos(an) * 16, y + Math.sin(an) * 16, 4, "#ffffff", ef.color, pulse); }
      var gx = x + a.face.x * 11, gy = y + a.face.y * 8;   // 前に構えた盾
      ctx.fillStyle = rgba(ef.color, 0.55 * pulse);
      ctx.beginPath(); ctx.moveTo(gx - 5, gy - 6); ctx.lineTo(gx + 5, gy - 6); ctx.lineTo(gx + 5, gy + 2); ctx.lineTo(gx, gy + 7); ctx.lineTo(gx - 5, gy + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba("#ffffff", 0.9 * pulse); ctx.lineWidth = 1; ctx.stroke();
      return true;
    }
    if (ef.kind === "xslash") {   // クロスブレイク：金色の X。1本目、少しおくれて2本目がのび、光って消える
      x = ef.x - cam.x; y = ef.y - cam.y;
      var r0 = ef.r;
      [[0, -1], [0.3, 1]].forEach(function (s2) {
        var k2 = Math.max(0, Math.min(1, (q - s2[0]) / 0.25)); if (k2 <= 0) return;
        var fade = q > 0.6 ? (1 - q) / 0.4 : 1;
        ctx.strokeStyle = rgba(ef.color, 0.9 * fade); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - r0 * s2[1], y - r0); ctx.lineTo(x - r0 * s2[1] + 2 * r0 * s2[1] * k2, y - r0 + 2 * r0 * k2); ctx.stroke();
        ctx.strokeStyle = rgba("#ffffff", fade); ctx.lineWidth = 1.5; ctx.stroke();
      });
      if (q > 0.3) glowDot(ctx, x, y, 16, "#ffffff", ef.color, 0.6 * p);
      return true;
    }
    if (ef.kind === "timefreeze") {   // タイムストップ（2026-11-16）：止まっているあいだ、止まった敵に青白い時計の輪
      Enemies.hostile().forEach(function (e) {
        if (!e.status || !e.status.stop) return;
        var ex = e.x - cam.x, ey = e.y - cam.y - 8;
        ctx.strokeStyle = rgba("#c8b0ff", 0.8); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(ex, ey, e.r + 6, 0, Math.PI * 2); ctx.stroke();
        var hand = -Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(hand) * (e.r + 3), ey + Math.sin(hand) * (e.r + 3)); ctx.stroke();
      });
      return true;
    }
    return false;
  }

  function drawEffect(ctx, ef, a, cam) {
    if (ef.e) a = ef.e;   // ef.e：闘技場の相手（キャラのかわりに、その相手の場所・向きで描く。2026-11-01）
    var p = ef.t / ef.max, q = 1 - p;   // p：のこり、q：すすみぐあい
    if (drawTopEffect(ctx, ef, a, cam, p, q)) return;
    if (ef.kind === "swirl") {   // 火遁の術・ファイアストーム・リーフストーム：まわりを回るうず
      var wx = ef.x - cam.x, wy = ef.y - cam.y - 3, wr = ef.r * (0.4 + 0.6 * Math.min(1, q * 2.2));
      var col = ef.look === "leaf" ? "#9be36a" : "#ff8a3d", col2 = ef.look === "leaf" ? "#e0ffb0" : "#fff3c4";
      var bg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      bg.addColorStop(0, rgba(col, 0.05)); bg.addColorStop(0.75, rgba(col, 0.3 * p)); bg.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill();
      var n = ef.look === "firestorm" ? 18 : 14;
      for (var i = 0; i < n; i++) {
        var an = ef.seed + i / n * Math.PI * 2 + q * (ef.look === "firestorm" ? 9 : 7), rr = wr * (0.45 + 0.5 * ((i * 5) % 7) / 7);
        var px = wx + Math.cos(an) * rr, py = wy + Math.sin(an) * rr * 0.75;
        if (ef.look === "leaf") {   // 葉の刃
          ctx.save(); ctx.translate(px, py); ctx.rotate(an + Math.PI / 2);
          ctx.fillStyle = rgba(i % 2 ? "#6fd08c" : "#b8f08a", p);
          ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(2.5, 0, 0, 4); ctx.quadraticCurveTo(-2.5, 0, 0, -4); ctx.fill();
          ctx.restore();
        } else {
          glowDot(ctx, px, py - Math.sin(q * Math.PI) * 4, 5 + (i % 3), col2, col, 0.8 * p);
        }
      }
      return;
    }
    if (ef.kind === "crossflash") {   // グランドクロスのため：キャラの前に光の十字が広がる
      var cx2 = a.x - cam.x + a.face.x * 8, cy2 = a.y - cam.y - 6 + a.face.y * 6, s2 = 4 + 10 * Math.min(1, q * 1.6);
      glowDot(ctx, cx2, cy2, s2 * 1.8, "#ffffff", ef.color, 0.7);
      ctx.fillStyle = rgba("#ffffff", 0.95);
      ctx.fillRect(cx2 - 1.5, cy2 - s2, 3, s2 * 2); ctx.fillRect(cx2 - s2 * 0.7, cy2 - s2 * 0.35, s2 * 1.4, 3);
      return;
    }
    if (ef.kind === "beam") {   // グランドクロス：前へのびる太い光のビーム（出たときがいちばん太く、だんだん細くなって消える）
      var bx = ef.x - cam.x, by = ef.y - cam.y, grow = Math.min(1, q / (ef.grow || 0.12)), L = ef.len * grow, W = ef.w * (q < 0.15 ? 1.15 : p * 1.1);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(ef.ang);
      var lg = ctx.createLinearGradient(0, -W, 0, W);
      lg.addColorStop(0, rgba(ef.color, 0)); lg.addColorStop(0.3, rgba(ef.color, 0.55)); lg.addColorStop(0.5, rgba("#ffffff", 0.95));
      lg.addColorStop(0.7, rgba(ef.color, 0.55)); lg.addColorStop(1, rgba(ef.color, 0));
      ctx.fillStyle = lg; ctx.fillRect(4, -W, L, W * 2);
      ctx.fillStyle = rgba("#ffffff", Math.min(1, p * 1.5)); ctx.fillRect(4, -W * 0.18, L, W * 0.36);   // まんなかの白い芯
      glowDot(ctx, 6, 0, W * 1.4, "#ffffff", ef.color, 0.8 * p);   // 出口の光
      glowDot(ctx, 4 + L, 0, W, "#ffffff", ef.color, 0.6 * p);     // 先の光
      for (var bp = 0; bp < 8; bp++) {   // 流れる光の粒
        var ph = (q * 3 + bp / 8) % 1;
        glowDot(ctx, 4 + L * ph, Math.sin(bp * 5.1) * W * 0.7, 2.5, "#ffffff", ef.color, 0.8 * p);
      }
      ctx.restore();
      return;
    }
    if (ef.kind === "meteor") {   // メテオ：ななめ上から落ちてくる、燃える岩
      var mx = ef.x - cam.x, my = ef.y - cam.y, fall = Math.min(1, q / 0.4);
      if (fall < 1) {
        var hx = mx + 40 * (1 - fall), hy = my - 70 * (1 - fall);
        for (var k = 1; k <= 5; k++) glowDot(ctx, hx + k * 5, hy - k * 9, 7 - k, "#fff3c4", "#ff5a1f", 0.5 * (1 - k / 6));
        glowDot(ctx, hx, hy, 10, "#ffffff", "#ff6a1f", 0.9);
        ctx.fillStyle = "#5a3d22"; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = rgba("#ff8a3d", 0.6 * (1 - fall * 0.5) * p); ctx.lineWidth = 1;
      ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(mx, my, 10, 5, 0, 0, Math.PI * 2); else ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.stroke();
      return;
    }
    if (ef.kind === "ring") {   // 矢の雨のねらう場所：地面のうすい輪
      ctx.strokeStyle = rgba(ef.color, 0.5 * Math.min(1, p * 3)); ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(ef.x - cam.x, ef.y - cam.y, ef.r, ef.r * 0.6, 0, 0, Math.PI * 2); else ctx.arc(ef.x - cam.x, ef.y - cam.y, ef.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ef.kind === "arrowfall") {   // 矢の雨：空から落ちてきて刺さる
      var fx0 = ef.x - cam.x, fy0 = ef.y - cam.y, fall = Math.min(1, q / 0.27);
      if (fall < 1) {
        var yy = fy0 - 50 * (1 - fall);
        var tl = ctx.createLinearGradient(0, yy - 26, 0, yy);   // 落ちてくる光の尾
        tl.addColorStop(0, "rgba(255,255,255,0)"); tl.addColorStop(1, "rgba(255,246,220,0.7)");
        ctx.fillStyle = tl; ctx.fillRect(fx0 - 1.5, yy - 26, 3, 26);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx0 + 1, yy - 12); ctx.lineTo(fx0, yy); ctx.stroke();
        glowDot(ctx, fx0, yy, 5, "#ffffff", "#ffe7a0", 0.7);
      } else {
        var st = (q - 0.27) / 0.73;   // 刺さった矢と、土けむり
        ctx.strokeStyle = rgba("#ffffff", 1 - st); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx0 + 1, fy0 - 8); ctx.lineTo(fx0, fy0); ctx.stroke();
        for (var dd0 = 0; dd0 < 4; dd0++) glowDot(ctx, fx0 + (dd0 - 1.5) * 3 * (1 + st * 2), fy0 - st * 3, 3, "#d8c8a0", "#8a6840", 0.6 * (1 - st));
      }
    } else if (ef.kind === "spin") {   // 回転ぎり・足ばらい：自分のまわりを一回転する光
      var spx = a.x - cam.x, spy = a.y - cam.y + (ef.low ? 3 : -3);
      drawSlash(ctx, spx, spy, a.face, Math.PI, ef.r - 4, ef.color, q / 0.85, ef.flip);
      if (ef.low) for (var du = 0; du < 6; du++) {   // 足もとの土けむり
        var an0 = du / 6 * Math.PI * 2 + q * 4;
        glowDot(ctx, spx + Math.cos(an0) * ef.r * 0.8, spy + 2 + Math.sin(an0) * ef.r * 0.4, 4, "#e8d8b0", "#8a6840", 0.5 * p);
      }
    } else if (ef.kind === "smash") {   // かぶと割り：上からたたきつける光と、地面の衝撃
      var smx = ef.x - cam.x, smy = ef.y - cam.y;
      if (q < 0.25) {
        var dk = q / 0.25, top = smy - 34 + 30 * dk;
        var lg = ctx.createLinearGradient(0, smy - 34, 0, top + 4);
        lg.addColorStop(0, rgba("#ffe7a0", 0)); lg.addColorStop(1, rgba("#ffffff", 0.95));
        ctx.fillStyle = lg; ctx.fillRect(smx - 2, smy - 34, 4, top + 4 - (smy - 34));
      } else {
        var sk = (q - 0.25) / 0.75;
        glowDot(ctx, smx, smy, 8 + 6 * (1 - sk), "#ffffff", "#ffb84a", 0.9 * (1 - sk));
        ctx.strokeStyle = rgba("#ffe7a0", 0.8 * (1 - sk)); ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.ellipse) ctx.ellipse(smx, smy + 2, 4 + 18 * sk, 2 + 8 * sk, 0, 0, Math.PI * 2); else ctx.arc(smx, smy + 2, 4 + 18 * sk, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = rgba("#ffffff", 1 - sk); ctx.lineWidth = 1.5; ctx.lineCap = "round";
        for (var rr = 0; rr < 6; rr++) {
          var an4 = -Math.PI / 2 + (rr - 2.5) * 0.45, r0 = 4 + 6 * sk, r1 = r0 + 7;
          ctx.beginPath(); ctx.moveTo(smx + Math.cos(an4) * r0, smy + Math.sin(an4) * r0); ctx.lineTo(smx + Math.cos(an4) * r1, smy + Math.sin(an4) * r1); ctx.stroke();
        }
        ctx.lineCap = "butt";
      }
    } else if (ef.kind === "crack") {   // 大地斬り：地面に走る光の割れめ
      var cx0 = ef.x - cam.x, cy0 = ef.y - cam.y + 2, grow = Math.min(1, q / 0.35), fade2 = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
      ef.lines.forEach(function (ln) {
        var ca = Math.cos(ln.ang), sa = Math.sin(ln.ang), upto = Math.max(1, Math.round((ln.pts.length - 1) * grow));
        [[4, rgba("#ff8a3d", 0.35 * fade2)], [1.5, rgba("#fff3c4", 0.95 * fade2)]].forEach(function (pen) {
          ctx.strokeStyle = pen[1]; ctx.lineWidth = pen[0]; ctx.lineJoin = "round";
          ctx.beginPath();
          for (var i = 0; i <= upto; i++) {
            var pt = ln.pts[i], px2 = cx0 + ca * pt.d - sa * pt.o, py2 = cy0 + sa * pt.d * 0.8 + ca * pt.o;
            if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
          }
          ctx.stroke();
        });
        var end = ln.pts[upto];
        glowDot(ctx, cx0 + ca * end.d, cy0 + sa * end.d * 0.8, 7, "#ffe7a0", "#8a6840", 0.6 * fade2);
      });
      ctx.lineJoin = "miter";
    } else if (ef.kind === "tidal") {   // タイダルウェーブ：まわりに広がる水の波としぶき
      var tx = ef.x - cam.x, ty = ef.y - cam.y - 2, tr = ef.r * (0.25 + 0.85 * Math.sqrt(q));
      var tg2 = ctx.createRadialGradient(tx, ty, tr * 0.6, tx, ty, tr);
      tg2.addColorStop(0, rgba("#5aa9ff", 0)); tg2.addColorStop(0.7, rgba("#5aa9ff", 0.4 * p + 0.1)); tg2.addColorStop(0.92, rgba("#cfe8ff", 0.7 * p)); tg2.addColorStop(1, rgba("#5aa9ff", 0));
      ctx.fillStyle = tg2; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba("#ffffff", 0.75 * p); ctx.lineWidth = 1.5;   // 波がしら（ゆれる白い線）
      ctx.beginPath();
      for (var w2 = 0; w2 <= 36; w2++) {
        var an5 = w2 / 36 * Math.PI * 2, rw = tr * 0.9 + Math.sin(an5 * 8 + ef.seed + q * 10) * 2;
        if (w2 === 0) ctx.moveTo(tx + Math.cos(an5) * rw, ty + Math.sin(an5) * rw); else ctx.lineTo(tx + Math.cos(an5) * rw, ty + Math.sin(an5) * rw);
      }
      ctx.stroke();
      for (var sp2 = 0; sp2 < 14; sp2++) {   // しぶき
        var an6 = sp2 / 14 * Math.PI * 2 + ef.seed, rs = tr + 3 + 6 * q * ((sp2 * 7) % 5) / 5;
        glowDot(ctx, tx + Math.cos(an6) * rs, ty + Math.sin(an6) * rs - 4 * Math.sin(q * Math.PI), 2.5, "#ffffff", "#9fd0ff", 0.8 * p);
      }
    } else if (ef.kind === "boom") {   // 爆発：はじける火の玉と、広がる輪と、火花
      var ox = ef.x - cam.x, oy = ef.y - cam.y, orr = ef.r * (0.4 + 0.8 * Math.sqrt(q));
      glowDot(ctx, ox, oy, orr, "#fff3c4", "#ff6a1f", 0.85 * p);
      ctx.strokeStyle = rgba("#ffe7a0", 0.8 * p); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox, oy, orr * 1.05, 0, Math.PI * 2); ctx.stroke();
      for (var bs = 0; bs < 10; bs++) {
        var ab = bs / 10 * Math.PI * 2 + ef.r, db = orr * (0.8 + 0.6 * q);
        glowDot(ctx, ox + Math.cos(ab) * db, oy + Math.sin(ab) * db, 2.5, "#ffffff", "#ffb84a", p);
      }
    } else if (ef.kind === "punch") {   // 拳（2026-10-22）：前に打ちこむ衝撃。光の玉がはじけて、短い線が外へ飛ぶ
      var pq = 1 - ef.t / ef.max, side = (ef.flip ? 1 : -1) * 3;
      var nx2 = -a.face.y, ny2 = a.face.x, rr2 = (ef.reach || 14) * 0.75 + 4;
      var hx = a.x - cam.x + a.face.x * rr2 + nx2 * side, hy = a.y - cam.y - 4 + a.face.y * rr2 + ny2 * side;
      var big = ef.big ? 1.5 : 1, fadeP = pq < 0.3 ? 1 : 1 - (pq - 0.3) / 0.7;
      glowDot(ctx, hx, hy, (7 + 8 * Math.min(1, pq * 3)) * big, "#ffffff", ef.color, fadeP);
      glowDot(ctx, hx, hy, 4 * big, "#ffffff", "#ffffff", 0.8 * fadeP);
      ctx.strokeStyle = rgba("#ffffff", 0.6 * fadeP); ctx.lineWidth = 1.5;   // 広がる衝撃の輪
      ctx.beginPath(); ctx.arc(hx, hy, (5 + 12 * pq) * big, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = rgba(ef.color, fadeP); ctx.lineWidth = 2; ctx.lineCap = "round";
      for (var pl = 0; pl < 5; pl++) {
        var pa = Math.atan2(a.face.y, a.face.x) + (pl - 2) * 0.55, r0 = (6 + 7 * pq) * big, r1 = r0 + 6 * big;
        ctx.beginPath(); ctx.moveTo(hx + Math.cos(pa) * r0, hy + Math.sin(pa) * r0); ctx.lineTo(hx + Math.cos(pa) * r1, hy + Math.sin(pa) * r1); ctx.stroke();
      }
      ctx.lineCap = "butt";
    } else if (ef.kind === "lance") {   // いなずま突き・グランドチャージ：前へ一直線にのびる光
      var lx = a.x - cam.x, ly = a.y - cam.y - 4, la = Math.atan2(a.face.y, a.face.x), lr = (ef.reach + 6) * Math.min(1, q * 2.5);
      var nx4 = -Math.sin(la), ny4 = Math.cos(la), w4 = (ef.thin ? 1.6 : 3) * p;
      ctx.fillStyle = rgba(ef.color || "#e8f4ff", 0.85 * p);
      ctx.beginPath();
      ctx.moveTo(lx + nx4 * w4, ly + ny4 * w4); ctx.lineTo(lx + Math.cos(la) * lr, ly + Math.sin(la) * lr); ctx.lineTo(lx - nx4 * w4, ly - ny4 * w4);
      ctx.closePath(); ctx.fill();
      glowDot(ctx, lx + Math.cos(la) * lr, ly + Math.sin(la) * lr, 6, "#ffffff", "#a8d8ff", 0.9 * p);
    } else if (ef.kind === "trail") {   // とっしん：通ったあとに残る残像と、出だしの土けむり
      var ddx = ef.x1 - ef.x0, ddy = ef.y1 - ef.y0, dl = Math.sqrt(ddx * ddx + ddy * ddy) || 1, nx3 = -ddy / dl, ny3 = ddx / dl;
      for (var g3 = 0; g3 < 4; g3++) {
        var k3 = g3 / 4, gx3 = ef.x0 + ddx * k3 - cam.x, gy3 = ef.y0 + ddy * k3 - cam.y - 6;
        glowDot(ctx, gx3, gy3, 9, "#ffffff", "#a8d8ff", 0.6 * p * (0.4 + k3));
      }
      ctx.strokeStyle = rgba("#ffffff", 0.8 * p); ctx.lineWidth = 1.5; ctx.lineCap = "round";   // 走ったあとの白い線
      [-5, 0, 5].forEach(function (o, i) {
        var s0 = 0.15 + i * 0.1 + q * 0.4;
        ctx.beginPath();
        ctx.moveTo(ef.x0 + ddx * s0 + nx3 * o - cam.x, ef.y0 + ddy * s0 + ny3 * o - cam.y - 6);
        ctx.lineTo(ef.x0 + ddx * 0.95 + nx3 * o - cam.x, ef.y0 + ddy * 0.95 + ny3 * o - cam.y - 6);
        ctx.stroke();
      });
      ctx.lineCap = "butt";
      for (var d3 = 0; d3 < 4; d3++) glowDot(ctx, ef.x0 - cam.x + (d3 - 1.5) * 4 * (1 + q), ef.y0 - cam.y + 4 - q * 4, 4, "#e8d8b0", "#8a6840", 0.5 * p);
    } else if (ef.kind === "wave") {   // まわりの敵に：広がる光の輪（魔法は、ただよう光の粒も）
      var x = ef.x - cam.x, y = ef.y - cam.y - 3, r = ef.r * (0.35 + 0.75 * Math.sqrt(q));
      var g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
      g.addColorStop(0, rgba(ef.color, 0)); g.addColorStop(0.75, rgba(ef.color, 0.45 * p + 0.1)); g.addColorStop(1, rgba(ef.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba("#ffffff", 0.6 * p); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, r * 0.93, 0, Math.PI * 2); ctx.stroke();
      if (ef.magic) {
        for (var i = 0; i < 10; i++) {
          var an = i / 10 * Math.PI * 2 + ef.seed, dd = r * (0.5 + 0.45 * ((i * 37) % 10) / 10);
          glowDot(ctx, x + Math.cos(an) * dd, y + Math.sin(an) * dd - q * 6, 3, "#ffffff", ef.color, 0.6 * p);
        }
      }
    } else if (ef.kind === "elem") {   // 属性の当たり（2026-10-27）
      drawElemHit(ctx, ef, cam, p, q);
    } else if (ef.kind === "spark") {   // 物理の当たり：白い火花
      var sx = ef.x - cam.x, sy = ef.y - cam.y, len = 3 + 6 * q;
      ctx.strokeStyle = rgba("#ffffff", p); ctx.lineWidth = 1.5; ctx.lineCap = "round";
      for (var k = 0; k < 4; k++) {
        var an2 = ef.ang + k * Math.PI / 2, i0 = 2 + 4 * q;
        ctx.beginPath(); ctx.moveTo(sx + Math.cos(an2) * i0, sy + Math.sin(an2) * i0); ctx.lineTo(sx + Math.cos(an2) * (i0 + len), sy + Math.sin(an2) * (i0 + len)); ctx.stroke();
      }
      glowDot(ctx, sx, sy, 6 * p + 2, "#ffffff", ef.color, 0.8 * p);
      ctx.lineCap = "butt";
    } else if (ef.kind === "burst") {   // 魔法の当たり：はじける光
      var bx = ef.x - cam.x, by = ef.y - cam.y;
      glowDot(ctx, bx, by, 6 + 10 * q, "#ffffff", ef.color, 0.8 * p);
      for (var m = 0; m < 6; m++) {
        var an3 = ef.ang + m / 6 * Math.PI * 2, d3 = 4 + 10 * q;
        glowDot(ctx, bx + Math.cos(an3) * d3, by + Math.sin(an3) * d3, 2, "#ffffff", ef.color, p);
      }
    } else if (ef.kind === "glow") {   // 回復・強くなる：やわらかい光と、のぼっていく光の粒
      var gx = a.x - cam.x, gy = a.y - cam.y - 6;
      glowDot(ctx, gx, gy, 22, "#ffffff", ef.color, 0.55 * p);
      ctx.strokeStyle = rgba(ef.color, 0.7 * p); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse ? ctx.ellipse(gx, gy + 12, 12 + 6 * q, 4 + 2 * q, 0, 0, Math.PI * 2) : ctx.arc(gx, gy + 12, 12, 0, Math.PI * 2); ctx.stroke();
      for (var n = 0; n < 10; n++) {
        var ph = (q * 1.4 + n / 10) % 1, ox = Math.sin(n * 2.4) * 11;
        glowDot(ctx, gx + ox, gy + 12 - ph * 28, 3.5, "#ffffff", ef.color, Math.min(1, (1 - ph) * 1.3) * p);
      }
    } else if (ef.kind === "charge") {   // ためる・狙う（今のまま）
      ctx.globalAlpha = Math.max(0, p);
      ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(a.x - cam.x, a.y - cam.y - 4, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p)); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // 斬る・たたく：振った方向へ流れる、三日月の光（core.js から呼ぶ）。k：振りのすすみぐあい 0〜1
  function drawSlash(ctx, px, py, face, arc, reach, color, k, flip) {
    var ang = Math.atan2(face.y, face.x);
    var dir = flip ? -1 : 1, from = ang - dir * arc, sweep = 2 * arc * Math.min(1, k * 1.35);
    var fade = 1 - Math.max(0, (k - 0.6) / 0.4);
    var R = reach + 4, N = 14;
    function band(rOut, rInK, alK, col) {
      for (var i = 0; i < N; i++) {
        var t0 = i / N, t1 = (i + 1) / N;
        var a0 = from + dir * sweep * t0, a1 = from + dir * sweep * t1;
        var al = Math.pow(t1, 1.4) * fade * alK;   // 振りの先ほど明るい
        var rIn = rOut * (rInK - 0.3 * t1);         // 振りの先ほど太い
        ctx.fillStyle = rgba(col, al);
        ctx.beginPath();
        ctx.arc(px, py, rOut, Math.min(a0, a1), Math.max(a0, a1) + 0.01);
        ctx.arc(px, py, rIn, Math.max(a0, a1) + 0.01, Math.min(a0, a1), true);
        ctx.closePath(); ctx.fill();
      }
    }
    band(R + 2, 0.72, 0.35, color === "#ffffff" ? "#a8d8ff" : color);   // まわりのうすい光
    band(R, 0.7, 0.85, color);                                           // 本体
    // ふちの白い線（振りの先のほう）
    ctx.strokeStyle = rgba("#ffffff", fade); ctx.lineWidth = 2; ctx.lineCap = "round";
    var e0 = from + dir * sweep * 0.45, e1 = from + dir * sweep;
    ctx.beginPath(); ctx.arc(px, py, R - 0.5, Math.min(e0, e1), Math.max(e0, e1)); ctx.stroke();
    ctx.lineCap = "butt";
  }

  return { airLift: airLift, hooks: hooks, targetFor: targetFor, normalAttack: normalAttack, useSkill: useSkill, update: update, draw: draw, clear: clear, sanctCut: sanctCut, counterHit: counterHit, drawSlash: drawSlash, drawElemHit: drawElemHit, glowDot: glowDot, mpCost: mpCost, drawCastBack: drawCastBack,
           drawShot: drawShot, drawZone: drawZone, addEffect: addEffect, crackLines: crackLines, showSummon: showSummon, SUMMON: SUMMON };
})();
