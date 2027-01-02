#!/usr/bin/env node
// THE SUITES' ONE HUB BOOT — scripts/hub-boot.mjs's legs (P0 of the client/server separation, 2026-11-17; the cure of 主开发's
// four must-fixes the same day). A STAND-IN hub (a 20-line server.js written into a minted root: it listens, writes a line to
// stdout and one to stderr, and starts three DETACHED processes the way the real hub's children run — a grandchild through a
// parent that exits, so no parent id reaches it; one with its cwd outside the root and the HOME it was given inside; one with cwd
// `/`, a HOME outside and the device daemon root inside). A second stand-in hub in ANOTHER minted root is the look-alike: same
// name, same argv shape. An OUTSIDER — a process the helper never started, its cwd in the root and its own HOME outside (a person's
// shell that cd'd in to watch the log) — must survive every stop and every exit. Every stand-in process ends itself when its root
// (or its marker) goes — never on a wall clock shorter than the suite's own deadlines.
//   ① the root — minted fresh; a caller's root refused; the refusals BY NAME judged with EXPLICIT lists of homes, mounts, the
//     checkout and the temp folders, so each leg reads the same in a lanes clone, in production (a checkout under a home on a
//     network mount) and on the runner; a checkout directly under the temp folder mints (the gate's own isolated worktree);
//     a mount table that cannot be read refuses; startHub's own refusals (tree / HOME / a HOME linked out / daemon roots / §57)
//   ② start + log · ③ the judgement over live processes: selected ONLY by the environ (the HOME / the daemon root the helper
//     handed out); the outsider (cwd only) is near, never selected · ④ hubOnly + a second start · ⑤ stop: everything of both
//     starts ended, the outsider and the look-alike untouched, the outsider SAID on stderr
//   ⑥ RESOLVED paths and the order (a fake /proc over real links) · ⑦ the identity re-read, the re-list, «not ours to signal»,
//     «no start time recorded», a process in an uninterruptible wait never read, another user's never read (fake /proc) · ⑧ the
//     exit: no process, no root, no worktree record; the outsider survives and is named · ⑨ a signal: a child suite ended by
//     SIGTERM, SIGINT or SIGHUP leaves nothing and DIES BY THAT SIGNAL (its parent reads it) · ⑩ nothing is stopped at a start ·
//     ⑪ a mount inside the root (or an unreadable mount table) stops both removals — the worktree's and the root's
//   ⑫ RED CONTROLS — each a copy of hub-boot.mjs with ONE named edit (scripts/mutant-copy.mjs), in the form named on its line:
//     over a SNAPSHOT of this run's own processes (a fake /proc holding only them) with a recording kill — a cwd selects, a
//     pattern stop, a parent-id stop; over a FAKE /proc — the argv selects, no start-time re-read, a lexical-only path, a
//     realpath-only path, a stuck process read; no /proc at all — no minted check, «inside» the checkout's parent; a REAL child
//     suite in its own fresh root — no worktree removal, no signal armed, a signal ended by an exit code; the suite's OWN process
//     in a fresh root — a clean at start.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, rootedIdsOf, daemonIdsOf, anchored, freePort, freePorts } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import * as HB from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HB_SRC = fs.readFileSync(path.join(REPO, 'scripts/hub-boot.mjs'), 'utf8');
const HB_URL = pathToFileURL(path.join(REPO, 'scripts/hub-boot.mjs')).href;
// B-7e49 (主开发 r9218, lane bl-ci): the RED CONTROLS whose RUNS cost seconds (a real child suite each, about 450 ms; r9166 (B)'s
// graced end, about 1 s) run in the heavy twin scripts/test-hub-boot-reds.mjs (HUB_BOOT_REDS=1, this whole file), moved verbatim
// (guarded, never re-indented): ⑧ the browser without the root's HOME; ⑫'s seven real-child controls; r9166 (B)'s red. SINCE r10097
// (主开发, B-1279 U0) the costliest GREEN legs run there too: ⑧'s exit and thrown roads (two real child suites) and ⑨'s signal road
// (four). The fast row reads every other law's green; the exit, thrown and signal roads — the root, the worktree and every process
// gone, the outsider spared and said, keepLog outside the root on those roads, rule nine's browser ended before the root, death BY
// SIGTERM / SIGINT / SIGHUP, a throwing exit listener — are read by the twin alone, on every hosted heavy run
const REDS = process.env.HUB_BOOT_REDS === '1';
// each section's own time, printed at the next section's head (r10097: where the fast row's seconds go — a print, never a bound)
const LAP = { at: Date.now(), name: '' }, lap = (name) => { const now = Date.now(); if (LAP.name) console.log(`  · ${LAP.name} took ${now - LAP.at} ms`); LAP.at = now; LAP.name = name; };
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, n = 400) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await sleep(25); } return fn(); };
const statOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return { state: f[0], ppid: Number(f[1]), starttime: Number(f[19]) }; } catch { return null; } };
const alive = (pid, starttime) => { const s = statOf(pid); return !!s && s.starttime === starttime && s.state !== 'Z'; };
const gone = (pid) => { const s = statOf(pid); return !s || s.state === 'Z'; };
const throwsWith = (fn, re) => { try { fn(); return false; } catch (e) { return re.test(String(e && e.message)); } };
/** What hub-boot SAID on stderr during fn(). */
const saidDuring = (fn) => {
  const said = [], w0 = fs.writeSync;
  fs.writeSync = (fd, s, ...rest) => { if (fd === 2 && String(s).startsWith('hub-boot: ')) { said.push(String(s)); return String(s).length; } return w0(fd, s, ...rest); };
  let out; try { out = fn(); } finally { fs.writeSync = w0; }
  return { out, said };
};

const OUT = scratchDir('hb-out');   // a dir OUTSIDE every minted root
// a stand-in process's body: its pid to a file, then alive until `watch` is gone (or two minutes) — never an endless timer
const KEEP = (pidFile, watch) => `require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => { if (!require('fs').existsSync(${JSON.stringify(watch)})) process.exit(0); }, 200);`;
const STANDIN = `'use strict';
const http = require('http'), fs = require('fs'), { spawn } = require('child_process'), path = require('path');
const R = process.env.HB_ROOT, OUT = process.env.HB_OUT, TAG = process.env.HB_TAG, PATH = process.env.PATH;
const keep = (f) => "require('fs').writeFileSync(" + JSON.stringify(f) + ", String(process.pid)); setInterval(() => { if (!require('fs').existsSync(" + JSON.stringify(R) + ")) process.exit(0); }, 200);";
// g1: a DETACHED GRANDCHILD — started through a parent that exits, so the hub is not its parent; its cwd in the root, the HOME inherited;
// r7711: it stands for a SESSION KEEPER (a dtach master re-parented away from the run): its command dtach, its argument a socket under
// the root's own sockets folder — the facts it is selected by, nothing of it opened
const mid = spawn(process.execPath, ['-e', "require('child_process').spawn(process.execPath, ['-e', " + JSON.stringify(keep(path.join(R, TAG + '-g1.pid'))) + ", " + JSON.stringify(path.join(R, 't', 'data', 'sockets', 'cw-' + TAG + '-g1')) + "], { argv0: 'dtach', cwd: " + JSON.stringify(path.join(R, 'proj')) + ", detached: true, stdio: 'ignore' }).unref()"], { stdio: 'ignore' });
// g2: cwd OUTSIDE the root, the HOME it was given inside (inherited from the hub)
spawn(process.execPath, ['-e', keep(path.join(R, TAG + '-g2.pid'))], { cwd: OUT, detached: true, stdio: 'ignore', env: { HOME: process.env.HOME, PATH } }).unref();
// g3: cwd '/', a HOME outside, the device daemon root inside
spawn(process.execPath, ['-e', keep(path.join(R, TAG + '-g3.pid'))], { cwd: '/', detached: true, stdio: 'ignore', env: { HOME: OUT, VIBESPACE_DEVICE_ROOT: path.join(R, 'dev'), PATH } }).unref();
setInterval(() => { if (!fs.existsSync(R)) process.exit(0); }, 200);
mid.on('exit', () => http.createServer((q, s) => s.end('{}')).listen(Number(process.env.PORT), '127.0.0.1', () => {
  console.log('stand-in hub ' + process.pid + ' listening on ' + process.env.PORT);
  console.log('  VibeSpace vstand-in running at http://localhost:' + process.env.PORT);   // the real hub's own listening line (server.js): READY reads it (r7331)
  console.error('stand-in hub ' + process.pid + ' says this on stderr');
}));
`;
const freePortOf = () => freePort();   // 主开发 r13959: the helper's pick (scratch.mjs: the band, claimed for this process's life)
const plant = (root) => { for (const d of ['t', 'proj', 'home', 'dev']) fs.mkdirSync(path.join(root, d), { recursive: true }); fs.writeFileSync(path.join(root, 't', 'server.js'), STANDIN); };
const envFor = (root, tag) => ({ PATH: process.env.PATH, HOME: path.join(root, 'home'), VIBESPACE_VNC_DISPLAY: 'stand-in', VIBESPACE_VNC_PORT: 'stand-in', HB_ROOT: root, HB_OUT: OUT, HB_TAG: tag });
const readPid = (f) => { try { return Number(fs.readFileSync(f, 'utf8')) || null; } catch { return null; } };
const kidsOf = async (root, tag) => {
  const pids = {};
  for (const g of ['g1', 'g2', 'g3']) { const p = await waitFor(() => readPid(path.join(root, `${tag}-${g}.pid`))); pids[g] = { pid: p, starttime: p ? statOf(p)?.starttime : null }; }
  return pids;
};
const boot = async (H, root, tag, log) => {
  const hub = H.startHub({ root, tree: path.join(root, 't'), port: await freePortOf(), env: envFor(root, tag), ...(log ? { log } : {}) });
  const ready = await hub.ready({ ms: 30000 });
  return { hub, ready, kids: await kidsOf(root, tag) };
};
/** A process the SUITE starts (never the helper): `cwd`, `env` given; alive until OUT/<marker> is removed (or two minutes). */
const keeper = async (name, { cwd, env }) => {
  const marker = path.join(OUT, `${name}.marker`), pidFile = path.join(OUT, `${name}.pid`);
  fs.writeFileSync(marker, '');
  spawn(process.execPath, ['-e', KEEP(pidFile, marker)], { cwd, env: { PATH: process.env.PATH, ...env }, detached: true, stdio: 'ignore' }).unref();
  const pid = await waitFor(() => readPid(pidFile));
  return { pid, starttime: pid ? statOf(pid)?.starttime : null, marker };
};
const endKeeper = (k) => { try { fs.rmSync(k.marker, { force: true }); } catch { /* gone */ } HB.endByIdentity([k]); };

// ── ① THE ROOT ────────────────────────────────────────────────────────────────
lap('①');
console.log('① the root is minted by the helper; a caller\'s root is refused, the named ones by name');
const A = HB.mintRoot('hb-a'), B = HB.mintRoot('hb-b');
ok(gateOf(/^\/tmp\/vs-hb-a-h[A-Za-z0-9]{6}$/.test(A)) && gateOf(fs.statSync(A).isDirectory()) && gateOf(fs.existsSync(path.join(A, '.vs-run.json'))) && A !== B, `a fresh dir per mint, stamped with this run's record (${A}, ${B})`);
const foreign = scratchDir('hb-foreign'); plant(foreign);
const startAt = (root, extra = {}) => () => HB.startHub({ root, tree: path.join(String(root), 't'), port: 1, env: envFor(String(root), 'x'), ...extra });
ok(verdictOf(throwsWith(startAt('/'), /it is the filesystem root$/)), 'startHub refuses the filesystem root by name');
ok(verdictOf(throwsWith(startAt(foreign), /did not mint it/)), `a /tmp root the helper did not mint (${foreign}) is refused: it may be another run's`);
ok(verdictOf(throwsWith(() => HB.startHub({ tree: path.join(A, 't'), port: 1, env: envFor(A, 'x') }), /a minted root is required/)), 'no root at all is refused');
// THE TABLE, with EXPLICIT lists (never the box's own: a lanes clone, production and the runner lay the checkout out differently)
const L = { homes: ['/hh/u'], mounts: ['/mm/share'], checkout: '/vt/lanes/wt', temps: ['/tt'] };
const TABLE = [['/', 'the filesystem root'], ['/hh/u', 'a home at /hh/u'], ['/hh', 'a folder holding a home at /hh/u'], ['/hh/u/x', 'inside a home at /hh/u'],
  ['/mm/share', 'a network mount (the workspace mount) at /mm/share'], ['/mm', 'a folder holding a network mount (the workspace mount) at /mm/share'], ['/mm/share/x', 'inside a network mount (the workspace mount) at /mm/share'],
  ['/vt/lanes/wt', 'this checkout at /vt/lanes/wt'], ['/vt/lanes/wt/x', 'inside this checkout at /vt/lanes/wt'], ['/vt/lanes', 'the folder holding this checkout (the lanes folder) at /vt/lanes'], ['/vt', 'a folder holding this checkout at /vt/lanes/wt'],
  ['/vt/lanes/other', null], ['/tt', 'the temp folder itself at /tt'], ['/tt/vs-x-h1', null]];
const tableBad = TABLE.filter(([r, want]) => HB.refusalOf(r, L) !== want).map(([r, want]) => `${r}: ${HB.refusalOf(r, L)} ≠ ${want}`);
ok(!tableBad.length, `the refusals by name — each naming the entry it matched — ${TABLE.length} roots over explicit lists: IS / HOLDS / INSIDE a home, a network mount, this checkout; never «inside» the checkout's parent (/vt/lanes/other) or the temp folder (/tt/vs-x-h1)`, tableBad);
ok(HB.refusalOf('/tt/vs-x-h1', { ...L, homes: ['/', '/tt'] }) === null && HB.refusalOf('/tt/vs-x-h1', { ...L, homes: ['/', '/tt', '/hh/u'] }) === null, 'the filesystem root and a temp root are never counted as a home (a HOME=/ or HOME=/tmp does not refuse every mint)');
const UNDER_TEMP = { homes: [], mounts: [], checkout: '/tt/vs-ci-full-abc123-4242', temps: ['/tt'] };   // the gate's isolated worktree (ci.mjs addScratchWorktree)
const PROD = { homes: ['/hh/u'], mounts: ['/hh/u/workspace'], checkout: '/hh/u/workspace/AIWorkspace/vibespace', temps: ['/tt'] };   // a checkout under a home on a network mount
ok(HB.refusalOf('/tt/vs-hb-a-h1', UNDER_TEMP) === null && HB.refusalOf('/tt/vs-hb-a-h2', PROD) === null, 'MUST 3: a checkout directly under the temp folder mints; a checkout under a home on a network mount mints');
ok(HB.refusalOf('/hh/u/workspace/AIWorkspace/vibespace/x', PROD) === 'inside a home at /hh/u' && HB.refusalOf('/vt/lanes/wt/x', L) === 'inside this checkout at /vt/lanes/wt',
  'MUST 2 (why every leg passes its lists): the same «inside the checkout» question answers «inside a home» under the production layout — a leg that leaned on the box\'s own lists would be red there');
fs.mkdirSync(path.join(OUT, 'fakehome')); fs.symlinkSync(path.join(OUT, 'fakehome'), path.join(OUT, 'homelink'));
fs.mkdirSync(path.join(OUT, 'tmpx')); fs.symlinkSync(path.join(OUT, 'tmpx'), path.join(OUT, 'templink'));
ok(HB.refusalOf(path.join(OUT, 'homelink'), { ...L, homes: [path.join(OUT, 'fakehome')] }) === `a home at ${path.join(OUT, 'fakehome')}` && HB.refusalOf(path.join(OUT, 'templink'), { ...L, temps: [path.join(OUT, 'tmpx')] }) === `the temp folder itself at ${path.join(OUT, 'tmpx')}`,
  'a root that resolves through a link to a home or to the temp folder is refused as that');
const mi = path.join(OUT, 'mountinfo');
fs.writeFileSync(mi, ['22 1 0:21 / /proc rw - proc proc rw', '90 29 0:50 / /srv/work\\040space rw - fuse.bindfs bindfs rw', '91 29 0:51 / /mnt/share rw - nfs4 srv:/x rw', '92 29 0:52 / /run/x rw - tmpfs tmpfs rw'].join('\n'));
ok(JSON.stringify(HB.networkMounts(mi)) === JSON.stringify(['/srv/work space', '/mnt/share']), 'networkMounts reads the network / FUSE mount points as written (an escaped space decoded), never proc or tmpfs', HB.networkMounts(mi));
ok(HB.networkMounts(path.join(OUT, 'no-such-mountinfo')) === null && HB.refusalOf('/tt/vs-x-h1', { ...L, mounts: null, mountinfo: path.join(OUT, 'no-such-mountinfo') }) === HB.UNJUDGEABLE,
  'a mount table that cannot be read refuses the mint — never «no mounts»');
plant(A); plant(B);
fs.symlinkSync(OUT, path.join(A, 'homeout'));
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(foreign, 't'), port: 1, env: envFor(A, 'x') }), /must lie in the minted root/)), 'a tree outside the minted root is refused');
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: { ...envFor(A, 'x'), HOME: OUT } }), /HOME .* must lie in the minted root/)), 'a HOME outside the minted root is refused');
ok(verdictOf(throwsWith(() => { const e = envFor(A, 'x'); delete e.HOME; HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: e }); }, /must carry a HOME in the minted root/)), 'an env with NO HOME is refused — the hub\'s children would carry nothing the helper hands out');
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: { ...envFor(A, 'x'), HOME: path.join(A, 'homeout') } }), /HOME .* must lie in the minted root/)), 'a HOME that is a link OUT of the root is refused');
ok(verdictOf(['VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT'].every((k) => throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: { ...envFor(A, 'x'), [k]: OUT } }), new RegExp(`${k} .* must lie in the minted root`)))), 'a daemon root outside the minted root is refused (both names)');
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: { ...envFor(A, 'x'), VIBESPACE_VNC_PORT: '' } }), /singleton-Desktop names/)), 'an env without the per-run singleton-Desktop names is refused (test-architecture §57 kept at the one boot site)');

// ── ② START + LOG ─────────────────────────────────────────────────────────────
lap('②');
console.log('② start + log');
const a1 = await boot(HB, A, 'a1');
const b1 = await boot(HB, B, 'b1');
ok(gateOf(a1.ready) && verdictOf(b1.ready), 'both stand-in hubs answered GET /api/home');
ok(gateOf(Number.isInteger(a1.hub.pid)) && a1.hub.starttime === statOf(a1.hub.pid)?.starttime, `the hub's pid and start time were recorded at its spawn (${a1.hub.pid} @ ${a1.hub.starttime})`);
const line = await a1.hub.waitForLog(/listening on/);
ok(line === `stand-in hub ${a1.hub.pid} listening on ${a1.hub.port}`, 'waitForLog returns the hub\'s own stdout line', line);
ok(a1.hub.logFile === path.join(A, 'hub.log') && verdictOf(a1.hub.log().includes(`stand-in hub ${a1.hub.pid} says this on stderr`)), 'stdout and stderr in ONE file in the root (<root>/hub.log)');
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: envFor(A, 'x') }), /still writes .*hub\.log/)), 'a second start on a log a running hub still writes is refused');

// ── ③ THE JUDGEMENT, LIVE ─────────────────────────────────────────────────────
lap('③');
console.log('③ the judgement over the live processes — selected by the environ only');
const O = await keeper('outsider-a', { cwd: path.join(A, 'proj'), env: { HOME: OUT } });   // the outsider: its cwd in A, its own HOME outside
const judge = (root) => { const near = []; const sel = Object.fromEntries(HB.rootedProcesses(root, { near }).map((x) => [x.pid, x.via])); return { sel, near: Object.fromEntries(near.map((x) => [x.pid, x.near])) }; };
const jA = judge(A);
const wantA = { [a1.hub.pid]: 'home', [a1.kids.g1.pid]: 'session-socket', [a1.kids.g2.pid]: 'home', [a1.kids.g3.pid]: 'daemon-root' };
ok(JSON.stringify(jA.sel) === JSON.stringify(wantA), 'selected in A: the hub and g2 by the HOME it was given, g3 by the daemon root it was given, g1 (the re-parented session keeper, r7711) by its command and its socket under the root — and nothing else', jA.sel);
ok(jA.near[O.pid] === 'cwd' && !(O.pid in jA.sel), `the outsider (${O.pid}, cwd in A, its own HOME outside) is NEAR by its cwd — never selected`, jA.near);
const bPids = [b1.hub.pid, b1.kids.g1.pid, b1.kids.g2.pid, b1.kids.g3.pid];
ok(gateOf(bPids.every((p) => !(p in jA.sel) && !(p in jA.near))) && Object.keys(judge(B).sel).length === 4, 'the look-alike hub in B (same name, same argv) and its children are not A\'s');
ok(statOf(a1.kids.g1.pid).ppid !== a1.hub.pid && statOf(a1.kids.g2.pid).ppid === a1.hub.pid, `the grandchild's parent is not the hub (ppid ${statOf(a1.kids.g1.pid).ppid}) — a parent id cannot reach it; g2 is still the hub's child`);

// ⑫'s snapshot: a fake /proc holding ONLY this run's own processes (A's four, the outsider, B's four), taken while they all live
const SNAP = scratchDir('hb-snap');
for (const pid of [a1.hub.pid, a1.kids.g1.pid, a1.kids.g2.pid, a1.kids.g3.pid, O.pid, ...bPids]) {
  const d = path.join(SNAP, String(pid)); fs.mkdirSync(d);
  for (const f of ['stat', 'environ', 'cmdline']) fs.writeFileSync(path.join(d, f), fs.readFileSync(`/proc/${pid}/${f}`));
  fs.symlinkSync(fs.readlinkSync(`/proc/${pid}/cwd`), path.join(d, 'cwd'));
}
const aSet = new Set([a1.hub.pid, a1.kids.g1.pid, a1.kids.g2.pid, a1.kids.g3.pid]);

// ── ④ hubOnly + A SECOND START ────────────────────────────────────────────────
lap('④');
console.log('④ hubOnly (a restart leg) and a second start in the same root');
const r1 = a1.hub.stop({ hubOnly: true });
ok(r1.signalled.length === 1 && r1.signalled[0].pid === a1.hub.pid && r1.left.length === 0, 'hubOnly signals the hub alone, by its identity', r1);
await waitFor(() => a1.hub.child.exitCode !== null || a1.hub.child.signalCode);
ok(verdictOf(['g1', 'g2', 'g3'].every((g) => alive(a1.kids[g].pid, a1.kids[g].starttime))), 'its detached children live on (a session outlives a hub restart)');
const a2 = await boot(HB, A, 'a2');
ok(gateOf(a2.ready) && gateOf(a2.hub.log().includes(`stand-in hub ${a2.hub.pid} listening`)) && !a2.hub.log().includes(`stand-in hub ${a1.hub.pid} `), 'the second start reads only its own lines of the same log');

// ── ⑤ STOP ────────────────────────────────────────────────────────────────────
lap('⑤');
console.log('⑤ stop: the hub and everything it started, by identity — never the outsider');
const everything = [{ pid: a2.hub.pid }, ...['g1', 'g2', 'g3'].flatMap((g) => [a1.kids[g], a2.kids[g]])];
const { out: r2, said: said5 } = saidDuring(() => a2.hub.stop());
const got = new Set(r2.signalled.map((x) => x.pid));
ok(gateOf(everything.every((x) => got.has(x.pid))) && r2.signalled.length === everything.length, `stop signalled the hub + the six children of BOTH starts — ${r2.signalled.length} processes, by identity`, r2);
ok(gateOf(await waitFor(() => everything.slice(1).every((x) => !alive(x.pid, x.starttime)))) && verdictOf(await waitFor(() => a2.hub.child.exitCode !== null || a2.hub.child.signalCode)), 'all of them ended');
ok(gateOf(alive(O.pid, O.starttime)) && verdictOf(r2.left.some((x) => x.pid === O.pid && x.why === 'its cwd only')), 'the OUTSIDER (cwd in the root, its own HOME outside) survives the stop');
ok(verdictOf(said5.some((s) => s.startsWith(`hub-boot: left pid ${O.pid} (`) && s.includes(`alone — its working directory lies in ${A}, but its environ carries no HOME or daemon root the helper handed out`))), 'and the line on stderr names it', said5);
ok(gateOf(alive(b1.hub.pid, b1.hub.starttime)) && verdictOf(['g1', 'g2', 'g3'].every((g) => alive(b1.kids[g].pid, b1.kids[g].starttime))), 'the look-alike hub in B and its three children are untouched');

// ── ⑥ RESOLVED PATHS AND THE ORDER ────────────────────────────────────────────
lap('⑥');
console.log('⑥ selected on RESOLVED paths, the HOME before the daemon root; a cwd or an argv alone is near');
const R = HB.mintRoot('hb-r'); fs.mkdirSync(path.join(R, 'in')); fs.symlinkSync(OUT, path.join(R, 'out')); fs.symlinkSync(path.join(R, 'in'), path.join(OUT, 'into'));
const FAKE = scratchDir('hb-fake');
// r7706: a stand-in's parent is THIS run by default (the run's own processes, as every scene here models them); a stranger says ppid 1
// (every number of these tables lies past the kernel's highest, 4194304: the reader leaves its own number and its parents' out, and one of those must never stand in the table; r18927)
const fakeIn = (dir) => (pid, { cwd = null, env = null, argv = null, starttime = 1000, state = 'S', threads = null, ppid = process.pid, comm = null } = {}) => {
  const d = path.join(dir, String(pid)); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) ${state} ${ppid} ${pid} ${pid} 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${starttime} 0 0`);
  if (comm) fs.writeFileSync(path.join(d, 'comm'), comm + '\n');
  if (threads) threads.forEach((st, i) => { const t = path.join(d, 'task', String(pid + i)); fs.mkdirSync(t, { recursive: true }); fs.writeFileSync(path.join(t, 'stat'), `${pid + i} (x) ${st} 1 ${pid} ${pid} 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${starttime} 0 0`); });
  if (cwd) fs.symlinkSync(cwd, path.join(d, 'cwd'));
  if (env) fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
  if (argv) fs.writeFileSync(path.join(d, 'cmdline'), argv.join('\0') + '\0');
};
const fake = fakeIn(FAKE);
fake(9005001, { cwd: path.join(R, 'in'), env: { HOME: OUT } });                         // a cwd only (a person's shell)
fake(9005002, { cwd: OUT, env: { HOME: path.join(R, 'out') } });                         // a HOME that is a link OUT of the root
fake(9005003, { cwd: OUT, env: { HOME: path.join(OUT, 'into') } });                      // a HOME that is a link INTO the root
fake(9005004, { argv: ['chrome', `--user-data-dir=${path.join(R, 'in', 'p')}`] });       // an argv only, nothing readable
fake(9005005, { cwd: OUT, env: { HOME: OUT }, argv: ['x', path.join(R, 'in')] });        // an argv only
fake(9005006, { env: { VIBESPACE_DEVICE_ROOT: path.join(R, 'dev') } });                  // the daemon root
fake(9005007, { cwd: `${path.join(R, 'in')} (deleted)` });                               // a deleted cwd in the root, only
fake(9005008, { cwd: path.join(R, 'in'), env: { HOME: path.join(R, 'out', 'h') } });     // a cwd + a HOME linked out
fake(9005009, { env: { HOME: path.join(R, 'h'), VIBESPACE_AGENTD_ROOT: path.join(R, 'd') } });   // both: the HOME is read first
fake(9005010, { env: { HOME: path.join(R, 'h2') } });
fake(9005011, { cwd: OUT, env: { HOME: OUT, VIBESPACE_DEVICE_ROOT: OUT } });             // nothing of the root
const jF = (H) => { const near = []; const sel = Object.fromEntries(H.rootedProcesses(R, { procRoot: FAKE, near }).map((x) => [x.pid, x.via])); return { sel, near: Object.fromEntries(near.map((x) => [x.pid, x.near])) }; };
const f6 = jF(HB);
ok(JSON.stringify(f6.sel) === JSON.stringify({ 9005006: 'daemon-root', 9005009: 'home', 9005010: 'home' }), 'selected: the daemon root (9005006), the HOME — read before the daemon root (9005009) — and nothing reached through a link out (9005002) or in (9005003)', f6.sel);
ok(JSON.stringify(f6.near) === JSON.stringify({ 9005001: 'cwd', 9005004: 'argv', 9005005: 'argv', 9005007: 'cwd', 9005008: 'cwd' }), 'near (said, never signalled): a cwd only, an argv only, a deleted cwd, a cwd beside a HOME linked out', f6.near);
fakeIn(FAKE)(9005012, { env: { HOME: path.join(R, 'h3') } }); fs.rmSync(path.join(FAKE, '9005012', 'stat'));
ok(!('9005012' in jF(HB).sel), 'a pid whose start time cannot be read is never listed (the judgement is bound to one process)');
// MUST B — a process in an uninterruptible wait (state D, wedged on a network mount) holds the lock an environ read waits on
const FAKE3 = scratchDir('hb-fake3'), fake3 = fakeIn(FAKE3);
fake3(9005101, { env: { HOME: path.join(R, 'h') }, cwd: path.join(R, 'in'), argv: ['x', path.join(R, 'in')], state: 'D' });
fake3(9005102, { cwd: OUT, env: { HOME: OUT }, argv: ['chrome', `--user-data-dir=${path.join(R, 'in', 'p')}`] });
fake3(9005103, { env: { HOME: path.join(R, 'h') }, threads: ['S', 'D', 'S'] });   // the leader runs; ONE of its threads is in D
const readsOf = (fn) => { const seen = [], r0 = fs.readFileSync, l0 = fs.readlinkSync, d0 = fs.readdirSync, m0 = fs.rmSync;
  fs.readFileSync = (f, ...a) => { seen.push(String(f)); return r0(f, ...a); }; fs.readlinkSync = (f, ...a) => { seen.push(String(f)); return l0(f, ...a); };
  fs.readdirSync = (f, ...a) => { seen.push('readdir ' + String(f)); return d0(f, ...a); }; fs.rmSync = (f, ...a) => { seen.push('rm ' + String(f)); return m0(f, ...a); };
  let out; try { out = fn(); } finally { fs.readFileSync = r0; fs.readlinkSync = l0; fs.readdirSync = d0; fs.rmSync = m0; } return { out, seen }; };
const rec8 = [];
const { out: b8, seen: seen8 } = readsOf(() => saidDuring(() => HB.endRooted(R, { procRoot: FAKE3, graceMs: 0, kill: (pid) => rec8.push(pid) })));
ok(!rec8.includes(9005101) && gateOf(b8.out.left.some((x) => x.pid === 9005101 && x.why === 'in an uninterruptible wait')) && !seen8.some((f) => /\/9005101\/(environ|cwd|cmdline)$/.test(f)),
  'MUST B: a process in state D is never read (not its environ, cwd or argv) and never signalled — it is retried by the next passes and left', { rec8, seen: seen8.filter((f) => f.includes('/9005101/')) });
ok(gateOf(b8.said.some((s) => s.startsWith('hub-boot: left pid 9005101 (?) unjudged — it is in an uninterruptible wait (state D'))) && b8.said.filter((s) => s.includes(' 9005101 ')).length === 1, 'and SAID once, after the last pass', b8.said);
ok(!rec8.includes(9005103) && gateOf(b8.out.left.some((x) => x.pid === 9005103 && x.why === 'in an uninterruptible wait')) && !seen8.some((f) => /\/9005103\/(environ|cwd|cmdline)$/.test(f)),
  'a process whose LEADER runs but ONE THREAD is in state D is stuck too (its task/<tid>/stat read, never its environ)', seen8.filter((f) => f.includes('/9005103/')));
ok(verdictOf(b8.said.some((s) => s === `hub-boot: left pid 9005102 (?) alone — its argv lies in ${R}, but its environ carries no HOME or daemon root the helper handed out\n`)), 'an argv-only match is said in those words', b8.said);
// THE ENDS REFUSE A ROOT THE HELPER DID NOT MINT — handed the scratch area or a home by a mistake, nothing is read or signalled
for (const bad of ['/tmp', os.homedir(), path.join('/tmp', String(undefined))]) {
  const recE = [];
  const { seen: seenE } = readsOf(() => {
    for (const [end, fn] of [['endRooted', () => HB.endRooted(bad, { kill: (p) => recE.push(p) })], ['endHub', () => HB.endHub({ pid: a1.hub.pid, starttime: a1.hub.starttime, root: bad, kill: (p) => recE.push(p) })], ['finishRoot', () => HB.finishRoot(bad)]]) {
      let msg = ''; try { fn(); } catch (e) { msg = String(e.message); }
      // the NAME is the start's own for THIS layout (in a checkout directly under /tmp, /tmp is the folder holding it, named first)
      const want = HB.refusalOf(bad) || 'no root the helper mints';
      ok(verdictOf(msg.startsWith(`hub-boot: ${end} refuses root ${JSON.stringify(bad)} — it is ${want}`)), `${end} refuses ${bad} by name — ${msg.replace(/^hub-boot: /, '').slice(0, 90)}`, msg);
    }
  });
  ok(!recE.length && !seenE.some((f) => (f.includes('/proc') && f !== '/proc/self/mountinfo') || f.startsWith('rm ')), `…and for ${bad} no process was read (only the helper's own mount table, for the refusal), nothing removed, nothing signalled`, { recE, seen: seenE.slice(0, 5) });
}
ok(HB.rootedProcesses(R, { procRoot: FAKE, uid: process.getuid() + 1 }).length === 0, 'another user\'s process is never read: the owner is read first (here every entry belongs to someone else, so none is listed)');

// ── ⑦ THE RE-READ, THE RE-LIST, THE ANSWERS ───────────────────────────────────
lap('⑦');
console.log('⑦ the identity re-read and the answers of the end');
const listed = HB.rootedProcesses(R, { procRoot: FAKE });
fs.writeFileSync(path.join(FAKE, '9005009', 'stat'), `9005009 (x) S 1 9005009 9005009 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 2000 0 0`);
fs.rmSync(path.join(FAKE, '9005010'), { recursive: true });
const rec = [];
const { out: r7, said } = saidDuring(() => HB.endByIdentity(listed, { procRoot: FAKE, kill: (pid) => rec.push(pid) }));
ok(!rec.includes(9005009) && verdictOf(r7.left.some((x) => x.pid === 9005009 && x.why === 'start time changed')), 'the recycled pid 9005009 is left alone', r7);
ok(said.length === 1 && verdictOf(/left pid 9005009 alone — listed with start time 1000, it reads 2000 now/.test(said[0])), 'and SAID on stderr — one line, the gone 9005010 silent', said);
ok(!rec.includes(9005010) && gateOf(r7.left.some((x) => x.pid === 9005010 && x.why === 'gone')) && JSON.stringify(rec) === '[9005006]', 'the gone pid is not signalled; the unchanged one is');
const FAKE2 = scratchDir('hb-fake2'), fake2 = fakeIn(FAKE2);
fake2(9006001, { env: { HOME: path.join(R, 'h') } });
const rec2 = [];
const r7b = HB.endRooted(R, { procRoot: FAKE2, graceMs: 0, kill: (pid) => { rec2.push(pid); if (pid === 9006001) fake2(9006002, { env: { HOME: path.join(R, 'h') } }); } });
ok(JSON.stringify(rec2) === '[9006001,9006002]' && r7b.signalled.length === 2, 'the re-list: a process forked between the first list and its signal (9006002) is ended by the next pass', rec2);
const r7c = HB.endByIdentity([{ pid: 9006001, starttime: 1000 }], { procRoot: FAKE2, kill: () => { const e = new Error('denied'); e.code = 'EPERM'; throw e; } });
ok(r7c.left.length === 1 && r7c.left[0].why === 'not ours to signal' && !r7c.signalled.length, 'a signal the kernel refuses is answered «not ours to signal»', r7c);
const rec3 = [];
const r7d = HB.endHub({ pid: 9006001, starttime: null, root: R, hubOnly: true, procRoot: FAKE2, graceMs: 0, kill: (pid) => rec3.push(pid) });
ok(!rec3.length && r7d.left.length === 1 && r7d.left[0].why === 'no start time recorded at its spawn', 'a hub with no start time recorded at its spawn is never signalled by its pid', r7d);
// 主开发 r7011 / r7012 (lane lg-store-writes — a hosted red of test-deliveries-resume-hub placed): A HUB MID-EXIT IS NOT «LEFT». endHub signals
// the hub, then endRooted lists the root; SIGKILLed, a process's memory goes before its files, so its environ reads EMPTY while its cwd
// still lies in the root — the near list met it as «its cwd only» and the stop called the hub it had just signalled «left». An identity this
// stop signalled (pid AND start time) is never reported left; a NEW process on that pid and a cwd-only stranger never signalled still are
const hubMidExit = (H, tag, { newOwner = false } = {}) => {
  const F = scratchDir('hb-fake-' + tag), f = fakeIn(F);
  f(9007001, { cwd: path.join(R, 'in'), env: { HOME: path.join(R, 'h') }, starttime: 1000 });   // the hub, its HOME in the root
  f(9007002, { cwd: path.join(R, 'in'), starttime: 1000 });                                      // a cwd-only stranger, never signalled
  const recK = [];
  const kill = (pid) => { recK.push(pid); if (pid !== 9007001) return; fs.rmSync(path.join(F, '9007001', 'environ'), { force: true });   // mid-exit: its environ empty, its cwd stays
    if (newOwner) fs.writeFileSync(path.join(F, '9007001', 'stat'), '9007001 (x) S 1 9007001 9007001 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 2000 0 0'); };   // …or the pid already another process's
  const { out, said: s9 } = saidDuring(() => H.endHub({ pid: 9007001, starttime: 1000, root: R, procRoot: F, kill, graceMs: 0 }));   // the scene is the listing after the signal, not record 2977's grace (r7893): ONE hard signal
  return { killed: recK, left: out.left.map((x) => `${x.pid}:${x.why}`), said: s9.filter((l) => /left pid 900700[12]/.test(l)).map((l) => (/left pid (\d+)/.exec(l) || [])[1]) };
};
const m9 = hubMidExit(HB, 'midexit');
ok(JSON.stringify(m9.killed) === '[9007001]' && JSON.stringify(m9.left) === '["9007002:its cwd only"]' && JSON.stringify(m9.said) === '["9007002"]', 'THE HUB MID-EXIT (signalled, its environ empty, its cwd in the root) is NOT reported left; the cwd-only stranger never signalled is left and said — who is signalled unchanged (the hub only)', m9);
const n9 = hubMidExit(HB, 'newowner', { newOwner: true });
ok(JSON.stringify(n9.killed) === '[9007001]' && gateOf(n9.left.includes('9007001:its cwd only')) && verdictOf(n9.said.includes('9007001')), 'a NEW process on the signalled pid (another start time) is a stranger: left and said', n9);

// ── ⑧ THE EXIT ────────────────────────────────────────────────────────────────
lap('⑧');
console.log('⑧ a suite that exits without a stop leaves nothing of its hub — and never the outsider');
// a one-commit scratch repository; the child PLANTS a linked worktree of it in its root in git's own layout
// (.git/worktrees/<n>/{gitdir,commondir,HEAD} + the dir's `.git` file) — git lists it like any other, and no checkout is made
// (a `git worktree add` is a checkout, which THE TIER RULE keeps out of the fast tier)
const GREPO = path.join(OUT, 'repo');
const git = (...a) => spawnSync('git', a, { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: OUT, GIT_CONFIG_NOSYSTEM: '1' } });
git('init', '-q', GREPO); git('-C', GREPO, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'one');
const childOf = (url) => `import * as HB from ${JSON.stringify(url)};
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import { spawn, spawnSync } from 'node:child_process';
if (process.env.HB_THROWER === '1') process.on('exit', () => { throw new Error('a suite exit listener that throws, registered before the mint'); });
const root = HB.mintRoot('hb-exit');
for (const d of ['t', 'proj', 'home', 'dev']) fs.mkdirSync(path.join(root, d), { recursive: true });
fs.writeFileSync(path.join(root, 't', 'server.js'), process.env.HB_STANDIN);
const meta = path.join(process.env.HB_GREPO, '.git', 'worktrees', path.basename(root)); fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(root, 'wt'));
fs.writeFileSync(path.join(root, 'wt', '.git'), 'gitdir: ' + meta + '\\n'); fs.writeFileSync(path.join(meta, 'gitdir'), path.join(root, 'wt', '.git') + '\\n');
fs.writeFileSync(path.join(meta, 'commondir'), '../..\\n'); fs.writeFileSync(path.join(meta, 'HEAD'), process.env.HB_HEAD + '\\n');
const listed = spawnSync('git', ['-C', process.env.HB_GREPO, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' }).stdout.includes(path.join(root, 'wt'));
const port = Number(process.env.HB_PORT);   // 主开发 r14070: the PARENT's pick (scratch.mjs, claimed for the parent's life), handed to this child
const kept = path.join(process.env.HB_OUT, path.basename(root) + '.kept.log');
const hub = HB.startHub({ root, tree: path.join(root, 't'), port, env: { PATH: process.env.PATH, HOME: path.join(root, 'home'), VIBESPACE_VNC_DISPLAY: 's', VIBESPACE_VNC_PORT: 's', HB_ROOT: root, HB_OUT: process.env.HB_OUT, HB_TAG: 'e' }, keepLog: kept });
const ready = await hub.ready({ ms: 30000 });
const oFile = path.join(process.env.HB_OUT, path.basename(root) + '.outsider'), oMark = oFile + '.marker'; fs.writeFileSync(oMark, '');
spawn(process.execPath, ['-e', process.env.HB_KEEP.replace('PIDFILE', oFile).replace('WATCH', oMark)], { cwd: path.join(root, 'proj'), env: { PATH: process.env.PATH, HOME: process.env.HB_OUT }, detached: true, stdio: 'ignore' }).unref();
// a stand-in BROWSER the suite starts itself, its profile in the root (rule nine: it carries the root's HOME — unless HB_BHOME=out)
const bFile = path.join(process.env.HB_OUT, path.basename(root) + '.browser'), bMark = bFile + '.marker'; fs.writeFileSync(bMark, '');
spawn(process.execPath, ['-e', process.env.HB_KEEP.replace('PIDFILE', bFile).replace('WATCH', bMark), '--', '--user-data-dir=' + path.join(root, 'prof')], { cwd: process.env.HB_OUT, env: { PATH: process.env.PATH, HOME: process.env.HB_BHOME === 'out' ? process.env.HB_OUT : path.join(root, 'home') }, detached: true, stdio: 'ignore' }).unref();
const files = { g1: path.join(root, 'e-g1.pid'), g2: path.join(root, 'e-g2.pid'), g3: path.join(root, 'e-g3.pid'), outsider: oFile, browser: bFile };
const read = (f) => { try { return Number(fs.readFileSync(f, 'utf8')) || null; } catch { return null; } };
for (let i = 0; i < 400 && Object.values(files).some((f) => read(f) === null); i++) await new Promise((r) => setTimeout(r, 25));
const st = (p) => { try { const s = fs.readFileSync('/proc/' + p + '/stat', 'latin1'); return Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[19]); } catch { return null; } };
const map = { hub: hub.pid, g1: read(files.g1), g2: read(files.g2), g3: read(files.g3) };   // a FIXED map: null for a missing pid
const o = read(files.outsider);
const b = read(files.browser);
console.log(JSON.stringify({ root, ready, map, pids: Object.values(map), starttimes: Object.values(map).map((p) => (p ? st(p) : null)), outsider: { pid: o, starttime: o ? st(o) : null, marker: oMark }, browser: { pid: b, starttime: b ? st(b) : null, marker: bMark }, wt: listed, kept, hubPid: hub.pid }));
if (process.env.HB_MODE === 'wait') setInterval(() => { if (!fs.existsSync(process.env.HB_OUT)) process.exit(4); }, 200);   // ended by the parent's signal; never a clock
else if (process.env.HB_MODE === 'throw') throw new Error('a suite that throws after its boot');   // the THROWN road: an uncaught throw, no exit call
else process.exit(3);   // a red: no stop, no cleanup of its own
`;
// 主开发 r14070 (lane bl-tests-a, the port claim's batch E): each child hub listens on a port THIS process picked and claims for its
// life (scratch.mjs freePorts), handed in HB_PORT — never a child's own listen on port 0 then close (test-architecture §81d); one port a
// child, never reused; a run that starts more children than were picked for fails by name
const HB_PORTS = await freePorts(16);
let hbPortAt = 0;
const nextHbPort = () => { if (hbPortAt >= HB_PORTS.length) throw new Error(`test-hub-boot: more child hubs than the ${HB_PORTS.length} ports picked for them`); return String(HB_PORTS[hbPortAt++]); };
const childEnv = (mode, extra = {}) => ({ HB_PORT: nextHbPort(), PATH: process.env.PATH, HOME: OUT, GIT_CONFIG_NOSYSTEM: '1', HB_STANDIN: STANDIN, HB_OUT: OUT, HB_GREPO: GREPO, HB_HEAD: git('-C', GREPO, 'rev-parse', 'HEAD').stdout.trim(), HB_KEEP: KEEP('PIDFILE', 'WATCH'), HB_MODE: mode, ...extra });
const runChild = (url, extra = {}) => spawnSync(process.execPath, ['--input-type=module', '-e', childOf(url)], { env: childEnv('exit', extra), encoding: 'utf8', timeout: 60000 });
const report = (stdout) => { try { return JSON.parse(String(stdout).trim().split('\n').filter((l) => l.startsWith('{')).pop()); } catch { return null; } };
ok(verdictOf(throwsWith(() => HB.startHub({ root: A, tree: path.join(A, 't'), port: 1, env: envFor(A, 'x'), keepLog: path.join(A, 'kept.log') }), /keepLog .* lies in the minted root/)), 'a keepLog inside the minted root is refused (it would go with the root)');
if (!REDS) console.log('  ⑧ the exit road, its browser control and the thrown road (real child suites): run by the heavy twin test-hub-boot-reds (B-7e49; r10097: the fast row under the tier\'s 10 s)');
if (REDS) {   // r10097 (主开发, lane bl-ci): the green legs that cost the most move with their red, verbatim and unindented
const ex = runChild(HB_URL);
const exo = report(ex.stdout);
ok(ex.status === 3 && gateOf(exo) && gateOf(exo.ready) && gateOf(exo.pids.every(Boolean)) && gateOf(exo.wt) && verdictOf(exo.outsider.pid), 'the child suite planted a git worktree in its root (git lists it), booted a stand-in hub that answered (a fixed map of 4 pids, none missing), started an outsider in its root, and exited 3 without a stop', { status: ex.status, out: ex.stdout.slice(-200), err: ex.stderr.slice(0, 600) });
ok(gateOf(exo) && !fs.existsSync(exo.root), 'its minted root is gone');
const wl = git('-C', GREPO, 'worktree', 'list', '--porcelain').stdout;
ok(gateOf(exo) && wl.split('\n').filter((l) => l.startsWith('worktree ')).length === 1 && !wl.includes(exo.root), 'and its git worktree went THROUGH GIT — the repository keeps no record of it', wl);
ok(gateOf(exo) && verdictOf(await waitFor(() => exo.pids.every(gone))), 'and every process its hub started is gone', exo && exo.pids.map((p) => statOf(p)));
ok(gateOf(exo) && gateOf(alive(exo.outsider.pid, exo.outsider.starttime)) && gateOf(ex.stderr.includes(`hub-boot: left pid ${exo.outsider.pid} (`)) && verdictOf(ex.stderr.includes(`its working directory lies in ${exo.root}`)), 'the OUTSIDER survives the exit, and the child\'s stderr names it', ex.stderr.slice(0, 400));
ok(gateOf(exo) && verdictOf((() => { try { return fs.readFileSync(exo.kept, 'utf8').includes(`stand-in hub ${exo.hubPid} listening`); } catch { return false; } })()), 'keepLog: the hub\'s log was APPENDED to the kept path outside the root before the root went (the suite\'s artifact survives its end)', exo && exo.kept);
ok(gateOf(exo) && gateOf(exo.browser.pid) && !alive(exo.browser.pid, exo.browser.starttime) && !fs.existsSync(exo.root),
  'RULE NINE: the stand-in browser the suite started itself (its profile in the root, the root\'s HOME) was ended by the helper BEFORE the root went — it watches a marker outside, so nothing but the helper ended it');
if (exo && exo.outsider.pid) endKeeper(exo.outsider);   // the suite's own outsider, ended by its identity
if (REDS) {
const exB = runChild(HB_URL, { HB_BHOME: 'out' });   // RED CONTROL (a real child, the real helper): the browser WITHOUT the root's HOME
const exBo = report(exB.stdout);
ok(gateOf(exBo) && gateOf(exBo.browser.pid) && gateOf(alive(exBo.browser.pid, exBo.browser.starttime)) && !fs.existsSync(exBo.root) && gateOf(exB.stderr.includes(`hub-boot: left pid ${exBo.browser.pid} (`)) && verdictOf(exB.stderr.includes(`its argv lies in ${exBo.root}`)),
  'CONTROL (a real child) the same browser WITHOUT the root\'s HOME — RED: it is only near (its profile argv), said and LEFT running while the root is removed under it', exB.stderr.slice(0, 300));
if (exBo) { if (exBo.browser.pid) endKeeper(exBo.browser); if (exBo.outsider.pid) endKeeper(exBo.outsider); }
}
const exT = runChild(HB_URL, { HB_THROWER: '1', HB_MODE: 'throw' });   // the THROWN road (an uncaught throw after the boot), and a suite 'exit' listener registered BEFORE the mint throws too
const exTo = report(exT.stdout);
ok(gateOf(exTo) && exT.status === 1 && gateOf(exT.stderr.includes('a suite that throws after its boot')) && !fs.existsSync(exTo.root) && gateOf(await waitFor(() => exTo.pids.every((p) => !p || gone(p)))) && verdictOf(exT.stderr.includes("hub-boot: a suite 'exit' listener threw (a suite exit listener that throws, registered before the mint) — the helper's end runs anyway")),
  'the THROWN road: the suite throws after its boot (exit 1, its error said) and a suite \'exit\' listener registered before the mint throws too — wrapped at the mint, that throw is said and the end still runs (no root, no process)', { status: exT.status, err: exT.stderr.slice(0, 300) });
ok(gateOf(exTo) && verdictOf((() => { try { return fs.readFileSync(exTo.kept, 'utf8').includes(`stand-in hub ${exTo.hubPid} listening`); } catch { return false; } })()), 'keepLog on the THROWN road: the hub\'s log is kept outside the root', exTo && exTo.kept);
if (exTo && exTo.outsider.pid) endKeeper(exTo.outsider);
}

// ── ⑨ A SIGNAL ────────────────────────────────────────────────────────────────
lap('⑨');
console.log('⑨ a child suite ended by a signal leaves no process and no root — and DIES BY THAT SIGNAL (its parent reads it)');
if (!REDS) console.log('  ⑨ the three signals and a throwing exit listener (four real child suites): run by the heavy twin test-hub-boot-reds (r10097: the fast row under the tier\'s 10 s)');
// signalRun stays at the top level: ⑫'s red controls (in the twin) call it too
const signalRun = async (url, sig = 'SIGTERM', extra = {}) => {
  const c = spawn(process.execPath, ['--input-type=module', '-e', childOf(url)], { env: childEnv('wait', extra), stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
  const ended = new Promise((res) => c.on('exit', (code, s9) => res({ code, sig: s9 })));
  const rep = await waitFor(() => report(out), 2400);
  c.kill(sig);
  return { rep, end: await ended, err };
};
if (REDS) {   // r10097 (主开发, lane bl-ci): moved verbatim and unindented
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
  const t9 = await signalRun(HB_URL, sig);
  ok(gateOf(t9.rep) && gateOf(t9.rep.ready) && t9.end.sig === sig && t9.end.code === null, `${sig}: the child died BY ${sig} — its parent reads the signal (code ${t9.end.code}, signal ${t9.end.sig}), so the gate reads «killed from outside», never a red`, t9.err.slice(0, 300));
  ok(gateOf(t9.rep) && !fs.existsSync(t9.rep.root) && verdictOf(await waitFor(() => t9.rep.pids.every((p) => !p || gone(p)))), `${sig}: its root is gone and every process its hub started is gone`);
  if (sig === 'SIGTERM') ok(gateOf(t9.rep) && verdictOf((() => { try { return fs.readFileSync(t9.rep.kept, 'utf8').includes(`stand-in hub ${t9.rep.hubPid} listening`); } catch { return false; } })()), 'keepLog on the SIGNAL road: the hub\'s log is kept outside the root after a death by SIGTERM', t9.rep && t9.rep.kept);
  if (t9.rep && t9.rep.outsider.pid) endKeeper(t9.rep.outsider);
}
const t9t = await signalRun(HB_URL, 'SIGTERM', { HB_THROWER: '1' });
ok(gateOf(t9t.rep) && t9t.end.sig === 'SIGTERM' && !fs.existsSync(t9t.rep.root) && verdictOf(await waitFor(() => t9t.rep.pids.every((p) => !p || gone(p)))),
  'a suite \'exit\' listener registered before the mint THROWS during the end — the helper\'s end runs anyway (its own call after the emit): the root gone, everything ended, death by SIGTERM', t9t.end);
if (t9t.rep && t9t.rep.outsider.pid) endKeeper(t9t.rep.outsider);
}

// ── ⑩ NOTHING AT START ────────────────────────────────────────────────────────
lap('⑩');
console.log('⑩ a start stops nothing');
const S = HB.mintRoot('hb-start'); plant(S);
const P = await keeper('in-s-before-start', { cwd: OUT, env: { HOME: path.join(S, 'home') } });   // selected by the HOME — already there before the start
const s1 = await boot(HB, S, 's1');
ok(gateOf(s1.ready) && verdictOf(alive(P.pid, P.starttime)), 'a process the root\'s own rule would select, alive before startHub, is alive after it — the helper never «cleans up before»');
s1.hub.stop(); endKeeper(P);

// ── ⑪ A MOUNT INSIDE THE ROOT ─────────────────────────────────────────────────
lap('⑪');
console.log('⑪ a mount inside the root (or an unreadable mount table) stops BOTH removals — the worktree\'s and the root\'s');
const RM = HB.mintRoot('hb-rm'); fs.mkdirSync(path.join(RM, 'mnt'), { recursive: true });   // a minted root: the ends refuse any other
const plantWt = (root) => {   // a linked worktree of the scratch repository, in git's own layout (no checkout)
  const meta = path.join(GREPO, '.git', 'worktrees', path.basename(root)); fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(root, 'wt'));
  fs.writeFileSync(path.join(root, 'wt', '.git'), `gitdir: ${meta}\n`); fs.writeFileSync(path.join(meta, 'gitdir'), `${path.join(root, 'wt', '.git')}\n`);
  fs.writeFileSync(path.join(meta, 'commondir'), '../..\n'); fs.writeFileSync(path.join(meta, 'HEAD'), git('-C', GREPO, 'rev-parse', 'HEAD').stdout);
};
plantWt(RM);
const listedWt = () => git('-C', GREPO, 'worktree', 'list', '--porcelain').stdout.includes(path.join(RM, 'wt'));
const mi2 = path.join(OUT, 'mountinfo2'); fs.writeFileSync(mi2, `22 1 0:21 / /proc rw - proc proc rw\n93 29 0:53 / ${path.join(RM, 'mnt')} rw - fuse.rclone r rw\n`);
const { out: rmA, said: saidRm } = saidDuring(() => HB.finishRoot(RM, { mountinfo: mi2 }));
ok(rmA === false && gateOf(fs.existsSync(path.join(RM, 'wt', '.git'))) && gateOf(listedWt()) && verdictOf(saidRm.some((s) => s.includes(`${path.join(RM, 'mnt')} is mounted inside it`))), 'a mount point inside the root stops the worktree\'s removal AND the root\'s, and that is said', saidRm);
const { out: rmB } = saidDuring(() => HB.finishRoot(RM, { mountinfo: path.join(OUT, 'no-such-mountinfo') }));
ok(rmB === false && gateOf(listedWt()) && verdictOf(fs.existsSync(RM)), 'a mount table that cannot be read stops both too');
ok(HB.finishRoot(RM, { mountinfo: mi }) === true && !fs.existsSync(RM) && !listedWt(), 'with no mount inside: the worktree through git, then the root');

// ── ⑫ RED CONTROLS ────────────────────────────────────────────────────────────
lap('⑫');
console.log('⑫ red controls — each in the form its line names');
const M = mutantCopies('hub-boot', REPO);
const patch = (a, b) => { if (!HB_SRC.includes(a)) throw new Error('control patch no longer applies: ' + a.slice(0, 80)); return HB_SRC.replace(a, b); };
const mutantFile = (tag, src) => M.write('scripts/hub-boot.mjs', src, tag, { esm: true });
const mutant = async (tag, src) => import(pathToFileURL(mutantFile(tag, src)).href);
// A WAIT FOR THE DISK IS SHORT, AS A RULE: the end waits for it and then judges by the usual road. In the public run of 2.369.468 another run's git read
// the disk in the tenth of a second of the three passes, and a suite that wants nothing left was red for it. The invented processes here stand in
// state D for as many READS of their stat file as a leg says, so nothing hangs on a clock
{
  const reading = (rule, fn) => { const r0 = fs.readFileSync, n = {}; fs.readFileSync = (f, ...a) => { const v = r0(f, ...a), pid = /\/(\d+)\/stat$/.exec(String(f))?.[1]; if (!rule[pid]) return v; n[pid] = (n[pid] || 0) + 1; return rule[pid](n[pid]) ? String(v).replace(') S ', ') D ') : v; }; try { return fn(); } finally { fs.readFileSync = r0; } };
  const endOf = (H, dir, rule, stuckMs) => { const sent = []; const { out, said } = reading(rule, () => saidDuring(() => H.endRooted(R, { procRoot: dir, graceMs: 0, stuckMs, kill: (pid) => sent.push(pid) }))); return { sent: sent.join(), left: out.left.map((x) => `${x.pid} ${x.why}`).join(), said: said.join('').trim() }; };
  // ours (this process its parent, the root's home) and a stranger's (no parent here, another home) both wait for the disk for five reads: three passes alone would not outlast it
  const DISK = scratchDir('hb-disk'); fakeIn(DISK)(9005201, { env: { HOME: path.join(R, 'h') } }); fakeIn(DISK)(9005202, { ppid: 1, env: { HOME: OUT } });
  const five = { 9005201: (k) => k <= 5, 9005202: (k) => k <= 5 }, went = endOf(HB, DISK, five, 60000);
  ok(went.sent === '9005201' && went.left === '' && went.said === '', 'a wait for the disk that ends: our own process is ended like any other, a stranger\'s is no matter of this end; nothing is left and nothing said', went);
  const three = endOf(await mutant('three-looks', patch('for (let pass = 0; pass < 3 || (stuck.length && Date.now() < until); pass++) {\n    if (pass) { settle(50); while (Date.now() < until && stuck.some(waits)) settle(GRACE_STEP_MS); }', 'for (let pass = 0; pass < 3; pass++) {\n    if (pass) settle(50);')), DISK, five, 60000);
  ok(three.sent === '' && three.left === '9005201 in an uninterruptible wait,9005202 in an uninterruptible wait', 'RED (three looks, as it was): both are «left, unjudged», ours alive and the stranger\'s counted', three);
  // …and two that begin to wait while the end already stands there, and do not stop: a stranger's is said and not counted, ours is left and counted
  const LATE = scratchDir('hb-late'), late = (H) => { for (const p of [9005203, 9005204]) fs.rmSync(path.join(LATE, String(p)), { recursive: true, force: true }); return endOf(H, LATE, { 9005205: (k) => { if (k === 2) { fakeIn(LATE)(9005203, { ppid: 1, state: 'D', env: { HOME: OUT } }); fakeIn(LATE)(9005204, { state: 'D', env: { HOME: path.join(R, 'h') } }); } return k <= 2; } }, 300); };
  fakeIn(LATE)(9005205, { ppid: 1, env: { HOME: OUT } });
  const l = late(HB), names = (s) => [...s.matchAll(/pid (\d+) \(\?\) (unjudged|waits)/g)].map((m) => `${m[1]} ${m[2]}`).join();
  ok(l.sent === '' && l.left === '9005204 in an uninterruptible wait' && names(l.said) === '9005203 waits,9005204 unjudged', 'two that begin to wait during the end and go on: the stranger\'s is said and not counted, our own is left, unjudged', l);
  const all = late(await mutant('late-counts', patch('!x.own && !first.has(keyOf(x))', 'false'))), none = late(await mutant('own-not-asked', patch('!x.own && !first.has(keyOf(x))', '!first.has(keyOf(x))')));
  ok(all.left === '9005203 in an uninterruptible wait,9005204 in an uninterruptible wait' && none.left === '', 'RED: every one counted — the stranger\'s is «left»; whose it is never asked — our own goes unsaid', { all, none });
}
// r7531 (主开发 r7527, lane bl-ci): THE TRY's HELD PROCESSES, HANDED TO ITS RUNNER — every process endRooted LEFT in an uninterruptible
// wait is written by its pid and start beside the try's hang report (the runner reads exactly those again before a retry, never a
// walk); none named (an older runner, a hand run): nothing written; a fake /proc hands nothing unless a leg names an env
{
  const heldDir = scratchDir('hb-held'), hang = path.join(heldDir, 'abc12345.test-x.1.hang.json'), heldFile = path.join(heldDir, 'abc12345.test-x.1.held.json');
  const rowsOf = () => { try { return fs.readFileSync(heldFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return null; } };
  saidDuring(() => HB.endRooted(R, { procRoot: FAKE3, kill: () => {}, held: { VIBESPACE_SUITE_HANG_REPORT: hang } }));
  const rows = rowsOf();
  ok(!!rows && rows.length === 2 && rows.map((x) => x.pid).join() === '9005101,9005103' && rows.every((x) => Number.isFinite(x.starttime) && x.comm === '?'),
    'r7531: the processes endRooted LEFT in an uninterruptible wait are handed by pid and start, beside the try\'s hang report (9005101 in D, 9005103 with a thread in D)', rows);
  fs.rmSync(heldFile, { force: true });
  saidDuring(() => HB.endRooted(R, { procRoot: FAKE3, kill: () => {} }));
  ok(rowsOf() === null && HB.heldNote([{ pid: 9005101, starttime: 1 }], { procRoot: FAKE3, env: {} }) === null && HB.heldNote([], { procRoot: FAKE3, env: { VIBESPACE_SUITE_HANG_REPORT: hang } }) === null,
    '…and nothing is written over a fake /proc with no env named, with no hang report named (an older runner, a hand run), or with nothing held');
  const CUT = await mutant('held-writer-cut', patch('  if (held) heldNote(stuck, { procRoot, env: held });\n', ''));
  saidDuring(() => CUT.endRooted(R, { procRoot: FAKE3, kill: () => {}, held: { VIBESPACE_SUITE_HANG_REPORT: hang } }));
  ok(rowsOf() === null, 'RED «the writer cut»: the same left processes, and no row reaches the runner');
}
const hubA = { pid: a1.hub.pid, starttime: a1.hub.starttime, root: A };
const endedOver = (H) => { const got = new Set(); saidDuring(() => H.endHub({ ...hubA, procRoot: SNAP, graceMs: 0, kill: (pid) => got.add(pid) })); return got; };
const same = (s) => s.size === aSet.size && [...aSet].every((p) => s.has(p));
// ── ⑫b r7311 (lane bl-windows, 主开发 r7304 / r7311 — the dead display sockets): THE GRACE BEFORE THE HARD END. An X server ended by
// SIGKILL leaves its socket and lock; the hard end therefore sends SIGTERM first, waits synchronously (bounded, ending early), and
// sends the hard signal only to what still lives. Over fake /proc entries: one dies on SIGTERM, one is stubborn, one turns zombie.
{
  console.log('⑫b r7311: the grace before the hard end');
  const FG = scratchDir('hb-grace'), fg = fakeIn(FG), HOMEG = path.join(R, 'h');
  fg(9007001, { env: { HOME: HOMEG } }); fg(9007002, { env: { HOME: HOMEG } }); fg(9007003, { env: { HOME: HOMEG } });
  const sigG = [];
  const killG = (pid, s) => { sigG.push([pid, s]); if (s === 'SIGTERM' && pid === 9007001) fs.rmSync(path.join(FG, '9007001'), { recursive: true, force: true }); if (s === 'SIGTERM' && pid === 9007003) fg(9007003, { env: { HOME: HOMEG }, state: 'Z' }); };
  saidDuring(() => HB.endRooted(R, { procRoot: FG, kill: killG, graceMs: 80 }));
  const terms = sigG.filter(([, s]) => s === 'SIGTERM').map(([p]) => p).sort(), kills = sigG.filter(([, s]) => s === 'SIGKILL').map(([p]) => p);
  const lastTerm = sigG.map(([, s]) => s).lastIndexOf('SIGTERM'), firstKill = sigG.map(([, s]) => s).indexOf('SIGKILL');
  ok(terms.join() === '9007001,9007002,9007003' && kills.join() === '9007002' && firstKill > lastTerm, 'SIGTERM to every rooted identity first; the hard signal ONLY to the one still alive after the grace (not the one gone, not the zombie)', sigG);
  const FE = scratchDir('hb-grace-early'), fe = fakeIn(FE); fe(9007101, { env: { HOME: HOMEG } });
  const sigE = [];
  saidDuring(() => HB.endRooted(R, { procRoot: FE, graceMs: 60000, kill: (pid, s) => { sigE.push(s); if (s === 'SIGTERM') fs.rmSync(path.join(FE, '9007101'), { recursive: true, force: true }); } }));
  ok(sigE.join(' ') === 'SIGTERM', 'r7311 (4): the wait ENDS EARLY when everything is gone — a sixty-second grace returns at once, no hard signal (a wait that ran its bound would hold this suite for a minute)', sigE);
  const FH = scratchDir('hb-grace-hub'), fh = fakeIn(FH); fh(9007201, { env: { HOME: HOMEG } });
  const sigH = [];
  saidDuring(() => HB.endHub({ pid: 9007201, starttime: 1000, root: R, hubOnly: true, procRoot: FH, graceMs: 80, kill: (pid, s) => { sigH.push(s); if (s === 'SIGTERM') fh(9007201, { env: { HOME: HOMEG }, state: 'Z' }); } }));
  ok(sigH.join(' ') === 'SIGTERM', 'the hub itself: SIGTERM first, and a hub that is a zombie of this process (nothing reaps it inside the exit hook) is GONE — never waited for, never killed again', sigH);
  const NOGRACE = await mutant('no-grace', patch("  if (signal !== 'SIGKILL') return endByIdentity(list, { signal, procRoot, kill });", "  return endByIdentity(list, { signal, procRoot, kill });"));
  const FN = scratchDir('hb-grace-red'), fn = fakeIn(FN); fn(9007301, { env: { HOME: HOMEG } });
  const sigN = [];
  saidDuring(() => NOGRACE.endRooted(R, { procRoot: FN, graceMs: 80, kill: (pid, s) => sigN.push(s) }));
  ok(sigN.join(' ') === 'SIGKILL', 'RED: with the grace cut the first signal is the hard one (an X server ended so leaves its socket and lock)', sigN);
}
// ── ⑫c r8930 (a) (主开发, lane bl-windows — test-deliveries-resume-hub's 432 first-try red, placed): «LEFT» IS WHAT MAY STILL RUN. Two
// rooted processes; the first one signalled takes the other with it (a child that ends with its parent), so the other is GONE at its
// re-read just before its signal. Nothing of it is left: the stop's «left» is empty on the no-grace road (the restart leg's graceMs: 0)
// and on the graced one; the primitive endByIdentity still answers that entry «gone» (⑦).
{
  console.log('⑫c r8930 (a): a process gone before its signal is not «left»');
  const HOMEG = path.join(R, 'h');
  const scene = (H, tag, graceMs) => {
    const D = scratchDir(tag), fk = fakeIn(D); fk(9007401, { env: { HOME: HOMEG } }); fk(9007402, { env: { HOME: HOMEG } });
    const sig = [];
    const kill = (pid, s) => { sig.push([pid, s]); fs.rmSync(path.join(D, String(pid === 9007401 ? 9007402 : 9007401)), { recursive: true, force: true }); };   // the first signalled takes the other with it
    const { out } = saidDuring(() => H.endRooted(R, { procRoot: D, graceMs, kill }));
    return { left: out.left.map((x) => `${x.pid}:${x.why}`), signalled: out.signalled.map((x) => x.pid), sig };
  };
  const g0 = scene(HB, 'hb-gone-0', 0), g1 = scene(HB, 'hb-gone-80', 80);
  ok(g0.left.length === 0 && g0.signalled.length === 1 && g1.left.length === 0 && g1.signalled.length === 1,
    'the one gone at its re-read is neither signalled nor «left» — on the no-grace road (a restart\'s graceMs: 0) and on the graced one', { g0, g1 });
  const GONELEFT = await mutant('gone-left', patch('const leftMayRun = (h) => h.why !== \'gone\';\n', 'const leftMayRun = () => true;\n'));
  const r0 = scene(GONELEFT, 'hb-gone-red', 0);
  ok(r0.left.length === 1 && /:gone$/.test(r0.left[0]), 'RED (the release\'s answer, every entry kept): the child its own parent took with it is reported «left … gone» — the restart leg\'s «left is empty» goes red with nothing running', r0);
}
ok(verdictOf(same(endedOver(HB))), 'THE HELPER over the snapshot: exactly A\'s four (the hub, g1, g2, g3), never the outsider — the snapshot controls are judged against this');
const NEAR = await mutant('near-unfiltered', patch("      if (done.has(`${n.pid}:${n.starttime}`)) continue;\n", ''));
const m9x = hubMidExit(NEAR, 'midexit-red');
ok(gateOf(m9x.left.includes('9007001:its cwd only')) && verdictOf(m9x.said.includes('9007001')), 'CONTROL (the release\'s near list, not filtered by what this stop signalled): RED — the hub it had just signalled is reported «left … its cwd only» and said', m9x);
const CWD = await mutant('cwd-selects', patch("return { via: null, near: 'cwd' };", "return { via: 'cwd', near: null };"));
const sC = endedOver(CWD);
ok(gateOf(sC.has(O.pid)) && '9005001' in jF(CWD).sel, 'CONTROL (snapshot) a cwd selects — RED: the outsider is signalled (and the fake shell 9005001 is selected)', [...sC]);
const PAT = await mutant('pattern', patch('  let env = null; try {', "  try { if (fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\\0').includes('server.js')) return { via: 'argv', near: null }; } catch { /* control */ }\n  let env = null; try {"));
const sP = endedOver(PAT);
ok(!same(sP) && verdictOf(sP.has(b1.hub.pid)), 'CONTROL (snapshot) a pattern stop (argv names server.js) — RED: it reaches the look-alike hub in B', [...sP]);
const PPID = await mutant('ppid', patch('  const rest = endRooted(root, { signal, procRoot, kill, graceMs, done: new Set([`${pid}:${starttime}`]) });', "  const kids = []; for (const d of fs.readdirSync(procRoot).filter((x) => /^\\d+$/.test(x))) { try { const st = fs.readFileSync(`${procRoot}/${d}/stat`, 'latin1'); if (Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]) === pid) kids.push({ pid: Number(d), starttime: starttimeOf(Number(d), procRoot) }); } catch { /* control */ } }\n  const rest = endByIdentity(kids, { signal, procRoot, kill });"));
const sQ = endedOver(PPID);
ok(!same(sQ) && !sQ.has(a1.kids.g1.pid), 'CONTROL (snapshot) a parent-id stop — RED: the detached grandchild g1 is missed', [...sQ]);
const ARGVSEL = await mutant('argv-selects', patch("return { via: null, near: 'argv' };", "return { via: 'argv', near: null };"));
ok('9005005' in jF(ARGVSEL).sel, 'CONTROL (fake /proc) the argv selects — RED: 9005005, whose HOME is outside, is selected by an argument', jF(ARGVSEL).sel);
const STUCK = await mutant('stuck-read', patch("    if (f.state === 'D' || anyThreadStuck(pid, procRoot)) { if (stuck) stuck.push({ pid, starttime: st0, own: leadsHere(f.ppid) || [kin, births].some((known) => known.has(`${pid}:${st0}`)) }); continue; }   // an uninterruptible wait: its environ is not read; whether it is this run's by its parents or its records, which needs nothing of it opened\n", ''));
const { seen: seenS } = readsOf(() => STUCK.rootedProcesses(R, { procRoot: FAKE3 }));
const LEADER = await mutant('leader-only', patch("    if (f.state === 'D' || anyThreadStuck(pid, procRoot)) {", "    if (f.state === 'D') {"));
const { seen: seenL } = readsOf(() => LEADER.rootedProcesses(R, { procRoot: FAKE3 }));
ok(gateOf(seenL.some((f) => f.endsWith('/9005103/environ'))) && !seenL.some((f) => f.endsWith('/9005101/environ')), 'CONTROL (fake /proc) the leader\'s state only — RED: the process whose one thread is in D is read', seenL.filter((f) => f.includes('/510')));
ok(verdictOf(seenS.some((f) => f.endsWith('/9005101/environ'))), 'CONTROL (fake /proc) a stuck process read — RED: the environ of the process in state D is read (on the box, that read can hang the exit)', seenS.filter((f) => f.includes('/9005101/')));
const NOREREAD = await mutant('noreread', patch('    if (now !== starttime) {', '    if (false) {'));
const recN = []; NOREREAD.endByIdentity([{ pid: 9005009, starttime: 1000 }], { procRoot: FAKE, kill: (pid) => recN.push(pid) });
const recO = []; saidDuring(() => HB.endByIdentity([{ pid: 9005009, starttime: 1000 }], { procRoot: FAKE, kill: (pid) => recO.push(pid) }));
ok(recN.includes(9005009) && !recO.includes(9005009), 'CONTROL (fake /proc) no start-time re-read — RED: the recycled pid 9005009 is signalled (the helper: not)', { mutant: recN, helper: recO });
const TIE_NOW = 'const insideRoot = (v, r) => insideRootOf(v, r);';   // r8010: hub-boot's binding of the ONE tie rule (scratch.mjs insideRoot)
const LEX = await mutant('lexical', patch(TIE_NOW, 'const insideRoot = (v, r) => { if (!v || !path.isAbsolute(v)) return false; return isIn(path.resolve(v), r); };'));
const REAL = await mutant('realpath', patch(TIE_NOW, 'const insideRoot = (v, r) => { if (!v || !path.isAbsolute(v)) return false; return isIn(real(path.resolve(v)), r); };'));
ok('9005002' in jF(LEX).sel, 'CONTROL (fake /proc) a lexical-only path — RED: the HOME linked OUT of the root (9005002) counts as inside', jF(LEX).sel);
ok('9005003' in jF(REAL).sel, 'CONTROL (fake /proc) a realpath-only path — RED: the HOME linked INTO the root (9005003) makes an insider', jF(REAL).sel);
const NOMINT = await mutant('nomint', patch('  if (!MINTED.has(r)) throw', '  if (false) throw'));
let eN = ''; try { NOMINT.startHub({ root: foreign, tree: path.join(foreign, 'none'), port: 1, env: envFor(foreign, 'x') }); } catch (e) { eN = String(e.message); }
ok(!/did not mint it/.test(eN) && verdictOf(/no server\.js in the tree/.test(eN)), 'CONTROL (no /proc) no minted check — RED: a root the helper did not make passes that gate and stops only at the NEXT one (no server.js in the tree)', eN);
const PARENT = await mutant('inside-parent', patch('for (const [why, xs] of named.slice(1, 4)) {', 'for (const [why, xs] of named.slice(1, 5)) {'));
ok(PARENT.refusalOf('/tt/vs-hb-a-h1', UNDER_TEMP) === 'inside the folder holding this checkout (the lanes folder) at /tt' && PARENT.refusalOf('/vt/lanes/other', L) !== null,
  'CONTROL (no /proc) «inside» the checkout\'s parent refused — RED: a checkout directly under the temp folder refuses every mint (the gate\'s isolated worktree)', PARENT.refusalOf('/tt/vs-hb-a-h1', UNDER_TEMP));
if (!REDS) console.log('  ⑫ CONTROLS (a real child in its own fresh root, seven: no copy at the end, no worktree removal, the exit-code form, the exit listeners not wrapped, no wrap and no end after the emit, the exit event alone; and a clean at start): run by the heavy twin test-hub-boot-reds (B-7e49)');
if (REDS) {
const exK = runChild(pathToFileURL(mutantFile('no-keep', patch("    for (const h of m.hubs) if (h.keepLog) try { fs.appendFileSync(h.keepLog, h.log()); } catch (e) { say(`could not keep ${h.logFile} at ${h.keepLog} (${e && e.code})`); }   // the kept artifact, before the root goes\n", ''))).href);
const exKo = report(exK.stdout);
ok(gateOf(exKo) && !fs.existsSync(exKo.kept) && !fs.existsSync(exKo.root), 'CONTROL (a real child in its own fresh root) no copy at the end — RED: the kept log is missing, the root (and its log) gone');
if (exKo) { if (exKo.outsider.pid) endKeeper(exKo.outsider); }
const exN = runChild(pathToFileURL(mutantFile('noworktree', patch('  removeWorktrees(root);\n', ''))).href);
const exNo = report(exN.stdout);
const wlN = git('-C', GREPO, 'worktree', 'list', '--porcelain').stdout;
ok(gateOf(exNo) && gateOf(exNo.wt) && verdictOf(wlN.includes(path.join(exNo.root, 'wt'))), 'CONTROL (a real child in its own fresh root) no worktree removal at exit — RED: the repository keeps a record of a worktree whose directory is gone', wlN);
ok(gateOf(exNo) && verdictOf(await waitFor(() => exNo.pids.every(gone))), '(that control\'s child still ended every process its hub started)');
if (exNo && exNo.outsider.pid) endKeeper(exNo.outsider);
const t9c = await signalRun(pathToFileURL(mutantFile('exit-code', patch('    for (const sig of SIGNALS) { OWN[sig] = () => endBySignal(sig); process.on(sig, OWN[sig]); }\n', '    for (const sig of SIGNALS) process.on(sig, () => process.exit(128 + os.constants.signals[sig]));\n'))).href);
ok(gateOf(t9c.rep) && t9c.end.code === 143 && t9c.end.sig === null, `CONTROL (a real child in its own fresh root) the exit-code form — RED: the parent reads code ${t9c.end.code} and no signal, so the gate would read a suite it ended as a product red`, t9c.end);
if (t9c.rep && t9c.rep.outsider.pid) endKeeper(t9c.rep.outsider);
const NOWRAP_SRC = patch("    for (const l of process.rawListeners('exit')) {\n      process.removeListener('exit', l);\n      process.on('exit', (...a) => { try { l(...a); } catch (e) { say(`a suite 'exit' listener threw (${e && e.message}) \u2014 the helper's end runs anyway`); } });\n    }\n", '');
const exW = runChild(pathToFileURL(mutantFile('no-wrap', NOWRAP_SRC)).href, { HB_THROWER: '1', HB_MODE: 'throw' });
const exWo = report(exW.stdout);
ok(gateOf(exWo) && verdictOf(fs.existsSync(exWo.root)), 'CONTROL (a real child in its own fresh root) the exit listeners NOT wrapped — RED: on the thrown road the throwing listener stops the emit, the end never runs, the root stays', exW.stderr.slice(0, 200));
if (exWo) {
  const leftW = exWo.pids.map((p, i) => ({ pid: p, starttime: exWo.starttimes[i] })).filter((x) => x.pid && alive(x.pid, x.starttime));
  if (exWo.browser.pid) leftW.push(exWo.browser);
  HB.endByIdentity(leftW); await waitFor(() => leftW.every((x) => gone(x.pid)));
  saidDuring(() => HB.finishRoot(exWo.root)); if (exWo.outsider.pid) endKeeper(exWo.outsider); if (exWo.browser.pid) endKeeper(exWo.browser);
}
const t9e = await signalRun(pathToFileURL(mutantFile('no-wrap-no-second-end', NOWRAP_SRC.replace("  try { endAll(); } catch { /* idempotent: a no-op when the emit already ran it */ }\n", ''))).href, 'SIGTERM', { HB_THROWER: '1' });
ok(gateOf(t9e.rep) && verdictOf(fs.existsSync(t9e.rep.root)), 'CONTROL (a real child in its own fresh root) no wrap AND no end after the emit — RED: on the signal road a suite listener that throws first skips the end, the root stays', t9e.end);
if (t9e.rep) {   // that control's leftovers: ended by their identity, then its root
  const leftE = t9e.rep.pids.map((p, i) => ({ pid: p, starttime: t9e.rep.starttimes[i] })).filter((x) => x.pid && alive(x.pid, x.starttime));
  if (t9e.rep.browser.pid) leftE.push(t9e.rep.browser);
  HB.endByIdentity(leftE.filter((x) => x.pid)); await waitFor(() => leftE.every((x) => gone(x.pid)));
  saidDuring(() => HB.finishRoot(t9e.rep.root)); if (t9e.rep.outsider.pid) endKeeper(t9e.rep.outsider); if (t9e.rep.browser.pid) endKeeper(t9e.rep.browser);
}
const t9n = await signalRun(pathToFileURL(mutantFile('nosignal', patch('    for (const sig of SIGNALS) { OWN[sig] = () => endBySignal(sig); process.on(sig, OWN[sig]); }\n', ''))).href);
const leftN = t9n.rep ? t9n.rep.pids.map((p, i) => ({ pid: p, starttime: t9n.rep.starttimes[i] })).filter((x) => x.pid && alive(x.pid, x.starttime)) : [];
ok(gateOf(t9n.rep) && t9n.end.sig === 'SIGTERM' && gateOf(fs.existsSync(t9n.rep.root)) && leftN.length > 0, `CONTROL (a real child in its own fresh root) the exit event alone — RED: SIGTERM leaves the root and ${leftN.length} processes`, t9n.end);
if (t9n.rep) {   // that control's leftovers: ended by their identity (the child reported each pid with its start time), then its root
  if (t9n.rep.browser.pid) leftN.push(t9n.rep.browser);
  HB.endByIdentity(leftN);
  await waitFor(() => leftN.every((x) => gone(x.pid)));
  saidDuring(() => HB.finishRoot(t9n.rep.root));
  if (t9n.rep.outsider.pid) endKeeper(t9n.rep.outsider); if (t9n.rep.browser.pid) endKeeper(t9n.rep.browser);
}
const CLEAN = await mutant('clean-at-start', patch('  const r = ownRoot(root);\n', '  const r = ownRoot(root);\n  endRooted(r);\n'));
const S2 = CLEAN.mintRoot('hb-clean'); plant(S2);
const P2 = await keeper('in-s2-before-start', { cwd: OUT, env: { HOME: path.join(S2, 'home') } });
const c1 = await boot(CLEAN, S2, 'c1');
ok(gateOf(c1.ready) && verdictOf(await waitFor(() => !alive(P2.pid, P2.starttime))), 'CONTROL (the suite\'s own process, in the copy\'s own fresh root) a clean at start — RED: the process alive before startHub is ended by the start');
c1.hub.stop(); endKeeper(P2);
}

// ── END ───────────────────────────────────────────────────────────────────────
const rb = b1.hub.stop();
ok(rb.signalled.length === 4 && verdictOf(await waitFor(() => bPids.slice(1).every((p, i) => !alive(p, b1.kids[['g1', 'g2', 'g3'][i]].starttime)))), 'B\'s own stop ends B\'s four', rb);
endKeeper(O);

// ── B-ba47's follow-up pick (主开发 r791, r863): A SUITE CARRIES NO CALLER ROUTE OR CREDENTIAL — AND KEEPS THE PROCESS MARKS ────────
// scripts/scratch.mjs removes the caller conversation's names at its first import (src/conversation-env.js, the one list: the
// hub's address, the tokens, the telemetry pair, the account's sign-in, the browser and harness families), so a child a suite
// spawns cannot reach the caller's hub or bill the caller's account; it KEEPS the three process marks (ids, no route, no
// credential), so the person's Stop and a job's stop still find what a suite left behind. strippedEnv drops them all for a hub
// under test. The line names, never values. CONTROLS: the rule over the child with the marks deleted, and over the child the
// import never ran in (the class before the pick — and every suite pick C has not reached), are each red.
console.log('— the caller\'s conversation names: removed at the scratch import (the marks kept), dropped by strippedEnv (B-ba47 follow-up)');
{
  const STAND_IN = (tag) => ['stand', 'in', tag, process.pid].join('-');   // invented values, minted per run: never a credential
  const ROUTE_CRED = { VIBESPACE_API: 'http://caller-hub.invalid', VIBESPACE_SESSION_TOKEN: STAND_IN('s'), VIBESPACE_JOB_TOKEN: STAND_IN('j'), CODEX_WEBUI_MODEL: STAND_IN('m'),
    OTEL_EXPORTER_OTLP_ENDPOINT: 'http://caller-hub.invalid/otel', OTEL_EXPORTER_OTLP_HEADERS: ['x', 'vibespace', 'otel'].join('-') + '=' + STAND_IN('o'),
    CLAUDE_CODE_OAUTH_TOKEN: STAND_IN('a'), AGENT_BROWSER_SOCKET_DIR: path.join(os.tmpdir(), STAND_IN('sock')) };
  const MARKS = { CLAUDE_WEBUI_SESSION_ID: STAND_IN('id'), VIBESPACE_JOB_ID: STAND_IN('job'), VIBESPACE_JOB_RUN: STAND_IN('run') };
  const CALLER = { ...ROUTE_CRED, ...MARKS };
  const SCRATCH_URL = pathToFileURL(path.join(REPO, 'scripts/scratch.mjs')).href;
  const probe = (withImport) => {
    const code = (withImport ? `await import(${JSON.stringify(SCRATCH_URL)});\n` : '')
      + "const { spawnSync } = await import('node:child_process');\n"
      + "const r = spawnSync(process.execPath, ['-e', 'process.stdout.write(JSON.stringify(process.env))'], { encoding: 'utf8' });\n"
      + 'process.stdout.write(r.stdout);';
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, ...CALLER }, encoding: 'utf8', timeout: 20000 });
    let env = null; try { env = JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch { }
    return { env, stderr: String(r.stderr || '').slice(0, 600), status: r.status };
  };
  // THE RULE: the child carries none of the route / credential names, and every mark with the caller's own value
  const carried = (o) => (o && o.env ? Object.keys(ROUTE_CRED).filter((k) => k in o.env) : ['(no env read)']);
  const marksKept = (o) => !!(o && o.env) && Object.entries(MARKS).every(([k, v]) => o.env[k] === v);
  const rule = (o) => !!o && o.status === 0 && carried(o).length === 0 && marksKept(o);
  const on = probe(true), off = probe(false);
  const said = /the caller's conversation names are not carried: [^\n]*VIBESPACE_SESSION_TOKEN[^\n]*; the process marks are kept: CLAUDE_WEBUI_SESSION_ID, VIBESPACE_JOB_ID, VIBESPACE_JOB_RUN/.test(on.stderr);
  const noValue = Object.values(CALLER).every((v) => !on.stderr.includes(v));
  ok(gateOf(rule(on)) && gateOf(said) && verdictOf(noValue),
    'a suite\'s child, spawned after the scratch import, carries NONE of the caller\'s route or credential names (the hub\'s address, the tokens, the telemetry pair, an account\'s sign-in, the browser socket, a harness name) and EVERY process mark with the caller\'s value — the import names what it removed and what it kept, and prints no value',
    { carried: carried(on), marksKept: marksKept(on), said, noValue, stderr: on.stderr });
  const noMarks = on.env ? { ...on, env: Object.fromEntries(Object.entries(on.env).filter(([k]) => !(k in MARKS))) } : null;
  ok(!!noMarks && !rule(noMarks) && carried(noMarks).length === 0,
    'RED CONTROL: the same child with the marks deleted fails the rule (a stopped turn\'s or a stopped job\'s escapees would go unfound)', noMarks && Object.keys(MARKS).filter((k) => k in noMarks.env));
  ok(!rule(off) && verdictOf(['VIBESPACE_SESSION_TOKEN', 'OTEL_EXPORTER_OTLP_HEADERS', 'CLAUDE_CODE_OAUTH_TOKEN'].every((k) => carried(off).includes(k))),
    'RED CONTROL: the same child WITHOUT the scratch import fails the rule — it carries the caller\'s token, the telemetry credential and the account\'s sign-in', carried(off));
  const st = HB.strippedEnv({ PATH: '/usr/bin', HOME: '/tmp/vs-ba47-x', TERM: 'xterm', ...CALLER, ACP_WEBUI_MODE: 'x' });
  ok(st.PATH === '/usr/bin' && st.HOME === '/tmp/vs-ba47-x' && st.TERM === 'xterm' && !Object.keys(st).some((k) => k in CALLER || k === 'ACP_WEBUI_MODE'),
    'strippedEnv drops a caller conversation\'s names from any env it is handed — the marks too, a hub under test inherits none — and keeps the person\'s session (PATH, HOME, TERM)', Object.keys(st));
}
// ── THE COMPUTED MARK IS THE CLASS (B-ba47's follow-up, 主开发 r979 / r985) ─────────────────────────────────────────────────────
// Not its members: for EVERY road that finishes a conversation's (or a job's) child env — the local line, the remote command,
// the job's run — and for every harness and every account kind the tree can spawn (read from the harness table and each
// descriptor's own creds, so a new harness, a new creds field or a new provider auth joins by itself), the child env is built
// by the PRODUCT'S OWN road with stand-in values, the scratch import runs in that child, and the child's env is judged: no name
// the road handed survives but the three process marks; none of the stand-in values is anywhere in it; what the person (the
// hub's own untouched name, the remote machine's, a job owner's word) set stays. RED: the mark cut from one road; one handed
// name left out of the mark.
console.log('— the computed mark (B-ba47 follow-up, r979): every road × every harness × every account kind — the import drops exactly what the road handed');
{
  const req = createRequire(import.meta.url);
  const CE = req(path.join(REPO, 'src/conversation-env.js'));
  const HARNESSES = req(path.join(REPO, 'src/harnesses')).list();
  const MP = req(path.join(REPO, 'src/model-providers.js'));
  const { agentEnv } = req(path.join(REPO, 'src/agent-env.js'));
  const { sessionSpawnLine } = req(path.join(REPO, 'src/spawn/line.js'));
  const { buildRemoteExec, acctFolderAssign, acctSecretAssign, keeperRunTail } = req(path.join(REPO, 'src/remote-shell.js'));   // the remote roads' own shapes (主开发 r1043 item 4)
  const { jobRunEnv } = req(path.join(REPO, 'src/jobs.js'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-handed-'));
  process.on('exit', () => { try { fs.rmSync(root, { recursive: true, force: true }); } catch { } });
  let seq = 0; const SV = (tag) => ['sv', tag, process.pid, ++seq].join('-');   // stand-in values, minted per run: never a credential
  const shq = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
  const SCRATCH_URL2 = pathToFileURL(path.join(REPO, 'scripts/scratch.mjs')).href;
  const CHILD = `await import(${JSON.stringify(SCRATCH_URL2)}); process.stdout.write(JSON.stringify(process.env));`;
  // THE HUB a conversation starts from: its own family (the keeper's folder, the instance, the device and daemon roots — 主开发
  // r985: each is a road to the hub's own keeper or daemon), a name the person set on it that no road touches, the session
  // the person's OWN homes for two harnesses, set on their machine (r1043 item 4): a machine-login conversation never touches them,
  // so they stay — the true form of «the machine login's home stays»; an account kind that sets one replaces (and so marks) it
  const PERSON_HOMES = { CODEX_HOME: path.join(root, 'person-codex-home'), CLAUDE_CONFIG_DIR: path.join(root, 'person-claude-config') };
  const keptHomes = (kenv) => Object.fromEntries(Object.entries(PERSON_HOMES).filter(([n]) => !(n in kenv)));
  const HUB = { PATH: '/usr/bin:/bin', HOME: path.join(root, 'home'), LANG: 'C.UTF-8', VIBESPACE_KEEPER_DIR: path.join(root, SV('keeper')),
    VIBESPACE_INSTANCE_NAME: SV('inst'), VIBESPACE_DEVICE_ROOT: path.join(root, SV('dev')), VIBESPACE_AGENTD_ROOT: path.join(root, SV('agentd')), PERSON_OWN_NAME: 'person-kept', ...PERSON_HOMES };
  const probeProvider = (auth) => ({ id: 'pv-standin', kind: 'self-hosted', label: 'stand-in', preset: 'other', baseUrl: `https://${SV('prov')}.invalid/v1`, auth, wire: 'anthropic-messages', models: [{ id: SV('model') }], defaultModel: '', aliases: {} });
  // THE ACCOUNT KINDS, from each descriptor's own creds: the machine login (no account), an account folder (spawnEnvVar), an
  // isolated home (creds.spawnEnv), each key name (keyEnvVars), the provider plan under every auth the tree knows (MP.AUTHS)
  const kindsOf = (d) => {
    const c = d.creds || {}, out = [{ kind: 'machine login', env: {} }];
    if (typeof c.spawnEnv === 'function') { try { out.push({ kind: 'isolated home', env: c.spawnEnv(path.join(root, SV('acct'))) }); } catch { } }
    else if (c.spawnEnvVar) out.push({ kind: `account folder (${c.spawnEnvVar})`, env: { [c.spawnEnvVar]: path.join(root, SV('acct')) } });
    for (const k of c.keyEnvVars || []) out.push({ kind: `key (${k})`, env: { [k]: SV('key') } });
    if (typeof c.providerSpawn === 'function') for (const auth of MP.AUTHS) {
      try { const sp = c.providerSpawn({ provider: probeProvider(auth), key: SV('pkey'), home: path.join(root, 'provider-homes', 'pv-standin', d.id) }); out.push({ kind: `provider plan (${auth})`, env: (sp && sp.localEnv) || {} }); } catch { }
    }
    return out;
  };
  // the harness's own adapter env (the families: <FAMILY>WEBUI_*) — the adapter as the registry builds it
  const adapterEnv = (d) => { try { return (new d.Adapter(d.adapterConfig({})).buildSessionArgs({ cwd: root, mode: 'chat', resumeId: null }) || {}).env || {}; } catch { return {}; } };
  // the values a road handed that must be gone (a person's session name — HOME set to an isolated account's root among them —
  // stays by rule, so its value is not judged here; the re-home is what replaces such a HOME)
  const vals = (o) => Object.entries(o).filter(([n]) => !CE.PERSON_SESSION_ENV.includes(n)).map(([, v]) => v);
  const sessionNames = () => ({ VIBESPACE_API: `http://${SV('api')}.invalid`, VIBESPACE_SESSION_TOKEN: SV('tok'), CLAUDE_WEBUI_SESSION_ID: SV('sid') });
  const CASES = [];
  for (const d of HARNESSES) for (const k of kindsOf(d)) {
    const fam = adapterEnv(d), names = sessionNames();
    // ROAD (a) — the local line, as the create calls it: the sanitized base, the session's names, the adapter's env, the account
    const base = agentEnv(HUB);
    const env = sessionSpawnLine({ node: process.execPath, wrapper: 'w.js', bufFile: 'b', metaFile: 'm', exe: 'x', env: { ...base, TERM: 'xterm-256color', COLORTERM: 'truecolor', ...names, ...fam, ...k.env },
      pairs: [`PATH=${path.join(root, 'agent-bin')}:${HUB.PATH}`, 'EDITOR=/usr/bin/true'], handedFrom: base }).env;
    CASES.push({ road: 'local', harness: d.id, kind: k.kind, env, handed: CE.handedNames(env, base), values: [...vals(k.env), ...vals(names), ...vals(fam), HUB.VIBESPACE_KEEPER_DIR, HUB.VIBESPACE_INSTANCE_NAME, HUB.VIBESPACE_DEVICE_ROOT, HUB.VIBESPACE_AGENTD_ROOT], keep: { PERSON_OWN_NAME: 'person-kept', LANG: 'C.UTF-8', ...keptHomes(k.env) } });
    // ROAD (b) — the remote command in the remote roads' OWN shapes (r1043 item 4): the token and a key by the dial road's $(cat) form
    // (acctSecretAssign), an account's folder by the quoted folder form (acctFolderAssign, its $HOME expanding on the far side);
    // the session's and the adapter's names as pre-quoted pairs. A provider plan has no remote road («runs on this machine only»).
    if (!/provider plan/.test(k.kind)) {
      const tokFile = path.join(root, SV('tokfile'));
      const tok = SV('rtok'); fs.writeFileSync(tokFile, tok, { mode: 0o600 });
      const secrets = [], folders = [], secretVals = [];
      for (const [n, v] of Object.entries(k.env)) {
        if (/^key /.test(k.kind)) { const kf = path.join(root, SV('keyfile')); fs.writeFileSync(kf, v, { mode: 0o600 }); secrets.push(acctSecretAssign(n, kf)); secretVals.push(v); }
        else if (!CE.PERSON_SESSION_ENV.includes(n)) folders.push(acctFolderAssign(n, `$HOME/.vibespace/${SV('subs')}`));
      }
      const pairs = Object.entries({ ...names, ...fam }).filter(([n]) => n !== 'VIBESPACE_SESSION_TOKEN').map(([n, v]) => shq(`${n}=${v}`));
      const cmd = buildRemoteExec({ cwd: root, shq, tokenAssign: secrets.join('') + acctSecretAssign('VIBESPACE_SESSION_TOKEN', tokFile), acctEnv: folders.join(''), parts: [...pairs, shq(process.execPath), '--input-type=module', '-e', shq(CHILD)] });
      const kNames = Object.keys(k.env).filter((n) => !CE.PERSON_SESSION_ENV.includes(n));
      CASES.push({ road: 'remote', harness: d.id, kind: k.kind, sh: cmd, env: { PATH: HUB.PATH, HOME: HUB.HOME, LANG: 'C.UTF-8', REMOTE_OWN_NAME: 'remote-kept', ...PERSON_HOMES },
        handed: [...new Set(['VIBESPACE_SESSION_CWD', 'VIBESPACE_SESSION_TOKEN', ...Object.keys({ ...names, ...fam }), ...kNames])].filter((n) => !CE.PERSON_SESSION_ENV.includes(n)),
        values: [tok, ...secretVals, ...vals({ ...names, ...fam }).filter((v) => v !== names.VIBESPACE_SESSION_TOKEN)], keep: { REMOTE_OWN_NAME: 'remote-kept', ...keptHomes(k.env) } });
    }
  }
  // ROAD (b′) — the keeper road's TAIL (keeperRunTail): the command ends in ` node <keeper> run <sid> __VS_OFFSET__ -- <cmd>`; a
  // stand-in keeper (the remote machine's) runs what follows its «--» with the env it was born with
  {
    const kbin = path.join(HUB.HOME, '.vibespace', 'bin'); fs.mkdirSync(kbin, { recursive: true });
    fs.writeFileSync(path.join(kbin, 'vibespace-remote-keeper'), "const a = process.argv, i = a.indexOf('--'); const r = require('child_process').spawnSync(a[i + 1], a.slice(i + 2), { stdio: 'inherit' }); process.exit(r.status == null ? 1 : r.status);\n");
    const names = sessionNames(), tokFile = path.join(root, SV('tokfile')), tok = SV('ktok'); fs.writeFileSync(tokFile, tok, { mode: 0o600 });
    const pairs = Object.entries(names).filter(([n]) => n !== 'VIBESPACE_SESSION_TOKEN').map(([n, v]) => shq(`${n}=${v}`));
    const cmd = buildRemoteExec({ cwd: root, shq, tokenAssign: acctSecretAssign('VIBESPACE_SESSION_TOKEN', tokFile), parts: pairs, tail: keeperRunTail({ sid: SV('ksid'), shq, cmd: [shq(process.execPath), '--input-type=module', '-e', shq(CHILD)] }) });
    CASES.push({ road: 'remote', harness: '-', kind: 'the keeper road\'s tail', sh: cmd, env: { PATH: `${path.dirname(process.execPath)}:${HUB.PATH}`, HOME: HUB.HOME, LANG: 'C.UTF-8', REMOTE_OWN_NAME: 'remote-kept', ...PERSON_HOMES },
      handed: ['VIBESPACE_SESSION_CWD', ...Object.keys(names)], values: [tok, ...vals(names).filter((v) => v !== names.VIBESPACE_SESSION_TOKEN)], keep: { REMOTE_OWN_NAME: 'remote-kept', ...PERSON_HOMES } });
  }
  // ROAD (c) — a job's run (src/jobs.js jobRunEnv): the owner's own words (a VIBESPACE_* switch among them) and the hub's additions,
  // the vault plan's names marked (主开发 r985 4 (ii))
  {
    const own = { OWNER_WORD: 'owner-kept', VIBESPACE_SKIP_AGENT_HOOKS: '1' };
    const handed = { VAULT_STANDIN_SECRET: SV('vault'), VIBESPACE_API: `http://${SV('api')}.invalid`, VIBESPACE_JOB_ID: SV('job'), VIBESPACE_JOB_RUN: SV('run'), VIBESPACE_JOB_TOKEN: SV('jtok'), VIBESPACE_JOB_CWD: path.join(root, 'job'), PATH: `${path.join(root, 'bin')}:${HUB.PATH}` };
    const env = jobRunEnv({ own, handed, base: HUB });
    CASES.push({ road: 'job', harness: '-', kind: 'a run with a vault grant', env, handed: Object.keys(handed).filter((n) => n !== 'PATH'), values: Object.values(handed).filter((v) => !v.includes(path.join(root, 'bin'))), keep: own });
  }
  const runCase = (c, envOverride) => new Promise((resolve) => {
    const args = c.sh ? ['sh', ['-c', c.sh]] : [process.execPath, ['--input-type=module', '-e', CHILD]];
    const ch = spawn(args[0], args[1], { env: envOverride || c.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = ''; ch.stdout.on('data', (b) => { out += b; }); ch.stderr.on('data', (b) => { err += b; });
    const t = setTimeout(() => ch.kill('SIGKILL'), 20000);
    ch.on('close', (code) => { clearTimeout(t); let env = null; try { env = JSON.parse(out); } catch { } resolve({ code, env, err: err.slice(0, 16000) }); });   // whole: a plan's names make the line long, its «(by …)» is at its end
  });
  const pool = async (items, n, fn) => { const res = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; res[k] = await fn(items[k]); } })); return res; };
  const MARKS = new Set(CE.CONVERSATION_MARKS);
  const judge = (c, r) => {
    const env = (r && r.env) || null;
    if (!env) return { ok: false, why: 'no env read', err: r && r.err };
    const survived = c.handed.filter((n) => !MARKS.has(n) && n in env);
    // the values judged are the ones this leg MINTED (sv-…): an adapter's own words ('1', 'never') say nothing of a leak
    const leaked = c.values.filter((v) => /\bsv-[a-z]+-\d+-\d+/.test(String(v || ''))).filter((v) => Object.entries(env).some(([k, x]) => !MARKS.has(k) && String(x).includes(String(v))));
    const lost = Object.entries(c.keep).filter(([k, v]) => env[k] !== v).map(([k]) => k);
    const marksOk = c.road === 'job' ? true : !!env.CLAUDE_WEBUI_SESSION_ID;
    return { ok: r.code === 0 && !survived.length && !leaked.length && !lost.length && marksOk && !(CE.HANDED_MARK in env), survived, leaked: leaked.length, lost, marksOk };
  };
  const results = await pool(CASES, 8, runCase);
  const bad = CASES.map((c, i) => ({ c, j: judge(c, results[i]) })).filter((x) => !x.j.ok).map((x) => `${x.c.road}/${x.c.harness}/${x.c.kind}: ${JSON.stringify(x.j)}`);
  const kinds = new Set(CASES.map((c) => c.kind));
  ok(HARNESSES.length >= 4 && CASES.length >= 30 && gateOf([...kinds].some((k) => /provider plan/.test(k))) && gateOf([...kinds].some((k) => /CODEX_HOME/.test(k))) && gateOf([...kinds].some((k) => /isolated home/.test(k))) && !bad.length,
    `EVERY road × harness × account kind (${CASES.length} children: ${HARNESSES.length} harnesses, ${kinds.size} kinds read from their own creds, the local line, the remote command, a job's run): after the import no handed name survives but the three marks, no stand-in value is anywhere in the child's env, and what the person set stays`, bad.slice(0, 4));
  ok(verdictOf(results.filter((r, i) => CASES[i].road !== 'job').every((r) => /\(by the hub's mark\)/.test(r.err))), 'each import says it went by the hub\'s mark (names only)', (results.map((r) => r.err).find((e) => !/\(by the hub's mark\)/.test(e)) || '').slice(-300));
  // RED CONTROLS: the mark cut from one road; one handed name left out of the mark
  const prov = CASES.find((c) => c.road === 'local' && /provider plan/.test(c.kind) && Object.keys(c.env).some((k) => /BASE_URL/.test(k)));
  const urlName = prov && Object.keys(prov.env).find((k) => /BASE_URL/.test(k));
  const cut = prov && Object.fromEntries(Object.entries(prov.env).filter(([k]) => k !== CE.HANDED_MARK));
  const short = prov && { ...prov.env, [CE.HANDED_MARK]: CE.namesOfMark(prov.env[CE.HANDED_MARK]).filter((n) => n !== urlName).join(',') };
  const [rCut, rShort] = prov ? await Promise.all([runCase(prov, cut), runCase(prov, short)]) : [null, null];
  ok(!!prov && !judge(prov, rCut).ok && gateOf(rCut.env) && urlName in rCut.env, `RED CONTROL: the mark cut from the local road — the floor list alone keeps the provider plan's address (${urlName}) in the child`, prov && judge(prov, rCut));
  ok(!!prov && !judge(prov, rShort).ok && gateOf(rShort.env) && urlName in rShort.env && !('VIBESPACE_SESSION_TOKEN' in rShort.env), `RED CONTROL: one handed name (${urlName}) left out of the mark survives the import, while every name the mark holds is gone`, prov && judge(prov, rShort));
}

const envReads = (seen) => [...new Set(seen.filter((f) => /\/(\d+)\/environ$/.test(f)).map((f) => Number(/\/(\d+)\/environ$/.exec(f)[1])))].sort();   // ⑫c / ⑫d: the pids whose environment a listing opened
// ── ⑫c r7706 (THE BOX's LAW — a suite opens the environment of nothing it did not make): BOTH shared rooted ends, over one stand-in
// table: nothing born before the root is judged (its start alone is read); among those born since, the ENVIRONMENT only of a process
// whose parents lead back to this run — never a stranger's; r7711: the session keeper by its command and socket, nothing opened;
// r7906: the device daemon by its SHAPE (its comm, or the runtime with the bundle at the script's position — never any word) AND a
// tie needing no environment (its working folder or its script in the root), nothing opened; r7726: a process near the root no fact
// of the run shows as its own is SAID and left (both ends)
{
  console.log('⑫c r7706 / r7906: the rooted ends open no stranger\'s environment (born before the root: only its start; born since: lineage, the daemon\'s shape with its tie, or near)');
  const FT = scratchDir('hb-narrow'), ft = fakeIn(FT), RN = HB.mintRoot('hb-narrow');
  fs.mkdirSync(path.join(FT, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(FT, 'sys', 'kernel', 'random', 'boot_id'), 'b00710');   // the stand-in table is a /proc to the identity judge
  const SINCE = 900, HOMEN = path.join(RN, 'h');
  ft(9009101, { starttime: 500, ppid: 1, cwd: RN, env: { HOME: HOMEN }, argv: ['x', RN] });          // a STRANGER older than the root (a person's long-lived process)
  ft(9009102, { starttime: 1000, ppid: 1, cwd: OUT, env: { HOME: HOMEN }, argv: ['x'] });             // a stranger BORN SINCE, no lineage, nothing near (its HOME planted: never to be seen)
  ft(9009103, { starttime: 1001, cwd: OUT, env: { HOME: HOMEN }, argv: ['x'] });                      // a DESCENDANT of this run (its parent is this process)
  ft(9009104, { starttime: 1002, ppid: 9009103, cwd: OUT, env: { HOME: HOMEN }, argv: ['x'] });          // its child (lineage through a selected parent)
  ft(9009105, { starttime: 1003, ppid: 1, comm: 'vibespace-devic', cwd: OUT, env: { VIBESPACE_DEVICE_ROOT: path.join(RN, 'dev') } });   // the device DAEMON's shape, detached, NO tie without its environment (its folder outside, its title hides its script): r7906 — never opened (the ruling is asked)
  ft(9009106, { starttime: 1004, ppid: 1, cwd: path.join(RN, 'in'), env: { HOME: OUT } });           // a stranger's SHELL sitting in the root (its cwd in it; its own HOME)
  ft(9009107, { starttime: 1005, ppid: 1, cwd: OUT, env: { HOME: HOMEN }, argv: ['dtach', '-n', path.join(RN, 't', 'data', 'sockets', 'cw-9107'), 'node', 'wrapper.js'] });   // r7711: a SESSION KEEPER re-parented away from the run
  ft(9009108, { starttime: 1006, ppid: 9009107, cwd: OUT, env: { HOME: HOMEN }, argv: ['node', 'wrapper.js'] });   // the wrapper under it
  // r7906 (3): made-up pids at or above 2^22 (as lane bl-jobs' fixture has them): no live process on any box carries one
  const ED = 4194304, SH = 4194305;
  ft(ED, { starttime: 1007, ppid: 1, comm: 'vim', cwd: path.join(RN, 'in'), env: { HOME: HOMEN }, argv: ['vim', path.join(RN, 't', 'src', 'agentd', 'agentd.js')] });   // a person's EDITOR on the bundle's file, sitting in the root (its HOME planted: never to be seen)
  ft(SH, { starttime: 1008, ppid: 1, comm: 'bash', cwd: path.join(RN, 'in'), env: { HOME: HOMEN }, argv: ['bash', '-c', 'git diff src/agentd/agentd.js'] });   // an agent's SHELL command naming it, in the root
  ft(9009109, { starttime: 1009, ppid: 1, comm: 'vibespace-devic', cwd: path.join(RN, 't'), env: { VIBESPACE_DEVICE_ROOT: path.join(RN, 'dev') } });   // r7906: the DAEMON's shape, its working folder in the root (its hub's): placed, nothing opened
  ft(9009110, { starttime: 1010, ppid: 1, cwd: OUT, env: { VIBESPACE_AGENTD_ROOT: path.join(RN, 'dev') }, argv: [process.execPath, path.join(RN, 'dev', '9.9.9', 'agentd.js')] });   // r7906: the runtime with the bundle at the SCRIPT's position, the script in the root (a re-exec child before it renames itself)
  // r8010 (1): THE ONE TIE RULE — by path segments, through no link: a script word that leads OUT by dot-dot, and one through a link IN
  // the root that points out, are NOT tied (said and left); r8010 (2): a working folder the kernel marks «(deleted)» (the root itself) is
  // read past its suffix, in both enders the same way
  fs.symlinkSync(OUT, path.join(RN, 'lnk'));   // a link in the root, pointing OUT of it
  ft(9009111, { starttime: 1011, ppid: 1, cwd: OUT, env: { VIBESPACE_AGENTD_ROOT: path.join(RN, 'dev') }, argv: [process.execPath, `${RN}/../elsewhere/agentd.js`] });
  ft(9009112, { starttime: 1012, ppid: 1, cwd: OUT, env: { VIBESPACE_AGENTD_ROOT: path.join(RN, 'dev') }, argv: [process.execPath, path.join(RN, 'lnk', 'agentd.js')] });
  ft(9009113, { starttime: 1013, ppid: 1, comm: 'vibespace-devic', cwd: `${RN} (deleted)`, env: { VIBESPACE_DEVICE_ROOT: path.join(RN, 'dev') } });
  fs.mkdirSync(path.join(RN, 'in'), { recursive: true });
  const readsOfPid = (seen, pid) => seen.filter((f) => f.includes(`/${pid}/`) && !/\/stat$/.test(f));
  // hub-boot's rootedProcesses (the gate's selection by the HOME / daemon root it handed out)
  const hbNear = [];
  const { out: hbSel, seen: hbSeen } = readsOf(() => HB.rootedProcesses(RN, { procRoot: FT, since: SINCE, near: hbNear }));
  const hbPick = hbSel.map((x) => `${x.pid}:${x.via}`).sort().join();
  ok(readsOfPid(hbSeen, 9009101).length === 0 && hbPick === '9009103:home,9009104:home,9009107:session-socket,9009108:home,9009109:daemon-shape,9009110:daemon-shape,9009113:daemon-shape', `hub-boot: the stranger OLDER than the root — nothing of it read but its start; selected: the descendant, its child (through its selected parent), the re-parented session keeper by its command and socket, the wrapper under it by its parent, the daemon by its SHAPE tied by its working folder (9009109; 9009113 the root itself, «(deleted)») or its script (9009110) — r7906 / r8010 (${hbPick})`, { hbPick, reads9101: readsOfPid(hbSeen, 9009101) });
  ok(JSON.stringify(envReads(hbSeen)) === JSON.stringify([9009103, 9009104, 9009108]), 'hub-boot: environments opened — the descendant, its child, the wrapper under the keeper (its parent placed); the session keeper, the daemon placed by its shape and tie, the daemon with no tie (9009105), the editor and the shell naming the bundle, the stranger born since and the stranger\'s shell in the root: NEVER opened (the reads are counted)', envReads(hbSeen));
  const nED = hbNear.find((x) => x.pid === ED), nSH = hbNear.find((x) => x.pid === SH);
  const n9105 = hbNear.find((x) => x.pid === 9009105);
  ok(!!nED && nED.opened === false && !!nSH && nSH.opened === false && !hbSel.some((x) => x.pid === ED || x.pid === SH), 'r7906 (3): an EDITOR on the bundle\'s file and a SHELL command naming it, born since, sitting in the root — said as near, NEITHER opened NOR selected', { nED, nSH });
  ok(!!n9105 && n9105.near === 'daemon' && n9105.opened === false && !hbSel.some((x) => x.pid === 9009105), 'r7914 (the ruling): the daemon\'s SHAPE that nothing the run holds ties to the root (no lineage, no kin, its folder outside, its script hidden) is handed back to be SAID — never opened, never selected', n9105);
  const nOut = hbNear.filter((x) => x.pid === 9009111 || x.pid === 9009112).map((x) => `${x.pid}:${x.near}:${x.opened}`).sort().join();
  ok(nOut === '9009111:daemon:false,9009112:daemon:false' && !hbSel.some((x) => x.pid === 9009111 || x.pid === 9009112), 'r8010 (1) (hub-boot): a script word leading OUT of the root by dot-dot (9009111), and one through a link IN the root pointing out (9009112) — NOT tied: said and left, never opened, never selected', nOut);
  const commReads = (seen, pid) => seen.filter((f) => f.endsWith(`/${pid}/comm`)).length;
  ok(commReads(hbSeen, 9009105) === 1, `r8010 (3) (hub-boot): the daemon's shape is asked ONCE a process — 9009105's comm read ${commReads(hbSeen, 9009105)} time(s)`);
  const { out: eR, said: sR } = saidDuring(() => HB.endRooted(RN, { procRoot: FT, kill: () => { }, graceMs: 0 }));
  ok(sR.some((l) => /left pid 9009105 \(vibespace-devic\) alone — the device daemon's shape, but nothing this run holds ties it to /.test(l)) && !eR.left.some((x) => x.pid === 9009105), 'r7914: hub-boot\'s end SAYS that daemon and leaves it — and keeps it out of its `left` list (it is no process of this root)', { said: sR.filter((l) => / 9009105 /.test(l)), left: eR.left });
  const n9106 = hbNear.find((x) => x.pid === 9009106);
  ok(!!n9106 && n9106.opened === false && !hbSel.some((x) => x.pid === 9009106), 'r7711: the stranger\'s shell sitting in the root is SAID as near and left — never opened, never signalled (as the outsider\'s shell must be)', hbNear);
  const SEL_NOW = "    const j = keeper ? { via: 'session-socket', near: null } : own ? rootedVia(pid, r, procRoot) : rec ? { via: 'birth-record', near: null } : dn && daemonTiedTo(pid, r, procRoot) ? { via: 'daemon-shape', near: null } : { via: null, near: nr || (dn ? 'daemon' : null), opened: false };";
  const HB_OPEN = await mutant('narrow-off', patch(SEL_NOW, "    const j = rootedVia(pid, r, procRoot);"));
  const { out: hbSelR, seen: hbSeenR } = readsOf(() => HB_OPEN.rootedProcesses(RN, { procRoot: FT, since: SINCE }));
  ok(envReads(hbSeenR).includes(9009102) && envReads(hbSeenR).includes(9009106) && hbSelR.some((x) => x.pid === 9009102), 'RED CONTROL (hub-boot, the listing before r7706): the stranger born since and the stranger\'s shell in the root are OPENED — the one is selected by the HOME planted in it (it would be signalled)', envReads(hbSeenR));
  // r7906 (3) RED: TODAY's GATE (42c728c1b) — the daemon's NAME from ANY word of a command line opens the environment
  const ANY_WORD = "const anyWord = (pid, procRoot) => { let comm = '', argv = []; try { comm = fs.readFileSync(`${procRoot}/${pid}/comm`, 'utf8').trim(); } catch { } try { argv = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\\0'); } catch { } return comm.startsWith('vibespace-devic') || argv.some((a) => /(?:^|\\/)(?:vibespace-)?agentd\\.js$/.test(a)); };\n";
  const HB_WORD = await mutant('name-any-word', patch(SEL_NOW, "    const j = nr && sessionKeeperOf(pid, r, procRoot) ? { via: 'session-socket', near: null } : leadsHere(f.ppid) || kin.has(`${pid}:${st0}`) || anyWord(pid, procRoot) ? rootedVia(pid, r, procRoot) : { via: null, near: nr, opened: false };").replace('const selfSince = ', ANY_WORD + 'const selfSince = '));
  const { out: hbSelW, seen: hbSeenW } = readsOf(() => HB_WORD.rootedProcesses(RN, { procRoot: FT, since: SINCE }));
  ok(envReads(hbSeenW).includes(ED) && envReads(hbSeenW).includes(SH) && hbSelW.some((x) => x.pid === ED) && envReads(hbSeenW).includes(9009105), 'RED CONTROL (hub-boot, today\'s gate — the name from any word): the editor and the shell command are OPENED, the editor SELECTED by the HOME planted in it, and the daemon with no tie opened', { env: envReads(hbSeenW), sel: hbSelW.map((x) => x.pid) });
  const HB_PREFIX = await mutant('tie-prefix', patch(TIE_NOW, "const insideRoot = (v, r) => { const s = String(v || ''); return s === r || s.startsWith(r + '/'); };"));
  const hbSelP = HB_PREFIX.rootedProcesses(RN, { procRoot: FT, since: SINCE });
  ok(hbSelP.some((x) => x.pid === 9009111) && hbSelP.some((x) => x.pid === 9009112), 'RED CONTROL (r8010 (1), hub-boot, the tie a plain string prefix): the dot-dot word and the word through the link are TIED — the daemons placed (they would be signalled)', hbSelP.map((x) => `${x.pid}:${x.via}`));
  const HB_OLD = await mutant('since-off', patch("    if (!f || f.starttime < since) continue;", "    if (!f) continue;"));
  const { seen: hbSeenO } = readsOf(() => HB_OLD.rootedProcesses(RN, { procRoot: FT, since: SINCE }));
  ok(readsOfPid(hbSeenO, 9009101).length > 0, 'RED CONTROL (hub-boot without «born since»): the stranger older than the root is read', readsOfPid(hbSeenO, 9009101));
  // scratch.mjs's rooted listing (endRootedProcesses / the late listing), the same laws — it signals nothing here (a pure listing)
  const counted = [], cread = (f, ...a) => { counted.push(String(f)); return fs.readFileSync(f, ...a); };
  const scNear = [];
  const scPick = rootedIdsOf(RN, { procRoot: FT, since: SINCE, read: cread, near: scNear }).map((x) => x.pid).sort().join();
  ok(readsOfPid(counted, 9009101).length === 0 && scPick === '9009103,9009104,9009107,9009108,9009109,9009110,9009113', `scratch: the stranger OLDER than the root — nothing of it read but its start; placed: the descendant, its child, the session keeper by its command and socket (r7711), the wrapper under the keeper by its parent, the daemon by its SHAPE tied by its working folder (9009109; 9009113 the root itself, «(deleted)» read past) or its script (9009110) — r7906 / r8010 (${scPick})`, { scPick });
  ok(JSON.stringify(scNear.map((x) => `${x.pid}:${x.near}`)) === JSON.stringify(['9009105:daemon', '9009106:cwd', `${ED}:cwd`, `${SH}:cwd`, '9009111:daemon', '9009112:daemon']), 'r7726 / r7906 (3) / r7914 (scratch, as hub-boot): the daemon\'s shape with no tie, the stranger\'s shell in the root, the EDITOR on the bundle\'s file and the SHELL command naming it — no lineage, not the keeper, not the daemon tied — are handed back to be SAID (the end says them) and never placed: never signalled', scNear);
  ok(JSON.stringify(envReads(counted)) === JSON.stringify([9009103, 9009104, 9009108]), 'scratch: environments opened — the descendant, its child, the wrapper under the placed keeper; the keeper, the daemons placed by shape and tie, the daemon with no tie (9009105), the editor, the shell command, the stranger born since and the shell in the root NEVER (the reads are counted)', envReads(counted));
  // r7906 (3) RED: TODAY's GATE in scratch (a mutant copy of scratch.mjs: the name from ANY word, and a named process placed by its folder)
  const SCSRC = fs.readFileSync(path.join(REPO, 'scripts', 'scratch.mjs'), 'utf8');
  const OWN_NOW = "    const own = !narrow || leadsHere(ppid) || (kin && kin.has(`${pid}:${id.starttime}`));";
  const SHAPE_NOW = "  if (comm.startsWith(DAEMON_COMM)) return true;\n  try { argv = String(read(`${procRoot}/${pid}/cmdline`, 'utf8')).split('\\0').filter(Boolean); } catch { }\n  return argv.length > 1 && DAEMON_RUNTIMES.has(path.basename(argv[0])) && DAEMON_ARGV.test(argv[1]);";
  ok(SCSRC.includes(OWN_NOW) && SCSRC.includes(SHAPE_NOW), 'CONTROL: the lines today\'s gate is rebuilt from are in scratch.mjs');
  const SC_WORD = await import(pathToFileURL(M.write('scripts/scratch.mjs', SCSRC.replace(OWN_NOW, OWN_NOW.replace('));', ')) || daemonNamed(pid, procRoot, read);')).replace(SHAPE_NOW, "  try { argv = String(read(`${procRoot}/${pid}/cmdline`, 'utf8')).split('\\0'); } catch { }\n  return comm.startsWith(DAEMON_COMM) || argv.some((a) => DAEMON_ARGV.test(a));"), 'name-any-word-scratch', { esm: true })).href);
  const counted3 = [], cread3 = (f, ...a) => { counted3.push(String(f)); return fs.readFileSync(f, ...a); };
  const scWord = SC_WORD.rootedIdsOf(RN, { procRoot: FT, since: SINCE, read: cread3 }).map((x) => x.pid);
  ok(scWord.includes(ED) && scWord.includes(SH) && envReads(counted3).includes(9009105), 'RED CONTROL (scratch, today\'s gate — the name from any word): the editor and the shell command sitting in the root are PLACED (they would be signalled), and the daemon with no tie is OPENED', { placed: scWord, env: envReads(counted3) });
  ok(commReads(counted, 9009105) === 1, `r8010 (3) (scratch): the daemon's shape is asked ONCE a process — 9009105's comm read ${commReads(counted, 9009105)} time(s)`);
  // r8010 (1) RED: scratch's tie AS IT STOOD at 51020dc16 — a plain string prefix, the «(deleted)» suffix not read past (a mutant copy)
  const TIE_SC = "  const under = (x) => insideRoot(x, rr);", CWD_SC = "under(cwdTarget(fs.readlinkSync(";
  ok(SCSRC.includes(TIE_SC) && SCSRC.includes(CWD_SC), 'CONTROL: the lines scratch\'s old tie is rebuilt from are in scratch.mjs');
  const SC_PREFIX = await import(pathToFileURL(M.write('scripts/scratch.mjs', SCSRC.replace(TIE_SC, "  const under = (x) => { const v = String(x || ''); return v === r || v.startsWith(r + '/'); };").replace(CWD_SC, 'under((fs.readlinkSync('), 'tie-prefix-scratch', { esm: true })).href);
  const scPre = SC_PREFIX.rootedIdsOf(RN, { procRoot: FT, since: SINCE }).map((x) => x.pid);
  ok(scPre.includes(9009111) && scPre.includes(9009112) && !scPre.includes(9009113), 'RED CONTROL (r8010, scratch, its tie as it stood — a plain prefix): the dot-dot word and the word through the link are PLACED (they would be signalled), and the deleted root\'s daemon is not', scPre);
  const counted2 = [], cread2 = (f, ...a) => { counted2.push(String(f)); return fs.readFileSync(f, ...a); };
  const scOld = rootedIdsOf(RN, { procRoot: FT, since: SINCE, read: cread2, narrow: false }).map((x) => x.pid);
  ok(envReads(counted2).includes(9009102) && scOld.includes(9009102) && scOld.includes(9009101) && scOld.includes(9009106), 'RED CONTROL (scratch, the listing before r7706): the stranger born since is OPENED and placed by its planted HOME, the one older than the root is judged, and the stranger\'s shell in the root is placed by its folder alone (it would be signalled)', { env: envReads(counted2), placed: scOld });
}

// ── ⑫e 主开发 r8020 (1), THE AGENT's OWN BIRTH RECORD (the cost r7914 accepted, closed): both rooted enders read the device agent's own
// record under the root (<its root>/state/agentd.birth — pid, start, boot; 2.369.430 and later) and judge the ONE process it names, nothing
// of it opened. A record naming a pid that now carries another start, one of another boot, one without a start, one of a process born
// before the run, or one reached through a link in the root pointing out of it names NOTHING — the shape road as before (said and left).
// Made-up pids at 2^22 and above (no live process carries one); every listing here is pure — it signals nothing (hub-boot's end: the leg's kill)
{
  console.log('⑫e r8020 (1): the agent\'s own birth record names the ONE process — nothing opened; a record of anything else names nothing');
  const FB = scratchDir('hb-birth'), fb = fakeIn(FB), RB = HB.mintRoot('hb-birth');
  fs.mkdirSync(path.join(FB, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(FB, 'sys', 'kernel', 'random', 'boot_id'), 'b00710');   // the stand-in table is a /proc to the identity judge
  const SINCE = 900, BOOT = 'b00710', B = (k) => 4194400 + k;
  const rec = (rel, body) => { const d = path.join(RB, rel, 'state'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'agentd.birth'), JSON.stringify(body)); };
  // r7914's case: the daemon's SHAPE, detached (no lineage), its folder outside, its title hiding its script — only its environment names the root
  const daemon = (k, starttime) => fb(B(k), { starttime, ppid: 1, comm: 'vibespace-devic', cwd: OUT, env: { VIBESPACE_DEVICE_ROOT: path.join(RB, 'd' + k) } });
  daemon(1, 1101); rec('d1', { pid: B(1), start: 'l1101', boot: BOOT });                                    // its record: pid, start, this boot
  daemon(2, 1102); rec(path.join('h', '.vibespace', 'agentd'), { pid: B(2), start: 'l1150', boot: BOOT });   // a number REUSED: the pid now carries another start (three folders down)
  daemon(3, 1103); rec('d3', { pid: B(3), start: 'l1103', boot: 'another-boot' });                          // a record of ANOTHER BOOT
  daemon(4, 1104); rec('d4', { pid: B(4), start: '', boot: BOOT, birth: 'unread' });                         // a record WITHOUT a start
  daemon(5, 500); rec('d5', { pid: B(5), start: 'l500', boot: BOOT });                                      // a process born BEFORE the run
  daemon(6, 1106); fs.mkdirSync(path.join(OUT, 'b6', 'state'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'b6', 'state', 'agentd.birth'), JSON.stringify({ pid: B(6), start: 'l1106', boot: BOOT }));
  fs.mkdirSync(path.join(RB, 'd6'), { recursive: true }); fs.symlinkSync(path.join(OUT, 'b6', 'state'), path.join(RB, 'd6', 'state'));   // a record reached through a LINK in the root pointing OUT of it
  fb(B(7), { starttime: 1107, ppid: 1, comm: 'node', cwd: OUT, env: { HOME: path.join(RB, 'h') }, argv: ['node', path.join(OUT, 'other.js')] }); rec('d7', { pid: B(7), start: 'l1107', boot: BOOT });   // no daemon's shape: the record alone names it (an agent writes it of itself)
  daemon(8, 1108); rec('d8', { pid: B(8), start: 'l1108' });                                              // r8265 (2): a record WITHOUT its boot
  const LEFT = [2, 3, 4, 6, 8].map(B).join(), NAMED = [1, 7].map(B).join();
  const nonStat = (seen, pid) => seen.filter((f) => f.includes(`/${pid}/`) && !/\/stat$/.test(f));
  // hub-boot's rootedProcesses and its end
  const hbNear = [];
  const { out: hbSel, seen: hbSeen } = readsOf(() => HB.rootedProcesses(RB, { procRoot: FB, since: SINCE, near: hbNear }));
  const hbPick = hbSel.map((x) => `${x.pid}:${x.via}`).sort().join();
  ok(hbPick === `${B(1)}:birth-record,${B(7)}:birth-record`, 'r8020 (1) (hub-boot): the agent its own birth record under the root names (pid, start, this boot) is SELECTED — r7914\'s case, its shape detached with no tie but its environment — and so is the one process a record names without the shape; nothing else', hbPick);
  ok(envReads(hbSeen).length === 0 && nonStat(hbSeen, B(5)).length === 0, 'r8020 (1) (hub-boot): NOTHING of them opened — no environment read; of the process born before the run only its start', { env: envReads(hbSeen), b5: nonStat(hbSeen, B(5)) });
  ok(hbNear.filter((x) => x.near === 'daemon' && x.opened === false).map((x) => x.pid).sort().join() === LEFT && !hbSel.some((x) => [2, 3, 4, 5, 6].map(B).includes(x.pid)), 'r8020 (1) (hub-boot): a record naming a reused number, one of another boot, one without a start, one reached through a link out of the root — each names NOTHING: those daemons are said and left as before (r7914); the one born before the run is not judged', hbNear);
  const sig = [];
  const { out: eB, said: sB } = saidDuring(() => HB.endRooted(RB, { procRoot: FB, kill: (p, s) => { sig.push(p); }, graceMs: 0 }));
  ok([1, 7].map(B).every((p) => sig.includes(p)) && ![2, 3, 4, 6].map(B).some((p) => sig.includes(p)) && [2, 3, 4, 6].map(B).every((p) => sB.some((l) => l.includes(`left pid ${p} (vibespace-devic) alone`) && l.includes('no birth record under it names it'))) && !eB.left.some((x) => [2, 3, 4, 6].map(B).includes(x.pid)),
    'r8020 (1) (hub-boot\'s end): the processes the records name are signalled (by the leg\'s seam, their start read again); the daemons no record names are SAID — «no birth record under it names it» — and left, out of its `left` list', { sig: [...new Set(sig)], said: sB.filter((l) => /left pid/.test(l)) });
  // scratch.mjs's rooted listing and endDaemonsOf's pass (daemonIdsOf), both pure
  const counted = [], cread = (f, ...a) => { counted.push(String(f)); return fs.readFileSync(f, ...a); };
  const scNear = [];
  const scPick = rootedIdsOf(RB, { procRoot: FB, since: SINCE, read: cread, near: scNear }).map((x) => x.pid).sort().join();
  ok(scPick === NAMED && envReads(counted).length === 0 && scNear.filter((x) => x.near === 'daemon').map((x) => x.pid).sort().join() === LEFT, 'r8020 (1) (scratch, as hub-boot): placed — the processes the records name, nothing opened; the daemons no record names are near, said and left', { placed: scPick, near: scNear });
  // endDaemonsOf's one pass, as its pure listing (daemonIdsOf — §57d: a suite on the boot helper calls no old rooted end; the ender
  // signals exactly what this listing hands it, and says what it hands back as left)
  const passOf = (mod) => { const left = []; const ids = mod.daemonIdsOf(RB, { procRoot: FB, since: SINCE, left }); return { ends: ids.map((x) => x.pid).sort().join(), left: left.map((x) => x.pid).sort().join() }; };
  const scD = passOf({ daemonIdsOf });
  ok(scD.ends === NAMED && scD.left === LEFT, 'r8020 (1) (scratch endDaemonsOf\'s pass): it ends the processes the records name; each daemon no record names is handed back to be SAID and left', scD);
  // RED CONTROLS — today's road (no record read) in both enders; the record judged by its pid alone; a record followed through a link
  const HB_BIRTH = "  const births = born.length ? birthRecordsUnder(r, { procRoot }) : new Set();";
  const HB_TODAY = await mutant('birth-off', patch(HB_BIRTH, '  const births = new Set();'));
  const hbNearT = [], hbSelT = HB_TODAY.rootedProcesses(RB, { procRoot: FB, since: SINCE, near: hbNearT });
  ok(!hbSelT.some((x) => x.pid === B(1)) && hbNearT.some((x) => x.pid === B(1) && x.near === 'daemon'), 'RED CONTROL (hub-boot, today\'s road — no birth record read): the agent its own record names is left and said (the cost r7914 accepted)', hbSelT.map((x) => `${x.pid}:${x.via}`));
  const SCSRC = fs.readFileSync(path.join(REPO, 'scripts', 'scratch.mjs'), 'utf8');
  const SC_LIST = '  const births = narrow && born.length ? birthRecordsUnder(r, { procRoot, PI: J, read }) : new Set();', SC_END = '  const births = born.size ? birthRecordsUnder(r, { procRoot, PI: J }) : new Set();';
  const SC_SAME = '        if (cur && Number(cur.starttime) === st && !(cur.bootId && String(b.boot) !== String(cur.bootId))) out.add(`${Number(b.pid)}:${st}`);', SC_IN = "      if (insideRoot(f, rr)) { try { b = JSON.parse(String(read(f, 'utf8'))); } catch { b = null; } }", SC_BOOT = "      if (Number(b && b.pid) > 1 && st > 0 && typeof b.boot === 'string' && b.boot) {";
  ok(SCSRC.includes(SC_LIST) && SCSRC.includes(SC_END) && SCSRC.includes(SC_SAME) && SCSRC.includes(SC_IN) && SCSRC.includes(SC_BOOT), 'CONTROL: the lines the red copies of scratch.mjs are rebuilt from are in it');
  const scCopy = async (tag, src) => import(pathToFileURL(M.write('scripts/scratch.mjs', src, tag, { esm: true })).href);
  const SC_TODAY = await scCopy('birth-off-scratch', SCSRC.replace(SC_LIST, '  const births = new Set();').replace(SC_END, '  const births = new Set();'));
  const scT = SC_TODAY.rootedIdsOf(RB, { procRoot: FB, since: SINCE }).map((x) => x.pid), scDT = passOf(SC_TODAY);
  ok(!scT.includes(B(1)) && !scDT.ends.split(',').includes(String(B(1))) && scDT.left.split(',').includes(String(B(1))), 'RED CONTROL (scratch, today\'s road): the agent its own record names is neither placed nor ended — left and said', { placed: scT, pass: scDT });
  const SC_PID = await scCopy('birth-pid-alone', SCSRC.replace(SC_SAME, '        if (cur) out.add(`${Number(b.pid)}:${cur.starttime}`);'));
  const scP = SC_PID.rootedIdsOf(RB, { procRoot: FB, since: SINCE }).map((x) => x.pid);
  ok(scP.includes(B(2)) && scP.includes(B(3)), 'RED CONTROL (the record judged by its pid alone, its start and boot unread): the reused number and the record of another boot PLACE their processes (they would be signalled)', scP);
  const SC_LINK = await scCopy('birth-through-link', SCSRC.replace(SC_IN, "      try { b = JSON.parse(String(read(f, 'utf8'))); } catch { b = null; }"));
  const scL = SC_LINK.rootedIdsOf(RB, { procRoot: FB, since: SINCE }).map((x) => x.pid);
  ok(scL.includes(B(6)), 'RED CONTROL (a record read through a link out of the root): the process a record OUTSIDE the root names is placed', scL);
  // r8265 (1): THE TIE BEFORE THE READ — the record behind the link is never even opened; RED the tie after the read (7b37c8674's order)
  const linkRead = (seen) => seen.filter((f) => f === path.join(RB, 'd6', 'state', 'agentd.birth') || f.startsWith(path.join(OUT, 'b6') + path.sep)).length;
  const SC_AFTER = await scCopy('birth-read-before-tie', SCSRC.replace(SC_IN, "      try { b = JSON.parse(String(read(f, 'utf8'))); } catch { b = null; } if (b && !insideRoot(f, rr)) b = null;"));
  const countedA = [], creadA = (f, ...a) => { countedA.push(String(f)); return fs.readFileSync(f, ...a); };
  const scA = SC_AFTER.rootedIdsOf(RB, { procRoot: FB, since: SINCE, read: creadA }).map((x) => x.pid);
  ok(linkRead(counted) === 0 && linkRead(countedA) >= 1 && !scA.includes(B(6)), `r8265 (1): the state folder that is a link out of the root is never opened (its record read ${linkRead(counted)} time(s)) — RED CONTROL (the tie after the read, 7b37c8674's order): it is opened (${linkRead(countedA)} time(s)), though it still names nothing`, { cure: linkRead(counted), red: linkRead(countedA) });
  // r8265 (2): A RECORD WITHOUT ITS BOOT NAMES NOTHING (B8 is left above); RED its boot not required (7b37c8674's form)
  const SC_NOBOOT = await scCopy('birth-no-boot', SCSRC.replace(SC_BOOT, '      if (Number(b && b.pid) > 1 && st > 0) {').replace(SC_SAME, '        if (cur && Number(cur.starttime) === st && !(b.boot && cur.bootId && String(b.boot) !== String(cur.bootId))) out.add(`${Number(b.pid)}:${st}`);'));
  const scB = SC_NOBOOT.rootedIdsOf(RB, { procRoot: FB, since: SINCE }).map((x) => x.pid);
  ok(scB.includes(B(8)), 'RED CONTROL (r8265 (2), the record\'s boot not required — 7b37c8674\'s form): the record without its boot PLACES its process', scB);
  // A DAEMON THAT HAS ENDED AND IS NOT COLLECTED YET (a zombie: its start and its name still read, its folder gone) is nobody's: endDaemonsAndWait counts it gone, and the next root's pass then said of this run's own
  // daemon that it was a stranger's (test-restore-liveness r10939 (a), red on a busy machine, where its collector comes late). A real one: a child of that name whose parent never asks for it
  const self = fs.readFileSync('/proc/self/stat', 'latin1'), SINCE_ME = Number(self.slice(self.lastIndexOf(')') + 2).split(' ')[19]) - 2, holder = spawn('sh', ['-c', '(printf vibespace-devic > /proc/self/comm; read x) <&3 & echo $!; exec sleep 30'], { stdio: ['ignore', 'pipe', 'ignore', 'pipe'] });
  const zpid = Number(await new Promise((r) => holder.stdout.once('data', (d) => r(String(d).trim())))), stateOf = () => { try { const t = fs.readFileSync(`/proc/${zpid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2)[0]; } catch { return 'gone'; } }, comesTo = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 15)); return f(); };
  const strangers = (mod) => { const left = []; mod.daemonIdsOf(RB, { since: SINCE_ME, self: 1, left }); return left.some((x) => x.pid === zpid); };   // (self 1: of no lineage of ours, as one that was started detached)
  const SC_ZOMBIE = await scCopy('zombie-a-daemon', SCSRC.replace("    if (state === 'Z') continue;", "    if (state === '-') continue;"));
  await comesTo(() => fs.readFileSync(`/proc/${zpid}/comm`, 'utf8').startsWith('vibespace-devic')); const lives = [stateOf() !== 'Z', strangers({ daemonIdsOf })]; holder.stdio[3].end('\n'); await comesTo(() => stateOf() === 'Z'); const ended = [stateOf(), strangers({ daemonIdsOf }), strangers(SC_ZOMBIE)]; holder.kill('SIGKILL');
  ok(SCSRC.includes("    if (state === 'Z') continue;") && lives.join() === 'true,true' && ended.join() === 'Z,false,true', 'a daemon that lives and is nobody\'s here is handed back to be said; one that has ended and is not collected yet is not. RED: without that line it is said to be a stranger\'s', { lives, ended });
}

// ── ⑫d r7726 (THE HUB's KIN): the hub's end orphans its detached children — their parent is gone before the listing, so lineage finds
// nothing. endHub RECORDS them while the hub lives (pid:start, stat files only), and the listing after counts a recorded identity as
// the run's: a fact the run itself holds, never a time compared across processes
{
  console.log('⑫d r7726: the hub\'s children, recorded while it lives, are the run\'s after its end (a fact the run holds)');
  const FK = scratchDir('hb-kin'), fk = fakeIn(FK), RK = HB.mintRoot('hb-kin'), HOMEK = path.join(RK, 'h');
  fs.mkdirSync(path.join(FK, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(FK, 'sys', 'kernel', 'random', 'boot_id'), 'b00710');
  fk(9009201, { starttime: 1000, ppid: 1, cwd: OUT, env: { HOME: HOMEK }, argv: ['node', 'server.js'] });   // the stand-in HUB, detached (no lineage to this run)
  fk(9009202, { starttime: 1001, ppid: 9009201, cwd: OUT, env: { HOME: HOMEK }, argv: ['x'] });              // its child
  fk(9009203, { starttime: 1002, ppid: 1, cwd: OUT, env: { HOME: HOMEK }, argv: ['x'] });                 // a stranger born since (no lineage to the hub)
  const orphan = () => { fs.rmSync(path.join(FK, '9009201'), { recursive: true, force: true }); fs.writeFileSync(path.join(FK, '9009202', 'stat'), `9009202 (x) S 1 9009202 9009202 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 1001 0 0`); };
  HB.recordKin(RK, 9009201, FK);
  orphan();   // the hub ends: its child's parent is gone
  const { out: kSel, seen: kSeen } = readsOf(() => HB.rootedProcesses(RK, { procRoot: FK, since: 900 }));
  ok(kSel.map((x) => `${x.pid}:${x.via}`).join() === '9009202:home' && envReads(kSeen).join() === '9009202', 'the hub\'s orphaned child is selected by its RECORD (and only then opened); the stranger born since is never opened', { sel: kSel, env: envReads(kSeen) });
  fk(9009201, { starttime: 1000, ppid: 1, cwd: OUT, env: { HOME: HOMEK }, argv: ['node', 'server.js'] }); fs.writeFileSync(path.join(FK, '9009202', 'stat'), `9009202 (x) S 9009201 9009202 9009202 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 1001 0 0`);
  const HB_NOKIN = await mutant('kin-off', patch(" || kin.has(`${pid}:${st0}`)", ''));
  HB_NOKIN.recordKin(RK, 9009201, FK);
  orphan();
  const { out: kSelR, seen: kSeenR } = readsOf(() => HB_NOKIN.rootedProcesses(RK, { procRoot: FK, since: 900 }));
  ok(!kSelR.some((x) => x.pid === 9009202) && !envReads(kSeenR).includes(9009202), 'RED CONTROL (the record unread): the orphaned child is lost to the run — never opened, never selected (it would be left behind)', { sel: kSelR, env: envReads(kSeenR) });
}
// ── 主开发 r9166 (B): A «NEAR» PROCESS IS SAID «LEFT ALONE» ONLY IF IT STILL STANDS after the graced end's wait — REAL stand-ins (the
// crashpad measure: Chrome's handlers leave by themselves within milliseconds of their Chrome, and the end's listing in that instant
// said them as left). The scene: a process of the run's own (a child of this suite, its HOME in the root) that obeys SIGTERM 900 ms
// late gives the graced end its wait; stand-in A (its argv in the root, orphaned at its start: no lineage to the run) leaves
// INSIDE that wait (主开发 r14759: on a fact the leg controls, below — never its own clock); stand-in B stands past it. RED: the release's form (reread: false) says A. Scratch's own
// end is read the same way in test-scratch-reaper (§57d rule nine: a suite on the boot helper calls no old rooted end)
{
  const stat9166 = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); const f = s.slice(s.lastIndexOf(')') + 2).split(' '); return { ppid: Number(f[1]), starttime: f[19] }; } catch { return null; } };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  // a node that writes its pid beside its name, then lives `ms`; its parent shell exits at once (no lineage to this suite)
  const orphan = (root, name, ms) => spawnSync('sh', ['-c', '"$0" -e "require(\'fs\').writeFileSync(process.argv[1] + \'.pid\', String(process.pid)); setTimeout(() => { }, Number(process.argv[2]))" "$1" "$2" >/dev/null 2>&1 & exit 0', process.execPath, path.join(root, name), String(ms)], { stdio: 'ignore' });
  // 主开发 r14759 (the train's hosted run at 8460bee9f: first try red, A still stood — its leave was a WALL CLOCK, 400 ms from its own
  // start, inside a graced wait of 900 ms the run's own child made; nothing waited for A to be gone before the end read): A's LEAVE IS
  // A FACT the leg controls. Stand-in A leaves the moment its leave file stands; the run's own child, at the graced end's SIGTERM, writes
  // that file and does not exit until A is GONE BY ITS IDENTITY (its pid and start, taken at A's start — as the house's ends by
  // identity; never a walk of the process table), then says what it saw in a file; only then does it exit and the graced wait end.
  // Past OWN_BOUND_MS (inside the graced end's GRACE_MS, so the child always exits before its hard end) it says «stood»: NOT FORMED
  const OWN_BOUND_MS = 1500;
  const ownJs = `const fs = require('fs'), a = Number(process.env.NEAR_A), st = process.env.NEAR_A_START;
const standing = () => { try { const s = fs.readFileSync('/proc/' + a + '/stat', 'latin1'); return s.slice(s.lastIndexOf(')') + 2).split(' ')[19] === st; } catch { return false; } };
process.on('SIGTERM', () => { fs.writeFileSync(process.env.NEAR_LEAVE, ''); const t0 = Date.now(); const iv = setInterval(() => { const gone = !standing(); if (gone || Date.now() - t0 > ${OWN_BOUND_MS}) { clearInterval(iv); fs.writeFileSync(process.env.NEAR_SEEN, gone ? 'gone ' + (Date.now() - t0) + ' ms' : 'stood'); process.exit(0); } }, 5); });
fs.writeFileSync(process.env.NEAR_READY, '');   // its SIGTERM handler stands: the scene may end it now
setInterval(() => { }, 1000);`;
  // stand-in A: a node that writes its pid beside its name and leaves the moment its leave file stands, or at `bound` ms (never left behind)
  const orphanA = (root, name, bound) => spawnSync('sh', ['-c', '"$0" -e "const fs = require(\'fs\'); fs.writeFileSync(process.argv[1] + \'.pid\', String(process.pid)); setInterval(() => { if (fs.existsSync(process.argv[1] + \'.leave\')) process.exit(0); }, 5); setTimeout(() => process.exit(0), Number(process.argv[2]))" "$1" "$2" >/dev/null 2>&1 & exit 0', process.execPath, path.join(root, name), String(bound)], { stdio: 'ignore' });
  const scene = async (root) => {
    fs.mkdirSync(path.join(root, 'h'), { recursive: true });
    orphanA(root, 'near-a', 20000); orphan(root, 'near-b', 8000);
    let a = null, b = null;
    for (let i = 0; i < 200 && !(a && b); i++) { await nap(10); try { a = a || Number(fs.readFileSync(path.join(root, 'near-a.pid'), 'utf8')) || null; } catch { } try { b = b || Number(fs.readFileSync(path.join(root, 'near-b.pid'), 'utf8')) || null; } catch { } }
    const ida = a ? stat9166(a) : null;   // A's identity, taken at its start
    const own = spawn(process.execPath, ['-e', ownJs], { env: { ...process.env, HOME: path.join(root, 'h'), NEAR_A: String(a || 0), NEAR_A_START: ida ? String(ida.starttime) : '', NEAR_LEAVE: path.join(root, 'near-a.leave'), NEAR_SEEN: path.join(root, 'near-a.seen'), NEAR_READY: path.join(root, 'near-own.ready') }, stdio: 'ignore' });
    // r14759's gate (both zones NOT FORMED, the child wrote nothing): a process that EXISTS has not yet installed its SIGTERM handler —
    // the graced end's signal then ends it by default. The scene waits for the child's own READY file (bounded), never for its pid alone
    let ready = false;
    for (let i = 0; i < 300 && !ready; i++) { await nap(10); ready = fs.existsSync(path.join(root, 'near-own.ready')); }
    const seen = () => { try { return fs.readFileSync(path.join(root, 'near-a.seen'), 'utf8'); } catch { return null; } };
    return { own, a, b, ida, idb: b ? stat9166(b) : null, seen, ready };
  };
  // NOT FORMED by name: A never left inside the graced end's wait (the run's own child saw it stand, or wrote nothing)
  const unformed = (sc) => { if (!sc.ready) return 'the run\'s own child never said its SIGTERM handler stood (no READY file in 3 s): the graced end would have ended it by default'; const f = sc.seen(); return f && f.startsWith('gone') ? null : `stand-in A did not leave inside the graced end's wait — the run's own child read ${f === null ? 'nothing (it never wrote what it saw)' : `«${f}»`}`; };
  const endB = (s) => { if (s.b && s.idb) { try { HB.endGraced([{ pid: s.b, starttime: Number(s.idb.starttime) }], { graceMs: 500 }); } catch { } } };
  const names = (said, pid) => said.some((l) => l.includes(`left pid ${pid} `));
  // hub-boot's end
  const RN = HB.mintRoot('hb-near'), s1 = await scene(RN);
  const { out: e1, said: l1 } = saidDuring(() => HB.endRooted(RN));
  const nf1 = unformed(s1);
  if (nf1) ok(false, `r9166 (B) SCENE NOT FORMED (主开发 r14759): ${nf1} — the judgment is not read on it`, { a: s1.a, ida: s1.ida, said: l1, left: e1.left });
  else ok(!!s1.ida && !!s1.idb && !names(l1, s1.a) && !e1.left.some((x) => x.pid === s1.a) && names(l1, s1.b) && e1.left.some((x) => x.pid === s1.b) && !stat9166(s1.a),
    'r9166 (B), hub-boot: a near process that left during the graced end\'s wait gets no «left alone» line and is not counted; one that stands past it is said and counted', { a: s1.a, b: s1.b, seen: s1.seen(), said: l1, left: e1.left });
  endB(s1);
  if (!REDS) console.log('  r9166 (B) RED CONTROL (the release\'s form — reread: false): run by the heavy twin test-hub-boot-reds (B-7e49)');
  if (REDS) {
  const RR = HB.mintRoot('hb-near-red'), s2 = await scene(RR);
  const { out: e2, said: l2 } = saidDuring(() => HB.endRooted(RR, { reread: false }));
  const nf2 = unformed(s2);   // r14759: the red control reads the same scene, formed the same way
  if (nf2) ok(false, `r9166 (B) RED CONTROL's SCENE NOT FORMED (主开发 r14759): ${nf2} — the red is not read on it`, { a: s2.a, ida: s2.ida, said: l2, left: e2.left });
  else ok(!!s2.ida && names(l2, s2.a) && e2.left.some((x) => x.pid === s2.a),
    'RED CONTROL (hub-boot, the release\'s form — reread: false): the same stand-in, gone during the wait, is said «left alone» and counted', { a: s2.a, said: l2, left: e2.left });
  endB(s2);
  }
}
// ── ⑬ THE ONE SCRUB AT THE STARTER (B-1279, 主开发 r9627 / r9629, lane bl-ci: this leg granted with the starter's one change) ──────
lap('⑬');
console.log('⑬ the starter hands the hub the caller\'s env through the one scrub, with a temp and a runtime folder of the root\'s own');
{
  const reqS = createRequire(import.meta.url);
  const SP = reqS('../src/sock-path.js'), { TMP_ROOTS: TR, FIXTURE_CWD_PREFIX: FP } = reqS('../src/fixture-guard.js');
  // the folders' lengths against the bound a socket under them must keep (the kernel's sun_path, its NUL included)
  const longestRoot = path.join(TR[0], `${FP}${'x'.repeat(40)}-h${'X'.repeat(6)}`), bound = SP.maxBytes('linux');
  const longTmp = SP.utf8Bytes(path.join(longestRoot, 'tmp')), longXr = SP.utf8Bytes(path.join(longestRoot, 'xr'));
  const rung = SP.utf8Bytes(path.join(longestRoot, 'xr', 'vibespace', `d-${SP.rootHash(longestRoot)}.sock`));
  console.log(`  · the longest temp folder a hub now gets: ${longTmp} bytes, the longest runtime folder: ${longXr} bytes (a root's name at its 40-character bound); a socket under either keeps ${bound} bytes with its NUL — ${bound - longTmp} / ${bound - longXr} bytes left for its own name; the agent daemon's runtime rung under the longest runtime folder: ${rung} bytes`);
  // r10000 (4): the longest socket the PRODUCT makes under the hub's temp folder — ssh's control socket, <tmp>/vs-cm-<uid>/<the 40-hex
  // %C>-j<8 hex> (src/hosts.js: its jump form, the longest) plus ssh's listener suffix (a dot and 16 characters while it binds) — printed
  // with the longest root name it still fits under: past that, A KNOWN LIMIT the line names (the control socket cannot be made there; what ssh
  // then does is U4's to read). The bound is sock-path's maxBytes, the USABLE bytes with the NUL apart, and a path fits when it is at
  // most that (its own socketPathFits); the figure depends on the uid's digits
  const HOSTS_SRC = fs.readFileSync(path.join(REPO, 'src', 'hosts.js'), 'utf8'), uid = String(process.getuid ? process.getuid() : 'u');
  const cmBytes = (rootName) => SP.utf8Bytes(path.join(TR[0], `${FP}${rootName}-h${'X'.repeat(6)}`, 'tmp', `vs-cm-${uid}`, `${'f'.repeat(40)}-j${'f'.repeat(8)}`)) + 17;
  let fitsUpTo = -1; for (let n = 0; n <= 40; n++) if (cmBytes('x'.repeat(n)) <= bound) fitsUpTo = n;
  console.log(`  · the product's longest socket under the temp folder (ssh's control socket, its jump form and listener suffix): ${cmBytes('x'.repeat(40))} bytes at a root's 40-character name, ${cmBytes('hub')} at «hub»; it fits under a root name of up to ${fitsUpTo} characters — past that a known limit (the bound is ${bound} usable bytes, the NUL apart; the figure is for a uid of ${uid.length} digit(s))`);
  ok(HOSTS_SRC.includes("path.join(os.tmpdir(), `vs-cm-${process.getuid ? process.getuid() : 'u'}`)") && /`%C-j\$\{crypto\.createHash\('sha1'\)[^`]*\.slice\(0, 8\)\}`/.test(HOSTS_SRC),
    'the printed socket is the product\'s own: src/hosts.js still names its control folder vs-cm-<uid> under the temp folder and its jump form %C-j<8 hex>', { uid });
  ok(longTmp < bound && longXr < bound && rung <= bound, `the two folders are named short (<root>/tmp, <root>/xr): at the longest root, ${longTmp} and ${longXr} bytes, the daemon's runtime rung ${rung} bytes — each under the bound of ${bound}`, { longTmp, longXr, rung, bound });
  const ENV_STANDIN = "require('fs').writeFileSync(process.env.HB_ENV_OUT, JSON.stringify(process.env)); require('http').createServer((q, s) => s.end('{}')).listen(Number(process.env.PORT), '127.0.0.1', () => console.log('  VibeSpace vstand-in running at http://localhost:' + process.env.PORT)); setInterval(() => { if (!require('fs').existsSync(process.env.HB_ROOT)) process.exit(0); }, 200);\n";
  // INHERITED session names, planted on this process as a session would hand them, then handed on unchanged; ONE name the caller SETS
  const saved = Object.fromEntries(['DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY'].map((k) => [k, process.env[k]]));
  process.env.DISPLAY = ':9071'; process.env.DBUS_SESSION_BUS_ADDRESS = `unix:path=${path.join(OUT, 'no-bus')}`;
  const SET_XAUTH = path.join(OUT, 'xauth-the-suite-sets');
  const sceneOf = async (H, name, extra = {}) => {
    const root = H.mintRoot(name); for (const d of ['t', 'home']) fs.mkdirSync(path.join(root, d), { recursive: true });
    fs.writeFileSync(path.join(root, 't', 'server.js'), ENV_STANDIN);
    const out = path.join(OUT, `${name}-env.json`);
    const env = { ...envFor(root, name), DISPLAY: process.env.DISPLAY, DBUS_SESSION_BUS_ADDRESS: process.env.DBUS_SESSION_BUS_ADDRESS, ...(process.env.TMPDIR ? { TMPDIR: process.env.TMPDIR } : {}), XAUTHORITY: SET_XAUTH, HB_ENV_OUT: out, ...extra(root) };
    const hub = H.startHub({ root, tree: path.join(root, 't'), port: await freePortOf(), env });
    const ready = await hub.ready({ ms: 30000 });
    let got = null; try { got = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { got = null; }
    const mode = (d) => { try { return (fs.statSync(d).mode & 0o777).toString(8); } catch { return null; } };
    hub.stop();
    return { root, ready, got, hubTmp: hub.tmp, tmpMode: mode(path.join(root, 'tmp')), xrMode: mode(path.join(root, 'xr')), xrMade: fs.existsSync(path.join(root, 'xr')) };
  };
  try {
    const s = await sceneOf(HB, 'hb-scrub', () => ({}));
    const g = s.got || {};
    console.log(`  · the hub read: DISPLAY ${JSON.stringify(g.DISPLAY)}, DBUS_SESSION_BUS_ADDRESS ${JSON.stringify(g.DBUS_SESSION_BUS_ADDRESS)}, XAUTHORITY ${JSON.stringify(g.XAUTHORITY)}, TMPDIR ${JSON.stringify(g.TMPDIR)}, XDG_RUNTIME_DIR ${JSON.stringify(g.XDG_RUNTIME_DIR)}`);
    ok(s.ready && !!s.got && g.DISPLAY === undefined && g.DBUS_SESSION_BUS_ADDRESS === undefined,
      'an INHERITED session name (equal to this process\'s own: the display, the bus) never reaches the hub', g);
    ok(g.XAUTHORITY === SET_XAUTH, 'a name the caller SET (its value differs from this process\'s own) stands at the hub as set', { XAUTHORITY: g.XAUTHORITY });
    ok(g.TMPDIR === path.join(s.root, 'tmp') && g.XDG_RUNTIME_DIR === path.join(s.root, 'xr') && s.tmpMode === '700' && s.xrMode === '700',
      'the hub\'s temp and runtime folders are the root\'s own — <root>/tmp and <root>/xr, 0700 — never the run\'s (they go with the root)', { TMPDIR: g.TMPDIR, XDG_RUNTIME_DIR: g.XDG_RUNTIME_DIR, tmpMode: s.tmpMode, xrMode: s.xrMode });
    ok(s.hubTmp === g.TMPDIR && s.hubTmp === path.join(s.root, 'tmp'),
      'the hub object SAYS the temp folder the starter handed it (hub.tmp = <root>/tmp, the TMPDIR the hub read): a reader of the hub\'s temp places asks it (主开发 r9859), never its own os.tmpdir()', { hubTmp: s.hubTmp, TMPDIR: g.TMPDIR });
    const own = await sceneOf(HB, 'hb-scrub-own', (root) => { const x = path.join(root, 'home', 'run'); fs.mkdirSync(x, { recursive: true, mode: 0o700 }); return { XDG_RUNTIME_DIR: x }; });
    ok(own.ready && !!own.got && own.got.XDG_RUNTIME_DIR === path.join(own.root, 'home', 'run') && !own.xrMade,
      'a runtime folder the caller names under its root stands as named — the starter makes no <root>/xr for it (the three suites that hand one)', { XDG_RUNTIME_DIR: own.got && own.got.XDG_RUNTIME_DIR, xrMade: own.xrMade });
    // RED: the release's starter, on a copy — the caller's env as it is
    const TMPLINE = HB_SRC.split('\n').find((l) => l.startsWith('    tmp: hubEnv.TMPDIR || null,')) || '', noTmp = (src) => { if (!TMPLINE) throw new Error('control patch no longer applies: the hub object\'s tmp line'); return src.replace(TMPLINE + '\n', ''); };
    const REL = await mutant('scrub-release', noTmp(patch('env: { ...hubEnv, HOST: hubEnv.HOST || HUB_HOST,', 'env: { ...env, HOST: env.HOST || HUB_HOST,')));   // stale-pins: kept — the release's spawn planted back as the red control
    const r = await sceneOf(REL, 'hb-scrub-red', () => ({}));
    ok(r.ready && !!r.got && r.got.DISPLAY === ':9071' && r.got.TMPDIR !== path.join(r.root, 'tmp') && r.hubTmp === undefined,
      `RED CONTROL (the release's starter on a copy): the inherited display reaches the hub (DISPLAY ${JSON.stringify(r.got && r.got.DISPLAY)}) and its TMPDIR is not the root's own — the legs above go red on it`, r.got && { DISPLAY: r.got.DISPLAY, TMPDIR: r.got.TMPDIR });
  } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}
// ── ⑭ 主开发 r9806 / r9818 (6) (B-1279): THE STARTER HANDS EVERY HUB THE RUN's OWN SHORT SOCKET FOLDER ────────────────────────────
// A hub hub-boot starts is handed VIBESPACE_BROWSER_SOCKET_BASE = the run's own folder (scripts/lib/keeper-record-ends.mjs runSocketBase:
// made at this first ask — exclusive, 0700, /tmp/vs-sk-<random>); the hub's own judge (src/server/mounts-plugins-wiring.js
// browserSocketBaseOf) honours it, and the keeper's own decision on a home too long for its names (src/socket-dir.js decideSocketRoot)
// puts its sockets under it — nothing under the machine's shared folder. RED: a copy of the starter that hands no name.
lap('⑭');
console.log('⑭ r9818: the starter hands every hub the run\'s own short socket folder');
{
  const SKS = "'use strict';\nconst http = require('http'), fs = require('fs');\n"
    + "fs.writeFileSync(process.env.HB_OUT + '/' + process.env.HB_TAG + '-env.json', JSON.stringify({ base: process.env.VIBESPACE_BROWSER_SOCKET_BASE || null }));\n"
    + "setInterval(() => { if (!fs.existsSync(process.env.HB_ROOT)) process.exit(0); }, 200);\n"
    + "http.createServer((q, s) => s.end('{}')).listen(Number(process.env.PORT), '127.0.0.1', () => console.log('  VibeSpace vstand-in running at http://localhost:' + process.env.PORT));\n";
  const KRE14 = await import('./lib/keeper-record-ends.mjs'), req14 = createRequire(import.meta.url);
  const W14 = req14('../src/server/mounts-plugins-wiring.js'), SD14 = req14('../src/socket-dir.js'), BP14 = req14('../src/browser-profiles.js');
  const sk = async (H, tag) => {
    const root = H.mintRoot('hb-' + tag); for (const d of ['t', 'home']) fs.mkdirSync(path.join(root, d), { recursive: true });
    fs.writeFileSync(path.join(root, 't', 'server.js'), SKS);
    const hub = H.startHub({ root, tree: path.join(root, 't'), port: await freePortOf(), env: envFor(root, tag) });
    const ready = await hub.ready({ ms: 30000 });
    let got = null; try { got = JSON.parse(fs.readFileSync(path.join(OUT, `${tag}-env.json`), 'utf8')); } catch { got = null; }
    hub.stop(); return { ready, got };
  };
  const g14 = await sk(HB, 'sk'), base14 = KRE14.runSocketBaseMade(), st14 = base14 ? fs.lstatSync(base14) : null;
  const judged14 = W14.browserSocketBaseOf({ VIBESPACE_BROWSER_SOCKET_BASE: (g14.got && g14.got.base) || '' });
  const decided14 = judged14.base ? SD14.decideSocketRoot({ names: BP14.KEEPER_SOCKET_NAMES, env: { HOME: path.join(OUT, 'h'.repeat(60)) }, base: judged14.base }) : null;
  ok(gateOf(g14.ready) && !!g14.got && g14.got.base === base14 && /^\/tmp\/vs-sk-[A-Za-z0-9]{6}$/.test(base14 || '') && !!st14 && st14.isDirectory() && !st14.isSymbolicLink() && (st14.mode & 0o777) === 0o700
    && judged14.base === base14 && !!decided14 && decided14.use === `${base14}/vs-ab-${process.getuid()}` && fs.existsSync(decided14.use),
    "⑭ r9818 (6): a hub the starter starts is handed the run's OWN short socket folder (made at the first ask: exclusive, 0700, /tmp/vs-sk-<random>); the hub's judge honours it, and the keeper's decision on a long home puts its sockets under it — nothing under the machine's shared folder",
    { got: g14.got, base14, judged14, decided14: decided14 && decided14.use });
  // the PICK FORM (主开发 r10047): the starter's ONE scrub already hands the run's folder (driverEnv fills the name where the caller named
  // none), so the red copy plants the name UNDEFINED at the spawn — Node's spawn drops it: a starter that hands no name at all
  const noSrc14 = anchored(HB_SRC, "PORT: String(port), VIBESPACE_BROWSER_SOCKET_BASE: hubSocketBase(hubEnv), ", "PORT: String(port), VIBESPACE_BROWSER_SOCKET_BASE: undefined, ", 'the planted starter that hands no name');
  const r14 = await sk(await mutant('no-sock', noSrc14), 'skno');
  ok(gateOf(r14.ready) && !!r14.got && r14.got.base === null && W14.browserSocketBaseOf({}).base === null,
    "⑭ RED (a copy of the starter that hands no name) — the hub is handed none, and its judge hands its keeper nothing: the machine's shared folder", r14.got);
}
// ── ⑮ 主开发 r10069 (2) (B-1279): A HUB THAT REFUSES ITS SOCKET FOLDER IS NOT READY — a red of the start, read from the hub's own line ─
// The stand-in judges the name by the PRODUCT's own code at its boot (src/server/mounts-plugins-wiring.js hubSocketBase: its judgement and
// its journal line, before the listening line, as a hub does); the caller names a folder of its own at mode 0755, which that judge
// refuses. RED: a copy of the starter without the check is ready.
lap('⑮');
console.log('⑮ r10069: a hub that refuses the socket folder it was handed is not ready');
{
  const WIRING15 = path.join(REPO, 'src/server/mounts-plugins-wiring.js');
  const SKR = "'use strict';\nconst http = require('http'), fs = require('fs');\n"
    + `require(${JSON.stringify(WIRING15)}).hubSocketBase();\n`
    + "setInterval(() => { if (!fs.existsSync(process.env.HB_ROOT)) process.exit(0); }, 200);\n"
    + "http.createServer((q, s) => s.end('{}')).listen(Number(process.env.PORT), '127.0.0.1', () => console.log('  VibeSpace vstand-in running at http://localhost:' + process.env.PORT));\n";
  const M755 = scratchDir('h5'); fs.chmodSync(M755, 0o755); process.on('exit', () => { try { fs.rmSync(M755, { recursive: true, force: true }); } catch { } });   // a SHORT name: a base has 18 signs at the most (row B-3f56), and a longer one is refused for that
  const rf = async (H, tag) => {
    const root = H.mintRoot('hb-' + tag); for (const d of ['t', 'home']) fs.mkdirSync(path.join(root, d), { recursive: true });
    fs.writeFileSync(path.join(root, 't', 'server.js'), SKR);
    const hub = H.startHub({ root, tree: path.join(root, 't'), port: await freePortOf(), env: { ...envFor(root, tag), VIBESPACE_BROWSER_SOCKET_BASE: M755 } });
    const ready = await hub.ready({ ms: 30000 }), line = HB.socketBaseRefusedLine(hub.log());
    hub.stop(); return { ready, notReady: hub.notReady, line };
  };
  const g15 = await rf(HB, 'sbref');
  ok(g15.ready === false && !!g15.line && /is not used — .*mode 755, not 0700/.test(g15.line) && /HARNESS \(主开发 r10069\): the hub REFUSED the socket folder it was handed/.test(String(g15.notReady)),
    "⑮ r10069 (2): a hub that refuses the socket folder it was handed (its own line, by the product's own judge) is NOT READY — notReady names the line: a red of the start", g15);
  const noChk15 = anchored(HB_SRC, "        if (refusedLine) { if (!hub.notReady)", "        if (false) { if (!hub.notReady)", 'the planted starter that never reads the refusal');
  const r15 = await rf(await mutant('no-refusal-check', noChk15), 'sbrefno');
  ok(gateOf(r15.ready === true) && !!r15.line,
    "⑮ RED (a copy of the starter that never reads the hub's refusal) — the same hub, its line printed, is READY: a start beside the machine's shared folder", r15);
}
lap('');
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
