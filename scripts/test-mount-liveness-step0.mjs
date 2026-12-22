#!/usr/bin/env node
// STEP 0 OF THE MOUNT LIVENESS RULE, AS A GATE (B-23c4, lane bl-tests-e, 2026-11-17 — left by lanes mount-liveness 372968da0 and
// mount-readers-blocked e742f7182, both over budget). The OneDrive fix rests on ONE measured fact: on the hub's rclone mount a
// ROOT getattr (`ls -d <mountpoint>`) is answered by the mount daemon WITHOUT a backend call — so the liveness probe can tell
// «the network stalls» (the backend stopped: ls -d still answers) from «the daemon is stuck» (ls -d hangs). It was measured once
// by hand (/var/tmp/vibespace-lanes/mount-liveness/step0.sh) and never again; an rclone upgrade could change it silently.
// test-mount-liveness is PURE (stubbed probes); test-sync-fs-guard-server SIGSTOPs only the daemon. Nothing stopped the BACKEND.
//
// DRIVEN: a scratch `rclone serve webdav` over a scratch folder (the backend), the hub's OWN mount argv over it
// (src/mount-argv.js rcloneMountArgs — the hub's cached-mount row, a scratch cache dir), and a probe that never waits on a stuck
// child (each `ls -d` / `ls` runs detached and is judged by a deadline):
//   · warm, then COLD with the backend SIGSTOPped past the directory cache: `ls -d` still answers, under 2 s — while a LISTING
//     gets no answer (the premise: the backend really is stopped);
//   · NEGATIVE CONTROL (the probe can say «hung»): the mount DAEMON SIGSTOPped — `ls -d` does NOT answer within 4 s.
//   · ③ «paced» MEASURED ON THE REAL PROGRAM (主开发 r9298, lane nl-mounts): a second mount of its own over the same backend, the hub's
//     argv WITH the OneDrive row's rate and its control socket; four walkers list a scratch tree of 120 empty folders; while they
//     walk, ONE profile read by the product's own helper (src/mounts.js _rcStacks) — LIVENESS.pacedWitness counts the calls waiting
//     in the daemon's own rate limit (the frames by name); the control: the same daemon at rest counts none; the product's own read
//     of the rate (_pacedRate: rc options/get) gives the argv's rate. A walk that shows none waiting is NOT FORMED, said, never green.
// THE PROGRAM (主开发 r9303): a row hands it by its path in VS_STEP0_RCLONE (a value that names no file is refused by name: red);
// else data/bin/rclone, else PATH. Its version is said and judged against the product's pin (MountManager.RCLONE_PIN): ③ is formed
// on the pin only, and ① ② read on another program make the row PARTIAL — a green there is that program's, never the pin's.
// Without rclone, fusermount3 or /dev/fuse the suite says so by name and judges nothing. Everything lives under one scratch root;
// never a mount of the person's. A heavy suite: the lane that wrote it ran none; its first run is the integrator's.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, freePort } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const which = (b) => { const r = spawnSync('sh', ['-c', `command -v ${b}`], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
const { ok, report } = checker();   // THE assertion helper (B-1747): a swap throws
// 主开发 r9303 (a): THE PROGRAM BY ONE ENVIRONMENT NAME — since 2.368.9 a row's tree holds no data/bin/rclone, so a box row hands the
// product's pinned program by its path in VS_STEP0_RCLONE; a handed value that names no file is refused BY NAME (red, the suite stops),
// never a fall to the lookup. Not handed (unset or empty): today's lookup — data/bin/rclone, else the PATH
const HANDED = process.env.VS_STEP0_RCLONE || '';
let handedIs = 'a file';
if (HANDED) { try { if (!fs.statSync(HANDED).isFile()) handedIs = 'something that is not a file'; } catch { handedIs = 'nothing there'; } }
if (HANDED && handedIs !== 'a file') { ok(false, `VS_STEP0_RCLONE is handed but names ${handedIs} (its value not printed) — refused by name, never a fall to data/bin/rclone or the PATH`); report(); }
const RCLONE = HANDED || (fs.existsSync(path.join(repo, 'data/bin/rclone')) ? path.join(repo, 'data/bin/rclone') : which('rclone'));
const FUSERMOUNT = which('fusermount3') || which('fusermount');
if (!RCLONE || !FUSERMOUNT || !fs.existsSync('/dev/fuse')) { console.log(`SKIP: step 0 needs rclone (VS_STEP0_RCLONE, data/bin/rclone or PATH) + fusermount3 + /dev/fuse (rclone ${!!RCLONE}, fusermount ${!!FUSERMOUNT}, /dev/fuse ${fs.existsSync('/dev/fuse')})`); console.log('ALL PASS (0)'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 主开发 r9303 (b): THE VERSION, SAID AND JUDGED against the product's pin — read from the product (MountManager.RCLONE_PIN, a static:
// nothing of the manager starts), never typed here
const MM = require(path.join(repo, 'src/mounts.js')).MountManager, PIN = MM.RCLONE_PIN;
const VER = (/^rclone (v\S+)/m.exec(spawnSync(RCLONE, ['version'], { encoding: 'utf8', timeout: 20000 }).stdout || '') || [])[1] || '(no version said)';
const ON_PIN = VER === PIN;
console.log(`  (the mount program: rclone ${VER} — ${ON_PIN ? `the product's pin ${PIN}` : `NOT the product's pin ${PIN}`}; ${HANDED ? 'handed by VS_STEP0_RCLONE' : 'by the lookup: data/bin/rclone, else the PATH'})`);

// OUR exit hooks FIRST (registered before scratch() registers the root's removal): resume, unmount, end — so the removal never
// walks a live FUSE mount, nor waits on a stopped daemon (B-23c4 reader; the model's «OURS first»)
let serve = null, mount = null, mounted = false, MNT = null;
let mount3 = null, mounted3 = false, MNT3 = null;   // ③'s own mount (主开发 r9298), ended here with the rest
const probes = new Set();   // probe children that never answered (a stopped mount leaves them waiting) — ended after SIGCONT
const walkers = new Set();  // ③'s walkers still running — each ended by its held handle at its deadline, any left ended here
const cleanup = () => {
  for (const c of [serve, mount, mount3]) { try { c && c.kill('SIGCONT'); } catch { } }   // 主开发 r14719, row B-a2fc slice B: a state signal through the handle (its premise legs judge it)
  if (mounted) { try { spawnSync(FUSERMOUNT, ['-u', '-z', MNT], { timeout: 5000 }); } catch { } mounted = false; }
  if (mounted3) { try { spawnSync(FUSERMOUNT, ['-u', '-z', MNT3], { timeout: 5000 }); } catch { } mounted3 = false; }
  for (const c of [mount3, mount, serve, ...probes, ...walkers]) { try { c && c.kill('SIGKILL'); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const ROOT = scratch('mount-step0');
const SRC = path.join(ROOT, 'src'), CACHE = path.join(ROOT, 'cache'), LOGS = path.join(ROOT, 'logs'), CFG = path.join(ROOT, 'rclone.conf');
// a HOME inside the root for both rclone children (a reader's should): --config and --cache-dir are pinned already; this makes
// «nothing lands in the person's home» true by construction
const HOME_IN = path.join(ROOT, 'home'), HOME_ENV = { HOME: HOME_IN, XDG_CACHE_HOME: path.join(HOME_IN, '.cache'), XDG_CONFIG_HOME: path.join(HOME_IN, '.config') };
MNT = path.join(ROOT, 'mp');
for (const d of [SRC, path.join(SRC, 'sub'), MNT, CACHE, LOGS, HOME_IN]) fs.mkdirSync(d, { recursive: true });
for (let i = 1; i <= 109; i++) fs.writeFileSync(path.join(SRC, `file-${i}.txt`), `f${i}\n`);
// ③'s scratch tree (主开发 r9298 (b)): 120 empty folders in the BACKEND's folder, made BEFORE the backend starts — its own folder cache
// (rclone's file layer keeps a listing 5 min by default) would never show a folder made after ① lists the root
const PACED_TREE = path.join(SRC, 'paced'), PACED_NAMES = Array.from({ length: 120 }, (_, i) => `d${String(i).padStart(3, '0')}`);
fs.mkdirSync(PACED_TREE); for (const n of PACED_NAMES) fs.mkdirSync(path.join(PACED_TREE, n));
fs.writeFileSync(CFG, '');

const mountedAt = (mp) => fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').some((l) => l.split(' ')[4] === mp);   // procfs, never the mount
const isMounted = () => mountedAt(MNT);
/** run `cmd args` DETACHED and judge it by a deadline: {ms, rc} when it answered, {hung: true} when it did not (it is kept to end later) */
const probe = (cmd, args, limitMs) => new Promise((res) => {
  const t0 = process.hrtime.bigint(), c = spawn(cmd, args, { stdio: 'ignore' });
  let done = false;
  const timer = setTimeout(() => { if (!done) { done = true; probes.add(c); res({ hung: true }); } }, limitMs);
  c.on('exit', (code) => { if (done) return; done = true; clearTimeout(timer); res({ ms: Number(process.hrtime.bigint() - t0) / 1e6, rc: code }); });
});

// the backend: a local webdav over SRC
const PORT = await freePort();
serve = spawn(RCLONE, ['serve', 'webdav', SRC, '--addr', `127.0.0.1:${PORT}`, '--config', CFG], { env: { ...process.env, ...HOME_ENV }, stdio: ['ignore', fs.openSync(path.join(LOGS, 'serve.log'), 'a'), fs.openSync(path.join(LOGS, 'serve.log'), 'a')] });
const portOpen = () => new Promise((res) => { const so = net.connect(PORT, '127.0.0.1'); so.on('connect', () => { so.destroy(); res(true); }); so.on('error', () => res(false)); });
for (let i = 0; i < 50 && !(await portOpen()); i++) await sleep(100);
// the hub's OWN mount argv (its cached-mount row) over that backend
const MA = require(path.join(repo, 'src/mount-argv.js'));
// the flags THIS rclone knows, as the hub asks them (mounts.js _rcloneHasFlag): on 1.69.3 and 1.76.1 the hub mounts in `full` mode with the
// fast fingerprint and read-ahead — the mode the rule must hold in (the rc socket is left out: it serves no getattr)
const FLAGS = spawnSync(RCLONE, ['help', 'flags'], { encoding: 'utf8', timeout: 20000 }).stdout || '';
const hasFlag = (name) => new RegExp(`(^|\\s)--${name.replace(/[-]/g, '\\-')}(\\s|=|$)`, 'm').test(FLAGS);
const argv = MA.rcloneMountArgs({ row: null, remote: 'dav:', mountpoint: MNT, cacheDir: CACHE, hasFlag });
const env = { ...process.env, ...HOME_ENV, RCLONE_CONFIG_DAV_TYPE: 'webdav', RCLONE_CONFIG_DAV_URL: `http://127.0.0.1:${PORT}`, RCLONE_CONFIG_DAV_VENDOR: 'other' };
mount = spawn(RCLONE, [...argv, '--config', CFG], { env, stdio: ['ignore', fs.openSync(path.join(LOGS, 'mount.log'), 'a'), fs.openSync(path.join(LOGS, 'mount.log'), 'a')] });
for (let i = 0; i < 100 && !(mounted = isMounted()); i++) await sleep(100);
// every tool is here: a mount that does not come up is RED, never a skip — an rclone that refuses a flag of the hub's argv is the
// very regression this gate exists for
ok(mounted, 'rclone mounts the scratch backend with the hub\'s argv', fs.readFileSync(path.join(LOGS, 'mount.log'), 'utf8').slice(-600));
if (!mounted) { report(); }
const ttlMs = MA.durationMs(MA.dirCacheOf(null).ttl) || 5000;   // the attribute / directory cache the argv sets
console.log(`  (rclone ${spawnSync(RCLONE, ['version'], { encoding: 'utf8' }).stdout.split('\n')[0]} · the hub's argv: ${argv.slice(3).join(' ').slice(0, 160)} · cache ttl ${ttlMs} ms)`);

console.log('① warm, then cold with the BACKEND stopped: the root getattr is the daemon\'s own');
const warm = await probe('ls', ['-d', MNT], 5000), warmList = await probe('ls', [MNT], 10000);
ok(!warm.hung && warm.rc === 0 && !warmList.hung && warmList.rc === 0, `warm: ls -d answers (${warm.ms?.toFixed?.(0)} ms) and a listing answers (${warmList.ms?.toFixed?.(0)} ms)`, { warm, warmList });
serve.kill('SIGSTOP');   // 主开发 r14719, row B-a2fc slice B: a state signal through the handle (its premise legs judge it)
await sleep(ttlMs + 1500);   // past the daemon's directory cache (the argv's --dir-cache-time) AND the kernel's attribute cache: truly cold
const cold = await probe('ls', ['-d', MNT], 2000);
ok(!cold.hung && cold.rc === 0, `cold, the backend SIGSTOPped past the cache's ${ttlMs} ms: ls -d STILL answers (${cold.hung ? 'hung' : cold.ms.toFixed(0) + ' ms'}) — the root getattr needs no backend call (the rule the liveness probe rests on)`, cold);
const coldList = await probe('ls', [MNT], 3000);
ok(coldList.hung === true, 'PREMISE: a LISTING with the backend stopped gets no answer in 3 s — the backend really is stopped (a stop that missed would pass the leg above for nothing)', coldList);
serve.kill('SIGCONT');
await sleep(1000);
const back = await probe('ls', ['-d', MNT], 5000);
ok(!back.hung && back.rc === 0, `the backend resumed: ls -d answers (${back.ms?.toFixed?.(0)} ms)`, back);

console.log('② NEGATIVE CONTROL: the mount DAEMON stopped — the same probe says «hung»');
mount.kill('SIGSTOP');
await sleep(2500);   // past the KERNEL's attribute cache (rclone's --attr-timeout, 1 s by default): the getattr must reach the daemon
const stuck = await probe('ls', ['-d', MNT], 4000);
ok(stuck.hung === true, 'the daemon SIGSTOPped: ls -d does NOT answer within 4 s — the probe can tell a stuck daemon from a stalled network', stuck);
mount.kill('SIGCONT');
await sleep(1000);
const after = await probe('ls', ['-d', MNT], 5000);
ok(!after.hung && after.rc === 0, `the daemon resumed: ls -d answers again (${after.ms?.toFixed?.(0)} ms)`, after);

// ③ «paced» MEASURED ON THE REAL PROGRAM (主开发 r9298 / r9303): the cure's three frame names come from the published source; here the
// real daemon's own profile reads them while calls wait in its own request rate limit. On the pin only (the names are pinned there)
const ONEDRIVE = require(path.join(repo, 'src/mount-providers/index.js')).rowOf('onedrive');
const LIVENESS = require(path.join(repo, 'src/mount-liveness.js'));
const CS = require(path.join(repo, 'src/server/child-starter.js'));
/** a walker: `ls` over its folders, DETACHED, held, ended by its handle at its deadline → {ms, rc} | {hung: true} */
const walk = (args, limitMs) => new Promise((res) => {
  const t0 = process.hrtime.bigint(), c = spawn('ls', args, { stdio: 'ignore' });
  walkers.add(c);
  let done = false;
  const timer = setTimeout(() => { if (done) return; done = true; try { c.kill('SIGKILL'); } catch { } res({ hung: true }); }, limitMs);
  c.on('exit', (code) => { walkers.delete(c); if (done) return; done = true; clearTimeout(timer); res({ ms: Number(process.hrtime.bigint() - t0) / 1e6, rc: code }); });
});
/** the profile's stacks by function name, innermost first (names only: never a file path, never the profile whole) */
const stacksIn = (t) => String(t || '').split(/\n(?=\d+ @ )/).map((x) => ({ n: Number((/^(\d+) @ /.exec(x) || [])[1] || 0), fns: x.split('\n').map((l) => (/^#\s+0x[0-9a-f]+\s+(\S+?)\+0x[0-9a-f]+(?:\s|$)/.exec(l) || [])[1]).filter(Boolean) })).filter((x) => x.n > 0);
// cut at the OUTERMOST transport's RoundTrip (net/http's own RoundTrip stands inside rclone's fshttp one)
const isRoundTrip = (f) => f.endsWith('.(*Transport).RoundTrip');
const upToRoundTrip = (fns) => { let i = -1; fns.forEach((f, k) => { if (isRoundTrip(f)) i = k; }); return fns.slice(0, i + 1).join(' ← '); };
async function pacedSection() {
  const RATE = MA.rateOf(ONEDRIVE), names = PACED_NAMES, FOLDERS = names.length, WALKERS = 4, ASK_MS = 5000, WALK_LIMIT_MS = 60000;   // (b): the tree made above, before the backend
  // (a) a mount of its own (a second daemon over the same backend, after ② — ① ② keep their own): the hub's argv WITH the OneDrive
  // row's cells (its rate, its folder cache) by the product's builder, and its control socket as the hub hands it
  MNT3 = path.join(ROOT, 'mp-paced');
  const CACHE3 = path.join(ROOT, 'cache-paced'), SOCK = path.join(ROOT, 'paced.sock'), LOG3 = path.join(LOGS, 'mount-paced.log');
  for (const d of [MNT3, CACHE3]) fs.mkdirSync(d, { recursive: true });
  const argv3 = MA.rcloneMountArgs({ row: ONEDRIVE, remote: 'dav:paced', mountpoint: MNT3, cacheDir: CACHE3, hasFlag, rcSocket: SOCK, dataDir: '' });
  const cell = (f) => { const i = argv3.indexOf(f); return i > 0 ? argv3[i + 1] : null; };
  ok(!!RATE && RATE.ok && cell('--tpslimit') === String(RATE.tps) && cell('--tpslimit-burst') === String(RATE.burst) && argv3.includes('--rc-addr') && Buffer.byteLength(SOCK) < 104,
    `(a) the OneDrive row's argv by the product's builder: --tpslimit ${cell('--tpslimit')} --tpslimit-burst ${cell('--tpslimit-burst')} --dir-cache-time ${cell('--dir-cache-time')}, its control socket (${Buffer.byteLength(SOCK)} bytes of path)`, { rate: RATE });
  mount3 = spawn(RCLONE, [...argv3, '--config', CFG], { env, stdio: ['ignore', fs.openSync(LOG3, 'a'), fs.openSync(LOG3, 'a')] });
  const sockUp = () => { try { return fs.statSync(SOCK).isSocket(); } catch { return false; } };
  for (let i = 0; i < 100; i++) { mounted3 = mountedAt(MNT3); if (mounted3 && sockUp()) break; await sleep(100); }
  ok(mounted3 && sockUp(), '(a) the second mount comes up, its control socket answering on its path', fs.readFileSync(LOG3, 'utf8').slice(-600));
  if (!(mounted3 && sockUp())) return;
  // the product's OWN helpers (src/mounts.js), called with a stand-in for the manager that answers only the socket's path and the
  // program: _rcStacks (the profile, ONE GET of /debug/pprof/goroutine?debug=1 over the socket), _pacedRate (rc options/get
  // blocks=main, through _rcAsk), _rcAsk core/version. The hub's process starter is the suite's own direct child here (bounded,
  // ended at its close or its bound; nothing else of the hub runs)
  CS.setChildStarter({ run: (cmd, args, o = {}) => new Promise((res) => {
    const c = spawn(cmd, args, { env: { ...process.env, ...HOME_ENV, ...(o.envAdd || {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
    probes.add(c);
    const out = [], err = [];
    c.stdout.on('data', (d) => out.push(d)); c.stderr.on('data', (d) => err.push(d));
    let done = false;
    const timer = setTimeout(() => { if (done) return; done = true; try { c.kill('SIGKILL'); } catch { } res({ started: true, timedOut: true }); }, o.timeoutMs || 3000);
    c.on('error', (e) => { if (done) return; done = true; clearTimeout(timer); res({ started: false, error: String((e && e.message) || e) }); });
    c.on('close', (code) => { probes.delete(c); if (done) return; done = true; clearTimeout(timer); res({ started: true, code, stdout: Buffer.concat(out).toString(), stderr: Buffer.concat(err).toString() }); });
  }) });
  const REC = { id: 'step0-paced' }, replies = {};
  const own = { _rcSocketPick: () => ({ path: SOCK }), rcloneBin: () => RCLONE, async _rcAsk(...a) { const r = await MM.prototype._rcAsk.apply(this, a); replies[a[1]] = r; return r; } };
  const ver = await own._rcAsk(REC, 'core/version');
  let said = null; try { said = ver.ok ? JSON.parse(ver.out) : null; } catch { said = null; }
  console.log(`  (the daemon states over its control socket: ${said ? `version ${said.version}, ${said.goVersion}${said.linking ? ', ' + said.linking : ''}` : `nothing readable (${ver.error || 'no JSON'})`})`);
  const rate = await MM.prototype._pacedRate.call(own, REC);
  let rateKeys = []; try { rateKeys = Object.keys(JSON.parse(replies['options/get'].out).main || {}).filter((k) => /tps/i.test(k)); } catch { rateKeys = []; }
  ok(rate === RATE.tps, `(d) the product's own read of options/get (blocks=main) gives the rate the argv gave: ${rate} a second — the reply names it ${JSON.stringify(rateKeys)}`, replies['options/get'] && (replies['options/get'].error || String(replies['options/get'].out || '').slice(0, 200)));
  // (e) THE CONTROL: the same daemon at rest (mounted, nothing walking, a second after its start) — no call waits
  await sleep(1000);
  const rest = await MM.prototype._rcStacks.call(own, REC), atRest = rest.ok ? LIVENESS.pacedWitness(rest.out).waiting : null;
  ok(rest.ok && atRest === 0, `(e) THE CONTROL — the same daemon at rest: ${atRest} calls waiting (its profile answered in ${rest.ms} ms)`, rest.error);
  // (c) the walkers: four held children, each its quarter of the folders, each with its deadline
  const walkS = (FOLDERS + 1 - RATE.burst) / RATE.tps, passedAt = RATE.burst + RATE.tps * ASK_MS / 1000;
  console.log(`  (the arithmetic: ${FOLDERS + 1} listings — the root's and one a folder; the first ${RATE.burst} pass on the saved burst, every other waits its turn at ${RATE.tps} a second: about ${walkS.toFixed(1)} s of walking; at ${ASK_MS / 1000} s at most ${passedAt} can have passed — the burst spent, the rest waiting)`);
  ok(passedAt < FOLDERS + 1 && walkS * 1000 < WALK_LIMIT_MS, `(c) the scene's own arithmetic forms: ${passedAt} < ${FOLDERS + 1} listings by the profile's ask, the walk (${walkS.toFixed(1)} s) inside each walker's ${WALK_LIMIT_MS / 1000} s`);
  const t0 = Date.now(), walks = Array.from({ length: WALKERS }, (_, k) => walk(['-1', '--', ...names.filter((_, i) => i % WALKERS === k).map((n) => path.join(MNT3, n))], WALK_LIMIT_MS));
  await sleep(ASK_MS);
  // (d) ONE profile read while they walk, by the product's own helper
  const running = walkers.size, during = await MM.prototype._rcStacks.call(own, REC), since = Date.now() - t0;
  const waiting = during.ok ? LIVENESS.pacedWitness(during.out).waiting : null, pw = during.ok ? LIVENESS.pacerWitness(during.out) : null;
  const all = during.ok ? stacksIn(during.out) : [], F = LIVENESS.PACED.frames;
  const hit = all.find((x) => { let at = -1; return F.every((f) => (at = x.fns.indexOf(f, at + 1)) >= 0); });
  if (!during.ok) ok(false, `(d) the profile during the walk: no answer through the control socket (${during.error})`);
  else if (waiting === 0) {
    const rt = all.filter((x) => x.fns.some(isRoundTrip)).map((x) => `${x.n} × ${upToRoundTrip(x.fns)}`);   // every one (g)
    console.log(`  ⊘ SKIP ③ (d) NOT FORMED: the profile read during the walk shows 0 calls waiting — ${since} ms after the walk began, ${running} of ${WALKERS} walkers still running; the stacks holding a transport's RoundTrip: ${rt.length ? rt.join(' | ') : 'none'}`);
  } else {
    ok(waiting >= 1 && !!hit, `(d) WHILE THEY WALK (${since} ms in, ${running} of ${WALKERS} walkers running): LIVENESS.pacedWitness says ${waiting} call(s) waiting in the daemon's own rate limit — the frames stand by name on the real program: ${hit ? upToRoundTrip(hit.fns) : '(no stack)'}`);
    ok(!(pw.waiter && pw.sleeper), `(d) …and the same profile is not «limited» (the pacer's begin-call waiter ${pw.waiter}, its sleeper ${pw.sleeper})`);
  }
  const ends = await Promise.all(walks);
  console.log(`  (the walkers: ${ends.map((e) => (e.hung ? `ended by its handle at ${WALK_LIMIT_MS / 1000} s` : `${(e.ms / 1000).toFixed(1)} s, rc ${e.rc}`)).join(' · ')})`);
}
console.log('③ «paced» MEASURED on the real program: calls waiting in the mount\'s OWN request rate limit, read by the product\'s own profile read');
if (!ON_PIN) console.log(`  ⊘ SKIP ③ the witness is pinned by names at the pin ${PIN}; this program is ${VER} — measured nothing (主开发 r9303 (c))`);
else await pacedSection();

// 主开发 r9303 (d): ON WHICH PROGRAM ① and ② were read — off the pin the row is PARTIAL: a green there is that program's, never the pin's
console.log(`  (① and ② were read on rclone ${VER}${ON_PIN ? ', the product\'s pin' : ''})`);
if (!ON_PIN) console.log(`  ⊘ SKIP the pin's reading: ① and ② were read on rclone ${VER}, not the product's pin ${PIN} — a green here is that program's, never the pin's`);

report();
