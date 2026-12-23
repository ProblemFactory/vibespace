'use strict';
/**
 * copy-stands.js — ROW B-1309, STEP A (主开发 r16393 / r16400): A COPY OF A PAIRED MACHINE's FILE THAT STANDS STILL. The file of the
 * conversation became another one there (replaced, or rewritten) and did not land here: this hub keeps its last copy as it stood. TWO WORDS:
 * 'large' — the file is past the fetch's bound, no look brings it whole; 'waits' — it is not, and the next look that reads it whole lands it.
 * That is one fact, the HUB's own, by machine, program, conversation and FILE — a Codex conversation of three files may have its first one
 * stand still. PURE of any program: src/hosts.js notes it at the end of each look at a machine, and writes it into the copy's own record
 * (`stands` in its .meta), so a hub started again with the machine off says it too, and the sweep by age leaves such a copy alone.
 *  · THE READERS lay `standsRecord` behind the last record that file gave (src/session-store.js, src/codex-session-store.js, the older
 *    pages in src/transcript-service.js): the read is a LOADED one — never «not loaded», under which every older page was refused. They
 *    also say which conversation was read from which copy (`readBy`): a Codex fork is drawn from its parent's file too, and Claude's
 *    finder may answer with another machine's copy of the same conversation — the state of that copy is theirs as well.
 *  · ONE WINDOW READS ONE SOURCE: while a conversation's note stands its machine's agent is not asked for it (transcript-service tryDevice) —
 *    but by a window that agent drew itself, from the file that is there now, while the copy here was of another: its pages stay the agent's.
 *  · A WINDOW THAT IS OPEN hears a change (onChange — src/ws-handler.js `history-copy-moved`; a live conversation's history is let go).
 *  · A COPY WHOSE RECORD NOBODY READ YET in this life (a fork drawn from its parent's copy, before the parent was asked for) is asked for its
 *    word at its first reader (`recordsBy`): the answer is a note like any other, so whoever was drawn meanwhile hears it.
 * STEP A3, THE LANDING. A whole file that lands over a copy is another file under the windows drawn from it. Each landing's time is kept by its copy
 * (`landed`, told by the hub's fetch; in the copy's record, so a restart forgets none), and a window carries the time its read began (`tick`) as
 * its MARK, with every ask: where any copy it was drawn from landed anew since (`movedSince`), the ask is refused by name and nothing is read
 * for it. The windows are told as of a copy that begins or ends to stand still.
 */
const MAX = 512;   // of the copies noted at once, and of the copies whose readers are kept. A note pushed out is not read again in this life (its record was read): until the next look at that copy its conversation is read as if it stood for the file, its older pages by the machine's agent
const _copies = new Map();   // the copy (its place under remote-jsonl/) → { host, backend, id, word }
const _readers = new Map();  // the copy → the conversations drawn from it that are not its own (keys, bounded)
const _read = new Map();     // the conversations whose copies' records were read in this life (bounded) → that read: from then on this note is the truth
const _known = new Map();    // the copies whose word this life knows: noted, or being read from the copy's record (bounded)
const _heard = new Set();
let _recordOf = null;        // a copy's own record → { word, landedAt, read } (src/hosts.js `_copyRecord`)
const _landed = new Map();   // the copy → when a whole file last landed over it (bounded: one that fell out counts as the newest that did)
const _begun = new Map();    // …and of one that is landing just now → { was: when the last one before it did, over: it came about, or did not }
const LANDING_WAIT_MS = 10000;   // an ask waits for one that has begun: its bytes are written in moments. Past that it is judged as one that lands
let _floor = 0, _tick = 0;
/** this hub's time, never twice the same: a read's start and a landing are always one before the other */
const tick = () => (_tick = Math.max(Date.now(), _tick + 1));
const keyOf = (host, backend, id) => `${host || ''}\n${backend || 'claude'}\n${id || ''}`;
const WORDS = Object.freeze(['large', 'waits']);
const wordOf = (v) => (WORDS.includes(v) ? v : v ? 'waits' : null);
/** a copy by its place under the hub's remote-jsonl folder, whatever way its reader spelled the folder above it; null: no copy of a machine's file */
function placeOf(fp) { const s = String(fp || '').replace(/\\/g, '/'), i = s.lastIndexOf('/remote-jsonl/'); return i < 0 ? null : s.slice(i + 14); }

const know = (at, how) => { _known.delete(at); _known.set(at, how); while (_known.size > 4096) _known.delete(_known.keys().next().value); return how; };
/** the word of one copy: it stands still ('large' / 'waits'), or it is the file's again (null). → whether that is news (whoever listens is told).
 *  `id` null: read from its record by another conversation, whose it is is not known here — its own next look says it. `old`: read from the
 *  copy's record — it stood so before this life, and what was drawn from it meanwhile was drawn without the line */
function note(fp, { host, backend = 'claude', id = null } = {}, stands = null, { old = false } = {}) {
  const at = placeOf(fp), word = wordOf(stands);
  if (!at || !host) return false;
  know(at, true);
  const had = _copies.get(at);
  if ((had ? had.word : null) === word) { if (had && id && !had.id) Object.assign(had, { backend, id }); return false; }
  _copies.delete(at);
  if (word) { _copies.set(at, { host, backend, id, word }); while (_copies.size > MAX) _copies.delete(_copies.keys().next().value); }
  const whose = new Set([...(id ? [keyOf(host, backend, id)] : []), ...(_readers.get(at) || [])]);
  tell({ host, whose, stands: !!word, old });
  return true;
}
function tell(news) { for (const fn of _heard) { try { fn(news); } catch (e) { console.warn('[copy-stands] a listener threw:', (e && (e.code || e.name)) || 'error'); } } }
/** this conversation (as its window names it) was drawn from that copy: whatever becomes of the copy is news to it. `only`: a program whose
 *  conversation is ONE file — a copy it was drawn from before is nothing to it any more */
function readBy(fp, { host = '', backend = 'claude', id } = {}, { only = false } = {}) {
  const at = placeOf(fp), k = keyOf(host, backend, id);
  if (!id) return;
  if (only) for (const [other, o] of _readers) if (other !== at && o.delete(k) && !o.size) _readers.delete(other);
  if (!at) return;   // this machine's own file: no copy, and the one it was drawn from before is let go above
  const s = _readers.get(at) || new Set();
  _readers.delete(at); _readers.set(at, s); s.add(k);
  if (_recordOf && !_known.has(at)) {   // a note made meanwhile is the newer word: this read's is dropped
    const mine = know(at, {});
    mine.read = Promise.resolve().then(() => _recordOf(fp)).then((r) => { landedAt(fp, r && r.landedAt); if (_known.get(at) === mine) note(fp, { host: at.slice(0, at.indexOf('/')), backend }, r && r.word, { old: true }); }, () => { if (_known.get(at) === mine) _known.delete(at); });
  }
  while (s.size > 64) s.delete(s.values().next().value);
  while (_readers.size > MAX) _readers.delete(_readers.keys().next().value);
}
/** a whole file lands over this copy: told before its bytes are handed on, and once more when they stand (`done`; a window read in between was
 *  read of one of the two, nobody knows which). Its windows are told then — those of a copy that stood still by the word that ends */
function landed(fp, done = false) {
  const at = placeOf(fp);
  if (!at) return;
  if (done) endBegun(at); else if (!_begun.has(at)) { const b = { was: _landed.get(at) }; b.over = new Promise((go) => { b.end = go; }); _begun.set(at, b); }
  keepLanded(at, tick());
  if (done && !_copies.has(at) && _readers.has(at)) tell({ host: at.slice(0, at.indexOf('/')), whose: new Set(_readers.get(at)), landed: true });
}
/** …one that was begun did not come about (the bytes were not written): the copy is what it was */
function notLanded(fp) {
  const at = placeOf(fp), b = endBegun(at);
  if (b && b.was === undefined) _landed.delete(at); else if (b) keepLanded(at, b.was);
}
function endBegun(at) { const b = _begun.get(at) || null; if (b) { _begun.delete(at); b.end(); } return b; }
function keepLanded(at, t) { _landed.delete(at); _landed.set(at, t); while (_landed.size > 4096) { const [old, n] = _landed.entries().next().value; _landed.delete(old); _floor = Math.max(_floor, n); } }
/** a file came where no copy was: one of several of a conversation, or the first its own machine gives of one that was read from another machine's
 *  copy. What was drawn from its others was drawn without it, and its lines are counted anew: a landing to them */
function joined(fp, { host = '', backend = 'claude', id } = {}) {
  const k = keyOf(host, backend, id);
  if (![..._readers.values()].some((s) => s.has(k))) return;
  readBy(fp, { host, backend, id }); landed(fp, true);
}
/** …as its record says it: what this life saw is the newer */
function landedAt(fp, t) { const at = placeOf(fp); if (at && Number(t) > 0 && !_landed.has(at)) { _tick = Math.max(_tick, Number(t)); keepLanded(at, Number(t)); } }   // (a clock set back since: this life's times go on from there)
/** did a whole file land over any copy this conversation is drawn from, after `t`? One that has begun counts (what is read just now is of one of
 *  the two); `whole`: only one that came about — a live history is let go for no other: what ran since is in no copy, and one that ends tells it */
function movedSince(host, backend, id, t, { whole = false } = {}) {
  const k = keyOf(host, backend, id);
  for (const [at, s] of _readers) if (s.has(k) && ((whole && _begun.has(at) ? _begun.get(at).was : _landed.get(at)) ?? _floor) > t) return true;
  return false;
}
/** the records of the copies it was drawn from that are being read just now (readBy) are home, and a landing over one of them that has begun is
 *  over (bounded): asked before a mark is judged */
async function recordsHome(host, backend, id) {
  const k = keyOf(host, backend, id), its = () => [..._readers].filter(([, s]) => s.has(k)).map(([at]) => at);
  for (const at of its()) { const how = _known.get(at); if (how && how.read) await how.read; }
  const begun = its().map((at) => _begun.get(at)).filter(Boolean);
  if (begun.length) { let t; await Promise.race([Promise.all(begun.map((b) => b.over)), new Promise((go) => { t = setTimeout(go, LANDING_WAIT_MS); })]); clearTimeout(t); }   // one wait for them all
}
/** is this a paired machine's copy at all? */
const isCopy = (fp) => placeOf(fp) !== null;
/** does this very copy stand still? */
const copy = (fp) => _copies.has(placeOf(fp));
/** does any file this conversation is drawn from stand still — one of its own, or one it was read from? */
function conversation(host, backend, id) {
  if (!id || !_copies.size) return false;
  const k = keyOf(host, backend, id);
  for (const [at, o] of _copies) if (keyOf(o.host, o.backend, o.id) === k || _readers.get(at)?.has(k)) return true;
  return false;
}
/** this conversation's records, read ONCE in this life (`read`): every asker waits for that one read. One that FAILED is no reading: the next asker reads again */
function readOnce(host, backend, id, read) {
  const k = keyOf(host, backend, id);
  let p = _read.get(k);
  if (!p) { p = Promise.resolve().then(read).catch(() => { if (_read.get(k) === p) _read.delete(k); }); _read.set(k, p); while (_read.size > 4096) _read.delete(_read.keys().next().value); }
  return p;
}
const recordsBy = (fn) => { _recordOf = fn; };
/** a removed machine's notes go with it */
function forgetHost(host) { for (const at of [..._begun.keys()]) if (at.startsWith(`${host}/`)) endBegun(at); for (const m of [_known, _landed]) for (const at of [...m.keys()]) if (at.startsWith(`${host}/`)) m.delete(at); for (const [at, o] of [..._copies]) if (o.host === host) { _copies.delete(at); _readers.delete(at); } for (const k of [..._read.keys()]) if (k.startsWith(`${host}\n`)) _read.delete(k); }
function onChange(fn) { _heard.add(fn); return () => _heard.delete(fn); }

/** THE LINE, as the hub's own record (no file has it, and it carries no time): `part` — one file of several. Null where the copy does not stand still */
function standsRecord(fp, { part = false } = {}) {
  const at = placeOf(fp), o = at ? _copies.get(at) : null;
  return o ? { type: 'system', subtype: 'vs_copy_stands', uuid: `vscopystands-${at.slice(at.lastIndexOf('/') + 1)}`, host: o.host, large: o.word === 'large', part: !!part } : null;
}
/** was the line drawn? Asked of the records a window or a live history is made of — never of what the hub knows by then */
const lineIn = (records) => Array.isArray(records) && records.some((r) => !!r && r.subtype === 'vs_copy_stands');
/** the records of ONE file's conversation with the line behind the last record of it (`of`: the file's own, in order; what follows came
 *  from the live output) → a list with it, or the very list handed where nothing stands still. ONE LIST FOR EVERY READER of the same records under the same
 *  line: what others keep by the list itself (a history's task state) is found again by the next one */
const _laid = new WeakMap();   // the list handed → { of, n: its length then, say: the line as laid, list }
function withStands(records, of, fp) {
  const line = Array.isArray(of) && of.length && Array.isArray(records) ? standsRecord(fp) : null;
  if (!line) return records;
  const had = _laid.get(records), n = records.length, say = JSON.stringify(line);
  if (had && had.of === of && had.n === n && had.say === say) return had.list;
  for (let k = of.length - 1; k >= 0; k--) { const i = records.lastIndexOf(of[k]); if (i >= 0) { const list = [...records.slice(0, i + 1), line, ...records.slice(i + 1)]; _laid.set(records, { of, n, say, list }); return list; } }
  return records;
}

module.exports = { WORDS, keyOf, wordOf, note, copy, isCopy, readBy, recordsBy, recordsHome, tick, landed, joined, notLanded, landedAt, movedSince, conversation, readOnce, forgetHost, onChange, standsRecord, lineIn, withStands };
