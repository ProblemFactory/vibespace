#!/usr/bin/env node
// A COMPRESSED CODEX CONVERSATION OF FULL SIZE IS UNPACKED OFF THE HUB's LOOP (B-574d, 主开发 r15547) — test-codex-unpack's slow twin
// (r15844: it packs half a gigabyte and unpacks it five times). Made-up conversations only, under a home of
// this suite's own; no agent program is started, nothing outside the scratch folder is read.
//   ① THE LOOP's HOLD at a resume of a conversation that unpacks to just under the bound (ZST_MAX_PLAIN), asked twice as a resume asks
//      it (the model, then the effort) — and of one just over the bound, which answers nothing and leaves nothing. RED: the release's
//      own step over the same bytes
//   ② THE ONE OVER THE BOUND, asked by the page's reader and by the search index: refused by name, unpacked once a state of the file
// The road itself, over small records, is test-codex-unpack; the frames, the door, the folder's bounds, a paired machine and the page's
// sentences are test-codex-unpack-doors.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`);
  if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e === undefined ? '' : ` — ${typeof e === 'string' ? e : JSON.stringify(e)}`}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MB = 1048576;

const TMP = scratchDir('vs-codex-unpack-full');
const HOME = path.join(TMP, 'home'), DAY = path.join(HOME, '.codex', 'sessions', '2026', '12', '22');
fs.mkdirSync(DAY, { recursive: true });
fs.mkdirSync(path.join(TMP, 't'), { mode: 0o700 });
process.env.HOME = HOME; process.env.CODEX_HOME = path.join(HOME, '.codex'); process.env.TMPDIR = path.join(TMP, 't');
const CX = require(path.join(REPO, 'src/adapters/codex.js')), ZP = require(path.join(REPO, 'src/zst-plain.js'));

// THE HOLD OF A TURN: its wall less the time this thread stood ready and was not run (schedstat's second field) — a machine full of
// other work adds that wait to every wall, never to this number. Off Linux the wait is unknown and the wall stands
const waited = () => { try { return Number(fs.readFileSync('/proc/thread-self/schedstat', 'utf8').trim().split(/\s+/)[1]) / 1e6; } catch { return 0; } };
const TICK = 5;
let worst = 0, last = performance.now(), lastWait = waited();
setInterval(() => { const n = performance.now(), w = waited(); worst = Math.max(worst, (n - last) - (w - lastWait) - TICK); last = n; lastWait = w; }, TICK);
const during = async (fn) => {
  await sleep(40); worst = 0; last = performance.now(); lastWait = waited();
  const t0 = performance.now(), r = await fn(), ms = performance.now() - t0;
  await sleep(40);
  return { r, hold: Math.round(worst), ms: Math.round(ms) };
};

// A MADE-UP CONVERSATION of `plainBytes`: records of a Codex rollout, their text from a small list of words by a counter of its own
// (so it packs as talk does, some 4 to 8 times), written as ONE frame through node's own packer
const WORDS = 'the parser reads every line once and keeps what it saw before a change of the file while another agent waits for its turn'.split(' ');
const line = (o) => JSON.stringify(o) + '\n';
let seed = 7;
const next = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };   // xorshift: the first maker's low bits went round in a few steps, so its «talk» repeated and packed some 400 times
const talk = (n) => { const out = []; for (let i = 0; i < n; i++) out.push(WORDS[next() % WORDS.length] + (next() % 5 === 0 ? next().toString(36) : '')); return out.join(' '); };
async function conversation(tid, plainBytes) {
  const file = path.join(DAY, `rollout-2026-12-22T00-00-00-${tid}.jsonl.zst`);
  const head = Buffer.from(line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: tid, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3' } }));
  const tail = Buffer.from(line({ timestamp: '2026-12-22T01:00:00.000Z', type: 'turn_context', payload: { cwd: '/work/made-up', model: 'gpt-made-up', effort: 'high' } })
    + line({ timestamp: '2026-12-22T01:00:01.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'and the last question' }] } }));
  const blocks = [];
  for (let b = 0; b < 4; b++) {
    const rows = []; let n = 0;
    while (n < 2 * MB) { const l = line({ timestamp: '2026-12-22T00:30:00.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: talk(120) }] } }); rows.push(l); n += l.length; }
    blocks.push(Buffer.from(rows.join('')));
  }
  const z = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 1 } }), w = fs.createWriteStream(file);
  z.pipe(w);
  let plain = 0;
  const put = async (buf) => { plain += buf.length; if (!z.write(buf)) await once(z, 'drain'); };
  await put(head);
  for (let i = 0; plain + blocks[i % 4].length + tail.length <= plainBytes; i++) await put(blocks[i % 4]);
  // the rest of the size in short records, so the bound is met to within one of them
  const small = Buffer.from(line({ timestamp: '2026-12-22T00:31:00.000Z', type: 'event_msg', payload: { type: 'made_up', text: 'x'.repeat(900) } }));
  while (plain + small.length + tail.length <= plainBytes) await put(small);
  await put(tail);
  z.end(); await once(w, 'close');
  return { file, plain, packed: fs.statSync(file).size };
}

const LAW_MS = 250;   // the hub's own law of a hold (test-boot-loop-hold): past it a page's answer is late
const copies = () => { try { return fs.readdirSync(ZP.zstCacheDir()); } catch { return []; } };
{
  console.log('\n— ① a resume of a compressed conversation of full size');
  const FULL = '0fa11000-0000-4000-8000-000000000001', OVER = '0fa11000-0000-4000-8000-000000000002';
  const full = await conversation(FULL, CX.ZST_MAX_PLAIN - MB), over = await conversation(OVER, CX.ZST_MAX_PLAIN + 8 * MB);
  console.log(`  made: ${(full.plain / MB).toFixed(1)} MB in ${(full.packed / MB).toFixed(1)} MB · ${(over.plain / MB).toFixed(1)} MB in ${(over.packed / MB).toFixed(1)} MB · node ${process.version}`);
  ok(full.plain < CX.ZST_MAX_PLAIN && over.plain > CX.ZST_MAX_PLAIN && CX.fileIsZst(full.file), '① the two stand on the two sides of the bound');
  await CX.warmCodexRolloutIndex?.();
  // CONTROL: the meter sees a hold that is there
  const planted = await during(async () => { const t = performance.now(); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); return performance.now() - t; });
  ok(planted.hold >= 250, `① CONTROL: the meter reads a planted hold of 300 ms (${planted.hold} ms)`, planted);
  const idle = await during(() => sleep(300));
  ok(idle.hold < LAW_MS / 2, `① CONTROL: …and nothing where nothing is held (${idle.hold} ms)`, idle);
  const a = await during(() => CX.lastCodexTurnContextAsync(FULL)), b = await during(() => CX.lastCodexTurnContextAsync(FULL));
  console.log(`  READING the full one: first question held ${a.hold} ms of ${a.ms} ms, second ${b.hold} ms of ${b.ms} ms`);
  const made = copies();
  const c = await during(() => CX.lastCodexTurnContextAsync(OVER)), d = await during(() => CX.lastCodexTurnContextAsync(OVER));
  console.log(`  READING the one over the bound: first question held ${c.hold} ms of ${c.ms} ms, second ${d.hold} ms of ${d.ms} ms; the peak of memory ${Math.round(process.resourceUsage().maxRSS / 1024)} MB`);
  ok(!!a.r && a.r.model === 'gpt-made-up' && a.r.effort === 'high' && !!b.r && b.r.model === 'gpt-made-up', '① the resume reads the model and the effort the conversation last ran at', { a: a.r, b: b.r });
  ok(a.hold < LAW_MS && b.hold < LAW_MS, `① …and its two questions hold the loop under ${LAW_MS} ms`, { first: a.hold, second: b.hold });
  ok(made.length === 1 && fs.statSync(path.join(ZP.zstCacheDir(), made[0])).size === full.plain, '① the copy stands whole, one file, nothing unfinished beside it', made);
  ok(c.r === null && d.r === null && copies().length === 1, '① the one over the bound answers nothing, and nothing of it is left on the disk', { c: c.r, d: d.r, copies: copies() });
  ok(c.hold < LAW_MS && d.hold < LAW_MS, `① …without holding the loop ${LAW_MS} ms at either question`, { first: c.hold, second: d.hold });
  // RED: the release's step — the same question, the record unpacked where it is asked, whole and in one call
  const ROAD = "  let fp; try { fp = await ZP.plainPathAsync(found, (f) => { const pool = _transcriptPoolGet(); if (!pool) throw readerRefusal(null); return pool.unpack(f); }, RESUME_UNPACK_MS); } catch { return null; }\n";
  const RED = "  let fp; try { fp = path.join(os.tmpdir(), 'in-the-step.jsonl'); fs.writeFileSync(fp, require('../discovery-facts').zstdDecompressFrames(fs.readFileSync(found), { maxOutputLength: ZST_MAX_PLAIN })); } catch { return null; }\n";
  const CXred = mutantCopies('codex-unpack-full', REPO).load('src/adapters/codex.js', anchored(fs.readFileSync(path.join(REPO, 'src/adapters/codex.js'), 'utf8'), ROAD, RED, 'unpacked in the step that asks'), 'in-the-step');
  await CXred.warmCodexRolloutIndex?.();
  const e = await during(() => CXred.lastCodexTurnContextAsync(FULL));
  ok(!!e.r && e.r.model === 'gpt-made-up' && e.hold >= LAW_MS && e.hold > a.hold, `① RED (the release's step, the same bytes): the same answer, the loop held ${e.hold} ms`, { red: e.hold, green: a.hold });
  fs.rmSync(path.join(TMP, 't', 'in-the-step.jsonl'), { force: true });

  console.log('\n— ② the one over the bound, asked by the page and by the search index');
  // THE PAGE's OWN READER, its unpacking for real: refused with the bound's figure; asked again it is not unpacked again. The pool's
  // unpackings are counted by their unfinished file, which only an unpacking makes
  const ST = require(path.join(REPO, 'src/codex-session-store.js'));
  const seen = new Set(), watch = fs.watch(ZP.zstCacheDir(), (_, f) => { if (f && String(f).includes('.tmp-')) seen.add(String(f)); });
  const page = async () => { const sm = new ST.CodexSessionMessages({ backend: 'codex', backendSessionId: OVER, cwd: '/work/made-up', buffer: '' }, 'made-up', { buffersDir: TMP }); const r = await sm.rawAsync(); return { n: r.length, code: sm.notLoaded, cause: sm.notLoadedReaderCause, detail: sm.notLoadedDetail, at: sm.notLoadedRetryAt }; };
  const p1 = await during(page), p2 = await during(page);
  await sleep(60);
  ok([p1.r, p2.r].every((x) => x.n === 0 && x.code === 'transcript_reader_restarting' && x.cause === 'too-large' && JSON.stringify(x.detail) === '{"maxMb":256}' && x.at === null), '② its page says too large, the bound\'s figure, and no next try (the release drew an empty conversation)', { p1: p1.r, p2: p2.r });
  ok(seen.size === 0 && p1.hold < LAW_MS && p2.hold < LAW_MS, '② it was refused at the resume already: the page\'s two reads unpack nothing, and hold nothing', { unpackings: [...seen], first: p1.hold, second: p2.hold });
  fs.appendFileSync(over.file, zlib.zstdCompressSync(Buffer.from(line({ timestamp: '2026-12-22T02:00:00.000Z', type: 'event_msg', payload: { type: 'made_up', text: 'one more' } }))));
  const p3 = await during(page);
  await sleep(60);
  ok(p3.r.cause === 'too-large' && seen.size === 1 && copies().length === 1, `② CONTROL: the record added to is another state, so it is unpacked once more (the count sees it: ${seen.size}) and refused again`, { p3: p3.r, unpackings: [...seen], copies: copies() });
  watch.close();

  // THE SEARCH INDEX: its own thread, its own unpacking. A record it cannot show is not in it, by name, and is not tried at every round
  const SI = require(path.join(REPO, 'src/server/search-index.js')), dataDir = path.join(TMP, 'data'); fs.mkdirSync(dataDir, { recursive: true });
  const ix = SI.create({ dataDir, homeDir: HOME, log: { log() { }, info() { }, warn() { }, error() { }, debug() { } }, exitHook: false, bootDelayMs: 1e9 });
  ix.start();
  try {
    const i1 = await ix.call('indexConversation', { sid: OVER, backend: 'codex', cwd: '/work/made-up' }), i2 = await ix.call('indexConversation', { sid: OVER, backend: 'codex', cwd: '/work/made-up' });
    ok(i1.skipped === 'too-large' && i2.skipped === 'same', '② the search index passes it over by name, and once (the release marked it read with nothing in it)', { i1, i2 });
  } finally { await ix.stop?.(); await ix.close?.(); }
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
