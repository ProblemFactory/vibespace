#!/usr/bin/env node
// A COMPRESSED CODEX CONVERSATION IS UNPACKED OFF THE HUB's LOOP (B-574d, 主开发 r15547, r15844) — the road itself, over small records.
// Made-up conversations only, under a home of this suite's own; no agent program is started, nothing outside the scratch folder is read.
//   ① NOTHING IS UNPACKED ON THE THREAD THAT ASKS: a resume's question, the page's reader and the search index over one compressed
//      record; every call of this thread's own unpacker is counted. RED: the release's own step (the same answer, one call)
//   ② THE SEARCH INDEX: a record with no readable text is tried once a state of the file; a copy gone between the unpacking and the read
//      is no «done»; a fork whose parent cannot be read is searched for its own words; one whose copies together pass the folder's bound is
//      read whole. A red beside each
//   ③ TURNS TAKEN BACK IN CODEX's OWN TERMINAL, their file compressed since the index read it (主开发 r16162): found no more at the first read of the
//      file that goes on; a time that was not read, or a file this Node cannot unpack, is no «done»; what the index's thread holds in hand it lets go
// What the loop has in hand at full size and the real bound of 256 MB are test-codex-unpack-full (slow); the frames, the door, the folder's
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
const tidy = () => { for (const x of copies()) fs.unlinkSync(path.join(ZP.zstCacheDir(), x)); };   // no copy stands
const readerOf = (S, tid, more = {}) => new S.CodexSessionMessages({ backend: 'codex', backendSessionId: tid, cwd: '/work/made-up', buffer: '', ...more }, 'made-up', { buffersDir: TMP });

console.log('\n— ① nothing is unpacked on the thread that asks');
const SI = require(path.join(REPO, 'src/server/search-index.js')), quiet = { log() { }, info() { }, warn() { }, error() { }, debug() { } };
const indexOf = async (dir, fn, more = {}) => {
  const dataDir = path.join(TMP, dir); fs.mkdirSync(dataDir, { recursive: true });
  const ix = SI.create({ dataDir, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, ...more });
  ix.start();
  try { return await fn((tid) => ix.call('indexConversation', { sid: tid, backend: 'codex', cwd: '/work/made-up' }), ix); } finally { await ix.stop?.(); await ix.close?.(); }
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
const IX = 'src/search-index-worker.js', ZPF = 'src/zst-plain.js', STR = 'src/codex-session-store.js', ADAPTER = 'src/adapters/codex.js';
/** the index's own worker with edits in the files it loads ({ file: [[from, to, why], …] }); `old`: on a Node that has no unpacker */
const workerWith = (tag, edits = {}, { old = false } = {}) => {
  const file = path.join(TMP, `worker-${tag}.cjs`), real = (f) => fs.realpathSync(path.join(REPO, f)), texts = Object.fromEntries(Object.entries(edits).map(([f, list]) => [real(f), list.reduce((s, [from, to, why]) => anchored(s, from, to, why), read(f))]));
  fs.writeFileSync(file, `${old ? "for (const k of ['zstdDecompress', 'zstdDecompressSync', 'createZstdDecompress']) Object.defineProperty(require('zlib'), k, { configurable: true, value: undefined });\n" : ''}const js = require('module')._extensions, was = js['.js'], texts = ${JSON.stringify(texts)};\njs['.js'] = (m, f) => (Object.hasOwn(texts, f) ? m._compile(texts[f], f) : was(m, f));\nrequire(${JSON.stringify(real(IX))});\n`);
  return { workerFile: file };
};
{
  const IX_SRC = read(IX), workerOf = (edits, tag) => ({ workerFile: M.write(IX, edits.reduce((s, [from, to, why]) => anchored(s, from, to, why), IX_SRC), tag) });
  // NO READABLE TEXT IN IT: a frame's first bytes, then none of a frame. Each unpacking opens an unfinished copy, and writes a mark where it does
  const none = fileOf(Buffer.concat([pack(meta('n') + said('never read')).subarray(0, 6), Buffer.alloc(64, 0xff)]));
  await CX.refreshCodexRolloutIndex();
  const MARKS = path.join(TMP, 'unpackings'), OPENED = "dst = await fs.promises.open(part, 'wx', 0o600); tmp = part;", counting = { [ZPF]: [[OPENED, `${OPENED} fs.appendFileSync(${JSON.stringify(MARKS)}, '1');`, 'each unpacking marked']] };
  const tries = async (dir, edits = {}) => { fs.writeFileSync(MARKS, ''); const r = await indexOf(dir, async (ask) => [await ask(none).catch((e) => ({ threw: e.code || e.message })), await ask(none).catch((e) => ({ threw: e.code || e.message }))], workerWith(dir, { ...counting, ...edits })); return { r, n: fs.readFileSync(MARKS, 'utf8').length }; };
  const n1 = await tries('index-2');
  const MARK = "      if (e && e.code === 'EZSTBAD') { S.putCursor.run(file, sid, host, st.size, mtime, 0, 'failed'); return { skipped: 'failed-before', file }; }\n";
  const n2 = await tries('index-3', { [IX]: [[MARK, '', 'no mark for a record with no text']] });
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
  const PASS = '        if (mine && !ZP.STAYS.includes(no.code)) throw no;\n';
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
  const walks = (dir, more) => { tidy(); return indexOf(dir, async (ask) => { const a = await walk(ask), n = plains(), b = await walk(ask); await ask(other); await ask(other2); return { a, n, b, after: plains() }; }, more); };
  const hd = await walks('index-7', small([], 'room-for-one')), hdR = await walks('index-8', small([['function hold(fps) {\n', 'function hold(fps) {\n  fps = [];\n', 'nothing held in hand']], 'nothing-held'));
  ok(hd.a.parsed === true && hd.a.rows === 3 && !hd.a.notRead && hd.b.skipped === 'same', 'a fork whose copies together pass the folder\'s bound is searched whole, at the first walk, and is done', hd);
  ok(hd.n === 3 && hd.after === 1, '…its copies stay until the last of them stands, and go at the next landing', hd);
  ok(undone(hdR.a) && hdR.n === 1 && undone(hdR.b), 'RED (nothing held in hand): each copy pushes the one before it out, and no walk of the index comes to an end', hdR);
}

sect('③');
console.log('\n— ③ turns taken back in Codex\'s own terminal, over files compressed since');
{
  // Such a conversation goes on in a new file, whose first record names the file gone back to and how much of it stays. `parts`: a file each — the
  // turns that stay, the turns taken back; the times go on from file to file
  let sec = 0;
  const rec = (ordinal, type, payload) => line({ timestamp: new Date(Date.UTC(2026, 11, 22, 1, 0, sec++)).toISOString(), ordinal, type, payload });
  const backOf = (parts) => {
    const tid = tidOf(), files = []; let o = 0, base = null;
    for (const [i, [stays, gone = []]] of parts.entries()) {
      const fid = i ? tidOf() : tid, turn = (text) => rec(o++, 'response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text }] });
      const kept = rec(o++, 'session_meta', { id: tid, cwd: '/work/made-up', timestamp: '2026-12-22T01:00:00.000Z', cli_version: '0.177.3', ...(base ? { history_base: base } : {}) }) + stays.map(turn).join(''), end = o;
      files.push({ name: path.join(DAY, `rollout-2026-12-22T01-00-0${i}-${tid}${i ? '_' + fid : ''}.jsonl`), text: kept + gone.map(turn).join('') });
      base = { thread_id: fid, end_ordinal_exclusive: end, end_byte_offset: Buffer.byteLength(kept) }; o = end;
    }
    return { tid, files, plain: (i) => { fs.rmSync(files[i].name + '.zst', { force: true }); fs.writeFileSync(files[i].name, files[i].text); }, packed: (i) => { fs.rmSync(files[i].name, { force: true }); fs.writeFileSync(files[i].name + '.zst', pack(files[i].text)); } };
  };
  const pad = 'and so on; '.repeat(70), found = async (ix, words) => { const n = []; for (const w of words.split(' ')) n.push((await ix.search({ q: w })).hits.length); return n.join(' '); };
  // LONG: its present file is longer than the held part (whose bounds are small here) · MIDDLE: of three files the second is compressed · YOUNG: its new
  // file has just begun · a fork whose parent is compressed · one that is one compressed file alone
  const long = backOf([[['firststays'], ['firstgone']], [[pad, pad, pad, pad, 'laterstays']]]), mid = backOf([[['alphastays'], ['alphagone']], [['betastays'], ['betagone']], [['gammastays']]]), young = backOf([[['youngstays'], ['younggone']], [['nextstays']]]);
  const LONG = 'firststays firstgone laterstays', MID = 'alphastays alphagone betastays betagone gammastays', YOUNG = 'youngstays younggone nextstays';
  const over = tidOf(), kid = tidOf(), lone = tidOf();
  fileOf(pack(meta(over) + said('parentwords')), over); fileOf(pack(meta(lone) + said('lonewords')), lone);
  fs.writeFileSync(path.join(DAY, `rollout-2026-12-22T00-00-00-${kid}.jsonl`), line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: kid, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3', forked_from_id: over, forked_from_ordinal_exclusive: 5 } }) + said('forkwords'));
  long.plain(0); mid.plain(0); young.plain(0);
  await CX.refreshCodexRolloutIndex();
  const laid = await indexOf('spans', async (ask, ix) => { for (const c of [long, mid, young]) await ask(c.tid); return `${await found(ix, LONG)} · ${await found(ix, MID)} · ${await found(ix, YOUNG)}`; });
  long.packed(0); long.plain(1); mid.packed(1); mid.plain(2);
  await CX.refreshCodexRolloutIndex();
  ok(laid === '1 1 0 · 1 1 0 0 0 · 1 1 0', 'the index read all three while their first file was the conversation, plain: the turns that are taken back later are found', laid);
  const SMALL = { [ADAPTER]: [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 100;', 'a small held part'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', 'const JSONL_TAIL_BYTES = 2000;', 'a small held part']] };
  const word = (r) => r.skipped || (r.notRead ? 'owed' : r.part ? 'part' : 'read'), dbOf = (dir) => { fs.mkdirSync(path.join(TMP, dir), { recursive: true }); return SI.indexDirFor(path.join(TMP, dir), HOME).dir; };
  const on = (dir) => { if (!fs.existsSync(dbOf(dir))) fs.cpSync(dbOf('spans'), dbOf(dir), { recursive: true }); return dir; };   // that index, once more: its database lies in the folder its data folder's path names
  const walksOf = (dir, n, edits = {}) => indexOf(on(dir), async (ask, ix) => { const out = []; for (let i = 0; i < n; i++) out.push(`${word(await ask(long.tid))} ${await found(ix, LONG)}`); return out.join(' · '); }, workerWith(dir, { ...SMALL, ...edits }));

  // THE FILE GONE BACK TO LIES BEHIND THE HELD PART: nobody else makes a copy of it, and its last record that stays says when the taken-back turns began
  const LOOK = "if (n > 3 || e.code !== 'EZSTNOTREADY') throw e; }\n      await ZP.unpackedHere(fp);\n";
  tidy(); const aR = await walksOf('spans-2', 2, { [STR]: [[LOOK, 'return null; }\n', 'a look alone']] }), a = await walksOf('spans-1', 2);
  ok(a === 'read 1 0 1 · same 1 0 1', `the turn taken back is found no more at the first read of the file that goes on: ${a} of «${LONG}»`, a);
  ok(aR === 'read 1 1 1 · same 1 1 1', `RED (a look alone): it is found for good, ${aR}`, aR);

  sect('③ late');
  // …AND ITS UNPACKING DID NOT END IN ITS TIME, once: owed, not done
  const once = path.join(TMP, 'slow-once'), HERE = 'async function unpackedHere(fp) {\n', SLOW = [HERE, `${HERE}  if (fs.existsSync(${JSON.stringify(once)})) { fs.unlinkSync(${JSON.stringify(once)}); throw slow(fp, LAND_MS); }\n`, 'one unpacking past its time'];
  const late = (dir, edits = {}) => { tidy(); fs.writeFileSync(once, '1'); return walksOf(dir, 3, { [ZPF]: [SLOW], ...edits }); };
  const b = await late('spans-3'), bR = await late('spans-4', { [STR]: [["      else if (!ZP.STAYS.includes(e.code)) missed = 'passes';\n", '', 'done whatever the cause']] });
  ok(b === 'owed 1 1 1 · read 1 0 1 · same 1 0 1', `a time that was not read, for a cause that passes: the conversation is read again at the next walk, ${b}`, b);
  ok(bR === 'read 1 1 1 · same 1 1 1 · same 1 1 1', `RED (done whatever the cause): the turn is found for good, ${bR}`, bR);


  sect('③ young');
  // ITS NEW FILE HAS JUST BEGUN, half of its first record is written: which file it goes on from is not known yet, so the conversation is owed
  const looks = (dir, n, edits = {}, then = () => { }) => indexOf(on(dir), async (ask, ix) => { const out = []; for (let i = 0; i < n; i++) { if (i === 1) await then(); out.push(`${word(await ask(young.tid))} ${await found(ix, YOUNG)}`); } return out.join(' · '); }, workerWith(dir, edits));
  const begun = (dir, edits) => { young.plain(1); fs.truncateSync(young.files[1].name, 60); return looks(dir, 3, edits, async () => { await new Promise((r) => setTimeout(r, 20)); young.plain(1); }); };
  const y = await begun('spans-8'), yR = await begun('spans-9', { [STR]: [[' : fp === present && !!m.begun);', ' : false);', 'a head with no id owes nothing']] });
  ok(y === 'owed 1 1 0 · read 1 0 1 · same 1 0 1', `a file that has just begun: asked again once its first record stands, ${y} of «${YOUNG}»`, y);
  ok(yR === 'read 1 1 0 · read 1 1 1 · same 1 1 1', `RED (a head with no id owes nothing): the taken-back turn is found for good, ${yR}`, yR);
  // …and one whose first record is longer than the part read for it is not a new one: read once, its file said in the page as one that could not be read
  const first = (text) => { const [a, ...more] = text.split('\n'), r = JSON.parse(a); r.payload.base_instructions = { text: 'x'.repeat(HEAD / 4) }; return [JSON.stringify(r), ...more].join('\n'); };
  fs.writeFileSync(young.files[1].name, first(young.files[1].text));
  const w = await looks('spans-10', 2), wR = await looks('spans-11', 2, { [ADAPTER]: [['cachedStat.size < THREAD_META_HEAD_BYTES ? { begun: true }', 'true ? { begun: true }', 'any head with no id taken for a new one']] });
  ok(w === 'read 1 1 1 · same 1 1 1' && wR === 'owed 1 1 1 · owed 1 1 1', `a first record that is never read here: ${w}; RED (taken for a new file): read again at every walk, ${wR}`, { w, wR });

  sect('③ node');
  // A NODE THAT CANNOT UNPACK, then one that can, over the same index
  const both = async (dir, edits = {}) => {
    const older = await indexOf(on(dir), async (ask, ix) => { const out = []; for (const t of [mid.tid, long.tid, kid, lone]) out.push(`${word(await ask(t))},${word(await ask(t))}`); return `${out.join(' ')} · ${await found(ix, MID)} · ${await found(ix, LONG)} · ${await found(ix, 'forkwords parentwords lonewords')} · ${(await ix.call('status', {})).conversations}`; }, workerWith(dir + '-old', { ...SMALL, ...edits }, { old: true }));
    const newer = await indexOf(dir, async (ask, ix) => { const out = []; for (const t of [mid.tid, long.tid, kid, lone]) out.push(`${word(await ask(t))},${word(await ask(t))}`); return `${out.join(' ')} · ${await found(ix, MID)} · ${await found(ix, LONG)} · ${await found(ix, 'forkwords parentwords lonewords')}`; }, workerWith(dir, { ...SMALL, ...edits }));
    return { older, newer };
  };
  const c = await both('spans-5'), cR = await both('spans-6', { [IX]: [["read ? (part ? 'part' : 'done') :", "read ? 'done' :", 'done whatever is owed']] });
  ok(c.older === 'part,same part,same part,same cannot-unpack,cannot-unpack · 1 1 0 0 1 · 1 1 1 · 1 0 0 · 6', `on a Node that cannot unpack each is read as far as it goes and left alone, and the one that is compressed whole is passed over by name: ${c.older}`, c.older);
  ok(c.newer === 'read,same read,same read,same read,same · 1 0 1 0 1 · 1 0 1 · 1 1 1', `on a newer one all of them are read again, once: ${c.newer}`, c.newer);
  ok(cR.newer === 'same,same same,same same,same read,same · 1 1 0 0 1 · 1 1 1 · 1 0 1', `RED (done whatever is owed): the newer Node passes them over for good, ${cR.newer}`, cR.newer);
  const NEED = "if (n !== null) return n; need = { f, e: ZP.refusedFor('EZSTUNSUPPORTED', f.fp) }; }";
  const alone = await indexOf('spans-7', async (ask) => `${word(await ask(lone))},${word(await ask(lone))}`, workerWith('spans-7', { [STR]: [[NEED, 'return n; }', 'a file it cannot unpack asked of nobody']] }, { old: true }));
  ok(alone === 'owed,owed', `RED (a file it cannot unpack asked of nobody): the one compressed whole is tried and read again at every walk, ${alone}`, alone);

  // THE TWO OTHER ROADS THAT KNOW THE STATE 'part' (主开发 r16186), on the Node that cannot unpack: a conversation that is live is left alone though its file
  // has grown, and the step to the index's next shape has it read again, as «done» is on both
  const roads = async (dir, edits = []) => {
    const old = (tag, more = []) => workerWith(dir + tag, { [IX]: [...edits, ...more] }, { old: true });
    const out = await indexOf(on(dir), async (ask, ix) => { const r = [await ask(kid), await ask(mid.tid)]; fs.appendFileSync(mid.files[2].name, said('one word more')); r.push(await ix.call('indexConversation', { sid: mid.tid, backend: 'codex', cwd: '/work/made-up', live: true })); return r.map(word); }, old('-old'));
    return [...out, await indexOf(dir, async (ask) => word(await ask(kid)), old('-next', [['const SCHEMA_VERSION = 3;', 'const SCHEMA_VERSION = 4;', 'the next shape of the index']]))].join();
  };
  const p = await roads('spans-12'), pL = await roads('spans-13', [["(cur.state === 'done' || cur.state === 'part')", "cur.state === 'done'", 'a live one read again']]), pS = await roads('spans-14', [["SET state = 'migrated' WHERE state IN ('done', 'part')", "SET state = 'migrated' WHERE state = 'done'", 'left out of the step']]);
  ok(p === 'part,part,live,part', `a live conversation in the state «part» is left alone, and the step to the index's next shape has one read again: ${p}`, p);
  ok(pL === 'part,part,part,part' && pS === 'part,part,live,same', `RED (a live one read again): ${pL}; RED («part» left out of the step): ${pS}, never read again there`, { pL, pS });

  sect('③ in hand');
  // THE INDEX's THREAD, ITS OWN EARLIER FILE NOT COMING (this thread, the real reader): a cause that passes is thrown by name, a copy that never stands is asked for
  // three times, and however it ends nothing stays in hand (a record in hand is never tidied away)
  const pair = backOf([[['one'], ['two']], [['three']]]); pair.packed(0); pair.plain(1);
  await CX.refreshCodexRolloutIndex();
  const SPANS = "  const ZP = require('./zst-plain.js'), partial = {}, spans = [];\n", OPEN = "  async unpackHere() {\n    const ZP = require('./zst-plain.js'),";
  const madeWith = (body, tag, edits = []) => {
    const zp = M.write(ZPF, anchored(read(ZPF), HERE, HERE + body, tag), tag);
    return { Z: require(zp), S: M.load(STR, [[OPEN, `  async unpackHere() {\n    const ZP = require(${JSON.stringify(zp)}),`], [SPANS, SPANS.replace("'./zst-plain.js'", JSON.stringify(zp))], ...edits].reduce((s, [from, to]) => anchored(s, from, to, tag), read(STR)), tag + '-store') };
  };
  const inHand = async (Z) => { let n = null; await Z.plainReady('/made-up/none', async (f, known, keep) => { n = keep.length; return { plain: f }; }); return n; };
  const reads = async ({ Z, S }) => { tidy(); globalThis.__asks = 0; const sm = readerOf(S, pair.tid); let end; try { await sm.unpackHere(); sm.raw(); end = sm.notLoaded ? 'not loaded' : 'loaded'; } catch (e) { end = e.code; } return `${end}, ${globalThis.__asks} asked, ${await inHand(Z)} in hand`; };
  const spansOf = async ({ Z, S }) => { tidy(); globalThis.__asks = 0; const r = await S.codexTakenBackSpans(pair.tid); return `${r.spans.length} ${r.missed}, ${globalThis.__asks} asked, ${await inHand(Z)} in hand`; };
  const DIES = '  globalThis.__asks++; throw slow(fp, LAND_MS);\n', NEVER = "  if (++globalThis.__asks > 9) throw named('EZSTBIG', 'a stand-in: enough'); return true;\n", IN_READ = '    } finally { letGo(); }\n  }\n\n  /** B-a60e remainder, FOLDED', IN_SPANS = '    } finally { letGo(); }\n  }\n  return { spans, missed };';
  const d = [await reads(madeWith(DIES, 'dies')), await reads(madeWith(DIES, 'dies-passed', [['        if (mine && !ZP.STAYS.includes(no.code)) throw no;\n', '']])), await reads(madeWith(DIES, 'dies-kept', [[IN_READ, IN_READ.replace('letGo(); ', '')]]))];
  ok(d.join(' · ') === 'EZSTSLOW, 1 asked, 0 in hand · loaded, 1 asked, 0 in hand · EZSTSLOW, 1 asked, 2 in hand', `its earlier file's unpacking past its time: ${d[0]}; RED (passed over as a parent is): ${d[1]}, so «done» without it; RED (let go of nowhere): ${d[2]}`, d);
  const n3 = [await reads(madeWith(NEVER, 'never')), await reads(madeWith(NEVER, 'never-counted', [['n = (asked.get(fp) || 0) + 1;', 'n = 1;']]))];
  ok(n3[0] === 'EZSTNOTREADY, 3 asked, 0 in hand' && / 10 asked, 0 in hand$/.test(n3[1]), `a copy that never stands: ${n3[0]}; RED (the askings not counted): without end, stopped here at the tenth, ${n3[1]}`, n3);
  const s3 = [await spansOf({ Z: ZP, S: ST }), await spansOf(madeWith(NEVER, 'spans-never')), await spansOf(madeWith(NEVER, 'spans-counted', [['if (n > 3 || e.code', 'if (e.code']])), await spansOf(madeWith(DIES, 'spans-kept', [[IN_SPANS, IN_SPANS.replace('letGo(); ', '')]]))];
  ok(s3[0].startsWith('1 null, ') && s3[0].endsWith(', 0 in hand') && s3[1] === '0 passes, 3 asked, 0 in hand' && / 10 asked, 0 in hand$/.test(s3[2]) && s3[3] === '0 passes, 1 asked, 2 in hand', `when its turns were taken back: ${s3[0]}; a copy that never stands: ${s3[1]}; RED (the askings not counted): ${s3[2]}; RED (let go of nowhere): ${s3[3]}`, s3);
}

sect('end');
console.log(`  NOTE ⏱ sections (ms): ${SECT.slice(0, -1).map(([k, at], i) => `${k} ${Math.round(SECT[i + 1][1] - at)}`).join(' · ')}`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
report();
