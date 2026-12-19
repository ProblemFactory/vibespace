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
// THE FOLLOW's FOLLOW (主开发 r10792, its SHORT round), ⑩ — each a leg with its red:
//   THE MUST the end of a mark never waits on a cleanup — a rewrite hung and its removal hung: the mark ends at the bound, another
//      conversation's press is taken — RED (this tip's shape, a copy: the removal awaited at the bound): the card stays «Rescuing», the press refused
//   P1/P2 nothing of a rescue against its folder on the hub's shared pool: presses on a file whose step is held make NO call there (a seam
//      counts them), refused by name; another file's press taken — RED (this tip's press road, a copy): each press a call there. THE CAP,
//      through a REAL thread held in the kernel (a FIFO no one writes): at the cap another conversation's press refused with the count;
//      under it taken; the thread's exit heard (the pool's hook): one look, told once on the card
//   L1 a sync held past the bound, then released: no rename, the transcript as it was — RED (the word not read, the worker's copy): the
//      rename lands after the person was told; a healthy swap never stopped by the word. L2 the swap's words say what to do; the rename
//      already in flight lands and the late look says so. R1 a rescue's temp is its own (`wx` — RED: the old `w` cuts another's)
//   R2 a press refused before any mark leaves nothing on the page — RED: the page walks at every poll and a later end goes untold
//   R3 the busy words name the conversation and its latest end. R4 a fault of the starter ends the marks of what it held — RED: «still not ended»
// THE SPLIT BY MEASURE (主开发 r10920, the road of r10875): the whole suite read 19600 / 19572 ms alone and QUIET at b84eed930; a clock
// commit placed the seconds. What starts a real program or holds a real bound for seconds — ①, ③ (with M2 and R3's busy words), ④, and
// ⑩'s cap through a kernel-held thread and L1 / L2's held sync — moved VERBATIM to the heavy test-rescue-off-loop-real; the rest stays here:
// in-process, its holds the seams' own (a step held until released, a bound of a few hundred ms)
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
const isTmp = (n) => /\.rescue-tmp(-\d+)?$/.test(n);   // r10792 R1: a rescue's temp has a name of its own (a hub before it: the one shared name)
const inPlace = (wm = W, wrap = null) => async (op, q) => { const m = typeof wm === 'string' ? require(wm) : wm; if (wrap) { const v = await wrap(op, q); if (v !== undefined) return v; } return m.runOp(op, q).result; };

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
  ok(!!r.err && r.err.code === 'RESCUE_MOVED' && /\(the file is \d+ bytes now\) — nothing was replaced, the transcript is as it was/.test(r.err.message) && now.endsWith('"late":true}\n') && !left(a).some(isTmp),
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
  const A0 = '  let h = null;\n', B0 = '  // 主开发 r10557 R1: THE LAST LOOK', C0 = '  try { fs.renameSync(tmp, fp); }';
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
  // R3: the rewrite's own bound — its step held (r10792 P1: the rewrite is the worker's; a seam holds it): ended at the bound, said, the mark ended
  const holdOp = (opName) => { let go = null; const call = inPlace(W, async (op) => (op === opName ? new Promise((res, rej) => { go = { res, rej }; }) : undefined)); return { call, release: (v) => { if (go) go.rej(Object.assign(new Error('released'), { code: 'RELEASED' })); else if (v) v(); } }; };
  const e = scene(), heldRewrite = holdOp('rewrite');
  const re = await tryRescue(e, { ask: nobody, call: heldRewrite.call, bounds: { rewriteMs: 300 } });
  const ve = TSM.rescuesView()[e.cid];
  ok(!!re.err && re.err.code === 'RESCUE_REWRITE_BOUND' && /its rewrite did not end within its bound/.test(re.err.message) && !!ve && ve.state === 'ended' && !left(e).some(isTmp) && fs.readFileSync(e.fp, 'utf8') === e.bytes,
    'r10557 R3: a rewrite whose step is held ends at its own bound — said, the transcript as it was, its mark ENDED (no card left «Rescuing»)', JSON.stringify({ re: re.err && re.err.message, ve }));
  heldRewrite.release(); await sleep(50);
  const NO_BOUND = MR.write(TS_REL, anchored(TSS, "    try { rw = await ctx.step('rewrite', 'rewrite', {", "    try { rw = await ((n, op, q) => ctx.run(op, q, {}))('rewrite', 'rewrite', {", 'the rewrite\'s own bound'), 'rewrite-unbounded');
  const TSNB = require(NO_BOUND), svcNB = TSNB.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const f = scene(), hf = holdOp('rewrite'), pf = tryRescue(f, { ask: nobody, call: hf.call, bounds: { rewriteMs: 300 } }, svcNB);
  await sleep(1000);
  const vf = TSNB.rescuesView()[f.cid];
  hf.release(); await pf;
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
  const mkCard = (sid) => { const kids = [], cls = new Set(); return { _sessionId: sid, kids, classList: { toggle: (n, on) => { if (on) cls.add(n); else cls.delete(n); }, contains: (n) => cls.has(n) }, querySelector: (sel) => kids.find((k) => String(sel).endsWith(`.${k.className}`)) || null, appendChild: (k) => { k.remove = () => { const i = kids.indexOf(k); if (i >= 0) kids.splice(i, 1); }; kids.push(k); return k; } }; };
  // the pages imported BEFORE the stand-in page is put in place (src/lib/utils.js binds at its load), each its own module: its own state
  const SEEN_CUT = anchored(RMS, "  if (rel === 'none') return { say: null, told: t, keep: false };", '', 'told only where seen');
  const OWN_CUT = anchored(RMS, "  if (rel === 'waiting') return { say: null, told: t, keep: true };", '', 'the press\'s reply tells it');
  const PA = await pageOf(RMS, 'page-a'), B = await pageOf(RMS, 'page-b'), C = await pageOf(RMS, 'page-c'), BR = await pageOf(SEEN_CUT, 'page-b-red'), CR = await pageOf(OWN_CUT, 'page-c-red');
  const doc0 = globalThis.document; let cardsNow = [];
  globalThis.document = { createElement: () => ({ className: '', textContent: '' }), querySelectorAll: () => cardsNow };
  const since1 = Date.now(), sid = 'aaaaaaaa-0000-0000-0000-000000000001', run = { [sid]: { state: 'running', since: since1 } };
  const end = { [sid]: { state: 'ended', since: since1, endedAt: Date.now() + 60000, outcome: { ok: true, replaced: 1, skipped: 0, sizeBefore: 3 * 1048576, sizeAfter: 1048576 } } };   // it ends after any press made here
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
  // r10792 R2: A PRESS REFUSED BEFORE ANY MARK LEAVES NOTHING BEHIND ON THE PAGE — no entry walked at every poll, none swallowing a later end
  const KEEPS_CUT = anchored(RMS, "  if (marked === false) own.delete(sid);\n  else if (toldHere)", "  if (toldHere)", 'a refused press leaves nothing');
  const D = await pageOf(RMS, 'page-d'), DR = await pageOf(KEEPS_CUT, 'page-d-red');
  let walks = 0;
  globalThis.document = { createElement: () => ({ className: '', textContent: '' }), querySelectorAll: () => { walks++; return cardsNow; } };
  const since2 = Date.now() + 5, sid2 = 'aaaaaaaa-0000-0000-0000-000000000002', run2 = { [sid2]: { state: 'running', since: since2 } };
  const end2 = { [sid2]: { state: 'ended', since: since2, endedAt: Date.now() + 120000, outcome: { ok: true, replaced: 1, skipped: 0, sizeBefore: 2 * 1048576, sizeAfter: 1048576 } } };
  const refusedThenLater = async (M) => {
    let n = 0; M._setToastForTest(() => { n++; });
    cardsNow = [mkCard(sid2)];
    M.noteOwnRescue(sid2); M.endOwnRescue(sid2, true, { marked: false });   // the press refused before any mark (rescue-busy)
    walks = 0; M.applyRescues({}); M.applyRescues({}); const idleWalks = walks;   // two polls with no rescue known anywhere
    M.applyRescues(run2); M.applyRescues(end2);   // a later rescue of that card, seen running here, ends
    return { idleWalks, told: n };
  };
  try {
    const g = await refusedThenLater(D), gr = await refusedThenLater(DR);
    ok(g.idleWalks === 0 && g.told === 1 && gr.idleWalks > 0,
      `r10792 R2: a press refused before any mark leaves nothing on the page — no walk at the polls after (${g.idleWalks}), a later rescue seen running is told (${g.told}) — RED (the entry kept, a copy): the poll walks the page (${gr.idleWalks}); since r11055 F1 an answered press with no mark is forgotten at that poll, so the later end is told there too (${gr.told})`);
  } finally { if (doc0 === undefined) delete globalThis.document; else globalThis.document = doc0; }
  // 主开发 r10990 (MUST): WHAT A PAGE TELLS IS ONE PURE FUNCTION — tellOf(the mark now, what this page told for THAT mark, this page's tie)
  // — never the order the copies arrived in. THE TABLE of every order of sightings, each row through its own page: what is told (toasts),
  // what is forgotten (the page's entries after), what the card says. RED (the tip before, a copy: a late word told only where THIS page's
  // list told the end first): «late first» tells nothing and keeps the presser's entry for good
  {
    const LATE_RED = anchored(RMS, "  if (late) return t.late ? { say: null, told: t, keep: false } : { say: 'late', told: { end: true, late: true }, keep: false };",
      "  if (late) return toldNow && toldNow.end && !toldNow.late && rel !== 'replied' ? { say: 'late', told: { end: true, late: true }, keep: false } : { say: null, told: t, keep: true };", 'the late word whatever the order');
    const S0 = Date.now() + 50, S1 = S0 + 1, tid = 'aaaaaaaa-0000-0000-0000-000000000003';
    const RUN = { state: 'running', since: S0 }, END_P = { state: 'ended', since: S0, endedAt: S0 + 10, outcome: { ok: false, error: 'rescue: its swap did not answer', pending: true } };
    const LATE = { state: 'ended', since: S0, endedAt: S0 + 20, outcome: { ok: false, error: 'rescue: its swap did not answer', late: 'rescue: the rescue\'s swap answered late: nothing was replaced — the transcript is as it was', lateAt: S0 + 20 } };
    const RUN2 = { state: 'running', since: S1 }, END2 = { state: 'ended', since: S1, endedAt: S1 + 10, outcome: { ok: true, replaced: 1, skipped: 0, sizeBefore: 2 * 1048576, sizeAfter: 1048576 } };
    const G = (m) => (m ? { [tid]: m } : {});
    // a row: its steps — 'press' (this page presses), 'reply' (its reply told the end), 'lost' (its reply never came), a mark (the list's copy) or null (the mark gone)
    const ROWS = [
      ['seen: running, ended, late', ['RUN', 'END_P', 'LATE'], 2, 'late'],
      ['seen: running, LATE FIRST', ['RUN', 'LATE'], 1, 'late'],
      ['seen: running, ended, late, late again', ['RUN', 'END_P', 'LATE', 'LATE'], 2, 'late'],
      ['pressed: reply, ended, late', ['press', 'reply', 'END_P', 'LATE'], 1, 'late'],
      ['pressed: reply, LATE FIRST', ['press', 'reply', 'LATE'], 1, 'late'],
      ['pressed: reply, late twice', ['press', 'reply', 'LATE', 'LATE'], 1, 'late'],
      ['pressed: its reply never came, ended, late', ['press', 'lost', 'END_P', 'LATE'], 2, 'late'],
      ['never seen: ended, late', ['END_P', 'LATE'], 0, 'late'],
      ['hidden across it all: running, then gone', ['RUN', null], 0, null],
      ['seen: running, ended, late — then a LATER rescue seen running ends', ['RUN', 'END_P', 'LATE', 'RUN2', 'END2'], 3, null],
      ['pressed: reply, LATE FIRST — then a LATER rescue seen running ends', ['press', 'reply', 'LATE', 'RUN2', 'END2'], 2, null],
      ['never seen: ended, late — then a LATER rescue seen running ends', ['END_P', 'LATE', 'RUN2', 'END2'], 1, null],
      // 主开发 r11055 F1: A PRESS ALREADY ANSWERED IS OWED NOTHING ONCE NO MARK STANDS; F2: a press binds by its REPLY's mark (reply2: the later one's)
      ['pressed: reply, no mark (a hub restart inside one poll)', ['press', 'reply', null], 0, null],
      ['pressed: reply, no mark — then a LATER rescue seen running ends', ['press', 'reply', null, 'RUN2', 'END2'], 1, null],
      ['pressed: reply, late — then a LATER rescue PRESSED here while the first\'s late word stands', ['press', 'reply', 'LATE', 'press', 'LATE', 'reply2', 'END2'], 1, null],
      ['pressed, seen running, hidden, back after the two minutes (no mark)', ['press', 'RUN', 'reply', null], 0, null],
      ['a page opened after the end', ['LATE'], 0, 'late'],
      ['pressed: an answer in flight carries an OLDER rescue\'s late end, then its own reply and end', ['press', 'LATE', 'reply2', 'LATE', 'END2'], 0, null],
    ];
    // r11055 RED (the tip's binding, a copy): a press bound to the first mark the list shows, its reply's mark unread, a replied press kept unbound
    const BIND_RED = anchored(anchored(anchored(RMS, "  else if (toldHere) { o.replied = true; if (Number.isFinite(since)) o.since = since; }", "  else if (toldHere) o.replied = true;", 'F2 the reply binds'),
      "    if (o && r && o.since != null && r.since > o.since) own.delete(sid);", "    if (o && r && o.since == null && r.since !== o.before) o.since = r.since;\n    if (o && r && o.since != null && r.since !== o.since) own.delete(sid);", 'F2 the first mark binds'),
      "    const rel = mine ? (!mine.replied ? 'waiting' : mine.since == null || !r ? 'none' : bound(mine.since) ? 'replied' : 'waiting') : bound(seen.get(sid)) ? 'seen' : 'none';",
      "    const rel = mine ? (mine.since == null ? 'waiting' : bound(mine.since) ? (mine.replied ? 'replied' : 'waiting') : 'none') : bound(seen.get(sid)) ? 'seen' : 'none';", 'F1 the answered press kept');
    const MARKS = { RUN, END_P, LATE, RUN2, END2 };
    const rowOn = async (src, tag, steps) => {
      const M = await pageOf(src, tag); let n = 0; M._setToastForTest(() => { n++; });
      const card = mkCard(tid); cardsNow = [card];
      for (const st of steps) {
        if (st === 'press') M.noteOwnRescue(tid); else if (st === 'reply') M.endOwnRescue(tid, true, { since: S0 }); else if (st === 'reply2') M.endOwnRescue(tid, true, { since: S1 }); else if (st === 'lost') M.endOwnRescue(tid, false);
        else M.applyRescues(G(st == null ? null : MARKS[st]));
      }
      const late = card.kids.find((k) => k.className === 'rescue-late');
      return { ...M._entriesForTest(), told: n, card: late ? 'late' : card.kids.length ? 'other' : null };   // the toasts counted LAST: the page's own told-map size never stands for them
    };
    globalThis.document = { createElement: () => ({ className: '', textContent: '' }), querySelectorAll: () => cardsNow };
    try {
      const wrong = [], seenRows = [];
      let k = 0;
      for (const [name, steps, wantTold, wantCard] of ROWS) {
        const r = await rowOn(RMS, `table-${++k}`, steps);
        seenRows.push(`${name}: told ${r.told}, kept own ${r.own} · seen ${r.seen}`);
        if (r.told !== wantTold || r.own !== 0 || r.seen !== 0 || (wantCard === 'late' && r.card !== 'late')) wrong.push(`${name}: told ${r.told} (want ${wantTold}), kept own ${r.own} · seen ${r.seen}, card ${r.card}`);
      }
      const red = await rowOn(LATE_RED, 'table-red', ['press', 'reply', 'LATE']);
      const redF1 = await rowOn(BIND_RED, 'table-red-f1', ['press', 'reply', null, 'RUN2', 'END2']), redF2 = await rowOn(BIND_RED, 'table-red-f2', ['press', 'LATE', 'reply2', 'LATE', 'END2']);
      ok(redF1.told === 0 && redF2.told === 1, `r11055 F1 / F2 RED (the tip's binding, a copy): an answered press with no mark kept and bound to the LATER rescue — its end told ${redF1.told} time(s) (want 1); a press bound to an OLDER mark in flight — that rescue's late word told ${redF2.told} time(s) (want 0)`);
      ok(wrong.length === 0 && red.told === 0 && red.own === 1,
        `r10990 THE TABLE OF SIGHTINGS (${ROWS.length} orders, one pure function): every order tells what it owes once and forgets its entries; the late word is the card's own line — RED (the tip's rule, a copy): «late first» on the presser's page told ${red.told}, its entry kept (${red.own})`, wrong.join(' | ') || seenRows.join(' | '));
    } finally { if (doc0 === undefined) delete globalThis.document; else globalThis.document = doc0; }
    // the function reads its three inputs alone: a pure call, no page state
    const PF = await pageOf(RMS, 'table-pure');
    const once = JSON.stringify([PF.tellOf(LATE, null, 'replied'), PF.tellOf(LATE, null, 'replied'), PF.tellOf(END_P, null, 'seen'), PF.tellOf(null, null, 'waiting'), PF.tellOf(RUN, null, 'none')]);
    ok(once === JSON.stringify([{ say: 'late', told: { end: true, late: true }, keep: false }, { say: 'late', told: { end: true, late: true }, keep: false }, { say: 'end', told: { end: true, late: false }, keep: true }, { say: null, told: { end: false, late: false }, keep: true }, { say: null, told: { end: false, late: false }, keep: true }]),
      'r10990: tellOf is a function of its three inputs alone — the same inputs, the same answer, whatever was told before on that page', once);
  }
}

console.log('⑦ the pieces by text');
{
  const body = TSS.slice(TSS.indexOf('  async function rescue(ref'), TSS.indexOf('  /** lane chat-attachments-persist (the cut)'));
  ok(body.length > 2000 && !/\bfs\.\w+Sync\(/.test(body) && !/\bexecFileSync\(/.test(body), 'the rescue\'s own code on the loop makes no synchronous call (the sync-fs census rows its worker\'s)');
  ok(!/\bfs\.promises\./.test(body) && !/create(Read|Write)Stream\(/.test(body) && !/\bfs\.(stat|lstat|open|read|unlink|rename|access)\(/.test(body),
    'r10792 P1: the rescue\'s own code asks NOTHING of the hub\'s shared file pool — every look, the rewrite and every removal are its worker\'s steps');
  const CS = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8');
  ok(/else \{ pending\.delete\(id\); try \{ q\.onLost\?\.\(why\); \} catch \{ \} \}/.test(CS) && /onLost: o\.onLost \|\| null/.test(CS),
    'r10792 R4: a fault of the starter tells each child it still awaited that its end is LOST (onLost) — never onLateExit, the word of a child that really ended');
  ok(!/require\(['"]\.\/transcript-rescue-worker/.test(TSS) && !/require\(['"]\.\/server\/child-starter/.test(TSS) && /const RESCUE_WORKER = path\.join\(__dirname, 'transcript-rescue-worker\.js'\);/.test(TSS) && /const STARTER = path\.join\(__dirname, 'server', 'child-starter\.js'\);/.test(TSS),
    '(v) the device agent\'s bundle carries neither the rescue\'s worker nor the hub\'s starter: both asked by a COMPUTED path (esbuild follows only a literal)');
  ok(!/rescue/.test(fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8')), '(v) the device agent names no rescue: its road is as it was');
  const SC = fs.readFileSync(path.join(REPO, 'src/lib/session-card.js'), 'utf8'), at = SC.indexOf("const r = await fj('/api/session-rescue'");
  ok(at > 0 && SC.indexOf('if (!r) { endOwnRescue(s.sessionId, false);', at) > at && SC.indexOf('if (!r) { endOwnRescue(s.sessionId, false);', at) < SC.indexOf('if (r.error)', at),
    'the presser\'s page says a reply that never arrived — before any field of it is read (never a TypeError)');
  const SB = fs.readFileSync(path.join(REPO, 'src/lib/sidebar.js'), 'utf8'), RT = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8');
  ok(/applyRescues\(rescuesAnswer\)/.test(SB) && /const rv = transcripts\.rescues\(\)/.test(RT) && /markRescue\(card, s\.sessionId\)/.test(SC), 'every page\'s card reads the rescues its sessions answer carries (the route, the poll, the card)');
}
console.log('⑩ the follow\'s follow (主开发 r10792): the must, the shared pool, the late landing, the four required');
{
  const svcOf = (rel) => require(rel).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  /** a seam whose `ops` never answer until released (each release: the hub hears its step's late end) */
  const held = (ops, then = {}) => { const gos = []; const call = inPlace(W, async (op, q) => (ops.includes(op) ? new Promise((res, rej) => { gos.push({ op, q, res, rej }); }) : undefined)); return { call, gos, release: () => { for (const g of gos.splice(0)) { if (then[g.op]) { try { g.res(then[g.op](g.q)); } catch (e) { g.rej(e); } } else g.rej(Object.assign(new Error('released'), { code: 'RELEASED' })); } } }; };
  // THE MUST: a rewrite hung, and a removal that never answers — the mark ends at the bound; another conversation's press is taken.
  // RED (this tip's shape, a copy: the temp's removal AWAITED at the rewrite's bound, with no bound): the card stays «Rescuing», the press refused
  {
    const a = scene(), g = scene(), h = held(['rewrite', 'remove']);
    const t0 = Date.now(), ra = await tryRescue(a, { ask: nobody, call: h.call, bounds: { rewriteMs: 300 } }), took = Date.now() - t0;
    const va = TSM.rescuesView()[a.cid], rg = await tryRescue(g, { ask: nobody });
    ok(!!ra.err && ra.err.code === 'RESCUE_REWRITE_BOUND' && !!va && va.state === 'ended' && !rg.err && rg.r.replaced === 1,
      `r10792 THE MUST: the end of a mark never waits on a cleanup — a rewrite hung ends at its bound (${took} ms), the mark ENDED, another conversation's press taken and rescued (${rg.err ? rg.err.message : 'rescued'})`, JSON.stringify({ ra: ra.err && ra.err.message, va }));
    h.release(); await sleep(100);
    const AWAITED = MR.write(TS_REL, anchored(TSS, "      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: its rewrite did not end within its bound", "      if (e && (e.atBound || e.safeFsTimeout)) await ctx.run('remove', { names: [tmp] }, {});\n      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: its rewrite did not end within its bound", 'the removal never awaited at the bound'), 'removal-awaited');
    const TSA = require(AWAITED), svcA = svcOf(AWAITED), b = scene(), c = scene(), hr = held(['rewrite', 'remove']);
    const pb = tryRescue(b, { ask: nobody, call: hr.call, bounds: { rewriteMs: 300 } }, svcA);
    await sleep(1000);
    const vb = TSA.rescuesView()[b.cid], rc = await tryRescue(c, { ask: nobody }, svcA);
    hr.release(); await sleep(50); hr.release(); await pb;
    ok(!!vb && vb.state === 'running' && !!rc.err && rc.err.code === 'rescue-busy',
      `RED (this tip's shape, a copy: the removal awaited at the bound): a second past the bound the card still «Rescuing» (${vb ? vb.state : 'none'}), another conversation's press refused (${rc.err ? rc.err.code : 'taken'})`);
  }
  // P1 / P2: presses on a file whose step is held make NO call on the hub's shared file pool (a seam counts every call against the folder);
  // each is refused by name; another file's press is taken; its late end heard → one look, told once. RED (this tip's press road, a copy):
  // every press a call there
  const counted = async (fn) => {
    const n = { calls: 0 }, under = (x) => typeof x === 'string' && x.startsWith(PROJ);
    const P0 = { ...fs.promises }, F0 = { stat: fs.stat, lstat: fs.lstat, open: fs.open, read: fs.read, unlink: fs.unlink, rename: fs.rename, createReadStream: fs.createReadStream, createWriteStream: fs.createWriteStream };
    for (const k of ['stat', 'lstat', 'open', 'readFile', 'unlink', 'rename', 'access']) fs.promises[k] = (...x) => { if (under(x[0])) n.calls++; return P0[k](...x); };
    for (const k of Object.keys(F0)) fs[k] = (...x) => { if (under(x[0])) n.calls++; return F0[k](...x); };
    try { await fn(); } finally { Object.assign(fs.promises, P0); Object.assign(fs, F0); }
    return n.calls;
  };
  {
    const a = scene(), g = scene(), h = held(['backup']), quick = { floorMs: 200, bytesPerMs: Infinity, guardMs: 0 };
    const ra = await tryRescue(a, { ask: nobody, call: h.call, bounds: quick });
    let presses = [];
    const calls = await counted(async () => { for (let k = 0; k < 4; k++) presses.push(await tryRescue(a, { ask: nobody, call: inPlace(W) })); });
    const rg = await tryRescue(g, { ask: nobody });
    h.release(); await sleep(150);
    const va = TSM.rescuesView()[a.cid], ra2 = await tryRescue(a, { ask: nobody });
    ok(!!ra.err && ra.err.code === 'backup-no-answer' && calls === 0 && presses.every((x) => x.err && x.err.code === 'rescue-pending' && x.err.marked === false && /last rescue step \(its backup, at \d\d:\d\d:\d\d UTC\) has not returned/.test(x.err.message)) && !rg.err
      && !!va && !!va.outcome && /answered late — nothing of it was written/.test(va.outcome.late || '') && !ra2.err && ra2.r.replaced === 1,
      `r10792 P1/P2 + L3: four presses on a file whose step is held — refused by name, ${calls} call(s) on the hub's shared pool; another file's press taken; the step's late end heard — told once (${va && va.outcome && va.outcome.late}); then the file rescued`, JSON.stringify({ ra: ra.err && ra.err.message, p: presses.map((x) => x.err && x.err.code), rg: rg.err && rg.err.message }));
    const POOLED = MR.write(TS_REL, anchored(anchored(TSS, "    const fp = await localTranscriptPathAsync(r);\n    const before = ", "    const fp = await localTranscriptPathAsync(r);\n    await fs.promises.stat(fp).catch(() => null);   // this tip's press road: a look on the shared pool before any guard\n    const before = ", 'no call on the shared pool before the guards'), '    if (pend) throw before(', '    if (false) throw before(', 'the held file\'s presses refused'), 'press-on-the-pool');
    const svcP = svcOf(POOLED), b = scene(), hb = held(['backup']);
    await tryRescue(b, { ask: nobody, call: hb.call, bounds: quick }, svcP);
    const callsR = await counted(async () => { for (let k = 0; k < 4; k++) await tryRescue(b, { ask: nobody, call: hb.call, bounds: quick }, svcP); });
    hb.release(); await sleep(100);
    ok(callsR >= 4, `RED (this tip's press road, a copy): the same four presses ask the hub's shared pool ${callsR} time(s) — on a dead folder each holds a thread for good`);
  }
  // R1: A RESCUE's TEMP IS ITS OWN — the worker opens its temp `wx`: a name that stands (another rescue's) is never opened or cut. RED (the
  // old shared road's `w`, a copy): the other's temp cut
  {
    const s = scene(), other = s.fp + '.rescue-tmp-1', st = fs.statSync(s.fp), at = { size: st.size, dev: st.dev, ino: st.ino };
    fs.writeFileSync(other, 'another rescue\'s rewrite, still being written');
    let e1 = null; try { W.runOp('rewrite', { fp: s.fp, tmp: other, at, maxLineBytes: 4096 }); } catch (e) { e1 = e; }
    const kept = fs.readFileSync(other, 'utf8');
    const OPEN_W = require(MR.write(RW_REL, anchored(RWS, "    try { out = fs.openSync(tmp, 'wx', 0o600); made = true; }", "    try { out = fs.openSync(tmp, 'w', 0o600); made = true; }", 'the temp opened wx'), 'temp-opened-w'));
    try { OPEN_W.runOp('rewrite', { fp: s.fp, tmp: other, at, maxLineBytes: 4096 }); } catch { }
    const cut = fs.existsSync(other) ? fs.readFileSync(other, 'utf8') : '(removed)';
    try { fs.unlinkSync(other); } catch { }
    ok(!!e1 && e1.code === 'EEXIST' && kept === 'another rescue\'s rewrite, still being written' && cut !== kept,
      `r10792 R1: a rescue's temp is its own — another rescue's temp is never opened (${e1 && e1.code}), it stands as it was — RED (the old \`w\`, a copy): it is cut (${JSON.stringify(cut.slice(0, 30))})`);
  }
  // R4: A FAULT OF THE STARTER ENDS THE MARKS OF WHAT IT HELD — a tool past its bound whose end the starter can no longer hear (onLost): the
  // next press asks again. RED (this tip, a copy: no onLost asked): «has still not ended», untrue
  {
    const lostAsk = async (bin, args, o) => { try { o.onTimeout?.(4242); } catch { } setTimeout(() => { try { o.onLost?.('the starter ended'); } catch { } }, 20); return { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '' }; };
    const a = scene(), a1 = await tryRescue(a, { ask: lostAsk }); await sleep(60);
    const a2 = await tryRescue(a, { ask: nobody });
    const NO_LOST = svcOf(MR.write(TS_REL, anchored(TSS, 'onLateExit: ends, onLost: ends,', 'onLateExit: ends,', 'the lost end heard'), 'lost-unheard'));
    const b = scene(), b1 = await tryRescue(b, { ask: lostAsk }, NO_LOST); await sleep(60);
    const b2 = await tryRescue(b, { ask: nobody }, NO_LOST);
    ok(!!a1.err && a1.err.code === 'holder-no-answer' && !a2.err && a2.r.replaced === 1 && !!b2.err && b2.err.code === 'holder-stuck' && /has still not ended/.test(b2.err.message),
      'r10792 R4: a tool whose end the starter lost (its fault) leaves no «still not ended» mark — the next press asks again and rescues — RED (no onLost, a copy): refused as «has still not ended», untrue', JSON.stringify({ a2: a2.err && a2.err.message, b2: b2.err && b2.err.message }));
  }
  // 主开发 r10990 (REQUIRED): THE LATE STEPS OBEY ONE RESCUE AT A TIME — a swap held past its bound, then released: its late look HOLDS the
  // guard while it runs (held here). A press of the SAME file meanwhile is refused by name, another conversation's press too (its latest
  // end said); the file's «last step has not returned» is cleared only AFTER the late look set its outcome — then the same file is taken.
  // RED (the tip before, a copy: the late look at once, PENDING cleared before it): the same file's press is TAKEN while its late look runs
  {
    const HEARD_NOW = "    w.heard = (why) => { if (w.done) return; w.done = true; LATE_JOBS.push({ ctx, step: name, why, w }); drainLate(); };";
    const AT_ONCE = MR.write(TS_REL, anchored(TSS, HEARD_NOW, "    w.heard = (why) => { if (w.done) return; w.done = true; if (PENDING.get(fp) === w) PENDING.delete(fp); lateLook(ctx, name, why).catch(() => { }); };", 'the late steps one rescue at a time'), 'late-at-once');
    const lateScene = async (S, viewOf) => {
      const a = scene(), g = scene(), gate = { swap: null, look: null, holdLook: false };
      const call = inPlace(W, async (op, q) => {
        if (op === 'swap' && !gate.swapDone) return new Promise((res, rej) => { gate.swap = { res, rej }; });
        if (op === 'look' && q.tmp && gate.holdLook) return new Promise((res) => { gate.look = { res, q }; });
        return undefined;
      });
      const ra = await tryRescue(a, { ask: nobody, call, bounds: { swapMs: 300 } }, S);
      gate.holdLook = true; gate.swapDone = true; gate.swap.rej(Object.assign(new Error('released'), { code: 'RELEASED' }));   // the swap answers late
      for (let k = 0; k < 200 && !gate.look; k++) await new Promise((r) => setImmediate(r));   // its late look asked (a fact)
      const again = await tryRescue(a, { ask: nobody, call }, S), other = gate.look ? await tryRescue(g, { ask: nobody, call }, S) : null;
      if (gate.look) gate.look.res(W.runOp('look', gate.look.q).result);
      gate.holdLook = false;
      let v = null; for (let k = 0; k < 200 && !(v && v.outcome && v.outcome.late); k++) { await new Promise((r) => setImmediate(r)); v = viewOf()[a.cid]; }
      const after = await tryRescue(a, { ask: nobody, call }, S);
      return { ra, again, other, v, after };
    };
    const L = await lateScene(svc, () => TSM.rescuesView());
    const LR = require(AT_ONCE), lr = await lateScene(svcOf(AT_ONCE), () => LR.rescuesView());
    ok(!!L.ra.err && L.ra.err.code === 'swap-no-answer' && !!L.again.err && L.again.err.code === 'rescue-pending' && /its late look runs since/.test(L.again.err.message) && L.again.err.marked === false
      && !!L.other && !!L.other.err && L.other.err.code === 'rescue-busy' && /finishing a step that answered late/.test(L.other.err.message) && /at the latest/.test(L.other.err.message)
      && !!L.v && /nothing was replaced/.test((L.v.outcome && L.v.outcome.late) || '') && !L.after.err
      && !!lr.again && !lr.again.err,
      `r10990: the late look holds the one-at-a-time guard — the same file's press refused by name («${L.again.err && L.again.err.message.slice(0, 110)}…»), another conversation's too; after its outcome the same file is taken — RED (the tip, a copy): the same file's press TAKEN while its late look runs (${lr.again && lr.again.err ? lr.again.err.code : 'taken'})`,
      JSON.stringify({ again: L.again.err && L.again.err.code, other: L.other && L.other.err && L.other.err.code, late: L.v && L.v.outcome && L.v.outcome.late, after: L.after.err && L.after.err.message }));
  }
  const lateOf = async (viewOf, cid, ms = 2000) => { let v = null; for (let k = 0; k * 5 < ms; k++) { v = viewOf()[cid]; if (v && v.outcome && v.outcome.pending === false) return v; await sleep(5); } return { ...(v || {}), timedOut: true }; };   // a wait that runs out says so (§2p)
  // 主开发 r11055 F3: WORDS THAT ARE TRUE WHILE A LATE LOOK WAITS — A's swap answers late while B's rescue runs (its backup held): A's look is
  // QUEUED behind B. A's press is told its look waits for B (B's latest end, the look's own bound) — never «has not returned»; a third
  // conversation's press is told the end it can really start after (B's end, then the queued look's bound). F2's hub half: the refusal after
  // the mark names its start; F6: the swap's promise says for how long. RED (the tip's words, a copy): «has not returned», no queued bound
  {
    const F3_RED = MR.write(TS_REL, anchored(anchored(TSS, /    if \(pend && pend\.done\) \{[^\n]*\n/, '', 'F3 the waiting look said'), "${m.latest ? thenQ(m.latest) : ''}", '', 'F3 the third press'), 'f3-red');
    const f3 = async (S, viewOf) => {
      const a = scene(), bb = scene(), c = scene(), gate = { swap: null, backup: null };
      const callA = inPlace(W, async (op) => (op === 'swap' && !gate.swapGone ? new Promise((res, rej) => { gate.swap = { res, rej }; }) : undefined));
      const callB = inPlace(W, async (op, q) => (op === 'backup' && !gate.backupGone ? new Promise((res) => { gate.backup = { res, q }; }) : undefined));
      const ra = await tryRescue(a, { ask: nobody, call: callA, bounds: { swapMs: 300 } }, S);
      const rbP = tryRescue(bb, { ask: nobody, call: callB }, S);
      for (let k = 0; k < 400 && !gate.backup; k++) await sleep(5);   // B runs: its backup asked (a fact)
      gate.swapGone = true; if (gate.swap) gate.swap.rej(Object.assign(new Error('released'), { code: 'RELEASED' }));   // A's swap answers late: its look QUEUED behind B
      await sleep(30);
      const pa = await tryRescue(a, { ask: nobody, call: callA }, S), pc = await tryRescue(c, { ask: nobody }, S);
      gate.backupGone = true; if (gate.backup) gate.backup.res(W.runOp('backup', gate.backup.q).result);
      const rb = await rbP, v = await lateOf(viewOf, a.cid);
      return { ra, pa, pc, rb, v };
    };
    const N = await f3(svc, () => TSM.rescuesView()), FR = require(F3_RED), R3 = await f3(svcOf(F3_RED), () => FR.rescuesView());
    ok(!!N.pa.err && N.pa.err.code === 'rescue-pending' && /waits for another conversation's rescue/.test(N.pa.err.message) && /at the latest/.test(N.pa.err.message) && /then runs within \d+ s/.test(N.pa.err.message) && !/has not returned/.test(N.pa.err.message)
      && !!N.pc.err && N.pc.err.code === 'rescue-busy' && /1 late look\(s\) of an ended rescue/.test(N.pc.err.message) && /a press is taken after/.test(N.pc.err.message)
      && !N.rb.err && !!N.v && /nothing was replaced/.test((N.v.outcome && N.v.outcome.late) || '')
      && !!R3.pa.err && /has not returned/.test(R3.pa.err.message) && !!R3.pc.err && !/a press is taken after/.test(R3.pc.err.message),
      `r11055 F3: a press while its late look WAITS is told so («${N.pa.err && N.pa.err.message.slice(0, 120)}…»); a third conversation's press is told the end it can really start after; the look runs after B and says which file stands — RED (the tip, a copy): «has not returned», no queued bound`,
      JSON.stringify({ pa: N.pa.err && N.pa.err.message, pc: N.pc.err && N.pc.err.message, rb: N.rb.err && N.rb.err.message, late: N.v && N.v.outcome, red: R3.pa.err && R3.pa.err.message }));
    ok(!!N.ra.err && N.ra.err.code === 'swap-no-answer' && Number.isFinite(N.ra.err.since) && !!N.v && N.ra.err.since === N.v.since && !N.rb.err && !!N.rb.r && Number.isFinite(N.rb.r.since) && N.rb.r.since > N.ra.err.since,
      'r11055 F2 (the hub\'s half): a press\'s reply names its mark\'s start — the refusal after the mark (swap-no-answer) and the success alike', JSON.stringify({ ra: N.ra.err && N.ra.err.since, mark: N.v && N.v.since, rb: N.rb.r && N.rb.r.since }));
    ok(!!N.ra.err && /once that step has returned, for 2 minutes after \(a restart of the hub before then forgets it; its journal keeps the line\)/.test(N.ra.err.message),
      'r11055 F6: the swap\'s promise says for how long the card says which file stands (the two minutes the hub keeps the mark)', N.ra.err && N.ra.err.message);
  }
  // 主开发 r11055 F4: A LATE LOOK QUEUED BEHIND A RESCUE THAT ENDED AT ITS BOUND — rejected when the pool ended that worker (never started) —
  // is asked ONCE more on the fresh worker, inside its own bound, and says which file stands. RED (the tip, a copy): «could not be made»
  {
    const F4_RED = MR.write(TS_REL, anchored(TSS, /      if \(e && \(e\.neverStarted \|\| e\.notTaken\) && Date\.now\(\) - t0 < b\.ownMs\)[^\n]*\n/, '', 'F4 asked once more'), 'f4-red');
    const f4 = async (S, viewOf) => {
      const a = scene(), gate = { swap: null, tries: 0 };
      const call = inPlace(W, async (op, q) => {
        if (op === 'swap' && !gate.swapGone) return new Promise((res, rej) => { gate.swap = { res, rej }; });
        if (op === 'look' && q.tmp && gate.swapGone && gate.tries++ === 0) throw Object.assign(new Error('the rescue worker was ended under it'), { neverStarted: true });
        return undefined;
      });
      const ra = await tryRescue(a, { ask: nobody, call, bounds: { swapMs: 300 } }, S);
      gate.swapGone = true; if (gate.swap) gate.swap.rej(Object.assign(new Error('released'), { code: 'RELEASED' }));
      return { ra, v: await lateOf(viewOf, a.cid), tries: gate.tries };
    };
    const N = await f4(svc, () => TSM.rescuesView()), FR = require(F4_RED), R4 = await f4(svcOf(F4_RED), () => FR.rescuesView());
    ok(!!N.v && /nothing was replaced/.test((N.v.outcome && N.v.outcome.late) || '') && N.tries === 2 && !!R4.v && /could not be made/.test((R4.v.outcome && R4.v.outcome.late) || '') && R4.tries === 1,
      `r11055 F4: the late look rejected «never started» is asked once more on the fresh worker (${N.tries} asks) and says which file stands — RED (the tip, a copy): «could not be made» (${R4.tries} ask)`,
      JSON.stringify({ now: N.v && N.v.outcome, red: R4.v && R4.v.outcome }));
  }
  // 主开发 r11055 F5: AN OUTCOME ON EVERY ROAD — a late look that THROWS (here: its look's answer cannot be read) sets its late word before the
  // file's pending state leaves. RED (the tip, a copy): the mark stays «pending», no word
  {
    const F5_RED = MR.write(TS_REL, anchored(TSS, /    if \(mark\.outcome && mark\.outcome\.pending\) \{ mark\.outcome = \{ \.\.\.mark\.outcome, late: `rescue: the rescue's \$\{step\} answered late, and the look at which file stands failed[^\n]*\n/, '', 'F5 an outcome on every road'), 'f5-red');
    const f5 = async (S, viewOf) => {
      const a = scene(), gate = { swap: null };
      const call = inPlace(W, async (op, q) => {
        if (op === 'swap' && !gate.swapGone) return new Promise((res, rej) => { gate.swap = { res, rej }; });
        if (op === 'look' && q.tmp && gate.swapGone) return { get at() { throw new Error('a look that cannot be read'); } };
        return undefined;
      });
      const ra = await tryRescue(a, { ask: nobody, call, bounds: { swapMs: 300 } }, S);
      gate.swapGone = true; if (gate.swap) gate.swap.rej(Object.assign(new Error('released'), { code: 'RELEASED' }));
      const v = await lateOf(viewOf, a.cid, 800);
      return { ra, v, pendingNow: (await tryRescue(a, { ask: nobody, call }, S)).err };
    };
    const N = await f5(svc, () => TSM.rescuesView()), FR = require(F5_RED), R5 = await f5(svcOf(F5_RED), () => FR.rescuesView());
    ok(!!N.v && N.v.outcome && N.v.outcome.pending === false && /the look at which file stands failed \(a look that cannot be read\) — press Rescue again to look/.test(N.v.outcome.late || '')
      && !!R5.v && R5.v.outcome && R5.v.outcome.pending === true && !R5.v.outcome.late,
      'r11055 F5: a late look that throws sets its late word (the look failed, press again) before the file\'s pending state leaves — RED (the tip, a copy): the mark stays «pending», no word',
      JSON.stringify({ now: N.v && N.v.outcome, red: R5.v && R5.v.outcome }));
  }
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
