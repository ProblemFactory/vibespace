// vibespace-agentd — the per-device machine agent (CS refactor M0 skeleton,
// docs/design-remote-cs.md). M0 scope: lifecycle only — flock singleton,
// setsid detach, 0700 unix socket, multi-connection accept, hello/auth
// (vsht_ token, sha-compared against the state file), heartbeat, and
// server-initiated SELF-UPGRADE (bundle streamed on chan 1 → versioned dir →
// atomic `current` repoint → re-exec). NO session/fs/discovery code lives
// here yet (invariant #2: the daemon ships bytes and runs mechanical
// primitives; #1/#7: nothing this process does may ever kill a session).
// Built as a ZERO-DEPENDENCY single-file bundle (npm run build:agentd).
'use strict';
// ── R2 worker tier (docs/design-three-tier.md): heavy fs work runs in
// worker_threads INSIDE this same single-file bundle — `new Worker(__filename,
// {workerData:{role:'agentd-worker'}})`. A second shipped artifact through the
// installer/versioned-dir/re-exec chain is a fleet-brick vector (the 2.185.2
// class), so the worker entry is EMBEDDED and branches FIRST, before any
// daemon side effect (singleton lock, socket bind). A hung FUSE path can now
// starve only a worker — which the pool terminates and respawns — never the
// loop holding every session pipe (invariant #1). FS_ACTIONS below is the ONE
// implementation: the worker servant runs it, and the daemon's inline
// fallback (worker_threads unavailable / pool dead) runs the SAME object —
// no twin to drift.
// verify-r2: an errno in words (a move across drives says what stopped it)
const FS_WHY = { EACCES: 'permission denied', EPERM: 'permission denied', EBUSY: 'a file is in use by another program', ENOSPC: 'the drive is full', EDQUOT: 'the drive is full', EROFS: 'the drive is read-only', ENOENT: 'a file vanished meanwhile', ENAMETOOLONG: 'a path is too long', EEXIST: 'something already exists there', ERR_FS_CP_EEXIST: 'something already exists there', EIO: 'the drive failed to read or write' };
// r7700 (主开发, lane card-door-in-chat — THE SHORT-READ LAW's form): THE AGENT's ONE COUNTED READER, attach-roads.js readAt(fs, fd,
// pos, want) → the bytes READ (exactly their count) or null — required HERE, before the worker branches, so the worker and the
// daemon read through the same one; scripts/test-positional-read-census.mjs holds every read of the agent to it
const readCounted = require('./attach-roads.js').readAt;
const FS_ACTIONS = {
  'read-range': (m) => {
    const f = require('fs');
    const fd = f.openSync(m.path, 'r');
    try {
      const size = f.fstatSync(fd).size;
      const start = Math.max(0, Number(m.start) || 0);
      const len = Math.max(0, Math.min(Number(m.len) || 0, size - start));
      // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): read to the length asked at its start; a
      // short count is sent SHORT (the bytes read, never zeros counted and hashed as the file's), and the hub's count meets it. The
      // hello says so (`read-range-counted`): an older agent pads, and the hub re-stats what such an agent hands it
      const got = readCounted(f, fd, start, len);   // r7700: the agent's one counted reader
      return { size, data: got || Buffer.alloc(0) };
    } finally { f.closeSync(fd); }
  },
  // B-bcb8's save unit (主开发 r5816 / r5824 / r5900): A PERSON's SAVE (`save`, asked by the hub's RemoteFs.write only — ctx-sync, harvest
  // and a cursor keep the release's write). Its bytes are WHOLE in this request (no link can cut them). THE SAFE ROAD only for a NEW file
  // or a PLAIN one (regular, this user's, writable by it, one link, no access-control or label mark — `ls -lnd`'s mode just 10
  // characters, and its FOLDER's too (a default ACL would reach the temp), no xattr where getfattr is there, never a BusyBox ls, which
  // shows no ACL; never on Windows, whose rename takes the folder's ACL): THE device's one door, durable-file.js writeDurable — a closed
  // temp (0600; its name the daemon's, `m.tmpName`, so a worker the pool ends is cleaned after), synced (`strict`: a sync that FAILS
  // never renames — written in place below, as the release wrote), the mode put back (set-uid / set-gid never re-armed), the group
  // kept, the file checked unchanged (its inode; a new one still absent — else refused, «save again»), renamed. EVERY OTHER CASE — and
  // a temp, group or rename the door is refused — is written IN PLACE from the whole bytes: the inode, links, label and owner stand;
  // nothing to say (the bytes cannot be cut). A read-only file is the release's EACCES. A link is saved on its target where one stands.
  write: (m) => {
    const f = require('fs'), pt = require('path');
    const data = Buffer.from(String(m.data64 || ''), 'base64');
    f.mkdirSync(pt.dirname(m.path), { recursive: true });
    if (m.save !== true) { f.writeFileSync(m.path, data); return { ok: true }; }
    let file = m.path, st = null, plain = false;
    try { if (f.lstatSync(file).isSymbolicLink()) file = f.realpathSync(file); } catch { /* absent, or a link no target stands for: in place */ }
    try { st = f.lstatSync(file); } catch { st = null; }
    const dir = pt.dirname(file);
    let canDir = true; try { f.accessSync(dir, f.constants.W_OK); } catch { canDir = false; }
    if (process.platform !== 'win32' && canDir && !(st && st.isSymbolicLink())) {
      if (!st) plain = true;
      else if (st.isFile() && st.nlink === 1 && typeof process.getuid === 'function' && st.uid === process.getuid()) {
        let canFile = true; try { f.accessSync(file, f.constants.W_OK); } catch { canFile = false; }   // a read-only file of ours: the release's EACCES, never a rename over it
        const cpx = require('child_process'), run = (cmd, args) => { try { return cpx.spawnSync(cmd, args, { encoding: 'utf8', timeout: 1500, windowsHide: true }); } catch { return null; } };
        const word = (p) => { const r = run('ls', ['-lnd', '--', p]); return r && r.status === 0 ? (String(r.stdout || '').split(/\s+/)[0] || '') : ''; };
        plain = canFile && word(file).length === 10 && word(dir).length === 10;
        if (plain) { const h = run('ls', ['--help']); if (!h || /BusyBox/.test(String(h.stdout || '') + String(h.stderr || ''))) plain = false; }
        if (plain) { const x = run('getfattr', ['-m', '-', '--', file]), seen = !!x && !x.error && (x.status === 0 || !!String(x.stdout || '').trim()); if (seen ? !!String(x.stdout || '').trim() : process.platform === 'linux') plain = false; }   // r6035 M1: on Linux a mark reader that cannot run, or that fails saying nothing, means NOT plain (GNU ls shows no user xattr) — the ssh road judges the same (its getfattr's exit read on Linux, the cure's fresh read M-6)
      }
    }
    if (plain) {
      const tmp = pt.join(dir, /^\.vs-save-[0-9a-f]{12}$/.test(String(m.tmpName || '')) ? m.tmpName : `.vs-save-${require('crypto').randomBytes(6).toString('hex')}`);
      const ino0 = st ? st.ino : null, unchanged = () => { let now = null; try { now = f.lstatSync(file); } catch { return ino0 == null; } return ino0 != null && now.ino === ino0; };   // a new file: still absent; a standing one: its own inode
      try { require('./durable-file.js').writeDurable({ fs: f, file, tmp, data, mode: st ? 0o600 : null, chmod: st ? (st.mode & 0o777) : null, gid: st ? st.gid : null, strict: true, unchanged, what: pt.basename(file) }); return { ok: true, road: 'safe' }; }
      catch (e) { if (e && e.changed) throw Object.assign(new Error(`${pt.basename(file)}: the file changed on that machine while this save was on its way — not saved, save again`), { code: 'changed' }); /* a failed sync never renames; a temp, group or rename refused: written in place below, as the release wrote */ }
    }
    // NO ROOM in place (B-bcb8's save unit: a write in place truncates first): the bytes against the folder's room (root: its reserve)
    // plus the file's own blocks — never a write that would cut the file short; a file system statfs cannot read: as the release wrote
    try { const sf = f.statfsSync(dir), free = (typeof process.getuid === 'function' && process.getuid() === 0 ? sf.bfree : sf.bavail) * sf.bsize, have = st ? (st.blocks || 0) * 512 : 0, measured = sf.blocks > 0 && !(st && st.size > 0 && !st.blocks); if (measured && data.length > free + have) throw Object.assign(new Error(`${pt.basename(file)}: that machine has no room for the new bytes — the file is as it was`), { code: 'ENOSPC', noRoom: true }); } catch (e) { if (e && e.noRoom) throw e; }
    f.writeFileSync(m.path, data);
    return { ok: true, road: 'in-place' };
  },
  stat: (m) => {
    const f = require('fs'), st = f.statSync(m.path);
    let link = null; try { link = f.lstatSync(m.path).isSymbolicLink(); } catch { }   // B-437e: whether the path IS a link (the kept copy never keeps one)
    // r10899 THE FILE's IDENTITY, only GAINED (an older hub reads none of it): read AFTER the size and time, so a file replaced between
    // the two reads is told as another file, never as the old one grown. `ino` its number whole (a decimal string: a Windows file id
    // passes 2^53), where the system gives one; `born` its birth in milliseconds only where it IS one — before its last change (a birth
    // the change time stands in for, as where the kernel has no birth call, or none at all, is not told)
    let ino = null, born = null;
    try { const b = f.statSync(m.path, { bigint: true }); if (b.ino > 0n) ino = String(b.ino); if (b.birthtimeNs > 0n && b.birthtimeNs < b.ctimeNs) born = Number(b.birthtimeNs / 1000000n); } catch { }
    return { ok: true, stat: { size: st.size, mtimeMs: st.mtimeMs, isDir: st.isDirectory(), mode: st.mode, link, ...(ino ? { ino } : {}), ...(born ? { born } : {}) } };
  },
  list: (m) => {
    const f = require('fs'), pt = require('path');
    const entries = f.readdirSync(m.path, { withFileTypes: true }).slice(0, 5000).map((e) => {
      let st = null; try { st = f.statSync(pt.join(m.path, e.name)); } catch { }
      return { name: e.name, isDir: e.isDirectory(), size: st?.size ?? 0, mtimeMs: st?.mtimeMs ?? 0 };
    });
    return { entries, path: m.path }; // lane windows-device-fs: the folder as the DEVICE resolved it (`~` ⇒ its home)
  },
  mkdir: (m) => { require('fs').mkdirSync(m.path, { recursive: true }); return { ok: true }; },
  rename: (m) => { require('fs').renameSync(m.path, String(m.to)); return { ok: true }; },
  rm: (m) => { require('fs').rmSync(m.path, { recursive: !!m.recursive, force: true }); return { ok: true }; },
  // lane windows-device-fs (`fs-portable`): the Files view's ops the hub used to run as `sh` lines (`echo "$HOME"`,
  // `cp -rn`, `mv -n`, `du -sk`) — a Windows machine has no `sh`, so every one answered "command failed (127)". The
  // DEVICE does them with its own fs, on its own paths (C:\Users\…); `~` is expanded by the fs-op handler below.
  home: () => ({ home: require('os').homedir() }),
  // 主开发 r12904 / r12905: the copy acts walk with src/tree-copy.js (bundled) — never Node's SYNCHRONOUS RECURSIVE copy, which on Node 24
  // ENDS THIS AGENT on a link whose target it cannot read; a pipe, a socket or a device left out is SAID (leftOut in the answer; its one
  // journal line is written on the main thread by the fs-op handler, from that count: 主开发 r13014 A2);
  // r12900: a link copied AS WRITTEN, as the paired machine's own copy writes it (one result whatever the machine)
  copy: (m) => { const r = require('../tree-copy.js').copyTree(m.path, String(m.to), { exist: 'keep', links: 'written' }); return { ok: true, ...(r.leftOut ? { leftOut: r.leftOut } : {}) }; }, // = cp -rn: an existing name is kept
  move: (m) => {
    const f = require('fs'), to = String(m.to); let leftOut = 0, leftAt = null;
    if (f.existsSync(to)) { const e = new Error('already exists: ' + to); e.code = 'EEXIST'; throw e; } // = mv -n, said
    try { f.renameSync(m.path, to); } catch (e) {
      if (e.code !== 'EXDEV') throw e; // another volume (C: → D:): copy, then remove the source
      // verify-r2: a failure on the way SAYS what is left where — never a raw errno (the destination did not exist a moment ago)
      const why = (x) => FS_WHY[x && x.code] || 'the device refused it';
      // 主开发 r13909 (1), round 310: NOTHING A REFUSED MOVE MADE STAYS — the walk makes the target's missing parent folders (r13014 B2);
      // the topmost of them is read BEFORE it, and a move that does not land takes back its copy, then those folders, deepest first, each
      // only while it is EMPTY (rmdir: never a thing another program put there; the first that does not go ends it)
      const pt = require('path'); let made = null;
      for (let p = pt.dirname(pt.resolve(to)); ; p = pt.dirname(p)) { let stands = true; try { f.lstatSync(p); } catch (le) { stands = !(le && le.code === 'ENOENT'); } if (stands || pt.dirname(p) === p) break; made = p; }
      const takeBack = () => {
        let left = 'nothing was moved'; try { f.rmSync(to, { recursive: true, force: true }); } catch { left = `a partial copy is left at ${to}`; }
        if (made) for (let p = pt.dirname(pt.resolve(to)); ; p = pt.dirname(p)) { try { f.rmdirSync(p); } catch { break; } if (p === made) break; }
        return left;
      };
      try { const r = require('../tree-copy.js').copyTree(m.path, to, { exist: 'refuse', links: 'written' }); leftOut = r.leftOut; leftAt = r.leftAt || null; } catch (ce) {   // r12904: the shared walk, an existing name refused
        const left = takeBack();
        throw Object.assign(new Error(`could not copy to the other drive (${why(ce)}) — ${left}; ${m.path} is unchanged`), { code: 'move_copy_failed' });
      }
      // 主开发 r13111 (C): A MOVE REMOVES FROM ITS SOURCE ONLY WHAT LANDED — a pipe, a socket or a device the walk left out stands only at the
      // source (one may belong to a running program): the move is REFUSED, the copy just made taken back, nothing of the source removed,
      // by the walk's code
      // 主开发 r13909 (1): the refusal NAMES the item it met — the walk's first left out, its path under the source and its kind
      if (leftOut) { const left = takeBack(); throw Object.assign(new Error(`could not move to the other drive: ${m.path} holds ${leftOut} item(s) that cannot be copied (a pipe, a socket or a device)${leftAt ? `, the first ${leftAt.rel} (${leftAt.kind})` : ''} — ${left}; ${m.path} is unchanged`), { code: 'ESPECIAL' }); }
      try { f.rmSync(m.path, { recursive: true, force: true }); } catch (re) {
        throw Object.assign(new Error(`moved a full copy to ${to}, but removing ${m.path} stopped (${why(re)}) — what could not be removed is still at ${m.path}`), { code: 'move_source_kept' });
      }
    }
    return { ok: true, ...(leftOut ? { leftOut } : {}) };
  },
  du: (m) => { // = du: the bytes under a folder, symlinks / junctions NOT followed, bounded by entries (the worker's deadline bounds time)
    const f = require('fs'), pt = require('path');
    let bytes = 0, entries = 0, truncated = false;
    const stack = [m.path];
    while (stack.length) {
      const d = stack.pop();
      let st; try { st = f.lstatSync(d); } catch { continue; }
      bytes += st.size;
      if (++entries >= 1000000) { truncated = true; break; }
      if (st.isDirectory()) { let names = []; try { names = f.readdirSync(d); } catch { } for (const n of names) stack.push(pt.join(d, n)); }
    }
    return { bytes, entries, truncated };
  },
  ping: () => ({ ok: true }),
  // lane exit-transfer (`fs-write-stream`): an agent's PUSH lands in `<path>.vs-part` — made NEW ('wx': a stale part of a
  // dead transfer is removed first, and an exclusive create never follows a link planted at that name) —, is written in
  // place by offset, and becomes `<path>` only after the hub's byte count and sha256 matched (`part-commit`: fsync, the
  // size, then ONE rename). An existing destination is replaced only when the hub says `overwrite`; a folder never.
  'part-open': (m) => {
    const f = require('fs'), pt = require('path');
    let st = null; try { st = f.statSync(m.to); } catch { }
    if (st && st.isDirectory()) throw Object.assign(new Error('is a folder: ' + m.to), { code: 'EISDIR' });
    if (st && !st.isFile()) throw Object.assign(new Error('not a regular file: ' + m.to), { code: 'ENOTFILE' });
    if (st && !m.overwrite) throw Object.assign(new Error('already exists: ' + m.to), { code: 'EEXIST' });
    f.mkdirSync(pt.dirname(m.path), { recursive: true });
    f.rmSync(m.path, { force: true });
    f.closeSync(f.openSync(m.path, 'wx'));
    return { ok: true };
  },
  'part-write': (m) => {
    const f = require('fs');
    const fd = f.openSync(m.path, 'r+');
    try { const b = m.data; let o = 0; while (o < b.length) o += f.writeSync(fd, b, o, b.length - o, Number(m.pos) + o); } finally { f.closeSync(fd); }
    return { ok: true };
  },
  'part-commit': (m) => {
    const f = require('fs');
    const fd = f.openSync(m.path, 'r+');
    let size = 0;
    try { f.fsyncSync(fd); size = f.fstatSync(fd).size; } finally { f.closeSync(fd); }
    if (size !== Number(m.size)) throw Object.assign(new Error(`the part holds ${size} bytes, ${m.size} were sent`), { code: 'ESIZE' });
    if (!m.overwrite && f.existsSync(m.to)) throw Object.assign(new Error('already exists: ' + m.to), { code: 'EEXIST' });
    f.renameSync(m.path, m.to);
    return { ok: true, size };
  },
};
// r1636 (the paired machine's folder listing — the machine collects, the hub shapes): the folder field's three disk ops (src/dir-ops.js —
// the SAME three the hub's SafeFs worker runs), run by this daemon's fs worker for its collector (dirCollectorOf below) in their OWN
// table: a message marked `dirOp` reaches them, nothing else does — never the hub-callable fs-op door (FS_ACTIONS)
const DIR_OPS = require('../dir-ops.js').OPS;
{
  let wt = null; try { wt = require('worker_threads'); } catch { }
  if (wt && !wt.isMainThread && wt.workerData && wt.workerData.role === 'agentd-worker') {
    wt.parentPort.on('message', (m) => {
      try {
        const fn = m.dirOp ? DIR_OPS[m.action] : FS_ACTIONS[m.action];
        if (!fn) throw new Error('unknown worker action ' + m.action);
        const r = fn(m);
        if (r && Buffer.isBuffer(r.data)) {
          const ab = r.data.buffer.slice(r.data.byteOffset, r.data.byteOffset + r.data.length);
          wt.parentPort.postMessage({ id: m.id, ...r, data: ab }, [ab]);
        } else wt.parentPort.postMessage({ id: m.id, ...r });
      } catch (e) { try { wt.parentPort.postMessage({ id: m.id, error: e.message, code: e.code }); } catch { } }
    });
    return; // the worker never falls through to daemon code
  }
  // lane stream-p1b-screen: THE MAPPER of the screen source's HDR road (src/agentd/stream-screen.js) — FP16 frames → NV12
  // through the 64 K table, off the loop that holds the device links; the same bundle, its own branch, never daemon code
  if (wt && !wt.isMainThread && wt.workerData && wt.workerData.role === 'stream-map') { require('./stream-screen.js').mapperServant(wt.parentPort); return; }
}
// row B-6bb9: the one process that reads other processes' environments for this agent's desktop apps (src/mark-carriers.js), ended at its bound
if (process.argv.includes('--mark-carriers-child')) { require('./../mark-carriers.js').childMain(process.argv[process.argv.indexOf('--mark-carriers-child') + 1]); return; }
// ── R4 usage-scan child (docs/design-three-tier.md `usage.scan`): the ledger
// walk runs in a CHILD of the daemon — heavy IO must never ride the loop
// holding session pipes (the R2 rule; a child rather than a worker_thread
// because run-stream's deadline/kill machinery already fits processes).
// Emits NDJSON events then ONE final cursor-manifest line and NEVER persists
// the cursor itself: the server commits it over the device link only after
// the count-gated transfer fully landed (two-phase — closes the loss window
// the shipped script's flush-then-persist model had on relayed paths). ──
// lane ledger-dedup-law F2: `--cursors-stdin` = the HUB keeps this machine's usage cursor and hands it in on stdin (the
// walker's own cursor map, as of the last batch the hub made durable) — the device's cursor file is neither read nor
// written; the manifest says `__cursorsFrom__: 'hub'` so the hub knows its cursor was the one walked from.
if (process.argv.includes('--usage-scan-child')) {
  try {
    const { runUsageWalk } = require('./../usage-walker.js');
    const cfArg = process.argv[process.argv.indexOf('--usage-scan-child') + 1];
    const opts = cfArg && !cfArg.startsWith('-') ? { cursorFile: cfArg } : {};
    let fromHub = false;
    if (process.argv.includes('--cursors-stdin')) {
      const j = JSON.parse(require('fs').readFileSync(0, 'utf-8') || 'null');
      if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('usage-scan: the hub cursor on stdin is not an object');
      opts.cursors = j; fromHub = true;
    }
    // B-5278 (L1): the run's bound — the caller's (the push: its own; the hub's usage-scan: its harvest's), else the shipped
    // scanner's own 32 MiB / 60 s; a walk stopped on it says so (__more__), and its dropped events' count rides the manifest
    const argN = (flag) => { const i = process.argv.indexOf(flag); const n = i > 0 ? Number(process.argv[i + 1]) : NaN; return n > 0 ? n : 0; };
    opts.maxOutBytes = argN('--max-out') || 32 * 1024 * 1024;
    opts.maxMs = argN('--max-ms') || 60 * 1000;
    // (r557 (1)) the push counts its time from its first line read; (r557 (2)) no bound named (an OLDER hub, which keeps no
    // cursor of an event-less walk): the default bound fires only once the walk has handed on an event — an older hub's
    // harvest always gets one it commits, never the same place walked again
    if (process.argv.includes('--clock-read')) opts.clock = 'read';
    if (!argN('--max-out') && !argN('--max-ms')) opts.needEvent = true;
    opts.prune = true;   // B-5278 (L2): the map this walk hands on (the hub's kept cursor, the push cursor) = the files on disk
    const says = process.argv.includes('--says-unread'); if (says) opts.goesOn = true;   // B-41bc unit 3: the hub hears what a walk left unread, so a file whose read is refused costs itself alone (an older hub does not: the walk ends by it, as before)
    if (argN('--line-bound-for-test')) require('./../usage-walker.js')._setWalkLineBoundForTest(argN('--line-bound-for-test'));   // r9291 (5): a suite's small bound (the hub never hands it)
    const r = runUsageWalk(opts);
    process.stdout.on('error', () => process.exit(1));
    const lines = r.events.concat(JSON.stringify({ __cursors__: r.cursors, __cursorFile__: r.cursorFile, __clock__: Date.now(), ...(fromHub ? { __cursorsFrom__: 'hub' } : {}), ...(r.more ? { __more__: true } : {}), ...(r.oversize ? { __oversize__: r.oversize } : {}), ...(r.notRead ? { __notRead__: r.notRead } : {}), ...(says ? { __unread__: require('./answer-caps.js').unreadNorm(r.unread || (r.more ? null : false)) } : {}) }));   // row B-54e3: its records past the line bound
    process.stdout.write(lines.join('\n') + '\n', () => process.exit(0));
  } catch (e) { console.error(e.message); process.exit(1); }
  return;
}
const fs = require('fs');
// os/path BEFORE the --discovery-snapshot-child branch below (2026-09-24):
// they were declared after it, so the child died on the TDZ ("Cannot access
// 'os' before initialization"; the bundle's var form: "reading 'homedir'")
// on EVERY run since 2.288.0 and the daemon silently fell back to the inline
// scan on its own loop — the exact stall the child exists to prevent.
const os = require('os');
const path = require('path');
const { tunnelEnd } = require('./tunnel-end.js');   // 主开发 r15990 A: a tunnel's socket and its channel, one rule at both ends
const DFILE = require('./durable-file.js');   // B-93e7: THE device's one door for its own files — a name only after ONE sync of its temp
const { extractTailIds, pidLooksClaude, interpretDiscoveryLines, synthesizeDiscoveryLines, titleLinesOf, TITLE_HEAD_BYTES, TITLE_TAIL_BYTES, pickLockFiles, DISCOVERY_LOCK_FILE_MAX, DISCOVERY_CODEX_OPEN_MAX, DISCOVERY_CHILD_MAX_BYTES, heldProgramsOf, chatRunsOf, ownAgentOf } = require('./../discovery-facts.js');
const machineProbes = require('./../machine-probes.js');
const PI = require('./../proc-identity.js'); // B-1cc6: a pid is never an identity
const STDIN = require('./stdin-held.js').createStdinHold({ log });   // 主开发 r10041 line 8, r12140: a child's stdin holds its error — a broken pipe the child's exit, any other said once by code and road
const SE = require('./stream-end.js'); // r10878 (2): the hub's end of one run-stream, and the exit a stream says at its close
const { ClaudeCodeAdapter: { parseLimitBanner } } = require('./../adapters/claude-code.js');
const { repointPoolSymlink } = require('./../account-material.js');
const SO = require('./../sealed-orders.js'); // (lane pool-provider-latents, q-055 M1) the order's provider rule — the hub writes it, this reflex obeys it
// R3: the SHARED transcript service, constructed lazily on first use — the
// parse stack (session-store/normalizers/adapters) is heavy and most daemons
// never serve transcript ops until the switchover. No live-session overlay
// here: the daemon serves TRANSCRIPT truth; the server merges its own stdout
// buffer overlay (the 2.74.0 merge) until the session brain moves.
let _transcriptSvc = null;
// B-9a2e: each transcript op's own table of the rows the hub handed — an async scope (node's AsyncLocalStorage), installed once as
// the shared module's getter, so the op's reads find its table and no other op's
let _sentScope = null;
function sentScope() {
  if (!_sentScope) { _sentScope = new (require('async_hooks').AsyncLocalStorage)(); require('./../sent-provenance.js').setScope(() => _sentScope.getStore()); }
  return _sentScope;
}
function getTranscriptService() {
  if (_transcriptSvc) return _transcriptSvc;
  const { createTranscriptService } = require('./../transcript-service.js');
  const { SessionMessages } = require('./../session-store.js');
  const { CodexSessionMessages } = require('./../codex-session-store.js');
  _transcriptSvc = createTranscriptService({
    activeSessions: new Map(),
    createSessionMessages: (sess) => (sess?.backend === 'codex'
      ? new CodexSessionMessages(sess, undefined, {})
      : new SessionMessages(sess, undefined, { everyPlace: !(sess && sess.once) })),   // a record is read once where the hub that asks says so (its own copy of the file is); one from before the rule says nothing, and gets every place, as its copy has
    hosts: null, // the daemon IS the machine — nothing remoter to refresh
  });
  return _transcriptSvc;
}

// ── R5 discovery-snapshot child: the same computation, isolated in a child
// process so a slow home filesystem can never starve the daemon loop. Placed
// AFTER the module requires (extractTailIds/pidLooksClaude are consts — a
// top-of-file branch would hit their TDZ) and before any daemon side effect.
// B-5278 unit 2 (find 1, the coordinator's r442: it leads the unit — a person's newest conversations missing): EVERY
// project folder is listed BEFORE the time sort. The release took the first 500 in readdir order (no order at all), so on
// a machine with more folders the NEWEST conversations could be missing from its list; the ssh twin walks every folder.
// Bounded by construction: past DISCOVERY_FOLDERS_MAX folders the most recently changed ones are read (a folder's own
// time moves when a transcript is made in it) and the number left out is said (`left.folders`, the hub's journal).
const DISCOVERY_FOLDERS_MAX = 5000;
const discoveryKept = { snap: null, at: 0 };   // B-5278 unit 2 (r849): the last snapshot a child answered, and when
// B-5278 unit 2, part 3: a file's text, or null when it holds more than max bytes (it is never read past max + 1)
function readAtMost(p, max, raw = false) {
  const fd = fs.openSync(p, 'r');
  try {
    // r7308: read to the length asked at its start (the file's size, at most max + 1): a zero count before it is «not read» — it
    // throws (its callers count it, never write it), never a shorter file taken as the whole
    const ask = Math.min(fs.fstatSync(fd).size, max + 1), b = readCounted(fs, fd, 0, ask) || Buffer.alloc(0), n = b.length;   // r7700: the agent's one counted reader
    if (n < ask) throw Object.assign(new Error(`${n} of ${ask} bytes read — not read`), { code: 'ESHORTREAD' });
    return n > max ? null : raw ? b : b.toString('utf-8');
  } finally { fs.closeSync(fd); }
}
// …and its first max bytes (an older agent's file past a bound is read to that bound only)
function readHeadOf(p, max, raw = false) {
  const fd = fs.openSync(p, 'r');
  try {
    // r7308: the head read to the length asked at its start (the file's size, at most max); short ⇒ «not read» (it throws)
    const ask = Math.min(fs.fstatSync(fd).size, max), b = readCounted(fs, fd, 0, ask) || Buffer.alloc(0), n = b.length;   // r7700: the agent's one counted reader
    if (n < ask) throw Object.assign(new Error(`${n} of ${ask} bytes read — not read`), { code: 'ESHORTREAD' });
    return raw ? b : b.toString('utf-8');
  } finally { fs.closeSync(fd); }
}
// B-5278 unit 2 (r1135, THE PASSIVE READINGS ARE ONE RULE on both roads — the ssh twin is hosts.js PASSIVE_PEEK_SH, held equal by
// the parity leg): the first PASSIVE_FILES_MAX names by code unit (answer-caps passivePick), each read within PASSIVE_FILE_MAX; a
// file over it, or one that is not a readable file, counted; a reading gone since the listing not counted
function readPassive(cdir) {
  const ACp = require('./answer-caps.js'), passive = {};
  let names = []; try { names = fs.readdirSync(cdir); } catch { return { passive, left: 0 }; }
  const pick = ACp.passivePick(names);
  let left = pick.left;
  for (const f of pick.take) {
    let text = null; try { text = readAtMost(path.join(cdir, f), ACp.PASSIVE_FILE_MAX); } catch (err) { if (!err || err.code !== 'ENOENT') left++; continue; }
    if (text == null) { left++; continue; }
    try { const j = JSON.parse(text); if (j && j.fetchedAt) passive[f.slice(0, -5)] = j; } catch { }
  }
  return { passive, left };
}
function computeDiscoverySnapshot() {
  const home = os.homedir();
  const locks = [];
  let locksLeft = 0;
  try {
    const sdir = path.join(home, '.claude', 'sessions');
    const live = [];
    for (const f of fs.readdirSync(sdir)) {
      if (!f.endsWith('.json')) continue;
      const pid = Number(f.slice(0, -5));
      let alive = false; try { process.kill(pid, 0); alive = true; } catch { }
      if (!alive) continue;
      // PID-reuse guard (discovery-facts, 2.278.0): liveness alone let
      // a recycled pid surface a phantom "running" session — the hole
      // the LOCAL sweep closed years ago and this snapshot never had.
      let claude = false; try { claude = pidLooksClaude(pid); } catch { }
      if (!claude) continue;
      // (r1082) every per-file step fails for THAT file only; an entry that is not a file is no lock
      try { const st = fs.statSync(path.join(sdir, f)); if (st.isFile()) live.push({ name: f, pid, size: st.size, mtimeMs: st.mtimeMs }); } catch { }
    }
    // B-5278 unit 2, part 3: at most DISCOVERY_LOCKS_MAX live locks, none over DISCOVERY_LOCK_FILE_MAX — read within that bound
    const pick = pickLockFiles(live);
    locksLeft = pick.left;
    for (const e of pick.take) {
      // (r1082, THE LAW) ONE LOCK THAT CANNOT BE READ NEVER COSTS ANOTHER LOCK ITS READ: the read and the parse fail for this file
      // only. A lock gone since the pick is a conversation that ended (not counted); one unreadable for another reason is counted.
      let text = null;
      try { text = readAtMost(path.join(sdir, e.name), DISCOVERY_LOCK_FILE_MAX); } catch (err) { if (!err || err.code !== 'ENOENT') locksLeft++; continue; }
      if (text == null) { locksLeft++; continue; }
      try {
        const lock = { pid: e.pid, ...JSON.parse(text) };
        // B-55ac: the start of the process its number names NOW, read here, on the machine that can: the row's where the lock states none
        // (discovery-facts lockStart), and the proof that a lock a dead CLI left names another process (lockOutlived)
        const tok = process.platform !== 'win32' ? PI.startToken(e.pid) : ''; if (tok) lock.startTok = tok;
        locks.push(lock);
      } catch { }
    }
  } catch { }
  const jsonls = [];
  let foldersLeft = 0;
  try {
    const projRoot = path.join(home, '.claude', 'projects');
    let dirs = fs.readdirSync(projRoot);
    if (dirs.length > DISCOVERY_FOLDERS_MAX) {
      const changed = (d) => { try { return fs.statSync(path.join(projRoot, d)).mtimeMs; } catch { return 0; } };
      foldersLeft = dirs.length - DISCOVERY_FOLDERS_MAX;
      dirs = dirs.map((d) => [d, changed(d)]).sort((a, b) => b[1] - a[1]).slice(0, DISCOVERY_FOLDERS_MAX).map((x) => x[0]);
    }
    for (const d of dirs) {
      const dp = path.join(projRoot, d);
      let files = []; try { files = fs.readdirSync(dp); } catch { continue; }
      for (const f of files) {
        if (!f.endsWith('.jsonl') || f.startsWith('agent-')) continue;
        try {
          const st = fs.statSync(path.join(dp, f));
          jsonls.push({ projDir: d, file: f, size: st.size, mtimeMs: st.mtimeMs });
        } catch { }
      }
    }
  } catch { }
  jsonls.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const top = jsonls.slice(0, 200);
  // raw-facts enrichment for the newest files (the ssh script's H/N/T
  // lines): head cwd, first user lines (name candidates), tail ids
  const home2 = os.homedir();
  for (const j of top.slice(0, 60)) {
    try {
      const fp = path.join(home2, '.claude', 'projects', j.projDir, j.file);
      const fd = fs.openSync(fp, 'r');
      try {
        // r7700 / r7717: the three windows read through the agent's one counted reader, ALL BEFORE any fact is taken — a window that
        // came short is «not read»: this file's facts are not taken this pass (the per-file catch), the next snapshot reads it again
        const whole = (at, want) => { const b = readCounted(fs, fd, at, want) || Buffer.alloc(0); if (b.length < want) throw Object.assign(new Error(`${b.length} of ${want} bytes read — not read`), { code: 'ESHORTREAD' }); return b; };
        const tailStart = Math.max(0, j.size - 65536);
        const headB = whole(0, Math.min(16000, j.size)), tailB = whole(tailStart, j.size - tailStart), tHeadB = whole(0, Math.min(TITLE_HEAD_BYTES, j.size));
        const head = headB.toString('utf-8');
        j.headCwd = (head.match(/"cwd":"((?:[^"\\]|\\.)*)"/) || [])[1] || null;
        const users = [];
        for (const line of head.split('\n')) {
          if (users.length >= 6) break;
          if (line.includes('"type":"user"')) users.push(line.slice(0, 2000));
        }
        j.userLines = users;
        j.tailIds = extractTailIds(tailB.toString('utf-8')); // ONE rule (discovery-facts)
        // the CLI's own title (lane session-title-record): the head 256 KB + tail 64 KB windows, ONE rule (discovery-facts)
        const tTail = j.size - tailStart > TITLE_TAIL_BYTES ? tailB.subarray(tailB.length - TITLE_TAIL_BYTES) : tailB;
        j.titleLines = titleLinesOf(tHeadB.toString('utf-8') + '\n' + tTail.toString('utf-8'));
      } finally { fs.closeSync(fd); }
    } catch { }
  }
  // codex rollouts (B-10ed): stopped codex sessions on the device
  // must reappear as resumable cards like claude's
  const codexRollouts = [], codexTitles = {};
  try {
    const croot = path.join(home, '.codex', 'sessions');
    const walk = (d, depth) => {
      if (depth > 4) return;
      let ents = []; try { ents = fs.readdirSync(d); } catch { return; }
      for (const f of ents) {
        const fp = path.join(d, f);
        let st; try { st = fs.statSync(fp); } catch { continue; }
        if (st.isDirectory()) walk(fp, depth + 1);
        else if (/^rollout-.*\.jsonl(?:\.zst)?$/.test(f)) codexRollouts.push({ path: fp, size: st.size, mtimeMs: st.mtimeMs }); // .zst since codex 0.153 (S3)
      }
    };
    walk(croot, 0);
    codexRollouts.sort((a, b) => b.mtimeMs - a.mtimeMs);
    codexRollouts.length = Math.min(codexRollouts.length, 100);
    // head facts (S3): cwd + the first user records (name candidates, the codex
    // naming rule runs orchestrator-side in discovery-facts.interpret) — read
    // through readHeadText so a .zst rollout yields its plain text. HC/NC stay
    // on the 30 NEWEST (a rollout past them lists nameless unless it is a
    // sub-agent — its SC fact names it); the ssh script's `i -le 30` twin.
    const { readHeadText, listOpenCodexRolloutPaths, codexScTokensFromHead, codexThreadIdOf } = require('../discovery-facts');
    const HEAD_FACTS = 30, SC_HEAD_BYTES = 131072;
    codexRollouts.forEach((r, i) => {
      try {
        const full = i < HEAD_FACTS;
        const head = readHeadText(r.path, full ? 200000 : SC_HEAD_BYTES);
        if (full) {
          r.headCwd = (head.match(/"cwd":"((?:[^"\\]|\\.)*)"/) || [])[1] || null;
          r.userLines = head.split('\n').filter((l) => l.includes('"role":"user"')).slice(0, 3).map((l) => l.slice(0, 2000));
        }
        // SC facts (2026-09-24): the OWN session_meta's sub-agent fields, the
        // same token string the ssh script prints — primary threads carry none.
        // EVERY listed rollout (verifier r1: inside the 30-slot loop, 25 of 48
        // real sub-agents listed as primary); the own meta is line 0, ~22 KB
        // measured, so SC_HEAD_BYTES (128 KiB) carries it with ~6x margin.
        const tid = codexThreadIdOf(r.path);
        const toks = codexScTokensFromHead(head, tid);
        if (toks && /"thread_source":"subagent"|"subagent":/.test(toks)) r.agentTokens = toks;
      } catch { }
    });
    // what Codex calls the listed ones (CT): its own file of names in its folder, by discovery-facts codexTitlesIn; an older agent's snapshot has no such list
    try { const all = require('../discovery-facts').codexTitlesIn([path.join(home, '.codex')]); for (const r of codexRollouts) { const id = String(codexThreadIdOf(r.path) || '').toLowerCase(); if (id && all[id]) codexTitles[id] = all[id]; } } catch { /* none is said */ }
    // CO facts: rollouts held open by a codex process on this device = RUNNING threads
    var codexOpen = []; try { codexOpen = listOpenCodexRolloutPaths({ sessionsDir: croot }); } catch { codexOpen = []; }
    // B-5278 unit 2, part 3: at most DISCOVERY_CODEX_OPEN_MAX open rollouts (running threads); the rest counted
    if (Array.isArray(codexOpen) && codexOpen.length > DISCOVERY_CODEX_OPEN_MAX) { var codexOpenLeft = codexOpen.length - DISCOVERY_CODEX_OPEN_MAX; codexOpen = codexOpen.slice(0, DISCOVERY_CODEX_OPEN_MAX); }
  } catch { }
  const held = heldProgramsOf(home);   // B-fb3d: which running conversation a terminal's holder keeps; null = its folder could not be read, and the answer has no such list
  const chats = chatRunsOf(home, ownAgentOf(process.env));   // …and the chats this very agent keeps that still run, by its own records; null the same
  const left = { ...(foldersLeft ? { folders: foldersLeft } : {}), ...(locksLeft ? { locks: locksLeft } : {}), ...(held && held.left ? { holds: held.left } : {}), ...(chats && chats.left ? { chats: chats.left } : {}), ...(typeof codexOpenLeft === 'number' && codexOpenLeft ? { codexOpen: codexOpenLeft } : {}) };
  return { platform: process.platform, locks, jsonls: top, codexRollouts, codexOpen: codexOpen || [], ...(Object.keys(codexTitles).length ? { codexTitles } : {}), ...(held ? { holds: held.holds } : {}), ...(chats ? { chats: chats.chats } : {}), ...(Object.keys(left).length ? { left } : {}) };
}
if (process.argv.includes('--codex-holders-child')) {
  // B-7e2d (主开发 r14696 / r14710 (4)): codex-own-thread's ONE walk, in a child as the snapshot's is — the holders the judge needs
  // (discovery-facts holdersForJudge: no path, at most 1000 rows; past them, not known); the agent judges every sid against it
  try {
    process.stdout.on('error', () => process.exit(1));
    process.stdout.write(JSON.stringify(require('../discovery-facts').holdersForJudge()), () => process.exit(0));
  } catch (e) { process.exit(1); }
  return;
}
if (process.argv.includes('--claude-locks-child')) {
  // row B-8656: claude-own-conversation's ONE walk, in a child as the holders' is: the lock folders read once, and for each terminal it is handed the conversation that its own program runs (claude-lock-rule answersOf)
  (async () => {
    try {
      process.stdout.on('error', () => process.exit(1));
      const said = await require('../claude-lock-rule.js').answersOf(JSON.parse(process.env.VS_CLAUDE_LOCKS_ASK || '[]'));
      process.stdout.write(JSON.stringify(said), () => process.exit(0));
    } catch (e) { process.exit(1); }
  })();
  return;
}
if (process.argv.includes('--discovery-snapshot-child')) {
  (async () => {
    try {
      process.stdout.on('error', () => process.exit(1));
      const snap = computeDiscoverySnapshot();
      snap.realCwds = await require('../discovery-facts').realCwdsOf(snap);   // B-16d7: here only — the child (a hung realpath ends with this process)
      process.stdout.write(JSON.stringify(snap), () => process.exit(0));
    } catch (e) { console.error(e.message); process.exit(1); }
  })();
  return;
}
const net = require('net'); require('../loopback-share.js').install();   // B-4893: the same for the agent's own loopback connections (on the hub's machine they would keep rclone's sign-in port)
const { Mux, PROTO_VERSION } = require('./mux.js');
const AR = require('./attach-roads.js'); // B-beaf: the pipe pump and the terminal road stop when the link holds them back
const SREC = require('./session-record.js');   // B-a89e: the ONE writer of a pipe conversation's record and end mark
const { utf8Stream } = require('../utf8-stream.js');   // B-b968: the chat tail's read edge decodes ONE stream (a character cut by a read)
const { ptyInput } = require('./pty-input.js');   // B-5019: one UTF-8 decoder per pty session (a character split across frames)
// PURE (bundled): the ONE spawn-env sanitizer the orchestrator's agentEnv()
// also is — every daemon child and every daemon re-exec is born from
// `daemonEnv(process.env)`, never from `process.env` (see spawnEnv below).
const { daemonEnv, withSpawnPath } = require('../agent-env.js');
const { niceProgram, serveStartOf } = require('../nice-program.js');   // B-460d's remainder (SHARED, bundled): THE nice look the hub's own starts use — the hello says its answer

const VERSION = process.env.VIBESPACE_AGENTD_VERSION || require('./version.js').VERSION;
// verify-r1 B9: THIS process's boot id rides every dial attempt (x-vibespace-daemon-boot) so the server can tell our
// own re-dial from a second daemon holding a copy of this pairing (refused by name: duplicate-device)
const BOOT_ID = require('crypto').randomBytes(8).toString('hex');
// VIBESPACE_DEVICE_ROOT is the current name; VIBESPACE_AGENTD_ROOT stays
// honored forever — in-field daemons were installed with it (launchd plists /
// systemd units on user devices reference it)
const ROOT = process.env.VIBESPACE_DEVICE_ROOT || process.env.VIBESPACE_AGENTD_ROOT || path.join(os.homedir(), '.vibespace', 'agentd');
// lane device-node-version: this agent runs the node its installer PROVISIONED (<root>/node — bin/node, or node.exe on
// Windows) — the installer replaces that one when its pin moved; a node the machine had (false) it never touches. The
// self-upgrade (landBundle) lands a bundle only. Lane runtime-floor: <root>/runtime (the release this agent provisioned
// for itself below the floor) is its own node too.
function nodeOwn() {
  let exe; try { exe = fs.realpathSync(process.execPath); } catch { return false; }
  return ['node', 'runtime'].some((d) => { try { return exe.startsWith(fs.realpathSync(path.join(ROOT, d)) + path.sep); } catch { return false; } });
}
// lane runtime-floor: an agent on its OWN node below THE floor (src/runtime-floor.js) provisions the fixed release for
// itself (src/node-runtime.js → <root>/runtime/current, sha256-checked against the mirror's SHASUMS256.txt; nodejs.org,
// then this agent's hub's /vibespace-node) and runs on it: this process replaces itself at its start (same pid —
// launchd / systemd keep supervising it; a self-upgrade's successor switches the same way). POSIX only: Windows has no
// execve — its road stays the installer's re-provision (the Machines card's 「重新安装…」). A node the machine had is
// never touched — only said (the Machines card's chip).
const RUNTIME = require('../node-runtime');
if (nodeOwn()) { RUNTIME.reexecOnOwnRuntime({ root: ROOT, log: () => { } }); delete process.env.VIBESPACE_RUNTIME_REEXEC; }
function provisionOwnRuntime() {
  // a scratch root under the temp dir (a suite's daemon) never downloads (the hub's boot pull, which once had the same rule, is gone)
  if (!nodeOwn() || process.platform === 'win32' || process.env.VIBESPACE_RUNTIME_SWITCH === '0' || [os.tmpdir(), '/tmp'].some((t) => (path.resolve(ROOT) + path.sep).startsWith(path.resolve(t) + path.sep))) return;
  const RFL = require('../runtime-floor');
  const v = RFL.verdict(process.version), have = RUNTIME.currentOf(ROOT);
  if (v.state !== 'below-floor' || (have && RFL.compare(have.version, v.wanted) >= 0)) return;
  const di = process.argv.indexOf('--dial');
  let hub = null; try { hub = di >= 0 ? new URL(process.argv[di + 1]).origin.replace(/^ws/, 'http') : null; } catch { }
  const mirrors = [process.env.VIBESPACE_NODE_MIRROR || RUNTIME.DEFAULT_MIRROR, ...(hub ? [hub + '/vibespace-node'] : [])];
  (async () => {
    for (const mirror of mirrors) {
      const r = await RUNTIME.provision(v.wanted, { root: ROOT, mirror, log });
      if (r.ok) { log(`[runtime] node ${process.version} is below the floor ${v.floor}: ${v.wanted} provisioned at ${path.join(ROOT, 'runtime', 'current')} — the next start runs on it`); return; }
      log(`[runtime] ${v.wanted} not provisioned from ${mirror} (${r.code}): ${r.error}`);
    }
  })().catch(() => { });
}
{ const t = setTimeout(provisionOwnRuntime, 90 * 1000); if (t.unref) t.unref(); }

// SPAWN ENV (real owner report: Mac dial chat blank — the daemon runs on
// node fine but its subprocess `sh -c` couldn't find node/claude). launchd
// (macOS) / systemd (Linux) start the daemon with a MINIMAL PATH, so every
// child spawn inherited a PATH without the node/CLI dirs — claude never ran.
// Prepend the daemon's OWN node dir (guaranteed) + the standard user/tool bins
// (nvm current, homebrew, ~/.local/bin, /usr/local/bin) to PATH for children.
// Same class as the systemd 'baked PATH' incident (CLAUDE.md §How to Run).
//
// THE BASE IS SANITIZED (2026-09-14, the round-1 verifier's HIGH): `extra` is
// the server's already-sanitized session env, but it was laid OVER the
// daemon's RAW `process.env` — and the daemon is born from the server's env
// and outlives its restarts, so a pipe-session claude's /proc/<pid>/environ
// carried the full cluster integration secret a PREVIOUS server life had
// handed the daemon (measured). `daemonEnv` drops every VIBESPACE_* the
// daemon tier does not itself read (+ npm_*, PORT/NODE_ENV, the ambient
// oauth token); HOME/USER/LANG/PATH — what a device child really needs from
// the daemon's own environment — survive, because remote daemons run under
// launchd/systemd with an env the server never sees.
// lane windows-device-fs verify-r1 F1: WHICH POSIX SHELLS THIS MACHINE HAS — the device's fact, said in the hello
// (`posixShells`). A Windows machine with Git for Windows / MSYS2 / Cygwin on PATH HAS `sh` (libuv resolves `sh` to sh.exe
// on PATH) and the hub's `sh` lines ran there; the hub's door refuses a shell only where this list says it is absent.
// verify-r2: a shell COUNTS only when it RAN a POSIX line (`echo vs-$((40+2))` answered `vs-42`, exit 0) within POSIX_PROBE_MS —
// WSL's bash.exe booting a distro or asking for a user, a broken Git sh, a hung one, an sh.cmd shim (node never starts a
// .cmd without a shell, and neither does run-cmd) are NOT here. Started the way run-cmd starts a child (spawnEnv's PATH,
// no argv but the line), all five in PARALLEL and ASYNC (the agent keeps serving its links meanwhile), each killed at the
// bound: first at boot, then again at EVERY hello — a shell installed since is seen at the next link; a hello waits for
// it ≤ POSIX_PROBE_MS (one probe in flight serves every hello that arrives meanwhile).
const POSIX_PROBE_MS = 3000;
let posixShellsRun = null;
function posixShells() {
  if (posixShellsRun) return posixShellsRun;
  const { execFile } = require('child_process');
  const one = (c) => new Promise((resolve) => {
    let child = null, done = false;
    const end = (v) => { if (!done) { done = true; clearTimeout(tm); resolve(v); } };
    const tm = setTimeout(() => { end(null); try { child.kill('SIGKILL'); } catch { } }, POSIX_PROBE_MS);
    try {
      child = execFile(c, ['-c', 'echo vs-$((40+2))'], { env: spawnEnv(), windowsHide: true, maxBuffer: 4096 }, (err, out) => end(!err && String(out).trim() === 'vs-42' ? c : null));
      child.on('error', () => end(null)); if (child.stdin) { STDIN.hold(child, 'shell-probe'); child.stdin.end(); } // a prompt (WSL's first run) reads EOF, never a hub byte; B-147f: no stdin after a start that failed at once
    } catch { end(null); }
  });
  posixShellsRun = Promise.all(['sh', 'bash', 'dash', 'zsh', 'ksh'].map(one)).then((l) => l.filter(Boolean)).finally(() => { posixShellsRun = null; });
  return posixShellsRun;
}
// B-77ed's remainder: the list THE LAST HELLO SAID (the very value the hub's door read before it sends a `sh -lc` start) — the
// start's helper probe asks this machine's login shell on win32 exactly when it holds `sh` (src/machine-probes.js loginConfigDir)
let posixShellsSaid = null;
machineProbes.useShellsSaid(() => posixShellsSaid);
// lane win-run-codepage → lane win-run-hide-console: the console's code page a run-cmd child writes in — ASKED UNTIL KNOWN
// (PURE XS.codePageAsker: one hidden cmd.exe spawn, the registry's OEMCP when chcp names none, 15 s each; a known answer is
// kept for the daemon's life, a failed / timed-out probe answers its runs with utf-8-fallback and is NEVER cached — pre-lane
// one probe timed out under a stall and its null stood for ever; at most one probe in flight). Built at the first run.
let codePageAsk = null;
// lane win-device-boot-hidden: the daemon's own PowerShell one-shots (the console look — sync, before the singleton; the
// logon task — async, after the start): -EncodedCommand (nothing quoted through a command line), bounded, hidden
const psOnceArgs = (script) => ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', HS.encodePs(script)];
function psOnceSync(script) {
  try { return { code: 0, stdout: String(require('child_process').execFileSync('powershell.exe', psOnceArgs(script), { windowsHide: true, timeout: 30000, maxBuffer: 64 * 1024, env: spawnEnv(), stdio: ['ignore', 'pipe', 'ignore'] })) }; }
  catch (e) { return { code: e && typeof e.status === 'number' ? e.status : null, stdout: String((e && e.stdout) || '') }; }
}
function psOnce(script) {
  return new Promise((resolve) => {
    try { require('child_process').execFile('powershell.exe', psOnceArgs(script), { windowsHide: true, timeout: 60000, maxBuffer: 64 * 1024, env: spawnEnv() }, (err, stdout) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || '') })); }
    catch { resolve({ code: null, stdout: '' }); }
  });
}
// lane win-input-elevated: the daemon's OWN token elevation (is it admin?). A process's own elevation never changes, so it
// is measured once and cached; it is read live at EVERY hello (a self-upgrade re-reads from the new process's token). The
// installer's one-time RunLevel-Highest task (or the owner's own task change) is the ONLY thing that elevates — the product
// forces nothing. win32 only; a non-win32 daemon, a failed or timed-out probe ⇒ NOT elevated (the safe default: fenced).
let amIElevatedCache = null; // null = not yet measured; true/false once known
let amIElevatedRun = null;
function amIElevated() {
  if (process.platform !== 'win32') { amIElevatedCache = false; return Promise.resolve(false); }
  if (amIElevatedCache !== null) return Promise.resolve(amIElevatedCache);
  if (amIElevatedRun) return amIElevatedRun;
  amIElevatedRun = psOnce('[Console]::Out.Write(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))')
    .then((r) => { amIElevatedCache = r.code === 0 && /^true$/i.test(String(r.stdout).trim()); return amIElevatedCache; })
    .catch(() => { amIElevatedCache = false; return false; })
    .finally(() => { amIElevatedRun = null; });
  return amIElevatedRun;
}
// a sync read for the injector: false until the first measure resolves (the boot kick starts it before the first hello)
function selfElevated() { return amIElevatedCache === true; }
function consoleCodePage() {
  if (!codePageAsk) codePageAsk = XS.codePageAsker({ execFile: require('child_process').execFile, envOf: () => spawnEnv() });
  return codePageAsk;
}
function spawnEnv(extra) {
  const merged = { ...daemonEnv(process.env), ...(extra || {}) };
  // B-3d06: the PATH by THE PLATFORM'S OWN separator and key (src/agent-env.js withSpawnPath, PURE) — a Windows PATH was split on
  // its drive colons (programs «not found», the hello's sh probe missing Git Bash so the hub refused a start); on Windows the
  // agent's own folders go AFTER the person's PATH (主开发 r128)
  const agentDirs = [path.dirname(process.execPath), path.join(os.homedir(), '.local', 'bin'), ...(process.platform === 'win32' ? [] : ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'])];
  return withSpawnPath(merged, { platform: process.platform, agentDirs, fallback: process.env.PATH });   // on Windows AFTER the person's PATH (r128)
}
// ── R2 worker pool (src/agentd/worker-pool.js): deadline → terminate → respawn, BOUNDED (B-442c: a pool whose respawns
// all crash — the bundle deleted under the daemon — backs off instead of doubling to 45 GB). runFs() prefers a
// worker; if worker_threads is unavailable or the pool broke, it degrades to the SAME FS_ACTIONS inline (one
// implementation, honest fallback). ──
const workerPool = require('./worker-pool.js').createWorkerPool({ file: __filename, workerData: { role: 'agentd-worker' }, log: (m) => log(m) });
async function runFs(action, params, timeoutMs) {
  if (workerPool && workerPool.alive()) {
    try {
      const r = await workerPool.run(action, params, timeoutMs);
      if (r.error) { const e = new Error(r.error); e.code = r.code; throw e; }
      if (r.data instanceof ArrayBuffer) r.data = Buffer.from(r.data);
      // the pool JOB id must never leak into callers — the fs-op handler
      // spreads this result into its mux reply, and a stray `id` OVERWRITES
      // the request id (the reply then answers a request nobody made — the
      // client's pending map drops it and the op hangs forever; found live:
      // the two id spaces merely happened to align until tcp ops skewed them)
      delete r.id;
      return r;
    } catch (e) {
      if (!/worker died|no workers/.test(e.message)) throw e; // real errors + deadlines surface
    }
  }
  return FS_ACTIONS[action]({ action, ...params }); // honest inline fallback
}
// ── THE FOLDER FIELD'S COLLECTOR (r1508 / r1636 / r1651 — the paired machine's folder listing: the hub PLANS and SHAPES, this machine
// COLLECTS): src/dir-collect.js, the SAME collector the hub runs over its own pool, here over a pool of its OWN (r2752, below) — every
// call in its turn, one at a time, onto an IDLE worker (a worker a stuck read holds refuses it as busy: asked again inside the reply's
// bound, never queued in a worker), under the hub pool's own deadline (DIR_CALL_MS: a deadline marks the folder PROBE_LATE_MS on both
// roads alike), NEVER inline on this loop (a hung mount would hold every session pipe: no live worker ⇒ refused as busy). Its memory
// is this process's: a restart forgets it (the first ask lists, states and walks again). The exclusion roots: none of this daemon's
// own — the home's checkouts named vibespace are found by their own facts. One collector per daemon (its caches serve every hub link).
const DIR_CALL_MS = 15000;
// r2752 (the round's MUST — THE LAW: A LISTING NEVER COSTS A PERSON THEIR FILES ON THAT MACHINE), in its numbers. The collector's reads
// ride a pool of THEIR OWN, of ONE worker: ONE read of the folder field is out on this machine at a time (the handle's turn, below). The person's
// pool (workerPool: every Files act, transfer, upload) is never asked by the collector: it never takes a person's worker, the last or
// any, and never spends that pool's replacements. While its read is stuck no further one is sent: the reads after it wait their turn
// (the handle's), and a read the pool's deadline ended that the kernel still holds is NOT replaced (DIR_POOL_WEDGE_MAX 0) — its slot comes back
// when that read returns (worker-pool: a wedged worker's own exit refills it). One thread stuck for good stays the bound.
// r2974 (THE LAW: A MACHINE's LISTING IS NEVER WORSE THAN THE RELEASE's): meanwhile this agent SAYS so by name — the folder ask is
// refused `collector-stuck` (src/agentd/dir-handle.js state(): no usable worker, or its one read out past any reply's budget) and the
// hub serves it by the release's road (a child a call, which touches neither pool) until this agent says it has a live worker again.
const DIR_POOL_SIZE = 1, DIR_POOL_WEDGE_MAX = 0;
let dirPool = null;
const dirPoolOf = () => { if (dirPool === null) dirPool = require('./worker-pool.js').createWorkerPool({ file: __filename, workerData: { role: 'agentd-worker' }, size: DIR_POOL_SIZE, maxWedged: DIR_POOL_WEDGE_MAX, log: (m) => log('[folder field pool] ' + m) }) || false; return dirPool || null; };
// THE COLLECTOR'S HANDLE (src/agentd/dir-handle.js): ONE read out at a time in its turn (the line's stats first; a read whose asks all
// ended not sent), idle-only on this pool, B-23e5's memory of a dead path — and its state, said by name (r2974). The waits are bounded
// by the collector's own counters (its line, rows and facts slots) and its replies never wait for them (each races its own soft bound);
// the mounts' read takes its turn too
let dirHandle = null;
const dirHandleOf = () => { if (!dirHandle) dirHandle = require('./dir-handle.js').createDirHandle({ poolOf: dirPoolOf, hung: require('../dir-collect.js').hungMemory({ home: require('os').homedir() }), callMs: DIR_CALL_MS }); return dirHandle; };
let dirCollector = null;
const dirMounts = { at: 0, rows: [], p: null };
// THIS machine's mounted folders (src/dir-ops.js mountRows — names only), read on the worker: once before the first ask (bounded — the
// first walk and the first facts must know them, the fresh read's S7) and then BEHIND the answers, at most every 5 s (never taking a
// worker as an ask's first stat goes, its N21)
function dirMountsRefresh() {
  const pool = dirPoolOf();   // (the collector's own pool, never the person's)
  if (dirMounts.p || !pool || !pool.alive()) return dirMounts.p || Promise.resolve();
  dirMounts.at = Date.now();
  dirMounts.p = dirHandleOf().turn(() => pool.run('mountRows', { dirOp: true, home: require('os').homedir(), platform: process.platform }, 5000, { idleOnly: true }))
    .then((r) => { if (r && r.result && Array.isArray(r.result.rows)) dirMounts.rows = r.result.rows; }, () => { }).finally(() => { dirMounts.p = null; });
  return dirMounts.p;
}
const dirWaits = new Map();   // a late ask's key → its wait's end (r1633 (1)): `dir-collect-end` ends it at once
function dirCollectorOf() {
  if (dirCollector) return dirCollector;
  const DCm = require('../dir-collect.js');   // (B-23e5's law for this pool: the handle's memory)
  dirCollector = DCm.create({
    home: require('os').homedir(),
    roots: [],
    poolBusy: (err) => !!err && (err.code === 'no-idle-worker' || err.code === 'no-worker'),
    log: (m) => log(m),
    mounts: () => dirMounts.rows,   // (read behind the answers: dirMountsRefresh)
    // a Mac's ~/Library is never walked (the sh road's own prune: its caches would fill the 6000 folders, and it holds ~/Library/CloudStorage)
    walkSkip: process.platform === 'darwin' ? [require('path').join(require('os').homedir(), 'Library')] : [],
    call: (op, payload) => dirHandleOf().call(op, payload),   // r2752: in its turn (one read out), on the collector's OWN pool — never the person's pool
  });
  return dirCollector;
}
// the daemon's own exits (the self-upgrade's re-exec, SIGTERM): one no fs worker blocked in the kernel can hold (verify r1). FIRST THE
// TERMINALS IT HOLDS (B-fb3d, 主开发 r15737; attach-roads.js terminals): ended as a link's drop ends them, and read on while they go, at most
// 400 ms. An update comes here only once its successor has STARTED (reexec.js handOver; under a supervisor this exit IS the hand-over): one
// that did not start ends nothing. With no terminal it leaves in this very turn
const TERMS = AR.terminals();
process.on('exit', () => { TERMS.endAll(); });   // an exit that did not come through the line below (a listening server's error, a throw nobody caught)
function exitDaemon(code) {
  const going = TERMS.endAll();
  if (going) going.then(() => leaveNow(code)); else leaveNow(code);
}
function leaveNow(code) {
  // a thread blocked in the kernel in EITHER pool would hold process.exit (it joins every thread): the folder field's own pool's SIGKILL
  // road first when IT holds one (r2752), then the person's pool's own exit (its SIGKILL road, else process.exit)
  if (dirPool && dirPool.stats().stuck) dirPool.exit(code);
  if (workerPool) workerPool.exit(code);
  process.exit(code);
}
// THE NET (row B-a89e, 主开发 r19130), as the hub's own (server.js): an error nobody caught leaves this process in a state nobody knows, so it ENDS, and says
// first, by code and place, what ended it (before, its log held no word of it). The conversations' programs run on beside it, its terminals end, its unit
// starts it again. A promise nobody heard is a lost answer, no torn state: said, and the agent goes on. The disk may be the cause: each write in its own try
const netWords = (e) => {
  const frames = String((e && e.stack) || '').split('\n').filter((l) => /^\s*at /.test(l)).map((l) => (/([^\s()]+:\d+:\d+)\)?\s*$/.exec(l) || [])[1]).filter(Boolean), at = frames.find((f) => !f.startsWith('node:')) || frames[0];
  return `${String((e && (e.code || e.name)) || 'an error').replace(/[^\w-]/g, '').slice(0, 40) || 'an error'}${at ? ` at ${path.basename(at)}` : ''}`;
};
const netSay = (line) => { try { log(line); } catch { /* no log */ } try { fs.writeSync(2, line + '\n'); } catch { /* nobody reads it */ } };
// loop-lag canary: if the DAEMON loop ever stalls, sessions are at risk —
// log it so a regression that puts weight back on the loop is visible.
let loopLagMax = 0;
{
  let last = Date.now();
  const iv = setInterval(() => {
    const now = Date.now(), lag = now - last - 500;
    if (lag > loopLagMax) loopLagMax = lag;
    if (lag > 300) { try { log('loop-lag ' + lag + 'ms — daemon loop stalled; heavy work belongs in workers'); } catch { } }
    last = now;
  }, 500);
  iv.unref();
}

const STATE = path.join(ROOT, 'state');
// lane device-act-audit (design q-042 §3 D4): THIS machine's own record of what its hub did here. Every act / code op the
// hub sends (src/device-acts.js layers: a command, a file written, a secret placed, keys typed, a LAN socket, an upgrade)
// is ONE line {at, op, layer, by, summary} in state/acts.log — `by` as the hub said it (null = it named nobody), the
// summary bounded and secret-free (sizes, never bytes). A ring of two files (→ acts.log.1 at ACTS_LOG_MAX), appended in
// order off the loop; nothing is printed.
const DA = require('../device-acts.js');
const ACTS_LOG = path.join(STATE, 'acts.log');
const ACTS_LOG_MAX = 2 * 1024 * 1024;
let actsQ = Promise.resolve();
function noteAct(msg, code = null) {
  if (!msg || typeof msg !== 'object' || (!DA.auditable(msg) && !code)) return; // a refused op is a line whatever its layer
  let text; try { text = JSON.stringify(DA.lineOf({ at: Date.now(), payload: msg, by: msg.by, ...(code ? { ok: false, code } : {}) })) + '\n'; } catch { return; }
  actsQ = actsQ.then(() => fs.promises.stat(ACTS_LOG).then((st) => (st.size + Buffer.byteLength(text) > ACTS_LOG_MAX ? fs.promises.rename(ACTS_LOG, ACTS_LOG + '.1') : null), () => null))
    .then(() => fs.promises.appendFile(ACTS_LOG, text, { mode: 0o600 })).catch(() => { /* the act runs; a full disk loses the line, never the op */ });
}
// lane device-allow-flags (design q-042 §3 D5, owner decision ③): THIS machine's own allow list — the flags its hub may
// use here (PURE src/device-policy.js), written ONLY by the install command the person runs on this machine
// (`--allow …` → `--write-policy` below) and read ONCE, now: a file the hub rewrote through a shell waits for the next
// start. Every op after `authed` is judged before dispatch; a refused one is answered with its flag + the re-run
// sentence and never runs. No file = paired before the list existed (every flag, `legacy`); an unreadable one = reads only.
const DP = require('../device-policy.js');
const POLICY_FILE = path.join(STATE, DP.FILE);
const POLICY = (() => { let text = null; try { text = fs.readFileSync(POLICY_FILE, 'utf8'); } catch (e) { if (!e || e.code !== 'ENOENT') text = ''; } return DP.readOf(text); })();
/** The verdict of one hub request: the file itself first (no hub write / move / removal reaches it, `files` on or not). */
function policyVerdict(msg) {
  if (DP.touchesPolicy(msg, { policyFile: POLICY_FILE, home: os.homedir(), pathMod: path })) return DP.ownRefusal(POLICY_FILE);
  return DP.verdict(POLICY, msg, { platform: process.platform });
}
/** A refused request's answer, in the shape its caller waits for (an upgrade's failure, an id's, a channel's error). */
function refuseOp(mux, msg, v) {
  const why = { code: v.code, flag: v.flag || null, remedy: v.remedy || null, error: DP.sentenceOf(v) };
  try { log(`refused ${DA.keyOf(msg)} (${v.code}${v.flag ? ' ' + v.flag : ''}) — asked by ${DA.validBy(msg.by) ? msg.by : 'nobody named'}`); } catch { }
  if (msg.op === 'upgrade') { mux.control({ op: 'upgrade-failed', ...why }); return; }
  if (msg.id != null) { mux.control({ op: 'op-refused', id: msg.id, ...why }); return; }
  if (msg.chan != null && /^(open-session|open-pipe-session|attach-pipe-session)$/.test(String(msg.op))) mux.control({ op: 'session-error', chan: msg.chan, ...why });
}
// Windows has no unix sockets for node's net.listen — use a named pipe keyed
// by the root path so several per-instance daemons coexist (EXPERIMENTAL).
// Everywhere else THE socket-path ladder (src/sock-path.js, lane-pairing ④): the
// natural `<root>/state/agentd.sock` when it fits the platform's sun_path
// (macOS 103 usable bytes — the owner's frp-named root made it 106 and every
// listen failed EINVAL), else a short per-user rung keyed by sha1(ROOT). The
// daemon writes the path it listens on to `state/socket-path` (the WITNESS the
// --stdio bridge and the hub read first).
const SOCKP = require('../sock-path.js');
const XS = require('../exit-shell.js'); // lane-exit-run-output: the shell plan + the spawn-failure judge, run WHERE the command runs
const SOCK_PICK = process.platform === 'win32' ? null : SOCKP.daemonSocketPath({
  root: ROOT, platform: process.platform, tmpdir: os.tmpdir(), xdgRuntimeDir: process.env.XDG_RUNTIME_DIR || '',
  uid: typeof process.getuid === 'function' ? process.getuid() : null,
});
const SOCK = process.platform === 'win32'
  ? '\\\\.\\pipe\\vibespace-agentd-' + require('crypto').createHash('sha1').update(ROOT).digest('hex').slice(0, 12)
  : (SOCK_PICK.path || SOCK_PICK.natural); // no rung fits ⇒ the daemon refuses at listen (below) by name
const LOCK = path.join(STATE, 'agentd.lock');
const LOG = path.join(STATE, 'agentd.log');
const TOKEN_FILE = path.join(STATE, 'token');
// lane-pairing ③: the device's record of its dial outcomes (PURE reducer src/dial-facts.js nextDialStatus) — read by
// the `dial-status` op, written by the dial loop at every outcome (atomic tmp+rename, 0600; never the token)
const DIAL_STATUS_FILE = path.join(STATE, 'dial-status.json');
function readDialStatus() { try { return JSON.parse(fs.readFileSync(DIAL_STATUS_FILE, 'utf-8')); } catch { return null; } }
/** B-4d71: THIS DEVICE RETIRES ITS OWN START (src/agentd/self-retire.js) — the dial config and token first, the boot-hook block,
 *  the launch item / unit / logon task, the supervisor's own stop LAST — then it ends. Only a dial device (its dial.json):
 *  the hub's own agent and a hand-made root retire nothing; nor does a root whose dial config no longer holds `provenDialToken`
 *  (a pairing made again into this root since the proof was checked). The supervisor's stop ends what this agent runs too (its
 *  unit's processes), as the installer's own retire does. */
function retireOwnStart(why, provenDialToken) {
  const SR = require('./self-retire.js');
  let now = null; try { now = JSON.parse(fs.readFileSync(path.join(STATE, 'dial.json'), 'utf-8')); } catch { }
  if (!now || !provenDialToken || now.token !== provenDialToken) return false;
  const uid = typeof process.getuid === 'function' ? process.getuid() : null;
  const steps = SR.retireSteps({ root: ROOT, platform: process.platform, home: os.homedir(), uid });
  const run = (c, a) => new Promise((r) => { try { require('child_process').execFile(c, a, { windowsHide: true, timeout: 10000, env: spawnEnv() }, (err) => r(!err)); } catch { r(false); } });
  const present = SR.presentOf(steps, fs);   // (read before any step: the stop runs after the unit file is gone)
  SR.runRetire(steps.filter((s) => !s.last), { fs, supervisor: run, uid, present, log }).then((r) => {
    log(`retire: ${why} — removed: ${r.done.join(', ') || 'nothing'}${r.left.length ? `; left: ${r.left.map((x) => `${x.what} (${x.why})`).join(', ')}` : ''}`);
    setTimeout(() => { SR.runRetire(steps.filter((s) => s.last), { fs, supervisor: run, uid, present, log }).then((z) => { if (z.left.length) log(`retire: the supervisor's stop did not answer (${z.left.map((x) => `${x.what}: ${x.why}`).join(', ')}) — this agent ends itself; a supervisor that restarts it (a restart-always unit, a KeepAlive item) brings it back IDLE (no dial config: it dials nothing) until that item is removed by hand`); }).finally(() => process.exit(0)); }, 500).unref?.();   // the supervisor's stop last (it ends this agent), then the agent ends itself
  });
  return true;
}
// lane win-input-elevated: the daemon's record of every act injected into an ELEVATED window (the fence's audit) —
// state/input-audit.jsonl, a bounded ring. Fields: at, actor, windowClass, windowTitle, keys, clicks, ok, why.
const INPUT_AUDIT_FILE = path.join(STATE, 'input-audit.jsonl');
const INPUT_AUDIT_MAX = 2000;
function appendInputAudit(line) {
  try {
    fs.mkdirSync(STATE, { recursive: true });
    let prev = ''; try { prev = fs.readFileSync(INPUT_AUDIT_FILE, 'utf-8'); } catch { }
    let rows = prev ? prev.split('\n').filter(Boolean) : [];
    rows.push(JSON.stringify({ at: new Date().toISOString(), ...line }));
    if (rows.length > INPUT_AUDIT_MAX) rows = rows.slice(rows.length - INPUT_AUDIT_MAX);
    fs.writeFileSync(INPUT_AUDIT_FILE, rows.join('\n') + '\n', { mode: 0o600 });
  } catch { }
}
// the owner's optional allow-list of window classes agents may type into WHEN the daemon is elevated (state/input-allow.json
// {classes:[...]}); absent/empty ⇒ null ⇒ every non-denied window is allowed (the UAC consent UI + secure desktop are ALWAYS denied).
const INPUT_ALLOW_FILE = path.join(STATE, 'input-allow.json');
function readInputAllow() {
  try { const j = JSON.parse(fs.readFileSync(INPUT_ALLOW_FILE, 'utf-8')); const c = j && Array.isArray(j.classes) ? j.classes.filter((x) => typeof x === 'string' && x) : null; return c && c.length ? c : null; } catch { return null; }
}

function writeDialStatus(st) {
  try { DFILE.writeDurable({ fs, file: DIAL_STATUS_FILE, tmp: DIAL_STATUS_FILE + '.' + process.pid + '.tmp', data: JSON.stringify(st), mode: 0o600, log }); }   // B-93e7: one sync before its name
  catch (e) { try { log('dial-status not written: ' + e.message); } catch { } }
}

// Recognizable in process listings (user directive: "看进程列表分不清是干啥的").
// Full rename to vibespace-device (bundle/roots/routes) = graduation slice A.
try { process.title = 'vibespace-device'; } catch { }
fs.mkdirSync(STATE, { recursive: true, mode: 0o700 });

// ── STDIO BRIDGE (M2): `agentd.js --stdio` reaches the STANDING daemon over
// ssh — ensure the daemon runs (setsid-detached, so it PERSISTS after this
// bridge / the ssh pipe dies), then pipe our stdin/stdout ↔ its unix socket.
// The server dials remote via `ssh host -- node <agentd> --stdio`; an ssh drop
// kills only this bridge, the daemon + its sessions survive (the keeper's
// persistence, now in the daemon architecture). ──
if (process.argv.includes('--stdio')) {
  const netB = require('net');
  const cpB = require('child_process');
  // witness-or-rule PER ATTEMPT (src/sock-path.js): the daemon's launchd/systemd
  // environment and this shell's may not agree on TMPDIR / XDG_RUNTIME_DIR, and a
  // daemon this bridge just spawned writes its witness before the retries end
  const bridgeSock = () => (process.platform === 'win32' ? SOCK : (SOCKP.witnessOrRule({ root: ROOT, platform: process.platform, tmpdir: os.tmpdir(), xdgRuntimeDir: process.env.XDG_RUNTIME_DIR || '', uid: typeof process.getuid === 'function' ? process.getuid() : null }).path || SOCK));
  const connect = (tries = 0) => {
    const c = netB.connect(bridgeSock());
    c.on('connect', () => {
      process.stdin.pipe(c);
      c.pipe(process.stdout);
      c.on('close', () => process.exit(0));
      process.stdin.on('end', () => { try { c.end(); } catch {} });
    });
    c.on('error', () => {
      if (tries === 0) {
        // daemon not up — spawn it detached from the CURRENT (M2 stdio-bridge)
        // file, then retry connecting to the socket it will create
        const child = cpB.spawn(process.execPath, [__filename], {
          detached: true, stdio: 'ignore', windowsHide: true, env: daemonEnv(process.env), // a daemon is born sanitized at every site (src/agent-env.js)
        });
        // B-147f: heard at once — a start that fails (a full file table, EAGAIN) queues its error; unheard it ended this bridge
        // before its retries (the connect loop below keeps trying: a supervisor may bring the daemon up meanwhile)
        child.on('error', (e) => { process.stderr.write(`vibespace-device --stdio: the daemon could not be started (${(e && e.code) || e})\n`); });
        child.unref();
      }
      if (tries > 40) { process.stderr.write('vibespace-device --stdio: daemon unreachable\n'); process.exit(6); }
      setTimeout(() => connect(tries + 1), 250);
    });
  };
  connect();
}

// verify-r3 B-inst: THE PAIRING'S TOKENS REACH THIS PROCESS THROUGH ITS ENVIRONMENT — the installer's dial check,
// a manual `VIBESPACE_DIAL_TOKEN=… node vibespace-device.js --dial <url>` — never an argv (/proc/<pid>/cmdline is
// readable by every local user; the `--dial-token` flag still works for commands generated before). Read ONCE here
// and removed from the environment, so no session, tool or worker this daemon starts ever inherits one.
const ENV_DIAL_TOKEN = String(process.env.VIBESPACE_DIAL_TOKEN || '');
delete process.env.VIBESPACE_DIAL_TOKEN; delete process.env.VIBESPACE_HOST_TOKEN;
// ── ALLOW LIST WRITER (lane device-allow-flags): `vibespace-device.js --write-policy <all | none | run,files,…>` — the
// INSTALLER's one writer of state/policy.json (the person's --allow / -Allow, judged by THE parser in PURE
// src/device-policy.js); atomic at 0600; an unknown flag writes nothing (exit 2, the flags it knows). No lock, no socket:
// the daemon reads the file when it starts (the installer restarts it).
if (process.argv.includes('--write-policy')) {
  const r = DP.parseAllow(process.argv[process.argv.indexOf('--write-policy') + 1]);
  if (!r.ok) { fs.writeSync(2, `✗ --allow: ${r.error}\n`); process.exit(2); }
  try {
    fs.mkdirSync(STATE, { recursive: true, mode: 0o700 });
    DFILE.writeDurable({ fs, file: POLICY_FILE, tmp: POLICY_FILE + '.tmp-' + process.pid, data: JSON.stringify(DP.fileOf(r, { at: Date.now() })) + '\n', mode: 0o600, log });   // B-93e7
  } catch (e) { fs.writeSync(2, `✗ could not write ${POLICY_FILE}: ${e.message}\n`); process.exit(1); }
  fs.writeSync(1, `→ allow list: ${DP.allowArg(r.allow)} (${POLICY_FILE})\n`);
  process.exit(0);
}
// ── THE PAIRING'S SETUP (lane machine-needs-at-pairing pick 3): `--setup-plan <install>` / `--setup <needs>` — the INSTALLER's
// questions, answered by src/agentd/setup-mode.js from the PURE plans this bundle carries; never the daemon (this module returns)
if (process.argv.includes('--setup-plan') || process.argv.includes('--setup')) { require('./setup-mode.js').main(process.argv); return; }
// ── DIAL CHECK (lane-pairing ⑤): `vibespace-device.js --dial-check <url> --dial-token <t> [--timeout-ms 15000]`
// — the installer runs the daemon's OWN dial once, BEFORE it writes dial.json / state/token / the service: ONE
// attempt carrying `x-vibespace-dial-probe: 1` (the server answers 200 after the same token check and registers
// nothing), ONE line + one remedy line, the exit code by class (PURE src/dial-facts.js dialCheckLines). No lock,
// no socket, nothing under state/ written — so a running daemon never blocks it. A 101 from a server older than
// this lane counts as ok (the socket is closed at once).
if (process.argv.includes('--dial-check')) {
  const DFc = require('../dial-facts.js');
  const argOf = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
  const url = String(argOf('--dial-check') || '');
  const token = String(argOf('--dial-token') || ENV_DIAL_TOKEN || '');
  const timeoutMs = Math.max(1000, Math.min(120000, Number(argOf('--timeout-ms')) || 15000));
  let deviceId = ''; try { deviceId = new URL(url).searchParams.get('device') || ''; } catch { }
  const host = DFc.hostOf(url) || url.slice(0, 80);
  let done = false;
  const finish = (r) => {
    if (done) return; done = true;
    const out = DFc.dialCheckLines({ host, deviceId, ...r });
    process.stdout.write(out.lines.join('\n') + '\n', () => process.exit(out.exit));
  };
  try {
    const ws = require('./ws-min.js').connect(url, { headers: { 'x-vibespace-dial-token': token, 'x-vibespace-dial-probe': '1', 'x-vibespace-daemon': String(VERSION).slice(0, 40) }, timeoutMs });
    let lastErr = null;
    ws.on('probe-ok', (b) => finish({ ok: true, deviceId: (b && b.deviceId) || deviceId, serverVersion: (b && b.serverVersion) || '', hub: (b && b.hub) || '' })); // lane mac-repair-retires-stale: + the hub's id (the installer keeps it in dial.json)
    ws.on('open', () => { try { ws.destroy(); } catch { } finish({ ok: true, serverVersion: '' }); });
    ws.on('error', (e) => { lastErr = e; });
    ws.on('close', () => { const f = DFc.dialFailureOf(lastErr, {}); finish({ ok: false, code: f.code, detail: f.detail, status: f.status }); });
  } catch (e) { finish({ ok: false, code: 'other', detail: `not a dial address: ${e.message}` }); }
}

// node-pty is loaded LAZILY (only when a session opens) so M0's zero-dep
// bundle keeps working. On localhost the server passes VIBESPACE_NODE_MODULES
// = the repo's node_modules; M2 (remote) will package prebuilds in the bundle.
let _pty = null;
function pty() {
  if (_pty) return _pty;
  // Resolution order: server-passed node_modules (localhost) → the agentd
  // ROOT's own node_modules (installer's best-effort `npm i node-pty` for
  // terminal-on-dial, B-0d70) → bare require (a globally-installed node-pty).
  const p = require('path');
  const candidates = [
    process.env.VIBESPACE_NODE_MODULES && p.join(process.env.VIBESPACE_NODE_MODULES, 'node-pty'),
    p.join(ROOT, 'node_modules', 'node-pty'),
    'node-pty',
  ].filter(Boolean);
  let lastErr;
  for (const c of candidates) { try { _pty = require(c); return _pty; } catch (e) { lastErr = e; } }
  throw new Error('node-pty not available on this device — terminal sessions need it (chat/files/mounts do not). Re-run the pairing installer to add it. (' + (lastErr && lastErr.message) + ')');
}

function pidCmdline(pid) {
  try { return fs.readFileSync('/proc/' + pid + '/cmdline', 'utf-8').replace(/\0/g, ' '); } catch { return ''; }
}

// Argv the self-upgrade re-exec must launch with: the NEW bundle path plus
// EVERY original flag (--dial/--dial-token/--host-token/…). Extracted to a
// side-effect-free module so the regression test can import it without
// executing the daemon.
const { reExecArgv, repointCurrent, handOver, listenWithRetry, supervisorOf, handBackVerdict, handBackProps, parseShow } = require('./reexec');
// lane win-device-boot-hidden: the daemon's OWN launch on Windows — the console look + the logon task (PURE rules + texts)
const HS = require('./hidden-start.js');
const LH = require('./lock-holder.js'); // B-8475: whose agent a live pid in the lock is
const { armWatches, endWatches, bellOver } = require('./watch-guard.js'); // every watch the agent arms carries its 'error' listener at once; a lost watch falls back to a sweep
const WATCH = { fs, log: (m) => log(m), said: new Set() };
// THE RE-EXEC — the one site that starts this daemon's successor: the self-upgrade (beginUpgrade) and the console
// self-heal at the start (lane win-device-boot-hidden). Each caller hands `reExecArgv(<script>)` (the script + EVERY
// original flag); the successor is born sanitized (src/agent-env.js) with the caller's own names on top.
function startSuccessor(argv, env) {
  const { spawn } = require('child_process');
  let child;
  try {
    child = spawn(process.execPath, argv, {
      // windowsHide (lane device-upgrade-stuck): a DETACHED child on Windows gets its own console window — a
      // visible black window whose close kills the daemon; the installer starts it hidden, so must the re-exec
      detached: true, stdio: 'ignore', windowsHide: true,
      env: { ...daemonEnv(process.env), ...env },
    });
  } catch (e) { log(`the successor could not be started: ${(e && e.message) || e}`); return false; }   // B-147f: a throw too is a successor that did not start
  // B-147f: the error listener at once — a start that fails (a full file table: EMFILE / ENFILE, EAGAIN, the node binary gone)
  // queues its error for the next tick; unheard it ended this daemon with no successor. → whether the successor STARTED (a pid):
  // the caller exits only for a successor that exists
  child.on('error', (e) => log(`the successor could not be started: ${(e && e.code) || e}`));
  child.unref();
  return Number.isInteger(child.pid) && child.pid > 0;
}

// THE RELEASE SIGNATURE (lane device-bundle-signing, design q-042 D2): an upgrade lands only when it is signed by a
// release key THIS device trusts (src/agentd-signature.js) — or, on this machine's OWN socket (never the dial link),
// when the hub proved it writes this daemon's state directory (the hub's own machine running an unsigned local build).
// The pin: <state>/trusted-keys.json, written at the first start of an install from the keys IN this bundle
// (src/agentd/release-keys.js); a successor reached through the key chain JOINS it (fix r2: siblings stay, a signed
// retirement drops one); a device that trusts no key at all pins the first validly signed release's own key set (TOFU,
// fix r2); a (re-)pair resets it. The floor: <state>/release-floor.json — the newest version this install ever ran
// (raised at every start); an older signed release lands only as a signed rollback, honoured once (fix r2).
const SIG = require('../agentd-signature.js');
const RK = require('./release-keys.js');
const TRUST_FILE = path.join(STATE, 'trusted-keys.json');
const PROOF_FILE = path.join(STATE, 'upgrade-proof');
const FLOOR_FILE = path.join(STATE, 'release-floor.json');
const trustedKeys = () => { try { const k = SIG.parseTrust(fs.readFileSync(TRUST_FILE, 'utf-8')); if (k) return k; } catch { } return RK.RELEASE_KEYS; };
// TOFU only for a device that trusts NOTHING: no pin file at all and no key baked into this bundle (a pin file that exists
// — even one that does not parse — is never a reason to trust a stranger)
const trustsNoKey = () => !fs.existsSync(TRUST_FILE) && !RK.RELEASE_KEYS.length;
function pinTrust(keys, from) { // atomic at 0600 (tmp + rename), like dial.json
  DFILE.writeDurable({ fs, file: TRUST_FILE, tmp: TRUST_FILE + '.' + process.pid + '.tmp', data: SIG.trustText(keys, { from, at: new Date().toISOString() }), mode: 0o600, log });   // B-93e7
}
/** The floor this install judges with: the newest version it ever ran — never below the version running now. */
function floorNow() {
  let f = null; try { f = SIG.parseFloor(fs.readFileSync(FLOOR_FILE, 'utf-8')); } catch { }
  const own = SIG.VERSION_RE.test(VERSION) ? VERSION : null;
  const floor = f && f.floor && (!own || SIG.compareVersions(f.floor, own) > 0) ? f.floor : own;
  return { floor, honoured: f ? f.honoured : [] };
}
function writeFloor(f) { // atomic at 0600, like the pin
  DFILE.writeDurable({ fs, file: FLOOR_FILE, tmp: FLOOR_FILE + '.' + process.pid + '.tmp', data: SIG.floorText({ ...f, at: new Date().toISOString() }), mode: 0o600, log });   // B-93e7
}
/** THE LANDING VERDICT over the bytes ON DISK. On this machine's own socket (never a dial link) the hub's single-use
 *  local proof (<state>/upgrade-proof, deleted on any read) is enough — whoever writes that dir is this machine's user
 *  already, and the hub's OWN daemon must never depend on a pin (one that ran an unsigned build pinned nothing).
 *  Everywhere else: a release signature by a key this device trusts. */
function landingVerdict(bytes, { version, sig = null, localProof = null }, { dialed = false } = {}) {
  const crypto = require('crypto');
  if (!dialed && typeof localProof === 'string') {
    let want = ''; try { want = fs.readFileSync(PROOF_FILE, 'utf-8').trim(); } catch { }
    try { fs.unlinkSync(PROOF_FILE); } catch { }
    const h = (x) => crypto.createHash('sha256').update(String(x)).digest();
    if (/^[0-9a-f]{64}$/.test(want) && crypto.timingSafeEqual(h(want), h(localProof))) return { ok: true, local: true };
    if (sig == null) return { ok: false, code: 'unsigned', why: 'no release signature, and the local proof does not match this machine\'s' };
  }
  const fl = floorNow();
  // a signed rollback is spent ONCE — but re-landing the very bytes `current` already holds moves nothing (the ssh road's
  // standing agent catching up after --land-upgrade landed them, a re-exec that did not happen): not a second downgrade
  let honoured = fl.honoured;
  if (honoured.length) { try { if (fs.readFileSync(path.join(ROOT, 'current', path.basename(process.argv[1] || 'agentd.js'))).equals(bytes)) honoured = []; } catch { } }
  return SIG.verify(trustedKeys(), bytes, version, sig, { crypto, tofu: trustsNoKey(), floor: fl.floor, honoured });
}
/** THE ONE WRITER of this install's `current` (test-architecture §92): the bytes ON DISK at `tmp` are judged first; only
 *  on a yes are they renamed to this install's file name, `current` repointed, and what the verdict changed recorded (the
 *  pin, a signed rollback honoured). The hub's stream (beginUpgrade) and the ssh road (`--land-upgrade`, fix r2) both
 *  land through here. A refusal deletes the bytes (and the empty dir) and says so. → the verdict; an fs error throws.
 *  B-93e7 (r4387): after a YES the temp is synced ONCE before its name; a sync that FAILS → { ok: false, code: 'bundle-not-synced',
 *  retry: true } (the bytes and the empty dir removed, `current` untouched — the hub tries again); a sync NOT OFFERED is said once. */
function landBundle(tmp, dir, version, { sig = null, localProof = null } = {}, { dialed = false } = {}) {
  const verdict = landingVerdict(fs.readFileSync(tmp), { version, sig, localProof }, { dialed });
  if (!verdict.ok) {
    try { fs.unlinkSync(tmp); } catch { }
    try { fs.rmdirSync(dir); } catch { } // only an empty dir goes (a version this daemon runs from keeps its files)
    log(`upgrade to ${version} REFUSED — ${verdict.code}: ${verdict.why} — the bundle was deleted; still running ${VERSION}`);
    return verdict;
  }
  log(verdict.local ? `upgrade to ${version}: accepted on this machine's own socket (the local proof)` : `upgrade to ${version}: release signature ok (key ${verdict.keyId}${verdict.viaChain ? ', reached through the key chain' : ''}${verdict.tofu ? ', TRUSTED ON FIRST USE — this install trusted no release key' : ''}${verdict.rollback ? `, a SIGNED ROLLBACK below the floor ${verdict.floor}` : ''})`);
  // keep whatever filename THIS install runs under (fresh installs are
  // vibespace-device.js, legacy ones agentd.js) — a hardcoded name here
  // would silently rename the daemon back on its first self-upgrade
  const selfName = path.basename(process.argv[1] || 'agentd.js');
  // B-93e7 (主开发 r4387): THE BYTES ON DISK before any name points at them — the verdict above FIRST, then ONE sync of the temp,
  // then its name, then `current`. A BUNDLE IS NOT A RECORD: a sync that FAILS (an i/o error, no space, a quota, a read-only file
  // system) refuses the landing by name — the temp removed, `current` untouched, the hub answered so the next push tries again (a
  // code outside the signature's refusals: never «never push again»). A sync the file system does not OFFER is said once and the
  // landing goes on, as before the sync (a machine on such a folder must still take an update). Both roads (the stream, ssh) land here
  {
    let sfd = null, syncErr = null, closeErr = null;
    try { sfd = fs.openSync(tmp, DFILE.SYNC_OPEN); } catch (e) { syncErr = e; }
    if (sfd != null) {
      try { fs.fsyncSync(sfd); } catch (e) { syncErr = e; }
      try { fs.closeSync(sfd); } catch (e) { closeErr = e; }
    }
    // a close that fails is never «not offered»: a write-back error can surface there (NFS) — the bytes may not be on disk
    const bad = closeErr || (syncErr && DFILE.syncRefusal(syncErr) === 'failed' ? syncErr : null);
    if (bad || syncErr) {
      const code = String(((bad || syncErr) && (bad || syncErr).code) || 'error');
      if (bad) {
        try { fs.unlinkSync(tmp); } catch { }
        try { fs.rmdirSync(dir); } catch { } // only an empty dir goes (a version this daemon runs from keeps its files)
        const why = `its bytes could not be synced to disk (${code}) — it is not put in place; the next push tries again`;
        log(`upgrade to ${version} REFUSED — bundle-not-synced: ${why}; still running ${VERSION}`);
        return { ok: false, code: 'bundle-not-synced', why, retry: true };
      }
      DFILE.sayOnce('bundle-sync-not-offered', `upgrade to ${version}: this folder offers no sync of the bundle (${code}) — it lands as before`, log);
    }
  }
  fs.renameSync(tmp, path.join(dir, selfName));
  // the current repoint — per platform (src/agentd/reexec.js: a junction on Windows, a symlink swap elsewhere)
  repointCurrent(fs, { root: ROOT, dir });
  if (verdict.trustAfter) { try { pinTrust(verdict.trustAfter, verdict.tofu ? 'tofu' : 'chain'); log(`release keys pinned: ${verdict.trustAfter.map((k) => k.keyId).join(', ')} (${verdict.tofu ? 'trusted on first use — the first validly signed release' : 'the key chain'})`); } catch (e) { log(`release keys NOT pinned: ${e.message}`); } }
  if (verdict.rollback) { try { const f = floorNow(); writeFloor({ floor: f.floor, honoured: f.honoured.includes(verdict.sha256) ? f.honoured : [...f.honoured, verdict.sha256] }); log(`signed rollback to ${version} honoured (once) — the floor stays ${f.floor}`); } catch (e) { log(`signed rollback NOT recorded: ${e.message}`); } }
  return verdict;
}

// Exec-PROOF process identity: the start time survives execve while cmdline
// does NOT — a pipe child spawned as `sh -lc '… exec env … claude …'` rewrites
// its cmdline twice, so matching cmdline against the recorded argv0 misjudges
// every LIVE claude as a recycled pid once a daemon upgrade re-exec forces
// re-adoption (real userL outage: every server update synthesized a crash
// sentinel for the running remote chat sessions and orphaned their claudes).
// Linux: /proc/<pid>/stat field 22 (ticks since boot, unique per boot);
// macOS/BSD: `ps -o lstart=` (second granularity — plenty for pid reuse).
function pidStartTime(pid) { return PI.startToken(pid); } // moved verbatim to src/proc-identity.js (B-1cc6)

// ── log (rotated at 5MB ×2) ──
function log(msg) {
  const line = `${new Date().toISOString()} ${msg}\n`;
  try {
    try { if (fs.statSync(LOG).size > 5 * 1024 * 1024) { fs.renameSync(LOG, LOG + '.1'); } } catch { }
    fs.appendFileSync(LOG, line);
  } catch { }
}

// ── flock singleton: O_EXCL pidfile with liveness+identity verification ──
// (no node flock without deps; an exclusive lock file whose pid is verified
// via /proc cmdline (linux) or ps (macOS) is equivalent for our scope)
let blockingPid = null; // set when a live sibling daemon holds the lock
let lockExitArmed = false;
// B-27e8 (r569): another agent's lock is EMPTY for the instant between its open and its write — an empty lock younger than this is
// that agent's (refused); an older one is stale (its write failed: ENOSPC)
const LOCK_EMPTY_GRACE_MS = 5000;
function acquireSingleton() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(LOCK, 'wx');
      try { fs.writeSync(fd, String(process.pid)); } finally { fs.closeSync(fd); }   // B-27e8 (ALSO CURED): a write that fails (ENOSPC) still closes its descriptor
      // B-147f (round w59hqoiqb, MUST 3): the exit removes the lock ONLY while it still names this process — an exit 75 of a stay that
      // found another agent's lock never unlinks THAT agent's (a fourth start would run beside it). A pid names one live process: a
      // lock naming this pid while it lives is its own (one naming it from before is removed above, before the write). Armed ONCE —
      // a stay's re-acquire adds no second listener
      if (!lockExitArmed) { lockExitArmed = true; process.on('exit', () => { try { if (fs.readFileSync(LOCK, 'utf-8').trim() === String(process.pid)) fs.unlinkSync(LOCK); } catch { } }); }
      return true;
    } catch {
      try {
        const pid = Number(fs.readFileSync(LOCK, 'utf-8').trim());
        // B-27e8 (r569, older than B-147f): a lock that names NO process — EMPTY (its open succeeded, its write failed: ENOSPC) or not a
        // number — was read as pid 0, and process.kill(0, 0) SUCCEEDS (it signals this process's own group): «alive, a genuine second
        // instance», and every later start was refused for good. A number that is not above nothing is STALE once the lock is older
        // than a write's moment (LOCK_EMPTY_GRACE_MS); younger, it is another agent's open before its write — refused, as it was
        if (!(pid > 0)) { let age = 0; try { age = Date.now() - fs.statSync(LOCK).mtimeMs; } catch { } if (age >= LOCK_EMPTY_GRACE_MS) { fs.unlinkSync(LOCK); continue; } return false; }
        // A LOCK THAT NAMES THIS PROCESS IS STALE BY DEFINITION (主开发 2026-11-17): this agent has not written it yet. A
        // previous agent died without its exit handler — a container killed while the lock lives on the home volume, whose
        // fresh process table hands the new agent THE SAME pid; a reboot that repeats the number — and the check below read
        // «alive, our own name» and refused to start, for good.
        if (pid === process.pid) { fs.unlinkSync(LOCK); continue; }
        if (LH.isOwnThread(pid)) { fs.unlinkSync(LOCK); continue; } // B-8475: …or one of this agent's own threads (the pid space is shared)
        let cmd = '';
        try { cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf-8').replace(/\0/g, ' '); } catch { }
        // no /proc (macOS/BSD): verify via ps — without this, a RECYCLED pid
        // in a stale lock read as "genuine second instance" forever (any live
        // pid counted as ours), permanently wedging daemon startup
        if (cmd === '') {
          try { cmd = require('child_process').execFileSync('ps', ['-p', String(pid), '-o', 'command='], { timeout: 3000 }).toString().trim(); } catch { }
        }
        let alive = false;
        try { process.kill(pid, 0); alive = !PI.hasEnded(pid); } catch { }   // r19368: an agent that has ended and that nobody collects kept every later one from its start, where there is no `ps` to name it
        // recognize our own daemon by EITHER the bundle name or the process
        // title (process.title='vibespace-device' overwrites /proc/cmdline on
        // Linux, so the old 'agentd'-only check could miss a live sibling)
        // B-8475: …and only when it is an agent of THIS root — in a container the lock outlives its agent on the home volume and
        // the next container's pid numbers are fresh: the hub's own local agent may hold the dead pod's number (lock-holder.js)
        if (alive && (cmd === '' || cmd.includes('agentd') || cmd.includes('vibespace-device')) && LH.holdsRoot(pid, ROOT) !== false) { blockingPid = pid; return false; } // genuine second instance
        fs.unlinkSync(LOCK); // stale (dead or recycled pid) — retry
      } catch { return false; }
    }
  }
  return false;
}

// ── LAND A STAGED BUNDLE — the ssh road (lane device-bundle-signing-fix-r2, verify-r1 RED-3) ──
// `agentd.js --land-upgrade <staged file> --version <v> [--manifest <record.json>]`: the hub's ssh install step
// (src/hosts.js installAgentd) runs it with the code ALREADY installed here — this agent judges the newcomer exactly
// as it judges a stream over a dial link (landBundle: the signature, the floor, the pin; never a local proof). No lock,
// no socket. ONE line on stdout — VS-AGENTD-LANDED <v> from=<this version> [tofu=<ids>] (exit 0) /
// VS-AGENTD-REFUSED <code> from=<this version>: <why> (exit 3) / VS-AGENTD-DEFERRED <code> from=<this version>: <why> (exit 3 —
// B-93e7: the bundle could not be synced; this version keeps running and the hub's next connect tries again) /
// VS-AGENTD-FAILED <why> (exit 4).
if (process.argv.includes('--land-upgrade')) {
  const argOf = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
  const staged = String(argOf('--land-upgrade') || ''), version = String(argOf('--version') || ''), mf = argOf('--manifest');
  const clean = (x) => String(x).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200);
  let line, exit = 0;
  try {
    let sig = null;
    if (mf && fs.existsSync(mf)) { try { sig = JSON.parse(fs.readFileSync(mf, 'utf-8')); } catch { sig = { v: 0 }; } }
    if (!SIG.VERSION_RE.test(version)) {
      log(`upgrade REFUSED — malformed: ${JSON.stringify(version.slice(0, 40))} is not a version — still running ${VERSION}`);
      line = `VS-AGENTD-REFUSED malformed from=${VERSION}: the upgrade names no version`; exit = 3;
    } else {
      const dir = path.join(ROOT, version);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const tmp = path.join(dir, 'agentd.js.tmp');
      try { fs.renameSync(staged, tmp); } catch (e) { if (e.code !== 'EXDEV') throw e; fs.copyFileSync(staged, tmp); fs.unlinkSync(staged); }
      log(`upgrade to ${version} (${fs.statSync(tmp).size} bytes) begins — staged over ssh`);
      const v = landBundle(tmp, dir, version, { sig }, { dialed: true });
      if (v.ok) line = `VS-AGENTD-LANDED ${version} from=${VERSION}${v.tofu ? ` tofu=${v.trustAfter.map((k) => k.keyId).join(',')}` : ''}`;
      else if (v.retry) { line = `VS-AGENTD-DEFERRED ${v.code} from=${VERSION}: ${clean(v.why)}`; exit = 3; }   // B-93e7 (r4387): this version keeps running, the hub's next connect tries again (a REFUSED would be for good, a FAILED would fail the connect)
      else { line = `VS-AGENTD-REFUSED ${v.code} from=${VERSION}${v.floor ? ` floor=${v.floor}` : ''}${sig && typeof sig.keyId === 'string' ? ` key=${sig.keyId.replace(/[^0-9a-f]/g, '').slice(0, 16)}` : ''}: ${clean(v.why)}`; exit = 3; }
    }
  } catch (e) {
    line = `VS-AGENTD-FAILED ${(e && e.code) || 'error'}: ${clean((e && e.message) || e)}`; exit = 4;
    log(`upgrade to ${version} FAILED (ssh road) — ${line}`);
  }
  process.stdout.write(line + '\n', () => process.exit(exit));
}

if (!process.argv.includes('--stdio') && !process.argv.includes('--dial-check') && !process.argv.includes('--land-upgrade')) {
// lane win-device-boot-hidden: THE DAEMON ITSELF IS CONSOLE-LESS. A Windows daemon that writes to a console the person
// can SEE (an old install's logon task: cmd.exe → Windows Terminal, 「vibespace-device」 — closing it ended the agent)
// re-execs ONCE through the hidden road (startSuccessor, its successor marked so it never loops) and exits. Looked at
// BEFORE the singleton, so the successor takes it; a hidden / windowless console, none, or a look that cannot tell ⇒ stay
// (src/agentd/hidden-start.js consoleStep — the mark is one hop: daemonEnv drops it, so nothing past the successor sees it).
HS.consoleStep({
  platform: process.platform, marked: process.env.VIBESPACE_AGENTD_HIDDEN === '1',
  attached: [0, 1, 2].some((fd) => { try { return require('tty').isatty(fd); } catch { return false; } }),
  look: () => psOnceSync(HS.consoleProbeScript(process.pid)).code,
  reExec: () => { if (startSuccessor(reExecArgv(process.argv[1] || __filename), { [HS.HIDDEN_MARK]: '1' })) exitDaemon(0); else log('the hidden successor did not start — this daemon stays (in its console)'); },   // B-147f
  log,
});
// the daemon's own net, laid here: a short mode of this file (the ssh bridge, an installer's step) says its error as it did, on its own stderr
process.on('uncaughtException', (e) => { netSay(`an error nobody caught ends this agent: ${netWords(e)} (its conversations run on, its terminals end)`); try { leaveNow(1); } catch { process.exit(1); } });
process.on('unhandledRejection', (e) => netSay(`a promise nobody heard, this agent goes on: ${netWords(e)}`));
if (!acquireSingleton()) {
  process.stderr.write(`vibespace-device: already running (pid ${blockingPid || '?'}, root ${ROOT})` +
    ' — a running daemon adopts a re-pair by itself within ~30s; to force-replace it: kill the pid and the installer/launchd restarts it\n');
  process.exit(3);
}

// ── Device-side one-shot migrations (2.328.0, plan B step 2) ────────────────
// The SAME shared runner the orchestrator uses (src/migration-runner.js is
// bundled), with the device's own registry + ledger under STATE. A daemon
// self-upgrading old→new normalizes its on-disk state here exactly once —
// this is the sanctioned channel for eventually retiring wire-compat residue
// (e.g. a future entry can rewrite dial.json's endpoint path, and once fleet
// telemetry shows every daemon past that version the permanent alias can go).
// Append-only, dated ids, archive-never-destroy — same rules as the local
// registry. Currently EMPTY by design: the framework lands with the version
// that needs it next, not with a speculative first entry.
try {
  const { runMigrations } = require('../migration-runner.js');
  const DEVICE_MIGRATIONS = [];
  runMigrations({ ledgerPath: path.join(STATE, 'migrations.json'), migrations: DEVICE_MIGRATIONS, log: (m) => process.stderr.write(m + '\n'), warn: (m) => process.stderr.write(m + '\n') });
} catch (e) { process.stderr.write('[migrate] device registry failed: ' + e.message + '\n'); }

// read FRESH on every hello (was a startup const): a re-pair rotates the host
// token on disk while the daemon keeps running — a cached hash rejected every
// server hello after an identity rotation until the daemon restarted
const tokenSha = () => {
  try {
    const raw = fs.readFileSync(TOKEN_FILE, 'utf-8').trim();
    return raw ? require('../pairing-token.js').tokenHash(raw) : null; // verify-r3: THE ONE DOOR (hash + compare)
  } catch { return null; }
};

// THIS DEVICE'S OWN KEY (lane lg-remote-hardening, B-7f0b — design q-042 D3, src/mutual-auth.js): minted ONCE (state/identity.pem,
// 0600, through a temporary name) and proved in the hello-ack of every hub that sends a nonce — the hub pins the public half on
// the machine's record and refuses another key, so a copied token alone is no longer this device. A key that cannot be
// written is said and the answer goes without proof (a hub that pins this device then refuses it, by name).
const MA = require('../mutual-auth.js');
// .pem, never *.key, and a name that is no *_KEY_FILE: the vault and key-file laws read either as a hub store key (a
// `*_KEY_FILE` variable makes every same-named `tmp` in this file a key path — the hub's own identity is .pem too)
const DEVICE_IDENTITY_FILE = path.join(STATE, 'identity.pem');
let devIdentity = null;
function deviceIdentity() {
  if (devIdentity) return devIdentity;
  const crypto = require('crypto');
  // unit 3's cure: a key is made ONLY when the file does not exist. Any other read error (no permission, an I/O error, a
  // folder in its place) or an empty file means no proof, said — a new key over the old one would lock this machine out of
  // every hub that pins it, and the old key would be gone
  let pem = null; try { pem = fs.readFileSync(DEVICE_IDENTITY_FILE, 'utf8'); } catch (e) { if (!e || e.code !== 'ENOENT') throw new Error(`state/identity.pem cannot be read (${(e && e.code) || 'error'}) — no new key is made over it; remove it on this machine to make a new one, then forget its key on the hub`); }
  if (pem !== null && !pem.trim()) throw new Error('state/identity.pem is empty — no new key is made over it; remove it on this machine to make a new one, then forget its key on the hub');
  if (pem === null) {
    // ENOENT through a link that points nowhere is no «first start»: the link is there, and a key is never minted over it
    let there = false; try { fs.lstatSync(DEVICE_IDENTITY_FILE); there = true; } catch { }
    if (there) throw new Error('state/identity.pem is there but is no readable file (a link to nothing?) — no new key is made over it; remove it on this machine to make a new one, then forget its key on the hub');
    pem = MA.generateKeyPair({ crypto }).privateKeyPem;
    const tmp = DEVICE_IDENTITY_FILE + '.' + process.pid + '.tmp';
    try { fs.unlinkSync(tmp); } catch { }
    let fd = null;
    try { fd = fs.openSync(tmp, 'wx', 0o600); fs.writeSync(fd, pem); fs.fsyncSync(fd); fs.closeSync(fd); fd = null; fs.renameSync(tmp, DEVICE_IDENTITY_FILE); }
    catch (e) { if (fd !== null) { try { fs.closeSync(fd); } catch { } } try { fs.unlinkSync(tmp); } catch { } throw e; }
    log('this device minted its identity key (state/identity.pem) — a hub pins its public half at the next hello');
  }
  devIdentity = { privateKeyPem: pem, publicKey: MA.publicKeyOf(pem, { crypto }) };
  return devIdentity;
}
// THE HUB'S KEY THIS DEVICE PINS (D3 half b — 主开发's ruling 2026-11-18): state/hub.pub = «<hubPub> <the token's digest head>», learned
// at the first hub ok whose signature verified under a token that admitted it; a NEW pairing (another token) voids it. Written
// temp + rename, 0600. The pin binds the hub that paired this device: another hub key, or a hello with none, is refused by name.
const HUB_PUB_FILE = path.join(STATE, 'hub.pub');
function pinnedHub(tokenDigest) {
  if (!tokenDigest) return null;
  let t = ''; try { t = fs.readFileSync(HUB_PUB_FILE, 'utf8').trim(); } catch { return null; }
  const [pub, bound] = t.split(/\s+/);
  return MA.isPub(pub) && bound === String(tokenDigest).slice(0, 16) ? pub : null;
}
function pinHub(pub, tokenDigest) {
  DFILE.writeDurable({ fs, file: HUB_PUB_FILE, tmp: HUB_PUB_FILE + '.' + process.pid + '.tmp', data: `${pub} ${String(tokenDigest).slice(0, 16)}\n`, mode: 0o600, log });   // B-93e7
  log('this device pinned the hub key it was paired with (state/hub.pub) — another hub key is refused from now on');
}
function deviceProof(nonceH) {
  if (!MA.isNonce(nonceH)) return null; // an older hub sends no nonce: the old greeting
  try { return MA.proofOf(deviceIdentity(), nonceH, { crypto: require('crypto') }); } catch (e) { log('the device key could not be used (' + (e && e.message) + ') — this answer carries no proof'); return null; }
}

log(`vibespace-device ${VERSION} starting (proto ${PROTO_VERSION}, pid ${process.pid})`);
fs.writeFileSync(path.join(STATE, 'agentd.pid'), String(process.pid));
machineProbes.armSandboxCheck();   // lane lg-providers (主开发 r6246 (A) / r6325): the command-sandbox check runs only in an agent started as one — never on a suite's or a lane's temp home (the rule reads this process's own home)
// B-0bd4 U1 (主开发 r6740): the agent's OWN birth beside its pid file — the pid, its start by the one road, the boot identity — written by
// the agent itself at its start (the pid file keeps its bare number: its readers parse a number). Whoever ends an agent by its pid
// proves it by this record, or leaves it to the reaper. Written whole, through the device's one durable door (DFILE)
try {
  const born = PI.birthOf(process.pid), bf = path.join(STATE, 'agentd.birth');
  DFILE.writeDurable({ fs, file: bf, tmp: bf + '.' + process.pid + '.tmp', data: JSON.stringify({ pid: process.pid, start: born.token, boot: PI.bootToken(), ...(born.unread ? { birth: 'unread' } : {}) }), mode: 0o600, log });   // the device's one door for its records
} catch (e) { log('the agent\'s own birth record could not be written (' + (e && e.message) + ') — it is ended by its own road only'); }
// TOFU (design q-042 D2): the first start of an install pins the release keys shipped IN this bundle
if (!fs.existsSync(TRUST_FILE) && RK.RELEASE_KEYS.length) { try { pinTrust(RK.RELEASE_KEYS, 'bundle'); log(`release keys pinned: ${RK.RELEASE_KEYS.map((k) => k.keyId).join(', ')} (the first start of this install)`); } catch (e) { log(`release keys NOT pinned: ${e.message}`); } }
// THE FLOOR (fix r2, verify-r1 RED-1): the newest version this install ever ran — a release older than it lands only as
// a signed rollback (landBundle). Raised here, at every start; a signed rollback below it leaves it where it was.
try { let f = null; try { f = SIG.parseFloor(fs.readFileSync(FLOOR_FILE, 'utf-8')); } catch { } if (SIG.VERSION_RE.test(VERSION) && (!f || !f.floor || SIG.compareVersions(VERSION, f.floor) > 0)) { writeFloor({ floor: VERSION, honoured: f ? f.honoured : [] }); log(`release floor: ${VERSION} (the newest version this install ran)`); } } catch (e) { log(`release floor NOT written: ${e.message}`); }
// lane win-device-boot-hidden: an old install's logon task starts this daemon through `cmd.exe` — a console window at every
// logon. Re-registered ONCE with the hidden action (src/agentd/hidden-start.js ensureLogonTask: our task by name; absent ⇒
// never created; a task under our name that starts something else ⇒ left alone; the hidden one already ⇒ nothing written).
if (process.platform === 'win32') {
  setTimeout(() => HS.ensureLogonTask({ root: ROOT, nodeExe: process.execPath, script: path.join(ROOT, 'current', path.basename(process.argv[1] || 'vibespace-device.js')), ps: psOnce, log })
    .catch((e) => log('logon task check failed: ' + ((e && e.message) || e))), 3000);
}

// ── upgrade: receive a new bundle on chan 1, land it versioned, re-exec ──
// verify-r1 C3: the re-exec ENDS this process's link on purpose. The dial loop reads this flag when its socket
// closes — before it, the close landed inside the 200 ms exit grace with upMs < 2 s and was classified
// `closed-before-hello` (streak 1 into dial-status.json, so the NEW daemon's first dial-in told the server
// "1 attempt failed" after every healthy self-upgrade).
let upgradeLanded = false;
// B-147f (round w59hqoiqb, MUST 1): the dial a self-upgrade ended — set by the dial's close under upgradeLanded, called by a hand-over
// that STAYS (the hub ends the link at upgrade-done: without a new dial a dialed machine would hold its lock with no link, and its
// supervisor would see a live process — nothing to restart)
let redialAfterStay = null;
// B-147f (round wd1ue59pc): a stay that listened again while its dial link was still open — the hub's close of THAT link is the
// upgrade's end, never a failed dial (no failure streak written, no failed-dial line): ONE mark, consumed by the next close
let closeAfterStay = false;
// …and the stay's failure lines go to the ERROR STREAM too: on a full file table its log file cannot be appended, so the
// supervisor's journal carries «it could not stay … exit 75» beside the status
const handOverLog = (line) => { log(line); try { process.stderr.write(`vibespace-device: ${line}\n`); } catch { } };
// B-a89e: a disk that took no byte, by the word the hub's row has for it («the machine could not write the update to its disk (is it full?)»)
const diskSaid = (e) => (['ENOSPC', 'EDQUOT', 'EFBIG', 'EROFS', 'EIO'].includes(e && e.code) ? { code: 'disk-refused' } : {});
function beginUpgrade(mux, { version, size, sig = null, localProof = null }, { dialed = false } = {}) {
  // the version names a DIRECTORY under the root: a version-shaped string or nothing (never a path out of it)
  if (typeof version !== 'string' || !SIG.VERSION_RE.test(version)) {
    log(`upgrade REFUSED — malformed: ${JSON.stringify(String(version).slice(0, 40))} is not a version — still running ${VERSION}`);
    try { mux.control({ op: 'upgrade-failed', version: String(version).slice(0, 40), code: 'malformed', error: 'malformed: the upgrade names no version' }); } catch { }
    return { data(buf) { mux.credit(1, buf.length); } };
  }
  const dir = path.join(ROOT, version), tmp = path.join(dir, 'agentd.js.tmp');
  let got = 0, done = false, fd = null;
  // B-a89e: a disk that takes no byte: the update is over, SAID (as a landing that throws is, below), and this version goes on. Unheard, the throw
  // ended this agent and every link of its machine over the socket, and over the hub's own link nobody was told (ws-min.js swallows what its reader throws)
  const cut = (e) => {
    done = true; const why = `${(e && e.code) || 'error'}: ${String((e && e.message) || e).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200)}`;
    const f = fd; fd = null; if (f !== null) { try { fs.closeSync(f); } catch (x) { log(`upgrade to ${version}: its piece did not close (${(x && x.code) || 'error'})`); } }
    try { fs.unlinkSync(tmp); } catch { /* none was made */ }
    log(`upgrade to ${version} FAILED — ${why} — still running ${VERSION}`);
    try { mux.control({ op: 'upgrade-failed', version, ...diskSaid(e), error: why }); } catch { }
  };
  try { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fd = fs.openSync(tmp, 'w', 0o700); } catch (e) { cut(e); }
  if (!done) log(`upgrade to ${version} (${size} bytes) begins`);
  return {
    data(buf) {
      if (done) { mux.credit(1, buf.length); return; }
      try { for (let o = 0; o < buf.length;) o += fs.writeSync(fd, buf, o, buf.length - o); } catch (e) { mux.credit(1, buf.length); cut(e); return; }
      got += buf.length;
      mux.credit(1, buf.length);
      if (got >= size) {
        done = true;
        // lane device-upgrade-stuck: a landing step that THROWS is SAID (the device's log + `upgrade-failed` to the hub).
        // Pre-fix the throw died inside ws-min's swallowing emit — no line here, no answer there: the hub waited out its
        // 30 s, three times, and gave up while this daemon kept running the old version (every Windows machine)
        let tofuIds = null;
        try {
          fs.closeSync(fd); fd = null;   // B-93e7 (r4387): its ONE sync is landBundle's, after the verdict (one rule for both roads at one place)
          // THE SIGNATURE GATE (design q-042 D2): landBundle judges the bytes ON DISK before anything points at them. A
          // refusal deletes them, says so (the log + `upgrade-failed {code}`) and keeps running this version.
          const verdict = landBundle(tmp, dir, version, { sig, localProof }, { dialed });
          if (!verdict.ok) {
            try { mux.control({ op: 'upgrade-failed', version, code: verdict.code, error: `${verdict.code}: ${verdict.why}`, ...(sig && typeof sig.keyId === 'string' ? { keyId: sig.keyId.slice(0, 16) } : {}), ...(verdict.floor ? { floor: verdict.floor } : {}) }); } catch { }
            return;
          }
          if (verdict.tofu) tofuIds = verdict.trustAfter.map((k) => k.keyId); // the hub files the first trust (fix r2)
        } catch (e) {
          const why = `${(e && e.code) || 'error'}: ${String((e && e.message) || e).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200)}`;
          log(`upgrade to ${version} FAILED — ${why} — still running ${VERSION}`);
          try { mux.control({ op: 'upgrade-failed', version, ...diskSaid(e), error: why }); } catch { }
          return;
        }
        mux.control({ op: 'upgrade-done', version, ...(tofuIds ? { tofu: tofuIds } : {}) });
        upgradeLanded = true;
        log(`upgrade to ${version} landed — re-exec`);
        // re-exec from the new dir; the singleton lock is released on exit and
        // NOTHING outside our install dir is touched (invariant #1/#7).
        // PRESERVE THE ORIGINAL ARGV (2.185.2, real owner↔Mac outage): the
        // dial transport reads `--dial <url> --dial-token <t>` from process.argv
        // (see Transport B below); dropping them here re-exec'd a DIAL device
        // into default LISTEN mode → it stopped dialing the instance AND held
        // the singleton so launchd couldn't relaunch the real --dial daemon
        // (userW-class wedge, masked most of the time by the launchd relaunch
        // winning the race — lost under rapid upgrade churn).
        setTimeout(() => {
          // lane win-upgrade-pipe: FREE THE ADDRESS, THEN START THE SUCCESSOR (src/agentd/reexec.js handOver) — on Windows
          // SOCK is a named pipe no unlink frees; the successor's listen died EADDRINUSE while this process still held it
          // B-43ba (主开发 r10388 (2a)): is a SUPERVISOR starting this agent again? Then the hand-over is the exit alone (reexec.js
          // supervisorOf: the installer's own mark VIBESPACE_SUPERVISED, else the manager's SYSTEMD_EXEC_PID naming THIS process inside
          // the installer's unit for this root); neither ⇒ today's road, the successor
          let cgroupText = ''; if (process.platform === 'linux') { try { cgroupText = fs.readFileSync('/proc/self/cgroup', 'utf-8'); } catch { } }
          const sup = supervisorOf({ env: { VIBESPACE_SUPERVISED: process.env.VIBESPACE_SUPERVISED, SYSTEMD_EXEC_PID: process.env.SYSTEMD_EXEC_PID }, pid: process.pid, cgroupText, unit: `vibespace-device-${require('./self-retire.js').keyOf(ROOT)}.service` });
          if (sup.by) handOverLog(`upgrade hand-over: supervised (${sup.by === 'mark' ? 'the installer\'s mark' : 'the manager\'s SYSTEMD_EXEC_PID in its unit'}) — this agent exits and its supervisor starts ${version}`);
          handOver({ server, log, exit: exitDaemon, supervised: !!sup.by, release: letGoForRestart, stay: () => {
            // B-147f: the successor did not start — THIS daemon stays (the upgrade's files stay in place: `current` names the new
            // bundle, so the next start of any kind runs it; the hub sees the old version and asks again). ONE ATTEMPT — its lock, then
            // its socket — and ANY failure of it is ONE named exit, 75 (round w59hqoiqb MUST 2): the lock's is a throw (handOver says it
            // and exits 75), the socket's is said below. The boot's listen handlers come off first: their «up» is true, so a re-listen's
            // error went to the boot's fatal road (exit 1) and their retry never ran. WHAT IT SAVES: a successor that could not start for
            // a missing program or a refused fork; on a FULL FILE TABLE the lock cannot be opened either — exit 75, the supervisor's
            // restart. ONE attempt = listenWithRetry with no retry window (forMs 0). Once it listens: the upgrade's mark cleared and its hub
            // DIALED again (MUST 1)
            if (!acquireSingleton()) { handOverLog('upgrade hand-over: it could not stay (the singleton lock is another agent\'s, or it could not be opened) — exit 75'); exitDaemon(75); return; }
            server.removeAllListeners('error');
            let stayUp = false;
            const stayFatal = (e) => {
              if (stayUp) { serverFatal(e); return; }   // a listening server's error: the boot's own fatal road, as after its listen
              handOverLog(`upgrade hand-over: it could not stay — ${SOCK} did not listen again (${(e && (e.code || e.message)) || e}) — exit 75`);
              exitDaemon(75);
            };
            const stayListening = () => {
              stayUp = true;
              try { fs.chmodSync(SOCK, 0o600); } catch { }
              upgradeLanded = false;
              const redial = redialAfterStay; redialAfterStay = null;
              if (!redial) closeAfterStay = true;   // the dial link is still open (or there is none): its close is the upgrade's end
              log(`upgrade hand-over: the successor did not start — this daemon stays, listening again on ${SOCK}${redial ? '; its hub dialed again' : ''}`);
              if (redial) redial();
            };
            listenWithRetry(server, SOCK, { log, lockIsOurs, forMs: 0, onFatal: stayFatal, onListening: stayListening });
          }, spawnNext: () => {
            try { fs.unlinkSync(LOCK); } catch { }
            try { fs.unlinkSync(SOCK); } catch { }
            // The re-exec is the one moment a RUNNING daemon's environ can be
            // cleaned: THIS code hands the next process the SANITIZED env
            // (src/agent-env.js). Honest count: the re-exec that INSTALLS this
            // bundle is run by the OLDER daemon's code (raw env), so a daemon
            // born under an older build is cleaned at the FOLLOWING re-exec or
            // a restart — while its CHILDREN are protected from the moment this
            // bundle runs, because spawnEnv() sanitizes its base regardless.
            return startSuccessor(reExecArgv(path.join(dir, path.basename(process.argv[1] || 'agentd.js'))), { VIBESPACE_AGENTD_VERSION: version });   // B-147f: handOver exits non-zero for a successor that did not start
          } });
        }, 200);
      }
    },
  };
}

// ── M2 pipe-session registry (keeper semantics inside the daemon) ──
const SESS_DIR = path.join(STATE, 'sessions');

// ── SEALED ORDERS (design §Pool management, 2.300.0): the orchestrator
// pushes each pool's ranked member snapshot; this device executes a LOCAL
// fallback switch ONLY when it BOTH observes a hard limit banner in a live
// session's stdout AND has no orchestrator connection — outside that double
// condition the device never acts on its own (policy stays single-brained).
// Executed events are reported on reconnect; time-based ledger attribution
// reconciles the billing. ──
const ORDERS_FILE = path.join(STATE, 'pool-orders.json');
const ORDERS_LOG = path.join(STATE, 'pool-orders-log.ndjson');
const ORDERS_DROPPED = path.join(STATE, 'pool-orders-dropped');   // B-5278 unit 2: the records past the report's bound, counted
// B-5278 unit 2, the last piece: one switch's record into the pool's report — within its bound (sealed-orders POOL_LOG_*: a record
// past it is counted in ORDERS_DROPPED and said with the report), never glued to a torn last line (find 2's follow), and the
// report is never read past its bound
// (r1135) the records past the report's bound, counted — written whole or not at all (temp + rename). (r1155) As a TOTAL and an
// ACKED watermark: the report says total − acked; an ack raises the watermark to the total its report said (never lowers by
// a difference), so two acks in any order, or one twice, count exactly
function readDropped() {
  let t = ''; try { t = fs.readFileSync(ORDERS_DROPPED, 'utf-8'); } catch (e) { if (!e || e.code !== 'ENOENT') log('sealed-orders: the dropped count could not be read: ' + e.message); return { total: 0, acked: 0 }; }
  let j = null; try { j = JSON.parse(t); } catch { j = null; }
  const total = Math.max(0, Number(j && j.total) || 0), acked = Math.min(total, Math.max(0, Number(j && j.acked) || 0));
  return { total, acked };
}
function writeDropped(d) {
  // (r1225) KEPT once anything was counted, so the total only ever rises: a late or replayed ack after a new drop never swallows it
  if (!(d.total > 0)) { fs.rmSync(ORDERS_DROPPED, { force: true }); return; }
  const tmp = ORDERS_DROPPED + '.tmp';
  // (r1669) a file that must survive a crash: its new bytes are on disk BEFORE its name points at them — synced, then renamed
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeSync(fd, JSON.stringify({ total: d.total, acked: d.acked })); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, ORDERS_DROPPED);
}
// (r1155) THE REPORT's TOKEN: the head's bytes, their digest, the dropped total it said — the ack hands it back
function headSum(buf, bytes) { return require('crypto').createHash('sha256').update(buf.subarray(0, bytes)).digest('hex').slice(0, 32); }
// (r1135) THE ACK REMOVES ONLY WHAT WAS READ: the report's first `bytes` go, every record after them stays (a record appended
// meanwhile, and what waited past the reported head) — copied whole into a temp file, renamed over the report
function dropReportHead(bytes) {
  const st = fs.statSync(ORDERS_LOG);
  if (st.size <= bytes) { fs.rmSync(ORDERS_LOG, { force: true }); return; }
  const tmp = ORDERS_LOG + '.tmp', src = fs.openSync(ORDERS_LOG, 'r');
  try {
    const dst = fs.openSync(tmp, 'w');
    try { let pos = bytes; for (;;) { const c = readCounted(fs, src, pos, 64 * 1024); if (!c) break; fs.writeSync(dst, c, 0, c.length); pos += c.length; } fs.fsyncSync(dst); }   // r7700: the copy reads through the agent's one counted reader   // (r1669) the records not yet acked: synced before the rename
    finally { fs.closeSync(dst); }
  } finally { fs.closeSync(src); }
  fs.renameSync(tmp, ORDERS_LOG);
}
function appendOrderEvent(ev) {
  const line = JSON.stringify(ev) + '\n';
  let text = '';
  try { text = readAtMost(ORDERS_LOG, SO.POOL_LOG_BYTES_MAX); } catch (e) { if (!e || e.code !== 'ENOENT') { text = null; log(`sealed-orders: the pool's report could not be read (${(e && e.code) || e}): this record is counted, not written`); } }
  const v = SO.appendVerdict(text, line);
  if (!v.ok) {
    const d = readDropped(); writeDropped({ total: d.total + 1, acked: d.acked });
    return false;
  }
  fs.appendFileSync(ORDERS_LOG, v.lead + line);
  return true;
}
let authedServers = 0; // live orchestrator connections
const sealedOrders = {
  pools: new Map(), // poolId → {poolId, linkPath, ranked:[{id,dir,creds}], currentId}
  _timer: null,
  _tails: new Map(), // sid → byte offset in its .out (only NEW output scanned)
  _lastActAt: 0,
  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
      // MULTI-POOL (adversarial review): one slot meant the last pushed pool
      // owned the device and every other pool was silently unarmed — worse, a
      // banner from pool A executed pool B's orders. Keyed by poolId now; the
      // legacy single-object file migrates on read.
      if (raw && raw.poolId) this.pools.set(raw.poolId, raw);
      else for (const [k, v] of Object.entries(raw || {})) if (v && v.poolId) this.pools.set(k, v);
    } catch { }
    this._arm();
  },
  _persist() {
    try {
      if (this.pools.size) {
        DFILE.writeDurable({ fs, file: ORDERS_FILE, tmp: ORDERS_FILE + '.' + process.pid + '.tmp', data: JSON.stringify(Object.fromEntries(this.pools)), log });   // B-93e7 (r4671: the pid in its temp)
      } else fs.rmSync(ORDERS_FILE, { force: true });
    } catch { }
  },
  set(orders) {
    // orders.poolId identifies WHICH pool; a null/clear for a pool removes
    // only that pool's slot (the disarm path the API always documented)
    if (orders && orders.poolId) this.pools.set(orders.poolId, orders);
    else if (orders && orders.clearPool) this.pools.delete(orders.clearPool);
    else if (!orders) this.pools.clear();
    this._persist();
    this._arm();
  },
  _arm() {
    if (this.pools.size && !this._timer) { this._timer = setInterval(() => this._scan(), 1500); if (this._timer.unref) this._timer.unref(); }
    if (!this.pools.size && this._timer) { clearInterval(this._timer); this._timer = null; this._tails.clear(); }
  },
  _scan() {
    try {
      if (!this.pools.size || authedServers > 0) return; // orchestrator reachable ⇒ it decides
      if (Date.now() - this._lastActAt < 120000) return; // reflex cooldown
      let metas = []; try { metas = fs.readdirSync(SESS_DIR).filter((f) => f.endsWith('.json')); } catch { return; }
      for (const mf of metas) {
        const sid = mf.replace(/\.json$/, '');
        let meta; try { meta = JSON.parse(fs.readFileSync(path.join(SESS_DIR, mf), 'utf-8')); } catch { continue; }
        if (meta.exited != null) { this._tails.delete(sid); continue; }
        const outFp = path.join(SESS_DIR, sid + '.out');
        let st2; try { st2 = fs.statSync(outFp); } catch { continue; }
        let pos = this._tails.has(sid) ? this._tails.get(sid) : st2.size; // start at NOW — only new output
        if (st2.size <= pos) { this._tails.set(sid, Math.min(pos, st2.size)); continue; }
        const want = Math.min(st2.size - pos, 512 * 1024);
        // r7308 (the short-read law, lane card-door-in-chat): the bytes READ (AR.readAt) — the cursor moves by their count, the
        // banner is searched in them alone; nothing read leaves the cursor (the next scan reads it)
        let fd, got = null; try { fd = fs.openSync(outFp, 'r'); got = AR.readAt(fs, fd, pos, want); } catch { continue; } finally { try { fs.closeSync(fd); } catch { } }
        if (!got) continue;
        this._tails.set(sid, pos + got.length);
        const banner = parseLimitBanner(got.toString('utf8'));
        if (!banner) continue;
        // LINKAGE (adversarial review): the banner must come from a session
        // that actually BILLS this pool, or an unrelated session hitting its
        // own limit re-points the pool off a healthy target and moves billing
        // for every live pool conversation mid-turn. The spawn line in the
        // session meta carries the credential dir, so it is checkable — and
        // the daemon must refuse rather than guess when it cannot tell.
        const o0 = this.pools.values().next().value;
        const spawn = JSON.stringify(meta.cmd || '');
        // Plan C: a session may bill through its OWN link (linkPaths) — match
        // the SPECIFIC path its spawn references and act on that one. The
        // LONGEST match wins: every per-session link contains the pool dir
        // name as a substring of its parent, but the reverse can never hold,
        // so default-link sessions still resolve to the default.
        // (q-055 M1) `links` names EVERY per-session link with its conversation's provider — a link of another provider than
        // the ranked list's is matched to ITS session (and refused below by name), never mistaken for nobody's
        const cands = [o0?.linkPath, ...((o0?.linkPaths) || []), ...(Array.isArray(o0?.links) ? o0.links.map((l) => l && l.path) : [])].filter(Boolean);
        const matched = cands.filter((lp) => spawn.indexOf(lp) >= 0).sort((x, y) => y.length - x.length)[0] || null;
        if (!o0 || !matched) {
          log(`sealed-orders: limit banner in ${sid} but its spawn does not reference any pool credential link — ignoring (not this pool's session)`);
          continue;
        }
        this._execute(sid, banner, matched); return;
      }
    } catch (e) { log('sealed-orders scan failed: ' + e.message); }
  },
  _execute(sid, banner, matchedLink = null) {
    try {
      // Which pool does this session bill to? The daemon cannot know, so the
      // ONLY safe move with several pools armed is to act on the pool whose
      // link currently points at a member that is plausibly the biller —
      // when exactly one pool is armed that is unambiguous; with several,
      // refuse rather than switch the wrong pool (the review's finding).
      if (this.pools.size !== 1) { log(`sealed-orders: ${this.pools.size} pools armed — refusing to guess which one the banner belongs to`); return; }
      const o2 = this.pools.values().next().value;
      const actLink = matchedLink || o2.linkPath; // plan C: act on the LINK THE BANNER SESSION USES
      let currentDir = null; try { currentDir = fs.readlinkSync(actLink); } catch { }
      // THE PROVIDER (lane pool-provider-latents, q-055 M1): this reflex is a HOT re-point the running CLI follows by itself —
      // never onto another provider's member, whatever the pool's crossProvider says (that move is cold: the hub's, with a
      // client and a line, or the owner's card). The conversation's provider = the member its link points at NOW; an order
      // with no provider fields (an older hub) is one provider — the old walk; a provider the order cannot name never widens.
      const pick = SO.deviceFallback({ orders: o2, link: actLink, currentDir, currentId: currentDir ? path.basename(currentDir) : null });
      const next = pick.next;
      if (!next) { log(`sealed-orders: banner seen but no usable fallback member${pick.why && pick.why !== 'no-fallback' ? ` of its own provider (${pick.why}${pick.provider ? ': ' + pick.provider : ''}) — another provider is never this reflex's move` : ''}`); return; }
      repointPoolSymlink(actLink, next.dir, next.creds || null);
      this._lastActAt = Date.now();
      const ev = { ts: Date.now(), poolId: o2.poolId, sid, banner: banner.kind, from: currentDir, to: next.id, link: actLink };
      // B-5278 unit 2: the record joins the report within its bound, never glued to a torn last line (appendOrderEvent)
      try { appendOrderEvent(ev); } catch (e) { log('sealed-orders: the pool\'s report was not written: ' + e.message); }
      log(`sealed-orders EXECUTED: pool ${o2.poolId} → ${next.id} (banner ${banner.kind} in ${sid}, no orchestrator)`);
    } catch (e) { log('sealed-orders execute failed: ' + e.message); }
  },
  // B-5278 unit 2 (find 2): read line by line (sealed-orders.js reportOf) — a torn line is left out and said, never every report hidden
  // (the last piece) read within the report's bound: an older agent's report past it is read to its bound only (`cut`); the
  // records not written are counted (`dropped`). (r1135) Only the report's HEAD is answered (at most POOL_LOG_EVENTS_MAX
  // records; what waits past it is counted, `more`, and stays for the next report), and the ack removes exactly what was
  // answered: its bytes and its dropped count
  pendingReport() {
    const d = readDropped(), dropped = d.total - d.acked;
    try {
      let buf = readAtMost(ORDERS_LOG, SO.POOL_LOG_BYTES_MAX, true), cut = false;
      if (buf == null) { buf = readHeadOf(ORDERS_LOG, SO.POOL_LOG_BYTES_MAX, true); cut = true; }
      const r = SO.reportHead(buf);
      if (r.torn && !this._tornSaid) { this._tornSaid = true; log(`sealed-orders: ${r.torn} torn line(s) in the pool's report left out`); }
      const ack = { bytes: r.bytes, sum: headSum(buf, r.bytes), droppedTotal: d.total };
      this._reported = ack;
      return { events: r.events, dropped, cut, more: r.more, torn: r.torn, ack };
    } catch (e) {
      if (e && e.code !== 'ENOENT') log('sealed-orders: the pool\'s report could not be read: ' + e.message);
      const ack = { bytes: 0, sum: '', droppedTotal: d.total };
      this._reported = ack;
      return { events: [], dropped, cut: false, more: 0, torn: 0, ack };
    }
  },
  // (r1155) THE ACK NAMES WHAT IT ACKS: a hub that hands back its report's token removes exactly that — its head, only while the
  // file's first bytes still match its digest (nothing when they do not), and the dropped watermark raised to its total. An
  // older hub's bare ack keeps the last piece's behaviour (the last report answered)
  clearReport(token) {
    const named = token && typeof token === 'object' && Number.isInteger(token.bytes) && token.bytes >= 0 && token.bytes <= 2 * SO.POOL_LOG_BYTES_MAX && typeof token.sum === 'string' && token.sum.length <= 64 && Number.isInteger(token.droppedTotal) && token.droppedTotal >= 0;
    // (r1225) a token PRESENT BUT MALFORMED removes nothing; only a MISSING one (an older hub's bare ack) takes the last read's slot
    if (token != null && !named) { log('sealed-orders: an ack named a report this agent cannot read: nothing removed'); return; }
    const rep = named ? token : this._reported;
    if (!named) this._reported = null;
    if (!rep) return;   // a bare ack with nothing answered before it removes nothing
    if (rep.bytes > 0) {
      try {
        const head = readHeadOf(ORDERS_LOG, rep.bytes, true);
        if (head.length === rep.bytes && headSum(head, rep.bytes) === rep.sum) dropReportHead(rep.bytes);
        else log('sealed-orders: an ack named a head the pool\'s report no longer starts with: nothing removed');
      } catch (e) { if (!e || e.code !== 'ENOENT') log('sealed-orders: the reported head was not removed: ' + e.message); }
    }
    if (rep.droppedTotal > 0) { try { const d = readDropped(); if (rep.droppedTotal > d.acked) writeDropped({ total: d.total, acked: Math.min(d.total, rep.droppedTotal) }); } catch (e) { log('sealed-orders: the dropped watermark was not raised: ' + e.message); } }
  },
};
sealedOrders.load();
const pipeSessions = {
  _tails: new Map(), // mux → Map(chan → {sid, pos, timer, fd})
  _paths(sid) {
    if (!/^[\w-]+$/.test(sid)) throw new Error('bad sid');
    return {
      out: path.join(SESS_DIR, sid + '.out'),
      fifo: path.join(SESS_DIR, sid + '.in'),
      meta: path.join(SESS_DIR, sid + '.json'),
      err: path.join(SESS_DIR, sid + '.err'),
    };
  },
  // B-a89e: the record and the end mark have ONE writer (session-record.js), which a full disk never makes throw and which keeps what the
  // disk did not take. `_meta` = the record, null where there is none OR it cannot be read: who would START something asks `_known`
  _recs: null, get _rec() { return (this._recs ||= SREC.sessionRecords({ fs, paths: (sid) => this._paths(sid), log })); },
  _meta(sid) { try { return this._rec.read(sid).rec; } catch { return null; } },
  /** what is known of `sid`'s program, for a start or a way back into it: its record, or null (nobody ever started one). A record that says nothing
   *  (cut by a disk that was full, or a start that was never told): the END MARK in its output says that it ended, and how. No mark either: NOT
   *  KNOWN, thrown by name: it may run, nothing is started beside it */
  _known(sid) {
    const r = this._rec.read(sid); if (r.state === 'none') return null;
    if (r.rec && r.rec.childPid) return r.rec;
    if (r.rec && r.rec.exited !== undefined) return r.rec;   // a start that never happened, told
    if (r.errno) throw new Error(`the record of this conversation's program could not be read just now (${r.code}): nothing was started`);   // …the next try reads it (a full table of handles is no torn record)
    const mark = this._rec.marked(sid);
    if (mark) { const rec = { ...(r.rec || {}), exited: mark.code, ...(mark.signal ? { exitSignal: mark.signal } : {}), exitedAt: Date.now(), byMark: true }; this._rec.end(sid, mark, rec); return rec; }   // (over itself, synced, before the record: an earlier agent's sync of it may have been refused)
    throw Object.assign(new Error(`the record of this conversation's program on this machine cannot be read (${r.code || 'its start was never told'}): it may still run, and nothing was started`), { code: 'record-unread' });
  },
  /** its program is gone and nothing told its end: by the mark in its output where the record alone is late, else as a crash (never silently started again: B-0343) */
  _endFound(sid, m) {
    const mark = this._rec.marked(sid), exited = mark ? mark.code : 143;
    const rec = { ...m, exited, ...(mark && mark.signal ? { exitSignal: mark.signal } : {}), ...(mark ? { exitedAt: Date.now(), byMark: true } : { crashed: true }) };
    this._rec.end(sid, mark || { type: '_remote_exit', code: 143, crashed: true }, rec);
    this._feeds.get(sid)?.end();   // B-4f35
    return exited;
  },
  _own: new Set(), // pids WE spawned this incarnation (have a real exit waiter)
  _adoptWatch: new Map(), // sid → liveness poll timer for adopted children
  // B-0bd4 U0: what the looks at ONE meta object found — the pid answered (kill 0) / the birth read at the signal — so a refused kill
  // says WHY without a second read; kept beside the object, never written into its file
  _answered: new WeakSet(), _birthRead: new WeakMap(),
  // B-0bd4 U1 cure (主开发 r6991, K3 in the agent itself): a recorded birth is judged by the ONE judge, never by equality — an
  // earlier release's 'p' text is read again that release's way (equal = ours; differing = unknown: never dead, never another
  // process). → 'same' | 'zombie' | 'gone' | 'pid-recycled' | 'unknown' | 'unknown-identity'. A Windows birth ('w') keeps U0's
  // one read of the process's own creation time (no read = unknown)
  _birthVerdict(m, seen) {   // r7364: `seen` (optional) is told when an earlier-form start was READ and DIFFERS (seen.differs)
    if (!(m && m.childPid > 1 && m.startTime)) return 'unknown-identity';
    if (String(m.startTime)[0] === 'w') { const b = PI.birthToken(m.childPid); return !b ? 'unknown' : b === m.startTime ? 'same' : 'pid-recycled'; }
    return PI.tokenVerdict(m.childPid, m.startTime, '', seen ? { seen } : undefined);
  },
  _childProven(m, given) { // the identity a signal needs: the start token recorded at spawn, the SAME process now (B-1cc6)
    // B-0bd4 U0: the BIRTH road — on Windows one read of the process's own creation time; elsewhere the one judge (U1 cure)
    if (!(m && m.childPid > 1 && m.startTime)) return false;
    // B-0bd4 U1 follow (主开发 r7364): a verdict judged a moment ago at the SAME press is handed in — one judge a Terminate, not two;
    // none handed in (the second step 2.5 s later, every other caller) = read now
    const v = given !== undefined ? given : this._birthVerdict(m);
    this._birthRead.set(m, v);
    return v === 'same' || v === 'zombie';
  },
  _childAlive(m, seen) {   // r7364: `seen` (optional) keeps the verdict judged here (seen.v) for the proof at the same press
    if (!m || !m.childPid) return false;
    try { process.kill(m.childPid, 0); } catch { return false; }
    if (!m.startTime && PI.hasEnded(m.childPid)) return false;   // r19368: with no birth to judge by, the number was all: one that has ended and that nobody collects was a program that runs, for good (with a birth the judge says «zombie»)
    this._answered.add(m);
    // identity check (pid reuse): prefer the exec-proof start time recorded at
    // spawn — see pidStartTime. The old argv0-vs-cmdline substring check is
    // kept only for legacy metas, widened to the known agent CLIs a shell
    // wrapper exec's into (`sh -lc '… exec env … claude'` leaves no 'sh').
    // B-0bd4 U0: a Windows birth ('w') is read ONLY at a spawn and at a signal (one powershell is half a second): this liveness
    // check — polled by the adopt watcher, the sweep, the listing — is the pid's own (kill 0 above); a signal proves the birth
    if (String(m.startTime || '')[0] === 'w') return true;
    if (m.startTime) {   // B-0bd4 U1 cure (r6991): the one judge — 'unknown' (its pid answers, its birth not comparable now) is ALIVE
      const v = this._birthVerdict(m, seen);
      if (seen) seen.v = v;
      if (v === 'same' || v === 'zombie' || v === 'unknown') return true;
      if (v === 'gone' || v === 'pid-recycled') return false;
    }
    const c = pidCmdline(m.childPid);
    if (c === '') return true; // cannot verify (no /proc, ps failed) — assume
    const argv0 = path.basename(String((m.cmd && m.cmd[0]) || ''));
    if (argv0 && c.includes(argv0)) return true;
    return /(^|[/\s])(claude|codex)(\s|$)/.test(c);
  },
  // Adopted child (spawned by a PREVIOUS daemon incarnation — upgrade re-exec,
  // crash): stamp the exec-proof identity onto a legacy meta, and poll
  // liveness — we cannot wait() a process that isn't our child, so without
  // this no exit sentinel is ever written and the wrapper streams a dead
  // session forever (keeper parity: vibespace-remote-keeper does the same).
  _adopt(sid, m) {
    // B-0bd4 U2 (主开发 r6855): a record with no birth is adopted AS IT IS — nothing is minted, whether its spawn said the birth unread
    // or an older agent wrote none (a start read NOW names whatever holds that pid now, never the process recorded): it is watched for
    // its end and never signalled (_childProven reads the recorded birth alone)
    if (this._own.has(m.childPid) || this._adoptWatch.has(sid)) return;
    const t = setInterval(() => {
      const cur = this._meta(sid);
      if (!cur || cur.exited !== undefined) { clearInterval(t); this._adoptWatch.delete(sid); return; }
      const seen = {}; if (this._childAlive(cur, seen) && seen.v !== 'zombie') return;   // B-4f35: one that has ended and whose parent does not collect it is over: writeStdin answers so, and its last line must come
      // the exit code of a non-child is unknowable — report a plain end
      this._rec.end(sid, { type: '_remote_exit', code: 0, adopted: true }, { ...cur, exited: 0, exitedAt: Date.now(), adopted: true });
      this._feeds.get(sid)?.end();   // B-4f35: as at the end of a child of its own, below
      clearInterval(t); this._adoptWatch.delete(sid);
    }, 4000);
    if (t.unref) t.unref();
    this._adoptWatch.set(sid, t);
  },
  stat(sid) {
    if (this._starting.has(sid)) throw new Error('its start is on its way: ' + sid);
    const m = this._known(sid);
    if (!m) throw new Error('no such pipe session: ' + sid);
    return { pid: m.childPid, exited: m.exited, alive: this._childAlive(m) };
  },
  /** → what stands, at once; a START is a promise: its program begins once its record is on the disk (`stands()`: whether the link and the channel of the one
   *  who asked are still there) */
  open({ sid, cmd, args, cwd, env }, stands = () => true) {
    const P2 = this._paths(sid), before = this._starting.get(sid);
    // one start at a time of one conversation: what came of it is read then. A stop meanwhile is for all who wait for it, not for the first alone
    if (before) return before.over.then(() => { if (before.ended) throw new Error('ended before it began: nothing was started'); return this.open({ sid, cmd, args, cwd, env }, stands); });
    const m = this._known(sid);
    if (m && m.exited === undefined && (this._own.has(m.childPid) || this._childAlive(m))) { this._adopt(sid, m); return { pid: m.childPid, existing: true }; }   // (one of its own that is gone a moment ago: its exit is on its way here and tells its end, with its code)
    if (m && m.exited !== undefined) return { pid: m.childPid, existing: true, exited: m.exited }; // drain-only: sentinel in buffer (B-4f35: said, as an attach's answer says it: nothing is to be given to it)
    if (m) return { pid: m.childPid, existing: true, exited: this._endFound(sid, m) };   // crashed without a sentinel, or its end was told in its output alone (never silently respawn: B-0343)
    const st = { ran: false, ended: false }, going = this._begin({ sid, cmd, args, cwd, env, P2, st, stands });
    st.over = going.then(() => { }, () => { }).finally(() => { if (this._starting.get(sid) === st) this._starting.delete(sid); });
    this._starting.set(sid, st);
    return going;
  },
  _starting: new Map(),   // sid → a start whose record is on its way to the disk
  /** B-a89e: NO PROGRAM WITHOUT A RECORD («starting»; its number and birth are written behind, once it has them). A disk that takes no record takes no output either: no program starts, and the one who asked is told why. The
   *  loop does not stand for that disk (session-record.js), so between the ask and the start somebody may have ended the conversation, or gone */
  async _begin({ sid, cmd, args, cwd, env, P2, st, stands }) {
    const startedAt = Date.now(), OF_DISK = ['EROFS', 'EIO', 'EACCES', 'ESHORT'], NO_ROOM = ['ENOSPC', 'EDQUOT', 'EFBIG'];
    const refused = (e) => Object.assign(new Error(`${NO_ROOM.includes(e && e.code) ? 'the disk of this machine is full' : 'this machine\'s disk refused the record of a start'} (${(e && e.code) || 'error'}): nothing was started`), { code: 'no-room' });
    try { await fs.promises.mkdir(SESS_DIR, { recursive: true, mode: 0o700 }); await this._rec.must(sid, { starting: true, startedAt, cmd: [cmd, ...(args || [])] }); }
    catch (e) { throw refused(e); }
    try {
      if (st.ended) throw new Error('ended before it began: nothing was started');
      if (!stands()) throw new Error('who asked for it is gone: nothing was started');
      return this._start({ sid, cmd, args, cwd, env, P2, startedAt, st });
    } catch (e) {
      if (st.ran) throw e;
      this._rec.drop(sid); try { await fs.promises.unlink(P2.meta); } catch { /* its next try says that it does not know */ }   // no program came of it: none is recorded
      throw [...NO_ROOM, ...OF_DISK].includes(e && e.code) ? refused(e) : e;   // its pipe or its output found no room
    }
  },
  /** the agent leaves: a start that waits still has begun nothing, so its record goes with it (else the next agent says «may still run there» of nothing) */
  leave() {
    for (const [sid, st] of this._starting) if (!st.ran) { st.ended = true; for (const f of [this._paths(sid).meta, `${this._paths(sid).meta}.tmp`]) { try { fs.unlinkSync(f); } catch { /* it had not landed */ } } }
    this._rec.flush();
  },
  /** what comes on a channel before the start it waits for is answered keeps its place: held here (one link window at the most: nothing of it is given back),
   *  handed on once the conversation is open. → { gone(): the channel was closed meanwhile · done(attach) } */
  _early: new Map(),   // mux → Map(chan → { held: [], closed })
  earlyOf(mux, chan) {
    let of = this._early.get(mux); if (!of) { of = new Map(); this._early.set(mux, of); } const w = { held: [], closed: false }; of.set(chan, w);
    return { gone: () => w.closed, done: (attach) => {
      of.delete(chan); if (!of.size && this._early.get(mux) === of) this._early.delete(mux);
      let e = null; if (attach && !w.closed) { try { attach(); } catch (x) { e = x; } }
      for (const b of w.held) if (!attach || e || w.closed || !this.writeStdin(mux, chan, b)) mux.credit(chan, b.length);
      if (e) throw e;
    } };
  },
  early(mux, chan, buf) { const w = this._early.get(mux)?.get(chan); if (!w) return false; if (buf) w.held.push(buf); else w.closed = true; return true; },
  _start({ sid, cmd, args, cwd, env, P2, startedAt, st }) {
    // fresh spawn: setsid-detached, stdout→file fd, stdin←O_RDWR fifo
    this._feeds.get(sid)?.end(); this._inputs.drop(sid);   // B-4f35: what still waited was another program's; B-4816: and so was what is counted
    try { fs.unlinkSync(P2.fifo); } catch { }
    const mk = require('child_process').spawnSync('mkfifo', ['-m', '600', P2.fifo], { env: { PATH: process.env.PATH, LC_ALL: 'C' } });   // (its words are read below)
    if (mk.status !== 0) throw Object.assign(new Error('mkfifo unavailable'), /No space left|quota exceeded/i.test(String(mk.stderr || '')) ? { code: 'ENOSPC' } : {});
    const outFd = fs.openSync(P2.out, 'a');
    let errFd = null, inFd = null;
    try { errFd = fs.openSync(P2.err, 'a'); inFd = fs.openSync(P2.fifo, 'r+'); }
    catch (e) { for (const fd of [outFd, errFd]) { if (fd !== null) { try { fs.closeSync(fd); } catch (x) { log(`pipe-session ${sid}: its output did not close (${(x && x.code) || 'error'})`); } } } throw e; }   // B-a89e: a start is tried on for as long as the disk is full: no handle a try
    // CWD FALLBACK (B-0d70, real owner report — the #1 dial-chat-blank
    // cause): the server ships a cwd defaulted to ITS OWN os.homedir()
    // (/home/<user> on the pod), which does not exist on the device (Mac =
    // /Users/<user>). child_process.spawn with a nonexistent cwd emits an
    // ASYNC 'error' event, and with no listener that used to CRASH THE WHOLE
    // DAEMON → every session went blank. Resolve to a real dir here and never
    // let a bad cmd/cwd take the daemon down.
    let useCwd = process.env.HOME;
    try { if (cwd && fs.statSync(cwd).isDirectory()) useCwd = cwd; } catch { }
    const child = require('child_process').spawn(cmd, args || [], {
      detached: true, stdio: [inFd, outFd, errFd], windowsHide: true,
      cwd: useCwd, env: spawnEnv(env),
    }); st.ran = true;
    // a spawn failure (ENOENT cmd, EACCES, EMFILE etc.) arrives async — WITHOUT this
    // listener it is an uncaught 'error' that kills the daemon. Turn it into
    // the normal exit sentinel so the wrapper finalizes instead of hanging.
    // B-147f: and it comes FIRST — the meta write below opens a file on the very table that failed the start (a full table):
    // it threw before the listener was attached, and the queued error then ended the daemon
    // its end in node's OWN words (the error's message), written ONCE (a full table can refuse the write too: the writer tries again)
    let endSaid = false;
    const sayEnd = (why) => {
      if (endSaid) return; endSaid = true;
      this._rec.end(sid, { type: '_remote_exit', code: 127, spawnError: why }, { ...(this._meta(sid) || {}), exited: 127, exitedAt: Date.now() });
    };
    child.on('error', (e) => { sayEnd(String(e && e.message || e)); log(`pipe-session ${sid} spawn error: ${e && e.message}`); });
    child.unref();
    if (!Number.isInteger(child.pid) || child.pid <= 0) {   // the start never happened: nothing to own; its handles closed (the listener above says its end)
      for (const fd of [inFd, outFd, errFd]) { try { fs.closeSync(fd); } catch { } }
      return { pid: null, existing: false };
    }
    this._own.add(child.pid);
    // B-0bd4 U0: its BIRTH by the one road (Windows: its creation time). U1: a birth the kernel could not give NOW is SAID in the record
    // (birth: 'unread' beside an empty startTime: never signalled, never guessed later)
    const born = PI.birthOf(child.pid);
    this._rec.write(sid, { childPid: child.pid, startedAt, cmd: [cmd, ...(args || [])], startTime: born.token, ...(born.unread ? { birth: 'unread' } : {}) });
    // we CAN wait on our own detached child — write the real exit sentinel
    // (code, signal) — B-3052 r2: a killed CLI is `code null` + the signal;
    // `code ?? 0` stays the exit every reader acts on, `signal` is ADDED so the
    // wrapper's record (and the server's exit line) can name the kill.
    child.on('exit', (code, signal) => {
      this._own.delete(child.pid);
      this._rec.end(sid, { type: '_remote_exit', code: code ?? 0, ...(signal ? { signal } : {}) }, { ...(this._meta(sid) || {}), exited: code ?? 0, ...(signal ? { exitSignal: signal } : {}), exitedAt: Date.now() });   // B-a89e: it stood here in place and in no try, and a full disk ended this whole agent with it
      this._feeds.get(sid)?.end();   // B-4f35: nothing waits for a program that is over (one it left behind may hold its pipe open)
    });
    fs.closeSync(outFd); fs.closeSync(errFd); fs.closeSync(inFd); // child holds its own copies (B-147f, ALSO CURED: the fifo's too — its own stdin is O_RDWR, so it never reads EOF; each write opens its own; one handle leaked a start)
    log(`pipe-session ${sid} spawned pid=${child.pid}`);
    return { pid: child.pid, existing: false };
  },
  /** ROW B-4816: an attach opens, and may name itself and ask for the ones before it (src/agentd/attach-roads.js inputRows) → { row, said }. The way to
   *  tell it of a later loss is its own channel, as long as that one stands */
  inputOf(msg, mux) {
    const { sid, chan } = msg, o = this._inputs.open(sid, msg.input, (r) => { if (this._tails.get(mux)?.get(chan)?.input === o.row) mux.control({ op: 'earlier-input-lost', chan, sid, ...r }); });
    return o;
  },
  attach(sid, chan, mux, offset, input = null) {
    const P2 = this._paths(sid), m = this._meta(sid);
    if (m && m.childPid && m.exited === undefined) this._adopt(sid, m);   // B-4f35: a way back into a program an EARLIER agent started asks for no start, so nobody watched it here: its end was never said, and what was sent to it afterwards had no answer
    // B-beaf: the tail under credit (src/agentd/attach-roads.js fileTail → heldPump) — a held link stops the reading until the
    // channel is writable again (pipeSessions.writable), one window + one chunk queued at most; the timer's pass reads nothing
    // while held; the wake reads only a HELD tail (the mux says writable after every flushed send)
    const tail = AR.fileTail({ file: P2.out, offset, fs, send: (b) => mux.data(chan, b) });
    // B-a89e: an end mark that the disk does not take is said on the channel itself, behind the last byte of the output: the chat hears the end now, not when there is room
    const pass = () => {
      tail.pass(); const mark = tail.held ? null : this._rec.owedMark(sid); if (!mark) return;
      let size = 0; try { size = fs.statSync(P2.out).size; } catch { /* no output */ }
      if (tail.pos >= size) { clearInterval(timer); mux.data(chan, Buffer.from('\n' + JSON.stringify(mark) + '\n')); }
    };
    const timer = setInterval(pass, 150);
    tail.pass();
    let tails = this._tails.get(mux);
    if (!tails) { tails = new Map(); this._tails.set(mux, tails); }
    tails.set(chan, { sid, timer, input, get fd() { return tail.fd; }, wake: tail.wake, close: tail.close });
  },
  /** B-beaf: the channel's queue drained — a held pump reads again. */
  writable(mux, chan) { const t = this._tails.get(mux)?.get(chan); if (t && t.wake) t.wake(); },
  /** B-beaf (3): the hub is done with THIS channel (its attach client left: a CLOSE frame) — its tail ends at once, not at the
   *  link's death. The session itself lives on (the daemon owns it; a reattach comes with an offset). → whether one ended. */
  detach(mux, chan) {
    const tails = this._tails.get(mux), t = tails && tails.get(chan);
    if (!t) return false;
    clearInterval(t.timer); t.close();
    tails.delete(chan);
    try { mux.forget(chan); } catch { }   // what it still queued for the gone consumer goes too
    return true;
  },
  _inputs: AR.inputRows(),   // B-4816: how much of each attach's input arrived here, by its name (this agent's memory: one started later knows none)
  _feeds: new Map(),   // sid → what waits for a program that has not read yet (src/agentd/attach-roads.js inputFeed); no row = nothing waits, and its pipe ends with a whole line
  /** One frame of a conversation's input → is this channel a conversation's. ROW B-4f35: nothing here waits for the program, and what it did not
   *  take is never answered as taken. The channel is given back what the program's pipe took, as it takes it. A program that is OVER is
   *  written nothing: its own last line says it, and what came for it is given back at once, so the channel can still end. One that LIVES and can
   *  be handed nothing more: no credit. Both are told in one word on the link with how many bytes of this channel it did take (`input-lost`, `over`
   *  for a program that is; a hub or an attach that does not know the word passes it by). From that word on nothing of this channel is handed on: it would stand behind a hole.
   *  A frame refused at the feed's bound is that word too, said once what THIS channel had waiting before it has gone: the count is whole then.
   *  ROW B-4816: `t.input` = the row of an attach that has a name. Once a later attach has asked for it, nothing more of this channel is anybody's: read,
   *  given back, dropped. What the program will never take of it is said to the one that asked */
  writeStdin(mux, chan, buf) {
    const t = this._tails.get(mux)?.get(chan);
    if (!t) return false;
    const { sid } = t, mine = () => this._tails.get(mux)?.get(chan) === t, back = (n) => { if (n && mine()) mux.credit(chan, n); };
    const row = t.input;
    if (row && row.closed) { back(buf.length); return true; }
    const say = (code, over) => {
      t.lost = over ? 'over' : 'lives';
      if (row && code !== 'input-full') this._inputs.lost(row, over ? 'over' : code);   // …`input-full`: what was refused never arrived, and what arrived goes on
      log(`pipe-session ${sid}: its input did not arrive (${code})${over ? ': its program is over' : ' while its program lives'}`);
      if (mine()) mux.control({ op: 'input-lost', chan, sid, code, taken: t.taken || 0, ...(over ? { over: true } : {}) });
      if (over) { back(t.owed); t.owed = 0; }
    };
    const keep = (n) => { if (t.lost === 'over') back(n); else t.owed = (t.owed || 0) + n; };   // what is not given back: it is where the word says «over», so a side that still queues on this channel can end it; after the word of one that lives the hub leaves the channel
    if (t.lost || t.full) { keep(buf.length); return true; }
    if (!this._feeds.has(sid)) {
      if (this._meta(sid)?.exited !== undefined) { say('over', true); back(buf.length); return true; }
      this._feeds.set(sid, AR.inputFeed({ file: this._paths(sid).fifo, fs, idle: () => this._feeds.delete(sid), say: (words) => log(`pipe-session ${sid}: ${words}`) }));
    }
    t.waits = (t.waits || 0) + 1;
    if (row) row.arrived += buf.length;
    this._feeds.get(sid).put(buf, (code, n = 0) => {
      t.waits--;
      if (!t.lost) {
        t.taken = (t.taken || 0) + (code ? n : buf.length);
        if (row) this._inputs.took(row, t.taken);
        if (code === 'input-full') { t.full = true; if (row) row.arrived -= buf.length; }   // refused where it stood: it never arrived
        else if (code) { const m = this._meta(sid); say(code, !!m && (m.exited !== undefined || ['gone', 'zombie', 'pid-recycled'].includes(this._birthVerdict(m)))); }   // judged once a channel: a Mac runs one `ps` for it
        if (t.full && !t.lost && !t.waits) say('input-full', false);
      }
      if (code) keep(buf.length); else back(buf.length);
    }, t);
    return true;
  },
  detachAll(mux) {
    const tails = this._tails.get(mux);
    if (!tails) return;
    for (const t of tails.values()) { clearInterval(t.timer); t.close(); }
    this._tails.delete(mux);
  },
  // → { ok, why?, pid? } (B-0bd4 U0: the hub that asks with an id is TOLD — a refused kill is said where the person pressed). why:
  // 'no-session' / 'gone' (nothing of it runs) · 'recycled' (that pid is another process now) · 'unprovable' (its record holds no
  // birth: never signalled) · 'unread' (its birth could not be read now: it may run on)
  kill(sid) {
    const m = this._meta(sid);
    const going = this._starting.get(sid); if (going && !going.ran) { going.ended = true; return { ok: true }; }   // its program has not begun, and will not
    if (!m || (!m.childPid && m.exited === undefined)) return { ok: false, why: this._rec.read(sid).state === 'none' ? 'no-session' : 'unread' };   // B-a89e: a record that says nothing is no proof that nothing runs
    let out = { ok: false, why: 'gone' };
    // B-0bd4 U0: the pid ANSWERS (kill 0 — even where the legacy cmdline rung says «not ours»): then its birth alone decides, and a
    // refusal is never answered «gone» while that pid lives
    const seen = {};   // r7364: the liveness look's verdict IS the proof at this press (the SIGTERM follows in the same turn)
    if (this._childAlive(m, seen) || this._answered.has(m)) {
      // B-1cc6: _childAlive may answer from a legacy cmdline match or "cannot verify — assume"; a SIGNAL needs the
      // spawn-recorded start token to match NOW. A meta without one (an older daemon wrote it) is reported, never killed.
      if (!this._childProven(m, seen.v)) {
        const b = this._birthRead.get(m);
        log('kill ' + sid + ': pid ' + m.childPid + ' — ' + (b === 'gone' ? 'gone between its two looks' : PI.UNPROVABLE) + ' — not signalled');
        // U1 cure: only the judge's «another process» is «recycled»; r7364: a process GONE between the two looks is «gone» (the hub's
        // outcome table: stopped), and a start READ in the earlier form that DIFFERS rides as `differs` beside «unread» (an older hub,
        // whose refusals are unprovable / unread, still refuses; a newer one says that the start differs)
        out = { ok: false, why: !m.startTime ? 'unprovable' : b === 'pid-recycled' ? 'recycled' : b === 'gone' ? 'gone' : 'unread', ...(b === 'unknown' && seen.differs ? { differs: true } : {}), pid: m.childPid };
      }
      else {
        try { process.kill(m.childPid, 'SIGTERM'); out = { ok: true }; } catch { out = { ok: false, why: 'gone' }; }
        // the second step only while that pid still lives (its liveness first: no second birth read for a process already gone)
        setTimeout(() => { try { let up = false; try { process.kill(m.childPid, 0); up = true; } catch { } if (!up) return; if (this._childProven(m)) process.kill(m.childPid, 'SIGKILL'); } catch { } }, 2500);
      }
    }
    // File GC once the child is really gone (the exit waiter/adopt watcher has
    // written the sentinel by then; a kill comes from a server TERMINATE, whose
    // local pipeline dies too — nothing drains these files afterwards). A
    // still-alive child leaves the files for the age sweep (never race a
    // survivor — invariant #1).
    const t = setTimeout(() => { try { const cur = this._meta(sid); if (cur && !this._childAlive(cur)) this._gcFiles(sid); } catch { } }, 15000);
    if (t.unref) t.unref();
    return out;
  },
  _gcFiles(sid) {
    this._feeds.get(sid)?.end(); this._inputs.drop(sid); this._rec.drop(sid);   // B-4f35, B-4816, B-a89e
    const P2 = this._paths(sid);
    for (const f of [P2.out, P2.err, P2.fifo, P2.meta]) { try { fs.unlinkSync(f); } catch { } }
    const w = this._adoptWatch.get(sid);
    if (w) { clearInterval(w); this._adoptWatch.delete(sid); }
  },
  // Keeper-parity age sweep (audit #50 — the registry had NO GC of any kind:
  // .out buffers are a full transcript copy, kill() left all four files, and
  // nothing ever reclaimed pod-recreation orphans). Mirrors the keeper's 7d
  // semantics: only sessions whose child is DEAD and untouched >7d are swept —
  // a live child is NEVER touched (invariant #1), however abandoned it looks.
  sweep() {
    const cutoff = Date.now() - 7 * 86400000;
    let names;
    try { names = fs.readdirSync(SESS_DIR); } catch { return; }
    const known = new Set();
    for (const fn of names) {
      if (!fn.endsWith('.json')) continue;
      const sid = fn.slice(0, -5);
      known.add(sid);
      const m = this._meta(sid);
      if (!m || (!m.childPid && m.exited === undefined) || this._childAlive(m)) continue;   // B-a89e: a start that was never told may run: its record is all that keeps a second one from beside it
      let mt = 0;
      try { mt = fs.statSync(path.join(SESS_DIR, fn)).mtimeMs; } catch { }
      // newest signal wins: a recently-ended session stays drainable/attachable
      if (Math.max(m.exitedAt || 0, m.startedAt || 0, mt) > cutoff) continue;
      this._gcFiles(sid);
      log('swept dead pipe session ' + sid + ' (>7d)');
    }
    // stray .out/.err/.in whose meta is already gone (interrupted spawns)
    for (const fn of names) {
      const s = fn.match(/^(.+)\.(out|err|in)$/);
      if (!s || known.has(s[1])) continue;
      try {
        const st = fs.statSync(path.join(SESS_DIR, fn));
        if (st.mtimeMs > cutoff) continue;
        fs.unlinkSync(path.join(SESS_DIR, fn));
      } catch { }
    }
  },
};
// B-e7c0 (paired machine): the merged settings files (state/settings/<sid>.settings) — gone once their conversation ENDED by this
// agent's own records (its pipe session not alive, or the keeper's meta says exited), or past SETTINGS_KEEP_MS (7 days)
const SETTINGS_DIR = path.join(STATE, 'settings');
// (its conversation's state by this agent's OWN records: 'ended' | 'alive' | 'unknown' — the keeper's meta read off the loop)
const mergedState = async (sid) => {
  const pm = pipeSessions._meta(sid);
  if (pm && !pm.childPid && pm.exited === undefined) return 'unknown';   // B-a89e: a start whose program has not begun, or was never told
  if (pm) return pm.exited !== undefined || !pipeSessions._childAlive(pm) ? 'ended' : 'alive';
  try {
    const km = JSON.parse(await fs.promises.readFile(path.join(process.env.VIBESPACE_KEEPER_DIR || path.join(os.homedir(), '.vibespace', 'run'), sid + '.json'), 'utf8'));
    if (!km || typeof km !== 'object') return 'unknown';
    if (km.exited !== undefined) return 'ended';
    // alive only while its keeper IS alive (its recorded birth); a keeper that died without writing «exited» (a kill, a reboot) is unknown — aged out
    // B-0bd4 U1 cure (r6991): by the one judge — a keeper the release started ('p') is alive when its text read the release's way is equal
    return Number(km.keeperPid) > 1 && km.keeperStart && PI.tokenVerdict(Number(km.keeperPid), String(km.keeperStart), '') === 'same' ? 'alive' : 'unknown';
  } catch { return 'unknown'; }
};
const sweepSettings = () => { machineProbes.sweepMergedSettings(SETTINGS_DIR, { stateOf: mergedState }).catch(() => { }); };
process.on('exit', () => { try { pipeSessions.leave(); } catch { } });   // B-a89e: what the disk had not taken is offered once more; a start that waits is no program
const _pipeSweep = setInterval(() => { try { pipeSessions.sweep(); } catch { } sweepSettings(); }, 3600000);
if (_pipeSweep.unref) _pipeSweep.unref();
setTimeout(() => { try { pipeSessions.sweep(); } catch { } sweepSettings(); }, 30000); // boot pass, off the startup hot path

// ── M5+: REVERSE TCP FORWARD registry ("互挂云盘" tunnel — the NAT-traversal
// primitive). The server registers a listener; we bind 127.0.0.1:<port> on
// THIS device and push every accepted connection back over the mux as a new
// byte channel (chan ids from 0x40000000 up — never collides with the
// server-allocated 2..N space). The listener OUTLIVES link drops: on mux
// death it is disowned (accepts fail fast) and the reconnecting server
// re-owns it with the SAME port, so a remote rclone mount pointing at the
// port heals without remounting. Loopback bind only — never a general proxy.
const reverseListeners = new Map(); // port → { server, owner: mux|null, disownedAt?: ms }
const PUSH_CHAN0 = 0x40000000;
let pushChanSeq = PUSH_CHAN0;

/** a tunnel's socket on this machine and its channel (主开发 r15990 A: src/agentd/tunnel-end.js, the hub's own door runs the same). It stays in
 *  the link's map as long as its channel lives: the link's death ends it, but for one that is only given the rest of what the hub sent whole */
function tunnelSocket(mux, chans, chan, t) {
  t._vsTunnel = tunnelEnd(mux, chan, t, () => { chans.delete(chan); try { mux.control({ op: 'tcp-close', chan }); } catch { } });
  chans.set(chan, t);
}

/** «Connect me to the picture of this app»: the hub names the APP, and where its picture listens is read from this machine's own record
 *  (src/desktop-serve.js pictureAt) — a path that came over the link would let a hub ask for any socket of this user's. The ends are
 *  tcp-connect's own: one `tcp-open`, with the reason where it failed; the channel ends with the socket. While the app is looked for (the
 *  keeper may still be taking its apps over) a mark holds the channel: a hub that gave up meanwhile, or a link that went, gets no socket. */
async function connectPicture(mux, msg, chans) {
  let left = false; const mark = { _vsTunnel: { take() { }, writable() { }, left() { left = true; } } }, chan = msg.chan;
  chans.set(chan, mark);
  const answer = (error) => { try { mux.control({ op: 'tcp-open', id: msg.id, chan: msg.chan, ...(error ? { error } : {}) }); } catch { /* the link is gone */ } };
  try {
    const at = (await desktopServe()).pictureAt(msg.picture);
    if (left || mux._dead) return;   // nobody would ever end this socket
    if (!at) { chans.delete(chan); answer('no picture of that app is open on this machine'); return; }
    const t = net.connect(SOCKP.netOf(at));
    t.setNoDelay(true);
    t.on('connect', () => answer(null));
    tunnelSocket(mux, chans, chan, t);
    t.on('error', (e) => answer(e.message));   // its 'close' follows, and ends the channel
  } catch (e) { if (chans.get(chan) === mark) chans.delete(chan); answer(String((e && e.message) || e)); }
}

// Reap listeners that were DISOWNED (link dropped) and never re-owned within a
// grace window — covers the mount-removed-while-device-offline case where the
// server never gets to send tcp-unlisten (review finding). A legitimate drop
// re-owns within seconds on reconnect, so 10min is safely past that.
const REVERSE_REAP_MS = 10 * 60 * 1000;
const _reverseReaper = setInterval(() => {
  const now = Date.now();
  for (const [port, L] of reverseListeners) {
    if (L.owner && L.owner._dead) { L.owner = null; L.disownedAt = now; }   // a dead link owns nothing (reapFolders says how one comes to)
    if (L.owner || !L.disownedAt) continue;
    if (now - L.disownedAt < REVERSE_REAP_MS) continue;
    try { L.server.close(); } catch { }
    reverseListeners.delete(port);
    log('reaped stale reverse listener on ' + port + ' (disowned >10min)');
  }
  reapFolders(now);
}, 60000);
if (_reverseReaper.unref) _reverseReaper.unref();
function reverseListen(mux, msg) {
  const want = Number(msg.port) || 0;
  const existing = want ? reverseListeners.get(want) : null;
  if (existing) { existing.owner = mux; existing.disownedAt = null; mux.control({ op: 'listen-open', id: msg.id, port: want }); return; }
  const srv = net.createServer((tsock) => { // nagle: ok — a reverse tunnel (a session's dial-back, a mount), never a picture
    const L = reverseListeners.get(srv._vsPort);
    const owner = L && L.owner;
    if (!owner || owner._dead) { tsock.destroy(); return; }
    const chan = pushChanSeq++;
    owner.control({ op: 'tcp-accept', port: srv._vsPort, chan }); // MUST precede any data frames
    tunnelSocket(owner, owner._tcpChans, chan, tsock);
    tsock.on('error', () => { });
  });
  srv.on('error', (e) => { try { mux.control({ op: 'listen-open', id: msg.id, error: e.message }); } catch { } });
  srv.listen(want, '127.0.0.1', () => {
    const port = srv.address().port;
    srv._vsPort = port;
    reverseListeners.set(port, { server: srv, owner: mux });
    log(`reverse-forward listening on 127.0.0.1:${port}`);
    mux.control({ op: 'listen-open', id: msg.id, port });
  });
}

// ── device-folder-mount: a minimal read-only WEBDAV server on the device's
// 127.0.0.1 that the server rclone-`webdav`-mounts (over tcp-connect). WebDAV
// (not the plain-`http` backend) is deliberate: rclone's http backend requests
// a fixed 128MB range on every read and then stalls ~6s waiting on the
// keep-alive connection after a clamped 206; the webdav backend requests sane
// ranges and reads cleanly. Verbs: OPTIONS / PROPFIND (Depth 0/1) / HEAD / GET
// (Range). Zero deps — pure node http + fs + string XML (mirrors src/webdav.js).
const folderServers = new Map(); // port → { server, root, links, aloneAt }
// 主开发 r15982 (1): WHOSE A SERVED FOLDER IS. The links that use it hold it: the one that asked for it, and each that opens a connection to its
// port (a mount goes on by its old port over its hub's next link). With none left it waits as long as a reverse listener does, then it is
// closed: a hub that restarted asks a new one for each mount and knows nothing of the old, and a mount torn down because the link dropped
// cannot say so over it. A standing mount's hub looks at its folder every 90 s, so one in use is held again long before, as
// long as that hub is awake and reaches this machine
function holdFolder(port, mux) { const s = folderServers.get(port); if (s) { s.links.add(mux); s.aloneAt = null; } }
const leaveFolder = (s, mux, now) => { if (s.links.delete(mux) && !s.links.size) s.aloneAt = now; };
function leaveFolders(mux) { for (const s of folderServers.values()) leaveFolder(s, mux, Date.now()); }
/** A link this agent's heartbeat gave up is still read while its socket stands: what its hub had sent into a network that stood still comes later,
 *  and a `tcp-connect` among it would hold the folder for good, for a link's end is told once. So a dead link is let go at each look too */
function reapFolders(now) {
  for (const [port, s] of folderServers) {
    for (const mux of [...s.links]) if (mux._dead) leaveFolder(s, mux, now);
    if (s.aloneAt === null || now - s.aloneAt < REVERSE_REAP_MS) continue;
    try { s.server.close(); } catch { }
    folderServers.delete(port);
    log(`closed the folder server on ${port}: no link has held it for ${REVERSE_REAP_MS / 60000} min`);
  }
}
// 主开发 r15982: WHO MAY READ IT. The port stands on this machine's loopback, where every account and every page knocks. (1) A `Host` that is
// no loopback literal is refused on EVERY serve: a page may read a loopback port by a name of its own turned to 127.0.0.1 (a page that names
// the loopback itself passes this one: only (2) closes it). (2) A serve the
// hub gave a secret (32 random bytes, this memory's alone: never a log line, a record or an error's text) answers nobody without it. Both
// before a path is decoded or the disk is touched, each with an empty body
const FOLDER_HOST_RE = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const FOLDER_SECRET_RE = /^[A-Za-z0-9_-]{43}$/;
function folderRefusal(req, secret) {
  if (!FOLDER_HOST_RE.test(String(req.headers.host || ''))) return 403;
  if (secret === null) return 0;   // an older hub gave none: served as before, behind the Host rule
  return require('../pairing-token.js').sameToken((/^Bearer ([A-Za-z0-9_-]{1,200})$/i.exec(String(req.headers.authorization || '')) || [])[1] || '', secret) ? 0 : 401;
}
const NO_READ = { ENOENT: 404, ENOTDIR: 404, ELOOP: 404, EACCES: 403, EPERM: 403 };   // a file that was there when it was looked at, and does not open
const JUDGED = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);   // a judged path is free of links: it is opened as one
const FOLDER = JUDGED | (fs.constants.O_DIRECTORY || 0);   // …and a folder as a folder: a pipe that stands in its place would hold this agent until somebody writes into it
const REAL = process.platform === 'win32' ? 'utf8' : 'buffer';   // a real path is taken in bytes, for a name need not be UTF-8; in words on Windows, whose long paths are opened by words alone
const under = (dir, name) => (typeof dir === 'string' ? path.join(dir, name) : Buffer.concat([dir, Buffer.from(path.sep + name)]));
const standsIn = (at, dir) => { const b = Buffer.from(at), d = Buffer.from(dir), sep = Buffer.from(path.sep), pfx = d.subarray(-1).equals(sep) ? d : Buffer.concat([d, sep]); return b.equals(d) || b.subarray(0, pfx.length).equals(pfx); };
const OPEN_FILES = '/proc/self/fd';
const named = (fd) => fs.readlinkSync(`${OPEN_FILES}/${fd}`, 'buffer');   // an open file's own path, where the system says it
const servable = (st) => st.isFile() || st.isDirectory();   // 主开发 r16721: a pipe, a socket or a device has no file's bytes to hand out: in a share it is not there
const caseless = (p) => String(p).toLowerCase().normalize('NFC');
const _xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function _davHref(rel, isDir) {
  const parts = rel.split(path.sep).filter(Boolean).map(encodeURIComponent);
  let h = '/' + parts.join('/');
  if (isDir && !h.endsWith('/')) h += '/';
  return h || '/';
}
function _davEntry(href, name, st) {
  const isDir = st.isDirectory();
  return `<D:response><D:href>${_xmlEsc(href)}</D:href><D:propstat><D:prop>`
    + `<D:displayname>${_xmlEsc(name)}</D:displayname>`
    + `<D:resourcetype>${isDir ? '<D:collection/>' : ''}</D:resourcetype>`
    + `${isDir ? '' : `<D:getcontentlength>${st.size}</D:getcontentlength>`}`
    + `<D:getlastmodified>${new Date(st.mtimeMs).toUTCString()}</D:getlastmodified>`
    + `</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>`;
}
function serveFolder(mux, msg) {
  // strip a trailing slash — the confinement below uses `root + path.sep`, so a
  // root ending in '/' becomes a DOUBLE-slash prefix that no real subpath
  // matches → every file 403s (real userW Mac→VibeSpace pull bug)
  const asked = (String(msg.path || '').replace(/\/+$/, '')) || '/';
  const failed = (e) => mux.control({ op: 'serve-folder-result', id: msg.id, error: `${(e && e.code) || 'ENOTDIR'}: ${asked}` });   // the code, and the path as it was asked: never where that leads
  // 主开发 r15990 C: THE FOLDER ITSELF, the links on its own way followed ONCE, now. Every file below is held against it by its real path; held against the
  // path as it was asked, a share behind a link (a linked home, a Mac's /tmp) refused everything it was asked for. A real path is the SYSTEM's own
  // reply, here and below
  let root; try {
    const real = path.isAbsolute(asked) ? fs.realpathSync.native(asked, REAL) : ''; root = String(real);
    if (!Buffer.from(root).equals(Buffer.from(real))) { failed({ code: 'EILSEQ' }); return; }   // its name is no UTF-8: what is left of it in words may be another folder's
    if (!root || !fs.statSync(root).isDirectory()) { failed(null); return; }
    fs.opendirSync(root).closeSync();   // 主开发 r16721: a folder this agent's account may not open is a serve that fails: served, it was a mount with nothing in it
  } catch (e) { failed(e); return; }
  const secret = msg.secret === undefined || msg.secret === null ? null : msg.secret;
  if (secret !== null && !(typeof secret === 'string' && FOLDER_SECRET_RE.test(secret))) { mux.control({ op: 'serve-folder-result', id: msg.id, error: 'its secret is not one' }); return; }   // never served open instead
  const tells = process.platform !== 'win32' && fs.existsSync(OPEN_FILES);   // does this system say an open file's own path: decided here, once. Where it does, a look that fails is a refusal
  const http = require('http');
  const srv = http.createServer((req, res) => {
    const no = folderRefusal(req, secret);
    if (no) { res.writeHead(no, { 'Content-Length': 0, Connection: 'close' }); res.end(); return; }   // …and its connection ends: a refused caller's body is not read on
    let rel = '/';
    try { rel = decodeURIComponent(req.url.split('?')[0]).replace(/\/+$/, ''); } catch { }
    const abs = path.join(root, rel || '/');
    // confine within root. root='/' needs its own prefix — '/'+sep is '//' which no
    // real subpath starts with (every file of a '/' share 403'd)
    const rootPfx = root.endsWith(path.sep) ? root : root + path.sep;
    if (abs !== root && !abs.startsWith(rootPfx)) { res.writeHead(403); res.end(); return; }
    // → { at: its real path, st: what stands there } for what stands in the share, else null: 404 for all of that, wherever it leads and whether something
    // stands there or not. The real path is the system's own answer, and that answer is what is looked at, listed and opened: never the path as it was asked
    const inside = (p) => { try { const at = fs.realpathSync.native(p, REAL), st = standsIn(at, root) && fs.lstatSync(at); return st && servable(st) ? { at, st } : null; } catch { return null; } };
    const found = inside(abs);
    const relFromRoot = path.relative(root, abs);
    if (req.method === 'OPTIONS') {
      res.writeHead(200, { DAV: '1', Allow: 'OPTIONS, PROPFIND, HEAD, GET', 'MS-Author-Via': 'DAV', 'Content-Length': 0 });
      res.end(); return;
    }
    if (!found && ['PROPFIND', 'GET', 'HEAD'].includes(req.method)) { res.writeHead(404); res.end(); return; }
    if (req.method === 'PROPFIND') {
      const { at: file, st } = found;
      const depth = req.headers.depth === '0' ? 0 : 1;
      const out = [_davEntry(_davHref(relFromRoot, st.isDirectory()), path.basename(relFromRoot ? abs : asked) || '/', st)];
      if (depth === 1 && st.isDirectory()) {
        let names = []; try { names = fs.readdirSync(file); } catch { }   // names alone: asked for with their kinds, one entry that cannot be looked at takes the whole list with it on a file system that keeps no kinds
        for (const name of names) {
          try {
            const one = under(file, name); let cst = fs.lstatSync(one);
            if (cst.isSymbolicLink()) { const to = inside(one); if (!to) continue; cst = to.st; }   // a link that leads out of the share is not there when it is asked for: its target's kind, size and date are not told here either
            else if (!servable(cst)) continue;
            out.push(_davEntry(_davHref(path.join(relFromRoot, name), cst.isDirectory()), name, cst));
          } catch { }
        }
      }
      const body = `<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:">${out.join('')}</D:multistatus>`;
      res.writeHead(207, { 'Content-Type': 'application/xml; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
      res.end(body); return;
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      const { at: file, st } = found;
      if (st.isDirectory()) { res.writeHead(403); res.end(); return; } // clients list via PROPFIND
      const size = st.size;
      let start = 0, end = size - 1, code = 200;
      const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (range && (range[1] || range[2])) {
        if (range[1]) { start = parseInt(range[1], 10); if (range[2]) end = Math.min(parseInt(range[2], 10), size - 1); }
        else { start = Math.max(0, size - parseInt(range[2], 10)); } // suffix range
        if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return; }
        code = 206;
      }
      const h = { 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Last-Modified': new Date(st.mtimeMs).toUTCString() };
      if (code === 206) h['Content-Range'] = `bytes ${start}-${end}/${size}`;
      if (req.method === 'HEAD' || size === 0) { res.writeHead(code, h); res.end(); return; }   // an EMPTY file has no byte to read: a reader asked for bytes 0 to -1 throws, and a throw here ended this agent
      const refuse = (status) => { res.writeHead(status, { 'Content-Length': 0 }); res.end(); };
      // the open file's own path is held against the folder once more. A disk that ignores case says a name as it was looked up first: the folder's own path is
      // asked for the same way then, and counts where it is the served one but for its case
      const stillIn = (fd) => {
        if (!tells) return true;
        try {
          const at = named(fd); if (standsIn(at, root)) return true;
          const dir = fs.openSync(root, FOLDER); try { const own = named(dir); return caseless(own) === caseless(root) && standsIn(at, own); } finally { fs.closeSync(dir); }
        } catch { return false; }
      };
      const cut = () => { (res.socket || req.socket).destroy(); };   // a reply that still waits its turn on the connection holds no socket yet, and `res.destroy()` would end nothing: what waited before it ends with it
      let rs; try { rs = fs.createReadStream(file, { flags: JUDGED, start, end }); } catch { cut(); return; }   // …and so would any other end it refuses (a stated size past what a number holds exactly): the asker's connection ends, never this agent
      // 主开发 r15990 D: its head goes out once the file is OPEN, so one that cannot be opened is answered by a status, not by a connection that ends without a
      // word. And a file that is shorter by now than its head said: that connection ends, else the asker waits on it for the rest, or takes the next reply for it
      rs.on('error', (e) => { if (res.headersSent) { cut(); return; } refuse(NO_READ[e && e.code] || 500); });
      rs.once('end', () => { if (rs.bytesRead !== end - start + 1) cut(); });
      // 主开发 r15957: the one who asked left before the end — the file is closed with the reply (`pipe` only pauses its source: each request a
      // mount ended in the middle left one open until this agent ended). The socket is heard too: Node 22 says nothing to a reply that still waits its turn on it
      const left = () => rs.destroy();
      res.once('close', left); req.socket.once('close', left); rs.once('close', () => req.socket.removeListener('close', left));
      rs.once('open', (fd) => { if (!stillIn(fd)) { rs.destroy(); refuse(404); return; } res.writeHead(code, h); rs.pipe(res); }); return;
    }
    res.writeHead(405, { Allow: 'OPTIONS, PROPFIND, HEAD, GET' }); res.end();
  });
  srv.on('error', (e) => { try { failed(e); } catch { } });
  srv.listen(0, '127.0.0.1', () => {
    const port = srv.address().port;
    folderServers.set(port, { server: srv, root, links: new Set([mux]), aloneAt: null });
    log(`serve-folder (webdav) ${asked} on 127.0.0.1:${port}${secret === null ? ' (the hub gave it no secret)' : ''}`);
    mux.control({ op: 'serve-folder-result', id: msg.id, port, root: asked });
  });
}

// ── on-demand EGRESS: a minimal SOCKS5 server on the device's 127.0.0.1 that
// the server reaches via tcpForward (the port-forward shape). This is the ONE
// place the daemon connects to ARBITRARY hosts (tcp-connect stays loopback-
// only) — it's the agent's "use this machine's network for THIS request" exit.
// The server only asks for it when the machine is flagged as an exit (opt-in,
// server-side policy); the daemon trusts its hostToken-authed paired server.
// CONNECT only, no-auth; domain names resolve HERE (socks5h = DNS on the exit). The door itself: src/agentd/socks-door.js.
const socksServers = new Map(); // port → { server, owner: mux }
// lane machine-app-crop: the followed app windows (`window-track` with `watch`) — wid → { owner: mux, h, last, pinned }. A watch
// belongs to the link that asked it (its death stops it; the hub re-arms it); a pin it made is undone when it stops.
const windowWatches = new Map();
// lane stream-p1a-transport (design q-041 r2 §2 / §3 P1b): THE one input injector of this machine (src/input-inject.js —
// SendInput through a resident PowerShell on Windows; the Linux stub writes a file only when VIBESPACE_INPUT_STUB_FILE names
// one) and the WebRTC stream sessions that feed it (src/agentd/stream-host.js) — both made at their first use, so werift
// is never loaded by an agent that never streams
let inputInjector = null, streamHost = null, streamScreen = null, streamWindow = null;
const injectorOf = () => inputInjector || (inputInjector = require('./../input-inject.js').createInjector({ platform: process.platform, spawn: require('child_process').spawn, env: spawnEnv(), stubFile: process.env.VIBESPACE_INPUT_STUB_FILE || null, fs, log, mac: () => macHelperOf(), elevated: selfElevated, allow: readInputAllow, audit: appendInputAudit }));
// lane stream-p1b-screen (design q-041 r2 §2 采集/映射+编码): THE screen source — this machine's facts (`stream-facts`) and its
// ffmpeg pipelines (src/agentd/stream-screen.js); the HDR road's mapper is a worker of THIS bundle (the `stream-map` branch)
const streamMapWorker = () => new (require('worker_threads').Worker)(__filename, { workerData: { role: 'stream-map' } });
const streamScreenOf = () => streamScreen || (streamScreen = require('./stream-screen.js').createScreen({ platform: process.platform, spawn: require('child_process').spawn, execFile: require('child_process').execFile, env: spawnEnv(), fs, log, makeWorker: streamMapWorker }));
// lane stream-p3m-build: a Mac's screen source carries THE screen helper (src/agentd/stream-mac.js — its fixed path, version,
// build or the hub's prebuilt); the injector's input goes through the same helper. A Mac whose helper is INSTALLED gets the
// shipped version at boot (an agent upgrade that changed the helper rebuilds it then — never one that did not)
const macHelperOf = () => { const s = streamScreenOf(); return s && s.helper ? s.helper : null; };
if (process.platform === 'darwin') { const t = setTimeout(() => { try { const h = macHelperOf(); if (h && h.installed()) h.ensure().catch(() => { }); } catch { /* the next stream builds it */ } }, 20000); if (t.unref) t.unref(); }
// lane stream-relay-udp: the UDP leg also tries the host this daemon DIALS (dial.json — the hub's own addresses come in the
// offer), and on Windows the firewall fact names this node.exe (the page builds the owner's admin line from it)
const dialHostOf = () => { try { return [new URL(JSON.parse(fs.readFileSync(DIAL_FILE, 'utf8')).url).hostname]; } catch { return []; } };
// lane stream-p2w-build (design q-041 r3 §3 P2w): ONE application window as the stream (src/agentd/stream-window-source.js —
// the vibespace-wgc helper, built HERE by the machine's own C# compiler: at the first boot of a version (a changed helper
// source rebuilds; a child process, never the loop) and at first use); its ffmpeg + displays come from the screen's facts.
// int304 — ONE window door of both platforms: a Mac's screen source carries its windows too (its helper, ScreenCaptureKit —
// lane stream-p3m-build: `windows()` + a window id as `sourceId`); every other machine's come from the WGC source above
const streamWindowOf = () => streamWindow || (streamWindow = require('./stream-window-source.js').createWindowSource({ platform: process.platform, spawn: require('child_process').spawn, execFile: require('child_process').execFile, env: spawnEnv(), fs, log, screenFacts: () => streamScreenOf().facts(), makeWorker: streamMapWorker }));
if (process.platform === 'win32') { const t = setTimeout(() => { try { streamWindowOf().helper().catch(() => { }); } catch { /* the first use builds it */ } }, 20000); t.unref?.(); }
const windowsOf = () => { const sc = streamScreenOf(); return typeof sc.windows === 'function' ? sc : streamWindowOf(); };
// lane mac-window-list-helper: a Mac's window look (window-track) and screen table (display-facts) are its SCREEN HELPER's facts
// (src/agentd/stream-mac.js look / starts) — on a Mac nothing under this node reads the screen; asked only on darwin
const macWindowLook = { facts: () => streamScreenOf().look(), displays: () => streamScreenOf().look({ force: false, windows: false }), starts: (pids) => streamScreenOf().starts(pids) };
// lane stream-mic-road (B-7af0): THE VIEWER'S MICROPHONE on this machine — its facts, the default pair and the receiver each
// stream's audio m-line feeds (src/desktop-mic.js, SHARED; its OWN helper per OS, never the screen / window helper). Made at
// first use; a Windows machine decodes with the stream's own ffmpeg (the screen facts). VIBESPACE_MIC_HELPER names a fake (the suites')
let micRoad = null;
const micOf = () => micRoad || (micRoad = require('./../desktop-mic.js').createMic({ platform: process.platform, spawn: require('child_process').spawn, execFile: require('child_process').execFile, env: spawnEnv(), lookupEnv: process.env, fs, home: os.homedir(), log, helperPath: process.env.VIBESPACE_MIC_HELPER || null,
  ffmpeg: process.platform === 'win32' ? () => streamScreenOf().runnable({ road: 'voice' }) : null })); // lane machine-needs-at-pairing pick 2 (reader 2): on Windows THE accessor (SP.runnableFfmpeg — a changed fetched copy is never run); elsewhere the mic's own lookup (no fetched copy exists there — the suites' road)
// lane speaker-passthrough-v1 (B-aec9): THE MACHINE'S SOUND to the viewer — Windows' road (src/desktop-sound.js, SHARED: the
// microphone helper's `loopback` verb → the stream's ffmpeg → Opus RTP → the session's track); a Mac's rides its screen source's
// own SCStream (src/agentd/stream-mac.js source.audio). Made at first use; VIBESPACE_MIC_HELPER's fake stands in for the helper,
// VIBESPACE_SOUND_FFMPEG for the encoder (the suites' — a box without ffmpeg: scripts/fixtures/stream/sound-fakes.mjs)
let soundRoad = null;
const soundOf = () => soundRoad || (soundRoad = require('./../desktop-sound.js').createSound({ platform: process.platform, spawn: require('child_process').spawn, env: spawnEnv(), log, helper: () => micOf().helper(), ffmpegPath: () => (process.platform === 'win32' ? streamScreenOf().runnable({ road: 'sound' }) : process.env.VIBESPACE_SOUND_FFMPEG ? Promise.resolve(process.env.VIBESPACE_SOUND_FFMPEG) : micOf().ffmpegPath()), /* lane machine-needs-at-pairing pick 2 (reader 2): Windows runs only THE accessor's ffmpeg — the suites' VIBESPACE_SOUND_FFMPEG stands in off Windows only */ fake: !!process.env.VIBESPACE_MIC_HELPER }));
const streamHostOf = () => streamHost || (streamHost = require('./stream-host.js').createStreamHost({ injector: injectorOf(), log, screen: (msg, o) => streamScreenOf().source(msg, o), window: (msg, o) => windowsOf().source(msg, o), legHosts: dialHostOf, program: process.platform === 'win32' ? process.execPath : null, mic: micOf, sound: soundOf }));
function unpinWindow(rec) {
  rec.pinned = false;
  const a = rec.last;
  if (!a || a.state === 'gone') return; // the window closed: its place on top went with it
  try { require('./../machine-window.js').pinWindow({ platform: process.platform, hwnd: a.hwnd, pid: a.pid, on: false, execFile: require('child_process').execFile, env: spawnEnv() }).catch(() => { }); } catch { }
}
function serveSocks(mux, msg) {
  const reach = msg.reach == null ? null : String(msg.reach);   // row B-1c15: how far it goes, said by the hub and said back below (a word this agent does not know is refused by name, never served as the open one)
  let srv; try { srv = require('./socks-door.js').create({ reach, log }); } catch (e) { log(`serve-socks: not opened (${(e && e.code) || 'an error'})`); mux.control({ op: 'serve-socks-result', id: msg.id, error: e.message, code: e.code }); return; }
  srv.on('error', (e) => { try { mux.control({ op: 'serve-socks-result', id: msg.id, error: e.message }); } catch { } });
  srv.listen(0, '127.0.0.1', () => {
    const port = srv.address().port;
    socksServers.set(port, { server: srv, owner: mux });
    log(`serve-socks (SOCKS5 egress${reach === null ? '' : `, ${reach} addresses`}) on 127.0.0.1:${port}`);
    mux.control({ op: 'serve-socks-result', id: msg.id, port, ...(reach === null ? {} : { reach }) });
  });
}

// ── serve ──
try { fs.unlinkSync(SOCK); } catch { }
// One connection handler for EVERY transport: local unix socket accepts AND
// outbound dial-out websockets (Transport B) — the stream shape is identical.
/** THE daemon's OpenCode facts (S9 remainder piece (e)) — one per PROCESS.
 *  See the `opencode-serve` op handler for why this may not live on `this`. */
let ocFacts = null;
/** B-460d's last part (主开发 r4369): the serve's START the hub handed with its LAST op (nice-program.js serveStartOf: THIS machine's
 *  own nice program and a step, or null) — read at EACH serve start, so a serve this agent starts runs below it by the verdict its
 *  conversations take. An older hub, the setting off, a Windows agent, no program ⇒ null: the release's start. A serve already
 *  running keeps the priority it started with (never a renice). */
let ocStart = null;
/** THE daemon's browser-serve facts (agent browser P4) — one per PROCESS,
 *  for the same reason as `ocFacts`. */
let bsFacts = null;
/** THE daemon's desktop-app MACHINE KEEPER (desktop apps lane C1, docs/design-
 *  desktop-apps-seamless §3.5) — one per PROCESS, for the same reason as
 *  `ocFacts`: it owns detached app sessions, a tick and a record file
 *  (~/.vibespace/desktop-apps.json); a per-connection keeper would fork a
 *  second tick on every reconnect and reap the first one's sessions. */
let dsKeeper = null;
let dsReady = null;
function desktopServe() {
  if (dsKeeper) return dsReady;
  const dsv = require('./../desktop-serve.js');
  { const MC = require('./../mark-carriers.js'); MC.useStarter(null, { args: [__filename, MC.CHILD_FLAG] }); }   // row B-6bb9: this one file is its own child there
  dsKeeper = dsv.install({
    dataDir: path.join(process.env.HOME || require('os').homedir(), '.vibespace'),
    env: () => daemonEnv(process.env),
    log: { log: (m) => log(String(m)), warn: (m) => log(String(m)), error: (m) => log(String(m)) },
  });
  // adoption FIRST (a restarted daemon re-proves every recorded session by pid+starttime), then the tick; an op
  // waits for it, so nothing is launched beside an unadopted record
  dsReady = dsKeeper.adoptAll().catch((e) => log(`desktop-serve adoption failed: ${e && e.message}`)).then(() => { dsKeeper.start(); return dsKeeper; });
  return dsReady;
}

// ── A RUN-STREAM CHILD WHOSE LINK DIED IS NEVER LEFT PAUSED (desktop lane C verify r2 F2, 2026-09-25) ──
// run-stream pauses a child's stdout under window pressure and resumes it on the peer's credit (onWritable). When the
// HUB's side of the link dies mid-stream the credit never comes: `mux.data()` on the dead mux answers false, the child
// is paused with no resumer and wedges in its next write (measured: a 4 MB producer stuck at ~440 KB for good, still
// stuck after the hub re-dialed; a wedged dpkg dies mid-transaction when this daemon later re-execs). So at the link's
// death every orphaned child's stdout is RESUMED into a bounded per-process log on the machine,
// ~/.vibespace/run-stream/<pid>.log (0600, capped at RUN_STREAM_LOG_CAP with a marker, the tail dropped past it) —
// the child runs to its end, its output kept for a person to read. Never a signal: the child is not ours to end.
// verify r3: the log's failure is never the child's (M2 — resumed on drain / error / close, an errored log a pure drain),
// and the cap is per FILE (L6 — a pid wrap appends to the same <pid>.log; its existing size counts).
const RUN_STREAM_LOG_CAP = 8 * 1024 * 1024;
const RUN_STREAM_LOG_KEEP_MS = 7 * 24 * 3600 * 1000;
function runStreamLogDir() { return path.join(process.env.HOME || os.homedir(), '.vibespace', 'run-stream'); }
function orphanRunStream(rec, reason) {
  const child = rec && rec.child;
  if (!child || rec.sink) return;
  const dir = runStreamLogDir();
  const file = path.join(dir, `${child.pid}.log`);
  let out = null, written = 0, capped = false;
  const resumeChild = () => { try { child.stdout.resume(); } catch { } };
  // THE CHILD NEVER DEPENDS ON THE LOG'S HEALTH (verify r3 M2): a Writable that ERRORS (ENOSPC, EISDIR, EACCES) never
  // emits 'drain' — a child paused on it was paused for good. An errored log becomes a pure drain (out = null: the
  // output is dropped, the child runs on), and a pause is lifted by 'drain' OR 'error' OR 'close', once.
  const resumeOnce = (w) => {
    let done = false;
    const go = () => { if (done) return; done = true; w.removeListener('drain', go); w.removeListener('error', go); w.removeListener('close', go); resumeChild(); };
    w.on('drain', go); w.on('error', go); w.on('close', go);
  };
  try {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    // THE CAP IS PER FILE (verify r3 L6): after a pid wrap the same <pid>.log is appended — its bytes count
    try { const st0 = fs.statSync(file); if (st0.isFile()) written = st0.size; } catch { /* a new file */ }
    out = fs.createWriteStream(file, { flags: 'a', mode: 0o600 });
    out.on('error', () => { out = null; resumeChild(); });
  } catch { out = null; }
  // an old log is swept here, off the hot path (the only writer of the dir)
  fs.promises.readdir(dir).then((names) => Promise.all(names.filter((n) => /^\d+\.log$/.test(n) && n !== path.basename(file)).map((n) => fs.promises.stat(path.join(dir, n)).then((st) => (Date.now() - st.mtimeMs > RUN_STREAM_LOG_KEEP_MS ? fs.promises.unlink(path.join(dir, n)) : null)).catch(() => null)))).catch(() => { });
  const stamp = () => new Date().toISOString();
  const room = Math.max(0, RUN_STREAM_LOG_CAP - written);
  try { out?.write(`[vibespace-agentd ${stamp()}] the hub's link was lost (${reason || 'link lost'}) while pid ${child.pid} streamed its output — it runs on; ${room ? `the rest of its output follows (at most ${room} more bytes in this file)` : `this file is at its ${RUN_STREAM_LOG_CAP}-byte cap — the output is dropped`}\n`); } catch { /* none */ }
  if (!room) capped = true;
  rec.sink = (d) => {
    if (!out || capped) return; // past the cap (or on a log that failed) the output is DRAINED — the child must never block on it — not kept
    if (written + d.length > RUN_STREAM_LOG_CAP) {
      capped = true;
      try { out.write(d.subarray(0, Math.max(0, RUN_STREAM_LOG_CAP - written))); out.write(`\n[vibespace-agentd ${stamp()}] log capped at ${RUN_STREAM_LOG_CAP} bytes — output past this point is dropped\n`); } catch { /* none */ }
      return;
    }
    written += d.length;
    const w = out;
    let more = true; try { more = w.write(d); } catch { more = true; }
    if (!more && out === w) { try { child.stdout.pause(); } catch { } resumeOnce(w); }
  };
  rec.onOrphanExit = (code, error) => { try { out?.end(`\n[vibespace-agentd ${stamp()}] pid ${child.pid} ended: ${error ? `error ${error}` : `exit ${code}`}\n`); } catch { /* none */ } };
  try { child.stdout.resume(); } catch { }
  log(`run-stream pid ${child.pid}: the hub's link was lost — its output continues into ${file}`);
}

// B-7e2d (主开发 r14696 / r14710): the terminals THIS agent opened under the name a hub calls them by (open-session's `sid`, the hub's dial
// bridge) — across every link of this agent, read by codex-own-thread and claude-own-conversation alone: sid → { sid, pid, hub: the opening link's hub key,
// birth: Promise<{pid, start, boot} | null> } (discovery-facts ownRootsTable: dropped at ITS terminal's exit; a newer open keeps its own)
const OWN_ROOTS = require('./../discovery-facts.js').ownRootsTable();
const OWN_SID_RE = /^[A-Za-z0-9_.:-]{1,128}$/;
const OWN_HOLDERS_CHILD_MAX_BYTES = 2 * 1024 * 1024;   // r14710 (4): ≤ 1000 holder rows of ≤ ~1000 bytes (discovery-facts holdersForJudge)
let _ownWalk = null;   // r14710 (4): ONE walk child in flight, its answer kept 5 s — every sid asked meanwhile is judged against it
function ownHoldersWalk(...since) {
  if (!_ownWalk) _ownWalk = require('./../discovery-facts.js').ownWalkKeeper({ runChild: (cb) => require('child_process').execFile(process.execPath, [__filename, '--codex-holders-child'], { windowsHide: true, timeout: 30000, maxBuffer: OWN_HOLDERS_CHILD_MAX_BYTES, env: spawnEnv() }, cb) });
  return _ownWalk(...since);
}
// row B-8656: THE SAME FOR CLAUDE's TERMINALS (claude-own-conversation). The child is handed the terminals a hub has asked about, by their roots as recorded at their open, and answers for each of them (claude-lock-rule agentWalk, answersOf)
let _claudeWalk = null;
function claudeLocksWalk(after = 0) {
  if (!_claudeWalk) _claudeWalk = require('./../claude-lock-rule.js').agentWalk({ roots: () => OWN_ROOTS.all(), keeper: require('./../discovery-facts.js').ownWalkKeeper, home: os.homedir(), envDir: process.env.CLAUDE_CONFIG_DIR, loginDir: () => require('./../machine-probes.js').loginConfigDir(),
    readApart: (asks, cb) => require('child_process').execFile(process.execPath, [__filename, '--claude-locks-child'], { windowsHide: true, timeout: 30000, maxBuffer: OWN_HOLDERS_CHILD_MAX_BYTES, env: spawnEnv({ VS_CLAUDE_LOCKS_ASK: JSON.stringify(asks) }) }, cb) });
  return _claudeWalk(after);
}
function serveConnection(sock, { dialed = false, onAuthed = null } = {}) {
  let authed = false;
  let upgrade = null;
  const sessions = new Map(); // chan → { proc, credit accounting is per-mux }
  let linkHub = null;   // B-7e2d (主开发 r14710 (7)): this link's hub, by the key its hello carried (none from an older hub) — codex-own-thread answers a hub only for the terminals ITS link opened
  const tcpChans = new Map(); // chan → net.Socket (M4 tcp-forward)
  const streamChans = new Map(); // chan → { child, sink } of a run-stream child (stdout paused under window pressure; at the link's death resumed into a log — orphanRunStream)
  const writableWaiters = new Map(); // chan → [resolve] (read-range window pacing)
  const waitWritable = (chan) => new Promise((res) => {
    const list = writableWaiters.get(chan) || [];
    list.push(res); writableWaiters.set(chan, list);
    setTimeout(res, 60000); // dead-link belt: never wedge the handler forever
  });
  // ── lane exit-transfer (`fs-write-stream`): an agent's PUSH. The hub's bytes arrive on a byte channel, are hashed as
  // they come and written into `<path>.vs-part` by a WORKER in 1 MiB steps (R2 — a hung disk starves a worker, never this
  // loop); the channel is credited back only as fast as the disk takes them (memory ≤ two steps + the window). `end`
  // is COUNT-GATED — it rides the credit-exempt control channel and can overtake data still queued hub-side (the
  // read-range contract, inverted) — and commits by rename only when the count and the sha256 match; a mismatch, an
  // abort, 60 s without a byte or the link's death remove the part. Never a shell.
  const writeStreams = new Map(); // chan → { path, part, size, overwrite, received, hash, buf, bufLen, pos, flushing, owed, failed, idle, waiters }
  const WS_STEP = 1024 * 1024, WS_IDLE_MS = 60000;
  const wsWake = (w) => { for (const f of w.waiters.splice(0)) { try { f(); } catch { } } };
  const wsDrop = (chan, why) => {
    const w = writeStreams.get(chan);
    if (!w) return;
    writeStreams.delete(chan); clearTimeout(w.idle);
    w.failed = w.failed || why; wsWake(w);
    runFs('rm', { path: w.part }, 12000).catch(() => { });
  };
  const wsIdle = (chan) => {
    const w = writeStreams.get(chan);
    if (!w) return;
    clearTimeout(w.idle);
    w.idle = setTimeout(() => { log(`write-stream ${w.path}: no bytes for ${WS_IDLE_MS / 1000} s — part removed`); wsDrop(chan, 'stalled'); }, WS_IDLE_MS);
    w.idle.unref?.();
  };
  const wsFlush = (chan) => {
    const w = writeStreams.get(chan);
    if (!w || w.flushing || !w.bufLen || w.failed) return;
    const data = Buffer.concat(w.buf, w.bufLen), pos = w.pos;
    w.buf = []; w.bufLen = 0; w.pos += data.length;
    w.flushing = runFs('part-write', { path: w.part, pos, data }, 15000).then(() => {
      w.flushing = null;
      if (w.owed) { const n = w.owed; w.owed = 0; try { mux.credit(chan, n); } catch { } }
      wsWake(w);
      if (w.bufLen >= WS_STEP) wsFlush(chan);
    }, (e) => { w.flushing = null; w.failed = w.failed || `the device could not write the file (${e.message})`; wsWake(w); });
  };
  const wsData = (chan, buf) => {
    const w = writeStreams.get(chan);
    if (!w) return false;
    if (!w.failed) {
      w.received += buf.length;
      if (w.received > w.size) w.failed = `more bytes than the ${w.size} announced`;
    }
    if (w.failed) { mux.credit(chan, buf.length); wsWake(w); return true; } // drained and dropped: the end answers the failure
    w.hash.update(buf); w.buf.push(buf); w.bufLen += buf.length;
    // credit now — unless a write is in flight AND a whole step already waits: then once the disk took it (bounded memory)
    if (w.flushing && w.bufLen >= WS_STEP) w.owed += buf.length; else mux.credit(chan, buf.length);
    if (w.bufLen >= WS_STEP) wsFlush(chan);
    wsIdle(chan); wsWake(w);
    return true;
  };
  async function writeStreamOp(msg, p, rid) {
    const chan = msg.chan;
    if (msg.step === 'open') {
      if (writeStreams.has(chan)) throw new Error('channel busy');
      for (const x of writeStreams.values()) if (x.path === p) throw new Error('another transfer is writing ' + p);
      const size = Number(msg.size);
      if (!Number.isSafeInteger(size) || size < 0) throw new Error('size required');
      const part = p + '.vs-part';
      await runFs('part-open', { path: part, to: p, overwrite: !!msg.overwrite }, 12000);
      writeStreams.set(chan, { path: p, part, size, overwrite: !!msg.overwrite, received: 0, hash: require('crypto').createHash('sha256'), buf: [], bufLen: 0, pos: 0, flushing: null, owed: 0, failed: null, idle: null, waiters: [] });
      wsIdle(chan);
      mux.control({ op: 'fs-result', id: rid, ready: true, part });
      return;
    }
    const w = writeStreams.get(chan);
    if (msg.step === 'abort') { if (w) wsDrop(chan, 'aborted'); mux.control({ op: 'fs-result', id: rid, ok: true, aborted: true }); return; }
    if (msg.step !== 'end') throw new Error('unknown write-stream step');
    if (!w || w.path !== p) throw new Error('no such transfer (it stalled or the link dropped) — nothing was kept');
    const sent = Number(msg.sent), t0 = Date.now();
    while (!w.failed && w.received < sent) {   // COUNT-GATED: the last data frames may still be on their way
      if (Date.now() - t0 > 30000) { w.failed = `${w.received} of ${sent} bytes arrived`; break; }
      await new Promise((r) => { w.waiters.push(r); setTimeout(r, 1000).unref?.(); });
    }
    while (!w.failed && (w.flushing || w.bufLen)) { if (w.flushing) await w.flushing; else wsFlush(chan); }
    const digest = w.hash.digest('hex');
    const why = w.failed || (w.received !== sent || sent !== w.size ? `${w.received} bytes arrived, ${w.size} were announced and ${sent} sent` : null)
      || (typeof msg.sha256 === 'string' && msg.sha256 !== digest ? 'hash_mismatch' : null);
    if (why) {
      wsDrop(chan, why);
      throw new Error(why === 'hash_mismatch' ? 'hash_mismatch: the bytes that arrived do not match the sha256 that was sent — the part was removed' : `${why} — the part was removed`);
    }
    writeStreams.delete(chan); clearTimeout(w.idle);
    let r;
    try { r = await runFs('part-commit', { path: w.part, to: p, size: w.size, overwrite: w.overwrite }, 60000); }
    catch (e) { runFs('rm', { path: w.part }, 12000).catch(() => { }); throw e; }
    mux.control({ op: 'fs-result', id: rid, ok: true, size: r.size, sha256: digest });
  }
  const mux = new Mux(sock, {
    onControl(msg) {
      if (msg.op === 'hello') {
        if (msg.protoVersion !== PROTO_VERSION) { mux.control({ op: 'proto-mismatch', protoVersion: PROTO_VERSION }); sock.end(); return; }
        const want = tokenSha();
        // a refused hello ENDS a local (unix-socket) peer; a DIAL link (ws-min, no end()) is KEPT on purpose — this
        // daemon dialed out to that server, and closing it would re-dial every second (verify-r1 C2); the server
        // reads `auth-fail` on the row and refuses ops until a new command lands here
        // verify-r3: THE ONE DOOR — a constant-time compare over the two digests (never `!==`)
        if (!want || !require('../pairing-token.js').tokenMatches(msg.hostToken, want)) { mux.control({ op: 'auth-fail' }); log('auth-fail from a connection' + (typeof sock.end === 'function' ? '' : ' (dial link kept)')); if (typeof sock.end === 'function') sock.end(); return; }
        // lane lg-remote-hardening (D3 half b): the hub's key — a hello under another hub key, or none once one is pinned (no
        // downgrade), is refused BY NAME (the auth-fail carries the code; a dial link is kept, as above)
        const hubPin = pinnedHub(want);
        const hv = MA.helloVerdict({ hello: msg, pinned: hubPin }, { crypto: require('crypto') });
        if (!hv.ok) { mux.control({ op: 'auth-fail', code: hv.code, error: hv.why }); log(`hub key refused (${hv.code}): ${hv.why}` + (typeof sock.end === 'function' ? '' : ' (dial link kept)')); if (typeof sock.end === 'function') sock.end(); return; }
        linkHub = typeof msg.hubPub === 'string' && msg.hubPub ? msg.hubPub : null;   // B-7e2d (r14710 (7)): this link's hub, by its key
        const self = this;
        const becomeAuthed = (hello) => { authed = true; authedServers++; self._countedServer = true; if (dialed && typeof onAuthed === 'function') { try { onAuthed(hello); } catch { } } }; // lane mac-repair-retires-stale: the dial's hub, proved by the host token
        const ownProof = deviceProof(msg.nonceH);
        if (hv.mutual && !ownProof && hubPin) { mux.control({ op: 'auth-fail', code: 'device-key-unusable', error: 'this device cannot use its own key (state/identity.pem) — it pins a hub and cannot check that hub without it' }); log('device key unusable — the hub that this device pins cannot be checked'); if (typeof sock.end === 'function') sock.end(); return; }
        const nonceD = hv.mutual && ownProof ? MA.newNonce({ crypto: require('crypto') }) : null;
        if (nonceD) this._pendingHub = { hubPub: msg.hubPub, nonceD, want, hello: msg, becomeAuthed }; // authed only once the hub's ok verifies
        else becomeAuthed(msg);
        Promise.all([posixShells(), amIElevated()]).then(([shells, elevated]) => mux.control({ // verify-r2: measured now (≤ POSIX_PROBE_MS, async) — a shell installed since this agent started counts
          op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: VERSION,
          ...(ownProof || {}), // lane lg-remote-hardening (D3): { devPub, sigD } over the hub's fresh nonce
          ...(nonceD ? { nonceD, hubPinned: !!hubPin } : {}), // D3 half b: THIS device's fresh nonce — the hub's ok must sign it
          platform: process.platform, arch: process.arch, nodeVersion: process.version,
          openssl: process.versions.openssl, nodeOwn: nodeOwn(), // lane device-node-version: the runtime's TLS library + whether this node is the installer's own (<root>/node — re-running the installer replaces it; a system node it never touches)
          home: require('os').homedir(), // r1636: THIS machine's home — the hub plans the folder field's ask in this machine's own paths (`~` is this home)
          nodePath: process.execPath, // B-b83c: THIS agent's own node (absolute) — the hub's node finder and the scanner's fallback run the agent's own programs on it first
          nicePath: niceProgram(), // B-460d's remainder: THIS machine's own nice program (fixed system dirs; null on Windows or none) — the hub starts a conversation here below this agent with it
          posixShells: (posixShellsSaid = shells), // lane windows-device-fs verify-r1 F1: the shells THIS machine starts (the hub's door keys on it) — kept as the list last said (B-77ed's remainder)
          policy: DP.reportOf(POLICY), // lane device-allow-flags: THIS machine's allow list (read-only for the hub: it shows it, asks it first)
          elevated, // lane win-input-elevated: THIS daemon's own token runs elevated (admin), read live each hello; absent on an old daemon ⇒ the hub treats it as not-elevated and never asks it to type into an admin window
          // per-op capability gating (three-tier design): consumers check the
          // capability, NEVER parse daemonVersion — unknown ops on an old
          // daemon get no reply and hang the request until its timeout
          capabilities: ['probe', 'transcript-op', 'transcript-picture', 'pipe-detach' /* B-beaf: a CLOSE on a pipe session's channel ends its tail */, 'pipe-attach-end' /* B-5a4d: attach-pipe-session's offset 'end' = its file's end at the attach (a hub that read the history from the wrapper's own file) */, 'device-key', 'hub-key', 'answer-bounds' /* lane lg-remote-hardening (q-042 D8): an over-long answer or push is refused by name, the link kept */, 'producer-bounds' /* B-5278 unit 2: each producer bounded by construction — the hub lowers its caps for this agent (answer-caps BOUNDED_CAPS) */, 'probe-sandbox' /* lane lg-providers (r5751): this machine's command-sandbox fact */, 'kill-result' /* B-0bd4 U0: kill-pipe-session asked with an id answers its outcome — a kill refused (no birth) is said where the person pressed */, 'usage-scan', 'usage-scan-hub-cursor', 'discovery-claims', 'discovery-pid-start' /* B-55ac: a card discovery-claims finishes HERE carries its process's start (pidStart) — the hub asks for finished cards only then; without it, for the snapshot, and reads the lock's own start itself */, 'place-secret', 'quota-refresh', 'quota-refresh-bearer-law' /* B-5e0d: this agent's quota-refresh never sends a long-lived token */, 'settings-reveal' /* B-cef0 U1: settings-open's `reveal: 'helper'` — a Finder window with the Mac's screen helper selected beside the pane */, 'usage-events', 'pool-orders', 'sysinfo', 'dir-collect' /* r1636: the folder field's facts collected HERE (src/dir-collect.js; the hub plans and shapes) — an agent without it is asked nothing (the hub keeps the sh road) */, 'design-fs', 'session-events', 'proc-list', 'left-behind' /* B-69a7: a READ of what a stopped turn's tool left (pid, name, start only) */, 'left-behind-end' /* B-69a7 (b): a person's press on that line, ended HERE (each row re-proven) */, 'settings-merge' /* B-e7c0: a subscription pick's merge of the person's own settings file, made HERE */, 'peer-post', 'opencode-serve', 'opencode-serve-word' /* that service has a word of its own (src/opencode-serve.js OWN_WORD) */, 'browser-serve', 'browser-builds', 'browser-remove', 'browser-end-daemon', 'browser-stop-facts' /* B-e799: the stop answers its outcome in fields */, 'browser-owner' /* row B-456e: a profile's folder names the VibeSpace that started it; another one is refused by name, and a person's press takes it over */, 'desktop-serve', 'picture-file' /* tcp-connect by an app's name; a launch that says «file» gets one */, 'window-track', 'window-pin', 'dial-status', 'run-shell', 'app-install', 'fs-portable', 'fs-write-stream', 'read-range-counted' /* r7308 (lane card-door-in-chat): read-range sends a short read SHORT — never zeros padded and hashed as the file's bytes; the hub trusts such a read by its count (an agent without it: re-stated) */, 'desktop-apps-list', 'display-facts', 'remoteapp-facts', 'codex-own-thread' /* B-7e2d (主开发 r14696 / r14710): a terminal this agent opened under a conversation's id answers the thread its own CLI holds */, 'run-stream-end' /* r10878 (2): the hub ends ONE run-stream it started, by its channel on this link — the one program it started, nothing that program started (src/agentd/stream-end.js) — an agent without it is never asked: an unknown op HANGS; placed before cli-level (the run from cli-level to stream-offer is pinned whole) */, 'claude-own-conversation' /* row B-8656: a Claude terminal this agent opened answers the conversation its own program runs, by the lock file that program writes; an agent without it is never asked */, 'claude-terminals-say' /* row B-1c52: what the programs of such terminals say of themselves: working, waiting for the person, idle; an agent without it is never asked */, 'locale-facts' /* row B-1c15: this machine's time zone and language; an agent without it is never asked */, 'socks-reach' /* row B-1c15: serve-socks keeps to the `reach` it is told, and says so; an agent without the word is never told one */, 'codex-front' /* row B-9a0f: codex-own-thread asked with `front` says which conversation a Codex terminal's program has in front, and codex-locks-moved rings when that may have changed; an agent without the word is asked neither */, 'probe-programs' /* row B-6631: probe-cli's `programs`, each agent program where the login shell here finds it (src/program-facts.js); an agent without the word is never asked them */, 'program-act' /* row B-6631: one of them updated here, or taken off (src/agentd/program-act.js); an agent without the word is never asked */, 'cli-level' /* B-24e2: probe-cli answers `level` for the build a conversation runs (an agent without it is asked nothing) — placed before the stream run: suites pin the list's head, its last twelve and its tail */, 'dtach-fact' /* B-fb3d (主开发 r15441 3): probe-cli with `dtach` answers whether this machine can keep a terminal's program (src/dtach-fact.js); an agent without the word is never asked it */, 'transcript-folds' /* E3 (lane lg-store-writes, 主开发 r7106): transcript-op 'folds' — an agent without the word is never asked it */, 'gap-snap' /* E1 (主开发 r8097 / r8119): this agent's gap info and slabs keep the ONE cut rule (its unstamped ceiling snapped on the file, its slab run-snapped when the hub asks `snap`) — a hub asks an agent's gap ONLY when it names this; else its own road on its own copy */, 'gap-results' /* THE SLAB's RESULTS (主开发 r10681, lane lg-rewind): this agent's slab draws the calls it leaves open WITH their results when the hub asks `results` (inside the page's wait it hands down, `waitMs`), and says every cause BY NAME as its answer ({ refused }) — a hub asks it so ONLY when it names this; else the old slab, the older agent's road */, 'gap-parts' /* 主开发 r16099: the ONE cut rule reads a message whose parts do not touch (src/history-seam.js): a hub asks an agent's gap ONLY when it names this too, for two rules cut one file at two lines */, 'read-once' /* E8 unit B (主开发 r16307): a list op's `once` — a record the file holds twice stands in the list once, as in the hub's copy; without the word its places are never asked where a copy stands */, 'peer-state' /* B-95fc U1: is a conversation running here and its inbox open (an agent without it is asked nothing) */, 'folder-secret' /* r15982: serve-folder's `secret` is asked of every request to that folder's port */, 'input-lost' /* B-4f35: this agent SAYS an input its living program could not be handed (unasked, on that conversation's channel); one without it says nothing, and gives it back as taken */, 'peer-post-wait' /* B-95fc U2: peer-post's waitMs — the machine waits for its own registry record, then posts */, 'sent-rows' /* B-9a2e: a transcript op's params may carry {id: rows} — what VibeSpace sent, held for that op's reads */, 'stream-offer', 'input-events', 'stream-facts', 'stream-screen', 'stream-mac', 'stream-window', 'stream-windows', 'settings-open', 'desktop-grab', 'desktop-input', 'stream-mic', 'stream-audio'],
        }));
        return;
      }
      // D3 half b: THE HUB'S OK — its signature over this device's key and fresh nonce, by the hello's hub key; only then authed
      if (msg.op === 'ok' && this._pendingHub) {
        const p = this._pendingHub; this._pendingHub = null;
        let v;
        try { v = MA.okVerdict({ hubPub: p.hubPub, devPub: deviceIdentity().publicKey, nonceD: p.nonceD, ok: msg }, { crypto: require('crypto') }); } catch (e) { v = { ok: false, code: 'hub-signature-bad', why: String((e && e.message) || e) }; }
        if (!v.ok) { mux.control({ op: 'auth-fail', code: v.code, error: v.why }); log(`hub key refused (${v.code}): ${v.why}`); if (typeof sock.end === 'function') sock.end(); return; }
        if (!pinnedHub(p.want)) { try { pinHub(p.hubPub, p.want); } catch (e) { log('the hub key could not be pinned (' + (e && e.message) + ')'); } }
        p.becomeAuthed(p.hello);
        return;
      }
      if (!authed) { if (typeof sock.end === 'function') sock.end(); return; }
      const pv = policyVerdict(msg); // lane device-allow-flags: judged BEFORE dispatch (the hub asked first; this machine decides)
      noteAct(msg, pv.ok ? null : pv.code); // lane device-act-audit: an act / code op from the hub = one line of state/acts.log (who asked, what)
      if (!pv.ok) { refuseOp(mux, msg, pv); return; }
      if (msg.op === 'ok') return; // server accepted us as-is
      if (msg.op === 'upgrade') { upgrade = beginUpgrade(mux, msg, { dialed }); return; }
      if (msg.op === 'ping-info') { mux.control({ op: 'info', version: VERSION, pid: process.pid, uptime: process.uptime() }); return; }
      // ── M1 session primitive: spawn a pty, relay its bytes on a byte channel
      // (invariant #2: mechanical only — no normalization/discovery here). The
      // spawn spec (cmd/args/env) is assembled SERVER-side and shipped here. ──
      // ── M2 persistent PIPE session (chat-class; the keeper model natively):
      // child runs setsid-DETACHED with stdout→buffer file (direct fd) and
      // stdin←O_RDWR fifo — daemon death/upgrade harms it in no way; any
      // connection reattaches by byte offset. Registry survives daemon
      // restarts (state/sessions/<sid>.json). ──
      if (msg.op === 'open-pipe-session') {
        const opened = (r) => {
          const input = pipeSessions.inputOf(msg, mux);
          mux.control({ op: 'pipe-session-open', chan: msg.chan, sid: msg.sid, pid: r.pid, existing: r.existing, exited: r.exited, ...(input.said.length ? { inputs: input.said } : {}) });
          pipeSessions.attach(msg.sid, msg.chan, mux, Number(msg.offset) || 0, input.row);
        }, refused = (e) => mux.control({ op: 'session-error', chan: msg.chan, error: e.message, ...(/^(no-room|record-unread)$/.test(e.code) ? { code: e.code } : {}) });
        try {
          let w = null; const r = pipeSessions.open(msg, () => !mux._dead && !(w && w.gone()));   // B-a89e: what stands is answered here and now; a start once its record is on the disk
          if (!r || typeof r.then !== 'function') { opened(r); return; }
          w = pipeSessions.earlyOf(mux, msg.chan);
          r.then((x) => { if (mux._dead) { w.done(null); return; } try { w.done(() => opened(x)); } catch (e) { refused(e); } }, (e) => { refused(e); w.done(null); });   // (a link that is dead by then reads nothing: no tail for it)
        } catch (e) { refused(e); }
        return;
      }
      if (msg.op === 'attach-pipe-session') {
        try {
          const st = pipeSessions.stat(msg.sid);
          // B-5a4d follow (主开发 r5757): an attach at 'end' reads its file's END HERE, BEFORE the open is said (attach-roads endOf) — a read
          // that fails refuses the attach by name (session-error), never an open handle with no tail and no word
          const at = msg.offset === 'end' ? AR.endOf({ file: pipeSessions._paths(msg.sid).out, fs }) : (Number(msg.offset) || 0);
          const input = pipeSessions.inputOf(msg, mux);
          mux.control({ op: 'pipe-session-open', chan: msg.chan, sid: msg.sid, pid: st.pid, existing: true, exited: st.exited, ...(input.said.length ? { inputs: input.said } : {}) });
          pipeSessions.attach(msg.sid, msg.chan, mux, at, input.row);
        } catch (e) { mux.control({ op: 'session-error', chan: msg.chan, error: e.message, ...(e.code === 'record-unread' ? { code: e.code } : {}) }); }
        return;
      }
      if (msg.op === 'kill-pipe-session') { let r = { ok: false, why: 'error' }; try { r = pipeSessions.kill(msg.sid) || r; } catch { } if (msg.id != null) mux.control({ op: 'kill-result', id: msg.id, ...r }); return; }   // B-0bd4 U0: asked with an id, it ANSWERS (kill-result)
      // ── M3: fs ops (mechanical; large payloads ride byte channels) ──
      if (msg.op === 'fs-op') {
        (async () => {
          const rid = msg.id;
          try {
            // lane windows-device-fs: `~` is the DEVICE's home — the hub asked `sh -c 'echo "$HOME"'` for it, and a Windows
            // machine has no `sh`; node's path module is the device's own (C:\Users\… on Windows)
            const devPath = (x) => { const t = String(x || ''); return t === '~' || /^~[\\/]/.test(t) ? path.join(os.homedir(), t.slice(1)) : t; };
            const p = devPath(msg.path);
            if (!path.isAbsolute(p)) throw new Error('absolute path required');
            // R2: every fs action executes in a WORKER with a deadline —
            // a hung mount kills a worker, never the session-pipe loop.
            if (msg.action === 'read-range') {
              // chunked worker reads (4MB): a hang mid-file trips the
              // per-chunk deadline instead of wedging one giant read; the
              // COUNT-GATED channel contract (fs-done carries `sent`; window
              // pressure pauses, control overtakes data — 2.187.0) unchanged.
              const first = await runFs('read-range', { path: p, start: Math.max(0, Number(msg.start) || 0), len: 0 }, 8000);
              const size = first.size;
              const start0 = Math.max(0, Number(msg.start) || 0);
              const want = Math.max(0, Math.min(Number(msg.len) || 0, size - start0));
              mux.control({ op: 'fs-result', id: rid, size, sending: want });
              let pos = start0, sent = 0;
              // lane exit-transfer: `sha256: true` ⇒ fs-done carries the hash of the bytes SENT (a pull compares it with what
              // arrived); an older daemon ignores the flag and the hub says "size verified"
              const hash = msg.sha256 ? require('crypto').createHash('sha256') : null;
              const WCHUNK = 4 * 1024 * 1024, CHUNK = 65536;
              while (pos < start0 + want) {
                const n = Math.min(WCHUNK, start0 + want - pos);
                const r = await runFs('read-range', { path: p, start: pos, len: n }, 15000);
                const buf = r.data || Buffer.alloc(0);
                if (!buf.length) break;
                for (let o = 0; o < buf.length; o += CHUNK) {
                  const piece = buf.subarray(o, Math.min(o + CHUNK, buf.length));
                  if (hash) hash.update(piece);
                  const ok = mux.data(msg.chan, piece);
                  sent += piece.length;
                  if (!ok) await waitWritable(msg.chan);
                  else await new Promise((r2) => setImmediate(r2)); // credit frames must interleave
                }
                pos += buf.length;
                if (buf.length < n) break; // EOF shrank under us
              }
              mux.control({ op: 'fs-done', id: rid, chan: msg.chan, sent, ...(hash ? { sha256: hash.digest('hex') } : {}) });
            } else if (msg.action === 'write-stream') {
              await writeStreamOp(msg, p, rid); // lane exit-transfer: an agent's push (open / end / abort on one channel)
            } else if (FS_ACTIONS[msg.action]) {
              // a folder copy / walk outlives a stat; B-bcb8's save unit: a person's save syncs its temp — 14 s (two in the pool's queue stay
              // inside the hub's 30 s wait), its temp named HERE so a worker the pool ends mid-door is cleaned after
              const saveTmp = msg.action === 'write' && msg.save === true ? `.vs-save-${require('crypto').randomBytes(6).toString('hex')}` : null;
              const slow = msg.action === 'copy' || msg.action === 'move' ? 120000 : msg.action === 'du' ? 60000 : saveTmp ? 14000 : 12000;
              let r;
              try { r = await runFs(msg.action, { path: p, to: msg.to === undefined ? undefined : devPath(msg.to), recursive: msg.recursive, data64: msg.data64, save: msg.save === true, ...(saveTmp ? { tmpName: saveTmp } : {}) }, slow); }
              catch (e) { if (saveTmp) runFs('rm', { path: path.join(path.dirname(p), saveTmp) }, 5000).catch(() => { }); throw e; }   // through the pool, never sync fs on this loop (a hung mount there would wedge it); a link's target folder keeps its temp, said
              // r4927: a folder MADE here drops this machine's own kept listing above it — the collector's one door (src/dir-collect.js
              // folderMade), the same the hub's make-folder route calls; only when this daemon's collector exists (nothing is kept else)
              if (msg.action === 'mkdir' && r && r.ok && dirCollector && typeof dirCollector.folderMade === 'function') { try { dirCollector.folderMade(p); } catch { /* it ages out in its 2 s */ } }
              // 主开发 r13014 A2: WHAT A COPY OR A MOVE LEFT OUT IS SAID HERE, on the main thread, from the answer's own count (a code and a count,
              // no name) — the acts run in the pool's worker, where the journal has neither its file nor its path (its guard swallowed the line)
              if ((msg.action === 'copy' || msg.action === 'move') && r && r.leftOut) log(`[fs] ESPECIAL: a ${msg.action} left out ${Number(r.leftOut)} item(s) of a kind it does not copy`);
              const { data, ...rest } = r;
              mux.control({ op: 'fs-result', id: rid, ...rest });
            } else throw new Error('unknown fs action: ' + msg.action);
          } catch (e) { mux.control({ op: 'fs-result', id: msg.id, error: e.message }); }
        })();
        return;
      }
      // ── B-7e2d (主开发 r14696 / r14710): THE THREAD A TERMINAL CONVERSATION's OWN CLI HOLDS — answered ONLY for a terminal THIS agent
      // opened under that conversation's id ON A LINK OF THE SAME HUB (the request names the id and nothing else; the root is what this
      // agent recorded at that open, never a number or a path of the request). ONE walk child at a time, its answer kept 5 s
      // (ownHoldersWalk: the discovery walk's road and time bound, never this loop); every sid asked meanwhile judged against that one
      // list by ownThreadOf; the answer passed through ownThreadAnswerOf — a state, the thread's id and kind, and when this machine
      // started that terminal's program, by its own clock; nothing else. A walk not read answers unread, never none ──
      // Row B-9a0f, step three: a hub that sends `front` is told as well which conversation stands in front there and how it came to (`front`: discovery-facts frontPartOf, ids and moments alone), also of a terminal that came back to a program this machine held. `age` = how old a look may be at the most, in ms:
      // a length of time, for the two clocks may differ. The folder of that program's locks is watched from then on, and a change in it is a push that says nothing else (codex-locks-moved); it ends with this link ──
      if (msg.op === 'codex-own-thread') {
        const DF = require('./../discovery-facts.js'), LR = require('./../claude-lock-rule.js'), rec = OWN_ROOTS.heldFor(msg.sid, linkHub), front = msg.front === true, after = Date.now() - Math.max(0, Number(msg.age) || 0);   // r14710 (7): only a terminal a link of THIS hub opened
        const bell = () => this._codexBell || (this._codexBell = bellOver(WATCH, { what: 'codex-locks-watch', ring: () => { try { mux.control({ op: 'codex-locks-moved' }); } catch { } } }));
        DF.codexAnswerFor(rec, { front, after, walk: ownHoldersWalk, rootOf: (r) => LR.rootOf(r, { mark: (name) => LR.markRoot(name, { home: process.env.HOME || os.homedir() }) }), watched: (dir) => (mux._dead ? 0 : bell().on(dir)) })
          .catch(() => ({ ...DF.ownThreadAnswerOf({ state: 'unread', openedAt: rec ? rec.openedAt : null }), ...(front ? { front: { state: 'unread' } } : {}) })).then((a) => mux.control({ op: 'codex-own-thread-result', id: msg.id, ...a }));
        return;
      }
      // ── row B-8656: THE CONVERSATION A CLAUDE TERMINAL's OWN PROGRAM RUNS, by the lock file that program writes: the twin of the op above. Answered only for a terminal THIS agent opened under that name on a link of the same hub; the
      // request names the terminal and nothing else, the answer (claude-lock-rule answerOf) an id, two instants and whether it began there: no path, no user, nothing of another program's lock. One walk child at a time for all of them ──
      if (msg.op === 'claude-own-conversation') {
        const rec = OWN_ROOTS.heldFor(msg.sid, linkHub), LR = require('./../claude-lock-rule.js'); if (rec) rec.askedAt = Date.now();
        LR.answerFor(rec, { walk: claudeLocksWalk, after: Number(msg.after) > 0 ? Number(msg.after) : 0, mark: (name) => LR.markRoot(name, { home: process.env.HOME || os.homedir() }) }).catch(() => LR.answerOf(null)).then((a) => mux.control({ op: 'claude-own-conversation-result', id: msg.id, ...a }));
        return;
      }
      // ── row B-1c52: WHAT THE PROGRAMS OF THESE TERMINALS SAY OF THEMSELVES in that same file: working, waiting for the person, idle. One question for all that a hub shows, by their names alone; the answer (claude-lock-rule saysThere) a word, a kind and a time for each. A change is told by the push that
      // is there already (discovery-watch), and the hub asks. `saidAt`: this machine's clock as the answer goes out ──
      if (msg.op === 'claude-terminals-say') {
        const LR = require('./../claude-lock-rule.js');
        LR.saysThere(Array.isArray(msg.sids) ? msg.sids : [], { recOf: (sid) => OWN_ROOTS.heldFor(sid, linkHub), walk: claudeLocksWalk, mark: (name) => LR.markRoot(name, { home: process.env.HOME || os.homedir() }), watched: (dir) => !!(this._discoWatch && this._discoWatch.sees(dir)) })
          .catch(() => []).then((says) => mux.control({ op: 'claude-terminals-say-result', id: msg.id, saidAt: Date.now(), says }));
        return;
      }
      // ── row B-1c15: THIS MACHINE'S TIME ZONE AND LANGUAGE, as a program started now has them (src/agentd/locale-facts.js) ──
      if (msg.op === 'locale-facts') {
        require('./locale-facts.js').localeNow({ env: spawnEnv() }).catch(() => ({ timezone: null, language: null })).then((a) => mux.control({ op: 'locale-facts-result', id: msg.id, ...a }));
        return;
      }
      // ── M3: session discovery RAW FACTS (locks + jsonl inventory + tail
      // bytes); the lock-first CLAIM algorithm stays server-side ──
      if (msg.op === 'discovery-snapshot') {
        // R5 step 1 (three-tier): the snapshot walk runs in a CHILD process —
        // readdir over hundreds of project dirs + 60 head/tail reads + a
        // codex tree walk is exactly the sync-fs-on-the-loop class the R2
        // rule exists for (a slow/NFS home starved the loop holding every
        // session pipe). Child failure ⇒ inline fallback, behavior identical
        // (same function); msg.forceInline lets the parity test pin that.
        (async () => {
          try {
            let snap = null, stale = null;
            if (!msg.forceInline) {
              // B-5278 unit 2 (r849): the walk NEVER on this loop — a child that ends without a snapshot answers the kept one,
              // its age said, or that end by name (discovery-facts snapshotReply)
              const r = await require('./../discovery-facts.js').snapshotReply({ kept: discoveryKept, runChild: (cb) => {
                const { execFile } = require('child_process');
                return execFile(process.execPath, [__filename, '--discovery-snapshot-child'], { windowsHide: true, timeout: 30000, maxBuffer: DISCOVERY_CHILD_MAX_BYTES, env: spawnEnv() }, cb);
              }, log });
              if (r.error) { mux.control({ op: 'discovery-result', id: msg.id, error: r.error, code: r.code }); return; }
              snap = r.snap; stale = r.stale || null;
            } else snap = computeDiscoverySnapshot();   // msg.forceInline: a parity suite's pin only (the hub never sends it)
            mux.control({ op: 'discovery-result', id: msg.id, platform: snap.platform, locks: snap.locks, ...(snap.holds ? { holds: snap.holds } : {}), ...(snap.chats ? { chats: snap.chats } : {}), jsonls: snap.jsonls, codexRollouts: snap.codexRollouts, ...(snap.left ? { left: snap.left } : {}), ...(stale ? { stale } : {}), codexOpen: snap.codexOpen || [], realCwds: snap.realCwds || [] });
          } catch (e) { mux.control({ op: 'discovery-result', id: msg.id, error: e.message }); }
        })();
        return;
      }
      // ── R5 step 3 (three-tier `discovery.v2`): the device computes its OWN
      // session claims — snapshot → synthesize → interpret, all three the
      // SHARED functions the server runs, so the result is byte-identical by
      // construction (the parity suite proves it). DARK: no production
      // consumer; hosts keeps synthesizing server-side until this soaks. The
      // orchestrator's remaining job in the target state is cross-machine
      // merging, not interpretation. ──
      if (msg.op === 'discovery-claims') {
        (async () => {
          try {
            let snap = null, stale = null;
            if (!msg.forceInline) {
              // B-5278 unit 2 (r849): the walk NEVER on this loop — a child that ends without a snapshot answers the kept one,
              // its age said, or that end by name (discovery-facts snapshotReply)
              const r = await require('./../discovery-facts.js').snapshotReply({ kept: discoveryKept, runChild: (cb) => {
                const { execFile } = require('child_process');
                return execFile(process.execPath, [__filename, '--discovery-snapshot-child'], { windowsHide: true, timeout: 30000, maxBuffer: DISCOVERY_CHILD_MAX_BYTES, env: spawnEnv() }, cb);
              }, log });
              if (r.error) { mux.control({ op: 'discovery-result', id: msg.id, error: r.error, code: r.code }); return; }
              snap = r.snap; stale = r.stale || null;
            } else snap = computeDiscoverySnapshot();   // msg.forceInline: a parity suite's pin only (the hub never sends it)
            const { claimJsonls } = require('./../session-store.js');
            const sessions = interpretDiscoveryLines(
              synthesizeDiscoveryLines(snap),
              { hostId: msg.hostId || null, hostName: msg.hostName || null, claimJsonls },
            );
            mux.control({ op: 'discovery-result', id: msg.id, sessions, ...(snap.left ? { left: snap.left } : {}), ...(stale ? { stale } : {}) });
          } catch (e) { mux.control({ op: 'discovery-result', id: msg.id, error: e.message }); }
        })();
        return;
      }
      if (msg.op === 'discovery-watch') {
        // fs.watch push: any change under sessions/ or projects/ → one
        // debounced 'discovery-dirty' (server re-snapshots; events carry no
        // interpretation — invariant #2)
        try {
          if (!this._discoWatch) {
            const home = os.homedir();
            let timer = null;
            const kick = () => { if (timer) return; timer = setTimeout(() => { timer = null; try { mux.control({ op: 'discovery-dirty' }); } catch { } }, 500); };
            const watches = [];
            // .codex/sessions joined in R4: rollout growth drives BOTH codex
            // discovery freshness and the push-triggered usage harvest
            armWatches(WATCH, watches, [path.join(home, '.claude', 'sessions'), path.join(home, '.claude', 'projects'),   // every root at once: one budget, one walk
              path.join(process.env.CODEX_HOME || path.join(home, '.codex'), 'sessions')], kick, 'discovery-watch');
            watches.sees = (dir) => watches.some((w) => w.folder === dir);   // row B-1c52: is a change in that folder told by this? (It may not have been there yet as the link came up, its watch may be lost, or stand anew with the folder: the hub asks by itself where there is none)
            watches.clearKick = () => { if (timer) { clearTimeout(timer); timer = null; } }; // its pending kick dies with the link (U1)
            this._discoWatch = watches;
          }
          mux.control({ op: 'discovery-watching', id: msg.id });
        } catch (e) { mux.control({ op: 'discovery-watching', id: msg.id, error: e.message }); }
        return;
      }
      if (msg.op === 'session-events-watch') {
        // SESSION-BRAIN STEP 2 (design §session-brain; DARK): the daemon runs
        // the SAME normalizer (bundled since R3) over each of its pipe
        // sessions' stdout and pushes typed ops to the subscribed server.
        // The server keeps its own parse and only COMPARES — content-derived
        // mids (R0) make the two streams id-comparable, and only proven
        // parity earns step 3 (consumers switch). Line-aligned incremental
        // tail per session; batches are fire-and-forget WITH seq numbers so
        // the dark comparator can detect loss (step 3 will add acks if the
        // loss rate is nonzero in practice — measure first, engineer after).
        try {
          if (!this._sessEvWatch) {
            const st = { tails: new Map(), timer: null, seq: 0 }; // sid → {pos, mm, buf}
            this._sessEvWatch = st;
            const { createMessageManager } = require('./../normalizers.js');
            const tick = () => {
              try {
                let entries = []; try { entries = fs.readdirSync(SESS_DIR).filter((f) => f.endsWith('.json')); } catch { }
                for (const mf of entries) {
                  const sid = mf.slice(0, -5);
                  let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(SESS_DIR, mf), 'utf-8')); } catch { continue; }
                  if (!meta || meta.exited != null) { st.tails.delete(sid); continue; }
                  if ((meta.backend || 'claude') !== 'claude') continue; // codex rides JSON-RPC, not this stream
                  const outFp = path.join(SESS_DIR, sid + '.out');
                  let st2 = null; try { st2 = fs.statSync(outFp); } catch { continue; }
                  let t = st.tails.get(sid);
                  if (!t) {
                    // start at NOW: history replay is the transcript service's
                    // job; this stream is the LIVE feed only
                    t = { pos: st2.size, buf: '', mm: null, ops: [], dec: null };
                    st.tails.set(sid, t);
                    continue;
                  }
                  if (st2.size <= t.pos) { if (st2.size < t.pos) { t.buf = ''; t.dec = null; } t.pos = Math.min(t.pos, st2.size); continue; }   // B-b968: a file replaced (shorter) starts a new stream
                  const want = Math.min(st2.size - t.pos, 1024 * 1024);
                  // r7308 (the short-read law, lane card-door-in-chat): the bytes READ (AR.readAt): the stream moves by their count
                  // and decodes them alone (never zeros as NUL characters); nothing read moves nothing (the next tick reads it)
                  let fd = null, got = null;
                  try { fd = fs.openSync(outFp, 'r'); got = AR.readAt(fs, fd, t.pos, want); } catch { continue; } finally { if (fd != null) try { fs.closeSync(fd); } catch { } }
                  if (!got) continue;
                  t.pos += got.length;
                  (t.dec ||= utf8Stream((s) => { t.buf += s; }))(got);   // B-b968: a read that ends inside a character holds its bytes for the next read
                  const lines = t.buf.split('\n');
                  t.buf = lines.pop(); // partial tail carries over
                  if (!t.mm) {
                    t.mm = createMessageManager('claude', sid, { farResults: false });   // 主开发 r10571 (f): no farResult edit from a device
                    t.mm.onOp((op) => t.ops.push(op));
                  }
                  for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    let rec = null; try { rec = JSON.parse(trimmed); } catch { continue; }
                    (t.raw ||= []).push(trimmed);
                    try { t.mm.processLive(rec); } catch { }
                  }
                  // raw records ride ALONGSIDE the normalized ops (step 3:
                  // the server's side-effect consumers eat raw records — same
                  // shapes its own parse dispatches on; ops stay for parity)
                  const rawOut = (t.raw || []).splice(0, (t.raw || []).length);
                  if (t.ops.length || rawOut.length) {
                    const seq = ++st.seq;
                    const events = t.ops.splice(0, t.ops.length).map((op) => {
                      try { return JSON.stringify(op).slice(0, 32 * 1024); } catch { return null; }
                    }).filter(Boolean);
                    const rawStr = rawOut.map((r) => r.length > 64 * 1024 ? null : r).filter(Boolean);
                    const n2 = Math.max(events.length, rawStr.length);
                    for (let i = 0; i < Math.max(n2, 1); i += 200) {
                      try { mux.control({ op: 'session-events', sid, batch: events.slice(i, i + 200), raw: rawStr.slice(i, i + 200), seq: i + 200 >= n2 ? seq : undefined }); } catch { }
                    }
                  }
                }
              } catch (e) { log('session-events tick failed: ' + e.message); }
            };
            st.timer = setInterval(tick, 1000);
            st.timer.unref?.();
          }
          mux.control({ op: 'session-events-watching', id: msg.id });
        } catch (e) { mux.control({ op: 'session-events-watching', id: msg.id, error: e.message }); }
        return;
      }
      if (msg.op === 'usage-events-watch') {
        // R4 FINALE — the usage-events PUSH stream: transcript-dir changes run
        // an INCREMENTAL walk (the bundled walker child, which NEVER persists
        // its cursor) and the NEW events push to the subscribed server as
        // chan-0 batches. TWO-PHASE stays intact with the roles inverted: the
        // daemon holds proposed cursors IN MEMORY and persists them ONLY when
        // the server acks the batch seq — an unacked batch re-walks and
        // re-emits, and the server's rid dedup absorbs the replay. This turns
        // the remote ledger from pull-with-a-60s-floor into seconds-fresh,
        // and covers what the live stdout relay never could: EXTERNAL
        // sessions and workflow/subagent transcripts (file-only usage).
        try {
          if (!this._usageEvWatch) {
            const home = os.homedir();
            const cursorFile = msg.cursorFile || path.join(STATE, 'usage-push-cursor.json');
            const st = { cursorFile, running: false, again: false, seq: 0, pendingCursors: new Map(), watches: [] };
            this._usageEvWatch = st;
            st.saysUnread = msg.saysUnread === true;   // B-41bc unit 3: this hub keeps what a walk left unread
            st.commit = (cur) => {   // the cursor file, written temp-plus-rename (a walk with no new events, or the hub's ack)
              try {
                fs.mkdirSync(path.dirname(cursorFile), { recursive: true });
                // B-93e7 (主开发 r4671): THE CURSOR IS A CACHE and asks no sync on any road — an old, lost or torn cursor only walks again
                // (read as nothing: bounded), and the hub drops every row it already holds by its own id; a sync here would hold the loop
                // at the hot rate (a full cache flush on macOS). Temp + rename as the release, its temp carrying the pid (a hand-over's two writers)
                const ctmp = cursorFile + '.' + process.pid + '.tmp';
                fs.writeFileSync(ctmp, JSON.stringify(cur));
                fs.renameSync(ctmp, cursorFile);
              } catch { }
            };
            // THE PUSH's LOOP is answer-caps.js usagePushLoop (B-5278; the suite runs it): one walk at a time, a kick coalesced, a
            // walk stopped on its bound has the rest walked after THAT batch's ack; the batch law is usagePushWalked (B-7f0b D8)
            const AC = require('./answer-caps.js');
            AC.usagePushLoop(st, {
              walk: (cb) => require('child_process').execFile(process.execPath, [__filename, '--usage-scan-child', cursorFile, '--max-out', String(AC.PUSH_WALK_BYTES), '--max-ms', String(AC.PUSH_WALK_MS), '--clock-read', ...(st.saysUnread ? ['--says-unread'] : [])],
                { windowsHide: true, timeout: AC.PUSH_WALK_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024, env: spawnEnv() }, cb),
              send: (obj) => mux.control(obj), commit: st.commit, log,
            });
            const kick = st.kick;
            armWatches(WATCH, st.watches, [path.join(home, '.claude', 'projects'),   // every root at once: one budget, one walk
              path.join(process.env.CODEX_HOME || path.join(home, '.codex'), 'sessions')], kick, 'usage-events-watch');
            st.runWalk(); // initial drain so the subscriber starts complete
          }
          Object.assign(this._usageEvWatch, { saysUnread: msg.saysUnread === true, unreadTold: null });   // …a hub that asks again (a restart, a link anew) is told at the next walk, whole or not
          mux.control({ op: 'usage-events-watching', id: msg.id, ts: Date.now() });   // `ts` (B-4276): this machine's time, asked for
        } catch (e) { mux.control({ op: 'usage-events-watching', id: msg.id, error: e.message }); }
        return;
      }
      if (msg.op === 'usage-events-ack') {
        // the server confirmed durable ingest of batch `seq` → commit cursor
        try {
          const st = this._usageEvWatch;
          // that batch's cursor commits (B-7f0b D8: one law, run by the suite); a walk stopped on its bound walks the rest now (B-5278)
          if (st && st.acked) st.acked(msg.seq);
        } catch { }
        return;
      }
      // ── M4: bounded one-shot command (clipboard/xclip class; NOT a shell —
      // argv only, hard timeout, output capped) ──
      // ── R1 (three-tier): machine fact probes — the SHARED node
      // implementation (src/machine-probes.js, bundled) answers about THIS
      // machine. Read-only over files; §ban-safety: no vendor calls here. ──
      // ── R3 step 2 (three-tier): transcript.* served WHERE THE BYTES LIVE.
      // DARK for now — no production consumer; the parity suite proves the
      // daemon-served results byte-equal the server's in-process service
      // before anything switches over. Results are JSON streamed on a byte
      // channel with the SAME count-gating as read-range (2.187.0: control
      // overtakes data — never resolve on the done marker alone). ──
      if (msg.op === 'transcript-op') {
        (async () => {
          const rid = msg.id;
          try {
            const svc = getTranscriptService();
            const m = String(msg.method || '');
            const ref = { backend: msg.ref?.backend, sessionId: msg.ref?.sessionId, cwd: msg.ref?.cwd, once: msg.params?.once === true };
            // B-9a2e part 1: what VibeSpace sent ({id: rows}, the hub's record) as THIS op's own table, its reads run inside the
            // op's async scope (sentScope) so the shared module finds it there and nowhere else — two ops at once (two hubs) never
            // share one; it is reached only from the op's own work. The ack names the ids the read consulted with nothing handed (`unhanded`, an
            // op that carried `sent` only): the hub may hand them in one more ask
            const held = require('../sent-provenance.js').holdFor(msg.params?.sent);
            let result;
            await sentScope().run(held, async () => {
              if (m === 'page') result = await svc.page(ref, msg.params || {});
              else if (m === 'turnmap') result = await svc.turnmap(ref);
              else if (m === 'searchIndexed') result = await svc.searchIndexed(ref, String(msg.params?.q || ''));
              else if (m === 'status') result = await svc.status(ref);
              else if (m === 'taskState') result = await svc.taskState(ref);
              else if (m === 'gapInfo') { const g = await svc.gapInfo(ref); result = { gap: g.gap, hasFile: !!g.fp, ...(g.refused ? require('../transcript-service').namedRefusal(g.refused) : {}) }; }   // B-574d: a compressed record this machine does not show, by name (an older hub reads past it)
              // E1 (主开发 r8097) and THE SLAB's RESULTS ON A PAIRED MACHINE (主开发 r10681): the machine's answer to a slab ask, by the
              // shared module (src/transcript-service.js gapSlabHere): the run-snapped slab (`snap`), its open calls' results when the hub
              // asks `results`, every cause by name; an older hub's ask gets the release's slab
              else if (m === 'gapSlab') result = await svc.gapSlabHere(ref, msg.params || {});
              else if (m === 'searchFull') {
                const g = await svc.gapInfo(ref);
                // AWAIT: searchFull became async when the seek family switched
                // (2.293.0) — an un-awaited Promise serializes as `{}` and the
                // parity suite caught exactly that. Any service method that
                // gains async-ness must be re-checked at THIS call site.
                result = g.fp ? await svc.searchFull(ref, g.fp, String(msg.params?.q || '')) : { matches: [], truncated: false };
              }
              else if (m === 'fullTurnmap') {
                const g = await svc.gapInfo(ref);
                { const t = g.fp ? await svc.fullTurnmap(ref, g.fp, g.gap, { talk: msg.params?.talk === true }) : []; result = { turns: t, ...(t && t.unjudged ? { unjudged: t.unjudged } : {}), ...(g.gap || {}) }; }   // E3 r7410 (7): the code word crosses the text reply
              }
              // lane chat-attachments-persist (the cut): a picture read from the record it came in, by the SAME reader the hub
              // runs (src/transcript-picture.js); the hub asks only an agent whose hello-ack names 'transcript-picture'
              else if (m === 'picture') result = await svc.pictureHere(ref, { agent: msg.params?.agent || null, key: String(msg.params?.key || ''), n: Number(msg.params?.n) });
              // E3 (lane lg-store-writes, 主开发 r7106): this machine's folds of its own transcript, folded in place in pages (the agent's loop
              // turns between them); the hub asks only an agent whose hello names 'transcript-folds'
              else if (m === 'folds') result = await svc.foldsHere(ref, { q: msg.params?.q || {} });
              else throw new Error('unknown transcript method: ' + m);
            });
            const unhanded = msg.params && msg.params.sent ? [...held.unhanded] : [];
            const buf = Buffer.from(JSON.stringify(result), 'utf-8');
            mux.control({ op: 'fs-result', id: rid, size: buf.length, sending: buf.length, ...(unhanded.length ? { unhanded } : {}) });
            let sent = 0;
            const CHUNK = 65536;
            for (let o2 = 0; o2 < buf.length; o2 += CHUNK) {
              const piece = buf.subarray(o2, Math.min(o2 + CHUNK, buf.length));
              const ok = mux.data(msg.chan, piece);
              sent += piece.length;
              if (!ok) await waitWritable(msg.chan);
              else await new Promise((r2) => setImmediate(r2));
            }
            mux.control({ op: 'fs-done', id: rid, chan: msg.chan, sent });
          } catch (e) { mux.control({ op: 'fs-result', id: msg.id, error: e.message }); }
        })();
        return;
      }
      if (msg.op === 'pool-orders') {
        try {
          sealedOrders.set(msg.orders || null);
          // executions from a server-down window ride the reply — pushing at
          // hello RACED the client's control-routing installation (observed)
          const rep = sealedOrders.pendingReport();   // B-5278 unit 2: bounded; what was not written, or cut, said with it
          mux.control({ op: 'pool-orders-ok', id: msg.id, events: rep.events, ...(rep.dropped ? { eventsDropped: rep.dropped } : {}), ...(rep.cut ? { eventsCut: true } : {}), ...(rep.more ? { eventsMore: rep.more } : {}), ...(rep.torn ? { eventsTorn: rep.torn } : {}), reportAck: rep.ack });   // (r1155) the token its ack hands back
        } catch (e) { mux.control({ op: 'pool-orders-ok', id: msg.id, error: e.message }); }
        return;
      }
      if (msg.op === 'pool-orders-log-ack') {
        sealedOrders.clearReport(msg.report || null);   // (r1155) the report it names, or the last one (an older hub)
        return;
      }
      if (msg.op === 'place-secret') {
        // THE one sanctioned secret channel on this transport (design
        // §Account split / place-secret): value arrives base64 on chan 0,
        // lands ATOMICALLY as a 0600 file — the old fsWrite-then-chmod pair
        // left a mode-race window where the key sat world-readable. Path must
        // be absolute and inside $HOME (a secret never lands outside the
        // user's own tree).
        try {
          const dest = String(msg.path || '');
          const home = process.env.HOME || require('os').homedir();
          const norm = path.resolve(dest);
          if (!norm.startsWith(home + path.sep)) throw new Error('secret path must be inside $HOME');
          fs.mkdirSync(path.dirname(norm), { recursive: true, mode: 0o700 });
          const buf = Buffer.from(String(msg.data || ''), 'base64');
          DFILE.writeDurable({ fs, file: norm, tmp: norm + '.tmp-' + process.pid, data: buf, mode: 0o600, log, what: 'a secret file the hub handed' });   // mode at open — never a chmod window; B-93e7: one sync before its name
          mux.control({ op: 'secret-result', id: msg.id, ok: true, path: norm });
        } catch (e) { mux.control({ op: 'secret-result', id: msg.id, error: e.message }); }
        return;
      }
      // lane-pairing ③ (THREE-TOUCH: reply `dial-status-result` by id, the capability in the hello-ack, no watch):
      // the device's own record of every dial outcome (state/dial-status.json — never the token)
      if (msg.op === 'dial-status') { mux.control({ op: 'dial-status-result', id: msg.id, status: readDialStatus() }); return; }
      if (msg.op === 'design-fs') {
        // The Design window's folder reads + its user.json write (dc-twins M1) via THE shared module (src/design-fs.js)
        // — the same code the hub runs for device #0, node fs only (a Windows agent serves it too). The hub's sh script
        // is the fallback rung for daemon-less ssh hosts only.
        (async () => {
          try {
            const dfs = require('./../design-fs.js');
            mux.control({ op: 'design-fs-result', id: msg.id, result: dfs.toWire(await dfs.run(msg.action, msg.params || {})) });
          } catch (e) { mux.control({ op: 'design-fs-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      // r1636: THE FOLDER FIELD's facts, collected HERE over the hub's plan (src/dir-collect.js) and answered ONCE, within the op's byte
      // cap (answer-caps 'dir-collect'): over it, the reply is cut by the collector's own rule (the index first, said as partial)
      if (msg.op === 'dir-collect') {
        (async () => {
          try {
            const DCm = require('../dir-collect.js'), H = dirHandleOf();
            // r2974: THE COLLECTOR SAYS WHETHER IT CAN SERVE — asked alone (`state`, the hub's look behind its answers while it serves this
            // machine by the release's road), and before every ask and at its reply: no usable worker (`gone`), or its one read out past
            // THIS ask's budget (`held`), is refused BY NAME (`collector-stuck`, with the state) — never «busy», never a late shape that
            // cannot come true
            if (msg.state === true) { mux.control({ op: 'dir-collect-result', id: msg.id, state: H.state() }); return; }
            const stuckNo = (s) => mux.control({ op: 'dir-collect-result', id: msg.id, error: `the folder field's collector on this machine cannot serve (${s.why}${s.ms ? ', ' + s.ms + ' ms' : ''})`, code: 'collector-stuck', state: s });
            // r1633 (1): a late ask's wait is ended at once by its field's newer ask — `dir-collect-end` names it by the ask's own key
            const ac = typeof msg.key === 'string' && msg.key ? new AbortController() : null;
            if (ac) { dirWaits.set(msg.key, ac); if (dirWaits.size > 64) dirWaits.delete(dirWaits.keys().next().value); }
            try {
              const plan = { ...(msg.plan || {}) }, b = Number(plan.budgetMs);
            plan.budgetMs = Number.isFinite(b) && b > 0 ? Math.min(b, 2000) : 450;   // the reply's own bound: at most 2 s whatever a hub asks
            const s0 = H.state({ boundMs: plan.budgetMs });   // r2974: one read out past THIS ask's budget, or no usable worker ⇒ by name
            if (!s0.live) { stuckNo(s0); return; }
            if (!dirMounts.at) await Promise.race([dirMountsRefresh(), new Promise((r) => setTimeout(r, 300))]);   // the first ask knows the mounts
            H.begin();
            let facts; try { facts = DCm.cutToCap(await dirCollectorOf().collect(plan, { signal: ac ? ac.signal : null }), DCm.COLLECT_CAP_BYTES); } finally { H.end(); }
              // …and at its reply: an answer still missing what a stuck turn holds is refused by name too (the release's road answers it whole)
              const s1 = H.state({ boundMs: plan.budgetMs });
              if (!s1.live && DCm.incomplete(facts)) { stuckNo(s1); return; }
              mux.control({ op: 'dir-collect-result', id: msg.id, facts });
              if (Date.now() - dirMounts.at >= 5000) dirMountsRefresh();   // behind the answer
            } finally { if (ac) dirWaits.delete(msg.key); }
          } catch (e) { mux.control({ op: 'dir-collect-result', id: msg.id, error: String((e && e.message) || e).slice(0, 200), ...(e && typeof e.code === 'string' ? { code: e.code } : {}) }); }
        })();
        return;
      }
      if (msg.op === 'dir-collect-end') {
        const ac = typeof msg.key === 'string' ? dirWaits.get(msg.key) : null;
        if (ac) { dirWaits.delete(msg.key); ac.abort(); }
        mux.control({ op: 'dir-collect-end-result', id: msg.id, ended: !!ac });
        return;
      }
      if (msg.op === 'sysinfo') {
        // Machine snapshot via THE shared implementation (src/sysinfo.js) —
        // the same module the server runs for device #0, executed where the
        // facts live. This retires the ssh script's separate interpretation
        // (the script remains the fallback rung for daemon-less ssh hosts):
        // the local/remote memory-semantics drift (working set vs raw
        // memory.current — the false-100% incident) is exactly what one
        // implementation makes impossible. Bonus over the script: a
        // CONTAINERIZED machine reports its cgroup limit, not the host's.
        (async () => {
          try {
            const si = require('./../sysinfo.js');
            const r = await si.read(process.env.HOME || require('os').homedir());
            // op REQUIRED on the reply: the client routes by an id-keyed op
            // set (the 2.300.0 three-touch rule); an op-less reply times out.
            mux.control({ op: 'sysinfo-result', id: msg.id, ...r });
          } catch (e) { mux.control({ op: 'sysinfo-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'desktop-apps-list') {
        // the installed-apps list, owner 2026-10-11: the apps INSTALLED here, listed by witness (the Start Menu + the registry's Uninstall
        // keys on Windows, /Applications on macOS) through THE shared module (src/installed-apps.js) — bounded on this
        // machine (its budget kills the script), answered with the op on the reply (the id-keyed routing set)
        (async () => {
          try {
            const IA = require('./../installed-apps.js');
            mux.control({ op: 'desktop-apps-list-result', id: msg.id, result: await IA.listInstalled({ platform: process.platform, home: process.env.HOME || process.env.USERPROFILE || require('os').homedir(), budgetMs: msg.budgetMs, env: spawnEnv() }) });
          } catch (e) { mux.control({ op: 'desktop-apps-list-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'peer-state') {
        // B-95fc U1: IS THAT CONVERSATION RUNNING HERE, AND IS ITS INBOX OPEN — this machine answers for its own inbox, by the SAME
        // shared lookup the hub's local rung reads (src/peer-messaging.js lookupPeer): a record that passes ⇒ live with its inbox; a
        // record whose pid lives but whose socket is not served yet ⇒ live, a CLI still starting; none ⇒ not running here
        try {
          // ONE body with the fast suite (peerStateOf); a registry folder that cannot be read answers an ERROR — unknown, never «not running»
          const st = require('./../peer-messaging.js').peerStateOf(msg.cid);
          mux.control({ op: 'peer-state-result', id: msg.id, live: st.live, inbox: st.inbox });
        } catch (e) { mux.control({ op: 'peer-state-result', id: msg.id, error: String((e && e.message) || e) }); }
        return;
      }
      if (msg.op === 'peer-post') {
        // Cross-machine conversation delivery (2.362.0, B-dfd2): the hub asks
        // THIS machine to post one message into a conversation whose CLI runs
        // here — same shared findPeer+postToPeer as the hub's local rung, run
        // where the inbox socket actually lives. The CLI applies its own
        // inbound controls; we never bypass a hold.
        // B-95fc U2 (capability 'peer-post-wait'): a hand-over to a conversation the hub just RESUMED here carries `inboxWaitMs` — this
        // machine waits for ITS OWN registry record of that conversation (the shared bounded poll, never a watch; it ends when this
        // link is destroyed — nobody to answer, nothing posted) and then posts ONCE; past the bound it answers inbox_not_open.
        (async () => {
          try {
            // ONE body with the fast suite (src/peer-messaging.js peerPostAnswer): the wait is named `inboxWaitMs`, apart from a
            // request's own `waitMs` (the client's bound reads that first); a destroyed link ends the wait — nothing posted, no answer
            const a = await require('./../peer-messaging.js').peerPostAnswer({ cid: msg.cid, text: msg.text, inboxWaitMs: msg.inboxWaitMs }, { alive: () => !mux._dead });
            if (!a) return;
            mux.control({ op: 'peer-post-result', id: msg.id, ...a });
          } catch (e) { mux.control({ op: 'peer-post-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'opencode-serve') {
        // The OpenCode serve on THIS machine (S9 remainder piece (e), B-eac2).
        // The daemon bundles src/opencode-serve.js, so the serve is located /
        // started and every op runs WHERE THE STORE IS -- the hub only names
        // the machine and the op.
        // ONE facts singleton PER DAEMON PROCESS, held in a module-level
        // variable (`ocFacts`) and NOT on `this`: inside a Mux control handler
        // `this` is the MUX — i.e. the CONNECTION — so a per-`this` cache is
        // re-created on every reconnect, and each new install() arms another
        // live lane (an SSE subscription + fs.watch handles) while the old one
        // keeps running. A dial-out device reconnects on every link blip; the
        // leak is silent and unbounded. The keeper, caches and event lane must
        // live as long as the daemon, exactly as they do on the hub.
        (async () => {
          try {
            const oc = require('./../opencode-serve.js');
            const { runOpencodeOp } = require('./../opencode-remote.js');
            ocStart = serveStartOf(msg.start, niceProgram());   // B-460d's last part: each op says the hub's verdict NOW
            if (!ocFacts) {
              ocFacts = oc.install({
                dataDir: path.join(process.env.HOME || require('os').homedir(), '.vibespace'),
                command: () => process.env.OPENCODE_CMD || 'opencode',
                versionOf: (cmd) => oc.versionKeptThere(cmd, process.env),
                two: require('./../opencode-two.js').reader({ command: () => process.env.OPENCODE_CMD || 'opencode', env: () => process.env, cwd: () => { const base = path.join(process.env.HOME || require('os').homedir(), '.vibespace'); return oc.ensureServeCwd(base).then((r) => r.dir); } }),   // 主开发 r19496: a program of version 2 is asked by its own words, here by this agent itself
                env: () => process.env,
                log: { warn: (m) => log(String(m)), error: (m) => log(String(m)) },
                stopOnExit: true,
                // a device's serve is wanted exactly when the hub asks for it:
                // there is no plugin panel here, and an op that could never
                // start the serve would make every remote action a dead end
                autostart: true,
                // r3675: no person's Start on this machine — a damaged record's words name what works here (remove the record)
                personStart: false,
                // B-460d's last part (主开发 r4369): the start the hub last handed, read at each serve start (the hook the hub's own serve takes)
                startPrefix: () => ocStart,
              });
            }
            const r = await runOpencodeOp(ocFacts, String(msg.action || ''), msg.params || {});
            // op REQUIRED on the reply (the 2.300.0 three-touch rule)
            mux.control({ op: 'opencode-serve-result', id: msg.id, result: r });
          } catch (e) { mux.control({ op: 'opencode-serve-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'browser-serve') {
        // A profile browser on THIS machine (agent browser P4, design §7.3 /
        // D5 (b)): the daemon bundles src/browser-serve.js and runs the very
        // same runBrowserServeOp() the hub runs for device #0 — start /
        // status / stop / cdp-url / version, WHERE the browser lives. The hub
        // only names the profile; this machine composes and owns the
        // directory, and the CDP url it answers is its own loopback (the hub
        // tcpForwards the port). ONE facts singleton per daemon PROCESS, in a
        // module-level variable and never on `this` (= the CONNECTION — see
        // the opencode-serve handler for the reconnect leak this avoids).
        (async () => {
          try {
            const bsv = require('./../browser-serve.js');
            if (!bsFacts) bsFacts = bsv.install({ env: daemonEnv(process.env), homeDir: process.env.HOME || require('os').homedir(), log: { warn: (m) => log(String(m)), error: (m) => log(String(m)) } });
            const r = await bsv.runBrowserServeOp(bsFacts, String(msg.action || ''), msg.params || {});
            // op REQUIRED on the reply (the 2.300.0 three-touch rule)
            mux.control({ op: 'browser-serve-result', id: msg.id, result: r });
          } catch (e) { mux.control({ op: 'browser-serve-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'desktop-serve') {
        // A desktop application on THIS machine (desktop apps lane C1, design
        // §3.5 / D5 / D8): the daemon bundles src/desktop-serve.js and runs the
        // very same runDesktopServeOp() the hub runs for device #0 — facts /
        // launch / stop / status / list / windows / fit / keep-alive /
        // relaunch, WHERE the app lives, against the device-held record
        // (~/.vibespace/desktop-apps.json). The picture port it answers is its
        // own loopback (the hub tcpForwards it). ONE machine keeper per daemon
        // PROCESS (module-level, never on `this` = the connection).
        (async () => {
          try {
            const dsv = require('./../desktop-serve.js');
            const r = await dsv.runDesktopServeOp(await desktopServe(), String(msg.action || ''), msg.params || {});
            // op REQUIRED on the reply (the 2.300.0 three-touch rule)
            mux.control({ op: 'desktop-serve-result', id: msg.id, result: r });
          } catch (e) { mux.control({ op: 'desktop-serve-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      // lane machine-app-crop (THREE-TOUCH: this handler, `window-track` / `window-pin` in the hello-ack, the client's gated
      // methods): ONE app's window on THIS machine — found by the launched process (or its start time), its rectangle
      // followed (`watch`: each change pushed as `window-rect` by `wid`, the unsolicited branch on the hub), kept on top —
      // through THE shared module (src/machine-window.js) with this daemon's spawn. Bounded: the finding look ends at its
      // wait, a watch ends with its window, its link, or `window-untrack`.
      if (msg.op === 'window-track') {
        const MW = require('./../machine-window.js');
        const wid = msg.watch ? String(msg.wid || '').slice(0, 80) : '';
        if (wid && windowWatches.has(wid)) windowWatches.get(wid).h.stop();
        const rec = { owner: mux, h: null, last: null, pinned: false };
        rec.h = MW.runWindowTrack({ platform: process.platform, params: msg, spawn: require('child_process').spawn, env: spawnEnv(), mac: macWindowLook,
          onAnswer: (a, first) => { rec.last = a; try { mux.control(first ? { op: 'window-track-result', id: msg.id, result: a } : { op: 'window-rect', wid, result: a }); } catch { } },
          onEnd: () => { if (wid && windowWatches.get(wid) === rec) windowWatches.delete(wid); if (rec.pinned) unpinWindow(rec); } });
        if (wid && !rec.h.stopped) windowWatches.set(wid, rec);
        return;
      }
      // lane desktop-v2-entry: THIS machine's screen table (a Mac's screen helper / Screen.AllScreens) for the display picker — one bounded look
      if (msg.op === 'display-facts') {
        require('./../machine-window.js').readDisplayFacts({ platform: process.platform, execFile: require('child_process').execFile, env: spawnEnv(), mac: macWindowLook })
          .then((r) => mux.control({ op: 'display-facts-result', id: msg.id, result: r }), (e) => mux.control({ op: 'display-facts-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      // lane remoteapp-r1b (design q-024 r1 §1.4 — THREE-TOUCH: this handler, `remoteapp-facts` in the hello-ack, the client's gated
      // method): THIS machine's Remote Desktop facts for the RemoteApp settings card — one bounded READ-ONLY look through THE
      // shared runner (src/remoteapp-facts.js), refused by name off Windows; answered with the op on the reply
      if (msg.op === 'remoteapp-facts') {
        require('./../remoteapp-facts.js').readRemoteappFacts({ platform: process.platform, execFile: require('child_process').execFile, env: spawnEnv() })
          .then((r) => mux.control({ op: 'remoteapp-facts-result', id: msg.id, result: r }), (e) => mux.control({ op: 'remoteapp-facts-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      // lane stream-p1a-transport (design q-041 r2 — THREE-TOUCH: these handlers, `stream-offer` / `input-events` in the hello-ack,
      // the client's gated methods and its push branch for `stream-ice` / `stream-stats`): THIS machine's WebRTC stream sessions
      // (werift, the source, the relay — src/agentd/stream-host.js) and THE input injector, each answered with `op` on the reply;
      // the offer's ICE candidates follow its reply as pushes (replied() releases the ones gathered while it was made)
      if (msg.op === 'stream-offer') {
        streamHostOf().offer(msg, mux).then((r) => { mux.control({ op: 'stream-offer-result', id: msg.id, result: r }); if (r && r.ok) streamHostOf().replied(r.sid); }, (e) => mux.control({ op: 'stream-offer-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'stream-answer') { streamHostOf().answer(msg).then((r) => mux.control({ op: 'stream-answer-result', id: msg.id, result: r }), (e) => mux.control({ op: 'stream-answer-result', id: msg.id, error: String((e && e.message) || e) })); return; }
      if (msg.op === 'stream-stop') { mux.control({ op: 'stream-stop-result', id: msg.id, stopped: streamHost ? streamHost.stop(String(msg.sid || ''), /^[a-z_]{1,40}$/.test(String(msg.why || '')) ? msg.why : 'stopped') : false }); return; } // why: the end's name (lane stream-window-fixes)
      if (msg.op === 'stream-stats') { mux.control({ op: 'stream-stats-result', id: msg.id, result: streamHostOf().stats(msg, mux) }); return; }
      // lane speaker-passthrough-v1 (THREE-TOUCH: this handler, `stream-audio` in the hello-ack, the client's gated streamAudio): the
      // strip's 「声音」 — THE capture of this machine's sound for one stream session, on or off (src/agentd/stream-host.js audio)
      if (msg.op === 'stream-audio') { streamHostOf().audio(msg).then((r) => mux.control({ op: 'stream-audio-result', id: msg.id, result: r }), (e) => mux.control({ op: 'stream-audio-result', id: msg.id, error: String((e && e.message) || e) })); return; }
      // lane stream-p1b-screen (THREE-TOUCH: this handler, `stream-facts` / `stream-screen` in the hello-ack, the client's gated
      // streamFacts): THIS machine's screen facts — each display's HDR state + SDR white level + the DXGI output, the ffmpeg
      // found and what it can do, the primary display's plan — one bounded look (memo 30 s; `force` re-reads)
      // lane stream-mic-road (THREE-TOUCH: this handler, `stream-mic` in the hello-ack, the client's gated streamMic): THIS
      // machine's microphone road — `facts` (the virtual microphone's state, the defaults; `prepare` builds and stages a Mac's
      // plug-in for the install row) or `action: 'default'` (`to: virtual | restore` — 「设为默认麦克风」 / 「改回」), answered with `op`
      if (msg.op === 'stream-mic') {
        const m = micOf();
        (msg.action === 'default' ? m.setDefault({ to: msg.to }) : m.facts({ force: !!msg.force, prepare: !!msg.prepare })).then((r) => mux.control({ op: 'stream-mic-result', id: msg.id, result: r }), (e) => mux.control({ op: 'stream-mic-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'stream-facts') {
        streamScreenOf().facts({ force: !!msg.force }).then((r) => mux.control({ op: 'stream-facts-result', id: msg.id, result: r }), (e) => mux.control({ op: 'stream-facts-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      // lane stream-p2w-build (THREE-TOUCH: this handler, `stream-windows` in the hello-ack, the client's gated streamWindows —
      // int304: its own word, since a .301–.303 agent already says `stream-window` without this op): THIS machine's application
      // windows for the picker (the vibespace-wgc helper's facts, filtered by src/stream-window.js windowPickRows), or `restore` =
      // 「还原它」 (ShowWindow SW_SHOWNOACTIVATE — a minimized window back, never the focus). A Mac's: its screen helper's facts
      // (src/agentd/stream-mac.js windows — the same rows; the ONE picker door of both platforms, int304)
      if (msg.op === 'stream-windows') {
        const sw = windowsOf();
        (msg.restore != null ? sw.restore(String(msg.restore)) : sw.windows()).then((r) => mux.control({ op: 'stream-windows-result', id: msg.id, result: r }), (e) => mux.control({ op: 'stream-windows-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      // lane stream-mac-stall (THREE-TOUCH: this handler, `settings-open` in the hello-ack, the client's gated settingsOpen): the
      // strip's 「打开系统设置」 shows that pane ON the Mac (src/agentd/stream-mac.js openSettings — `open` its deep link, no grant);
      // a machine that is no Mac has no such source: not_mac
      if (msg.op === 'settings-open') {
        const sc = streamScreenOf();
        if (!sc || typeof sc.openSettings !== 'function') { mux.control({ op: 'settings-open-result', id: msg.id, result: { ok: false, code: 'not_mac', error: 'System Settings is a Mac\'s' } }); return; } // lane machine-needs-at-pairing pick 2: a Windows screen source opens its Settings pages too
        // B-cef0 U1 (THREE-TOUCH: this handler, `settings-reveal` in the hello-ack, the client's gated settingsOpen): `reveal: 'helper'`, its ONE
        // value, asks the Mac's source for the Finder half too (its own fixed path); a source with no such half (Windows) says so by name
        const reveal = msg.reveal === 'helper' ? 'helper' : null;
        sc.openSettings(String(msg.pane || ''), { reveal }).then((r) => (reveal && r && r.ok && !r.opened && !r.failed ? { ...r, opened: ['settings'], failed: { finder: { code: 'not_mac', error: 'a Finder window is a Mac\'s' } } } : r)).then((r) => mux.control({ op: 'settings-open-result', id: msg.id, result: r }), (e) => mux.control({ op: 'settings-open-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      // lane desktop-handover (THREE-TOUCH: these handlers, `desktop-grab` / `desktop-input` in the hello-ack, the client's gated
      // desktopGrab / desktopInput): an agent the owner HANDED this machine's desktop to (the hub decides who — never this agent)
      // reads ONE still of the stream session's display and sends ITS records into that session's own sink (src/agentd/stream-host.js
      // input — the same onInput as the page's `input` data channel)
      if (msg.op === 'desktop-grab') {
        streamHostOf().still(msg).then((r) => mux.control({ op: 'desktop-grab-result', id: msg.id, result: r }), (e) => mux.control({ op: 'desktop-grab-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'desktop-input') {
        streamHostOf().input(msg).then((r) => mux.control({ op: 'desktop-input-result', id: msg.id, result: r }), (e) => mux.control({ op: 'desktop-input-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'input-events') {
        const SM = require('./../stream-model.js');
        const all = (Array.isArray(msg.events) ? msg.events : []).slice(0, 200).map((e) => SM.inputEventOf(e));
        const good = [], refused = [];
        all.forEach((e, i) => { if (e.refused) refused.push({ i, code: e.refused }); else good.push({ i, e }); });
        const inj = injectorOf();
        inj.inject(good.map((g) => g.e)).then((r) => mux.control({ op: 'input-events-result', id: msg.id, result: { ok: !!r.ok && !refused.length, n: r.n, kind: inj.kind, refused: [...refused, ...(r.refused || []).map((x) => ({ ...x, i: good[x.i] ? good[x.i].i : x.i }))].sort((a, b) => a.i - b.i) } }),
          (e) => mux.control({ op: 'input-events-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'window-untrack') { const rec = windowWatches.get(String(msg.wid || '')); if (rec) rec.h.stop(); mux.control({ op: 'window-untrack-result', id: msg.id, stopped: !!rec }); return; }
      if (msg.op === 'window-pin') {
        const rec = windowWatches.get(String(msg.wid || ''));
        if (!rec || !rec.last || rec.last.state !== 'found') { mux.control({ op: 'window-pin-result', id: msg.id, result: { ok: false, code: 'not_tracked', error: 'that window is not followed here (it closed, or its watch ended)' } }); return; }
        const on = !!msg.on;
        require('./../machine-window.js').pinWindow({ platform: process.platform, hwnd: rec.last.hwnd, pid: rec.last.pid, bundle: rec.last.bundle, on, execFile: require('child_process').execFile, env: spawnEnv() })
          .then((r) => { if (r && r.ok) rec.pinned = !!r.pinned; mux.control({ op: 'window-pin-result', id: msg.id, result: r }); }, (e) => mux.control({ op: 'window-pin-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'settings-merge') {   // B-e7c0 (r723): the person's own settings file merged HERE (this machine places, reads and names the file; 0600)
        machineProbes.settingsMergeOp(msg, { dir: SETTINGS_DIR, write: (file, text) => fs.promises.writeFile(file, text, { mode: 0o600, flag: 'wx' }) }).then((r) => mux.control({ op: 'settings-merge-result', id: msg.id, ...r }), (e) => mux.control({ op: 'settings-merge-result', id: msg.id, ok: false, reason: 'failed', error: String((e && e.message) || e).slice(0, 200) }));
        return;
      }
      if (msg.op === 'left-behind-end') {   // B-69a7 (b): a PERSON's press on a paired machine's line — the hub's own press (src/left-behind.js endListed), run HERE: each row re-proven, the pid alone signalled
        const lbSid = typeof msg.sid === 'string' && /^[\w-]+$/.test(msg.sid) ? msg.sid : '';
        const lbKeep = process.env.VIBESPACE_KEEPER_DIR || path.join(os.homedir(), '.vibespace', 'run');
        const lbRecords = lbSid ? [path.join(SESS_DIR, lbSid + '.json'), path.join(lbKeep, lbSid + '.json'), path.join(lbKeep, lbSid + '.attach')] : [];
        require('./../left-behind.js').endLeftOp(msg, { records: lbRecords, keep: dsKeeper && typeof dsKeeper.liveRecords === 'function' ? dsKeeper.liveRecords().flatMap((r) => Object.values(r.pids || {})) : [] }).then((r) => mux.control({ op: 'left-behind-end-result', id: msg.id, ...r }), (e) => mux.control({ op: 'left-behind-end-result', id: msg.id, ok: false, reason: 'failed', error: String((e && e.message) || e).slice(0, 200) }));
        return;
      }
      if (msg.op === 'left-behind') {   // B-69a7: READ-ONLY — the same read as the hub's (src/left-behind.js), this agent's own tree and its desktop apps held out, the chain known by its records
        const lbSid = typeof msg.sid === 'string' && /^[\w-]+$/.test(msg.sid) ? msg.sid : '';   // the conversation's records here: its pipe session's meta, its keeper's meta
        const lbKeep = process.env.VIBESPACE_KEEPER_DIR || path.join(os.homedir(), '.vibespace', 'run');
        const lbRecords = lbSid ? [path.join(SESS_DIR, lbSid + '.json'), path.join(lbKeep, lbSid + '.json'), path.join(lbKeep, lbSid + '.attach')] : [];   // + the keeper's attach client (a reconnect's)
        require('./../left-behind.js').leftBehindOp(msg, { records: lbRecords, canEnd: (() => { try { return policyVerdict({ op: 'left-behind-end' }).ok === true; } catch { return false; } })(), keep: dsKeeper && typeof dsKeeper.liveRecords === 'function' ? dsKeeper.liveRecords().flatMap((r) => Object.values(r.pids || {})) : [] }).then((r) => mux.control({ op: 'left-behind-result', id: msg.id, ...r }), (e) => mux.control({ op: 'left-behind-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'proc-list') {
        // Full process table for the System panel's process manager
        // (2.354.0) — same shared module as the sysinfo op; successive calls
        // from the panel poll give sampleProcCpu its delta baseline, so the
        // CPU% column is live on remote machines exactly like local.
        (async () => {
          try {
            const si = require('./../sysinfo.js');
            const r = await si.listProcs({ max: Number(msg.max) || 350 });
            mux.control({ op: 'proc-list-result', id: msg.id, ...r });
          } catch (e) { mux.control({ op: 'proc-list-result', id: msg.id, error: String(e.message || e) }); }
        })();
        return;
      }
      if (msg.op === 'quota-refresh') {
        // THE ONE device op allowed to reach the vendor API (design §Quota
        // refresh origin, decision 2026-08-10): the human-gated read-only
        // quota query runs ON the machine that holds the login, so the token
        // is used from the same IP its CLI sessions use — the
        // token-appears-from-a-foreign-IP signal the server-side fetch
        // carried is gone. GATES (mirrored in scripts/test-vendor-whitelist):
        // ① humanGated must be EXPLICITLY true (the server only sets it from
        //   the click-gated route — a scheduler can never reach this op);
        // ② daemon-side 60s throttle per credential source (belt on top of
        //   the server's own throttle);
        // ③ READ-ONLY token peek — never refreshes, never writes; expired ⇒
        //   honest 'no valid token' (the CLI refreshes it on its own turn).
        (async () => {
          try {
            if (msg.humanGated !== true) throw new Error('quota-refresh requires humanGated');
            const os2 = require('os');
            const home = process.env.HOME || os2.homedir();
            const credsPath = msg.subDir
              ? path.join(home, '.vibespace', 'subs', String(msg.subDir).replace(/[^\w.-]/g, ''), '.credentials.json')
              : path.join(home, '.claude', '.credentials.json');
            this._quotaAt = this._quotaAt || new Map();
            const at = this._quotaAt.get(credsPath) || 0;
            if (Date.now() - at < 60000) throw new Error('throttled (60s)');
            // B-5e0d: the reply carries its REASON (`refused`) — the hub's page words come from this answer, never a second look
            // through the shell
            let creds; try { creds = JSON.parse(fs.readFileSync(credsPath, 'utf-8')); } catch { throw Object.assign(new Error('no credentials on this machine'), { refused: 'no-valid-login' }); }
            const oauth = creds?.claudeAiOauth;
            const token = oauth?.accessToken;
            if (!token || (oauth.expiresAt && oauth.expiresAt < Date.now() + 60000)) throw Object.assign(new Error('no valid token (expired tokens are never refreshed here)'), { refused: 'no-valid-login' });
            // B-5e0d: THE USAGE BEARER LAW (kb-design-lessons §9; login-expiry usageBearerOk's rule, by SHAPE): only the CLI's own
            // login token — a refresh token beside it — is ever this request's Bearer; a long-lived one makes NO vendor request
            // (asked after the expiry: an expired token stays «no valid token», as test-device-secret-quota pins it). The passive
            // cache below still rides the reply (pure file reads — the hub's only road for it), with no reading; the hub asks the
            // law itself before it calls this op (its own peek of the same file refuses the long-lived token by name)
            const bearerOk = !!oauth.refreshToken;
            let usage = null, roles = null;
            if (bearerOk) {
              // stamp only when a vendor call is actually about to happen (the
              // 2.271.0 lesson: a failed precondition must not burn the slot)
              this._quotaAt.set(credsPath, Date.now());
              const get = (p2) => new Promise((resolve, reject) => {
                const req = require('https').request({
                  host: 'api.anthropic.com', path: p2, method: 'GET',
                  headers: { Authorization: 'Bearer ' + token, 'anthropic-beta': 'oauth-2025-04-20' },
                  timeout: 15000,
                }, (res) => {
                  let body = '';
                  res.on('data', (c) => { if (body.length < 262144) body += c; });
                  res.on('end', () => resolve({ status: res.statusCode, body }));
                });
                req.on('timeout', () => { req.destroy(new Error('vendor timeout')); });
                req.on('error', reject);
                req.end();
              });
              usage = await get('/api/oauth/usage');
              if (usage.status === 200) { try { roles = await get('/api/oauth/claude_cli/roles'); } catch { } }
            }
            // B-0f13 read path: ship the PASSIVE statusline cache alongside —
            // pure file reads (the remote vibespace-usage hook writes them),
            // zero extra vendor calls. The server merges fetchedAt-guarded.
            // B-5278 unit 2, the last piece: the ssh twin's own bound (answer-caps passivePick: the first 64 by name, none over
            // 64 KiB, read through a bounded read); what was left out is counted (`passiveLeft`)
            const { passive, left: passiveLeft } = readPassive(path.join(home, '.vibespace', 'usage-cache'));   // B-5278 (r1135): the twin's one rule
            mux.control({ op: 'quota-result', id: msg.id, usage, roles, ts: Date.now() /* B-8119: the clock those files are stamped by */, passive, ...(passiveLeft ? { passiveLeft } : {}), ...(bearerOk ? {} : { refused: 'long-lived' }) });
          } catch (e) { mux.control({ op: 'quota-result', id: msg.id, error: e.message, ...(e.refused ? { refused: e.refused } : {}) }); }
        })();
        return;
      }
      if (msg.op === 'probe-cli') {
        (msg.dtach === true ? machineProbes.dtachFact({ env: spawnEnv() }).then((dtach) => ({ dtach }))   // B-fb3d: asked for that one fact, with the PATH open-session starts a terminal with (a hub asks it only of an agent with the word 'dtach-fact')
          : msg.level === true   // B-24e2: asked for the background signal of its own binary (an older hub never sends the flag)
          ? machineProbes.cliFacts({ helper: msg.helper && typeof msg.helper === 'object' ? { cwd: msg.helper.cwd, ownFile: msg.helper.ownFile } : null, level: true, version: typeof msg.version === 'string' ? msg.version : null })
          : machineProbes.cliFacts({ helper: msg.helper && typeof msg.helper === 'object' ? { cwd: msg.helper.cwd, ownFile: msg.helper.ownFile } : null,
            programs: msg.programs && typeof msg.programs === 'object' ? { rows: require('../program-facts.js').rowsFor(msg.programs.names, require('../harnesses/index.js')), force: msg.programs.force === true, finder: msg.programs.finder !== false, fronts: msg.programs.fronts, env: spawnEnv() } : null })).then(   // B-77ed: a start's files · row B-6631: the agent programs by name (asked only of an agent with the word 'probe-programs')
          (facts) => mux.control({ op: 'probe-result', id: msg.id, facts }),
          (e) => mux.control({ op: 'probe-result', id: msg.id, error: e.message }));
        return;
      }
      if (msg.op === 'program-act') {   // row B-6631: an agent program made new, or taken off, here (src/agentd/program-act.js)
        const PA = this._programActs || (this._programActs = require('./program-act.js').create({ env: spawnEnv, log }));
        PA.ask(msg).then((result) => mux.control({ op: 'program-act-result', id: msg.id, result }), (e) => mux.control({ op: 'program-act-result', id: msg.id, error: String((e && e.message) || e) }));
        return;
      }
      if (msg.op === 'probe-sandbox') {   // lane lg-providers (主开发 r5751): THIS machine's command-sandbox fact (src/machine-probes.js nestedProcFact)
        machineProbes.nestedProcFact().then(
          (facts) => mux.control({ op: 'probe-result', id: msg.id, facts }),
          (e) => mux.control({ op: 'probe-result', id: msg.id, error: e.message }));
        return;
      }
      if (msg.op === 'probe-creds') {
        machineProbes.credsFacts().then(
          (facts) => mux.control({ op: 'probe-result', id: msg.id, facts }),
          (e) => mux.control({ op: 'probe-result', id: msg.id, error: e.message }));
        return;
      }
      if (msg.op === 'run-cmd') {
        try {
          const { execFile } = require('child_process');
          // lane win-run-codepage: on win32 the streams arrive as BYTES and are decoded per the console's code page
          // (PURE XS.decodeRunOutput — valid UTF-8 stays UTF-8, else chcp's code page). lane win-run-hide-console: asked at
          // the START — ONE probe in flight serves every run meanwhile; this run reads ITS probe's answer (or one kept since):
          // a failed probe answers it with the fallback and the next run asks again.
          const win = process.platform === 'win32';
          const cpAsked = win ? consoleCodePage().ask() : null;
          // lane-exit-run-output E1: THE SHELL IS THE DEVICE'S FACT — `{shell: <line>}` runs under the interpreter THIS
          // machine has (PURE src/exit-shell.js: win32 ⇒ cmd.exe /d /s /c "<line>" + windowsVerbatimArguments, else
          // sh -lc); the hub never names it (it used to send `sh -lc` to a Windows box: ENOENT in 8 ms, read as exit 1).
          // A line cmd.exe cannot run whole (CR / LF) is refused by name BEFORE a spawn, as a spawn failure.
          const plan = typeof msg.shell === 'string' ? XS.shellPlan(process.platform, msg.shell) : { ok: true, file: String(msg.cmd), args: (msg.args || []).map(String), windowsVerbatimArguments: false, interpreter: null };
          if (!plan.ok) { mux.control({ op: 'cmd-result', id: msg.id, code: XS.spawnExitCode(plan), spawnError: { code: plan.code, message: plan.message }, interpreter: plan.interpreter, stdout: '', stderr: '', timedOut: false, signal: null, truncated: false }); return; }
          // lane win-run-hide-console: `spawnMs` = spawn → exit, beside the hub's own `ms` — a slow run is told apart as the
          // channel vs the child (the owner's 28.3 s `echo`)
          const tSpawn = Date.now();
          const child = execFile(plan.file, plan.args, {
            windowsHide: true, timeout: Math.min(Number(msg.timeoutMs) || 10000, 30000), maxBuffer: 2 * 1024 * 1024,
            env: spawnEnv(msg.env), ...(plan.windowsVerbatimArguments ? { windowsVerbatimArguments: true } : {}), ...(win ? { encoding: 'buffer' } : {}),
          }, (err, stdout, stderr) => {
            const spawnMs = Date.now() - tSpawn;
            // lane-pairing ⑥: a command the 30 s cap killed says so (`timedOut` + the signal) — it read as a bare `code 1`.
            // verify-r1 A5: `code` is ALWAYS a number (node's maxBuffer overflow set it to the STRING
            // 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER', on which the CLI's process.exit() threw), and an output cut here
            // (1 MiB stdout / 64 KiB stderr / the 2 MiB maxBuffer) is NAMED: `truncated: true` — a clean exit 0 with a
            // silently missing tail read as the whole output.
            // lane-exit-run-output E2: a child that NEVER STARTED (an errno under a spawn syscall: ENOENT, EACCES…) is
            // NAMED — `spawnError: {code, message}` beside the shell's own exit code (127 / 126) an older hub still reads;
            // it used to fold into `code 1` with empty streams and the message dropped.
            const overflow = !!(err && err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER');
            const sf = XS.spawnFailure(err);
            const send = (cp) => {
              // lane win-run-codepage: decoded BEFORE the cut (a character is never split); POSIX keeps String() byte for byte
              const dec = win ? XS.decodeRunOutput(stdout, stderr, cp, { cut: overflow || !!(err && err.killed) }) : null;
              const so = dec ? dec.stdout : String(stdout), se = dec ? dec.stderr : String(stderr);
              mux.control({ op: 'cmd-result', id: msg.id, code: sf ? XS.spawnExitCode(sf) : err ? (Number.isInteger(err.code) ? err.code : 1) : 0, ...(sf ? { spawnError: sf } : {}), ...(plan.interpreter ? { interpreter: plan.interpreter } : {}),
                stdout: dec ? XS.cutText(so, 1024 * 1024) : so.slice(0, 1024 * 1024), stderr: dec ? XS.cutText(se, 65536) : se.slice(0, 65536), ...(dec ? { encoding: dec.encoding } : {}),
                timedOut: !!(err && err.killed && !overflow), signal: (err && err.signal) || null, truncated: overflow || so.length > 1024 * 1024 || se.length > 65536, spawnMs });
            };
            if (win) cpAsked.then((cp) => send(cp || consoleCodePage().known()), () => send(consoleCodePage().known())); else send();
          });
          STDIN.hold(child, 'run-cmd');   // r10041 line 8: held BEFORE the bytes are handed — its callback above stays the call's answer
          if (msg.stdin64) { try { child.stdin.end(Buffer.from(msg.stdin64, 'base64')); } catch { } } else { try { child.stdin.end(); } catch { } }
        } catch (e) { mux.control({ op: 'cmd-result', id: msg.id, code: 127, error: e.message }); }
        return;
      }
      // ── M3: streaming exec (usage-scan class: NDJSON output too big for
      // run-cmd's buffer). argv-only; stdout rides the byte channel. ──
      // ONE streaming-child implementation for run-stream AND usage-scan —
      // the count-gated stdout relay + close-not-exit + pause/resume pacing
      // must never fork into twins (the CS rule).
      const startStreamChild = (msg, cmd, args) => {
        try {
          const { spawn: sp } = require('child_process');
          const child = sp(String(cmd), (args || []).map(String), {
            env: spawnEnv(msg.env), cwd: msg.cwd || process.env.HOME, windowsHide: true, // lane win-run-hide-console
          });
          // B-147f: heard at once (the stream-exit listener below comes after the pipes) — a start that fails at once (a full file
          // table) has no pipes and its error queued: read first, a pipe threw and the error then ended the daemon
          child.on('error', () => { });
          if (!child.stdout || !child.stderr || !child.stdin) { mux.control({ op: 'stream-start', id: msg.id, chan: msg.chan, error: 'the program could not be started (no pipes: the device\'s file table is full)' }); return; }
          const chanS = msg.chan;
          // count stdout bytes → stream-exit carries `sent` so the client can
          // hold its resolve until the credit-gated tail actually landed (a
          // fast-exiting producer, e.g. the usage scanner, used to have its
          // queued tail overtaken by the control-channel exit = silent
          // truncation); pause on window pressure, resume via onWritable.
          let sentS = 0, exitedS = false;
          const recS = { child, sink: null, onOrphanExit: null }; // sink: set by orphanRunStream when the link dies
          const sendExit = (code, error, signal = null) => {
            if (exitedS) return; exitedS = true;
            streamChans.delete(chanS);
            if (recS.onOrphanExit) recS.onOrphanExit(code, error);
            mux.control({ op: 'stream-exit', chan: chanS, code, error, sent: sentS, ...(signal ? { signal } : {}) });
          };
          child.stdout.on('data', (d) => {
            if (recS.sink) { recS.sink(d); return; }
            sentS += d.length;
            let ok = true; try { ok = mux.data(chanS, d); } catch { }
            if (!ok) { try { child.stdout.pause(); } catch { } }
          });
          streamChans.set(chanS, recS);
          child.stderr.on('data', () => { });
          // 'close' (stdio fully drained), NOT 'exit' — the count must be final
          // r10878 (2): a program ENDED BY A SIGNAL is never a clean exit 0 — its exit names the signal (SE.exitOf)
          child.on('close', (code, signal) => { const x = SE.exitOf(code, signal); sendExit(x.code, x.error, x.signal); });
          child.on('error', (e) => sendExit(127, e.message));
          STDIN.hold(child, 'run-stream');   // r10041 line 8: its 'close' above stays the stream's answer
          if (msg.stdin64) { try { child.stdin.end(Buffer.from(msg.stdin64, 'base64')); } catch { } } else { try { child.stdin.end(); } catch { } }
          mux.control({ op: 'stream-start', id: msg.id, chan: chanS, pid: child.pid });
        } catch (e) { mux.control({ op: 'stream-start', id: msg.id, chan: msg.chan, error: e.message }); }
      };
      if (msg.op === 'run-stream') { startStreamChild(msg, msg.cmd, msg.args); return; }
      // r10878 (2): THE HUB ENDS ONE RUN-STREAM IT STARTED, by its channel on THIS link, through the handle this agent holds
      // (src/agentd/stream-end.js); a channel with no stream here is answered by name and ends nothing. Its stream-exit follows.
      if (msg.op === 'run-stream-end') { mux.control({ op: 'run-stream-end-result', id: msg.id, ...SE.endStream(streamChans, msg.chan) }); return; }
      // R4: the bundled ledger walker as an op — re-exec THIS bundle in child
      // mode (single-artifact rule: no second shipped file; the walker version
      // rides daemon self-upgrade instead of a per-harvest script ship).
      if (msg.op === 'usage-scan') {
        const args = [__filename, '--usage-scan-child'];
        if (msg.cursorFile) args.push(String(msg.cursorFile));
        if (msg.hubCursor && msg.stdin64) args.push('--cursors-stdin'); // lane ledger-dedup-law F2: the hub's cursor rides stdin
        // B-5278 (L1): the hub's harvest bound (an older hub names none: the walk takes the scanner's own 32 MiB / 60 s)
        if (Number(msg.maxBytes) > 0) args.push('--max-out', String(Math.floor(Number(msg.maxBytes))));
        if (Number(msg.maxMs) > 0) args.push('--max-ms', String(Math.floor(Number(msg.maxMs))));
        if (msg.saysUnread === true) args.push('--says-unread');   // B-41bc unit 3
        startStreamChild(msg, process.execPath, args);
        // …its answer is the later word on what stands unread, so the push tells its own anew at its next walk (told once, it would stay silent on a refusal that came back)
        { const rs = streamChans.get(msg.chan); if (rs) rs.child.on('close', () => { if (this._usageEvWatch) this._usageEvWatch.unreadTold = null; }); }
        return;
      }
      // ── M4: TCP forward (the VNC-bridge shape): byte channel ↔ a LOCAL
      // 127.0.0.1 port on the device. Loopback only — never a general proxy. ──
      if (msg.op === 'tcp-connect' && msg.picture !== undefined) { connectPicture(mux, msg, tcpChans); return; }
      if (msg.op === 'tcp-connect') {
        try {
          const port = Number(msg.port);
          if (!port || port < 1 || port > 65535) throw new Error('bad port');
          // Default loopback (the mount/VNC/port-forward shape). An explicit
          // host lets a USER-DRIVEN port forward reach another machine on THIS
          // device's LAN (jump-host into the internal network) — the device
          // already reaches arbitrary hosts for the exit SOCKS, and this target
          // is chosen per-forward by the machine's owner, not a general proxy.
          const host = (msg.host && /^[A-Za-z0-9._:-]{1,255}$/.test(String(msg.host))) ? String(msg.host) : '127.0.0.1';
          if (host === '127.0.0.1') holdFolder(port, mux);
          const tsock = net.connect({ host, port });
          tsock.setNoDelay(true); // the picture's input hop (VNC / xpra): a small write never waits ~40 ms for the server's delayed ACK
          const chanT = msg.chan;
          tsock.on('connect', () => mux.control({ op: 'tcp-open', id: msg.id, chan: chanT }));
          tunnelSocket(mux, tcpChans, chanT, tsock);
          tsock.on('error', (e) => { mux.control({ op: 'tcp-open', id: msg.id, chan: chanT, error: e.message }); });   // its 'close' follows, and ends the channel
        } catch (e) { mux.control({ op: 'tcp-open', id: msg.id, chan: msg.chan, error: e.message }); }
        return;
      }
      // ── reverse forward (tunnel): bind 127.0.0.1 here, push accepts back ──
      if (msg.op === 'tcp-listen') { reverseListen(mux, msg); return; }
      if (msg.op === 'tcp-unlisten') {
        const L = reverseListeners.get(Number(msg.port));
        if (L) { try { L.server.close(); } catch { } reverseListeners.delete(Number(msg.port)); }
        mux.control({ op: 'listen-open', id: msg.id, port: Number(msg.port), closed: true });
        return;
      }
      // ── device-folder-mount: serve a folder over minimal HTTP so the server
      // can rclone-`http`-mount it (read-only). Loopback only; the server
      // reaches this port via tcp-connect over the mux. Range GET + directory
      // listings (rclone http backend parses <a href> links). ──
      if (msg.op === 'serve-socks') { serveSocks(mux, msg); return; }
      if (msg.op === 'unserve-socks') {
        const s = socksServers.get(Number(msg.port));
        if (s) { try { s.server.close(); } catch { } socksServers.delete(Number(msg.port)); }
        mux.control({ op: 'serve-socks-result', id: msg.id, port: Number(msg.port), closed: true });
        return;
      }
      if (msg.op === 'serve-folder') { serveFolder(mux, msg); return; }
      if (msg.op === 'unserve-folder') {
        const s = folderServers.get(Number(msg.port));
        if (s) { try { s.server.close(); } catch { } folderServers.delete(Number(msg.port)); }
        mux.control({ op: 'serve-folder-result', id: msg.id, port: Number(msg.port), closed: true });
        return;
      }
      if (msg.op === 'open-session') {
        if (TERMS.leaving) return;   // on its way out: nothing starts under it, and the hub hears its link go, as for an open that met an agent gone
        try {
          const { chan, cmd, args, cols, rows, cwd, env, sid, keptSid, holder } = msg;
          if (!chan || chan < 1) throw new Error('bad session channel');
          // same cwd-exists fallback as pipe-sessions — a stale/deleted cwd
          // otherwise dies at chdir instead of opening in $HOME
          let useCwd = process.env.HOME || '/';
          try { if (cwd && fs.statSync(cwd).isDirectory()) useCwd = cwd; } catch { }
          const openedAt = Date.now();   // before the program runs: a thread it begins is no older
          const proc = pty().spawn(cmd, args || [], {
            name: 'xterm-256color', cols: cols || 120, rows: rows || 30,
            cwd: useCwd,
            env: spawnEnv({ ...(env || {}), TERM: 'xterm-256color', COLORTERM: 'truecolor' }),
          });
          // B-beaf: the terminal road under credit — a held link PAUSES the pty (the child blocks on its own output), the
          // channel's writable resumes it; never a queue without bound in this daemon
          const out = AR.heldSender({ send: (b) => mux.data(chan, b), pause: () => proc.pause(), resume: () => proc.resume() });
          const term = { proc, out, input: ptyInput((s) => proc.write(s)) };   // B-5019: the session's input, decoded as ONE stream
          sessions.set(chan, term); TERMS.add(term);
          proc.onData((d) => { out.send(Buffer.from(d, 'utf-8')); });
          // B-7e2d (主开发 r14696): THE TERMINAL's ROOT UNDER THE NAME ITS HUB CALLS IT BY — what this device records at the open, for
          // codex-own-thread and claude-own-conversation alone: its number, and its start and boot read OFF the loop (discovery-facts rootBirthAsync); dropped at its exit
          const own = typeof sid === 'string' && OWN_SID_RE.test(sid) ? OWN_ROOTS.open({ sid, pid: proc.pid, hub: linkHub, openedAt, birth: require('./../discovery-facts.js').rootBirthAsync(proc.pid) })
            : typeof keptSid === 'string' && OWN_SID_RE.test(keptSid) && require('./../claude-lock-rule.js').heldName(holder) ? OWN_ROOTS.open({ sid: keptSid, kept: holder, hub: linkHub, openedAt: null }) : null;   // r17919: a way back to a program this machine holds. It is not below this pty: the mark its holder keeps says which one it is, once somebody asks (claude-lock-rule rootOf)
          proc.onExit(({ exitCode }) => {
            sessions.delete(chan); TERMS.gone(term);
            OWN_ROOTS.exit(own);   // ITS record only: a newer open under the same id keeps its own
            if (!TERMS.leaving) mux.control({ op: 'session-exit', chan, code: exitCode });   // one it ended as it left is a lost link to its window, no program's end
          });
          mux.control({ op: 'session-open', chan, pid: proc.pid });
        } catch (e) {
          mux.control({ op: 'session-error', chan: msg.chan, error: e.message });
        }
        return;
      }
      if (msg.op === 'resize-session') {
        const sx = sessions.get(msg.chan);
        if (sx) { try { sx.proc.resize(msg.cols, msg.rows); } catch { } }
        return;
      }
      if (msg.op === 'kill-session') {
        const sx = sessions.get(msg.chan);
        if (sx) { TERMS.end(sx); sessions.delete(msg.chan); }
        return;
      }
      log('unknown control op: ' + msg.op);
    },
    onData(chan, buf) {
      if (!authed) return;
      if (chan === 1 && upgrade) { upgrade.data(buf); return; }
      if (pipeSessions.early(mux, chan, buf)) return;
      const sx = sessions.get(chan);
      if (sx) { try { sx.input(buf); } catch { } mux.credit(chan, buf.length); return; }
      if (pipeSessions.writeStdin(mux, chan, buf)) return;   // B-4f35: credited as its program's pipe takes it
      if (wsData(chan, buf)) return; // lane exit-transfer: a push's bytes (credited as the disk takes them)
      const t = tcpChans.get(chan);
      if (t) t._vsTunnel.take(buf);
    },
    onClose(chan) {
      // peer half-closed a byte channel — tear down the matching local socket; B-beaf (3): or end a pipe session's TAIL on
      // that channel (the hub's attach client left — an older hub never sends it, an older daemon ignores it: no capability)
      if (pipeSessions.early(mux, chan, null)) return;   // left before its start was answered: no program begins for it
      if (pipeSessions.detach(mux, chan)) return;
      const t = tcpChans.get(chan);
      if (t) { tcpChans.delete(chan); t._vsTunnel.left(true); }   // the hub's own door has ended, or a forward's caller has left (主开发 r16338): the program is given what is here for it, then the end (the hub counts a door's until our tcp-close)
      try { mux.forget(chan); } catch { }   // cs M1: the channel's send state goes with it
    },
    onWritable(chan) {
      try { pipeSessions.writable(mux, chan); } catch { }               // B-beaf: a held pipe pump reads again
      try { sessions.get(chan)?.out?.writable(); } catch { }           // B-beaf: a held pty resumes
      try { tcpChans.get(chan)?._vsTunnel.writable(); } catch { }
      try { const r = streamChans.get(chan); if (r && !r.sink) r.child.stdout.resume(); } catch { }
      const w = writableWaiters.get(chan);
      if (w) { writableWaiters.delete(chan); for (const f of w) { try { f(); } catch { } } }
    },
    onDead(reason) {
      if (this._countedServer) { authedServers = Math.max(0, authedServers - 1); this._countedServer = false; }
      for (const chan of [...writeStreams.keys()]) wsDrop(chan, 'the link dropped'); // lane exit-transfer: a push never half-lands
      // run-stream children outlive THIS link: their stdout resumes into a bounded log, never left paused (verify r2 F2)
      for (const rec of streamChans.values()) orphanRunStream(rec, reason);
      streamChans.clear();
      // connection gone: dtach-attach ptys are DETACH points — killing the
      // attach does NOT kill the dtach session (invariant #1: session survives
      // server/daemon death). So we DETACH (kill the attach proc) but the
      // underlying dtach session keeps running for the next connect.
      // Read on while it goes (B-fb3d): a terminal the link had paused kept its client in a write nobody would ever take.
      for (const sx of sessions.values()) TERMS.end(sx);
      sessions.clear();
      for (const t of [...tcpChans.values()]) t._vsTunnel.left(false);
      tcpChans.clear();
      // disown (NOT close) reverse listeners: the port stays bound so a
      // reconnecting server re-owns it and remote mounts heal in place. Stamp
      // disownedAt so the reaper can reclaim it if it's never re-owned.
      for (const L of reverseListeners.values()) { if (L.owner === mux) { L.owner = null; L.disownedAt = Date.now(); } }
      leaveFolders(mux);   // …and the folders it held wait as those do
      // close THIS connection's SOCKS egress servers — an open egress must not
      // outlive the server that asked for it (ExitManager re-creates on reconnect)
      for (const [port, s] of socksServers) { if (s.owner === mux) { try { s.server.close(); } catch { } socksServers.delete(port); } }
      if (this._codexBell) { this._codexBell.end(); this._codexBell = null; }
      if (this._discoWatch) { endWatches(WATCH, this._discoWatch); try { this._discoWatch.clearKick?.(); } catch { } this._discoWatch = null; }
      for (const rec of [...windowWatches.values()]) if (rec.owner === mux) rec.h.stop(); // lane machine-app-crop: a watch dies with its link (unpinned); the hub re-arms it
      if (streamHost) streamHost.linkDead(mux); // lane stream-p1a-transport: its streams become orphans (the media keeps flowing) until the hub re-arms them
      if (this._usageEvWatch) { const st = this._usageEvWatch; st.dead = true; try { st.clearKick?.(); } catch { } endWatches(WATCH, st.watches); this._usageEvWatch = null; }
      // THE SESSION-EVENTS WATCH ENDS WITH ITS LINK (lane soak-can-fail U1, 主开发 2026-11-16): its one-second tick and its tails
      // (a normalizer per pipe session) were never cleared, so every dead link left one more tick reading the sessions folder
      // and normalizing every session's output for a link nobody hears — in a daemon that outlives the hub. A re-arm on a new
      // link is that link's own watch; nothing a connection armed outlives the connection.
      if (this._sessEvWatch) { try { clearInterval(this._sessEvWatch.timer); } catch { } try { this._sessEvWatch.tails.clear(); } catch { } this._sessEvWatch = null; }
      pipeSessions.detachAll(mux); pipeSessions._early.delete(mux);
    },
    // lane lg-remote-hardening (B-7f0b D8): an answer or a push over the line's bound is refused BY NAME — that ONE op (its id
    // kept) or a `line-refused` naming the push, the link kept (the usage push's worst case used to end the link); the
    // capability `answer-bounds` says so to the hub (src/agentd/answer-caps.js refusalOf)
    overLong: (obj, bytes, cap) => require('./answer-caps.js').refusalOf(obj, bytes, cap),
  });
  mux._tcpChans = tcpChans; // reverse-forward accepts push sockets into the owner's map
}
const server = net.createServer(serveConnection); // nagle: ok — the daemon's unix socket (no TCP, no Nagle)
// THE SOCKET RUNG (lane-pairing ④): nothing fits the platform's sun_path ⇒ say
// every rung's bytes and exit 7 (launchd / systemd restart us and the log says
// WHY every time, instead of `listen EINVAL`); a picked short directory is made
// 0700 and VERIFIED ours before a socket goes in it — a planted symlink / a
// foreign owner / group bits ⇒ socket_dir_hijacked, exit 8, no socket there.
if (SOCK_PICK && !SOCK_PICK.path) { log(SOCKP.tooLongLine(SOCK_PICK)); process.stderr.write('vibespace-device: ' + SOCKP.tooLongLine(SOCK_PICK) + '\n'); process.exit(7); }
if (SOCK_PICK && SOCK_PICK.via !== 'natural') {
  const dv = SOCKP.ensureSocketDir(SOCKP.socketDirOf(SOCK_PICK));
  if (!dv.ok) { const line = `socket_dir_hijacked — ${SOCKP.socketDirOf(SOCK_PICK)}: ${dv.why}`; log(line); process.stderr.write('vibespace-device: ' + line + '\n'); process.exit(8); }
  try { fs.unlinkSync(SOCK); } catch { }
}
// lane win-upgrade-pipe: a busy address is RETRIED (250 ms, ≤ 15 s) while the singleton lock names this pid — the
// previous daemon of a self-upgrade may still hold a Windows named pipe (src/agentd/reexec.js listenWithRetry)
const lockIsOurs = () => { try { return fs.readFileSync(LOCK, 'utf-8').trim() === String(process.pid); } catch { return false; } };
// B-43ba (主开发 r10402 (a)): ONE let-go before an exit a supervisor's start follows (the supervised hand-over's release, the hand-back),
// in ONE order — the socket first, THE LOCK LAST and only while it is this agent's own: once the lock is gone the next start may come at
// any moment, and a socket removed after that could be the next agent's
function letGoForRestart() { try { fs.unlinkSync(SOCK); } catch { } if (lockIsOurs()) { try { fs.unlinkSync(LOCK); } catch { } } }
// a LISTENING server's error ends the daemon (the boot's road, and a stay's once it listens again — B-147f)
function serverFatal(e) { log('server error: ' + e.message); process.exit(1); }
// B-43ba (主开发 r10388 (2b), r10399): A SUCCESSOR UNDER THE INSTALLER's UNIT HANDS BACK (reexec.js handBackVerdict decides). Asked ONCE,
// after the listen: only a successor inside its root's unit asks its manager anything; then up to ten seconds, one show a second, each
// off the loop (execFile, 3 s at most). LEAVE = the lock and the socket let go, then exit 0: the unit's scheduled start takes over and
// adopts the living pipe sessions. Every doubt (a read that fails, a state that differs) is STAY, said once.
function handBackCheck() {
  if (process.platform !== 'linux') return;
  let cgroupText = ''; try { cgroupText = fs.readFileSync('/proc/self/cgroup', 'utf-8'); } catch { return; }
  const unit = `vibespace-device-${require('./self-retire.js').keyOf(ROOT)}.service`, env = { SYSTEMD_EXEC_PID: process.env.SYSTEMD_EXEC_PID };
  if (!handBackVerdict({ env, pid: process.pid, cgroupText, unit }).ask) return;
  const t0 = Date.now();
  const tick = () => {
    require('child_process').execFile('systemctl', ['--user', 'show', ...handBackProps(env).flatMap((p) => ['-p', p]), unit], { timeout: 3000, env: spawnEnv(), windowsHide: true }, (err, stdout) => {   // windowsHide: every child of the daemon starts hidden (test-agentd-spawn-hide), a Linux-only read here
      const v = handBackVerdict({ env, pid: process.pid, cgroupText, unit, show: err ? null : parseShow(stdout) });
      if (v.own) return;   // r10958 (2): its manager names it the unit's own main — the ordinary start, said nothing, asked no more
      if (v.verdict === 'leave') {
        handOverLog(`hand-back: ${v.why} — this agent lets go of its lock and exits; its unit's scheduled start takes over`);
        try { server.close(); } catch { }
        letGoForRestart();
        exitDaemon(0); return;
      }
      if (Date.now() - t0 < 10000) { const t = setTimeout(tick, 1000); t.unref?.(); return; }
      log(`hand-back: stays — ${v.why}${err ? ` (${(err && (err.code || err.message)) || err})` : ''}`);
    });
  };
  tick();
}
listenWithRetry(server, SOCK, { log, lockIsOurs, onFatal: serverFatal, onListening: () => {
  try { fs.chmodSync(SOCK, 0o600); } catch { }
  posixShells(); amIElevated(); // verify-r2: the first measure starts at boot, so the first hello rarely waits for it (amIElevated too, so the first hello reports a known value)
  if (SOCK_PICK) {
    // the WITNESS: the bridge and the hub read where we REALLY listen (atomic, 0600)
    try { const w = SOCKP.witnessPathOf(ROOT); DFILE.writeDurable({ fs, file: w, tmp: w + '.' + process.pid + '.tmp', data: SOCK + '\n', mode: 0o600, log }); } catch (e) { log('socket witness not written: ' + e.message); }   // B-93e7
    log(`listening on ${SOCK} (${SOCK_PICK.via}, ${SOCK_PICK.bytes}/${SOCK_PICK.max} bytes)`);
  } else log('listening on ' + SOCK);
  log(`allow list: ${DP.allowArg(POLICY.allow)} (${POLICY.source}${POLICY.source === 'install' ? ', ' + POLICY_FILE : ''})`); // lane device-allow-flags
  handBackCheck();   // B-43ba (2b): a successor under its root's unit hands back
} });
// desktop apps (lane C1): a daemon restarted (a self-upgrade, a crash) with a LIVE app session on its record re-adopts
// it at boot — owning a detached session must not wait for the hub's next op (its idle/tick/teardown would lapse)
try {
  const dsRec = JSON.parse(fs.readFileSync(path.join(process.env.HOME || require('os').homedir(), '.vibespace', 'desktop-apps.json'), 'utf8'));
  const { isLiveState } = require('./../desktop-apps.js');
  if (dsRec && dsRec.apps && Object.values(dsRec.apps).some((r) => r && isLiveState(r.state))) desktopServe();
} catch { /* no record on this machine — nothing to adopt */ }

// ── Transport B: dial-out (M4-lite). `--dial <wss-url> --dial-token <t>`
// persists the dial config; every boot re-dials. The outbound ws is served by
// the SAME connection handler — the server speaks hello over it like any
// transport (auth still via the device token in hello; the dial token only
// gates the server's upgrade endpoint). Reconnect with backoff, forever —
// a NAT'd device keeps itself reachable. ──
const DIAL_FILE = path.join(STATE, 'dial.json');
(function setupDial() {
  const di = process.argv.indexOf('--dial');
  if (di >= 0) {
    // the token from the flag (older commands) or the environment (verify-r3 B-inst); an absent flag is no token —
    // r2 read `argv[indexOf('--dial-token') + 1]`, i.e. argv[0] (the node binary's path) when the flag was missing
    const ti = process.argv.indexOf('--dial-token');
    const cfg = { url: process.argv[di + 1], token: (ti >= 0 ? process.argv[ti + 1] : '') || ENV_DIAL_TOKEN || '' };
    // a `--dial <url>` with NO token never overwrites the pairing on disk (verify-r3 B-inst r2): a daemon started in the
    // environment form removes the token from its environment on purpose, and its self-upgrade re-exec carries the
    // FLAGS — the re-exec'd daemon wrote `token: ''` over the good dial.json and was refused for good (reproduced)
    // atomic at 0600 (an existing looser file is REPLACED, never written through at its old mode)
    if (cfg.token) { try { DFILE.writeDurable({ fs, file: DIAL_FILE, tmp: DIAL_FILE + '.' + process.pid + '.tmp', data: JSON.stringify(cfg), mode: 0o600, log }); } catch { } }   // B-93e7
  }
  const readCfg = () => { try { return JSON.parse(fs.readFileSync(DIAL_FILE, 'utf-8')); } catch { return null; } };
  let cfg = readCfg();
  if (!cfg?.url) return;
  const wsMin = require('./ws-min.js');
  const DF = require('../dial-facts.js');
  // lane mac-repair-retires-stale (B-06e9): THE HUB'S IDENTITY ON DISK — the hello of an ACCEPTED dial (the hub proved it
  // holds this install's host token) names the hub (`hub`, DF.hubIdOf); it lands in dial.json beside the address it came
  // over, so a later re-pair of this machine retires THIS install when it is the same hub's older one
  // (scripts/vibespace-agentd-install.sh). An older hub names none ⇒ nothing written; a dial.json rewritten meanwhile (a
  // re-pair to another address) is never written over.
  const learnHub = (hub, url) => {
    const h = DF.hubIdOf(hub);
    const cur = h ? readCfg() : null;
    if (!cur || cur.url !== url || cur.hub === h) return;
    try { DFILE.writeDurable({ fs, file: DIAL_FILE, tmp: DIAL_FILE + '.' + process.pid + '.hub.tmp', data: JSON.stringify({ ...cur, hub: h }), mode: 0o600, log });   /* B-93e7 */ log(`dial: this install now knows its hub (${h})`); } catch { }
  };
  let attempts = 0;
  let status = readDialStatus() || {};
  let cfgKey = cfg.url + '|' + (cfg.token || '');
  const dial = () => {
    // re-read the dial config EVERY attempt: a re-pair (identity rotation)
    // rewrites dial.json on disk while this daemon keeps running — the old
    // in-memory identity was rejected forever and the singleton blocked a
    // replacement daemon (real userW incident: 'already running' + REJECTED
    // loop + launchd respawn spam). Parse failure keeps the last good cfg.
    const fresh = readCfg();
    if (fresh?.url) {
      const k = fresh.url + '|' + (fresh.token || '');
      if (k !== cfgKey) { log('dial config changed on disk — adopting the new pairing'); attempts = 0; }
      cfgKey = k; cfg = fresh;
    }
    // lane-pairing ③: every attempt tells the server its failure streak + the previous failure (untrusted hints the
    // server records at accept AND at refusal), and every outcome is CLASSIFIED (PURE dialFailureOf), written to
    // state/dial-status.json (atomic, 0600) and logged as ONE line naming the class — "dial-out failed — dns: …".
    const dialNonce = require('crypto').randomBytes(16).toString('hex');   // B-4d71: a «retired» answer's proof is made over THIS dial's nonce
    const ws = wsMin.connect(cfg.url, { headers: { 'x-vibespace-dial-token': cfg.token || '', 'x-vibespace-dial-nonce': dialNonce, ...DF.dialHeadersOf({ streak: status.streak || 0, lastFail: status.lastFail, version: VERSION, boot: BOOT_ID, dialUrl: cfg.url, platform: process.platform }) } }); // verify-r4 F1/F7: + the address it dials and its OS (the device's own facts)
    let up = false, upAt = 0, lastErr = null;
    const host = DF.hostOf(cfg.url);
    ws.on('error', (e) => { lastErr = e; });
    ws.on('open', () => {
      up = true; upAt = Date.now(); attempts = 0;
      const failedBefore = Number(status.streak) || 0;
      status = DF.nextDialStatus(status, { at: upAt, outcome: 'connected', host });
      writeDialStatus(status);
      log(DF.dialLogLine({ outcome: 'connected', url: cfg.url, failedBefore }));
      const via = cfg.url;
      serveConnection(ws, { dialed: true, onAuthed: (m) => learnHub(m && m.hub, via) }); // design q-042 D2: a dial link is never this machine's own socket
    });
    ws.on('close', () => {
      // C3: a self-upgrade's re-exec ends the link on purpose — no failure recorded, no retry (this process exits;
      // the new daemon dials with a clean streak).
      if (upgradeLanded) { log('dial-out ended — self-upgrade re-exec'); redialAfterStay = () => { attempts = 0; dial(); }; return; }   // B-147f: a hand-over that stays dials again (above)
      if (closeAfterStay) { closeAfterStay = false; log('dial-out ended after the upgrade\'s stay — dialing again'); attempts = 0; dial(); return; }   // B-147f (round wd1ue59pc): no failed dial written
      const delay = [1000, 2000, 5000, 15000, 30000][Math.min(4, attempts++)];
      const now = Date.now();
      const f = DF.dialFailureOf(lastErr, { up, upMs: up ? now - upAt : 0 });
      // B-4d71: the hub that held this pairing says it is gone — WITH its proof (made over this dial's nonce from the token's
      // hash): this device retires its own start and ends; a «retired» without a valid proof (not this pairing's hub) changes nothing
      if (f.code === 'refused-retired') {
        let hostTok = ''; try { hostTok = fs.readFileSync(TOKEN_FILE, 'utf-8').trim(); } catch { }   // the proof's key: the HOST token (never sent on a dial; the hello and this device's install command carry it)
        const devId = (() => { try { return new URL(cfg.url).searchParams.get('device') || ''; } catch { return ''; } })();   // the id this dial named (the hub binds the same)
        if (lastErr && require('../pairing-token.js').retireProofMatches(hostTok, { deviceId: devId, dialToken: cfg.token || '', nonce: dialNonce }, lastErr.retireProof)) { if (retireOwnStart('the hub this device was paired with unpaired it (its proof checked)', cfg.token)) return; }
        else log('dial refused as «retired» without a valid proof — not this pairing\'s hub: this device keeps its start');
      }
      const outcome = f.code === 'lost' ? 'lost' : 'failed';
      status = DF.nextDialStatus(status, { at: now, outcome, code: f.code, detail: f.detail, status: f.status, host });
      writeDialStatus(status);
      log(DF.dialLogLine({ outcome, code: f.code, detail: f.detail, attempt: status.streak, delay, upMs: up ? now - upAt : 0 }));
      setTimeout(dial, delay);
    });
  };
  dial();
})();

process.on('SIGTERM', () => { log('SIGTERM — exiting (pipe sessions and held terminals live on)'); exitDaemon(0); });
} // end !--stdio / !--dial-check daemon body
