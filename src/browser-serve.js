'use strict';
/**
 * THE `browser-serve` OP TABLE + RUNNER — SHARED (node builtins + the PURE
 * model + browser-facts; the daemon bundles it). docs/design-agent-browser-v2
 * §3.6 row 3 / §7.3 / D5 (b): a profile browser on a PAIRED machine is
 * started, asked and stopped WHERE IT RUNS, by the very code the hub runs for
 * its own machine — `hostId` is a parameter of whoever picks the transport
 * (src/server/browser-access.js), and this file is what runs at the far end
 * of every rung: in-process for device #0, inside the agentd for a paired
 * device.
 *
 * THE MACHINE OWNS ITS DIRECTORY. The hub names a PROFILE ID; the machine
 * composes `~/.agent-browser/vs-bp-<id>` itself (0700, the CLI's own root so
 * `agent-browser profiles` lists it there too) and answers the path it used.
 * A hub can therefore never point a device at an arbitrary directory, and the
 * profile record on the hub carries `dir: null` for a remote profile — the
 * design's "a registry, not a copy" rule read across machines.
 *
 * THE CDP URL A MACHINE ANSWERS IS ITS OWN LOOPBACK (§6.1). It never listens
 * on a LAN: the hub reaches it through the daemon's mux (`tcpForward` of the
 * port this op reports), and rewrites host:port to its local forward.
 *
 * Every op answers a plain-JSON object with `ok` and, on failure, `code` +
 * `error` — never a throw across the wire (the daemon relays the object).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const B = require('./browser-profiles.js');
const F = require('./browser-facts.js');
const BB = require('./browser-builds.js'); // lane browser-admin 2a: this machine's Chrome builds + the ONE verdict
const { REAL_BINARY } = require('./browser-verbs.js'); // lane remote-profile-start: the CLI's name, spelled once (the steps are the USER's)

/** The closed op set — a caller cannot invent one (unknown ops on an old
 *  daemon hang; unknown ops here are refused by name). */
const BROWSER_SERVE_OPS = Object.freeze(['version', 'status', 'start', 'stop', 'cdp-url', 'builds', 'remove', 'end-daemon']); // lane browser-admin 2a: + builds (capability `browser-builds` — an older daemon is never asked); lane remote-profile-start: + remove (capability `browser-remove`)

/** ONE facts instance per PROCESS (the daemon keeps it in a module-level
 *  variable, never on a connection — a dial-out device reconnects on every
 *  link blip). `env` is the SANITISED base env (the hub hands agentEnv(); the
 *  daemon its own process.env, which never carried the hub's secrets). */
function install({ env = process.env, homeDir = os.homedir(), log = null, cmd = 'agent-browser', execFileImpl = undefined, displayProbe = null, platform = process.platform, fsx = null, socketDirBase = null } = {}) {
  const facts = F.createBrowserFacts({ env, cmd, ...(execFileImpl ? { execFileImpl } : {}) });
  // 主开发 r9426 (row B-ae3c) / r9635: the root decided at install; its folder looked at again at each start (src/socket-dir.js
  // lookSocketRoot, off the main loop) — every op reads the one held now
  // r13949 (round 310 point 1): decided by NAME at install (no fs call on the agent's main loop); the folder is judged by the first op's look
  const bs = { socket: machineSocketRoot({ env, homeDir, platform, base: socketDirBase, log, look: false }), log };
  const runtime = F.createBrowserRuntime({ env, cmd, log, ...(execFileImpl ? { execFileImpl } : {}), socketDir: () => (bs.socket && bs.socket.use) || null });
  // lane headless-fallback: the display probe runs HERE, where the browser runs (injectable for the gate)
  // lane remote-profile-start: the machine's platform + env + file reads (injectable: the gate's fake win32 / darwin machines)
  return Object.assign(bs, { facts, runtime, homeDir: String(homeDir), cmd, displayProbe: typeof displayProbe === 'function' ? displayProbe : () => F.probeDisplay({ env }), platform: String(platform), env, fsx: fsx || FSX });
}
/** 主开发 r9426 (row B-ae3c): THIS MACHINE's SOCKET ROOT, decided at install; its folder LOOKED AT AGAIN at each start (r9635:
 *  src/socket-dir.js lookSocketRoot, off the main loop and bounded, r9757) — gone: made again; no longer ours: refused by name, never kept.
 *  The hub's keeper decides its own by the SAME function (src/socket-dir.js decideSocketRoot: socketDirDecision by the keeper's
 *  longest names, and the one folder check). Set ONLY when this machine's own root ($XDG_RUNTIME_DIR/agent-browser, else $HOME/.agent-browser) would put
 *  a profile's socket past the driver's 103 bytes: otherwise every op hands the driver exactly the release's environment.
 *  → socketDirDecision's answer + `use` (the folder, verified) | `refused` (why it cannot be used: a start refuses by name, and the next start's look tries again). */
function machineSocketRoot({ env = process.env, homeDir = os.homedir(), platform = process.platform, base = null, log = null, look = true } = {}) {
  return require('./socket-dir.js').decideSocketRoot({ names: B.KEEPER_SOCKET_NAMES, env, homeDir, platform, base, look, warn: (t) => { try { if (log) (log.warn || log.log || log).call(log, `[browser-serve] ${t}`); } catch { /* a journal line only */ } } });
}
/** The look's options, ONE place: the gate's seams (`lookCheck`, `lookBoundMs`) and the journal's words. */
function lookOptsOf(bs) {
  return { ...(bs.lookCheck ? { check: bs.lookCheck } : {}), ...(bs.lookBoundMs ? { boundMs: bs.lookBoundMs } : {}), warn: (t) => { try { if (bs.log) (bs.log.warn || bs.log.log || bs.log).call(bs.log, `[browser-serve] ${t}`); } catch { /* a journal line only */ } } };
}
/** r13949 (round 310 point 1): THE FIRST LOOK — the folder decided by name at install is judged (its mode, its owner, the link check)
 *  by the SAME bounded look as every start (src/socket-dir.js lookSocketRoot: off the main loop, bounded, one check in flight a
 *  folder) before an op that is not a start uses it; ops that come together share the one look in flight. A start looks for
 *  itself (as before). A look refused or past its bound is never kept (r13952 (a)): the op that waited is refused by name, as a
 *  start is, and the next op looks again. Nothing to look at (not needed, does not fit, a folder held): nothing waits. */
function firstLook(bs) {
  const d = bs.socket;
  if (!d || !d.needed || d.fits === false || d.use) return null;
  if (!bs.firstLook) {
    const mine = require('./socket-dir.js').lookSocketRoot(d, lookOptsOf(bs)).then((x) => { if (!bs.socket || !bs.socket.use) bs.socket = x; }, () => { /* the look answers by name; nothing thrown */ }).finally(() => { if (bs.firstLook === mine) bs.firstLook = null; });
    bs.firstLook = mine;
  }
  return bs.firstLook;
}

/**
 * LANE HEADLESS-FALLBACK (2026-09-28) — the machine's half of "headed is a preference, the display is a fact". The
 * CLI here reads this machine's own ~/.agent-browser/config.json (nothing names another), so a launch whose window
 * this machine cannot draw (no desktop session / a pinned ozone platform it does not have) runs with the PLANNED
 * copy of that file (PURE browser-display.js), written at `planFileOf` and named on the launch AND on every later
 * op of the profile (a call whose view differs relaunches the browser — measured on 0.38.1); a launch that changes
 * nothing removes it, so its existence IS the view. The user's file is never written.
 */
const planFileOf = (bs, ns) => path.join(bs.homeDir, '.vibespace', 'browser-serve', ns + '.json');
function planEnvOf(bs, ns) {
  const f = planFileOf(bs, ns);
  try { return fs.statSync(f).isFile() ? { AGENT_BROWSER_CONFIG: f } : null; } catch { return null; }
}
async function planLaunch(bs, ns, headed, mode = 'auto') {
  const D = require('./browser-display.js');
  let user = {};
  try { const v = JSON.parse(fs.readFileSync(path.join(bs.homeDir, '.agent-browser', 'config.json'), 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) user = v; } catch { /* the CLI's own default */ }
  let display;
  try { display = await bs.displayProbe(); } catch (e) { display = D.displayVerdict({ env: {}, runtimeDir: null, entries: [] }); display.why = [`the display probe failed: ${e && e.message}`]; }
  // lane hooks-create H5: the hub sends the window preference AS STORED; an unset one is resolved against THIS machine's
  // display (no desktop + Xvfb + auto ⇒ the hidden-window rung) — the hub's own display never decides a paired machine's
  // (2.369.200: the rule's switch D.NO_DESKTOP_WINDOW_DEFAULT is OFF — an unset preference inherits, as in .199)
  const r = D.resolveHeaded({ setting: headed, display, mode });
  const byDefault = r.why === 'no-desktop';
  const wanted = D.wantedOf(user, { headedEnv: byDefault ? true : headed });
  const plan = D.launchPlan({ wanted, display, mode }); // `mode` = the hub's browser.noDisplayMode (an older hub sends none ⇒ auto)
  const fact = D.displayFact({ display, plan, wanted, at: Date.now(), mode, byDefault });
  const f = planFileOf(bs, ns);
  if (!plan.changed) { try { fs.unlinkSync(f); } catch { /* none */ } return { fact, env: { ...fact.env }, headed }; }
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tmp = f + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(D.applyPlan(user, plan), null, 2), { mode: 0o600 });
    fs.renameSync(tmp, f);
  } catch (e) { fact.why = [...(fact.why || []), `the planned config could not be written (${e && e.message})`]; return { fact, env: { ...fact.env }, headed: plan.headed }; }
  // the planned file carries `headed` itself — the launch names no HEADED of its own, so its view equals every later op's
  // (a hidden-window launch also clears a named display in its own env — fact.env — so the CLI starts its Xvfb)
  return { fact, env: { ...fact.env, AGENT_BROWSER_CONFIG: f }, headed: null };
}

/**
 * LANE BROWSER-ADMIN 2a — THE CHOSEN BUILD rides EVERY op of the profile's session (a call whose launch view differs
 * relaunches Chrome — measured on 0.38.1, the rule the hub's keeper keeps with `rec.launchEnv`): the start writes the
 * executable it was asked to run beside the planned config (`<ns>.build.json`, 0600) and every later op of that
 * namespace names it; a start with the default build removes it, so its existence IS the view. The machine resolves a
 * build BY VERSION in its OWN list (the hub never points a machine at a path it did not name itself — a `path` choice
 * is the user's own, judged here as a file).
 */
const buildFileOf = (bs, ns) => path.join(bs.homeDir, '.vibespace', 'browser-serve', ns + '.build.json');
function buildEnvOf(bs, ns) {
  try { const v = JSON.parse(fs.readFileSync(buildFileOf(bs, ns), 'utf8')); return v && typeof v.executablePath === 'string' && v.executablePath.startsWith('/') ? { AGENT_BROWSER_EXECUTABLE_PATH: v.executablePath } : null; } catch { return null; }
}
const viewEnvOf = (bs, ns) => { const a = planEnvOf(bs, ns), b = buildEnvOf(bs, ns); return a || b ? { ...(a || {}), ...(b || {}) } : null; };
/**
 * r15261 — THE IDLE TIME OF THE RUNNING DRIVER, named on an ask of it. The driver compares six options (src/browser-verbs.js
 * DRIVER_FINGERPRINT) and starts ITSELF again, its Chrome closed, when an ask's idle time is not the one it was started with, «none»
 * against a number included; the ask then answers well, with a new, empty browser's address. `cdp-url` named none and the hub asked it at
 * each of its starts. HEADED is not compared there: an ask that leaves it out takes the running driver's own (main.rs 1919-1929), so
 * nothing is named for it. Read from the driver's own environment, where that can be read: a driver that `cdp-url` of an older release
 * started again runs with none, and naming the hub's 0 to it would close its Chrome once more. Not readable (no /proc): the hub's value;
 * null = the hub knows of none there (or does not know this driver), none is named; an older hub says nothing: 0, a start's. → env pairs
 */
const IDLE_ENV = 'AGENT_BROWSER_IDLE_TIMEOUT_MS';
function idleEnvOf(pid, hubs) {
  const own = pid ? F.procEnvOf(pid, [IDLE_ENV]) : null;
  if (own) return typeof own[IDLE_ENV] === 'string' ? { [IDLE_ENV]: own[IDLE_ENV] } : {};
  return hubs === null ? {} : { [IDLE_ENV]: String(Math.max(0, Number(hubs) || 0)) };
}
/** The address of the browser that runs there, its driver asked under what it was started with (nothing is opened, nothing starts again)
 *  → {ok, url, port, idleMs: what was named, null for none} or the refusal by name (`silent`: no answer in the bound). */
async function addressOf(bs, { ns, dir }, pid, hubs) {
  const idle = idleEnvOf(pid, hubs), said = idle[IDLE_ENV];
  const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: { ...(viewEnvOf(bs, ns) || {}), ...idle } });
  if (!cdp.ok) return { ok: false, code: 'no_cdp', error: `no CDP url for ${ns}: ${(cdp.raw && (cdp.raw.stderr || cdp.raw.error)) || 'the browser is not running'}`, ...(cdp.raw && cdp.raw.killed ? { silent: true } : {}) };
  return { ok: true, url: cdp.url, port: B.cdpPortOf(cdp.url), idleMs: /^\d+$/.test(said || '') ? Number(said) : null };
}
function writeBuildView(bs, ns, executablePath) {
  const f = buildFileOf(bs, ns);
  if (!executablePath) { try { fs.unlinkSync(f); } catch { /* none */ } return; }
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  const tmp = f + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ executablePath }), { mode: 0o600 });
  fs.renameSync(tmp, f);
}

/** The profile's namespace + the directory THIS machine owns for it. */
function placeOf(bs, profileId) {
  const id = String(profileId || '');
  if (!B.isProfileId(id)) return { ok: false, code: 'bad-request', error: `browser-serve needs a profile id (bp-<8 hex>), got ${JSON.stringify(profileId)}` };
  return { ok: true, id, ns: B.sessionNameFor(id), dir: path.join(bs.homeDir, '.agent-browser', B.profileDirName(id)) };
}

/**
 * LANE REMOTE-PROFILE-START (design 014 lane 3b, part 1) — CAN A BROWSER RUN ON THIS MACHINE? Read HERE with file checks
 * only (never a launch, never a download): the agent-browser CLI (posix: the very resolver the runtime runs; win32: PATH ×
 * PATHEXT + npm's global bin — the exec bit means nothing there) and a Chrome it would find (its own downloads under
 * ~/.agent-browser/browsers, the system installs agent-browser 0.38.1 looks for — read from its binaries' strings — and
 * the Playwright / Puppeteer caches it also reads). `step` = the ONE thing to run on this machine, for ITS platform
 * (`browser_cli_missing` | `browser_missing`), or null. Never an installer: the user runs the step (the brief's rule).
 * A handle without the facts (an older fake) is never claimed missing.
 */
const FSX = Object.freeze({
  exists: (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } },
  list: (d) => { try { return fs.readdirSync(d); } catch { return null; } },
});
const envOf = (env, name) => { if (!env) return ''; if (env[name] != null) return String(env[name]); const k = Object.keys(env).find((x) => x.toLowerCase() === name.toLowerCase()); return k ? String(env[k]) : ''; }; // win32 names are case-blind (`Path`)
// the USER's one command per platform (shown on cookie routes only — an agent's answer carries the sentence, never the
// command: installing a program on the owner's machine is the user's act; §52b keeps the CLI's name out of literals)
const STEP_COMMANDS = Object.freeze({
  browser_cli_missing: Object.freeze({ win32: `npm install -g ${REAL_BINARY}; ${REAL_BINARY} install`, other: `npm install -g ${REAL_BINARY} && ${REAL_BINARY} install` }),
  browser_missing: Object.freeze({ win32: `${REAL_BINARY} install`, other: `${REAL_BINARY} install` }),
});
/** → {code, command, shell} — `shell` names where it is typed ('powershell' on Windows, 'sh' elsewhere). */
function stepFor(code, platform) { const c = STEP_COMMANDS[code]; if (!c) return null; const win = platform === 'win32'; return { code, command: win ? c.win32 : c.other, shell: win ? 'powershell' : 'sh' }; }
function cliFact(bs) {
  const plat = bs.platform || process.platform, fx = bs.fsx || FSX, env = bs.env || {};
  if (plat !== 'win32') {
    if (!bs.facts || typeof bs.facts.binPath !== 'function') return { found: true, path: null, known: false };
    const p = bs.facts.binPath();
    return { found: !!p, path: p || null, known: true };
  }
  const W = path.win32;
  const exts = (envOf(env, 'PATHEXT') || '.COM;.EXE;.BAT;.CMD').split(';').map((x) => x.trim()).filter(Boolean);
  const dirs = envOf(env, 'PATH').split(';').map((x) => x.trim()).filter(Boolean);
  const appData = envOf(env, 'APPDATA'); if (appData) dirs.push(W.join(appData, 'npm')); // npm's global bin, even when the agent's PATH lacks it
  for (const d of dirs) for (const x of exts) { const f = W.join(d, REAL_BINARY + x); if (fx.exists(f)) return { found: true, path: f, known: true }; }
  return { found: false, path: null, known: true };
}
function browserFact(bs) {
  const plat = bs.platform || process.platform, fx = bs.fsx || FSX, env = bs.env || {}, home = bs.homeDir;
  const P = plat === 'win32' ? path.win32 : path.posix;
  const downloads = path.join(home, '.agent-browser', 'browsers'); // the machine's own path module (placeOf's)
  if ((fx.list(downloads) || []).some((n) => BB.BUILD_DIR_RE.test(n))) return { found: true, kind: 'downloaded', path: downloads };
  const cands = [];
  const lad = envOf(env, 'LOCALAPPDATA');
  if (plat === 'win32') {
    for (const base of [envOf(env, 'ProgramFiles') || 'C:\\Program Files', envOf(env, 'ProgramFiles(x86)') || 'C:\\Program Files (x86)', lad].filter(Boolean)) cands.push(P.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'), P.join(base, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
  } else if (plat === 'darwin') {
    for (const app of ['Google Chrome', 'Google Chrome Canary', 'Chromium', 'Brave Browser']) cands.push(`/Applications/${app}.app/Contents/MacOS/${app}`);
  } else {
    for (const d of envOf(env, 'PATH').split(':').filter(Boolean)) for (const n of ['google-chrome', 'google-chrome-stable', 'google-chrome-unstable', 'chromium', 'chromium-browser', 'brave-browser', 'brave-browser-stable']) cands.push(P.join(d, n));
  }
  for (const c of cands) if (fx.exists(c)) return { found: true, kind: 'system', path: c };
  const pw = envOf(env, 'PLAYWRIGHT_BROWSERS_PATH') || (plat === 'win32' ? (lad ? P.join(lad, 'ms-playwright') : '') : plat === 'darwin' ? P.join(home, 'Library', 'Caches', 'ms-playwright') : P.join(home, '.cache', 'ms-playwright'));
  if (pw && (fx.list(pw) || []).some((n) => /^chromium/.test(n))) return { found: true, kind: 'playwright', path: pw };
  const pp = envOf(env, 'PUPPETEER_CACHE_DIR') ? P.join(envOf(env, 'PUPPETEER_CACHE_DIR'), 'chrome') : P.join(home, '.cache', 'puppeteer', 'chrome');
  if ((fx.list(pp) || []).length) return { found: true, kind: 'puppeteer', path: pp };
  return { found: false, kind: null, path: null };
}
/** → {platform, cli, browser, step} (the `builds` op's `ready`; the New profile dialog's machine row reads it). */
function machineReady(bs) {
  const plat = bs.platform || process.platform;
  const cli = cliFact(bs), browser = browserFact(bs);
  return { platform: plat, cli: { found: cli.found, path: cli.path }, browser, step: !cli.found ? stepFor('browser_cli_missing', plat) : !browser.found ? stepFor('browser_missing', plat) : null };
}

const STOP_GRACE_MS = 8000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** r15305: an ask of the driver that ran out its bound — silence, never «nothing runs». */
const noAnswer = (i) => !!(i && i.raw && i.raw.killed);
const RESTART_IT = 'the user presses Restart on its row (the Agent browser panel), which closes that browser and starts a new one';

/**
 * Run ONE op. `bs` is install()'s handle. Shapes:
 *   version                 → {ok, version|null, floor}
 *   status  {profileId}     → {ok, active, pid, starttime, socketDir, version, dir, daemon, unread?}   (lane daemon-orphan-end: `daemon` =
 *                             {pid, starttime, startedAt, chrome} — the census facts the hub's keeper judges; r15305: `unread` = the
 *                             browser tool did not answer, so `active: false` says nothing)
 *   end-daemon {profileId, pid, starttime} → {ok, result, xvfb}   (lane daemon-orphan-end, capability `browser-end-daemon`:
 *                             ONLY that profile's daemon, by pid + starttime, only with no Chrome under it; its Xvfb with it)
 *   start   {profileId, idleMs?, headed?, noDisplayMode?} → {ok, pid, starttime, socketDir, cdpUrl, cdpPort, dir, active, display}
 *           {…, runsIdle?}  → {ok, joined: true, idleMs, …} for a browser that runs there already (r15288 (3)): `runsIdle` = the idle time
 *                             the hub knows its driver runs with (null: none), used as `cdp-url` uses its idleMs
 *   stop    {profileId}     → {ok, closed, left|null}   + (B-e799, capability `browser-stop-facts`) the STRUCTURED outcome the hub
 *                             reads, never `left`'s words: {outcome: stopped|survived|not_running|not_ours|failed, daemon: {pid,
 *                             starttime}|null, survivors: [{pid, starttime}], holder: {pid, starttime}|null}
 *   cdp-url {profileId, idleMs?} → {ok, url, port, idleMs}   (r15261: under the running driver's own idle time — idleEnvOf; the asked
 *                             idleMs = the hub's, only where the driver's own cannot be read; the answered one = what this ask
 *                             named, null for none: the hub keeps it for its next start)
 *   builds                  → {ok, listing, ready}   (lane browser-admin 2a: this machine's Chrome builds — browser-builds.js;
 *                             lane remote-profile-start: `ready` = machineReady, can a browser run here at all)
 *   remove  {profileId}     → {ok, removed, dir, views}   (lane remote-profile-start: the profile's OWN folder, composed here)
 *   start   {…, browser?}  — the chosen build ({kind:'build', version} | {kind:'path', path}), judged on this machine
 */
async function runBrowserServeOp(bs, action, params = {}) {
  const op = String(action || '');
  if (!BROWSER_SERVE_OPS.includes(op)) return { ok: false, code: 'bad-request', error: `unknown browser-serve op ${JSON.stringify(op)} — one of ${BROWSER_SERVE_OPS.join(', ')}` };
  const p = params && typeof params === 'object' ? params : {};
  if (op === 'version') {
    const v = await bs.facts.probeVersion();
    return { ok: true, version: v, floor: B.floorVerdict(v, B.FLOOR_VERSION), cmd: bs.cmd };
  }
  // lane browser-admin 2a: THIS machine's Chrome builds (never a profile's — the list is the machine's)
  if (op === 'builds') return { ok: true, listing: BB.buildsView(BB.listBuilds({ homeDir: bs.homeDir })), ready: machineReady(bs) };
  const place = placeOf(bs, p.profileId);
  if (!place.ok) return place;
  // r13949 / r13952 (a): the folder judged before an op uses it (a start looks for itself); a first look refused or past its bound
  // refuses the op by name, as a start is refused — never an op run with no folder on a home that needs one
  if (op !== 'start') { const fl = firstLook(bs); if (fl) await fl; if (bs.socket && bs.socket.needed && bs.socket.fits !== false && !bs.socket.use) return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(bs.socket, bs.socket.refused) }; }
  const { ns, dir } = place;
  if (op === 'status') {
    const info = await bs.runtime.info(ns, { dir });
    const starttime = info.pid ? F.procStart(info.pid) : null;
    return { ok: true, active: !!info.active, pid: info.pid, starttime, socketDir: info.socketDir, version: info.version, dir, exists: dirExists(dir), daemon: info.pid ? await daemonFactsOf(info.pid) : null, ...(info.ok === false ? { unread: true } : {}) };   // r15305: an ask its browser tool did not answer says so — «active: false» alone reads as «nothing runs»
  }
  if (op === 'end-daemon') {
    const info = await bs.runtime.info(ns, { dir });
    const pid = Number(p.pid);
    if (!info.pid || info.pid !== pid || F.procStart(pid) == null || F.procStart(pid) !== p.starttime) return { ok: false, code: 'not_that_daemon', error: `pid ${p.pid} is not ${ns}'s daemon here (now ${info.pid || 'none'}) — left alone` };
    const d = await daemonFactsOf(pid);
    if (!d) return { ok: false, code: 'not_a_daemon', error: `pid ${pid} is not a browser daemon here — left alone` };
    if (d.chrome) return { ok: false, code: 'has_browser', error: `${ns}'s daemon pid ${pid} has a browser — left running` };
    const result = await endByIdentity(pid, p.starttime);
    const xvfb = []; for (const x of d.xvfb || []) if (x.starttime != null) xvfb.push({ pid: x.pid, result: await endByIdentity(x.pid, x.starttime) });
    return { ok: true, result, xvfb };
  }
  if (op === 'start') {
    // lane remote-profile-start: no CLI here ⇒ refused BY NAME with the one step, before anything is created on this machine
    { const cli = cliFact(bs); if (!cli.found) { const step = stepFor('browser_cli_missing', bs.platform || process.platform); return { ok: false, code: 'browser_cli_missing', error: 'no browser can start on this machine: the browser tool VibeSpace runs is not installed here — the user installs it once on this machine (the Agent browser panel names the one command)', step }; } }
    // 主开发 r9966 (i): A LOOK THE TEMP FOLDER DID NOT ANSWER NEVER REPLACES THE HELD ROOT — the browsers running under it keep it (their Stop,
    // status and address still reach them); this start is refused by name, and the next start looks again. A refusal of the other kinds
    // (planted, another user's, unwritable) does replace it: that folder is gone or not ours, and the sockets went with it
    if (bs.socket && bs.socket.needed) { const looked = await require('./socket-dir.js').lookSocketRoot(bs.socket, lookOptsOf(bs)); if (looked.refusedKind === 'unanswered') return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(looked, looked.refused) }; bs.socket = looked; }   // 主开发 r9635: the look at each start, off the main loop (gone: made again; no longer ours: refused by name, never kept)
    if (bs.socket && bs.socket.needed && !bs.socket.use) return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(bs.socket, bs.socket.refused) };   // B-ae3c: no root fits — by name, before anything is created here
    // r15288 (3): A BROWSER THAT RUNS HERE IS JOINED AS IT STANDS. The hub's record may read «stopped» over one that runs (this machine was
    // silent at a start of VibeSpace, or a start's answer came too late); `open` would put an empty page over the person's active tab, and
    // the launch view of now need not be the one it was started with. So nothing is opened, judged or written, its address is read. «Runs» =
    // its driver AND a Chrome under it: a driver alone (its window closed, a start that failed) is launched into as before. Where the
    // process table does not name the driver (a Mac) its answer decides: an address ⇒ joined, a refusal ⇒ launched into, silence ⇒ refused
    // r15305: a driver that did not say whether it runs in the bound (a page's dialog can hold it) is refused by name, never read as «nothing
    // runs»; the join's ask is under the idle time the hub knows of THAT driver (`runsIdle`; an older hub sends none: the start's own); the
    // answer names the driver that runs AFTER the ask, which may have started it again
    const on = await bs.runtime.info(ns, { dir });
    if (noAnswer(on)) return { ok: false, code: 'browser_unread', error: `whether a browser runs on this profile could not be read on its machine — no page was opened; ask again in a moment, or ${RESTART_IT}` };
    const held = on.active && on.pid ? await daemonFactsOf(on.pid) : null;
    if (on.active && (!held || held.chrome)) {
      const { silent, ...a } = await addressOf(bs, place, on.pid, p.runsIdle === undefined ? p.idleMs : p.runsIdle);
      if (a.ok) {
        const after = await bs.runtime.info(ns, { dir }), runs = after.active ? after : on;
        return { ok: true, active: true, joined: true, pid: runs.pid, starttime: runs.pid ? F.procStart(runs.pid) : null, socketDir: runs.socketDir, version: runs.version, cdpUrl: a.url, cdpPort: a.port, idleMs: a.idleMs, dir };
      }
      if (held || silent) return { ...a, error: `its browser runs on this machine and did not state its address — no page was opened; ${RESTART_IT} (${a.error})` };   // r15335: the way out before the driver's words, which can be long: the hub cuts the whole at 600
    }
    try { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } catch (e) { return { ok: false, code: 'dir_unwritable', error: `cannot create the profile directory ${dir}: ${e.message}` }; }
    const headed = p.headed === true || p.headed === 'yes' ? true : (p.headed === false || p.headed === 'no' ? false : null);
    // lane headless-fallback: this machine's display, now — the launch runs with the plan and answers the fact
    const plan = await planLaunch(bs, ns, headed, p.noDisplayMode === 'headless' ? 'headless' : 'auto');
    // lane browser-admin 2a: the chosen build, judged HERE (this machine's list / file) — gone ⇒ refused by name, never
    // a silent fall back; the hub already decided it is the user's choice
    let buildEnv = {};
    const choice = BB.normalizeBrowserChoice(p.browser);
    if (p.browser != null && !choice) return { ok: false, code: 'browser_choice_invalid', error: 'the start named a browser build that is not one' };
    if (choice && choice.kind !== 'default') {
      const bv = BB.browserChoiceVerdict({ choice, by: 'user', builds: choice.kind === 'build' ? BB.listBuilds({ homeDir: bs.homeDir }) : null, pathFact: choice.kind === 'path' ? BB.fileFact(choice.path) : null, machine: os.hostname() });
      if (!bv.ok) return { ok: false, code: bv.code === 'browser_build_not_executable' ? 'browser_build_missing' : bv.code, error: bv.error, display: plan.fact };
      buildEnv = { AGENT_BROWSER_EXECUTABLE_PATH: bv.executablePath };
    }
    try { writeBuildView(bs, ns, buildEnv.AGENT_BROWSER_EXECUTABLE_PATH || null); } catch (e) { return { ok: false, code: 'launch_failed', error: `the launch view could not be written (${e && e.message})`, display: plan.fact }; }
    const r = await bs.runtime.launch(ns, { dir, idleMs: Number(p.idleMs) || 0, headed: plan.headed, extraEnv: { ...plan.env, ...buildEnv } });
    // lane remote-profile-start: the CLI's OWN verdict that it found no Chrome (never guessed from a list) ⇒ by name, with the step
    if (!r.ok && /No Chrome binary found/i.test([r.stderr, r.error, r.stdout].filter(Boolean).join('\n'))) { const step = stepFor('browser_missing', bs.platform || process.platform); return { ok: false, code: 'browser_missing', error: 'no browser can start on this machine: there is no Chrome here for it to run — the user installs one once on this machine (the Agent browser panel names the one command)', step, display: plan.fact }; }
    // 主开发 r9527 (WAY A): `error` keeps today's words (every reply an agent reads); `said` = the driver's OWN words in record 3281's order
    // (its JSON reply first) — the hub keeps them in the record's lastError (the owner's row and an agent's status read it, r9767), as it does
    // for a start on the hub. r13949 (round 310 point 3): ONE MASKING for both fields — `error`'s words pass the same sign-in mask as `said`'s,
    // never a person's sign-in raw beside the masked one
    if (!r.ok) return { ok: false, code: 'launch_failed', error: `the browser did not start: ${B.maskSignIns((r.stderr || r.error || r.stdout || '').trim()).slice(0, 300)}`, said: B.driverFailText(r).text, display: plan.fact };
    const info = await bs.runtime.info(ns, { dir });
    if (!info.active) return { ok: false, code: 'launch_failed', error: 'the daemon did not report itself active after open', display: plan.fact };
    // …and this op's own cdp-url asks under the LAUNCH's view (the planned file, its idle, its HEADED) — another idle time, or a
    // HEADED of another value, closes the browser and opens a new one (measured by the keeper's lane H; this op asked with none before)
    const view = { ...(viewEnvOf(bs, ns) || {}), AGENT_BROWSER_IDLE_TIMEOUT_MS: String(Math.max(0, Number(p.idleMs) || 0)), ...(plan.headed === true ? { AGENT_BROWSER_HEADED: '1' } : plan.headed === false ? { AGENT_BROWSER_HEADED: '0' } : {}) };
    const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: view });
    const cdpUrl = cdp.ok ? cdp.url : null;
    return { ok: true, active: true, pid: info.pid, starttime: info.pid ? F.procStart(info.pid) : null, socketDir: info.socketDir, version: info.version, cdpUrl, cdpPort: cdpUrl ? B.cdpPortOf(cdpUrl) : null, dir, display: plan.fact };
  }
  if (op === 'cdp-url') return addressOf(bs, place, (await bs.runtime.info(ns, { dir })).pid, p.idleMs);   // `info` starts nothing
  // lane remote-profile-start: REMOVE — the profile's OWN folder (placeOf composed it from the id; the hub never names a
  // path) and its two launch views; a running browser is refused (its folder is in use), a link / file there is LEFT and
  // said; a link is never followed (lstat) — nothing outside ~/.agent-browser/vs-bp-<id> is touched
  if (op === 'remove') {
    const st = await bs.runtime.info(ns, { dir });
    if (noAnswer(st)) return { ok: false, code: 'browser_unread', error: `whether its browser runs here could not be read (${ns}): the browser tool gave no answer in time — its folder ${dir} was left`, dir };   // r15384 (2) b: silence is never «nothing runs» — the folder may be a running browser's own
    if (st && st.active) return { ok: false, code: 'running', error: `its browser is running here (${ns}) — stop it first; its folder ${dir} was left`, dir };
    let lst = null; try { lst = fs.lstatSync(dir); } catch { lst = null; }
    if (lst && !lst.isDirectory()) return { ok: false, code: 'not_a_folder', error: `${dir} is ${lst.isSymbolicLink() ? 'a link' : 'not a folder'} — left as it is`, dir };
    // r15331 (3): OFF THE AGENT's LOOP — a profile is hundreds of MB in thousands of files, and this one process serves every terminal of its
    // machine. Nothing is asked of this folder by THIS hub meanwhile: it takes the profile's record away before it asks (removeOnMachine's callers)
    if (lst) { try { await fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 2 }); } catch (e) { return { ok: false, code: 'remove_failed', error: `could not delete ${dir}: ${e && e.message}`, dir }; } }
    let views = 0; for (const f of [planFileOf(bs, ns), buildFileOf(bs, ns)]) { try { fs.unlinkSync(f); views++; } catch { /* none */ } }
    return { ok: true, removed: !!lst, dir, views };
  }
  // stop: the CLI's own `close --all` first (it owns the daemon and chromium);
  // a pid that survives the grace is reported, never signalled by THIS op —
  // the hub's keeper decides what to do with a machine's stray process.
  const before = await bs.runtime.info(ns, { dir });
  const daemon = before && Number.isInteger(before.pid) ? { pid: before.pid, starttime: F.procStart(before.pid) } : null;
  const r = await bs.runtime.closeAll(ns, { dir, extraEnv: viewEnvOf(bs, ns) });
  let left = null;
  if (before.pid) {
    const until = Date.now() + (Number.isInteger(bs.stopGraceMs) && bs.stopGraceMs >= 0 ? bs.stopGraceMs : STOP_GRACE_MS);   // B-e799: a suite's stand-in machine may shorten the grace; a machine's install() never sets it
    while (Date.now() < until && F.pidAlive(before.pid)) await sleep(100);
    if (F.pidAlive(before.pid)) left = `daemon pid ${before.pid} is still alive after close --all`;
  }
  return { ok: !!r.ok || !(before.active || noAnswer(before)), closed: before.active ? 1 : 0, left, ...(p.facts === true ? stopFactsOf({ before, daemon, closed: r, daemonAlive: !!left, lockFacts: lockFactsOf(bs, dir), dir, mark: place.id, hostname: typeof bs.hostname === 'string' ? bs.hostname : os.hostname() }) : {}),   /* B-e799 round wvdrkjdvx (4): the fields ONLY when asked — a person's stop keeps its road; the lock read AFTER the grace on every branch (2) */ ...(r.ok ? {} : { code: 'stop_failed', error: (r.stderr || r.error || '').trim().slice(0, 300) || 'close --all failed' }) };
}
/** B-e799 (capability `browser-stop-facts`): THE STRUCTURED OUTCOME of a stop on this machine — the hub's keeper reads these fields,
 *  never `left`'s words (piece 6's round: «freed» was read out of leftover text). A pid that survives is REPORTED, never signalled here.
 *  Round wvdrkjdvx (1): WHO HOLDS THE PROFILE'S FOLDER is judged by the module that owns that rule — browser-profiles
 *  profileLockVerdict (the keeper's launch mark, or the browser CLI's own `--remote-debugging-port=0` on a folder VibeSpace minted;
 *  the real driver scrubs every AGENT_BROWSER_* from its Chrome, so the holder's environment is no witness). (2) The lock is read
 *  AFTER the grace, on every branch: a daemon that ended while its Chrome still holds the folder is not «stopped». PURE.
 *   stopped      our daemon ran and is gone, and nothing of ours holds the folder
 *   survived     our daemon is alive after the grace, or OUR OWN Chrome (the verdict's own-orphan) still holds the folder — named
 *   not_running  nothing of ours ran (free, a stale lock, a recycled pid); `daemonEnded` when an idle daemon without a browser ended
 *   not_ours     nothing of ours ran, and a holder the verdict calls foreign holds the folder — `user: true` ONLY for a browser
 *                VibeSpace did not start (no launch mark of ours); its why is the verdict's
 *   failed       close --all failed and our daemon is still alive */
function stopFactsOf({ before, daemon, closed, daemonAlive = false, lockFacts = null, dir = '', mark = null, hostname = '' }) {
  const lf = lockFacts || {};
  const v = B.profileLockVerdict({ lock: lf.lock || null, holder: lf.holder || null, hostname, dir, minted: true, recorded: null, mark, preMarkAllowed: true, launchHosts: [] });
  const hh = lf.holder && lf.holder.alive && Number.isInteger(lf.holder.pid) ? { pid: lf.holder.pid, starttime: Number.isInteger(lf.holder.starttime) ? lf.holder.starttime : null } : null;
  const ownHolder = v.kind === 'own-orphan' && hh ? hh : null;
  const ran = !!(before && before.active);
  if (daemonAlive) return { outcome: !closed || closed.ok ? 'survived' : 'failed', daemon, survivors: [daemon, ...(ownHolder && (!daemon || ownHolder.pid !== daemon.pid) ? [ownHolder] : [])].filter(Boolean), holder: null };
  if (ownHolder) return { outcome: 'survived', daemon, survivors: [ownHolder], holder: null };
  if (!ran && v.kind === 'foreign' && hh) return { outcome: 'not_ours', daemon, survivors: [], holder: { ...hh, user: v.user === true, why: String(v.why || '').slice(0, 240) } };
  if (ran) return { outcome: 'stopped', daemon, survivors: [], holder: null };
  return { outcome: 'not_running', daemon, survivors: [], holder: null, ...(daemon ? { daemonEnded: true } : {}) };
}
/** The profile folder's lock facts ({lock, holder}) — read through the facts module (a stand-in machine may inject `bs.lockFactsOf`). Never throws. */
function lockFactsOf(bs, dir) { try { return typeof bs.lockFactsOf === 'function' ? bs.lockFactsOf(dir) : F.lockHolderFacts(dir); } catch { return null; } }
/** lane daemon-orphan-end: one daemon's census facts (browser-orphans over this machine's process table). */
async function daemonFactsOf(pid) {
  const d = require('./browser-orphans.js').daemonsFromRows(await F.daemonRows()).find((x) => x.pid === pid);
  return d ? { pid: d.pid, starttime: d.starttime, startedAt: d.startedAt, chrome: d.chrome.length > 0, xvfb: d.xvfb } : null;
}
/** SIGTERM, then SIGKILL after 5 s — each only while pid + starttime still name the process. */
async function endByIdentity(pid, starttime) {
  const same = () => F.pidAlive(pid) && F.procStart(pid) === starttime;
  if (!F.pidAlive(pid)) return 'gone';
  if (!same()) return 'unproven';
  try { process.kill(pid, 'SIGTERM'); } catch { /* gone */ }
  for (let i = 0; i < 50 && same(); i++) await sleep(100);
  if (same()) { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } for (let i = 0; i < 10 && same(); i++) await sleep(50); }
  return same() ? 'survived' : 'ended';
}
function dirExists(d) { try { return fs.statSync(d).isDirectory(); } catch { return false; } }

module.exports = { machineSocketRoot, BROWSER_SERVE_OPS, install, runBrowserServeOp, placeOf, STOP_GRACE_MS, stopFactsOf, planFileOf, buildFileOf, machineReady, stepFor, STEP_COMMANDS };
