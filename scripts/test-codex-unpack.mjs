#!/usr/bin/env node
// A COMPRESSED CODEX CONVERSATION IS UNPACKED OFF THE HUB's LOOP (B-574d, 主开发 r15547, r15844) — the road itself, over small records.
// Made-up conversations only, under a home of this suite's own; no agent program is started, nothing outside the scratch folder is read.
//   ① NOTHING IS UNPACKED ON THE THREAD THAT ASKS: a resume's question, the page's reader and the search index over one compressed
//      record; every call of this thread's own unpacker is counted. RED: the release's own step (the same answer, one call)
//   ② THE SEARCH INDEX: a record with no readable text is tried once a state of the file; a copy gone between the unpacking and the read
//      is no «done»; a fork whose parent cannot be read is searched for its own words; one whose copies together pass the folder's bound is
//      read whole. A red beside each
// The hold of the loop at full size and the real bound of 256 MB are test-codex-unpack-full (slow); the frames, the door, the folder's
// bounds, a paired machine and the page's sentences are test-codex-unpack-doors.
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TMP = scratchDir('vs-codex-unpack');
const HOME = path.join(TMP, 'home'), DAY = path.join(HOME, '.codex', 'sessions', '2026', '12', '22');
fs.mkdirSync(DAY, { recursive: true });
fs.mkdirSync(path.join(TMP, 't'), { mode: 0o700 });
process.env.HOME = HOME; process.env.CODEX_HOME = path.join(HOME, '.codex'); process.env.TMPDIR = path.join(TMP, 't');
// THE COUNT, set before any module of the product is loaded: a worker has a zlib of its own, so what is counted is this thread's alone.
// The bounded look at a record's HEAD (its session_meta: src/discovery-facts.js readHeadText) is this thread's by design: a call that
// gives less than HEAD of text is not counted
const zlib = require('zlib'), calls = [], HEAD = 1048576, sizeOf = (r) => ((r && r.buffer instanceof Uint8Array ? r.buffer : r) || []).length;
{ const was = zlib.zstdDecompressSync; zlib.zstdDecompressSync = function (...a) { const r = was.apply(this, a); if (sizeOf(r) > HEAD) calls.push('sync'); return r; }; }
for (const k of ['zstdDecompress', 'createZstdDecompress']) { const was = zlib[k]; Object.defineProperty(zlib, k, { configurable: true, enumerable: true, writable: true, value: function (...a) { calls.push(k); return was.apply(this, a); } }); }   // Node gives the second as a property that takes no assignment
const counted = async (fn) => { const n = calls.length, r = await fn(); return { r, n: calls.length - n }; };
const CX = require(path.join(REPO, 'src/adapters/codex.js')), ZP = require(path.join(REPO, 'src/zst-plain.js')), ST = require(path.join(REPO, 'src/codex-session-store.js'));
const M = mutantCopies('codex-unpack', REPO);
const SECT = [['start', 0], ['①', performance.now()]], sect = (name) => SECT.push([name, performance.now()]);   // where the time goes, said at the end

const line = (o) => JSON.stringify(o) + '\n';
const pack = (text) => zlib.zstdCompressSync(Buffer.from(text));
const meta = (tid) => line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: tid, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3' } });
const said = (text, role = 'user') => line({ timestamp: '2026-12-22T00:01:00.000Z', type: 'response_item', payload: { type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }] } });
const model = line({ timestamp: '2026-12-22T00:02:00.000Z', type: 'turn_context', payload: { cwd: '/work/made-up', model: 'gpt-made-up', effort: 'high' } });
let _n = 0;
const tidOf = () => `0fa11000-0000-4000-8000-${String(++_n).padStart(12, '0')}`;
const fileOf = (bytes, tid = tidOf()) => { fs.writeFileSync(path.join(DAY, `rollout-2026-12-22T00-00-00-${tid}.jsonl.zst`), bytes); return tid; };
const copies = () => { try { return fs.readdirSync(ZP.zstCacheDir()); } catch { return []; } };
const readerOf = (S, tid, more = {}) => new S.CodexSessionMessages({ backend: 'codex', backendSessionId: tid, cwd: '/work/made-up', buffer: '', ...more }, 'made-up', { buffersDir: TMP });

console.log('\n— ① nothing is unpacked on the thread that asks');
const SI = require(path.join(REPO, 'src/server/search-index.js')), quiet = { log() { }, info() { }, warn() { }, error() { }, debug() { } };
const indexOf = async (dir, fn, more = {}) => {
  const dataDir = path.join(TMP, dir); fs.mkdirSync(dataDir, { recursive: true });
  const ix = SI.create({ dataDir, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, ...more });
  ix.start();
  try { return await fn((tid) => ix.call('indexConversation', { sid: tid, backend: 'codex', cwd: '/work/made-up' })); } finally { await ix.stop?.(); await ix.close?.(); }
};
{
  let text = ''; for (let i = 0; text.length < 1.5 * HEAD; i++) text += said(`line ${i} of a made-up talk about the parser and what it keeps — ${'it keeps the head and the tail; '.repeat(24)}`, i % 2 ? 'assistant' : 'user');   // over HEAD, so that an unpacking of it here is counted; in ~1600 records, so that the index writes few rows
  const plain = Buffer.byteLength(meta('x'.repeat(36)) + text + model);
  const own = tidOf(); fileOf(pack(meta(own) + text + model), own);
  await CX.warmCodexRolloutIndex?.(); await CX.refreshCodexRolloutIndex();
  const a = await counted(() => CX.lastCodexTurnContextAsync(own));
  ok(!!a.r && a.r.model === 'gpt-made-up' && a.r.effort === 'high' && a.n === 0 && copies().length === 1 && fs.statSync(path.join(ZP.zstCacheDir(), copies()[0])).size === plain, 'a resume reads the model and the effort the conversation last ran at: its copy stands whole, and this thread unpacked nothing', { a, copies: copies() });
  const sm = readerOf(ST, own), b = await counted(async () => (await sm.rawAsync()).length);
  ok(b.r > 1000 && b.n === 0 && !sm.notLoaded, `the page's reader has its ${b.r} records, nothing unpacked here`, b);
  sect('① index');
  const c = await counted(() => indexOf('index-1', async (ask) => [await ask(own), await ask(own)]));
  ok(c.r[0].parsed === true && c.r[0].rows > 1000 && c.r[1].skipped === 'same' && c.n === 0, 'the search index reads it on its own thread, once', c);
  sect('① red');
  // RED: the release's step — the same question, the record unpacked where it is asked
  const ROAD = "  let fp; try { fp = await ZP.plainPathAsync(found, (f) => { const pool = _transcriptPoolGet(); if (!pool) throw readerRefusal(null); return pool.unpack(f); }, RESUME_UNPACK_MS); } catch { return null; }\n";
  const RED = "  let fp; try { fp = path.join(os.tmpdir(), 'in-the-step.jsonl'); fs.writeFileSync(fp, require('../discovery-facts').zstdDecompressFrames(fs.readFileSync(found), { maxOutputLength: ZST_MAX_PLAIN })); } catch { return null; }\n";
  const CXred = M.load('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), ROAD, RED, 'unpacked in the step that asks'), 'in-the-step');
  await CXred.warmCodexRolloutIndex?.(); await CXred.refreshCodexRolloutIndex();
  const e = await counted(() => CXred.lastCodexTurnContextAsync(own));
  ok(!!e.r && e.r.model === 'gpt-made-up' && e.n >= 1, `RED (the release's step, the same record): the same answer, unpacked on this thread (${e.n} call)`, e);
  fs.rmSync(path.join(TMP, 't', 'in-the-step.jsonl'), { force: true });
}

sect('②');
console.log('\n— ② the search index says what it did not read');
{
  const IX = 'src/search-index-worker.js', IX_SRC = read(IX), workerOf = (edits, tag) => ({ workerFile: M.write(IX, edits.reduce((s, [from, to, why]) => anchored(s, from, to, why), IX_SRC), tag) });
  // NO READABLE TEXT IN IT: a frame's first bytes, then none of a frame. Each unpacking opens an unfinished copy: they are counted
  const none = fileOf(Buffer.concat([pack(meta('n') + said('never read')).subarray(0, 6), Buffer.alloc(64, 0xff)]));
  await CX.refreshCodexRolloutIndex();
  const tries = async (dir, more) => { const seen = new Set(), w = fs.watch(ZP.zstCacheDir(), (_, f) => { if (f && String(f).includes('.tmp-')) seen.add(String(f)); }); try { const r = await indexOf(dir, async (ask) => [await ask(none).catch((e) => ({ threw: e.code || e.message })), await ask(none).catch((e) => ({ threw: e.code || e.message }))], more); await sleep(60); return { r, n: seen.size }; } finally { w.close(); } };
  const n1 = await tries('index-2');
  const MARK = "      if (e && e.code === 'EZSTBAD') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'failed'); return { skipped: 'failed-before', file }; }\n";
  const n2 = await tries('index-3', workerOf([[MARK, '', 'no mark for a record with no text']], 'no-mark'));
  ok(n1.r.every((x) => x.skipped === 'failed-before') && n1.n === 1, 'a record with no readable text is tried once, and passed over in that state of the file', n1);
  ok(n2.n === 2, `RED (no mark): it is unpacked again at every walk (${n2.n})`, n2);

  sect('② gone');
  // THE COPY IS GONE BETWEEN THE UNPACKING AND THE READ (tidied by another thread), once: planted behind the unpacking
  const once = path.join(TMP, 'gone-once'), BEHIND = '    try { await reader.unpackHere(); } catch (e) {\n';
  const GONE = [BEHIND, `    try { await reader.unpackHere(); if (fs.existsSync(${JSON.stringify(once)})) { fs.unlinkSync(${JSON.stringify(once)}); const d = require('./zst-plain.js').zstCacheDir(); for (const f of fs.readdirSync(d)) fs.unlinkSync(require('path').join(d, f)); } } catch (e) {\n`, 'the copy gone behind the unpacking'];
  const own = tidOf(); fileOf(pack(meta(own) + said('the words that are looked for')), own);
  await CX.refreshCodexRolloutIndex();
  const twice = async (dir, more) => { fs.writeFileSync(once, '1'); return indexOf(dir, async (ask) => [await ask(own), await ask(own), await ask(own)], more); };
  const g = await twice('index-4', workerOf([GONE], 'gone'));
  const WHOLE = '  const whole = !reader.notLoaded;';
  const r = await twice('index-5', workerOf([GONE, [WHOLE, '  const whole = true;', 'done whatever was read']], 'gone-done'));
  ok(!!g[0].notRead && g[0].rows === 0 && g[1].parsed === true && g[1].rows === 1 && !g[1].notRead && g[2].skipped === 'same', 'a copy gone before it was read is no «done»: the next walk reads the conversation, the one after passes it over', g);
  ok(r[0].rows === 0 && r[1].skipped === 'same', 'RED (done whatever was read): the conversation is marked read with nothing in it, for good', r);

  sect('② fork');
  // A FORK WHOSE PARENT CANNOT BE READ, whatever the cause: its own words are searched
  const child = tidOf(); fileOf(pack(line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: child, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3', forked_from_id: none, forked_from_ordinal_exclusive: 5 } }) + said('the fork speaks')), child);
  await CX.refreshCodexRolloutIndex();
  const f = await indexOf('index-6', async (ask) => [await ask(child), await ask(child)]);
  ok(f[0].parsed === true && f[0].rows === 1 && !f[0].notRead && f[1].skipped === 'same', 'a fork whose parent holds no readable text is searched for its own words, and is done', f);
  const STR = 'src/codex-session-store.js', PASS = '        if (mine && !ZP.STAYS.includes(no.code)) throw no;\n';
  const STred = M.load(STR, anchored(read(STR), PASS, '        if (!ZP.FINAL_CAUSES.includes(ZP.zstCauseOf(no))) throw no;\n', 'only the final causes passed over'), 'parent-throws');
  const own2 = async (S) => { const sm = readerOf(S, child); try { await sm.unpackHere(); return { n: sm.raw().length, hole: (sm.raw()[0] || {}).subtype === 'vs_earlier_not_here', notLoaded: sm.notLoaded || null, parts: (sm.refusedParts || []).length }; } catch (e) { return { threw: e.code }; } };
  const gr = await own2(ST), rd = await own2(STred);
  ok(gr.n === 3 && gr.hole && gr.notLoaded === null && gr.parts === 1 && rd.threw === 'EZSTBAD', 'its reader has the fork\'s own records behind the word for the parent\'s, and names the parent; RED (only the final causes passed over): nothing of the fork is read', { gr, rd });

  sect('② held');
  // A FORK WHOSE COPIES TOGETHER PASS THE FOLDER's BOUND (主开发 r16138): made one after another, each held in hand until the last one stands.
  // The real bound is 1 GB, a fork's files nine at most: here a history of three and a folder with room for ONE copy
  const forkOf = (id, from) => line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3', forked_from_id: from, forked_from_ordinal_exclusive: 5 } });
  const first = tidOf(), second = tidOf(), third = tidOf(), other = tidOf(), other2 = tidOf();
  fileOf(pack(meta(first) + said('the first one speaks')), first); fileOf(pack(forkOf(second, first) + said('the second one speaks')), second); fileOf(pack(forkOf(third, second) + said('the third one speaks')), third);
  for (const id of [other, other2]) fileOf(pack(meta(id) + said('somebody else')), id);
  await CX.refreshCodexRolloutIndex();
  const ONE = ['const ZST_CACHE_MAX = 24; ', 'const ZST_CACHE_MAX = 1; ', 'a folder with room for one copy'], OPENS = "  async unpackHere() {\n    const ZP = require('./zst-plain.js'),";
  const READER = '  const reader = store.createReader(shape, sid, { buffersDir });\n';
  // the index's own worker, its reader's unpacking over a folder of that size
  const small = (edits, tag) => {
    const zp = M.write('src/zst-plain.js', [ONE, ...edits].reduce((s, [from, to, why]) => anchored(s, from, to, why), read('src/zst-plain.js')), tag);
    const st = M.write(STR, anchored(read(STR), OPENS, `  async unpackHere() {\n    const ZP = require(${JSON.stringify(zp)}),`, 'the reader makes its copies in that folder'), tag);
    return workerOf([[READER, `  const reader = new (require(${JSON.stringify(st)}).CodexSessionMessages)(shape, sid, { buffersDir });\n`, 'the index reads by that reader']], tag);
  };
  const plains = () => copies().filter((x) => x.endsWith('.jsonl')).length;
  const walk = (ask) => ask(third).catch((e) => ({ threw: e.code || e.message })), undone = (x) => !!x.threw || (x.parsed === true && !!x.notRead);
  const walks = (dir, more) => { for (const x of copies()) fs.unlinkSync(path.join(ZP.zstCacheDir(), x)); return indexOf(dir, async (ask) => { const a = await walk(ask), n = plains(), b = await walk(ask); await ask(other); await ask(other2); return { a, n, b, after: plains() }; }, more); };
  const hd = await walks('index-7', small([], 'room-for-one')), hdR = await walks('index-8', small([['function hold(fps) {\n', 'function hold(fps) {\n  fps = [];\n', 'nothing held in hand']], 'nothing-held'));
  ok(hd.a.parsed === true && hd.a.rows === 3 && !hd.a.notRead && hd.b.skipped === 'same', 'a fork whose copies together pass the folder\'s bound is searched whole, at the first walk, and is done', hd);
  ok(hd.n === 3 && hd.after === 1, '…its copies stay until the last of them stands, and go at the next landing', hd);
  ok(undone(hdR.a) && hdR.n === 1 && undone(hdR.b), 'RED (nothing held in hand): each copy pushes the one before it out, and no walk of the index comes to an end', hdR);
}

sect('end');
console.log(`  NOTE ⏱ sections (ms): ${SECT.slice(0, -1).map(([k, at], i) => `${k} ${Math.round(SECT[i + 1][1] - at)}`).join(' · ')}`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
report();
