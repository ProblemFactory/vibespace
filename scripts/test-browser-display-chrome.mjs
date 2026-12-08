#!/usr/bin/env node
// HEADED IS A PREFERENCE, THE DISPLAY IS A FACT — THE REAL BINARY (lane headless-fallback, 2026-09-28; HEAVY: the
// installed agent-browser 0.38.1 + the system Google Chrome, real launches). The owner's box sat at the GDM login screen
// after a reboot; ~/.agent-browser/config.json asks `headed: true` + `--ozone-platform=wayland`; every agent browser
// launch failed "Failed to connect to Wayland display … The platform failed to initialize".
//
// Everything runs through the REAL keeper, the REAL routes and the SHIPPED vibespace-browser, under a scratch HOME
// carrying the owner's config SHAPE (no profile), a scratch XDG_RUNTIME_DIR with no Wayland socket, WAYLAND_DISPLAY and
// DISPLAY unset, a scratch TMPDIR / socket dir / daemon cwd — nothing reaches the owner's ~/.agent-browser, the
// owner's display or the network (the page is served on 127.0.0.1 by this suite).
//
//   ① a conversation's own browser (rung N): `vibespace-browser open <page>` WORKS — the Chrome it launched runs
//      --headless with no --ozone-platform=wayland, `get title` reads the page, a second verb reuses the SAME daemon
//      (its view equals the launch's — never a relaunch), the agent is told once, the fact is on the record, the
//      user's file is byte-identical;
//   ② a named profile with browser.headed = "Show the window": `use` + `get title` work, headless, on ONE Chrome;
//   ③ (Xvfb present) another display: a private Xvfb (-displayfd, never a fixed number) as DISPLAY, the config
//      pinning Wayland ⇒ the pin becomes x11 and Chrome runs HEADED on that Xvfb (no --headless);
//   ⑤ (addendum) the HIDDEN-WINDOW rung: a private dir holding only an Xvfb symlink on the launch PATH (every other
//      leg runs with a PATH farm WITHOUT Xvfb ⇒ headless), a stale DISPLAY + XDG_SESSION_TYPE=wayland in the env: the
//      Chrome runs a window (no --headless, --ozone-platform=x11) on the Xvfb the browser CLI started itself,
//      navigator.userAgent through the keeper says Chrome/154 (not HeadlessChrome), the same daemon serves the next
//      verb, Stop ends its Xvfb;
//   ④ CONTROL: a keeper copy (scripts/mutant-copy.mjs) whose launch records no fact — the pre-fix keeper — answers
//      `open` with launch_failed on the real binary, and no Chrome ever came up for it: the incident, reproduced.
// SKIPs with evidence without the real agent-browser (only the shim resolves) or a system Chrome / Chromium.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, endRootedProcesses, freeDisplay, driverArgs } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv, createHeld, heldTable, holdBrowserRecords, holdSocketDaemons, endHeld, verdict, verdictJudged, boundedStop, sameProcess , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9440): the end holds what the run's keepers start
import { endIdsGraced, idOf, signalRoad } from './lib/ends-by-identity.mjs';   // r7620 K6 (lane bl-windows — the dead display sockets): its X server ends SIGTERM first
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const F = require('../src/browser-facts.js');
const B = require('../src/browser-profiles.js');
const S = require('../src/browser-stream.js');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const done = () => { console.log(`\n${pass} passed, ${fail} failed${skipped ? `, ${skipped} skipped` : ''}`); process.exit(fail ? 1 : 0); };

// ── the real binary + a Chrome, or a SKIP with the evidence ──
const ROOT = scratch('bdisp-chrome'); // short: the daemon's socket path lives under it
// B-1279 (主开发 r9440, box row 2709 at T4: 27 passed, and ONE process STOOD after it — a driver's daemon born in ④, its parent the user's
// manager, its working folder this run's): a driver's daemon leaves its parent at once, so the rooted sweep has no lineage to it and
// leaves it by its rule. THE END HOLDS WHAT THE RUN STARTS (record 3307's shape, scripts/lib/keeper-record-ends.mjs): THE ONE SCRUB of
// the environment, each keeper's daemon table the run's own, each keeper's record read while its browser lives, THE KEEPER's OWN STOP
// of each live browser JUDGED (what of its record stands after it is named: the product's stop leaving it), the failed launch's own
// daemon MEASURED (④), the driver asked where a daemon's own socket stands under the run, what is held ended by identity, the verdict judged
const held = createHeld({ say: (m) => console.error(`  ${m}`) });
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AGENT_BROWSER_|VIBESPACE_|WAYLAND_DISPLAY$|DISPLAY$)/.test(k))), { roots: [ROOT] });
const REAL = (() => { try { return F.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let VER = null; try { VER = REAL ? execFileSync(REAL, ['--version'], { encoding: 'utf8', timeout: 10000, env: { PATH: BASE_ENV.PATH || '/usr/bin:/bin', HOME: '/nonexistent' } }).trim() : null; } catch { VER = null; }
// lane fleet-image-2: the browser the CLI LAUNCHES is the gate — with no browser installed under its home, agent-browser
// 0.38.1 takes the system one it finds by name (google-chrome, google-chrome-stable, …, chromium, chromium-browser):
// Google Chrome on the dev box, the Debian chromium 154 on the fleet image. Either runs every leg; the version the legs
// read (Chrome/154) is the CDP census's.
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => { try { fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; } }) || null;
console.log(`— the installed browser CLI: ${REAL || 'none'} (${VER || '?'}), chrome: ${CHROME || 'none'}`);
if (!REAL || !VER) { skip(`${DRIVER.skip} no real agent-browser resolves on PATH past the shim (PATH=${BASE_ENV.PATH || ''})`); done(); }
if (!CHROME) { skip('no system Chrome or Chromium (/usr/bin/google-chrome, /usr/bin/chromium) — the launch needs one'); done(); }

fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'h'), XDG = path.join(ROOT, 'x'), TMP = path.join(ROOT, 't'), SOCK = path.join(ROOT, 's'), DATA = path.join(ROOT, 'd'), DCWD = path.join(ROOT, 'c');
for (const d of [path.join(HOME, '.agent-browser'), path.join(HOME, '.vibespace'), XDG, TMP, SOCK, DATA, DCWD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
let srv = null, pageSrv = null, xvfb = null, xvfbId = null;   // xvfbId: its identity read at its start (r7620 K6)
function cleanup() {
  try { theEnd(holdWorlds); } catch { /* said by its own lines */ }   // B-1279: what the run held, ended by identity, before the rooted sweep
  try { srv?.close(); } catch { /* */ } try { pageSrv?.close(); } catch { /* */ }
  try { endIdsGraced(xvfbId ? [xvfbId] : []); } catch { /* */ }   // r7620 K6: SIGTERM first (an X server ended so removes its own socket and lock), a bounded synchronous wait, the hard end after — by the identity read at its start
  try { endRootedProcesses(ROOT); } catch { /* */ }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
process.on('exit', cleanup);
// THE END SAYS WHAT STOOD (B-1279): every keeper's record (each data folder under the run), the driver's own word for a daemon whose
// socket stands under the run (the failed launch's own included: no record holds it), all of it ended by pid + start time
async function until(fn, ms = 5000, step = 50) { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }
let endDone = null;
function holdWorlds() { const ds = []; for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(path.join(ROOT, d.name, 'browser-profiles.json'))) ds.push(path.join(ROOT, d.name)); if (ds.length) holdBrowserRecords(held, ROOT, ds); }
function theEnd(before = () => { }) {
  if (endDone) return endDone;
  try { before(); } catch (e) { console.error(`  the end's last read: ${e && e.message}`); }
  try { holdSocketDaemons(held, { bin: REAL, env: BASE_ENV, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
  let ended = { signalled: [], hard: [] }; try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  endDone = { ended, v: verdict(held) };
  return endDone;
}
/** 主开发 r9440: THE KEEPER's OWN STOP, JUDGED (the shape of test-browser-hidden-paint's). The record is read while the browser lives (its
 *  daemon, the daemon's display, Chrome and their children, by pid + start), the stop is awaited under the suite's bound with its journal
 *  read, then what of THAT record still stands after it is counted and named. → the facts judgeStops reads */
/** 主开发 r9446 (b): THE RECORD AS THE KEEPER's STOP SEES IT — its state, its daemon's recorded pid + start against that process's own start
 *  NOW, and the keeper's own verdict of it (src/browser-profiles.js pidVerdict over src/browser-facts.js pidAlive / sameProcess, the stop's
 *  ladder's own reads: «ours» is signalled, anything else is LEFT ALONE and the browser's own end is skipped), its browser, its last error */
function recordFacts(k, profileId) {
  let rec = null; try { const r = typeof k._reg === 'function' ? k._reg() : null; rec = r && r.browsers ? r.browsers[profileId] || null : null; } catch { rec = null; }
  if (!rec) return 'no record';
  const pid = Number.isInteger(rec.pid) && rec.pid > 1 ? rec.pid : null;
  const alive = pid ? F.pidAlive(pid) : false, now = pid ? F.procStart(pid) : null, same = pid ? F.sameProcess(pid, rec.starttime) : false;
  const v = pid ? B.pidVerdict({ alive, sameStart: same }) : 'none recorded';
  const b = rec.browser && Number.isInteger(Number(rec.browser.pid)) && Number(rec.browser.pid) > 1 ? rec.browser : null;
  const bs = b ? `its browser pid ${b.pid} recorded start ${b.starttime == null ? '-' : b.starttime} (alive ${F.pidAlive(Number(b.pid)) ? 'yes' : 'no'}, still that process ${F.sameProcess(Number(b.pid), b.starttime) ? 'yes' : 'no'})` : 'no browser recorded';
  return `state ${rec.state}; its daemon pid ${pid == null ? '-' : pid}, recorded start ${rec.starttime == null ? '-' : rec.starttime}, its own start now ${now == null ? '-' : now} ⇒ the keeper's verdict of it: ${v}; ${bs}${rec.lastError ? `; its last error «${String(rec.lastError).slice(0, 300)}»` : ''}`;
}
async function stopJudged(k, profileId, dataDir, what, linesOf) {
  const out = { what, profileId, wasLive: false, live: 0, stood: [], left: [], r: { ok: false, error: 'not run' } };
  try {
    let st = null; try { st = (k.browserOf(profileId) || {}).state || null; } catch { st = null; }
    out.wasLive = st === 'ready' || st === 'starting';
    // 主开发 r9460 (1): the keeper's store reaches its file through the store writer, off the main thread (browser-keeper.js save →
    // writerOf().dirty: «a burst of changes is one write»), so a launch seconds ago may not be on disk yet: row 2712's two mid-scene
    // holds read a file without the new daemon (0 held). The hold reads the record once the registry AS IT IS NOW has landed
    // (the keeper's own whenLanded — the bound said when it ran out)
    let landed = null; try { landed = await k.whenLanded({ timeoutMs: 5000 }); } catch (e) { landed = { landed: false, error: String(e && e.message) }; }
    if (!landed || !landed.landed) console.log(`    (${what}: the keeper's registry did not land within 5 s before the hold${landed && landed.error ? ' (' + String(landed.error).slice(0, 120) + ')' : ''} — the hold reads the file as it stands)`);
    const nl = held.left.length;
    try { holdBrowserRecords(held, ROOT, [dataDir]); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
    out.left = held.left.slice(nl).map((x) => `${x.pid ? x.pid + ': ' : ''}${String(x.why).slice(0, 160)}`);
    const mine = () => [...held.ids.values()].filter((id) => id.from === `browser-profiles.json ${profileId}` && sameProcess(id));
    const before = mine(); out.live = before.length;
    console.log(`    (${what}: the record BEFORE the keeper's own stop — ${recordFacts(k, profileId)})`);
    const L = () => { try { return linesOf() || []; } catch { return []; } };
    const n0 = L().length;
    out.r = await boundedStop(k.stop(profileId, { why: 'user' }), `${what}: the keeper's own stop of ${profileId}`);
    if (before.length) await until(() => mine().length === 0, 3000, 100);   // the children of what it ended: a moment to go
    out.stood = mine();
    console.log(`    (${what}: the keeper's own stop — ${out.r.ok ? 'it answered' : out.r.late ? 'no answer within its bound' : 'it threw: ' + String(out.r.error).slice(0, 160)}; its keeper held the browser ${st || 'with no record'}; its record held ${out.live} live process(es) before it, ${out.stood.length} stand after it${out.left.length ? '; the end could not hold: ' + out.left.slice(0, 3).join(' | ') : ''})`);
    console.log(`    (${what}: the record AFTER it — ${recordFacts(k, profileId)})`);
    // every line its journal said of this profile during the stop — each «NOT clean» one whole (主开发 r9446: the log leg i silenced)
    for (const m of L().slice(n0).filter((m) => m.includes(profileId) && /stopped|NOT clean|survived|left alone|failed|orphaned/.test(m))) console.log(`    (${what}: its journal — ${/NOT clean/.test(m) ? m : m.slice(0, 240)})`);
  } catch (e) { out.r = { ok: false, error: String(e && e.message) }; console.error(`  ${what}: the judged stop: ${e && e.message}`); }
  return out;
}
/** A stop of a browser its keeper held live is judged twice: the end held its record before the stop (else nothing could be judged),
 *  and none of what that record held stands after it — one that stands is the PRODUCT's stop leaving it, named by pid and kind */
function judgeStops(x) {
  for (const s of (x && x.stops) || []) {
    if (!s.wasLive) continue;   // a stop of a browser its keeper did not hold live: said by its own line above, judged nothing
    ok(s.live > 0, `${s.what}: the end held its keeper's record of the live browser before the stop — ${s.live} process(es) by pid + start (the daemon, its display, Chrome and their children)`, s.left);
    if (s.live > 0) ok(s.stood.length === 0, `${s.what}: THE KEEPER's OWN STOP ended what its record held — none of its ${s.live} process(es) stands after it (one standing here is the PRODUCT's stop leaving it, named)`, s.stood.map((i) => `${i.pid} (${i.kind})`));
  }
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { signalRoad(); cleanup(); process.exit(130); });   // r7620 (5): the road's ONE deadline

// THE PATH the browser launches with decides the no-display RUNG (addendum): NOX = every tool of the shell's PATH but
// Xvfb (a symlink farm — Chrome's wrapper script needs coreutils) ⇒ the headless rung; XV = a PRIVATE dir holding only
// an Xvfb symlink, put first ⇒ the hidden-window rung (0.38.1 starts its own Xvfb, -displayfd — no fixed number)
// THE FARM IS BUILT FROM RESOLVED BINARIES (2.369.198, the .197 heavy red): "the first dir on PATH wins" linked whatever
// name came first — a DANGLING target too (symlinkSync checks nothing) and, on a box whose PATH puts the VibeSpace shim
// before the real CLI (the push shell's: data/bin first), the SHIM as `agent-browser` ⇒ the product answered
// binary_absent on every leg while this suite had resolved the real CLI a few lines up. Now `agent-browser` is REAL
// (the resolver's own answer, whatever the PATH order), every other name links its first EXISTING regular file on
// PATH, and the header prints what was linked — the farm is the same on every PATH order.
const NOX = path.join(ROOT, 'nox'), XV = path.join(ROOT, 'xv');
fs.mkdirSync(NOX, { recursive: true }); fs.mkdirSync(XV, { recursive: true });
let XVFB_BIN = null;
const linked = new Map();
fs.symlinkSync(REAL, path.join(NOX, 'agent-browser')); linked.set('agent-browser', REAL);
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }; // stat follows links: a dangling one is NOT a file
for (const d of String(BASE_ENV.PATH || '').split(':').filter((x) => x.startsWith('/'))) {
  let names = []; try { names = fs.readdirSync(d); } catch { continue; }
  for (const n of names) {
    const t = path.join(d, n);
    if (/^(Xvfb|xvfb-run)$/.test(n)) { if (n === 'Xvfb' && !XVFB_BIN && isFile(t)) XVFB_BIN = t; continue; }
    if (linked.has(n) || !isFile(t)) continue;
    try { fs.symlinkSync(t, path.join(NOX, n)); linked.set(n, t); } catch { /* a name that cannot be linked is left out, never linked dangling */ }
  }
}
if (XVFB_BIN) fs.symlinkSync(XVFB_BIN, path.join(XV, 'Xvfb'));
console.log(`— the launch PATH farm: ${linked.size} names linked to their resolved targets — agent-browser → ${REAL}; Xvfb kept out of it (${XVFB_BIN || 'none on PATH'})`);

// the owner's config SHAPE (the args and headed of the incident; no profile)
const OWNER_ARGS = driverArgs('--no-sandbox', '--disable-blink-features=AutomationControlled', '--ozone-platform=wayland');   // B-8695: the owner's shape, its line built by the ONE driver builder (DRIVER_NAMES last)
const UCFG = path.join(HOME, '.agent-browser', 'config.json');
fs.writeFileSync(UCFG, JSON.stringify({ args: OWNER_ARGS, headed: true }, null, 2));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const USER_SHA = sha(UCFG);

// a page on the loopback (zero network)
pageSrv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>headless-ok</title><h1>ok</h1>'); });
await new Promise((r) => pageSrv.listen(0, '127.0.0.1', r));
const PAGE = `http://127.0.0.1:${pageSrv.address().port}/`;

const rtEnv = { ...BASE_ENV, PATH: NOX, HOME, XDG_RUNTIME_DIR: XDG, TMPDIR: TMP }; // no Xvfb ⇒ the headless rung
const K = require('../src/server/browser-keeper.js');
const express = require('express');
const Rt = require('../src/routes/browser.js');
const settings = { 'browser.idleTimeoutMs': 600000 };
const live = new Set();
const journal = [];
const jlog = { log(m) { journal.push(String(m)); }, warn(m) { journal.push(String(m)); }, error(m) { journal.push(String(m)); } };
const mkKeeper = (KM, dataDir = DATA) => KM.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir, homeDir: HOME, env: () => rtEnv, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
  liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv, daemonCwd: () => ({ ok: true, dir: DCWD }) }), facts: F.createBrowserFacts({ env: rtEnv }), log: jlog, install: false });
const sessions = new Map();
const TOKEN = (n) => 'vsst_' + String(n).repeat(24).slice(0, 24);
const pairsN = (key) => [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`];
const mkSession = (id, key, n) => { live.add(key); const s = { agentToken: TOKEN(n), _browserKey: key, _browserVariant: 'N', _browserEnv: pairsN(key), name: `session ${id}` }; sessions.set(id, s); return s; };
const k = mkKeeper(K);
const setupRoutes = (kk) => Rt.setup({ keeper: kk, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: HOME, dataDir: DATA }, tasksForSession: () => [] });
setupRoutes(k);
const app = express(); app.use(express.json()); app.use(Rt.router);
srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const API = `http://127.0.0.1:${srv.address().port}`;
const CLI = path.join(REPO, 'data/bin/vibespace-browser');
const cliEnvFor = (s, extra = {}) => ({ ...BASE_ENV, PATH: NOX, HOME, TMPDIR: TMP, XDG_RUNTIME_DIR: XDG, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s.agentToken, VIBESPACE_SKIP_AGENT_HOOKS: '1', ...S.pairsToEnv(s._browserEnv), ...extra });
const cli = (args, env) => new Promise((resolve) => execFile(process.execPath, [CLI, ...args], { env, encoding: 'utf8', timeout: 120000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
/** The Chrome browser processes (never a renderer) a daemon pid launched: its descendants (≤ 3 deep, by PPid — the
 *  daemon spawns from a worker thread, so a thread's `children` file can miss it) whose argv[0] names chrome. */
function chromesOf(daemonPid) {
  const ppid = new Map();
  for (const d of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try { const st = fs.readFileSync(`/proc/${d}/stat`, 'latin1'); ppid.set(Number(d), Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1])); } catch { /* gone */ }
  }
  const out = [];
  let frontier = [daemonPid];
  for (let depth = 0; depth < 3 && frontier.length; depth++) {
    const next = [...ppid.entries()].filter(([, pp]) => frontier.includes(pp)).map(([c]) => c);
    for (const c of next) {
      let cmd = ''; try { cmd = fs.readFileSync(`/proc/${c}/cmdline`, 'utf8'); } catch { continue; }
      let argv = cmd.split('\0').filter(Boolean);
      if (argv.length === 1) argv = argv[0].split(/\s+/).filter(Boolean); // a title-rewritten Chrome cmdline is ONE space-joined string (measured, lane H r3)
      if (/chrom(e|ium)/i.test(argv[0] || '') && !argv.some((a) => a.startsWith('--type='))) out.push({ pid: c, argv }); // Debian's /usr/bin/chromium execs /usr/lib/chromium/chromium
    }
    frontier = next;
  }
  return out;
}

/** The Xvfb processes a daemon started (its descendants by PPid whose argv[0] is Xvfb). */
function xvfbsOf(daemonPid) {
  const out = [];
  for (const d of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try { const st = fs.readFileSync(`/proc/${d}/stat`, 'latin1'); if (Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]) !== daemonPid) continue; } catch { continue; }
    let cmd = ''; try { cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); } catch { continue; }
    if (/(^|\/)Xvfb$/.test(cmd.split('\0')[0] || '')) out.push(Number(d));
  }
  return out;
}

const KEY_E = 'bk-0000e0a1', KEY_W = 'bk-0000e0a2', KEY_X = 'bk-0000e0a3', KEY_C = 'bk-0000e0c1';
const ephOf = (kk, key) => kk._reg().profiles.find((p) => B.isEphemeralProfile(p) && p.owner.id === key) || null;

// ═══ ① the conversation's own browser ═══════════════════════════════════
console.log('— ① a conversation\'s own browser, no display, the owner\'s config: headless, and it works');
{
  const s = mkSession('sess-e', KEY_E, 'e');
  let c = await cli(['open', PAGE], cliEnvFor(s));
  const p = ephOf(k, KEY_E);
  const rec = p ? k.browserOf(p.id) : null;
  ok(c.status === 0 && gateOf(rec) && rec.state === 'ready', '`vibespace-browser open <page>` WORKS with no desktop session (it answered launch_failed before)', { status: c.status, stderr: c.stderr.slice(-600), rec: rec && { state: rec.state, lastError: rec.lastError } });
  const ch = rec && rec.pid ? chromesOf(rec.pid) : [];
  const argv = ch[0] ? ch[0].argv : [];
  ok(ch.length === 1 && gateOf(argv.some((a) => /^--headless/.test(a))) && !argv.some((a) => /^--ozone-platform=wayland$/.test(a)) && verdictOf(argv.includes('--vibespace-keeper=' + KEY_E)), 'the Chrome it launched runs --headless, without the Wayland pin, carrying the keeper\'s mark', argv.filter((a) => /headless|ozone|keeper|no-sandbox/.test(a)));
  ok(gateOf(/\[browser_headless\]/.test(c.stderr)) && gateOf(rec) && gateOf(rec.display) && gateOf(rec.display.fallback) && rec.display.fallback.why === 'no-display', 'the agent is told (the note) and the record carries the fact', { stderr: c.stderr.slice(-400), display: rec && rec.display });
  const pid0 = rec && rec.pid;
  c = await cli(['get', 'title'], cliEnvFor(s));
  const rec2 = p ? k.browserOf(p.id) : null;
  const ch2 = rec2 && rec2.pid ? chromesOf(rec2.pid) : [];
  ok(c.status === 0 && gateOf(/headless-ok/.test(c.stdout)) && !/\[browser_headless\]/.test(c.stderr), '`get title` reads the page — no second note', { status: c.status, stdout: c.stdout.slice(0, 300), stderr: c.stderr.slice(-300) });
  ok(gateOf(rec2) && rec2.pid === pid0 && ch2.length === 1 && gateOf(ch[0]) && ch2[0].pid === ch[0].pid, 'the SAME daemon and the SAME Chrome served it — its view equals the launch\'s (the planned file reached the agent\'s command; never a relaunch)', { pid0, pid: rec2 && rec2.pid, chrome0: ch[0] && ch[0].pid, chrome: ch2.map((x) => x.pid) });
  ok(verdictOf(journal.some((j) => /no desktop session on this machine .*launched headless instead of the window its config asks for; dropped --ozone-platform=wayland/.test(j))), 'the journal says what happened, once', journal.filter((j) => /desktop/.test(j)));
  const ua = await cli(['eval', 'navigator.userAgent'], cliEnvFor(s));
  ok(ua.status === 0 && verdictOf(/HeadlessChrome\/154\./.test(ua.stdout)), 'no Xvfb on the launch PATH ⇒ the headless rung: navigator.userAgent through the keeper says HeadlessChrome/154', ua.stdout.slice(0, 300));
  ok(sha(UCFG) === USER_SHA, 'the user\'s ~/.agent-browser/config.json is byte-identical');
  if (p) judgeStops({ stops: [await stopJudged(k, p.id, DATA, '① at its end', () => journal)] });   // 主开发 r9440: the keeper's own stop, judged
}

// ═══ ② a named profile, the setting asking for a window ═══════════════════
console.log('— ② a named profile with browser.headed = "Show the window": headless, one Chrome, commands work');
{
  settings['browser.headed'] = 'yes';
  const prof = k.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } });
  const s = mkSession('sess-w', KEY_W, 'w');
  let c = await cli(['use', 'Work'], cliEnvFor(s));
  const rec = k.browserOf(prof.id);
  const ch = rec && rec.pid ? chromesOf(rec.pid) : [];
  ok(c.status === 0 && gateOf(rec) && rec.state === 'ready' && gateOf(rec.launchEnv) && rec.launchEnv.AGENT_BROWSER_HEADED === '0' && verdictOf(/\[browser_headless\]/.test(c.stderr)), '`use Work` launched it headless (HEADED=0 in its launch view) and said so', { status: c.status, stderr: c.stderr.slice(-500), launchEnv: rec && rec.launchEnv });
  ok(ch.length === 1 && gateOf(ch[0].argv.some((a) => /^--headless/.test(a))) && !ch[0].argv.includes('--ozone-platform=wayland') && verdictOf(ch[0].argv.some((a) => a === '--user-data-dir=' + prof.dir)), 'ONE Chrome on the profile directory, headless, no Wayland pin', ch.map((x) => x.argv.filter((a) => /headless|ozone|user-data-dir/.test(a))));
  c = await cli(['open', PAGE], cliEnvFor(s));
  const c2 = await cli(['get', 'title'], cliEnvFor(s));
  const ch2 = rec && rec.pid ? chromesOf(rec.pid) : [];
  ok(c.status === 0 && c2.status === 0 && gateOf(/headless-ok/.test(c2.stdout)) && ch2.length === 1 && ch2[0].pid === ch[0].pid, 'its commands (over CDP) open and read the page on that one Chrome', { open: c.stderr.slice(-300), title: c2.stdout.slice(0, 200), chromes: ch2.map((x) => x.pid) });
  settings['browser.headed'] = '';
  try { await k.detach({ profileId: prof.id, browserKey: KEY_W, by: 'user' }); } catch { /* */ }
  judgeStops({ stops: [await stopJudged(k, prof.id, DATA, '② at its end', () => journal)] });   // 主开发 r9440: the keeper's own stop, judged
}

// ═══ ③ another display: a private Xvfb, the config pinning Wayland ═════════
console.log('— ③ a display this machine HAS (a private Xvfb) under a config pinning one it does not: the pin follows the fact');
{
  let xv = null; try { xv = execFileSync('sh', ['-c', 'command -v Xvfb'], { encoding: 'utf8' }).trim(); } catch { xv = null; }
  if (!xv) skip('no Xvfb on PATH — the substituted-display leg needs one');
  else {
    // -displayfd: Xvfb picks a FREE display number and writes it — never a machine-global name claimed by this suite
    const num = await new Promise((resolve) => {
      xvfb = spawn(xv, ['-displayfd', '3', '-screen', '0', '1280x720x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'], env: { ...BASE_ENV, HOME } });
      xvfbId = idOf(xvfb.pid);   // r7620 K6: the identity the end signals by (its start read now)
      let buf = '';
      xvfb.stdio[3].on('data', (d) => { buf += String(d); if (/\n/.test(buf)) resolve(Number(buf.trim())); });
      xvfb.once('exit', () => resolve(null));
      setTimeout(() => resolve(null), 8000);
    });
    if (!Number.isInteger(num)) skip('the private Xvfb did not report a display number');
    else {
      const D = `:${num}`;
      const rtEnv2 = { ...rtEnv, DISPLAY: D };
      const k2 = K.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: path.join(ROOT, 'd2'), homeDir: HOME, env: () => rtEnv2, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
        liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv2, daemonCwd: () => ({ ok: true, dir: DCWD }) }), facts: F.createBrowserFacts({ env: rtEnv2 }), log: jlog, install: false });
      setupRoutes(k2);
      const s = mkSession('sess-x', KEY_X, 'x');
      const c = await cli(['open', PAGE], cliEnvFor(s, { DISPLAY: D }));
      const p = ephOf(k2, KEY_X);
      const rec = p ? k2.browserOf(p.id) : null;
      const ch = rec && rec.pid ? chromesOf(rec.pid) : [];
      const argv = ch[0] ? ch[0].argv : [];
      ok(c.status === 0 && gateOf(rec) && gateOf(rec.display) && rec.display.kind === 'x11' && gateOf(rec.display.fallback) && rec.display.fallback.why === 'ozone-unavailable' && rec.display.fallback.used === 'x11', 'the fact: X11 is here, Wayland is not — the pin is substituted', { status: c.status, stderr: c.stderr.slice(-400), display: rec && rec.display });
      ok(ch.length === 1 && !argv.some((a) => /^--headless/.test(a)) && gateOf(argv.includes('--ozone-platform=x11')) && !argv.includes('--ozone-platform=wayland'), 'Chrome runs HEADED (no --headless) on the private X display with --ozone-platform=x11', argv.filter((a) => /headless|ozone/.test(a)));
      const c2 = await cli(['get', 'title'], cliEnvFor(s, { DISPLAY: D }));
      ok(c2.status === 0 && gateOf(/headless-ok/.test(c2.stdout)) && verdictOf(/browser_display_substituted/.test(c.stderr)), 'it reads the page; the agent was told which display it runs on', { title: c2.stdout.slice(0, 200), note: c.stderr.slice(-300) });
      if (p) judgeStops({ stops: [await stopJudged(k2, p.id, path.join(ROOT, 'd2'), '③ at its end', () => journal)] });   // 主开发 r9440: the keeper's own stop, judged
      setupRoutes(k);
    }
  }
}

// ═══ ⑤ THE HIDDEN-WINDOW RUNG (addendum): a private Xvfb binary on the launch PATH ═══════════
console.log('— ⑤ Xvfb installed (a private dir on the PATH), a stale DISPLAY + XDG_SESSION_TYPE=wayland in the env: a normal window on the CLI\'s own Xvfb');
{
  if (!XVFB_BIN) skip('no Xvfb on the shell PATH — the hidden-window rung needs one to put in the private dir');
  else {
    const stale = `:${freeDisplay(process.pid % 7919)}`; // a display number with no socket and no lock (never claimed)
    const rtEnvH = { ...rtEnv, PATH: `${XV}:${NOX}`, DISPLAY: stale, XDG_SESSION_TYPE: 'wayland' };
    const kH = K.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: path.join(ROOT, 'd4'), homeDir: HOME, env: () => rtEnvH, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
      liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnvH, daemonCwd: () => ({ ok: true, dir: DCWD }) }), facts: F.createBrowserFacts({ env: rtEnvH }), log: jlog, install: false });
    setupRoutes(kH);
    const s = mkSession('sess-h', 'bk-0000e0a4', 'h');
    const envH = cliEnvFor(s, { PATH: `${XV}:${NOX}`, DISPLAY: stale, XDG_SESSION_TYPE: 'wayland' });
    let c = await cli(['open', PAGE], envH);
    const p = ephOf(kH, 'bk-0000e0a4');
    const rec = p ? kH.browserOf(p.id) : null;
    const ch = rec && rec.pid ? chromesOf(rec.pid) : [];
    const argv = ch[0] ? ch[0].argv : [];
    const xv = rec && rec.pid ? xvfbsOf(rec.pid) : [];
    ok(c.status === 0 && gateOf(rec) && gateOf(rec.display) && gateOf(rec.display.fallback) && rec.display.fallback.rung === 'hidden-window' && rec.display.xvfb === true && verdictOf(/\[browser_hidden_window\]/.test(c.stderr)), '`open` WORKS and says the rung: no desktop, Xvfb installed ⇒ a hidden window', { status: c.status, stderr: c.stderr.slice(-500), display: rec && rec.display });
    ok(ch.length === 1 && !argv.some((a) => /^--headless/.test(a)) && gateOf(argv.includes('--ozone-platform=x11')) && !argv.includes('--ozone-platform=wayland') && xv.length >= 1, 'Chrome runs a WINDOW (no --headless, --ozone-platform=x11) on the Xvfb the browser CLI started as its own child (the stale DISPLAY cleared for the launch)', { chrome: argv.filter((a) => /headless|ozone/.test(a)), xvfb: xv });
    c = await cli(['eval', 'navigator.userAgent'], envH);
    ok(c.status === 0 && gateOf(/Chrome\/154\./.test(c.stdout)) && !/HeadlessChrome/.test(c.stdout), 'navigator.userAgent read through the keeper: Chrome/154 — an ordinary browser to a sign-in page (headless says HeadlessChrome/154)', c.stdout.slice(0, 300));
    // B-cc68 (lane browser-reliability): WebGL in the hidden window — an Xvfb has no GL (measured: NO-WEBGL without the pair,
    // GPU or not), so the rung adds the SwiftShader pair and the launch line says WebGL in software
    c = await cli(['eval', "(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return 'NO-WEBGL'; const d = g.getExtension('WEBGL_debug_renderer_info'); return 'webgl: ' + (d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); })()"], envH);
    ok(c.status === 0 && gateOf(/webgl: .*SwiftShader/.test(c.stdout)) && gateOf(argv.includes('--use-angle=swiftshader')) && gateOf(argv.includes('--enable-unsafe-swiftshader')) && verdictOf(journal.some((j) => /HIDDEN WINDOW.*WebGL in software/.test(j))), 'B-cc68: the hidden window has WebGL — drawn in software (SwiftShader) — and the launch line says so', c.stdout.slice(0, 300));
    const c2 = await cli(['get', 'title'], envH);
    const rec2 = p ? kH.browserOf(p.id) : null;
    const ch2 = rec2 && rec2.pid ? chromesOf(rec2.pid) : [];
    ok(c2.status === 0 && gateOf(/headless-ok/.test(c2.stdout)) && rec2.pid === rec.pid && ch2.length === 1 && ch2[0].pid === ch[0].pid, 'it reads the page on the SAME daemon and Chrome (no relaunch)', { title: c2.stdout.slice(0, 200), pid: [rec.pid, rec2.pid], chrome: [ch[0] && ch[0].pid, ch2.map((x) => x.pid)] });
    ok(verdictOf(journal.some((j) => /launched in a HIDDEN WINDOW/.test(j))), 'the journal names the rung');
    if (p) judgeStops({ stops: [await stopJudged(kH, p.id, path.join(ROOT, 'd4'), '⑤ at its end', () => journal)] });   // 主开发 r9440: the keeper's own stop, judged
    await sleep(500);
    ok(xvfbsOf(rec.pid).length === 0 && !((() => { try { process.kill(xv[0], 0); return true; } catch { return false; } })()), 'Stop ends the browser CLI\'s own Xvfb with it', xv);
    setupRoutes(k);
  }
}

// ═══ ④ CONTROL: the pre-fix keeper on the real binary ═══════════════════════
console.log('— ④ CONTROL: a keeper whose launch records no display fact (the pre-fix keeper) — the incident, reproduced');
{
  const MK = mutantCopies('bdisp-chrome-keeper', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const factLine = '        rec.display = await displays.factFor({ baseFile: env0[VERBS.CONFIG_KEY] || ephemeralConfigFor(env0), prev: prev && prev.display, mode: noDisplayMode(), preference: headedSetting() });'; // + H5's preference (lane hooks-create; the 2.369.200 integration re-anchored)
  const envLine = '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: { ...env0, ...rec.display.env } });';
  ok(gateOf(src.includes(factLine)) && verdictOf(src.includes(envLine)), 'CONTROL setup: the launch\'s fact line is found in the keeper');
  const pre = MK.load('src/server/browser-keeper.js', editAnchor(editAnchor(src, factLine, '        rec.display = null;', "src/server/browser-keeper.js"), envLine, '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: env0 });', "src/server/browser-keeper.js"), 'no-fact');
  const kPre = mkKeeper(pre, path.join(ROOT, 'd3'));
  setupRoutes(kPre);
  const s = mkSession('sess-c', KEY_C, 'c');
  const c = await cli(['open', PAGE], cliEnvFor(s));
  const p = ephOf(kPre, KEY_C);
  const rec = p ? kPre.browserOf(p.id) : null;
  ok(c.status !== 0 && gateOf(/launch_failed/.test(c.stderr)) && gateOf(rec) && rec.state === 'failed', 'CONTROL: `open` answers launch_failed on the real binary (the owner\'s incident)', { status: c.status, stderr: c.stderr.slice(-500), rec: rec && { state: rec.state, lastError: rec.lastError } });
  // 主开发 r9685 line 8 (row B-d62d; box row 2709 found this leg's daemon standing after the suite): THE FAILED OPEN's OWN DAEMON, JUDGED
  // on the real binary. The keeper's failure branch asks «session info» under the record's own run folder, proves the daemon ITS open
  // started (answered, active, that folder, born at or after the open) and ends it by identity inside the start's lock: the record's
  // clause «ended», said once in the journal, and nothing of its socket stands. NOT FORMED by name when the driver started no daemon for
  // the open (the record carries no clause: the scene this leg reads did not form). RED: a keeper copy whose failure branch asks nothing.
  const ownStanding = (what) => {
    let fl = { fresh: [] }; try { fl = holdSocketDaemons(held, { bin: REAL, env: BASE_ENV, roots: [ROOT] }); } catch (e) { console.error(`  ${what}: the ask by socket: ${e && e.message}`); }
    return (fl.fresh || []).map((x) => ({ ...x, id: held.ids.get(x.pid) })).filter((x) => x.id && sameProcess(x.id));
  };
  const left = rec && rec.openLeft ? rec.openLeft.what : null;
  {
    const own = ownStanding('④ line 8');
    const saidEnded = !!p && journal.some((m) => m.includes(p.id) && m.includes('a failed start — the driver process its own open started was ended'));
    console.log(`    ④ line 8: the failed open's record clause ${left || 'none'}; ${own.length} driver daemon(s) its own socket names stand after it (${own.map((x) => `${x.pid} ${x.session}`).join(', ') || 'none'})`);
    if (!left) ok(false, '④ NOT FORMED (row B-d62d, line 8): the driver started no daemon for the failed open on this machine — the leg that reads its end did not form (said, never green)', { rec: rec && { state: rec.state, lastError: rec.lastError } });
    else ok(left === 'ended' && saidEnded && own.length === 0, '④ row B-d62d line 8 (主开发 r9685), ON THE REAL BINARY: a start whose open fails AFTER the driver\'s daemon started ends that daemon itself — proven its own open\'s (its run folder, born after the open), ended by identity inside the start, said once in the journal (the record\'s clause «ended»); nothing of its socket stands', { left, saidEnded, own: own.map((x) => x.pid) });
  }
  if (left) {
    const FAILED_E = "          await failedOpen(rec, { eph: true, ns: null, extraEnv: env0, runDir: runDirE, openAt: openAtE, prev, label: `ephemeral ${profileId} \"${p.label}\"` });   // 主开发 r9685 (row B-d62d): inside this start's lock";
    const noBranch = MK.load('src/server/browser-keeper.js', editAnchor(editAnchor(editAnchor(src, factLine, '        rec.display = null;', "src/server/browser-keeper.js"), envLine, '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: env0 });', "src/server/browser-keeper.js"), FAILED_E, '          /* RED: the failure branch asks nothing (the release) */', "src/server/browser-keeper.js"), 'no-fact-no-branch');
    const kNb = mkKeeper(noBranch, path.join(ROOT, 'd3r'));
    setupRoutes(kNb);
    const sR = mkSession('sess-cr', 'bk-0000e0c2', 'r');
    const cR = await cli(['open', PAGE], cliEnvFor(sR));
    const ownR = ownStanding('④ line 8 red');
    console.log(`    ④ line 8 RED: open exit ${cR.status}; ${ownR.length} driver daemon(s) its own socket names stand after it (${ownR.map((x) => `${x.pid} ${x.session}`).join(', ') || 'none'}) — the held end takes them`);
    ok(cR.status !== 0 && ownR.length > 0, 'RED (a failure branch that asks nothing — the release, box row 2709): the failed open\'s own daemon STANDS after it; the line 8 leg is red on it', { status: cR.status, own: ownR.map((x) => x.pid) });
  } else console.log('    ④ line 8 RED: not read — the scene did not form (above)');
  // what the real binary says when asked directly under the same config (the words the keeper's sentence does not carry)
  const direct = await new Promise((r) => execFile(REAL, ['open', 'about:blank'], { env: { ...BASE_ENV, HOME, TMPDIR: TMP, XDG_RUNTIME_DIR: XDG, AGENT_BROWSER_CONFIG: UCFG, AGENT_BROWSER_SESSION: 'vs-ctl', AGENT_BROWSER_NAMESPACE: 'vs-ctl', AGENT_BROWSER_SOCKET_DIR: SOCK, AGENT_BROWSER_IDLE_TIMEOUT_MS: '5000', AGENT_BROWSER_JSON: '1' }, cwd: DCWD, timeout: 60000, encoding: 'utf8' }, (err, so, se) => r({ code: err ? err.code : 0, out: String(so || '') + String(se || '') })));
  ok(direct.code !== 0 && gateOf(/Failed to connect to Wayland display/.test(direct.out)) && verdictOf(/The platform failed to initialize/.test(direct.out)), 'the real binary under the owner\'s config with no display: "Failed to connect to Wayland display … The platform failed to initialize" (measured again)', direct.out.slice(0, 400));
  for (const r of copiesCensus(MK.files, MK.dir, REPO, { label: 'control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  setupRoutes(k);
}
ok(sha(UCFG) === USER_SHA, 'the user file is byte-identical at the end');
// THE END's OWN VERDICT (B-1279): what the run held, ended by identity — standing after its end: 0, judged
{
  const E = theEnd(holdWorlds);
  console.log(`the end: ${E.ended.signalled.length} process(es) the run held ended by pid + start time (${E.ended.hard.length} by the hard signal) — ${E.v.line}`);
  const vj = verdictJudged(E.v, { ranDriver: !!REAL && !!VER });
  if (vj.judged) ok(!!vj.pass, vj.text, E.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
}
done();
