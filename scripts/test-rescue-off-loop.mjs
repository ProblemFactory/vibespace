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
