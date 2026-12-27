'use strict';
// THE HANDED RECORDS, THE HUB's SIDE — the ONE DRAWER of «Not delivered» (row B-5a4d, its root — 主开发 r3160's unit 1, the roads page).
// A frame the person handed to a running turn has ONE record in `<buffers>/handed/<conversation id>.json`, written by the wrapper alone
// (data/bin/chat-wrapper.js: its copy, the CLI it was handed to, its state; settled at the CLI's exit). Every road to a next wrapper
// mints a new hub id and the exit teardown removes that id's files, so the record is named by the CONVERSATION (the id the CLI resumes
// by) and the hub's HISTORY READ draws it: the stopped conversation's read-only view, an attach after a Resume, a rebuild after a hub
// restart. This module only reads.
//   warm(ids)       OFF THE LOOP, bounded: each id's file is read into a small cache — the read has FOUR replies: none (no file) ·
//                   ok · refused (the read failed, or the file is past its bound) · torn (bytes not the records' shape); a refused or
//                   torn read draws nothing and is said ONCE. Awaited where the transcript itself is warmed (the claude harness's
//                   store.warmTranscript, before the attach's rebuild and the history read).
//   recordsFor(ids) SYNCHRONOUS, from the cache only (never a read on the loop): the records of the conversation's CURRENT id and every
//                   earlier id of its chain, merged by the record's own id (a state only moves forward). An id not yet warmed draws
//                   nothing in this build and is warmed for the next.
//   drawnFor(recs)  the records to draw, as the wrapper's own copy lines: an UNDELIVERED one marked `undelivered` («Not delivered»);
//                   one still HANDED marked `unconfirmed` («Not confirmed» — its CLI died with no word: the remote and paired limit, or
//                   a wrapper killed before it could settle) — except one a LIVE wrapper still holds (handed at or after that live
//                   session's start: a frame in flight is never called unconfirmed). One its wrapper itself said `unconfirmed` is
//                   drawn while that wrapper lives too; `doubt: 'link'`: the link to its machine died under it (the page's words differ). `named`: the program has named that one since: as handed.
//   THE PICTURES (row B-3a40, 主开发 r18376). A record names each picture of its message by its file, which has a second name beside the record
//                   (`<conversation id>.img/<sha>.<ext>`; the wrapper gives it, data/bin/chat-wrapper.js). They are read here, off the loop, behind the
//                   records of one warm: the words wait for them never longer than the two seconds the records had. ONLY in the folder of the record file they stand in, ONLY by a
//                   name of the wrapper's own form, ONLY a plain file (a link is not followed) of the length the record names. Each has one of three
//                   answers: its bytes · gone (no such file, another length: «no longer kept») · LATE (not read yet, or the look failed: «could not
//                   be read just now»; the next warm looks again). At most PICTURES_MAX of them stay in memory; what goes for it is late, never gone.
//   again(…)        one message's content once more, its pictures looked at anew (a late one on a card, a press of «Send again» on it).
const fs = require('fs');
const path = require('path');
const KC = require('./kept-copies.js');

const DIRNAME = 'handed';
const FILE_MAX = 8 * 1024 * 1024;
const CACHE_MAX = 400;
const PICTURES_MAX = KC.CAP_BYTES;   // the bytes of pictures in memory, over all conversations: as many as one conversation may keep
const WARM_MS = 2000;
const RANK = { handed: 0, unconfirmed: 0.5, named: 0.7, undelivered: 1, landed: 2, 'own-turn': 2, kept: 2, resent: 2, dismissed: 2 };   // r3282: as the wrapper's — a word of the CLI or the person beats a proven absence
// = server.js BUFFERS_DIR (the wrapper's buffers' folder) — ONLY in the hub's own process: a suite or a tool that builds a history reads
// no records unless it names its own folder (`dir`), so nothing outside its scratch is ever read for it
const HUB_MAIN = (() => { try { return !!require.main && require.main.filename === path.join(__dirname, '..', 'server.js'); } catch { return false; } })();
const DEFAULT_DIR = HUB_MAIN ? path.join(__dirname, '..', 'data', 'session-buffers') : null;
const cache = new Map();      // file → { kind, records: Map }
const inflight = new Map();   // file → the read of its records in flight
const looks = new Map();      // file → { run, next }: the look at its pictures in flight, and the one behind it
const said = new Set();
const pictures = new WeakMap();   // a record → Map(keyOf → { name, data: base64 | null, gone, size, stamp }): one entry a picture, however many records of the file name it
const READ_PLAIN = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
const keyOf = (ref) => `${KC.nameOf(ref)}:${Number(ref.bytes) || 0}`;

const safeName = (id) => String(id || '').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 160);
const fileOf = (dir, id) => ((dir || DEFAULT_DIR) ? path.join(dir || DEFAULT_DIR, DIRNAME, safeName(id) + '.json') : null);
const rankOf = (r) => (r && Object.prototype.hasOwnProperty.call(RANK, r.state) ? RANK[r.state] : 0);
const sayOnce = (key, words) => { if (said.has(key)) return; said.add(key); if (said.size > 1000) said.clear(); try { console.warn(`[handed] ${words}`); } catch { } };
const idsOf = (ids) => [...new Set((Array.isArray(ids) ? ids : [ids]).filter((x) => typeof x === 'string' && x))];

async function readOne(file, fsp = fs.promises) {
  let st = null;
  try { st = await fsp.stat(file); } catch (e) { return e && e.code === 'ENOENT' ? { kind: 'none', records: new Map() } : { kind: 'refused', records: new Map(), why: (e && e.code) || 'read' }; }
  if (!st.isFile() || st.size > FILE_MAX) return { kind: 'refused', records: new Map(), why: st.isFile() ? `${st.size} bytes, past ${FILE_MAX}` : 'not a file' };
  let text = '';
  try { text = await fsp.readFile(file, 'utf8'); } catch (e) { return { kind: 'refused', records: new Map(), why: (e && e.code) || 'read' }; }
  let j = null; try { j = JSON.parse(text); } catch { j = null; }
  if (!j || typeof j !== 'object' || !Array.isArray(j.frames)) return { kind: 'torn', records: new Map() };
  const m = new Map();
  for (const r of j.frames) if (r && typeof r.msgId === 'string' && r.msgId) m.set(r.msgId, r);
  return { kind: 'ok', records: m };
}
const open = (r) => rankOf(r) < 2;   // one that may be drawn: no word of the CLI or the person has ended it
const imagesOf = (rec) => (rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : []).filter((b) => b && b.type === 'image' && KC.refOfBlock(b));
/** what the records of one file name of pictures, before any is looked at: LATE each, or as the read before found it (the name says its content) */
function picturesIn(file, got, was) {
  const all = new Map();
  for (const r of [...got.records.values()].reverse()) {   // the newest message first
    if (!open(r) || typeof r.copy !== 'string' || !r.copy.includes('"type":"kept"')) continue;
    let rec = null; try { rec = JSON.parse(r.copy); } catch { continue; }
    const m = new Map();
    for (const b of imagesOf(rec)) {
      const ref = KC.refOfBlock(b);
      if (KC.refOk(ref)) { const key = keyOf(ref); if (!all.has(key)) all.set(key, (was && was.all && was.all.get(key)) || { name: KC.nameOf(ref), data: null, gone: false, size: Number(ref.bytes) || 0, stamp: '' }); m.set(key, all.get(key)); }
      else if ('sha' in ref || 'file' in ref) sayOnce('name:' + file, `${path.basename(file)} names a picture in a form that is not the wrapper's: refused`);
    }
    if (m.size) pictures.set(r, m);
  }
  if (all.size) got.all = all;
}
/** …and each looked at once, no more of them than memory may hold; an answer is there for a draw the moment it is known. The folder is the record's own, never a link to another */
async function readPictures(file, got, fsp = fs.promises) {
  const dir = KC.keptDirOf(path.dirname(file), path.basename(file, '.json')), folder = fsp.lstat(dir).then((st) => { if (!st.isDirectory()) throw Object.assign(new Error('not a folder'), { code: 'not a folder' }); });
  folder.catch(() => { }); let left = PICTURES_MAX;
  for (const p of got.all.values()) {
    try {
      await folder;
      const at = path.join(dir, p.name), st = await fsp.lstat(at), stamp = `${st.ino}:${st.size}:${st.mtimeMs}`;
      if (!st.isFile() || st.size !== p.size || st.size > KC.READ_MAX) { Object.assign(p, { data: null, gone: true, stamp: '' }); continue; }
      if ((left -= p.size) < 0) throw Object.assign(new Error('past the bound'), { code: `past ${PICTURES_MAX} bytes` });
      if (p.data !== null && p.stamp === stamp) continue;
      const bytes = await fsp.readFile(at, { flag: READ_PLAIN });
      Object.assign(p, bytes.length === p.size ? { data: bytes.toString('base64'), gone: false, stamp } : { data: null, gone: true, stamp: '' });
    } catch (e) {
      const none = !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
      Object.assign(p, { data: null, gone: none, stamp: '' });
      if (!none) sayOnce(`picture:${file}:${(e && e.code) || 'read'}`, `a picture of ${path.basename(file)} could not be read (${(e && e.code) || 'read'}) — its card says so, and the next look reads it again`);
    }
  }
}
/** the bound of what stays in memory: the conversations read longest ago give theirs up first, never the one just read */
function boundPictures(keep) {
  let left = PICTURES_MAX; const held = [...cache.entries()].filter(([, got]) => got && got.all).reverse();
  held.sort((a, b) => (b[0] === keep) - (a[0] === keep));
  for (const [f, got] of held) for (const p of got.all.values()) { if (p.data === null) continue; if (f === keep || left >= p.size) left -= p.size; else Object.assign(p, { data: null, stamp: '' }); }
}
/** a record's copy with its pictures as they are known now (a reference the older wrapper left without a name: gone, as ever) */
function withPictures(rec, r) {
  if (!imagesOf(rec).length) return rec;
  const m = pictures.get(r) || new Map();
  return { ...rec, message: { ...rec.message, content: rec.message.content.map((b) => {
    const ref = b && b.type === 'image' ? KC.refOfBlock(b) : null; if (!ref) return b;
    const p = KC.refOk(ref) ? m.get(keyOf(ref)) : null, media_type = ref.media_type || 'image/png';
    if (p && p.data !== null) return { type: 'image', source: { type: 'base64', media_type, data: p.data }, kept: true };
    return { type: 'image', source: { type: 'kept', media_type, bytes: ref.bytes || 0, gone: true, ...(p && !p.gone ? { late: true } : {}) } };
  }) } };
}
/** ONE LOOK AT A TIME at the pictures of a file, and at most one behind it, for what the records say by then. A disk that hangs in one keeps the pictures (their cards say so), never the
 *  records: those are read anew at every ask */
function look(file, fsp) {
  const got = cache.get(file), was = looks.get(file);
  if (!got || !got.all) return Promise.resolve();
  if (was) return was.next || (was.next = was.run.then(() => look(file, fsp)));
  const mine = { run: null, next: null }; looks.set(file, mine);
  mine.run = readPictures(file, got, fsp).catch(() => { }).then(() => { boundPictures(file); looks.delete(file); });
  return mine.run;
}
/** Read the conversation's files off the loop (bounded); never throws. → the replies by id */
async function warm(ids, { dir = DEFAULT_DIR, boundMs = WARM_MS, fsp = fs.promises } = {}) {
  const want = (dir || DEFAULT_DIR) ? idsOf(ids) : [];
  const jobs = want.map((id) => {
    const file = fileOf(dir, id);
    const job = inflight.get(file) || readOne(file, fsp).then((got) => {
      if (got.kind === 'refused') sayOnce('refused:' + file, `${path.basename(file)} could not be read (${got.why}) — its records are not drawn`);
      if (got.kind === 'torn') sayOnce('torn:' + file, `${path.basename(file)} is torn — its records are not drawn`);
      picturesIn(file, got, cache.get(file));
      cache.delete(file); cache.set(file, got);
      while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      return got;
    }).catch(() => null).finally(() => inflight.delete(file));
    inflight.set(file, job);
    return job.then(() => look(file, fsp));
  });
  let timer = null;
  const bound = new Promise((r) => { timer = setTimeout(r, boundMs); if (timer.unref) timer.unref(); });
  try { await Promise.race([Promise.all(jobs), bound]); } finally { clearTimeout(timer); }
  return want.map((id) => ({ id, kind: (cache.get(fileOf(dir, id)) || {}).kind || 'not-read' }));
}
/** From the cache only: the conversation's records (its current id and every earlier id), merged forward-only. */
function recordsFor(ids, { dir = DEFAULT_DIR } = {}) {
  const out = new Map();
  const cold = [];
  if (!(dir || DEFAULT_DIR)) return out;
  for (const id of idsOf(ids)) {
    const got = cache.get(fileOf(dir, id));
    if (!got) { cold.push(id); continue; }
    if (got.kind !== 'ok') continue;
    for (const [mid, r] of got.records) { const was = out.get(mid); if (!was || rankOf(r) > rankOf(was)) out.set(mid, r); }
  }
  if (cold.length) warm(cold, { dir }).catch(() => { });   // for the next build — never a read on this loop
  return out;
}
/** The records to draw (the wrapper's copy lines, marked) — `liveSince`: a live session's start (a frame it handed later is in flight). */
function drawnFor(records, { liveSince = 0 } = {}) {
  const out = [];
  for (const r of records.values()) {
    if (!r || typeof r.copy !== 'string' || !r.copy.trimStart().startsWith('{')) continue;
    let mark = null;
    if (r.state === 'undelivered') mark = 'undelivered';
    else if (r.state === 'unconfirmed' || ((r.state === 'handed' || r.state === 'named' || !Object.prototype.hasOwnProperty.call(RANK, r.state)) && !(liveSince && Number(r.at) >= liveSince))) mark = 'unconfirmed';   // an unknown state word reads as handed
    if (!mark) continue;
    let rec = null; try { rec = JSON.parse(r.copy); } catch { rec = null; }
    if (!rec || typeof rec !== 'object' || !rec.msgId) continue;
    rec[mark] = true;
    if (r.state === 'unconfirmed' && r.via === 'link') rec.doubt = 'link';
    out.push({ at: Number(r.at) || Date.parse(rec.timestamp) || 0, rec: withPictures(rec, r) });
  }
  return out.sort((x, y) => x.at - y.at);
}
/** ONE MESSAGE ONCE MORE, its pictures looked at anew → its content's blocks as a draw would give them · null: no record of it is open any more · undefined: not
 *  known, for a file of these did not answer or could not be read */
async function again(ids, msgId, { dir = DEFAULT_DIR, boundMs = WARM_MS, fsp = fs.promises } = {}) {
  const kinds = (await warm(ids, { dir, boundMs, fsp })).map((x) => x.kind);
  const r = recordsFor(ids, { dir }).get(String(msgId || ''));
  const d = r && open(r) ? drawnFor(new Map([[r.msgId, r]])) : [];
  if (d.length) return d[0].rec.message.content;
  return r || (kinds.length && kinds.every((k) => k === 'ok' || k === 'none')) ? null : undefined;
}
/** Insert the drawn copies into a merged record list at their send time (after the last record dated at or before it). */
function insertDrawn(all, drawn) {
  if (!drawn.length) return all;
  const out = all.slice();
  for (const d of drawn) {
    // the history already holds this frame: a live ring's wrapper copy (webui_copy), or the hub's OWN send record of it (r4372: a copy
    // dated before that record drew a SECOND bubble — message-manager.js drops a later record by its msgId only after a send record,
    // and a paired machine's clock behind the hub's places the copy first; the chip is then the live ring's, as in the send-first order)
    if (out.some((m) => m && m.msgId === d.rec.msgId && (m.webui_copy || m._fromWebui))) continue;
    // before the first record dated AFTER its send; with none, at the end (its send time among the transcript's records)
    let at = out.findIndex((m) => { const t = Date.parse(m && m.timestamp); return !!t && t > d.at; });
    if (at < 0) at = out.length;
    out.splice(at, 0, d.rec);
  }
  return out;
}

module.exports = { DIRNAME, FILE_MAX, DEFAULT_DIR, PICTURES_MAX, fileOf, isOpen: open, warm, recordsFor, drawnFor, insertDrawn, again, _cache: cache };
