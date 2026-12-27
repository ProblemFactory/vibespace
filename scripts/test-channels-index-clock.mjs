// THE CHANNELS INDEX READ IN STEPS — ITS BOUND, BY THE CLOCK (row B-f37d L1 — 主开发 r12339 (1), lane hub-loop-stalls). A CLOCK witness: it
// runs alone (ci.mjs's clock list). The real store (src/channel-store.js, indexSteps) over a stand-in index AT TWO SIZES — the size the store's
// own comment names for a big index (about 24 MB: 16 000 conversations of about 1.5 KB, a journal of 4 000 lines) and TEN TIMES it (about
// 240 MB: 160 000 conversations, 40 000 journal lines) — each read in a child of its own (its heap its own), from the store's creation to its
// landing, WITH what the landing starts (主开发 r12632 R2): the real channels engine (its start waits for the landing) and the real migration
// registry (its listen's pass finds the index reading and arms the landing's pass). Each size is read TWICE in one data folder: a fresh
// ledger with no grants.json (the pass runs every entry marked after the index — once in a hub's life) and then the ledger done (every start):
//   THE BOUND OF A STEP: no step of the read and no slice of the landing holds the loop 50 ms or more, a fifth of the boot law's 250 ms —
//   at BOTH sizes (the steps do not grow with the file; the landing's slices are sliced where they would), and the store's own part of the
//   last turn (A: the swap, the views, the warm) under it too.
//   THE TWO TURNS: the registry's pass runs in turn A, the engine's start ONE turn later (B) — a turn the child queued at the pass ran before
//   the engine started; the engine started once.
//   THE BOOT LAW (250 ms) at every start (the ledger done): turn A with the pass, and turn B with the engine's start. Once in a hub's life
//   (the fresh ledger) turn A is SAID, with its pass: what passes the bound there is named by its figure, never bound. The loop's longest
//   delay over the landing and the 300 ms after it (a timer's histogram: the engine's first work and the collector with it) is SAID.
//   THE STEPS BY COUNT: no step of the read takes more than 1 MiB of the file — a fact of the file's size and the steps, on any machine.
//   RED CONTROLS: a patched copy that reads the whole file in ONE step is red by its count, and past the bound at the larger size; a patched
//   copy with no yield between the pass and the loaded word starts the engine in the pass's own turn.
//   THE CLOCK IS THE TEST MACHINE'S (主开发 r4850, the form of scripts/test-channel-walks-hold.mjs; r18439): the bounds were measured there. On
//   the hosted runner (its own mark: GITHUB_ACTIONS=true — never a guess from speed) every read still runs, and a leg that judges a TIME prints
//   its reading and says by name that it is not judged there. A candidate's hosted run read one step of 177 at 51.3 ms against the 50, the
//   other three reads' longest steps at 9.4, 27.3 and 17.9 ms: that machine's milliseconds. What is no clock is judged everywhere.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ROOT = scratchDir('channels-index-clock');   // MADE here: scratch() only names a path (the kit's first read threw ENOENT at child.mjs)
const M = mutantCopies('channels-index-clock', REPO);
const HOSTED = process.env.GITHUB_ACTIONS === 'true';
const CLOCKS = { n: 0 };
const { ok, report } = checker({ log: (l) => console.log(HOSTED && /^\n(?:ALL PASS|\d+ FAILED)/.test(l) ? `${l} · ${CLOCKS.n} leg(s) that judge a clock printed, not judged on the hosted runner (each said above)` : l) });
/** a leg that judges a TIME: a leg on the box and the test machines; on the hosted runner its words (its reading in them) and the skip */
function clock(cond, words, detail) {
  if (!HOSTED) return ok(cond, words, detail);
  CLOCKS.n++;
  console.log(`  ⊘ SKIP: ${words} — NOT JUDGED on the hosted runner (GITHUB_ACTIONS=true): this clock is judged where its bound was measured (主开发 r4850, r18439); its reading is printed`);
  return cond;
}
const BOUND_MS = 50, BOOT_MS = 250;
const PIECE = 1024 * 1024;   // the most one step may read, said here on its own (the store's INDEX_STEP_BYTES is what is judged)
const stepsOwed = (f) => Math.ceil(f.bytes / PIECE);
const CHILD = path.join(ROOT, 'child.mjs');
fs.writeFileSync(CHILD, `import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { monitorEventLoopDelay } from 'node:perf_hooks';
const [, , REPO, STORE_MOD, RD, ROWS, ACTS, MODE] = process.argv;
const require = createRequire(import.meta.url);
const REAL_STORE = path.join(REPO, 'src/channel-store.js');
if (STORE_MOD !== REAL_STORE) {   // a patched store stands where the engine requires the real one (its own requires reach the real files)
  const Module = require('node:module');
  const m = new Module(REAL_STORE); m.filename = REAL_STORE; m.paths = Module._nodeModulePaths(path.dirname(REAL_STORE));
  require.cache[REAL_STORE] = m; m.exports = require(STORE_MOD); m.loaded = true;
}
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const DATA = path.join(RD, 'data'), DIR = path.join(DATA, 'channels'), HOME = path.join(RD, 'home');
if (MODE !== 'again') {
  fs.mkdirSync(path.join(DIR, 'msgs'), { recursive: true }); fs.mkdirSync(HOME, { recursive: true });
  const out = fs.openSync(path.join(DIR, 'index.json'), 'w');
  fs.writeSync(out, '{"v":1,"updatedAt":1700000000000,"actsSeq":10,"conversations":{');
  const pad = 'x'.repeat(1280);
  for (let i = 0; i < Number(ROWS); i++) { const key = 'acct/c' + i; fs.writeSync(out, (i ? ',' : '') + JSON.stringify(key) + ':' + JSON.stringify({ key, adapterId: 'acct', convId: 'c' + i, kind: i % 3 ? 'group' : 'dm', title: 't' + i + ' ' + pad, lastAt: 1700000000000 + i, ...(i % 97 === 0 ? { lane: { lastPollAt: 1700000000000 + i } } : {}) })); }
  fs.writeSync(out, '}}'); fs.closeSync(out);
  const acts = fs.openSync(path.join(DIR, 'index-acts.ndjson'), 'w');
  for (let s = 11; s < 11 + Number(ACTS); s++) fs.writeSync(acts, JSON.stringify({ seq: s, rows: { ['acct/c' + s]: { key: 'acct/c' + s, adapterId: 'acct', convId: 'c' + s, kind: 'dm', title: 'j' + s, lastAt: 1800000000000 + s } } }) + '\\n');
  fs.closeSync(acts);
}
const bytes = fs.statSync(path.join(DIR, 'index.json')).size;
if (MODE === 'store') {   // the store alone (the one-step control)
  const SW = require(path.join(REPO, 'src/store-writer.js'));
  const w = SW.create({ log: quiet });
  const { createChannelStore } = require(STORE_MOD);
  const st = createChannelStore({ dir: DIR, log: quiet, writer: w, indexSteps: true });
  const f = await st.index.read();
  process.stdout.write(JSON.stringify({ bytes, ...f }) + '\\n');
  try { st.close(); } catch { } try { w.stop(); } catch { }
  process.exit(0);
}
const CE = require(path.join(REPO, 'src/server/channels-engine.js'));
const MIG = require(path.join(REPO, 'src/server/migrations.js'));
const eng = CE.create({ dataDir: DATA, env: {}, broadcast() {}, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
eng.start();   // the wiring's own start (it waits for the landing: the index reads)
const st = eng.store;
console.log = () => {}; console.warn = () => {}; console.info = () => {};   // the registry's lines (this child answers on stdout's last line)
const reg = MIG.create({ rootDir: RD, homeDir: HOME, serverNotice: () => {}, channels: eng });
reg.runLocalMigrations();   // the listen's pass: the index reads, so it leaves the entries marked after it and arms the landing's pass
const AFTER = reg.MIGRATIONS.filter((m) => m.after === 'channels-index').map((m) => m.id);
let turnAEnded = false, split = null, passSeen = false, startedAtLoaded = null;
st.index.onLandingPass(() => { passSeen = true; setImmediate(() => { turnAEnded = true; }); });   // after the registry's: the pass's turn ends when this runs
st.onHeldRead((ev) => { if (ev && ev.state === 'loaded' && split === null) { split = turnAEnded; startedAtLoaded = eng.startedCount(); } });
const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
const f = await st.index.read();
await new Promise((r) => setTimeout(r, 300));
h.disable();
const ledgerOf = () => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'migrations.json'), 'utf8')).applied || {}; } catch { return {}; } };
for (let i = 0; i < 300 && !AFTER.every((id) => ledgerOf()[id]); i++) await new Promise((r) => setTimeout(r, 100));   // a late entry's record lands
const led = ledgerOf();
process.stdout.write(JSON.stringify({ bytes, ...f, split, passSeen, startedAtLoaded, started: eng.startedCount(), loopMaxMs: Math.round(h.max / 1e5) / 10, after: AFTER.length, recorded: AFTER.filter((id) => led[id]).length, grantsOnDisk: fs.existsSync(path.join(DATA, 'grants.json')) }) + '\\n');
try { eng.stop(); } catch { } try { st.close(); } catch { }
process.exit(0);
`);
function readAt(mod, rd, rows, acts, mode) {
  const r = spawnSync(process.execPath, ['--max-old-space-size=6144', CHILD, REPO, mod, rd, String(rows), String(acts), mode], { encoding: 'utf8', maxBuffer: 1 << 20, timeout: 10 * 60 * 1000, env: { ...process.env, VS_NO_REAL_CLI: '1' } });
  const line = String(r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(line); } catch { return { error: `the child answered no reading (rc ${r.status}): ${String(r.stderr || '').slice(-400)}` }; }
}
const SIZES = [{ rows: 16000, acts: 4000, tag: 'store-comment size' }, { rows: 160000, acts: 40000, tag: 'ten times it' }];
const REAL = path.join(REPO, 'src/channel-store.js');
const mutantPath = (u) => (u && u.href ? new URL(u.href).pathname : String(u));
try {
  for (const s of SIZES) {
    console.log(`at ${s.tag}: ${s.rows} conversations, ${s.acts} journal lines — an engine and the registry beside the store`);
    const rd = path.join(ROOT, `n${s.rows}`);
    const runs = [['fresh', 'once in a hub\'s life (a fresh ledger, no grants.json)'], ['again', 'every start (the ledger done)']].map(([mode, said]) => ({ mode, said, f: readAt(REAL, rd, s.rows, s.acts, mode) }));
    try { fs.rmSync(rd, { recursive: true, force: true }); } catch { }
    for (const { mode, said, f } of runs) {
      if (f.error) { ok(false, `the read at ${s.tag}, ${said}, gave a reading`, f.error); continue; }
      console.log(`  · ${said}: ${(f.bytes / 1048576).toFixed(1)} MiB read in ${f.steps} steps over ${f.readMs} ms (the longest step ${f.maxStepMs} ms); landed in ${f.landTurns} turns over ${f.landMs} ms — the longest slice ${f.sliceMaxMs} ms, turn A ${f.turnAMs} ms (the registry's pass ${f.passMs} ms), turn B ${f.startMs} ms (the engine's start); the loop's longest delay ${f.loopMaxMs} ms; ${f.rows} rows; entries after the index recorded ${f.recorded} of ${f.after}`);
      ok(f.outcome === 'landed' && (mode === 'again' || f.rows === s.rows), `the index at ${s.tag}, ${said}, LANDED (${f.rows} rows)`, f);
      ok(f.bytes === f.of && f.steps >= stepsOwed(f), `THE STEPS BY COUNT at ${s.tag}, ${said}: ${f.bytes} bytes in ${f.steps} steps — ${stepsOwed(f)} at the least, none over 1 MiB`, f);
      clock(f.maxStepMs < BOUND_MS, `THE BOUND at ${s.tag}, ${said}: the longest step of the read ${f.maxStepMs} ms < ${BOUND_MS} ms`, f);
      clock(f.sliceMaxMs < BOUND_MS && f.turnAMs - f.passMs < BOUND_MS, `THE BOUND at ${s.tag}, ${said}: the longest slice ${f.sliceMaxMs} ms and the store's own part of turn A ${Math.round((f.turnAMs - f.passMs) * 10) / 10} ms < ${BOUND_MS} ms`, f);
      ok(f.passSeen && f.split === true && f.startedAtLoaded === 1 && f.started === 1, `THE TWO TURNS at ${s.tag}, ${said}: the registry's pass in turn A, the engine's start one turn later (a turn queued at the pass ran first: ${f.split}; started ${f.started})`, f);
      clock(f.startMs < BOOT_MS, `THE BOOT LAW at ${s.tag}, ${said}: turn B (the loaded word and the engine's start) ${f.startMs} ms < ${BOOT_MS} ms`, f);
      if (mode === 'again') clock(f.turnAMs < BOOT_MS, `THE BOOT LAW at ${s.tag}, every start: turn A with the registry's pass ${f.turnAMs} ms < ${BOOT_MS} ms`, f);
      else {
        ok(f.recorded === f.after, `at ${s.tag}, ${said}: the landing's pass ran every entry marked after the index (${f.recorded} of ${f.after} recorded)`, f);
        console.log(`  · NAMED, once in a hub's life: turn A at ${s.tag} ${f.turnAMs} ms, of it the registry's pass ${f.passMs} ms${f.turnAMs < BOOT_MS ? ' — under the boot law' : ` — PAST the boot law by ${Math.round((f.turnAMs - BOOT_MS) * 10) / 10} ms`}`);
      }
    }
  }
  // RED CONTROL 1: the whole file in one step, at ten times the size (the store alone)
  const one = mutantPath(M.write('src/channel-store.js', anchored(fs.readFileSync(REAL, 'utf8'), 'const INDEX_STEP_BYTES = 1024 * 1024;', 'const INDEX_STEP_BYTES = 1024 * 1024 * 1024;', 'the whole file in one step'), 'one-step'));
  const fr = readAt(one, path.join(ROOT, 'red'), SIZES[1].rows, 0, 'store');
  try { fs.rmSync(path.join(ROOT, 'red'), { recursive: true, force: true }); } catch { }
  ok(!fr.error && fr.steps === 1 && fr.steps < stepsOwed(fr), `RED CONTROL: a copy that reads the whole file in one step — ${fr.steps} step where ${stepsOwed(fr)} are owed`, fr);
  clock(fr.maxStepMs >= BOUND_MS, `RED CONTROL: …and that one step holds the loop ${fr.maxStepMs} ms, past the bound of ${BOUND_MS} ms`, fr);
  // RED CONTROL 2: no yield between turn A and the loaded word — the engine starts in the pass's own turn
  const same = mutantPath(M.write('src/channel-store.js', anchored(fs.readFileSync(REAL, 'utf8'), '        await nextTurn();\n        const sB = performance.now();', '        const sB = performance.now();', 'no yield before the loaded word'), 'one-turn'));
  const fs1 = readAt(same, path.join(ROOT, 'red1'), SIZES[0].rows, SIZES[0].acts, 'fresh');
  try { fs.rmSync(path.join(ROOT, 'red1'), { recursive: true, force: true }); } catch { }
  ok(!fs1.error && fs1.passSeen && fs1.split === false && fs1.started === 1, `RED CONTROL: a copy with no yield before the loaded word starts the engine in the pass's own turn (a turn queued at the pass ran first: ${fs1.split})`, fs1);
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
