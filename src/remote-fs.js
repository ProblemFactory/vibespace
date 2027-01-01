/**
 * RemoteFs — file operations on a registered ssh host (collaboration, Files
 * cross-host). Every method runs one ssh command; no daemon on the remote,
 * reusing the HostManager's key/connection settings. Mirrors the local
 * /api/file* route shapes so files.js can dispatch on ?host= with the same
 * client code.
 *
 * Safety: all remote paths are single-quoted for the remote shell (shq). A
 * path with a literal newline would break the line-based parsers — the local
 * fs never produces those in practice and we reject them defensively.
 */

const { spawn, execFile } = require('child_process');
const { SYNC_FILE } = require('./install-slot.js');   // B-bcb8's save unit: THE ONE helper (a file's data by file argument, Linux only)
const { saveScriptOf, saveArgsOf } = require('./remote-shell.js');   // B-bcb8's save unit (主开发 r5900): the save's ONE command, its quoting and its shell, beside the prelude
const path = require('path');
const fs = require('fs');
const { refusedByName } = require('./device-acts.js');   // row B-0577: an act the machine's Hub automation list did not let through is answered, no failed link
const { contentDisposition, fileNameOf } = require('./file-disposition');
const { agentVersionOf, reinstallStep } = require('./exit-reach');

// lane windows-device-fs — THE HUB ASSUMED `sh` FOR FILES TOO (B-c484, the owner's WIN-DESK1: GET /api/files?host=… →
// 400 "command failed (127)"). Every device operation below was an `sh -c` line over the device link (the home, the
// listing's fallback, du, zip, the download streams); a Windows machine has no `sh`. A WINDOWS agent's files now go
// through the agent's OWN fs ops (`fs-portable`: list / stat / read / write / mkdir / move / copy / rm / du / home, `~`
// expanded by the device, paths left as the device spells them); what still needs a shell there is refused BY NAME; a
// Windows agent too old for the ops is told its version and the one step. Every other machine: the paths below, unchanged.
const FS_PORTABLE_CAP = 'fs-portable';
const WIN_REFUSED = Object.freeze({
  zip: 'folder download as .zip is not available on Windows machines yet',
  'archive-list': 'opening an archive (.zip / .tar) is not available on Windows machines yet',
  'archive-entry': 'opening a file inside an archive is not available on Windows machines yet',
  'archive-extract': 'extracting an archive is not available on Windows machines yet',
  'make-archive': 'making an archive (.zip / .tar) is not available on Windows machines yet',
});
const WIN_CHUNK = 4 * 1024 * 1024; // one read-range per chunk (the agent's own worker reads 4 MB at a time)
// B-a1c5 (主开发 r11053) — a paired machine's download, its TWO BOUNDS (never a clock from the start): L4 the machine's SILENCE while
// its window is open, 120 s — the whole-length belt it replaces, so no transfer that ends today is cut by it (a zip that walks a large
// folder before its first byte keeps the same room); L5 a reply that TAKES NOTHING, 30 min (主开发 r11070) — holding costs one window
// here and one paused program there, a reply that closed is not held at all, and a pause for a meal is longer than ten minutes (the
// release let a short file's preview be resumed at any time). A suite shortens both through an instance's _dialBounds, never by a real wait.
const DIAL_BOUNDS = Object.freeze({ silenceMs: 120000, takerMs: 1800000 });
/** r10878 (3) N4 / N3: ONE wait for a reply's drain — its 'drain' and 'close' listeners laid as ONE pair, taken off TOGETHER whichever
 *  comes first (a typed, compressed reply never keeps one behind); `ms` bounds it (the taker's bound). → 'drain' | 'close' | 'bound' */
function drainOf(res, ms = 0) {
  return new Promise((ok) => {
    let t = null;
    const end = (why) => { res.off('drain', onDrain); res.off('close', onClose); if (t) clearTimeout(t); ok(why); };
    const onDrain = () => end('drain'), onClose = () => end('close');
    res.on('drain', onDrain); res.on('close', onClose);
    if (ms > 0) { t = setTimeout(() => end('bound'), ms); if (t.unref) t.unref(); }
  });
}
/** The words for a Windows agent that predates `fs-portable` — the sentence lane device-upgrade-stuck says for commands. */
function filesOutdatedText(machine, agentVersion) {
  return `this machine's agent is ${agentVersionOf(agentVersion) || 'an older version'}, too old to browse files on Windows — ${reinstallStep(machine)}`;
}
function daemonInfoOf(dm) { try { const st = typeof dm.status === 'function' ? dm.status() : null; return (st && st.info) || {}; } catch { return {}; } }
const named = (code, message, status, params) => Object.assign(new Error(message), { code, status, params });
// verify-r2: the Files view's refusals travel as a CODE (+ its params) beside the English `error` — the client words them
// in the reader's language (src/lib/file-explorer-ops.js fsErrorText); every other error: `{ error }` as before
const FS_REFUSALS = Object.freeze(['device_agent_outdated', 'windows_unsupported', 'windows_no_shell', 'host-unreachable', 'answer-too-large', 'control-line-too-large', 'save_path_refused', 'file_stands']); // host-unreachable: a paired ssh machine refused BY NAME (lane hub-dies-dead-ssh-host); answer-too-large: a reply over its op's cap (B-7f0b D8)
// B-3972 unit 2 (主开发 r14388 (2), r14473 (3)): the one builder's refusals of a save's PATH (src/remote-command.js), each said by the page
// by its why — a NUL, a length; a script the builder refuses is a fault of the tree, never of the path: it travels as at the release
const BUILDER_REFUSED = new Map([['remote_name_has_nul', 'nul'], ['remote_command_too_long', 'too-long']]);
const savePathRefused = (e) => Object.assign(new Error(`not saved: its path cannot be sent to that machine — ${String(e.message)}; nothing was sent, the file there is as it was`), { code: 'save_path_refused', params: { why: BUILDER_REFUSED.get(e.code) } });
// r14473 (6): the save's second send carries the direct word «no-room» or «torn»; its command is measured at the first, with the longest
const SECOND_SEND_LONGEST = 'no-room';
const fsErrorBody = (e) => ({ error: String((e && e.message) || e), ...(e && FS_REFUSALS.includes(e.code) ? { code: e.code, params: e.params || {} } : {}) });

// ONE archive-listing parser for local AND remote (B-b87b: RemoteFs used to
// return bare-string entries while /api/archive/list returned
// {name,size,isDirectory} objects — the viewer read e.name and crashed on
// every remote archive). files.js requires this too so the shapes can't
// drift again.
const ARCHIVE_LIST_MAX = 20000;
/** r11812 M2 / r11815: what an archiver SAID when it finished — its progress lines («adding:», «updating:») left out, at most 800
 *  characters: the ONE shape of an archive act's «warnings», made on another machine (makeArchive) or on this one (the route) */
function archiveSaid(text) {
  const s = String(text || '').split('\n').filter((l) => l.trim() && !/^\s*(?:adding|updating): /.test(l)).join('\n').trim();
  return s.length > 800 ? `${s.slice(0, 800)} …` : s;
}
function parseArchiveListing(kind, out) {
  const entries = [];
  for (const line of String(out || '').split('\n')) {
    let name, size, isDirectory;
    if (kind === 'zip') {
      // "     1234  2026-07-03 12:00   dir/file.txt" (unzip -l -qq; totals row won't match)
      const m = line.match(/^\s*(\d+)\s+[\d-]+\s+[\d:]+\s+(.+)$/);
      if (!m) continue;
      name = m[2]; size = parseInt(m[1]); isDirectory = name.endsWith('/');
    } else {
      // "drwxr-xr-x user/grp 0 2026-07-03 12:00 dir/" (GNU tar -tvf)
      const m = line.match(/^([\-dlrwxsStT]{10})\s+\S+\s+(\d+)\s+\S+\s+\S+\s+(.+)$/);
      if (!m) continue;
      name = m[3];
      const arrow = name.indexOf(' -> '); // symlink target
      if (arrow > 0) name = name.substring(0, arrow);
      size = parseInt(m[2]); isDirectory = m[1][0] === 'd';
    }
    entries.push({ name, size, isDirectory });
    if (entries.length > ARCHIVE_LIST_MAX) break;
  }
  return { type: kind, entries: entries.slice(0, ARCHIVE_LIST_MAX), total: entries.length, truncated: entries.length > ARCHIVE_LIST_MAX };
}

const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
// B-23e5 r2299 A1 / A4: where a device write ended — never SENT (refused at the send point: not connected, the gate, the line's bound —
// another road may be tried), UNKNOWN (sent, then the hub's own timer or a lost link ended its wait — it may still land), else the
// machine's own error for THIS write (FAILED). The client marks its never-sent refusals (src/agentd/client.js `stage`, its codes).
const writeNotSent = (e) => !!e && (e.stage === 'connect' || e.stage === 'gate' || e.code === 'request-not-sent' || e.code === 'control-line-too-large');
// r2411 (THE MUST): the machine's OWN storage pool's deadline (src/agentd/worker-pool.js «fs deadline (write)») stopped a write that was
// RUNNING — it may still land: UNKNOWN; its «… never started» form never ran: FAILED, never started
const writeMarked = (e) => { if (e && typeof e === 'object' && !writeNotSent(e)) { const m = String(e.message); try { if (/^fs deadline \(write\): never started/.test(m)) e.neverStarted = true; else if (/ timeout$/.test(m) || /^device link lost/.test(m) || /^fs deadline \(write\)$/.test(m)) e.writeUnknown = true; } catch { } } return e; };
const SSH_WRITE_MS = 30000;   // r2411 (3): the device road's bound (src/agentd/client.js _request: 30 s) — an ssh write past it ends UNKNOWN, the file released
// shq for PATHS: a quoted `~` never expands ('~/Downloads/x' landed in a
// literal ./~ directory on the remote — audit 2.192.0), so emit the tilde
// prefix as an unquoted "$HOME" and quote only the rest. The dial fast path
// (_devAbs) already expands ~ — this covers the ssh-legacy branches.
const shqp = (s) => {
  const str = String(s);
  if (str === '~') return '"$HOME"';
  if (str.startsWith('~/')) return `"$HOME"/${shq(str.slice(2))}`;
  return shq(str);
};
// B-3972 unit (ii-a) (主开发 r11648 / r11682): EVERY COMMAND THIS FILE SENDS DOWN THE ssh ROAD is the one builder's (src/remote-command.js):
// a fixed script run by sh, every name ONE encoded argument decoded inside it — the person's LOGIN shell (fish, csh …) reads only that
// form, so no byte of a name becomes a command there. dec(v, n): the n-th argument into $v. atHome(v): a path read as shqp read it — `~`
// and `~/…` are that machine's home, resolved INSIDE the script (only where the release used shqp; a shq path keeps a literal `~`).
const RC = require('./remote-command.js');
const dec = (v, n) => RC.decodeArg(v, n);
const atHome = (v) => `case $${v} in "~") ${v}=$HOME;; "~/"*) ${v}=$HOME/\${${v}#"~/"};; esac`;
// r11685 (THE LAW's SECOND FORM): A NAME IS NEVER AN OPTION OF THE PROGRAM IT IS HANDED TO. rel(v): a path that does not begin with «/»
// rides behind «./» (an empty one stays empty: never «./» for a «rm -rf») — every caller can hand one (src/routes/files.js remotePath
// passes the request's text as it is). A member or a name list ends by the program's own mark: tar's «--»; zip's names behind «./»
// with -nw (no wildcard: r10878); unzip's member with a leading «-» escaped (its pattern reads «\-» as a plain «-»).
const rel = (v) => `case $${v} in /*|"") ;; *) ${v}=./$${v};; esac`;

// 主开发 r6231: AN SSH MACHINE's HOME IS READ FROM A COMMAND's OUTPUT AND KEPT FOR THE HUB's LIFE — so only its LAST line
// counts (a login file that prints writes first: its words would otherwise be cached as the home for good), and only an
// absolute path, no control character, is kept; anything else ⇒ null: nothing is kept and the path is read as written.
function homeFromOutput(out) {
  const line = String(out ?? '').replace(/\r?\n$/, '').split('\n').pop().replace(/\r$/, '');
  return /^\/[^\x00-\x1f\x7f]*$/.test(line) ? line : null;
}

/** r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): a remote file read short is «not read», named */
const RSW = require('./read-stood-whole.js');   // r7522 (1): an older agent's read, judged by one rule
const { zipSaid, replyGone } = require('./server/file-reply.js');   // 主开发 r10638: the zip's error output kept bounded (its head, its tail) — loaded with this module, never at a request
const notReadWhole = (p, got, size) => Object.assign(new Error(`${p}: ${got} of ${size} bytes read — not read whole; nothing was shown or saved, open it again`), { code: 'not_read_whole', notRead: true, status: 409 });

class RemoteFs {
  constructor(hostManager) { this.hosts = hostManager; this._homes = new Map(); this._shSeen = new WeakMap(); this._by = null; this._directSaid = new Set(); }   // _directSaid: B-bcb8's save unit — made HERE, so every request's view (as()) shares it
  /** lane device-act-audit: THIS request's view — every act it sends a device (a write, a rename, a shell line) names
   *  `by` (the Files routes bind the person's sign-in; src/device-audit.js byOfReq). The caches stay the instance's. */
  as(by) { const v = Object.create(this); v._by = by || null; return v; }
  get _actBy() { return this._by || 'system:remote-fs'; }

  // ── CS data-plane (2.146.0): device-agent fast path. Returns null when the
  // flag is off / device unreachable — callers fall back to their ssh body.
  // Shapes returned here MIRROR the legacy methods exactly. ──
  async _dev(id) {
    // dial hosts have NO ssh fallback — always take the device path for them
    let dial = false;
    try { dial = this.hosts.get(id)?.transport === 'dial'; } catch { }
    if (!dial && !this.hosts.dataPlaneOn?.()) return null;
    // row B-0577: in nobody's name. A page asks for files by itself too (a window its layout opened again, a picture in a chat), so no request says that somebody pressed; where that
    // machine's list lets the hub lay no agent there, what was asked goes by ssh, as ever without one
    try { return await this.hosts.deviceBounded(id, 5000); } catch { return null; }
  }
  async _devHome(id, dm) {
    if (!this._homes) this._homes = new Map();
    if (this._homes.has(id)) return this._homes.get(id);
    const home = (await dm.runCmd('sh', ['-c', 'echo "$HOME"'], { by: this._actBy })).stdout.trim();
    if (home) this._homes.set(id, home);
    return home;
  }
  /** A path under the tilde on a paired machine → that machine's own absolute path (unchanged without a tilde; a Windows
   *  agent with the fs ops keeps it — it expands it itself). The device's home by _devHome, an ssh host's by its $HOME
   *  (homeFromOutput: the LAST line, kept only when it is an absolute path; else nothing is kept and the path is read as
   *  written). */
  async _tildeAbs(id, p) {
    const s = String(p || '');
    if (!(s === '~' || s.startsWith('~/'))) return s;
    if (this._host(id)?.transport === 'dial') {
      const dm = await this._dev(id);
      if (!dm) return s;
      // 主开发 r6823 (the release's pick, test-windows-device-fs §4): THE WINDOWS GATE FIRST — an agent older than the fs ops is
      // never asked what its capabilities say it cannot do: with no `sh` it is refused BY NAME here (409, its ONE probe a link,
      // cached), never asked its shell for the home folder; one WITH the fs ops expands the tilde itself (_devAbs keeps it)
      await this._win(id);
      return this._devAbs(id, dm, s);
    }
    if (!this._homes.has(id)) { const h = homeFromOutput(await this._run(id, RC.remoteCommand('echo "$HOME"'), { timeoutMs: 15000 })); if (h) this._homes.set(id, h); }
    const home = this._homes.get(id);
    return home ? (s === '~' ? home : home + s.slice(1)) : s;
  }
  async _devAbs(id, dm, p) {
    const raw = String(p || '~');
    const info = daemonInfoOf(dm); // lane windows-device-fs: a Windows agent with the fs ops expands `~` itself (verify-r1 F1: an older one is asked `sh`, as before)
    if (info.platform === 'win32' && Array.isArray(info.capabilities) && info.capabilities.includes(FS_PORTABLE_CAP)) return raw;
    if (raw === '~') return this._devHome(id, dm);
    if (raw.startsWith('~/')) return (await this._devHome(id, dm)) + raw.slice(1);
    return raw;
  }

  _host(id) { return this.hosts.get(id); }

  /** The machine's daemon when it DECLARES `cap` in its hello (dc-twins M1: the Design window's `design-fs` op) → the
   *  DeviceManager, else null — null = the caller's own ONE-command sh rung (a daemon-less ssh host, an older daemon). */
  async deviceWith(id, cap) {
    const dm = await this._dev(id);
    if (!dm) return null;
    const caps = daemonInfoOf(dm).capabilities;
    return Array.isArray(caps) && caps.includes(cap) ? dm : null;
  }

  /** lane windows-device-fs: → null for every machine that is not a Windows agent (the paths below, unchanged), else
   *  the DeviceManager of a Windows agent that has `fs-portable`. A Windows agent WITHOUT it is refused by name (its
   *  version + the one step); `op` names what cannot be done without a shell on Windows yet (WIN_REFUSED). */
  async _win(id, op = null) {
    const dm = await this._dev(id);
    if (!dm) return null;
    const info = daemonInfoOf(dm);
    if (info.platform !== 'win32') return null;
    // verify-r1 F1: refused only where the machine HAS NO `sh` — with one (Git for Windows / MSYS2 / Cygwin) the shell
    // lines below ran before this lane, and still do: a shell-only verb, or every verb for an agent without the fs ops
    const portable = Array.isArray(info.capabilities) && info.capabilities.includes(FS_PORTABLE_CAP);
    if (op || !portable) {
      if (await this._winHasSh(dm, info)) return null;
      if (op) throw named('windows_unsupported', WIN_REFUSED[op], 501, { op });
      throw named('device_agent_outdated', filesOutdatedText(this._host(id)?.name || id, info.daemonVersion), 409, { machine: this._host(id)?.name || id, version: agentVersionOf(info.daemonVersion) || '' });
    }
    return dm;
  }
  /** verify-r1 F1: does this Windows machine have `sh`? Its hello says (`posixShells`); an agent too old to say is ASKED, once
   *  per link (`sh -c 'exit 0'` — the line it was asked anyway); verify-r2: only an `sh` that RAN it (exit 0, in time) counts —
   *  a broken or hung one gets the outdated sentence (the agent's update is the way out), never its shell lines' errors. */
  _winHasSh(dm, info) {
    if (Array.isArray(info.posixShells)) return info.posixShells.includes('sh');
    if (!this._shSeen) this._shSeen = new WeakMap();
    if (!this._shSeen.has(info)) this._shSeen.set(info, dm.runCmd('sh', ['-c', 'exit 0'], { timeoutMs: 5000, by: this._actBy }).then((r) => !!r && r.code === 0 && !r.timedOut, (e) => !(e && e.code === 'windows_no_shell')));
    return this._shSeen.get(info);
  }
  /** A Windows agent's file → an HTTP response over read-range (no `cat` there). Same contract as _devStreamTo. */
  async _winStreamTo(dm, filePath, res, { beforeBody = null, hostId = null } = {}) {
    const name = () => { if (beforeBody && !res.headersSent) { try { beforeBody(); } catch { } } };
    let gone = replyGone(res); res.on('close', () => { gone = true; });   // gone already: nothing is read for nobody
    if (gone) return;
    let st;
    try { st = (await dm.fsStat(filePath)).stat; } catch { st = null; }
    if (!st || st.isDir) { if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(404).end(); } return; }
    try {
      let pos = 0, counted = true;
      for (; pos < (st.size || 0) && !gone;) {
        const rr = await dm.fsReadRange(filePath, pos, Math.min(WIN_CHUNK, st.size - pos));
        if (rr.counted === false) counted = false;
        if (!rr.data.length) break;
        name();
        if (!res.write(rr.data)) {   // r10878 (3) N3 / N4: ONE wait for its drain (a pair, taken off together), bounded by the taker's clock
          const takerMs = (this._dialBounds || DIAL_BOUNDS).takerMs;
          if ((await drainOf(res, takerMs)) === 'bound') { console.warn(`[remote-fs] a download from ${hostId || 'a Windows machine'} was ended: the reply took nothing for ${Math.round(takerMs / 1000)} s — its reply was destroyed`); try { res.destroy(new Error('the reply took nothing')); } catch { } return; }
        }
        pos += rr.data.length;
      }
      // r7308 (the short-read law, lane card-door-in-chat): a download is the whole file or it ENDS UNFINISHED (destroyed, never a
      // clean end of a cut file); an older agent's padded bytes are whole only when the file stands as stated after the read
      if (!gone && (pos < (st.size || 0) || (!counted && !(await this._unmoved(dm, filePath, st))))) { this._endUnread(res, notReadWhole(filePath, pos, st.size || 0)); return; }
      name(); res.end();
    } catch (e) { this._endUnread(res, e); }   // r7522 (2): a read that THROWS never ends a download clean
  }
  /** A Windows agent's file → a LOCAL file, bounded (fetchToLocal's twin over read-range). */
  async _winFetchToLocal(dm, filePath, outPath, cap) {
    const st = (await dm.fsStat(filePath)).stat;
    if (st.isDir) throw new Error('file read failed (a folder)');
    if (st.size > cap) throw Object.assign(new Error(`file too large (>${Math.round(cap / 1048576)}MB)`), { status: 413 });
    const fd = fs.openSync(outPath, 'w');
    let written = 0, counted = true;
    try {
      while (written < st.size) {
        const rr = await dm.fsReadRange(filePath, written, Math.min(WIN_CHUNK, st.size - written));
        if (rr.counted === false) counted = false;
        if (!rr.data.length) break;
        fs.writeSync(fd, rr.data); written += rr.data.length;
      }
    } finally { fs.closeSync(fd); }
    // r7308: the local copy is the whole file, or it is removed and «not read» by name — never a preview of a cut file; an older
    // agent's padded bytes stand only when the file is as stated after the read
    if (written !== st.size || (!counted && !(await this._unmoved(dm, filePath, st)))) { await fs.promises.unlink(outPath).catch(() => { }); throw notReadWhole(filePath, written, st.size); }
    return { size: written };
  }

  /** r7522 (2): A DOWNLOAD NEVER ENDS CLEAN AFTER A FAILED READ — once a byte went to the page the response is DESTROYED (the person's
   *  save fails, never a cut file kept as whole); before the first byte, a named refusal with its words (409 for a read not whole). */
  _endUnread(res, e) {
    if (res.headersSent) { try { res.destroy(e instanceof Error ? e : new Error('not read whole')); } catch { } return; }
    try { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(e && e.notRead ? 409 : (e && e.status) || 502).json({ error: String((e && e.message) || e), ...(e && e.notRead ? { code: 'not_read_whole' } : {}) }); } catch { }
  }
  /** r7308: an OLDER agent (no `read-range-counted`) pads a short read with zeros — its bytes are whole only when the file still
   *  stands as stated (its size and its time) after the read */
  async _unmoved(dm, p, st, askedEnd = st && st.size) { try { const s2 = (await dm.fsStat(p)).stat; return !!st && RSW.stoodWhole(st, s2, askedEnd); } catch { return false; } }   // r7522 (1): the ONE rule (src/read-stood-whole.js) — a file that only grew stands

  // Run a remote command, resolve stdout (Buffer). Rejects on non-zero exit.
  // DIAL hosts have no ssh — route the SAME shell command over the device link
  // (B-0d70: stat/rename/copy/move/archive were all ssh-only and 400'd for
  // dial machines). runCmd caps stdout at 1MB / timeout ≤30s — plenty for the
  // metadata-class commands _run carries; streamed downloads use _spawn, which
  // stays ssh-only (dial downloads ride the device fs read-range elsewhere).
  // B-3972 unit (ii-a), THE RUNNER LAST (主开发 r11682): _run and _spawn take ONLY a command the one builder made (RC.isBuilt parses its
  // form) — a bare string is refused BY NAME (remote_command_unbuilt) before anything is sent, on both roads. `unbuilt: true` is the
  // census's LISTED DEBT alone (each such call a debt row of scripts/fixtures/remote-command-census.json): src/routes/files.js (unit
  // (ii-b)) and runScript's callers in src/server/design-engine.js (unit (iii)); it goes when they do.
  async _run(id, cmd, { timeoutMs = 15000, maxBuffer = 16 * 1024 * 1024, unbuilt = false } = {}) {
    if (!unbuilt) RC.mustBeBuilt(cmd);
    const h = this._host(id);
    if (h?.transport === 'dial') {
      const dm = await this._dev(id);
      if (!dm) throw new Error(`device "${h.name}" is offline`);
      const r = await dm.runCmd('sh', ['-c', cmd], { timeoutMs: Math.min(timeoutMs, 30000), by: this._actBy });
      if (r.code !== 0) throw Object.assign(new Error((r.stderr || `command failed (${r.code})`).trim().slice(0, 400)), r.timedOut ? { timedOut: true } : {});   // ended at its bound: it may have done its work
      return Buffer.from(r.stdout || '', 'utf-8');
    }
    return new Promise((resolve, reject) => {
      execFile('ssh', [...this.hosts.sshArgs(h, { multiplex: true }), '--', cmd], { env: this.hosts.sshEnv(), timeout: timeoutMs, maxBuffer, encoding: 'buffer' },
        (err, stdout, stderr) => {
          if (err) return reject(Object.assign(new Error((stderr?.toString() || err.message || '').trim().slice(0, 400)), err.killed ? { timedOut: true } : {}));
          resolve(stdout);
        });
    });
  }

  /** ONE remote command → its stdout (Buffer): a caller's own bounded script (the Design window's read lists and
   *  base64-cats a folder in a single round trip — src/server/design-engine.js remoteReadScript). Same transport as
   *  every metadata op here: ssh, or the device link for a dial host (whose answer is bounded by the link). */
  async runScript(id, script, { timeoutMs = 30000, maxBuffer = 40 * 1024 * 1024 } = {}) { return this._run(id, String(script), { timeoutMs, maxBuffer, unbuilt: true }); }   // B-3972: the design engine's scripts — listed debt (unit (iii))

  // Spawn a remote command and pipe its stdout to a stream (downloads).
  _spawn(id, cmd, { unbuilt = false } = {}) {
    if (!unbuilt) RC.mustBeBuilt(cmd);   // B-3972 (ii-a): the builder's form only, as _run
    const h = this._host(id);
    const c = spawn('ssh', [...this.hosts.sshArgs(h, { multiplex: true }), '--', cmd], { env: this.hosts.sshEnv() });
    c.on('error', (e) => console.warn(`[remote-fs] an ssh child could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit) (its callers attach none)
    return c;
  }

  async home(id) {
    // dial devices have no ssh — the device link is the only path (B-0d70:
    // /api/home?host=<dial> used to 400 'has no ssh', so New Session could
    // never learn the device home and defaulted cwd to the LOCAL home).
    const w = await this._win(id); if (w) return String((await w.fsHome()).home || '');
    // a paired ssh machine that cannot be reached is refused BY NAME before anything spawns (lane hub-dies-dead-ssh-host)
    if (this._host(id)?.transport !== 'dial') await this.hosts.refuseUnreachable?.(id);
    const dm = await this._dev(id);
    if (dm) { try { const h = await this._devHome(id, dm); if (h) return h; } catch { /* legacy */ } }
    const out = await this._run(id, RC.remoteCommand('printf %s "$HOME"'));
    return out.toString().trim() || '/';
  }

  // ── Listing / metadata ──
  // One `find -maxdepth 1 -printf` gives name + type + size + mtime in a
  // single round trip (line = "T\tSIZE\tMTIME\tNAME"). Robust vs `ls` parsing.
  async list(id, dir) {
    if (/\n/.test(dir)) throw new Error('invalid path');
    const w = await this._win(id);
    if (w) { // the device lists and resolves `~` itself; its errors are the answer (no shell to fall back to)
      const r = await w.fsList(dir || '~');
      const items = r.entries.map((e) => ({ name: e.name, isDirectory: !!e.isDir, isSymlink: false, size: e.size || 0, modified: e.mtimeMs || 0, created: 0 }));
      items.sort((a, b) => (a.isDirectory !== b.isDirectory) ? (a.isDirectory ? -1 : 1) : a.name.localeCompare(b.name));
      return { path: r.path || dir, items };
    }
    const dm = await this._dev(id);
    if (dm) {
      try {
        const abs = await this._devAbs(id, dm, dir);
        const r = await dm.fsList(abs);
        return {
          path: abs,
          items: r.entries.map((e) => ({ name: e.name, isDirectory: !!e.isDir, isSymlink: false, size: e.size || 0, modified: e.mtimeMs || 0, created: 0 })),
        };
      } catch (e) { if (e && e.code === 'answer-too-large') throw e; /* legacy ssh below (B-7f0b D8: a reply refused over its cap is said — never a partial list from the fallback) */ }
    }
    const d = dir && dir !== '~' ? dir : await this.home(id);
    // find -printf is GNU-only — on a macOS/BSD ssh host it errored into
    // 2>/dev/null and every folder rendered EMPTY (audit 2.192.0). Probe once
    // per listing; BSD path maps stat -f %HT to the %y type char.
    // r11898 / r11901 (B-3972): a find WITHOUT -printf (a BSD's, and busybox's OWN, which its sh and ash run before the PATH) — the listing
    // asks ONCE, on the folder itself, which stat form answers (its answer's SHAPE read: a type, a number, a number): the form with the
    // format letter FIRST (GNU, busybox), else the BSD form; then that form ALONE for each entry, each answer's shape still read — a folder
    // of N entries costs N stat starts and the probe, as the release's one form did; where no form answers (or an entry's answer is not
    // that shape) the entry is listed by name, its kind from the shell's own tests, its size not known («-», a null size) — never dropped
    // (busybox's own stat -f is the FILE SYSTEM's status: the release listed nothing there)
    const cmd = RC.remoteCommand(`${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; cd "$d" 2>/dev/null && pwd && { if find . -maxdepth 0 -printf '' 2>/dev/null; then `
      + `find . -maxdepth 1 -mindepth 1 -printf '%y\\t%s\\t%T@\\t%f\\n' 2>/dev/null; else `
      + `sf=; case $(stat -c '%F|%s|%Y' -- . 2>/dev/null) in *'|'[0-9]*'|'[0-9]*) sf=c;; *) case $(stat -f '%HT|%z|%m' . 2>/dev/null) in *'|'[0-9]*'|'[0-9]*) sf=f;; esac;; esac; `
      + `find . -mindepth 1 -maxdepth 1 2>/dev/null | while IFS= read -r f; do `
      + `case $sf in c) st=$(stat -c '%F|%s|%Y' -- "$f" 2>/dev/null);; f) st=$(stat -f '%HT|%z|%m' "$f" 2>/dev/null);; *) st=;; esac; `
      + `case $st in *'|'[0-9]*'|'[0-9]*) ft=\${st%%|*}; rest=\${st#*|}; fs=\${rest%%|*}; fm=\${rest#*|}; case "$ft" in directory|Directory) y=d;; 'symbolic link'|Symbolic*) y=l;; *) y=f;; esac;; `
      + `*) if [ -L "$f" ]; then y=l; elif [ -d "$f" ]; then y=d; else y=f; fi; fs=-; fm=0;; esac; `
      + `printf '%s\\t%s\\t%s\\t%s\\n' "$y" "$fs" "$fm" "$(basename "$f")"; done; fi; } | LC_ALL=C sort`, [d]);
    const out = (await this._run(id, cmd)).toString();
    const lines = out.split('\n');
    const realPath = lines.shift() || d;
    const items = [];
    for (const line of lines) {
      if (!line) continue;
      const [type, size, mtime, ...nameParts] = line.split('\t');
      const name = nameParts.join('\t');
      if (!name) continue;
      // 'd' dir, 'l' symlink (resolve below is skipped for speed — treat as file unless dir test)
      let isDirectory = type === 'd';
      items.push({ name, isDirectory, isSymlink: type === 'l', size: /^\d+$/.test(size) ? parseInt(size, 10) : null, modified: (parseFloat(mtime) || 0) * 1000, created: 0 });   // r11898: a size neither stat form answered is NOT KNOWN (null), never a «0 B»
    }
    // resolve symlinked dirs in one extra call (only if any symlinks)
    const links = items.filter(i => i.isSymlink).map(i => i.name);
    if (links.length) {
      // B-3972 (ii-a): THE NAMES THIS LISTING READ are another party's — each rides as an encoded argument; the machine answers with
      // the ENCODED form of each link that is a folder (ASCII, one a line: a name holding a newline stays one answer), mapped back here.
      // Asked in parts under the builder's bound (an encoded name is up to five characters a byte)
      const LINKS_SH = `${dec('b', 1)}; shift; for a in "$@"; do n=$(printf %b. "$a"); n=\${n%.}; [ -d "$b/$n" ] && printf '%s\\n' "$a"; done; exit 0`;   // r11787 F2: the answer is the lines; a part whose LAST link is no folder ends 0 too
      const byEnc = new Map(links.map((n) => [RC.encodeArg(n), n]));
      const dirLinks = new Set();
      const room = RC.MAX_COMMAND - RC.remoteCommand(LINKS_SH, [realPath]).length - 16;
      let part = [], size = 0;
      const ask = async () => { if (!part.length) return; const out = (await this._run(id, RC.remoteCommand(LINKS_SH, [realPath, ...part])).catch(() => Buffer.from(''))).toString(); for (const l of out.split('\n')) if (byEnc.has(l)) dirLinks.add(byEnc.get(l)); part = []; size = 0; };
      for (const n of links) { const e = RC.encodeArg(n).length + 3; if (part.length && size + e > room) await ask(); part.push(n); size += e; }
      await ask();
      for (const i of items) if (i.isSymlink && dirLinks.has(i.name)) i.isDirectory = true;
    }
    items.sort((a, b) => (a.isDirectory !== b.isDirectory) ? (a.isDirectory ? -1 : 1) : a.name.localeCompare(b.name));
    return { path: realPath, items };
  }

  async info(id, filePath) {
    // dial device fast path (B-0d70): /api/file/info?host=<dial> was ssh-only
    // → always 400 'has no ssh' → the New Session preflight (_ensureCwdExists)
    // reported EVERY existing device dir as nonexistent (the '/Users/<user>
    // 不存在' report). fsStat gives size/mtime/isDir; a small read-range sniffs
    // binary (NUL byte in the head).
    const w = await this._win(id); // lane windows-device-fs: a Windows agent's errors are the answer (no shell rung)
    const dm = w || await this._dev(id);
    if (dm) {
      try {
        const abs = await this._devAbs(id, dm, filePath);
        const st = await dm.fsStat(abs);
        const isDirectory = !!st.stat.isDir;
        let isBinary = false;
        if (!isDirectory && st.stat.size > 0) {
          try { const want = Math.min(8192, st.stat.size), rr = await dm.fsReadRange(abs, 0, want); if (rr.data.length === want && (rr.counted || await this._unmoved(dm, abs, st.stat, want))) isBinary = rr.data.includes(0); } catch { }   // r7308: judged from a whole read only; r7522: an older agent's padded zeros never judged
        }
        return { path: filePath, size: st.stat.size || 0, modified: st.stat.mtimeMs || 0, isBinary, isDirectory };
      } catch (e) {
        // a REAL 'not found' from the device must surface as an error (so the
        // preflight offers to mkdir) — don't fall through to the ssh body that
        // would throw the misleading 'has no ssh' for a dial host.
        if (w || this._host(id)?.transport === 'dial') throw e;
        /* ssh host: fall through to legacy */
      }
    }
    // size + mtime + type, and a binary sniff via `tr -d '\\0'` (portable
    // across sh/dash/bash — NUL count drops ⇒ binary; $'\\x00' needs bash)
    // 主开发 r6632 (4), the class: the two forms of stat are asked APART and only digits are an answer (on GNU `-f` is the FILE SYSTEM's form —
    // a failed `-c` fell into it, its text read as the size and every line after it shifted, a binary file read as text); wc the size's fallback
    const cmd = RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; ${rel('f')}; ok2() { case $1 in "") return 1 ;; esac; [ -z "$(printf %s "$1" | tr -d '0123456789 ')" ]; }; sm() { a=$(stat -c '%s %Y' -- "$1" 2>/dev/null); ok2 "$a" || a=$(stat -f '%z %m' -- "$1" 2>/dev/null); ok2 "$a" || { n=$(wc -c 2>/dev/null < "$1") && a="$(($n)) 0" || a='0 0'; }; echo "$a"; }; if [ -d "$f" ]; then echo "dir"; sm "$f"; else echo "file"; sm "$f"; n=$(head -c 8192 "$f" | wc -c); z=$(head -c 8192 "$f" | tr -d '\\000' | wc -c); [ "$n" = "$z" ] && echo TXT || echo BIN; fi`, [filePath]);
    const out = (await this._run(id, cmd)).toString().trim().split('\n');
    const isDirectory = out[0] === 'dir';
    const [size, mtime] = (out[1] || '0 0').split(' ');
    const isBinary = out[2] === 'BIN';
    return { path: filePath, size: parseInt(size) || 0, modified: (parseInt(mtime) || 0) * 1000, isBinary, isDirectory };
  }

  // r2221 ★7 (B-23e5): a file NOT THERE is said only by the machine's own verdict that the entry does not exist — typed
  // `file_not_there`, asked only when the read failed (a device's / a Windows agent's listing of the folder; a shell's own test);
  // every other failure stays its own error (a reader that could not start, a storage's hiccup: the editor's «Failed to load»)
  async readText(id, filePath, maxBytes = 10 * 1024 * 1024) {
    try { return await this._readText(id, filePath, maxBytes); } catch (e) {
      if (!e || e.size) throw e;   // the read cap is its own answer
      let gone = false; try { gone = await this._notThere(id, filePath); } catch { gone = false; }
      if (gone) throw Object.assign(new Error(`${filePath}: no such file yet`), { code: 'file_not_there' });
      throw e;
    }
  }
  async _notThere(id, filePath) {
    const w = await this._win(id);
    const dm = w || await this._dev(id);
    if (dm) {
      // r2299 ★7: THE FILE's OWN STAT — the device's (or Windows agent's) answer that this entry does not exist; never a folder listing
      try { await dm.fsStat(await this._devAbs(id, dm, filePath)); return false; } catch (e) { return /^ENOENT: no such file or directory, stat /.test(String(e && e.message)); }
    }
    const out = (await this._run(id, RC.remoteCommand(`${dec('f', 1)}; ${rel('f')}; if [ -e "$f" ] || [ -L "$f" ]; then echo there; else echo not-there; fi`, [filePath]))).toString().trim();
    return out === 'not-there';
  }
  async _readText(id, filePath, maxBytes = 10 * 1024 * 1024) {
    const w = await this._win(id);
    const dm = w || await this._dev(id);
    if (dm) {
      try {
        const abs = await this._devAbs(id, dm, filePath);
        const st = await dm.fsStat(abs);
        if (st.stat.size > maxBytes) { const e = new Error('File too large (>10MB). Use hex viewer.'); e.size = st.stat.size; throw e; }
        const rr = await dm.fsReadRange(abs, 0, st.stat.size);
        // r7322 (3) / r7308 THE EDITOR: a text handed to the page is the WHOLE file or «not read» (named) — never a shorter text beside
        // the full size, which a save would then write over the file; an older agent's padded bytes are whole only when the file
        // stands as stated after the read
        if (rr.data.length !== st.stat.size || (!rr.counted && !(await this._unmoved(dm, abs, st.stat)))) throw notReadWhole(filePath, rr.data.length, st.stat.size);
        return { path: filePath, content: rr.data.toString('utf-8'), size: st.stat.size };
      } catch (e) { if (e.size || e.notRead || w) throw e; /* too-large and not-read-whole are REAL (a Windows agent's every error); others → legacy */ }
    }
    const info = await this.info(id, filePath);
    if (info.size > maxBytes) { const e = new Error('File too large (>10MB). Use hex viewer.'); e.size = info.size; throw e; }
    const buf = await this._run(id, RC.remoteCommand(`${dec('f', 1)}; ${rel('f')}; cat "$f"`, [filePath]), { maxBuffer: maxBytes + 1024 });
    return { path: filePath, content: buf.toString('utf-8'), size: info.size };
  }

  async readBinary(id, filePath, offset = 0, length = 65536) {
    const w = await this._win(id); if (w) return (await w.fsReadRange(filePath, Math.max(0, offset), Math.min(length, 1048576))).data;
    const dm = await this._dev(id);
    if (dm) {
      try {
        const abs = await this._devAbs(id, dm, filePath);
        const rr = await dm.fsReadRange(abs, Math.max(0, offset), Math.min(length, 1048576));
        return rr.data;
      } catch { /* legacy */ }
    }
    const len = Math.min(length, 1048576);
    const cmd = RC.remoteCommand(`${dec('f', 1)}; ${rel('f')}; dd if="$f" bs=1 skip="$2" count="$3" 2>/dev/null`, [filePath, String(offset | 0), String(len | 0)]);   // the two counts: digits, which ride as themselves
    return this._run(id, cmd, { maxBuffer: len + 4096 });
  }

  async write(id, filePath, contentBuffer) {
    const w = await this._win(id); if (w) { try { await w.fsWrite(filePath, contentBuffer, { by: this._actBy }); } catch (e) { throw writeMarked(e); } return { success: true }; }
    const dm = await this._dev(id);
    if (dm) {
      let abs = null;
      try {
        abs = await this._devAbs(id, dm, filePath);
        await dm.fsWrite(abs, contentBuffer, { by: this._actBy, save: true });   // B-bcb8's save unit: a PERSON's save — the device's safe road (its door, strict)
        return { success: true, road: 'device', inPlace: null };   // the bytes arrive whole in one message: no link can cut them, nothing to say
      } catch (e) {
        // B-7f0b D8 (r310 (3)): a write over the device link's line, on a machine with NO ssh road (dialed), is said by name —
        // never an ssh attempt; a machine with ssh writes it by its ssh road below, which answers with its own words
        if (e && e.code === 'control-line-too-large') { let dial = false; try { dial = this.hosts.get(id)?.transport === 'dial'; } catch { } if (dial) throw e; }
        if (refusedByName(e)) throw e;
        // B-23e5 r2299 A4: NO SECOND ROAD FOR A WRITE THAT WAS SENT — the ssh road only when the device refused BEFORE sending it (not
        // connected, the send point's own refusal, its path not resolved); a sent write the hub's timer gave up on is UNKNOWN (A1)
        if (abs !== null && !writeNotSent(e)) throw writeMarked(e);
        /* legacy */
      }
    }
    return this._sshWrite(id, filePath, contentBuffer);
  }

  async _sshWrite(id, filePath, contentBuffer) {
    const h = this._host(id);
    const { feedStdin, sshRefusal } = require('./hosts.js'); // THE ONE STDIN FEED (lane hub-dies-dead-ssh-host): a dead machine's EPIPE is an answer, never the hub's death
    const bytes = Buffer.isBuffer(contentBuffer) ? contentBuffer : Buffer.from(contentBuffer == null ? '' : contentBuffer);
    // B-bcb8's save unit: each SEND has the release's one whole bound (30 s): a second send — after «no room» or «torn», where it is
    // still needed — IS the release's write and has a whole bound of its own, never the rest (主开发 r6174: no road of the cure cuts a
    // file the release would have saved whole); the page's 45 s stays the last guard (it then says «no reply — it may still have been
    // saved»). A send past its bound is UNKNOWN, as at the release (that machine goes on to its end; the safe road's inode check guards
    // a save that overtakes it), never «not saved» (r2299 A1 / A3)
    const deadline = Date.now() + SSH_WRITE_MS;
    const once = (direct, atLeastMs = 0) => new Promise((resolveRaw, rejectRaw) => {
      // THE SCRIPT's OWN WORDS decide (the lane's reads of the cure): (1) its LAST line — a whole final word (its SAFE / LOCAL /
      // DIRECT <why> / AGAIN <why> [n], each printed after its last step on the person's file) — means it reached its end, whatever
      // ssh's exit says after it (a link that drops after the end, the bound's kill racing it); an exit 0 WITHOUT it never says «saved»
      // (UNKNOWN: a forced command, a word lost); (2) a direct write prints VS-SAVE-OPEN just before it opens the file and VS-SAVE-CUT
      // (stderr) when it began and failed; VS-SAVE-OPEN (stderr) once its open of the file SUCCEEDED: OPEN without CUT and without a last
      // word ended INSIDE the write (a link that dropped, the bound) — UNKNOWN, and the file there may be cut (A1); (3) without OPEN —
      // an open refused (read-only, append-only: the machine's own words), or nothing opened — ssh's own answer stands, as at the release
      const LAST = /(?:^|\n)VS-SAVE-(?:SAFE|LOCAL|DIRECT [a-z-]+|AGAIN (?:no-room|torn)(?: \d+)?)\r?\n?$/;
      let cutSaid = false, openSaid = false;
      const resolve = (out) => (LAST.test(String(out || '')) ? resolveRaw(out) : rejectRaw(Object.assign(new Error('the save on that machine ended without its last word: it may have been saved'), { writeUnknown: true }, openSaid ? { saveIncomplete: true } : {})));
      const reject = (e) => { if (LAST.test(outText)) return resolveRaw(outText); rejectRaw(e && typeof e === 'object' ? Object.assign(e, cutSaid ? { saveCut: true } : {}, openSaid && !cutSaid ? { writeUnknown: true, saveIncomplete: true } : {}) : e); };
      const leftMs = Math.max(atLeastMs, deadline - Date.now());   // the first send: the one bound; a second: SSH_WRITE_MS of its own (r6174)
      // B-3972 unit 2 (主开发 r14384 / r14388): THE ONE BUILDER's command — the save's FIXED script (src/remote-shell.js saveScriptOf), its
      // five values each one encoded argument (saveArgsOf), the bytes alone on its input through the one feed; a path the builder refuses
      // (a NUL, past its bound) is refused BY NAME before any byte — no child started, the person's file as it was
      // B-bcb8's save unit (主开发 r5816 / r5824 / r5900): THE ONE save command — a closed temp on
      // that machine first, the bytes counted there; renamed where the safe road keeps the file the person's own, else copied into it there
      let child;
      try { child = spawn('ssh', [...this.hosts.sshArgs(h, { multiplex: true }), '--', RC.remoteCommand(saveScriptOf({ syncFile: SYNC_FILE }), saveArgsOf({ file: filePath, bytes: bytes.length, rnd: require('crypto').randomBytes(6).toString('hex'), direct }))], { env: this.hosts.sshEnv() }); }
      catch (e) { return rejectRaw(BUILDER_REFUSED.has(e && e.code) ? savePathRefused(e) : e); }   // any other throw: as at the release (the executor's throw)
      let err = '', outText = '', ended = false;
      child.stdout?.on('data', (d) => { outText = (outText + d).slice(-4096); });   // its TAIL: a login banner before it never hides the answer
      const bound = setTimeout(() => { ended = true; try { child.kill('SIGTERM'); } catch { } }, SSH_WRITE_MS);   // r2411 (3): no write holds its file's queue without end
      const left = leftMs < SSH_WRITE_MS ? setTimeout(() => { ended = true; try { child.kill('SIGTERM'); } catch { } }, leftMs) : null;   // B-bcb8's save unit: a second send ends with the first's bound
      child.stderr.on('data', d => { err += d; });
      const own = () => { const ls = err.split('\n'); cutSaid = cutSaid || ls.some((l) => l.trim() === 'VS-SAVE-CUT'); openSaid = openSaid || ls.some((l) => l.trim() === 'VS-SAVE-OPEN'); return ls.filter((l) => !/^this machine has no data-only sync/.test(l) && l.trim() !== 'VS-SAVE-CUT' && l.trim() !== 'VS-SAVE-OPEN').join('\n'); };   // r6035 (d): a machine with no data-only sync says so on every save — never the first line of a refusal
      child.on('error', (e) => { clearTimeout(bound); clearTimeout(left); reject(e); });
      // r2299 A1: the command's own error (cat / mkdir) is FAILED; ssh's own 255 is answered by sshRefusal as a refusal (host-key /
      // cannot be reached — so the `writeUnknown` arm below, the release's, never runs): a save's 255 INSIDE its direct write is told by
      // the script's start word (VS-SAVE-OPEN, above)
      child.on('close', (code) => { clearTimeout(bound); clearTimeout(left); err = own(); if (code === 0 && !ended) return resolve(outText); if (ended) return reject(Object.assign(new Error(`the write over ssh did not answer in ${SSH_WRITE_MS / 1000} s`), { writeUnknown: true })); const said = sshRefusal(h, { code }, err, fed); reject(said || Object.assign(new Error(err.trim() || `write failed (${code})`), code === 255 ? { writeUnknown: true } : {})); });
      const fed = feedStdin(child, bytes);
    });
    // «may be incomplete»: a direct write that began and failed by its own error, or any failure after «torn» (said by the hub); a SECOND
    // send the bound cut stays UNKNOWN (r2299 A1 / A3: never «not saved») and carries «or the file there may be incomplete» — its direct
    // write may have opened the file
    const cutWords = (e, why) => Object.assign(new Error(`${String((e && e.message) || e)} — the file on that machine may be incomplete (${why}): save again`), { code: e && e.code, params: e && e.params, saveIncomplete: true });
    // r14473 (6): THE BOUND OF BOTH SENDS, before any byte — the command measured with the second send's longest direct word (and a tag
    // as long as a real one): a path that fits the first send never meets a refusal at the second, the one that mends a torn file
    try { RC.remoteCommand(saveScriptOf({ syncFile: SYNC_FILE }), saveArgsOf({ file: filePath, bytes: bytes.length, rnd: '0'.repeat(12), direct: SECOND_SEND_LONGEST })); }
    catch (e) { throw BUILDER_REFUSED.has(e && e.code) ? savePathRefused(e) : e; }
    let out;
    try { out = String(await once(null) || ''); } catch (e) { throw e && e.saveCut && !e.writeUnknown ? cutWords(e, 'its direct write began and did not end') : e; }
    // NO ROOM there (a temp that could not take the bytes, a copy that would not fit — «no-room», the file untouched; a copy that failed
    // anyway — «torn»): the temp is gone, and the bytes go ONCE more by the release's own write, so no save the release made is refused
    const again = /VS-SAVE-AGAIN (no-room|torn)(?: (\d+))?/.exec(out);
    if (again) {
      // r6035: NO ESTIMATE DECIDES A REFUSAL — after «no room» (a temp that filled part way: what the first send could not measure
      // before) the second send IS the release's own write, with a whole bound of its own (r6174); after «torn» (the copy began: the
      // file changed) it is ALWAYS tried — the file is already cut, the second send can only mend it
      // the lane's fresh reads of the cure: a second send that fails by its own error after «torn», or whose direct write BEGAN and
      // failed after «no room», says the file may be incomplete (its code and params kept); one the bound cut stays UNKNOWN, with
      // «or the file there may be incomplete» (write_unknown's params.incomplete — file-writes answerOf, the pages' words)
      const torn = again[1] === 'torn', incomplete = (e) => {
        if (!e) return e;
        if (e.writeUnknown) { if (torn) e.saveIncomplete = true; return e; }   // UNKNOWN (A1 / A3); «may be incomplete» only where the file was cut — by the torn copy, or its direct write OPENED (set by once(): r6174 (b))
        if (!torn && !e.saveCut) return e;   // a no-room direct write that failed before it opened the file: the file as it was, its own error
        return cutWords(e, torn ? 'its copy into the file ran out of room, and the direct write that mends it did not end' : 'its direct write began and did not end');
      };
      try { out = String(await once(again[1], SSH_WRITE_MS) || ''); } catch (e) { throw incomplete(e); }   // r6174 (2): a WHOLE bound of its own, never the rest
    }
    return this._saveAnswer(id, /VS-SAVE-DIRECT ([a-z-]+)/.exec(out));
  }

  /** B-bcb8's save unit (主开发 r5900): only a DIRECT write speaks (no temp could be made on that machine — «no-temp» — or none could take
   *  the bytes — «no-room» / «torn», the second send) — ONCE A MACHINE in this hub's run (the memory is the hub's own: made in the
   *  constructor, so every request's view shares it), with its why, and ONLY to a caller that shows it (`_tellDirect` on its view: the
   *  write route, asked by a page that says it — an upload, a Ctrl+G telling or a closing window spends nothing); a save through a temp
   *  (renamed or copied in place there) says nothing. → { success, road, inPlace } */
  _saveAnswer(id, direct) {
    if (!direct) return { success: true, road: 'temp', inPlace: null };
    if (this._tellDirect !== true) return { success: true, road: 'direct', inPlace: null };   // a caller that shows nothing spends nothing
    if (!this._directSaid) this._directSaid = new Set();   // only an object the constructor never made (a request's view finds its base's)
    const first = !this._directSaid.has(String(id)); this._directSaid.add(String(id));
    return { success: true, road: 'direct', inPlace: first ? direct[1] : null };
  }

  /** A NEW EMPTY FILE, AND ONLY WHERE NOTHING STANDS (the Files window's New File). The save above replaces; this one never does, and it is
   *  judged on that machine where the file is made, never by a look before it: its shell's own «no clobber» opens the file as a new one or
   *  not at all (ssh, and a paired Mac or Linux). A Windows agent has no shell: its write-stream that may not overwrite, which looks in the
   *  very step that puts the file there (two calls of its system, one behind the other); the same where the person lets the hub write files
   *  on a paired machine and run nothing there. An agent that has neither says that it cannot: never the plain save in its place. Something
   *  there ⇒ `file_stands`; no answer within the bound ⇒ `writeUnknown`: it may have been made. */
  async newFile(id, filePath) {
    const stands = () => named('file_stands', `«${path.posix.basename(String(filePath).replace(/\\/g, '/'))}» is there already: nothing was made and nothing was changed — pick another name`, 409, { name: path.posix.basename(String(filePath).replace(/\\/g, '/')) });
    const streamed = async (m, abs) => {
      try { await m.fsWriteStream(abs, { source: [], size: 0, overwrite: false, by: this._actBy }); return { success: true }; }
      catch (e) { if (/^(?:already exists|is a folder|not a regular file): /.test(String(e && e.message))) throw stands(); throw writeMarked(e); }
    };
    const w = await this._win(id);
    if (w) return streamed(w, await this._devAbs(id, w, filePath));
    let out; try { out = String(await this._run(id, RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; ${rel('f')}; if [ -e "$f" ] || [ -L "$f" ]; then echo stands; elif e=$( (set -C; : > "$f") 2>&1 ); then echo made; elif [ -e "$f" ] || [ -L "$f" ]; then echo stands; else printf "%s\\n" "$e" >&2; exit 1; fi`, [filePath]))).trim().split('\n').pop().trim(); }
    catch (e) {
      const dm = refusedByName(e) || (e && e.code === 'op-not-allowed') ? await this._dev(id) : null; if (!dm) throw writeMarked(e && e.timedOut && !writeNotSent(e) ? Object.assign(e, { writeUnknown: true }) : e);
      const abs = await this._devAbs(id, dm, filePath), name = path.posix.basename(abs);
      if ((await dm.fsList(path.posix.dirname(abs))).entries.some((x) => x.name === name)) throw stands();   // a link that leads to nothing is a name too: the stream's own look follows it
      return streamed(dm, abs);
    }
    if (out === 'made') return { success: true };
    if (out === 'stands') throw stands();
    throw Object.assign(new Error('that machine did not say whether the file was made'), { writeUnknown: true });
  }

  async mkdir(id, dirPath) {
    const w = await this._win(id); if (w) { await w.fsMkdir(dirPath, { by: this._actBy }); return { success: true }; }
    const dm = await this._dev(id);
    if (dm) { try { await dm.fsMkdir(await this._devAbs(id, dm, dirPath), { by: this._actBy }); return { success: true }; } catch (e) { if (refusedByName(e)) throw e; } }
    await this._run(id, RC.remoteCommand(`${dec('d', 1)}; ${atHome('d')}; ${rel('d')}; mkdir -p "$d"`, [dirPath])); return { success: true };
  }

  async rename(id, from, to) { const w = await this._win(id); if (w) { await w.fsMove(from, to, { by: this._actBy }); return { success: true }; } await this._run(id, RC.remoteCommand(`${dec('a', 1)}; ${atHome('a')}; ${rel('a')}; ${dec('b', 2)}; ${atHome('b')}; ${rel('b')}; mv -n "$a" "$b"`, [from, to])); return { success: true }; }

  async remove(id, target) {
    const w = await this._win(id); if (w) { await w.fsRm(target, true, { by: this._actBy }); return { success: true }; }
    const dm = await this._dev(id);
    if (dm) { try { await dm.fsRm(await this._devAbs(id, dm, target), true, { by: this._actBy }); return { success: true }; } catch (e) { if (refusedByName(e)) throw e; } }
    await this._run(id, RC.remoteCommand(`${dec('t', 1)}; ${rel('t')}; rm -rf "$t"`, [target])); return { success: true };
  }

  async stat(id, target, withDu = false) {
    // dial device fast path (B-0d70 review): `stat -c` / `du -sb` are GNU-only
    // and error on a macOS/BSD device. fsStat gives the portable core; mode is
    // the raw st_mode (rendered client-side), uid/gid/kind aren't in the
    // fs-op — acceptable for Properties on a device.
    const w = await this._win(id);
    if (w) { // lane windows-device-fs: du = the agent's own walk (`du -sk` was an sh line)
      const st = (await w.fsStat(target)).stat;
      let du, duPartial;
      if (withDu && st.isDir) { try { const r = await w.fsDu(target); du = r.bytes; duPartial = r.truncated ? r.entries : undefined; } catch { du = null; } } // verify-r2: a walk that stopped SAYS so (the size is "at least")
      return { path: target, size: st.size || 0, modified: st.mtimeMs || 0, mode: st.mode, uid: undefined, gid: undefined, kind: st.isDir ? 'directory' : 'regular file', du: withDu ? (du ?? null) : undefined, duPartial };
    }
    const dm = await this._dev(id);
    if (dm) {
      try {
        const abs = await this._devAbs(id, dm, target);
        const st = await dm.fsStat(abs);
        let du;
        if (withDu && st.stat.isDir) {
          // portable recursive size: `du -sk` (POSIX) → KiB; -b is GNU-only
          try { const r = await dm.runCmd('sh', ['-c', `du -sk ${shq(abs)} 2>/dev/null | cut -f1`], { timeoutMs: 30000, by: this._actBy }); du = (parseInt(String(r.stdout).trim()) || 0) * 1024 || null; } catch { du = null; }
        }
        return { path: target, size: st.stat.size || 0, modified: st.stat.mtimeMs || 0, mode: st.stat.mode, uid: undefined, gid: undefined, kind: st.stat.isDir ? 'directory' : 'regular file', du: withDu ? (du ?? null) : undefined };
      } catch (e) { if (this._host(id)?.transport === 'dial') throw e; /* ssh: legacy below */ }
    }
    // GNU stat/du first, BSD (macOS ssh host) fallback; du -sk×1024 is the
    // POSIX-portable recursive size (the dial fast path above does the same). 主开发 r6632 (4), the class: the two forms asked APART — only an
    // answer that starts «<digits>|<digits>|» is taken (on GNU `-f` is the FILE SYSTEM's form: a failed `-c` fell into it, its text read as the
    // size and the du line shifted); wc the size's fallback, one line always (the du line stays the second)
    const cmd = RC.remoteCommand(`${dec('f', 1)}; ${atHome('f')}; ${rel('f')}; okp() { case $1 in [0-9]*'|'[0-9]*'|'*) return 0 ;; esac; return 1; }; a=$(stat -c '%s|%Y|%A|%U|%G|%F' -- "$f" 2>/dev/null); okp "$a" || a=$(stat -f '%z|%m|%Sp|%Su|%Sg|%HT' -- "$f" 2>/dev/null); okp "$a" || { n=$(wc -c 2>/dev/null < "$f") && a="$(($n))|0||||" || a='0|0||||'; }; echo "$a"; ${withDu ? '{ [ -d "$f" ] && { du -sb "$f" 2>/dev/null | cut -f1 || du -sk "$f" 2>/dev/null | cut -f1 | awk \'{print $1*1024}\'; } || echo; }' : 'echo'}`, [target]);
    const out = (await this._run(id, cmd, { timeoutMs: 30000 })).toString().trim().split('\n');
    const [size, mtime, mode, uid, gid, kind] = (out[0] || '').split('|');
    return { path: target, size: parseInt(size) || 0, modified: (parseInt(mtime) || 0) * 1000, mode, uid, gid, kind, du: withDu ? (parseInt(out[1]) || null) : undefined };
  }

  // copy/move WITHIN the same host (cross-host relay handled in files.js)
  // 主开发 r13111 (A): the device agent's copy answers what it left out (a pipe, a socket or a device inside the folder): its count kept for
  // the person (the route says it at the copy's end), never dropped
  async copy(id, from, to) {
    const w = await this._win(id);
    if (w) { const a = await w.fsCopy(from, to, { by: this._actBy }), left = Number(a && a.leftOut) || 0; return { success: true, ...(left ? { leftOut: left } : {}) }; }
    await this._run(id, RC.remoteCommand(`${dec('a', 1)}; ${atHome('a')}; ${rel('a')}; ${dec('b', 2)}; ${atHome('b')}; ${rel('b')}; cp -rn "$a" "$b"`, [from, to]), { timeoutMs: 120000 }); return { success: true };
  }
  async move(id, from, to) { const w = await this._win(id); if (w) { await w.fsMove(from, to, { by: this._actBy }); return { success: true }; } await this._run(id, RC.remoteCommand(`${dec('a', 1)}; ${atHome('a')}; ${rel('a')}; ${dec('b', 2)}; ${atHome('b')}; ${rel('b')}; mv -n "$a" "$b"`, [from, to]), { timeoutMs: 120000 }); return { success: true }; }
  /** 主开发 r6586: is machine `id` reached through a Windows agent (its fs ops; a case-blind disk that reads no `besides`)? */
  async isWindowsAgent(id) { return !!(await this._win(id)); }
  /** B-6821: does `p` stand on machine `id` (a link too)? The machine's OWN answer — true / false; a probe that could not run THROWS
   *  (never read as «absent»). The path is read as move() reads it: `~` = that machine's home (shqp); a Windows agent with the fs
   *  ops answers by its own stat (its `~` expanded there, as every verb of it). `besides`: the entry itself standing under `p` (a
   *  change of case on a case-blind disk) is not «another» — `-ef` (the same file: device AND inode; false when either is not
   *  there) answers false. ONE `sh -c` whatever the login shell (a fish or csh login reads the line too): the probe's text is
   *  fixed, the names are its arguments; the answer is its LAST line (a login file that prints on stdout says nothing here). */
  async standsAt(id, p, { besides = null } = {}) {
    const w = await this._win(id);
    if (w) { try { await w.fsStat(await this._devAbs(id, w, p)); return true; } catch (e) { if (/^ENOENT: no such file or directory, stat /.test(String(e && e.message))) return false; throw e; } }
    const probe = `${dec('p', 1)}; ${atHome('p')}; ${rel('p')}; ${dec('b', 2)}; ${atHome('b')}; ${rel('b')}; if [ -e "$p" ] || [ -L "$p" ]; then if [ -n "$b" ] && [ "$p" -ef "$b" ]; then echo same; else echo there; fi; else echo not-there; fi`;
    const out = String(await this._run(id, RC.remoteCommand(probe, besides == null ? [p] : [p, besides]))).trim().split('\n').pop().trim();
    if (out === 'there' || out === 'not-there' || out === 'same') return out === 'there';
    throw new Error(`${p}: that machine did not say whether anything stands there`);
  }

  /** B-1db4 (主开发 r6556): which of `paths` stand on machine `id` (a link too) — ONE probe for a batch (an upload's check and its
   *  guard: a per-name probe made a 300-file upload 600 round trips), chunked at 200 names a probe (argv's bound). Read as standsAt
   *  reads: `~` = that machine's home (shqp); a probe that could not run, or did not answer every name, THROWS (never «absent»); the
   *  answers are the lines just before its closing mark (a login file that prints on stdout says nothing here). A Windows agent
   *  answers each by its own stat. */
  async standsMany(id, paths) {
    const list = (paths || []).map(String);
    const w = await this._win(id);
    if (w) {
      // its round (r6657 3): the agent answers ONE stat a call — asked 8 at a time (bounded: never a flood of the device link), so a
      // batch of N costs about N / 8 round trips there (the kb says it); a failure other than «not there» throws (never «absent»)
      const ABSENT = /^ENOENT: no such file or directory, stat /;   // the agent's own «not there» (standsAt's same reading)
      const one = async (p) => { try { await w.fsStat(await this._devAbs(id, w, p)); return true; } catch (e) { if (ABSENT.test(String(e && e.message))) return false; throw e; } };
      const out = new Array(list.length);
      for (let i = 0; i < list.length; i += 8) { const part = list.slice(i, i + 8); const got = await Promise.all(part.map(one)); got.forEach((v, j) => { out[i + j] = v; }); }
      return out;
    }
    // its marks on their own lines: a login file's text without a newline never merges into the first answer (its second read's NIT)
    const probe = `echo; echo stands-start; for a in "$@"; do p=$(printf %b. "$a"); p=\${p%.}; ${atHome('p')}; ${rel('p')}; if [ -e "$p" ] || [ -L "$p" ]; then echo 1; else echo 0; fi; done; echo stands-end`;
    const out = [];
    // chunks bounded by count AND bytes: ssh hands the whole line as ONE argument (Linux caps one at 128 KiB) — its second read's NIT
    const parts = []; let cur = [], bytes = 0;
    for (const p of list) { const q = RC.encodeArg(p).length + 3; if (cur.length && (cur.length >= 200 || bytes + q > 48 * 1024)) { parts.push(cur); cur = []; bytes = 0; } cur.push(p); bytes += q; }   // the ENCODED length (B-3972 (ii-a))
    if (cur.length) parts.push(cur);
    for (const part of parts) {
      const lines = String(await this._run(id, RC.remoteCommand(probe, part))).split('\n').map((l) => l.trim());
      const start = lines.lastIndexOf('stands-start'), end = lines.lastIndexOf('stands-end');
      const ans = start < 0 || end < start ? [] : lines.slice(start + 1, end);
      if (ans.length !== part.length || ans.some((x) => x !== '0' && x !== '1')) throw new Error(`that machine did not say whether ${part.length} names stand there`);
      out.push(...ans.map((x) => x === '1'));
    }
    return out;
  }

  // Stream a remote file to an HTTP response (download / raw viewer). ALWAYS
  // NAMED (lane raw-filename): `attachment` for /api/download (that header is
  // unchanged), otherwise `inline` + the file's own name in both RFC 6266 forms —
  // /api/file/raw feeds every preview element, and a nameless response is saved
  // by the browser as "raw". The inline name is set just before the FIRST BYTE
  // goes out (or at a successful empty end); a file that cannot be read answers
  // 404 with no name on BOTH transports (r2: over ssh it was an empty 200 — the
  // pipe ended the response before cat's exit code arrived — and a Download
  // saved an empty file under the name).
  downloadTo(id, filePath, res, opts = {}) {
    // r5721 train small (主开发 r5948 (1)): A PATH UNDER THE TILDE IS READ FROM THAT MACHINE's OWN HOME — the ssh road below
    // quotes a path whole and the device road hands it as one argument, so a «~/pics/d.png» was looked for in a folder
    // literally named ~ (a Markdown picture under the tilde «could not be read»). It is resolved ONCE here (_tildeAbs: a
    // device's _devAbs — a Windows agent expands it itself — or an ssh host's own $HOME, cached: its output's LAST line,
    // kept only when it is an absolute path, r6231), then read as before.
    if (!opts.tildeDone && /^~(?:\/|$)/.test(String(filePath || ''))) {
      this._tildeAbs(id, filePath).then((abs) => this.downloadTo(id, abs, res, { ...opts, tildeDone: true }),
        (e) => { if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(e && e.status ? e.status : 502).json({ error: String((e && e.message) || e) }); } });   // r11971: the error's JSON never labelled as the file's type
      return;
    }
    const { attachment = false } = opts;
    // the attachment name in BOTH forms, printable ASCII by construction: the raw name used to go into
    // `filename="…"` and any character above U+00FF (every CJK name) made setHeader THROW inside the async
    // route — swallowed, so a remote Download of `截图.png` was never answered (lane raw-filename r2)
    const attachName = attachment ? contentDisposition(fileNameOf(filePath), 'attachment') : null;
    if (attachName) res.setHeader('Content-Disposition', attachName);
    const inlineName = attachment ? null : contentDisposition(fileNameOf(filePath), 'inline');
    const nameIt = () => { if (inlineName && !res.headersSent) res.setHeader('Content-Disposition', inlineName); };
    // dial devices have no ssh — _spawn threw SYNC inside the async route and
    // the request was never answered (viewer/download hung forever, review
    // finding). Stream over the device link instead.
    if (this._host(id)?.transport === 'dial') {
      this._win(id).then((w) => (w ? this._winStreamTo(w, filePath, res, { beforeBody: nameIt, hostId: id }) // lane windows-device-fs: no `cat` there
        : this._devStreamTo(id, 'cat', [filePath], res, { notFoundOnFail: true, beforeBody: nameIt })),
      (e) => { if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(e.status || 502).json({ error: e.message }); } });
      return;
    }
    this._streamChild(this._spawn(id, RC.remoteCommand(`${dec('f', 1)}; ${rel('f')}; cat "$f"`, [filePath])), res, { beforeBody: nameIt });
  }

  // Stream a folder as a zip (download-zip)
  // 主开发 r10638 (R1's twin on the other transport): the zip of a remote folder ends by the program's OWN law, as the local road's
  // (src/server/file-reply.js zipReply) — after its first byte, 0 is whole; 18 is a FINISHED archive with unreadable files skipped:
  // delivered, and the person told (`notice`, the route's: how many and the first names, where its error output reaches the hub);
  // any other end, a signal or a link that drops is a CUT, destroyed — never a short archive answered as whole
  downloadZipTo(id, dirPath, res, { notice = null } = {}) {
    const parent = path.posix.dirname(dirPath), base = path.posix.basename(dirPath);
    // r11638 Z2: A ROOT IS NOT ONE ARCHIVE — the base was empty for «/» (and «.» or «..» for a path ending so): with «./» before it the
    // zip would take the whole root of that machine (or the folder above), with no word to the person. Refused by name, on both roads
    if (!base || base === '.' || base === '..') { res.status(400).json({ error: 'a file system\'s root (or a path ending in «.» or «..») cannot be downloaded as one archive — choose a folder', code: 'zip_root_refused' }); return; }
    res.setHeader('Content-Type', 'application/zip');
    const zipName = contentDisposition((base || 'archive') + '.zip', 'attachment'); // both forms, ASCII (a CJK folder name threw here)
    if (zipName) res.setHeader('Content-Disposition', zipName);
    if (this._host(id)?.transport === 'dial') {
      // r10878 (3): the handle the agent holds IS the zip (`exec`), and the folder's name is never read as an option («./» before it: a
      // leading dash, a space or a quote reaches zip as a path)
      this._win(id, 'zip').then(() => this._devStreamTo(id, 'sh', ['-c', `cd ${shq(parent)} && exec zip -r -nw - ${shq('./' + base)}`], res, { notFoundOnFail: true, zip: { base: base || 'archive', notice } }),
        (e) => { if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(e.status || 502).json({ error: e.message }); } }); // a Windows machine: refused by name
      return;
    }
      this._streamChild(this._spawn(id, RC.remoteCommand(`${dec('p', 1)}; ${rel('p')}; ${dec('b', 2)}; cd "$p" && exec zip -r -nw - "./$b"`, [parent, base])), res, { zip: { base: base || 'archive', notice } });   // r10878 (3): the same command law — B-3972 (ii-a): through the one builder
  }

  // A spawned command's stdout → an HTTP response (the ssh downloads). The
  // response ENDS ON THE CHILD'S EXIT, not on stdout's end (lane raw-filename
  // r2): with pipe's default end, a missing file was already an empty 200 by
  // the time cat's exit code arrived — the `404` below it was dead code. Now a
  // command that fails before its first byte answers 404 with no name and no
  // type (the caller's attachment headers are withdrawn), a spawn that fails
  // (no ssh binary) answers 502 — an unhandled child 'error' used to end the
  // whole server — and a viewer that goes away ends the child (an unpiped
  // stdout blocks the remote `cat` forever: every aborted <video> seek on a
  // remote file left one behind). `beforeBody` names the response just before
  // the first byte, or at a successful empty end.
  // B-a1c5 L1 (the ssh road): after its first byte the reply ends clean only on the child's own clean end (0; a zip's 18, a FINISHED
  // archive with unreadable files skipped, delivered with its left-out notice, r10638); ssh's 255 (a link that dropped), a signal, a
  // cat that failed — for EVERY transfer, not the zip alone: destroyed
  _streamChild(child, res, { beforeBody = null, zip = null } = {}) {
    let wrote = false, done = false;
    const name = () => { if (beforeBody && !res.headersSent) { try { beforeBody(); } catch { } } };
    const said = zip ? zipSaid() : null;   // r10638: the zip's error output kept (its head, its tail)
    child.stdout.once('data', () => { wrote = true; name(); }); // registered BEFORE the pipe: runs ahead of its first write
    if (zip) child.stdout.on('error', () => { if (done) return; done = true; try { res.destroy(); } catch { } try { child.kill('SIGTERM'); } catch { } });   // r10638: the zip child's two pipes heard — its output's fault is a cut; r10848 R3: and the child is ended by its handle there (the reply's close ends it only when not done)
    child.stdout.pipe(res, { end: false });
    if (zip) child.stderr.on('error', () => { });
    child.stderr.on('data', (b) => { if (said) said.add(b); });
    child.on('error', (e) => {
      if (done) return; done = true;
      if (!res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(502).json({ error: String((e && e.message) || e) }); }
      else { try { res.destroy(); } catch { } }   // r10638 / B-a1c5 L1: a child that failed after its first byte is a cut — a zip or any transfer
    });
    child.on('close', (code, signal) => {
      if (done) return; done = true;
      if (code !== 0 && !wrote && !res.headersSent) { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); res.status(404).end(); return; }
      if (wrote && code !== 0) {   // r10638 / B-a1c5 L1: after its first byte, by the program's own law — for EVERY transfer
        if (zip && code === 18 && !signal) { res.end(); if (typeof zip.notice === 'function') { try { zip.notice(zip.base, said.leftOut()); } catch { } } return; }   // a zip's FINISHED archive with files left out: delivered, the person told
        try { res.destroy(); } catch { }   // a link that dropped (ssh's own 255), a signal, a cat that failed, any other end: a cut
        return;
      }
      name(); res.end();
    });
    const left = () => { if (!done) { try { child.kill('SIGTERM'); } catch { } } };
    if (replyGone(res)) left(); else res.on('close', left);   // gone while its path was still being resolved: nobody reads what it sends
  }

  // Stream a device command's stdout into an HTTP response (dial downloads).
  // Same contract as _streamChild: `beforeBody` before the first byte (or at a
  // successful empty end); a failure before any byte withdraws the caller's
  // name + type (404 when notFoundOnFail, else 502) — never a named empty file.
  /** r10878 (3) P1: the end's answer for a machine's archive, said ONCE in the journal — in every case but «ended» the program runs on */
  _saidEnd(id, a) {
    const why = (a && a.why) || 'no answer';   // B-ae8c (r12020 (E)): the journal names the machine by its registry id
    if (a && a.ended) { console.warn(`[remote-fs] the archive program on ${id} was ended`); return; }
    if (why === 'not-opened') { console.warn(`[remote-fs] the archive program on ${id} was not ended: its open failed, so the hub holds no stream of it to end`); return; }   // P5
    // r11638 Z1: three answers that are NOT «it runs on» — each its own true sentence
    if (why === 'no-stream') { console.warn(`[remote-fs] the archive program on ${id} was not ended: it was no longer running there, or was never opened there — nothing was left to end`); return; }
    if (why === 'already-ending') { console.warn(`[remote-fs] the archive program on ${id} was already being ended`); return; }
    if (why === 'link_lost') { console.warn(`[remote-fs] the archive program on ${id}: its link was lost before the agent answered the end — whether it was ended is not known (if it was not, the agent keeps it running into its own bounded log)`); return; }
    const words = why === 'not-asked' ? 'its agent is older and cannot be asked (what it still sends is taken and dropped)'
      : why === 'link-gone' ? 'its link is gone (the agent keeps the program running into its own bounded log)'
      : why === 'request-timeout' ? 'no answer in time' : why;
    console.warn(`[remote-fs] the archive program on ${id} was not ended (${words}): it runs on to its own end`);
  }
  async _devStreamTo(id, cmd, args, res, { notFoundOnFail = false, beforeBody = null, zip = null } = {}) {
    const name = () => { if (beforeBody && !res.headersSent) { try { beforeBody(); } catch { } } };
    const unname = () => { res.removeHeader('Content-Disposition'); res.removeHeader('Content-Type'); };
    try {
      const dm = await this._dev(id);
      if (!dm) throw new Error('device offline');
      // B-a1c5 (主开发 r11053) L2: the reply PACES the machine (the client's paced form) — a piece is taken when the reply's write
      // answers true, else at its drain (one wait for the pieces behind it); L3: a reply that has closed holds nothing — nothing is
      // written after the close, what still arrives is taken at once (credited and dropped) until the program's end or a bound
      // r10878 (3): ONLY THE ZIP HANDS AN END — asked at the reply's close before the stream's own end (the person left, or the cut);
      // the client asks it at its own bounds (the silence, the taker's). Its answer is said once (_saidEnd)
      let wrote = false, gone = false, drained = null, streamDone = false;
      const ac = zip ? new AbortController() : null;
      res.once('close', () => { gone = true; if (ac && !streamDone) ac.abort(); });
      if (replyGone(res)) return;   // gone while the machine was being reached: nothing is started for nobody
      const take = (b) => {
        if (gone || res.destroyed) return true;
        if (!wrote) name(); wrote = true;
        let fit = true; try { fit = res.write(b); } catch { return true; }
        if (fit) return true;
        return drained || (drained = drainOf(res).then(() => { drained = null; }));   // r10878 (3) N4: one wait, its pair laid once and taken off together
      };
      const r = await dm.runStream(cmd, args, { paced: { take, ...(this._dialBounds || DIAL_BOUNDS) }, by: this._actBy, ...(ac ? { signal: ac.signal, onEnd: (a) => this._saidEnd(id, a) } : {}) });
      streamDone = true;
      // L1: the reply ends clean ONLY on the program's own clean end with every byte it sent received (exit 0, no error word, no short
      // count; a zip's 18 is a FINISHED archive, the program's own law, r10638, its left-out notice below). Any other end — the clock, a lost link, a short count,
      // silence, a reply that took nothing, a program that failed — with NO byte written is the door's refusal by name (its «not found»
      // where the caller asked for it, else its other refusal: never a named empty file, r11070 (b)); after a byte it DESTROYS the reply
      const clean = !r.error && !r.truncated && (r.code === 0 || (zip && r.code === 18));
      // r10878 (3) N1: «not found» only where the PROGRAM found no file (it ended non-zero, no error word, nothing cut short); a link
      // lost, a machine silent or a short count before the first byte says what happened
      const foundNone = !r.error && !r.truncated && r.code != null && r.code !== 0;
      if (!clean && !wrote && !res.headersSent) { unname(); return notFoundOnFail && foundNone ? res.status(404).end() : res.status(502).json({ error: r.error || (r.truncated ? 'the transfer was cut short before its first byte' : `the program ended with ${r.code}`) }); }
      if (!clean && wrote) {
        if (r.untaken) console.warn(`[remote-fs] a download from ${id} was ended: ${r.error} — its reply was destroyed`);   // L5, said once
        try { res.destroy(new Error(r.error || `the program ended with ${r.code}`)); } catch { }
        return;
      }
      if (gone) return;
      if (zip && r.code === 18) {   // r10638: a FINISHED archive with files left out, delivered whole and the person told (the device's run hands no
        if (!wrote) name(); res.end(); if (typeof zip.notice === 'function') { try { zip.notice(zip.base, { n: 0, names: [], unnamed: true }); } catch { } }   // error output: files left out, not which)
        return;
      }
      if (!wrote) name();
      res.end();
    } catch (e) {
      if (!res.headersSent) { unname(); res.status(502).json({ error: e.message }); }
      else try { res.destroy(e); } catch {}   // r7522 (2): bytes already sent — destroyed, never a clean end of a cut file
    }
  }

  // Archives
  async archiveList(id, archivePath) {
    await this._win(id, 'archive-list');
    const kind = /\.zip$/i.test(archivePath) ? 'zip' : 'tar';
    const cmd = RC.remoteCommand(kind === 'zip'
      ? `${dec('a', 1)}; ${rel('a')}; unzip -l -qq "$a" 2>/dev/null | head -20050`
      : `${dec('a', 1)}; ${rel('a')}; tar -tvf "$a" 2>/dev/null | head -20050`, [archivePath]);
    const out = (await this._run(id, cmd, { timeoutMs: 30000, maxBuffer: 32 * 1024 * 1024 })).toString();
    const parsed = parseArchiveListing(kind, out);
    if (parsed.entries.length || kind === 'zip' || !out.trim()) return parsed;
    // BSD tar (macOS hosts) lists a different -tvf column layout the GNU
    // regex can't read — degrade to plain names rather than an empty viewer
    const names = (await this._run(id, RC.remoteCommand(`${dec('a', 1)}; ${rel('a')}; tar -tf "$a" 2>/dev/null | head -20000`, [archivePath]), { timeoutMs: 30000, maxBuffer: 32 * 1024 * 1024 })).toString();
    const entries = names.split('\n').filter(Boolean).map((n) => ({ name: n, size: 0, isDirectory: n.endsWith('/') }));
    return { type: kind, entries, total: entries.length, truncated: false };
  }
  // Stream a remote shell command's stdout into a LOCAL file, binary-safe on
  // both transports, size-capped. Core for archive entry extraction and the
  // local-parser previews (xlsx/docx/csv) that have no remote library.
  async _streamCmdToFile(id, { script, args = [] }, outPath, cap, { timeoutMs = 120000, what = 'file', exitZero = false } = {}) {   // B-3972 (ii-a): a fixed script and its names, never a command string   // exitZero (r11079 (g)): a program whose ONLY clean end is 0 (cat)
    const h = this._host(id);
    // r11787 F4: the command is BUILT before the out file is opened — a build refused by name (a name past the bound) leaves no empty
    // file and no open stream; the device road's sh reads the built command itself, the ssh road caps it INSIDE the script
    const cmd = h?.transport === 'dial' ? RC.remoteCommand(script, args) : RC.remoteCommand(`n=$1; shift; { ${script}; } | head -c "$n"`, [String(cap + 1), ...args]);
    let wsFault = null;
    const ws = fs.createWriteStream(outPath);
    ws.on('error', (e) => { wsFault = wsFault || e; });   // 主开发 r9801 (4): the local file's write errors held from its creation (unheard, the hub's uncaughtException exit)
    let written = 0;
    if (h?.transport === 'dial') {
      const dm = await this._dev(id);
      if (!dm) { try { ws.destroy(); } catch { } throw new Error(`device "${h.name}" is offline`); }
      let over = false;
      const r = await dm.runStream('sh', ['-c', cmd], { onData: (b) => { written += b.length; if (written > cap) { over = true; return; } try { ws.write(b); } catch { } }, by: this._actBy });
      await new Promise((done) => { if (wsFault) return done(); ws.on('error', done); ws.end(done); });   // 主开发 r10134 (f): a writer that failed never finishes — its error ends the wait
      if (wsFault) throw Object.assign(new Error(`${what} could not be written here (${wsFault.code || wsFault.message})`), { status: 500 });
      if (over) throw Object.assign(new Error(`${what} too large (>${Math.round(cap / 1048576)}MB)`), { status: 413 });
      if (r.code !== 0 && written === 0) throw new Error(`${what} read failed (exit ${r.code})`);
      // B-a1c5 L7: a copy CUT after its first byte (the belt, a lost link, a short count) is never handed on as the file
      if (r.error || r.truncated || (exitZero && r.code !== 0)) throw new Error(`${what} was not read whole (${r.error || (r.truncated ? 'its tail never came' : `its program ended with ${r.code}`)}) — open it again`);
      return { size: written };
    }
    const child = this._spawn(id, cmd);   // built above (F4): the cap INSIDE the script, the login shell sees no pipe
      ws.on('error', () => { try { child.kill(); } catch { } });   // 主开发 r10134 (should): a writer's fault ends the pull AT ONCE — the pipe only pauses the remote cat, said at the 2-minute bound before
    child.stdout.on('data', (b) => { written += b.length; });
    child.stdout.pipe(ws);
    child.stderr.on('data', () => { });
    const timer = setTimeout(() => { try { child.kill(); } catch { } }, timeoutMs);
    const code = await new Promise((resolve) => child.on('close', resolve));
    clearTimeout(timer);
    await new Promise((done) => (ws.writableFinished || wsFault ? done() : (ws.on('finish', done), ws.on('error', done))));   // a write that failed never finishes: its error ends the wait
    if (wsFault) throw Object.assign(new Error(`${what} could not be written here (${wsFault.code || wsFault.message})`), { status: 500 });
    if (written > cap) throw Object.assign(new Error(`${what} too large (>${Math.round(cap / 1048576)}MB)`), { status: 413 });
    if (code !== 0 && written === 0) throw new Error(`${what} read failed (exit ${code})`);
    if (code === null || code === 255) throw new Error(`${what} was not read whole (${code === null ? 'its bound ended it' : 'the link dropped'}) — open it again`);   // B-a1c5 L7: the ssh road's cut
    return { size: written };
  }
  // Pull one remote file to a local path (bounded).
  async fetchToLocal(id, filePath, outPath, cap = 20 * 1024 * 1024) {
    const w = await this._win(id); if (w) return this._winFetchToLocal(w, filePath, outPath, cap);
    return this._streamCmdToFile(id, { script: `${dec('f', 1)}; ${rel('f')}; cat "$f"`, args: [filePath] }, outPath, cap, { what: 'file', exitZero: true });
  }
  // Extract ONE entry off the host into a LOCAL file (the archive viewer's
  // entry-click path — it opens the temp file through the normal viewer
  // pipeline, which is local by definition).
  async archiveExtractEntry(id, archivePath, entry, outPath) {
    await this._win(id, 'archive-entry');
    // unzip treats [ ] * ? as globs — escape for a literal member name (the escaped form rides as its own argument)
    const zipLit = entry.replace(/([\[\]*?])/g, '\\$1').replace(/^-/, '\\-');   // r11685: a member «-x» / «-d» is never unzip's option
    const script = `${dec('a', 1)}; ${rel('a')}; ${dec('e', 2)}; ${dec('z', 3)}; case "$a" in *.zip) unzip -p "$a" "$z";; *) tar -xOf "$a" -- "$e";; esac`;   // r11685: a member is never tar's option (its to-command, its checkpoint action)
    return this._streamCmdToFile(id, { script, args: [archivePath, entry, zipLit] }, outPath, 200 * 1024 * 1024, { what: 'entry' });
  }
  async archiveExtract(id, archivePath, destDir) {
    await this._win(id, 'archive-extract');
    const cmd = RC.remoteCommand(`${dec('a', 1)}; ${rel('a')}; ${dec('d', 2)}; ${rel('d')}; mkdir -p "$d" && case "$a" in *.zip) unzip -n "$a" -d "$d";; *.tar.gz|*.tgz) tar -xzkf "$a" -C "$d";; *.tar) tar -xkf "$a" -C "$d";; *) tar -xkf "$a" -C "$d";; esac`, [archivePath, destDir]);
    await this._run(id, cmd, { timeoutMs: 300000 });
    return { success: true };
  }
  async makeArchive(id, destPath, parentDir, names) {
    await this._win(id, 'make-archive');
    const list = (names || []).map(String);
    // r11787 F3: a selected name that is empty, «.» or «..» names the folder itself or its parent, never an entry of it (an empty one
    // behind «./» would take the whole parent): refused by name before anything runs — only a hand-made request reaches it
    const odd = list.find((n) => n === '' || n === '.' || n === '..');
    if (odd !== undefined) throw Object.assign(new Error(`a selected name ${JSON.stringify(odd)} names the folder itself or its parent, not an entry of it — the archive was not made`), { code: 'archive_name_refused', status: 400 });
    // the release's four kinds, read as its «case» read them (case-sensitive, the first match wins); any other ran nothing but the cd
    const d = String(destPath);
    const kind = /\.zip$/.test(d) ? 'zip' : /\.tar\.gz$|\.tgz$/.test(d) ? 'czf' : /\.tar$/.test(d) ? 'cf' : /\.tar\.xz$/.test(d) ? 'cJf' : null;
    const CD = `${dec('p', 1)}; ${rel('p')}; cd "$p" || exit 1`;   // every part runs in the parent: a relative path reads there, as at the release
    if (!kind) { await this._run(id, RC.remoteCommand(CD, [parentDir])); return { success: true }; }
    // r11787 F1: WHAT FIT AT THE RELEASE STILL FITS — the names ride in PARTS under the builder's bound (a byte outside the plain set
    // costs five characters), and nothing is ever half-done without a word (r11806 M1: ONE SHAPE FOR BOTH KINDS). The archive is built
    // BESIDE the destination — zip in its temporary archive (the standing one copied in first, so zip adds to it as at the release), tar
    // reading its names from a NUL-separated list that built commands wrote («--null -T», read verbatim) into its own temporary archive —
    // and only an archive made WHOLE is synced there (sync_file, the ONE helper) and moved onto the destination. Any failing step removes
    // both side files: the destination is as it was, and the step is said («part k of n»; tar's own run is its last step).
    const rnd = require('crypto').randomBytes(6).toString('hex');
    const tmp = `${d}.vs-part-${rnd}${kind === 'zip' ? '.zip' : ''}`;   // zip adds «.zip» to a name without it; tar's kind is its flag
    const listF = `${d}.vs-names-${rnd}`;   // tar's list (zip has none: removing a file that is not there is nothing)
    // r11812 M2: AN ARCHIVE THE RELEASE MADE IS STILL MADE. The archiver's own «finished, with something left out or changed» end is a
    // FINISHED archive: zip's 18 (a file it could not read, left out) and GNU tar's 1 at a create (a file changed while it was read); a
    // tar that is not GNU tar cannot tell the two (bsdtar ends 1 for any error): its 1 is a failure. Zip's 12 («nothing to do») is a
    // part none of whose names was there: the later parts go on, and only a selection of which NO part added anything is not made (the
    // release's one command ended 12 the same). A step that finished prints «vs-archive-said <its end>» and the program's own words on
    // its output (zip's «adding:» lines left out); every other end says those words on its error and fails the step, as before.
    const SAID = 'vs-archive-said';
    const ZIP = `o=$(zip -r -nw "$t" "$@" 2>&1); r=$?; o=$(printf '%s\\n' "$o" | grep -v -e '^ *adding: ' -e '^ *updating: '); case $r in 0|12|18) printf '${SAID} %s\\n%s\\n' "$r" "$o";; *) printf '%s\\n' "\${o:-zip ended $r}" >&2; exit "$r";; esac`;
    const PART = kind === 'zip'
      ? `${CD}; ${dec('t', 2)}; ${rel('t')}; shift 2; for a in "$@"; do v=$(printf %b. "$a"); v=\${v%.}; case $v in /*) set -- "$@" "$v";; *) set -- "$@" "./$v";; esac; shift; done; ${ZIP}`
      : `${CD}; ${dec('l', 2)}; ${rel('l')}; shift 2; for a in "$@"; do v=$(printf %b. "$a"); v=\${v%.}; case $v in @*) v=./$v;; esac; printf '%s\\0' "$v" >> "$l" || exit 1; done`;
    const side = kind === 'zip' ? tmp : listF;   // what a part writes
    const room = RC.MAX_COMMAND - RC.remoteCommand(PART, [parentDir, side]).length - 16;
    const parts = []; let cur = [], size = 0;
    for (const n of list) {
      const e = RC.encodeArg(n).length + 3;
      if (e > room) throw Object.assign(new Error(`a selected name is too long to send to that machine (${e} characters encoded, over the ${room} a part may carry) — the archive was not made`), { code: 'archive_name_too_long', status: 413 });
      if (cur.length && size + e > room) { parts.push(cur); cur = []; size = 0; }
      cur.push(n); size += e;
    }
    if (cur.length) parts.push(cur);
    const drop = () => this._run(id, RC.remoteCommand(`${CD}; ${dec('a', 2)}; ${rel('a')}; ${dec('b', 3)}; ${rel('b')}; rm -f "$a" "$b"`, [parentDir, tmp, listF]), { timeoutMs: 60000 }).catch(() => { });
    const said = (step, e) => Object.assign(new Error(`the archive of ${list.length} names was not made: ${step} failed (${String((e && e.message) || e).slice(0, 300)}) — the destination is as it was`), { code: 'archive_part_failed', status: 502 });
    const heard = [];   // r11812 M2: each finished step's end and the program's own words
    const hear = (out) => { const m = String(out || '').match(/(?:^|\n)vs-archive-said (\d+)\n([\s\S]*)$/); if (m) heard.push({ end: Number(m[1]), words: m[2].trim() }); };
    const asDest = (s) => s.split(tmp).join(d).split(listF).join(d);   // the program names its temporary archive: the person reads the destination
    // r11812 M2: tar's end read the same on both roads — GNU tar's 1 finished the archive (told by its own «--version»); any other tar's 1
    // and every other end: not made, its temporary archive removed, its words said
    const TAR_END = `w=; case $r in 0) w=0;; 1) case $(tar --version 2>/dev/null) in *"GNU tar"*) w=1;; esac;; esac; [ -n "$w" ] || { rm -f "$t"; printf '%s\\n' "\${o:-tar ended $r}" >&2; exit "$r"; }; printf '${SAID} %s\\n%s\\n' "$r" "$o"`;
    // r11915 (B-3972): A TAR THAT READS NO LIST OF NAMES (busybox's own: no «--null», no «-T»). THE ROAD IS CHOSEN BEFORE ANYTHING IS WRITTEN
    // on that machine, in THE FIRST STEP's OWN COMMAND (r11917 W1: no start more where tar reads a list): a probe that writes nothing (an
    // empty list read, the archive /dev/null), under the same shell as the act — where it answers, the list starts empty and the step says
    // «list»; else NOTHING is written and it says «args». There the names ride as tar's OWN arguments in ONE command — each decoded, after
    // «--», named as the list road names them (an «@» name behind «./», as on every tar) — into the same temporary archive, synced and
    // moved whole; a selection past one command is refused BY NAME before anything is WRITTEN (only the probe, which writes nothing, has
    // run). MEASURED on two tars only (GNU tar, busybox's); what the probe answers on a Mac's tar is NOT MEASURED: whichever it answers,
    // one of the two roads runs, and on the one-command road the named cost applies (r11971). What archived at the release (its one line
    // of names) still archives on the two measured tars. THE COST, named (kb B-3972): on such a machine a selection whose
    // names do not fit one command of the builder is refused — about 2,300 names of 25 Latin characters (3,700 of 14), about 950 of four
    // Chinese characters and a suffix (500 of eight); the release's one line went up to the machine's own limit
    const oneCommand = async () => {   // the road where tar reads no list: ONE command, or refused by name (nothing was written)
      const ONE = `${CD}; ${dec('t', 2)}; ${rel('t')}; ${dec('d', 3)}; ${rel('d')}; shift 3; for a in "$@"; do v=$(printf %b. "$a"); v=\${v%.}; case $v in @*) v=./$v;; esac; set -- "$@" "$v"; shift; done; o=$(tar -${kind} "$t" -- "$@" 2>&1); r=$?; ${TAR_END}; ${SYNC_FILE}; sync_file "$t" && mv -f "$t" "$d"`;
      let one;
      try { one = RC.remoteCommand(ONE, [parentDir, tmp, d, ...list]); }
      catch (e) {
        if (e && e.code === 'remote_command_too_long') throw Object.assign(new Error(`the archive of ${list.length} names was not made: the tar on that machine takes the names only on its own command line, and these names are too many for one command to it — select fewer and archive them in turns (nothing was written there)`), { code: 'archive_too_many_names', status: 413 });
        throw e;
      }
      try { hear(await this._run(id, one, { timeoutMs: 300000 })); } catch (e) { await drop(); throw said('its one step', e); }
      const told = archiveSaid(asDest(heard.map((h) => h.words).filter(Boolean).join('\n')));
      return told ? { success: true, warnings: told } : { success: true };
    };
    // the first step: zip's temporary archive holds the standing one (if any); tar's list starts empty — under a part's bound
    // (r11806 S1: a standing archive of some GB is copied; the release's one command had 300 s for the whole act)
    let road = 'list';
    try {
      const first = await this._run(id, RC.remoteCommand(kind === 'zip'
        ? `${CD}; ${dec('d', 2)}; ${rel('d')}; ${dec('t', 3)}; ${rel('t')}; if [ -e "$d" ]; then cp -p "$d" "$t" || exit 1; fi`
        : `${CD}; ${dec('l', 2)}; ${rel('l')}; if tar -cf /dev/null --null -T /dev/null >/dev/null 2>&1; then : > "$l" || exit 1; echo list; else echo args; fi`, kind === 'zip' ? [parentDir, d, tmp] : [parentDir, listF]), { timeoutMs: 300000 });
      if (kind !== 'zip') {   // r11917 W1: the road, said by the first step itself; r11971: an answer that is neither word is a FAILED first step (never a road by default)
        // r11973: the LAST line that IS one of the two words (a shell that prints at its exit keeps its road); no word at all: no road
        const word = String(first).split('\n').map((x) => x.trim()).filter((x) => x === 'list' || x === 'args').pop();
        if (word === 'args') road = 'args'; else if (word !== 'list') throw new Error(`it answered neither road (${JSON.stringify(String(word || '').slice(0, 60))})`);
      }
    } catch (e) { await drop(); throw said('its first step', e); }
    if (road === 'args') return oneCommand();
    for (let k = 0; k < parts.length; k++) {
      try { hear(await this._run(id, RC.remoteCommand(PART, [parentDir, side, ...parts[k]]), { timeoutMs: 300000 })); }
      catch (e) { await drop(); throw said(`part ${k + 1} of ${parts.length}`, e); }
    }
    if (kind === 'zip' && heard.length === parts.length && heard.every((h) => h.end === 12)) {   // no part added anything: the release's 12, not made
      await drop();
      throw Object.assign(new Error(`the archive of ${list.length} names was not made: none of them was there to add (zip said: ${asDest(heard.map((h) => h.words).join(' ')).slice(0, 300)}) — the destination is as it was`), { code: 'archive_nothing_added', status: 400 });
    }
    // the last step, ONE for both kinds: tar builds its temporary archive from the list (the list removed either way; a tar that ended
    // non-zero takes its temporary archive with it); then the WHOLE archive is synced and moved onto the destination
    // (r11812 M2: GNU tar's 1 finished the archive, told by its own «--version»; any other tar's 1 and every other end: not made)
    const BUILD = kind === 'zip' ? ':' : `o=$(tar -${kind} "$t" --null -T "$l" 2>&1); r=$?; rm -f "$l"; ${TAR_END}`;
    try {
      hear(await this._run(id, RC.remoteCommand(`${CD}; ${dec('t', 2)}; ${rel('t')}; ${dec('d', 3)}; ${rel('d')}; ${dec('l', 4)}; ${rel('l')}; ${BUILD}; ${SYNC_FILE}; sync_file "$t" && mv -f "$t" "$d"`, [parentDir, tmp, d, listF]), { timeoutMs: 300000 }));
    } catch (e) { await drop(); throw said('its last step', e); }
    // MADE — and the person is told what the program said about what it left out or changed, in the act's own answer (a part's
    // «nothing to do» line is not said: the archive was made of the other parts)
    const told = archiveSaid(asDest(heard.map((h) => (h.end === 12 ? h.words.split('\n').filter((x) => !/Nothing to do/.test(x)).join('\n') : h.words)).filter(Boolean).join('\n')));
    return told ? { success: true, warnings: told } : { success: true };
  }

  // Directory autocomplete (delegated — HostManager already has it)
  dirComplete(id, input) { return this.hosts.dirComplete(id, input, { by: this._actBy }); }
  dirSlice(id, opts) { return this.hosts.dirSlice(id, opts, { by: this._actBy }); }  // lane path-field: the path field's slice on that machine
}

module.exports = { RemoteFs, parseArchiveListing, archiveSaid, FS_PORTABLE_CAP, WIN_REFUSED, filesOutdatedText, fsErrorBody, shq, shqp, homeFromOutput, dec, atHome, rel };   // B-e0df (r6340 (6)): the ONE quoting pair, a name and a path, for the routes too
