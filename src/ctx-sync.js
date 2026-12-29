'use strict';
/**
 * THE context-folder sync — ONE implementation for every machine
 * (CS separation, 2.277.0; docs/design-cs-unification.md row "Ctx sync").
 *
 * WHAT IT DOES: keeps a Task Group's contextDir mirrored at
 * <remoteHome>/.vibespace/ctx/<groupId> on the machine a member session runs
 * on — bidirectional, newer-wins, never deletes, `.vibespace/` excluded —
 * so injected file paths actually exist there and remote-written artifacts
 * flow back (local signature change ⇒ every member re-injects next turn).
 * LOCAL sessions read the contextDir directly: no sync is genuinely
 * TRANSPORT-ONLY, not a divergence.
 *
 * WHY IT LIVES HERE: it used to exist twice with DIFFERENT semantics —
 * ssh = a bidirectional rsync pair with NO caps; dial = a per-file hashed
 * sync with a SILENT ≤400-files/≤2MB cap. A 3MB context file reached every
 * ssh host and silently never reached a dial device, and nobody could see
 * why. Now the hashed sync over the device link is the one implementation
 * for all transports; ssh keeps its rsync pair ONLY as the legacy fallback
 * when the device link is down (the writer-sweep pattern), and every capped
 * skip is REPORTED through onSkip — a bounded sync may refuse a file, it may
 * never lose one silently.
 *
 * Sync semantics over the device link, on every transport. The rsync pair
 * of an ssh machine whose link is down knows none of them: the later time of
 * two wins there, each side's by its own clock, whatever was copied when; no
 * bound, no list of what was left, nothing asked before a file is written:
 *  - inventory probe = one dm.runCmd (portable: GNU-else-BSD stat,
 *    sha256sum-else-shasum) listing mtime+sha per remote file;
 *  - which of two that differ goes over the other: the side that has not
 *    moved since both were the same is the older one; where that is not
 *    known, the older by its last change (the other clock's error taken off);
 *  - nothing is laid over a place that was not asked right before it: one
 *    that gives no answer, is over a bound, is a link, or changed since the
 *    list was made is LEFT AS IT IS on both sides and handed back by its name
 *    (`left`), and the group's row says it; the rel path is remote-supplied
 *    (traversal-guarded);
 *  - equal sha ⇒ skip both directions (fsWrite can't preserve mtimes, so
 *    content equality is what makes echo ping-pong impossible).
 */
const fsp = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const KB = require('./kept-beside.js');   // the one rule for the name of a version that is kept
const RC = require('./remote-command.js');   // B-3972 unit 3 (主开发 r14604): the rsync fallback's far commands, the one builder's

// Bounds: a sync must stay bounded (this runs on a 60s timer over a mux that
// also carries live sessions) — but the old 2MB/400 silently ate real files.
const FILE_CAP = 16 * 1024 * 1024; // per file
// B-5278 (a): a file over LINE_FILE_MAX rides the agent's byte stream (fs-write-stream: a window of data frames, its size and
// sha256 checked by the device, renamed into place) — never ONE control line (a 16 MiB file was ≈21 MiB of base64 in one line,
// a missing bound at this producer). An older agent lacks the stream: the client refuses it BEFORE anything is sent (an unknown
// op would hang) and the file goes as one line, as before
const LINE_FILE_MAX = 1024 * 1024;
const MAX_FILES = 1000;            // per group dir

// THE COPY NEVER LAYS AN OLDER FILE OVER A NEWER ONE (主开发 r19209, lane hub-loop-stalls). A name one side's list lacks was «not there»,
// and the other side's copy was laid over it: a folder that gave no answer, a file over a bound, a link, a list cut short by its bound. And
// a copy's own time is the moment it was laid, by that side's clock: what a person saved while it was on its way, or within the clocks'
// difference behind it, read as older than the copy and was taken back at the next pass.
/** WHAT IS KNOWN OF A PAIR OF FOLDERS, kept in the folder's own `.vibespace` (which no copy carries), so it goes on behind a start of the hub, and with the folder wherever that goes:
 *  - `files`, what both sides held when they were last the same (name → sha256): the side that has not moved since is the older one, and where neither stands as it did, both were changed;
 *  - `sent`, what went there and is not known to stand there (name → {sha, size, at, end}), noted before it goes: a write that ended half way (a full disk, a quota that shows itself to
 *    no question beforehand) leaves the begin of it or an empty file, and one whose answer was lost stands whole. Neither is somebody's newer words. `at` to `end` is that write's own time;
 *    its bytes (`data`) are of this hub's life, those of the last ones, FILE_CAP together;
 *  - `since`, when the last rsync pair began that made both sides the same: it tells nobody what it moved, but of a file whose last change is older nobody touched that side since.
 *  What cannot be read there is not known: then both may have been changed */
const inStep = new Map(), IN_STEP_MOST = 200, pairOf = (hostId, local, remoteDir) => `${hostId}\0${local}\0${remoteDir}`, SHA = /^[0-9a-f]{64}$/;
const plain = (x) => String(x).replace(/[^\w.-]/g, '_'), stepFile = (local, hostId, remoteDir) => path.join(local, '.vibespace', `in-step-${plain(hostId)}-${plain(path.posix.basename(remoteDir))}.json`);   // (two Task Groups may share a folder and a machine)
async function stepOf(hostId, local, remoteDir) {
  const key = pairOf(hostId, local, remoteDir); let m = inStep.get(key);
  if (!m) {
    m = { files: new Map(), sent: new Map(), full: new Map(), since: 0, out: 0, was: '' };
    try {
      m.was = await fsp.readFile(stepFile(local, hostId, remoteDir), 'utf8'); const o = JSON.parse(m.was);
      if (o.v === 1 && o.there === remoteDir) {
        for (const [k, v] of Object.entries(o.files || {})) if (SHA.test(v)) m.files.set(k, v);
        for (const [k, v] of Object.entries(o.sent || {})) if (v && SHA.test(v.sha) && [v.size, v.at, v.end].every(Number.isFinite)) m.sent.set(k, { sha: v.sha, size: v.size, at: v.at, end: v.end });
        m.since = m.out = Number.isFinite(o.since) ? o.since : 0;
      }
    } catch { /* none, or not read: nothing is known of this pair */ }
  }
  inStep.delete(key); if (inStep.size >= IN_STEP_MOST) inStep.delete(inStep.keys().next().value); inStep.set(key, m); return m;
}
/** …and written where it moved, whole or not at all. A folder that does not take it leaves what this life of the hub knows */
async function keepStep(m, hostId, local, remoteDir) {
  const by = (a, b) => (a[0] < b[0] ? -1 : 1), text = JSON.stringify({ v: 1, there: remoteDir, ...(m.since ? { since: m.since } : {}), files: Object.fromEntries([...m.files].sort(by)), sent: Object.fromEntries([...m.sent].sort(by).map(([k, s]) => [k, { sha: s.sha, size: s.size, at: s.at, end: s.end }])) }), file = stepFile(local, hostId, remoteDir); if (text === m.was) return;
  try { await fsp.mkdir(path.dirname(file), { recursive: true }); await require('./fd-close.js').renameSyncedAsync(`${file}.tmp`, file, text, { where: '[ctx-sync] what two folders last had in common', say: (l) => console.warn(l) }); m.was = text; m.out = m.since; } catch { /* asked again at the next pass */ }
}
/** 主开发 r19231: how many earlier versions of one file lie beside it at the most. Two that are written by turns would fill the folder; past it both stay as they are, and the row says so */
const KEPT_MOST = 5;
const hashOf = (b) => crypto.createHash('sha256').update(b).digest('hex'), EMPTY = hashOf('');
const held = new Set(), nowS = () => Math.floor(Date.now() / 1000);   // the notes whose bytes are at hand, the oldest first
const arrived = (m, rel) => { held.delete(m.sent.get(rel)); m.sent.delete(rel); m.full.delete(rel); };
function sending(m, rel, data) {
  arrived(m, rel); const s = { sha: hashOf(data), size: data.length, at: nowS(), end: nowS() + 44, data }; m.sent.set(rel, s); held.add(s);
  let n = 0; for (const x of [...held].reverse()) { n += x.data.length; if (n > FILE_CAP) { x.data = null; held.delete(x); } }
  return s;
}
/** is that text (its hash, its length) the begin of `whole`? Nothing of it is lost then where `whole` takes its place; an empty one is the begin of any */
const beginOf = (sha, size, whole) => size <= whole.length && hashOf(whole.subarray(0, size)) === sha;
/** THE RSYNC PAIR writes on both sides and tells nobody what: what was known of the two goes, in the folder's own record too */
async function forget(hostId, local, remoteDir) {
  const m = await stepOf(hostId, local, remoteDir), n = m.files.size + m.sent.size; m.since = 0;
  for (const rel of [...m.sent.keys()]) arrived(m, rel);
  m.files.clear(); m.full.clear(); if (n) await keepStep(m, hostId, local, remoteDir);
  return m;
}
/** the disk's own word that nothing stands there (a paired machine's comes as its message alone) */
const isGone = (e) => /\bENOENT\b/.test(`${(e && e.code) || ''} ${(e && e.message) || ''}`);
/** why a file that both sides have is left as it is on both (the page has the words: src/lib/task-detail.js) */
const LEFT = Object.freeze(['unread-here', 'unread-there', 'big-here', 'big-there', 'link-here', 'link-there', 'folder-here', 'folder-there', 'shut-here', 'shut-there', 'count', 'kept-most']);
const DIFFERS = new Set(['big-there', 'folder-here', 'folder-there', 'shut-here', 'shut-there', 'count', 'kept-most']);   // …where the two were compared and are not the same; of the others nobody knows
// a file on its way to its name is no file of the folder: this copy's own (`.vs-ctx-`: the only name it ever removes), and a save's (`.vs-save-`, of a person or of
// a paired machine's agent: passed over and never touched, where a save was cut short it is the one whole text)
const STAGED = /(?:^|\/)\.vs-(?:ctx|save)-[0-9a-f]{12}(?:\.part)?$/, OWN_TEMP = /^\.vs-ctx-[0-9a-f]{12}(?:\.part)?$/;
const NO_NEW_FILE = new Set(['EACCES', 'EPERM', 'EROFS', 'EBUSY']);
/** a file of another account, one with a second name, one in a folder that takes no new file: written in place, as ever (a new one in its place would be this account's
 *  alone). Where the disk is full that cuts it: what stands then is the begin of the copy and nobody's newer words (`begun`, its hash) */
async function overIt(file, data, free) {
  if (!await free()) return false;
  try { await fsp.writeFile(file, data); return true; } catch (e) {
    const now = await fsp.readFile(file).catch(() => null);
    if (now && now.length < data.length && data.subarray(0, now.length).equals(now)) e.begun = hashOf(now);
    throw e;
  }
}
/** `data` at `file`, whole or not at all, and only while `free()` says so, asked right before its name changes hands; its mode and its group are kept (a new one has `mode`) */
async function landHere(file, data, free, mode) {
  const was = await fsp.lstat(file).catch(() => null), tmp = path.join(path.dirname(file), `.vs-ctx-${crypto.randomBytes(6).toString('hex')}`);
  if (was && !(was.nlink === 1 && (typeof process.getuid !== 'function' || was.uid === process.getuid()))) return overIt(file, data, free);
  try {
    await require('./fd-close.js').renameSyncedAsync(`${tmp}.part`, tmp, data, { ...(was ? { mode: was.mode & 0o777 } : mode ? { mode } : {}), where: '[ctx-sync] a file of a group folder', say: (l) => console.warn(l) });
    if (was && (await fsp.lstat(tmp)).gid !== was.gid) await fsp.chown(tmp, was.uid, was.gid);
    if (!await free()) { await fsp.unlink(tmp); return false; }
    await fsp.rename(tmp, file); return true;
  } catch (e) {
    await fsp.unlink(tmp).catch(() => { });
    if (was && NO_NEW_FILE.has(e.code)) return overIt(file, data, free);
    throw e;
  }
}

const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// Row B-907c: THE KIND OF A COPY THAT FAILED, a CLOSED word of ours. The journal prints the failure's code and this kind (task-groups-wiring's
// `failSaid`), never the machine's words: they can hold a folder or an address. Read from an errno — its name (node's own errors, a paired
// machine's «ENOSPC: …») or its number at the end of a line of rsync's («… (28)») —, else from the English words, else what stopped the link
// (causeOf), else the failure's own code. A sign-in that ssh refused is no denied folder
const DISK_FULL = 'disk full', DENIED = 'folder denied', READ_ONLY = 'read-only';
const ERRNO_KIND = { ENOSPC: DISK_FULL, EDQUOT: DISK_FULL, 28: DISK_FULL, 122: DISK_FULL, EROFS: READ_ONLY, 30: READ_ONLY, EACCES: DENIED, EPERM: DENIED, 13: DENIED, 1: DENIED };
function kindOf(e, words = '') {
  const code = e && typeof e.code === 'string' ? e.code : '', t = `${(e && e.message) || ''}\n${words}`;   // a number is a program's exit status, no errno
  if (ERRNO_KIND[code]) return ERRNO_KIND[code];
  if (/Permission denied \([a-z]|Host key verification failed/i.test(t)) return 'sign-in denied';
  const no = /\b(ENOSPC|EDQUOT|EROFS|EACCES|EPERM)\b/.exec(t) || /\((28|122|30|13|1)\)[ \t\r]*$/m.exec(t);
  if (no) return ERRNO_KIND[no[1]];
  if (/No space left on device|quota exceeded|has no room for the new bytes/i.test(t)) return DISK_FULL;   // (the last: the agent's own words, asked for the room before it cuts a file)
  if (/Read-only file system/i.test(t)) return READ_ONLY;
  if (/Permission denied|Operation not permitted/i.test(t)) return DENIED;
  const link = causeOf(e, words);
  return link === 'other' && /^[A-Za-z][\w-]{1,40}$/.test(code) ? code : link;
}

/**
 * @param {object} o
 * @param {object} o.hosts       HostManager (deviceBounded resolves any machine)
 * @param {string} o.hostId      machine id (falsy would be local = no-op by design; callers gate)
 * @param {object} o.group       Task Group ({id, contextDir})
 * @param {string} o.remoteDir   <remoteHome>/.vibespace/ctx/<groupId>
 * @param {function} [o.onSkip]  (rel, why:'size'|'count'|'size-there'|'size-far', size) — REQUIRED honesty channel (the last two: over the bound on that machine, with one here or none)
 * @param {object} [o.names]     {here, there}: what this computer and that machine are called in the name of a version that is kept, on this computer (src/kept-beside.js)
 * @param {number} [o.connectMs]
 * @param {function} [o.away]    () → true while the storage of the group's folder HERE is not connected, or nobody may ask it (主开发 r18456): it can go while the machine is being reached, and its bare folder is neither read for
 *                               the one it stands for nor filled with what that machine has
 * @param {boolean} [o.consent]  the machine's Hub automation list is not asked: a machine reached by SSH, whose shared folders are kept in step whatever
 *                               the list says (decided, row B-0577; the dialog where the list is picked says so)
 */
async function syncGroupCtxOverDevice({ hosts, hostId, group, remoteDir, onSkip = () => { }, connectMs = 15000, consent = false, away = () => false, names = {} }) {
  const local = group.contextDir.replace(/\/+$/, '');
  const blockedMp = DOOR.blocked(local);   // B-afc4: a context folder on a storage that is not answering — never walked
  if (blockedMp) throw DOOR.refusal(blockedMp);
  // a link that did not answer has a code of its own; a refusal by name keeps its own (the caller reads it)
  const offline = (e) => { const kind = kindOf(e); return Object.assign(new Error('device offline'), { code: 'device_offline', ...(kind === 'other' ? {} : { copyKind: kind }) }); };
  let dm; try { dm = await hosts.deviceBounded(hostId, connectMs); } catch (e) { throw e && e.code ? e : offline(e); }
  if (!dm) throw offline(null);
  const BY = 'system:ctx-sync', LET = consent ? { consent: true } : {}; // lane device-act-audit: the Task Group context folder's two-way sync
  const sentAt = Math.floor(Date.now() / 1000);
  const inv = await dm.runCmd('sh', ['-c',
    // 主开发 r6759 (the stat forms): each form asked ON ITS OWN and only digits taken (0 when neither gives them, as before) — on GNU `-f`
    // is the FILE SYSTEM's form: a `-c` that failed put its text in the time's column
    `vsmt(){ vs_v=$(stat -c %Y -- "$1" 2>/dev/null); case $vs_v in ""|*[!0-9]*) vs_v=$(stat -f %m -- "$1" 2>/dev/null) ;; esac; case $vs_v in ""|*[!0-9]*) vs_v=0 ;; esac; printf '%s' "$vs_v"; }; ` +
    `printf 'VS-NOW\\t%s\\n' "$(date +%s)"; mkdir -p ${shq(remoteDir)}; cd ${shq(remoteDir)} && find . -type f ! -path './.vibespace/*' 2>/dev/null | while IFS= read -r f; do ` +
    `printf '%s\\t%s\\t%s\\n' "$(vsmt "$f")" ` +
    `"$( (sha256sum "$f" 2>/dev/null || shasum -a 256 "$f" 2>/dev/null) | cut -d' ' -f1)" "$f"; done`], { timeoutMs: 25000, waitMs: 30000, by: BY, ...LET });   // (this side waits past that machine's own bound: a list that ended at it comes home with what it has)
  const cut = !!inv && (inv.timedOut ? 'timed out' : inv.truncated ? 'too long' : inv.code ? 'not whole' : false);   // a list that ended early: what it lacks may stand there all the same
  // …on a machine that has a second road that one is taken, as ever: it has no bound, and of a list that ends at the same place each time the same files would never go
  if (consent && (inv?.timedOut || inv?.truncated)) throw Object.assign(new Error('the list of its files ended at its bound'), { code: 'ctx_sync_list_cut', copyKind: cut });
  const lines = String(inv?.stdout || '').split('\n'); if (cut) lines.pop();   // (its last line may be the begin of one)
  const remote = new Map(), gotAt = Math.ceil(Date.now() / 1000); // rel → {mt: by this computer's clock, raw: by that machine's, sha}
  let ahead = 0;   // seconds that machine's clock stands before this one's: it told its own at some instant between the asking and the answer, and only what that cannot explain is its error
  for (const line of lines) {
    const parts = line.split('\t');
    if (parts[0] === 'VS-NOW') { const its = parseInt(parts[1]) || sentAt; ahead = its > gotAt ? its - gotAt : its < sentAt ? its - sentAt : 0; continue; }
    if (parts.length < 3) continue;
    const rel = parts.slice(2).join('\t').replace(/^\.\//, ''), raw = parseInt(parts[0]) || 0;
    if (rel && !STAGED.test(rel) && !KB.isKept(rel)) remote.set(rel, { mt: raw && raw - ahead, raw, sha: parts[1] || '' });
  }
  // lane hub-fuse-sync-guard: the LOCAL half is async fs — the context folder is often on a storage mount (a 60 s timer
  // and every member prompt run this): a slow mount holds this sync's own await (one per host:group, server.js's
  // in-flight guard), never the main loop
  const localFiles = [], keptHere = new Map();   // (`keptHere`: the versions kept beside a file, by their name → {p, sha}. They lie on this computer alone: no road carries one, and this copy takes none away)
  let overCount = false;
  const walk = async (dir, rel) => {
    let ents = []; try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name === '.vibespace') continue;
      const p = path.join(dir, e.name), r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) await walk(p, r);
      else if (e.isFile()) {
        if (OWN_TEMP.test(e.name)) { const st = await fsp.stat(p).catch(() => null); if (st && Date.now() - st.mtimeMs > 3600e3) await fsp.unlink(p).catch(() => { }); }   // (what a hub that was killed left of its own)
        if (STAGED.test(e.name)) continue; if (KB.isKept(e.name)) { keptHere.set(r, { p }); continue; }
        if (localFiles.length >= MAX_FILES) { if (!overCount) { overCount = true; onSkip(r, 'count', 0); } continue; }
        try {
          const st = await fsp.stat(p);
          if (st.size > FILE_CAP) { onSkip(r, 'size', st.size); continue; }
          localFiles.push({ p, r, mt: Math.floor(st.mtimeMs / 1000), ms: st.mtimeMs, size: st.size });
        } catch { }
      }
    }
  };
  stillHere(away); await walk(local, ''); stillHere(away);   // (a list that was read while it went, or before it came, lacks files that are there)
  const shaOf = async (p) => { try { return hashOf(await fsp.readFile(p)); } catch (e) { return isGone(e) ? null : undefined; } };   // null: gone meanwhile · undefined: it cannot be read
  const mkdirs = new Set(), toPull = new Set(), left = [], missed = [], step = await stepOf(hostId, local, remoteDir), base = step.files, both = new Set();
  const localByRel = new Map(localFiles.map((f) => [f.r, f]));
  let pushed = 0, pulled = 0, failed = null, made = 0;
  // a file that did not get through: the pass goes on with the others, and its end hands on how many and the first one's cause; a file gone meanwhile is none
  // (`missed`, their names: of these nothing was judged, and what the pass before said of them stands)
  const lost = (code, e, rel) => { if (isGone(e)) return; failed = failed || { files: 0, code, copyKind: kindOf(e) }; failed.files++; missed.push(rel); };
  /** both sides have it, and neither is laid over the other: said by its name (`why`: LEFT; `differs`: the two were compared and are not the same) */
  const leave = (rel, why) => { left.push({ rel, why, ...(DIFFERS.has(why) ? { differs: true } : {}) }); };
  /** WHICH OF TWO THAT DIFFER GOES OVER THE OTHER: the one that has not moved since both were the same is the older, whatever two clocks say of it (a copy's own time is when it was laid); where that is not known, or both moved, the time of the last change */
  const overThere = (f, rm) => {
    const was = base.get(f.r); if (was && was === rm.sha) return true; if (was && was === f.sha) return false;
    if (!was && step.since) { const h = f.mt >= step.since, t = rm.mt >= step.since; if (h !== t) return h; }   // behind the rsync pair: the one side that was changed since is the newer
    both.add(f.r); return rm.mt <= f.mt + 1;
  };
  /** BOTH WERE CHANGED since they were the same (`both`; or nothing is known of when they were): the later one stands at the name, and the earlier one's words are not thrown away (主开发 r19231).
   *  They lie beside it ON THIS COMPUTER, whichever side's they are, under a name that says whose and when. Nobody carries that file further and nobody takes it away but a person: a copy that
   *  mirrors a deletion takes every lost folder and every half refill for one (r19288). One that is the exact begin of the later one is not kept, for nothing of it is lost (r19260), nor are the
   *  same words twice. → is there room for one more: 'yes' · 'has' (these very words lie there) · 'full' */
  const room = async (rel, sha) => {
    let n = 0; for (const [q, k] of keptHere) { if (!KB.isKept(q, rel)) continue; n++; if (k.sha === undefined) k.sha = await shaOf(k.p); if (k.sha === sha) return 'has'; }
    return n >= KEPT_MOST ? 'full' : 'yes';
  };
  /** …laid only where nothing stands, with the mode of the file whose words they are. A folder HERE that takes no new file is said on the row: then neither may give way */
  const keepBeside = async (rel, data, from, mode) => {
    let p; try { p = await KB.beside(path.resolve(local, rel), async (to) => (await landHere(to, data, async () => (await here(to)) === null, mode & 0o777) ? to : null), { from }); }
    catch (e) { if ([DENIED, READ_ONLY].includes(kindOf(e))) leave(rel, 'shut-here'); throw e; }
    keptHere.set(path.relative(local, p), { p, sha: hashOf(data) }); made++;
  };
  /** a whole file of that machine's → its bytes · 'big' · null: not read, or not whole (the next pass reads it again) */
  const readThere = async (rel) => {
    const r = await dm.fsReadRange(`${remoteDir}/${rel}`, 0, FILE_CAP + 1);
    if (!r?.data) return null;
    if (r.data.length > FILE_CAP) return { big: r.data.length };
    // r7308 (the short-read law, lane card-door-in-chat): only a WHOLE read is written here — a short count (the file's size as the
    // device stated it at the read) is «not read», and an older agent's padded bytes stand only when the file did not shrink under the
    // read (r7522: the ONE rule, src/read-stood-whole.js — a file that only grew lands); else nothing is written (the next pass reads it again)
    if (typeof r.size === 'number' && r.data.length !== Math.min(r.size, FILE_CAP + 1)) return null;
    if (!r.counted) { let s2 = null; try { s2 = (await dm.fsStat(`${remoteDir}/${rel}`)).stat; } catch { s2 = null; } if (!require('./read-stood-whole.js').stoodWhole({ size: r.size }, s2, r.data.length)) return null; }   // r7522 (1): the ONE rule
    return { data: r.data };
  };
  /** what stands at that place there, asked right before it is written: {mt, size, isDir, link} · null: nothing · undefined: that machine's own disk does not say. A link that is gone, or a
   *  question with no answer in its time, says nothing of a file: it is thrown, a failure of the pass */
  const there = async (rel) => {
    let e; try { const r = await dm.fsStat(`${remoteDir}/${rel}`); if (r && r.stat) return { ...r.stat, mt: Math.floor(r.stat.mtimeMs / 1000) }; e = new Error((r && r.error) || 'no answer'); } catch (x) { e = x; }
    const its = /^(E[A-Z0-9]+): /.exec(String((e && e.message) || '')); if (!its) throw e; return its[1] === 'ENOENT' ? null : undefined;
  };
  /** does nothing stand there but what this copy put there itself: all that was sent and never answered for; or, changed within that write's own time, the begin of it or an empty file (a file
   *  that somebody cut down or emptied an hour later is theirs) */
  const ownThere = async (f, rm) => {
    const s = step.sent.get(f.r); if (!s) return false; if (rm.sha === s.sha) return true;
    if (rm.mt < s.at - 2 || rm.mt > s.end) return false; if (rm.sha === EMPTY) return true;
    const data = s.data || (f.sha === s.sha ? await fsp.readFile(f.p).catch(() => null) : null), at = data && await there(f.r);
    return !!at && beginOf(rm.sha, at.size, data);
  };
  /** …and here: a stat, never through a link · null: nothing · undefined: no answer */
  const here = (p) => fsp.lstat(p).then((st) => st, (e) => (isGone(e) || (e && e.code === 'ENOTDIR') ? null : undefined));
  for (const f of localFiles) {
    const rm = remote.get(f.r);
    f.sha = await shaOf(f.p);
    if (!f.sha) { if (rm && f.sha === undefined) leave(f.r, 'unread-here'); continue; }
    if (rm && rm.sha === f.sha) { base.set(f.r, f.sha); arrived(step, f.r); continue; }      // identical — nothing to move either way
    if (rm && !(rm.sha && rm.mt)) { leave(f.r, 'unread-there'); continue; }
    let went = null;
    try {
      if (rm && await ownThere(f, rm)) base.set(f.r, rm.sha);      // (that side has not moved: what stands there is this copy's own)
      if (rm && !overThere(f, rm)) { toPull.add(f.r); continue; }      // the pull pass owns it
      // THE PLACE IS ASKED ONCE MORE BEFORE IT IS WRITTEN: what the list lacks may stand there (a folder that let nobody in, a list cut
      // short), and what it names may have changed since. Only a place that is empty, or stands as it was listed, is written
      const at = await there(f.r); if (at === null) base.delete(f.r);   // what both had of a name ends where it is missing on one side: one that comes to stand there again is somebody's
      if (at && at.isDir) { leave(f.r, 'folder-there'); continue; }
      if (at === undefined || (at && !rm)) { if (!(at && cut)) leave(f.r, at && at.link ? 'link-there' : 'unread-there'); continue; }
      if (at && rm && at.mt !== rm.raw) continue;   // (the next pass has its new form)
      const buf = await fsp.readFile(f.p);
      if (at && both.has(f.r) && !beginOf(rm.sha, at.size, buf)) {   // theirs is the earlier one: its words come here first, and it must stand as it was read
        const may = await room(f.r, rm.sha); if (may === 'full') { leave(f.r, 'kept-most'); continue; }
        if (may === 'yes') {
          const r = await readThere(f.r); if (!r) continue; if (r.big) { leave(f.r, 'big-there'); continue; } if (away()) break;
          if (hashOf(r.data) !== rm.sha) continue; await keepBeside(f.r, r.data, names.there, at.mode);
          const still = await there(f.r); if (!still || still.mt !== rm.raw) continue;
        }
        base.set(f.r, rm.sha);   // its words are safe here, and that side has not moved since: where it refuses ours, a kept one that a person deleted is not laid again
      }
      const dir = path.posix.dirname(`${remoteDir}/${f.r}`);
      if (dir !== remoteDir && !mkdirs.has(dir)) { try { await dm.fsMkdir(dir, { by: BY, ...LET }); } catch { } mkdirs.add(dir); }
      went = sending(step, f.r, buf);
      let streamed = false;
      if (buf.length > LINE_FILE_MAX && typeof dm.fsWriteStream === 'function') {
        try { await dm.fsWriteStream(`${remoteDir}/${f.r}`, { source: require('stream').Readable.from([buf]), size: buf.length, overwrite: true, by: BY, ...LET }); streamed = true; }
        catch (e) { if (!e || e.code !== 'host_needs_daemon') throw e; }   // no stream on that agent: the one line below; any other refusal skips it, as before
      }
      if (!streamed) await dm.fsWrite(`${remoteDir}/${f.r}`, buf, { by: BY, save: true, ...LET });   // `save`: whole or not at all, the room asked first, as a person's save from the Files window (an older agent knows no such word)
      base.set(f.r, went.sha); arrived(step, f.r); pushed++;
    } catch (e) {
      const said = String((e && e.message) || ''), shut = !!went && [DENIED, READ_ONLY].includes(kindOf(e)), moved = /changed on that machine while this save was on its way/.test(said);
      if (went) { went.end = nowS() + 14; if (shut || moved || /has no room for the new bytes|the part was removed/.test(said)) arrived(step, f.r); }   // (`end`: the agent's own bound, what it still cuts of a file it cuts within that; where it says that it wrote nothing, or took its part away again, there is nothing to know)
      if (moved) continue;   // (the next pass has its new form)
      if (rm && shut) leave(f.r, 'shut-there');
      lost('ctx_sync_push_failed', e, f.r);
    }
  }
  for (const [rel, rm] of remote) {
    const lf = localByRel.get(rel);
    if (lf && !toPull.has(rel)) continue;    // the push pass owned it
    const lp = path.resolve(local, rel);
    if (lp !== local && !lp.startsWith(local + path.sep)) continue; // traversal guard on remote-supplied rel
    let was = lf ? { mtimeMs: lf.ms, size: lf.size } : null;   // the place here as it stood when it was compared
    /** may it land here now. A file the list above does not name may stand here all the same, and newer: its folder or it gave no answer, it is over a bound, it is a link; and one that was compared may have changed since */
    const free = async () => {
      const st = await here(lp);
      if (was) return !!st && st.mtimeMs === was.mtimeMs && st.size === was.size;
      if (st === null) return true;
      leave(rel, !st ? 'unread-here' : st.isDirectory() ? 'folder-here' : st.isSymbolicLink() ? 'link-here' : st.size > FILE_CAP ? 'big-here' : 'unread-here'); return false;
    };
    try {
      if (!lf && overCount) {   // past the thousandth file the list here ends, and what stands beyond it is compared by itself: only what is not the same, and not known, is left
        const st = await here(lp);
        if (st && st.isFile() && st.size <= FILE_CAP) {
          if (rm.sha && rm.sha === base.get(rel)) continue;   // (that side has not moved)
          const sha = await shaOf(lp);
          if (sha && sha === rm.sha) { base.set(rel, sha); continue; }
          if (sha && sha === base.get(rel)) was = st;
          else { if (sha !== null) leave(rel, !sha ? 'unread-here' : rm.sha ? 'count' : 'unread-there'); continue; }
        }
      }
      if (!await free()) continue; if (!was) base.delete(rel);   // (missing here: as there)
      if (was && !await fsp.access(lp, require('fs').constants.W_OK).then(() => true, () => false)) { leave(rel, 'shut-here'); continue; }   // one that may not be written here is not replaced either, and not read for nothing
      const may = lf && both.has(rel) ? await room(rel, lf.sha) : 'has', texts = `${lf ? lf.sha : ''} ${rm.sha}`;
      if (may === 'full' && step.full.get(rel) === texts) { leave(rel, 'kept-most'); continue; }   // (read once, and not the begin of theirs: not read again while neither side moves)
      const r = await readThere(rel);
      if (!r) continue;
      if (r.big) { onSkip(rel, was ? 'size-there' : 'size-far', r.big); if (was) leave(rel, 'big-there'); continue; }
      if (away()) break;
      const begins = may !== 'has' && beginOf(lf.sha, lf.size, r.data); if (may === 'full' && !begins) { step.full.set(rel, texts); leave(rel, 'kept-most'); continue; }
      await fsp.mkdir(path.dirname(lp), { recursive: true });
      if (may === 'yes' && !begins) { const mine = await fsp.readFile(lp), st = await here(lp); if (!st || hashOf(mine) !== lf.sha) continue; await keepBeside(rel, mine, names.here, st.mode); }
      if (lf && both.has(rel) && !begins) base.set(rel, lf.sha);   // (and so here)
      if (!await landHere(lp, r.data, free)) continue;
      base.set(rel, hashOf(r.data)); arrived(step, rel); pulled++;
    } catch (e) { if (e && e.begun) base.set(rel, e.begun); lost('ctx_sync_pull_failed', e, rel); }   // (…`begun`: this side has not moved either, and is no newer than what it is the begin of)
  }
  for (const rel of [...base.keys(), ...step.sent.keys(), ...step.full.keys()]) if (!remote.has(rel) && !localByRel.has(rel)) { base.delete(rel); arrived(step, rel); }
  if (!away()) await keepStep(step, hostId, local, remoteDir);
  if (cut && !failed) failed = { files: 0, code: 'ctx_sync_list_cut', copyKind: cut };
  return { pushed, pulled, via: 'device', left, missed, cut: !!cut, kept: made, beside: [...keptHere.keys()].sort(), ...(failed ? { failed } : {}) };
}

// ── B-3972 unit 3 (主开发 r14604 / r14613, round 365): THE FOLDER NEVER BECOMES TEXT OF A FAR COMMAND ──
// The folder (the far machine's own home + .vibespace/ctx/<group id>) rides as the one builder's encoded argument in the mkdir, and
// rsync keeps it off the far login shell by its own option (-s: the path sent inside rsync's protocol) WHERE BOTH rsyncs SPEAK IT —
// decided by a PROBE at run time (each rsync's own --help names the option), never stated as a fact of any make. Where they do not,
// NOTHING THAT WORKS TODAY STOPS WORKING for a folder of the closed SAFE set; any other is REFUSED by its code word, nothing made on
// the far side. An UNREAD probe is never «speaks it» and never «does not»: the sync does not run, and says why by a closed word.
// THE PLAIN ROAD's closed set, by class — IN: ASCII letters and digits (no shell reads them); «/» «.» «_» «-» (the words of a path);
// «+» «@» «,» «=» (no login shell of ours — sh, dash, bash, zsh, BusyBox, fish, csh, tcsh — reads them in the middle of a word that
// begins with a slash). OUT: white space of every kind (it splits), quotes, backslash, «$», backtick, «;» «&» «|» «<» «>», parentheses
// (shell syntax), «*» «?» brackets and braces (globs), «~» (a home), «!» (csh history), «#» (a comment in some), «^», «:» (rsync's own
// host split), «%» and every byte above 0x7F (not established for every shell and locale), control characters.
const SAFE_PATH = /^[A-Za-z0-9/._+@,=-]+$/;
const PATTERN_CHARS = /[*?[]/;   // THE SECLUDED ROAD's one closed check: the far rsync itself reads «*», «?», «[» as a pattern on the pull
const SECLUDED_WORDS = /--secluded-args|--protect-args/;   // the option's two names in rsync's own --help
const FAR_RSYNC_PROBE = 'command -v rsync >/dev/null 2>&1 || { echo VS-RSYNC-NONE; exit 0; }; h=$(rsync --help 2>&1); case $h in *--secluded-args*|*--protect-args*) echo VS-RSYNC-SECLUDED ;; *) echo VS-RSYNC-PLAIN ;; esac';
const PROBE_MS = 10000;
const refused = (code, words, copyKind) => Object.assign(new Error(`the context sync over rsync did not run: ${words} (${code})`), { code, ...(copyKind ? { copyKind } : {}) });
const stillHere = (away) => { if (away()) throw Object.assign(new Error('the storage of the group folder here is not connected'), { code: 'ctx_sync_storage_away' }); };
// an unread probe says its cause by a CLOSED word, never ssh's own message (it can hold an address)
const causeOf = (e, words = '') => { const t = `${(e && e.message) || ''} ${(e && e.code) || ''} ${words}`; return (e && e.killed) || /timed? ?out|ETIMEDOUT/i.test(t) ? 'timed out' : /refused|ECONNREFUSED/i.test(t) ? 'refused' : /denied|Host key verification failed|publickey/i.test(t) ? 'denied' : /No route to host|could not resolve|unreachable|Name or service not known|EHOSTUNREACH|ENETUNREACH/i.test(t) ? 'unreachable' : 'other'; };
// THE ONE rsync START of this file (主开发 r14613, round 365's must): the hub's own --help (once a hub life) and the two transfers —
// one site, on the ssh road's env and its bound (the start census row and the kb name both uses)
const rsyncRun = (hosts, args) => new Promise((resolve) => {
  const { execFile } = require('child_process');
  execFile('rsync', args, { env: hosts.sshEnv(), timeout: 60000 }, (err, so, se) => resolve({ err, so: String(so || ''), se: String(se || '') }));
});
let localSecluded = null;   // the hub's own rsync, asked once a hub life (a read answer is kept; an unread one asked again)
const localSpeaks = (hosts) => localSecluded || (localSecluded = rsyncRun(hosts, ['--help']).then((r) => {
  const text = r.so + r.se, read = !!text.trim() && !(r.err && (r.err.code === 'ENOENT' || r.err.killed));
  if (!read) localSecluded = null;
  return { read, speaks: SECLUDED_WORDS.test(text), cause: r.err && r.err.killed ? 'timed out' : 'other' };
}));
const farSecluded = new Map();   // machine id → 'secluded' | 'plain' | 'none' — a READ answer, kept until that machine's rsync run fails
async function rsyncRoadOf(hosts, host) {
  let far = farSecluded.get(host.id);
  if (!far) {
    let out = '', cause = 'other';
    try { out = String(await hosts._ssh(host, RC.remoteCommand(FAR_RSYNC_PROBE), { timeoutMs: PROBE_MS })); } catch (e) { out = ''; cause = causeOf(e); }
    const m = /VS-RSYNC-(SECLUDED|PLAIN|NONE)/.exec(out);
    if (!m) throw refused('ctx_sync_probe_unread', `that machine's rsync could not be asked what it speaks (${cause})`, cause);
    far = m[1].toLowerCase(); farSecluded.set(host.id, far);
  }
  if (far !== 'secluded') return 'plain';   // the hub's own rsync is asked only where the far one speaks it
  const local = await localSpeaks(hosts);
  if (!local.read) throw refused('ctx_sync_probe_unread', `this hub's rsync could not be asked what it speaks (${local.cause})`, local.cause);
  return local.speaks ? 'secluded' : 'plain';
}

/** Legacy ssh fallback: the bidirectional rsync pair this feature shipped
 *  with (2.45.0). Used ONLY when the device link is down on an ssh host —
 *  dial has no second channel, local needs none. */
async function syncGroupCtxOverRsync({ hosts, host, group, remoteDir, away = () => false, kept = null }) {
  const road = await rsyncRoadOf(hosts, host), dir = String(remoteDir);
  if (road === 'secluded' ? PATTERN_CHARS.test(dir) : !SAFE_PATH.test(dir)) throw refused('ctx_sync_path_refused', road === 'secluded' ? "the folder holds a character that machine's rsync reads as a pattern" : "the folder holds a character that machine's login shell would read, and its rsync cannot keep the path from it");
  // a failure's words never hold a folder: each by its role (the journal prints none of them: the ids, the code and the kind)
  const noPath = (t) => String(t || '').split(dir).join('<the group folder on that machine>').split(group.contextDir).join('<the group folder here>');
  try { await hosts._ssh(host, RC.remoteCommand(`${RC.decodeArg('d', 1)}; mkdir -p -- "$d"`, [remoteDir])); }
  catch (err) { throw refused('ctx_sync_mkdir_failed', `the folder could not be made on that machine (${kindOf(err)})`, kindOf(err)); }   // r14620: a code word of its own and the closed cause word — never ssh's text (its command line holds the address and the encoded folder)
  const e = hosts.sshCmd(host);
  const local = group.contextDir.replace(/\/+$/, '') + '/';
  const remote = `${hosts.dest(host)}:${remoteDir}/`;
  const opts = ['-az', ...(road === 'secluded' ? ['-s'] : []), '--update', '--exclude', '.vibespace', '--exclude', KB.PATTERN, '--timeout', '25', '-e', e];
  const rsync = async (code, args) => {
    stillHere(away);
    const r = await rsyncRun(hosts, args);
    if (!r.err) return;
    farSecluded.delete(host.id); if (road === 'secluded') localSecluded = null;   // r14613 (1): the kept answer dropped — the next sync asks again
    // its error stream (its folders by role), or with none its exit status — never the command line (it holds the folder)
    const ended = r.err.code != null ? r.err.code : (r.err.signal || '?'), kind = kindOf({ killed: r.err.killed }, r.se);   // its own message is the command line: never read
    throw Object.assign(new Error((noPath(r.se).trim() || `rsync ended with exit status ${ended}`).slice(0, 200)), { code, copyKind: kind === 'other' ? `rsync exit ${ended}` : kind });
  };
  stillHere(away); const at = nowS(), folder = group.contextDir.replace(/\/+$/, ''), step = await forget(host.id, folder, remoteDir);
  await rsync('ctx_sync_push_failed', [...opts, local, remote]); // push newer local files
  await rsync('ctx_sync_pull_failed', [...opts, remote, local]); // pull newer remote artifacts back
  step.since = at; if (at - step.out > 600 && !away()) await keepStep(step, host.id, folder, remoteDir);   // both ended clean: the two were the same then (written once in ten minutes, for a machine that has this road alone)
  // nothing is left by name on this road. Of the versions beside a file that the row names (`kept`) it hands back those that are gone, no more: a copy to another machine may have kept one meanwhile
  let gone = []; for (const n of kept || []) { if (away()) break; await fsp.lstat(path.join(folder, n)).catch((x) => { if (isGone(x)) gone.push(n); }); }
  if (away()) gone = [];   // (the storage of the folder went: its bare folder has none of them)
  return { via: 'rsync', left: [], ...(gone.length ? { gone } : {}) };
}

/** The one entry point. Tries the device link first on EVERY transport;
 *  ssh degrades to rsync, dial/others surface the device error. */
async function syncGroupCtx({ hosts, host, group, remoteDir, onSkip, away, names, kept }) {
  try {
    return await syncGroupCtxOverDevice({ hosts, hostId: host.id, group, remoteDir, onSkip, away, names, consent: host.transport !== 'dial' });
  } catch (e) {
    if (host.transport === 'dial') throw e;
    return await syncGroupCtxOverRsync({ hosts, host, group, remoteDir, away, kept });
  }
}

module.exports = { syncGroupCtx, syncGroupCtxOverDevice, syncGroupCtxOverRsync, FILE_CAP, MAX_FILES, LEFT, LINE_FILE_MAX, SAFE_PATH, FAR_RSYNC_PROBE };
