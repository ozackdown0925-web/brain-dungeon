// 敵とボスのドット絵（段階7-2c）。地図の1文字が1点。すべて Claude が描いた（素材は使っていない）。
// ふつうの敵は仲間と同じ 16×24 点で、前・後ろ・横（地図は左向き）の3方向。ボスは大きい1方向の絵（大オオカミは横、大木は正面）。
// 大オオカミ（52×40）と大木の魔物（64×64）は、図形をならべて明るさをつけてから、1点ずつの地図にした。
// 当たったときは白くぬった絵を出す。描いた絵は覚えておく。
// iPadOS 16 の Safari で動くように、新しい構文（?. や ?? など）は使わない。
var Monsters = (function () {
  var PAL = {
    A: "#140c1c", B: "#dad45e", C: "#854c30", D: "#442434", E: "#d2aa99", F: "#d27d2c",
    H: "#deeed6", I: "#597dce", J: "#30346d", K: "#d04648", L: "#6a3a98", M: "#3a1a5a", N: "#9a5ad0",
    O: "#2a5a2e", Q: "#4e8a40", R: "#7aaa4a", T: "#8595a1", U: "#c8ccd4", V: "#a04a14", W: "#f8a040",
    X: "#757161", Y: "#4e4a4e", P: "#b49ad8",
    // 銅像（訓練場）：銅の明るさと、青さび
    "5": "#4a2a14", "6": "#8a5428", "7": "#c08440", "8": "#ecc078", "9": "#4f8a74",   // P：瘴気の霊のうす紫の霧
    // 大オオカミの毛（明るい→暗い）
    a: "#dfe6ee", b: "#a9b4c4", c: "#6f7a90", d: "#464c62", e: "#2a2c3c",
    // 大木の葉（明るい→暗い）と幹
    g: "#d8f078", "1": "#5ea84a", "2": "#3e7a34", "3": "#24502a", "4": "#122818",
    t: "#a87a4a", u: "#7a5230", v: "#4a3020", w: "#2a1a12"
  };
  // 盗賊（2026-11-03 保護者の絵）の色。ほかの敵の絵とぶつからないように、盗賊だけの一覧にする（A＝ふちどりは PAL と同じ）
  //   弓使いは紫のフード・オリーブの上着、剣士はおかしらに合わせた茶色のフード・緑の上着・紺のズボン
  var THIEF_PAL = { A: "#140c1c",
    q: "#442a82", r: "#8269e5", o: "#7d7b18", f: "#ff8c39", s: "#ffc68c", h: "#5e3838", j: "#295c40", k: "#b54545", y: "#f3d27f",
    l: "#6a4228", m: "#b07448", z: "#283050", Z: "#46557e", n: "#2e6a3e", x: "#1c3e2a", p: "#3a2a22" };
  // ドワーフ（2026-11-07）の色。鎚使いは王に合わせた赤いひげ・緑の服、戦士は茶色のひげ・えんじの服・鉄の角
  var DWARF_BASE = { A: "#140c1c", g: "#8b9bb4", G: "#5a6988", s: "#e4a672", S: "#b86f50", y: "#c8a040", Y: "#8a6a2a", b: "#5a3a22", p: "#6a4228", P: "#3a2a22" };
  function withBase(o) { var r = {}, k; for (k in DWARF_BASE) r[k] = DWARF_BASE[k]; for (k in o) r[k] = o[k]; return r; }
  var DWARF_HAMMER_PAL = withBase({ w: "#e6d5a2", r: "#be4a2f", R: "#8a2a1e", n: "#3e8948", N: "#265c42" });
  var DWARF_AXE_PAL = withBase({ w: "#8b9bb4", r: "#8a5a32", R: "#5e3a20", n: "#7a2a2a", N: "#4e1a1a" });
  var SMALL_PAL = { thief_sword: THIEF_PAL, thief_archer: THIEF_PAL, dwarf_hammer: DWARF_HAMMER_PAL, dwarf_axe: DWARF_AXE_PAL };
  var WHITE = "#ffffff";

  // ふつうの敵（立っている絵。side は左向き）。vine は動かないので1方向だけ
  var SMALL = {
    // ドワーフ（黒鉄の坑道の後半。2026-11-07 Claude が描き、保護者が決めた絵。16×24、前・後ろ・横（左向き））。
    // 背が低く横に広い。鎚使いは王と同じ角かぶと・赤いひげ・緑の服、戦士は鉄の角・茶色のひげ・えんじの服（色は DWARF_PAL）。
    // 斧・ハンマーは絵に入っていないので、盗賊と同じく enemies.js で上に重ねる
    dwarf_hammer: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          ".A....AAAA....A.",
          ".wA..AggggA..Aw.",
          ".AwAAgggGggAAwA.",
          "..AwAGGGGGGAwA..",
          "...AAAAAAAAAA...",
          "...AsAssssAsA...",
          "..ArrsSssSsrrA..",
          "..ArrrrrrrrrrA..",
          ".AyArrrRRrrrAyA.",
          "AyyArrrrrrrrAyyA",
          "AsYAnArrrrAnAYsA",
          "AsAAnnArrAnnAAsA",
          ".AAbbbbYYbbbbAA.",
          "..AnnnnNNnnnnA..",
          "..ApppAAAApppA..",
          "..APPpA..ApPPA..",
          "..APPPA..APPPA..",
          "...AAA....AAA...",
          "................"
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          ".A....AAAA....A.",
          ".wA..AggggA..Aw.",
          ".AwAAgggggGAAwA.",
          "..AwAGgggGGAwA..",
          "...AAGGGGGGAA...",
          "...AGGGGGGGGA...",
          "..ArAAAAAAAArA..",
          "..AnnnnnnnnnnA..",
          ".AyAnnnNNnnnAyA.",
          "AyyAnnnnnnnnAyyA",
          "AsYAnnnNNnnnAYsA",
          "AsAAnnnnnnnnAAsA",
          ".AAbbbbbbbbbbAA.",
          "..AnnnnNNnnnnA..",
          "..ApppAAAApppA..",
          "..APPpA..ApPPA..",
          "..APPPA..APPPA..",
          "...AAA....AAA...",
          "................"
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A...AAAA......",
          "..wA.AggggA..A..",
          "..AwAgggggGAAwA.",
          "...AAGGGGGGAwA..",
          "...AAAAAAAAGA...",
          "..AssAsssAGGA...",
          ".ASsssssSAGGA...",
          ".ArrrrrsAAGA....",
          ".ArrrrrrrAyyA...",
          "..ArrrrrrAyyYA..",
          "..ArrRrrAnnnYA..",
          "..AsArrAnnnnA...",
          "...AAbbbbbbbA...",
          "...AnnnnNNnnA...",
          "...ApppAApppA...",
          "..APPpA.ApPPA...",
          "..APPPA.APPPA...",
          "...AAA...AAA....",
          "................"
        ]
    },
    dwarf_axe: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          ".A....AAAA....A.",
          ".wA..AggggA..Aw.",
          ".AwAAgggGggAAwA.",
          "..AwAGGGGGGAwA..",
          "...AAAAAAAAAA...",
          "...AsAssssAsA...",
          "..ArrsSssSsrrA..",
          "..ArrrrrrrrrrA..",
          ".AyArrrRRrrrAyA.",
          "AyyArrrrrrrrAyyA",
          "AsYAnArrrrAnAYsA",
          "AsAAnnArrAnnAAsA",
          ".AAbbbbYYbbbbAA.",
          "..AnnnnNNnnnnA..",
          "..ApppAAAApppA..",
          "..APPpA..ApPPA..",
          "..APPPA..APPPA..",
          "...AAA....AAA...",
          "................"
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          ".A....AAAA....A.",
          ".wA..AggggA..Aw.",
          ".AwAAgggggGAAwA.",
          "..AwAGgggGGAwA..",
          "...AAGGGGGGAA...",
          "...AGGGGGGGGA...",
          "..ArAAAAAAAArA..",
          "..AnnnnnnnnnnA..",
          ".AyAnnnNNnnnAyA.",
          "AyyAnnnnnnnnAyyA",
          "AsYAnnnNNnnnAYsA",
          "AsAAnnnnnnnnAAsA",
          ".AAbbbbbbbbbbAA.",
          "..AnnnnNNnnnnA..",
          "..ApppAAAApppA..",
          "..APPpA..ApPPA..",
          "..APPPA..APPPA..",
          "...AAA....AAA...",
          "................"
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A...AAAA......",
          "..wA.AggggA..A..",
          "..AwAgggggGAAwA.",
          "...AAGGGGGGAwA..",
          "...AAAAAAAAGA...",
          "..AssAsssAGGA...",
          ".ASsssssSAGGA...",
          ".ArrrrrsAAGA....",
          ".ArrrrrrrAyyA...",
          "..ArrrrrrAyyYA..",
          "..ArrRrrAnnnYA..",
          "..AsArrAnnnnA...",
          "...AAbbbbbbbA...",
          "...AnnnnNNnnA...",
          "...ApppAApppA...",
          "..APPpA.ApPPA...",
          "..APPPA.APPPA...",
          "...AAA...AAA....",
          "................"
        ]
    },
    // 盗賊の弓使い（2026-11-03 保護者が描いた絵。16×24、前・後ろ・横（左向き）。弓は enemies.js で上に重ねる）
    thief_archer: {
      down: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....ArrrqqqA....",
          "...ArqqqqqqrA...",
          "...AqrrrqrqAA...",
          "...ArqqqqqqqA...",
          "..AAqAAAAAAqAA..",
          "...AAAfAfAAAAA..",
          "...AAAAsAAAAA...",
          "..A.AfAsfAfA.A..",
          "...AqAfsssAqA...",
          "..AAjqAffAqjAA..",
          "..AAArqqqqqAAA..",
          "..AoAjrqqqjAoA..",
          ".AooAojrqjoAooA.",
          ".AfoAqojjoqAofA.",
          ".AfsAAqqqqAAsfA.",
          "..AAAqrrrqqAAA..",
          "....AAqqqqAA....",
          "....AhAAAAhA....",
          "....AhhAAhhA....",
          "....AkhAAhkA....",
          "................"
        ],
      up: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....ArrrrqqA....",
          "...ArqqqqqqrA...",
          "...AqqqqAAqAA...",
          "...ArrrqqqqrA...",
          "..AAqqqqrqqqAA..",
          "..AAAqqqqrqAA...",
          "..A.AAqrqrAA....",
          "....AAqAqrAA....",
          "...AqAAAqrAqA...",
          "..AqqqqAqqAqqA..",
          "..AAAqrqqrqAAA..",
          "..AoAqqrrqqAoA..",
          ".AooAAqqqqAAooA.",
          ".AfsAqooooqAsfA.",
          ".AfsAArqqrAAsfA.",
          "..AAAqrqqrqAAA..",
          "....AAqqqqAA....",
          "....AAAAAAAA....",
          "....AhhAAhhA....",
          "....AkhAAhkA....",
          "................"
        ],
      side: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....ArrrqqqA....",
          "...AqqqqqAAqA...",
          "...ArrrqrqqAA...",
          "..AAqqqqqqqqA...",
          "..AAAAAAqqrAA...",
          ".A.AAfAAAqqqA...",
          "...AfAAAAfqAA...",
          "...AsAsfAfAAqr..",
          "...AsssfAAA.Aq..",
          "....AffAAqqA.q..",
          "....AAqqAqAA....",
          "....ArroAAoA....",
          "....AqoqAooA....",
          "....AyoAfsoA....",
          ".....AAAfsfA....",
          ".....qArAAA.....",
          ".....AAAAAA.....",
          "....AAAAhhA.....",
          "....AAkkhhA.....",
          ".....AAAAAA.....",
          "................"
        ]
    },
    // 盗賊の剣士（弓使いの絵の色違い。おかしらに合わせた茶色のフード・緑・紺。剣は enemies.js で上に重ねる）
    thief_sword: {
      down: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....AmmmlllA....",
          "...AmllllllmA...",
          "...AlmmmlmlAA...",
          "...AmlllllllA...",
          "..AAlAAAAAAlAA..",
          "...AAAfAfAAAAA..",
          "...AAAAsAAAAA...",
          "..A.AfAsfAfA.A..",
          "...AlAfsssAlA...",
          "..AAxlAffAlxAA..",
          "..AAAZzzzzzAAA..",
          "..AnAxZzzzxAnA..",
          ".AnnAnxZzxnAnnA.",
          ".AfnAznxxnzAnfA.",
          ".AfsAAzzzzAAsfA.",
          "..AAAzZZZzzAAA..",
          "....AAzzzzAA....",
          "....ApAAAApA....",
          "....AppAAppA....",
          "....AkpAApkA....",
          "................"
        ],
      up: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....AmmmmllA....",
          "...AmllllllmA...",
          "...AllllAAlAA...",
          "...AmmmllllmA...",
          "..AAllllmlllAA..",
          "..AAAllllmlAA...",
          "..A.AAlmlmAA....",
          "....AAlAlmAA....",
          "...AlAAAlmAlA...",
          "..AllllAllAllA..",
          "..AAAzZzzZzAAA..",
          "..AnAzzZZzzAnA..",
          ".AnnAAzzzzAAnnA.",
          ".AfsAznnnnzAsfA.",
          ".AfsAAZzzZAAsfA.",
          "..AAAzZzzZzAAA..",
          "....AAzzzzAA....",
          "....AAAAAAAA....",
          "....AppAAppA....",
          "....AkpAApkA....",
          "................"
        ],
      side: [
          "................",
          "................",
          ".....AAAAAA.....",
          "....AmmmlllA....",
          "...AlllllAAlA...",
          "...AmmmlmllAA...",
          "..AAllllllllA...",
          "..AAAAAAllmAA...",
          ".A.AAfAAAlllA...",
          "...AfAAAAflAA...",
          "...AsAsfAfAAlm..",
          "...AsssfAAA.Al..",
          "....AffAAllA.l..",
          "....AAzzAzAA....",
          "....AZZnAAnA....",
          "....AznzAnnA....",
          "....AynAfsnA....",
          ".....AAAfsfA....",
          ".....zAZAAA.....",
          ".....AAAAAA.....",
          "....AAAAppA.....",
          "....AAkkppA.....",
          ".....AAAAAA.....",
          "................"
        ]
    },
    goblin_sword: {
      down: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....ACCVCCDA....",
          "...ACVCCCDCDA...",
          "..ACCCDCCCDDDA..",
          "A.AYDDYDDYDDDA.A",
          "ARFQRAAQQAAOQFOA",
          "AQRQBKARRAKBQOOA",
          ".AAQOQQRQQOQOAA.",
          "..AQAHAAAAHAOA..",
          "...AQOQQQQOQA...",
          "..AQQAAOOAAQOA..",
          ".AQRQACDDCAQOOA.",
          ".AQQACVDCCDAOOA.",
          ".AQOAQRQQOOAOQA.",
          ".ARQACDYDCDAQRA.",
          ".AAAACCDCDDAACA.",
          "....AQOA.AQOAUA.",
          "...AQQOA.AQQOAUA",
          "...AQOA...AQOAUA",
          "..AQRQA..AQRQATA",
          "..AAAAA..AAAAA.A"
        ],
      up: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....ACCVCCDA....",
          "...ACVCCCDCDA...",
          "..ACCCDCCCDDDA..",
          "A.AYDDYDDYDDDA.A",
          "ARQQRQQQQQOQQOOA",
          "AQRQQRQQQQOQQOOA",
          ".AAQRQQQQOQQOAA.",
          "..AQQQQQQOQOOA..",
          "...AQOQQOOQOA...",
          "..AQQACCCDAQOA..",
          ".AQRQACVCCDAOOA.",
          ".AQQACCCDCDAOOA.",
          ".AQOACDCCDDAOQA.",
          ".ARQACDYDDDAQRA.",
          ".ACAACCDCDDAAAA.",
          ".AUAAQOA.AQOA...",
          "AUAAQQOA.AQQOA..",
          "AUAAQOA...AQOA..",
          "ATAQRQA..AQRQA..",
          "A.AAAAA..AAAAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "......AAAAA.....",
          ".....ACCVCDA....",
          "....ACVCCCDDA...",
          "...ACCCDCCDDDA..",
          "..AYDDYDDYDDDA..",
          "..AQAAQQRQAFFRA.",
          ".AQKBAQRQQOOAOA.",
          "ARRQQQQRQQOOA...",
          ".AAHAQQQQOOA....",
          "..AAQQQQOOA.....",
          "...AAQQOOA......",
          "...ACVCCCDDA....",
          "...ACQRQCDDA....",
          "...ACQRQDCDA....",
          "...AYDQRQDDA....",
          "...ACAYRRAA.....",
          "...AUAQOAQOA....",
          "..AUAQQOAQQOA...",
          ".AUA.AQOAAQOA...",
          ".ATAAQRQAQRQA...",
          "..A.AAAAAAAAA..."
        ]
    },
    goblin_spear: {
      down: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AUTTTXYA....",
          "...AUTTXTXYYA...",
          "..ATTXTTTXXYYA..",
          "A.AYYXYYXYYYYA.A",
          "ARFQRAAQQAAOQFOA",
          "AQRQBKARRAKBQOOA",
          ".AAQOQQRQQOQOAA.",
          "..AQAHAAAAHAOA..",
          "...AQOQQQQOQA...",
          "..AQQAAOOAAQOA..",
          ".AQRQACDDCAQOOA.",
          ".AQQACVDCCDAOOA.",
          ".AQOAQRQQOOAOQA.",
          ".ARQACDYDCDAQRA.",
          ".AAAACCDCDDARRA.",
          "....AQOA.AQOAA..",
          "...AQQOA.AQQOA..",
          "...AQOA...AQOA..",
          "..AQRQA..AQRQA..",
          "..AAAAA..AAAAA.."
        ],
      up: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AUTTTXYA....",
          "...AUTTXTXYYA...",
          "..ATTXTTTXXYYA..",
          "A.AYYXYYXYYYYA.A",
          "ARQQRQQQQQOQQOOA",
          "AQRQQRQQQQOQQOOA",
          ".AAQRQQQQOQQOAA.",
          "..AQQQQQQOQOOA..",
          "...AQOQQOOQOA...",
          "..AQQACCCDAQOA..",
          ".AQRQACVCCDAOOA.",
          ".AQQACCCDCDAOOA.",
          ".AQOACDCCDDAOQA.",
          ".ARQACDYDDDAQRA.",
          ".ARAACCDCDDAAAA.",
          ".AAAAQOA.AQOA...",
          "...AQQOA.AQQOA..",
          "...AQOA...AQOA..",
          "..AQRQA..AQRQA..",
          "..AAAAA..AAAAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "......AAAAA.....",
          ".....AUTTXYA....",
          "....AUTTXTXYA...",
          "...ATTXTTXXYYA..",
          "..AYYXYYXYYYYA..",
          "..AQAAQQRQAFFRA.",
          ".AQKBAQRQQOOAOA.",
          "ARRQQQQRQQOOA...",
          ".AAHAQQQQOOA....",
          "..AAQQQQOOA.....",
          "...AAQQOOA......",
          "...ACVCCCDDA....",
          "...ACQRQCDDA....",
          "...ACQRQDCDA....",
          "...AYDQRQDDA....",
          "...ACAYRRAA.....",
          "....AAQOAQOA....",
          "....AQQOAQQOA...",
          ".....AQOAAQOA...",
          "....AQRQAQRQA...",
          "....AAAAAAAAA..."
        ]
    },
    goblin_archer: {
      down: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AJIIIJJA....",
          "...AJIJIIJJJA...",
          "..AJIIJIIJJJJA..",
          "A.AJJIJJJIJJJA.A",
          "ARFQRAAQQAAOQFOA",
          "AQRQBKARRAKBQOOA",
          ".AAQOQQRQQOQOAA.",
          "..AQAHAAAAHAOA..",
          "...AQOQQQQOQA...",
          "..AQQAAOOAAQOA..",
          ".AQRQACDDCAQOOA.",
          ".AQQACVDCCDAOOA.",
          ".AQOAQRQQOOAOQA.",
          ".ARQACDYDCDAQRA.",
          ".AAAACCDCDDARRA.",
          "....AQOA.AQOAA..",
          "...AQQOA.AQQOA..",
          "...AQOA...AQOA..",
          "..AQRQA..AQRQA..",
          "..AAAAA..AAAAA.."
        ],
      up: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AJIIIJJA....",
          "...AJIJIIJJJA...",
          "..AJIIJIIJJJJA..",
          "A.AJJIJJJIJJJA.A",
          "ARQQRQQQQQOQQOOA",
          "AQRQQRQQQQOQQOOA",
          ".AAQRQQQQOQQOAA.",
          "..AQQQQQQOQOOA..",
          "...AQOQQOOQOA...",
          "..AQQACCCDAQOA..",
          ".AQRQACVCCDAOOA.",
          ".AQQACCCDCDAOOA.",
          ".AQOACDCCDDAOQA.",
          ".ARQACDYDDDAQRA.",
          ".ARAACCDCDDAAAA.",
          ".AAAAQOA.AQOA...",
          "...AQQOA.AQQOA..",
          "...AQOA...AQOA..",
          "..AQRQA..AQRQA..",
          "..AAAAA..AAAAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "......AAAAA.....",
          ".....AJIIJJA....",
          "....AJIJIIJJA...",
          "...AJIIJIIJJJA..",
          "..AJJIJJJIJJJA..",
          "..AQAAQQRQAFFRA.",
          ".AQKBAQRQQOOAOA.",
          "ARRQQQQRQQOOA...",
          ".AAHAQQQQOOA....",
          "..AAQQQQOOA.....",
          "...AAQQOOA......",
          "...ACVCCCDDA....",
          "...ACQRQCDDA....",
          "...ACQRQDCDA....",
          "...AYDQRQDDA....",
          "...ACAYRRAA.....",
          "....AAQOAQOA....",
          "....AQQOAQQOA...",
          ".....AQOAAQOA...",
          "....AQRQAQRQA...",
          "....AAAAAAAAA..."
        ]
    },
    wolf_pup: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A.........A...",
          "..AA.......AA...",
          "..AUXA...AXYA...",
          "..ATXXAAAAXXYA..",
          ".ATTXTTTTTXXYA..",
          ".ATKATTTTAKXYA..",
          ".ATTTTHHTTTXYA..",
          "..ATTHAAHTTXA...",
          "..AXTHHHHTXYA...",
          "..AXXAHHAXXYA...",
          "..AXYAHHAAXYA...",
          "..AXYA..AXYA....",
          "..AXYA..AXYA....",
          "..AAAA..AAAA...."
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A.........A...",
          "..AA.......AA...",
          "..AXXA...AXYA...",
          "..ATXXAAAAXXYA..",
          ".ATTXTTTTXXXYA..",
          ".ATXTTXXTXXXYA..",
          "..ATXXXXXXXYA...",
          "..AXTXXXXXXYA...",
          "..AXXTXXXXXYA...",
          "..AXXAXUXAXYA...",
          "..AXYAXTXAXYA...",
          "..AXYAAXAAXYA...",
          "..AXYA.A.AXYA...",
          "..AAAA...AAAA..."
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "....A.A.........",
          "...AUAXA......A.",
          "...AXTXXA....AXA",
          "..AXTTTXXAAAAAXA",
          ".ATTKATTXXTTTXXA",
          "AYTTTTXTXXTTXXA.",
          "AAHHTXXXXXXXXYA.",
          ".AHHXXXXXXXXYYA.",
          "..AHXYAAAAXYYA..",
          "..AXAYA..AXAYA..",
          "..AXAYA..AXAYA..",
          ".AXAYA..AXA.YA..",
          ".AAAAA..AAA.AA.."
        ]
    },
    // キノコの魔物・大きな蜂（2026-10-18 追加）。蜂は、はねを上げた絵（down・up・side）と下げた絵（downB・upB・sideB）を交互に出す
    mushroom: {
      down: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        ".....AAAAAA.....",
        "...AANLLLNLAA...",
        "..ANLUNLLLUNLA..",
        ".ANLLLLLUULLLMA.",
        ".ALUULLLLLLLLMA.",
        "ALLLLLMLLLLUMMMA",
        "AMMLMMMMMMLMMMMA",
        ".ADDFDFDFDFDDDA.",
        "..AAEHEEEEEFAA..",
        "...AEAAEEAAFA...",
        "...AEKAEEAKFA...",
        "...AHEEAAEEFA...",
        "...AEEEEEEFFA...",
        "....AEEEEFFA....",
        "...AAFAAAAFAA...",
        "...AAA....AAA..."
      ],
      up: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        ".....AAAAAA.....",
        "...AANLLLNLAA...",
        "..ANLLLULLNNLA..",
        ".ANLULLLLLLUMMA.",
        ".ALLLLLLLLLLLMA.",
        "ALLLULMLLLLLMMMA",
        "AMMLMMMMMMMMMMMA",
        ".AMMMMMMMMMMMMA.",
        "..AAEEEEEEEFAA..",
        "...AHEEEEEEFA...",
        "...AEEEEEEEFA...",
        "...AHEEEEEFFA...",
        "...AEEEEEEFFA...",
        "....AEEEEFFA....",
        "...AAFAAAAFAA...",
        "...AAA....AAA..."
      ],
      side: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....AAAAAA......",
        "..AANLLLNLAA....",
        ".ANLUNLLLLUNLA..",
        "ANLLLLLULLLLMA..",
        "ALUULLLLLLLLMMA.",
        "ALLLLMLLLLULMMMA",
        "AMMMMMMMMMMMMMMA",
        ".AADFDFDFDDDDAA.",
        "...AAEEEEFAA....",
        "...AKAEEEEFA....",
        "...AAAEEEEFA....",
        "...AHEEEEEFA....",
        "...AEEEEEFFA....",
        "....AEEEEFA.....",
        "...AAFAAFAA.....",
        "...AAA.AAA......"
      ]
    },
    bee: {
      down: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "...AA......AA...",
        "..AUHA....AHUA..",
        "..AUHHA..AHHUA..",
        "...AUHAAAAHUA...",
        "....AAJJJJAA....",
        "....AJIJJIJA....",
        "....AAJJJJAA....",
        "...ABBWBBWBBA...",
        "...ADAAAAAADA...",
        "...ABBBBBBBBA...",
        "....AAADDAAA....",
        "....ABBBBBBA....",
        ".....AAAAAA.....",
        "......AFFA......",
        ".......AA.......",
        "................",
        "................",
        "................"
      ],
      up: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "...AA......AA...",
        "..AUHA....AHUA..",
        "..AUHHA..AHHUA..",
        "...AUHAAAAHUA...",
        "....AAJJJJAA....",
        "....AJJJJJJA....",
        "....AAJJJJAA....",
        "...ABBBBBBBBA...",
        "...ADAAAAAADA...",
        "...ABBBBBBBBA...",
        "....AAADDAAA....",
        "....ABBBBBBA....",
        ".....AAAAAA.....",
        "......AFFA......",
        ".......AA.......",
        "................",
        "................",
        "................"
      ],
      side: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "......AA.AA.....",
        ".....AUHAUHA....",
        ".....AUHHAUHA...",
        "......AUHAUHA...",
        "..AAAA.AAAA.....",
        ".AJJJIA.AAAAA...",
        "AJIJJJAABBDBBA..",
        "AJJJJAABDBBDBBA.",
        ".AAAAABBDBBDBBFA",
        "....ABBDBBDBBFAA",
        ".....AADAADAAA..",
        "..........AA....",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................"
      ],
      downB: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "AAA..........AAA",
        "AUHAAAJJJJAAAHUA",
        ".AUHHAIJJIAHHUA.",
        "..AAAAJJJJAAAA..",
        "...ABBWBBWBBA...",
        "...ADAAAAAADA...",
        "...ABBBBBBBBA...",
        "....AAADDAAA....",
        "....ABBBBBBA....",
        ".....AAAAAA.....",
        "......AFFA......",
        ".......AA.......",
        "................",
        "................",
        "................"
      ],
      upB: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "AAA..........AAA",
        "AUHAAAJJJJAAAHUA",
        ".AUHHAJJJJAHHUA.",
        "..AAAAJJJJAAAA..",
        "...ABBBBBBBBA...",
        "...ADAAAAAADA...",
        "...ABBBBBBBBA...",
        "....AAADDAAA....",
        "....ABBBBBBA....",
        ".....AAAAAA.....",
        "......AFFA......",
        ".......AA.......",
        "................",
        "................",
        "................"
      ],
      sideB: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..........AAAA..",
        "..AAAA..AAUHHUA.",
        ".AJJJIAAUHHHUA..",
        "AJIJJJAAAAAAA...",
        "AJJJJAABBDBBA...",
        ".AAAAABBDBBDBBA.",
        "....ABBDBBDBBFAA",
        ".....ABDBBDBFAA.",
        "......AAAAAAAA..",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................"
      ]
    },
    // 瘴気の森（段階2、2026-10-21）：骸骨の剣士・骸骨の弓兵（紫のフード）・毒ガエル。骨は白、目は紫に光る
    skeleton_sword: {
      down: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AHHHHHUA....",
          "...AHHHHHHUTA...",
          "...AHNAHHNAUA...",
          "...AHHHAHHHUTA.A",
          "....AUHUHUHTA.AU",
          ".....AAAAAAA..AU",
          "..AUA.AHHA.AUAAU",
          "..AHA.AHHA.AHAAU",
          "..AHAAHAAHAAHAAU",
          "..AHAHHHHHHAHAAU",
          "..AHAAHAAHAAHAAU",
          "..AUA.AHHA.AUAAU",
          "..AHA..AA..AHAAU",
          ".AHHA.AHHA.AHHAT",
          ".AAA.AHUUHA.AAAC",
          ".....AHAAHA....A",
          ".....AHA.AHA....",
          ".....AHA.AHA....",
          "....AHUA.AUHA...",
          "....AAAA.AAAA..."
        ],
      up: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AHHHHHUA....",
          "...AHHHHHHUTA...",
          "...AHHHHHHHUA...",
          "A..AHHHHHHHUTA..",
          "UA..AUHHHHHTA...",
          "UA...AAAAAAA....",
          "UAAUA.AHHA.AUA..",
          "UAAHA.AHHA.AHA..",
          "UAAHAAHHHHAAHA..",
          "UAAHAAHHHHAAHA..",
          "UAAHAAHHHHAAHA..",
          "UAAUA.AHHA.AUA..",
          "UAAHA..AA..AHA..",
          "TAHHA.AHHA.AHHA.",
          "CAAA.AHUUHA.AAA.",
          "A....AHAAHA.....",
          ".....AHA.AHA....",
          ".....AHA.AHA....",
          "....AHUA.AUHA...",
          "....AAAA.AAAA..."
        ],
      side: [
          "................",
          "................",
          "................",
          "......AAAAA.....",
          "..A..AHHHHUA....",
          ".AUAAHHHHHHTA...",
          ".AUAANAHHHHUA...",
          ".AUAHHHHHHUTA...",
          ".AUAAUHUHHTA....",
          ".AUA.AAAAAA.....",
          ".AUA..AHHA......",
          ".AUA.AHAHA......",
          ".AUAAHAHHAA.....",
          "..AHAHHHHA......",
          ".ATCTAAHHAA.....",
          ".ACA.AHHA.......",
          "......AA........",
          ".....AHHA.......",
          ".....AHUHA......",
          ".....AHAAHA.....",
          ".....AHAAHA.....",
          ".....AHAAHA.....",
          "....AHHAAHHA....",
          "....AAAAAAAA...."
        ]
    },
    skeleton_archer: {
      down: [
          "................",
          "................",
          "................",
          "....AAAAAAAA....",
          "...AMLLLLLLMA...",
          "..AMLHHHHHHLMA..",
          "...AHNAHHNAUA...",
          "...AHHHAHHHUTA..",
          "....AUHUHUHTA...",
          ".....AAAAAAA....",
          "..AUA.AHHA.AUA..",
          "..AHA.AHHA.AHA..",
          "..AHAAHAAHAAHA..",
          "..AHAHHHHHHAHA..",
          "..AHAAHAAHAAHA..",
          "..AUA.AHHA.AUA..",
          "..AHA..AA..AHA..",
          ".AHHA.AHHA.AHHA.",
          ".AAA.AHUUHA.AAA.",
          ".....AHAAHA.....",
          ".....AHA.AHA....",
          ".....AHA.AHA....",
          "....AHUA.AUHA...",
          "....AAAA.AAAA..."
        ],
      up: [
          "................",
          "................",
          "................",
          "....AAAAAAAA....",
          "...AMLLLLLLMA...",
          "..AMLLLLLLLLMA..",
          "..AMLLLLLLLLMA..",
          "...AMLLLLLLMA...",
          "....AUHHHHHTA...",
          ".....AAAAAAA....",
          "..AUA.AHHA.AUA..",
          "..AHA.AHHA.AHA..",
          "..AHAAHHHHAAHA..",
          "..AHAAHHHHAAHA..",
          "..AHAAHHHHAAHA..",
          "..AUA.AHHA.AUA..",
          "..AHA..AA..AHA..",
          ".AHHA.AHHA.AHHA.",
          ".AAA.AHUUHA.AAA.",
          ".....AHAAHA.....",
          ".....AHA.AHA....",
          ".....AHA.AHA....",
          "....AHUA.AUHA...",
          "....AAAA.AAAA..."
        ],
      side: [
          "................",
          "................",
          "................",
          ".....AAAAAA.....",
          "....AMLLLLMA....",
          "...AMLLLLLLMA...",
          "....ANAHHHHUA...",
          "...AHHHHHHUTA...",
          "....AUHUHHTA....",
          ".....AAAAAA.....",
          "......AHHA......",
          ".....AHAHA......",
          "....AHAHHAA.....",
          "....AHHHHA......",
          "....AHAHHAA.....",
          ".....AHHA.......",
          "......AA........",
          ".....AHHA.......",
          ".....AHUHA......",
          ".....AHAAHA.....",
          ".....AHAAHA.....",
          ".....AHAAHA.....",
          "....AHHAAHHA....",
          "....AAAAAAAA...."
        ]
    },
    frog: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..AAA.....AAA...",
          ".AQBQA...AQBQA..",
          ".AQAQAAAAAQAQA..",
          "AQQQQQQQQQQQQQA.",
          "AQRQNQQQQQQNQRQA",
          "AQQQQAAAAAAQQQQA",
          "AOQQQQQQQQQQQQOA",
          "AOQNQQQQQQQQNQOA",
          ".AOQQQBBBBQQQOA.",
          "AQAOQBBBBBBQOAQA",
          "AQQAOOOOOOOOAQQA",
          ".AQQAAAAAAAAQQA.",
          "..AAA......AAA.."
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..AAA.....AAA...",
          ".AQQQA...AQQQA..",
          ".AQQQAAAAAQQQA..",
          "AQQQQQQQQQQQQQA.",
          "AQRQNQQQQQQNQRQA",
          "AQQNQQQQQQQNQQQA",
          "AOQQQQQQQQQQQQOA",
          "AOQNQQQQQQQQNQOA",
          ".AOQQNQQQQNQQOA.",
          "AQAOQQQQQQQQOAQA",
          "AQQAOOOOOOOOAQQA",
          ".AQQAAAAAAAAQQA.",
          "..AAA......AAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "...AAA..........",
          "..AQBQA.........",
          ".AQQAQQAAAAA....",
          "AQQQQQQQQNQQAA..",
          "AAAAAQQQQQQQQQA.",
          "AQQQQQNQQQQQQQOA",
          ".AOQQQQQQQQQNQOA",
          "..AOBBBQQQQQQQOA",
          ".AQABBBOOOOOAQQA",
          "AQQAAAAAAAAAQQQA",
          "AAAA.......AAAA.",
          "................"
        ]
    },
    // 瘴気の森の魔法の敵（段階3、2026-10-21）：影の魔導士（フードの奥で赤い目が光る、黒い杖）・瘴気の霊（うす紫の霧のかたまり）
    shadow_mage: {
      down: [
          "................",
          "................",
          ".......AA.......",
          "......AMMA......",
          ".....AMLLMA.....",
          "....AMLLLLMA....",
          "...AMLLAALLMA...",
          "...AMLAAAALMA...",
          "...AMLKAAKLMA...",
          "...AMLAAAALMA...",
          "..AMMLLAALLMMA..",
          ".AMLLMMMMMMLLMA.",
          "AYAMLLMLLMLLMAA.",
          "AYAMLLMLLMLLMA..",
          "AYAAMLMLLMLMA...",
          "AYAMMLMLLMLMMA..",
          "AYAMLLMLLMLLMA..",
          "AYAMLLMLLMLLLMA.",
          "AYAMLLMLLMLLLMA.",
          ".AAMLMLLLLMLLMA.",
          "..AMLMLLLLMLLLMA",
          "..AMMMLLLLMMMMMA",
          "...AAMMMMMMAAAA.",
          "....AAAAAAAAA..."
        ],
      up: [
          "................",
          "................",
          ".......AA.......",
          "......AMMA......",
          ".....AMLLMA.....",
          "....AMLLLLMA....",
          "...AMLLLLLLMA...",
          "...AMLLLLLLMA...",
          "...AMLLLLLLMA...",
          "...AMLLLLLLMA...",
          "..AMMLLAALLMMA..",
          ".AMLLMMMMMMLLMA.",
          ".AAMLLMLLMLLMAYA",
          "..AMLLMLLMLLMAYA",
          "...AMLMLLMLMAAYA",
          "..AMMLMLLMLMMAYA",
          "..AMLLMLLMLLMAYA",
          ".AMLLLMLLMLLMAYA",
          ".AMLLLMLLMLLMAYA",
          ".AMLLMLLLLMLMAA.",
          "AMLLLMLLLLMLMA..",
          "AMMMMMLLLLMMMA..",
          ".AAAAMMMMMMAA...",
          "...AAAAAAAAA...."
        ],
      side: [
          "................",
          "................",
          "........AA......",
          ".......AMMA.....",
          "......AMLLMA....",
          ".....AMLLLLMA...",
          "....AAALLLLMA...",
          "...AAAALLLLMA...",
          "...KAAALLLLMA...",
          "...AAAALLLLMA...",
          "....AALLLLLMMA..",
          "..AAMMMMLLLLMA..",
          ".AYALLMLLLLLMA..",
          ".AYALLMLLLLLMA..",
          ".AYAALMLLLLMA...",
          ".AYAMLMLLLLMMA..",
          ".AYAMLMLLLLLMA..",
          ".AYAMLMLLLLLLMA.",
          ".AYAMLMLLLLLLMA.",
          "..AAMLMLLLLLLMA.",
          "...AMLMLLLLLLLMA",
          "...AMMMLLLLMMMMA",
          "....AAMMMMMMAAA.",
          ".....AAAAAAAAA.."
        ]
    },
    wisp: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "......AAAA......",
          "....AAPPPPAA....",
          "...APPPHHPPPA...",
          "..APPHHHHHHPPA..",
          "..APHHHHHHHHPA..",
          ".APPHAHHHHAHPPA.",
          ".APHHAHHHHAHHPA.",
          ".APPHHHHHHHHPPA.",
          ".APPPHHAAHHPPPA.",
          "..APPPHHHHPPPA..",
          "..APNPPPPPPNPA..",
          "...APPNPPNPPA...",
          "...APNPPPPNPA...",
          "....APPNNPPA....",
          ".....APPPPA.....",
          "......APPA......",
          ".......AA.......",
          "................",
          "................",
          "................"
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "......AAAA......",
          "....AAPPPPAA....",
          "...APPPHHPPPA...",
          "..APPHHHHHHPPA..",
          "..APHHHHHHHHPA..",
          ".APPHHHHHHHHPPA.",
          ".APHHHHHHHHHHPA.",
          ".APPHHHHHHHHPPA.",
          ".APPPHHHHHHPPPA.",
          "..APPPHHHHPPPA..",
          "..APNPPPPPPNPA..",
          "...APPNPPNPPA...",
          "...APNPPPPNPA...",
          "....APPNNPPA....",
          ".....APPPPA.....",
          "......APPA......",
          ".......AA.......",
          "................",
          "................",
          "................"
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "......AAAA......",
          "....AAPPPPAA....",
          "...APPPHHPPPA...",
          "..APPHHHHHHPPA..",
          "..APHHHHHHHHPA..",
          ".APHAHHHHHHHPPA.",
          ".APHAHHHHHHHHPA.",
          ".APPHHHHHHHHPPA.",
          ".APPHAAHHHPPPPA.",
          "..APPPHHHHPPPA..",
          "..APNPPPPPPNPA..",
          "...APPNPPNPPA...",
          "...APNPPPPNPA...",
          "....APPNNPPA....",
          ".....APPPPA.....",
          "......APPA......",
          ".......AA.......",
          "................",
          "................",
          "................"
        ]
    },
    vine: { down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AA........",
      ".....ANLA.......",
      "....ANLMA.......",
      "....ALMMA..A....",
      "..A..AQA..ARA...",
      ".ARA.AQOA.AQA.U.",
      ".AQAUAQOAAQOAAA.",
      "..AQAAQQOQOAQOA.",
      "..AQRQQRQQOOOA..",
      ".AQRQABBBAQOOA..",
      "UAQRABBABBAQOAU.",
      "AQRQAABBBAAQOOA.",
      "AQQRQQAAAQQOQOA.",
      ".AOQRQOQQOQOOA..",
      "AOQOQQOQOQOOQOOA",
      ".AAAAAAAAAAAAAA."
    ] },
    // ---- 原生の秘境（段階2、2026-10-25）。少しダークに：赤く光る目・するどい牙 ----
    // オオカミ：子オオカミより大きく、暗い灰色（大オオカミの毛の色）。背中が黒く、目が赤い
    wolf: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A..........A..",
          "..AA........AA..",
          "..AcdA....AdeA..",
          "..AccdAAAAddeA..",
          ".AccccdddddddeA.",
          ".AcKKcccdddKKeA.",
          ".AccccbbbbdddeA.",
          "..AccbbAAbbddA..",
          "..AdcbHAAHbdeA..",
          "..AddAAbbAAdeA..",
          "..AdddAbbAddeA..",
          "..AdddcAAcddeA..",
          "..AdeAcddcAdeA..",
          "..AdeAAddAAdeA..",
          "..AdeA.AA.AdeA..",
          "..AAAA....AAAA.."
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "..A..........A..",
          "..AA........AA..",
          "..AcdA....AdeA..",
          "..AccdAAAAddeA..",
          ".AccccdddddddeA.",
          ".AccccddeddddeA.",
          "..AcccdeeedddA..",
          "..AccdeeeeeddA..",
          "..AcddeeeeeddA..",
          "..AdddeeeeddeA..",
          "..AdddAcdAddeA..",
          "..AddAcddcAdeA..",
          "..AdeAAcdAAdeA..",
          "..AdeA.AA.AdeA..",
          "..AdeA....AdeA..",
          "..AAAA....AAAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "....A.A.........",
          "...AcAdA........",
          "...AcddA......A.",
          "..AdccddA....AdA",
          ".AccKccddAAAAdeA",
          "AbcccccdeeeeddeA",
          "AbbccccdddeeddA.",
          "AHAbbccdddddddA.",
          ".AHAccddddddddA.",
          "..AAcdddddddddA.",
          "...AdeAAAAAdeA..",
          "...AdeA...AdeA..",
          "..AdeA...AdeA...",
          "..AeeA...AeeA...",
          "..AAAA...AAAA..."
        ]
    },
    // ダークウィスプ（原生の秘境、段階3）：黒紫の炎のような霊。まんなかが明るく光り、白い目。すそが3つに分かれてゆれる
    dark_wisp: {
      down: [
          "................",
          "................",
          "................",
          "........A.......",
          ".......ALA......",
          "......ALMA......",
          ".....ALMMMA.....",
          "....AMMLLMMA....",
          "...AMMLLLLMMA...",
          "..AMMLLLLLLMMA..",
          "..AMMHHLLHHMMA..",
          ".AMMLHHLLHHLMMA.",
          ".AMMLLNNNNLLMMA.",
          ".AMMMLNNNNLMMMA.",
          "..AMMMLLLLMMMA..",
          "..AMMMMMMMMMMA..",
          "...AMMMMMMMMA...",
          "...AMAMMMMAMA...",
          "..AMA.AMMA.AMA..",
          "..AA..AMMA..AA..",
          ".......AA.......",
          "................",
          "................",
          "................"
        ],
      up: [
          "................",
          "................",
          "................",
          "........A.......",
          ".......ALA......",
          "......ALMA......",
          ".....ALMMMA.....",
          "....AMMLLMMA....",
          "...AMMLLLLMMA...",
          "..AMMLLLLLLMMA..",
          "..AMMLLLLLLMMA..",
          ".AMMLLLLLLLLMMA.",
          ".AMMLLNNNNLLMMA.",
          ".AMMMLNNNNLMMMA.",
          "..AMMMLLLLMMMA..",
          "..AMMMMMMMMMMA..",
          "...AMMMMMMMMA...",
          "...AMAMMMMAMA...",
          "..AMA.AMMA.AMA..",
          "..AA..AMMA..AA..",
          ".......AA.......",
          "................",
          "................",
          "................"
        ],
      side: [
          "................",
          "................",
          "................",
          "........A.......",
          ".......ALA......",
          "......ALMA......",
          ".....ALMMMA.....",
          "....AMMLLMMA....",
          "...AMMLLLLMMA...",
          "..AMMLLLLLLMMA..",
          "..AMMHLLLLLMMA..",
          ".AMMHHLLLLLLMMA.",
          ".AMMLLNNNNLLMMA.",
          ".AMMMLNNNNLMMMA.",
          "..AMMMLLLLMMMA..",
          "..AMMMMMMMMMMA..",
          "...AMMMMMMMMA...",
          "...AMAMMMMAMA...",
          "..AMA.AMMA.AMA..",
          "..AA..AMMA..AA..",
          ".......AA.......",
          "................",
          "................",
          "................"
        ]
    },
    // ワイルドボア：低くて横に広い。こげ茶の毛に、黒いたてがみ。白い牙と赤い目
    boar: {
      down: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "...A........A...",
          "..AvA......AvA..",
          "..AuvAAAAAAvuA..",
          ".AuuuwwwwwwuuuA.",
          ".AuuwwwwwwwwuuA.",
          ".AuKKuuuuuuKKuA.",
          ".AuuuuuuuuuuuuA.",
          "AHAuuuttttuuuAHA",
          "AHHAutAttAtuAHHA",
          ".AHAuuttttuuAHA.",
          "..AuuuuuuuuuuA..",
          "..AwvvAAAAvvwA..",
          "..AwwA....AwwA..",
          "..AAAA....AAAA.."
        ],
      up: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "...A........A...",
          "..AvA......AvA..",
          "..AuvAAAAAAvuA..",
          ".AuuuwwwwwwuuuA.",
          ".AuuuuwwwwuuuuA.",
          ".AuuuuvwwvuuuuA.",
          ".AuuuuvwwvuuuuA.",
          ".AuuuuuvvuuuuuA.",
          ".AuuuuuvvuuuuuA.",
          ".AvuuuuAuuuuuvA.",
          "..AvuuAwAuuuvA..",
          "..AwvvAAAAvvwA..",
          "..AwwA....AwwA..",
          "..AAAA....AAAA.."
        ],
      side: [
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          "................",
          ".....A.A........",
          "....AvAwAAAAA...",
          "...AuuvwwwwwwAA.",
          "..AuKuuvwwwwwwvA",
          ".AuuuuuuvvvvvvuA",
          "AttuuuuuuuuuuuvA",
          "AtAuuuuuuuuuuvwA",
          "AHHAuCCCCCCuuvwA",
          ".AHAuuCCCCuuvvA.",
          "..AAwuuuuuuvvwA.",
          "...AwvAAAAAvwA..",
          "...AwwA...AwwA..",
          "...AAAA...AAAA.."
        ]
    }
  };
  // ボス
  var WOLF = {
    stand: [
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "............AA......................................",
      "...........AcbA.AA..................................",
      ".........AAAbbAAccA.................................",
      ".......AAbcAAcAAccAAA...............................",
      "......AbAccAcAceedAedA..............................",
      "......AbAccAcAcceecdeA..............................",
      "......AbbAAccAcddcdddAAAA..AA..AA...................",
      "......AbbAAccAddddddeedAaAAabAAbbA.AA...............",
      ".....AbbdbccdcAddddddeeAaAAabAAbbAAcbA..............",
      "....AAbbAAAAccAdddddddeAabbbbcbbbccbcAAAAAAA........",
      "...AbbAAbbccAAAddddeddeeAcbbbbccbccbccccAbbbAA......",
      "..AbbbccccceccdAededeeAAbbcbcbccbccccccccAccccA.....",
      "AAAcbdcAAAccecdAdeedeeAbbcbccbcAAAAccccccAccccdA....",
      "bbbddcAKFcdddedAeedeeeAbccbcccAccccAccccdcAccddA....",
      "AAccccccccdddddAeeeeeeAbcccccAcccdccAdccdcAdddddA...",
      "AcccccddddddddAeeeeeeeAcccccAcdcddcddAcdddAdddddA...",
      "ccHKAHAddddddAcAeeeeeAcccccAcddcddddddAdddAdddddA...",
      "cAAAAAAAAdddAcccAeeeeAcccccAcdddddddddAddAddddddA...",
      "AddHddHAAAAAcccccAeeeAcccdcAddddddddddAddAddddddA...",
      ".AAAAAA..AAccccccAeeAAdccdcAddddddddddAdAddddddddA..",
      ".........AeaccccAeeeeeAcdddAddddddddddAA.AdddddddA..",
      "..........AAacccAeAeeAdddddAddddddddddA...AddddddA..",
      "..........AacaccAAAeeAdddddAAddddddddA.....AddddA...",
      "...........AadcdAAAAAddddAA..AdddddddA.....AddddA...",
      "...........AddddAddAAAAAA.....AddddddA......AAAA....",
      "...........AddddAddddA.........AAddddA..............",
      "...........AddddAddddA..........AAdddA..............",
      "...........AddddAddddA..........AAdddA..............",
      "...........AdddAAeeeeA..........AAdddA..............",
      "...........AdddAAeeeA.........AAAdddA...............",
      "..........AddddAeeeeA........AAdddddA...............",
      ".........AdddddAeeeeA........AAddddA................",
      "..........AdddAAeeeA.........AAddddA................",
      "...........AAA..AAA...........AAAAA.................",
      "...................................................."
    ],
    walkA: [
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "............AA......................................",
      "...........AcbA.AA..................................",
      ".........AAAbbAAccA.................................",
      ".......AAbcAAcAAccAAA...............................",
      "......AbAccAcAceedAedA..............................",
      "......AbAccAcAcceecdeA..............................",
      "......AbbAAccAcddcdddAAAA..AA..AA...................",
      "......AbbAAccAddddddeedAaAAabAAbbA.AA...............",
      ".....AbbdbccdcAddddddeeAaAAabAAbbAAcbA..............",
      "....AAbbAAAAccAdddddddeAabbbbcbbbccbcAAAAAAA........",
      "...AbbAAbbccAAAddddeddeeAcbbbbccbccbccccAbbbAA......",
      "..AbbbccccceccdAededeeAAbbcbcbccbccccccccAccccA.....",
      "AAAcbdcAAAccecdAdeedeeAbbcbccbcAAAAccccccAccccdA....",
      "bbbddcAKFcdddedAeedeeeAbccbcccAccccAccccdcAccddA....",
      "AAccccccccdddddAeeeeeeAbcccccAcccdccAdccdcAdddddA...",
      "AcccccddddddddAeeeeeeeAcccccAcdcddcddAcdddAdddddA...",
      "ccHKAHAddddddAcAeeeeeAcccccAcddcddddddAdddAdddddA...",
      "cAAAAAAAAdddAcccAeeeeAcccccAcdddddddddAddAddddddA...",
      "AddHddHAAAAAcccccAeeeAcccdcAddddddddddAddAddddddA...",
      ".AAAAAA..AAccccccAeeAAdccdcAddddddddddAdAddddddddA..",
      ".........AAaccccAeeeeeAcdddAddddddddddAA.AdddddddA..",
      "..........AcacccAeAeeAdddddAddddddddddA...AddddddA..",
      "..........AacaccAAAeeAdddddAAddddddddA.....AddddA...",
      "..........AcadcAeAAAAddddAA..AdddddddA.....AddddA...",
      "..........AcdddAAAdAAAAAA.....AdddddddA.....AAAA....",
      "..........AddddA.AddddA........AAAddddA.............",
      "..........AdddA..AddddA........AddAdddA.............",
      "..........AdddA...AdddA........AddAdddA.............",
      ".........AddddA...AeeeA.......AeeeAdddA.............",
      "........AAdddA....AeeeA.....AAeeeAAdddA.............",
      ".......AdddddA...AeeeeA....AeeeeAddddA..............",
      ".......AddddA....AeeeeA....AeeeeAddddA..............",
      ".......AddddA....AeeeeA....AeeeeAddddA..............",
      "........AAAA......AAAA......AAAA.AAAA...............",
      "...................................................."
    ],
    walkB: [
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "....................................................",
      "............AA......................................",
      "...........AcbA.AA..................................",
      ".........AAAbbAAccA.................................",
      ".......AAbcAAcAAccAAA...............................",
      "......AbAccAcAceedAedA..............................",
      "......AbAccAcAcceecdeA..............................",
      "......AbbAAccAcddcdddAAAA..AA..AA...................",
      "......AbbAAccAddddddeedAaAAabAAbbA.AA...............",
      ".....AbbdbccdcAddddddeeAaAAabAAbbAAcbA..............",
      "....AAbbAAAAccAdddddddeAabbbbcbbbccbcAAAAAAA........",
      "...AbbAAbbccAAAddddeddeeAcbbbbccbccbccccAbbbAA......",
      "..AbbbccccceccdAededeeAAbbcbcbccbccccccccAccccA.....",
      "AAAcbdcAAAccecdAdeedeeAbbcbccbcAAAAccccccAccccdA....",
      "bbbddcAKFcdddedAeedeeeAbccbcccAccccAccccdcAccddA....",
      "AAccccccccdddddAeeeeeeAbcccccAcccdccAdccdcAdddddA...",
      "AcccccddddddddAeeeeeeeAcccccAcdcddcddAcdddAdddddA...",
      "ccHKAHAddddddAcAeeeeeAcccccAcddcddddddAdddAdddddA...",
      "cAAAAAAAAdddAcccAeeeeAcccccAcdddddddddAddAddddddA...",
      "AddHddHAAAAAcccccAeeeAcccdcAddddddddddAddAddddddA...",
      ".AAAAAA..AAccccccAeeAAdccdcAddddddddddAdAddddddddA..",
      ".........AeacccccAeeeeAcdddAddddddddddAA.AdddddddA..",
      "..........AAacccdAAeeAdddddAddddddddddA...AddddddA..",
      "..........AacaccdAAeeAdddddAAddddddddA.....AddddA...",
      "...........AadcddAAAAddddAA..AddddddAA.....AddddA...",
      "............AddddAdAAAAAA.....AdddddAA......AAAA....",
      "............AddddAddA..........AAdddAA..............",
      ".............AdddAddA...........AdddAA..............",
      ".............AdddAdA............AdddAA..............",
      ".............AdddAeA...........AddddAA..............",
      ".............AdddAA..........AAAdddAeA..............",
      "............AddddAA.........AdddddAeA...............",
      "............AddddA..........AddddAeeA...............",
      "............AddddA..........AddddAeeA...............",
      ".............AAAA............AAAAAAA................",
      "...................................................."
    ],
  };
  var TREE = {
    stand: [
      ".....................AA..AgAg111g111AAA..A......................",
      "...............A..AAA11AAggggggg2212222AA3AAAAA.................",
      "..............A1AAgg11A1ggggggg112g112312A11222A................",
      "..............AAggg1gA12ggggg11AAg11223223A11221AA..............",
      ".............A1gg12gA212gg1122AttA112332333A122122A.............",
      "............A11g112gA222121221AttA1221223223A222233A............",
      "...........AA1g1222AA221223232AttAA23222423AA233313A............",
      "..........Ag1g11ggAttA2221111AAAAA2A223344AtuA121122A...........",
      "...........A1211g1AtAAA31AAAAggg122AAA3AA4AAAA223223A...........",
      "........A.AAA223312AgA1AAA112gg1211231A1AAA2gA224232A...A.......",
      ".......AgAg11A2AA1AAg11AA11gg1122122121A2A22A1A2A2AA1AAA2A......",
      "......AAggg222AA1A1122A2112g112232233222A22112AA1A111g112A......",
      ".....Ag1gg111233A2g12g1A21121123123233423A21223AgA21111211A.....",
      "..A.Ag11gg11211A2g11211A3121122122433433A3332333A4A22121122A....",
      ".A1A2112g11221A2g112122A3223223223434434A31333444A2322212233A...",
      "..A22212211233A111232212A43323233344444A212242334A21232112232A..",
      ".A2g132221222A12123322222A423A333AA444A2322343344A12233122333A..",
      "..A11222322233A3A22332A33AAAA1AAAg1AAAA34234AA444A22344223343A..",
      "..A121224434A44A1AAAAA3AA2AA11223112AA3AA3AA12AAA344342344444A..",
      "...A3222223A1AA2222322AAAA121232122223AA1Ag113222AA332334344A...",
      "....A22323A2A2211223333A2222211222323323A2122332221A3A34344A....",
      ".....A44434A1221223223A223223122233334334A2211232312A4A444A.....",
      "......AA44A11232233231A121123223233343344A22122433223A44AA......",
      "........AAA12333344333A221223342333443444A34223344433AAA........",
      ".........A323342323443A232233343334444444A343444434344A.........",
      "..........A333233434444A4444344434444444A344444434444A..........",
      "...AA......A343343444444AA444334344444AA444444344444A......AA...",
      "..AttAA.....A444344434444AAA43444444AAA443344344444A.....AAvvA..",
      "..AttttAAA...AAA444344AAAttuAAAAAAAAvwwAAA444444AAA...AAAvvvvA..",
      "...AAttutuAAAAAAAAAAAA.At2tuuvuuvwvvvwwwwAAAAAAAAAAAAAvvvvvAA...",
      ".....AAutuuuuuuuuuuAAAAAAAtuuvuuvwvvvwA2AAAAAvvvvvvvvvvvvAA.....",
      ".......AuuuuuuuuuuuvuvuvvuAuvuuuwvvvwAvvvvvvvvvvvvvvvvvvA.......",
      "........AAuuuuvuvuuvuvvvvvvAvuuuwvvvAvvvvvvvvvvvvvvvvvAA........",
      "..........AAAAvuvvvvvvvvvvvvAuuvvvvAvvvvvvvvvvvvvvAAAA..........",
      "..............AAAvvvvvvvvwwwwuuvvvvAwwwwvvvvvvvAAA..............",
      ".................AAAvvvvvvvAuwwvvvwwAvvvvvvvAAA.................",
      "....................AAAAvvwwwwuvvvwwwwvvAAAA....................",
      "......................AuAwwwgwwvvwwwgwwAA.......................",
      "......................AtuwwgBwwuwwwwBgwwA.......................",
      "......................AtutwwwwuuwvwwwwwwA.......................",
      "......................AtuttuvuuuwvvvwvwwA.......................",
      ".......................AtutuuvuuvwvvvwwwwA......................",
      ".......................AtttuuvtuvwvuvwwwvA......................",
      ".......................AtutuwuwuwuwuwwwwwA......................",
      "........................AutuwwwwwwwwwwwwwwA.....................",
      "........................AutuuwwwwwwwvwwwwwA.....................",
      "........................AttuvwwwwwwwwvwwwwA..AAA................",
      ".................AAAA...AttuvwwwwwwwwvwwwwAAAwwwA...............",
      "................AvvvvAAAuttuvuuuwvvvwvwwwAwwwwwwA...............",
      "................AvvwvvwAtttvuutvvvvvvvw2vAwwwwAA................",
      ".................AAwwwwAt2tvuuuvvvvwvv2wwAwwwA..................",
      "...................AAwAutA2vuuuvvvvwvAAwAwwAA...................",
      ".....................AAAAttAuuuvvvvwAttAAAA.....................",
      "....................AAAtttttAuuvvvvAuuuuuAAA....................",
      "..................AAttttutuutAuuwvAuuuuuuuvuAA..................",
      "...............AAAtuttutuuuuuAAAAAuuuvuuvuvvvvAAA...............",
      ".............AAutuuuuuuuuuuuAuvuvvuvvvvvvvvvvvvvvAA.............",
      "............AuuuuuuuuuuuuvuAAuvvvvvvvvvvvvvvvvvvvvvAAA..........",
      "..........AAuuuuuuuuvAAAAAAAvvvvvAvvvvAAAAAvvvvvvvvvvvAA........",
      "........AAuuuvuAAAAAA......AvvvvvAAvvvvA...AAAAAAvvvvvvvA.......",
      ".......AvuvvAAA............AvvvAA..AAvvvA........AAAAAvvA.......",
      ".......AvvAA..............AvvvA......AvvA.............AA........",
      "........AA................AvvA........AA........................",
      "...........................AA..................................."
    ],
    sway: [
      "...................A....A.AAAgg1g1211A2A.A......................",
      "..................A1AAAAAAg1g112212g112gA1AAAAA.A...............",
      ".................AA1gg1A1g11111g112112g112A3A11A2A..............",
      ".............A.AAg1ggAA121112121AA212211223A2g1222A.A...........",
      "............A1Aggg1gA1122212221AttA312223312A112312A3A..........",
      ".............A11g11ggA12gg12212AttA1223312222A223222A...........",
      ".............A2g12g1AA11g112232AAtAA23412232AA222223A...........",
      "............Ag111g1AttA211A233A11AA2AA32234AuuA222333A..........",
      "............A111221AAAA33A1AAA11222222A4444AAuA233343A..........",
      "........AA.A112A223AggAAAAA2gg1g1212333AAAAA2A2433423A..A.......",
      ".......AggAAAAA2A12AAg121A22g1g111223122A3A22AA3A23AAAAA1A.A....",
      ".......Agg11222AA2Agg122A2221111222312234A22122A2AA221111AA3A...",
      "....A.A11gg1g1111Agg1121A2311233333233323A232232A1Ag1112312A....",
      "...A1Ag12g111111Agg11221A3312222223334233A3323323A2A11122223A...",
      "..A2Ag112112312A21122332A3332323233444334A223342233A112232333A..",
      "...A21123212323A112231223A34444334344334A223332333A12122333444A.",
      "..A212222122233A1223322334A44A43A4A4434A23334433434A1223322344A.",
      "...A22222223334A32333AA2344AA1AA1A2AAAA32234A4AA44A22233423344A.",
      "...A212232223A4AAAAAA22A32A2Ag1122333AAA4AAAgA22AA232343433434A.",
      "....A2232333A1A112g1133AAAAgg21122131233A11g11233AAA343343444A..",
      ".....A34334A1Ag122112331A11g1132212222312A2122333112A4344444A...",
      "......A44434Ag113122122A112112321223233223A2211231223A34444A....",
      ".......AA34A31123223222A331223332334444444A22122322334A44AA.....",
      ".........AAA1133322232A3312232323334434444A23223233433AAA.......",
      "...........A12222333323A422343333344444444A23233333434A.........",
      "...........A223233434334A4443333344343444A234334334444A.........",
      "...AA.......A344344344444AA434434434444AA444434344444A.....AA...",
      "..AttAA......A443444444444AAA44444444AAA443344344444A....AAvvA..",
      "..AttttAAA....AAA444444AAAtuuAAAAAAAAwwwAAA444444AAA..AAAvvvvA..",
      "...AAttutuAAAAAAAAAAAAAAt2tuuvuuvwvvvwwwwA.AAAAAAAAAAAvvvvvAA...",
      ".....AAutuuuuuuuuuuAAAAAAAtuuvuuvwvvvwA2AAAAAvvvvvvvvvvvvAA.....",
      ".......AuuuuuuuuuuuvuvuvvuAuvuuuwvvvwAvvvvvvvvvvvvvvvvvvA.......",
      "........AAuuuuvuvuuvuvvvvvvAvuuuwvvvAvvvvvvvvvvvvvvvvvAA........",
      "..........AAAAvuvvvvvvvvvvvvAuuvvvvAvvvvvvvvvvvvvvAAAA..........",
      "..............AAAvvvvvvvvwwwwuuvvvvAwwwwvvvvvvvAAA..............",
      ".................AAAvvvvvvvAuwwvvvwwAvvvvvvvAAA.................",
      "....................AAAAvvwwwwuvvvwwwwvvAAAA....................",
      "......................AuAwwwgwwvvwwwgwwAA.......................",
      "......................AtuwwgBwwuwwwwBgwwA.......................",
      "......................AtutwwwwuuwvwwwwwwA.......................",
      "......................AtuttuvuuuwvvvwvwwA.......................",
      ".......................AtutuuvuuvwvvvwwwwA......................",
      ".......................AtttuuvtuvwvuvwwwvA......................",
      ".......................AtutuwuwuwuwuwwwwwA......................",
      "........................AutuwwwwwwwwwwwwwwA.....................",
      "........................AutuuwwwwwwwvwwwwwA.....................",
      "........................AttuvwwwwwwwwvwwwwA..AAA................",
      ".................AAAA...AttuvwwwwwwwwvwwwwAAAwwwA...............",
      "................AvvvvAAAuttuvuuuwvvvwvwwwAwwwwwwA...............",
      "................AvvwvvwAtttvuutvvvvvvvw2vAwwwwAA................",
      ".................AAwwwwAt2tvuuuvvvvwvv2wwAwwwA..................",
      "...................AAwAutA2vuuuvvvvwvAAwAwwAA...................",
      ".....................AAAAttAuuuvvvvwAttAAAA.....................",
      "....................AAAtttttAuuvvvvAuuuuuAAA....................",
      "..................AAttttutuutAuuwvAuuuuuuuvuAA..................",
      "...............AAAtuttutuuuuuAAAAAuuuvuuvuvvvvAAA...............",
      ".............AAutuuuuuuuuuuuAuvuvvuvvvvvvvvvvvvvvAA.............",
      "............AuuuuuuuuuuuuvuAAuvvvvvvvvvvvvvvvvvvvvvAAA..........",
      "..........AAuuuuuuuuvAAAAAAAvvvvvAvvvvAAAAAvvvvvvvvvvvAA........",
      "........AAuuuvuAAAAAA......AvvvvvAAvvvvA...AAAAAAvvvvvvvA.......",
      ".......AvuvvAAA............AvvvAA..AAvvvA........AAAAAvvA.......",
      ".......AvvAA..............AvvvA......AvvA.............AA........",
      "........AA................AvvA........AA........................",
      "...........................AA..................................."
    ],
    windup: [
      ".....................AA..AgAg111g111AAA..A......................",
      "...............A..AAA11AAggggggg2212222AA3AAAAA.................",
      "..............A1AAgg11A1ggggggg112g112312A11222A................",
      "..............AAggg1gA12ggggg11AAg11223223A11221AA..............",
      ".............A1gg12gA212gg1122AttA112332333A122122A.............",
      "............A11g112gA222121221AttA1221223223A222233A............",
      "...........AA1g1222AA221223232AttAA23222423AA233313A............",
      "..........Ag1g11ggAttA2221111AAAAA2A223344AtuA121122A...........",
      "...........A1211g1AtAAA31AAAAggg122AAA3AA4AAAA223223A...........",
      "........A.AAA223312AgA1AAA112gg1211231A1AAA2gA224232A...A.......",
      ".......AgAg11A2AA1AAg11AA11gg1122122121A2A22A1A2A2AA1AAA2A......",
      "......AAggg222AA1A1122A2112g112232233222A22112AA1A111g112A......",
      ".....Ag1gg111233A2g12g1A21121123123233423A21223AgA21111211A.....",
      "..A.Ag11gg11211A2g11211A3121122122433433A3332333A4A22121122A....",
      "AA1A2112g11221A2g112122A3223223223434434A31333444A2322212233A.AA",
      "ttA22212211233A111232212A43323233344444A212242334A21232112232Att",
      "tttA132221222A12123322222A423A333AA444A2322343344A1223312233Attt",
      "AtttA222322233A3A22332A33AAAA1AAAg1AAAA34234AA444A223442233AtttA",
      ".AtttA224434A44A1AAAAA3AA2AA11223112AA3AA3AA12AAA344342344AtttA.",
      "..AtttA2223A1AA2222322AAAA121232122223AA1Ag113222AA332334AtttA..",
      "...AtttAA3A2A2211223333A2222211222323323A2122332221A3A3AAtutA...",
      "....AttttAAA1221223223A223223122233334334A2211232312AAAuutuA....",
      ".....AtttttA1232233231A121123223233343344A2212243322AutuuuA.....",
      "......AtttttAA33344333A221223342333443444A34223344AAuuuuuA......",
      ".......AttttttAA323443A232233343334444444A343444AAuuuuuuA.......",
      "........AtttttttAA34444A4444344434444444A34444AAuuuuuvuA........",
      ".........AAtttttttA44444AA444334344444AA44444AuuvuvuuAA.........",
      "...........AtttttttAA4444AAA43444444AAA4433AAvvuvuvvA...........",
      "............AtutuututAAAAttuAAAAAAAAvwwAAAAvuvvvvvvA............",
      ".............AAuuuuuuuuAA2tuuvuuvwvvvwwAAvvvvvvvvAA.............",
      "...............AuuuuuuuuuAtuuvuuvwvvvwA2vvvvvvvvA...............",
      "................AuuvuvuvvuAuvuuuwvvvwAvvvvvvvvvA................",
      ".................AuvuvvvvvvAvuuuwvvvAvvvvvvvvvA.................",
      "..................AAvvvvvvvvAuuvvvvAvvvvvvvvAA..................",
      "....................AvvvvwwwwuuvvvvAwwwwvvvA....................",
      ".....................AvvvvvAuwwvvvwwAvvvvvA.....................",
      "......................AAvvwwwwuvvvwwwwvvAA......................",
      "......................AuAwwwgwwvvwwwgwwAA.......................",
      "......................AtuwwgBwwuwwwwBgwwA.......................",
      "......................AtutwwwwuuwvwwwwwwA.......................",
      "......................AtuttuvuuuwvvvwvwwA.......................",
      ".......................AtutuuvuuvwvvvwwwwA......................",
      ".......................AtttuuvtuvwvuvwwwvA......................",
      ".......................AtutuwuwuwuwuwwwwwA......................",
      "........................AutuwwwwwwwwwwwwwwA.....................",
      "........................AutuuwwwwwwwvwwwwwA.....................",
      "........................AttuvwwwwwwwwvwwwwA..AAA................",
      ".................AAAA...AttuvwwwwwwwwvwwwwAAAwwwA...............",
      "................AvvvvAAAuttuvuuuwvvvwvwwwAwwwwwwA...............",
      "................AvvwvvwAtttvuutvvvvvvvw2vAwwwwAA................",
      ".................AAwwwwAt2tvuuuvvvvwvv2wwAwwwA..................",
      "...................AAwAutA2vuuuvvvvwvAAwAwwAA...................",
      ".....................AAAAttAuuuvvvvwAttAAAA.....................",
      "....................AAAtttttAuuvvvvAuuuuuAAA....................",
      "..................AAttttutuutAuuwvAuuuuuuuvuAA..................",
      "...............AAAtuttutuuuuuAAAAAuuuvuuvuvvvvAAA...............",
      ".............AAutuuuuuuuuuuuAuvuvvuvvvvvvvvvvvvvvAA.............",
      "............AuuuuuuuuuuuuvuAAuvvvvvvvvvvvvvvvvvvvvvAAA..........",
      "..........AAuuuuuuuuvAAAAAAAvvvvvAvvvvAAAAAvvvvvvvvvvvAA........",
      "........AAuuuvuAAAAAA......AvvvvvAAvvvvA...AAAAAAvvvvvvvA.......",
      ".......AvuvvAAA............AvvvAA..AAvvvA........AAAAAvvA.......",
      ".......AvvAA..............AvvvA......AvvA.............AA........",
      "........AA................AvvA........AA........................",
      "...........................AA..................................."
    ],
  };

  // 瘴気の森のボス（段階4、2026-10-21）：大ガマ（56×40）と沼の魔女（34×46）。図形をならべて明るさをつけてから1点ずつの地図にした。
  // 2026-10-21 保護者の感想（可愛らしいので、もうちょっとダークに）で描き直した：
  //   大ガマ＝にごった黒緑の肌といぼ、赤く光る細い目、ぎざぎざの歯とよだれ、紫の毒袋
  //   沼の魔女＝やせた灰色の顔、くぼんで赤く光る目、長い白髪、ぼろぼろの黒い服、頭がい骨の杖
  // 色はボスごとの一覧（BOSS_PAL）を使う（ほかの敵と同じ文字でも、ちがう色）
  var BOSS_PAL = {
    roc_boss: { A: "#140c1c", "1": "#3a2414", "2": "#5e3a20", "3": "#8a5a32", "4": "#b8844a", "5": "#e0b878", f: "#2a1a10", w: "#f4f0e8", W: "#c8c4bc", g: "#8a8a96", y: "#f0c040", Y: "#b07a20", r: "#e03030", R: "#801818", b: "#6a7a8a", B: "#9aaabc" },   // 大怪鳥（2026-11-09）
    raff_boss: { A: "#140c1c", "1": "#5a1420", "2": "#8a2030", "3": "#c83a3a", "4": "#e86a5a", "5": "#f8a890", w: "#f4e8d8", W: "#c8b8a8", c: "#2a0e1a", C: "#5a2a3a", D: "#3a1626", s: "#e8d8c0", g: "#2e5c34", G: "#4e8a40", h: "#8ac85a", p: "#b46ad8", P: "#e0b0ff" },   // ラフレシア（2026-11-08）
    spider_boss: { A: "#140c1c", c: "#7ad8f8", C: "#e8fbff", b: "#4a8ad8", B: "#2a4a9a", v: "#8a6ad8", g: "#5a4e70", G: "#342c46", h: "#7e72a0", l: "#7a6a96", L: "#4e4266", e: "#ff3a3a", w: "#e8e0d0" },   // 水晶の大グモ（2026-11-15）
    wdragon_boss: { A: "#140c1c", m: "#3a8ac8", M: "#22609a", N: "#143c6a", s: "#8cd0f0", b: "#d8ecd0", B: "#a8c4a8", f: "#48c8b8", F: "#2a8a88", h: "#e8dcb0", e: "#f8e060", w: "#f0f4f8", r: "#c84a5a", k: "#140c1c" },   // 水竜（2026-11-19）
    levia_gj: { A: "#06060e", m: "#1e3a5a", M: "#132842", N: "#0a1628", s: "#3a6a8c", b: "#4a3a6a", B: "#33264c", f: "#2a5a7a", F: "#8a1e3a", h: "#d8b050", e: "#ffcc30", w: "#ff4020", r: "#c84a5a", k: "#ff4020" },   // リヴァイアサン（2026-12-01）
    garuda_gj: { A: "#0c0612", "1": "#1c1028", "2": "#2e1a40", "3": "#4a2a62", "4": "#6a3482", "5": "#8e2442", f: "#140a1c", w: "#4a4258", W: "#2c2638", g: "#9a2838", y: "#e8b040", Y: "#9a6a18", r: "#ff3a2a", R: "#ffe070", h: "#d8d0c0", H: "#8a8070" },   // ガルーダ（2026-11-30）
    cerberus_gj: { A: "#140c1c", "1": "#241e34", "2": "#3a3250", "3": "#584e74", "4": "#8276a0", "5": "#a89cc4", r: "#ff3a2a", R: "#7a1420", m: "#c8304a", w: "#f4eee0", c: "#6a4a22", C: "#e8c050", y: "#fff0a0", o: "#ffa030", f: "#e8461c", F: "#9a1e10" },   // ケルベロス（幻獣。2026-11-22）
    fdragon_boss: { A: "#140c1c", m: "#c8381c", M: "#8a2014", N: "#5a120c", s: "#f07040", b: "#f0b050", B: "#c8803a", f: "#7a1a10", F: "#a82a16", h: "#2a1a1a", e: "#ffe060", w: "#f8f0e0", r: "#ffb030", k: "#140c1c" },   // 紅蓮の竜（2026-11-20）
    giant_boss: { A: "#140c1c", m: "#8a4430", M: "#62291e", N: "#3a1610", s: "#b8643e", g: "#ffb030", G: "#f06a18", f: "#fff2a0", F: "#ffb030", R: "#e8501a", e: "#fff2a0", k: "#2a0c08", b: "#3a2c2c", B: "#c8a040" },   // 炎の巨人（2026-11-20）
    octo_boss: { A: "#140c1c", m: "#e08ab8", M: "#c05a8a", N: "#7a2a5a", s: "#f8c8e4", t: "#c05a8a", T: "#7a2a5a", w: "#f8d8ea", e: "#f0e060", k: "#140c1c" },   // 大ダコ（2026-11-18）
    crab_boss: { A: "#140c1c", r: "#c84a3a", R: "#7a2424", o: "#f08a6a", p: "#d85a40", P: "#8a2a2a", w: "#ffc0a0", l: "#b04a3a", L: "#6a2020", e: "#f0e060", k: "#140c1c", c: "#5aa8e8", C: "#c8f0ff" },   // ヨロイガニ（2026-11-15）
    dwarf_boss: { A: "#140c1c", o: "#f0d070", O: "#c8a040", Q: "#8a6a2a", g: "#b8c0cc", G: "#7a8494", K: "#4a5060", s: "#e4a672", S: "#b86f50", r: "#d0502c", R: "#902a1c", c: "#a82a2a", C: "#5e1620", n: "#3e8948", N: "#265c42", b: "#8a5a32", B: "#5e3a20", e: "#3ad070", w: "#e6d5a2", W: "#a8905a" },   // ドワーフキング（2026-11-07）
    bandit_boss: { A: "#181425", B: "#193c3e", C: "#262b44", D: "#3e2731", E: "#265c42", F: "#3a4466", G: "#733e39", H: "#a22633", I: "#3e8948", J: "#ff0044", K: "#5a6988", L: "#e43b44", M: "#b86f50", N: "#f77622", O: "#8b9bb4", P: "#feae34", Q: "#f6757a", R: "#e4a672", S: "#fee761", T: "#c0cbdc" },   // 盗賊のおかしら（2026-11-03 保護者の絵）
    frog_boss: { A: "#0c0810", F: "#5a6a3a", G: "#3e4a2a", H: "#283220", I: "#141a10", J: "#7a7048", c: "#5a5236", L: "#a050d0", M: "#3a1a5a", N: "#e8c8ff", B: "#ffe070", K: "#e02020", T: "#d8d0b8", W: "#9ad040" },
    witch_boss: { A: "#0c0810", a: "#4a3862", b: "#2e2244", c: "#1a1428", n: "#6a1e44", y: "#c8a850", Y: "#7a6430", w: "#ece6d8", W: "#b4ac9a", X: "#76705f", e: "#b8c0ac", E: "#8e9886", D: "#606a5c", F: "#3a4236", K: "#ff3a2a", k: "#ffd0b0", Z: "#24141a", T: "#ddd4b2", m: "#1a0a10", Q: "#44345a", R: "#2c2240", S: "#1c1528", M: "#110b1a", V: "#7a5532", U: "#4e331b", u: "#2a1a0c", L: "#eee6ce", l: "#b6ae96", j: "#6e6654", g: "#d48aff", G: "#8a3ac8", p: "#86e8b0", P: "#2e7a52", B: "#3c2618" },
    snowgolem_boss: { A: "#141018", a: "#f4f8fc", b: "#d6e0ec", c: "#a8b8cc", d: "#6e7e96", g: "#bfe6f8", h: "#7ab8dc", e: "#9ff4ff", f: "#2e9ab8", k: "#3a4458" },   // スノーゴーレム（2026-11-09）：ゴーレムの絵を雪の色に。苔のところは氷
    // 氷牙獣（2026-11-09）：大オオカミの絵を、白い毛・青い影・水色に光る目に（大オオカミの色は PAL の a〜e・K・F・H）
    icefang_boss: { A: "#0e1424", a: "#ffffff", b: "#e4f2fa", c: "#a8cce4", d: "#6e94b8", e: "#3e5a80", K: "#5ff0ff", F: "#bff8ff", H: "#ffffff" },
    golem_boss: { A: "#141018", a: "#968f7e", b: "#6c665a", c: "#4a463e", d: "#2a2724", g: "#6a8e42", h: "#3e5a2a", e: "#9ff4ff", f: "#2e9ab8", k: "#24201c" },
    elf_boss: { A: "#120c18", h: "#d8a072", s: "#b8825a", S: "#8a5a3a", t: "#5e3a26", L: "#7a3440", w: "#f6f4fa", W: "#c8c4d8", x: "#8a86a0", o: "#6a5896", O: "#3e3260", P: "#231b36", c: "#6e2c88", C: "#3a164e", q: "#9a48b8", m: "#e2e6f0", M: "#9298ae", n: "#5c6278", r: "#ff3a50", R: "#a01828", v: "#f4e8ec", g: "#c890ff", G: "#7032b8", B: "#4a2e22", b: "#6e4630", f: "#ece4d4" }
  };
  var FROGB = {
    stand: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "..............AAAAAA................AAAAAA..............",
      "............AAFFFFFGAA............AAFFFFFGAA............",
      "...........AFIIIIIIIIIA..........AFIIIIIIIIIA...........",
      "...........AFFFFFGGGHHAAAAAAAAAAAAFFFFFGGGHHA...........",
      "...........AFFAAAAAAAHFFFFFFFFFFFFFFAAAAAAAHA...........",
      "...........AGGAKKBKKAIFFFFIFFFFFIFGGAKKBKKAIIA..........",
      "...........AGGAAAAAAAIFFFFIFFFFFIGGGAAAAAAAIIA..........",
      "..........AFHHHHHHIIIIFFFFHFFFFFHGHHHHHHIIIIHA..........",
      ".........AFFFFHHIIIIHFFFFFHFFGGGHGGGHHIIIIHHHHA.........",
      "........AFFFFFFFFFFGFFFFFFFGGGGGGGGGGGGHHHHHHHHA........",
      ".......AFFFFFFFFFFFFIFFFGGGGGGGGGGGGIGHHHHHHHHIIA.......",
      ".......AFFFFFFFFFFFFGGGGGGGGGGGGGGGHHHHHHHHHHIIIA.......",
      "......AFGFFFFFFGGGGGGGGGGGGGGGGGGHHHHHHHHHHIIIIIHA......",
      ".....AFFLLLLGGGGGGGGGGGGGGGGGGHHHHHHHHHHHIIILLLLHHA.....",
      "....AFFLLLLAAAGGGGGGGGGGGGHHHHHHHHHHHHHIIIIAAALLMHHA....",
      "...AFFFLLNLLMGAAAAGGGGHIHHHHHHHHGHHHIIIAAAALLNLLMHHIA...",
      "...AFFFLLLMMMHHTAAAAAAAAAAAAAAAAAAAAAAATAATLLLMMMHHIA...",
      "..AFFFFLMMMMMHHHHHTAATAATAATAATAATAATAAIIIILMMMMMHIIIA..",
      "..AFFFFFMMMMFFFHHHHHWHHHIIIIIIIIIIIWIIIIIHHHMMMMHIIIIA..",
      "..AGFFFFFFFFFGGGGGGIWIIIIIIIIIIIIIIWIHGHHHHHHHHIIIIIIA..",
      ".AFGGGGGGGGGGGGGGIGGWJJJJJJJJJJJJJJHHHHIHHHHHHIIIIIIIGA.",
      "AFFFGGGGGGGGGGGGGJJJJJJJJJJJJJJJJJJJJJcHHHHHIIIIIIIIGGHA",
      "FFFFGGGGGGGGGGGJJJJJJJJJJJJJJJJJJJJJJJcccHIIIIIGIIIIGGHH",
      "FFFFFGGGIGGGGGJJJJJJJJJJJJJJJJJJJJJJJcccccIIIIIIIIIGGHHH",
      "FFFFFGGGGGGGGJJJJJJJJJJJJJJJJJJJJJcccccccccIIIIIIIGGHHHH",
      "FGGGGGGHHHHHHJJJJJJJJJJJJJJJJJJccccccccccccIIIIIIGHHHHHI",
      "GGGGGGGGHHHFFFGJJJJJJJJJJJcccccccccccccccFFFGIIIHHHHHIII",
      "GGGGGHHHHFFFFFGGHJJJcccccccccccccccccccFFFFFGGHHHHHHIIII",
      "AHHHHHHHHFFFGGGHHccccccccccccccccccccccFFFGGGHHHHHIIIIIA",
      ".AHHHHHIIGGGGHHHIIIIIccccccccccccccIIIIGGGGHHHIIIIIIIIA.",
      "..AAIIIIIGHHHHIIIAAAAIIIIIIIIIIIIIIAAAAGHHHHIIIIIIIIAA..",
      "....AAAAAATIITIATA...AAAAAAAAAAAAAA....ATIITIATAAAAA....",
      "..........AAAAA.A.......................AAAAA.A........."
    ],
    crouch: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "..............AAAAAA................AAAAAA..............",
      "............AAFFFFFGAA............AAFFFFFGAA............",
      "...........AFIIIIIIIIIA..........AFIIIIIIIIIA...........",
      "...........AFFFFFGGGHHAAAAAAAAAAAAFFFFFGGGHHA...........",
      "...........AFFAAAAAAAHFFFFFFFFFFFFFFAAAAAAAHA...........",
      "...........AGGAKKBKKAIFFFFFFFFFFFFGGAKKBKKAIA...........",
      "...........AGGAAAAAAAIFFFFFFFFFFFGGGAAAAAAAIA...........",
      "..........AFHHHHHHIIIIFFFFIFFFFFIGHHHHHHIIIIIA..........",
      ".........AFFFFHHIIIIIFFFFFIFFGGGIGGGHHIIIIHHIHA.........",
      "........AFFFFFHFFFFGHFFFFFHGGGGGHGGGGGHHHHHHHHHA........",
      ".......AFFFFFFHFFFFFIFFFGGHGGGGGHGGGIGHHHHHHHHIIA.......",
      ".......AFFFFFFFFFFFFGGGGGGGGGGGGGGGHHHHHHHHHHIIIA.......",
      ".....AAFGFFFFFFGGGGGGGGGGGGGGGGGGHHHHHHHHHHIIIIIHAA.....",
      "....AFFFLLLLGGGGGGGGGGGGGGGGGGHHHHHHHHHHHIIILLLLHHHA....",
      "...AFFFLLLLAAAGGGGGGGGGGGGHHHHHHHHHHHHHIIIIAAALLMHHHA...",
      "..AFFFFLLNLLMGAAAAGGGGHIHHHHHHHHGHHHIIIAAAALLNLLMHHHHA..",
      ".AFFFFFLLLMMMHHTAAAAAAAAAAAAAAAAAAAAAAATAATLLLMMMHHHHIA.",
      "AFFFFFFLMMMMMHHHHHTAATAATAATAATAATAATAAIIIILMMMMMHHHIIIA",
      "AFFFFFFFMMMMFFFHHHHHWHHHIIIIIIIIIIIWIIIIIHHHMMMMHHHIIIIA",
      "AGFFFFFFFFFGGGGGGGGIWIIIIIIIIIIIIIIWIHGHHHHHHHHHHIIIIIIA",
      "AGGGGGGGGGGGGGGGGIGGWJJJJJJJJJJJJJJHHHHIHHHHHHHIIIIIIIIA",
      "AFGGGGGGGGGGGGGGGJJJJJJJJJJJJJJJJJJJJJcHHHHHIIIIIIIIIIHA",
      "FFFGGGGGGGGGGGGJJJJJJJJJJJJJJJJJJJJJJJcccIIIIIIGIIIIIGHH",
      "FFFFGGGGIGGGGGJJJJJJJJJJJJJJJJJJJJJJJcccccIIIIIIIIIIGHHH",
      "FFFFFHHHHHHHHJJJJJJJJJJJJJJJJJJJJJcccccccccIIIIIIIIGHHHH",
      "FGGGGGGHHHHHHJJJJJJJJJJJJJJJJJJccccccccccccIIIIIIGHHHHHI",
      "GGGGGGGGHHHFFFGJJJJJJJJJJJcccccccccccccccFFFGIGGHHHHHIII",
      "GGGGGHHHHFFFFFGGHJJJcccccccccccccccccccFFFFFGGHHHHHHIIII",
      "AHHHHHHHHFFFGGGHHAAAccccccccccccccccAAAFFFGGGHHHHHIIIIIA",
      ".AHHHHHIIGGGGHHHIA..AAAAAAAAAAAAAAAA..AGGGGHHHIIIIIIIIA.",
      "..AAIIIIIGHHHHIIIA....................AGHHHHIIIIIIIIAA.."
    ]
  };
  // 原生の秘境の中ボス（段階4、2026-10-25）：ゴーレム（48×52、正面）。図形をならべて明るさをつけてから1点ずつの地図にした。
  // 2026-10-26 保護者の感想（体型にメリハリ、顔をゴツく）で描き直した：広い肩と胸・くびれた腰・どっしりした腰と太い脚、
  //   四角い頭に張り出した眉の岩・くぼんだ穴の中で青く光る目・鼻の岩・への字の口・横に広いあご。肩に苔、胸に光るしるし。
  // frame：stand・walkA・walkB・lift（両うでを上げる。岩石投げ）・swing（ぶん回し）・punchL・punchR（3回攻撃）
  var GOLEM = {
    stand: [
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "...................AAAAAAAAAA...................",
      "..................AggaggaggccA..................",
      ".................AccccccccccddA.................",
      "................AddddddddddddddA................",
      "...............AaaaaaaaaaaaaaaccA...............",
      "..............AcaaaaaaaaaaaaaaacdA..............",
      "..............AccccccccccccccccddA..............",
      ".........AAAA..AccccccccccccccddA..AAAA.........",
      "......AAAghccAAAAdfeeddacddeefdAAAAggccAAA......",
      ".....AhgghgghgcdAddddddbcddddddAchgghgghccA.....",
      "....AhgghgghggcdaaaaaadbcdaaaaccdgghgghggccA....",
      "....AgghgghggcdaabbbbbbbbbbbbbbccdhgghgghccA....",
      "....AghkghgghcdabbbbbdbbbbdbbbbccdgghgghgccA....",
      "...AghggkgghgcdcbbbbkkkkkkkkbbbcddghgghgghccA...",
      "...AccccbbbbbcdccbbkbbbbbbbbkbbdddkbbbbbccddA...",
      "...AcdddccbbbbcdccccccccccccccdddkbbbbccddddA...",
      "...AAaccddbbbkbcdccccccccccccdddakbbbbddaccAA...",
      "..AaaaaaccdbbbkcdddddddddddddddcbbbbcdaaaaaccA..",
      "..AaabbbccdbbcckddaaaaaafaaaacdccccbcdaabbbccA..",
      ".AabbbbbbccdccdkdbbbbbbfefbbbbcdcccddabbbbbbccA.",
      ".AabbbbbbccdddddabbbbbfeeefbbbbadddddabbbbbbccA.",
      ".AabbbbbbccddaaabbbbbbbfefbbbbbbaaaddabbbbbbccA.",
      ".AabbbbbbccdabbbbbbbbbbbfbbbbbbbbbbcdabbbbbbccA.",
      ".AabcccccccdbbbbbbbbbbbbcbbbbbbbbbbcdabcccccccA.",
      ".AccddddddddcccbbbbbbbbbcbbbbbbbbccddccdddddddA.",
      ".AddaahccddAcccccccccccccccckcccccddAddaahccddA.",
      ".AhaaaahaccAAAAcccccccccccckcccddAAAAhaaaahaccA.",
      "AaahbbbbbaccA..AAddkdddddddkdddAA..AaahbbbbbaccA",
      "AabbbbbbbbccA...AaaakaaaaaaaaccA...AabbbbbbbbccA",
      "hbbbbbbbbbbccA..AcbbbbbbbbbbbcdA..Ahbbbbbbbbbbcc",
      "abbbbbbbbbbccAAAcccbbbbbbbbbbddcAAAabbbbbbbbbbcc",
      "abbbbbbbbbbccAaaccccccccccccddaaccAabbbbbbbbbbcc",
      "abbbbbbbbbbccAakkccccccccccddaabccAabbbbbbbbbbcc",
      "abbbbbbbbbbccdbbbkaaaaaaaaaaaabkbcdabbbbbbbbbbcc",
      "cbbbbbbbbbbcddbbbbbaaaaaaaaaabkbbcdcbbbbbbbbbbcd",
      "cbbbbbbbbbbcddccbbbbbbbbbbbbbbbbdddcbbbbbbbbbbcd",
      "AcbbbbbbbbcdddccccccccccccccccccddddcbbbbbbbbcdA",
      "AcccbbbbbcdddbddccccccccccccccddddcdcccbbbbbcddA",
      ".AcccccccdddbbaaddddddAAAAddddddaabcdcccccccddA.",
      "..AAcccddAAabbbbaaaaccA..AaaaaaabbbccAAcccddAA..",
      "....AAAAA.AabbbbbbbbccA..AabbbbbbbbccA.AAAAA....",
      "..........AcbbbbbbbbcdA..AcbbbbbbbbcdA..........",
      "..........AccbbbbbbbddA..AccbbbbbbbddA..........",
      "...........AcccccccddA....AcccccccddA...........",
      "............AcccccddA......AcccccddA............",
      ".............AAAAAAA........AAAAAAA............."
    ],
    walkA: [
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "...................AAAAAAAAAA...................",
      "..................AggaggaggccA..................",
      ".................AccccccccccddA.................",
      "................AddddddddddddddA................",
      "...............AaaaaaaaaaaaaaaccA...............",
      "..............AcaaaaaaaaaaaaaaacdA..............",
      "..............AccccccccccccccccddA..............",
      ".........AAAA..AccccccccccccccddA..AAAA.........",
      "......AAAghccAAAAdfeeddacddeefdAAAAggccAAA......",
      ".....AhgghgghgcdAddddddbcddddddAchgghgghccA.....",
      "....AhgghgghggcdaaaaaadbcdaaaaccdgghgghggccA....",
      "....AgghgghggcdaabbbbbbbbbbbbbbccdhgghgghccA....",
      "....AghkghgghcdabbbbbdbbbbdbbbbccdgghgghgccA....",
      "...AghggkgghgcdcbbbbkkkkkkkkbbbcddghgghgghccA...",
      "...AccccbbbbbcdccbbkbbbbbbbbkbbdddkbbbbbccddA...",
      "...AcdddccbbbbcdccccccccccccccdddkbbbbccddddA...",
      "...AAaccddbbbkbcdccccccccccccdddakbbbbddaccAA...",
      "..AaaaaaccdbbbkcdddddddddddddddcbbbbcdaaaaaccA..",
      "..AaabbbccdbbcckddaaaaaafaaaacdccccbcdaabbbccA..",
      ".AabbbbbbccdccdkdbbbbbbfefbbbbcdcccddabbbbbbccA.",
      ".AabbbbbbccdddddabbbbbfeeefbbbbadddddabbbbbbccA.",
      ".AabbbbbbccddaaabbbbbbbfefbbbbbbaaaddabbbbbbccA.",
      ".AabbbbbbccdabbbbbbbbbbbfbbbbbbbbbbcdabbbbbbccA.",
      ".AabcccccccdbbbbbbbbbbbbcbbbbbbbbbbcdabcccccccA.",
      ".AccddddddddcccbbbbbbbbbcbbbbbbbbccddccdddddddA.",
      ".AddaahccddAcccccccccccccccckcccccddAddaahccddA.",
      ".AhaaaahaccAAAAcccccccccccckcccddAAAAhaaaahaccA.",
      "AaahbbbbbaccA..AAddkdddddddkdddAA..AaahbbbbbaccA",
      "AabbbbbbbbccA...AaaakaaaaaaaaccA...AabbbbbbbbccA",
      "hbbbbbbbbbbccA..AcbbbbbbbbbbbcdA..Ahbbbbbbbbbbcc",
      "abbbbbbbbbbccAAAcccbbbbbbbbbbddcAAAabbbbbbbbbbcc",
      "abbbbbbbbbbccAaaccccccccccccddaaccAabbbbbbbbbbcc",
      "abbbbbbbbbbccdakkccccccccccddaabccAabbbbbbbbbbcc",
      "abbbbbbbbbbccdbbbkaaaaaaaaaaaabkbcdabbbbbbbbbbcc",
      "cbbbbbbbbbbcddbbbbbaaaaaaaaaabkbbcdcbbbbbbbbbbcd",
      "cbbbbbbbbbbcddccbbbbbbbbbbbbbbbbdddcbbbbbbbbbbcd",
      "AcbbbbbbbbcdddccccccccccccccccccddddcbbbbbbbbcdA",
      "AcccbbbbbcdddbddccccccccccccccddddcdcccbbbbbcddA",
      ".AcccccccdddbbaaddddddAAAAddddddaabcdcccccccddA.",
      "..AAcccddAAcbbbbaaaacdA..AaaaaaabbbccAAcccddAA..",
      "....AAAAA.AccbbbbbbbddA..AabbbbbbbbccA.AAAAA....",
      "...........AcccccccddA...AcbbbbbbbbcdA..........",
      "............AcccccddA....AccbbbbbbbddA..........",
      ".............AAAAAAA......AcccccccddA...........",
      "...........................AcccccddA............",
      "............................AAAAAAA............."
    ],
    walkB: [
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "...................AAAAAAAAAA...................",
      "..................AggaggaggccA..................",
      ".................AccccccccccddA.................",
      "................AddddddddddddddA................",
      "...............AaaaaaaaaaaaaaaccA...............",
      "..............AcaaaaaaaaaaaaaaacdA..............",
      "..............AccccccccccccccccddA..............",
      ".........AAAA..AccccccccccccccddA..AAAA.........",
      "......AAAghccAAAAdfeeddacddeefdAAAAggccAAA......",
      ".....AhgghgghgcdAddddddbcddddddAchgghgghccA.....",
      "....AhgghgghggcdaaaaaadbcdaaaaccdgghgghggccA....",
      "....AgghgghggcdaabbbbbbbbbbbbbbccdhgghgghccA....",
      "....AghkghgghcdabbbbbdbbbbdbbbbccdgghgghgccA....",
      "...AghggkgghgcdcbbbbkkkkkkkkbbbcddghgghgghccA...",
      "...AccccbbbbbcdccbbkbbbbbbbbkbbdddkbbbbbccddA...",
      "...AcdddccbbbbcdccccccccccccccdddkbbbbccddddA...",
      "...AAaccddbbbkbcdccccccccccccdddakbbbbddaccAA...",
      "..AaaaaaccdbbbkcdddddddddddddddcbbbbcdaaaaaccA..",
      "..AaabbbccdbbcckddaaaaaafaaaacdccccbcdaabbbccA..",
      ".AabbbbbbccdccdkdbbbbbbfefbbbbcdcccddabbbbbbccA.",
      ".AabbbbbbccdddddabbbbbfeeefbbbbadddddabbbbbbccA.",
      ".AabbbbbbccddaaabbbbbbbfefbbbbbbaaaddabbbbbbccA.",
      ".AabbbbbbccdabbbbbbbbbbbfbbbbbbbbbbcdabbbbbbccA.",
      ".AabcccccccdbbbbbbbbbbbbcbbbbbbbbbbcdabcccccccA.",
      ".AccddddddddcccbbbbbbbbbcbbbbbbbbccddccdddddddA.",
      ".AddaahccddAcccccccccccccccckcccccddAddaahccddA.",
      ".AhaaaahaccAAAAcccccccccccckcccddAAAAhaaaahaccA.",
      "AaahbbbbbaccA..AAddkdddddddkdddAA..AaahbbbbbaccA",
      "AabbbbbbbbccA...AaaakaaaaaaaaccA...AabbbbbbbbccA",
      "hbbbbbbbbbbccA..AcbbbbbbbbbbbcdA..Ahbbbbbbbbbbcc",
      "abbbbbbbbbbccAAAcccbbbbbbbbbbddcAAAabbbbbbbbbbcc",
      "abbbbbbbbbbccAaaccccccccccccddaaccAabbbbbbbbbbcc",
      "abbbbbbbbbbccAakkccccccccccddaabccdabbbbbbbbbbcc",
      "abbbbbbbbbbccdbbbkaaaaaaaaaaaabkbcdabbbbbbbbbbcc",
      "cbbbbbbbbbbcddbbbbbaaaaaaaaaabkbbcdcbbbbbbbbbbcd",
      "cbbbbbbbbbbcddccbbbbbbbbbbbbbbbbdddcbbbbbbbbbbcd",
      "AcbbbbbbbbcdddccccccccccccccccccddddcbbbbbbbbcdA",
      "AcccbbbbbcdddbddccccccccccccccddddcdcccbbbbbcddA",
      ".AcccccccdddbbaaddddddAAAAddddddaabcdcccccccddA.",
      "..AAcccddAAabbbbaaaaccA..AcaaaaabbbcdAAcccddAA..",
      "....AAAAA.AabbbbbbbbccA..AccbbbbbbbddA.AAAAA....",
      "..........AcbbbbbbbbcdA...AcccccccddA...........",
      "..........AccbbbbbbbddA....AcccccddA............",
      "...........AcccccccddA......AAAAAAA.............",
      "............AcccccddA...........................",
      ".............AAAAAAA............................"
    ],
    lift: [
      "...AAhaaccAA........................AAaahccAA...",
      "..AaaahaaaccA......................AhaaaahaccA..",
      ".AhaabbbbbaccA....................AaahbbbbbaccA.",
      ".AabbbbbbbbccA....................AabbbbbbbbccA.",
      "AabbbbbbbbbbccA..................AhbbbbbbbbbbccA",
      "AabbbbbbbbbbccA..................AabbbbbbbbbbccA",
      "AcbbbbbbbbbbcdA..................AcbbbbbbbbbbcdA",
      "AcbbbbbbbbbbcdA....AAAAAAAAAA....AcbbbbbbbbbbcdA",
      ".AcbbbbbbbbcdA....AggaggaggccA....AcbbbbbbbbcdA.",
      ".AcccbbbbbcddA...AccccccccccddA...AcccbbbbbcddA.",
      "..AcccccccddA...AddddddddddddddA...AcccccccddA..",
      "..AddcccddddA..AaaaaaaaaaaaaaaccA..AddcccddddA..",
      "..AaadddddccA.AcaaaaaaaaaaaaaaacdA.AaadddddccA..",
      "..AabaaaaaccA.AccccccccccccccccddA.AabaaaaaccA..",
      "..AabbbbbbccdAAAccccccccccccccddAAAdabbbbbbccA..",
      "..AabbbbbbccdgccAdfeeddacddeefdAghcdabbbbbbccA..",
      "..AcbbbbbbcddghddddddddbcdddddddcgcdcbbbbbbcdA..",
      "..AcbbbbbbcddhcdaaaaaadbcdaaaaccdgcdcbbbbbbcdA..",
      "...AccbbbdddhcdaabbbbbbbbbbbbbbccdgcdccbbbddA...",
      "...AcccccdddgcdabbbbbdbbbbdbbbbccdgcdcccccddA...",
      "...AddcddddbbcdcbbbbkkkkkkkkbbbcddkbbddcddddA...",
      "...AcadddaabbcdccbbkbbbbbbbbkbbddkbbbaadddcdA...",
      "....AaaaabbbbkcdccccccccccccccdddkbbbbbaaccA....",
      "....AcbbbbbbbbkcdccccccccccccdddabbbbbbbbcdA....",
      "....AccccbbbbcckddddddddfddddddccccbbbbccddA....",
      ".....AccccccccdkdaaaaaafefaaaacdccccccccddA.....",
      "......AAAccdddddabbbbbfeeefbbbbadddccddAAA......",
      ".........AdddaaabbbbbbbfefbbbbbbaaadddA.........",
      "..........AaabbbbbbbbbbbfbbbbbbbbbbccA..........",
      "..........AcbbbbbbbbbbbbcbbbbbbbbbbcdA..........",
      "..........AccccbbbbbbbbbcbbbbbbbbccddA..........",
      "...........AcccccccccccccccckcccccddA...........",
      "............AAAcccccccccccckcccddAAA............",
      "...............AAddkdddddddkdddAA...............",
      "................AaaakaaaaaaaaccA................",
      "................AcbbbbbbbbbbbcdA................",
      "..............AAcccbbbbbbbbbbddcAA..............",
      ".............AaaccccccccccccddaaccA.............",
      ".............AakkccccccccccddaabccA.............",
      "............AcbbbkaaaaaaaaaaaabkbcdA............",
      "............AcbbbbbaaaaaaaaaabkbbcdA............",
      "...........AcdccbbbbbbbbbbbbbbbbdddcA...........",
      "..........AacdccccccccccccccccccdddccA..........",
      "..........AabbddccccccccccccccddddbccA..........",
      "..........AabbaaddddddAAAAddddddaabccA..........",
      "..........AabbbbaaaaccA..AaaaaaabbbccA..........",
      "..........AabbbbbbbbccA..AabbbbbbbbccA..........",
      "..........AcbbbbbbbbcdA..AcbbbbbbbbcdA..........",
      "..........AccbbbbbbbddA..AccbbbbbbbddA..........",
      "...........AcccccccddA....AcccccccddA...........",
      "............AcccccddA......AcccccddA............",
      ".............AAAAAAA........AAAAAAA............."
    ],
    swing: [
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "................................................",
      "...................AAAAAAAAAA...................",
      "..................AggaggaggccA..................",
      ".................AccccccccccddA.................",
      "................AddddddddddddddA................",
      "...............AaaaaaaaaaaaaaaccA...............",
      "..............AcaaaaaaaaaaaaaaacdA..............",
      ".........AAAA.AccccccccccccccccddA.AAAA.........",
      "....AAAAAghccAAAccccccccccccccddAAAggccAAAAA....",
      "..AAccddchgghgccAdfeeddacddeefdAghgghggcddccAA..",
      ".AaaaaccdcghgghddddddddbcdddddddcgghggddahaaccA.",
      "AahabbaccdccghcdaaaaaadbcdaaaaccdghgcddaaabbaccA",
      "AabbbbbccdddhcdaabbbbbbbbbbbbbbccdggdddabbbbbccA",
      "abbbbbbbccdcdcdabbbbbdbbbbdbbbbccdcdcdabbbbbbbcc",
      "hbbbbbbbccdcdcdcbbbbkkkkkkkkbbbcddkdcdabbbbbbbcc",
      "abbbbbbbccdccddccbbkbbbbbbbbkbbddkdacdabbbbbbbcc",
      "abbbbbbbccdcckcdccccccccccccccdddkdacdabbbbbbbcc",
      "abbbbbbbccdcddkcdccccccccccccdddacdccdhbbbbbbbcc",
      "abbbbbbbccdcddckddddddddfddddddccddccdabbbbbbbcc",
      "cbbbbbbbcddddcdkdaaaaaafefaaaacdccddddcbbbbbbbcd",
      "cbbbbbbbcdddddddabbbbbfeeefbbbbaddddddcbbbbbbbcd",
      "AcbbbbbcdddddaaabbbbbbbfefbbbbbbaaaddddcbbbbbcdA",
      "AcccbbcddAAaabbbbbbbbbbbfbbbbbbbbbbccAAcccbbcddA",
      ".AccccddA.AcbbbbbbbbbbbbcbbbbbbbbbbcdA.AccccddA.",
      "..AAddAA..AccccbbbbbbbbbcbbbbbbbbccddA..AAddAA..",
      "....AA.....AcccccccccccccccckcccccddA.....AA....",
      "............AAAcccccccccccckcccddAAA............",
      "...............AAddkdddddddkdddAA...............",
      "................AaaakaaaaaaaaccA................",
      "................AcbbbbbbbbbbbcdA................",
      "..............AAcccbbbbbbbbbbddcAA..............",
      ".............AaaccccccccccccddaaccA.............",
      ".............AakkccccccccccddaabccA.............",
      "............AcbbbkaaaaaaaaaaaabkbcdA............",
      "............AcbbbbbaaaaaaaaaabkbbcdA............",
      "...........AcdccbbbbbbbbbbbbbbbbdddcA...........",
      "..........AacdccccccccccccccccccdddccA..........",
      "..........AabbddccccccccccccccddddbccA..........",
      "..........AabbaaddddddAAAAddddddaabccA..........",
      "..........AabbbbaaaaccA..AaaaaaabbbccA..........",
      "..........AabbbbbbbbccA..AabbbbbbbbccA..........",
      "..........AcbbbbbbbbcdA..AcbbbbbbbbcdA..........",
      "..........AccbbbbbbbddA..AccbbbbbbbddA..........",
      "...........AcccccccddA....AcccccccddA...........",
      "............AcccccddA......AcccccddA............",
      ".............AAAAAAA........AAAAAAA............."
    ],
    punchL: [
      "...AAhaaccAA....................................",
      "..AaaahaaaccA...................................",
      ".AhaabbbbbaccA..................................",
      ".AabbbbbbbbccA..................................",
      "AabbbbbbbbbbccA.................................",
      "AabbbbbbbbbbccA.................................",
      "AcbbbbbbbbbbcdA.................................",
      "AcbbbbbbbbbbcdA....AAAAAAAAAA...................",
      ".AcbbbbbbbbcdA....AggaggaggccA..................",
      ".AcccbbbbbcddA...AccccccccccddA.................",
      "..AcccccccddA...AddddddddddddddA................",
      "..AddcccddddA..AaaaaaaaaaaaaaaccA...............",
      "..AaadddddccA.AcaaaaaaaaaaaaaaacdA..............",
      "..AabaaaaaccA.AccccccccccccccccddA.AAAA.........",
      "..AabbbbbbccdAAAccccccccccccccddAAAggccAAA......",
      "..AabbbbbbccdgccAdfeeddacddeefdAghgghgghccA.....",
      "..AcbbbbbbcddghddddddddbcdddddddcgghgghggccA....",
      "..AcbbbbbbcddhcdaaaaaadbcdaaaaccdghgghgghccA....",
      "...AccbbbdddhcdaabbbbbbbbbbbbbbccdgghgghgccA....",
      "...AcccccdddgcdabbbbbdbbbbdbbbbccdghgghgghccA...",
      "...AddcddddbbcdcbbbbkkkkkkkkbbbcddkbbbbbccddA...",
      "...AcadddaabbcdccbbkbbbbbbbbkbbddkbbbbccddddA...",
      "....AaaaabbbbkcdccccccccccccccdddkbbbbddaccAA...",
      "....AcbbbbbbbbkcdccccccccccccdddabbbcdaaaaaccA..",
      "....AccccbbbbcckddddddddfddddddccccbcdaabbbccA..",
      ".....AccccccccdkdaaaaaafefaaaacdcccddabbbbbbccA.",
      "......AAAccdddddabbbbbfeeefbbbbadddddabbbbbbccA.",
      ".........AdddaaabbbbbbbfefbbbbbbaaaddabbbbbbccA.",
      "..........AaabbbbbbbbbbbfbbbbbbbbbbcdabbbbbbccA.",
      "..........AcbbbbbbbbbbbbcbbbbbbbbbbcdabcccccccA.",
      "..........AccccbbbbbbbbbcbbbbbbbbccddccdddddddA.",
      "...........AcccccccccccccccckcccccddAddaahccddA.",
      "............AAAcccccccccccckcccddAAAAhaaaahaccA.",
      "...............AAddkdddddddkdddAA..AaahbbbbbaccA",
      "................AaaakaaaaaaaaccA...AabbbbbbbbccA",
      "................AcbbbbbbbbbbbcdA..Ahbbbbbbbbbbcc",
      "..............AAcccbbbbbbbbbbddcAAAabbbbbbbbbbcc",
      ".............AaaccccccccccccddaaccAabbbbbbbbbbcc",
      ".............AakkccccccccccddaabccAabbbbbbbbbbcc",
      "............Acbbbkaaaaaaaaaaaabkbcdabbbbbbbbbbcc",
      "............Acbbbbbaaaaaaaaaabkbbcdcbbbbbbbbbbcd",
      "...........Acdccbbbbbbbbbbbbbbbbdddcbbbbbbbbbbcd",
      "..........AacdccccccccccccccccccddddcbbbbbbbbcdA",
      "..........AabbddccccccccccccccddddcdcccbbbbbcddA",
      "..........AabbaaddddddAAAAddddddaabcdcccccccddA.",
      "..........AabbbbaaaaccA..AaaaaaabbbccAAcccddAA..",
      "..........AabbbbbbbbccA..AabbbbbbbbccA.AAAAA....",
      "..........AcbbbbbbbbcdA..AcbbbbbbbbcdA..........",
      "..........AccbbbbbbbddA..AccbbbbbbbddA..........",
      "...........AcccccccddA....AcccccccddA...........",
      "............AcccccddA......AcccccddA............",
      ".............AAAAAAA........AAAAAAA............."
    ],
    punchR: [
      "....................................AAaahccAA...",
      "...................................AhaaaahaccA..",
      "..................................AaahbbbbbaccA.",
      "..................................AabbbbbbbbccA.",
      ".................................AhbbbbbbbbbbccA",
      ".................................AabbbbbbbbbbccA",
      ".................................AcbbbbbbbbbbcdA",
      "...................AAAAAAAAAA....AcbbbbbbbbbbcdA",
      "..................AggaggaggccA....AcbbbbbbbbcdA.",
      ".................AccccccccccddA...AcccbbbbbcddA.",
      "................AddddddddddddddA...AcccccccddA..",
      "...............AaaaaaaaaaaaaaaccA..AddcccddddA..",
      "..............AcaaaaaaaaaaaaaaacdA.AaadddddccA..",
      ".........AAAA.AccccccccccccccccddA.AabaaaaaccA..",
      "......AAAghccAAAccccccccccccccddAAAdabbbbbbccA..",
      ".....AhgghgghgccAdfeeddacddeefdAghcdabbbbbbccA..",
      "....AhgghgghgghddddddddbcdddddddcgcdcbbbbbbcdA..",
      "....AgghgghgghcdaaaaaadbcdaaaaccdgcdcbbbbbbcdA..",
      "....AghkghgghcdaabbbbbbbbbbbbbbccdgcdccbbbddA...",
      "...AghggkgghgcdabbbbbdbbbbdbbbbccdgcdcccccddA...",
      "...AccccbbbbbcdcbbbbkkkkkkkkbbbcddkbbddcddddA...",
      "...AcdddccbbbcdccbbkbbbbbbbbkbbddkbbbaadddcdA...",
      "...AAaccddbbbkcdccccccccccccccdddkbbbbbaaccA....",
      "..AaaaaaccdbbbkcdccccccccccccdddabbbbbbbbcdA....",
      "..AaabbbccdbbcckddddddddfddddddccccbbbbccddA....",
      ".AabbbbbbccdccdkdaaaaaafefaaaacdccccccccddA.....",
      ".AabbbbbbccdddddabbbbbfeeefbbbbadddccddAAA......",
      ".AabbbbbbccddaaabbbbbbbfefbbbbbbaaadddA.........",
      ".AabbbbbbccdabbbbbbbbbbbfbbbbbbbbbbccA..........",
      ".AabcccccccdbbbbbbbbbbbbcbbbbbbbbbbcdA..........",
      ".AccddddddddcccbbbbbbbbbcbbbbbbbbccddA..........",
      ".AddaahccddAcccccccccccccccckcccccddA...........",
      ".AhaaaahaccAAAAcccccccccccckcccddAAA............",
      "AaahbbbbbaccA..AAddkdddddddkdddAA...............",
      "AabbbbbbbbccA...AaaakaaaaaaaaccA................",
      "hbbbbbbbbbbccA..AcbbbbbbbbbbbcdA................",
      "abbbbbbbbbbccAAAcccbbbbbbbbbbddcAA..............",
      "abbbbbbbbbbccAaaccccccccccccddaaccA.............",
      "abbbbbbbbbbccAakkccccccccccddaabccA.............",
      "abbbbbbbbbbccdbbbkaaaaaaaaaaaabkbcdA............",
      "cbbbbbbbbbbcddbbbbbaaaaaaaaaabkbbcdA............",
      "cbbbbbbbbbbcddccbbbbbbbbbbbbbbbbdddcA...........",
      "AcbbbbbbbbcdddccccccccccccccccccdddccA..........",
      "AcccbbbbbcdddbddccccccccccccccddddbccA..........",
      ".AcccccccdddbbaaddddddAAAAddddddaabccA..........",
      "..AAcccddAAabbbbaaaaccA..AaaaaaabbbccA..........",
      "....AAAAA.AabbbbbbbbccA..AabbbbbbbbccA..........",
      "..........AcbbbbbbbbcdA..AcbbbbbbbbcdA..........",
      "..........AccbbbbbbbddA..AccbbbbbbbddA..........",
      "...........AcccccccddA....AcccccccddA...........",
      "............AcccccddA......AcccccddA............",
      ".............AAAAAAA........AAAAAAA............."
    ]
  };
  // 原生の秘境の主（段階5、2026-10-26）：ダークエルフ（34×48、正面）。図形をならべて色をつけてから1点ずつの地図にした。
  // 保護者の案：弓を使うスタイリッシュな感じ、白い髪と褐色の肌。とがった耳・赤く光る切れ長の目・黒紫のよろいに銀の帯・紫のマント、
  //   長い白い髪は片がわへ流れる。弓は向きに合わせて bosses.js が描く。frame：stand・walkA・walkB・aim（左手で弓を前へ、右手で弦を引く）・cast（右手を高く上げる）
  // 2026-10-26 保護者の感想（足や腕のディテール）で細かくした：二の腕の銀の腕輪・革の手甲（銀のふち・紫の宝石）・指のある手、
  //   もものよろい・銀のひざ当て・銀のふち取りとベルトのブーツ（つま先は外向き）
  // 2026-10-30 保護者の希望（細部と顔をもっと作りこむ）で、同じ大きさのまま描き直した：切れ長の赤い目とまゆ・鼻・くちびる、
  //   額のサークレット、右の肩へ流れる長い髪、胸当ての銀のふちと紫の石、肩当て、背中の矢筒と矢羽、腰の短剣、マントの裏地
  var ELF = {
    stand: [
      "..................................",
      "..................................",
      "............AAAAAAAAAA............",
      "...........AwwwWwwwWwWA...........",
      "..........AwwwwWwwWwwwWA..........",
      "..........AwwwWwwWWwwwWA..........",
      "........A.AwMMMMMgMMMMWA.A........",
      ".......ASAwwWWwWWhhhhwwWASA.......",
      "........ASSwWWWssssssWwWSA........",
      ".........ASwWttssssttSWWAAA.......",
      "..........AWWAvrssrvASWWfffA......",
      "...........AWhSshhsSSxWWfffA......",
      "...........AWSsssSssSAWxfnfA......",
      "...........AWASsSSsSAAWxnBnnA.....",
      ".........AAAAAASLLSAAAwxWnMnA.....",
      "........AccccccSSSScccwxWMBA......",
      "........AoooPooSSSSooowxxbBA......",
      "........AoOOPMMMMMMMMowWxBBBA.....",
      ".......AcMMMMMPPPGPPMMWWxCbBA.....",
      ".......AchsSOMMPPPPMMOPWxCbBA.....",
      ".......AcMMMOOOMMMMOOOMWxWBMMA....",
      "......AcchsSOOOOOPOOOOPWxWCMBA....",
      "......AccMMMoOOOOPOOOPMWxWCbBA....",
      "......AcqbBBPPPPPPPPPPbBxWCBBBA...",
      ".....AccqbgBoOOOOPOOOPbgWxCcAA....",
      ".....AcqqbBBPPPPPPPPPPbBWxCcA.....",
      ".....AcqqBBBoOOOOPOOOPBBWxCcA.....",
      ".....AcqqhSCbbbbmgbbbBBhwxCcA.....",
      "....AccqqSsSBBBBnnBBBnSswWCcCA....",
      "....AcqqqcSCoOOOPoOOOPnSwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxWCCcCA....",
      "....AcqqqcCCPOOOPPOOOPCnCCCcCA....",
      "...AccqqqcCCOPPPPOPPPPCnCCCcCCA...",
      "...AccqqqcCCOPPPPOPPPPCnCCCccCA...",
      "...AccqqqcCCOmmnPOmmmnCCCCCCcCA...",
      "...AccqqqcCCOmMnPOmMnPCCCCCCcCA...",
      "...AccqqqCCCOnnnPPnnnPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCOPPPCCCCCCcCA...",
      "..AcccqqcCCCOPPPPCOPPPCCCCCCcCCA..",
      "..AcccqqcCCCMMMMMMMMMMCCCCCCcCCA..",
      "..AcccqqcCCCOPPPPOPPPPCCCCCCcCCA..",
      "..AccccqcAAAOPPPPOPPPPAAACCCCCCA..",
      "...AcAAqA..AnnnnnnnnnnA..ACAACA...",
      "....A..A...AOPPPPOPPPPA...A..A....",
      "...........AOPPPPOPPPPA...........",
      "..........AOPPPPPOPPPPPA..........",
      "..........APPPPPPPPPPPPA..........",
      "...........AAAAAAAAAAAA..........."
    ],
    walkA: [
      "..................................",
      "..................................",
      "............AAAAAAAAAA............",
      "...........AwwwWwwwWwWA...........",
      "..........AwwwwWwwWwwwWA..........",
      "..........AwwwWwwWWwwwWA..........",
      "........A.AwMMMMMgMMMMWA.A........",
      ".......ASAwwWWwWWhhhhwwWASA.......",
      "........ASSwWWWssssssWwWSA........",
      ".........ASwWttssssttSWWAAA.......",
      "..........AWWAvrssrvASWWfffA......",
      "...........AWhSshhsSSxWWfffA......",
      "...........AWSsssSssSAWxfnfA......",
      "...........AWASsSSsSAAWxnBnnA.....",
      ".........AAAAAASLLSAAAwxWnMnA.....",
      "........AccccccSSSScccwxWMBA......",
      "........AoooPooSSSSooowxxbBA......",
      "........AoOOPMMMMMMMMowWxBBBA.....",
      ".......AcMMMMMPPPGPPMMWWxCbBA.....",
      ".......AchsSOMMPPPPMMOPWxCbBA.....",
      ".......AcMMMOOOMMMMOOOMWxWBMMA....",
      "......AcchsSOOOOOPOOOOPWxWCMBA....",
      "......AccMMMoOOOOPOOOPMWxWCbBA....",
      "......AcqbBBPPPPPPPPPPbBxWCBBBA...",
      ".....AccqbgBoOOOOPOOOPbgWxCcAA....",
      ".....AcqqbBBPPPPPPPPPPbBWxCcA.....",
      ".....AcqqBBBoOOOOPOOOPBBWxCcA.....",
      ".....AcqqhSCbbbbmgbbbBBhwxCcA.....",
      "....AccqqSsSBBBBnnBBBnSswWCcCA....",
      "....AcqqqcSCoOOOPoOOOPnSwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxWCCcCA....",
      "....AcqqqcCCPOOOPPOOOPCnCCCcCA....",
      "...AccqqqcCCOPPPPOPPPPCnCCCcCCA...",
      "...AccqqqcCCOmmnPOPPPPCnCCCccCA...",
      "...AccqqqcCCOmMnPOmmmnCCCCCCcCA...",
      "...AccqqqcCCOnnnPPmMnPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCnnnPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCOPPPCCCCCCcCA...",
      "..AcccqqcCCCMMMMMMOPPPCCCCCCcCCA..",
      "..AcccqqcCCCOPPPPOMMMMCCCCCCcCCA..",
      "..AcccqqcCCAOPPPPOPPPPCCCCCCcCCA..",
      "..AccccqcAAAnnnnnnPPPPAAACCCCCCA..",
      "...AcAAqA..AOPPPPOnnnnA..ACAACA...",
      "....A..A...AOPPPPOPPPPA...A..A....",
      "..........AOPPPPPOPPPPA...........",
      "..........APPPPPPPPPPPPA..........",
      "...........AAAAAAAPPPPPA..........",
      "..................AAAAA..........."
    ],
    walkB: [
      "..................................",
      "..................................",
      "............AAAAAAAAAA............",
      "...........AwwwWwwwWwWA...........",
      "..........AwwwwWwwWwwwWA..........",
      "..........AwwwWwwWWwwwWA..........",
      "........A.AwMMMMMgMMMMWA.A........",
      ".......ASAwwWWwWWhhhhwwWASA.......",
      "........ASSwWWWssssssWwWSA........",
      ".........ASwWttssssttSWWAAA.......",
      "..........AWWAvrssrvASWWfffA......",
      "...........AWhSshhsSSxWWfffA......",
      "...........AWSsssSssSAWxfnfA......",
      "...........AWASsSSsSAAWxnBnnA.....",
      ".........AAAAAASLLSAAAwxWnMnA.....",
      "........AccccccSSSScccwxWMBA......",
      "........AoooPooSSSSooowxxbBA......",
      "........AoOOPMMMMMMMMowWxBBBA.....",
      ".......AcMMMMMPPPGPPMMWWxCbBA.....",
      ".......AchsSOMMPPPPMMOPWxCbBA.....",
      ".......AcMMMOOOMMMMOOOMWxWBMMA....",
      "......AcchsSOOOOOPOOOOPWxWCMBA....",
      "......AccMMMoOOOOPOOOPMWxWCbBA....",
      "......AcqbBBPPPPPPPPPPbBxWCBBBA...",
      ".....AccqbgBoOOOOPOOOPbgWxCcAA....",
      ".....AcqqbBBPPPPPPPPPPbBWxCcA.....",
      ".....AcqqBBBoOOOOPOOOPBBWxCcA.....",
      ".....AcqqhSCbbbbmgbbbBBhwxCcA.....",
      "....AccqqSsSBBBBnnBBBnSswWCcCA....",
      "....AcqqqcSCoOOOPoOOOPnSwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxWCCcCA....",
      "....AcqqqcCCPOOOPPOOOPCnCCCcCA....",
      "...AccqqqcCCOPPPPOPPPPCnCCCcCCA...",
      "...AccqqqcCCOPPPPOmmmnCCCCCccCA...",
      "...AccqqqcCCOmmnPOmMnPCCCCCCcCA...",
      "...AccqqqcCCOmMnPPnnnPCCCCCCcCA...",
      "...AccqqqCCCOnnnPCOPPPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCOPPPCCCCCCcCA...",
      "..AcccqqcCCCOPPPPMMMMMCCCCCCcCCA..",
      "..AcccqqcCCCMMMMMOPPPPCCCCCCcCCA..",
      "..AcccqqcCCCOPPPPOPPPPAACCCCcCCA..",
      "..AccccqcAAAOPPPPnnnnnA.ACCCCCCA..",
      "...AcAAqA..AnnnnnOPPPPA..ACAACA...",
      "....A..A...AOPPPPOPPPPA...A..A....",
      "...........AOPPPPOPPPPPA..........",
      "..........AOPPPPPPPPPPPA..........",
      "..........APPPPPPAAAAAA...........",
      "...........AAAAAA................."
    ],
    aim: [
      "..................................",
      "..................................",
      "............AAAAAAAAAA............",
      "...........AwwwWwwwWwWA...........",
      "..........AwwwwWwwWwwwWA..........",
      "..........AwwwWwwWWwwwWA..........",
      "........A.AwMMMMMgMMMMWA.A........",
      ".......ASAwwWWwWWhhhhwwWASA.......",
      "........ASSwWWWssssssWwWSA........",
      ".........ASwWttssssttSWWAAA.......",
      "..........AWWAvrssrvASWWfffA......",
      "...........AWhSshhsSSxWWfffA......",
      "...........AWSsssSssSAWxfnfA......",
      "...........AWASsSSsSAAWxnBnnA.....",
      ".........AAAAAASLLSAAAwxWnMnA.....",
      "........AccccccSSSScccwxWMBA......",
      ".AAAAAAAAoooPooSSSSooowxxbBA......",
      "AhSbbbMMhoOOPMMMMMMMMowhSBBBA.....",
      "AhSbBgMMsMMMMMPPPGPPMMWhSCbBA.....",
      "ASSBBBMMSSSoOMMPPPhSBOMMMCbBA.....",
      ".AAAAAAAccCoOOOMMMSSBbbBSWBMMA....",
      "......AcccCPOOOOOPOOOBBBBWCMBA....",
      "......AcccCCoOOOOPOOOPxBBWCbBA....",
      "......AcqcCCPPPPPPPPPPCxxWCBBBA...",
      ".....AccqcCCoOOOOPOOOPCxWxCcAA....",
      ".....AcqqcCCPPPPPPPPPPCxWxCcA.....",
      ".....AcqqcCCoOOOOPOOOPCxWxCcA.....",
      ".....AcqqcCCbbbbmgbbbBBxwxCcA.....",
      "....AccqqcCCBBBBnnBBBnnxwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxWCCcCA....",
      "....AcqqqcCCPOOOPPOOOPCnCCCcCA....",
      "...AccqqqcCCOPPPPOPPPPCnCCCcCCA...",
      "...AccqqqcCCOPPPPOPPPPCnCCCccCA...",
      "...AccqqqcCCOmmnPOmmmnCCCCCCcCA...",
      "...AccqqqcCCOmMnPOmMnPCCCCCCcCA...",
      "...AccqqqCCCOnnnPPnnnPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCOPPPCCCCCCcCA...",
      "..AcccqqcCCCOPPPPCOPPPCCCCCCcCCA..",
      "..AcccqqcCCCMMMMMMMMMMCCCCCCcCCA..",
      "..AcccqqcCCCOPPPPOPPPPCCCCCCcCCA..",
      "..AccccqcAAAOPPPPOPPPPAAACCCCCCA..",
      "...AcAAqA..AnnnnnnnnnnA..ACAACA...",
      "....A..A...AOPPPPOPPPPA...A..A....",
      "...........AOPPPPOPPPPA...........",
      "..........AOPPPPPOPPPPPA..........",
      "..........APPPPPPPPPPPPA..........",
      "...........AAAAAAAAAAAA..........."
    ],
    cast: [
      "..................................",
      "......................AA..........",
      "............AAAAAAAAAAhSA.........",
      "...........AwwwWwwwWwWhsSA........",
      "..........AwwwwWwwWwwwSSSA........",
      "..........AwwwWwwWWwwwbbBA........",
      "........A.AwMMMMMgMMMMbBBA........",
      ".......ASAwwWWwWWhhhhwbgBSA.......",
      "........ASSwWWWssssssWBBBA........",
      ".........ASwWttssssttSMMMAA.......",
      "..........AWWAvrssrvASSsSffA......",
      "...........AWhSshhsSSxWhSffA......",
      "...........AWSsssSssSAWhSnfA......",
      "...........AWASsSSsSAAMMMBnnA.....",
      ".........AAAAAASLLSAAAwhSnMnA.....",
      "........AccccccSSSScccwhSMBA......",
      "........AoooPooSSSSooowSSbBA......",
      "........AoOOPMMMMMMMMowWxBBBA.....",
      ".......AcMMMMMPPPGPPMMWWxCbBA.....",
      ".......AchsSOMMPPPPMMOPWxCbBA.....",
      ".......AcMMMOOOMMMMOOOPWxWBMMA....",
      "......AcchsSOOOOOPOOOOPWxWCMBA....",
      "......AccMMMoOOOOPOOOPxWxWCbBA....",
      "......AcqbBBPPPPPPPPPPCxxWCBBBA...",
      ".....AccqbgBoOOOOPOOOPCxWxCcAA....",
      ".....AcqqbBBPPPPPPPPPPCxWxCcA.....",
      ".....AcqqBBBoOOOOPOOOPCxWxCcA.....",
      ".....AcqqhSCbbbbmgbbbBBxwxCcA.....",
      "....AccqqSsSBBBBnnBBBnnxwWCcCA....",
      "....AcqqqcSCoOOOPoOOOPnxwWCcCA....",
      "....AcqqqcCCoOOOPoOOOPnxWCCcCA....",
      "....AcqqqcCCPOOOPPOOOPCnCCCcCA....",
      "...AccqqqcCCOPPPPOPPPPCnCCCcCCA...",
      "...AccqqqcCCOPPPPOPPPPCnCCCccCA...",
      "...AccqqqcCCOmmnPOmmmnCCCCCCcCA...",
      "...AccqqqcCCOmMnPOmMnPCCCCCCcCA...",
      "...AccqqqCCCOnnnPPnnnPCCCCCCcCA...",
      "...AccqqqCCCOPPPPCOPPPCCCCCCcCA...",
      "..AcccqqcCCCOPPPPCOPPPCCCCCCcCCA..",
      "..AcccqqcCCCMMMMMMMMMMCCCCCCcCCA..",
      "..AcccqqcCCCOPPPPOPPPPCCCCCCcCCA..",
      "..AccccqcAAAOPPPPOPPPPAAACCCCCCA..",
      "...AcAAqA..AnnnnnnnnnnA..ACAACA...",
      "....A..A...AOPPPPOPPPPA...A..A....",
      "...........AOPPPPOPPPPA...........",
      "..........AOPPPPPOPPPPPA..........",
      "..........APPPPPPPPPPPPA..........",
      "...........AAAAAAAAAAAA..........."
    ]
  };
  // 沼の魔女：2026-10-30 保護者の希望（細部と顔をもっと作りこむ）で、同じ大きさのまま描き直した。顔は3案から「くぼんだ目に赤い光・にやり」。
  //   帽子の帯と金具・先のほつれ、骨の首かざり、ベルトの薬びんと鈴、つぎあて、すその紫のぬいとり、骨ばった指と黒いつめ、頭がい骨の紫の目とお守り。
  //   frame：stand・cast（杖を持ち上げ、右手を高く上げる。杖の先の頭がい骨は左から5点・上から3点）
  var WITCH = {
    stand: [
      "......................AAAA........",
      "...AAAA..............AaannA.......",
      "..ALLLjA............AabcAA........",
      ".ALlllljA..........AabbcA.........",
      ".ALGlGljA........AAabbaA..........",
      ".ALlllljA.......AaabbaaA..........",
      ".AjllljA....AAAAcccccccA..........",
      "..AjjjAXAAAAaaaaaaynyaacAAAAAAA...",
      "..AjjjaXaaaabbbbbbyyybbbaaaaaacA..",
      "...AcabXbbbbbbbbbbbbbbbbbbbbbbbcA.",
      "...AUccXccbbbbbbbbbbbbbbbbcccccA..",
      "...AUAAXXAccccccccccccccccAAAAA...",
      "...AUA.AGAWwFDDEEEEDDFwWWA........",
      "...AuA.AGwwwDZZDEEDZZDwWWA........",
      "...AUA..AwWWZZKZEEZKZZwWWA........",
      "...AUA..AwWWDZZDeEDZZDwWwA........",
      "...AUA..AwWWDEDEeEEDEDwWwA........",
      "...AUA..AwXWDEEFeEFEEDWWwXA.......",
      "...AUA..AwXWADEmTTmEDAAWwXA.......",
      "...AuA..AwXWAADmmmmmDAAWwXA.......",
      "...AUA.AWwXAAAAFDDDFAAAWwXA.......",
      "...AUA.AWwXRRRRRRDRRRRMWwWA.......",
      "...AUA.AWwRSLLSSSSSSSLSMwWA.......",
      "...AUA.AwMMSSSLSSSSLSSMMMwXA......",
      "...AUA.AMRRMSSSSgggSSSSMRMXA......",
      "...AUAAQRRRMSSSSSSSSSSSMRMXA......",
      "...AVAAQRRRMSSSSSSSSSSSSMRMA......",
      "...AVAAQRRMRMSMMSSSMSSMMMRRRA.....",
      "...AVDDDRRMRRMRRMSMRMMRRSMRRA.....",
      "...ADDDDMMRRRRRRRMRRRRRRRMRRRA....",
      "...AVDDAQRRRRRRRRRRRRRRRRSMRDA....",
      "...AVAAAQBBBBBBByBBBBBBBBBAeEDA...",
      "...AVA.ABBBBBBBByyBBPBBGBBSEEEA...",
      "...AVA.AQRRSBRRRSRRRpPRGSREAEEA...",
      "...AVAAQRRRSBQRRSQRRpPRGSRFFFFA...",
      "...AuAAQRSSSBRRRSQRMPPRRSRFFAFA...",
      "...AVAAQRSXQyRRRSQRRSQRRSRRSAA....",
      "...AVAQRRSQQSRRRSQRRSQQRMRRSA.....",
      "...AVAQRRSXSXRRRSQRRRSQRRSRRSA....",
      "...AVAQRRRRSQRRRSQRRRSQRRSRRSA....",
      "...AuQGGRGSQGGRGSQGGRSGRGSRGSA....",
      "...AVSRRRRSQRRRRSQRRRSQRRSRRRSA...",
      "...AVASRSSSQSRRSSQRSRSQSRSSRSSA...",
      "...AVAASAASSASSAAQSASSAAQSASAA....",
      "...AVAASAASA.ASAASA.ASAASA.A......",
      "...AUA.A..A...A..A...A..A........."
    ],
    cast: [
      "..ALLLjA..............AAAA........",
      ".ALlllljA............AaannA.......",
      ".ALlllljA...........AabcAA........",
      ".ALGlGljA..........AabbcA.........",
      ".AjllljA.........AAabbaA..........",
      "..AjjjAXA.......AaabbaaA..........",
      "..AjjjAXA...AAAAcccccccA..........",
      "...AUAAXAAAAaaaaaaynyaacAAAAAAA...",
      "...AUAaXaaaabbbbbbyyybbbaaaaaacAA.",
      "...AcabXXbbbbbbbbbbbbbbbbbbbbbbcFA",
      "...AUcccXcbbbbbbbbbbbbbbbbcccccEFA",
      "...AuAAAGAccccccccccccccccAAEEAEA.",
      "...AuA.AGAWwFDDEEEEDDFwWWA.AEEDEA.",
      "...AUA..AwwwDZZDEEDZZDwWWA.ADDDA..",
      "...AUA..AwWWZZKZEEZKZZwWWA.AQQRA..",
      "...AUA..AwWWDZZDeEDZZDwWwA.AQRRA..",
      "...AUA..AwWWDEDEeEEDEDwWwAAQRRRA..",
      "...AuA..AwXWDEEFeEFEEDWWwXAQRRA...",
      "...AuA..AwXWADEmTTmEDAAWwXMRRRA...",
      "...AUA..AwXWAADmmmmmDAAWwXMRRRA...",
      "...AUA.AWwXAAAAFDDDFAAAWwMRRRA....",
      "...AUA.AWwXRRRRRRDRRRRMWMRRRRA....",
      "...AUA.AWwRSLLSSSSSSSLMMRRRRA.....",
      "...AUAAQMMMSSSLSSSSLSSSMMRRRA.....",
      "...AeDDDRRRMSSSSgggSSSSSMMMA......",
      "...ADDDDRRMSSSSSSSSSSSSSMwXA......",
      "...AVAARMMSMSSSSSSSSSSSSMwXA......",
      "...AVA.AWQMRMSMMSSSMSSMMMwWA......",
      "...AVA..AQRRRMRRMSMRMMRRSAA.......",
      "...AVA..AQRRRRRRRMRRRRRRRSA.......",
      "...AVA.AQRRRRRRRRRRRRRRRRSA.......",
      "...AVA.AQBBBBBBByBBBBBBBBBA.......",
      "...AVA.ABBBBBBBByyBBPBBGBBSA......",
      "...AuA.AQRRSBRRRSRRRpPRGSRSA......",
      "...AuAAQRRRSBQRRSQRRpPRGSRSA......",
      "...AVAAQRSSSBRRRSQRMPPRRSRRSA.....",
      "...AVAAQRSXQyRRRSQRRSQRRSRRSA.....",
      "...AVAQRRSQQSRRRSQRRSQQRMRRSA.....",
      "...AuAQRRSXSXRRRSQRRRSQRRSRRSA....",
      "...AuAQRRRRSQRRRSQRRRSQRRSRRSA....",
      "...AVQGGRGSQGGRGSQGGRSGRGSRGSA....",
      "...AVSRRRRSQRRRRSQRRRSQRRSRRRSA...",
      "...AVASRSSSQSRRSSQRSRSQSRSSRSSA...",
      "...AUAASAASSASSAAQSASSAAQSASAA....",
      "....A.ASAASA.ASAASA.ASAASA.A......",
      ".......A..A...A..A...A..A........."
    ]
  };
  // 訓練場の像（2026-10-21）：ゴブリンの剣士の形のまま、色を木・石・銅に入れかえる
  // ---- 黒鉄の坑道の魔物（地方2の段階2、2026-10-27）。Claude が描いた ----
  // 大コウモリ（はばたく：B のついた絵と交互）
  SMALL.bat = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "A..............A",
      "AA............AA",
      "AMA..A....A..AMA",
      "AMMA.AA..AA.AMMA",
      "AMLMAALAALAAMLMA",
      ".AMLMLMMMMLMLMA.",
      ".AMMLMKMMKMLMMA.",
      "..AMMMMMMMMMMA..",
      "...AAMHMMHMAA...",
      ".....AMMMMA.....",
      "......AAAA......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    downB: [
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....A....A.....",
      ".....AA..AA.....",
      "....ALMAAMLA....",
      "...AMKMMMMKMA...",
      "..AMMMMMMMMMMA..",
      ".AMLMMHMMHMMLMA.",
      "AMLMAAMMMMAAMLMA",
      "AMMA..AMMA..AMMA",
      "AMA....AA....AMA",
      "AA............AA",
      "A..............A",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "A..............A",
      "AA............AA",
      "AMA..A....A..AMA",
      "AMMA.AA..AA.AMMA",
      "AMLMAALAALAAMLMA",
      ".AMLMLMMMMLMLMA.",
      ".AMMLMMMMMMLMMA.",
      "..AMMMMMMMMMMA..",
      "...AAMMMMMMAA...",
      ".....AMMMMA.....",
      "......AAAA......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    upB: [
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....A....A.....",
      ".....AA..AA.....",
      "....ALMAAMLA....",
      "...AMMMMMMMMA...",
      "..AMMMMMMMMMMA..",
      ".AMLMMMMMMMMLMA.",
      "AMLMAAMMMMAAMLMA",
      "AMMA..AMMA..AMMA",
      "AMA....AA....AMA",
      "AA............AA",
      "A..............A",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "A..............A",
      "AA............AA",
      "AMA..A....A..AMA",
      "AMMA.AA..AA.AMMA",
      "AMLMAALAALAAMLMA",
      ".AMLMLMMMMLMLMA.",
      ".AMMLMKMMKMLMMA.",
      "..AMMMMMMMMMMA..",
      "...AAMHMMHMAA...",
      ".....AMMMMA.....",
      "......AAAA......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    sideB: [
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....A....A.....",
      ".....AA..AA.....",
      "....ALMAAMLA....",
      "...AMKMMMMKMA...",
      "..AMMMMMMMMMMA..",
      ".AMLMMHMMHMMLMA.",
      "AMLMAAMMMMAAMLMA",
      "AMMA..AMMA..AMMA",
      "AMA....AA....AMA",
      "AA............AA",
      "A..............A",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  };
  // 岩の虫
  SMALL.rock_worm = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      "....AATUUTAA....",
      "...ATUUTTUUTA...",
      "..AXTTXXXXTTXA..",
      "..AYKXYYYYXKYA..",
      ".AXTTXTTTTXTTXA.",
      ".AYXXYXXXXYXXYA.",
      ".AXTTXTTTTXTTXA.",
      "..AYYXYYYYXYYA..",
      "...AAYXXXXYAA...",
      ".....AAAAAA....."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      "....AATUUTAA....",
      "...ATUUTTUUTA...",
      "..AXTTXXXXTTXA..",
      "..AYYXYYYYXYYA..",
      ".AXTTXTTTTXTTXA.",
      ".AYXXYXXXXYXXYA.",
      ".AXTTXTTTTXTTXA.",
      "..AYYXYYYYXYYA..",
      "...AAYXXXXYAA...",
      ".....AAAAAA....."
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....AAAA........",
      "..AATUUTAAAA....",
      ".ATUUTTXTTUTAA..",
      "AKYXXYXXYXXYXXA.",
      "AYTTXTTXTTXTTXXA",
      ".AYYXYYXYYXYYXA.",
      "..AAYAAYAAYAAA..",
      "................"
    ]
  };
  // 火トカゲ
  SMALL.fire_lizard = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AKFFKA.....",
      "....AKFWWFKA....",
      "....AKAFFAKA....",
      "....AKFKKFKA....",
      "..A.AAKFFKAA.A..",
      ".AKAAKFBBFKAAKA.",
      "..AKKFBWWBFKKA..",
      "...AKFBBBBFKA...",
      "..AKAKFBBFKAKA..",
      ".AKA.AKFFKA.AKA.",
      "..A..AKFFKA..A..",
      "......AKKA......",
      ".......AA......."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      "......AKKA......",
      "..A..AKFFKA..A..",
      ".AKA.AKFFKA.AKA.",
      "..AKAKFFFFKAKA..",
      "...AKFFKKFFKA...",
      "..AKKFFKKFFKKA..",
      ".AKAAKFFFFKAAKA.",
      "..A.AAKFFKAA.A..",
      "....AKFKKFKA....",
      "....AKFFFFKA....",
      ".....AKFFKA.....",
      "......AAAA......"
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..AAAA..........",
      ".AFWFKA.........",
      "AKAFFFKA........",
      "AFFFFFKA.....AA.",
      ".AAKKFFKAAAAAKA.",
      "...AKFFFFFFFKA..",
      "..AKFBBBBBFKA...",
      "..AKKBWWBKKA....",
      ".AKA.AKKA.AKA...",
      ".AA..AKA..AA....",
      "......A........."
    ]
  };
  // 水のスライム
  SMALL.slime = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIAA.....",
      "....AIHHIIIA....",
      "...AIHIIIIIIA...",
      "..AIIIIIIIIIIA..",
      "..AIIAJIIJAIIA..",
      ".AIIIIIIIIIIIJA.",
      ".AJIIIIIIIIIJJA.",
      "..AJJJJJJJJJJA..",
      "...AAAAAAAAAA..."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIAA.....",
      "....AIHHIIIA....",
      "...AIHIIIIIIA...",
      "..AIIIIIIIIIIA..",
      "..AIIIIIIIIIIA..",
      ".AIIIIIIIIIIIJA.",
      ".AJIIIIIIIIIJJA.",
      "..AJJJJJJJJJJA..",
      "...AAAAAAAAAA..."
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIAA.....",
      "....AIHHIIIA....",
      "...AIHIIIIIIA...",
      "..AIIIIIIIIIIA..",
      "..AIIAJIIJAIIA..",
      ".AIIIIIIIIIIIJA.",
      ".AJIIIIIIIIIJJA.",
      "..AJJJJJJJJJJA..",
      "...AAAAAAAAAA..."
    ]
  };
  // 光の精
  SMALL.light_sprite = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      "......AHHA......",
      ".A...AHHHHA...A.",
      "AHA.AHHBBHHA.AHA",
      "AHHAHHBAABHHAHHA",
      ".AHHHBBBBBBHHHA.",
      "..AAHBBBBBBHAA..",
      "....AHBBBBHA....",
      ".....AHBBHA.....",
      "......AWWA......",
      ".......AA.......",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      "......AHHA......",
      ".A...AHHHHA...A.",
      "AHA.AHHBBHHA.AHA",
      "AHHAHHBBBBHHAHHA",
      ".AHHHBBBBBBHHHA.",
      "..AAHBBBBBBHAA..",
      "....AHBBBBHA....",
      ".....AHBBHA.....",
      "......AWWA......",
      ".......AA.......",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      "......AHHA......",
      ".A...AHHHHA...A.",
      "AHA.AHHBBHHA.AHA",
      "AHHAHHBAABHHAHHA",
      ".AHHHBBBBBBHHHA.",
      "..AAHBBBBBBHAA..",
      "....AHBBBBHA....",
      ".....AHBBHA.....",
      "......AWWA......",
      ".......AA.......",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  };
  // ---- 烈風の峰の魔物（地方2の山。段階2、2026-11-08）。Claude が描いた ----
  // ハーピー（はばたく：B のついた絵と交互）・山ヤギ・岩の子ゴーレムは新しく描いた。雪オオカミはオオカミの絵、風の精は光の精の絵の色をかえる
  // ハーピー
  SMALL.harpy = {
    down: [
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhHHhA.....",
      "A...AhHHHHhA...A",
      "wA..AhsssshA..Aw",
      "wwA.AhesseAA.Aww",
      "WwwAAhsSSshAAwwW",
      "vWwwAAAssAAAwwWv",
      ".vWwwAffffAwwWv.",
      ".AvWwAfssfAwWvA.",
      "..AvWAffffAWvA..",
      "...AAvffffvAA...",
      "....AvfvvfvA....",
      ".....AyAAyA.....",
      ".....AyA.AyA....",
      "....AYA...AYA...",
      "....AA.....AA...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    downB: [
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhHHhA.....",
      "....AhHHHHhA....",
      "....AhsssshA....",
      "....AhesseAA....",
      "....AhsSSshA....",
      "...AAAAssAAAA...",
      "..AwwAffffAwwA..",
      ".AwwWAfssfAWwwA.",
      "AwwWvAffffAvWwwA",
      "AwWvAvffffvAvWwA",
      "AWvA.AfvvfA.AvWA",
      "AvA..AyAAyA..AvA",
      "AA...AyA.AyA..AA",
      "....AYA...AYA...",
      "....AA.....AA...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhHHhA.....",
      "A...AhHHHHhA...A",
      "wA..AhhHHhhA..Aw",
      "wwA.AhhhhhhA.Aww",
      "WwwAAhhhhhhAAwwW",
      "vWwwAAhhhhAAwwWv",
      ".vWwwAffffAwwWv.",
      ".AvWwAffffAwWvA.",
      "..AvWAffffAWvA..",
      "...AAvffffvAA...",
      "....AvfvvfvA....",
      ".....AyAAyA.....",
      ".....AyA.AyA....",
      "....AYA...AYA...",
      "....AA.....AA...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    upB: [
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhHHhA.....",
      "....AhHHHHhA....",
      "....AhhHHhhA....",
      "....AhhhhhhA....",
      "....AhhhhhhA....",
      "...AAAhhhhAAA...",
      "..AwwAffffAwwA..",
      ".AwwWAffffAWwwA.",
      "AwwWvAffffAvWwwA",
      "AwWvAvffffvAvWwA",
      "AWvA.AfvvfA.AvWA",
      "AvA..AyAAyA..AvA",
      "AA...AyA.AyA..AA",
      "....AYA...AYA...",
      "....AA.....AA...",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      ".....AAAA.......",
      "....AHHHhA......",
      "...AhHHHHhA.....",
      "...AssshhhA.....",
      "..AeesshhhA..AA.",
      "..AsSsshhA..AwwA",
      "...AAssAA..AwwWA",
      "....AffAAAAwwWvA",
      "...AfsffAwwWWvA.",
      "...AffffAwWvvA..",
      "...AfffffAvvA...",
      "....AfffvvAA....",
      ".....AyAyA......",
      "....AyA.AyA.....",
      "...AYA...AYA....",
      "...AA.....AA....",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    sideB: [
      "................",
      "................",
      "................",
      ".....AAAA.......",
      "....AHHHhA......",
      "...AhHHHHhA.....",
      "...AssshhhA.....",
      "..AeesshhhA.....",
      "..AsSsshhA......",
      "...AAssAA.......",
      "....AffAAAAA....",
      "...AfsffAwwwAA..",
      "...AffffAwwWWwA.",
      "...AfffffAWWvvwA",
      "....AfffvvAvvAAA",
      ".....AyAyA.AA...",
      "....AyA.AyA.....",
      "...AYA...AYA....",
      "...AA.....AA....",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  };
  // 山ヤギ
  SMALL.goat = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..AA........AA..",
      ".AhHA......AhHA.",
      ".AhA.A....A.AhA.",
      ".AHhAAAAAAAAhHA.",
      "..AAwwwwwwwwAA..",
      "..AWwwwwwwwwWA..",
      "..AwAewwwwAewA..",
      "..AwwwwwwwwwwA..",
      "...AWwwppwwWA...",
      "..AAwWwwwwWwAA..",
      ".AwwAAWWWWAAwwA.",
      ".AwwwwwwwwwwwwA.",
      ".AWwwwwwwwwwwWA.",
      ".AWwwwwwwwwwwWA.",
      "..AWWWAAAAWWWA..",
      "..AgWA....AWgA..",
      "..AbbA....AbbA..",
      "..AAAA....AAAA.."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..AA........AA..",
      ".AhHA......AhHA.",
      ".AhA.A....A.AhA.",
      ".AHhAAAAAAAAhHA.",
      "..AAwwwwwwwwAA..",
      "..AWwwwwwwwwWA..",
      "..AwwwwwwwwwwA..",
      "..AWwwwwwwwwWA..",
      "..AAWwwwwwwWAA..",
      ".AwwAWWWWWWAwwA.",
      ".AwwwwwwwwwwwwA.",
      ".AWwwwwwwwwwwWA.",
      ".AWwwwwwwwwwwWA.",
      ".AWWwwwAAwwwWWA.",
      "..AWWWAWWAWWWA..",
      "..AgWA.AA.AWgA..",
      "..AbbA....AbbA..",
      "..AAAA....AAAA.."
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..AAA...........",
      ".AhHhA..........",
      "AhAAhHA.........",
      "AhA.AHA.........",
      ".AA.AwwA........",
      "...AwwwwAAAAAAA.",
      "..AwAewwwwwwwwwA",
      ".AwwwwwwwwwwwwwA",
      "ApwwwwwwwwwwwwwA",
      ".AAWwwwwwwwwwwWA",
      "..AgAWwwwwwwwWWA",
      "...AWAWWWWWWWWA.",
      "...AgWAAAAAAWgA.",
      "...AgWA....AgWA.",
      "...AbbA....AbbA.",
      "...AAAA....AAAA."
    ]
  };
  // 岩の子ゴーレム
  SMALL.golem_kid = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....AAAAAA.....",
      "....ArrrrRRA....",
      "...ArrmmrrRqA...",
      "...ArReRReRqA...",
      "...ARRRRRRRqA...",
      "..AAAqqqqqqAAA..",
      ".ArrAAAAAAAArrA.",
      "ArrRArrrrRRAqRqA",
      "ArRqArReERRAqRqA",
      "ARqqARRRRRqAqqQA",
      "AqqAArRRRRqAAqQA",
      ".AAArrRqqRRqAAA.",
      "...ARRqAAqqqA...",
      "...AqqA..AqqA...",
      "..ArrRA..ArRqA..",
      "..AAAAA..AAAAA.."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....AAAAAA.....",
      "....ArrrrRRA....",
      "...ArrrrrrRqA...",
      "...ArRRRRRRqA...",
      "...ARRmmRRRqA...",
      "..AAAqqqqqqAAA..",
      ".ArrAAAAAAAArrA.",
      "ArrRArrrrRRAqRqA",
      "ArRqArRRRRRAqRqA",
      "ARqqARRmmRqAqqQA",
      "AqqAArRRRRqAAqQA",
      ".AAArrRqqRRqAAA.",
      "...ARRqAAqqqA...",
      "...AqqA..AqqA...",
      "..ArrRA..ArRqA..",
      "..AAAAA..AAAAA.."
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....AAAAAA......",
      "...ArrrmmRA.....",
      "..ArrrrrRRqA....",
      "..AeRRRRRRqA....",
      "..ARRRRRRRqA....",
      "...AqqqqqqA.....",
      "..AArrrRRRAA....",
      ".ArrArrrRRqrA...",
      ".ArRArReRRqRA...",
      ".ARqArRRRRqqA...",
      ".AqqArRRRqqqA...",
      "..AAArRqqRqA....",
      "....ARRqqqqA....",
      "....AqqAAqqA....",
      "...ArrRA.ArRA...",
      "...AAAAA.AAAA..."
    ]
  };
  SMALL.snow_wolf = SMALL.wolf;
  SMALL.wind_sprite = SMALL.light_sprite;
  // ---- 白銀の霊峰の敵（地方2の雪山。段階2、2026-11-09）。絵は Claude が描いた ----
  // 雪男：白い毛のかたまり。顔は青みがかった灰色
  SMALL.yeti = {
    down: [
      "................",
      "................",
      "................",
      "......AAAA......",
      "....AAwwwwAA....",
      "...AwwwwwwwWA...",
      "...AwffffffWA...",
      "..AwfeFffeFfWA..",
      "..AwfFFFFFFfWA..",
      "..AwwfFmmFfwWA..",
      ".AAwwwffffwwWAA.",
      "AwwAwwwwwwwwAWwA",
      "AwwAwwwwwwwWAWgA",
      "AwwAwwwwwwwWAWgA",
      "AwwAwwwwwwWWAgWA",
      "AffAwwwwwwWWAffA",
      ".AAAwwwwwWWgAAA.",
      "...AwwwWWWggA...",
      "...AwwgAAgWgA...",
      "...AwwgA.AwgA...",
      "..AwwWgA.AwWgA..",
      "..AffffA.AfffA..",
      "..AAAAAA.AAAAA..",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "......AAAA......",
      "....AAwwwwAA....",
      "...AwwwwwwwWA...",
      "...AwwwwwwwWA...",
      "..AwwwwwwwwwWA..",
      "..AwwwwwwwwwWA..",
      "..AwwwwwwwwWWA..",
      ".AAwwwwwwwwWWAA.",
      "AwwAwwwwwwwWAWwA",
      "AwwAwwwwwwwWAWgA",
      "AwwAwwwwwwwWAWgA",
      "AwwAwwwwwwWWAgWA",
      "AffAwwwwwWWWAffA",
      ".AAAwwwwwWWgAAA.",
      "...AwwwWWWggA...",
      "...AwwgAAgWgA...",
      "...AwwgA.AwgA...",
      "..AwwWgA.AwWgA..",
      "..AffffA.AfffA..",
      "..AAAAAA.AAAAA..",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      ".....AAAA.......",
      "...AAwwwwAA.....",
      "..AffwwwwwWA....",
      ".AfeFfwwwwWA....",
      ".AfFFfwwwwwWA...",
      ".AmFffwwwwwWA...",
      "..AffwwwwwWWA...",
      "..AAwwwwwwWWA...",
      ".AwwAwwwwwwWWA..",
      ".AwwAwwwwwwWgA..",
      ".AwgAwwwwwWWgA..",
      ".AffAwwwwwWWgA..",
      "..AAAwwwwWWggA..",
      "....AwwwWWWgA...",
      "....AwwWWggA....",
      "....AwwgAWgA....",
      "....AwwgAWgA....",
      "...AwwWgAwWgA...",
      "...AffffAfffA...",
      "...AAAAAAAAAA...",
      "................"
    ]
  };
  // ペンギンの兵隊：鉄のかぶとをかぶったペンギン。腹ばいですべって突っこむ
  SMALL.penguin = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhhhhA.....",
      "....AhhhhhhA....",
      "....AkwekewkA...",
      "....AkwwwwwkA...",
      "....AkkyyykkA...",
      "...AkkwwwwwkkA..",
      "..AkkAwwwwwAkkA.",
      "..AkkAwwwwwAkkA.",
      "..AkAwwwwwwwAkA.",
      "...AAwwwwwwwAA..",
      "....AwwwwwwwA...",
      "....AkwwwwwkA...",
      ".....AkkkkkA....",
      "....AyyA.AyyA...",
      "....AAAA.AAAA...",
      "................",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AhhhhA.....",
      "....AhhhhhhA....",
      "....AkkkkkkkA...",
      "....AkkkkkkkA...",
      "....AkkkkkkkA...",
      "...AkkkkkkkkkA..",
      "..AkkAkkkkkAkkA.",
      "..AkkAkkkkkAkkA.",
      "..AkAkkkkkkkAkA.",
      "...AAkkkkkkkAA..",
      "....AkkkkkkkA...",
      "....AkkkkkkkA...",
      ".....AkkkkkA....",
      "....AyyA.AyyA...",
      "....AAAA.AAAA...",
      "................",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....AAAA.......",
      "....AhhhhA......",
      "...AhwehhhA.....",
      "..AyykwkkkkA....",
      "...AAkwkkkkA....",
      "....AkwwkkkA....",
      "...AwwwwkkkkA...",
      "...AwwwwAkkkA...",
      "...AwwwwAkkkA...",
      "...AwwwwAkkkA...",
      "...AwwwwwAkkA...",
      "...AwwwwwkkkA...",
      "....AwwwkkkAA...",
      ".....AkkkkA.....",
      "....AyyyAA......",
      "....AAAAA.......",
      "................",
      "................"
    ]
  };
  // 氷のスライムの子：たおした氷のスライムが分かれた小さいスライム
  SMALL.ice_slime_mini = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIA......",
      "....AIHIIIA.....",
      "....AIAIJAIA....",
      "....AJIIIIJA....",
      ".....AAAAAA....."
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIA......",
      "....AIHIIIA.....",
      "....AIAIJAIA....",
      "....AJIIIIJA....",
      ".....AAAAAA....."
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......AA.......",
      ".....AAHIA......",
      "....AIHIIIA.....",
      "....AIAIJAIA....",
      "....AJIIIIJA....",
      ".....AAAAAA....."
    ]
  };
  // 雪だるま（スノーゴーレムがくずれたときに出る）：白い2段の体に、木の枝のうで・炭の目・にんじんの鼻・赤いマフラー
  SMALL.snowman = {
    down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AwwwwA.....",
      "....AwewwewA....",
      "....AwwooowA....",
      "....AWwwwwWA....",
      ".....AkkkkA.....",
      "...AAwwwwwwAA...",
      "..AwwwwbwwwwWA..",
      "..AwwwwwwwwwWA..",
      ".AAwwwwbwwwWWAA.",
      "t.AwwwwwwwwWWA.t",
      ".tAWwwwbwwwWWAt.",
      "..AWWwwwwwWWgA..",
      "...AAWWWWWggA...",
      "....AAAAAAAA....",
      "................",
      "................",
      "................"
    ],
    up: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AwwwwA.....",
      "....AwwwwwwA....",
      "....AwwwwwwA....",
      "....AWwwwwWA....",
      ".....AkkkkA.....",
      "...AAwwwwwwAA...",
      "..AwwwwwwwwwWA..",
      "..AwwwwwwwwwWA..",
      ".AAwwwwwwwwWWAA.",
      "t.AwwwwwwwwWWA.t",
      ".tAWwwwwwwwWWAt.",
      "..AWWwwwwwWWgA..",
      "...AAWWWWWggA...",
      "....AAAAAAAA....",
      "................",
      "................",
      "................"
    ],
    side: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......AAAA......",
      ".....AwwwwA.....",
      "....AwewwewA....",
      "....AwwooowA....",
      "....AWwwwwWA....",
      ".....AkkkkA.....",
      "...AAwwwwwwAA...",
      "..AwwwwbwwwwWA..",
      "..AwwwwwwwwwWA..",
      ".AAwwwwbwwwWWAA.",
      "t.AwwwwwwwwWWA.t",
      ".tAWwwwbwwwWWAt.",
      "..AWWwwwwwWWgA..",
      "...AAWWWWWggA...",
      "....AAAAAAAA....",
      "................",
      "................",
      "................"
    ]
  };
  SMALL.ice_slime = SMALL.slime;
  SMALL.ice_sprite = SMALL.light_sprite;
  // 水晶の鍾乳洞（地方3。段階2、2026-11-14 Claude が描いた）
  // 洞くつガニ：正面の絵だけ（カニは横に歩くので、どの向きも同じ絵）。背中に水晶が光る
  SMALL.cave_crab = { down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".AA..........AA.",
      "AorA........AroA",
      "ArrA..A..A..ArrA",
      ".ArA.AeAAeA.ArA.",
      "..ArAArrrrAArA..",
      "...AArrcCrrAA...",
      "..AorrrccrrrRA..",
      ".AorrrrrrrrrrRA.",
      ".ArrrrrrrrrrrRA.",
      "..ARrrrrrrrrRA..",
      ".A.ARRRRRRRRA.A.",
      "A.A.AAAAAAAA.A.A",
      "A.A..A....A..A.A",
      "................",
      "................",
      "................"
    ] };
  SMALL_PAL.cave_crab = { A: "#140c1c", r: "#c84a3a", R: "#8a2a2a", o: "#f08a6a", e: "#f0e060", c: "#80d0ff", C: "#e4faff" };
  // 地底の半魚人：ゴブリンの槍兵の体に、魚の頭とひれ（槍は enemies.js で三つまたにして描く）
  SMALL.fishman = (function () {
    var src = SMALL.goblin_spear, out = {};
    var HEAD = [".......AA.......", "......AUTA......", ".....AUTTXA.....", "....AQRRQQOA....", "A..AQRRQQQOOA..A"];
    var HEAD_SIDE = ["........AA......", ".......AUTA.....", "......AUTXA.....", "....AQRRQOOA....", "...AQRRQQQOOA..."];
    ["down", "up", "side"].forEach(function (d) {
      var rows = src[d].slice(), h = d === "side" ? HEAD_SIDE : HEAD;
      for (var i = 0; i < h.length; i++) rows[3 + i] = h[i];
      out[d] = rows;
    });
    return out;
  })();
  SMALL_PAL.fishman = palWith({ Q: "#3a8a8a", R: "#5ab8b0", O: "#245a60", U: "#c8f4ff", T: "#7ad0e0", X: "#4a9ab0", F: "#a8e8e0", B: "#f0e060", K: "#140c1c",
                                C: "#4e8a40", D: "#2a5a2e", V: "#7aaa4a", Y: "#a8e8e0" });   // 腰みのは海草の緑
  // 水晶の精は光の精、水晶コウモリは大コウモリの絵で、色だけちがう
  SMALL.crystal_sprite = SMALL.light_sprite;
  SMALL_PAL.crystal_sprite = palWith({ H: "#eef8ff", B: "#a8a0ff", W: "#5a4ab8" });
  SMALL.crystal_bat = SMALL.bat;
  SMALL_PAL.crystal_bat = palWith({ M: "#24406a", L: "#80d0ff", K: "#e4faff", H: "#ffffff" });
  // しずみの湖底神殿（地方3。段階2、2026-11-18 Claude が描いた）
  // しずみの神官は影の魔導士の絵で、色だけちがう
  SMALL.stone_guard = SMALL.thief_sword;   // 盗賊の剣士の形を、青みがかった白い石の色にした（フードをかぶった剣士の像）。剣は enemies.js で重ねる
  SMALL_PAL.stone_guard = { A: "#140c1c", l: "#6e8c8e", m: "#a8c4c0", s: "#c8dcd8", f: "#a8c4c0", n: "#6e8c8e", x: "#466068", z: "#466068", Z: "#6e8c8e",
                            h: "#2a4048", p: "#2a4048", j: "#466068", k: "#7ff0ff", y: "#a8c4c0", o: "#6e8c8e", q: "#466068", r: "#6e8c8e" };
  SMALL.priest = SMALL.shadow_mage;
  SMALL_PAL.priest = palWith({ L: "#3a8ab0", M: "#1c4a6a", K: "#bff4ff", Y: "#c8a040" });
  // 神殿ウツボ：床の石のすきまから、くねった体を出している。口を大きくあけて、歯が見える。正面の絵だけ（どの向きも同じ絵）
  SMALL.moray = { down: [
      "................",
      "................",
      "................",
      ".....AAAAA......",
      "....AyyyyyA.....",
      "...AyekyyyYA....",
      "...AyyyyyyYA....",
      "..AwmwmwyyyA....",
      "..AmmmmmmyyA....",
      "..AwmwmwyyYA....",
      "...AAAAyyyYA....",
      "......AyYyyA....",
      ".....AygyyYA....",
      "....AygyyYA.....",
      "...AygyYyA......",
      "...AygyyyA......",
      "...AyYyyyA......",
      "....AgyyyYA.....",
      ".....AgyYyyA....",
      ".....AgyyyyA....",
      "...AAAyyyyyAAA..",
      "..AooAAAAAAAooA.",
      "...AooooooooooA.",
      "....AAAAAAAAAA.."
    ] };
  SMALL_PAL.moray = { A: "#140c1c", y: "#c8c048", Y: "#6a7a2a", g: "#ece88a", e: "#f8f8f0", k: "#140c1c", m: "#a03030", w: "#f8f8f0", o: "#0a2228" };
  // 神殿クラゲ：まるいかさと、ゆれる足。正面の絵だけ（浮いているので、どの向きも同じ絵）
  SMALL.jelly = { down: [
      "................",
      "................",
      "................",
      "................",
      ".....AAAAAA.....",
      "...AAhhppppAA...",
      "..AhhpppppppPA..",
      ".AhpppppppppPPA.",
      ".AppppppppppPPA.",
      "AppppAppppAppPPA",
      "APpppAppppAppPPA",
      "APPpppppppppPPqA",
      ".AqPPPPPPPPPPqA.",
      ".AAqqqqqqqqqqAA.",
      "..AtA.tA.At.AtA.",
      "..At..tA.At..tA.",
      "...At.At.tA.tA..",
      "...At..tAt..tA..",
      "..At...tAt...tA.",
      "..At..At..tA.At.",
      "...A..At..tA..A.",
      "......A....A....",
      "................",
      "................"
    ] };
  SMALL_PAL.jelly = { A: "#140c1c", h: "#fff0fa", p: "#f0a0d8", P: "#c870b8", q: "#8a4a90", t: "#f8c8ec" };
  // 色（ほかの敵の色とぶつからないように、この敵だけの一覧）。雪オオカミは白い毛と青い目、風の精は白と緑
  function palWith(o) { var r = {}, k; for (k in PAL) r[k] = PAL[k]; for (k in o) r[k] = o[k]; return r; }
  SMALL_PAL.harpy = { A: "#140c1c", h: "#3a3a8a", H: "#5a5ab8", s: "#f0c8a0", S: "#c8906a", e: "#140c1c", w: "#a8b8f0", W: "#6a7ac8", v: "#3e4a90", f: "#e8e0f8", y: "#f0c040", Y: "#a07820", k: "#d04648" };
  // ラフレシアのつぼみ（16×24）。時間がたつと咲いて毒の霧を出す
  SMALL.raff_bud = { down: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......AA.......",
        "......A43A......",
        ".....A4332A.....",
        ".....A3w32A.....",
        "....A43322wA....",
        "....A33w322A....",
        "....A322222A....",
        ".....AGgGGA.....",
        "......AGgA......",
        ".......Ag.......",
        "...AA..AgA..AA..",
        "..AGGA.AgA.AGGA.",
        "...AGgAAgAAgGA..",
        "....AAgggggAA...",
        ".....AAAAAAA....",
        "................"
      ] };
  SMALL_PAL.raff_bud = { A: "#140c1c", "1": "#5a1420", "2": "#8a2030", "3": "#c83a3a", "4": "#e86a5a", "5": "#f8a890", w: "#f4e8d8", W: "#c8b8a8", c: "#2a0e1a", C: "#5a2a3a", D: "#3a1626", s: "#e8d8c0", g: "#2e5c34", G: "#4e8a40", h: "#8ac85a", p: "#b46ad8", P: "#e0b0ff" };
  SMALL_PAL.goat = { A: "#140c1c", w: "#f0ece0", W: "#d0c8b4", g: "#a89e88", G: "#78705e", h: "#c8a060", H: "#8a6430", k: "#140c1c", e: "#f0c040", p: "#e8a0a0", b: "#5a5048" };
  SMALL_PAL.golem_kid = { A: "#140c1c", r: "#b0a898", R: "#8a8478", q: "#5e5a52", Q: "#3e3b36", m: "#5e8a46", M: "#3e6a34", e: "#7fd8ff", E: "#2a6aa0" };
  SMALL_PAL.snow_wolf = palWith({ b: "#ffffff", c: "#dfe6ee", d: "#a9b4c4", e: "#6f7a90", K: "#597dce" });
  SMALL_PAL.wind_sprite = palWith({ H: "#e8fff4", B: "#8ad8b0", W: "#3e8a6a" });
  SMALL_PAL.yeti = { A: "#140c1c", w: "#f4f8fc", W: "#c8d4e4", g: "#8a9ab4", f: "#7a8ca8", F: "#4e5e7a", e: "#140c1c", m: "#3a2030" };
  SMALL_PAL.penguin = { A: "#140c1c", k: "#2a3248", w: "#f4f8fc", y: "#f0b030", e: "#140c1c", h: "#8a96a8" };
  SMALL_PAL.ice_slime = palWith({ H: "#ffffff", I: "#8ccbf0", J: "#3a7ab8" });   // 雪の上でも見えるように、少し濃い水色
  SMALL_PAL.ice_slime_mini = SMALL_PAL.ice_slime;
  SMALL_PAL.snowman = { A: "#140c1c", w: "#f4f8fc", W: "#c8d4e4", g: "#8a9ab4", e: "#140c1c", o: "#f08030", k: "#d04648", b: "#2a2a34", t: "#6a4a2a" };
  SMALL_PAL.ice_sprite = palWith({ H: "#d8f0ff", B: "#4aa0e0", W: "#1e4a8a" });
  // 紅蓮の火山（地方3。段階2、2026-11-20 Claude が描いた）。どれも前の敵の絵で、色だけちがう
  // 溶岩スライムは水のスライム、炎のコウモリは大コウモリ、炎の精は光の精、溶岩の岩人形は岩の子ゴーレム（こけのところが、光る溶岩のすじ）
  SMALL.lava_slime = SMALL.slime;
  SMALL_PAL.lava_slime = palWith({ H: "#ffe060", I: "#f06a18", J: "#9a1e08" });
  SMALL.lava_slime_mini = SMALL.ice_slime_mini;
  SMALL_PAL.lava_slime_mini = SMALL_PAL.lava_slime;
  SMALL.flame_bat = SMALL.bat;
  SMALL_PAL.flame_bat = palWith({ M: "#c03a14", L: "#f8a040", K: "#ffe060", H: "#ffffff" });
  SMALL.fire_sprite = SMALL.light_sprite;
  SMALL_PAL.fire_sprite = palWith({ H: "#ffe060", B: "#f06a18", W: "#b02a10" });
  SMALL.magma_golem = SMALL.golem_kid;
  SMALL_PAL.magma_golem = { A: "#140c1c", r: "#9a8478", R: "#6e5a52", q: "#4a3a36", Q: "#2e2220", m: "#f06a18", M: "#d84410", e: "#ffe060", E: "#f06a18" };
  // 保護者の絵ができるまでの仮の絵：ゴブリンの絵の色を変えて使う（PLACEHOLDER。{ base: "goblin_sword", swap: { 文字: 文字 } }）。
  // 絵が届いたら SMALL に足して、ここから消す。盗賊（2026-11-03）・ドワーフ（2026-11-07）は絵が入ったので、今は空
  var PLACEHOLDER = {};
  var STATUE = {
    statue_wood:   { C: "u", V: "t", D: "v", Y: "w", R: "t", F: "t", Q: "u", O: "v", B: "w", K: "w", H: "t", U: "t", T: "u" },
    statue_stone:  { C: "X", V: "T", D: "Y", Y: "Y", R: "U", F: "T", Q: "T", O: "X", B: "Y", K: "Y", H: "U", U: "U", T: "T" },
    statue_bronze: { C: "6", V: "7", D: "5", Y: "5", R: "8", F: "7", Q: "7", O: "6", B: "9", K: "9", H: "8", U: "8", T: "7" }
  };
  // 2026-11-09 足した像（鉄・鋼・ミスリル）：銅像と同じ入れかえで、5〜9 の色だけ像ごとに変える（暗い→明るい、9 は目と飾り）
  STATUE.statue_iron = STATUE.statue_steel = STATUE.statue_mithril = STATUE.statue_bronze;
  SMALL_PAL.statue_iron    = palWith({ "5": "#24262e", "6": "#454a56", "7": "#6e7482", "8": "#a4aab4", "9": "#9a5a32" });   // 鉄：黒っぽい灰色と赤さび
  SMALL_PAL.statue_steel   = palWith({ "5": "#2e3a4c", "6": "#536580", "7": "#8ea4bc", "8": "#dae6f2", "9": "#4a7ad0" });   // 鋼：青みのある銀
  SMALL_PAL.statue_mithril = palWith({ "5": "#2e5260", "6": "#5a96a6", "7": "#98d8e2", "8": "#effdff", "9": "#b49aff" });   // ミスリル：水色に光る銀
  // 2026-11-30 足した像（プラチナ・黒曜・ダイヤ）
  STATUE.statue_platinum = STATUE.statue_obsidian = STATUE.statue_diamond = STATUE.statue_bronze;
  SMALL_PAL.statue_platinum = palWith({ "5": "#5a5c6a", "6": "#9a9cac", "7": "#d4d6e2", "8": "#ffffff", "9": "#e0b850" });   // プラチナ：白っぽい銀と金の目
  SMALL_PAL.statue_obsidian = palWith({ "5": "#0c0810", "6": "#241a2c", "7": "#3e3048", "8": "#6e5a80", "9": "#ff5a20" });   // 黒曜：黒いガラスと赤く光る目
  SMALL_PAL.statue_diamond  = palWith({ "5": "#3a7a9a", "6": "#7ac8e6", "7": "#bff4ff", "8": "#ffffff", "9": "#ff7ad8" });   // ダイヤ：すきとおった水色ときらめき
  // 大怪鳥（烈風の峰12階・主。2026-11-09、72×50、正面）。up＝つばさを上げた形、down＝つばさを下げた形（かわりばんこで羽ばたく）、dive＝つばさをたたんで急降下
  var ROC = {
    up: [
      "........................................................................",
      "........................................................................",
      "..AA...............................................................AA...",
      ".A33AAAAAA...................................................AAAAAA33A..",
      ".A33333344AAAAAA.......................................AAAAAA44333333A..",
      ".A23333344444444AAA.................................AAA44444444333332A..",
      ".Aff222224444444444A...............A...............A444444444422222ffA..",
      "..Affffff23333344444A...........AAAwAAA...........A44444333332ffffffA...",
      "..Affffff23333333334A..........AwwwwwwwA..........A43333333332ffffffA...",
      "..Affffff133333333334A........AwwwwwwwwwA........A433333333331ffffffA...",
      "..Affffff1112222333344A.......AwwwwwwwwwA.......A4433332222111ffffffA...",
      "..Affffff11122222223344A.....AwAAAwwwAAAwA.....A44332222222111ffffffA...",
      "...Afffff111222222223344A....AwAywwwwwyAwA....A443322222222111fffffA....",
      "...Afffff111222222222334A....AwwwwwyywwwwA....A433322222222111ffffA.....",
      "...AfAfff1112222222223334A...AWwwwyyyYwwwWA..A4333222222222111ffffA.....",
      "....AAffA11122222222223344A.AWAWWwyyYYWWAAWAA44332222222222111fAffA.....",
      "......AfA111222222222223344AAg2WWwwyYwWW3AgA4433222222222221A1fAAA......",
      ".......AA11A2222222222223344AA23WwwAYwW33AA44332222222222A21A1A.........",
      ".........AAA22A22A2222222334A223333WA33332A43332222222A22A21AA..........",
      "............AAA22A222222233322233333333332233322222222A22AAA............",
      "...............AAA22222222332223333333333223322222222A.AA...............",
      "..................AA2222222322233333333332232222222AA...................",
      "....................A22222222223333333333222222222A.....................",
      ".....................A222222222455455455322222222A......................",
      ".....................A222222222554554554322222222A......................",
      "......................A2222222254554554532222222A.......................",
      "......................A2222222245545545532222222A.......................",
      ".......................A22222225545545543222222A........................",
      ".......................A22222225455455453222222A........................",
      "........................A222222455455455322222A.........................",
      ".........................A2222255455455432222A..........................",
      ".........................A2222254554554532222A..........................",
      "..........................A22224554554553222A...........................",
      "..........................A2A2255455455432A2A...........................",
      "...........................A.A25455455453A.A............................",
      ".............................A24523323553A..............................",
      "..............................A5y23323y4A...............................",
      "...............................Ay23323yA................................",
      "..............................AYYY332YYYA...............................",
      "..............................A332332332A...............................",
      ".............................A23323323323A..............................",
      ".............................A23323323323A..............................",
      "............................A3233233233233A.............................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ],
    down: [
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "...................................A....................................",
      "................................AAAwAAA.................................",
      "...............................AwwwwwwwA................................",
      "..............................AwwwwwwwwwA...............................",
      "..............................AwwwwwwwwwA...............................",
      ".............................AwAAAwwwAAAwA..............................",
      ".............................AwAywwwwwyAwA..............................",
      ".............................AwwwwwyywwwwA..............................",
      ".............................AWwwwyyyYwwwWA.............................",
      "............................AWAWWwyyYYWWAAWA............................",
      "............................Ag2WWwwyYwWW3AgA............................",
      ".............................A23WwwAYwW33AA.............................",
      "............................A223333WA33332A.............................",
      "...........................A222333333333322A............................",
      "...........................A222333333333322A............................",
      "...........................A222333333333322A............................",
      "..........................A22223333333333222A...........................",
      "........................AA4222245545545532224AA.........................",
      "......................AA44422225545545543222444AA.......................",
      "....................AA444432222545545545322234444AA.....................",
      "...................A4444333222245545545532223334444A....................",
      "............AAAAAAA444433332222554554554322233334444AAAAAAA.............",
      ".....AAAAAAA44444444433333222225455455453222233333444444444AAAAAAA......",
      "..AAA3334444444444433333222222245545545532222223333344444444444333AAA...",
      ".A3333334444433333333322222222255455455432222222233333333344444333333A..",
      ".A3333222233333333332222222222254554554532222222222333333333322223333A..",
      ".A222ffff23333333322222222222224554554553222222222222333333332ffff222A..",
      "..Affffff2332222222222222222A2255455455432A2222222222222222332ffffffA...",
      "..Affffff111222222222222222A.A25455455453A.A222222222222222111ffffffA...",
      "..Affffff11122222222222222A..A24523323553A..A22222222222222111ffffffA...",
      "..Affffff1112222222222222A....A5y23323y4A....A2222222222222111ffffffA...",
      "...AfAfff111222222222222A......Ay23323yA......A222222222222111ffffAA....",
      "...AfAffA111222222222222A.....AYYY332YYYA.....A222222222222111fAffA.....",
      "....AAffA11A22A22222222A......A332332332A......A222222222A21A1fAfA......",
      "......AA.A1A22A22A2222A......A23323323323A......A22222A22A21AAA.A.......",
      "..........A.AAA22A222A.......A23323323323A.......A2222A2A.AA............",
      "...............AA.AAA.......A3233233233233A.......AAAA.A................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ],
    dive: [
      "........................................................................",
      "...................A...............................A....................",
      "..................A3AA...........................AA3A...................",
      "..................A333AAA.....................AAA333A...................",
      "..................A333444AA........A........AA444333A...................",
      "..................Af2244444A....AAAwAAA....A4444422fA...................",
      "..................Afff23444A...AwwwwwwwA...A44432fffA...................",
      "..................Afff23333A..AwwwwwwwwwA..A33332fffA...................",
      "..................Afff233334A.AwwwwwwwwwA.A433332fffA...................",
      "..................Afff112334AAwAAAwwwAAAwAA433211ffA....................",
      "..................Afff112223AAwAywwwwwyAwAA322211ffA....................",
      "...................Aff112223AAwwwwwyywwwwAA322211ffA....................",
      "...................Aff1122234AWwwwyyyYwwwW4322211ffA....................",
      "....................Af1122224WAWWwyyYYWWAAW222211ffA....................",
      "....................Af1122223g2WWwwyYwWW3Ag222211AfA....................",
      "....................AfA122223A23WwwAYwW33A322221A.A.....................",
      ".....................A.A22223223333WA33332322221A.......................",
      ".......................A2A2222233333333332222AA1A.......................",
      ".......................A2AA222233333333332222A.A........................",
      "........................A.A222233333333332222A..........................",
      "..........................A22223333333333222A...........................",
      "..........................A22225545545543222A...........................",
      "..........................A22225455455453222A...........................",
      "..........................A22224554554553222A...........................",
      "..........................A22225545545543222A...........................",
      "..........................A22225455455453222A...........................",
      "..........................A22224554554553222A...........................",
      "..........................A22225545545543222A...........................",
      "...........................A222545545545322A............................",
      "...........................A222455455455322A............................",
      "...........................A222554554554322A............................",
      "............................A2254554554532A.............................",
      ".............................A24554554553A..............................",
      ".............................A25523323543A..............................",
      "..............................A5y23323y5A...............................",
      "...............................Ay23323yA................................",
      "..............................AYYY332YYYA...............................",
      "..............................A332332332A...............................",
      ".............................A23323323323A..............................",
      ".............................A23323323323A..............................",
      "............................A3233233233233A.............................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ]
  };
  ROC.stand = ROC.up;   // ボスをたおしたときの絵など（stand で呼ばれる）
  // ガルーダ（召喚士の幻獣・2体目。2026-11-30）：大怪鳥の絵を、黒い羽・角・赤い目にした（Claude の試作。保護者があとで直す）
  var GARUDA = {
    up: [
      "........................................................................",
      ".............................A...........A..............................",
      "..AA........................AhA.........AhA........................AA...",
      ".A33AAAAAA.................AhA...........AhA.................AAAAAA33A..",
      ".A33333344AAAAAA...........AhA...........AhA...........AAAAAA44333333A..",
      ".A23333344444444AAA........AHA...........AHA........AAA44444444333332A..",
      ".Aff222224444444444A.......AHHA....A....AHHA.......A444444444422222ffA..",
      "..Affffff23333344444A.......AHHAAAAwAAAAHHA.......A44444333332ffffffA...",
      "..Affffff23333333334A........AHHwwwwwwwHHA........A43333333332ffffffA...",
      "..Affffff133333333334A........AwwwwwwwwwA........A433333333331ffffffA...",
      "..Affffff1112222333344A.......AwwwwwwwwwA.......A4433332222111ffffffA...",
      "..Affffff11122222223344A.....AwAAAwwwAAAwA.....A44332222222111ffffffA...",
      "...Afffff111222222223344A....AwArwwwwwrAwA....A443322222222111fffffA....",
      "...Afffff111222222222334A....AwwwwwyywwwwA....A433322222222111ffffA.....",
      "...AfAfff1112222222223334A...AWwwwyyyYwwwWA..A4333222222222111ffffA.....",
      "....AAffA11122222222223344A.AWAWWwyyYYWWAAWAA44332222222222111fAffA.....",
      "......AfA111222222222223344AAg2WWwwyYwWW3AgA4433222222222221A1fAAA......",
      ".......AA11A2222222222223344AA23WwwAYwW33AA44332222222222A21A1A.........",
      ".........AAA22A22A2222222334A223333WA33332A43332222222A22A21AA..........",
      "............AAA22A222222233322233333333332233322222222A22AAA............",
      "...............AAA22222222332223333333333223322222222A.AA...............",
      "..................AA2222222322233333333332232222222AA...................",
      "....................A22222222223333333333222222222A.....................",
      ".....................A222222222455455455322222222A......................",
      ".....................A222222222554554554322222222A......................",
      "......................A2222222254554554532222222A.......................",
      "......................A2222222245545545532222222A.......................",
      ".......................A22222225545545543222222A........................",
      ".......................A22222225455455453222222A........................",
      "........................A222222455455455322222A.........................",
      ".........................A2222255455455432222A..........................",
      ".........................A2222254554554532222A..........................",
      "..........................A22224554554553222A...........................",
      "..........................A2A2255455455432A2A...........................",
      "...........................A.A25455455453A.A............................",
      ".............................A24523323553A..............................",
      "..............................A5y23323y4A...............................",
      "...............................Ay23323yA................................",
      "..............................AYYY332YYYA...............................",
      "..............................A332332332A...............................",
      ".............................A23323323323A..............................",
      ".............................A23323323323A..............................",
      "............................A3233233233233A.............................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ],
    down: [
      "........................................................................",
      ".............................A...........A..............................",
      "............................AhA.........AhA.............................",
      "...........................AhA...........AhA............................",
      "...........................AhA...........AhA............................",
      "...........................AHA...........AHA............................",
      "...........................AHHA....A....AHHA............................",
      "............................AHHAAAAwAAAAHHA.............................",
      ".............................AHHwwwwwwwHHA..............................",
      "..............................AwwwwwwwwwA...............................",
      "..............................AwwwwwwwwwA...............................",
      ".............................AwAAAwwwAAAwA..............................",
      ".............................AwArwwwwwrAwA..............................",
      ".............................AwwwwwyywwwwA..............................",
      ".............................AWwwwyyyYwwwWA.............................",
      "............................AWAWWwyyYYWWAAWA............................",
      "............................Ag2WWwwyYwWW3AgA............................",
      ".............................A23WwwAYwW33AA.............................",
      "............................A223333WA33332A.............................",
      "...........................A222333333333322A............................",
      "...........................A222333333333322A............................",
      "...........................A222333333333322A............................",
      "..........................A22223333333333222A...........................",
      "........................AA4222245545545532224AA.........................",
      "......................AA44422225545545543222444AA.......................",
      "....................AA444432222545545545322234444AA.....................",
      "...................A4444333222245545545532223334444A....................",
      "............AAAAAAA444433332222554554554322233334444AAAAAAA.............",
      ".....AAAAAAA44444444433333222225455455453222233333444444444AAAAAAA......",
      "..AAA3334444444444433333222222245545545532222223333344444444444333AAA...",
      ".A3333334444433333333322222222255455455432222222233333333344444333333A..",
      ".A3333222233333333332222222222254554554532222222222333333333322223333A..",
      ".A222ffff23333333322222222222224554554553222222222222333333332ffff222A..",
      "..Affffff2332222222222222222A2255455455432A2222222222222222332ffffffA...",
      "..Affffff111222222222222222A.A25455455453A.A222222222222222111ffffffA...",
      "..Affffff11122222222222222A..A24523323553A..A22222222222222111ffffffA...",
      "..Affffff1112222222222222A....A5y23323y4A....A2222222222222111ffffffA...",
      "...AfAfff111222222222222A......Ay23323yA......A222222222222111ffffAA....",
      "...AfAffA111222222222222A.....AYYY332YYYA.....A222222222222111fAffA.....",
      "....AAffA11A22A22222222A......A332332332A......A222222222A21A1fAfA......",
      "......AA.A1A22A22A2222A......A23323323323A......A22222A22A21AAA.A.......",
      "..........A.AAA22A222A.......A23323323323A.......A2222A2A.AA............",
      "...............AA.AAA.......A3233233233233A.......AAAA.A................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ],
    dive: [
      "............................AhA.........AhA.............................",
      "...................A.......AhA...........AhA.......A....................",
      "..................A3AA.....AhA...........AhA.....AA3A...................",
      "..................A333AAA..AHA...........AHA..AAA333A...................",
      "..................A333444AAAHHA....A....AHHAAA444333A...................",
      "..................Af2244444AAHHAAAAwAAAAHHAA4444422fA...................",
      "..................Afff23444A.AHHwwwwwwwHHA.A44432fffA...................",
      "..................Afff23333A..AwwwwwwwwwA..A33332fffA...................",
      "..................Afff233334A.AwwwwwwwwwA.A433332fffA...................",
      "..................Afff112334AAwAAAwwwAAAwAA433211ffA....................",
      "..................Afff112223AAwArwwwwwrAwAA322211ffA....................",
      "...................Aff112223AAwwwwwyywwwwAA322211ffA....................",
      "...................Aff1122234AWwwwyyyYwwwW4322211ffA....................",
      "....................Af1122224WAWWwyyYYWWAAW222211ffA....................",
      "....................Af1122223g2WWwwyYwWW3Ag222211AfA....................",
      "....................AfA122223A23WwwAYwW33A322221A.A.....................",
      ".....................A.A22223223333WA33332322221A.......................",
      ".......................A2A2222233333333332222AA1A.......................",
      ".......................A2AA222233333333332222A.A........................",
      "........................A.A222233333333332222A..........................",
      "..........................A22223333333333222A...........................",
      "..........................A22225545545543222A...........................",
      "..........................A22225455455453222A...........................",
      "..........................A22224554554553222A...........................",
      "..........................A22225545545543222A...........................",
      "..........................A22225455455453222A...........................",
      "..........................A22224554554553222A...........................",
      "..........................A22225545545543222A...........................",
      "...........................A222545545545322A............................",
      "...........................A222455455455322A............................",
      "...........................A222554554554322A............................",
      "............................A2254554554532A.............................",
      ".............................A24554554553A..............................",
      ".............................A25523323543A..............................",
      "..............................A5y23323y5A...............................",
      "...............................Ay23323yA................................",
      "..............................AYYY332YYYA...............................",
      "..............................A332332332A...............................",
      ".............................A23323323323A..............................",
      ".............................A23323323323A..............................",
      "............................A3233233233233A.............................",
      "............................A3233233233233A.............................",
      "...........................A111111111111111A............................",
      "...........................A111111111111111A............................",
      "............................AAAAAAAAAAAAAAA.............................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................",
      "........................................................................"
    ]
  };
  GARUDA.stand = GARUDA.up;   // ボスをたおしたときの絵など（stand で呼ばれる）
  // リヴァイアサン（召喚士の幻獣・3体目。2026-12-01）：水竜の絵を、青黒の体・金の目・赤いふちのひれ・金のとげにした（Claude の試作。保護者があとで直す）
  var LEVIA = {
    stand: [
      "...................AhhAAA.....AFFA.....AAAhhA...................",
      "....................AAhhhA...AFffFA...AhhhAA....................",
      "......................AhhhA.AAFffFAA.AhhhA......................",
      ".......A.AA...........AhhhhAsFffffFMAhhhhA...........AA.A.......",
      "......AhAFFAAA.........AhhsssmffffmMMMhhA.........AAAFFAhA......",
      ".......AAFFFFFAAA......AsssssmmmmmmMMMMMA......AAAFFFFFAA.......",
      "........AFffFFFFFAAA..AssssssmMmmMmMMMMMMA..AAAFFFFFffFA........",
      ".......AhAFffffFFFFFAAsssssssmmmmmmMMMMMMMAAFFFFFffffFAhA.......",
      "........AAFfffffffFFFAsssssssmMmmMmMMMMMMMAFFFfffffffFAA........",
      "........AAFffffffffFAMNNNNmMmmmmmmmmMmNNNNMAFffffffffFAA........",
      ".......AhAFfffffffFAAmmeeNNNNmMmmMmNNNNeemmAAFfffffffFAhA.......",
      "........AAFFFFFFFFFFFMeewkeemmmmmmmmeekweeMFFFFFFFFFFFAA........",
      "........AAFffffFFAAAAMeeekeeMMMMMMMMeekeeeMAAAAFFffffFAA........",
      ".......AhAFfffFAAAAFFFMeeeeMMMMMMMMMMeeeeMFFFAAAAFfffFAhA.......",
      "........A.AFfFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFfFA.A........",
      ".........AAFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFAA.........",
      "........AhAFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFAhA........",
      ".........A.AAA..........AssssmmmmmmMMMMA..........AAA.A.........",
      "....................A...AmmmmkmmmmkmmmmA...A....................",
      "...................AhA..AmmmmmmmmmmmmmmA..AhA...................",
      "....................AFAA.AMMMMMMMMMMMMA.AAFA....................",
      ".....................AFFAssNNNNNNNNNNMMAFFA.....................",
      "....................AhAFFssmMbbbbbbMmMMFFAhA....................",
      ".....................A.AFssmMbbbbbbMmMMFA.A.....................",
      ".......................AAssmMBBBBBBMmMMAA.......................",
      "......................AhAsmmMbbbbbbMmmMAhA......................",
      "....................A..AAsmmMbbbbbbMmmMAA..A....................",
      "...................AFAAAssmMMbbbbbbMMmMMAAAFA...................",
      "..................AhAFFAssmMMBBBBBBMMmMMAFFAhA..................",
      "............AA.....A.AFFssmMMbbbbbbMMmMMFFA.A.....AA............",
      "..........AAFFAAAA....AFssmMbbbbbbbbMmMMFA....AAAAFFAA..........",
      ".........AhAFFFFFFAAAAAFsmmMbbbbbbbbMmmMFAAAAAFFFFFFAhA.........",
      "..........A.AFfFFFFFFFAAsmmMBBBBBBBBMmmMAAFFFFFFFfFA.A..........",
      "...........AAFffffFFFFFssmMMbbbbbbbbMMmMMFFFFFffffFAA...........",
      "..........AhAFffffffffFssmMMbbbbbbbbMMmMMFffffffffFAhA..........",
      "...........AAFffffffffFssmMMbbbbbbbbMMmMMFffffffffFAA...........",
      "............AFfffFFFFffssmMMBBBBBBBBMMmMMffFFFFfffFA............",
      "...........AhAFFFAAAsffsmmMMbbbbbbbbMMmmMffMAAAFFFAhA...........",
      "............AAFAA.AmmmfsmmMMbbbbbbbbMMmmMfmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ],
    walkA: [
      ".....................AhhhA...AFffFA...AhhhA.....................",
      "......................AhhhA.AAFffFAA.AhhhA......................",
      "......................AhhhhAsFffffFMAhhhhA......................",
      ".......A.AA............AhhsssmffffmMMMhhA............AA.A.......",
      "......AhAFFAAAAA.......AsssssmMmmMmMMMMMA.......AAAAAFFAhA......",
      ".......AAFFFFFFFAAAA..AssssssmmmmmmMMMMMMA..AAAAFFFFFFFAA.......",
      "........AFffFFFFFFFFAAsssssssmMmmMmMMMMMMMAAFFFFFFFFffFA........",
      ".......AhAFfffffFFFFFAsssssssmmmmmmMMMMMMMAFFFFFfffffFAhA.......",
      "........AAFffffffffFFmNNNNmmmmMmmMmmmmNNNNmFFffffffffFAA........",
      "........AAFfffffffFAAMmeeNNNNmmmmmmNNNNeemMAAFfffffffFAA........",
      ".......AhAFFFFFFFFFFFmeewkeemmMmmMmmeekweemFFFFFFFFFFFAhA.......",
      "........AAFffffFFAAAAMeeekeeMMMMMMMMeekeeeMAAAAFFffffFAA........",
      ".........AFfffFAAAAFFFMeeeeMMMMMMMMMMeeeeMFFFAAAAFfffFA.........",
      "........AhAFfFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFfFAhA........",
      ".........AAFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFAA.........",
      "..........AFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFA..........",
      ".........AhAAA..........AssssmmmmmmMMMMA..........AAAhA.........",
      "..........A.............AmmmmkmmmmkmmmmA.............A..........",
      "...................A.A..AmmmmmmmmmmmmmmA..A.A...................",
      "..................AhAFAA.AMMMMMMMMMMMMA.AAFAhA..................",
      "...................A.AFFAAsNNNNNNNNNNMAAFFA.A...................",
      "......................AFFssmMbbbbbbMmMMFFA......................",
      ".....................AhAFssmMbbbbbbMmMMFAhA.....................",
      "......................A.AssmMbbbbbbMmMMA.A......................",
      "...................A....AssmMBBBBBBMmMMA....A...................",
      "..................AhA...AsmmMbbbbbbMmmMA...AhA..................",
      "...................AFAA.AsmmMbbbbbbMmmMA.AAFA...................",
      "....................AFFAssmMMbbbbbbMMmMMAFFA....................",
      "...................AhAFFssmMMBBBBBBMMmMMFFAhA...................",
      "............AA......A.AFssmMbbbbbbbbMmMMFA.A......AA............",
      "..........AAFFAAAAA...AFssmMbbbbbbbbMmMMFA...AAAAAFFAA..........",
      ".........AhAFFFFFFFAAAAAsmmMbbbbbbbbMmmMAAAAAFFFFFFFAhA.........",
      "..........A.AFfFFFFFFFFAsmmMBBBBBBBBMmmMAFFFFFFFFfFA.A..........",
      "...........AAFffffFfFFfssmMMbbbbbbbbMMmMMfFFfFffffFAA...........",
      "..........AhAFffffffFfFssmMMbbbbbbbbMMmMMFfFffffffFAhA..........",
      "...........AAFfffffFAFfssmMMbbbbbbbbMMmMMfFAFfffffFAA...........",
      "............AFfffFFFFffssmMMBBBBBBBBMMmMMffFFFFfffFA............",
      "...........AhAFFFAAAssfsmmMMbbbbbbbbMMmmMfMMAAAFFFAhA...........",
      "............AAFAA.AmmmmsmmMMbbbbbbbbMMmmMmmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ],
    walkB: [
      "....................AA........AFFA........AA....................",
      "...................AhhAAA.....AFFA.....AAAhhA...................",
      "....................AAhhhA...AFffFA...AhhhAA....................",
      ".......A.A............AhhhA.AAFffFAA.AhhhA............A.A.......",
      "......AhAFAAA.........AhhhhAsFffffFMAhhhhA.........AAAFAhA......",
      ".......AAFFFFAAA.......AhhsssmffffmMMMhhA.......AAAFFFFAA.......",
      ".......AAFffFFFFAA.....AsssssmMmmMmMMMMMA.....AAFFFFffFAA.......",
      "......AhAFffffFFFFAAA.AssssssmmmmmmMMMMMMA.AAAFFFFffffFAhA......",
      ".......A.AFfffffFFFFFAsssssssmMmmMmMMMMMMMAFFFFFfffffFA.A.......",
      "........AAFffffffffFFFsssssssmmmmmmMMMMMMMFFFffffffffFAA........",
      ".......AhAFffffffffFAmNNNNmmmmMmmMmmmmNNNNmAFffffffffFAhA.......",
      "........AAFfffffffFAAMmeeNNNNmmmmmmNNNNeemMAAFfffffffFAA........",
      "........AAFFFFFFFFFFFmeewkeemmMmmMmmeekweemFFFFFFFFFFFAA........",
      ".......AhAFffffFFAAAAMeeekeeMMMMMMMMeekeeeMAAAAFFffffFAhA.......",
      "........AAFfffFAAAAFFFMeeeeMMMMMMMMMMeeeeMFFFAAAAFfffFAA........",
      ".........AAFfFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFfFAA.........",
      "........AhAFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFAhA........",
      ".........AAFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFAA.........",
      "...........AAA.........AAssssmmmmmmMMMMAA.........AAA...........",
      "......................AhAmmmmkmmmmkmmmmAhA......................",
      ".....................A.AAmmmmmmmmmmmmmmAA.A.....................",
      "....................AFAA.AMMMMMMMMMMMMA.AAFA....................",
      "...................AhAFFAssNNNNNNNNNNMMAFFAhA...................",
      "....................A.AFFssmMbbbbbbMmMMFFA.A....................",
      ".......................AFssmMBBBBBBMmMMFA.......................",
      "......................AhAssmMbbbbbbMmMMAhA......................",
      ".......................AAsmmMbbbbbbMmmMAA.......................",
      "..................A.A...AsmmMbbbbbbMmmMA...A.A..................",
      ".................AhAFAAAssmMMBBBBBBMMmMMAAAFAhA.................",
      "............AA....A.AFFAssmMMbbbbbbMMmMMAFFA.A....AA............",
      "..........AAFFAAA....AFFssmMMbbbbbbMMmMMFFA....AAAFFAA..........",
      ".........AhAFFFFFAAAAAFfssmMbbbbbbbbMmMMfFAAAAAFFFFFAhA.........",
      "..........A.AFfFFFFFFAAFsmmMBBBBBBBBMmmMFAAFFFFFFfFA.A..........",
      "...........AAFffffFFFFFssmMMbbbbbbbbMMmMMFFFFFffffFAA...........",
      "..........AhAFffffffFfFssmMMbbbbbbbbMMmMMFfFffffffFAhA..........",
      "...........AAFfffffFAFFssmMMbbbbbbbbMMmMMFFAFfffffFAA...........",
      "............AFfffFFFFFsssmMMBBBBBBBBMMmMMMFFFFFfffFA............",
      "...........AhAFFFAAAssssmmMMbbbbbbbbMMmmMMMMAAAFFFAhA...........",
      "............AAFAA.AmmmmsmmMMbbbbbbbbMMmmMmmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ],
    open: [
      "...................AhhAAA.....AFFA.....AAAhhA...................",
      "....................AAhhhA...AFffFA...AhhhAA....................",
      "......................AhhhA.AAFffFAA.AhhhA......................",
      ".......A.AA...........AhhhhAsFffffFMAhhhhA...........AA.A.......",
      "......AhAFFAAA.........AhhsssmffffmMMMhhA.........AAAFFAhA......",
      ".......AAFFFFFAAA......AsssssmmmmmmMMMMMA......AAAFFFFFAA.......",
      "........AFffFFFFFAAA..AssssssmMmmMmMMMMMMA..AAAFFFFFffFA........",
      ".......AhAFffffFFFFFAAsssssssmmmmmmMMMMMMMAAFFFFFffffFAhA.......",
      "........AAFfffffffFFFAsssssssmMmmMmMMMMMMMAFFFfffffffFAA........",
      "........AAFffffffffFAMNNNNmMmmmmmmmmMmNNNNMAFffffffffFAA........",
      ".......AhAFfffffffFAAmmeeNNNNmMmmMmNNNNeemmAAFfffffffFAhA.......",
      "........AAFFFFFFFFFFFMeewkeemmmmmmmmeekweeMFFFFFFFFFFFAA........",
      "........AAFffffFFAAAAMeeekeeMMMMMMMMeekeeeMAAAAFFffffFAA........",
      ".......AhAFfffFAAAAFFFMeeeeMMMMMMMMMMeeeeMFFFAAAAFfffFAhA.......",
      "........A.AFfFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFfFA.A........",
      ".........AAFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFAA.........",
      "........AhAFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFAhA........",
      ".........A.AAA..........AssssmmmmmmMMMMA..........AAA.A.........",
      "....................A...AmmmmkmmmmkmmmmA...A....................",
      "...................AhA..AmmmmmmmmmmmmmmA..AhA...................",
      "....................AFAA.AMwwwwwwwwwwMA.AAFA....................",
      ".....................AFFAssrwrwrrwrwrMMAFFA.....................",
      "....................AhAFFssrrrrrrrrrrMMFFAhA....................",
      ".....................A.AFssrrwrrrrwrrMMFA.A.....................",
      ".......................AAssrMMMMMMMMrMMAA.......................",
      "......................AhAsMMMMMMMMMMMMMAhA......................",
      "....................A..AAsNNNNNNNNNNNNMAA..A....................",
      "...................AFAAAssmMNNNNNNNNMmMMAAAFA...................",
      "..................AhAFFAssmMMBBBBBBMMmMMAFFAhA..................",
      "............AA.....A.AFFssmMMbbbbbbMMmMMFFA.A.....AA............",
      "..........AAFFAAAA....AFssmMbbbbbbbbMmMMFA....AAAAFFAA..........",
      ".........AhAFFFFFFAAAAAFsmmMbbbbbbbbMmmMFAAAAAFFFFFFAhA.........",
      "..........A.AFfFFFFFFFAAsmmMBBBBBBBBMmmMAAFFFFFFFfFA.A..........",
      "...........AAFffffFFFFFssmMMbbbbbbbbMMmMMFFFFFffffFAA...........",
      "..........AhAFffffffffFssmMMbbbbbbbbMMmMMFffffffffFAhA..........",
      "...........AAFffffffffFssmMMbbbbbbbbMMmMMFffffffffFAA...........",
      "............AFfffFFFFffssmMMBBBBBBBBMMmMMffFFFFfffFA............",
      "...........AhAFFFAAAsffsmmMMbbbbbbbbMMmmMffMAAAFFFAhA...........",
      "............AAFAA.AmmmfsmmMMbbbbbbbbMMmmMfmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ],
    roar: [
      "......AFAA...........AhhhA...AFffFA...AhhhA...........AAFA......",
      "......AFFFAA..........AhhhA.AAFffFAA.AhhhA..........AAFFFA......",
      ".......AFFFFAAA.......AhhhhAsFffffFMAhhhhA.......AAAFFFFA.......",
      "......AAFffFFFFAA......AhhsssmffffmMMMhhA......AAFFFFffFAA......",
      ".....AhAFffffFFFFAA....AsssssmMmmMmMMMMMA....AAFFFFffffFAhA.....",
      "......AAFffffffFFFFAA.AssssssmmmmmmMMMMMMA.AAFFFFffffffFAA......",
      ".......AAFfffffffFFFFAsssssssmMmmMmMMMMMMMAFFFFfffffffFAA.......",
      "......AhAFfffffffffFFFsssssssmmmmmmMMMMMMMFFFfffffffffFAhA......",
      ".......AAFfffffffffFAmNNNNmmmmMmmMmmmmNNNNmAFfffffffffFAA.......",
      "........AFffffffffFAAMmeeNNNNmmmmmmNNNNeemMAAFffffffffFA........",
      ".......AhAFFFFFFFFFFFmeewkeemmMmmMmmeekweemFFFFFFFFFFFAhA.......",
      "........AAFffffFFAAAAMeeekeeMMMMMMMMeekeeeMAAAAFFffffFAA........",
      "........AAFfffFAAAAFFFMeeeeMMMMMMMMMMeeeeMFFFAAAAFfffFAA........",
      ".......AhAFffFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFffFAhA.......",
      "........A.AFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFA.A........",
      "..........AFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFA..........",
      ".........AhAAA..........AssssmmmmmmMMMMA..........AAAhA.........",
      "..........A.............AmmmmkmmmmkmmmmA.............A..........",
      "...................A.A..AmmmmmmmmmmmmmmA..A.A...................",
      "..................AhAFAA.AMwwwwwwwwwwMA.AAFAhA..................",
      "...................A.AFFAAsrwrwrrwrwrMAAFFA.A...................",
      "......................AFFssrrrrrrrrrrMMFFA......................",
      ".....................AhAFssrrwrrrrwrrMMFAhA.....................",
      "......................A.AssrMMMMMMMMrMMA.A......................",
      "...........A............AsMMMMMMMMMMMMMA............A...........",
      "..........AhA.......A...AsNNNNNNNNNNNNMA...A.......AhA..........",
      "...........AFAA....AFAA.AsmmNNNNNNNNmmMA.AAFA....AAFA...........",
      "..........AAFFFA....AFFAssmMMbbbbbbMMmMMAFFA....AFFFAA..........",
      ".........AhAFFFFAA...AFFssmMMBBBBBBMMmMMFFA...AAFFFFAhA.........",
      "..........A.AFFFFFAA..AFssmMbbbbbbbbMmMMFA..AAFFFFFA.A..........",
      "...........AAFffFFFFAAAFssmMbbbbbbbbMmMMFAAAFFFFffFAA...........",
      "..........AhAFffffFFFFAAsmmMbbbbbbbbMmmMAAFFFFffffFAhA..........",
      "...........AAFfffffFFfFFsmmMBBBBBBBBMmmMFFfFFfffffFAA...........",
      "...........AAFfffffffFFssmMMbbbbbbbbMMmMMFFfffffffFAA...........",
      "..........AhAFffffffFFAssmMMbbbbbbbbMMmMMAFFffffffFAhA..........",
      "...........AAFfffffFAFFssmMMbbbbbbbbMMmMMFFAFfffffFAA...........",
      "............AAFffFFFFffssmMMBBBBBBBBMMmMMffFFFFffFAA............",
      "...........AhAFFFAAAssfsmmMMbbbbbbbbMMmmMfMMAAAFFFAhA...........",
      "............AAFAA.AmmmmsmmMMbbbbbbbbMMmmMmmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ],
    tired: [
      "................................................................",
      "...............................AA...............................",
      "....................AA........AFFA........AA....................",
      ".......A.A.........AhhAAA.....AFFA.....AAAhhA.........A.A.......",
      "......AhAFAA........AAhhhA...AFffFA...AhhhAA........AAFAhA......",
      ".......AAFFFAA........AhhhA.AAFffFAA.AhhhA........AAFFFAA.......",
      ".......AAFfFFFAA......AhhhhAsFffffFMAhhhhA......AAFFFfFAA.......",
      "......AhAFfffFFFA......AhhsssmffffmMMMhhA......AFFFfffFAhA......",
      ".......A.AFffffFFAA....AsssssmMmmMmMMMMMA....AAFFffffFA.A.......",
      "........AAFfffffFFFAA.AssssssmmmmmmMMMMMMA.AAFFFfffffFAA........",
      ".......AhAFfffffffFFFAsssssssmMmmMmMMMMMMMAFFFfffffffFAhA.......",
      "........AAFfffffffffFFsssssssmmmmmmMMMMMMMFFfffffffffFAA........",
      "........AAFffffffffFAmNNNNmmmmMmmMmmmmNNNNmAFffffffffFAA........",
      ".......AhAFfffffffFAAMmmmNNNNmmmmmmNNNNmmmMAAFfffffffFAhA.......",
      "........AAFFFFFFFFFFFmmmMmmmmmMmmMmmmmmMmmmFFFFFFFFFFFAA........",
      ".........AFffffFFAAAAMMkkkkkMMMMMMMMkkkkkMMAAAAFFffffFA.........",
      "........AhAFffFAAAAFFFMMMMMMMMMMMMMMMMMMMMFFFAAAAFffFAhA........",
      ".........AAFfFAAFFFAAAMMMMMssmmmmmmMMMMMMMAAAFFFAAFfFAA.........",
      ".........AAFFAFFFAA...ANNNsssmmmmmmMMMNNNA...AAFFFAFFAA.........",
      "........AhAFFFAAA......ANssssmmmmmmMMMMNA......AAAFFFAhA........",
      ".........A.AAA..........AssssmmmmmmMMMMA..........AAA.A.........",
      "....................A...AmmmmkmmmmkmmmmA...A....................",
      "...................AhA..AmmmmmmmmmmmmmmA..AhA...................",
      "....................AFAA.AMMMMMMMMMMMMA.AAFA....................",
      ".....................AFFAssNNNNNNNNNNMMAFFA.....................",
      "....................AhAFFssmMbbbbbbMmMMFFAhA....................",
      ".....................A.AFssmMbbbbbbMmMMFA.A.....................",
      ".......................AFssmMbbbbbbMmMMFA.......................",
      "......................AhAsmmMBBBBBBMmmMAhA......................",
      "............AA.........AssmMMbbbbbbMMmMMA.........AA............",
      "..........AAFFAAA....A.AssmMMbbbbbbMMmMMA.A....AAAFFAA..........",
      ".........AhAFFFFFAAAAFAAssmMMbbbbbbMMmMMAAFAAAAFFFFFAhA.........",
      "..........A.AFfFFFFFAFFAssmMBBBBBBBBMmMMAFFAFFFFFfFA.A..........",
      "...........AAFffffFFFFFAsmmMbbbbbbbbMmmMAFFFFFffffFAA...........",
      "..........AhAFffffffffFssmMMbbbbbbbbMMmMMFffffffffFAhA..........",
      "...........AAFfffffffFFssmMMbbbbbbbbMMmMMFFfffffffFAA...........",
      "............AFfffFFFFFsssmMMBBBBBBBBMMmMMMFFFFFfffFA............",
      "...........AhAFFFAAAsssssmMMbbbbbbbbMMmMMMMMAAAFFFAhA...........",
      "............AAFAA.AmmmmsmmMMbbbbbbbbMMmmMmmmmA.AAFAA............",
      "..............AAAAsMMMMMMMMMMMMMMMMMMMMMMMMMMMAAAA..............",
      ".............AAsssssbBbbBbbBbbBbbBbbBbbBbbBbMMMMMAA.............",
      "............AsssssssssbbBbbBbbBbbBbbBbbBbbMMMMMMMMMA............",
      "...........AMmmmmmMmmmmmMmNNNNNNNNNNNNmMmmmmmMmmmmmMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      "...........AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA...........",
      ".........AAAsbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbMAAA.........",
      ".......AAssssssBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBMMMMMMAA.......",
      ".....AAsssssssssssNNNNNNNNNNNNNNNNNNNNNNNNNNNNMMMMMMMMMMMAA.....",
      "....AmMmmmmmMmmmmmMmmmmmNNNNNNNNNNNNNNNNmmmmmMmmmmmMmmmmmMmA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      "....AMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMA....",
      ".....AANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAA.....",
      ".......AABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAA.......",
      ".........AAABbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBbbBAAA.........",
      "............AAAAANNNNNNNNNNNNNNNNNNNNNNNNNNNNNNAAAAA............",
      ".................AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA................."
    ]
  };
  // ラフレシア（烈風の峰6階・中ボス。2026-11-08、56×44）。stand＝口を閉じた形、open＝口を開けて毒を出す形。big〜＝HPが半分を切って花びらが大きく開いた形
  var RAFF = {
    stand: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................AAAAAAAA........................",
      ".....................AAA33333333AAA.....................",
      "....................A33333333333322A....................",
      "...................A3334444433333322A...................",
      "..................A334444444443333322A..................",
      ".................A33344444444443333222A.................",
      "..........AAAAAAAA33344444444443333222AAAAAAAA..........",
      "........AA333333333334ww4444444333322333333332AA........",
      ".......A33333333333333WW4ssssss33322333333333322A.......",
      "......A333444444433333sssssccsssss244444433333222A......",
      ".....A333444444444ww3sssccDccDccsss4444ww443333222A.....",
      ".....A333444444444wwsscDccccccccDcss4wwWW443333222A.....",
      "....A3333444444444WWssccccccccccccss4WW444www332222A....",
      "....A333334444444443scDccccccccccDcs444444WWW322222A....",
      ".....A33333444444433CCccccccccccccCC44444433332222A.....",
      ".....A333333ww3333wwCCcDccccccccDcCC33333333322222A.....",
      "......A23333WW3333WW2CCCccDccDccCCC33333333222222A......",
      ".......A22222222224333CCCCCccCCCCC33332222222222A.......",
      "........AA222344444444333CCCCCC444444333332222AA........",
      "..........A3334444444443333244444444443333222A..........",
      ".........A33344www4444443332444444444443ww2222A.........",
      ".........A33334WWW4444443332344444444443WW2222A.........",
      ".........A333334444444433ww233444ww44433332222A.........",
      ".........A333333444ww4333WW23334wwWww333322222A.........",
      "..........A33333333WW33332223333WW3WW33322222A..........",
      ".........AAA23333333333222223333333332222222A...........",
      "....A.AAAGGAG222222222222222222222222222222AGAAAA.......",
      "...AGAGGGGAGAgA22222222222AAAA22222222222gGGGGGGGA......",
      "....AGGGGgGgggggAGGGGgggAA....AAAAAgGGGGAAgggGgGGGA.....",
      ".....AgAgAggAAAAAGGGgggA...........AAgGGGAAAAAgAgGgA....",
      "......AgA.AA.....AgggAA..............AAggA....A.AAAgA...",
      ".......A..........AgA..................AAgA........A....",
      "...................A.....................A..............",
      "........................................................"
    ],
    open: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................AAAAAAAA........................",
      ".....................AAA33333333AAA.....................",
      "....................A33333333333322A....................",
      "...................A3334444433333322A...................",
      "..................A334444444443333322A..................",
      ".................A33344444444443333222A.................",
      "..........AAAAAAAA33344444444443333222AAAAAAAA..........",
      "........AA333333333334ww4444444333322333333332AA........",
      ".......A33333333333333WW4ssssss33322333333333322A.......",
      "......A333444444433333sssssccsssss244444433333222A......",
      ".....A333444444444ww3sssccDccDccsss4444ww443333222A.....",
      ".....A333444444444wwsscDcppppppcDcss4wwWW443333222A.....",
      "....A3333444444444WWssccpppPPpppccss4WW444www332222A....",
      "....A333334444444443scDcppPPPPppcDcs444444WWW322222A....",
      ".....A33333444444433CCccpppPPpppccCC44444433332222A.....",
      ".....A333333ww3333wwCCcDcppppppcDcCC33333333322222A.....",
      "......A23333WW3333WW2CCCccDccDccCCC33333333222222A......",
      ".......A22222222224333CCCCCccCCCCC33332222222222A.......",
      "........AA222344444444333CCCCCC444444333332222AA........",
      "..........A3334444444443333244444444443333222A..........",
      ".........A33344www4444443332444444444443ww2222A.........",
      ".........A33334WWW4444443332344444444443WW2222A.........",
      ".........A333334444444433ww233444ww44433332222A.........",
      ".........A333333444ww4333WW23334wwWww333322222A.........",
      "..........A33333333WW33332223333WW3WW33322222A..........",
      ".........AAA23333333333222223333333332222222A...........",
      "....A.AAAGGAG222222222222222222222222222222AGAAAA.......",
      "...AGAGGGGAGAgA22222222222AAAA22222222222gGGGGGGGA......",
      "....AGGGGgGgggggAGGGGgggAA....AAAAAgGGGGAAgggGgGGGA.....",
      ".....AgAgAggAAAAAGGGgggA...........AAgGGGAAAAAgAgGgA....",
      "......AgA.AA.....AgggAA..............AAggA....A.AAAgA...",
      ".......A..........AgA..................AAgA........A....",
      "...................A.....................A..............",
      "........................................................"
    ],
    bigstand: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "...........................AA...........................",
      "......................AAAAA33AAAAA......................",
      "....................AA333333333332AA....................",
      "..................AA3333333333333322AA..................",
      ".................A33334444443333333222A.................",
      "................A3334444444444333333222A................",
      "...............A333344444444444333332222A...............",
      ".........AAAAAAA333344444444444433332222AAAAAAA.........",
      "......AAA33333333333444444444444333322223333333AAA......",
      "....AA333333333333333ww444444ww4333322233333333322AA....",
      "...A33333444333333333WW44ssssss333322344433333333222A...",
      "..A3333444444443333333ssssssssssss2244444444333333222A..",
      ".A33334444444444ww33sssccDccccDccsss44444ww44333332222A.",
      ".A33344444444444ww3sssDccccccccccDsss4444WW44433332222A.",
      "A333344444444444WW3ssccccccccccccccss4ww44444www3322222A",
      "A33333444444444444ssccccccccccccccccssWW44444WWW3322222A",
      "A33333344444444443ssDccccccccccccccDss44444444333322222A",
      ".A3333333444444433CCccccccccccccccccCC4444443333322222A.",
      ".A33333333333333ww3CCccccccccccccccCC33333333333222222A.",
      "..A233333ww33333WW2CCCDccccccccccDCCC3333333332222222A..",
      "...A22222WW332222233CCCccDccccDccCCC3333332222222222A...",
      "....AA2222222444444433CCCCCCCCCCCC4444333332222222AA....",
      "......AA33344444444444333CCCCCC44444444333333222AA......",
      "......A33334444444444443333244444444444433ww32222A......",
      "......A333344ww444444443333244444444444443WW32222A......",
      "......A333344WW4444444433332344444444444433332222A......",
      "......A333334444444444433ww2334444444444333322222A......",
      "......A3333334444ww444333WW2333444ww4ww3333322222A......",
      "......A3333333333WW3333332223333wwWW3WW3333222222A......",
      "....A.AA233333333333333222223333WW33333332222222A.......",
      "...AGAGGG22233333333322222222333333333322222222GGA......",
      "....AGGGGg222222222222222222222222222222222222gGGGA.....",
      ".....AgAgAgg22222222222222AAAA22222222222222AAgAgGgA....",
      "......AgA.AAAAAA222222AAAA....AAAA222222gAAA..A.AAAgA...",
      ".......A........AAAgAA............AAAAAAAgA........A....",
      "...................A.....................A..............",
      "........................................................"
    ],
    bigopen: [
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "........................................................",
      "...........................AA...........................",
      "......................AAAAA33AAAAA......................",
      "....................AA333333333332AA....................",
      "..................AA3333333333333322AA..................",
      ".................A33334444443333333222A.................",
      "................A3334444444444333333222A................",
      "...............A333344444444444333332222A...............",
      ".........AAAAAAA333344444444444433332222AAAAAAA.........",
      "......AAA33333333333444444444444333322223333333AAA......",
      "....AA333333333333333ww444444ww4333322233333333322AA....",
      "...A33333444333333333WW44ssssss333322344433333333222A...",
      "..A3333444444443333333ssssssssssss2244444444333333222A..",
      ".A33334444444444ww33sssccDccccDccsss44444ww44333332222A.",
      ".A33344444444444ww3sssDcppppppppcDsss4444WW44433332222A.",
      "A333344444444444WW3ssccppppPPppppccss4ww44444www3322222A",
      "A33333444444444444ssccpppPPPPPPpppccssWW44444WWW3322222A",
      "A33333344444444443ssDcppPPPPPPPPppcDss44444444333322222A",
      ".A3333333444444433CCccpppPPPPPPpppccCC4444443333322222A.",
      ".A33333333333333ww3CCccppppPPppppccCC33333333333222222A.",
      "..A233333ww33333WW2CCCDcppppppppcDCCC3333333332222222A..",
      "...A22222WW332222233CCCccDccccDccCCC3333332222222222A...",
      "....AA2222222444444433CCCCCCCCCCCC4444333332222222AA....",
      "......AA33344444444444333CCCCCC44444444333333222AA......",
      "......A33334444444444443333244444444444433ww32222A......",
      "......A333344ww444444443333244444444444443WW32222A......",
      "......A333344WW4444444433332344444444444433332222A......",
      "......A333334444444444433ww2334444444444333322222A......",
      "......A3333334444ww444333WW2333444ww4ww3333322222A......",
      "......A3333333333WW3333332223333wwWW3WW3333222222A......",
      "....A.AA233333333333333222223333WW33333332222222A.......",
      "...AGAGGG22233333333322222222333333333322222222GGA......",
      "....AGGGGg222222222222222222222222222222222222gGGGA.....",
      ".....AgAgAgg22222222222222AAAA22222222222222AAgAgGgA....",
      "......AgA.AAAAAA222222AAAA....AAAA222222gAAA..A.AAAgA...",
      ".......A........AAAgAA............AAAAAAAgA........A....",
      "...................A.....................A..............",
      "........................................................"
    ]
  };
  // ヨロイガニ（水晶の鍾乳洞5階・中ボス。段階3、2026-11-15 Claude が描いた、56×38）。正面向き。図形をならべてから、ふちどりをつけて1点ずつの地図にする。
  //   stand・walkA・walkB＝ふだん（足を動かす）、pinch＝はさみを振り上げて開いた形、shell＝はさみと足と目を引っこめて、からにこもった形。
  //   色：r・R・o＝赤いから、p・P＝はさみ、w＝はさみの先、l・L＝足、e＝目、c・C＝背中の水晶
  var CRABB = (function () {
    var W = 56, H = 38;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny));
      }
    }
    function line(g, x0, y0, x1, y1, th, ch) {
      var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2;
      for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (var a = 0; a < th; a++) for (var b = 0; b < th; b++) put(g, x - (th - 1) / 2 + a, y - (th - 1) / 2 + b, ch); }
    }
    function shell(nx, ny) { return ny > 0.5 ? "R" : (nx < -0.1 && ny < -0.2 && nx * nx + ny * ny > 0.35) ? "o" : "r"; }
    function claw(nx, ny) { return ny > 0.35 ? "P" : (nx < -0.2 && ny < -0.1) ? "w" : "p"; }
    // 左半分を描いて、右へうつす（mirror）
    function half(g, f) {
      var by = f.shell ? 28 : 25;
      if (!f.shell) {   // 足（3本）
        for (var i = 0; i < 3; i++) {
          var up = (f.step === 1 && i % 2 === 0) || (f.step === 2 && i % 2 === 1) ? -2 : 0;
          line(g, 18, by + 2 + i * 3, 9 - i, by + 7 + i * 2 + up, 2, i % 2 ? "L" : "l");
          line(g, 9 - i, by + 7 + i * 2 + up, 7 - i, by + 11 + i + up, 1, "L");
        }
      } else {
        for (var j = 0; j < 3; j++) line(g, 16, by + 4 + j * 2, 12, by + 6 + j * 2, 1, "L");   // 引っこめた足の先
      }
      // 背中の水晶（からの上から生える）
      {
        [[21, 7, 2], [24, 11, 3], [27, 15, 2]].forEach(function (s) {
          var bx = s[0], h = s[1], w = s[2], top = by - 9 - h + (f.shell ? 2 : 0);
          for (var yy = 0; yy <= h; yy++) { var ww = Math.max(0, Math.round(w * yy / h)); for (var xx = -ww; xx <= ww; xx++) put(g, bx + xx, top + yy, xx === 0 ? "C" : xx < 0 ? "C" : "c"); }
        });
      }
      ell(g, 28, by, 18, 11, shell);   // から
      // よろいのつなぎ目（からを横切る2本の弧）
      for (var sx = 12; sx <= 28; sx++) {
        var t2 = (sx - 28) / 17;
        put(g, sx, by - 3 + Math.round(5 * t2 * t2), "R");
        put(g, sx, by + 4 + Math.round(3 * t2 * t2), "R");
      }
      if (f.shell) {   // はさみを前にたたむ
        ell(g, 21, by + 9, 6, 3.5, claw);
        return;
      }
      // 目（柄の先に、黄色い目）
      line(g, 17, by - 8, 17, by - 13, 1, "l");
      ell(g, 17, by - 14, 1.6, 1.6, function () { return "e"; });
      put(g, 17, by - 14, "k");
      // うでとはさみ
      var cx = f.pinch ? 6 : 7, cy = f.pinch ? 8 : 16, open = f.pinch ? 3 : 1;
      line(g, 13, by + 2, cx + 2, cy + 6, 3, "P");
      ell(g, cx, cy, 6, 5, claw);
      for (var o = 0; o < open; o++) line(g, cx - 1, cy - 1 - o, cx + 5, cy - 5 - o, 1, ".");   // はさみのすきま
    }
    function make(f) {
      var g = blank();
      half(g, f);
      for (var y = 0; y < H; y++) for (var x = 0; x < W / 2; x++) if (g[y][x] !== ".") g[y][W - 1 - x] = g[y][x];
      // 右がわは光の当たり方を反転しない（左上から光）。から以外の o は右では r
      for (var y2 = 0; y2 < H; y2++) for (var x2 = W / 2; x2 < W; x2++) { if (g[y2][x2] === "o") g[y2][x2] = "r"; if (g[y2][x2] === "w") g[y2][x2] = "p"; }
      // ふちどり
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++) {
        if (g[y3][x3] !== ".") { out[y3][x3] = g[y3][x3]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x3] !== ".") || (y3 < H - 1 && g[y3 + 1][x3] !== ".") || (x3 > 0 && g[y3][x3 - 1] !== ".") || (x3 < W - 1 && g[y3][x3 + 1] !== ".");
        if (n) out[y3][x3] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    return { stand: make({}), walkA: make({ step: 1 }), walkB: make({ step: 2 }), pinch: make({ pinch: true }), shell: make({ shell: true }) };
  })();
  // 大ダコ（しずみの湖底神殿6階・中ボス。段階3、2026-11-18 Claude が描いた、60×46）。正面向き。図形をならべてから、ふちどりをつけて1点ずつの地図にする。
  //   stand・walkA・walkB＝ふだん（足の先をくねらせる）、raise＝外がわの足を2本ふり上げた形（たたきつけ・足を床にもぐらせる）、ink＝頭をふくらませた形（墨はき）。
  //   色：m・M・N・s＝頭（明るい→暗い・光）、t・T＝足、w＝吸盤、e・k＝目
  var OCTOB = (function () {
    var W = 60, H = 46;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny, x, y));
      }
    }
    // 足：点をつないで、根もとが太く先が細い線。下がわに吸盤
    function tent(g, pts, th0) {
      var total = pts.length - 1;
      for (var i = 0; i < total; i++) {
        var a = pts[i], b = pts[i + 1], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) * 2;
        for (var j = 0; j <= n; j++) {
          var u = (i + j / n) / total, x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n;
          var th = Math.max(1, Math.round(th0 * (1 - u * 0.75)));
          for (var dy = 0; dy < th; dy++) for (var dx = 0; dx < th; dx++) put(g, x - (th - 1) / 2 + dx, y - (th - 1) / 2 + dy, dx === 0 && th > 1 ? "t" : dy === th - 1 && th > 2 ? "T" : "t");
          if (th >= 3 && j % 4 === 0) put(g, x, y + (th - 1) / 2, "w");
        }
      }
    }
    function mantle(nx, ny, x, y) {
      if (nx < -0.25 && ny < -0.35 && nx * nx + ny * ny > 0.3) return "s";
      if (ny > 0.6) return "N";
      if (nx > 0.45 || ny > 0.35) return "M";
      if ((x * 7 + y * 13) % 23 === 0) return "M";   // 小さなまだら
      return "m";
    }
    function half(g, f) {
      var sh = f.step === 1 ? 1 : f.step === 2 ? -1 : 0;
      // 足（片がわ4本）。外から内へ
      if (f.raise) tent(g, [[22, 26], [13, 21], [7, 13], [6, 6], [10, 3]], 5);
      else tent(g, [[22, 26], [14, 30], [8, 36 + sh], [5, 41 + sh], [8, 44]], 5);
      tent(g, [[25, 28], [19, 34], [15 + sh, 40], [17 + sh, 44]], 5);
      tent(g, [[27, 29], [24, 36], [22 - sh, 41], [25 - sh, 44]], 4);
      tent(g, [[29, 29], [28, 36], [28 + sh, 43]], 4);
      // 頭（墨はきのときは、ふくらむ）
      var rx = f.ink ? 16 : 14, ry = f.ink ? 15 : 13, cy = f.ink ? 13 : 15;
      ell(g, 30, cy, rx, ry, mantle);
      // 目（大きな黄色い目に、横長のひとみ）
      var ey = cy + (f.ink ? 9 : 8);
      ell(g, 22, ey, 4, 3.2, function () { return "e"; });
      for (var px = 20; px <= 24; px++) put(g, px, ey, "k");
      put(g, 21, ey - 2, "w");
      // まぶた（目の上の暗い線）
      for (var lx = 18; lx <= 25; lx++) put(g, lx, ey - 4, "N");
    }
    function make(f) {
      var g = blank();
      half(g, f);
      for (var y = 0; y < H; y++) for (var x = 0; x < W / 2; x++) if (g[y][x] !== ".") g[y][W - 1 - x] = g[y][x];
      for (var y2 = 0; y2 < H; y2++) for (var x2 = W / 2; x2 < W; x2++) { if (g[y2][x2] === "s") g[y2][x2] = "m"; }   // 光は左上から
      if (f.ink) {   // 墨をはく口（頭の下のまんなか）
        for (var yy = 27; yy <= 30; yy++) for (var xx = 28; xx <= 31; xx++) g[yy][xx] = yy === 27 ? "N" : "k";
      }
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++) {
        if (g[y3][x3] !== ".") { out[y3][x3] = g[y3][x3]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x3] !== ".") || (y3 < H - 1 && g[y3 + 1][x3] !== ".") || (x3 > 0 && g[y3][x3 - 1] !== ".") || (x3 < W - 1 && g[y3][x3 + 1] !== ".");
        if (n) out[y3][x3] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    return { stand: make({}), walkA: make({ step: 1 }), walkB: make({ step: 2 }), raise: make({ raise: true }), ink: make({ ink: true }) };
  })();
  // 炎の巨人（紅蓮の火山6階・中ボス。段階3、2026-11-20 Claude が描いた、56×60）。正面向き。溶岩の岩の体に、赤く光るひびと、燃える髪。
  //   stand・walkA・walkB＝ふだん（walk は片足ずつ上げる）、raise＝両うでを上げる（地ならし・溶岩の岩投げ）、tired＝火が消えて頭を下げる（ひびも暗い）
  //   色：m・M・N・s＝岩の体（s は光）、g・G＝光るひび、f・F・R＝髪の炎（f が芯）、e＝目、k＝口、b＝こしみの、B＝金の留め具
  var GIANT = (function () {
    var W = 56, H = 60;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny, x, y));
      }
    }
    function rect(g, x0, y0, x1, y1, ch) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) put(g, x, y, ch); }
    function rock(nx, ny, x, y) {
      if (nx < -0.3 && ny < -0.3 && nx * nx + ny * ny > 0.35) return "s";
      if (ny > 0.65) return "N";
      if (nx > 0.5 || ny > 0.4) return "M";
      if ((x * 5 + y * 3) % 19 === 0) return "G";   // 小さな光る点
      return "m";
    }
    function line(g, pts, ch) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2;
        for (var j = 0; j <= n; j++) put(g, a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, ch);
      }
    }
    // 炎の舌：下が太く、上へ細くなる（外が赤、中がだいだい、芯が黄色）
    function flame(g, x, yb, h, w) {
      for (var i = 0; i < h; i++) {
        var u = i / h, hw = Math.max(0, w * (1 - u * u)), y = yb - i, sway = Math.round(Math.sin(u * 3 + x) * u * 1.2);
        for (var dx = -Math.ceil(hw); dx <= Math.ceil(hw); dx++) {
          if (Math.abs(dx) > hw + 0.3) continue;
          var edge = Math.abs(dx) >= hw - 0.6;
          put(g, x + dx + sway, y, edge ? "R" : (Math.abs(dx) < hw * 0.45 && u < 0.6 ? "f" : "F"));
        }
      }
    }
    function make(f) {
      var g = blank(), hy = f.tired ? 17 : 15;
      // ---- 左半分（あとで右へうつす） ----
      // 髪の炎（頭のうしろ）
      if (f.tired) { flame(g, 24, hy - 4, 3, 2); flame(g, 28, hy - 5, 4, 2.5); }
      else {
        var fl = f.flick ? 1 : 0;
        flame(g, 17, hy + 1, 4 + fl, 2); flame(g, 20, hy - 1, 7 - fl, 2.5); flame(g, 24, hy - 4, 9 + fl, 3); flame(g, 28, hy - 6, 12 + fl, 3.5);
      }
      // かた・うで
      ell(g, 14, 24, 6.5, 5, rock);
      if (f.raise) {
        ell(g, 11, 16, 4, 7, rock);
        ell(g, 13, 8, 4, 5, rock);
        ell(g, 16, 4, 5, 4, function (nx, ny) { return ny > 0.3 ? "M" : nx < -0.3 ? "s" : "m"; });
      } else {
        var sw = f.step === 1 ? -1 : f.step === 2 ? 1 : 0;
        ell(g, 10, 31, 4, 7, rock);
        ell(g, 9, 40 + sw, 4, 5, rock);
        ell(g, 9, 46 + sw, 5, 4, function (nx, ny) { return ny < -0.4 ? "M" : nx < -0.3 ? "s" : "m"; });
      }
      // 胴（大きな胸）とひび
      ell(g, 28, 31, 14, 11, rock);
      if (!f.raise) ell(g, 14, 24, 6.5, 5, rock);
      line(g, [[19, 25], [22, 30], [20, 35], [23, 39]], "g");
      line(g, [[22, 30], [26, 32]], "G");
      line(g, [[13, 21], [15, 25]], "g");
      // 頭
      ell(g, 28, hy, 7, 7, rock);
      for (var bx = 22; bx <= 27; bx++) put(g, bx, hy - 2, "N");   // まゆ（暗い岩）
      ell(g, 25, hy, 1.6, 1, function () { return "e"; });          // 目
      put(g, 26, hy + 4, "k"); put(g, 27, hy + 4, "g"); put(g, 26, hy + 5, "N"); put(g, 27, hy + 5, "k");   // 口（中が光る）
      // こし
      rect(g, 15, 40, 27, 42, "b");
      // ---- 右へうつす（光は左上から）----
      for (var y = 0; y < H; y++) for (var x = 0; x < W / 2; x++) if (g[y][x] !== ".") g[y][W - 1 - x] = g[y][x] === "s" ? "m" : g[y][x];
      // 足（左右で別々に上げる）
      [[20, f.step === 1 ? -2 : 0], [35, f.step === 2 ? -2 : 0]].forEach(function (lg) {
        rect(g, lg[0] - 4, 43 + lg[1], lg[0] + 4, 54 + lg[1], "m");
        for (var yy = 43; yy <= 54; yy++) { put(g, lg[0] + 4, yy + lg[1], "M"); put(g, lg[0] - 4, yy + lg[1], lg[0] < 28 ? "s" : "M"); }
        line(g, [[lg[0] - 1, 46 + lg[1]], [lg[0] + 1, 50 + lg[1]]], "g");
        ell(g, lg[0], 56 + lg[1], 6, 2.6, function (nx, ny) { return ny > 0.2 ? "N" : "M"; });
      });
      rect(g, 22, 42, 33, 47, "b"); rect(g, 24, 48, 31, 49, "b");   // こしみの
      rect(g, 26, 40, 29, 42, "B");                                  // 金の留め具
      if (f.tired) for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) { if (g[y2][x2] === "g" || g[y2][x2] === "G") g[y2][x2] = "N"; if (g[y2][x2] === "e") g[y2][x2] = "M"; }
      // ふち
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++) {
        if (g[y3][x3] !== ".") { out[y3][x3] = g[y3][x3]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x3] !== ".") || (y3 < H - 1 && g[y3 + 1][x3] !== ".") || (x3 > 0 && g[y3][x3 - 1] !== ".") || (x3 < W - 1 && g[y3][x3 + 1] !== ".");
        if (n) out[y3][x3] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    return { stand: make({}), stand2: make({ flick: true }), walkA: make({ step: 1 }), walkB: make({ step: 2, flick: true }), raise: make({ raise: true }), raise2: make({ raise: true, flick: true }), tired: make({ tired: true }) };
  })();
  // 紅蓮の竜（紅蓮の火山12階・主。段階4、2026-11-20 Claude が描いた、78×62）。横向き（左向き。右を向くときは裏返す）。
  //   4本足で立つ大きな赤い竜。2本の角・長い首・背中の大きなつばさ・とげのある長いしっぽ。
  //   stand・walkA・walkB＝ふだん（walk は足を前後に）、open＝口を開ける（かみつき・炎の息）、roar＝首を上げてつばさを広げる（噴火・舞い上がる）、
  //   flyA・flyB＝空を飛ぶ（足をたたみ、つばさを上げ下げ）、tired＝目を回して頭を下げる
  //   色：m・M・N・s＝うろこ（s は光、N は向こうがわ）、b・B＝おなかの板、f・F＝つばさのまく、h＝角・とげ・つめ、e＝目、w＝きば、r＝口の中
  var GDRAG = (function () {
    var W = 78, H = 62;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny, x, y));
      }
    }
    // 太さが変わる線（th0 から th1 へ）。shade(u, side) で色を決める（side：-1 上がわ、1 下がわ）
    function limb(g, pts, th0, th1, shade) {
      var total = pts.length - 1;
      for (var i = 0; i < total; i++) {
        var a = pts[i], b = pts[i + 1], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) * 2 + 1;
        for (var j = 0; j <= n; j++) {
          var u = (i + j / n) / total, x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n, th = th0 + (th1 - th0) * u;
          for (var dy = -th / 2; dy <= th / 2; dy += 0.5) for (var dx = -th / 2; dx <= th / 2; dx += 0.5) {
            if (dx * dx + dy * dy > th * th / 4) continue;
            put(g, x + dx, y + dy, shade(u, dy < -th / 4 ? -1 : dy > th / 4 ? 1 : 0));
          }
        }
      }
    }
    function scale(far) { return function (u, side) { return far ? (side < 0 ? "M" : "N") : side > 0 ? "M" : "m"; }; }
    function neckScale(u, side) { return side < 0 ? "s" : side > 0 ? "M" : "m"; }
    function tri(g, a, b, c, ch) {   // 三角形をぬる（つばさのまく）
      var x0 = Math.floor(Math.min(a[0], b[0], c[0])), x1 = Math.ceil(Math.max(a[0], b[0], c[0])), y0 = Math.floor(Math.min(a[1], b[1], c[1])), y1 = Math.ceil(Math.max(a[1], b[1], c[1]));
      function sd(p, q, r) { return (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]); }
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var P = [x + 0.5, y + 0.5], d1 = sd(P, a, b), d2 = sd(P, b, c), d3 = sd(P, c, a);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(g, x, y, typeof ch === "function" ? ch(x, y) : ch);
      }
    }
    function leg(g, hx, hy, fx, far, tuck) {   // 足：もも → ひざ → 足先（つめ）
      var sh = scale(far);
      if (tuck) { limb(g, [[hx, hy], [hx + 5, hy + 6], [hx + 9, hy + 7]], 6, 3, sh); return; }
      limb(g, [[hx, hy], [hx + (fx - hx) * 0.5 + 2, hy + 9], [fx, 56]], 7, 4.5, sh);
      for (var c = 0; c < 3; c++) put(g, fx - 3 + c * 2, 59, "h");
      for (var x = fx - 3; x <= fx + 3; x++) { put(g, x, 57, far ? "N" : "M"); put(g, x, 58, far ? "N" : "M"); }
    }
    function make(f) {
      var g = blank(), sw = f.step === 1 ? 3 : f.step === 2 ? -3 : 0, by = f.fly ? 30 : 36, tuck = !!f.fly;
      // 向こうがわの足
      leg(g, 30, by + 4, 26 - sw, true, tuck);
      leg(g, 52, by + 4, 50 + sw, true, tuck);
      // しっぽ（先にとげ）
      var tl = f.fly ? [[56, by], [66, by + 2], [72, by + 8], [76, by + 6]] : [[56, by + 2], [66, by + 6], [71, by + 14], [76, by + 20]];
      limb(g, tl, 7, 2, scale(false));
      var tt = tl[tl.length - 1]; tri(g, [tt[0] - 3, tt[1] - 1], [tt[0] + 1, tt[1] - 5], [tt[0] + 1, tt[1] + 2], "h");
      // 向こうがわのつばさ（少しだけ見える）
      var wy = f.wing === "up" ? -6 : f.wing === "flat" ? 14 : f.wing === "fold" ? 18 : 2;
      tri(g, [38, by - 8], [48, wy - 2], [58, wy + 6], "f");
      // 体（おなかは明るい板）
      ell(g, 33, by - 1, 9, 9, function (nx, ny) { return ny > 0.5 ? "b" : ny < -0.5 ? "s" : "m"; });   // 胸（かたのふくらみ）
      ell(g, 42, by, 17, 11, function (nx, ny, x, y) {
        if (ny > 0.45) return (x % 4 === 0) ? "B" : "b";
        if (ny < -0.55 && nx < 0.3) return "s";
        if (ny > 0.2 || nx > 0.6) return "M";
        return (x * 3 + y * 5) % 11 === 0 ? "M" : "m";
      });
      // 背中のとげ
      for (var sx = 32; sx <= 56; sx += 5) tri(g, [sx - 2, by - 8 + Math.abs(sx - 44) * 0.12], [sx, by - 13 + Math.abs(sx - 44) * 0.12], [sx + 2, by - 8 + Math.abs(sx - 44) * 0.12], "h");
      // 手前のつばさ：ほね2本と、まく
      var sh0 = [38, by - 7], tipA, tipB, tipC;
      if (f.wing === "up") { tipA = [44, 0]; tipB = [60, 2]; tipC = [66, 14]; }
      else if (f.wing === "flat") { tipA = [58, by - 14]; tipB = [74, by - 10]; tipC = [70, by]; }
      else if (f.wing === "fold") { tipA = [46, by - 16]; tipB = [56, by - 12]; tipC = [58, by - 6]; }
      else { tipA = [46, 6]; tipB = [62, 10]; tipC = [66, 22]; }
      tri(g, sh0, tipA, tipB, function (x, y) { return (x + y) % 7 === 0 ? "F" : "f"; });
      tri(g, sh0, tipB, tipC, function (x, y) { return (x * 2 + y) % 9 === 0 ? "F" : "f"; });
      tri(g, sh0, tipC, [sh0[0] + 10, sh0[1] + 4], "f");
      limb(g, [sh0, tipA], 2.5, 1.5, function () { return "h"; });
      limb(g, [sh0, tipB], 2, 1, function () { return "h"; });
      limb(g, [sh0, tipC], 2, 1, function () { return "h"; });
      // 手前の足
      leg(g, 32, by + 5, 30 + sw, false, tuck);
      leg(g, 52, by + 5, 54 - sw, false, tuck);
      // 首と頭
      var head = f.tired ? [12, 46] : f.roar ? [12, 9] : f.fly ? [10, 18] : [11, 15];
      var neck = f.tired ? [[30, by - 2], [20, by + 2], [head[0] + 6, head[1] - 1]] : [[30, by - 3], [22, by - 10], [head[0] + 5, head[1] + 3]];
      limb(g, neck, 10, 7, neckScale);
      for (var nk = 0.2; nk < 0.9; nk += 0.15) {   // 首のおなか（明るい板）
        var ni = nk * (neck.length - 1), ia = Math.floor(ni), fr = ni - ia, nx = neck[ia][0] + (neck[ia + 1][0] - neck[ia][0]) * fr, ny = neck[ia][1] + (neck[ia + 1][1] - neck[ia][1]) * fr;
        put(g, nx - 2, ny + 2, "b"); put(g, nx - 1, ny + 3, "b");
      }
      var hx = head[0], hy = head[1], op = f.open || f.roar;
      // 角（うしろへ2本）
      limb(g, [[hx + 4, hy - 3], [hx + 9, hy - 7], [hx + 13, hy - 8]], 2.5, 1, function () { return "h"; });
      limb(g, [[hx + 2, hy - 4], [hx + 5, hy - 9], [hx + 8, hy - 11]], 2.5, 1, function () { return "h"; });
      ell(g, hx + 3, hy, 7, 5.5, function (nx, ny) { return ny < -0.4 ? "s" : ny > 0.4 ? "M" : "m"; });
      // 鼻先（上あご）
      for (var y1 = hy - 2; y1 <= hy + 1; y1++) for (var x1 = hx - 8; x1 <= hx; x1++) put(g, x1, y1, y1 === hy - 2 ? "s" : "m");
      put(g, hx - 7, hy - 1, "k");   // 鼻のあな
      if (op) {   // 口を開ける：下あごが下がり、口の中ときば
        for (var y2 = hy + 2; y2 <= hy + 4; y2++) for (var x2 = hx - 7; x2 <= hx; x2++) put(g, x2, y2, "r");
        for (var x3 = hx - 7; x3 <= hx + 1; x3++) { put(g, x3, hy + 5, "M"); put(g, x3, hy + 6, "b"); }
        put(g, hx - 6, hy + 2, "w"); put(g, hx - 3, hy + 2, "w"); put(g, hx - 5, hy + 4, "w");
      } else {
        for (var x4 = hx - 7; x4 <= hx + 1; x4++) { put(g, x4, hy + 2, "M"); put(g, x4, hy + 3, "b"); }
        put(g, hx - 5, hy + 2, "w");
      }
      // 目
      if (f.tired) { put(g, hx + 2, hy - 1, "k"); put(g, hx + 3, hy - 1, "k"); put(g, hx + 4, hy - 1, "k"); }
      else { put(g, hx + 2, hy - 1, "e"); put(g, hx + 3, hy - 1, "e"); put(g, hx + 3, hy - 2, "e"); put(g, hx + 2, hy - 2, "k"); }
      // ふち
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x5 = 0; x5 < W; x5++) {
        if (g[y3][x5] !== ".") { out[y3][x5] = g[y3][x5]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x5] !== ".") || (y3 < H - 1 && g[y3 + 1][x5] !== ".") || (x5 > 0 && g[y3][x5 - 1] !== ".") || (x5 < W - 1 && g[y3][x5 + 1] !== ".");
        if (n) out[y3][x5] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    return { stand: make({}), walkA: make({ step: 1 }), walkB: make({ step: 2 }), open: make({ open: true }), roar: make({ roar: true, wing: "up" }),
             flyA: make({ fly: true, wing: "up" }), flyB: make({ fly: true, wing: "flat" }), tired: make({ tired: true, wing: "fold" }) };
  })();
  // 水竜（しずみの湖底神殿12階・主。段階4、2026-11-19 Claude が描いた、64×56）。正面向き。床にとぐろを巻いて、長い首を立てた青い竜。
  //   stand・walkA・walkB＝ふだん（首を少し上下）、open＝口を開ける（かみつき・水のブレス）、roar＝ひれを広げてほえる（もぐる・飛び出す）、tired＝目をとじて首を下げる
  //   色：m・M・N・s＝体（青。s は光）、b・B＝おなか、f・F＝ひれ、h＝角、e＝目、w＝きば、r＝口の中
  var WDRAG = (function () {
    var W = 64, H = 56;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny, x, y));
      }
    }
    function line(g, x0, y0, x1, y1, th, ch) {
      var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2;
      for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (var a = 0; a < th; a++) for (var b = 0; b < th; b++) put(g, x - (th - 1) / 2 + a, y - (th - 1) / 2 + b, ch); }
    }
    function tri(g, a, b, c, ch) {   // 三角をぬる
      var x0 = Math.floor(Math.min(a[0], b[0], c[0])), x1 = Math.ceil(Math.max(a[0], b[0], c[0])), y0 = Math.floor(Math.min(a[1], b[1], c[1])), y1 = Math.ceil(Math.max(a[1], b[1], c[1]));
      function side(p, q, x, y) { return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); }
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var px = x + 0.5, py = y + 0.5, d1 = side(a, b, px, py), d2 = side(b, c, px, py), d3 = side(c, a, px, py);
        if ((d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0)) put(g, x, y, ch);
      }
    }
    function body(nx, ny, x, y) {
      if (ny > 0.55) return "N";
      if (nx < -0.3 && ny < -0.2) return "s";
      if ((x + y * 3) % 6 === 0) return "M";   // うろこ
      return ny > 0.15 ? "M" : "m";
    }
    function coil(nx, ny, x, y) {   // とぐろ：上は青いうろこ、下のふちにおなか（だんだん）が見える
      if (ny > 0.7) return "N";
      if (ny > 0.35) return (x % 3 === 0) ? "B" : "b";
      if (ny > 0.2) return "N";
      if (nx < -0.4 && ny < -0.2) return "s";
      if ((x + y * 3) % 6 === 0) return "M";
      return ny > -0.1 ? "M" : "m";
    }
    function half(g, f) {
      var hy = f.step === 1 ? -1 : f.step === 2 ? 1 : f.tired ? 3 : f.roar ? -1 : 0;
      // とぐろ（下に2段）
      ell(g, 32, 49.5, 27, 6, coil);
      ell(g, 32, 43.5, 20, 5.5, coil);
      ell(g, 32, 39, 13, 4, coil);
      // ひれの手
      tri(g, [24, 33 + hy * 0.3], [12, f.roar ? 26 : 30], [14, 39], "f");
      line(g, 23, 34, 13, f.roar ? 28 : 31, 1, "F"); line(g, 23, 35, 14, 37, 1, "F");
      // 首
      for (var y = 18 + hy; y <= 38; y++) {
        var w = 6 + (y - 18 - hy) / (26 - hy) * 4.5;
        for (var x = Math.round(32 - w); x < 32; x++) {
          var ch = x <= 32 - w + 1.2 ? "s" : x <= 32 - w + 2.5 ? "m" : "M";
          if (32 - x <= w * 0.5) ch = (y % 4 === 0) ? "B" : "b";   // おなか（だんだん）
          put(g, x, y, ch);
        }
        if ((y - hy) % 7 === 3 && y > 22 && y < 40) tri(g, [32 - w, y - 2], [32 - w - 4, y - 4], [32 - w, y + 1], "f");   // 首のとげ（ひれ）
      }
      // ひれの耳
      var ft = f.roar ? [7, 0] : [9, 4];
      tri(g, [22, 8 + hy], ft, [11, 17 + hy], "f");
      line(g, 22, 9 + hy, ft[0] + 1, ft[1] + 1, 1, "F"); line(g, 22, 11 + hy, 10, 11 + hy, 1, "F"); line(g, 22, 12 + hy, 12, 16 + hy, 1, "F");
      // 角
      line(g, 27, 6 + hy, 23, 1 + hy, 2, "h"); line(g, 23, 1 + hy, 20, 0 + hy, 1, "h");
      // 頭と、はな
      ell(g, 32, 11 + hy, 11, 8, body);
      ell(g, 32, 18 + hy, 7.5, 4.5, function (nx, ny) { return ny > 0.4 ? "M" : nx < -0.4 && ny < 0 ? "s" : "m"; });
      // とさか（まんなかのひれ）
      tri(g, [29, 4 + hy], [32, -2 + hy], [32, 5 + hy], "f");
      put(g, 30, 1 + hy, "F");
      // 目（黄色い目に、たてのひとみ）・まゆ
      if (f.tired) { line(g, 23, 12 + hy, 27, 12 + hy, 1, "k"); }
      else {
        ell(g, 25, 12 + hy, 2.6, 2.1, function () { return "e"; });
        put(g, 25, 11 + hy, "k"); put(g, 25, 12 + hy, "k"); put(g, 24, 11 + hy, "w");
      }
      line(g, 22, 9 + hy, 28, 10 + hy, 1, "N");
      put(g, 29, 18 + hy, "k");   // 鼻の穴
      if (f.open || f.roar) {   // 口を開ける：きばと、赤い口の中、下あご
        for (var my = 20; my <= 24; my++) for (var mx = 27; mx < 32; mx++) put(g, mx, my + hy, my === 20 ? "w" : "r");
        put(g, 28, 21 + hy, "w"); put(g, 30, 21 + hy, "w"); put(g, 29, 23 + hy, "w");
        ell(g, 32, 26 + hy, 6, 2.2, function (nx, ny) { return ny > 0 ? "N" : "M"; });
      } else line(g, 27, 21 + hy, 31, 21 + hy, 1, "N");
    }
    function make(f) {
      var g = blank();
      half(g, f);
      for (var y = 0; y < H; y++) for (var x = 0; x < W / 2; x++) if (g[y][x] !== ".") g[y][W - 1 - x] = g[y][x];
      for (var y2 = 0; y2 < H; y2++) for (var x2 = W / 2; x2 < W; x2++) { if (g[y2][x2] === "s") g[y2][x2] = "M"; }   // 光は左上から
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++) {
        if (g[y3][x3] !== ".") { out[y3][x3] = g[y3][x3]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x3] !== ".") || (y3 < H - 1 && g[y3 + 1][x3] !== ".") || (x3 > 0 && g[y3][x3 - 1] !== ".") || (x3 < W - 1 && g[y3][x3 + 1] !== ".");
        if (n) out[y3][x3] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    return { stand: make({}), walkA: make({ step: 1 }), walkB: make({ step: 2 }), open: make({ open: true }), roar: make({ roar: true }), tired: make({ tired: true }) };
  })();
  // 大ダコの足（床の石のすきまから出ている足の先。16×24。正面の絵だけ）
  SMALL.octo_arm = { down: [
      "................",
      "................",
      "................",
      "................",
      "................",
      ".........AA.....",
      "........AttA....",
      ".......AtAAtA...",
      ".......AtA.AtA..",
      "........A..AtA..",
      "...........AtA..",
      "..........AttA..",
      ".........AtwtA..",
      "........AttTA...",
      ".......AtwtA....",
      "......AttTA.....",
      "......AtwtA.....",
      "......AttTA.....",
      ".....AttwtTA....",
      ".....AtttTTA....",
      "...AAAAAAAAAAA..",
      "..AooooooooooooA",
      "...AAAAAAAAAAAA.",
      "................"
    ] };
  SMALL_PAL.octo_arm = { A: "#140c1c", t: "#c05a8a", T: "#7a2a5a", w: "#f8d8ea", o: "#0a2228" };
  // 水晶の大グモ（水晶の鍾乳洞10階・主。段階4、2026-11-15 Claude が描いた、64×46）。正面向き。図形をならべてから、ふちどりをつけて1点ずつの地図にする。
  //   stand・walkA・walkB＝ふだん（足を動かす）、rear＝前足を振り上げて、きばを開いた形（かみつき・糸はき・光線）。
  //   色：c・C・b・B・v＝おしりの水晶（光る面と暗い面）、g・G・h＝頭と胸、l・L＝足、e＝赤い目、w＝きば
  var SPIDERB = (function () {
    var W = 64, H = 46;
    function blank() { var g = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push("."); g.push(r); } return g; }
    function put(g, x, y, ch) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < g[0].length && y < g.length) g[y][x] = ch; }
    function ell(g, cx, cy, rx, ry, shade) {
      for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) put(g, x, y, shade(nx, ny));
      }
    }
    function line(g, x0, y0, x1, y1, th, ch) {
      var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2;
      for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (var a = 0; a < th; a++) for (var b = 0; b < th; b++) put(g, x - (th - 1) / 2 + a, y - (th - 1) / 2 + b, ch); }
    }
    // おしりの水晶：面ごとに明るさをかえる（左上から光）
    function crystal(nx, ny) {
      var a = Math.atan2(ny, nx), sec = Math.floor((a + Math.PI) / (Math.PI / 4)) % 8, r2 = nx * nx + ny * ny;
      if (r2 < 0.12) return "C";
      return ["c", "C", "c", "b", "B", "v", "B", "b"][sec];
    }
    function head(nx, ny) { return ny > 0.4 ? "G" : (nx < -0.2 && ny < -0.1) ? "h" : "g"; }
    var LEGS = [[24, 22, 12, 8, 5, 24], [23, 26, 7, 18, 2, 34], [23, 30, 8, 31, 4, 42], [25, 33, 15, 38, 12, 45]];
    function half(g, f) {
      LEGS.forEach(function (L, i) {
        var up = (f.step === 1 && i % 2 === 0) || (f.step === 2 && i % 2 === 1) ? -2 : 0;
        var kx = L[2], ky = L[3] + up, fx = L[4], fy = L[5] + up;
        if (f.rear && i === 0) { kx = 14; ky = 0; fx = 20; fy = 8; }   // 前足を振り上げる
        line(g, L[0], L[1], kx, ky, 2, "l");
        line(g, kx, ky, fx, fy, 2, "L");
      });
      ell(g, 32, 14, 15, 12, crystal);   // おしりの水晶
      ell(g, 32, 31, 10, 8, head);       // 頭と胸
      put(g, 29, 28, "e"); put(g, 30, 28, "e"); put(g, 27, 30, "e"); put(g, 30, 31, "e");   // 赤い目
      var fo = f.rear ? 2 : 0;
      line(g, 30 - fo, 37, 29 - fo, 41, 1, "w"); put(g, 30 - fo, 37, "w");   // きば
    }
    function make(f) {
      W = f.kid ? 16 : 64; H = f.kid ? 24 : 46;
      var g = blank();
      if (f.kid) kid(g); else half(g, f);
      for (var y = 0; y < H; y++) for (var x = 0; x < W / 2; x++) if (g[y][x] !== ".") g[y][W - 1 - x] = g[y][x];
      for (var y2 = 0; y2 < H; y2++) for (var x2 = W / 2; x2 < W; x2++) { if (g[y2][x2] === "h") g[y2][x2] = "g"; }
      // おしりの光る面は、右がわでは暗く（光は左上から）
      for (var y4 = 0; y4 < H; y4++) for (var x4 = W / 2 + 2; x4 < W; x4++) { if (g[y4][x4] === "C" && x4 > 36) g[y4][x4] = "c"; }
      var out = blank();
      for (var y3 = 0; y3 < H; y3++) for (var x3 = 0; x3 < W; x3++) {
        if (g[y3][x3] !== ".") { out[y3][x3] = g[y3][x3]; continue; }
        var n = (y3 > 0 && g[y3 - 1][x3] !== ".") || (y3 < H - 1 && g[y3 + 1][x3] !== ".") || (x3 > 0 && g[y3][x3 - 1] !== ".") || (x3 < W - 1 && g[y3][x3 + 1] !== ".");
        if (n) out[y3][x3] = "A";
      }
      return out.map(function (r) { return r.join(""); });
    }
    // 子グモ（16×24。ふつうの敵の大きさ）：同じ形を小さく
    function kid(g) {
      [[6, 15, 3, 11, 1, 15], [6, 16, 2, 16, 0, 20], [6, 17, 3, 20, 1, 23]].forEach(function (L) {
        line(g, L[0], L[1], L[2], L[3], 1, "l"); line(g, L[2], L[3], L[4], L[5], 1, "L");
      });
      ell(g, 8, 13, 4, 3.5, crystal);
      ell(g, 8, 18, 3, 2.5, head);
      put(g, 7, 18, "e");
    }
    var KID = make({ kid: true });
    W = 64; H = 46;
    return { kid: KID, stand: make({}), walkA: make({ step: 1 }), walkB: make({ step: 2 }), rear: make({ rear: true }) };
  })();
  SMALL.crystal_spiderling = { down: SPIDERB.kid };   // 子グモは、大グモの絵を小さくしたもの（どの向きも同じ絵）
  SMALL_PAL.crystal_spiderling = { A: "#140c1c", c: "#7ad8f8", C: "#e8fbff", b: "#4a8ad8", B: "#2a4a9a", v: "#8a6ad8", g: "#5a4e70", G: "#342c46", h: "#7e72a0", l: "#7a6a96", L: "#4e4266", e: "#ff3a3a" };
  // ドワーフキング（黒鉄の坑道12階・主。2026-11-07 保護者の Gemini の絵をもとに Claude が描きなおした、43×48）。stand＝ふだん（ハンマーを地面に立てる）、attack＝正面の地面へハンマーをたたきつけた形。正面向きで、盾は絵の右側
  var DWARFK = {
    stand: [
      "................A.....A....A...............",
      "...............AoA.A.AoAA.AoA..............",
      "..........AA...AOAAoAAOAoAAOA..AA..........",
      ".........AWWA..AOAAOAAOAOAAOA.AWWA.........",
      "........AWWA...AooooooooooooA..AWWA........",
      "........AwwA...AOOcOOeeOOcOOA..AwwA........",
      "........AwwA...AOOOOOOOOOOOOA..AwwA........",
      ".........AwwA..AgwwgggggggggGAAwwA.........",
      "..........AwwAAGggggggggggggGGwwA..........",
      "...........AwwGGggggggggggggGwwA...........",
      "............AwwGggggggggggggwwgA...........",
      ".............AGGooooooooooooGGA............",
      ".............AGGOOOOOOOOOOOOGGA............",
      "..............AAgggggggggggggA.............",
      "...............AsRgggggggggsA..............",
      "..........A....AssAAssgsAAssA....A.........",
      ".......AAAoAAAAAsssssSSsssssAAAAAoAAA......",
      "......AoooooooccSSSSSSSSSSSSRcoooooooA.....",
      ".....AooooooooORrrrrrrrrrrrrrRooooooooAAAA.",
      ".....AooooooooRrrrrrrrrrROOOOOOOOOOOOOooooA",
      "....AoQoooooooRrrrrrrrrrRObbbbbbbbbbbbbbbOA",
      ".....AQOOOoOOORrrrrrrrrrRObbbbbbbbbbbbbbbOA",
      ".....AQOOOOOOORrrrrrrrrrRObbbbbbbobbbbbbbOA",
      ".....AQQOOOOORrrrrrrrrrrRObbbbbobbbobbbbbOA",
      ".....AQQOOONNNRrrrrrrrrrRObbbbbooooobbbbbOA",
      ".....AQQOOONNNRrrrrRrrrrRObbbbbbbbbbbbbbbOA",
      ".....AQQOOONNNRrrrrRrrrrRObbbbbbbbbbbbbbbOA",
      "....AAQQOOONNNRrrrrRrrrrRObbggggggggggbbbOA",
      "...AooooooONNNnRrrrrrrrrRObbbgggggggggbbbOA",
      "...AOOOOOOONNNnnRrrrrRRrRObbbbbGGGGGbbbbbOA",
      "...AOOOOOOONNNnnnRrrrRRrRObbbbbbGGGbbbbbbOA",
      "...AOOOOOOcNNNnnnnRrrrrrRObbbbbbGGGbbbbbbOA",
      "...AQQBBQQcNNNnnnnnnRRrRnnObbbKKKKKKKbbbOA.",
      "....AAbbCccBBBBBBBBBORROBBBObbbbbbbbbbbOA..",
      ".....ABBCccBBBBBBBBBORROBBBBObbbbbbbbbOA...",
      "....AbbCCccNNNnnnnnnnNNnnnnnnObbbbbbbOA....",
      "....ABBCCccNNNnnnnnnnNNnnnnnnnObbbbbOA.....",
      "....AbbCCCCNNNnnnnnnnNNnnnnnnnNObbbOCA.....",
      "AAAABBACCCCccNNNnnnnnNNnnnnnNNNcObOCCA.....",
      "wwwwwwwwCCCccNNNNNNNccccNNNNNNNccOCCCA.....",
      "GgggggggCCCccNNNNNNNccccNNNNNNNccCCCCA.....",
      "GgOggOggCCCccNNNNNNNccccNNNNNNNccCCCCA.....",
      "GggOOgggCCCcBBbbbbbbbccBBbbbbbbbcCCCCA.....",
      "GgOggOggCCCcBBbbbbbbbccBBbbbbbbbcCCCCA.....",
      "GGGGGGGGAAAABBbbbbbbbAABBbbbbbbbAAAAA......",
      "GGGGGGGGA..ABBbbbbbbbAABBbbbbbbbA..........",
      "AAAAAAAA...ABBBBBBBBBAABBBBBBBBBA..........",
      "............AAAAAAAAA..AAAAAAAAA..........."
    ],
    attack: [
      "................A.....A....A...............",
      "...............AoA.A.AoAA.AoA..............",
      "..........AA...AOAAoAAOAoAAOA..AA..........",
      ".........AWWA..AOAAOAAOAOAAOA.AWWA.........",
      "........AWWA...AooooooooooooA..AWWA........",
      "........AwwA...AOOcOOeeOOcOOA..AwwA........",
      "........AwwA...AOOOOOOOOOOOOA..AwwA........",
      ".........AwwA..AgwwgggggggggGAAwwA.........",
      "..........AwwAAGggggggggggggGGwwA..........",
      "...........AwwGGggggggggggggGwwA...........",
      "............AwwGggggggggggggwwgA...........",
      ".............AGGooooooooooooGGA............",
      ".............AGGOOOOOOOOOOOOGGA............",
      "..............AAgggggggggggggA.............",
      "...............AsRgggggggggsA..............",
      "..........A....AssAAssgsAAssA....A.........",
      ".......AAAoAAAAAsssssSSsssssAAAAAoAAA......",
      "......AoooooooccSSSSSSSSSSSSRcoooooooA.....",
      ".....AooooooooORrrrrrrrrrrrrrRooooooooAAAA.",
      ".....AooooooooRrrrrrrrrrROOOOOOOOOOOOOooooA",
      "....AoQoooooooRrrrrrrrrrRObbbbbbbbbbbbbbbOA",
      ".....AQOOOoOOORrrrrrrrrrRObbbbbbbbbbbbbbbOA",
      ".....AQOOOOOOORrrrrrrrrrRObbbbbbbobbbbbbbOA",
      ".....ACCcccOORrrrrrrrrrrRObbbbbobbbobbbbbOA",
      ".....ACCcccNNNRrrrrrrrrrRObbbbbooooobbbbbOA",
      ".....ACCcccNNNRrrrrRrrrrRObbbbbbbbbbbbbbbOA",
      ".....ACCcccNNNRrrrrRrrrrRObbbbbbbbbbbbbbbOA",
      ".....ACCcccNNNRrrrrRrrrrRObbggggggggggbbbOA",
      ".....ACCcccNNNnRroooooooooobbgggggggggbbbOA",
      ".....ACCcccNNNnnROOOOOOOOOObbbbGGGGGbbbbbOA",
      ".....ACCcccNNNnnnOOOOOOOOOObbbbbGGGbbbbbbOA",
      "......ACCccNNNnnnOOOOOOOOOObbbbbGGGbbbbbbOA",
      "......ACCccNNNnnnQQQQQQQQQQbbbKKKKKKKbbbOA.",
      "......ACCccBBBBBBBBBOBbOBBBObbbbbbbbbbbOA..",
      "......ACCccBBBBBBBBBOBbOBBBBObbbbbbbbbOA...",
      "......ACCccNNNnnnnnnnBbnnnnnnObbbbbbbOA....",
      "......ACCccNNNnnnnnnnBbnnnnnnnObbbbbOA.....",
      "......ACCCCNNNnnnnnnnBbnnnnnnnNObbbOCA.....",
      "......ACCCCccNNNnnnnnBbnnnnnNNNcObOCCA.....",
      "......ACCCCccNwwwwwwwwwwwwwwwwNccOCCCA.....",
      "......ACCCCccNGggggggggggggggGNccCCCCA.....",
      "......ACCCCccNGggggOggggOggggGNccCCCCA.....",
      "......ACCCCcBBGgggggOggOgggggGbbcCCCCA.....",
      "......ACCCCcBBGggggggOOggggggGbbcCCCCA.....",
      ".......AAAAABBGgggggOggOgggggGbbAAAAA......",
      "...........ABBGGGGGOGGGGOGGGGGbbA..........",
      "...........ABBGGGGGGGGGGGGGGGGBBA..........",
      "............AAAAAAAAAAAAAAAAAAAA..........."
    ]
  };
  // 盗賊のおかしら（黒鉄の坑道6階。2026-11-03 保護者が描いた絵、48×48）。stand＝ふだん、attack＝斬ったあと。絵は右向き
  var BANDIT = {
    stand: [
      "................................................",
      ".....................AAAA.......................",
      "....................ARMGGGAA....................",
      "...................AMMGGGGGGA...................",
      "..................AMGGGGGGGMMA..................",
      ".................AMGRMGGGGGGMA..................",
      ".................AGRMGGGGMMRGG..................",
      "................ARMMGGGGGGMMMRA.........T.......",
      "................ARMGGAAAAGGMMMA........TO.......",
      "................AMGGDADDDAGGMMA.......TOO.......",
      "...............AMMGDAGGGGDDGGMGA.....TOO........",
      "...............AMGAAHDGGJHGAGMMA....TOO.........",
      "...............DGGDGHHDGHHMDAGMA...TOO..........",
      "...............AGGDDMMDMRMGDDAGA..TOO...........",
      "..............ARMGDDDMRMMGDDDGDGATOO............",
      ".............ARMGMGDDDDDDDDDMGGTTOO.............",
      "............AMGGGRGGDDDDDGDMMGTOOO..............",
      "...........AGGGGMMGGGGGGGMMGGTOOOG..............",
      "...........AMGGMMGGMMMMGMGGTTOOMG...............",
      "..........ARMGGMGGGMGGGGGDTOOOMGC...............",
      ".........ARMGGGMGGMGGGDDDTOOOGGDC...............",
      ".........ARGGGMGGMGGDDDTTOOCCGCCCC..............",
      ".........AMGMDMGMGGDDBTOOOCCFDCCCNP.............",
      ".........AGMDDGGGGDDBTOOOCCFCDCCNNRRR...........",
      ".........ADMDGGGGDDGTOOCCCCCCFA..MMMRR..........",
      ".........ADDMGGGDDTTOOCCFCCCMFFA.MMMMR..........",
      ".........ADMGGGPDTOOOCCCCCGGFFFFA.MRRM..........",
      ".........AMGGGNSTOOBGGDGNPGCCCCFFA.R............",
      "........AMGGGMRNSOGBBCDGNPCCCCFFCBAAAA..........",
      "........AMGGRRRMNPBBBCCCCFCFFFCCCBBBBBA.........",
      ".......AMGGGRRMMMNBBBBECCCFFCCCEBEBEBBBA........",
      "......AMGGGDDMMMEEBBBBBBBCCCCEEBEBBBKBFFA.......",
      ".....AMMGGDDDBBIEEBEEBBBBBBBBBEEEEEOKKFFA.......",
      "....AMMGGDDCFFBEBEBBEBBDDDDBBBBBBBBTOKFA........",
      "...AMMGGGDCCCFTTKEEBBBDDDDDDDIBBFFKKOKCA........",
      "..AMMGGGDDCCFKKFFBBBDDDDDDDDDDDDBFFFFCCAA.......",
      "..AMGGGGDDCFFCFFFBBDDDDDDDDDDDDDDBFFFCCCA.......",
      "...AMGGDDDCFFCCCFFDDDDDDDDDDDDDDAAFFFCCCA.......",
      "...AMGGD.CFFFCCCAAADDDDDDDDAADDA..AFFCCCA.......",
      "...AMGG.CCFFCCCA...ADDDDDAA..AA...AFFCCCA.......",
      "....AGGCCFFCCCA.....AAAAA.........ACFBCCA.......",
      ".....AACFCCCCA....................ACCFCCA.......",
      ".....ACCFCCCA....................ACCCFCCCA......",
      ".....ACFCCCA.....................ACCFCCCCCA.....",
      "....ACFFCCCCA....................ACFFCCCCFA.....",
      "....ACFFFCCCA....................AAFFFCCCA......",
      "....AAAAAAAAA.....................AAAAAAA.......",
      "................................................"
    ],
    attack: [
      "................................................",
      "................................................",
      "................................................",
      "...................AAAAAA.......................",
      ".................AAGGGGGGA......................",
      "................AGGGGGGGGGAAAAA....AAAA.........",
      "...............AGGGGGGGGGGGGGGGAAAAGGGGA........",
      ".............AAGGMGGMGGGGGGGGGGGGGGGGGGGA.......",
      "............AGGGGMMMMMGGGGDGGGGGGGGGGDDGGA......",
      "..........AAGGGGGGMGMMGGGGGDGGGGGGGGGGDDGAA.....",
      "........AAGGGMGGGGGMMMGGGGGDDGGGGGGGGDDDGGA.....",
      ".......AGGMMMGGGGGGGMMMGGDGDDDGGGGGGGDDDGGA.....",
      "......AGGGMMGGDDGGGGMMMGGDGDDDDGGGGGDDDGGAA.....",
      "......AGGMMGGGGDDGGGGMMGGGGGDDDDGGGDDDDGA.A.....",
      ".....AGGMMGGGGGGDDDGGGMDDGGDDDDDGGDDDDGA........",
      ".....AGMMMMGGGGGGDDGGDDDDDDDDDDDGDDDDDA.........",
      ".....AGMMMMGGGGGGDDDDGGGGDDDDDDDDDDDDGA.........",
      ".....AMMMGMMMGMGGDDDDGGMGGGGDDDDDDDDDA..........",
      ".....AMGGMMMMMGGGDDDGGGMGGGGGGDDDDDDA...........",
      "....AMMGGGMMMMGGGDDDGGGMMGDGGGGDDDDDA...........",
      "....AMMGGGGMMMMGGDDGGGGMMGDGGGGGDDDDA...........",
      "....AMMGGMGMMMMGDDDGGMMMMGDDDGGGDDDAA...........",
      "....GMMGGGMMGGGGDDDGGMMMMGGDDGGGGDDA............",
      "...AGMMGMGGGGDDDDDDMMMMGMGGDDLGGGDDA............",
      "...AGMGGGGDDDDDDDDDMMMMGGGGGDDLGGDDA............",
      "...AMMGGDDDDDDDDDDDGMGMGGGGGDDDLGDDFBAA.........",
      "...AGGGGDMMMMMMDDDDLMGMMMMGMGDDQLCFFBEAAA.......",
      "...AGGGDMMGGGGMGDDDGLLMMMMMMMMGCCCFFEEEEA.......",
      "..AAGMGDMGGGGGGMGDDDMMLLMMMMMMCCCCFFBEEEEAA.....",
      "..AAGMDMMGGGGGGGGGDDDMMLLQLGGCCCCCFFBBEEEABA....",
      "..AAGMMMGGGGDDDDGGGDDDDDDDACCCCCCCCFFBBEEBBA....",
      "..AGAMMGGGGDDDDDDDDDDDDDDDDCCCPSBCCFFBBBBBBA....",
      "...AAMGGGGDDDDDDDDDDDDDDAFCCCPPBBCCFFBBBBBBA....",
      "...AGGDDA...AEEEBEBBEBBBEAFFFCCCPNNAAABBBBBA....",
      "...AGGDDA..AAIEBEBEBBBBBAAAFFFPNCNARABBBBBA.....",
      "....ADDA...AAEBBIEBBBBAA...AFPNNFMMMABBBAA......",
      "....ADDA..AABBEBBBBBBA......ANNFMPPPMAAA........",
      "....ADA...AABBEIBBBAA........ARMSSSPPPA.........",
      "....AGA..ACFCBEEBBA...........AMSSKKPPA.........",
      ".....A..AAFFCCBBBA.............ASSOKKAA.........",
      "........ACFFFFCCA.........A....APRTOKKA.........",
      "........CCFFFFCCA..........TA...PATTKKA.........",
      ".......AAFFFFCCA...........KTAA.AAKTKKK.........",
      ".......AAFFFCCCCA...........KTTAKKKTOKKA........",
      ".......AAFFFCCCCA.............KTTTTTOKKA........",
      ".......AAFFFFCCCA..............OKOOOOOKA........",
      "........AFFFFFAA................KKKKKOKA........",
      "........AAAAAA.....................KKAA........."
    ]
  };
  // ケルベロス（幻獣の祠・召喚士の★2。2026-11-22 Claude が描いた試作。69x50、左向き）。3つの首・赤い目・背中の炎のたてがみ・金の首輪
  // stand・walkA・walkB（歩く）・breath（3つの口をあけて炎をはく）
  var CERB = {
    stand: [
      "...............................A12A..................................",
      "...............................A22A..................................",
      "...............................A223A.................................",
      "...........................AAAAAA33A.................................",
      "..........................A111111A4A.................................",
      ".......................AAA11111111A4A................................",
      "....................AAA12AAAA112222A.............................AA..",
      "..................AA1A2222ry12222222A...........................AyyA.",
      ".................AA12A2333Rr22233333A...........................AyyA.",
      ".................AA22A33344423333333A...........................AoyA.",
      "..................A233AA112233333333A..........................AfoooA",
      "..............AAAAAA34A2Aw223333444A...........................AFfofA",
      ".............A111111A4A11A23333444A2A..........................AFfffA",
      "..........AAA11111111A5AAAA333344A23A..........................AFFFFA",
      ".......AAA22AAAA122222A....AAACAC233A..........................AAAAA.",
      ".....AA222233ry22233333A...A12ccccCA...........................A22A..",
      "....A2A233334Rr23333333A...A122223cA..........................A222A..",
      "....A3A33444455A3344444A...A2222333AA...A...A.................A223A..",
      ".....AAAAAA122A1A444444AA..A2223333AyA.AyA.AyA..A...A........A223A...",
      "......A12w2AwA12A44444A22A.A2233334AyyAyyyAyyyAAyA.AyA......A2233A...",
      ".......A1111AA22A4444A222AAA2233334AoyyyoyyyoyyyyyAyyyA.....A233A....",
      "........AAAAAA233A44A22233AA233334AofooofooofoooooyyoyA....A2333A....",
      ".........AAAAAA34ACAC2C333A2333344AfffffffffffffffoofoA...A23333A....",
      "........A111111A4Accccc333A3333444AfFFfFFFfFFFffFfffffA..A23333A.....",
      ".....AAA11111111A5AA3333344A3334AAAAAAAAAAAAAAAAAAfFFFAAA23333A......",
      "..AAA22AAAA122222A.A3334444A3AAA221111112222222222AAAA2A23333A.......",
      "AA222233ry22233333AAAA444444A222221112222222222222222222A333A........",
      "2A233334Rr23333333A122A44AAA3333333222222223333333333333A33A.........",
      "3A3344445533344444A2222AA22333333332222233333333333333333AA..........",
      "AAAAAA122333444444A23333A33333333332223333333333333333333A...........",
      ".A12w2Aw233444444A3333344A3334444442333333333344444444444A...........",
      "..A1111A33344444A333344444A344444443333333344444444444444A...........",
      "...AAAAAA34444CAC3C44445555A444444433333344444AAAAAA4444A............",
      ".........AAAAAccccc4AAAAAAA444444433333444444A111222A444A............",
      ".................A4A111222A444444433334444444A112223A44AA............",
      "..................AA112223A444444333334444444A112233A4A3A............",
      "...................A122233A444455333344444444A122333AA33A............",
      "...................A122333A4444A3333344444444A222334A233A............",
      "...................A223334A444A.AAAA344444444A223334A333A............",
      "...................A223344AAAAA.....AAAAAAAAAA233344A33A.............",
      "..................A223344A333A..............A233344A333A.............",
      "..................A233344A334A..............A233444A334A.............",
      "..................A333445A334A..............A333445A334A.............",
      "..................A334445A344A..............A334455A344A.............",
      "..................A344455A344A..............A344455A344A.............",
      "..................A411115A114A..............A411115A114A.............",
      "..................A112233A2222A.............A112233A2222A............",
      "..................A233444A3333A.............A233444A3333A............",
      "..................wAw4w4Aw3wAA..............wAw4w4Aw3wAA.............",
      "....................AAAA.AAA..................AAAA.AAA..............."
    ],
    walkA: [
      "...............................A12A..................................",
      "...............................A22A..................................",
      "...............................A223A.................................",
      "...........................AAAAAA33A.................................",
      "..........................A111111A4A.................................",
      ".......................AAA11111111A4A................................",
      "....................AAA12AAAA112222A.............................AA..",
      "..................AA1A2222ry12222222A...........................AyyA.",
      ".................AA12A2333Rr22233333A...........................AyyA.",
      ".................AA22A33344423333333A...........................AoyA.",
      "..................A233AA112233333333A..........................AfoooA",
      "..............AAAAAA34A2Aw223333444A...........................AFfofA",
      ".............A111111A4A11A23333444A2A..........................AFfffA",
      "..........AAA11111111A5AAAA333344A23A..........................AFFFFA",
      ".......AAA22AAAA122222A....AAACAC233A..........................AAAAA.",
      ".....AA222233ry22233333A...A12ccccCA...........................A22A..",
      "....A2A233334Rr23333333A...A122223cA..........................A222A..",
      "....A3A33444455A3344444A...A2222333AA...A...A.................A223A..",
      ".....AAAAAA122A1A444444AA..A2223333AyA.AyA.AyA..A...A........A223A...",
      "......A12w2AwA12A44444A22A.A2233334AyyAyyyAyyyAAyA.AyA......A2233A...",
      ".......A1111AA22A4444A222AAA2233334AoyyyoyyyoyyyyyAyyyA.....A233A....",
      "........AAAAAA233A44A22233AA233334AofooofooofoooooyyoyA....A2333A....",
      ".........AAAAAA34ACAC2C333A2333344AfffffffffffffffoofoA...A23333A....",
      "........A111111A4Accccc333A3333444AfFFfFFFfFFFffFfffffA..A23333A.....",
      ".....AAA11111111A5AA3333344A3334AAAAAAAAAAAAAAAAAAfFFFAAA23333A......",
      "..AAA22AAAA122222A.A3334444A3AAA221111112222222222AAAA2A23333A.......",
      "AA222233ry22233333AAAA444444A222221112222222222222222222A333A........",
      "2A233334Rr23333333A122A44AAA3333333222222223333333333333A33A.........",
      "3A3344445533344444A2222AA22333333332222233333333333333333AA..........",
      "AAAAAA122333444444A23333A33333333332223333333333333333333A...........",
      ".A12w2Aw233444444A3333344A3334444442333333333344444444444A...........",
      "..A1111A33344444A333344444A344444443333333344444444444444A...........",
      "...AAAAAA34444CAC3C44445555A444444433333344444AAAAAA4444A............",
      ".........AAAAAccccc4AAAAAAA444444433333444444A112222A444A............",
      ".................A4A111122A444444433334444444A122223A44AA............",
      "..................AA111222A44444433333444444A122223A44A2A............",
      "...................A112223A44445533334444444A222233AAA23A............",
      "...................A112233A4444A333334444444A222333A2223A............",
      "...................A122333A444A.AAAA34444444A223334A2233A............",
      "...................A222334AAAA......AAAAAAAAA233344A22334A...........",
      "....................A233444AA..............A233344AA23334A...........",
      "....................A333445AA..............A333444AA23344A...........",
      "....................A334455AA..............A334444AA33344A...........",
      "....................A344455AA..............A344445AA33444A...........",
      "....................A444555A..............A344445A.A33444A...........",
      "....................A411115A..............A411115A.A31114A...........",
      "....................A112233AA.............A112233AA1112222A..........",
      "....................A233444AA.............A233444AA1223333A..........",
      "....................wAw4w4AA..............wAw4w4A..wAw3wAA...........",
      "......................AAAA..................AAAA.....AAA............."
    ],
    walkB: [
      "...............................A12A..................................",
      "...............................A22A..................................",
      "...............................A223A.................................",
      "...........................AAAAAA33A.................................",
      "..........................A111111A4A.................................",
      ".......................AAA11111111A4A................................",
      "....................AAA12AAAA112222A.............................AA..",
      "..................AA1A2222ry12222222A...........................AyyA.",
      ".................AA12A2333Rr22233333A...........................AyyA.",
      ".................AA22A33344423333333A...........................AoyA.",
      "..................A233AA112233333333A..........................AfoooA",
      "..............AAAAAA34A2Aw223333444A...........................AFfofA",
      ".............A111111A4A11A23333444A2A..........................AFfffA",
      "..........AAA11111111A5AAAA333344A23A..........................AFFFFA",
      ".......AAA22AAAA122222A....AAACAC233A..........................AAAAA.",
      ".....AA222233ry22233333A...A12ccccCA...........................A22A..",
      "....A2A233334Rr23333333A...A122223cA..........................A222A..",
      "....A3A33444455A3344444A...A2222333AA...A...A.................A223A..",
      ".....AAAAAA122A1A444444AA..A2223333AyA.AyA.AyA..A...A........A223A...",
      "......A12w2AwA12A44444A22A.A2233334AyyAyyyAyyyAAyA.AyA......A2233A...",
      ".......A1111AA22A4444A222AAA2233334AoyyyoyyyoyyyyyAyyyA.....A233A....",
      "........AAAAAA233A44A22233AA233334AofooofooofoooooyyoyA....A2333A....",
      ".........AAAAAA34ACAC2C333A2333344AfffffffffffffffoofoA...A23333A....",
      "........A111111A4Accccc333A3333444AfFFfFFFfFFFffFfffffA..A23333A.....",
      ".....AAA11111111A5AA3333344A3334AAAAAAAAAAAAAAAAAAfFFFAAA23333A......",
      "..AAA22AAAA122222A.A3334444A3AAA221111112222222222AAAA2A23333A.......",
      "AA222233ry22233333AAAA444444A222221112222222222222222222A333A........",
      "2A233334Rr23333333A122A44AAA3333333222222223333333333333A33A.........",
      "3A3344445533344444A2222AA22333333332222233333333333333333AA..........",
      "AAAAAA122333444444A23333A33333333332223333333333333333333A...........",
      ".A12w2Aw233444444A3333344A3334444442333333333344444444444A...........",
      "..A1111A33344444A333344444A344444443333333344444444444444A...........",
      "...AAAAAA34444CAC3C44445555A444444433333344444AAAAAA4444A............",
      ".........AAAAAccccc4AAAAAAA444444433333444444A111122A444A............",
      ".................A4A112223A444444433334444444A111222A44A.............",
      "..................AA122233A444444333334444444A111223A4AA.............",
      "..................A122233A4444455333344444444A112233AA3A.............",
      "..................A222333A44444A3333344444444A122233A33A.............",
      "..................A223333A4444A.AAAA344444444A222333A33A.............",
      "..................A233334AAAAAA.....AAAAAAAAAA223334A3A..............",
      ".................A233334AA23334A..............A333444AA..............",
      ".................A333344AA23344A..............A334445AA..............",
      ".................A333444AA33344A..............A334455AA..............",
      ".................A334445AA33444A..............A344555AA..............",
      "................A334445A.A33444A..............A444555A...............",
      "................A311115A.A31114A..............A411115A...............",
      "................A112233AA1112222A.............A112233AA..............",
      "................A233444AA1223333A.............A233444AA..............",
      "................wAw4w4A..wAw3wAA..............wAw4w4AA...............",
      "..................AAAA.....AAA..................AAAA................."
    ],
    breath: [
      "...............................A12A..................................",
      "...............................A22A..................................",
      "...............................A223A.................................",
      "...........................AAAAAA33A.................................",
      "..........................A111111A4A.................................",
      ".......................AAA11111111A4A................................",
      "....................AAA12AAAA112222A.............................AA..",
      "..................AA1A2222ry12222222A...........................AyyA.",
      ".................AA12A2333Rr22233333A...........................AyyA.",
      ".................AA22A33344423333333A...........................AoyA.",
      "..................A233AA112233333333A..........................AfoooA",
      "..............AAAAAA34AwRwRwR333444A...........................AFfofA",
      ".............A111111A4Ammmmmm33444A2A..........................AFfffA",
      "..........AAA11111111A5A1wAw33344A23A..........................AFFFFA",
      ".......AAA22AAAA122222A11AAAAACAC233A..........................AAAAA.",
      ".....AA222233ry22233333AA..A12ccccCA...........................A22A..",
      "....A2A233334Rr23333333A...A122223cA..........................A222A..",
      "....A3A33444455A3344444A...A2222333AA...A...A.................A223A..",
      ".....AAAAAA122A1A444444AA..A2223333AyA.AyA.AyA..A...A........A223A...",
      "........wRwRwA12A44444A22A.A2233334AyyAyyyAyyyAAyA.AyA......A2233A...",
      "........mmmmmA22A4444A222AAA2233334AoyyyoyyyoyyyyyAyyyA.....A233A....",
      ".......AmmmmmA233A44A22233AA233334AofooofooofoooooyyoyA....A2333A....",
      "......A2wAAAAAA34ACAC2C333A2333344AfffffffffffffffoofoA...A23333A....",
      ".......AA111111A4Accccc333A3333444AfFFfFFFfFFFffFfffffA..A23333A.....",
      ".....AAA11111111A5AA3333344A3334AAAAAAAAAAAAAAAAAAfFFFAAA23333A......",
      "..AAA22AAAA122222A.A3334444A3AAA221111112222222222AAAA2A23333A.......",
      "AA222233ry22233333AAAA444444A222221112222222222222222222A333A........",
      "2A233334Rr23333333A122A44AAA3333333222222223333333333333A33A.........",
      "3A3344445533344444A2222AA22333333332222233333333333333333AA..........",
      "AAAAAA122333444444A23333A33333333332223333333333333333333A...........",
      "...wRwRwRwR444444A3333344A3334444442333333333344444444444A...........",
      "..Ammmmmmmm44444A333344444A344444443333333344444444444444A...........",
      ".A2w2w1wAw4444CAC3C44445555A444444433333344444AAAAAA4444A............",
      ".A21111AAAAAAAccccc4AAAAAAA444444433333444444A111222A444A............",
      "..A1AAA..........A4A111222A444444433334444444A112223A44AA............",
      "...A..............AA112223A444444333334444444A112233A4A3A............",
      "...................A122233A444455333344444444A122333AA33A............",
      "...................A122333A4444A3333344444444A222334A233A............",
      "...................A223334A444A.AAAA344444444A223334A333A............",
      "...................A223344AAAAA.....AAAAAAAAAA233344A33A.............",
      "..................A223344A333A..............A233344A333A.............",
      "..................A233344A334A..............A233444A334A.............",
      "..................A333445A334A..............A333445A334A.............",
      "..................A334445A344A..............A334455A344A.............",
      "..................A344455A344A..............A344455A344A.............",
      "..................A411115A114A..............A411115A114A.............",
      "..................A112233A2222A.............A112233A2222A............",
      "..................A233444A3333A.............A233444A3333A............",
      "..................wAw4w4Aw3wAA..............wAw4w4Aw3wAA.............",
      "....................AAAA.AAA..................AAAA.AAA..............."
    ]
  };
  var cache = {};
  function grid(r) { return r.map(function (s) { return s.split(""); }); }
  // x0〜x1 の列の足（下から5行）を1点上げる（歩く）
  function lift(g, x0, x1) {
    var h = g.length, y, x;
    for (y = h - 5; y < h; y++) for (x = x0; x <= x1; x++) if (g[y][x] !== ".") g[y - 1][x] = g[y][x];
    for (x = x0; x <= x1; x++) g[h - 1][x] = ".";
  }
  // 地図を絵にする。flip：左右反転。white：当たったときの白い絵（ふちどりはそのまま）
  function toCanvas(g, flip, white, pal) {
    var h = g.length, w = g[0].length;
    pal = pal || PAL;
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var ctx = cv.getContext("2d");
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ch = g[y][x], col = pal[ch];
      if (!col) continue;
      ctx.fillStyle = white && ch !== "A" ? WHITE : col;
      ctx.fillRect(flip ? w - 1 - x : x, y, 1, 1);
    }
    return cv;
  }
  function dirOf(face) {
    if (Math.abs(face.x) > Math.abs(face.y) + 0.01) return { dir: "side", flip: face.x > 0 };   // 地図は左向き
    return { dir: face.y < 0 ? "up" : "down", flip: false };
  }
  // ふつうの敵の絵。frame：stand・walkA・walkB（蜂は stand・flap）
  function small(type, dir, frame, white) {
    var k = type + "|" + dir + "|" + frame + "|" + (white ? 1 : 0);
    if (cache[k]) return cache[k];
    var ph = !SMALL[type] && PLACEHOLDER[type];
    var m = SMALL[type] || (ph && SMALL[ph.base]) || SMALL.goblin_sword;
    if (frame === "flap") { cache[k] = toCanvas(grid(m[dir + "B"] || m[dir] || m.down), false, white, SMALL_PAL[type]); return cache[k]; }
    var g = grid(m[dir] || m.down);
    var sw = STATUE[type] || (ph && ph.swap);
    if (sw) g = g.map(function (row) { return row.map(function (ch) { return sw[ch] || ch; }); });
    var kd = GameData.ENEMIES[type] ? GameData.ENEMIES[type].kind : "";
    // 足を動かさない敵：つる草・蜂やコウモリ（飛ぶ）・はねる敵・浮く敵・魔導士・岩の虫（はう）・スライム
    if (frame !== "stand" && type !== "vine" && kd !== "bee" && kd !== "frog" && kd !== "wisp" && type !== "dark_wisp" && type !== "shadow_mage" && type !== "rock_worm" && type !== "moray" && type !== "priest" && type !== "wind_sprite" && type !== "ice_sprite" && type !== "crystal_sprite" && type !== "fire_sprite" && type !== "snowman" && type !== "raff_bud") {
      var a = frame === "walkA";
      if (dir === "side") { if (a) lift(g, 0, 7); else lift(g, 8, 15); }
      else { if (a) lift(g, 2, 7); else lift(g, 8, 13); }
    }
    cache[k] = toCanvas(g, false, white, SMALL_PAL[type]);
    return cache[k];
  }
  // 足もと（x, y）を基準に描く
  function drawSmall(ctx, e, x, y) {
    var d = dirOf(e.face), ph = Math.sin(e.walk || 0), moving = e.def.speed > 0 && (e.state === "chase" || e.state === "charge");
    var frame = !moving ? "stand" : ph > 0.3 ? "walkA" : ph < -0.3 ? "walkB" : "stand";
    if (e.type === "vine" || e.type === "raff_bud") d = { dir: "down", flip: false };
    if (e.def.kind === "bee") frame = Math.floor(Date.now() / (e.type === "bat" || e.type === "crystal_bat" || e.type === "flame_bat" || e.type === "harpy" ? 110 : 70)) % 2 ? "flap" : "stand";   // 蜂と大コウモリとハーピーは、いつもはばたく
    var img = small(e.type, d.dir, frame, e.flash > 0);
    ctx.save();
    if (d.flip) { ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(img, -8, Math.round(y) - img.height); }
    else ctx.drawImage(img, Math.round(x) - 8, Math.round(y) - img.height);
    ctx.restore();
  }
  // ボス。kind：wolf_boss・tree_boss。frame は WOLF・TREE の名前
  function boss(kind, frame, white) {
    var k = kind + "|" + frame + "|" + (white ? 1 : 0);
    if (cache[k]) return cache[k];
    var set = kind === "wolf_boss" || kind === "icefang_boss" ? WOLF : kind === "frog_boss" ? FROGB : kind === "witch_boss" ? WITCH : kind === "golem_boss" || kind === "snowgolem_boss" ? GOLEM : kind === "elf_boss" ? ELF : kind === "bandit_boss" ? BANDIT : kind === "dwarf_boss" ? DWARFK : kind === "crab_boss" ? CRABB : kind === "spider_boss" ? SPIDERB : kind === "octo_boss" ? OCTOB : kind === "giant_boss" ? GIANT : kind === "wdragon_boss" ? WDRAG : kind === "fdragon_boss" ? GDRAG : kind === "raff_boss" ? RAFF : kind === "roc_boss" ? ROC : kind === "garuda_gj" ? GARUDA : kind === "levia_gj" ? LEVIA : kind === "cerberus_gj" ? CERB : TREE;
    cache[k] = toCanvas(grid(set[frame] || set.stand), false, white, BOSS_PAL[kind]);
    return cache[k];
  }
  // 足もと（x, y）を基準に描く。face.x が正なら右向き（大オオカミの地図は左向き）
  function drawBoss(ctx, e, x, y, frame) {
    var img = boss(e.def.kind, frame, e.flash > 0);
    var flip = ((e.def.kind === "wolf_boss" || e.def.kind === "icefang_boss" || e.def.kind === "elf_boss") && e.face.x > 0) ||   // ダークエルフの絵は、弓を左へ向けている
               (e.def.kind === "bandit_boss" && e.face.x < 0) ||                                 // おかしらの絵は右向き
               (e.def.kind === "dwarf_boss" && e.face.x < -0.2) ||                                 // ドワーフキングは正面向き。盾（絵の右）をこちらの側へ向ける
               (e.def.kind === "fdragon_boss" && e.face.x > 0) ||                                 // 紅蓮の竜の絵は左向き
               (e.def.kind === "cerberus_gj" && e.face.x > 0);                                  // ケルベロスの絵も左向き
    ctx.save();
    if (flip) { ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(img, -Math.round(img.width / 2), Math.round(y) - img.height); }
    else ctx.drawImage(img, Math.round(x) - Math.round(img.width / 2), Math.round(y) - img.height);
    ctx.restore();
  }

  // ボスの絵の足もと：ボスのまんなか（e.y）から何点下か
  function bossFoot(kind) { return kind === "wolf_boss" ? 11 : kind === "icefang_boss" ? 14 : kind === "frog_boss" ? 14 : kind === "witch_boss" ? 14 : kind === "golem_boss" || kind === "snowgolem_boss" ? 16 : kind === "elf_boss" ? 14 : kind === "bandit_boss" ? 14 : kind === "dwarf_boss" ? 14 : kind === "crab_boss" ? 12 : kind === "spider_boss" ? 14 : kind === "octo_boss" ? 14 : kind === "giant_boss" ? 14 : kind === "wdragon_boss" || kind === "fdragon_boss" || kind === "levia_gj" ? 14 : kind === "raff_boss" ? 16 : kind === "roc_boss" || kind === "garuda_gj" ? 12 : kind === "cerberus_gj" ? 14 : 18; }
  return { drawSmall: drawSmall, drawBoss: drawBoss, small: small, boss: boss, bossFoot: bossFoot };
})();
