'use strict';
// THE SEARCH INDEX WORKER (lane global-search, .221). The second file that
// names node:sqlite (test-architecture §73 holds the census): it owns the only
// connection to ~/.vibespace/db/<hash of data/'s real path>/search.db and runs
// every statement — and every transcript parse — on its own thread. Messages
// are {id, op, payload} → {id, ok, result | error}, one FIFO in arrival order.
//
// The transcripts and files stay the record; this database is a REBUILDABLE
// INDEX on local disk (design 011's storage ruling): a schema mismatch drops
// and rebuilds it, a corrupt file is deleted and rebuilt, a full disk turns it
// off by name. HARNESS-NEUTRAL: a transcript is read through its descriptor's
// own reader (store.locate / store.createReader) and the registry's normalizer
// (createMessageManager) — this file names no harness and parses no raw shape.
//
// RESUME: cursor(file) = {size, mtime, lines}. A conversation whose transcript
// matches its cursor is not read again; a file is committed together with its
// cursor in ONE transaction, so a kill anywhere loses at most that file. A file
// is marked `trying` (committed) before its parse — a worker that dies on it
// (its heap cap) finds the mark at the next start and skips that file by name.
//
// A CLEARED GROUP MESSAGE (B-b291): the owner hands the cleared records' card
// keys and witnesses (setCleared — the FIRST op of every worker; addCleared at a
// clear). They live in this thread's memory only. Every row is judged at its
// write (judgeRow: a card of the cleared record is the sentence; a line that
// carries its witness, in a card of that group or a report naming it, is the
// sentence line); a clear rewrites the rows already written (sweepCleared).
// Schema 2 keeps each row's group (`grp`, the card's peerGroup) for that sweep.
const fs = require('fs');
const path = require('path');
const { parentPort, workerData, isMainThread } = require('worker_threads');
const { answerMemory } = require('./worker-memory.js');
const M = require('./search-model.js');
const { readWholeSync } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const SP = require('./sent-provenance.js'); // B-9a2e (PURE): rows handed by the owner, never the store
const RC = require('./record-clear.js'); // PURE: the cleared sentence + the witness rule the ladder's judge uses (B-b291)
const AN = require('./assistant-note.js'); // PURE (B-19bd): THE verdict «did the person type this record?» — personRow
const { deliveredForms } = require('./group-card.js'); // PURE (主开发 r16354): what a delivery's record is the record of
const crypto = require('crypto');

if (isMainThread) throw new Error('search-index-worker runs only in a worker thread — the main thread never opens the search index');

const { dbDir, dataReal, buffersDir = null } = workerData;
const ctl = new Int32Array(workerData.ctl); // [0] CLOSED (set here) · [1] CLOSE asked
const DB_FILE = path.join(dbDir, 'search.db');
const SCHEMA_VERSION = 3; // 2 (B-b291): msg.grp — a schema change drops and rebuilds the index, so the rows written before it are judged too; 3 (B-19bd): msg.who
const TOKENIZE = "tokenize = 'unicode61 remove_diacritics 2'";
const SCHEMA = [
  'CREATE TABLE msg (id INTEGER PRIMARY KEY, sid TEXT NOT NULL, host TEXT NOT NULL DEFAULT \'\', backend TEXT, mid TEXT NOT NULL, ts INTEGER, role TEXT, body TEXT NOT NULL, grp TEXT, who TEXT, UNIQUE (host, sid, mid))',
  'CREATE INDEX msg_grp ON msg (grp) WHERE grp IS NOT NULL',
  `CREATE VIRTUAL TABLE msg_fts USING fts5 (body, content = 'msg', content_rowid = 'id', ${TOKENIZE}, detail = full)`,
  'CREATE TABLE art (id INTEGER PRIMARY KEY, sessionId TEXT, host TEXT NOT NULL DEFAULT \'\', path TEXT NOT NULL, mtime INTEGER, kind TEXT, skipped TEXT, body TEXT NOT NULL DEFAULT \'\', UNIQUE (host, path))',
  `CREATE VIRTUAL TABLE art_fts USING fts5 (body, content = 'art', content_rowid = 'id', ${TOKENIZE}, detail = full)`,
  'CREATE TABLE cursor (file TEXT PRIMARY KEY, sid TEXT, host TEXT, size INTEGER, mtime INTEGER, lines INTEGER, state TEXT)',
  'CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT)',
];

const post = (m) => { try { parentPort.postMessage(m); } catch { } };
const state = (s, extra = {}) => post({ ev: 'state', state: s, ...extra });
const closing = () => Atomics.load(ctl, 1) === 1;
const SQLITE = { 5: 'SQLITE_BUSY', 6: 'SQLITE_LOCKED', 8: 'SQLITE_READONLY', 10: 'SQLITE_IOERR', 11: 'SQLITE_CORRUPT', 13: 'SQLITE_FULL', 14: 'SQLITE_CANTOPEN', 26: 'SQLITE_NOTADB' };
const codeOf = (e) => (e && typeof e.errcode === 'number' ? (SQLITE[e.errcode & 0xff] || `SQLITE_${e.errcode}`) : (e && e.code) || 'ERROR');

let DatabaseSync;
try {
  const emit = process.emitWarning; // node:sqlite's ExperimentalWarning is expected here (the usage index's rule)
  process.emitWarning = function (w, ...rest) { if (/SQLite is an experimental feature/.test(String((w && w.message) || w))) return; return emit.call(this, w, ...rest); };
  try { ({ DatabaseSync } = require('node:sqlite')); } finally { process.emitWarning = emit; }
} catch (e) { state('disabled', { reason: 'no-node-sqlite', code: e && e.code, detail: process.version }); }

let db = null, S = null, disabled = !DatabaseSync;
const removeDbFiles = () => { for (const f of [DB_FILE, DB_FILE + '-wal', DB_FILE + '-shm']) { try { fs.unlinkSync(f); } catch { } } };

function openOnce() {
  db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA locking_mode = EXCLUSIVE');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = NORMAL');
  db.exec('PRAGMA secure_delete = ON'); // B-b291: a cleared message's rewritten row leaves no old bytes in the table's free pages (the FTS segments keep their tokens until they merge — declared)
  try { fs.chmodSync(DB_FILE, 0o600); } catch { }
  return db.prepare('PRAGMA user_version').get().user_version;
}

// THE STEP THAT KEEPS THE ROWS (B-b291 cure r2, the reader's N1): a release's index is MIGRATED, never dropped — a
// conversation the backfill cannot read again (a harness with no transcript reader: its rows came from the live door) would
// otherwise leave search for good. The step adds its columns; every conversation the backfill CAN read is marked to be read
// again (its rows are replaced then — `migrated` cursors), and a user row with a peer card's SHAPE (cure 2) is held (grp '': the
// whole-message rule judges it) until it is. A table set this release does not know is dropped and rebuilt as before.
const ADDED_COLUMNS = [['grp', 'TEXT'], ['who', 'TEXT']]; // who (B-19bd): a migrated row says nothing until its transcript is read again
// msg.took (主开发 r16533): the moment of the row this RECORD's row is the record of (healSent). It is no part of the schema's number, nor of any ledger of migrations: the index is a file that can be made again, no row is
// read again or reshaped for it, and every open looks (one that fails turns the search off by name till the next start). Another release of this number reads and writes the table as ever, for each names its columns
// …and msg.alone: this row's card can have no record (VibeSpace's own notice, a message parked for the next turn: `ownNotice`), so none takes it
// …and msg.struck (row B-333c): its conversation was rewound past this message; it stands there, struck. An index that did not have it reads each file once more (size -1: none has it), its rows staying, for no other word says which those are
const withHealFacts = () => { const have = new Set(db.prepare('PRAGMA table_info(msg)').all().map((c) => c.name)); const owed = ['took', 'alone', 'struck'].filter((c) => !have.has(c)); if (owed.length) tx(() => { for (const c of owed) db.exec(`ALTER TABLE msg ADD COLUMN ${c} INTEGER`); if (owed.includes('struck')) db.exec("UPDATE cursor SET size = -1 WHERE state IN ('done', 'part')"); }); };
const KNOWN_TABLES = ['msg', 'msg_fts', 'art', 'art_fts', 'cursor', 'meta'];
function migrate() {
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name));
  if (!KNOWN_TABLES.every((t) => tables.has(t))) return false;
  const have = new Set(db.prepare('PRAGMA table_info(msg)').all().map((c) => c.name));
  db.exec('BEGIN');
  try {
    for (const [c, ty] of ADDED_COLUMNS) if (!have.has(c)) db.exec(`ALTER TABLE msg ADD COLUMN ${c} ${ty}`);
    db.exec('CREATE INDEX IF NOT EXISTS msg_grp ON msg (grp) WHERE grp IS NOT NULL');
    if (!have.has('grp')) markPeerShaped();
    db.exec("UPDATE cursor SET state = 'migrated' WHERE state IN ('done', 'part')");
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    db.exec('COMMIT');
    return true;
  } catch { try { db.exec('ROLLBACK'); } catch { } return false; }
}
/** THE MIGRATION'S PEER SHAPE (the coordinator's (2) on B-b291's cure): a release row carries no card, so it is held for
 *  the clear only by the SHAPE of its key — a group card (`gm:<gid>:<at>`, placeGroupCard's id) under its own group, a card
 *  the server injected outside any record (the card door: `s<n>`) as a possible peer card (''). Every other user row stays
 *  the person's (null: judged only by a report naming its group, never whole) — a person's own old sentence equal to a
 *  cleared group message is never rewritten, even where no transcript is read again. (A wrapped frame or a report read
 *  back is judged by its `(gid)` head whatever its group: a mark would change no verdict.) */
const PEER_MID_RE = /^s\d+(?:\.\d+)?$/, CARD_MID_RE = /^gm:(g-[0-9a-f]{8}):/;
function markPeerShaped() {
  const page = db.prepare("SELECT id, mid FROM msg WHERE role = 'user' AND id > ? ORDER BY id LIMIT 5000");
  const mark = db.prepare('UPDATE msg SET grp = ? WHERE id = ?');
  let after = 0, n = 0;
  for (let rows = page.all(after); rows.length; rows = page.all(after)) {
    for (const r of rows) {
      after = r.id;
      const mid = String(r.mid || ''), card = CARD_MID_RE.exec(mid);
      if (card) { mark.run(card[1], r.id); n++; } else if (PEER_MID_RE.test(mid)) { mark.run('', r.id); n++; }
    }
  }
  return n;
}

function open() {
  fs.mkdirSync(dbDir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(dbDir, 'owner.json'), JSON.stringify({ dataDir: dataReal, at: Date.now() }) + '\n');
  let uv, rebuilt = null;
  try { uv = openOnce(); } catch (e) {
    const code = codeOf(e);
    if (code !== 'SQLITE_CORRUPT' && code !== 'SQLITE_NOTADB') throw e;
    try { db.close(); } catch { }
    removeDbFiles(); rebuilt = 'corrupt';
    uv = openOnce();
  }
  let migrated = null;
  if (uv !== SCHEMA_VERSION) {
    const fresh = uv === 0 && db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'").get().n === 0;
    if (!fresh && uv > 0 && uv < SCHEMA_VERSION && migrate()) migrated = `schema ${uv} → ${SCHEMA_VERSION}, rows kept`;
    else {
      if (!fresh) { db.close(); removeDbFiles(); openOnce(); rebuilt = `schema ${uv} → ${SCHEMA_VERSION}`; }
      db.exec('BEGIN');
      for (const s of SCHEMA) db.exec(s);
      db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      db.exec('COMMIT');
    }
  }
  withHealFacts();
  S = {
    insMsg: db.prepare('INSERT OR IGNORE INTO msg (sid, host, backend, mid, ts, role, body, grp, who) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    setBody: db.prepare('UPDATE msg SET body = ? WHERE id = ?'),
    ofGroup: db.prepare('SELECT id, mid, body, grp FROM msg WHERE grp = ?'),
    namingFts: db.prepare('SELECT m.id, m.mid, m.body, m.grp FROM msg_fts JOIN msg m ON m.id = msg_fts.rowid WHERE msg_fts MATCH ? AND instr(m.body, ?) > 0'),
    wordsFts: db.prepare('SELECT m.id, m.mid, m.body, m.grp FROM msg_fts JOIN msg m ON m.id = msg_fts.rowid WHERE msg_fts MATCH ?'),
    wordsScan: db.prepare('SELECT id, mid, body, grp FROM msg WHERE instr(body, ?) > 0'),
    ftsMsg: db.prepare('INSERT INTO msg_fts (rowid, body) VALUES (?, ?)'),
    delMsgFts: db.prepare("INSERT INTO msg_fts (msg_fts, rowid, body) VALUES ('delete', ?, ?)"),
    msgsOf: db.prepare('SELECT id, body FROM msg WHERE sid = ? AND host = ?'),
    delMsgs: db.prepare('DELETE FROM msg WHERE sid = ? AND host = ?'),
    msgsBetween: db.prepare('SELECT id, mid, ts, body FROM msg WHERE sid = ? AND host = ? AND ts > ? AND ts < ?'),   // B-437e unit 1 B2
    anyMsg: db.prepare('SELECT 1 FROM msg WHERE sid = ? AND host = ? LIMIT 1'),
    hasMsg: db.prepare('SELECT 1 FROM msg WHERE sid = ? AND host = ? AND mid = ?'),   // row B-07ae: the table's own key answers it, no words read
    oneMsg: db.prepare('SELECT id, body FROM msg WHERE sid = ? AND host = ? AND mid = ?'),   // E7 step four unit A (S1): a row by its card's record key
    setMid: db.prepare('UPDATE msg SET mid = ? WHERE id = ?'),
    strike: db.prepare('UPDATE msg SET struck = ? WHERE sid = ? AND host = ? AND mid = ? AND struck IS NOT ?'),   // row B-333c: rewound, or no more
    rename: db.prepare('UPDATE msg SET mid = ?, ts = ? WHERE id = ?'),   // row B-333c: the same message under its other name
    byHash: db.prepare("SELECT id, mid, role, ts, who, body, alone FROM msg WHERE sid = ? AND host = ? AND mid >= 'h:' AND mid < 'h;' AND ts >= ? AND ts <= ?"),
    byNumber: db.prepare("SELECT id, mid, role, ts, who, body, alone FROM msg WHERE sid = ? AND host = ? AND mid GLOB '????????.[0-9]*' AND ts >= ? AND ts <= ?"),
    countNamed: db.prepare('SELECT COUNT(*) AS n FROM msg WHERE sid = ? AND host = ? AND mid >= ? AND mid < ?'),   // row B-a417: the table's own key alone answers it
    namedBetween: db.prepare('SELECT id, mid FROM msg WHERE sid = ? AND host = ? AND mid >= ? AND mid < ? AND ts >= ? AND ts <= ?'),   // …no words read
    delMsg: db.prepare('DELETE FROM msg WHERE id = ?'),
    named: db.prepare('SELECT id, mid, ts, who, body, alone FROM msg WHERE sid = ? AND host = ? AND mid >= ? AND mid < ?'),   // the rows of a range of names (主开发 r16354): the table's own key finds them, whatever a conversation holds
    sentRecords: db.prepare("SELECT id, ts, who, body, took FROM msg WHERE sid = ? AND host = ? AND mid >= 'u:' AND mid < 'u;' AND who IS NOT NULL"),   // …and of those, the records of what another wrote (r16533)
    setTook: db.prepare('UPDATE msg SET took = ? WHERE id = ?'),
    setAlone: db.prepare('UPDATE msg SET alone = 1 WHERE sid = ? AND host = ? AND mid = ?'),
    bodyOf: db.prepare('SELECT body FROM msg WHERE id = ?'),
    // row B-8685 (lane bl-chat-a, 主开发 r11211): a typed message's HASH-keyed rows whose words a RECORD-keyed row of the same person
    // stands beside, in one conversation — the double a restart or a history rebuild leaves (bounded a call)
    typedDoubles: db.prepare("SELECT h.id AS id, h.mid AS mid, h.body AS body FROM msg h WHERE h.sid = ? AND h.host = ? AND h.role = 'user' AND h.mid LIKE 'h:%' AND EXISTS (SELECT 1 FROM msg u WHERE u.sid = h.sid AND u.host = h.host AND u.role = 'user' AND u.mid LIKE 'u:%' AND u.body = h.body AND u.who IS h.who) LIMIT ?"),   // r11257 V3: the same person (who), the role and the words
    delMsgOne: db.prepare('DELETE FROM msg WHERE id = ?'),
    // r11257 V4: the one-time pass walks the table by its own order, TYPED_STEP rowids a call — never every hash row on one turn of the line
    typedHashStep: db.prepare("SELECT DISTINCT h.sid AS sid, h.host AS host FROM msg h WHERE h.id > ? AND h.id <= ? AND h.role = 'user' AND h.mid LIKE 'h:%' AND EXISTS (SELECT 1 FROM msg u WHERE u.sid = h.sid AND u.host = h.host AND u.role = 'user' AND u.mid LIKE 'u:%' AND u.body = h.body AND u.who IS h.who)"),
    maxMsgId: db.prepare('SELECT MAX(id) AS m FROM msg'),
    artOf: db.prepare('SELECT id, body, mtime FROM art WHERE host = ? AND path = ?'),
    insArt: db.prepare('INSERT INTO art (sessionId, host, path, mtime, kind, skipped, body) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    ftsArt: db.prepare('INSERT INTO art_fts (rowid, body) VALUES (?, ?)'),
    delArtFts: db.prepare("INSERT INTO art_fts (art_fts, rowid, body) VALUES ('delete', ?, ?)"),
    delArt: db.prepare('DELETE FROM art WHERE id = ?'),
    cursor: db.prepare('SELECT size, mtime, lines, state FROM cursor WHERE file = ?'),
    putCursor: db.prepare('INSERT OR REPLACE INTO cursor (file, sid, host, size, mtime, lines, state) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    delCursors: db.prepare('DELETE FROM cursor WHERE sid = ? AND host = ?'),
    otherFile: db.prepare('SELECT 1 FROM cursor WHERE sid = ? AND host = ? AND file != ? LIMIT 1'),   // row B-a417
    putMeta: db.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)'),
    getMeta: db.prepare('SELECT v FROM meta WHERE k = ?'),
  };
  return { rebuilt, migrated };
}

const tx = (fn) => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { try { db.exec('ROLLBACK'); } catch { } throw e; } };
const coreMid = (id) => { const s = String(id || ''); const i = s.indexOf(':'); return i >= 0 ? s.slice(i + 1) : s; }; // a card id is `<normalizer's session id>:<record key>` — the record key is the stable part

// ── B-b291: THE CLEARED GROUP MESSAGES (this thread's memory only) ──
// gid → {keys: Set('<gid>:<record instant>'), ws: witnesses ≥ SUBSTRING_FLOOR units (looked for inside a line), short: the
// shorter ones (a whole line only), wholes: Map(digest of a whole folded form → its length)}
let CL = new Map();
let partial = false, insertedWhilePartial = 0; // a worker's first set may be the owner's cache only — the whole set follows (addCleared whole)
const WHOLE_LENS = new Set();
const SUBSTRING_FLOOR = 12; // the reader's F6: a 4-unit witness («done», «👍👍») inside every line of a group cleared too much
const WHOLE_FLOOR = 12;     // a row that names no group is cleared whole only by a message at least this long
const GID_RE = /^g-[0-9a-f]{8}$/;
// the group a row is of: a card's peerGroup; '' = a PEER card that names no group (a harness that drops it); null = any
// other row (the person's, an agent's) — never judged as a whole cleared message (the readers' should: no false hide)
const groupOfCard = (m) => { const id = m && m.peerGroup && m.peerGroup.id; if (typeof id === 'string' && GID_RE.test(id)) return id; return m && (m.peerCard === true || m.originKind === 'peer-message') ? '' : null; };
const fold = (s) => String(s).replace(/\s+/g, ' ').trim();
const digest = (f) => crypto.createHash('sha256').update(f).digest('base64').slice(0, 22); // the groups engine's wholeDigest
/** Merge the owner's copies into the set → {gid: the NEW facts of it} (what a sweep looks for). */
function takeCleared(groups) {
  const fresh = {};
  for (const [gid, c] of Object.entries(groups && typeof groups === 'object' ? groups : {})) {
    if (!GID_RE.test(gid) || !c) continue;
    const ws = (Array.isArray(c.witnesses) ? c.witnesses : []).map((w) => RC.clearWitness(w)).filter(Boolean);
    const prev = CL.get(gid) || { keys: new Set(), ws: [], short: [], wholes: new Map() };
    const nw = ws.filter((w) => !prev.ws.includes(w) && !prev.short.includes(w));
    const nh = (Array.isArray(c.wholes) ? c.wholes : []).filter((x) => x && typeof x.h === 'string' && Number(x.n) > 0 && !prev.wholes.has(x.h));
    for (const x of nh) { prev.wholes.set(x.h, Number(x.n)); WHOLE_LENS.add(Number(x.n)); }
    for (const k of Array.isArray(c.keys) ? c.keys : []) prev.keys.add(String(k));
    prev.ws.push(...nw.filter((w) => w.length >= SUBSTRING_FLOOR)); prev.short.push(...nw.filter((w) => w.length < SUBSTRING_FLOOR));
    CL.set(gid, prev);
    fresh[gid] = { ws: nw, wholes: nh };
  }
  return fresh;
}
/** THE JUDGE every row passes before it is written: `body` as the index may hold it. */
function judgeRow(mid, body, grp) {
  if (!body || !CL.size) return body;
  if (typeof mid === 'string' && mid.startsWith('gm:')) { const k = mid.slice(3), c = CL.get(k.slice(0, k.indexOf(':'))); if (c && c.keys.has(k)) return RC.CLEARED_TEXT; } // a group card IS its record (GC.cardId)
  if (WHOLE_LENS.size) {
    // a row that IS one cleared message (a card holding its words as written — several lines, a harness's PEER card that
    // names no group): whole; a row of another group never, a row that is no peer card never
    const f = fold(body);
    if (WHOLE_LENS.has(f.length)) { const h = digest(f); for (const [gid, c] of CL) if ((grp === '' || grp === gid) && c.wholes.get(h) === f.length && (grp === gid || f.length >= WHOLE_FLOOR)) return RC.CLEARED_TEXT; }
  }
  let out = body;
  for (const [gid, c] of CL) {
    if (grp !== gid && !out.includes(`(${gid})`)) continue; // a report names its group in its head; a card says it in peerGroup
    const r = RC.redactWitnessLines(out, c.ws, c.short, { floor: SUBSTRING_FLOOR }); // a short one only as a whole line (or its «Name: » tail)
    if (r !== null) out = r;
  }
  return out;
}
/** A witness's words as FTS terms (AND), a cut witness (40 code points) without its cut last word; '' = none. */
function wordsQuery(w) {
  const words = M.segment(w).toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
  if (Array.from(w).length >= 40) words.pop();
  return words.slice(0, 12).map((x) => '"' + x + '"').join(' ');
}
/** Rewrite the rows already written that hold a cleared message — `fresh` = {gid: the new facts} (in one transaction). */
function sweepCleared(fresh) {
  let n = 0;
  const seen = new Set();
  const judge = (r) => {
    if (seen.has(r.id)) return;
    seen.add(r.id);
    const nb = judgeRow(r.mid, r.body, r.grp);
    if (nb === r.body) return;
    S.delMsgFts.run(r.id, M.segment(r.body)); S.setBody.run(nb, r.id); S.ftsMsg.run(r.id, M.segment(nb)); n++;
  };
  for (const [gid, f] of Object.entries(fresh)) {
    if (!CL.has(gid)) continue;
    for (const r of S.ofGroup.all(gid)) judge(r); // every card of the group (msg_grp)
    for (const r of S.namingFts.all(`"g ${gid.slice(2)}"`, `(${gid})`)) judge(r); // every report naming it (its head's id, the reader's F5)
    // a row of NO group that is one whole cleared message (a harness card that carries no group): found by the words
    if (f.wholes.some((x) => x.n >= WHOLE_FLOOR)) for (const w of f.ws) { if (w.length < WHOLE_FLOOR) continue; const q = wordsQuery(w); for (const r of (q ? S.wordsFts.all(q) : S.wordsScan.all(w))) judge(r); }
  }
  return n;
}
const clearedSig = () => crypto.createHash('sha256').update([...CL].map(([g, c]) => g + ':' + [...c.keys].sort().join(',') + ':' + c.ws.length + ':' + c.short.length + ':' + c.wholes.size).sort().join('\n')).digest('hex').slice(0, 32);
const everything = () => Object.fromEntries([...CL].map(([g, c]) => [g, { ws: [...c.ws, ...c.short], wholes: [...c.wholes].map(([h, n]) => ({ h, n })) }]));
/** The owner's first op. `whole` = the whole set (swept unless it is the set last swept); else the owner's cache only —
 *  the whole set follows as addCleared({whole: true}), and a row written in between is swept then. */
function setCleared({ groups, whole = true } = {}) {
  CL = new Map(); WHOLE_LENS.clear();
  takeCleared(groups);
  partial = !whole; insertedWhilePartial = 0;
  return whole ? sweepIfMoved() : { groups: CL.size, partial: true };
}
function sweepIfMoved(force = false) {
  const sig = clearedSig(), was = S.getMeta.get('clearedSig');
  if (!force && was && was.v === sig) return { groups: CL.size, swept: 0, same: true };
  const out = { groups: CL.size, swept: tx(() => { const n = sweepCleared(everything()); S.putMeta.run('clearedSig', sig); return n; }) };
  checkpointAfter(out.swept);
  return out;
}
/** A clear (that group's new facts swept), or the whole set after a cache-only start (`whole`). */
function addCleared({ groups, whole = false } = {}) {
  const fresh = takeCleared(groups);
  if (whole) { const force = partial && insertedWhilePartial > 0; partial = false; insertedWhilePartial = 0; return sweepIfMoved(force); }
  const out = { groups: Object.keys(fresh).length, swept: tx(() => { const n = sweepCleared(fresh); S.putMeta.run('clearedSig', clearedSig()); return n; }) };
  checkpointAfter(out.swept);
  return out;
}
/** A sweep that rewrote rows: the WAL's older page images (the words before) are folded into the file and dropped. */
function checkpointAfter(n) { if (n > 0) { try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { } } }

/** B-19bd: WHO WROTE A USER ROW — null = the person typed it; else the person-row verdict's why (a peer, a notice, a
 *  compaction summary…). The live door hands it (`who`: it judged the whole card); the backfill judges the card here. */
const whoOf = (m) => { if (m.role !== 'user') return null; if (Object.prototype.hasOwnProperty.call(m, 'who')) return typeof m.who === 'string' && m.who ? m.who : null; const v = AN.personRow(m); return v.person ? null : v.why; };
/** THE ROWS OF CARDS OF NO RECORD (search-model bareMid) of one conversation: a list's own count, a notice's number, the index's own name */
const BARE = [['s0', 's:'], ['n:', 'n;'], ['x:', 'x;']];
function* bareRows(sid, host) { for (const [from, to] of BARE) for (const r of S.named.iterate(sid, host, from, to)) if (M.bareMid(r.mid)) yield r; }
/** …walked one at a time, and what is kept of one holds no words (主开发 r16533): their sum says «the same», and they are read again where the row goes */
const sumOf = (s) => crypto.createHash('sha256').update(s).digest('base64');
function dropRow(id) { const r = S.bodyOf.get(id); if (r) { S.delMsgFts.run(id, M.segment(r.body)); S.delMsgOne.run(id); } }
/** …by name and by moment, as a batch of cards writes them: read once, at its first such card, and kept as it goes */
function bareBook(sid, host) {
  const book = { named: new Map(), at: new Map(), put(r) { book.named.set(r.mid, r); const l = book.at.get(r.ts); if (l) l.push(r); else book.at.set(r.ts, [r]); } };
  for (const r of bareRows(sid, host)) book.put({ id: r.id, mid: r.mid, ts: r.ts, sum: sumOf(r.body) });
  return book;
}
/** A CARD OF NO RECORD's ROW (主开发 r16354): the list it stands in names it, so its name may have said another card before, and it may have worn another name. The
 *  older card's row is SET ASIDE under a name of the index's own: its words were said here, and are found still. A row of these very words and this very moment under
 *  another such name is this card's own, from a list before: it goes. No word leaves the index here. The caller holds the transaction */
function nameBare(book, mid, ts, sum) {
  const was = book.named.get(mid);
  if (was && (was.sum !== sum || was.ts !== ts)) { S.setMid.run(`x:${was.id}`, was.id); book.named.delete(mid); was.mid = `x:${was.id}`; book.named.set(was.mid, was); }
  const same = book.at.get(ts) || [], own = same.filter((r) => r.mid !== mid && r.sum === sum);
  for (const r of own) { dropRow(r.id); book.named.delete(r.mid); }
  if (own.length) book.at.set(ts, same.filter((r) => !own.includes(r)));
}
/** ONE MESSAGE, TWO NAMES (row B-333c). Of a program whose lines are ours a window's list names a card by the digest of its line (`h:…`), and the record, which is shown once no window runs it, by the line's own number (`<run>.<n>`). The index meets a message under both: as it is
 *  said, and as the record is read; or read first, and then in the list of a window that goes on with it. NO ROW GOES FOR THAT: the row that stands takes the name by which the message is known now, so that a press finds its card. Whose row it is: the same role, the same sender, the
 *  same words, and at most SAME_MS apart (the hub draws a typed message a moment before its wrapper writes it); of several the nearest, and each row once. So of two messages that say the same, of which one alone is met again, the other keeps its row. A secret that was taken
 *  out of a line as its run was kept: the row that still has it is that line's too, and goes for the one without it. The caller holds the transaction */
const NUMBERED = /^[0-9a-z]{8}\.\d+(?:\.\d+)?$/, SAME_MS = 60000, TAKEN_OUT = /\[vault:[^\]]*\]|«redacted»/;
const keyOf = (role, who, body) => sumOf(`${role}\n${who || ''}\n${body}`);
/** the rows of this conversation that stand under the other kind of name, as the first of these cards that looks for one meets them, no farther off than one of them may be; a list's card looks only where a record was ever read */
function otherNames(sid, host, backend, numbered, msgs) {
  const by = new Map(), all = []; if (!numbered && !S.cursor.get(keptAs(backend, sid, host))) return { by, all };
  let from = Infinity, to = -Infinity; for (const m of msgs) { const t = Number(m.ts) || 0; if (t < from) from = t; if (t > to) to = t; }
  for (const r of (numbered ? S.byHash : S.byNumber).iterate(sid, host, from - SAME_MS, to + SAME_MS)) { if (r.alone || (!numbered && !NUMBERED.test(r.mid))) continue; const k = keyOf(r.role, r.who, r.body), x = { id: r.id, ts: r.ts, role: r.role, who: r.who || null, taken: false }, l = by.get(k); all.push(x); if (l) l.push(x); else by.set(k, [x]); }
  return { by, all };
}
/** is `body` what `was` says, a secret taken out of it: every word around it, in the same order, from the first to the last. Where nearly nothing stands around it nobody can say so, and both rows stay */
const AROUND = 12, withoutSecret = (body, was) => {
  const p = body.split(TAKEN_OUT), end = p[p.length - 1]; if (p.length < 2 || p.join('').trim().length < AROUND || !was.startsWith(p[0])) return false;
  let at = p[0].length; for (const x of p.slice(1, -1)) { const i = was.indexOf(x, at); if (i < 0) return false; at = i + x.length; } return was.length - end.length >= at && was.endsWith(end);
};
/** → true: a row that stood has this card's name now */
function takesName(book, mid, ts, role, who, body) {
  const nearest = (l, is = () => true) => { let its = null; for (const r of l || []) { const d = Math.abs(r.ts - ts); if (!r.taken && d <= SAME_MS && (!its || d < Math.abs(its.ts - ts)) && is(r)) its = r; } return its; };
  const r = nearest(book.by.get(keyOf(role, who, body))); if (r) { r.taken = true; S.rename.run(mid, ts, r.id); return true; }
  if (TAKEN_OUT.test(body)) { const x = nearest(book.all, (y) => y.role === role && y.who === (who || null) && withoutSecret(body, (S.bodyOf.get(y.id) || {}).body || '')); if (x) { x.taken = true; dropRow(x.id); } }
  return false;
}
/** Rows (normalized cards) → inserted rows; a mid already indexed is skipped (UNIQUE). `named`: takes the name of every card that has words */
function insertMessages(sid, host, backend, msgs, named = null) {
  let n = 0, book = null, listed = false; const other = {};
  for (const m of msgs) {
    const mid = coreMid(m.mid || m.id);
    const grp = groupOfCard(m);
    const body = judgeRow(mid, M.textOf(m), grp);
    if (!body || !mid) continue;
    if (named) named.add(mid);
    if (partial) insertedWhilePartial++;
    const bare = M.bareMid(mid), ts = Number(m.ts) || 0, sum = bare ? sumOf(body) : '';
    if (bare) nameBare(book || (book = bareBook(sid, host || '')), mid, ts, sum);
    const numbered = NUMBERED.test(mid), struck = m.rewound || m.struck ? 1 : null;
    if ((numbered || mid.startsWith('h:')) && !S.hasMsg.get(sid, host || '', mid) && takesName(other[numbered] || (other[numbered] = otherNames(sid, host || '', backend, numbered, msgs)), mid, ts, m.role, whoOf(m), body)) { listed = listed || !numbered; S.strike.run(struck, sid, host || '', mid, struck); continue; }
    const r = S.insMsg.run(sid, host || '', backend || null, mid, Number(m.ts) || 0, m.role, body, grp, whoOf(m));
    if (struck || !r.changes) S.strike.run(struck, sid, host || '', mid, struck);
    if (r.changes) { S.ftsMsg.run(r.lastInsertRowid, M.segment(body)); n++; if (bare) book.put({ id: Number(r.lastInsertRowid), mid, ts, sum }); }
    if (m.alone === true) S.setAlone.run(sid, host || '', mid);   // also on the row that stood already: an older hub wrote it without the word
  }
  if (listed) S.putCursor.run(keptAs(backend, sid, host), sid, host || '', 0, 'm', 0, 'reading');   // (rows that the record had named are a list's now: once no window runs it the record is read again, though not one word came to it)
  return n;
}

function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {
  if (!sid || !Array.isArray(msgs)) return { rows: 0 };
  return { rows: tx(() => insertMessages(String(sid), host, backend, msgs)) };
}

/** WHICH OF THESE CARDS HAVE NO ROW (row B-07ae): asked by their names alone, before their words are made (src/server/search-index.js). insertMessages passes over the others → their places in `mids` */
function missingOf({ sid, host = '', mids = [] } = {}) {
  const missing = [];
  mids.forEach((id, i) => { if (!S.hasMsg.get(String(sid), host || '', coreMid(id))) missing.push(i); });
  return { missing };
}

/** E7 STEP FOUR UNIT A (主开发 r11038 S1 / r11060 (a)): A RE-KEY MOVES THE KEPT ROW — each move's `from` row takes `to` (a card id's
 *  record key, coreMid); where a row of `to` already stands (a backfill read the record), the `from` row is dropped instead: one row a
 *  message, never a hit naming an id no card holds. The index's own write, in this worker (off the hub's loop). */
function rekeyMessages({ sid, host = '', moves = [] } = {}) {
  if (!sid || !Array.isArray(moves)) return { moved: 0, dropped: 0 };
  let moved = 0, dropped = 0;
  tx(() => {
    for (const x of moves) {
      const from = coreMid(x && x.from), to = coreMid(x && x.to);
      if (!from || !to || from === to) continue;
      const row = S.oneMsg.get(String(sid), host || '', from);
      if (!row) continue;
      if (S.oneMsg.get(String(sid), host || '', to)) { S.delMsgFts.run(row.id, M.segment(row.body)); S.delMsg.run(row.id); dropped++; } else { S.setMid.run(to, row.id); moved++; }
    }
  });
  return { moved, dropped };
}
/** S1's fallback (a move that failed): the rows of these card ids out of the table and its FTS — the card is sent again under its
 *  present id by the same flush */
function dropMessages({ sid, host = '', mids = [] } = {}) {
  if (!sid || !Array.isArray(mids)) return { dropped: 0 };
  let dropped = 0;
  tx(() => { for (const id of mids) { const row = S.oneMsg.get(String(sid), host || '', coreMid(id)); if (row) { S.delMsgFts.run(row.id, M.segment(row.body)); S.delMsg.run(row.id); dropped++; } } });
  return { dropped };
}

/** ROW B-8685 (主开发 r11211): ONE MESSAGE IS ONE ROW of the index, whatever id it was first known under. A typed message is indexed
 *  live under its bytes' hash (h:…, the hub's own card id before the CLI wrote it); after a hub restart or a history rebuild the same
 *  message is read from its transcript under its RECORD's key (u:<uuid>) — two rows, one hit naming an id no card holds. Where the
 *  record's row stands (same conversation, the person's, the same words), the hash row goes — except the hash ids a LIVE card still
 *  holds (`keep`: a message the CLI has not written yet, whose words an older message shares). The typed ones bounded a call; the caller
 *  holds the transaction. → { healed: rows dropped, sent: of those, what another wrote, more: the typed ones met their bound (what another wrote has none: r16533) } */
const TYPED_HEAL_MAX = 2000;
function healTyped(sid, host, keep = null) {
  const held = new Set((Array.isArray(keep) ? keep : []).map((k) => coreMid(k)));
  let n = 0;
  for (const r of S.typedDoubles.all(String(sid), host || '', TYPED_HEAL_MAX)) {
    if (held.has(r.mid)) continue;
    S.delMsgFts.run(r.id, M.segment(r.body)); S.delMsgOne.run(r.id); n++;
  }
  const sent = healSent(sid, host || '', held);
  return { healed: n + sent, sent, more: n >= TYPED_HEAL_MAX };
}
/** …AND A MESSAGE ANOTHER SESSION SENT, or the hub, drawn when it was delivered (主开发 r16354): the CLI's record of it holds the sender's words in what the road laid round
 *  them. The row of the card drawn at the delivery goes where its whole text, spaces folded (a group's report folds them), is what a record of the same kind of sender is
 *  the record of (group-card deliveredForms), unless the card stands (`held`: search-model heldName). One whose words no record holds so stays: it was told here alone, or
 *  its record holds less than it (cut) or says it otherwise. A notice kept by its number is in no record, nor is a card that says so of itself (`alone`): a record comes when the
 *  turn its message waited in ends, and one told here alone meanwhile, in the same words, would be the nearest to it.
 *  ONE RECORD IS THE RECORD OF ONE CARD (主开发 r16533): of the rows that say its words it takes the one nearest in time, and its own row keeps that one's moment (`took`): at every
 *  later heal it takes that very card's row alone, should a list draw it again. So of two messages of the same words, of which one was recorded, the other keeps its row. A record
 *  whose card stands is that card's from the first heal on (r16561): it takes no other's row, nor a later message's once no card stands */
function healSent(sid, host, held) {
  const by = new Map(), key = (who, words) => sumOf(who + '\n' + fold(words)), gone = [], took = [];
  for (const r of bareRows(sid, host)) if (r.who && !r.alone && !r.mid.startsWith('n:')) {
    const k = key(r.who, r.body), l = by.get(k), row = { id: r.id, ts: r.ts, stands: held.has(M.heldName(r.mid, r.ts)), of: null };
    if (l) l.push(row); else by.set(k, [row]);
  }
  if (!by.size) return 0;
  for (const u of S.sentRecords.iterate(sid, host)) {
    let its = null;
    for (const words of deliveredForms(u.body)) for (const r of by.get(key(u.who, words)) || []) if (r.of === null && (u.took === null || u.took === r.ts) && (!its || Math.abs(r.ts - u.ts) < Math.abs(its.ts - u.ts))) its = r;
    if (!its) continue;
    its.of = u.id;
    if (!its.stands) gone.push(its.id);
    if (u.took === null) took.push([its.ts, u.id]);
  }
  for (const id of gone) dropRow(id);
  for (const [ts, id] of took) S.setTook.run(ts, id);
  return gone.length;
}
/** the live door's heal (the hub asks it at the end of a NEW live cursor's first walk, after the rows it appended) */
function healTypedRows({ sid, host = '', keep = [] } = {}) {
  if (!sid) return { healed: 0 };
  const { healed, sent } = tx(() => healTyped(String(sid), host, keep));
  return { healed, sent };
}
/** the rows ALREADY doubled (written before this row's cure): ONCE, by this worker, in STEPS (主开发 r11257). Each call walks TYPED_STEP
 *  rowids of the table in its own order and heals the doubled conversations it meets, so a person's search asked meanwhile is answered
 *  between two calls on the worker's one line (V4). Never a live one (`live`: «host|sid» keys the hub reads right before the call, V2):
 *  a doubled conversation skipped as live is OWED (meta typedHealOwed, at most TYPED_OWED_MAX keys) and healed at a later call where it
 *  is no longer live; the pass is DONE (meta typedHealed) only when the walk reached the table's end AND nothing is owed (V1). `step`: a
 *  suite's smaller step. → { healed, convs, done, waits, at, top } — `waits`: the walk is at its end and every conversation still owed
 *  is live (the hub asks again at its next walk) */
const TYPED_STEP = 20000;
const TYPED_OWED_MAX = 1000;
function healTypedAll({ live = [], step = TYPED_STEP } = {}) {
  const metaV = (k) => { const r = S.getMeta.get(k); return r ? r.v : null; };
  if (metaV('typedHealed')) return { healed: 0, convs: 0, done: true, waits: false };
  const skip = new Set(Array.isArray(live) ? live.map(String) : []);
  const span = Math.max(1, Math.floor(Number(step)) || TYPED_STEP);
  let owed = [];
  try { owed = JSON.parse(metaV('typedHealOwed') || '[]'); } catch { owed = []; }
  if (!Array.isArray(owed)) owed = [];
  const at = Number(metaV('typedHealAt')) || 0, top = Number((S.maxMsgId.get() || {}).m) || 0;
  return tx(() => {
    const walking = at < top, next = walking ? Math.min(at + span, top) : at;
    const keys = new Map();
    if (walking) for (const r of S.typedHashStep.all(at, next)) keys.set((r.host || '') + '|' + r.sid, { sid: r.sid, host: r.host || '' });
    else for (const k of owed) { const i = String(k).indexOf('|'); if (i >= 0) keys.set(String(k), { host: String(k).slice(0, i), sid: String(k).slice(i + 1) }); }
    const still = new Set(walking ? owed.map(String) : []);
    let healed = 0, sent = 0, seen = 0;
    for (const [k, c] of keys) {
      if (skip.has(k)) { still.add(k); continue; }   // V1: a doubled conversation skipped as live is OWED — never «done» past it
      const h = healTyped(c.sid, c.host, null); healed += h.healed; sent += h.sent; seen++;
      if (h.more) still.add(k); else still.delete(k);   // more doubles than one call takes: owed again
    }
    let list = [...still], to = next;
    if (list.length > TYPED_OWED_MAX) { list = []; to = 0; }   // more owed than the mark keeps: the walk starts again from the table's start (it meets them again)
    S.putMeta.run('typedHealAt', String(to));
    S.putMeta.run('typedHealOwed', JSON.stringify(list));
    const done = to >= top && !list.length;
    if (done) S.putMeta.run('typedHealed', String(Date.now()));   // once: the walk ended and nothing is owed
    return { healed, sent, convs: seen, done, waits: !done && to >= top && list.every((k) => skip.has(k)), at: to, top };
  });
}

/** A conversation's rows out of the table and its FTS (the caller holds the transaction). */
function dropRowsOf(sid, host) { const rows = S.msgsOf.all(String(sid), host || ''); for (const r of rows) S.delMsgFts.run(r.id, M.segment(r.body)); S.delMsgs.run(String(sid), host || ''); return rows.length; }
/** B-437e unit 1 B2: THE TURNS A TAKE-BACK TOOK OUT ARE FOUND NO MORE. Their rows were laid while they stood. `spans` = when those turns were
 *  written ([{ after, before }] in ms, read from the files themselves: the store's takenBackSpans) — never judged by what this read
 *  holds: it is bounded, and says nothing of a row it does not show. A row the read does hold stays, and so do the words a live card
 *  still holds (`keep`). The caller holds the transaction. */
function dropTakenBack(sid, host, msgs, keep, spans) {
  const has = new Set([...(Array.isArray(keep) ? keep : []).map((k) => coreMid(k)), ...msgs.map((m) => M.heldName(coreMid(m.mid || m.id), m.ts))]);
  let n = 0;
  for (const s of spans) for (const r of S.msgsBetween.all(String(sid), host || '', s.after, s.before)) if (!has.has(M.heldName(r.mid, r.ts))) { S.delMsgFts.run(r.id, M.segment(r.body)); S.delMsg.run(r.id); n++; }
  return n;
}
/** ROW B-a417 (主开发 r19396): WHAT IS GONE FROM A CONVERSATION'S FILE IS FOUND NO MORE. A program may take rows out of its own file (the harness's store says so: `rowsOfRecords`), and the index only ever added: a person who had
 *  removed something found it again, and the hit led nowhere. A row goes if its name is an id that the program itself gave a record, and no record of that id stands in the part of the file that was read.
 *   · THE FILE'S RECORDS SAY IT, NEVER THE LIST OF CARDS (主开发 r19401): what is written there and shown nowhere is found as ever. The records at hand are asked first (`held`); before a row goes, every line of that part is
 *     read once more (`everyLine`), for a list leaves a helper's lines out. A file that cannot be read then takes nothing.
 *   · A FILE THAT ONLY GROWS costs one count over the table's own key and not one byte: as many rows of such names as the read has cards with words (`named`) says that none is gone, and no record is asked for its id.
 *   · WHAT WAS TOLD LIVE AND NEVER WRITTEN IS NOT GONE: a row told after the file's last write (`mtime`) stays till the file is written again. A paired machine's copy comes later than its file, so there the last card is the bound,
 *     less CLOCKS: its records wear that machine's clock, and a word told here may wear this one's.
 *   · TWO FILES OF ONE CONVERSATION on one machine: nothing is judged once both were read here, for neither speaks of what the other holds, and one that does not change would never bring its words back.
 *   · A FILE READ FOR THE FIRST TIME (no `was`) speaks from its first card on: another file of the conversation may hold what stood before.
 *   · OF A LONG FILE THE END ALONE IS READ (`from`: the byte it begins at), and a row above it is not gone. Moments do not say what stands above: a program may write old rows once more, further down. So only what was written since
 *     the last read (`was`: the file's size and time then) is judged, for that was written behind that read's end, and only where that end lies in this read, with room for what was taken out before it (ROOM). What stood
 *     there at the last read already and was cut since stays (LEFT, by name: how much was written in its last minutes is not known).
 *  A conversation that runs is not judged: its file may not hold yet what its page shows. The caller holds the transaction → { gone: how many went } | { goneUnread: why the file could not be read again; none went } | null */
const ROOM = 1024 * 1024, CLOCKS = 10 * 60000;
function dropGone(sid, host, names, msgs, named, { file, from, was, mtime, held, everyLine }) {
  const owned = (mid) => names.some((n) => mid.startsWith(n));   // an id of the program's own
  let first = Infinity, last = 0;
  for (const m of msgs) { const ts = Number(m.ts) || 0; if (ts && owned(coreMid(m.mid || m.id))) { if (ts < first) first = ts; if (ts > last) last = ts; } }
  last = host ? last - CLOCKS : mtime;
  const ranges = names.map((n) => [String(sid), host || '', n, n.slice(0, -1) + ';']);   // «;» is the character behind «:»
  if (from > 0) { if (!was || !(was.size - from >= ROOM)) return null; first = was.mtime; }
  else if (ranges.reduce((n, r) => n + S.countNamed.get(...r).n, 0) === [...named].filter(owned).length) return null;
  else if (was) first = 0;
  if (S.otherFile.get(String(sid), host || '', file)) return null;
  const missing = []; if (first <= last) for (const r of ranges) for (const x of S.namedBetween.iterate(...r, first, last)) if (!named.has(x.mid)) missing.push(x);
  let gone = missing;
  try { for (const ids of [held, everyLine]) if (gone.length) { const of = ids(); gone = gone.filter((x) => !of.has(x.mid) && !of.has(x.mid.replace(/\.\d+$/, ''))); } } catch (e) { return { goneUnread: codeOf(e) }; }   // a record's second card wears its id and a number (src/message-window.js _nextId)
  for (const x of gone) dropRow(x.id);
  return gone.length ? { gone: gone.length } : null;
}
/** Clear a conversation's rows (its transcript is gone; a rebuild of one). */
function clearConversation({ sid, host = '' } = {}) {
  return tx(() => {
    const rows = S.msgsOf.all(String(sid), host || '');
    for (const r of rows) S.delMsgFts.run(r.id, M.segment(r.body));
    S.delMsgs.run(String(sid), host || '');
    S.delCursors.run(String(sid), host || '');
    return { removed: rows.length };
  });
}

/** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED (`ids`): their messages, whichever machine they ran on, and the texts of the files they made, by the id that noted them; `spans` = [[id, from, until]]: of a window that two conversations had, those of the files last written in that time (until null: up to now). The bytes go too, not the rows alone: what is deleted is written over
 *  (secure_delete, as the index is opened: `openOnce`), and the log beside the file is emptied. The word index keeps the bare words in its older parts until they are merged: `mergeWords` does that behind it, a step a turn, for it reads and writes all of them */
function forgetConversations({ ids = [], spans = [] } = {}) {
  const msgs = db.prepare('SELECT id, body FROM msg WHERE sid = ?'), arts = db.prepare('SELECT id, body, mtime FROM art WHERE sessionId = ?'), delMsgs = db.prepare('DELETE FROM msg WHERE sid = ?'), delCursors = db.prepare('DELETE FROM cursor WHERE sid = ?');
  let n = 0; const dropArt = (r) => { if (r.body) S.delArtFts.run(r.id, M.segment(r.body)); S.delArt.run(r.id); n++; };
  tx(() => {
    for (const id of ids.map(String)) {
      for (const r of msgs.all(id)) { S.delMsgFts.run(r.id, M.segment(r.body)); n++; }
      delMsgs.run(id); delCursors.run(id);
      for (const r of arts.all(id)) dropArt(r);
    }
    for (const [id, from, until] of spans) for (const r of arts.all(String(id))) if (r.mtime >= from && (until === null || r.mtime <= until)) dropArt(r);
  });
  try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* a reader holds it: the next checkpoint */ }
  if (n) mergeWords();
  return { removed: n };
}
const MERGE_PAGES = 500, MERGE_REST_MS = 25;
let merging = null;
/** the word index's parts made one, MERGE_PAGES pages at a time with a rest between, so a query or a message that comes meanwhile goes in between: what was deleted stands in none of them then. One at a time; asked again while it runs, it begins anew behind it */
function mergeWords() {
  if (merging) { merging.again = true; return; }
  const me = merging = { again: false, left: ['msg_fts', 'art_fts'], first: true };
  const step = () => {
    if (!db || disabled || closing()) { merging = null; return; }
    const t = me.left[0];
    try {
      const was = Number(db.prepare('SELECT total_changes() AS n').get().n);
      db.prepare(`INSERT INTO ${t} (${t}, rank) VALUES ('merge', ?)`).run(me.first ? -MERGE_PAGES : MERGE_PAGES);
      me.first = false;
      if (Number(db.prepare('SELECT total_changes() AS n').get().n) - was < 2) { me.left.shift(); me.first = true; }
    } catch { me.left.shift(); me.first = true; }   // (the next deletion begins it anew; and the parts are merged with age all the same)
    if (me.left.length) { setTimeout(step, MERGE_REST_MS); return; }
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* the next checkpoint */ }
    merging = null; if (me.again) mergeWords();
  };
  setTimeout(step, MERGE_REST_MS);
}

/** THE BACKFILL STEP: one conversation through its harness's own reader. */
async function indexConversation({ sid, host = '', backend, cwd = '', live = false, maxBytes = 512 * 1024 * 1024, sent = null, keepTyped = null, present = null, packed = null } = {}) {
  if (packed) { const c = S.cursor.get(packed.file), as = { done: 'same', failed: 'failed-before', 'too-large': 'too-large' }[c && c.mtime === packed.mtime ? c.state : '']; return { skipped: as || 'packed', file: packed.file }; }   // (row B-333c: a copy that lies packed, as it was read before that; its time stays the plain one's)
  const harnesses = require('./harnesses');
  const store = harnesses.has(backend) ? harnesses.get(backend).store : null;   // (one that a plugin brought is not registered in this thread: what VibeSpace keeps of it is handed over by the hub, `indexKept`)
  if (!store || typeof store.locate !== 'function' || typeof store.createReader !== 'function') return { skipped: 'no-reader' };
  let file = null;
  if (present && typeof store.noteFetched === 'function') store.noteFetched(sid, present);   // B-437e unit 1 B2: the hub's list saw a later file of this conversation; this thread walked before and would not look again
  try { file = store.locate(sid, cwd); } catch { file = null; }
  if (!file) return { skipped: 'no-transcript' };
  let st; try { st = fs.statSync(file); } catch { return { skipped: 'no-transcript' }; }
  const kept = S.cursor.get(file), cur = kept && kept.state === 'part' && require('./discovery-facts').ZSTD_SUPPORTED ? null : kept;   // 'part': all of it was read that a Node with no unpacker can read; on one that has it the conversation is read as if for the first time
  const mtime = Math.floor(st.mtimeMs);
  const reread = !!cur && cur.state === 'migrated'; // B-b291 cure r2: written by the release before the schema step — read again, its rows replaced
  if (cur && !reread && cur.size === st.size && cur.mtime === mtime) return { skipped: cur.state === 'trying' || cur.state === 'failed' ? 'failed-before' : cur.state === 'too-large' || cur.state === 'serve-backed' ? cur.state : 'same', file };
  if (live && cur && (cur.state === 'done' || cur.state === 'part')) return { skipped: 'live', file }; // a live conversation's new cards arrive through appendMessages
  if (cur && cur.state === 'trying') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'failed'); return { skipped: 'failed-before', file }; }
  if (st.size > maxBytes) { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'too-large'); return { skipped: 'too-large', file }; }
  const shape = { backend, backendSessionId: sid, cwd, host: host || null, buffer: '' };
  const reader = store.createReader(shape, sid, { buffersDir });
  // B-437e unit 1 B2: WHEN THE TURNS A TAKE-BACK TOOK OUT WERE WRITTEN, asked at the first whole read of the file it began (one that was cut off,
  // refused, or lacked a file of it dropped nothing), and before the two steps below: it may unpack the file gone back to (never under the
  // «trying» mark), and raw() reads in the step that comes back from unpackHere
  const back = (!cur || cur.state !== 'done') && typeof store.wentBack === 'function' && store.wentBack(file) ? await store.takenBackSpans(sid) : { spans: [], missed: null }, { spans } = back;
  // B-574d (主开发 r15547): a compressed record is unpacked HERE first (this thread is its own), then read; before the «trying» mark: it
  // holds no more than its pieces. One this machine shows to nobody is not searched either: too large, or with no text in it, for good
  // (until the file changes); a Node that cannot unpack, until it is newer (no mark: looked at again)
  if (typeof reader.unpackHere === 'function') {
    try { await reader.unpackHere(); } catch (e) {
      if (e && e.code === 'EZSTUNSUPPORTED') return { skipped: 'cannot-unpack', file };
      if (e && e.code === 'EZSTBIG') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'too-large'); return { skipped: 'too-large', file }; }
      if (e && e.code === 'EZSTBAD') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'failed'); return { skipped: 'failed-before', file }; }
      throw e;
    }
  }
  S.putCursor.run(file, sid, host, st.size, mtime, cur ? cur.lines : 0, 'trying'); // committed (autocommit): a death on this file is remembered
  if (typeof reader.prepare === 'function') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'serve-backed'); return { skipped: 'serve-backed', file }; }
  const mm = require('./normalizers').createMessageManager(backend, 'ix', { threadId: sid });
  const records = reader.raw() || [], ids = store.rowsOfRecords || null, from = ids ? ids.beginsAt(records) : null, keysOf = (list) => new Set(list.map((r) => mm.constructor.recordKey(r)));
  await SP.withRows(Array.isArray(sent) ? sent : [], () => mm.convertHistoryAsync(records));   // B-9a2e: VibeSpace's own record of this conversation, handed as data
  const msgs = mm.messages || [];
  let healed = 0, gone = null;
  const whole = !reader.notLoaded;   // r15844: a file of it that did not come (its copy tidied away between the unpacking and this read, its storage refusing): what was read is searched, and it is read again at the next walk (size -1: no file has it) — «done» is said of a whole read alone
  // THE STATE IT IS LEFT IN (主开发 r16162): «done» says that nothing of it is owed. A taken-back turn's time that was not read for a cause that
  // passes: read again at the next walk, as a file that did not come. A file of it this Node cannot unpack: 'part', left alone here
  const part = back.missed === 'node' || (reader.refusedParts || []).some((p) => p.readerCause === 'cannot-unpack'), read = whole && back.missed !== 'passes';
  const rows = tx(() => { if (reread && whole) dropRowsOf(sid, host); else if (spans.length) dropTakenBack(sid, host, msgs, keepTyped, spans); const named = read && from !== null && !keepTyped ? new Set() : null, n = insertMessages(sid, host, backend, msgs, named); if (named) gone = dropGone(sid, host, ids.names, msgs, named, { file, from, was: cur, mtime, held: () => keysOf(records), everyLine: () => keysOf(ids.everyLine(file, from)) }); healed = healTyped(sid, host, keepTyped).healed; S.putCursor.run(file, sid, host, read ? st.size : -1, mtime, msgs.length, read ? (part ? 'part' : 'done') : reread ? 'migrated' : 'not-read'); return n; });   // B-8685: the record rows written, the hash rows they double go (at this read)
  return { rows, parsed: true, cards: msgs.length, file, bytes: st.size, ...(read ? (part ? { part } : {}) : { notRead: reader.notLoadedWhy || reader.notLoaded || 'the times of the taken-back turns' }), ...(healed ? { healed } : {}), ...gone };
}

// ── A CONVERSATION THAT ITS PROGRAM GIVES NO FILE OF (row B-333c): its messages are handed over by the hub, out of the record that VibeSpace keeps (src/server/search-kept.js), a portion at a time and in their order.
// Its cursor is of that record and not of a file (`kept:…`): `mtime` = how the record stood (its mark, never a number), `lines` = the place behind the last portion, 'reading' till the last one is in. Each portion is one transaction with
// its place, so a hub that ends in between goes on there, and no message has a second row.
const keptAs = (backend, sid, host = '') => `kept:${backend || ''}:${sid}${host ? `@${host}` : ''}`;
/** how far it was read → { mark, from, done } */
function keptState({ sid, host = '', backend = null } = {}) { const c = S.cursor.get(keptAs(backend, sid, host)); return c && typeof c.mtime === 'string' ? { mark: c.mtime.slice(1), from: Number(c.lines) || 0, done: c.state === 'done' } : { mark: '', from: 0, done: false }; }
/** one portion: what a message says now is its row, though another release had it otherwise (a secret taken out of a run that ended). `next`: the place behind it, null: that was the last one */
function indexKept({ sid, host = '', backend = null, mark = '', next = null, msgs = [] } = {}) {
  return tx(() => {
    for (const m of msgs) { const mid = coreMid(m.mid), was = M.bareMid(mid) ? null : S.oneMsg.get(String(sid), host || '', mid); if (was && was.body !== judgeRow(mid, M.textOf(m), groupOfCard(m))) dropRow(was.id); }
    const rows = insertMessages(String(sid), host, backend, msgs); S.putCursor.run(keptAs(backend, sid, host), String(sid), host || '', 0, `m${mark}`, Number(next) || 0, next === null ? 'done' : 'reading'); return { rows };
  });
}

function removeArtifactRow(host, p) {
  const old = S.artOf.get(host || '', p);
  if (!old) return false;
  if (old.body) S.delArtFts.run(old.id, M.segment(old.body));
  S.delArt.run(old.id);
  return true;
}

/** (Re)index one file a conversation produced. Local files only (host ''):
 *  a remote file is never fetched for the index's sake. */
async function indexArtifact({ sessionId = null, host = '', path: p } = {}) {
  if (typeof p !== 'string' || !p.startsWith('/')) return { skipped: 'bad-path' };
  if (host) return { skipped: 'remote' };
  let st; try { st = fs.statSync(p); } catch { return { removed: tx(() => removeArtifactRow(host, p)) }; }
  if (!st.isFile()) return { skipped: 'not-a-file' };
  const old = S.artOf.get('', p);
  const mtime = Math.floor(st.mtimeMs);
  if (old && old.mtime === mtime) return { skipped: 'same' };
  const k = M.kindOf(p);
  let r;
  if (!k.kind) r = k;
  else if (k.kind === 'docx') {
    let text = null;
    try { if (st.size <= 16 * M.MAX_ARTIFACT_BYTES) text = (await require('mammoth').extractRawText({ path: p })).value; } catch { text = null; }
    r = M.artifactTextOf({ path: p, text });
  } else {
    const fd = fs.openSync(p, 'r');
    // r7700 / r7717: the head WHOLE or «not read» — a shorter answer indexed a cut text as the file's; the throw (ESHORTREAD) is the op's
    // own refusal (no row written: the next look indexes it again)
    try { const b = Buffer.alloc(Math.min(st.size, M.MAX_ARTIFACT_BYTES)); readWholeSync(fd, b, 0, b.length, 0, 'an artifact\'s text'); r = M.artifactTextOf({ path: p, bytes: b }); } finally { fs.closeSync(fd); }
  }
  return tx(() => {
    removeArtifactRow('', p);
    const body = r.text || '';
    const ins = S.insArt.run(sessionId, '', p, mtime, r.kind || null, r.skipped || null, body);
    if (body) S.ftsArt.run(ins.lastInsertRowid, M.segment(body));
    return { kind: r.kind || null, skipped: r.skipped || null, bytes: Buffer.byteLength(body) };
  });
}

function removeArtifact({ host = '', path: p } = {}) { return { removed: tx(() => removeArtifactRow(host, p)) }; }

/** The backfill's housekeeping: a local file gone since it was indexed leaves the index. */
function sweepArtifacts() {
  const gone = db.prepare("SELECT path FROM art WHERE host = ''").all().filter((r) => !fs.existsSync(r.path)).map((r) => r.path);
  if (gone.length) tx(() => { for (const p of gone) removeArtifactRow('', p); });
  return { removed: gone.length };
}

/** THE QUERY: the index answers whole — a query never reads a transcript. */
function search({ q = '', scope = 'all', limit = 50, offset = 0 } = {}) {
  const t0 = Date.now();
  const match = M.queryFor(q);
  const terms = M.highlightTerms(q);
  const lim = Math.max(1, Math.min(200, Number(limit) || 50)), off = Math.max(0, Number(offset) || 0);
  const out = { hits: [], total: 0, groups: [] };
  if (!match) return { ...out, took: Date.now() - t0, empty: 'no-words' };
  // conversations first (GROUP BY: one dominant conversation never hides the others), best bm25 then recency;
  // then ≤ PER hits of each chosen conversation
  const PER = 20, SCORED = 200000; // a LIMITed subquery: bm25() cannot sit inside an aggregate, and the bound caps one query's work
  const groups = [];
  if (scope === 'all' || scope === 'chats') {
    for (const g of db.prepare('SELECT sid, host, MIN(score) AS best, MAX(ts) AS ts, COUNT(*) AS n FROM (SELECT m.sid AS sid, m.host AS host, m.ts AS ts, bm25(msg_fts) AS score FROM msg_fts JOIN msg m ON m.id = msg_fts.rowid WHERE msg_fts MATCH ? LIMIT ' + SCORED + ') GROUP BY sid, host').iterate(match)) groups.push({ kind: 'message', ...g });
  }
  if (scope === 'all' || scope === 'artifacts') {
    for (const g of db.prepare("SELECT sid, host, MIN(score) AS best, MAX(ts) AS ts, COUNT(*) AS n FROM (SELECT COALESCE(a.sessionId, '') AS sid, a.host AS host, a.mtime AS ts, bm25(art_fts) AS score FROM art_fts JOIN art a ON a.id = art_fts.rowid WHERE art_fts MATCH ? LIMIT " + SCORED + ') GROUP BY sid, host').iterate(match)) groups.push({ kind: 'artifact', ...g });
  }
  groups.sort((x, y) => (x.best - y.best) || (y.ts - x.ts));
  out.total = groups.reduce((n, g) => n + g.n, 0);
  // the hits of ALL the chosen conversations by one walk over the word's matches (asked one conversation after the other each of them walked all: a word that stands everywhere took seconds)
  const picked = groups.slice(off, off + lim), chats = picked.filter((g) => g.kind === 'message'), hitsOf = new Map();
  if (chats.length) for (const r of db.prepare(`SELECT m.sid, m.host, m.backend, m.mid, m.ts, m.role, m.body, m.who, m.struck FROM (SELECT id, k FROM (SELECT id, sid, host, ROW_NUMBER() OVER (PARTITION BY sid, host ORDER BY score, ts DESC) AS k FROM (SELECT m.id AS id, m.sid AS sid, m.host AS host, m.ts AS ts, bm25(msg_fts) AS score FROM msg_fts JOIN msg m ON m.id = msg_fts.rowid WHERE msg_fts MATCH ? LIMIT ${SCORED})) WHERE k <= ${PER} AND (sid, host) IN (VALUES ${chats.map(() => '(?, ?)').join(', ')})) x JOIN msg m ON m.id = x.id ORDER BY x.k`).iterate(match, ...chats.flatMap((g) => [g.sid, g.host]))) { const k = `${r.host}|${r.sid}`; if (!hitsOf.has(k)) hitsOf.set(k, []); hitsOf.get(k).push(r); }
  const artHits = db.prepare("SELECT a.sessionId, a.host, a.path, a.mtime, a.kind, a.body, bm25(art_fts) AS score FROM art_fts JOIN art a ON a.id = art_fts.rowid WHERE art_fts MATCH ? AND COALESCE(a.sessionId, '') = ? AND a.host = ? ORDER BY score, a.mtime DESC LIMIT ?");
  for (const g of picked) {
    out.groups.push({ kind: g.kind, sid: g.sid || null, host: g.host, count: g.n });
    if (g.kind === 'message') for (const r of hitsOf.get(`${g.host}|${g.sid}`) || []) out.hits.push({ kind: 'message', sid: r.sid, host: r.host, backend: r.backend, uuid: r.mid, ts: r.ts, role: r.role, ...(r.role === 'user' && r.who ? { other: r.who } : {}), ...(r.struck ? { struck: true } : {}), snippet: M.snippetOf(r.body, terms) }); // other (B-19bd): nobody typed it — whose words it is
    else for (const r of artHits.iterate(match, g.sid, g.host, PER)) out.hits.push({ kind: 'artifact', sessionId: r.sessionId, host: r.host, path: r.path, mtime: r.mtime, fileKind: r.kind, snippet: M.snippetOf(r.body, terms) });
  }
  return { ...out, took: Date.now() - t0 };
}

function status() {
  const n = (sql) => db.prepare(sql).get().n;
  let bytes = 0;
  for (const f of [DB_FILE, DB_FILE + '-wal']) { try { bytes += fs.statSync(f).size; } catch { } }
  const lb = S.getMeta.get('lastBuild');
  return {
    rows: n('SELECT COUNT(*) AS n FROM msg'), artifacts: n("SELECT COUNT(*) AS n FROM art WHERE body != ''"), conversations: n("SELECT COUNT(*) AS n FROM cursor WHERE state IN ('done', 'part')"),
    textBytes: n('SELECT COALESCE(SUM(LENGTH(CAST(body AS BLOB))), 0) AS n FROM msg') + n('SELECT COALESCE(SUM(LENGTH(CAST(body AS BLOB))), 0) AS n FROM art'),
    bytes, lastBuild: lb ? Number(lb.v) : null, skipped: db.prepare("SELECT state, COUNT(*) AS n FROM cursor WHERE state NOT IN ('done', 'part') GROUP BY state").all(), userVersion: SCHEMA_VERSION,
  };
}

/** Rebuild: every row and cursor dropped; the owner walks again. */
function drop() {
  tx(() => { for (const t of ['msg', 'art', 'cursor']) db.exec(`DELETE FROM ${t}`); db.exec("INSERT INTO msg_fts (msg_fts) VALUES ('delete-all')"); db.exec("INSERT INTO art_fts (art_fts) VALUES ('delete-all')"); db.exec("DELETE FROM meta WHERE k = 'lastBuild'"); }); // cure 2: the last build goes with the rows (a worker started again mid-walk brings none back)
  try { db.exec('VACUUM'); } catch { }
  return { dropped: true };
}

function closeDb() {
  if (db) { try { db.close(); } catch { } db = null; }
  Atomics.store(ctl, 0, 1);
  Atomics.notify(ctl, 0);
}

function failed(e) {
  const code = codeOf(e);
  disabled = true;
  if (db) { try { db.close(); } catch { } db = null; }
  if (code === 'SQLITE_FULL' || code === 'ENOSPC' || code === 'EDQUOT') removeDbFiles();
  state('disabled', { reason: code === 'SQLITE_BUSY' || code === 'SQLITE_LOCKED' ? 'locked-by-another-server' : 'write-failed', code, detail: String((e && e.message) || e).slice(0, 200) });
}

if (!disabled) {
  try { const { rebuilt, migrated } = open(); state('ready', { rebuilt, migrated, ...status() }); } catch (e) { failed(e); }
}

/** a conversation's file is read, and where it was not, `had`: does the index have words of it all the same, heard live or read before that */
const readOrHad = async (q) => { const r = await indexConversation(q); return r && r.skipped && !['same', 'live'].includes(r.skipped) && S.anyMsg.get(String(q.sid), q.host || '') ? { ...r, had: true } : r; };
const OPS = { keptState, indexKept, appendMessages, missingOf, rekeyMessages, dropMessages, healTypedRows, healTypedAll, clearConversation, forgetConversations, mergeState: () => ({ merging: !!merging, overwrites: !!db && Number(db.prepare('PRAGMA secure_delete').get().secure_delete) === 1 }), indexConversation: readOrHad, indexArtifact, removeArtifact, sweepArtifacts, search, status, drop, setCleared, addCleared,
  noteBuild: ({ at } = {}) => { S.putMeta.run('lastBuild', String(Number(at) || Date.now())); return { ok: true }; } };

// ONE FIFO: an async op (a parse) holds the queue until it is done.
let chain = Promise.resolve();
parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return; // the memory census (src/worker-memory.js) — answered at once, never queued behind the FIFO
  const { id, op, payload } = msg || {};
  // close at once, between two statements (this thread runs one thing at a time): an op still queued finds no db and says so
  if (op === 'close') { closeDb(); post({ id, ok: true, result: { closed: true } }); return; }
  chain = chain.then(async () => {
    if (disabled || !db || closing()) { post({ id, ok: false, error: { message: 'search index unavailable', reason: disabled ? 'disabled' : 'closing' } }); return; }
    try {
      if (!OPS[op]) throw Object.assign(new Error(`unknown op ${op}`), { code: 'EBADOP' });
      post({ id, ok: true, result: await OPS[op](payload || {}) });
    } catch (e) {
      const code = codeOf(e);
      if (/^SQLITE_(FULL|IOERR|READONLY|CANTOPEN|BUSY|LOCKED|CORRUPT|NOTADB)/.test(code) || e.code === 'ENOSPC' || e.code === 'EDQUOT') failed(e);
      post({ id, ok: false, error: { message: String((e && e.message) || e).slice(0, 300), code } });
    }
  });
});
