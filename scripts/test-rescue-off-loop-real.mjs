#!/usr/bin/env node
// test-rescue-off-loop-real — the rescue off the loop's legs that START A REAL PROGRAM OR HOLD A REAL BOUND FOR SECONDS, split VERBATIM out of
// test-rescue-off-loop by measure (主开发 r10920, the road of r10875: the whole suite read 19600 / 19572 ms alone and QUIET at b84eed930; a
// clock commit placed the seconds), lane bl-scratch. HEAVY: ① THE HOLDER CHECK through the REAL starter, its tool a stand-in on PATH (a real
// program, its own bound); ③ ONE RESCUE OF A FILE AT A TIME and M2 one rescue at a time on this hub — the REAL pool's one worker against
// real bounds, a paced copy racing a second press (the scene IS that timing: a held seam would replace the pool it judges), with R3's busy
// words; ④ WHAT A HUB ENDED MID-RESCUE LEAVES — a node child rescuing with a paced copy, killed while its backup is staged; ⑩ THE CAP AND
// THE HOOK through a REAL thread held in the kernel (a FIFO no one writes), and L1 / L2 — a REAL worker's sync held past the swap's bound,
// then released (no rename; RED: the word not read, the rename lands after the person was told), a healthy swap never stopped by the word,
// the rename already in flight said. Each with its RED in a copy; the laws are as test-rescue-off-loop's head states them.
// Run: node scripts/test-rescue-off-loop-real.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(path.join(REPO, 'package.json'));
let pass = 0, fail = 0;
const ok = (c, n, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail ? `\n      ${String(detail).slice(0, 1500)}` : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TS_REL = 'src/transcript-service.js', RW_REL = 'src/transcript-rescue-worker.js';
const TSM = require(path.join(REPO, TS_REL));
const RWS = fs.readFileSync(path.join(REPO, RW_REL), 'utf8'), TSS = fs.readFileSync(path.join(REPO, TS_REL), 'utf8');
const MR = mutantCopies('rescue-off-loop-real', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rescue-off-loop-real-'));
const HOME = path.join(tmp, 'home'), PROJ = path.join(HOME, '.claude', 'projects', '-tmp-x');
fs.mkdirSync(PROJ, { recursive: true });
process.env.HOME = HOME;   // the transcript is found under $HOME/.claude/projects
const PATH0 = process.env.PATH || '';
let seq = 0;
/** one transcript: a small record, an oversized one, a small one — then `pad` bytes of small records */
function scene(pad = 0) {
  const cid = `11111111-2222-3333-4444-${String(++seq).padStart(12, '0')}`, fp = path.join(PROJ, cid + '.jsonl');
  const rec = (u, p, text) => JSON.stringify({ type: 'user', uuid: u, parentUuid: p, sessionId: cid, message: { role: 'user', content: [{ type: 'text', text: text || 'ok' }] } });
  let bytes = [rec('u1', null), rec('u2', 'u1', 'M'.repeat(12 * 1024)), rec('u3', 'u2')].join('\n') + '\n';
  for (let k = 0; bytes.length < pad; k++) bytes += rec(`p${k}`, 'u3', 'p'.repeat(900)) + '\n';
  fs.writeFileSync(fp, bytes);
  return { cid, fp, bytes, ref: { sessionId: cid, cwd: '/tmp/x', backend: 'claude' } };
}
const svc = TSM.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
const OPT = { maxLineBytes: 4096 };
const left = (s) => fs.readdirSync(PROJ).filter((n) => n.startsWith(path.basename(s.fp) + '.'));
const tryRescue = async (s, opt = {}, viaSvc = svc) => { try { return { r: await viaSvc.rescue(s.ref, { ...OPT, ...opt }) }; } catch (e) { return { err: e }; } };
/** a stand-in fuser on PATH (the starter carries this process's PATH to its child): `body` is its shell text */
const standIn = (body) => { const bin = fs.mkdtempSync(path.join(tmp, 'bin-')); fs.writeFileSync(path.join(bin, 'fuser'), `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return bin; };
const withPath = async (p, fn) => { process.env.PATH = p; try { return await fn(); } finally { process.env.PATH = PATH0; } };
const nobody = async () => ({ started: true, code: 1, stdout: '', stderr: '' });
const W = require(path.join(REPO, RW_REL));
const isTmp = (n) => /\.rescue-tmp(-\d+)?$/.test(n);   // r10792 R1: a rescue's temp has a name of its own (a hub before it: the one shared name)
const inPlace = (wm = W, wrap = null) => async (op, q) => { const m = typeof wm === 'string' ? require(wm) : wm; if (wrap) { const v = await wrap(op, q); if (v !== undefined) return v; } return m.runOp(op, q).result; };

console.log('① the holder check — through the hub\'s starter, its tool a stand-in');
{
  const NOBODY = standIn('exit 1'), HOLDER = standIn('echo 4242; exit 0'), SLOW = standIn('sleep 5'), EMPTY = fs.mkdtempSync(path.join(tmp, 'bin-empty-'));
  const a = scene(), ra = await withPath(`${NOBODY}${path.delimiter}${PATH0}`, () => tryRescue(a));
  ok(!ra.err && !!ra.r && ra.r.replaced === 1 && !left(a).some((n) => isTmp(n) || n.endsWith('.stage')), `nobody (fuser's own exit 1) → rescued (${ra.err ? ra.err.message : `replaced ${ra.r.replaced}`})`);
  const b = scene(), rb = await withPath(`${HOLDER}${path.delimiter}${PATH0}`, () => tryRescue(b));
  ok(!!rb.err && rb.err.code === 'holder' && /a process is still writing this transcript — terminate the session first, then rescue \(process 4242/.test(rb.err.message) && fs.readFileSync(b.fp, 'utf8') === b.bytes && !left(b).length,
    'a holder (exit 0, its pid) → refused as today, named — nothing made', rb.err && rb.err.message);
  const c = scene(), rc = await withPath(EMPTY, () => tryRescue(c));
  ok(!!rc.err && rc.err.code === 'holder-tool-absent' && /this machine has no fuser — the rescue needs it/.test(rc.err.message) && /shipped image carries it; a bare install may not/.test(rc.err.message) && !/pressing Rescue again may answer/.test(rc.err.message) && !left(c).length,
    'the tool ABSENT → refused by its name, what the rescue needs it for and where it comes from — one sentence, its own cause', rc.err && rc.err.message);
  const d = scene(), t0 = Date.now(), rd = await withPath(`${SLOW}${path.delimiter}${PATH0}`, () => tryRescue(d, { bounds: { holderMs: 300 } })), took = Date.now() - t0;
  ok(!!rd.err && rd.err.code === 'holder-no-answer' && /fuser did not answer within 0\.3 s and was ended at its bound/.test(rd.err.message) && /pressing Rescue again may answer/.test(rd.err.message) && !left(d).length,
    `past its bound → refused, said so, pressing again may answer (answered in ${took} ms, said and not judged: the refusal names its bound)`, rd.err && rd.err.message);
  // a tool that never ended at its bound (a storage folder): the seam's answer with no late exit — the file's next press is refused at once
  const e = scene(); let late = null; let asked = 0;
  const stuckAsk = async (bin, args, o) => { asked++; late = o.onLateExit; return { started: true, timedOut: true, code: null, signal: 'SIGKILL' }; };
  const e1 = await tryRescue(e, { ask: stuckAsk }), e2 = await tryRescue(e, { ask: stuckAsk });
  if (late) late();
  const e3 = await tryRescue(e, { ask: nobody });
  ok(!!e1.err && e1.err.code === 'holder-no-answer' && !!e2.err && e2.err.code === 'holder-stuck' && /has still not ended/.test(e2.err.message) && asked === 1 && !e3.err && e3.r.replaced === 1,
    'a tool that did not end at its bound: the next press is refused at once (no second stuck tool); its late exit → the next press asks again and rescues', JSON.stringify({ e1: e1.err && e1.err.message, e2: e2.err && e2.err.message, asked, e3: e3.err && e3.err.message }));
  // 主开发 r10557 M1: A TOOL THAT DID DIE AT ITS BOUND — through the REAL starter (a stand-in that outlasts its bound and is ended there —
  // `exec`: the tool itself, no shell child left holding its pipes, which would be a tool still running, truly): the next press asks again;
  // and the starter's own order through the seam (its time-out and the tool's end in ONE read: onTimeout, then the late exit)
  const DIES = standIn('exec sleep 5');
  const f = scene(), f1 = await withPath(`${DIES}${path.delimiter}${PATH0}`, () => tryRescue(f, { bounds: { holderMs: 300 } }));
  await sleep(800);
  const f2 = await withPath(`${NOBODY}${path.delimiter}${PATH0}`, () => tryRescue(f));
  ok(!!f1.err && f1.err.code === 'holder-no-answer' && !f2.err && f2.r.replaced === 1, `r10557 M1 (the real starter — it proves the real starter's own road of a tool ended at its bound; the ORDER's red is the seam leg's, next): the next press asks again and rescues (${f2.err ? f2.err.message : 'rescued'})`, JSON.stringify({ f1: f1.err && f1.err.message, f2: f2.err && f2.err.message }));
  const oneRead = async (bin, args, o) => { try { o.onTimeout?.(4242); } catch { } try { o.onLateExit?.(); } catch { } return { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '' }; };
  const OLD_ORDER = MR.write(TS_REL, anchored(anchored(TSS, "  const markStuck = () => { if (!mark && !ended) { mark = { at: Date.now() }; STUCK.set(fp, mark); } };", "  const markStuck = () => { STUCK.set(fp, { at: Date.now() }); };", 'the mark only where its end has not come'),
    "onTimeout: markStuck, onLateExit: ends, onLost: ends,", "onLateExit: () => { STUCK.delete(fp); },", 'the mark heard in its order'), 'mark-after-the-wait');
  const svcOld = require(OLD_ORDER).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const g = scene(), g1 = await tryRescue(g, { ask: oneRead }), g2 = await tryRescue(g, { ask: nobody });
  const h = scene(), h1 = await tryRescue(h, { ask: oneRead }, svcOld), h2 = await tryRescue(h, { ask: nobody }, svcOld);
  ok(!!g1.err && g1.err.code === 'holder-no-answer' && !g2.err && !!h2.err && h2.err.code === 'holder-stuck' && /has still not ended/.test(h2.err.message),
    'r10557 M1 (the starter\'s one read, through the seam): the time-out and the tool\'s end heard in their order — the next press asks again — RED (this tip\'s order, a copy): the file refused for ten minutes as «has still not ended», untrue', JSON.stringify({ g2: g2.err && g2.err.message, h2: h2.err && h2.err.message }));
}

console.log('③ one rescue of a file at a time — and its end on every card');
{
  const a = scene(1024 * 1024);
  const first = tryRescue(a, { ask: nobody, piece: 64 * 1024, paceMs: 100 });
  await sleep(150);
  const view1 = TSM.rescuesView(), second = await tryRescue(a, { ask: nobody });
  const done = await first, view2 = TSM.rescuesView();
  ok(!!second.err && second.err.code === 'rescue-running' && /a rescue of this transcript is already running/.test(second.err.message) && !done.err,
    'a second press while one runs is refused by name; the first ends whole', JSON.stringify({ second: second.err && second.err.message, first: done.err && done.err.message }));
  ok(!!view1[a.cid] && view1[a.cid].state === 'running' && !!view2[a.cid] && view2[a.cid].state === 'ended' && view2[a.cid].outcome && view2[a.cid].outcome.ok === true && view2[a.cid].outcome.replaced === 1,
    'the view every page\'s sessions answer carries: running, then ended WITH its outcome (each card leaves «Rescuing» with it)', JSON.stringify({ view1: view1[a.cid], view2: view2[a.cid] }));
  const svcOf = (rel) => require(rel).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const ONE_CUT = MR.write(TS_REL, anchored(TSS, "    if (on && on.state === 'running') throw before(", "    if (false) throw before(", 'one rescue of a file at a time'), 'two-of-one-file');
  const svc1 = svcOf(ONE_CUT), c = scene(512 * 1024);
  const cFirst = tryRescue(c, { ask: nobody, piece: 64 * 1024, paceMs: 80 }, svc1);
  await sleep(150);
  const cSecond = await tryRescue(c, { ask: nobody }, svc1); await cFirst;
  ok(!cSecond.err || cSecond.err.code !== 'rescue-running', `RED (the one-at-a-time guard cut, a copy): a second press of the same file runs beside the first (${cSecond.err ? cSecond.err.message : 'it ran'})`);
  // 主开发 r10557 M2: ONE RESCUE AT A TIME ON THIS HUB — two conversations, the second's bound shorter than the first's paced copy (the
  // REAL pool, its one worker): the second is refused by name; the first ends whole and true
  const d1 = scene(512 * 1024), d2 = scene(64 * 1024), small = { floorMs: 0, bytesPerMs: Infinity, guardMs: 200 };
  const dFirst = tryRescue(d1, { ask: nobody, piece: 64 * 1024, paceMs: 80 });
  await sleep(200);
  const dSecond = await tryRescue(d2, { ask: nobody, bounds: small }), dDone = await dFirst;
  ok(!!dSecond.err && dSecond.err.code === 'rescue-busy' && /another conversation's transcript is being rescued/.test(dSecond.err.message) && !dDone.err && dDone.r.replaced === 1 && fs.readFileSync(d2.fp, 'utf8') === d2.bytes,
    'r10557 M2: another conversation\'s press while a rescue runs is refused by name; the first ends whole and true', JSON.stringify({ second: dSecond.err && dSecond.err.message, first: dDone.err && dDone.err.message }));
  ok(!!dSecond.err && new RegExp(`\\(conversation ${d1.cid.slice(0, 8)}, since \\d\\d:\\d\\d:\\d\\d UTC; it ends by \\d\\d:\\d\\d:\\d\\d UTC at the latest\\)`).test(dSecond.err.message) && dSecond.err.marked === false,
    'r10792 R3: the busy words can be acted on — which conversation\'s rescue runs, and by when it ends at the latest (each step ends at its own bound: their sum); refused before any mark (R2)', dSecond.err && dSecond.err.message);
  const BUSY_CUT = MR.write(TS_REL, anchored(TSS, '    if (other) {', '    if (false) {', 'one rescue at a time on this hub'), 'two-at-once');
  const svc2 = svcOf(BUSY_CUT), e1s = scene(512 * 1024), e2s = scene(64 * 1024);
  const eFirst = tryRescue(e1s, { ask: nobody, piece: 64 * 1024, paceMs: 80 }, svc2);
  await sleep(200);
  const eSecond = await tryRescue(e2s, { ask: nobody, bounds: small }, svc2), eDone = await eFirst;
  ok(!!eDone.err && fs.readFileSync(e1s.fp, 'utf8') === e1s.bytes, `RED (the guard cut, a copy): the second's bound, counted while it waits on the one worker, ends the FIRST's healthy copy — told «${eDone.err ? eDone.err.message.slice(0, 120) : 'nothing'}»`, JSON.stringify({ first: eDone.err && eDone.err.message, second: eSecond.err && eSecond.err.message }));
}

console.log('④ what a hub ended in the middle of a rescue leaves');
const CHILD = path.join(tmp, 'mid-copy.cjs');
fs.writeFileSync(CHILD, [
  "'use strict';",
  '// a hub ended in the middle of a rescue\'s copy (test-rescue-off-loop ④): this child rescues with a paced copy; its parent ends it (SIGKILL)',
  'const [ts, home, cid] = process.argv.slice(2);',
  'process.env.HOME = home;',
  'const svc = require(ts).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });',
  "svc.rescue({ sessionId: cid, cwd: '/tmp/x', backend: 'claude' }, { maxLineBytes: 4096, ask: async () => ({ started: true, code: 1, stdout: '' }), piece: 64 * 1024, paceMs: 200 }).then(() => process.stdout.write('ENDED\\n'), (e) => process.stdout.write('FAILED ' + e.message + '\\n'));",
  '',
].join('\n'));
async function midCopy(s) {
  const c = spawn(process.execPath, [CHILD, path.join(REPO, TS_REL), HOME, s.cid], { stdio: ['ignore', 'pipe', 'pipe'] });
  let staged = null;
  for (let k = 0; k < 150 && !staged; k++) { await sleep(40); staged = left(s).find((n) => /\.pre-rescue-\d+\.stage$/.test(n) && fs.statSync(path.join(PROJ, n)).size > 0) || null; }
  try { c.kill('SIGKILL'); } catch { }
  await new Promise((r) => c.on('close', r));
  return staged;
}
{
  const a = scene(1024 * 1024), staged = await midCopy(a);
  fs.writeFileSync(path.join(PROJ, path.basename(a.fp) + '.rescue-tmp'), 'half a rewrite');   // a temp of a rescue ended in its rewrite
  const before = left(a), r = await tryRescue(a, { ask: nobody }), after = left(a);
  const backup = after.find((n) => /\.pre-rescue-\d+$/.test(n));
  ok(!!staged && before.includes(staged) && before.includes(path.basename(a.fp) + '.rescue-tmp'), `the child ended while its backup was STAGED (${staged}); a temp of an unended rescue stands beside it too`, JSON.stringify(before));
  ok(!r.err && r.r.replaced === 1 && !after.some((n) => n.endsWith('.stage') || isTmp(n)) && !!backup && fs.readFileSync(path.join(PROJ, backup), 'utf8') === a.bytes && r.r.backup === path.join(PROJ, backup),
    'the next rescue removes both BY THEIR NAMES before its own work, never takes one for its backup (its own is whole), never refuses', JSON.stringify({ err: r.err && r.err.message, after }));
  const b = scene(1024 * 1024), stagedB = await midCopy(b);
  const KEEPS = MR.write(RW_REL, anchored(RWS, "  for (const n of leftoverNames(fp, names)) {", "  for (const n of []) {", 'the leftovers removed by their names'), 'leftovers-kept');
  const rb = await tryRescue(b, { ask: nobody, call: inPlace(KEEPS) });
  ok(!!stagedB && left(b).includes(stagedB), `RED (the worker's removal cut): the stage of the ended rescue still stands after the next (${stagedB})`, JSON.stringify(left(b)));
}

console.log('⑩ the follow\'s follow (主开发 r10792): the must, the shared pool, the late landing, the four required');
{
  const svcOf = (rel) => require(rel).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  /** a seam whose `ops` never answer until released (each release: the hub hears its step's late end) */
  const held = (ops, then = {}) => { const gos = []; const call = inPlace(W, async (op, q) => (ops.includes(op) ? new Promise((res, rej) => { gos.push({ op, q, res, rej }); }) : undefined)); return { call, gos, release: () => { for (const g of gos.splice(0)) { if (then[g.op]) { try { g.res(then[g.op](g.q)); } catch (e) { g.rej(e); } } else g.rej(Object.assign(new Error('released'), { code: 'RELEASED' })); } } }; };
  // THE CAP AND THE HOOK through a REAL thread held in the kernel: the transcript a FIFO no one writes — the backup's open of it never
  // returns; the pool ends its worker at the deadline and COUNTS it until it exits. At the cap another conversation's press is refused with
  // the count; under it, taken (a fresh worker); the FIFO opened for writing lets the thread exit — the pool's hook — one look, told once
  {
    const { spawnSync } = await import('node:child_process');
    const q = scene(), fifo = q.fp; fs.unlinkSync(fifo);
    const mk = spawnSync('mkfifo', [fifo]);
    if (mk.status !== 0) ok(false, 'r10792 P2: the FIFO the cap\'s leg needs could not be made (mkfifo)', String(mk.stderr || mk.error));
    else {
      const POOL0 = { floorMs: 300, bytesPerMs: Infinity, guardMs: 0, endMs: 100 };
      const rq = await tryRescue(q, { ask: nobody, bounds: POOL0 });
      await sleep(400);
      const g1 = scene(), g2 = scene();
      const capped = await tryRescue(g1, { ask: nobody, bounds: { endingCap: 1 } }), again = await tryRescue(q, { ask: nobody, bounds: POOL0 });
      const taken = await tryRescue(g2, { ask: nobody });
      let fd = null; try { fd = fs.openSync(fifo, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch (e) { ok(false, `r10990 W6: the FIFO's write end could not be opened (${(e && (e.code || e.message)) || e}) — the kernel-held thread is not released; the suite says so here instead of hanging at its end`); } if (fd != null) fs.closeSync(fd);
      let vq = null; for (let k = 0; k < 60 && !(vq && vq.outcome && vq.outcome.late); k++) { await sleep(100); vq = TSM.rescuesView()[q.cid]; }
      ok(!!rq.err && rq.err.code === 'backup-no-answer' && !!capped.err && capped.err.code === 'rescue-cap' && /the disk has not answered 1 earlier rescue steps \(their threads are still held; at most 1 stand at once\)/.test(capped.err.message)
        && !!again.err && again.err.code === 'rescue-pending' && !taken.err && taken.r.replaced === 1 && !!vq && /the rescue's backup answered late/.test((vq.outcome && vq.outcome.late) || ''),
        `r10792 P2 + L3 (a REAL thread held in the kernel): at the cap another conversation's press refused with the count; the same file's refused by name; under the cap another's taken on a fresh worker; the thread's exit heard — one look, told once («${vq && vq.outcome && vq.outcome.late}»)`, JSON.stringify({ rq: rq.err && rq.err.message, capped: capped.err && capped.err.message, again: again.err && again.err.code, taken: taken.err && taken.err.message }));
      try { fs.unlinkSync(fifo); } catch { }
    }
  }
  // L1: THE SYNC HELD PAST THE BOUND, then released (a REAL worker: the hub's bound runs while the worker holds) — no rename, the transcript as
  // it was, the late look tells it; L2 the swap's words. RED (the word not read, the worker's copy): the rename lands after the person was told.
  // And a healthy swap is never stopped by the word
  const svcWith = (workerSrc, tag, tsOf = (x) => x) => {   // r10990: `tsOf` — a further change of the hub's copy (the late steps' red)
    const wp = MR.write(RW_REL, workerSrc, tag, workerSrc === RWS ? { same: true } : {});   // r10990: the worker as it is (a deliberate unpatched copy: the hub's copy is the patched one)
    const ts = anchored(anchored(TSS, "const RESCUE_WORKER = path.join(__dirname, 'transcript-rescue-worker.js');", `const RESCUE_WORKER = ${JSON.stringify(wp)};`, 'the worker\'s path'), "workerPath: path.join(__dirname, 'transcript-rescue-worker.js')", 'workerPath: RESCUE_WORKER', 'the pool\'s worker');
    const m = require(MR.write(TS_REL, tsOf(ts), tag + '-hub')); return { m, svc: m.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null }) };
  };
  {
    const SLOW = { swapMs: 300, endMs: 4000 };
    const a = scene(), ra = await tryRescue(a, { ask: nobody, bounds: SLOW, holdSyncMs: 1200 });
    let va = null; for (let k = 0; k < 40 && !(va && va.outcome && va.outcome.late); k++) { await sleep(100); va = TSM.rescuesView()[a.cid]; }
    ok(!!ra.err && ra.err.code === 'swap-no-answer' && /Do not resume this conversation until its folder answers again: lines written before then can be replaced/.test(ra.err.message) && /Its backup is kept/.test(ra.err.message)
      && fs.readFileSync(a.fp, 'utf8') === a.bytes && !left(a).some(isTmp) && !!va && /nothing was replaced — the transcript is as it was/.test((va.outcome && va.outcome.late) || ''),
      `r10792 L1 + L2: a sync held past the swap's bound, then released — no rename (the word read last), the transcript as it was, told once («${va && va.outcome && va.outcome.late}»); its words say what to do`, JSON.stringify({ ra: ra.err && ra.err.message }));
    const WORD_CUT = svcWith(anchored(RWS, '  if (endedNow(ended)) throw drop(endedHere(\'word\'));\n', '', 'the shared word read before the rename'), 'word-unread');
    const b = scene(), rb = await tryRescue(b, { ask: nobody, bounds: SLOW, holdSyncMs: 1200 }, WORD_CUT.svc);
    await sleep(2200);
    ok(!!rb.err && rb.err.code === 'swap-no-answer' && fs.readFileSync(b.fp, 'utf8') !== b.bytes, 'RED (the word not read, the worker\'s copy): the rename LANDED after the person was told the swap did not answer');
    const c = scene(), rc = await tryRescue(c, { ask: nobody, bounds: { swapMs: 3000 }, holdSyncMs: 100 });
    ok(!rc.err && rc.r.replaced === 1, `r10792 L1: a healthy swap is never stopped by the word (set only at a bound that has passed) (${rc.err ? rc.err.message : 'rescued'})`);
    // L2's one case left: the rename call itself in flight lands when the folder answers — the late look says so, told once
    const d = scene(), hd = held(['swap'], { swap: (q) => { fs.renameSync(q.tmp, q.fp); return { sizeAfter: fs.statSync(q.fp).size, closeFaults: [] }; } });
    const rd = await tryRescue(d, { ask: nobody, call: hd.call, bounds: { swapMs: 300 } });
    hd.release(); await sleep(150);
    const vd = TSM.rescuesView()[d.cid];
    ok(!!rd.err && rd.err.code === 'swap-no-answer' && !!vd && /the rewritten transcript took its place when its folder answered/.test((vd.outcome && vd.outcome.late) || '') && fs.readFileSync(d.fp, 'utf8') !== d.bytes,
      `r10792 L2: the one case left — a rename already in flight lands when its folder answers; the late look says which file stands («${vd && vd.outcome && vd.outcome.late}»)`);
  }
  // 主开发 r10990 (REQUIRED): THE LATE STEPS ARE THE REST OF THAT RESCUE — ONE RESCUE AT A TIME, through the REAL pool's one worker. A's
  // transcript is a FIFO no one writes: its backup's open blocks IN THE KERNEL, A ends at its backup's bound and the pool ends that worker
  // (its thread counted until it exits). B — another conversation — presses (again while the pool restarts its worker: its words say so,
  // W7) and runs its paced backup on the fresh worker. ONCE B's backup stage holds bytes (a fact), A's FIFO is opened for writing: A's
  // thread exits MID-B and its late look is heard. HERE it waits for B's end — B rescued whole and told truly, then A's late word told.
  // RED (the tip, a copy: the late look at once, outside the guard): it queues behind B's backup on the one worker and its deadline ends
  // the worker under B — B's rescue refused
  {
    const { spawnSync } = await import('node:child_process');
    const HEARD_NOW = "    w.heard = (why) => { if (w.done) return; w.done = true; LATE_JOBS.push({ ctx, step: name, why, w }); drainLate(); };";
    const HERE = svcWith(RWS, 'late-guarded'), AT_ONCE = svcWith(RWS, 'late-at-once', (t) => anchored(t, HEARD_NOW, "    w.heard = (why) => { if (w.done) return; w.done = true; if (PENDING.get(fp) === w) PENDING.delete(fp); lateLook(ctx, name, why).catch(() => { }); };", 'the late steps one rescue at a time'));
    const staged = (s) => left(s).some((n) => /\.pre-rescue-\d+\.stage$/.test(n) && fs.statSync(path.join(PROJ, n)).size > 0);
    const twoScene = async (S) => {
      const a = scene(), bB = scene(2 * 1024 * 1024), fifo = a.fp; fs.unlinkSync(fifo);
      const mk = spawnSync('mkfifo', [fifo]);
      if (mk.status !== 0) return { formed: false, why: `mkfifo: ${String(mk.stderr || mk.error)}` };
      const A_BOUNDS = { floorMs: 300, bytesPerMs: Infinity, guardMs: 0, endMs: 100, ownMs: 300 };
      const ra = await tryRescue(a, { ask: nobody, bounds: A_BOUNDS }, S.svc);   // ends at its backup's bound, its thread held in the kernel
      let rb = null, presses = 0, pb = null, mid = false;
      for (let k = 0; k < 100 && !mid; k++) {   // B pressed until it runs: in the window of A's worker's end it is refused «press Rescue again» (W7)
        presses++; let done = false; pb = tryRescue(bB, { ask: nobody, piece: 64 * 1024, paceMs: 80 }, S.svc); pb.then(() => { done = true; });
        for (let i = 0; i < 3000 && !done && !mid; i++) { if (staged(bB)) mid = true; else await sleep(5); }   // B's backup under way: a fact
        if (mid) break;
        rb = await pb; if (!(rb.err && rb.err.code === 'rescue-worker-restarting')) break;
        await sleep(20);
      }
      let fd = null; try { fd = fs.openSync(fifo, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch (e) { ok(false, `r10990: A's FIFO could not be opened for writing (${(e && (e.code || e.message)) || e}) — its held thread is not released`); }
      if (fd != null) fs.closeSync(fd);   // A's thread exits now, MID-B
      rb = await pb;
      let va = null; for (let k = 0; k < 100 && !(va && va.outcome && va.outcome.late); k++) { await sleep(100); va = S.m.rescuesView()[a.cid]; }
      const vb = S.m.rescuesView()[bB.cid];
      try { fs.unlinkSync(fifo); } catch { }
      return { formed: mid, ra, rb, presses, va, vb, bChanged: fs.readFileSync(bB.fp, 'utf8') !== bB.bytes };
    };
    const g = await twoScene(HERE), gr = await twoScene(AT_ONCE);
    ok(g.formed && gr.formed && !!g.ra.err && g.ra.err.code === 'backup-no-answer' && !g.rb.err && g.rb.r.replaced === 1 && g.bChanged && !!g.vb && !!g.vb.outcome && g.vb.outcome.ok === true
      && !!g.va && /answered late/.test((g.va.outcome && g.va.outcome.late) || '') && !!gr.rb.err,
      `r10990 THE LATE STEPS, ONE RESCUE AT A TIME (the real pool): A's late look, heard MID-B, waited for B's end — B rescued whole and told truly (${g.rb && g.rb.err ? g.rb.err.message : `replaced ${g.rb && g.rb.r && g.rb.r.replaced}`}; pressed ${g.presses} time(s)), then A's late word told («${g.va && g.va.outcome && g.va.outcome.late}») — RED (the tip, a copy: the late look at once): B «${gr.rb && gr.rb.err ? gr.rb.err.message.slice(0, 140) : 'rescued'}»`,
      JSON.stringify({ g: { formed: g.formed, why: g.why, ra: g.ra && g.ra.err && g.ra.err.code, rb: g.rb && g.rb.err && g.rb.err.message, va: g.va && g.va.outcome }, gr: { formed: gr.formed, rb: gr.rb && gr.rb.err && gr.rb.err.message } }));
  }
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
