'use strict';
// THE PICTURES THAT COME BACK WITH A WAITING MESSAGE (row B-1e68, 主开发 r18246). A Stop gives the words of the messages that waited back into the box (src/server/queue-putback.js); their
// pictures were named in that record and never carried, so the person had to attach them again. The bytes were there all the time: the message's own card holds them. This file is the way
// from the card to the box: files of the hub, and a LIST that the hub alone writes, beside the draft and with its keys (`chat:<run>`).
//   · data/draft-pictures/<sha256>.<ext> (folder 0700, file 0600): named by the content, so the same picture twice is one file;
//   · data/draft-pictures.json, a row { id, sha, mediaType, bytes, msgId, nth: which picture of that message }: a SyncStore, for its file, its hold (a list that was not read is NOT an empty list: nothing is written over
//     it, and no file is removed) and its writer. NO PAGE HEARS IT AS A STORE: the rows go to the pages that show the conversation, with their attach and in the frame `draft-pictures`.
// THE WORDS NEVER WAIT FOR THE PICTURES. `take` runs in the step in which the words land and takes references to the strings of the card (a cut of the history a moment later takes nothing from
// it, src/history-census.js: a message that waits is owed, and is never cut before this step). The rows are told at once as «coming»; the files are written off the loop, one picture after the
// other, a slice at a time, and each row goes into the list when its file stands. The pages hear that it stands once that list is on the disk.
// NONE IS LOST WITHOUT A WORD: until its file stands, a picture has a MARK in the list instead of its row, { id, lost, msgId }. A mark that nothing is on its way for (the hub was killed, the disk
// took no file, no page was there to hear what did not come back, the bound gave an old box up) stands among the rows that a page is told; the page says «attach them again» and answers that it
// did, and the mark ends with that answer (`takeOut`): never because a frame was sent, for the page that a Resume makes is not there yet when its hub writes the first one.
// WHAT A PAGE IS TOLD says which life of the hub says it (`life`), and `torn` where this life began with a list whose bytes could not be used: a page that had pictures by the word of the hub
// before knows then what became of those that are not named any more (src/lib/given-pictures.js).
// WHO KNOWS A PICTURE'S END: a send that was taken and a person's ✕ take the row out (`takeOut`), a run without a conversation ends with its rows (`drop`); a Resume carries them on with the
// words (`goesOn`). The file goes once the list without its row is on the disk, and neither another row nor a kept copy of a torn list names it (src/store-read-hold.js copiesOf). A hub that is
// killed between the two leaves a file without a row: the next start removes it (`sweep`), a minute old at least, and only if the list was read.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SyncStore } = require('../sync-store.js');
const { copiesOf } = require('../store-read-hold.js');
const { SYNC_UNSUPPORTED } = require('../fd-close.js');
const { bytesOfBase64 } = require('../image-attach-rule.js');   // PURE

const fsp = fs.promises;
const MiB = 1024 * 1024;
/** THE BOUND, by the list and what it names. A conversation: 64 MiB, as much as a Claude run keeps on the disk for its waiting messages (src/kept-copies.js) and more than the 36 MiB one message
 *  carries; 100 rows, for they ride in each attach. In all: eight such conversations, and 1000 rows; where those are full, the oldest boxes of runs that ended and were not resumed give their
 *  pictures up (whoever resumes one is told). What the bound leaves out was not put back, and the person is told so, as before */
const BOUND = Object.freeze({ rows: 100, bytes: 64 * MiB, allRows: 1000, allBytes: 512 * MiB });
const SLICE = 256 * 1024;   // base64 characters decoded, hashed and written at once: a multiple of four
const ORPHAN_AGE_MS = 60000;
const EXT = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' });
const typeOf = (t) => { const k = String(t || '').toLowerCase(), m = k === 'image/jpg' ? 'image/jpeg' : k; return Object.prototype.hasOwnProperty.call(EXT, m) ? m : null; };
const FILE_RE = /^(?:[0-9a-f]{64}\.(?:png|jpg|gif|webp)|\.[0-9a-f]{16}\.tmp)$/;   // the two names this file writes: nothing else in the folder is touched
const rowOk = (r) => !!r && typeof r === 'object' && typeof r.id === 'string' && !!r.id && /^[0-9a-f]{64}$/.test(String(r.sha)) && !!typeOf(r.mediaType) && Number.isSafeInteger(r.bytes) && r.bytes > 0;
const markOk = (r) => !!r && typeof r === 'object' && typeof r.id === 'string' && !!r.id && Number.isSafeInteger(r.lost) && r.lost > 0;
const fileOf = (r) => `${r.sha}.${EXT[r.mediaType]}`;
const newId = () => crypto.randomBytes(9).toString('hex');
const codeOf = (e) => String((e && (e.code || e.name)) || 'an error').slice(0, 40);
const isPicture = (a) => !!a && (a.type === 'image' || a.type === 'localImage');

function create({ dataDir, activeSessions = null, roadOf = () => null, broadcastToSession = null, writer = null, bound = BOUND, log = (l) => console.warn(l), now = () => Date.now() } = {}) {
  if (!dataDir) throw new Error('draft-pictures: dataDir is required');
  const DIR = path.join(dataDir, 'draft-pictures');
  const store = new SyncStore('draft-pictures', path.join(dataDir, 'draft-pictures.json'), { clients: new Set() }, { saveDelay: 200, maxOps: 1, clientWrites: false, writer });
  const copies = copiesOf({ file: path.join(dataDir, 'draft-pictures.json'), prefix: 'draft-pictures.json.corrupt-', log });
  const coming = new Map();   // row id → { id, key, mediaType, bytes, msgId, nth, data }: told, and its file, or the list that names it, not on the disk yet; its mark is in the list till its file stands
  const LIFE = crypto.randomBytes(4).toString('hex'); let torn = false;
  let line = Promise.resolve();
  const saving = new Set();   // the lists on their way to the disk, each with a picture that stands once its own is there
  /** ONE AFTER THE OTHER: the writing of a file and the removal of one never meet */
  const inLine = (what, fn) => { line = line.then(fn).catch((e) => { const why = codeOf(e); log(`[draft-pictures] ${what} failed: ${why}`); }); return line; };
  const allAt = (key) => { const v = store.get(key); return Array.isArray(v) ? v.filter((r) => rowOk(r) || markOk(r)) : []; };   // rows and marks, in the order of the put-backs
  const rowsAt = (key) => allAt(key).filter(rowOk), keysNow = () => Object.keys(store.getAll()), everyRow = () => keysNow().flatMap(rowsAt);
  /** a run that ended: not live, and with no road back open either. A restart that has not brought it back yet is no end (src/server/boot-restore.js roadOf) */
  const ended = (id) => !(activeSessions && activeSessions.has(id)) && !roadOf(id);
  const lay = (key, rows) => { if (rows.length) store.set(key, rows, null); else store.delete(key); };
  const forPages = (r, isComing) => ({ id: r.id, mediaType: r.mediaType, bytes: r.bytes, ...(isComing ? { coming: true } : {}) });
  /** what the pages of the run `id` are told: those whose files stand, those on their way, and { id, lost: n } for so many that do not come back, in the order of the put-backs */
  const rowsOf = (id) => allAt('chat:' + id).map((r) => (coming.has(r.id) ? forPages(coming.get(r.id), true) : rowOk(r) ? forPages(r, false) : { id: r.id, lost: r.lost }));
  const said = (id) => ({ life: LIFE, rows: rowsOf(id), ...(torn ? { torn } : {}) });
  /** the pages that show it now. Those of a run that has ended have no box: the first page of its next run is told */
  function tell(key) {
    const id = key.slice(5), session = (activeSessions && activeSessions.get(id)) || null;
    if (!session || typeof broadcastToSession !== 'function' || !(session.clients && session.clients.size)) return;
    try { broadcastToSession(session, id, { type: 'draft-pictures', sessionId: id, ...said(id) }); } catch (e) { const why = codeOf(e); log(`[draft-pictures] ${id}: its pages were not told (${why})`); }
  }
  /** what a page that begins to show the run `id` is told with its attach, or with the start it made. A list that is not read says nothing, never «none»: what the page has stays */
  const attachOf = (id) => (store.held() ? {} : { draftPictures: said(id) });
  const amount = (keys) => { let rows = 0, bytes = 0; for (const key of keys) for (const r of allAt(key)) { const p = rowOk(r) ? r : coming.get(r.id); if (p) { rows++; bytes += p.bytes; } } return { rows, bytes }; };
  /** room for one more of so many bytes in the box `key`? */
  function room(key, bytes) {
    const here = amount([key]);
    if (here.rows >= bound.rows || here.bytes + bytes > bound.bytes) return false;
    for (;;) {
      const all = amount(keysNow());
      if (all.rows < bound.allRows && all.bytes + bytes <= bound.allBytes) return true;
      const still = (k) => allAt(k).filter((r) => !coming.has(r.id)), old = keysNow().find((k) => k !== key && still(k).some(rowOk) && ended(k.slice(5)));   // the list keeps the order in which the boxes came
      if (!old) return false;
      const given = takeOut(still(old).map((r) => r.id), { lost: true });
      log(`[draft-pictures] ${old.slice(5)}: ended and not resumed, its box gave ${given} picture(s) up for a newer one (the bound of all)`);
    }
  }

  /** THE PICTURES OF A PUT-BACK's MESSAGES, in the step in which its words land in the box of `id`. `picturesOf(msgId)` → what the card holds now, [{ nth, mediaType, data }]; asked only for a message
   *  whose record names one (Antigravity's names none: its words say the path). `owe`: no page hears the answer, so what does not come back is marked.
   *  → { back, alone: those of a message without words, left: those that do not come back and that no mark says, names?: of those } */
  function take(id, items, picturesOf, { owe = false } = {}) {
    const key = 'chat:' + id, out = { back: 0, alone: 0, left: 0 };
    let full = 0, owed = 0;
    for (const it of Array.isArray(items) ? items : []) {
      const named = (Array.isArray(it.attachments) ? it.attachments : []).filter(isPicture);
      if (!named.length) continue;
      const held = store.held() ? [] : picturesOf(it.msgId), before = out.back, msgId = String(it.msgId || '');
      // one message comes back once: a second record of it (a hub that was ended in between) finds its pictures there; what that hub had marked, and no more, is asked of the card again
      const same = msgId ? allAt(key).filter((r) => r.msgId === msgId) : [], there = same.filter((r) => rowOk(r) || coming.has(r.id)), stale = same.filter((r) => !there.includes(r));
      // …by number, where each mark says which picture it stands for; one that says only how many asks for all that are not there
      const exact = same.length > 0 && stale.every((r) => Number.isSafeInteger(r.nth)), due = held.filter((p) => (exact ? stale : there).some((r) => r.nth === p.nth) === exact), asked = exact ? stale.length : Math.max(named.length, held.length) - there.length;
      if (stale.length) lay(key, allAt(key).filter((r) => !stale.includes(r)));
      out.back += there.length;
      for (const p of due) {
        const mediaType = typeOf(p.mediaType), bytes = bytesOfBase64(p.data);
        if (!mediaType || !(bytes > 0)) continue;
        if (!room(key, bytes)) { full++; continue; }
        const c = { id: newId(), key, mediaType, bytes, msgId, nth: p.nth, data: p.data };
        coming.set(c.id, c); out.back++;
        lay(key, [...allAt(key), { id: c.id, lost: 1, msgId, nth: c.nth }]);
        inLine('a picture', () => land(c));
      }
      const got = out.back - before, miss = Math.max(0, asked - (got - there.length));
      out.left += miss;
      if (miss) { const no = named.filter((a, nth) => a.name && !allAt(key).some((r) => r.msgId === msgId && r.nth === nth)).map((a) => a.name); if (no.length) out.names = [...(out.names || []), ...no]; }   // said by its name, where its page gave it one
      if (owe && miss) store.whenRead((late) => {   // …read late, that list may name this message itself: then it says what became of its pictures
        if (late && msgId && allAt(key).some((r) => r.msgId === msgId)) return;
        lay(key, [...allAt(key), { id: newId(), lost: miss, msgId }]); if (late) tell(key); else owed += miss;
      });
      if (!String(it.text || '').trim()) out.alone += got;
    }
    if (out.left) log(`[draft-pictures] ${id}: ${out.left} picture(s) did not come back (${store.held() ? 'the list of them cannot be read' : full ? `${full} past the bound` : 'their bytes are not here'})`);
    if (out.back || owed) tell(key);
    out.left -= owed;   // a mark says those, once: a page that draws the run and is attaching again hears the toast behind it
    return out;
  }
  /** one file: slice by slice under a name of its own, synced, then renamed to its hash */
  async function write(p) {
    await fsp.mkdir(DIR, { recursive: true, mode: 0o700 });
    const tmp = path.join(DIR, `.${crypto.randomBytes(8).toString('hex')}.tmp`), hash = crypto.createHash('sha256');
    const fh = await fsp.open(tmp, 'wx', 0o600);
    let bytes = 0, failed = null;
    try {
      for (let i = 0; i < p.data.length; i += SLICE) {
        const b = Buffer.from(p.data.slice(i, i + SLICE), 'base64');
        hash.update(b); bytes += b.length;
        await fh.appendFile(b);
      }
      if (bytes !== p.bytes) throw Object.assign(new Error('not one run of base64'), { code: 'EBYTES' });
      await fh.sync().catch((e) => { if (!SYNC_UNSUPPORTED.has(e && e.code)) throw e; });
    } catch (e) { failed = e; }
    try { await fh.close(); } catch (e) { failed = failed || e; }
    const row = { id: p.id, sha: hash.digest('hex'), mediaType: p.mediaType, bytes, msgId: p.msgId, nth: p.nth };
    if (!failed) try { await fsp.rename(tmp, path.join(DIR, fileOf(row))); return row; } catch (e) { failed = e; }
    await fsp.unlink(tmp).catch(() => { });
    throw failed;
  }
  async function land(p) {
    if (!coming.has(p.id)) return;   // taken off meanwhile
    let row = null;
    try { row = await write(p); } catch (e) { const why = codeOf(e); log(`[draft-pictures] ${p.key.slice(5)}: a picture of ${p.bytes} bytes was not written (${why}): it does not come back`); }
    p.data = null;
    if (row && !coming.has(p.id)) return unlinkUnnamed([row]);
    const over = () => { if (coming.delete(p.id)) tell(p.key); };
    if (!row) return over();
    // IT STANDS WHEN THE LIST THAT NAMES IT IS ON THE DISK: a hub that is killed before that knows nothing of it, and the page that has it as on its way says so. A disk that does not take the
    // list: the picture is told once the writer has said so (a minute at most), and the writer goes on trying. The files behind this one do not wait for it
    lay(p.key, allAt(p.key).map((r) => (r.id === row.id ? row : r)));
    const saved = store.durable().catch(() => false).then(() => { saving.delete(saved); over(); });
    saving.add(saved);
  }
  /** nothing is written any more, and nothing waits for the disk */
  async function idle() { for (let was = null; was !== line || saving.size;) { was = line; await was; await Promise.all(saving); } }
  /** those of these files that neither a row nor a kept copy of a torn list names */
  async function unnamed(files) {
    await copies.warm();
    const named = new Set(everyRow().map(fileOf));
    return files.filter((f) => !named.has(f) && (f.startsWith('.') || !copies.names(f.slice(0, 64))));
  }
  async function unlinkUnnamed(rows) {
    if (store.held()) return;
    for (const f of await unnamed([...new Set(rows.map(fileOf))])) await fsp.unlink(path.join(DIR, f)).catch((e) => { const why = codeOf(e); if (why !== 'ENOENT') log(`[draft-pictures] a file no row names stays for now (${why})`); });
  }
  /** first the list without them is on the disk, then the files go; a list that does not land leaves them to the next start */
  const letGo = (rows) => { if (rows.length) store.durable().then((ok) => (ok ? inLine('the removal of a file', () => unlinkUnnamed(rows)) : null)).catch(() => { }); };

  /** THESE ROWS ARE OVER: sent with a message that was taken, taken off by the person, or marks that a page has told the person of. By their own ids, wherever their conversation goes on by now.
   *  `lost`: their files are not there any more, or were given up, and that is still to be told: by one mark a box, with their number */
  function takeOut(ids, { lost = false } = {}) {
    const off = new Set((Array.isArray(ids) ? ids : []).filter((x) => typeof x === 'string' && x).slice(0, bound.allRows)), told = [], gone = [];
    if (!off.size || store.held()) return 0;
    let n = 0;
    for (const id of off) coming.delete(id);
    for (const key of keysNow()) {
      const all = allAt(key), out = all.filter((r) => off.has(r.id));
      if (!out.length) continue;
      lay(key, all.flatMap((r) => (!off.has(r.id) ? [r] : lost && r === out[0] ? [{ id: r.id, lost: out.reduce((k, x) => k + (x.lost || 1), 0), msgId: r.msgId }] : [])));
      n += out.length; gone.push(...out.filter(rowOk)); told.push(key);
    }
    letGo(gone);
    for (const key of told) tell(key);
    return n;
  }
  /** a run that ended and that nobody can resume: its rows end with it */
  const drop = (id) => store.whenRead(() => { takeOut(allAt('chat:' + id).map((r) => r.id)); });
  /** the box of the ended run `from` goes on in that of the run `id`: so do its pictures, in front of those there */
  function goesOn(id, from) {
    const was = 'chat:' + from, key = 'chat:' + id;
    store.whenRead(() => {
      const all = allAt(was);
      if (!all.length) return;
      for (const p of coming.values()) if (p.key === was) p.key = key;
      lay(key, [...all, ...allAt(key)]); store.delete(was);
      log(`[draft-pictures] ${id}: what the box of its conversation's ended run ${from} had of pictures goes on here (${all.length})`);
      tell(key);
    });
  }
  /** THE DOOR's READ: the row of this very run, by the hub's own list → { fh, row }, { gone } (its file is not the one that was written: the row goes, and its pages say so), or null: no such row */
  async function open(id, rowId) {
    const row = rowsAt('chat:' + id).find((r) => r.id === rowId);
    if (!row) return null;
    const shut = (fh) => fh.close().catch((e) => { const why = codeOf(e); log(`[draft-pictures] ${id}: a file did not close (${why})`); });
    let fh = null, st = null, failed = null;
    try { fh = await fsp.open(path.join(DIR, fileOf(row)), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW); st = await fh.stat(); } catch (e) { failed = e; }
    if (st && st.isFile() && st.size === row.bytes) return { fh, row };
    if (fh) await shut(fh);
    if (failed && failed.code !== 'ENOENT' && failed.code !== 'ELOOP') throw failed;
    takeOut([row.id], { lost: true });
    return { gone: true };
  }
  /** files without a row, a minute old: what a hub that was killed left behind. Never while the list is unread */
  const sweep = () => inLine('the look for files without a row', async () => {
    if (store.held()) return;
    let names; try { names = await fsp.readdir(DIR); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
    let n = 0;
    await copies.refresh();
    for (const f of await unnamed(names.filter((x) => FILE_RE.test(x)))) {
      const st = await fsp.lstat(path.join(DIR, f)).catch(() => null);
      if (st && now() - st.mtimeMs > ORPHAN_AGE_MS) { await fsp.unlink(path.join(DIR, f)).catch(() => { }); n++; }
    }
    if (n) log(`[draft-pictures] ${n} file(s) that no saved draft names were removed`);
  });
  store.whenRead((late, lost) => { torn = !!lost; sweep(); if (late && activeSessions) for (const id of activeSessions.keys()) tell('chat:' + id); });   // read late: every open page hears what there is, also that there is none
  return { take, takeOut, drop, goesOn, open, rowsOf, attachOf, sweep, idle, store, DIR };
}

let one = null;
/** the hub's one (server.js) */
const install = (pictures) => { one = pictures; return pictures; };
const current = () => one;
/** the same of the hub's one; a hub without it says nothing */
const attachOf = (id) => (one ? one.attachOf(id) : {});

module.exports = { create, install, current, attachOf, BOUND, SLICE, ORPHAN_AGE_MS };
