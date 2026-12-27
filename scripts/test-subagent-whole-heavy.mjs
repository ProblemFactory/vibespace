#!/usr/bin/env node
// test-subagent-whole-heavy — B-12e0's LEG (主开发 r7937): THE SUB-AGENT VIEWER's WHOLE READ OF A TRANSCRIPT IT CANNOT TAKE AS ONE STRING.
// The probe's own scene (its table, 2.369.430): a 400 MiB transcript of plain ASCII with ONE «✓» — one character past U+00FF makes a
// whole-file string two-byte, about 800 MB in ONE step, past the history lane's hard heap cap of 768 MB, and that cap ends the WHOLE
// PROCESS (SIGABRT, «Reached heap limit»), never the worker. Every scene runs in a CHILD process (core dumps off, its cwd this suite's
// scratch folder) that builds the transcript pool as src/adapters/codex.js builds it and reads as the viewer reads; the parent reads how
// the child ended. The memory gate is read before each child; one child at a time; the file is made at run time and removed at the end.
//   (1) THE PAGED READ, the reader's bound lifted (a seam): the whole 400 MiB answered in byte pages — every record, the «✓» one too
//   (2) THE PAGED READ as the viewer asks it (the reader's bound, 32 MiB): THE NEWEST PART answered and said (`too-large`, its sizes)
//   (3) THE FRAME STEP (主开发 r8284 (1)): the hub turns the answer into ONE frame in ONE synchronous step (JSON.stringify of every
//       converted message) — timed in a child at the 32 MiB bound for the scene's plain records and for a DENSE transcript (many small
//       tool records), each within the loop's 250 ms; the rate printed, and the unit's first bound (256 MiB) timed beside it for the line
//   RED: the release's one-string read (a copy of the worker whose whole read is readFileSync of the file entire) in the same capped
//        lane — the child ends with SIGABRT
// A heavy row of its own, machine 1 only, alone, never the box (主开发 r7852 / r7937): it makes 400 MiB and holds about 1.5 GB in a child.
// Run: node scripts/test-subagent-whole-heavy.mjs
import { anchored, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { clockJudge } from './lib/hosted-program.mjs';   // r18451: a clock is judged where it was measured

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok(cond, name): the condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
const { clock, tail } = clockJudge(ok);
const MiB = 1048576, GiB = 1024 * MiB, SIZE = 400 * MiB;
const ROOT = scratchDir('subagent-whole-heavy');
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(HOME, { recursive: true });   // the children's home: nothing of the runner's is read
const memAvail = () => { try { const m = /MemAvailable:\s+(\d+) kB/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); return m ? Number(m[1]) * 1024 : 0; } catch { return 0; } };

// ── THE CHILD: the pool as codex.js builds it, ONE read as the viewer asks it (or the release's one-string read in the same lane) ──
const CHILD = path.join(ROOT, 'child.cjs');
fs.writeFileSync(CHILD, `'use strict';
const path = require('path');
const [repo, sceneText] = process.argv.slice(2);
const scene = JSON.parse(sceneText), MiB = 1048576;
const keep = setInterval(() => { }, 1000);
const done = (o) => { console.log('RESULT ' + JSON.stringify(o)); clearInterval(keep); setTimeout(() => process.exit(0), 50); };
const t0 = Date.now();
(async () => {
  try {
    if (scene.mode === 'one-string') {
      // the release's road: the history lane's worker (its hard cap as codex.js gives it), the whole file as ONE string at page 0
      const { SafeFs } = require(path.join(repo, 'src/safe-fs.js'));
      const pool = new SafeFs({ workerPath: scene.worker, name: 'transcript', poolSize: 2, pathKeys: ['fp'], climb: false,
        laneOpts: { history: { resourceLimits: { maxOldGenerationSizeMb: 768 }, hungMs: 0 } }, timeouts: { default: 600000, boundedParsedPage: 600000 } });
      const r = await pool.call('boundedParsedPage', { fp: scene.fp, tailOnly: false, whole: true, start: 0, count: 8192, maxBytes: 4 * MiB, capMb: 768, slot: 'subagent' }, { timeoutMs: 600000 });
      return done({ end: 'answered', ms: Date.now() - t0, n: r && Array.isArray(r.records) ? r.records.length : null });
    }
    const C = require(path.join(repo, 'src/adapters/codex.js'));
    const pool = C.transcriptPool();
    if (!pool || pool.inPlace) return done({ end: 'no-pool' });
    if (scene.max || scene.records) C._setWholePagesForTest({ max: scene.max || 0, records: scene.records || 0 });   // r9020: both of the loop's bounds
    let part = null, why = null;
    const recs = await C.readJsonlBoundedParsedPagedAsync(scene.fp, { tailOnly: false, whole: true, slot: 'subagent', note: false, onFail: (w) => { why = w; }, onPart: (p) => { part = p; } });
    if (!Array.isArray(recs)) return done({ end: 'refused', why, ms: Date.now() - t0 });
    if (scene.mode === 'frame') {   // the attach's own step: the records converted (paced, as the hub does), then the ONE frame made in one synchronous step
      const { MessageManager } = require(path.join(repo, 'src/message-manager.js'));
      const mm = new MessageManager('sub-agent-b12e0leg');
      await mm.convertHistoryAsync(recs.filter((m) => m && (m.type === 'user' || m.type === 'assistant' || m.type === 'result')));
      const t1 = process.hrtime.bigint();
      const frame = JSON.stringify({ type: 'attached', sessionId: 'sub-agent-b12e0leg', mode: 'chat', messages: mm.messages, totalCount: mm.total, ...(part ? { loadPart: part } : {}) });
      const frameMs = Number(process.hrtime.bigint() - t1) / 1e6;
      return done({ end: 'answered', n: recs.length, part, frameMs, frameBytes: Buffer.byteLength(frame), ms: Date.now() - t0 });
    }
    const checks = recs.filter((m) => m && m.message && typeof m.message.content === 'string' && m.message.content.includes('\\u2713')).length;
    done({ end: 'answered', ms: Date.now() - t0, n: recs.length, firstUuid: recs[0] && recs[0].uuid, lastUuid: recs[recs.length - 1] && recs[recs.length - 1].uuid, checks, part, stats: C.pagedReadStats() });
  } catch (e) {
    done({ end: 'error', code: (e && e.code) || null, message: String((e && e.message) || e).slice(0, 300), ms: Date.now() - t0 });
  }
})();
`);
function runChild(scene) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const c = spawn('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, CHILD, REPO, JSON.stringify(scene)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HOME } });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; if (out.length > 1 << 20) out = out.slice(-(1 << 19)); }); c.stderr.on('data', (d) => { err += d; if (err.length > 1 << 20) err = err.slice(-(1 << 19)); });
    const timer = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 4 * 60e3);   // the child this suite started, by its own handle — inside the gate's budget (test-ci-gate-watchdog's census)
    c.on('exit', (code, signal) => {
      clearTimeout(timer);
      const m = /^RESULT (.*)$/m.exec(out); let res = null; try { res = m ? JSON.parse(m[1]) : null; } catch { }
      resolve({ code, signal, res, fatal: (err.match(/FATAL ERROR[^\n]*/) || [''])[0], tail: err.trim().split('\n').slice(-2).join(' / ').slice(0, 300), ms: Date.now() - t0 });
    });
  });
}
const gate = (need, what) => { const a = memAvail(); if (a >= need) return true; ok(false, `${what}: NOT RUN — the memory gate (${(a / GiB).toFixed(1)} GiB free, ${(need / GiB).toFixed(1)} GiB asked): no reading`); return false; };

// ── THE PROBE's SCENE: 400 MiB of plain ASCII records (4 KiB of text each), ONE «✓» in the first record; written a block at a time ──
const uid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const line = (i, text) => JSON.stringify({ parentUuid: null, isSidechain: false, type: 'user', message: { role: 'user', content: text }, uuid: uid(i), timestamp: new Date(Date.UTC(2026, 11, 1) + i * 1000).toISOString(), sessionId: 'b12e0-leg' }) + '\n';
const FP = path.join(ROOT, 'agent-b12e0leg.jsonl');
let N = 0;
{
  const fd = fs.openSync(FP, 'w');
  try {
    let n = 0; const text = 'a'.repeat(4096);
    const head = line(N++, 'one mark ✓ in a whole read of plain ASCII'); fs.writeSync(fd, head); n += Buffer.byteLength(head);
    while (n < SIZE) { let block = ''; for (let k = 0; k < 256; k++) block += line(N++, text); fs.writeSync(fd, block); n += Buffer.byteLength(block); }
  } finally { fs.closeSync(fd); }
}
const size = fs.statSync(FP).size;
console.log(`the scene: ${(size / MiB).toFixed(1)} MiB, ${N} records, ONE «✓» (in record 0) — node ${process.version}`);
try {
  console.log('(1) THE PAGED READ, the reader\'s bound lifted — the whole file in byte pages, in a child');
  if (gate(SIZE * 4 + 2 * GiB, '(1)')) {
    const r = await runChild({ mode: 'paged', fp: FP, max: 2 * GiB, records: 1e9 });   // both bounds lifted (r9020: 400 MiB of 4 KiB records is about 100 000 of them)
    ok(!!(!r.signal && r.res && r.res.end === 'answered' && r.res.n === N && r.res.firstUuid === uid(0) && r.res.lastUuid === uid(N - 1) && r.res.checks === 1 && !r.res.part),
      `ANSWERED, the process alive: all ${r.res && r.res.n} of ${N} records in file order, the «✓» one among them (${r.res && r.res.checks}), nothing said of a part — ${r.res && r.res.stats && r.res.stats.pages} pages in ${(r.ms / 1000).toFixed(1)} s${r.signal ? ` — THE CHILD ENDED (${r.signal}: ${r.fatal})` : ''}${r.res && r.res.end !== 'answered' ? ' — ' + JSON.stringify(r.res).slice(0, 200) : ''}${!r.res && !r.signal ? ' — no answer: ' + r.tail : ''}`);
  }
  console.log('(2) THE PAGED READ as the viewer asks it (the reader\'s 32 MiB bound) — the newest part, said');
  if (gate(SIZE * 3 + 2 * GiB, '(2)')) {
    const r = await runChild({ mode: 'paged', fp: FP });
    const p = r.res && r.res.part;
    ok(!!(!r.signal && r.res && r.res.end === 'answered' && r.res.n > 0 && r.res.n < N && r.res.lastUuid === uid(N - 1) && !!p && p.why === 'too-large' && p.totalBytes === size && p.shownBytes >= 32 * MiB && p.shownBytes < 64 * MiB),
      `ANSWERED IN PART, the process alive: the newest ${r.res && r.res.n} of ${N} records (the last one the file's last), said ${JSON.stringify(p)} in ${(r.ms / 1000).toFixed(1)} s${r.signal ? ` — THE CHILD ENDED (${r.signal}: ${r.fatal})` : ''}${!r.res && !r.signal ? ' — no answer: ' + r.tail : ''}`);
  }
  console.log('(3) THE FRAME STEP — one frame, one synchronous step, within the loop\'s 250 ms at the 32 MiB bound (主开发 r8284 (1))');
  const LOOP_MS = 250;
  // a DENSE transcript: many small records (an assistant's short text and a tool call, the tool's short answer), 40 MiB of them
  const FD = path.join(ROOT, 'agent-b12e0dense.jsonl');
  {
    const fd = fs.openSync(FD, 'w');
    try {
      let n = 0, i = 0;
      while (n < 40 * MiB) {
        let block = '';
        for (let k = 0; k < 512; k++, i++) {
          const ts = new Date(Date.UTC(2026, 11, 1) + i * 1000).toISOString();
          block += (i % 2 === 0
            ? JSON.stringify({ type: 'assistant', uuid: uid(i), timestamp: ts, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'the agent looks at the next file' }, { type: 'tool_use', id: `t-${i}`, name: 'Read', input: { file_path: `/srv/app/src/m${i % 97}.js`, limit: 40 } }] } })
            : JSON.stringify({ type: 'user', uuid: uid(i), timestamp: ts, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `t-${i - 1}`, content: 'const a = 1;\n'.repeat(6) }] } })) + '\n';
        }
        fs.writeSync(fd, block); n += Buffer.byteLength(block);
      }
    } finally { fs.closeSync(fd); }
  }
  if (gate(SIZE * 3 + 2 * GiB, '(3)')) {
    const light = await runChild({ mode: 'frame', fp: FP }), dense = await runChild({ mode: 'frame', fp: FD }), first = await runChild({ mode: 'frame', fp: FP, max: 256 * MiB });
    const rate = (r) => (r && r.res && r.res.frameMs > 0 ? `${(r.res.frameBytes / MiB / (r.res.frameMs / 1000)).toFixed(0)} MiB/s` : '?');
    const said = (r) => (r && r.res ? `${r.res.n} records${r.res.part ? ` (in part: ${(r.res.part.shownBytes / MiB).toFixed(1)} of ${(r.res.part.totalBytes / MiB).toFixed(1)} MiB)` : ''} → a frame of ${(r.res.frameBytes / MiB).toFixed(1)} MiB in ${r.res.frameMs.toFixed(0)} ms (${rate(r)})` : `no answer${r && r.signal ? ' (' + r.signal + ')' : ''}: ${r && r.tail}`);
    console.log(`  THE READINGS (test machine 1, this child alone): plain records at 32 MiB — ${said(light)}; DENSE records at 32 MiB — ${said(dense)}; the first form's 256 MiB, plain — ${said(first)}`);
    ok(!!light.res && !!light.res.part && !!dense.res && !!dense.res.part, 'at the whole read\'s bounds (32 MiB, 80 000 records — r9020) the plain and the dense read each answered in part, said');
    clock(!!light.res && light.res.frameMs <= LOOP_MS && !!dense.res && dense.res.frameMs <= LOOP_MS,
      `…and the frame's ONE step stays within the loop's ${LOOP_MS} ms: plain ${light.res ? light.res.frameMs.toFixed(0) : '?'} ms, dense ${dense.res ? dense.res.frameMs.toFixed(0) : '?'} ms`);
  }
  fs.rmSync(FD, { force: true });
  console.log('RED: the release\'s one-string read in the same capped lane, in a child');
  if (gate(SIZE * 5 + 2 * GiB, 'RED')) {
    const M = mutantCopies('subagent-whole-heavy', REPO);
    const TW = fs.readFileSync(path.join(REPO, 'src/transcript-worker.js'), 'utf-8');
    const worker = M.write('src/transcript-worker.js', anchored(TW, '          if (payload.whole) snap = { token, fp: payload.fp, slot, whole: wholeOpen(payload.fp), timer: null };', "          if (payload.whole) snap = { token, fp: payload.fp, slot, lines: require('fs').readFileSync(payload.fp, 'utf-8').split('\\n'), timer: null };", 'the release one-string read'), 'one-string');
    const r = await runChild({ mode: 'one-string', fp: FP, worker });
    ok(r.signal === 'SIGABRT' || /Reached heap limit|heap out of memory/.test(r.fatal),
      `RED CONTROL: the release's one-string read ENDS THE CHILD (${r.signal || 'exit ' + r.code}${r.fatal ? ': «' + r.fatal + '»' : ''}${r.res ? ' — it answered: ' + JSON.stringify(r.res).slice(0, 160) : ''}) in ${(r.ms / 1000).toFixed(1)} s — the legs above would be RED`);
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})${tail()}`);
process.exit(fail ? 1 : 0);
