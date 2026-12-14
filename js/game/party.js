// パーティ：3人のキャラ、切りかえ、HP・MP、強くする効果（バフ）、状態異常。
// 画面に出ているのは選んだ1人だけ。位置や向きは actor（1つ）をみんなで使う。
// 状態異常の時間は、画面に出ているあいだだけ進む（切りかえても治らない）。
var Party = (function () {
  var SWITCH_CD = 3;   // 切りかえたあと、もう一度切りかえられるまでの秒
  var MP_REGEN = 0; // MP は自然に回復しない（2026-10-18 決定。MP回復薬で回復する。前は 1秒に上限の 1%）

  var members = [];
  var active = 0;
  var switchCd = 0;
  // 大事なもの（不死鳥の羽・世界蛇のうろこ・大地のめぐみ）の待ち時間（のこり秒）。2026-12-01 は「1つの階で1回」だったが、
  //   2026-12-14 保護者「回復は必須なので、お宝の回復の制限をなくしたい」：待ち時間 KEY_CD 秒で何度でも使える（なくならない）
  var KEY_CD = 60;
  var keyUsed = {};
  var actor = {
    x: 0, y: 0, r: 6, face: { x: 1, y: 0 }, walk: 0,
    wait: 0, swing: 0, swingArc: 1, swingReach: 18, swingColor: "#fff",
    inv: 0, busy: 0 // busy：ためている・踏みこんでいるあいだは動けない
  };

  function makeChar(name, job, weapon, level, skills, hero) {
    var c = { name: name, job: job, weapon: weapon, level: level || 1, skills: skills || [null, null, null], hero: hero || null, face: hero ? hero.face : 0 };
    c.ct = {}; c.used = {}; c.buffs = []; c.regens = []; c.status = {}; c.down = false;
    recalc(c);
    c.hp = c.stats.hp; c.mp = c.stats.mp;
    return c;
  }

  // 拠点の仲間（GameState の hero）から、冒険に出るキャラを作る。武器は、装備のしくみ（段階5-2）ができるまでは、職業のはじめの武器
  function fromHero(h) {
    var c = makeChar(h.name, h.job, GameState.heroWeaponType(h), h.level, h.set.slice(), h);
    // スキルセットの切りかえ（2026-10-22）：セットB と、いまどちらを使っているか（0＝A・1＝B）
    c.setsOn = !!h.setsOpen; c.skillsB = (h.setB || [null, null, null]).slice(); c.page = 0;
    return c;
  }

  // 職業・武器・レベルから能力を計算しなおす。hero があれば、その能力（職業を変えながら育った値）を使う
  function recalc(c) {
    var J = GameData.JOBS[c.job];
    c.base = c.hero ? c.hero.base : GameData.baseStats(c.job, c.level);
    // 拠点の仲間なら、装備（武器・防具・バフ・デバフ・強化）をふくめた能力
    c.stats = c.hero ? GameState.heroStats(c.hero) : GameData.combatStats(c.base, GameData.WEAPONS[c.weapon], GameData.STARTER_ARMORS[J.armor], c.level);
  }

  // バフをふくめた値。stat：patk/pdef/matk/mdef/crit/wait（wait は倍率）
  function eff(c, stat) {
    var add = 0;
    c.buffs.forEach(function (b) { if (b.stat === stat) add += b.pct; });
    if (stat === "wait") return Math.max(0.3, (1 + add) * (c.stats.waitMul || 1)); // waitMul：パッシブ「身軽」
    if (stat === "crit") return c.stats.crit + add;
    if (stat === "evade") return Math.max(0, add + (c.stats.dodge || 0));   // 身躱しの術・先読み（2026-11-16）：よける確率
    if (stat === "cut" || stat === "speed") return add;   // ファランクス・聖槍陣（受けるダメージがへる）・アクセル（歩く速さ）（2026-11-16）
    if (stat === "pdef") add += teamMax("teamPdef");   // 王者の威光：これをつけた人が仲間にいれば、みんなの物防が上がる
    if (stat === "patk" && c.stats.still && actor.move < 0.1) add += c.stats.still;   // パッシブ「狙撃の構え」：止まっているあいだ
    // パッシブ「背水」（2026-10-20）：HPが半分より少ないと物攻が上がる。HPが少ないほど上がり、0に近いとき最大
    if (stat === "patk" && c.stats.backwater && c.hp < c.stats.hp * 0.5) add += c.stats.backwater * (1 - c.hp / (c.stats.hp * 0.5));
    return c.stats[stat] * (1 + add);
  }

  // 仲間のだれかがつけている「仲間みんなに効く」パッシブ（いちばん大きいもの）
  function teamMax(key) {
    var v = 0;
    members.forEach(function (m) { if (!m.down && m.stats && m.stats[key] > v) v = m.stats[key]; });
    return v;
  }
  // リワインド（2026-11-16）：back 秒前の HP（覚えているのは画面に出ているあいだの、0.5秒ごと20回分）
  function hpAgo(c, back) {
    var h = c.hpHist || [];
    var n = Math.min(h.length, Math.round(back / 0.5));
    return n ? h[h.length - n] : c.hp;
  }
  // いま使っているスキルのセット（ボタン3つぶん）
  function skillsOf(c) { return c.page === 1 && c.setsOn ? c.skillsB : c.skills; }
  // セットA ⇔ B を入れかえる。できなければ false
  function flipSet(c) { if (!c.setsOn) return false; c.page = c.page === 1 ? 0 : 1; return true; }

  function setup(list) {
    members = list;
    active = 0; switchCd = 0;
  }
  function current() { return members[active]; }

  function canSwitch() {
    return switchCd <= 0 && members.some(function (m, i) { return i !== active && !m.down; });
  }
  // 次の（倒れていない）キャラへ
  function switchNext() {
    if (!canSwitch()) return false;
    for (var k = 1; k <= members.length; k++) {
      var i = (active + k) % members.length;
      if (!members[i].down) { switchTo(i); return true; }
    }
    return false;
  }
  function switchTo(i) {
    if (members[i].down) return;
    active = i; switchCd = SWITCH_CD;
    actor.inv = Math.max(actor.inv, 1); // 入れかわった直後1秒は無敵
    actor.wait = 0; actor.swing = 0; actor.busy = 0; actor.hidden = 0;   // 隠れみの術は、交代すると終わる
  }

  function tick(dt) {
    switchCd = Math.max(0, switchCd - dt);
    for (var kk in keyUsed) keyUsed[kk] = Math.max(0, keyUsed[kk] - dt);
    members.forEach(function (c, i) {
      for (var id in c.ct) c.ct[id] = Math.max(0, c.ct[id] - dt);
      if (c.down) return;
      c.mp = Math.min(c.stats.mp, c.mp + c.stats.mp * MP_REGEN * dt);
      for (var b = c.buffs.length - 1; b >= 0; b--) { c.buffs[b].t -= dt; if (c.buffs[b].t <= 0) c.buffs.splice(b, 1); }
      if (c.counter) { c.counter.t -= dt; if (c.counter.t <= 0 || i !== active) c.counter = null; }   // 斬り返しの構え
      if (i === active) { c.hpT = (c.hpT || 0) + dt; if (c.hpT >= 0.5) { c.hpT -= 0.5; (c.hpHist = c.hpHist || []).push(c.hp); if (c.hpHist.length > 20) c.hpHist.shift(); } }
      if (c.enchant) { c.enchant.t -= dt; if (c.enchant.t <= 0) c.enchant = null; }   // 魔法剣士の火炎剣など
      if (c.guts > 0) c.guts = Math.max(0, c.guts - dt);                                 // 不屈の光
      // パッシブ「オートヒール」（5秒ごとに HP）・「オートチャージ」（10秒ごとに MP）（2026-10-20）。待機中の仲間にも効く
      if (c.stats.autoHeal) { c.autoHealT = (c.autoHealT || 0) + dt; if (c.autoHealT >= 5) { c.autoHealT -= 5; c.hp = Math.min(c.stats.hp, c.hp + c.stats.hp * c.stats.autoHeal); } }
      if (c.stats.autoMp) { c.autoMpT = (c.autoMpT || 0) + dt; if (c.autoMpT >= 10) { c.autoMpT -= 10; c.mp = Math.min(c.stats.mp, c.mp + c.stats.mp * c.stats.autoMp); } }
      for (var r = c.regens.length - 1; r >= 0; r--) {
        var g = c.regens[r];
        c.hp = Math.min(c.stats.hp, c.hp + g.perSec * dt);
        g.t -= dt; if (g.t <= 0) c.regens.splice(r, 1);
      }
      // 状態異常は画面に出ているキャラだけ時間が進む
      if (i !== active) return;
      var s = c.status;
      if (s.poison) {
        s.poison.tick -= dt;
        if (s.poison.tick <= 0) {
          s.poison.tick += 2;
          var dmg = Math.max(1, Math.round(c.stats.hp * 0.03));
          c.hp = Math.max(1, c.hp - dmg); // 毒では倒れない（HP1で止まる）
          Battle.pop(actor.x, actor.y - 18, "毒 " + dmg, GameData.STATUS.poison.color, 10);
        }
        s.poison.t -= dt; if (s.poison.t <= 0) delete s.poison;
      }
      if (s.venom) {   // 猛毒（2026-11-01）：1秒ごとに最大HPの5%。毒と同じく、猛毒では倒れない（HP1で止まる）
        s.venom.tick -= dt;
        if (s.venom.tick <= 0) {
          s.venom.tick += 1;
          var vd = Math.max(1, Math.round(c.stats.hp * 0.05));
          c.hp = Math.max(1, c.hp - vd);
          Battle.pop(actor.x, actor.y - 18, "猛毒 " + vd, GameData.STATUS.venom.color, 10);
        }
        s.venom.t -= dt; if (s.venom.t <= 0) delete s.venom;
      }
      ["para", "sleep", "slow"].forEach(function (k) { if (s[k]) { s[k].t -= dt; if (s[k].t <= 0) delete s[k]; } });
    });
  }

  function addStatus(c, type, dur) {
    // パッシブ「聖なる守り」：それをつけた仲間がいれば、毒・しびれ・眠りにかかりにくい（2026-10-19）
    var aura = 0;
    members.forEach(function (m) { if (!m.down && m.stats && m.stats.aura > aura) aura = m.stats.aura; });
    if (aura && Math.random() < aura) { Battle.pop(actor.x, actor.y - 28, "ふせいだ", "#ffffff", 8); return; }
    if (c.stats.steady && (type === "para" || type === "sleep")) { Battle.pop(actor.x, actor.y - 28, "効かない", "#ffffff", 8); return; }   // 不動心（2026-11-16）
    if (type === "poison" && c.status.venom) return;   // 猛毒のときは、ふつうの毒にはならない
    if (type === "poison") c.status.poison = { t: dur, tick: 2 };
    else if (type === "venom") { delete c.status.poison; c.status.venom = { t: dur, tick: 1 }; }   // 猛毒は毒の上書き
    else c.status[type] = { t: dur };
    Battle.pop(actor.x, actor.y - 28, GameData.STATUS[type].name, GameData.STATUS[type].color, 8);
  }
  function cure(c) { c.status = {}; }

  // 画面に出ているキャラがダメージを受ける。倒れたら true
  function hurtActive(amount) {
    var c = current();
    c.hp = Math.max(0, c.hp - amount);
    if (c.status.sleep) { delete c.status.sleep; } // 眠りはダメージで起きる
    if (c.hp <= 0 && c.guts > 0) { c.hp = 1; Battle.pop(actor.x, actor.y - 34, "持ちこたえた！", "#fff2a0", 8); }   // 不屈の光
    if (c.hp <= 0 && c.stats.lastStand && !c.used.lastStand) { c.used.lastStand = true; c.hp = 1; Battle.pop(actor.x, actor.y - 34, "不屈の闘魂！", "#ff8a6a", 8); }   // 不屈の闘魂（1回の冒険で1回）
    if (c.hp <= 0 && c.phoenix) {   // 不死鳥の加護（召喚士のフェニックス。2026-12-01 保護者：全員に1回のよみがえり・HP 1/4。大事なもの「不死鳥の羽」でつけたもの（"feather"）は HP 全回復。2026-12-03）
      var full = c.phoenix === "feather";
      c.phoenix = false; c.hp = full ? c.stats.hp : Math.max(1, Math.round(c.stats.hp * 0.25)); c.status = {};
      Battle.pop(actor.x, actor.y - 34, full ? "不死鳥の羽！ HP 全回復でよみがえった！" : "不死鳥の加護！ よみがえった！", "#ffb030", 9);
      actor.inv = Math.max(actor.inv || 0, 1.0);
      if (window.Sound) Sound.play("skill");
    }
    if (c.hp <= 0) { c.down = true; c.status = {}; c.buffs = []; c.regens = []; c.enchant = null; c.guts = 0; return true; }
    return false;
  }

  function allDown() { return members.every(function (m) { return m.down; }); }

  function resetAll() {
    members.forEach(function (c) {
      recalc(c);
      c.hp = c.stats.hp; c.mp = c.stats.mp; c.down = false;
      c.ct = {}; c.used = {}; c.buffs = []; c.regens = []; c.status = {}; c.enchant = null; c.guts = 0; c.phoenix = false;
    });
    active = 0; switchCd = 0; actor.hidden = 0; keyUsed = {};
  }

  return {
    actor: actor, teamMax: teamMax, hpAgo: hpAgo, skillsOf: skillsOf, flipSet: flipSet, makeChar: makeChar, fromHero: fromHero, recalc: recalc, eff: eff, setup: setup, current: current,
    members: function () { return members; }, activeIndex: function () { return active; },
    canSwitch: canSwitch, switchNext: switchNext, switchTo: switchTo, switchCd: function () { return switchCd; },
    keyUsed: function (k) { return (keyUsed[k] || 0) > 0; }, keyCd: function (k) { return keyUsed[k] || 0; }, useKey: function (k) { keyUsed[k] = KEY_CD; },
    tick: tick, addStatus: addStatus, cure: cure, hurtActive: hurtActive, allDown: allDown, resetAll: resetAll
  };
})();
