'use strict';
/**
 * src/server/vfs-cache-child.js — THE FOLDERS OF ONE MOUNT'S CACHE, READ AND RENAMED IN A PROCESS OF THEIR OWN (lane bl-storage, 主开发
 * r15248 B): src/mounts.js `_cacheAct` starts it through the hub's child starter, bounded; the hub's loop never waits on that disk, which may
 * be a network one. argv: <act> <the mount's cache dir>; the act's own words, one JSON, on stdin (the names of thousands of folders pass no
 * argument's bound). ONE JSON line on stdout. A folder that could not be read is an answer with
 * `error` and no names: never «empty». It throws when it is not its own process. The rules are src/vfs-cache-carry.js.
 *   names  {fresh}: the program's folders that stand there; a cache dir that is not there is «none» only where the storage never had one of its
 *            own (`fresh`: its very first start asks before anything made it), else not read
 *   carry  {from, to}: the two renames, the records first. A record with no bytes beside it only drops a record; bytes with no record are
 *            DELETED by the program's next start, so that half must never be the one met. Asked again it does what is left of it; a rename that
 *            fails takes the other back
 *   look   {name, before, sure?, root}: which folder the program made; every other folder's records counted (waiting, clean, not read), and what
 *            waits in its own folder outside the part of the storage it serves (a mount whose folder on the storage was changed)
 *   count  {fresh}: what waits in every folder, this start's own among them → {waits, unread, bare}; `fresh` as above
 *   away   {names}: folders moved aside under `removed` by a rename (the bytes first), out of every start's reach; `clear` deletes what lies there
 */
if (require.main !== module) throw new Error('src/server/vfs-cache-child.js runs only as its own process (src/mounts.js starts it through the starter)');
const fs = require('fs');
const path = require('path');
const { metaVerdict } = require('../vfs-cache-place.js');
const { FOLDER, madeBy } = require('../vfs-cache-carry.js');

const RECORDS = 'vfsMeta', BYTES = 'vfs', ASIDE = 'removed';
const codeOf = (e) => String((e && e.code) || 'EIO');
/** does it stand? only a true absence is «no» */
const stands = (p) => { try { fs.lstatSync(p); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; } };
const listed = (p) => { try { return fs.readdirSync(p, { withFileTypes: true }); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };

function namesIn(dir, fresh = false) {
  if (!stands(dir)) {
    if (fresh) return [];
    throw Object.assign(new Error('no cache dir'), { code: 'ENOENT-dir' });   // the hub made it before: a disk not there yet, never an empty cache
  }
  return [...new Set([RECORDS, BYTES].flatMap((t) => listed(path.join(dir, t)).filter((e) => e.isDirectory() && FOLDER.test(e.name)).map((e) => e.name)))].sort();
}

function carry(dir, from, to) {
  const at = (t, n) => path.join(dir, t, n), done = [];
  let error = null;
  try {
    for (const t of [RECORDS, BYTES]) {
      if (!stands(at(t, from))) continue;   // done by an earlier ask, or never there
      if (stands(at(t, to))) throw Object.assign(new Error('both stand'), { code: 'both' });   // never merged
      fs.renameSync(at(t, from), at(t, to)); done.push(t);
    }
    return { ok: true, moved: done.length };
  } catch (e) { error = codeOf(e); }
  for (const t of [RECORDS, BYTES]) { try { if ((error !== 'both' || done.includes(t)) && stands(at(t, to)) && !stands(at(t, from))) fs.renameSync(at(t, to), at(t, from)); } catch { } }
  let half = true;
  try { half = error !== 'both' && [RECORDS, BYTES].some((t) => stands(at(t, to))); } catch { }
  return { ok: false, error, half };
}

/** one folder's records and bytes; `skip` = the part (its path) not to enter → {files, waits, unread, bare, at}: `at` = the deepest folder that
 *  holds every waiting file. A record that waits counts only where its bytes still stand; bytes with no record are `bare` */
function read(dir, name, skip = null) {
  const out = { files: 0, waits: 0, unread: 0, bare: 0, at: null }, seen = new Set(), metaTop = path.join(dir, RECORDS, name), byteTop = path.join(dir, BYTES, name);
  const walk = (top, rel, file) => {
    let es;
    try { es = listed(path.join(top, ...rel)); } catch { out.unread++; return; }
    for (const e of es) {
      if (e.name.includes('\uFFFD')) { out.unread++; continue; }   // a name that is no UTF-8 cannot be asked for again by it: not read, so its folder is kept
      const at = [...rel, e.name];
      if (e.isDirectory()) { if (at.join('/') !== skip) walk(top, at, file); } else if (e.isFile()) file(at);
    }
  };
  walk(metaTop, [], (rel) => {
    seen.add(rel.join('/')); out.files++;
    let said = 'unread';
    try { said = metaVerdict(fs.readFileSync(path.join(metaTop, ...rel), 'utf8')); } catch { }
    if (said === 'clean') return;
    try { if (!stands(path.join(byteTop, ...rel))) return; } catch { said = 'unread'; }
    if (said === 'unread') { out.unread++; return; }
    out.waits++;
    const in_ = rel.slice(0, -1);
    if (!out.at) out.at = in_; else { let i = 0; while (i < in_.length && out.at[i] === in_[i]) i++; out.at = out.at.slice(0, i); }
  });
  walk(byteTop, [], (rel) => { if (!seen.has(rel.join('/'))) out.bare++; });
  return out;
}

function look(dir, { name, before = null, sure, root = '' }) {
  const names = namesIn(dir), made = typeof sure === 'boolean' ? { name, sure } : madeBy({ name, before, names });
  const folders = [];
  if (made.name) {
    for (const n of names) if (n !== made.name) folders.push({ name: n, ...read(dir, n) });
    const part = String(root).split('/').filter(Boolean);
    // its own folder: only what lies outside the part it serves, and only when that part stands where it is read to be
    if (part.length && names.includes(made.name) && stands(path.join(dir, RECORDS, made.name, ...part))) folders.push({ name: made.name, own: true, ...read(dir, made.name, part.join('/')) });
  }
  return { ...made, names, folders, aside: stands(path.join(dir, ASIDE)) };
}

function count(dir, fresh) {
  const n = { waits: 0, unread: 0, bare: 0 };
  for (const name of namesIn(dir, fresh)) { const f = read(dir, name); for (const k of Object.keys(n)) n[k] += f[k]; }
  return n;
}

function away(dir, names) {
  const done = [], stamp = `${Date.now()}-${process.pid}`;
  fs.mkdirSync(path.join(dir, ASIDE), { recursive: true, mode: 0o700 });
  for (const n of names) {
    if (!FOLDER.test(n)) continue;
    for (const t of [BYTES, RECORDS]) if (stands(path.join(dir, t, n))) fs.renameSync(path.join(dir, t, n), path.join(dir, ASIDE, `${t}-${n}-${stamp}`));
    done.push(n);
  }
  return { done };
}

let asked = '';
process.stdin.setEncoding('utf8').on('data', (d) => { asked += d; }).on('end', () => {
  const [act, dir] = process.argv.slice(2);
  let said;
  try {
    const o = JSON.parse(asked || '{}');
    if (!path.isAbsolute(String(dir || ''))) throw Object.assign(new Error('no dir'), { code: 'no-dir' });
    if (act === 'names') said = { names: namesIn(dir, o.fresh === true) };
    else if (act === 'carry') said = FOLDER.test(o.from) && FOLDER.test(o.to) && o.from !== o.to ? carry(dir, o.from, o.to) : { ok: false, error: 'names', half: false };
    else if (act === 'look') said = look(dir, o);
    else if (act === 'count') said = count(dir, o.fresh === true);
    else if (act === 'away') said = away(dir, o.names || []);
    else if (act === 'clear') { fs.rmSync(path.join(dir, ASIDE), { recursive: true, force: true }); said = { ok: true }; }
    else said = { error: 'act' };
  } catch (e) { said = { error: codeOf(e) }; }
  process.stdout.write(JSON.stringify(said));
});
