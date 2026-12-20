#!/usr/bin/env node
// test-stop-tree-threads — B-3380 (主开发 r14262 / r14263, lane card-door-in-chat, 2026-12-20): THE WALK READS EVERY THREAD's CHILDREN
// FILE. A child that a thread other than the main one started stands under THAT thread's /proc/<pid>/task/<tid>/children while the
// thread lives — a real Codex app-server starts its commands so, and the measure of r14262 found its kill ended the app-server and none
// of the turn's command: the release's walk read the main thread's file alone. src/proc-identity.js childTreeOf / threadKidsOf and the
// shipped twin in data/bin/job-wrapper.js read every thread's file; the marked member scan's first candidates read the same helper.
//   §1 a REAL parent: a node process whose Worker thread (kept alive) started a child in a session of its own — the scene's own facts
//      first (the main thread's file does not list the child, the worker thread's file does, another session); then the walk, treeOf,
//      the twin and the scan find it; RED: a copy of the walk with the release's read (the main thread's file alone) does not.
//   §2 THE JUMP's KILL ROAD (src/jump-kill.js killWithDescendants) with such a parent: listed at least one, the listed child ended by
//      identity; RED: the same road over the release's walk lists nothing and the child lives on.
//   §3 a STAND-IN table (procfs shape, made-up numbers in this suite's own folder): a thread's child found; the thread bound and the
//      time bound each a CUT; a task folder that lists nothing reads the main thread's file (the release's read).
// THE KILL LAW: every process this suite starts is ended by its handle or by identity (pid and start time), never a bare number.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const MJ = mutantCopies('stop-tree-threads', ROOT);
const JK = require(path.join(ROOT, 'src/jump-kill.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(condition, name): the name is no string — a swapped call'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 700) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
const mine = [], handles = [];   // what this suite made: identities, ended at exit by identity; handles, by their handle
const endMine = () => { for (const id of mine) { try { if (id) PI.signalIdentity(id, 'SIGKILL'); } catch { } } for (const h of handles) { try { if (h.exitCode === null && h.signalCode === null) h.kill('SIGKILL'); } catch { } } };
process.on('exit', endMine);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { endMine(); process.exit(1); });
if (!PI.hasProc()) { console.log('SKIP (by name): this machine has no /proc'); process.exit(0); }
const D = scratch('stop-tree-threads'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });

// the parent: its MAIN thread starts a Worker; the WORKER thread starts the child (a session of its own) and stays alive. The child's
// life is the suite's longest wait (10 s) plus a margin (r14269 (3)): one the suite never learned the number of outlives it by 20 s at most
const PARENT = [
  "const { Worker } = require('worker_threads');",
  "const w = new Worker(\"const { spawn } = require('child_process'); const { parentPort } = require('worker_threads'); const c = spawn('sleep', ['20'], { stdio: 'ignore', detached: true }); parentPort.postMessage(c.pid); setInterval(() => { }, 1e9);\", { eval: true });",
  "w.on('message', (pid) => { process.stdout.write(String(pid) + '\\n'); });",
  'setInterval(() => { }, 1e9);',
].join('\n');
async function parentScene(tag) {
  const token = `b3380-${process.pid}-${tag}`;
  const k = spawn(process.execPath, ['-e', PARENT], { stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, VS_B3380_MARK: token } });
  handles.push(k);
  let out = ''; k.stdout.setEncoding('utf8'); k.stdout.on('data', (c) => { out += c; });
  const said = await until(() => /^\d+\n/.test(out), 10000);
  const kid = said ? Number(out.trim().split('\n')[0]) : 0;
  if (!said) { let tids = []; try { tids = fs.readdirSync(`/proc/${k.pid}/task`); } catch { } for (const t of tids) for (const c of fileKids(k.pid, t)) { const id = PI.identityOf(c); if (id) mine.push(id); } }   // r14269 (3): the number never came — what the parent's threads started is found by their files and ended at exit by identity
  const kidId = kid > 1 ? PI.identityOf(kid) : null;
  if (kidId) mine.push(kidId);
  return { k, kid, kidId, token };
}
const fileKids = (pid, tid) => { try { return fs.readFileSync(`/proc/${pid}/task/${tid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
const threadOf = (pid, kid) => { let tids = []; try { tids = fs.readdirSync(`/proc/${pid}/task`); } catch { } for (const t of tids) if (fileKids(pid, t).includes(kid)) return Number(t); return 0; };
const sidOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return Number(t.slice(t.lastIndexOf(')') + 2).split(' ')[3]); } catch { return 0; } };
const listed = (rows, pid) => (rows || []).some((r) => Number(Array.isArray(r) ? r[0] : r && r.pid) === pid);
const twinOf = (t) => { const a = t.indexOf('// ── SHIPPED TWIN (B-c134) BEGIN'), b = t.indexOf('// ── SHIPPED TWIN (B-c134) END ──'); return a >= 0 && b > a ? t.slice(a, b) : null; };
const load = (text, fsArg = fs) => new Function('fs', `${text}\nreturn { childTreeOf, threadKidsOf: typeof threadKidsOf === 'function' ? threadKidsOf : null };`)(fsArg);
const PISRC = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8'), WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
// THE RED COPY: the walk with the release's read restored (the main thread's file alone) — the cure's lines, anchored once
const CURE_READ = "    const k = threadKidsOf(p, { procRoot, maxTasks, deadline: t0 + maxMs });   // B-3380: every thread's children file, inside the walk's own time\n    if (k.cut) cut = true;\n    if (!k.read) continue;\n    for (const c of k.kids) {\n      if (!(c > 1) || seen.has(c)) continue;";
const RELEASE_READ = "    let kids = '';\n    try { kids = fs.readFileSync(`${procRoot}/${p}/task/${p}/children`, 'utf8'); } catch { continue; }\n    for (const w of kids.split(/\\s+/)) {\n      const c = Number(w);\n      if (!(c > 1) || seen.has(c)) continue;";
const SRC_TWIN = twinOf(PISRC);
ok(!!SRC_TWIN && SRC_TWIN.split(CURE_READ).length === 2, 'ANCHOR: the cure\'s read stands once in the walk (the red copy restores the release\'s read in its place)');
const RED = load(anchored(SRC_TWIN, CURE_READ, RELEASE_READ, 'b3380-walk-release'));

console.log('§1 a real parent whose worker thread started a child in a session of its own');
const S1 = await parentScene('walk');
const t1 = S1.kid > 1 ? threadOf(S1.k.pid, S1.kid) : 0;
ok(S1.kid > 1 && !fileKids(S1.k.pid, S1.k.pid).includes(S1.kid) && t1 > 0 && t1 !== S1.k.pid && sidOf(S1.kid) === S1.kid && sidOf(S1.kid) !== sidOf(S1.k.pid), 'THE SCENE (its own facts): the child stands under the worker thread\'s children file, not the main thread\'s, and leads a session of its own', { kid: S1.kid, thread: t1, main: fileKids(S1.k.pid, S1.k.pid), sids: [sidOf(S1.kid), sidOf(S1.k.pid)] });
const w1 = PI.childTreeOf(S1.k.pid), tr1 = PI.treeOf([S1.k.pid]);
ok(listed(w1.rows, S1.kid) && w1.cut === false, 'childTreeOf lists the child a worker thread started (every thread\'s file read), the walk not cut', w1);
ok(listed(tr1, S1.kid), 'treeOf, the hub\'s form its five callers read (a job\'s kill and stop, the jump\'s kill, a session\'s end and its master\'s wrapper), lists it', tr1.map((m) => m.pid));
const TW = load(twinOf(WRAP));
ok(!!TW.threadKidsOf && listed(TW.childTreeOf(S1.k.pid).rows, S1.kid), 'the shipped twin in data/bin/job-wrapper.js (the wrapper\'s stop step and its record walk) lists it', TW.childTreeOf(S1.k.pid));
const r1 = RED.childTreeOf(S1.k.pid);
ok(!listed(r1.rows, S1.kid), 'RED CONTROL (a copy with the release\'s read: the main thread\'s file alone): the child is not listed — the miss the real kill met', r1);
const sc = PI.membersOf({ mark: `VS_B3380_MARK=${S1.token}`, first: [S1.k.pid], firstOnly: true });
ok(sc.some((m) => m.pid === S1.kid), 'the marked member scan, its first candidates alone (firstOnly): the worker thread\'s child is a member (主开发 r14263 (1a))', sc.map((m) => m.pid));
const SCAN_CURE = "    { const k = threadKidsOf(p, { procRoot: root, deadline: tc + maxMs }); if (k.cut) cut = true; for (const c of k.kids) if (c !== process.pid) queue.push(c); }   // B-3380 (主开发 r14263 (1a)): every thread's children file";
const SCAN_RELEASE = "    try { for (const c of fs.readFileSync(`${root}/${p}/task/${p}/children`, 'utf8').split(/\\s+/)) if (/^\\d+$/.test(c) && Number(c) !== process.pid) queue.push(Number(c)); } catch { }";
ok(PISRC.split(SCAN_CURE).length === 2, 'ANCHOR: the scan\'s candidate read stands once (the red copy below restores the release\'s)');
const RED_SCAN = MJ.load('src/proc-identity.js', anchored(PISRC, SCAN_CURE, SCAN_RELEASE, 'b3380-scan-release'), 'b3380-scan-release');
const rs = RED_SCAN.membersOf({ mark: `VS_B3380_MARK=${S1.token}`, first: [S1.k.pid], firstOnly: true });
ok(!rs.some((m) => m.pid === S1.kid), 'RED CONTROL (r14269 (2), a copy of the module whose scan reads the release\'s one file): the worker thread\'s child is no member — a stop with firstOnly would leave it running', rs.map((m) => m.pid));

console.log('§2 the jump\'s kill road (killWithDescendants) with such a parent');
const S2 = await parentScene('kill-red');
const redPI = { ...PI, treeOf: (roots) => { const t = RED.childTreeOf(Number(roots[0])); const out = t.rows.map(([pid]) => PI.identityOf(pid)).filter(Boolean); out.cut = t.cut; return out; } };
const kr = S2.kid > 1 ? JK.killWithDescendants(S2.k, { PI: redPI }) : null;
await sleep(150);
ok(!!kr && kr.killed === true && kr.listed === 0 && PI.aliveIdentity(S2.kidId) === true, 'RED CONTROL (the same road over the release\'s walk): the parent ended by its handle, «0 it started listed», its worker thread\'s child alive — the real run\'s fact', { kr, alive: S2.kidId ? PI.aliveIdentity(S2.kidId) : null });
const kg = S1.kid > 1 ? JK.killWithDescendants(S1.k, { PI }) : null;
const gone = S1.kidId ? await until(() => PI.aliveIdentity(S1.kidId) !== true, 3000) : false;
ok(!!kg && kg.killed === true && kg.listed >= 1 && kg.ended >= 1 && gone, 'the kill road: the parent ended by its handle, listed at least one, the worker thread\'s child ended by identity and gone', { kg, gone });

console.log('§3 a stand-in table: a thread\'s child; the thread bound and the time bound, each a cut; a folder that lists nothing');
const FP = path.join(D, 'fakeproc');
const fake = (pid, { tasks = { [pid]: [] }, start = 500 } = {}) => {
  for (const [tid, kids] of Object.entries(tasks)) { fs.mkdirSync(path.join(FP, String(pid), 'task', String(tid)), { recursive: true }); fs.writeFileSync(path.join(FP, String(pid), 'task', String(tid), 'children'), kids.length ? kids.join(' ') + ' ' : ''); }
  fs.writeFileSync(path.join(FP, String(pid), 'stat'), `${pid} (made-up) S 1 ${pid} ${Array(16).fill(0).join(' ')} ${start} 0 0\n`);
};
fake(7001, { tasks: { 7001: [], 7002: [], 7003: [7004] } }); fake(7004);
fake(7101, { tasks: { 7101: [7102] } }); fake(7102);
const all = PI.childTreeOf(7001, { procRoot: FP });
ok(listed(all.rows, 7004) && all.cut === false, 'a child under the third thread\'s file is listed, the walk whole', all);
ok(!listed(RED.childTreeOf(7001, { procRoot: FP }).rows, 7004), 'RED CONTROL (the release\'s read): it is not');
const byTasks = PI.childTreeOf(7001, { procRoot: FP, maxTasks: 2 });
ok(byTasks.cut === true && !listed(byTasks.rows, 7004), 'past the thread bound (two threads read of three): a CUT, said — the third thread\'s child unread', byTasks);
const byTime = PI.childTreeOf(7001, { procRoot: FP, maxMs: -1 });
ok(byTime.cut === true && !listed(byTime.rows, 7004), 'past the walk\'s own time: the main thread\'s file read, no other thread — a CUT, said', byTime);
const emptyList = load(twinOf(PISRC), { ...fs, readdirSync: (p, ...a) => (String(p).endsWith('/task') ? [] : fs.readdirSync(p, ...a)) });
const fb = emptyList.childTreeOf(7101, { procRoot: FP });
ok(listed(fb.rows, 7102) && fb.cut === false, 'a task folder that lists nothing (a stand-in\'s answer for a made-up process): the main thread\'s file alone — the release\'s read', fb);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
