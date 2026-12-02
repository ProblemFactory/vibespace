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

/**
 * @param {object} o
 * @param {object} o.hosts       HostManager (deviceBounded resolves any machine)
 * @param {string} o.hostId      machine id (falsy would be local = no-op by design; callers gate)
 * @param {object} o.group       Task Group ({id, contextDir})
 * @param {string} o.remoteDir   <remoteHome>/.vibespace/ctx/<groupId>
 * @param {function} [o.onSkip]  (rel, why:'size'|'count', size) — REQUIRED honesty channel
 * @param {number} [o.connectMs]
 */
async function syncGroupCtxOverDevice({ hosts, hostId, group, remoteDir, onSkip = () => { }, connectMs = 15000 }) {
  const local = group.contextDir.replace(/\/+$/, '');
  const blockedMp = DOOR.blocked(local);   // B-afc4: a context folder on a storage that is not answering — never walked
  if (blockedMp) throw DOOR.refusal(blockedMp);
  const dm = await hosts.deviceBounded(hostId, connectMs);
  if (!dm) throw new Error('device offline');
  const BY = 'system:ctx-sync'; // lane device-act-audit: the Task Group context folder's two-way sync
  const inv = await dm.runCmd('sh', ['-c',
    // 主开发 r6759 (the stat forms): each form asked ON ITS OWN and only digits taken (0 when neither gives them, as before) — on GNU `-f`
    // is the FILE SYSTEM's form: a `-c` that failed put its text in the time's column
    `vsmt(){ vs_v=$(stat -c %Y -- "$1" 2>/dev/null); case $vs_v in ""|*[!0-9]*) vs_v=$(stat -f %m -- "$1" 2>/dev/null) ;; esac; case $vs_v in ""|*[!0-9]*) vs_v=0 ;; esac; printf '%s' "$vs_v"; }; ` +
    `mkdir -p ${shq(remoteDir)}; cd ${shq(remoteDir)} && find . -type f ! -path './.vibespace/*' 2>/dev/null | while IFS= read -r f; do ` +
    `printf '%s\\t%s\\t%s\\n' "$(vsmt "$f")" ` +
    `"$( (sha256sum "$f" 2>/dev/null || shasum -a 256 "$f" 2>/dev/null) | cut -d' ' -f1)" "$f"; done`], { timeoutMs: 25000, by: BY });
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
  await walk(local, '');
  const shaOf = async (p) => { try { return crypto.createHash('sha256').update(await fsp.readFile(p)).digest('hex'); } catch { return null; } };
  const mkdirs = new Set();
  const localByRel = new Map(localFiles.map((f) => [f.r, f]));
  let pushed = 0, pulled = 0;
  for (const f of localFiles) {
    const rm = remote.get(f.r);
    f.sha = await shaOf(f.p);
    if (!f.sha) continue;
    if (rm && rm.sha === f.sha) continue;      // identical — nothing to move either way
    if (rm && rm.mt > f.mt + 1) continue;      // remote strictly newer — the pull pass owns it
    const dir = path.posix.dirname(`${remoteDir}/${f.r}`);
    if (dir !== remoteDir && !mkdirs.has(dir)) { try { await dm.fsMkdir(dir, { by: BY }); } catch { } mkdirs.add(dir); }
    try {
      const buf = await fsp.readFile(f.p);
      if (buf.length > LINE_FILE_MAX && typeof dm.fsWriteStream === 'function') {
        let streamed = false;
        try { await dm.fsWriteStream(`${remoteDir}/${f.r}`, { source: require('stream').Readable.from([buf]), size: buf.length, overwrite: true, by: BY }); streamed = true; }
        catch (e) { if (!e || e.code !== 'host_needs_daemon') throw e; }   // no stream on that agent: the one line below; any other refusal skips it, as before
        if (streamed) { pushed++; continue; }
      }
      await dm.fsWrite(`${remoteDir}/${f.r}`, buf, { by: BY }); pushed++;
    } catch { }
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
      await fsp.mkdir(path.dirname(lp), { recursive: true });
      await fsp.writeFile(lp, r.data);
      pulled++;
    } catch { }
  }
  return { pushed, pulled, via: 'device' };
}

/** Legacy ssh fallback: the bidirectional rsync pair this feature shipped
 *  with (2.45.0). Used ONLY when the device link is down on an ssh host —
 *  dial has no second channel, local needs none. */
async function syncGroupCtxOverRsync({ hosts, host, group, remoteDir }) {
  await hosts._ssh(host, `mkdir -p "${remoteDir}"`);
  const e = hosts.sshCmd(host);
  const local = group.contextDir.replace(/\/+$/, '') + '/';
  const remote = `${hosts.dest(host)}:${remoteDir}/`;
  const opts = ['-az', '--update', '--exclude', '.vibespace', '--timeout', '25', '-e', e];
  const rsync = (args) => new Promise((resolve, reject) => {
    const { execFile } = require('child_process');
    execFile('rsync', args, { env: hosts.sshEnv(), timeout: 60000 }, (err, so, se) => err ? reject(new Error(String(se || err.message).slice(0, 200))) : resolve());
  });
  await rsync([...opts, local, remote]); // push newer local files
  await rsync([...opts, remote, local]); // pull newer remote artifacts back
  return { via: 'rsync' };
}

/** The one entry point. Tries the device link first on EVERY transport;
 *  ssh degrades to rsync, dial/others surface the device error. */
async function syncGroupCtx({ hosts, host, group, remoteDir, onSkip }) {
  try {
    return await syncGroupCtxOverDevice({ hosts, hostId: host.id, group, remoteDir, onSkip });
  } catch (e) {
    if (host.transport === 'dial') throw e;
    return await syncGroupCtxOverRsync({ hosts, host, group, remoteDir });
  }
}

module.exports = { syncGroupCtx, syncGroupCtxOverDevice, syncGroupCtxOverRsync, FILE_CAP, MAX_FILES, LINE_FILE_MAX };
