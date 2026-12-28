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
const { REAL_BINARY, WEBMCP_UNKNOWN, webmcpPairsFor } = require('./browser-verbs.js'); // lane remote-profile-start: the CLI's name, spelled once (the steps are the USER's); row B-4112: the WebMCP rule, the hub's own
const { writeDurable } = require('./agentd/durable-file.js');   // row B-456e: the owner's record takes its name only after ONE sync (the device's one door)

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
  let user = {}, unread = null;   // no file = the CLI's own default; a file that does not read, or is not an object, names nobody knows what
  try { const v = JSON.parse(fs.readFileSync(path.join(bs.homeDir, '.agent-browser', 'config.json'), 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) user = v; else unread = WEBMCP_UNKNOWN; } catch (e) { if (!e || e.code !== 'ENOENT') unread = WEBMCP_UNKNOWN; }
  const webmcp = webmcpPairsFor({ configs: [user], named: unread });   // row B-4112: what a browser STARTED now gets — from this one read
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
  if (!plan.changed) { try { fs.unlinkSync(f); } catch { /* none */ } return { fact, env: { ...fact.env }, headed, webmcp }; }
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tmp = f + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(D.applyPlan(user, plan), null, 2), { mode: 0o600 });
    fs.renameSync(tmp, f);
  } catch (e) { fact.why = [...(fact.why || []), `the planned config could not be written (${e && e.message})`]; return { fact, env: { ...fact.env }, headed: plan.headed, webmcp }; }
  // the planned file carries `headed` itself — the launch names no HEADED of its own, so its view equals every later op's
  // (a hidden-window launch also clears a named display in its own env — fact.env — so the CLI starts its Xvfb)
  return { fact, env: { ...fact.env, AGENT_BROWSER_CONFIG: f }, headed: null, webmcp };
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
const viewEnvOf = (bs, ns) => { const v = { ...planEnvOf(bs, ns), ...buildEnvOf(bs, ns), ...webmcpEnvOf(bs, ns) }; return Object.keys(v).length ? v : null; };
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
/** One small view file beside the planned config (0600), named by its own `fileOf`; `value` null: taken away. */
function writeView(fileOf, bs, ns, value) {
  const f = fileOf(bs, ns);
  if (!value) { try { fs.unlinkSync(f); } catch { /* none */ } return; }
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  const tmp = f + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value), { mode: 0o600 });
  fs.renameSync(tmp, f);
}

/**
 * ROW B-4112, THE MACHINE'S HALF (主开发 r15181) — THE DRIVER'S WebMCP TESTING INTERFACE IS OFF HERE TOO, by the hub's own rule
 * (src/browser-verbs.js webmcpPairsFor, PURE: its text says what it reads and what the pair removes), over THIS machine's own
 * ~/.agent-browser/config.json: a config that names the feature, or does not read, gets no pair. THE LAUNCH DECIDES, ONCE: the driver
 * counts the switch in a browser's launch identity, so a pair laid on a browser that was started without it closes that browser and
 * starts it again (src/server/browser-keeper.js, the vendor's lines there). So only a start where NO browser runs follows the config, and
 * `<ns>.webmcp.json` (0600) then names THE PROCESS the pair was laid on, {pid, starttime}: a later address ask and the Stop carry it while
 * that very process stands. NOT «its existence IS the view», as the build's is: an agent older than this row, on the same home or after a
 * roll-back, starts browsers with no pair and never touches this file. A browser that runs at the agent's update keeps its view until it
 * is started again; so does one whose config names the feature since. THE LIMITS: a driver's process that outlives its browser (the person
 * closed the window) keeps the environment it was spawned with, and the next browser starts in it — what the config says since counts after
 * a Stop; a machine that keeps no process starts (a Mac, Windows) gets no file, its later calls carry nothing, and a driver's process that
 * stands there counts as a browser; an older agent that starts the SAME driver process's browser again is not seen.
 */
const webmcpFileOf = (bs, ns) => path.join(bs.homeDir, '.vibespace', 'browser-serve', ns + '.webmcp.json');
function webmcpEnvOf(bs, ns) {
  let s = null; try { s = JSON.parse(fs.readFileSync(webmcpFileOf(bs, ns), 'utf8')); } catch { return {}; }
  return s && F.pidAlive(s.pid) && F.sameProcess(s.pid, s.starttime) ? webmcpPairsFor() : {};
}

/** The profile's namespace + the directory THIS machine owns for it. */
function placeOf(bs, profileId) {
  const id = String(profileId || '');
  if (!B.isProfileId(id)) return { ok: false, code: 'bad-request', error: `browser-serve needs a profile id (bp-<8 hex>), got ${JSON.stringify(profileId)}` };
  return { ok: true, id, ns: B.sessionNameFor(id), dir: path.join(bs.homeDir, '.agent-browser', B.profileDirName(id)) };
}

/**
 * ROW B-456e, THE MACHINE'S HALF (主开发 r15164) — WHOSE A PROFILE IS, kept WHERE ITS FOLDER IS. Two VibeSpaces hold one profile id only
 * when one's data folder is a copy of the other's; both then reach the same folder here. The profile's folder carries one small file
 * naming the hub that started it (`.vibespace-owner`, 0600: {hub, at, name}) — INSIDE the folder, so it goes with it at Delete and
 * two agents of one home read the same one. A start, a stop, an address, a daemon's end and a removal NAME the hub that asks
 * (`params.hub`, the hub's own id); each is refused by name for any other, before anything is made, launched, closed or deleted:
 *   no file       a start takes the folder for the hub that asks and SAYS so (`owner.claimed`: 'new', or 'old' for a folder that was there
 *                 already). A browser that ALREADY RUNS there is joined, closed or handed out only to the hub whose own record names its
 *                 daemon (`params.daemon` = {pid, starttime}) — and the record is written then, 'old'; any other hub that names itself:
 *                 `owner_unknown`. Whether one runs could not be read: `browser_unread`, never taken for «nothing runs» (a Delete too).
 *                 «Runs» = its driver's process AND a Chrome under it: the driver's process alone stands after a start that failed
 *   mine          as before; a start writes the time again
 *   another's     `another_hub`
 *   not readable  `owner_unreadable` — never read as «no file»
 *   no hub named  (a VibeSpace older than this record) with no file, or where the folder cannot be looked into: as before; WITH a file:
 *                 `hub_unnamed` — it cannot say it is the owner
 * ONE VIBESPACE AT A TIME: an owned op holds the profile's TURN for as long as it runs; another hub's op in that time is refused
 * `profile_busy` — never queued, so nothing starts after its asker gave up — and a press and a removal run ALONE: the same hub's other ops
 * are refused too, and a status answered meanwhile says `moving` (r15851: the removal is awaited, r15331). (One agent runs per home: its state
 * folder's lock.) A turn ends with its op: a tool that never ends keeps the others out, by name, until the agent starts again. The owner
 * is still read again right before a close, a removal and a start's answer: a belt for an agent on another state folder of the same home (a
 * daemon's end needs none: it ends one number with its start, and never one that has a browser).
 * THE PERSON'S PRESS (`take`, on a start only; the hub sends it from the owner's cookie door): it carries what the person was SHOWN —
 * `{owner: <hub id> | 'none' | 'unreadable', browser: {pid, starttime} | null}`. Another owner or another browser now ⇒ `owner_changed`,
 * nothing done, the facts of now beside it (`owner`, `browser`). A running browser is closed FIRST by this machine's own stop, and the
 * folder's lock is waited for; a browser that does not go keeps its owner (`running`). Only then is the new owner written, and the
 * browser started. An answer that fails AFTER the close says that the browser was closed.
 * A PLAIN START THAT FAILS TAKES NOTHING: the owner is written last before the launch (the build is judged first), and taken away again
 * when no browser came up. After a press the record stands: the person said where the profile is used. A folder THAT VERY START MADE keeps
 * one word in the file's place, `{made: <hub id>, at}`: no owner (any VibeSpace's start goes on as on a folder without a record, and takes
 * the word's place), but the hub that made it reads `owner.made` and knows the folder for its own — a known copy asks before every start,
 * and would else be locked out of its own new profile by its own first start. THE WORD COUNTS IN A FOLDER THAT HOLDS NOTHING ELSE
 * (`bareFolder`): one a browser ever wrote in may hold another's sign-ins, whichever road put that browser there (a VibeSpace that names
 * no hub, an agent from before this record). It stays when another start fails there too.
 * NO SEAL (r15164 (1)): the id alone. THE LIMITS: a copy put back on ANOTHER computer keeps the id (src/hub-mark.js takes it for a move),
 * and this machine cannot tell the two apart; a folder with no record and nothing running says nothing of whose it is — a Delete there
 * answers as before (the hub's own half keeps a known copy from asking). A guard against a slip, not an attack.
 * `name` = the owner's computer name, for a person's sentence only: bounded, answered as a field, never in a message or a journal line.
 */
const OWNER_FILE = '.vibespace-owner';
const OWNER_MAX = 4096;          // a larger file is not this record
const OWNER_NAME_MAX = 64;
const OWNED_OPS = Object.freeze(['start', 'stop', 'cdp-url', 'end-daemon', 'remove']);
const ownerFileOf = (dir) => path.join(dir, OWNER_FILE);
/** A computer's name as a person reads it: no control or direction character, one line, bounded; '' ⇒ null. PURE. */
function ownerNameOf(v) {
  const s = typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
  return s ? Array.from(s).slice(0, OWNER_NAME_MAX).join('') : null;
}
/** Does the folder hold that file alone? Asked where the word of a failed start is read or left: nothing else there = no browser ever
 *  wrote in it. A folder that cannot be listed is not one (the person's press is the way then). Never throws. */
function bareFolder(dir) { try { return fs.readdirSync(dir).every((n) => n === OWNER_FILE); } catch { return false; } }
/** Whose the profile in `dir` is → {state: 'none', made?: <the hub whose own start made the folder, and no browser came up>} | {state: 'named', hub, at, name} | {state: 'unreadable', why, unseen?}. `unseen`: the look
 *  itself failed (EACCES, EIO, ESTALE …), so whether a record stands there is not known. Never throws. */
function ownerOf(dir) {
  let seen = false;
  try {
    const f = ownerFileOf(dir), st = fs.lstatSync(f); seen = true;
    if (!st.isFile() || st.size > OWNER_MAX) return { state: 'unreadable', why: 'it is not a small file' };
    const v = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (v && typeof v === 'object' && v.hub === undefined && B.HUB_SWITCH_ID_RE.test(String(v.made))) return { state: 'none', ...(bareFolder(dir) ? { made: String(v.made) } : {}) };   // no owner: the word of a start that failed on a folder it had made
    if (!v || typeof v !== 'object' || !B.HUB_SWITCH_ID_RE.test(String(v.hub))) return { state: 'unreadable', why: 'it names no VibeSpace' };
    return { state: 'named', hub: String(v.hub), at: Number.isFinite(v.at) ? v.at : null, name: ownerNameOf(v.name) };
  } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? { state: 'none' } : { state: 'unreadable', why: String((e && e.code) || 'its text is not whole'), ...(seen ? {} : { unseen: true }) }; }
}
const ownerKey = (o) => (o.state === 'named' ? o.hub : o.state);
/** What the asking hub is answered: `id` is what a press sends back, `at` the owner's last start, `name` for the sentence, `made` (true
 *  only) = no owner, and this hub's own start made the folder. PURE. */
function ownerView(o, hub) { return { state: o.state === 'named' ? (o.hub === hub ? 'mine' : 'another') : o.state, id: ownerKey(o), at: o.at || null, name: o.name || null, ...(o.made && o.made === hub ? { made: true } : {}) }; }
// the press exists in every VibeSpace that names itself (the two came together): the sentence never sends an older one to it
const PRESS = 'the person can take it over in the Browser panel with «Use it here»';
const NOTHING_DONE = Object.freeze({ start: 'nothing was started', stop: 'nothing was closed', 'cdp-url': 'its address was not given', 'end-daemon': 'nothing was ended', remove: 'nothing was deleted' });
/** THE VERDICT of an owned op: null (go on) or the refusal by name; `done` = what did not happen. PURE. */
function ownerRefusal(o, hub, op, done = NOTHING_DONE[op] || 'nothing was done') {
  if (o.state === 'none' || (o.state === 'named' && hub && o.hub === hub)) return null;
  if (!hub && o.unseen) return null;   // no record was seen: an older VibeSpace meets the folder's own trouble in the op's own words, as at the release
  if (!hub) return { ok: false, code: 'hub_unnamed', error: `the machine of this browser profile keeps which VibeSpace it belongs to, and this VibeSpace is a version that does not say which it is — ${done}; update this VibeSpace` };
  if (o.state === 'unreadable') return { ok: false, code: 'owner_unreadable', error: `whose this browser profile is could not be read on its machine (${o.why}) — ${done}; ${PRESS}` };
  return { ok: false, code: 'another_hub', error: `another VibeSpace uses this browser profile on its machine — ${done}; ${PRESS}` };
}
/** The browser that runs on the profile now, as a press or a hub's own record names it → {runs: {pid, starttime} | null}, or {no: the
 *  refusal} when the machine's browser tool did not say: an ask that failed is never «nothing runs». The tool's «active» is its driver's
 *  process alone, and that process stands with no browser after a start that failed: one SEEN with no Chrome is «nothing runs»; where
 *  the process table does not name it (none on a Mac, on Windows) it counts as a browser. `silent`: it did not answer in the bound. */
async function runsNow(bs, { ns, dir }, op) {
  const i = await bs.runtime.info(ns, { dir });
  if (!i || i.ok === false) return { no: browserUnread(op), silent: noAnswer(i) };
  if (!i.active) return { runs: null };
  const d = i.pid ? await daemonFactsOf(bs, i.pid) : null;
  return { runs: d && !d.chrome ? null : { pid: i.pid == null ? null : i.pid, starttime: i.pid ? F.procStart(i.pid) : null }, seen: !!d, info: i };   // `seen`: the process table names its driver
}
const browserUnread = (op) => ({ ok: false, code: 'browser_unread', error: `whether a browser runs on this profile could not be read on its machine — ${NOTHING_DONE[op]}; ask again in a moment` });
/** Does what was named (over the wire: any shape) name THIS running browser — its daemon's number and start. PURE. */
const namesIt = (s, b) => !!s && typeof s === 'object' && !!b && ['pid', 'starttime'].every((k) => String(s[k] == null ? '' : s[k]) === String(b[k] == null ? '' : b[k]));
/** The driver a hub's own record names, while this machine's process table names it too, by its number and its start → its facts, or null
 *  (another one, gone, or a machine with no such table: a Mac). Without it a browser opened before the owner's record, whose driver
 *  hangs, was refused its start, its Stop and the press alike: nobody could end it from VibeSpace. */
async function driverStands(bs, named) {
  const d = named && Number.isInteger(named.pid) ? await daemonFactsOf(bs, named.pid) : null;
  return d && namesIt(named, d) ? d : null;
}
/** One op's owner: who asks, the press it carries, and the questions the ops below ask of it. */
function ownerAsk(bs, op, place, p) {
  const { dir } = place, hub = p.hub == null ? null : String(p.hub), take = op === 'start' && p.take && typeof p.take === 'object' ? p.take : null;
  const own = { hub, claimed: null, made: null /* the VibeSpace whose own start made this folder, while no browser has come up on it */, proven: false, late: false /* its start was cut at our own bound */, closed: false, runs: null, refused: (done) => ownerRefusal(ownerOf(dir), hub, op, done), note: (had) => noteOwner(bs, dir, own, p.hubName, had) };
  /** the press stands only on a folder that is not this hub's already (a second page's press finds it here: a plain start) */
  own.pressing = () => { const o = ownerOf(dir); return take && !(o.state === 'named' && o.hub === hub) ? o : null; };
  own.changed = (why) => ({ ok: false, code: 'owner_changed', error: `${why} since the person was asked — ${own.closed ? 'the profile was not taken over' : 'nothing was done'}; the person is asked again`, browser: own.runs });
  own.shown = (o) => ownerKey(o) === String(take.owner);
  own.shownBrowser = (b) => (b ? namesIt(take.browser, b) : !take.browser);
  /** no record, and a browser runs there: only the hub whose own record names its daemon goes on, and whose it is stands from then on */
  own.meets = async () => {
    if (!hub || ownerOf(dir).state !== 'none') return null;
    if (!cliFact(bs).found) return null;   // no browser tool here: nobody can answer, «ask again in a moment» never ends, and the op's own words say it (as a Delete's, r15222)
    const { no, silent, runs: seen } = own.at = await runsNow(bs, place, op);
    const runs = silent ? await driverStands(bs, p.daemon) : seen;   // a driver that hangs is proven by the process table: its Stop goes on, and its start names Restart
    if (!runs) return no || null;
    if (!runs.pid || !namesIt(p.daemon, runs)) return { ok: false, code: 'owner_unknown', error: `a browser runs on this profile, and nothing on its machine says which VibeSpace started it — ${NOTHING_DONE[op]}; ${PRESS}`, browser: runs };
    own.proven = !own.note(true);
    return null;
  };
  return own;
}
/** The ops of one that names no profile, and of a take-over's own close: the owner was asked already. */
const askedAlready = (refused = () => null) => ({ refused, meets: async () => null });
/** THE PROFILE'S TURN in this agent → its release; null = refused: another VibeSpace's op is in flight, or one that runs `alone` (a press, a removal) is or asks. */
function takeTurn(bs, id, key, alone) {
  const turns = bs.turns || (bs.turns = new Map()), at = turns.get(id);
  if (at && (alone || at.alone || at.key !== key)) return null;
  const t = at || { key, alone, n: 0 }; t.n++; turns.set(id, t);
  return () => { if (--t.n === 0) turns.delete(id); };
}
/** THE ONE WRITE of that file (an owner, or the word of a folder a failed start made): on disk when it returns, through the device's door. */
function writeOwner(bs, dir, doc, { anew = false } = {}) { writeDurable({ file: ownerFileOf(dir), data: JSON.stringify(doc), mode: 0o600, anew, what: 'the owner of a browser profile', log: (l) => ownerSay(bs, l) }); }
/** A start's owner, WRITTEN last before the launch: read again here, then this hub's id, the time and its computer's name under the
 *  file's name after one sync → null, or the refusal (nothing launched). */
function noteOwner(bs, dir, own, hubName, had) {
  const { hub } = own;
  if (!hub) return null;   // an older VibeSpace: no record is made for it
  const o = ownerOf(dir), pressed = own.pressing();
  const no = !pressed ? ownerRefusal(o, hub, 'start') : own.shown(o) ? null : own.changed('its owner changed');
  if (no) return no;
  const mine = o.state === 'named', id = path.basename(dir);
  try { writeOwner(bs, dir, { hub, at: Date.now(), name: ownerNameOf(hubName) }); }
  catch (e) {
    ownerSay(bs, `${id}: ${mine && !pressed ? 'the time of its start' : 'whose it is'} could not be written (${(e && e.code) || 'error'})`);
    if (mine && !pressed) return null;   // its owner stands
    return { ok: false, code: 'owner_unwritable', error: `whose this browser profile is could not be written on its machine (${(e && e.code) || 'error'}) — nothing was started` };
  }
  if (mine && !pressed) return null;
  if (o.made) own.made = o.made;   // an earlier start made the folder, and no browser came up on it: that stays true should this one fail too
  own.claimed = pressed ? 'taken' : had ? 'old' : 'new';
  ownerSay(bs, `${id}: ${{ taken: 'taken over by the person\'s press', old: 'no owner was recorded — it belongs to this VibeSpace from now on', new: 'a new profile' }[own.claimed]} (${hub})`);
  return null;
}
/** A start that FAILED: a folder it took by itself is given back when no browser came up (kept when that could not be read, or while
 *  another start of the same hub is on its way) — one a start had made keeps the word of whose start that was — and a browser a press had closed is said.
 *  A start WE stopped waiting for is not over while its driver's process stands: its browser can still come up, and it has to find its owner. */
async function startFailed(bs, place, own, r) {
  const { dir } = place, mine = () => { const o = ownerOf(dir); return o.state === 'named' && o.hub === own.hub; };
  const word = () => writeOwner(bs, dir, { made: own.made, at: Date.now() }), took = (own.claimed === 'new' || own.claimed === 'old') && !own.proven && mine();   // its owner before the browser tool: a folder that is another's by now has nothing of this start to give back or to say
  const cut = own.late && mine(), now = took || cut ? await runsNow(bs, place, 'start') : {}, late = cut && (now.runs === undefined || !!now.info);   // `late`: its driver stands, or did not answer
  if (took && now.runs === null && !late && bs.turns.get(place.id).n === 1 && mine()) {
    try { if (own.made && bareFolder(dir)) word(); else fs.unlinkSync(ownerFileOf(dir)); own.claimed = null; ownerSay(bs, `${path.basename(dir)}: its start failed and nothing runs — no owner is recorded`); }
    catch (e) { ownerSay(bs, `${path.basename(dir)}: its start failed, and its owner's record could not be taken away (${(e && e.code) || 'error'}) — it stands`); }
  } else if (own.made && !own.claimed && bareFolder(dir)) {   // refused after it had made the folder and before anything ran (its Chrome build is gone)
    const o = ownerOf(dir);
    if (o.state === 'none' && !o.made) { try { word(); } catch (e) { ownerSay(bs, `${path.basename(dir)}: that its own start made the folder could not be written (${(e && e.code) || 'error'})`); } }
  }
  if (late && mine()) r = { ...r, late: true };   // 主开发 r15357: its browser can still come up — said as a fact, whatever words its driver had written
  return own.closed ? { ...r, closed: true, error: `${r.error} — the browser that ran there was closed before that${mine() ? '; the profile is this VibeSpace\'s now' : ''}` } : r;
}
function ownerSay(bs, line) { try { if (bs.log) (bs.log.warn || bs.log.log || bs.log).call(bs.log, `[browser-serve] ${line}`); } catch { /* a journal line only */ } }
/** The build a start names, judged on THIS machine → {executablePath} (null: the default build) | {no: the refusal by name}. */
function buildPick(bs, browser) {
  const choice = BB.normalizeBrowserChoice(browser);
  if (browser != null && !choice) return { no: { ok: false, code: 'browser_choice_invalid', error: 'the start named a browser build that is not one' } };
  if (!choice || choice.kind === 'default') return { executablePath: null };
  const bv = BB.browserChoiceVerdict({ choice, by: 'user', builds: choice.kind === 'build' ? BB.listBuilds({ homeDir: bs.homeDir }) : null, pathFact: choice.kind === 'path' ? BB.fileFact(choice.path) : null, machine: os.hostname() });
  return bv.ok ? { executablePath: bv.executablePath } : { no: { ok: false, code: bv.code === 'browser_build_not_executable' ? 'browser_build_missing' : bv.code, error: bv.error } };
}
/** THE PRESS on a folder that is not this hub's: what the person was shown is compared with now, a build that is gone refuses before
 *  anything is closed, a running browser is closed by this machine's own stop, and the folder's lock must be free after it (a Chrome that
 *  outlives its daemon still writes there). → null (the owner may be written), or the refusal. */
async function takeOver(bs, place, p, own, was) {
  const now = await runsNow(bs, place, 'start');
  if (now.no) return now.no;
  own.runs = now.runs;
  if (!own.shown(was)) return own.changed('its owner changed');
  if (!own.shownBrowser(own.runs)) return own.changed(own.runs ? 'another browser runs there' : 'its browser ended');
  const pick = buildPick(bs, p.browser);
  if (pick.no) return pick.no;
  const c = await runOp(bs, 'stop', { profileId: place.id, facts: true }, askedAlready(() => (own.shown(ownerOf(place.dir)) ? null : own.changed('its owner changed'))));
  if (!c.outcome) return c;   // refused before its close
  // the close's own failure speaks of a browser only where one ran; else the folder's lock alone says who is there
  const still = own.runs && c.left ? { pid: c.daemon.pid, sure: true } : own.runs && c.code === 'stop_failed' && !c.daemon ? { pid: null, sure: true } : await holderLeft(bs, place, graceOf(bs));
  // nothing ran and the lock names nobody who can be checked (this computer's former name, say): no browser failed to close, and pressing again
  // changes nothing — a code of its own, so that what helps (the file SingletonLock) reaches the person
  if (still) return { ok: false, code: own.runs || still.sure ? 'running' : 'folder_locked', error: `${holderWords(still)} — ${own.runs ? 'the browser that ran there was asked to close; ' : ''}the profile was not taken over` };
  own.closed = !!own.runs; own.runs = null; own.at = { runs: null };
  return null;
}
/** Who still holds the profile's folder after up to `ms` → {pid, alive, sure} (`alive` on this machine; `sure`: it names the folder), or
 *  null: its lock is free, or names a program that is not on it. A lock nobody can check (a command line that cannot be read — every one
 *  on a Mac —, another computer's name) counts as held: Chrome refuses it too. On Windows Chrome keeps no such lock: nothing is read. */
async function holderLeft(bs, place, ms) {
  for (const until = Date.now() + ms; ; await sleep(100)) {
    const lf = lockFactsOf(bs, place.dir) || {}, h = lf.holder && lf.holder.alive ? lf.holder : null, v = lockVerdictOf(lf, { hostname: hostnameOf(bs), dir: place.dir, mark: place.id });
    if (v.kind === 'free') return null;
    if (!h || Date.now() >= until) return { pid: v.pid, alive: !!h, sure: !!h && h.cmdline != null };
  }
}
const holderWords = (h) => (h.sure ? `a browser still holds this profile on its machine${h.pid ? ` (pid ${h.pid})` : ''}`
  : `this profile's folder is still locked on its machine (pid ${h.pid}, which could not be checked; if no browser is open on it there, delete the file SingletonLock in that folder and try again)`);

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
const NO_TOOL = 'no browser can start on this machine: the browser tool VibeSpace runs is not installed here — the user installs it once on this machine (the Agent browser panel names the one command)';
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
 *                             browser tool did not answer, so `active: false` says nothing; + `step`, to a hub that names itself: that
 *                             tool is not on this machine)
 *   end-daemon {profileId, pid, starttime} → {ok, result, xvfb}   (lane daemon-orphan-end, capability `browser-end-daemon`:
 *                             ONLY that profile's daemon, by pid + starttime, only with no Chrome under it; its Xvfb with it)
 *   start   {profileId, idleMs?, headed?, noDisplayMode?} → {ok, pid, starttime, socketDir, cdpUrl, cdpPort, dir, active, display}
 *           {…, runsIdle?}  → {ok, joined: true, idleMs, …} for a browser that runs there already (r15288 (3)): `runsIdle` = the idle time
 *                             the hub knows its driver runs with (null: none), used as `cdp-url` uses its idleMs
 *           {…, hub}        → a refusal `late: true`: cut at our own bound, and its driver stands: its browser can still come up (r15357)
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
 *   start / stop / cdp-url / end-daemon / remove {…, hub?, hubName?}, start / stop / cdp-url {…, daemon?}, start {…, take?}   (row B-456e,
 *                             capability `browser-owner`: whose the profile is — refused by name for another hub; to a hub that names itself
 *                             a start's and a status' answer, every answer that is not ok and one that wrote the record carry `owner`:
 *                             {state: mine|another|none|unreadable, id, at, name, claimed?, made?})
 */
async function runBrowserServeOp(bs, action, params = {}) {
  const op = String(action || ''), p = params && typeof params === 'object' ? params : {};
  const place = OWNED_OPS.includes(op) || op === 'status' ? placeOf(bs, p.profileId) : null;
  if (!place || !place.ok) return runOp(bs, action, params, askedAlready());   // no profile in it, or no profile id (refused there)
  if (p.hub != null && !B.HUB_SWITCH_ID_RE.test(String(p.hub))) return { ok: false, code: 'bad-request', error: 'the ask names a VibeSpace by something that is not its id' };
  if (p.take && p.hub == null) return { ok: false, code: 'bad-request', error: 'a take-over names the VibeSpace that takes' };
  const own = ownerAsk(bs, op, place, p), r = await inTurn(bs, op, place, params, own);
  if (p.hub == null || !(op === 'start' || op === 'status' || !r.ok || own.claimed)) return r;
  const owner = ownerView(ownerOf(place.dir), own.hub), turn = op === 'status' && bs.turns ? bs.turns.get(place.id) : null;
  // `moving`: a person's press is on its way (its close, the wait for the lock, then the new owner), or the folder's removal — what is read now is not the end of it
  return { ...r, ...(turn && turn.alone ? { moving: true } : {}), owner: { ...owner, ...(own.claimed && owner.state === 'mine' ? { claimed: own.claimed } : {}) } };
}
/** The owner's verdict at the door, then the op in the profile's turn. A status is a question: answered to anyone, at any time. */
async function inTurn(bs, op, place, params, own) {
  if (op === 'status') return runOp(bs, op, params, own);
  const press = !!own.pressing(), no = press ? null : own.refused();   // a press is judged by what the person was shown
  if (no) return no;
  const done = takeTurn(bs, place.id, own.hub || '', press || op === 'remove');   // a removal is awaited file by file: it runs alone, as a press does, so nothing starts, closes or takes a folder that is going
  if (!done) return { ok: false, code: 'profile_busy', error: `another act on this browser profile is on its way on its machine right now — ${NOTHING_DONE[op]}; ask again in a moment` };
  try {
    const r = await runOp(bs, op, params, own).catch((e) => { if (op !== 'start' || !own.hub) throw e; return { ok: false, code: 'launch_failed', error: `the browser did not start: ${B.maskSignIns(String((e && e.message) || e)).slice(0, 300)}` }; });   // a start that broke off is an answer too: what it closed is said, what it took is given back
    return op === 'start' && !r.ok ? await startFailed(bs, place, own, r) : r;
  } finally { done(); }
}
/** How often a removal reads what is left in the folder before it gives up, and the wait before it reads again. */
const REMOVE_ROUNDS = 5, REMOVE_WAIT_MS = 100;
/** Why an emptied folder may not go right now (what a removal of a tree asks again about): the next round asks once more. */
const FOLDER_BUSY = Object.freeze(['ENOTEMPTY', 'EEXIST', 'EBUSY', 'EPERM', 'EMFILE', 'ENFILE']);
/** A PROFILE'S FOLDER GOES, WHOSE IT IS STRICTLY LAST (row B-456e, 主开发 r15909 (a) / r15943) → null once it is gone, or the refusal. The folder
 *  is listed AGAIN before the owner's file is taken, and that file goes alone; the folder itself is removed only EMPTY, never with what is in it.
 *  A file that appeared between those two steps, or a folder that is busy, stops that: the owner is written back, only where none stands (another
 *  VibeSpace's is never written over: the next look refuses by its name), and the folder is read once more after a short wait. Whatever stops
 *  it, content that stays still names its owner — but where the write back itself fails, said in this agent's log. Names are read as BYTES: one
 *  that is no text is still the name of a file. */
async function removeFolder(bs, dir, own) {
  let some = false, stopped = null; const tried = new Set();
  const rest = async () => { try { return (await fs.promises.readdir(dir, { encoding: 'buffer' })).filter((n) => String(n) !== OWNER_FILE); } catch (e) { if (e && e.code === 'ENOENT') return []; throw e; } };
  const at = (n) => (Buffer.from(String(n)).equals(Buffer.from(n)) ? path.join(dir, String(n)) : Buffer.concat([Buffer.from(dir + path.sep), n]));
  const take = async (n) => { const f = at(n); const no = own.refused(some ? 'part of its folder was deleted before that' : undefined); if (no) return no; await fs.promises.rm(f, { recursive: true, force: true, maxRetries: 2 }); some = true; tried.add(Buffer.from(n).toString('hex')); return null; };
  for (let round = 1, list = await rest(); ; round++) {
    for (const n of list) { const no = await take(n); if (no) return no; }
    list = await rest(); stopped = null;
    if (!list.length) {
      const was = ownerOf(dir), no = await take(OWNER_FILE);
      if (no) return no;
      try { await fs.promises.rmdir(dir); return null; }
      catch (e) {
        if (e && e.code === 'ENOENT') return null;
        stopped = e;
        if (was.state === 'named') try { writeOwner(bs, dir, { hub: was.hub, at: was.at, name: was.name }, { anew: true }); }
        catch (w) { if (!w || (w.stands !== true && w.code !== 'ENOENT')) { ownerSay(bs, `${path.basename(dir)}: its folder was not removed, and whose it is could not be written back (${(w && w.code) || 'error'}) — what stands there names no VibeSpace`); throw e; } }
        if (!FOLDER_BUSY.includes(e && e.code)) throw e;
      }
      list = await rest();
    }
    if (round >= REMOVE_ROUNDS) {
      if (!list.length && stopped) throw stopped;
      throw new Error(list.length && list.every((n) => tried.has(Buffer.from(n).toString('hex'))) ? 'some of its files stand there again each time they are removed' : 'files go on appearing in it');
    }
    await sleep(REMOVE_WAIT_MS);
  }
}
/** One op, its owner already asked at the door above; `own.refused()` is asked AGAIN right before what cannot be taken back, `own.meets()`
 *  before a browser that already runs is joined, closed or handed out. */
async function runOp(bs, action, params, own) {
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
    return { ok: true, active: !!info.active, pid: info.pid, starttime, socketDir: info.socketDir, version: info.version, dir, exists: dirExists(dir), daemon: info.pid ? await daemonFactsOf(bs, info.pid) : null, ...(info.ok === false ? { unread: true, ...(own.hub && !cliFact(bs).found ? { step: stepFor('browser_cli_missing', bs.platform || process.platform) } : {}) } : {}) };   // B-456e U2: an ask its browser tool did not answer says so — «active: false» alone would read as «nothing runs»; `step`: that tool is not here at all, so asking again never ends
  }
  if (op === 'end-daemon') {
    const info = await bs.runtime.info(ns, { dir });
    const pid = Number(p.pid);
    if (!info.pid || info.pid !== pid || F.procStart(pid) == null || F.procStart(pid) !== p.starttime) return { ok: false, code: 'not_that_daemon', error: `pid ${p.pid} is not ${ns}'s daemon here (now ${info.pid || 'none'}) — left alone` };
    const d = await daemonFactsOf(bs, pid);
    if (!d) return { ok: false, code: 'not_a_daemon', error: `pid ${pid} is not a browser daemon here — left alone` };
    if (d.chrome) return { ok: false, code: 'has_browser', error: `${ns}'s daemon pid ${pid} has a browser — left running` };
    const result = await endByIdentity(pid, p.starttime);
    const xvfb = []; for (const x of d.xvfb || []) if (x.starttime != null) xvfb.push({ pid: x.pid, result: await endByIdentity(x.pid, x.starttime) });
    return { ok: true, result, xvfb };
  }
  if (op === 'start') {
    // lane remote-profile-start: no CLI here ⇒ refused BY NAME with the one step, before anything is created on this machine
    { const cli = cliFact(bs); if (!cli.found) { const step = stepFor('browser_cli_missing', bs.platform || process.platform); return { ok: false, code: 'browser_cli_missing', error: NO_TOOL, step }; } }
    // 主开发 r9966 (i): A LOOK THE TEMP FOLDER DID NOT ANSWER NEVER REPLACES THE HELD ROOT — the browsers running under it keep it (their Stop,
    // status and address still reach them); this start is refused by name, and the next start looks again. A refusal of the other kinds
    // (planted, another user's, unwritable) does replace it: that folder is gone or not ours, and the sockets went with it
    if (bs.socket && bs.socket.needed) { const looked = await require('./socket-dir.js').lookSocketRoot(bs.socket, lookOptsOf(bs)); if (looked.refusedKind === 'unanswered') return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(looked, looked.refused) }; bs.socket = looked; }   // 主开发 r9635: the look at each start, off the main loop (gone: made again; no longer ours: refused by name, never kept)
    if (bs.socket && bs.socket.needed && !bs.socket.use) return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(bs.socket, bs.socket.refused) };   // B-ae3c: no root fits — by name, before anything is created here
    { const was = own.pressing(), no = was ? await takeOver(bs, place, p, own, was) : await own.meets(); if (no) return no; }   // B-456e: the person's press — closed first, then taken; a plain start never joins a browser nobody proves
    // r15288 (3): A BROWSER THAT RUNS HERE IS JOINED AS IT STANDS. The hub's record may read «stopped» over one that runs (this machine was
    // silent at a start of VibeSpace, or a start's answer came too late); `open` would put an empty page over the person's active tab, and
    // the launch view of now need not be the one it was started with. So nothing is opened, judged or written, its address is read. «Runs» =
    // its driver AND a Chrome under it: a driver alone (its window closed, a start that failed) is launched into as before. Where the
    // process table does not name the driver (a Mac) its answer decides: an address ⇒ joined, a refusal ⇒ launched into, silence ⇒ refused
    // r15305: a driver that did not say whether it runs in the bound (a page's dialog can hold it) is refused by name, never read as «nothing
    // runs»; the join's ask is under the idle time the hub knows of THAT driver (`runsIdle`; an older hub sends none: the start's own); the
    // answer names the driver that runs AFTER the ask, which may have started it again
    const at = own.at || await runsNow(bs, place, op);   // `own.at`: the owner's questions above have asked already
    if (at.silent) return { ...at.no, error: `${at.no.error}, or ${RESTART_IT}` };
    if (at.runs) {
      { const no = own.note(true); if (no) return no; }   // B-456e: the time of its start
      const { silent, ...a } = await addressOf(bs, place, at.runs.pid, p.runsIdle === undefined ? p.idleMs : p.runsIdle), no = own.refused('the address of the browser that runs there is not given');
      if (no) return no;
      if (a.ok) {
        const after = await bs.runtime.info(ns, { dir }), on = after.active ? after : at.info;
        return { ok: true, active: true, joined: true, pid: on.pid, starttime: on.pid ? F.procStart(on.pid) : null, socketDir: on.socketDir, version: on.version, cdpUrl: a.url, cdpPort: a.port, idleMs: a.idleMs, dir };
      }
      if (at.seen || silent) return { ...a, error: `its browser runs on this machine and did not state its address — no page was opened; ${RESTART_IT} (${a.error})` };   // r15335: the way out before the driver's words, which can be long: the hub cuts the whole at 600
    }
    const had = dirExists(dir);
    try { const made = fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); if (made !== undefined /* THIS call made it: `had` reads a stat that failed as «not there» */) own.made = own.hub; } catch (e) { return { ok: false, code: 'dir_unwritable', error: `cannot create the profile directory ${dir}: ${e.message}` }; }
    const headed = p.headed === true || p.headed === 'yes' ? true : (p.headed === false || p.headed === 'no' ? false : null);
    // lane headless-fallback: this machine's display, now — the launch runs with the plan and answers the fact
    const plan = await planLaunch(bs, ns, headed, p.noDisplayMode === 'headless' ? 'headless' : 'auto');
    // lane browser-admin 2a: the chosen build, judged HERE (this machine's list / file) — gone ⇒ refused by name, never
    // a silent fall back; the hub already decided it is the user's choice
    const pick = buildPick(bs, p.browser);
    if (pick.no) return { ...pick.no, display: plan.fact };
    const buildEnv = pick.executablePath ? { AGENT_BROWSER_EXECUTABLE_PATH: pick.executablePath } : {};
    // row B-4112: a start that comes here launches. Where nothing runs it follows the config; where a driver stands that no table names
    // and that gave no address, or its tool failed before it said, what the file proves is carried and nothing is written
    const fresh = !at.no && !at.runs;
    const pair = fresh ? plan.webmcp : webmcpEnvOf(bs, ns);
    { const no = own.note(had); if (no) return { ...no, display: plan.fact }; }   // B-456e: whose it is, written last before anything runs on it
    try {
      writeView(buildFileOf, bs, ns, pick.executablePath ? { executablePath: pick.executablePath } : null);
      // the file of the launch before goes first: the driver's process it names may outlive its browser, and would lay the pair on this one
      if (fresh) { writeView(webmcpFileOf, bs, ns, null); if (!Object.keys(pair).length && Object.keys(webmcpEnvOf(bs, ns)).length) throw new Error('an older one could not be removed'); }
    } catch (e) { return { ok: false, code: 'launch_failed', error: `the launch view could not be written (${e && e.message})`, display: plan.fact }; }
    const r = await bs.runtime.launch(ns, { dir, idleMs: Number(p.idleMs) || 0, headed: plan.headed, extraEnv: { ...plan.env, ...buildEnv, ...pair } });
    // lane remote-profile-start: the CLI's OWN verdict that it found no Chrome (never guessed from a list) ⇒ by name, with the step. Two sentences
    // of the pinned 0.38.2: a LAUNCH says «Chrome not found. Checked: …» (cli/src/native/cdp/chrome.rs `launch_chrome`), `doctor` the other
    if (!r.ok && /Chrome not found\. Checked|No Chrome binary found/i.test([r.stderr, r.error, r.stdout].filter(Boolean).join('\n'))) { const step = stepFor('browser_missing', bs.platform || process.platform); return { ok: false, code: 'browser_missing', error: 'no browser can start on this machine: there is no Chrome here for it to run — the user installs one once on this machine (the Agent browser panel names the one command)', step, display: plan.fact }; }
    // this start's time ran out, on the driver's clock or on ours: both fields carry the words for a start (主开发 r15311 (2); src/browser-profiles.js startUnreadyOf)
    own.late = !r.ok && r.killed === true;   // B-456e: OUR bound ended the call, by the call's own fact and by no sentence: a driver that had written another line before it goes on too
    { const u = r.ok ? null : B.startUnreadyOf(B.driverFailText(r)); if (u) { return { ok: false, code: 'launch_failed', error: B.startSentence(u), said: u, display: plan.fact }; } }
    // 主开发 r9527 (WAY A): `error` keeps today's words (every reply an agent reads); `said` = the driver's OWN words in record 3281's order
    // (its JSON reply first) — the hub keeps them in the record's lastError (the owner's row and an agent's status read it, r9767), as it does
    // for a start on the hub. r13949 (round 310 point 3): ONE MASKING for both fields — `error`'s words pass the same sign-in mask as `said`'s,
    // never a person's sign-in raw beside the masked one
    if (!r.ok) return { ok: false, code: 'launch_failed', error: `the browser did not start: ${B.maskSignIns((r.stderr || r.error || r.stdout || '').trim()).slice(0, 300)}`, said: B.driverFailText(r).text, display: plan.fact };
    const info = await bs.runtime.info(ns, { dir });
    if (!info.active) return { ok: false, code: 'launch_failed', error: 'the daemon did not report itself active after open', display: plan.fact };
    const born = fresh && info.pid && Object.keys(pair).length ? F.procStart(info.pid) : null;
    if (born != null) { try { writeView(webmcpFileOf, bs, ns, { pid: info.pid, starttime: born }); } catch (e) { ownerSay(bs, `${ns}: what it was launched with could not be written (${(e && e.code) || 'error'}) — its later calls name no WebMCP switch`); } }
    // …and this op's own cdp-url asks under the LAUNCH's view (the planned file, its idle, its HEADED) — another idle time, or a
    // HEADED of another value, closes the browser and opens a new one (measured by the keeper's lane H; this op asked with none before)
    const view = { ...(viewEnvOf(bs, ns) || {}), ...pair, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(Math.max(0, Number(p.idleMs) || 0)), ...(plan.headed === true ? { AGENT_BROWSER_HEADED: '1' } : plan.headed === false ? { AGENT_BROWSER_HEADED: '0' } : {}) };
    const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: view });
    const cdpUrl = cdp.ok ? cdp.url : null;
    { const no = own.refused('the address of the browser that runs there is not given'); if (no) return no; }   // B-456e: never the other's browser handed out here
    return { ok: true, active: true, pid: info.pid, starttime: info.pid ? F.procStart(info.pid) : null, socketDir: info.socketDir, version: info.version, cdpUrl, cdpPort: cdpUrl ? B.cdpPortOf(cdpUrl) : null, dir, display: plan.fact };
  }
  if (op === 'stop' || op === 'cdp-url') { const no = await own.meets(); if (no) return no; }   // B-456e: a browser nobody proves is not closed and not handed out
  if (op === 'cdp-url') return addressOf(bs, place, (await bs.runtime.info(ns, { dir })).pid, p.idleMs);   // `info` starts nothing
  // lane remote-profile-start: REMOVE — the profile's OWN folder (placeOf composed it from the id; the hub never names a
  // path) and its launch views; a running browser is refused (its folder is in use), a link / file there is LEFT and
  // said; a link is never followed (lstat) — nothing outside ~/.agent-browser/vs-bp-<id> is touched
  if (op === 'remove') {
    const st = await bs.runtime.info(ns, { dir });
    if (noAnswer(st)) return { ok: false, code: 'browser_unread', error: `whether its browser runs here could not be read (${ns}): the browser tool gave no answer in time — its folder ${dir} was left`, dir };   // r15384 (2) b: silence is never «nothing runs» — the folder may be a running browser's own
    if (st && st.active) return { ok: false, code: 'running', error: `its browser is running here (${ns}) — stop it first; its folder ${dir} was left`, dir };
    if (own.hub && (!st || st.ok === false) && cliFact(bs).found) return { ...browserUnread(op), dir };   // B-456e: an ask that failed is never «nothing runs»; with no browser tool on this machine there is none to ask, and the folder's lock says it below
    let lst = null; try { lst = fs.lstatSync(dir); } catch { lst = null; }
    if (lst && !lst.isDirectory()) return { ok: false, code: 'not_a_folder', error: `${dir} is ${lst.isSymbolicLink() ? 'a link' : 'not a folder'} — left as it is`, dir };
    if (lst && own.hub) { const h = await holderLeft(bs, place, graceOf(bs)); if (h && h.alive) return { ok: false, code: 'running', error: `${holderWords(h)} — its folder ${dir} was left`, dir }; }   // B-456e: a daemon that is gone, or did not answer, is not a folder that is free
    // r15331 (3): OFF THE AGENT's LOOP — a profile is hundreds of MB in thousands of files, and this one process serves every terminal of its
    // machine: its list and every entry are awaited, and the machine answers its other asks meanwhile. B-456e: whose it is goes LAST — a removal
    // that stops halfway still names its owner. And whose it is is asked again before EVERY entry: this agent refuses its other asks meanwhile (a
    // removal holds the profile's turn ALONE), but an agent on another state folder of this home has turns of its own, and its press can come between two
    // 主开发 r15909 (a): and what appeared since the list was read goes before the owner's file too (`removeFolder`)
    if (lst) { try { const no = await removeFolder(bs, dir, own); if (no) return no; } catch (e) { return { ok: false, code: 'remove_failed', error: `could not delete ${dir}: ${e && e.message}`, dir }; } }
    let views = 0; for (const f of [planFileOf(bs, ns), buildFileOf(bs, ns), webmcpFileOf(bs, ns)]) { try { fs.unlinkSync(f); views++; } catch { /* none */ } }
    return { ok: true, removed: !!lst, dir, views };
  }
  // stop: the CLI's own `close --all` first (it owns the daemon and chromium);
  // a pid that survives the grace is reported, never signalled by THIS op —
  // the hub's keeper decides what to do with a machine's stray process.
  const before = await bs.runtime.info(ns, { dir });
  const daemon = before && Number.isInteger(before.pid) ? { pid: before.pid, starttime: F.procStart(before.pid) } : null;
  { const no = own.refused(); if (no) return no; }   // B-456e: asked again before the close
  const r = await bs.runtime.closeAll(ns, { dir, extraEnv: viewEnvOf(bs, ns) });
  let left = null;
  if (before.pid) {
    const until = Date.now() + graceOf(bs);
    while (Date.now() < until && F.pidAlive(before.pid)) await sleep(100);
    if (F.pidAlive(before.pid)) left = `daemon pid ${before.pid} is still alive after close --all`;
    else if (daemon) await wholeEnd(daemon.pid, daemon.starttime);   // a Restart, and a press on the folder, start the next one right behind this answer
  }
  return { ok: !!r.ok || !(before.active || noAnswer(before)), closed: before.active ? 1 : 0, left, ...(p.facts === true ? stopFactsOf({ before, daemon, closed: r, daemonAlive: !!left, lockFacts: lockFactsOf(bs, dir), dir, mark: place.id, hostname: hostnameOf(bs) }) : {}),   /* B-e799 round wvdrkjdvx (4): the fields ONLY when asked — a person's stop keeps its road; the lock read AFTER the grace on every branch (2) */ ...(r.ok ? {} : { code: 'stop_failed', error: (r.stderr || r.error || '').trim().slice(0, 300) || 'close --all failed' }) };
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
  const v = lockVerdictOf(lf, { hostname, dir, mark });
  const hh = lf.holder && lf.holder.alive && Number.isInteger(lf.holder.pid) ? { pid: lf.holder.pid, starttime: Number.isInteger(lf.holder.starttime) ? lf.holder.starttime : null } : null;
  const ownHolder = v.kind === 'own-orphan' && hh ? hh : null;
  const ran = !!(before && before.active);
  if (daemonAlive) return { outcome: !closed || closed.ok ? 'survived' : 'failed', daemon, survivors: [daemon, ...(ownHolder && (!daemon || ownHolder.pid !== daemon.pid) ? [ownHolder] : [])].filter(Boolean), holder: null };
  if (ownHolder) return { outcome: 'survived', daemon, survivors: [ownHolder], holder: null };
  if (!ran && v.kind === 'foreign' && hh) return { outcome: 'not_ours', daemon, survivors: [], holder: { ...hh, user: v.user === true, why: String(v.why || '').slice(0, 240) } };
  if (ran) return { outcome: 'stopped', daemon, survivors: [], holder: null };
  return { outcome: 'not_running', daemon, survivors: [], holder: null, ...(daemon ? { daemonEnded: true } : {}) };
}
/** Who the folder's lock names, judged as this machine judges it (a folder VibeSpace minted, by its launch mark). PURE. */
function lockVerdictOf(lf, { hostname, dir, mark }) { return B.profileLockVerdict({ lock: lf.lock || null, holder: lf.holder || null, hostname, dir, minted: true, recorded: null, mark, preMarkAllowed: true, launchHosts: [] }); }
const hostnameOf = (bs) => (typeof bs.hostname === 'string' ? bs.hostname : os.hostname());
const graceOf = (bs) => (Number.isInteger(bs.stopGraceMs) && bs.stopGraceMs >= 0 ? bs.stopGraceMs : STOP_GRACE_MS);   // B-e799: a suite's stand-in machine may shorten the grace; a machine's install() never sets it
/** The profile folder's lock facts ({lock, holder}) — read through the facts module (a stand-in machine may inject `bs.lockFactsOf`). Never throws. */
function lockFactsOf(bs, dir) { try { return typeof bs.lockFactsOf === 'function' ? bs.lockFactsOf(dir) : F.lockHolderFacts(dir); } catch { return null; } }
/** lane daemon-orphan-end: one daemon's census facts (browser-orphans over this machine's process table; a stand-in machine may inject
 *  `bs.daemonRows`), or null: the table does not name it. */
async function daemonFactsOf(bs, pid) {
  const d = require('./browser-orphans.js').daemonsFromRows(await (typeof bs.daemonRows === 'function' ? bs : F).daemonRows()).find((x) => x.pid === pid);
  return d ? { pid: d.pid, starttime: d.starttime, startedAt: d.startedAt, chrome: d.chrome.length > 0, xvfb: d.xvfb } : null;
}
/** Row B-a756: an end is said once nothing of the process is left, as the hub's own keeper says it (3 s at most): its first thread is gone first, and what the others hold the next start here would meet. */
async function wholeEnd(pid, starttime) { for (let i = 0; i < 60 && F.pidThere(pid) && F.procStart(pid) === starttime; i++) await sleep(50); }
/** SIGTERM, then SIGKILL after 5 s — each only while pid + starttime still name the process. */
async function endByIdentity(pid, starttime) {
  const same = () => F.pidAlive(pid) && F.procStart(pid) === starttime;
  if (!F.pidAlive(pid)) { await wholeEnd(pid, starttime); return 'gone'; }
  if (!same()) return 'unproven';
  try { process.kill(pid, 'SIGTERM'); } catch { /* gone */ }
  for (let i = 0; i < 50 && same(); i++) await sleep(100);
  if (same()) { try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ } for (let i = 0; i < 10 && same(); i++) await sleep(50); }
  if (same()) return 'survived';
  await wholeEnd(pid, starttime);
  return 'ended';
}
function dirExists(d) { try { return fs.statSync(d).isDirectory(); } catch { return false; } }

module.exports = { machineSocketRoot, BROWSER_SERVE_OPS, install, runBrowserServeOp, placeOf, OWNED_OPS, OWNER_FILE, OWNER_NAME_MAX, ownerOf, ownerNameOf, ownerRefusal, ownerView, STOP_GRACE_MS, stopFactsOf, planFileOf, buildFileOf, webmcpFileOf, machineReady, stepFor, STEP_COMMANDS, NO_TOOL };
