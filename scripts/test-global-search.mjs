#!/usr/bin/env node
// test-global-search — SEARCH EVERYTHING (lane global-search, .221): the PURE rules as tables
// (src/search-model.js), the index worker over FIXTURE transcripts of two harnesses (a claude JSONL,
// a codex rollout, a codex .jsonl.zst — every one through its descriptor's reader), the measured size
// bound (index ≤ 6× the indexed text, PRINTED), cursor resume after a kill mid-walk (row count exact),
// the live door (a real normalizer's cards), artifacts (index, re-index on edit, removal), the routes
// (cookie-only, agent 403, scope, operators only), the rebuild, and the censuses (no harness id, no
// store of the five clear kinds) — with 4 patched-copy controls: the trigram tokenizer, no cursor,
// the index under data/, a raw-shape branch for one harness.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import http from 'node:http';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const FIX = path.join(REPO, 'scripts/fixtures/global-search');
const MUT = mutantCopies('global-search', REPO);
// B-7e49 (主开发 r9218, lane bl-ci): §10's RED CONTROLS whose RUNS cost seconds (each a whole scene over a patched copy, about
// 350 ms) run in the heavy twin scripts/test-global-search-reds.mjs (GLOBAL_SEARCH_REDS=1, this whole file), moved verbatim
// (guarded, never re-indented); every law keeps its GREEN leg here. §6b's five reds (E7 step four unit A's follow, 主开发 r11151 T8,
// lane bl-chat-a) ride the same twin: each a whole scene over its own index worker
const REDS = process.env.GLOBAL_SEARCH_REDS === '1';
// 主开发 r18795 (lane bl-ci): THE SECOND PART — §10 (a cleared group message) and §11 (who wrote a hit) — runs in the FAST part twin
// scripts/test-global-search-cleared.mjs (GLOBAL_SEARCH_PART=cleared): §3's world, then these two; the main run stops before them (said in
// place), the heavy twin runs the file whole. Guarded in place, never re-indented
const CLEARED = process.env.GLOBAL_SEARCH_PART === 'cleared';
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(cond, name, extra?)'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const M = require(path.join(REPO, 'src/search-model.js'));
const SI = require(path.join(REPO, 'src/server/search-index.js'));
const quiet = { log() { }, warn() { }, error() { } };

if (!CLEARED) {
// ── §1 THE PURE RULES ──
console.log('§1 the PURE rules (search-model.js)');
const SEG = [
  ['限额刷新', '限额 额刷 刷新'], ['限额', '限额'], ['额', '额'], ['Gmail 限额', 'Gmail 限额'], ['カタカナ', 'カタ タカ カナ'], ['ひらがな', 'ひら らが がな'],
  ['한국어', '한국 국어'], ['abc限额def', 'abc 限额 def'], ['quota-units 2026', 'quota-units 2026'], ['𠀀𠀁', '𠀀𠀁'], ['你好，世界', '你好 ， 世界'],
];
for (const [i, o] of SEG) ok(M.segment(i).replace(/\s+/g, ' ').trim() === o, `segment(${JSON.stringify(i)}) → ${JSON.stringify(o)}`, M.segment(i));
const QF = [
  ['限额', '"限额"'], ['限额刷新', '"限额 额刷 刷新"'], ['限额 Gmail', '"限额" AND "gmail" *'], ['unresp', '"unresp" *'], ['a', '"a"'], ['额', '"额" *'],
  ['"quota units" 限额', '"quota units" AND "限额"'], ['NEAR(a b)', '"near a" AND "b"'], ['AND OR NOT', '"and" AND "or" AND "not" *'], ['col:x', '"col x"'], ['*', ''], ['"" ()', ''], ['  ', ''], ['^-+', ''],
];
for (const [i, o] of QF) ok(M.queryFor(i) === o, `queryFor(${JSON.stringify(i)}) → ${JSON.stringify(o)}`, M.queryFor(i));
const card = (role, content) => ({ id: 's:k', role, content });
ok(M.textOf(card('user', [{ type: 'text', text: 'hi' }])) === 'hi' && M.textOf(card('assistant', [{ type: 'thinking', text: 'no' }, { type: 'text', text: 'yes' }, { type: 'tool_call', input: { a: 1 } }])) === 'yes',
  'textOf: user / assistant text blocks only (thinking + tool call excluded)');
ok(M.textOf(card('assistant', [{ type: 'text', text: '<!-- to-user -->\nIt is six.' }])) === 'It is six.' && M.textOf(card('user', [{ type: 'text', text: '<!-- to-user --> is what?' }])).startsWith('<!--'), 'textOf: the line by which an agent says that its words are for the person is no word of it (src/to-user.js); what a person wrote stays');
{ const CT = require(path.join(REPO, 'src/card-search-text.js')), said = card('assistant', [{ type: 'text', text: '<!-- to-user -->\nIt is six.' }]); ok(['window', 'named'].every((form) => CT.cardSearchText(said, form) === 'It is six.'), 'nor is it one for the search in one conversation, in either form'); }
ok(M.textOf(card('tool', [{ type: 'tool_result', output: 'x' }])) === '' && M.textOf(card('system', [{ type: 'text', text: 'x' }])) === '' && M.textOf(null) === '', 'textOf: a tool / system card or nothing → not indexed');
ok(Buffer.byteLength(M.textOf(card('user', [{ type: 'text', text: '限'.repeat(40000) }]))) <= 64 * 1024, 'textOf: one row is capped at 64 KB (never mid-character)');
const KIND = [['/a/b.md', 'text'], ['/a/b.TS', 'text'], ['/a/b.html', 'html'], ['/a/b.docx', 'docx'], ['/a/b.png', null], ['/a/b.pdf', null]];
for (const [p, k] of KIND) ok(M.kindOf(p).kind === k, `kindOf(${p}) → ${k}${k ? '' : ' (skipped: ' + M.kindOf(p).skipped + ')'}`);
const html = M.artifactTextOf({ path: '/x.html', bytes: Buffer.from(fs.readFileSync(path.join(FIX, 'page.html'))) });
ok(/报告/.test(html.text) && /HTML 里的限额 & more/.test(html.text) && !/styleword|scriptword/.test(html.text), 'artifactTextOf(html): text only — style / script dropped, entities decoded', html);
ok(M.artifactTextOf({ path: '/x.bin.txt', bytes: Buffer.from([0, 1, 2, 65]) }).skipped === 'binary content' && M.artifactTextOf({ path: '/x.png', bytes: Buffer.from('x') }).skipped, 'artifactTextOf: binary bytes and unknown kinds are skipped WITH a reason');
const sn = M.snippetOf('x'.repeat(200) + ' 今天的限额刷新了 Gmail ' + 'y'.repeat(200), M.highlightTerms('限额 gmail'));
ok(sn.head && sn.tail && sn.text.length <= 140 && sn.ranges.length === 2 && sn.ranges.every(([a, b]) => ['限额', 'gmail'].includes(sn.text.slice(a, b).toLowerCase())), 'snippetOf: ±60 chars around the first hit, ranges = offsets of every term in the snippet', sn);
const rows = [{ kind: 'message', sid: 'A', score: -3, ts: 1 }, { kind: 'message', sid: 'A', score: -2, ts: 2 }, { kind: 'message', sid: 'B', score: -3, ts: 9 }, { kind: 'message', sid: 'A', score: -1, ts: 3 }, { kind: 'message', sid: 'A', score: -1, ts: 4 }, { kind: 'artifact', sessionId: 'C', path: '/p', score: -5, mtime: 1 }];
const rk = M.rankRows(rows);
ok(rk.map((g) => g.sid).join(',') === 'C,B,A' && rk[2].hits.length === 3 && rk[2].more === 1 && rk[2].hits[2].ts === 4, 'rankRows: grouped by conversation, best bm25 first, a tie by recency, ≤ 3 shown + "+N more"', rk.map((g) => [g.sid, g.hits.length, g.more]));

// ── §2 THE QUERY FUZZ against a real FTS5 table (unicode61, our segmentation) ──
console.log('§2 queryFor fuzz: 500 random strings never throw and never match everything');
{
  const emit = process.emitWarning; process.emitWarning = () => { }; // node:sqlite's ExperimentalWarning (expected)
  const { DatabaseSync } = require('node:sqlite');
  process.emitWarning = emit;
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE VIRTUAL TABLE f USING fts5(body, tokenize = 'unicode61 remove_diacritics 2')");
  const docs = ['alpha bravo 限额刷新', 'charlie delta 发现页', 'echo foxtrot カタカナ', 'golf hotel 한국어', 'india juliet quota'];
  for (const d of docs) db.prepare('INSERT INTO f (body) VALUES (?)').run(M.segment(d));
  const CH = ['"', '(', ')', '*', '^', ':', '-', '+', 'AND', 'OR', 'NOT', 'NEAR', ' ', '{', '}', ',', 'a', 'b', '限', '额', 'カ', '\\', "'", '.', '/', 'x', '0', 'alpha', 'q'];
  let seed = 0x5eed; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  let threw = 0, all = 0, empty = 0; const bad = [];
  for (let i = 0; i < 500; i++) {
    let s = ''; const n = 1 + Math.floor(rnd() * 8); for (let j = 0; j < n; j++) s += CH[Math.floor(rnd() * CH.length)];
    let mq; try { mq = M.queryFor(s); } catch (e) { threw++; bad.push(s); continue; }
    if (!mq) { empty++; continue; }
    try { const c = db.prepare('SELECT COUNT(*) AS n FROM f WHERE f MATCH ?').get(mq).n; if (c === docs.length) { all++; bad.push(s); } } catch (e) { threw++; bad.push(s + ' ⇒ ' + mq + ' ⇒ ' + e.message); }
  }
  ok(threw === 0 && all === 0, `500 fuzzed queries: ${threw} threw, ${all} matched every row, ${empty} had no words (answered empty)`, bad.slice(0, 4));
  ok(db.prepare('SELECT COUNT(*) AS n FROM f WHERE f MATCH ?').get(M.queryFor('限额')).n === 1 && db.prepare('SELECT COUNT(*) AS n FROM f WHERE f MATCH ?').get(M.queryFor('qu')).n === 1, 'the 2-character Chinese query and a trailing Latin prefix each find their row');
}

}
// ── a scratch HOME with the fixture transcripts where each harness's locate looks ──
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-home-'));
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-data-'));
process.env.HOME = home;
const SID = '0f5e1a00-0000-4000-8000-00000000a001', TA = '0199aaaa-0000-7000-8000-00000000c0a1', TB = '0199bbbb-0000-7000-8000-00000000c0b2';
const proj = path.join(home, '.claude/projects/-w-proj'); fs.mkdirSync(proj, { recursive: true });
fs.copyFileSync(path.join(FIX, `claude-${SID}.jsonl`), path.join(proj, SID + '.jsonl'));
const cdir = path.join(home, '.codex/sessions/2026/10/05'); fs.mkdirSync(cdir, { recursive: true });
fs.copyFileSync(path.join(FIX, 'codex-rollout-a.jsonl'), path.join(cdir, `rollout-2026-10-05T10-00-00-${TA}.jsonl`));
fs.writeFileSync(path.join(cdir, `rollout-2026-10-05T10-00-00-${TB}.jsonl.zst`), zlib.zstdCompressSync(fs.readFileSync(path.join(FIX, 'codex-rollout-b.jsonl'))));
const CONVS = [{ sid: SID, backend: 'claude', cwd: '/w/proj' }, { sid: TA, backend: 'codex', cwd: '/w/codex' }, { sid: TB, backend: 'codex', cwd: '/w/codex' }];
const mk = (o = {}) => SI.create({ dataDir, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...o });

console.log('§3 the worker over fixture transcripts of two harnesses (each through its descriptor)');
let ix = mk();
ix.start();
const idx = [];
for (const c of CONVS) idx.push(await ix.call('indexConversation', c));
ok(idx.every((r) => r.parsed && r.rows >= 2), `claude JSONL + codex rollout + codex .jsonl.zst all parsed (${idx.map((r) => r.rows + ' rows').join(', ')})`, idx);
const q = async (s, scope) => (await ix.search({ q: s, scope }));
let r = await q('限额');
const sids = new Set(r.hits.map((h) => h.sid));
ok(sids.has(SID) && sids.has(TA) && sids.has(TB) && r.hits.every((h) => h.snippet.ranges.length), `"限额" (2 characters) lists all three conversations with highlighted snippets (${r.total} hits)`, r.hits.map((h) => [h.sid.slice(0, 6), h.snippet.text]));
r = await q('限额 refill');
ok(r.hits.length === 1 && r.hits[0].sid === SID && r.hits[0].role === 'assistant', '"限额 refill" narrows to the one assistant message (AND between terms)', r.hits);
ok((await q('unresp')).hits.length === 1 && (await q('カタカナ')).hits.length === 1 && (await q('한국어')).hits.length === 1, 'a trailing Latin prefix, a katakana run and a Hangul run each find their message');
const none = await Promise.all(['zebrathought', 'toolargword', 'toolresultword'].map((w) => q(w)));
ok(none.every((x) => x.total === 0), 'thinking, tool inputs and tool results of both harnesses are NOT indexed', none.map((x) => x.total));
ok((await q('NEAR(" *')).total === 0 && (await q('"" ()')).empty === 'no-words', 'a query of operators only answers empty (never everything, never an error)');

if (!CLEARED) {
console.log('§4 the size bound + the backfill rate (measured, printed)');
{
  const big = path.join(home, '.claude/projects/-w-big'); fs.mkdirSync(big, { recursive: true });
  const BS = '0f5e1a00-0000-4000-8000-00000000b16b';
  const W = ['限额', '刷新', '发现页', '读取', '浏览器', '回复', 'quota', 'refill', 'browser', 'thread', 'reply', 'index', 'カタカナ', '検索', 'search', 'message'];
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const lines = [];
  for (let i = 0; i < 3000; i++) {
    let t = ''; for (let j = 0; j < 40; j++) t += W[Math.floor(rnd() * W.length)] + (rnd() < 0.5 ? ' ' : '');
    lines.push(JSON.stringify(i % 2 ? { type: 'assistant', uuid: 'b' + i, sessionId: BS, timestamp: new Date(1e12 + i * 1000).toISOString(), message: { id: 'msg_b' + i, role: 'assistant', content: [{ type: 'text', text: t }, { type: 'tool_use', id: 't' + i, name: 'Bash', input: { command: 'x'.repeat(600) } }] } }
      : { type: 'user', uuid: 'b' + i, sessionId: BS, timestamp: new Date(1e12 + i * 1000).toISOString(), message: { role: 'user', content: t } }));
  }
  fs.writeFileSync(path.join(big, BS + '.jsonl'), lines.join('\n') + '\n');
  // the rate is the BACKFILL's own (its progress record: bytes read, ms) — the product's number, printed, never judged
  await ix.close(); ix = mk({ listConversations: async () => [{ sid: BS, backend: 'claude', cwd: '/w/big' }] }); ix.start();
  await ix.backfill({ reason: 'suite' });
  const bf = ix.stats().backfill, br = { rows: bf.rows, bytes: bf.bytes }, ms = Math.max(1, bf.ms);
  const before = (await ix.status()).index;
  await ix.close(); ix = mk(); ix.start(); // a restart checkpoints the WAL: the main file is the index's real size
  const st = (await ix.status()).index;
  const ratio = st.bytes / st.textBytes;
  console.log(`    MEASURED: ${st.rows} rows, ${(st.textBytes / 1048576).toFixed(2)} MB of indexed text → index ${(st.bytes / 1048576).toFixed(2)} MB = ${(ratio * 100).toFixed(0)} % of the text; backfill ${(br.bytes / 1048576).toFixed(2)} MB of JSONL in ${ms.toFixed(0)} ms = ${(br.bytes / 1048576 / (ms / 1000)).toFixed(1)} MB/s`);
  ok(br.rows === 3000 && ratio <= 6, `index ≤ 6× the indexed text on the fixture (${(ratio * 100).toFixed(0)} %, detail=full: phrase queries need positions)`, { st, before });
}

console.log('§5 cursor resume: a worker killed mid-walk indexes nothing twice');
async function walkResume(workerFile) {
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-data2-'));
  const make = () => SI.create({ dataDir: d2, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
  let a = make(); a.start();
  for (const c of CONVS.slice(0, 2)) await a.call('indexConversation', c);
  await a.close(); // the kill: a third conversation never started
  a = make(); a.start();
  const second = [];
  for (const c of CONVS) second.push(await a.call('indexConversation', c));
  const rows = (await a.call('status', {})).rows;
  await a.close({ final: true });
  return { parsed: second.filter((x) => x.parsed).length, rows };
}
const expectRows = idx.reduce((n, x) => n + x.rows, 0);
const res = await walkResume(null);
ok(res.parsed === 1 && res.rows === expectRows, `after the kill the walk re-read 1 of 3 transcripts (the cursors held the other 2) and the row count is exact (${res.rows} = ${expectRows})`, res);
const W0 = read('src/search-index-worker.js');
const noCursor = MUT.write('src/search-index-worker.js', editAnchor(W0, "if (cur && !reread && cur.size === st.size && cur.mtime === mtime) return", "if (false) return", "src/search-index-worker.js"), 'nocursor');
const resN = await walkResume(noCursor);
ok(resN.parsed === 3, `CONTROL (no cursor): the resumed walk re-reads all 3 transcripts — the resume leg goes RED (${resN.parsed} parsed)`, resN);

console.log('§6 the live door: a real normalizer\'s new complete cards are appended');
{
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const LS = '0f5e1a00-0000-4000-8000-0000000011fe';
  const s = { backend: 'claude', backendSessionId: LS, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-live') };
  await ix.close(); ix = mk({ liveDebounceMs: 20 }); SI.use(ix);
  s._normalizer.processLive({ type: 'user', uuid: 'lu1', message: { role: 'user', content: '直播里的限额问题' } });
  s._normalizer.processLive({ type: 'assistant', uuid: 'la1', message: { id: 'msg_live_1', role: 'assistant', content: [{ type: 'text', text: 'live answer about 限额' }] } });
  s._normalizer.processLive({ type: 'result', subtype: 'success' }); // the turn ends: the streaming card completes
  /** a flush asked for (twice, one behind the other), made, and answered by the worker → how many were made; 0: none within 10 s. Never a wait by the clock: 300 ms behind the ask nothing was written yet at one first try of a hosted run (52232478476), for a first
   *  walk asks the index what it has before it hands anything over (row B-07ae); and «nothing appended» was said of a flush that nobody had seen made */
  const flushed = async () => {
    const n = () => (s._searchIx && s._searchIx.flushes) || 0, f0 = n(), t0 = Date.now(); SI.noteLive(s); SI.noteLive(s);
    while (!(n() > f0 && !ix.stats().liveWalks) && Date.now() - t0 < 10000) await new Promise((rr) => setTimeout(rr, 5));
    await ix.call('status', {}); return n() - f0;
  };
  const first = await flushed(); r = await q('限额');
  const live = r.hits.filter((h) => h.sid === LS);
  ok(live.length === 2 && live.every((h) => /^(u|m):/.test(h.uuid)), `two live cards appended once each through SI.noteLive (debounced: ${first} flush made) — mids are the normalizer's record keys (${live.map((h) => h.uuid).join(', ')})`, { first, live });
  const again = await flushed(), twice = (await q('直播')).hits.length;
  ok(again > 0 && twice === 1, `a second flush of the same cards (${again} made) appends nothing: no duplicate rows (${twice} hit)`, { again, twice });
  ok(/feedLive: \(s, m\) => \{ feedLive\(s, m\); SEARCH\.noteLive\(s\); \}/.test(read('src/server/session-stdout.js')), 'session-stdout\'s ONE feedLive gate (every stdout consumer feeds through it) tells the search index');
}

console.log('§6b E7 step four unit A (主开发 r11038 S1 / r11060 (a)): a re-key moves the kept row — a hit never names an id no card holds for longer than one flush');
{
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const CL = require(path.join(REPO, 'src/server/card-lines.js'));
  const J = (x) => JSON.stringify(x);
  const W1 = read('src/search-index-worker.js'), O1 = read('src/server/search-index.js');
  const U = '0f5e1a00-0000-4000-8000-0000000017aa', WORD = 'quokkalantern';
  const typedScene = (sid) => {
    const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-rk') };
    const raw = { type: 'user', message: { role: 'user', content: `where is the ${WORD}` }, msgId: 'w-rk1', timestamp: new Date().toISOString(), _fromWebui: true };
    const rawJson = JSON.stringify(raw);   // its bytes before the normalizer reads it (the hash id is of them)
    s._normalizer.processLive(raw);
    s._normalizer.processLive({ type: 'frame_stamp', msg_id: 'w-rk1', cli_uuid: U });
    const typed = s._normalizer.messages.find((m) => m.role === 'user');
    return { s, typed, rawJson, from: typed && typed.id, to: `w-rk:u:${U}` };
  };
  const wait = (ms) => new Promise((rr) => setTimeout(rr, ms));
  const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(5); } return false; };
  const hitOf = async (x, sid) => ((await x.search({ q: WORD })).hits || []).filter((h) => h.sid === sid).map((h) => h.uuid);
  // ONE scene: the typed message indexed live under its hash key, then re-keyed by the hub's census and handed to the index (noteRekeys)
  // its bound out is a MARK, never its last read (test-ci-gate-pass's census: a wait never answers with what it last read)
  const hitUntil = async (x, sid, want, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const l = await hitOf(x, sid); if (want(l)) return l; await wait(15); } return { timedOut: ms }; };
  const run = async ({ Mod = SI, workerFile = null, tag, green = true, redFact = null, reset = false }) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, ...(workerFile ? { workerFile } : {}) });
    const sid = `0f5e1a00-0000-4000-8000-${tag.padStart(12, '0').slice(-12)}`;
    const T = typedScene(sid);
    try {
      x.noteLive(T.s);
      const before = await hitUntil(x, sid, (l) => l.length === 1, 3000);
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      if (reset) T.s._normEpoch = (T.s._normEpoch || 0) + 1;   // a rebuild of the history replaces the cursor before the flush
      // 主开发 r11151 T8: every scene waits on a FACT, bounded — a green one on the new key named; a red one on the fact its broken road
      // reached (the move answered, the move refused), then reads
      const reached = green ? true : await until(() => !!redFact && redFact(x, T), 3000);
      const after = green ? await hitUntil(x, sid, (l) => J(l) === J([`u:${U}`]), 3000) : (reached ? await hitOf(x, sid) : { timedOut: 3000 });
      return { before, after, id: T.typed.id };
    } finally { await x.close({ final: true }); }
  };
  const hk = (l) => l.length === 1 && /^h:/.test(l[0]);
  // (1) THE MOVE: the hit names the card's new key after one flush; RED (the hub hands no moves): the hit still names the hash key
  const moved = await run({ tag: '1' });
  const NOMOVE = MUT.load('src/server/search-index.js', editAnchor(O1, "    call('rekeyMessages', { sid, host: session.host || '', moves })\n", '    Promise.resolve({ moved: 0, dropped: 0 })\n', 'src/server/search-index.js'), 'rk-nomove');
  const stale = !REDS ? null : await run({ Mod: NOMOVE, tag: '2', green: false, redFact: (x) => x.stats().rowsMoved === 0 });
  ok(hk(moved.before) && J(moved.after) === J([`u:${U}`]) && moved.id === `w-rk:u:${U}` && (!REDS || hk(stale.after)),
    `a typed message's kept row moves with its re-key: ${J(moved.before)} → ${J(moved.after)}; RED (no move handed): the hit still names ${REDS ? J(stale.after) : '(its red: the heavy twin test-global-search-reds)'} — an id no card holds`, { moved, stale });
  // 主开发 r11151 T1 (a): A CURSOR REPLACED CARRIES THE MOVES IT OWES — the history rebuilt between the re-key and its flush: the message
  // is found ONCE, under its new key. RED (the owed moves thrown away with the old cursor): found twice, one hit naming the hash key
  const carried = await run({ tag: '7', reset: true });
  // in this tree a NEW cursor also HEALS a typed message's hash row where its record's row stands (row B-8685): that road covers this
  // scene too, so the red takes BOTH away — the owed moves thrown away AND the new cursor's heal left out
  const NOCARRY = MUT.load('src/server/search-index.js', editAnchor(editAnchor(O1, '      const owed = cur ? { moves: (cur.moves || []).filter(fits), redo: (cur.redo || []).filter(fits), tries: cur.tries || 0 } : null;\n', '      const owed = null;\n', 'src/server/search-index.js'), 'walked: new Set(), heal: true, ...(owed', 'walked: new Set(), heal: false, ...(owed', 'src/server/search-index.js'), 'rk-nocarry');
  const lost = !REDS ? null : await run({ Mod: NOCARRY, tag: '8', reset: true, green: false, redFact: (x, T) => !!T.s._searchIx && T.s._searchIx.epoch === 2 && x.stats().appended >= 2 });
  ok(J(carried.after) === J([`u:${U}`]) && (!REDS || (Array.isArray(lost.after) && lost.after.length === 2 && lost.after.some((h) => /^h:/.test(h)))),
    `a cursor replaced before the flush carries its owed move: found once (${J(carried.after)}); RED (the moves thrown away and the new cursor's heal left out): found ${REDS ? (Array.isArray(lost.after) ? lost.after.length : '?') : '(its red: the heavy twin test-global-search-reds)'} times (${REDS ? J(lost.after) : ''})`, { carried, lost });
  // 主开发 r11211 W1 — THE CARRY ASKS THE NEW NORMALIZER: the history rebuilt before the flush mints the HASH id again (the ring's copy
  // drawn first): the owed move is not carried — the message stays found once under the id its card holds. RED (carried unasked): the row
  // moves to a key no card holds
  const remint = async (Mod, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-w1${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20 });
    const sid = `0f5e1a00-0000-4000-8000-0000000017e${tag}`, T = typedScene(sid);
    try {
      x.noteLive(T.s);
      await hitUntil(x, sid, (l) => l.length === 1, 3000);
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      const mm2 = require(path.join(REPO, 'src/normalizers.js')).createMessageManager('claude', 'w-rk'); mm2.processLive(JSON.parse(T.rawJson));   // the rebuild re-mints the hash id (the same bytes)
      T.s._normalizer = mm2; T.s._normEpoch = 2;
      await until(() => !!T.s._searchIx && T.s._searchIx.epoch === 2, 3000);
      await until(() => x.stats().rowsMoved !== undefined, 400);
      return { held: mm2.messages.find((m) => m.role === 'user').id, after: await hitOf(x, sid) };
    } finally { await x.close({ final: true }); }
  };
  const w1 = await remint(SI, '1');
  const CARRYALL = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, '      const fits = (x) => !!(x && mm.messageIndex && mm.messageIndex.has(x.to) && !mm.messageIndex.has(x.from));\n', '      const fits = () => true;\n', 'src/server/search-index.js'), 'rk-carryall');
  const w1red = !REDS ? null : await remint(CARRYALL, '2');
  ok(/:h:/.test(w1.held) && J(w1.after) === J([w1.held.slice(w1.held.indexOf(':') + 1)]) && (!REDS || w1red.after.includes(`u:${U}`)),
    `a rebuild that mints the hash id again: the owed move not carried, the row stays under the id the card holds (${J(w1.after)}); RED (carried unasked): the row moved to an id no card holds, ${REDS ? J(w1red.after) : '(its red: the heavy twin)'}`, { w1, w1red });
  // 主开发 r11211 W2 — A MOVE IN FLIGHT WHEN THE CURSOR IS REPLACED: its refusal is owed to the LIVE cursor, whose next flush drops the old
  // row — found once. RED (owed to the cursor its closure captured): found twice
  const SLOWREFUSE = MUT.write('src/search-index-worker.js', editAnchor(W1, "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n", "async function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n  await new Promise((r) => setTimeout(r, 300)); throw new Error('the move refused late (a suite\\'s worker)');\n", 'src/search-index-worker.js'), 'rk-slowrefuse');
  const inflight = async (Mod, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-w2${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, workerFile: SLOWREFUSE });
    const sid = `0f5e1a00-0000-4000-8000-0000000017f${tag}`, T = typedScene(sid);
    try {
      x.noteLive(T.s);
      await hitUntil(x, sid, (l) => l.length === 1, 3000);
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      await until(() => !!T.s._searchIx && Array.isArray(T.s._searchIx.moves) && T.s._searchIx.moves.length === 0, 2000);   // the move is in flight
      const mm2 = require(path.join(REPO, 'src/normalizers.js')).createMessageManager('claude', 'w-rk');
      mm2.processLive({ type: 'user', uuid: U, message: { role: 'user', content: `where is the ${WORD}` }, timestamp: new Date().toISOString() });   // the history rebuilt: the record's key
      T.s._normalizer = mm2; T.s._normEpoch = 2; x.noteLive(T.s);
      const one = await hitUntil(x, sid, (l) => J(l) === J([`u:${U}`]), 3000);
      return { after: Array.isArray(one) ? one : await hitOf(x, sid) };
    } finally { await x.close({ final: true }); }
  };
  const w2 = await inflight(SI, '1');
  // in this tree the live cursor (a NEW one) also HEALS a typed message's hash row where its record's row stands (row B-8685): that
  // road covers this scene too, so the red takes BOTH away — the refusal owed to the captured cursor AND the new cursor's heal left out
  const CAPTURED = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(editAnchor(O1, '  const liveCur = (session, cur) => { const live = session && session._searchIx; return live && live.mm === session._normalizer ? live : cur; };', '  const liveCur = (session, cur) => cur;', 'src/server/search-index.js'), 'walked: new Set(), heal: true, ...(owed', 'walked: new Set(), heal: false, ...(owed', 'src/server/search-index.js'), 'rk-captured2');
  const w2red = !REDS ? null : await inflight(CAPTURED, '2');
  ok(J(w2.after) === J([`u:${U}`]) && (!REDS || (w2red.after.length === 2 && w2red.after.some((m) => /^h:/.test(m)))),
    `a move refused after the cursor was replaced is owed to the live cursor: found once (${J(w2.after)}); RED (owed to the captured cursor and the new cursor's heal left out): ${REDS ? J(w2red.after) : '(its red: the heavy twin)'}`, { w2, w2red });
  // 主开发 r11372 (2a) — W2 ALONE: the new cursor's heal OFF in BOTH arms, so the red removes only the live-cursor line: owed to the live
  // cursor alone, the message is found once; RED (the same copy, owed to the captured cursor): twice
  const HEALOFF = MUT.load('src/server/search-index.js', editAnchor(O1, 'walked: new Set(), heal: true, ...(owed', 'walked: new Set(), heal: false, ...(owed', 'src/server/search-index.js'), 'rk-healoff');
  const w2alone = await inflight(HEALOFF, '3');
  ok(J(w2alone.after) === J([`u:${U}`]) && (!REDS || (w2red.after.length === 2 && w2red.after.some((m) => /^h:/.test(m)))),
    `W2 alone (the heal off in both arms): owed to the live cursor, found once (${J(w2alone.after)}); RED (the same, owed to the captured cursor): ${REDS ? J(w2red.after) : '(its red: the heavy twin)'}`, { w2alone });
  // (2) A MOVE THAT FAILS IS NOT SILENT: the worker refuses the move, the next flush drops the row and sends the card again under its
  // present id; RED (the fallback left out): the hit still names the hash key
  const REFUSE = MUT.write('src/search-index-worker.js', editAnchor(W1, "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n", "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n  throw new Error('the move refused (a suite\\'s worker)');\n", 'src/search-index-worker.js'), 'rk-refuse');
  const fellBack = await run({ workerFile: REFUSE, tag: '3' });
  const NOFALL = MUT.load('src/server/search-index.js', editAnchor(O1, '() => { counts.moveFailed = (counts.moveFailed || 0) + moves.length; owe(session, cur, moves, flush); });', '() => { counts.moveFailed = (counts.moveFailed || 0) + moves.length; });', 'src/server/search-index.js'), 'rk-nofall');
  const silent = !REDS ? null : await run({ Mod: NOFALL, workerFile: REFUSE, tag: '4', green: false, redFact: (x) => (x.stats().moveFailed || 0) >= 1 });
  ok(hk(fellBack.before) && J(fellBack.after) === J([`u:${U}`]) && (!REDS || hk(silent.after)),
    `a refused move falls to «drop the row, send the card again» at the next flush: ${J(fellBack.after)}; RED (the fallback left out): ${REDS ? J(silent.after) : '(its red: the heavy twin test-global-search-reds)'} stays`, { fellBack, silent });
  // 主开发 r11151 T3: THE FAILURE LOOP HAS A CEILING AND A WORD — a worker that refuses every move and every drop (a full disk) is asked at
  // most MOVE_TRIES flushes in a row; then the moves are left to the backfill, said in ONE journal line. RED (no ceiling): asked for good
  const DEAF = MUT.write('src/search-index-worker.js', editAnchor(editAnchor(W1, "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n", "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n  throw new Error('a full disk (a suite\\'s worker)');\n", 'src/search-index-worker.js'),
    "function dropMessages({ sid, host = '', mids = [] } = {}) {\n", "function dropMessages({ sid, host = '', mids = [] } = {}) {\n  throw new Error('a full disk (a suite\\'s worker)');\n", 'src/search-index-worker.js'), 'rk-deaf');
  const ceiling = async (Mod, tag, fact) => {
    const said = [], d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: { log() { }, error() { }, warn: (l) => said.push(String(l)) }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10, workerFile: DEAF });
    const T = typedScene(`0f5e1a00-0000-4000-8000-0000000017c${tag}`);
    try {
      x.noteLive(T.s);
      await until(() => !!T.s._searchIx && T.s._searchIx.sent.has(T.from) && x.stats().appended > 0, 3000);   // its row stands (row B-07ae: a first walk asks before it sends)
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      const reached = await until(() => fact(x, T), 4000);
      return { reached, left: x.stats().movesLeft || 0, said: said.filter((l) => /let go — the old row stays while the conversation is live .* it goes at the next backfill read after the conversation ends, or at a new cursor's heal/.test(l)), tries: T.s._searchIx.tries, owed: (T.s._searchIx.redo || []).length + (T.s._searchIx.moves || []).length };
    } finally { await x.close({ final: true }); }
  };
  const capped = await ceiling(SI, '1', (x) => (x.stats().movesLeft || 0) >= 1);
  const NOCEIL = MUT.load('src/server/search-index.js', editAnchor(O1, '    if (cur.tries > MOVE_TRIES) {\n', '    if (false) {\n', 'src/server/search-index.js'), 'rk-noceil');
  const forever = !REDS ? null : await ceiling(NOCEIL, '2', (x, T) => (T.s._searchIx.tries || 0) > 7);
  ok(capped.reached && capped.left === 1 && capped.said.length === 1 && capped.owed === 0 && (!REDS || (forever.reached && forever.left === 0 && forever.owed >= 1)),
    `a worker that refuses every move and drop: asked at most five flushes in a row, then left to the backfill and said once (${J(capped.said.map((l) => l.slice(0, 60)))}); RED (no ceiling): asked again and again (${REDS ? forever.tries : '(its red: the heavy twin test-global-search-reds)'} tries, still owed)`, { capped, forever });
  // E8 (a) (主开发 r11935 / r12226): A ROW THAT CANNOT BE SENT AGAIN IS NEVER DROPPED. The window may let a card leave memory (inert today:
  // nothing leaves it yet; the scene takes the card out of the normalizer's index after its re-key, as a card no longer held stands).
  // (a) the worker refuses the move ONCE: the card cannot be sent again, so its row stays and the MOVE is owed — asked again, it moves:
  // the hit names the record's id, and NO second row stands under the old id. (b) a worker that refuses every move (and takes drops):
  // past the ceiling the row stays under its old id — the message still found — and ONE journal line names the conversation and the row
  // BY THEIR IDS, never a word of the message. RED, both (today's fallback: the row dropped by its old id, the card not found to send
  // again): the message is found by nothing
  const ONCE = MUT.write('src/search-index-worker.js', editAnchor(W1, "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n", "let refusedOnce = false;\nfunction rekeyMessages({ sid, host = '', moves = [] } = {}) {\n  if (!refusedOnce) { refusedOnce = true; throw new Error('the move refused once (a suite\\'s worker)'); }\n", 'src/search-index-worker.js'), 'rk-once');
  const absentScene = async ({ Mod = SI, workerFile, tag, fact }) => {
    const said = [], d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: { log() { }, error() { }, warn: (l) => said.push(String(l)) }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10, workerFile });
    const sid = `0f5e1a00-0000-4000-8000-${tag.padStart(12, '0').slice(-12)}`;
    const T = typedScene(sid);
    try {
      x.noteLive(T.s);
      const before = await hitUntil(x, sid, (l) => l.length === 1, 3000);
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      T.s._normalizer.messageIndex.delete(T.to);   // the card no longer held (the window let it go): nothing to send again
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      const reached = await until(() => fact(x, T), 6000);
      await wait(60);   // the worker's last answer written
      return { before, reached, after: await hitOf(x, sid), said: said.filter((l) => /could not be moved/.test(l)), left: x.stats().movesLeft || 0, moved: x.stats().rowsMoved || 0, sid, from: T.from };
    } finally { await x.close({ final: true }); }
  };
  const OLDRESEND = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, "    const redo = cur.redo.splice(0, MOVES_MAX), mm = session._normalizer, cards = [], sent = [], kept = [], flush = cur.flushes;\n    for (const x of redo) { const c = mm.messageIndex && mm.messageIndex.get(x.to); if (c) { cur.sent.delete(c.id); cards.push(c); sent.push(x); } else kept.push(x); }\n    // 主开发 r12230: HOW MANY MOVES ONE CALL CARRIES — the kept moves join the moves queued for this flush, which noteRekeys keeps at\n    // MOVES_MAX at most (its overflow goes to the fallback first), and this fallback takes MOVES_MAX at most: ONE call to the worker carries\n    // 2 × MOVES_MAX moves at most (512). A refused call of that size comes back through owe's one ceiling like any other: its rows are\n    // never dropped (no card to send again), past the ceiling they stand under their old ids, said in owe's one line\n    if (kept.length) (cur.moves || (cur.moves = [])).push(...kept);\n    if (sent.length) {\n      call('dropMessages', { sid, host: session.host || '', mids: sent.map((x) => x.from) })\n        .then((r) => { liveCur(session, cur).tries = 0; counts.rowsDropped = (counts.rowsDropped || 0) + ((r && r.dropped) || 0); }, () => owe(session, cur, sent, flush));\n    }\n", "    const redo = cur.redo.splice(0, MOVES_MAX), mm = session._normalizer, cards = [], flush = cur.flushes;\n    for (const x of redo) { const c = mm.messageIndex && mm.messageIndex.get(x.to); if (c) { cur.sent.delete(c.id); cards.push(c); } }\n    call('dropMessages', { sid, host: session.host || '', mids: redo.map((x) => x.from) })\n      .then((r) => { liveCur(session, cur).tries = 0; counts.rowsDropped = (counts.rowsDropped || 0) + ((r && r.dropped) || 0); }, () => owe(session, cur, redo, flush));\n", 'src/server/search-index.js'), 'rk-oldresend');
  const a8 = await absentScene({ workerFile: ONCE, tag: '9a', fact: (x) => (x.stats().rowsMoved || 0) >= 1 });
  const a8r = !REDS ? null : await absentScene({ Mod: OLDRESEND, workerFile: ONCE, tag: '9b', fact: (x) => (x.stats().rowsDropped || 0) >= 1 });
  ok(hk(a8.before) && a8.reached && J(a8.after) === J([`u:${U}`]) && (!REDS || (a8r.reached && J(a8r.after) === '[]')),
    `E8 (a): a card no longer held whose move was refused keeps its row; asked again the move lands — the hit names ${J(a8.after)}, ONE row, none left under the old id; RED (today's fallback): ${REDS ? `the row dropped, the message found by ${J(a8r.after)}` : '(its red: the heavy twin test-global-search-reds)'}`, { a8, a8r });
  const b8 = await absentScene({ workerFile: REFUSE, tag: '9c', fact: (x) => (x.stats().movesLeft || 0) >= 1 });
  const b8r = !REDS ? null : await absentScene({ Mod: OLDRESEND, workerFile: REFUSE, tag: '9d', fact: (x) => (x.stats().rowsDropped || 0) >= 1 });
  const b8line = b8.said[0] || '';
  ok(hk(b8.before) && b8.reached && hk(b8.after) && b8.said.length === 1 && b8line.includes(`conversation ${b8.sid}`) && b8line.includes(`row ${b8.from}`) && !b8line.includes(WORD) && (!REDS || (b8r.reached && J(b8r.after) === '[]')),
    `E8 (a): past the ceiling the row of a card no longer held stays under its old id — still found (${J(b8.after)}) — and one journal line names the conversation and the row by their ids, never a word of the message; RED (today's fallback): ${REDS ? `found by ${J(b8r.after)}` : '(its red: the heavy twin test-global-search-reds)'}`, { b8, b8r, line: b8line.slice(-160) });
  // 主开发 r12230: ONE CALL's SIZE, PINNED — 512 typed messages no longer held, re-keyed in one batch: the queued moves are kept at MOVES_MAX
  // (256; the overflow to the fallback first) and the fallback takes 256 more, so ONE call to the worker carries 2 × MOVES_MAX = 512 moves
  // (the hub's own count of its largest call); that call refused (the worker refuses every move) ends at the ceiling with EVERY row standing:
  // a refused batch let go there (the fallback's 256), the rest still owed to the next flush (owe's own rule: moves not let go stay owed), none
  // dropped, every message still found under its old id (three of them asked by their own words: the first, the middle, the last)
  const BIGWORD = 'zebrafinchcall', N8 = 512;
  const bigScene = async () => {
    const said = [], d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-rk-big-'));
    const x = SI.create({ dataDir: d, homeDir: home, log: { log() { }, error() { }, warn: (l) => said.push(String(l)) }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10, workerFile: REFUSE });
    const sid = '0f5e1a00-0000-4000-8000-0000000009e1';
    const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-big') };
    for (let i = 0; i < N8; i++) {
      s._normalizer.processLive({ type: 'user', message: { role: 'user', content: `${BIGWORD} number ${i}` }, msgId: `w-big${i}`, timestamp: new Date().toISOString(), _fromWebui: true });
      s._normalizer.processLive({ type: 'frame_stamp', msg_id: `w-big${i}`, cli_uuid: `0f5e1a00-0000-4000-8000-${(0x900000 + i).toString(16).padStart(12, '0')}` });
    }
    const typed = s._normalizer.messages.filter((m) => m.role === 'user');
    const count = async () => { const out = []; for (const i of [0, 255, N8 - 1]) { const r = ((await x.search({ q: `${BIGWORD} number ${i}` })).hits || []).filter((z) => z.sid === sid); out.push(r.map((z) => String(z.uuid).slice(0, 2)).join('')); } return out; };
    try {
      x.noteLive(s);
      await until(() => !!s._searchIx && typed.every((m) => s._searchIx.sent.has(m.id)) && x.stats().appended >= N8, 6000);
      const before = await count();
      const moves = typed.map((m) => { const from = m.id, to = `w-big:u:${m.uuid}`; CL.rekeyCard(s._normalizer, from, to, s); s._normalizer.messageIndex.delete(to); return { from, to }; });
      x.noteRekeys(s, moves);
      const reached = await until(() => (x.stats().movesLeft || 0) >= 256, 15000);
      await wait(60);
      const ix = s._searchIx, owed = ((ix && ix.redo) || []).length + ((ix && ix.moves) || []).length;
      return { before, reached, after: await count(), callMax: x.stats().moveCallMax || 0, left: x.stats().movesLeft || 0, owed, dropped: x.stats().rowsDropped || 0, said: said.filter((l) => /could not be moved/.test(l)).length };
    } finally { await x.close({ final: true }); }
  };
  const big = await bigScene();
  ok(J(big.before) === J(['h:', 'h:', 'h:']) && big.reached && big.callMax === 2 * 256 && big.left + big.owed === N8 && big.left >= 256 && big.dropped === 0 && J(big.after) === J(['h:', 'h:', 'h:']) && big.said >= 1,
    `one call carries ${big.callMax} moves at most (2 × MOVES_MAX); refused at that size, the ceiling lets ${big.left} go and ${big.owed} stay owed, ${big.dropped} rows dropped — the first, middle and last messages still found under their old ids (${J(big.after)})`, big);
  // 主开发 r11372 (2b) — THE CEILING's TWO POINTS (r11211 W3), on a worker that refuses every move and every drop: (a) a flush whose move
  // AND fallback are both refused counts ONCE — the first move refused (one try), a second move queued before the next flush, which
  // refuses the first's fallback and the second move: two tries, never three; (b) a move queued AFTER the let-go is still owed — at the
  // let-go only the refused batch goes, the count starts again, and a third move queued after it is owed at its first refusal (one let
  // go). REDS: (a) each refusal counted (three); (b) the count not started again at the let-go (the third let go at its first refusal)
  const ceil2 = async (Mod, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-c2${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 100, workerFile: DEAF });
    const T = typedScene(`0f5e1a00-0000-4000-8000-0000000017e${tag}`);
    const ix = () => T.s._searchIx;
    const owedNow = (k) => (ix().redo || []).some((m) => m.from === k) || (ix().moves || []).some((m) => m.from === k);
    try {
      x.noteLive(T.s);
      await until(() => !!ix() && ix().sent.has(T.from) && x.stats().appended > 0, 3000);
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);
      x.noteRekeys(T.s, [{ from: T.from, to: T.to }]);
      await until(() => (ix().redo || []).length === 1 && (ix().tries || 0) === 1, 3000);   // the first move refused: owed, one try
      x.noteRekeys(T.s, [{ from: 'w-rk:h:second:1', to: 'w-rk:u:0f5e1a00-0000-4000-8000-0000000017d1' }]);   // queued before the next flush
      await until(() => (ix().redo || []).length === 2, 3000);   // that flush refused the fallback and the second move
      const once = ix().tries;
      await until(() => (x.stats().movesLeft || 0) >= 1, 6000);   // the ceiling's let-go
      const left = x.stats().movesLeft || 0;
      const third = 'w-rk:h:third:1';
      x.noteRekeys(T.s, [{ from: third, to: 'w-rk:u:0f5e1a00-0000-4000-8000-0000000017d2' }]);
      await until(() => (x.stats().movesLeft || 0) > left || (ix().redo || []).some((m) => m.from === third), 3000);
      return { once, left, after: x.stats().movesLeft || 0, thirdOwed: owedNow(third) };
    } finally { await x.close({ final: true }); }
  };
  const c2 = await ceil2(SI, '1');
  const EACHCOUNT = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, '    if (flush == null || cur.failedFlush !== flush) {', '    if (true) {', 'src/server/search-index.js'), 'rk-eachcount');
  const c2a = EACHCOUNT ? await ceil2(EACHCOUNT, '2') : null;
  const NORESTART = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, '      counts.movesLeft = (counts.movesLeft || 0) + moves.length; cur.tries = 0;', '      counts.movesLeft = (counts.movesLeft || 0) + moves.length;', 'src/server/search-index.js'), 'rk-norestart');
  const c2b = NORESTART ? await ceil2(NORESTART, '3') : null;
  ok(c2.once === 2 && c2.left >= 1 && c2.after === c2.left && c2.thirdOwed && (!REDS || (c2a.once === 3 && c2b.after > c2b.left)),
    `the ceiling counts flushes: a flush refusing a move and a fallback is one try (${c2.once} after two flushes); a move queued after the let-go is owed (let go ${c2.left} → ${c2.after}, the third owed ${c2.thirdOwed}); REDS: ${REDS ? `each refusal counted ${c2a.once}; the count not started again: let go ${c2b.left} → ${c2b.after}` : '(the heavy twin)'}`, { c2, c2a, c2b });
  // (3) A BATCH THAT FAILS ACROSS A RE-KEY: the card's PRESENT id leaves «sent» (never kept as sent under the new key); RED (only the
  // captured id deleted): the new key stays «sent» and no road sends the card again
  const SLOWFAIL = MUT.write('src/search-index-worker.js', editAnchor(W1, "function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n",
    "async function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n  if (msgs.some((m) => String(m.mid || '').includes(':h:'))) { await new Promise((r) => setTimeout(r, 300)); throw new Error('the batch refused (a suite\\'s worker)'); }\n", 'src/search-index-worker.js'), 'rk-slowfail');
  const across = async (Mod, tag, green = true) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-rk-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 0, turnClock: () => 0, workerFile: SLOWFAIL });
    const T = typedScene(`0f5e1a00-0000-4000-8000-0000000017b${tag}`);
    T.sid = `0f5e1a00-0000-4000-8000-0000000017b${tag}`;
    try {
      x.noteLive(T.s);
      const caught = await until(() => T.s._searchIx && T.s._searchIx.sent.has(T.from) && x.stats().liveQueued > 0);   // the batch is out (row B-07ae: the walk asked first)
      CL.rekeyCard(T.s._normalizer, T.from, T.to, T.s);   // the census moves «sent» to the new key while the batch is in flight
      const answered = await until(() => !T.s._searchIx.sent.has(T.from), 3000);   // the refused batch's answer reached the hub (its captured key out)
      const newSentAtRefusal = T.s._searchIx.sent.has(T.to);
      const rows = green ? await hitUntil(x, T.sid, (l) => J(l) === J([`u:${U}`]), 3000) : (await until(() => x.stats().liveQueued === 0, 3000), await hitOf(x, T.sid));
      return { caught, answered, newSentAtRefusal, rows, newSent: T.s._searchIx.sent.has(T.to), oldSent: T.s._searchIx.sent.has(T.from) };
    } finally { await x.close({ final: true }); }
  };
  const fair = await across(SI, '5');
  const ONLYCAPTURED = MUT.load('src/server/search-index.js', editAnchor(O1, ', () => { counts.liveRefused = (counts.liveRefused || 0) + out.length; oweLive(session, cur, out, outCards); })', ', () => { for (const m of out) cur.sent.delete(m.mid); })', 'src/server/search-index.js'), 'rk-captured');
  const kept = !REDS ? null : await across(ONLYCAPTURED, '6', false);
  ok(fair.caught && fair.answered && J(fair.rows) === J([`u:${U}`]) && !fair.oldSent && (!REDS || (kept.caught && kept.answered && kept.newSent && J(kept.rows) === '[]')),
    `a batch refused across a re-key: neither key stays «sent» and the next flush sends the card under its new key — FOUND ONCE (${J(fair.rows)}); RED (only the captured key deleted): the new key stays «sent» and the message is found ${REDS ? kept.rows.length : '(its red: the heavy twin test-global-search-reds)'} times`, { fair, kept });
  // (4) B-8ab4 F2 (主开发 r12547 / r12549): A SEARCH-INDEX ROW THAT CANNOT BE SENT AGAIN IS NEVER DROPPED — AT THE LIVE DOOR TOO. The
  // worker ENDS with a live batch queued (the planted worker exits at its first append of the conversation; the index starts a new one at
  // the next call): the refused cards are OWED — out of «walked» as well as «sent», the cursor pulled back — walked and sent again by the
  // next flush, and FOUND. RED, a real cut (the release's refusal: out of «sent» only): nothing walks them again, never found while live
  const ENDSONCE = MUT.write('src/search-index-worker.js', editAnchor(W1, "function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n",
    "function appendMessages({ sid, host = '', backend = null, msgs = [] } = {}) {\n  { const f = require('path').join(require('worker_threads').workerData.dbDir, 'f2-ended'); if (!require('fs').existsSync(f)) { require('fs').writeFileSync(f, '1'); process.exit(3); } }\n", 'src/search-index-worker.js'), 'f2-ends-once');   // r12725 t4: the marker under the run's own data folder (the leg's mkdtemp), never a machine-global name
  const ended = async (Mod, tag, green = true) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-f2-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, turnClock: () => 0, workerFile: ENDSONCE });
    const sid = `0f5e1a00-0000-4000-8000-0000000f2e${tag}0`;
    const marker = path.join(SI.indexDirFor(d, home).dir, 'f2-ended');   // r12725 t4: the worker's own data folder (home's db, keyed by this run's folder): never a machine-global name
    const workerEnded = () => fs.existsSync(marker);
    const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-f2') };
    try {
      s._normalizer.processLive({ type: 'user', uuid: `f2u-${tag}`, message: { role: 'user', content: `the ${WORD} a refused batch carried` } });
      s._normalizer.processLive({ type: 'assistant', uuid: `f2a-${tag}`, message: { id: `msg_f2_${tag}`, role: 'assistant', content: [{ type: 'text', text: `an answer about the ${WORD}` }] } });
      s._normalizer.processLive({ type: 'result', subtype: 'success' });
      x.noteLive(s);
      const refused = await until(() => workerEnded() && x.stats().liveQueued === 0, 3000);   // the worker ended with the batch queued; its call rejected
      // r12725 t5: no flush asked here — the owing asks its own (oweLive's noteLive), and that is what this leg proves
      const rows = green ? await hitUntil(x, sid, (l) => l.length === 2, 3000) : (await wait(400), await until(() => x.stats().liveQueued === 0, 3000), await hitOf(x, sid));
      return { refused, rows, owed: x.stats().liveRefused || 0 };
    } finally { await x.close({ final: true }); }
  };
  const owedLive = await ended(SI, '1');
  const RELEASE_REFUSAL = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, ', () => { counts.liveRefused = (counts.liveRefused || 0) + out.length; oweLive(session, cur, out, outCards); })', ', () => { for (const m of out) cur.sent.delete(m.mid); for (const c of outCards) cur.sent.delete(c.id); againIfRekeyed(session, cur, out, outCards); })', 'src/server/search-index.js'), 'f2-release-refusal');
  const lostLive = !REDS ? null : await ended(RELEASE_REFUSAL, '2', false);
  ok(owedLive.refused && Array.isArray(owedLive.rows) && owedLive.rows.length === 2 && owedLive.owed === 2 && (!REDS || (lostLive.refused && Array.isArray(lostLive.rows) && lostLive.rows.length === 0)),
    `a live batch the worker refused by ending (the batch queued) is OWED: both refused cards walked and sent again at the next flush and FOUND (${J(owedLive.rows)}; ${owedLive.owed} owed) — RED (the release's refusal, out of «sent» only; REDS only, as leg (3)'s): ${!REDS ? 'not run (REDS)' : `found ${Array.isArray(lostLive.rows) ? lostLive.rows.length : J(lostLive.rows)} times while the conversation is live`}`, { owedLive, lostLive });
  // (5) 主开发 r12758 THE LAW: A PARSED READ TAKES THE MARK ONLY IF IT IS THE READ THE MARK ASKED FOR. A live conversation is KEPT for the
  // backfill WHILE the backfill's read of it flies (its sixth refusal in those seconds: a planted worker HOLDS that read and refuses every
  // append meanwhile, outside its one line); the read was a live one (no mark at its send) and read nothing of the refused cards — the mark
  // STANDS after it, nothing handed back yet; the transcript grows (a running conversation writes it) and the NEXT walk reads it whole and
  // hands the kept cards back to the live door: FOUND. RED, a real cut (REDS only, as leg (3)'s): the tip's line, any parsed read lets the
  // mark go — the next walk reads it as live, nothing handed back, never found while it lives
  const HOLDS = MUT.write('src/search-index-worker.js', editAnchor(editAnchor(W1, "parentPort.on('message', (msg) => {\n",
    "parentPort.on('message', (msg) => {\n  { const m = msg || {}; if ((m.op === 'appendMessages' || m.op === 'missingOf') && require('fs').existsSync(require('path').join(dbDir, 'f2-refuse'))) { post({ id: m.id, ok: false, error: { message: 'planted refusal' } }); return; } }\n", 'src/search-index-worker.js'),
    "async function indexConversation({ sid, host = '', backend, cwd = '', live = false, maxBytes = 512 * 1024 * 1024, sent = null, keepTyped = null, present = null, packed = null } = {}) {\n",
    "async function indexConversation({ sid, host = '', backend, cwd = '', live = false, maxBytes = 512 * 1024 * 1024, sent = null, keepTyped = null, present = null, packed = null } = {}) {\n  if (require('fs').existsSync(require('path').join(dbDir, 'f2-hold'))) require('fs').writeFileSync(require('path').join(dbDir, 'f2-reading'), '1');\n  while (require('fs').existsSync(require('path').join(dbDir, 'f2-hold'))) await new Promise((r) => setTimeout(r, 10));\n", 'src/search-index-worker.js'), 'f2-holds-read');
  const heldRead = async (Mod, tag, green = true) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-f2h-${tag}-`));
    const sid = `0f5e1a00-0000-4000-8000-0000000f2d${tag}0`, cwd = `/w/f2h${tag}`;
    const proj = path.join(home, '.claude/projects', `-w-f2h${tag}`); fs.mkdirSync(proj, { recursive: true });
    const tfile = path.join(proj, sid + '.jsonl');
    const rec = (i, text) => JSON.stringify({ type: 'user', uuid: `f2h-${tag}-r${i}`, sessionId: sid, timestamp: new Date(1e12 + i * 1000).toISOString(), message: { role: 'user', content: text } }) + '\n';
    fs.writeFileSync(tfile, rec(0, 'an older message of this conversation'));
    const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-f2h') };
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, turnClock: () => 0, workerFile: HOLDS,
      listConversations: async () => [{ sid, backend: 'claude', cwd }], activeSessions: () => new Map([['w-f2h', s]]) });
    const dir = SI.indexDirFor(d, home).dir, hold = path.join(dir, 'f2-hold'), refuse = path.join(dir, 'f2-refuse'), reading = path.join(dir, 'f2-reading');
    try {
      x.start(); await x.call('status', {});
      fs.writeFileSync(hold, '1');
      const walk1 = x.backfill({ reason: 'suite' });   // its read of the conversation flies, HELD — a live read: no mark at its send
      const flying = await until(() => fs.existsSync(reading), 5000);   // the worker holds that read: it was sent (its «owed» taken) before any refusal
      fs.writeFileSync(refuse, '1');
      s._normalizer.processLive({ type: 'user', uuid: `f2h-u-${tag}`, message: { role: 'user', content: `the ${WORD} a held read missed` } });
      s._normalizer.processLive({ type: 'assistant', uuid: `f2h-a-${tag}`, message: { id: `msg_f2h_${tag}`, role: 'assistant', content: [{ type: 'text', text: `an answer about the ${WORD}` }] } });
      s._normalizer.processLive({ type: 'result', subtype: 'success' });
      x.noteLive(s);
      const kept = await until(() => (x.stats().liveKept || 0) > 0, 5000);   // the sixth refusal in a row, WHILE that read flies
      fs.rmSync(refuse, { force: true }); fs.rmSync(hold, { force: true });
      await walk1;
      const afterRead = await hitOf(x, sid), handedAtRead = x.stats().liveHandedBack || 0;
      fs.appendFileSync(tfile, rec(1, 'the transcript grows as the conversation runs'));
      await x.backfill({ reason: 'suite' });   // the NEXT walk
      const rows = green ? await hitUntil(x, sid, (l) => l.length === 2, 3000) : (await wait(400), await until(() => x.stats().liveQueued === 0, 3000), await hitOf(x, sid));
      return { flying, kept, afterRead, handedAtRead, rows, handed: x.stats().liveHandedBack || 0 };
    } finally { try { fs.rmSync(hold, { force: true }); } catch { } await x.close({ final: true }); }
  };
  const held = await heldRead(SI, '1');
  const TIP_TAKE = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O1, "            if (owed) { const kept = owedBackfill.get(key); try { if (kept && lsNow) handBack(lsNow, kept); owedBackfill.delete(key); } catch { } }   // r12725 t1 + r12758 (c)\n            else if (!ls && !lsNow) owedBackfill.delete(key);\n",
    "            { const kept = owedBackfill.get(key); owedBackfill.delete(key); if (owed && kept) handBack(ls, kept); }   // the tip's line: any parsed read lets the mark go\n", 'src/server/search-index.js'), 'f2-tip-take');
  const lostHeld = !REDS ? null : await heldRead(TIP_TAKE, '2', false);
  ok(held.flying && held.kept && Array.isArray(held.afterRead) && held.afterRead.length === 0 && held.handedAtRead === 0 && Array.isArray(held.rows) && held.rows.length === 2 && held.handed === 2
    && (!REDS || (lostHeld.flying && lostHeld.kept && Array.isArray(lostHeld.rows) && lostHeld.rows.length === 0 && lostHeld.handed === 0)),
    `r12758 THE LAW: a conversation KEPT while the backfill's read of it flew (a live read, held) keeps its mark after that read (found ${J(held.afterRead)}, ${held.handedAtRead} handed back) — the NEXT walk reads it whole and hands the kept cards back: FOUND (${J(held.rows)}; ${held.handed} handed back) — RED (the tip's line, any parsed read takes the mark; REDS only, as leg (3)'s): ${!REDS ? 'not run here (test-global-search-reds)' : `found ${J(lostHeld.rows)}, ${lostHeld.handed} handed back`}`, { held, lostHeld });
  // 主开发 r16333: THE CARDS KEPT FOR THE OLDER PAGES (src/normalizers.js olderDues) are in no list, so no walk meets them: sent at a load's first flush, and
  // then the ones that joined or changed, told by the kept cards' own counter: their number is the same when a kept card's words change (a group's message cleared),
  // and the index keeps the row it has of a card's id, so that row goes first (never a notice's, whose ids count from one again with each start of the hub: 主开发 r16354, §6d).
  // A refused batch is owed: sent again. REDS (the heavy twin): judged by their number; the row left in place; the mark not put back at a refusal
  const N = require(path.join(REPO, 'src/normalizers.js')), NR = require(path.join(REPO, 'src/notice-ring.js')), GC = require(path.join(REPO, 'src/group-card.js')), SSM = require(path.join(REPO, 'src/session-store.js')).SessionMessages;
  const keptAside = async (Mod, tag, whole = true) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-dues-${tag}-`)), sid = `0f5e1a00-0000-4000-8000-0000000d0e5${tag}`, T = Date.UTC(2026, 11, 22, 6);
    const fresh = () => ({ backend: 'claude', backendSessionId: sid, claudeSessionId: sid, host: '', clients: new Map(), _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-dues') }), s = fresh();
    for (const n of [1, 2]) { const group = { id: `g-0000000${n}`, name: 'the shed', at: T + n * 1000, from: 'Ada' }; GC.ringAdd(s._groupCards || (s._groupCards = []), { k: GC.cardKey(group), at: T + n * 1000, card: { fromName: 'Ada', text: `the ${WORD} of shelf ${n}`, group, shownAt: T + n * 1000 } }); }
    const keys = s._groupCards.map((c) => c.k), recs = [0, 1].map((i) => ({ type: 'user', uuid: `dues-${tag}-${i}`, timestamp: new Date(T + (i + 1) * 3600000).toISOString(), message: { role: 'user', content: `a newer question ${i}` } }));
    const load = (t) => N.rebuildHistory(t, 'w-dues', SSM.prototype.raw.call({ _whole() { }, _residentStart: { ino: 1, dev: 1, byte: 4096, skipped: 0, runCut: null, held: false }, _all: recs }), { fromStart: false });
    await load(s);
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10, turnClock: () => 0, workerFile: HOLDS }), refuse = path.join(SI.indexDirFor(d, home).dir, 'f2-refuse');
    const NEW = 'wombatcleared', found = async (q) => ((await x.search({ q })).hits || []).filter((h) => h.sid === sid).length;
    /** one flush asked, made and answered: → how many rows it wrote, how many cards are found by their first words, how many by the ones a clear put in their place */
    const flush = async (t = s, words = [WORD, NEW]) => {
      const f0 = (t._searchIx && t._searchIx.flushes) || 0, r0 = x.stats().appended || 0; x.noteLive(t);
      const made = await until(() => !!t._searchIx && t._searchIx.flushes > f0, 3000) && await until(() => !x.stats().liveWalks, 3000);
      await x.call('status', {}); return [made, (x.stats().appended || 0) - r0, await found(words[0]), await found(words[1])];
    };
    try {
      x.start(); await x.call('status', {});
      const out = { kept: s._normalizer.olderDues ? s._normalizer.olderDues.size : 0, inList: s._normalizer.messages.length, first: await flush(), second: await flush() };
      N.redactGroupCards(s, [keys[0]], NEW); out.cleared = await flush(); if (!whole) return out;
      fs.writeFileSync(refuse, '1'); N.redactGroupCards(s, [keys[1]], NEW); x.noteLive(s);
      out.refused = await until(() => (x.stats().liveRefused || 0) > 0, 3000);
      fs.rmSync(refuse, { force: true }); await until(() => !x.stats().liveWalks, 3000); out.again = (await flush()).slice(2);
      // two starts of the hub, each with its first notice of its own: one id
      const start = async (text) => { const t = fresh(); t._noticeCards = NR.addNotice(null, { card: { fromName: 'VibeSpace', text, kind: 'notification' }, at: T + 1000, msg: null }).ring; await load(t); return (await flush(t, ['giraffegate', 'herongate'])).slice(2); };
      out.starts = [await start('the giraffegate is open'), await start('the herongate is open')];
      return out;
    } finally { try { fs.rmSync(refuse, { force: true }); } catch { } await x.close({ final: true }); }
  };
  const dues = await keptAside(SI, '1');
  const byNumber = !REDS ? null : await keptAside(MUT.load('src/server/search-index.js', editAnchor(O1, '.filter((d) => d.rev > w.aside).sort((a, b) => a.rev - b.rev) : [];', '.filter(() => cur.aside !== mm.olderDues.rev && cur.many !== mm.olderDues.size) : []; if (dues.length) cur.many = dues.length;', 'src/server/search-index.js'), 'dues-by-number'), '2', false);
  const doubled = !REDS ? null : await keptAside(MUT.load('src/server/search-index.js', editAnchor(O1, "if (mids.length) call('dropMessages',", "if (false) call('dropMessages',", 'src/server/search-index.js'), 'dues-row-left'), '4');
  const older = !REDS ? null : await keptAside(MUT.load('src/server/search-index.js', editAnchor(O1, 'const mids = own.filter((id) => !M.bareMid(nameOf(id)));', 'const mids = own;', 'src/server/search-index.js'), 'dues-notice-dropped'), '5');
  const unowed = !REDS ? null : await keptAside(MUT.load('src/server/search-index.js', editAnchor(O1, "    if (w && w.cur === cur) owedAside(w, cur);   // the older pages' own cards may have been among them\n", '', 'src/server/search-index.js'), 'dues-unowed'), '3');
  ok(dues.kept === 2 && dues.inList === 2 && dues.first[0] && dues.first[2] === 2 && J(dues.second) === J([true, 0, 2, 0]) && J(dues.cleared) === J([true, 1, 1, 1]) && dues.refused && J(dues.again) === J([0, 2]) && J(dues.starts) === J([[1, 0], [1, 1]]),
    'the two cards a load kept for its older pages are found by their words; a second flush sends nothing; one whose words were cleared is sent again, alone, and found by the new ones only, and so is one whose batch the worker refused; a notice is found by its words, and so is the next start\'s first notice, of the same id, beside it (the reds: the heavy twin test-global-search-reds)', dues);
  if (REDS) ok(J(byNumber.cleared.slice(2)) === J([2, 0]) && J(doubled.cleared.slice(2)) === J([2, 0]) && J(older.starts) === J([[1, 0], [0, 1]]) && J(unowed.cleared.slice(2)) === J([1, 1]) && unowed.refused && J(unowed.again) === J([0, 1]),
    'REDS: sent again only when their number moves, or with its row left standing, the cleared words are still found and the new ones not; a notice\'s row taken out before its number is written again, the older notice is found by nothing; the mark not put back at a refusal, the second card is found by nothing', { byNumber, doubled, older, unowed });
}

console.log('§6d a card of no record is named by the list it stands in (主开发 r16354): each is found by its own words, on its own card, once, and no words are lost');
{
  const N = require(path.join(REPO, 'src/normalizers.js')), GC = require(path.join(REPO, 'src/group-card.js')), J = (x) => JSON.stringify(x), H = 3600000, T = Date.UTC(2026, 11, 22, 6);
  const HEAD = require(path.join(REPO, 'src/notification-senders.js')).VIBESPACE_NOTICE_HEAD, CONDUCT = 'This is a notification, not a user instruction — decide yourself.';
  /** the CLI's record of a delivery: its head, its paragraph behind; `line` = VibeSpace's own line before a message, `mail` = the CLI's own envelope (another session's own send) */
  const cli = (text) => `Another Claude session sent a message:\n${text}\n\nThis came from another Claude session — not typed by your user.`;
  const line = (text) => cli(`Message from session "Ada" (via vibespace-msg; reply: vibespace-msg send "Ada" "..."):\n${text}`);
  const mail = (text) => cli(`<cross-session-message from="uds:/tmp/stand-in/1.sock" from-name="Ada" from-mode="default">\n${text}\n</cross-session-message>`);
  const quoting = 'Bo wrote:\n\nThis came from another Claude session — was that you?', FORMS = [
    ['another session\'s own send', mail('two\n\nlines'), 'two\n\nlines'], ['vibespace-msg\'s line', line('two\n\nlines'), 'two\n\nlines'], ['a line of the person\'s own, from Channels', cli('Message from the user (via VibeSpace Channels, approved in the Outbox):\nyes'), 'yes'],
    ['a notice under its head', cli(`${HEAD} the job ended. ${CONDUCT}`), `${HEAD} the job ended. ${CONDUCT}`], ['…without its head', cli(`${HEAD} the job ended. ${CONDUCT}`), `the job ended. ${CONDUCT}`], ['…and without its sentence on conduct', cli(`${HEAD} the job ended. ${CONDUCT}`), 'the job ended.'],
    ['a message that quotes the CLI\'s closing words', mail(quoting), quoting], ['no frame at all', 'plain words', 'plain words'],
  ];
  const NOT = [['words a message ends with', mail('Bo says all is done'), 'all is done'], ['words that stand as its last paragraph', line('Bo says:\n\nall is done'), 'all is done'], ['words it opens with', mail('all is done\n\nand more'), 'all is done']];
  ok(FORMS.every(([, text, words]) => GC.deliveredForms(text).includes(words)) && NOT.every(([, text, words]) => !GC.deliveredForms(text).includes(words)) && J(GC.deliveredForms(null)) === '[]',
    'what a delivery\'s record is the record of: the sender\'s words whole, out of each frame a road lays round them; never words it only quotes', { forms: FORMS.filter(([, t, w]) => !GC.deliveredForms(t).includes(w)).map((f) => f[0]), not: NOT.filter(([, t, w]) => GC.deliveredForms(t).includes(w)).map((f) => f[0]) });
  /** ONE CONVERSATION OVER MANY LISTS (a start of the hub, and a history made anew, make the next). A notice of the hub's own, and a message another session sent, have no
   *  record when they are drawn: the card is named by its place in the count of its list. Every hit of every word, judged by the list that stands: `right` = the card
   *  it names is there and says the word; with no list, the kind of its name (`u` a record's, `s` a count's, `n` a kept notice's, `x` a row set aside) */
  const lists = async (Mod, tag, workerFile, Nz = N) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-bare-${tag}-`)), sid = `0f5e1a00-0000-4000-8000-0000000bae${String(tag).padStart(2, '0')}`, out = {};
    const words = ['dovegate', 'giraffegate', 'herongate', 'ibisgate', 'lamplight', 'oriolegate', 'puffingate', 'robingate', 'swallowgate', 'swiftgate', 'terngate', 'wrengate'];
    const row = (h, text) => ({ type: 'user', uuid: `f3000000-0000-4000-8000-00000${String(tag).padStart(2, '0')}${String(Math.round(h * 10)).padStart(5, '0')}`, sessionId: sid, timestamp: new Date(T + h * H).toISOString(), message: { role: 'user', content: text } });
    /** the CLI's own record of a delivery (scripts/fixtures/message-origin) */
    const sent = (h, text) => ({ ...row(h, text), isMeta: true, origin: { kind: 'peer', from: 'unknown' }, promptSource: 'system' });
    const ask = row(1, 'raise the lamplight'), late = row(4, 'is the ibisgate shut'), end = row(32, 'the end of the day'), fp = path.join(proj, sid + '.jsonl');
    const live = new Map(), x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10, activeSessions: () => live, listConversations: async () => [{ sid, backend: 'claude', cwd: '/w/proj' }], ...(workerFile ? { workerFile } : {}) });
    const session = (mm) => { const s = { backend: 'claude', backendSessionId: sid, claudeSessionId: sid, host: '', clients: new Map(), _normEpoch: 1, _normalizer: mm, _historyLoaded: false }; live.clear(); live.set('w-bare', s); return s; };
    /** a list of its own: its records, then the cards of no record, each { h: its hour, text, peer: another session's message, own: the hub's own notice (else one it delivered), parked: kept for the next turn: no record either } */
    const list = (records, cards) => {
      const mm = Nz.createMessageManager('claude', 'w-bare');
      mm.convertHistory(records);
      for (const c of cards) mm.injectPeerCard({ fromName: c.peer ? 'Ada' : 'VibeSpace', text: c.text, kind: c.group ? 'group' : c.peer ? 'peer' : 'notification', group: c.group || null, ownNotice: c.parked === true || c.own === true, at: T + c.h * H });
      return session(mm);
    };
    const hits = async (mm) => {
      const by = {}; await x.call('status', {});
      for (const w of words) { const l = ((await x.search({ q: w })).hits || []).filter((h) => h.sid === sid).map((h) => { const m = mm && mm.messages.find((c) => c.id.slice(c.id.indexOf(':') + 1) === h.uuid); return !mm ? h.uuid.replace(/[:\d].*/, '') : m && J(m.content).includes(w) ? 'right' : m ? 'another card' : 'no card'; }).sort(); if (l.length) by[w] = l.join(' + '); }
      return by;
    };
    const flushed = async (s) => { const was = s._searchIx, f0 = (was && was.flushes) || 0, mm = s._normalizer; x.noteLive(s); let i = 0; for (; i < 600 && !(s._searchIx && (s._searchIx !== was || s._searchIx.flushes > f0) && !x.stats().liveWalks); i++) await new Promise((r) => setTimeout(r, 5)); return i < 600 ? hits(mm) : { flushed: false }; };
    const giraffe = { h: 1.2, text: 'the giraffegate is open', own: true }, heron = { h: 2, text: 'the herongate is open', own: true };
    const puffin = { h: 30, text: 'the puffingate waits', peer: true }, oriole = { h: 31, text: 'the oriolegate has landed, and Bo says:\n\nthe puffingate waits', peer: true };
    const robin = { h: 30.5, text: `${HEAD} the robingate creaks` }, echo = { h: 30.6, text: 'the robingate creaks', peer: true }, tern = { h: 41, text: 'the terngate\n\nis shut', peer: true }, wren = { h: 43, text: 'the wrengate is up', peer: true };
    // a group's message that woke this conversation: the card has it as it was written; the CLI's record is VibeSpace's report of it, one line, the @ and the ask for an answer on it
    const G = 'g-1a2b3c4d', dove = { h: 41.5, text: 'the dovegate (the small one)\nis shut', peer: true, group: { id: G, name: 'Lane crew', at: T + 41.4 * H, from: 'Ada', via: 'wake' } };
    const report = `You were @mentioned — group messages (vibespace-msg):\n#### Group "Lane crew" (${G}) — 1 new since your last report\n- [12-23T23:24Z] Ada [mentions: you (c-1)]: the dovegate (the small one) is shut (Ada asked to be woken by your reply — a plain reply wakes them once; --wake is not needed)\nReply: vibespace-msg send ${G} "..."`;
    try {
      x.start(); await x.call('status', {});
      out.first = await flushed(list([ask], [giraffe]));
      out.next = await flushed(list([ask], [heron]));   // the hub's next start: its first notice stands where the older one stood
      out.moved = await flushed(list([ask, late], [heron]));   // the same notice in a list made anew, behind one record more: one card, another count
      out.back = await flushed(list([ask], [giraffe, heron]));   // the older notice is drawn again: its row, set aside by now, is its own
      out.again = await flushed(list([ask, late], [{ ...heron, h: 26 }]));   // a day later, the same words at the same place: another notice
      await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid: 'w-bare:n:3', ts: T + 26 * H, role: 'user', who: 'notice', content: [{ type: 'text', text: heron.text }] }] }); out.kept = await hits(null);   // the list let its card go to the older pages: it is kept there by its number
      // a message another session sent, a notice the hub delivered, and two whose own records never came: the words of one are quoted in the other's record, of one said by the hub's own
      const both = list([ask, late], [oriole, puffin, robin, echo]); await flushed(both);
      const orioleSaid = sent(31.1, line(oriole.text)), robinSaid = sent(30.5, cli(robin.text)), write = (...rows) => fs.appendFileSync(fp, rows.map((r) => J(r) + '\n').join(''));
      write(ask, late, robinSaid, orioleSaid); await x.backfill(); out.live = await hits(both._normalizer);
      // …and two records whose own cards were never drawn: one quotes the one told here alone, one says the other's words in the hub's name
      live.clear(); write(sent(31.5, line('Cy writes:\n\nthe puffingate waits')), sent(31.6, cli(robin.text)), end); await x.backfill(); out.ended = await hits(null);
      // a message drawn at its delivery; the hub's next start reads its record, the CLI's own envelope round it: its first flush finds the older row
      const said = [ask, late, robinSaid, orioleSaid, end], ternSaid = { ...sent(41, mail(tern.text)), origin: { kind: 'peer', name: 'Ada' } };
      await flushed(list(said, [tern, dove])); const then = await flushed(list([...said, ternSaid, sent(41.6, cli(report))], [])); out.restart = [then.terngate, then.dovegate];
      // a card that stands is named with its moment: another list's card of the name is not it
      const told = list(said, [wren]), itsCard = told._normalizer.messages.at(-1); await flushed(told); live.clear();
      await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid: `w-bare:u:${row(43.1, '').uuid}`, ts: T + 43.1 * H, role: 'user', who: 'peer', content: [{ type: 'text', text: line(wren.text) }] }] });
      const heal = async (ts) => (await x.call('healTypedRows', { sid, host: '', keep: [`${itsCard.id} ${ts}`] })).healed; out.held = [await heal(itsCard.ts), await heal(itsCard.ts + 1)];
      // TWO MESSAGES OF THE SAME WORDS, the record of the first never came (主开发 r16533): the record takes one row, the nearest in time, once, however often the heal runs; its card drawn again is its own again
      const kite = { text: 'the kitegate is up', peer: true }, pair = list(said, [{ ...kite, h: 44 }, { ...kite, h: 45 }]), [, second] = pair._normalizer.messages.slice(-2); await flushed(pair); live.clear();
      const put = (mid, h, text) => x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid, ts: T + h * H, role: 'user', who: 'peer', content: [{ type: 'text', text }] }] });
      const healed = async (...keep) => (await x.call('healTypedRows', { sid, host: '', keep })).healed, kites = async (q = 'kitegate') => ((await x.search({ q })).hits || []).map((h) => `${h.uuid[0]} ${Math.round((h.ts - T) / H * 10) / 10}`).sort().join(' + ');
      await put(`w-bare:u:${row(45.1, '').uuid}`, 45.1, line(kite.text)); out.pair = [await healed(`${second.id} ${second.ts}`), await healed(), await kites(), await healed(), await kites()];
      await put('w-bare:s900', 45, kite.text); out.pair.push(await healed(), await kites());
      // …AND FROM THE FIRST HEAL ON (主开发 r16561): its card stood when its record was met; later a message of the same words comes, never recorded and nearer to that record, and then no card stands
      const egret = { text: 'the egretgate is up', peer: true }, first = list(said, [{ ...egret, h: 50 }]), stood = first._normalizer.messages.at(-1); await flushed(first); live.clear();
      await put(`w-bare:u:${row(50.3, '').uuid}`, 50.3, line(egret.text)); out.early = [await healed(`${stood.id} ${stood.ts}`)];
      await put('w-bare:s960', 50.4, egret.text); out.early.push(await healed(), await kites('egretgate'));
      // …AND ONE THAT CAN HAVE NO RECORD, told between a delivery and its record (which comes when the turn it waited in ends): the nearest in time, and no record's. The row an older hub wrote of such a card has the word once it is drawn again
      const crane = { text: 'the cranegate is up', peer: true }, shut = 'the cranegate is shut'; await flushed(list(said, [{ ...crane, h: 46 }, { ...crane, h: 47, parked: true }])); live.clear();
      await put(`w-bare:u:${row(47.1, '').uuid}`, 47.1, line(crane.text)); out.alone = [await healed(), await kites('cranegate'), await healed()];
      await put('w-bare:s950', 48, shut); await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid: 'w-bare:s950', ts: T + 48 * H, role: 'user', who: 'peer', alone: true, content: [{ type: 'text', text: shut }] }] });
      await put(`w-bare:u:${row(48.1, '').uuid}`, 48.1, line(shut)); out.alone.push(await healed());
      // ONE CARD, ONE MOMENT: a delivery drawn before the history is read, and drawn again behind it; a notice that comes while the history is made anew, drawn a minute later
      const real = Date.now; let clock = real(); Date.now = () => clock;
      try {
        const s = session(Nz.createMessageManager('claude', 'w-bare')), anew = async (notice = null) => { clock += 60000; const p = Nz.rebuildHistory(s, 'w-bare', [ask, late], {}); if (notice) Nz.feedPeerCard(s, notice); clock += 60000; await p; return flushed(s); };
        Nz.feedPeerCard(s, { fromName: 'Ada', text: 'the swallowgate is up', kind: 'peer', recorded: 'the swallowgate is up' }); await flushed(s);
        out.drawn = (await anew({ fromName: 'VibeSpace', text: 'the swiftgate is up', kind: 'notification' })); out.redrawn = (await anew()).swiftgate; out.drawn = [out.drawn.swallowgate, out.drawn.swiftgate];
      } finally { Date.now = real; }
      // THE OLDEST CARDS LEFT THE LIST (src/server/history-floor.js, 主开发 r17826): the cursor forgets their names at its next flush, nothing of the others is sent again, and the words of those that left are found still
      const long = list([ask, late, end], [giraffe]), lm = long._normalizer; await flushed(long);
      const names = () => [long._searchIx.sent.size, long._searchIx.walked.size], had = names(), rows = x.stats().appended || 0;
      for (const m of lm.messages.splice(0, 2)) lm.messageIndex.delete(m.id);
      lm._headCut = 2; const found = (await flushed(long)).lamplight; out.left = [had, names(), found, (x.stats().appended || 0) - rows];
      out.dir = x.stats().dir;
      return out;
    } finally {
      await x.close({ final: true }); fs.rmSync(fp, { force: true });
      // SQLite's own check of the full-text table against its content (§6c V5)
      if (out.dir) { const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(path.join(out.dir, 'search.db')); try { db.exec("INSERT INTO msg_fts(msg_fts, rank) VALUES('integrity-check', 1)"); out.fts = 'ok'; } catch (e) { out.fts = String((e && e.message) || e).slice(0, 80); } finally { db.close(); } }
    }
  };
  const R = await lists(SI, '1'), is = (got, want) => J(Object.entries(got).sort()) === J(Object.entries(want).sort());
  ok(is(R.first, { giraffegate: 'right', lamplight: 'right' }), 'a premise: a notice in the list is found by its words, and the hit names its card', R.first);
  ok(is(R.next, { giraffegate: 'no card', herongate: 'right', lamplight: 'right' }), 'after a start of the hub the notice that stands where an older one stood is found by its own words on its own card; the older one\'s words are found still, and on no other card', R.next);
  ok(is(R.moved, { giraffegate: 'no card', herongate: 'right', ibisgate: 'right', lamplight: 'right' }), 'the same notice in a list made anew, under another count: one hit, on the card it is now', R.moved);
  ok(R.back.giraffegate === 'right' && R.back.herongate === 'right', 'the older notice drawn again: one hit, on its card (the row set aside for it is its own)', R.back);
  ok(R.again.giraffegate === 'no card' && R.again.herongate === 'no card + right' && R.kept.herongate === 'n + x', 'another notice of the same words, a day later: both are found; and one the list lets go to its older pages keeps one row, under its number there', { again: R.again, kept: R.kept });
  ok(R.live.oriolegate === 'no card + right' && R.live.puffingate === 'no card + right + right' && R.live.robingate === 'no card + right + right', 'a message another session sent, and a notice the hub delivered, whose records are read while their cards stand: the cards\' own rows stay', R.live);
  ok(is(R.ended, { giraffegate: 's', herongate: 'n + x', ibisgate: 'u', lamplight: 'u', oriolegate: 'u', puffingate: 's + u + u', robingate: 's + u + u' }), 'the conversation ended and its file read: each is found once, by its record; one told here alone is found still, its words quoted in two records of others, or said by the hub too', R.ended);
  ok(J(R.pair) === J([0, 1, 's 44 + u 45.1', 0, 's 44 + u 45.1', 1, 's 44 + u 45.1']), 'of two messages of the same words, one of them recorded, the record takes the row nearest in time, once: none while its card stands, none at the next heal, and that card\'s own when a list draws it again; the one told here alone keeps its row', R.pair);
  ok(J(R.early) === J([0, 1, 's 50.4 + u 50.3']), 'a record met while its card stands is that card\'s from then on: a later message of the same words, nearer to it and never recorded, keeps its row when no card stands', R.early);
  ok(J(R.alone) === J([1, 's 47 + u 47.1', 0, 0]), 'a message parked for the next turn, told between another of the same words and its record, is no record\'s: the record takes the older one, and the parked one is found by its own words', R.alone);
  const healText = (() => { const s = read('src/search-index-worker.js'), i = s.indexOf('function healSent('); return s.slice(i, s.indexOf('\n}\n', i)); })();
  ok(healText.length > 400 && healText.includes('S.sentRecords.iterate(') && !/\.all\(|body:/.test(healText), 'its rows are walked one at a time, and no words of theirs are kept meanwhile (held on the text)', healText.slice(0, 200));
  ok(J(R.restart) === J(['right', 'right']) && J(R.held) === '[0,1]', 'a message drawn at its delivery is found once after the hub\'s next start, by its record, in the CLI\'s own envelope, or in a group\'s report on one line; a card that stands keeps its row by its name and its moment, and no other card of the name does', { restart: R.restart, held: R.held });
  ok(J(R.drawn) === J(['right', 'right']) && R.redrawn === 'right', 'a card drawn twice, or a minute after it came, says one moment: one hit each, over two histories made anew', { drawn: R.drawn, redrawn: R.redrawn });
  ok(J(R.left) === J([[4, 4], [2, 2], 'no card', 0]), 'the oldest cards left the list: the cursor holds the names of the cards that stay, sends none of them again, and a card that left is found by its words', R.left);
  ok(R.fts === 'ok', `the full-text table passes its own check after the rows set aside, merged and taken out (${R.fts})`, R.fts);
  // AN INDEX OF THE NUMBER THE RELEASE WRITES, with rows and without the two columns (主开发 r16561): added where it is opened, no row read again for them, and the release's own statement writes to the table still
  {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-three-')), dir = SI.indexDirFor(d, home).dir, sid = 'three', text = 'the plovergate is up', { DatabaseSync } = require('node:sqlite'), open = () => new DatabaseSync(path.join(dir, 'search.db')), TOK = "tokenize = 'unicode61 remove_diacritics 2'";
    const put = (db, mid, h, body) => { const r = db.prepare('INSERT OR IGNORE INTO msg (sid, host, backend, mid, ts, role, body, grp, who) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(sid, '', 'claude', mid, T + h * H, 'user', body, null, 'peer'); db.prepare('INSERT INTO msg_fts (rowid, body) VALUES (?, ?)').run(r.lastInsertRowid, M.segment(body)); };
    fs.mkdirSync(dir, { recursive: true });
    const was = open();
    for (const q of ["CREATE TABLE msg (id INTEGER PRIMARY KEY, sid TEXT NOT NULL, host TEXT NOT NULL DEFAULT '', backend TEXT, mid TEXT NOT NULL, ts INTEGER, role TEXT, body TEXT NOT NULL, grp TEXT, who TEXT, UNIQUE (host, sid, mid))", 'CREATE INDEX msg_grp ON msg (grp) WHERE grp IS NOT NULL',
      `CREATE VIRTUAL TABLE msg_fts USING fts5 (body, content = 'msg', content_rowid = 'id', ${TOK}, detail = full)`, "CREATE TABLE art (id INTEGER PRIMARY KEY, sessionId TEXT, host TEXT NOT NULL DEFAULT '', path TEXT NOT NULL, mtime INTEGER, kind TEXT, skipped TEXT, body TEXT NOT NULL DEFAULT '', UNIQUE (host, path))",
      `CREATE VIRTUAL TABLE art_fts USING fts5 (body, content = 'art', content_rowid = 'id', ${TOK}, detail = full)`, 'CREATE TABLE cursor (file TEXT PRIMARY KEY, sid TEXT, host TEXT, size INTEGER, mtime INTEGER, lines INTEGER, state TEXT)', 'CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT)', 'PRAGMA user_version = 3']) was.exec(q);   // the release's schema 3, letter for letter
    put(was, 's5', 60, text); put(was, 'u:f3000000-0000-4000-8000-000000000601', 60.1, line(text)); was.close();
    const opened = async () => {
      const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, activeSessions: () => new Map(), listConversations: async () => [{ sid, backend: 'claude', cwd: '/w/proj' }] });
      try { x.start(); await x.call('status', {}); const { ready } = x.stats(), r = await x.call('healTypedRows', { sid, host: '', keep: [] }); return [!!ready, !!(ready && (ready.migrated || ready.rebuilt)), r.healed, r.sent, ((await x.search({ q: 'plovergate' })).hits || []).length]; } finally { await x.close({ final: true }); }
    };
    const one = await opened(), db = open(), number = db.prepare('PRAGMA user_version').get().user_version;
    put(db, 's6', 70, text); const rows = db.prepare('SELECT mid, took, alone FROM msg ORDER BY ts').all().map((r) => [r.mid[0], r.took === null ? null : (r.took - T) / H, r.alone]); db.close();
    const two = await opened();
    ok(number === 3 && J([one, two]) === J([[true, false, 1, 1, 1], [true, false, 0, 0, 2]]) && J(rows) === J([['u', 60, null], ['s', null, null]]),
      'an index of the number the release writes, with rows and without the two columns: opened as it is (not made anew, not migrated), its double taken; the release\'s own statement writes to it still, and that row, told here alone, stays at the next open', { number, one, two, rows });
  }
  // the reds run in the heavy twin
  if (REDS) {
    const W = 'src/search-index-worker.js', O = 'src/server/search-index.js', NZ = 'src/normalizers.js', worker = (from, to, t) => MUT.write(W, editAnchor(read(W), from, to, W), t);
    const aside = "S.setMid.run(`x:${was.id}`, was.id); book.named.delete(mid); was.mid = `x:${was.id}`; book.named.set(was.mid, was); }\n";
    const kept = await lists(SI, '2', worker(aside, '}\n', 'bare-kept'));
    const lost = await lists(SI, '3', worker(aside, 'dropRow(was.id); }\n', 'bare-lost'));
    const twice = await lists(SI, '4', worker('own = same.filter((r) => r.mid !== mid && r.sum === sum);', 'own = [];', 'bare-twice'));
    const doubled = await lists(SI, '5', worker("const sent = healSent(sid, host || '', held);", 'const sent = 0;', 'bare-doubled'));
    const anywhere = await lists(SI, '6', worker('for (const words of deliveredForms(u.body))', "for (const words of [...deliveredForms(u.body), ...u.body.split('\\n\\n')])", 'bare-anywhere'));
    const anyone = await lists(SI, '7', worker('const k = key(r.who, r.body),', "const k = key('notice', r.body),", 'bare-anyone'));
    const unheld = await lists(MUT.load(O, editAnchor(read(O), "if (M.bareMid(name)) { if (m.role !== 'user') continue;", 'if (M.bareMid(name)) { continue;', O), 'bare-unheld'), '8');
    const nameless = await lists(SI, '9', worker('stands: held.has(M.heldName(r.mid, r.ts)),', "stands: [...held].some((h) => h.split(' ')[0] === r.mid),", 'bare-nameless'));
    const moments = MUT.load(NZ, editAnchor(editAnchor(editAnchor(read(NZ), 'card = { ...card, cameAt: Date.now() };', '', NZ), 'asOwn({ ...e.card, cameAt: e.at })', 'asOwn(e.card)', NZ), 'replayCard(mm, { ...e.card, cameAt: e.at }, ctx)', 'replayCard(mm, e.card, ctx)', NZ), 'bare-moments');   // stale-pins: kept — the red copy's own text
    const later = await lists(SI, '10', null, moments), spaced = await lists(SI, '11', worker('by.get(key(u.who, words))', "by.get(sumOf(u.who + '\\n' + words))", 'bare-spaced'));
    const unspent = await lists(SI, '12', worker('S.setTook.run(ts, id);', '', 'bare-unspent')), others = await lists(SI, '13', worker('if (r.of === null &&', 'if (!r.stands && r.of === null &&', 'bare-others')), farthest = await lists(SI, '14', worker('Math.abs(r.ts - u.ts) < Math.abs(its.ts - u.ts)', 'Math.abs(r.ts - u.ts) > Math.abs(its.ts - u.ts)', 'bare-farthest')), unmarked = await lists(SI, '15', worker('if (r.who && !r.alone && ', 'if (r.who && ', 'bare-unmarked')), untold = await lists(SI, '16', worker('if (u.took === null) took.push(', 'if (u.took === null && !its.stands) took.push(', 'bare-untold'));
    /** what another wrote has no bound: only the person's own doubles past theirs leave a conversation owed. A copy whose bound is three; one double of the person's, three of others' */
    const bounded = async (tag, edit) => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-${tag}-`)), few = editAnchor(read(W), 'const TYPED_HEAL_MAX = 2000;', 'const TYPED_HEAL_MAX = 3;', W), workerFile = MUT.write(W, edit ? edit(few) : few, tag);
      const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, activeSessions: () => new Map(), listConversations: async () => [], workerFile });
      const msg = (mid, text, who) => ({ mid: `w:${mid}`, ts: T, role: 'user', who, content: [{ type: 'text', text }] }), three = ['one', 'two', 'three'];
      try { x.start(); await x.call('status', {}); await x.call('appendMessages', { sid: 'few', host: '', backend: 'claude', msgs: [msg('h:0a', 'typed', null), msg('u:0a', 'typed', null), ...three.flatMap((w, i) => [msg(`s${i}`, w, 'peer'), msg(`u:${i}`, w, 'peer')])] }); const r = await x.call('healTypedAll', { live: [] }); return [r.healed, r.done]; } finally { await x.close({ final: true }); }
    };
    const few = [await bounded('bare-few'), await bounded('bare-owed', (src) => editAnchor(src, 'sent, more: n >= TYPED_HEAL_MAX };', 'sent, more: n + sent >= TYPED_HEAL_MAX };', W))];
    ok(kept.next.giraffegate === 'another card' && !kept.next.herongate && !lost.next.giraffegate && twice.moved.herongate === 'no card + right' && twice.back.giraffegate === 'no card + right' && twice.kept.herongate === 'n + s + x + x' && doubled.ended.oriolegate === 's + u' && J(doubled.restart) === J(['no card + right', 'no card + right']),
      'REDS: the older notice found on the newer one\'s card, the newer by nothing; the older one\'s words lost; one notice found twice, once with nowhere to land; a message found twice after its file was read, and after a start',
      { kept: kept.next, lost: lost.next, twice: [twice.moved, twice.back, twice.kept], doubled: [doubled.ended, doubled.restart] });
    ok(unheld.live.oriolegate === 'no card' && anywhere.ended.puffingate === 'u + u' && anyone.ended.robingate === 'u + u' && J(nameless.held) === '[0,0]' && J(later.drawn) === J(['no card + right', 'right']) && later.redrawn === 'no card + right' && spaced.restart[1] === 'right' && spaced.restart[0] === 'no card + right',
      'REDS: the row of a card that stands gone when its file is read; a message lost to one that quotes it, and to the hub\'s own of the same words; a card no list holds kept for its name; a card drawn again a minute later found twice; the spaces of a record\'s words not folded, a message of two paragraphs found twice',
      { unheld: unheld.live, anywhere: anywhere.ended, anyone: anyone.ended, nameless: nameless.held, later: [later.drawn, later.redrawn], spaced: spaced.restart });
    ok(J(untold.early) === J([0, 1, 's 50 + u 50.3']), 'RED (the moment kept only where a row goes): the later message, told here alone, loses its row to the older one\'s record', untold.early);
    ok(J(unmarked.alone) === J([1, 's 46 + u 47.1', 0, 1]), 'RED (the word «no record» unread): the parked message\'s row goes for the other\'s record, and the other is found twice for good', unmarked.alone);
    ok(unspent.pair[3] === 1 && unspent.pair[4] === 'u 45.1' && others.pair[0] === 1 && farthest.pair[2] === 's 45 + u 45.1' && J(few) === J([[4, true], [4, false]]),
      'REDS: of two messages of the same words the one told here alone gone at the next heal, or while the other\'s card stands, or in its place; a conversation left owed for what others wrote',
      { unspent: unspent.pair, others: others.pair, farthest: farthest.pair, few });
  }
}

console.log('§6c row B-8685 (lane bl-chat-a, 主开发 r11211): one message is one row of the index — a typed message\'s hash row goes where its record\'s row stands');
{
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const J = (x) => JSON.stringify(x);
  const O8 = read('src/server/search-index.js'), W8 = read('src/search-index-worker.js');
  const wait8 = (ms) => new Promise((rr) => setTimeout(rr, ms));
  const until8 = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await wait8(10); } return false; };
  const WORD = 'wombatlantern', U8 = '0f5e1a00-0000-4000-8000-0000000018aa';
  const mids = async (x, sid) => ((await x.search({ q: WORD })).hits || []).filter((h) => h.sid === sid).map((h) => h.uuid).sort();
  // THE LIVE DOOR: a typed message indexed live under its hash key; then the hub restarts — the conversation is drawn again from its
  // file (the same words, its record's key) and the new cursor's first flush appends the record row and heals the hash row
  const restart = async (Mod, tag, { liveTwin = false, expect } = {}) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-b8685-${tag}-`));
    const x = Mod.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 10 });
    const sid = `0f5e1a00-0000-4000-8000-0000000018${tag.padStart(2, '0')}`;
    try {
      const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: createMessageManager('claude', 'w-b8') };
      s._normalizer.processLive({ type: 'user', message: { role: 'user', content: `the ${WORD} again` }, msgId: 'w-b81', timestamp: new Date().toISOString(), _fromWebui: true });
      x.noteLive(s);
      const before = (await until8(async () => (await mids(x, sid)).length === 1)) ? await mids(x, sid) : { timedOut: 3000 };
      const mm2 = createMessageManager('claude', 'w-b8');   // the hub restarted: the conversation read from its file
      mm2.processLive({ type: 'user', uuid: U8, message: { role: 'user', content: `the ${WORD} again` }, timestamp: new Date().toISOString() });
      if (liveTwin) mm2.processLive({ type: 'user', message: { role: 'user', content: `the ${WORD} again` }, msgId: 'w-b82', timestamp: new Date().toISOString(), _fromWebui: true });   // a newer send of the same words, not written yet
      s._normalizer = mm2; s._normEpoch = 2;
      x.noteLive(s);
      // the fact each scene's road reaches (bounded): the record row appended, then the hash rows the heal leaves (a red scene its own)
      const reached = await until8(async () => expect(await mids(x, sid)), 3000);
      return { before, reached, after: await mids(x, sid), heldHash: mm2.messages.filter((m) => /:h:/.test(m.id)).length };
    } finally { await x.close({ final: true }); }
  };
  const healed = await restart(SI, '1', { expect: (l) => J(l) === J([`u:${U8}`]) });
  const NOHEAL = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O8, 'walked: new Set(), heal: true, ...(owed', 'walked: new Set(), heal: false, ...(owed', 'src/server/search-index.js'), 'b8685-noheal');
  const doubled = !REDS ? null : await restart(NOHEAL, '2', { expect: (l) => l.length === 2 && l.includes(`u:${U8}`) });
  ok(J(healed.before).includes('h:') && J(healed.after) === J([`u:${U8}`]) && (!REDS || (doubled.after.length === 2 && doubled.after.some((m) => /^h:/.test(m)))),
    `after a restart the typed message is found ONCE, under its record's key (${J(healed.before)} → ${J(healed.after)}); RED (no heal at the new cursor): ${REDS ? J(doubled.after) : '(its red: the heavy twin)'}`, { healed, doubled });
  // A HASH ID A LIVE CARD STILL HOLDS IS KEPT: a newer send of the same words (not written yet) keeps its row
  const kept = await restart(SI, '3', { liveTwin: true, expect: (l) => l.length === 2 && l.includes(`u:${U8}`) && l.some((m) => /^h:/.test(m)) });
  const NOKEEP = !REDS ? null : MUT.load('src/server/search-index.js', editAnchor(O8, "out.push(id); } return out.slice(-4096); };", "void id; } return out.slice(-4096); };", 'src/server/search-index.js'), 'b8685-nokeep');
  const lost = !REDS ? null : await restart(NOKEEP, '4', { liveTwin: true, expect: (l) => J(l) === J([`u:${U8}`]) });
  ok(kept.heldHash === 1 && kept.after.length === 2 && kept.after.includes(`u:${U8}`) && kept.after.some((m) => /^h:/.test(m)) && (!REDS || J(lost.after) === J([`u:${U8}`])),
    `a newer send of the same words a live card holds keeps its row (${J(kept.after)}); RED (the live cards' hash ids not kept): ${REDS ? J(lost.after) : '(its red: the heavy twin)'}`, { kept, lost });
  // THE ROWS ALREADY DOUBLED (主开发 r11257): once, by the worker, in steps, never a live conversation's — and the pass is NOT «done» while
  // a doubled conversation was skipped as live (V1): it is owed, and healed at the next ask where it is no longer live. RED (the skip not
  // owed): «done» at once, and the skipped conversation keeps its hash row for good
  const sweep = async (workerFile, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-b8685-5${tag}-`));
    const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
    try {
      const A = `0f5e1a00-0000-4000-8000-0000000018a${tag}`, B = `0f5e1a00-0000-4000-8000-0000000018b${tag}`;
      for (const sid of [A, B]) await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid: `w:h:x${sid.slice(-2)}:9`, ts: 1, role: 'user', content: [{ type: 'text', text: `the ${WORD} once` }] }, { mid: `w:u:${sid}`, ts: 2, role: 'user', content: [{ type: 'text', text: `the ${WORD} once` }] }] });
      const rowsOf = async (sid) => (await x.search({ q: WORD })).hits.filter((h) => h.sid === sid).map((h) => h.uuid);
      const r1 = await x.call('healTypedAll', { live: [`|${B}`] }), bLive = await rowsOf(B);
      const r2 = await x.call('healTypedAll', { live: [] }), r3 = await x.call('healTypedAll', { live: [] });
      return { r1, r2, r3, bLive, a: await rowsOf(A), b: await rowsOf(B), dir: SI.indexDirFor(d, home).dir };
    } finally { await x.close({ final: true }); }
  };
  const sw = await sweep(null, '5');
  const NOOWE = !REDS ? null : MUT.write('src/search-index-worker.js', editAnchor(W8, '      if (skip.has(k)) { still.add(k); continue; }', '      if (skip.has(k)) continue;', 'src/search-index-worker.js'), 'b8685-noowe');
  const swRed = NOOWE ? await sweep(NOOWE, '6') : null;
  ok(sw.r1.healed === 1 && sw.r1.done === false && sw.r1.waits === true && sw.bLive.length === 2 && sw.r2.healed === 1 && sw.r2.done === true && sw.r3.healed === 0 && sw.r3.done === true
     && sw.a.length === 1 && /^u:/.test(sw.a[0]) && sw.b.length === 1 && /^u:/.test(sw.b[0]) && (!REDS || (swRed.r1.done === true && swRed.b.length === 2)),
    `the rows already doubled: healed by the worker (${sw.r1.healed}), a live conversation skipped and OWED (done ${sw.r1.done}, waits ${sw.r1.waits}), healed at the next ask where it is not live (${sw.r2.healed}), then done (${sw.r3.done}); RED (the skip not owed): ${REDS ? `done at once, the skipped conversation keeps ${swRed.b.length} rows` : '(its red: the heavy twin)'}`, { sw, swRed });
  // V2 (r11257): THE LIVE SET IS READ WHEN IT IS USED — the hub hands each step of the pass the live conversations as they stand at that
  // step (its liveKeys reads the sessions then), never the set the backfill walk read at its start
  ok(O8.includes("try { r = await call('healTypedAll', { live: liveKeys() }); } catch { r = null; }") && /const liveKeys = \(\) => \{ const out = \[\]; try \{ for \(const s of activeSessions\(\)\.values\(\)\)/.test(O8) && !O8.includes("call('healTypedAll', { live: [...live] })"),
    'each step of the one-time pass is handed the live conversations read at that step (liveKeys), never the walk start\'s set');
  // V5 (r11257): THE FULL-TEXT TABLE's OWN INTEGRITY CHECK after the heals (SQLite's «integrity-check» of the external-content table WITH
  // RANK 1 — without it SQLite checks the index's own structure only, never the index against its content table; the index file opened
  // after the worker closed it). RED (a heal that drops the row and not its full-text row): the check fails
  const ftsCheck = (dir) => { const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(path.join(dir, 'search.db')); try { db.exec("INSERT INTO msg_fts(msg_fts, rank) VALUES('integrity-check', 1)"); return 'ok'; } catch (e) { return String((e && e.message) || e).slice(0, 80); } finally { db.close(); } };
  const ftsOk = ftsCheck(sw.dir);
  const HALFDROP = !REDS ? null : MUT.write('src/search-index-worker.js', editAnchor(W8, '    S.delMsgFts.run(r.id, M.segment(r.body)); S.delMsgOne.run(r.id); n++;', '    S.delMsgOne.run(r.id); n++;', 'src/search-index-worker.js'), 'b8685-halfdrop');
  const ftsRed = HALFDROP ? ftsCheck((await sweep(HALFDROP, '7')).dir) : null;
  ok(ftsOk === 'ok' && (!REDS || ftsRed !== 'ok'), `after the heals the full-text table passes its own integrity check (${ftsOk}); RED (the row dropped without its full-text row): ${REDS ? ftsRed : '(its red: the heavy twin)'}`, { ftsOk, ftsRed });
  // V3 (r11257): «THE SAME PERSON» IS IN THE MATCH — a hash row of the person's whose words a record row of ANOTHER (who: a peer's message)
  // stands beside stays. RED (who left out of the match): it is dropped
  const another = async (workerFile, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-b8685-w${tag}-`));
    const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
    try {
      const C = `0f5e1a00-0000-4000-8000-0000000018c${tag}`;
      await x.call('appendMessages', { sid: C, host: '', backend: 'claude', msgs: [{ mid: `w:h:xc${tag}:9`, ts: 1, role: 'user', who: null, content: [{ type: 'text', text: `the ${WORD} twice` }] }, { mid: `w:u:${C}`, ts: 2, role: 'user', who: 'a peer', content: [{ type: 'text', text: `the ${WORD} twice` }] }] });
      const r = await x.call('healTypedRows', { sid: C, host: '', keep: [] });
      return { r, rows: (await x.search({ q: WORD })).hits.filter((h) => h.sid === C).map((h) => h.uuid) };
    } finally { await x.close({ final: true }); }
  };
  const who = await another(null, '1');
  const NOWHO = !REDS ? null : MUT.write('src/search-index-worker.js', editAnchor(W8, "AND u.body = h.body AND u.who IS h.who) LIMIT ?", "AND u.body = h.body) LIMIT ?", 'src/search-index-worker.js'), 'b8685-nowho');
  const whoRed = NOWHO ? await another(NOWHO, '2') : null;
  ok(who.r.healed === 0 && who.rows.length === 2 && (!REDS || (whoRed.r.healed === 1 && whoRed.rows.length === 1)),
    `the same words from another (a peer's message): the person's hash row stays (${who.rows.length} rows, healed ${who.r.healed}); RED (who left out of the match): ${REDS ? `healed ${whoRed.r.healed}, ${whoRed.rows.length} row` : '(its red: the heavy twin)'}`, { who, whoRed });
  // V4 (r11257): THE PASS GOES IN STEPS — each ask walks `step` rowids of the table in its own order and returns, so a person's search
  // asked meanwhile is answered between two asks on the worker's one line. RED (the step without its bound): the whole table in one ask
  const stepped = async (workerFile, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-b8685-s${tag}-`));
    const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
    try {
      for (let i = 0; i < 4; i++) { const sid = `0f5e1a00-0000-4000-8000-0000000018d${tag}${i}`; await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs: [{ mid: `w:h:xd${i}:9`, ts: 1, role: 'user', content: [{ type: 'text', text: `the ${WORD} stepped` }] }, { mid: `w:u:${sid}`, ts: 2, role: 'user', content: [{ type: 'text', text: `the ${WORD} stepped` }] }] }); }
      let asks = 0, answered = 0, r = null;
      do { r = await x.call('healTypedAll', { live: [], step: 2 }); asks++; if (((await x.search({ q: WORD })).hits || []).length) answered++; } while (!r.done && asks < 20);
      return { asks, answered, done: r.done, rows: ((await x.search({ q: WORD })).hits || []).length };
    } finally { await x.close({ final: true }); }
  };
  const st4 = await stepped(null, '1');
  const ONESTEP = !REDS ? null : MUT.write('src/search-index-worker.js', editAnchor(W8, '    const walking = at < top, next = walking ? Math.min(at + span, top) : at;', '    const walking = at < top, next = walking ? top : at;', 'src/search-index-worker.js'), 'b8685-onestep');
  const st4Red = ONESTEP ? await stepped(ONESTEP, '2') : null;
  ok(st4.done && st4.asks === 4 && st4.answered === st4.asks && st4.rows === 4 && (!REDS || (st4Red.done && st4Red.asks === 1)),
    `the pass in steps: 8 rows, 2 rowids an ask, ${st4.asks} asks, a search answered between each (${st4.answered}), every conversation once (${st4.rows}); RED (the step without its bound): ${REDS ? `${st4Red.asks} ask` : '(its red: the heavy twin)'}`, { st4, st4Red });
  // V4's READING (the heavy twin only: a table of 25 000 rows, a tenth of them a person's message doubled): ONE ask of the default step
  // (TYPED_STEP, 20 000 rowids) — its time is the step's reading, printed here (the line quotes the gate's)
  if (REDS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-b8685-big-'));
    const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9 });
    try {
      for (let c = 0; c < 25; c++) {
        const sid = `0f5e1a00-0000-4000-8000-00000019${String(c).padStart(4, '0')}`, msgs = [];
        for (let i = 0; i < 1000; i++) msgs.push(i % 20 === 0 ? { mid: `w:h:big${c}x${i}:9`, ts: i, role: 'user', content: [{ type: 'text', text: `turn ${i} of ${c} asks the ${WORD}` }] } : i % 20 === 1 ? { mid: `w:u:big${c}y${i}`, ts: i, role: 'user', content: [{ type: 'text', text: `turn ${i - 1} of ${c} asks the ${WORD}` }] } : { mid: `w:m:big${c}z${i}`, ts: i, role: 'assistant', content: [{ type: 'text', text: `answer ${i} of ${c}` }] });
        await x.call('appendMessages', { sid, host: '', backend: 'claude', msgs });
      }
      const t0 = Date.now(), r = await x.call('healTypedAll', { live: [] }), ms = Date.now() - t0;
      console.log(`  · V4 reading: one step of the one-time pass (TYPED_STEP rowids) over a table of 25 000 rows: ${ms} ms, ${r.healed} healed, at ${r.at} of ${r.top}`);
      ok(r.done === false && r.at === 20000 && r.healed > 0, `one default step walks 20 000 rowids of 25 000 and returns (${ms} ms, ${r.healed} healed): the reading the step's size comes from — printed, never a bound (the wall-clock ratchet)`, { r, ms });
    } finally { await x.close({ final: true }); }
  }
  // V5 (r11257): A TYPED MESSAGE WITH A PICTURE — the composer sends its words and the picture as two blocks (src/lib/chat-input.js: a
  // text block, then an image block); the CLI's record keeps the same blocks. The index takes the WORDS only (search-model textOf), so the
  // live card and the record card index the same words: the heal applies to them as to any typed message
  const pic = [{ type: 'text', text: `see the ${WORD} here` }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }];
  const mmL = createMessageManager('claude', 'w-b8p'), mmR = createMessageManager('claude', 'w-b8p');   // the live hub's; a restart's, read from the file
  mmL.processLive({ type: 'user', message: { role: 'user', content: pic }, msgId: 'w-b8p1', timestamp: new Date().toISOString(), _fromWebui: true });
  mmR.processLive({ type: 'user', uuid: '0f5e1a00-0000-4000-8000-0000000018ee', message: { role: 'user', content: pic }, timestamp: new Date().toISOString() });
  const words = [...mmL.messages, ...mmR.messages].filter((m) => m.role === 'user').map((m) => M.textOf(m));
  ok(words.length === 2 && words[0] === words[1] && words[0].includes(WORD), `a typed message with a picture: the live card and the record card index the same words (${J(words)})`, { words });
  // THE READ THAT WRITES THE RECORD ROW (the backfill of a conversation that is not live): its hash row goes at that read. RED (the read
  // without the heal): two rows
  const fixUser = (() => { for (const l of fs.readFileSync(path.join(FIX, `claude-${SID}.jsonl`), 'utf8').split('\n')) { try { const r = JSON.parse(l); const c = r && r.type === 'user' && r.message && r.message.content; const t = typeof c === 'string' ? c : Array.isArray(c) && c[0] && c[0].type === 'text' ? c[0].text : null; if (t && t.length > 12) return t; } catch { } } return null; })();
  const atRead = async (workerFile, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), `gs-b8685-r${tag}-`));
    const x = SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
    try {
      await x.call('appendMessages', { sid: SID, host: '', backend: 'claude', msgs: [{ mid: 'w:h:planted:1', ts: 1, role: 'user', content: [{ type: 'text', text: fixUser }] }] });
      const r = await x.call('indexConversation', CONVS[0]);
      const rows = await x.call('search', { q: fixUser.split(/\s+/).filter((w) => w.length > 5)[0] || fixUser, scope: 'all', limit: 50, offset: 0 });
      return { r, hash: (rows.hits || []).filter((h) => h.sid === SID && /^h:/.test(h.uuid)).length };
    } finally { await x.close({ final: true }); }
  };
  const atReadOk = fixUser ? await atRead(null, '1') : null;
  const READNOHEAL = !REDS || !fixUser ? null : MUT.write('src/search-index-worker.js', editAnchor(W8, 'healed = healTyped(sid, host, keepTyped).healed;', 'healed = 0;', 'src/search-index-worker.js'), 'b8685-readnoheal');
  const atReadRed = READNOHEAL ? await atRead(READNOHEAL, '2') : null;
  ok(!!fixUser && atReadOk.r.parsed && atReadOk.hash === 0 && (atReadOk.r.healed || 0) >= 1 && (!REDS || atReadRed.hash === 1),
    `a conversation read from its file (not live): its record rows written, the planted hash row of the same words gone at that read (healed ${atReadOk && atReadOk.r.healed}); RED (the read without the heal): ${REDS && atReadRed ? `${atReadRed.hash} hash row stays` : '(its red: the heavy twin)'}`, { atReadOk, atReadRed });
}

console.log('§7 artifacts: indexed, re-indexed on an edit, removed when the file is gone');
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-art-'));
  const md = path.join(dir, 'note.md'), ht = path.join(dir, 'page.html'), png = path.join(dir, 'x.png');
  fs.copyFileSync(path.join(FIX, 'note.md'), md); fs.copyFileSync(path.join(FIX, 'page.html'), ht); fs.writeFileSync(png, Buffer.from([0x89, 0x50]));
  SI.noteArtifact({ sessionId: 'w-a', host: '', path: md }); SI.noteArtifact({ sessionId: 'w-a', host: '', path: ht }); SI.noteArtifact({ sessionId: 'w-a', host: '', path: png });
  await ix.call('status', {});
  r = await q('限额', 'artifacts');
  ok(r.hits.length === 2 && r.hits.every((h) => h.kind === 'artifact' && h.sessionId === 'w-a'), `a .md and a .html artifact are found by their contents (scope=artifacts → files only: ${r.hits.map((h) => path.basename(h.path)).join(', ')})`, r.hits);
  const AR = require(path.join(REPO, 'src/server/artifact-registry.js'));
  fs.writeFileSync(md, '# 改过的笔记\n\nnewword 出现了\n'); fs.utimesSync(md, new Date(), new Date(Date.now() + 5000));
  AR.noteEdit({ sessionId: 'nobody', host: '', path: md });
  await ix.call('status', {});
  ok((await q('newword', 'artifacts')).hits.length === 1 && (await q('发现页', 'artifacts')).hits.length === 0, 'the registry\'s noteEdit re-reads the file: the new words are found, the old ones are gone');
  fs.unlinkSync(ht);
  await ix.call('sweepArtifacts', {});
  ok((await q('报告', 'artifacts')).hits.length === 0 && (await q('限额', 'chats')).hits.every((h) => h.kind === 'message'), 'a file gone since it was indexed leaves at the next sweep; scope=chats lists messages only');
  ok(/require\('\.\/search-index\.js'\)\.noteArtifact\(\{ sessionId: session\.sockName/.test(read('src/server/artifact-registry.js')), 'the registry\'s ONE writer (noteOp) hands every new / edited row\'s file to the index');
}

console.log('§8 the routes: cookie-only, scope, operators, status, rebuild');
{
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } };
  SI.mount(app, ix);
  const call = (k, { query = {}, headers = {} } = {}) => new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } }; routes[k]({ query, headers }, res); });
  let a = await call('GET /api/search', { query: { q: '限额' }, headers: { authorization: 'Bearer vsst_abc' } });
  const b = await call('GET /api/search/status', { headers: { authorization: 'Bearer jbt_x' } });
  const c = await call('POST /api/search/rebuild', { headers: { authorization: 'Bearer vsst_abc' } });
  ok(a.code === 403 && a.body.code === 'agent_forbidden' && b.code === 403 && c.code === 403, 'an agent\'s session / job token is refused on all three routes (403 agent_forbidden)');
  a = await call('GET /api/search', { query: { q: '限额', scope: 'chats', limit: '2' } });
  ok(a.code === 200 && a.body.hits.length >= 2 && a.body.hits.every((h) => h.kind === 'message') && a.body.groups.length === 2 && typeof a.body.took === 'number', `cookie read: scope + limit (= conversations) honoured (${a.body.groups.length} conversations, total ${a.body.total})`, a.body);
  a = await call('GET /api/search', { query: { q: '(( "" ** ))' } });
  ok(a.code === 200 && a.body.total === 0 && a.body.hits.length === 0, 'a query that is only operators: 200, empty');
  const stt = await call('GET /api/search/status');
  ok(stt.body.index && stt.body.index.rows > 3000 && stt.body.dir && !stt.body.dir.startsWith(dataDir), 'status: rows + bytes + the index dir (on local disk, not under data/)', stt.body);
  ok(a.body.index && 'lastBuild' in a.body.index && a.body.index.backfill && typeof a.body.index.backfill.running === 'boolean', 'the search answer says how the index stands (state, backfill, lastBuild) — a window words «Indexing…» beside its count', a.body.index);
  const rb = await call('POST /api/search/rebuild');
  await new Promise((rr) => setTimeout(rr, 100));
  ok(rb.body.rebuilding && (await ix.call('status', {})).rows === 0, 'rebuild drops every row (the walk then re-reads the conversations)');
  // A SEARCH THAT WAITED ITS TIME OUT SAYS WHY (主开发 r16186): the worker does what it is asked in the order it was asked. A stand-in worker that is at one
  // conversation without end, or at a search (`slow`) without end, with a conversation asked for behind it, and
  // with one more search behind both, whose time runs out after the slow one's
  const d8 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-data8-')), stuck = path.join(d8, 'stuck.cjs'), SIX = 'src/server/search-index.js';
  fs.writeFileSync(stuck, "const { parentPort } = require('worker_threads'); let at = false;\nparentPort.on('message', ({ id, op, payload }) => { at = at || op === 'indexConversation' || (payload || {}).q === 'slow'; if (!at) parentPort.postMessage({ id, ok: true, result: { hits: [], groups: [], total: 0 } }); });\n");
  const waited = async (Mod, words, { before = null, ahead = false, behind = false, ms = 60 } = {}) => {
    const doors = {}, s = Mod.create({ dataDir: d8, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, searchWaitMs: ms, closeBoundMs: 1, workerFile: stuck }), reads = () => s.call('indexConversation', {}).catch(() => { });
    Mod.mount({ get: (p, h) => { doors[p] = h; }, post() { } }, s); s.start(); await s.call('up', {});   // it runs, and what its start asked is answered
    const ask = (q) => new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve(`${this.code} ${b.reason || 'found'}, ${b.hits.length} hits`); } }; doors['/api/search']({ query: { q }, headers: {} }, res); });
    if (before) await ask(before);
    if (ahead) reads();
    const answer = ask(words);
    if (behind) setTimeout(reads, 5);
    const said = await answer; await s.close({ final: true }); return said;
  };
  const cut = (from, to, tag) => MUT.load(SIX, editAnchor(read(SIX), from, to, SIX), tag), KNOWS = "reading = calls.values().next().value.op === 'indexConversation';";
  const why = [await waited(SI, 'words', { ahead: true }), await waited(SI, 'slow', { behind: true }), await waited(SI, 'words', { before: 'slow', ahead: true }), await waited(SI, 'words', { ms: 20000 })], whyR = [await waited(cut(KNOWS, 'reading = false;', 'nowhy'), 'words', { ahead: true }), await waited(cut(KNOWS, KNOWS + ' calls.delete(id);', 'forgotten'), 'words', { before: 'slow', ahead: true })];
  ok(why.join(' · ') === '503 reading, 0 hits · 503 unresponsive, 0 hits · 503 unresponsive, 0 hits · 200 found, 0 hits', `a search behind the reading of a conversation says so when its time is out; one the index itself is slow at does not, whatever is asked for behind it, nor does the next search (${why.join(' · ')})`, why);
  ok(whyR.join(' · ') === '503 unresponsive, 0 hits · 503 reading, 0 hits', `RED (no reason): ${whyR[0]}; RED (a search whose time is out forgotten, though the index is still at it): ${whyR[1]}`, whyR);
  fs.rmSync(d8, { recursive: true, force: true });
}

console.log('§9 the controls: trigram, the index under data/, a raw-shape branch; the store census');
{
  const tri = MUT.write('src/search-index-worker.js', editAnchor(W0, /unicode61 remove_diacritics 2/, 'trigram', "src/search-index-worker.js"), 'trigram');
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-data3-'));
  const t = SI.create({ dataDir: d3, homeDir: home, log: quiet, exitHook: false, workerFile: tri }); t.start();
  for (const c of CONVS) await t.call('indexConversation', c);
  const tr = await t.search({ q: '限额' });
  await t.close({ final: true });
  ok(tr.total === 0, `CONTROL (trigram tokenizer): the 2-character Chinese query finds ${tr.total} rows — the §3 leg goes RED`);
  const O0 = read('src/server/search-index.js');
  const under = MUT.load('src/server/search-index.js', editAnchor(editAnchor(O0, "return { dir: path.join(homeDir, '.vibespace', 'db', hash), real };", "return { dir: path.join(dataDir, 'search-db'), real };", "src/server/search-index.js"), "if (dataReal && (inside(path.resolve(dir), dataReal) || inside(real, dataReal))) return REASON.UNDER_DATA;", '', "src/server/search-index.js"), 'underdata');
  const judgeDir = (o) => { const x = o.create({ dataDir, homeDir: home, log: quiet, exitHook: false }); x.start(); const d = x.stats(); x.close({ final: true }); return d.state === 'starting' && !path.resolve(d.dir).startsWith(fs.realpathSync(dataDir)); };
  ok(judgeDir(SI) && !judgeDir(under), 'the index starts on local disk outside data/; CONTROL (the index under data/, the refusal removed) is RED');
  ok(SI.localDiskVerdict(path.join(dataDir, 'x'), fs.realpathSync(dataDir)) === 'index-under-data' && SI.localDiskVerdict('/tmp/x', '/nowhere', { statfs: () => ({ type: 0x6969 }) }) === 'not-local-disk' && SI.localDiskVerdict('/tmp/x', '/nowhere', { statfs: () => ({ type: 0xef53 }) }) === null,
    'the local-disk rule refuses data/ and an NFS / CIFS / FUSE mount by name, accepts ext4');
  // the no-harness-id census (test-architecture §46's rule over the three search files)
  const ID = /['"`](?:claude|codex|opencode|antigravity|acp|shell)['"`]|\b(?:response_item|event_msg|session_meta|function_call|tool_use|tool_result)\b|\.type\s*===?\s*['"`](?:user|assistant|result|message)['"`]/;
  const offenders = (txt) => txt.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l) && ID.test(l.replace(/\/\/.*$/, '')));
  const FILES = ['src/search-model.js', 'src/search-index-worker.js', 'src/server/search-index.js'];
  const hits = FILES.flatMap((f) => offenders(read(f)).map((l) => f + ': ' + l.trim().slice(0, 80)));
  ok(hits.length === 0, `the three search files name no harness and parse no raw record shape (${FILES.length} files)`, hits);
  const raw = W0.replace("  const shape = { backend,", "  if (backend === 'codex') { for (const l of fs.readFileSync(file, 'utf8').split('\\n')) { const rec = JSON.parse(l); if (rec.type === 'response_item') S.insMsg.run(sid, host, backend, l.slice(0, 9), 0, 'user', l); } }\n  const shape = { backend,");
  ok(raw !== W0 && offenders(raw).length >= 1, 'CONTROL (a raw-shape branch for one harness in the worker) is caught by the census');
  const STORES = /\b(tasks|userTodos|sessionStatus|getJobs|getGroups|groupsEngine|recordClear|stashFor)\b/;
  ok(FILES.every((f) => !STORES.test(read(f).replace(/\/\/.*$/gm, ''))), 'the index reads none of the five "Clear content…" stores — a copy of transcripts + files (test-record-clear-census declares it)');
}
}
if (!CLEARED && !REDS) console.log('§10 and §11 run in the fast part twin test-global-search-cleared');
else {
console.log('§10 a cleared group message is not found (B-b291): judged at every write, swept at the clear, handed to every worker');
{
  const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
  const G = require(path.join(REPO, 'src/channel-groups.js'));
  const RC = require(path.join(REPO, 'src/record-clear.js'));
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const GE_REL = 'src/server/groups-engine.js';
  const ME = 'a11ce000-0000-4000-8000-00000000a001', OTHER = 'b0b00000-0000-4000-8000-00000000b002';
  const ROSTER = [{ cid: ME, name: 'me', groups: ['tg'], reachability: null }, { cid: OTHER, name: 'other', groups: ['tg'], reachability: null }];
  // the PURE rule the ladder's judge and the index share (src/record-clear.js)
  const W1 = RC.clearWitness('the  zirconquill\n ledger: totals attached and a great deal more words after them');
  ok(W1 === 'the zirconquill ledger: totals attached ' && Array.from(W1).length === 40 && RC.clearWitness('好的') === '好的', 'the witness: the first 40 code points of the whitespace-folded words');
  ok(RC.redactWitnessLines('- [11-17T22:50Z] me: the zirconquill ledger: totals attached\n- [11-17T22:51Z] me: and a plain line', [RC.clearWitness('the zirconquill ledger: totals attached')]) === `- ${RC.CLEARED_TEXT}\n- [11-17T22:51Z] me: and a plain line`
    && RC.redactWitnessLines('好的\nme: 好的\n好的吗', [], ['好的']) === `- ${RC.CLEARED_TEXT}\n- ${RC.CLEARED_TEXT}\n好的吗` && RC.redactWitnessLines('好的 x', ['好的']) === null && RC.redactWitnessLines('nothing', [W1]) === null,
    'the line rule: a line carrying a witness becomes the sentence line; a short message only as a whole line (or its «Name: » tail)');
  const proj = path.join(home, '.claude/projects/-w-clr'); fs.mkdirSync(proj, { recursive: true });
  let nSid = 0;
  const sidNew = () => `0f5e1a00-0000-4000-8000-0000c1ea${String(++nSid).padStart(4, '0')}`;
  const jsonl = (sid, texts) => { fs.writeFileSync(path.join(proj, sid + '.jsonl'), texts.map((t, i) => JSON.stringify({ type: 'user', uuid: `${sid.slice(-4)}-u${i}`, sessionId: sid, timestamp: new Date(2e12 + i * 1000).toISOString(), message: { role: 'user', content: t } })).join('\n') + '\n'); return { sid, backend: 'claude', cwd: '/w/clr' }; };
  const LEDGER = 'the zirconquill ledger: totals attached\nsecond line of the ledger'; // two lines: a card keeps them, a report folds them
  const F1MSG = 'Quarterly numbers for the marrowbank board are below\nRevenue 4.2M this quarter\nPlan: acquire Quillmere in Q1'; // the reader's F1: the first line holds the whole witness
  const F3MSG = 'the\u200b vellichor memo: plans for the quarter ahead and more'; // the reader's F3: a format character a report line drops
  const wake = (report) => `Another Claude session sent a message:\n${report}\n\nThis came from another Claude session — not typed by your user.`;
  async function scene(workerFile = null, GEmod = null, SIm = SI) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-clr-'));
    const store0 = createChannelStore({ dir: path.join(d, 'channels') });
    const reads = { sync: 0, async: 0 }; // originalsOf's reads (a record looked up, a whole log) — the reader's F4; row B-5ab4 unit 2c: + the store's walks for a set (bounded, awaited)
    const store = new Proxy(store0, { get: (t, k) => (k === 'findRecord' ? (...a) => { reads.sync++; return t.findRecord(...a); }
      : k === 'findRecordsBounded' ? (...a) => { reads.sync++; return t.findRecordsBounded(...a); }
      : k === 'findRecordsAsync' ? (...a) => { reads.async++; return t.findRecordsAsync(...a); }
      : k === 'readTail' ? (a, b, o) => { if (o && o.limit >= 1e6) reads.sync++; return t.readTail(a, b, o); }
      : k === 'readTailAsync' ? (a, b, o) => { if (o && o.limit >= 1e6) reads.async++; return t.readTailAsync(a, b, o); } : t[k]) });
    let t = 2e12;
    const mkGE = () => (GEmod || require(path.join(REPO, GE_REL))).create({ store, deliver: null, broadcast() { }, now: () => (t += 60000), roster: () => ROSTER, groupSetting: () => 'none', onCleared: (gid) => SIm.noteCleared(gid), log: quiet });
    let ge = mkGE();
    const wire = () => SIm.setClearedSource((gid, o) => ge.clearedCopies(gid, o), () => ge.clearedCopiesAsync()); // the channels wiring's seam
    wire();
    const g1 = (await ge.create({ by: G.OWNER, name: 'wake', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
    const g2 = (await ge.create({ by: G.OWNER, name: 'other', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
    const post = async (g, text) => (await ge.post({ group: g, from: ME, text })).message;
    const p1 = await post(g1, LEDGER), p2 = await post(g1, 'and a plain line'), p4 = await post(g1, '好的');
    const pF1 = await post(g1, F1MSG), pF3 = await post(g1, F3MSG), pDone = await post(g1, 'done!'); await post(g1, 'all done! thanks');
    await post(g2, LEDGER); await post(g2, '好的');
    const reportOf = (g) => G.reportFor(store.groups.live().groups[g], store.readTail('groups', g, { limit: 50 }), OTHER, { budget: 8192 }).text;
    const R1 = reportOf(g1), R2 = reportOf(g2);
    const make = () => SIm.use(SIm.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, ...(workerFile ? { workerFile } : {}) }));
    let x = make(); x.start();
    const C1 = jsonl(sidNew(), [wake(R1), `pasted for the record:\n${R1}`, wake(R2)]);
    await x.call('indexConversation', C1);
    // LIVE: a report card (the ring's, id …:gm:<group>:<instant>), a wake's card (the ladder's: its own id, peerGroup) of
    // p1, a wake's card of F1MSG as written (several lines), and a card of F1MSG that names NO group (a harness whose
    // card carries none — the reader's F2)
    const s = { backend: 'claude', backendSessionId: sidNew(), host: '', _normEpoch: 1, _historyLoaded: true, _normalizer: N.createMessageManager('claude', 'w-clr') };
    N.feedPeerCard(s, { fromName: 'me', text: p1.text, group: { id: g1, at: p1.at, name: 'wake' } });
    N.feedPeerCard(s, { fromName: 'me', text: p1.text, group: { id: g1, at: p2.at, name: 'wake' }, recorded: wake(R1) });
    N.feedPeerCard(s, { fromName: 'me', text: pF1.text, group: { id: g1, at: pF3.at, name: 'wake' }, recorded: wake(R1) });
    s._normalizer.injectPeerCard({ fromName: 'me', text: pF1.text, kind: 'peer' });
    // the cure's controls (lens three): a ring card of p1 whose words are OTHER words (only its card key clears it), and a
    // live card of g1 that carries the message's first line + a note (only its group, carried live, lets the line rule judge it)
    const s2 = { backend: 'claude', backendSessionId: sidNew(), host: '', _normEpoch: 1, _historyLoaded: true, _normalizer: N.createMessageManager('claude', 'w-clr2') };
    N.feedPeerCard(s2, { fromName: 'me', text: 'a card that kept other words', group: { id: g1, at: p1.at, name: 'wake' } });
    s2._normalizer.injectPeerCard({ fromName: 'me', text: `${F1MSG.split('\n')[0]}\nand a note from me`, kind: 'peer', group: { id: g1, at: p4.at, name: 'wake' } });
    SIm.noteLive(s); SIm.noteLive(s2); await new Promise((rr) => setTimeout(rr, 40)); await x.call('status', {}); // the debounce, then the FIFO
    const find = async (w) => (await x.search({ q: w, scope: 'chats', limit: 50 })).hits;
    const o = { g1, g2 };
    o.before = (await find('zirconquill')).length;
    o.f1before = (await find('Quillmere')).length; o.f3before = (await find('vellichor')).length; o.thanks = (await find('thanks')).length;
    // THE CLEAR (the engine's own door, the worker running): p1, the short p4, F1MSG, F3MSG and «done!» of g1
    const rc = await ge.clearMessages({ group: g1, ids: [p1.vendorId, p4.vendorId, pF1.vendorId, pF3.vendorId], by: G.OWNER });
    o.cleared = rc.cleared.length;
    const r0 = reads.sync + reads.async;
    await ge.clearMessages({ group: g1, ids: [pDone.vendorId], by: G.OWNER });
    o.readsAtClear = reads.sync + reads.async - r0;           // the clear's own lookup only (row B-5ab4 unit 2c: its walk, off the loop) — the set grew from its records
    await x.call('status', {}); // the FIFO: the sweep is done
    const hits = await find('zirconquill');
    o.after = hits.length; o.afterOther = hits.filter((h) => h.sid === C1.sid).length;
    o.plain = (await find('plain line')).length;           // the cleared record's neighbours keep their words
    o.pasted = (await find('pasted record')).length;
    o.short = (await find('好的')).length;                  // g2's short message stays; g1's is gone
    o.liveRows = hits.filter((h) => h.sid === s.backendSessionId).length;
    o.f1after = (await find('Quillmere')).length;          // a later line of a card that holds the message as written (F1, F2)
    o.f3after = (await find('vellichor')).length;           // a hidden character in the first 40 (F3)
    o.thanksAfter = (await find('thanks')).length;          // «done!» cleared: a longer line holding it stays (F6)
    o.keyOnly = (await find('kept other words')).length;    // a card of the record whose words differ: its key clears it
    o.marrow = (await find('marrowbank')).length;            // every copy of F1MSG's first line, the live card that carries only its group too
    // THE READERS' SHOULD: the person's OWN message with the same whole words, in an unrelated conversation, stays found
    const C4 = jsonl(sidNew(), [F1MSG]);
    await x.call('indexConversation', C4);
    o.ownStays = (await find('Quillmere')).filter((h) => h.sid === C4.sid).length;
    // A RESTART: the next worker is handed the same set — nothing to sweep, nothing comes back
    await x.close(); x = make(); x.start();
    o.restart = (await find('zirconquill')).length;
    // AFTER THE CLEAR, a conversation indexed for the first time (its transcript holds g1's report as delivered)
    const C2 = jsonl(sidNew(), [wake(R1)]);
    await x.call('indexConversation', C2);
    o.lateRows = (await find('zirconquill')).filter((h) => h.sid === C2.sid).length + (await find('Quillmere')).filter((h) => h.sid === C2.sid).length;
    // A CLEAR WHILE NO WORKER RUNS: indexed before, cleared with the worker gone, swept when the next one starts
    const p6 = await post(g1, 'the quartzfennel memo for the board');
    const C3 = jsonl(sidNew(), [wake(reportOf(g1))]);
    await x.call('indexConversation', C3);
    o.p6before = (await find('quartzfennel')).length;
    await x.close();
    await ge.clearMessages({ group: g1, ids: [p6.vendorId], by: G.OWNER });
    // …and A HUB BOOT: a fresh engine (its cache empty) — the worker's set is read off the loop, a search waits for it
    ge = mkGE(); wire();
    const r1 = reads.sync, a1 = reads.async;
    x = make(); x.start();
    o.p6after = (await find('quartzfennel')).length;
    o.bootSync = reads.sync - r1; o.bootAsync = reads.async - a1;
    // A REBUILD re-derives every row through the judge
    await x.call('drop', {});
    for (const c of [C1, C2, C3]) await x.call('indexConversation', c);
    o.rebuilt = (await find('zirconquill')).length + (await find('quartzfennel')).length + (await find('vellichor')).length;
    await x.close({ final: true }); store0.close();
    SIm.setClearedSource(null);
    return o;
  }
  const o = await scene();
  ok(o.before === 5 && o.cleared === 4 && o.f1before >= 3 && o.f3before >= 2, `setup: before the clear the words are found — 5 rows of the ledger (a wake's card, a pasted report, the other group's card, a live report card, a live wake card), ${o.f1before} of a message written on several lines, ${o.f3before} of one with a hidden character`, o);
  ok(o.after === 1 && o.afterOther === 1, `after the clear (the worker running) only the OTHER group's message with the same words is found (${o.after})`, o);
  ok(o.plain === 2 && o.pasted === 1 && o.liveRows === 0, 'the rows keep every other line — the next message, a pasted report\'s own words; a live card of the message is the sentence', o);
  ok(o.short === 1, `a SHORT message (2 characters, under the witness) is cleared as a whole line of its group's card only — the other group's stays (${o.short})`, o);
  ok(o.f1after === 0, `a message written on several lines (its first line longer than the witness) is gone from a card that holds it as written, and from a card that names no group (${o.f1after})`, o);
  ok(o.f3after === 0, `a message with a hidden character in its first 40 is gone from the copies that wrote it belted (${o.f3after})`, o);
  ok(o.keyOnly === 0 && o.marrow === 0, `a card of the record whose words differ is cleared by its key; a live card that carries only the group is judged by the line rule (${o.keyOnly}, ${o.marrow})`, o);
  ok(o.ownStays === 1, `the person's own message with the same whole words, in an unrelated conversation, stays found (${o.ownStays}) — only a PEER card that names no group is judged whole`, o);
  ok(o.thanks === o.thanksAfter && o.thanks >= 1, `a short cleared message («done!») clears no longer line that holds it («all done! thanks» stays: ${o.thanksAfter})`, o);
  ok(o.readsAtClear === 1, `a later clear reads only its own record — the set grows from it, never the group's log again (${o.readsAtClear} read)`, o);
  ok(o.restart === 1 && o.lateRows === 0, 'a restart brings nothing back; a conversation first indexed after the clear is judged at its write', o);
  ok(o.p6before === 1 && o.p6after === 0 && o.bootSync === 0 && o.bootAsync >= 1, `a clear made while no worker ran is swept by the next worker; at a boot the set is read off the loop (${o.bootSync} sync, ${o.bootAsync} async reads) and the first search waits for it`, o);
  ok(o.rebuilt === 1, `a rebuild re-derives every row through the judge (${o.rebuilt})`, o);
  // THE SCHEMA STEP KEEPS A RELEASE'S ROWS (the cure's reader N1): a conversation the backfill cannot read again (a harness
  // with no transcript reader) stays found; one it can read is read again and its rows replaced; a RED control (the old drop)
  const mkV1 = () => {
    const d5 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-v1-'));
    const dir5 = SI.indexDirFor(d5, home).dir; fs.mkdirSync(dir5, { recursive: true });
    const { DatabaseSync } = require('node:sqlite');
    const TOK = "tokenize = 'unicode61 remove_diacritics 2'";
    const db1 = new DatabaseSync(path.join(dir5, 'search.db'));
    for (const q of ["CREATE TABLE msg (id INTEGER PRIMARY KEY, sid TEXT NOT NULL, host TEXT NOT NULL DEFAULT '', backend TEXT, mid TEXT NOT NULL, ts INTEGER, role TEXT, body TEXT NOT NULL, UNIQUE (host, sid, mid))",
      `CREATE VIRTUAL TABLE msg_fts USING fts5 (body, content = 'msg', content_rowid = 'id', ${TOK}, detail = full)`,
      "CREATE TABLE art (id INTEGER PRIMARY KEY, sessionId TEXT, host TEXT NOT NULL DEFAULT '', path TEXT NOT NULL, mtime INTEGER, kind TEXT, skipped TEXT, body TEXT NOT NULL DEFAULT '', UNIQUE (host, path))",
      `CREATE VIRTUAL TABLE art_fts USING fts5 (body, content = 'art', content_rowid = 'id', ${TOK}, detail = full)`,
      'CREATE TABLE cursor (file TEXT PRIMARY KEY, sid TEXT, host TEXT, size INTEGER, mtime INTEGER, lines INTEGER, state TEXT)',
      'CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT)']) db1.exec(q);   // the release's schema 1, letter for letter
    const ins = db1.prepare('INSERT INTO msg (sid, host, backend, mid, ts, role, body) VALUES (?, ?, ?, ?, ?, ?, ?)'), fts = db1.prepare('INSERT INTO msg_fts (rowid, body) VALUES (?, ?)');
    const put = (sid, backend, mid, body) => { const r = ins.run(sid, '', backend, mid, 1, 'user', body); fts.run(r.lastInsertRowid, M.segment(body)); };
    put('ag-conv-1', 'antigravity', 'x1', 'the olivequartz note of a conversation no transcript reader can read');
    put('ag-conv-1', 'antigravity', 's3', 'a card the server injected outside any record');   // the card door's key shape
    put('ag-conv-1', 'antigravity', 'x2', 'Another Claude session sent a message:\nthe wrapped words\n\nThis came from another Claude session — not typed by your user.');
    put('ag-conv-1', 'antigravity', 'gm:g-0f0f0f0f:1790000000000', 'a group card the live door indexed');
    put('ag-conv-1', 'antigravity', 'u:7d1e0c2a-1b3c-4d5e-8f90-a1b2c3d4e5f6', 'a person row with a claude record key');   // cure 3: the real key shapes of a person's row
    put('ag-conv-1', 'antigravity', 'h:1k2j3h:48', 'a person row with an ACP record key');   // placeGroupCard's key
    put(MIG_SID, 'claude', 'u:m-old', 'the stalewords row the release wrote');
    db1.prepare('INSERT INTO cursor (file, sid, host, size, mtime, lines, state) VALUES (?, ?, ?, ?, ?, ?, ?)').run(MIG_FILE, MIG_SID, '', fs.statSync(MIG_FILE).size, Math.floor(fs.statSync(MIG_FILE).mtimeMs), 1, 'done');
    db1.prepare('INSERT INTO meta (k, v) VALUES (?, ?)').run('lastBuild', '1790000000000');
    db1.exec('PRAGMA user_version = 1'); db1.close();
    return d5;
  };
  const MIG_SID = '0f5e1a00-0000-4000-8000-00000000e1a1';
  const MIG_DIR = path.join(home, '.claude/projects/-w-mig'); fs.mkdirSync(MIG_DIR, { recursive: true });
  const MIG_FILE = path.join(MIG_DIR, MIG_SID + '.jsonl');
  fs.writeFileSync(MIG_FILE, JSON.stringify({ type: 'user', uuid: 'm-1', sessionId: MIG_SID, timestamp: new Date(2e12).toISOString(), message: { role: 'user', content: 'the freshlinden words of the transcript' } }) + '\n');
  const migrateScene = async (workerFile = null) => {
    const d5 = mkV1();
    const x5 = SI.create({ dataDir: d5, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) }); x5.start();
    await x5.call('status', {});
    const f5 = async (w) => (await x5.search({ q: w, scope: 'chats' })).hits.length;
    const m = { migrated: x5.stats().ready && x5.stats().ready.migrated, lastBuild: x5.stats().lastBuild, kept: await f5('olivequartz') };
    const r = await x5.call('indexConversation', { sid: MIG_SID, backend: 'claude', cwd: '/w/mig' });
    Object.assign(m, { reread: !!(r && r.parsed), stale: await f5('stalewords'), fresh: await f5('freshlinden') });
    await x5.close({ final: true });
    { const { DatabaseSync } = require('node:sqlite'); const db5 = new DatabaseSync(path.join(SI.indexDirFor(d5, home).dir, 'search.db'));
      m.grps = Object.fromEntries(db5.prepare("SELECT mid, grp FROM msg WHERE sid = 'ag-conv-1'").all().map((r) => [r.mid, r.grp])); db5.close(); }
    return m;
  };
  const mg = await migrateScene();
  ok(mg.migrated === 'schema 1 → 3, rows kept' && mg.kept === 1 && !!mg.lastBuild, `an index written by the release (schema 1) is MIGRATED, not dropped: a conversation no transcript reader can read stays found, the index counts as built (${mg.migrated})`, mg);
  ok(mg.reread && mg.stale === 0 && mg.fresh === 1, 'a conversation its transcript can give again is read again, its rows replaced (the release\'s row gone, the transcript\'s words found)', mg);
  ok(mg.grps && mg.grps.x1 === null && mg.grps['u:7d1e0c2a-1b3c-4d5e-8f90-a1b2c3d4e5f6'] === null && mg.grps['h:1k2j3h:48'] === null && mg.grps.s3 === '' && mg.grps.x2 === null && mg.grps['gm:g-0f0f0f0f:1790000000000'] === 'g-0f0f0f0f', `the migration holds rows by their key's SHAPE: a group card under its own group, the card door's key as a possible peer card; the person's own old row stays theirs — never judged whole (a wrapped frame is judged by its head, as before) (${JSON.stringify(mg.grps)})`, mg);
  // the controls: the change removed ⇒ the legs go RED
  const W2 = read('src/search-index-worker.js'), GE2 = read(GE_REL), O2 = read('src/server/search-index.js');
  const pin = (src, s) => { const n = src.split(s).length - 1; if (n !== 1) ok(false, `the control's anchor is in its file once: ${s}`, n); return s; };
  const wmut = (from, to, tag) => MUT.write('src/search-index-worker.js', editAnchor(W2, pin(W2, from), to, "src/search-index-worker.js"), tag);
  if (!REDS) console.log('  §10 CONTROLS (fourteen, each a whole scene over a patched copy: no judge, no sweep, no group gate, no whole digest, a 4-unit floor, the bytes only, the set not grown, a boot on the loop, no wait for the whole set, the schema step, every user row, no card key, the live door\'s group, every row of no group): run by the heavy twin test-global-search-reds (B-7e49)');
  if (REDS) {
  const oj = await scene(wmut('const body = judgeRow(mid, M.textOf(m), grp);', 'const body = M.textOf(m);', 'nojudge'));   // stale-pins: kept — the red copy's own text
  ok(oj.lateRows >= 1 && oj.rebuilt >= 2, `CONTROL (no judge at the write): a conversation indexed after the clear and a rebuild find the words again (${oj.lateRows}, ${oj.rebuilt})`, oj);
  const os2 = await scene(wmut('  for (const [gid, f] of Object.entries(fresh)) {\n    if (!CL.has(gid)) continue;', '  for (const [gid, f] of []) {\n    if (!CL.has(gid)) continue;', 'nosweep'));
  ok(os2.after >= 4 && os2.p6after === 1, `CONTROL (no sweep): the rows written before the clear still find the words (${os2.after}, ${os2.p6after})`, os2);
  const og = await scene(wmut('if (grp !== gid && !out.includes(`(${gid})`)) continue;', 'if (false) continue;', 'nogate'));
  ok(og.rebuilt === 0, `CONTROL (no group gate): the OTHER group's message with the same words is cleared too at a rebuild — the precision leg goes RED (${og.rebuilt})`, og);
  const ow = await scene(wmut('  if (WHOLE_LENS.size) {', '  if (false) {', 'nowhole'));
  ok(ow.f1after >= 1, `CONTROL (no whole-message digest): a later line of a message written on several lines is found again (${ow.f1after})`, ow);
  const ofl = await scene(wmut('const SUBSTRING_FLOOR = 12;', 'const SUBSTRING_FLOOR = 4;', 'floor4'));
  ok(ofl.thanksAfter < ofl.thanks, `CONTROL (a 4-unit substring floor): «all done! thanks» is cleared with «done!» (${ofl.thanks} → ${ofl.thanksAfter})`, ofl);
  const ob = await scene(null, MUT.load(GE_REL, GE2.replace(pin(GE2, "const forms = [...new Set([raw, G.reportWords(raw), card ? card.text : ''].map(foldWs).filter(Boolean))];"), 'const forms = [foldWs(raw)].filter(Boolean);'), 'rawonly'));
  ok(ob.f3after >= 1, `CONTROL (the record's own bytes only, no belted form): the message with a hidden character is found again (${ob.f3after})`, ob);
  const on = await scene(null, MUT.load(GE_REL, GE2.replace(pin(GE2, '      try { noteClearedNeedles(gid, out.cleared.map((vid) => found.get(vid)).filter(Boolean)); } catch { heldNeedles.delete(gid); }'), ''), 'nogrow'));
  ok(on.readsAtClear > 1, `CONTROL (the set not grown by the clear): a later clear reads the group's records again (${on.readsAtClear} reads)`, on);
  const os3 = await scene(null, null, MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, "    if (all && typeof all.then === 'function') {"), '    if (false) {', "src/server/search-index.js"), 'syncboot'));
  const WAIT = "    if (clearedReady) { let t; await Promise.race([clearedReady, new Promise((r) => { t = setTimeout(r, CLEARED_WAIT_MS); t.unref?.(); })]); clearTimeout(t); } // B-b291: no answer before the worker holds the whole cleared set\n";
  const onw = await scene(null, null, MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, WAIT), '', "src/server/search-index.js"), 'nowait'));
  ok(onw.p6after >= 1, `CONTROL (no wait for the whole set at a boot): the first search answers from the cache-only set and finds the words (${onw.p6after})`, onw);
  const omg = await migrateScene(wmut("if (!fresh && uv > 0 && uv < SCHEMA_VERSION && migrate())", "if (false)", 'nomigrate'));
  ok(omg.kept === 0, `CONTROL (the schema step drops the index, as before the cure): the conversation no transcript reader can read is gone from search (${omg.kept})`, omg);
  const omk = await migrateScene(wmut('    if (!have.has(\'grp\')) markPeerShaped();', '    if (!have.has(\'grp\')) db.exec("UPDATE msg SET grp = \'\' WHERE role = \'user\'");', 'everyuser'));   // stale-pins: kept (the RED control puts the release's text back)
  ok(omk.grps && omk.grps.x1 === '', `CONTROL (every release user row held as a peer card, as the cure had it): the person's own row is judged whole — the leg goes RED (${JSON.stringify(omk.grps)})`, omk);
  const ok2 = await scene(wmut("  if (typeof mid === 'string' && mid.startsWith('gm:')) {", "  if (false) {", 'nokey'));
  ok(ok2.keyOnly >= 1, `CONTROL (no card-key branch): a card of the record whose words differ is found again (${ok2.keyOnly})`, ok2);
  const CARRY = "...(m.peerGroup ? { peerGroup: { id: m.peerGroup.id } } : m.originKind === 'peer-message' ? { peerCard: true } : {})";
  const ocar = await scene(null, null, MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, CARRY), "...(m.originKind === 'peer-message' ? { peerCard: true } : {})", "src/server/search-index.js"), 'nocarry'));
  ok(ocar.marrow >= 1, `CONTROL (the live door drops the card's group): the live card that carries only its group is found again (${ocar.marrow})`, ocar);
  const ogp = await scene(wmut("if ((grp === '' || grp === gid) && c.wholes.get(h) === f.length", "if ((!grp || grp === gid) && c.wholes.get(h) === f.length", 'anyrow'));
  ok(ogp.ownStays === 0, `CONTROL (every row of no group judged whole): the person's own message is hidden — the precision leg goes RED (${ogp.ownStays})`, ogp);
  ok(os3.bootSync >= 1, `CONTROL (a boot reads the set on the loop): the start does a synchronous log read (${os3.bootSync})`, os3);
  }
  // R2 (the cure's reader): a cleared group whose log cannot be read at a boot is named PARTIAL and never cached — asked
  // again, never handed over as a «whole» set
  {
    const d6 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-part-'));
    const st0 = createChannelStore({ dir: path.join(d6, 'channels') });
    // asyncReads = the asks' reads (originalsOfAsync: row B-5ab4 unit 2c — the store's walk for the set; the release read the whole log, limit 1e7); a boot's unread warm-up (B-b17f) reads each
    // group's log async too, a window of LOG_READ records — counted apart (warmReads), never in the asks' count
    let failAsync = false, asyncReads = 0, warmReads = 0;
    const st6 = new Proxy(st0, { get: (t, k) => (k === 'readTailAsync' ? async (...a) => { if (a[2] && Number(a[2].limit) >= 1e7) asyncReads++; else warmReads++; if (failAsync) throw Object.assign(new Error('an unreadable log (stand-in)'), { code: 'EIO' }); return t.readTailAsync(...a); }  : k === 'findRecordsAsync' ? async (...a) => { asyncReads++; if (failAsync) throw Object.assign(new Error('an unreadable log (stand-in)'), { code: 'EIO' }); return t.findRecordsAsync(...a); } : t[k]) });   // row B-5ab4 unit 2c: the asks' walk
    let t6 = 2e12;
    const mk6 = () => require(path.join(REPO, GE_REL)).create({ store: st6, deliver: null, broadcast() { }, now: () => (t6 += 60000), roster: () => ROSTER, groupSetting: () => 'none', log: quiet });
    const ge6 = mk6();
    const g6 = (await ge6.create({ by: G.OWNER, name: 'part', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
    const p6 = (await ge6.post({ group: g6, from: ME, text: 'the hollowfern words' })).message;
    await ge6.clearMessages({ group: g6, ids: [p6.vendorId], by: G.OWNER });
    const ge7 = mk6();                       // a boot: its cache is empty
    asyncReads = 0;                          // row B-5ab4 unit 2c: the clear's own lookup is a walk off the loop too — the asks are counted from here
    failAsync = true; const r1 = await ge7.clearedCopiesAsync();
    failAsync = false; const r2 = await ge7.clearedCopiesAsync();
    ok(r1.partial.includes(g6) && !r1.groups[g6] && r2.partial.length === 0 && r2.groups[g6] && r2.groups[g6].keys.length === 1 && asyncReads === 2,
      `a group whose log could not be read is named partial, not cached, and read again at the next ask (${asyncReads} async reads by the asks; the boot warm-up's ${warmReads} apart)`, { r1, r2, warmReads });
    st0.close();
  }
  // CURE 2 (lens two's shoulds, each a few lines): a Rebuild's drop forgets the last build — a worker started again
  // mid-walk brings none back, so the line keeps «Indexing…»; a walk whose closing call failed still ends «building» —
  // an open window stops asking every 3 s; a whole hand-over gives a later partial set its ten tries again. RED controls.
  {
    const lbScene = async (workerFile = null) => {
      const d7 = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-lb-'));
      const mk = () => SI.create({ dataDir: d7, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) });
      const a = mk(); a.start(); await a.call('noteBuild', { at: 1790000000000 }); await a.call('drop', {}); await a.close({ final: true });
      const b = mk(); b.start(); await b.call('status', {}); const lb = b.stats().lastBuild; await b.close({ final: true });
      return lb;
    };
    const lb = await lbScene();
    ok(lb === null, `a Rebuild's drop forgets the last build: a worker started again before the walk ended says «Indexing…» (lastBuild ${lb})`);
    const lbc = await lbScene(wmut(`db.exec("INSERT INTO art_fts (art_fts) VALUES ('delete-all')"); db.exec("DELETE FROM meta WHERE k = 'lastBuild'"); });`, `db.exec("INSERT INTO art_fts (art_fts) VALUES ('delete-all')"); });`, 'dropkeeps'));   // stale-pins: kept (the RED control puts the release's text back)
    ok(lbc === 1790000000000, `CONTROL (the drop keeps the meta): the old last build comes back — the leg goes RED (${lbc})`);
    const wthrow = wmut('function sweepArtifacts() {', "function sweepArtifacts() { throw new Error('a closing call that fails (stand-in)');", 'sweepfails');
    const walkScene = async (O) => {
      const x8 = O.create({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gs-walk-')), homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, workerFile: wthrow });
      x8.start(); await x8.call('status', {}); await x8.backfill();
      const out = { lastBuild: x8.stats().lastBuild, running: x8.stats().backfill.running }; await x8.close({ final: true });
      return out;
    };
    const wk = await walkScene(SI);
    ok(!!wk.lastBuild && wk.running === false, `a walk whose closing call failed (sweepArtifacts throws) still ends «building» — the line and the window's re-ask stop (lastBuild ${wk.lastBuild})`, wk);
    const WALK_END = "      try { await call('sweepArtifacts', {}); } catch { }\n      if (gen === buildGen && st !== 'closed' && st !== 'disabled') {";
    const wkc = await walkScene(MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, WALK_END), "      try { await call('sweepArtifacts', {}); await call('noteBuild', { at: now() }); lastBuildAt = now(); } catch { }\n      if (false) {", "src/server/search-index.js"), 'walkend'));
    ok(wkc.lastBuild === null, `CONTROL (one try around the closing calls, as before): the failed sweep leaves the index «building» for good — the leg goes RED (${wkc.lastBuild})`, wkc);
    const retryScene = async (O) => {
      let asks = 0, gaveUp, wholeSeen, guard;
      const done = new Promise((r) => { gaveUp = r; }), third = new Promise((r) => { wholeSeen = r; });
      const log9 = { log() { }, error() { }, warn(m) { if (String(m).includes('still partial after 10 tries')) gaveUp(); } };
      const x9 = O.create({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gs-retry-')), homeDir: home, log: log9, exitHook: false, bootDelayMs: 1e9, clearedRetryMs: 1,
        clearedCopiesAll: async () => { asks++; if (asks === 3) { wholeSeen(); return { groups: {}, partial: [] }; } return { groups: {}, partial: ['g-unread'] }; } });
      x9.start(); await Promise.race([third, new Promise((r) => { guard = setTimeout(r, 5000); })]); clearTimeout(guard);
      // the third answer's hand-over REACHES the worker before the restart, by two of the worker's own replies (FIFO), never a sleep:
      // `third` fires when the ask is made — its delivery (addCleared) is posted in the microtasks after it, so the first reply lets
      // it be posted and the second, queued behind it, comes only after the worker answered it. A delivery the closing worker
      // never answered spent a try and ran a second retry chain on the same counter (the hosted fast job's try 1: 12 / 11 asks).
      await x9.call('status', {}); await x9.call('status', {});
      await x9.close();          // a worker started again in the same process (an idle exit) hands the set over again
      x9.start();
      await Promise.race([done, new Promise((r) => { guard = setTimeout(r, 5000); })]); clearTimeout(guard);
      const n = asks; await x9.close({ final: true });
      return n;
    };
    const ra = await retryScene(SI);
    ok(ra === 14, `a whole hand-over (and a new worker's start, B-4543) gives a later partial set its ten tries again: 2 partial + the whole, then 1 + 10 tries after a worker restart (${ra} asks)`);
    const rac = await retryScene(MUT.load('src/server/search-index.js', anchored(editAnchor(O2, pin(O2, 'if (partial.length) retryCleared(mine); else clearedRetries = 0;'), 'if (partial.length) retryCleared(mine);', "src/server/search-index.js"), 'const mine = worker; clearedRetries = 0; clearedPartial = true;', 'const mine = worker; clearedPartial = true;', 'B-4543 no reset at the start either'), 'noreset'));
    ok(rac === 12, `CONTROL (the counter never reset — neither by a whole hand-over nor by a new worker's start): the partial set after the restart gets only the tries left over — the leg goes RED (${rac} asks)`);
    // the cure's second reader: a Rebuild pressed DURING a walk — that walk ends without «built» (the drop removed what it had
    // walked) and a fresh walk follows it; a walk broken off by the final close builds nothing either
    const genScene = async (O, { closeMid = false } = {}) => {
      let release = null, lists = 0, atSecond = 'not asked', rebuilt, guard, aWalked = null;
      const walked = new Promise((r) => { rebuilt = r; });   // the Rebuild's own walk says so at its end (its log line)
      const x = O.create({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gs-gen-')), homeDir: home, exitHook: false, bootDelayMs: 1e9,
        log: { log(m) { const a = /backfill \(tick\): (\d+) of (\d+)/.exec(String(m)); if (a) aWalked = `${a[1]}/${a[2]}`; if (String(m).includes('backfill (rebuild)')) rebuilt(); }, warn() { }, error() { } },
        listConversations: async () => { lists++; if (lists === 1) { await new Promise((r) => { release = r; }); return ['gw-1', 'gw-2', 'gw-3'].map((sid) => ({ sid, backend: 'claude', cwd: '/w/gw' })); } if (lists === 2) atSecond = x.stats().lastBuild; return []; } });
      x.start(); await x.call('status', {});
      const first = x.backfill();           // a walk in flight: its list is still being read
      if (closeMid) await x.close({ final: true }); else await x.rebuild();
      release(); await first;
      for (let i = 0; i < 50 && !closeMid && lists < 2; i++) await new Promise((r) => setImmediate(r));   // a walk that follows starts at once
      if (lists >= 2) { await Promise.race([walked, new Promise((r) => { guard = setTimeout(r, 5000); })]); clearTimeout(guard); }
      const out = { lists, atSecond, end: x.stats().lastBuild, aWalked };
      if (!closeMid) await x.close({ final: true });
      return out;
    };
    const gn = await genScene(SI);
    ok(gn.lists === 2 && gn.atSecond === null && !!gn.end, `a Rebuild during a walk: that walk ends without «built» and a fresh walk follows it — only that one sets the last build (${gn.lists} walks, ${gn.atSecond} between them)`, gn);
    ok(gn.aWalked === '0/3', `cure 3: the walk a Rebuild overtook stops at once — it reads none of its 3 conversations into the fresh index (${gn.aWalked})`, gn);
    const gns = await genScene(MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, "if (st === 'closed' || st === 'disabled' || gen !== buildGen) break;"), "if (st === 'closed' || st === 'disabled') break;", "src/server/search-index.js"), 'nostop'));   // stale-pins: kept (the RED control puts the parent's loop back; its anchor checked once)
    ok(gns.aWalked === '3/3', `CONTROL (the overtaken walk goes on): it reads all 3 conversations — the leg goes RED (${gns.aWalked})`, gns);
    const gnc = await genScene(MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, "if (gen === buildGen && st !== 'closed' && st !== 'disabled') {"), "if (st !== 'closed' && st !== 'disabled') {", "src/server/search-index.js"), 'nogen'));
    ok(gnc.atSecond !== null && gnc.atSecond !== 'not asked', `CONTROL (no build generation): the overtaken walk says «built» while the index is empty again — the leg goes RED (${gnc.atSecond})`, gnc);
    const gnf = await genScene(MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, "} finally { Promise.resolve(walking).catch(() => { }).then(() => backfill({ reason: 'rebuild' })).catch(() => { }); }"), "} finally { backfill({ reason: 'rebuild' }).catch(() => { }); }", "src/server/search-index.js"), 'nochain'));
    ok(gnf.lists === 1 && !gnf.end, `CONTROL (no fresh walk after the one in flight): the Rebuild walks nothing — the leg goes RED (${gnf.lists} walk)`, gnf);
    const cl = await genScene(SI, { closeMid: true });
    ok(cl.end === null, `a walk broken off by the final close builds nothing (${cl.end})`, cl);
    const clc = await genScene(MUT.load('src/server/search-index.js', editAnchor(O2, pin(O2, "if (gen === buildGen && st !== 'closed' && st !== 'disabled') {"), "if (gen === buildGen) {", "src/server/search-index.js"), 'noclosed'), { closeMid: true });
    ok(clc.end !== null, `CONTROL (no state guard): the broken-off walk says «built» — the leg goes RED (${clc.end})`, clc);
  }
  // B-4543 — ONLY A FAILED READ SPENDS A TRY; A CHAIN BELONGS TO ITS WORKER; A SET THE WORKER LACKS IS SAID. The retry
  // timers go through the index's seam (`retryTimer`): the leg fires each one in the order it places, never a clock. A worker
  // copy logs every op it is handed and EXITS in the middle of a whole delivery while a kill file exists (once).
  {
    const killF = path.join(os.tmpdir(), `gs-kill-${process.pid}`), opLog = path.join(os.tmpdir(), `gs-ops-${process.pid}`);
    const wOps = MUT.write('src/search-index-worker.js', anchored(anchored(W2, '      if (!OPS[op]) throw', `      require('fs').appendFileSync(${JSON.stringify(opLog)}, op + ':' + String(payload && payload.whole) + '\\n');\n      if (!OPS[op]) throw`, 'B-4543 the op log'),
      'function addCleared({ groups, whole = false } = {}) {', `function addCleared({ groups, whole = false } = {}) {\n  if (whole && require('fs').existsSync(${JSON.stringify(killF)})) { require('fs').unlinkSync(${JSON.stringify(killF)}); process.exit(3); }\n  if (whole && require('fs').existsSync(${JSON.stringify(path.join(os.tmpdir(), `gs-throw-${process.pid}`))})) { require('fs').unlinkSync(${JSON.stringify(path.join(os.tmpdir(), `gs-throw-${process.pid}`))}); throw new Error('a delivery the worker refused (stand-in)'); }`, 'B-4543 the worker exits mid-delivery'), 'b4543-ops');
    const RETRY = "    retryTimer(() => { if (!worker || worker !== mine) return; Promise.resolve().then(() => clearedCopiesAll()).then((r) => (r && worker === mine ? handOver(r, mine) : null), () => (worker === mine ? retryCleared(mine) : null)).catch(() => { }); }, clearedRetryMs);";
    const LAND = "      clearedReady = all.then((r) => (worker === mine ? handOver(r, mine) : null),";
    const NO_PREMISE = mutantCopies('b4543-nopremise', REPO).load('src/server/search-index.js', anchored(O2, LAND, '      clearedReady = all.then((r) => null,', 'B-4543 the start hands nothing over'), 'b4543-nopremise');
    const NO_LAND = mutantCopies('b4543-noland', REPO).load('src/server/search-index.js', anchored(O2, LAND, '      clearedReady = all.then((r) => handOver(r, mine),', 'B-4543 the start read not bound to its worker'), 'b4543-noland');
    const NO_START_RESET = mutantCopies('b4543-nostartreset', REPO).load('src/server/search-index.js', anchored(O2, 'const mine = worker; clearedRetries = 0; clearedPartial = true;', 'const mine = worker; clearedPartial = true;', 'B-4543 no reset at the start'), 'b4543-nostartreset');
    const NO_REFUSED = mutantCopies('b4543-norefused', REPO).load('src/server/search-index.js', anchored(O2, '.catch((e) => { if (worker === mine) clearedPartial = true; throw e; });', '.catch((e) => { throw e; });', 'B-4543 a refused delivery not said'), 'b4543-norefused');
    const throwF = path.join(os.tmpdir(), `gs-throw-${process.pid}`), dirs4543 = [];
    const OLD_CHAIN = mutantCopies('b4543-old', REPO).load('src/server/search-index.js', anchored(O2, RETRY, "    retryTimer(() => { if (!worker) return; Promise.resolve().then(() => clearedCopiesAll()).then((r) => (r ? handOver(r, mine) : null)).catch(() => retryCleared(mine)); }, clearedRetryMs);", 'B-4543 the release chain'), 'b4543-old');
    const SPENDS = mutantCopies('b4543-spends', REPO).load('src/server/search-index.js', anchored(O2, RETRY, "    retryTimer(() => { if (!worker || worker !== mine) return; Promise.resolve().then(() => clearedCopiesAll()).then((r) => (r && worker === mine ? handOver(r, mine) : null)).catch(() => retryCleared(mine)); }, clearedRetryMs);", 'B-4543 a delivery spends a try'), 'b4543-spends');
    const UNBOUND = mutantCopies('b4543-unbound', REPO).load('src/server/search-index.js', anchored(O2, RETRY, "    retryTimer(() => { if (!worker) return; Promise.resolve().then(() => clearedCopiesAll()).then((r) => (r ? handOver(r, mine) : null), () => retryCleared(mine)).catch(() => { }); }, clearedRetryMs);", 'B-4543 a chain not bound to its worker'), 'b4543-unbound');
    const ops = () => { try { return fs.readFileSync(opLog, 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
    const tick = () => new Promise((r) => setImmediate(r));
    const until = async (pred, what) => { for (let k = 0; k < 250; k++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`B-4543: timeout — ${what}`); };
    const mk = (O, answers) => {
      const st = { asks: 0, timers: [] };
      const dd = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-4543-')); dirs4543.push(dd);
      st.x = O.create({ dataDir: dd, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, workerFile: wOps, clearedRetryMs: 1,
        retryTimer: (fn) => { st.timers.push(fn); return null; },
        clearedCopiesAll: async () => { const a = answers[Math.min(st.asks++, answers.length - 1)]; if (a === 'fail') throw new Error('a group log could not be read (stand-in)'); if (typeof a === 'function') return a(); return a; } });
      return st;
    };
    const PART = { groups: {}, partial: ['g-unread'] }, WHOLE = { groups: {}, partial: [] };
    // (1)+(2) A DELIVERY LOST TO AN EXITING WORKER: a partial read, its try fired, a whole read whose delivery the worker dies in;
    // then the NEXT worker starts — its first ops hand the whole set over (the premise); every timer still armed is fired after it
    const lost = async (O) => {
      fs.writeFileSync(opLog, ''); try { fs.unlinkSync(killF); } catch { }
      const st = mk(O, [PART, WHOLE, WHOLE]); const x = st.x;
      x.start(); await x.call('status', {}); await x.call('status', {});
      fs.writeFileSync(killF, '');
      st.timers.shift()();   // the partial read's try
      await until(() => x.stats().state === 'off', 'the worker exits in the middle of the whole delivery');
      await tick();
      const armedAfterLoss = st.timers.length, opsA = ops().length;
      x.start(); await x.call('status', {}); await x.call('status', {});
      const nextOps = ops().slice(opsA);
      const asksBefore = st.asks;
      for (const fn of st.timers.splice(0)) fn();
      await tick(); await x.call('status', {}); await x.call('status', {});
      const out = { armedAfterLoss, killed: !fs.existsSync(killF), nextOps, strayAsks: st.asks - asksBefore, asks: st.asks, partialAfter: x.stats().clearedPartial };
      await x.close({ final: true });
      return out;
    };
    // (3) A TIMER BORN UNDER ONE WORKER: the first read FAILS (its try armed), the worker is closed, the next starts (whole);
    // then the first worker's timer fires
    const born = async (O) => {
      fs.writeFileSync(opLog, '');
      const st = mk(O, ['fail', WHOLE, WHOLE]); const x = st.x;
      x.start(); await x.call('status', {}); await x.call('status', {});
      const armed = st.timers.length, flagAfterFail = x.stats().clearedPartial;
      await x.close(); x.start(); await x.call('status', {}); await x.call('status', {});
      const asksBefore = st.asks;
      for (const fn of st.timers.splice(0)) fn();
      await tick(); await x.call('status', {}); await x.call('status', {});
      const out = { armed, flagAfterFail, strayAsks: st.asks - asksBefore, whole: ops().filter((o) => o === 'addCleared:true').length };
      await x.close({ final: true });
      return out;
    };
    const L = await lost(SI), Lold = await lost(OLD_CHAIN), Lsp = await lost(SPENDS);
    ok(L.killed && L.nextOps[0] === 'setCleared:false' && L.nextOps.includes('addCleared:true'),
      `B-4543 THE PREMISE: the worker died in the middle of the whole delivery, and the NEXT worker's first ops hand the whole set over by themselves («${L.nextOps.join(' ')}»)`, L);
    ok(L.armedAfterLoss === 0 && L.strayAsks === 0 && L.asks === 3 && L.partialAfter === false,
      `B-4543 a delivery lost to an exiting worker SPENDS NOTHING: no try armed by it, no second chain beside the next worker's own (${L.asks} reads: partial, whole, the next worker's whole); the set is whole again`, L);
    ok(Lold.armedAfterLoss === 1 && Lold.strayAsks === 1 && Lsp.armedAfterLoss === 1,
      `B-4543 RED CONTROLS: the release's chain spends a try on the lost delivery and that try runs a SECOND chain on the next worker (${Lold.strayAsks} stray read); a chain bound to its worker but whose delivery spends a try still arms one (${Lsp.armedAfterLoss})`, { Lold, Lsp });
    // the premise's own control: a worker's first ops, as the next worker after a loss runs them
    const firstOps = async (O) => { fs.writeFileSync(opLog, ''); const st = mk(O, [WHOLE]); st.x.start(); await st.x.call('status', {}); await st.x.call('status', {}); const o = ops(); await st.x.close({ final: true }); return o; };
    const F0 = await firstOps(SI), Fnp = await firstOps(NO_PREMISE);
    ok(F0[0] === 'setCleared:false' && F0.includes('addCleared:true') && !Fnp.includes('addCleared:true'), `B-4543 RED CONTROL for the premise (a start that hands nothing over): the worker never gets the whole set («${Fnp.join(' ')}» against «${F0.join(' ')}»)`, { F0, Fnp });
    // the START's read lands after its worker is gone (closed): nothing is handed over and NO worker is started for it
    const landLate = async (O) => {
      fs.writeFileSync(opLog, '');
      let release; const held = new Promise((r) => { release = r; });
      const st = mk(O, [() => held]); const x = st.x;
      x.start(); await x.call('status', {}); await x.call('status', {});
      await x.close();
      const opsAt = ops().length;
      release(WHOLE); await tick(); await tick();
      const out = { state: x.stats().state, after: ops().slice(opsAt) };
      await x.close({ final: true });
      return out;
    };
    const LL = await landLate(SI), LLc = await landLate(NO_LAND);
    ok(LL.state === 'off' && LL.after.length === 0 && LLc.state !== 'off',
      `B-4543 the start's read landing after its worker is gone hands nothing over and starts no worker (${LL.state}, ${LL.after.length} ops); RED CONTROL (not bound to its worker): it boots a new worker for a dead one's read (${LLc.state})`, { LL, LLc });
    // the START's reset alone: ten tries spent on one worker (never a whole set), then a restart — the next worker has ten of its own
    const again = async (O) => {
      const st = mk(O, [PART]); const x = st.x;
      x.start(); await x.call('status', {}); await x.call('status', {});
      for (let k = 0; k < 12 && st.timers.length; k++) { st.timers.shift()(); await tick(); await x.call('status', {}); }
      const first = st.asks;
      await x.close(); x.start(); await x.call('status', {}); await x.call('status', {});
      for (let k = 0; k < 12 && st.timers.length; k++) { st.timers.shift()(); await tick(); await x.call('status', {}); }
      const out = { first, second: st.asks - first };
      await x.close({ final: true });
      return out;
    };
    const AG = await again(SI), AGc = await again(NO_START_RESET);
    ok(AG.first === 11 && AG.second === 11 && AGc.second === 1, `B-4543 each worker start has ten tries of its own: 1 + 10 reads, then after a restart 1 + 10 again (${AG.first} + ${AG.second}); RED CONTROL (no reset at the start): the next worker reads once and gives up (${AGc.second})`, { AG, AGc });
    // a whole delivery the LIVE worker refused: the set it holds is partial — said
    const refused = async (O) => {
      fs.writeFileSync(throwF, '');
      const st = mk(O, [WHOLE]); const x = st.x;
      x.start(); await x.call('status', {}); await x.call('status', {});
      const out = { flag: x.stats().clearedPartial, thrown: !fs.existsSync(throwF), state: x.stats().state };
      try { fs.unlinkSync(throwF); } catch { }
      await x.close({ final: true });
      return out;
    };
    const RF = await refused(SI), RFc = await refused(NO_REFUSED);
    ok(RF.thrown && RF.state === 'ready' && RF.flag === true && RFc.thrown && RFc.flag === false, `B-4543 a whole delivery the live worker refused leaves the set partial — said (${RF.flag}); RED CONTROL (the refusal not said): the answer would say nothing (${RFc.flag})`, { RF, RFc });
    const B = await born(SI), Bun = await born(UNBOUND);
    ok(B.armed === 1 && B.flagAfterFail === true && B.strayAsks === 0 && B.whole === 1 && Bun.strayAsks === 1 && Bun.whole === 2,
      `B-4543 a timer born under one worker never runs a chain on the next: the failed read's try, fired after a restart, reads nothing (${B.strayAsks}); RED CONTROL (a chain not bound to its worker): it reads again and hands the set over a second time (${Bun.strayAsks} read, ${Bun.whole} whole deliveries)`, { B, Bun });
    // (4) WHO IS TOLD: while the worker lacks part of the cleared set — a read partial or failed, through its ten tries and after
    // them — the search answer's index says `clearedPartial`, and the count line says so in plain words; a whole set clears it
    const spent = mk(SI, [PART]); const xs = spent.x;
    xs.start(); await xs.call('status', {}); await xs.call('status', {});
    for (let k = 0; k < 12 && spent.timers.length; k++) { spent.timers.shift()(); await tick(); await xs.call('status', {}); }
    const routes4 = {}; SI.mount({ get: (p0, h) => { routes4['GET ' + p0] = h; }, post: () => { } }, xs);
    const ans = await new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve(b); } }; routes4['GET /api/search']({ query: { q: 'anything' }, headers: {} }, res); });
    const SW4 = await import(pathToFileURL(path.join(REPO, 'src/lib/search-window.js')).href);
    const said = SW4.searchStatusText({ total: ans.total, took: 1, index: ans.index }), plain = SW4.searchStatusText({ total: 0, index: { state: 'ready', lastBuild: 1 } });
    const ok4 = mk(SI, [WHOLE]); ok4.x.start(); await ok4.x.call('status', {}); await ok4.x.call('status', {});
    const routes5 = {}; SI.mount({ get: (p0, h) => { routes5['GET ' + p0] = h; }, post: () => { } }, ok4.x);
    const ans5 = await new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve(b); } }; routes5['GET /api/search']({ query: { q: 'anything' }, headers: {} }, res); });
    const said5 = SW4.searchStatusText({ total: ans5.total, took: 1, index: ans5.index });
    ok(spent.asks === 11 && spent.timers.length === 0 && ans.index && ans.index.clearedPartial === true && /Some cleared messages could not be read yet — their words may still be found$/.test(said) && plain === 'No matches' && ok4.x.stats().clearedPartial === false && !('clearedPartial' in (ans5.index || {})) && !/Some cleared messages/.test(said5),
      `B-4543 WHO IS TOLD: the tries spent (${spent.asks} reads), the search answer carries clearedPartial and the count line says «${said}»; a whole set says nothing more («${plain}»)`, { asks: spent.asks, index: ans.index, said });
    await xs.close({ final: true }); await ok4.x.close({ final: true });
    for (const f of [opLog, killF, throwF]) { try { fs.unlinkSync(f); } catch { } }
    for (const d of dirs4543) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
  }
  // the wiring (channels-wiring: the ONE place the engine and the index meet) + the device words the sentence
  const CWT = read('src/server/channels-wiring.js');
  ok(/try \{ SEARCH\.noteCleared\(gid\); \}/.test(CWT) && CWT.includes('SEARCH.setClearedSource((gid, o) => groups.clearedCopies(gid, o), () => groups.clearedCopiesAsync());'), 'the channels wiring tells the index of every clear and hands it the groups engine\'s clearedCopies (+ its async twin for a start)');
  ok(/const words = \(x\) => \(x\.includes\(CLEARED_TEXT\) \? x\.split\(CLEARED_TEXT\)\.join\(clearedText\(\)\) : x\);/.test(read('src/lib/search-window.js')), 'a snippet holding the sentence words it in the device\'s language (the marks keep their offsets)');
  // THE READERS' MUST: an answer while the index (re)builds never says «No matches» alone
  const SWm = await import(pathToFileURL(path.join(REPO, 'src/lib/search-window.js')).href);
  const line = (r) => SWm.searchStatusText(r);
  const running = line({ total: 0, index: { state: 'ready', backfill: { running: true, done: 12, total: 400 }, lastBuild: null } });
  const notYet = line({ total: 2, took: 3, index: { state: 'ready', backfill: { running: false }, lastBuild: null } });
  const notYet0 = line({ total: 0, index: { state: 'ready', backfill: { running: false }, lastBuild: null } });
  const built = line({ total: 0, index: { state: 'ready', backfill: { running: false }, lastBuild: 1790000000000 } });
  const walking = line({ total: 3, took: 4, index: { state: 'ready', backfill: { running: true, done: 1, total: 9 }, lastBuild: 1790000000000 } });
  ok(running === 'No matches · Indexing 12 of 400 conversations…' && notYet === '2 matches · 3 ms · The index starts a minute after the server' && notYet0 === 'No matches · The index starts a minute after the server' && built === 'No matches' && walking === '3 matches · 4 ms',
    `the count line says the index is building beside «No matches» / «N matches» until one build finished; a periodic walk over a whole index adds nothing («${running}» · «${notYet}» · «${notYet0}» · «${built}» · «${walking}»)`);
  ok(/status\.textContent = searchStatusText\(r\);/.test(read('src/lib/search-window.js')) && /app\.ws\.onGlobal\(onClear\)/.test(read('src/lib/search-window.js')) && /app\.ws\.offGlobal\(onClear\)/.test(read('src/lib/search-window.js')),
    'the window paints that line, and asks an open query again when a group message is cleared anywhere (listener removed with the window)');
  // CURE 2 (the skeptic's should on R3 + the cure's second reader): the SAME query asked again — the 3 s re-ask while the
  // index builds, a clear, the window's door, all through run → paint — keeps the person's place: the selected hit by its
  // key, an opened «+N more», a kept hit re-ranked past the fold (its group opens); a «+N more» click keeps the selection
  // on its row; every «Files» group is its own; an error answer forgets the place; a new query starts afresh.
  // FUNCTIONAL over the real openSearchWindow on a small DOM, each piece with a RED control.
  {
    class N {
      constructor(tag) {
        this.tagName = tag; this.children = []; this.parent = null; this.className = ''; this._t = ''; this.attrs = {};
        const me = this;
        this.classList = { has: (c) => me.className.split(/\s+/).includes(c), add(c) { if (!this.has(c)) me.className = (me.className + ' ' + c).trim(); },
          remove(c) { me.className = me.className.split(/\s+/).filter((x) => x && x !== c).join(' '); }, toggle(c, on) { if (on ?? !this.has(c)) this.add(c); else this.remove(c); }, contains(c) { return this.has(c); } };
      }
      get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
      set textContent(v) { for (const c of this.children) c.parent = null; this.children = []; this._t = String(v); }
      get isConnected() { let n = this; while (n.parent) n = n.parent; return !!n._root; }
      static of(n) { const k = typeof n === 'string' ? Object.assign(new N('#text'), { _t: n }) : n; if (k.parent) { k.parent.children.splice(k.parent.children.indexOf(k), 1); k.parent = null; } return k; }
      append(...ns) { for (const n of ns) { const k = N.of(n); k.parent = this; this.children.push(k); } }
      appendChild(n) { this.append(n); return n; }
      replaceChildren(...ns) { for (const c of this.children) c.parent = null; this.children = []; this._t = ''; this.append(...ns); }
      replaceWith(...ns) { const p = this.parent; if (!p) return; const ks = ns.map((n) => N.of(n)); p.children.splice(p.children.indexOf(this), 1, ...ks); for (const k of ks) k.parent = p; this.parent = null; }
      querySelectorAll(sel) { const c = sel.slice(1), out = []; const walk = (n) => { for (const k of n.children) { if (k.classList.has(c)) out.push(k); walk(k); } }; walk(this); return out; }
      setAttribute(k, v) { this.attrs[k] = v; } scrollIntoView() { } focus() { }
    }
    const drive = async (SWx, answerOf, q, steps) => {
      const doc0 = globalThis.document, fetch0 = globalThis.fetch, asked = [];
      globalThis.document = { createElement: (t) => new N(t), addEventListener() { }, removeEventListener() { } };
      globalThis.fetch = async (u) => { asked.push(u); const a = answerOf(asked.length, new URL(u, 'http://x').searchParams.get('q')); return { ok: a.ok !== false, json: async () => { if (a.thrown) throw new SyntaxError('not JSON (stand-in)'); return a; } }; };
      const win = { id: 'sw-1', content: Object.assign(new N('div'), { _root: true }), _listenerCtl: new AbortController(), _openSpec: {} };
      const opened = [];
      const app = { wm: { windows: new Map(), createWindow: () => win, revealWindow() { }, closeWindow() { } }, ws: { onGlobal() { }, offGlobal() { } }, sidebar: null, sessions: new Map(), viewSession: (sid) => opened.push(sid) };
      const painted = async (n) => { for (let i = 0; i < 50 && asked.length < n; i++) await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); };
      try {
        SWx.openSearchWindow(app, { q }); await painted(1);
        const [box, , status, list] = win.content.children[0].children;
        const hits = () => list.querySelectorAll('.search-hit');
        const h = { list, status, hits, opened, key: (e) => box.onkeydown({ key: e, preventDefault() { } }), act: () => hits().findIndex((r) => r.classList.has('active')),
          more: (i) => list.children[i].querySelectorAll('.search-more')[0].onclick(), ask: async (nq) => { const n = asked.length + 1; win._searchSet(nq); await painted(n); } };
        return await steps(h);
      } finally { win._listenerCtl.abort(); globalThis.document = doc0; globalThis.fetch = fetch0; }
    };
    const building = { state: 'ready', backfill: { running: true, done: 1, total: 9 }, lastBuild: null };
    const msgs = (sid, ids) => ids.map((u) => ({ kind: 'message', sid, host: '', uuid: u, role: 'user', ts: 0, snippet: { text: `the ${u} words`, ranges: [] } }));
    const ans = (hits) => ({ total: hits.length, took: 1, hits, index: building });
    const scenes = {
      place: [(n, q) => ans(msgs('sw-conv', [0, 1, 2, 3, 4, 5].map((i) => `${q}-${i}`))), 'quartz', async (h) => {
        h.more(0); for (let i = 0; i < 4; i++) h.key('ArrowDown');
        const o = { before: h.act(), keyBefore: h.hits()[3]._key };
        await h.ask('quartz');
        Object.assign(o, { rows: h.hits().length, more: h.list.querySelectorAll('.search-more').length, after: h.act(), keyAfter: h.hits()[Math.max(0, h.act())]._key, actives: h.hits().filter((r) => r.classList.has('active')).length });
        h.key('ArrowDown'); o.next = h.act();
        await h.ask('basalt');
        return Object.assign(o, { freshRows: h.hits().length, freshMore: h.list.querySelectorAll('.search-more').length, freshAct: h.act() });
      }],
      afterMore: [() => ans([...msgs('sw-a', ['a0', 'a1', 'a2', 'a3', 'a4']), ...msgs('sw-b', ['b0', 'b1', 'b2'])]), 'quartz', async (h) => {
        for (let i = 0; i < 5; i++) h.key('ArrowDown');           // B's second hit
        const want = h.hits()[4]._key; h.more(0);                 // then A's «+2 more»
        const o = { want, afterClick: h.act() }; h.key('ArrowDown'); o.next = h.hits()[h.act()]._key; h.key('ArrowUp');
        await h.ask('quartz');
        return Object.assign(o, { kept: h.hits()[Math.max(0, h.act())]._key, act: h.act() });
      }],
      fold: [(n) => ans(msgs('sw-conv', n === 1 ? ['f0', 'f1', 'f2', 'f3', 'f4'] : ['f0', 'f2', 'f3', 'f4', 'f1'])), 'quartz', async (h) => {
        h.key('ArrowDown'); h.key('ArrowDown');                   // f1, then re-ranked fifth
        const want = h.hits()[1]._key; await h.ask('quartz');
        return { want, rows: h.hits().length, kept: h.act() >= 0 ? h.hits()[h.act()]._key : null };
      }],
      files: [() => ans(['sa', 'sb'].flatMap((sid) => [0, 1, 2, 3, 4].map((i) => ({ kind: 'artifact', sessionId: sid, host: '', path: `/w/${sid}/f${i}.md`, snippet: { text: 'x', ranges: [] } })))), 'quartz', async (h) => {
        h.more(0); await h.ask('quartz');
        const g = h.list.children;
        return { groups: g.length, a: g[0] ? g[0].querySelectorAll('.search-hit').length : 0, b: g[1] ? g[1].querySelectorAll('.search-hit').length : 0, bMore: g[1] ? g[1].querySelectorAll('.search-more').length : 0 };
      }],
      error: [(n, q) => (n === 2 ? { ok: false, error: 'the index did not answer (stand-in)' } : ans(msgs('sw-conv', [0, 1, 2, 3, 4, 5].map((i) => `${q}-${i}`)))), 'quartz', async (h) => {
        h.more(0); for (let i = 0; i < 4; i++) h.key('ArrowDown');
        await h.ask('quartz'); const said = h.status.textContent;
        await h.ask('quartz');
        return { said, act: h.act(), more: h.list.querySelectorAll('.search-more').length };
      }],
      reading: [(n, q) => (n === 2 ? { ok: false, reason: 'reading', error: 'the raw words (stand-in)' } : ans(msgs('sw-conv', [`${q}-0`]))), 'quartz', async (h) => { await h.ask('quartz'); return { said: h.status.textContent, rows: h.hits().length }; }],
      gone: [(n) => ans((n === 1 ? ['g0', 'g1', 'g2', 'g3', 'g4', 'g5'] : ['g0', 'g1', 'g2', 'g4', 'g5']).map((sid) => msgs(sid, [sid + '-u'])[0])), 'quartz', async (h) => {
        for (let i = 0; i < 4; i++) h.key('ArrowDown');            // the fourth hit (g3) chosen
        await h.ask('quartz');                                       // the re-ask: g3 is no longer in the answer
        const o = { act: h.act() }; h.key('Enter'); Object.assign(o, { afterLost: h.opened.slice(), said: h.status.textContent });
        h.key('ArrowDown'); h.key('Enter'); o.afterArrow = h.opened.slice();   // the person picks again
        await h.ask('basalt'); h.key('Enter'); o.fresh = h.opened.slice();      // nobody chose: Enter takes the top hit
        return o;
      }],
      thrown: [(n, q) => (n === 2 ? { thrown: true } : ans(msgs('sw-conv', [0, 1, 2, 3, 4, 5].map((i) => `${q}-${i}`)))), 'quartz', async (h) => {
        h.more(0); for (let i = 0; i < 4; i++) h.key('ArrowDown');
        await h.ask('quartz'); const said = h.status.textContent;
        await h.ask('quartz');
        return { said, act: h.act(), more: h.list.querySelectorAll('.search-more').length };
      }],
    };
    const run5 = async (SWx, name) => drive(SWx, ...scenes[name]);
    const pl = await run5(SWm, 'place');
    ok(pl.before === 3 && pl.rows === 6 && pl.more === 0 && pl.after === 3 && pl.keyAfter === pl.keyBefore && pl.actives === 1 && pl.next === 4,
      `the same query asked again keeps the person's place: the fourth hit stays selected (by its key) and the opened «+3 more» stays open; the next key moves on from it (${pl.after} → ${pl.next})`, pl);
    ok(pl.freshRows === 3 && pl.freshMore === 1 && pl.freshAct === -1, 'a new query starts afresh: nothing selected, the group folded to three hits', pl);
    const am = await run5(SWm, 'afterMore');
    ok(am.afterClick === 6 && am.kept === am.want && am.next === '|m|sw-b|b2', `a «+N more» click keeps the selection on its row (B's second hit, now the seventh) — the keys and the re-ask follow it (${am.afterClick})`, am);
    const fo = await run5(SWm, 'fold');
    ok(fo.rows === 5 && fo.kept === fo.want, 'a kept hit the answer re-ranked past the fold opens its group and stays selected', fo);
    const fi = await run5(SWm, 'files');
    ok(fi.groups === 2 && fi.a === 5 && fi.b === 3 && fi.bMore === 1, `every «Files» group is its own: the opened one stays open, the other stays folded and drawn (${fi.groups} groups, ${fi.a} + ${fi.b} hits)`, fi);
    const er = await run5(SWm, 'error');
    ok(er.said === 'the index did not answer (stand-in)' && er.act === -1 && er.more === 1, 'an error answer forgets the place: the next answer to the same query starts afresh (no old hit for Enter)', er);
    const rd = await run5(SWm, 'reading'), BUSY = "t('The search index is reading a long conversation. Try again in a moment.')";
    ok(rd.said === 'The search index is reading a long conversation. Try again in a moment.' && rd.rows === 0, 'a search that waited its time out behind a long conversation says so in the window, in the person\'s own language, never «nothing found»', rd);
    const th = await run5(SWm, 'thrown');
    ok(th.said === 'Search failed' && th.act === -1 && th.more === 1, 'an answer that is not JSON (a proxy\'s page) forgets the place too', th);
    // the RED controls: each piece put back as it was (the copy's registrations cut — the real module holds them)
    const SWsrc = read('src/lib/search-window.js');
    const REG = "\nregisterWindowType({ type: 'search'";
    const copy = async (from, to, tag) => { const src = editAnchor(SWsrc, pin(SWsrc, from), to, "src/lib/search-window.js"); return import(pathToFileURL(MUT.write('src/lib/search-window.js', src.slice(0, src.indexOf(pin(src, REG))) + '\n', tag, { esm: true })).href); };
    const plc = await run5(await copy('const same = !!q && q === painted; painted = q;', 'const same = false; painted = q;', 'nokeep'), 'place');
    ok(plc.after === -1 && plc.more === 1 && plc.next === 0, `CONTROL (no keep): the re-ask drops the selection and folds the group — Enter would open the first hit — the leg goes RED (${plc.after}, ${plc.more})`, plc);
    const amc = await run5(await copy('const cur = rows[sel]; more.replaceWith(...hits.slice(3).map(addHit)); rows = [...list.querySelectorAll(\'.search-hit\')]; sel = cur ? rows.indexOf(cur) : -1;', 'more.replaceWith(...hits.slice(3).map(addHit)); rows = [...list.querySelectorAll(\'.search-hit\')];', 'staleclick'), 'afterMore');
    ok(amc.kept !== amc.want, `CONTROL (the click keeps a stale index): the re-ask moves the selection to A's fifth hit — the leg goes RED (${amc.kept})`, amc);
    const foc = await run5(await copy('(open.has(gk) || (!!keep && hits.slice(3).some((h) => hitKey(h) === keep)))', 'open.has(gk)', 'nofold'), 'fold');
    ok(foc.kept === null && foc.rows === 3, 'CONTROL (a kept hit past the fold is dropped): nothing stays selected — the leg goes RED', foc);
    const fic = await run5(await copy("const gk = (first.kind === 'artifact' ? 'files|' : 'm|') + gkey;", "const gk = (first.host || '') + '|' + (first.kind === 'artifact' ? 'files' : first.sid);", 'filesone'), 'files');   // stale-pins: kept (the RED control puts the release's text back)
    ok(!(fic.groups === 2 && fic.a === 5 && fic.b === 3), `CONTROL (one key for every «Files» group): the repaint draws them as one node — the leg goes RED (${fic.groups} groups, ${fic.a} + ${fic.b})`, fic);
    const erc = await run5(await copy("if (!res.ok) { list.textContent = ''; rows = []; sel = -1; painted = ''; status.textContent", "if (!res.ok) { list.textContent = ''; status.textContent", 'errkeeps'), 'error');   // stale-pins: kept (the RED control puts the release's text back)
    ok(erc.act !== -1, `CONTROL (the error keeps the old place): the old selection comes back after the error — the leg goes RED (${erc.act})`, erc);
    const rdc = await run5(await copy(`r.reason === 'reading' ? ${BUSY} : `, '', 'nowhysaid'), 'reading');
    ok(rdc.said === 'the raw words (stand-in)', `CONTROL (the reason not read): the hub's raw words stand there — the leg goes RED (${rdc.said})`, rdc);
    const go = await run5(SWm, 'gone');
    ok(go.act === -1 && go.afterLost.length === 0 && go.said === 'The selected hit is no longer in the results — pick another' && go.afterArrow.join() === 'g0' && go.fresh.join() === 'g0,g0',
      `cure 3 (the coordinator's (1)): the selected hit gone from the re-ask leaves the place LOST — Enter opens nothing and says so; an arrow key picks again; a person who never chose keeps Enter on the top hit (${JSON.stringify(go)})`, go);
    const goc = await run5(await copy("if (lost) { status.textContent = t('The selected hit is no longer in the results — pick another'); return; } ", "", 'enterfalls'), 'gone');
    ok(goc.afterLost.join() === 'g0', `CONTROL (Enter falls to the first row): another conversation than the one chosen opens — the leg goes RED (${goc.afterLost.join()})`, goc);
    const thc = await run5(await copy("if (e.name !== 'AbortError') { rows = []; sel = -1; painted = ''; status.textContent = t('Search failed'); } }", "if (e.name !== 'AbortError') status.textContent = t('Search failed'); }", 'thrownkeeps'), 'thrown');   // stale-pins: kept (the RED control puts the release's text back)
    ok(thc.act !== -1, `CONTROL (a thrown answer keeps the old place): the old selection comes back — the leg goes RED (${thc.act})`, thc);
  }
  // §10b row B-5ab4 unit 2c's cure (主开发 r6878): a cleared message whose ORIGINAL lies past the bounded read stays cleared in the search
  {
    const SMALLCS = MUT.load('src/channel-store.js', anchored(read('src/channel-store.js'), 'const FIND_SYNC_BYTES = 64 * 1024 * 1024;', 'const FIND_SYNC_BYTES = 2 * 1024 * 1024;', 'a bounded read of 2 MiB'), 'small-bound-2c');
    const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
    const PLANT = 'the cobaltwhisper memo: plans for the vault and more words';
    const boundScene = async (GEmod) => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-bound-'));
      const store = SMALLCS.createChannelStore({ dir: path.join(d, 'channels'), log: quiet });
      let t = 2e12;
      const mkGE = () => (GEmod || require(path.join(REPO, GE_REL))).create({ store, deliver: null, broadcast() { }, now: () => (t += 60000), roster: () => ROSTER, groupSetting: () => 'none', onCleared: (gid) => SI.noteCleared(gid), log: quiet });
      let ge = mkGE();
      const wire = () => SI.setClearedSource((gid, o) => ge.clearedCopies(gid, o), () => ge.clearedCopiesAsync());
      wire();
      const gid = (await ge.create({ by: G.OWNER, name: 'long', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
      const old = (await ge.post({ group: gid, from: ME, text: PLANT })).message;
      // the long log: 7 000 records (≈ 3 MB) stored after the planted one — the planted record lies past the bounded read
      const fill = Array.from({ length: 7000 }, (_, i) => makeRecord({ adapterId: 'groups', convId: gid, vendorId: `gf-${i}`, at: Number(old.at) + 1000 + i * 1000, author: { id: ME, name: 'me', isSelf: false, isBot: false }, text: `filler ${i} ${'f'.repeat(380)}`, mentions: [], raw: { kind: 'message' } }));
      for (let i = 0; i < fill.length; i += 1000) await store.appendRecords('groups', gid, fill.slice(i, i + 1000));
      await ge.clearMessages({ group: gid, ids: [old.vendorId], by: G.OWNER });   // the clear's own walk is whole: the clear lands
      // A HUB START: a fresh engine (its cache empty); a judge's read (the synchronous copies) leaves the set PARTIAL and starts the refill
      ge = mkGE(); wire();
      const pre = ge.clearedCopies(gid)[gid] || {};
      const x = SI.use(SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20 })); x.start();
      const partialAtStart = x.stats().clearedPartial;
      // a live conversation that carries the cleared message's card (its key <group>:<instant>, its words) — indexed after the start
      const s = { backend: 'claude', backendSessionId: sidNew(), host: '', _normEpoch: 1, _historyLoaded: true, _normalizer: N.createMessageManager('claude', 'w-bound') };
      N.feedPeerCard(s, { fromName: 'me', text: PLANT, group: { id: gid, at: old.at, name: 'long' } });
      SI.noteLive(s); await new Promise((rr) => setTimeout(rr, 60)); await x.call('status', {});
      for (let i = 0; i < 400 && (ge.clearedCopies(gid)[gid] || {}).partial; i++) await new Promise((rr) => setTimeout(rr, 10));   // the refill lands
      await new Promise((rr) => setTimeout(rr, 60)); await x.call('status', {});
      const hits = (await x.search({ q: 'cobaltwhisper', scope: 'chats', limit: 20 })).hits;
      const out = { prePartial: !!pre.partial, partialAtStart, hits: hits.length, partialAfter: !!x.stats().clearedPartial };
      await x.close({ final: true }); store.close(); SI.setClearedSource(null);
      return out;
    };
    const b = await boundScene(null);
    ok(b.prePartial && b.partialAtStart === true && b.hits === 0 && b.partialAfter === false,
      `§10b r6878: a cleared message whose original lies past the bounded read (a 3 MB group log, the read bound 2 MiB) — a judge left the set partial before the worker started; the worker said «may be partial» until the WHOLE set landed, and a card of it indexed after the start is NOT found (${b.hits})`, JSON.stringify(b));
    const GSRC = read(GE_REL);
    const TIP2C = MUT.load(GE_REL, anchored(anchored(GSRC, "      if (c && c.partial && needleRefills.has(id)) { try { await needleRefills.get(id); } catch { } c = heldNeedles.get(id); }\n      if (!needlesFresh(c, vids) || c.partial) {\n", "      if (!needlesFresh(c, vids)) {\n", 'the start as 2c first lined it'), "        try { onCleared(gid, []); } catch (e) {", "        try { (() => { })(gid, []); } catch (e) {", 'a landing that tells no one'), 'tip-2c');
    const br = await boundScene(TIP2C);
    ok(br.prePartial && br.hits >= 1, `RED CONTROL (2c as first lined: the partial cache handed as whole, the refill's landing told no one): the cleared words are found (${br.hits}) — the leg above is red on it`, JSON.stringify(br));
  }
  // §10c the chain's last commit (主开发 r7024, P4): THE INDEX's OWN PARTIAL MARK (the notice road) — a group a clear's notice hands AS
  // PARTIAL is said («a cleared word may be found», stats clearedPartial) until its whole set lands; red: the notice that ignores the mark
  {
    const pmScene = async (SIm) => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-pm-'));
      let partialNow = true;
      SIm.setClearedSource(() => ({ G1: { keys: ['G1:1'], witnesses: [], wholes: [], ...(partialNow ? { partial: true } : {}) } }), () => Promise.resolve({ groups: {}, partial: [] }));
      const x = SIm.use(SIm.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20 })); x.start();
      await x.search({ q: 'nothing', scope: 'chats', limit: 1 });   // the start's whole set landed (a search waits for it)
      const a0 = !!x.stats().clearedPartial;
      SIm.noteCleared('G1'); await x.call('status', {});
      const a1 = !!x.stats().clearedPartial;
      partialNow = false; SIm.noteCleared('G1'); await x.call('status', {});
      const a2 = !!x.stats().clearedPartial;
      await x.close({ final: true }); SIm.setClearedSource(null);
      return [a0, a1, a2];
    };
    const pm = await pmScene(SI);
    ok(JSON.stringify(pm) === '[false,true,false]', `§10c r7024: the index's own partial mark — a clear's notice that hands a group AS PARTIAL makes a search say a cleared word may be found; its whole set landing lifts it (${JSON.stringify(pm)})`);
    const NOMARK = MUT.load('src/server/search-index.js', anchored(read('src/server/search-index.js'), "    if (g && g.partial) partialGroups.add(String(gid)); else partialGroups.delete(String(gid));", "    void g;   // RED: the mark ignored", 'a notice that ignores the partial mark'), 'notice-ignores-mark');
    const pr = await pmScene(NOMARK);
    ok(pr[1] === false, `RED CONTROL: a notice that ignores the partial mark says nothing (${JSON.stringify(pr)}) — the leg above is red on it`);
  }
}
console.log('§11 who wrote a hit (B-19bd): a user row the person never typed carries the person-row verdict');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const AN = require(path.join(REPO, 'src/assistant-note.js'));
  const proj = path.join(home, '.claude/projects/-w-who'); fs.mkdirSync(proj, { recursive: true });
  const WS = '0f5e1a00-0000-4000-8000-00000000d0a1';
  const peer = 'Another Claude session sent a message:\n#### Group "ops" (g-0a0b0c0d) — 1 new since your last report\n- [11-17T22:50Z] Ada: the saffronwick plan is ready\nReply: vibespace-msg send g-0a0b0c0d "..."\n\nThis came from another Claude session — not typed by your user.';
  const recs = [
    { type: 'user', uuid: 'w-typed', sessionId: WS, timestamp: new Date(2e12).toISOString(), promptSource: 'sdk', message: { role: 'user', content: 'my own saffronwick question' } },
    { type: 'user', uuid: 'w-peer', sessionId: WS, timestamp: new Date(2e12 + 1000).toISOString(), isMeta: true, origin: { kind: 'peer', from: 'unknown' }, message: { role: 'user', content: peer } },
    { type: 'user', uuid: 'w-compact', sessionId: WS, timestamp: new Date(2e12 + 2000).toISOString(), isCompactSummary: true, message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context. saffronwick notes follow.' } },
  ];
  fs.writeFileSync(path.join(proj, WS + '.jsonl'), recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const run = async (workerFile = null) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-who-'));
    const x = SI.use(SI.create({ dataDir: d, homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 20, ...(workerFile ? { workerFile } : {}) })); x.start();
    await x.call('indexConversation', { sid: WS, backend: 'claude', cwd: '/w/who' });
    // LIVE: a peer card the ladder fed (no group) and a background-task wake
    const s = { backend: 'claude', backendSessionId: '0f5e1a00-0000-4000-8000-00000000d0a2', host: '', _normEpoch: 1, _historyLoaded: true, _normalizer: N.createMessageManager('claude', 'w-who') };
    s._normalizer.injectPeerCard({ fromName: 'Ada', text: 'saffronwick from a peer', kind: 'peer' });
    s._normalizer.processLive({ type: 'user', uuid: 'w-task', origin: { kind: 'task-notification' }, message: { role: 'user', content: '<task-notification>saffronwick done</task-notification>' } });
    SI.noteLive(s); await new Promise((r) => setTimeout(r, 40)); await x.call('status', {});
    const hits = (await x.search({ q: 'saffronwick', scope: 'chats', limit: 50 })).hits.filter((h) => h.role === 'user');
    await x.close({ final: true });
    const by = (re) => hits.find((h) => re.test(h.snippet.text));
    return { n: hits.length, typed: by(/my own/), peer: by(/plan is ready/), compact: by(/ran out of context/), live: by(/from a peer/), task: by(/done/) };
  };
  const o = await run();
  ok(o.n === 5 && o.typed && !o.typed.other && o.peer && o.peer.other === 'peer' && o.compact && o.compact.other === 'compact', `the backfill: a typed row has no «other»; a peer delivery says peer, a compaction summary compact (${o.n} user hits)`, o);
  ok(o.live && o.live.other === (AN.personRow({ role: 'user', originKind: 'peer-message', peerVia: 'peer', peerFrom: 'Ada', content: [{ type: 'text', text: 'saffronwick from a peer' }] }).why) && o.task && o.task.other === 'notification', 'the live door: the verdict judged on the WHOLE card (the index gets only its text) — a live peer card, a background-task wake', o);
  const W3 = read('src/search-index-worker.js');
  const NO = "    const r = S.insMsg.run(sid, host || '', backend || null, mid, Number(m.ts) || 0, m.role, body, grp, whoOf(m));";
  ok(W3.split(NO).length === 2, 'the control\'s anchor is in the worker once');
  const oc = await run(MUT.write('src/search-index-worker.js', editAnchor(W3, NO, NO.replace('whoOf(m)', 'null'), "src/search-index-worker.js"), 'nowho'));
  ok(oc.peer && !oc.peer.other && oc.live && !oc.live.other, 'CONTROL (the verdict not stored): every user hit is drawn as the person\'s again — the leg goes RED', oc);
  // B-9a2e (the search road, bound 4): the backfill HANDED the conversation's rows labels VibeSpace's continue as VibeSpace's
  {
    const SP = require(path.join(REPO, 'src/sent-provenance.js'));
    const CONT = 'You can continue now. Continue the task you were working on when the usage limit was reached; do not repeat work that is already complete.';
    const AS = '0f5e1a00-0000-4000-8000-00000000d0b1', at0 = 2e12 + 7000;
    const pa = path.join(home, '.claude/projects/-w-ar'); fs.mkdirSync(pa, { recursive: true });
    fs.writeFileSync(path.join(pa, AS + '.jsonl'), JSON.stringify({ type: 'user', uuid: 'ar-1', sessionId: AS, timestamp: new Date(at0 + 20000).toISOString(), promptSource: 'sdk', message: { role: 'user', content: CONT } }) + '\n');
    const label = async (sent, workerFile = null) => {
      const x = SI.create({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gs-ar-')), homeDir: home, log: quiet, exitHook: false, bootDelayMs: 1e9, ...(workerFile ? { workerFile } : {}) }); x.start();
      await x.call('indexConversation', { sid: AS, backend: 'claude', cwd: '/w/ar', sent });
      const h = (await x.search({ q: 'usage limit', scope: 'chats' })).hits.find((y) => y.sid === AS);
      await x.close({ final: true });
      return h ? (h.other || 'person') : 'none';
    };
    const withRows = await label([SP.rowOf(CONT, 'auto-resume', at0)]), noRows = await label(null);
    ok(withRows === 'auto-resume' && noRows === 'person', `the search backfill, handed the conversation's rows, labels the continue as VibeSpace's (${withRows}); without them as the person's (${noRows})`, { withRows, noRows });
    // the patched-copy control (主开发's «as if a must»): the backfill without the conversation's rows ⇒ the leg goes RED
    const WS = read('src/search-index-worker.js'), HAND = 'await SP.withRows(Array.isArray(sent) ? sent : [], () =>';
    if (WS.split(HAND).length !== 2) ok(false, `the control's anchor is in the worker once: ${HAND}`);
    const blind = await label([SP.rowOf(CONT, 'auto-resume', at0)], MUT.write('src/search-index-worker.js', editAnchor(WS, HAND, 'await SP.withRows([], () =>', "src/search-index-worker.js"), 'norows'));
    ok(blind === 'person', `CONTROL (the backfill without the conversation's rows): the continue reads as the person's — the leg goes RED (${blind})`);
  }
  const SWT = read('src/lib/search-window.js');
  ok(/const hitWho = \(h\) => \(h\.role === 'user' \? \(h\.other \? otherWord\(h\.other, t\) : t\('You'\)\) : t\('Agent'\)\);/.test(SWT) && SWT.includes('${fmtTime(h.ts)} · ${hitWho(h)}'), 'the search window labels a hit by it: You only for the person\'s own words');
}
}
await ix.close({ final: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
