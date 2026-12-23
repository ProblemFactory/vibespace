#!/usr/bin/env node
// test-slab-results.mjs — THE SLAB's RESULTS (lane lg-rewind; 主开发 r10436 / r10571): an older page drawn by E1's slab (the hub's
// gapSlabAt, its local road — every older page of a load whose resident is unseeded, and every older page with history.rangeCards off)
// draws a call whose result lies past the slab's last line WITH that result, as the whole conversion draws it. The folds worker's RESULT
// COLUMN (src/transcript-folds.js resStep / resLines) names the answering line, read back there; the hub asks it inside the page's own
// wait. Every scene is a made-up transcript written at run time in this run's scratch HOME (never a real one); every pool a STAND-IN in
// this process that runs the reader's own ops as src/transcript-worker.js runs them (src/adapters/codex.js pagedOp), its pages handed
// small and each ask's time PLACED (a fixed wait before each ask: never made by load); each red planted in a copy and judged on its
// witness. No real CLI, no billed turn.
//   §1 THE COLUMN (every call's answering line; counted; a line longer than a read's window)
//   §2 READ BACK (r10571 (b): two ids built to share a mark; a helper's own answer) + RED
//   §3 ONE FILE AS IT STANDS (r10571 (c): a rescue's swap, a cut) + RED; an append extends it
//   §4 THE SLAB WITH ITS RESULT (the door) + RED (the column cut); the device's road unchanged (r10571 (f))
//   §5 STILL RUNNING, THEN APPENDED (r10571 (d)): «running…» truly; the appended line reaches the drawn card (the hub's edit, the
//      page's patch in place) + REDs
//   §6 PAST THE BOUND (r10571 (e)): refused by name; the Retry answered from what was scanned + RED (the column begun again)
//   §7 NOT A RESIDENT HISTORY (r10571 (a)): the column's road — the fold lane, never the hub's process; what it keeps
//   THE FOLLOW (主开发 r10682): §8 THE WALK — at the worker's ceiling no op throws, whatever folds a file holds (THE MUST) + RED;
//   §9 a short read refuses the page by name (R2) + RED; §10 a card never names another call's picture (R3) + RED; §11 the scan stops
//   where the ask is answered (R4) + RED; §12 one ask in flight a file (R6) + RED; §13 the branches no leg read (a gap card's own-id
//   edit + RED, a line past the bound), and the skip counted where the closing line is read (R1)
import './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = scratch('slab-results');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the tree's modules load
let pass = 0, fail = 0;
const ok = (c, n, extra) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok(cond, name): the condition of «${n}» is a ${typeof c}, not a boolean`);
  if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 2000)); }
};
const J = (x) => JSON.stringify(x);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KiB = 1024;
// a leg's own throw is that leg's red, never the end of the suite (every later leg still runs)
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw — ${(e && (e.code || e.message)) || e}`, e && e.stack ? String(e.stack).split('\n').slice(0, 4) : undefined); } };

const FOLDS_PATH = path.join(REPO, 'src/transcript-folds.js'), CX_PATH = path.join(REPO, 'src/adapters/codex.js');
const TS_PATH = path.join(REPO, 'src/transcript-service.js'), MM_PATH = path.join(REPO, 'src/message-manager.js');
const FOLDS = require(FOLDS_PATH), C = require(CX_PATH), TSM = require(TS_PATH);
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const FOLDS_SRC = read('src/transcript-folds.js'), CX_SRC = read('src/adapters/codex.js'), TS_SRC = read('src/transcript-service.js'), MM_SRC = read('src/message-manager.js');
const SK_SRC = read('src/lib/chat-view-seek.js'), CV_SRC = read('src/lib/chat-view.js');
const loadAt = (file, src) => { const mod = { exports: {} }; new Function('require', 'module', 'exports', '__filename', '__dirname', src)(createRequire(file), mod, mod.exports, file, path.dirname(file)); return mod.exports; };
// a copy of the reader over a COPY of the folds module (its red planted there): the copy's `require('../transcript-folds.js')` reads it
const codexOver = (foldsSrc) => { globalThis.__foldsCopy = loadAt(FOLDS_PATH, foldsSrc); return loadAt(CX_PATH, anchored(CX_SRC, "const FOLDS = require('../transcript-folds.js');", 'const FOLDS = globalThis.__foldsCopy;', 'the reader over a copy of the folds')); };
// the column's own first line, the anchor of two planted reds
const RES_NEW = 'const col = (at) => ({ from: at, to: at, n: 0, hash: new Uint32Array(1024), line: new Uint32Array(1024), probe: null });';

// a STAND-IN transcript pool in this process: it runs a reader's own ops as the worker runs them (its page included); each ask waits a
// PLACED time first (`waitMs`); `seen` = every ask (with its driver's stamp, `call`); `inflight` = the asks not answered yet; `resMax` =
// the most result-column asks in flight at once
const poolOf = (X, { waitMs = 0 } = {}) => {
  const p = { seen: [], inflight: 0, res: 0, resMax: 0, call: async (op, payload) => {
    const kind = payload && payload.q ? payload.q.kind : null;
    p.seen.push({ op, kind, call: payload ? payload.call : null });
    p.inflight++; if (kind === 'resultLines') { p.res++; p.resMax = Math.max(p.resMax, p.res); }
    try {
      if (waitMs) await sleep(waitMs);
      const run = (q) => {
        if (op === 'lineRange') return { result: X.readJsonlLineRange(q.fp, q.startLine, q.endLine) };
        if (op === 'folds') return { result: X.transcriptFolds(q.fp, q.backend, q.q || {}, q.sent || null) };
        throw new Error('the stand-in runs no ' + op);
      };
      return (payload && payload.page && !payload.__paged ? X.pagedOp(payload, run) : run(payload)).result;
    } finally { p.inflight--; if (kind === 'resultLines') p.res--; }
  } };
  return p;
};
const asksOf = (p, from = 0) => p.seen.slice(from).filter((x) => x.op === 'folds' && x.kind === 'resultLines').length;

// ── the scenes' records (made-up ids keep the minted shapes) ──
const PREFIX = 'e5e50000-0000-4000-8000-0000000b0001';   // the hub session id the cards are minted with (the route's own prefix)
const SID = 'e5e50000-0000-4000-8000-0000000a0001';      // the conversation (its threadId)
const T0 = Date.UTC(2026, 11, 8, 9);
const iso = (k) => new Date(T0 + k * 1000).toISOString();
const U = (n) => `e5e50000-0000-4000-8000-${(0x200000 + n).toString(16).padStart(12, '0')}`;
function maker() {
  const recs = [], mark = {};
  let n = 0, m = 0, prev = null;
  const put = (o, name) => { if (name) mark[name] = recs.length; recs.push(o); if (o.uuid) prev = o.uuid; return recs.length - 1; };
  const base = () => ({ parentUuid: prev, isSidechain: false, uuid: U(++n), timestamp: iso(n), sessionId: SID });
  const said = (block, name) => put({ ...base(), type: 'assistant', message: { id: `msg_e5${String(++m).padStart(10, '0')}`, type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [block] } }, name);
  return {
    recs, mark, base,
    person: (t, name) => put({ ...base(), type: 'user', message: { role: 'user', content: t } }, name),
    text: (t, name) => said({ type: 'text', text: t }, name),
    call: (id, cmd, name) => said({ type: 'tool_use', id, name: 'Bash', input: { command: cmd } }, name),
    result: (id, t, name, extra = {}) => put({ ...base(), type: 'user', ...extra, message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content: t }] } }, name),
    raw: (o, name) => put(o, name),
  };
}
const FAR = 'toolu_01E5a00000000000000001', NEAR = 'toolu_01E5a00000000000000002', RUN = 'toolu_01E5a00000000000000003';
const fill = (i) => `toolu_01E5b${String(i).padStart(15, '0')}`;
// A: a call whose result is FAR below it, a call answered beside it, a call STILL RUNNING at the file's end
function sceneA({ fillers = 24, farWords = 'total 3\nfile-one\nfile-two', withFar = true } = {}) {
  const c = maker();
  c.person('first ask: list the files', 'p1');
  c.call(FAR, 'ls -la', 'farCall');
  c.call(NEAR, 'pwd', 'nearCall'); c.result(NEAR, '/home/e5', 'nearResult');
  for (let i = 0; i < fillers; i++) { c.text(`a note ${i} while the listing runs`); c.call(fill(i), `echo ${i}`); c.result(fill(i), `${i}`); }
  if (withFar) c.result(FAR, farWords, 'farResult');
  c.person('second ask: wait for it', 'p2');
  c.call(RUN, 'sleep 600', 'runCall');
  c.text('waiting for it', 'last');
  return c;
}
const write = (name, recs) => { const fp = path.join(HOME, `${name}.jsonl`); fs.writeFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); return fp; };
const linesOf = (fp) => { const L = fs.readFileSync(fp, 'utf8').split('\n'); if (L[L.length - 1] === '') L.pop(); return L; };
// THE REFERENCE: every line parsed whole — a call's answering line is the first record at or after `from`, no helper's own, carrying
// a tool_result of that very id
const refLine = (L, id, from = 0) => {
  for (let k = from; k < L.length; k++) {
    let r = null; try { r = JSON.parse(L[k]); } catch { continue; }
    if (r && !r.isSidechain && !r.parent_tool_use_id && r.message && Array.isArray(r.message.content) && r.message.content.some((b) => b && b.type === 'tool_result' && b.tool_use_id === id)) return k;
  }
  return -1;
};
const wholeOf = (fp) => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.convertHistory(linesOf(fp).map((l) => JSON.parse(l)).filter((r) => !SS.isSubagentMessage(r))); return mm.messages.slice(); };
const cardOf = (msgs, id) => (msgs || []).find((m) => m && m.id === `${PREFIX}:t:${id}`) || null;
// what a person sees of a tool card: its state and its one block (the call's words, the result's words and time)
const toolView = (m) => (m ? { status: m.status, toolStatus: m.toolStatus || null, block: m.content && m.content[0] ? (({ type, toolCallId, toolName, input, output, status, resultAt }) => ({ type, toolCallId, toolName, input, output: output ?? null, status: status ?? null, resultAt: resultAt ?? null }))(m.content[0]) : null } : null);
const ref = { backend: 'claude', sessionId: SID, cwd: HOME };
const serviceOf = (T) => T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
const svc = serviceOf(TSM);
const pool = poolOf(C);
C._setTranscriptPoolForTest(pool);

try {
console.log('§1 THE COLUMN (src/transcript-folds.js resStep / resLines: every «"tool_use_id":"<id>"» a line\'s bytes carry, as its hash and its line)');
await leg('§1', () => {
  const c = sceneA();
  // lines longer than a read's window (handed small here: 1 KiB): the id at byte 850–1050 of its line, astride the first window's edge
  // and its overlap — each in a record that says words AND answers a call (a text block before its result)
  const longs = [];
  for (let k = 0; k < 26; k++) {
    const id = `toolu_01E5c${String(k).padStart(15, '0')}`, target = 850 + k * 8;
    c.call(id, `cat big-${k}`);
    const rec = (pad) => ({ ...c.base(), type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'x'.repeat(pad) }, { tool_use_id: id, type: 'tool_result', content: 'y'.repeat(1500) }] } });
    const probe = JSON.stringify(rec(0)), at0 = probe.indexOf('"tool_use_id":"');
    const r = rec(Math.max(0, target - at0)); r.uuid = U(5000 + k); c.raw(r);
    longs.push({ id, at: JSON.stringify(r).indexOf('"tool_use_id":"') });
  }
  const fp = write('a-column', c.recs), L = linesOf(fp), bytes = fs.readFileSync(fp, 'latin1');
  FOLDS._setForTest({ chunk: KiB });
  try {
    const F = FOLDS.create();
    const ids = [FAR, NEAR, RUN, ...Array.from({ length: 24 }, (_, i) => fill(i)), ...longs.map((x) => x.id)];
    const wrong = ids.filter((id) => { const r = F.resLines(fp, [id]), want = refLine(L, id); return want < 0 ? !(r.open.includes(id) && r.found.length === 0) : !(r.found.length === 1 && r.found[0].line === want && r.found[0].id === id); });
    ok(wrong.length === 0 && refLine(L, FAR) - c.mark.farCall > 70,
      `every call of a made-up transcript (${ids.length}) answers exactly the line the reference parses as its result — the far one ${refLine(L, FAR) - c.mark.farCall} lines below its call, ${longs.length} in lines longer than a read's window (the id at byte ${longs[0].at}–${longs[longs.length - 1].at}, astride the 1 KiB edge and its overlap); the call still running answers none (open)`, wrong);
    const st = F.status(fp), hits = bytes.split('"tool_use_id":"').length - 1;
    ok(!!st.res && st.res.to === L.length && st.res.count === hits, `the column holds every «"tool_use_id":"…"» the bytes carry (${st.res && st.res.count} of ${hits}) to the file's last line (${st.res && st.res.to} of ${L.length})`, st.res);
    const G = FOLDS.create(); G.index(fp); const c0 = G.status(fp).counted; G.resLines(fp, []); const c1 = G.status(fp).counted;
    ok(c1 - c0 === 2 * 1024 * 4 + 64, `counted exactly in the worker's budget: its two arrays of 1024 entries and their frame (${c1 - c0} bytes = 8 a kept entry, 8256 at the first size)`, { c0, c1 });
    const after = F.resLines(fp, [FAR], refLine(L, FAR) + 1), odd = F.resLines(fp, ['', 'x'.repeat(129), 'toolu_not_in_this_file']);
    ok(after.found.length === 0 && J(after.open) === J([FAR]) && odd.found.length === 0 && J(odd.open) === J(['toolu_not_in_this_file']),
      'asked from a line past its answer, a call answers none; an id not in the file answers none; an empty id or one longer than 128 characters is no id the column keeps');
  } finally { FOLDS._setForTest({ chunk: null }); }
});

console.log('§2 READ BACK (r10571 (b)): a line the column names is read before it is drawn — a shared mark is «not found there», the next candidate is read');
await leg('§2', async () => {
  // tool ids varied in EVERY position (a fixed xorshift stream: the same ids each run) — ids that differ only in a short tail under
  // one prefix almost never share a 32-bit FNV-1a mark (the first gate's red: none in 400000), ids of the real shape do (about 82000)
  const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; let xs = 0x2545f491;
  const nextId = () => { let id = 'toolu_01'; for (let k = 0; k < 22; k++) { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; id += ALPHA[(xs >>> 0) % 62]; } return id; };
  const marks = new Map(); let pair = null, tried = 0;
  for (let i = 0; i < 400000 && !pair; i++) { const id = nextId(); tried++; const h = FOLDS.hash32(id), o = marks.get(h); if (o && o !== id) pair = [o, id]; else marks.set(h, id); }
  if (!pair) { ok(false, `two tool ids of one mark found within ${tried} ids`); return; }
  const [MINE, OTHER] = pair, c = maker();
  c.person('two calls whose ids share one mark', 'p1');
  c.call(OTHER, 'echo other', 'otherCall');
  c.call(MINE, 'echo mine', 'mineCall');
  c.result(OTHER, 'the OTHER call\'s words', 'otherResult');   // FIRST in the column under MINE's mark
  c.raw({ parentUuid: null, isSidechain: true, uuid: U(7001), timestamp: iso(7001), sessionId: SID, type: 'user', message: { role: 'user', content: [{ tool_use_id: MINE, type: 'tool_result', content: 'a helper\'s own answer' }] } }, 'side');
  c.text('meanwhile');
  c.result(MINE, 'MINE, at last', 'mineResult');
  const fp = write('b-shared-mark', c.recs), F = FOLDS.create();
  const r = F.resLines(fp, [MINE], c.mark.otherResult);
  ok(FOLDS.hash32(MINE) === FOLDS.hash32(OTHER) && r.found.length === 1 && r.found[0].line === c.mark.mineResult,
    `two ids of ONE mark (found in a search of ${tried}: ${MINE} / ${OTHER}): asked for ${MINE.slice(-6)}, the column names lines ${c.mark.otherResult} (the other call's result), ${c.mark.side} (a helper's own answer) and ${c.mark.mineResult}; each is read back and only its own answer is taken (line ${r.found[0] && r.found[0].line})`, r.found.map((x) => x.line));
  const RED = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'if (answers(rec, id)) found.set(id, { id, line: k, rec });', 'if (rec) found.set(id, { id, line: k, rec });', 'the read-back removed'));
  const red = RED.create().resLines(fp, [MINE], c.mark.otherResult);
  ok(red.found.length === 1 && red.found[0].line === c.mark.otherResult, `RED CONTROL — the read-back removed: the line of the OTHER call's result is taken for this call's (line ${red.found[0] && red.found[0].line})`);
  const slab = await svc.gapSlabAt(ref, fp, 0, c.mark.otherResult, { prefix: PREFIX, results: true }), whole = wholeOf(fp);
  ok(J(toolView(cardOf(slab.messages, MINE))) === J(toolView(cardOf(whole, MINE))) && toolView(cardOf(slab.messages, MINE)).block.output === 'MINE, at last' && J(toolView(cardOf(slab.messages, OTHER))) === J(toolView(cardOf(whole, OTHER))),
    `through the door: each card of the slab carries its own call's words, as the whole conversion draws it («${toolView(cardOf(slab.messages, MINE)).block.output}», «${toolView(cardOf(slab.messages, OTHER)).block.output}»)`, { slab: toolView(cardOf(slab.messages, MINE)), whole: toolView(cardOf(whole, MINE)) });
});

console.log('§3 ONE FILE AS IT STANDS (r10571 (c)): a transcript replaced or cut drops the column with the file\'s whole state; an append extends it');
await leg('§3', () => {
  // the planted red: a column kept by the file's NAME across a drop (never by the file as it stands)
  const KEPT = loadAt(FOLDS_PATH, anchored(anchored(FOLDS_SRC, '    let c = s.res;\n', '    const kept = (globalThis.__resKept ||= new Map()); let c = s.res || kept.get(s.fp); if (c) s.res = c;\n', 'a column kept by the name'),
    'account(s); }   // its first size counted when made\n', 'account(s); kept.set(s.fp, c); }   // its first size counted when made\n', 'a column kept by the name (its keeping)'));
  const run = (M, tag) => {
    const out = {};
    // A RESCUE's SWAP: another file renamed over the name (another inode) — the far result now earlier, in other words
    const fpS = write(`c-swap-${tag}`, sceneA().recs), F = M.create();
    out.before = F.resLines(fpS, [FAR]).found.map((x) => x.line);
    const B = sceneA({ fillers: 10, farWords: 'the rescued copy\'s words' }), tmp = fpS + '.swap';
    fs.writeFileSync(tmp, B.recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); const ino0 = fs.statSync(fpS).ino; fs.renameSync(tmp, fpS);
    out.swapIno = fs.statSync(fpS).ino !== ino0;
    const rs = F.resLines(fpS, [FAR]); out.swap = { lines: rs.found.map((x) => x.line), words: rs.found[0] ? rs.found[0].rec.message.content[0].content : null, open: rs.open, want: refLine(linesOf(fpS), FAR) };
    // A CUT (a rewind's or a compaction's rewrite in place: the same inode, shorter, its head the same)
    const fpK = write(`c-cut-${tag}`, sceneA().recs), ino1 = fs.statSync(fpK).ino;
    F.resLines(fpK, [FAR]);
    const K = sceneA({ fillers: 8, farWords: 'after the compaction' });
    fs.writeFileSync(fpK, K.recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    out.cutIno = fs.statSync(fpK).ino === ino1;
    const rk = F.resLines(fpK, [FAR]); out.cut = { lines: rk.found.map((x) => x.line), words: rk.found[0] ? rk.found[0].rec.message.content[0].content : null, open: rk.open, want: refLine(linesOf(fpK), FAR) };
    out.rebuilt = F.status(fpK).stats.rebuilt;
    return out;
  };
  const g = run(FOLDS, 'g');
  ok(g.swapIno && g.swap.lines.length === 1 && g.swap.lines[0] === g.swap.want && g.swap.words === 'the rescued copy\'s words' && g.before[0] !== g.swap.want,
    `a rescue's swap (another inode under the name): the column is the new file's — its far result at line ${g.swap.want} in its own words (it stood at ${g.before[0]} before)`, g.swap);
  ok(g.cutIno && g.cut.lines.length === 1 && g.cut.lines[0] === g.cut.want && g.cut.words === 'after the compaction' && g.rebuilt >= 2,
    `a cut in place (the same inode, shorter): the state is dropped (rebuilt ${g.rebuilt} times in this instance) and the column is the file's as it stands — line ${g.cut.want}, «${g.cut.words}»`, g.cut);
  delete globalThis.__resKept;
  const r = run(KEPT, 'r');
  delete globalThis.__resKept;
  ok(r.swap.lines.length === 0 && r.swap.open.includes(FAR) && r.cut.lines.length === 0 && r.cut.open.includes(FAR),
    `RED CONTROL — a column kept by the name across the drop: the old file's lines are asked of the new one, and a result the new file holds is never found (the card would stand «running…»: swap ${J(r.swap)}, cut ${J(r.cut)})`);
  // AN APPEND EXTENDS (the same file grown, its old end a newline): the column goes on from its last line, never from the start
  const A0 = sceneA({ withFar: false }), fpE = write('c-append', A0.recs), F = FOLDS.create();
  const r0 = F.resLines(fpE, [FAR]), s0 = F.status(fpE), size0 = fs.statSync(fpE).size;
  const add = JSON.stringify({ parentUuid: null, isSidechain: false, uuid: U(8001), timestamp: iso(8001), sessionId: SID, type: 'user', message: { role: 'user', content: [{ tool_use_id: FAR, type: 'tool_result', content: 'appended at last' }] } }) + '\n';
  fs.appendFileSync(fpE, add);
  const r1 = F.resLines(fpE, [FAR]), s1 = F.status(fpE), n1 = linesOf(fpE).length;
  ok(J(r0.open) === J([FAR]) && r1.found.length === 1 && r1.found[0].line === n1 - 1 && s1.stats.extends === s0.stats.extends + 1 && s1.stats.rebuilt === s0.stats.rebuilt && s1.res.to === n1 && s1.stats.bytesRead - s0.stats.bytesRead <= 3 * add.length,
    `an append: the column goes on from its last line (${s0.res.to} → ${s1.res.to}; extended, not rebuilt) and finds the appended answer (line ${r1.found[0] && r1.found[0].line}), reading ${s1.stats.bytesRead - s0.stats.bytesRead} bytes for a ${add.length}-byte line (the file: ${size0} bytes)`, { r0, s0: s0.stats, s1: s1.stats });
});

console.log('§4 THE SLAB WITH ITS RESULT (src/transcript-service.js gapSlabAt `results` — the hub\'s gap route and E7\'s olderAt ask it)');
await leg('§4', async () => {
  const c = sceneA(), fp = write('d-door', c.recs), whole = wholeOf(fp), to = c.mark.nearResult + 1;
  const n0 = pool.seen.length;
  const slab = await svc.gapSlabAt(ref, fp, 0, to, { prefix: PREFIX, results: true });
  const far = cardOf(slab.messages, FAR), wfar = cardOf(whole, FAR);
  const asks = asksOf(pool, n0);
  ok(!!far && far.status === 'complete' && J(toolView(far)) === J(toolView(wfar)) && asks === 1,
    `a call whose result lies ${c.mark.farResult - c.mark.farCall} lines below the slab is drawn WITH it, as the whole conversion draws it (${far && far.status}: «${far && far.content[0].output.split('\n')[0]}…»), one ask of the fold lane`, { slab: toolView(far), whole: toolView(wfar), asks });
  const plain = await svc.gapSlabAt(ref, fp, 0, to, { prefix: PREFIX });
  ok(J(slab.messages.map((m) => m.id)) === J(plain.messages.map((m) => m.id)) && slab.fromLine === plain.fromLine && slab.toLine === plain.toLine,
    `the answering line draws no card of its own: the slab's cards (${slab.messages.length}) and lines (${slab.fromLine}–${slab.toLine}) are the slab's`);
  const RED = serviceOf(loadAt(TS_PATH, anchored(TS_SRC, 'const open = results ? openCallsOf(records) : [];', 'const open = [];', 'the column cut')));
  const red = await RED.gapSlabAt(ref, fp, 0, to, { prefix: PREFIX, results: true });
  ok(!!cardOf(red.messages, FAR) && cardOf(red.messages, FAR).status === 'pending', `RED CONTROL — the column cut: the finished call is drawn «running…» (${cardOf(red.messages, FAR) && cardOf(red.messages, FAR).status})`);
  // THE DEVICE's ROAD UNCHANGED (r10571 (f)): its agent's own slab asks none (no `results`), its live tail says no far result
  const n1 = pool.seen.length, dev = await svc.gapSlabAt(ref, fp, 0, to, { prefix: 'gap' });
  const AG = read('src/agentd/agentd.js'), RT = read('src/routes/sessions.js');
  // road (B) (主开发 r10681): the machine's agent answers its slab by the shared gapSlabHere, which asks the column only when the hub asks
  // `results` (an agent that names gap-results: scripts/test-slab-device-results.mjs)
  const agentSlab = AG.includes("else if (m === 'gapSlab') result = await svc.gapSlabHere(ref, msg.params || {});") && TS_SRC.includes('const named = !!(p && p.results), t0 = Date.now();');
  const devFar = cardOf(dev.messages.map((m) => ({ ...m, id: m.id.replace(/^gap:/, `${PREFIX}:`) })), FAR);
  ok(asksOf(pool, n1) === 0 && !!devFar && devFar.status === 'pending' && agentSlab
    && AG.includes("t.mm = createMessageManager('claude', sid, { farResults: false });")
    && /cutKey, results: true, \.\.\.road\.opts \}\);/.test(RT) && TS_SRC.includes('ranges: true, seeded, keptFrom, rangeWaitMs, ceilLine, results: toLine <= ceilLine });'),
    'the device\'s road: a slab asked without `results` asks no column (and on the machine its agent asks one only when the hub asks results — road (B)), and its live tail says no far result; the hub\'s gap route asks with it, and E7\'s olderAt for a page it draws by E1');
  // E7's OLDER PAGE (olderAt): the column is asked only for a page E7 DRAWS by E1's slab (below the resident); inside it E1's answer is
  // refused by name (the page takes the road that can read) — a results' wait there would turn that refusal into the plain one
  const realConv = C.transcriptConvertAsync;
  try {
    C.transcriptConvertAsync = async () => ({ noPass: 'harness' });   // no pass here: E1's slab is the page's road
    const n = linesOf(fp).length, gap = { totalLines: n, tailStartLine: c.mark.p2 };
    const e7 = async (S) => { const a = pool.seen.length, inside = await S.olderAt(ref, fp, gap, { endLine: n, count: 6, prefix: PREFIX }), insideAsks = asksOf(pool, a);   // six: the page leaves the message it begins in, or before, to the page above, and the running call stays on it
      const b = pool.seen.length, below = await S.olderAt(ref, fp, gap, { endLine: to, count: to, prefix: PREFIX }); return { inside, insideAsks, belowAsks: asksOf(pool, b), far: cardOf(below.messages, FAR) }; };
    const e = await e7(svc);
    ok(e.inside.refused === 'range-not-ready' && e.insideAsks === 0 && e.belowAsks === 1 && !!e.far && e.far.status === 'complete',
      `E7's older page: inside the resident E1's answer is refused by name (${e.inside.refused}, why ${e.inside.why}) and no column is asked (${e.insideAsks}); below it the page E7 draws by E1 asks once (${e.belowAsks}) and draws the far call with its result (${e.far && e.far.status})`, { inside: e.inside, asks: [e.insideAsks, e.belowAsks] });
    const r7 = await e7(serviceOf(loadAt(TS_PATH, anchored(TS_SRC, 'results: toLine <= ceilLine });', 'results: true });', 'the column asked for every E7 page'))));
    ok(r7.insideAsks === 1, `RED CONTROL — the column asked for every E7 page: inside the resident it is asked for a slab that is refused anyway (${r7.insideAsks})`);
  } finally { C.transcriptConvertAsync = realConv; }
});

console.log('§5 STILL RUNNING, THEN APPENDED (r10571 (d)): a call no line answers stays «running…»; a result appended later reaches the drawn card');
await leg('§5', async () => {
  const c = sceneA(), fp = write('e-running', c.recs), L0 = linesOf(fp), from = c.mark.p2 - 3;   // the call before: a page leaves the message it begins in, or before, to the page above (a person's words do not end that look, r16150)
  const slab = await svc.gapSlabAt(ref, fp, from, L0.length, { prefix: PREFIX, results: true });
  const run = cardOf(slab.messages, RUN), col = C.transcriptFolds(fp, 'claude', { kind: 'resultLines', ids: [RUN], from: 0 });
  ok(!!run && run.status === 'pending' && J(toolView(run)) === J(toolView(cardOf(wholeOf(fp), RUN))) && J(col.open) === J([RUN]),
    `a call no line of the file answers (the column scanned to the end: open ${J(col.open)}) is drawn «running…», as the whole conversion draws it`);
  // THE HUB: its live window holds the lines after the slab (never the call): the appended result is said to the page by the call's id
  const rec = { parentUuid: null, isSidechain: false, uuid: U(9001), timestamp: iso(9001), sessionId: SID, type: 'user', message: { role: 'user', content: [{ tool_use_id: RUN, type: 'tool_result', content: 'done after ten minutes' }] } };
  const liveOf = (mm) => { const ops = []; mm.convertHistory(L0.slice(c.mark.last).map((l) => JSON.parse(l))); mm.onOp((op) => ops.push(op)); mm.processLive(JSON.parse(JSON.stringify(rec))); return ops.filter((o) => o.op === 'edit' && o.fields && o.fields.farResult); };
  const hub = liveOf(createMessageManager('claude', PREFIX, { threadId: SID })), dev = liveOf(createMessageManager('claude', PREFIX, { threadId: SID, farResults: false }));
  const MMred = loadAt(MM_PATH, anchored(MM_SRC, 'if (!pending) { if (emit && this._farResults) this._farResultEdit(tr, raw, pictureBase, pictureOrdinals); continue; }', 'if (!pending) continue;', 'the far result dropped'));
  const red = liveOf(new MMred.MessageManager(PREFIX, { threadId: SID }));
  const far = hub[0] && hub[0].fields.farResult;
  ok(hub.length === 1 && hub[0].id === `${PREFIX}:t:${RUN}` && !!far && far.toolCallId === RUN && far.output === 'done after ten minutes' && far.status === 'ok' && far.resultAt === Date.parse(iso(9001)) && dev.length === 0,
    `the hub's live window, meeting a result whose call it does not hold, says it by the call's id (${hub[0] && hub[0].id.slice(-8)}: «${far && far.output}», ${far && far.status}); a device's tail says nothing (${dev.length})`, hub);
  ok(red.length === 0, `RED CONTROL — the release's converter: the result is dropped (${red.length} edits) and the drawn card would stand «running…» for good`);
  // THE PAGE: the edit, never in the window's own array, completes the drawn gap card IN PLACE (src/lib/chat-view.js _onEditMessage →
  // src/lib/chat-view-seek.js _editGapCard), each read out of the page's own source
  fs.appendFileSync(fp, JSON.stringify(rec) + '\n');
  const wrun = cardOf(wholeOf(fp), RUN);
  const methodOf = (src, head, end) => { const i = src.indexOf(head), j = i < 0 ? -1 : src.indexOf(end, i); return j < 0 ? null : src.slice(i, j) + end.replace(/,?\n$/, ''); };
  const objOf = (...ms) => new Function(`return ({\n${ms.join(',\n')}\n});`)();
  const seekText = methodOf(SK_SRC, '    _editGapCard(id, fields) {\n', '\n  },\n'), editText = methodOf(CV_SRC, '  _onEditMessage(id, fields) {\n', '\n  }\n');
  const again = [methodOf(SK_SRC, '    _redrawGapCard(old, rec = old._gapRecord || old._rawMsg, { mark = old._gapMark } = {}) {\n', '\n    },\n'), methodOf(CV_SRC, '  _swapMessageEl(oldEl, newEl, id) {\n', '\n  }\n')];   // the one redraw, and the view's one swap
  const elOf = (msg) => {
    const el = { _rawMsg: msg, dataset: {}, isConnected: true, cls: new Set(['chat-gap-msg']), details: [{ open: false }, { open: false }], parent: null, get classList() { const c = this.cls; return { contains: (k) => c.has(k), add: (k) => { c.add(k); } }; },
      querySelectorAll(sel) { return sel === 'details' ? this.details : []; },
      replaceWith(n) { const K = this.parent.kids, i = K.indexOf(this); K[i] = n; n.parent = this.parent; n.isConnected = true; this.isConnected = false; this.parent = null; } };
    return el;
  };
  const page = (editSrc) => {
    const list = { kids: [], querySelectorAll(sel) { return sel === '.chat-gap-msg' ? this.kids.filter((e) => e.cls.has('chat-gap-msg')) : []; } };
    const mine = elOf(run); mine.dataset.gapId = run.id; mine._gapMark = 'drawn'; mine.details[0].open = true;
    const other = elOf({ ...run, id: `${PREFIX}:t:toolu_01E5zz0000000000000001`, toolCallId: 'toolu_01E5zz0000000000000001', content: [{ ...run.content[0], toolCallId: 'toolu_01E5zz0000000000000001' }] }); other.dataset.gapId = other._rawMsg.id;
    for (const e of [other, mine]) { e.parent = list; list.kids.push(e); }
    const view = Object.assign(objOf(seekText, editSrc, ...again), { _messageList: list, _messages: [], _renderGapMsg: (m) => elOf(m), _applyElementMarks: () => { }, _renderers: { addWrapToggles() { }, addOpenInEditorBtn() { } }, _trace: () => { } });
    view._onEditMessage(hub[0].id, hub[0].fields);
    return { list, mine, other, now: list.kids[1] };
  };
  const g = page(editText);
  ok(!!seekText && !!editText && again.every(Boolean) && g.now !== g.mine && J(toolView(g.now._rawMsg)) === J(toolView(wrun)) && g.now.dataset.gapId === run.id && g.now._gapMark === 'drawn' && g.now.details[0].open === true && g.list.kids[0] === g.other && g.other._rawMsg.status === 'pending',
    `the drawn card is completed IN PLACE — as the whole conversion of the grown file draws it (${g.now._rawMsg.status}: «${g.now._rawMsg.content[0].output}»), its place, its mark and its opened part kept; another call's card untouched`, { now: toolView(g.now._rawMsg), whole: toolView(wrun) });
  const r2 = page(anchored(editText, 'if (msgIdx < 0) { this._editGapCard?.(id, fields); return; }', 'if (msgIdx < 0) return;', 'the release\'s edit'));
  ok(r2.now === r2.mine && r2.now._rawMsg.status === 'pending', `RED CONTROL — the release's page: an edit for a card outside the window's array is dropped; the drawn card stays «running…» (${r2.now._rawMsg.status})`);
  const after = await svc.gapSlabAt(ref, fp, from, L0.length, { prefix: PREFIX, results: true });
  ok(J(toolView(cardOf(after.messages, RUN))) === J(toolView(wrun)), `the same page asked again draws it with its result (the column extended by the appended line: ${cardOf(after.messages, RUN) && cardOf(after.messages, RUN).status})`);
});

console.log('§6 PAST THE BOUND (r10571 (e)): the page is refused by name with its Retry, and the Retry is answered from what the column scanned');
await leg('§6', async () => {
  const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
  const c = sceneA({ fillers: 300 }), PAGE = { bytes: 4 * KiB, ms: 60000, chunk: 4 * KiB }, WAIT = 4;
  const press = async (fp, waitMs) => { try { return { slab: await svc.gapSlabAt(ref, fp, 0, c.mark.nearResult + 1, { prefix: PREFIX, results: true, rangeWaitMs: waitMs }) }; } catch (e) { return { code: (e && e.code) || String(e) }; } };
  const bytesOf = (X, fp) => X.transcriptFolds(fp, 'claude', { kind: 'status' }).stats.bytesRead;
  // the refused ask goes on in the worker: its pages end when no ask of the stand-in is in flight (each ask counted in and out)
  const settle = async (P) => { await sleep(10); for (let k = 0; k < 600; k++) { if (P.inflight === 0) return true; await sleep(25); } return false; };
  // ONE ROAD: the hub's own service; the slab's lines read by the reader (C) through a stand-in whose every ask waits WAIT ms, its pages
  // of PAGE; the column asked of the reader X (C itself, or a copy with its own stand-in of the same pace)
  const bound = async (X, tag) => {
    const timed = poolOf(C, { waitMs: WAIT }), P = X === C ? timed : poolOf(X, { waitMs: WAIT }), realAsk = C.transcriptFoldsAsync;
    C._setTranscriptPoolForTest(timed); C._setPageForTest(PAGE);
    if (X !== C) { X._setTranscriptPoolForTest(P); X._setPageForTest(PAGE); C.transcriptFoldsAsync = X.transcriptFoldsAsync; }
    try {
      const fp = write(`f-bound-${tag}`, c.recs), n = linesOf(fp).length, size = fs.statSync(fp).size;
      await svc.gapSlabAt(ref, fp, 0, c.mark.nearResult + 1, { prefix: PREFIX });   // the line index first, by the slab's own road (no `results`: no column asked)
      const a0 = asksOf(P), first = await press(fp, 30), firstAsks = asksOf(P, a0);
      const settled = await settle(P), st = X.transcriptFolds(fp, 'claude', { kind: 'status' });
      const b0 = bytesOf(X, fp), a1 = P.seen.length;
      const second = await press(fp, 60000);
      return { n, size, first, firstAsks, settled, columnTo: st.res ? st.res.to : null, second, secondAsks: asksOf(P, a1), secondBytes: bytesOf(X, fp) - b0 };
    } finally {
      if (X !== C) { C.transcriptFoldsAsync = realAsk; X._setTranscriptPoolForTest(null); X._setPageForTest(null); }
      C._setPageForTest(null); C._setTranscriptPoolForTest(pool);
    }
  };
  const g = await bound(C, 'g'), words = HC.slabFailedWords('range-not-ready');
  ok(g.first.code === 'range-not-ready' && /still being read/.test(String(words)) && read('src/routes/sessions.js').includes("const SEAM_CAUSES = new Set(['device-unreachable', 'transcript-unreadable', 'range-not-ready']);"),
    `past the page's own wait (placed: 30 ms; the column's ${g.n} lines in pages of ${PAGE.bytes / KiB} KiB, each ask ${WAIT} ms) the page is refused BY NAME (${g.first.code}) — never a card «running…»: the route answers its code and the page says «${words}» with its Retry`, g.first);
  const far = g.second.slab ? cardOf(g.second.slab.messages, FAR) : null;
  ok(g.settled && g.columnTo > c.mark.farResult && !!far && far.status === 'complete' && g.secondAsks === 1 && g.secondBytes < g.size / 8,
    `the Retry is answered from what the column scanned (the refused ask went on in the worker to its answer, line ${c.mark.farResult}: the column to ${g.columnTo}): one ask, ${g.secondBytes} bytes read of a ${g.size}-byte file, the far call drawn with its result (${far && far.status}; the first press saw ${g.firstAsks} ask${g.firstAsks === 1 ? '' : 's'} begin before its wait ended)`, { settled: g.settled, to: g.columnTo, asks: g.secondAsks, bytes: g.secondBytes, second: g.second.code || 'drawn' });
  // RED: a column BEGUN AGAIN at each ask (dropped when an ask is answered): the Retry pages the file from its first line again
  const X = codexOver(anchored(FOLDS_SRC, '    return { found: want.filter((id) => found.has(id)).map((id) => found.get(id)), open, unread, short: [...shortIds], scannedTo: c.to };\n', '    s.res = null; return { found: want.filter((id) => found.has(id)).map((id) => found.get(id)), open, unread, short: [...shortIds], scannedTo: c.to };\n', 'the column begun again'));
  const r = await bound(X, 'r');
  ok(r.first.code === 'range-not-ready' && r.settled && r.secondAsks > 4 && r.secondBytes > r.size / 2,
    `RED CONTROL — the column begun again at each ask: the Retry pages the file from its first line again (${r.secondAsks} asks, ${r.secondBytes} bytes of ${r.size})`, { asks: r.secondAsks, bytes: r.secondBytes, first: r.first, settled: r.settled });
});

console.log('§7 NOT A RESIDENT HISTORY (r10571 (a)): the column lives in the fold lane\'s worker, never in the hub\'s process; it keeps no words');
await leg('§7', () => {
  const ask = TS_SRC.slice(TS_SRC.indexOf('  async function slabResults('), TS_SRC.indexOf('  async function gapSlabAt('));
  const hubSrcs = ['src/transcript-service.js', 'src/routes/sessions.js', 'src/normalizers.js', 'src/message-manager.js', 'src/ws-handler.js'].map((f) => [f, read(f)]);
  const inHub = hubSrcs.filter(([, t]) => /\bresLines\(|\bresStep\(|\bresScan\(/.test(t)).map(([f]) => f);
  const resScan = FOLDS_SRC.slice(FOLDS_SRC.indexOf('  function resStep(s, ent, c, fd, first = false, end = ent.totalLines) {'), FOLDS_SRC.indexOf('  function status(fp) {'));
  ok(/require\('\.\/adapters\/codex\.js'\)\.transcriptFoldsAsync\(fp, norm\(ref\)\.backend \|\| 'claude', \{ kind: 'resultLines', ids, from \}\)/.test(ask) && inHub.length === 0
    && CX_SRC.includes("FOLDS.FOLD_OPS.has(op) ? FOLDS.laneOf(p && p.fp)") && FOLDS_SRC.includes("const FOLD_OPS = new Set(['gapInfo', 'lineRange', 'userTurns', 'folds']);"),
    'the hub asks the column through its fold op (src/adapters/codex.js transcriptFoldsAsync → the file\'s fold lane, a worker of the transcript pool); no hub source builds or reads it');
  ok(resScan.includes(RES_NEW) && !/toString\('(latin1|utf8)', a, e\)\)(?!, k\))/.test(resScan.replace("add(hash32(v.toString('latin1', a, e)), k)", '')) && FOLDS_SRC.includes('+ (s.res ? s.res.hash.byteLength + s.res.line.byteLength + 64 + (s.res.pre ? s.res.pre.hash.byteLength + s.res.pre.line.byteLength + 64 : 0) : 0)'),
    'what it keeps for each result: the id\'s 32-bit mark and its line (two typed arrays, 8 bytes an entry — no words, no record), counted in the worker\'s budget with the file\'s other folds (evicted least recently used first)');
});

// ── THE FOLLOW (主开发 r10682) ──
// a reader copy (X) answers the hub's result asks through its own stand-in; C itself through the suite's
const withReader = async (X, fn) => {
  if (X === C) return fn(pool);
  const realAsk = C.transcriptFoldsAsync, P = poolOf(X);
  X._setTranscriptPoolForTest(P); C.transcriptFoldsAsync = X.transcriptFoldsAsync;
  try { return await fn(P); } finally { C.transcriptFoldsAsync = realAsk; X._setTranscriptPoolForTest(null); }
};
// the eviction's in-pass test: now, this tip's (e3d534d18: a pending list read of every fold), and a column held by its cursor alone
const INPASS_NOW = '  const inPass = (s) => !s.done || [s.turns, s.cuts, s.ids].some((f) => !!f && (f.to < (s.entry ? s.entry.totalLines : Infinity) || f.pend.length > 0 || f.ri >= 0)) || (!!s.res && s.res.busy === true) || (!!s.rep && s.rep.todo !== null);';
const INPASS_TIP = '  const inPass = (s) => !s.done || [s.turns, s.cuts, s.ids, s.res].some((f) => !!f && (f.to < (s.entry ? s.entry.totalLines : Infinity) || f.pend.length > 0 || f.ri >= 0));';
const INPASS_CURSOR = '  const inPass = (s) => !s.done || [s.turns, s.cuts, s.ids, s.res].some((f) => !!f && (f.to < (s.entry ? s.entry.totalLines : Infinity) || (Array.isArray(f.pend) && f.pend.length > 0) || f.ri >= 0));';
const NOBODY = 'toolu_01E5f00000000000000000';   // a call no line of any scene answers: its ask follows the column to the file's end

console.log('§8 THE WALK (主开发 r10682, THE MUST): at the worker\'s ceiling the least recently used file goes and no op throws, whatever folds it holds');
await leg('§8', () => {
  const ROWS = ['turns', 'cuts', 'ids', 'res', 'rep'], STATES = ['absent', 'pass', 'finished'];
  // A FOLD ADDED LATER ENTERS THE WALK BY ITS ROW: every fold the store counts (countOf) and every fold the in-pass test reads is a row
  const between = (a, b) => { const i = FOLDS_SRC.indexOf(a), j = i < 0 ? -1 : FOLDS_SRC.indexOf(b, i); return j < 0 ? '' : FOLDS_SRC.slice(i, j); };
  const namesIn = (text, re, not) => [...new Set([...text.matchAll(re)].map((m) => m[1]))].filter((x) => !not.includes(x)).sort();
  const counted = namesIn(between('  const countOf = (s) =>', '  function account(s)'), /\(s\.(\w+) \? /g, ['off']);
  const passRead = namesIn(between('  const inPass = (s) =>', '  const held = (s) =>'), /\bs\.(\w+)/g, ['done', 'entry']);
  ok(J(counted) === J([...ROWS].sort()) && J(passRead) === J([...ROWS].sort()) && FOLDS_SRC.includes(INPASS_NOW),
    `the walk's rows are every fold a file holds — the folds the store counts (${counted.join(', ')}) and the folds the in-pass test reads (${passRead.join(', ')}): a fold added later enters the walk by its row, or this leg is red`, { counted, passRead });
  const LONG = sceneA({ fillers: 30 }).recs, OLD = write('h-walk-old', [...LONG, LONG[0], LONG[4], LONG[7]]), OTHERS = [write('h-walk-o1', sceneA({ fillers: 6 }).recs), write('h-walk-o2', sceneA({ fillers: 6 }).recs)];
  const THIRD = write('h-walk-third', sceneA({ fillers: 4 }).recs), want3 = refLine(linesOf(THIRD), FAR);
  const TINY = { bytes: 1, ms: 3600000, chunk: KiB };   // a page spent by its first window: the fold stays IN A PASS
  const fold = {
    turns: (F, fp) => F.turns(fp, { backend: 'claude', cand: (r) => !!r && r.type === 'user', judge: (r, k) => ({ line: k }) }),
    cuts: (F, fp) => F.cuts(fp),
    ids: (F, fp) => F.idLines(fp, U(1)),
    res: (F, fp) => F.resLines(fp, [NOBODY]),   // finished: followed to the file's end
    rep: (F, fp) => F.repeats(fp),   // three lines of the file stand in it twice
  };
  const combos = [];
  for (let i = 0; i < 243; i++) combos.push(Object.fromEntries(ROWS.map((r, k) => [r, STATES[Math.floor(i / 3 ** k) % 3]])));
  for (let i = combos.length - 1; i >= 0; i--) if (combos[i].rep !== 'absent' && combos[i].ids !== 'finished') combos.splice(i, 1);   // the second places are told from the whole id column
  // one combination: the old file's folds made first (least recently used), two other files indexed, then an op on a third under a
  // budget of the old file's and the third's own counted bytes (a dry store measures them) — the other files push the store over it
  const walkOne = (X, combo, shift) => {
    const make = (budget) => {
      const F = X.create({ budget });
      F.index(OLD);   // the line index whole first: the folds' own states are the walk's
      for (const r of ROWS) {
        if (combo[r] === 'finished') fold[r](F, OLD);
        else if (combo[r] === 'pass') X.paged(F, { page: TINY }, () => ({ result: fold[r](F, OLD) }));
      }
      for (const o of OTHERS) F.index(o);
      return F;
    };
    const third = (F) => X.paged(F, {}, () => ({ result: F.resLines(THIRD, [FAR]) }));
    const D = make(1e12); third(D);
    const budget = D.status(OLD).counted + D.status(THIRD).counted;
    const F = make(budget), st = F.status(OLD), lines = st.indexed.lines;
    const formed = ROWS.every((r) => (combo[r] === 'absent' ? st[r] === null : combo[r] === 'pass' ? !!st[r] && st[r].to < lines : !!st[r] && st[r].to === lines));
    const before = F.bytes();
    let out = null, threw = null;
    X._setForTest({ clockShift: shift });   // the minute of a pass in flight passed (the clock moved, never waited)
    try { out = third(F); } catch (e) { threw = (e && e.message) || String(e); } finally { X._setForTest({ clockShift: 0 }); }
    const r = out && out.result;
    return { combo: ROWS.map((k) => `${k}:${combo[k]}`).join(' '), res: combo.res, formed, threw, answered: !!r && Array.isArray(r.found) && r.found.length === 1 && r.found[0].line === want3,
      oldGone: !F.has(OLD), before, bytes: F.bytes(), budget };
  };
  const good = (g) => g.formed && !g.threw && g.answered && g.oldGone && g.bytes <= g.budget;
  const green = combos.map((cb) => walkOne(FOLDS, cb, 61000)), bad = green.filter((g) => !good(g));
  ok(bad.length === 0, `all ${green.length} combinations of the five folds (absent, in a pass, finished) on the least recently used file, the store pushed over its budget by two other files: an op on a third file answers, the old file is dropped and the bytes fall under the budget (e.g. ${green[80].combo}: ${green[80].before} → ${green[80].bytes} bytes, budget ${green[80].budget})`, bad.slice(0, 4));
  const RED = loadAt(FOLDS_PATH, anchored(FOLDS_SRC, INPASS_NOW, INPASS_TIP, 'this tip\'s in-pass test'));
  const red = combos.map((cb) => walkOne(RED, cb, 61000)), threw = red.filter((g) => g.threw);
  ok(threw.length > 0 && threw.every((g) => g.res === 'finished' && !g.oldGone && !g.answered),
    `RED CONTROL — this tip's in-pass test (a pending list read of every fold): ${threw.length} of ${red.length} combinations throw, each with a finished column («${threw[0] && threw[0].threw}»), the op's answer lost and the old file kept`, red.filter((g) => g.res === 'finished').map((g) => [g.combo, !!g.threw]).slice(0, 9));
  // A COLUMN AT REST NEVER HOLDS ITS FILE: its ask answered mid-file (the scan stopped there), the file goes at the ceiling inside its minute
  const atRest = (X) => {
    X._setForTest({ chunk: KiB });
    try {
      const make = (budget) => { const F = X.create({ budget }); F.index(OLD); const r = F.resLines(OLD, [NEAR]); for (const o of OTHERS) F.index(o); return { F, r }; };
      const d = make(1e12); X.paged(d.F, {}, () => ({ result: d.F.resLines(THIRD, [FAR]) }));
      const budget = d.F.status(OLD).counted + d.F.status(THIRD).counted - 1;   // the old file's and the third's bytes are one more than it
      const { F, r } = make(budget), st = F.status(OLD);
      X.paged(F, {}, () => ({ result: F.resLines(THIRD, [FAR]) }));
      return { found: r.found.length, to: st.res.to, lines: st.indexed.lines, oldGone: !F.has(OLD), bytes: F.bytes(), budget };
    } finally { X._setForTest({ chunk: null }); }
  };
  const a = atRest(FOLDS), ar = atRest(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, INPASS_NOW, INPASS_CURSOR, 'a column held by its cursor')));
  ok(a.found === 1 && a.to < a.lines && a.oldGone && a.bytes <= a.budget, `a column at rest (its ask answered at line ${a.to} of ${a.lines}: the scan stopped there) never holds its file — dropped at the ceiling inside its minute, the bytes under the budget`, a);
  ok(ar.found === 1 && ar.to < ar.lines && !ar.oldGone && ar.bytes > ar.budget, `RED CONTROL — a column held by its cursor (not at the file's end): the file is kept for a scan no one runs, the bytes over the budget (${ar.bytes} > ${ar.budget})`, ar);
  // A SCAN IN FLIGHT IS HELD within its minute: the next page goes on where it stopped (two pages in turn never undo each other)
  const inFlight = (X) => {
    const make = (budget) => { const F = X.create({ budget }); F.index(OLD); X.paged(F, { page: TINY }, () => ({ result: fold.res(F, OLD) })); for (const o of OTHERS) F.index(o); return F; };
    const D = make(1e12); X.paged(D, {}, () => ({ result: D.resLines(THIRD, [FAR]) }));
    const budget = D.status(OLD).counted + D.status(THIRD).counted - 1;
    const F = make(budget), to0 = F.status(OLD).res.to;
    X.paged(F, {}, () => ({ result: F.resLines(THIRD, [FAR]) }));
    const kept = F.has(OLD), builds0 = F.stats.builds;
    X.paged(F, { page: TINY }, () => ({ result: fold.res(F, OLD) }));
    const st = F.status(OLD);
    return { kept, to0, to1: st.res ? st.res.to : -1, rebuilt: F.stats.builds - builds0 };   // -1: no column yet (the file's index began again)
  };
  const f = inFlight(FOLDS), fr = inFlight(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    } catch (e) { paging = !!e && e.code === MORE; throw e; } finally { c.busy = paging; fs.closeSync(fd); }\n', '    } catch (e) { paging = !!e && e.code === MORE; throw e; } finally { c.busy = false; fs.closeSync(fd); }\n', 'a scan in flight never marked')));
  ok(f.kept && f.rebuilt === 0 && f.to1 > f.to0, `a scan in flight (a page spent at line ${f.to0}) is held at the ceiling within its minute, and its next page goes on from there (to ${f.to1}), the file not built again`, f);
  ok(!fr.kept && fr.rebuilt === 1 && fr.to1 < fr.to0, `RED CONTROL — a scan in flight never marked: the file is dropped between two pages and its next page begins it all again (the file built again: ${fr.rebuilt}; its index paged first)`, fr);
});

console.log('§9 NOT READ IS NEVER «RUNNING» (r10682 R2): a line read back SHORT refuses the page by name; a line past the bound stays as the whole draws it');
await leg('§9', async () => {
  const c = sceneA(), fp = write('i-short', c.recs), L = linesOf(fp), to = c.mark.nearResult + 1;
  const at = L.slice(0, c.mark.farResult).reduce((a, l) => a + Buffer.byteLength(l) + 1, 0), len = Buffer.byteLength(L[c.mark.farResult]) + 1;
  const press = async () => { try { return { slab: await svc.gapSlabAt(ref, fp, 0, to, { prefix: PREFIX, results: true }) }; } catch (e) { return { code: (e && e.code) || String(e) }; } };
  // the file changed between the scan and the read-back: the answering line's read ends where the line begins (as a cut file's read)
  const shortRead = (X) => withReader(X, async () => {
    X.transcriptFolds(fp, 'claude', { kind: 'resultLines', ids: [NOBODY], from: 0 });   // the column whole first: no window is read under the cut
    const realRead = fs.readSync;
    fs.readSync = function (fd, buf, off, n, pos) { return typeof pos === 'number' && pos >= at && pos < at + len ? 0 : realRead.apply(fs, arguments); };
    let first; try { first = await press(); } finally { fs.readSync = realRead; }
    return { first, retry: await press() };
  });
  const g = await shortRead(C), gFar = g.retry.slab ? cardOf(g.retry.slab.messages, FAR) : null;
  ok(g.first.code === 'range-not-ready' && !!gFar && gFar.status === 'complete',
    `the answering line read back short (the file changed under the read): the page is refused BY NAME (${g.first.code}: «still being read», its Retry), never drawn «running…»; the Retry draws it (${gFar && gFar.status})`, g.first);
  const r = await shortRead(codexOver(anchored(FOLDS_SRC, 'catch (e) { if (e && e.code === SHORT) { shortIds.add(id); continue; } throw e; }', 'catch (e) { if (e && e.code === SHORT) { past.get(id).push(k); continue; } throw e; }', 'a short read put with the unread (this tip)')));
  const rFar = r.first.slab ? cardOf(r.first.slab.messages, FAR) : null;
  ok(!r.first.code && !!rFar && rFar.status === 'pending', `RED CONTROL — a short read put with the lines past the bound (this tip): the page is drawn, the finished call «running…» with nothing said (${rFar && rFar.status})`, r.first.code || 'drawn');
  // THE UNREAD PATH, as R2 leaves it: a candidate past the LINE BOUND is never read — the call stays as the whole conversion draws such
  // a line (its result «not read»: the call «running…»), the page drawn, never refused
  const u = sceneA({ farWords: 'z'.repeat(3000) }), fpU = write('i-past-bound', u.recs), toU = u.mark.nearResult + 1;
  FOLDS._setForTest({ line: 2048 });
  try {
    const col = C.transcriptFolds(fpU, 'claude', { kind: 'resultLines', ids: [FAR], from: toU });
    const slab = await svc.gapSlabAt(ref, fpU, 0, toU, { prefix: PREFIX, results: true }), far = cardOf(slab.messages, FAR);
    ok(J(col.unread) === J([{ id: FAR, lines: [u.mark.farResult] }]) && J(col.short) === '[]' && col.found.length === 0 && !!far && far.status === 'pending',
      `a result line past the line bound (${linesOf(fpU)[u.mark.farResult].length} bytes against a bound handed at 2048) is never read (unread: line ${u.mark.farResult}) — the page drawn, the call «running…», as the whole conversion leaves a line it does not read`, col);
  } finally { FOLDS._setForTest({ line: null }); }
});

console.log('§10 A CARD NEVER NAMES ANOTHER CALL\'S PICTURE (r10682 R3): one record answers two asked calls, a picture in each');
await leg('§10', async () => {
  const P1 = 'toolu_01E5d00000000000000001', P2 = 'toolu_01E5d00000000000000002', c = maker();
  const pic = (t, data) => [{ type: 'text', text: t }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data } }];
  c.person('two shots', 'p1'); c.call(P1, 'shot one', 'c1'); c.call(P2, 'shot two', 'c2');
  for (let i = 0; i < 6; i++) { c.text(`a note ${i}`); c.call(fill(100 + i), `echo ${i}`); c.result(fill(100 + i), `${i}`); }
  c.raw({ ...c.base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: P1, type: 'tool_result', content: pic('one', 'iVBORw0KGgoAAAA1') }, { tool_use_id: P2, type: 'tool_result', content: pic('two', 'iVBORw0KGgoBBBBBBBB2') }] } }, 'both');
  c.text('both taken', 'last');
  const fp = write('j-pictures', c.recs), whole = wholeOf(fp);
  const viewOf = (msgs) => [P1, P2].map((id) => { const m = cardOf(msgs, id), b = m && m.content && m.content[0]; return { id: id.slice(-1), status: m && m.status, output: b ? b.output : null, pics: b && Array.isArray(b.images) ? b.images.map((x) => x.place || null) : null }; });
  const drawn = (X) => withReader(X, async () => viewOf((await svc.gapSlabAt(ref, fp, 0, c.mark.c2 + 1, { prefix: PREFIX, results: true })).messages));
  const g = await drawn(C), w = viewOf(whole);
  ok(J(g) === J(w) && !!w[0].pics && !!w[1].pics && w[0].pics[0].n === 0 && w[1].pics[0].n === 1 && w[0].pics[0].key === w[1].pics[0].key && g.every((x) => x.status === 'complete'),
    `one record answering both asked calls (line ${c.mark.both}), a picture in each: each card carries its own words and names its own picture (${g[0].pics && g[0].pics[0].n}, ${g[1].pics && g[1].pics[0].n} in the record), as the whole conversion draws them`, { slab: g, whole: w });
  const r = await drawn(loadAt(CX_PATH, anchored(CX_SRC, 'if (!mine && b.tool_use_id === x.id) { mine = { ...b }; n0 = n; }', 'if (!mine && b.tool_use_id === x.id) { mine = { ...b }; }', 'the block handed without its ordinal')));
  ok(!!r[1].pics && r[1].pics[0].n === w[0].pics[0].n, `RED CONTROL — the block handed alone without its ordinal: the second call's card names picture ${r[1].pics && r[1].pics[0].n}, the FIRST call's`, r);
  // r10747 (3): the ordinal rides BESIDE the record from the worker and the tree's own symbol on the hub — no stored record can carry it
  // (a field of that name in a transcript numbers nothing) and no view shows it
  const handed = C.transcriptFolds(fp, 'claude', { kind: 'resultLines', ids: [P1, P2], from: c.mark.c2 + 1 }), slabNow = await svc.gapSlabAt(ref, fp, 0, c.mark.c2 + 1, { prefix: PREFIX, results: true });
  const P3 = 'toolu_01E5d00000000000000003', cs = maker();
  cs.person('a stored field', 'p1'); cs.call(P3, 'shot three', 'c3');
  cs.raw({ ...cs.base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: P3, type: 'tool_result', __n0: 5, content: pic('three', 'iVBORw0KGgoCCCC3') }] } }, 'res3');
  const fps = write('j-stored-n0', cs.recs), placeOf = (msgs) => { const m = cardOf(msgs, P3), b = m && m.content && m.content[0]; return b && Array.isArray(b.images) && b.images[0] && b.images[0].place ? b.images[0].place.n : null; };
  const MMtip = loadAt(MM_PATH, anchored(MM_SRC, 'if (Number.isInteger(b[PICTURE_N0]) && b[PICTURE_N0] >= 0) n = b[PICTURE_N0];', 'if (Number.isInteger(b.__n0) && b.__n0 >= 0) n = b.__n0;', 'the ordinal read from a stored field (this tip)'));
  const mmTip = new MMtip.MessageManager(PREFIX, { threadId: SID }); mmTip.convertHistory(linesOf(fps).map((l) => JSON.parse(l)));
  const stored = placeOf(wholeOf(fps)), storedTip = placeOf(mmTip.messages);
  ok(J(handed.found.map((x) => x.n0)) === '[0,1]' && handed.found.every((x) => !JSON.stringify(x.rec).includes('__n0')) && !JSON.stringify(slabNow.messages).includes('__n0') && stored === 0,
    `the ordinal rides beside the record from the worker (${J(handed.found.map((x) => x.n0))}) and the tree's own symbol on the hub: no handed record and no drawn card carries it, and a transcript's own field of that name numbers nothing (its picture ${stored})`);
  ok(storedTip === 5, `RED CONTROL — the ordinal read from a stored field (this tip): a transcript that carries it names picture ${storedTip}`);
});

console.log('§11 A PAGE IS NOT HELD FOR WHAT IT DID NOT ASK (r10682 R4): the scan stops where the ask is answered');
await leg('§11', () => {
  const CALL = 'toolu_01E5e00000000000000001', c = maker();
  c.person('one ask, then a long session', 'p1'); c.call(CALL, 'date', 'call'); c.result(CALL, 'Wed Dec  9', 'res');
  for (let i = 0; i < 400; i++) { c.text(`a note ${i} of a long session`); c.call(fill(200 + i), `echo ${i}`); c.result(fill(200 + i), `${i}`); }
  c.text('the end', 'last');
  const fp = write('k-next-line', c.recs), size = fs.statSync(fp).size, WIN = 4 * KiB;
  // the page ends between the call and its result (almost every upward page): the result is the slab's next line, `from` the slab's end
  const bytesFor = (M) => {
    M._setForTest({ chunk: WIN });
    try { const F = M.create(); F.index(fp); const b0 = F.stats.bytesRead, r = F.resLines(fp, [CALL], c.mark.call + 1); return { found: r.found.map((x) => x.line), bytes: F.stats.bytesRead - b0, to: F.status(fp).res.to }; }
    finally { M._setForTest({ chunk: null }); }
  };
  const g = bytesFor(FOLDS), lineLen = Buffer.byteLength(linesOf(fp)[c.mark.res]) + 1;
  ok(J(g.found) === J([c.mark.res]) && g.bytes <= WIN + lineLen && g.to < c.mark.last,
    `an ask whose result is the slab's next line reads ${g.bytes} bytes of a ${size}-byte file (one window of ${WIN} bytes and the line read back, ${lineLen}): bounded by the answer's place, never by the file — the column stays at line ${g.to}`, g);
  const r = bytesFor(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'if (want.every((id) => found.has(id) || shortIds.has(id))) break;', 'if (false) break;', 'the scan to the file\'s end before any answer (this tip)')));
  ok(J(r.found) === J([c.mark.res]) && r.bytes > size * 0.9, `RED CONTROL — the scan to the file's end before it answers (this tip): ${r.bytes} bytes of ${size} for the same answer`, r);
});

console.log('§12 ONE ASK IN FLIGHT A FILE (r10682 R6): a second press of the page joins the ask that goes on; another page\'s ask waits for it');
await leg('§12', async () => {
  const c = sceneA({ fillers: 300 }), PAGE = { bytes: 4 * KiB, ms: 60000, chunk: 4 * KiB }, WAIT = 4;
  // the asks end when none is in flight twice in a row (a driver's end and the next one's start are one turn apart)
  const settle = async (P) => { await sleep(10); for (let k = 0; k < 600; k++) { if (P.inflight === 0) { await sleep(50); if (P.inflight === 0) return true; } await sleep(25); } return false; };
  const run = async (T, tag) => {
    const S = serviceOf(T), P = poolOf(C, { waitMs: WAIT });
    C._setTranscriptPoolForTest(P); C._setPageForTest(PAGE);
    try {
      const fp = write(`l-one-ask-${tag}`, c.recs);
      await S.gapSlabAt(ref, fp, 0, c.mark.nearResult + 1, { prefix: PREFIX });   // the line index first (no `results`: no column asked)
      const press = async (to, waitMs) => { try { return { slab: await S.gapSlabAt(ref, fp, 0, to, { prefix: PREFIX, results: true, rangeWaitMs: waitMs }) }; } catch (e) { return { code: (e && e.code) || String(e) }; } };
      const a0 = P.seen.length;
      // two presses of ONE page at once (its line, its open call), then — while its ask goes on — one of another page (its end one line
      // earlier: two open calls)
      const [a, b] = await Promise.all([press(c.mark.nearResult + 1, 30), press(c.mark.nearResult + 1, 30)]);
      const d = await press(c.mark.nearCall + 1, 30);
      const settled = await settle(P);
      const drivers = new Set(P.seen.slice(a0).filter((x) => x.op === 'folds' && x.kind === 'resultLines').map((x) => x.call)).size;
      const retry = await press(c.mark.nearResult + 1, 60000), far = retry.slab ? cardOf(retry.slab.messages, FAR) : null;
      return { refused: [a.code, b.code, d.code], settled, drivers, resMax: P.resMax, far: far ? far.status : retry.code };
    } finally { C._setPageForTest(null); C._setTranscriptPoolForTest(pool); }
  };
  const g = await run(TSM, 'g');
  ok(g.refused.every((x) => x === 'range-not-ready') && g.settled && g.drivers === 2 && g.resMax === 1 && g.far === 'complete',
    `three presses past their wait (each refused by name): the second press of the same page joins the ask that goes on — ${g.drivers} drivers for the two pages, never two asks of the file's column in flight at once (${g.resMax}); the Retry draws the far call (${g.far})`, g);
  const r1 = await run(loadAt(TS_PATH, anchored(TS_SRC, 'if (cur && cur.key === key) p = cur.p;', 'if (false) p = cur.p;', 'no join')), 'r1');
  ok(r1.drivers === 3, `RED CONTROL — no join: each press adds a driver in the file's lane (${r1.drivers} for three presses)`, r1);
  const r2 = await run(loadAt(TS_PATH, anchored(TS_SRC, 'const before = cur ? cur.p.then(() => { }, () => { }) : Promise.resolve();', 'const before = Promise.resolve();', 'another page\'s ask not waiting')), 'r2');
  ok(r2.resMax === 2, `RED CONTROL — another page's ask not waiting: two asks of one column in flight at once (${r2.resMax})`, r2);
});

console.log('§13 THE BRANCHES NO LEG READ (r10682 SMALL), AND A LEG NOT FORMED COUNTED IN THE CLOSING LINE (R1)');
await leg('§13', () => {
  // (a) A LIVE EDIT OF A GAP CARD BY ITS OWN ID (no far result: the card the page drew under that id, merged in place)
  const methodOf = (src, head, end) => { const i = src.indexOf(head), j = i < 0 ? -1 : src.indexOf(end, i); return j < 0 ? null : src.slice(i, j) + end.replace(/,?\n$/, ''); };
  const objOf = (...ms) => new Function(`return ({\n${ms.join(',\n')}\n});`)();
  const seekText = methodOf(SK_SRC, '    _editGapCard(id, fields) {\n', '\n  },\n'), editText = methodOf(CV_SRC, '  _onEditMessage(id, fields) {\n', '\n  }\n');
  const again = [methodOf(SK_SRC, '    _redrawGapCard(old, rec = old._gapRecord || old._rawMsg, { mark = old._gapMark } = {}) {\n', '\n    },\n'), methodOf(CV_SRC, '  _swapMessageEl(oldEl, newEl, id) {\n', '\n  }\n')];   // the one redraw, and the view's one swap
  const elOf = (msg) => ({ _rawMsg: msg, dataset: {}, isConnected: true, cls: new Set(['chat-gap-msg']), details: [{ open: false }], parent: null, get classList() { const c = this.cls; return { contains: (k) => c.has(k), add: (k) => { c.add(k); } }; },
    querySelectorAll(sel) { return sel === 'details' ? this.details : []; },
    replaceWith(n) { const K = this.parent.kids, i = K.indexOf(this); K[i] = n; n.parent = this.parent; n.isConnected = true; this.isConnected = false; this.parent = null; } });
  const page = (seek) => {
    const list = { kids: [], querySelectorAll(sel) { return sel === '.chat-gap-msg' ? this.kids.filter((e) => e.cls.has('chat-gap-msg')) : []; } };
    const said = (k) => ({ id: `${PREFIX}:a:${k}`, role: 'assistant', status: 'complete', content: [{ type: 'text', text: `the words ${k}` }] });
    const mine = elOf(said('mine')), other = elOf(said('other'));
    mine.dataset.gapId = mine._rawMsg.id; mine._gapMark = 'drawn'; mine.details[0].open = true; other.dataset.gapId = other._rawMsg.id;
    for (const e of [other, mine]) { e.parent = list; list.kids.push(e); }
    const view = Object.assign(objOf(seek, editText, ...again), { _messageList: list, _messages: [], _renderGapMsg: (m) => elOf(m), _applyElementMarks: () => { }, _renderers: { addWrapToggles() { }, addOpenInEditorBtn() { } }, _trace: () => { } });
    view._onEditMessage(mine._rawMsg.id, { content: [{ type: 'text', text: 'the words edited' }] });
    return { mine, other, now: list.kids[1] };
  };
  const g = page(seekText);
  ok(!!seekText && !!editText && again.every(Boolean) && g.now !== g.mine && g.now._rawMsg.content[0].text === 'the words edited' && g.now._rawMsg.id === g.mine._rawMsg.id && g.now.dataset.gapId === g.mine.dataset.gapId && g.now._gapMark === 'drawn' && g.now.details[0].open === true && g.other._rawMsg.content[0].text === 'the words other',
    `a live edit of a drawn gap card by its own id: the card is redrawn in place with the edit («${g.now._rawMsg.content[0].text}»), its id, mark and opened part kept; another card untouched`);
  const gr = page(anchored(seekText, "if (String(old.dataset.gapId || '') !== String(id)) continue;", 'continue;', 'the own-id branch cut'));
  ok(gr.now === gr.mine && gr.now._rawMsg.content[0].text === 'the words mine', 'RED CONTROL — the own-id branch cut: the edit is dropped, the drawn card keeps its old words');
  // (b) THE COLUMN's FIRST SIZE IS COUNTED WHEN IT IS MADE (a page spent before its first doubling, or before the ask ends)
  const fp = write('m-first-size', sceneA({ fillers: 30 }).recs);
  const firstSize = (M) => {
    const F = M.create(); F.index(fp); const c0 = F.status(fp).counted;
    const out = M.paged(F, { page: { bytes: 1, ms: 3600000, chunk: KiB } }, () => ({ result: F.resLines(fp, [NOBODY]) }));
    return { more: !!(out && out.result && out.result.__foldMore), grew: F.status(fp).counted - c0 };
  };
  const s0 = firstSize(FOLDS), s1 = firstSize(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, 'account(s); }   // its first size counted when made', '}   // its first size counted when made', 'the first size counted only at the ask\'s end')));
  ok(s0.more && s0.grew === 2 * 1024 * 4 + 64, `the column's first size is counted when it is made: a page spent mid-scan leaves ${s0.grew} bytes counted (its two arrays and their frame)`, s0);
  ok(s1.more && s1.grew === 0, `RED CONTROL — the first size counted only at the ask's end: the column a page left in flight is uncounted (${s1.grew})`, s1);
  // (c) R1: A SKIP IS NEVER A GREEN — test-ax-budget ④f's NOT FORMED is a RED BY NAME since 主开发 r14340 (3) (its scene formed by
  // construction, r14346: the preload holds the seed's wait open), never a skip; the suite's closing line still names any skip
  const AX = read('scripts/test-ax-budget.mjs');
  ok(AX.includes('const notFormed = (why, detail) => check(`④f NOT FORMED — ${why}; ④c and ④d at the second landing place are not judged on a scene that did not form`, false, JSON.stringify(detail));')
    && !AX.includes('skipped.push(`④f') && AX.includes("const skipTail = skipped.length ? `, ${skipped.length} skipped: ${skipped.join('; ')}` : '';")
    && AX.includes('console.log(failed ? `\\n${failed} FAILED (${passed} passed${skipTail})` : `\\nALL PASS (${passed}${skipTail})`);'),
    'test-ax-budget ④f NOT FORMED is a red by name (r14340 (3)), never a skip; the suite\'s closing line names any skip («ALL PASS (N, k skipped: …)»), never a silent green');
  const HS = read('scripts/test-history-seam-heavy.mjs');
  ok(HS.includes("if (!formed) { skipped.push('③ NOT FORMED (this runner reads every mode)');") && HS.includes('console.log(counts.fail ? `\\n${counts.fail} FAILED (${counts.pass} passed${skipTail})` : `\\nALL PASS (${counts.pass}${skipTail})`);') && !/\nreport\(\);/.test(HS),
    'the same for this chain\'s other NOT FORMED: test-history-seam-heavy ③ (a runner that reads every mode) is counted and named in its closing line');
});

console.log('§14 EVERY PAGE OF A SCAN MOVES IT (主开发 r10747 (1)): a page the read-backs alone spend still takes its first step');
await leg('§14', () => {
  const c = sceneA({ fillers: 40 }), fp = write('n-every-page', c.recs);
  // the driver as src/adapters/codex.js foldedCall runs it, its page placed small (64 bytes): the confirmed answer's read-back alone
  // spends every page after the first
  const drive = (M, cap) => {
    M._setForTest({ chunk: KiB });
    try {
      const F = M.create(); F.index(fp);
      const tos = []; let out = null;
      for (let k = 0; k < cap; k++) {
        out = M.paged(F, { page: { bytes: 64, ms: 3600000 } }, () => ({ result: F.resLines(fp, [NEAR, FAR], 0) })).result;
        tos.push(F.status(fp).res.to);
        if (!out.__foldMore) break;
      }
      const more = out.__foldMore ? tos : tos.slice(0, -1);
      return { pages: tos.length, done: !out.__foldMore, found: out.found ? out.found.map((x) => x.id) : null, moved: more.every((t, i) => i === 0 || t > more[i - 1]), first: tos[0], last: tos[tos.length - 1], stuck: tos.length >= 50 && tos.slice(-50).every((t) => t === tos[tos.length - 1]) };
    } finally { M._setForTest({ chunk: null }); }
  };
  const g = drive(FOLDS, 2000);
  ok(g.done && J(g.found) === J([NEAR, FAR]) && g.moved, `a many-page ask whose confirmed answer's read-back spends every page: each page moves the column (${g.first} → ${g.last} in ${g.pages} pages) and the ask ends with both answers`, g);
  const r = drive(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    if (!first && pageSpent()) throw more(offs[c.to], size);\n', '    if (pageSpent()) throw more(offs[c.to], size);\n', 'a page spent by its reads takes no step (this tip)')), 60);
  ok(!r.done && r.stuck, `RED CONTROL — a page spent by its reads takes no step (this tip): once its first answer is confirmed, every page is asked again with the column at line ${r.last}, never moving (${r.pages} pages)`, r);
});

console.log('§15 A CALL NOTHING ANSWERS IS FOLLOWED TO THE END ONCE (主开发 r10747 (2)): an older page\'s ask scans only the stretch before the column and joins it');
await leg('§15', () => {
  const c = sceneA({ fillers: 120 }), fp = write('o-older-asks', c.recs), L = linesOf(fp), n = L.length;
  const at = (k) => L.slice(0, k).reduce((a, l) => a + Buffer.byteLength(l) + 1, 0);
  const froms = [Math.floor(n * 0.75), Math.floor(n * 0.5), Math.floor(n * 0.25)];   // three pages read upward, the newest first
  const asks = (M) => {
    M._setForTest({ chunk: KiB });
    try {
      const F = M.create(); F.index(fp);
      return froms.map((from) => { const b0 = F.stats.bytesRead, r = F.resLines(fp, [NOBODY], from), st = F.status(fp).res; return { from, bytes: F.stats.bytesRead - b0, open: J(r.open) === J([NOBODY]), col: [st.from, st.to] }; });
    } finally { M._setForTest({ chunk: null }); }
  };
  const g = asks(FOLDS);
  ok(g.every((x) => x.open) && g[0].bytes === at(n) - at(froms[0]) && g[1].bytes === at(froms[0]) - at(froms[1]) && g[2].bytes === at(froms[1]) - at(froms[2]) && J(g[2].col) === J([froms[2], n]),
    `a call nothing answers, asked from three pages read upward (lines ${froms.join(', ')}): the first follows it to the file's end (${g[0].bytes} bytes); each older one reads only the stretch from its own line to where the column began (${g[1].bytes}, ${g[2].bytes} bytes) and joins it — the column from line ${g[2].col[0]} to the end`, g);
  const r = asks(loadAt(FOLDS_PATH, anchored(FOLDS_SRC, '    else if (start < c.from && !(c.pre && c.pre.from <= start)) { c.pre = col(start); account(s); }\n', '    else if (start < c.from) { c = s.res = col(start); account(s); }\n', 'the column begun again for an older ask (this tip)')));
  ok(r[1].bytes === at(n) - at(froms[1]) && r[2].bytes === at(n) - at(froms[2]), `RED CONTROL — the column begun again for an older ask (this tip): each older page follows the call to the end again (${r[1].bytes}, ${r[2].bytes} bytes)`, r);
});
} finally { C._setTranscriptPoolForTest(null); C._setPageForTest(null); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
