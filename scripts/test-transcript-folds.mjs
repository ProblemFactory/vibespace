#!/usr/bin/env node
// test-transcript-folds.mjs — E3 «THE WORKER's FOLDS, MADE FIT» (lane lg-store-writes; 主开发 r7082 / r7106; memo-3 §3 E3 and the second
// skeptic's findings 1–6). Every scene is a made-up transcript written at run time in this run's scratch HOME (never a real one); every
// bound handed small through a seam (src/transcript-folds.js _setForTest; codex.js _setPageForTest: a page's chunk, long bound and a
// PLACED hold — each read of a chunk waits a fixed time inside the worker, so a pass's length is placed, never made by load); each red
// planted in a copy (or the release's own readers, frozen under scripts/fixtures with their digest) and judged on its witness. No real
// CLI, no billed turn.
//   F1 THE INDEX (the release's table; paged; extended = rebuilt)        F2 IDENTITY (a replaced file, a changed head, a shrink, a cut line)
//   F3 THE TURNS (the release's scan; an append reads its bytes alone)    F4 THE SIGNATURE (new rows: the candidate lines alone, judged again)
//   F5 THE CUTS (the rows' own facts, by raw needles)                     F6 THE LONG LINE (r7106 (C): its road, kept by line; the code word)
//   F10 LEAST RECENTLY USED (law 2)   F11 THE BOUND (law 5)   F12 THE DEVICE ROAD (law 4)   F13 THE OLDER AGENT
//   F14 «fold_more» REACHES NO CALLER (r7106 (1))   F15 A SHORT READ IS NEVER TAKEN FOR THE WHOLE (r7299 (1))   F16 THE CURE ROUND (r7410)
//   F17 THE ID COLUMN (E4, lane lg-rewind; 主开发 r8146 / r8154: a uuid's own lines, every candidate verified by its top-level uuid)
//   F18 THE LINES A MOMENT STANDS BEFORE (momentsAt, the older pages' own cards; 主开发 r16001 / r16333): paged and not, one answer
//   The real pool's legs (F7 the honest long pass, F8 the hung page, F9 the shown read, F10's
//   one worker a file) are scripts/test-transcript-folds-pools.mjs (heavy: worker threads and placed holds, seconds each)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HOME = scratch('transcript-folds');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the readers load
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c === true) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 900)); } };
const J = (x) => JSON.stringify(x);
const KiB = 1024;
const tick = () => new Promise((r) => setImmediate(r));

const FOLDS_PATH = path.join(REPO, 'src/transcript-folds.js'), CX_PATH = path.join(REPO, 'src/adapters/codex.js');
const FOLDS = require(FOLDS_PATH), C = require(CX_PATH), TW = require(path.join(REPO, 'src/transcript-worker.js'));
const SF = require(path.join(REPO, 'src/safe-fs.js')), SP = require(path.join(REPO, 'src/sent-provenance.js'));
const FOLDS_SRC = fs.readFileSync(FOLDS_PATH, 'utf8'), CX_SRC = fs.readFileSync(CX_PATH, 'utf8');
const loadAt = (file, src) => { const mod = { exports: {} }; new Function('require', 'module', 'exports', '__filename', '__dirname', src)(createRequire(file), mod, mod.exports, file, path.dirname(file)); return mod.exports; };
// a copy of the reader over a COPY of the folds module (its red planted there): the copy's `require('../transcript-folds.js')` reads it
const codexOver = (foldsSrc, cxSrc = CX_SRC) => { globalThis.__foldsCopy = loadAt(FOLDS_PATH, foldsSrc); return loadAt(CX_PATH, anchored(cxSrc, "const FOLDS = require('../transcript-folds.js');", 'const FOLDS = globalThis.__foldsCopy;', 'the reader over a copy of the folds')); };
// the heavy twin's pools (test-transcript-folds-pools) are built as the reader builds its own: THAT PIN is here (moved from the heavy
// suite, 主开发 r9089 (8): a source pin never in a heavy suite) — the fold ops by their file's lane, the convert op in its own (E4)
ok(CX_SRC.includes("laneFor: (op, p) => (op === 'convert' ? 'convert' : op === 'search' ? 'search' : FOLDS.FOLD_OPS.has(op) ? FOLDS.laneOf(p && p.fp) : null),")
   && CX_SRC.includes('laneOpts: { fold: FOLD_LANE, fold2: FOLD_LANE, history: {') && CX_SRC.includes("const FOLD_LANE = { hungMs: 0 };"),
  'the reader builds its pool as the heavy twin builds its own: the fold ops by their file\'s lane (the convert op in its own, E5\'s search op in its own), the two fold lanes\' options');
// an in-process stand-in pool that runs a reader copy's own ops as transcript-worker.js runs them (its page included)
const runnerOf = (X, { inPlace = false, foldLine = null, seen = [] } = {}) => ({ inPlace, seen, call: async (op, payload) => {
  seen.push({ op, line: payload && payload.line });
  const run = (p) => {
    if (op === 'gapInfo') return { result: X.jsonlGapInfo(p.fp) };
    if (op === 'lineRange') return { result: X.readJsonlLineRange(p.fp, p.startLine, p.endLine) };
    if (op === 'userTurns') return { result: X.scanJsonlUserTurns(p.fp, p.backend, p.sent || null) };
    if (op === 'folds') return { result: X.transcriptFolds(p.fp, p.backend, p.q || {}, p.sent || null) };
    if (op === 'foldLine') return { result: foldLine ? foldLine(p) : X.foldLineJudged(p) };
    throw new Error('the stand-in runs no ' + op);
  };
  return (payload && payload.page && !payload.__paged ? X.pagedOp(payload, run) : run(payload)).result;
} });

// THE RELEASE's OWN TWO READERS (2.369.427), FROZEN in the tree (主开发 r7410 REQUIRED): their bytes pinned HERE by their digest — a
// suite's reading never depends on how deep a clone is; a reference changed or unread is a RED (never a skip)
const RELF = require(path.join(REPO, 'scripts/fixtures/release-427-transcript-readers.cjs'));
const RELEASE_READERS_SHA256 = '924ba4b4b6912296a51fc0a6500dbe305dc591886500184cafb21b198f4991fa';
ok(RELF.digestOf(RELF.SOURCE) === RELEASE_READERS_SHA256 && RELF.SOURCE_SHA256 === RELEASE_READERS_SHA256, `the release's two readers, frozen under scripts/fixtures (from ${RELF.RELEASE.slice(0, 9)}), read whole: their bytes are the pinned digest`);
const R = RELF.load();
const sameIdx = (a, b) => !!a && !!b && a.totalLines === b.totalLines && a.size === b.size && a.offsets.length === b.offsets.length && Array.from(a.offsets).every((v, i) => v === b.offsets[i]);

// ── the made-up transcripts ──
const SID = 'folds-made-up-0001', T0 = Date.UTC(2026, 10, 30, 8);
const iso = (ms) => new Date(T0 + ms).toISOString(), uid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const CONT = 'You can continue now. Continue the task you were working on when the usage limit was reached; do not repeat work that is already complete.';
function claudeText(from, n, { picture = -1, pictureBytes = 0, bigResult = -1, bigBytes = 0 } = {}) {
  const out = [];
  for (let i = from; i < from + n; i++) {
    const content = i === picture ? [{ type: 'text', text: `look at this picture ${i}` }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBO'.repeat(Math.ceil(pictureBytes / 4)) } }]
      : i % 23 === 7 ? CONT : `step ${i}: run the checks again — ünïcödé ✓ 中文 ${'·'.repeat(i % 9)}`;
    out.push({ parentUuid: i ? uid(i * 10 - 1) : null, isSidechain: false, type: 'user', promptSource: 'sdk', message: { role: 'user', content }, uuid: uid(i * 10), timestamp: iso(i * 10000), sessionId: SID });
    out.push({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${i}`, name: 'Bash', input: { command: 'ls -la' } }] }, uuid: uid(i * 10 + 1), timestamp: iso(i * 10000 + 1) });
    out.push({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${i}`, type: 'tool_result', content: (i === bigResult ? 'r'.repeat(bigBytes) : 'x'.repeat(200 + (i % 7) * 300)) + ' "role":"user" in the text' }] }, uuid: uid(i * 10 + 2), timestamp: iso(i * 10000 + 2) });
    out.push({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: `done ${i}` }] }, uuid: uid(i * 10 + 3), timestamp: iso(i * 10000 + 3) });
    if (i % 13 === 5) out.push({ type: 'last-prompt', rewound: true, cutUuid: uid((i - 1) * 10), leafUuid: uid(i * 10 + 3), explicit: false });
    if (i % 13 === 6) out.push({ type: 'last-prompt', explicit: true, leafUuid: uid(i * 10 + 3) });
    if (i % 17 === 3) out.push({ type: 'system', subtype: 'compact_boundary', uuid: uid(i * 10 + 4), timestamp: iso(i * 10000 + 4), compactMetadata: { trigger: 'auto', preTokens: 1000 } });
    if (i % 19 === 4) out.push({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${i}`, type: 'tool_result', content: [{ type: 'last-prompt', note: 'a nested decoy' }] }] }, uuid: uid(i * 10 + 5) });
  }
  return out.map((o) => JSON.stringify(o)).join('\n') + '\n';
}
function codexText(from, n) {
  const out = from ? [] : [{ timestamp: iso(0), type: 'session_meta', payload: { id: SID, timestamp: iso(0), cwd: '/srv/folds', originator: 'codex_cli_rs', cli_version: '0.153.0' } }];
  for (let i = from; i < from + n; i++) {
    out.push({ timestamp: iso(i * 1000), type: 'turn_context', payload: { turn_id: 't' + i, cwd: '/srv/folds', model: 'gpt-5-codex' } });
    out.push({ timestamp: iso(i * 1000), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `step ${i}: run the checks again` }] } });
    out.push({ timestamp: iso(i * 1000), type: 'event_msg', payload: { type: 'user_message', message: `step ${i}: run the checks again`, kind: 'plain' } });
    out.push({ timestamp: iso(i * 1000 + 1), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `done ${i} ${'.'.repeat(i % 50)}` }] } });
    if (i % 11 === 9) out.push({ timestamp: iso(i * 1000 + 2), type: 'event_msg', payload: { type: 'thread_rolled_back', num_turns: 1 } });
  }
  return out.map((o) => JSON.stringify(o)).join('\n') + '\n';
}
const DIR = path.join(HOME, 'folds');
fs.mkdirSync(DIR, { recursive: true });
let nfile = 0;
const fileOf = (text, name = `f${++nfile}.jsonl`) => { const p = path.join(DIR, name); fs.writeFileSync(p, text); return p; };
const inLane = (lane, tag) => { for (let k = 0; ; k++) { const p = path.join(DIR, `${tag}-${k}.jsonl`); if (FOLDS.laneOf(p) === lane) return p; } };
FOLDS._setForTest({ chunk: 16 * KiB });   // this thread's folds read in 16 KiB chunks (a pass of a few hundred KiB is many reads)

// ── F1 THE INDEX ──
console.log('F1 the line index');
{
  const fp = fileOf(claudeText(0, 300));
  const st = FOLDS.create(), mine = st.index(fp);
  ok(sameIdx(mine, R.getJsonlLineIndex(fp)), `F1 the index equals the release's getJsonlLineIndex on a made-up claude transcript (${mine.totalLines} lines, ${mine.size} bytes; a Float64Array view of exactly totalLines: ${mine.offsets instanceof Float64Array && mine.offsets.length === mine.totalLines})`);
  const st2 = FOLDS.create(); let pages = 0, out = null;
  for (let guard = 0; guard < 10000; guard++) { const r = FOLDS.paged(st2, { page: { bytes: 16 * KiB, ms: 60000 } }, () => ({ result: st2.index(fp) })).result; if (r && r.__foldMore) { pages++; continue; } out = r; break; }
  ok(pages >= Math.floor(mine.size / (16 * KiB)) - 1 && sameIdx(out, mine), `F1 PAGED: ${pages} answers «more» (one 16 KiB chunk a page, the cursor kept), then the same table`);
  let same = true, read = 0, appended = 0;
  for (let k = 0; k < 5; k++) {
    const add = claudeText(300 + k * 20, 20); appended += Buffer.byteLength(add);
    const b0 = st.stats.bytesRead; fs.appendFileSync(fp, add); const e = st.index(fp); read += st.stats.bytesRead - b0;
    same = same && sameIdx(e, FOLDS.create().index(fp)) && sameIdx(e, R.getJsonlLineIndex(fp));
  }
  ok(same && st.stats.extends === 5 && st.stats.rebuilt === 0 && read === appended, `F1 five appends: each EXTENDED (${read} bytes read for ${appended} appended) and equal to a rebuild and to the release`);
  const M = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'push(s, s.size); s.scanTo = s.size;', 's.scanTo = s.size;', 'an extend that drops the first appended line'));
  const sm = M.create(); sm.index(fp); fs.appendFileSync(fp, claudeText(400, 3));
  ok(!sameIdx(sm.index(fp), FOLDS.create().index(fp)), 'F1 RED CONTROL — an extend that drops an append\'s first line answers a table unlike a rebuild');
}

// ── F2 IDENTITY ──
console.log('F2 the identity');
{
  const st = FOLDS.create();
  // (a) a file REPLACED (renamed over it: a new inode), longer, its first 4 KiB the same and a newline at the old end
  const pad = (n) => JSON.stringify({ type: 'filler', pad: 'p'.repeat(Math.max(0, n - 31)) }).padEnd(n - 1, ' ') + '\n';
  const t0 = claudeText(0, 60), b0 = Buffer.byteLength(t0), head = claudeText(0, 4);
  let mid = claudeText(900, 30); while (Buffer.byteLength(head + mid) > b0 - 200) mid = mid.slice(0, mid.lastIndexOf('\n', mid.length - 2) + 1);
  const t1 = head + mid + pad(b0 - Buffer.byteLength(head + mid)) + claudeText(950, 10);
  const fp = fileOf(t0, 'replaced.jsonl');
  st.index(fp); const rel0 = R.getJsonlLineIndex(fp);
  const tmp = fp + '.new'; fs.writeFileSync(tmp, t1); fs.renameSync(tmp, fp);
  const premise = Buffer.from(t1)[b0 - 1] === 0x0a && Buffer.byteLength(t1) > b0 && t1.slice(0, 4096) === t0.slice(0, 4096);
  const want = FOLDS.create().index(fp), got = st.index(fp);
  ok(premise && sameIdx(got, want) && st.stats.rebuilt === 1 && st.stats.extends === 0, `F2 a file REPLACED by a rename (a new inode, the same first 4 KiB, a newline at the old end, longer) is indexed again (premise ${premise})`);
  ok(!sameIdx(R.getJsonlLineIndex(fp), want) && rel0.totalLines > 0, "F2 RED (the release's own rule: size, mtime and the old end's newline): it EXTENDED over the replaced file — its table is not the file's");
  const M = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '  function sameFile(s, st, fd) {\n', '  function sameFile(s, st, fd) { return true;\n', 'the release\'s rule: no identity'));
  const fq = fileOf(t0, 'replaced-red.jsonl'), sm = M.create(); sm.index(fq); fs.writeFileSync(fq + '.new', t1); fs.renameSync(fq + '.new', fq);
  ok(!sameIdx(sm.index(fq), FOLDS.create().index(fq)), 'F2 RED CONTROL — without the identity (the release\'s rule) the replaced file is extended: a wrong table');
  // (b) rewritten IN PLACE (the same inode) with another head; (c) shrunk; (d) appended to a cut last line
  const fi = fileOf(t0, 'inplace.jsonl'); st.index(fi);
  const other = '{"type":"summary","summary":"another head"}\n' + t1.slice(45); fs.writeFileSync(fi, other);
  const ok1 = sameIdx(st.index(fi), FOLDS.create().index(fi));
  fs.writeFileSync(fi, claudeText(0, 10)); const ok2 = sameIdx(st.index(fi), FOLDS.create().index(fi));
  fs.appendFileSync(fi, '{"type":"assistant","message":{"role":"assistant","content":"a cut lin'); st.index(fi); fs.appendFileSync(fi, 'e"}}\n' + claudeText(70, 3));
  const ok3 = sameIdx(st.index(fi), FOLDS.create().index(fi));
  ok(ok1 && ok2 && ok3 && st.stats.rebuilt >= 4, `F2 rewritten in place with another head, shrunk, appended to a cut last line: each indexed again (${st.stats.rebuilt} rebuilt in all)`);
}

// ── F3 THE TURNS ──
console.log('F3 the turn fold');
{
  const fc = fileOf(claudeText(0, 120)), fx = fileOf(codexText(0, 150));
  const mc = C.scanJsonlUserTurns(fc, 'claude'), mx = C.scanJsonlUserTurns(fx, 'codex');
  ok(J(mc) === J(R.scanJsonlUserTurns(fc, 'claude')) && J(mx) === J(R.scanJsonlUserTurns(fx, 'codex')) && mc.length === 120 && mx.length === 150, `F3 the turns equal the release's scan — claude ${mc.length}, codex ${mx.length}`);
  const S = C._foldsForTest(); let same = true, mineRead = 0, relRead = 0, appended = 0;
  const realRead = fs.readSync;
  for (let k = 0; k < 4; k++) {
    const add = claudeText(120 + k * 10, 10); appended += Buffer.byteLength(add); fs.appendFileSync(fc, add);
    const b0 = S.stats.bytesRead; const m = C.scanJsonlUserTurns(fc, 'claude'); mineRead += S.stats.bytesRead - b0;
    { let got = 0; fs.readSync = function (...a) { const n = realRead.apply(fs, a); got += n; return n; }; try { same = same && J(m) === J(R.scanJsonlUserTurns(fc, 'claude')); } finally { fs.readSync = realRead; } relRead += got; }
  }
  ok(same && mineRead <= 2 * appended, `F3 four appends: the fold read ${mineRead} bytes for ${appended} appended (the index and the walk, the appended bytes alone); the release read ${relRead} (the whole file each time) — its answers equal`);
  const X = codexOver(anchored(FOLDS_SRC, "if (!t || t.backend !== backend || t.needle !== needle || t.also !== also) t = s.turns =", 'if (true) t = s.turns =', 'a fold scanned again at every change'));
  const fr = fileOf(claudeText(0, 120)); X.scanJsonlUserTurns(fr, 'claude'); const XS = X._foldsForTest(), xb = XS.stats.bytesRead; fs.appendFileSync(fr, claudeText(120, 10)); X.scanJsonlUserTurns(fr, 'claude');
  ok(XS.stats.bytesRead - xb > fs.statSync(fr).size, `F3 RED CONTROL — a turn fold scanned again at every change reads the whole file for one append (${XS.stats.bytesRead - xb} bytes)`);
}

// ── F4 THE SIGNATURE ──
console.log('F4 the rows\' signature');
{
  const fp = fileOf(claudeText(0, 60));
  const rows = [SP.rowOf(CONT, 'auto-resume', T0 + 7 * 10000)];
  const plain = C.scanJsonlUserTurns(fp, 'claude'), S = C._foldsForTest(), b0 = S.stats.bytesRead;
  const handed = C.scanJsonlUserTurns(fp, 'claude', rows), read = S.stats.bytesRead - b0;
  const candBytes = fs.readFileSync(fp, 'utf8').split('\n').filter((l) => l.includes('"type":"user"') && !l.includes('tool_result')).reduce((a, l) => a + Buffer.byteLength(l) + 1, 0);
  const premise = J(plain) !== J(handed) && handed.some((t) => t.other === 'auto-resume');
  ok(premise && J(plain) === J(R.scanJsonlUserTurns(fp, 'claude')) && J(handed) === J(R.scanJsonlUserTurns(fp, 'claude', rows)) && read <= candBytes, `F4 new rows: the candidate lines alone judged again (${read} bytes read, the candidates ${candBytes}); the turns equal the release's with and without them (premise: the rows change a turn — ${premise})`);
  const X = codexOver(anchored(FOLDS_SRC, '    if (t.sig !== sig) {\n', '    if (false) {\n', 'a fold that keeps the old judgment'));
  X.scanJsonlUserTurns(fp, 'claude');
  ok(J(X.scanJsonlUserTurns(fp, 'claude', rows)) === J(plain), 'F4 RED CONTROL — a fold that keeps the old judgment answers the turns without the rows');
}

// ── F5 THE CUTS ──
console.log('F5 the cuts');
{
  const fc = fileOf(claudeText(0, 80)), fx = fileOf(codexText(0, 60));
  const want = (fp) => fs.readFileSync(fp, 'utf8').split('\n').map((l, i) => { let r = null; try { r = JSON.parse(l); } catch { return null; } const f = FOLDS.cutFacts(r); return f ? { line: i, ...f } : null; }).filter(Boolean);
  const S = C._foldsForTest(), gc = S.cuts(fc), gx = S.cuts(fx);
  const kinds = new Set([...gc, ...gx].map((r) => r.kind));
  ok(J(gc) === J(want(fc)) && J(gx) === J(want(fx)) && kinds.has('last-prompt') && kinds.has('compact') && kinds.has('rollback') && gc.length > 10, `F5 the cut rows equal a parse of every line filtered to the cut kinds (claude ${gc.length}, codex ${gx.length}; kinds ${[...kinds].join(', ')}; a nested decoy never a cut)`);
  const M = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, ", '\"thread_rolled_back\"'];", '];', 'a needle dropped'));
  ok(J(M.create().cuts(fx)) !== J(want(fx)), 'F5 RED CONTROL — one needle dropped: the codex rollbacks are not found');
}

// ── F6 THE LONG LINE (r7106 (C)) ──
console.log('F6 the long line');
{
  const PG = { bytes: 1 << 20, ms: 60000, chunk: 16 * KiB, long: 64 * KiB };
  const text = claudeText(0, 40, { picture: 17, pictureBytes: 200 * KiB, bigResult: 25, bigBytes: 150 * KiB });
  const fp = fileOf(text), pictureLine = text.split('\n').findIndex((l) => l.includes('look at this picture 17'));
  const seen = [];
  C._setTranscriptPoolForTest({ calls: seen, call: async (op, payload) => { seen.push({ op, line: payload.line }); return (await TW.runOp(op, payload)).result; } });
  C._setPageForTest(PG);
  const S = C._foldsForTest(), mp0 = S.stats.maxParsed;
  const got = await C.scanJsonlUserTurnsAsync(fp, 'claude');
  const asked = seen.filter((x) => x.op === 'foldLine').map((x) => x.line);
  const turn17 = got.find((t) => t.line === pictureLine);
  ok(!!turn17 && J(got) === J(R.scanJsonlUserTurns(fp, 'claude')) && asked.includes(pictureLine) && asked.length === 2 && S.stats.maxParsed <= 64 * KiB && mp0 <= 64 * KiB,
    `F6 a person's prompt with a picture (one ${Math.round(Buffer.byteLength(text.split('\n')[pictureLine]) / KiB)} KiB line) keeps its turn: judged ONCE on the release's own road (foldLine asked for lines ${asked.join(', ')}), the fold never parsed a line past its 64 KiB bound (the longest it parsed: ${S.stats.maxParsed} bytes); the turns equal the release's`);
  seen.length = 0; fs.appendFileSync(fp, claudeText(40, 5)); const again = await C.scanJsonlUserTurnsAsync(fp, 'claude');
  ok(again.length === got.length + 5 && seen.filter((x) => x.op === 'foldLine').length === 0, 'F6 …kept by line: an append asks no long line again');
  // the reds: (i) the 8 MiB exit as first written (a long line dropped), (ii) the bound removed (the fold parses it)
  const X = codexOver(anchored(FOLDS_SRC, "if (has) { f.pend.push({ line: j, start: a, end: a + len, kind }); stats.longHanded++; }", 'if (has) { stats.longHanded++; }', 'the long line dropped'));
  X._setTranscriptPoolForTest(runnerOf(X)); X._setPageForTest(PG);
  const lost = await X.scanJsonlUserTurnsAsync(fileOf(text), 'claude');
  ok(!lost.some((t) => t.line === pictureLine) && lost.length === got.length - 1, 'F6 RED CONTROL — the long line dropped (the exit as first written): the person\'s prompt with its picture has no turn');
  const Y = codexOver(FOLDS_SRC); Y._setTranscriptPoolForTest(runnerOf(Y)); Y._setPageForTest({ ...PG, long: 1 << 30 });
  await Y.scanJsonlUserTurnsAsync(fileOf(text), 'claude');
  ok(Y._foldsForTest().stats.maxParsed > 64 * KiB, `F6 RED CONTROL — the bound removed: the fold itself parses the long line (${Y._foldsForTest().stats.maxParsed} bytes)`);
  // A LINE NO ROAD CAN JUDGE is said by its code word in the answer that reaches the map's reader
  const Z = codexOver(FOLDS_SRC); Z._setTranscriptPoolForTest(runnerOf(Z, { foldLine: (p) => ({ line: p.line, kind: p.kind, unjudged: FOLDS.UNJUDGED }) })); Z._setPageForTest(PG);
  const said = await Z.scanJsonlUserTurnsAsync(fileOf(text), 'claude');
  const route = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8');
  ok(!!said.unjudged && said.unjudged.code === 'line-unjudged' && said.unjudged.lines.includes(pictureLine) && route.includes('return res.json({ fullTurns: turns, firstTs, lastTs, ...(turns.unjudged ? { unjudged: turns.unjudged } : {}), ...gap });'),
    `F6 a line no road could judge: the map's answer carries the code word «${said.unjudged && said.unjudged.code}» with its lines (${said.unjudged && said.unjudged.lines.join(', ')}), and the route hands it to the page`);
  const W = codexOver(FOLDS_SRC, anchored(CX_SRC, 'const t = r.__turns; t.unjudged = r.unjudged; return t;', 'const t = r.__turns; return t;', 'the code word dropped'));
  W._setTranscriptPoolForTest(runnerOf(W, { foldLine: (p) => ({ line: p.line, kind: p.kind, unjudged: FOLDS.UNJUDGED }) })); W._setPageForTest(PG);
  const mute = await W.scanJsonlUserTurnsAsync(fileOf(text), 'claude');
  ok(!mute.unjudged, 'F6 RED CONTROL — the code word dropped on its way: the map\'s reader is told nothing');
  C._setTranscriptPoolForTest(null); C._setPageForTest(null);
}

// ── F11 THE BOUND (law 5) — in-process, before the pools ──
console.log('F11 the bound');
{
  const files = Array.from({ length: 12 }, (_, i) => fileOf(claudeText(0, 30 + i)));
  const one = FOLDS.create({ budget: 1 << 30 }); one.index(files[0]); const per = one.bytes();
  const st = FOLDS.create({ budget: per * 4 }); let maxBytes = 0;
  for (const f of files) { st.index(f); st.atOpEnd(); maxBytes = Math.max(maxBytes, st.bytes()); }
  ok(maxBytes <= per * 4 && st.files().length <= 4 && st.stats.evicted >= 8, `F11 the folds' counted bytes never pass the budget (${maxBytes} of ${per * 4}; ${st.files().length} files kept, ${st.stats.evicted} evicted, least recently used first)`);
  const big = fileOf(claudeText(0, 400)), tiny = FOLDS.create({ budget: 1024 });
  const e = tiny.index(big); tiny.atOpEnd();
  ok(!!e && e.totalLines > 1000 && tiny.status(big).over === true && tiny.files().length === 1, 'F11 one file whose folds alone pass the budget is kept ALONE and said (over), never refused');
  const M = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    for (const s of [...sets.values()]) { if (bytes <= limit) break; if (s === mru || held(s)) continue; drop(s); stats.evicted++; }', '    for (const s of [...sets.values()]) { if (sets.size <= 32) break; if (s === mru || held(s)) continue; drop(s); stats.evicted++; }', 'a count-bounded cache'));
  const cm = M.create({ budget: per * 4 }); let cmMax = 0; for (const f of files) { cm.index(f); cm.atOpEnd(); cmMax = Math.max(cmMax, cm.bytes()); }
  ok(cmMax > per * 4, `F11 RED CONTROL — a cache bounded by its count (32 files) keeps ${cmMax} bytes against a budget of ${per * 4}`);
  // two passes paging in turn in ONE store whose budget holds one of them: both end (a fold with a pass in progress is never evicted)
  const A = fileOf(claudeText(0, 200)), B = fileOf(claudeText(1000, 200)), pa = FOLDS.create({ budget: 1 << 30 }); pa.index(A); const perA = pa.bytes();
  const turns2 = (Mod) => {
    const sx = Mod.create({ budget: Math.floor(perA * 1.2) }), done = { A: false, B: false }; let n = 0;
    while (!(done.A && done.B) && n < 1000) for (const [k, f] of [['A', A], ['B', B]]) { if (done[k]) continue; n++; const r = Mod.paged(sx, { page: { bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB } }, () => ({ result: sx.index(f) })).result; if (!(r && r.__foldMore)) done[k] = true; }
    return { both: done.A && done.B, n };
  };
  const two = turns2(FOLDS), twoRed = turns2(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'if (s === mru || held(s)) continue;', 'if (s === mru) continue;', 'a pass in progress evicted')));
  ok(two.both && !twoRed.both, `F11 two passes paging in turn where the budget holds one: both end (${two.n} pages); RED CONTROL — a pass in progress evicted: each undoes the other (${twoRed.n} pages, never done)`);
}

// ── F10 LRU (in-process) ──
console.log('F10 least recently used');
{
  const files = Array.from({ length: 60 }, (_, i) => fileOf(claudeText(i, 8)));
  const st = FOLDS.create({ budget: 1 << 30 });
  for (const f of files) st.index(f);
  const b1 = st.stats.builds; for (const f of files) st.index(f);
  // the release's witness: the bytes its round two READS (a hit reads only the four bytes of its zst look; a rebuild reads the file)
  let relRead = 0; const sizes = files.reduce((a, f) => a + fs.statSync(f).size, 0);
  {
    for (const f of files) R.getJsonlLineIndex(f);
    const realRead = fs.readSync; fs.readSync = function (...a) { const n = realRead.apply(fs, a); relRead += n; return n; };
    try { for (const f of files) R.getJsonlLineIndex(f); } finally { fs.readSync = realRead; }
  }
  ok(st.stats.builds === b1 && b1 === 60, `F10 60 files scrolled in turn, twice: no rebuild in round two (${st.stats.builds - b1} rebuilt)`);
  ok(relRead >= sizes, `F10 RED (the release's own cache, first-in-first-out of 32): round two read ${relRead} bytes — every one of the 60 files again (${sizes} bytes in all)`);
  const lr = FOLDS.create({ budget: 1 << 30 }); lr.index(files[0]); const per = lr.bytes(), lru = FOLDS.create({ budget: per * 10 });
  for (let k = 1; k < 40; k++) { lru.index(files[0]); lru.index(files[k]); lru.atOpEnd(); }
  ok(lru.has(files[0]) && lru.stats.evicted > 20, 'F10 a file read again is the most recently used: it stays while 39 others pass through a budget of ten');
}

// ── F13 THE OLDER AGENT ──
console.log('F13 the older agent');
{
  const TS = require(path.join(REPO, 'src/transcript-service.js'));
  const asked = []; let caps = ['transcript-op'];
  const hosts = { deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: caps } }), transcriptOp: async (method) => { asked.push(method); return { base: 3, turns: [] }; } }) };
  const svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts });
  const ref = { backend: 'claude', sessionId: SID, cwd: '/srv/folds', host: 'machine-b' };
  const older = await svc.folds(ref, { kind: 'status' });
  caps = ['transcript-op', 'transcript-folds'];
  const newer = await svc.folds(ref, { kind: 'turnsIn', from: 10 });
  const ag = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  ok(older.unavailable === 'agent-older' && asked.join() === 'folds' && newer.base === 3 && ag.includes("'transcript-folds' /* E3") && ag.includes("else if (m === 'folds') result = await svc.foldsHere(ref, { q: msg.params?.q || {} });"),
    `F13 an agent whose hello lacks 'transcript-folds' is never sent the method (its answer: ${older.unavailable}); one that names it is asked once (${asked.join()}); the agent names the word and answers the method`);
  const TSX = loadAt(path.join(REPO, 'src/transcript-service.js'), anchored(fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8'), "      if (named !== 'yes') return { unavailable: named === 'older' ? 'agent-older' : 'unreachable' };\n", '', 'the word not checked'));
  asked.length = 0; caps = ['transcript-op'];
  await TSX.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts }).folds(ref, { kind: 'status' });
  ok(asked.join() === 'folds', 'F13 RED CONTROL — the word not checked: the older agent is sent the method');
  const fp = fileOf(claudeText(0, 50)), seed = C.transcriptFolds(fp, 'claude', { kind: 'turnsIn', from: 40, to: 120 });
  const all = C.scanJsonlUserTurns(fp, 'claude');
  ok(seed.base === all.filter((t) => t.line < 40).length && J(seed.turns) === J(all.filter((t) => t.line >= 40 && t.line < 120)), `F13 the seed of a range (turnsIn): its base ${seed.base} and its ${seed.turns.length} turns`);
}

// ── F12 THE DEVICE ROAD (law 4) ──
console.log('F12 the device road');
{
  const fp = fileOf(claudeText(0, 160)), size = fs.statSync(fp).size;
  C._setTranscriptPoolForTest({ inPlace: true, call: async (op, payload) => (await TW.runOp(op, payload)).result });
  C._setPageForTest({ bytes: 32 * KiB, ms: 50, chunk: 32 * KiB });
  let ticks = 0, spin = true; const t = () => { ticks++; if (spin) setImmediate(t); }; setImmediate(t);
  const got = await C.scanJsonlUserTurnsAsync(fp, 'claude'); spin = false;
  const pages = Math.floor(size / (32 * KiB));
  ok(ticks >= pages && got.length === 160 && J(got) === J(R.scanJsonlUserTurns(fp, 'claude')), `F12 in place (a device agent's own loop): the pass in pages of 32 KiB, the loop turning ${ticks} times between them (${size} bytes: at least ${pages} pages); the turns equal the release's`);
  const XD = loadAt(CX_PATH, anchored(CX_SRC, 'out = FOLDS.FOLD_OPS.has(op) ? await foldedCall(pool, op, payload, opts) : await pool.call(op, payload, opts);', 'out = await pool.call(op, payload, opts);', "the release's in-place road"));
  XD._setTranscriptPoolForTest({ inPlace: true, call: async (op, payload) => (await TW.runOp(op, payload)).result });
  const fq = fileOf(claudeText(0, 160)); let t2 = 0; spin = true; const u = () => { t2++; if (spin) setImmediate(u); }; setImmediate(u);
  await XD.scanJsonlUserTurnsAsync(fq, 'claude'); spin = false;
  ok(t2 <= 1, `F12 RED CONTROL — the release's in-place road: the whole pass in one turn of the loop (${t2} turns)`);
  C._setPageForTest(null); C._setTranscriptPoolForTest(null);
}

// ── F15 A SHORT READ IS NEVER TAKEN FOR THE WHOLE (主开发 r7299 (1)) ──
console.log('F15 a short read');
{
  // a PLACED short read: from a byte on, fs.readSync answers nothing (the file cut between its stat and its read), the leg's own files only
  const realRead = fs.readSync, cuts = new Map();
  const cutAt = (fp, at) => { cuts.set(fs.realpathSync(fp), at); };
  const fdPath = (fd) => { try { return fs.readlinkSync(`/proc/self/fd/${fd}`); } catch { return null; } };
  fs.readSync = function (fd, buf, off, len, pos) {
    const at = typeof fd === 'number' && cuts.size ? cuts.get(fdPath(fd)) : undefined;
    if (at != null && typeof pos === 'number') { if (pos >= at) return 0; if (pos + len > at) len = at - pos; }
    return realRead.call(fs, fd, buf, off, len, pos);
  };
  try {
    const fi = fileOf(claudeText(0, 60)), size = fs.statSync(fi).size; cutAt(fi, Math.floor(size / 2));
    let e1 = null, t1 = null; try { t1 = FOLDS.create().index(fi); } catch (e) { e1 = e; }
    const fw = fileOf(claudeText(0, 60)), sw = FOLDS.create(); sw.index(fw); cutAt(fw, Math.floor(fs.statSync(fw).size / 2));
    let e2 = null, t2 = null; try { t2 = sw.turns(fw, { backend: 'claude', sig: '', cand: () => true, judge: () => null }); } catch (e) { e2 = e; }
    ok(!!e1 && e1.code === FOLDS.SHORT && !t1 && !!e2 && e2.code === FOLDS.SHORT && !t2, `F15 a short read is «not read»: the index (${e1 && e1.code}) and a fold's walk (${e2 && e2.code}) throw by name — never a table or a list made of half the file`);
    { const rel = R.getJsonlLineIndex(fi), whole = (() => { cuts.delete(fs.realpathSync(fi)); return FOLDS.create().index(fi); })(); cutAt(fi, Math.floor(size / 2));
      ok(rel.totalLines < whole.totalLines, `F15 RED (the release's own index under the same placed cut): it answered a table of ${rel.totalLines} lines for a file of ${whole.totalLines} — half the file taken for the whole`); }
    // through the reader's driver: asked once more (the file changed while it was read) — answered when the second read is whole; refused
    // BY NAME when it is short again, never an empty answer
    const seen = [];
    C._setTranscriptPoolForTest({ call: async (op, payload) => { seen.push(op); const r = (await TW.runOp(op, payload)).result; return r; } });
    const fd2 = fileOf(claudeText(0, 60)); cutAt(fd2, Math.floor(fs.statSync(fd2).size / 2));
    let e3 = null, r3 = null; try { r3 = await C.readJsonlLineRangeAsync(fd2, 0, 5); } catch (e) { e3 = e; }
    const fd3 = fileOf(claudeText(0, 60)); cutAt(fd3, Math.floor(fs.statSync(fd3).size / 2));
    const once = { left: 1 }; const real2 = fs.readSync; fs.readSync = function (...a) { const r = real2.apply(fs, a); if (r === 0 && once.left > 0 && cuts.has(fdPath(a[0]))) { once.left--; cuts.delete(fdPath(a[0])); } return r; };
    let e4 = null, r4 = null; try { r4 = await C.readJsonlLineRangeAsync(fd3, 0, 5); } catch (e) { e4 = e; } finally { fs.readSync = real2; }
    ok(!r3 && !!e3 && e3.code === 'transcript_reader_restarting' && e3.readerCause === 'changed' && /changed while it was read/.test(e3.message) && !/restarting/.test(e3.message) && Array.isArray(r4) && r4.length === 5 && !e4,
      `F15 through the driver: short twice ⇒ refused by name with what happened («${e3 && e3.message}», cause ${e3 && e3.readerCause} — r7410 (5)), never an empty slab; short once ⇒ asked again and answered whole (${r4 ? r4.length : 0} records)`);
    { // r7410 (5) RED: the second short read said as the release's «restarting»
      const Y = codexOver(FOLDS_SRC, anchored(CX_SRC, "      if (e && e.code === FOLDS.SHORT) throw readerRefusedAs('the transcript changed while it was read — try again in a moment', 'changed', FOLDS.SHORT);", '      if (e && e.code === FOLDS.SHORT) e.status = 503;', 'the second short read as restarting'));
      Y._setTranscriptPoolForTest({ call: async (op, payload) => (await TW.runOp(op, payload)).result });
      const fy = fileOf(claudeText(0, 60)); cutAt(fy, Math.floor(fs.statSync(fy).size / 2));
      let ey = null; try { await Y.readJsonlLineRangeAsync(fy, 0, 5); } catch (e) { ey = e; }
      ok(!!ey && /restarting/.test(ey.message) && ey.readerCause !== 'changed', `F15 RED CONTROL — the second short read said as «the reader is restarting» (${ey && ey.message})`);
    }
    const X = codexOver(anchored(anchored(FOLDS_SRC, "if (got < L) throw short('a window of lines', a, L, got);", '', 'a short window taken for read'), "      if (got < len) throw short('a line', a, len, got);   // r7299 (1)\n", '', 'a short line taken for read'));
    const fx = fileOf(claudeText(0, 60)), XS = X._foldsForTest(); XS.index(fx); cutAt(fx, Math.floor(fs.statSync(fx).size / 2));
    let ex = null, tx = null; try { tx = X.scanJsonlUserTurns(fx, 'claude'); } catch (e) { ex = e; }
    ok(!ex && Array.isArray(tx) && tx.length < 60, `F15 RED CONTROL — a short window and a short line taken as read (the release's way): the turn fold answers ${tx ? tx.length : '?'} turns for a conversation of 60${ex ? ` (it threw ${ex.code})` : ''}`);
  } finally { fs.readSync = realRead; C._setTranscriptPoolForTest(null); }
}

// ── F14 «fold_more» REACHES NO CALLER (r7106 (1)) ──
console.log('F14 the internal word');
{
  const roots = ['src'], files = [];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|vendor/.test(p)) walk(p); } else if (p.endsWith('.js')) files.push(p); } };
  roots.forEach(walk);
  // EVERY CALLER of the readers that now page, their synchronous forms too (r7106 (1)): the synchronous forms are asked with no page (a
  // worker's op body, the folds' own op) and never answer the word; the async forms go through poolRead's driver, which takes it
  const CALLERS = {
    getJsonlLineIndex: ['src/adapters/codex.js'],            // jsonlGapInfo and readJsonlLineRange: the word passes through them untouched
    jsonlGapInfo: ['src/adapters/codex.js', 'src/transcript-worker.js'], readJsonlLineRange: ['src/adapters/codex.js', 'src/transcript-worker.js'],   // the ops' bodies (paged by runOp's head), the folds' newestBefore among them; piecedGapInfo asks it of the present file, inside that op (B-437e unit 1 B2: the word passes through it untouched)
    scanJsonlUserTurns: ['src/adapters/codex.js', 'src/transcript-worker.js'],   // transcriptFolds' turnsIn; the userTurns op's body
    transcriptFolds: ['src/transcript-worker.js'],
    jsonlGapInfoAsync: ['src/transcript-service.js'], readJsonlLineRangeAsync: ['src/server/card-lines.js', 'src/transcript-service.js'], scanJsonlUserTurnsAsync: ['src/transcript-service.js'], transcriptFoldsAsync: ['src/server/card-lines.js', 'src/server/private-rooms.js', 'src/server/read-once-file.js', 'src/transcript-service.js'],
  };
  const found = {};
  for (const name of Object.keys(CALLERS)) found[name] = files.filter((f) => new RegExp(`(?:^|[^A-Za-z0-9_$])${name}\\(`, 'm').test(fs.readFileSync(path.join(REPO, f), 'utf8').replace(new RegExp(`(?:async )?function ${name}\\(`, 'g'), ''))).sort();
  const word = files.filter((f) => f !== 'src/transcript-folds.js' && f !== 'src/adapters/codex.js' && /fold_more|__foldMore/.test(fs.readFileSync(path.join(REPO, f), 'utf8')));
  ok(J(found) === J(CALLERS) && word.length === 0, `F14 the callers of the paged readers are the rowed ones (${J(found)}); no file but the folds and the reader's driver names the internal word (${word.join(', ') || 'none'})`);
  // r7410 (6) RED: a PLANTED caller — the same census over the tree plus one made-up file that asks a paged reader and names the word
  const planted = 'src/zz-planted-caller.js', plantedText = "const r = await jsonlGapInfoAsync(fp); if (r && r.__foldMore) return null;";
  const textOf = (f) => (f === planted ? plantedText : fs.readFileSync(path.join(REPO, f), 'utf8'));
  const foundP = files.concat([planted]).filter((f) => new RegExp('(?:^|[^A-Za-z0-9_$])jsonlGapInfoAsync\\(', 'm').test(textOf(f).replace(/(?:async )?function jsonlGapInfoAsync\(/g, ''))).sort();
  const wordP = files.concat([planted]).filter((f) => f !== 'src/transcript-folds.js' && f !== 'src/adapters/codex.js' && /fold_more|__foldMore/.test(textOf(f)));
  ok(J(foundP) !== J(CALLERS.jsonlGapInfoAsync) && wordP.includes(planted), `F14 RED CONTROL — a planted caller is named by both censuses (${foundP.join(', ')}; the word: ${wordP.join(', ')})`);
}

// ── F16 THE CURE ROUND (主开发 r7410 (1)–(7)): each leg drives its scene, each red planted in a copy and judged on its witness ──
console.log('F16 the cure round (r7410)');
{
  // a PLACED cut for one file: from a byte on, fs.readSync answers nothing (the file cut between its stat and its read) — this leg's files only
  const realRead = fs.readSync;
  const fdPath = (fd) => { try { return fs.readlinkSync(`/proc/self/fd/${fd}`); } catch { return null; } };
  const withCut = (fp, at, fn) => {
    const rp = fs.realpathSync(fp);
    fs.readSync = function (fd, buf, off, len, pos) {
      if (typeof fd === 'number' && typeof pos === 'number' && fdPath(fd) === rp) { if (pos >= at) return 0; if (pos + len > at) len = at - pos; }
      return realRead.call(fs, fd, buf, off, len, pos);
    };
    try { return fn(); } finally { fs.readSync = realRead; }
  };
  const throwsOf = (fn) => { try { return { r: fn(), e: null }; } catch (e) { return { r: null, e }; } };
  const asyncOf = async (p) => { try { return { r: await p, e: null }; } catch (e) { return { r: null, e }; } };
  const PG16 = { bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB };
  const pagedIndex = (Mod, st, fp, between = null) => {
    let pages = 0, out = null;
    for (let g = 0; g < 100000; g++) { const r = Mod.paged(st, { page: PG16 }, () => ({ result: st.index(fp) })).result; if (r && r.__foldMore) { pages++; if (pages === 1 && between) between(); continue; } out = r; break; }
    return { pages, out };
  };

  // THE MUST (r7410), its fast pin: the fold lanes carry no heap cap of their own (the range of large lines read whole: the pools suite's F17)
  const foldLaneLine = (CX_SRC.match(/^const FOLD_LANE = .*$/m) || [''])[0];
  ok(foldLaneLine === 'const FOLD_LANE = { hungMs: 0 };' && CX_SRC.includes('laneOpts: { fold: FOLD_LANE, fold2: FOLD_LANE, history: {'), `F16 THE MUST: the fold lanes' own options carry no heap cap («${foldLaneLine}»): the line-range read runs there under the runtime's own limit, as on the release's general workers`);

  // (1) A FILE REWRITTEN IN PLACE, CUT OR REPLACED BETWEEN TWO PAGES OF ONE PASS: at every page the pass asks the file's identity again
  // AND that the byte before its cursor is still the newline it stopped at
  const b0 = Buffer.from(claudeText(0, 80));
  const shifted = Buffer.concat([b0.subarray(0, 4096), Buffer.from('X'), b0.subarray(4096, b0.length - 1)]);   // the same size and first 4 KiB; every later byte one place on
  const midPass = (Mod, how) => {
    const fp = fileOf(b0), st = Mod.create({ budget: 1 << 30 }), ino = fs.statSync(fp).ino;
    let at = -1, premise = false;
    const { pages, out } = pagedIndex(Mod, st, fp, () => {
      at = st.status(fp).indexed.to;
      if (how === 'rewrite') { const fd = fs.openSync(fp, 'r+'); try { fs.writeSync(fd, shifted, 0, shifted.length, 0); } finally { fs.closeSync(fd); } }
      else if (how === 'cut') fs.truncateSync(fp, Math.floor(at / 2));
      else { fs.writeFileSync(fp + '.new', shifted); fs.renameSync(fp + '.new', fp); }
      const st2 = fs.statSync(fp), now = fs.readFileSync(fp);
      premise = at > 4096 && b0[at - 1] === 0x0a && (how === 'rewrite' ? st2.ino === ino && st2.size === b0.length && now[at - 1] !== 0x0a && now.subarray(0, 4096).equals(b0.subarray(0, 4096))
        : how === 'cut' ? st2.ino === ino && st2.size < at : st2.ino !== ino);
    });
    return { pages, same: sameIdx(out, FOLDS.create().index(fp)), rebuilt: st.stats.rebuilt, premise, at };
  };
  const mp = ['rewrite', 'cut', 'replace'].map((how) => ({ how, ...midPass(FOLDS, how) }));
  ok(mp.every((x) => x.premise && x.same && x.rebuilt === 1 && x.pages >= 1), `F16 (1) between two pages of one pass: rewritten in place (the same inode, size and first 4 KiB), cut under the cursor, replaced by a rename — each pass begun again and its table the file's (${mp.map((x) => `${x.how}: cursor ${x.at}, rebuilt ${x.rebuilt}, ${x.pages} pages, premise ${x.premise}`).join('; ')})`);
  const MP = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    if (!(s.scanTo > 0) || s.tail == null) return true;\n', '    return true;\n', 'the mid-pass look without the byte before the cursor'));
  const mpRed = midPass(MP, 'rewrite');
  ok(mpRed.premise && !mpRed.same && mpRed.rebuilt === 0, `F16 (1) RED CONTROL — the identity alone between pages (no look at the byte before the cursor): the rewrite in place goes on from the old cursor and its table is not the file's (rebuilt ${mpRed.rebuilt})`);

  // (2) A VERY LONG LINE's PROBE PAGES: its needle look keeps a cursor and answers «more» at the page's end, never one page for the whole line
  const longLine = JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'a'.repeat(400 * KiB) }] }, uuid: uid(99990), timestamp: iso(5) });
  const withLong = (() => { const t = claudeText(0, 30).split('\n'); t.splice(40, 0, longLine); return t.join('\n'); })();
  const perPage = async (X) => {
    let max = 0, asks = 0; const inner = runnerOf(X);
    X._setTranscriptPoolForTest({ call: async (op, payload) => { let got = 0; fs.readSync = function (...a) { const n = realRead.apply(fs, a); got += n; return n; }; try { return await inner.call(op, payload); } finally { fs.readSync = realRead; asks++; max = Math.max(max, got); } } });
    X._setPageForTest({ bytes: 32 * KiB, ms: 60000, chunk: 16 * KiB, long: 64 * KiB });
    const fp = fileOf(withLong);
    try { return { max, asks, turns: await X.scanJsonlUserTurnsAsync(fp, 'claude'), fp, get maxNow() { return max; } }; } finally { X._setTranscriptPoolForTest(null); X._setPageForTest(null); }
  };
  const pp = await perPage(codexOver(FOLDS_SRC)), ppMax = pp.maxNow;
  ok(ppMax <= 64 * KiB && J(pp.turns) === J(R.scanJsonlUserTurns(pp.fp, 'claude')) && pp.turns.length === 30, `F16 (2) a ${Math.round(Buffer.byteLength(longLine) / KiB)} KiB line with no needle under pages of 32 KiB: the most one page read is ${ppMax} bytes (its probe paged); the turns equal the release's`);
  const ppRed = await perPage(codexOver(anchored(FOLDS_SRC, '      if (pr && p > a && pageSpent()) { pr.p = p; throw more(p, a + len); }\n', '', 'the probe in one page')));
  ok(ppRed.maxNow > 400 * KiB, `F16 (2) RED CONTROL — the probe in one page (4a7bd1078): one page read ${ppRed.maxNow} bytes, the whole long line`);
  // …and the judge of a long line on a device's own loop never runs past the device's bound (law 4: ≤ 16 MiB a turn): asked with its
  // bound, answered UNJUDGED (said) without reading the line
  const picText = claudeText(0, 12, { picture: 5, pictureBytes: 200 * KiB }), fpic = fileOf(picText), picLine = picText.split('\n').findIndex((l) => l.includes('look at this picture 5'));
  const pent = FOLDS.create().index(fpic), pa = pent.offsets[picLine], pe = pent.offsets[picLine + 1];
  let lineRead = 0; fs.readSync = function (...a) { const n = realRead.apply(fs, a); lineRead += n; return n; };
  let capped, whole; try { capped = C.foldLineJudged({ fp: fpic, backend: 'claude', line: picLine, start: pa, end: pe, kind: 'turn', maxLen: 64 * KiB }); } finally { fs.readSync = realRead; }
  whole = C.foldLineJudged({ fp: fpic, backend: 'claude', line: picLine, start: pa, end: pe, kind: 'turn' });
  const askOf = (X, inPlace) => { const asked = [], inner = runnerOf(X, { inPlace }); return { asked, pool: { inPlace, call: async (op, payload, opts) => { if (op === 'foldLine') asked.push({ maxLen: payload.maxLen, noHung: !!(opts && opts.noHung) }); return inner.call(op, payload); } } }; };
  const roadOf = async (X, inPlace) => { const a = askOf(X, inPlace); X._setTranscriptPoolForTest(a.pool); X._setPageForTest({ bytes: 1 << 20, ms: 60000, chunk: 16 * KiB, long: 64 * KiB }); try { const t = await X.scanJsonlUserTurnsAsync(fileOf(picText), 'claude'); return { asked: a.asked, t }; } finally { X._setTranscriptPoolForTest(null); X._setPageForTest(null); } };
  const dev = await roadOf(C, true), hub = await roadOf(C, false);
  ok(!!capped && capped.unjudged === FOLDS.UNJUDGED && lineRead <= 4 && !!whole && !!whole.turn && dev.asked.length === 1 && dev.asked[0].maxLen === FOLDS.DEVICE_LONG && hub.asked.length === 1 && hub.asked[0].maxLen === undefined,
    `F16 (2) the long line's judge: past its bound it answers UNJUDGED without reading the line (${lineRead} bytes read: the format's 4-byte look); in place on a device it is asked with the device's bound (${dev.asked[0] && dev.asked[0].maxLen}), on the hub's pool with none`);
  const devRed = await roadOf(codexOver(FOLDS_SRC, anchored(CX_SRC, ', ...(pool.inPlace ? { maxLen: FOLDS.DEVICE_LONG } : {})', '', "the device's bound not handed")), true);
  ok(devRed.asked.length === 1 && devRed.asked[0].maxLen === undefined, "F16 (2) RED CONTROL — the device's bound not handed: in place the judge is asked with no bound (it would parse any line on the agent's loop)");

  // (3) THE LONG LINE's JUDGE: asked so that its deadline is never written to the hung memory (noHung — the real pool's leg is in the
  // pools suite); a short read there goes through the driver (asked once more); a deadline leaves THAT line unjudged, said by the code
  // word — never the whole map refused, never an empty list
  ok(hub.asked[0].noHung === true && dev.asked[0].noHung === true, 'F16 (3) the long line\'s judge is asked with noHung on both roads');
  const deadlineErr = () => Object.assign(new Error('Storage not responding (operation timed out).'), { status: 503, safeFsTimeout: true, deadline: true });
  const shortErr = () => Object.assign(new Error('a short read of the transcript (a long line) — not read'), { code: FOLDS.SHORT });
  const judged = async (X, foldLine) => { let n = 0; X._setTranscriptPoolForTest(runnerOf(X, { foldLine: (p) => foldLine(p, n++, X) })); X._setPageForTest({ bytes: 1 << 20, ms: 60000, chunk: 16 * KiB, long: 64 * KiB }); try { const out = await asyncOf(X.scanJsonlUserTurnsAsync(fileOf(picText), 'claude')); return { ...out, n }; } finally { X._setTranscriptPoolForTest(null); X._setPageForTest(null); } };
  const relTurns = R.scanJsonlUserTurns(fpic, 'claude');
  const jd = await judged(C, () => { throw deadlineErr(); });
  const js1 = await judged(C, (p, n, X) => { if (n === 0) throw shortErr(); return X.foldLineJudged(p); });
  const js2 = await judged(C, () => { throw shortErr(); });
  ok(!jd.e && Array.isArray(jd.r) && jd.r.length === relTurns.length - 1 && !!jd.r.unjudged && jd.r.unjudged.code === FOLDS.UNJUDGED && J(jd.r.unjudged.lines) === J([picLine]),
    `F16 (3) the judge's DEADLINE: the map answers its other ${jd.r ? jd.r.length : '?'} turns and says the line by the code word (${jd.r && jd.r.unjudged && jd.r.unjudged.code}: ${jd.r && jd.r.unjudged && jd.r.unjudged.lines})`);
  ok(!js1.e && J(js1.r) === J(relTurns) && js1.n === 2 && !!js2.e && js2.e.code === 'transcript_reader_restarting' && js2.e.readerCause === 'changed' && js2.n === 2,
    `F16 (3) the judge's SHORT READ goes through the driver: once ⇒ asked again and answered whole (${js1.n} asks); twice ⇒ refused by name («${js2.e && js2.e.message}», ${js2.n} asks)`);
  const JR = codexOver(FOLDS_SRC, anchored(CX_SRC, "a = { line: L.line, kind: L.kind, unjudged: FOLDS.UNJUDGED, why: 'deadline' };", 'throw e;', "the judge's deadline thrown"));
  const jdRed = await judged(JR, () => { throw deadlineErr(); });
  ok(!!jdRed.e && !jdRed.r, `F16 (3) RED CONTROL — the judge's deadline thrown: no map at all (${jdRed.e && (jdRed.e.code || jdRed.e.message)}) — the route's empty list, or a refusal at every Retry`);
  const JO = codexOver(FOLDS_SRC, anchored(anchored(CX_SRC, '      if (Array.isArray(more.long) && more.long.length) put = await judgeLongLines(pool, payload, more.long);\n', '      var longAsk = more.long;\n', 'the judge outside the try (1/2)'),
    '    if (pool.inPlace) await new Promise((res) => setImmediate(res));   // law 4', '    if (Array.isArray(longAsk) && longAsk.length) { put = await judgeLongLines(pool, payload, longAsk); longAsk = null; }\n    if (pool.inPlace) await new Promise((res) => setImmediate(res));   // law 4', 'the judge outside the try (2/2)'));
  const jsRed = await judged(JO, (p, n, X) => { if (n === 0) throw shortErr(); return X.foldLineJudged(p); });
  ok(!!jsRed.e && jsRed.e.code === FOLDS.SHORT && jsRed.n === 1, `F16 (3) RED CONTROL — the judge outside the driver's try (4a7bd1078): its short read reaches the caller raw (${jsRed.e && jsRed.e.code}), never asked again`);
  // r7846 (c): the second short read on THIS road, given its 4a7bd1078 status — said «restarting» (the same red as F15's, on the judge's road)
  const JC = codexOver(FOLDS_SRC, anchored(CX_SRC, "      if (e && e.code === FOLDS.SHORT) throw readerRefusedAs('the transcript changed while it was read — try again in a moment', 'changed', FOLDS.SHORT);", '      if (e && e.code === FOLDS.SHORT) e.status = 503;', 'the second short read given its old status'));
  const js2Red = await judged(JC, () => { throw shortErr(); });
  ok(!!js2Red.e && /restarting/.test(js2Red.e.message) && js2Red.e.readerCause !== 'changed', `F16 r7846 (c) RED CONTROL — the judge's second short read given its old status (4a7bd1078): «${js2Red.e && js2Red.e.message}»`);
  // r7846 (a): A DEADLINE THAT ONLY PASSES THROUGH costs no turn for the fold's life — the line said unjudged in that call's answer,
  // asked ONCE more at the NEXT call (never a page of the same call); a second deadline leaves it unjudged, said
  const passing = async (X, deadlines) => {
    const fp = fileOf(picText); let n = 0, left = deadlines;
    X._setTranscriptPoolForTest(runnerOf(X, { foldLine: (p) => { n++; if (left-- > 0) throw deadlineErr(); return X.foldLineJudged(p); } }));
    X._setPageForTest({ bytes: 1 << 20, ms: 60000, chunk: 16 * KiB, long: 64 * KiB });
    try {
      const calls = [];
      for (let k = 0; k < 3; k++) { const r = await X.scanJsonlUserTurnsAsync(fp, 'claude'); calls.push({ turns: r.length, unjudged: r.unjudged ? r.unjudged.lines : null, asks: n, same: J(r) === J(relTurns) }); }
      return calls;
    } finally { X._setTranscriptPoolForTest(null); X._setPageForTest(null); }
  };
  const once = await passing(C, 1), twice = await passing(C, 2);
  ok(J(once[0].unjudged) === J([picLine]) && once[1].unjudged === null && once[1].same && once[2].same && J(once.map((x) => x.asks)) === J([1, 2, 2])
    && J(twice.map((x) => x.asks)) === J([1, 2, 2]) && J(twice[2].unjudged) === J([picLine]),
    `F16 r7846 (a) a deadline that only passes through: the first call says the line unjudged; the NEXT call asks it once more and answers its turn (asks ${once.map((x) => x.asks).join(', ')}; the turns then equal the release's); two deadlines: asked once more, then said unjudged and asked no more (asks ${twice.map((x) => x.asks).join(', ')})`);
  const onceRed = await passing(codexOver(anchored(FOLDS_SRC, " if (a.why === 'deadline' && !f.retried.has(a.line)) f.later.set(a.line, p);", '', "a deadline unjudged for the fold's life")), 1);
  ok(J(onceRed[1].unjudged) === J([picLine]) && onceRed[1].asks === 1, `F16 r7846 (a) RED CONTROL — the e7c57640b form: one passing deadline marks the line unjudged for the fold's life (the next call asks nothing: asks ${onceRed.map((x) => x.asks).join(', ')})`);

  // (4) THE DRIVER's STATED BOUND: at most FOLD_ASKS_MAX asks a call, past it refused by name
  const ASKS_MAX = Number((/const FOLD_ASKS_MAX = (\d+);/.exec(CX_SRC) || [])[1]);
  const endless = async (X, stop) => { let asks = 0; X._setTranscriptPoolForTest({ call: async () => (++asks >= stop ? [] : { __foldMore: { pos: 0, size: 1, long: null } }) }); try { const out = await asyncOf(X.readJsonlLineRangeAsync(fileOf(claudeText(0, 3)), 0, 2)); return { ...out, asks }; } finally { X._setTranscriptPoolForTest(null); } };
  const eb = await endless(C, Infinity);
  ok(ASKS_MAX === 4096 && eb.asks === ASKS_MAX && !!eb.e && eb.e.code === 'transcript_reader_restarting' && eb.e.why === 'fold-pages-bound' && eb.e.readerCause === 'busy', `F16 (4) a pass that never ends: refused by name after ${eb.asks} asks (${eb.e && eb.e.why}: «${eb.e && eb.e.message}»)`);
  const ebRed = await endless(codexOver(FOLDS_SRC, anchored(CX_SRC, "    if (n >= FOLD_ASKS_MAX) throw readerRefusedAs(", '    if (false) throw readerRefusedAs(', 'the unbounded loop')), ASKS_MAX + 1000);
  ok(!ebRed.e && ebRed.asks === ASKS_MAX + 1000, `F16 (4) RED CONTROL — the loop unbounded (4a7bd1078): it asked ${ebRed.asks} times (this leg's stand-in ended it)`);

  // (6) THE LONG LINE's TWO SHORT-READ CHECKS — its needle probe, and its judge's read
  const pre = JSON.stringify({ type: 'user', pad: 'p'.repeat(150 * KiB), message: { role: 'user', content: 'the prompt after a long field' }, uuid: uid(99991), timestamp: iso(7), sessionId: SID });
  // the long line LAST: a cut under it cuts nothing else (a red that takes the short read answers, never meets a later window's cut)
  const ltBase = claudeText(0, 20), lt = ltBase + pre + '\n', ltLine = ltBase.split('\n').length - 1;
  const probeCut = (Mod) => {
    const fp = fileOf(lt), st = Mod.create({ budget: 1 << 30 }), ent = st.index(fp), cutAt = ent.offsets[ltLine] + 146 * KiB;   // past the probe's first pages, before the needle (after the 150 KiB field)
    return withCut(fp, cutAt, () => throwsOf(() => Mod.paged(st, { page: { bytes: 1 << 20, ms: 60000, chunk: 16 * KiB, long: 32 * KiB } }, () => ({ result: st.turns(fp, { backend: 'claude', cand: () => true, judge: (r, k) => ({ line: k }) }) })).result));
  };
  const pc = probeCut(FOLDS), pcRed = probeCut(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, " if (n < want) throw short('a long line', p, want, n);", '', "the probe's short read taken")));
  ok(!!pc.e && pc.e.code === FOLDS.SHORT && !pc.r, `F16 (6) a long line's probe cut under it: «not read» (${pc.e && pc.e.code}), never «no needle»`);
  ok(!pcRed.e && !!pcRed.r && !(pcRed.r.__foldMore && (pcRed.r.__foldMore.long || []).some((x) => x.line === ltLine)), `F16 (6) RED CONTROL — the probe's short read taken: the person's prompt past the cut is never handed to its road (${pcRed.e ? `it threw ${pcRed.e.code || pcRed.e.message}` : `answered ${pcRed.r && pcRed.r.__foldMore ? 'more, without it' : 'a list without it'}`})`);
  const lent = FOLDS.create().index(fileOf(lt, 'judge-cut.jsonl')), fj = path.join(DIR, 'judge-cut.jsonl');
  const judgeCut = (X) => withCut(fj, lent.offsets[ltLine] + 146 * KiB, () => throwsOf(() => X.foldLineJudged({ fp: fj, backend: 'claude', line: ltLine, start: lent.offsets[ltLine], end: ltLine + 1 < lent.totalLines ? lent.offsets[ltLine + 1] : lent.size, kind: 'turn' })));
  const jc = judgeCut(C), jcRed = judgeCut(codexOver(FOLDS_SRC, anchored(CX_SRC, ' if (got < len) throw Object.assign(new Error(`a short read of the transcript (a long line: ${got} of ${len} bytes at ${from}) — not read`), { code: FOLDS.SHORT });', '', "the judge's short read taken")));
  ok(!!jc.e && jc.e.code === FOLDS.SHORT && !jcRed.e && !!jcRed.r && !jcRed.r.turn, `F16 (6) the judge's read cut under it: «not read» (${jc.e && jc.e.code}); RED CONTROL — its short read taken: an answer with no turn (${J(jcRed.r && { cand: jcRed.r.cand, turn: jcRed.r.turn })})`);

  // (6) THE WORKER's BOUND AT AN OP's END (law 5): its heap with the folds' bytes under the bound — the folds evicted, least recently used first
  const bf = Array.from({ length: 6 }, (_, i) => fileOf(claudeText(i * 100, 40)));
  const boundScene = (Mod, heapAt, lastGrows) => {
    let heap = 0; const st = Mod.create({ budget: 1 << 30, bound: 1 << 30, heapOf: () => heap });
    for (const f of bf.slice(0, 5)) Mod.paged(st, { page: { bytes: 1 << 30, ms: 60000 } }, () => ({ result: st.index(f) }));
    const before = st.files().length, per = st.bytes() / before;
    heap = heapAt(per);
    Mod.paged(st, { page: { bytes: 1 << 30, ms: 60000 } }, () => ({ result: st.index(lastGrows ? bf[5] : bf[0]) }));
    return { before, after: st.files().length, bytes: st.bytes(), per };
  };
  const bnd = boundScene(FOLDS, (per) => (1 << 30) - Math.floor(per * 2.5), true);
  ok(bnd.before === 5 && bnd.after <= 3 && bnd.bytes <= Math.ceil(bnd.per * 2.5), `F16 (6) the bound at an op's end: a heap that leaves room for two and a half files' folds — ${bnd.before + 1} built, ${bnd.after} kept (${bnd.bytes} counted bytes)`);
  const bndRed = boundScene(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    if (heap + bytes > bound) trim(Math.max(0, bound - heap));\n', '', 'no bound at the op end')), (per) => (1 << 30) - Math.floor(per * 2.5), true);
  ok(bndRed.after === 6, `F16 (6) RED CONTROL — no bound at an op's end: all ${bndRed.after} files' folds kept over the bound`);
  // r7410 (7): …read only after an op that GREW the folds: one large read that built none (a slab: the heap high with its own garbage)
  // throws nothing away
  const big = boundScene(FOLDS, () => 1 << 30, false), bigRed = boundScene(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'store.atOpEnd(store.bytes() > before);', 'store.atOpEnd();', 'the heap read after every op')), () => 1 << 30, false);
  ok(big.before === 5 && big.after === 5 && bigRed.after === 1, `F16 (7) a large read that built no fold, the heap at the bound: ${big.after} of 5 files' folds kept; RED CONTROL — the heap read after every op: ${bigRed.after} kept (every other file's folds thrown away)`);
  // r7410 THE MUST + law 5: with no cap the runtime collects when it chooses — a reading past the bound is taken again after ONE
  // collection, so garbage evicts nothing (measured at 2b56959fe: 56.0 MiB read beside 10.5 MiB of folds, the heavy leg (d))
  const garbageScene = (Mod) => {
    let heap = 0, collected = 0; const st = Mod.create({ budget: 1 << 30, bound: 1 << 30, heapOf: () => heap, collectOf: () => { collected++; heap = 0; } });
    for (const f of bf.slice(0, 5)) Mod.paged(st, { page: { bytes: 1 << 30, ms: 60000 } }, () => ({ result: st.index(f) }));
    heap = 1 << 30;   // the reading: garbage the runtime has not collected yet (the collection takes it away)
    Mod.paged(st, { page: { bytes: 1 << 30, ms: 60000 } }, () => ({ result: st.index(bf[5]) }));   // an op that GREW the folds
    return { kept: st.files().length, collected, said: st.status(bf[5]).heap };
  };
  const gs = garbageScene(FOLDS), gsRed = garbageScene(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    if (heap + bytes > bound && collect) { collect(); heap = Number(readHeap()) || 0; }\n', '', 'the reading judged with its garbage')));
  ok(gs.kept === 6 && gs.collected >= 1 && gs.said === 0 && gsRed.kept === 1, `F16 (7) law 5 judges the LIVE heap: a reading past the bound taken again after one collection — ${gs.kept} files' folds kept (${gs.collected} collection(s); status says ${gs.said}); RED CONTROL — the reading judged with its garbage: ${gsRed.kept} kept`);

  // (6) THE TYPED ARRAY COUNTED BY ITS CAPACITY (a doubled Float64Array holds up to twice its lines)
  const many = fileOf(claudeText(0, 1100)), cst = FOLDS.create({ budget: 1 << 30 }), cent = cst.index(many);
  const capacity = 1 << Math.ceil(Math.log2(Math.max(4096, cent.totalLines)));
  const capRed = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '(s.off ? s.off.byteLength : 0)', '(s.entry ? s.entry.offsets.length * 8 : 0)', 'the lines counted, not the capacity')).create({ budget: 1 << 30 });
  capRed.index(many);
  ok(cent.totalLines > 4096 && capacity * 8 > cent.totalLines * 8 && cst.status(many).counted >= capacity * 8 && capRed.status(many).counted < capacity * 8,
    `F16 (6) ${cent.totalLines} lines in an array of ${capacity}: counted ${cst.status(many).counted} bytes (≥ ${capacity * 8}); RED CONTROL — the lines counted: ${capRed.status(many).counted}`);

  // (6) LAW 3 and «NOTHING WRITTEN»: no pass at a start or at an attach's read; a whole road of fold asks makes no file anywhere
  const writes = []; const W = ['writeFileSync', 'writeSync', 'appendFileSync', 'mkdirSync', 'mkdtempSync', 'renameSync', 'copyFileSync', 'createWriteStream', 'rmSync', 'unlinkSync', 'truncateSync', 'symlinkSync', 'linkSync'];
  const realW = Object.fromEntries(W.map((k) => [k, fs[k]])), realOpen = fs.openSync;
  // every write door spied (the run's own stdout and stderr aside)
  const spyWrites = (fn) => { for (const k of W) fs[k] = function (...a) { if (!(k === 'writeSync' && (a[0] === 1 || a[0] === 2))) writes.push(k + ' ' + String(a[0])); return realW[k].apply(fs, a); }; fs.openSync = function (p, flags, ...rest) { if (flags != null && flags !== 'r' && flags !== fs.constants.O_RDONLY) writes.push('openSync ' + p + ' ' + flags); return realOpen.call(fs, p, flags, ...rest); }; return Promise.resolve().then(fn).finally(() => { for (const k of W) fs[k] = realW[k]; fs.openSync = realOpen; }); };
  const law3 = async (X) => {
    writes.length = 0;
    const fa = fileOf(claudeText(0, 50)), listed = fs.readdirSync(DIR).sort();
    const atLoad = X._foldsForTest().files().length;
    let afterAttach = -1;
    await spyWrites(async () => {
      X.readJsonlTail(fa, null, {});   // an attach's read (the hub's tail)
      afterAttach = X._foldsForTest().files().length;
      X._setTranscriptPoolForTest(runnerOf(X)); X._setPageForTest({ bytes: 32 * KiB, ms: 60000, chunk: 16 * KiB, long: 64 * KiB });
      try { await X.jsonlGapInfoAsync(fa); await X.readJsonlLineRangeAsync(fa, 0, 40); await X.scanJsonlUserTurnsAsync(fa, 'claude'); await X.transcriptFoldsAsync(fa, 'claude', { kind: 'cutsIn', from: 0 }); }
      finally { X._setTranscriptPoolForTest(null); X._setPageForTest(null); }
    });
    return { atLoad, afterAttach, writes: writes.slice(), sameDir: J(fs.readdirSync(DIR).sort()) === J(listed) };
  };
  const l3 = await law3(codexOver(FOLDS_SRC));
  ok(l3.atLoad === 0 && l3.afterAttach === 0 && l3.writes.length === 0 && l3.sameDir, `F16 (6) law 3: no fold at the module's load (${l3.atLoad}) nor after an attach's tail read (${l3.afterAttach}); a whole road of fold asks wrote nothing (${l3.writes.length} writes; the folder unchanged: ${l3.sameDir})`);
  const l3Red = await law3(codexOver(anchored(FOLDS_SRC, '      s.entry = { mtimeMs: st.mtimeMs, size: st.size, offsets: s.off.subarray(0, n), totalLines: n };\n', "      s.entry = { mtimeMs: st.mtimeMs, size: st.size, offsets: s.off.subarray(0, n), totalLines: n }; fs.writeFileSync(fp + '.idx', Buffer.from(s.off.buffer, 0, n * 8));\n", 'a table kept beside the file'),
    anchored(CX_SRC, 'function readJsonlTail(fp, prev, opts = {}) {\n', 'function readJsonlTail(fp, prev, opts = {}) {\n  try { _folds.index(plainJsonlPath(fp)); } catch { }\n', 'a pass at an attach')));
  ok(l3Red.afterAttach === 1 && l3Red.writes.length > 0 && !l3Red.sameDir, `F16 (6) RED CONTROL — a pass at an attach and a table kept beside the file: ${l3Red.afterAttach} fold after the attach, ${l3Red.writes.length} writes (${l3Red.writes.slice(0, 2).map((w) => path.basename(w)).join(', ')})`);

  // (7) THE WORKER's PAGE HEAD acts for the fold ops alone — never for another op whose payload happens to carry a page field
  // each op ANSWERED (a result, never «more»; a short file has no gap: its answer is null)
  const headOf = (TWmod) => { const realP = C.pagedOp; let n = 0; C.pagedOp = (...a) => { n++; return realP(...a); }; try { const fh = fileOf(claudeText(0, 5)); const tail = TWmod.runOp('jsonlTail', { fp: fh, page: { bytes: 1 } }); const gap = TWmod.runOp('gapInfo', { fp: fh, page: { bytes: 1 << 30 } }); const answered = (x) => !!x && 'result' in x && !(x.result && x.result.__foldMore); return { n, tail: answered(tail), gap: answered(gap) }; } finally { C.pagedOp = realP; } };
  const TW_PATH = path.join(REPO, 'src/transcript-worker.js'), hd = headOf(TW);
  const hdRed = headOf(loadAt(TW_PATH, anchored(fs.readFileSync(TW_PATH, 'utf8'), " && require('./transcript-folds.js').FOLD_OPS.has(op)) return", ') return', 'a head for every op')));
  ok(hd.n === 1 && hd.tail && hd.gap && hdRed.n === 2, `F16 (7) the page head: a tail read carrying a page field runs as itself (the head asked ${hd.n} time, for the gap read alone); RED CONTROL — a head for every op: asked ${hdRed.n} times`);

  // (7) A MACHINE MERELY UNREACHABLE answers «unreachable», never «older»
  const TS = require(path.join(REPO, 'src/transcript-service.js')), TS_PATH = path.join(REPO, 'src/transcript-service.js');
  const dref = { backend: 'claude', sessionId: SID, cwd: '/srv/folds', host: 'machine-b' };
  const hostsOf = (how) => ({ deviceBounded: async () => { if (how === 'down') throw new Error('no route to the machine'); return { connect: async () => (how === 'nolist' ? { info: {} } : { info: { capabilities: how === 'older' ? ['transcript-op'] : ['transcript-op', 'transcript-folds'] } }), transcriptOp: async () => ({ base: 0, turns: [] }) }; } });
  const said = async (TSmod, how) => (await TSmod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: hostsOf(how) }).folds(dref, { kind: 'status' })).unavailable || 'answered';
  const words = { down: await said(TS, 'down'), older: await said(TS, 'older'), nolist: await said(TS, 'nolist'), named: await said(TS, 'named') };
  const TSR = loadAt(TS_PATH, anchored(fs.readFileSync(TS_PATH, 'utf8'), "    catch { return 'unreachable'; }\n", "    catch { return 'older'; }\n", 'a throw read as older'));
  const downRed = await said(TSR, 'down');
  ok(words.down === 'unreachable' && words.older === 'agent-older' && words.named === 'answered' && downRed === 'agent-older', `F16 (7) the agent's word: a machine that did not answer says «${words.down}», one whose hello lacks the word «${words.older}», one that names it is asked (${words.named}); RED CONTROL — a throw read as older: «${downRed}»`);

  // r7846 (b): a hello READ with no list of capabilities is an older agent, never asked — never «unreachable»
  const TSB = loadAt(TS_PATH, anchored(fs.readFileSync(TS_PATH, 'utf8'), "if (!caps || typeof caps.includes !== 'function') return 'older';", "if (!caps || typeof caps.includes !== 'function') return 'unreachable';", 'a hello without its list read as unreachable'));
  const nolistRed = await said(TSB, 'nolist');
  ok(words.nolist === 'agent-older' && nolistRed === 'unreachable', `F16 r7846 (b) a hello read with no list of capabilities says «${words.nolist}» (never asked); RED CONTROL — the e7c57640b form: «${nolistRed}»`);
  // (7) A FILE's LANE FROM ITS PLAIN IDENTITY: a .zst rollout and its plain copy in the cache (the reader's own name rule, pinned) are one
  // lane; two spellings of one path are one lane
  const ZP_SRC = fs.readFileSync(path.join(REPO, 'src/zst-plain.js'), 'utf8');   // B-574d: the folder and the copy's name live there
  const cacheRule = ZP_SRC.includes("const copyKey = (fp) => crypto.createHash('sha1').update(fp).digest('hex').slice(0, 16);") && ZP_SRC.includes('const copyName = (fp, st) => `${copyKey(fp)}-${Math.round(st.mtimeMs)}-${st.size}.jsonl`;') && ZP_SRC.includes('const dir = path.join(os.tmpdir(), `vibespace-zst-${uid}`);');
  const crypto = require('crypto');
  const pairs = Array.from({ length: 24 }, (_, i) => { const z = path.join(DIR, `rollout-2026-12-01T00-00-${String(i).padStart(2, '0')}-made-up.jsonl.zst`); return { z, plain: path.join(DIR, 'vibespace-zst-1000', `${crypto.createHash('sha1').update(z).digest('hex').slice(0, 16)}-1796180000000-${1000 + i}.jsonl`) }; });
  const laneSame = (Mod) => pairs.filter((x) => Mod.laneOf(x.z) === Mod.laneOf(x.plain)).length;
  const spelled = path.join(DIR, 'spelled.jsonl'), spellings = [DIR + '/a/../spelled.jsonl', DIR + '/./spelled.jsonl', DIR + '//spelled.jsonl', path.relative(process.cwd(), spelled)];
  const spell = spellings.every((x) => x !== spelled && FOLDS.laneOf(x) === FOLDS.laneOf(spelled));
  const lanesSeen = new Set(pairs.map((x) => FOLDS.laneOf(x.z)));
  const LR = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, "const laneOf = (fp) => ((hash32(laneKeyOf(fp)) & 1) ? 'fold2' : 'fold');", "const laneOf = (fp) => ((hash32(String(fp || '')) & 1) ? 'fold2' : 'fold');", 'the raw spelling hashed'));
  ok(cacheRule && laneSame(FOLDS) === pairs.length && lanesSeen.size === 2 && spell, `F16 (7) the lane: ${laneSame(FOLDS)} of ${pairs.length} .zst rollouts share a lane with their plain copy (both lanes used: ${[...lanesSeen].join(', ')}; the cache's name rule pinned: ${cacheRule}); two spellings of one path, one lane: ${spell}`);
  ok(laneSame(LR) < pairs.length, `F16 (7) RED CONTROL — the raw spelling hashed (4a7bd1078): only ${laneSame(LR)} of ${pairs.length} pairs share a lane`);
  // r7846 (d): the store is keyed by the resolved path too — two spellings of one path are one lane AND one fold
  fs.mkdirSync(path.join(DIR, 'a'), { recursive: true });
  const spelledFile = fileOf(claudeText(0, 5), 'spelled-store.jsonl');
  const foldsOf = (Mod) => { const st = Mod.create({ budget: 1 << 30 }); for (const x of [DIR + '/a/../spelled-store.jsonl', DIR + '/./spelled-store.jsonl', spelledFile]) st.index(x); return st.files().length; };
  const oneFold = foldsOf(FOLDS), oneFoldRed = foldsOf(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, "  const keyOf = (fp) => require('path').resolve(String(fp));", '  const keyOf = (fp) => String(fp);', 'the store keyed by the spelling')));
  ok(oneFold === 1 && oneFoldRed === 3, `F16 r7846 (d) three spellings of one path: ${oneFold} fold in the store; RED CONTROL — the store keyed by the spelling (e7c57640b): ${oneFoldRed} folds of one file`);

  // (7) THE DEVICE ROAD KEEPS «unjudged» through its text reply (the agent sends it beside the list; the service puts it back on the list)
  const AG = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  const agentLine = AG.includes("{ const t = g.fp ? await svc.fullTurnmap(ref, g.fp, g.gap, { talk: msg.params?.talk === true }) : []; result = { turns: t, ...(t && t.unjudged ? { unjudged: t.unjudged } : {}), ...(g.gap || {}) }; }");
  const devTurns = async (TSmod) => {
    const list = [{ line: 3, ts: 1 }]; list.unjudged = { code: FOLDS.UNJUDGED, lines: [9] };
    const reply = JSON.parse(JSON.stringify({ turns: list, ...(list.unjudged ? { unjudged: list.unjudged } : {}) }));   // the agent's result as the wire carries it (text)
    const hostsD = { deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: ['transcript-op'] } }), transcriptOp: async () => reply }) };
    return TSmod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: hostsD }).fullTurnmap(dref, '\u0000device:made-up');
  };
  const dt = await devTurns(TS);
  const dtRed = await devTurns(loadAt(TS_PATH, anchored(fs.readFileSync(TS_PATH, 'utf8'), ' if (viaDev && viaDev.unjudged) t.unjudged = viaDev.unjudged;', '', 'the device word dropped')));
  ok(agentLine && Array.isArray(dt) && dt.length === 1 && !!dt.unjudged && dt.unjudged.code === FOLDS.UNJUDGED && J(dt.unjudged.lines) === J([9]) && !dtRed.unjudged,
    `F16 (7) the device road: the agent sends the code word beside its list (its line pinned: ${agentLine}) and the hub's map keeps it through the text reply (${dt.unjudged && dt.unjudged.code}); RED CONTROL — the word dropped at the service: ${dtRed.unjudged ? 'kept' : 'lost'}`);
}

// ── F17 THE ID COLUMN (E4, lane lg-rewind; 主开发 r8146 / r8154 — the plan check's find 32): every «"uuid":"<36>"» a line's bytes carry,
// kept as (hash, line) by a raw byte scan; a lookup answers ONLY the lines whose record's own top-level uuid is the one asked ──
console.log('F17 the id column (E4)');
{
  const SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
  // the reference: every line parsed whole, its TOP-LEVEL uuid → its lines
  const topOf = (fp) => { const m = new Map(); fs.readFileSync(fp, 'utf8').split('\n').forEach((l, k) => { let r = null; try { r = JSON.parse(l); } catch { } if (r && typeof r === 'object' && !Array.isArray(r) && typeof r.uuid === 'string') { if (!m.has(r.uuid)) m.set(r.uuid, []); m.get(r.uuid).push(k); } }); return m; };
  const hitsOf = (text) => [...text.matchAll(/"uuid":"([^"\n]{36})"/g)].filter((x) => SHAPE.test(x[1])).length;
  const rec = (o) => JSON.stringify(o);
  // (1) a made-up claude transcript and its decoys: a tool's result carrying another record's uuid, an attachment's inner uuid, one
  //     record written twice (both lines its own), a uuid not of the shape
  const base = claudeText(0, 30), baseLines = base.split('\n');
  const twice = baseLines.find((l) => l.includes(`"uuid":"${uid(290)}"`));
  const extra = [
    rec({ type: 'user', message: { role: 'user', content: [{ tool_use_id: 'toolu_5', type: 'tool_result', content: 'ok' }] }, toolUseResult: { uuid: uid(50) }, uuid: uid(9001), timestamp: iso(1) }),
    rec({ type: 'attachment', attachment: { type: 'note', uuid: uid(51) }, uuid: uid(9002), timestamp: iso(2) }),
    twice,
    rec({ type: 'system', subtype: 'note', uuid: 'not-a-uuid', timestamp: iso(3) }),
  ];
  const text = base + extra.join('\n') + '\n', fp = fileOf(text), ref = topOf(fp), st = FOLDS.create(), lines = text.split('\n');
  const d1 = lines.findIndex((l) => l.includes('"toolUseResult":{"uuid"')), d2 = lines.findIndex((l) => l.includes('"attachment":{"type":"note","uuid"'));
  st.index(fp); const c0 = st.status(fp).counted;
  const keys = [...ref.keys()].filter((u) => SHAPE.test(u));
  const wrong = keys.filter((u) => J(st.idLines(fp, u)) !== J(ref.get(u)));
  const s1 = st.status(fp);
  ok(!!twice && wrong.length === 0 && keys.length > 100 && ref.get(uid(290)).length === 2 && J(st.idLines(fp, uid(290))) === J(ref.get(uid(290))),
    `F17 every uuid of a made-up transcript (${keys.length}) answers exactly the lines whose record's own uuid it is — the reference parses every line whole (a record written twice: both its lines, ${J(ref.get(uid(290)))})`, wrong.slice(0, 3));
  ok(!!s1.ids && s1.ids.count === hitsOf(text) && s1.ids.to === st.index(fp).totalLines && s1.counted - c0 === 2 * 4 * 4096 + 64,
    `F17 the column holds every shaped «"uuid":"…"» the bytes carry (${s1.ids && s1.ids.count}, the nested ones too) to the last line, counted exactly (its two arrays: ${s1.counted - c0} bytes)`);
  const own50 = ref.get(uid(50)), own51 = ref.get(uid(51));
  ok(d1 > 0 && d2 > 0 && J(st.idLines(fp, uid(50))) === J(own50) && J(st.idLines(fp, uid(51))) === J(own51) && !own50.includes(d1) && !own51.includes(d2)
    && J(st.idLines(fp, 'not-a-uuid')) === '[]' && J(st.idLines(fp, uid(777777))) === '[]',
    `F17 a NESTED uuid is never an answer: the tool's result (line ${d1}) and the attachment (line ${d2}) carry ${uid(50).slice(-4)} and ${uid(51).slice(-4)}, which answer only their own lines (${J(own50)}, ${J(own51)}); a uuid not in the file, or not of the shape, answers none`);
  // RED CONTROL — a copy that takes every candidate without reading it
  const NV = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, "if (rec && typeof rec === 'object' && !Array.isArray(rec) && rec.uuid === want) out.push(k);", 'out.push(k);', 'the verification removed'));
  NV._setForTest({ chunk: 16 * KiB }); const nv = NV.create();
  const red50 = nv.idLines(fp, uid(50)), red51 = nv.idLines(fp, uid(51));
  ok(red50.includes(d1) && red51.includes(d2), `F17 RED CONTROL — the verification removed: a nested uuid answers its decoy line too (${J(red50)}, ${J(red51)})`);

  // (2) A COLLISION: two shaped uuids of one FNV-1a hash, found by a search of the shape at run time (a uuid the CLI mints is random:
  //     two of one hash in one transcript is rare, never impossible)
  const shaped = (i) => `00000000-0000-4000-9000-${i.toString(16).padStart(12, '0')}`;
  let pair = null, tried = 0;
  { const seenH = new Map(); for (let i = 0; i < (1 << 21) && !pair; i++, tried++) { const h = FOLDS.hash32(shaped(i)), j = seenH.get(h); if (j !== undefined) pair = [shaped(j), shaped(i)]; else seenH.set(h, i); } }
  if (!pair) ok(false, `F17 a collision of the shape found within ${tried} uuids`);
  else {
    const cl = [rec({ type: 'user', message: { role: 'user', content: 'the first' }, uuid: pair[0], timestamp: iso(1) }), ...claudeText(0, 3).trim().split('\n'),
      rec({ type: 'user', message: { role: 'user', content: 'the second' }, uuid: pair[1], timestamp: iso(2) })];
    const fpc = fileOf(cl.join('\n') + '\n'), last = cl.length - 1;
    ok(FOLDS.hash32(pair[0]) === FOLDS.hash32(pair[1]) && J(st.idLines(fpc, pair[0])) === '[0]' && J(st.idLines(fpc, pair[1])) === J([last]),
      `F17 two uuids of ONE hash (found in a search of ${tried}: ${pair.join(' / ')}) each answer their own line alone (0 and ${last})`);
    ok(J(nv.idLines(fpc, pair[0])) === J([0, last]), `F17 RED CONTROL — the verification removed: the collision answers both lines (${J(nv.idLines(fpc, pair[0]))})`);
  }

  // (3) LINES LONGER THAN A READ's WINDOW (16 KiB here): the uuid placed at every byte astride the first window's edge, then astride
  //     the second's, then deep in the line — each found; a copy whose windows do not overlap loses those astride an edge
  const U = (o) => `00000000-0000-4000-a000-${o.toString(16).padStart(12, '0')}`;
  const longRec = (o, u) => {
    const at0 = rec({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: '' }] }, uuid: u, tail: '' }).indexOf('"uuid":"');
    return rec({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'x'.repeat(o - at0) }] }, uuid: u, tail: 'y'.repeat(4 * KiB) });
  };
  const offs = [...Array.from({ length: 64 }, (_, k) => 16 * KiB - 56 + k), 2 * 16 * KiB - 70, 2 * 16 * KiB - 60, 2 * 16 * KiB - 20, 50000];
  const longs = offs.map((o) => longRec(o, U(o))), fpl = fileOf(longs.join('\n') + '\n');
  const placed = longs.every((l, k) => l.indexOf('"uuid":"') === offs[k] && Buffer.byteLength(l) > 16 * KiB);
  const missL = offs.filter((o, k) => J(st.idLines(fpl, U(o))) !== J([k]));
  ok(placed && missL.length === 0, `F17 a uuid in a line longer than a read's window is found wherever it sits: ${offs.length} lines of ${Math.round(Buffer.byteLength(longs[0]) / KiB)}–${Math.round(Buffer.byteLength(longs[longs.length - 1]) / KiB)} KiB, the uuid at bytes ${offs[0]}–${offs[63]} (astride the first 16 KiB edge), ${offs.slice(64).join(', ')}`, missL);
  const NO = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'p += Math.max(1, got - keep);', 'p += got;', 'the windows overlap by nothing'));
  NO._setForTest({ chunk: 16 * KiB }); const no = NO.create();
  const lostL = offs.filter((o, k) => J(no.idLines(fpl, U(o))) !== J([k]));
  ok(lostL.length > 0, `F17 RED CONTROL — windows that do not overlap: ${lostL.length} uuids astride an edge are lost (at bytes ${lostL.slice(0, 3).join(', ')}…)`);

  // (4) UNDER A PAGE: the index and the column page (a long line's cursor kept between pages) to the same answer; a candidate line past
  //     the long bound is handed back for the release's own road, which reads its own uuid
  const pagedIds = (store, f, u, page) => { let pages = 0; for (let g = 0; g < 100000; g++) { const r = FOLDS.paged(store, { page }, () => ({ result: store.idLines(f, u) })).result; if (r && r.__foldMore) { pages++; continue; } return { r, pages }; } return { r: null, pages }; };
  const kDeep = offs.indexOf(50000), P1 = pagedIds(FOLDS.create(), fpl, U(50000), { bytes: 16 * KiB, ms: 60000 });
  ok(!!P1.r && J(P1.r) === J([kDeep]) && P1.pages >= Math.floor(fs.statSync(fpl).size / (16 * KiB)),
    `F17 PAGED (16 KiB a page): the index and the column answer «more» ${P1.pages} times for a ${Math.round(fs.statSync(fpl).size / KiB)} KiB file, then the same line (${J(P1.r)})`);
  const P2 = pagedIds(FOLDS.create(), fpl, U(50000), { bytes: 1 << 20, ms: 60000, long: 8 * KiB });
  const L = P2.r && P2.r.long && P2.r.long[0];
  const judged = L ? C.foldLineJudged({ fp: fpl, line: L.line, start: L.start, end: L.end, kind: 'id' }) : null;
  ok(!!P2.r && J(P2.r) === '[]' && P2.r.long.length === 1 && L.line === kDeep && !!judged && judged.uuid === U(50000),
    `F17 a candidate past the long bound under a page (${L ? L.end - L.start : '?'} bytes, the bound 8 KiB) is not parsed in the fold: handed back with its place (line ${L && L.line}), and the release's own road (foldLineJudged, kind «id») reads its own uuid`);
  const viaC = C.transcriptFolds(fpl, 'claude', { kind: 'idLines', uuid: U(50000) });
  ok(J(viaC) === J({ lines: [kDeep] }), `F17 the worker's op «folds» answers the kind «idLines» (${J(viaC)})`);

  // (5) AN APPEND extends the column (its new bytes alone); a file REPLACED under its name builds it again
  const before = st.stats.bytesRead, add = claudeText(30, 5); fs.appendFileSync(fp, add);
  const ref2 = topOf(fp), got320 = st.idLines(fp, uid(320)), read = st.stats.bytesRead - before;
  ok(ref2.get(uid(320)).length === 1 && J(got320) === J(ref2.get(uid(320))) && read < 3 * Buffer.byteLength(add) && st.status(fp).ids.to === st.index(fp).totalLines && J(st.idLines(fp, uid(50))) === J(own50),
    `F17 an append extends the column: a new record's uuid answers its line (${J(got320)}) — ${read} bytes read for ${Buffer.byteLength(add)} appended (the index's scan, the column's, one line verified); the old answers kept`);
  fs.writeFileSync(fp, claudeText(100, 3));
  ok(J(st.idLines(fp, uid(50))) === '[]' && J(st.idLines(fp, uid(1000))) === J(topOf(fp).get(uid(1000))),
    'F17 a file replaced under its name: the column is built again (an old uuid answers nothing, a new one its line)');
}

// ── F18 THE LINES A MOMENT STANDS BEFORE ──
console.log('F18 the lines a moment stands before');
{
  // records a minute apart; the first two and twelve in a row say no time, and line 40 is longer than a page parses: each has the time of the nearest one above that says one
  const MIN = 60000, END = 60, mute = new Set([0, 1, ...Array.from({ length: 12 }, (_, k) => 20 + k)]), LONGER = 40;
  const recs = Array.from({ length: 64 }, (_, i) => ({ type: 'user', uuid: uid(9000 + i), ...(mute.has(i) ? {} : { timestamp: iso(i * MIN) }), message: { role: 'user', content: i === LONGER ? 'w'.repeat(6 * KiB) : `step ${i}` } }));
  const fp = fileOf(recs.map((r) => J(r) + '\n').join('')), moments = Array.from({ length: 140 }, (_, k) => T0 + (k - 4) * MIN / 2), times = [];
  for (let i = 0; i < END; i++) times.push(mute.has(i) || i === LONGER ? (i ? times[i - 1] : -1) : T0 + i * MIN);
  const want = moments.map((at) => { const i = times.findIndex((t) => t >= at); return i < 0 ? END : i; });
  const asked = (M, page) => {
    M._setForTest({ long: 4 * KiB });
    try {
      const store = M.create(); let pages = 0;
      for (let g = 0; g < 1500; g++) { const r = M.paged(store, { page }, () => ({ result: store.momentsAt(fp, { moments, end: END }) })).result; if (r && r.__foldMore) { pages++; continue; } return { lines: r.lines, pages, whole: store.momentsAt(fp, { moments, end: END }).lines }; }
      return { lines: null, pages };
    } finally { M._setForTest({ long: null }); }
  };
  const PG = { bytes: 96, chunk: 96, ms: 60000 }, tiny = asked(FOLDS, PG), one = asked(FOLDS, { bytes: 1 << 20, ms: 60000 });
  ok(J(tiny.lines) === J(want) && J(tiny.whole) === J(want) && J(one.lines) === J(want) && one.pages === 0 && tiny.pages > 60,
    `F18 a hundred and forty moments over ${END} lines, a run of no times and an over-long line among them: under a page of 96 bytes (${tiny.pages} pages), in one page and with no page at all, one answer`, { tiny: tiny.lines && tiny.lines.map((l, i) => (l === want[i] ? null : [i, l, want[i]])).filter(Boolean).slice(0, 5), pages: [tiny.pages, one.pages] });
  const FORGETS = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'const own = s.momentsPass || (s.momentsPass = new Map()), fd', 'const own = new Map(), fd', 'the times read forgotten between two pages'));
  ok(asked(FORGETS, PG).lines === null, 'F18 RED CONTROL — the times read forgotten between two pages: each page reads the same lines again, and the ask never ends');
  const APART = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'len > _seam.line || len > longBound() ? null', 'len > _seam.line || (_page && len > longBound()) ? null', 'the long bound judged under a page alone')), two = asked(APART, PG);   // stale-pins: kept — the red copy's own text
  ok(J(two.lines) === J(want) && J(two.whole) !== J(want), 'F18 RED CONTROL — the bound of a line judged under a page alone: two askers have two answers for the moments beside it');
}

console.log(fail ? `✗ ${fail} failed, ${pass} passed` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
