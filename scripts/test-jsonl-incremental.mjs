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
// Run: node scripts/test-jsonl-incremental.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchHome, fixtureSid } from './scratch.mjs';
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
    // reads) keeps today's window with the setting on — RED: the tail-only road beside it, the last 4 MiB
    const wholeText = fs.readFileSync(fp, 'utf-8'), headTail = CX.readJsonlBounded(fp, { tailOnly: false }), tailOnly = CX.readJsonlBounded(fp, { tailOnly: true });
    ok(headTail === wholeText && tailOnly.length < wholeText.length && Buffer.byteLength(tailOnly) <= SMALL,
      `(i) only the first load rides the bound: the head+tail road keeps today's window (the ${(size / 1048576).toFixed(1)} MiB file whole, ${headTail.length} characters) — RED (the tail-only road beside it): ${(Buffer.byteLength(tailOnly) / 1048576).toFixed(1)} MiB`);
    // (i3) A FLIP OF THE SETTING IS ONE FULL READ, NEVER A SPAN OF TWO BOUNDS — RED: the span without its bound, taken as an append
    CX.wireFirstLoad({});
    m = metrics.length;
    const p2 = parse(sid);
    ok(same(p2, o32) && bytesSince(m) === size, `(i) the setting off again: one full read (${bytesSince(m)} of ${size} bytes), equal to today's oracle (${p2.length} records)`, diffAt(p2, o32));
    let s0 = fs.statSync(fp).size;
    append(fp, lines(sid, 30, 500));
    let added = fs.statSync(fp).size - s0;
    m = metrics.length;
    const p3 = parse(sid);
    ok(same(p3, oracleAt(fp, TAIL)) && bytesSince(m) === added, `(i) …an append under the same bound reads only the appended bytes (${bytesSince(m)} = ${added})`);
    CX.wireFirstLoad({ serverSetting: ON });
    m = metrics.length;
    const p4 = parse(sid);
    ok(same(p4, oracleAt(fp, SMALL)) && bytesSince(m) === SMALL, `(i) on again: one full read of the last ${SMALL / 1048576} MiB (${bytesSince(m)} bytes), equal to the oracle at that bound`, diffAt(p4, oracleAt(fp, SMALL)));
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
