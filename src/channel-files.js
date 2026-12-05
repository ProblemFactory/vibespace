'use strict';
/**
 * B-5ab4 step 3 part B, UNIT 1 (主开发 r6565 / r6592 / r6654, lane nl-mounts): A CHANNEL MESSAGE's FILES KEPT FOR GOOD, under ONE
 * layout of paths made with care (the owner: «能永久保存就永久保存 … 一样不删。不过要注意路径管理。»). Three parts, one module:
 *   THE LAYOUT (PURE, `layoutOf`): <root>/<account>/<conversation>/<month>/<message>/<file> — every name the HUB makes, lowercase,
 *     [a-z0-9.-] only (a case-blind disk is safe; no device name, no leading dot); a vendor's or a peer's file name is a DISPLAY name
 *     kept in the record, never a path; the month (r6592 A4) the hub formats from the record's own time (UTC), `no-time` without one.
 *   THE STREAMED STORE DOOR (`put`): a stream to a temp in its message folder (0600, `wx`), SYNCED, its final name taken by link(2) —
 *     never over a file of another identity — the temp unlinked, the record written; a byte BOUND it never passes (the temp removed,
 *     nothing lands: `cut`); a ROOM check (the caller's floor) before the first byte and every `roomEvery`; fs.promises only — it never
 *     holds the hub's loop, never reads a size setting or a floor itself, never deletes anything but its own temp (a purge's late
 *     landing excepted: what it made for a purged account it takes away again).
 *   THE FILE's RECORD (`f-<hex>.record.json` beside the file, kept also without the bytes): the identity, the display name, the vendor's
 *     stated size, and the FINDS (r6592 A3), each its own field: kept / over / gone / removed — written by `mark`, read by `recordOf`.
 * The seam with unit 2 (lane bl-vault): /var/tmp/vibespace-lanes/int359/sched-1117/lines/nl-mounts-b5ab4-u1-seam.md (not in the tree).
 * Hub-only: the device agent never bundles it.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FC = require('./fd-close.js');

// the account's KIND is the caller's word (the adapter's own id), checked by its SHAPE only — a shared channel file spells no vendor
// id (test-architecture §83); anything else is `acct`
const kindOf = (k) => (/^[a-z][a-z0-9]{1,15}$/.test(String(k || '')) ? String(k) : 'acct');
const API_KIND = 'api';   // B-3774 (b): the folder kind of the files agents fetch through an account's api door (`api-<account hash>`)
const MIME_EXT = Object.freeze({
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/heic': 'heic',
  'application/pdf': 'pdf', 'text/plain': 'txt', 'text/csv': 'csv', 'text/html': 'html', 'application/json': 'json', 'application/zip': 'zip',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg',
  'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
});
// a disk that makes no hard link (B-32f1's set): the final step falls back to a test, then rename(2) — its window, said in the kb
const NO_HARD_LINK = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EMLINK', 'EACCES', 'EXDEV']);
const STALE_TEMP_MS = 60 * 60 * 1000;   // a temp untouched this long was left by an ended landing (a landing writes its temp continuously)
const ROOM_EVERY = 64 * 1024 * 1024;
const hex = (s, n) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, n);
const ID = (...parts) => parts.map(String).join('\n');

/** The extension a kept file carries: the display name's last «.» part, lowercased, ONLY if [a-z0-9]{1,8}; else the mime table's;
 *  else none — never a peer's text beyond that class (a look-alike letter, a dot run, a separator: none of them passes). */
function extOf(name, mime) {
  const n = String(name || '');
  const dot = n.lastIndexOf('.');
  if (dot > 0 && dot < n.length - 1) { const e = n.slice(dot + 1); if (/^[A-Za-z0-9]{1,8}$/.test(e)) return e.toLowerCase(); }   // tested BEFORE lowercasing: a look-alike that lowercases to ASCII (the Kelvin sign → «k») never passes
  return MIME_EXT[String(mime || '').toLowerCase().split(';')[0].trim()] || '';
}
/** The month level (r6592 A4): digits the hub formats from the record's own time, UTC; `no-time` for a record without one. */
function monthOf(at) {
  const t = Number(at);
  if (at == null || !Number.isFinite(t) || t <= 0) return 'no-time';
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return 'no-time';
  return `${String(d.getUTCFullYear()).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
/** PURE: where ONE file of ONE message lives. The identity is the four the vendor's record names; a missing one is refused by name. */
function layoutOf(root, { account, kind, conv, msg, msgAt, att, name, mime } = {}) {
  for (const [k, v] of Object.entries({ account, conv, msg, att })) {
    if (v == null || String(v) === '') throw Object.assign(new Error(`a kept file's ${k} is missing`), { code: 'files_identity' });
  }
  const a = `${kindOf(kind)}-${hex(account, 12)}`;
  const c = `c-${hex(ID(account, conv), 24)}`;
  const mo = monthOf(msgAt);
  const m = `m-${hex(ID(account, conv, msg), 24)}`;
  const base = `f-${hex(ID(account, conv, msg, att), 16)}`;
  const ext = extOf(name, mime);
  const leaf = ext ? `${base}.${ext}` : base;
  const convDir = path.join(root, a, c), msgDir = path.join(convDir, mo, m);
  // the RECORD is `f-<hex>.record.json` — never a name a kept file can take (a vendor's «x.json» lands as f-<hex>.json: its own path)
  return { accountDir: path.join(root, a), convDir, msgDir, month: mo, file: path.join(msgDir, leaf), record: path.join(msgDir, `${base}.record.json`), rel: [a, c, mo, m, leaf].join('/') };
}

function createChannelFiles({ root, purged = () => false, say = () => {}, roomEvery = ROOM_EVERY } = {}) {
  if (!root) throw new Error('channel-files: no root');
  const where = '[channels] a kept file';
  const sameIdentity = (r, s) => !!r && r.id === String(s.att) && r.msg === String(s.msg) && r.conv === String(s.conv) && r.account === String(s.account);
  const unlinkQuiet = async (p) => { try { await fs.promises.unlink(p); } catch { /* gone already */ } };
  // B-3774 (b)'s full round, fold (d) (主开发 r9037): an API call's folders after a refusal or a sweep — its OWN message folder (only
  // that call's _about and .part ever stand there) goes; then the month's folder and the conversation's when nothing else stands in
  // them (the conversation's _about.json is its only content then). Never recursive above the call's own folder: a sibling a
  // concurrent keep made stays (rmdir refuses a folder that is not empty); the account's api folder too, when it was the last
  async function dropApiFolders(L) {
    try { await fs.promises.rm(L.msgDir, { recursive: true, force: true }); } catch { return; }
    try { await fs.promises.rmdir(path.dirname(L.msgDir)); } catch { return; }
    let left = null;
    try { left = await fs.promises.readdir(L.convDir); } catch { return; }
    if (left.length !== 1 || left[0] !== '_about.json') return;
    await unlinkQuiet(path.join(L.convDir, '_about.json'));
    try { await fs.promises.rmdir(L.convDir); } catch { return; /* a keep of this conversation began meanwhile: its folder stays */ }
    try { await fs.promises.rmdir(L.accountDir); } catch { /* another conversation's files stand there */ }
  }
  // A PURGE THAT LANDED WHILE A WRITER WORKED (the fresh read's should 5): the account's WHOLE kept folder goes again — the files, the
  // records and the index files with a peer's words (the purge's own look ran before this writer made them)
  // where a record says its file stands — ONLY inside its own message folder (a stray or restored record never names another's file)
  const relAt = (rec, L) => (rec && typeof rec.rel === 'string' && /^[a-z0-9.\/-]+$/.test(rec.rel) && !rec.rel.includes('..') && path.posix.dirname(rec.rel) === path.posix.dirname(L.rel) ? path.join(root, rec.rel) : L.file);
  const dropLate = async (L, account) => { try { await fs.promises.rm(L.accountDir, { recursive: true, force: true }); } catch (e) { say(`${where}: what a writer made after its account's purge could not go (${(e && e.code) || 'failed'})`); } tallies.delete(String(account)); tallyStale.add(String(account)); };
  async function readRecord(p) {
    try { return JSON.parse(await fs.promises.readFile(p, 'utf8')); }
    catch (e) { if (e && (e.code === 'ENOENT' || e instanceof SyntaxError)) return null; throw e; }
  }
  const writeSmall = (final, obj) => FC.renameSyncedAsync(`${final}.tmp-${process.pid}-${crypto.randomBytes(6).toString('hex')}`, final, JSON.stringify(obj, null, 1), { mode: 0o600, where, say });
  const blank = (s, L) => ({
    v: 1, id: String(s.att), msg: String(s.msg), conv: String(s.conv), account: String(s.account), kind: kindOf(s.kind),
    name: s.name == null ? null : String(s.name).slice(0, 256), mime: s.mime == null ? null : String(s.mime).slice(0, 128),
    stated: s.stated == null || !Number.isFinite(Number(s.stated)) ? null : Number(s.stated), month: L.month, rel: L.rel, at: Date.now(),
    kept: null, over: null, gone: null, removed: null,
  });
  // the index files a person reads beside the files (r6592 A4) — written once; a peer's text lives INSIDE them, never in a name
  async function about(file, obj) {
    try { await fs.promises.lstat(file); return; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    await writeSmall(file, obj);
  }
  async function folders(L, s) {
    await fs.promises.mkdir(L.msgDir, { recursive: true, mode: 0o700 });
    await about(path.join(L.convDir, '_about.json'), { kind: kindOf(s.kind), conversation: s.convTitle == null ? null : String(s.convTitle).slice(0, 256), vendorId: String(s.conv) });
    await about(path.join(L.msgDir, '_about.json'), { at: s.msgAt == null ? null : Number(s.msgAt), month: L.month, author: s.author == null ? null : String(s.author).slice(0, 256), vendorId: String(s.msg) });
  }
  async function landName(tmp, L, s) {   // → 'landed' | 'already' | 'stands'
    try { await fs.promises.link(tmp, L.file); return 'landed'; }
    catch (e) {
      if (e && e.code === 'EEXIST') return sameIdentity(await readRecord(L.record), s) ? 'already' : 'stands';
      if (!e || !NO_HARD_LINK.has(e.code)) throw e;
    }
    // no hard links on this disk: the test, then rename(2) (its window)
    try { await fs.promises.lstat(L.file); return sameIdentity(await readRecord(L.record), s) ? 'already' : 'stands'; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    await fs.promises.rename(tmp, L.file);
    return 'landed';
  }

  /** THE STREAMED STORE DOOR — see the module's head and the seam file. The door OWNS the body it is handed: on every way out
   *  (landed, already, cut, held, a purge, a name of another, an error) a body it did not read to its end is ENDED — a vendor's
   *  answer cancelled (`cancel`), a Node stream destroyed — so no socket is left reading. */
  // THE LANDINGS IN FLIGHT (the second fresh read's MUST 2): a file between its name and its record is never a trim's
  const landing = new Set();
  async function put(s) {
    let L = null;
    try { L = layoutOf(root, s); } catch { /* putBody refuses the identity by name */ }
    if (L) landing.add(L.file);
    try { return await putBody(s); } finally {
      if (L) landing.delete(L.file);
      endBody(s && s.stream);
      if (L && purged(String(s.account))) await dropLate(L, s.account);   // a purge meanwhile, on EVERY road (cut, held, stands, a failure): nothing it made stays
    }
  }
  function endBody(st) {
    try {
      if (st && typeof st.cancel === 'function') Promise.resolve(st.cancel()).catch((e) => say(`${where}: a body not needed could not be ended (${(e && e.code) || 'failed'})`));
      else if (st && typeof st.destroy === 'function') st.destroy();
    } catch (e) { say(`${where}: a body not needed could not be ended (${(e && e.code) || 'failed'})`); }
  }
  async function putBody(s) {
    const L = layoutOf(root, s);
    const bound = s.bound == null ? Infinity : Number(s.bound);
    const account = String(s.account);
    if (purged(account)) return { gone: true };
    const prior = await get(s);
    if (prior && prior.file) { return { landed: true, file: prior.file, bytes: prior.record.kept.bytes, record: prior.record, already: true }; }
    await folders(L, s);
    const tmp = path.join(L.msgDir, `.part-${process.pid}-${crypto.randomBytes(6).toString('hex')}`);   // never a name a restarted process (the same pid) meets again
    const fh = await fs.promises.open(tmp, 'wx', 0o600);
    let bytes = 0, out = null, open = true;
    try {
      if (s.room && !(await s.room())) out = { held: 'room' };
      let nextRoom = roomEvery;
      if (!out) {
        for await (const chunk of s.stream) {
          const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          if (bytes + b.length > bound) { out = { cut: { bound, bytes: bytes + b.length } }; break; }   // the iterator is returned: the body ends
          if (s.room && bytes + b.length >= nextRoom) { nextRoom += roomEvery; if (!(await s.room())) { out = { held: 'room' }; break; } }
          await fh.write(b, 0, b.length);
          bytes += b.length;
        }
      }
      if (!out) { try { await fh.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, where, say)) throw e; } }
      open = false; await fh.close();
      if (out) { await unlinkQuiet(tmp); if (kindOf(s.kind) === API_KIND) await dropApiFolders(L); return out; }
      if (purged(account)) { await unlinkQuiet(tmp); await dropLate(L, account); return { gone: true }; }
      // THE RECORD BEFORE THE NAME (the fresh read's MUST 2): a file that took its name and then lost its record write (a full disk,
      // a restart) stood with no record — every later open fetched it again and met «kept-name-stands» for good. Now the identity
      // is on disk first: such a file is THIS identity's, met as «already» and its record completed by the next landing
      if (!(await readRecord(L.record))) await writeSmall(L.record, blank(s, L));
      const how = await landName(tmp, L, s);
      await unlinkQuiet(tmp);
      if (how === 'stands') return { stands: true };
      const rec = { ...(await readRecord(L.record) || blank(s, L)) };
      if (how === 'landed' || !rec.kept) rec.kept = { bytes, at: Date.now() };
      rec.removed = null;
      rec.gone = null;   // its body came now: the platform serves it (a «no longer served» said before is over)
      rec.rel = L.rel; rec.month = L.month;   // where it stands NOW (a record first written by a find named the part's leaf)
      if (s.name != null) rec.name = String(s.name).slice(0, 256);
      rec.at = Date.now();
      await writeSmall(L.record, rec);
      if (purged(account)) { await dropLate(L, account); return { gone: true }; }   // a purge landed meanwhile: what this made goes again
      if (how === 'landed') tallyAdd(tallyKey(account, s.kind), 1, bytes);
      return { landed: true, file: L.file, bytes: how === 'already' ? (rec.kept && rec.kept.bytes) || bytes : bytes, record: rec, ...(how === 'already' ? { already: true } : {}) };
    } catch (e) {
      if (open) { try { await fh.close(); } catch (ce) { say(`${where}: its temp's close after a failure did not answer (${(ce && ce.code) || 'failed'})`); } }   // a failed close is said, never swallowed (the fd-close census)
      await unlinkQuiet(tmp);
      if (kindOf(s.kind) === API_KIND) await dropApiFolders(L);
      throw e;
    }
  }
  /** ONE find onto a file's record (r6592 A3): { over } | { gone } | { removed }; the other fields kept; `removed` clears `kept`. */
  async function mark(s, find) {
    const L = layoutOf(root, s);
    const keys = Object.keys(find || {}).filter((k) => k === 'over' || k === 'gone' || k === 'removed');
    if (keys.length !== 1) throw Object.assign(new Error('a find is one of over / gone / removed'), { code: 'files_find' });
    if (purged(String(s.account))) return null;
    await fs.promises.mkdir(L.msgDir, { recursive: true, mode: 0o700 });
    const rec = { ...(await readRecord(L.record) || blank(s, L)) };
    rec[keys[0]] = { ...(find[keys[0]] || {}), at: Date.now() };
    if (keys[0] === 'removed' && rec.kept) {   // REMOVED means its bytes go: the file with it (the tally follows the disk, never a count alone)
      const at = relAt(rec, L);
      let went = true;
      try { await fs.promises.unlink(at); } catch (e) { went = false; if (!e || e.code !== 'ENOENT') throw e; }
      if (went) tallyAdd(tallyKey(s.account, s.kind), -1, -(Number(rec.kept.bytes) || 0));
      rec.kept = null;
    }
    rec.at = Date.now();
    await writeSmall(L.record, rec);
    if (purged(String(s.account))) { await dropLate(L, s.account); return null; }
    return rec;
  }
  async function recordOf(s) { return readRecord(layoutOf(root, s).record); }
  /** { file, record } when kept and its bytes stand; { file: null, record } when only the record does; null when nothing does. */
  async function get(s) {
    const L = layoutOf(root, s);
    const record = await readRecord(L.record);
    if (!record) return null;
    const at = relAt(record, L);   // where it LANDED (its record's own path)
    if (record.kept) { try { await fs.promises.stat(at); return { file: at, record }; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }
    return { file: null, record };
  }
  /** THE OLD CACHE's MOVE (r6592 A5): a file `from` (the old cache's) takes its place in the layout by link(2) — the SAME file
   *  system only: EXDEV, a disk with no hard links, anything that refuses ⇒ it STAYS where it is (the old look-up still finds it),
   *  never a copy; then the old name goes (its bytes kept under the new one). → 'moved' | 'kept-already' | 'stays:<why>' */
  async function adopt(s, from, { at = null } = {}) {
    const L = layoutOf(root, s);
    if (purged(String(s.account))) return 'stays:purged';
    const prior = await get(s);
    if (prior && prior.file) return 'kept-already';
    let st;
    try { st = await fs.promises.lstat(from); } catch (e) { return `stays:${(e && e.code) || 'gone'}`; }
    if (!st.isFile()) return 'stays:not-a-file';
    await folders(L, s);
    if (!(await readRecord(L.record))) await writeSmall(L.record, blank(s, L));   // the record BEFORE the name (as put)
    let fresh = true;
    try { await fs.promises.link(from, L.file); }
    catch (e) {
      if (!e || e.code !== 'EEXIST') return `stays:${(e && e.code) || 'link'}`;
      if (!sameIdentity(await readRecord(L.record), s)) return 'stays:stands';
      fresh = false;   // this identity's file stood already (counted by the tally when it landed)
    }
    const rec = { ...(await readRecord(L.record) || blank(s, L)) };
    rec.kept = { bytes: st.size, at: Number.isFinite(Number(at)) && at ? Number(at) : Date.now() };
    if (s.name != null) rec.name = String(s.name).slice(0, 256);
    rec.at = Date.now();
    rec.rel = L.rel; rec.month = L.month;
    await writeSmall(L.record, rec);
    if (purged(String(s.account))) { await dropLate(L, s.account); return 'stays:purged'; }
    try { await fs.promises.unlink(from); } catch (e) { if (!e || e.code !== 'ENOENT') say(`${where}: the old cache's name could not go after its move (${(e && e.code) || 'failed'}) — the file has both names`); }
    if (fresh) tallyAdd(tallyKey(s.account, s.kind), 1, st.size);
    return 'moved';
  }
  // THE TALLY (lane bl-vault's account card: «Attachments kept: N files · X GB») — per account, walked ONCE off the loop at its first
  // ask (the kept files' own sizes: lstat, never a record parsed), then kept current in this process by each landing, move and removal
  const tallies = new Map(), tallyStale = new Set();
  // B-3774 (b) (主开发 r8076 (2)): a file an AGENT fetched through the api door lives in the account's `api-` folder: its own figure
  // («fetched by agents»), never in the attachments' tally, never in the sum the person's limit judges, never trimmed
  const isApiDir = (d) => path.basename(d).startsWith(`${API_KIND}-`);
  const tallyKey = (account, kind) => (kindOf(kind) === API_KIND ? `${API_KIND}|${String(account)}` : String(account));
  const KEPT_NAME = /^f-[0-9a-f]{16}(\.[a-z0-9]{1,8})?$/;
  async function walkKept(account, { api = false } = {}) {
    const out = [];
    const walk = async (d, depth) => {
      let names = [];
      try { names = await fs.promises.readdir(d, { withFileTypes: true }); } catch (e) { if (e && e.code === 'ENOENT') return; throw e; }
      for (const n of names) {
        const q = path.join(d, n.name);
        if (n.isDirectory()) { if (depth < 3) await walk(q, depth + 1); continue; }
        if (!n.isFile()) continue;
        const temp = n.name.startsWith('.part-') || n.name.includes('.tmp-');   // a landing's temp or a record's / an index file's
        if (!temp && !KEPT_NAME.test(n.name)) continue;
        let st;
        try { st = await fs.promises.lstat(q); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; continue; }
        if (temp) {   // a temp UNTOUCHED for an hour was left by an ended landing (a restart, a crash — whatever its pid): it goes
          if (Date.now() - st.mtimeMs > STALE_TEMP_MS) { try { await fs.promises.unlink(q); } catch (e) { if (!e || e.code !== 'ENOENT') say(`${where}: a temp left by an ended landing could not go (${(e && e.code) || 'failed'})`); } }
          continue;
        }
        out.push({ file: q, bytes: st.size });
      }
    };
    for (const a of await accountDirs(account)) if (isApiDir(a) === !!api) await walk(a, 0);   // account → c- → month → m- → its files (the agents' folder apart)
    return out;
  }
  async function tallyOf(account, { api = false } = {}) {
    const k = api ? tallyKey(account, API_KIND) : String(account);
    if (purged(String(account))) { tallies.delete(k); return { files: 0, bytes: 0 }; }
    for (;;) {
      const v = tallies.get(k);
      if (v && !(v instanceof Promise)) return { files: v.files, bytes: v.bytes };
      if (v) { try { await v; } catch { /* the next turn walks again */ } continue; }
      tallyStale.delete(k);
      const p = walkKept(String(account), { api }).then((list) => { if (tallyStale.delete(k)) { tallies.delete(k); return null; } const r = { files: list.length, bytes: list.reduce((s, x) => s + x.bytes, 0) }; tallies.set(k, r); return r; }, (e) => { tallies.delete(k); throw e; });
      tallies.set(k, p);
      await p;
    }
  }
  const tallyAdd = (account, files, bytes) => {
    const k = String(account), v = tallies.get(k);
    if (v instanceof Promise) tallyStale.add(k); else if (v) { v.files += files; v.bytes += bytes; }
  };
  /** A PERSON's STORAGE LIMIT (r6592 A6): beyond `limit` bytes the least recently opened kept files go — the time this process last
   *  served one (`openedAt`, never written), else its landing — each said on its record (`removed`: by the limit); without a limit
   *  (none set: the default) nothing is EVER removed. → { removed, bytes } */
  //  ONE AT A TIME per account (the fresh read's should 1: two landings' trims removed one file twice in the count); `spare` = files
  //  never removed by this trim — the one just landed and those served in the last minute (its MUST 4: a 90 MB open under a 64 MB
  //  number removed itself, and a file between its stat and its read went from under the route)
  const trimming = new Map();
  function trimTo(account, limit, openedAt = new Map(), { spare = null } = {}) {
    const k = String(account);
    const run = (trimming.get(k) || Promise.resolve()).catch(() => null).then(() => trimOnce(k, limit, openedAt, spare));
    const tail = run.catch(() => null).finally(() => { if (trimming.get(k) === tail) trimming.delete(k); });
    trimming.set(k, tail);
    return run;
  }
  async function trimOnce(account, limit, openedAt, spare) {
    if (!Number.isFinite(Number(limit)) || Number(limit) <= 0) return { removed: 0, bytes: 0 };
    const list = await walkKept(String(account));
    let total = list.reduce((s, x) => s + x.bytes, 0);
    if (total <= limit) return { removed: 0, bytes: 0 };
    const recPath = (f) => path.join(path.dirname(f), `${path.basename(f).split('.')[0]}.record.json`);
    const spared = (f) => landing.has(f) || (typeof spare === 'function' ? !!spare(f) : !!(spare && spare.has(f)));   // asked LIVE (a queued trim runs later)
    const rows = [];
    for (const x of list) {
      const r = await readRecord(recPath(x.file));
      if (!r || !r.kept) continue;   // its record does not say kept: a landing between its name and its record (or none at all) — never a trim's
      rows.push({ ...x, rec: r, opened0: Number(openedAt.get(x.file)) || 0, at: Number(openedAt.get(x.file)) || (r && r.kept && Number(r.kept.at)) || 0 });
    }
    // a limit the files it may NOT remove pass alone is not reached by removing the rest: nothing goes, said (the second read's should 2)
    const fixedBytes = total - rows.filter((x) => !spared(x.file)).reduce((s, x) => s + x.bytes, 0);
    if (fixedBytes > limit) { say(`${where}: the files just opened alone pass the person's limit — nothing removed`); return { removed: 0, bytes: 0, unreachable: true }; }
    rows.sort((a, b) => a.at - b.at);
    const out = { removed: 0, bytes: 0 };
    for (const x of rows) {
      if (total <= limit) break;
      if (spared(x.file)) continue;
      if ((Number(openedAt.get(x.file)) || 0) > x.opened0) continue;   // opened SINCE its row was read: the newest now
      try { await fs.promises.unlink(x.file); } catch (e) {
        if (e && e.code === 'ENOENT') { total -= x.bytes; continue; }   // gone meanwhile (another road): not this trim's removal
        say(`${where}: a file over the person's limit could not go (${(e && e.code) || 'failed'})`); continue;
      }
      total -= x.bytes; out.removed++; out.bytes += x.bytes; tallyAdd(account, -1, -x.bytes);
      const cur = await readRecord(recPath(x.file)).catch(() => null);   // the record AS IT IS NOW (a find written meanwhile is kept)
      if (cur) { try { await writeSmall(recPath(x.file), { ...cur, kept: null, removed: { by: 'limit', at: Date.now() }, at: Date.now() }); } catch (e) { say(`${where}: a removal by the person's limit could not be written on its record (${(e && e.code) || 'failed'})`); } }
    }
    return out;
  }
  /** An account's kept folders (its purge's), by the account's own hash — whatever kind its folder was made under. */
  async function accountDirs(account) {
    const tail = `-${hex(account, 12)}`;
    let names = [];
    try { names = await fs.promises.readdir(root); } catch (e) { if (e && e.code === 'ENOENT') return []; throw e; }
    return names.filter((n) => n.endsWith(tail) && /^[a-z][a-z0-9]{0,15}-[0-9a-f]{12}$/.test(n)).map((n) => path.join(root, n));
  }
  /** An account purged: its tally goes (a re-added id counts again from its own walk). */
  /** B-3774 (b) (主开发 r8076 (1)): the files AGENTS fetched through an account's api door go WITH the account — whatever its retention
   *  (its own `api-` folder only; the attachments' folders keep their own law). → { removed: true } | { removed: false, code } */
  async function removeApi(account) {
    const d = path.join(root, `${API_KIND}-${hex(account, 12)}`);
    try { await fs.promises.rm(d, { recursive: true, force: true }); } catch (e) { return { removed: false, code: (e && e.code) || 'failed' }; }
    for (const k of [tallyKey(account, API_KIND)]) { tallies.delete(k); tallyStale.add(k); }
    return { removed: true };
  }
  /** B-3774 (b) (主开发 r8076 / r8367): ONE kept api file — its OWN message folder (the call's id), never the conversation's folder: the
   *  PERSON's orphans sweep takes exactly the entries it listed, one by one (nothing else takes them). → { removed: true } | { removed: false, code } */
  async function removeApiEntry({ account, conv, msg, msgAt } = {}) {
    let L;
    try { L = layoutOf(root, { account, kind: API_KIND, conv, msg, msgAt, att: 'body' }); } catch (e) { return { removed: false, code: (e && e.code) || 'files_identity' }; }
    try { await fs.promises.rm(L.msgDir, { recursive: true, force: true }); } catch (e) { return { removed: false, code: (e && e.code) || 'failed' }; }
    await dropApiFolders(L);   // fold (d): its month's and conversation's folders when nothing else stands in them
    const k = tallyKey(account, API_KIND); tallies.delete(k); tallyStale.add(k);
    return { removed: true };
  }
  function forget(account) { for (const k of [String(account), tallyKey(account, API_KIND)]) { tallies.delete(k); tallyStale.add(k); } }   // a walk in flight never stores the purged account's numbers
  return { root, layoutOf: (s) => layoutOf(root, s), put, mark, recordOf, get, accountDirs, adopt, tallyOf, trimTo, forget, removeApi, removeApiEntry };
}

module.exports = { createChannelFiles, layoutOf, extOf, monthOf, kindOf, MIME_EXT, NO_HARD_LINK, ROOM_EVERY, API_KIND };
