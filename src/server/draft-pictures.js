'use strict';
// THE PICTURES THAT COME BACK WITH A WAITING MESSAGE (row B-1e68, 主开发 r18246). A Stop gives the words of the messages that waited back into the box (src/server/queue-putback.js); their
// pictures were named in that record and never carried, so the person had to attach them again. The bytes were there all the time: the message's own card holds them. This file is the way
// from the card to the box: files of the hub, and a LIST that the hub alone writes, beside the draft and with its keys (`chat:<run>`).
//   · data/draft-pictures/<sha256>.<ext> (folder 0700, file 0600): named by the content, so the same picture twice is one file;
//   · data/draft-pictures.json, a row { id, sha, mediaType, bytes, name, msgId }: a SyncStore, for its file, its hold (a list that was not read is NOT an empty list: nothing is written over
//     it, and no file is removed) and its writer. NO PAGE HEARS IT AS A STORE: the rows go to the pages that show the conversation, with their attach and in the frame `draft-pictures`.
// THE WORDS NEVER WAIT FOR THE PICTURES. `take` runs in the step in which the words land and takes references to the strings of the card (a cut of the history a moment later takes nothing from
// it, src/history-census.js: a message that waits is owed, and is never cut before this step). The rows are told at once as «coming»; the files are written off the loop, one picture after the
// other, a slice at a time, and each row goes into the list when its file stands.
// NONE IS LOST WITHOUT A WORD: until its file stands, a picture has a MARK in the list instead of its row, { id, lost, msgId }. A mark that nothing is on its way for (the hub was killed, the disk
// took no file, a run was found dead at the hub's start, the bound gave an old box up) stands among the rows that a page is told; the page says «attach them again» and answers that it did, and
// the mark ends with that answer (`takeOut`): never because a frame was sent, for the page that a Resume makes is not there yet when its hub writes the first one.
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
const ORPHAN_AGE_MS = 60000, NAME_MAX = 200;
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
  const coming = new Map();   // row id → { id, key, session, mediaType, bytes, name, msgId, data }: told, and its file not standing yet; its mark is in the list
  let line = Promise.resolve();
  /** ONE AFTER THE OTHER: the writing of a file and the removal of one never meet */
  const inLine = (what, fn) => { line = line.then(fn).catch((e) => { const why = codeOf(e); log(`[draft-pictures] ${what} failed: ${why}`); }); return line; };
  const allAt = (key) => { const v = store.get(key); return Array.isArray(v) ? v.filter((r) => rowOk(r) || markOk(r)) : []; };   // rows and marks, in the order of the put-backs
  const rowsAt = (key) => allAt(key).filter(rowOk), keysNow = () => Object.keys(store.getAll()), everyRow = () => keysNow().flatMap(rowsAt);
  /** a run that ended: not live, and with no road back open either. A restart that has not brought it back yet is no end (src/server/boot-restore.js roadOf) */
  const ended = (id) => !(activeSessions && activeSessions.has(id)) && !roadOf(id);
  const lay = (key, rows) => { if (rows.length) store.set(key, rows, null); else store.delete(key); };
  const forPages = (r, isComing) => ({ id: r.id, name: r.name || null, mediaType: r.mediaType, bytes: r.bytes, ...(isComing ? { coming: true } : {}) });
  /** what the pages of the run `id` are told: those whose files stand, those on their way, and { id, lost: n } for so many that do not come back, in the order of the put-backs */
  const rowsOf = (id) => allAt('chat:' + id).map((r) => (rowOk(r) ? forPages(r, false) : coming.has(r.id) ? forPages(coming.get(r.id), true) : { id: r.id, lost: r.lost }));
  /** the pages that show it now. `session`: a run that has ended is not listed any more, and its pages may still be open */
  function tell(key, session = (activeSessions && activeSessions.get(key.slice(5))) || null) {
    const id = key.slice(5);
    if (!session || typeof broadcastToSession !== 'function' || !(session.clients && session.clients.size)) return;
    try { broadcastToSession(session, id, { type: 'draft-pictures', sessionId: id, rows: rowsOf(id) }); } catch (e) { const why = codeOf(e); log(`[draft-pictures] ${id}: its pages were not told (${why})`); }
  }
  /** what a page that begins to show the run `id` is told with its attach, or with the start it made. A list that is not read says nothing, never «none»: what the page has stays */
  const attachOf = (id) => (store.held() ? {} : { draftPictures: rowsOf(id) });
  const amount = (keys) => { let rows = 0, bytes = 0; for (const key of keys) for (const r of allAt(key)) { const p = rowOk(r) ? r : coming.get(r.id); if (p) { rows++; bytes += p.bytes; } } return { rows, bytes }; };
  /** room for one more of so many bytes in the box `key`? */
  function room(key, bytes) {
    const here = amount([key]);
    if (here.rows >= bound.rows || here.bytes + bytes > bound.bytes) return false;
    for (;;) {
      const all = amount(keysNow());
      if (all.rows < bound.allRows && all.bytes + bytes <= bound.allBytes) return true;
      const old = keysNow().find((k) => k !== key && rowsAt(k).length && ended(k.slice(5)));   // the list keeps the order in which the boxes came
      if (!old) return false;
      const given = takeOut(rowsAt(old).map((r) => r.id), { lost: true });
      log(`[draft-pictures] ${old.slice(5)}: ended and not resumed, its box gave ${given} picture(s) up for a newer one (the bound of all)`);
    }
  }

  /** THE PICTURES OF A PUT-BACK's MESSAGES, in the step in which its words land in the box of `id`. `picturesOf(msgId)` → what the card holds now, [{ mediaType, data }]; asked only for a message
   *  whose record names one (Antigravity's names none: its words say the path). `owe`: no page hears the answer (a run found dead at the hub's start), so what does not come back is marked.
   *  → { back, alone: those of a message without words, left: those that do not come back } */
  function take(id, items, picturesOf, { owe = false } = {}) {
    const key = 'chat:' + id, session = (activeSessions && activeSessions.get(id)) || null, out = { back: 0, alone: 0, left: 0 };
    let full = 0;
    for (const it of Array.isArray(items) ? items : []) {
      const named = (Array.isArray(it.attachments) ? it.attachments : []).filter(isPicture);
      if (!named.length) continue;
      const held = store.held() ? [] : picturesOf(it.msgId), before = out.back, msgId = String(it.msgId || '');
      // one message comes back once: a second record of it (a hub that was ended in between) finds its pictures there, and what that hub had marked is asked for again
      const same = msgId ? allAt(key).filter((r) => r.msgId === msgId) : [], stale = same.filter((r) => !rowOk(r) && !coming.has(r.id)), there = same.length - stale.length;
      if (stale.length) lay(key, allAt(key).filter((r) => !stale.includes(r)));
      if (there) out.back += there;
      else held.forEach((p, i) => {
        const mediaType = typeOf(p.mediaType), bytes = bytesOfBase64(p.data);
        if (!mediaType || !(bytes > 0)) return;
        if (!room(key, bytes)) { full++; return; }
        const c = { id: newId(), key, session, mediaType, bytes, name: String((named[i] && named[i].name) || '').slice(0, NAME_MAX), msgId, data: p.data };
        coming.set(c.id, c); out.back++;
        lay(key, [...allAt(key), { id: c.id, lost: 1, msgId }]);
        inLine('a picture', () => land(c));
      });
      const got = out.back - before, miss = Math.max(0, Math.max(named.length, held.length) - got);
      out.left += miss;
      if (owe && miss && !store.held()) lay(key, [...allAt(key), { id: newId(), lost: miss, msgId }]);
      if (!String(it.text || '').trim()) out.alone += got;
    }
    if (out.left) log(`[draft-pictures] ${id}: ${out.left} picture(s) did not come back (${store.held() ? 'the list of them cannot be read' : full ? `${full} past the bound` : 'their bytes are not here'})`);
    if (out.back) tell(key);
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
    const row = { id: p.id, sha: hash.digest('hex'), mediaType: p.mediaType, bytes, name: p.name, msgId: p.msgId };
    if (!failed) try { await fsp.rename(tmp, path.join(DIR, fileOf(row))); return row; } catch (e) { failed = e; }
    await fsp.unlink(tmp).catch(() => { });
    throw failed;
  }
  async function land(p) {
    if (!coming.has(p.id)) return;   // taken off meanwhile
    let row = null;
    try { row = await write(p); } catch (e) { const why = codeOf(e); log(`[draft-pictures] ${p.key.slice(5)}: a picture of ${p.bytes} bytes was not written (${why}): it does not come back`); }
    p.data = null;
    const wanted = coming.delete(p.id);
    if (row && wanted) lay(p.key, allAt(p.key).map((r) => (r.id === row.id ? row : r)));
    else if (row) await unlinkUnnamed([row]);
    if (wanted) tell(p.key, (activeSessions && activeSessions.get(p.key.slice(5))) || p.session);
  }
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
   *  `lost`: their files are not there any more, or were given up, and that is still to be told */
  function takeOut(ids, { lost = false } = {}) {
    const off = new Set((Array.isArray(ids) ? ids : []).filter((x) => typeof x === 'string' && x).slice(0, bound.allRows)), told = [], gone = [];
    if (!off.size || store.held()) return 0;
    let n = 0;
    for (const id of off) coming.delete(id);
    for (const key of keysNow()) {
      const all = allAt(key), out = all.filter((r) => off.has(r.id));
      if (!out.length) continue;
      lay(key, all.flatMap((r) => (!off.has(r.id) ? [r] : lost ? [{ id: r.id, lost: 1, msgId: r.msgId }] : [])));
      n += out.length; gone.push(...out.filter(rowOk)); told.push(key);
    }
    letGo(gone);
    for (const key of told) tell(key);
    return n;
  }
  /** a run that ended and that nobody can resume: its rows end with it */
  const drop = (id) => takeOut(allAt('chat:' + id).map((r) => r.id));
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
  store.whenRead((late) => { sweep(); if (late) for (const key of keysNow()) tell(key); });
  return { take, takeOut, drop, goesOn, open, rowsOf, attachOf, sweep, idle: () => line, store, DIR };
}

let one = null;
/** the hub's one (server.js) */
const install = (pictures) => { one = pictures; return pictures; };
const current = () => one;
/** the same of the hub's one; a hub without it says nothing */
const attachOf = (id) => (one ? one.attachOf(id) : {});

module.exports = { create, install, current, attachOf, BOUND, SLICE, ORPHAN_AGE_MS };
