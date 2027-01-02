'use strict';
/**
 * record-form.js — WHAT VIBESPACE KEEPS OF A CARD IN A CONVERSATION's RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A conversation is a list of cards, and until now that list stood in the hub's memory alone: each opening read the program's file, or our own lines, and made it anew. The record is a small database a conversation, made from
 * those sources by a thread of its own: a copy that can be made again at any time, never the truth.
 *   · A CARD KEEPS ITS WORDS, the person's and the agent's, whole. What a tool was handed and gave back is cut (KEEP), a picture is a note of its size: the page fetches the whole card from its source when somebody unfolds it.
 *     Where VibeSpace alone has the conversation there is no such source, and everything is kept whole (`all`).
 *   · ITS NAME is the card's id without the window it stands in. One name, one card, for good: nothing here counts.
 *   · `rev` IS A DIGEST OF THE CARD AS IT IS DRAWN, made by ONE function for a live card and for a row, so that the two can be compared: the same name and the same `rev` is the same card, and a page does not touch it.
 *   · THE FORM HAS A NUMBER. A record of another form is made again, never read.
 * This file is PURE: names, cuts, digests, the tables' words. Who writes and who reads: src/record-worker.js, src/server/conversation-record.js.
 */
const crypto = require('crypto');
const zlib = require('zlib');
const { rowOf: homeOf } = require('./card-homes.js');
const { takenBack } = require('./card-search-text.js');

const FORM = 3;
/** characters: what a tool was handed, what it gave back; `each`: what a single text among many keeps when the whole is used up */
const KEEP = Object.freeze({ input: 2048, output: 1024, each: 64 });

/** the id of a card without its window → its name */
const nameOf = (id, sessionId) => { const s = String(id == null ? '' : id), p = `${sessionId}:`; return s.startsWith(p) ? s.slice(p.length) : s; };

/** every text in a value, in its order, up to `most` characters together → [the value, how many characters went]; what went is put to `away`, for the digest of the whole */
function cutTexts(value, most, away = []) {
  let left = most, gone = 0;
  const walk = (v) => {
    if (typeof v === 'string') {
      const n = v.length <= left ? v.length : Math.min(v.length, Math.max(KEEP.each, left));
      left = Math.max(0, left - n); gone += v.length - n; if (n < v.length) away.push(v.slice(n));
      return n === v.length ? v : v.slice(0, n);
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return [walk(value), gone];
}
/** a picture whose bytes go, with what its row needs of them (`sum`): a card that is kept whole in a maker's state carries them nowhere (src/record-pass.js) → the block, or null: there is nothing to take out */
const withoutBytes = (b) => (b && (b.type === 'image' || typeof b.data === 'string') && typeof b.data === 'string' && b.data.length > 256 ? { ...b, data: '', away: b.data.length, sum: digest(b.data) } : null);
const WORDS = new Set(['text', 'thinking']);
/** one block of a card as it is kept → [block, how many characters went] */
function cutBlock(b, away) {
  if (!b || typeof b !== 'object') return [b, 0];
  if (WORDS.has(b.type)) return [b, 0];
  if (b.type === 'image' || typeof b.data === 'string') { const { data, sum, ...rest } = b, n = typeof data === 'string' ? data.length : 0; if (sum) { away.push(sum); return [{ ...rest, data: '' }, b.away]; } if (n) away.push(digest(data)); return [n ? { ...rest, data: '', away: n } : b, n]; }   // `away`: it stands in the source
  let gone = 0; const out = { ...b };
  for (const [k, most] of [['input', KEEP.input], ['output', KEEP.output]]) if (out[k] != null) { const [v, n] = cutTexts(out[k], most, away); out[k] = v; gone += n; }
  return [out, gone];
}

/** WHAT A CARD SAYS OF ITSELF AND WHAT ONLY ITS LIST SAYS: its id, its line and its turn's number are columns of a row, and no part of its body; so are a record's own id, what the hub notes beside a card, and what a row says of itself (`cardOf`) */
const NOT_BODY = new Set(['id', 'srcLine', 'turnIndex', 'uuid', 'saidAbove', 'cut', 'rev']);
/** a card → { body, fat, rest }: as it is kept, how many characters stand in its source alone, and a digest of those */
function keptOf(card, { all = false } = {}) {
  const body = {}, away = []; let fat = 0;
  for (const [k, v] of Object.entries(card)) {
    if (NOT_BODY.has(k) || v == null || typeof v === 'function') continue;
    if (all) { body[k] = v; continue; }
    if (k === 'content' && Array.isArray(v)) { body.content = v.map((b) => { const [x, n] = cutBlock(b, away); fat += n; return x; }); continue; }
    if (k === 'permission' && typeof v === 'object') { const [x, n] = cutTexts(v, KEEP.input, away); body.permission = x; fat += n; continue; }
    body[k] = v;
  }
  return { body, fat, rest: away.length ? digest(away.join('\u0000')) : '' };
}
/** the same value, its keys in one order, nothing said twice as «none» → its text */
const plain = (v) => {
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : plain(x))).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] != null).sort().map((k) => `${JSON.stringify(k)}:${plain(v[k])}`).join(',')}}`;
  return JSON.stringify(v === undefined ? null : v);
};
const digest = (text, n = 12) => crypto.createHash('sha1').update(text).digest('base64url').slice(0, n);
/** the two parts of a card that a row may have cut · …and what the row kept of them, as a digest (src/card-whole.js) */
const partsOf = (card) => ({ ...(card.content != null ? { content: card.content } : {}), ...(card.permission != null ? { permission: card.permission } : {}) });
const sideOf = (body) => digest(plain([body.content, body.permission]));
/** …of what is kept: ONE function for a row and for a live card (`revOf`) */
const revOfKept = ({ body, rest }) => digest(`${rest} ${plain(body)}`);
const revOf = (card, o) => revOfKept(keptOf(card, o));

/** what a card is, as bits: asked of rows without reading their bodies */
const MARKS = Object.freeze({ rewound: 1, gone: 2, open: 4, runs: 8, streams: 16, compacted: 32 });
function marksOf(card) {
  const p = card.permission, t = card.taskInfo;
  return (card.rewound ? MARKS.rewound : 0) | (takenBack(card) ? MARKS.gone : 0) | (p && !p.resolved && !p.stale ? MARKS.open : 0) | (t && t.status === 'running' ? MARKS.runs : 0) | (card.status === 'streaming' ? MARKS.streams : 0) | (card.compacted ? MARKS.compacted : 0);
}
const BY_HUB = new Set(['task-notification', 'auto-resume', 'wakeup']), whoOf = (card) => (card.role === 'user' ? (card.peerGroup || card.peer || card.originKind === 'peer-message' ? 'peer' : card.origin || card.ownNotice || BY_HUB.has(card.originKind) ? 'hub' : 'person') : card.role === 'system' ? 'hub' : 'program');

/** A CARD AS A ROW. `ids`: does its manager stamp a record's id (src/card-homes.js rowOf); `src`, `at`: the source it came from and the place there (a byte, or the number of a wrapper's line) */
function rowOf(card, { sessionId, ids = false, src = null, at = null, all = false } = {}) {
  const kept = keptOf(card, { all }), b = Array.isArray(card.content) ? card.content[0] : null;
  return {
    name: nameOf(card.id, sessionId), turn: Number.isFinite(card.turnIndex) ? card.turnIndex : 0, role: String(card.role || ''), kind: homeOf(card, { ids }).kind, tool: card.toolName || (b && b.toolName) || null, fold: card.collapseKind || null,
    ts: Number(card.ts) || 0, src, at, line: Number.isFinite(card.srcLine) ? card.srcLine : null, marks: marksOf(card), who: whoOf(card), grp: (card.peerGroup && typeof card.peerGroup === 'object' ? card.peerGroup.id : card.peerGroup) || null, native: card.toolCallId || null, uuid: card.role === 'user' && typeof card.uuid === 'string' && card.uuid ? card.uuid : null,
    body: JSON.stringify(kept.body), fat: kept.fat, rest: kept.rest, rev: revOfKept(kept),
  };
}
/** a row whose card says this too (a mark that came when the card had left its reader): its body, its marks and its digest; what it was cut of stays as it was, by the digest of that (`rest`) */
function marked(row, fields) { const body = { ...JSON.parse(row.body), ...fields }; return { ...row, marks: marksOf(body), body: JSON.stringify(body), rev: revOfKept({ body, rest: row.rest }) }; }
/** …of a card that came back CUT from its row, and was read on with: what stands in its source alone is still what it was */
const cutAs = (row, was) => ({ ...row, fat: was.fat, rest: was.rest, rev: revOfKept({ body: JSON.parse(row.body), rest: was.rest }) });
/** …and a row as a card of the window that asks. `cut`: how much of it stands in its source alone; `rev`: what a page compares */
function cardOf(row, { sessionId }) {
  return { id: `${sessionId}:${row.name}`, srcLine: row.line == null ? null : row.line, turnIndex: row.turn, ...JSON.parse(row.body), ...(row.fat > 0 ? { cut: row.fat } : {}), rev: row.rev };
}

/** THE TABLES. `card.ord`: the place in the conversation. `laid`: a card that no source of the program's holds, behind the card `after`; `added`: fields the source lacks on a card it does hold. `src`: how far each source was read. `stop`: the newest places the
 *  maker can go on from; `part`: places from before, without what the maker knew there: from one of them on a card is read again whole (src/card-whole.js). `seen`: of a program's own file, each record by sixty-four bits of its id → the byte it begins at, more than once where it was read with other words each time (src/record-file.js). `alias`: a name from before → the card. Asked by both threads and by nobody else */
const SCHEMA = Object.freeze([
  'CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID',
  'CREATE TABLE src (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL UNIQUE, dev INTEGER, ino INTEGER, size INTEGER, mtime INTEGER, at INTEGER NOT NULL DEFAULT 0, mark TEXT)',
  'CREATE TABLE card (ord INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, turn INTEGER NOT NULL, role TEXT NOT NULL, kind TEXT NOT NULL, tool TEXT, fold TEXT, ts INTEGER NOT NULL, src INTEGER, at INTEGER, line INTEGER, marks INTEGER NOT NULL, who TEXT, grp TEXT, native TEXT, uuid TEXT, body TEXT NOT NULL, fat INTEGER NOT NULL, rest TEXT NOT NULL, rev TEXT NOT NULL)',
  'CREATE INDEX card_turn ON card (turn, ord)',
  `CREATE INDEX card_open ON card (ord) WHERE marks & ${MARKS.open | MARKS.runs}`,
  'CREATE INDEX card_at ON card (at) WHERE at IS NOT NULL',
  'CREATE INDEX card_grp ON card (grp) WHERE grp IS NOT NULL',
  'CREATE INDEX card_native ON card (native) WHERE native IS NOT NULL',
  'CREATE INDEX card_uuid ON card (uuid) WHERE uuid IS NOT NULL',
  `CREATE INDEX card_struck ON card (at) WHERE marks & ${MARKS.rewound}`,
  `CREATE INDEX card_here ON card (at) WHERE uuid IS NOT NULL AND NOT marks & ${MARKS.compacted}`,
  'CREATE TABLE turn (n INTEGER PRIMARY KEY, first INTEGER NOT NULL, ts INTEGER, till INTEGER, ended TEXT, words TEXT)',
  'CREATE TABLE laid (after TEXT NOT NULL, seq INTEGER NOT NULL, name TEXT NOT NULL UNIQUE, body TEXT NOT NULL, marks INTEGER NOT NULL, rev TEXT NOT NULL, PRIMARY KEY (after, seq)) WITHOUT ROWID',
  'CREATE TABLE added (name TEXT NOT NULL, field TEXT NOT NULL, v TEXT, PRIMARY KEY (name, field)) WITHOUT ROWID',
  'CREATE TABLE facts (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID',
  'CREATE TABLE seen (name INTEGER NOT NULL, start INTEGER NOT NULL, PRIMARY KEY (name, start)) WITHOUT ROWID',
  'CREATE TABLE stop (ord INTEGER PRIMARY KEY, places TEXT NOT NULL, state BLOB NOT NULL)',
  'CREATE TABLE part (ord INTEGER PRIMARY KEY, places TEXT NOT NULL)',
  'CREATE TABLE alias (old TEXT PRIMARY KEY, name TEXT NOT NULL) WITHOUT ROWID',
]);
/** WHAT A READER KNOWS AT A PLACE (`stop.state`), as it lies in the record: packed, for it says the same names again and again. A ninth is left of it, in a millisecond or two; it was two thirds of a short conversation's record */
const packed = (bytes) => zlib.deflateRawSync(bytes, { level: 1 }), unpacked = (blob) => zlib.inflateRawSync(Buffer.from(blob));
const CARD_COLUMNS = Object.freeze(['name', 'turn', 'role', 'kind', 'tool', 'fold', 'ts', 'src', 'at', 'line', 'marks', 'who', 'grp', 'native', 'uuid', 'body', 'fat', 'rest', 'rev']);

/** WHOSE RECORD: the program, the machine, the conversation and, for a helper's, its own id; `folder`: that of the program's own file, for a copied one may go on in two of them → the stem of its file. Its `made` number is part of the file's name: a record that is made again is another file, and nothing is ever renamed over one that is open */
const stemOf = ({ program, host = '', conv, helper = '', folder = '' }) => crypto.createHash('sha256').update(JSON.stringify([String(program), String(host || ''), String(conv), String(helper || ''), ...(folder ? [String(folder)] : [])])).digest('hex').slice(0, 32);
const fileOf = (stem, made) => `${stem.slice(0, 2)}/${stem}.${Number(made)}.db`;
const fileIn = (name) => { const m = /^([0-9a-f]{32})\.(\d{1,9})\.db$/.exec(String(name)); return m ? { stem: m[1], made: Number(m[2]) } : null; };

module.exports = { FORM, KEEP, MARKS, SCHEMA, CARD_COLUMNS, packed, unpacked, nameOf, withoutBytes, cutTexts, keptOf, plain, digest, partsOf, sideOf, revOf, rowOf, marked, cutAs, cardOf, marksOf, stemOf, fileOf, fileIn };
