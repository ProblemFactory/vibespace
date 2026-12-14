#!/usr/bin/env node
// E8 (b) (lane bl-chat-a, 主开发 r12261 (3): «the share that ends unseeded is measured with stand-in transcripts on the kit, by a named
// run you ask me for») — A MEASURING SCRIPT: it PRINTS A TABLE and judges nothing. No ci.mjs row and no tier (test-architecture §43
// counts scripts/test-*.mjs; this is a measure-*.mjs like the others beside it). THE ATTACH's SEED AT THE FIRST LOAD's TWO BOUNDS: for
// each size and each bound (today's 32 MiB; the held setting history.smallFirstLoad's 4 MiB, wired as the hub wires it, with
// history.rangeCards on), a stand-in transcript (typed prompts and replies, a tool call and its result now and then) is written FRESH
// for every run — its own file, so no pass is held and no seed state is kept for it: a first open after a start. Its resident is loaded
// through the store's own road (SessionMessages, src/session-store.js), and the attach's own seed is asked as the attach asks it
// (src/transcript-service.js attachSeed: its wait of SEED_BOUND_MS, the real transcript worker's pass); then asked again at once (the
// second open: what the first walk left). Each run waits for its walk to end before the next starts (no walk queued behind another).
// Printed per cell: how many runs ended seeded, why the others did not (late, beyond-reach, …), the wait's own time. A resident that
// starts at the file's first byte needs no seed (said «whole»). VS_NO_REAL_CLI=1; HOME, the kept seed states and every file in its own
// scratch folder under os.tmpdir(), removed at exit; it reads only the files it makes. Run it ALONE on an idle machine: its times are
// that machine's, said in the header.
// Run: node scripts/measure-first-load-seed.mjs [--sizes=8,16,33,64] [--runs=5]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, dflt) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const SIZES = String(arg('sizes', '8,16,33,64')).split(',').map(Number).filter((n) => n > 0);
const RUNS = Math.max(1, Number(arg('runs', '5')) || 5);
process.env.VS_NO_REAL_CLI = '1';
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-measure-first-load-'));
process.env.HOME = HOME;   // before any module of the tree is read: the transcript's path is under this HOME
const bye = () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } };
process.on('exit', bye);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { bye(); process.exit(130); });

const require = createRequire(import.meta.url);
const SS = require(path.join(REPO, 'src/session-store.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const TS = require(path.join(REPO, 'src/transcript-service.js'));
const KS = require(path.join(REPO, 'src/kept-seed.js'));
const KEPT = path.join(HOME, 'kept-seeds');
fs.mkdirSync(KEPT, { recursive: true });
KS._setDirForTest(KEPT);   // the seed states this run keeps stay in its scratch folder (never the checkout's data/)
const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
const BOUNDS = [{ name: `${CX.JSONL_TAIL_BYTES / 1048576} MiB (today)`, setting: () => undefined }, { name: `${CX.SMALL_TAIL_BYTES / 1048576} MiB (the held setting on)`, setting: ON }];

const CWD = path.join(HOME, 'work');
fs.mkdirSync(CWD, { recursive: true });
const T0 = Date.UTC(2026, 11, 14, 6);
const ts = (n) => new Date(T0 + n * 1000).toISOString();
let tag = 0;
const uuidOf = (t, i) => `e8b00000-0000-4000-${t}-${String(i).padStart(12, '0')}`;
const FILLER = 'x'.repeat(900);

/** one conversation's file of `mib` MiB: turns of a typed prompt and its reply; every fifth turn a tool call and its result */
function writeFile(sid, mib) {
  const fp = SS.knownPathOf(sid, CWD);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  const fd = fs.openSync(fp, 'w');
  let bytes = 0, n = 0;
  const put = (rec) => { const line = JSON.stringify(rec) + '\n'; fs.writeSync(fd, line); bytes += Buffer.byteLength(line); };
  while (bytes < mib * 1048576) {
    const i = n++;
    put({ type: 'user', uuid: uuidOf('8001', i), timestamp: ts(4 * i), sessionId: sid, message: { role: 'user', content: `turn ${i}: ${FILLER.slice(0, 200)}` } });
    if (i % 5 === 4) {
      put({ type: 'assistant', uuid: uuidOf('8003', i), timestamp: ts(4 * i + 1), sessionId: sid, message: { id: `msg_c${i}`, role: 'assistant', content: [{ type: 'tool_use', id: `toolu_m${i}`, name: 'Bash', input: { command: `echo ${i}` } }] } });
      put({ type: 'user', uuid: uuidOf('8004', i), timestamp: ts(4 * i + 2), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_m${i}`, content: FILLER }] } });
    }
    put({ type: 'assistant', uuid: uuidOf('8002', i), timestamp: ts(4 * i + 3), sessionId: sid, message: { id: `msg_m${i}`, role: 'assistant', content: [{ type: 'text', text: `reply ${i}: ${FILLER}` }] } });
  }
  fs.closeSync(fd);
  return { fp, size: fs.statSync(fp).size, turns: n };
}

/** the attach's seed, asked as src/ws-handler.js asks it → { why, ms } */
async function askSeed(sid, fp, stamp) {
  const t = performance.now();
  let a = null;
  try { a = await TS.attachSeed({ backend: 'claude', conv: sid, cwd: CWD, host: null, prefix: sid, seen: true, rangeOn: true, stamp, fp }); } catch (e) { a = { why: `threw: ${(e && e.message) || e}` }; }
  return { why: (a && a.why) || 'no answer', ms: performance.now() - t };
}
/** the walk the asks started, ended (at most 120 s) — the next run never queues behind it */
async function walkEnded(sid, fp) {
  const w = TS._walksForTest.WALKING.get(TS._walksForTest.walkKey(fp, sid, sid));
  if (!w || !w.done) return 'none';
  let t = null;
  const out = await Promise.race([w.done.then(() => 'ended', () => 'ended'), new Promise((res) => { t = setTimeout(() => res('still walking at 120 s'), 120000); })]);
  clearTimeout(t);
  return out;
}

const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—');
const tally = (xs) => { const c = {}; for (const x of xs) c[x] = (c[x] || 0) + 1; return Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ') || '—'; };
console.log(`# the attach's seed at the first load's two bounds — ${os.cpus()[0] ? os.cpus()[0].model : 'a cpu'} ×${os.cpus().length}, node ${process.version}, load ${os.loadavg().map((x) => x.toFixed(2)).join(' ')}, ${new Date().toISOString()}`);
console.log(`# ${RUNS} runs a cell, each a fresh file (no pass held, no seed state kept): a first open after a start, then a second open at once`);
console.log('| file | first load | resident from (median) | first open: seeded of runs | first open: why not | its wait, median / max | second open: seeded of runs | second open: why not | walk ended |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const mib of SIZES) {
  for (const B of BOUNDS) {
    CX.wireFirstLoad({ serverSetting: B.setting });
    const first = [], second = [], waits = [], froms = [], ends = [];
    let fileSays = '';
    for (let r = 0; r < RUNS; r++) {
      const sid = uuidOf('a000', ++tag);
      const file = writeFile(sid, mib);
      fileSays = `${(file.size / 1048576).toFixed(1)} MiB, ${file.turns} turns`;
      SS.jsonlCacheClear();
      const sm = new SS.SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
      const stamp = SS.residentStartOf(sm.raw());
      if (!stamp || !(stamp.byte > 0)) { first.push('whole'); second.push('whole'); froms.push(0); ends.push('none'); try { fs.rmSync(file.fp, { force: true }); } catch { } continue; }
      froms.push(stamp.byte / 1048576);
      const a1 = await askSeed(sid, file.fp, stamp);
      first.push(a1.why); waits.push(a1.ms);
      const a2 = await askSeed(sid, file.fp, stamp);
      second.push(a2.why);
      ends.push(await walkEnded(sid, file.fp));
      try { fs.rmSync(file.fp, { force: true }); } catch { }
    }
    const seeded = (xs) => `${xs.filter((x) => x === 'seeded').length} of ${xs.length}`;
    const not = (xs) => tally(xs.filter((x) => x !== 'seeded'));
    console.log(`| ${mib} MiB (${fileSays}) | ${B.name} | byte ${f1(med(froms))} MiB | ${seeded(first)} | ${not(first)} | ${f1(med(waits))} / ${f1(waits.length ? Math.max(...waits) : NaN)} ms | ${seeded(second)} | ${not(second)} | ${tally(ends)} |`);
  }
}
CX.wireFirstLoad({});
console.log('# how read: «whole» — the resident starts at the file\'s first byte, no seed is needed; «seeded» — the attach\'s seed came inside its wait,');
console.log('# its older pages are the range\'s cards; any other word — the resident opens unseeded and its older pages are E1\'s slab (rangeRoad).');
console.log(`# the seed counts of this process: ${JSON.stringify(TS._walksForTest.WALK_COUNT.seed)}`);
process.exit(0);
