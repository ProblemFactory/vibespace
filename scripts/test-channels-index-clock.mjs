// THE CHANNELS INDEX READ IN STEPS — ITS BOUND, BY THE CLOCK (row B-f37d L1 — 主开发 r12339 (1), lane hub-loop-stalls). A CLOCK witness: it
// runs alone (ci.mjs's clock list). The real store (src/channel-store.js, indexSteps) over a stand-in index AT TWO SIZES — the size the store's
// own comment names for a big index (about 24 MB: 16 000 conversations of about 1.5 KB, a journal of 4 000 lines) and TEN TIMES it (about
// 240 MB: 160 000 conversations, 40 000 journal lines) — each read in a child of its own (its heap its own), from the store's creation to its
// landing:
//   THE BOUND: no step of the read and no turn of the landing holds the loop 50 ms or more, a fifth of the boot law's 250 ms — at BOTH sizes
//   (the steps do not grow with the file; the landing's turns are sliced where they would). The landing's whole time is SAID at both sizes.
//   RED CONTROL: a patched copy that reads the whole file in ONE step is red past the bound at the larger size.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ROOT = scratchDir('channels-index-clock');   // MADE here: scratch() only names a path (the kit's first read threw ENOENT at child.mjs)
const M = mutantCopies('channels-index-clock', REPO);
const { ok, report } = checker();
const BOUND_MS = 50;
const CHILD = path.join(ROOT, 'child.mjs');
fs.writeFileSync(CHILD, `import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [, , MOD, SW_MOD, DIR, ROWS, ACTS] = process.argv;
const require = createRequire(import.meta.url);
const { createChannelStore } = require(MOD);
const SW = require(SW_MOD);
const quiet = { log() {}, info() {}, warn() {}, error() {} };
fs.mkdirSync(path.join(DIR, 'msgs'), { recursive: true });
const out = fs.openSync(path.join(DIR, 'index.json'), 'w');
fs.writeSync(out, '{"v":1,"updatedAt":1700000000000,"actsSeq":10,"conversations":{');
const pad = 'x'.repeat(1280);
for (let i = 0; i < Number(ROWS); i++) { const key = 'acct/c' + i; fs.writeSync(out, (i ? ',' : '') + JSON.stringify(key) + ':' + JSON.stringify({ key, adapterId: 'acct', convId: 'c' + i, kind: i % 3 ? 'group' : 'dm', title: 't' + i + ' ' + pad, lastAt: 1700000000000 + i, ...(i % 97 === 0 ? { lane: { lastPollAt: 1700000000000 + i } } : {}) })); }
fs.writeSync(out, '}}'); fs.closeSync(out);
const acts = fs.openSync(path.join(DIR, 'index-acts.ndjson'), 'w');
for (let s = 11; s < 11 + Number(ACTS); s++) fs.writeSync(acts, JSON.stringify({ seq: s, rows: { ['acct/c' + s]: { key: 'acct/c' + s, adapterId: 'acct', convId: 'c' + s, kind: 'dm', title: 'j' + s, lastAt: 1800000000000 + s } } }) + '\\n');
fs.closeSync(acts);
const bytes = fs.statSync(path.join(DIR, 'index.json')).size;
const w = SW.create({ log: quiet });
const st = createChannelStore({ dir: DIR, log: quiet, writer: w, indexSteps: true });
const f = await st.index.read();
process.stdout.write(JSON.stringify({ bytes, ...f }) + '\\n');
try { st.close(); } catch { } try { w.stop(); } catch { }
process.exit(0);
`);
function readAt(mod, rows, acts, tag) {
  const dir = path.join(ROOT, tag);
  const r = spawnSync(process.execPath, ['--max-old-space-size=6144', CHILD, mod, path.join(REPO, 'src/store-writer.js'), dir, String(rows), String(acts)], { encoding: 'utf8', maxBuffer: 1 << 20, timeout: 10 * 60 * 1000 });
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  const line = String(r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(line); } catch { return { error: `the child answered no reading (rc ${r.status}): ${String(r.stderr || '').slice(-400)}` }; }
}
const SIZES = [{ rows: 16000, acts: 4000, tag: 'store-comment size' }, { rows: 160000, acts: 40000, tag: 'ten times it' }];
try {
  const MOD = path.join(REPO, 'src/channel-store.js');
  for (const s of SIZES) {
    console.log(`at ${s.tag}: ${s.rows} conversations, ${s.acts} journal lines`);
    const f = readAt(MOD, s.rows, s.acts, `n${s.rows}`);
    if (f.error) { ok(false, `the read at ${s.tag} gave a reading`, f.error); continue; }
    console.log(`  · ${(f.bytes / 1048576).toFixed(1)} MiB: read in ${f.steps} steps over ${f.readMs} ms (the longest step ${f.maxStepMs} ms); landed in ${f.landTurns} turns over ${f.landMs} ms (the longest turn ${f.landMaxTurnMs} ms); ${f.rows} rows`);
    ok(f.outcome === 'landed' && f.rows === s.rows, `the index at ${s.tag} LANDED (${f.rows} rows: the journal's rows are rows it holds)`, f);
    ok(f.maxStepMs < BOUND_MS, `THE BOUND at ${s.tag}: the longest step of the read ${f.maxStepMs} ms < ${BOUND_MS} ms`, f);
    ok(f.landMaxTurnMs < BOUND_MS, `THE BOUND at ${s.tag}: the longest turn of the landing ${f.landMaxTurnMs} ms < ${BOUND_MS} ms (its whole time: ${f.landMs} ms in ${f.landTurns} turns)`, f);
  }
  // RED CONTROL: the whole file in one step, at ten times the size
  const url = M.write('src/channel-store.js', anchored(fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8'), 'const INDEX_STEP_BYTES = 1024 * 1024;', 'const INDEX_STEP_BYTES = 1024 * 1024 * 1024;', 'the whole file in one step'), 'one-step');
  const redMod = url && url.href ? fileURLToPath(url.href) : String(url);
  const fr = readAt(redMod, SIZES[1].rows, 0, 'red');
  ok(!fr.error && fr.steps === 1 && fr.maxStepMs >= BOUND_MS, `RED CONTROL: a copy that reads the whole file in one step — ${fr.steps} step, its longest ${fr.maxStepMs} ms, past the bound`, fr);
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
