#!/usr/bin/env node
// B-346d (first half) — AN EPHEMERAL BROWSER'S DAEMON, WATCHED FOR 130 s ON THE REAL DRIVER (heavy, run ALONE). The owner's
// incident: a conversation's ephemeral browser launched 13:29:24 and its daemon was found gone 13:30:33 (69 s), its idle
// timeout 15 min. THIS SUITE MEASURES: it changes no product file and judges one law, with a control that can go red.
//   law   THE LAW — the REAL keeper (its own tick and orphan census, production bounds) starts a stand-in conversation's
//         ephemeral browser from the pairs the REAL spawn composer gives it (src/server/browser-env.js envFor, production
//         settings), on the box's no-desktop road (no DISPLAY, a private HOME / XDG_RUNTIME_DIR, the CLI's own Xvfb); ONE
//         verb — `open` of a loopback page with the env the shipped CLI builds from /resolve's answer (V.childEnv); then
//         NO command for 130 s ⇒ its daemon (pid + start time) is alive ≥ 120 s after its verb, and the keeper still
//         holds it ready.
//   ctl   THE CONTROL — the same road with browser.idleTimeoutMs = 20 s ⇒ the daemon is gone 18–40 s after its verb with
//         no keeper act before it: the driver's own idle-out, seen and timed by the same watch (the leg can go red).
//   again PART TWO (row B-a756): the browser closed and opened again at once, ten times with a live view on it and ten without, on the product: every
//         close answers and every open runs; `before`, the same on a copy without the cures, is printed and judged by nobody. One line a round; each
//         world ends at its first failure (`before`: at one that lasts); a bound of its own, and an end from outside, print what there is.
//   bare  THE BARE DRIVER — the same composer's pairs (production idle), the same no-desktop window (AGENT_BROWSER_HEADED=1,
//         Xvfb on PATH), NO keeper: the CLI starts its own daemon on the verb ⇒ alive ≥ 120 s. law red with bare green
//         places the cause in the keeper (its lines say which act); both red places it in the driver.
// Printed in every run, green or red: the idle value each daemon was REALLY launched with (its /proc environ) and its
// config; the census every 5 s (daemon / Chrome / Xvfb by pid + start time, a new daemon in its root); each loss at
// 250 ms with which process went first; the keeper's journal and every driver call it made, as offsets from the verb;
// at a loss, the files its world holds (logs, crash dumps, sockets).
// NOT held here, so a green law places the cause outside: the server's wiring around the keeper — the routes, the
// dialog watch, the live-view bridge, the recorder's tap.
// ONLY WHAT IT STARTED: every folder under this run's stamped scratch root (HOME, XDG_RUNTIME_DIR, TMPDIR, the data
// dirs, the socket base); the page on a free port; the X display by the CLI's own -displayfd; every pid it prints or
// ends is one of this root's, judged by pid + start time. Without the real agent-browser or Xvfb it SKIPS BY NAME (its
// closing line «SKIP: …», never a green). Zero vendor calls. QUIET (line 107, B-9dd0 unit 2): every Chrome its driver
// launches carries scripts/scratch.mjs CHROME_QUIET — each world's own user config names it as the driver's `args`, and a
// check proves every daemon's launch config carries it (the product's launch is not touched).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, CHROME_QUIET, driverArgs, DRIVER_NAMES, endRootedProcesses, anchored } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { createHeld, holdBrowserRecords, askDriverDaemon, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad, heldTable, ownEnvOf , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own records, ended by identity
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws'), BS = require('../src/browser-stuck.js');   // part two
const K = require('../src/server/browser-keeper.js'), BE = require('../src/server/browser-env.js');
const Ff = require('../src/browser-facts.js'), B = require('../src/browser-profiles.js'), O = require('../src/browser-orphans.js');
const V = require('../src/browser-verbs.js'), S = require('../src/browser-stream.js');

const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WATCH_MS = 130000, LAW_MS = 120000, CENSUS_MS = 5000, FAST_MS = 250;
const CTL_IDLE_MS = 20000; // the control's idle: gone no earlier than 2 s before it (the driver may start its clock at the command's start), no later than twice it (its own check)
const CTL_FROM_MS = CTL_IDLE_MS - 2000, CTL_BY_MS = 2 * CTL_IDLE_MS;

// ── this run's root: every folder of every world lies under it ──
const ROOT = scratch('ephlife');
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// A world's processes: the keeper's daemon (its record in the world's data folder, tied by its socket folder under ROOT) with its
// process group, the browser it recorded, and their own children read while they live (the product's own stop leaves no crash handler — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net),
// the CLI's own Xvfb the daemon's); the bare driver's daemon by the driver's own launch-free answer for its session. Each world is
// held right after its launch (while its browser lives) and again at the end; what is held is ended by identity, then the shared end.
const held = createHeld();
const ROAD = nameRoad(held, "each world's keeper stop of its profile and the bare world's own driver close --all, before the keepers shut down");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const holdWorld = (w) => {
  try { holdBrowserRecords(held, ROOT, [w.dataDir]); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
  if (w.closeEnv) try { askDriverDaemon(held, { bin: REAL_AB, env: w.closeEnv, roots: ROOT, what: `${w.tag}'s own session` }); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
};
// B-1279 (主开发 r8939 (4)): THE RUN's OWN ROWS — the worlds' processes held first (each keeper record, each world's own session by
// the driver's word), then a row for each held process still that identity; a stranger's environment is never opened
const HELD_ROWS = heldTable(held);
// 主开发 r8964 (B): the watch's read holds each world's keeper record (a file read) and asks a world's own session ONCE, after its
// verb — never a command every five seconds through the watch whose law is no command for 130 s; then the held identities re-read
// lane lg-vault-file (主开发 r11593): THE ASK BELOW IS SYNCHRONOUS (askDriverDaemon: a spawnSync of the driver's «session info», up to
// 15 s) and blocks this ONE process — which also SERVES THE PAGES every world's verb opens. Asked while a world's own «open» still waits for
// its page, that daemon answers only after the page, the page only after the ask: a 15 s deadlock that holds every other verb with it
// (two box rows red at 40f0c685e: the second keeper world's verb and the bare verb at 15.1 s, bare's daemon never held). A world's own
// session is asked only once ITS verb has answered (w.T0), so its daemon is free to answer at once
const mayAskSession = (w) => !!(w && w.closeEnv && w.T0 && !w.askedOnce);
const holdForRows = (w) => {
  try { holdBrowserRecords(held, ROOT, [w.dataDir]); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
  if (mayAskSession(w)) { w.askedOnce = true; try { askDriverDaemon(held, { bin: REAL_AB, env: w.closeEnv, roots: ROOT, what: `${w.tag}'s own session` }); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); } }
};
const ownRows = async (worlds) => { for (const w of [].concat(worlds || [])) holdForRows(w); return HELD_ROWS(); };
ok(!mayAskSession({ closeEnv: {}, askedOnce: false }) && mayAskSession({ closeEnv: {}, T0: 1, askedOnce: false }) && !mayAskSession({ closeEnv: {}, T0: 1, askedOnce: true }) && !mayAskSession({ T0: 1 })
  && ((w) => !!(w && w.closeEnv && !w.askedOnce))({ closeEnv: {}, askedOnce: false }),
  'r11593: the watch asks a world\'s own session (a SYNCHRONOUS ask) only once that world\'s verb has answered — never while its «open» still waits on this process\'s page server; RED CONTROL (the guard as it stood): a world whose verb has not answered is asked');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const under = (v, d) => { const s = String(v == null ? '' : v); return s === d || s.startsWith(d + '/'); };
// 主开发 r10222 (B-1279): WHAT THE JUDGE TAKES ON ITS WORD, THE RUN PROVES — the scrub judge reads a member (w.KT, w.BT) as a named temp
// folder without following it to its declaration; each world's folders lie under its root, under the run's own scratch root, and the
// browser folder its driver start names IS the one the product answers (be.tmpDir())
const worldFolderFaults = (w, root = ROOT) => [
  !under(w.D, root) && `its root ${w.D} is not under the run's own ${root}`,
  !under(w.KT, w.D) && `its temp folder ${w.KT} is not under its root`,
  !under(w.BT, w.D) && `its browser folder ${w.BT} is not under its root`,
  w.answerTmp !== w.BT && `the product answers ${w.answerTmp} where the start names ${w.BT}`,
].filter(Boolean);
// the session bus, the display and every VibeSpace / agent-browser setting of the shell this runs in are never handed on
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')
  && !['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY', 'TMPDIR', 'XDG_RUNTIME_DIR'].includes(k))));   // B-1279 (主开发 r8722): through the helper's one scrub (driverEnv)
const skipWhole = (why) => { console.log(`\nSKIP: ${why} — no leg ran on this machine`); process.exit(0); };
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { const h0 = path.join(ROOT, 'v'); fs.mkdirSync(h0, { mode: 0o700 }); ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: { ...BASE_ENV, HOME: h0, TMPDIR: h0 } }).trim() : null; } catch { ver = null; }
if (!ver) skipWhole(`${DRIVER.skip} no real agent-browser resolves on PATH past the shim (the tree's real-driver fence, src/browser-facts.js binaryResolver; PATH=${BASE_ENV.PATH || ''})`);
if (!String(BASE_ENV.PATH || '').split(':').some((d) => d && fs.existsSync(path.join(d, 'Xvfb')))) skipWhole('no Xvfb on PATH — the no-desktop road is the browser CLI\'s own Xvfb');
console.log(`agent-browser: ${REAL_AB} (${ver}) · root ${ROOT} · watch ${WATCH_MS / 1000} s, law ≥ ${LAW_MS / 1000} s, census every ${CENSUS_MS / 1000} s, losses at ${FAST_MS} ms`);

// ── identity: a pid is a process only with its start time (/proc/<pid>/stat field 22); a zombie is not alive ──
const statOf = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const f = s.slice(s.lastIndexOf(')') + 2).split(' '); const st = Number(f[19]); return { state: f[0], ppid: Number(f[1]), st: Number.isFinite(st) ? st : null }; } catch { return null; } };
const MY_START = (statOf(process.pid) || {}).st;
// a red, a throw, a signal: this root's processes are ended by identity before the root itself is removed (scratch.mjs's
// closer runs after every exit listener)
process.on('exit', () => { try { for (const w of Object.values(W)) holdWorld(w); try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket at exit: ${e && e.message}`); } endHeld(held); } catch (e) { console.error(`  the held end at exit: ${e && e.message}`); } try { endRootedProcesses(ROOT); } catch { /* best effort at exit */ } });
for (const sg of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sg, () => process.exit(130));
const isAlive = (id) => { if (!id || !Number.isInteger(id.pid) || id.st == null) return false; const s = statOf(id.pid); return !!s && s.st === id.st && s.state !== 'Z' && s.state !== 'X'; };
const isZombie = (id) => { const s = id ? statOf(id.pid) : null; return !!s && s.st === id.st && s.state === 'Z'; };
const idText = (id) => (id ? `${id.pid}:${id.st}` : 'none');
const ENV_NAMES = ['AGENT_BROWSER_IDLE_TIMEOUT_MS', 'AGENT_BROWSER_SESSION', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_CONFIG', 'AGENT_BROWSER_SOCKET_DIR', 'AGENT_BROWSER_HEADED', 'AGENT_BROWSER_DAEMON', 'HOME', 'XDG_RUNTIME_DIR', 'TMPDIR', 'DISPLAY', 'XAUTHORITY'];
const envOfId = (id) => { if (!isAlive(id)) return null; const e = ownEnvOf({ pid: id.pid, starttime: id.st }, { what: 'the launch env of the held daemon, read at its verb', values: ENV_NAMES }); return e.ok ? Object.fromEntries(Object.entries(e.values).filter(([, v]) => v != null)) : null; };   // B-1279 (主开发 r8939 (4)): the run's own table (heldTable), never the machine's listing
const argvOfId = (id) => { if (!isAlive(id)) return null; let a = null; try { a = fs.readFileSync(`/proc/${id.pid}/cmdline`, 'utf8').replace(/\0+$/, '').split('\0'); } catch { a = null; } return isAlive(id) ? a : null; };
const ownDir = (d) => { try { const st = fs.lstatSync(d); return st.isDirectory() && !st.isSymbolicLink() && st.uid === process.getuid(); } catch { return false; } };

// ── the census: this root's processes only (argv or the daemon's env naming a world's folder, and their children) ──
async function census(worlds, rowsP = null) {
  const rows = await (rowsP || ownRows(worlds)); const out = new Map();   // B-1279 (主开发 r8939 (4)): the run's own table (heldTable), never the machine's listing
  for (const w of worlds) {
    const mine = (r) => (r.argv || []).some((x) => String(x).split('=').some((v) => under(v, w.D))) || Object.values(r.env || {}).some((x) => under(x, w.D));
    const keep = new Set(rows.filter(mine).map((r) => r.pid));
    for (let n = 0; n < 3; n++) for (const r of rows) if (keep.has(r.ppid)) keep.add(r.pid);
    out.set(w.tag, rows.filter((r) => keep.has(r.pid) && r.starttime != null && MY_START != null && r.starttime >= MY_START));
  }
  return out;
}

// ── a loopback page (no vendor) on a free port ──
const PORT = await freePort();
const pages = http.createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(`<!doctype html><title>EL ${req.url}</title><p>the page at ${req.url}</p>`); }).listen(PORT, '127.0.0.1');
const U = (p) => `http://127.0.0.1:${PORT}${p}`;
// 主开发 r10222 / r10228 (B-1279): EACH START's ENV BYTE FOR BYTE — a start's env with its temp folder NAMED at the start (r10130's form)
// against the same env as it was, COMPARED AT EVERY START (r10228): silent when equal, red with the kind and the call when not; the
// names printed once a kind (no value); the starts compared, a kind, counted in one closing line
const envSaid = new Map(), envUnequal = [];
const envUnequalWords = (kind, call, k, before, after) => (JSON.stringify(before) === JSON.stringify(after) ? '' : `r10228: the ${kind}'s env at its start ${k} (${call}) is NOT byte for byte what it was (every name, every value, their order)`);
const envNamesLeg = (kind, call, before, after) => { const n = (e) => Object.keys(e || {}).join(' '), k = (envSaid.get(kind) || 0) + 1; envSaid.set(kind, k);
  if (k === 1) { console.log(`  · r10222 the ${kind}'s env, names BEFORE: ${n(before)}`); console.log(`  · r10222 the ${kind}'s env, names AFTER:  ${n(after)}`); }
  const red = envUnequalWords(kind, call, k, before, after); if (red) { envUnequal.push(`${kind}: ${call}`); ok(false, red, { before: n(before), after: n(after) }); } };
const callOf = (args) => args.map((a) => String(a).replace(/^http:\/\/127\.0\.0\.1:\d+/, '')).join(' ');   // the call as said (the page's port dropped)
const ab = (args, w, env, timeout = 60000) => new Promise((resolve) => { const t0 = Date.now(); envNamesLeg('driver helper', `${callOf(args)} (${w.tag})`, driverEnv(env, { roots: [ROOT] }), driverEnv(env, { roots: [ROOT], tmp: w.BT })); execFile(REAL_AB, args, { env: driverEnv(env, { roots: [ROOT], tmp: w.BT }), encoding: 'utf8', timeout }, (err, so, se) => resolve({ ok: !err, ms: Date.now() - t0, whole: String(so || '').trim(), out: String(so || '').trim().slice(-300), err: (String(se || '') + (err ? ' ' + String(err.message) : '')).trim().slice(-500) })); });

// ── a world: a private home, runtime dir, temp dir and data dir under the root ──
const KEYS = { law: 'bk-0000e1f1', ctl: 'bk-0000e1c2', bare: 'bk-0000e1b3', again: 'bk-0000e1a4', before: 'bk-0000e1b5' };
const LIVE = new Set(Object.values(KEYS)); // every stand-in conversation is running for the whole watch
function world(tag, SET) {
  const D = path.join(ROOT, tag), KH = path.join(D, 'h'), KXD = path.join(D, 'x'), KT = path.join(D, 't');
  const BT = path.join(D, 'data', 'browser-env', 'tmp');   // 主开发 r10222: the browser folder the product answers for this world (src/browser-profiles.js browserTmpDir: <dataDir>/browser-env/tmp while it fits)
  for (const d of [path.join(KH, '.agent-browser'), KXD, KT, path.join(D, 'data'), path.join(D, 's')]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  // B-9dd0 unit 2 (line 107; the coordinator's r624): every Chrome this suite's driver launches carries scripts/scratch.mjs
  // CHROME_QUIET — through THIS world's own user config (the driver's `args`, which the spawn composer layers into every launch
  // config it writes): this run's Chrome never takes the background network roads. The product's launch is not touched.
  fs.writeFileSync(path.join(KH, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs(...CHROME_QUIET) }), { mode: 0o600 });
  const journal = [], calls = [];
  const line = (lvl) => (...a) => journal.push({ at: Date.now(), lvl, m: a.map((x) => (typeof x === 'string' ? x : x && x.message ? x.message : JSON.stringify(x))).join(' ') });
  return { tag, key: KEYS[tag], Kmod: K, D, KH, KXD, KT, BT, dataDir: path.join(D, 'data'), env: { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, TMPDIR: KT }, SET, setting: (k) => SET[k], journal, calls,
    log: { log: line('log'), warn: line('warn'), error: line('error'), info: line('info') }, r: { tag }, T0: null, tStart: null, daemon: null, chrome: null, xvfb: null, gone: {}, newDaemons: new Map() };
}
/** Every driver call the keeper makes, as made (method, argv of an exec, its answer's ok) — the runtime itself is the
 *  production one (the daemon's TMPDIR under the data dir, no CLI pin on a fresh data dir). */
function tapRuntime(rt, calls) {
  const proxy = new Proxy(rt, { get(t, k, rcv) {
    const v = Reflect.get(t, k, rcv); if (typeof v !== 'function') return v;
    return function tapped(...a) {
      const c = { at: Date.now(), m: String(k) }; if (k === 'exec' && Array.isArray(a[1])) c.argv = a[1].map(String).slice(0, 6); calls.push(c);
      const out = v.apply(proxy, a);
      if (out && typeof out.then === 'function') out.then((x) => { c.ms = Date.now() - c.at; c.ok = x && typeof x === 'object' ? x.ok : undefined; }, (e) => { c.ms = Date.now() - c.at; c.threw = String(e && e.message).slice(0, 160); });
      return out;
    };
  } });
  return proxy;
}
const tmpOnce = (w) => () => { if (!w.tmp) w.tmp = Ff.makeBrowserTmpDir({ dataDir: w.dataDir, log: w.log }); return w.tmp; };
const composer = (w) => BE.create({ ...socketPlaces(), dataDir: w.dataDir, serverSetting: w.setting, homeDir: w.KH, env: w.env, log: w.log, socketDirBase: path.join(w.D, 's'), facts: Ff.createBrowserFacts({ env: driverEnv(w.env, { roots: [ROOT], tmp: w.KT }), pinned: Ff.cliPinReader(w.dataDir) }) });
const factsEnvLeg = (w) => envNamesLeg('facts', w.tag, driverEnv(w.env, { roots: [ROOT] }), driverEnv(w.env, { roots: [ROOT], tmp: w.KT }));   // 主开发 r10228: the facts' start (the composer's, the line above), compared at EACH composer call
const pick = (env, names) => Object.fromEntries(names.filter((k) => env && env[k] !== undefined).map((k) => [k, env[k]]));

/** law / ctl: the keeper's road, as production runs it. */
async function keeperArm(w, K = w.Kmod) {
  const r = w.r;
  try {
    factsEnvLeg(w);
    const be = composer(w);
    const res = await be.envFor({ browserKey: w.key, cwd: w.D });
    r.variant = res.variant; r.pairs = res.pairs.slice(); r.fallbacks = res.fallbacks || [];
    const kk = K.create({ ...socketPlaces(), dataDir: w.dataDir, homeDir: w.KH, env: () => w.env, serverSetting: w.setting, liveKeys: () => LIVE, log: w.log, install: false,
      runtime: tapRuntime(Ff.createBrowserRuntime({ env: driverEnv(w.env, { roots: [ROOT] }), log: w.log, pinned: () => null, tmpDir: tmpOnce(w) }), w.calls),
      daemonTable: async () => (await census([w])).get(w.tag) || [] });
    w.kk = kk;
    if (typeof kk.boot === 'function') await kk.boot();
    w.tStart = Date.now();
    const e = await kk.ensureEphemeral({ browserKey: w.key, sessionId: 'sess-' + w.tag, envPairs: res.pairs, sessionName: 'life ' + w.tag, variant: res.variant });
    r.readyMs = Date.now() - w.tStart; w.profileId = e.profile && e.profile.id;
    const rec = kk._reg().browsers[w.profileId] || {};
    r.state = rec.state; r.recIdleMs = rec.idleMs; r.display = rec.display ? { rung: rec.display.rung || null, fallback: rec.display.fallback || null, envKeys: Object.keys(rec.display.env || {}) } : null;
    w.daemon = Number.isInteger(rec.pid) && rec.starttime != null ? { pid: rec.pid, st: rec.starttime } : null;
    // THE VERB — the agent's command: /resolve's answer for an ephemeral (the route's envBasis: the spawn pairs, the
    // keeper's socket root, the daemon's TMPDIR, the file its browser was launched with), turned into the child's env by
    // the shipped CLI's own PURE builder
    const sr = kk.socketRootOf(res.pairs);
    const answer = { ok: true, kind: 'ephemeral', env: res.pairs, spawnEnv: res.pairs.filter((kv) => /^AGENT_BROWSER_[A-Z_]+=/.test(kv)), socketDir: sr.socketDir, runtimeDir: sr.runtimeDir, tmpDir: be.tmpDir(), config: kk.configFileFor({ ephemeral: true, pairs: res.pairs }) };
    const built = V.childEnv({ ...w.env, ...S.pairsToEnv(res.pairs) }, answer, { home: w.KH, uid: process.getuid(), ownDir });
    r.verbEnv = pick(built.env, ENV_NAMES); r.needsConfig = built.needsConfig;
    w.answerTmp = answer.tmpDir;   // r10222: the folder the product answers for this world's browser
    w.built = built.env;
    r.verb = await ab(['open', U('/' + w.tag)], w, built.env);
    w.T0 = Date.now(); r.verbAtMs = w.T0 - w.tStart;
  } catch (e) { r.threw = String((e && e.stack) || e).slice(0, 1400); }
}
/** bare: the same composer's pairs and the same no-desktop window, no keeper — the CLI starts its own daemon. */
async function bareArm(w) {
  const r = w.r;
  try {
    factsEnvLeg(w);
    const be = composer(w);
    const res = await be.envFor({ browserKey: w.key, cwd: w.D });
    r.variant = res.variant; r.pairs = res.pairs.slice();
    const pe = S.pairsToEnv(res.pairs);
    const sr = B.socketRootFor({ home: w.KH, xdgRuntimeDir: w.KXD, socketDir: typeof pe.AGENT_BROWSER_SOCKET_DIR === 'string' ? pe.AGENT_BROWSER_SOCKET_DIR : null });
    const answer = { ok: true, kind: 'none', env: [], spawnEnv: res.pairs.filter((kv) => /^AGENT_BROWSER_[A-Z_]+=/.test(kv)), socketDir: sr.root, runtimeDir: w.KXD, tmpDir: be.tmpDir() };
    const built = V.childEnv({ ...w.env, ...pe }, answer, { home: w.KH, uid: process.getuid(), ownDir });
    built.env.AGENT_BROWSER_HEADED = '1'; // a window asked for, no DISPLAY, Xvfb on PATH ⇒ the CLI's own Xvfb (src/browser-display.js)
    r.verbEnv = pick(built.env, ENV_NAMES); r.needsConfig = built.needsConfig; w.closeEnv = built.env;
    w.tStart = Date.now();
    w.answerTmp = answer.tmpDir;   // r10222: the folder the product answers for this world's browser
    r.verb = await ab(['open', U('/bare')], w, built.env);
    w.T0 = Date.now(); r.verbAtMs = w.T0 - w.tStart;
    const ds = O.daemonsFromRows((await census([w])).get(w.tag) || []);
    r.daemonsAfterVerb = ds.map((d) => `${d.pid}:${d.starttime}`);
    w.daemon = ds.length === 1 ? { pid: ds[0].pid, st: ds[0].starttime } : null;
  } catch (e) { r.threw = String((e && e.stack) || e).slice(0, 1400); }
}

const W = { law: world('law', {}), ctl: world('ctl', { 'browser.idleTimeoutMs': CTL_IDLE_MS }), bare: world('bare', {}) };
const ARMS = Object.values(W);
const off = (w, t) => (w.T0 ? `${((t - w.T0) / 1000).toFixed(2)} s` : '?');
const launched = (w) => (w.r.launchEnv || {}).AGENT_BROWSER_IDLE_TIMEOUT_MS;
// the watches' census: ONE /proc walk shared by the three within a second (each keeper's own census walks fresh)
let rowsAt = 0, rowsP = null;
const rowsNow = () => { if (!rowsP || Date.now() - rowsAt > 1000) { rowsAt = Date.now(); rowsP = ownRows(ARMS); } return rowsP; };   // B-1279 (主开发 r8939 (4)): the run's own table (heldTable), never the machine's listing
/** What the daemon was REALLY launched with, read at its verb: its /proc environ and argv, the config it names, its
 *  Chrome and Xvfb (by pid + start time). */
async function captureLaunch(w) {
  const r = w.r; if (!w.daemon) return;
  const d = O.daemonsFromRows((await census([w])).get(w.tag) || []).find((x) => x.pid === w.daemon.pid && x.starttime === w.daemon.st);
  const c = d ? (d.chrome.find((x) => x.dir) || d.chrome[0] || null) : null; const x = d ? d.xvfb[0] || null : null;
  w.chrome = c && c.starttime != null ? { pid: c.pid, st: c.starttime } : null; w.xvfb = x && x.starttime != null ? { pid: x.pid, st: x.starttime } : null;
  r.chromeDir = c ? c.dir : null;
  r.launchEnv = envOfId(w.daemon); r.argv = argvOfId(w.daemon); r.aliveAtVerb = isAlive(w.daemon);
  const cfg = r.launchEnv && r.launchEnv.AGENT_BROWSER_CONFIG;
  if (cfg && under(cfg, ROOT)) { try { r.config = JSON.parse(fs.readFileSync(cfg, 'utf8')); } catch (e) { r.config = { unreadable: String(e && e.message) }; } }
}
function printLaunch(w) {
  const r = w.r;
  console.log(`[${w.tag}] ${r.threw ? 'THREW ' + r.threw : `rung ${r.variant || '?'} · pairs ${JSON.stringify(r.pairs || [])} · verb ${r.verb ? (r.verb.ok ? 'ok' : 'FAILED ' + r.verb.err) : '?'} ${r.verb ? r.verb.ms + ' ms' : ''} (at ${r.verbAtMs} ms from its start${r.readyMs != null ? `, the keeper ready at ${r.readyMs} ms` : ''})`}`);
  console.log(`[${w.tag}]   daemon ${idText(w.daemon)} · chrome ${idText(w.chrome)}${r.chromeDir ? ' (' + r.chromeDir + ')' : ''} · xvfb ${idText(w.xvfb)}${r.display ? ` · display ${JSON.stringify(r.display)}` : ''}${r.recIdleMs != null ? ` · record idleMs ${r.recIdleMs}` : ''}`);
  console.log(`[${w.tag}]   LAUNCHED WITH (its /proc environ): ${JSON.stringify(r.launchEnv || null)}`);
  console.log(`[${w.tag}]   argv ${JSON.stringify(r.argv || null)} · config ${JSON.stringify(r.config || null).slice(0, 700)}`);
  console.log(`[${w.tag}]   the verb's env (V.childEnv): ${JSON.stringify(r.verbEnv || null)}${r.needsConfig ? ' · needsConfig (the CLI would compose one)' : ''}`);
}
const leftOf = (w) => {
  const out = []; let n = 0;
  const walk = (d, depth) => { if (depth > 9 || n > 6000) return; let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) { n++; const p = path.join(d, e.name); if (e.isDirectory()) { walk(p, depth + 1); continue; }
      const rel = path.relative(w.D, p); const interesting = /\.(log|dmp|pid|sock)$|crash|dump|minidump|\.(stderr|stdout)$/i.test(rel) || /^x\/|^h\/\.agent-browser\//.test(rel) || e.isSocket();
      if (!interesting) continue; let st = null; try { st = fs.lstatSync(p); } catch { st = null; }
      out.push({ f: rel, bytes: st ? st.size : null, mtime: st ? off(w, st.mtimeMs) : null, sock: e.isSocket() || undefined }); } };
  walk(w.D, 0);
  const tails = out.filter((x) => /\.log$|\.(stderr|stdout)$/i.test(x.f)).slice(0, 4).map((x) => { let t = ''; try { t = fs.readFileSync(path.join(w.D, x.f), 'utf8').slice(-700); } catch { t = '(unreadable)'; } return { f: x.f, tail: t }; });
  return { files: out.slice(0, 60), more: Math.max(0, out.length - 60), tails };
};
const sayLoss = (w, what, id, t) => {
  w.gone[what] = { at: t, ms: t - w.T0, id: idText(id), zombie: isZombie(id) };
  console.log(`[${w.tag}] LOSS +${off(w, t)}: its ${what} ${idText(id)} is gone${w.gone[what].zombie ? ' (a zombie its parent has not reaped)' : ''} (${((t - w.tStart) / 1000).toFixed(2)} s after its start)`);
  if (what === 'daemon') {
    const acts = w.calls.filter((c) => c.at >= w.T0 && c.at <= t);
    console.log(`[${w.tag}]   the keeper's driver calls since the verb, up to the loss: ${JSON.stringify(acts.map((c) => ({ at: off(w, c.at), m: c.m, argv: c.argv, ok: c.ok, ms: c.ms, threw: c.threw })))}`);
    console.log(`[${w.tag}]   the keeper's journal since the verb, up to the loss: ${JSON.stringify(w.journal.filter((j) => j.at >= w.T0 && j.at <= t + 300).map((j) => `+${off(w, j.at)} ${j.lvl} ${j.m}`))}`);
    w.left = leftOf(w);
    console.log(`[${w.tag}]   what its world holds now: ${JSON.stringify(w.left).slice(0, 3600)}`);
  }
};
/** ONE arm's watch, from its own verb: no command for 130 s — losses at 250 ms, the census every 5 s. */
async function watchArm(w) {
  if (!w.T0 || !w.daemon) return;
  let nextCensus = 0;
  for (;;) {
    const t = Date.now(); if (t - w.T0 >= WATCH_MS) break;
    for (const [what, id] of [['daemon', w.daemon], ['chrome', w.chrome], ['xvfb', w.xvfb]]) if (id && !w.gone[what] && !isAlive(id)) sayLoss(w, what, id, t);
    if (t >= nextCensus) {
      nextCensus = t + CENSUS_MS;
      const ds = O.daemonsFromRows((await census([w], rowsNow())).get(w.tag) || []);
      for (const d of ds) { const k = `${d.pid}:${d.starttime}`; if (k !== idText(w.daemon) && !w.newDaemons.has(k)) { w.newDaemons.set(k, { at: t, startedAt: d.startedAt }); console.log(`[${w.tag}] NEW DAEMON in its root +${off(w, t)}: ${k} (started ${((d.startedAt - w.T0) / 1000).toFixed(1)} s after the verb) · env ${JSON.stringify(d.env)}`); } }
      const rec = w.kk && w.profileId ? (w.kk._reg().browsers[w.profileId] || {}) : null;
      console.log(`[${w.tag}] +${off(w, t)} daemon ${idText(w.daemon)} ${isAlive(w.daemon) ? 'alive' : 'GONE'} · chrome ${idText(w.chrome)} ${w.chrome ? (isAlive(w.chrome) ? 'alive' : 'GONE') : ''} · xvfb ${idText(w.xvfb)} ${w.xvfb ? (isAlive(w.xvfb) ? 'alive' : 'GONE') : ''} · daemons in its root ${ds.length}${rec ? ` · keeper ${rec.state}${rec.note ? ' «' + rec.note + '»' : ''}` : ''}`);
    }
    await sleep(FAST_MS);
  }
}
const runArm = async (w, setup) => { await setup(w); try { await captureLaunch(w); } catch (e) { w.r.captureThrew = String(e && e.message); } holdWorld(w); printLaunch(w); await watchArm(w); };   // B-1279: held while its browser lives
console.log(`— three worlds side by side (law · ctl · bare), each its own home, runtime dir, data dir and stand-in conversation; each watch starts at its own verb: no command for ${WATCH_MS / 1000} s (offsets are from that arm's verb)`);
await Promise.all([runArm(W.law, keeperArm), runArm(W.ctl, keeperArm), runArm(W.bare, bareArm)]);

{
  // B-9dd0 unit 2 (line 107): the Chrome each daemon launches is quiet — its config's `args` carry CHROME_QUIET (this world's own user config)
  const argsOf = (w) => { const a = w.r.config && w.r.config.args; return Array.isArray(a) ? a.map(String) : String(a || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean); };
  // B-8695 (主开发 r4458): THE LAW IS WHAT THE BUILDER HANDS, read as the driver reads the line — every entry of scripts/scratch.mjs
  // driverArgs(...CHROME_QUIET) (the quiet switches; CHROME_QUIET's own names rule swapped for the driver's ONE rule, DRIVER_NAMES) present
  // in each daemon's config, each by name. Counting CHROME_QUIET's ten was red under any driver line: its tenth, chromeNames(), holds «, »
  // and never reaches the driver whole (the joined line of 2.369.419 cut it into pieces as well)
  const WANT = argsOf({ r: { config: { args: driverArgs(...CHROME_QUIET) } } });
  const carried = (got) => ({ has: WANT.filter((x) => got.includes(x)).length, of: WANT.length, names: got.includes(DRIVER_NAMES), missing: WANT.filter((x) => !got.includes(x)) });
  const quiet = ARMS.map((w) => ({ arm: w.tag, ...carried(argsOf(w)) }));
  ok(WANT.includes(DRIVER_NAMES) && WANT.length === CHROME_QUIET.length && quiet.every((x) => x.has === x.of && x.names), `the quiet switches and the driver's ONE names rule ride every launch: each daemon's config carries what scripts/scratch.mjs driverArgs hands (${quiet.map((x) => `${x.arm} ${x.has}/${x.of}`).join(', ')}; DRIVER_NAMES in each: ${quiet.every((x) => x.names)})`, quiet);
  // CONTROL (the same check, no clock): a line built with ANY one of the builder's entries cut — the names rule among them — is red
  const cuts = WANT.map((e) => carried(WANT.filter((x) => x !== e)));
  ok(cuts.length === WANT.length && cuts.every((c) => c.has === c.of - 1 && c.missing.length === 1) && !carried(WANT.filter((x) => x !== DRIVER_NAMES)).names, `CONTROL: a config whose line lacks any one of the builder's ${WANT.length} entries (the names rule among them) is red by the same check`, cuts.map((c) => c.missing[0]));
}
ok(!!(!W.law.r.threw && W.law.r.state === 'ready' && W.law.r.aliveAtVerb && W.law.r.verb && W.law.r.verb.ok),
  `law: the REAL keeper started the conversation's browser on the production road (rung ${W.law.r.variant}), its daemon ${idText(W.law.daemon)} recorded, the agent's verb ran`, W.law.r);
ok(!!(!W.ctl.r.threw && W.ctl.r.state === 'ready' && W.ctl.r.aliveAtVerb && W.ctl.r.verb && W.ctl.r.verb.ok),
  `ctl: the same road with browser.idleTimeoutMs = ${CTL_IDLE_MS} ms, its daemon ${idText(W.ctl.daemon)} recorded, the verb ran`, W.ctl.r);
ok(!!(!W.bare.r.threw && W.bare.daemon && W.bare.r.aliveAtVerb && W.bare.r.verb && W.bare.r.verb.ok),
  `bare: the driver alone started ONE daemon on the verb (${idText(W.bare.daemon)}; in its root: ${JSON.stringify(W.bare.r.daemonsAfterVerb || [])})`, W.bare.r);
ok(String(launched(W.law)) === String(B.DEFAULT_IDLE_TIMEOUT_MS) && String(launched(W.bare)) === String(B.DEFAULT_IDLE_TIMEOUT_MS) && String(launched(W.ctl)) === String(CTL_IDLE_MS),
  `THE LAUNCHED VALUE, read from each daemon's /proc environ at its verb: law AGENT_BROWSER_IDLE_TIMEOUT_MS=${launched(W.law)}, bare ${launched(W.bare)} (the default ${B.DEFAULT_IDLE_TIMEOUT_MS}), ctl ${launched(W.ctl)} (the control's ${CTL_IDLE_MS})`,
  { law: W.law.r.launchEnv, ctl: W.ctl.r.launchEnv, bare: W.bare.r.launchEnv });
{
  for (const w of ARMS) ok(worldFolderFaults(w).length === 0, `r10222: world ${w.tag}'s temp folders named at its starts lie under its root (${w.D}), under the run's own scratch root; the browser folder its driver start names is the one the product answers`, worldFolderFaults(w));
  { const pD = path.join(ROOT, 'planted'), planted = { tag: 'planted', D: pD, KT: path.join(path.dirname(ROOT), `${path.basename(ROOT)}-elsewhere`, 't'), BT: path.join(pD, 'data', 'browser-env', 'tmp') }; planted.answerTmp = planted.BT;
    ok(worldFolderFaults(planted).length === 1 && /its temp folder .* is not under its root/.test(worldFolderFaults(planted)[0]), 'r10222 RED: a world whose temp folder is planted outside its root fails the leg', worldFolderFaults(planted)); }
  const named = ARMS.filter((w) => w.r.launchEnv).flatMap((w) => ['HOME', 'XDG_RUNTIME_DIR', 'TMPDIR', 'AGENT_BROWSER_CONFIG', 'AGENT_BROWSER_SOCKET_DIR', 'XAUTHORITY'].filter((k) => w.r.launchEnv[k] !== undefined).map((k) => ({ arm: w.tag, k, v: w.r.launchEnv[k], mine: under(w.r.launchEnv[k], w.D) })));
  ok(named.length >= 9 && named.every((x) => x.mine) && ARMS.every((w) => !w.r.chromeDir || under(w.r.chromeDir, w.D)),
    `only what it started: every folder each daemon names (${named.length} — HOME, XDG_RUNTIME_DIR, TMPDIR, its config, its socket dir, its X authority) and each Chrome's profile dir lie under its own world in this run's root`, named.filter((x) => !x.mine));
}

// ── every keeper line and every driver call, as offsets from the verb ──
for (const w of ARMS) {
  if (w.kk) {
    console.log(`[${w.tag}] the keeper's journal (${w.journal.length} line(s)): ${JSON.stringify(w.journal.slice(-80).map((j) => `${w.T0 ? (j.at >= w.T0 ? '+' : '') + off(w, j.at) : '?'} ${j.lvl} ${j.m}`)).slice(0, 9000)}`);
    console.log(`[${w.tag}] the keeper's driver calls (${w.calls.length}): ${JSON.stringify(w.calls.map((c) => ({ at: w.T0 ? off(w, c.at) : '?', m: c.m, argv: c.argv, ok: c.ok, ms: c.ms, threw: c.threw })))}`);
  }
}
const recOf = (w) => (w.kk && w.profileId ? { ...(w.kk.browserOf(w.profileId) || {}) } : null);
const L = W.law, C = W.ctl, Bw = W.bare;
const lawRec = recOf(L), ctlRec = recOf(C);
const lived = (w) => !!w.T0 && !!w.daemon && (!w.gone.daemon || w.gone.daemon.ms >= LAW_MS); // alive at the law's mark (the watch runs on past it)
const place = (w) => (w.gone.daemon ? `LOST at +${(w.gone.daemon.ms / 1000).toFixed(2)} s — first gone: ${Object.entries(w.gone).sort((a, b) => a[1].at - b[1].at).map(([k, v]) => `${k} +${(v.ms / 1000).toFixed(2)} s`).join(', ')}; a new daemon in its root: ${w.newDaemons.size ? [...w.newDaemons.keys()].join(', ') : 'none'}`
  : `alive through ${w.T0 ? ((Date.now() - w.T0) / 1000).toFixed(1) : '?'} s (daemon ${idText(w.daemon)}, chrome ${w.gone.chrome ? 'GONE +' + (w.gone.chrome.ms / 1000).toFixed(2) + ' s' : 'alive'}, xvfb ${w.gone.xvfb ? 'GONE +' + (w.gone.xvfb.ms / 1000).toFixed(2) + ' s' : 'alive'}); a new daemon in its root: ${w.newDaemons.size ? [...w.newDaemons.keys()].join(', ') : 'none'}`);
for (const w of ARMS) console.log(`PLACE [${w.tag}] launched with AGENT_BROWSER_IDLE_TIMEOUT_MS=${launched(w)} · ${place(w)}`);
ok(lived(L), `THE LAW (law): with no command, the keeper's ephemeral daemon ${idText(L.daemon)} lives ≥ ${LAW_MS / 1000} s after its verb (launched with ${launched(L)} ms) — ${place(L)}`, { gone: L.gone, newDaemons: [...L.newDaemons.keys()], left: L.left });
ok(!!(lawRec && lawRec.state === 'ready' && !lawRec.endedEarly), `law: the keeper still holds it ready at the end of the watch (state ${lawRec && lawRec.state}${lawRec && lawRec.note ? ', «' + lawRec.note + '»' : ''})`, lawRec && { state: lawRec.state, note: lawRec.note, endedEarly: lawRec.endedEarly, stoppedBy: lawRec.stoppedBy, lastError: lawRec.lastError });
{
  const g = C.gone.daemon;
  const acts = g ? C.calls.filter((c) => c.at >= C.T0 && c.at <= g.at && /^(close|closeAll|stop|kill|end|exec)/i.test(c.m)) : [];
  const ends = g ? C.journal.filter((j) => j.at >= C.T0 && j.at <= g.at && /ended the browser daemon|\breleased\b/.test(j.m)) : [];
  ok(!!g && g.ms >= CTL_FROM_MS && g.ms <= CTL_BY_MS && !acts.length && !ends.length && !C.newDaemons.size,
    `THE CONTROL (ctl): launched with ${launched(C)} ms, its daemon ${idText(C.daemon)} is gone ${g ? '+' + (g.ms / 1000).toFixed(2) + ' s' : 'NEVER (alive through the watch)'} after its verb (bound ${CTL_FROM_MS / 1000}–${CTL_BY_MS / 1000} s) with no keeper act before it — placed as the driver's own idle-out; the keeper's words after: «${(ctlRec && ctlRec.note) || ''}»`,
    { gone: C.gone, acts, ends: ends.map((j) => j.m), newDaemons: [...C.newDaemons.keys()], left: C.left });
}
ok(lived(Bw), `THE BARE DRIVER (bare): no keeper, the same pairs and window — its daemon ${idText(Bw.daemon)} lives ≥ ${LAW_MS / 1000} s after its verb (launched with ${launched(Bw)} ms) — ${place(Bw)}`, { gone: Bw.gone, newDaemons: [...Bw.newDaemons.keys()], left: Bw.left });

// ── PART TWO, row B-a756 (主开发 r18500, r18504, r18507; lane bl-fleet): CLOSED AND OPENED AGAIN AT ONCE, TEN TIMES WITH A LIVE VIEW ON IT AND TEN WITHOUT ──
// The agent closes its browser and opens it again with nothing between the two, as its tool runs the two commands: the start asked of the keeper, the driver's program, its answer told to the
// keeper. The live view is the hub's own road: the port asked, the stream taken, the picture's size told, and the port asked again as soon as the stream is cut off. World `again` is the
// product and is judged. World `before` is a changed copy of the keeper without the cures, as the release had it: it is PRINTED and judged by nobody, for whether the crack shows is the
// machine's affair (seen once, on a machine without a display). MEASURED on the way: how long a driver lives behind the answer of its close
// IT SPEAKS AS IT GOES (主开发 r18728): its first run on the box stood still after ten rounds and was ended by the runner at its ten minutes without a word of which world it was. So: one line as each
// round is over; the product ends at its first failure, red, with the keeper's words of that round and what stands; the copy ends at its first failure that lasts (the same command twice), which is all
// there is to learn from it; the part has a bound of its own, each command too; at the bound, or at an end from outside, each world says what it has
// LEFT OUT, by name: a world whose DISPLAY names a display that is gone. Every start of this suite goes through the one scrub (driverEnv, B-1279), which takes DISPLAY and WAYLAND_DISPLAY away, so
// such a world cannot be formed here. The pairs that the agent's door adds are handed to each command as the door does and printed; blank ones and none are the same to the driver (src/browser-display.js)
const ROUNDS = 10, PART_MS = 200e3, AGAIN = { again: world('again', {}), before: world('before', {}) }, MC = mutantCopies('ephlife', new URL('..', import.meta.url).pathname);
AGAIN.again.cures = true; Object.assign(W, AGAIN);   // an early end of this process holds what they started too
AGAIN.before.Kmod = MC.load('src/server/browser-keeper.js', [
  ['const c = closings.get(profileId), from = Date.now(); if (!c) return Promise.resolve(0);', 'return Promise.resolve(0);', 'no wait behind a close'],
  ['if (!e || !closings.has(e.profileId)) return true;', 'return true;', 'a live view asks at once'],
  ['if (!e || !e.earlyExit || stopping.has(profileId)) throw e;', 'throw e;', 'one start alone'],
  ['&& await endsEmptyAt(rec, p, info, !!again)) info =', '&& false) info =', 'an empty driver is joined'],
].reduce((t, [from, to, what]) => anchored(t, from, to, what), fs.readFileSync(new URL('../src/server/browser-keeper.js', import.meta.url), 'utf8')), 'before');
// what an open takes on this machine is what part one measured (its slowest: the hub's own start, or the command): ten times that is the bound of one call of the driver's program, 8 s at least, 20 s at most;
// a whole command has that and the hub's own bounded wait and second start
const OPEN_MS = Math.max(...ARMS.map((w) => Math.max(w.r.readyMs || 0, (w.r.verb && w.r.verb.ms) || 0))), CALL_MS = Math.min(20000, Math.max(8000, 10 * OPEN_MS)), WHOLE_MS = CALL_MS + 12000;
const within = (p, ms, over) => { let timer; return Promise.race([p, new Promise((r) => { timer = setTimeout(() => r(over), ms); })]).finally(() => clearTimeout(timer)); };
/** ONE COMMAND of the agent, as its tool runs it; `once`: it is the second run already, of a command let through then */
async function runs(w, argv, once = 0) {
  const closes = argv[0] === 'close', sessionId = 'sess-' + w.tag, since = once || Date.now(); let e;
  try { e = await w.kk.ensureEphemeral({ browserKey: w.key, sessionId, envPairs: w.r.pairs, sessionName: 'life ' + w.tag, variant: w.r.variant, ...(once ? { since, single: true } : {}) }); } catch (x) { return { ok: false, refused: x.code || 'threw', said: String(x && x.message).slice(0, 240) }; }
  if (closes && w.cures) w.kk.closeBegins(w.profileId);   // as the door does when its answer leaves
  const shown = (e.browser && e.browser.display && e.browser.display.env) || {}; w.shown = Object.entries(shown).map(([k, v]) => `${k}=${v}`);   // the display pairs of the door's answer
  const a = await ab(argv, w, { ...w.built, ...shown }, CALL_MS), early = a.ok ? null : BS.earlyExitOf(`${a.out}\n${a.err}`);
  w.kk.audit({ sessionId, browserKey: w.key, profileId: w.profileId, verb: argv[0], ok: a.ok });
  if (early && w.cures) { const m = await w.kk.earlyExitMet(w.profileId, { code: early.code, closes, since }); if (m.taken && closes) return { ok: true, early: early.code }; if (m.taken && !once) return { ...(await runs(w, argv, since)), again: true, early: early.code }; }
  return { ok: a.ok, early: early ? early.code : null, waited: e.waited || 0, said: a.ok ? null : a.err.slice(-240) };
}
/** …bounded, timed, and in words: → its answer + { verb, s } */
async function command(w, argv) { const t = Date.now(), over = { ok: false, refused: 'no answer', said: `nothing came back within ${WHOLE_MS / 1000} s` }; const r = await within(runs(w, argv).catch((e) => ({ ok: false, refused: 'threw', said: String((e && e.message) || e).slice(0, 240) })), WHOLE_MS, over); return { ...r, verb: argv[0], s: ((Date.now() - t) / 1000).toFixed(2) }; }
const inWords = (x) => `${x.verb} ${x.s} s ${x.ok ? 'ok' : `FAILED (${x.refused || 'the driver'}) «${String(x.said || '').slice(0, 200)}»`}${x.early ? `, exited early with code ${x.early}` : ''}${x.again ? ', and ran again on a new one' : ''}${x.waited ? `, waited ${x.waited} ms` : ''}`;
/** which driver answers in this world's session now, by its own word (`session info` starts none) */
async function driverOf(w) { const a = await ab(['session', 'info', '--json'], w, w.built, 5000); let d = null; try { d = JSON.parse(a.whole.split('\n').pop()).data; } catch { return `not read (${a.ok ? 'no word' : 'no answer'})`; } return d && d.active ? `${d.pid}${d.runtime ? (d.runtime.browserLaunched === false ? ' with no browser' : '') : ' that does not answer'}` : 'none'; }
/** what stands in this world now, its record, and the keeper's words since `from` */
async function tells(w, from) {
  try { askDriverDaemon(held, { bin: REAL_AB, env: w.built, roots: ROOT, what: `${w.tag}'s own session`, timeoutMs: 5000 }); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }   // one that no record names is held too (at the end of a world alone: the ask blocks this process, which serves the pages)
  const rec = w.kk._reg().browsers[w.profileId] || {}, ds = O.daemonsFromRows((await census([w])).get(w.tag) || []);
  w.stands = { drivers: ds.map((d) => ({ driver: `${d.pid}:${d.starttime}`, browsers: d.chrome.length, displays: d.xvfb.length })), record: { state: rec.state || null, driver: `${rec.pid || '?'}:${rec.starttime || '?'}`, empty: !!rec.empty, said: rec.lastError || rec.note || null } };
  w.keeper = w.journal.slice(from).map((j) => j.m.slice(0, 260)).slice(-14);
}
/** a live view on this world's browser */
function viewOn(w) {
  const v = { taken: 0, cut: 0, on: false, stop: false, sock: null }, target = { ok: true, kind: 'ephemeral', ns: `vs-${w.key}`, envPairs: w.r.pairs };
  const run = (async () => { while (!v.stop) {
    const p = await w.kk.streamPortFor(target).catch(() => null); if (v.stop) break;   // it was ended while it asked: a socket opened now would be let go by nobody, and its end waited for without end
    if (!p || !p.ok) { await sleep(200); continue; }
    await new Promise((res) => { const s = v.sock = new WebSocket(`ws://127.0.0.1:${p.port}`, { headers: { Origin: S.originHeaderFor(p.port) }, handshakeTimeout: 5000 });
      s.on('open', () => { v.taken++; v.on = true; w.kk.setViewportFor(target, { width: 1000, height: 700 }).catch(() => null); }); s.on('error', () => { /* its close follows */ }); s.on('close', () => { if (v.on) v.cut++; v.on = false; res(); }); });
  } })();
  v.end = async () => { v.stop = true; try { v.sock?.terminate(); } catch { /* it was cut off already */ } await within(run, 5000, null); };
  return v;
}
async function rounds(w, view) {
  const v = view ? viewOn(w) : null, r = w[view ? 'views' : 'plain'] = { rounds: 0, formed: 0, closed: 0, opened: 0, again: 0, early: [], waited: 0, failed: [] };
  for (let i = 1; i <= ROUNDS && !w.over; i++) {
    w.at = `${view ? 'with a view' : 'without a view'}, round ${i} of ${ROUNDS}`;
    if (v) { for (let k = 0; k < (w.cures ? 150 : 50) && !v.on && !w.over; k++) await sleep(100); if (v.on) r.formed++; }   // (the copy's view may find no picture any more: that is part of what it shows, and is not waited for long)
    const from = w.journal.length, was = w.drv, seen = v ? (v.on ? ' (the view stands)' : ' (NO VIEW STANDS)') : '', said = []; let lasts = null;
    for (const argv of [['close'], ['open', U(`/again/${i}`)]]) {   // nothing stands between the two
      let x = await command(w, argv); said.push(inWords(x));
      if (x.early) r.early.push(x.early); if (x.again) r.again++; r.waited = Math.max(r.waited, x.waited || 0);
      if (!x.ok) { r.failed.push(`${i}: ${inWords(x)}`); if (w.cures) lasts = x; else { x = await command(w, argv); said.push(`the same once more: ${inWords(x)}`); if (!x.ok) lasts = x; } }
      if (lasts) break;
      if (argv[0] === 'close') r.closed++; else r.opened++;
    }
    r.rounds = i; r.cut = v ? v.cut : null; w.drv = await driverOf(w); holdWorld(w);   // B-1279: every driver and browser that came is held by its own record
    console.log(`[${w.tag}] ${w.at}${seen}: ${said.join(' · ')} · driver ${was || '?'} → ${w.drv}`);
    if (lasts) { w.over = true; w.broke = `${w.at}: ${inWords(lasts)}`; await tells(w, from); }
  }
  if (v) await v.end();
}
/** one world, whole */
async function wholeWorld(w) {
  w.at = 'its first start'; await keeperArm(w); if (w.r.threw || !w.daemon) { w.over = true; w.broke = `it did not start: ${String(w.r.threw || 'no driver recorded').slice(0, 300)}`; return; } holdWorld(w);
  w.at = 'the first close, for how long a driver lives behind it';
  { const from = w.journal.length, c = await command(w, ['close']), t = Date.now(); while (isAlive(w.daemon) && Date.now() - t < 10000) await sleep(10); w.livesOn = c.ok ? Date.now() - t : null; const o = await command(w, ['open', U('/again/0')]); w.drv = await driverOf(w); holdWorld(w);
    console.log(`[${w.tag}] ${w.at}: ${inWords(c)} · it was gone ${w.livesOn} ms later · ${inWords(o)} · driver ${idText(w.daemon)} → ${w.drv}`); if (!c.ok || !o.ok) { w.over = true; w.broke = `${w.at}: ${inWords(c.ok ? o : c)}`; await tells(w, from); return; } }
  await rounds(w, true); if (!w.over) await rounds(w, false); if (w.over) return;
  w.at = 'an agent\'s Restart at the end'; const from = w.journal.length;
  try { await w.kk.restartProfile(w.profileId, { by: 'agent', browserKey: w.key, sessionName: 'life' }); w.restart = 'allowed'; } catch (e) { w.restart = e.code || String(e && e.message).slice(0, 120); }
  await tells(w, from); w.done = true;
}
/** what each world has, in words: at the end, at the part's own bound, or as an end from outside comes; said once */
let saidTwo = false;
function sayTwo(why) {
  if (saidTwo) return; saidTwo = true; if (why) console.log(`  ✗ PART TWO HAS NO VERDICT: ${why}`);
  for (const w of Object.values(AGAIN)) {
    console.log(`[${w.tag}] ${w.done ? 'whole' : w.broke ? `ENDED AT ${w.broke}` : `NOT WHOLE, it stood at: ${w.at}`} · its driver lived ${w.livesOn} ms behind the answer of its close · with a view ${JSON.stringify(w.views || null)} · without ${JSON.stringify(w.plain || null)} · the display pairs of the door: ${JSON.stringify(w.shown || null)} · an agent's Restart afterwards: ${w.restart || 'not asked'} · what stands: ${JSON.stringify(w.stands || null)}`);
    console.log(`[${w.tag}]   the keeper's words ${w.broke ? 'of that round' : 'on it'}: ${JSON.stringify(w.keeper && w.broke ? w.keeper : w.journal.filter((j) => /no browser behind it|ended as it started|did not start|its close/.test(j.m)).map((j) => j.m.slice(0, 200)).slice(-12))}`);
  }
}
process.prependListener('exit', () => sayTwo('the run was ended from outside while it ran'));
console.log(`— part two: an agent's browser closed and opened again at once, ${ROUNDS} times with a live view on it and ${ROUNDS} without: the product, and a copy without the cures`);
console.log(`— its bounds: ${PART_MS / 1000} s for the part, ${CALL_MS / 1000} s for one call of the driver's program (the slowest open of part one took ${OPEN_MS} ms), ${WHOLE_MS / 1000} s for a whole command`);
const TWO = Promise.all(Object.values(AGAIN).map((w) => wholeWorld(w).catch((e) => { w.over = true; w.broke = `${w.at}: it threw ${String((e && e.stack) || e).slice(0, 400)}`; }))), IN_TIME = await within(TWO.then(() => true), PART_MS, false);
sayTwo(IN_TIME ? null : `its own bound of ${PART_MS / 1000} s passed`);
if (!IN_TIME) { for (const w of Object.values(AGAIN)) w.over = true; await within(TWO, WHOLE_MS + 6000, null); }   // …and nothing more is asked in either world
ok(IN_TIME, `part two came to its end within its own ${PART_MS / 1000} s`, Object.fromEntries(Object.values(AGAIN).map((w) => [w.tag, w.done ? 'whole' : w.broke || `stood at: ${w.at}`])));
{ const w = AGAIN.again, a = w.views || {}, b = w.plain || {}, all = (r) => r.rounds === ROUNDS && r.closed === ROUNDS && r.opened === ROUNDS && !r.failed.length, how = { broke: w.broke || null, stood: w.done ? null : w.at, stands: w.stands || null, keeper: w.keeper || null };
  ok(!w.r.threw && a.rounds > 0 && a.formed === a.rounds && a.cut >= a.rounds, `again: the scene formed: a live view stood on the browser at each of the ${a.rounds || 0} closes that were asked with one, and each close cut it off`, { threw: w.r.threw, a });
  ok(all(a), `THE LAW (again, row B-a756): closed and opened again at once with a live view on it, ${ROUNDS} times: every close answers and every open runs`, how);
  ok(all(b), `…and ${ROUNDS} times without a view`, how);
  { const o = AGAIN.before, some = [o.views, o.plain].filter(Boolean).flatMap((r) => r.failed);
    console.log(`BEFORE, a copy without the cures (not judged): ${o.r.threw ? 'its world did not form' : o.broke ? `SHOWN: the crack came on this machine and stayed, ${o.broke}` : some.length ? `SEEN AND GONE AGAIN: ${some.length} command(s) failed once and ran at the second try: ${some.join(' | ').slice(0, 900)}` : o.done ? 'NOT SHOWN: ten and ten opens ran on this machine without the cures too, so the green above says that the way works here, not that it was broken here' : `NO WORD: it stood at: ${o.at}`}`); } }

// ── the end: each keeper stops its browser, the bare driver closes its own, then what the run HOLDS by identity, then the shared end ──
const { again: Ag, before: Be } = AGAIN;
for (const w of [L, C, Bw, Ag, Be]) holdWorld(w);   // B-1279: every tree read once more while its parents live, before the stops
ROAD.ran(); for (const w of [L, C, Ag, Be]) { if (w.kk) { try { if (w.profileId) await w.kk.stop(w.profileId); } catch { /* its daemon is gone already */ } try { w.kk.shutdown(); } catch { /* */ } } }
if (Bw.closeEnv) await ab(['close', '--all'], Bw, Bw.closeEnv, 20000);
// 主开发 r10228: every start's env compared at ITS OWN start (above, each red there by its kind and its call) — counted a kind, and a planted red
ok(envUnequal.length === 0 && ['driver helper', 'facts'].every((k) => envSaid.get(k) > 0), `r10228: each start's env compared at its own start, every one byte for byte what it was — ${[...envSaid].map(([k, c]) => `${k} ${c} start${c === 1 ? '' : 's'}`).join(', ')}`, envUnequal);
{ const one = envUnequalWords('driver helper', 'open /planted (planted)', 2, { A: '1', TMPDIR: '/r/t' }, { A: '1', TMPDIR: '/r/u' }), order = envUnequalWords('facts', 'planted', 1, { A: '1', B: '2' }, { B: '2', A: '1' }), same = envUnequalWords('facts', 'planted', 1, { A: '1', B: '2' }, { A: '1', B: '2' });
  ok(one.includes("the driver helper's env at its start 2 (open /planted (planted)) is NOT") && !!order && same === '', 'r10228 RED: a start whose env differs in one value, or only in the order of its names, is red by its kind and its call; an equal one is silent', { one, order, same }); }
pages.close();
await sleep(2000); // the stops settle (Chrome's own exit) before the leftovers are counted
for (const w of [L, C, Bw, Ag, Be]) holdWorld(w);
try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
const ended = endHeld(held);
try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
const endV = verdict(held);
console.log(`the end: ${ended.signalled.length} process(es) the run held were still running after the keepers' stops and the driver's close (ended by pid + start time, ${ended.hard.length} by the hard signal) — ${endV.line}`);
ok(endV.standing.length === 0, `THE END's OWN VERDICT (B-1279, 主开发 r8222): ${endV.line}`, endV.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
report();

