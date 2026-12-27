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
 * Sync semantics (identical on every transport):
 *  - inventory probe = one dm.runCmd (portable: GNU-else-BSD stat,
 *    sha256sum-else-shasum) listing mtime+sha per remote file;
 *  - push where local differs and remote isn't strictly newer;
 *  - pull where remote differs and is strictly newer (traversal-guarded —
 *    the rel path is remote-supplied);
 *  - equal sha ⇒ skip both directions (fsWrite can't preserve mtimes, so
 *    content equality is what makes echo ping-pong impossible).
 */
const fsp = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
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
  if (/No space left on device|quota exceeded/i.test(t)) return DISK_FULL;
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
 * @param {function} [o.onSkip]  (rel, why:'size'|'count', size) — REQUIRED honesty channel
 * @param {number} [o.connectMs]
 * @param {function} [o.away]    () → true while the storage of the group's folder HERE is not connected, or nobody may ask it (主开发 r18456): it can go while the machine is being reached, and its bare folder is neither read for
 *                               the one it stands for nor filled with what that machine has
 * @param {boolean} [o.consent]  the machine's Hub automation list is not asked: a machine reached by SSH, whose shared folders are kept in step whatever
 *                               the list says (decided, row B-0577; the dialog where the list is picked says so)
 */
async function syncGroupCtxOverDevice({ hosts, hostId, group, remoteDir, onSkip = () => { }, connectMs = 15000, consent = false, away = () => false }) {
  const local = group.contextDir.replace(/\/+$/, '');
  const blockedMp = DOOR.blocked(local);   // B-afc4: a context folder on a storage that is not answering — never walked
  if (blockedMp) throw DOOR.refusal(blockedMp);
  // a link that did not answer has a code of its own; a refusal by name keeps its own (the caller reads it)
  const offline = (e) => { const kind = kindOf(e); return Object.assign(new Error('device offline'), { code: 'device_offline', ...(kind === 'other' ? {} : { copyKind: kind }) }); };
  let dm; try { dm = await hosts.deviceBounded(hostId, connectMs); } catch (e) { throw e && e.code ? e : offline(e); }
  if (!dm) throw offline(null);
  const BY = 'system:ctx-sync', LET = consent ? { consent: true } : {}; // lane device-act-audit: the Task Group context folder's two-way sync
  const inv = await dm.runCmd('sh', ['-c',
    // 主开发 r6759 (the stat forms): each form asked ON ITS OWN and only digits taken (0 when neither gives them, as before) — on GNU `-f`
    // is the FILE SYSTEM's form: a `-c` that failed put its text in the time's column
    `vsmt(){ vs_v=$(stat -c %Y -- "$1" 2>/dev/null); case $vs_v in ""|*[!0-9]*) vs_v=$(stat -f %m -- "$1" 2>/dev/null) ;; esac; case $vs_v in ""|*[!0-9]*) vs_v=0 ;; esac; printf '%s' "$vs_v"; }; ` +
    `mkdir -p ${shq(remoteDir)}; cd ${shq(remoteDir)} && find . -type f ! -path './.vibespace/*' 2>/dev/null | while IFS= read -r f; do ` +
    `printf '%s\\t%s\\t%s\\n' "$(vsmt "$f")" ` +
    `"$( (sha256sum "$f" 2>/dev/null || shasum -a 256 "$f" 2>/dev/null) | cut -d' ' -f1)" "$f"; done`], { timeoutMs: 25000, by: BY, ...LET });
  const remote = new Map(); // rel → {mt, sha}
  for (const line of String(inv?.stdout || '').split('\n')) {
    const parts = line.split('\t');
    if (parts.length < 3) continue;
    const rel = parts.slice(2).join('\t').replace(/^\.\//, '');
    if (rel) remote.set(rel, { mt: parseInt(parts[0]) || 0, sha: parts[1] || '' });
  }
  // lane hub-fuse-sync-guard: the LOCAL half is async fs — the context folder is often on a storage mount (a 60 s timer
  // and every member prompt run this): a slow mount holds this sync's own await (one per host:group, server.js's
  // in-flight guard), never the main loop
  const localFiles = [];
  let overCount = false;
  const walk = async (dir, rel) => {
    let ents = []; try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name === '.vibespace') continue;
      const p = path.join(dir, e.name), r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) await walk(p, r);
      else if (e.isFile()) {
        if (localFiles.length >= MAX_FILES) { if (!overCount) { overCount = true; onSkip(r, 'count', 0); } continue; }
        try {
          const st = await fsp.stat(p);
          if (st.size > FILE_CAP) { onSkip(r, 'size', st.size); continue; }
          localFiles.push({ p, r, mt: Math.floor(st.mtimeMs / 1000), size: st.size });
        } catch { }
      }
    }
  };
  stillHere(away); await walk(local, ''); stillHere(away);   // (a list that was read while it went, or before it came, lacks files that are there)
  const shaOf = async (p) => { try { return crypto.createHash('sha256').update(await fsp.readFile(p)).digest('hex'); } catch { return null; } };
  const mkdirs = new Set();
  const localByRel = new Map(localFiles.map((f) => [f.r, f]));
  let pushed = 0, pulled = 0, failed = null;
  // a file that did not get through: the pass goes on with the others, and its end hands on how many and the first one's cause; a file gone meanwhile is none
  const lost = (code, e) => { if (/\bENOENT\b/.test(`${(e && e.code) || ''} ${(e && e.message) || ''}`)) return; failed = failed || { files: 0, code, copyKind: kindOf(e) }; failed.files++; };
  for (const f of localFiles) {
    const rm = remote.get(f.r);
    f.sha = await shaOf(f.p);
    if (!f.sha) continue;
    if (rm && rm.sha === f.sha) continue;      // identical — nothing to move either way
    if (rm && rm.mt > f.mt + 1) continue;      // remote strictly newer — the pull pass owns it
    const dir = path.posix.dirname(`${remoteDir}/${f.r}`);
    if (dir !== remoteDir && !mkdirs.has(dir)) { try { await dm.fsMkdir(dir, { by: BY, ...LET }); } catch { } mkdirs.add(dir); }
    try {
      const buf = await fsp.readFile(f.p);
      if (buf.length > LINE_FILE_MAX && typeof dm.fsWriteStream === 'function') {
        let streamed = false;
        try { await dm.fsWriteStream(`${remoteDir}/${f.r}`, { source: require('stream').Readable.from([buf]), size: buf.length, overwrite: true, by: BY, ...LET }); streamed = true; }
        catch (e) { if (!e || e.code !== 'host_needs_daemon') throw e; }   // no stream on that agent: the one line below; any other refusal skips it, as before
        if (streamed) { pushed++; continue; }
      }
      await dm.fsWrite(`${remoteDir}/${f.r}`, buf, { by: BY, ...LET }); pushed++;
    } catch (e) { lost('ctx_sync_push_failed', e); }
  }
  for (const [rel, rm] of remote) {
    const lf = localByRel.get(rel);
    if (lf && lf.sha && lf.sha === rm.sha) continue;
    if (lf && lf.mt >= rm.mt - 1) continue;    // local same-age-or-newer — push pass owned it
    const lp = path.resolve(local, rel);
    if (lp !== local && !lp.startsWith(local + path.sep)) continue; // traversal guard on remote-supplied rel
    try {
      const r = await dm.fsReadRange(`${remoteDir}/${rel}`, 0, FILE_CAP + 1);
      if (!r?.data) continue;
      if (r.data.length > FILE_CAP) { onSkip(rel, 'size', r.data.length); continue; }
      // r7308 (the short-read law, lane card-door-in-chat): only a WHOLE read is written here — a short count (the file's size as the
      // device stated it at the read) is «not read», and an older agent's padded bytes stand only when the file did not shrink under the
      // read (r7522: the ONE rule, src/read-stood-whole.js — a file that only grew lands); else nothing is written (the next pass reads it again)
      if (typeof r.size === 'number' && r.data.length !== Math.min(r.size, FILE_CAP + 1)) continue;
      if (!r.counted) { let s2 = null; try { s2 = (await dm.fsStat(`${remoteDir}/${rel}`)).stat; } catch { s2 = null; } if (!require('./read-stood-whole.js').stoodWhole({ size: r.size }, s2, r.data.length)) continue; }   // r7522 (1): the ONE rule
      if (away()) break;
      await fsp.mkdir(path.dirname(lp), { recursive: true });
      await fsp.writeFile(lp, r.data);
      pulled++;
    } catch (e) { lost('ctx_sync_pull_failed', e); }
  }
  return { pushed, pulled, via: 'device', ...(failed ? { failed } : {}) };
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
async function syncGroupCtxOverRsync({ hosts, host, group, remoteDir, away = () => false }) {
  const road = await rsyncRoadOf(hosts, host), dir = String(remoteDir);
  if (road === 'secluded' ? PATTERN_CHARS.test(dir) : !SAFE_PATH.test(dir)) throw refused('ctx_sync_path_refused', road === 'secluded' ? "the folder holds a character that machine's rsync reads as a pattern" : "the folder holds a character that machine's login shell would read, and its rsync cannot keep the path from it");
  // a failure's words never hold a folder: each by its role (the journal prints none of them: the ids, the code and the kind)
  const noPath = (t) => String(t || '').split(dir).join('<the group folder on that machine>').split(group.contextDir).join('<the group folder here>');
  try { await hosts._ssh(host, RC.remoteCommand(`${RC.decodeArg('d', 1)}; mkdir -p -- "$d"`, [remoteDir])); }
  catch (err) { throw refused('ctx_sync_mkdir_failed', `the folder could not be made on that machine (${kindOf(err)})`, kindOf(err)); }   // r14620: a code word of its own and the closed cause word — never ssh's text (its command line holds the address and the encoded folder)
  const e = hosts.sshCmd(host);
  const local = group.contextDir.replace(/\/+$/, '') + '/';
  const remote = `${hosts.dest(host)}:${remoteDir}/`;
  const opts = ['-az', ...(road === 'secluded' ? ['-s'] : []), '--update', '--exclude', '.vibespace', '--timeout', '25', '-e', e];
  const rsync = async (code, args) => {
    stillHere(away);
    const r = await rsyncRun(hosts, args);
    if (!r.err) return;
    farSecluded.delete(host.id); if (road === 'secluded') localSecluded = null;   // r14613 (1): the kept answer dropped — the next sync asks again
    // its error stream (its folders by role), or with none its exit status — never the command line (it holds the folder)
    const ended = r.err.code != null ? r.err.code : (r.err.signal || '?'), kind = kindOf({ killed: r.err.killed }, r.se);   // its own message is the command line: never read
    throw Object.assign(new Error((noPath(r.se).trim() || `rsync ended with exit status ${ended}`).slice(0, 200)), { code, copyKind: kind === 'other' ? `rsync exit ${ended}` : kind });
  };
  await rsync('ctx_sync_push_failed', [...opts, local, remote]); // push newer local files
  await rsync('ctx_sync_pull_failed', [...opts, remote, local]); // pull newer remote artifacts back
  return { via: 'rsync' };
}

/** The one entry point. Tries the device link first on EVERY transport;
 *  ssh degrades to rsync, dial/others surface the device error. */
async function syncGroupCtx({ hosts, host, group, remoteDir, onSkip, away }) {
  try {
    return await syncGroupCtxOverDevice({ hosts, hostId: host.id, group, remoteDir, onSkip, away, consent: host.transport !== 'dial' });
  } catch (e) {
    if (host.transport === 'dial') throw e;
    return await syncGroupCtxOverRsync({ hosts, host, group, remoteDir, away });
  }
}

module.exports = { syncGroupCtx, syncGroupCtxOverDevice, syncGroupCtxOverRsync, FILE_CAP, MAX_FILES, LINE_FILE_MAX, SAFE_PATH, FAR_RSYNC_PROBE };
