#!/usr/bin/env node
// test-transcript-folds.mjs — E3 «THE WORKER's FOLDS, MADE FIT» (lane lg-store-writes; 主开发 r7082 / r7106; memo-3 §3 E3 and the second
// skeptic's findings 1–6). Every scene is a made-up transcript written at run time in this run's scratch HOME (never a real one); every
// bound handed small through a seam (src/transcript-folds.js _setForTest; codex.js _setPageForTest: a page's chunk, long bound and a
// PLACED hold — each read of a chunk waits a fixed time inside the worker, so a pass's length is placed, never made by load); each red
// planted in a copy (or the release's own function, git show 2.369.427) and judged on its witness. No real CLI, no billed turn.
//   F1 THE INDEX (the release's table; paged; extended = rebuilt)        F2 IDENTITY (a replaced file, a changed head, a shrink, a cut line)
//   F3 THE TURNS (the release's scan; an append reads its bytes alone)    F4 THE SIGNATURE (new rows: the candidate lines alone, judged again)
//   F5 THE CUTS (the rows' own facts, by raw needles)                     F6 THE LONG LINE (r7106 (C): its road, kept by line; the code word)
//   F10 LEAST RECENTLY USED (law 2)   F11 THE BOUND (law 5)   F12 THE DEVICE ROAD (law 4)   F13 THE OLDER AGENT
//   F14 «fold_more» REACHES NO CALLER (r7106 (1))   F15 A SHORT READ IS NEVER TAKEN FOR THE WHOLE (r7299 (1)). The real pool's legs (F7 the honest long pass, F8 the hung page, F9 the shown read, F10's
//   one worker a file) are scripts/test-transcript-folds-pools.mjs (heavy: worker threads and placed holds, seconds each)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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

// THE RELEASE's OWN FUNCTIONS (2.369.427), its index exported
const RELEASE = '43d89403101d924d0495a9ff27769a1da6822078';
let R = null;
try {
  const src = execFileSync('git', ['show', `${RELEASE}:src/adapters/codex.js`], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  R = loadAt(CX_PATH, anchored(src, 'module.exports = { codexTranscriptIndex,', 'module.exports = { getJsonlLineIndex, codexTranscriptIndex,', "the release's index exported"));
} catch (e) { console.log(`  - SKIP the release's own functions are not readable here (git show ${RELEASE.slice(0, 9)}: ${String((e && e.message) || e).slice(0, 100)}) — the parity legs below judge against a whole build only`); }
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
  ok(R ? sameIdx(mine, R.getJsonlLineIndex(fp)) : mine.totalLines > 1000, `F1 the index equals the release's getJsonlLineIndex on a made-up claude transcript (${mine.totalLines} lines, ${mine.size} bytes; a Float64Array view of exactly totalLines: ${mine.offsets instanceof Float64Array && mine.offsets.length === mine.totalLines})`);
  const st2 = FOLDS.create(); let pages = 0, out = null;
  for (let guard = 0; guard < 10000; guard++) { const r = FOLDS.paged(st2, { page: { bytes: 16 * KiB, ms: 60000 } }, () => ({ result: st2.index(fp) })).result; if (r && r.__foldMore) { pages++; continue; } out = r; break; }
  ok(pages >= Math.floor(mine.size / (16 * KiB)) - 1 && sameIdx(out, mine), `F1 PAGED: ${pages} answers «more» (one 16 KiB chunk a page, the cursor kept), then the same table`);
  let same = true, read = 0, appended = 0;
  for (let k = 0; k < 5; k++) {
    const add = claudeText(300 + k * 20, 20); appended += Buffer.byteLength(add);
    const b0 = st.stats.bytesRead; fs.appendFileSync(fp, add); const e = st.index(fp); read += st.stats.bytesRead - b0;
    same = same && sameIdx(e, FOLDS.create().index(fp)) && (!R || sameIdx(e, R.getJsonlLineIndex(fp)));
  }
  ok(same && st.stats.extends === 5 && st.stats.rebuilt === 0 && read === appended, `F1 five appends: each EXTENDED (${read} bytes read for ${appended} appended) and equal to a rebuild${R ? ' and to the release' : ''}`);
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
  st.index(fp); const rel0 = R ? R.getJsonlLineIndex(fp) : null;
  const tmp = fp + '.new'; fs.writeFileSync(tmp, t1); fs.renameSync(tmp, fp);
  const premise = Buffer.from(t1)[b0 - 1] === 0x0a && Buffer.byteLength(t1) > b0 && t1.slice(0, 4096) === t0.slice(0, 4096);
  const want = FOLDS.create().index(fp), got = st.index(fp);
  ok(premise && sameIdx(got, want) && st.stats.rebuilt === 1 && st.stats.extends === 0, `F2 a file REPLACED by a rename (a new inode, the same first 4 KiB, a newline at the old end, longer) is indexed again (premise ${premise})`);
  if (R && rel0) ok(!sameIdx(R.getJsonlLineIndex(fp), want), "F2 RED (the release's own rule: size, mtime and the old end's newline): it EXTENDED over the replaced file — its table is not the file's");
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
  if (R) ok(J(mc) === J(R.scanJsonlUserTurns(fc, 'claude')) && J(mx) === J(R.scanJsonlUserTurns(fx, 'codex')) && mc.length === 120 && mx.length === 150, `F3 the turns equal the release's scan — claude ${mc.length}, codex ${mx.length}`);
  else ok(mc.length === 120 && mx.length === 150, `F3 the turns: claude ${mc.length}, codex ${mx.length}`);
  const S = C._foldsForTest(); let same = true, mineRead = 0, relRead = 0, appended = 0;
  const realRead = fs.readSync;
  for (let k = 0; k < 4; k++) {
    const add = claudeText(120 + k * 10, 10); appended += Buffer.byteLength(add); fs.appendFileSync(fc, add);
    const b0 = S.stats.bytesRead; const m = C.scanJsonlUserTurns(fc, 'claude'); mineRead += S.stats.bytesRead - b0;
    if (R) { let got = 0; fs.readSync = function (...a) { const n = realRead.apply(fs, a); got += n; return n; }; try { same = same && J(m) === J(R.scanJsonlUserTurns(fc, 'claude')); } finally { fs.readSync = realRead; } relRead += got; }
  }
  ok(same && mineRead <= 2 * appended, `F3 four appends: the fold read ${mineRead} bytes for ${appended} appended (the index and the walk, the appended bytes alone)${R ? `; the release read ${relRead} (the whole file each time) — its answers equal` : ''}`);
  const X = codexOver(anchored(FOLDS_SRC, "if (!t || t.backend !== backend || t.needle !== needle) t = s.turns =", 'if (true) t = s.turns =', 'a fold scanned again at every change'));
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
  ok(premise && (!R || (J(plain) === J(R.scanJsonlUserTurns(fp, 'claude')) && J(handed) === J(R.scanJsonlUserTurns(fp, 'claude', rows)))) && read <= candBytes, `F4 new rows: the candidate lines alone judged again (${read} bytes read, the candidates ${candBytes}); the turns equal the release's with and without them (premise: the rows change a turn — ${premise})`);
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
  ok(!!turn17 && (!R || J(got) === J(R.scanJsonlUserTurns(fp, 'claude'))) && asked.includes(pictureLine) && asked.length === 2 && S.stats.maxParsed <= 64 * KiB && mp0 <= 64 * KiB,
    `F6 a person's prompt with a picture (one ${Math.round(Buffer.byteLength(text.split('\n')[pictureLine]) / KiB)} KiB line) keeps its turn: judged ONCE on the release's own road (foldLine asked for lines ${asked.join(', ')}), the fold never parsed a line past its 64 KiB bound (the longest it parsed: ${S.stats.maxParsed} bytes)${R ? '; the turns equal the release\'s' : ''}`);
  seen.length = 0; fs.appendFileSync(fp, claudeText(40, 5)); const again = await C.scanJsonlUserTurnsAsync(fp, 'claude');
  ok(again.length === got.length + 5 && seen.filter((x) => x.op === 'foldLine').length === 0, 'F6 …kept by line: an append asks no long line again');
  // the reds: (i) the 8 MiB exit as first written (a long line dropped), (ii) the bound removed (the fold parses it)
  const X = codexOver(anchored(FOLDS_SRC, "if (hasNeedle(fd, a, len, needles)) { f.pend.push({ line: j, start: a, end: a + len, kind }); stats.longHanded++; }", 'if (hasNeedle(fd, a, len, needles)) { stats.longHanded++; }', 'the long line dropped'));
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
  if (R) {
    for (const f of files) R.getJsonlLineIndex(f);
    const realRead = fs.readSync; fs.readSync = function (...a) { const n = realRead.apply(fs, a); relRead += n; return n; };
    try { for (const f of files) R.getJsonlLineIndex(f); } finally { fs.readSync = realRead; }
  }
  ok(st.stats.builds === b1 && b1 === 60, `F10 60 files scrolled in turn, twice: no rebuild in round two (${st.stats.builds - b1} rebuilt)`);
  if (R) ok(relRead >= sizes, `F10 RED (the release's own cache, first-in-first-out of 32): round two read ${relRead} bytes — every one of the 60 files again (${sizes} bytes in all)`);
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
  const TSX = loadAt(path.join(REPO, 'src/transcript-service.js'), anchored(fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8'), "      if (!(await agentNames(r, 'transcript-folds'))) return { unavailable: 'agent-older' };\n", '', 'the word not checked'));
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
  ok(ticks >= pages && got.length === 160 && (!R || J(got) === J(R.scanJsonlUserTurns(fp, 'claude'))), `F12 in place (a device agent's own loop): the pass in pages of 32 KiB, the loop turning ${ticks} times between them (${size} bytes: at least ${pages} pages); the turns equal the release's`);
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
    if (R) { const rel = R.getJsonlLineIndex(fi), whole = (() => { cuts.delete(fs.realpathSync(fi)); return FOLDS.create().index(fi); })(); cutAt(fi, Math.floor(size / 2));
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
    ok(!r3 && !!e3 && e3.code === 'transcript_reader_restarting' && Array.isArray(r4) && r4.length === 5 && !e4,
      `F15 through the driver: short twice ⇒ refused by the reader's own name (${e3 && e3.code}), never an empty slab; short once ⇒ asked again and answered whole (${r4 ? r4.length : 0} records)`);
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
    jsonlGapInfo: ['src/transcript-worker.js'], readJsonlLineRange: ['src/transcript-worker.js'],   // the ops' bodies (paged by runOp's head)
    scanJsonlUserTurns: ['src/adapters/codex.js', 'src/transcript-worker.js'],   // transcriptFolds' turnsIn; the userTurns op's body
    transcriptFolds: ['src/transcript-worker.js'],
    jsonlGapInfoAsync: ['src/transcript-service.js'], readJsonlLineRangeAsync: ['src/transcript-service.js'], scanJsonlUserTurnsAsync: ['src/transcript-service.js'], transcriptFoldsAsync: ['src/transcript-service.js'],
  };
  const found = {};
  for (const name of Object.keys(CALLERS)) found[name] = files.filter((f) => new RegExp(`(?:^|[^A-Za-z0-9_$])${name}\\(`, 'm').test(fs.readFileSync(path.join(REPO, f), 'utf8').replace(new RegExp(`(?:async )?function ${name}\\(`, 'g'), ''))).sort();
  const word = files.filter((f) => f !== 'src/transcript-folds.js' && f !== 'src/adapters/codex.js' && /fold_more|__foldMore/.test(fs.readFileSync(path.join(REPO, f), 'utf8')));
  ok(J(found) === J(CALLERS) && word.length === 0, `F14 the callers of the paged readers are the rowed ones (${J(found)}); no file but the folds and the reader's driver names the internal word (${word.join(', ') || 'none'})`);
}

console.log(fail ? `✗ ${fail} failed, ${pass} passed` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
