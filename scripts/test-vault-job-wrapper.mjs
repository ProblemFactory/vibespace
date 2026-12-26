#!/usr/bin/env node
// test-vault-job's SLOW SCENES, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r7576): read alone at 2.369.428 the
// fast file took 10002 ms (box) and 9843 ms (UTC), on the tier's 10 s line; its never-lined profile (eba01aa62) put 4.6 s of it in ONE
// block whose slowest legs are these. Each runs the REAL data/bin/job-wrapper.js end to end and waits its scene's own quiets and ends:
//   THE MASKER FAMILY (①b to ①j of the fast file, as numbered there): a value in two pieces with a quiet between them (F10), a value whose
//   second half the job's child writes after the main ended (F11), a quiet that releases text (the settle turn), a completed line
//   certain and a view piece uncertain only unfinished, the encoded pieces, no byte of the job's own words lost, the until scan's carry
//   ending with its run (a cron's, a start by hand), the own lines' roads while a job's line is open — each with its RED copies.
//   ⑫b's TWO SLOW LEGS: a card closed through another road (its job refused by name, never waiting for ever; RED: the store's
//   listener removed) and a restart after a take-back (a new engine does not start the service on the old approval; a start asks again).
// Everything below is test-vault-job.mjs's own text, in its order, but this head, the block that runs these legs and the print of ⑫b's
// half (its title names its half). The fast
// file keeps every other scene, the in-process road pin of the own lines (r3942) and the setup these legs share (world(): its fast
// legs are this suite's fast twin of its setup, r7403); it pins that this one holds the moved scenes (§T there).
// Run: node scripts/test-vault-job-wrapper.mjs
import { landedFile } from './scratch.mjs';
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const R = (p) => require(path.join(REPO, p));
const VE = R('src/server/vault-engine.js'), VR = R('src/vault-run.js'), VJ = R('src/vault-job.js'), M = R('src/job-model.js');
const DOOR = R('src/server/vault-job-door.js'), GS = R('src/server/grants-store.js');
const { UserTodoManager } = R('src/user-todos.js');   // lane vault-job-approval: the REAL For-you store — the card is its item
const Module = require('module');
const DOOR_PATH = path.join(REPO, 'src/server/vault-job-door.js'), DOOR_SRC = fs.readFileSync(DOOR_PATH, 'utf8');
const doorOf = (src) => { if (!src) return DOOR; const m = new Module(DOOR_PATH, null); m.filename = DOOR_PATH; m.paths = Module._nodeModulePaths(path.dirname(DOOR_PATH)); m._compile(src, DOOR_PATH); return m.exports; };
const JOBS = path.join(REPO, 'src/jobs.js'), JOBS_SRC = fs.readFileSync(JOBS, 'utf8');
const WRAP_SRC = fs.readFileSync(path.join(REPO, 'data/bin/job-wrapper.js'), 'utf8');
const { JobManager } = R('src/jobs.js');
const PW = 'pw-vault-job-suite';
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const SENT = (tag) => `vjsent-${tag}-${require('crypto').randomBytes(6).toString('hex')}`;
M.SUPERVISE.backoffBaseMs = 10; M.SUPERVISE.backoffMaxMs = 40;   // ③'s six crashes inside the fast tier (the rule, not its clock)

// the spec file and every other file THIS process writes through fs (the engine is in-process): caught as it is written
const written = [];
const realWrite = fs.writeFileSync;
fs.writeFileSync = function (f, data, ...rest) { try { written.push(Buffer.isBuffer(data) ? data.toString('latin1') : String(data)); } catch { } return realWrite.call(this, f, data, ...rest); };

const PROG = `const fs = require('fs'), path = require('path');
const out = process.argv[2], fd = Number(process.env.TOK_FD);
let v = '', again = '';
try { v = fs.readFileSync(fd, 'utf8'); } catch (e) { v = 'ERR:' + e.code; }
try { again = fs.readFileSync(fd, 'utf8'); } catch (e) { again = 'ERR:' + e.code; }
let fd3 = ''; try { fd3 = fs.readlinkSync('/proc/self/fd/3'); } catch { fd3 = ''; } // node keeps its own fds (eventpoll …) — a SOCKET at 3 is the hub's channel
const gotF = path.join(out, 'got-' + process.pid + '.json');   // int374 (B-b1f5): written whole, then renamed in — the suite polls this dir
fs.writeFileSync(gotF + '.tmp', JSON.stringify({ v, again, fd3, pid: process.pid })); fs.renameSync(gotF + '.tmp', gotF);
if (process.env.PIPES) {   // 主开发 r2773 (1): a value across the two pipes — split between them (a, b), or whole on one with the other's bytes between its pieces (c, d)
  const h = Math.floor(v.length / 2), nl = String.fromCharCode(10), still = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), k = process.env.PIPES;
  const steps = { a: [[1, 'a1 ' + v.slice(0, h)], [2, v.slice(h) + ' a2' + nl]], b: [[2, 'b1 ' + v.slice(0, h)], [1, v.slice(h) + ' b2' + nl]],
    c: [[1, 'c1 ' + v.slice(0, h)], [2, '[the other pipe]' + nl], [1, v.slice(h) + ' c2' + nl]], d: [[2, 'd1 ' + v.slice(0, h)], [1, '[the other pipe]' + nl], [2, v.slice(h) + ' d2' + nl]],
    // round w3aprsv38 (a): a QUIET (900 ms, past the 400 ms settle) between the value's halves — on one pipe (e); with the other pipe's
    // line written during that quiet (f); the value split between the pipes across the quiet (g)
    e: [[1, 'e1 ' + v.slice(0, h), 900], [1, v.slice(h) + ' e2' + nl]], f: [[1, 'f1 ' + v.slice(0, h), 900], [2, '[the other pipe]' + nl, 900], [1, v.slice(h) + ' f2' + nl]],
    g: [[1, 'g1 ' + v.slice(0, h), 900], [2, v.slice(h) + ' g2' + nl]] }[k];
  // r3732: PIPES_END_NOW — the job ends right after its last word (no still after it), INSIDE the masker's quiet: the drain's scan
  // then meets a masker that still holds (the window a hosted runner's load opened, placed)
  const endNow = !!process.env.PIPES_END_NOW;
  // r3942 (5): PIPES_LAST_CHILD — the LAST piece is a CHILD's of the job's group, written when the end's drain signals the group: after
  // that drain's scan said its notice (the scan is read before the group's signal) — a PLACED order, never a race of the pipes
  const lastChild = !!process.env.PIPES_LAST_CHILD;
  if (lastChild) {
    const [lp, ls] = steps.pop(), lf = path.join(out, 'last-' + process.pid), ready = lf + '-ready';
    fs.writeFileSync(lf, ls);
    const src = 'const fs = require("fs"); const s = fs.readFileSync(process.argv[2], "utf8"); const say = () => { try { fs.writeSync(Number(process.argv[1]), s); } catch { } process.exit(0); }; process.on("SIGTERM", say); fs.writeFileSync(process.argv[3], "1"); setTimeout(say, 4000);';
    require('child_process').spawn(process.execPath, ['-e', src, String(lp), lf, ready], { stdio: ['ignore', 'inherit', 'inherit'] });
    for (let i = 0; i < 500 && !fs.existsSync(ready); i++) still(10);
  }
  steps.forEach(([p, s, ms], i) => { fs.writeSync(p, s); if (!((endNow || lastChild) && i === steps.length - 1)) still(ms || 150); });
  if (!endNow && !lastChild) still(700);
  process.exit(0);
}
if (process.env.QUIETSPLIT) {   // round wtlm3ig4w: a marker written in TWO pieces of one line with a quiet between them (the until scan's carry)
  process.stdout.write(process.env.QUIETSPLIT);
  for (let i = 0; i < 600 && !fs.existsSync(path.join(out, 'more')); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
  process.stdout.write(process.env.QUIETREST + String.fromCharCode(10));
  for (let i = 0; i < 600 && !fs.existsSync(path.join(out, 'release')); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
  process.exit(0);
}
if (process.env.ROADS) {   // r4321: while the job's line stands OPEN (a value's first half held by its masker), ONE own line comes by a road — (a) the wrapper's own road (a stop's line: the job hears the stop, the leg's go writes the rest), (b) the engine's run log line, (c) the notice of a failed mask (a chunk the leg's copy fails on) — then the job's line goes on
  const k = process.env.ROADS, h = Math.floor(v.length / 2), nl = String.fromCharCode(10), still = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), hold = (f) => { for (let i = 0; i < 800 && !fs.existsSync(path.join(out, f)); i++) still(15); };
  const rest = () => { fs.writeSync(1, v.slice(h) + ' ' + k + '2' + nl); still(300); process.exit(0); };
  if (k === 'a') process.on('SIGTERM', () => fs.writeFileSync(path.join(out, 'roads-sig-a'), '1'));   // (a): the stop's signal is HEARD — its handler marks it
  fs.writeSync(1, k + '1 ' + v.slice(0, h));   // the line OPEN: the value's first half (its masker holds it)
  fs.writeFileSync(path.join(out, 'roads-open-' + k), '1');
  if (k === 'a') {   // the loop stays alive for the handler; the leg's go comes after its mark
    const iv = setInterval(() => { if (fs.existsSync(path.join(out, 'roads-go-a'))) { clearInterval(iv); rest(); } }, 15);
    return;   // (a CommonJS program: its top level ends here, the interval keeps it alive — never a fall-through into the modes below)
  }
  hold('roads-go-' + k);   // the leg's go — (b): after its placed line stands in the log; (c): it starts the chunk the copy fails on
  if (k === 'c') { fs.writeSync(1, 'MASK-FAILS-HERE'); still(150); }
  rest();
}
if (process.env.CRONMARK) {   // round w3aprsv38's MUST (r2890 / r3108): a task's two runs (a cron's fires, or a start by hand) — run 1 prints its marker on an UNTERMINATED line; run 2 works first (a first line longer than run 1's log), its marker only when the leg says. Its files are its marker's
  const nl = String.fromCharCode(10), mk = process.env.CRONMARK, cnt = path.join(out, 'runs-' + mk), hold = (f) => { for (let i = 0; i < 600 && !fs.existsSync(path.join(out, f + '-' + mk)); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15); };
  let n = 0; try { n = Number(fs.readFileSync(cnt, 'utf8')) || 0; } catch { n = 0; }
  fs.writeFileSync(cnt, String(n + 1));
  if (n === 0) { process.stdout.write('run one ' + mk); hold('go1'); process.exit(0); }
  process.stdout.write('run two working ' + 'x'.repeat(200) + nl); hold('mark2'); process.stdout.write(mk + nl); hold('go2'); process.exit(0);
}
if (process.env.QUIETLINE) {   // r2600's MUST: ONE short line (a service's «listening on …», a task's until-marker), then a quiet — round wtlm3ig4w: unterminated (QUIETNL=0), or ending in the value's own first character (QUIETHEAD)
  process.stdout.write(process.env.QUIETLINE + (process.env.QUIETHEAD ? v[0] : '') + (process.env.QUIETNL === '0' ? '' : String.fromCharCode(10)));
  for (let i = 0; i < 600 && !fs.existsSync(path.join(out, 'release')); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
  process.exit(0);
}
if (process.env.CHILDHALF) {   // F11 (stage L3, 主开发 r2552): the main writes a long lead and the value's first half and ENDS 100 ms later; a child of its group writes the second half when the end's drain signals it
  const half = Math.floor(v.length / 2), h2 = path.join(out, 'half2'), ready = path.join(out, 'child-ready');
  fs.writeFileSync(h2, v.slice(half));
  const src = 'const fs = require("fs"); const h = fs.readFileSync(process.argv[1], "utf8"); const say = () => { fs.writeSync(1, h + " rest" + String.fromCharCode(10) + "y".repeat(4000) + String.fromCharCode(10)); process.exit(0); }; process.on("SIGTERM", say); fs.writeFileSync(process.argv[2], "1"); setTimeout(say, 4000);';
  require('child_process').spawn(process.execPath, ['-e', src, h2, ready], { stdio: ['ignore', 'inherit', 'inherit'] });
  for (let i = 0; i < 500 && !fs.existsSync(ready); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
  process.stdout.write('lead ' + 'x'.repeat(4000) + ' ' + v.slice(0, half));
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  process.exit(0);
}
if (process.env.PIECES) {   // F10 (stage L3, 主开发 r2524): a long lead, then the value in TWO pieces — the leg holds the quiet between them
  const sp = process.env.PIECES === 'b64' ? Buffer.from(v).toString('base64') : v;   // round wtlm3ig4w: an ENCODED spelling split by the quiet too
  const half = Math.floor(sp.length / 2) + (process.env.PIECES === 'b64' ? 1 : 0), waitFor = (f) => { for (let i = 0; i < 600 && !fs.existsSync(path.join(out, f)); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15); };
  process.stdout.write('lead ' + 'x'.repeat(4000) + ' ' + sp.slice(0, half));
  waitFor('piece2');
  process.stdout.write(sp.slice(half) + ' rest\\n' + 'y'.repeat(4000) + '\\nbegins ' + sp.slice(0, half));   // a window's worth after it (the masker reads a window at a time); at the pipe's end, a text that only BEGINS like it
  waitFor('release');
  process.exit(0);
}
console.log('plain ' + v); console.log('b64 ' + Buffer.from(v).toString('base64')); console.log('hex ' + Buffer.from(v).toString('hex'));
console.log('url ' + encodeURIComponent(v)); console.error('err ' + v);
for (let i = 0; i < 200 && !fs.existsSync(path.join(out, 'release')); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
process.exit(Number(process.env.EXIT_CODE || 0));
`;
const jmOf = (src) => { if (!src) return JobManager; const m = new Module(JOBS, null); m.filename = JOBS; m.paths = Module._nodeModulePaths(path.dirname(JOBS)); m._compile(src, JOBS); return m.exports.JobManager; };
const swap = (src, from, to) => { const n = src.split(from).length - 1; if (n !== 1) throw new Error(`mutant anchor ×${n}: ${from.slice(0, 60)}`); return src.replace(from, to); };

// round 2 (the acceptance: ~15 roots per run left in /tmp, a tmpfs whose INODES ran out once): every root is ours to remove
const ROOTS = new Set(), PREFIX = `vs-vjob-${process.pid}-`;
const ours = () => { try { return fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(PREFIX)).map((n) => path.join(os.tmpdir(), n)); } catch { return []; } };   // the review: counted in the tmp dir, never only in the set
const sweepRoots = () => { for (const r of new Set([...ROOTS, ...ours()])) { try { fs.rmSync(r, { recursive: true, force: true }); } catch { } } return ours().length; };
process.on('exit', () => { sweepRoots(); });
const LANDED_MS = 30000;   // 主开发 r7550: a leg that reads a LANDED card's facts waits this long for the read (a quiet machine lands it in ms)
async function world(tag, { jobs = null, wrap = WRAP_SRC, masker = true, dataDir = null, vault = null, doorSrc = null, grants: grants0 = null, held = false, srcMut = null, factsMs = null } = {}) {
  const root = dataDir ? path.dirname(dataDir) : fs.mkdtempSync(path.join(os.tmpdir(), `${PREFIX}${tag}-`));
  ROOTS.add(root);
  const dd = dataDir || path.join(root, 'data');
  if (!dataDir) {
    if (masker && !srcMut) fs.symlinkSync(path.join(REPO, 'src'), path.join(root, 'src'));
    if (masker && srcMut) {   // the src the wrapper finds beside it: the repo's, entry by entry, but the named modules as their copies
      fs.mkdirSync(path.join(root, 'src'));
      for (const n of fs.readdirSync(path.join(REPO, 'src'))) { if (srcMut[n] != null) fs.writeFileSync(path.join(root, 'src', n), srcMut[n]); else fs.symlinkSync(path.join(REPO, 'src', n), path.join(root, 'src', n)); }
    }
    fs.mkdirSync(path.join(dd, 'bin'), { recursive: true }); fs.mkdirSync(path.join(root, 'out'));
    fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), wrap); fs.writeFileSync(path.join(root, 'prog.js'), PROG);
  }
  const v = vault || VE.create({ dataDir: dd, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, register: false });
  if (!vault) await v.setup(PW);
  const grants = grants0 || GS.create({ memory: true });
  if (held) fs.mkdirSync(path.join(dd, 'user-todos.json'));   // B-44f3: a READ that fails (EISDIR) — For you HELD unread; the leg lifts it itself
  const todos = new UserTodoManager({ dataDir: dd, expirySweepMs: 0, ...(held ? { unreadRetry: { firstMs: 60e3, maxMs: 60e3 } } : {}) });   // lane vault-job-approval: a wait for approval files its card here
  const frames = [], journal = [], told = [];   // told: what the owner conversation is messaged (lane vault-job-approval — a revoke says it once)
  const JM = jmOf(jobs);
  // archivePolicy as the hub's wiring gives it (the settings' defaults): without it the engine reads «no policy» as archive-off
  // (Number(null) = 0 hours) and ⑩c's archive sweep moves nothing — the first two gates on the moved tip
  const jm = new JM({ dataDir: dd, broadcast: (t, p) => frames.push(JSON.stringify(p || {})), notifyUser() { return { ok: true }; }, log: (...a) => journal.push(a.join(' ')), memoryRungs: [], archivePolicy: () => ({ doneAfterHours: 24, failedAfterDays: 7 }),
    deliverToConversation: async (cid, text) => { told.push({ cid, text: String(text) }); return { ok: true, lane: 'message', peerName: 'owner' }; }, notifyGlobal: () => true, peerReachable: () => true, groupNotifyFor: () => null });
  jm.init();
  const door = doorOf(doorSrc).create({ vault: v, grants: () => grants, userTodos: todos, nameOf: (cid) => (cid === 'conv-a' ? 'Chat A' : null), ...(factsMs ? { factsMs } : {}) }), built = [];   // factsMs: a leg that reads a LANDED card's facts (主开发 r7550)
  const pay = door.payload; door.payload = (x) => { const r = pay(x); if (r && r.ok) built.push(r.frame); return r; };   // every frame the door builds, read after the start
  // stage L3's F1: a press carries the card's revision the page drew — here, unless a leg names one, the card as it is NOW (the
  // legs of an earlier revision name it)
  const ans = door.answer; door.answer = (id, o = {}) => ans(id, o.rev === undefined ? { ...o, rev: ((((todos.snapshot() || {}).open || []).find((i) => i.action && i.action.askId === id) || {}).action || {}).rev } : o);
  jm.setVaultJob(door);
  const owner = { conversation: { id: 'conv-a' }, sessionId: 'w-a', createdBy: 'agent', groupsSnapshot: [] };
  const create = (o) => jm.create({ kind: 'task', name: tag, cmd: { argv: [process.execPath, path.join(root, 'prog.js'), path.join(root, 'out')], cwd: root, env: o.env || {} }, owner, vault: ['TOK=vault://agent:conv-a/tok'], ...o, env: undefined }, { conversationId: 'conv-a', groups: new Set() });
  const until = async (pred, n = 400) => { for (let i = 0; i < n; i++) { try { await jm._sweep(); } catch { } if (pred()) return true; await nap(15); } return false; };
  // a wait that SAYS its outcome, bounded in TIME against what it waits for (never a count of sweeps a slow runner exhausts): { ok, ms }
  const untilMs = async (pred, ms) => { const t0 = Date.now(); for (;;) { try { await jm._sweep(); } catch { } if (pred()) return { ok: true, ms: Date.now() - t0 }; if (Date.now() - t0 >= ms) return { ok: false, ms: Date.now() - t0 }; await nap(15); } };
  // int374 (B-b1f5): only a whole got-<pid>.json is read; an empty one (an in-place write caught mid-way — the 2.369.373 master CI at load
  // 7.8) and a .tmp are skipped, never parsed
  const got = () => fs.readdirSync(path.join(root, 'out')).filter((f) => /^got-\d+\.json$/.test(f)).map((f) => fs.readFileSync(path.join(root, 'out', f), 'utf8')).filter((t) => t.length > 0).map((t) => JSON.parse(t));
  const release = () => fs.writeFileSync(path.join(root, 'out', 'release'), '1');
  const audit = () => { try { return fs.readFileSync(landedFile(path.join(dd, 'vault-audit.jsonl')), 'utf8'); } catch { return ''; } };
  const uses = (id) => audit().split('\n').filter((l) => l.includes('"event":"vault-use"') && l.includes('"door":"service"') && (!id || l.includes(`Background job ${id}`))).map((l) => JSON.parse(l));
  const walk1 = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk1(p, out); else if (e.isFile()) out.push(fs.readFileSync(p, 'latin1')); } return out; };
  // B-91aa's remainder (its gate 4): a store's temp renamed away between the listing and its read (the engine's paced save) — the walk walks
  // AGAIN (its whole check, unchanged), at most three times; any other error is the walk's own
  const walk = (d) => { for (let i = 0; ; i++) { try { return walk1(d); } catch (e) { if (!(e && e.code === 'ENOENT') || i >= 2) throw e; } } };
  const end = () => { try { for (const t of jm._timers || []) clearInterval(t); jm.readOnly = true; jm.shutdown(); } catch { } try { todos.stop(); } catch { } };
  return { root, dd, vault: v, grants, todos, door, frames, journal, told, jm, built, create, until, untilMs, got, release, audit, uses, walk, end, put: (s) => v.agentPut('agent:conv-a/tok', s) };
}
const procRead = (pid, f) => { try { return fs.readFileSync(`/proc/${pid}/${f}`, 'latin1'); } catch { return ''; } };
// lane vault-job-approval: the door's «an agent cannot change it» rule (OWNERSHIP — root owns every component, none group/other-
// writable), restated for the expectation: a root-owned node (a container run as root) is no agent's to change, an nvm one is
const rootChain = (p) => { let cur = ''; for (const part of String(p).split('/').slice(1)) { cur += '/' + part; try { const st = fs.statSync(cur); if (st.uid !== 0 || (st.mode & 0o022)) return false; } catch { return false; } } return true; };
// the wrapper's fd table: its fd 3 right after the spawn (the hub's channel — read before the wrapper's node has booted) and
// every fd it holds later; Node marks an inherited fd ≥ 3 close-on-exec at its start (measured: flags 02000002), so the CLOSE is
// seen in the wrapper's own table — never in a child's
const linkOf = (pid, fd) => { try { return fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { return ''; } };
const fdsOf = (pid) => { try { return fs.readdirSync(`/proc/${pid}/fd`).map((n) => linkOf(pid, n)); } catch { return []; } };
const formsAbsent = (text, s) => VR.formsOf(s).every((f) => !text.includes(f.text));

// ── ⑨ THE APPROVAL CARD (lane vault-job-approval, design-vault-service-secret L1b — the owner's decisions ① ②) ──────────────
// stage L3's F1: ONE card a job — its entries are the action's e0…e7; `entry` here = its first (a one-entry job's only one)
const cards = (W, st = 'open') => ((W.todos.snapshot() || {})[st] || []).filter((i) => i.action && i.action.type === 'vault-job-ask').map((i) => ({ ...i, action: { ...i.action, entry: i.action.e0 } }));
const jobLines = (W) => W.audit().split('\n').filter((l) => l.includes('"event":"vault-job"'));
// lane vault-job-approval: the card's legs and their mutants (each a copy of the door compiled at its real path)
const dmut = (from, to) => { try { return swap(DOOR_SRC, from, to); } catch { return null; } };
// F10 (stage L3, lane bl-proposals; 主开发 r2524): A VALUE IN TWO PIECES WITH A QUIET BETWEEN THEM never lands — the wrapper keeps
// each pipe's tail (the window a value could still begin in) until the next piece or the pipe's end; a quiet releases text, never
// that tail. The scene: a 4 000-character lead and the value's first half, a quiet the leg holds (past the release's 400 ms flush
// and a margin), then the second half; at the pipe's end a text that only BEGINS like the value. RED: the release's quiet flush
async function legPieces(wrap = null) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(wrap ? 'piecem' : 'piece', wrap ? { wrap } : {}), S = SENT('piece'), half = Math.floor(S.length / 2);
  W.put(S);
  const job = W.jm.jobs.get(W.create({ env: { PIECES: '1' } }).job.id);
  await W.until(() => W.got().length === 1);
  const logOf = () => { try { return fs.readFileSync(job.runs[job.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  const written1 = 'lead ' + 'x'.repeat(4000) + ' ' + S.slice(0, half);
  const released = await W.untilMs(() => logOf().includes('lead x'), 4000);   // what is decided is released at once (the lead's head)
  await nap(900);   // THE QUIET (its claim): past the release's 400 ms flush, with a margin for that flush to have landed
  const atQuiet = logOf(), mine = atQuiet.slice(Math.max(0, atQuiet.indexOf('lead ')));
  rows.quietHalf = atQuiet.includes(S.slice(0, half));
  const lag = written1.length - mine.length;
  row(released.ok && written1.startsWith(mine) && !rows.quietHalf && lag === half,
    'F10 + r2600 — AT A QUIET the masker SETTLES: everything certain is in the log — the whole lead and its space — and ONLY the value\'s first piece (the run that could begin a value) is kept back', { released, lag, half, logged: mine.length, written: written1.length });
  fs.writeFileSync(path.join(W.root, 'out', 'piece2'), '1');
  const second = await W.untilMs(() => logOf().includes(' rest'), 4000);
  const afterTwo = logOf();
  rows.whole = afterTwo.includes(S);
  row(second.ok && !rows.whole && formsAbsent(afterTwo, S) && afterTwo.includes(' [vault:TOK] rest'), 'F10 — THE SECOND PIECE: the value is masked WHOLE across the quiet ([vault:TOK]) — no spelling of it in the log', afterTwo.slice(Math.max(0, afterTwo.indexOf(' rest') - 60), afterTwo.indexOf(' rest') + 8));
  W.release();
  await W.until(() => job.state === 'done');
  const atEnd = logOf();
  rows.wholeAtEnd = atEnd.includes(S);
  row(!rows.wholeAtEnd && formsAbsent(atEnd, S) && atEnd.includes('begins ' + S.slice(0, half)), 'F10 — AT THE PIPE\'S END the masker ends: a trailing text that only BEGINS like the value is the job\'s own words (written as it came), and the log holds no spelling of the value', atEnd.slice(Math.max(0, atEnd.indexOf('begins ')), atEnd.indexOf('begins ') + 7 + half));
  W.end();
  return rows;
}
// F11 (stage L3, lane bl-proposals; 主开发 r2552): ONE MASKER FOR THE PIPES' WHOLE LIFE — the release ended it at the MAIN's exit
// event and a fresh one took what the job's group wrote during the drain. The scene: the main writes a 4 000-character lead and the
// value's first half, ends 100 ms later (under the 400 ms quiet); its child writes the second half when the end's drain signals it.
// RED: the release's flush at the exit event put back
async function legChildHalf(wrap = null) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(wrap ? 'chalfm' : 'chalf', wrap ? { wrap } : {}), S = SENT('chalf');
  W.put(S);
  const job = W.jm.jobs.get(W.create({ env: { CHILDHALF: '1' } }).job.id);
  const ended = await W.untilMs(() => ['done', 'failed', 'interrupted'].includes(job.state), 12000);
  let log = ''; try { log = fs.readFileSync(job.runs[job.runs.length - 1].log, 'utf8'); } catch { }
  let wrote = false; try { wrote = fs.existsSync(path.join(W.root, 'out', 'half2')); } catch { }
  rows.whole = log.includes(S);
  row(ended.ok && wrote && !rows.whole && formsAbsent(log, S) && log.includes(' [vault:TOK] rest'), 'F11 — a value whose second half the job\'s CHILD writes AFTER THE MAIN ENDED (at the end\'s drain, under the old 400 ms quiet) is masked WHOLE: one masker for the pipes\' whole life, ended at their end', { ended, state: job.state, rest: log.includes(' rest'), placeholder: log.includes('[vault:TOK]') });
  W.end();
  return rows;
}
// round wi8mtvm6c's MUST (主开发 r2600): A QUIET RELEASES TEXT — a short last line before a quiet is in the log within the quiet's
// second (a service's «listening on …»), and a task's until-marker before a quiet FIRES (the until scan reads the log). RED: the
// quiet that releases nothing (the settle cut)
async function legQuietLine(wrap = null) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(wrap ? 'qlinem' : 'qline', wrap ? { wrap } : {}), S = SENT('qline');
  W.put(S);
  const svc = W.jm.jobs.get(W.create({ kind: 'service', restart: 'never', name: 'listens', env: { QUIETLINE: 'listening on the service socket' } }).job.id);
  const task = W.jm.jobs.get(W.create({ name: 'marks', untilOutput: 'UNTIL-READY-MARK', env: { QUIETLINE: 'UNTIL-READY-MARK' } }).job.id);
  await W.until(() => W.got().length === 2);
  const logOf = (j) => { try { return fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  const t0 = Date.now();
  const line = await W.untilMs(() => logOf(svc).includes('listening on the service socket'), 1600);
  const heldThen = svc.state === 'up' && !fs.existsSync(path.join(W.root, 'out', 'release'));   // a service that runs is «up»   // seen while the job still holds its quiet: never its end's flush (an event, no clock judged)
  const hit = await W.untilMs(() => task._untilHit === true, 2600 - (Date.now() - t0));
  rows.line = line.ok; rows.hit = hit.ok;
  if (wrap) { W.release(); W.end(); return rows; }
  row(line.ok && heldThen, 'r2600 — a short last line before a QUIET is in the log DURING the quiet, the job still running and still held (a service\'s «listening on …» — never missing for its whole life)', { line, heldThen, state: svc.state });
  row(hit.ok, 'r2600 — a task\'s until-marker before a quiet FIRES (the until scan reads the log: the task ends as it did in 2.369.415)', { hit, untilHit: task._untilHit });
  W.release(); W.end();
  return rows;
}
// round wtlm3ig4w's two MUSTS (主开发 r2600's rulings): AT A SETTLE A COMPLETED LINE IS CERTAIN and a view piece is uncertain only
// while UNFINISHED — a coloured last line, a line with an ampersand pair near its end and a line ending in the value's own first
// character are in the log within the quiet's second; a marker written in two pieces of a line fires (the until scan carries its
// unterminated last line). REDs: 7e1674a83's settle (the whole held text read, every view's first trigger an end); the scan without
// its carry
async function legSettleLines({ srcMut = null, jobs = null } = {}) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(srcMut || jobs ? 'slinem' : 'sline', { srcMut, jobs }), S = SENT('sline');
  W.put(S);
  const mk = (name, env, extra = {}) => W.jm.jobs.get(W.create({ kind: 'service', restart: 'never', name, env, ...extra }).job.id);
  const colour = mk('coloured', { QUIETLINE: '\u001b[32mlistening on the colour socket\u001b[0m', QUIETNL: '0' });
  const amp = mk('ampersand', { QUIETLINE: 'serving: run a && b', QUIETNL: '0' });
  const head = W.jm.jobs.get(W.create({ name: 'head-mark', untilOutput: 'MARK-ENDS-' + S[0], env: { QUIETLINE: 'MARK-ENDS-', QUIETHEAD: '1' } }).job.id);
  const split = W.jm.jobs.get(W.create({ name: 'split-mark', untilOutput: 'SPLIT-MARK-READY', env: { QUIETSPLIT: 'SPLIT-MARK-', QUIETREST: 'READY' } }).job.id);
  await W.until(() => W.got().length === 4);
  const logOf = (j) => { try { return fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  const t0 = Date.now();
  const a = await W.untilMs(() => logOf(colour).includes('listening on the colour socket\u001b[0m'), 1600);
  const b = await W.untilMs(() => logOf(amp).includes('serving: run a && b'), Math.max(0, 1600 - (Date.now() - t0)));
  const c = await W.untilMs(() => head._untilHit === true, Math.max(0, 2600 - (Date.now() - t0)));
  const half = await W.untilMs(() => logOf(split).includes('SPLIT-MARK-'), 1600);   // its first piece released at the quiet — and read by the until scan
  for (let i = 0; i < 4; i++) { try { await W.jm._sweep(); } catch { } await nap(15); }
  fs.writeFileSync(path.join(W.root, 'out', 'more'), '1');
  const d = await W.untilMs(() => split._untilHit === true, 2600);
  Object.assign(rows, { a: a.ok, b: b.ok, c: c.ok, half: half.ok, d: d.ok });
  if (srcMut || jobs) { W.release(); W.end(); return rows; }
  row(a.ok, 'round wtlm3ig4w MUST ONE — a COLOURED last line (its reset code a finished piece) is in the log whole within the quiet\'s second', a);
  row(b.ok, '…and a line with an ampersand pair near its end (no entity can begin there) — whole in the log', b);
  row(c.ok && logOf(head).includes('MARK-ENDS-' + S[0] + '\n'), 'MUST TWO — a line that ENDS in the value\'s own first character is a completed line: certain, whole in the log, and its until-marker fires', { c, line: logOf(head).includes('MARK-ENDS-') });
  row(half.ok && d.ok, 'the until scan carries an unterminated last line into its next read: a marker written in two pieces of one line, a quiet between them, FIRES when its line completes', { half, d });
  W.release(); W.end();
  return rows;
}
// round wtlm3ig4w: an ENCODED spelling (base64) split by a quiet is still masked WHOLE. RED: the release's quiet flush
async function legPiecesEncoded(wrap = null) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(wrap ? 'p64m' : 'p64', wrap ? { wrap } : {}), S = SENT('p64');
  W.put(S);
  const job = W.jm.jobs.get(W.create({ env: { PIECES: 'b64' } }).job.id);
  await W.until(() => W.got().length === 1);
  const logOf = () => { try { return fs.readFileSync(job.runs[job.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  await W.untilMs(() => logOf().includes('lead x'), 4000);
  await nap(900);   // THE QUIET (its claim): a settle stands between the two pieces
  fs.writeFileSync(path.join(W.root, 'out', 'piece2'), '1');
  await W.untilMs(() => logOf().includes(' rest'), 4000);
  rows.masked = formsAbsent(logOf(), S) && logOf().includes(' [vault:TOK] rest');
  if (wrap) { W.release(); W.end(); return rows; }
  row(rows.masked, 'round wtlm3ig4w — the value\'s BASE64 spelling written in two pieces with a quiet between them is masked whole (the settle keeps the encoded piece back too)', logOf().slice(Math.max(0, logOf().indexOf(' rest') - 40), logOf().indexOf(' rest') + 6));
  W.release(); W.end();
  return rows;
}
// 主开发 r2773 (1): THE MASKER MAY HIDE A VALUE; IT NEVER LOSES A BYTE OF THE JOB'S OWN WORDS — every scene of the settle through
// the REAL wrapper: what the job wrote, with only the value replaced, comes out — every byte counted (the log's job text, its
// placeholders taken out, against the job's own words), every word in its pipe's order. RED: a settle that drops the run it keeps
// round w3aprsv38's MUST (主开发 r2890 / r3108): THE UNTIL SCAN'S CARRY IS ITS RUN'S — a task's run that hit its marker on an
// UNTERMINATED line left the marker in the carry, and the next run's first read joined it in front: that run was «completing» at its
// first output. Cleared at the run's judged end. Two roads: a cron's next fire (①h) and a start by hand (①i). RED: the end without the clear
// A START BY HAND keeps its last run's cursor (the release's): the carry would join only when the new run's log has passed the old
// cursor at its first read (else the rotated branch clears it) — the leg sweeps only after the long first line is in, and a scene an
// engine tick scanned first (the cursor moved before the leg's own sweep) is tried once more with a fresh job
async function legHandCarry({ jobs = null } = {}) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(jobs ? 'hcarrym' : 'hcarry', { jobs });
  const logOf = (j) => { try { return fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  const tries = [];
  for (let k = 1; k <= 2; k++) {
    const mk = 'HAND-RUN-MARK-' + k, put = (f) => fs.writeFileSync(path.join(W.root, 'out', f + '-' + mk), '1');
    const r = W.jm.create({ kind: 'task', name: 'hand-mark-' + k, cmd: { argv: [process.execPath, path.join(W.root, 'prog.js'), path.join(W.root, 'out')], cwd: W.root, env: { CRONMARK: mk } }, untilOutput: mk, owner: { conversation: { id: 'conv-a' }, sessionId: 'w-a', createdBy: 'agent', groupsSnapshot: [] } }, { conversationId: 'conv-a', groups: new Set(), isUser: true });
    const job = W.jm.jobs.get(r.job && r.job.id);
    const t = { k, hit1: false, carried: false, end1: false, started: null, working: false, scene: false, early: null, hit2: false };
    tries.push(t);
    if (!job) break;
    t.hit1 = (await W.untilMs(() => job._untilHit === true, 8000)).ok;
    t.carried = String(job._untilCarry || '').includes(mk);   // run 1 hit on its UNTERMINATED line: its marker in the carry
    put('go1');
    t.end1 = (await W.untilMs(() => !['up', 'starting'].includes(job.state), 8000)).ok;
    const c0 = job._untilCursor, n1 = job.runs.length;
    const st = W.jm.start(job);   // BY HAND — the release keeps the cursor; the end's clear has taken the carry
    t.started = !!(st && st.ok);
    for (let i = 0; i < 400 && !(job.runs.length > n1 && logOf(job).includes('run two working')); i++) await nap(15);   // NO sweep of the leg's own until the long first line is in
    t.working = job.runs.length > n1 && logOf(job).includes('run two working');
    t.scene = t.hit1 && t.carried && t.end1 && t.started && t.working && job._untilCursor === c0 && fs.statSync(job.runs[job.runs.length - 1].log).size >= (c0 || 0);
    for (let i = 0; i < 4; i++) { try { await W.jm._sweep(); } catch { } await nap(15); }   // the scan has read the second run's first line
    t.early = job._untilHit === true;
    put('mark2');
    t.hit2 = (await W.untilMs(() => job._untilHit === true, 8000)).ok;
    put('go2');
    if (t.scene) break;   // a scene an engine tick scanned first: once more, a fresh job
  }
  const last = tries[tries.length - 1] || {};
  Object.assign(rows, { scene: !!last.scene, early: last.early, tries: tries.length });
  if (jobs) { W.end(); return rows; }
  row(!!last.scene && last.early === false && last.hit2 === true, 'round w3aprsv38 MUST (r3108) — a task whose run hit its marker on an UNTERMINATED line, STARTED AGAIN BY HAND (its new log past the old cursor at the first read): not «completing» at its first output, and it hits when it prints the marker itself', { tries });
  W.end();
  return rows;
}
async function legCronCarry({ jobs = null } = {}) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(jobs ? 'ccarrym' : 'ccarry', { jobs });
  const task = { cmd: { argv: [process.execPath, path.join(W.root, 'prog.js'), path.join(W.root, 'out')], cwd: W.root, env: { CRONMARK: 'CRON-RUN-MARK' } }, untilOutput: 'CRON-RUN-MARK' };
  const r = W.jm.create({ kind: 'cron', name: 'cron-mark', schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task }, owner: { conversation: { id: 'conv-a' }, sessionId: 'w-a', createdBy: 'agent', groupsSnapshot: [] } }, { conversationId: 'conv-a', groups: new Set(), isUser: true });
  const cron = W.jm.jobs.get(r.job && r.job.id);
  const kid = () => [...W.jm.jobs.values()].find((j) => j.cronParent === (cron && cron.id));
  const logOf = (j) => { try { return fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { return ''; } };
  if (cron) W.jm._fireCron(cron, 'test');
  const hit1 = await W.untilMs(() => !!kid() && kid()._untilHit === true, 8000);
  const carried = !!kid() && String(kid()._untilCarry || '').includes('CRON-RUN-MARK');   // the scene: run 1 hit on its UNTERMINATED line (its marker in the carry)
  fs.writeFileSync(path.join(W.root, 'out', 'go1-CRON-RUN-MARK'), '1');
  const end1 = await W.untilMs(() => !!kid() && !['up', 'starting'].includes(kid().state), 8000);
  const k = kid(), n1 = k ? k.runs.length : 0;
  if (cron) W.jm._fireCron(cron, 'test');
  const working = await W.untilMs(() => !!k && k.runs.length > n1 && logOf(k).includes('run two working'), 8000);
  for (let i = 0; i < 4; i++) { try { await W.jm._sweep(); } catch { } await nap(15); }   // the scan has read the second run's first line
  const early = !!k && k._untilHit === true;
  fs.writeFileSync(path.join(W.root, 'out', 'mark2-CRON-RUN-MARK'), '1');
  const hit2 = await W.untilMs(() => !!k && k._untilHit === true, 8000);
  Object.assign(rows, { scene: hit1.ok && carried && end1.ok && working.ok, early });
  fs.writeFileSync(path.join(W.root, 'out', 'go2-CRON-RUN-MARK'), '1');
  if (jobs) { W.end(); return rows; }
  row(hit1.ok && carried && end1.ok && working.ok && !early && hit2.ok, 'round w3aprsv38 MUST — a scheduled task whose run hit its marker on an UNTERMINATED line (the marker in the carry): its NEXT run is not «completing» at its first output, and hits only when it prints the marker itself', { hit1: hit1.ok, carried, end1: end1.ok, working: working.ok, early, hit2: hit2.ok, state: k && k.state });
  W.end();
  return rows;
}
// r4321 (主开发): THE OWN LINES' ROADS, PLACED — while a job's line stands OPEN across the quiet between a value's halves (scene g's own
// moment), ONE own line is written by EACH road: (a) the wrapper's own road (a stop's line), (b) the engine's run log line, (c) the notice
// of a failed mask (a copy of the masker that fails on one chunk). For each: a line break stands BEFORE the own line, the job's line goes
// on after it (its head and its end in the log, in order), and no part of the value is shown. A red here names the writer (law 3)
async function legOwnRoads({ failMask = null } = {}) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(failMask ? 'roadsm' : 'roads', failMask ? { srcMut: failMask } : {}), S = SENT('roads'), h = Math.floor(S.length / 2);
  W.put(S);
  const rawOf = (j) => { let t = ''; try { t = fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { } return t; };
  const marked = (t) => t.split(S).join('<VALUE>').split(S.slice(0, h)).join('<H1>').split(S.slice(h)).join('<H2>');
  const ks = failMask ? ['c'] : ['a', 'b'];
  const jobs = Object.fromEntries(ks.map((k) => [k, W.jm.jobs.get(W.create({ name: 'roads-' + k, env: { ROADS: k } }).job.id)]));
  const opened = {}, heard = {};
  for (const k of ks) {
    const j = jobs[k];
    opened[k] = (await W.untilMs(() => fs.existsSync(path.join(W.root, 'out', 'roads-open-' + k)) && rawOf(j).includes(k + '1 '), 8000)).ok;   // the quiet's settle wrote the line's head; its half held
    // (a): the stop reaches the job's group while its line stands open — the job HEARD it (its own mark), then the leg's go. The
    // wrapper's stop line is never waited for in the log: by the road's law it waits while the masker holds the value's first half
    if (k === 'a') { W.jm.stop(j); heard.a = (await W.untilMs(() => fs.existsSync(path.join(W.root, 'out', 'roads-sig-a')), 8000)).ok; }
    if (k === 'b') { W.jm._runLogLine(W.jm._runLogFile(j), "[jobs] placed: the engine's own line (r4321)"); await W.untilMs(() => rawOf(j).includes('[jobs] placed'), 8000); }
    fs.writeFileSync(path.join(W.root, 'out', 'roads-go-' + k), '1');
  }
  const ended = await W.untilMs(() => ks.every((k) => ['done', 'failed', 'interrupted', 'stopped', 'down'].includes(jobs[k].state)), 15000);
  const ROAD = { a: [/\[job-wrapper\] stop:/, 'the wrapper\'s own road (a stop\'s line)'], b: [/\[jobs\] placed:/, 'the engine\'s run log line'], c: [/\[job-wrapper\] output withheld:/, 'the notice of a failed mask'] };
  for (const k of ks) {
    const t = rawOf(jobs[k]), m = ROAD[k][0].exec(t), at = m ? m.index : -1;
    const x = { opened: opened[k], ...(k === 'a' ? { heard: heard.a } : {}), own: at >= 0, breakBefore: at === 0 || (at > 0 && t[at - 1] === '\n'), lineGoesOn: t.includes(k + '1 ') && t.indexOf(k + '1 ') < t.indexOf(' ' + k + '2'), noValue: !t.includes(S.slice(0, h)) && !t.includes(S.slice(h)), log: marked(t).slice(0, 600) };
    row(ended.ok && x.opened && x.heard !== false && x.own && x.breakBefore && x.lineGoesOn && x.noValue, `r4321 (${k}) — ${ROAD[k][1]}, written while the job's line stands OPEN (its value's first half held): a line break stands before it, the job's line goes on after it, no part of the value shown`, x);
  }
  W.end();
  return rows;
}
async function legBytes({ srcMut = null } = {}) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(srcMut ? 'bytesm' : 'bytes', { srcMut }), S = SENT('bytes'), h = Math.floor(S.length / 2);
  W.put(S);
  // each scene's own words BY PIPE, in the order the pipe wrote them (1 stdout, 2 stderr)
  const own = { a: [[1, 'a1 '], [2, ' a2\n']], b: [[2, 'b1 '], [1, ' b2\n']], c: [[1, 'c1 '], [2, '[the other pipe]\n'], [1, ' c2\n']], d: [[2, 'd1 '], [1, '[the other pipe]\n'], [2, ' d2\n']],
    e: [[1, 'e1 '], [1, ' e2\n']], f: [[1, 'f1 '], [2, '[the other pipe]\n'], [1, ' f2\n']], g: [[1, 'g1 '], [2, ' g2\n']] };
  // a pipe's own ORDER, by position: each of its words found after the one before it (the other pipe's words may fall between)
  const inOrder = (t, ws) => [1, 2].every((p) => { let at = 0; for (const [q, w] of ws) { if (q !== p) continue; const x = w.trimEnd(), i = t.indexOf(x, at); if (i < 0) return false; at = i + x.length; } return true; });
  const jobs = Object.fromEntries(Object.keys(own).map((k) => [k, W.jm.jobs.get(W.create({ name: 'pipes-' + k, env: { PIPES: k } }).job.id)]));
  const ended = await W.untilMs(() => Object.values(jobs).every((j) => ['done', 'failed', 'interrupted'].includes(j.state)), 15000);
  const rawOf = (j) => { let t = ''; try { t = fs.readFileSync(j.runs[j.runs.length - 1].log, 'utf8'); } catch { } return t; };
  const textOf = (j) => rawOf(j).split('\n').filter((l) => !l.startsWith('[job-wrapper]')).join('\n');
  // r4321 FENCE 1: a print never holds the value or a half of it — each is replaced by its own mark first
  const marked = (t) => t.split(S).join('<VALUE>').split(S.slice(0, h)).join('<H1>').split(S.slice(h)).join('<H2>');
  const gotAll = W.got(), handed = { jobs: gotAll.length, equal: gotAll.filter((g) => g.v === S).length };   // r4321: every job was handed its value (equal or not, never the value)
  const out = {};
  for (const [k, j] of Object.entries(jobs)) {
    const t = textOf(j), bare = t.replace(/\[vault:[^\]]*\]/g, '');
    const want = own[k].map(([, w]) => w).join('');
    out[k] = { words: inOrder(t, own[k]), bytes: Buffer.byteLength(bare.replace(/\n+$/, '')) === Buffer.byteLength(want.replace(/\n+$/, '')), noValue: !t.includes(S.slice(0, h)) && !t.includes(S.slice(h)), log: t.replace(S.slice(0, h), '<H1>').replace(S.slice(h), '<H2>').slice(0, 200) };
  }
  rows.scenes = out;
  if (srcMut) { W.end(); return rows; }
  const allOk = ended.ok && Object.values(out).every((x) => x.words && x.bytes && x.noValue) && handed.jobs >= Object.keys(own).length && handed.equal === handed.jobs;
  // r4321: a failing scene is printed WHOLE (its raw log, the wrapper's lines in it; the value and its halves as marks) — the next
  // sighting names what wrote inside the job's line
  if (!allOk) for (const [k, x] of Object.entries(out)) if (!(x.words && x.bytes && x.noValue)) console.log(`      ①f WHOLE PRINT of scene ${k} (r4321; <VALUE> / <H1> / <H2> are marks, never the value): raw log ${JSON.stringify(marked(rawOf(jobs[k])))} · its own words by pipe ${JSON.stringify(own[k])} · handed its value: ${handed.equal} of ${handed.jobs} jobs`);
  row(allOk, 'r2773 (1) — NO BYTE OF THE JOB\'S OWN WORDS IS LOST: a value split between the pipes (a, b), whole on one with the other\'s bytes between its pieces (c, d), a QUIET between its halves (e), the other pipe\'s line written during that quiet (f), split between the pipes across a quiet (g) — each pipe\'s words in its own order, every byte counted, neither half of the value in the log — and every job was handed its value (its own got-file: equal or not, never the value)', { ...out, handed });
  W.end();
  return rows;
}
async function legClosedElsewhere(doorSrc = null) {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world(doorSrc ? 'closem' : 'close', { doorSrc });
  W.vault.agentMint('agent:conv-a/tok', { length: 32 }); W.release();
  const job = W.jm.jobs.get(W.create({ kind: 'service', restart: 'never', name: 'closed' }).job.id);
  await W.door.factsLanded();
  const c = cards(W).find((i) => i.action.jobId === job.id) || {};
  // a GENERIC close (a tray ✕, «Mark all seen», a script) is refused by the store itself (a decision row's own verbs only) — the card
  // and its wait stay; its END (`ask-over`, one of the row's ends) written by ANOTHER road — never this door's settle — is the law's case
  let generic = null;
  try { if (c.id) W.todos.setStatus(c.id, 'done', 'user'); } catch (e) { generic = e && e.code; }
  const keptOpen = !!c.id && cards(W).some((i) => i.id === c.id) && job.state === 'waiting';
  try { if (c.id) W.todos.setStatus(c.id, 'done', 'ask-over'); } catch (e) { rows.closeErr = e && e.message; }
  const ended = await W.untilMs(() => job.state !== 'waiting', doorSrc ? 2000 : 8000);
  rows.state = job.state;
  if (doorSrc) { W.end(); return rows; }
  const entry = (c.action || {}).entry, askId = (c.action || {}).askId;
  row(generic === 'decision_row' && keptOpen, 'a GENERIC close of the card (a tray ✕) is refused by the store by name (decision_row) — the card and its job\'s wait stay', { generic, keptOpen });
  row(!!c.id && ended.ok && job.state === 'failed' && job.desiredUp === false && W.grants.rowsFor('vault-job', entry).length === 0 && W.journal.some((l) => l.includes(`${job.id} refused to run`) && l.includes('ask_closed')) && jobLines(W).some((l) => l.includes('"op":"over"') && l.includes(askId)),
    'A CARD ENDED THROUGH ANOTHER ROAD (its `ask-over` written to the store, never this door\'s settle): its job is REFUSED by name (ask_closed) and NOTHING is approved — never a job waiting for ever with no card', { filed: !!c.id, ended, state: job.state, closeErr: rows.closeErr });
  rows[rows.length - 1].push([...jobLines(W).filter((l) => askId && l.includes(askId)), ...W.journal.filter((l) => l.includes(job.id) && l.includes('refused'))]);   // the lines it judged
  W.end();
  return rows;
}
async function legRestartRevoke() {
  const rows = [], row = (c, n, e) => rows.push([c, n, e]);
  const W = await world('rrev');
  W.vault.agentMint('agent:conv-a/tok', { length: 32 });
  const job = W.jm.jobs.get(W.create({ kind: 'service', restart: 'always', name: 'rrev' }).job.id);
  await W.door.factsLanded();
  const a = ((cards(W).find((i) => i.action.jobId === job.id)) || {}).action || {};
  W.door.answer(a.askId, { answer: 'allow', reauthed: true, by: 'user', person: true });
  const up = await W.untilMs(() => W.got().length >= 1 && job.state === 'up', 8000);
  const rv = await W.door.revoke(a.entry, job.id, { by: 'user' });
  const down = await W.untilMs(() => !['up', 'starting'].includes(job.state), 8000);
  const runs0 = job.runs.length;
  { const r = require('../src/store-writer.js').storeWriter().flushSync([W.jm.file, W.jm.notifsFile]); if (r.deferred || (r.left && r.left.length)) throw new Error(`the revoke did not land before the restart point: ${JSON.stringify(r)}`); }
  W.end();
  // A HUB RESTART: a NEW engine (and a new door) over the same data folder and the same grants store
  const B = await world('rrev2', { dataDir: W.dd, vault: W.vault, grants: W.grants });
  const jb = B.jm.jobs.get(job.id), t0 = Date.now(), WAIT = M.SUPERVISE.backoffBaseMs + 1500;
  // past the supervisor's back-off with the new engine's sweeps — a restart would have started by then (a new run is what happened, or the time is)
  const past = await B.untilMs(() => (jb && jb.runs.length > runs0) || Date.now() - t0 >= WAIT, WAIT + 4000);
  row(up.ok && rv.ok && rv.stopped === true && down.ok && past.ok && !!jb && jb.desiredUp === false && jb.runs.length === runs0 && !['up', 'starting'].includes(jb.state) && B.grants.rowsFor('vault-job', a.entry).length === 0,
    'TAKEN BACK, THEN A HUB RESTART (a new engine over the same data folder): the restart:always service does NOT start on the old approval — no new run after the supervisor\'s back-off', { up, rv, down, past, state: jb && jb.state, desiredUp: jb && jb.desiredUp, runs: [runs0, jb && jb.runs.length] });
  const tStart = Date.now(), st = jb ? B.jm.start(jb) : {};
  // train 2.369.452's second hosted proof (主开发 r14564): THE START's OWN DECISION, NOT A CLOCK — on a new engine the last run's bound record is not
  // answered (row B-1ec1 slice A), so a run with no scopeEmpty (no cgroup scope: its group drained) leaves the start PENDING behind its clear;
  // its answer is already the wait (_startReply: «its vault values would wait now») while the gate's ask — the card — comes at that start's go().
  // The leg awaits the start's pending decision (jb._starting, the product's promise), then the card's file facts, then reads
  const askedAgain = !!st.ok && st.state === 'waiting' && st.waitFor === 'approval';   // the start's answer is the LAW's own fact: the wait for an approval (r14592 (1): judged in the row, never «not formed»)
  const pendingAtStart = !!(jb && jb._starting);
  // r14592 (2): THE AWAIT HAS A BOUND OF ITS OWN — the product bounds the pending start (the record reads, the clear's grace); a promise that
  // rejected, or one that hung, is each a NAMED row with the facts (never a throw out of the suite, never the runner's silent timeout)
  const START_WAIT_MS = 30000;
  const waited = jb && jb._starting ? await Promise.race([jb._starting.then(() => 'settled', (e) => `rejected: ${(e && (e.code || e.name)) || 'an error'}`), new Promise((r) => { const tm = setTimeout(() => r('expired'), START_WAIT_MS); tm.unref?.(); })]) : 'none pending';
  const clearMs = Date.now() - tStart;
  await B.door.factsLanded();
  const cardMs = Date.now() - tStart, fresh = cards(B).filter((i) => i.action.jobId === job.id).length;
  // 主开发 r14567: THE WAIT WITH NO CARD, MEASURED — between the answer «waiting for approval» and the card's filing a person sees the wait with
  // no card for the length of the clear (the product's own bounds); printed at every run (a machine with a scope empties it: no clear)
  console.log(`  · the start's clear on this machine: ${pendingAtStart ? `the start pending ${clearMs} ms behind its last run's records, its card filed ${cardMs} ms after the answer` : 'none — the start went at once (its last run\'s scope measured empty: a machine with a scope)'}`);
  const facts = { st: { ok: st.ok, state: st.state, waitFor: st.waitFor }, pendingAtStart, waited, clearMs, cardMs, stillPending: !!(jb && jb._starting), after: jb ? { state: jb.state, waitFor: jb.waitFor || null, runs: jb.runs.length } : null, cards: fresh };
  if (waited === 'expired') row(false, `…and a start asks AGAIN: the start's pending decision did not settle in ${START_WAIT_MS / 1000} s (its records' read and the clear's grace bound it) — nothing more is read`, facts);
  else if (String(waited).startsWith('rejected')) row(false, `…and a start asks AGAIN: the start's pending decision REJECTED (${waited}) — nothing more is read`, facts);
  else if (!askedAgain) row(false, '…and a start asks AGAIN: THE START DID NOT ASK AGAIN — its answer was not the wait for an approval (an old approval reused, or the start refused)', facts);
  else row(!!jb && jb.state === 'waiting' && jb.waitFor === 'approval' && jb.runs.length === runs0 && fresh === 1, '…and a start asks AGAIN — a fresh card (the old approval is gone), read at the start\'s own decision (its pending start awaited), never a clock\'s moment', facts);
  B.release(); B.end();
  return rows;
}
// F11's control: THE RELEASE'S FLUSH AT THE MAIN'S EXIT EVENT — the masker ended there, a fresh one takes what the drain brings
const EXIT_FLUSH = (() => { try { return swap(WRAP_SRC, '  // protocol 3: the value masker does NOT end at the exit event', '  if (VAL) { const f = flushMask(); if (f.length) writeLog(f); }\n  // protocol 3: the value masker does NOT end at the exit event'); } catch { return null; } })();
// F10's control: THE RELEASE'S QUIET FLUSH — every 400 ms quiet ends the masker (its tail passed out) and a fresh one takes the rest
const QUIET_FLUSH = (() => { try { return swap(WRAP_SRC, '  if (vmask.over) { const f = flushMask(); if (f.length) writeLog(f); return; }', '  if (true) { const f = flushMask(); if (f.length) writeLog(f); return; }'); } catch { return null; } })();
// r2600's control: THE QUIET THAT RELEASES NOTHING (942cb0908's form — the settle cut): the short line and the marker stay held
// round wtlm3ig4w's controls: 7e1674a83's settle (a copy of src/vault-scrubber.js) · the until scan without its carry (a copy of jobs.js)
// the masker lives in src/vault-scrubber.js (0d378fd32): a patched scrubber goes in with a plain COPY of vault-run.js beside it — a
// symlinked vault-run.js resolves to the repo's file, and its require would load the repo's own scrubber
const VR_SRC = fs.readFileSync(path.join(REPO, 'src/vault-run.js'), 'utf8'), VS_SRC = fs.readFileSync(path.join(REPO, 'src/vault-scrubber.js'), 'utf8');
const scrubMut = (from, to) => ({ 'vault-scrubber.js': swap(VS_SRC, from, to), 'vault-run.js': VR_SRC });
const SETTLE_OLD = (() => { try { return scrubMut("    const lastLine = (x) => { const ln = x.lastIndexOf('\\n') + 1; return ln + cutTailStart(x.slice(ln), { unfinished: true }); };", '    const lastLine = (x) => cutTailStart(x);'); } catch { return null; } })();
const UNTIL_NOCARRY = (() => { try { return swap(JOBS_SRC, "      const lines = ((job._untilCarry || '') + buf.toString('utf-8', 0, got)).split('\\n');", "      const lines = buf.toString('utf-8', 0, got).split('\\n');")   /* r7308: the line reads the bytes READ (its count) */; } catch { return null; } })();
// r2773 (1)'s control: a settle that DROPS the run it keeps (its kept tails forgotten) — a copy of src/vault-run.js
// round w3aprsv38 (c): each settle cure's OWN red over ①e's three lines — MUST ONE cut alone (the last line still searched alone,
// every view's first trigger an end: a and b) · MUST TWO cut alone (the whole held text searched, the unfinished-piece rule kept: c) ·
// the MUST: the fire's reset without the clear
const SETTLE_NOFLAG = (() => { try { return scrubMut("    const lastLine = (x) => { const ln = x.lastIndexOf('\\n') + 1; return ln + cutTailStart(x.slice(ln), { unfinished: true }); };", "    const lastLine = (x) => { const ln = x.lastIndexOf('\\n') + 1; return ln + cutTailStart(x.slice(ln)); };"); } catch { return null; } })();
const SETTLE_NOLINE = (() => { try { return scrubMut("    const lastLine = (x) => { const ln = x.lastIndexOf('\\n') + 1; return ln + cutTailStart(x.slice(ln), { unfinished: true }); };", '    const lastLine = (x) => cutTailStart(x, { unfinished: true });'); } catch { return null; } })();
const CARRY_NOEND = (() => { try { return swap(JOBS_SRC, "\n    delete job._untilCarry;   // THE CARRY IS ITS RUN'S", '\n    void 0;   // (the control: the end without the carry\'s clear) —'); } catch { return null; } })();
const ROAD_FAILMASK = (() => { try { return scrubMut("      const t = String(chunk == null ? '' : chunk);\n", "      const t = String(chunk == null ? '' : chunk);\n      if (t.includes('MASK-FAILS-HERE')) throw new Error('a placed failure (the leg\\'s copy, r4321)');\n"); } catch { return null; } })();   // r4321 road (c): the masker fails on one chunk
const SETTLE_DROPS = (() => { try { return scrubMut('    held = kept;   // the uncertain tails stay held — the masker lives on', '    held = [];   // (the control: the kept run dropped)'); } catch { return null; } })();
const QUIET_NONE = (() => { try { return swap(WRAP_SRC, '  try { o = vmask.settle(); } catch { o = null; }', '  o = null;'); } catch { return null; } })();
const MUT_ONSTATUS = dmut("  if (userTodos && typeof userTodos.onStatus === 'function') {\n", '  if (false) {\n');

// THE MOVED LEGS, at once (the fast file's ⑫ block: these names and arguments as they were there)
const [closedElse, closedMut, restartRevoke, pieces, piecesMut, childHalf, childHalfMut, quietLine, quietNoneMut, settleLines, settleOldMut, noCarryMut, pieces64, pieces64Mut, bytesRows, bytesMut, bytesOldMut, noFlagMut, noLineMut, carryRows, carryMut, handRows, handMut, roadsRows, roadsFailRows] = await Promise.all([
  legClosedElsewhere(), MUT_ONSTATUS ? legClosedElsewhere(MUT_ONSTATUS) : {}, legRestartRevoke(),
  legPieces(), QUIET_FLUSH ? legPieces(QUIET_FLUSH) : {}, legChildHalf(), EXIT_FLUSH ? legChildHalf(EXIT_FLUSH) : {},
  legQuietLine(), QUIET_NONE ? legQuietLine(QUIET_NONE) : {},
  legSettleLines(), SETTLE_OLD ? legSettleLines({ srcMut: SETTLE_OLD }) : {}, UNTIL_NOCARRY ? legSettleLines({ jobs: UNTIL_NOCARRY }) : {}, legPiecesEncoded(), QUIET_FLUSH ? legPiecesEncoded(QUIET_FLUSH) : {},
  legBytes(), SETTLE_DROPS ? legBytes({ srcMut: SETTLE_DROPS }) : {}, SETTLE_OLD ? legBytes({ srcMut: SETTLE_OLD }) : {},
  SETTLE_NOFLAG ? legSettleLines({ srcMut: SETTLE_NOFLAG }) : {}, SETTLE_NOLINE ? legSettleLines({ srcMut: SETTLE_NOLINE }) : {}, legCronCarry(), CARRY_NOEND ? legCronCarry({ jobs: CARRY_NOEND }) : {}, legHandCarry(), CARRY_NOEND ? legHandCarry({ jobs: CARRY_NOEND }) : {}, legOwnRoads(), ROAD_FAILMASK ? legOwnRoads({ failMask: ROAD_FAILMASK }) : [['__nocopy__']]]);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
const print = (title, rows) => { console.log(title); for (const [c, n, e, judged] of rows) { ok(verdictOf(c), n, e); if (Array.isArray(judged)) { console.log(`      judged (${judged.length} line(s)):`); for (const l of judged.slice(0, 12)) console.log('        ' + String(l).slice(0, 240)); } } };   // a leg that judges journal / audit lines prints them
print('①b A VALUE IN TWO PIECES WITH A QUIET BETWEEN THEM (F10 of stage L3, 主开发 r2524)', pieces);
ok(!!QUIET_FLUSH && piecesMut.quietHalf === true && piecesMut.whole === true, 'CONTROL — the release\'s quiet flush (every 400 ms quiet ends the masker): the first piece is written at the quiet and the value lands WHOLE in the log — RED on the copy', QUIET_FLUSH ? { quietHalf: piecesMut.quietHalf, whole: piecesMut.whole } : 'the copy could not be built (its anchor is missing)');
print('①c A VALUE WHOSE SECOND HALF THE JOB\'S CHILD WRITES AFTER THE MAIN ENDED (F11 of stage L3, 主开发 r2552)', childHalf);
ok(!!EXIT_FLUSH && childHalfMut.whole === true, 'CONTROL — the release\'s flush at the MAIN\'s exit event (the masker ended there, a fresh one for the drain): the value lands WHOLE in the log — RED on the copy', EXIT_FLUSH ? { whole: childHalfMut.whole } : 'the copy could not be built (its anchor is missing)');
print('①d A QUIET RELEASES TEXT (round wi8mtvm6c\'s MUST, 主开发 r2600) — the settle turn', quietLine);
ok(!!QUIET_NONE && quietNoneMut.line === false && quietNoneMut.hit === false, 'CONTROL — the quiet that releases nothing (the settle cut, 942cb0908\'s form): the short line is NOT in the log and the until-marker never fires — RED on the copy', QUIET_NONE ? { line: quietNoneMut.line, hit: quietNoneMut.hit } : 'the copy could not be built (its anchor is missing)');
print('①e A COMPLETED LINE IS CERTAIN, A VIEW PIECE UNCERTAIN ONLY UNFINISHED (round wtlm3ig4w, 主开发 r2600)', [...settleLines, ...pieces64]);
ok(!!SETTLE_OLD && settleOldMut.a === false && settleOldMut.b === false && settleOldMut.c === false, 'CONTROL — 7e1674a83\'s settle (the whole held text read, every view\'s first trigger an end): the coloured line, the ampersand line and the line ending in the value\'s first character are NOT whole in the log in time — RED on the copy', SETTLE_OLD ? { a: settleOldMut.a, b: settleOldMut.b, c: settleOldMut.c } : 'the copy could not be built (its anchor is missing)');
ok(!!UNTIL_NOCARRY && noCarryMut.half === true && noCarryMut.d === false, 'CONTROL — the until scan without its carry: a marker in two pieces of one line never fires — RED on the copy', UNTIL_NOCARRY ? { half: noCarryMut.half, d: noCarryMut.d } : 'the copy could not be built (its anchor is missing)');
ok(!!QUIET_FLUSH && pieces64Mut.masked === false, 'CONTROL — the release\'s quiet flush: the base64 spelling split by the quiet lands whole — RED on the copy', QUIET_FLUSH ? { masked: pieces64Mut.masked } : 'the copy could not be built');
print('①f NO BYTE OF THE JOB\'S OWN WORDS IS LOST (主开发 r2773 (1))', bytesRows);
ok(!!SETTLE_DROPS && !!bytesMut.scenes && verdictOf(Object.values(bytesMut.scenes).some((x) => !x.words || !x.bytes)), 'CONTROL — a settle that DROPS the run it keeps: a job\'s own words go missing from its log — RED on the copy', SETTLE_DROPS ? bytesMut.scenes : 'the copy could not be built (its anchor is missing)');
console.log(`      7e1674a83's settle (a copy) over the same scenes: ${JSON.stringify(SETTLE_OLD ? Object.fromEntries(Object.entries(bytesOldMut.scenes || {}).map(([k, x]) => [k, { words: x.words, bytes: x.bytes, log: x.log }])) : 'no copy')}`);
ok(!!SETTLE_NOFLAG && noFlagMut.a === false && noFlagMut.b === false && noFlagMut.c === true, 'CONTROL — MUST ONE cut ALONE (the last line still searched alone, every view\'s first trigger an end): the coloured and the ampersand last lines are NOT whole in the log in time, the completed line still is — RED on the copy', SETTLE_NOFLAG ? { a: noFlagMut.a, b: noFlagMut.b, c: noFlagMut.c } : 'the copy could not be built (its anchor is missing)');
ok(!!SETTLE_NOLINE && noLineMut.a === true && noLineMut.b === true && noLineMut.c === false, 'CONTROL — MUST TWO cut ALONE (the whole held text searched, the unfinished-piece rule kept): the line that ENDS in the value\'s own first character is NOT whole in the log in time, the coloured and the ampersand lines still are — RED on the copy', SETTLE_NOLINE ? { a: noLineMut.a, b: noLineMut.b, c: noLineMut.c } : 'the copy could not be built (its anchor is missing)');
print('①h THE UNTIL SCAN\'S CARRY ENDS WITH ITS RUN (round w3aprsv38\'s MUST)', carryRows);
ok(!!CARRY_NOEND && carryMut.scene === true && carryMut.early === true, 'CONTROL — the run\'s end WITHOUT the carry\'s clear: the cron\'s next run is «completing» at its first output — RED on the copy', CARRY_NOEND ? { scene: carryMut.scene, early: carryMut.early } : 'the copy could not be built (its anchor is missing)');
print('①i THE CARRY IS ITS RUN\'S: A START BY HAND (round w3aprsv38\'s MUST, r3108)', handRows);
ok(!!CARRY_NOEND && handMut.scene === true && handMut.early === true, 'CONTROL — the run\'s end WITHOUT the carry\'s clear: the task started again by hand is «completing» at its first output — RED on the copy', CARRY_NOEND ? { scene: handMut.scene, early: handMut.early, tries: handMut.tries } : 'the copy could not be built (its anchor is missing)');
print('①j THE OWN LINES\' ROADS WHILE A JOB\'S LINE IS OPEN (r4321, placed)', roadsRows);
if (roadsFailRows.length === 1 && roadsFailRows[0][0] === '__nocopy__') ok(false, 'r4321 (c): the copy of the masker that fails on one chunk could not be built (its anchor is missing)'); else print('①j (c) the notice of a failed mask', roadsFailRows);
ok(!!MUT_ONSTATUS && closedMut.state === 'waiting', 'CONTROL — another door\'s close not heard (the store\'s listener removed): the job waits for ever with no card — RED on the copy', MUT_ONSTATUS ? closedMut.state : 'the copy could not be built (its anchor is missing)');
print('⑫b (its half: A CARD CLOSED ELSEWHERE · A RESTART AFTER A TAKE-BACK — the rest of ⑫b stays in test-vault-job.mjs)', [...closedElse, ...restartRevoke]);
// THE SCRATCH: the jobs this suite started have ended (each leg waits for its end or stops it); a wrapper still booting could make
// its run dir again — swept twice, 300 ms apart, and what is left is counted
let left = sweepRoots(); await nap(300); left = sweepRoots();
ok(left === 0, `every scratch root this run made (${ROOTS.size} registered; ${PREFIX}* counted in the tmp dir, registered or not) is removed`, { left });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
console.log(`scratch roots left: ${left}`);
process.exit(fail ? 1 : 0);
