#!/usr/bin/env node
// test-store-writer-exit-hang — A STOP WRITES THE HEALTHY FILES BEFORE IT WAITS FOR THE ONE THAT HANGS (主开发 r18853; lane lg-store-writes).
// FAST, in process: the store writer (src/store-writer.js) over a stand-in thread that runs the REAL worker's answer (serve) and holds the
// jobs of the files named by a hold file; each law with its red (a copy). The exit blocks the thread it runs on: each stop has a
// thread of its own (scripts/fixtures/store-stop-scene.cjs), several side by side, and in each a HELPER THREAD looks at the disk
// meanwhile: once every file the leg calls healthy holds its newest state it writes that down and lifts the hold; when they do not come it
// lifts the hold after a backstop, and says so. The verdict is WHO let go and what was on disk then, never a time. The writer's clock runs
// ten times as fast as the wall (its second is a tenth).
//   ① a paced file's write hangs when the stop begins: every other file of all three lanes, of both passes, is on disk meanwhile; the hung file's
//      newer state is written after its own write ended, never beside it (RED: the exit that waits in place; RED: no fence at the exit)
//   ② a person's act hangs in the first pass, begun by the exit itself: the other act is on disk, the pass goes on after a third of the stop's
//      grace and names the hung one, the last pass writes the rest, then waits for it (RED: a first pass that waits without a bound); while the
//      first pass waits, a file on a queue where nothing hangs is written (RED: it waits too); one that lands within the third goes, with its
//      newest state, before the rest of its queue; each pass that waited says for whom and what became of it, in one line
//   ③ more writes hang than a lane may set aside: the other lanes' files are written meanwhile, and the lane goes on as soon as ANY of them ended
//      (RED: they are waited for one after the other)
//   ④ a removal hangs: the files are written meanwhile, and its answer is its own (RED: a removal is never set aside)
//   ⑤ the stop ends by itself: a write that fails after more than its second is named once, not begun again for ever; a file that changes again at
//      every one of its slow writes is written five times, then named (RED each: the bound taken away; the scene ends after seven); a file that
//      failed once and landed late is not called lost (RED: judged by its count of failures as it was)
//   ⑥ what cannot be made again goes first when a lane comes free: before a job made earlier for a lesser file (RED: made jobs first), and
//      where the lane comes free in the middle of a round (RED: the store that happens to find it free takes it)
// Run: node scripts/test-store-writer-exit-hang.mjs
import './scratch.mjs';   // FIRST: the re-home comes before any module of the tree
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const SRC = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'store-exit-hang-')), M = mutantCopies('store-exit-hang', REPO), J = (x) => JSON.stringify(x);
const PRODUCT = path.join(REPO, 'src/store-writer.js');
// each stop on a thread of its own (scripts/fixtures/store-stop-scene.cjs: the stand-in storage, the helper, the stop itself), five side by side
let out = 0; const line = [];
const stop = async (writer, tag, scene) => {
  if (out >= 5) await new Promise((r) => line.push(r)); else out++;
  const dir = path.join(T, tag); fs.mkdirSync(dir);
  const w = new Worker(path.join(REPO, 'scripts/fixtures/store-stop-scene.cjs'), { workerData: { dir, writer, scene } });
  try { const r = await new Promise((res, rej) => { w.once('message', res); w.once('error', rej); w.once('exit', (c) => rej(new Error(`the scene's thread ended (${c})`))); }); if (r.error) throw new Error(r.error); return r; }
  finally { w.removeAllListeners('exit'); w.on('exit', () => { }); await w.terminate(); const next = line.shift(); if (next) next(); else out--; }
};
// the parts run side by side; their checks are said in order once all are home
const parts = [], part = (title, fn) => { const rows = [], p = { title, rows }; parts.push(p); p.done = fn((...a) => rows.push(a)).catch((e) => rows.push([false, 'a scene of this part threw', String((e && e.stack) || e)])); };
const RED = 700;   // a red's backstop: its files cannot come while the hold stands, however long
const act = { opts: { rank: 0, urgent: true } }, answers = { opts: { answers: true } }, log = { append: true, opts: { mode: 0o600 } };
const copy = (tag, a, b) => M.write('src/store-writer.js', anchored(SRC, a, b, tag), tag);
const IN_PLACE = ["if (settleInflight(l, Math.min(deadline, Math.max(now(), f.startedAt + SIDELINE_AFTER_MS)), 'the exit')) {", "if (settleInflight(l, deadline, 'the exit')) {"];
const begins = (r, n) => r.events.filter((e) => e === `begin ${n}`).length;

try {
  part('① a paced file\'s write hangs when the stop begins', async (tell) => {
    const healthy = { 'act.json': 'a', 'list.json': 'l', 'told.json': 't', 'log.txt': 'x\n' };
    const scene = { hang: ['hung.json'], before: [['hung.json', 'one']], owed: [['hung.json', 'two'], ['list.json', 'l'], ['told.json', 't', answers], ['log.txt', 'x\n', log], ['act.json', 'a', act]], steps: [{ files: healthy, lift: ['hung.json'] }] };
    const gIs = stop(PRODUCT, 'one', scene);
    const of = (r) => r.events.filter((e) => e.endsWith(' hung.json')).map((e) => e.split(' ')[0]).join(' ');
    const rIs = stop(copy('in-place', ...IN_PLACE), 'one-red', { ...scene, backstop: RED });
    const nfIs = stop(copy('no-fence', '!isLeft(s) && !holder(s.file) &&', '!isLeft(s) &&'), 'one-red-fence', { ...scene, backstop: RED });
    const [g, r, nf] = await Promise.all([gIs, rIs, nfIs]);
    tell(J(g.missing) === '[[]]' && g.left.length === 0 && J(g.files) === J({ 'hung.json': 'two', 'list.json': 'l', 'told.json': 't', 'log.txt': 'x\n', 'act.json': 'a' }), '① while one file\'s write hung, the stop wrote every other file of the three lanes and the two passes; then the hung file\'s newest state, nothing left', g);
    tell(of(g) === 'begin end begin end', '① the hung file had one hand at a time: its newer state was begun after its older write ended', of(g));
    tell(J(r.missing) === J([Object.keys(healthy)]), '① RED (the exit waits in place for what hangs, the release\'s order): none of the others was on disk while it hung', r);
    tell(of(nf).startsWith('begin begin'), '① RED (no fence at the exit): a second write of the hung file was begun while the first still hung', of(nf));
  });

  part('② a person\'s act hangs in the first pass', async (tell) => {
    const scene = { hang: ['hung-act.json'], owed: [['hung-act.json', 'h', act], ['big-act.json', 'b'.repeat(4000), act], ['list.json', 'l'], ['told.json', 't', answers]], graceMs: 30000, steps: [{ files: { 'big-act.json': 'b'.repeat(4000), 'list.json': 'l', 'told.json': 't' }, lift: ['hung-act.json'] }] };
    const brief = (r) => ({ waits: r.waits, missing: r.missing, atFirst: r.atFirst, left: r.left, hung: r.files['hung-act.json'], line: r.line });
    const gIs = stop(PRODUCT, 'two', scene);
    const idleIs = stop(copy('rest-waits', '&& oneOfTheRest()) continue;', '&& false) continue;'), 'two-idle', scene);
    // it lands within the third, changed meanwhile: its newest state is on disk before the first pass is over, before the rest of its queue
    const backIs = stop(PRODUCT, 'two-back', { hang: ['hung-act.json'], before: [['hung-act.json', 'h1', act]], owed: [['hung-act.json', 'h2', act], ['list.json', 'l'], ['told.json', 't', answers]], steps: [{ files: { 'told.json': 't' }, lift: ['hung-act.json'] }] });
    const rIs = stop(copy('first-no-bound', 'const until = exited ? deadline : Math.min(deadline, (exitFrom != null ? exitFrom : t0) + syncBound),', 'const until = deadline,'), 'two-red', { ...scene, backstop: RED });
    const [g, idle, back, r] = await Promise.all([gIs, idleIs, backIs, rIs]);
    tell(J(g.missing) === '[[]]' && J(g.atFirst) === J({ left: ['hung-act.json'], steps: 0, onDisk: ['big-act.json', 'told.json'] }) && g.left.length === 0 && g.files['hung-act.json'] === 'h', '② the first pass wrote the other act and, while it waited, the file on the queue where nothing hangs; it named the hung one and went on; the last pass wrote the rest, then waited for it: nothing left', brief(g));
    tell(J(g.waits) === J(["[store-write] the exit's first pass (what cannot be made again) waited N s for 1 write that hung: hung-act.json still held — the last pass waits for what is still held", "[store-write] the exit's last pass waited N s for 1 write that hung: hung-act.json landed"]), '② one line of each pass that waited: for which file, and what became of it', g.waits);
    tell(J(idle.atFirst.onDisk) === J(['big-act.json']), '② RED (the rest waits with the first pass): the file on the healthy queue was not on disk when the first pass went on', brief(idle));
    tell(J(back.atFirst) === J({ left: [], steps: 1, onDisk: ['hung-act.json', 'told.json'] }) && back.files['hung-act.json'] === 'h2' && back.events.filter((e) => /^begin (hung-act|list)/.test(e)).join() === 'begin hung-act.json,begin hung-act.json,begin list.json' && /hung: hung-act\.json landed$/.test(back.waits.join()) && back.waits.length === 1,
      '② it lands while the first pass waits: the wait ends there, its newest state is written before the rest of its queue, and the line says it landed', back);
    tell(!/NOT written/.test(g.line), '② the exit\'s one line does not call the late one lost', g.line);
    tell(J(r.missing) === J([['list.json']]) && r.atFirst.steps === 1, '② RED (the first pass waits without a bound): what the last pass owes was not on disk while the act hung', brief(r));
  });

  part('③ more writes hang than a lane may set aside', async (tell) => {
    const LIMIT = ['EXIT_ASIDE_MAX = 8;', 'EXIT_ASIDE_MAX = 1;'], few = anchored(SRC, ...LIMIT, 'one-aside');
    const scene = { hang: ['h1.json', 'h2.json'], owed: [['h1.json', '1'], ['h2.json', '22'], ['list.json', 'l'.repeat(50)], ['told.json', 't', answers], ['log.txt', 'x\n', log]],
      steps: [{ files: { 'told.json': 't', 'log.txt': 'x\n' }, lift: ['h2.json'] }, { files: { 'list.json': 'l'.repeat(50) }, lift: ['h1.json'] }] };
    const gIs = stop(M.write('src/store-writer.js', few, 'one-aside'), 'three', scene);
    const rIs = stop(M.write('src/store-writer.js', anchored(few, 'while (!cells.some(jobEnded)) {', 'while (!jobEnded(cells[0])) {', 'one-after-other'), 'one-after-other'), 'three-red', { ...scene, backstop: RED });
    const other = { ...scene, steps: [{ files: { 'told.json': 't', 'log.txt': 'x\n' }, lift: ['h1.json'] }, { files: { 'list.json': 'l'.repeat(50) }, lift: ['h2.json'] }] };
    const g2Is = stop(M.write('src/store-writer.js', few, 'one-aside'), 'three-b', other);
    const r2Is = stop(M.write('src/store-writer.js', anchored(few, 'else if (!l.inflight.unlink || behind(l)) free(l); }', 'else if (!stuck.has(l)) free(l); }', 'stuck-for-good'), 'stuck-for-good'), 'three-b-red', { ...other, backstop: RED });
    const [g, r, g2, r2] = await Promise.all([gIs, rIs, g2Is, r2Is]);
    tell(J(g.missing) === '[[],[]]' && g.left.length === 0 && g.files['h1.json'] === '1', '③ with one lane stuck the other lanes\' files were written; the second hung write ended first, and the lane went on while the first still hung', g);
    tell(J(r.missing) === J([[], ['list.json']]), '③ RED (one after the other): the lane stood behind the first though the second had ended', r);
    tell(J(g2.missing) === '[[],[]]' && g2.left.length === 0 && g2.files['h2.json'] === '22', '③ the one set aside ended first: its place is free, the lane\'s own hung write goes there and the lane goes on', g2);
    tell(J(r2.missing) === J([[], ['list.json']]), '③ RED (a lane once stuck stays so): it stood though a place had come free', r2);
  });

  part('④ a removal hangs when the stop begins', async (tell) => {
    const scene = { hang: ['jobs.lock'], removal: 'jobs.lock', owed: [['list.json', 'l'], ['act.json', 'a', act]], steps: [{ files: { 'act.json': 'a', 'list.json': 'l' }, lift: ['jobs.lock'] }] };
    const gIs = stop(PRODUCT, 'four', scene);
    const rIs = stop(copy('no-removal-aside', '    if (!f || !w || l.feed || (l.sidelined || []).length >= max) return false;', '    if (!f || !w || l.feed || f.unlink || (l.sidelined || []).length >= max) return false;'), 'four-red', { ...scene, backstop: RED });
    const [g, r] = await Promise.all([gIs, rIs]);
    tell(J(g.missing) === '[[]]' && g.removed && g.removed.removed === true && g.there === false, '④ the files were written while a removal hung; its answer is its own: removed', g);
    tell(J(r.missing) === J([['act.json', 'list.json']]), '④ RED (a removal is never set aside): nothing was written while it hung', r);
  });

  part('⑤ the stop ends by itself', async (tell) => {
    const bad = { slow: { 'bad.json': 150 }, fail: { 'bad.json': 6 }, owed: [['bad.json', 'b'], ['list.json', 'l']], steps: [{ files: { 'list.json': 'l' }, lift: [] }] };
    const gIs = stop(PRODUCT, 'five', bad);
    const rIs = stop(copy('fails-again', 'else if (begun.has(s.file) || (!s.dirty && !s.forgotten)) failed(s); };', '};'), 'five-red', bad);
    const busy = { slow: { 'busy.json': 150 }, again: 6, owed: [['busy.json', 'v']], steps: [{ files: {}, lift: [] }] };
    const g2Is = stop(PRODUCT, 'five-b', busy);
    const r2Is = stop(copy('no-most', ' && (made.get(s.file) || 0) < most;', ';'), 'five-b-red', busy);
    // no place aside at all: the late write ends while the other lane has its second, and the next round finds it ended (`exitLast`: the last pass's alone)
    const none = anchored(SRC, 'EXIT_ASIDE_MAX = 8;', 'EXIT_ASIDE_MAX = 0;', 'none-aside'), late = { slow: { 'late.json': 375, 'told.json': 600 }, speed: 4, fail: { 'late.json': 1 }, owed: [['late.json', 'x', act], ['told.json', 't', { opts: { answers: true, exitLast: true } }]], steps: [{ files: {}, lift: [] }] };
    const g3Is = stop(M.write('src/store-writer.js', none, 'none-aside'), 'five-c', late);
    const r3Is = stop(M.write('src/store-writer.js', anchored(none, 's.failures <= n0 &&', 's.failures === n0 &&', 'count-as-it-was'), 'count-as-it-was'), 'five-c-red', late);
    const [g, r, g2, r2, g3, r3] = await Promise.all([gIs, rIs, g2Is, r2Is, g3Is, r3Is]);
    tell(begins(g, 'bad.json') === 1 && J(g.left) === '["bad.json"]' && /NOT written: bad\.json — the write failed \(EIO; 1 attempt\)/.test(g.line) && g.files['list.json'] === 'l', '⑤ a write that failed after its second was begun once and is named in the one line, by its code', g);
    tell(begins(r, 'bad.json') === 5, '⑤ RED (its failure not named): begun again and again, until the count of its writes ends it', begins(r, 'bad.json'));
    tell(begins(g2, 'busy.json') === 5 && /busy\.json — it changed again during the exit.s last pass 5 times/.test(g2.line), '⑤ a file that changes again at every slow write is written five times, then named', g2);
    tell(begins(r2, 'busy.json') === 7, '⑤ RED (no count): written as often as it changed', begins(r2, 'busy.json'));
    tell(begins(g3, 'late.json') === 2 && g3.files['late.json'] === 'x' && g3.left.length === 0 && !/NOT written/.test(g3.line), '⑤ an act that failed in the first pass and landed late in the last one: on disk, and the one line does not call it lost', g3);
    tell(r3.files['late.json'] === 'x' && J(r3.left) === '["late.json"]', '⑤ RED (its failures judged as they were): named NOT written though it is on disk', r3);
  });

  part('⑥ what cannot be made again goes first when a lane comes free', async (tell) => {
    const few = anchored(SRC, 'EXIT_ASIDE_MAX = 8;', 'EXIT_ASIDE_MAX = 1;', 'one-aside'), a2 = (t) => ['act.json', t, act];
    // the act wrote before (its lane is known: it stays owed behind its stuck lane), the list never did (its job is made, and stands there first)
    const scene = { settled: [a2('0')], hang: ['h1.json', 'h2.json'], owed: [['h1.json', '1', act], ['h2.json', '22', act], a2('a'), ['list.json', 'l', { mark: 'list-made' }]], graceMs: 3000, steps: [{ files: { 'list-made': '1' }, after: 150, lift: ['h2.json', 'h1.json'] }] };
    const order = (r) => r.events.filter((e) => /^begin (act|list)\.json$/.test(e)).slice(1).map((e) => e.split(' ')[1]).join(' ');
    const gIs = stop(M.write('src/store-writer.js', few, 'one-aside'), 'six', scene);
    const rIs = stop(M.write('src/store-writer.js', anchored(few, 'const turn = (s) => (s.rank === 0) === first;', 'const turn = () => first;', 'made-first'), 'made-first'), 'six-red', scene);
    // the lane's hung write lets go when the other lane's begins, and ends within that one's second: the lane is free in the middle of the round
    const none = anchored(SRC, 'EXIT_ASIDE_MAX = 8;', 'EXIT_ASIDE_MAX = 0;', 'none-aside'), mid = { settled: [a2('0')], hang: ['h1.json'], slow: { 'told.json': 400 }, lifts: { 'told.json': 'h1.json' }, speed: 4, owed: [['h1.json', '1', act], a2('a'), ['told.json', 't', answers], ['list.json', 'l']], graceMs: 300, steps: [{ files: {}, lift: [] }] };
    const g2Is = stop(M.write('src/store-writer.js', none, 'none-aside'), 'six-b', mid);
    const r2Is = stop(M.write('src/store-writer.js', anchored(none, 'if (stuck.has(l) || !free(l)) {', 'if (!free(l)) {', 'finds-it-free'), 'finds-it-free'), 'six-b-red', mid);
    const [g, r, g2, r2] = await Promise.all([gIs, rIs, g2Is, r2Is]);
    tell(order(g) === 'act.json list.json' && g.left.length === 0, '⑥ the lane free again: the act, then the list made before it', order(g));
    tell(order(r) === 'list.json act.json', '⑥ RED (made jobs first): the act stood behind the list', order(r));
    tell(order(g2) === 'act.json list.json' && g2.left.length === 0, '⑥ the lane free in the middle of a round: the list waits for the next one, the act goes first', order(g2));
    tell(order(r2) === 'list.json act.json', '⑥ RED (whoever finds the lane free): the act stood behind the list', order(r2));
  });

  for (const p of parts) { await p.done; console.log(p.title); for (const row of p.rows) ok(...row); }
} finally { fs.rmSync(T, { recursive: true, force: true }); }
report();
