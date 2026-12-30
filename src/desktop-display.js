'use strict';
/**
 * DESKTOP DISPLAY — machine FACTS and machine ACTS for desktop-app windows
 * (docs/design-desktop-apps §2 row 2; P8-1, 2026-09-13; r2 2026-09-14).
 * SHARED tier: node builtins + src/cli-identity.js only, so the device daemon
 * can bundle it later; `hostId` is a PARAMETER of every entry point (v1 is
 * local-only and REFUSES any other host by name — never a silent local
 * fallback).
 *
 * What lives here: which binaries exist (`binOnPath`, memoised YES-only like
 * `hostCanIdentify` — and RE-STATTED at every spawn, see `assertExecutable`),
 * X display allocation through `-displayfd` (never a guessed `:N` — two
 * keepers, a Wayland session's Xwayland and the singleton desktop all mint
 * displays on this box), the Xauthority cookie file (written in the binary
 * format directly — no `xauth` spawn, and the server reads the cookie under
 * ANY display number: measured 2026-09-13, a placeholder `:0` entry
 * authorised connections to the real `:3`, while a client with no entry for
 * `:3` was refused), the RFB banner READ-probe (the picture server is
 * "listening" when it sends `RFB 003.008`; measured: x11vnc answers a silent
 * client after ~320 ms — its websocket sniff — so the probe waits, it never
 * writes), THE BRING-UP RECIPES (`RECIPES`, one per name the PURE table's
 * `recipes[via]` can say — the keeper looks a name up and never spells a
 * rung), the window enumeration a P9 window target will reuse (`xdotool
 * search --onlyvisible` for the mapped set + ONE `xwininfo -root -tree` for
 * names/classes/geometry — two spawns per call whatever N is), the xpra
 * version probe, and the PROCESS facts the keeper's r2/r3 defects were all
 * missing: `listenerHeldBy` (WHO holds the 127.0.0.1:<port> LISTEN socket —
 * x11vnc 0.9.17 does not exit when its `-rfbport` is taken: measured, it
 * printed `PORT=<the requested port>` on stdout, bound `[::1]:<the same
 * number>` and left `127.0.0.1:<port>` to the stranger the bridge then
 * relays), `sessionCensus`/`sessionSample` (every pid in the SESSIONS the
 * keeper's detached leaders own — a `sh -c 'x & sleep'` wrapper's children,
 * the launcher whose work is in a child) and `environHas` (the per-session
 * env marker that identifies a straggler after its leader is gone and the
 * pid could have been recycled).
 *
 * What does NOT live here: decisions (which backend, whether to launch, when
 * to stop) and records — those are desktop-apps.js (PURE) and the keeper.
 *
 * EVERY SPAWN IS AWAITED AND KEEPS AN `error` LISTENER FOR LIFE (r2): a
 * ChildProcess whose spawn fails emits `error` asynchronously, and an `error`
 * event with no listener is an UNCAUGHT EXCEPTION that kills the whole
 * server — reproduced on the real keeper by probing a shim x11vnc, deleting
 * it and launching (`binOnPath` remembers a YES for good, so the memo handed
 * the keeper a path that no longer existed). `spawnDetached` resolves on the
 * child's `spawn` event and rejects on `error`, and the listener stays
 * attached so a later `error` (a signal that cannot be delivered) is a
 * rejected promise or a logged event, never a crash.
 *
 * MEASURED FACTS THIS FILE ENCODES (dev box, Ubuntu 25.10, x11vnc 0.9.17):
 *   · x11vnc EXITS when `WAYLAND_DISPLAY` is in its environment ("Wayland
 *     display server detected … Exiting"), even with `-display :N` naming an
 *     Xvfb — and even when the name it holds does not exist (re-measured
 *     2026-10-02); `x11Env()` pins XDG_SESSION_TYPE=x11 for every process on a
 *     private display (GTK/Qt get GDK_BACKEND=x11 / QT_QPA_PLATFORM=xcb, SDL
 *     SDL_VIDEODRIVER=x11, for the same reason — a Wayland session's toolkits
 *     would otherwise ignore DISPLAY), and the keeper's own X server /
 *     x11vnc / xpra spawns drop the variable (`withoutWayland`).
 *   · DELETING `WAYLAND_DISPLAY` IS NOT ENOUGH (2026-10-02, the owner's Blender
 *     on xpra :4 opened on the machine's physical screen, its VibeSpace window
 *     waiting for ever): libwayland's wl_display_connect(NULL) with the
 *     variable unset tries `wayland-0` under XDG_RUNTIME_DIR — the user's own
 *     compositor — and Blender's GHOST prefers Wayland whenever a connect
 *     succeeds. `x11Env()` NAMES a display that cannot exist
 *     (NO_WAYLAND_DISPLAY: relative ⇒ $XDG_RUNTIME_DIR/<it>, where nothing
 *     listens; never "" — some toolkits read "" as unset).
 *   · Xvfb answers `-displayfd` in ~40 ms; x11vnc's first banner ~350 ms after
 *     spawn; Xvfb 1024x768x24 = 65 MB RSS, x11vnc = 14.5 MB, xmessage = 5.8 MB.
 *   · both die cleanly on SIGTERM; `xwininfo -root -tree` lists an unmanaged
 *     top-level with name, class and geometry; `wmctrl -l` needs a WM.
 *   · x11vnc with a TAKEN `-rfbport` does not exit and does not autoport
 *     honestly: `-localhost` binds 127.0.0.1 AND ::1, the IPv4 bind fails,
 *     the IPv6 one succeeds on the SAME number, stdout still says
 *     `PORT=<requested>` — so the recorded number can be "right" while the
 *     address the bridge connects to belongs to somebody else. The only fact
 *     is the socket's owner.
 *
 * XPRA (P8-2, measured 2026-09-21 on xpra v6.5.3 / xpra-html5 21, this box):
 *   · `xpra start --daemon=no --displayfd=3` answers the display number on
 *     fd 3 ~1.2 s after spawn (it starts its own Xvfb, `--use-display=no`
 *     spelled so it never adopts a stranger's display), the `--bind-tcp`
 *     port answers `GET /` 200 (the html5 client) at ~2.3 s, and a GTK app
 *     started on the display has a mapped window at ~2.5 s. The port is the
 *     READY fact — xpra sniffs HTTP vs its own protocol on ONE socket, so the
 *     bridge relays a WebSocket to the same number.
 *   · idle RSS: xpra 86 MB + its Xvfb 98 MB at `-screen 0 4096x2304x24`
 *     (192 MB with xpra's default 8192x4096 — the framebuffer is the whole
 *     difference, and `--resize-display=yes` only ever resizes DOWN to the
 *     client, so 4096x2304 is the ceiling a 4K viewport can ask for) +
 *     gnome-calculator 132 MB; idle CPU over 10 s with no client: 0 %.
 *   · `xpra info tcp://127.0.0.1:<port>` costs ~115-135 ms and a full
 *     connection per call (1,048 lines, a `windows.<xid>.*` family with
 *     title/class-instance/pid/size) — too dear for a poll. The live window
 *     title + icon ride the html5 PROTOCOL for free (`new-window` /
 *     `window-metadata` / `window-icon` packets, pushed on every change) and
 *     that is what the client renders; the server-side snapshot a route wants
 *     is `enumerateWindows` (two spawns, ~10 ms) through `seamlessWindows`,
 *     which drops xpra's own `Xpra-CorralWindow-*` wrappers and 1x1 leaders.
 *   · with XAUTHORITY unset in its env, `xpra start` wrote the cookie into
 *     the user's REAL ~/.Xauthority (mtime moved during the measurement);
 *     the recipe pins XAUTHORITY to the per-app file and xpra's `xauth add`
 *     lands there, so the app started with the same file is admitted.
 *   · `--commands=no` disables `--start*` too (measured: no "started command"
 *     line, no app) — the recipe leaves commands on and starts NOTHING
 *     through xpra: the keeper spawns the app itself (its own detached
 *     leader, handle + starttime + session marker — every keeper rule
 *     unchanged; under xpra's `--start-child` the app would be xpra's child
 *     with no handle, and its exit would read as `display-gone`).
 *   · xpra's `--input-method=auto` launches an ibus-daemon that wrote under
 *     the real ~/.config/ibus; `none` keeps the session to xpra + Xvfb.
 */
const fs = require('fs');
const os = require('os');
const net = require('net');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const cliIdentity = require('./cli-identity');
const { BROWSER_BINS } = require('./desktop-apps'); // B-bfe6: the browser families' binary names — ONE list, the PURE model's
const { INSTALL_FILES } = require('./install-slot'); // lane C verify r2 (F3/F4): the detached install's log / pidfile / exit file names — ONE spelling, the launcher's
const OFFICE = require('./office-open'); // §7.9: the LibreOffice binaries + each module's library name — ONE table, the PURE model's
const MC = require('./mark-carriers.js'); // row B-6bb9: who carries a session's marker — read by a child of its own, ended at a bound, never here
const SP = require('./storage-path.js'); // B-1425: the witness's mount roots (SHARED; none in a process nobody set — the daemon, a child)
const PA = require('./sock-path.js'); // where a picture's socket file lives, and the one spelling of a picture's address (a file, or a port of 127.0.0.1)
const { lookSocketRoot } = require('./socket-dir.js'); // the folder of those files: made 0700, verified, never through a planted link; a folder that does not answer is a refusal by name
const PL = require('./proc-listen.js'); // which ports a process listens on (async, bounded)

const LOCAL_HOST_IDS = new Set([null, undefined, '', 'local']);
function assertLocal(hostId, what) {
  if (LOCAL_HOST_IDS.has(hostId)) return;
  const e = new Error(`desktop-display ${what}: host ${JSON.stringify(String(hostId))} — desktop apps are local-only in v1 (the daemon op is not written yet)`);
  e.code = 'unsupported-host';
  throw e;
}
const namedError = (code, msg) => { const e = new Error(msg); e.code = code; return e; };

// ── binaries on PATH ─────────────────────────────────────────────────────────
/** A YES is a platform fact and is remembered for good; a NO is re-checked
 *  after BIN_RECHECK_MS (a package install must be seen without a restart).
 *  A memoised YES is a PROBE answer, not a guarantee at spawn time — every
 *  spawn re-stats its path through `assertExecutable`, which forgets a YES
 *  that stopped being true. */
const BIN_RECHECK_MS = 60000;
const _binMemo = new Map(); // name -> { at, path, pending? }
/** B-1425: A PATH DIR ON A MOUNT IS NEVER STATTED FROM THE MAIN THREAD. The walk stats a local dir as before (µs). A dir
 *  under one of the witness's mount roots (src/storage-path.js rootOf — a production checkout's data/bin on NFS is on the
 *  hub's PATH whenever a person launches it from a shell):
 *    · a STORAGE root (a storage row, a FUSE / SMB / WebDAV mount): never read and never an answer — every spawn re-stats
 *      its binary on the main thread (assertExecutable), which the guard refuses there; the release's walk found nothing
 *      there either (the guard refused its stat), now without the refusal;
 *    · any other root (NFS, the mount the instance lives on, a view of a local disk): answered from the last ASYNC stat
 *      into it (`_mountFacts`, landed by `landMounts`). A dir not answered yet leaves the walk PENDING: nothing is
 *      remembered, one background walk per (name, dirs) is started, and its landing drops the memo so the next ask walks
 *      again — in PATH order, every dir known. hostFacts awaits that landing (its first answer is exact).
 *  EACH MOUNT DIR IS READ ONCE (the cure's total bound): one readdir per dir per BIN_RECHECK_MS answers every name asked of
 *  it, and only a name the dir holds costs one stat (its exec bit) — thirty probe names cost one listing, not thirty stats.
 *  The reads into ONE root run one after another, each bounded by MOUNT_STAT_DEADLINE_MS from its own start (past it: no
 *  answer this round); while one is past its bound the root is HELD and every ask into it answers at once, queuing
 *  nothing — a hung mount holds ONE pool thread, whatever its dirs on PATH. A process with no roots (the device daemon, a
 *  suite) walks every dir as before — and so does the hub BEFORE the witness has set its roots (the first moments of a
 *  boot): until then rootOf answers null and the walk stats as the release did. */
const MOUNT_STAT_DEADLINE_MS = 2000;
const _mountFacts = new Map(); // `${dir}\0${name}` -> { at, yes }
const _mountRoots = new Map(); // root -> { tail: the last read queued, held: a read past its bound has not returned }
const _mountLists = new Map(); // dir -> { at, names: Set | null, inflight: Promise | null } — the dir's listing
const _landing = new Map();    // `${name}\0${the env's mount dirs}` -> the walk in flight
const pathDirs = (env) => String((env && env.PATH) || '').split(path.delimiter).filter(Boolean);
const rootOfDir = (dir) => { try { return SP.rootOf(dir) || null; } catch { return null; } };
function mountFact(dir, name, now) {
  const f = _mountFacts.get(dir + '\0' + name);
  return f && (f.yes || now() - f.at < BIN_RECHECK_MS) ? f : null;
}
function binOnPath(name, { env = process.env, now = Date.now } = {}) {
  if (typeof name !== 'string' || !name || /[\/\0]/.test(name)) return null;
  const hit = _binMemo.get(name);
  if (hit && !hit.pending && (hit.path || now() - hit.at < BIN_RECHECK_MS)) return hit.path;
  let found = null, pending = false;
  for (const dir of pathDirs(env)) {
    const p = path.join(dir, name), r = rootOfDir(dir);
    if (r && r.kind === 'storage') continue;
    if (r) { const f = mountFact(dir, name, now); if (!f) { pending = true; continue; } if (f.yes) { found = p; break; } continue; }
    try { const st = fs.statSync(p); if (st.isFile() && (st.mode & 0o111)) { found = p; break; } } catch { /* not here */ }
  }
  _binMemo.set(name, pending ? { at: now(), path: found, pending: true } : { at: now(), path: found });
  if (pending) landMounts(name, { env, now }).catch(() => { });
  return found;
}
/** ONE read into `root` → its value | undefined (past its bound, or the root held), never rejects: queued behind the
 *  root's previous read, bounded from its own start; a held root answers undefined at once. */
function rootIO(root, work) {
  let r = _mountRoots.get(root);
  if (!r) _mountRoots.set(root, r = { tail: Promise.resolve(), held: false });
  if (r.held) return Promise.resolve(undefined);
  const run = r.tail.then(() => (r.held ? undefined : new Promise((resolve) => {
    let over = false;
    const timer = setTimeout(() => { over = true; r.held = true; resolve(undefined); }, MOUNT_STAT_DEADLINE_MS);
    if (timer.unref) timer.unref();
    Promise.resolve().then(work).then((v) => v, () => undefined).then((v) => { clearTimeout(timer); if (over) r.held = false; else resolve(v); });
  })));
  r.tail = run;
  return run;
}
/** The dir's names (one readdir per BIN_RECHECK_MS, one in flight) → Set | undefined (no answer this round). */
function listOf(root, dir, now) {
  const L = _mountLists.get(dir);
  if (L && L.names && now() - L.at < BIN_RECHECK_MS) return Promise.resolve(L.names);
  if (L && L.inflight) return L.inflight;
  const inflight = rootIO(root, () => fs.promises.readdir(dir).then((xs) => new Set(xs), () => new Set())).then((names) => {
    if (names === undefined) _mountLists.delete(dir); else _mountLists.set(dir, { at: now(), names, inflight: null });
    return names;
  });
  _mountLists.set(dir, { at: L ? L.at : 0, names: L ? L.names : null, inflight });
  return inflight;
}
/** Is `name` an executable in `dir` (under `root`)? → true | false | undefined (no answer this round). */
async function factInto(root, dir, name, now) {
  const names = await listOf(root, dir, now);
  if (names === undefined) return undefined;
  if (!names.has(name)) return false;
  return rootIO(root, () => fs.promises.stat(path.join(dir, name)).then((st) => st.isFile() && !!(st.mode & 0o111), () => false));
}
/** Land the facts of the env's non-storage mount dirs for `name` (the ones not known), then drop its memo — one walk in
 *  flight per (name, dirs), shared. */
function landMounts(name, { env = process.env, now = Date.now } = {}) {
  const mounts = pathDirs(env).map((d) => [d, rootOfDir(d)]).filter(([, r]) => r && r.kind !== 'storage');
  const key = name + '\0' + mounts.map(([d]) => d).join(path.delimiter);
  if (_landing.has(key)) return _landing.get(key);
  const todo = mounts.filter(([d]) => !mountFact(d, name, now));
  if (!todo.length) return Promise.resolve();
  const walk = Promise.all(todo.map(([d, r]) => factInto(r.root, d, name, now).then((yes) => { if (yes !== undefined) _mountFacts.set(d + '\0' + name, { at: now(), yes }); })))
    .then(() => { const m = _binMemo.get(name); if (m && m.pending) _binMemo.delete(name); })
    .finally(() => _landing.delete(key));
  _landing.set(key, walk);
  return walk;
}
function resetBinMemo() { _binMemo.clear(); _mountFacts.clear(); _mountLists.clear(); }
/** Drop ONE memoised answer (a YES that a re-stat just refuted) — and what the mount dirs said about it. */
function forgetBin(name) { _binMemo.delete(name); for (const k of [..._mountFacts.keys()]) if (k.endsWith('\0' + name)) _mountFacts.delete(k); }
/** Re-stat a binary path IMMEDIATELY before spawning it. Throws a named
 *  `exec-vanished` and forgets the memo when the path is no longer an
 *  executable file — the next `hostFacts` re-probes it. */
function assertExecutable(binPath, name) {
  try {
    const st = fs.statSync(binPath);
    if (st.isFile() && (st.mode & 0o111)) return binPath;
  } catch { /* fall through */ }
  if (name) forgetBin(name);
  throw namedError('exec-vanished', `${name || path.basename(String(binPath))} is no longer an executable at ${binPath} (it was when probed; uninstalled or replaced since)`);
}

/** The light WMs, the window enumeration and the X helpers — binaries no rung's `needs` names. */
const HELPER_BINS = Object.freeze(['xfwm4', 'openbox', 'xdotool', 'wmctrl', 'xwininfo', 'xdpyinfo', 'xauth', 'xrdb']);
/** Every binary a backend rung, a light WM or the enumeration may need: the rungs' `needs` DERIVED from the table (a
 *  pseudo-binary like `desktop-singleton:running` is a fact, not a file — rv-desktop F-B5), then the helpers. */
function probeBinsOf(table = require('./desktop-apps').DISPLAY_BACKENDS) {
  return Object.freeze([...new Set([...table.flatMap((b) => b.needs.flat()).filter((n) => !n.includes(':')), ...HELPER_BINS])]);
}
const PROBE_BINS = probeBinsOf();

/**
 * B-bfe6 — IS THIS BROWSER BINARY A SNAP? (a FACT; the PURE `profileDirVerdict`
 * decides what it means). Ubuntu ships `/usr/bin/firefox` and
 * `/usr/bin/chromium-browser` as small shell scripts that `exec /snap/bin/<name>`
 * (measured on this box, 2026-09-23: /usr/bin/firefox = a 2,377-byte POSIX
 * script ending `exec /snap/bin/firefox "$@"`, snap firefox 156.0-1), and a
 * snap sees a PRIVATE /tmp and no hidden top-level folder of $HOME — a profile
 * dir outside that is silently replaced by one the snap can see. Answers
 * 'snap' when the resolved path lies under /snap/, or the file is a script
 * (≤ 64 KiB, `#!`) that names /snap/bin/; else null. Remembered per
 * (path, mtime, size) — a package swap re-reads.
 */
const _confMemo = new Map();
function browserConfinement(binPath) {
  if (typeof binPath !== 'string' || !binPath) return null;
  let st, real;
  try { real = fs.realpathSync(binPath); st = fs.statSync(real); } catch { return null; }
  const key = `${real}|${st.mtimeMs}|${st.size}`;
  if (_confMemo.has(key)) return _confMemo.get(key);
  let out = null;
  if (real.startsWith('/snap/')) out = 'snap';
  else if (st.isFile() && st.size <= 65536) {
    try { const head = fs.readFileSync(real, 'latin1'); if (head.startsWith('#!') && /\/snap\/bin\//.test(head)) out = 'snap'; } catch { /* unreadable ⇒ no claim */ }
  }
  _confMemo.set(key, out);
  return out;
}

/**
 * lane app-launch-singleton (fleet inc-mv7hxc2n-2cvr, .268) — WHO HOLDS A BROWSER'S DEFAULT PROFILE (a FACT; the PURE
 * launchVerdict decides what it means). Chrome keeps `<home>/<dir>/SingletonLock` as a symlink to `<hostname>-<pid>`
 * while a process runs on that profile (a second launch is handed to it and exits). → `{ dir, pid, sid, live }` (`sid` =
 * the holder's session id, from /proc/<pid>/stat — a keeper app is its own session leader, so it names the record) |
 * null (no lock, another host's lock, unreadable). Two reads per dir, async: a readlink and one /proc stat.
 */
async function profileLockFact({ home, dir, hostname = os.hostname() } = {}) {
  if (typeof home !== 'string' || !home.startsWith('/') || typeof dir !== 'string' || !dir) return null;
  const full = path.join(home, dir);
  let target;
  try { target = await fs.promises.readlink(path.join(full, 'SingletonLock')); } catch { return null; }
  const f = require('./desktop-apps').singletonLockFact(target, { hostname });
  if (!f || !f.here) return null;
  let stat = null;
  try { stat = await fs.promises.readFile(`/proc/${f.pid}/stat`, 'latin1'); } catch { stat = null; }
  const tail = stat ? stat.slice(stat.lastIndexOf(')') + 2).split(' ') : null; // after "pid (comm) ": state ppid pgrp session …
  const sid = tail && /^\d+$/.test(tail[3] || '') ? Number(tail[3]) : null;
  return { dir: full, pid: f.pid, sid, live: !!stat && !require('./proc-identity.js').endedRow(tail) };
}

/** `{ hostId, bins: { name: path|null }, xpra: { version, raw } | null, browsers: { name: { path, confinement } }, office, at }`.
 *  The browser families' binaries (B-bfe6) and LibreOffice's (§7.9) are probed beside the rung binaries; `browsers`
 *  names the present browsers, `office` = officeFacts (which binary, which modules). `fresh` (§7.9): a NO about
 *  LibreOffice is re-asked now — an install that just ended must be seen at once, not after BIN_RECHECK_MS. */
async function hostFacts({ hostId = null, env = process.env, bins = PROBE_BINS, now = Date.now, fresh = false } = {}) {
  assertLocal(hostId, 'hostFacts');
  if (fresh) { for (const e of OFFICE.OFFICE_EXECS) { const hit = _binMemo.get(e); if (hit && !hit.path) forgetBin(e); } _officeMemo.clear(); _mountLists.clear(); }   // + the mount dirs' listings (an install just ended)
  const out = {};
  const names = [...new Set([...bins, ...BROWSER_BINS, ...OFFICE.OFFICE_EXECS])];
  await Promise.all(names.map((b) => landMounts(b, { env, now }).catch(() => { }))); // B-1425: a mount dir on PATH answers off the main thread
  for (const b of names) out[b] = binOnPath(b, { env, now });
  const xpra = out.xpra ? { ...(await xpraVersion({ binPath: out.xpra, env })), www: xpraWwwDir({ binPath: out.xpra, env }) } : null;
  const browsers = {};
  for (const b of BROWSER_BINS) if (out[b]) browsers[b] = { path: out[b], confinement: browserConfinement(out[b]) };
  const office = await officeFacts({ bins: out, now });
  return { hostId: 'local', bins: out, xpra, browsers, office, at: now() };
}

/**
 * §7.9 — IS LIBREOFFICE HERE, AND WHICH MODULES? (a FACT; the PURE office-open.js `officeRowFor` decides what it
 * means). The binary is the first of OFFICE_EXECS on PATH (`bins` — hostFacts' probe); its REAL path's directory is
 * LibreOffice's program dir, and a module is installed when its library is there (MEASURED on this box, Ubuntu's
 * LibreOffice 26.2.5.2: libreoffice-writer ⇒ libswlo.so; libsclo.so / libsdlo.so absent until Calc / Impress are
 * installed — the binary alone starts without them). A snap (/usr/bin/snap, /snap/…) keeps its program dir to itself:
 * `modules: null` (not knowable — judged present, the snap decides), `confinement: 'snap'`. Async stats only, never a
 * spawn; a module's YES is remembered for the program dir's life, a NO re-asked after BIN_RECHECK_MS (an install must
 * be seen without a restart; hostFacts' `fresh` clears it). Never throws.
 *   → { exec: 'libreoffice'|'soffice'|null, path, program, confinement: 'snap'|null, modules: {writer, calc, impress}|null,
 *       fonts: {Carlito, Caladea}|null }
 * B-04da ② `fonts`: is each metric-compatible face (office-open OFFICE_FONTS) installed — a stat of the files the
 * distros' packages put down, plus the user's own ~/.local/share/fonts (memoised like a module; null for a snap, whose
 * fonts are its own).
 */
const _officeMemo = new Map(); // `${program}|${lib}` → { at, yes }
async function officeFacts({ bins = null, env = process.env, now = Date.now } = {}) {
  const none = { exec: null, path: null, program: null, confinement: null, modules: null };
  let exec = null, p = null;
  for (const e of OFFICE.OFFICE_EXECS) { const hit = bins && bins[e] !== undefined ? bins[e] : binOnPath(e, { env, now }); if (hit) { exec = e; p = hit; break; } }
  if (!p) return none;
  let real = null;
  try { real = await fs.promises.realpath(p); } catch { return none; } // vanished between the probe and now
  if (real.startsWith('/snap/') || path.basename(real) === 'snap') return { exec, path: p, program: null, confinement: 'snap', modules: null, fonts: null };
  const program = path.dirname(real);
  const modules = {};
  for (const k of OFFICE.MODULE_KEYS) {
    const key = `${program}|${OFFICE.OFFICE_MODULES[k].lib}`;
    const hit = _officeMemo.get(key);
    if (hit && (hit.yes || now() - hit.at < BIN_RECHECK_MS)) { modules[k] = hit.yes; continue; }
    let yes = false;
    try { await fs.promises.access(path.join(program, OFFICE.OFFICE_MODULES[k].lib), fs.constants.R_OK); yes = true; } catch { yes = false; }
    _officeMemo.set(key, { at: now(), yes });
    modules[k] = yes;
  }
  const fonts = {};
  const home = env && env.HOME ? String(env.HOME) : null;
  for (const f of OFFICE.OFFICE_FONTS) {
    const key = `font|${f.family}|${home || ''}`;
    const hit = _officeMemo.get(key);
    if (hit && (hit.yes || now() - hit.at < BIN_RECHECK_MS)) { fonts[f.family] = hit.yes; continue; }
    const files = [...f.files, ...(home ? [path.join(home, '.local/share/fonts', path.basename(f.files[0])), path.join(home, '.fonts', path.basename(f.files[0]))] : [])];
    let yes = false;
    for (const file of files) { try { await fs.promises.access(file, fs.constants.R_OK); yes = true; break; } catch { /* the next place */ } }
    _officeMemo.set(key, { at: now(), yes });
    fonts[f.family] = yes;
  }
  return { exec, path: p, program, confinement: null, modules, fonts };
}

// ── env for a process on a private X display ─────────────────────────────────
/** The Wayland display every process on a keeper-owned display is pointed at:
 *  a relative name no compositor ever takes (see the default-socket fact in
 *  the header). */
const NO_WAYLAND_DISPLAY = 'vibespace-x11-only';
/** The env every process on a keeper-owned display gets: the caller's
 *  (already sanitised) base with the Wayland session replaced by a display
 *  that cannot exist, plus the X display and its cookie file. See the x11vnc
 *  and default-socket facts in the header. */
function x11Env(base, { display, authFile }) {
  const env = { ...base };
  env.WAYLAND_DISPLAY = NO_WAYLAND_DISPLAY;  // never `delete` — unset means wayland-0, the machine's own screen
  env.DISPLAY = display;
  env.XAUTHORITY = authFile;
  env.XDG_SESSION_TYPE = 'x11';
  env.GDK_BACKEND = 'x11';
  env.QT_QPA_PLATFORM = 'xcb';
  env.SDL_VIDEODRIVER = 'x11';  // SDL3 prefers Wayland; SDL2 and SDL3 both read this name
  return env;
}
/** The keeper's OWN X parts — the X server (Xvfb / Xvnc) and the picture
 *  server (x11vnc, xpra) — keep their env as before: x11vnc 0.9.17 exits on
 *  ANY WAYLAND_DISPLAY (measured with NO_WAYLAND_DISPLAY too), xpra 6.5's
 *  is_Wayland() treats the session as Wayland (its source), and none of them
 *  is a Wayland client. Only clients on the display get the dead name. */
function withoutWayland(env) {
  const e = { ...(env || process.env) };
  delete e.WAYLAND_DISPLAY;
  return e;
}

// ── Xauthority ───────────────────────────────────────────────────────────────
const FAMILY_LOCAL = 256;
const COOKIE_PROTO = 'MIT-MAGIC-COOKIE-1';
function newCookie() { return crypto.randomBytes(16).toString('hex'); }
function u16(n) { const b = Buffer.alloc(2); b.writeUInt16BE(n, 0); return b; }
function xauthEntry({ display, cookieHex, host = os.hostname() }) {
  const addr = Buffer.from(host, 'utf8');
  const num = Buffer.from(String(display).replace(/^:/, ''), 'utf8');
  const name = Buffer.from(COOKIE_PROTO, 'utf8');
  const data = Buffer.from(cookieHex, 'hex');
  return Buffer.concat([u16(FAMILY_LOCAL), u16(addr.length), addr, u16(num.length), num, u16(name.length), name, u16(data.length), data]);
}
/** Write (replace) an Xauthority file with one entry per display, mode 0600.
 *  The X SERVER only needs the cookie to be present under SOME entry (it
 *  ignores address/display); CLIENTS look the entry up by display, so the
 *  keeper writes a placeholder before the server starts and the real display
 *  once `-displayfd` has answered. */
function writeXauthority(file, entries) {
  const buf = Buffer.concat(entries.map(xauthEntry));
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, buf, { mode: 0o600 });
  fs.renameSync(tmp, file);
  return file;
}

// ── where a picture listens + the RFB banner probe ───────────────────────────
/**
 * THE SOCKET FILE of one app's picture (src/sock-path.js pictureRungs: which folders, in which order). Each folder is made and
 * verified, then PROVEN by a socket of our own that listens at the very path and goes away again — a filesystem that takes no
 * sockets is found here, by its own words, and not in a picture server's log. The first folder that holds is used.
 * → `{ ok:true, path, via }` | `{ ok:false, why }` (every folder that was tried, and what a person can do).
 */
async function pictureFile({ id, env = process.env, dataDir = '', uid = (typeof process.getuid === 'function' ? process.getuid() : null), tmpBase } = {}) {
  const { rungs, left } = rungsHere({ id, env, dataDir, uid, tmpBase });
  const why = left.map((l) => l.why);
  for (const r of rungs) {
    const d = await lookSocketRoot({ needed: true, dir: r.dir }, { uid });
    if (!d.use) { why.push(`${r.dir}: ${d.refused}`); continue; }
    const e = await listensAt(r.path);
    if (!e) return { ok: true, path: r.path, via: r.via };
    why.push(`${r.dir}: no socket can listen there (${e.code || e.message})`);
  }
  return { ok: false, why: `no folder for the app's picture could be used — ${why.join('; ') || 'none was named'} — put one of them right, then open the app again` };
}
/** the folders a picture's file may lie in on THIS machine, in their order (src/sock-path.js pictureRungs) */
const rungsHere = ({ id, env, dataDir, uid, tmpBase }) => PA.pictureRungs({ id, tmpdir: env.TMPDIR, xdgRuntimeDir: env.XDG_RUNTIME_DIR, dataDir, uid, platform: process.platform, ...(tmpBase ? { tmpBase } : {}) });
/** The files in those folders whose name begins with `mark` and at which nobody listens: what a process that was ended hard left of its own.
 *  Read only in a folder that is this user's alone. → their paths */
async function deadPictureFiles(mark, { env = process.env, dataDir = '', uid = (typeof process.getuid === 'function' ? process.getuid() : null), tmpBase } = {}) {
  const dead = [], nobodyAt = (p) => new Promise((r) => { const s = net.connect({ path: p }); s.once('connect', () => { s.destroy(); r(false); }); s.once('error', (e) => r(e.code === 'ECONNREFUSED')); });
  for (const { dir } of rungsHere({ id: 'any', env, dataDir, uid, tmpBase }).rungs) {
    let names; try { if (!PA.socketDirVerdict(await fs.promises.lstat(dir), uid).ok) continue; names = await fs.promises.readdir(dir); } catch { continue; }   // no such folder: nothing was left in it
    for (const n of names) if (n.startsWith(mark) && n.endsWith('.sock') && await nobodyAt(path.join(dir, n))) dead.push(path.join(dir, n));
  }
  return dead;
}
/** A socket of our own listens at `file` and is closed again (node removes the file as it closes) → null | the error. The name is one
 *  app's alone, in the user's own folder: a file that is there already is what an earlier life of the same app left — removed, once. */
async function listensAt(file) {
  const once = () => new Promise((resolve) => {
    const s = net.createServer((c) => c.destroy());
    s.once('error', (e) => resolve(e));
    s.listen(file, () => s.close(() => resolve(null)));
  });
  const e = await once();
  if (!e || e.code !== 'EADDRINUSE') return e;
  try { await fs.promises.unlink(file); } catch (x) { return x; }
  return once();
}
const FILE_ADVICE = ' — it may be too old to listen on a file, or a setting of its own stands in the way: look at that setting or update it, then open the app again';
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
/** Read the RFB banner of a picture (`at`: its socket file, or a port of
 *  127.0.0.1) — resolves the banner string or null (refused / nothing within
 *  timeoutMs). Writes NOTHING. */
function rfbBanner(at, timeoutMs = 1500) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; clearTimeout(t); try { s.destroy(); } catch { } resolve(v); };
    const s = net.connect(PA.netOf(at));
    const t = setTimeout(() => finish(null), timeoutMs);
    s.once('data', (b) => finish(b.toString('latin1')));
    s.once('error', () => finish(null));
  });
}
/** Wait until the banner answers or the deadline passes / a watched child
 *  exits. Returns { ok, banner, why }. A banner is LIVENESS, never identity —
 *  the caller still asks `listenerHeldBy` who answered. */
async function waitForRfb(at, { deadlineMs = 10000, child = null, now = Date.now, stepMs = 100 } = {}) {
  const until = now() + deadlineMs;
  let exited = null;
  if (child) child.once('exit', (code, signal) => { exited = { code, signal }; });
  while (now() < until) {
    if (exited) return { ok: false, banner: null, why: `picture server exited (${exited.signal || `code ${exited.code}`}) before listening${PA.isFileAt(at) ? FILE_ADVICE : ''}` };
    const b = await rfbBanner(at, Math.max(200, Math.min(1500, until - now())));
    if (b && /^RFB /.test(b)) return { ok: true, banner: b.trim(), why: null };
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return { ok: false, banner: null, why: `picture server did not answer on ${PA.addressOf(at)} within ${deadlineMs} ms${PA.isFileAt(at) ? FILE_ADVICE : ''}` };
}

/** ONE HTTP GET against a picture's address — resolves the status code, or
 *  null (refused / no answer within timeoutMs). xpra's socket, a file or a
 *  port, answers `GET /` with its html5 client the moment the server is ready (P8-2). */
function httpProbe(at, { path: p = '/', timeoutMs = 1500 } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; clearTimeout(t); resolve(v); };
    let req;
    try { const { path: socketPath, ...tcp } = PA.netOf(at); req = http.get({ ...(socketPath ? { socketPath } : tcp), path: p, timeout: timeoutMs, headers: { connection: 'close' } }, (res) => { res.resume(); finish(res.statusCode); }); }
    catch { finish(null); return; }
    const t = setTimeout(() => { try { req.destroy(); } catch { } finish(null); }, timeoutMs);
    req.on('error', () => finish(null));
    req.on('timeout', () => { try { req.destroy(); } catch { } finish(null); });
  });
}
/** Like waitForRfb, for an address that speaks HTTP (xpra). */
async function waitForHttp(at, { deadlineMs = 10000, child = null, now = Date.now, stepMs = 100 } = {}) {
  const until = now() + deadlineMs;
  let exited = null;
  if (child) child.once('exit', (code, signal) => { exited = { code, signal }; });
  while (now() < until) {
    if (exited) return { ok: false, banner: null, why: `picture server exited (${exited.signal || `code ${exited.code}`}) before listening${PA.isFileAt(at) ? FILE_ADVICE : ''}` };
    const st = await httpProbe(at, { timeoutMs: Math.max(200, Math.min(1500, until - now())) });
    if (st) return { ok: true, banner: `HTTP ${st}`, why: null };
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return { ok: false, banner: null, why: `picture server did not answer HTTP on ${PA.addressOf(at)} within ${deadlineMs} ms${PA.isFileAt(at) ? FILE_ADVICE : ''}` };
}
/** The LISTEN probe of a rung's own kind: 'rfb' = the banner read, 'http' =
 *  xpra's GET /. A recipe says which (`probe`), the keeper never spells it. */
const LISTEN_PROBES = Object.freeze({ rfb: waitForRfb, http: waitForHttp });
function waitForListen(kind, at, opts = {}) {
  const fn = LISTEN_PROBES[kind];
  if (!fn) return Promise.resolve({ ok: false, banner: null, why: `unknown listen probe ${JSON.stringify(kind)}` });
  return fn(at, opts);
}
/** ONE shot of the same probe (boot adoption): does this address (a socket
 *  file, or a port of 127.0.0.1) answer as `kind` right now? */
async function portAnswers(kind, at, timeoutMs = 1500) {
  if (!at) return false;
  if (kind === 'http') return !!(await httpProbe(at, { timeoutMs }));
  const b = await rfbBanner(at, timeoutMs);
  return !!(b && /^RFB /.test(b));
}

// ── who holds a listening socket (the identity the banner cannot give) ──────
/** The inode of the LISTEN socket that 127.0.0.1:<port> resolves to on this
 *  box — a 127.0.0.1-bound listener first (the kernel matches the most
 *  specific bind), else a 0.0.0.0-bound one — read from /proc/net/tcp. null =
 *  no IPv4 listener on that port (an `[::1]`-only bind is NOT one: the bridge
 *  connects to 127.0.0.1). */
function listenerInode(port, { procRoot = '/proc' } = {}) {
  let text = '';
  try { text = fs.readFileSync(`${procRoot}/net/tcp`, 'utf8'); } catch { return null; }
  const want = Number(port).toString(16).toUpperCase().padStart(4, '0');
  let loop = null, any = null;
  for (const line of text.split('\n').slice(1)) {
    const f = line.trim().split(/\s+/);
    if (f.length < 10 || f[3] !== '0A') continue; // 0A = TCP_LISTEN
    const [addr, p] = f[1].split(':');
    if (p !== want) continue;
    const inode = Number(f[9]);
    if (!Number.isInteger(inode)) continue;
    if (addr === '0100007F') loop = inode; else if (addr === '00000000') any = inode;
  }
  return loop != null ? loop : any;
}
/** Does `pid` hold the socket `inode` among its open fds? (readlink of every
 *  /proc/<pid>/fd entry — bounded by ONE process's fd table, never a walk.) */
function pidHoldsInode(pid, inode, { procRoot = '/proc' } = {}) {
  const want = `socket:[${inode}]`;
  let fds = [];
  try { fds = fs.readdirSync(`${procRoot}/${pid}/fd`); } catch { return false; }
  for (const fd of fds) {
    try { if (fs.readlinkSync(`${procRoot}/${pid}/fd/${fd}`) === want) return true; } catch { /* closed meanwhile */ }
  }
  return false;
}
/** The inodes of the sockets that LISTEN at a file's path, from /proc/net/unix
 *  (its flags word 00010000 = it listens; the path is the kernel's, as bound).
 *  More than one: a server whose file was taken away listens on, out of reach,
 *  beside the one that has the name now — the table's order says nothing about
 *  which, so the question is whether OUR server holds any of them. */
function fileListenerInodes(file, { procRoot = '/proc' } = {}) {
  let text = '';
  try { text = fs.readFileSync(`${procRoot}/net/unix`, 'utf8'); } catch { return []; }
  const all = [];
  for (const line of text.split('\n')) {
    if (!line.endsWith(file)) continue;
    const f = line.trim().split(/\s+/);
    if (f.length === 8 && f[3] === '00010000' && f[7] === file && Number.isInteger(Number(f[6]))) all.push(Number(f[6]));
  }
  return all;
}
/** Which of `pids` holds the LISTEN socket of a picture's address — that pid, or
 *  null when none of them does (nobody listens, or a STRANGER does). The
 *  caller hands it the picture server's whole SESSION (an Xvnc shim's real
 *  x11vnc is its child), never the box's process table. */
function listenerHeldBy(at, pids, opts = {}) {
  const inodes = PA.isFileAt(at) ? fileListenerInodes(at, opts) : [listenerInode(at, opts)].filter((i) => i != null);
  if (!inodes.length) return null;
  for (const pid of pids || []) if (inodes.some((inode) => pidHoldsInode(pid, inode, opts))) return pid;
  return null;
}

/** THE PORTS any of `pids` listens on, both families, from the kernel's own tables (src/proc-listen.js); empty where none does. A picture at
 *  a file has no port: that is ASKED after each start (src/desktop-serve.js rule 3, src/vnc.js), never believed of a switch. Off the loop.
 *  What could not be read is not «none»: `say` gets one sentence. */
async function openPorts(pids, say = () => { }) {
  const unread = [], ports = await PL.listenPortsOf(pids, { unread: (what) => unread.push(what) });
  if (unread.length) say(`which network ports the picture server listens on is not known in full — not read: ${unread.slice(0, 3).join(', ')}`);
  return ports;
}
/** …said for a person, where a picture server has one beside its file (never shown as ready) */
const openPortWords = (ports) => `the picture server also opened a network port (${ports.join(', ')}), which nothing here may — a setting of its own may ask for it (a bind line in xpra's configuration): take that out, or update it, then open the app again`;

// ── spawning: DETACHED, AWAITED, an `error` listener for life ───────────────
/**
 * Spawn a child that must SURVIVE a VibeSpace restart (setsid + unref).
 * Returns { child, spawned }: `spawned` resolves with the child on its
 * `spawn` event and rejects (named `spawn-failed`) on `error` — the caller
 * awaits it BEFORE recording a pid. The `error` listener is permanent: a
 * ChildProcess `error` with no listener is an uncaught exception, i.e. the
 * whole server (r2's HIGH). `extraStdio` adds fd 3 (`-displayfd`).
 */
function spawnDetached(bin, args, { env, cwd, logFd = 'ignore', extraStdio = null, name = null, stdin = 'ignore' } = {}) {
  const label = name || path.basename(String(bin));
  const stdio = [stdin === 'pipe' ? 'pipe' : 'ignore', logFd, logFd]; // lane remoteapp-r1a: a pipe only for an app handed ONE stdin line (startApp's stdinOnce)
  if (extraStdio) stdio.push(extraStdio);
  let child;
  try { child = spawn(bin, args, { env, cwd: cwd || undefined, detached: true, stdio }); }
  catch (e) { const p = Promise.reject(namedError('spawn-failed', `${label} failed to spawn: ${e.message}`)); p.catch(() => { }); return { child: null, spawned: p }; }
  child.unref();
  let settled = false;
  const spawned = new Promise((resolve, reject) => {
    child.once('spawn', () => { if (!settled) { settled = true; resolve(child); } });
    child.on('error', (e) => { if (!settled) { settled = true; reject(namedError('spawn-failed', `${label} failed to spawn: ${e.message}`)); } });
  });
  spawned.catch(() => { }); // the caller awaits; nothing may turn a rejection between here and there into an unhandled one
  return { child, spawned };
}

// ── X servers ────────────────────────────────────────────────────────────────
/** The argv of each X server this module can start, keyed by binary name —
 *  a table, so a new server is a row (Xtigervnc is spelled Xvnc by its own
 *  package). Every row reports its display on fd 3 (`-displayfd 3`). */
const X_SERVER_ARGS = Object.freeze({
  Xvfb: ({ authFile, geometry, depth }) => ['-displayfd', '3', '-auth', authFile, '-nolisten', 'tcp', '-screen', '0', `${geometry}x${depth}`],
  // -localhost + SecurityTypes None is safe BECAUSE the only route in is the
  // cookie-authed ws bridge; -UseBlacklist 0 is REQUIRED (src/vnc.js: our own
  // read-probes count as failed attempts and lock localhost out).
  // -AcceptSetDesktopSize (P8-2 x4, MEASURED 2026-09-22 on Xtigervnc 1.15 with
  // this exact argv): the framebuffer FOLLOWS the client's SetDesktopSize —
  // 1280x800 → 900x600 answered with an ExtendedDesktopSize rect (status 0)
  // in 43 ms, xdpyinfo/xrandr showing the new size at 50 ms, growing past
  // -geometry (1600x1000) and back; `-AcceptSetDesktopSize=0` is the ONE
  // lever that refuses it (the framebuffer stayed 1280x800), while
  // `-extension RANDR` only blinds xrandr on the X side and the client resize
  // still lands. The default is on; it is spelled so the invariant "the
  // display follows the window" is in the argv, not in a distro default.
  // `sock` = the file it listens at, mode 0600, and `-rfbport -1` = no port (measured on 1.15, 2026-12-29).
  Xvnc: ({ authFile, geometry, depth, rfbPort, sock = null }) => ['-displayfd', '3', '-auth', authFile, '-nolisten', 'tcp', '-localhost', '-SecurityTypes', 'None', '-UseBlacklist', '0', '-AcceptSetDesktopSize', ...(sock ? ['-rfbport', '-1', '-rfbunixpath', sock, '-rfbunixmode', '0600'] : ['-rfbport', String(rfbPort)]), '-geometry', geometry, '-depth', String(depth)],
});
/**
 * Start an X server and learn its display number from `-displayfd` (fd 3),
 * never from a guess. Resolves { display:':N', pid, child } when the server
 * has written its number (= it is accepting connections); rejects on a spawn
 * failure, exit-before-ready or after `deadlineMs`. The child is DETACHED and
 * unref'd: it must survive a VibeSpace restart, that is the whole point of
 * the keeper.
 */
function startXServer({ bin, binPath, authFile, geometry = '1280x800', depth = 24, rfbPort = null, sock = null, env, logFd = 'ignore', deadlineMs = 10000 }) {
  const argsOf = X_SERVER_ARGS[bin];
  if (!argsOf) return Promise.reject(namedError('unknown-x-server', `startXServer: unknown X server ${bin}`));
  const args = argsOf({ authFile, geometry, depth, rfbPort, sock });
  return new Promise((resolve, reject) => {
    const { child, spawned } = spawnDetached(binPath || bin, args, { env: withoutWayland(env), logFd, extraStdio: 'pipe', name: bin });
    let settled = false;
    const done = (fn, v) => { if (settled) return; settled = true; clearTimeout(t); fn(v); };
    const t = setTimeout(() => { if (!settled) { try { child?.kill('SIGTERM'); } catch { } done(reject, namedError('x-timeout', `${bin} did not report a display within ${deadlineMs} ms`)); } }, deadlineMs);
    spawned.catch((e) => done(reject, e));
    if (!child) return;
    child.once('exit', (code, signal) => done(reject, namedError('x-exited', `${bin} exited (${signal || `code ${code}`}) before reporting a display${sock ? FILE_ADVICE : ''}`)));
    if (!child.stdio || !child.stdio[3]) return;   // B-147f: a start that failed at once has no stdio — `spawned` rejects in its own words
    let buf = '';
    child.stdio[3].on('data', (b) => {
      buf += b.toString('utf8');
      const m = /^\s*(\d+)\s*\n/.exec(buf);
      if (m) { child.stdio[3].destroy(); done(resolve, { display: `:${m[1]}`, pid: child.pid, child }); }
    });
  });
}

/** Does this x11vnc's library take `-rfbportv6`? It knows the word since 0.9.9, and only where it was built with IPv6 (its cargs.c); a build
 *  without it opens no such port, and x11vnc ends at once on the word («unrecognized option(s)»). Its own help ends with the library's
 *  switches: asked once for each program, before its first start. Only a list that came whole and lacks the word says no; anything else
 *  counts as the usual build, and the question after the start (openPorts) decides either way. */
const _portV6 = new Map();
async function takesPortV6(bin, env) {
  if (!_portV6.has(bin)) {
    const r = await run(bin, ['-help'], { env, timeout: 3000 });
    _portV6.set(bin, !!(r.err && r.err.killed) || !/^-rfbport port /m.test(r.stdout) || /^-rfbportv6 port /m.test(r.stdout));
  }
  return _portV6.get(bin);
}
/** x11vnc on a private display: -forever (a client leaving does not end the
 *  server), -shared (N browsers on one display). `sock` = the file it listens
 *  at, with NO port: `-rfbport 0` and `-rfbportv6 0`, one switch for each
 *  address family (libvncserver keeps the two apart; x11vnc's own `-no6
 *  -noipv6` do not reach the second). The second goes with a port as well: the
 *  one address on the record and nothing beside it. `-localhost` goes with a
 *  port ONLY: beside a file x11vnc calls its own caller «localhost» and turns
 *  it away (its log: «denying client: localhost does not match 127.0.0.1»).
 *  `-norc`: a person's ~/.x11vncrc is written for a server of their own; a line
 *  of it could turn the caller away or open another door.
 *  Resolves the child once SPAWNED; rejects a spawn failure by name. */
async function startX11vnc({ binPath, display, authFile, rfbPort, sock = null, env, logFd = 'ignore' }) {
  const bin = binPath || 'x11vnc', v6 = await takesPortV6(bin, withoutWayland(env)) ? ['-rfbportv6', '0'] : [];
  const args = ['-norc', '-display', display, '-auth', authFile, ...(sock ? ['-rfbport', '0', '-unixsock', sock] : ['-localhost', '-rfbport', String(rfbPort)]), ...v6, '-forever', '-shared', '-nopw', '-quiet'];
  return spawnDetached(bin, args, { env: withoutWayland(env), logFd, name: 'x11vnc' }).spawned;
}

/**
 * The argv of `xpra start` for ONE seamless app session (P8-2; every flag
 * chosen against `xpra start --help` on v6.5.3 and recorded here):
 *   --daemon=no            the keeper owns the pid (detached by spawnDetached, not by xpra)
 *   --displayfd=3          the display number arrives on fd 3, never guessed
 *   --use-display=no       start our own Xvfb; never adopt a display somebody else runs
 *   --xvfb=…4096x2304x24   the framebuffer IS the RSS (98 MB vs 192 MB at the 8192x4096 default);
 *                          resize-display only shrinks to the client, so this is the ceiling a viewport can ask for
 *   --html=on              serve the html5 client on the same socket (the validation slice hosts it behind our auth)
 *   --bind=<file>          one socket FILE: HTTP + WebSocket + the xpra protocol, sniffed, and no port at all (measured 6.5.4,
 *                          2026-12-29: ready as fast, a ping as fast, a second viewer beside the first, the refusals below hold).
 *                          Without a file (an older hub asked for a port): `--bind-tcp=127.0.0.1:P` + `--bind=none`. Both carry
 *                          `,stop=no,exit=no,detach=no,run=no,info=no,screenshot=no,print=no`
 *                          (XPRA_BIND_REFUSALS) refuses every hello `request` that ACTS on the
 *                          session — measured 6.5.3: without it a hello carrying `request: stop`
 *                          or `exit` from ANY client ended the server (record exited / failed);
 *                          with it xpra answers `disconnect permission error: 'stop' requests are
 *                          not enabled for this connection` and lives. The server's lifecycle is
 *                          the keeper's; the bridge drops the packet spellings (desktop-stream
 *                          XPRA_LIFECYCLE_TYPES) and XPRA_CLIENT_CAN_SHUTDOWN=0 in xpra's env
 *                          makes xpra itself ignore `shutdown-server` (exit-server has no such
 *                          switch in 6.5.3 — the bridge is its only gate); beside it XPRA_SIZEHINTS_SIZE=0
 *                          (a new window keeps its own size, not the one its hint states: see startXpra)
 *                          The file is the ONLY one: nothing under ~/.xpra or /run/user; --socket-dir/--sessions-dir
 *                          keep xpra's session files under the app dir all the same
 *   --resize-display=yes   the virtual screen follows the client's viewport (RANDR)
 *   --clipboard=yes --clipboard-direction=both   text both ways (owner acceptance 2)
 *   --exit-with-children=no / --terminate-children=no   xpra starts nothing (see the header): the keeper's app is its own leader
 *   --notifications=no --audio=no --pulseaudio=no --speaker=disabled --microphone=disabled --printing=no
 *   --webcam=no --file-transfer=no --open-files=no --open-url=no --system-tray=no --bell=no   each off BY NAME
 *   --mdns=no --systemd-run=no --dbus=no --dbus-launch=no --dbus-control=no   no publishing, no cgroup wrapper, no bus
 *   --input-method=none    no ibus-daemon (it wrote under the real ~/.config/ibus)
 *   --start-new-commands=no --shell=no --opengl=no --splash=no --remote-logging=no --http-scripts=off
 *   (NOT --mmap=no: xpra 6.5.3 blocks the whole `xpra.net.mmap` package in sys.modules for
 *   that flag and its per-connection image-filter class then fails to import — EVERY client
 *   was answered `disconnect: connection error / error accepting new connection`, measured;
 *   a browser cannot mmap a server anyway, the default costs nothing over TCP)
 *   --sharing=yes --lock=no   N browsers on one session, none may lock the others out
 *   --pidfile=<dir>/xpra/server.pid   under the app dir (never $XPRA_SESSION_DIR); with
 *                          --daemon=no xpra logs to stderr = the app dir's app.log (a
 *                          --log-file only applies when daemonising — measured: none written)
 *   --dpi=<n>              THE DISPLAY'S FONT DPI (2.369.158, HiDPI): xpra writes it as Xft.dpi into the
 *                          resource manager AND as Xft/DPI into XSETTINGS before any client connects —
 *                          but ~1 s AFTER the display is up (measured 6.5.3: the recipe returns, the app
 *                          would start at ~0.2 s, Xft.dpi appears at ~1.25 s and the write REPLACES the
 *                          whole database), so the keeper waits for it (`waitForXftDpi`) before it merges
 *                          its own resources and starts the app. It is 96 × scale / GDK_SCALE
 *                          (PURE desktop-apps `scaleKnobs`) — the integer part of the scale is GDK_SCALE in
 *                          the app's env, and Xft.dpi MULTIPLIES with it (GDK_SCALE=2 + Xft.dpi 192 = 4× text,
 *                          measured on GTK 3.24 and 4.22). Spelled always, 96 included, so the value is in
 *                          the argv and never a client's: the client sends the SAME dpi (xpra rewrites
 *                          Xft.dpi to a client's dpi when it changes — measured 96 → 144).
 * `--commands` stays at its default: `no` disables every `--start*` (measured), and a
 * future recipe may want one.
 */
const XPRA_GEOMETRY_MAX = '4096x2304';
/** Socket options on `--bind` / `--bind-tcp`: the hello `request`s that act on (or read out) the session, refused by xpra. */
const XPRA_BIND_REFUSALS = 'stop=no,exit=no,detach=no,run=no,info=no,screenshot=no,print=no';
const XPRA_ARGS = ({ port, sock = null, dir, geometryMax = XPRA_GEOMETRY_MAX, dpi = 96 }) => [
  'start', '--daemon=no', '--displayfd=3', '--use-display=no',
  `--xvfb=Xvfb -screen 0 ${geometryMax}x24 +extension GLX +extension RANDR +extension RENDER +extension Composite -extension DOUBLE-BUFFER -nolisten tcp -noreset -auth $XAUTHORITY`,
  '--html=on', ...(sock ? [`--bind=${sock},${XPRA_BIND_REFUSALS}`] : [`--bind-tcp=127.0.0.1:${port},${XPRA_BIND_REFUSALS}`, '--bind=none']), `--socket-dir=${dir}/xpra`, `--sessions-dir=${dir}/xpra`,
  '--resize-display=yes', '--clipboard=yes', '--clipboard-direction=both',
  '--exit-with-children=no', '--terminate-children=no',
  '--notifications=no', '--audio=no', '--pulseaudio=no', '--speaker=disabled', '--microphone=disabled', '--printing=no',
  '--webcam=no', '--file-transfer=no', '--open-files=no', '--open-url=no', '--system-tray=no', '--bell=no',
  '--mdns=no', '--systemd-run=no', '--dbus=no', '--dbus-launch=no', '--dbus-control=no',
  '--input-method=none', '--start-new-commands=no', '--shell=no', '--opengl=no', '--splash=no', '--remote-logging=no', '--http-scripts=off',
  '--sharing=yes', '--lock=no',
  `--pidfile=${dir}/xpra/server.pid`,
  `--dpi=${Number.isInteger(dpi) && dpi >= 48 && dpi <= 288 ? dpi : 96}`,
];
/**
 * Start ONE xpra seamless server on its socket file (or a free loopback port) and learn its display
 * from `--displayfd=3` (the same fd-3 discipline as startXServer; ~1.2 s
 * measured). Resolves { display, pid, child } once the number arrived — the
 * SOCKET is not ready yet at that instant (the keeper waits for the HTTP
 * answer through `waitForListen('http', …)`). Detached + unref'd like every
 * part; a spawn failure / exit-before-ready / deadline is a named rejection.
 */
function startXpra({ binPath, port, sock = null, dir, env, logFd = 'ignore', deadlineMs = 15000, geometryMax = XPRA_GEOMETRY_MAX, dpi = 96 }) {
  const args = XPRA_ARGS({ port, sock, dir, geometryMax, dpi });
  env = withoutWayland(env || process.env);
  return new Promise((resolve, reject) => {
    // XPRA_CLIENT_CAN_SHUTDOWN=0: xpra ignores a client's `shutdown-server` (server/base.py `_request_stop`) — the keeper stops it
    // XPRA_SIZEHINTS_SIZE=0: a new window is taken at the size it HAS, not at the size its hint states (the hint's limits and steps
    // still hold) — xpra 6.5.0 to 6.5.5 can make an xterm state one cell (issue 5074), believe it, and shrink it ⇒ kb «ONE CELL»
    const { child, spawned } = spawnDetached(binPath || 'xpra', args, { env: { ...(env || process.env), XPRA_CLIENT_CAN_SHUTDOWN: '0', XPRA_SIZEHINTS_SIZE: '0' }, logFd, extraStdio: 'pipe', name: 'xpra' });
    let settled = false;
    const done = (fn, v) => { if (settled) return; settled = true; clearTimeout(t); fn(v); };
    const t = setTimeout(() => { if (!settled) { try { child?.kill('SIGTERM'); } catch { } done(reject, namedError('x-timeout', `xpra did not report a display within ${deadlineMs} ms`)); } }, deadlineMs);
    spawned.catch((e) => done(reject, e));
    if (!child) return;
    child.once('exit', (code, signal) => done(reject, namedError('x-exited', `xpra exited (${signal || `code ${code}`}) before reporting a display — see xpra.log in the app dir${sock ? FILE_ADVICE : ''}`)));
    if (!child.stdio || !child.stdio[3]) return;   // B-147f: a start that failed at once has no stdio — `spawned` rejects in its own words
    let buf = '';
    child.stdio[3].on('data', (b) => {
      buf += b.toString('utf8');
      const m = /^\s*(\d+)\s*\n/.exec(buf);
      if (m) { child.stdio[3].destroy(); done(resolve, { display: `:${m[1]}`, pid: child.pid, child }); }
    });
  });
}
/** Where the installed xpra ships its html5 client (the validation slice
 *  hosts it behind VibeSpace's auth): `<prefix>/share/xpra/www` beside the
 *  binary's prefix, else the two packaging spellings; null when none has an
 *  index.html. XPRA_WWW_DIR (an operator's own build) wins when it exists. */
function xpraWwwDir({ binPath = null, env = process.env } = {}) {
  const cands = [];
  if (env && env.XPRA_WWW_DIR) cands.push(env.XPRA_WWW_DIR);
  if (binPath) cands.push(path.resolve(path.dirname(binPath), '..', 'share', 'xpra', 'www'));
  cands.push('/usr/share/xpra/www', '/usr/local/share/xpra/www', '/usr/share/xpra/html5');
  for (const d of cands) { try { if (fs.statSync(path.join(d, 'index.html')).isFile()) return d; } catch { /* next */ } }
  return null;
}
/** The APPLICATION's windows on an xpra display: xpra is the window manager
 *  there and wraps every managed top-level in an `Xpra-CorralWindow-<xid>`
 *  frame (measured: `0x200006 "Xpra-CorralWindow-0xa00005"` around
 *  `0xa00005 "Calculator"`), keeps 1x1 helper windows of its own and the
 *  toolkit's 1x1 group leaders — none of those is a window a user sees. */
function seamlessWindows(rows) {
  return (rows || []).filter((w) => w && !(typeof w.name === 'string' && /^Xpra(-CorralWindow-|$)/.test(w.name)) && w.w > 1 && w.h > 1 && (w.cls || w.instance || w.name));
}
/** One display row as the desktop keeper's `windows(id)` answers it (lane desktop-x-seat-browser r3: ONE mapping — the keeper's
 *  route and the suites that drive the real row path read the same): depth 1 = a top-level (P8-2 x4); frame = its xpra corral, frameAt = where that is. */
function appWindowRow(w) {
  return { id: w.id, title: w.name, cls: w.cls, instance: w.instance, x: w.x, y: w.y, w: w.w, h: w.h, mapped: w.mapped, depth: w.depth == null ? null : w.depth, ...(w.frame ? { frame: w.frame, ...(w.frameAt ? { frameAt: w.frameAt } : {}) } : {}) };
}

/** A light window manager when one is present (xfwm4 preferred, else
 *  openbox); resolves { name, child } or null. Bare X otherwise — the app
 *  still renders, it just has no title bar. A WM that fails to spawn is a
 *  named rejection, never a crash. */
async function startWindowManager({ bins, env, logFd = 'ignore' }) {
  const pick = bins.xfwm4 ? ['xfwm4', bins.xfwm4, ['--replace']] : bins.openbox ? ['openbox', bins.openbox, []] : null;
  if (!pick) return null;
  const [name, binPath, args] = pick;
  assertExecutable(binPath, name);
  const child = await spawnDetached(binPath, args, { env, logFd, name }).spawned;
  return { name, child };
}

/** Spawn the APPLICATION itself, detached, stdout/err to the app log.
 *  Resolves the child once SPAWNED; rejects a spawn failure by name. */
function startApp({ exec, args = [], cwd, env, logFd = 'ignore', stdinOnce = null }) {
  // design 009 §B8: an app with no cwd of its own starts in the user's HOME — never in the server's checkout
  const { spawned } = spawnDetached(exec, args, { env, cwd: cwd || (env && env.HOME) || os.homedir(), logFd, name: path.basename(String(exec)), stdin: typeof stdinOnce === 'function' ? 'pipe' : 'ignore' });
  if (typeof stdinOnce !== 'function') return spawned;
  // lane remoteapp-r1a (design q-024 §1.2): ONE line on the app's stdin, then the pipe CLOSED — xfreerdp `/from-stdin` reads its
  // password there. The getter is called only once the process exists; its value goes to the pipe and nowhere else (never the
  // argv, the env, the log, the record).
  return spawned.then((child) => { child.stdin.on('error', () => { /* the app closed its stdin early — its exit says why */ }); child.stdin.end(`${stdinOnce()}\n`); return child; });
}

/** lane remoteapp-r1a: the hub's RDP client as FACTS — `<bin> /version` + `<bin> /buildconfig` (FreeRDP prints both and
 *  exits; measured 3.32.1: "This is FreeRDP version 3.32.1 (3.32.1)", the build flags space-separated), read with a deadline
 *  and kept per binary (path + size + mtime) so a launch does not spawn them twice. PURE src/remoteapp.js rdpBuildVerdict
 *  judges them. → Promise<{ version, buildconfig }> (empty strings when a read failed — the verdict names it). */
const rdpBuildMemo = new Map();
function rdpBuildFacts(binPath, { deadlineMs = 4000, env = process.env } = {}) {
  let key = null;
  try { const st = fs.statSync(binPath); key = `${binPath}:${st.size}:${st.mtimeMs}`; } catch { return Promise.resolve({ version: '', buildconfig: '' }); }
  if (rdpBuildMemo.has(key)) return rdpBuildMemo.get(key);
  const run = (arg) => new Promise((resolve) => {
    try { execFile(binPath, [arg], { env, timeout: deadlineMs, maxBuffer: 1 << 20 }, (err, out, errOut) => resolve(`${out || ''}${errOut || ''}`)); }
    catch { resolve(''); }
  });
  const p = Promise.all([run('/version'), run('/buildconfig')]).then(([version, buildconfig]) => ({ version, buildconfig }));
  rdpBuildMemo.set(key, p);
  p.then((f) => { if (!f.version) rdpBuildMemo.delete(key); }); // a failed read is asked again next time
  return p;
}

/** lane remoteapp-r1b (design q-024 r1 §1.4 「首次连接」): ONE xfreerdp `/auth-only` run — the argv is src/remoteapp.js
 *  remoteappTrustArgv's (`/cert:tofu` into `configDir`, the client's own fresh XDG_CONFIG_HOME) — its password written to
 *  stdin as ONE line and the pipe closed, its output kept (≤ 64 KB) for the verdict, killed at its deadline; then the ONE
 *  certificate the client stored under `<configDir>/freerdp/server/` (measured: `127.0.0.1_<port>.pem`) and its sha256.
 *  → Promise<{ code, signal, out, timedOut, certFp, certWhy }> — never rejects (trustVerdict judges it). */
function rdpTrustRun({ exec, argv, env, configDir, stdinLine, deadlineMs = 20000 }) {
  return new Promise((resolve) => {
    let child, size = 0, timedOut = false, done = false;
    const chunks = [];
    const finish = async (code, signal, why = null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      const out = Buffer.concat(chunks).toString('utf8') + (why ? `\n${why}` : '');
      resolve({ code, signal, out, timedOut, ...(await storedCertOf(configDir)) });
    };
    const timer = setTimeout(() => { timedOut = true; try { child && child.kill('SIGKILL'); } catch { /* gone */ } }, deadlineMs);
    try { child = spawn(exec, argv, { env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }); }
    catch (e) { finish(null, null, `not started: ${e.message}`); return; }
    // B-147f: the error listener FIRST, every pipe guarded — a start that fails at once (a full file table) has no pipes and its
    // error queued: a pipe read first threw, and the error then ended the process (the hub, or the device agent: both load this)
    child.on('error', (e) => finish(null, null, `not started: ${e.message}`));
    child.on('close', (code, signal) => finish(code, signal));
    const keep = (b) => { if (size < 65536) { chunks.push(b); size += b.length; } };
    if (child.stdout) child.stdout.on('data', keep); if (child.stderr) child.stderr.on('data', keep);
    if (child.stdin) { child.stdin.on('error', () => { /* the client closed its stdin early — its exit says why */ }); child.stdin.end(`${stdinLine()}\n`); }
  });
}
/** The certificate a `/cert:tofu` run stored in its own config dir → { certFp (sha256, colon hex lowercase), certWhy: null }
 *  | { certFp: null, certWhy } — exactly ONE stored certificate is pinned, anything else is said. */
async function storedCertOf(configDir) {
  const dir = path.join(String(configDir || ''), 'freerdp', 'server');
  let names;
  try { names = (await fs.promises.readdir(dir)).filter((n) => n.endsWith('.pem')); } catch { return { certFp: null, certWhy: 'no certificate was stored' }; }
  if (names.length !== 1) return { certFp: null, certWhy: `${names.length} certificates were stored` };
  try { return { certFp: new crypto.X509Certificate(await fs.promises.readFile(path.join(dir, names[0]))).fingerprint256.toLowerCase(), certWhy: null }; }
  catch (e) { return { certFp: null, certWhy: `the stored certificate does not read (${e.message})` }; }
}

/**
 * Merge X resources into a display's resource database BEFORE its app starts
 * (2.369.158, HiDPI — PURE desktop-apps `scaleKnobs().xresources`: an Xft face
 * for xterm at a scale > 1, whose default bitmap font no dpi reaches; measured).
 * `xrdb -merge` from stdin, async with a deadline (never a sync spawn). Resolves
 * `{ ok, why }` — a missing xrdb or a failure is REPORTED, never thrown: the app
 * still starts, only its bitmap-font terminal stays at 1×.
 */
function applyXResources({ binPath, env, text, deadlineMs = 5000 }) {
  if (!text) return Promise.resolve({ ok: true, why: null });
  if (!binPath) return Promise.resolve({ ok: false, why: 'xrdb not on PATH' });
  return new Promise((resolve) => {
    let child;
    try { child = execFile(binPath, ['-merge'], { env, timeout: deadlineMs }, (err) => resolve(err ? { ok: false, why: `xrdb -merge failed: ${err.message.split('\n')[0]}` } : { ok: true, why: null })); }
    catch (e) { resolve({ ok: false, why: `xrdb -merge failed: ${e.message}` }); return; }
    if (child.stdin) { child.stdin.on('error', () => { /* the exit callback reports */ }); child.stdin.end(text); }   // B-147f: no stdin after a start that failed at once (execFile answers it)
  });
}

/**
 * Wait until xpra has written ITS resource database (r2, 2.369.158 — the verifier's race, measured on
 * 6.5.3): xpra REPLACES the display's RESOURCE_MANAGER (Xft.dpi, Xcursor.size, …) about a second
 * AFTER its display is up — after the recipe returns — so an app started at once read Xvfb's own
 * 100 dpi (a "1.5×" xterm got a 7×14 cell, not 10×19), and the X resources merged before that write
 * were wiped (the XTerm* Xft face gone). `xrdb -query` is polled (async, each query under its own
 * deadline) until an `Xft.dpi:` line is there; resolves `{ ok, dpi, ms, why }` — a missing xrdb, a
 * failing query or the deadline is REPORTED, never thrown (the app still starts).
 */
function waitForXftDpi({ binPath, env, deadlineMs = 5000, stepMs = 100, now = Date.now } = {}) {
  if (!binPath) return Promise.resolve({ ok: false, dpi: null, ms: 0, why: 'xrdb not on PATH' });
  const t0 = now();
  return new Promise((resolve) => {
    let lastErr = null;
    const tick = () => {
      execFile(binPath, ['-query'], { env, timeout: Math.min(2000, deadlineMs) }, (err, stdout) => {
        const m = !err && /^Xft\.dpi:\s*(\d+(?:\.\d+)?)\s*$/m.exec(String(stdout || ''));
        if (m) { resolve({ ok: true, dpi: Number(m[1]), ms: now() - t0, why: null }); return; }
        if (err) lastErr = err.message.split('\n')[0];
        if (now() - t0 + stepMs > deadlineMs) { resolve({ ok: false, dpi: null, ms: now() - t0, why: `no Xft.dpi in the display's resources within ${deadlineMs} ms${lastErr ? ` (xrdb: ${lastErr})` : ''}` }); return; }
        setTimeout(tick, stepMs);
      });
    };
    tick();
  });
}

// ── the bring-up RECIPES (one per name the PURE table can say) ──────────────
/**
 * Each recipe brings up the DISPLAY HALF of a session and returns
 * `{ display, port | sock, shared, authFile? }`; the keeper starts the window
 * manager and the application afterwards and records what the recipe hands
 * it THROUGH `ctx.onPart(part, child, facts)` — called the moment each pid is
 * known, so a failure one step later still leaves a reapable record. ctx =
 *   { bins, dir (the per-app dir), authFile, cookie, geometry, base (sanitised env), logFd,
 *     dpi (the display's font dpi — the xpra recipe spells it; 96 elsewhere),
 *     sock (the socket file its picture listens at — null ONLY where an older hub asked for a port),
 *     freePort, x11Env(display), writeAuth(display), onPart, singleton() }
 * A recipe may add `wm:false` (it IS the window manager) and `probe:'http'`
 * (its READY fact is an HTTP answer, not an RFB banner) to what it returns.
 * Every spawn inside a recipe is re-statted and awaited (see the header);
 * a rejection is a named error the keeper turns into `failed` + teardown.
 */
/** Where this bring-up's picture server listens: the file it was handed, else a free port. */
const listenPlace = async (ctx) => (ctx.sock ? { sock: ctx.sock, port: null } : { sock: null, port: await ctx.freePort() });
/** The recipes whose picture server is a program BESIDE the display: it can be started anew on a display that stands, with its app
 *  (the keeper's movePicture; measured 2026-12-29: x11vnc ended and started again, the display and the app went on). Where the
 *  picture server IS the display (Xvnc, xpra) there is no row. `ctx` = { bins, sock, authFile, x11Env, logFd, freePort? } */
const PICTURE_BESIDE = Object.freeze({
  'x-then-server': async (ctx, xDisplay) => {
    assertExecutable(ctx.bins.x11vnc, 'x11vnc');
    const at = await listenPlace(ctx);
    return { at, child: await startX11vnc({ binPath: ctx.bins.x11vnc, display: xDisplay, authFile: ctx.authFile, rfbPort: at.port, sock: at.sock, env: ctx.x11Env(xDisplay), logFd: ctx.logFd }) };
  },
});
const RECIPES = Object.freeze({
  /** ONE process is both the X server and the picture server (Xvnc). */
  'x-serves-rfb': async (ctx) => {
    assertExecutable(ctx.bins.Xvnc, 'Xvnc');
    const at = await listenPlace(ctx);
    const x = await startXServer({ bin: 'Xvnc', binPath: ctx.bins.Xvnc, authFile: ctx.authFile, geometry: ctx.geometry, rfbPort: at.port, sock: at.sock, env: ctx.x11Env(':0'), logFd: ctx.logFd });
    ctx.onPart('x', x.child, { display: x.display, ...at, alsoServer: true });
    ctx.writeAuth(x.display);
    return { display: x.display, ...at, shared: false };
  },
  /** An X server (Xvfb), then a picture server (x11vnc) attached to it. */
  'x-then-server': async (ctx) => {
    assertExecutable(ctx.bins.Xvfb, 'Xvfb');
    const x = await startXServer({ bin: 'Xvfb', binPath: ctx.bins.Xvfb, authFile: ctx.authFile, geometry: ctx.geometry, env: ctx.x11Env(':0'), logFd: ctx.logFd });
    ctx.onPart('x', x.child, { display: x.display });
    ctx.writeAuth(x.display);
    const { child, at } = await PICTURE_BESIDE['x-then-server'](ctx, x.display);
    ctx.onPart('server', child, { ...at });
    return { display: x.display, ...at, shared: false };
  },
  /** lane stream-p1a-transport: the `webrtc` row's recipe — a paired machine's AGENT brings its stream up (the `stream-offer`
   *  device op), never this hub's display keeper; the row is `remote` (off the local ladder), so reaching here is a bug,
   *  refused by name. */
  'agent-stream': async () => { throw namedError('agent-stream', 'the WebRTC stream is brought up by the machine\'s agent (stream-offer), never by this hub\'s display keeper'); },
  /** The pre-existing shared desktop (src/vnc.js): nothing is started. */
  shared: async (ctx) => {
    const s = await ctx.singleton();
    if (!s || !s.running) throw namedError('shared-desktop-down', 'the shared desktop is not running');
    return { display: s.display, port: s.sock ? null : s.port, sock: s.sock || null, shared: true, authFile: s.authFile || null };
  },
  /**
   * ONE xpra per app session (P8-2): xpra starts its own Xvfb and is the
   * window manager AND the picture server on one socket file; the keeper
   * starts the app on the display afterwards like every other rung (no WM
   * of ours — `wm:false`; xpra IS the WM, a second one would fight it). The
   * READY probe is HTTP (`probe:'http'`), the stream kind is 'xpra'. XAUTHORITY
   * is pinned to the per-app file: xpra's own `xauth add` writes the cookie
   * there (measured: unset, it wrote the user's real ~/.Xauthority), and the
   * app started with the same file is admitted. `xauth` must be on PATH for
   * that — refused by name before anything spawns.
   */
  'xpra-seamless': async (ctx) => {
    assertExecutable(ctx.bins.xpra, 'xpra');
    if (!ctx.bins.xauth) throw namedError('exec-not-found', 'xauth not on PATH — xpra writes the display cookie through it');
    // THE FILE MUST EXIST BEFORE xpra STARTS (measured 2026-09-21, xpra/x11/vfb_util.py
    // `valid_xauth`): a missing XAUTHORITY path is treated as none and xpra writes the
    // user's REAL ~/.Xauthority instead — the keeper writes a placeholder first, and
    // the recipe guarantees it on its own so no caller can reopen that hole.
    if (!fs.existsSync(ctx.authFile)) writeXauthority(ctx.authFile, [{ display: '0', cookieHex: ctx.cookie || newCookie() }]);
    const at = await listenPlace(ctx);
    const env = ctx.x11Env(':0');
    delete env.DISPLAY; // xpra starts the display; a stale DISPLAY would be "an existing display"
    const x = await startXpra({ binPath: ctx.bins.xpra, ...at, dir: ctx.dir, env, logFd: ctx.logFd, dpi: ctx.dpi });
    ctx.onPart('x', x.child, { display: x.display, ...at, alsoServer: true });
    return { display: x.display, ...at, shared: false, wm: false, probe: 'http' };
  },
});

// ── liveness + identity (pid AND starttime) ──────────────────────────────────
/** does its number answer (signal 0)? No file is read: the browser keeper asks it at every call (round 378), and its own look at the record, which does read, ends a record whose program has ended */
function numberStands(pid) { if (!Number.isInteger(pid) || pid <= 0) return false; try { process.kill(pid, 0); return true; } catch (e) { return !!(e && e.code === 'EPERM'); } }
function pidAlive(pid) { return numberStands(pid) && !require('./proc-identity.js').hasEnded(pid); }   // r19368: one that nobody collects «survived» every signal
/** starttime ticks for a live pid, or null (no evidence). */
function procStart(pid, opts = {}) { const s = cliIdentity.procSample(pid, opts); return s ? s.starttime : null; }
/**
 * Is `pid` STILL the process recorded with `starttime`? A recycled pid says
 * no — and so does NO EVIDENCE (r3, 2026-09-14): a record whose starttime is
 * null (an older/hand-written record, or one written on a machine with no
 * readable /proc) used to degrade to bare liveness, which made the keeper's
 * boot adoption treat a RECYCLED pid as a verified leader and SIGKILL a
 * stranger's whole process group — the exact case the starttime rule exists
 * to prevent. An identity nobody recorded is not proven, and a pid whose
 * /proc cannot be read NOW (vanished between the two reads, hidepid) is not
 * proven either. The only identity such a record still has is the session
 * env marker (`environHas`), and the keeper's teardown asks that one instead.
 */
function sameProcess(pid, starttime, opts = {}) {
  if (starttime == null || !pidAlive(pid)) return false;
  const st = procStart(pid, opts);
  return st != null && st === starttime;
}
const procSample = (pid) => cliIdentity.procSample(pid);

// ── sessions: the processes a detached leader OWNS ──────────────────────────
/** Every live pid whose session id is `sid` (a detached leader's sid is its
 *  own pid). cli-identity's ONE /proc walk, memoised. */
function sessionMembers(sid, opts = {}) { return cliIdentity.sessionMembers(sid, opts); }
/** Rebuild the session table NOW — one /proc walk a teardown pays once for
 *  all four parts instead of once per part (the keeper's r3). */
function refreshSessions(opts = {}) { cliIdentity.sessionIndex({ ...opts, fresh: true }); }
/** The union of the sessions led by `leaders` (pids; falsy skipped), each
 *  leader included when alive — the set a stop must empty and a runaway
 *  sample must cover. */
function sessionCensus(leaders, opts = {}) {
  const out = new Set();
  for (const l of leaders || []) { if (!l) continue; for (const p of sessionMembers(l, opts)) out.add(p); }
  return [...out];
}
/** Does `pid`'s environment carry `KEY=value` verbatim? The keeper stamps
 *  `VIBESPACE_DESKTOP_APP=<id>` on every process it starts, so a straggler
 *  is identified by what it INHERITED, not by a pid that may have been
 *  recycled. false = no evidence (no /proc, another uid, a zombie). ONE process, read in the caller's own: the suites ask it of what they
 *  started themselves; the keeper asks environCensus below, whose reader is a child that ends (row B-6bb9). */
function environHas(pid, needle, { procRoot = '/proc' } = {}) {
  try { return fs.readFileSync(`${procRoot}/${pid}/environ`).toString('utf8').split('\0').includes(needle); } catch { return false; }
}
/**
 * ONE sample over several pids: `{ cpuTicks, memBytes, memMetric, rssBytes,
 * pids }` — `pids` = how many answered. null when none did (no evidence).
 *
 * cpuTicks COUNTS EACH UNIT OF WORK EXACTLY ONCE (r3, 2026-09-14): a live
 * member's own utime+stime PLUS the cutime+cstime of every child it has
 * already reaped. Summing only the pids alive at sample time made the guard
 * blind to any application whose work runs in short-lived children — a child
 * that exits between two samples takes its ticks with it and the sustain
 * window resets. Measured on the real keeper: `sh -c 'exec yes >/dev/null'`
 * tripped at 4.5 s while `while :; do yes | head -c 30000000 >/dev/null; done`
 * read 0-1 ticks per 500 ms over live pids (2 %) against 53-55 ticks
 * (≈110 %) once the parent's reaped time was read. A child's own ticks are
 * counted while it lives and move INTO its parent's cutime when it is
 * reaped, so the sum never double-counts. BOUNDARY: a child reaped by init
 * (its parent died first — the double-fork daemon shape) leaves the set
 * entirely and is not counted.
 *
 * MEMORY IS A FOOTPRINT, NOT A SUM OF RSS (2026-09-25, the Chrome desktop
 * app parked 3 s after `ready` at "RSS 2.0 GB" — 25 processes sharing one
 * binary, its libraries and the zygote's copy-on-write heap): `memBytes` =
 * ΣPss (smaps_rollup), else Σ(RssAnon+RssShmem) when some member's
 * smaps_rollup is unreadable, the SAME metric for every member
 * (cli-identity.setMemory — never a mix), named in `memMetric`
 * ('pss'|'anon'|'anon-sum'|'rss'; 'anon' only for ONE process with an
 * address space — over several it is 'anon-sum', a per-process sum again
 * (CoW + shmem counted per sharer); 'anon-sum' and 'rss' = the guard's memory
 * rule is off for this set, the reading is recorded).
 * `rssBytes` = ΣVmRSS, a secondary fact only (deprecated in the payloads).
 *
 * `sessionSample` is ASYNC (the keeper's tick awaits it): smaps_rollup costs
 * ≈1.1 ms per pid on this box (891 pids = 954 ms sync, the same pids' status
 * = 8.7 ms), so a 25-process app is ≈27 ms of page-table walking per 60 s
 * tick — on the libuv pool, pids read one after another (never a burst of
 * 3×N pool jobs). `sessionSampleSync` = the same interpretation read
 * synchronously (the parity leg of test-desktop-display drives both over
 * one fake /proc root). `opts.procRoot` is injectable for that suite.
 */
async function sessionSample(pids, opts = {}) {
  const out = [];
  for (const pid of pids || []) out.push(await cliIdentity.procSampleAsync(pid, opts));
  return cliIdentity.setSample(out, { reaped: true });
}
function sessionSampleSync(pids, opts = {}) {
  return cliIdentity.setSample((pids || []).map((pid) => cliIdentity.procSample(pid, { ...opts, memory: true })), { reaped: true });
}
/**
 * ONE walk answering "which live pids carry `KEY=<id>` for ANY of these
 * ids" — → Promise<Map<id, pid[]>> (ids with no hit are absent). The keeper's boot
 * belt (r3): a session's processes are identified by what they INHERITED,
 * so a leftover of a record that is already terminal — a stop torn in half
 * by a SIGKILL, a part a recipe spawned after its record died — is found
 * without trusting a recorded pid that may have been recycled. Another uid's
 * process is unreadable and therefore never ours. Never
 * asked with ids outside the caller's OWN store — two instances under one
 * uid mint disjoint ids, and a foreign id must never be signalled.
 */
async function markerCensus(key, ids, { procRoot = null } = {}) {
  const want = new Map();
  for (const id of ids || []) if (id) want.set(`${key}=${id}`, id);
  return environCensus(want, { procRoot });
}
/**
 * The same ONE walk over ANY verbatim `KEY=value` needles (2026-09-22):
 * `needles` = Map<needle, id> → Promise<Map<id, pid[]>> (a pid is listed once per id,
 * whichever of that id's needles it carries). The keeper asks it with TWO
 * needles per record — the session marker, and the per-app
 * `XAUTHORITY=<data>/desktop-apps/<id>/Xauthority` every process ON the
 * record's own display carries: xpra hands its Xvfb a SANITISED env (no
 * marker) that still names that file (measured on 6.5.3: `XAUTHORITY`,
 * `XPRA_SESSION_DIR` under the app dir, nothing else of ours), and the path
 * holds the record id, so it names this session and no other.
 * ROW B-6bb9: these environments are read by src/mark-carriers.js's child, ended at its bound — read HERE, one process whose memory lock is
 * held held this whole process with it (the hub; a paired machine's agent). On the answer: `starts` (Map<pid, start>: a pid is signalled only
 * while it is still that process) and `unread` ('' or words: what could not be read, so something of these sessions may still run).
 * `since`: a start (field 22) before which nothing of these sessions can have begun: an older process is neither read nor a doubt.
 * `anew`: a last look, which reads again what held an earlier one (the looks between leave it out and say so).
 */
async function environCensus(needles, { procRoot = null, since = 0, anew = false } = {}) {
  const out = new Map(); out.starts = new Map(); out.unread = '';
  if (!needles || !needles.size) return out;
  const list = [...needles.keys()], w = await MC.carriersOf(list, { since, anew, ...(procRoot ? { procRoot } : {}) });
  for (const row of w.rows) {
    out.starts.set(row.pid, row.starttime);
    for (const id of new Set(row.at.map((i) => needles.get(list[i])))) { if (!out.has(id)) out.set(id, []); out.get(id).push(row.pid); }
  }
  out.unread = w.unread;
  return out;
}

// ── window enumeration (P9 reuses this shape) ────────────────────────────────
// B-91aa: the hub (device #0) hands its STARTER (src/server/child-starter.js): the belt's X tools are then started by that
// small process, never by a fork of the 5 GB hub. The daemon hands none — its starts fork its own small process, as before.
// A request carries only the names that decide WHICH program runs and HOW it reaches X: PATH / HOME / the X and locale
// names, as the site's env has them (a name the site's env lacks is removed) — never the rest of its env, never a secret
let _starter = null;
// + PYTHONPATH / LD_LIBRARY_PATH: the release handed the belt's tools the site's whole env — an xpra installed under a venv or a
// non-system prefix reads its version only with them (the install card would say «no version» otherwise)
const X_ENV_NAMES = Object.freeze(['PATH', 'HOME', 'DISPLAY', 'XAUTHORITY', 'WAYLAND_DISPLAY', 'XDG_RUNTIME_DIR', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'AT_SPI_BUS_ADDRESS', 'PYTHONPATH', 'LD_LIBRARY_PATH', 'LC_ALL', 'LC_CTYPE', 'LANG', 'LOCPATH']);
function useStarter(s) { _starter = s && typeof s.run === 'function' ? s : null; }
// ONLY THE BELT's calls ride it (`belt: true` — what the fit runs on its timer: windowTree, viewableWindows, displaySize, the xrandr
// resize, the wmctrl / xdotool fit, and xpraVersion, which the facts refresh of every belt tick asks; the same functions answer a
// person's window list too, through the same small process); every other caller (an app's launch probes, the a11y bus read, an
// unmount) starts as before
function run(bin, args, { env, timeout = 3000, belt = false } = {}) {
  if (_starter && belt) {
    const envAdd = {};
    if (env) for (const k of X_ENV_NAMES) envAdd[k] = typeof env[k] === 'string' ? env[k] : null;
    return _starter.run(bin, args, { timeoutMs: timeout, maxBuffer: 4 * 1024 * 1024, capture: true, env, envAdd })
      .then((r) => ({ err: r.code === 0 && !r.timedOut ? null : Object.assign(new Error(r.unknown ? 'the starter gave no answer' : r.timedOut ? 'timed out' : (r.error || `exit ${r.code}`)), { code: r.code, killed: !!r.timedOut }), stdout: String(r.stdout || '') }));
  }
  return new Promise((resolve) => {
    execFile(bin, args, { env, timeout, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' }, (err, stdout) => resolve({ err, stdout: String(stdout || '') }));
  });
}
// ── THE UTF-8 RULE ───────────────────────────────────────────────────────────
/**
 * A child that reads or writes UTF-8 TEXT through its C locale runs under LC_ALL=C.UTF-8 (`UTF8_LOCALE`): xwininfo's
 * rule since 2026-09-22 (its names), and — lane E verify r3 (F3), measured on this box's Xvfb — xdotool's `type`, which
 * decodes its argv through the locale and, with none, refuses "Invalid multi-byte sequence encountered" after typing
 * the ASCII before it. The hub's env carries whatever LANG / LC_* the process got (a fleet pod's Dockerfile sets none).
 */
const UTF8_LOCALE = 'C.UTF-8';
function utf8Env(env) { return { ...(env || {}), LC_ALL: UTF8_LOCALE }; }
/** The locale name the C library would pick for LC_CTYPE from an env (LC_ALL > LC_CTYPE > LANG). */
const ctypeOf = (env) => String((env && (env.LC_ALL || env.LC_CTYPE || env.LANG)) || '');
const UTF8_NAMED = /\.utf-?8(@|$)/i;
const _charmapMemo = new Map(); // `${tool}|LC_ALL|LC_CTYPE|LANG|LOCPATH` → {ok, hung, at} — a YES remembered, a NO (a hang included) re-asked after BIN_RECHECK_MS
const LOCALE_PROBE_MS = 3000;
async function charmapOf(tool, env, { now = Date.now, timeout = LOCALE_PROBE_MS } = {}) {
  const key = [tool, env.LC_ALL || '', env.LC_CTYPE || '', env.LANG || '', env.LOCPATH || ''].join('|');
  const hit = _charmapMemo.get(key);
  if (hit && (hit.ok || now() - hit.at < BIN_RECHECK_MS)) return hit;
  const r = await run(tool, ['charmap'], { env, timeout });
  const v = { ok: !r.err && r.stdout.trim() === 'UTF-8', hung: !!(r.err && r.err.killed), at: now() };
  _charmapMemo.set(key, v);
  return v;
}
/** B-f18a ②: how many of `locale -a`'s UTF-8 locales are asked (en_US first, then the machine's own order). */
const LOCALE_A_MAX = 4;
const _localesMemo = new Map(); // `${tool}|LOCPATH` → {names, hung, at}, re-asked after BIN_RECHECK_MS
async function utf8LocalesOf(tool, env, { now = Date.now, timeout = LOCALE_PROBE_MS } = {}) {
  const key = [tool, env.LOCPATH || ''].join('|');
  const hit = _localesMemo.get(key);
  if (hit && now() - hit.at < BIN_RECHECK_MS) return hit;
  const r = await run(tool, ['-a'], { env, timeout });
  const names = r.err ? [] : [...new Set(r.stdout.split('\n').map((l) => l.trim()))].filter((n) => UTF8_NAMED.test(n) && !/^C\.utf-?8$/i.test(n) && /^[\w.@-]{1,64}$/.test(n));
  const en = (n) => (/^en_US\./i.test(n) ? 0 : 1);
  names.sort((a, b) => en(a) - en(b)); // stable: en_US first, the rest in the machine's order
  const v = { names: names.slice(0, LOCALE_A_MAX), hung: !!(r.err && r.err.killed), at: now() };
  _localesMemo.set(key, v);
  return v;
}
/**
 * An env in which a child can carry non-ASCII text (lane E verify r3, F3) — `{ok, env, locale, verified}` or
 * `{ok:false, tried, why}`. Candidates in order: the UTF-8 rule (LC_ALL=C.UTF-8), then the env's OWN locale when its
 * name says UTF-8 (a machine without C.UTF-8 — an old glibc — but with en_US.UTF-8 generated), then (B-f18a ②) the
 * UTF-8 locales `locale -a` lists — en_US first, at most LOCALE_A_MAX — for an env that names none. Each is asked with
 * `locale charmap` under that env (glibc answers ANSI_X3.4-1968 when the locale cannot be loaded — measured). No
 * `locale` binary (`bins.locale === null`, or none on PATH): the rule is applied unverified — the child's own error
 * is then the answer. B-f18a ④: a `locale` that HANGS is asked once — the walk stops at its first timeout (it used to
 * spend LOCALE_PROBE_MS per candidate) — and the NO is remembered BIN_RECHECK_MS like any other.
 */
async function utf8LocaleEnv(env, { bins = null, now = Date.now } = {}) {
  const base = env || {};
  const cands = [utf8Env(base)];
  const own = ctypeOf(base);
  if (own && own !== UTF8_LOCALE && UTF8_NAMED.test(own)) cands.push(base);
  const tool = bins && Object.prototype.hasOwnProperty.call(bins, 'locale') ? bins.locale : binOnPath('locale', { env: base, now });
  if (!tool) return { ok: true, env: cands[0], locale: UTF8_LOCALE, verified: false };
  const tried = [];
  const hung = () => ({ ok: false, tried, why: `\`locale\` did not answer within ${LOCALE_PROBE_MS} ms` });
  for (const c of cands) {
    tried.push(ctypeOf(c));
    const v = await charmapOf(tool, c, { now });
    if (v.ok) return { ok: true, env: c, locale: ctypeOf(c), verified: true };
    if (v.hung) return hung();
  }
  const listed = await utf8LocalesOf(tool, base, { now });
  if (listed.hung) return hung();
  for (const name of listed.names) {
    const c = { ...base, LC_ALL: name };
    tried.push(name);
    const v = await charmapOf(tool, c, { now });
    if (v.ok) return { ok: true, env: c, locale: name, verified: true };
    if (v.hung) return hung();
  }
  return { ok: false, tried, why: `\`locale charmap\` answers no UTF-8 for any of them${listed.names.length ? '' : ', and `locale -a` lists no other UTF-8 locale'}` };
}
/**
 * B-34bc (主开发 r2358 / r2362): THE ONE ENVIRONMENT every child of an application window starts from (its display server,
 * the helpers the hub starts on that display, and the application) carries a UTF-8 CHARACTER TYPE when the environment it
 * is built from names NO locale (no LC_ALL, LC_CTYPE or LANG). A fleet pod's image sets none, and an application under the
 * C locale turns what a person types through an input method (é, 中文) into replacement marks (measured on the hub's box,
 * 2026-11-22). It is LC_CTYPE only, from the UTF-8 rule's own walk above (C.UTF-8, then the env's own UTF-8 locale, then
 * what `locale -a` lists), so messages, numbers and dates keep the C library's defaults. A person's own locale (any of the
 * three named, whatever it is) is NEVER replaced. → `{ env, locale, added, why }`; `why` names a walk that found none.
 * B-fbbe (lane nl-mounts, 主开发 r7934 (c)) WIDENS «none named» to the browsers' ONE verdict (src/browser-verbs.js ctypeVerdict): none
 * named, or the C / POSIX locale named («no charset») — an LC_ALL of C / POSIX handed on as LANG with the same value — and the
 * character type alone becomes UTF-8. A locale named with a real charset (UTF-8 or not) is still never replaced.
 */
async function appStartEnv(env, { bins = null, now = Date.now, platform = process.platform, waitMs = CTYPE_START_MS, walk = utf8LocaleEnv } = {}) {   // walk: a suite's seam
  const base = env || {};
  const BV = require('./browser-verbs.js');
  if (!BV.ctypeVerdict(base, platform).act) return { env: base, locale: ctypeOf(base), added: false, why: 'named' };
  // r8071 (1): a person's press never waits on the walk past waitMs — not there in time ⇒ the plain name, unverified (the walk goes on;
  // its YES is kept in its memo for the next start)
  let t = null;
  const late = new Promise((r) => { t = setTimeout(() => r({ ok: true, locale: UTF8_LOCALE, verified: false, late: true }), waitMs); if (t && t.unref) t.unref(); });
  const u = await Promise.race([walk(base, { bins, now }), late]).finally(() => clearTimeout(t));
  if (!u.ok) return { env: base, locale: '', added: false, why: u.why };
  const out = BV.withUtf8Ctype(base, u.locale, platform, { verified: !!u.verified });   // r8071 (2): unverified ⇒ only where its failure costs nothing
  if (out.LC_CTYPE !== u.locale) return { env: base, locale: '', added: false, why: `named-beside: ${u.late ? `the locale walk had not answered within ${waitMs} ms, and ` : ''}an unverified name is not handed beside a locale the person named` };
  return { env: out, locale: u.locale, added: true, why: u.late ? 'late' : u.verified ? 'verified' : 'unverified' };
}
/**
 * B-fbbe (lane nl-mounts, 主开发 r7903 / r7934 (b)): THE UTF-8 CHARACTER TYPE's NAME a browser start hands (src/browser-verbs.js
 * withUtf8Ctype) — the walk above (C.UTF-8, then what `locale -a` lists that names UTF-8), its children each with their bound,
 * the whole walk with a deadline, ASKED ONCE A PROCESS AND KEPT (never a synchronous call on the loop: `locale` is named, never
 * looked for on PATH here). A walk that found none, or did not answer by its deadline ⇒ C.UTF-8, unverified — said once in the
 * journal. → Promise<{ locale, verified, why }>
 */
const CTYPE_WALK_MS = 5000;
/** r8071 (1): how long a START waits for that walk — a person's press never waits on a helper: not there in time ⇒ the plain name
 *  (C.UTF-8) unverified for this start, and the walk's own answer serves every later one */
const CTYPE_START_MS = 500;
/** its fresh read's should (b): a walk that hit its DEADLINE (a machine under load) is NOT the process's answer for good — it is asked
 *  again by a start after CTYPE_RETRY_MS; a walk that ANSWERED (a name, or «no UTF-8 here») is kept */
const CTYPE_RETRY_MS = 60000;
let _ctypeWalk = null, _ctypeKnown = null, _ctypeRetryAt = 0, _ctypeLateSaid = false;
function ctypeLocaleOnce({ deadlineMs = CTYPE_WALK_MS, walk = utf8LocaleEnv, log = (m) => console.warn(m), fresh = false, now = Date.now } = {}) {   // fresh: a suite's own walk, never the process's kept one
  if (_ctypeWalk && !fresh && !(_ctypeRetryAt && now() >= _ctypeRetryAt)) return _ctypeWalk;
  if (!fresh) _ctypeRetryAt = 0;
  let t = null, done = false;
  const end = (r) => { if (done) return null; done = true; clearTimeout(t); return r; };
  const unverified = (why) => { const r = end({ locale: UTF8_LOCALE, verified: false, why }); if (r) { try { log(`[locale] a browser's character type: ${why} — ${UTF8_LOCALE} is handed unverified`); } catch { } } return r; };
  const p = new Promise((resolve) => {
    t = setTimeout(() => { const r = unverified(`the locale walk did not answer within ${deadlineMs} ms`); if (r) r.deadline = true; resolve(r); }, deadlineMs);
    if (t && t.unref) t.unref();
    const wenv = { PATH: process.env.PATH || '' };   // + where the C library finds its locales (its fresh read's should: a NixOS-style machine)
    for (const k of ['LOCPATH', 'LOCALE_ARCHIVE']) if (typeof process.env[k] === 'string' && process.env[k]) wenv[k] = process.env[k];
    Promise.resolve().then(() => walk(wenv, { bins: { locale: 'locale' } })).then(
      (u) => { if (done) return; if (u && u.ok && u.locale) resolve(end({ locale: u.locale, verified: !!u.verified, why: u.verified ? 'verified' : 'unverified' })); else resolve(unverified((u && u.why) || 'no UTF-8 locale answered')); },
      (e) => { if (!done) resolve(unverified(`the locale walk failed (${String((e && e.message) || e).slice(0, 120)})`)); });
  });
  if (!fresh) { _ctypeWalk = p; p.then((r) => { if (r && r.deadline) { _ctypeKnown = null; _ctypeRetryAt = now() + CTYPE_RETRY_MS; } else _ctypeKnown = r; }); }
  return p;
}
/** THE NAME FOR ONE START (r8071 (1)): the kept answer at once; else the walk raced against `waitMs` — late ⇒ `{ locale: C.UTF-8, verified:
 *  false, late: true }` for this start (the walk goes on and is kept). → Promise<{ locale, verified, why, late? }> */
function ctypeNameFor({ waitMs = CTYPE_START_MS, once = ctypeLocaleOnce } = {}) {
  if (_ctypeKnown && once === ctypeLocaleOnce) return Promise.resolve(_ctypeKnown);
  let t = null;
  const late = new Promise((r) => { t = setTimeout(() => r({ locale: UTF8_LOCALE, verified: false, late: true, why: `the locale walk had not answered within ${waitMs} ms — this start goes with ${UTF8_LOCALE} unverified; the walk's answer serves the next` }), waitMs); if (t && t.unref) t.unref(); });
  return Promise.race([Promise.resolve().then(() => once()), late]).finally(() => clearTimeout(t))
    .then((r) => { if (r && r.late && !_ctypeLateSaid && once === ctypeLocaleOnce) { _ctypeLateSaid = true; try { console.warn(`[locale] a browser start went before the locale walk answered (${waitMs} ms): ${UTF8_LOCALE} unverified for it — said once a process`); } catch { } } return r; });
}
// One `xwininfo -root -tree` child line: indent, id, the NAME, `: ("instance" "Class")`,
// then `WxH+relX+relY  +absX+absY`. Parsed from the RIGHT, because the name is
// printed UNESCAPED or not at all — MEASURED on xwininfo 1.1.6 (2026-09-22):
//   0x40000c "计算器 "x" \ é": ("xterm" "XTerm")  484x316+0+0  +0+0   ← a UTF-8 _NET_WM_NAME, quotes verbatim
//   0x20000c (name in unsupported encoding COMPOUND_TEXT): ("xterm" "XTerm") …   ← xterm with a non-Latin-1 title
//   0x40000c " (failure in conversion from UTF8_STRING to ANSI_X3.4-1968)": (…) … ← UTF-8 under a non-UTF-8 locale
//   0x400001 (has no name): ()  10x10+0+0  +0+0
// The pre-x4 regex read a quoted name as `"(?:[^"\\]|\\.)*"` and required
// `(has no name)` otherwise, so the first two lines were DROPPED: the app's
// window vanished from the fit plan and from windows(id). An unreadable name
// is `null`; the window is still a row.
const TREE_HEAD_RE = /^(\s*)(0x[0-9a-fA-F]+)\s(.*)$/;
const TREE_GEOM_RE = /\s+(\d+)x(\d+)\+(-?\d+)\+(-?\d+)\s+\+(-?\d+)\+(-?\d+)\s*$/;
const TREE_CLASS_RE = /^(.*):\s\((?:"(.*?)"\s"(.*)")?\)$/; // greedy head ⇒ the LAST `: (` — the class group always ends the line's text part
const UNREADABLE_NAME_RE = /^(?:\(has no name\)|\(name in unsupported encoding [^)]*\)|" \(failure in conversion from \S+ to \S+\)")$/;
function wininfoName(part) {
  if (UNREADABLE_NAME_RE.test(part)) return null;
  return part.length >= 2 && part[0] === '"' && part[part.length - 1] === '"' ? part.slice(1, -1) : null;
}
/** Parse `xwininfo -root -tree` into rows — exported so the suite can drive it
 *  over captured output. `depth` (P8-2 x4) comes from the line's indentation:
 *  xwininfo indents root's direct children by 5 spaces and every level below
 *  by 3 more (measured: `     0x20000c "xterm"` then `        0x200011 (has no
 *  name)` for xterm's inner VT window), so depth 1 = a TOP-LEVEL window — the
 *  only kind the fit plan may move; a child moved inside its parent would
 *  wreck the app. `x`/`y` are the ABSOLUTE position (the last pair).
 *  ORDER (lane window-dialog-member, measured against XQueryTree): xwininfo prints a parent's children TOPMOST FIRST —
 *  the rows are top→bottom; window-reach `pixelPlan` composes them bottom→top. */
function parseWininfoTree(text) {
  const rows = [];
  let top = null; // lane window-dialog-member: the last depth-1 row — an xpra corral wraps the ONE client printed under it
  for (const line of String(text).split('\n')) {
    const h = TREE_HEAD_RE.exec(line);
    if (!h) continue;
    const g = TREE_GEOM_RE.exec(h[3]);
    if (!g) continue;
    const body = h[3].slice(0, g.index);
    const c = TREE_CLASS_RE.exec(body);
    const depth = Math.max(1, Math.round((h[1].length - 2) / 3));
    const row = { id: parseInt(h[2], 16), name: wininfoName(c ? c[1] : body), instance: (c && c[2]) || null, cls: (c && c[3]) || null, w: +g[1], h: +g[2], x: +g[5], y: +g[6], depth };
    // `frame` = the xpra corral holding this client (lane window-dialog-member, MEASURED): a dialog an app opens while no
    // viewer is attached stays inside an UNMAPPED corral — the app's tree says "showing", X has no pixels for it. `frameAt` = the
    // corral's own place and size: one that is unmapped does not follow its window (lane window-frames, MEASURED on xpra 6.5.4)
    if (depth === 1) top = row;
    else if (depth === 2 && top && typeof top.name === 'string' && top.name.startsWith('Xpra-CorralWindow-')) { row.frame = top.id; row.frameAt = { x: top.x, y: top.y, w: top.w, h: top.h }; }
    rows.push(row);
  }
  return rows;
}
/** The window TREE of a display: ONE bounded `xwininfo -root -tree` →
 *  `{ ok, why, rows, text }` (`text` = the raw output, which the keeper's belt
 *  compares with the last read: an unchanged tree needs no visibility read
 *  and no plan — 2026-09-22, the spawn-count finding). */
async function windowTree({ hostId = null, display, authFile, env = process.env, bins = null } = {}) {
  assertLocal(hostId, 'windowTree');
  const bin = (bins && bins.xwininfo) || (bins ? null : binOnPath('xwininfo', { env }));
  if (!bin) return { ok: false, why: 'xwininfo not on PATH', rows: [], text: '' };
  // LC_ALL=C.UTF-8: xwininfo converts a UTF-8 _NET_WM_NAME to the LOCALE's charset and prints a
  // "failure in conversion" under C/POSIX (measured) — we decode its stdout as UTF-8, so we ask for UTF-8
  const tree = await run(bin, ['-root', '-tree'], { env: utf8Env(x11Env(env, { display, authFile })), belt: true });
  if (tree.err) return { ok: false, why: `xwininfo failed: ${tree.err.message}`, rows: [], text: '' };
  return { ok: true, why: null, rows: parseWininfoTree(tree.stdout), text: tree.stdout };
}
/** The VIEWABLE window ids of a display (a window and every ancestor mapped):
 *  ONE `xdotool search --onlyvisible` → a Set, or null when xdotool is
 *  absent or failed (then nothing is known — never "nothing is visible"). */
async function viewableWindows({ hostId = null, display, authFile, env = process.env, bins = null } = {}) {
  assertLocal(hostId, 'viewableWindows');
  const bin = (bins && bins.xdotool) || (bins ? null : binOnPath('xdotool', { env }));
  if (!bin) return null;
  const vis = await run(bin, ['search', '--onlyvisible', '--name', ''], { env: x11Env(env, { display, authFile }), belt: true });
  return vis.err ? null : new Set(vis.stdout.split(/\s+/).filter(Boolean).map((s) => parseInt(s, 10)));
}
/** Tree rows + the viewable set ⇒ rows with `mapped` true/false (null when unknown). */
const withMapped = (rows, visible) => rows.map((r) => ({ ...r, mapped: visible ? visible.has(r.id) : null }));
/**
 * The windows on a display: `[{ id, name, instance, cls, x, y, w, h, depth, mapped }]`.
 * `mapped` is true/false when xdotool could answer, null when only xwininfo
 * was available. Two child processes per call (`windowTree` +
 * `viewableWindows`), bounded, async — never a per-window spawn.
 */
async function enumerateWindows({ hostId = null, display, authFile, env = process.env, bins = null } = {}) {
  assertLocal(hostId, 'enumerateWindows');
  const b = bins || { xwininfo: binOnPath('xwininfo', { env }), xdotool: binOnPath('xdotool', { env }) };
  const tree = await windowTree({ display, authFile, env, bins: b });
  if (!tree.ok) return { ok: false, why: tree.why, windows: [] };
  const visible = await viewableWindows({ display, authFile, env, bins: b });
  return { ok: true, why: null, windows: withMapped(tree.rows, visible) };
}

// ── the display's size and the fit act (P8-2 x4) ───────────────────────────
const DIMS_RE = /dimensions:\s+(\d+)x(\d+)\s+pixels/;
/** The framebuffer of a display as the X server states it — ONE `xdpyinfo`
 *  (~10 ms; no RANDR needed, measured: the size reads right with `-extension
 *  RANDR` too). `{ ok, w, h, why }`; never throws. */
async function displaySize({ hostId = null, display, authFile, env = process.env, bins = null } = {}) {
  assertLocal(hostId, 'displaySize');
  const bin = (bins && bins.xdpyinfo) || binOnPath('xdpyinfo', { env });
  if (!bin) return { ok: false, w: 0, h: 0, why: 'xdpyinfo not on PATH' };
  const r = await run(bin, [], { env: x11Env(env, { display, authFile }), belt: true });
  if (r.err) return { ok: false, w: 0, h: 0, why: `xdpyinfo failed: ${r.err.message}` };
  const m = DIMS_RE.exec(r.stdout);
  if (!m) return { ok: false, w: 0, h: 0, why: 'xdpyinfo printed no dimensions line' };
  return { ok: true, w: +m[1], h: +m[2], why: null };
}
/** lane e2b (design-agent-browser-v2 §E2.2): THE NO-XPRA RUNG's act — a keeper-fitted display's root set to a PINNED window's
 *  size, `xrandr --fb WxH`. Never on the xpra rung (r3, measured: xpra's configure_best_screen_size re-applies its clients'
 *  desktop sizes over an outside xrandr; there the stream bridge asks xpra for the pin).
 *  `{ ok, why }`; never throws. */
async function setDisplaySize({ hostId = null, display, authFile, env = process.env, bins = null, w, h } = {}) {
  assertLocal(hostId, 'setDisplaySize');
  const bin = (bins && bins.xrandr) || binOnPath('xrandr', { env });
  if (!bin) return { ok: false, why: 'xrandr not on PATH' };
  const r = await run(bin, ['--fb', `${Number(w)}x${Number(h)}`], { env: x11Env(env, { display, authFile }), belt: true, timeout: 5000 });
  return r.err ? { ok: false, why: `xrandr --fb ${w}x${h} failed: ${String(r.err.message || r.err).slice(0, 200)}` } : { ok: true, why: null };
}
/**
 * Apply a fit plan (src/desktop-apps.js `appFitPlan`) to a display. On bare X
 * ONE `xdotool` invocation chains `windowmove --sync … windowsize --sync …`
 * for the main window and a `windowmove` per nudged window (xdotool runs a
 * chain of commands in one process — measured: a bare-X xterm and a GTK3
 * gnome-calculator each landed at 1280x800+0+0 in 2-3 ms: the server applies
 * a client's ConfigureWindow directly when nobody manages the window). A main
 * in a WM FRAME (`plan.resize.framed`) is MAXIMISED through the WM — `wmctrl
 * -i -r <CLIENT> -b add,maximized_vert,maximized_horz` — MEASURED 2026-09-22
 * on the fleet image's xfwm4 4.18 over a scratch X: the frame becomes exactly
 * the framebuffer (xterm 1280x776+0+24 under a 24 px title), the WM keeps it
 * so when the app resizes itself and when the root is resized (1000x700 and
 * back); wmctrl on the FRAME id is ignored (it is no client). Without wmctrl
 * the client is moved/resized so the frame lands at 0,0 with the framebuffer
 * size (`windowmove <client> 0 0` puts the frame's corner there — measured).
 * A plan that names its own ACTS (`plan.acts`, src/desktop-fit.js `xpraPinPlan` — a fixed picture size on an xpra display) is
 * one chain of exactly those, WITHOUT `--sync`: `--sync` waits until the window has LEFT the place it had, 30 ms a look, 500
 * looks. MEASURED (2026-12-30): asked where the window already is it answers in 4 ms, but a window put back before the first
 * look (12 ms behind the act) seems never to have moved, and the act stood until its 5 s limit; so did the same chain on a
 * window xpra was just taking into its frame. The keeper's next look at the tree says whether an act took.
 * `{ ok, why, ms, acts, via }`; never throws.
 */
async function applyWindowPlan({ hostId = null, display, authFile, env = process.env, bins = null, plan } = {}) {
  assertLocal(hostId, 'applyWindowPlan');
  const b = bins || { xdotool: binOnPath('xdotool', { env }), wmctrl: binOnPath('wmctrl', { env }) };
  if (!b.xdotool) return { ok: false, why: 'xdotool not on PATH', ms: 0, acts: 0, via: null };
  if (!plan || !plan.main) return { ok: false, why: (plan && plan.why) || 'no plan', ms: 0, acts: 0, via: null };
  if (Array.isArray(plan.acts)) {
    if (!plan.acts.length) return { ok: true, why: null, ms: 0, acts: 0, via: null };
    const t1 = Date.now();
    const r = await run(b.xdotool, plan.acts.flat().map(String), { env: x11Env(env, { display, authFile }), timeout: 5000, belt: true });
    return { ok: !r.err, why: r.err ? `xdotool failed: ${r.err.message}` : null, ms: Date.now() - t1, acts: r.err ? 0 : plan.acts.length, via: 'xdotool' };
  }
  const viaWm = !!(plan.resize && plan.resize.framed && b.wmctrl);
  const args = [];
  if (plan.resize && !viaWm) args.push('windowmove', '--sync', String(plan.resize.id), '0', '0', 'windowsize', '--sync', String(plan.resize.id), String(plan.resize.w), String(plan.resize.h));
  for (const m of plan.moves || []) args.push('windowmove', '--sync', String(m.id), String(m.x), String(m.y));
  if (!args.length && !viaWm) return { ok: true, why: null, ms: 0, acts: 0, via: null };
  const xenv = x11Env(env, { display, authFile });
  const t0 = Date.now();
  let acts = 0;
  if (viaWm) {
    const w = await run(b.wmctrl, ['-i', '-r', String(plan.resize.id), '-b', 'add,maximized_vert,maximized_horz'], { env: xenv, timeout: 5000, belt: true });
    if (w.err) return { ok: false, why: `wmctrl failed: ${w.err.message}`, ms: Date.now() - t0, acts: 0, via: 'wm' };
    acts++;
  }
  if (args.length) {
    const r = await run(b.xdotool, args, { env: xenv, timeout: 5000, belt: true });
    if (r.err) return { ok: false, why: `xdotool failed: ${r.err.message}`, ms: Date.now() - t0, acts, via: viaWm ? 'wm' : 'xdotool' };
    acts += (plan.resize && !viaWm ? 1 : 0) + (plan.moves || []).length;
  }
  return { ok: true, why: null, ms: Date.now() - t0, acts, via: viaWm ? 'wm' : 'xdotool' };
}

// ── xpra ─────────────────────────────────────────────────────────────────────
/** `xpra --version` → { version:'6.5.3'|null, raw }. A probe only (P8-1). */
async function xpraVersion({ binPath, env = process.env } = {}) {
  const bin = binPath || binOnPath('xpra', { env });
  if (!bin) return null;
  const r = await run(bin, ['--version'], { env, timeout: 5000, belt: true });   // B-91aa r4: the belt's facts refresh (60 s) asks it
  const raw = r.stdout.trim();
  const m = /xpra\s+v?(\d+(?:\.\d+)+)/i.exec(raw) || /(\d+\.\d+(?:\.\d+)?)/.exec(raw);
  return { version: m ? m[1] : null, raw: raw.slice(0, 200), error: r.err ? r.err.message : null };
}

/**
 * LANE C2 (docs/design-desktop-apps-seamless §3.5 "auto seamless setup") — the
 * facts the xpra INSTALL RUNG plans from, read on the machine the app would run
 * on (the `facts` op with `install: true`; the PURE plan is
 * src/desktop-apps.js xpraInstallPlan). Every probe is bounded and async —
 * never a sync spawn on the loop — and a probe that cannot answer says so
 * (null), never a guess:
 *   platform / arch        process.platform / process.arch (a macOS or Windows
 *                          machine has no X11 server: `no_x11` by name)
 *   distro / like / codename  /etc/os-release ID / ID_LIKE / UBUNTU_CODENAME, else
 *                          VERSION_CODENAME (a derivative names its Ubuntu base there)
 *   apt                    apt-get on PATH (the only package manager the rung drives)
 *   aptXpra                `apt-cache policy xpra` → the Candidate the machine's
 *                          OWN sources offer (null = none / unreadable)
 *   sudo                   `sudo -n true` answered 0 (the plugins.js _sudoAvailable
 *                          probe, async) — root counts as yes
 *   xpra                   the installed xpra's version (null = not installed)
 *   stateDir / installing / lastInstall   (verify r2 F3 + F4) the machine's install SLOT: `stateDir` = where the
 *                          detached install keeps its log + pidfile (the machine keeper's data dir), `installing` =
 *                          {pid, since, lock} while the recorded pid + starttime still lives (a restarted hub, a
 *                          re-created access layer, a reconnected link RE-ATTACHES instead of starting a second apt),
 *                          `lastInstall` = {code, at (ms), lock} of the last one that ended; `lock` (verify r4) = the lock
 *                          file on local storage the install held — installState()
 */
// B-6c46 cure (its read's HIGH; a REMOTE machine reads its slot in its own agent — there with the agent's next release): a ZOMBIE is no running install — it has ended, and a pid 1 that never reaps keeps its entry and
// its starttime for ever: a slot that called it running sent every press to FOLLOW an install that no longer runs (199 each time,
// and no new install could start)
const liveRunner = (pid, starttime) => { const s = procSample(pid); return !!s && s.starttime === starttime && !/^[ZXx]$/.test(s.state || ''); };
/** THE INSTALL SLOT of a machine, read from its state dir (see src/desktop-apps.js INSTALL_LAUNCHER): `installing` only
 *  when the pidfile's pid is alive AND has the recorded starttime (a recycled pid is not the install) AND is no zombie. `lock` = the lock
 *  file the launcher named and the install holds (verify r4 — on local storage, never in the state dir; null for a
 *  record written before r4). Never throws. */
const slotLine = (txt) => { const m = /^(\S+)(?:\s+(\S+))?(?:\s+(.+))?$/.exec(String(txt).trim()); return m ? { a: Number(m[1]), b: Number(m[2]), lock: m[3] || null } : null; }; // "<a> [<b> [<lock…>]]"
async function installState(stateDir) {
  const out = { installing: null, lastInstall: null };
  if (!stateDir) return out;
  const pidFile = path.join(String(stateDir), INSTALL_FILES.pid);
  try {
    const r = slotLine(await fs.promises.readFile(pidFile, 'utf8'));
    if (r && Number.isInteger(r.a) && r.a > 0 && Number.isFinite(r.b) && r.b > 0 && liveRunner(r.a, r.b)) {
      let since = null; try { since = Math.round((await fs.promises.stat(pidFile)).mtimeMs); } catch { since = null; }
      out.installing = { pid: r.a, since, lock: r.lock };
    }
  } catch { /* no pidfile: nothing recorded as running */ }
  try {
    const r = slotLine(await fs.promises.readFile(path.join(String(stateDir), INSTALL_FILES.exit), 'utf8'));
    if (r && Number.isInteger(r.a)) out.lastInstall = { code: r.a, at: Number.isFinite(r.b) ? Math.round(r.b / 1e6) : null, lock: r.lock }; // the exit file's nanoseconds (verify r5 L1) → ms
  } catch { /* none ended here yet */ }
  return out;
}
async function installFacts({ env = process.env, now = Date.now, osRelease = '/etc/os-release', stateDir = null } = {}) {
  const out = { platform: process.platform, arch: process.arch, distro: null, like: [], codename: null, prettyName: null, apt: null, aptXpra: null, sudo: false, root: false, xpra: null, at: now(), stateDir: stateDir ? String(stateDir) : null, installing: null, lastInstall: null };
  Object.assign(out, await installState(stateDir));
  try {
    const txt = await fs.promises.readFile(osRelease, 'utf8');
    const kv = {};
    for (const line of txt.split('\n')) { const m = /^([A-Z_]+)=(.*)$/.exec(line.trim()); if (m) kv[m[1]] = m[2].replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1'); }
    out.distro = kv.ID ? String(kv.ID).toLowerCase() : null;
    out.like = kv.ID_LIKE ? String(kv.ID_LIKE).toLowerCase().split(/\s+/).filter(Boolean) : [];
    out.codename = (kv.UBUNTU_CODENAME || kv.VERSION_CODENAME || '').toLowerCase() || null; // a derivative (Mint) names its BASE in UBUNTU_CODENAME — the repo is keyed by the base
    out.prettyName = kv.PRETTY_NAME ? String(kv.PRETTY_NAME).slice(0, 80) : null;
  } catch { /* no os-release (macOS, a minimal image): distro stays null */ }
  if (process.platform !== 'linux') return out;
  out.apt = binOnPath('apt-get', { env }) || null;
  if (out.apt) {
    const r = await run('apt-cache', ['policy', 'xpra'], { env: { ...env, LC_ALL: 'C' }, timeout: 8000 });
    const m = /Candidate:\s*(\S+)/.exec(r.stdout || '');
    out.aptXpra = m && m[1] !== '(none)' ? m[1] : null;
  }
  out.root = typeof process.getuid === 'function' && process.getuid() === 0;
  if (!out.root && binOnPath('sudo', { env })) { const r = await run('sudo', ['-n', 'true'], { env, timeout: 4000 }); out.sudo = !r.err; }
  const xb = binOnPath('xpra', { env });
  if (xb) { const v = await xpraVersion({ binPath: xb, env }); out.xpra = v ? v.version : null; }
  return out;
}

// ── design 014 D1 (lane desktop-vnc-native): THE `vnc-native` RUNG — a Windows / macOS machine's OWN VNC server ───────
/** No recipe, no process, no keeper record: the "session" is the machine's console desktop, ONE per machine (stream id
 *  src/desktop-apps.js machineDesktopId), served by the machine's own VNC server on its loopback (macOS Screen Sharing;
 *  the TightVNC service the owner installs once on Windows). The hub reaches it through the agent's existing
 *  tcp-connect (device.tcpForward) — no new device op — and reads its greeting (rfbGreeting) to say ready / no-vnc. */
const VNC_NATIVE = Object.freeze({ id: 'vnc-native', port: require('./desktop-apps').MACHINE_DESKTOP_PORT, stream: 'rfb' });
/** The security types the BUNDLED noVNC speaks (1.7.0 core/rfb.js _isSupportedSecurityType). noVNC takes the FIRST
 *  type in the server's order it supports — so does rfbGreeting. */
const RFB_VIEWER_TYPES = Object.freeze([1, 2, 6, 16, 19, 22, 30, 113, 256]);
/** What a type asks the person for: 30 = Apple Remote Desktop (the Mac user's name + password), 113 MSLogonII / 256
 *  Plain = a name + password, 1 = nothing, every other viewer type a VNC password. */
const rfbAuthOf = (type) => (type === 1 ? 'none' : type === 30 ? 'ard' : type === 113 || type === 256 ? 'user' : 'password');
/** noVNC's version table (core/rfb.js _negotiateProtocolVersion): the version it answers to each server version
 *  (Apple's 3.889, Intel AMT's 4.0, RealVNC's 4.1 / 5.0 are spoken as 3.8). */
const RFB_VERSIONS = Object.freeze({ '003.003': '003.003', '003.006': '003.003', '003.007': '003.007', '003.008': '003.008', '003.889': '003.008', '004.000': '003.008', '004.001': '003.008', '005.000': '003.008' });
/**
 * THE GREETING, READ (PURE). `buf` = every byte the SERVER sent so far on a fresh connection: the 12-byte
 * ProtocolVersion, then — once the client answered `reply` — the security part: 3.7+ a count and that many type bytes
 * (count 0 = a refusal: a u32 length + its reason), 3.3 one u32 type the server chose (0 = a refusal). →
 *   { ok:true, server, reply, types, type, auth }          a sign-in the viewer speaks (`type` = the one noVNC picks)
 *   { ok:false, code:'truncated', reply? }                 not all of it yet (`reply` as soon as the version is known)
 *   { ok:false, code: not_rfb | unsupported_version | refused | unsupported_auth, why, … }
 * Never throws; reads only what the shapes declare (≤ 255 types, a reason cut at 200 printable characters).
 */
function rfbGreeting(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || []);
  const head = b.subarray(0, 12).toString('latin1');
  const notRfb = { ok: false, code: 'not_rfb', why: 'something answers there, but not a VNC (RFB) server' };
  if (!'RFB '.startsWith(head.slice(0, 4))) return notRfb;
  if (b.length < 12) return { ok: false, code: 'truncated', why: `${b.length} of the 12-byte greeting arrived` };
  const m = /^RFB (\d{3}\.\d{3})\n$/.exec(head);
  if (!m) return notRfb;
  const server = m[1], v = RFB_VERSIONS[server];
  if (!v) return { ok: false, code: 'unsupported_version', server, why: `RFB ${server} is not a version the viewer speaks` };
  const reply = `RFB ${v}\n`;
  const rest = b.subarray(12);
  const truncated = { ok: false, code: 'truncated', server, reply, why: 'the server has not sent its sign-in types yet' };
  const refusal = (off) => {
    if (rest.length < off + 4) return truncated;
    const n = rest.readUInt32BE(off);
    if (rest.length < off + 4 + Math.min(n, 200)) return truncated;
    const reason = rest.subarray(off + 4, off + 4 + Math.min(n, 200)).toString('latin1').replace(/[^ -~]/g, '?');
    return { ok: false, code: 'refused', server, reply, reason, why: `the server refused before sign-in: ${reason || 'no reason given'}` };
  };
  let types;
  if (v === '003.003') {
    if (rest.length < 4) return truncated;
    const t = rest.readUInt32BE(0);
    if (t === 0) return refusal(4);
    types = [t];
  } else {
    if (rest.length < 1) return truncated;
    const n = rest[0];
    if (n === 0) return refusal(1);
    if (rest.length < 1 + n) return truncated;
    types = [...rest.subarray(1, 1 + n)];
  }
  const type = types.find((t) => RFB_VIEWER_TYPES.includes(t));
  if (type === undefined) return { ok: false, code: 'unsupported_auth', server, reply, types, why: `the server offers only sign-in types the viewer cannot speak (${types.join(', ')})` };
  return { ok: true, server, reply, types, type, auth: rfbAuthOf(type) };
}

// ── a sandboxed app's own portal (lane app-display-portal, 2026-10-12) ──────
/** Where the portal services live: NOT on PATH (Debian/Ubuntu/Fedora ship them in /usr/libexec, Arch in /usr/lib) —
 *  PATH first, then these dirs. */
const PORTAL_LIBEXEC_DIRS = Object.freeze(['/usr/libexec', '/usr/lib/xdg-desktop-portal', '/usr/lib']);
function portalBins({ env = process.env, names = require('./desktop-apps').PORTAL_BINS, dirs = PORTAL_LIBEXEC_DIRS } = {}) {
  const out = {};
  for (const n of names) {
    out[n] = binOnPath(n, { env });
    for (const d of dirs) { if (out[n]) break; const p = path.join(d, n); try { const st = fs.statSync(p); if (st.isFile() && (st.mode & 0o111)) out[n] = p; } catch { /* not here */ } }
  }
  return out;
}
/** lane app-display-notify-sink: the notifications sink's facts on THIS machine (python3 on PATH, its GObject
 *  introspection, the sink file beside this module) → desktop-apps notifySinkOf's answer. The gi probe runs once per
 *  interpreter (a child, ≤ 5 s); a machine without it gets `unavailable: <why>` — the app still launches. */
const NOTIFY_SINK_FILE = path.join(__dirname, 'notify-sink.py');
let notifyGiMemo = null;
async function notifySinkFacts({ env = process.env, mode, sink = NOTIFY_SINK_FILE } = {}) {
  const M = require('./desktop-apps');
  if (M.appNotificationsMode(mode) === 'off') return M.notifySinkOf({ mode });
  const python = binOnPath('python3', { env });
  if (python && (!notifyGiMemo || notifyGiMemo.python !== python)) {
    const r = await run(python, ['-c', 'import gi; gi.require_version("Gio", "2.0"); from gi.repository import Gio'], { env, timeout: 5000 });
    notifyGiMemo = { python, ok: !r.err };
  }
  return M.notifySinkOf({ mode, python, gi: !!(python && notifyGiMemo.ok), sink: fs.existsSync(sink) ? sink : null });
}
/** The USER's a11y bus address (AT-SPI): the env's own, else org.a11y.Bus.GetAddress on the session bus `env` names —
 *  handed to a portal-companion app so it (and its chooser) stays on the bus the tree snapshot reads. null = unknown. */
async function a11yBusAddress({ env = process.env, timeout = 2000 } = {}) {
  if (env.AT_SPI_BUS_ADDRESS) return env.AT_SPI_BUS_ADDRESS;
  const ds = binOnPath('dbus-send', { env });
  if (!ds || !env.DBUS_SESSION_BUS_ADDRESS) return null;
  const r = await run(ds, ['--session', '--print-reply=literal', '--reply-timeout=' + timeout, '--dest=org.a11y.Bus', '/org/a11y/bus', 'org.a11y.Bus.GetAddress'], { env, timeout: timeout + 500 });
  const a = r.err ? '' : r.stdout.trim();
  return /^unix:/.test(a) ? a : null;
}
/** lane app-display-a11y-bus: the a11y bus of an app on its private bus (`address`) — desktop-apps a11yBusPlan over THIS
 *  machine's binaries (`user` = the user's address: kept), then ONE GetAddress on the private bus (it activates
 *  at-spi-bus-launcher) → a11yBusOf's { a11y, bus, appEnv }. Never throws (a paired device without at-spi2-core says so). */
async function appA11yBus({ user = null, address = null, env = process.env, timeout = 3000 } = {}) {
  const M = require('./desktop-apps');
  const plan = M.a11yBusPlan({ user, bins: portalBins({ env, names: M.A11Y_BINS }) });
  const got = plan.ask && address ? await a11yBusAddress({ env: { ...env, DBUS_SESSION_BUS_ADDRESS: address, AT_SPI_BUS_ADDRESS: '' }, timeout }) : null;
  return M.a11yBusOf({ plan, got });
}
/** Start the companion bus of `plan` (PURE desktop-apps portalPlan): its dirs (0700) and files, then ONE detached
 *  `dbus-daemon --nofork` with the plan's env over `env` (every service it activates inherits that env — the app's
 *  display, the private config/data/runtime dirs), resolved once its socket exists. Rejects by name — a refused plan
 *  ({ ok:false, why }) with its why, before any dir (lane secrets-chrome-skip: it has none). */
async function startPortalBus({ plan, env, logFd = 'ignore', deadlineMs = 5000, now = Date.now, stepMs = 50 } = {}) {
  if (!plan || !plan.ok) throw namedError('portal-bus', `no portal plan: ${(plan && plan.why) || 'none'}`);
  for (const d of plan.dirs) { fs.mkdirSync(d, { recursive: true, mode: 0o700 }); fs.chmodSync(d, 0o700); }
  for (const f of plan.files) fs.writeFileSync(f.file, f.text, { mode: 0o600 });
  const sock = plan.address.replace(/^unix:path=/, '');
  try { fs.unlinkSync(sock); } catch { /* none left */ }
  assertExecutable(plan.busArgv[0], 'dbus-daemon');
  const e = withoutWayland({ ...(env || {}), ...plan.env });
  const child = await spawnDetached(plan.busArgv[0], plan.busArgv.slice(1), { env: e, logFd, name: 'dbus-daemon (portal)' }).spawned;
  const until = now() + deadlineMs;
  while (now() < until) {
    if (fs.existsSync(sock)) return child;
    if (child.exitCode !== null || child.signalCode) break;
    await new Promise((r) => setTimeout(r, stepMs));
  }
  try { child.kill('SIGKILL'); } catch { /* gone */ } // our own handle
  throw namedError('portal-bus', `the portal bus did not listen on ${sock} within ${deadlineMs} ms`);
}
/** Lazily unmount every FUSE mount under `dir` (the document portal's run/doc — a killed portal leaves it behind,
 *  "Transport endpoint is not connected"). Reads /proc/self/mountinfo; resolves the mount points it asked about. */
async function unmountUnder(dir, { env = process.env, mountinfo = '/proc/self/mountinfo' } = {}) {
  let text = '';
  try { text = fs.readFileSync(mountinfo, 'utf8'); } catch { return []; }
  const root = path.resolve(dir) + '/';
  const hits = text.split('\n').map((l) => (l.split(' ')[4] || '').replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))).filter((m) => m && (m + '/').startsWith(root));
  const fu = binOnPath('fusermount3', { env }) || binOnPath('fusermount', { env });
  if (fu) for (const m of hits) await run(fu, ['-u', '-z', m], { env });
  return hits;
}

module.exports = {
  appSecretsFacts: (o) => require('./app-secrets').appSecretsFacts(o), appSecretsOf: (o) => require('./app-secrets').appSecretsOf(o), forgetAppSecrets: (o) => require('./app-secrets').forgetAppSecrets(o), // lane app-display-secrets (src/app-secrets.js)
  assertLocal, binOnPath, landMounts, resetBinMemo, forgetBin, assertExecutable, PROBE_BINS, probeBinsOf, BROWSER_BINS, browserConfinement, profileLockFact /* lane app-launch-singleton */, hostFacts, officeFacts, x11Env, NO_WAYLAND_DISPLAY, withoutWayland,
  newCookie, writeXauthority, xauthEntry, freePort, pictureFile, deadPictureFiles, rfbBanner, waitForRfb, httpProbe, waitForHttp, waitForListen, portAnswers, LISTEN_PROBES,
  useStarter,   // B-91aa: the hub hands its starter (src/server/desktop-app-keeper.js)
  listenerInode, fileListenerInodes, pidHoldsInode, listenerHeldBy, openPorts, openPortWords,
  spawnDetached, X_SERVER_ARGS, startXServer, startX11vnc, startWindowManager, startApp, applyXResources, waitForXftDpi, RECIPES, PICTURE_BESIDE, rdpBuildFacts, rdpTrustRun,
  XPRA_ARGS, XPRA_GEOMETRY_MAX, XPRA_BIND_REFUSALS, startXpra, xpraWwwDir, seamlessWindows, appWindowRow,
  numberStands, pidAlive, procStart, sameProcess, procSample,
  sessionMembers, refreshSessions, sessionCensus, environHas, sessionSample, sessionSampleSync, markerCensus, environCensus,
  parseWininfoTree, windowTree, viewableWindows, enumerateWindows, displaySize, setDisplaySize, applyWindowPlan, xpraVersion, installFacts, installState,
  UTF8_LOCALE, utf8Env, utf8LocaleEnv, appStartEnv, ctypeLocaleOnce, ctypeNameFor, CTYPE_WALK_MS, CTYPE_START_MS, CTYPE_RETRY_MS,
  VNC_NATIVE, RFB_VIEWER_TYPES, RFB_VERSIONS, rfbAuthOf, rfbGreeting, // design 014 D1
  appA11yBus, // lane app-display-a11y-bus
  PORTAL_LIBEXEC_DIRS, portalBins, a11yBusAddress, startPortalBus, unmountUnder, // lane app-display-portal
  NOTIFY_SINK_FILE, notifySinkFacts, // lane app-display-notify-sink
};
