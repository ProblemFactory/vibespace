#!/usr/bin/env node
// THE INCREMENTAL JSONL TAIL CACHE (perf lane chunk C, 2.369.167 — "an attach of
// a loaded session re-parses nothing it already holds").
//
// THE HOT PATH: every re-attach of a loaded chat session calls
// `sm.activePendingPermissions()` and `sm.chatStatus()`, i.e. SessionMessages
// `_ensureParsed` → `parseSessionJsonl`, SYNC on the server's loop. Its cache is
// keyed by (mtime, size), and a live conversation's transcript grows between any
// two attaches — so the whole 32 MiB tail was re-read and re-parsed every time
// to learn about the few KB the CLI had appended.
//
// THE FIX UNDER TEST (src/adapters/codex.js `readJsonlTail` + session-store's
// cache entry `{mtimeMs, size, ino, spanStart, spanEnd, messages, starts, …}`):
// a grown, append-only file is read from `spanEnd` to its end ONLY, whole lines
// are parsed and appended, the unterminated tail line is left for the next read,
// and head records slide out by their byte span exactly where readJsonlBounded's
// tail rule would cut them. Anything else (shrink, a replaced file, a rewritten
// byte under the probes) is today's full read.
//
// THE ORACLE is today's algorithm (2.369.160) copied verbatim below — NOT the
// module's own reader, so a bug shared by the new reader and a refactored
// readJsonlBounded cannot agree with itself.
//
// Legs (red on the unfixed code: it stamps no `srv-jsonl-parse-bytes` and reads
// the whole tail on every change):
//  (a) grow by 100 records ⇒ the second parse reads ONLY the appended bytes and
//      equals a fresh parse; (b) grow across the 34 MiB head+tail threshold and
//      further ⇒ the head slides, equal to a fresh tailOnly parse, bytes read =
//      the appended bytes; (c) shrink / replace ⇒ a full re-read, equal; (d) an
//      unterminated trailing line — invalid JSON excluded, then completed and
//      included ONCE; a VALID unterminated line included like the oracle does,
//      then terminated + followed and still included once; (e) same mtime+size ⇒
//      no read at all (same array); (f) an in-place rewrite of a head byte with a
//      larger size ⇒ a full re-read (the append-only check); (g) the async warm
//      (the attach entry point): worker-built entries are incremental-capable and
//      a small append is folded inline; (h) SessionMessages over the incremental
//      cache = SessionMessages over a cold cache (raw / chatStatus / pending
//      permissions), incl. the buffer-merge memo.
//  (i) E8 (b) (主开发 r12233 / r12261): the first load's bound (the held setting history.smallFirstLoad, wired
//      as the hub wires it): ONE reading for the file; the sync parse, a flip of the setting (one full read, never a
//      span of two bounds), the worker handed the bound, the unstamped gap meeting the resident, and an ask answered
//      before the smaller tail never pending again — each with its red.
//  (j) E8 (b)'s root (主开发 r12328): the small bound only where a seed is at hand, decided at the warm for every prefix that read the
//      conversation (never walked: today's bound; walked: 4 MiB; a second prefix with none: back to today's); the keep floor — each with its red.
//  (k) the root's law where the open is answered (主开发 r12347): a late seed, a standing decision with no seed (a kept state's long
//      rest, a bulk read after a pass let go), another inode read with no stat, the readers' set — each equal to the setting-off open, two reads at most.
// Run: node scripts/test-jsonl-incremental.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchHome, fixtureSid, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };

// the REAL home's project list, read BEFORE this process is re-homed — the per-suite
// census at the end proves the fixture never landed there (test-fixture-isolation (c))
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const { fixtureLitter } = require('../src/fixture-guard.js');
const home = scratchHome('jsonl-incr-home', fs);
const cleanup = () => { try { fs.rmSync(home, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
process.env.HOME = home;
os.homedir = () => home;

const metrics = [];
global.__vsMetric = (name, value) => metrics.push({ name, value });
const bytesSince = (mark) => metrics.slice(mark).filter((m) => m.name === 'srv-jsonl-parse-bytes').reduce((s, m) => s + m.value, 0);
const bytesStamps = (mark) => metrics.slice(mark).filter((m) => m.name === 'srv-jsonl-parse-bytes').length;

const store = require('../src/session-store.js');
const { SessionMessages } = store;
const clearCache = () => { if (typeof store.jsonlCacheClear === 'function') store.jsonlCacheClear(); };

const CWD = '/tmp/vs-jsonl-incr-cwd';
const PROJ = path.join(home, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
fs.mkdirSync(PROJ, { recursive: true });

// ── THE ORACLE: readJsonlBounded(tailOnly) + session-store's line parse, as of 2.369.160 ──
const HEAD = 2 * 1024 * 1024, TAIL = 32 * 1024 * 1024;
const oracle = (fp) => oracleAt(fp, TAIL);
// E8 (b) (section (i)): the same algorithm at another tail bound — the only change to the copy is that TAIL is its argument
function oracleAt(fp, TAIL) {
  const stat = fs.statSync(fp);
  let content;
  if (stat.size <= HEAD + TAIL) content = fs.readFileSync(fp, 'utf-8');
  else {
    const fd = fs.openSync(fp, 'r');
    try {
      const tailBuf = Buffer.alloc(TAIL);
      const tn = fs.readSync(fd, tailBuf, 0, TAIL, stat.size - TAIL);
      let tail = tailBuf.toString('utf-8', 0, tn);
      content = tail.slice(tail.indexOf('\n') + 1);
    } finally { fs.closeSync(fd); }
  }
  const messages = [];
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const msg = JSON.parse(trimmed);
      if (!(msg.parent_tool_use_id || msg.isSidechain)) messages.push(msg);
    } catch { }
  }
  return messages;
}
const same = (a, b) => a.length === b.length && JSON.stringify(a) === JSON.stringify(b);
const diffAt = (a, b) => { let i = 0; while (i < a.length && i < b.length && JSON.stringify(a[i]) === JSON.stringify(b[i])) i++; return `lengths ${a.length} vs ${b.length}, first difference at #${i}`; };

// ── records: a §1c-ish mix (prompts, tool calls + results, multibyte text, sidechain
// noise, a blank line and a garbage line now and then) ──
let seq = 0;
const ts = () => new Date(Date.UTC(2026, 8, 23, 0, 0, 0) + seq * 1000).toISOString();
function record(sid, padBytes = 600) {
  const i = seq++;
  const pad = 'p'.repeat(padBytes + (i * 37) % 400);
  switch (i % 7) {
    case 0: return { type: 'user', uuid: `u-${i}`, timestamp: ts(), sessionId: sid, message: { role: 'user', content: [{ type: 'text', text: `问题 ${i} ${pad}` }] } };
    case 1: return { type: 'assistant', uuid: `a-${i}`, timestamp: ts(), sessionId: sid, requestId: `req_${i}`, message: { id: `msg_${i}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: `toolu_${i}`, name: 'Bash', input: { command: `ls ${i}` } }] } };
    case 2: return { type: 'user', uuid: `r-${i}`, timestamp: ts(), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${i - 1}`, content: `out ${pad}` }] } };
    case 3: return { type: 'assistant', uuid: `s-${i}`, timestamp: ts(), sessionId: sid, isSidechain: true, parent_tool_use_id: `toolu_${i - 2}`, message: { id: `msg_s${i}`, role: 'assistant', content: [{ type: 'text', text: 'sidechain noise' }] } };
    case 4: return { type: 'assistant', uuid: `t-${i}`, timestamp: ts(), sessionId: sid, requestId: `req_${i}`, message: { id: `msg_${i}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `答案 ${i} марker ${pad}` }] } };
    case 5: return { type: 'system', subtype: 'stop_hook_summary', uuid: `y-${i}`, timestamp: ts(), sessionId: sid };
    default: return { type: 'attachment', uuid: `x-${i}`, timestamp: ts(), sessionId: sid, attachment: { type: 'hook_success', content: pad } };
  }
}
function lines(sid, n, padBytes) {
  let out = '';
  for (let k = 0; k < n; k++) {
    out += JSON.stringify(record(sid, padBytes)) + '\n';
    if (seq % 97 === 0) out += '\n';                 // a blank line
    if (seq % 211 === 0) out += '{"not json\n';     // a garbage line
  }
  return out;
}
function writeBig(fp, sid, targetBytes, padBytes = 4000) {
  const fd = fs.openSync(fp, 'w');
  let size = 0;
  while (size < targetBytes) { const chunk = lines(sid, 200, padBytes); fs.writeSync(fd, chunk); size += Buffer.byteLength(chunk); }
  fs.closeSync(fd);
}
const append = (fp, text) => fs.appendFileSync(fp, text);
// mtime granularity: a same-size same-mtime rewrite is the ONE case no stat can see;
// every leg that changes content moves the size, and (e) is the only same-stat leg
const parse = (sid) => store.parseSessionJsonl(sid, CWD);

// ── (a) grow by 100 records ──
{
  const sid = fixtureSid('c0a');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 6 * 1048576, 1200);
  const m0 = metrics.length;
  const t0 = performance.now(); const p1 = parse(sid); const cold = performance.now() - t0;
  ok(verdictOf(same(p1, oracle(fp))), `(a) cold parse equals the oracle (${p1.length} records, ${(fs.statSync(fp).size / 1048576).toFixed(1)} MB)`, diffAt(p1, oracle(fp)));
  const before = fs.statSync(fp).size;
  append(fp, lines(sid, 100, 800));
  const appended = fs.statSync(fp).size - before;
  const m1 = metrics.length;
  const t1 = performance.now(); const p2 = parse(sid); const warm = performance.now() - t1;
  ok(verdictOf(same(p2, oracle(fp))), `(a) after +100 records the cached parse equals a fresh parse (${p2.length} records)`, diffAt(p2, oracle(fp)));
  const read = bytesSince(m1);
  ok(bytesStamps(m1) === 1 && read === appended, `(a) the second parse read ONLY the appended bytes (srv-jsonl-parse-bytes ${read} = appended ${appended}; file ${fs.statSync(fp).size})`, { stamps: bytesStamps(m1), read, appended });
  ok(bytesSince(m0) - read === before, `(a) the cold parse stamped the whole file (${bytesSince(m0) - read} = ${before})`);
  ok(p2 !== p1 && p1.length < p2.length, '(a) a NEW array is returned (a caller holding the old one never sees it grow)');
  console.log(`    cold ${cold.toFixed(1)} ms · +100 records ${warm.toFixed(2)} ms`);
}

// ── (b) grow across the 34 MiB threshold, then further: the head slides ──
{
  const sid = fixtureSid('c0b');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, HEAD + TAIL - 1024 * 1024);            // 33 MiB: whole-file mode
  const p1 = parse(sid);
  ok(verdictOf(same(p1, oracle(fp))), `(b) whole-file mode (${(fs.statSync(fp).size / 1048576).toFixed(2)} MB) equals the oracle`, diffAt(p1, oracle(fp)));
  let s0 = fs.statSync(fp).size;
  append(fp, lines(sid, 400, 4000));                         // crosses 34 MiB ⇒ tail mode
  let appended = fs.statSync(fp).size - s0;
  let m = metrics.length;
  const p2 = parse(sid);
  const o2 = oracle(fp);
  ok(fs.statSync(fp).size > HEAD + TAIL && verdictOf(same(p2, o2)), `(b) crossing into tail mode (${(fs.statSync(fp).size / 1048576).toFixed(2)} MB): the head slid, equal to a fresh tailOnly parse (${p1.length} → ${p2.length} records)`, diffAt(p2, o2));
  ok(p2[0]?.uuid !== p1[0]?.uuid, `(b) the first record moved (${p1[0]?.uuid} → ${p2[0]?.uuid})`);
  ok(bytesSince(m) === appended, `(b) the slide read only the appended bytes (${bytesSince(m)} = ${appended})`);
  for (let round = 0; round < 3; round++) {
    s0 = fs.statSync(fp).size;
    append(fp, lines(sid, 150 + round * 90, 3000 + round * 1111));
    appended = fs.statSync(fp).size - s0;
    m = metrics.length;
    const p = parse(sid);
    const o = oracle(fp);
    ok(gateOf(same(p, o)) && bytesSince(m) === appended, `(b) tail mode, append round ${round + 1} (+${(appended / 1024).toFixed(0)} KB): equal to the oracle, read ${bytesSince(m)} bytes`, same(p, o) ? { read: bytesSince(m), appended } : diffAt(p, o));
  }
}

// ── (c) shrink / replace ⇒ full re-read ──
{
  const sid = fixtureSid('c0c');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 2 * 1048576, 900);
  parse(sid);
  // shrink: truncate to the first half, at a line boundary
  const buf = fs.readFileSync(fp);
  const cut = buf.indexOf(10, buf.length >> 1) + 1;
  fs.truncateSync(fp, cut);
  let m = metrics.length;
  let p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && bytesSince(m) === cut, `(c) truncated to ${cut} bytes: a full re-read (${bytesSince(m)} bytes), equal`, diffAt(p, oracle(fp)));
  // replace: a NEW file (new inode) that is LARGER and starts with the same bytes
  const tmp = fp + '.tmp';
  fs.writeFileSync(tmp, fs.readFileSync(fp).toString('utf-8').replace(/问题/, '问答') + lines(sid, 50, 900));
  fs.renameSync(tmp, fp);
  m = metrics.length;
  p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && bytesSince(m) === fs.statSync(fp).size, `(c) replaced by a larger file (new inode): a full re-read (${bytesSince(m)} bytes), equal`, diffAt(p, oracle(fp)));
  // rotate: the SAME inode rewritten from byte 0 with different, longer content
  fs.writeFileSync(fp, lines(sid, 3000, 500));
  m = metrics.length;
  p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && bytesSince(m) === fs.statSync(fp).size, `(c) rewritten in place from byte 0: a full re-read, equal (${p.length} records)`, diffAt(p, oracle(fp)));
}

// ── (d) the unterminated trailing line ──
{
  const sid = fixtureSid('c0d');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 1048576, 700);
  parse(sid);
  const rec = JSON.stringify({ type: 'user', uuid: 'partial-1', timestamp: ts(), sessionId: sid, message: { role: 'user', content: [{ type: 'text', text: '半行 partial марker' }] } });
  const half = Buffer.from(rec).subarray(0, 23);            // mid-record, mid-nothing-parseable
  append(fp, half);
  let p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && !p.some((r) => r.uuid === 'partial-1'), '(d) a half-written line is excluded (equal to the oracle)');
  append(fp, Buffer.from(rec).subarray(23));
  append(fp, '\n' + lines(sid, 5, 300));
  p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && p.filter((r) => r.uuid === 'partial-1').length === 1, '(d) completed on the next append: included exactly ONCE, equal to the oracle', diffAt(p, oracle(fp)));
  // a VALID record with no newline yet: the oracle parses it — so must we…
  const rec2 = JSON.stringify({ type: 'user', uuid: 'partial-2', timestamp: ts(), sessionId: sid, message: { role: 'user', content: [{ type: 'text', text: 'no newline yet 世界' }] } });
  append(fp, rec2);
  p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && p.filter((r) => r.uuid === 'partial-2').length === 1, '(d) a VALID unterminated line is included, as the oracle includes it');
  // …and when its newline and more records land, it is still there ONCE
  const m = metrics.length;
  const tailText = '\n' + lines(sid, 3, 300);
  append(fp, tailText);
  p = parse(sid);
  ok(gateOf(same(p, oracle(fp))) && p.filter((r) => r.uuid === 'partial-2').length === 1, '(d) terminated + followed: still exactly ONCE, equal to the oracle', diffAt(p, oracle(fp)));
  ok(bytesSince(m) === Buffer.byteLength(rec2) + Buffer.byteLength(tailText), `(d) the unterminated bytes are re-read, nothing else (${bytesSince(m)} bytes)`);
}

// ── (e) same mtime + size ⇒ no read ──
{
  const sid = fixtureSid('c0e');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 1048576, 700);
  const p1 = parse(sid);
  const m = metrics.length;
  const realRead = fs.readSync, realOpen = fs.openSync, realReadFile = fs.readFileSync;
  let reads = 0;
  fs.readSync = (...a) => { reads++; if (process.env.DBG) console.log(new Error().stack); return realRead(...a); };
  fs.readFileSync = (f, ...a) => { if (String(f).endsWith('.jsonl')) reads++; return realReadFile(f, ...a); };
  let p2;
  try { p2 = parse(sid); } finally { fs.readSync = realRead; fs.openSync = realOpen; fs.readFileSync = realReadFile; }
  ok(p2 === p1 && reads === 0 && bytesStamps(m) === 0, `(e) unchanged file: the cached array, zero reads, no metric (reads ${reads})`);
}

// ── (f) an in-place rewrite of a head byte + a larger size ⇒ full re-read ──
{
  const sid = fixtureSid('c0f');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 1048576, 700);
  parse(sid);
  const ino = fs.statSync(fp).ino;
  // the first record's text: `问题 0` → `问题 9` (same byte length, same inode)
  const fd = fs.openSync(fp, 'r+');
  const head = Buffer.alloc(400); fs.readSync(fd, head, 0, 400, 0);
  const at = head.indexOf(Buffer.from('问题 '));
  fs.writeSync(fd, Buffer.from('9'), 0, 1, at + Buffer.byteLength('问题 '));
  fs.closeSync(fd);
  append(fp, lines(sid, 20, 300));
  const m = metrics.length;
  const p = parse(sid);
  ok(fs.statSync(fp).ino === ino && gateOf(same(p, oracle(fp))) && bytesSince(m) === fs.statSync(fp).size, `(f) head byte rewritten + grown (same inode): a FULL re-read (${bytesSince(m)} bytes of ${fs.statSync(fp).size}), equal`, diffAt(p, oracle(fp)));
  ok(verdictOf(p[0]?.message?.content?.[0]?.text?.startsWith('问题 9')), '(f) the rewritten byte is visible (never the stale cached record)');
}

// ── (g) the async warm (the attach entry point) ──
{
  const sid = fixtureSid('c0a0');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 3 * 1048576, 900);
  clearCache();
  const warmed = await store.warmSessionJsonlAsync(sid, CWD);
  ok(warmed === true, '(g) the cold warm filled the cache (worker or inline)');
  let m = metrics.length;
  const p0 = parse(sid);
  ok(gateOf(same(p0, oracle(fp))) && bytesStamps(m) === 0, '(g) the sync parse after the warm is a hit, equal to the oracle');
  const s0 = fs.statSync(fp).size;
  append(fp, lines(sid, 40, 500));
  m = metrics.length;
  ok(await store.warmSessionJsonlAsync(sid, CWD) === true, '(g) the warm after an append succeeded');
  ok(bytesSince(m) === fs.statSync(fp).size - s0, `(g) …by reading only the appended bytes (${bytesSince(m)} = ${fs.statSync(fp).size - s0}) — a worker-built entry is incremental-capable`);
  m = metrics.length;
  const p1 = parse(sid);
  ok(gateOf(same(p1, oracle(fp))) && bytesStamps(m) === 0, '(g) and the sync parse after it is a hit, equal to the oracle');
}

// ── (h) SessionMessages over the incremental cache = over a cold cache ──
{
  const sid = fixtureSid('c0b0');
  const fp = path.join(PROJ, sid + '.jsonl');
  writeBig(fp, sid, 2 * 1048576, 900);
  // a live buffer: one record the JSONL has (dedups), a stdout-only init and result,
  // a pending permission request, a sidechain record (dropped)
  const lastUser = oracle(fp).filter((r) => r.type === 'user').pop();
  const buffer = [
    JSON.stringify(lastUser),
    JSON.stringify({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', slash_commands: ['a', 'b'] }),
    JSON.stringify({ type: 'control_request', request_id: 'rq-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'toolu_pending', input: { command: 'rm x' } } }),
    JSON.stringify({ type: 'result', subtype: 'success', session_id: sid }),
    JSON.stringify({ type: 'assistant', isSidechain: true, parent_tool_use_id: 'toolu_x', message: { id: 'msg_side', content: [] } }),
  ].join('\n') + '\n';
  const session = { claudeSessionId: sid, cwd: CWD, buffer, backend: 'claude', mode: 'chat' };
  const view = (sm) => JSON.stringify({ raw: sm.raw(), total: sm.total, status: sm.chatStatus(), perms: sm.activePendingPermissions(), pending: sm.pendingPermissions, tail: sm.tail(30) });
  new SessionMessages(session).raw();                       // cache warm
  append(fp, lines(sid, 60, 700));
  const warmView = view(new SessionMessages(session));
  const again = view(new SessionMessages(session));          // the merge memo (same jsonl, same buffer)
  clearCache();
  const coldView = view(new SessionMessages(session));
  ok(warmView === coldView, `(h) SessionMessages over the incremental cache = over a cold cache (raw/total/chatStatus/pending permissions/tail, ${warmView.length} bytes)`);
  ok(again === coldView, '(h) a second SessionMessages over the same jsonl + buffer (the merge memo) is identical too');
  const sm = new SessionMessages({ ...session, buffer: buffer + JSON.stringify({ type: 'control_request', request_id: 'rq-2', request: { subtype: 'can_use_tool', tool_name: 'Read', tool_use_id: 'toolu_pending2', input: {} } }) + '\n' });
  ok(!!sm.activePendingPermissions()['toolu_pending2'] && !!sm.activePendingPermissions()['toolu_pending'], '(h) a changed buffer is merged afresh (never the memo of the old one)');
  const sm2 = new SessionMessages(session);
  const perms = sm2.pendingPermissions; perms.injected = 1;
  ok(!('injected' in new SessionMessages(session).pendingPermissions), '(h) one instance mutating its pendingPermissions object never leaks into the next (per-instance copy)');
}

// ── (i) E8 (b) (主开发 r12233 / r12261): THE FIRST LOAD's BOUND — ONE READING (src/adapters/codex.js firstLoadTailOf), HANDED to the
// worker as data, CARRIED by the span. The setting history.smallFirstLoad is HELD (no row drawn): these legs wire it as the hub does
// (src/ws-handler.js wireFirstLoad), on with history.rangeCards; unwired = off = today's bytes. Each leg with its red. ──
{
  const CX = require('../src/adapters/codex.js');
  const J = JSON.stringify, SMALL = CX.SMALL_TAIL_BYTES;
  const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
  const MINE_ONLY = (k) => (k === 'history.smallFirstLoad' ? true : undefined);   // rangeCards off: every older page would be E1's slab
  try {
    const sid = fixtureSid('c0e8');
    const fp = path.join(PROJ, sid + '.jsonl');
    writeBig(fp, sid, 10 * 1048576, 1200);
    const size = fs.statSync(fp).size;
    // E8 (b)'s root (主开发 r12328): the small bound needs the warm's decision that a seed is at hand — (i) records it as the warm would
    // (its own legs are (j)'s), so these legs read the bound's plumbing alone
    CX.noteFirstLoad(fp, { ino: fs.statSync(fp).ino, small: true });
    // (i1) THE ONE READING
    const copy = path.join(home, 'remote-jsonl', 'h1', sid + '.jsonl'), rollout = path.join(home, '.codex', 'sessions', 'rollout-x.jsonl');
    CX.wireFirstLoad({ serverSetting: ON });
    const onRead = [CX.firstLoadTailOf(fp), CX.firstLoadTailOf(copy), CX.firstLoadTailOf(rollout)];
    CX.wireFirstLoad({ serverSetting: MINE_ONLY });
    const noRange = CX.firstLoadTailOf(fp);
    CX.wireFirstLoad({});
    const off = CX.firstLoadTailOf(fp);
    ok(SMALL === 4 * 1048576 && J(onRead) === J([SMALL, TAIL, TAIL]) && noRange === TAIL && off === TAIL,
      `(i) THE ONE READING: on, a claude transcript under ~/.claude/projects takes ${SMALL / 1048576} MiB; a file outside it (a paired machine's copy, a codex rollout) keeps ${TAIL / 1048576} MiB; with rangeCards off, or the setting off: ${TAIL / 1048576} MiB`, { onRead, noRange, off });
    // (i2) THE SYNC PARSE (the store's road on this loop) — RED: today's constant
    CX.wireFirstLoad({ serverSetting: ON });
    clearCache();
    let m = metrics.length;
    const p1 = parse(sid);
    const o4 = oracleAt(fp, SMALL), o32 = oracleAt(fp, TAIL);
    const red = CX.readJsonlTail(fp, null, { dropSubagent: true, tail: TAIL }).entry.messages;
    ok(size > HEAD + SMALL && size < HEAD + TAIL && same(p1, o4) && bytesSince(m) === SMALL && !same(red, o4) && same(red, o32),
      `(i) on: the sync parse of a ${(size / 1048576).toFixed(1)} MiB transcript reads its last ${SMALL / 1048576} MiB (${bytesSince(m)} bytes), equal to the oracle at that bound (${p1.length} records) — RED (today's constant): the file whole, ${red.length} records`, diffAt(p1, o4));
    // (i2b) ONLY THE FIRST LOAD RIDES IT: the head+tail road (readJsonlBounded with tailOnly false — the artifact registry's helper
    // reads) keeps today's window with the setting on — CONTRAST, computed, no copy built: the tail-only road beside it, the last 4 MiB
    const wholeText = fs.readFileSync(fp, 'utf-8'), headTail = CX.readJsonlBounded(fp, { tailOnly: false }), tailOnly = CX.readJsonlBounded(fp, { tailOnly: true });
    ok(headTail === wholeText && tailOnly.length < wholeText.length && Buffer.byteLength(tailOnly) <= SMALL,
      `(i) only the first load rides the bound: the head+tail road keeps today's window (the ${(size / 1048576).toFixed(1)} MiB file whole, ${headTail.length} characters) — CONTRAST, computed, no copy built (the tail-only road beside it): ${(Buffer.byteLength(tailOnly) / 1048576).toFixed(1)} MiB`);
    // (i3) A FLIP OF THE SETTING IS ONE FULL READ, NEVER A SPAN OF TWO BOUNDS — and (主开发 r12487 (c)) NEVER ON THE LOOP: the sync parse
    // reads nothing here and answers the copy it holds tagged behind its file; the warm reads the file once, whole, off the loop; the
    // next parse is a hit — RED: the span without its bound, taken as an append (below)
    const flip = async () => { let m0 = metrics.length; const tagged = parse(sid); const onLoop = bytesSince(m0); m0 = metrics.length; await store.warmSessionJsonlAsync(sid, CWD); const warmed = bytesSince(m0); m0 = metrics.length; const after = parse(sid); return { tagged: !!(tagged && tagged.notLoaded), onLoop, warmed, after, hit: bytesSince(m0) }; };
    CX.wireFirstLoad({});
    const f2 = await flip(), p2 = f2.after;
    ok(f2.tagged && f2.onLoop === 0 && f2.warmed === size && f2.hit === 0 && same(p2, o32), `(i) the setting off again: nothing read on the loop (${f2.onLoop} bytes; the copy answered tagged behind its file: ${f2.tagged}), one full read off the loop (${f2.warmed} of ${size} bytes), then the parse a hit (${f2.hit} bytes) equal to today's oracle (${p2.length} records)`, diffAt(p2, o32));
    let s0 = fs.statSync(fp).size;
    append(fp, lines(sid, 30, 500));
    let added = fs.statSync(fp).size - s0;
    m = metrics.length;
    const p3 = parse(sid);
    ok(same(p3, oracleAt(fp, TAIL)) && bytesSince(m) === added, `(i) …an append under the same bound reads only the appended bytes (${bytesSince(m)} = ${added})`);
    CX.wireFirstLoad({ serverSetting: ON });
    const f4 = await flip(), p4 = f4.after;
    ok(f4.tagged && f4.onLoop === 0 && f4.warmed === SMALL && f4.hit === 0 && same(p4, oracleAt(fp, SMALL)), `(i) on again: nothing read on the loop (${f4.onLoop} bytes, the copy tagged: ${f4.tagged}), one full read of the last ${SMALL / 1048576} MiB off the loop (${f4.warmed} bytes), then a hit equal to the oracle at that bound`, diffAt(p4, oracleAt(fp, SMALL)));
    const e4 = CX.readJsonlTail(fp, null, { dropSubagent: true, tail: SMALL }).entry;
    append(fp, lines(sid, 10, 400));
    const { tail: bound4, ...asToday } = e4;
    const honest = CX.readJsonlTail(fp, e4, { dropSubagent: true, tail: TAIL }), mixed = CX.readJsonlTail(fp, asToday, { dropSubagent: true, tail: TAIL });
    const o32b = oracleAt(fp, TAIL);
    ok(bound4 === SMALL && honest.mode === 'full' && same(honest.entry.messages, o32b) && mixed.mode === 'append' && !same(mixed.entry.messages, o32b),
      `(i) THE SPAN CARRIES ITS BOUND: a ${SMALL / 1048576} MiB span asked under ${TAIL / 1048576} MiB is a full read, equal to the oracle — RED (the span without its bound): taken as an append, ${mixed.entry.messages.length} records where the oracle has ${o32b.length}`, { bound4, honest: honest.mode, mixed: mixed.mode });
    // (i4) THE WORKER IS HANDED THE BOUND (it has no settings) — RED: the worker's op with none
    clearCache();
    const warmed = await store.warmSessionJsonlAsync(sid, CWD);
    m = metrics.length;
    const p5 = parse(sid);
    const o5 = oracleAt(fp, SMALL);
    const bare = await CX.transcriptWorkerCall('jsonlTail', { fp, dropSubagent: true }, () => null);
    const bareMsgs = bare && bare.entry ? bare.entry.messages : null;
    ok(warmed === true && same(p5, o5) && bytesStamps(m) === 0 && !!bareMsgs && !same(bareMsgs, o5) && same(bareMsgs, oracleAt(fp, TAIL)),
      `(i) THE WORKER IS HANDED THE BOUND: the warm's entry (read in the transcript worker) is the ${SMALL / 1048576} MiB one — the parse after it is a hit, equal to the oracle — RED (the worker's op with no bound handed): ${bareMsgs ? bareMsgs.length + ' records, the file whole' : 'no answer'}`, { warmed, stamps: bytesStamps(m) });
    // (i5) THE UNSTAMPED GAP MEETS THE RESIDENT — RED: the worker's gap info with no bound handed
    const sm = new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
    sm.raw();
    const st = sm._residentStart;
    const fileText = fs.readFileSync(fp, 'utf-8'), fileLines = fileText.split('\n');
    let stampLine = -1;
    if (st && Number.isFinite(st.byte)) { const head = fs.readFileSync(fp).subarray(0, st.byte); stampLine = 0; for (let i = head.indexOf(10); i >= 0; i = head.indexOf(10, i + 1)) stampLine++; }
    const kept = (l) => { const t = l.trim(); if (!t) return false; try { const r = JSON.parse(t); return !(r.parent_tool_use_id || r.isSidechain); } catch { return false; } };
    const unst = await CX.jsonlGapInfoAsync(fp, null);
    const stamped = st ? await CX.jsonlGapInfoAsync(fp, { ino: st.ino, byte: st.byte }) : null;
    const redGap = await CX.transcriptWorkerCall('gapInfo', { fp }, () => 'refused');
    const between = unst && stampLine >= 0 ? fileLines.slice(unst.tailStartLine, stampLine) : null;
    ok(stampLine > 0 && !!unst && unst.tailStartLine <= stampLine && !!between && !between.some(kept) && !!stamped && stamped.tailStartLine === stampLine && redGap === null,
      `(i) THE UNSTAMPED GAP MEETS THE RESIDENT: its tail start (line ${unst && unst.tailStartLine}) is the resident's first line (${stampLine}), or below it only lines the resident keeps no record of (${between ? between.length : '—'}); stamped, the same line — RED (the worker's gap info with no bound handed): ${redGap === null ? 'no gap at all, the file read as wholly resident: its ' + stampLine + ' lines above the resident never offered' : J(redGap)}`, { unst, stampLine, stamped: stamped && stamped.tailStartLine });
    // (i6) 主开发 r12261 (2): AN ASK WHOSE ANSWER LIES BEFORE THE SMALLER TAIL NEVER COMES BACK AS PENDING. The stdout ring
    // (src/chat-ring.js — the claude stream, a permission answer and the bypass mark all write through its one trim) keeps a SUFFIX
    // of the stream: past RING_MAX characters it keeps the newest RING_KEEP, cut at a line (owed queue records carried in front; a
    // control record is never owed) — so an ask still in the ring has every later record with it: the hub's own answer
    // (control_response, src/server/permission-answer.js) and the stdout copy of the tool's result
    {
      const RING = require('../src/chat-ring.js');
      const sid2 = fixtureSid('c0e9');
      const fp2 = path.join(PROJ, sid2 + '.jsonl');
      const ask = { type: 'assistant', uuid: 'a-old-ask', timestamp: ts(), sessionId: sid2, requestId: 'req_old_ask', message: { id: 'msg_old_ask', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_old_ask', name: 'Bash', input: { command: 'ls' } }] } };
      const res = { type: 'user', uuid: 'r-old-ask', timestamp: ts(), sessionId: sid2, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_old_ask', content: 'a b' }] } };
      fs.writeFileSync(fp2, lines(sid2, 50, 400) + J(ask) + '\n' + J(res) + '\n');
      const answerEnd = fs.statSync(fp2).size;
      while (fs.statSync(fp2).size - answerEnd < 6.5 * 1048576) append(fp2, lines(sid2, 200, 4000));
      CX.noteFirstLoad(fp2, { ino: fs.statSync(fp2).ino, small: true });   // the warm's decision, as in (i1)
      const after = fs.statSync(fp2).size - answerEnd;
      const rq = { type: 'control_request', request_id: 'rq-old-ask', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'toolu_old_ask', input: { command: 'ls' } } };
      const rs = { type: 'control_response', response: { subtype: 'success', request_id: 'rq-old-ask', response: { behavior: 'allow', updatedInput: { command: 'ls' } } } };
      const ring = [rq, rs, res].map((r) => J(r)).join('\n') + '\n', askAlone = J(rq) + '\n';
      const pend = (buffer) => { clearCache(); return Object.keys(new SessionMessages({ claudeSessionId: sid2, cwd: CWD, buffer, backend: 'claude', mode: 'chat' }).activePendingPermissions()); };
      CX.wireFirstLoad({ serverSetting: ON });
      const onRing = pend(ring), onAlone = pend(askAlone);
      CX.wireFirstLoad({});
      const offRing = pend(ring), offAlone = pend(askAlone);
      ok(after > HEAD + SMALL && J(onRing) === '[]' && J(offRing) === '[]' && J(offAlone) === '[]' && J(onAlone) === J(['toolu_old_ask']),
        `(i) 主开发 r12261 (2): an ask answered ${(after / 1048576).toFixed(1)} MiB before the end (past the ${SMALL / 1048576} MiB first load) stays answered with the setting on — the ring keeps a suffix (past ${RING.RING_MAX} characters the newest ${RING.RING_KEEP}, at a line), so the ask comes with its answer — RED (the tail as the only source: a ring holding the ask alone): pending again on, answered off`, { onRing, onAlone, offRing, offAlone, after });
    }
  } finally { CX.wireFirstLoad({}); }
}

// ── (j) E8 (b), THE ROOT (主开发 r12326 (1) way (i), r12328 D1–D5): THE SMALL BOUND ONLY WHERE A SEED IS AT HAND, decided at the warm
// for every prefix that read the conversation; the keep floor follows the first load's bound. The real convert worker walks; the kept
// states land in this run's own folder. Each leg with its red. ──
{
  const CX = require('../src/adapters/codex.js'), TS = require('../src/transcript-service.js'), KS = require('../src/kept-seed.js');
  const J = JSON.stringify, SMALL = CX.SMALL_TAIL_BYTES;
  const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
  const KEPT = path.join(home, 'kept-seeds-j');
  fs.mkdirSync(KEPT, { recursive: true });
  KS._setDirForTest(KEPT);
  const walkDone = async (fp, prefix, conv) => { const w = TS._walksForTest.WALKING.get(TS._walksForTest.walkKey(fp, prefix, conv)); if (w && w.done) await Promise.race([w.done.catch(() => { }), new Promise((r) => setTimeout(r, 60000))]); };
  try {
    CX.wireFirstLoad({ serverSetting: ON });
    const sid = fixtureSid('c0ea');
    const fp = path.join(PROJ, sid + '.jsonl');
    writeBig(fp, sid, 10 * 1048576, 1200);
    const size = fs.statSync(fp).size, st = fs.statSync(fp);
    // (j1) A CONVERSATION NEVER WALKED OPENS AS TODAY — CONTRAST, computed, no copy built: (b)'s rule alone (the small bound noted with no seed at hand, read back)
    clearCache();
    const atHand0 = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'w-live' });
    const w1 = await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'w-live', seen: true });
    let m = metrics.length;
    const p1 = parse(sid);
    const bound1 = CX.firstLoadTailOf(fp, st);
    CX.noteFirstLoad(fp, { ino: st.ino, small: true });
    const redBound = CX.firstLoadTailOf(fp, st);
    CX.noteFirstLoad(fp, { ino: st.ino, small: false });
    ok(atHand0 === false && w1 === true && bound1 === TAIL && same(p1, oracleAt(fp, TAIL)) && bytesStamps(m) === 0 && redBound === SMALL,
      `(j) A CONVERSATION NEVER WALKED OPENS AS TODAY: with the setting on and no seed at hand, the warm decides today's bound — the ${(size / 1048576).toFixed(1)} MiB file whole (${p1.length} records), the parse after it a hit — CONTRAST, computed, no copy built ((b)'s rule alone): the ${redBound / 1048576} MiB first load with no seed to number it`, { atHand0, w1, bound1 });
    // (j2) ITS WALK GOES ON AND KEEPS ITS STATE; THE NEXT OPEN WITH A SEED AT HAND READS 4 MiB — RED: the open before the walk ended
    const aw = await TS.attachWalk({ backend: 'claude', conv: sid, cwd: CWD, prefix: 'w-live', seen: true, rangeOn: true, fp });
    await walkDone(fp, 'w-live', sid);
    const atHand1 = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'w-live' });
    m = metrics.length;
    const w2 = await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'w-live', seen: true });
    const read2 = bytesSince(m);
    const p2 = parse(sid);
    ok(aw.walk === true && atHand1 === true && w2 === true && CX.firstLoadTailOf(fp, st) === SMALL && read2 === SMALL && same(p2, oracleAt(fp, SMALL)) && atHand0 === false,
      `(j) ITS WALK GOES ON (the attach's own walk, the convert worker's pass held): the next open under the same prefix has its seed at hand and reads the last ${SMALL / 1048576} MiB (${read2} bytes, one full read), equal to the oracle at that bound — RED (the same ask before the walk): no seed at hand, today's bound`, { aw, atHand1, w2, read2 });
    // (j3) D3: A SECOND PREFIX WITH NO SEED TURNS THE ENTRY BACK — one more read, never a worse open — RED: the first opener's word kept
    const gapAtHand = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'gap' });
    m = metrics.length;
    const w3 = await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'gap', seen: true });
    const read3 = bytesSince(m);
    const p3 = parse(sid);
    ok(gapAtHand === false && atHand1 === true && w3 === true && CX.firstLoadTailOf(fp, st) === TAIL && read3 === size && same(p3, oracleAt(fp, TAIL)),
      `(j) D3: a history view («gap») opening the same conversation with no seed of its own turns the entry back to today's bound — one full read (${read3} of ${size} bytes), the file whole for both — RED (the first opener's word kept): the live prefix alone has a seed at hand, the view would open on ${SMALL / 1048576} MiB unseeded`, { gapAtHand, w3, read3 });
    // (j4) D4: THE KEEP FLOOR FOLLOWS THE FIRST LOAD's BOUND — CONTRAST, computed, no copy built: today's floor (the wait's reach, the setting off)
    const floorOn = TS._walksForTest.keepOpt().floor;
    CX.wireFirstLoad({});
    const floorOff = TS._walksForTest.keepOpt().floor;
    ok(floorOn === CX.SMALL_WHOLE_BYTES && floorOn === 6 * 1048576 && floorOff > 50 * 1048576,
      `(j) D4: with the setting on a pass keeps a state for any file past ${floorOn / 1048576} MiB (the small bound's whole rule) — CONTRAST, computed, no copy built (today's floor, the wait's reach): ${(floorOff / 1e6).toFixed(0)} MB, so a conversation under it keeps no state across a restart`, { floorOn, floorOff });
  } finally { CX.wireFirstLoad({}); }
}

// ── (k) E8 (b), THE ROOT's LAW WHERE THE OPEN IS ANSWERED (主开发 r12347): with the setting on no open is worse than the same open with
// it off but for one bounded wait. seedAtHand is a forecast; src/transcript-service.js answerSmallOpen answers the open: a resident read
// under the small first load whose seed did not come is turned back (read once more under today's bound, the file marked late for the
// life). Each leg: the open's records equal the setting-off open's, at most two reads; its red the small resident unanswered. ──
{
  const CX = require('../src/adapters/codex.js'), TS = require('../src/transcript-service.js'), KS = require('../src/kept-seed.js');
  const SMALL = CX.SMALL_TAIL_BYTES;
  const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
  const KEPT = path.join(home, 'kept-seeds-k');
  fs.mkdirSync(KEPT, { recursive: true });
  KS._setDirForTest(KEPT);
  const walkDone = async (fp, prefix, conv) => { const w = TS._walksForTest.WALKING.get(TS._walksForTest.walkKey(fp, prefix, conv)); if (w && w.done) await Promise.race([w.done.catch(() => { }), new Promise((r) => setTimeout(r, 60000))]); };
  const recs = (sm) => JSON.stringify(sm.raw());
  /** every public reading the attach takes of a reader (r12356 (3)): its records, its count and tail, its status, streaming, task state,
   *  pending permissions, helpers' results, fromStart and its not-loaded word */
  const view = (sm) => JSON.stringify({ raw: sm.raw(), total: sm.total, tail: sm.tail(30), status: sm.chatStatus(), streaming: sm.isStreaming, tasks: sm.taskState(), perms: sm.activePendingPermissions(), pending: sm.pendingPermissions, helpers: sm.helperResults(), fromStart: sm.fromStart, notLoaded: sm.notLoaded || null });
  /** the setting-off open's records and readings (a fresh reader, today's bound) */
  const offOpen = async (sid) => { CX.wireFirstLoad({}); clearCache(); const sm = new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' }); await sm.rawAsync(); const r = recs(sm), v = view(sm); CX.wireFirstLoad({ serverSetting: ON }); clearCache(); return { recs: r, view: v }; };
  /** an open as the attach makes it: the reader's warm (its prefix, or a bulk read naming none), the seed asked when shown, then the answer */
  const openAs = async ({ sid, prefix, seen = true, boundMs = 0, bulk = false }) => {
    const sm = new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
    await sm.rawAsync(bulk ? { bulk: true } : { prefix, seen: seen === true });
    const wasSmall = sm.firstLoadSmall(), before = recs(sm);
    const args = { backend: 'claude', conv: sid, cwd: CWD, host: null, prefix, seen: seen === true, rangeOn: true, ...(boundMs ? { boundMs } : {}) };
    const ask = seen ? await TS.attachSeed({ ...args, stamp: store.residentStartOf(sm.raw()) }) : null;
    const askSeeded = !!(ask && ask.seed);
    const ans = await TS.answerSmallOpen({ sm, ask, args });
    return { wasSmall, before, askSeeded, ans, after: recs(sm), view: view(sm) };
  };
  try {
    CX.wireFirstLoad({ serverSetting: ON });
    // (k1) A SEED JUDGED AT HAND THAT COMES LATE (the convert lane held busy; its stand-in a wait bound of 1 ms) — RED: the small resident unanswered
    {
      const sid = fixtureSid('c0eb'), fp = path.join(PROJ, sid + '.jsonl');
      writeBig(fp, sid, 10 * 1048576, 1200);
      const st = fs.statSync(fp);
      await TS.attachWalk({ backend: 'claude', conv: sid, cwd: CWD, prefix: 'k-live', seen: true, rangeOn: true, fp });
      await walkDone(fp, 'k-live', sid);
      const forecast = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'k-live' });
      const off = await offOpen(sid);
      const m = metrics.length;
      const o = await openAs({ sid, prefix: 'k-live', boundMs: 1 });
      const reads = bytesStamps(m);
      await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'k-live', seen: true });
      const after = CX.firstLoadTailOf(fp, st);
      ok(forecast === true && o.wasSmall && !o.askSeeded && !!o.ans && o.after === off.recs && o.view === off.view && reads <= 2 && o.before !== off.recs && CX.firstLoadWasLate(fp) && after === TAIL,
        `(k) A SEED JUDGED AT HAND THAT COMES LATE: the forecast said at hand, the small resident's seed did not come (the lane busy) — the open is turned back and equals the setting-off open on EVERY public reading the attach takes (records, count, tail, status, streaming, task state, pending permissions, helpers' results, fromStart, its not-loaded word; ${reads} reads), and that file takes today's bound for the rest of the life whatever the next forecast says — RED (unanswered): a ${SMALL / 1048576} MiB resident, unseeded`, { forecast, wasSmall: o.wasSmall, askSeeded: o.askSeeded, reads, after, viewEqual: o.view === off.view });
    }
    // (k2) A DECISION STANDING WITH NO SEED BEHIND IT — a kept state with a long rest, or a bulk read after the held pass was let go: both
    // reach the open as a small resident whose seed does not come; here a standing small decision, a bulk read (it decides nothing) and an
    // unseen open (no seed asked, as a bulk resume's attach) — RED: the small resident unanswered
    {
      const sid = fixtureSid('c0ec'), fp = path.join(PROJ, sid + '.jsonl');
      writeBig(fp, sid, 10 * 1048576, 1200);
      const st = fs.statSync(fp);
      const off = await offOpen(sid);
      CX.noteFirstLoad(fp, { ino: st.ino, small: true });   // the forecast that stood (a kept state's, or a pass held then let go)
      const m = metrics.length;
      const o = await openAs({ sid, prefix: 'k-bulk', seen: false, bulk: true });
      const reads = bytesStamps(m);
      ok(o.wasSmall && !!o.ans && o.after === off.recs && o.view === off.view && reads <= 2 && o.before !== off.recs && !CX.firstLoadWasLate(fp),
        `(k) A DECISION STANDING WITH NO SEED BEHIND IT (a kept state with a long rest; a bulk read after the held pass was let go): the bulk read took the small bound, no seed came — the open is turned back and equals the setting-off open on every reading (${reads} reads), with NO late mark (it asked no seed: r12356 (1)) — RED (unanswered): the small resident, unseeded`, { wasSmall: o.wasSmall, reads });
    }
    // (k3) A DECISION FOR ANOTHER INODE, READ WITH NO STAT IN HAND (the op's word for the worker): the file replaced under the same path —
    // the worker compares the inode it was handed with its own stat and reads today's bound — RED: the op's word without its inode
    {
      const sid = fixtureSid('c0ed'), fp = path.join(PROJ, sid + '.jsonl');
      writeBig(fp, sid, 10 * 1048576, 1200);
      const stA = fs.statSync(fp);
      CX.noteFirstLoad(fp, { ino: stA.ino, small: true });
      const tmp = fp + '.new'; fs.copyFileSync(fp, tmp); fs.renameSync(tmp, fp);   // another inode, the same path and bytes
      const stB = fs.statSync(fp);
      const r = await CX.readJsonlTailAsync(fp, { dropSubagent: true });
      const bare = await CX.transcriptWorkerCall('jsonlTail', { fp, dropSubagent: true, tail: SMALL }, () => null);
      const whole = oracleAt(fp, TAIL);
      ok(String(stA.ino) !== String(stB.ino) && !!r && same(r.entry.messages, whole) && r.entry.tail === undefined && CX.spanBoundOk(r.entry, fp) && !!bare && !same(bare.entry.messages, whole),
        `(k) A DECISION FOR ANOTHER INODE: the op's word carries the inode it was decided for; the file replaced under it, the worker reads today's bound (the file whole, ${r && r.entry.messages.length} records) — RED (the word without its inode): ${bare ? bare.entry.messages.length : '—'} records, the small bound on a file nothing decided for`, { inoA: stA.ino, inoB: stB.ino });
    }
    // (k4) THE READERS' SET (r12347 (2)): a prefix whose window is gone stays in its conversation's set for the life (one entry a prefix
    // that opened it: the live window's session id, «gap» for views), so the small bound is not taken again unless it too has a seed at hand —
    // the safe direction. ITS OWN SCENE (主开发 r12487, adopted: never what (j) left): a fresh conversation walked under the live prefix, opened
    // by a view («gap», no seed of its own), the view gone, the live window alone opening it again. CONTRAST, computed — no copy is built:
    // the opener's own forecast says at hand, so the opener's prefix alone would take the small bound
    {
      const sid = fixtureSid('c0f2'), fp = path.join(PROJ, sid + '.jsonl');
      writeBig(fp, sid, 7 * 1048576, 1200);   // past the small bound's whole rule (6 MiB): the smallest file the leg can read
      const st = fs.statSync(fp);
      await TS.attachWalk({ backend: 'claude', conv: sid, cwd: CWD, prefix: 'k4-live', seen: true, rangeOn: true, fp });
      await walkDone(fp, 'k4-live', sid);
      clearCache();
      await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'gap', seen: true });   // a view opens it: «gap» has no seed of its own, and joins the set
      const viewBound = CX.firstLoadTailOf(fp, st);
      clearCache();   // the view is gone: its history let go
      const liveAtHand = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'k4-live' });
      await store.warmSessionJsonlAsync(sid, CWD, { prefix: 'k4-live', seen: true });
      ok(viewBound === TAIL && liveAtHand === true && CX.firstLoadTailOf(fp, st) === TAIL,
        `(k) THE READERS' SET (its own scene): the view («gap») that opened the conversation with no seed of its own read today's bound; it is gone, the live window alone opens it again with its seed at hand — today's bound still (the set keeps «gap» for the life: the safe direction) — CONTRAST, computed, no copy built (the opener's prefix alone): its own forecast says at hand (${liveAtHand}), which would read ${SMALL / 1048576} MiB`, { liveAtHand, viewBound });
    }
    // (k5) 主开发 r12356 (1): AN OPEN THAT WILL ASK NO SEED NEVER TAKES THE SMALL BOUND — an unseen first open with a seed at hand: one read,
    // today's bound, no mark; a later SHOWN cold open of the same file takes the small bound and is seeded — CONTRAST, computed, no copy
    // built: the forecast the decision would take were it not told the open is unseen
    {
      const sid = fixtureSid('c0ee'), fp = path.join(PROJ, sid + '.jsonl');
      writeBig(fp, sid, 10 * 1048576, 1200);
      const st = fs.statSync(fp);
      await TS.attachWalk({ backend: 'claude', conv: sid, cwd: CWD, prefix: 'k-u', seen: true, rangeOn: true, fp });
      await walkDone(fp, 'k-u', sid);
      const forecast = await TS.seedAtHand({ fp, st, conv: sid, prefix: 'k-u' });
      clearCache();
      let m = metrics.length;
      const u = await openAs({ sid, prefix: 'k-u', seen: false });
      const readsU = bytesStamps(m), boundU = CX.firstLoadTailOf(fp, st), markU = CX.firstLoadWasLate(fp);
      clearCache();   // its history let go: the next open is a cold one
      m = metrics.length;
      const v = await openAs({ sid, prefix: 'k-u', seen: true, boundMs: 60000 });   // a wide wait: the leg reads who takes the bound, never the machine's speed (a loaded box ran the 250 ms out)
      const readsV = bytesStamps(m);
      ok(forecast === true && !u.wasSmall && !u.ans && readsU === 1 && boundU === TAIL && !markU && v.wasSmall && v.askSeeded && !v.ans && readsV === 1,
        `(k) AN OPEN THAT ASKS NO SEED NEVER TAKES THE SMALL BOUND: an unseen first open with a seed at hand reads once, under today's bound, and marks nothing; a later SHOWN cold open of the same file takes the ${SMALL / 1048576} MiB first load and is seeded (one read each) — CONTRAST, computed, no copy built (the forecast alone, were the decision not told the open is unseen): at hand, the small bound for an open that asks no seed`, { forecast, readsU, boundU, markU, readsV, vSmall: v.wasSmall, vSeeded: v.askSeeded });
    }
    // (k6) 主开发 r12356 (2): A RE-ATTACH WHOSE HISTORY IS LOADED takes its reader's status facts (chatStatus reads its records' first
    // five for the init's commands and mode, isStreaming its last turn) — so that reader takes TODAY's bound, whatever the shared entry is
    // — CONTRAST, computed, no copy built: the same reader as a shown opener, the small resident's records
    {
      const sid = fixtureSid('c0ee'), fp = path.join(PROJ, sid + '.jsonl');
      const off = await offOpen(sid);
      const shown = await openAs({ sid, prefix: 'k-u', seen: true, boundMs: 60000 });   // the entry small again (a shown cold open, seeded; a wide wait as above)
      const m = metrics.length;
      const re = new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
      await re.rawAsync({ today: true });
      const reads = bytesStamps(m);
      ok(shown.wasSmall && !re.firstLoadSmall() && view(re) === off.view && reads === 1 && shown.after !== off.recs && !CX.firstLoadWasLate(fp),
        `(k) A RE-ATTACH WHOSE HISTORY IS LOADED reads its reader under today's bound (one read, no mark): every reading it takes equals the setting-off reader's — CONTRAST, computed, no copy built (the same reader as a shown opener): the ${SMALL / 1048576} MiB resident's records differ`, { reads, shownSmall: shown.wasSmall });
    }
  } finally { CX.wireFirstLoad({}); }
}

// ── (l) E8 (b), THE VIEW's OWN RESIDENT (主开发 r12487 (b), the full round's must): a read-only view drawn from the 4 MiB resident takes
// its offset pages over HTTP from a LATER read (src/transcript-service.js page → view → readView: a warm with no prefix, so no decision of
// its own), which stands under whatever bound the shared decision holds by then — once it turned, the page's offsets, counted in the 4 MiB
// list, index the 32 MiB one (cards of two reads). The law: A WINDOW's LATER PAGES ARE READ FROM THE RESIDENT THE WINDOW DREW — the view
// takes its resident's mark (residentMarkOf; src/ws-handler.js hands it only while the setting is on) and every page carries it back; the
// service refuses BY NAME where its read's resident differs. RED: a copy of the service without the comparison draws the other read's
// page at the view's offsets. ──
{
  const CX = require('../src/adapters/codex.js'), TS = require('../src/transcript-service.js');
  const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
  const idsOf = (ms) => (ms || []).map((m) => m && (m.uuid || m.id)).join(',');
  try {
    CX.wireFirstLoad({ serverSetting: ON });
    const sid = fixtureSid('c0f1'), fp = path.join(PROJ, sid + '.jsonl');
    writeBig(fp, sid, 7 * 1048576, 1200);   // past the small bound's whole rule (6 MiB), whole under today's: the two residents differ
    const st = fs.statSync(fp);
    const ref = () => ({ backend: 'claude', sessionId: sid, cwd: CWD, memo: {} });   // one request, one read (each page its own request)
    /** the scene on a service `T`: the view draws the 4 MiB resident (the decision small, as decideFirstLoad notes a shown open with its
     *  seed at hand); a page of it with its mark; then the shared decision turns (an unseen open of the same conversation notes today's
     *  bound) and the view asks its next page with the same mark — and an old page (no mark) the same offsets */
    const scene = async (T) => {
      const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SessionMessages(s), hosts: null });
      clearCache(); CX.noteFirstLoad(fp, { ino: st.ino, small: true });
      const v4 = await svc.view(ref()), mark4 = TS.residentMarkOf(v4.resident), n4 = v4.mm.total, at = Math.max(0, n4 - 120);
      const drawn = idsOf(v4.mm.slice(at, 20));
      const before = await svc.page(ref(), { offset: at, limit: 20, rs: mark4 });
      CX.noteFirstLoad(fp, { ino: st.ino, small: false });
      const after = await svc.page(ref(), { offset: at, limit: 20, rs: mark4 });
      const plain = await svc.page(ref(), { offset: at, limit: 20 });
      const v32 = await svc.view(ref()), mark32 = TS.residentMarkOf(v32.resident);
      const again = await svc.page(ref(), { offset: at, limit: 20, rs: mark32 });
      return { mark4, mark32, n4, n32: v32.mm.total, at, drawn, before: idsOf(before.messages), beforeRefused: before.refused || null, after, plain: idsOf(plain.messages), again: idsOf(again.messages), againRefused: again.refused || null };
    };
    const g = await scene(TS);
    let r = null;
    try { r = await scene(mutantCopies('jsonl-incr-view-resident', REPO).load('src/transcript-service.js', anchored(fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf-8'), "    if (typeof rs === 'string' && rs && v.read === true && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { messages: [], total: mm.total, refused: 'resident-moved' };", "    if (false) return { messages: [], total: mm.total, refused: 'resident-moved' };", 'the page with no comparison'), 'no-compare')); } catch (e) { r = { threw: String(e && e.message || e).slice(0, 200) }; }
    ok(g.mark4 !== 'whole' && g.mark4 !== g.mark32 && g.n4 < g.n32 && g.before === g.drawn && g.beforeRefused === null
      && g.after.refused === 'resident-moved' && Array.isArray(g.after.messages) && g.after.messages.length === 0 && g.plain !== g.drawn && g.again !== '' && g.againRefused === null
      && !!r && !r.threw && r.after && !r.after.refused && idsOf(r.after.messages) !== r.drawn,
      `(l) A VIEW's LATER PAGES ARE READ FROM THE RESIDENT IT DREW: the view drawn from the 4 MiB resident (${g.n4} messages) pages at offset ${g.at} with its mark — the page it drew (${g.before === g.drawn}); the shared decision turned (the entry read again under 32 MiB, ${g.n32} messages), its next page with the same mark is REFUSED BY NAME («${g.after.refused}», no message), where an ask with no mark (an old page, the setting off) is answered from the other read (its page the view's: ${g.plain === g.drawn}); a page with the new read's mark is answered — RED (the service without the comparison): ${r && r.threw ? 'threw ' + r.threw : `the moved page answered (${r && r.after ? r.after.messages.length : '?'} messages, the view's own: ${r && r.after ? idsOf(r.after.messages) === r.drawn : '?'})`} — cards of two reads`, { g: { ...g, after: { refused: g.after.refused, n: (g.after.messages || []).length } } });
    // the wiring (each a word handed on, never one spelling of its order): the view's answer carries the mark only while the setting is on
    // and never for a paired machine's copy; the route hands the page its `rs`; the page sends the mark it was handed and takes the refusal
    const WS = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf-8'), RT = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf-8'), CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf-8');
    const SL = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf-8');
    const wired = { mark: /const viewMark = !data\.host && require\('\.\/adapters\/codex\.js'\)\.smallFirstLoadOn\(\) \? /.test(WS) && WS.includes('...(viewMark ? { residentMark: viewMark } : {})'),
      route: /transcripts\.page\(ref, \{[^\n]*\brs: req\.query\.rs\b/.test(RT), mapRoute: /transcripts\.turnmap\(ref, [^\n]*\brs: req\.query\.rs\b/.test(RT), mapSends: CV.includes("${askedWith ? `&rs=${encodeURIComponent(askedWith)}` : ''}`)"), mapTakes: CV.includes("if (askedWith !== (this._residentMark || null) || copies !== (this._copyRedraws || 0)) return; if (d && d.refused === 'resident-moved') { this._residentMoved(askedWith); return; }"), late: /_residentMoved\(askedWith = this\._residentMark \|\| null\) \{\n\s*if \(askedWith !== \(this\._residentMark \|\| null\)\) return;/.test(CV), rescue: CV.includes("this.sessionId = viewId;\n      this._noteResidentMark(msg);"), saidTwice: CV.includes('if (this._residentRefused === this._residentMark) {'), jumpsDrop: CV.includes("if (movesAsked !== this._residentGen) { this._trace('jumpToIndex:moved'") && CV.includes("if (movesAsked !== this._residentGen) { this._trace('jumpToBottom:moved'"), markWhereReplaced: CV.includes('const replaced = !!(msg.messages?.length && this._reloadViewSlab(msg));') && CV.includes('if (replaced || !msg.historyNotLoaded) this._residentMovedFor = null;') && /this\._noteResidentMark\(msg\);[^\n]*\n\s*this\.loadHistory\(ms, msg\.totalCount, false, \{ chatStatus: msg\.chatStatus \}\);\n[^\n]*\n\s*return true;/.test(CV), markBeforeDraw: SL.indexOf('chatView._noteResidentMark?.(msg);') > 0 && SL.indexOf('chatView._noteResidentMark?.(msg);') < SL.indexOf('chatView.loadHistory(msg.messages, msg.totalCount, msg.isStreaming, msg);'), sends: CV.includes("if (askedWith) query.set('rs', askedWith);"), takes: CV.includes("data.refused === 'resident-moved') { this._residentMoved(askedWith);") };
    ok(Object.values(wired).every(Boolean), `(l) its wiring: the view's answer hands the mark only while the setting is on, never for a paired machine's copy (${wired.mark}); the route hands the page its mark (${wired.route}); the page sends the mark it holds (${wired.sends}) and a refusal re-draws the view from the read that stands (${wired.takes}); the minimap's one turn-map ask: the route hands it the mark (${wired.mapRoute}), the view sends it (${wired.mapSends}) and takes its refusal (${wired.mapTakes}), the mark noted before the first draw (${wired.markBeforeDraw}); A LATE ANSWER (主开发 r12649), asked under a mark the view no longer holds, moves nothing — every answer is tied to the mark it went out with (${wired.late}); r12651: THE RESCUE (every window after a hub restart) notes its mark before its draw (${wired.rescue}); one mark refused twice says a plain line with a way to try again (${wired.saidTwice}); the two jumps drop an answer out across a move of the view's resident (${wired.jumpsDrop}); a reload notes its mark only where it replaced the slab, and its answer lets the once-mark go but where a «not loaded» answer kept the slab (r12741 F3; ${wired.markWhereReplaced}); the read-only poll asks through the same page road, so its answers are tied too`, wired);
    // THE MINIMAP's ONE TURN-MAP ASK (主开发 r12646): a view's answer carries no turn map, so its minimap asks the route's once at its draw —
    // the same mark, the same compare: no markers placed in another read's list. RED, a real cut: a copy of the service whose turn map
    // compares nothing answers the other read's map
    const mapScene = async (T) => {
      const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SessionMessages(s), hosts: null });
      clearCache(); CX.noteFirstLoad(fp, { ino: st.ino, small: true });
      const v4 = await svc.view(ref()), mark4 = TS.residentMarkOf(v4.resident);
      const drawn = await svc.turnmap(ref(), { rs: mark4 });
      CX.noteFirstLoad(fp, { ino: st.ino, small: false });
      const after = await svc.turnmap(ref(), { rs: mark4 }), plain = await svc.turnmap(ref());
      return { drawn: JSON.stringify(drawn.turns || []), n4: (drawn.turns || []).length, drawnRefused: drawn.refused || null, after, plain: JSON.stringify(plain.turns || []) };
    };
    const mg = await mapScene(TS);
    let mr = null;
    try { mr = await mapScene(mutantCopies('jsonl-incr-view-map', REPO).load('src/transcript-service.js', anchored(fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf-8'), "    if (typeof rs === 'string' && rs && v.read === true && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { turns: [], total: mm.total, refused: 'resident-moved' };", "    if (false) return { turns: [], total: mm.total, refused: 'resident-moved' };", 'the turn map with no comparison'), 'no-map-compare')); } catch (e) { mr = { threw: String(e && e.message || e).slice(0, 200) }; }
    ok(mg.n4 > 0 && mg.drawnRefused === null && mg.after.refused === 'resident-moved' && Array.isArray(mg.after.turns) && mg.after.turns.length === 0 && mg.plain !== mg.drawn
      && !!mr && !mr.threw && mr.after && !mr.after.refused && (mr.after.turns || []).length > 0,
      `(l) THE MINIMAP's ONE TURN-MAP ASK carries the view's mark: its own map answered (${mg.n4} turns); the shared decision turned, the same mark REFUSED BY NAME («${mg.after.refused}», no marker), where an ask with no mark gets the other read's map (the view's own: ${mg.plain === mg.drawn}) — RED (the service whose turn map compares nothing): ${mr && mr.threw ? 'threw ' + mr.threw : `the moved map answered (${mr && mr.after ? (mr.after.turns || []).length : '?'} turns)`}`, { mg: { n4: mg.n4, after: { refused: mg.after.refused, n: (mg.after.turns || []).length } } });
    // r12651 M1, r12661: A MARKED ASK IS ANSWERED BY THE ROAD THE VIEW's OWN ANSWER TOOK (the store's read, a stopped conversation's shape),
    // never a live conversation's loaded list. The scene: the conversation live, its list loaded from the 32 MiB read and stamped by it; the
    // store's decision small since (the entry read again at another start — the case that would stand FOR GOOD beside the list); the view
    // drawn from the store's 4 MiB read. Its pages ANSWERED, the view's own (never refused for the list's other resident); the store's entry
    // turned to today's bound, the same mark REFUSED by name (never answered from the live list). RED 1 (the follow as built at cabe2cc3d:
    // the live road, compared with the list's own resident): the view's every page refused, a view that can no longer page; RED 2 (the
    // release: the live road, compared with nothing): answered from the live list at the view's offsets
    const liveScene = async (T) => {
      CX.noteFirstLoad(fp, { ino: st.ino, small: false }); clearCache();
      const sm32 = new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
      await sm32.rawAsync({}); const recs = sm32.raw();
      const live = { backend: 'claude', backendSessionId: sid, claudeSessionId: sid, cwd: CWD, host: null, _historyLoaded: true, _normalizer: require('../src/normalizers').createMessageManager('claude', 'live', { threadId: sid }), _residentStart: store.residentStartOf(recs) };
      await live._normalizer.convertHistoryAsync(recs);
      CX.noteFirstLoad(fp, { ino: st.ino, small: true }); clearCache();
      const plainSvc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SessionMessages(s), hosts: null });
      const v4 = await plainSvc.view(ref()), mark4 = TS.residentMarkOf(v4.resident), at = Math.max(0, v4.mm.total - 120), drawn = idsOf(v4.mm.slice(at, 20));
      const svc = T.createTranscriptService({ activeSessions: new Map([['w-live-m1', live]]), createSessionMessages: (s) => new SessionMessages(s), hosts: null });
      const beside = await svc.page(ref(), { offset: at, limit: 20, rs: mark4 });
      CX.noteFirstLoad(fp, { ino: st.ino, small: false });
      const moved = await svc.page(ref(), { offset: at, limit: 20, rs: mark4 });
      return { besideRefused: beside.refused || null, besideOwn: idsOf(beside.messages) === drawn, movedRefused: moved.refused || null, movedN: (moved.messages || []).length, liveTotal: live._normalizer.total, viewTotal: v4.mm.total };
    };
    const lg = await liveScene(TS);
    const TS_SRC = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf-8');
    const LIVE_ROAD = ["    const session = own ? null : liveSession(r);", '    const session = liveSession(r);', 'a marked ask on the live road'];
    const copyOf = (tag, edits) => { try { return mutantCopies(`jsonl-incr-view-live-${tag}`, REPO).load('src/transcript-service.js', edits.reduce((t, [a, b, w]) => anchored(t, a, b, w), TS_SRC), tag); } catch (e) { return { threw: String(e && e.message || e).slice(0, 200) }; } };
    const COMPARED = copyOf('compared', [LIVE_ROAD, ['      return { mm: session._normalizer, session };\n', '      return { mm: session._normalizer, session, live: true, resident: session._residentStart || null };\n', 'the live list with its resident'],
      ["    if (typeof rs === 'string' && rs && v.read === true && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { messages: [], total: mm.total, refused: 'resident-moved' };", "    if (typeof rs === 'string' && rs && (v.read === true || v.live === true) && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { messages: [], total: mm.total, refused: 'resident-moved' };", 'the live list compared']]);
    const RELEASED = copyOf('release', [LIVE_ROAD]);
    const r1 = COMPARED.threw ? COMPARED : await liveScene(COMPARED), r2 = RELEASED.threw ? RELEASED : await liveScene(RELEASED);
    ok(lg.besideRefused === null && lg.besideOwn && lg.movedRefused === 'resident-moved' && lg.movedN === 0 && lg.liveTotal > lg.viewTotal
      && !r1.threw && r1.besideRefused === 'resident-moved' && !r2.threw && r2.besideRefused === null && !r2.besideOwn,
      `(l) r12651 M1 / r12661: A MARKED ASK IS ANSWERED BY THE VIEW's OWN ROAD — beside a live list loaded from the 32 MiB read (${lg.liveTotal} messages), the view drawn from the store's 4 MiB read (${lg.viewTotal}) pages its own (${lg.besideOwn}); the store's entry turned, the same mark REFUSED by name («${lg.movedRefused}»), never answered from the live list — RED 1 (the live road compared, the follow as built): ${r1.threw ? 'threw ' + r1.threw : `refused beside the list («${r1.besideRefused}»): a view that can no longer page`}; RED 2 (the release's live road): ${r2.threw ? 'threw ' + r2.threw : `answered from the live list (its own page: ${r2.besideOwn})`}`, { lg, r1, r2 });
    // r12651 b5: two whole reads of two files never share a mark (byte 0 is stamped, its device and inode with it); «none» only unstamped
    const w1 = TS.residentMarkOf({ dev: 1, ino: 2, byte: 0 }), w2 = TS.residentMarkOf({ dev: 1, ino: 3, byte: 0 });
    ok(w1 !== w2 && w1 !== 'none' && TS.residentMarkOf(null) === 'none', `(l) r12651 b5: two reads from the first byte of two files bear two marks (${w1 !== w2}); a resident with no stamp «${TS.residentMarkOf(null)}»`);
    // r12741 F1 (r12651's b6 withdrawn): A READ NOT LOADED ANSWERS AS THE BASE DID — a marked page and the marked turn map over a kept copy
    // tagged «not loaded» (the store's form of one: a copy of the list, tagged, never stamped — planted here as the reader's answer) say
    // «not loaded yet», never the refusal: the cause is no moved resident. RED, a real cut: the tip's compare (b6), the refusal
    const NOT_LOADED = 'transcript_reader_restarting';
    const taggedReader = (s, id) => {
      const sm = new SessionMessages(s, id), read = sm.rawAsync.bind(sm);
      sm.rawAsync = async (o) => { await read(o); const copy = Object.assign(sm.raw().slice(), { notLoaded: NOT_LOADED, kept: true }); sm.raw = () => copy; sm.notLoaded = NOT_LOADED; };
      return sm;
    };
    const taggedScene = async (T) => {
      CX.noteFirstLoad(fp, { ino: st.ino, small: true }); clearCache();
      const plainSvc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SessionMessages(s), hosts: null });
      const v4 = await plainSvc.view(ref()), mark4 = TS.residentMarkOf(v4.resident), at = Math.max(0, v4.mm.total - 120);
      const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: taggedReader, hosts: null });
      const pg = await svc.page(ref(), { offset: at, limit: 20, rs: mark4 }), mp = await svc.turnmap(ref(), { rs: mark4 });
      return { pageRefused: pg.refused || null, pageSaid: pg.notLoaded || null, pageN: (pg.messages || []).length, mapRefused: mp.refused || null, mapSaid: mp.notLoaded || null };
    };
    const tg = await taggedScene(TS);
    const B6 = copyOf('b6', [["    if (typeof rs === 'string' && rs && v.read === true && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { messages: [], total: mm.total, refused: 'resident-moved' };", "    if (typeof rs === 'string' && rs && v.read === true && residentMarkOf(v.resident) !== rs) return { messages: [], total: mm.total, refused: 'resident-moved' };", 'the page compared not loaded (b6)'],
      ["    if (typeof rs === 'string' && rs && v.read === true && !v.notLoaded && residentMarkOf(v.resident) !== rs) return { turns: [], total: mm.total, refused: 'resident-moved' };", "    if (typeof rs === 'string' && rs && v.read === true && residentMarkOf(v.resident) !== rs) return { turns: [], total: mm.total, refused: 'resident-moved' };", 'the map compared not loaded (b6)']]);
    const tr = B6.threw ? B6 : await taggedScene(B6);
    ok(tg.pageRefused === null && tg.pageSaid === NOT_LOADED && tg.pageN > 0 && tg.mapRefused === null && tg.mapSaid === NOT_LOADED
      && !tr.threw && tr.pageRefused === 'resident-moved' && tr.mapRefused === 'resident-moved',
      `(l) r12741 F1: A READ NOT LOADED ANSWERS AS THE BASE DID — a marked page over a kept copy tagged «not loaded» says it («${tg.pageSaid}», ${tg.pageN} messages, refused: ${tg.pageRefused}), and the marked turn map too («${tg.mapSaid}», refused: ${tg.mapRefused}) — RED (the tip's compare, b6): ${tr.threw ? 'threw ' + tr.threw : `the page refused («${tr.pageRefused}») and the map refused («${tr.mapRefused}») for a cause that is no moved resident`}`, { tg });
    // r12741 F2: ONE REQUEST, ONE READER A ROAD — the withStatus poll's marked map (or a marked page) read first builds a stopped conversation's
    // reader (no live id); the same request's status of the conversation live builds its OWN reader, with the live id (its wrapper's side
    // file: streaming, the task state). RED, a real cut: the tip's one reader a request (the status handed the marked road's)
    const roadScene = async (T) => {
      CX.noteFirstLoad(fp, { ino: st.ino, small: true }); clearCache();
      const made = [];
      const live = { backend: 'claude', backendSessionId: sid, claudeSessionId: sid, cwd: CWD, host: null };
      const svc = T.createTranscriptService({ activeSessions: new Map([['w-live-f2', live]]), createSessionMessages: (s, id) => { made.push(id || null); return new SessionMessages(s, id); }, hosts: null });
      const one = ref();
      await svc.turnmap(one, { rs: 'a-mark' });
      await svc.status(one);
      return { made };
    };
    const rg = await roadScene(TS);
    const ONE_READER = copyOf('one-reader', [["    const k = r.marked || (r.byAgent && !session) ? 'smMarked' : 'sm';", "    const k = 'sm';", 'one reader a request']]);
    const rr = ONE_READER.threw ? ONE_READER : await roadScene(ONE_READER);
    ok(rg.made.length === 2 && rg.made[0] === null && rg.made[1] === 'w-live-f2' && !rr.threw && rr.made.length === 1 && rr.made[0] === null,
      `(l) r12741 F2: ONE REQUEST, ONE READER A ROAD — the marked map read first, its reader a stopped conversation's (id ${JSON.stringify(rg.made[0])}); the same request's status of the conversation live builds its own with the live id (${JSON.stringify(rg.made[1])}) — RED (one reader a request): ${rr.threw ? 'threw ' + rr.threw : `the status handed the marked road's reader (${rr.made.length} built, id ${JSON.stringify(rr.made[0])}): no side file`}`, { made: rg.made });
  } finally { CX.wireFirstLoad({}); }
}

// ── (m) E8 (b) (c), 主开发 r12487 / r12651: THE CALLS THE HELD SETTING ADDED ARE OFF THE LOOP (the parse's own find and stat stay
// every open's, today's) — a warm a decision starts finds and looks at its file OFF the loop (a look taken right before it, lookAt), the turn back's re-parse takes the entry its
// warm put, and the sync parse never reads a span of another bound whole on the loop (the warm reads it off the loop; the copy is
// answered tagged behind its file). Each counted by this thread's synchronous calls that name the file; each RED a real cut — a copy of
// the store without the cure's line. ──
{
  const CX = require('../src/adapters/codex.js');
  const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const SS_REL = 'src/session-store.js', SS_SRC = fs.readFileSync(path.join(REPO, SS_REL), 'utf-8');
  const ssCopy = (tag, from, to, what) => mutantCopies(`jsonl-incr-nosync-${tag}`, REPO).load(SS_REL, anchored(SS_SRC, from, to, what), tag);
  const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
  /** this thread's synchronous calls naming `fp` while `fn` runs (the store's and the reader's `fs` is this one module object; the
   *  transcript worker's reads are another thread's, off the loop, never counted). r12651 c4: IT CANNOT SEE a read or a stat by a
   *  descriptor (readSync, fstatSync: proven only through openSync of the path) nor a listing of the folder (readdirSync names the folder) */
  const SYNC = ['statSync', 'lstatSync', 'existsSync', 'openSync', 'readFileSync', 'accessSync'];
  const syncCalls = async (fp, fn) => {
    const n = {}, orig = {};
    for (const k of SYNC) { n[k] = 0; orig[k] = fs[k]; fs[k] = function (...a) { if (a[0] === fp) n[k]++; return orig[k].apply(this, a); }; }
    try { const out = await fn(); return { n, out, total: SYNC.reduce((x, k) => x + n[k], 0) }; } finally { for (const k of SYNC) fs[k] = orig[k]; }
  };
  try {
    CX.wireFirstLoad({ serverSetting: ON });
    const sid = fixtureSid('c0f3'), fp = path.join(PROJ, sid + '.jsonl');
    writeBig(fp, sid, 7 * 1048576, 1200);
    const st = fs.statSync(fp);
    // (m1) A WARM A DECISION STARTS TAKES THE DECISION's OWN LOOK — no find, no stat of this loop. RED: a store whose warm finds and looks
    const warm1 = async (S) => { S.jsonlCacheClear(); CX.noteFirstLoad(fp, { ino: st.ino, small: false }); return syncCalls(fp, () => S.warmSessionJsonlAsync(sid, CWD, { prefix: 'm-live', seen: false })); };
    const m1 = await warm1(store);
    const m1Red = await warm1(ssCopy('look', "    const given = opts && opts.look && opts.look.st && opts.look.fp ? opts.look : null;", '    const given = null;', 'the warm that finds and looks itself'));
    ok(m1.out === true && m1.total === 0 && m1Red.out === true && m1Red.total >= 2,
      `(m) A WARM A DECISION STARTS TAKES THE DECISION's OWN LOOK (its path as memory knows it, its stat taken off the loop): ${m1.total} synchronous calls of this loop name the file — RED (a store whose warm finds and looks itself): ${m1Red.total} (${SYNC.filter((k) => m1Red.n[k]).map((k) => `${k} ${m1Red.n[k]}`).join(', ')})`, { m1: m1.n, m1Red: m1Red.n });
    // (m2) THE TURN BACK's RE-PARSE TAKES THE ENTRY ITS WARM PUT — no find, no stat, no read of this loop; its records today's. RED: a
    // store whose turned-back reader parses by the parse's road
    const turn2 = async (S) => {
      S.jsonlCacheClear(); CX.noteFirstLoad(fp, { ino: st.ino, small: true });
      await S.warmSessionJsonlAsync(sid, CWD);   // a warm naming no prefix: the small decision that stands
      const sm = new S.SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
      const wasSmall = sm.firstLoadSmall();
      const r = await syncCalls(fp, () => sm.turnBack({}));
      return { ...r, wasSmall, recs: J2(sm.raw()), small: sm.firstLoadSmall() };
    };
    const J2 = (a) => JSON.stringify(a);
    CX.wireFirstLoad({}); store.jsonlCacheClear(); const offRecs = J2(new SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' }).raw()); CX.wireFirstLoad({ serverSetting: ON });
    const m2 = await turn2(store);
    const m2Red = await turn2(ssCopy('taken', "    const jsonl = historySessionId ? (this._takenEntry ? this._takenEntry.messages : parseSessionJsonl(historySessionId, session.cwd, session.host || '')) : [];", "    const jsonl = historySessionId ? parseSessionJsonl(historySessionId, session.cwd, session.host || '') : [];", 'the turned-back reader parsed by the parse\'s road'));
    ok(m2.wasSmall && m2.out === true && !m2.small && m2.recs === offRecs && m2.total === 0 && m2Red.wasSmall && m2Red.out === true && m2Red.total >= 1,
      `(m) THE TURN BACK's RE-PARSE TAKES THE ENTRY ITS OWN WARM PUT: the small resident turned back reads ${m2.total} synchronous calls of this loop naming the file, its records the setting-off reader's (${m2.recs === offRecs}) — RED (a store whose turned-back reader parses by the parse's road): ${m2Red.total} (${SYNC.filter((k) => m2Red.n[k]).map((k) => `${k} ${m2Red.n[k]}`).join(', ')})`, { m2: m2.n, m2Red: m2Red.n });
    // (m3) THE SYNC PARSE NEVER READS A SPAN OF ANOTHER BOUND WHOLE ON THE LOOP: a 4 MiB span cached, the decision turned to today's bound
    // (an unseen open, a flip, the decision let go), a synchronous parse: no open of the file on this loop — the copy answered tagged behind
    // its file, the warm started off the loop, whose entry the next parse takes whole. RED: a store whose sync parse reads it again
    const parse3 = async (S) => {
      S.jsonlCacheClear(); CX.noteFirstLoad(fp, { ino: st.ino, small: true });
      await S.warmSessionJsonlAsync(sid, CWD);
      CX.noteFirstLoad(fp, { ino: st.ino, small: false });
      const m = metrics.length;
      const r = await syncCalls(fp, () => S.parseSessionJsonl(sid, CWD));
      const bytes = bytesSince(m);
      await new Promise((res) => setTimeout(res, 50));
      await S.warmSessionJsonlAsync(sid, CWD);   // the warm the parse started, joined (one a session)
      const after = S.parseSessionJsonl(sid, CWD);
      return { ...r, bytes, tagged: !!(r.out && r.out.notLoaded), afterWhole: same(after, oracleAt(fp, TAIL)) };
    };
    const m3 = await parse3(store);
    const m3Red = await parse3(ssCopy('mismatch', '    if (cached && !C().spanBoundOk(cached, fp)) {', '    if (false) {', 'the sync parse that reads another bound\'s span again'));
    ok(m3.n.openSync === 0 && m3.n.readFileSync === 0 && m3.bytes === 0 && m3.tagged && m3.afterWhole && m3Red.n.openSync + m3Red.n.readFileSync >= 1 && m3Red.bytes > 0 && !m3Red.tagged,
      `(m) THE SYNC PARSE NEVER READS A SPAN OF ANOTHER BOUND WHOLE ON THE LOOP: the 4 MiB span under today's decision — no open of the file here (${m3.n.openSync}; asserted: openSync and readFileSync; this parse's own find and stat, every open's and today's: statSync ${m3.n.statSync}, existsSync ${m3.n.existsSync}), the copy answered tagged behind its file (${m3.tagged}), the warm off the loop, and the next parse takes the file whole (${m3.afterWhole}) — RED (a store whose sync parse reads it again): ${m3Red.bytes} bytes read on the loop`, { m3: { n: m3.n, bytes: m3.bytes }, m3Red: { n: m3Red.n, bytes: m3Red.bytes } });
    // (m4) r12651 c1: THE TURN BACK NEVER HANDS AN ENTRY ITS LOOK SHOWS BEHIND ITS FILE, UNTAGGED. The scene by two hooks in a copy of the
    // store (the cure kept): the file grows after the turn back's first warm (it «moved on»), and the second warm puts nothing (a pool
    // refusal). The turned-back reader holds the entry TAGGED behind its file (not loaded yet, asked again). RED: the copy without the
    // second look — the stale entry drawn untagged as the whole history
    const GROW = "    let taken = entryNow(), behind = false;\n", NOSECOND = "      try { await warmSessionJsonlAsync(hid, this._session.cwd, { today: true }); } catch { }   // the file moved on: warmed once more, off the loop\n";
    const hooked = (extra = []) => { let t = anchored(SS_SRC, GROW, "    if (globalThis.__e8m4Grow) globalThis.__e8m4Grow();\n" + GROW, 'the file grows after the first warm'); t = anchored(t, NOSECOND, '      // the second warm puts nothing (a refusal)\n', 'the second warm puts nothing'); for (const [a, b, w] of extra) t = anchored(t, a, b, w); return t; };
    const behind4 = async (S) => {
      S.jsonlCacheClear(); CX.noteFirstLoad(fp, { ino: st.ino, small: true });
      await S.warmSessionJsonlAsync(sid, CWD);
      const sm = new S.SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
      const wasSmall = sm.firstLoadSmall();
      globalThis.__e8m4Grow = () => { globalThis.__e8m4Grow = null; fs.appendFileSync(fp, lines(sid, 6, 300)); };
      try { await sm.turnBack({}); } finally { globalThis.__e8m4Grow = null; }
      return { wasSmall, notLoaded: sm.notLoaded || null, n: sm.raw().length, whole: same(sm.raw(), oracleAt(fp, TAIL)) };
    };
    const MUTB = mutantCopies('jsonl-incr-nosync-behind', REPO);
    const m4 = await behind4(MUTB.load(SS_REL, hooked(), 'behind-green'));
    const m4Red = await behind4(MUTB.load(SS_REL, hooked([['      behind = !!taken && !asItStands(await lookOf(fp), taken);\n', '      behind = false;\n', 'no second look']]), 'behind-red'));
    ok(m4.wasSmall && !!m4.notLoaded && !m4.whole && m4Red.wasSmall && !m4Red.notLoaded && !m4Red.whole,
      `(m) THE TURN BACK NEVER HANDS AN ENTRY ITS LOOK SHOWS BEHIND ITS FILE, UNTAGGED: the file grew after the first warm and the second warm put nothing — the reader holds it TAGGED («${m4.notLoaded}»: not loaded yet, asked again) — RED (no second look): the stale entry drawn untagged as the whole history (${m4Red.n} records, the file's newest missing, nothing said)`, { m4, m4Red });
    // (m5) r12651 c4: WITH THE SETTING NEVER ON, THE CALLS ARE THE BASE's — a warm and a parse of a fresh conversation, counted on the tip's
    // store and on a copy of it with (c)'s three lines cut back to the base's roads: the same synchronous calls, the same records
    const BASE3 = [["    const given = opts && opts.look && opts.look.st && opts.look.fp ? opts.look : null;", '    const given = null;', 'the base warm'],
      ["    const jsonl = historySessionId ? (this._takenEntry ? this._takenEntry.messages : parseSessionJsonl(historySessionId, session.cwd, session.host || '')) : [];", "    const jsonl = historySessionId ? parseSessionJsonl(historySessionId, session.cwd, session.host || '') : [];", 'the base parse'],
      ['    if (cached && !C().spanBoundOk(cached, fp)) {', '    if (false) {', 'the base sync road']];
    const baseSrc = BASE3.reduce((t, [a, b, w]) => anchored(t, a, b, w), SS_SRC);
    const never5 = async (S) => {
      CX.wireFirstLoad({});
      S.jsonlCacheClear();
      const r = await syncCalls(fp, async () => { await S.warmSessionJsonlAsync(sid, CWD, { prefix: 'm5', seen: true }); return S.parseSessionJsonl(sid, CWD); });
      return { total: r.total, n: r.n, recs: JSON.stringify(r.out) };
    };
    const m5 = await never5(store), m5Base = await never5(mutantCopies('jsonl-incr-nosync-base', REPO).load(SS_REL, baseSrc, 'base-roads'));
    CX.wireFirstLoad({ serverSetting: ON });
    ok(m5.total === m5Base.total && JSON.stringify(m5.n) === JSON.stringify(m5Base.n) && m5.recs === m5Base.recs,
      `(m) WITH THE SETTING NEVER ON THE CALLS ARE THE BASE's: a warm naming its prefix and a parse make ${m5.total} synchronous calls naming the file on the tip's store and ${m5Base.total} on the base's roads (${SYNC.filter((k) => m5.n[k]).map((k) => `${k} ${m5.n[k]}`).join(', ') || 'none'}), the same records`, { m5: m5.n, m5Base: m5Base.n });
  } finally { CX.wireFirstLoad({}); }
}

// ── the REAL home is untouched (this process was re-homed before the code under test loaded) ──
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name))
    .map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  ok(lit.offenders.length === 0 && !after.some((d) => d.name === path.basename(PROJ)), `the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.slice(0, 3));
}

console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
