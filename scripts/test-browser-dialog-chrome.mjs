#!/usr/bin/env node
// LANE BROWSER-STUCK — THE REAL LEG (heavy, run ALONE): the REAL keeper launches ONE headless profile browser in a
// scratch HOME (never ~/.agent-browser), the REAL routes + the REAL dialog watch + the REAL `vibespace-browser` CLI drive
// the installed agent-browser (0.38.1) against a real page that holds its navigation with `beforeunload` (a field the
// agent clicked and typed into — Chrome shows no beforeunload dialog without that activation).
//   ① `open <elsewhere>` returns [dialog_open] with THE sentence first, within 1 s of Chrome's own
//      Page.javascriptDialogOpening (the watch's event) — the pre-lane shape sat 30 s (measured: `CDP command timed out:
//      Page.navigate`, /json/list = the pending url over the old title);
//   ② the next verb repeats it; `get url` puts it first;
//   ③ `dialog dismiss` ⇒ the page stays WITH the typed draft; ④ `dialog accept` ⇒ the navigation completes;
//   ⑤ an alert from a click is accepted and said once;
//   ⑥ USERW'S SHAPE: the lease's daemon dies while the dialog holds the page — the daemon that comes next can neither
//      see nor answer it (measured: 16 s "tab is not responding"), the watch can: `dialog accept` completes the navigation;
//   ⑧ B-346d (主开发 r9290 / r9317, lane lg-store-writes) NOT ANSWERED IS NOT DEAD, the measured scene: the keeper's OWN session holds a
//      navigation behind the page's leave-page dialog, then a HUB START inside that hold — the same daemon and its Chrome stand, the
//      record is live and says it did not answer in time, nothing signalled; RED the candidate's adoption (it ENDED them, probe row 2637);
//   CONTROL: a keeper copy whose launch holds nothing (the pre-lane config) — the same `open` answers ok in ms and the
//   typed draft is GONE (0.38.1's own silent auto-accept, what the lane turns off).
// SKIPs with evidence when the binary or a browser cannot launch. Zero vendor calls; the scratch root, its daemons and
// its Chrome are ended by this run's own root.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, endRootedProcesses, driverArgs, driverHome } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { idOf, endId } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { createHeld, holdBrowserRecords, askDriverDaemon, driverSocketRoot, endHeld, holdSocketDaemons, verdict, tiedUnder, sameProcess, withoutSession, boundedStop, armSignalEnd, verdictJudged, driverEnv, nameRoad, heldTable , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own facts, ended by identity
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
// 2.369.200 integration (lane hooks-create H5 × this suite): with no desktop and Xvfb on the keeper's PATH an UNSET window
// preference launches the hidden-window rung once H5's switch is on (OFF in 2.369.200 and 2.369.202 — red on that rung at the 2.369.202 integration; a headed Chrome); this suite's subject is the dialog / loop watch on the
// rung it was measured on, so it pins headless — the hidden-window rung's own legs are test-browser-display-chrome's (and
// the watch on it is HELD: see the 2.369.200 engineering log, integration)
const HEADLESS_SETTING = (k) => (k === 'browser.noDisplayMode' ? 'headless' : undefined);
import { handedBrowser, handOn, whoAnswered } from './lib/browser-handed.mjs';   // 主开发 r19255: a browser named from outside, and which one answered
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const express = require('express');
const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js');
const D = require('../src/server/browser-dialogs.js');
const SLm = require('../src/server/signal-ledger.js');   // B-346d ⑧: the hub's own signals, read by pid
const launchSeen = new Map();   // B-346d ⑧ (主开发 r9402): a world's tag → its keeper's last launch answer, the driver's own words (exit, the JSON on stdout, stderr) and the lengths of its paths
const ST = require('../src/browser-stuck.js');

const HANDED = handedBrowser(), WHO = whoAnswered(HANDED);   // null, and to the letter as before, where none is named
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
async function until(fn, ms = 5000, step = 20) { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }
const ROOT = scratch('bstuck-chrome');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const ROOT_TMP = path.join(ROOT, 'tmp'); fs.mkdirSync(ROOT_TMP, { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8537 F4) with B-2241: the temp folder every program of the run is handed is the run's own, never the session's — the scrub on the next line sets it as TMPDIR (driverEnv's tmp), the shipped CLI's run directory included
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: ROOT_TMP });   // B-1279 (主开发 r8537 F4): never the session's bus, displays, runtime or temp folders (each world hands its own HOME and runtime folder)   // 主开发 r9710: ONE folder — the root cleared first, then the scrub handed the temp folder that stays
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// - each world's keeper record (ROOT/<world>/data/browser-profiles.json, tied by its socket folder under ROOT): the driver's daemon
//   with its process group, the browser it recorded, and their own children read while they live (the product's own stop leaves no crash handler
//    — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net)); the ephemeral world's own browser is the keeper's record too;
// - each conversation's daemon on the named profile (its lease, one or two a world): the live keeper's record of that profile's
//   browser names its namespace and socket root, the lease names the conversation (browser-profiles sessionNameFor) — the
//   driver is asked for that session, launch-free, its answer tied under ROOT and born since the run;
// - held after every CLI command of the legs and every attach (while what they started lives) and again at the end; what is
//   held is ended by identity, then the shared narrowed end over ROOT; the suite's own verdict line counts what still stands.
const BpTop = require('../src/browser-profiles.js');
const saidOnce = new Set();
const held = createHeld({ say: (m) => { if (!saidOnce.has(m)) { saidOnce.add(m); console.error(`  ${m}`); } } });
const ROAD = nameRoad(held, "each world's close: the keeper's stop of every browser it names, before the keeper shuts down");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const keepers = [], leasesAsked = new Map();   // each world's keeper with its environment: its registry names the leases
const worldData = () => { let ds = []; try { ds = fs.readdirSync(ROOT).map((t) => path.join(ROOT, t, 'data')).filter((d) => fs.existsSync(path.join(d, 'browser-profiles.json'))); } catch { } return ds; };
const holdNow = (force = false) => {
  try { const ds = worldData(); if (ds.length) holdBrowserRecords(held, ROOT, ds); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
  for (const { kk, kenv } of keepers) {
    let reg = null; try { reg = kk._reg(); } catch { reg = null; }
    if (!reg || !Array.isArray(reg.leases)) { held.leave('a world\'s keeper registry has no leases list: its conversations\' daemons were not asked'); continue; }
    for (const l of reg.leases) {
      const rec = reg.browsers && reg.browsers[l.profileId];
      if (!rec || !(Number(rec.pid) > 1)) continue;   // no browser of the profile runs: no conversation's daemon on it
      if (!rec.ns || !rec.socketDir) { held.leave(`the record of ${l.profileId} names no namespace or socket root: the lease of ${l.browserKey} was not asked`); continue; }
      // its daemon is asked again once the one held is gone (a lease's daemon replaced under the same browser), and a lease that
      // answered «none» a moment ago is not asked again within 3 s unless the leg is about to stop what it holds (force)
      const key = `${l.profileId}|${l.browserKey}`, was = leasesAsked.get(key);
      if (was && (was.id ? sameProcess(was.id) : (!force && Date.now() - was.at < 3000))) continue;
      try {
        const id = askDriverDaemon(held, { bin: REAL_AB, env: { ...kenv, AGENT_BROWSER_SOCKET_DIR: driverSocketRoot(rec.socketDir, rec.ns), AGENT_BROWSER_NAMESPACE: rec.ns, AGENT_BROWSER_SESSION: BpTop.sessionNameFor(l.browserKey) }, roots: ROOT, what: `the lease of ${l.browserKey} on ${l.profileId}` });
        leasesAsked.set(key, { id, at: Date.now() });
      } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
    }
  }
  WHO.look(held);
};
let endDone = null;
/** the end: hold what lives now, end what is held by identity, then the shared narrowed end → the verdict */
const endAll = () => {
  try { holdNow(); } catch { /* best effort */ }
  let ended = { signalled: [], hard: [] };
  try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
  try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
  return { ended, v: verdict(held) };
};
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; if (!endDone) endDone = endAll(); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
armSignalEnd(() => { cleanup(); return endDone; });   // B-1279 (主开发 r8537): SIGINT, SIGTERM and SIGHUP run the same end under the shared road and print its verdict

// 2.369.198: the probe resolves the name the way the PRODUCT does (browser-facts' resolver, past the VibeSpace shim) —
// the push shell's PATH has data/bin first, where `agent-browser` is the shim (exit 2), so a bare-name probe skipped this
// whole suite on every post-push heavy run while the keeper under test resolved the real CLI itself
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null; try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
if (!ver) { skip(`${DRIVER.skip} no real agent-browser resolves on PATH past the shim (PATH=${BASE_ENV.PATH || ''})`); console.log(`\nALL PASS (${pass}, ${skipped} skipped)`); process.exit(0); }
console.log(`agent-browser: ${REAL_AB} (${ver})`);

// the pages (loopback)
const PORT = await freePort();
const FORM = `<!doctype html><title>COMPOSE-DRAFT</title><input id=f><button id=b onclick="alert('hello from alert')">alert</button><button id=c onclick="confirm('Discard this draft?')">confirm</button>
<script>window.addEventListener('beforeunload', (e) => { e.preventDefault(); e.returnValue = 'unsaved'; return 'unsaved'; });</script>`;
const pages = http.createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); if (req.url.startsWith('/form')) return res.end(FORM); if (req.url.startsWith('/ask/')) { const who = req.url.slice(5, 6).replace(/[^AB]/g, 'X'); return res.end(`<!doctype html><title>ASK ${who}</title><button id=c onclick="confirm('${who} asks: ${who === 'A' ? 'discard' : 'transfer'}?')">ask</button>`); } /* verify r2 #3: a page per conversation */ res.end(`<!doctype html><title>OTHER ${req.url}</title><p>other`); }).listen(PORT, '127.0.0.1');
const U = (p) => `http://127.0.0.1:${PORT}${p}`;

const MUT = mutantCopies('bstuck-chrome', REPO);
let worldsMade = 0;   // B-1279 (主开发 r8537): a world ran the real driver — a run that then named nothing is red
async function world(tag, { Kmod = Kk, ephemeral = false, second = false } = {}) {
  const W = path.join(ROOT, tag); worldsMade++;
  const KH = path.join(W, 'h'), KXD = path.join(W, 'x');
  for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  handOn(driverHome(KH), HANDED);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
  const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
  const KEY = tag === 'ctl' ? 'bk-0000c7a1' : tag === 'eph' ? 'bk-0000e7a1' : 'bk-0000d7a1';
  const live = new Set([KEY]);
  // B-346d ⑧ (r9317): the keeper's runtime, the options its own configured road passes for a namespace seen at its asks (the keeper's
  // own road for the held-adoption leg); `mk` makes a keeper over this same world (a hub start: the old one shut down, a new one booted)
  const rtW = Ff.createBrowserRuntime({ env: kenv }), seenOpts = new Map(), rtInfo0 = rtW.info.bind(rtW);
  rtW.info = async (n, o) => { if (n) seenOpts.set(n, o || {}); return rtInfo0(n, o); };
  // r9402: the keeper's launch answer as the DRIVER gave it — the CLI's own message («Command failed …») hides the JSON on stdout
  const rtLaunch0 = rtW.launch.bind(rtW);
  rtW.launch = async (n, o) => { const r = await rtLaunch0(n, o); let sock = null; try { sock = Buffer.byteLength(path.join(KXD, 'agent-browser', 'namespaces', String(n || ''), 'run', String(n || '') + '.sock')); } catch { sock = null; }
    launchSeen.set(tag, { ok: !!r.ok, code: r.code == null ? null : r.code, stdout: String(r.stdout || '').trim().slice(-700), stderr: String(r.stderr || '').trim().slice(-400), lengths: { root: Buffer.byteLength(ROOT), home: Buffer.byteLength(KH), runtime: Buffer.byteLength(KXD), dir: o && o.dir ? Buffer.byteLength(String(o.dir)) : null, socket: sock } }); return r; };
  const mk = (KM) => KM.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: path.join(W, 'data'), homeDir: KH, env: () => kenv, serverSetting: HEADLESS_SETTING, liveKeys: () => live, runtime: rtW, facts: Ff.createBrowserFacts({ env: kenv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3, ...(second ? { driveHoldMs: 1500 } : {}) }); // verify r2 #3: one driver at a time (owner ruling A) — the claim lapses after 1.5 s quiet here, 90 s in the product
  const kk = mk(Kmod);
  const Bp = require('../src/browser-profiles.js');
  const prof = ephemeral ? null : kk.createProfile({ label: 'Mail ' + tag }, { owner: { kind: 'instance', id: null } });
  const TOKEN = 'vsst_bstuck_' + tag;
  // an EPHEMERAL world = rung D as a new spawn makes it: the session's own pairs name browser-env's generated config (holdDialogs)
  let pairs = null;
  if (ephemeral) {
    const cfg = path.join(W, 'spawn-config.json');
    fs.writeFileSync(cfg, JSON.stringify(Bp.generatedConfigParts({ userConfig: { args: driverArgs() }, headed: false, mark: KEY, holdDialogs: true }).config, null, 2), { mode: 0o600 });
    // 主开发 r6408: the pairs as production makes them (browserEnvFor names the idle): the keeper's launch and the CLI's driver calls
    // then carry the same idle option, so the driver never restarts its daemon at the first command (pairs written by hand without it did)
    pairs = Bp.browserEnvFor({ browserKey: KEY, variant: Bp.VARIANTS.D, configPath: cfg });
  }
  const sessions = new Map([['sess-' + tag, { agentToken: TOKEN, _browserKey: KEY, _browserVariant: 'D', _browserEnv: pairs, name: 'Chat ' + tag, cwd: W }]]);
  // verify r2 #3: a SECOND conversation on the same named profile (its own key, token and lease)
  const KEY_B = 'bk-0000d7b2', TOKEN_B = TOKEN + '_b';
  if (second) { sessions.set('sess-' + tag + '-b', { agentToken: TOKEN_B, _browserKey: KEY_B, _browserVariant: 'D', _browserEnv: null, name: 'Chat ' + tag + ' B', cwd: W }); live.add(KEY_B); }
  const opens = [];
  let dialogs = null;
  const R = require('../src/routes/browser.js');
  // verify r1 A5: `restartWatch` = what a VibeSpace restart does to the watch (a new one, attached AFTER any open dialog)
  const armWatch = () => {
    dialogs = D.create({ keeper: kk, log: { warn() { }, log() { } }, leaseCountOf: (pid) => new Set(((kk.list().leases) || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => l.browserKey)).size, holdersOf: () => [] }); // the wiring's own count (verify r2 #3)
    dialogs.onChange((e) => { if (e.kind === 'open') opens.push({ at: Date.now(), type: e.dialog.type }); });
    kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
    R.setup({ keeper: kk, activeSessions: sessions, dialogs, tasksForSession: () => [] });
  };
  armWatch();
  keepers.push({ kk, kenv });   // B-1279: its registry names this world's leases (holdNow)
  const app = express(); app.use(express.json());
  app.use(R.router);
  const srv = http.createServer(app); const port = await freePort(); await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  // the lease: the conversation attaches the profile (the keeper launches its ONE Chrome); an ephemeral one starts on the first verb
  if (!ephemeral) await kk.attach({ profileId: prof.id, browserKey: KEY, sessionId: 'sess-' + tag, by: 'user' });
  if (second) await kk.attach({ profileId: prof.id, browserKey: KEY_B, sessionId: 'sess-' + tag + '-b', by: 'user' });
  holdNow();   // B-1279: the profile's daemon and Chrome, held while they live
  const PASSWD = path.join(W, 'passwd.cjs'); fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const env = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${port}`, VIBESPACE_SESSION_TOKEN: TOKEN, VIBESPACE_SESSION_CWD: W };
  // (r4456: `holdGo` — a preload of the leg's own HOLDS this one child at its start until that file exists: the dialog control's placed red)
  const cli = (args, { timeoutMs = 90000, token = TOKEN, holdGo = null } = {}) => new Promise((resolve) => {
    const pre = holdGo ? (() => { const f = path.join(W, 'hold-' + path.basename(holdGo) + '.cjs'); fs.writeFileSync(f, `const fs = require('fs'); const t = new Int32Array(new SharedArrayBuffer(4)); while (!fs.existsSync(${JSON.stringify(holdGo)})) Atomics.wait(t, 0, 0, 20);\n`); return ['--require', f]; })() : [];
    const t0 = Date.now(); const c = spawn(process.execPath, ['--require', PASSWD, ...pre, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: { ...env, VIBESPACE_SESSION_TOKEN: token }, cwd: W });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => c.kill('SIGKILL'), timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); const exitAt = Date.now(); holdNow(); resolve({ code, out, err, ms: exitAt - t0, exitAt }); });   // B-1279: held after every command — its times read before the hold (主开发 r8537)
  });
  const cdpHttp = () => String(kk.browserOf(prof.id).cdpUrl || '').replace(/^ws/, 'http').replace(/\/devtools\/browser\/.*$/, ''); // a named world only
  const jsonList = () => new Promise((resolve) => http.get(cdpHttp() + '/json/list', (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => { try { resolve(JSON.parse(b)); } catch { resolve([]); } }); }).on('error', () => resolve([])));
  // B-1279 (主开发 r8061): the lease's daemon by the DRIVER's own word — `session info --json` under the lease's namespace, session
  // and socket root (launch-free: the one call that never starts or restarts a daemon, src/browser-verbs.js), its pid tied to this
  // world by the socket folder it answers, under the world's own runtime folder by path segments through no link, and by a start no
  // earlier than this run's own; never a listing that opens every process's environment. null = not shown (the leg's premise says so)
  // B-1279 (主开发 r8705; r9004 (2) / r9008 (2)): THE LEASE's DAEMON BY ITS OWN SOCKET — the record's own namespace at the folder ABOVE its
  // namespaces (driverSocketRoot: the record's socketDir is the session's run folder itself, and the driver adds namespaces/<ns>/run
  // under the folder it is handed; handed raw, the ask looked one level too deep and named nothing — 241ae1f28's NOT FORMED), checked
  // against each socket of the lease's session (namespaces/<ns>/run/<vs-KEY>.sock) the walk finds under the world's own folder (a link
  // is no directory to the walk); each asked by the driver's own launch-free word (session info — the end's road, asked here
  // asynchronously with a bound three times the driver's measured wait: 主开发 r9086), its answer taken only with its socket folder
  // under the world and a start since this run's. What each ask saw (its milliseconds, the driver's exit, its answer, the tail of its
  // words) is kept for the leg's line and a NOT FORMED line
  let leaseSeen = null;
  const leaseDaemonId = async () => {
    const b = prof ? kk.browserOf(prof.id) : null, sess = Bp.sessionNameFor(KEY);
    const recordRoot = b && b.ns ? driverSocketRoot(b.socketDir, b.ns) : null;
    const seen = leaseSeen = { session: sess, recordNs: (b && b.ns) || null, recordSocketDir: (b && b.socketDir) || null, recordRoot, sockets: [], walkRoots: [], asked: [] };
    const cands = recordRoot ? [{ ns: b.ns, root: recordRoot }] : [];
    const walk = (d, n) => {
      let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of es) {
        if (!e.isDirectory()) continue;
        const q = path.join(d, e.name);
        if (e.name !== 'namespaces') { if (n > 0) walk(q, n - 1); continue; }
        let nss = []; try { nss = fs.readdirSync(q, { withFileTypes: true }); } catch { nss = []; }
        for (const x of nss) { if (!x.isDirectory()) continue; const sp = path.join(q, x.name, 'run', sess + '.sock'); let st = null; try { st = fs.lstatSync(sp); } catch { st = null; } if (st && st.isSocket()) { seen.sockets.push(path.relative(W, sp)); seen.walkRoots.push(d); cands.push({ ns: x.name, root: d }); } }
      }
    };
    walk(W, 6);
    seen.recordRootAgrees = !!recordRoot && seen.walkRoots.includes(recordRoot);   // the record's root, checked against the socket the walk found
    // 主开发 r9048 → r9086 (box row 2579 at feb7a3466, ALL PASS by 30 ms): the driver's own word for the lease (session info at the
    // lease's session) took 15012 ms with the loop free (ended by its 15 s bound, no words) and 14969 ms through the helper's
    // synchronous ask right after it (exit 0, active, its daemon named, the driver 0.38.2) — a bound equal to the driver's own wait,
    // which lost rows 2559 and 2577. THE CURE: the ask ASYNCHRONOUS (this process's loop free: the world's hub, its page server, the
    // watch's socket), its bound 45 s (three times what was measured), its milliseconds in the leg's line; the helper's synchronous ask
    // (bound 15 s) is not asked here. THE MEASURE (r9086 (2)): the same ask TWICE in a row, each timed, each bound 45 s — both long =
    // a wait inside the driver, a long first and a short second = a warm-up; the leg's line says which. The daemon is named by the first
    // answer whose socket folder is under the world and whose start is since this run's, and held as the helper holds one; (C) the
    // keeper record's own daemon (its pid and start, alive or not) is kept beside it
    seen.record = (() => { const rp = b && Number(b.pid) > 1 ? idOf(Number(b.pid)) : null; return { pid: (b && b.pid) || null, start: (b && b.starttime) || null, alive: !!rp && b.starttime != null && String(rp.starttime) === String(b.starttime) }; })();
    const me = idOf(process.pid);
    const ASK_BOUND = 45000;
    const askAsync = (c) => new Promise((resolve) => {
      const askEnv6 = { ...driverEnv(Object.fromEntries(Object.entries(kenv).filter(([k]) => !k.startsWith('VIBESPACE_') && !k.startsWith('AGENT_BROWSER_'))), { roots: [W], tmp: ownTmp(W), home: KH, runnerNames: false }), AGENT_BROWSER_SOCKET_DIR: c.root, AGENT_BROWSER_NAMESPACE: c.ns, AGENT_BROWSER_SESSION: sess, AGENT_BROWSER_JSON: '1' };
      const t0 = Date.now(); let out = '', ch = null;
      try { ch = spawn(REAL_AB, ['session', 'info', '--json'], { env: askEnv6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { resolve({ ms: 0, error: String((e && e.message) || e).slice(0, 120) }); return; }
      ch.stdout.on('data', (d) => { out += d; });
      const tm = setTimeout(() => { try { ch.kill('SIGTERM'); } catch { /* gone */ } }, ASK_BOUND);
      ch.on('error', (e) => { clearTimeout(tm); resolve({ ms: Date.now() - t0, error: String((e && e.code) || e).slice(0, 120) }); });
      ch.on('close', (code, signal) => { clearTimeout(tm); let d = null; try { d = JSON.parse(out.trim().split('\n').pop()).data; } catch { d = null; } resolve({ ms: Date.now() - t0, bound: ASK_BOUND, exit: code, signal: signal || null, active: !!(d && typeof d === 'object' && d.active), pid: d && Number(d.pid) > 1 ? Number(d.pid) : null, socketDir: d && d.socketDir ? String(d.socketDir) : null, version: d && d.version ? String(d.version) : null, words: out.trim().slice(-240) }); });
    });
    const named = (a) => { if (!(a.active && a.pid && tiedUnder(String(a.socketDir || ''), W, { lstat: fs.lstatSync }))) return null; const x = idOf(a.pid); return x && me && Number(x.starttime) >= Number(me.starttime) ? x : null; };
    for (const c of cands.filter((x, i) => cands.findIndex((y) => y.ns === x.ns && y.root === x.root) === i)) {
      const a1 = { road: 'first ask', ns: c.ns, root: c.root, ...(await askAsync(c)) };
      seen.asked.push(a1);
      const a2 = { road: 'second ask, right after', ns: c.ns, root: c.root, ...(await askAsync(c)) };
      seen.asked.push(a2);
      const LONG = 10000, SHORT = 5000, answered = (a) => a.exit === 0 && !a.signal;
      seen.reading = !answered(a1) ? `the first ask did not answer in its ${ASK_BOUND} ms (exit ${a1.exit}, ${a1.signal || 'no signal'})`
        : a1.ms >= LONG && answered(a2) && a2.ms >= LONG ? 'both long: a wait inside the driver'
        : a1.ms >= LONG && answered(a2) && a2.ms < SHORT ? 'a long first and a short second: a warm-up'
        : a1.ms < SHORT && answered(a2) && a2.ms < SHORT ? 'both short: no wait at this row'
        : `neither form (first ${a1.ms} ms, second ${a2.ms} ms, the second ${answered(a2) ? 'answered' : 'did not answer'})`;
      seen.ms = [a1.ms, a2.ms]; seen.bound = ASK_BOUND;
      const id = named(a1) || named(a2);
      if (id) { held.add(id, 'driver daemon (asked)', `leg 6: the lease ${sess} in ${c.ns} (asked with the loop free)`, { group: true }); held.addTree(id, 'driver daemon (asked)', `leg 6: the lease ${sess} in ${c.ns}`); return id; }
    }
    return null;
  };
  const close = async () => { ROAD.ran(); holdNow(true);   // B-1279 (主开发 r8502): the product's own stop for each browser the world's keeper names, then its shutdown
    // B-1279 (主开发 r8537 F3): each with the suite's own bound (30 s), said when it runs out or fails; the identity end follows
    for (const p of kk.list().profiles) await boundedStop(kk.stop(p.id, { why: 'user' }), `the keeper's stop of ${p.id}`); for (const e of kk.ephemerals()) await boundedStop(kk.stop(e.profileId, { why: 'user' }), `the keeper's stop of ${e.profileId}`);
    dialogs.shutdown(); kk.shutdown();   // B-1279: the world held while it lives, before its keeper shuts down
 await boundedStop(new Promise((r) => srv.close(() => r())), `the world's own server's close`, { ms: 10000 }); };
  const cliB = (args, o = {}) => cli(args, { ...o, token: TOKEN_B });
  return { kk, mk, rt: rtW, seenOpts, kenv, srvClose: (cb) => srv.close(cb), prof, cli, cliB, opens, jsonList, leaseDaemonId, leaseSeen: () => leaseSeen, close, dir: W, get dialogs() { return dialogs; }, restartWatch: () => { dialogs.shutdown(); armWatch(); }, KEY, ephemeral, launchCfg: () => { try { return JSON.parse(fs.readFileSync(kk.machineConfigFile('machine', prof.id), 'utf8')); } catch { return null; } } };
}
const HEAD = 'A page dialog is open and the page will not move until it is answered — ';
async function typeDraft(w, text) {
  let r = await w.cli(['open', U('/form')]); if (r.code !== 0) return r;
  r = await w.cli(['click', '#f']); if (r.code !== 0) return r;
  return w.cli(['type', '#f', text]);
}
try {
  let w;
  try { w = await world('lane'); } catch (e) { skip(`the keeper could not launch a browser here: ${e && e.message}`); w = null; }
  if (w) {
    console.log('— the lane: a real beforeunload through the real keeper + routes + CLI + watch');
    ok(gateOf(w.launchCfg()) && w.launchCfg().noAutoDialog === true, 'the keeper\'s LAUNCH config for this browser holds page dialogs (noAutoDialog — launched after the lane)', w.launchCfg());
    let r = await typeDraft(w, 'draft text');
    ok(r.code === 0, 'the agent opened the compose page, clicked and typed (sticky user activation)', r);
    // ① the navigation the page holds
    const before = w.opens.length;
    r = await w.cli(['open', U('/other-1')]);
    const ev = w.opens[before];
    ok(r.code === 1 && gateOf(r.out.startsWith(HEAD + 'beforeunload: "Leave site? Changes you made may not be saved.". Answer it: vibespace-browser dialog accept [text]  |  vibespace-browser dialog dismiss.  (beforeunload: accept = leave the page and lose unsaved input; dismiss = stay.)')) && verdictOf(/\[dialog_open\]/.test(r.err)), '① `open` elsewhere ⇒ [dialog_open], exit 1, THE sentence first (the real 0.38.1 + Chrome)', r);
    ok(gateOf(ev) && ev.type === 'beforeunload' && r.exitAt - ev.at > 0 && r.exitAt - ev.at < 1000, `① …within 1 s of Chrome's own javascriptDialogOpening (${ev ? r.exitAt - ev.at : '?'} ms; the pre-lane shape sat 30 s)`, { ev, r: r.ms });
    const jl = (await w.jsonList()).find((t) => t.type === 'page' && /\/other-1|\/form/.test(t.url));
    ok(gateOf(jl) && gateOf(/\/other-1$/.test(jl.url)) && jl.title === 'COMPOSE-DRAFT', `① Chrome's /json/list shows userW's signature — the pending url over the OLD title ("${jl && jl.title}")`, jl);
    // ②
    r = await w.cli(['get', 'url']);
    ok(r.code === 1 && gateOf(r.out.split('\n')[0].startsWith(HEAD + 'beforeunload:')) && gateOf(/It has been open for/.test(r.out)) && r.ms < 5000, `② the next verb repeats it at once (${r.ms} ms) — \`get url\` with the dialog line first`, r);
    // ③ dismiss ⇒ stay, draft kept
    r = await w.cli(['dialog', 'dismiss']);
    ok(r.code === 0 && verdictOf(/dismissed — the page stays/.test(r.out)), '③ `dialog dismiss` answers it through the watch', r);
    await sleep(500);
    r = await w.cli(['get', 'value', '#f']);
    const t1 = await w.cli(['get', 'title']);
    ok(r.code === 0 && gateOf(/draft text/.test(r.out)) && verdictOf(/COMPOSE-DRAFT/.test(t1.out)), '③ …the page STAYS with the typed draft (never silently discarded)', { v: r, t: t1 });
    // ④ accept ⇒ leave
    r = await w.cli(['open', U('/other-2')]);
    ok(r.code === 1 && verdictOf(r.out.startsWith(HEAD)), '④ the next navigation is held again (the draft is still unsaved)', r);
    r = await w.cli(['dialog', 'accept']);
    ok(r.code === 0 && verdictOf(/accepted — the page is being left/.test(r.out)), '④ `dialog accept` = leave', r);
    const t2 = await until(async () => { const x = await w.cli(['get', 'title']); return /OTHER \/other-2/.test(x.out) ? x : null; }, 8000, 300);
    ok(!!t2, '④ …the held navigation completes');
    // ⑤ an alert
    await w.cli(['open', U('/form')]);
    r = await w.cli(['click', '#b']);
    ok(r.code === 0 && gateOf(/\(a page alert was auto-accepted: "hello from alert"\)/.test(r.err)) && !/blocking the page/.test(r.out + r.err), '⑤ an alert from a click is accepted by the watch and said once (the browser CLI\'s own "blocking" line replaced)', r);
    const r5 = await w.cli(['get', 'title']);
    ok(r5.code === 0 && !/auto-accepted/.test(r5.err), '⑤ …once');
    // ⑥ userW's shape: the lease's daemon dies under an open dialog
    r = await typeDraft(w, 'second draft');
    // B-1279: the lease's daemon named by the driver itself, read while nothing holds the page (the same daemon holds it next)
    const id6 = await w.leaseDaemonId();
    { const s6 = w.leaseSeen() || {}; const ms6 = Array.isArray(s6.ms) ? s6.ms : [];
      console.log(`  · ⑥ the driver's own word for the lease (session info, each ask bound ${s6.bound || '?'} ms, the loop free — 主开发 r9086): first ${ms6[0] == null ? 'not asked' : ms6[0] + ' ms'}, second ${ms6[1] == null ? 'not asked' : ms6[1] + ' ms'} — ${s6.reading || 'not read'}`);
      console.log(`  · ⑥ what the asks saw (and (C) the keeper's record): ${JSON.stringify(s6)}`); }
    const held6 = await w.cli(['open', U('/other-3')]);
    ok(held6.code === 1 && verdictOf(held6.out.startsWith(HEAD)), '⑥ a dialog holds the page again', held6);
    const pids = id6 && endId(id6, 'SIGKILL').ok ? [id6.pid] : []; // by identity (主开发 r5980): only while it is still that process
    await until(() => { const now = id6 && idOf(id6.pid); return !now || String(now.starttime) !== String(id6.starttime); }, 3000);
    r = await w.cli(['dialog', 'accept']);
    // B-1279 (主开发 r8705): a scene that did not form is said by name, never judged: no daemon of the lease was named, so none was killed
    if (!id6) ok(false, `⑥ NOT FORMED: the driver named no daemon of this lease under the world's own folder, so none was killed mid-hold and the watch's answer is not judged here — what the leg saw: ${JSON.stringify(w.leaseSeen())}`, r); else
    ok(pids.length >= 1 && r.code === 0 && verdictOf(/accepted/.test(r.out)), `⑥ the lease's daemon (${pids.join(',')}) killed mid-hold — a new daemon could neither see nor answer it (measured), the watch answers it: \`dialog accept\``, { r, lease: id6 || 'NOT SHOWN: the driver named no daemon of this lease under the world\'s runtime folder' });
    const st6 = await w.cli(['dialog', 'status']);
    const next = await w.cli(['get', 'title']);
    ok(st6.code === 0 && st6.out.trim() === ST.NO_DIALOG_TEXT && next.code === 0 && next.ms < 10000 && !/not responding/.test(next.out + next.err), `⑥ …the dialog is gone and the page ANSWERS the next daemon (${next.ms} ms: "${next.out.trim()}") — never the measured 16 s "tab is not responding"`, { st6, next });
    // measured here: Chrome cancelled the held navigation when its initiator went away — the page stays alive; the agent re-runs `open`
    let again = await w.cli(['open', U('/other-3')]);
    if (again.code === 1 && again.out.startsWith(HEAD)) { await w.cli(['dialog', 'accept']); }
    const t3 = await until(async () => { const x = await w.cli(['get', 'title']); return /OTHER \/other-3/.test(x.out) ? x : null; }, 15000, 400);
    ok(!!t3, '⑥ …and the agent reaches the page it was going to (re-run `open`, answering the page\'s dialog again if it asks)', again);
    // ⑦ VERIFY r1 A5: a confirm held across a VibeSpace RESTART — the new watch attaches after the dialog opened and
    // cannot see into the tab (measured: its Page.enable never answers); before the fix `dialog status|dismiss` said "No
    // page dialog is open" and the stuck words pushed a Restart, while the lease's own daemon had seen the dialog
    await w.cli(['open', U('/form')]);
    r = await w.cli(['click', '#c']);
    ok(r.code === 1 && verdictOf(r.out.startsWith(HEAD + 'confirm: "Discard this draft?" (the page\'s own words)')), '⑦ a confirm holds the page', r);
    w.restartWatch();
    r = await w.cli(['open', U('/other-7')]);
    ok(r.code === 1 && gateOf(r.out.startsWith(HEAD + 'confirm: "Discard this draft?"')) && gateOf(/\[dialog_open\]/.test(r.err)) && r.ms < 10000, `⑦ right after the restart the next verb still names the dialog (${r.ms} ms) — the lease's daemon's line, as THE sentence`, r);
    r = await w.cli(['dialog', 'status']);
    ok(r.code === 0 && gateOf(/confirm dialog is open: "Discard this draft\?"/.test(r.out)) && !/No page dialog is open/.test(r.out), '⑦ `dialog status` asks the browser\'s own view — never "No page dialog is open"', r);
    r = await w.cli(['dialog', 'dismiss']);
    const t7 = await w.cli(['get', 'title']);
    ok(r.code === 0 && t7.code === 0 && gateOf(/COMPOSE-DRAFT/.test(t7.out)) && t7.ms < 10000, `⑦ \`dialog dismiss\` is answered by the daemon that saw it; the page answers again (${t7.ms} ms) — no Restart, nothing typed lost`, { r, t7 });
    await w.close();
  }
  // ⑧ B-346d (主开发 r9290 / r9317, lane lg-store-writes) — NOT ANSWERED IS NOT DEAD, the scene probe row 2637 measured: the keeper's OWN
  // session holds a navigation behind the page's leave-page dialog (driven through the keeper's own configured road: its launch config,
  // its pinned CLI, the launch's pairs), then a HUB START inside that hold (the old keeper shut down, a new one over the same data
  // booted): its adoption's session-info ask runs out at the runner's 15 s. Judged: the SAME daemon (pid and start) and its Chrome
  // stand, the record is live and says it did not answer in time, the hub's signal ledger holds nothing for that pid. RED: the
  // candidate's adoption (a keeper copy without the law) ENDS them. A scene that does not form is NOT FORMED by name, never judged
  async function heldAdopt(KM, tag) {
    let h; try { h = await world(tag); } catch (e) { return { notFormed: `the keeper could not launch a browser here: ${e && e.message}`, launchFailed: true, driver: launchSeen.get(tag) || null }; }
    const rec0 = h.kk._reg().browsers[h.prof.id] || {}, id0 = { pid: rec0.pid, starttime: rec0.starttime };
    const ch0 = rec0.browser && Number(rec0.browser.pid) > 1 ? { pid: rec0.browser.pid, starttime: rec0.browser.starttime } : null;
    const same = (x) => { if (!x || !(Number(x.pid) > 1)) return false; const n = idOf(Number(x.pid)); return !!n && String(n.starttime) === String(x.starttime); };
    const o = h.seenOpts.get(rec0.ns) || null;
    const done = async (out) => { holdNow(); try { await boundedStop(new Promise((res) => h.srvClose(() => res())), `the ${tag} world's own server's close`, { ms: 10000 }); } catch { } return out; };
    if (!o || !same(id0)) { try { h.dialogs.shutdown(); h.kk.shutdown(); } catch { } return done({ notFormed: !o ? 'the keeper\'s own options for its namespace were never seen' : 'the keeper\'s recorded daemon is not alive', id0 }); }
    const ex = (argv, timeout = 15000) => h.rt.exec(rec0.ns, argv, { ...o, extraEnv: { ...(rec0.launchEnv || { AGENT_BROWSER_IDLE_TIMEOUT_MS: '0' }), ...((o && o.extraEnv) || {}) }, timeout });
    for (const argv of [['open', U('/form')], ['click', '#f'], ['type', '#f', 'held draft']]) {
      await ex(argv);
      if (!same(id0)) { try { h.dialogs.shutdown(); h.kk.shutdown(); } catch { } return done({ notFormed: `the keeper's daemon changed (its pid or start) across «${argv[0]}»`, id0 }); }
    }
    const t0 = Date.now(), r = await ex(['open', U('/other-h')], 3000), heldMs = Date.now() - t0;
    if (r.ok || heldMs < 2900 || !same(id0)) { try { h.dialogs.shutdown(); h.kk.shutdown(); } catch { } return done({ notFormed: 'the navigation was not held (its command answered before the 3 s cut)', heldMs, ok: r.ok }); }
    h.dialogs.shutdown(); h.kk.shutdown();   // the hub's process ends: its keeper shut down, its browsers left running
    const k2 = h.mk(KM); keepers.push({ kk: k2, kenv: h.kenv });
    const tb = Date.now(); await k2.boot(); const bootMs = Date.now() - tb;
    const v = k2.browserOf(h.prof.id) || {};
    const out = { heldMs, bootMs, daemonStands: same(id0), chromeStands: ch0 ? same(ch0) : null, state: v.state, note: v.note || '', lastError: v.lastError || '', signals: SLm.signalsTo(Number(id0.pid)).length };
    k2.shutdown();
    // 主开发 r9392 (box row 2700): the scene's OWN processes end HERE, by identity (the run's own, held), once judged — a world launched
    // after it never starts inside this world's held navigation (row 2700's red world, launched about 23 s into the green world's open
    // hold, did not start; every world launched after that window started, a keeper copy's among them)
    for (const x of [id0, ch0]) if (x && same(x)) { try { endId(x, 'SIGKILL'); } catch { /* gone meanwhile */ } }
    await until(() => !same(id0) && !(ch0 && same(ch0)), 5000);
    return done(out);
  }
  console.log('— ⑧ B-346d: a hub start INSIDE the keeper\'s own hold (a page\'s leave-page dialog) — not answered is not dead');
  {
    // r9392: the RED world first — the candidate's adoption ends its own daemon and Chrome; the green world launches after it, clean
    const ks8 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const K8 = MUT.load('src/server/browser-keeper.js', editAnchor(ks8, '          own = O.reownVerdict({ daemonAnswered: answered, active, ask: active || !answered ? await askPages(rec) : null, recorded: true });', '          own = O.reownVerdict({ daemonAnswered: answered, active, ask: active ? await askPages(rec) : null });', 'src/server/browser-keeper.js'), 'held-ended');
    let r8 = await heldAdopt(K8, 'held-red');
    // r9402 (rows 2700 / 2703): the red world's launch did not start where the green one's did; the driver's own answer is printed, and
    // the world is tried ONCE more under a tag as long as the green one's ('hred', the one difference the code names: every path of the
    // world 4 bytes longer) — the first answer tells the cause, the second judges the red
    if (r8.notFormed && r8.launchFailed) { console.log(`  · ⑧ the red world «held-red» did not start — the driver's own answer: ${JSON.stringify(r8.driver)}`); const again = await heldAdopt(K8, 'hred'); console.log(`  · ⑧ …tried once more as «hred»: ${again.notFormed ? 'did not start either — ' + JSON.stringify(again.driver) : 'it started'}`); r8 = { ...again, firstTry: r8.driver }; }
    if (r8.notFormed) ok(false, `⑧ RED CONTROL NOT FORMED: ${r8.notFormed} — not judged (the driver's own answer: ${JSON.stringify(r8.driver || null)})`, r8);
    else ok(!r8.daemonStands && r8.state !== 'ready', `⑧ RED CONTROL (the candidate's adoption): the hub start ENDS the held daemon (${r8.state}: ${String(r8.lastError).slice(0, 140)})`, r8);
    const g8 = await heldAdopt(Kk, 'held');
    if (g8.notFormed) ok(false, `⑧ NOT FORMED: ${g8.notFormed} — not judged (the driver's own answer: ${JSON.stringify(g8.driver || null)})`, g8);
    else if (g8.chromeStands == null) ok(false, `⑧ NOT FORMED: the keeper recorded no Chrome for the held browser, so «its Chrome stands» cannot be judged (r9551 L6) — not judged`, g8);
    else ok(g8.daemonStands && g8.chromeStands === true && g8.state === 'ready' && /did not answer its session info in time/.test(g8.note) && g8.signals === 0, `⑧ a hub start inside the keeper's own hold (its navigation held ${g8.heldMs} ms): the SAME daemon and its Chrome stand, the record is live and says it did not answer in time, nothing signalled to that pid (the boot took ${g8.bootMs} ms)`, g8);
  }
  // VERIFY r2 #3 (the real stack): a SHARED named profile, TWO conversations each on ITS tab, a confirm held on BOTH tabs at
  // once, no live view (the watch cannot tell whose tab is whose: `unattributed`) — each conversation's verbs name and
  // answer ITS OWN tab's dialog only (the lease's own daemon answers for its tab; the watch attributes nothing)
  console.log('— r2 #3: two conversations on one shared profile, a dialog on both tabs');
  let s2 = null; try { s2 = await world('two', { second: true }); } catch (err) { skip(`two conversations: the keeper could not launch: ${err && err.message}`); }
  if (s2) {
    // one driver at a time (owner ruling A (2)): each conversation acts in ITS turn — A, then (A quiet) B, then A, then B
    const turn = () => sleep(1700);
    const oa = await s2.cli(['open', U('/ask/A')]);
    const ca = await s2.cli(['click', '#c']); // A's page asks — [dialog_open] (the lease daemon's own line, converted: the watch cannot tell whose tab)
    await turn();
    const ob = await s2.cliB(['open', U('/ask/B')]);
    const cb = await s2.cliB(['click', '#c']); // …and B's page asks too: BOTH dialogs are open at once
    const pages = (await s2.jsonList()).filter((t) => t.type === 'page' && /\/ask\//.test(t.url));
    ok(oa.code === 0 && ob.code === 0 && pages.length === 2, `r2 #3 setup: each conversation opened ITS page in ITS tab of the one shared browser (${pages.length} tabs), one driver at a time`, { oa: oa.err.slice(0, 300), ob: ob.err.slice(0, 300), pages: pages.map((x) => x.url) });
    await turn();
    const sa = await s2.cli(['dialog', 'status']);
    await turn();
    const sb = await s2.cliB(['dialog', 'status']);
    ok(gateOf(/A asks: discard\?/.test(ca.out)) && gateOf(/B asks: transfer\?/.test(cb.out)) && !/B asks/.test(ca.out + ca.err) && !/A asks/.test(cb.out + cb.err)
      && gateOf(/A asks: discard\?/.test(sa.out)) && !/B asks/.test(sa.out + sa.err) && gateOf(/B asks: transfer\?/.test(sb.out)) && !/A asks/.test(sb.out + sb.err),
      'r2 #3: with BOTH dialogs held, each conversation\'s click and `dialog status` name ITS page\'s dialog only (never the other conversation\'s words)', { ca: ca.out.slice(0, 160) + ca.err.slice(0, 160), cb: cb.out.slice(0, 160) + cb.err.slice(0, 160), sa: sa.out.slice(0, 200) + sa.err.slice(0, 200), sb: sb.out.slice(0, 200) + sb.err.slice(0, 200) });
    await turn();
    const da = await s2.cli(['dialog', 'dismiss']);
    await sleep(300);
    const sa2 = await s2.cli(['get', 'title']);
    await turn();
    const sb2 = await s2.cliB(['dialog', 'status']);
    ok(da.code === 0 && sa2.code === 0 && gateOf(/ASK A/.test(sa2.out)) && verdictOf(/B asks: transfer\?/.test(sb2.out)), 'r2 #3: A\'s `dialog dismiss` answers A\'s dialog only — A\'s page answers again, B\'s dialog is still open for B', { da: da.out + da.err, sa2: sa2.out + sa2.err, sb2: sb2.out + sb2.err });
    const db = await s2.cliB(['dialog', 'accept']);
    await sleep(300);
    const sb3 = await s2.cliB(['get', 'title']);
    ok(db.code === 0 && sb3.code === 0 && verdictOf(/ASK B/.test(sb3.out)), 'r2 #3: B answers its own', { db: db.out + db.err, sb3: sb3.out + sb3.err });
    await s2.close();
  }
  // THE COMMON AGENT PATH: the conversation's own EPHEMERAL browser (rung D — its spawn config holds dialogs)
  console.log('— the ephemeral browser (rung D): the same dialog through the conversation\'s own browser');
  let e = null; try { e = await world('eph', { ephemeral: true }); } catch (err) { skip(`ephemeral: the keeper could not start a browser: ${err && err.message}`); }
  if (e) {
    let r = await typeDraft(e, 'eph draft');
    const rec = e.kk.ephemeralFor(e.KEY);
    ok(r.code === 0 && gateOf(rec) && rec.state === 'ready' && e.kk.holdsDialogsFor(rec.profileId) === true, 'the first verbs started the conversation\'s own browser (managed ephemeral); it holds dialogs (its spawn config says noAutoDialog)', { r, rec });
    const b0 = e.opens.length;
    r = await e.cli(['open', U('/other-e')]);
    const ev = e.opens[b0];
    ok(r.code === 1 && gateOf(r.out.startsWith(HEAD + 'beforeunload:')) && gateOf(ev) && r.exitAt - ev.at < 1000, `ephemeral: \`open\` elsewhere ⇒ [dialog_open] within 1 s of the event (${ev ? r.exitAt - ev.at : '?'} ms)`, r);
    r = await e.cli(['dialog', 'dismiss']);
    await sleep(400);
    const v = await e.cli(['get', 'value', '#f']);
    ok(r.code === 0 && verdictOf(/draft/.test(v.out)), 'ephemeral: `dialog dismiss` keeps the page and the draft', { r, v });
    await e.close();
  }
  // CONTROL: the pre-lane launch config (nothing holds the dialog) — 0.38.1 accepts the beforeunload silently
  console.log('— CONTROL: a keeper whose launch holds nothing (the pre-lane config)');
  const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const needle = "    if (!mark) return kind !== 'ephemeral';";
  if (!ksrc.includes(needle)) ok(false, 'control setup: the dialog rule is found in src/server/browser-keeper.js');
  else {
    const Kmut = MUT.load('src/server/browser-keeper.js', editAnchor(editAnchor(ksrc, needle, '    return false;', "src/server/browser-keeper.js"), 'rec.holdDialogs = true;', '', "src/server/browser-keeper.js", 'join'), 'no-hold'); // the pre-lane keeper: no noAutoDialog in any file, no launch stamp
    let c = null; try { c = await world('ctl', { Kmod: Kmut }); } catch (e) { skip(`control: the keeper could not launch: ${e && e.message}`); }
    if (c) {
      ok(gateOf(c.launchCfg()) && c.launchCfg().noAutoDialog === undefined, 'control setup: its launch config carries no noAutoDialog');
      // r4456 (the flake census, round 2): the fault is judged by its FACTS — the navigation answers ok, the page left is the OTHER one,
      // the typed draft is gone — never by the child's wall time (`r.ms < 5000` read red on a loaded box with the fault shown); the
      // CLI's own 90 s kill is the harness's named expiry. PLACED FIRST, RED AT WILL: the same fault on a SLOW child — its CLI held at
      // its start (a preload of the leg's own) until the old verdict's own 5 s bound has passed: every fact of the fault shows, the old
      // verdict (with the time term) reads red, the verdict on the facts reads the fault
      await typeDraft(c, 'held draft');
      const goF = path.join(c.dir, 'held-open.go'); try { fs.unlinkSync(goF); } catch { }
      const letGo = setTimeout(() => fs.writeFileSync(goF, ''), 5100);   // let go once the old verdict's own bound is past
      const rh = await c.cli(['open', U('/other-c')], { holdGo: goF }); clearTimeout(letGo);
      const th = await c.cli(['get', 'title']);
      await c.cli(['open', U('/form')]);
      const vh = await c.cli(['get', 'value', '#f']);
      const faultH = rh.code === 0 && /OTHER \/other-c/.test(th.out) && !/held draft/.test(vh.out);
      ok(gateOf(faultH) && !(rh.ms < 5000), `CONTROL PLACED (r4456): its CLI held past 5 s (${rh.ms} ms), the fault shows (code ${rh.code}, the OTHER page, the draft gone) — the old verdict with its time term reads red with nothing wrong; the verdict on the facts reads the fault`, { rh: { code: rh.code, ms: rh.ms }, t: th.out, v: vh.out });
      if (rh.code === null) console.log('    · HARNESS (CONTROL): the held CLI was killed at its own 90 s bound');
      await typeDraft(c, 'lost draft');
      const r = await c.cli(['open', U('/other-c')]);
      const t = await c.cli(['get', 'title']);
      await c.cli(['open', U('/form')]);
      const v = await c.cli(['get', 'value', '#f']);
      if (r.code === null) console.log('    · HARNESS (CONTROL): the navigation\'s CLI was killed at its own 90 s bound');
      ok(r.code === 0 && gateOf(/OTHER \/other-c/.test(t.out)) && !/lost draft/.test(v.out), `CONTROL: without it the navigation answers ok (in ${r.ms} ms) and the typed draft is GONE — the browser CLI's silent beforeunload accept the lane turns off`, { r, t: t.out, v: v.out });
      ok(gateOf(/the browser accepted the page's leave-page dialog by itself — the page was left and what was typed on it is gone/.test(r.err)) && !/dialog_open/.test(r.out + r.err), '…and on such a browser (launched before the lane) the watch never reports a dialog 0.38.1 closes itself — it SAYS afterwards that the draft is gone', r);
      await c.close();
    }
  }
} finally {
  pages.close();
  // B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
  WHO.say(ok);
  endDone = endAll();
  console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
  // B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing);
  // B-1279 (主开发 r8537): unless a world ran the real driver — a run that then named nothing is red
  const vj = verdictJudged(endDone.v, { ranDriver: !!ver && worldsMade > 0 });
  if (vj.judged) ok(vj.pass, vj.text, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
  cleanup();
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed, ${skipped} skipped)` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
