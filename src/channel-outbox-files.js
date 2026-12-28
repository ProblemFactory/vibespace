'use strict';
/**
 * AN AGENT'S ATTACHMENTS ON DISK (design 005 §2.B, B-fd1f): the bytes an outbox proposal carries, under
 * `<channels dir>/outbox-files/<proposal id>/<n>` (folders 0700, files 0600). The engine owns every call:
 *  · `prepare(list)` — over the validated list: decode, sha256, the type sniffed from the bytes; nothing on disk
 *  · `stage(root, files)` — written into a fresh `.stage-*` folder OFF THE LOOP, one file after the other (B-574d: up to
 *    ATTACH_MAX_TOTAL in one propose), so its caller asks who may send BEHIND it; `commit(root, stage, id)` renames it to the
 *    proposal's folder, `discard(stage)` takes a refused one back — a refused proposal leaves no file
 *  · `verify(root, id, metas)` — at the SEND: each stored file re-read and re-hashed; the adapter is handed THESE
 *    buffers (the bytes the person approved); a changed or missing file refuses the send by name
 *  · `remove(root, id)` / `sweep(root, …)` — retention: an unsent end (rejected / withdrawn / expired) at
 *    once, a sent / failed one KEEP_MS after it ended, a folder whose record is gone, a stage left by a crash
 * NO CALL OF THIS FILE STANDS ON THE LOOP (row B-e5ba, 主开发 r18763): the engine's own clock asks for the sweep once a minute, and the drive with the data folder may be away. One was: that listing, made on
 * the hub's thread, held every page of it until the drive came back, with nobody pressing anything.
 * Every path is built from the engine's own proposal id and the index n — never from a name an agent wrote.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const P = require('./channel-policy.js');

const DIR = 'outbox-files';
const KEEP_MS = 7 * 24 * 3600 * 1000;
const STAGE_STALE_MS = 3600 * 1000;
const ID_RE = /^p-[a-z0-9]+-[a-z0-9]+$/;
const UNSENT_ENDS = Object.freeze(['rejected', 'withdrawn', 'expired']);
const KEPT_ENDS = Object.freeze(['sent', 'failed']);

const staging = new Set();   // the stages this process writes or has not taken back yet: however long the drive takes, none of them is a crash's
const filesRoot = (root) => path.join(root, DIR);
function folderOf(root, id) {
  if (!ID_RE.test(String(id))) throw new Error(`not a proposal id: ${JSON.stringify(String(id).slice(0, 40))}`);
  return path.join(filesRoot(root), String(id));
}
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
/** `[{name, data: base64}]` (validated by P.attachmentsOf) → `[{n, name, bytes, sha256, mime, kind, data: Buffer}]` */
function prepare(list) {
  return (Array.isArray(list) ? list : []).map((a, n) => {
    const data = Buffer.from(String(a.data), 'base64');
    const t = P.sniffType(data);
    return { n, name: a.name, bytes: data.length, sha256: sha256(data), mime: t.mime, kind: t.kind, data };
  });
}
/** what the RECORD keeps of each file (no bytes) */
const metaOf = (files) => (Array.isArray(files) ? files : []).map(({ n, name, bytes, sha256: h, mime, kind }) => ({ n, name, bytes, sha256: h, mime, kind }));
/** a folder goes, whole → whether it went (one that was not there counts as gone); what the disk keeps, a later sweep takes */
async function dropFolder(dir) { try { await fs.promises.rm(dir, { recursive: true, force: true }); return true; } catch { return false; } }
async function discard(dir) { if (dir) { try { await dropFolder(dir); } finally { staging.delete(dir); } } }   // (the sweep takes a stage that stays)
async function stage(root, files) {
  if (!Array.isArray(files) || !files.length) return null;
  await fs.promises.mkdir(filesRoot(root), { recursive: true, mode: 0o700 });
  const dir = await fs.promises.mkdtemp(path.join(filesRoot(root), '.stage-')); staging.add(dir);
  try { for (const f of files) await fs.promises.writeFile(path.join(dir, String(f.n)), f.data, { mode: 0o600, flag: 'wx' }); }
  catch (err) { await discard(dir); throw err; }
  return dir;
}
async function commit(root, dir, id) { if (dir) { await fs.promises.rename(dir, folderOf(root, id)); staging.delete(dir); } }
/** the stored file of attachment n, or null when it is no longer kept */
async function fileOf(root, id, n) {
  if (!Number.isInteger(Number(n)) || Number(n) < 0) return null;
  let f;
  try { f = path.join(folderOf(root, id), String(Number(n))); } catch { return null; }
  try { return (await fs.promises.stat(f)).isFile() ? f : null; } catch { return null; }
}
async function verify(root, id, metas) {
  const out = [];
  for (const m of Array.isArray(metas) ? metas : []) {
    const label = `attachment ${Number(m.n) + 1} (${JSON.stringify(String(m.name || '').slice(0, 80))})`;
    const f = await fileOf(root, id, m.n);
    let data = null;
    if (f) { try { data = await fs.promises.readFile(f); } catch { data = null; } }
    if (!data) return { ok: false, n: m.n, why: `${label} is no longer stored` };
    const h = sha256(data);
    if (data.length !== Number(m.bytes) || h !== m.sha256) return { ok: false, n: m.n, why: `${label} is not the file that was approved (sha256 ${h.slice(0, 12)}…, approved ${String(m.sha256).slice(0, 12)}…)` };
    out.push({ name: m.name, mime: m.mime, kind: m.kind, bytes: data.length, sha256: h, data });
  }
  return { ok: true, files: out };
}
/** an unsent end: the proposal's folder goes at once → false where the disk kept it (the sweep tries again) */
async function remove(root, id) {
  let dir;
  try { dir = folderOf(root, id); } catch { return true; }
  return dropFolder(dir);
}
const endedAt = (p) => { const h = Array.isArray(p.history) && p.history.length ? p.history[p.history.length - 1] : null; return Number(h && h.at) || Number(p.updatedAt) || 0; };
/** has this record's folder had its time? */
const isOver = (p, at) => !!p && (UNSENT_ENDS.includes(p.state) || (KEPT_ENDS.includes(p.state) && at - endedAt(p) > KEEP_MS));
/** Retention, once a minute from the engine's tick → the ids of RECORDS whose files it removed. One call after the other, and each of them may be answered minutes after it was asked: so nothing is judged by what
 *  the records said before it.
 *   `records()` → the proposals as they stand in this step, or null: not known (a held outbox reads as none) ⇒ nothing goes, and the sweep ends;
 *   `ends(ids)` → those of them that have still had their time, each marked on its record as having no files any more, before one of them goes: what is asked to send again meanwhile finds the word, not a folder half gone.
 *  A folder with no record goes only where none stands in the step it is taken in; a record is always there before its folder (`commit`). */
async function sweep(root, { records, ends, now = Date.now }) {
  let names = [];
  try { names = await fs.promises.readdir(filesRoot(root)); } catch { return []; }
  const own = (all, nm) => (Object.prototype.hasOwnProperty.call(all, nm) ? all[nm] : null);
  let all = records(); if (!all) return [];
  const due = names.filter((nm) => isOver(own(all, nm), now())), gone = due.length ? await ends(due) : [], removed = [];
  for (const nm of names) {
    const full = path.join(filesRoot(root), nm);
    if (nm.startsWith('.stage-')) {
      let at = null; try { at = (await fs.promises.stat(full)).mtimeMs; } catch { /* gone */ }
      if (at !== null && now() - at > STAGE_STALE_MS && !staging.has(full)) await dropFolder(full);
      continue;
    }
    all = records(); if (!all) return removed;
    if (gone.includes(nm)) { if (await dropFolder(full)) removed.push(nm); } else if (!own(all, nm)) await dropFolder(full);
  }
  return removed;
}

module.exports = { DIR, KEEP_MS, STAGE_STALE_MS, UNSENT_ENDS, KEPT_ENDS, isOver, folderOf, prepare, metaOf, stage, commit, discard, fileOf, verify, remove, sweep };
