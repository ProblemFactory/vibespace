#!/usr/bin/env node
// test-rescue-off-loop — 主开发 r10041 line 7 / r10125 (lane bl-scratch). THE RESCUE OFF THE LOOP: a person's Rescue of a transcript made
// 8 synchronous calls on the hub's loop (fuser under a 3 s bound, a whole-file copy for its backup, the rename and its stats). Now the
// holder question goes through the hub's starter, and the backup and the swap run on the rescue's own worker. Each law of the ruling, a leg:
//   ① THE HOLDER CHECK through the REAL starter, its tool a stand-in on PATH: nobody (exit 1) → rescued; a holder (exit 0, a pid) →
//      refused as today; the tool ABSENT → refused by its name (the rescue needs it; the shipped image carries it, a bare install may
//      not); past its bound → refused, said so («pressing again may answer»); a tool that never ended at its bound (the `ask` seam: no
//      late exit) → the file's next press refused at once, no second stuck tool; its late exit → the next press asks again
//   ② THE HUB's OWN PID (r10125 (i)): left out only where this process holds the file open for READING (the kernel's record of each
//      open); open for WRITING → a holder said as the hub's own; where it cannot tell → a holder too, said so
//   ③ ONE RESCUE OF A FILE AT A TIME (iii): a second press while one runs is refused by name; the view every client's card reads says
//      running, then ended with its outcome
//   ④ WHAT A HUB ENDED MID-RESCUE LEAVES (ii): a child rescuing with a paced copy is ended (SIGKILL) while its backup is STAGED; a temp
//      of a rescue that never ended stands too — the next rescue removes both by their names before its own work, never takes one for a
//      backup, never refuses. RED (the worker's removal cut): the stage still stands
//   ⑤ A FULL DISK DURING THE COPY (iv): said as that (no room for its backup), the stage removed, the transcript as it was — RED (the
//      stage's removal cut): the stage stands. THE BOUND BY SIZE through a seam (a small bound, never a large file): said, the stage
//      removed; the formula read
//   ⑥ THE WHOLE-BYTES LAW AT THE SWAP: the file grown between the rewrite and the swap is not replaced — RED (the swap's check cut): the
//      grown bytes are lost
//   ⑦ THE PIECES BY TEXT: the rescue's own code makes no synchronous call; the device bundle carries neither the worker nor the starter
//      (computed paths); the device agent names no rescue; the presser's page says a reply that never arrived (never a TypeError)
// THE FOLLOW (主开发 r10557, its FULL round), each a leg with its red:
//   M1 the «still not ended» mark and its clearing heard in the order they happen — a tool that DID die at its bound: the next press asks
//      again (through the REAL starter; and the starter's same-read order through the seam — RED: this tip's order, the file refused)
//   M2 one rescue at a time on this hub — another conversation's press refused by name while one runs; the first ends whole and true —
//      RED (the guard cut): the second's bound, counted while it waits on the one worker, ends the first's healthy copy
//   R1 the last look before the rename comes after the temp's sync — RED (this tip's order): a line appended during the sync is lost
//   R2 the backup whole by its count — RED: a short copy taken as the backup;  R3 the rewrite's own bound — RED: the card stays «Rescuing»
//   ⑧ every answer of the holder check through the seam, one table (each «no answer» never nobody); ⑨ the page's half of «the end reaches
//      every card», as behaviour: told once, only where it was seen — RED (each rule cut): a fresh page told, the presser told twice
// THE TIER: fast, standing on the precedent of test-first-ask-children (a fast row that starts the hub's starter and a placed slow child)
// Run: node scripts/test-rescue-off-loop.mjs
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
const MR = mutantCopies('rescue-off-loop', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rescue-off-loop-'));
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
const inPlace = (wm = W, wrap = null) => async (op, q) => { const m = typeof wm === 'string' ? require(wm) : wm; if (wrap) { const v = await wrap(op, q); if (v !== undefined) return v; } return m.runOp(op, q).result; };

console.log('① the holder check — through the hub\'s starter, its tool a stand-in');
{
  const NOBODY = standIn('exit 1'), HOLDER = standIn('echo 4242; exit 0'), SLOW = standIn('sleep 5'), EMPTY = fs.mkdtempSync(path.join(tmp, 'bin-empty-'));
  const a = scene(), ra = await withPath(`${NOBODY}${path.delimiter}${PATH0}`, () => tryRescue(a));
  ok(!ra.err && !!ra.r && ra.r.replaced === 1 && !left(a).some((n) => n.endsWith('.rescue-tmp') || n.endsWith('.stage')), `nobody (fuser's own exit 1) → rescued (${ra.err ? ra.err.message : `replaced ${ra.r.replaced}`})`);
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
  ok(!!f1.err && f1.err.code === 'holder-no-answer' && !f2.err && f2.r.replaced === 1, `r10557 M1 (the real starter): a tool ended at its bound — the next press asks again and rescues (${f2.err ? f2.err.message : 'rescued'})`, JSON.stringify({ f1: f1.err && f1.err.message, f2: f2.err && f2.err.message }));
  const oneRead = async (bin, args, o) => { try { o.onTimeout?.(4242); } catch { } try { o.onLateExit?.(); } catch { } return { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '' }; };
  const OLD_ORDER = MR.write(TS_REL, anchored(anchored(TSS, "  const markStuck = () => { if (!mark && !ended) { mark = { at: Date.now() }; STUCK.set(fp, mark); } };", "  const markStuck = () => { STUCK.set(fp, { at: Date.now() }); };", 'the mark only where its end has not come'),
    "onTimeout: markStuck, onLateExit: () => { ended = true; if (mark && STUCK.get(fp) === mark) STUCK.delete(fp); },", "onLateExit: () => { STUCK.delete(fp); },", 'the mark heard in its order'), 'mark-after-the-wait');
  const svcOld = require(OLD_ORDER).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const g = scene(), g1 = await tryRescue(g, { ask: oneRead }), g2 = await tryRescue(g, { ask: nobody });
  const h = scene(), h1 = await tryRescue(h, { ask: oneRead }, svcOld), h2 = await tryRescue(h, { ask: nobody }, svcOld);
  ok(!!g1.err && g1.err.code === 'holder-no-answer' && !g2.err && !!h2.err && h2.err.code === 'holder-stuck' && /has still not ended/.test(h2.err.message),
    'r10557 M1 (the starter\'s one read, through the seam): the time-out and the tool\'s end heard in their order — the next press asks again — RED (this tip\'s order, a copy): the file refused for ten minutes as «has still not ended», untrue', JSON.stringify({ g2: g2.err && g2.err.message, h2: h2.err && h2.err.message }));
}

console.log('② the hub\'s own pid — left out only where it READS the file');
{
  const SELF = standIn(`echo ${process.pid}; exit 0`), P = `${SELF}${path.delimiter}${PATH0}`;
  const a = scene(); const fdR = fs.openSync(a.fp, 'r');
  const ra = await withPath(P, () => tryRescue(a)); fs.closeSync(fdR);
  ok(!ra.err && !!ra.r && ra.r.replaced === 1, `this process holds it open for READING (fuser names this pid) → not a holder: rescued (${ra.err ? ra.err.message : 'rescued'})`);
  const b = scene(); const fdW = fs.openSync(b.fp, 'a');
  const rb = await withPath(P, () => tryRescue(b)); fs.closeSync(fdW);
  ok(!!rb.err && rb.err.code === 'hub-writes' && /this hub itself has this transcript open for writing/.test(rb.err.message) && fs.readFileSync(b.fp, 'utf8') === b.bytes,
    'open for WRITING in this process → a holder, said as the hub\'s own (the kernel\'s record of the open: /proc/self/fdinfo flags)', rb.err && rb.err.message);
  const c = scene(); const fdC = fs.openSync(c.fp, 'r');
  const rc = await withPath(P, () => tryRescue(c, { call: inPlace(W, async (op) => (op === 'ownOpen' ? { known: false, why: 'this machine keeps no record of its open files (/proc)' } : undefined)) })); fs.closeSync(fdC);
  ok(!!rc.err && rc.err.code === 'hub-holds-unknown' && /could not tell whether for reading or for writing/.test(rc.err.message) && /pressing Rescue again may answer/.test(rc.err.message),
    'where it cannot tell (no /proc — the seam) → a holder too, said so', rc.err && rc.err.message);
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
  const ONE_CUT = MR.write(TS_REL, anchored(TSS, "    if (on && on.state === 'running') throw refused(", "    if (false) throw refused(", 'one rescue of a file at a time'), 'two-of-one-file');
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
  const BUSY_CUT = MR.write(TS_REL, anchored(TSS, '    if (other) throw refused(', '    if (false) throw refused(', 'one rescue at a time on this hub'), 'two-at-once');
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
  ok(!r.err && r.r.replaced === 1 && !after.some((n) => n.endsWith('.stage') || n.endsWith('.rescue-tmp')) && !!backup && fs.readFileSync(path.join(PROJ, backup), 'utf8') === a.bytes && r.r.backup === path.join(PROJ, backup),
    'the next rescue removes both BY THEIR NAMES before its own work, never takes one for its backup (its own is whole), never refuses', JSON.stringify({ err: r.err && r.err.message, after }));
  const b = scene(1024 * 1024), stagedB = await midCopy(b);
  const KEEPS = MR.write(RW_REL, anchored(RWS, "  for (const n of leftoverNames(fp, names)) {", "  for (const n of []) {", 'the leftovers removed by their names'), 'leftovers-kept');
  const rb = await tryRescue(b, { ask: nobody, call: inPlace(KEEPS) });
  ok(!!stagedB && left(b).includes(stagedB), `RED (the worker's removal cut): the stage of the ended rescue still stands after the next (${stagedB})`, JSON.stringify(left(b)));
}

console.log('⑤ a full disk during the copy — and the bound by size, through a seam');
{
  const a = scene(256 * 1024);
  const enospc = (m) => inPlace(m, async (op, q) => {
    if (op !== 'backup') return undefined;
    const w0 = fs.writeSync; let n = 0;
    fs.writeSync = (...x) => { if (++n > 1) throw Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }); return w0(...x); };
    try { return (typeof m === 'string' ? require(m) : m).runOp(op, q).result; } finally { fs.writeSync = w0; }
  });
  const r = await tryRescue(a, { ask: nobody, piece: 64 * 1024, call: enospc(W) });
  ok(!!r.err && r.err.code === 'ENOSPC' && /there is no room on this disk for its backup \(ENOSPC/.test(r.err.message) && /the partial backup was removed; nothing was replaced, the transcript is as it was/.test(r.err.message) && !left(a).length && fs.readFileSync(a.fp, 'utf8') === a.bytes,
    'a full disk in the copy → said as that, the stage removed, the transcript as it was', r.err && r.err.message);
  const STAYS = MR.write(RW_REL, anchored(RWS, "    try { fs.unlinkSync(stage); } catch { }\n    if (!e.stage) e.stage = 'copy';", "    if (!e.stage) e.stage = 'copy';", 'the stage removed on a failed copy'), 'stage-stays');
  const b = scene(256 * 1024), rr = await tryRescue(b, { ask: nobody, piece: 64 * 1024, call: enospc(STAYS) });
  ok(!!rr.err && left(b).some((n) => n.endsWith('.stage')), 'RED (the stage\'s removal cut): the partial stage stands', JSON.stringify(left(b)));
  const c = scene(256 * 1024), rc = await tryRescue(c, { ask: nobody, piece: 64 * 1024, bounds: { floorMs: 0, bytesPerMs: Infinity } });
  ok(!!rc.err && rc.err.code === 'backup-bound' && /its backup was not copied within its bound/.test(rc.err.message) && /pressing Rescue again tries again/.test(rc.err.message) && !left(c).length && fs.readFileSync(c.fp, 'utf8') === c.bytes,
    'THE BOUND BY SIZE, through a seam (a bound of nothing — never a large file): said, the stage removed, the transcript as it was', rc.err && rc.err.message);
  ok(TSM.copyBoundOf(500 * 1048576) === 55000 && TSM.copyBoundOf(0) === 30000, `the bound by its size: 30 s and 1 s for every 20 MB (500 MB → ${TSM.copyBoundOf(500 * 1048576)} ms)`);
}

console.log('⑥ the whole-bytes law at the swap');
{
  const growing = (s) => { let n = 0; return async () => { if (++n === 2) fs.appendFileSync(s.fp, '{"type":"user","late":true}\n'); return { started: true, code: 1, stdout: '' }; }; };
  const a = scene(), r = await tryRescue(a, { ask: growing(a) }), now = fs.readFileSync(a.fp, 'utf8');
  ok(!!r.err && r.err.code === 'RESCUE_MOVED' && /\(the file is \d+ bytes now\) — nothing was replaced, the transcript is as it was/.test(r.err.message) && now.endsWith('"late":true}\n') && !left(a).some((n) => n.endsWith('.rescue-tmp')),
    'a file grown between the rewrite and the swap (its holder check before the swap) is not replaced — its late line kept', r.err && r.err.message);
  const NOLAW = MR.write(RW_REL, anchored(RWS, "  if (st.size !== at.size || st.ino !== at.ino || st.dev !== at.dev) throw", "  if (false) throw", 'the swap\'s whole-bytes check'), 'no-law');
  const b = scene(), rb = await tryRescue(b, { ask: growing(b), call: inPlace(NOLAW) }), nowB = fs.readFileSync(b.fp, 'utf8');
  ok(!rb.err && !nowB.includes('"late":true'), 'RED (the swap\'s check cut): the rewrite is swapped over it — the late line is LOST', rb.err ? rb.err.message : nowB.slice(-80));
}

console.log('⑧ the follow\'s data laws (主开发 r10557 R1 / R2 / R3)');
{
  // R1: a line appended DURING the temp's sync — the last look comes after it, right before the rename
  const appendInSync = (s, m) => inPlace(m, async (op, q) => {
    if (op !== 'swap') return undefined;
    const f0 = fs.fsyncSync; let once = false;
    fs.fsyncSync = (fd) => { const r = f0(fd); if (!once) { once = true; fs.appendFileSync(s.fp, '{"type":"user","late":"during the sync"}\n'); } return r; };
    try { return (typeof m === 'string' ? require(m) : m).runOp(op, q).result; } finally { fs.fsyncSync = f0; }
  });
  const a = scene(), ra = await tryRescue(a, { ask: nobody, call: appendInSync(a, W) }), nowA = fs.readFileSync(a.fp, 'utf8');
  const A0 = '  let h = null; const closeFaults = [];\n', B0 = '  // 主开发 r10557 R1: THE LAST LOOK', C0 = '  try { fs.renameSync(tmp, fp); }';
  const ia = RWS.indexOf(A0), ib = RWS.indexOf(B0), ic = RWS.indexOf(C0);
  const BEFORE_SYNC = MR.write(RW_REL, RWS.slice(0, ia) + RWS.slice(ib, ic) + RWS.slice(ia, ib) + RWS.slice(ic), 'look-before-the-sync');
  const b = scene(), rb = await tryRescue(b, { ask: nobody, call: appendInSync(b, BEFORE_SYNC) }), nowB = fs.readFileSync(b.fp, 'utf8');
  ok(ia > 0 && ib > ia && ic > ib && !!ra.err && ra.err.code === 'RESCUE_MOVED' && nowA.includes('"late":"during the sync"') && !rb.err && !nowB.includes('"late":"during the sync"'),
    `r10557 R1: a line a writer appends DURING the temp's sync is seen by the last look (right before the rename) — not replaced, kept — RED (this tip's order, a copy): replaced, the line LOST`, JSON.stringify({ ra: ra.err && ra.err.message, rb: rb.err && rb.err.message }));
  // R2: a copy that ended short of the size it read at its start
  const shortRead = (m) => inPlace(m, async (op, q) => {
    if (op !== 'backup') return undefined;
    const r0 = fs.readSync; let n = 0;
    fs.readSync = (...x) => (++n > 1 ? 0 : r0(...x));
    try { return (typeof m === 'string' ? require(m) : m).runOp(op, q).result; } finally { fs.readSync = r0; }
  });
  const c = scene(256 * 1024), rc = await tryRescue(c, { ask: nobody, piece: 64 * 1024, call: shortRead(W) });
  const WHOLE_CUT = MR.write(RW_REL, anchored(RWS, "    if (copied < at.size) throw coded(`its backup was copied short (${copied} of ${at.size} bytes)`, 'RESCUE_SHORT', { stage: 'copy' });\n", '', 'the backup whole by its count'), 'short-backup');
  const d = scene(256 * 1024), rd = await tryRescue(d, { ask: nobody, piece: 64 * 1024, call: shortRead(WHOLE_CUT) });
  const dBackup = left(d).find((n) => /\.pre-rescue-\d+$/.test(n));
  ok(!!rc.err && rc.err.code === 'RESCUE_SHORT' && /its backup was copied short/.test(rc.err.message) && !left(c).length && fs.readFileSync(c.fp, 'utf8') === c.bytes && !rd.err && !!dBackup && fs.statSync(path.join(PROJ, dBackup)).size < d.bytes.length,
    'r10557 R2: a backup copied short of the size it read is a failed backup, said, removed, the transcript as it was — RED (the count cut, a copy): the short copy taken as the backup', JSON.stringify({ rc: rc.err && rc.err.message, rd: rd.err && rd.err.message, dBackup }));
  // R3: the rewrite's own bound — its read hung (a stream that never ends): ended at the bound, said, the mark ended
  const { PassThrough } = await import('node:stream');
  const hang = (s) => { const c0 = fs.createReadStream; let held = null; fs.createReadStream = (p, o) => { if (p === s.fp) { held = new PassThrough(); return held; } return c0(p, o); }; return { restore: () => { fs.createReadStream = c0; }, release: () => { if (held) held.end(); } }; };
  const e = scene(), he = hang(e); let re;
  try { re = await tryRescue(e, { ask: nobody, bounds: { rewriteMs: 300 } }); } finally { he.restore(); }
  const ve = TSM.rescuesView()[e.cid];
  ok(!!re.err && re.err.code === 'RESCUE_REWRITE_BOUND' && /its rewrite did not end within its bound/.test(re.err.message) && !!ve && ve.state === 'ended' && !left(e).some((n) => n.endsWith('.rescue-tmp')) && fs.readFileSync(e.fp, 'utf8') === e.bytes,
    'r10557 R3: a rewrite whose read hangs ends at its own bound — said, the temp removed, the transcript as it was, its mark ENDED (no card left «Rescuing»)', JSON.stringify({ re: re.err && re.err.message, ve }));
  const NO_BOUND = MR.write(TS_REL, anchored(TSS, '      await Promise.race([work, new Promise((res, rej) => { rewriteTimer = setTimeout(() => rej(overBound), rewriteMs); })]);', '      await work;', 'the rewrite\'s own bound'), 'rewrite-unbounded');
  const TSNB = require(NO_BOUND), svcNB = TSNB.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const f = scene(), hf = hang(f), pf = tryRescue(f, { ask: nobody, bounds: { rewriteMs: 300 } }, svcNB);
  await sleep(1000);
  const vf = TSNB.rescuesView()[f.cid];
  hf.release(); await pf; hf.restore();
  ok(!!vf && vf.state === 'running', `RED (the bound cut, a copy): a second after its bound the rewrite still waits — the card still «Rescuing» (${vf ? vf.state : 'none'})`);
}

console.log('⑨ every answer of the holder check, one table — and the page\'s half (主开发 r10557, the owed legs)');
{
  const ROWS = [   // [what fuser's ask answered, the answer, the verdict: 'nobody' | a refusal code]
    ['its own exit 1', { started: true, code: 1, stdout: '' }, 'nobody'],
    ['its own exit 0 with a pid', { started: true, code: 0, stdout: '4242' }, 'holder'],
    ['its own exit 0 naming no number', { started: true, code: 0, stdout: '' }, 'holder'],
    ['the tool absent', { started: false, error: 'ENOENT', code: null }, 'holder-tool-absent'],
    ['not started (EMFILE)', { started: false, error: 'EMFILE', code: null }, 'holder-no-answer'],
    ['past its bound', { started: true, timedOut: true, code: null, signal: 'SIGKILL' }, 'holder-no-answer'],
    ['the starter gave no answer', { unknown: true }, 'holder-no-answer'],
    ['the ask rejected', null, 'holder-no-answer'],
    ['ended by a signal', { started: true, code: null, signal: 'SIGTERM' }, 'holder-no-answer'],
    ['its output past its bound', { started: true, overflow: true, code: 0, stdout: '1' }, 'holder-no-answer'],
    ['its own exit 2', { started: true, code: 2, stdout: '' }, 'holder-no-answer'],
    ['an empty answer', 'empty', 'holder-no-answer'],
  ];
  const wrong = [];
  for (const [what, ans, want] of ROWS) {
    const s = scene();
    const ask = async () => { if (ans === null) throw new Error('the starter refused'); if (ans === 'empty') return null; return ans; };
    const r = await tryRescue(s, { ask });
    const got = r.err ? r.err.code : 'nobody';
    if (got !== want) wrong.push(`${what}: ${got} (meant ${want})`);
  }
  ok(wrong.length === 0 && ROWS.filter((x) => x[2] === 'nobody').length === 1, `the holder check, every answer through the seam (${ROWS.length}): only fuser's own exit 1 is «nobody»; every «no answer» kind is refused by name, never read as nobody`, wrong.join(' | '));

  // the page's half of «the end reaches every card», AS BEHAVIOUR (src/lib/rescue-marks.js over a stand-in page): told once, only where seen
  const { pathToFileURL } = await import('node:url');
  const RM_REL = 'src/lib/rescue-marks.js', RMS = fs.readFileSync(path.join(REPO, RM_REL), 'utf8');
  const pageOf = async (src, tag) => import(pathToFileURL(MR.write(RM_REL, src, tag, { esm: true, same: src === RMS })).href);
  const mkCard = (sid) => { const kids = [], cls = new Set(); return { _sessionId: sid, kids, classList: { toggle: (n, on) => { if (on) cls.add(n); else cls.delete(n); }, contains: (n) => cls.has(n) }, querySelector: () => kids.find((k) => k.className === 'rescue-mark') || null, appendChild: (k) => { k.remove = () => { const i = kids.indexOf(k); if (i >= 0) kids.splice(i, 1); }; kids.push(k); return k; } }; };
  // the pages imported BEFORE the stand-in page is put in place (src/lib/utils.js binds at its load), each its own module: its own state
  const SEEN_CUT = anchored(RMS, '    if (!wasSeen) continue;   // never shown running on this page: nothing to tell\n', '', 'told only where seen');
  const OWN_CUT = anchored(RMS, "    if (o && !o.replied) continue;   // this page's own press, its reply not here yet: the reply tells it (or, never arriving, the list's next copy)\n", '', 'the press\'s reply tells it');
  const PA = await pageOf(RMS, 'page-a'), B = await pageOf(RMS, 'page-b'), C = await pageOf(RMS, 'page-c'), BR = await pageOf(SEEN_CUT, 'page-b-red'), CR = await pageOf(OWN_CUT, 'page-c-red');
  const doc0 = globalThis.document; let cardsNow = [];
  globalThis.document = { createElement: () => ({ className: '', textContent: '' }), querySelectorAll: () => cardsNow };
  const sid = 'aaaaaaaa-0000-0000-0000-000000000001', run = { [sid]: { state: 'running', since: Date.now() } };
  const end = { [sid]: { state: 'ended', since: Date.now(), endedAt: Date.now() + 60000, outcome: { ok: true, replaced: 1, skipped: 0, sizeBefore: 3 * 1048576, sizeAfter: 1048576 } } };   // it ends after any press made here
  const scenes = async (M) => {
    const out = {};
    let n = 0; M._setToastForTest(() => { n++; });
    const cA = mkCard(sid); cardsNow = [cA];
    M.applyRescues(run); out.marked = cA.classList.contains('rescuing') && cA.kids.length === 1;
    M.applyRescues(end); out.left = !cA.classList.contains('rescuing') && cA.kids.length === 0; out.seenTold = n;
    M.applyRescues(end); out.seenTwice = n;
    return out;
  };
  try {
    const A = await scenes(PA);
    let fresh = 0; B._setToastForTest(() => { fresh++; }); cardsNow = [mkCard(sid)]; B.applyRescues(end);
    let mine = 0; C._setToastForTest(() => { mine++; }); const cC = mkCard(sid); cardsNow = [cC];
    C.noteOwnRescue(sid); const pressMarked = cC.classList.contains('rescuing'); C.applyRescues(end); C.endOwnRescue(sid, true); C.applyRescues(end);
    let freshR = 0; BR._setToastForTest(() => { freshR++; }); cardsNow = [mkCard(sid)]; BR.applyRescues(end);
    let mineR = 0; CR._setToastForTest(() => { mineR++; }); cardsNow = [mkCard(sid)]; CR.noteOwnRescue(sid); CR.applyRescues(end); CR.endOwnRescue(sid, true); CR.applyRescues(end);
    ok(A.marked && A.left && A.seenTold === 1 && A.seenTwice === 1 && fresh === 0 && pressMarked && mine === 0 && freshR === 1 && mineR === 1,
      `the page's half, as behaviour: a card shown running says «Rescuing», then leaves it with its outcome told ONCE (${A.seenTold}, again ${A.seenTwice}); a fresh page told nothing (${fresh}); the presser's page leaves the telling to its press's reply (${mine}) — RED (each rule cut, a copy): the fresh page told (${freshR}), the presser told by the list too (${mineR})`, JSON.stringify({ A, fresh, pressMarked, mine, freshR, mineR }));
  } finally { if (doc0 === undefined) delete globalThis.document; else globalThis.document = doc0; }
}

console.log('⑦ the pieces by text');
{
  const body = TSS.slice(TSS.indexOf('  async function rescue(ref'), TSS.indexOf('  /** lane chat-attachments-persist (the cut)'));
  ok(body.length > 2000 && !/\bfs\.\w+Sync\(/.test(body) && !/\bexecFileSync\(/.test(body), 'the rescue\'s own code on the loop makes no synchronous call (the sync-fs census rows its worker\'s)');
  ok(!/require\(['"]\.\/transcript-rescue-worker/.test(TSS) && !/require\(['"]\.\/server\/child-starter/.test(TSS) && /const RESCUE_WORKER = path\.join\(__dirname, 'transcript-rescue-worker\.js'\);/.test(TSS) && /const STARTER = path\.join\(__dirname, 'server', 'child-starter\.js'\);/.test(TSS),
    '(v) the device agent\'s bundle carries neither the rescue\'s worker nor the hub\'s starter: both asked by a COMPUTED path (esbuild follows only a literal)');
  ok(!/rescue/.test(fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8')), '(v) the device agent names no rescue: its road is as it was');
  const SC = fs.readFileSync(path.join(REPO, 'src/lib/session-card.js'), 'utf8'), at = SC.indexOf("const r = await fj('/api/session-rescue'");
  ok(at > 0 && SC.indexOf('if (!r) { endOwnRescue(s.sessionId, false);', at) > at && SC.indexOf('if (!r) { endOwnRescue(s.sessionId, false);', at) < SC.indexOf('if (r.error)', at),
    'the presser\'s page says a reply that never arrived — before any field of it is read (never a TypeError)');
  const SB = fs.readFileSync(path.join(REPO, 'src/lib/sidebar.js'), 'utf8'), RT = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8');
  ok(/applyRescues\(rescuesAnswer\)/.test(SB) && /const rv = transcripts\.rescues\(\)/.test(RT) && /markRescue\(card, s\.sessionId\)/.test(SC), 'every page\'s card reads the rescues its sessions answer carries (the route, the poll, the card)');
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
