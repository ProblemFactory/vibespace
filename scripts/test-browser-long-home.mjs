#!/usr/bin/env node
// 主开发 r9426 (row B-ae3c) — A NAMED PROFILE ON A LONG HOME WITH NO RUNTIME FOLDER, ON THE REAL DRIVER (heavy, handed to the driver:
// the box row). The driver refuses a socket path over 103 bytes before anything launches (src/browser-profiles.js SOCKET_PATH_MAX);
// a hub whose home is 39 bytes or more and whose environment names no runtime folder (a container) put every named profile's
// socket past it. The keeper now decides its socket root ONCE at its creation (the short per-user folder, src/socket-dir.js):
//   ① the keeper's own decision: the root it answers the agent's CLI is the short folder <root>/vs-ab-<uid>
//   ② a NAMED profile STARTS on the real driver, and its record's socket folder (the driver's own `session info`) is that folder
//   ③ a LEASE's tab command (its own session in the profile's namespace) reaches the browser
//   ④ the AGENT's CLI, handed the root the keeper answers (/resolve's socketRootOf), meets the SAME daemon (its pid)
//   ⑤ the product's own verb stops it; the run's own end: stood after it, nought
//   RED: the release's keeper (no decision) on the same home — the start does not happen; the driver's own refusal words printed
// ONLY WHAT IT STARTED: every folder (the long home, the data, the temp, the short socket folder) lies under this run's scratch root,
// which is also the short folder's base; the processes it starts are held by the keeper's record and the driver's own word, ended by
// identity (B-1279, scripts/lib/keeper-record-ends.mjs). SKIP by name without the driver or Xvfb (scripts/scratch.mjs DRIVER).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, CHROME_QUIET, driverArgs, endRootedProcesses, anchored } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { mutantCopies } from './mutant-copy.mjs';
import { createHeld, holdBrowserRecords, askDriverDaemon, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad, heldTable, driverSocketRoot , socketPlaces } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const K = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js'), B = require('../src/browser-profiles.js');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = scratch('longhome');
const held = createHeld();
const ROAD = nameRoad(held, "the keeper's own stop of its named profile, before the keeper shuts down");
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT] });
const skipWhole = (why) => { console.log(`\nSKIP: ${why} — no leg ran on this machine`); process.exit(0); };
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { const h0 = path.join(ROOT, 'v'); fs.mkdirSync(h0, { mode: 0o700 }); ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: { ...BASE_ENV, HOME: h0, TMPDIR: h0 } }).trim() : null; } catch { ver = null; }
if (!ver) skipWhole(`${DRIVER.skip} no real agent-browser resolves on PATH past the shim (src/browser-facts.js binaryResolver; PATH=${BASE_ENV.PATH || ''})`);
if (!String(BASE_ENV.PATH || '').split(':').some((d) => d && fs.existsSync(path.join(d, 'Xvfb')))) skipWhole('no Xvfb on PATH — the no-desktop road is the browser CLI\'s own Xvfb');

// ── the world: a LONG home (|HOME| + 65 bytes passes 103), NO runtime folder, the short folder's base = this run's root ──
const uid = typeof process.getuid === 'function' ? process.getuid() : null;
const SHORT = path.join(ROOT, `vs-ab-${uid}`);
const HOME_L = path.join(ROOT, 'home-long-' + 'h'.repeat(Math.max(1, 45 - Buffer.byteLength(path.join(ROOT, 'home-long-')))));
const DATA = path.join(ROOT, 'data'), TMP = path.join(ROOT, 't');
for (const d of [path.join(HOME_L, '.agent-browser'), DATA, TMP]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
fs.writeFileSync(path.join(HOME_L, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs(...CHROME_QUIET) }), { mode: 0o600 });
const ENV = driverEnv({ ...BASE_ENV }, { roots: [ROOT], tmp: TMP, home: HOME_L });   // no XDG_RUNTIME_DIR: driverEnv drops one not of this run
const fitsHere = Buffer.byteLength(SHORT) + B.socketTailFor(B.KEEPER_SOCKET_NAMES) <= B.SOCKET_PATH_MAX;
console.log(`agent-browser: ${REAL_AB} (${ver}) · home ${Buffer.byteLength(HOME_L)} bytes, no runtime folder · the short folder ${SHORT} (${fitsHere ? 'fits' : 'does NOT fit'})`);
const KEY = 'bk-0000ae3c', LIVE = new Set([KEY]);
const holdAll = () => { try { holdBrowserRecords(held, ROOT, [DATA, path.join(ROOT, 'data-red')].filter((d) => fs.existsSync(d)))   /* r9646: only the data folders that exist — the red scene's start is refused before it writes one */; } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); } };
process.on('exit', () => { try { holdAll(); holdSocketDaemons(held, { bin: REAL_AB, env: ENV, roots: [ROOT] }); endHeld(held); } catch { } try { endRootedProcesses(ROOT); } catch { } });
for (const sg of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sg, () => process.exit(130));
const ab = (args, extra = {}, ms = 20000) => new Promise((res) => execFile(REAL_AB, args, { env: { ...ENV, ...extra }, timeout: ms, encoding: 'utf8' }, (err, stdout, stderr) => res({ code: err ? (err.code || 1) : 0, out: String(stdout || ''), err: String(stderr || '') })));
// r9521 (a): BOTH keepers (the real one and the red copy) census the RUN's OWN table, never the machine's (its other driver processes' environments stay unopened)
const mk = (Kmod, dataDir, own = {}) => Kmod.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir, homeDir: HOME_L, env: () => ENV, socketDirBase: ROOT, serverSetting: () => undefined, liveKeys: () => LIVE, log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3, ...own });

if (!fitsHere) {
  ok(false, `B-ae3c NOT FORMED: this run's scratch root is ${Buffer.byteLength(ROOT)} bytes, so its short folder ${SHORT} cannot hold the socket (the box row needs a scratch root of at most ${B.SOCKET_PATH_MAX - B.socketTailFor(B.KEEPER_SOCKET_NAMES) - (Buffer.byteLength(SHORT) - Buffer.byteLength(ROOT))} bytes)`);
} else {
  const k = mk(K, DATA);
  const T = {};
  try {
    // ① the keeper's own decision
    T.root = k.socketRootOf(null);
    ok(T.root.socketDir === SHORT, `① B-ae3c: the keeper decided ONCE — the root it answers the agent's CLI is the short folder ${SHORT}`, T.root);
    // ② a named profile starts on the real driver
    const p = k.createProfile({ label: 'Long home' }, { owner: { kind: 'instance', id: null } });
    const ns = B.sessionNameFor(p.id);
    let st = null; try { st = await k.start(p.id); } catch (e) { T.startErr = { code: e && e.code, message: String(e && e.message).slice(0, 400) }; }
    holdAll();
    const rec = k._reg().browsers[p.id] || null;
    T.started = { state: st && st.state, pid: rec && rec.pid, socketDir: rec && rec.socketDir };
    // the record keeps the DRIVER's own answer (session info: the session's run folder, <root>/namespaces/<ns>/run) — its root is judged
    T.started.root = rec ? driverSocketRoot(rec.socketDir, ns) : null;
    ok(!!(st && st.state === 'ready') && !!rec && T.started.root === SHORT, `② B-ae3c: a NAMED profile STARTS on the real driver on a ${Buffer.byteLength(HOME_L)}-byte home with no runtime folder; the root of the driver's own socket folder is the short one`, T);
    // ③ a lease's tab command reaches it
    if (st && st.state === 'ready') {
      try { await k.attach({ profile: p.label, browserKey: KEY, sessionId: 'sess-long-home' }); T.attached = true; } catch (e) { T.attached = String(e && (e.code || e.message)); }
      try { T.tab = await k.agentTabAct({ browserKey: KEY, argv: ['tab'] }); } catch (e) { T.tab = { error: String(e && (e.code || e.message)) }; }
      ok(T.attached === true && !!T.tab && !T.tab.error && T.tab.ok !== false, '③ B-ae3c: a LEASE\'s tab command (its own session in the namespace) reaches the browser', { attached: T.attached, tab: T.tab });
      // ④ the agent's CLI, handed the root the keeper answers, meets the same daemon
      const si = await ab(['session', 'info', '--json'], { AGENT_BROWSER_SOCKET_DIR: T.root.socketDir, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: ns, AGENT_BROWSER_JSON: '1' });
      let info = null; try { info = JSON.parse(si.out.trim().split('\n').pop()).data || null; } catch { info = null; }
      T.cli = { code: si.code, active: info && info.active, pid: info && info.pid };
      ok(!!info && info.active === true && info.pid === rec.pid, '④ B-ae3c: the AGENT\'s CLI, handed the root the keeper answers (/resolve\'s socketRootOf), meets the SAME daemon', T.cli);
    }
  } finally {
    // ⑤ the product's own verb stops it
    holdAll();
    ROAD.ran();
    try { for (const id of Object.keys(k._reg().browsers || {})) await k.stop(id); } catch { /* its daemon is gone already */ }
    try { k.shutdown(); } catch { }
  }
  // RED: the release's keeper (no decision) on the same home — the start does not happen, and the refusal is the DRIVER's OWN
  // too-long sentence, read from the release's own launch (主开发 r9530 (3): no other failure may read red). Its runtime is the one
  // it would make (this run's environment), handed in only so that launch's answer is kept
  const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const RelK = mutantCopies('longhome', REPO).load('src/server/browser-keeper.js', anchored(kSrc, "  const decideKeeperSocket = () => require('../socket-dir.js').decideSocketRoot(", "  const decideKeeperSocket = () => ({ needed: false });   /* RED: the release — no decision */\n  const decideNot = () => require('../socket-dir.js').decideSocketRoot(", 'the keeper decides its socket root'), 'release');
  let redLaunch = null;
  const rtRed0 = Ff.createBrowserRuntime({ env: ENV, tmpDir: TMP });
  const rtRed = { ...rtRed0, async launch(...a) { const r = await rtRed0.launch(...a); redLaunch = r; return r; } };
  const kr = mk(RelK, path.join(ROOT, 'data-red'), { runtime: rtRed });
  let rr = null, rErr = null;
  try { const pr = kr.createProfile({ label: 'Long home red' }, { owner: { kind: 'instance', id: null } }); try { rr = await kr.start(pr.id); } catch (e) { rErr = { code: e && e.code, message: String(e && e.message).slice(0, 300) }; } } finally { try { kr.shutdown(); } catch { } }
  const said = redLaunch ? `${redLaunch.stdout || ''}\n${redLaunch.stderr || ''}`.trim() : '';
  const tooLong = /Socket path would be (\d+) bytes \(max (\d+)\)/.exec(said);
  console.log(`  · the driver's own words at the release's launch: ${said.slice(0, 300) || '(no launch was asked)'}`);
  ok(!(rr && rr.state === 'ready') && !!rErr && !!redLaunch && !redLaunch.ok && !!tooLong && Number(tooLong[1]) > B.SOCKET_PATH_MAX && Number(tooLong[2]) === B.SOCKET_PATH_MAX,
    'RED (the release\'s keeper, no decision) — on the same home the named start does not happen, and the driver refuses it with its OWN too-long sentence («Socket path would be N bytes (max 103)»); ② is red on it', { thrown: rErr, launch: redLaunch ? { ok: redLaunch.ok, code: redLaunch.code } : null, said: said.slice(0, 300) });
}
// ── the end: what the run HOLDS, by identity, then the shared end — stood after it, nought ──
await sleep(2000);
holdAll();
try { holdSocketDaemons(held, { bin: REAL_AB, env: ENV, roots: [ROOT] }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
const ended = endHeld(held);
try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
const endV = verdict(held);
console.log(`the end: ${ended.signalled.length} process(es) the run held were still running after the keeper's stop (ended by pid + start time, ${ended.hard.length} by the hard signal) — ${endV.line}`);
ok(endV.standing.length === 0, `THE END's OWN VERDICT (B-1279): ${endV.line}`, endV.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
report();
