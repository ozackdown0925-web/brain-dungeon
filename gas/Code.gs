// Brain Dungeon / 毎日4問ドリル：データの窓口（Apps Script）
// ・問題は「問題」シート、画像はGoogleドライブの「毎日4問ドリル 画像」フォルダに置く
// ・解いた結果は「記録」シートに1問1行で保存する
// ・GitHub Pages の画面からは fetch で呼ぶ（下の「fetch 用の窓口」）。
//   POST は Content-Type: text/plain、中身は JSON 文字列 { key, action, ... }。GET ?action=…&key=… でも読める。
//   プレイヤー用の鍵（PLAYER_KEYS、プレイヤーごとに1つ）：check・drillQuestions・image・history・saveAnswer・shelfQuestions・shelfHistory・saveShelfAnswer
//     鍵からプレイヤー（child／parent）を決め、そのプレイヤーの記録だけを読み書きする。画面からは player を送らせない。
//     例外：childHistory は、どちらの鍵でも子どもの記録を返す（保護者の iPad で子どもの正解率を見るため。2026-10-29）。
//     childShelfHistory も同じく、どちらの鍵でも子どもの書庫の記録を返す（保護者画面の「書庫の結果」。2026-11-16）。
//     childChecks・saveChildCheck（2026-12-21）：保護者画面の「いっしょに見てほしい問い」に、保護者がつけた「説明できた・できない」。
//       どちらの鍵でも読める。書くときは保護者の暗証番号もいっしょに送り、GAS で確かめる（子どもの iPad の保護者画面からも使うため）。
//   管理用の鍵（EXPORT_KEY）：上のすべて＋ questions・saveQuestion・deleteQuestion・uploadImage・export・shelfExport
// ・Claude 用：記録の書き出し（?action=export）、問題の書き出し（?action=questions）、問題の取りこみ（POST action=import）
//   いずれも管理用の鍵が必要。成績管理フォルダの upload.py・mark_misses.py が使うので形を変えない。
//   export は子ども（child）の記録だけを返す。&player=parent でそのプレイヤー、&player=all で全員分（各行に player が付く）。
// ・画面は配らない（GAS が配っていた旧画面「毎日4問ドリル」と google.script.run 用の関数は 2026-10-27 に消した。
//   鍵なしで問題・答え・記録が見えてしまうため）。URL だけを開いても { error } が返るだけ。
// ・ゲーム（Brain Dungeon）のセーブ・冒険の記録・保護者の暗証番号（段階G-1）：
//   セーブは「セーブ」シートにプレイヤーごとに1行（大きいときは右の列へ分けて入れる）。区切りごとの控えは「セーブの控え」シートに最近の10回分。
//   冒険の記録は「冒険の記録」シートに1回1行。保護者の暗証番号は固定で、スプレッドシートのメニューから1回入れる。
//   スクリプトプロパティに、そのままではなく「ハッシュ」（元にもどせない形）で置く。番号はこのファイルには書かない（公開されるため）。
// ・取りこみ専用の鍵（IMPORT_KEY、2026-12-07）：PC の 取りこみ.bat を使わずに、クラウドの Claude から問題を取りこむ。
//   できるのは import・testMiss・questions だけ。くわしくは下の「取りこみ専用の鍵」の節。
// ・書庫の「知識の棚」（2026-11-04）：塾のプリント（確認テストなど）の一問一答を、覚えるまで間をあけて出す。
//   問題は同じ「問題」シートに入れ、データの kind を 'shelf' にする。知恵の試練（drillQuestions）には出さず、shelfQuestions で渡す。
//   答えは「書庫の記録」シートに1問1行（知恵の試練の「記録」シートとは分ける。試練の何回目かの数え方や、成績の書き出しを変えないため）。

const RECORD_SHEET = '記録';
const RECORD_HEADERS = ['日付', '教科', '問題ID', '単元', '答え', '正誤', '復習', '時刻', 'メモ', '詳細', 'プレイヤー'];
const PLAYERS = ['child', 'parent'];   // 記録の「プレイヤー」列が空の行は child とみなす
const DEFAULT_PLAYER = 'child';
const QUESTION_SHEET = '問題';
const SHELF_RECORD_SHEET = '書庫の記録';
const SHELF_RECORD_HEADERS = ['日付', '教科', '問題ID', '答え', '正誤', '自分で○×', '時刻', 'プレイヤー', '詳細'];
const QUESTION_HEADERS = ['ID', '有効', '教科', '単元', '出典', '更新日時', 'データ'];
const SUBJECTS = ['math', 'japanese', 'science', 'social'];
const IMAGE_FOLDER_NAME = '毎日4問ドリル 画像';
const SOUND_FOLDER_NAME = 'Brain Dungeon の音（配布禁止の素材）';
// ゲーム（段階G-1）
const SAVE_SHEET = 'セーブ';
const SAVE_HEADERS = ['プレイヤー', '保存日時', '版', '大きさ', 'データ（右の列へ続く）'];
// Brain Dungeon2（続編）のセーブ（2027-01-01）：プレイヤーごとに3つの枠。行の名前は「プレイヤー#枠の番号」（child#1 など）
const BD2_SAVE_SHEET = 'BD2セーブ';
const BD2_SLOTS = 3;
const CHECKPOINT_SHEET = 'セーブの控え';
const CHECKPOINT_HEADERS = ['ID', '日時', 'プレイヤー', '区切り', 'まとめ', '大きさ', 'データ（右の列へ続く）'];
const CHECKPOINT_MAX = 10;          // プレイヤーごとに残す控えの数
const ADVENTURE_SHEET = '冒険の記録';
const ADVENTURE_HEADERS = ['日付', '時刻', 'プレイヤー', '終わり方', '階', '正解数', '正解した教科', 'くわしく'];
const ADVENTURE_KINDS = ['clear', 'timeout', 'wipe', 'quit', 'rest'];
const CHUNK = 40000;                // 1つのセルに入れる文字数（セルは5万文字まで）
const SAVE_MAX = 800000;            // セーブの大きさの上限（文字数）
const PIN_FAIL_MAX = 5;             // 暗証番号を続けてまちがえられる回数
const PIN_LOCK_SECONDS = 600;       // まちがえすぎたら、この秒数だけ受けつけない

// 最初に1回（と、このファイルを更新したあとに1回）実行する
function setup() {
  const props = PropertiesService.getScriptProperties();
  getRecordSheet_();
  getQuestionSheet_();
  getSheet_(SHELF_RECORD_SHEET, SHELF_RECORD_HEADERS);
  getSheet_(SAVE_SHEET, SAVE_HEADERS);
  getSheet_(CHECKPOINT_SHEET, CHECKPOINT_HEADERS);
  getSheet_(ADVENTURE_SHEET, ADVENTURE_HEADERS);
  let key = props.getProperty('EXPORT_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('EXPORT_KEY', key);
  }
  const playerKeys = getPlayerKeys_();
  if (!playerKeys.child && props.getProperty('PLAYER_KEY')) playerKeys.child = props.getProperty('PLAYER_KEY'); // 前の版で作った鍵
  PLAYERS.forEach(name => {
    if (!playerKeys[name]) playerKeys[name] = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  });
  props.setProperty('PLAYER_KEYS', JSON.stringify(playerKeys));
  const folder = getImageFolder_();
  Logger.log('管理用の鍵：' + key);
  PLAYERS.forEach(name => Logger.log('プレイヤー用の鍵（' + name + '）：' + playerKeys[name]));
  Logger.log('画像フォルダ：' + folder.getName() + '（' + folder.getId() + '）');
}

// ---------- GET の窓口 ----------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'export') {
    if (!isKey_(p.key)) return json_({ error: 'forbidden' });
    return json_({ records: readRecords_(p.player || DEFAULT_PLAYER) });
  }
  if (p.action === 'questions') {
    if (!isKey_(p.key)) return json_({ error: 'forbidden' });
    return json_({ questions: readQuestions_(false) });
  }
  if (p.action) return json_(READ_ACTIONS.indexOf(p.action) >= 0 ? api_(p.action, p) : { error: 'unknown action' });
  return json_({ error: 'forbidden' });   // 画面は配らない（旧画面は 2026-10-27 に消した）
}

// Claude からの問題の取りこみ
// body: { key, action: 'import', questions: [...], images: { 名前: { data: base64, mime } } }
// 問題の images / explainImages に 'img:名前' と書くと、取りこんだ画像のIDに置きかわる
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'bad json' }); }
  if (isImportKey_(body.key)) return json_(importApi_(body.action, body));   // 取りこみ専用の鍵（2026-12-07）
  if (body.action === 'testMiss' && isKey_(body.key)) return json_(importApi_(body.action, body));
  if (body.action !== 'import') return json_(api_(body.action, body));
  if (!isKey_(body.key)) return json_({ error: 'forbidden' });
  return json_(importBody_(body));
}

// 問題の取りこみの中身（doPost の import と、ドライブの「取りこみ待ち」フォルダの両方で使う）
function importBody_(body) {
  const folder = getImageFolder_();
  const ids = {};
  const imgs = body.images || {};
  Object.keys(imgs).forEach(name => {
    const blob = Utilities.newBlob(Utilities.base64Decode(imgs[name].data), imgs[name].mime || 'image/png', name);
    ids[name] = folder.createFile(blob).getId();
  });
  const swap = list => (list || []).map(v => (typeof v === 'string' && v.indexOf('img:') === 0) ? (ids[v.slice(4)] || '') : v).filter(Boolean);
  let n = 0;
  (body.questions || []).forEach(q => {
    q.images = swap(q.images);
    q.explainImages = swap(q.explainImages);
    (q.parts || []).forEach(pt => { pt.images = swap(pt.images); });
    writeQuestion_(q, !!body.overwrite);
    n++;
  });
  return { ok: true, questions: n, images: Object.keys(ids).length };
}

// ---------- fetch 用の窓口（GitHub Pages の画面から呼ばれる） ----------
// 応答は { ok: true, ... } か { error: 'メッセージ' }。鍵がちがうときは error: 'forbidden'。
const READ_ACTIONS = ['check', 'drillQuestions', 'image', 'history'];   // GET でも使えるもの（セーブ・暗証番号は POST だけ）
const PLAYER_ACTIONS = {
  check: function (p, role, player) { return { role: role, player: player }; },
  drillQuestions: function () { return { questions: readQuestions_(true).filter(q => !isShelf_(q)) }; },
  // 書庫の知識の棚（2026-11-04）：棚の問題と、そのプレイヤーの棚の記録
  shelfQuestions: function () { return { questions: readQuestions_(true).filter(isShelf_) }; },
  shelfHistory: function (p, role, player) { return { records: readShelfRecords_(player), player: player }; },
  saveShelfAnswer: function (p, role, player) { saveShelfAnswer_(p.record, player); return {}; },
  image: function (p) { return { src: getImage_(String(p.id || '')) }; },
  history: function (p, role, player) { return { records: readRecords_(player), player: player }; },
  // 子どもの記録（保護者画面の正解率のグラフ用。2026-10-29）：子ども・保護者どちらの鍵でも、子どもの記録だけを返す
  childHistory: function () { return { records: readRecords_(DEFAULT_PLAYER) }; },
  // 子どもの書庫の記録（保護者画面の「書庫の結果」用。2026-11-16）：どちらの鍵でも、子どもの記録だけ
  childShelfHistory: function () { return { records: readShelfRecords_(DEFAULT_PLAYER) }; },
  // 保護者のチェック（2026-12-21）：子どもの試練の問いに、保護者が「説明できた・できない」をつける
  childChecks: function () { return { checks: readChecks_() }; },
  saveChildCheck: function (p) {
    const r = pinCheck_(String(p.pin || ''));
    if (!r.match) throw new Error(r.locked ? 'pin locked' : 'pin');
    saveCheck_(p.check); return {};
  },
  saveAnswer: function (p, role, player) { saveAnswer_(p.record, player); return {}; },
  // ゲーム（段階G-1）
  // セーブの枠（2026-10-29）：保護者は slot='debug' で「デバッグ用」の枠を使える。ふだん（slot なし）は「対戦用」
  loadGame: function (p, role, player) { return loadGame_(saveOwner_(player, p)); },
  saveGame: function (p, role, player) { return saveGame_(saveOwner_(player, p), p); },
  checkpoints: function (p, role, player) { return { checkpoints: listCheckpoints_(saveOwner_(player, p)) }; },
  loadCheckpoint: function (p, role, player) { return { data: loadCheckpoint_(saveOwner_(player, p), String(p.id || '')) }; },
  saveSlots: function (p, role, player) { return saveSlots_(player); },
  moveSaveToDebug: function (p, role, player) { return moveSaveToDebug_(player); },
  copySaveToDebug: function (p, role, player) { return copySaveToDebug_(player, String(p.from || '')); },
  // Brain Dungeon2 のセーブ（2027-01-01）：1人3つの枠。デバッグ用（mode: 'debug'）のセーブは保護者の鍵だけ
  bd2Slots: function (p, role, player) { return { slots: bd2Slots_(player), player: player }; },
  bd2Save: function (p, role, player) { return bd2Save_(player, p); },
  // 闘技場（2026-10-30）：相手のパーティ（子ども→保護者の対戦用、保護者→子ども）。3人の仲間だけを返す
  rivalParty: function (p, role, player) { return rivalParty_(player); },
  logAdventure: function (p, role, player) { logAdventure_(player, p.entry); return {}; },
  adventures: function (p, role, player) { return { adventures: readAdventures_(player) }; },
  pinStatus: function () { return pinStatus_(); },
  pinCheck: function (p) { return pinCheck_(String(p.pin || '')); },
  // 音（配布が禁止されている素材は、公開リポジトリに置かずにここから渡す。2026-10-18）
  sound: function (p) { return getSound_(String(p.name || '')); },
};
const ADMIN_ACTIONS = {
  questions: function () { return { questions: readQuestions_(false) }; },
  saveQuestion: function (p) { return { question: adminSaveQuestion_(p.key, p.question) }; },
  deleteQuestion: function (p) { adminDeleteQuestion_(p.key, String(p.id || '')); return {}; },
  uploadImage: function (p) { return { id: adminUploadImage_(p.key, p.dataUrl, p.name) }; },
  export: function (p) { return { records: readRecords_(p.player || DEFAULT_PLAYER) }; },
  shelfExport: function (p) { return { records: readShelfRecords_(p.player || DEFAULT_PLAYER) }; },
  checkExport: function () { return { checks: readChecks_() }; },
  sounds: function () { return { sounds: listSounds_() }; },
  uploadSound: function (p) { return uploadSound_(String(p.name || ''), p.dataUrl); },
  deleteSound: function (p) { deleteSound_(String(p.name || '')); return {}; },
};

function api_(action, p) {
  // プレイヤーは鍵で決める。管理用の鍵のときは player を指定できる（なければ child）
  const admin = isKey_(p.key);
  const role = admin ? 'admin' : (playerOfKey_(p.key) ? 'player' : '');
  if (!role) return { error: 'forbidden' };
  const player = admin ? (PLAYERS.indexOf(p.player) >= 0 ? p.player : DEFAULT_PLAYER) : playerOfKey_(p.key);
  const fn = PLAYER_ACTIONS[action] || (role === 'admin' ? ADMIN_ACTIONS[action] : null);
  if (!fn) return { error: ADMIN_ACTIONS[action] ? 'forbidden' : 'unknown action' };
  try {
    const out = fn(p, role, player);
    out.ok = true;
    return out;
  } catch (err) {
    return { error: String(err && err.message ? err.message : err) };
  }
}

// ---------- 問題の画像・答えの保存（窓口から呼ばれる。名前の最後の _ は、外から直接呼べない印） ----------
function getImage_(id) {
  const folder = getImageFolder_();
  const file = DriveApp.getFileById(id);
  const parents = file.getParents();
  let ok = false;
  while (parents.hasNext()) if (parents.next().getId() === folder.getId()) ok = true;
  if (!ok) throw new Error('not allowed');
  const blob = file.getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

function saveAnswer_(rec, player) {
  if (PLAYERS.indexOf(player) < 0) player = DEFAULT_PLAYER;
  if (!rec || typeof rec !== 'object') throw new Error('bad record');
  const date = String(rec.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad date');
  if (SUBJECTS.indexOf(rec.subject) < 0) throw new Error('bad subject');
  const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
  const row = [
    date, rec.subject, clip(rec.qid, 40), clip(rec.unit, 60), clip(rec.input, 300),
    rec.correct ? '○' : '×', rec.review ? '復習' : '', clip(rec.answeredAt, 40), clip(rec.note, 200),
    clip(JSON.stringify(rec.parts || []), 5000), player,
  ];
  withLock_(() => {
    const sheet = getRecordSheet_();
    const r = sheet.getLastRow() + 1;
    sheet.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  });
  return true;
}

// 書庫の知識の棚の答え：1問1行。rec：{ date, subject, qid, input, correct, self（自分で○×をつけた）, answeredAt, parts }
function saveShelfAnswer_(rec, player) {
  if (PLAYERS.indexOf(player) < 0) player = DEFAULT_PLAYER;
  if (!rec || typeof rec !== 'object') throw new Error('bad record');
  const date = String(rec.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad date');
  if (SUBJECTS.indexOf(rec.subject) < 0) throw new Error('bad subject');
  const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
  const row = [
    date, rec.subject, clip(rec.qid, 40), clip(rec.input, 300), rec.correct ? '○' : '×', rec.self ? '○' : '',
    clip(rec.answeredAt, 40), player, clip(JSON.stringify(rec.parts || []), 5000),
  ];
  withLock_(() => {
    const sheet = getSheet_(SHELF_RECORD_SHEET, SHELF_RECORD_HEADERS);
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  });
  return true;
}
function readShelfRecords_(player) {
  const sheet = getSheet_(SHELF_RECORD_SHEET, SHELF_RECORD_HEADERS);
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  const all = player === 'all';
  return sheet.getRange(2, 1, n, SHELF_RECORD_HEADERS.length).getDisplayValues()
    .filter(r => r[0] && r[1] && (all || r[7] === player))
    .map(r => {
      let parts = [];
      try { parts = r[8] ? JSON.parse(r[8]) : []; } catch (err) { parts = []; }
      const rec = { date: r[0], subject: r[1], qid: r[2], input: r[3], correct: r[4] === '○', self: r[5] === '○', answeredAt: r[6], parts: parts };
      if (all) rec.player = r[7];
      return rec;
    });
}
// 保護者のチェック（2026-12-21）：「親のチェック」シートに1回1行。
// check：{ qid, subject, date（いっしょに見た問いの記録の日付）, result（'ok'＝説明できた・'ng'＝説明できない）, reasons（選ばれた理由）, note }
const CHECK_SHEET = '親のチェック';
const CHECK_HEADERS = ['問題ID', '教科', '記録の日付', '結果', '理由', 'チェックした日時', 'メモ'];
function saveCheck_(c) {
  if (!c || typeof c !== 'object') throw new Error('bad check');
  const date = String(c.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad date');
  if (['ok', 'ng'].indexOf(c.result) < 0) throw new Error('bad result');
  if (SUBJECTS.indexOf(c.subject) < 0) throw new Error('bad subject');
  const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
  const row = [clip(c.qid, 40), c.subject, date, c.result === 'ok' ? '説明できた' : '説明できない', clip(c.reasons, 200), nowStr_(), clip(c.note, 300)];
  withLock_(() => {
    const sheet = getSheet_(CHECK_SHEET, CHECK_HEADERS);
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  });
  return true;
}
function readChecks_() {
  const sheet = getSheet_(CHECK_SHEET, CHECK_HEADERS);
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  return sheet.getRange(2, 1, n, CHECK_HEADERS.length).getDisplayValues()
    .filter(r => r[0] && r[2])
    .map(r => ({ qid: r[0], subject: r[1], date: r[2], result: r[3] === '説明できた' ? 'ok' : 'ng', reasons: r[4], checkedAt: r[5], note: r[6] }));
}

// 書庫の知識の棚の問題か（データの kind が 'shelf'）
function isShelf_(q) { return !!q && q.kind === 'shelf'; }

// ---------- 問題の追加・修正・削除（窓口から呼ばれる。管理用の鍵が必要） ----------
function adminSaveQuestion_(key, q) {
  mustKey_(key);
  if (!q || !q.id) throw new Error('IDがありません');
  if (SUBJECTS.indexOf(q.subject) < 0) throw new Error('教科を選んでください');
  writeQuestion_(q, true);
  return readQuestionById_(q.id);
}

function adminDeleteQuestion_(key, id) {
  mustKey_(key);
  withLock_(() => {
    const sheet = getQuestionSheet_();
    const row = findQuestionRow_(sheet, id);
    if (row) sheet.deleteRow(row);
  });
  return true;
}

function adminUploadImage_(key, dataUrl, name) {
  mustKey_(key);
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
  if (!m) throw new Error('画像を読みこめませんでした');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name || 'image');
  return getImageFolder_().createFile(blob).getId();
}

// ---------- ゲーム（段階G-1） ----------
// セーブの枠（2026-10-29 保護者の希望）：保護者だけ、セーブを2つ持てる。
//   「対戦用」＝ふだんの枠（行の名前 parent）。子どもと同じ決まりで進め、子どもが闘技場で戦う相手になる。
//   「デバッグ用」＝ slot='debug'（行の名前 parent#debug）。先へ進めて確かめる用。「セーブ」「セーブの控え」シートで使う。
const DEBUG_SUFFIX = '#debug';
function saveOwner_(player, p) {
  return player === 'parent' && p && p.slot === 'debug' ? player + DEBUG_SUFFIX : player;
}
// 枠ごとに、セーブがあるか・保存日時
function saveSlots_(player) {
  const sheet = getSheet_(SAVE_SHEET, SAVE_HEADERS);
  const one = name => {
    const row = findRow_(sheet, 1, name);
    if (!row) return { exists: false, savedAt: '' };
    return { exists: true, savedAt: sheet.getRange(row, 2).getDisplayValue() };
  };
  const out = { main: one(player) };
  if (player === 'parent') out.debug = one(player + DEBUG_SUFFIX);
  return out;
}
// 闘技場の相手：子どもには保護者の「対戦用」、保護者には子どものパーティ。セーブのうち仲間（party）だけを返す
function rivalParty_(player) {
  const other = player === 'parent' ? 'child' : 'parent';
  const r = loadGame_(other);
  if (!r.data) return { party: null, savedAt: '' };
  let g = null;
  try { g = JSON.parse(r.data); } catch (err) { g = null; }
  if (!g || !Array.isArray(g.party)) return { party: null, savedAt: '' };
  return { party: g.party, savedAt: r.savedAt, who: other };
}
// 今の保護者のセーブ（と控え）を「デバッグ用」に移す。対戦用は空になる（ゲームはキャラクリから）。デバッグ用がもうあれば移さない
function moveSaveToDebug_(player) {
  if (player !== 'parent') throw new Error('parent only');
  return withLock_(() => {
    const sheet = getSheet_(SAVE_SHEET, SAVE_HEADERS);
    if (findRow_(sheet, 1, player + DEBUG_SUFFIX)) throw new Error('debug save exists');
    const row = findRow_(sheet, 1, player);
    if (!row) return { moved: false };
    sheet.getRange(row, 1).setNumberFormat('@').setValue(player + DEBUG_SUFFIX);
    const cp = getSheet_(CHECKPOINT_SHEET, CHECKPOINT_HEADERS);
    const n = cp.getLastRow() - 1;
    if (n > 0) {
      const who = cp.getRange(2, 3, n, 1).getDisplayValues();
      for (let i = 0; i < who.length; i++) if (who[i][0] === player) who[i][0] = player + DEBUG_SUFFIX;
      cp.getRange(2, 3, n, 1).setNumberFormat('@').setValues(who);
    }
    return { moved: true };
  });
}
// 今のセーブを「デバッグ用」にコピーする（2026-11-09 保護者の希望）。from：'main'＝保護者の対戦用、'child'＝子どものセーブ。
// コピーもとは変えない。デバッグ用にセーブがあれば、上書きする前に「セーブの控え」に残す（保護者画面のセーブの復元でもどせる）
function copySaveToDebug_(player, from) {
  if (player !== 'parent') throw new Error('parent only');
  const src = from === 'child' ? DEFAULT_PLAYER : from === 'main' ? player : '';
  if (!src) throw new Error('bad from');
  const data = loadGame_(src).data;
  if (!data) throw new Error('no save');
  const debug = player + DEBUG_SUFFIX;
  const before = loadGame_(debug);
  if (before.data) withLock_(() => addCheckpoint_(debug, 'コピーする前', '', before.data, nowStr_()));
  const label = from === 'child' ? '子どものセーブからコピー' : '対戦用からコピー';
  return saveGame_(debug, { data: data, force: true, checkpoint: label, summary: '' });
}
// ---------- Brain Dungeon2 のセーブ（2027-01-01） ----------
// 3つの枠の中身をまとめて返す（タイトルの一覧で使う。data は JSON の文字列のまま）
function bd2Slots_(player) {
  const sheet = getSheet_(BD2_SAVE_SHEET, SAVE_HEADERS);
  const out = [];
  for (let n = 1; n <= BD2_SLOTS; n++) {
    const row = findRow_(sheet, 1, player + '#' + n);
    if (!row) { out.push({ n: n, data: null, savedAt: '', rev: 0 }); continue; }
    const r = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
    out.push({ n: n, data: unchunk_(r.slice(4)) || null, savedAt: r[1], rev: Number(r[2]) || 0 });
  }
  return out;
}
// p：{ n（枠 1〜3）, data（JSON の文字列）, base（画面が持っている版。ちがえば上書きしない）, force }
function bd2Save_(player, p) {
  const n = Number(p.n);
  if (!(n >= 1 && n <= BD2_SLOTS && Math.floor(n) === n)) throw new Error('bad slot');
  const data = p.data;
  if (typeof data !== 'string' || !data) throw new Error('bad save');
  if (data.length > SAVE_MAX) throw new Error('save too large');
  let g;
  try { g = JSON.parse(data); } catch (err) { throw new Error('bad save'); }
  if (!g || typeof g !== 'object' || !g.ver || !Array.isArray(g.party)) throw new Error('bad save');
  if (g.mode === 'debug' && player !== 'parent') throw new Error('debug is parent only');
  const name = player + '#' + n;
  return withLock_(() => {
    const sheet = getSheet_(BD2_SAVE_SHEET, SAVE_HEADERS);
    let row = findRow_(sheet, 1, name);
    const cur = row ? Number(sheet.getRange(row, 3).getValue()) || 0 : 0;
    if (p.base != null && !p.force && Number(p.base) !== cur) {
      return { conflict: true, rev: cur, savedAt: row ? sheet.getRange(row, 2).getDisplayValue() : '' };
    }
    const rev = cur + 1;
    const at = nowStr_();
    const parts = chunks_(data);
    if (!row) row = sheet.getLastRow() + 1;
    const width = Math.max(sheet.getLastColumn(), 4 + parts.length);
    const values = [name, at, String(rev), String(data.length)].concat(parts);
    while (values.length < width) values.push('');
    sheet.getRange(row, 1, 1, width).setNumberFormat('@').setValues([values]);
    return { rev: rev, savedAt: at };
  });
}

// セーブ：プレイヤーごとに1行。返す data は JSON の文字列のまま（画面で読む）
function loadGame_(player) {
  const sheet = getSheet_(SAVE_SHEET, SAVE_HEADERS);
  const row = findRow_(sheet, 1, player);
  if (!row) return { data: null, savedAt: '', rev: 0 };
  const width = sheet.getLastColumn();
  const r = sheet.getRange(row, 1, 1, width).getDisplayValues()[0];
  return { data: unchunk_(r.slice(4)) || null, savedAt: r[1], rev: Number(r[2]) || 0 };
}

// p：{ data（JSON の文字列）, base（画面が持っている版。ちがえば上書きしない）, force, checkpoint（区切りの名前。あれば控えにも残す）, summary }
function saveGame_(player, p) {
  const data = checkGameData_(p.data);
  return withLock_(() => {
    const sheet = getSheet_(SAVE_SHEET, SAVE_HEADERS);
    let row = findRow_(sheet, 1, player);
    const cur = row ? Number(sheet.getRange(row, 3).getValue()) || 0 : 0;
    // 別の端末（や古い画面）が先に保存していたら、上書きしないで知らせる
    if (p.base != null && !p.force && Number(p.base) !== cur) {
      return { conflict: true, rev: cur, savedAt: row ? sheet.getRange(row, 2).getDisplayValue() : '' };
    }
    const rev = cur + 1;
    const at = nowStr_();
    const parts = chunks_(data);
    if (!row) row = sheet.getLastRow() + 1;
    const width = Math.max(sheet.getLastColumn(), 4 + parts.length);
    const values = [player, at, String(rev), String(data.length)].concat(parts);
    while (values.length < width) values.push('');
    sheet.getRange(row, 1, 1, width).setNumberFormat('@').setValues([values]);
    if (p.checkpoint) addCheckpoint_(player, String(p.checkpoint).slice(0, 40), String(p.summary || '').slice(0, 200), data, at);
    return { rev: rev, savedAt: at };
  });
}

// ゲームのセーブとして読めるか確かめる（こわれたものや大きすぎるものは入れない）
function checkGameData_(data) {
  if (typeof data !== 'string' || !data) throw new Error('bad save');
  if (data.length > SAVE_MAX) throw new Error('save too large');
  let g;
  try { g = JSON.parse(data); } catch (err) { throw new Error('bad save'); }
  if (!g || typeof g !== 'object' || !Array.isArray(g.party)) throw new Error('bad save');
  return data;
}

// 区切りごとの控え（最近の CHECKPOINT_MAX 回分）
function addCheckpoint_(player, label, summary, data, at) {
  const sheet = getSheet_(CHECKPOINT_SHEET, CHECKPOINT_HEADERS);
  const parts = chunks_(data);
  const id = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  const values = [id, at, player, label, summary, String(data.length)].concat(parts);
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, values.length).setNumberFormat('@').setValues([values]);
  // 古いものを消す（上の行ほど古い）
  const n = sheet.getLastRow() - 1;
  const who = sheet.getRange(2, 3, n, 1).getDisplayValues();
  const mine = [];
  for (let i = 0; i < who.length; i++) if (who[i][0] === player) mine.push(i + 2);
  for (let k = mine.length - CHECKPOINT_MAX - 1; k >= 0; k--) sheet.deleteRow(mine[k]);
}
function listCheckpoints_(player) {
  const sheet = getSheet_(CHECKPOINT_SHEET, CHECKPOINT_HEADERS);
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  return sheet.getRange(2, 1, n, 6).getDisplayValues()
    .filter(r => r[2] === player)
    .map(r => ({ id: r[0], at: r[1], label: r[3], summary: r[4], size: Number(r[5]) || 0 }))
    .reverse();   // 新しい順
}
function loadCheckpoint_(player, id) {
  const sheet = getSheet_(CHECKPOINT_SHEET, CHECKPOINT_HEADERS);
  const row = findRow_(sheet, 1, id);
  if (!row) throw new Error('not found');
  const r = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  if (r[2] !== player) throw new Error('not found');
  return unchunk_(r.slice(6));
}

// 冒険の記録：1回1行。entry：{ date, kind, floor, correct, subjects, note }
function logAdventure_(player, entry) {
  if (!entry || typeof entry !== 'object') throw new Error('bad entry');
  const date = String(entry.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad date');
  if (ADVENTURE_KINDS.indexOf(entry.kind) < 0) throw new Error('bad kind');
  const subjects = (Array.isArray(entry.subjects) ? entry.subjects : []).filter(s => SUBJECTS.indexOf(s) >= 0);
  const row = [date, Utilities.formatDate(new Date(), 'Asia/Tokyo', 'HH:mm'), player, entry.kind,
    String(Math.max(0, Math.min(99, Number(entry.floor) || 0))), String(Math.max(0, Math.min(4, Number(entry.correct) || 0))),
    subjects.join(','), String(entry.note == null ? '' : entry.note).slice(0, 300)];
  withLock_(() => {
    const sheet = getSheet_(ADVENTURE_SHEET, ADVENTURE_HEADERS);
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  });
}
function readAdventures_(player) {
  const sheet = getSheet_(ADVENTURE_SHEET, ADVENTURE_HEADERS);
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  const all = player === 'all';
  return sheet.getRange(2, 1, n, ADVENTURE_HEADERS.length).getDisplayValues()
    .filter(r => r[0] && (all || r[2] === player))
    .map(r => {
      const a = { date: r[0], time: r[1], kind: r[3], floor: Number(r[4]) || 0, correct: Number(r[5]) || 0,
        subjects: r[6] ? r[6].split(',') : [], note: r[7] };
      if (all) a.player = r[2];
      return a;
    });
}

// ---------- 保護者の暗証番号（4けた。子どもの iPad でも保護者の端末でも同じ番号） ----------
// 番号はそのまま置かず、ハッシュにして PARENT_PIN に置く。続けて5回まちがえると10分受けつけない。
function pinStatus_() {
  return { set: !!PropertiesService.getScriptProperties().getProperty('PARENT_PIN'), locked: pinLocked_() };
}
function pinCheck_(pin) {
  const locked = pinLocked_();
  if (locked) return { match: false, locked: locked };
  const saved = PropertiesService.getScriptProperties().getProperty('PARENT_PIN');
  if (!saved) return { match: false, notSet: true, locked: 0 };
  const match = /^[0-9]{4}$/.test(pin) && pinHash_(pin) === saved;
  pinCount_(match);
  return { match: match, locked: pinLocked_() };
}
// 番号は固定（2026-10-17 決定）。画面からは決めたり変えたりできない。
// 入れるとき・入れかえるとき：スプレッドシートの上のメニュー「Brain Dungeon」→「保護者の暗証番号を入れる」。
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Brain Dungeon')
    .addItem('保護者の暗証番号を入れる', 'enterParentPin')
    .addToUi();
}
function enterParentPin() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt('保護者の暗証番号', '4けたの数字を入れてください（ゲームの保護者画面で使う番号）。', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const pin = String(res.getResponseText() || '').trim();
  if (!/^[0-9]{4}$/.test(pin)) { ui.alert('4けたの数字にしてください。もう一度メニューから入れてください。'); return; }
  savePin_(pin);
  ui.alert('暗証番号を入れました。');
}
function savePin_(pin) {
  PropertiesService.getScriptProperties().setProperty('PARENT_PIN', pinHash_(pin));
  const cache = CacheService.getScriptCache();
  cache.remove('PIN_FAIL'); cache.remove('PIN_LOCK');
}
function pinHash_(pin) {
  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty('PIN_SALT');
  if (!salt) { salt = Utilities.getUuid(); props.setProperty('PIN_SALT', salt); }
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}
// まちがえた回数（CacheService に PIN_LOCK_SECONDS のあいだ覚える）
function pinCount_(ok) {
  const cache = CacheService.getScriptCache();
  if (ok) { cache.remove('PIN_FAIL'); return; }
  const n = (Number(cache.get('PIN_FAIL')) || 0) + 1;
  cache.put('PIN_FAIL', String(n), PIN_LOCK_SECONDS);
  if (n >= PIN_FAIL_MAX) cache.put('PIN_LOCK', String(Date.now() + PIN_LOCK_SECONDS * 1000), PIN_LOCK_SECONDS);
}
// 受けつけない残りの秒数（0 なら受けつける）
function pinLocked_() {
  const until = Number(CacheService.getScriptCache().get('PIN_LOCK')) || 0;
  const left = Math.ceil((until - Date.now()) / 1000);
  return left > 0 ? left : 0;
}

// ---------- 内部 ----------
function isKey_(k) {
  const key = PropertiesService.getScriptProperties().getProperty('EXPORT_KEY');
  return !!key && k === key;
}
function getPlayerKeys_() {
  let keys = {};
  try { keys = JSON.parse(PropertiesService.getScriptProperties().getProperty('PLAYER_KEYS') || '{}') || {}; } catch (err) { keys = {}; }
  return keys;
}
// 鍵に合うプレイヤーの名前（child／parent）。合わなければ ''
function playerOfKey_(k) {
  if (!k) return '';
  const keys = getPlayerKeys_();
  for (let i = 0; i < PLAYERS.length; i++) if (keys[PLAYERS[i]] && keys[PLAYERS[i]] === k) return PLAYERS[i];
  return '';
}
function mustKey_(k) {
  if (!isKey_(k)) throw new Error('管理用の鍵がちがいます');
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}
// col 列が value の行（見出しの下から探す）。なければ 0
function findRow_(sheet, col, value) {
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return 0;
  const v = sheet.getRange(2, col, n, 1).getDisplayValues();
  for (let i = 0; i < v.length; i++) if (v[i][0] === value) return i + 2;
  return 0;
}
// 長い文字を CHUNK 文字ずつに分ける。どれも「~」で始めて、セルが式（=…）や数として読まれないようにする
function chunks_(s) {
  const out = [];
  for (let i = 0; i < s.length; i += CHUNK) out.push('~' + s.slice(i, i + CHUNK));
  return out;
}
function unchunk_(cells) {
  return cells.filter(c => c).map(c => (c.charAt(0) === '~' ? c.slice(1) : c)).join('');
}
function nowStr_() {
  return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
}

function getRecordSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(RECORD_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(RECORD_SHEET);
    sheet.setFrozenRows(1);
  }
  sheet.getRange(1, 1, 1, RECORD_HEADERS.length).setValues([RECORD_HEADERS]).setFontWeight('bold');
  return sheet;
}

function getQuestionSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(QUESTION_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(QUESTION_SHEET);
    sheet.getRange(1, 1, 1, QUESTION_HEADERS.length).setValues([QUESTION_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('A:G').setNumberFormat('@');
  }
  return sheet;
}

// ---------- 音（段階7。配布が禁止されている素材をドライブに置き、鍵のある端末にだけ渡す） ----------
// 名前は英数字・_・-・. だけ（例：michinarini.mp3）。同じ名前で取りこむと、前のファイルはごみ箱へ
function soundName_(name) {
  if (!/^[A-Za-z0-9_.-]{1,60}$/.test(name)) throw new Error('音の名前は英数字と _ - . だけにしてください');
  return name;
}
function getSoundFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SOUND_FOLDER');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) { /* 消されていたら作り直す */ }
  }
  const folder = DriveApp.createFolder(SOUND_FOLDER_NAME);
  props.setProperty('SOUND_FOLDER', folder.getId());
  return folder;
}
function findSound_(name) {
  const it = getSoundFolder_().getFilesByName(soundName_(name));
  return it.hasNext() ? it.next() : null;
}
function getSound_(name) {
  const file = findSound_(name);
  if (!file) throw new Error('音がありません：' + name);
  const blob = file.getBlob();
  return { name: name, mime: blob.getContentType(), size: file.getSize(), updated: file.getLastUpdated().toISOString(), data: Utilities.base64Encode(blob.getBytes()) };
}
function listSounds_() {
  const out = [];
  const it = getSoundFolder_().getFiles();
  while (it.hasNext()) { const f = it.next(); out.push({ name: f.getName(), size: f.getSize(), updated: f.getLastUpdated().toISOString() }); }
  out.sort((a, b) => a.name < b.name ? -1 : 1);
  return out;
}
function uploadSound_(name, dataUrl) {
  soundName_(name);
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
  if (!m) throw new Error('音のファイルを読みこめませんでした');
  const old = findSound_(name);
  if (old) old.setTrashed(true);
  const file = getSoundFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name));
  return { name: name, size: file.getSize() };
}
function deleteSound_(name) {
  const file = findSound_(name);
  if (file) file.setTrashed(true);
}

function getImageFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('IMAGE_FOLDER');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) { /* 消されていたら作り直す */ }
  }
  const folder = DriveApp.createFolder(IMAGE_FOLDER_NAME);
  props.setProperty('IMAGE_FOLDER', folder.getId());
  return folder;
}

// player：そのプレイヤーの記録だけ返す。'all' なら全員分（各行に player を付ける）
function readRecords_(player) {
  const sheet = getRecordSheet_();
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  const all = player === 'all';
  return sheet.getRange(2, 1, n, RECORD_HEADERS.length).getDisplayValues()
    .filter(r => r[0] && r[1] && (all || (r[10] || DEFAULT_PLAYER) === player))
    .map(r => {
      let parts = [];
      try { parts = r[9] ? JSON.parse(r[9]) : []; } catch (err) { parts = []; }
      const rec = {
        date: r[0], subject: r[1], qid: r[2], unit: r[3], input: r[4],
        correct: r[5] === '○', review: r[6] === '復習', answeredAt: r[7], note: r[8], parts: parts,
      };
      if (all) rec.player = r[10] || DEFAULT_PLAYER;
      return rec;
    });
}

function readQuestions_(enabledOnly) {
  const sheet = getQuestionSheet_();
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return [];
  const out = [];
  sheet.getRange(2, 1, n, QUESTION_HEADERS.length).getValues().forEach(r => {
    if (!r[0] || !r[6]) return;
    let q;
    try { q = JSON.parse(r[6]); } catch (err) { return; }
    q.id = String(r[0]);
    q.enabled = r[1] === true || String(r[1]).toUpperCase() === 'TRUE' || r[1] === '○';
    q.updatedAt = String(r[5] || '');
    if (enabledOnly && !q.enabled) return;
    out.push(q);
  });
  return out;
}

function readQuestionById_(id) {
  return readQuestions_(false).filter(q => q.id === id)[0] || null;
}

function findQuestionRow_(sheet, id) {
  const n = sheet.getLastRow() - 1;
  if (n <= 0) return 0;
  const ids = sheet.getRange(2, 1, n, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return 0;
}

function writeQuestion_(q, overwrite) {
  const data = Object.assign({}, q);
  const enabled = data.enabled !== false;
  delete data.enabled; delete data.updatedAt;
  const json = JSON.stringify(data);
  if (json.length > 45000) throw new Error('問題のデータが大きすぎます（' + q.id + '）');
  const row = [q.id, enabled ? '○' : '', q.subject || '', q.unit || '', q.source || '',
    Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), json];
  withLock_(() => {
    const sheet = getQuestionSheet_();
    const at = findQuestionRow_(sheet, q.id);
    if (at && !overwrite) return;
    const r = at || sheet.getLastRow() + 1;
    sheet.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- 取りこみ専用の鍵（2026-12-07） ----------
// PC の 取りこみ.bat を使わずに、クラウドの Claude から問題を取りこむための鍵。スクリプトプロパティ IMPORT_KEY。
// ・できること：import（問題と画像の追加・上書き。upload.py と同じ形）、testMiss（テストでまちがえた印。mark_misses.py のかわり）、
//   questions（問題の一覧。印をつける問題を探すため）。セーブ・暗証番号・音・問題の削除はできない。
//   2026-12-21 から（保護者が決めた）：childRecords・childShelfRecords（子どもの試練・書庫の記録を読む）、checks・saveCheck（親のチェックを読む・書く）。
// ・鍵は setupImportKey を1回実行すると作られ、実行ログに出る。クラウドの環境の設定（環境変数）にだけ置き、
//   コードにもリポジトリにもチャットにも書かない。作り直すと前の鍵は使えなくなる。
// ・成績管理フォルダ（2026-12-08）：fileList・fileGet・filePut で、Drive の成績管理フォルダ（4th_grade）の中だけを読み書きする。
//   フォルダはスクリプトプロパティ SEISEKI_FOLDER（setupSeisekiFolder で決める）。ほかのフォルダには入れない。
//   path はそのフォルダからの相対パス（例 'drill/content/out/c1112.json'、区切りは /）。'..' は使えない。
//   fileList { path } → files: [{ path, size, updated }]（下のフォルダもふくむ。path を書くとその下だけ）
//   fileGet { path } → { path, mime, size, updated, data（base64） }
//   filePut { path, data（base64）か text、mime } → 同じ名前があれば中身を書きかえる（テキストは同じファイルのまま、ほかは古い方をごみ箱へ）
// ・testMiss：{ key, action: 'testMiss', tests: ['c1112', ...], ids: ['c1112-math-1-2', ...] }
//   tests に書いたテスト（問題IDの最初の「-」の前）の問題のうち、ids にあるものに印をつけ、ないものから印を外す。管理用の鍵でも使える。
const IMPORT_ACTIONS = {
  import: function (p) { return importBody_(p); },
  testMiss: function (p) { return applyTestMiss_(p); },
  questions: function () { return { questions: readQuestions_(false) }; },
  // 成績管理フォルダ（2026-12-08）：Drive の成績管理フォルダ1つの中だけを読み書きする
  fileList: function (p) { return { files: seisekiList_(String(p.path || '')) }; },
  fileGet: function (p) { return seisekiGet_(String(p.path || '')); },
  filePut: function (p) { return seisekiPut_(String(p.path || ''), p); },
  // 子どもの記録を読む・保護者のチェックを書く（2026-12-21 保護者が決めた）：週の成績レポートと、
  // 保護者が Claude に「説明できた」と伝えたのを記録するため。子どもの記録だけ（保護者の記録・セーブ・暗証番号はさわれない）
  childRecords: function () { return { records: readRecords_(DEFAULT_PLAYER) }; },
  childShelfRecords: function () { return { records: readShelfRecords_(DEFAULT_PLAYER) }; },
  checks: function () { return { checks: readChecks_() }; },
  saveCheck: function (p) { saveCheck_(p.check); return {}; },
};

// 最初に1回だけ実行する（取りこみ専用の鍵を作り直す）
function setupImportKey() {
  const key = Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('IMPORT_KEY', key);
  Logger.log('取りこみ専用の鍵：' + key + '（クラウドの環境の設定にだけ置く）');
}

function isImportKey_(k) {
  const key = PropertiesService.getScriptProperties().getProperty('IMPORT_KEY');
  return !!key && k === key;
}

// 取りこみ専用の鍵か管理用の鍵で呼ばれた import・testMiss・questions
function importApi_(action, p) {
  const fn = IMPORT_ACTIONS[action];
  if (!fn) return { error: 'forbidden' };
  try {
    const out = fn(p);
    out.ok = true;
    return out;
  } catch (err) {
    return { error: String(err && err.message ? err.message : err) };
  }
}

// テストでまちがえた印（testMiss）をつけ直す。tests のテストの問題だけをさわる
function applyTestMiss_(body) {
  const tests = (body.tests || []).map(String);
  if (!tests.length) throw new Error('tests がありません');
  const want = {};
  (body.ids || []).forEach(id => { want[String(id)] = true; });
  let changed = 0;
  readQuestions_(false).forEach(q => {
    if (tests.indexOf(q.id.split('-')[0]) < 0) return;
    const on = !!want[q.id];
    if (!!q.testMiss === on) return;
    q.testMiss = on;
    writeQuestion_(q, true);
    changed++;
  });
  return { changed: changed };
}

// ---------- 成績管理フォルダ（2026-12-08） ----------
// 成績データ・テストの PDF・問題データなど（PC の 4th_grade と同じもの）を Drive に置き、クラウドの Claude が読み書きする。
// 最初に1回：Drive に 4th_grade フォルダを置いてから setupSeisekiFolder を実行（同じ名前のフォルダが1つだけのとき、それに決める）。
// 別のフォルダにしたいときは、スクリプトプロパティ SEISEKI_FOLDER にそのフォルダの ID を入れる。
const SEISEKI_FOLDER_NAME = '4th_grade';

function setupSeisekiFolder() {
  const it = DriveApp.getFoldersByName(SEISEKI_FOLDER_NAME);
  const found = [];
  while (it.hasNext()) {
    const f = it.next();
    if (!f.isTrashed()) found.push(f);
  }
  if (found.length !== 1) {
    Logger.log('「' + SEISEKI_FOLDER_NAME + '」フォルダが ' + found.length + ' 個あります。1つにするか、スクリプトプロパティ SEISEKI_FOLDER にフォルダの ID を入れてください。');
    found.forEach(f => Logger.log('  ' + f.getId() + '  ' + f.getUrl()));
    return;
  }
  PropertiesService.getScriptProperties().setProperty('SEISEKI_FOLDER', found[0].getId());
  Logger.log('成績管理フォルダ：' + found[0].getUrl());
}

function seisekiRoot_() {
  const id = PropertiesService.getScriptProperties().getProperty('SEISEKI_FOLDER');
  if (!id) throw new Error('成績管理フォルダが決まっていません（setupSeisekiFolder を実行）');
  return DriveApp.getFolderById(id);
}

// 'a/b/c.json' → ['a','b','c.json']。'..'・空の部分・\ は受けつけない
function seisekiParts_(path) {
  const parts = path.replace(/^\/+|\/+$/g, '').split('/');
  if (path.indexOf('\\') >= 0 || parts.some(x => !x || x === '.' || x === '..')) throw new Error('path がおかしい：' + path);
  return parts;
}

function seisekiFolder_(parts, create) {
  let folder = seisekiRoot_();
  parts.forEach(name => {
    const it = folder.getFoldersByName(name);
    if (it.hasNext()) folder = it.next();
    else if (create) folder = folder.createFolder(name);
    else throw new Error('フォルダがありません：' + parts.join('/'));
  });
  return folder;
}

function seisekiFile_(folder, name) {
  const it = folder.getFilesByName(name);
  while (it.hasNext()) {
    const f = it.next();
    if (!f.isTrashed()) return f;
  }
  return null;
}

function seisekiList_(path) {
  const base = path ? seisekiParts_(path) : [];
  const out = [];
  const walk = (folder, prefix) => {
    const fs = folder.getFiles();
    while (fs.hasNext()) {
      const f = fs.next();
      out.push({ path: prefix + f.getName(), size: f.getSize(),
        updated: Utilities.formatDate(f.getLastUpdated(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm') });
    }
    const ds = folder.getFolders();
    while (ds.hasNext()) {
      const d = ds.next();
      walk(d, prefix + d.getName() + '/');
    }
  };
  walk(seisekiFolder_(base, false), base.length ? base.join('/') + '/' : '');
  return out;
}

function seisekiGet_(path) {
  const parts = seisekiParts_(path);
  const name = parts.pop();
  const f = seisekiFile_(seisekiFolder_(parts, false), name);
  if (!f) throw new Error('ファイルがありません：' + path);
  const blob = f.getBlob();
  return { path: path, mime: blob.getContentType(), size: f.getSize(),
    updated: Utilities.formatDate(f.getLastUpdated(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'),
    data: Utilities.base64Encode(blob.getBytes()) };
}

function seisekiPut_(path, p) {
  const parts = seisekiParts_(path);
  const name = parts.pop();
  const folder = seisekiFolder_(parts, true);
  const isText = typeof p.text === 'string';
  const mime = String(p.mime || (isText ? 'text/plain' : 'application/octet-stream'));
  const blob = isText ? Utilities.newBlob('', mime, name).setDataFromString(p.text, 'UTF-8')
    : Utilities.newBlob(Utilities.base64Decode(String(p.data || '')), mime, name);
  const old = seisekiFile_(folder, name);
  let f;
  if (old && isText) {
    old.setContent(p.text);   // テキストは同じファイルのまま書きかえる（PC の同期でも同じファイルになる）
    f = old;
  } else {
    if (old) old.setTrashed(true);
    f = folder.createFile(blob);
  }
  return { path: path, size: f.getSize(), replaced: !!old };
}
