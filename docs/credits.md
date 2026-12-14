# 使った素材と出どころ

公開リポジトリに置くので、自由に使ってよいもの（CC0 など）だけを使う。使ったら、ここに書く。

## 絵

- タイトル画面の絵：保護者が Gemini で作った絵（`assets/title.jpg`。2026-11-04 に、プログラムで描いたドット絵から差しかえ。題名の文字も絵の中にある）。
- 仲間の絵：1点ずつの地図で描いたドット絵（`js/game/sprites.js`。16×24点、5職業×3方向×6コマ、髪の色8種、手に持つ武器）。保護者が描いた横向きの戦士と正面の素体をもとにしている。素材は使っていない。
- 敵とボスの絵：1点ずつの地図で描いたドット絵（`js/game/monsters.js`。ふつうの敵は16×24点・3方向（キノコの魔物・大きな蜂も）、大オオカミ 52×40点、大木の魔物 64×64点）。素材は使っていない。
- 地面と部屋の絵：プログラムで1点ずつ描いたドット絵（`js/game/tiles.js`。地面・道・草むら・水・橋・木・森のしげみ・岩のがけ・鍵の扉・つる）。素材は使っていない。
- ダンジョンの小物：Claude が1点ずつ描いたドット絵（`js/game/props.js`。宝箱・鍵・落とし穴）。素材は使っていない。
- 顔グラフィック：保護者が Gemini で作った顔のたたき台（8人。同じ日に保護者が直した版）を、Claude が 48×48 点・24色以下のドット絵にした（`js/game/faces.js`、2026-10-18）。ダンジョンの中の髪の色は、この顔の髪に合わせた。
- 最果ての村ノルンとノクトガルドの絵（`assets/maps/norn.png`・`noctgard.png`）：保護者が Gemini で作った絵（2026-11-21）。Claude が 320×180 点にちぢめて、色を128色にへらした。
- 湖畔の街リムネとヴォルカマリンの絵（`assets/maps/limne.png`・`volcamarine.png`）：保護者が Gemini で作った絵（2026-11-14）。Claude が 320×180 点にちぢめて、色を128色にへらした（町の絵は横を少しちぢめた）。
- 鉱山の町ボルダとフロストクレストの絵（`assets/maps/borda.png`・`frostcrest.png`）：保護者が Gemini で作った絵（2026-10-27）。Claude が 320×180 点にちぢめて、色を128色にへらした（町の絵は横を少しちぢめた）。
- 拠点（エルム村）とワールドマップ（フォレストヴェール）の絵：保護者が Gemini で作った絵を、Claude が 320×180 点・128色にした（`assets/maps/`、`js/game/mapart.js`、2026-10-18）。建物と場所の押せる位置は、絵に合わせた。
- 日本地図（書庫の日本地図の棚・印刷用の白地図）：Natural Earth の「Admin 1 – States, Provinces」（1:10m、パブリックドメイン。https://www.naturalearthdata.com/）から日本の都道府県のさかいだけを取り出し、Claude がなめらかにした（`tools/make-japan-map.py` → `js/game/japanmap.js`、2026-11-09）。

## 音

**置き場所のルール（2026-10-18 保護者と決定）**：規約で分ける。
- ファイルを配ってもよい素材（CC0・CC-BY など）→ 公開リポジトリの `assets/sound/`。
- ゲームの中で使うのはよいが、ファイル単体の配布が禁止の素材（音楽の卵・DOVA-SYNDROME・魔王魂など）→ **公開リポジトリに置かない**。問題エディタ（editor.html）の「音」からGoogleドライブに置き、ゲームはプレイヤー用の鍵で GAS から受け取る（`sound.js` の FILES に `gas:名前` と書く）。
- ゲームに使うことも禁止、または規約がはっきりしない素材 → 使わない（作者に確かめる）。

- 音を鳴らすしくみ：`js/game/sound.js`（Web Audio）。ファイルは `assets/sound/`。
- **NOT JAM MUSIC PACK 2**（Not Jam、<https://not-jam.itch.io/not-jam-music-pack-2>、CC0 1.0。名前の表示は不要だが、ここに書いておく）。OGG（BGM）と WAV（効果音）を、iPadOS 16 の Safari で鳴らせる mp3 にした（BGM 96kbps・効果音 64kbps モノラル）。
  - BGM：タイトル Lich King Ascendant／エルム村 Lazy River Rally／ワールドマップ Rainy Foothills／知恵の試練 Crystal Caverns／ダンジョン Leading the Charge／ボス Locrian Chipdoom（どれも loopable 版）。
  - 効果音：パックの SFX 22個と、You Died（全滅などのとき）。どの音をどこで鳴らすかは `sound.js` の FILES。
- **魔王城の曲**（`assets/sound/bgm_maou_castle.mp3`。2026-12-14）：保護者が Suno（<https://suno.com/>）で作った曲「Boss Battle Theme」（歌なし）。保護者が「Suno で作ったので公開でよい」として、公開リポジトリに置いた。曲の情報（作った人の名前など）は消し、終わりの無音を切って 128kbps の mp3 にした。ほかの曲より小さかったので、音の大きさをダンジョンの曲に近づけた（2026-12-14、-16.5 → -11.5 LUFS）。魔王城のふつうの階で流れる（ボス戦はボスの曲のまま）。
- **魔王戦の曲**（`assets/sound/bgm_maou_battle.mp3`。2026-12-15）：保護者が Suno で作った曲「Final Boss Theme」（歌なし）。魔王城の曲と同じく公開リポジトリに置いた。曲の情報（作った人の名前・カバーの絵など）は消し、128kbps の mp3 にした。ほかの曲より小さかったので、音の大きさを魔王城の曲に近づけた（-15.9 → -11.9 LUFS）。魔王の階で魔王に会ったとき（闇の王・鏡の王）に流れる（試しの玉座の間も同じ）。
- **魔獣の曲**（`assets/sound/bgm_maou_beast.mp3`。2026-12-15）：保護者が Suno で作った曲「Final Boss Riff」（歌なし）。上と同じように曲の情報を消し、128kbps の mp3 にして、音の大きさを魔王城の曲に近づけた（-16.2 → -11.7 LUFS）。魔獣があらわれた（「魔獣があらわれた！」が出た）あとに流れる。
- **音楽の卵**（<https://ontama-m.com/> 、利用規約 <https://ontama-m.com/ongaku.html> ：ゲームでの使用は無料・表示の義務なし、曲単体での配布・販売は禁止）。ドライブに置いて GAS から渡す（公開リポジトリには入れない）。96kbps の mp3 にして取りこむ。
  - タイトル（izanai.mp3。保護者が選んだ同じサイトの曲。日本語の曲名は未確認）、エルム村「道なりに」（michinarini.mp3、RPG の街・村・日常）、フォレストヴェールのワールドマップ（boukensyanoayumi.mp3。保護者が選んだ同じサイトの曲）。受け取れないとき（鍵を入れる前など）は、NOT JAM の Lich King Ascendant・Lazy River Rally・Rainy Foothills を代わりに鳴らす。
