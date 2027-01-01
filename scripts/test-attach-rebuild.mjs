#!/usr/bin/env node
// First-attach history rebuild must not stall the server, and the things a
// stall broke must be robust (2.369.16, userW inc-mtndq0vb "无法打开也没法
// terminate，卡死了"): after a restart every chat session's first attach ran a
// SYNC convertHistory over its whole transcript on the main thread (userW:
// 58 sessions, 1.35GB); a 19-window reconnect storm stalled the loop ~4min,
// the heartbeat blamed the client for the missing pong and terminated it,
// and the kills queued on that socket vanished. Three layers, functional:
//   ① convertHistoryAsync = same output as convertHistory, yields to the loop
//   ② rebuildHistory holds live records back and replays them IN ORDER,
//      single-flight for concurrent attaches, _historyLoaded only after success
//   ③ the heartbeat skips terminating on a stalled tick; the kill handler
//      acknowledges the requester; the client re-sends kills until acked
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
// 主开发 r15458, THE SPLIT: the scenes of a kept head and its seam (the block between the marks «THE KEPT HEAD AND ITS SEAM: BEGINS» and «ENDS»)
// are most of this file's seconds, so they run in the heavy twin scripts/test-attach-rebuild-heads.mjs (ATTACH_REBUILD_HEADS=1, this whole
// file); here one line names it. The guard is the block's own braces, and test-ci-gate §2f counts both sides' checks
const HEADS = process.env.ATTACH_REBUILD_HEADS === '1';
const leftOut = (what) => console.log(`  LEFT OUT (${what}): run by the heavy twin test-attach-rebuild-heads (r15458)`);
let CX_PACE = '';   // B-54e3 S3 (主开发 r14394): the codex ring's parse at its largest, one read and ten at once — carried in the closing line too
let C3_PACE = '';   // 主开发 r9049 (1): the loop's longest turn in one act at the ring's bound and in a first pass over hundreds of candidates — carried in the closing line too
let C2_COST = '';   // r8512 (a): the cost of the off-screen part over a thousand stand-in conversations — carried in the closing line (a green run keeps only that line)
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };

const { createMessageManager, feedLive, feedPeerCard, rebuildHistory } = require(path.join(REPO, 'src/normalizers.js'));
const { createWsHeartbeat } = require(path.join(REPO, 'src/server/ws-heartbeat.js'));

// ── a realistic transcript: N turns of user → assistant(text+tool_use) → user(tool_result) → assistant → result
function makeRecords(turns) {
  const recs = [];
  let ts = 1788550000000;
  for (let i = 0; i < turns; i++) {
    const tu = `toolu_${i}`;
    recs.push({ type: 'user', uuid: `u${i}`, timestamp: new Date(ts += 1000).toISOString(), message: { role: 'user', content: `question ${i}` } });
    recs.push({ type: 'assistant', uuid: `a${i}`, timestamp: new Date(ts += 1000).toISOString(), message: { id: `msg_${i}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `thinking about ${i}` }, { type: 'tool_use', id: tu, name: 'Bash', input: { command: `echo ${i}` } }] } });
    recs.push({ type: 'user', uuid: `r${i}`, timestamp: new Date(ts += 1000).toISOString(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: `out ${i}` }] } });
    recs.push({ type: 'assistant', uuid: `b${i}`, timestamp: new Date(ts += 1000).toISOString(), message: { id: `msg_${i}b`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `answer ${i}` }] } });
    recs.push({ type: 'result', subtype: 'success', timestamp: new Date(ts += 1000).toISOString(), duration_ms: 10, total_cost_usd: 0.01 });
  }
  return recs;
}
const strip = (msgs) => JSON.stringify(msgs.map((m) => ({ ...m, ts: undefined })));

// ── ① parity + yielding ──
{
  const recs = makeRecords(1500);
  const sync = createMessageManager('claude', 'same-id'); sync.convertHistory(recs);
  const asyncMM = createMessageManager('claude', 'same-id'); // ids embed the session id — same id ⇒ byte-comparable
  let ticks = 0; const iv = setInterval(() => ticks++, 1);
  await asyncMM.convertHistoryAsync(recs, { budgetMs: 5 });
  clearInterval(iv);
  ok(sync.total > 1500 && sync.total === asyncMM.total, `async rebuild yields the same message count as sync (${asyncMM.total})`);
  ok(strip(sync.messages) === strip(asyncMM.messages), 'and byte-identical normalized messages (ids, roles, merged tool calls)');
  ok(ticks >= 1, `the loop actually turned during the rebuild (${ticks} timer ticks — the sync path gives 0)`);
  const csync = createMessageManager('codex', 'c1'), casync = createMessageManager('codex', 'c2');
  ok(typeof casync.convertHistoryAsync === 'function' && typeof csync.convertHistory === 'function', 'codex normalizer carries the same async seam (registry parity, no claude-only path)');
}

// ── ② rebuild gate: live records queue behind the rebuild and replay in order; single-flight ──
{
  const recs = makeRecords(600);
  const ops = [];
  const session = { backend: 'claude', _normalizer: createMessageManager('claude', 's'), _historyLoaded: false };
  session._normalizer.onOp((op) => ops.push(op));
  const p1 = rebuildHistory(session, 's', recs, { budgetMs: 2 });
  const p2 = rebuildHistory(session, 's', recs, { budgetMs: 2 });
  ok(p1 === p2, 'a second attach during the rebuild awaits the SAME promise (single-flight — no double rebuild)');
  ok(gateOf(Array.isArray(session._rebuildQueue)) && session._historyLoaded === false, 'while rebuilding: the queue is armed and _historyLoaded is still false (set only after success)');
  // a live turn arrives mid-rebuild
  const live1 = { type: 'user', uuid: 'live-u', timestamp: new Date(1788560000000).toISOString(), message: { role: 'user', content: 'LIVE question' } };
  const live2 = { type: 'assistant', uuid: 'live-a', timestamp: new Date(1788560001000).toISOString(), message: { id: 'msg_live', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'LIVE answer' }] } };
  feedLive(session, live1); feedLive(session, live2);
  ok(session._rebuildQueue.length === 2 && !session._normalizer.messages.some((m) => JSON.stringify(m.content).includes('LIVE')), 'live records are HELD (queued, not in the normalizer) while history converts');
  await p1;
  ok(session._historyLoaded === true && session._rebuildQueue === null && session._rebuildPromise === null, 'after the rebuild: flag set, queue disarmed, promise cleared');
  const msgs = session._normalizer.messages;
  const iLive = msgs.findIndex((m) => JSON.stringify(m.content).includes('LIVE question'));
  const iLast = msgs.length - 1;
  ok(iLive > 0 && iLive >= msgs.length - 2 && verdictOf(JSON.stringify(msgs[iLast].content).includes('LIVE answer')), `queued live records land AFTER the whole history, in order (live at ${iLive}/${iLast})`);
  ok(verdictOf(ops.some((o) => o.op === 'create' && JSON.stringify(o.message?.content || '').includes('LIVE question'))), 'replayed live records EMIT ops (clients see them) — history records do not');
  ok(ops.filter((o) => o.op === 'create').length <= 4, `history conversion stays silent (${ops.filter((o) => o.op === 'create').length} create ops, all from the 2 live records)`);
  // after the gate is down, feedLive is a plain processLive
  const before = session._normalizer.total;
  feedLive(session, { type: 'user', uuid: 'later', timestamp: new Date(1788560002000).toISOString(), message: { role: 'user', content: 'later' } });
  ok(session._normalizer.total === before + 1, 'with no rebuild in flight feedLive processes immediately');
  // peer cards use the same gate
  {
    const s2 = { backend: 'claude', _normalizer: createMessageManager('claude', 'pc') };
    const p = rebuildHistory(s2, 'pc', makeRecords(300), { budgetMs: 1 });
    feedPeerCard(s2, { fromName: 'Background Work', text: 'job done' });
    ok(s2._rebuildQueue.length === 1 && s2._rebuildQueue[0].kind === 'peer', 'a peer card injected mid-rebuild is HELD like a live record');
    await p;
    const last = s2._normalizer.messages[s2._normalizer.messages.length - 1];
    ok(verdictOf(JSON.stringify(last).includes('job done')), 'and lands after the whole history');
  }
  // FIFO: two sessions rebuilding at once finish in order, the first one early
  {
    const sA = { backend: 'claude', _normalizer: createMessageManager('claude', 'A') };
    const sB = { backend: 'claude', _normalizer: createMessageManager('claude', 'B') };
    const order = [];
    const pA = rebuildHistory(sA, 'A', makeRecords(400), { budgetMs: 1 }).then(() => order.push('A'));
    const pB = rebuildHistory(sB, 'B', makeRecords(400), { budgetMs: 1 }).then(() => order.push('B'));
    await Promise.all([pA, pB]);
    ok(order.join('') === 'AB', 'rebuilds are serialized FIFO (the first window opens early instead of every window landing at the total time)');
  }
  // a FAILED rebuild still drains what was held (never lose a live record)
  {
    const sF = { backend: 'claude', _normalizer: createMessageManager('claude', 'F') };
    const boom = { convertHistoryAsync: async () => { throw new Error('boom'); }, processLive(m) { this.got = (this.got || 0) + 1; }, listeners: [], onOp() {}, messages: [], total: 0 };
    const realCreate = createMessageManager;
    // simulate via a normalizer whose convert throws: swap the freshly created mm's method
    const p = rebuildHistory(sF, 'F', makeRecords(50), { budgetMs: 1 });
    sF._normalizer.convertHistoryAsync = boom.convertHistoryAsync; // the promise chain calls it lazily (FIFO turn)
    feedLive(sF, { type: 'user', uuid: 'held', timestamp: new Date(1788560002000).toISOString(), message: { role: 'user', content: 'held during failure' } });
    let threw = false; try { await p; } catch { threw = true; }
    ok(threw === false || sF._historyLoaded !== true, 'a failing rebuild rejects/does not flag loaded');
    ok(sF._rebuildQueue === null && verdictOf(sF._normalizer.messages.some((m) => JSON.stringify(m.content).includes('held during failure'))), 'the held record was drained into the normalizer anyway (never dropped)');
    void realCreate;
  }
  // a throwing record mid-history does not amputate the rebuild (2.89.2 rule kept)
  const bad = { backend: 'claude', _normalizer: createMessageManager('claude', 'b') };
  const recs2 = makeRecords(5); recs2.splice(3, 0, { type: 'assistant', message: null, timestamp: 'x' });
  await rebuildHistory(bad, 'b', recs2, { budgetMs: 1 });
  ok(bad._historyLoaded === true && bad._normalizer.total >= 15, 'a malformed record is skipped, not fatal — the flag still lands');
}

// ── ③ heartbeat: stall-aware ──
{
  let now = 1000000;
  const mk = () => { const c = { _isAlive: true, pings: 0, term: 0, ping() { this.pings++; }, terminate() { this.term++; } }; return c; };
  const a = mk(), b = mk();
  const wss = { clients: new Set([a, b]) };
  const hb = createWsHeartbeat(wss, { intervalMs: 30000, stallGraceMs: 5000, now: () => now, log: { warn() {} } });
  hb.start(); clearInterval(wss._heartbeatTimer); clearInterval(wss._heartbeatPulse);
  // production runs a 1s pulse; the fake clock must feed it too, else every 30s jump reads as a 30s loop gap
  const advance = (ms) => { for (let i = 0; i < ms; i += 1000) { now += Math.min(1000, ms - i); hb.pulse(); } };
  advance(30000); let r = hb.tick();
  ok(!r.stalled && r.terminated === 0 && a._isAlive === false && r.pinged === 2, 'on-time tick: everyone pinged, nobody terminated');
  b._isAlive = true; // b ponged, a did not
  advance(30000); r = hb.tick();
  ok(!r.stalled && r.terminated === 1 && a.term === 1 && b.term === 0, 'on-time tick after a REAL missed pong: that client is terminated (half-open detection kept)');
  wss.clients.delete(a); // a real wss drops a terminated client from the set ('close' fires)
  // now a stall: the tick fires 4 minutes late while b's pong sits unread
  b._isAlive = false;
  now += 30000 + 240000; r = hb.tick();
  ok(gateOf(r.stalled) && r.terminated === 0 && b.term === 0 && b.pings === 3, 'a tick that fires 4min LATE terminates nobody — the missed pong was measured across our own stall — and re-pings');
  b._isAlive = true;
  advance(30000); r = hb.tick();
  ok(!r.stalled && r.terminated === 0, 'the next on-time tick judges normally (client answered → kept)');
  advance(35001); r = hb.tick();
  ok(verdictOf(r.stalled), 'the grace threshold is strict (>5s late = stalled)');
  // ② the blind band the review found: a 32s block right after the ping — the tick is only 2s late but the pong sat unread
  b._isAlive = true; advance(30000); r = hb.tick(); ok(!r.stalled, '(reset) on-time tick');
  b._isAlive = false; // ping sent; pong will not be READ until the loop frees
  now += 1000; hb.pulse(); now += 32000; hb.pulse(); // one pulse gap of 32s = the block
  r = hb.tick(); // fires at +33s → only 3s late
  ok(gateOf(r.stalled) && r.terminated === 0 && b.term === 0 && r.maxGapMs >= 30000, 'a 32s loop gap inside the round taints it even though the tick is only 3s late (pulse detector) — the live client survives');
  // bound: pong-less across MANY tainted rounds → terminated anyway
  let tainted = 0;
  for (let i = 0; i < 8 && b.term === 0; i++) { now += 1000; hb.pulse(); now += 30000; hb.pulse(); r = hb.tick(); if (r.stalled) tainted++; }
  ok(b.term === 1 && tainted >= 6, `a client that never pongs across ${tainted} consecutive tainted rounds is terminated anyway (dead half-open under a chronically stalling server is still reaped)`);
  // ④ perf lane ⑤b: the pulse's longest gap is a TELEMETRY METRIC (`srv-loop-gap-ms`), not only a
  //    warn line past the 5 s taint — the reconnect-storm harness and Diagnostics read it
  {
    let t2 = 5000000; const got = [];
    const w2 = { clients: new Set() };
    const hb2 = createWsHeartbeat(w2, { intervalMs: 30000, stallGraceMs: 5000, now: () => t2, log: { warn() {} }, metric: (name, value) => got.push({ name, value }) });
    hb2.start(); clearInterval(w2._heartbeatTimer); clearInterval(w2._heartbeatPulse);
    const quiet = () => { for (let i = 0; i < 30; i++) { t2 += 1000 + (i % 3); hb2.pulse(); } };
    quiet(); hb2.tick();
    ok(got.length === 0, `a quiet round (timer jitter < the ${'50'} ms floor) records NOTHING — an idle server does not fill the ledger (${JSON.stringify(got)})`);
    for (let i = 0; i < 10; i++) { t2 += 1000; hb2.pulse(); }
    t2 += 1000 + 340; hb2.pulse();          // one 340 ms block inside the round (a sub-stall storm)
    for (let i = 0; i < 19; i++) { t2 += 1000; hb2.pulse(); }
    let r2 = hb2.tick();
    ok(got.length === 1 && got[0].name === 'srv-loop-gap-ms' && got[0].value === 340 && !r2.stalled, `a 340 ms loop gap is recorded as srv-loop-gap-ms = 340 (and does not taint the round): ${JSON.stringify(got)}`);
    quiet(); hb2.tick();
    ok(got.length === 1, 'the next quiet round records nothing (the max is per round, reset at the tick)');
    t2 += 1000; hb2.pulse(); t2 += 32000; hb2.pulse(); r2 = hb2.tick();
    ok(got.length === 2 && got[1].value >= 30000 && verdictOf(r2.stalled), `a 32 s stall is recorded too (${got[1]?.value} ms) — the taint verdict is unchanged`);
    const hbSrc = fs.readFileSync(path.join(REPO, 'src/server/ws-heartbeat.js'), 'utf8');
    ok(gateOf(/metric = \(name, value\) => global\.__vsMetric\?\.\(name, value\)/.test(hbSrc)) && verdictOf(/LOOP_GAP_METRIC = 'srv-loop-gap-ms'/.test(hbSrc)), 'production wiring: the default metric sink is the server\'s __vsMetric (the telemetry ledger)');
  }
  const src = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  ok(gateOf(/createWsHeartbeat\(wss\)\.start\(\)/.test(src)) && !/setInterval\(\(\) => \{\s*for \(const client of wss\.clients\)/.test(src), 'ws-handler runs THIS heartbeat (the inline blind interval is gone)');
}

// ── wiring pins (the 2.331.0 lesson: a fix with an unstaged call site is dead) ──
{
  const wsh = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const so = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
  // S5: the three parse pipelines live in src/server/stdout/<protocol>.js — the live-feed sites moved with them
  const stdoutDir = fs.readdirSync(path.join(REPO, 'src/server/stdout')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/stdout/' + f);
  const consumers = stdoutDir.map((f) => fs.readFileSync(path.join(REPO, f), 'utf8')).join('\n');
  ok(verdictOf(/await rebuildHistory\(session, data\.sessionId, sm\.raw\(\), \{ \.\.\.read\(\), may: SHORT\.may \}\);/.test(wsh)) && verdictOf(/const read = \(\) => \(\{ of: sm\.readId \|\| null, helperResults: typeof sm\.helperResults === 'function' \? sm\.helperResults\(\) : null, fromStart: sm\.fromStart === true && !session\.host, notLoaded: sm\.notLoaded \|\| null, notLoadedInfo: sm\.notLoaded \? \{ storageHung: !!sm\.notLoadedStorage, retryAt: sm\.notLoadedRetryAt \|\| null, readerGone: !!sm\.notLoadedReaderGone, readerCause: sm\.notLoadedReaderCause \|\| null, \.\.\.\(sm\.notLoadedDetail \? \{ readerDetail: sm\.notLoadedDetail \} : \{\}\)(?:, notKnownYet: (?:!!)?sm\.notLoadedNotKnown(?: \|\| false)?)? \} : null \}\);/.test(wsh)), 'attach rebuilds through rebuildHistory (time-sliced + gated; lane S1 verify r3: handing it the helpers\' tool_results session-store skipped from the record list; row B-422c: and whether the reader refused it — a history not loaded is never marked loaded)');
  ok(!/session\._normalizer\.convertHistory\(/.test(wsh), 'no sync session-normalizer convertHistory left in the ws attach path');
  const serverSide = ['server.js', 'src/ws-handler.js', 'src/ws-create.js', 'src/agent-routes.js', 'src/routes/sessions.js', ...fs.readdirSync(path.join(REPO, 'src/server')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/' + f), ...stdoutDir]
    .map((f) => fs.readFileSync(path.join(REPO, f), 'utf8')).join('\n');
  const direct = (serverSide.match(/_normalizer\??\.processLive\(/g) || []).length;
  const directCards = (serverSide.match(/_normalizer\??\.injectPeerCard\??\(/g) || []).length;
  ok(direct === 0, `every live-feed site across server.js + src/server + ws-handler goes through feedLive (direct _normalizer.processLive calls: ${direct})`);
  ok(directCards === 0, `every peer-card writer (Background Work notify, vibespace-msg, auto-resume notice) goes through feedPeerCard (direct injectPeerCard calls: ${directCards})`);
  const ui = fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8'); // THE typing path (design-user-inbox-reply D1.1): the chat-input echo moved here
  // lane J r2 (2.369.180): the permission payload's site moved into THE one answer path, src/server/permission-answer.js —
  // the ws `permission-response` case (and the browser takeover's stale sweep) answer through it, handing it feedLive
  const pa = fs.readFileSync(path.join(REPO, 'src/server/permission-answer.js'), 'utf8');
  ok((wsh.match(/feedLive\(session, /g) || []).length === 0 && gateOf(/require\('\.\/server\/helper-asks'\)\.answerFrame\(data, \{ activeSessions, adapterRegistry, feedLive \}\)/.test(wsh)) /* lane S1 verify r3: the ws case is a lookup into the ask table; helper-asks alone calls answerPermission with feedLive */ && gateOf(/answerPermission\(target\.session, [^;]*\{ adapterRegistry, feedLive, road: /.test(fs.readFileSync(path.join(REPO, 'src/server/helper-asks.js'), 'utf8'))) && (pa.match(/feedLive\(session, /g) || []).length === 1 && (ui.match(/feedLive\(session, /g) || []).length === 1 && (consumers.match(/feedLive\(session, /g) || []).length === 6 && (consumers.match(/feedOwn\(session, /g) || []).length === 2 && gateOf(/say: \(r\) => feedOwn\(session, r\)/.test(consumers)) && gateOf(/drawLive = stdoutHelpers\.feedLive;[\s\S]{0,400}?stdoutHelpers\.feedOwn = drawLive;/.test(so)) /* B-54e3: a notice the hub makes itself, the same gated feed */ && (so.match(/feedLive\(session, /g) || []).length === 0, 'the ten known live sites (chat-input echo, permission payload — permission-answer.js, which the ws case calls with feedLive —, stdout consumers ×8: codex / acp non-acp frames / acp records / acp late records (B-299b A1: the warm\'s cards that land after the attach drew its history — routeLate) / acp usage-wall room line (lane agy-wall-signal: stream-wall\'s `say`, after the wall\'s one-shot read) / acp pool mark not saved at the first frame (B-4373 unit C) / the letters of a claude text (row B-f955) / claude — session-stdout itself feeds nothing since S5) are all gated');
  ok(gateOf(/type: 'killed', sessionId: requestedKillId, resolvedId: data\.sessionId, ok: true/.test(wsh)) && verdictOf(/type: 'killed', sessionId: requestedKillId, resolvedId: data\.sessionId, ok: false, reason: 'not-found'/.test(wsh)), "kill replies 'killed' to the REQUESTER in both outcomes, carrying the id the client ASKED for (the 2.179.0 remap must not orphan the request)");
  ok(verdictOf(/const requestedKillId = data\.sessionId;[\s\S]{0,800}data\.sessionId = eid; break;/.test(wsh)), 'the requested id is captured BEFORE the stale-id remap');
  ok(verdictOf(/activeSessions\.get\(data\.sessionId\) !== session\) \{[\s\S]{0,200}code: 'ended-during-attach'/.test(wsh)), 'attach re-checks liveness after the rebuild — a session killed meanwhile gets an error, never a live-looking attached');
  ok(gateOf(/type: 'attach-ack', sessionId: data\.sessionId, progress:/.test(wsh)) && verdictOf(/clearInterval\(progressTimer\)/.test(wsh)), 'the rebuild window re-acks every 10s with progress (and the timer is cleared in finally)');
  ok(!/mm\.convertHistory\(sm\.raw\(\)\)/.test(wsh) && !/subMM\.convertHistory\(rawMsgs\)/.test(wsh), 'view-only and subagent attaches convert async too (boot replay opens N dead-session windows at once)');
  const ts = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
  ok(gateOf(/await session\._rebuildPromise/.test(ts)) && gateOf(/await (?:gateRun\(r, \(\) => )?mm\.convertHistoryAsync\(sm\.raw\(\)\)/.test(ts)) && !/mm\.convertHistory\(sm\.raw\(\)\)/.test(ts), 'transcript-service.view joins an in-flight rebuild and never converts a whole transcript synchronously (the HTTP re-entry of the stall)');
  const sl = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  ok(/killSession\(webuiId, backendSessionId\) \{[\s\S]{0,3400}resend: true/.test(sl), 'client killSession = ws.request with resend:true (re-sent on every reconnect until acknowledged)');   // B-318f: the window holds the press's «Ending…» mark and its answer's words (主开发 r8995: the mark's way down and the broken end's words)
  ok(/const cancel = this\.ws\.request\(msg[\s\S]{0,200}onTimeout: \(\) => \{ cancel\(\); down\(\); \}/.test(sl), 'the kill watchdog DISARMS the request (ws.request leaves the handler live on timeout) — and takes the row\'s «Ending…» mark down (B-318f, 主开发 r8995)');
  ok(/if \(backendSessionId\) this\.ws\.send\(\{ type: 'kill', sessionId: webuiId, backendSessionId, press, \.\.\.tree \}\);/.test(sl) && /const msg = \{ type: 'kill', sessionId: webuiId, press, \.\.\.tree \};/.test(sl), 'the backendSessionId (stale-id fallback) frame is a ONE-SHOT — only the plain kill rides the resend chase, so a resend can never kill a resumed successor');   // B-c134 cure: both frames carry the door's endTree
  const cvsrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  ok(gateOf(/const freshAck = acked && Date\.now\(\) - this\._lastAttachAckAt < 30000/.test(cvsrc)) && verdictOf(/if \(!freshAck\) waits\+\+;/.test(cvsrc)), 'the re-attach ladder keeps waiting while fresh progress acks arrive (bounded 15min) instead of flipping read-only at 2 minutes');
  const clientKillSends = ['src/lib/session-lifecycle.js', 'src/lib/chat-view.js', 'src/lib/manage-agents.js', 'src/lib/session-card.js', 'src/lib/taskbar.js', 'src/lib/sidebar-workbench.js', 'src/lib/setup-flows.js', 'src/lib/app.js']
    .map((f) => fs.readFileSync(path.join(REPO, f), 'utf8')).join('\n');
  const bareKills = (clientKillSends.match(/ws\.send\(\{ type: 'kill'/g) || []).length;
  ok(bareKills === 1 && /killSession\(webuiId, backendSessionId\) \{[\s\S]{0,900}this\.ws\.send\(\{ type: 'kill', sessionId: webuiId, backendSessionId, press, \.\.\.tree \}\)/.test(sl), `the ONLY bare kill send is killSession's own one-shot fallback frame (found ${bareKills}) — every other site routes through killSession`);
  const schema = fs.readFileSync(path.join(REPO, 'src/session-schema.js'), 'utf8');
  ok(gateOf(/_rebuildQueue:/.test(schema)) && gateOf(/_rebuildPromise:/.test(schema)) && verdictOf(/_rebuildProgress:/.test(schema)), 'the three new session fields are registered with an owner');
  const cmm = fs.readFileSync(path.join(REPO, 'src/codex-message-manager.js'), 'utf8');
  const mwin = fs.readFileSync(path.join(REPO, 'src/message-window.js'), 'utf8');   // dc-twins M10: the ONE convertHistoryAsync (every normalizer extends it)
  // (主开发 r7044: the weight's count line sits before the per-record try — the reach restated 400 → 600 characters)
  ok(/convertHistoryAsync[\s\S]{0,600}try \{ this\._feedRecord\(record, false\); \}/.test(mwin) && /extends MessageWindow/.test(cmm) && !/async convertHistoryAsync/.test(cmm) && /_feedRecord\(record, emit\) \{ this\._processRecord\(record, emit\); \}/.test(cmm), 'codex convertHistoryAsync isolates per record (one bad rollout record must not reject the rebuild)');
}

// ── ④ attach streaming reconciliation (design-harness-features §2.5) ───────
// The 2.339.2 heal ("the wrapper says the turn ended, the server still thinks
// it is streaming") gained a SECOND, higher rung: the harness's own turn state.
// The decision is PURE and shared with the live consumer, because a twin
// between "what the stream said" and "what attach believes" is the whole
// stuck-thinking family.
{
  const { reconcileAttachStreaming, SIDECAR_SETTLE_MS, AUTHORITATIVE_SETTLE_MS } = require(path.join(REPO, 'src/turn-state.js'));
  // no authority at all — today's behaviour, byte for byte
  ok(reconcileAttachStreaming({ isStreaming: true, sidecar: { streaming: false, ageMs: SIDECAR_SETTLE_MS + 1 } }).action === 'sidecar-heal',
    'no turn-state record: the 3s sidecar heal is unchanged (an old CLI keeps exactly the 2.339.2 behaviour)');
  ok(reconcileAttachStreaming({ isStreaming: true, sidecar: { streaming: false, ageMs: SIDECAR_SETTLE_MS - 1 } }).action === 'none',
    '…and it still refuses to heal inside the settle window (the mid-pipeline race guard)');
  // authority present
  ok(reconcileAttachStreaming({ turnStateSeen: true, turnState: 'running', isStreaming: false }).isStreaming === true,
    'authority: a re-attach mid-turn shows the turn as RUNNING even though nothing in the derived path could say so');
  ok(reconcileAttachStreaming({ turnStateSeen: true, turnState: 'requires_action', isStreaming: false }).isStreaming === true,
    "authority: 'requires_action' is a LIVE turn (paused on the user) — auto-resume must not treat it as idle");
  ok(reconcileAttachStreaming({ turnStateSeen: true, turnState: 'idle', isStreaming: true }).clearLabel === true,
    'authority: idle clears the stale spinner label along with the flag');
  ok(reconcileAttachStreaming({ turnStateSeen: true, turnState: 'running', isStreaming: true, sidecar: { streaming: false, ageMs: AUTHORITATIVE_SETTLE_MS - 1 } }).action === 'none',
    'authority: the sidecar (a derived observer) does not outrank the harness inside the 30s window');
  const stale = reconcileAttachStreaming({ turnStateSeen: true, turnState: 'running', isStreaming: true, sidecar: { streaming: false, ageMs: AUTHORITATIVE_SETTLE_MS + 1 } });
  ok(stale.action === 'sidecar-heal' && stale.staleAuthority === true,
    'authority: past 30s the backstop fires anyway and FLAGS it — a lost `idle` record must never wedge a session on "thinking" forever');
  // wiring: the ws attach path uses this decision and nothing else
  const wsh = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  ok(gateOf(/const rec = reconcileAttachStreaming\(\{/.test(wsh)) && !/Date\.now\(\) - st\.mtimeMs > 3000/.test(wsh),
    'ws attach reconciles through the pure decision (the inline 3s comparison is gone — no twin)');
  ok(verdictOf(/session\._turnState = 'idle';/.test(wsh)),
    'a stale-authority heal also RESETS the remembered state (else the next attach undoes the heal)');
  ok(verdictOf(/turnState: session\._turnStateSeen \? \(session\._turnState \|\| null\) : null,/.test(wsh)),
    'the attach payload states the turn state tri-state (null = never reported, which is NOT idle)');
}

// ── ⑤ RESUME BY SEQ (perf lane chunk D — the one wire change) ──────────────
// The REAL normalizer's ops through the REAL broadcast choke point
// (src/server/session-broadcast.js — server.js's broadcastToSession since
// chunk D) into fake ws clients, and the attach reply composed by the SAME
// calls ws-handler makes (resumeFor → attachedFrameText → armResume, pinned
// below). Red on the unfixed tree: no module, no `seq`, no cut, no replay.
{
  let SB = null;
  try { SB = require(path.join(REPO, 'src/server/session-broadcast.js')); } catch { }
  ok(!!SB && typeof SB.createSessionBroadcast === 'function', '⑤ the broadcast choke point is a module the suites can drive (src/server/session-broadcast.js)');
  // On the unfixed tree the legs still RUN — against a VERBATIM copy of the
  // 2.369.160 server.js broadcastToSession and today's attach payload — so
  // each one is red for its own reason, not only for the missing module.
  if (!SB) SB = {
    createSessionBroadcast: () => ({ broadcastToSession(session, id, msg) { const json = JSON.stringify(msg); for (const client of session.clients.keys()) { if (client.readyState === 1) { try { client.send(json); } catch {} } } } }),
    resumeFor: () => ({ held: false }), armResume() { }, clientCaps() { return null; },
    attachedFrameText: (p, r, slabOf) => JSON.stringify({ ...p, ...slabOf() }),
  };
  {
    const { createSessionBroadcast, resumeFor, attachedFrameText, armResume, clientCaps } = SB;
    const events = [];
    const { broadcastToSession } = createSessionBroadcast({ event: (name, detail) => events.push({ name, detail }), log: { warn() { } } });
    const fakeWs = (name) => ({ name, readyState: 1, bufferedAmount: 0, frames: [], send(t) { this.frames.push(t); } });
    const mkSession = (id) => {
      const session = { backend: 'claude', clients: new Map(), _normalizer: createMessageManager('claude', id), _normEpoch: 1788550000000 };
      session._normalizer.onOp((op) => broadcastToSession(session, id, { type: 'msg', sessionId: id, ...op })); // the ws-create / boot-restore wiring, verbatim
      return session;
    };
    // the ws-handler attach, reduced to the calls it makes (pinned below)
    const attach = (session, id, ws, data) => {
      session.clients.set(ws, { cols: 120, rows: 30, caps: clientCaps(data) });
      const resume = resumeFor(session, data);
      ws.send(attachedFrameText({ type: 'attached', sessionId: id, mode: 'chat', totalCount: session._normalizer.total, normEpoch: session._normEpoch || 0 }, resume, () => ({ messages: session._normalizer.tailWindow(), turnMap: session._normalizer.turnMap() })));
      armResume(session, ws);
      return JSON.parse(ws.frames[ws.frames.length - 1]);
    };
    const msgs = (ws) => ws.frames.map((f) => JSON.parse(f)).filter((m) => m.type === 'msg');
    let T = 1788560100000;
    const at = () => new Date(T += 1000).toISOString();
    // seven live records: creates, tool edits (a tool_use then its result), and a tombstone
    const live = [
      { type: 'user', uuid: 'L-u1', timestamp: at(), message: { role: 'user', content: 'resume me' } },
      { type: 'assistant', uuid: 'L-a1', timestamp: at(), message: { id: 'msg_L1', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'first answer' }] } },
      { type: 'assistant', uuid: 'L-a2', timestamp: at(), message: { id: 'msg_L2', role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id: 'toolu_L2', name: 'Bash', input: { command: 'ls' } }] } },
      { type: 'user', uuid: 'L-r2', timestamp: at(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_L2', content: 'a\nb' }] } },
      { type: 'assistant', uuid: 'L-a3', timestamp: at(), message: { id: 'msg_L3', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'a doomed answer' }] } },
      { type: 'tombstone', message: { uuid: 'L-a3', message: { id: 'msg_L3' } } },
      { type: 'assistant', uuid: 'L-a4', timestamp: at(), message: { id: 'msg_L4', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'the real answer' }] } },
    ];

    // (a) every msg frame carries seq
    const id = 'sess-seq-a';
    const S = mkSession(id);
    await rebuildHistory(S, id, makeRecords(40), { budgetMs: 2 });
    const A = fakeWs('A'), B = fakeWs('B'), OLD = fakeWs('old');
    attach(S, id, A, { caps: ['op-seq'] });
    const b0 = attach(S, id, B, { caps: ['op-seq'] });
    attach(S, id, OLD, {}); // an old client: no caps
    ok(typeof b0.opSeq === 'number' && gateOf(Array.isArray(b0.messages)) && b0.slab === undefined, `(a) a plain attach carries the capability advert opSeq (${b0.opSeq}) beside today's slab`);
    feedLive(S, live[0]); feedLive(S, live[1]);
    const bSeen = msgs(B);
    const bLast = bSeen[bSeen.length - 1]?.seq;
    S.clients.delete(B); // B's socket drops (ws 'close' removes it from the map)
    for (const r of live.slice(2)) feedLive(S, r);
    const aMsgs = msgs(A);
    ok(aMsgs.length >= 7 && verdictOf(aMsgs.every((m) => Number.isInteger(m.seq))), `(a) every msg frame carries seq (${aMsgs.length} frames, seqs ${aMsgs.map((m) => m.seq).join(',')})`);
    ok(verdictOf(aMsgs.every((m, i) => i === 0 || m.seq === aMsgs[i - 1].seq + 1)), '(a) …consecutive, in the order the normalizer emitted them');
    ok(gateOf(aMsgs.some((m) => m.op === 'edit')) && verdictOf(aMsgs.some((m) => m.op === 'meta' && m.subtype === 'rewound')), '(a) the stream holds creates, edits and the tombstone\'s rewound op');
    ok(msgs(OLD).length === aMsgs.length && verdictOf(msgs(OLD).every((m, i) => m.seq === aMsgs[i].seq)), '(a) an old client gets the same frames (it ignores the seq it does not read)');

    // (c) a same-epoch resume inside the ring replays EXACTLY the frames A got after B's last, byte for byte
    const B2 = fakeWs('B2');
    const held = attach(S, id, B2, { caps: ['op-seq'], sinceSeq: bLast, sinceEpoch: S._normEpoch });
    const want = A.frames.filter((f) => { const m = JSON.parse(f); return m.type === 'msg' && m.seq > bLast; });
    const rawHeld = B2.frames[B2.frames.length - 1];
    const gotReplay = (held.replay || []).map((x) => JSON.stringify(x));
    ok(held.slab === 'held' && !('messages' in held) && !('turnMap' in held), `(c) the resume is HELD — no slab, no turn map (${Math.round(rawHeld.length / 1024 * 10) / 10} KB vs the slab's ${Math.round(A.frames[0].length / 1024 * 10) / 10} KB)`);
    ok(gotReplay.length === want.length && gotReplay.length >= 5 && gotReplay.join('\n') === want.join('\n'), `(c) the replay is byte-identical to the ${want.length} frames the connected client received after seq ${bLast}`);
    ok(held.opSeq === aMsgs[aMsgs.length - 1].seq, `(c) opSeq names the last frame (${held.opSeq})`);
    ok(verdictOf(want.every((f) => rawHeld.includes(f))), '(c) the frames ride INSIDE the attached text verbatim (spliced, never re-serialized)');
    // replayed into a fresh normalizer-side mirror, the resumed client ends where A is
    const mirror = (frames) => { const m = new Map(); for (const f of frames) { const o = typeof f === 'string' ? JSON.parse(f) : f; if (o.type !== 'msg') continue; if (o.op === 'create') m.set((o.message || o.msg).id, JSON.stringify((o.message || o.msg).content)); if (o.op === 'edit' && m.has(o.id) && o.fields.content) m.set(o.id, JSON.stringify(o.fields.content)); } return [...m].join('|'); };
    ok(mirror([...B.frames, ...(held.replay || [])]) === mirror(A.frames), '(c) B\'s frames before the drop + the replay = A\'s view of every live message (creates and edits)');

    // (b) the cut: a caps client past the limit gets ONE lagged and nothing more; a no-caps client keeps everything
    const C = fakeWs('C'), D = fakeWs('D');
    attach(S, id, C, { caps: ['op-seq'] });
    attach(S, id, D, {});
    C.bufferedAmount = 5 * 1048576; D.bufferedAmount = 5 * 1048576;
    const before = { c: C.frames.length, d: D.frames.length, ev: events.length, seq: (S._opRing?.seq ?? 0) };
    const more = [
      { type: 'user', uuid: 'L-u9', timestamp: at(), message: { role: 'user', content: 'while wedged 1' } },
      { type: 'assistant', uuid: 'L-a9', timestamp: at(), message: { id: 'msg_L9', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'while wedged 2' }] } },
      { type: 'user', uuid: 'L-u10', timestamp: at(), message: { role: 'user', content: 'while wedged 3' } },
    ];
    for (const r of more) feedLive(S, r);
    const emitted = (S._opRing?.seq ?? 0) - before.seq;
    const cNew = C.frames.slice(before.c).map((f) => JSON.parse(f));
    const dNew = D.frames.slice(before.d).map((f) => JSON.parse(f));
    ok(cNew.length === 1 && cNew[0].type === 'lagged' && cNew[0].sessionId === id && cNew[0].normEpoch === S._normEpoch && verdictOf(Number.isInteger(cNew[0].seq)), `(b) the capable client past the limit got exactly ONE lagged frame naming {normEpoch, seq} and no msg (${JSON.stringify(cNew.map((m) => m.type))})`);
    ok(emitted >= 3 && dNew.filter((m) => m.type === 'msg').length === emitted, `(b) the no-caps client past the SAME limit still got every frame (${dNew.length} of ${emitted}) — never a silent drop`);
    const lagEv = events.slice(before.ev).filter((e) => e.name === 'ws-lagged');
    ok(lagEv.length === 1 && verdictOf(/5242880 bytes queued/.test(lagEv[0].detail)), `(b) telemetry ws-lagged once, with the queue size (${lagEv[0]?.detail})`);
    // the lagged client resumes from the seq it names — the replay covers exactly what it missed
    C.bufferedAmount = 0;
    const cHeld = attach(S, id, C, { caps: ['op-seq'], sinceSeq: cNew[0].seq, sinceEpoch: S._normEpoch });
    ok(cHeld.slab === 'held' && cHeld.replay?.length === emitted && cHeld.replay.map((x) => JSON.stringify(x)).join('\n') === D.frames.slice(-emitted).join('\n'), `(b) its re-attach resumes by seq: the ${emitted} frames it was cut from, byte-identical to what the uncut client got`);
    feedLive(S, { type: 'user', uuid: 'L-u11', timestamp: at(), message: { role: 'user', content: 'after resume' } });
    ok(JSON.parse(C.frames[C.frames.length - 1]).type === 'msg', '(b) after the re-attach its frames flow again');
    // a caps client NOT yet answered by `attached` is never cut (it has no view to answer lagged with)
    {
      const E2 = fakeWs('E2'); E2.bufferedAmount = 9e6;
      S.clients.set(E2, { cols: 120, rows: 30, caps: ['op-seq'] }); // mid-attach: registered, no attached yet
      feedLive(S, { type: 'user', uuid: 'L-u12', timestamp: at(), message: { role: 'user', content: 'mid attach' } });
      ok(E2.frames.length === 1 && JSON.parse(E2.frames[0]).type === 'msg', '(b) a client registered but not yet answered by attached keeps delivery (no lagged before a view exists)');
      S.clients.delete(E2);
    }
    // an entry rewrite that is not an attach (a resize) keeps the caps + arming (seqStateOf, pinned below)
    {
      const wsh = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
      ok(verdictOf(/session\.clients\.set\(ws, \{ \.\.\.seqStateOf\(prev\), cols: data\.cols, rows: data\.rows, real: true \}\)/.test(wsh)), '(b) a resize keeps the entry\'s op-seq state (caps / armed / lagged) — only an attach starts it over');
    }

    // (d) sinceSeq older than the ring ⇒ the full attached with messages
    {
      const id2 = 'sess-seq-d';
      const S2 = mkSession(id2);
      try { S2._opRing = require(path.join(REPO, 'src/op-seq.js')).createOpRing({ cap: 3 }); } catch { } // a tiny ring: the same code, a smaller bound
      await rebuildHistory(S2, id2, makeRecords(10), { budgetMs: 2 });
      const X = fakeWs('X');
      attach(S2, id2, X, { caps: ['op-seq'] });
      for (let i = 0; i < 6; i++) feedLive(S2, { type: 'user', uuid: 'D-u' + i, timestamp: at(), message: { role: 'user', content: 'd ' + i } });
      const full = attach(S2, id2, fakeWs('Y'), { caps: ['op-seq'], sinceSeq: 1, sinceEpoch: S2._normEpoch });
      ok(full.slab === undefined && gateOf(Array.isArray(full.messages)) && full.messages.length > 0 && !('replay' in full) && full.opSeq === 6, `(d) sinceSeq 1 fell off a 3-frame ring ⇒ the full attached with messages (${full.messages.length}) and opSeq ${full.opSeq}`);
      // (e) an epoch mismatch ⇒ full attached
      const ep = attach(S2, id2, fakeWs('Z'), { caps: ['op-seq'], sinceSeq: 5, sinceEpoch: S2._normEpoch - 1 });
      ok(ep.slab === undefined && gateOf(Array.isArray(ep.messages)) && !('replay' in ep), '(e) a sinceEpoch that is not the session\'s ⇒ the full attached (the old ids mean nothing)');
      // (f) the ring resets on rebuildHistory (a new epoch)
      const heldBefore = attach(S2, id2, fakeWs('W'), { caps: ['op-seq'], sinceSeq: 5, sinceEpoch: S2._normEpoch });
      ok(heldBefore.slab === 'held' && heldBefore.replay?.length === 1, '(f) (control) before the rebuild the same request is held');
      const epochBefore = S2._normEpoch, seqBefore = (S2._opRing?.seq ?? 0);
      await new Promise((r) => setTimeout(r, 2));
      await rebuildHistory(S2, id2, makeRecords(12), { budgetMs: 2 });
      ok(S2._normEpoch !== epochBefore && (S2._opRing?.size ?? -1) === 0 && (S2._opRing?.seq ?? 0) === seqBefore, `(f) rebuildHistory resets the ring with the epoch (held ${(S2._opRing?.size ?? -1)}, seq stays ${(S2._opRing?.seq ?? 0)} — never reused)`);
      const afterOld = attach(S2, id2, fakeWs('V'), { caps: ['op-seq'], sinceSeq: 5, sinceEpoch: epochBefore });
      const afterNewEpochOldSeq = attach(S2, id2, fakeWs('U'), { caps: ['op-seq'], sinceSeq: 5, sinceEpoch: S2._normEpoch });
      ok(gateOf(Array.isArray(afterOld.messages)) && verdictOf(Array.isArray(afterNewEpochOldSeq.messages)), '(f) after it, neither the old epoch nor an old seq under the new epoch is held');
    }
    // ordering: nothing between the verdict and the send awaits (a replay is followed by exactly the later frames)
    {
      const wsh = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
      const i0 = wsh.indexOf('const resume = resumeFor(session, data);');
      const i1 = wsh.indexOf('armResume(session, ws);', i0);
      ok(i0 > 0 && i1 > i0 && !/\bawait\b/.test(wsh.slice(i0, i1).replace(/\/\/.*$/gm, '')), 'wiring: ws-handler\'s live attach runs resumeFor → attachedFrameText → armResume with NO await between the verdict and the send');
      ok(gateOf(/ws\.send\(attachedFrameText\(livePayload, resume, \(\) => \(\{/.test(wsh)) && verdictOf(/session\.clients\.set\(ws, \{ cols: 120, rows: 30, caps: clientCaps\(data\) \}\)/.test(wsh)), 'wiring: the attach records the client\'s caps and sends the composed frame');
      const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
      ok(gateOf(/const \{ broadcastToSession \} = require\('\.\/src\/server\/session-broadcast\.js'\)\.createSessionBroadcast\(\);/.test(srv)) && !/function broadcastToSession\(/.test(srv), 'wiring: server.js\'s broadcastToSession IS the module\'s (no second copy)');
      const norm = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
      ok(verdictOf(/session\._normEpoch = Math\.max\(Date\.now\(\), \(Number\(session\._normEpoch\) \|\| 0\) \+ 1\);[\s\S]{0,700}if \(session\._opRing\) session\._opRing\.reset\(\);/.test(norm)), 'wiring: rebuildHistory resets the ring beside the epoch');
    }
  }
}

// ═══ ④ VERIFY r6 (S2): the HELD PEER CARDS — the bound says so, a kill leaks nothing, the replay never doubles a delivery the transcript recorded ═══
console.log('— ④ verify r6: cards fed BEFORE the first attach — bounded (said), collected with a killed session, replayed once against the transcript\'s own record');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const mk = (id) => ({ backend: 'claude', claudeSessionId: 'conv-' + id, _normalizer: createMessageManager('claude', id), _historyLoaded: false });
  const peerCards = (mm) => mm.messages.filter((m) => m.originKind === 'peer-message').map((m) => (m.content || []).map((b) => b.text || '').join(''));
  const ts = () => new Date().toISOString();
  const user = (uuid, content) => ({ type: 'user', message: { role: 'user', content }, uuid, timestamp: ts(), promptSource: 'sdk' });
  const peerRec = (uuid, text, extra = {}) => ({ type: 'user', message: { role: 'user', content: 'Another Claude session sent a message:\n' + text }, isMeta: true, origin: { kind: 'peer', from: 'unknown', ...extra }, promptSource: 'sdk', uuid, timestamp: ts() });
  // (a) the bound: the NEWEST 32 stay, the oldest go, the journal says how many (once at the first drop, then every 32nd)
  const lines = []; const origLog = console.log; console.log = (...a) => lines.push(a.join(' '));
  const sa = mk('r6a');
  for (let i = 0; i < 70; i++) feedPeerCard(sa, { fromName: 'VibeSpace browser', text: `card ${i}`, recorded: `card ${i}` });   // C1: the held list keeps only `recorded` cards (an own notice has the ring)
  console.log = origLog;
  ok(sa._heldPeerCards.length === N.HELD_PEER_CARDS_CAP && sa._heldPeerCards[0].text === 'card 38' && sa._heldPeerCards.at(-1).text === 'card 69', `70 recorded cards before the first attach ⇒ the newest ${N.HELD_PEER_CARDS_CAP} held (card 38 … card 69)`);
  const drops = lines.filter((l) => /held peer cards for conv-r6a: the bound \(32\) dropped the oldest 1 \((\d+) dropped so far/.test(l));
  ok(drops.length === 2 && gateOf(/\(1 dropped so far/.test(drops[0])) && verdictOf(/\(32 dropped so far/.test(drops[1])), `the journal names the count at the first drop and every 32nd (${drops.length} lines for 38 drops), never per card`, JSON.stringify(lines.slice(0, 3)));
  await rebuildHistory(sa, 'r6a', [user('u0', 'hi')], { budgetMs: 1 });
  ok(peerCards(sa._normalizer).length === 32 && peerCards(sa._normalizer)[0] === 'card 38' && sa._heldPeerCards === null, 'the first attach replays the held 32 after the history and clears the hold');
  // (b) a kill before any attach: activeSessions.delete drops the ONLY holder — the session object and its cards are collectable
  {
    const v8 = require('node:v8'), vm = require('node:vm');
    v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
    const active = new Map();
    const make = () => { const s = mk('r6b'); active.set('r6b', s); for (let i = 0; i < 5; i++) feedPeerCard(s, { fromName: 'x', text: 'held ' + i }); const r = new WeakRef(s); active.delete('r6b'); return r; }; // a SYNC helper: an async function's block locals live in its suspended frame
    const ref = make();
    await new Promise((r) => setTimeout(r, 5)); gc(); await new Promise((r) => setTimeout(r, 5)); gc(); await new Promise((r) => setTimeout(r, 5));
    ok(ref.deref() === undefined, 'a session killed before its first attach (activeSessions.delete) is collected with its held cards — no module-level holder, nothing persisted');
    const src = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
    ok(!/const\s+\w*[hH]eld\w*\s*=\s*new (Map|Set|WeakMap)/.test(src), 'normalizers.js keeps no module-level map of held cards');
  }
  // (c) the replay vs the transcript: a DELIVERED card (the ladder's `recorded` text) whose JSONL user record the rebuild renders — once;
  // a display-only card (the takeover card, no `recorded`) — once; a same-body repeat — one per delivery; a recorded card whose
  // record is not there yet — replayed; a summary card — answered by its RECORDED text
  const HB = 'Control of the "Team" browser is back with you — the page is now https://x/a. Re-run what was interrupted: fill.';
  const sc = mk('r6c');
  feedPeerCard(sc, { fromName: 'VibeSpace browser', text: HB, recorded: HB });
  feedPeerCard(sc, { fromName: 'VibeSpace browser', text: 'The user took over the "Team" browser; 1 operation was interrupted: fill.' });
  await rebuildHistory(sc, 'r6c', [user('u1', 'do the form'), peerRec('u2', HB)], { budgetMs: 1 });
  const pc = peerCards(sc._normalizer);
  ok(pc.filter((t) => t.includes('Re-run what was interrupted: fill')).length === 1 && pc.filter((t) => t.includes('took over the "Team"')).length === 1, 'a delivered handback the transcript recorded renders ONCE (the record answers for the held card); the display-only takeover card renders once', JSON.stringify(pc));
  const sr = mk('r6r');
  feedPeerCard(sr, { fromName: 'Background Work · watch-x', text: 'job fired', recorded: 'job fired' });
  feedPeerCard(sr, { fromName: 'Background Work · watch-x', text: 'job fired', recorded: 'job fired' });
  await rebuildHistory(sr, 'r6r', [peerRec('r1', 'job fired'), peerRec('r2', 'job fired')], { budgetMs: 1 });
  ok(peerCards(sr._normalizer).length === 2, 'a same-body repeat (two deliveries, two records) keeps one card per delivery — each record answers for ONE card (the 2.362.2 lesson)');
  const sq = mk('r6q');
  feedPeerCard(sq, { fromName: 'VibeSpace browser', text: HB, recorded: HB });
  await rebuildHistory(sq, 'r6q', [user('u3', 'busy')], { budgetMs: 1 });
  ok(peerCards(sq._normalizer).length === 1, 'CONTROL: a recorded card whose record is NOT in the transcript yet (a busy CLI queued the delivery) is replayed — never lost');
  const ss = mk('r6s');
  feedPeerCard(ss, { fromName: 'Lark', text: '3 conversations: 5 messages — digest', recorded: 'The full digest\nline 2' });
  await rebuildHistory(ss, 'r6s', [peerRec('d1', 'The full digest\nline 2')], { budgetMs: 1 });
  ok(peerCards(ss._normalizer).length === 1 && !peerCards(ss._normalizer)[0].startsWith('3 conversations'), 'a summary card (channels: cardText ≠ the posted text) is answered by its RECORDED text — the record renders, the summary is not replayed beside it');
  const sm = mk('r6m');
  feedPeerCard(sm, { fromName: 'scout-7', text: 'found the doc', msgId: 'm-77' });
  ok(!sm._heldPeerCards, 'a harness-delivered message (msgId) is never held');
  await rebuildHistory(sm, 'r6m', [peerRec('m1', 'found the doc', { name: 'scout-7', msg_id: 'm-77' })], { budgetMs: 1 });
  ok(peerCards(sm._normalizer).length === 1, '…the transcript renders it once');
  // a card fed DURING the rebuild rides the queue and meets the same rule
  const sd = mk('r6d');
  const p = rebuildHistory(sd, 'r6d', [peerRec('q1', HB)], { budgetMs: 1 });
  feedPeerCard(sd, { fromName: 'VibeSpace browser', text: HB, recorded: HB });
  feedPeerCard(sd, { fromName: 'VibeSpace browser', text: 'display only' });
  await p;
  ok(peerCards(sd._normalizer).filter((t) => t.includes('Re-run')).length === 1 && verdictOf(peerCards(sd._normalizer).includes('display only')), 'a recorded card queued mid-rebuild is answered by the record too; a display-only one lands');
  // WIRED: the ladder's card carries `recorded` = the posted text
  ok(verdictOf(/emitPeerCard\?\.\(cid, \{ fromName: opts\.fromName \|\| null, text: opts\.cardText \|\| text, recorded: text(, kind)?(?:, \.\.\.\(opts\.channel \? \{ channel: opts\.channel \} : \{\}\))?(?:, \.\.\.\(opts\.group \? \{ group: opts\.group \} : \{\}\))? \}\)/.test(fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8'))), 'WIRED: conversation-deliver\'s cardOk carries `recorded` (the exact text the CLI recorded)');
}

// ═══ ⑤ ROW B-422c: a history the transcript reader REFUSED — the rebuild says so, keeps the held cards, places live cards ═══
console.log('— ⑤ row B-422c: a rebuild of a history the reader refused (notLoaded)');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const peerCards = (mm) => mm.messages.filter((m) => m.originKind === 'peer-message').map((m) => (m.content || []).map((b) => b.text || '').join(''));
  const rec = (uuid, content) => ({ type: 'user', message: { role: 'user', content }, uuid, timestamp: new Date().toISOString(), promptSource: 'sdk' });
  const mk = (id) => ({ backend: 'claude', claudeSessionId: 'conv-' + id, _normalizer: createMessageManager('claude', id), _historyLoaded: false });
  const s = mk('nl');
  feedPeerCard(s, { fromName: 'VibeSpace browser', text: 'held across', recorded: 'held across' });   // a delivery the CLI recorded: the held list
  feedPeerCard(s, { fromName: 'VibeSpace browser', text: 'ringed across' });   // C1: VibeSpace's own notice — the conversation's ring
  const other = mk('nl-pre');
  await rebuildHistory(s, 'nl', [rec('n0', 'hi')], { budgetMs: 1, notLoaded: 'transcript_reader_restarting' });
  ok(s._historyLoaded === false && s._historyNotLoaded === 'transcript_reader_restarting' && Array.isArray(s._heldPeerCards) && s._heldPeerCards.length === 1 && !!s._noticeCards && s._noticeCards.list.length === 1 && peerCards(s._normalizer).includes('held across') && peerCards(s._normalizer).includes('ringed across'),
    'not loaded: the history stays unloaded, THE REBUILD says so (_historyNotLoaded), the held card (a recorded delivery) and the ringed one (VibeSpace\'s own notice, C1) are shown AND kept for the next rebuild', JSON.stringify({ loaded: s._historyLoaded, nl: s._historyNotLoaded, held: s._heldPeerCards && s._heldPeerCards.length, ring: s._noticeCards && s._noticeCards.list.length }));
  const block = { type: 'browser_proposal', id: 'bl-0a1b2c3d', at: Date.now() };
  ok(N.feedProposalCard(s, block) === true && N.feedProposalCard(other, { ...block, id: 'bl-0a1b2c3e' }) === false,
    'a live card is placed in the rebuilt-but-not-loaded view (rebuiltView); the control: before any rebuild it waits for the first');
  await rebuildHistory(s, 'nl', [rec('n0', 'hi')], { budgetMs: 1 });
  ok(s._historyLoaded === true && s._historyNotLoaded === null && s._heldPeerCards === null && peerCards(s._normalizer).filter((x) => x === 'held across').length === 1 && peerCards(s._normalizer).filter((x) => x === 'ringed across').length === 1,
    'the next rebuild loads it: loaded, nothing said, the held card replayed ONCE into the new view, the hold cleared; the ringed notice drawn ONCE', JSON.stringify({ loaded: s._historyLoaded, nl: s._historyNotLoaded, cards: peerCards(s._normalizer) }));
}


// ── r6974 THE LOAD LINE (the heap incident of 2.369.425; the design round's memo, «the load line») ────────────────────────────────
// At most TWO conversations hub-wide between «history read asked» and «rebuild settled» (PURE src/load-line.js + its queue
// src/server/load-line.js, entered by the attach in its pending window). Each leg has its red control: the ONE SEAM (the bound set to
// none — the release's road), or a copy of src/ws-handler.js that forgets one piece. Waits are counted turns or the line's own facts.
{
  const LLP = require(path.join(REPO, 'src/load-line.js'));
  const LLQ = require(path.join(REPO, 'src/server/load-line.js'));
  const turns = (n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : setImmediate(f)); setImmediate(f); });
  const until = async (f, n = 4000) => { for (let i = 0; i < n && !f(); i++) await turns(1); return !!f(); };
  const untilMs = async (f, steps = 400) => { for (let i = 0; i < steps && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return !!f(); };   // a fact the line's own timers bring (counted, ≤ 2 s)
  // THE READERS OF ONE TURN, COUNTED (主开发 r15134 — the two PACE legs of B-54e3): reader i's whole read runs under its number (an
  // AsyncLocalStorage follows it through its awaits); each JSON.parse of a line says whose it was and in which turn of the loop (one
  // immediate a turn). → { most: the readers that parsed in one same turn, seen: the readers whose parse was read at all, turns }
  const WHOSE = new (require('node:async_hooks').AsyncLocalStorage)();
  const readersOfATurn = async (n, readOne) => {
    const real = JSON.parse, by = new Map(), seen = new Set(); let turn = 0, on = true;
    const beat = () => { turn++; if (on) setImmediate(beat); }; setImmediate(beat);
    JSON.parse = function (...a) { const reader = WHOSE.getStore(); if (reader !== undefined) { seen.add(reader); if (!by.has(turn)) by.set(turn, new Set()); by.get(turn).add(reader); } return real.apply(this, a); };
    try { const all = await Promise.all(Array.from({ length: n }, (_, i) => WHOSE.run(i, () => readOne(i)))); return { all, most: Math.max(0, ...[...by.values()].map((s) => s.size)), seen: seen.size, turns: by.size }; }
    finally { on = false; JSON.parse = real; }
  };
  // ① THE PURE TABLE — each boundary its own row
  const V = (o) => LLP.admitVerdict(o);
  const rows = [
    ['one in the making of two ⇒ take', V({ bound: 2, inMaking: 1 }) === 'take'],
    ['two in the making of two ⇒ wait', V({ bound: 2, inMaking: 2 }) === 'wait'],
    ['a loaded conversation passes with no slot, at the bound too', V({ bound: 2, inMaking: 2, loaded: true }) === 'pass'],
    ['the second asker of a conversation in the making JOINS (a free slot or not): no second slot', V({ bound: 2, inMaking: 1, held: true }) === 'join' && V({ bound: 2, inMaking: 2, held: true }) === 'join'],
    ['no bound (the seam off) passes every ask — the release\'s road', V({ bound: Infinity, inMaking: 99 }) === 'pass'],
    ['a person\'s load before a bulk resume\'s (the bulk one asked first)', LLP.nextWaiter([{ bulk: true, seq: 1 }, { bulk: false, seq: 2 }]) === 1],
    ['first come first served within each class', LLP.nextWaiter([{ bulk: false, seq: 5 }, { bulk: false, seq: 3 }]) === 1 && LLP.nextWaiter([{ bulk: true, seq: 9 }, { bulk: true, seq: 4 }]) === 1],
    ['nobody waits ⇒ none picked', LLP.nextWaiter([]) === -1],
    ['the deadline: overdue at it, not a millisecond before', LLP.overdue(0, LLP.SLOT_DEADLINE_MS) === true && LLP.overdue(0, LLP.SLOT_DEADLINE_MS - 1) === false],
    ['the seam: «off» ⇒ no bound, an integer ⇒ that bound, else the default 2', LLP.boundOf('off') === Infinity && LLP.boundOf('3') === 3 && LLP.boundOf('') === 2 && LLP.boundOf('0') === 2 && LLP.boundOf('x') === 2 && LLP.boundOf(undefined) === 2],
    ['the journal line names the conversation, the wait and the time', /sess-x: its history load held a slot 301\.5 s \(it waited 2 s for it\) — past the 300 s bound/.test(LLP.letGoWords({ key: 'sess-x', waitedMs: 2000, heldMs: 301500, deadlineMs: 300000 }))],
  ];
  for (const [n, c] of rows) ok(c === true, 'THE LOAD LINE (PURE): ' + n);

  // ② THE QUEUE WITH PLANTED PROMISES — 40 first loads in one tick; a planted read (2 turns) and a planted rebuild (6 turns, ONE AT A
  // TIME on a chain, as src/normalizers.js rebuilds). THE CHAIN STAYS FED: a rebuild is FED when its read had ended before the rebuild
  // ahead of it ended (one read ahead) — the chain never idles waiting for a read.
  const loads = async (b, n = 40) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(b);
    let inFlight = 0, peakOwn = 0, peakLine = 0, done = 0, ended = 0, unfed = 0, pos = 0, chain = Promise.resolve();
    const loaded = new Array(n).fill(false);
    const one = async (i) => {
      const t = await LLQ.enter('c' + i, { loaded: () => loaded[i] });
      try {
        inFlight++; peakOwn = Math.max(peakOwn, inFlight); peakLine = Math.max(peakLine, LLQ.stats().inMaking);
        await turns(2);                                  // the read
        const endedAtRead = ended, p = pos++;
        if (p >= 1 && endedAtRead >= p) unfed++;          // the rebuild ahead had ended before this read did: the chain idled
        const r = chain.then(() => turns(6)).then(() => { ended++; });
        chain = r; await r;
        loaded[i] = true; done++;
      } finally { inFlight--; if (t) t.leave(); }
    };
    await Promise.all(Array.from({ length: n }, (_, i) => one(i)));
    const s = LLQ.stats();
    return { peakOwn, peakLine, done, unfed, after: s.inMaking + s.slots + s.waiting };
  };
  const two = await loads(2), none = await loads(Infinity), oneLane = await loads(1);
  ok(two.peakOwn <= 2 && two.peakLine === 2 && two.done === 40 && two.after === 0, `THE LOAD LINE: 40 first loads in one tick — never more than 2 in the making (${two.peakOwn} at most), all 40 ended, the line empty after`, JSON.stringify(two));
  ok(none.peakOwn === 40 && none.done === 40, `RED CONTROL (the seam off — the release's road): all 40 in the making at once (${none.peakOwn}) — the pile`, JSON.stringify(none));
  ok(two.unfed === 0, `THE CHAIN STAYS FED at a bound of 2: every rebuild's read had ended before the rebuild ahead of it (${two.unfed} idle of 39)`, JSON.stringify(two));
  ok(oneLane.unfed === 39 && oneLane.done === 40, `RED CONTROL (a bound of 1 planted): the chain idles before every rebuild but the first (${oneLane.unfed} of 39)`, JSON.stringify(oneLane));

  // ③ A SLOT IS THE CONVERSATION's (law 5) and EVERY EXIT LEAVES (law 6), at the queue
  {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
    const order = [];
    const hold = () => { let r; const p = new Promise((x) => { r = x; }); return { p, r }; };
    const h = { a: hold(), b: hold() };
    const ta = await LLQ.enter('A'), tb = await LLQ.enter('B');
    const pc = LLQ.enter('C').then((t) => { order.push('C'); return t; });
    let aLoaded = false;
    const pa2 = LLQ.enter('A', { loaded: () => aLoaded }).then((t) => { order.push('A2 ' + (t && t.kind)); return t; });   // a second asker of A: joins
    await turns(3);
    const joined = LLQ.stats().joined, inMaking0 = LLQ.stats().inMaking;
    // A's loader exits BEFORE loading (its socket closed): the slot stays A's — its joiner takes it over, C still waits
    try { throw new Error('planted throw in the read'); } catch { } finally { ta.leave(); }
    await turns(3);
    const afterA = { order: order.slice(), inMaking: LLQ.stats().inMaking, waiting: LLQ.stats().waiting };
    const ta2 = await pa2;
    // B's rebuild settles: its slot frees, C takes it
    tb.leave(); const tc = await pc;
    // A's heir loads and settles: nobody waits
    aLoaded = true; ta2.leave(); tc.leave();
    const end = LLQ.stats();
    ok(joined === 1 && inMaking0 === 2 && afterA.order.join(',') === 'A2 slot' && afterA.inMaking === 2 && afterA.waiting === 1 && order.join(',') === 'A2 slot,C' && end.inMaking === 0 && end.slots === 0 && end.handedOver === 1,
      'THE LOAD LINE: the slot is the CONVERSATION\'s — a second asker of A joined (no second slot); A\'s first asker leaving before it loaded (a throw, under its finally) handed the slot to A\'s joiner, never to C waiting; each leave freed what it held, the line empty at the end', JSON.stringify({ joined, inMaking0, afterA, order, end }));
    // a joiner of a conversation whose load SETTLED passes with no slot
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
    let dLoaded = false;
    const td = await LLQ.enter('D'); const pd2 = LLQ.enter('D', { loaded: () => dLoaded });
    dLoaded = true; td.leave(); const td2 = await pd2;
    ok(!!td2 && td2.kind === 'pass' && LLQ.stats().slots === 0, 'THE LOAD LINE: a second asker of a conversation whose load settled while it waited PASSES — no slot, no second read', JSON.stringify({ kind: td2 && td2.kind, s: LLQ.stats() }));
  }

  // ④ NO SLOT IS HELD SILENTLY (law 7): a load that never settles is let go of at the deadline — the journal names it, the next loads
  {
    const said = [];
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(1); LLQ.setLoadLineTimes({ deadlineMs: 30, journal: (l) => said.push(l) });
    const stuck = await LLQ.enter('stuck-conv');   // never left
    const next = LLQ.enter('next-conv');
    let got = null; next.then((t) => { got = t; });
    const freed = await untilMs(() => !!got);
    ok(gateOf(freed) && !!stuck && gateOf(got) && got.kind === 'slot' && LLQ.stats().letGo === 1 && said.length === 1 && verdictOf(/stuck-conv: its history load held a slot .* past the 0 s bound the line lets go/.test(said[0])),
      `THE LOAD LINE: a load that never settles is let go of at its deadline — the journal names the conversation, the wait and the time («${(said[0] || '').slice(0, 90)}…»), and the next conversation loads`, JSON.stringify({ freed, letGo: LLQ.stats().letGo, said }));
    if (got) got.leave();
    LLQ.resetLoadLine(); LLQ.setLoadLineTimes({ deadlineMs: 1e9 });
    const stuck2 = await LLQ.enter('stuck-conv'); let got2 = null; LLQ.enter('next-conv').then((t) => { got2 = t; });
    const freed2 = await untilMs(() => !!got2, 40);   // 200 ms: past the 30 ms the leg above let go at
    ok(!!stuck2 && !freed2, 'RED CONTROL (no deadline): every later load waits behind the stuck one', JSON.stringify({ freed2 }));
    LLQ.resetLoadLine(); LLQ.setLoadLineTimes({ deadlineMs: LLP.SLOT_DEADLINE_MS, journal: (l) => console.warn(l) }); LLQ.setLoadLineBound(2);
  }

  // ⑤ THE REAL ATTACH over stand-in sockets (test-codex-history-line's rig: the tree's src/ws-handler.js, a fake wss, a context that
  // answers what an attach asks). The conversations are opencode's (its harness warms nothing); their READERS are planted: a read
  // waits on its own gate, the records are none — so every count is the line's alone.
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const os = require('os');
  const wshSrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const MC = mutantCopies('load-line', REPO);
  const copy = (tag, edits) => { let t = wshSrc; for (const [from, to] of edits) t = anchored(t, from, to, 'the load line red: ' + tag); return MC.load('src/ws-handler.js', t, tag); };
  const hubData = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-load-line-')), scratchDir = path.join(hubData, 'buffers'); fs.mkdirSync(scratchDir);   // B-fc0d: the hub's data folder is one step above its buffers
  const rig = (WSH, n, tag) => {
    const sessions = new Map(), gates = new Map(), cnt = { reads: 0, raws: 0 };
    const gate = (id) => { if (!gates.has(id)) { let r; const p = new Promise((x) => { r = x; }); gates.set(id, { p, r, open: false }); } return gates.get(id); };
    const reader = (s0, id) => ({ _read: false, raw() { cnt.raws++; return []; }, async rawAsync({ wanted } = {}) { if (this._read) return []; if (typeof wanted === 'function' && !wanted()) return null; cnt.reads++; await gate(id).p; this._read = true; if (typeof wanted === 'function' && !wanted()) return null; return []; },
      chatStatus: () => ({}), wrapperMeta: () => ({}), activePendingPermissions: () => ({}), taskState: () => null, isStreaming: false, notLoaded: null, fromStart: true });
    const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: scratchDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
      broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: reader }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
    const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
    WSH.registerWsHandler(wss, ctx);
    const sids = Array.from({ length: n }, (_, i) => `ll-${tag}-${i}`);
    for (const sid of sids) sessions.set(sid, { backend: 'opencode', mode: 'chat', backendSessionId: 'oc-' + sid, cwd: '/srv/stand-in', buffer: '', name: sid, clients: new Map(), _normalizer: createMessageManager('opencode', sid), _historyLoaded: false, _normEpoch: 1 });
    const connect = () => { const h = {}, frames = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wss.clients.add(sock); on.connection(sock); return { sock, h, frames }; };
    const attached = (c, sid) => c.frames.filter((f) => f.type === 'attached' && f.sessionId === sid);
    const close = (c) => { c.sock.readyState = 3; try { c.h.close && c.h.close(); } catch { } };
    const openGates = () => { for (const g of gates.values()) if (!g.open) { g.open = true; g.r(); } };
    return { sessions, sids, cnt, gate, connect, attached, close, openGates };
  };
  const WSH = require(path.join(REPO, 'src/ws-handler.js'));
  // ⑤a THE BOUND, on the real attach: one page re-attaches 12 windows in one tick — 2 reads start, 10 wait (acked), then all 12 answer
  const storm = async (WSHx, tag, b) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(b);
    const R = rig(WSHx, 12, tag), c = R.connect();
    R.sids.forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: k + 1 })); });
    await until(() => R.cnt.reads >= Math.min(12, b), 4000); await turns(20);
    const first = { reads: R.cnt.reads, inMaking: LLQ.stats().inMaking, waiting: LLQ.stats().waiting };
    let peak = 0;
    const all = await until(() => { R.openGates(); peak = Math.max(peak, LLQ.stats().inMaking); return R.sids.every((sid) => R.attached(c, sid).length === 1); }, 8000);
    return { first, peak, all, reads: R.cnt.reads, after: LLQ.stats() };
  };
  const on2 = await storm(WSH, 'on', 2), off = await storm(WSH, 'off', Infinity);
  ok(on2.first.reads === 2 && on2.first.inMaking === 2 && on2.first.waiting === 10 && on2.peak <= 2 && gateOf(on2.all) && on2.reads === 12 && on2.after.slots === 0 && on2.after.waiting === 0,
    'THE LOAD LINE on the REAL attach: a page re-attaching 12 windows in one tick — 2 reads start, 10 wait in the line; never more than 2 in the making; all 12 answered once; the line empty after', JSON.stringify(on2));
  ok(off.first.reads === 12 && verdictOf(off.all), `RED CONTROL (the seam off — the release's road): all 12 reads start at once (${off.first.reads})`, JSON.stringify(off.first));

  // ⑤b EVERY EXIT LEAVES, on the real attach: a newer attach of the same window (attachId 2) arrives while the first holds the slot —
  // the first breaks at its newer-attach check (no read), its finally leaves, the newer takes the slot over and answers. RED: a copy
  // without the case's finally — the slot stays held and the newer attach never answers
  const supersede = async (WSHx, tag) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
    const R = rig(WSHx, 1, tag), c = R.connect(), sid = R.sids[0];
    c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1 }));
    c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 2 }));
    const answered = await until(() => { R.openGates(); return R.attached(c, sid).length >= 1; }, 3000);
    await turns(20);
    const a = R.attached(c, sid);
    return { answered, n: a.length, id: a[0] ? a[0].attachId : null, reads: R.cnt.reads, slots: LLQ.stats().slots, handedOver: LLQ.stats().handedOver };
  };
  const sup = await supersede(WSH, 'sup');
  const noFinally = copy('no-finally', [["          } finally { copyViewAnswered(ws, copyView); if (loadTicket) loadTicket.leave(); }   // r6974 THE LOAD LINE: EVERY exit leaves", '          } finally { copyViewAnswered(ws, copyView); }   // r6974 RED: no leave']]);
  const supRed = await supersede(noFinally, 'sup-red');
  ok(gateOf(sup.answered) && sup.n === 1 && sup.id === 2 && sup.reads === 1 && sup.slots === 0 && sup.handedOver === 1,
    'THE LOAD LINE, EVERY EXIT LEAVES (the real attach): a newer attach of the window came while the first held the slot — the first left at its newer-attach check without reading, the slot passed to the newer one (the conversation keeps it), which read once and answered (attachId 2); the line empty after', JSON.stringify(sup));
  ok(!supRed.answered && supRed.slots === 1, 'RED CONTROL (a copy without the case\'s finally): the first attach\'s break left its slot held — the newer one never answered', JSON.stringify(supRed));

  // ⑤c THE BELTS (the real attach): the page closes while 2 reads run and 10 windows wait ⇒ the 10 leave unread in the close's turn, the
  // 2 reads end unwanted ⇒ no rebuild starts, no answer text is built. RED: the release's road (the seam off, no `wanted`, no belts)
  const closing = async (WSHx, tag, b) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(b);
    const R = rig(WSHx, 12, tag), c = R.connect();
    R.sids.forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: k + 1 })); });
    await until(() => R.cnt.reads >= Math.min(12, b), 4000); await turns(20);
    const before = { reads: R.cnt.reads, waiting: LLQ.stats().waiting };
    R.close(c);
    const leftNow = LLQ.stats().waiting;
    R.openGates(); await turns(200);
    const answered = R.sids.filter((sid) => R.attached(c, sid).length).length;
    return { before, leftNow, reads: R.cnt.reads, rebuilds: R.cnt.raws, answered, after: LLQ.stats() };
  };
  const belts = await closing(WSH, 'belts', 2);
  const release = copy('no-belts', [
    [', wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === session });   // r6974 belt', ' });   // r6974 RED: no wanted'],
    ["                  if (ws.readyState !== WS_OPEN) break;   // r6974 belt: no rebuild started", '                  // r6974 RED: no belt'],
    ["              if (ws.readyState !== WS_OPEN) break;   // r6974 belt: a socket gone meanwhile", '              // r6974 RED: no belt'],
  ]);
  const beltsRed = await closing(release, 'belts-red', Infinity);
  ok(belts.before.reads === 2 && belts.before.waiting === 10 && belts.leftNow === 0 && belts.reads === 2 && belts.rebuilds === 0 && belts.answered === 0 && belts.after.slots === 0,
    'THE LOAD LINE\'s BELTS (the real attach): the page closed while 2 reads ran and 10 windows waited ⇒ the 10 left unread in the close\'s own turn, the 2 reads ended unwanted ⇒ no rebuild started (no records parsed for nobody), no answer built; the line empty', JSON.stringify(belts));
  ok(beltsRed.reads === 12 && beltsRed.rebuilds === 12, `RED CONTROL (the release's road — no line, no \`wanted\` at the first read, no belts): ${beltsRed.reads} reads and ${beltsRed.rebuilds} rebuilds for a page that had closed`, JSON.stringify(beltsRed));

  // ⑤d THE ACKS (law 3): a window waiting in the line is told at the attach's cadence (here 15 ms), and never after it leaves (its timer
  // stopped — read off the line, not off a clock). RED: a copy whose entry hands no ack — the waiting window hears nothing after its first
  const acks = async (WSHx, tag) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); LLQ.setLoadLineTimes({ ackMs: 15 });
    const R = rig(WSHx, 3, tag), c = R.connect();
    R.sids.forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: k + 1 })); });
    const w = R.sids[2], queuedAcks = () => c.frames.filter((f) => f.type === 'attach-ack' && f.sessionId === w && f.queued === true).length;
    const told = await untilMs(() => queuedAcks() >= 3);
    const n1 = queuedAcks(), timersWaiting = LLQ.stats().ackTimers;
    R.close(c);
    const after = LLQ.stats();
    LLQ.setLoadLineTimes({ ackMs: 10000 }); R.openGates(); await turns(50);
    return { told, n1, timersWaiting, waitingAfter: after.waiting, timersAfter: after.ackTimers };
  };
  const ak = await acks(WSH, 'acks');
  const noAck = copy('no-ack', [["                  ack: () => { try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } } });", '                  });   // r6974 RED: no ack']]);
  LLQ.setLoadLineTimes({ ackMs: 15 });
  const akRed = await (async () => { LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); const R = rig(noAck, 3, 'acks-red'), c = R.connect(); R.sids.forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: k + 1 })); }); await until(() => LLQ.stats().waiting === 1, 4000); const timers = LLQ.stats().ackTimers; R.close(c); R.openGates(); await turns(50); return { waiting: 1, timers }; })();
  LLQ.setLoadLineTimes({ ackMs: 10000 });
  ok(gateOf(ak.told) && ak.n1 >= 3 && ak.timersWaiting === 1 && ak.waitingAfter === 0 && ak.timersAfter === 0, `THE LOAD LINE's ACKS: the window waiting in the line was told at the cadence (${ak.n1} queued acks; its ack timer running), and when it left with its socket its timer stopped (the line's own count, never a clock)`, JSON.stringify(ak));
  ok(akRed.timers === 0, 'RED CONTROL (an entry that hands no ack): a window waiting in the line has no ack timer — it would hear nothing while it waits', JSON.stringify(akRed));

  // ⑥ THE WIRING, read from the source: the entry stands in the pending window after the kept copies' wait and BEFORE the task-state warm
  // (claude's whole-tail warm); the first read passes `wanted`; the close handler drops the socket's waiters; ONE finally ends the case
  const at = (x) => wshSrc.indexOf(x);
  const iKept = at('if (s0._keptLoad) { try { await s0._keptLoad; } catch { } }'), iEnter = at('loadTicket = await LOAD_LINE.enter(data.sessionId'), iWarm = at('              if (!hiddenAsk) await warmTaskStateFor(s0);');   // stage B: a hidden window's ask warms nothing
  ok(iKept > 0 && iEnter > iKept && iWarm > iEnter && wshSrc.split('await warmTaskStateFor(s0);').length === 2, 'THE LOAD LINE (wiring): the entry stands after the kept copies\' wait and before the task-state warm, in the pending window', JSON.stringify({ iKept, iEnter, iWarm }));
  ok(gateOf(/await readOffLoop\(sm, \{ bulk: bulkRead, label: data\.sessionId, short: asShort && !anew, anew, wanted: \(\) => ws\.readyState === WS_OPEN && activeSessions\.get\(data\.sessionId\) === session \}\);/.test(wshSrc)) && gateOf(/ws\.on\('close', \(\) => \{[\s\S]{0,700}try \{ LOAD_LINE\.dropSocket\(ws\); \} catch \{ \}/.test(wshSrc)) && wshSrc.split('} finally { copyViewAnswered(ws, copyView); if (loadTicket) loadTicket.leave(); }').length === 2,
    'THE LOAD LINE (wiring): the first read passes `wanted`; the close handler drops the socket\'s waiters; ONE finally leaves at every exit of the case');
  // ── r7039: THE ROUND's TWO MUSTS and the page's items (a), (c), (d), each with its red ──
  // MUST (1): a conversation STOPPED (or replaced) while its first read waited — the page open — reads nothing of its reader ON THE LOOP
  // (raw(): the stand-in COUNTS it) and rebuilds no dead history; it answers «ended during attach». RED: the belt that tests the socket only
  const endedScene = async (WSHx, tag, how) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
    const R = rig(WSHx, 1, tag), c = R.connect(), sid = R.sids[0];
    c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1 }));
    await until(() => R.cnt.reads >= 1, 4000);
    if (how === 'stop') R.sessions.delete(sid); else R.sessions.set(sid, { ...R.sessions.get(sid), clients: new Map(), name: sid + ' (replaced)' });
    R.openGates();
    const said = await until(() => c.frames.some((f) => f.type === 'error' && f.sessionId === sid && f.code === 'ended-during-attach'), 4000);
    await turns(20);
    return { said, raws: R.cnt.raws, attached: R.attached(c, sid).length, slots: LLQ.stats().slots };
  };
  const stopped = await endedScene(WSH, 'ended-stop', 'stop'), replaced = await endedScene(WSH, 'ended-repl', 'replace');
  const socketOnly = copy('belt-socket-only', [["                  if (activeSessions.get(data.sessionId) !== session) { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach'", "                  if (false) { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach'"]]);
  const stoppedRed = await endedScene(socketOnly, 'ended-red', 'stop');
  ok(gateOf(stopped.said) && stopped.raws === 0 && stopped.attached === 0 && stopped.slots === 0 && gateOf(replaced.said) && replaced.raws === 0 && replaced.slots === 0,
    'r7039 MUST (1): a conversation STOPPED — or REPLACED under its id — while its first read waited (the page open): no synchronous read of its reader on the loop (raw() never ran), no rebuild of a dead history, the answer «ended during attach», its slot left', JSON.stringify({ stopped, replaced }));
  ok(gateOf(stoppedRed.said) && stoppedRed.raws === 1, `RED CONTROL (the belt testing the socket only — the line's first tip): the dead conversation's reader was read on the loop (${stoppedRed.raws} raw()) and rebuilt before «ended during attach»`, JSON.stringify(stoppedRed));

  // MUST (2): A MALFORMED SEAM IS SAID — once, at the start, the value read and the bound in force; «off», «none», a positive number: nothing
  const words = (v) => LLP.seamWords(v);
  ok(gateOf(['0', 'false', 'disabled', '', ' -1 '].every((v) => (words(v) || '').includes(`VIBESPACE_LOAD_LINE=${JSON.stringify(v)}`) && /keeps its bound of 2/.test(words(v)) && /VIBESPACE_LOAD_LINE=off/.test(words(v)))) && verdictOf([undefined, null, 'off', 'NONE', ' 3 ', '2'].every((v) => words(v) === null)),
    'r7039 MUST (2) (PURE): «0», «false», «disabled», empty, «-1» are each said by their value, the bound kept (2) and the way to turn it off; unset, «off», «none», a positive number say nothing');
  const qSrc = fs.readFileSync(path.join(REPO, 'src/server/load-line.js'), 'utf8');
  const loadWith = (text, tag, value) => { const said = [], cw = console.warn, was = process.env.VIBESPACE_LOAD_LINE; console.warn = (...x) => said.push(x.join(' ')); process.env.VIBESPACE_LOAD_LINE = value;
    try { const m = MC.load('src/server/load-line.js', text, tag, { same: text === qSrc }); return { said, bound: m.stats().bound }; } finally { console.warn = cw; if (was === undefined) delete process.env.VIBESPACE_LOAD_LINE; else process.env.VIBESPACE_LOAD_LINE = was; } };
  const zero = loadWith(qSrc, 'seam-zero', '0'), offLoaded = loadWith(qSrc, 'seam-off', 'off');
  const zeroRed = loadWith(anchored(qSrc, "{ const said = LL.seamWords(process.env.VIBESPACE_LOAD_LINE); if (said) journal(said); }", '{ }', 'r7039 (2) red: no word'), 'seam-silent', '0');
  ok(zero.said.length === 1 && gateOf(/VIBESPACE_LOAD_LINE="0" is neither «off» nor a positive whole number — the line keeps its bound of 2/.test(zero.said[0])) && zero.bound === 2 && offLoaded.said.length === 0 && offLoaded.bound === Infinity,
    `r7039 MUST (2): the queue loaded with VIBESPACE_LOAD_LINE=0 says so ONCE at its start (the value read, the bound in force: ${zero.bound}); «off» turns it off and says nothing`, JSON.stringify({ zero, offLoaded }));
  ok(zeroRed.said.length === 0 && zeroRed.bound === 2, 'RED CONTROL (the line\'s first tip): «0» left the line on at 2 in silence', JSON.stringify(zeroRed));

  // (a) + (c): a NEWER attach of a window that waits in the line: its older waiter leaves AT ONCE (unread, its acks stopped — (c)), and
  // the socket's pending entry — the newer attach's own — stays (a). RED (a): the release's delete; RED (c): no purge — the older waits on
  const newer = async (WSHx, tag) => {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
    // D waits AHEAD of C's older attach: the line's own pump meets D first, so only the purge at the newer attach's arrival reaches C's
    const R = rig(WSHx, 4, tag), c = R.connect(), [A, B, D, C] = R.sids;
    c.h.message(JSON.stringify({ type: 'attach', sessionId: A, attachId: 1 })); c.h.message(JSON.stringify({ type: 'attach', sessionId: B, attachId: 2 }));
    await until(() => R.cnt.reads >= 2, 4000);
    c.h.message(JSON.stringify({ type: 'attach', sessionId: D, attachId: 3 }));
    await until(() => LLQ.stats().waiting === 1, 4000);
    c.h.message(JSON.stringify({ type: 'attach', sessionId: C, attachId: 4 }));
    await until(() => LLQ.stats().waiting === 2, 4000);
    c.h.message(JSON.stringify({ type: 'attach', sessionId: C, attachId: 5 }));
    await turns(30);
    const at = { waiting: LLQ.stats().waiting, acks: LLQ.stats().ackTimers, pending: !!(R.sessions.get(C).clients.get(c.sock) || {}).pending };
    await until(() => { R.openGates(); return R.attached(c, C).length >= 1; }, 4000); await turns(20);
    const answers = R.attached(c, C);
    return { ...at, answered: answers.length, answeredId: answers[0] ? answers[0].attachId : null, slots: LLQ.stats().slots };
  };
  const nw = await newer(WSH, 'newer');
  const deletes = copy('pending-delete', [["                if (!loadTicket) { if ((ws.readyState === 2 || ws.readyState === 3) && s0.clients.get(ws)?.pending) s0.clients.delete(ws); break; }", "                if (!loadTicket) { if (s0.clients.get(ws)?.pending) s0.clients.delete(ws); break; }"]]);   // stale-pins: kept — the red copy's form of the line's first tip
  const nwA = await newer(deletes, 'newer-a');
  const noPurge = copy('no-purge', [["          if (attachId != null) { try { LOAD_LINE.dropUnwanted(ws); } catch { } }", '          /* r7039 RED: no purge */']]);
  const nwC = await newer(noPurge, 'newer-c');
  ok(nw.waiting === 2 && nw.acks === 2 && nw.pending === true && nw.answered === 1 && nw.answeredId === 5 && nw.slots === 0,
    'r7039 (a) + (c): a NEWER attach of a waiting window (another window\'s waiter ahead of it) — the older waiter left at once (two waiters, two ack timers: D\'s and the newer\'s), the socket\'s pending entry stayed for the newer attach, which answered once (attachId 5)', JSON.stringify(nw));
  ok(nwA.pending === false, 'RED CONTROL (a) (the line\'s first tip): the older waiter\'s leave deleted the socket\'s pending entry — the newer attach\'s own', JSON.stringify(nwA));
  ok(nwC.waiting === 3 && nwC.acks === 3, 'RED CONTROL (c) (no purge): the superseded waiter stayed in the line behind D, acking under its older attach', JSON.stringify(nwC));

  // (d): from the ADMISSION the window is told at the attach's cadence until the rebuild's own progress acks take over (a slot ticket's
  // ackWhileLoading / quiet) — at the queue, its timer read off the line; and its wiring in the attach
  {
    LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); LLQ.setLoadLineTimes({ ackMs: 10 });
    const t = await LLQ.enter('d-conv'); let n = 0;
    t.ackWhileLoading(() => { n++; });
    const told = await untilMs(() => n >= 3);
    const during = LLQ.stats().loadingAcks; t.quiet(); const n1 = n; const after = LLQ.stats().loadingAcks;
    const t2 = await LLQ.enter('d-conv-2'); t2.ackWhileLoading(() => { }); t2.leave(); const afterLeave = LLQ.stats().loadingAcks;
    LLQ.setLoadLineTimes({ ackMs: 10000 }); t.leave();
    const wsrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const iAck = wsrc.indexOf("if (loadTicket.kind === 'slot') loadTicket.ackWhileLoading(() => { if (ws.readyState !== WS_OPEN) return; try { ws.send("), iQuiet = wsrc.indexOf('if (loadTicket) loadTicket.quiet?.();'), iProg = wsrc.indexOf('const progressTimer = setInterval(() => {');
    ok(gateOf(told) && n1 >= 3 && during === 1 && after === 0 && afterLeave === 0 && iAck > 0 && iQuiet > iAck && iProg > iQuiet && iProg - iQuiet < 200,
      `r7039 (d): a slot ticket acks from its admission (${n1} acks, its timer on the line) until quiet() — or its leave — stops it; the attach starts it at admission (r7109 (2): never to a socket no longer open) and quiets it right before the rebuild's own progress acks`, JSON.stringify({ n1, during, after, afterLeave, iAck, iQuiet, iProg }));
  }
  // ── STAGE B (主开发 r7043 / r7047, the owner's «step four»): A WINDOW NOT ON SCREEN GETS NO TRANSCRIPT BYTE ──────────────────────────
  // The real attach over the same stand-in sockets, now of CLAUDE conversations (the harness whose store declares `ringReader`). A page
  // that knows the caps word says `shown: false` for a window it does not paint: such an attach takes NO slot of the load line, runs NO
  // warm, fetches nothing from a remote machine and makes no transcript reader — its reader is the ring-only one ({ ringOnly: true }) —
  // and the window is answered «not loaded» with its own cause `not_shown`; the first SHOWN attach then loads as today. Controls: an
  // older page (no caps word) and a harness without `ringReader` load as today. RED: a copy with the release's rule (no hidden attach)
  {
    const H = require(path.join(REPO, 'src/harnesses')).get('claude');
    const realWarm = { t: H.store.warmTranscript, s: H.store.warmTaskState };
    const warms = { n: 0 };
    H.store.warmTranscript = async () => { warms.n++; return true; };
    H.store.warmTaskState = async () => { warms.n++; return true; };
    const SHOW_CAPS = ['op-seq', 'history-on-show'];
    const rigB = (WSHx, n, tag, { backend = 'claude', host = null, ring = null, full = null, onRing = null, ahead = null } = {}) => {   // C3: `full` = a loaded history's records, `onRing` = a fact planted while the ring is read; `ahead` = what the reader does when it is asked ahead of an answer
      const sessions = new Map(), cnt = { ring: 0, full: 0, reads: 0, ringRaws: 0, fullRaws: 0, fetches: 0 };
      const reader = (s0, id, opts) => {
        const ringOnly = !!(opts && opts.ringOnly === true);
        if (ringOnly) cnt.ring++; else cnt.full++;
        return { _read: false, raw() { if (ringOnly) cnt.ringRaws++; else cnt.fullRaws++; return ringOnly && ring ? ring : (!ringOnly && full ? full : []); }, async rawAsync() { if (ringOnly) { if (onRing) await onRing(); return []; } if (this._read) return []; cnt.reads++; this._read = true; return []; },
          chatStatus: () => ({}), wrapperMeta: () => ({}), activePendingPermissions: () => ({}), taskState: () => null, isStreaming: false, notLoaded: null, fromStart: true, ...(ahead ? { askAhead: ahead } : {}) };
      };
      const hosts = { fetchTranscript: async () => { cnt.fetches++; } };
      const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: scratchDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
        broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: reader, ...(host ? { hosts } : {}) }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
      const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
      WSHx.registerWsHandler(wss, ctx);
      const sids = Array.from({ length: n }, (_, i) => `sb-${tag}-${i}`);
      for (const sid of sids) sessions.set(sid, { backend, mode: 'chat', ...(backend === 'claude' ? { claudeSessionId: 'cl-' + sid } : { backendSessionId: 'oc-' + sid }), ...(host ? { host } : {}), cwd: '/srv/stand-in', buffer: '', name: sid, clients: new Map(), _normalizer: createMessageManager(backend, sid), _historyLoaded: false, _normEpoch: 1 });
      const connect = () => { const h = {}, frames = [], texts = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => { texts.push(t); frames.push(JSON.parse(t)); }, on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wss.clients.add(sock); on.connection(sock); return { sock, h, frames, texts }; };
      const attached = (c, sid) => c.frames.filter((f) => f.type === 'attached' && f.sessionId === sid);
      return { sessions, sids, cnt, connect, attached, reader };
    };
    // one page: attaches every window hidden (caps word + shown:false), then shows ONE of them, then attaches the others hidden again
    const scene = async (WSHx, tag, { caps = SHOW_CAPS, backend = 'claude', host = null, n = 3 } = {}) => {
      LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); warms.n = 0;
      const R = rigB(WSHx, n, tag, { backend, host }), c = R.connect();
      R.sids.forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: k + 1, ...(caps ? { caps } : {}), shown: false })); });
      const all = await until(() => R.sids.every((sid) => R.attached(c, sid).length === 1), 4000);
      const hidden = { ...R.cnt, warms: warms.n, line: LLQ.stats(), causes: R.sids.map((sid) => (R.attached(c, sid)[0] || {}).historyNotLoaded || null), loaded: R.sids.map((sid) => !!R.sessions.get(sid)._historyLoaded) };
      if (host) return { all, hidden };
      const shownSid = R.sids[0];
      c.h.message(JSON.stringify({ type: 'attach', sessionId: shownSid, attachId: 50, ...(caps ? { caps } : {}) }));
      const shownOk = await until(() => R.attached(c, shownSid).length === 2, 4000);
      const sf = R.attached(c, shownSid)[1] || {};
      const shown = { ...R.cnt, warms: warms.n, line: LLQ.stats(), cause: sf.historyNotLoaded || null, loaded: !!R.sessions.get(shownSid)._historyLoaded };
      R.sids.slice(1).forEach((sid, k) => { c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 60 + k, ...(caps ? { caps } : {}), shown: false })); });
      const againOk = await until(() => R.sids.slice(1).every((sid) => R.attached(c, sid).length === 2), 4000);
      const again = { ...R.cnt, warms: warms.n, causes: R.sids.slice(1).map((sid) => (R.attached(c, sid)[1] || {}).historyNotLoaded || null) };
      return { all, hidden, shownOk, shown, againOk, again };
    };
    try {
      const B = await scene(WSH, 'hidden');
      ok(B.all && B.hidden.full === 0 && B.hidden.reads === 0 && B.hidden.fullRaws === 0 && B.hidden.ring === 3 && B.hidden.ringRaws === 3 && B.hidden.warms === 0
        && B.hidden.line.admitted === 0 && B.hidden.line.joined === 0 && B.hidden.line.passed === 0 && B.hidden.causes.every((x) => x === 'not_shown') && B.hidden.loaded.every((x) => x === false),
        'STAGE B (the real attach): a page re-attaching 3 claude windows NOT ON SCREEN (the caps word, shown:false) — no slot of the load line, no warm, no transcript reader (3 ring-only readers, each drawn once); every window answered «not loaded» with the cause not_shown, none loaded', JSON.stringify(B.hidden));
      ok(B.shownOk && B.shown.full === 1 && B.shown.reads === 1 && B.shown.fullRaws === 1 && B.shown.warms >= 1 && B.shown.line.admitted === 1 && B.shown.cause === null && B.shown.loaded === true,
        'STAGE B: the FIRST SHOWN attach of one of them loads as today — its slot in the line, its warm, ONE transcript read and rebuild; answered with its history (no cause), loaded', JSON.stringify(B.shown));
      ok(B.againOk && B.again.ringRaws === 3 && B.again.ring === 5 && B.again.full === 1 && B.again.reads === 1 && B.again.causes.every((x) => x === 'not_shown'),
        'STAGE B: a hidden attach of a window already answered not_shown rebuilds nothing again (its ring-only reader is not drawn: 3 draws stand) and reads no transcript', JSON.stringify(B.again));
      const old = await scene(WSH, 'old-page', { caps: ['op-seq'] });
      ok(old.all && old.hidden.full === 3 && old.hidden.reads === 3 && old.hidden.ring === 0 && old.hidden.warms >= 3 && old.hidden.line.admitted === 3 && old.hidden.causes.every((x) => x === null),
        'STAGE B CONTROL (an older page — no caps word, even with shown:false): every window loads as today (3 reads, 3 slots, the warm)', JSON.stringify(old.hidden));
      const OCSTx = require(path.join(REPO, 'src/harnesses')).get('opencode').store, rrKept = OCSTx.ringReader;
      let oc = null;
      try { OCSTx.ringReader = undefined; oc = await scene(WSH, 'no-ring-reader', { backend: 'opencode' }); } finally { OCSTx.ringReader = rrKept; }
      ok(oc.all && oc.hidden.full === 3 && oc.hidden.reads === 3 && oc.hidden.ring === 0 && oc.hidden.line.admitted === 3 && oc.hidden.causes.every((x) => x === null) && H.store.ringReader === true && rrKept === true && OCSTx.keepsHead === true,
        'STAGE B CONTROL (a store that does not declare ringReader — opencode\'s with the word planted out; since B-54e3 the kept head every chat store declares it): the hidden attach loads as today (3 reads, 3 slots)', JSON.stringify(oc.hidden));
      // B-54e3 (主开发 r14465): ANTIGRAVITY's windows not on screen are answered from the ring like claude's and codex's
      const agR = await scene(WSH, 'agy-ring', { backend: 'antigravity' });
      ok(agR.all && agR.hidden.full === 0 && agR.hidden.reads === 0 && agR.hidden.ring === 3 && agR.hidden.line.admitted === 0 && agR.hidden.causes.every((c) => c === 'not_shown') && agR.shownOk && agR.shown.full === 1 && agR.shown.cause === null,
        'B-54e3 (主开发 r14465): 3 ANTIGRAVITY windows not on screen are answered from the ring alone (no transcript read, no slot; not_shown), the first shown one loads whole as today', JSON.stringify(agR.hidden));
      // B-54e3 ROUND 350's MUST UNDER THE KEPT HEAD (主开发 r14483, r14502): A LIVE OPENCODE WINDOW HIDDEN AT A START is answered from its
      // ring alone again (its store reads its ring since the head is kept); its live feed grows it and the journal ring is cut past its
      // bound — the cut's record lines handed to the head as acp-events' trim hands them (src/server/journal-head.js keepCut) — and at its
      // first SHOWN attach the real factory's whole reader reads the head then the ring: every card drawn since the start stands, the live
      // one the cut took among them. RED (round 350's fault): the trim that hands nothing — the cards the cut took are gone
      {
        const HEADm = require(path.join(REPO, 'src/server/journal-head.js'));
        const WIREm = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
        const atM = WIREm.indexOf('function createSessionMessages(session, sessionId, { ringOnly = false } = {}) {'), endM = WIREm.indexOf('\n}\n', atM);
        // round 354 S6: the factory is built over a slice of the wiring's own text — its anchor gone, the leg is NOT FORMED by name (a red), never
        // a pass over an empty slice
        if (atM < 0 || endM < 0) ok(false, 'B-54e3 ROUND 350\'s MUST UNDER THE KEPT HEAD — NOT FORMED: the wiring\'s createSessionMessages was not found in its source (move the anchor with the line)', JSON.stringify({ atM, endM }));
        const facM = new Function('activeSessions', 'BUFFERS_DIR', 'PERMISSION_MODES', 'CodexSessionMessages', 'SessionMessages', 'require', WIREm.slice(atM, endM + 2) + '\nreturn createSessionMessages;');
        const OCID = 'b1b2c3d4-e5f6-4a7b-8c9d-0123456789cd';
        const rec = (k, text) => JSON.stringify({ ts: `2026-12-20T22:00:${String(k % 60).padStart(2, '0')}.000Z`, type: 'acp', kind: 'update', sessionId: OCID, update: { sessionUpdate: 'agent_message_chunk', messageId: 'm-' + k, content: { type: 'text', text } } }) + '\n';
        const writerOf = () => ({ dirty(file, o) { const p = o.produce(); if (p && p.append) { fs.appendFileSync(file, p.append, { mode: 0o600 }); o.onWritten(true, null); } }, durable: async () => true, forget() { } });
        const mustScene = async (tag, { handCut }) => {
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
          const headDir = path.join(scratchDir, `heads-must-${tag}`); fs.mkdirSync(headDir, { recursive: true });
          const sessionsM = new Map(), sid = `sb-must-${tag}`;
          const factory = facM(sessionsM, headDir, ['default'], require(path.join(REPO, 'src/codex-session-store.js')).CodexSessionMessages, require(path.join(REPO, 'src/session-store.js')).SessionMessages, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')));
          const ctxM = new Proxy({ activeSessions: sessionsM, WS_OPEN: 1, BUFFERS_DIR: headDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
            broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: factory }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
          const onM = {}, wssM = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { onM[ev] = fn; } };
          WSH.registerWsHandler(wssM, ctxM);
          const s = { backend: 'opencode', mode: 'chat', backendSessionId: OCID, cwd: '/srv/stand-in', buffer: [1, 2, 3, 4].map((k) => rec(k, `start card ${k}`)).join(''), clients: new Map(), name: sid, _normalizer: createMessageManager('opencode', sid), _historyLoaded: false, _normEpoch: 1 };
          sessionsM.set(sid, s);
          const h = {}, frames = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wssM.clients.add(sock); onM.connection(sock);
          const attachedN = () => frames.filter((f) => f.type === 'attached' && f.sessionId === sid).length;
          h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS, shown: false }));
          await untilMs(() => attachedN() === 1);
          const hidden ={ loaded: s._historyLoaded === true, cause: s._historyNotLoaded || null };
          // the live feed while it is off screen: each record in the ring (acp-events' append) and its card in the manager
          for (const [k, text] of [[5, 'live card before the cut'], [6, 'after the cut one'], [7, 'after the cut two']]) { const r = rec(k, text); s.buffer += r; feedLive(s, JSON.parse(r)); }
          // THE TRIM (acp-events: past its bound the ring is cut at a whole line, its oldest part) — its cut handed to the head
          const cutAt = s.buffer.indexOf(rec(6, 'after the cut one')), cutPart = s.buffer.slice(0, cutAt);
          if (handCut) HEADm.keepCut(s, sid, cutPart, { buffersDir: headDir, writer: writerOf() });
          s.buffer = s.buffer.slice(cutAt);
          h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 2, caps: SHOW_CAPS }));
          await untilMs(() => attachedN() === 2 && s._historyLoaded === true);   // by the clock: the whole read opens the head's files (its identity's, then its pages)
          const shown = JSON.stringify((s._normalizer && s._normalizer.messages || []).map((m) => m.content));
          fs.rmSync(headDir, { recursive: true, force: true });
          return { hidden, start1: shown.includes('start card 1'), live: shown.includes('live card before the cut'), last: shown.includes('after the cut two') };
        };
        const M = await mustScene('kept', { handCut: true }), MR = await mustScene('red', { handCut: false });
        ok(M.hidden.loaded === false && M.hidden.cause === 'not_shown' && M.start1 && M.live && M.last && !MR.start1 && !MR.live && MR.last,
          `B-54e3 ROUND 350's MUST UNDER THE KEPT HEAD (主开发 r14483, r14502): a live OPENCODE window hidden at a start is answered from its ring (${JSON.stringify(M.hidden)}); its ring cut past a live card, the cut handed to the head; shown, every card since the start stands (${JSON.stringify(M)}); RED (the trim that hands nothing): the cards the cut took are gone (${JSON.stringify(MR)})`, JSON.stringify({ M, MR }));
      }
      // B-54e3 (主开发 r14378): CODEX's store declares the ring reader too — its windows not on screen are answered from the ring like
      // claude's, its first shown one loads whole as today. RED (the release's store: codex without the declaration): they load whole
      const cx = await scene(WSH, 'codex-ring', { backend: 'codex' });
      const CXST = require(path.join(REPO, 'src/harnesses')).get('codex').store, cxKept = CXST.ringReader;
      let cxR = null; try { CXST.ringReader = undefined; cxR = await scene(WSH, 'codex-ring-red', { backend: 'codex' }); } finally { CXST.ringReader = cxKept; }
      ok(cx.all && cx.hidden.full === 0 && cx.hidden.reads === 0 && cx.hidden.ring === 3 && cx.hidden.ringRaws === 3 && cx.hidden.line.admitted === 0 && cx.hidden.causes.every((x) => x === 'not_shown') && cx.hidden.loaded.every((x) => x === false)
        && cx.shownOk && cx.shown.full === 1 && cx.shown.reads === 1 && cx.shown.cause === null && cx.shown.loaded === true && cxKept === true
        && !!cxR && cxR.all && cxR.hidden.full === 3 && cxR.hidden.reads === 3 && cxR.hidden.ring === 0 && cxR.hidden.causes.every((x) => x === null),
        `B-54e3 (主开发 r14378): 3 CODEX windows not on screen are answered from the ring alone (3 ring-only readers, no transcript read, no slot of the line; not_shown) and the first shown one loads whole as today; RED (codex's store without the declaration — the release's): the hidden windows load whole (${cxR && cxR.hidden.reads} reads)`, JSON.stringify({ cx: cx.hidden, shown: cx.shown, red: cxR && cxR.hidden }));
      const rem = await scene(WSH, 'remote', { host: 'stand-in-host', n: 1 });
      ok(rem.all && rem.hidden.fetches === 0 && rem.hidden.full === 0 && rem.hidden.causes[0] === 'not_shown',
        'STAGE B (a conversation on another machine): the hidden attach fetches NOTHING from that machine and answers not_shown', JSON.stringify(rem.hidden));
      const releaseRule = copy('stage-b-release', [["const notShownAttach = (data, session) => !!(data && data.shown === false", 'const notShownAttach = (data, session) => false && !!(data && data.shown === false']]);
      const red = await scene(releaseRule, 'red');
      const redRem = await scene(releaseRule, 'red-remote', { host: 'stand-in-host', n: 1 });
      ok(red.all && red.hidden.full === 3 && red.hidden.reads === 3 && red.hidden.line.admitted === 3 && red.hidden.warms >= 3 && redRem.hidden.fetches === 1,
        `RED CONTROL (the release's rule — no hidden attach): the 3 windows not on screen took ${red.hidden.line.admitted} slots, read ${red.hidden.reads} transcripts, warmed; the remote one was fetched (${redRem.hidden.fetches})`, JSON.stringify({ red: red.hidden, redRem: redRem.hidden }));
      // r7403 (2) — THE FAST TWIN OF THE HEAVY READ's PREMISE: test-boot-resume-shape (SURVIVE, STAGE B) reads a hidden window's cause off
      // the FIRST 4000 BYTES of an answer over 64 KB (it parses no frame that size) — a hidden answer carrying its ring's messages is such
      // a frame: here a ring of 80 turns of 4 KB texts, the frame read as text
      const big = 'word '.repeat(800);
      const bigRing = makeRecords(80).map((r) => (r.message && Array.isArray(r.message.content) ? { ...r, message: { ...r.message, content: r.message.content.map((b) => (b.type === 'text' ? { ...b, text: b.text + ' ' + big } : b.type === 'tool_result' ? { ...b, content: b.content + ' ' + big } : b)) } } : r));
      const twin = await (async () => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigB(WSH, 1, 'twin', { ring: bigRing }), c = R.connect(), sid = R.sids[0];
        c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS, shown: false }));
        await until(() => R.attached(c, sid).length === 1, 4000);
        const t = c.texts.find((x) => x.startsWith('{"type":"attached"')) || '';
        return { len: t.length, causeAt: t.indexOf('"historyNotLoaded":"not_shown"'), messages: ((R.attached(c, sid)[0] || {}).messages || []).length, full: R.cnt.full };
      })();
      ok(twin.len > 65536 && twin.causeAt > 0 && twin.causeAt < 4000 && twin.messages > 0 && twin.full === 0,   // a BYTE offset into the frame, never a time
        `STAGE B — r7403 (2), the heavy read's premise: a hidden window's answer carrying its ring (${twin.messages} messages) is a frame over 64 KB (${twin.len} bytes) whose cause stands in its first 4000 bytes (at ${twin.causeAt}) — where test-boot-resume-shape reads it`, JSON.stringify(twin));
      // ── C2 OF STAGE C (memo 2's «budget» unit 2; r7067 «C2 stands»): THE HUB LEARNS WHAT IS ON SCREEN — the shown clock on the real
      // attach. The first value is the attach's OWN word; the END of a showing is stamped on every way out: the page's view-shown false, the
      // socket closing while showing, a replacing attach that says hidden. A word from a socket not attached is ignored; an older page's
      // shown:false (no caps word) is shown. RED: a copy whose close handler forgets the clock — the closed page's showing never ends
      const HWm = require(path.join(REPO, 'src/shown-clock.js'));   // r7676: the shown clock's own file
      const clockScene = async (WSHx, tag) => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigB(WSHx, 1, tag), sid = R.sids[0], s = R.sessions.get(sid), A = R.connect(), B = R.connect();
        const st = () => ({ shown: HWm.shownNow(s), end: s._shown ? s._shown.endAt : 0 });
        const out = {};
        A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS }));
        await until(() => R.attached(A, sid).length === 1, 4000);
        out.word = (R.attached(A, sid)[0] || {}).shownWord === true; out.a = st();
        const t1 = Date.now(); A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
        out.hidden = st(); out.hiddenEnd = out.hidden.end >= t1;
        A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: true })); await turns(5); out.again = st();
        const t2 = Date.now(); A.sock.readyState = 3; try { A.h.close && A.h.close(); } catch { } await turns(5);
        out.closed = st(); out.closedEnd = out.closed.end >= t2;
        B.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: true })); await turns(5); out.unattached = st();
        B.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 2, caps: SHOW_CAPS }));
        await until(() => R.attached(B, sid).length === 1, 4000); out.bShown = st();
        const t3 = Date.now(); B.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 3, caps: SHOW_CAPS, shown: false }));
        await until(() => R.attached(B, sid).length === 2, 4000); out.replaced = st(); out.replacedEnd = out.replaced.end >= t3;
        const C = R.connect(); C.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 4, caps: ['op-seq'], shown: false }));
        await until(() => R.attached(C, sid).length === 1, 4000); out.older = st();
        return out;
      };
      const K = await clockScene(WSH, 'clock');
      ok(K.word && K.a.shown && !K.hidden.shown && K.hiddenEnd && K.again.shown,
        'C2 (the real attach): a page\'s attach is shown by its own word, and its answer says the hub reads view-shown (shownWord); the page\'s view-shown false ends the showing (its end stamped), true starts it again', JSON.stringify(K));
      ok(!K.closed.shown && K.closedEnd && !K.unattached.shown,
        'C2: the socket CLOSING while it showed the conversation ends the showing (its end stamped at the close); a view-shown from a socket not attached to it is ignored', JSON.stringify({ closed: K.closed, unattached: K.unattached }));
      ok(K.bShown.shown && !K.replaced.shown && K.replacedEnd && K.older.shown,
        'C2: an attach of the same socket that says hidden REPLACES a shown one — the showing ends then; an older page\'s shown:false (no caps word) is shown', JSON.stringify({ bShown: K.bShown, replaced: K.replaced, older: K.older }));
      const noGone = copy('c2-no-gone', [['          SHOWN.noteGone(session, ws, Date.now());   // C2: the socket closing while it showed the conversation ends that showing\n', '          /* C2 RED: the close forgets the clock */\n']]);
      const KR = await clockScene(noGone, 'clock-red');
      ok(KR.closed.shown === true, 'RED CONTROL (a close handler that forgets the clock): the closed page still «shows» the conversation — a release would never see it go off screen', JSON.stringify(KR.closed));
      // (主开发 r8512 (f)) TWO SOCKETS SHOWING ONE CONVERSATION, through the real attach: one hides — still shown, no end stamped; both
      // hide — the end stamped ONCE, at the second; a further «not shown» from a page already hidden moves nothing
      const twoPages = async (WSHx, tag) => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigB(WSHx, 1, tag), sid = R.sids[0], s = R.sessions.get(sid), A = R.connect(), B = R.connect();
        A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS }));
        B.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS }));
        const attached = await until(() => R.attached(A, sid).length === 1 && R.attached(B, sid).length === 1, 4000);
        const both = HWm.shownNow(s), end0 = s._shown ? s._shown.endAt : 0;
        A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
        const one = { shown: HWm.shownNow(s), end: s._shown.endAt };
        const t = Date.now(); B.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
        const none = { shown: HWm.shownNow(s), end: s._shown.endAt };
        A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
        return { attached, both, end0, one, none, endAtSecond: none.end >= t, kept: s._shown.endAt === none.end };
      };
      const TP = await twoPages(WSH, 'two-pages');
      ok(TP.attached && TP.both && TP.one.shown && TP.one.end === TP.end0 && !TP.none.shown && TP.endAtSecond && TP.kept,
        'C2 (r8512 (f)), TWO PAGES on the real attach: both show it; one hides — still shown, no end stamped; the other hides — the end stamped ONCE, at the second; a further «not shown» moves nothing', JSON.stringify(TP));
      // ── C3 OF STAGE C (主开发 r8894): A HUB OVER ITS BUDGET LETS GO OF A LOADED HISTORY — on the real attach. The window shown (loaded
      // whole), then hidden; the WHOLE floor passes on the act's clock; the pass (the one the census tick starts) lets it go: drawn from its
      // output ring as not loaded (not_shown), a new epoch, its weight falls, its page is told «history-let-go» and re-attaches hidden —
      // answered from the ring, NOTHING read; shown again it loads whole. The journal names it by its id only. Each bar is the act's own
      // answer, read again right before it; RED: a copy that reads the facts only ONCE lets go of a window a page showed during the ring read.
      const HR = require(path.join(REPO, 'src/server/history-release.js'));
      const HWc = require(path.join(REPO, 'src/history-weight.js'));
      const NZ = require(path.join(REPO, 'src/normalizers.js'));
      const HREG = require(path.join(REPO, 'src/harnesses'));   // the registry (H above is the claude row)
      const LET_CAPS = [...SHOW_CAPS, HWm.LET_GO_CAP];
      const fullRecs = makeRecords(60), ringRecs = makeRecords(3);
      const TITLE = 'Quarterly plan draft for the stand-in team';
      const letGo = async (tag, { caps = LET_CAPS, prep = null, onRing = null, act = 'pass', HRx = HR, budget = 1, advance = true, keep = false, full = fullRecs } = {}) => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const hook = { fn: null };
        const R = rigB(WSH, 1, tag, { ring: ringRecs, full, onRing: async () => { if (hook.fn) await hook.fn(); } }), sid = R.sids[0], s = R.sessions.get(sid), A = R.connect();
        s.name = TITLE;
        if (HRx !== HR) HRx.wire({ activeSessions: R.sessions, createSessionMessages: R.reader, harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory });
        A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps }));
        const loadedOk = await until(() => R.attached(A, sid).length === 1 && s._historyLoaded === true, 4000);
        const w0 = HWc.historyCensus([s]).chars, epoch0 = s._normEpoch, full0 = R.cnt.full;
        A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
        const clk = Date.now() + (advance ? 10 * 60 * 1000 + 1000 : 0);
        const log = [];
        HRx.setNow(() => clk); HRx.setFloor(10 * 60 * 1000); HRx.setBudget(budget); HRx.setJournal((l) => log.push(l));
        if (prep) { prep({ s, A, sid, R }); await turns(3); }
        if (onRing) hook.fn = () => onRing({ s, A, sid });
        const res = act === 'pass' ? await HRx.pass() : await HRx.releaseHistory(s, sid);
        await turns(5);
        const out = { R, s, sid, A, clk, loadedOk, w0, res, loaded: s._historyLoaded, cause: s._historyNotLoaded || null, epochMoved: s._normEpoch !== epoch0, frames: A.frames.filter((f) => f.type === 'history-let-go' && f.sessionId === sid).length, w1: HWc.historyCensus([s]).chars, log, ringRaws: R.cnt.ringRaws, full: R.cnt.full - full0 };
        if (out.loaded === false && out.frames === 1 && !keep) {   // THE PAGE's ROAD (chat-view _onHistoryLetGo → _reattach): hidden, then shown
          A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 2, caps, shown: false }));
          out.hiddenOk = await until(() => R.attached(A, sid).length === 2, 4000);
          out.hiddenCause = (R.attached(A, sid)[1] || {}).historyNotLoaded || null; out.hiddenFull = R.cnt.full - full0; out.hiddenRing = R.cnt.ringRaws;
          A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 3, caps }));
          out.shownOk = await until(() => R.attached(A, sid).length === 3 && s._historyLoaded === true, 4000);
          out.shownFull = R.cnt.full - full0; out.shownCause = (R.attached(A, sid)[2] || {}).historyNotLoaded || null;
        }
        if (!keep) { HRx.setNow(null); HRx.setBudget(null); HRx.setJournal(null); }
        return out;
      };
      const G = await letGo('c3-go');
      ok(G.loadedOk && G.w0 > 0 && G.res.letGo === 1 && G.loaded === false && G.cause === 'not_shown' && G.epochMoved && G.frames === 1 && G.w1 < G.w0 && G.full === 0,
        `C3 (the real attach, 主开发 r8894): a window shown then hidden for the WHOLE floor, on a hub over its budget, is LET GO by the pass — drawn from its output ring as not loaded (not_shown), a new epoch, its weight ${G.w0} → ${G.w1} characters fed, ONE «history-let-go» to its page, nothing read`, JSON.stringify({ ...G, log: G.log.length }));
      const relG = G.log.filter((l) => /: let go \(/.test(l)), overG = G.log.filter((l) => /still over the budget/.test(l));   // r9049 (1): a pass that ends over says so, by figures
      ok(relG.length === 1 && relG[0].includes('sb-c3-go-0') && !G.log.some((l) => l.includes(TITLE) || /Quarterly/.test(l)) && relG.length + overG.length === G.log.length && overG.every((l) => !l.includes('sb-c3-go-0')),
        'C3 (r8894 (4)): its ONE release line names the conversation by its id only, never by its title (and r9049 (1): the over line beside it names none)', JSON.stringify(G.log));
      ok(G.hiddenOk && G.hiddenCause === 'not_shown' && G.hiddenFull === 0 && G.hiddenRing === G.ringRaws && G.shownOk && G.shownFull === 1 && G.shownCause === null,
        'C3: the PAGE\'s road after the frame — its hidden re-attach is answered from the ring (not_shown; no transcript read, the ring not rebuilt again); its showing loads it WHOLE through the line (one read, no cause)', JSON.stringify({ hiddenOk: G.hiddenOk, hiddenCause: G.hiddenCause, hiddenFull: G.hiddenFull, shownOk: G.shownOk, shownFull: G.shownFull, shownCause: G.shownCause }));
      // the BARS, each the act's own answer (releaseHistory) on the same scene with ONE fact planted — and the window kept whole
      const bars = {};
      for (const [k, o] of Object.entries({
        recent: { advance: false },
        shown: { prep: ({ A, sid }) => A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: true })) },
        running: { prep: ({ s }) => { s._isStreaming = true; } },
        asking: { prep: ({ s }) => { s._normalizer._askIds = new Set(['ask-1']); s._normalizer.pendingAsks = () => [{ id: 'ask-1' }]; } },
        'old-page': { caps: SHOW_CAPS },
        rebuild: { prep: ({ s }) => { s._rebuildPromise = new Promise(() => { }); } },
        harness: { prep: ({ s }) => { s.backend = 'opencode'; require(path.join(REPO, 'src/harnesses')).get('opencode').store.ringReader = undefined; } },   // B-54e3 the kept head (r14502): every chat store reads its ring — a store with its ring word planted out (put back after the bars)
        'cards-only-here': { prep: ({ s }) => { s.backend = 'opencode'; s._headFailed = 'ENOSPC'; } },   // B-54e3 the kept head (r14502): a live opencode / ACP session whose keep FAILED in this hub life — its older cards only here
        queued: { prep: ({ s }) => { s.backend = 'codex'; s.pty = { write() { } }; s._normalizer.queueState = () => [{ id: 'q-1', text: 'the next message' }]; } },   // B-54e3 (r14394 M2): a CODEX queue item, its process live
        attaching: { prep: ({ s }) => { for (const e of s.clients.values()) e.pending = true; } },   // r8975 (1): an entry still in its attach's waits
        unreadable: { prep: ({ s }) => { s.host = 'machine-away'; } },   // r8975 (4): on a paired machine whose link is not online
      })) { const b = await letGo('c3-bar-' + k, { ...o, act: 'one' }); await turns(3); bars[k] = { why: b.res.why, loaded: b.loaded, frames: b.frames, w: b.w1 === b.w0 }; }
      require(path.join(REPO, 'src/harnesses')).get('opencode').store.ringReader = true;   // the planted bar put back
      { const b = await letGo('c3-bar-asking-codex', { act: 'one', prep: ({ s }) => { s.backend = 'codex'; s.pty = { write() { } }; s._normalizer.pendingApprovals = new Map([['req-1', { method: 'item/commandExecution/requestApproval' }]]); } }); await turns(3); bars['asking (codex\'s own list)'] = { why: b.res.why === 'asking' ? 'asking (codex\'s own list)' : b.res.why, loaded: b.loaded, frames: b.frames, w: b.w1 === b.w0 }; }   // B-54e3 (r14378 (4)): a codex question waiting
      ok(Object.entries(bars).every(([k, b]) => b.why === k && b.loaded === true && b.frames === 0 && b.w),
        'C3 (memo 2 + r8894 (4) + r8975 (1) (4) + B-54e3 r14378 (4)): NOT let go — off screen for less than the whole floor; shown on a page; a turn running; a question waiting (and a codex question in its manager\'s own list, its process live); a CODEX queue item, its process live; a page attached that never said «history-let-go» (an older page); a rebuild in flight; a harness that reads no output ring (a store planted without it); an opencode or ACP conversation whose older cards are only here («cards-only-here»); an attach still in its waits; a paired machine whose link is not online — each said by name, the history kept whole, no frame', JSON.stringify(bars));
      // B-54e3 (主开发 r14394 M1 / M2 / M3): THE HOLDS AS RULED, by the clock's own verdict (letGoBar) on a conversation free in every other
      // fact. M1: a goal's «active» status holds nothing (a stored word). M2: a queue item holds only where the store does not declare that
      // its ring carries the owed queue record (claude's does) and only while the process lives. M3: codex's own list of questions waiting
      // holds only while the process lives. REDS: the clock as ab616c0d9 had it (the goal line, the queue line and the questions' line
      // unbounded) — each scene the cure lets go is held there
      {
        const SCm = require(path.join(REPO, 'src/shown-clock.js'));
        const { mutantCopies: mcH } = await import('./mutant-copy.mjs');
        const { anchored: anchH } = await import('./scratch.mjs');
        const AT = 11 * 60 * 1000 + 10;
        const conv = ({ live = true, ended = false } = {}) => ({ mode: 'chat', _historyLoaded: true, _loadedAt: 1, _shown: { by: new Set(), endAt: 1, startAt: 0 }, clients: new Map(), _normalizer: { queueState: () => [] }, ...(live ? { pty: { write() { } } } : {}), ...(ended ? { _endState: 'not-proven-gone' } : {}) });
        const withQ = (x) => { x._normalizer.queueState = () => [{ id: 'q-1' }]; return x; }, withAsk = (x) => { x._normalizer.pendingApprovals = new Map([['req-1', {}]]); return x; };
        const SCENES = {
          goal: [conv(), { ringKeepsQueue: false }, (x) => { x._goalStatus = 'active'; }],
          'claude queue, live': [withQ(conv()), { ringKeepsQueue: true }],
          'codex queue, live': [withQ(conv()), { ringKeepsQueue: false }],
          'codex queue, process gone': [withQ(conv({ live: false })), { ringKeepsQueue: false }],
          'codex queue, row ended': [withQ(conv({ ended: true })), { ringKeepsQueue: false }],
          'codex question, live': [withAsk(conv()), { ringKeepsQueue: false }],
          'codex question, process gone': [withAsk(conv({ live: false })), { ringKeepsQueue: false }],
        };
        const verdicts = (SCx) => Object.fromEntries(Object.entries(SCENES).map(([k, [x, o, f]]) => { const y = { ...x, _normalizer: { ...x._normalizer } }; if (f) f(y); return [k, SCx.letGoBar(y, AT, { ringOk: true, ...o })]; }));
        const scSrc = fs.readFileSync(path.join(REPO, 'src/shown-clock.js'), 'utf8');
        let redSrc = anchH(scSrc, "  if (mm.pendingApprovals instanceof Map && mm.pendingApprovals.size > 0 && processLives(session)) return true;", "  if (mm.pendingApprovals instanceof Map && mm.pendingApprovals.size > 0) return true;", 'b54e3-ab616-asking');
        redSrc = anchH(redSrc, "  if (!ringKeepsQueue && processLives(s)) { const mm = s._normalizer,", "  { const mm = s._normalizer,", 'b54e3-ab616-queued');
        redSrc = anchH(redSrc, "  if (s.clients && typeof s.clients.entries === 'function') for (const [k, c] of s.clients.entries()) if (!(k && k._headless === true)", "  if (s._goalStatus === 'active') return 'goal';\n  if (s.clients && typeof s.clients.entries === 'function') for (const [k, c] of s.clients.entries()) if (!(k && k._headless === true)", 'b54e3-ab616-goal');
        const SCred = require(mcH('b54e3-holds-ab616', REPO).write('src/shown-clock.js', redSrc, 'b54e3-holds-ab616'));
        const V = verdicts(SCm), VR = verdicts(SCred);
        ok(V.goal === null && V['claude queue, live'] === null && V['codex queue, live'] === 'queued' && V['codex queue, process gone'] === null && V['codex queue, row ended'] === null
          && V['codex question, live'] === 'asking' && V['codex question, process gone'] === null
          && VR.goal === 'goal' && VR['claude queue, live'] === 'queued' && VR['codex queue, process gone'] === 'queued' && VR['codex question, process gone'] === 'asking',
          `B-54e3 (主开发 r14394 M1–M3): a goal's «active» status holds nothing; a queue item holds a CODEX conversation whose process lives and nothing else (a claude ring carries it; an ended process's list is no queue); codex's questions waiting hold only while its process lives — ${JSON.stringify(V)}; RED (the clock as ab616c0d9 had it): ${JSON.stringify(VR)}`, JSON.stringify({ V, VR }));
      }
      // B-54e3 (主开发 r14378): THE CODEX RING READER, the real one — a stand-in rollout of three turns in this run's scratch HOME and an
      // output ring holding the third: asked for the ring alone (both roads, rawAsync and the sync raw) it reads NO rollout — the ring's
      // turn only, no «not found» word; read whole it reads all three; the codex manager draws the ring alone as not loaded (not_shown).
      // RED: a copy of the reader without its two ring-only lines (the release's reader, which knows no such word) reads the rollout
      {
        const CXS = require(path.join(REPO, 'src/codex-session-store.js'));
        const TID = '019b0000-0000-7000-8000-00000000b54e', cxDir = path.join(CXS.CODEX_SESSIONS_DIR, '2026', '12', '20');
        fs.mkdirSync(cxDir, { recursive: true });
        const ts = (i) => new Date(Date.UTC(2026, 11, 20) + i * 1000).toISOString(), line = (o) => JSON.stringify(o) + '\n';
        const turnOf = (i, text) => [{ timestamp: ts(i), type: 'turn_context', payload: { turn_id: 't' + i, cwd: '/srv/stand-in', model: 'gpt-5-codex' } },
          { timestamp: ts(i), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } },
          { timestamp: ts(i), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'done: ' + text }] } }];
        fs.writeFileSync(path.join(cxDir, `rollout-2026-12-20T10-00-00-${TID}.jsonl`), [{ timestamp: ts(0), type: 'session_meta', payload: { id: TID, timestamp: ts(0), cwd: '/srv/stand-in', originator: 'codex_cli_rs', cli_version: '0.153.0' } },
          ...turnOf(1, 'old turn one'), ...turnOf(2, 'old turn two'), ...turnOf(3, 'ring turn three')].map(line).join(''));
        const sess = () => ({ backend: 'codex', mode: 'chat', backendSessionId: TID, cwd: '/srv/stand-in', buffer: turnOf(3, 'ring turn three').map(line).join(''), clients: new Map() });
        const asked = (recs) => (recs || []).filter((r) => r && r.type === 'response_item' && r.payload && r.payload.role === 'user').map((r) => r.payload.content[0].text);
        const ringR = new CXS.CodexSessionMessages(sess(), 'cx-ring', { ringOnly: true }); await ringR.rawAsync();
        const syncR = new CXS.CodexSessionMessages(sess(), 'cx-sync', { ringOnly: true });
        const fullR = new CXS.CodexSessionMessages(sess(), 'cx-full', {}); await fullR.rawAsync();
        const ring = asked(ringR.raw()), sync = asked(syncR.raw()), whole = asked(fullR.raw());
        const sN = { ...sess(), _normalizer: NZ.createMessageManager('codex', 'cx-nz') };
        await NZ.rebuildHistory(sN, 'cx-nz', ringR.raw(), { notLoaded: 'not_shown' });
        const drawn = { cards: sN._normalizer.messages.length, loaded: sN._historyLoaded === true, cause: sN._historyNotLoaded || null, said: JSON.stringify(sN._normalizer.messages.map((m) => m.content)).includes('ring turn three'), old: JSON.stringify(sN._normalizer.messages.map((m) => m.content)).includes('old turn one') };
        const { mutantCopies: mcR } = await import('./mutant-copy.mjs');
        const { anchored: anchR } = await import('./scratch.mjs');
        const cxSrc = fs.readFileSync(path.join(REPO, 'src/codex-session-store.js'), 'utf8');
        let cxRed = anchR(cxSrc, "    if (this._ringOnly) { this._all = mergeCodexRecords([], this._ringRecords()); return; }   // B-54e3 (r14378): the ring alone, no rollout byte\n", '', 'b54e3-ring-sync');
        cxRed = anchR(cxRed, /    if \(this\._ringOnly\) return \(this\._rawAsync = [^\n]*\n/, '', 'b54e3-ring-async');
        const CXR = require(mcR('b54e3-codex-ring', REPO).write('src/codex-session-store.js', cxRed, 'b54e3-codex-ring'));
        const redR = new CXR.CodexSessionMessages(sess(), 'cx-red', { ringOnly: true }); await redR.rawAsync();
        const red = asked(redR.raw());
        ok(ring.join('|') === 'ring turn three' && sync.join('|') === 'ring turn three' && !ringR.notFound && Object.keys(CXS.finalWordFor(ringR, sess())).length === 0
          && whole.includes('old turn one') && whole.includes('ring turn three') && drawn.cards > 0 && drawn.said && !drawn.old && drawn.loaded === false && drawn.cause === 'not_shown'
          && red.includes('old turn one'),
          `B-54e3 (主开发 r14378): THE CODEX RING READER reads no rollout — asked for the ring alone it holds the ring's turn only (${JSON.stringify(ring)}, the sync road the same), never «not found»; read whole it holds all three (${JSON.stringify(whole)}); the codex manager draws the ring alone, not loaded (${JSON.stringify(drawn)}); RED (the reader without its two ring-only lines — the release's): it reads the rollout (${JSON.stringify(red)})`, JSON.stringify({ ring, sync, whole, drawn, red }));

        // S1 (主开发 r14394): THE REAL FACTORY — src/server/mounts-plugins-wiring.js createSessionMessages, its own text compiled with the real
        // reader classes (it is a function of the wiring's create(): no hub is composed for it), asked for the ring alone for a codex
        // conversation: the reader it makes is ring-only. RED: the same text with the word dropped from its codex line (the release's)
        const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
        const factoryOf = (text) => {
          const at = text.indexOf('function createSessionMessages(session, sessionId, { ringOnly = false } = {}) {'), end = text.indexOf('\n}\n', at);
          if (at < 0 || end < 0) return null;
          const SSx = require(path.join(REPO, 'src/session-store.js'));
          return new Function('activeSessions', 'BUFFERS_DIR', 'PERMISSION_MODES', 'CodexSessionMessages', 'SessionMessages', 'require', text.slice(at, end + 2) + '\nreturn createSessionMessages;')(
            new Map(), scratchDir, ['default'], CXS.CodexSessionMessages, SSx.SessionMessages, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')));
        };
        const realFactory = factoryOf(WIRE);
        const redFactory = factoryOf(anchR(WIRE, "    ? new CodexSessionMessages(session, sessionId, { buffersDir: BUFFERS_DIR, ringOnly })", "    ? new CodexSessionMessages(session, sessionId, { buffersDir: BUFFERS_DIR })", 'b54e3-s1-word'));
        const fx = { ring: realFactory && realFactory(sess(), 'cx-f1', { ringOnly: true }), whole: realFactory && realFactory(sess(), 'cx-f2', {}), red: redFactory && redFactory(sess(), 'cx-f3', { ringOnly: true }) };
        const fxSaid = { ring: !!(fx.ring && fx.ring._ringOnly === true && fx.ring instanceof CXS.CodexSessionMessages), whole: !!(fx.whole && fx.whole._ringOnly === false), red: !!(fx.red && fx.red._ringOnly === false) };
        ok(fxSaid.ring && fxSaid.whole && fxSaid.red,
          `B-54e3 S1 (主开发 r14394): the REAL factory's text, compiled with the real readers, makes a ring-only codex reader when asked for the ring alone and a whole one otherwise; RED (the word dropped from its codex line — the release's): the reader is whole (${JSON.stringify(fxSaid)})`, JSON.stringify(fxSaid));

        // S2 (主开发 r14394): A CODEX CONVERSATION LET GO END TO END through the real attach, the real factory and the real reader: shown, its
        // history loaded whole (the stand-in rollout); hidden past the floor; the act — done, «not loaded» (not_shown), ONE let-go frame;
        // then a shown attach loads it whole again, every turn drawn ONCE (no record doubled)
        {
          const cxSessions = new Map(), sid = 'sb-cx-e2e-0';
          const ctx = new Proxy({ activeSessions: cxSessions, WS_OPEN: 1, BUFFERS_DIR: scratchDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
            broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: realFactory }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
          const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
          WSH.registerWsHandler(wss, ctx);
          const s = { ...sess(), name: sid, _normalizer: createMessageManager('codex', sid), _historyLoaded: false, _normEpoch: 1 };
          cxSessions.set(sid, s);
          const h = {}, frames = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wss.clients.add(sock); on.connection(sock);
          const attachedN = () => frames.filter((f) => f.type === 'attached' && f.sessionId === sid).length;
          const LETC = [...SHOW_CAPS, HWm.LET_GO_CAP];
          const turnsDrawn = () => { const t = JSON.stringify(s._normalizer.messages.map((m) => m.content)); return ['old turn one', 'old turn two', 'ring turn three'].map((w) => t.split(w).length - 1); };
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
          h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: LETC }));
          const first = await untilMs(() => attachedN() === 1 && s._historyLoaded === true, 2000);
          const drawn1 = turnsDrawn();
          h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
          const clk = Date.now() + 10 * 60 * 1000 + 1000;
          HR.setNow(() => clk); HR.setFloor(10 * 60 * 1000); HR.setBudget(1); HR.setJournal(() => { });
          const act = await HR.releaseHistory(s, sid);
          await turns(5);
          const after = { done: act.done, why: act.why || null, loaded: s._historyLoaded, cause: s._historyNotLoaded || null, frames: frames.filter((f) => f.type === 'history-let-go' && f.sessionId === sid).length, drawn: turnsDrawn() };
          HR.setNow(null); HR.setBudget(null); HR.setJournal(null); HR.setFloor(null);
          h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 3, caps: LETC }));
          const again = await untilMs(() => attachedN() === 2 && s._historyLoaded === true, 2000);
          const drawn2 = turnsDrawn();
          ok(first && drawn1.every((n) => n >= 1) && after.done === true && after.loaded === false && after.cause === 'not_shown' && after.frames === 1 && after.drawn[0] === 0 && after.drawn[2] >= 1
            && again && drawn2.join() === drawn1.join(),
            `B-54e3 S2 (主开发 r14394): a CODEX conversation let go end to end — loaded whole by the real reader (each turn drawn ${JSON.stringify(drawn1)}), hidden past the floor, the act done, «not loaded» (not_shown), one let-go frame, drawn from its ring (${JSON.stringify(after.drawn)}); a shown attach then loads it whole again with every turn drawn as before (${JSON.stringify(drawn2)}: no record doubled)`, JSON.stringify({ first, drawn1, after, again, drawn2 }));
        }

        // S3 (主开发 r14394): THE PACE — the ring's parse now runs where the ring-only read is asked (before this unit a hidden codex attach
        // went through the read line and a worker). At the LARGEST codex ring (codex-events cuts past 1 200 000 characters) SIXTEEN ring-only
        // reads asked at once (the hidden attaches a start can bring together) take the loop ONE READER A TURN: the count is judged
        // (readersOfATurn). PRINTED, judged by nobody (主开发 r15134; it was judged under 50 ms, and the red against a multiple of the
        // cure's own hold): the loop's longest HOLD (the wall gap less the main thread's own wait for a CPU: schedstat's second field)
        // for one read, for sixteen and for the red, and the same ring read on the sync road in one turn
        {
          let big = '';
          for (let k = 0; big.length < 1200000; k++) big += turnOf(100 + k, `pace turn ${k} ` + 'x'.repeat(300)).map(line).join('');
          const SCHED = (() => { try { return fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { return null; } })(), sbuf = Buffer.alloc(128);
          const waitMs = () => { if (SCHED == null) return 0; try { const n = fs.readSync(SCHED, sbuf, 0, 128, 0); return Number(sbuf.toString('utf8', 0, n).trim().split(/\s+/)[1]) / 1e6 || 0; } catch { return 0; } };
          const holdWatch = () => { let last = performance.now(), lastW = waitMs(), max = 0, on = true; const tick = () => { const t = performance.now(), w = waitMs(); const hold = (t - last) - (w - lastW); if (hold > max) max = hold; last = t; lastW = w; if (on) setImmediate(tick); }; setImmediate(tick); return () => { on = false; return max; }; };
          const ringSess = () => ({ ...sess(), buffer: big });
          // the gate of 5c0bf8db1 read «ten at once 210 ms»: every reader's own slice clock let whole parses run back to back in one turn.
          // THE CURE (one read at a time, each in a turn of its own) and ITS RED (the reads as 5c0bf8db1 had them), both at the largest ring
          const KN = 16;
          const holdOf = async (R, n, tag) => { const stop = holdWatch(); await turns(2); const r = await readersOfATurn(n, (i) => new R.CodexSessionMessages(ringSess(), `cx-pace-${tag}-${i}`, { ringOnly: true }).rawAsync()); await turns(2); return { hold: stop(), ...r }; };
          const O1 = await holdOf(CXS, 1, 'one'), OK = await holdOf(CXS, KN, 'many');
          const cxSrcP = fs.readFileSync(path.join(REPO, 'src/codex-session-store.js'), 'utf8');
          const CXP = require(mcR('b54e3-pace-red', REPO).write('src/codex-session-store.js', anchR(cxSrcP, /    if \(this\._ringOnly\) return \(this\._rawAsync = [^\n]*\n/, "    if (this._ringOnly) return (this._rawAsync = this._rawAsync || this._ringRecordsAsync().then((recs) => mergeCodexRecordsAsync([], recs)).then((all) => (this._all = this._all || all)));\n", 'b54e3-pace-red'), 'b54e3-pace-red'));
          const OR = await holdOf(CXP, KN, 'red');
          const recs1 = O1.all[0].length;
          const t0 = performance.now(); const recsSync = new CXS.CodexSessionMessages(ringSess(), 'cx-pace-sync', { ringOnly: true }).raw().length; const syncMs = performance.now() - t0;
          if (SCHED != null) fs.closeSync(SCHED);
          CX_PACE = `the codex ring at its largest (${big.length} characters, ${recs1} records): ${KN} ring-only reads at once, ${OK.most} reader in one turn of the loop (one read at a time, each in a turn of its own); RED the reads without that line, ${OR.most} of ${KN} in one turn; PRINTED, not judged, the loop's longest hold: one read ${O1.hold.toFixed(1)} ms, ${KN} at once ${OK.hold.toFixed(1)} ms, the red's ${OR.hold.toFixed(1)} ms, the same ring on the sync road in one turn ${syncMs.toFixed(1)} ms`;
          // the red's reads each parse their first lines where they are asked: all sixteen in the one turn that asks them, on any runner
          const paceOf = (x) => ({ most: x.most, seen: x.seen, turns: x.turns, hold: x.hold });
          ok(recs1 > 0 && OK.all.every((r) => r.length === recs1) && OR.all.every((r) => r.length === recs1) && recsSync === recs1 && O1.most === 1 && OK.most === 1 && OK.seen === KN && OR.most === KN,
            `B-54e3 S3 (主开发 r14394, r14493 (A), r15134) THE PACE: ${CX_PACE} — no turn holds two reads; RED: the reads on their own slice clocks stack in one turn`, JSON.stringify({ one: paceOf(O1), many: paceOf(OK), red: paceOf(OR), syncMs, recs1 }));
        }
        // (3) ROUND 350 (主开发 r14483): THE CODEX READER OF THE CHAIN ALIKE — a record written while the ring-only read's sliced parse and
        // merge yield is merged in after them (the stand-in buffer grows by one turn between the reader's two reads of it), also when the ring
        // was cut at its head meanwhile; the cut past the snapshot reads the ring again whole. RED: the reader that keeps only its snapshot
        {
          const ringA = turnOf(3, 'ring turn three').map(line).join(''), moreA = turnOf(4, 'arrived while parsing').map(line).join('');
          const growing = (first, then) => { let n = 0; return { backend: 'codex', mode: 'chat', backendSessionId: TID, cwd: '/srv/stand-in', clients: new Map(), get buffer() { n++; return n === 1 ? first : then; } }; };
          const tailOf = async (M, s, tag) => asked(await new M.CodexSessionMessages(s, tag, { ringOnly: true }).rawAsync());
          const cxSrcT = fs.readFileSync(path.join(REPO, 'src/codex-session-store.js'), 'utf8');
          const CXT = require(mcR('b54e3-cx-tail', REPO).write('src/codex-session-store.js', anchR(cxSrcT, '    return RING.readWithTail(() => String(this._session?.buffer || \'\'), read, join);', '    return RING.readWithTail(() => String(this._session?.buffer || \'\'), read, (merged) => merged);   // B-54e3 RED: the snapshot alone', 'b54e3-cx-tail'), 'b54e3-cx-tail'));
          const TC = {
            grown: (await tailOf(CXS, growing(ringA, ringA + moreA), 'cx-tail')).join('|'),
            cutAtHead: (await tailOf(CXS, growing(ringA, ringA.slice(ringA.indexOf('\n') + 1) + moreA), 'cx-tail-cut')).join('|'),
            cutPast: (await tailOf(CXS, growing(ringA, moreA), 'cx-tail-past')).join('|'),
            red: (await tailOf(CXT, growing(ringA, ringA + moreA), 'cx-tail-red')).join('|'),
          };
          ok(TC.grown === 'ring turn three|arrived while parsing' && TC.cutAtHead === 'ring turn three|arrived while parsing' && TC.cutPast === 'arrived while parsing' && TC.red === 'ring turn three',
            `B-54e3 ROUND 350 (3) (主开发 r14483): the CODEX ring-only reader merges a turn written while its sliced read yields (${JSON.stringify(TC.grown)}; the ring cut at its head meanwhile ${JSON.stringify(TC.cutAtHead)}; cut past the snapshot, read again whole ${JSON.stringify(TC.cutPast)}); RED (the snapshot alone): the turn is lost (${JSON.stringify(TC.red)})`,
            JSON.stringify(TC));
          // ROUND 352 (主开发 r14493 (1), (5)): A BUFFER THAT GROWS DURING THE YIELDS OF THE MERGE — a large codex ring, one turn appended at
          // each of the loop's first turns while the read runs (its parse and its merges yield): every turn written before the read answers is
          // in it (the tail is merged in slices and asked again until nothing more came). Its red is the ring module's own leg below (a join
          // that yields, by construction, and the tail asked once)
          let bigT = ''; for (let k = 0; bigT.length < 900000; k++) bigT += turnOf(1000 + k, `grow base ${k} ` + 'z'.repeat(300)).map(line).join('');
          const GR = await (async () => {
            const s = { backend: 'codex', mode: 'chat', backendSessionId: TID, cwd: '/srv/stand-in', clients: new Map(), buffer: bigT };
            let n = 0, on = true; const tick = () => { if (!on || n >= 4) return; n++; s.buffer += turnOf(5000 + n, `grown turn ${n}`).map(line).join(''); setImmediate(tick); }; setImmediate(tick);
            const got = await new CXS.CodexSessionMessages(s, 'cx-grow', { ringOnly: true }).rawAsync(); const written = n; on = false;
            const saidT = new Set(asked(got));
            return { written, kept: Array.from({ length: written }, (_, i) => saidT.has(`grown turn ${i + 1}`)).filter(Boolean).length, base: [...saidT].some((t) => t.startsWith('grow base 0 ')) };   // the base turn's text carries its padding
          })();
          ok(GR.written >= 1 && GR.kept === GR.written && GR.base,
            `B-54e3 ROUND 352 (主开发 r14493 (1), (5)): a codex ring that grows during the read's yields — ${GR.kept} of the ${GR.written} turns written before the read answered are in it, the ring's own turns with them`, JSON.stringify(GR));
        }
      }
      // B-54e3 (主开发 r14465, ROUND 350 r14483): THE ACP-FAMILY READERS, the real ones. (1) the generic ACP reader asked for the ring alone
      // (antigravity's base) reads it in slices — the same records as the whole read — and ONLY a ring-only reader has the off-loop read;
      // (2) opencode's reader (B-54e3 the kept head, r14502: its store reads its ring again and keeps heads): a conversation in the live map reads
      // the journal, one not in it the serve; (3) antigravity's ring-only reader reads the journal ring alone — no kept steps (planted in its
      // cache), while its whole reader splices them before the ring. (4) the clock: a store that says the older cards of a live conversation
      // are only here is never let go, said «cards-only-here», asked BEFORE the bare harness word. REDS: antigravity's reader without its
      // ring-only line (splices the kept steps), the clock with its word after the harness check (says «harness»)
      {
        const { mutantCopies: mcA } = await import('./mutant-copy.mjs');
        const { anchored: anchA } = await import('./scratch.mjs');
        const ACPM = require(path.join(REPO, 'src/acp-message-manager.js')), OCS = require(path.join(REPO, 'src/opencode-serve.js')), AGYB = require(path.join(REPO, 'src/agy-backfill.js'));
        const AID = 'a1b2c3d4-e5f6-4a7b-8c9d-0123456789ab', aline = (o) => JSON.stringify(o) + '\n';
        const chunk = (id, text) => aline({ type: 'acp', kind: 'update', sessionId: AID, update: { sessionUpdate: 'agent_message_chunk', messageId: id, content: { type: 'text', text } } });
        const ringTxt = [1, 2, 3].map((k) => chunk('ring-' + k, 'ring answer ' + k)).join('');
        const acpS = (buf = ringTxt) => ({ backend: 'antigravity', mode: 'chat', backendSessionId: AID, buffer: buf, clients: new Map() });
        const said = (recs, w) => JSON.stringify(recs || []).includes(w);
        // (1) the generic ACP reader
        const g1 = new ACPM.AcpSessionMessages(acpS(), 'acp-ring', { ringOnly: true }); const g1recs = await g1.rawAsync();
        const g0 = new ACPM.AcpSessionMessages(acpS(), 'acp-whole', {});
        const gen = { same: JSON.stringify(g1recs) === JSON.stringify(ACPM.parseAcpBufferRecords(ringTxt)) && g1recs.length === 3, wholeHasNoAsync: typeof g0.rawAsync === 'undefined', ringHasAsync: typeof g1.rawAsync === 'function' };
        // (2) opencode's reader against a stand-in serve: live — the journal, never the serve; not in the live map — the serve, whole
        const facts = () => { const f = { asked: 0, async readConversation() { f.asked++; return { records: [{ type: 'acp', kind: 'user', content: [{ type: 'text', text: 'served whole' }] }], session: null }; } }; return f; };
        const fL = facts(), fW = facts();
        const ocLive = new OCS.OpencodeServeSessionMessages(acpS(), 'oc-live', { live: true, facts: fL }); await ocLive.prepare();
        const ocWhole = new OCS.OpencodeServeSessionMessages(acpS(''), 'oc-whole', { live: false, facts: fW }); await ocWhole.prepare();
        const ocAsk = new OCS.OpencodeServeSessionMessages(acpS(), 'oc-asked', { live: true, ringOnly: true, facts: facts() });   // B-54e3 the kept head (r14502): a live conversation's ring-only road again
        const ocStopAsk = new OCS.OpencodeServeSessionMessages(acpS(''), 'oc-stopped-asked', { live: false, ringOnly: true, facts: facts() });   // one not in the live map reads the serve whole, the word or not
        const oc = { liveAsked: fL.asked, liveRing: said(ocLive.raw(), 'ring answer 3'), wholeAsked: fW.asked, wholeServed: said(ocWhole.raw(), 'served whole'), ringOnlyLive: ocAsk._ringOnly === true && typeof ocAsk.rawAsync === 'function', stoppedWhole: ocStopAsk._ringOnly !== true };
        // (3) antigravity's reader, its kept steps planted in its cache
        const plant = (M) => M._historyCache.set(AID, { account: null, steps: [{ idx: 0, type: 'PLANNER_RESPONSE', content: 'kept older answer', toolCalls: [], at: Date.now() - 60000 }], at: Date.now() });   // a planner step as the store reads it (src/agy-store.js conversationRecords walks its toolCalls)
        plant(AGYB);
        let ag = null;
        try {
          const agRing = new AGYB.AgySessionMessages(acpS(), 'ag-ring', { ringOnly: true }); await agRing.rawAsync();
          const agWhole = new AGYB.AgySessionMessages(acpS(), 'ag-whole', {});
          const agSrc = fs.readFileSync(path.join(REPO, 'src/agy-backfill.js'), 'utf8');
          const AGR = require(mcA('b54e3-agy-ring', REPO).write('src/agy-backfill.js', anchA(agSrc, "    if (this._ringOnly) return;   // B-54e3 (主开发 r14465): the ring alone", '    // B-54e3 RED: the ring-only line out', 'b54e3-agy-ring'), 'b54e3-agy-ring'));
          plant(AGR);
          const agRed = new AGR.AgySessionMessages(acpS(), 'ag-red', { ringOnly: true }); agRed.raw();
          ag = { ringKept: said(agRing.raw(), 'kept older answer'), ringRing: said(agRing.raw(), 'ring answer 3'), wholeKept: said(agWhole.raw(), 'kept older answer'), redKept: said(agRed.raw(), 'kept older answer') };
          AGR._historyCache.delete(AID);
        } finally { AGYB._historyCache.delete(AID); }
        // (4) the clock's own word, asked before the harness word; the three residence states and the word each answers; a stopped
        // conversation kept in the live map as read-only history (no process): its store's word
        const SCa = require(path.join(REPO, 'src/shown-clock.js')), scSrcA = fs.readFileSync(path.join(REPO, 'src/shown-clock.js'), 'utf8');
        const SCaR = require(mcA('b54e3-only-here', REPO).write('src/shown-clock.js', anchA(scSrcA, "  if (cardsOnlyHere) return 'cards-only-here';\n  if (!ringOk) return 'harness';", "  if (!ringOk) return 'harness';\n  if (cardsOnlyHere) return 'cards-only-here';   // B-54e3 RED: the word after the harness check", 'b54e3-only-here'), 'b54e3-only-here'));
        const freeConv = () => ({ mode: 'chat', _historyLoaded: true, _loadedAt: 1, _shown: { by: new Set(), endAt: 1, startAt: 0 }, clients: new Map(), _normalizer: { queueState: () => [] }, pty: { write() { } } });
        const AT2 = 11 * 60 * 1000 + 10, OH = { ringOk: false, cardsOnlyHere: true };
        const clk = { word: SCa.letGoBar(freeConv(), AT2, OH), harness: SCa.letGoBar(freeConv(), AT2, { ringOk: false }), free: SCa.letGoBar(freeConv(), AT2, { ringOk: true }), red: SCaR.letGoBar(freeConv(), AT2, OH),
          notLoaded: SCa.letGoBar({ mode: 'chat', _historyLoaded: false, clients: new Map() }, AT2, OH),
          ringWithin: SCa.letGoBar({ mode: 'chat', _historyLoaded: false, _historyNotLoaded: 'not_shown', _ringChars: 500, _normalizer: { queueState: () => [] }, clients: new Map() }, AT2, { ...OH, weight: 500 }),
          grown: SCa.letGoBar({ mode: 'chat', _historyLoaded: false, _normalizer: { queueState: () => [] }, clients: new Map() }, AT2, { ...OH, weight: 1e9 }),
          loaded: SCa.letGoBar(freeConv(), AT2, OH), stopped: SCa.letGoBar({ ...freeConv(), pty: null }, AT2, OH) };
        const stores = { opencode: HREG.get('opencode').store.ringReader === true && HREG.get('opencode').store.keepsHead === true && HREG.get('opencode').store.cardsOnlyHere !== true, agy: HREG.get('antigravity').store.ringReader === true && HREG.get('antigravity').store.cardsOnlyHere !== true && HREG.get('antigravity').store.keepsHead === true };
        ok(gen.same && gen.wholeHasNoAsync && gen.ringHasAsync && oc.liveAsked === 0 && oc.liveRing && oc.ringOnlyLive && oc.stoppedWhole && oc.wholeAsked === 1 && oc.wholeServed
          && ag && !ag.ringKept && ag.ringRing && ag.wholeKept && ag.redKept
          && clk.word === 'cards-only-here' && clk.harness === 'harness' && clk.free === null && clk.red === 'harness'
          && clk.notLoaded === 'not-loaded' && clk.ringWithin === 'ring-within' && clk.grown === 'cards-only-here' && clk.loaded === 'cards-only-here' && clk.stopped === 'cards-only-here' && stores.opencode && stores.agy,
          `B-54e3 (主开发 r14465, round 350 r14483): THE ACP-FAMILY READERS — the generic ACP reader reads the ring alone in slices (${JSON.stringify(gen)}); opencode's reader — live it reads the journal (the ring alone when asked, B-54e3 the kept head), not in the live map the serve whole (${JSON.stringify(oc)}); antigravity's ring-only reader holds no kept step while its whole reader splices them (${JSON.stringify(ag)}), its store keeping a head as opencode's does (E8 unit 8a, 主开发 r15393); the clock — a store whose older cards are only here is held by its own word, asked before the harness word; the residence words win (nothing loaded: «not-loaded»; drawn within its ring: «ring-within»; loaded or grown past its ring: «cards-only-here»); a stopped conversation kept in the live map: «cards-only-here» (${JSON.stringify(clk)}); the stores (${JSON.stringify(stores)}) — REDS: the antigravity reader without its line splices the kept steps, the clock with its word after the harness check says «harness»`,
          JSON.stringify({ gen, oc, ag, clk, stores }));

        // (3) ROUND 350 (主开发 r14483): A RECORD THAT ARRIVES WHILE THE SLICED PARSE YIELDS is not lost to the hidden window — the tail past
        // the snapshot is fed after the parse (the stand-in buffer grows by one record between the reader's two reads of it), also when the
        // ring was cut at its head meanwhile (found by the snapshot's last whole line), and the ring is read again whole when the cut passed
        // the snapshot. Antigravity's ring-only reader and the generic one alike (the codex reader's twin is in its block). RED: the reader
        // that keeps only its snapshot
        {
          const more = chunk('tail-1', 'arrived while parsing');
          const growing = (first, then) => { let n = 0; return { backend: 'antigravity', mode: 'chat', backendSessionId: AID, clients: new Map(), get buffer() { n++; return n === 1 ? first : then; } }; };
          const recsOf = async (Cls, s, tag) => { const r = new Cls(s, tag, { ringOnly: true }); await r.rawAsync(); return r.raw(); };
          const both = (recs) => said(recs, 'ring answer 1') && said(recs, 'ring answer 3') && said(recs, 'arrived while parsing');
          const acSrc = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPT = require(mcA('b54e3-acp-tail', REPO).write('src/acp-message-manager.js', anchA(acSrc, 'async (recs, text) => recs.concat(await parseAcpBufferRecordsAsync(text)));', 'async (recs) => recs);   // B-54e3 RED: the snapshot alone', 'b54e3-acp-tail'), 'b54e3-acp-tail'));
          const T = {
            agy: both(await recsOf(AGYB.AgySessionMessages, growing(ringTxt, ringTxt + more), 'agy-tail')),
            generic: both(await recsOf(ACPM.AcpSessionMessages, growing(ringTxt, ringTxt + more), 'acp-tail')),
            cutAtHead: both(await recsOf(ACPM.AcpSessionMessages, growing(ringTxt, ringTxt.slice(ringTxt.indexOf('\n') + 1) + more), 'acp-tail-cut')),
            cutPast: await recsOf(ACPM.AcpSessionMessages, growing(ringTxt, more), 'acp-tail-past'),
            red: await recsOf(ACPT.AcpSessionMessages, growing(ringTxt, ringTxt + more), 'acp-tail-red'),
          };
          const past = { tail: said(T.cutPast, 'arrived while parsing'), old: said(T.cutPast, 'ring answer 1') }, red = { tail: said(T.red, 'arrived while parsing'), ring: said(T.red, 'ring answer 3') };
          ok(T.agy && T.generic && T.cutAtHead && past.tail && !past.old && !red.tail && red.ring,
            `B-54e3 ROUND 350 (3) (主开发 r14483): a record written while the ring-only read's sliced parse yields is fed after the parse — antigravity's reader ${T.agy}, the generic one ${T.generic}, the ring cut at its head meanwhile ${T.cutAtHead}; the cut past the snapshot reads the ring again whole (${JSON.stringify(past)}); RED (the snapshot alone): the record is lost (${JSON.stringify(red)})`,
            JSON.stringify({ agy: T.agy, generic: T.generic, cutAtHead: T.cutAtHead, past, red }));
        }

        // ROUND 352 (主开发 r14491 (1), r14493 (3)-(5)): THE RING MODULE's OWN RULE (src/ring-read.js tailSince, PURE) — no cut; nothing came; a
        // cut at a whole line (an ACP ring); a cut inside a line (codex's ring: slice(-800000)); A TWIN LINE (the snapshot's last line written
        // again, byte for byte, after a cut — fb1555529's rule took the LAST place of it and skipped what lay between); a cut past the snapshot
        // (null: read again whole). And readWithTail with a join that yields, by construction, while the ring grows at each turn: every line
        // written before the read answers is in it. REDS: fb1555529's rule (the twin skips records); the tail asked once (a line written while
        // the join yielded is lost)
        {
          const RR = require(path.join(REPO, 'src/ring-read.js'));
          const rrSrc = fs.readFileSync(path.join(REPO, 'src/ring-read.js'), 'utf8');
          const oldRule = anchA(rrSrc, '  if (b.startsWith(a)) return b.slice(a.length);\n', "  if (b.startsWith(a)) return b.slice(a.length);\n  { const prev = a.lastIndexOf('\\n', a.length - 2), last = a.slice(prev + 1); if (!last) return null; const at = b.lastIndexOf(last); return at < 0 ? null : b.slice(at + last.length); }   // B-54e3 RED: fb1555529's rule\n", 'b54e3-ring-old');
          const RRold = mcA('b54e3-ring-old', REPO).write('src/ring-read.js', oldRule, 'b54e3-ring-old'), RRO = require(RRold);
          const Ln = (id) => `{"ts":"2026-12-20T22:00:00.000Z","type":"acp","kind":"update","n":"${id}"}\n`;
          const [A, B, C, D, X, Z, Y] = ['a', 'b', 'c', 'd', 'x', 'z', 'y'].map(Ln);
          const rule = (M) => ({ noCut: M.tailSince(A + B, A + B + C) === C, nothing: M.tailSince(A + B, A + B) === '', fromNone: M.tailSince('', A) === A,
            cutLine: M.tailSince(A + B + C, B + C + D) === D, cutMid: M.tailSince(A + B + C, A.slice(5) + B + C + D) === D,
            twin: M.tailSince(A + B + X, B + X + Z + X + Y) === Z + X + Y, past: M.tailSince(A + B, C + D) === null });
          const R0 = rule(RR), RO = rule(RRO);
          const growScene = async (rounds) => {
            let ring = A + B + C, n = 0, on = true;
            const tick = () => { if (!on || n >= 5) return; n++; ring += Ln('g' + n); setImmediate(tick); }; setImmediate(tick);
            const parse = (t) => t.split('\n').filter(Boolean);
            const out = await RR.readWithTail(() => ring, async (t) => { await RR.turn(); return parse(t); }, async (o, t) => { await RR.turn(); return o.concat(parse(t)); }, rounds ? { rounds } : undefined);
            const written = n; on = false;
            const got = out.join('|');
            return { written, kept: Array.from({ length: written }, (_, i) => got.includes(`"g${i + 1}"`)).filter(Boolean).length, base: got.includes('"a"') && got.includes('"c"') };
          };
          const G8 = await growScene(0), G1 = await growScene(1);
          ok(Object.values(R0).every(Boolean) && RO.twin === false && G8.written === 5 && G8.kept === 5 && G8.base && G1.written > G1.kept,
            `B-54e3 ROUND 352 (主开发 r14493 (3), (5)): THE TAIL's ONE RULE — ${JSON.stringify(R0)}; RED (fb1555529's rule, the last place of the snapshot's last line): the twin skips what lay between (${JSON.stringify(RO)}); a ring that grows while the join yields: ${G8.kept} of ${G8.written} lines kept; RED (the tail asked once): ${G1.kept} of ${G1.written}`,
            JSON.stringify({ R0, RO, G8, G1 }));

          // THE TWIN THROUGH THE REAL READER (the generic ACP reader, antigravity's base): the snapshot ends on a line written again byte for
          // byte after the ring was cut at its head; every record stands. RED: the same reader on fb1555529's rule
          const tw1 = chunk('t1', 'first answer'), tw2 = chunk('t2', 'second answer'), twX = chunk('tx', 'twin line'), twZ = chunk('tz', 'between the twins'), twY = chunk('ty', 'after the twin');
          const twS = () => { let n = 0; return { backend: 'antigravity', mode: 'chat', backendSessionId: AID, clients: new Map(), get buffer() { n++; return n === 1 ? tw1 + tw2 + twX : tw2 + twX + twZ + twX + twY; } }; };
          const acSrcR = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPO = require(mcA('b54e3-acp-oldrule', REPO).write('src/acp-message-manager.js', anchA(acSrcR, "const RING = require('./ring-read.js');", `const RING = require(${JSON.stringify(RRold)});   // B-54e3 RED: fb1555529's rule`, 'b54e3-acp-oldrule'), 'b54e3-acp-oldrule'));
          const twinOf = async (M, tag) => { const r = new M.AcpSessionMessages(twS(), tag, { ringOnly: true }); await r.rawAsync(); const t = JSON.stringify(r.raw()); return { between: t.includes('between the twins'), twins: t.split('twin line').length - 1, after: t.includes('after the twin'), first: t.includes('first answer') }; };
          const TW = await twinOf(ACPM, 'acp-twin'), TWR = await twinOf(ACPO, 'acp-twin-red');
          ok(TW.between && TW.twins === 2 && TW.after && TW.first && !TWR.between,
            `B-54e3 ROUND 352 (主开发 r14491 (1)): a twin line through the real ACP reader — every record stands (${JSON.stringify(TW)}); RED (fb1555529's rule): the record between the twins is skipped (${JSON.stringify(TWR)})`, JSON.stringify({ TW, TWR }));
        }

        // ROUND 352 (主开发 r14493 (5), (A)): THE ACP RING READS' PACE — the largest ACP hub ring (acp-events keeps up to 1 200 000
        // characters): SIXTEEN ring-only reads asked at once take the loop ONE READER A TURN (readersOfATurn, as S3's leg above). RED: the
        // reads outside the line (each on its own slice clock), all sixteen in the turn that asks them. PRINTED, judged by nobody (主开发
        // r15134): the loop's longest HOLD (the wall gap less the main thread's own wait for a CPU) for one read, for sixteen, for the red
        {
          let bigA = ''; for (let k = 0; bigA.length < 1200000; k++) bigA += chunk('pace-' + k, `pace answer ${k} ` + 'x'.repeat(300));
          const SCH = (() => { try { return fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { return null; } })(), sb = Buffer.alloc(128);
          const waitA = () => { if (SCH == null) return 0; try { const n = fs.readSync(SCH, sb, 0, 128, 0); return Number(sb.toString('utf8', 0, n).trim().split(/\s+/)[1]) / 1e6 || 0; } catch { return 0; } };
          const watchA = () => { let last = performance.now(), lastW = waitA(), max = 0, on = true; const tick = () => { const t = performance.now(), w = waitA(); const hold = (t - last) - (w - lastW); if (hold > max) max = hold; last = t; lastW = w; if (on) setImmediate(tick); }; setImmediate(tick); return () => { on = false; return max; }; };
          const KA = 16;
          const holdOfA = async (M, n, tag) => { const stop = watchA(); await turns(2); const r = await readersOfATurn(n, (i) => new M.AcpSessionMessages(acpS(bigA), `acp-pace-${tag}-${i}`, { ringOnly: true }).rawAsync()); await turns(2); return { hold: stop(), ...r }; };
          const A1 = await holdOfA(ACPM, 1, 'one'), AK = await holdOfA(ACPM, KA, 'many');
          const acSrcP = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPP = require(mcA('b54e3-acp-pace-red', REPO).write('src/acp-message-manager.js', anchA(acSrcP, 'RING.inLine(() => readRingWithTail(this._session))', 'readRingWithTail(this._session) /* B-54e3 RED: no line */', 'b54e3-acp-pace-red'), 'b54e3-acp-pace-red'));
          const AR = await holdOfA(ACPP, KA, 'red');
          const recsA = A1.all[0].length;
          const tA = performance.now(); const recsSyncA = ACPM.parseAcpBufferRecords(bigA).length; const syncMsA = performance.now() - tA;
          if (SCH != null) fs.closeSync(SCH);
          const ACP_PACE = `the ACP ring at its largest (${bigA.length} characters, ${recsA} records): ${KA} ring-only reads at once, ${AK.most} reader in one turn of the loop (the hub's one ring line); RED the reads outside the line, ${AR.most} of ${KA} in one turn; PRINTED, not judged, the loop's longest hold: one read ${A1.hold.toFixed(1)} ms, ${KA} at once ${AK.hold.toFixed(1)} ms, the red's ${AR.hold.toFixed(1)} ms, the same ring parsed in one turn ${syncMsA.toFixed(1)} ms`;
          CX_PACE = CX_PACE ? `${CX_PACE}; ${ACP_PACE}` : ACP_PACE;
          ok(recsA > 0 && AK.all.every((r) => r.length === recsA) && AR.all.every((r) => r.length === recsA) && recsSyncA === recsA && A1.most === 1 && AK.most === 1 && AK.seen === KA && AR.most === KA,
            `B-54e3 ROUND 352 (主开发 r14493 (5), (A), r15134) THE ACP PACE: ${ACP_PACE} — no turn holds two reads; RED: the reads outside the line stack in one turn`, JSON.stringify({ one: { most: A1.most, turns: A1.turns, hold: A1.hold }, many: { most: AK.most, seen: AK.seen, turns: AK.turns, hold: AK.hold }, red: { most: AR.most, turns: AR.turns, hold: AR.hold }, syncMsA, recsA }));
        }

        // ROUND 352 (主开发 r14493 (4)): ONE RING LINE FOR THE WHOLE HUB — a codex ring-only read and an ACP one asked in the same turn: the
        // ACP reader reads its ring only after the codex read has read its ring for the last time (one ring read at a time, literally). RED:
        // the ACP reader in a line of its own (two lines run their reads' slices in the same turns)
        {
          const CXSl = require(path.join(REPO, 'src/codex-session-store.js'));
          const cxLine = (i, text) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 20) + i * 1000).toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } }) + '\n';
          let cxRing = ''; for (let k = 0; cxRing.length < 400000; k++) cxRing += cxLine(k, `line turn ${k} ` + 'w'.repeat(200));
          const acRing = ringTxt.repeat(200);
          const acSrcL = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPL = require(mcA('b54e3-acp-own-line', REPO).write('src/acp-message-manager.js', anchA(acSrcL, "const RING = require('./ring-read.js');", "const RING0 = require('./ring-read.js'); let lineB = Promise.resolve(); const RING = { ...RING0, inLine: (job) => { const p = lineB.then(RING0.turn).then(job); lineB = p.catch(() => { }); return p; } };   // B-54e3 RED: a line of its own", 'b54e3-acp-own-line'), 'b54e3-acp-own-line'));
          const orderOf = async (M, tag) => {
            const order = [];
            const cxS = { backend: 'codex', mode: 'chat', backendSessionId: 'cx-line-' + tag, cwd: '/srv/stand-in', clients: new Map(), get buffer() { order.push('cx'); return cxRing; } };
            const acS = { backend: 'antigravity', mode: 'chat', backendSessionId: AID, clients: new Map(), get buffer() { order.push('acp'); return acRing; } };
            await Promise.all([new CXSl.CodexSessionMessages(cxS, 'cx-line-' + tag, { ringOnly: true }).rawAsync(), new M.AcpSessionMessages(acS, 'acp-line-' + tag, { ringOnly: true }).rawAsync()]);
            return { order: order.join(','), apart: order.indexOf('acp') > order.lastIndexOf('cx') };
          };
          const OL = await orderOf(ACPM, 'one'), OLR = await orderOf(ACPL, 'red');
          ok(OL.apart && !OLR.apart,
            `B-54e3 ROUND 352 (主开发 r14493 (4)): one ring line for the hub — a codex and an ACP ring-only read asked together read their rings one after the other (${OL.order}); RED (the ACP reader in a line of its own): interleaved (${OLR.order})`, JSON.stringify({ OL, OLR }));
        }

        // (2) ROUND 350 (主开发 r14483): AN ANTIGRAVITY CONVERSATION LET GO END TO END through the real attach, the real factory and the real
        // reader: its kept steps (the warm's cache, planted) and a helper's card (kept on the session, its invoke_subagent row in the ring)
        // drawn at the shown load; hidden past the floor; the act — done, not loaded, drawn from the ring alone (no kept step, no helper
        // card); then a shown attach draws the kept step and the helper card again. The warm is a stub here (the scratch home has no store
        // for it to read). RED: a release whose act clears the kept caches — the shown attach draws neither
        {
          const SPAWN = `${AID}:7`, SUBID = 'b2c3d4e5-f6a7-4b8c-9d0e-123456789abc';
          const agyRing = aline({ type: 'acp', kind: 'update', sessionId: AID, update: { sessionUpdate: 'tool_call', toolCallId: SPAWN, title: 'invoke_subagent', kind: 'other', status: 'completed', rawInput: { Prompt: 'look around the stand-in tree' } } }) + ringTxt;
          const cardOfLeg = () => ({ toolCallId: SPAWN, subId: SUBID, card: { type: 'acp', kind: 'subagent', subId: SUBID, toolCallId: SPAWN, status: 'completed', role: 'helper card of the leg', typeName: 'research', task: 'look around the stand-in tree', result: 'looked around' }, subs: [], final: true, readAt: Date.now(), neg: null });
          const WIREa = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
          const atW = WIREa.indexOf('function createSessionMessages(session, sessionId, { ringOnly = false } = {}) {'), endW = WIREa.indexOf('\n}\n', atW);
          const agyFactory = new Function('activeSessions', 'BUFFERS_DIR', 'PERMISSION_MODES', 'CodexSessionMessages', 'SessionMessages', 'require', WIREa.slice(atW, endW + 2) + '\nreturn createSessionMessages;')(
            new Map(), scratchDir, ['default'], require(path.join(REPO, 'src/codex-session-store.js')).CodexSessionMessages, require(path.join(REPO, 'src/session-store.js')).SessionMessages, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')));
          const hrSrcE = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
          const HRclear = require(mcA('b54e3-agy-clear', REPO).write('src/server/history-release.js', anchA(hrSrcE, '  session._historyLoaded = false;   // in the SAME turn the rebuild swaps its new manager in',
            "  try { const AB = require('../agy-backfill'); AB._historyCache.delete(session.backendSessionId); AB._cardCache.clear(); session._agyCards = null; } catch { }   // B-54e3 RED: the kept caches cleared in the act\n  session._historyLoaded = false;   // in the SAME turn the rebuild swaps its new manager in", 'b54e3-agy-clear'), 'b54e3-agy-clear'));
          const AGH = HREG.get('antigravity').store, warmKept = { t: AGH.warmTranscript, s: AGH.warmTaskState };
          const LETC = [...SHOW_CAPS, HWm.LET_GO_CAP];
          const agyScene = async (tag, HRx) => {
            const sessionsE = new Map(), sid = `sb-agy-e2e-${tag}`;
            const ctxE = new Proxy({ activeSessions: sessionsE, WS_OPEN: 1, BUFFERS_DIR: scratchDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
              broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: agyFactory }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
            const onE = {}, wssE = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { onE[ev] = fn; } };
            WSH.registerWsHandler(wssE, ctxE);
            if (HRx !== HR) HRx.wire({ activeSessions: sessionsE, createSessionMessages: agyFactory, harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory });
            plant(AGYB);
            const s = { backend: 'antigravity', mode: 'chat', backendSessionId: AID, cwd: '/srv/stand-in', buffer: agyRing, clients: new Map(), name: sid, _normalizer: createMessageManager('antigravity', sid), _historyLoaded: false, _normEpoch: 1, _agyCards: new Map([[SPAWN, cardOfLeg()]]) };
            sessionsE.set(sid, s);
            const h = {}, frames = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wssE.clients.add(sock); onE.connection(sock);
            const attachedN = () => frames.filter((f) => f.type === 'attached' && f.sessionId === sid).length;
            const drawn = () => { const t = JSON.stringify(s._normalizer.messages.map((m) => m.content)); return { kept: t.includes('kept older answer'), helper: t.includes('helper card of the leg'), ring: t.includes('ring answer 3') }; };
            LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
            h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: LETC }));
            const first = await untilMs(() => attachedN() === 1 && s._historyLoaded === true, 2000);
            const d1 = drawn();
            h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
            const clkE = Date.now() + 10 * 60 * 1000 + 1000;
            HRx.setNow(() => clkE); HRx.setFloor(10 * 60 * 1000); HRx.setBudget(1); HRx.setJournal(() => { });
            const act = await HRx.releaseHistory(s, sid);
            await turns(5);
            const mid = { done: act.done, why: act.why || null, loaded: s._historyLoaded, cause: s._historyNotLoaded || null, ...drawn() };
            HRx.setNow(null); HRx.setBudget(null); HRx.setJournal(null); HRx.setFloor(null);
            h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 3, caps: LETC }));
            const again = await untilMs(() => attachedN() === 2 && s._historyLoaded === true, 2000);
            return { first, d1, mid, again, d2: drawn() };
          };
          let E = null, ER = null;
          try {
            AGH.warmTranscript = async () => true; AGH.warmTaskState = async () => true;
            E = await agyScene('e2e', HR);
            ER = await agyScene('e2e-red', HRclear);
          } finally { AGH.warmTranscript = warmKept.t; AGH.warmTaskState = warmKept.s; AGYB._historyCache.delete(AID); AGYB._cardCache.delete(`\0${SPAWN}`); }
          ok(!!E && E.first && E.d1.kept && E.d1.helper && E.d1.ring && E.mid.done === true && E.mid.loaded === false && E.mid.cause === 'not_shown' && !E.mid.kept && !E.mid.helper && E.mid.ring
            && E.again && E.d2.kept && E.d2.helper && E.d2.ring && !!ER && ER.mid.done === true && ER.again && !ER.d2.kept && !ER.d2.helper && ER.d2.ring,
            `B-54e3 ROUND 350 (2) (主开发 r14483): an ANTIGRAVITY conversation let go end to end — loaded whole with its kept step and a helper's card (${JSON.stringify(E && E.d1)}); let go, drawn from its ring alone (${JSON.stringify(E && E.mid)}); a shown attach draws the kept step and the helper card again (${JSON.stringify(E && E.d2)}); RED (a release that clears the kept caches in its act): neither stands (${JSON.stringify(ER && ER.d2)})`,
            JSON.stringify({ E, ER }));
        }

        // (4) ROUND 350 (主开发 r14483), UNDER THE KEPT HEAD (r14502): THE ROADS CARRY THE WORD — the act's verdict (barOf), the free judge
        // (freeOf), the held count (offPart's held, heldNow) and the pass's plan each read it. The scene: a loaded OPENCODE session off screen
        // past the floor whose keep FAILED in this hub life — held «cards-only-here» by that alone. RED: a copy reading neither the word nor
        // the failed keep — every road lets it go
        {
          const OCST4 = HREG.get('opencode').store, keptRR = OCST4.ringReader, MIN4 = 60 * 1000, CLK4 = Date.now() + 11 * MIN4;
          const hrSrc4 = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
          const roadsRed = anchA(anchA(hrSrc4, "const onlyHere = (s) => { try { return !!deps && require('./journal-head.js').onlyHere(deps.harnessOf(s.backend || 'claude').store, s); } catch { return false; } };", 'const onlyHere = () => false;   // B-54e3 RED: the declaration read nowhere', 'b54e3-roads'),
            "const ringOk = (s) => { try { return !!deps && require('./journal-head.js').ringReadable(deps.harnessOf(s.backend || 'claude').store, s); } catch { return false; } };", "const ringOk = (s) => { try { return !!deps && deps.harnessOf(s.backend || 'claude').store?.ringReader === true; } catch { return false; } };   // B-54e3 RED: the failed keep read nowhere", 'b54e3-roads-ring');
          const HRno = require(mcA('b54e3-roads', REPO).write('src/server/history-release.js', roadsRed, 'b54e3-roads'));
          const roads = async (HRx, tag) => {
            const s = { backend: 'opencode', mode: 'chat', backendSessionId: 'oc-' + tag, cwd: '/srv/stand-in', buffer: '', clients: new Map(), name: tag, _normalizer: createMessageManager('opencode', tag), _historyLoaded: false, _normEpoch: 1 };
            await NZ.rebuildHistory(s, tag, [1, 2, 3, 4].map((k) => JSON.parse(chunk('road-' + k, 'road answer ' + k + ' ' + 'y'.repeat(400)))), {});
            s._loadedAt = 1; s._shown = { by: new Set(), endAt: 1, startAt: 0 }; s._headFailed = 'ENOSPC';   // B-54e3 the kept head: this session's keep failed — its older cards only here
            const m = new Map([[tag, s]]);
            HRx.wire({ activeSessions: m, createSessionMessages: () => ({ rawAsync: async () => [], raw: () => [] }), harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory, serverSetting: () => undefined, hosts: null });
            HRx.setNow(() => CLK4); HRx.setFloor(10 * MIN4); HRx.setBudget(1); HRx.setJournal(() => { });
            LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
            const bar = HRx.barOf(s), free = HRx.freeOf(s), part = HRx.offPart(m.values()), res = await HRx.pass();
            HRx.setNow(null); HRx.setBudget(null); HRx.setJournal(null); HRx.setFloor(null);
            return { bar, free, held: part ? part.held : null, passHeld: res.held, letGo: res.letGo, loaded: s._historyLoaded };
          };
          let RD = null, RR = null;
          try { RD = await roads(HR, 'oc-roads'); RR = await roads(HRno, 'oc-roads-red'); } finally { OCST4.ringReader = keptRR; }
          ok(!!RD && RD.bar === 'cards-only-here' && RD.free === false && RD.held > 0 && RD.passHeld > 0 && RD.letGo === 0 && RD.loaded === true
            && !!RR && RR.bar === null && RR.free === true && RR.held === 0 && RR.letGo === 1 && RR.loaded === false,
            `B-54e3 ROUND 350 (4) (主开发 r14483): the declaration rides every road of the release — the act's verdict «${RD && RD.bar}», the free judge ${RD && RD.free}, the held count ${RD && RD.held} (the pass's ${RD && RD.passHeld}), the pass let go ${RD && RD.letGo}; RED (the declaration read nowhere): ${JSON.stringify(RR)}`,
            JSON.stringify({ RD, RR }));
        }

        // B-54e3 THE KEPT HEAD (主开发 r14502): src/server/journal-head.js, its own legs over stand-in writers (the store writer's three verbs:
        // dirty with its produce and onWritten, durable, forget) and once over the real store writer (the file's mode).
        // THE KEPT HEAD AND ITS SEAM: BEGINS (主开发 r15458) — every scene from here to the mark ENDS runs in the heavy twin; a new one goes inside
        if (HEADS) {
          const HD = require(path.join(REPO, 'src/server/journal-head.js')), WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
          const hdSrc = fs.readFileSync(path.join(REPO, 'src/server/journal-head.js'), 'utf8');
          const KID = 'c1b2c3d4-e5f6-4a7b-8c9d-0123456789ef';
          const R = (k, text = `record ${k}`) => JSON.stringify({ ts: `2026-12-20T23:00:${String(k % 60).padStart(2, '0')}.000Z`, type: 'acp', kind: 'update', sessionId: KID, update: { sessionUpdate: 'agent_message_chunk', messageId: 'k-' + k, content: { type: 'text', text } } }) + '\n';
          const ACK = (n) => JSON.stringify({ type: '_stdin_ack', timestamp: 1797800000000 + n }) + '\r\n';
          const syncWriter = (log = []) => ({ dirty(file, o) { const p = o.produce(); if (p && p.append) { fs.appendFileSync(file, p.append, { mode: o.mode }); o.onWritten(true, null); } log.push(o); }, durable: async () => true, forget(f) { log.push({ forgot: f }); } });
          const countOf = (text, k) => text.split(R(k)).length - 1;
          const dirOf = (tag) => { const d = path.join(scratchDir, `heads-${tag}`); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return d; };
          const headsGone = (dir, sid, steps = 3000) => untilMs(() => ['.head', '.head.1'].every((x) => !fs.existsSync(path.join(dir, sid + x))), steps);   // the removals run off the loop: waited by the clock, never by turns — 15 s and more for a leg whose names go (a slow runner), few steps handed by a red copy whose file stands
          // did `p` answer within `ms`? A leg whose read answers waits long (a slow runner: the clock is no part of its claim); a red copy, whose read stands behind the held disk, waits little
          const answersIn = async (p, ms) => { let t = null; try { return await Promise.race([p.then(() => true), new Promise((r) => { t = setTimeout(() => r(false), ms); })]); } finally { clearTimeout(t); } };
          // THE END DOOR, ITS OWN REMOVAL ENDED (the hosted red at ea9c9e622: there the door's removal ended AFTER a red copy's append and took its
          // file, so the red did not form): both names planted, the door, both gone — what is written after this only the module under test can
          // remove. The door ends the keep of the module IT requires, the real one; a red copy keeps its own list, so its keep is ended here by
          // the door's own word (forgetFile) — else that copy's keep never ended and its file stood whatever the copy left out
          const endDoor = (M, dir, sid) => {
            const file = path.join(dir, `${sid}.head`);
            for (const f of [file, `${file}.1`]) fs.writeFileSync(f, R(0));
            M.forgetFile(file); WF.removeWrapperFiles(dir, sid);
            return headsGone(dir, sid);
          };

          // (a) (r14502 (a); the restart seam r14919) ACROSS TWO HUB LIVES, other lines interleaved in the hub's ring: life one's ring holds
          // records with acks, a dtach preamble and carriage returns among them; its trim keeps the RECORD lines alone, in the wrapper's bytes.
          // Life two's stream begins before the head's end; its identity finds the head's end in it (AT) and its first trim appends only what
          // lies past AT — every record once. RED: the plain cut handed whole (life one's head then holds the acks and other output, and a
          // record in other bytes than the wrapper's; round 395: the identity's own filter still meets the end, so nothing repeats)
          const twoLives = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-head-${tag}`, file = M.headFileOf(dir, sid);
            const s1 = { backend: 'opencode', mode: 'chat', buffer: '' };
            const ring1 = '\x1b[H\x1b[2J' + R(1) + ACK(1) + R(2) + R(3).replace(/\n$/, '\r\n') + ACK(2) + R(4) + ACK(3) + R(5) + 'a line that is no record\n';
            M.keepCut(s1, sid, ring1, { buffersDir: dir, writer: syncWriter() }); await s1._headChain;
            const s2 = { backend: 'opencode', mode: 'chat', buffer: '' };   // the restart: a new session object, its ring the wrapper's buffer
            const cut2 = [4, 5, 6, 7, 8].map((k) => R(k)).join('');
            M.keepCut(s2, sid, cut2, { buffersDir: dir, writer: syncWriter() }); await s2._headChain;
            const head = fs.readFileSync(file, 'utf8');
            return { head, counts: [1, 2, 3, 4, 5, 6, 7, 8].map((k) => countOf(head, k)), acks: head.includes('_stdin_ack'), joined: s2._headIdent === 'sure' && s2._headAt === 0 };   // the identity answered and compared with the whole overlap; AT spent by the cut
          };
          const HDplain = require(mcA('b54e3-head-plain', REPO).write('src/server/journal-head.js', anchA(hdSrc, '    const pieces = inPieces(cut, holes);', '    const pieces = [cut];   // B-54e3 RED: the plain cut handed whole\n', 'b54e3-head-plain'), 'b54e3-head-plain'));
          const L2 = await twoLives(HD, 'lives'), L2R = await twoLives(HDplain, 'lives-red');
          ok(L2.counts.every((n) => n === 1) && !L2.acks && L2.joined && L2R.acks && L2R.counts[2] === 0,
            `B-54e3 THE KEPT HEAD (a) (主开发 r14502 (a)): across two hub lives with acks, a preamble and carriage returns among the records of the first ring — the head holds the RECORD lines alone and every record once (${JSON.stringify(L2.counts)}); RED (the plain cut handed whole): life one's acks stand in the head, and its third record is not in the wrapper's bytes (${JSON.stringify(L2R.counts)})`, JSON.stringify({ L2: L2.counts, L2R: L2R.counts }));

          // (b) A LATER TRIM OF A LIFE APPENDS PAST AT ALONE — a true repeat (a record written again byte for byte, a repeated delta in one
          // millisecond) at the start of a later cut stands. RED: the identity read again at every trim — it takes the repeat for the head's end
          // and drops it (the restart seam's one fact is a life's, never a trim's)
          const repeat = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-head-${tag}`, file = M.headFileOf(dir, sid), s = { backend: 'opencode', mode: 'chat', buffer: '' };
            M.keepCut(s, sid, R(1) + R(2) + R(3), { buffersDir: dir, writer: syncWriter() }); await s._headChain;
            M.keepCut(s, sid, R(3) + R(4), { buffersDir: dir, writer: syncWriter() }); await s._headChain;   // its first line the head's last, byte for byte: a NEW record
            return { threes: countOf(fs.readFileSync(file, 'utf8'), 3), four: countOf(fs.readFileSync(file, 'utf8'), 4) };
          };
          const HDjoin = require(mcA('b54e3-head-join', REPO).write('src/server/journal-head.js', anchA(hdSrc, '    lifeOf(session, sid, opts);   // the life\'s identity, the chain\'s first step (once)\n', '    session._headIdent = false; session._headAt = undefined; lifeOf(session, sid, opts);   // B-54e3 RED: the identity at every trim\n', 'b54e3-head-join'), 'b54e3-head-join'));
          const RP = await repeat(HD, 'repeat'), RPR = await repeat(HDjoin, 'repeat-red');
          ok(RP.threes === 2 && RP.four === 1 && RPR.threes === 1 && RPR.four === 1,
            `B-54e3 THE KEPT HEAD (b): a later trim of a hub life appends past AT alone — a true repeat stands (${JSON.stringify(RP)}); RED (the identity at every trim): the repeat is taken for the head's end and dropped (${JSON.stringify(RPR)})`, JSON.stringify({ RP, RPR }));

          // (c) A FAILED APPEND (no space): the session's keep has failed for this hub life — said ONCE by its id however often it fails; its
          // store reads no ring for it (its hidden attach loads whole) and holds it «cards-only-here»; nothing more is queued
          {
            const said = [], s = { backend: 'opencode', mode: 'chat', buffer: '' }, store = HREG.get('opencode').store;
            const failing = { dirty(file, o) { o.produce(); o.onWritten(false, Object.assign(new Error('no space'), { code: 'ENOSPC' })); }, durable: async () => false, forget() { } };
            HD.keepCut(s, 'sess-head-full', R(1), { buffersDir: dirOf('full'), writer: failing, log: (l) => said.push(l) }); await s._headChain;
            HD.keepCut(s, 'sess-head-full', R(2), { buffersDir: dirOf('full2'), writer: failing, log: (l) => said.push(l) }); await s._headChain;
            const F = { failed: s._headFailed, said: said.length, byId: said.every((l) => l.includes('sess-head-full') && !l.includes('record ')), ring: HD.ringReadable(store, s), held: HD.onlyHere(store, s), fresh: HD.ringReadable(store, {}) && !HD.onlyHere(store, {}) };
            ok(F.failed === 'ENOSPC' && F.said === 1 && F.byId && F.ring === false && F.held === true && F.fresh,
              `B-54e3 THE KEPT HEAD (c): a failed append — the keep failed for this hub life (${F.failed}), said once by the session's id and never its words; its store reads no ring for it and holds it «cards-only-here»; a session whose keep stands reads its ring (${JSON.stringify(F)})`, JSON.stringify(F));
          }

          // (d) EVERY DOOR BY THE ONE LIST: the head and its rotated copy are kinds of THE ONE LIST — the end of a session (removeWrapperFiles,
          // which the kill, the exit's teardown, the boot's retires and a move read) and the age sweep remove them; before the list removes the
          // head the store writer FORGETS it and its queue is dropped (no append still pending writes it back). RED: a removal without the forget
          {
            const doors = async (W, tag) => {
              const dir = dirOf(tag), sid = `sess-door-${tag}`, log = [], s = { backend: 'opencode', mode: 'chat', buffer: '' };
              const queuing = { dirty(file, o) { log.push(o); }, durable: async () => true, forget(f) { log.push({ forgot: f }); } };   // writes nothing yet: the append stays pending
              HD.keepCut(s, sid, R(1), { buffersDir: dir, writer: queuing }); await s._headChain;
              fs.writeFileSync(path.join(dir, `${sid}.head`), R(0)); fs.writeFileSync(path.join(dir, `${sid}.head.1`), R(0));
              W.removeWrapperFiles(dir, sid);
              await headsGone(dir, sid);   // both names: the door removes them off the loop, in no order
              const o = log.find((x) => x.produce), late = o ? o.produce() : 'none';
              return { gone: !fs.existsSync(path.join(dir, `${sid}.head`)) && !fs.existsSync(path.join(dir, `${sid}.head.1`)), forgot: log.some((x) => x.forgot === path.join(dir, `${sid}.head`)), late };
            };
            const wfSrc = fs.readFileSync(path.join(REPO, 'src/server/wrapper-files.js'), 'utf8');
            const WFno = require(mcA('b54e3-head-door', REPO).write('src/server/wrapper-files.js', anchA(wfSrc, "    if (k === 'head') forgetHead(f);", '    /* B-54e3 RED: no forget */', 'b54e3-head-door'), 'b54e3-head-door'));
            const D1 = await doors(WF, 'door'), DR = await doors(WFno, 'door-red');
            const swDir = dirOf('sweep'); fs.writeFileSync(path.join(swDir, 'sess-old-1.head'), R(0)); fs.writeFileSync(path.join(swDir, 'sess-old-1.head.1'), R(0));
            const swept = await WF.sweepAgedWrapperFiles(swDir, { cutoff: Date.now() + 60000, isActive: () => false });
            const K = { kinds: WF.WRAPPER_FILE_KINDS.includes('head') && WF.WRAPPER_FILE_KINDS.includes('head.1'), pattern: WF.AGED_WRAPPER_FILE.test('sess-1-2.head') && WF.AGED_WRAPPER_FILE.test('sess-1-2.head.1') && !WF.AGED_WRAPPER_FILE.test('sess-1-2.headx'), swept };
            ok(D1.gone && D1.forgot && D1.late === null && K.kinds && K.pattern && K.swept === 2 && DR.gone && !DR.forgot && DR.late !== null,
              `B-54e3 THE KEPT HEAD (d): the head and its rotated copy are kinds of THE ONE LIST — the end of a session removes both, the writer forgetting the head first and its pending append dropped (${JSON.stringify(D1)}), the age sweep takes them (${JSON.stringify(K)}); RED (a removal without the forget): the append still pending would write it back (${JSON.stringify(DR)})`, JSON.stringify({ D1, DR, K }));
          }

          // (e) THE WRITER's WORDS AND THE FILE's MODE: the store writer is asked under the timed-sync row's literal name, an append ring of
          // 32 MiB with its rotated copy, the file 0600 (no rank 0, never urgent); over the REAL store writer the file lands 0600
          {
            const log = [], s = { backend: 'opencode', mode: 'chat', buffer: '' };
            HD.keepCut(s, 'sess-head-words', R(1), { buffersDir: dirOf('words'), writer: syncWriter(log) }); await s._headChain;
            const o = log.find((x) => x.produce) || {};
            const realDir = dirOf('real'), sr = { backend: 'opencode', mode: 'chat', buffer: '' };
            HD.keepCut(sr, 'sess-head-real', R(1) + R(2), { buffersDir: realDir }); await sr._headChain;
            const landed = sr._headKeep ? await sr._headKeep.landed() : false;
            let mode = null; try { mode = fs.statSync(path.join(realDir, 'sess-head-real.head')).mode & 0o777; } catch { }
            const TSR = require(path.join(REPO, 'src/timed-sync.js'));
            const Wd = { name: o.name === 'journal-head.write' && !!(TSR.STORES && TSR.STORES['journal-head.write']), ring: o.rotateAt === 32 * 1024 * 1024, mode: o.mode === 0o600, rank: o.rank === undefined && o.urgent !== true, exitLast: o.exitLast === true, real: landed === true && mode === 0o600 };
            ok(Object.values(Wd).every(Boolean), `B-54e3 THE KEPT HEAD (e): the store writer is asked under its timed-sync row's name, an append ring of 32 MiB, the file 0600, rank 1, never urgent and LAST of its rank at the exit (round 395 R6); over the real store writer the file lands 0600 (${JSON.stringify({ ...Wd, modeRead: mode == null ? null : mode.toString(8) })})`, JSON.stringify(Wd));
          }

          // (f) THE READ WAITS FOR THE WRITER's LANDING: a whole read asked while the cut's append is still on its way reads the head WITH it
          // (the session's chain, then the writer's durable for the file). RED: a read that does not wait — the cut is missing from the head
          const landing = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-head-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(9) };
            let land = null;
            const later = { dirty(file, o) { land = new Promise((res) => setImmediate(() => setImmediate(() => { const p = o.produce(); if (p && p.append) fs.appendFileSync(file, p.append); o.onWritten(true, null); res(true); }))); }, durable: () => land || Promise.resolve(true), forget() { } };
            M.keepCut(s, sid, R(1) + R(2), { buffersDir: dir, writer: later });
            const got = await M.wholeText(s, sid, { buffersDir: dir }), text = got.parts.join('') + got.ring;
            if (land) await land;
            return { one: text.includes(R(1)), ring: text.includes(R(9)) };
          };
          // (round 371: the whole read's own waits are its chain line before «AT left open» and its landing line; round 373 (a): the one road.
          // r15095: with the chain not awaited AT is unset there, so the RED asks no identity of its own either — that ask is a wait too)
          // r15132: a whole read joins what waits among the cuts from memory — a RED of a cut that came too early leaves that out too
          const noPend = (src, tag) => anchA(src, '(session._headHeld || []).concat(session._headPend || [])', '(session._headHeld || [])', tag);
          const noWaitSrc = anchA(anchA(anchA(noPend(hdSrc, 'b54e3-head-wait5'),
            '    try { if (session && session._headChain) await session._headChain; } catch { }\n    // AT left open', '    /* B-54e3 RED: the read does not wait */\n    // AT left open', 'b54e3-head-wait2'),
            '    if (session && session._headAt === undefined && headFileOf(buffersDir, sid)) {', '    if (false) {', 'b54e3-head-wait4'),
            '    try { if (session && session._headKeep) landed = (await session._headKeep.landed()) !== false; } catch { landed = false; }\n', '', 'b54e3-head-wait3');
          const HDnoWait = require(mcA('b54e3-head-wait', REPO).write('src/server/journal-head.js', noWaitSrc, 'b54e3-head-wait'));
          const LW = await landing(HD, 'land'), LWR = await landing(HDnoWait, 'land-red');
          ok(LW.one && LW.ring && !LWR.one && LWR.ring,
            `B-54e3 THE KEPT HEAD (f): a whole read asked while the cut's append is on its way waits for the writer's landing and reads it (${JSON.stringify(LW)}); RED (a read that does not wait): the cut is missing (${JSON.stringify(LWR)})`, JSON.stringify({ LW, LWR }));

          // (g) KEYED BY THE HUB SESSION on the hub's own disk, a paired machine's session alike (its trim is the hub's); the settings export,
          // an allow list of named sections, never names the buffers' folder
          const persist = fs.readFileSync(path.join(REPO, 'src/routes/persistence.js'), 'utf8');
          const G = { sameForHost: HD.headFileOf('/b', 'sess-9-9') === path.join('/b', 'sess-9-9.head'), noExport: !/take\(['"]session-buffers/.test(persist) && !/take\(['"]sessionBuffers/.test(persist) };
          ok(G.sameForHost && G.noExport, `B-54e3 THE KEPT HEAD (g): the head's file is the hub session's, on the hub's disk, whatever machine runs the conversation; the settings export names no buffers' folder (${JSON.stringify(G)})`, JSON.stringify(G));

          // THE WHOLE-TRAIN REVIEW's MUST (主开发 r15075): A SEND AND A PERMISSION ANSWER NEVER CUT A RING WHOSE STORE KEEPS HEADS — through the
          // REAL doors: the stream's parser attached (src/server/stdout/acp-events.js), THE one sender (src/server/user-input.js), THE one answer
          // (src/server/permission-answer.js), the wiring's own reader factory, the ws attach and the release's act. A hub start seeds an OpenCode
          // ring past the chat ring's 750 000 characters (the wrapper's buffer holds up to 800 000); then ONE send, ONE permission answer, or ONE
          // picture whose line is over 500 000 characters, the wrapper's own lines after it; let go; shown again: every card there, once. RED,
          // each: the same doors over the train's src/chat-ring.js (this cure's one line out) — a send or an answer drops the ring's oldest
          // characters into neither ring nor head, the picture empties the whole ring
          {
            const WIREd = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
            const atD = WIREd.indexOf('function createSessionMessages(session, sessionId, { ringOnly = false } = {}) {'), endD = WIREd.indexOf('\n}\n', atD);
            if (atD < 0 || endD < 0) ok(false, 'B-54e3 r15075 A SEND AND AN ANSWER NEVER CUT A KEPT RING — NOT FORMED: the wiring\'s createSessionMessages was not found in its source (move the anchor with the line)', JSON.stringify({ atD, endD }));
            else {
              const facD = new Function('activeSessions', 'BUFFERS_DIR', 'PERMISSION_MODES', 'CodexSessionMessages', 'SessionMessages', 'require', WIREd.slice(atD, endD + 2) + '\nreturn createSessionMessages;');
              const ACPE = require(path.join(REPO, 'src/server/stdout/acp-events.js')), hO = HREG.get('opencode'), adO = new hO.Adapter(hO.adapterConfig({})), adapters = { get: () => adO };
              const real = { ui: require(path.join(REPO, 'src/server/user-input.js')), pa: require(path.join(REPO, 'src/server/permission-answer.js')) };
              const MD = mcA('b54e3-doors', REPO), srcD = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
              const crTrain = MD.write('src/chat-ring.js', anchA(srcD('src/chat-ring.js'), "  if (key && key._ringHeadKept === true) return beforeHalf(String(buffer || ''), String(key.buffer || '').length);   // B-54e3 (主开发 r15075): a ring whose store keeps heads is only appended to here (the module's head)\n", '', 'b54e3-doors-ring'), 'b54e3-doors-ring');
              const overTrain = (rel, tag) => require(MD.write(rel, anchA(srcD(rel), "require('../chat-ring.js')", `require(${JSON.stringify(crTrain)})`, tag), tag));
              const train = { ui: overTrain('src/server/user-input.js', 'b54e3-doors-send'), pa: overTrain('src/server/permission-answer.js', 'b54e3-doors-answer') };
              const lineD = (o) => JSON.stringify({ ts: '2026-12-20T23:30:00.000Z', type: 'acp', ...o }) + '\n';
              const doorScene = async (tag, act, { ui, pa }) => {
                LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
                const headDir = dirOf(`doors-${tag}`), sessionsD = new Map(), sid = `sb-door-${tag}`;
                const factory = facD(sessionsD, headDir, ['default'], require(path.join(REPO, 'src/codex-session-store.js')).CodexSessionMessages, require(path.join(REPO, 'src/session-store.js')).SessionMessages, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')));
                const ctxD = new Proxy({ activeSessions: sessionsD, WS_OPEN: 1, BUFFERS_DIR: headDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
                  broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: factory }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
                const onD = {}, wssD = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { onD[ev] = fn; } };
                WSH.registerWsHandler(wssD, ctxD);
                let seeded = '', n = 0; while (seeded.length < 790000) { seeded += R(n, `door card ${n} ` + 'd'.repeat(1900)); n++; }
                const s = { backend: 'opencode', mode: 'chat', backendSessionId: KID, cwd: '/srv/stand-in', buffer: seeded, clients: new Map(), name: sid, _normalizer: createMessageManager('opencode', sid), _historyLoaded: false, _normEpoch: 1 };
                sessionsD.set(sid, s);
                let feed = null;
                const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wssD.clients.add(sock); onD.connection(sock);
                const attachedN = () => frames.filter((f) => f.type === 'attached' && f.sessionId === sid).length;
                const seen = () => { const c = new Map(); for (const m of JSON.stringify(s._normalizer.messages.map((x) => x.content)).matchAll(/door card (\d+) /g)) c.set(m[1], (c.get(m[1]) || 0) + 1); return { cards: c.size, once: [...c.values()].every((k) => k === 1), first: c.has('0'), last: c.has(String(n - 1)) }; };
                // the one trim's cut lands in this leg's own folder (a suite names no default one) — the line that hands it is acp-events' own
                const keepWas = HD.keepCut; HD.keepCut = (a, b, t, o = {}) => keepWas(a, b, t, { ...o, buffersDir: headDir, writer: syncWriter() });
                try {
                  ACPE.create({ engine: { noteTurnEnd() { }, sessionModelFor: () => null, noteTurnRunning() { }, noteTurnStart() { }, recordIsLate: () => false, noteBoundWall() { }, feedOwedLine() { } }, deliverRef: null })
                    .attach(s, sid, { onData: (cb) => { feed = cb; } }, { feedLive, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
                  h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: LET_CAPS }));
                  const formed = (await untilMs(() => attachedN() === 1 && s._historyLoaded === true, 2000)) && seeded.length > 750000 && seeded.length < 800000;
                  const d0 = seen();
                  s.pty = { write() { } };   // the wrapper's stdin; what the wrapper answers is fed below
                  const send = ui.createUserInputSender({ activeSessions: sessionsD, adapterRegistry: adapters, BUFFERS_DIR: headDir, broadcastToSession() { }, feedLive, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, log() { }, framesDir: headDir }).send;
                  const wrote = (msgId, content) => { feed(ACK(1)); feed(lineD({ kind: 'user', msgId, content, peer: null })); feed(lineD({ kind: 'prompt_start' })); };
                  const went = act({ s, sid, send, answer: (d) => pa.answerPermission(s, d, { adapterRegistry: adapters, feedLive }), feed, wrote });
                  const atDoor = went.ring; feed(lineD({ kind: 'prompt_end', stopReason: 'end_turn' }));
                  delete s.pty;
                  h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: false })); await turns(5);
                  const clkD = Date.now() + 10 * 60 * 1000 + 1000;
                  HR.setNow(() => clkD); HR.setFloor(10 * 60 * 1000); HR.setBudget(1); HR.setJournal(() => { });
                  let rel = null; try { rel = await HR.releaseHistory(s, sid); await turns(5); } finally { HR.setNow(null); HR.setBudget(null); HR.setJournal(null); HR.setFloor(null); }
                  const letGo = rel.done === true && s._historyLoaded === false;
                  h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 2, caps: LET_CAPS }));
                  const again = await untilMs(() => attachedN() === 2 && s._historyLoaded === true, 2000);
                  const own = s._normalizer.messages.filter((m) => m.webuiMsgId === 'm-door');
                  return { n, formed, ok: went.ok, atDoor, letGo, why: rel.why || null, again, before: d0.cards, ...seen(), own: own.length, picture: own.some((m) => (m.content || []).some((b) => b.type === 'image')), head: fs.existsSync(path.join(headDir, `${sid}.head`)) };
                } finally { HD.keepCut = keepWas; }
              };
              const PICTURE = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'A'.repeat(520000) } };
              const ACTS = {
                send: ({ s, sid, send, wrote }) => { const r = send(sid, 'one question at the door', { msgId: 'm-door' }), ring = s.buffer.length; wrote('m-door', [{ type: 'text', text: 'one question at the door' }]); return { ok: r.ok === true, ring }; },
                answer: ({ s, answer, feed }) => { const r = answer({ requestId: 'p-door', approved: true }), ring = s.buffer.length; feed(ACK(1)); return { ok: r.ok === true, ring }; },
                picture: ({ s, sid, send, wrote }) => { const r = send(sid, JSON.stringify({ type: 'user', message: { role: 'user', content: [PICTURE, { type: 'text', text: 'what is in this picture' }] } }), { msgId: 'm-door' }), ring = s.buffer.length; wrote('m-door', [{ type: 'image', mediaType: 'image/png', data: PICTURE.source.data }, { type: 'text', text: 'what is in this picture' }]); return { ok: r.ok === true, ring }; },
              };
              const DG = {}, DR = {};
              for (const k of Object.keys(ACTS)) { DG[k] = await doorScene(k, ACTS[k], real); DR[k] = await doorScene(`${k}-red`, ACTS[k], train); }
              const formedD = (x) => x.formed && x.ok && x.letGo && x.again && x.before === x.n;
              const wholeD = (x) => formedD(x) && x.cards === x.n && x.once && x.first && x.last;
              ok(wholeD(DG.send) && DG.send.atDoor > 790000 && DG.send.own === 1 && formedD(DR.send) && DR.send.atDoor <= 500000 && !DR.send.first && DR.send.cards < DR.send.n && DR.send.last && !DR.send.head,
                `B-54e3 r15075 A SEND NEVER CUTS A RING WHOSE STORE KEEPS HEADS: an OpenCode ring seeded past 750 000 characters at a start, one send through THE sender, let go, shown again — every card there, once (${JSON.stringify(DG.send)}); RED (the train's chat-ring.js): its oldest cards stand in neither ring nor head (${JSON.stringify(DR.send)})`, JSON.stringify({ g: DG.send, r: DR.send }));
              ok(wholeD(DG.answer) && DG.answer.atDoor > 790000 && formedD(DR.answer) && DR.answer.atDoor <= 500000 && !DR.answer.first && DR.answer.cards < DR.answer.n && DR.answer.last && !DR.answer.head,
                `B-54e3 r15075 A PERMISSION ANSWER NEVER CUTS IT: the same, one answer through THE answer's door — every card there, once (${JSON.stringify(DG.answer)}); RED (the train's chat-ring.js): the oldest gone (${JSON.stringify(DR.answer)})`, JSON.stringify({ g: DG.answer, r: DR.answer }));
              ok(wholeD(DG.picture) && DG.picture.atDoor > 1300000 && DG.picture.own === 1 && DG.picture.picture && DG.picture.head && formedD(DR.picture) && DR.picture.atDoor === 0 && DR.picture.cards === 0 && DR.picture.own === 1 && !DR.picture.head,
                `B-54e3 r15075 A PICTURE's LINE OVER 500 000 CHARACTERS: the send only appends; the stream's own trim cuts at the wrapper's next line and hands its cut to the head — every card there, once, and the picture's (${JSON.stringify(DG.picture)}); RED (the train's chat-ring.js): the send empties the whole ring, every older card gone (${JSON.stringify(DR.picture)})`, JSON.stringify({ g: DG.picture, r: DR.picture }));

              // 主开发 r15342 (the whole-train review) A CONVERSATION THAT ENDED WRITES NO HEAD, WHETHER THIS HUB LIFE KEPT ONE FOR IT OR NOT. Its
              // ring never reached its bound, so no keep stood for the end door to end; its stream's LAST OUTPUT, after the end, brings the ring to
              // its bound and the trim hands a cut. Through the REAL ends — a stop and a move's end (its files left to the move's judge) by THE
              // one end (conversation-ops endConversation → ws-handler's endSessionBody), the process's own exit by session-stdout's teardown —
              // with the real parser on the stream. A head of an older hub life stands: the ends that remove files are waited until it is gone, so
              // what is written after can only be the last output's. That EVERY road out of the live sessions speaks endLife is R7's census below.
              // RED: the copy whose endLife sets no mark — the cut stands on disk
              {
                const SSO = require(path.join(REPO, 'src/server/session-stdout.js')), dbl = () => { };
                const HDnoMark = require(mcA('b54e3-r15342', REPO).write('src/server/journal-head.js', anchA(hdSrc, 'if (!session) return; session._headEnded = true; for (const', 'if (!session) return; for (const', 'b54e3-r15342'), 'b54e3-r15342'));
                const engineE = { noteTurnEnd() { }, sessionModelFor: () => null, noteTurnRunning() { }, noteTurnStart() { }, recordIsLate: () => false, noteBoundWall() { }, feedOwedLine() { } };
                const lastOutput = async (tag, end, endLife = HD.endLife) => {
                  const dir = dirOf(`end-${tag}`), live = new Map(), sid = `sess-end-${tag}`, head = path.join(dir, `${sid}.head`), taps = [], older = R(1, 'a part an older hub life kept');
                  let exit = null, seeded = '', n = 0; while (seeded.length < 1190000) { seeded += R(n, `end card ${n} ` + 'e'.repeat(1900)); n++; }
                  const s = { backend: 'opencode', mode: 'chat', backendSessionId: KID, cwd: '/srv/stand-in', buffer: seeded, clients: new Map(), name: sid, socketPath: null, _normalizer: createMessageManager('opencode', sid), _historyLoaded: true, _normEpoch: 1 };
                  live.set(sid, s);
                  for (const f of [head, `${head}.1`]) fs.writeFileSync(f, older);
                  const duck = { pid: noProcessPid(1), onData(cb) { taps.push(cb); return { dispose() { } }; }, onExit(cb) { exit = cb; return { dispose() { } }; }, write() { }, resize() { }, kill() { } };
                  const keepWas = HD.keepCut, endWas = HD.endLife, logWas = console.log;
                  HD.keepCut = (a, b, t, o = {}) => keepWas(a, b, t, { ...o, buffersDir: dir, writer: syncWriter(), log: dbl }); HD.endLife = endLife;
                  try {
                    SSO.create({ rootDir: dir, BUFFERS_DIR: dir, META_DIR: path.join(dir, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: live, engine: engineE, checkClaudeGoalStatus() { },
                      broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (x) => x, agentEnv: () => ({}), sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null,
                      getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null }).setupSessionPty(s, sid, duck, { cleanupOnExit: true });
                    console.log = dbl;   // the ends' own journal lines
                    if (end === 'exit') exit({ exitCode: 0 });
                    else {
                      const ctxF = new Proxy({ activeSessions: live, WS_OPEN: 1, BUFFERS_DIR: dir, SOCKETS_DIR: dir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
                        deleteSessionMeta() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
                      const own = WSH.registerWsHandler({ _heartbeatTimer: true, clients: new Set(), on() { } }, ctxF);
                      await own.convOps.endConversation({ sessionId: sid, backendSessionId: KID }, { kind: 'human', actBy: 'suite' }, { reply() { }, keepFiles: end === 'move' });
                    }
                    const left = await untilMs(() => !live.has(sid)), gone = end === 'move' ? null : await headsGone(dir, sid);
                    console.log = logWas;
                    const before = fs.existsSync(head) ? fs.readFileSync(head, 'utf8').length : 0;
                    for (const cb of taps.slice()) cb(R(n, 'the last words ' + 'z'.repeat(16000)));   // past 1 200 000 characters: the trim cuts
                    await s._headChain; await turns(3);
                    return { left, gone, cut: s.buffer.length < 900000, keep: !!s._headKeep, wrote: (fs.existsSync(head) ? fs.readFileSync(head, 'utf8').length : 0) - before };
                  } finally { console.log = logWas; HD.keepCut = keepWas; HD.endLife = endWas; endWas(s); }   // the red's life leaves this process's lives too
                };
                const EN = {}, ER = {};
                for (const end of ['stop', 'move', 'exit']) { EN[end] = await lastOutput(end, end); ER[end] = await lastOutput(`${end}-red`, end, HDnoMark.endLife); }
                const formedE = (x, end) => x.left && x.cut && (end === 'move' ? x.gone === null : x.gone === true);
                for (const [end, words] of [['stop', 'a stop'], ['move', "a move's end, its files left to the judge"], ['exit', "the process's own exit"]]) {
                  ok(formedE(EN[end], end) && !EN[end].keep && EN[end].wrote === 0 && formedE(ER[end], end) && ER[end].keep && ER[end].wrote > 300000,
                    `B-54e3 r15342 A CONVERSATION THAT ENDED WRITES NO HEAD — ${words}: the last output after it brings the ring to its bound, its cut is kept nowhere (${JSON.stringify(EN[end])}); RED (endLife sets no mark): the cut stands on disk (${JSON.stringify(ER[end])})`, JSON.stringify({ g: EN[end], r: ER[end] }));
                }
              }

              // r15075 (e) THE LIVE TAIL IS FOLDED AT THE REBUILD's TURN, NEVER BEFORE THE ATTACH's WAITS — a SHOWN attach that says a person sees it
              // reads, and another page's rebuild of the conversation is in flight at its rebuild call (a stand-in promise that counts its joins,
              // placed when the attach's reader is made): while it waits there the stream writes one record; the wait over, the window has every
              // record once, that one too. An OpenCode reader (the whole read, its tail folded by raw()) and an Antigravity one (its ring parsed by
              // raw()). RED: raw() asked before the wait (as the train's seed once did) — the list stands from there, and the record is gone from the window
              const WSHearly = require(mcA('b54e3-r15075-e', REPO).write('src/ws-handler.js', anchA(srcD('src/ws-handler.js'), '                  if (session._rebuildPromise) {   // only when one is in flight', '                  sm.raw(); if (session._rebuildPromise) {   // only when one is in flight', 'b54e3-r15075-e'), 'b54e3-r15075-e'));
              const tailScene = async (W, tag, backend) => {
                LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
                const headDir = dirOf(tag), sessionsE = new Map(), sid = `sb-${tag}`;
                const s = { backend, mode: 'chat', backendSessionId: KID, cwd: '/srv/stand-in', buffer: R(1) + R(2) + R(3), clients: new Map(), name: sid, _normalizer: createMessageManager(backend, sid), _historyLoaded: false, _normEpoch: 1 };
                sessionsE.set(sid, s);
                const make = facD(sessionsE, headDir, ['default'], require(path.join(REPO, 'src/codex-session-store.js')).CodexSessionMessages, require(path.join(REPO, 'src/session-store.js')).SessionMessages, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')));
                let joins = 0, placed = false, open = null; const held = new Promise((r) => { open = r; });
                const factory = (...a) => { const sm = make(...a); if (!placed) { placed = true; s._rebuildPromise = { then(ok1, no1) { joins++; return held.then(ok1, no1); } }; } return sm; };
                const ctxE = new Proxy({ activeSessions: sessionsE, WS_OPEN: 1, BUFFERS_DIR: headDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
                  broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: factory }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
                const onE = {}, wssE = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { onE[ev] = fn; } };
                W.registerWsHandler(wssE, ctxE);
                const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wssE.clients.add(sock); onE.connection(sock);
                try {
                  h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: LET_CAPS, seen: true }));
                  const joined = await untilMs(() => joins > 0, 1000), early = frames.some((f) => f.type === 'attached');
                  s.buffer += R(4); feedLive(s, JSON.parse(R(4)));   // the stream writes while the attach waits: the ring, and the manager this rebuild replaces
                  s._rebuildPromise = null; open();
                  const loaded = await untilMs(() => s._historyLoaded === true && frames.some((f) => f.type === 'attached'), 1000);
                  const t = JSON.stringify(s._normalizer.messages.map((m) => m.content)), sent = JSON.stringify((frames.find((f) => f.type === 'attached') || {}).messages || []);
                  return { formed: joined && !early && loaded, cards: [1, 2, 3, 4].map((k) => t.split(`record ${k}`).length - 1), answered: sent.includes('record 4') };
                } finally { s._rebuildPromise = null; open(); }
              };
              const AGe = HREG.get('antigravity').store, warmWas = { t: AGe.warmTranscript, s: AGe.warmTaskState };
              const TE = {}, TER = {};
              try {
                AGe.warmTranscript = async () => true; AGe.warmTaskState = async () => true;   // no store in the scratch home for the warm to read
                for (const b of ['opencode', 'antigravity']) { TE[b] = await tailScene(WSH, `tail-${b}`, b); TER[b] = await tailScene(WSHearly, `tail-red-${b}`, b); }
              } finally { AGe.warmTranscript = warmWas.t; AGe.warmTaskState = warmWas.s; }
              ok(['opencode', 'antigravity'].every((b) => TE[b].formed && TE[b].cards.join() === '1,1,1,1' && TE[b].answered && TER[b].formed && TER[b].cards.join() === '1,1,1,0' && !TER[b].answered),
                `B-54e3 r15075 (e): what the stream writes while a shown attach waits for another page's rebuild stands in the window — the live tail is folded at the rebuild's own turn (${JSON.stringify(TE)}); RED (raw() asked before the wait): the record is gone (${JSON.stringify(TER)})`, JSON.stringify({ TE, TER }));
            }
          }

          // r15075 (a) ONLY «NO SUCH FILE» IS NO HEAD: a head file that stands and cannot be read (an input-output error at its open, planted here)
          // fails the whole read by its own code — the reader answers the ring and says «not loaded» (the page asks again); the same for the
          // rotated copy under a live file that reads. No head at all reads as loaded. RED: every failure taken for «no head» — a history
          // without its older part that says it is loaded
          {
            const openAt = async (bad, job) => { const was = fs.promises.open; fs.promises.open = (f, ...a) => (f === bad ? Promise.reject(Object.assign(new Error('a stand-in input-output error'), { code: 'EIO' })) : was.call(fs.promises, f, ...a)); try { return await job(); } finally { fs.promises.open = was; } };
            const unread = async (M, tag, { live = true, old = false, bad = null } = {}) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), s = { backend: 'opencode', mode: 'chat', buffer: R(3) };
              if (old) fs.writeFileSync(`${file}.1`, R(1));
              if (live) fs.writeFileSync(file, R(2));
              const r = new ACPM.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) });
              M.noteLife(s, sid, { buffersDir: dir, log: () => { } }); await s._headChain;   // the restart seam: this life's identity answered at its attach — the failure below is the whole read's own
              await openAt(bad === 'live' ? file : bad === 'old' ? `${file}.1` : null, () => r.rawAsync());
              const t = JSON.stringify(r.raw());
              return { has: [1, 2, 3].filter((k) => t.includes(`record ${k}`)), notLoaded: r.notLoaded || null, why: r.notLoadedWhy || null };
            };
            const HDany = require(mcA('b54e3-r15075-a', REPO).write('src/server/journal-head.js', anchA(hdSrc, "    } catch (e) { if (!(e && e.code === 'ENOENT')) throw Object.assign(new Error('the kept head could not be read'), { code: (e && e.code) || 'EHEADREAD' }); } finally {", '    } catch { /* B-54e3 RED: any failure is no head */ } finally {', 'b54e3-r15075-a'), 'b54e3-r15075-a'));
            const U = { none: await unread(HD, 'unread-none', { live: false }), whole: await unread(HD, 'unread-whole', { old: true }), live: await unread(HD, 'unread-live', { bad: 'live' }), old: await unread(HD, 'unread-old', { old: true, bad: 'old' }) };
            const UR = { live: await unread(HDany, 'unread-live-red', { bad: 'live' }), old: await unread(HDany, 'unread-old-red', { old: true, bad: 'old' }) };
            const failedBy = (x) => x.notLoaded === 'transcript_reader_restarting' && x.why === 'EIO' && x.has.includes(3);
            ok(U.none.notLoaded === null && U.none.has.join() === '3' && U.whole.notLoaded === null && U.whole.has.join() === '1,2,3' && failedBy(U.live) && failedBy(U.old) && UR.live.notLoaded === null && !UR.live.has.includes(2) && UR.old.notLoaded === null && !UR.old.has.includes(1),
              `B-54e3 r15075 (a): only «no such file» is no head — a head file (or its rotated copy) that stands and cannot be read answers «not loaded» by its own code (${JSON.stringify(U)}); RED (any failure is no head): the older part gone, said loaded (${JSON.stringify(UR)})`, JSON.stringify({ U, UR }));
          }

          // r15075 (c) THE HUB's OWN LINE NEVER IN THE HEAD — life one's ring holds the hub's preview of a send among the records and its trim cuts
          // them; life two's ring is the wrapper's buffer (the same records, no preview): the whole read and life two's first trim both meet the
          // seam, every record once. The same with AN AGENT's sent line (src/server/user-input.js adds `origin` AFTER the mark — the line does
          // not end with it). REDS: the train's filter (the hub's line kept) — no seam, the overlap twice in the read and in the head; the mark
          // known by the line's END alone — the agent's line kept, the same
          {
            const FILTER = 'const isRecordLine = (t) => RECORD_LINE.test(t) && !isHubLine(t);\n';
            const filterRed = (to, label) => require(mcA(label, REPO).write('src/server/journal-head.js', anchA(hdSrc, FILTER, to, label), label));
            const HDhubKept = filterRed('const isRecordLine = (t) => RECORD_LINE.test(t);   // B-54e3 RED: the hub\'s own line kept\n', 'b54e3-r15075-c1');
            const HDendOnly = filterRed('const isRecordLine = (t) => RECORD_LINE.test(t) && !t.endsWith(\',"_fromWebui":true}\');   // B-54e3 RED: the mark by the line\'s end alone\n', 'b54e3-r15075-c2');
            const HDtextOnly = filterRed('const isRecordLine = (t) => RECORD_LINE.test(t) && !HUB_MARK.test(t);   // B-54e3 RED: the mark\'s text anywhere\n', 'b54e3-r15075-c3');
            const { AcpAdapter: ADP } = require(path.join(REPO, 'src/adapters/acp.js'));
            const PREVIEW = (k) => JSON.stringify(ADP._buildUserPreview(`asked ${k}`, 'm-' + k)) + '\n';   // the hub's own builder, never a copy of its shape
            const SENT_BY_AGENT = (k) => JSON.stringify(Object.assign(ADP._buildUserPreview(`dispatched ${k}`, 'm-' + k), { origin: { kind: 'dispatch', name: 'coordinator' } })) + '\n';
            const range = (a, b) => { let t = ''; for (let k = a; k <= b; k++) t += R(k); return t; };
            const hubLine = async (M, tag, line) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), at = { buffersDir: dir, writer: syncWriter() };
              const s1 = { backend: 'opencode', mode: 'chat', buffer: '' };
              M.keepCut(s1, sid, range(1, 4) + line(5) + range(5, 6), at); await s1._headChain;
              const s2 = { backend: 'opencode', mode: 'chat', buffer: range(3, 9) };   // the restart: the ring seeded from the wrapper's buffer
              const got = await M.wholeText(s2, sid, { buffersDir: dir }), text = got.parts.join('') + got.ring;
              M.keepCut(s2, sid, range(3, 8), at); s2.buffer = R(9); await s2._headChain;
              const head = fs.readFileSync(file, 'utf8'), counts = (t, n) => Array.from({ length: n }, (_, i) => countOf(t, i + 1));
              return { read: counts(text, 9), head: counts(head, 8), hubs: head.includes('"_fromWebui":true') };
            };
            const once = (x) => x.read.every((n) => n === 1) && x.head.every((n) => n === 1) && !x.hubs;
            const twice = (x) => x.hubs && [2, 3, 4, 5].every((i) => x.read[i] === 2 && x.head[i] === 2);
            const CP = await hubLine(HD, 'hubline', PREVIEW), CA = await hubLine(HD, 'hubline-agent', SENT_BY_AGENT);
            const CPR = await hubLine(HDhubKept, 'hubline-red', PREVIEW), CAR = await hubLine(HDendOnly, 'hubline-agent-red', SENT_BY_AGENT);
            ok(once(CP) && once(CA) && twice(CPR) && twice(CAR),
              `B-54e3 r15075 (c): the hub's own line never enters the head — a person's preview (${JSON.stringify(CP)}) and an agent's sent line, its origin after the mark (${JSON.stringify(CA)}): after a restart every record once in the read and in the head; RED (the train's filter): the overlap twice (${JSON.stringify(CPR)}); RED (the mark by the line's end alone): the agent's line kept, twice (${JSON.stringify(CAR)})`, JSON.stringify({ CP, CA, CPR, CAR }));

            // THE LINE's OWN KEY — a wrapper's record that carries an agent's object with the mark's very key (a tool's raw output, unescaped) is
            // kept; the hub's two lines are not. RED: the mark's text anywhere in the line — the tool's record lost to the head
            const tool = JSON.stringify({ ts: '2026-12-21T09:32:01.000Z', type: 'acp', kind: 'update', sessionId: KID, update: { sessionUpdate: 'tool_call_update', toolCallId: 't-1', rawOutput: { _fromWebui: true, ok: 1 } } }) + '\n';
            const keptBy = (M) => ({ tool: M.recordLinesOf(tool) === tool, hub: M.recordLinesOf(PREVIEW(1) + SENT_BY_AGENT(2)) });
            const CK = keptBy(HD), CKR = keptBy(HDtextOnly);
            ok(CK.tool && CK.hub === '' && !CKR.tool && CKR.hub === '',
              `B-54e3 r15075 (c), the line's OWN key: a tool's record that carries an object with that key is kept, the hub's own lines are not (${JSON.stringify(CK)}); RED (the mark's text anywhere): the tool's record lost (${JSON.stringify(CKR)})`, JSON.stringify({ CK, CKR }));

            // THE READER GETS THE RING's RAW TEXT PAST THE SEAM (round 395 R3: from AT's place in it) — a permission answer's echo and a preview whose record the wrapper has not
            // written yet stand in the ring past the seam's place: the whole read hands them on, as a joined read does. RED: the ring's record
            // lines alone from the seam — both gone from the read
            const HDrecsOnly = require(mcA('b54e3-r15075-c4', REPO).write('src/server/journal-head.js', anchA(hdSrc, 'ring: snapshot.slice(rawPlaceOf(snapshot, at))', 'ring: recordLinesOf(RING.wholeLines(snapshot)).slice(at)', 'b54e3-r15075-c4'), 'b54e3-r15075-c4'));
            const ECHO = JSON.stringify({ type: 'permission-response', requestId: 'p-9', approved: true }) + '\n';   // the hub's echo of an answer (src/server/permission-answer.js)
            const past = async (M, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`;
              fs.writeFileSync(path.join(dir, `${sid}.head`), range(1, 5));
              const got = await M.wholeText({ backend: 'opencode', mode: 'chat', buffer: range(4, 5) + ACK(1) + ECHO + R(6) + PREVIEW(7) }, sid, { buffersDir: dir }), text = got.parts.join('') + got.ring;
              return { echo: got.ring.includes('"permission-response"'), preview: got.ring.includes('"_fromWebui":true'), counts: [1, 2, 3, 4, 5, 6].map((k) => countOf(text, k)) };
            };
            const CE = await past(HD, 'past-seam'), CER = await past(HDrecsOnly, 'past-seam-red');
            ok(CE.echo && CE.preview && CE.counts.every((n) => n === 1) && !CER.echo && !CER.preview && CER.counts.every((n) => n === 1),
              `B-54e3 r15075 (c), the ring's raw text past the seam: a permission answer's echo and a preview not recorded yet reach the reader, every record once (${JSON.stringify(CE)}); RED (the record lines alone): both gone (${JSON.stringify(CER)})`, JSON.stringify({ CE, CER }));
          }

          // r15075 (d) A LONG RECORD IS NEVER TORN BETWEEN THE HEAD AND THE RING — the real stream parser attached to an OpenCode ring of about
          // 1 100 000 characters; one record of 1 300 000 arrives in chunks as a pty hands them, then a short one: every record once, the long
          // one whole; while it arrives the ring waits for its end, and it is cut there. RED: the train's two lines — no line end in the last
          // 800 000 characters, so the whole ring goes with half of the record: the record stands whole in neither
          {
            const aeSrc = fs.readFileSync(path.join(REPO, 'src/server/stdout/acp-events.js'), 'utf8');
            const TORN = anchA(aeSrc, `      if (keepHead) {
        if (session.buffer.length > 1200000 && output.includes('\\n')) {
          const c = session.buffer.indexOf('\\n', session.buffer.length - 800000);
          if (c >= 0) { HEAD.keepCut(session, id, session.buffer.slice(0, c + 1)); session.buffer = session.buffer.slice(c + 1); }
        }
      } else if (session.buffer.length > 1200000) {`, `      if (keepHead && session.buffer.length > 1200000) { const c = session.buffer.indexOf('\\n', session.buffer.length - 800000); HEAD.keepCut(session, id, c >= 0 ? session.buffer.slice(0, c + 1) : session.buffer); }   // B-54e3 RED: the train's two lines
      if (session.buffer.length > 1200000) {`, 'b54e3-r15075-d');
            const LONG = 9000, longRec = R(LONG, 'L'.repeat(1300000));
            const longArrives = async (AE, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`;
              let seeded = '', n = 0; while (seeded.length < 1100000) { seeded += R(n, `torn card ${n} ` + 't'.repeat(1900)); n++; }
              const s = { backend: 'opencode', mode: 'chat', backendSessionId: KID, cwd: '/srv/stand-in', buffer: seeded, clients: new Map(), name: sid };
              let feed = null, peak = 0;
              const keepWas = HD.keepCut; HD.keepCut = (a, b, t, o = {}) => keepWas(a, b, t, { ...o, buffersDir: dir, writer: syncWriter() });   // this leg's own folder; the line that hands the cut is acp-events' own
              try {
                AE.create({ engine: { noteTurnEnd() { }, sessionModelFor: () => null, noteTurnRunning() { }, noteTurnStart() { }, recordIsLate: () => false, noteBoundWall() { }, feedOwedLine() { } }, deliverRef: null })
                  .attach(s, sid, { onData: (cb) => { feed = cb; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
                const text = longRec + R(n); for (let o = 0; o < text.length; o += 65521) { feed(text.slice(o, o + 65521)); peak = Math.max(peak, s.buffer.length); }
                const got = await HD.wholeText(s, sid, { buffersDir: dir }), seen = new Map(); let broken = 0, longWhole = 0;
                for (const l of (got.parts.join('') + got.ring).split('\n')) {
                  if (!l) continue;
                  let r = null; try { r = JSON.parse(l); } catch { broken++; continue; }
                  const k = Number(String(r.update && r.update.messageId).slice(2)); seen.set(k, (seen.get(k) || 0) + 1);
                  if (k === LONG && l + '\n' === longRec) longWhole++;
                }
                return { cards: n + 1, shortOnce: Array.from({ length: n + 1 }, (_, k) => seen.get(k) || 0).every((c) => c === 1), longWhole, broken, peak, left: s.buffer.length };
              } finally { HD.keepCut = keepWas; }
            };
            const TD = await longArrives(require(path.join(REPO, 'src/server/stdout/acp-events.js')), 'torn'), TDR = await longArrives(require(mcA('b54e3-r15075-d', REPO).write('src/server/stdout/acp-events.js', TORN, 'b54e3-r15075-d')), 'torn-red');
            ok(TD.shortOnce && TD.longWhole === 1 && TD.broken === 0 && TD.peak > 2000000 && TD.left <= 1200000 && TDR.shortOnce && TDR.longWhole === 0 && TDR.broken === 1,   // the restart seam's keepCut takes whole lines alone: the record's first half is handed nowhere, its second stands torn in the ring
              `B-54e3 r15075 (d): a record of ${longRec.length} characters arriving in chunks past the ring's bound stays whole — every record once, the ring cut at the record's end (${JSON.stringify(TD)}); RED (the train's two lines): torn between the head and the ring, whole in neither (${JSON.stringify(TDR)})`, JSON.stringify({ TD, TDR }));
          }

          // r15075, THE FOLLOW's OWN READ (主开发 r15095) — a line of the ring is lost in none of these: «seen» = how often each record stands in the
          // reader's list, `said` = its word for a history not loaded
          {
            const acSrcF = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8'), crSrcF = fs.readFileSync(path.join(REPO, 'src/chat-ring.js'), 'utf8'), CRF = require(path.join(REPO, 'src/chat-ring.js'));
            const readerOf = (A, M, s, sid, dir) => new A.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) });
            const seenOf = (r, n) => { const all = r.raw(), ids = all.map((x) => x.update && x.update.messageId); return { seen: Array.from({ length: n }, (_, i) => ids.filter((id) => id === 'k-' + (i + 1)).length), said: r.notLoadedWhy || null }; };
            const allOnce = (x) => x.seen.every((k) => k === 1) && x.said === null;

            // THE BURST AT A HUB's START — dtach's clear-screen burst stands glued to the ring's next line, a record or the person's own: after the
            // seam, with no head, in the ring-only read and in the parse where it is asked. RED: the line only trimmed — that record is gone
            const BURST = '\x1b[H\x1b[J', ACPburst = require(mcA('b54e3-r15095-burst', REPO).write('src/acp-message-manager.js', anchA(acSrcF, '    const t = RING.lineOf(text.slice(at, nl)); at = nl + 1;', '    const t = text.slice(at, nl).trim(); at = nl + 1;   // B-54e3 RED: the burst left on', 'b54e3-r15095-burst'), 'b54e3-r15095-burst'));
            const burst = async (A, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, ring = R(2) + BURST + R(3) + R(4);
              fs.writeFileSync(path.join(dir, `${sid}.head`), R(1) + R(2));
              const joined = readerOf(A, HD, { backend: 'opencode', mode: 'chat', buffer: ring }, sid, dir); await joined.rawAsync();
              const bare = readerOf(A, HD, { backend: 'opencode', mode: 'chat', buffer: R(1) + ring }, `${sid}-bare`, dir); await bare.rawAsync();
              const alone = new A.AcpSessionMessages({ backend: 'antigravity', mode: 'chat', buffer: R(1) + ring }, `${sid}-ring`, { ringOnly: true }); await alone.rawAsync();
              return { joined: seenOf(joined, 4), bare: seenOf(bare, 4), alone: seenOf(alone, 4) };
            };
            const FB = await burst(ACPM, 'burst'), FBR = await burst(ACPburst, 'burst-red'), FBS = ACPM.parseAcpBufferRecords(BURST + R(1)).length;
            ok(allOnce(FB.joined) && allOnce(FB.bare) && allOnce(FB.alone) && FBS === 1 && ['joined', 'bare', 'alone'].every((k) => FBR[k].seen.join() === '1,1,0,1' && FBR[k].said === null),
              `B-54e3 r15095: the line dtach's clear-screen burst is glued to at a hub's start is read as the live parser reads it — joined to a head, with none, by the ring-only read and by the parse where it is asked (${JSON.stringify({ ...FB, sync: FBS })}); RED (the line only trimmed): that record gone, said loaded (${JSON.stringify(FBR)})`, JSON.stringify({ FB, FBS, FBR }));

            // A BATCH IN FLIGHT WHEN ITS KEEP FAILED, NOT LANDED — neither on disk nor held: the read fails by name, and once the batch is
            // answered the next read is whole. RED: a failed keep owes no landing at all — the history without that batch, said loaded
            const HDnoDebt = require(mcA('b54e3-r15095-flight', REPO).write('src/server/journal-head.js', anchA(hdSrc, '!(session && session._headFailed && !(session._headKeep && session._headKeep.flying()))', '!(session && session._headFailed)', 'b54e3-r15095-flight'), 'b54e3-r15095-flight'));
            const flight = async (M, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
              let land = null, calls = 0;
              const W = { dirty(file, o) { if (++calls > 1) throw Object.assign(new Error('a refused folder'), { code: 'EFOLDER' }); const p = o.produce(); land = () => { fs.appendFileSync(file, p.append); o.onWritten(true, null); }; }, durable: async () => false, forget() { } };
              for (const k of [1, 2]) { M.keepCut(s, sid, R(k), { buffersDir: dir, writer: W, log: () => { } }); await s._headChain; }   // the first in flight, the keep failing at the second
              s.buffer = R(3);
              const first = readerOf(ACPM, M, s, sid, dir); await first.rawAsync(); const early = seenOf(first, 3);
              land(); const second = readerOf(ACPM, M, s, sid, dir); await second.rawAsync();
              return { failed: s._headFailed || null, early, after: seenOf(second, 3) };
            };
            const FF = await flight(HD, 'flight'), FFR = await flight(HDnoDebt, 'flight-red');
            ok(FF.failed === 'EFOLDER' && FF.early.said === 'EHEADNOTLANDED' && allOnce(FF.after) && FFR.failed === 'EFOLDER' && FFR.early.said === null && FFR.early.seen.join() === '0,1,1' && allOnce(FFR.after),
              `B-54e3 r15095: a batch still in flight when its keep failed is owed its landing — the read says «not loaded» by name, and is whole once the batch is answered (${JSON.stringify(FF)}); RED (a failed keep owes none): the batch missing, said loaded (${JSON.stringify(FFR)})`, JSON.stringify({ FF, FFR }));

            // A RECORD HALF ARRIVED at the whole read's snapshot, A PERSON's LINE WRITTEN BESIDE THE HALF (through the chat ring's one trim, the call
            // every hub writer makes), then the record's rest and one more, all before the rebuild's turn: every record once, the person's line too.
            // REDS: the snapshot as the ring stood — neither half parses; the hub's line after the half — it stands inside the record, both gone
            const HDhalf = require(mcA('b54e3-r15095-half', REPO).write('src/server/journal-head.js', anchA(hdSrc, 'const snapshot = RING.wholeLines(session && session.buffer), held =', "const snapshot = String((session && session.buffer) || ''), held =", 'b54e3-r15095-half'), 'b54e3-r15095-half'));
            const CRafter = require(mcA('b54e3-r15095-beside', REPO).write('src/chat-ring.js', anchA(crSrcF, "return beforeHalf(String(buffer || ''), String(key.buffer || '').length);", "return String(buffer || '');", 'b54e3-r15095-beside'), 'b54e3-r15095-beside'));
            const half = async (M, C, tag, sends) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, three = R(3), cut = three.length >> 1, s = { backend: 'opencode', mode: 'chat', _ringHeadKept: true, buffer: R(2) + three.slice(0, cut) };
              const line = JSON.stringify({ type: 'permission-response', requestId: 'p-half', approved: true }) + '\n';
              fs.writeFileSync(path.join(dir, `${sid}.head`), R(1));
              const r = readerOf(ACPM, M, s, sid, dir); await r.rawAsync();
              if (sends) s.buffer = C.trimRing(s.buffer + line, s, sid);
              s.buffer += three.slice(cut) + R(4);
              const got = seenOf(r, 4), later2 = readerOf(ACPM, M, { ...s, _headChain: null }, sid, dir); await later2.rawAsync();
              return { ...got, lines: r.raw().filter((x) => x.requestId === 'p-half').length, reread: seenOf(later2, 4).seen };
            };
            const FH = { half: await half(HD, CRF, 'half', false), beside: await half(HD, CRF, 'half-beside', true) };
            const FHR = { half: await half(HDhalf, CRF, 'half-red', false), beside: await half(HD, CRafter, 'half-beside-red', true) };
            ok(allOnce(FH.half) && allOnce(FH.beside) && FH.beside.lines === 1 && [FH.half, FH.beside].every((x) => x.reread.join() === '1,1,1,1')
              && FHR.half.seen.join() === '1,1,0,1' && FHR.half.said === null && FHR.beside.seen.join() === '1,1,0,1' && FHR.beside.lines === 0 && FHR.beside.reread.join() === '1,1,0,1',
              `B-54e3 r15095: a record half arrived at the read's snapshot comes whole with the fold, and the hub's line written beside the half stands before it (${JSON.stringify(FH)}); RED (the snapshot as the ring stood; the hub's line after the half): the record gone, said loaded, and the hub's line with it (${JSON.stringify(FHR)})`, JSON.stringify({ FH, FHR }));

            // 主开发 r15103 (1): THE FIRST TRIM CANNOT READ THE HEAD's END (an input-output error at its open, planted here) — the keep fails by that
            // code, nothing is appended, this cut and the next are held in memory; once the disk answers the whole read asks the seam of the
            // held cuts too: every record once, and the head as it was. RED: any failure is no head — the overlap on disk twice, for good
            const HDendAny = require(mcA('b54e3-r15103-end', REPO).write('src/server/journal-head.js', anchA(hdSrc, "    } catch (e) { if (!(e && e.code === 'ENOENT')) { failedRead = (e && e.code) || 'EHEADREAD'; break; } } finally {", '    } catch { /* B-54e3 RED: any failure is no head */ } finally {', 'b54e3-r15103-end'), 'b54e3-r15103-end'));
            const endUnread = async (M, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), at = { buffersDir: dir, writer: syncWriter(), log: () => { } }, s = { backend: 'opencode', mode: 'chat', buffer: '' };
              fs.writeFileSync(file, R(1) + R(2) + R(3));
              const was = fs.promises.open; fs.promises.open = (f, ...a) => (f === file ? Promise.reject(Object.assign(new Error('a stand-in input-output error'), { code: 'EIO' })) : was.call(fs.promises, f, ...a));
              try { M.keepCut(s, sid, R(2) + R(3) + R(4), at); await s._headChain; } finally { fs.promises.open = was; }
              M.keepCut(s, sid, R(5), at); await s._headChain;
              s.buffer = R(6);
              const r = readerOf(ACPM, M, s, sid, dir); await r.rawAsync();
              const head = fs.readFileSync(file, 'utf8');
              return { failed: s._headFailed || null, held: (s._headHeld || []).length, head: [1, 2, 3, 4, 5].map((k) => countOf(head, k)).join(), whole: M.onlyHere({ keepsHead: true }, s), ...seenOf(r, 6) };
            };
            const FE = await endUnread(HD, 'end-unread'), FER = await endUnread(HDendAny, 'end-unread-red');
            ok(FE.failed === 'EIO' && FE.held === 2 && FE.head === '1,1,1,0,0' && FE.whole && allOnce(FE) && FER.failed === null && FER.head === '1,2,2,1,1' && FER.seen.join() === '1,2,2,1,1,1',
              `B-54e3 r15103 (1): a head whose end cannot be read at a life's first trim fails the keep by its code — nothing appended, the cuts held, every record once in the whole read (${JSON.stringify(FE)}); RED (any failure is no head): the overlap on disk twice (${JSON.stringify(FER)})`, JSON.stringify({ FE, FER }));

            // 主开发 r15103 (2): A TORN LAST LINE AND THE WHOLE READ BEFORE THE FIRST TRIM — a hub killed inside an append: half a record at the head's
            // end, or a whole one that lacks only its line break. The seam is asked of whole lines alone, by the read and by the trim: every
            // record once in the read, and in the head after the first trim. REDS (the restart seam's form): the end asked as read, its torn line
            // with it — AT nought, the overlap twice; asked of what ends in a line break alone — the place found one record short, the compare
            // with the whole overlap ((A)) then says no: AT nought, the overlap twice in the head
            const HDtornRead = require(mcA('b54e3-r15103-torn', REPO).write('src/server/journal-head.js', anchA(hdSrc, "if (l && parses(l)) w += l + '\\n';", "if (l) w += l + '\\n';   // B-54e3 RED: the end as read, its torn line with it", 'b54e3-r15103-torn'), 'b54e3-r15103-torn'));
            const HDbareEnd = require(mcA('b54e3-r15103-bare', REPO).write('src/server/journal-head.js', anchA(hdSrc, 'of recordLinesOf(end.text).split(', "of recordLinesOf(end.text.slice(0, end.text.lastIndexOf('\\n') + 1)).split(", 'b54e3-r15103-bare'), 'b54e3-r15103-bare'));
            const tornRead = async (M, tag, end) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), s = { backend: 'opencode', mode: 'chat', buffer: R(2) + R(3) + R(4) + R(5) };
              fs.writeFileSync(file, R(1) + R(2) + end);
              const r = readerOf(ACPM, M, s, sid, dir); await r.rawAsync(); const before = seenOf(r, 5);
              M.keepCut(s, sid, R(2) + R(3) + R(4), { buffersDir: dir, writer: syncWriter() }); s.buffer = R(5); await s._headChain;
              const lines = fs.readFileSync(file, 'utf8').split('\n');
              return { ...before, head: [1, 2, 3, 4].map((k) => lines.filter((l) => l === R(k).trimEnd()).length).join() };
            };
            const HALF = R(3).slice(0, 60), BARE = R(3).trimEnd();
            const FT = { half: await tornRead(HD, 'torn-half', HALF), bare: await tornRead(HD, 'torn-bare', BARE) };
            const FTR = { half: await tornRead(HDtornRead, 'torn-half-red', HALF), bare: await tornRead(HDbareEnd, 'torn-bare-red', BARE) };
            ok([FT.half, FT.bare].every((x) => allOnce(x) && x.head === '1,1,1,1') && FTR.half.seen.join() === '1,2,1,1,1' && FTR.half.said === null && FTR.bare.head === '1,2,2,1',
              `B-54e3 r15103 (2): a head that ends in a torn line meets the seeded ring at its whole lines — every record once in the read before any trim and in the head after it (${JSON.stringify(FT)}); RED (the pages as read; the trim's end cut at the last line break): the overlap twice (${JSON.stringify(FTR)})`, JSON.stringify({ FT, FTR }));
          }

          // ROUND 354 (主开发 r14518), THE KEPT HEAD's FOLLOWS — each leg with its red control by construction
          const recs = (got) => got.parts.join('') + got.ring;
          const later = (log = {}) => { const W = { lands: [], dirty(file, o) { const p = o.produce(); if (!p || !p.append) return; const land = new Promise((res) => setImmediate(() => setImmediate(() => setImmediate(() => { fs.appendFileSync(file, p.append); o.onWritten(true, null); res(true); })))); W.lands.push(land); }, durable: () => Promise.all(W.lands).then(() => true), forget(f) { log.forgot = f; } }; return W; };
          // M1: A TRIM DURING A WHOLE READ — the cut count moves at the cut, the read sees it in the check's turn and reads the head again:
          // every record once. RED: the re-check removed (the cut lands after the head was read and has left the ring: in neither part)
          const midTrim = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-m1-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            // a writer whose second append lands only when released (after the first read of the head is long done)
            let release = null; const gate = new Promise((r) => { release = r; }), lands = [];
            const W = { dirty(file, o) { const p = o.produce(); if (!p || !p.append) return; const first = !lands.length; const land = (first ? Promise.resolve() : gate).then(() => { fs.appendFileSync(file, p.append); o.onWritten(true, null); return true; }); lands.push(land); }, durable: () => Promise.all(lands).then(() => true), forget() { } };
            M.keepCut(s, sid, [1, 2, 3].map((k) => R(k)).join(''), { buffersDir: dir, writer: W }); await s._headChain; await W.durable();
            s.buffer = [4, 5, 6, 7].map((k) => R(k)).join('');
            const reading = M.wholeText(s, sid, { buffersDir: dir });
            setImmediate(() => setImmediate(() => { M.keepCut(s, sid, R(4) + R(5), { buffersDir: dir, writer: W }); s.buffer = R(6) + R(7); }));   // a trim fired while the head is read (after the count was taken)
            setTimeout(() => release(), 300);
            let got = null; try { got = await reading; } catch (e) { got = { parts: [], ring: '', err: e && e.code }; }
            const t = recs(got);
            return { counts: [1, 2, 3, 4, 5, 6, 7].map((k) => countOf(t, k)), err: got.err || null };
          };
          const HDnoCheck = require(mcA('b54e3-m1', REPO).write('src/server/journal-head.js', anchA(noPend(hdSrc, 'b54e3-m1-pend'), "      if (((session && session._headCuts) || 0) !== cuts0) return null;   // rounds 354 M1, 371 MUST 1: a cut came while the chain, the landing, the pages or the line were awaited: the round again\n", '', 'b54e3-m1'), 'b54e3-m1'));
          const T1 = await midTrim(HD, 'm1'), T1R = await midTrim(HDnoCheck, 'm1-red');
          ok(T1.counts.every((n) => n === 1) && T1R.counts.some((n) => n === 0),
            `B-54e3 ROUND 354 M1: a trim during a whole read — every record once (${JSON.stringify(T1)}); RED (the re-check removed): the cut is in neither part (${JSON.stringify(T1R)})`, JSON.stringify({ T1, T1R }));

          // M2: THE REBUILD's TURN folds what the stream wrote after the whole read's snapshot — a record written between rawAsync and the
          // rebuild's raw(), and one more with a trim between. RED: the fold removed (the records go to the manager the rebuild throws away)
          const acSrc2 = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPnoFold = require(mcA('b54e3-m2', REPO).write('src/acp-message-manager.js', anchA(acSrc2, '  raw() { this._ensureParsed(); const m = this._foldMark; if (m && m.live) this._foldTail();', '  raw() { this._ensureParsed(); const m = this._foldMark; if (false) this._foldTail(); /* B-54e3 RED: no fold */', 'b54e3-m2'), 'b54e3-m2'));
          const fold = async (M, tag, { trim }) => {
            const dir = dirOf(tag), sid = `sess-m2-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(1) + R(2) };
            const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => HD.wholeText(s, sid, { buffersDir: dir }) });
            await r.rawAsync();
            s.buffer += R(3);   // the stream writes while the attach waits
            if (trim) { HD.keepCut(s, sid, R(1) + R(2), { buffersDir: dir, writer: syncWriter() }); s.buffer = s.buffer.slice((R(1) + R(2)).length); }
            const t = JSON.stringify(r.raw());
            return { one: t.includes('record 1'), three: t.includes('record 3'), notLoaded: r.notLoaded || null };
          };
          const F2 = await fold(ACPM, 'm2', { trim: false }), F2t = await fold(ACPM, 'm2-trim', { trim: true }), F2R = await fold(ACPnoFold, 'm2-red', { trim: false });
          ok(F2.one && F2.three && !F2.notLoaded && F2t.one && F2t.three && !F2t.notLoaded && F2R.one && !F2R.three,
            `B-54e3 ROUND 354 M2: the rebuild's raw() folds what the stream wrote after the snapshot (${JSON.stringify(F2)}; a trim between — the cuts kept for the read: ${JSON.stringify(F2t)}); RED (no fold): the record is lost (${JSON.stringify(F2R)})`, JSON.stringify({ F2, F2t, F2R }));

          // M3: A PERSON's WORDS NEVER COME BACK ON DISK AFTER THE END — the end door between the first step's read and its push; an append in
          // flight at the end (its landing removes both names). RED: an ended keep pushes, produces and leaves its landing's file — it stands
          const ended = async (M, tag, steps) => {
            const dir = dirOf(tag), sid = `sess-m3-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            let step = null; s._headChain = new Promise((r) => { step = r; });   // the cut's first step held until the door's own removal has ended
            M.keepCut(s, sid, R(1), { buffersDir: dir, writer: syncWriter() });
            const door = await endDoor(M, dir, sid);   // the end door, before that step's push
            step(); await s._headChain; await turns(3);
            const s2 = { backend: 'opencode', mode: 'chat', buffer: '' }, sid2 = `sess-m3b-${tag}`, W2 = later();
            M.keepCut(s2, sid2, R(1), { buffersDir: dir, writer: W2 }); await s2._headChain;   // its append in flight
            M.forgetFile(path.join(dir, `${sid2}.head`)); WF.removeWrapperFiles(dir, sid2);
            await W2.durable(); await headsGone(dir, sid2, steps);
            return { door, first: fs.existsSync(path.join(dir, `${sid}.head`)), inFlight: fs.existsSync(path.join(dir, `${sid2}.head`)) };
          };
          const HDnoGuard = require(mcA('b54e3-m3', REPO).write('src/server/journal-head.js', anchA(anchA(anchA(hdSrc, '      if (!text || K.ended || KEEPS.get(file) !== K) return;   // M3: a keep the end door forgot asks nothing again\n', '      if (!text) return;   // B-54e3 RED: no guard\n', 'b54e3-m3'), '    if (K.ended) { removeBoth(file); return; }', '    if (K.ended) { /* B-54e3 RED: no removal */ }', 'b54e3-m3b'), '  const produce = () => { if (!q.length || K.ended) return null;', '  const produce = () => { if (!q.length) return null; /* B-54e3 RED: an ended keep produces */', 'b54e3-m3c'), 'b54e3-m3'));
          const E3 = await ended(HD, 'm3'), E3R = await ended(HDnoGuard, 'm3-red', 20);   // the red: nothing is left that would remove its file
          ok(E3.door && !E3.first && !E3.inFlight && E3R.door && E3R.first,
            `B-54e3 ROUND 354 M3: after the end door nothing of the conversation is on disk — a first step's push refused, an append in flight removed at its landing (${JSON.stringify(E3)}); RED (an ended keep pushes and produces, no removal): the file stands (${JSON.stringify(E3R)})`, JSON.stringify({ E3, E3R }));

          // M4: A FAILED KEEP HOLDS ITS CUTS IN MEMORY — the whole read returns the head, the held cuts, then the ring. RED: the held cuts dropped
          const heldOf = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-m4-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            M.keepCut(s, sid, R(1), { buffersDir: dir, writer: syncWriter() }); await s._headChain;
            const failing = { dirty(file, o) { o.produce(); o.onWritten(false, Object.assign(new Error('no space'), { code: 'ENOSPC' })); }, durable: async () => true, forget() { } };
            s._headKeep = null; M.keepCut(s, sid, R(2), { buffersDir: dir, writer: failing, log: () => { } }); await s._headChain;
            M.keepCut(s, sid, R(3), { buffersDir: dir, writer: failing, log: () => { } }); await s._headChain;
            s.buffer = R(4);
            const t = recs(await M.wholeText(s, sid, { buffersDir: dir }));
            return { counts: [1, 2, 3, 4].map((k) => countOf(t, k)), failed: s._headFailed || null };
          };
          const HDdrop = require(mcA('b54e3-m4', REPO).write('src/server/journal-head.js', anchA(anchA(hdSrc, '  session._headHeld = K ? K.unwritten(fromFlight) : [];\n', '  session._headHeld = [];   // B-54e3 RED: dropped\n', 'b54e3-m4'), '  H.push(text);\n', '  /* B-54e3 RED: not held */\n', 'b54e3-m4b'), 'b54e3-m4'));
          const H4 = await heldOf(HD, 'm4'), H4R = await heldOf(HDdrop, 'm4-red');
          ok(H4.failed === 'ENOSPC' && H4.counts.every((n) => n === 1) && H4R.counts[1] === 0 && H4R.counts[2] === 0,
            `B-54e3 ROUND 354 M4: a failed keep holds its cuts in memory and the whole read joins them (${JSON.stringify(H4)}); RED (dropped): the cuts are gone (${JSON.stringify(H4R)})`, JSON.stringify({ H4, H4R }));

          // M5 (b) (c): the whole read runs in THE ONE RING LINE; the head comes back in PAGES of whole lines (never one string of it). S1: a
          // head past its read bound holds the session whole (a small-bound copy). RED: the bound's word removed — it reads its ring alone
          const smallSrc = anchA(anchA(hdSrc, 'const READ_MAX = 32 * 1024 * 1024;', 'const READ_MAX = 4096;   // a test-sized bound', 'b54e3-s1-bound'), 'const PAGE = 1024 * 1024;', 'const PAGE = 1024;   // a test-sized page', 'b54e3-s1-page');
          const HDsmall = require(mcA('b54e3-s1', REPO).write('src/server/journal-head.js', smallSrc, 'b54e3-s1'));
          const HDsmallR = require(mcA('b54e3-s1r', REPO).write('src/server/journal-head.js', anchA(smallSrc, '      if (max >= READ_MAX && size > left && session && !session._headPassed) session._headPassed = true;', '      /* B-54e3 RED: no bound word */', 'b54e3-s1r'), 'b54e3-s1r'));
          const bound = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s1-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(99) };
            fs.writeFileSync(path.join(dir, `${sid}.head`), Array.from({ length: 60 }, (_, k) => R(k)).join(''));
            if (s._headChain) await s._headChain; if (s._headKeep) await s._headKeep.landed();   // round 373 (a): the caller's own waits — readHead waits for nothing
            const pages = await M.readHead(s, sid, { buffersDir: dir }), store = HREG.get('opencode').store;
            return { pages: pages.length, whole: pages.every((p) => p.endsWith('\n')), held: M.onlyHere(store, s), ring: M.ringReadable(store, s) };
          };
          const B1 = await bound(HDsmall, 's1'), B1R = await bound(HDsmallR, 's1-red');
          const M5 = { line: /async function wholeText\([^)]*\) \{[\s\S]{0,3200}const got = await RING\.inLine\(async \(\) => \{/.test(hdSrc), pages: B1.pages > 1 && B1.whole };
          ok(M5.line && M5.pages && B1.held === true && B1.ring === false && B1R.ring === true,
            `B-54e3 ROUND 354 M5 (b) (c) + S1: the whole read in the one ring line, the head in pages of whole lines (${JSON.stringify(M5)}); past its read bound the session is held whole (${JSON.stringify(B1)}); RED (no bound word): it reads its ring alone (${JSON.stringify(B1R)})`, JSON.stringify({ M5, B1, B1R }));

          // S2: A TORN LAST LINE (a hub killed during an append) — the next life's first append starts on a fresh line. RED: no fresh line
          const torn = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s2-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1) + R(2).slice(0, 30));
            M.keepCut(s, sid, R(3), { buffersDir: dir, writer: syncWriter() }); await s._headChain;
            return { three: fs.readFileSync(path.join(dir, `${sid}.head`), 'utf8').split('\n').filter((l) => l === R(3).trimEnd()).length };   // a WHOLE line
          };
          const HDnoTorn = require(mcA('b54e3-s2', REPO).write('src/server/journal-head.js', anchA(hdSrc, "  K.push((session._headFresh ? '\\n' : '') + add); session._headFresh = false;", '  K.push(add);   // B-54e3 RED: no fresh line after a torn end', 'b54e3-s2'), 'b54e3-s2'));   // the restart seam: the torn end's fresh line is applyCut's
          const S2 = await torn(HD, 's2'), S2R = await torn(HDnoTorn, 's2-red');
          ok(S2.three === 1 && S2R.three === 0, `B-54e3 ROUND 354 S2: after a torn last line the next append starts on a fresh line — the record stands whole (${JSON.stringify(S2)}); RED: glued to the fragment (${JSON.stringify(S2R)})`, JSON.stringify({ S2, S2R }));

          // S4: AN EXISTING FOLDER KEEPS ITS MODE — a head written by the real store writer into a folder that stood at 0755: it lands, the
          // folder stays 0755 (no folder mode is asked)
          {
            const dir = dirOf('s4'); fs.chmodSync(dir, 0o755);
            const s = { backend: 'opencode', mode: 'chat', buffer: '' };
            HD.keepCut(s, 'sess-s4', R(1), { buffersDir: dir }); await s._headChain;
            const landed = s._headKeep ? await s._headKeep.landed() : false;
            const S4 = { landed, file: fs.existsSync(path.join(dir, 'sess-s4.head')), folder: (fs.statSync(dir).mode & 0o777).toString(8), asked: !/dirMode/.test(hdSrc.split('const opts = {')[1].split('\n')[0]) };
            ok(S4.landed === true && S4.file && S4.folder === '755' && S4.asked, `B-54e3 ROUND 354 S4: an existing folder keeps its own mode — the head lands, the folder stays 0755, no folder mode asked (${JSON.stringify(S4)})`, JSON.stringify(S4));
          }

          // S5: A SYNCHRONOUS raw() BEFORE THE WHOLE READ RESOLVES — the whole answer wins. RED: edcbc1bcd's form (the first answer kept)
          const syncFirst = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s5-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(2) };
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1));
            const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => HD.wholeText(s, sid, { buffersDir: dir }) });
            const p = r.rawAsync(); r.raw(); await p;
            return { one: JSON.stringify(r.raw()).includes('record 1') };
          };
          const ACPfirst = require(mcA('b54e3-s5', REPO).write('src/acp-message-manager.js', anchA(acSrc2, '      return (this._all = run.records);\n    } catch (e) {', '      return (this._all = this._all || run.records);   // B-54e3 RED: the first answer kept\n    } catch (e) {', 'b54e3-s5'), 'b54e3-s5'));
          const S5 = await syncFirst(ACPM, 's5'), S5R = await syncFirst(ACPfirst, 's5-red');
          ok(S5.one && !S5R.one, `B-54e3 ROUND 354 S5: a synchronous raw() before the whole read resolves — the whole answer wins (${JSON.stringify(S5)}); RED (the first answer kept): the head is lost (${JSON.stringify(S5R)})`, JSON.stringify({ S5, S5R }));

          // ROUND 360 (主开发 r14595), THE FOLLOW's FOLLOW — each leg with its red control by construction
          const acSrc3 = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          // A: AN ABANDONED WHOLE READ — resolved, raw() never called, then five trims: the cuts kept for it stay within the ring's bound and its
          // count comes back at its give-back (a test-sized bound here); a later attach folds right. RED: the bound and the give-back removed —
          // the list grows by every cut
          const ACPgive = require(mcA('b54e3-a', REPO).write('src/acp-message-manager.js', anchA(acSrc3, 'const FOLD_GIVE_BACK_MS = 5 * 60 * 1000;', 'const FOLD_GIVE_BACK_MS = 20;   // a test-sized bound', 'b54e3-a'), 'b54e3-a'));
          const ACPnoGive = require(mcA('b54e3-ar', REPO).write('src/acp-message-manager.js', anchA(acSrc3, '      this._foldTimer = setTimeout(foldGiveBack, FOLD_GIVE_BACK_MS, s, mark);', '      /* B-54e3 RED: no give-back */', 'b54e3-ar'), 'b54e3-ar'));
          const HDnoBound = require(mcA('b54e3-ar2', REPO).write('src/server/journal-head.js', anchA(hdSrc, '      while (n > RING_BOUND && L.length > 1) n -= L.shift().length;\n', '', 'b54e3-ar2'), 'b54e3-ar2'));
          const abandoned = async (Reader, M, tag) => {
            const dir = dirOf(tag), sid = `sess-a-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(1) };
            const r = new Reader.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) });
            await r.rawAsync();   // the attach dropped here — no raw()
            const big = 'x'.repeat(380000) + '\n';
            for (let k = 0; k < 5; k++) { M.keepCut(s, sid, big + R(10 + k), { buffersDir: dir, writer: syncWriter() }); await s._headChain; }
            await new Promise((res) => setTimeout(res, 60));
            const kept = (s._cutsWhileRead || []).reduce((n, t) => n + t.length, 0), count = s._wholeReads || 0;
            const r2 = new Reader.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) });
            await r2.rawAsync(); s.buffer += R(99);
            const t = JSON.stringify(r2.raw());
            return { kept, count, later: t.includes('record 99') && !r2.notLoaded };
          };
          // round 371 (4): ONE RED FOR EACH ALONE — the bound removed with the give-back kept (the real five minutes, pending here: every cut
          // comes while the read is counted), and the give-back removed with the bound kept
          const A1 = await abandoned(ACPgive, HD, 'a'), AB = await abandoned(ACPM, HD, 'a-bound');
          const ABR = await abandoned(ACPM, HDnoBound, 'a-bound-red'), AGR = await abandoned(ACPnoGive, HD, 'a-give-red');
          ok(A1.kept <= HD.RING_BOUND && A1.count === 0 && A1.later && AB.kept <= HD.RING_BOUND && AB.later && ABR.kept > HD.RING_BOUND && AGR.count > 0 && AGR.kept <= HD.RING_BOUND,
            `B-54e3 ROUND 360 A: a whole read abandoned before its rebuild — the cuts kept for it stay within the ring's bound and its count comes back (${JSON.stringify(A1)}); the bound alone, the give-back pending (${JSON.stringify(AB)}); RED (no bound, the give-back kept): the list grows by every cut (${JSON.stringify(ABR)}); RED (no give-back, the bound kept): the count never comes back (${JSON.stringify(AGR)})`, JSON.stringify({ A1, AB, ABR, AGR }));

          // B: THE READ FROM AT (the restart seam r14919; was round 360 B's seam on the trailing pages) — a head of several pages (a test-sized
          // page) and a seeded ring that overlaps its last 500 000 characters: the identity finds the head's end in the ring and the read
          // joins the ring from AT — every record once, no page searched. RED: the ring joined whole (AT ignored at the read) — the overlap drawn twice
          const pageSrc = anchA(hdSrc, 'const PAGE = 1024 * 1024;', 'const PAGE = 65536;   // a test-sized page', 'b54e3-b');
          const HDpage = require(mcA('b54e3-b', REPO).write('src/server/journal-head.js', pageSrc, 'b54e3-b'));
          const HDpageR = require(mcA('b54e3-br', REPO).write('src/server/journal-head.js', anchA(pageSrc, '      let at = (session && session._headAt) || 0; const past = [];\n', '      let at = 0; const past = [];   // B-54e3 RED: the ring whole, AT ignored\n', 'b54e3-br'), 'b54e3-br'));
          const longSeam = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-b-${tag}`;
            const recsAll = Array.from({ length: 6000 }, (_, k) => R(k, `seam record ${k} ` + 'q'.repeat(150)));
            const head = recsAll.join(''); fs.writeFileSync(path.join(dir, `${sid}.head`), head);
            let from = recsAll.length, size = 0; while (size < 500000) { from--; size += recsAll[from].length; }
            const s = { backend: 'opencode', mode: 'chat', buffer: recsAll.slice(from).join('') + R(7000, 'after the head') };   // a restart's seeded ring: overlaps the head's last 500 000 characters
            const got = await M.wholeText(s, sid, { buffersDir: dir }), t = got.parts.join('') + got.ring;
            const cnt = (i) => t.split(recsAll[i]).length - 1;
            return { last: cnt(recsAll.length - 1) === 1, firstOverlap: cnt(from) === 1, after: t.includes('after the head') };
          };
          const B2 = await longSeam(HDpage, 'b'), B2R = await longSeam(HDpageR, 'b-red');
          ok(B2.last && B2.firstOverlap && B2.after && !B2R.last,
            `B-54e3 THE RESTART SEAM (B): a head of several pages and a seeded ring overlapping its last 500 000 characters — every record once, the ring joined from AT (${JSON.stringify(B2)}); RED (the ring whole, AT ignored): the overlap drawn twice (${JSON.stringify(B2R)})`, JSON.stringify({ B2, B2R }));

          // s1: NO WAIT FOR A DISK INSIDE THE ONE LINE — a session's landing held open: another session's ring read answers meanwhile. RED: the
          // waits inside the line (the other read stands behind the stuck disk)
          const s1Src = anchA(anchA(anchA(hdSrc, '    try { if (session && session._headChain) await session._headChain; } catch { }\n    // AT left open', '    // AT left open', 'b54e3-s1w'),
            '    try { if (session && session._headKeep) landed = (await session._headKeep.landed()) !== false; } catch { landed = false; }\n', '', 'b54e3-s1w3'),
            '    const got = await RING.inLine(async () => {\n', '    const got = await RING.inLine(async () => {\n      try { if (session && session._headChain) await session._headChain; } catch { } try { if (session && session._headKeep) await session._headKeep.landed(); } catch { }   // B-54e3 RED: the waits inside the line\n', 'b54e3-s1w2');
          const HDinLine = require(mcA('b54e3-s1w', REPO).write('src/server/journal-head.js', s1Src, 'b54e3-s1w'));
          const stuck = async (M, tag, bound = 10000) => {
            const dir = dirOf(tag), sid = `sess-s1w-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(2) };
            let release = null, asked = false; const gate = new Promise((r) => { release = r; });
            const W = { dirty(file, o) { const p = o.produce(); if (p && p.append) gate.then(() => { fs.appendFileSync(file, p.append); o.onWritten(true, null); }); }, durable: () => { asked = true; return gate.then(() => true); }, forget() { } };
            M.keepCut(s, sid, R(1), { buffersDir: dir, writer: W }); await s._headChain;
            const reading = M.wholeText(s, sid, { buffersDir: dir });
            await untilMs(() => asked, 1000);   // the read stands at the landing (the RED reads the head's pages before the line it waits in, r15075 (b))
            const other = new ACPM.AcpSessionMessages({ backend: 'antigravity', mode: 'chat', buffer: R(5) }, 'other-ring', { ringOnly: true });
            const answered = await answersIn(other.rawAsync(), bound);
            release(); await reading;
            return { asked, answered };
          };
          const W1 = await stuck(HD, 's1w'), W1R = await stuck(HDinLine, 's1w-red', 400);
          ok(W1.asked && W1.answered && W1R.asked && !W1R.answered, `B-54e3 ROUND 360 s1: a session's landing held open — another session's ring read answers meanwhile (${JSON.stringify(W1)}); RED (the waits inside the one line): it stands behind the stuck disk (${JSON.stringify(W1R)})`, JSON.stringify({ W1, W1R }));
          // r15075 (b): …nor THE HEAD's OWN READ — its file held at the open (a slow data disk): another session's ring read answers meanwhile,
          // and the whole read is whole once the disk answers. RED: the pages read inside the line (the place they had)
          const HDpagesIn = require(mcA('b54e3-r15075-b', REPO).write('src/server/journal-head.js', anchA(anchA(hdSrc, '    const pages = await readHead(session, sid, { buffersDir });\n', '', 'b54e3-r15075-b1'),
            '      // THE CHECK\'s TURN — no await since the count was read again\n', '      const pages = await readHead(session, sid, { buffersDir });   // B-54e3 RED: the pages read inside the line\n', 'b54e3-r15075-b2'), 'b54e3-r15075-b'));
          const slowHead = async (M, tag, bound = 10000) => {
            const dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), s = { backend: 'opencode', mode: 'chat', buffer: R(2) };
            fs.writeFileSync(file, R(1));
            M.noteLife(s, sid, { buffersDir: dir, log: () => { } }); await s._headChain;   // the restart seam: this life's identity answered first (as at its attach) — the open held below is the whole read's own
            let release = null, asked = false; const gate = new Promise((r) => { release = r; }), was = fs.promises.open;
            fs.promises.open = (f, ...a) => (f === file ? (asked = true, gate.then(() => was.call(fs.promises, f, ...a))) : was.call(fs.promises, f, ...a));
            let answered = null, got = null;
            try {
              const reading = M.wholeText(s, sid, { buffersDir: dir });
              await untilMs(() => asked, 1000);   // the head's read stands at the disk
              const other = new ACPM.AcpSessionMessages({ backend: 'antigravity', mode: 'chat', buffer: R(5) }, 'other-ring-b', { ringOnly: true });
              answered = await answersIn(other.rawAsync(), bound);
              release(); got = await reading;
            } finally { release(); fs.promises.open = was; }
            return { asked, answered, whole: recs(got) === R(1) + R(2) };
          };
          const WB = await slowHead(HD, 'slow-head'), WBR = await slowHead(HDpagesIn, 'slow-head-red', 400);
          ok(WB.asked && WB.answered && WB.whole && WBR.asked && !WBR.answered && WBR.whole, `B-54e3 r15075 (b): the head's own read held at the disk — another session's ring read answers meanwhile, the whole read whole after it (${JSON.stringify(WB)}); RED (the pages read inside the one line): it stands behind that disk (${JSON.stringify(WBR)})`, JSON.stringify({ WB, WBR }));

          // s2: A KEEP THAT FAILS WHILE A BATCH IS IN FLIGHT — that batch lands on disk and is not held too: every record once. RED: the queue
          // taken whole (the in-flight batch on disk AND held)
          const HDtwice = require(mcA('b54e3-s2f', REPO).write('src/server/journal-head.js', anchA(hdSrc, '  session._headHeld = K ? K.unwritten(fromFlight) : [];', '  session._headHeld = K ? K.unwritten(true) : [];   // B-54e3 RED: the batch in flight taken too', 'b54e3-s2f'), 'b54e3-s2f'));
          const inFlightFail = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s2f-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            let release = null, calls = 0; const gate = new Promise((r) => { release = r; });
            const W = { dirty(file, o) { calls++; if (calls === 1) { const p = o.produce(); gate.then(() => { fs.appendFileSync(file, p.append); o.onWritten(true, null); }); return; } throw Object.assign(new Error('a refused folder'), { code: 'EFOLDER' }); }, durable: () => gate.then(() => true), forget() { } };
            M.keepCut(s, sid, R(1), { buffersDir: dir, writer: W, log: () => { } }); await s._headChain;   // its batch in flight
            M.keepCut(s, sid, R(2), { buffersDir: dir, writer: W, log: () => { } }); await s._headChain;   // the keep fails here
            release(); await gate; await turns(2);
            s.buffer = R(3);
            const t = recs(await M.wholeText(s, sid, { buffersDir: dir }));
            return { counts: [1, 2, 3].map((k) => countOf(t, k)), failed: s._headFailed || null };
          };
          const F2s = await inFlightFail(HD, 's2f'), F2sR = await inFlightFail(HDtwice, 's2f-red');
          ok(F2s.failed === 'EFOLDER' && F2s.counts.every((n) => n === 1) && F2sR.counts[0] === 2,
            `B-54e3 ROUND 360 s2: a keep that fails while a batch is in flight — the batch lands, held only what never left (${JSON.stringify(F2s)}); RED (the queue taken whole): the batch drawn twice (${JSON.stringify(F2sR)})`, JSON.stringify({ F2s, F2sR }));

          // s3: A STATUS ASK FIRST memoes nothing — a later whole read on that reader reads the head. RED: the status answer memoed
          const ACPmemo = require(mcA('b54e3-s3m', REPO).write('src/acp-message-manager.js', anchA(acSrc3, "(o && o.statusOnly ? Promise.resolve(null) : (this._rawAsync = this._rawAsync || this._wholeAsync(wholeRead, o)))", "(this._rawAsync = this._rawAsync || (o && o.statusOnly ? Promise.resolve(this._all = parseAcpBufferRecords(this._session?.buffer || '')) : this._wholeAsync(wholeRead, o)))   /* B-54e3 RED: memoed */", 'b54e3-s3m'), 'b54e3-s3m'));
          const statusFirst = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s3m-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(2) };
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1));
            const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => HD.wholeText(s, sid, { buffersDir: dir }) });
            await r.rawAsync({ statusOnly: true }); await r.rawAsync();
            return { head: JSON.stringify(r.raw()).includes('record 1') };
          };
          const S3m = await statusFirst(ACPM, 's3m'), S3mR = await statusFirst(ACPmemo, 's3m-red');
          ok(S3m.head && !S3mR.head, `B-54e3 ROUND 360 s3: a status ask first memoes nothing — the whole read after it reads the head (${JSON.stringify(S3m)}); RED (memoed): the ring alone (${JSON.stringify(S3mR)})`, JSON.stringify({ S3m, S3mR }));

          // s4 (the restart seam; round 395 R2 — the coordinator's ruling (4) was too strict here): AN OVERLAP AND A TORN LAST LINE — the
          // identity matches on the whole lines BEFORE the torn part (said by the session's id) and the next append starts on a fresh line:
          // every record whole and ONCE. RED: the base's form (a torn end gives AT nought) — the overlap appended again
          const HDfrag = require(mcA('b54e3-s4f', REPO).write('src/server/journal-head.js', anchA(hdSrc, '  if (end.torn) session._headFresh = true;   // R2: the next append starts on a fresh line\n', "  if (end.torn) { session._headFresh = true; say('its kept head ends on a torn line'); return; }   // B-54e3 RED: the base's form, AT nought at a torn end\n", 'b54e3-s4f'), 'b54e3-s4f'));
          const tornSeam = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-s4f-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' }, said = [];
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1) + R(2) + R(3).slice(0, 30));
            M.keepCut(s, sid, R(2) + R(3) + R(4), { buffersDir: dir, writer: syncWriter(), log: (l) => said.push(l) }); await s._headChain;
            const lines = fs.readFileSync(path.join(dir, `${sid}.head`), 'utf8').split('\n');
            return { three: lines.filter((l) => l === R(3).trimEnd()).length, two: lines.filter((l) => l === R(2).trimEnd()).length, four: lines.filter((l) => l === R(4).trimEnd()).length, said: said.some((l) => l.includes(sid) && /ends on a torn line/.test(l)) };
          };
          const T4 = await tornSeam(HD, 's4f'), T4R = await tornSeam(HDfrag, 's4f-red');
          ok(T4.three === 1 && T4.two === 1 && T4.four === 1 && T4.said && T4R.two === 2 && T4R.three === 1, `B-54e3 THE RESTART SEAM s4 (round 395 R2): an overlap and a torn last line — matched on the whole lines before it (said), the next append on a fresh line: every record whole and once (${JSON.stringify(T4)}); RED (the base's form, AT nought at a torn end): the overlap appended again (${JSON.stringify(T4R)})`, JSON.stringify({ T4, T4R }));

          // s5: M1's TWINS — the first trim of a hub life mid-read, and a rotation mid-read (the writer moves the live file to .1 at the cut's
          // landing): every record once. RED: the re-check removed. M5 (a): a status ask and a loaded session read no head. RED: no loaded guard
          const twin = async (M, tag, { rotate }) => {
            const dir = dirOf(tag), sid = `sess-tw-${tag}`, file = path.join(dir, `${sid}.head`), s = { backend: 'opencode', mode: 'chat', buffer: '' };
            fs.writeFileSync(file, R(1) + R(2));   // a head from an earlier life; this life has cut nothing yet
            s.buffer = R(2) + R(3) + R(4) + R(5);   // the seeded ring overlaps its end
            let release = null; const gate = new Promise((r) => { release = r; });
            const W = { dirty(f, o) { const p = o.produce(); if (p && p.append) gate.then(() => { if (rotate) fs.renameSync(f, f + '.1'); fs.appendFileSync(f, p.append); o.onWritten(true, null); }); }, durable: () => gate.then(() => true), forget() { } };
            M.noteLife(s, sid, { buffersDir: dir, writer: W }); await s._headChain;   // the attach: the life's identity answered before the read (else the trim comes while the read still waits for it, and no trim is mid-read)
            const reading = M.wholeText(s, sid, { buffersDir: dir });
            setImmediate(() => setImmediate(() => { M.keepCut(s, sid, R(2) + R(3), { buffersDir: dir, writer: W }); s.buffer = R(4) + R(5); }));   // the life's FIRST trim, mid-read
            setTimeout(() => release(), 300);
            let got = null; try { got = await reading; } catch (e) { got = { parts: [], ring: '' }; }
            const t = recs(got);
            return { counts: [1, 2, 3, 4, 5].map((k) => countOf(t, k)) };
          };
          const TW1 = await twin(HD, 'tw1', { rotate: false }), TW2 = await twin(HD, 'tw2', { rotate: true }), TWR = await twin(HDnoCheck, 'tw-red', { rotate: false });
          const spy = { n: 0 }, sNoHead = { backend: 'opencode', mode: 'chat', buffer: R(1), _historyLoaded: true };
          const words = HD.readerWords(HREG.get('opencode').store, sNoHead, 'sess-loaded', {});
          const rS = new ACPM.AcpSessionMessages({ backend: 'opencode', mode: 'chat', buffer: R(1) }, 'sess-status', { wholeRead: () => { spy.n++; return Promise.resolve({ parts: [], ring: '', snapshot: '' }); } });
          await rS.rawAsync({ statusOnly: true });
          const HDnoLoaded = require(mcA('b54e3-m5a', REPO).write('src/server/journal-head.js', anchA(hdSrc, " || session._historyLoaded === true) return {};", ') return {};   // B-54e3 RED: no loaded guard', 'b54e3-m5a'), 'b54e3-m5a'));
          const wordsR = HDnoLoaded.readerWords(HREG.get('opencode').store, sNoHead, 'sess-loaded', {});
          ok(TW1.counts.every((n) => n === 1) && TW2.counts.every((n) => n === 1) && TWR.counts.some((n) => n !== 1) && !words.wholeRead && spy.n === 0 && typeof wordsR.wholeRead === 'function',
            `B-54e3 ROUND 360 s5: M1's twins — the first trim of a hub life mid-read (${JSON.stringify(TW1)}) and a rotation mid-read (${JSON.stringify(TW2)}): every record once; RED (no re-check): not (${JSON.stringify(TWR)}); M5 (a): a loaded session gets no head words and a status ask reads no head (${JSON.stringify({ words: Object.keys(words), statusReads: spy.n })}); RED (no loaded guard): the head words given`, JSON.stringify({ TW1, TW2, TWR }));

          // M3's SECOND CAUSE in a red copy of its own: an append in flight at the end — its landing removes both names. RED: that removal alone out
          const HDnoRemove = require(mcA('b54e3-m3r', REPO).write('src/server/journal-head.js', anchA(hdSrc, '    if (K.ended) { removeBoth(file); return; }', '    if (K.ended) { /* B-54e3 RED: no removal */ return; }', 'b54e3-m3r'), 'b54e3-m3r'));
          const flightEnd = async (M, tag, steps) => {
            const dir = dirOf(tag), sid = `sess-m3f-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            let land = null, landed = false;   // the append is handed over at the cut and lands when this leg says: after the door's own removal ended
            const W = { dirty(file, o) { const p = o.produce(); land = () => { fs.appendFileSync(file, p.append); landed = fs.existsSync(file); o.onWritten(true, null); }; }, durable: async () => true, forget() { } };
            M.keepCut(s, sid, R(1), { buffersDir: dir, writer: W }); await s._headChain;
            const door = await endDoor(M, dir, sid);
            land(); await headsGone(dir, sid, steps);
            return { door, landed, stands: fs.existsSync(path.join(dir, `${sid}.head`)) };
          };
          const MF = await flightEnd(HD, 'm3f'), MFR = await flightEnd(HDnoRemove, 'm3f-red', 20);   // the red: nothing is left that would remove its file
          ok(MF.door && MF.landed && !MF.stands && MFR.door && MFR.landed && MFR.stands, `B-54e3 ROUND 360 s5 (M3's second cause): an append in flight at the end lands and both names go (${JSON.stringify(MF)}); RED (that removal out): the file stands (${JSON.stringify(MFR)})`, JSON.stringify({ MF, MFR }));

          // M5 (d) BY CONSTRUCTION: a generated head at three pages — the read hands back pages of whole lines, none longer than a page and a
          // line, and the whole read's parts are those pages with the ring apart (no string of head and ring)
          {
            const dir = dirOf('m5d'), sid = 'sess-m5d', recsAll = Array.from({ length: 16000 }, (_, k) => R(k, `page record ${k} ` + 'p'.repeat(150)));
            fs.writeFileSync(path.join(dir, `${sid}.head`), recsAll.join(''));
            const s = { backend: 'opencode', mode: 'chat', buffer: R(90000, 'the ring') };   // its head's end not in the ring: AT nought, the ring whole
            const got = await HD.wholeText(s, sid, { buffersDir: dir });
            const longest = Math.max(...got.parts.map((p) => p.length)), lineMax = Math.max(...recsAll.map((r) => r.length));
            const M5d = { pages: got.parts.length, longest, bound: 1024 * 1024 + lineMax, whole: got.parts.every((p) => p.endsWith('\n')), ringApart: got.ring.includes('the ring') && !got.parts.some((p) => p.includes('the ring')) };
            ok(M5d.pages >= 3 && M5d.longest <= M5d.bound && M5d.whole && M5d.ringApart, `B-54e3 ROUND 360 M5 (d) by construction: a head of three pages comes back in pages of whole lines, none past a page and a line, the ring apart (${JSON.stringify(M5d)})`, JSON.stringify(M5d));
          }

          // ROUND 371 (主开发 r14693), THE FOLLOW's FOLLOW — each leg with its red control by construction
          const RINGM = require(path.join(REPO, 'src/ring-read.js'));   // THE one ring line (a copy's own require reaches the same module)
          // MUST 1: A CUT BETWEEN THE OUTSIDE AWAITS AND THE RING LINE — the read's landing has resolved, an earlier ring job holds the one line,
          // and a trim comes then (its append not landed yet): every record once. RED: the count read inside the line (c4eb18e7f's form) —
          // the cut has left the ring, is not on disk when the head is read, and is in no part
          const countInSrc = anchA(anchA(hdSrc, '    const cuts0 = (session && session._headCuts) || 0;\n', '', 'b54e3-r371-1'), "      if (((session && session._headCuts) || 0) !== cuts0) return null;   // rounds 354 M1, 371 MUST 1: a cut came while the chain, the landing, the pages or the line were awaited: the round again\n", '      const cuts0 = (session && session._headCuts) || 0;   // B-54e3 RED: the count read inside the line (c4eb18e7f)\n', 'b54e3-r371-1b');
          const HDcountIn = require(mcA('b54e3-r371-1', REPO).write('src/server/journal-head.js', countInSrc, 'b54e3-r371-1'));
          const gapCut = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-r371-1-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            let release = null; const gate = new Promise((r) => { release = r; }), lands = [];
            const W = { dirty(file, o) { const p = o.produce(); if (!p || !p.append) return; const first = !lands.length; const land = (first ? Promise.resolve() : gate).then(() => { fs.appendFileSync(file, p.append); o.onWritten(true, null); return true; }); lands.push(land); }, durable: () => Promise.all(lands).then(() => true), forget() { } };
            M.keepCut(s, sid, R(1) + R(2) + R(3), { buffersDir: dir, writer: W }); await s._headChain; await W.durable();
            s.buffer = R(4) + R(5) + R(6) + R(7);
            let free = null; const holding = RINGM.inLine(() => new Promise((r) => { free = r; }));   // an earlier ring job holds the line
            await until(() => free !== null);
            // round 373 (c): THE ORDER IS A FACT THE LEG READS — a flag at the ring line's entry (the module's own export, which the read and its
            // copy call through): the read has taken its count, awaited its chain and its landing, and asked for the line BEFORE the trim
            const inLine0 = RINGM.inLine; let entered = false, reading = null;
            RINGM.inLine = (job) => { entered = true; return inLine0(job); };
            try { reading = M.wholeText(s, sid, { buffersDir: dir }); await untilMs(() => entered, 1000); } finally { RINGM.inLine = inLine0; }   // r15075 (b): the pages are read before the line is asked for
            const enteredFirst = entered;
            M.keepCut(s, sid, R(4) + R(5), { buffersDir: dir, writer: W }); s.buffer = R(6) + R(7); await s._headChain;   // the trim in the gap: its append held
            free(); await holding;
            setTimeout(() => release(), 200);
            let got = null; try { got = await reading; } catch (e) { got = { parts: [], ring: '', err: e && e.code }; }
            const t = recs(got);
            return { entered: enteredFirst, counts: [1, 2, 3, 4, 5, 6, 7].map((k) => countOf(t, k)), err: got.err || null };
          };
          const G1 = await gapCut(HD, 'r371-1'), G1R = await gapCut(HDcountIn, 'r371-1-red');
          if (!G1.entered || !G1R.entered) ok(false, `B-54e3 ROUND 371 MUST 1 — NOT FORMED: the read had not asked for the ring line before the trim, so the gap was not made (${JSON.stringify({ G1, G1R })})`, JSON.stringify({ G1, G1R }));
          else ok(G1.counts.every((n) => n === 1) && G1R.counts[3] === 0 && G1R.counts[4] === 0,
            `B-54e3 ROUND 371 MUST 1: a cut between the outside awaits and the ring line — the count read before the awaits moves, the round runs again and waits for that cut: every record once (${JSON.stringify(G1)}); RED (the count read inside the line): the cut is in no part (${JSON.stringify(G1R)})`, JSON.stringify({ G1, G1R }));

          // MUST 2: THE GIVE-BACK HOLDS NO READER — a whole read resolved and abandoned (no raw()), its give-back pending (the real five minutes):
          // the reader, and the history it parsed, is collected; the timer's arguments are the session and a mark of two flags (its count comes
          // back at the bound: leg A above). RED: the timer closing over the reader (c4eb18e7f's form) — the reader stays for the bound
          const acSrc4 = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
          const ACPholds = require(mcA('b54e3-r371-2', REPO).write('src/acp-message-manager.js', anchA(acSrc4, '      this._foldTimer = setTimeout(foldGiveBack, FOLD_GIVE_BACK_MS, s, mark);', '      this._foldTimer = setTimeout(() => { if (this._foldMark === mark) foldGiveBack(s, mark); }, FOLD_GIVE_BACK_MS);   /* B-54e3 RED: the closure holds the reader (c4eb18e7f) */', 'b54e3-r371-2'), 'b54e3-r371-2'));
          // round 373 (b): the collector's fetch GUARDED — where no full collection can be forced the leg is NOT FORMED by name (a red), never a throw
          let gcm = null;
          try { const v8m = require('node:v8'), vmm = require('node:vm'); v8m.setFlagsFromString('--expose-gc'); gcm = vmm.runInNewContext('gc'); } catch { gcm = null; }
          const dropped = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-r371-2-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: R(2) };
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1));
            // a SYNC helper: the reader lives in no frame of this leg — only the WeakRef and the read's promise (it resolves to the list) leave it
            const start = () => { const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => HD.wholeText(s, sid, { buffersDir: dir }) }); return { ref: new WeakRef(r), p: r.rawAsync().then(() => true) }; };
            const { ref, p } = start();
            await p;
            const counted = s._wholeReads || 0;
            for (let i = 0; i < 3; i++) { await new Promise((res) => setTimeout(res, 5)); gcm(); }
            const shape = /setTimeout\(foldGiveBack, FOLD_GIVE_BACK_MS, s, mark\)/.test(acSrc4) && /function foldGiveBack\(s, mark\) \{[^}]*\}/.test(acSrc4) && !/function foldGiveBack\(s, mark\) \{[^}]*this[^}]*\}/.test(acSrc4);
            return { counted, held: ref.deref() !== undefined, shape };
          };
          const D2 = typeof gcm === 'function' ? await dropped(ACPM, 'r371-2') : null, D2R = typeof gcm === 'function' ? await dropped(ACPholds, 'r371-2-red') : null;
          if (!D2 || !D2R) ok(false, 'B-54e3 ROUND 371 MUST 2 — NOT FORMED: no full collection can be forced in this process (the collector was not reached), so the reader\'s reach is not judged', JSON.stringify({ collector: typeof gcm }));
          else ok(D2.counted === 1 && !D2.held && D2.shape && D2R.counted === 1 && D2R.held,
            `B-54e3 ROUND 371 MUST 2: an abandoned whole read's reader is held by nothing while its give-back is pending — the timer's arguments are the session and the mark alone (${JSON.stringify(D2)}); RED (the timer closing over the reader): the reader and its parsed history stay for the bound (${JSON.stringify(D2R)})`, JSON.stringify({ D2, D2R }));

          // (3): A LANDING THAT DOES NOT LAND — the writer answers false at its bound (its append still queued) while the keep stands: the whole
          // read fails by its own code and the reader says «not loaded» (the page's re-ask reads again). RED: the answer thrown away
          // (c4eb18e7f's form) — the head drawn without the queued cut, as whole
          const HDlandIgnored = require(mcA('b54e3-r371-3', REPO).write('src/server/journal-head.js', anchA(hdSrc, '    try { if (session && session._headKeep) landed = (await session._headKeep.landed()) !== false; } catch { landed = false; }\n', '    try { if (session && session._headKeep) await session._headKeep.landed(); } catch { }   // B-54e3 RED: the answer thrown away (c4eb18e7f)\n', 'b54e3-r371-3'), 'b54e3-r371-3'));
          const unlanded = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-r371-3-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            fs.writeFileSync(path.join(dir, `${sid}.head`), R(1));
            const slow = { dirty(file, o) { o.produce(); /* still queued at the bound: it lands after this read */ }, durable: async () => false, forget() { } };
            M.keepCut(s, sid, R(2), { buffersDir: dir, writer: slow, log: () => { } }); await s._headChain;
            s.buffer = R(3);
            const r = new ACPM.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) });
            await r.rawAsync(); const t = JSON.stringify(r.raw());
            return { why: r.notLoadedWhy || null, notLoaded: r.notLoaded || null, two: t.includes('record 2'), failed: s._headFailed || null };
          };
          const U3 = await unlanded(HD, 'r371-3'), U3R = await unlanded(HDlandIgnored, 'r371-3-red');
          ok(U3.why === 'EHEADNOTLANDED' && U3.notLoaded === 'transcript_reader_restarting' && !U3.failed && U3R.why === null && U3R.notLoaded === null && !U3R.two,
            `B-54e3 ROUND 371 (3): a landing that answers false at its bound is never read as landed — the read fails by its own code and the reader says «not loaded» (${JSON.stringify(U3)}); RED (the answer thrown away): the head drawn without the queued cut, as whole (${JSON.stringify(U3R)})`, JSON.stringify({ U3, U3R }));

          // (5): THE IN-FLIGHT BATCH OF A FAILED KEEP within the held list's bound — a batch in flight, the keep failing meanwhile, three cuts held
          // just under a test-sized bound, then the batch fails too: it goes in front and the oldest goes. RED: the batch put in front unbounded
          const big = (k) => R(k, `record ${k} ` + 'p'.repeat(300)), per = big(1).length, QB = Math.floor(per * 3.5);   // four such cuts pass the bound, three do not
          const qSrc = anchA(hdSrc, 'const QUEUE_MAX = 64 * 1024 * 1024;', `const QUEUE_MAX = ${QB};   // a test-sized bound`, 'b54e3-r371-5');
          const HDq = require(mcA('b54e3-r371-5', REPO).write('src/server/journal-head.js', qSrc, 'b54e3-r371-5'));
          const HDqR = require(mcA('b54e3-r371-5r', REPO).write('src/server/journal-head.js', anchA(qSrc, 'session._headHeld = lost.concat(session._headHeld || []); boundHeld(session, sid, log); return; }', 'session._headHeld = lost.concat(session._headHeld || []); return; /* B-54e3 RED: unbounded */ }', 'b54e3-r371-5r'), 'b54e3-r371-5r'));
          const flightBound = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-r371-5-${tag}`, s = { backend: 'opencode', mode: 'chat', buffer: '' };
            let release = null, calls = 0; const gate = new Promise((r) => { release = r; });
            const W = { dirty(file, o) { calls++; if (calls === 1) { o.produce(); gate.then(() => o.onWritten(false, Object.assign(new Error('no space'), { code: 'ENOSPC' }))); return; } throw Object.assign(new Error('a refused folder'), { code: 'EFOLDER' }); }, durable: () => gate.then(() => false), forget() { } };
            for (const k of [1, 2, 3, 4]) { M.keepCut(s, sid, big(k), { buffersDir: dir, writer: W, log: () => { } }); await s._headChain; }   // 1 in flight; the keep fails at 2
            release(); await gate; await turns(2);
            const H = s._headHeld || [], n = H.reduce((m, x) => m + x.length, 0);
            return { held: H.length, chars: n, first: H.length ? (H[0].match(/record (\d+) /) || [])[1] || null : null };
          };
          const F5 = await flightBound(HDq, 'r371-5'), F5R = await flightBound(HDqR, 'r371-5-red');
          ok(F5.chars <= QB && F5.held === 3 && F5.first === '2' && F5R.chars > QB && F5R.first === '1',
            `B-54e3 ROUND 371 (5): the in-flight batch of a failed keep goes in front of the held cuts within their bound — the oldest goes (${JSON.stringify(F5)}); RED (unbounded): the held cuts pass their bound (${JSON.stringify(F5R)})`, JSON.stringify({ F5, F5R }));

          // ── B-54e3 THE RESTART SEAM (主开发 r14919): AT, ONE fact a hub life; the stop's hand AFTER the rank-0 pass. Each hub life is a FRESH
          // copy of the module (its own LIVES), its ring the wrapper's buffer as a restart seeds it; each leg with its red where one exists ──
          const freshHD = (tag, src = hdSrc) => require(mcA('b54e3-rs-' + tag, REPO).write('src/server/journal-head.js', src, 'b54e3-rs-' + tag, { same: src === hdSrc }));   // `same`: a plain copy is asked for on purpose (a module of its own); a red that built nothing still throws
          const recRange = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => R(a + i)).join('');
          const lifeAt = async (M, dir, sid, buffer, { said = null, writer = null, wait = true } = {}) => {
            const s = { backend: 'opencode', mode: 'chat', buffer };
            M.noteLife(s, sid, { buffersDir: dir, writer: writer || syncWriter(), log: (l) => { if (said) said.push(l); } });
            if (wait) await s._headChain;
            return s;
          };
          const headOf = (dir, sid) => { const f = path.join(dir, `${sid}.head`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
          const sizeOf = (dir, sid) => headOf(dir, sid).length;

          // RS0 THE HEAD's END NOT READ AT THE ATTACH (主开发 r15095, the moved seam's own read): one passing error there leaves AT open, said once —
          // a whole read under the same error says «not loaded» by its code, the next one asks again and draws every record once, and so does a
          // cut that comes first; a cut whose own ask fails too fails the keep by its code (主开发 r15103 (1)): nothing appended, the cut held,
          // every record once in the whole read after. With a live file that cannot be read
          // over a rotated copy that can, the copy's end is never taken for the head's. REDS: the attach's failure decides AT for the life —
          // the overlap twice in the read and in the head; the look going on to the rotated copy — the live file's records twice
          {
            const ATTACH_DECIDES = anchA(hdSrc, '    if (!end.failed) { setIdentity(session, sid, end, log); return; }', '    { setIdentity(session, sid, end, log); return; }   // B-54e3 RED: the attach\'s failure decides', 'b54e3-rs-open');
            const LOOKS_ON = anchA(hdSrc, "{ failedRead = (e && e.code) || 'EHEADREAD'; break; }", "{ failedRead = (e && e.code) || 'EHEADREAD'; }", 'b54e3-rs-lookson');
            const badOpen = async (f, job) => { const was = fs.promises.open; fs.promises.open = (p, ...a) => (p === f ? Promise.reject(Object.assign(new Error('a stand-in input-output error'), { code: 'EIO' })) : was.call(fs.promises, p, ...a)); try { return await job(); } finally { fs.promises.open = was; } };
            const nine = (t) => Array.from({ length: 9 }, (_, i) => countOf(t, i + 1)).join('');
            const opened = async (src, tag, { old = false, cutFirst = false, cutFails = false } = {}) => {
              const M = freshHD(tag, src), dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), said = [], at = { buffersDir: dir, writer: syncWriter(), log: (l) => said.push(l) };
              if (old) fs.writeFileSync(`${file}.1`, recRange(1, 2));
              fs.writeFileSync(file, old ? recRange(3, 6) : recRange(1, 6));
              const s = { backend: 'opencode', mode: 'chat', buffer: recRange(old ? 1 : 3, 9) };
              const read = async () => { const r = new ACPM.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: () => M.wholeText(s, sid, { buffersDir: dir }) }); await r.rawAsync(); return { why: r.notLoadedWhy || null, seen: nine(r.raw().map((x) => JSON.stringify(x) + '\n').join('')) }; };
              const cut = async () => { M.keepCut(s, sid, recRange(old ? 1 : 3, 8), at); s.buffer = R(9); await s._headChain; };
              const out = {};
              await badOpen(file, async () => { M.noteLife(s, sid, at); await s._headChain; out.open = s._headAt === undefined; if (cutFails) await cut(); else if (!cutFirst) out.bad = (await read()).why; });
              if (!cutFails) { if (!cutFirst) out.read = await read(); await cut(); }
              out.head = nine((old ? fs.readFileSync(`${file}.1`, 'utf8') : '') + fs.readFileSync(file, 'utf8')); out.after = (await read()).seen;
              out.said = [said.filter((l) => l.includes('could not be read (EIO) — asked again')).length, said.filter((l) => l.includes('could not be read or written (EIO)')).length];
              return out;
            };
            const O = { read: await opened(hdSrc, 'open-read'), cut: await opened(hdSrc, 'open-cut', { cutFirst: true }), fails: await opened(hdSrc, 'open-fails', { cutFails: true }), old: await opened(hdSrc, 'open-old', { old: true }) };
            const OR = { read: await opened(ATTACH_DECIDES, 'open-red-read'), old: await opened(LOOKS_ON, 'open-red-old', { old: true }) };
            const ONES = '111111111', wholeO = (x) => x.open && x.after === ONES && x.head === '111111110' && x.said.join() === '1,0';
            ok(wholeO(O.read) && O.read.bad === 'EIO' && O.read.read.why === null && O.read.read.seen === ONES && wholeO(O.cut) && wholeO(O.old) && O.old.bad === 'EIO' && O.old.read.seen === ONES
              && O.fails.open && O.fails.said.join() === '1,1' && O.fails.head === '111111000' && O.fails.after === ONES
              && !OR.read.open && OR.read.read.seen === '112222111' && OR.read.head === '112222110' && !OR.old.open && OR.old.read.seen === '222222111',
              `B-54e3 RS0: the head's end not read at the attach leaves AT open, said once — asked again by the next whole read or cut, every record once; a cut whose own ask fails fails the keep by its code and is held (${JSON.stringify(O)}); RED (the attach's failure decides; the look goes on to the rotated copy): the overlap twice (${JSON.stringify(OR)})`, JSON.stringify({ O, OR }));

            // THE OLDEST HELD CUT GOES (round 411): AT counts from the held cuts' start, so it moves with the cut that goes at their bound (a
            // test-sized one: four records and a half) — head 1-6, ring 3-9, the first cut's compare fails, 3-5 held, then 6-8 held and 3-5 go:
            // every record once. RED: AT stays — the place is judged against the wrong records, nought, and 6 is drawn twice
            const HELD = anchA(hdSrc, 'const QUEUE_MAX = 64 * 1024 * 1024;', `const QUEUE_MAX = ${Math.floor(R(1).length * 4.5)};   // a test-sized bound`, 'b54e3-rs-held');
            const HELD_R = anchA(HELD, ' if (session._headAt > 0) session._headAt = Math.max(0, session._headAt - gone);', ' /* B-54e3 RED: AT stays */', 'b54e3-rs-held-r');
            const heldGoes = async (src, tag) => {
              const M = freshHD(tag, src), dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), at = { buffersDir: dir, writer: syncWriter(), log: () => { } };
              fs.writeFileSync(file, recRange(1, 6));
              const s = await lifeAt(M, dir, sid, recRange(3, 9)), found = s._headAt === recRange(3, 6).length;
              await badOpen(file, async () => { M.keepCut(s, sid, recRange(3, 5), at); s.buffer = recRange(6, 9); await s._headChain; });
              const failed = s._headFailed || null; M.keepCut(s, sid, recRange(6, 8), at); s.buffer = R(9); await s._headChain;
              return { found, failed, held: (s._headHeld || []).length, seen: nine(recs(await M.wholeText(s, sid, { buffersDir: dir }))) };
            };
            const HG = await heldGoes(HELD, 'held-goes'), HGR = await heldGoes(HELD_R, 'held-goes-red');
            ok([HG, HGR].every((x) => x.found && x.failed === 'EIO' && x.held === 1) && HG.seen === ONES && HGR.seen === '111112111',
              `B-54e3 RS0, the oldest held cut goes at the bound: AT moves with it, every record once (${JSON.stringify(HG)}); RED (AT stays): 6 twice (${JSON.stringify(HGR)})`, JSON.stringify({ HG, HGR }));
          }

          // RS0 (A) AT IS SURE BEFORE ITS FIRST USE (主开发 r15103) — records of about 3 KiB; a head with a HOLE before its last 16 KiB (5-6 are in no
          // head) whose end stands in the next life's ring: the head's last lines find the place, the compare with ALL of the ring up to it says
          // no — AT nought, said once, and 5-6 are drawn by the first whole read, and kept by the first cut. A whole head with a fragment of an
          // earlier kill and an old hub's line in it compares equal: every record once; the first cut opens the head once more, a later one not
          // at all; a compare that cannot read fails the keep by its code, every record once after. RED: the place by the last lines alone —
          // 5-6 in neither part, for good
          {
            const L3 = (k) => R(k, `record ${k} ` + 'w'.repeat(3000)), long = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => L3(a + i)).join('');
            const HUBS = JSON.stringify({ ts: '2026-12-21T09:29:00.000Z', type: 'acp', kind: 'user', msgId: 'm-old', content: 'asked before', _fromWebui: true }) + '\n';
            const BY_W = anchA(hdSrc, '  if (!(at > 0) || (stream.length >= at && endHolds(pages, stream.slice(0, at)))) return;\n', '  return;   // B-54e3 RED: the place by the head\'s last lines alone\n', 'b54e3-rs-byw');
            const sixteen = (t) => Array.from({ length: 16 }, (_, i) => t.split(`"text":"record ${i + 1} w`).length - 1).join('');
            const sure = async (src, tag, { hole = false, cut = false, bad = false } = {}) => {
              const M = freshHD(tag, src), dir = dirOf(tag), sid = `sess-${tag}`, file = path.join(dir, `${sid}.head`), said = [], opens = [];
              fs.writeFileSync(file, hole ? long(1, 4) + long(7, 14) : long(1, 5) + L3(6).slice(0, 100) + '\n' + HUBS + long(6, 14));
              const s = await lifeAt(M, dir, sid, long(3, 16), { said }), byW = s._headAt === long(3, 14).length;   // the attach: the place by the head's last lines
              const cutOf = async (text, left, fails) => {
                const was = fs.promises.open; let n = 0;
                fs.promises.open = (p, ...a) => { if (p === file) { n++; if (fails) return Promise.reject(Object.assign(new Error('a stand-in input-output error'), { code: 'EIO' })); } return was.call(fs.promises, p, ...a); };
                try { M.keepCut(s, sid, text, { buffersDir: dir, writer: syncWriter(), log: (l) => said.push(l) }); s.buffer = left; await s._headChain; } finally { fs.promises.open = was; }
                opens.push(n);
              };
              if (cut) { await cutOf(long(3, 12), long(13, 16), bad); await cutOf(long(13, 15), L3(16), false); }
              const seen = sixteen(recs(await M.wholeText(s, sid, { buffersDir: dir })));
              return { byW, seen, said: said.filter((l) => l.includes(sid) && /does not hold all of this life's stream/.test(l)).length, opens: opens.join(), failed: s._headFailed || null, sure: s._headIdent === 'sure' };
            };
            const ALL = '1'.repeat(16), HOLED = '1122112222222211';
            const Q = { read: await sure(hdSrc, 'sure-read'), cut: await sure(hdSrc, 'sure-cut', { cut: true }), bad: await sure(hdSrc, 'sure-bad', { cut: true, bad: true }), holeRead: await sure(hdSrc, 'sure-hole', { hole: true }), holeCut: await sure(hdSrc, 'sure-hole-cut', { hole: true, cut: true }) };
            const QR = { read: await sure(BY_W, 'byw-hole', { hole: true }), cut: await sure(BY_W, 'byw-hole-cut', { hole: true, cut: true }) };
            ok(Object.values(Q).every((x) => x.byW && x.sure) && [Q.read, Q.cut, Q.bad].every((x) => x.seen === ALL && x.said === 0) && Q.cut.opens === '1,0' && Q.bad.opens === '1,0' && Q.bad.failed === 'EIO' && Q.cut.failed === null
              && [Q.holeRead, Q.holeCut].every((x) => x.seen === HOLED && x.said === 1) && [QR.read, QR.cut].every((x) => x.seen === '1111001111111111' && x.said === 0),
              `B-54e3 RS0 (A): the place found by the head's last lines is compared with all of the ring up to it before the first whole read or cut uses it — a head with a hole gives AT nought, said once, nothing lost; a whole one every record once, one more read a life (${JSON.stringify(Q)}); RED (the last lines alone): 5-6 in neither part (${JSON.stringify(QR)})`, JSON.stringify({ Q, QR }));
          }

          // RS1 THREE LIVES AND A FOURTH (a stop's hand; an idle life; a downtime in which the wrapper wrote 11-15 and its own ring let 1-5 go;
          // a fourth life read whole, then its stop): every record once in the fourth life's whole read, the idle life adds 0 bytes. RS2: twenty
          // idle restarts grow the head by 0 bytes. REDS: no hand at the stop (the kept head's form — the downtime lost 1-5: in neither part);
          // AT ignored at the stop (every idle restart hands the ring again)
          const NO_HAND = anchA(hdSrc, '  for (const [file, L] of LIVES) {\n', '  for (const [file, L] of []) {   // B-54e3 RED: no hand at the stop\n', 'b54e3-rs-nohand');
          const NO_AT_STOP = anchA(hdSrc, '      const at = session._headAt || 0;\n      P.splice(0, upTo);', '      const at = 0;   // B-54e3 RED: AT ignored at the stop\n      P.splice(0, upTo);', 'b54e3-rs-noat');
          const fourLives = async (src, tag, { idleRuns = 0 } = {}) => {
            const dir = dirOf(tag), sid = `sess-rs1-${tag}`, sizes = [];
            const stop = async (buffer, n) => { const M = freshHD(`${tag}-${n}`, src); await lifeAt(M, dir, sid, buffer); M.handAtStop({ log: () => { } }); sizes.push(sizeOf(dir, sid)); };
            await stop(recRange(1, 10), 1);
            await stop(recRange(1, 10), 2);
            await stop(recRange(6, 15), 3);
            const M4 = freshHD(`${tag}-4`, src), s4 = await lifeAt(M4, dir, sid, recRange(6, 18));
            const whole = recs(await M4.wholeText(s4, sid, { buffersDir: dir }));
            M4.handAtStop({ log: () => { } }); sizes.push(sizeOf(dir, sid));
            for (let i = 0; i < idleRuns; i++) await stop(recRange(6, 18), `idle${i}`);
            return { counts: Array.from({ length: 18 }, (_, i) => countOf(whole, i + 1)), idle: sizes[1] - sizes[0], grew: sizes[sizes.length - 1] - sizes[3] };
          };
          const RS1 = await fourLives(hdSrc, 'rs1', { idleRuns: 20 }), RS1R = await fourLives(NO_HAND, 'rs1-nohand'), RS2R = await fourLives(NO_AT_STOP, 'rs1-noat', { idleRuns: 3 });
          ok(RS1.counts.every((n) => n === 1) && RS1.idle === 0 && RS1.grew === 0 && RS1R.counts.slice(0, 5).every((n) => n === 0) && RS2R.grew > 0,
            `B-54e3 THE RESTART SEAM RS1/RS2: three lives and a fourth (a stop's hand, an idle life, a downtime, another stop) — every record once in the fourth life's whole read, the idle life adds 0 bytes, twenty idle restarts grow the head by 0 (${JSON.stringify(RS1)}); RED (no hand at the stop): the downtime's records 1-5 in neither part (${JSON.stringify(RS1R.counts)}); RED (AT ignored at the stop): each idle restart grows the head (${RS2R.grew})`, JSON.stringify({ RS1, RS1R, RS2R }));

          // A PICTURE OF 900 000 CHARACTERS, WHOLE IN THE RING AND NOT CUT YET (主开发 r15103): the wrapper's own ring (800 000) cannot hold it, so the
          // next life's ring begins after it — the ordered stop's hand has put it in the head: every record once. RED: no hand (the release, and
          // still a crash) — the picture and all before it gone
          const picture = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-pic-${tag}`, PIC = R(10, 'P'.repeat(900000));
            const M1 = freshHD(`${tag}-1`, src); await lifeAt(M1, dir, sid, recRange(1, 9) + PIC); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`, src), s = await lifeAt(M2, dir, sid, recRange(11, 12)), t = recs(await M2.wholeText(s, sid, { buffersDir: dir }));
            return { pic: t.split(PIC).length - 1, rest: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12].map((k) => countOf(t, k)).join('') };
          };
          const PC = await picture(hdSrc, 'pic'), PCR = await picture(NO_HAND, 'pic-red');
          ok(PC.pic === 1 && PC.rest === '1'.repeat(11) && PCR.pic === 0 && PCR.rest === '00000000011',
            `B-54e3 THE RESTART SEAM, a picture of 900 000 characters whole in the ring at an ordered stop: in the head, every record once after the restart (${JSON.stringify(PC)}); RED (no hand): the picture and all before it gone (${JSON.stringify(PCR)})`, JSON.stringify({ PC, PCR }));

          // RS3 A CUT INSIDE A HANDED BLOCK: life one's stop handed 1-10; life two's ring (6-12) is trimmed of 6-9 — wholly inside the head:
          // nothing appended, AT drops; its stop hands 11-12. RED: AT not used at a trim — the cut appended again
          const NO_AT_TRIM = anchA(hdSrc, '  const at = session._headAt || 0;\n  if (at >= text.length)', '  const at = 0;   // B-54e3 RED: AT not used at a trim\n  if (at >= text.length)', 'b54e3-rs-notrim');
          const insideCut = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-rs3-${tag}`;
            const M1 = freshHD(`${tag}-1`, src); await lifeAt(M1, dir, sid, recRange(1, 10)); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`, src), s = await lifeAt(M2, dir, sid, recRange(6, 12));
            M2.keepCut(s, sid, recRange(6, 9), { buffersDir: dir, writer: syncWriter() }); s.buffer = recRange(10, 12); await s._headChain;
            M2.handAtStop({ log: () => { } });
            const head = headOf(dir, sid);
            return { counts: Array.from({ length: 12 }, (_, i) => countOf(head, i + 1)) };
          };
          const RS3 = await insideCut(hdSrc, 'rs3'), RS3R = await insideCut(NO_AT_TRIM, 'rs3-red');
          ok(RS3.counts.every((n) => n === 1) && RS3R.counts.slice(5, 9).some((n) => n > 1),
            `B-54e3 THE RESTART SEAM RS3: a cut wholly inside the block a stop handed appends nothing, the next stop hands only what is new — every record once (${JSON.stringify(RS3.counts)}); RED (AT not used at a trim): the cut appended again (${JSON.stringify(RS3R.counts)})`, JSON.stringify({ RS3, RS3R }));

          // RS4 A FIRST TRIM PENDING AT THE STOP: life two's identity not answered and its first cut waiting in the chain when the stop comes —
          // the stop reads W synchronously, hands the waiting cut and the ring past AT: no cut in neither part, none out of order. RED: the
          // waiting cuts ignored by the hand (the kept head's chain — a cut in neither part)
          const NO_PEND = anchA(hdSrc, "      const pend = P.slice(0, upTo).join(''), stream = pieces.slice(0, upTo).join('');\n", "      const pend = '', stream = pieces.slice(P.length, upTo).join('');   // B-54e3 RED: the waiting cuts ignored\n", 'b54e3-rs-nopend');
          const pendingAtStop = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-rs4-${tag}`;
            const M1 = freshHD(`${tag}-1`, src); await lifeAt(M1, dir, sid, recRange(1, 10)); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`, src), s = await lifeAt(M2, dir, sid, recRange(6, 14), { wait: false });   // the identity's read not answered
            M2.keepCut(s, sid, recRange(6, 9), { buffersDir: dir, writer: syncWriter() }); s.buffer = recRange(10, 14);
            const r = M2.handAtStop({ log: () => { } }); await s._headChain;
            const head = headOf(dir, sid), order = Array.from({ length: 14 }, (_, i) => head.indexOf(R(i + 1)));
            return { counts: Array.from({ length: 14 }, (_, i) => countOf(head, i + 1)), ordered: order.every((p, i) => i === 0 || p > order[i - 1]), handed: r.handed };
          };
          const RS4 = await pendingAtStop(hdSrc, 'rs4'), RS4R = await pendingAtStop(NO_PEND, 'rs4-red');
          ok(RS4.counts.every((n) => n === 1) && RS4.ordered && RS4.handed === 1 && RS4R.counts.some((n) => n !== 1),
            `B-54e3 THE RESTART SEAM RS4: a first trim pending at the stop — read synchronously, the waiting cut and the ring past AT handed: every record once, in order (${JSON.stringify(RS4)}); RED (the waiting cuts ignored): not (${JSON.stringify(RS4R.counts)})`, JSON.stringify({ RS4, RS4R }));

          // RS5 A KILL WITHOUT THE FLUSH: life one's hand never lands (the kill); the wrapper's ring then lets 6-7 go — life two finds the head's
          // end not in its stream (said), hands 8-12: the hole is the release's (6-7 in neither part), nothing is repeated
          {
            const dir = dirOf('rs5'), sid = 'sess-rs5', said = [];
            fs.writeFileSync(path.join(dir, `${sid}.head`), recRange(1, 5));
            const drop = { dirty(file, o) { o.produce(); }, durable: async () => false, forget() { } };   // the kill: nothing lands
            const M1 = freshHD('rs5-1'); await lifeAt(M1, dir, sid, recRange(1, 10), { writer: drop }); M1.handAtStop({ log: () => { } });
            const M2 = freshHD('rs5-2'); await lifeAt(M2, dir, sid, recRange(8, 12), { said }); M2.handAtStop({ log: () => { } });
            const head = headOf(dir, sid), counts = Array.from({ length: 12 }, (_, i) => countOf(head, i + 1));
            ok([1, 2, 3, 4, 5, 8, 9, 10, 11, 12].every((k) => counts[k - 1] === 1) && counts[5] === 0 && counts[6] === 0 && said.some((l) => l.includes(sid) && /not in this life's stream/.test(l)),
              `B-54e3 THE RESTART SEAM RS5: a kill without the flush — the next life finds the head's end not in its stream (said by the id), the hole is the release's (6-7 in neither part), nothing repeated (${JSON.stringify(counts)})`, JSON.stringify({ counts, said }));
          }

          // RS6 TWINS and RULING (4) by the pure rule (src/ring-read.js atOf): a repeated window takes the FIRST place (records may repeat,
          // none dropped); never a match it did not make — a W that is not whole lines, an empty W, a last line found only inside a longer
          // line, all 0; a stream that starts inside W counts
          {
            const A = (k) => `{"ts":"t${k}","type":"acp","kind":"update","n":${k}}\n`;
            const w = A(1) + A(2), s = A(1) + A(2) + A(3) + A(1) + A(2) + A(4);
            const twin = RINGM.atOf(s, w), inside = RINGM.atOf(A(2) + A(3), A(1) + A(2)), part = RINGM.atOf('x' + A(2) + A(3), A(1) + A(2));
            ok(twin === (A(1) + A(2)).length && RINGM.atOf(s, w.slice(0, -1)) === 0 && RINGM.atOf(s, '') === 0 && part === 0 && inside === A(2).length,
              `B-54e3 THE RESTART SEAM RS6 (twins, r14919 (4) by the pure rule): the first place of a repeated window (${twin}); a W that is not whole lines, an empty W, a last line found only inside a longer line — 0 (${part}); a stream that starts inside W (${inside})`, JSON.stringify({ twin, inside, part }));
          }
          // RULING (4) by the module: an empty head file and a head of bytes with no whole line — AT nought, each said by the session's id
          {
            const dir = dirOf('rs4b'), said = [];
            fs.writeFileSync(path.join(dir, 'sess-empty.head'), ''); fs.writeFileSync(path.join(dir, 'sess-short.head'), R(1).slice(0, 40));
            const M = freshHD('rs4b');
            const e = await lifeAt(M, dir, 'sess-empty', recRange(1, 3), { said }), sh = await lifeAt(M, dir, 'sess-short', recRange(1, 3), { said });
            ok(e._headAt === 0 && sh._headAt === 0 && said.some((l) => l.includes('sess-empty') && /is empty/.test(l)) && said.some((l) => l.includes('sess-short') && /(torn line|no whole line)/.test(l)),
              'B-54e3 THE RESTART SEAM (r14919 (4)): an empty head and a head of bytes with no whole line — AT nought, each said by the session\'s id', JSON.stringify(said));
          }

          // RULING (1), round 395 R4: THE STOP's HAND HAS ONE BUDGET FOR ITS WHOLE WALK — six sessions (five whose identity never answered and
          // one whose head ends torn), a clock that moves 100 ms at each look (the budget 250 ms from the walk's start at 100): the first two are
          // handed, the other four hand nothing, said ONCE with their count — exactly. RED: no budget — every session handed
          const NO_BUDGET = anchA(hdSrc, '      if (now() >= until) { skipped++; continue; }   // R4: the whole walk\'s one budget — memory work and reads alike\n', '', 'b54e3-rs-nobudget');
          const budget = (src, tag) => {
            const dir = dirOf(tag), said = [], M = freshHD(tag, src), ss = [];
            for (let i = 0; i < 5; i++) { fs.writeFileSync(path.join(dir, `sess-b${i}.head`), recRange(1, 3)); ss.push({ backend: 'opencode', mode: 'chat', buffer: recRange(1, 6) }); M.noteLife(ss[i], `sess-b${i}`, { buffersDir: dir, writer: syncWriter(), log: () => { } }); }
            fs.writeFileSync(path.join(dir, 'sess-torn.head'), recRange(1, 2) + R(3).slice(0, 20));
            const st = { backend: 'opencode', mode: 'chat', buffer: recRange(1, 6) }; M.noteLife(st, 'sess-torn', { buffersDir: dir, writer: syncWriter(), log: () => { } });
            let t = 0; const r = M.handAtStop({ budgetMs: 250, now: () => (t += 100), log: (l) => said.push(l) });
            return { ...r, saidCount: said.filter((l) => /passed its budget \(250 ms\) — 4 session\(s\) hand nothing/.test(l)).length };
          };
          const BG = budget(hdSrc, 'rs-budget'), BGR = budget(NO_BUDGET, 'rs-budget-red');
          ok(BG.handed === 2 && BG.skipped === 4 && BG.unread === 0 && BG.saidCount === 1 && BGR.skipped === 0 && BGR.handed === 6,
            `B-54e3 THE RESTART SEAM (r14919 (1), round 395 R4): the stop's hand has ONE budget for its whole walk — 2 handed, 4 hand nothing, said once with their count (${JSON.stringify(BG)}); RED (no budget): every session handed (${JSON.stringify(BGR)})`, JSON.stringify({ BG, BGR }));

          // RULING (2) BY LINE (server.js), round 395 R5: the hand on its own line AFTER the rank-0 pass and BEFORE the last flush on the
          // ORDERED stop's road, and NONE on the crash road (a ring copy a session on a crashing heap: the hole is the release's); never an
          // onExitBegin listener (the store writer's own rule forbids its dirty()); the head's writes at the writer's default rank 1
          {
            const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), hand = "require('./src/server/journal-head.js').handAtStop()";
            const stopR0 = SRV.indexOf("SW0.exitFlush({ only: 'rank0' })"), stopHand = SRV.indexOf(hand, stopR0), stopLast = SRV.indexOf('exitFlush({ debtMs: Date.now() - tDebt })', stopR0);
            const crashR0 = SRV.indexOf("w0.exitFlush({ only: 'rank0' })"), crashLast = SRV.indexOf('w0.exitFlush({ debtMs', crashR0);
            const hands = SRV.split(hand).length - 1, crashHand = SRV.slice(crashR0, crashLast).includes(hand);
            ok(stopR0 > 0 && stopHand > stopR0 && stopHand < stopLast && crashR0 > 0 && crashLast > crashR0 && !crashHand && hands === 1 && !/onExitBegin/.test(hdSrc) && !/rank:\s*0/.test(hdSrc),
              'B-54e3 THE RESTART SEAM (r14919 (2), round 395 R5) by line: server.js hands each kept head AFTER the rank-0 pass and BEFORE the last flush on the ORDERED stop\'s road alone — none on the crash road, one hand in the file; no onExitBegin listener; no rank 0 asked of a head', JSON.stringify({ stopR0, stopHand, stopLast, crashR0, crashLast, crashHand, hands }));
          }

          // RULING (3): A NEW LIFE OF THE WRAPPER IS NOT THE OLD STREAM — a resume is a new create, a new hub session id, a new head: the old
          // session's head is never read by the new one, so the replay (the history in the wrapper's own new records) is seen once — as the
          // release's ring alone shows it. RED: a head keyed by the conversation — the old cards and their replay, each twice
          const BY_CONV = anchA(hdSrc, 'return d && sid ? path.join(d, `${sid}.head`) : null;', 'return d && sid ? path.join(d, `conversation.head`) : null; /* B-54e3 RED: keyed by the conversation */', 'b54e3-rs-conv');
          const RPL = (k) => JSON.stringify({ ts: `2026-12-21T09:00:${String(k % 60).padStart(2, '0')}.000Z`, type: 'acp', kind: 'update', sessionId: KID, replay: true, update: { sessionUpdate: 'agent_message_chunk', messageId: 'k-' + k, content: { type: 'text', text: `record ${k}` } } }) + '\n';
          const resumed = async (src, tag) => {
            const dir = dirOf(tag), M = freshHD(tag, src);
            const oldS = { backend: 'opencode', mode: 'chat', buffer: '' }; M.keepCut(oldS, 'sess-old', recRange(1, 5), { buffersDir: dir, writer: syncWriter() }); await oldS._headChain;
            const newS = await lifeAt(M, dir, 'sess-new', [1, 2, 3, 4, 5].map(RPL).join('') + R(6));
            const t = recs(await M.wholeText(newS, 'sess-new', { buffersDir: dir }));
            return { cards: [1, 2, 3, 4, 5, 6].map((k) => t.split(`"text":"record ${k}"`).length - 1) };
          };
          const RZ = await resumed(hdSrc, 'rs-resume'), RZR = await resumed(BY_CONV, 'rs-resume-red');
          ok(RZ.cards.every((n) => n === 1) && RZR.cards.slice(0, 5).every((n) => n === 2),
            `B-54e3 THE RESTART SEAM (r14919 (3)): a resume is a new hub session and a new head — the replay seen once, as the release shows it (${JSON.stringify(RZ.cards)}); RED (a head keyed by the conversation): each card twice (${JSON.stringify(RZR.cards)})`, JSON.stringify({ RZ, RZR }));

          // ── ROUND 395 (主开发 r14934): THE THREE MUSTS AND R1-R7, each with its red ──
          const CR = require(path.join(REPO, 'src/chat-ring.js'));
          const PREVIEW = (k) => JSON.stringify({ ts: `2026-12-21T09:30:${String(k % 60).padStart(2, '0')}.000Z`, type: 'acp', kind: 'user', msgId: 'm-' + k, content: `asked ${k}`, peer: null, _fromWebui: true }) + '\n';   // the hub's own preview of a send (src/adapters/acp.js _buildUserPreview's shape)
          const counts = (text, n) => Array.from({ length: n }, (_, i) => countOf(text, i + 1));

          // M1 A SEND LEAVES AT TRUE (主开发 r15075) — life one's stop handed 1-10; life two's ring is seeded with 1-10 (AT at its end); the agent
          // says 11-14; a person's send goes through THE CHAT RING's trim (src/chat-ring.js trimRing), which only appends to a ring whose store
          // keeps heads; the agent says 15-16; a whole read, then the ring's one bound and the stop — every record once in the read and in the
          // head. RED: the ring not marked (the train's road): 1-12 leave it, handed to nobody and AT unmoved — 11-12 are in neither part (the
          // place compared with the ring before its first use, r15103 (A), is found untrue: before it the read dropped the newest records too)
          const chatCut = async (kept, tag) => {
            const dir = dirOf(tag), sid = `sess-m1-${tag}`;
            const M1 = freshHD(`${tag}-1`); await lifeAt(M1, dir, sid, recRange(1, 10)); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`), s = await lifeAt(M2, dir, sid, recRange(1, 10));
            s._ringHeadKept = kept;   // acp-events' attach line (主开发 r15075; its wiring: the r15075 legs above and test-chat-ring)
            s.buffer += recRange(11, 14);
            const keep = (recRange(13, 14) + PREVIEW(20)).length + 1;   // the trim keeps from the line after its keep's first character: 13, 14 and the send's preview
            s.buffer = CR.trimRing(s.buffer + PREVIEW(20), s, sid, { max: keep, keep });
            await s._headChain;
            s.buffer += recRange(15, 16);
            const whole = recs(await M2.wholeText(s, sid, { buffersDir: dir }));
            M2.keepCut(s, sid, s.buffer.slice(0, s.buffer.indexOf(R(15))), { buffersDir: dir, writer: syncWriter() }); s.buffer = recRange(15, 16); await s._headChain;   // the family's own trim
            M2.handAtStop({ log: () => { } });
            return { read: counts(whole, 16), head: counts(headOf(dir, sid), 16) };
          };
          const M1C = await chatCut(true, 'm1'), M1R = await chatCut(false, 'm1-red');
          ok(M1C.read.every((n) => n === 1) && M1C.head.every((n) => n === 1) && M1R.read.slice(10, 12).every((n) => n === 0) && M1R.read.slice(12).every((n) => n === 1) && M1R.head.slice(10, 12).every((n) => n === 0),
            `B-54e3 ROUND 395 M1 (主开发 r15075): after a restart a send leaves AT true — the ring it appends to is not cut there, and the ring's one bound moves AT: every record once in the read (${JSON.stringify(M1C.read)}) and in the head (${JSON.stringify(M1C.head)}); RED (the send cuts the ring, its cut handed to nobody): the read has no 11-12 (${JSON.stringify(M1R.read)}), the head never holds them (${JSON.stringify(M1R.head)})`, JSON.stringify({ M1C, M1R }));

          // M2 THE IDENTITY IN THE RING LINE, its places bounded — (i) while the hub's one ring line is held, a life's identity waits (AT not set)
          // and is set once the line is let go. RED: the base's form (a plain continuation) sets AT under the held line. (ii) the pure rule: more
          // than MAX_CANDIDATES places that fail the compare — AT nought, «passed», said by the session's id; within the bound the match; RED:
          // no bound — every place compared
          const NO_LINE = anchA(hdSrc, '  await RING.inLine(async () => {\n    if (session._headAt !== undefined) return;\n', '  await ((job) => job())(async () => {   // B-54e3 RED: the identity outside the ring line\n    if (session._headAt !== undefined) return;\n', 'b54e3-m2-red');
          const heldLine = async (src, tag, waitMs) => {
            const dir = dirOf(tag), sid = `sess-m2-${tag}`, file = path.join(dir, `${sid}.head`), M = freshHD(tag, src);
            fs.writeFileSync(file, recRange(1, 3));
            let release = null; const held = RINGM.inLine(() => new Promise((r) => { release = r; }));
            for (let i = 0; i < 1000 && !release; i++) await RINGM.turn();   // the holder is IN the line
            const s = await lifeAt(M, dir, sid, recRange(1, 5), { wait: false });
            await M.headEnd(file); for (let i = 0; i < 10; i++) await RINGM.turn();   // a read of the same end, asked after the life's own
            const t0 = Date.now(); while (s._headAt === undefined && Date.now() - t0 < waitMs) await new Promise((r) => setTimeout(r, 5));
            const whileHeld = s._headAt === undefined ? 'waiting' : s._headAt;
            if (release) release(); await held; await s._headChain;
            return { whileHeld, after: s._headAt, entered: !!release };
          };
          const M2L = await heldLine(hdSrc, 'm2', 0), M2LR = await heldLine(NO_LINE, 'm2-red', 2000);
          const AF = (k, x = '') => `{"ts":"t${k}","type":"acp","kind":"update","n":${k}${x}}\n`;
          const wB = AF(0, ',"x":1') + AF(1), manyB = Array.from({ length: 70 }, () => AF(9) + AF(1)).join(''), fewB = Array.from({ length: 10 }, () => AF(9) + AF(1)).join('') + wB;
          const pMany = RINGM.atFind(manyB, wB), pFew = RINGM.atFind(fewB, wB), pAll = RINGM.atFind(manyB, wB, { max: Infinity });
          const saidB = [], dirB = dirOf('m2b'); fs.writeFileSync(path.join(dirB, 'sess-m2b.head'), wB);
          const sB = await lifeAt(freshHD('m2b'), dirB, 'sess-m2b', manyB, { said: saidB });
          ok(M2L.entered && M2L.whileHeld === 'waiting' && M2L.after === recRange(1, 3).length && M2LR.entered && M2LR.whileHeld === recRange(1, 3).length
            && pMany.at === 0 && pMany.passed === true && pFew.at === fewB.length && pFew.passed === false && pAll.passed === false && sB._headAt === 0 && saidB.some((l) => l.includes('sess-m2b') && /passed their bound/.test(l)),
            `B-54e3 ROUND 395 M2: the identity runs in the ring line — it waits while the line is held and is set after (${JSON.stringify(M2L)}); RED (a plain continuation): set under the held line (${JSON.stringify(M2LR)}); its places bounded — 70 failing places: AT nought, «passed», said by the id (${JSON.stringify(pMany)}); 10 then the match: found (${JSON.stringify(pFew)}); RED (no bound): every place compared (${JSON.stringify(pAll)})`, JSON.stringify({ M2L, M2LR, pMany, pFew, pAll, saidB }));

          // M3 THE HUB's OWN LINE NEVER IN THE HEAD — life one's ring holds the hub's preview of a send among the records (its stop hands the
          // ring); life two's ring is the wrapper's (the same records, no preview): the identity finds the head's end, every card once. Round
          // 397: the same with AN AGENT's SENT LINE (src/server/user-input.js adds `origin` AFTER the mark — the line no longer ends with it).
          // REDS: the filter keeps the hub's line (the base's) — AT nought, every card twice; the mark known by the line's END alone (this
          // follow's first form) — the agent's line kept, every card twice
          const NO_HUBLINE = anchA(hdSrc, 'const isRecordLine = (t) => RECORD_LINE.test(t) && !isHubLine(t);', 'const isRecordLine = (t) => RECORD_LINE.test(t);   // B-54e3 RED: the hub\'s own line kept', 'b54e3-m3-red');
          const END_ONLY = anchA(hdSrc, 'const isRecordLine = (t) => RECORD_LINE.test(t) && !isHubLine(t);', 'const isRecordLine = (t) => RECORD_LINE.test(t) && !t.endsWith(\',"_fromWebui":true}\');   // B-54e3 RED: the mark by the line\'s end alone', 'b54e3-m3-end');
          const SENT_BY_AGENT = (k) => JSON.stringify({ ts: `2026-12-21T09:31:${String(k % 60).padStart(2, '0')}.000Z`, type: 'acp', kind: 'user', msgId: 'm-' + k, content: `dispatched ${k}`, peer: null, _fromWebui: true, origin: { kind: 'dispatch', name: 'coordinator' } }) + '\n';
          const hubLine = async (src, tag, line = PREVIEW) => {
            const dir = dirOf(tag), sid = `sess-m3-${tag}`;
            const M1 = freshHD(`${tag}-1`, src); await lifeAt(M1, dir, sid, recRange(1, 6) + line(7) + recRange(7, 9)); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`, src), s = await lifeAt(M2, dir, sid, recRange(1, 9));
            const whole = recs(await M2.wholeText(s, sid, { buffersDir: dir }));
            return { counts: counts(whole, 9), preview: headOf(dir, sid).includes('_fromWebui'), at: s._headAt };
          };
          const M3H = await hubLine(hdSrc, 'm3'), M3R = await hubLine(NO_HUBLINE, 'm3-red');
          const M3A = await hubLine(hdSrc, 'm3-agent', SENT_BY_AGENT), M3AR = await hubLine(END_ONLY, 'm3-agent-red', SENT_BY_AGENT);
          ok(M3H.counts.every((n) => n === 1) && !M3H.preview && M3H.at === recRange(1, 9).length && M3R.preview && M3R.at === 0 && M3R.counts.every((n) => n === 2)
            && M3A.counts.every((n) => n === 1) && !M3A.preview && M3A.at === recRange(1, 9).length && M3AR.preview && M3AR.at === 0 && M3AR.counts.every((n) => n === 2),
            `B-54e3 ROUND 395 M3 (round 397): the hub's own line never enters the head — a person's preview (${JSON.stringify(M3H)}) and an agent's sent line with its origin after the mark (${JSON.stringify(M3A)}): every card once; RED (the hub's line kept): every card twice (${JSON.stringify(M3R)}); RED (the mark by the line's end alone): the agent's line kept, every card twice (${JSON.stringify(M3AR)})`, JSON.stringify({ M3H, M3R, M3A, M3AR }));

          // ROUND 397: A CUT THE DOOR COULD NOT TAKE IS SAID BY THE SESSION's ID (never a silent lost cut) — the error by its code, else its
          // NAME, never its message (r14954, the journal's law). RED: the silent catch
          {
            const SILENT = anchA(hdSrc, "  } catch (e) { try { (opts.log || WARN)(`[journal-head] ${sid}: a cut of its ring could not be handed", '  } catch (e) { return; try { (opts.log || WARN)(`[journal-head] ${sid}: a cut of its ring could not be handed', 'b54e3-r397-silent');
            const lost = (M, err) => { const said = [], bad = { get _headEnded() { throw err; } }; M.keepCut(bad, 'sess-lost-cut', R(1), { buffersDir: dirOf('r397-cut'), log: (l) => said.push(l) }); return said; };
            const coded = () => Object.assign(new Error('a session that cannot be read'), { code: 'EBAD' }), uncoded = () => new TypeError('words of the moment');
            const LS = lost(freshHD('r397'), coded()), LN = lost(freshHD('r397'), uncoded()), LSR = lost(freshHD('r397-red', SILENT), coded());
            ok(LS.length === 1 && LS[0].includes('sess-lost-cut') && /\(EBAD\)/.test(LS[0]) && !LS[0].includes('cannot be read')
              && LN.length === 1 && /\(TypeError\)/.test(LN[0]) && !LN[0].includes('words of the moment') && LSR.length === 0,
              `B-54e3 ROUND 397: a cut the head's door could not take is said once by the session's id — by the error's code (${JSON.stringify(LS)}), else its name, never its message (${JSON.stringify(LN)}); RED (the silent catch): nothing said (${JSON.stringify(LSR)})`, JSON.stringify({ LS, LN, LSR }));
          }

          // R1 THE HEAD's END READ BACK UNTIL IT HOLDS A WHOLE LINE — life one's last record is 20 KiB (a tool's long output); life two's ring is
          // seeded with the same records: the identity reads back past W_MAX, finds the end, every card once. RED: the read bound to W_MAX (this
          // unit's first form) — no whole line, AT nought, every card twice
          const BIG = R(10, 'L'.repeat(20 * 1024));
          const NO_BACK = anchA(hdSrc, 'async function headEnd(file, max = W_MAX, sid = null, { upTo = END_MAX } = {}) {', 'async function headEnd(file, max = W_MAX, sid = null, { upTo = W_MAX } = {}) {   // B-54e3 RED: no read back past W', 'b54e3-r1-red');
          const longLast = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-r1-${tag}`;
            const M1 = freshHD(`${tag}-1`, src); await lifeAt(M1, dir, sid, recRange(1, 9) + BIG); M1.handAtStop({ log: () => { } });
            const M2 = freshHD(`${tag}-2`, src), s = await lifeAt(M2, dir, sid, recRange(1, 9) + BIG);
            const whole = recs(await M2.wholeText(s, sid, { buffersDir: dir }));
            return { counts: counts(whole, 9), big: whole.split(BIG).length - 1, at: s._headAt > 0 };
          };
          const R1L = await longLast(hdSrc, 'r1'), R1R = await longLast(NO_BACK, 'r1-red');
          ok(R1L.counts.every((n) => n === 1) && R1L.big === 1 && R1L.at && R1R.counts.every((n) => n === 2) && R1R.big === 2,
            `B-54e3 ROUND 395 R1: a last record of 20 KiB — the identity reads the head's end back until it holds a whole line, every card once (${JSON.stringify(R1L)}); RED (bound to W_MAX): AT nought, every card twice (${JSON.stringify(R1R)})`, JSON.stringify({ R1L, R1R }));

          // R2 A TORN LAST LINE IS NO REASON TO REPEAT THE RING — the head ends torn (a kill during an append); the next life's whole read joins the
          // head and the ring from the place after the head's last WHOLE line: every card once. RED: the base's form (AT nought) — 1-5 twice
          const tornRead = async (M, tag) => {
            const dir = dirOf(tag), sid = `sess-r2-${tag}`;
            fs.writeFileSync(path.join(dir, `${sid}.head`), recRange(1, 5) + R(6).slice(0, 30));
            const s = await lifeAt(M, dir, sid, recRange(1, 8));
            return { counts: counts(recs(await M.wholeText(s, sid, { buffersDir: dir })), 8), fresh: s._headFresh === true };
          };
          const R2T = await tornRead(freshHD('r2'), 'r2'), R2R = await tornRead(HDfrag, 'r2-red');
          ok(R2T.counts.every((n) => n === 1) && R2T.fresh && R2R.counts.slice(0, 5).every((n) => n === 2),
            `B-54e3 ROUND 395 R2: a torn last line — matched on the whole lines before it, every card once, the next append on a fresh line (${JSON.stringify(R2T)}); RED (the base's form, AT nought): 1-5 twice (${JSON.stringify(R2R)})`, JSON.stringify({ R2T, R2R }));

          // R2, THE LIFE AFTER THE TORN ONE — a fragment longer than a record's first keys: life two appends 6-7 on a fresh line, which ends the
          // fragment's own line; life three's identity leaves it out of W (it does not parse) and finds the head's end, every card once. RED: a W
          // that takes the fragment for a record — no match, AT nought, 1-7 twice (the red's life two is the product's: with its own W it would take
          // the torn line itself for a record and hand 1-7 again, and life three would find them)
          const FRAG_KEPT = anchA(hdSrc, ".split('\\n')) if (l && parses(l)) w += l + '\\n';", ".split('\\n')) if (l) w += l + '\\n';   // B-54e3 RED: the fragment taken for a record", 'b54e3-r2-frag');
          const thirdLife = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-r2t-${tag}`, frag = R(6).slice(0, 80);
            fs.writeFileSync(path.join(dir, `${sid}.head`), recRange(1, 5) + frag);
            const M2 = freshHD(`${tag}-2`); await lifeAt(M2, dir, sid, recRange(1, 7)); M2.handAtStop({ log: () => { } });
            const stands = headOf(dir, sid).split('\n').includes(frag);
            const M3 = freshHD(`${tag}-3`, src), s = await lifeAt(M3, dir, sid, recRange(1, 8));
            return { counts: counts(recs(await M3.wholeText(s, sid, { buffersDir: dir })), 8), at: s._headAt, stands };
          };
          const R2L = await thirdLife(hdSrc, 'r2-third'), R2LR = await thirdLife(FRAG_KEPT, 'r2-third-red');
          ok(R2L.stands && R2L.counts.every((n) => n === 1) && R2L.at === recRange(1, 7).length && R2LR.stands && R2LR.at === 0 && R2LR.counts.slice(0, 7).every((n) => n === 2),
            `B-54e3 ROUND 395 R2, the life after: the fragment of a torn append stands as a line of its own and is no record of the head's end — every card once (${JSON.stringify(R2L)}); RED (the fragment taken for a record): no match, 1-7 twice (${JSON.stringify(R2LR)})`, JSON.stringify({ R2L, R2LR }));

          // THE STOP's SHORT READ — the head's last record is longer than W_MAX and the life's identity has not answered when the stop comes: the
          // stop's one read holds no whole record and the file goes on before it, so nothing is handed (said by the id; 11 is the release's
          // hole). RED: that end taken for a head with no whole line — the whole ring appended a second time
          const SHORT_BLIND = anchA(hdSrc, "        if (end && ((end.failed && !end.exists) || end.more)) {", "        if (end && (end.failed && !end.exists)) {   // B-54e3 RED: an end not known taken for none\n", 'b54e3-stop-short');
          const shortStop = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-ss-${tag}`, said = [], big = R(10, 'L'.repeat(20 * 1024));
            fs.writeFileSync(path.join(dir, `${sid}.head`), recRange(1, 9) + big);
            const M = freshHD(tag, src); await lifeAt(M, dir, sid, recRange(1, 9) + big + R(11), { wait: false });
            const r = M.handAtStop({ log: (l) => said.push(l) }), head = headOf(dir, sid);
            return { ...r, counts: counts(head, 9), big: head.split(big).length - 1, said: said.some((l) => l.includes(sid) && /holds no whole record in its last 16384 bytes/.test(l)) };
          };
          const SS = await shortStop(hdSrc, 'stop-short'), SSR = await shortStop(SHORT_BLIND, 'stop-short-red');
          ok(SS.handed === 0 && SS.unread === 1 && SS.said && SS.big === 1 && SS.counts.every((n) => n === 1) && SSR.handed === 1 && SSR.big === 2 && SSR.counts.every((n) => n === 2),
            `B-54e3 THE STOP's SHORT READ: a last record longer than the stop's window hands nothing, said by the id — the head as it was (${JSON.stringify(SS)}); RED (an end not known taken for none): the whole ring appended again (${JSON.stringify(SSR)})`, JSON.stringify({ SS, SSR }));
          // A HOLE OF OUR OWN MAKING (主开发 r15132) — the save code of a wrapper that still runs an older release (frozen, verbatim:
          // scripts/fixtures/acp-journal-release-453.txt — its ring and its file, written by its timer of a second, held here and fired by hand)
          // and the REAL attach turn (src/server/session-stdout.js setupSessionPty with
          // the stream's real parser behind it), what is said while no hub is attached going to nobody, as dtach does. Each hub life seeds its
          // ring from that file; what the wrapper said between its last write and the connect is the hole. The third life draws every record
          // once and its head holds every record once: (1) the plain case; (2) a live part longer than the wrapper's file can hold — it is handed,
          // the hole's own two records are in no place (the base's loss too); (3) a cut that ends a little past the mark, while a hub's own long
          // line makes the ring longer than the wrapper's bytes; (4) a bridge that died in a life and was attached again; (5) one that died in
          // the middle of a line. REDS: the stop hands past the mark; the mark stands however long the live part is; the cut goes past it; the
          // first mark alone; the half line left open. Then (主开发 r15182) TODAY's wrapper, its own save code with its said journal and its fence:
          // (6) the gap closed — no mark, the stop hands all; (7) its file not to be read at the fence — the mark. Then the marks' own bound
          // and the waiting text's
          {
            const relSrc = fs.readFileSync(path.join(REPO, 'scripts/fixtures/acp-journal-release-453.txt'), 'utf8'), nowSrc = fs.readFileSync(path.join(REPO, 'data/bin/acp-wrapper.js'), 'utf8');
            const cutOf = (from, to, src = relSrc) => { const a = src.indexOf(from), b = a < 0 ? -1 : src.indexOf(to, a); if (b < 0) throw new Error(`fixture: the wrapper's «${from}» moved`); return src.slice(a, b + to.length); };
            const SAVE = [cutOf('const MAX_BUFFER = ', '\n'), cutOf("let buffer = '';", '\n'), cutOf('let writeTimer = null;', '\n'), cutOf('function persistBuffer() {', '\n}\n'), cutOf('function schedulePersist() {', '\n'), cutOf('function writeRecord(rec) {', '\n}\n'), '\nconst sayFence = null;'].join('');
            const NOW = [cutOf('const renameSynced = ', '\n', nowSrc), cutOf('const MAX_BUFFER = ', '\n', nowSrc), cutOf("let buffer = '';", '\n}\n', nowSrc) /* its journal, its caps' word, sayFence */, cutOf('function persistBuffer() {', '\n}\n', nowSrc), cutOf('function schedulePersist(edited = false) {', '\n', nowSrc), cutOf('function now() {', '\n', nowSrc) /* the time that a held piece keeps */, cutOf('const PIECES = ', '\n}\n', nowSrc) /* writeRecord, and what is held of a text before it */].join('');
            const wrapperOf = (dir, sid, save) => {
              const file = path.join(dir, `${sid}.buf`), timers = [], meta = { caps: {} }; let to = null, waited = 0;
              const W = new Function('fs', 'path', 'bufferFile', 'process', 'setTimeout', 'clearTimeout', 'lastReceiptAt', 'FOLLOWED_MS', 'require', '__dirname', 'log', 'FC', 'meta', save + '\nreturn { writeRecord, sayFence, MAX_BUFFER };')(fs, path, file, { pid: process.pid, stdout: { write: (t) => { if (to) to(t); } } },
                (fn, ms) => { const t = { fn, ms }; timers.push(t); waited = ms; return t; }, (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); }, 0, 120000, require, path.join(REPO, 'data/bin'), () => { }, require(path.join(REPO, 'src/fd-close.js')), meta);
              const due = () => { const now = timers.filter((t) => t.ms <= 1000); for (const t of now) timers.splice(timers.indexOf(t), 1); return now; };   // the fence's keep of ten seconds stands
              return { file, max: W.MAX_BUFFER, fences: meta.caps.fence || null, say: (text) => { for (const l of text.split('\n')) if (l) W.writeRecord(JSON.parse(l)); }, second: () => { for (const t of due()) t.fn(); return waited; }, to: (cb) => { to = cb; },
                hear: (x) => { const m = JSON.parse(x); if (m.type === 'webui_fence') W.sayFence(m.id); } };
            };
            const { ptyListeners } = require(path.join(REPO, 'src/pty-duck.js')), CRh = require(path.join(REPO, 'src/chat-ring.js')), RRh = require(path.join(REPO, 'src/ring-read.js'));
            const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
            const hub = dirOf('hole-hub');
            const BRh = require(path.join(REPO, 'src/server/boot-restore.js')), hubWith = (mod) => mod.create({ rootDir: hub, BUFFERS_DIR: path.join(hub, 'buffers'), META_DIR: path.join(hub, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(hub, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(),
              engine: new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true }), checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
              getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) }), SO = hubWith(require(path.join(REPO, 'src/server/session-stdout.js')));
            const LIFE = new WeakMap(), was = { noteLife: HD.noteLife, noteHole: HD.noteHole, keepCut: HD.keepCut };
            const seenIn = (text) => { const m = new Map(); for (const l of text.split('\n')) { let r = null; try { r = JSON.parse(RRh.lineOf(l)); } catch { continue; } const k = r && r.update ? Number(String(r.update.messageId).slice(2)) : 0; if (k) m.set(k, (m.get(k) || 0) + 1); } return m; };
            const L2k = (k) => R(k, `record ${k} ` + 'w'.repeat(1900));
            const story = async (src, tag, play, { save = SAVE, so = SO, asks = true } = {}) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, W = wrapperOf(dir, sid, save); let n = 0;
              const T = {
                W, k: 0, chars: 0,
                say(count, line = R) { for (let i = 0; i < count; i++) { const l = line(++T.k); T.chars += l.length; W.say(l); } },
                sayUpTo(chars) { T.chars = 0; while (T.chars < chars) T.say(1, L2k); },
                head: () => seenIn(headOf(dir, sid)),
                /** the counts of the records a..b in `m`: a digit each (short), or how many stand never / once / more often */
                digits: (m, b) => Array.from({ length: b }, (_, i) => m.get(i + 1) || 0).join(''),
                sum: (m, a, b) => { const c = [0, 0, 0]; for (let k = a; k <= b; k++) c[Math.min(2, m.get(k) || 0)]++; return c.join('/'); },
                async life({ born = false, between = null, read = BRh.restoreCatchUp } = {}) {   // one hub life: the ring as a restart seeds it, the attach turn (a wrapper whose word says so is asked its fence), what is said `between` it and the connect, the connect
                  const raw = born ? null : fs.readFileSync(W.file), rb = raw && W.fences && asks ? Object.assign(BRh.restoreBufOf(W.file, raw), { fence: true }) : null;   // boot-restore's own mark: whole lines, a fence after them
                  const M = freshHD(`${tag}-${++n}`, src), s = { backend: 'opencode', mode: 'chat', backendSessionId: KID, cwd: '/srv/stand-in', buffer: raw ? raw.toString('utf8') : '', clients: new Set(), name: sid };
                  LIFE.set(s, { M, o: { buffersDir: dir, writer: syncWriter(), log: () => { } } });
                  const life = {
                    s, emit: null,
                    wire(o) {
                      const L = ptyListeners(), asked = []; life.emit = (t) => L.emit(t);
                      so.setupSessionPty(s, sid, { onData: (cb) => L.on(cb), onExit: () => ({ dispose() { } }), write(x) { asked.push(x); }, resize() { }, kill() { } }, o);
                      if (between) between();
                      W.to((t) => L.emit(t.replace(/\n/g, '\r\n'))); L.emit('\x1b[H\x1b[J');
                      for (const x of asked) W.hear(x);   // the wrapper's next stdin read
                    },
                    read: async () => seenIn(recs(await M.wholeText(s, sid, { buffersDir: dir }))),
                    async stop() { await s._headChain; W.second(); M.handAtStop({ log: () => { } }); W.to(null); return T.head(); },
                  };
                  life.wire(born ? { newWrapper: true } : rb ? { fence: { rb, read } } : {}); await s._headChain;
                  return life;
                },
              };
              return play(T);
            };
            const first = async (T) => { const a = await T.life({ born: true }); T.say(6); return T.digits(await a.stop(), 6); };   // a wrapper this hub started: its whole stream is handed
            const last = async (T, out) => { T.say(1); T.W.second(); const c = await T.life(); return { ...out, read: await c.read(), head: await c.stop(), n: T.k }; };   // one more record while the hub is down, then life three
            const plain = (src, tag) => story(src, tag, async (T) => {
              const one = await first(T); T.say(2); const ms = T.W.second(); T.say(2);   // 7-8 while the hub is down, saved; 9-10 after its last write: the hole
              const b = await T.life(); T.say(4); const heard = T.digits(await b.read(), 15), two = T.digits(await b.stop(), 15);
              const r = await last(T, {}); return { one, ms, max: T.W.max, heard, two, read: T.digits(r.read, r.n), head: T.digits(r.head, r.n) };
            });
            const long = (src, tag) => story(src, tag, async (T) => {
              await first(T); T.say(2); T.W.second(); T.say(2);
              const b = await T.life(); T.sayUpTo(840000); const m = T.k, two = await b.stop(), file = seenIn(fs.readFileSync(T.W.file, 'utf8'));
              const r = await last(T, {}), of = (x) => [T.sum(x, 1, 8), T.sum(x, 9, 10), T.sum(x, 11, m), T.sum(x, m + 1, r.n)].join(' ');
              return { live: m - 10, cuts: b.s._headCuts || 0, fileFrom: Math.min(...file.keys()) > 11, two: of(two), read: of(r.read), head: of(r.head) };
            });
            const past = (src, tag) => story(src, tag, async (T) => {
              const a = await T.life({ born: true }); T.sayUpTo(820000); await a.stop(); const m = T.k; T.say(2, L2k);
              const b = await T.life(), s = b.s; T.chars = 0; T.say(5, L2k);
              s.buffer = CRh.trimRing(s.buffer + JSON.stringify({ ts: '2026-12-20T23:59:00.000Z', type: 'acp', kind: 'user', msgId: 'm-hole', content: 'P'.repeat(60000), _fromWebui: true }) + '\n', s, 'sess-' + tag);   // the hub's own line, as a person's send with a picture leaves it: in no byte of the wrapper's
              while ((s._headCuts || 0) < 2 && T.chars < 2e6) { T.say(1, L2k); await s._headChain; }
              const live = T.chars, end = T.k, passed = (s._headHoles || []).length === 0, waits = (s._headPend || []).join('').length;
              const of = (x, n = end) => [T.sum(x, 1, m), T.sum(x, m + 1, m + 2), T.sum(x, m + 3, n)].join(' ');
              const heard = of(await b.read()), two = of(await b.stop()), r = await last(T, {});
              return { recs: [m, 2, end - m - 2], cuts: s._headCuts, under: live < 800000, passed, waits: waits > 0, heard, two, read: of(r.read, r.n), head: of(r.head, r.n) };
            });
            const again = (src, tag) => story(src, tag, async (T) => {
              await first(T); const b = await T.life(); T.sayUpTo(840000); const m = T.k;
              T.W.to(null); T.say(2); b.wire({}); T.say(2);   // the bridge died, two records to nobody, attached again
              const of = (x, n = m + 4) => [T.sum(x, 1, m), T.sum(x, m + 1, m + 2), T.sum(x, m + 3, n)].join(' ');
              const heard = of(await b.read()), two = of(await b.stop()), r = await last(T, {});
              return { m, heard, two, read: of(r.read, r.n), head: of(r.head, r.n) };
            });
            const torn = (src, tag) => story(src, tag, async (T) => {
              await first(T); const b = await T.life(); T.say(1);
              T.W.to((t) => b.emit(t.slice(0, 60))); T.say(1); b.wire({}); T.say(1);   // 8 breaks off with its bridge; 9 is whole
              const heard = T.digits(await b.read(), 9), two = T.digits(await b.stop(), 9), r = await last(T, {});
              return { heard, two, read: T.digits(r.read, r.n), head: T.digits(r.head, r.n) };
            });
            // TODAY's WRAPPER (r15182): 7-8 while the hub is down and nothing fires its timer — its journal has them in the file; 9-10 between the hub's
            // read and its connect; 11-14 live. The fence still rides the file when life three reads it
            const whole = (src, tag, { read, ...o } = {}) => story(src, tag, async (T) => {
              const one = await first(T); T.say(2);
              const b = await T.life({ between: () => T.say(2), ...(read ? { read } : {}) }); T.say(4);
              const marks = (b.s._headHoles || []).length, heard = T.digits(await b.read(), 14), two = T.digits(await b.stop(), 14), rides = fs.readFileSync(T.W.file, 'utf8').includes('"_fence"');
              const r = await last(T, {}); return { one, max: T.W.max, says: T.W.fences, marks, heard, two, rides, read: T.digits(r.read, r.n), head: T.digits(r.head, r.n) };
            }, { save: NOW, ...o });
            HD.noteLife = (s, id, o = {}) => LIFE.get(s).M.noteLife(s, id, { ...o, ...LIFE.get(s).o }); HD.noteHole = (s) => LIFE.get(s).M.noteHole(s); HD.keepCut = (s, id, t, o = {}) => LIFE.get(s).M.keepCut(s, id, t, { ...o, ...LIFE.get(s).o });
            let H1, H2, H3, H4, H5, H1R, H2R, H3R, H4R, H5R, H6, H6R, H7, H7R;
            const w0 = console.warn;
            try {
              H1 = await plain(hdSrc, 'hole'); H2 = await long(hdSrc, 'hole-long'); H3 = await past(hdSrc, 'hole-cut'); H4 = await again(hdSrc, 'hole-again'); H5 = await torn(hdSrc, 'hole-half');
              H1R = await plain(anchA(hdSrc, '      const upTo = mayEnter(pieces, session._headHoleGap);', '      const upTo = pieces.length;   // B-54e3 RED: the stop hands past the mark\n     ', 'b54e3-hole-stop'), 'hole-red');
              H2R = await long(anchA(hdSrc, 'else if (live - (i === first ? gap : 0) < WRAPPER_FILE) n = i;', 'else n = i;   /* B-54e3 RED: the mark for good */', 'b54e3-hole-long'), 'hole-long-red');
              H3R = await past(anchA(hdSrc, 'P.includes(HOLE) ? Math.min(mayEnter(piecesOf(session), session._headHoleGap), P.length) : P.length', 'P.length', 'b54e3-hole-cut'), 'hole-cut-red');
              H4R = await again(anchA(hdSrc, '  if (H[H.length - 1] !== at) H.push(at);\n', '  if (!H.length) H.push(at);   // B-54e3 RED: the first mark alone\n', 'b54e3-hole-again'), 'hole-again-red');
              H5R = await torn(anchA(hdSrc, "  if (session.buffer && !session.buffer.endsWith('\\n')) session.buffer += '\\n';\n", '', 'b54e3-hole-half'), 'hole-half-red');
              const unread = () => ({ skipped: 'its buffer was rewritten' }), soSrc = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
              const NO_MARK = hubWith(require(mcA('b54e3-gate-mark', REPO).write('src/server/session-stdout.js', anchA(soSrc, '      if (!gate.wired) { gate.lost = true; return; }\n', '      return;   // B-54e3 RED: a gate that opens without its gap leaves no mark\n', 'b54e3-gate-mark'), 'b54e3-gate-mark')));
              H6 = await whole(hdSrc, 'whole'); H6R = await whole(hdSrc, 'whole-unasked', { asks: false });
              console.warn = () => { };   // the gate says its file was not read
              H7 = await whole(hdSrc, 'whole-unread', { read: unread }); H7R = await whole(hdSrc, 'whole-unread-red', { read: unread, so: NO_MARK });
            } finally { Object.assign(HD, was); console.warn = w0; }
            const twice = (x) => Number(x.split(' ')[0].split('/')[2]) > 0;
            ok(H1.one === '111111' && H1.ms === 1000 && H1.max === HD.WRAPPER_FILE && H1.heard === '111111110011110' && H1.two === '111111110000000' && H1.read === '1'.repeat(15) && H1.head === H1.read
              && H1R.two === '111111110011110' && H1R.read === '222222221122221' && H1R.head === H1R.read,
              `B-54e3 r15132 (1): what the wrapper said between its last write and the attach is in no ring of that hub life — the stop hands up to the attach's mark, the wrapper's file keeps the rest, and life three draws every record once, its head holds every record once (${JSON.stringify(H1)}); RED (the stop hands past the mark): the conversation twice, and twice in the head for good (${JSON.stringify(H1R)})`, JSON.stringify({ H1, H1R }));
            ok(H2.live > 300 && H2.cuts === 0 && H2.fileFrom && H2.two === `0/8/0 2/0/0 0/${H2.live}/0 1/0/0` && H2.read === `0/8/0 2/0/0 0/${H2.live}/0 0/1/0` && H2.head === H2.read && Number(H2R.read.split(' ')[2].split('/')[0]) > 0,
              `B-54e3 r15132 (2): a live part longer than the wrapper's file can hold is handed — that file begins behind the hole, every record the hub heard once (never/once/more: ${JSON.stringify(H2)}; the hole's own two are in no place, as at the base); RED (the mark stands however long it is): records of the live part in no place (${JSON.stringify(H2R)})`, JSON.stringify({ H2, H2R }));
            ok([H3, H3R].every((x) => x.cuts === 2 && x.under && x.passed) && H3.waits && H3.heard === `0/${H3.recs[0]}/0 2/0/0 0/${H3.recs[2]}/0` && H3.two === `0/${H3.recs[0]}/0 2/0/0 ${H3.recs[2]}/0/0` && H3.read === `0/${H3.recs[0]}/0 0/2/0 0/${H3.recs[2] + 1}/0` && H3.head === H3.read && twice(H3R.read) && H3R.head === H3R.read,
              `B-54e3 r15132 (3): a cut that ends a little past the mark while the wrapper's file still holds the hole keeps that piece in memory, joined by the whole read — life three every record once, in the read and in the head (${JSON.stringify(H3)}); RED (the cut goes past the mark): twice (${JSON.stringify(H3R)})`, JSON.stringify({ H3, H3R }));
            ok(H4.heard === `0/${H4.m}/0 2/0/0 0/2/0` && H4.two === `0/${H4.m}/0 2/0/0 2/0/0` && H4.read === `0/${H4.m}/0 0/2/0 0/3/0` && H4.head === H4.read && twice(H4R.read) && H4R.head === H4R.read,
              `B-54e3 r15132 (4): a bridge that died in a hub life and was attached again leaves its own mark — the stop hands up to it, life three every record once (${JSON.stringify(H4)}); RED (the first mark alone): twice (${JSON.stringify(H4R)})`, JSON.stringify({ H4, H4R }));
            ok(H5.heard === '111111101' && H5.two === '111111000' && H5.read === '1'.repeat(10) && H5.head === H5.read && H5R.heard === '111111100',
              `B-54e3 r15132 (5): a bridge that died in the middle of a line — the next record stands on a line of its own and is drawn, life three every record once (${JSON.stringify(H5)}); RED (the half line left open): the next record glued to it, drawn nowhere in that life (${JSON.stringify(H5R)})`, JSON.stringify({ H5, H5R }));
            ok(H6.one === '111111' && H6.max === HD.WRAPPER_FILE && H6.says === 1 && H6.marks === 0 && H6.heard === '1'.repeat(14) && H6.two === H6.heard && H6.rides && H6.read === '1'.repeat(15) && H6.head === H6.read
              && H6R.marks === 1 && H6R.heard === '11111111001111' && H6R.two === '11111111000000' && H6R.read === H6.read && H6R.head === H6.read,
              `B-54e3 r15182 (6): today's wrapper — what it said while the hub was down and between the hub's read and its connect is in the ring, once, no mark, the stop hands all of it, life three every record once with the fence still in the file (${JSON.stringify(H6)}); RED (its fence not asked): 9-10 in no ring of that life, the place marked (${JSON.stringify(H6R)})`, JSON.stringify({ H6, H6R }));
            ok(H7.marks === 1 && H7.heard === '11111111001111' && H7.two === '11111111000000' && H7.read === '1'.repeat(15) && H7.head === H7.read && H7R.marks === 0 && H7R.two === H7R.heard && H7R.read.includes('2') && H7R.head === H7R.read,
              `B-54e3 r15182 (7): the fence came back and the file could not be read — the place is marked, the stop hands up to it, life three every record once (${JSON.stringify(H7)}); RED (no mark at such a gate): records twice, and twice in the head for good (${JSON.stringify(H7R)})`, JSON.stringify({ H7, H7R }));

            // THE MARKS ARE BOUNDED (主开发 r15140 (3)) — a test-sized wrapper's file (four records) and at most two marks: marks after 2, 3 and 4, then
            // 5-6 or 5-7. The two oldest are one: it stands after 2 and counts from 3 on — with 5-6 behind it that file still holds both holes and
            // the stop hands 1-2; with 5-7 it begins behind them and 3-4 go too, up to the third. The same with the first two inside a cut already.
            // An end drops the marks. REDS: the earlier mark alone (the second hole enters), the later alone (the first enters)
            const FOUR = anchA(anchA(hdSrc, 'const WRAPPER_FILE = 800000;', `const WRAPPER_FILE = ${R(1).length * 4};   // a test-sized file\n`, 'b54e3-marks-file'), 'const HOLES_MAX = 16;', 'const HOLES_MAX = 2;   // a test-sized bound\n', 'b54e3-marks');
            const digitsOf = (text, b) => Array.from({ length: b }, (_, i) => countOf(text, i + 1)).join('');
            // THE MERGE AGAIN: a fourth mark after 5, then 6-8 — the first now counts from 4 on, so 5-8 fill that file and 3-5 go. RED: the gap added to
            // the one before it (3 counted out twice) — the stop hands 1-2 alone, and 3-4 have left that file
            const marks = async (src, tag, { to, cut = false, more = false }) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, M = freshHD(tag, src), s = await lifeAt(M, dir, sid, recRange(1, 2)); s._ringHeadKept = true;
              M.noteHole(s); s.buffer += R(3); M.noteHole(s);
              if (cut) { M.keepCut(s, sid, s.buffer, { buffersDir: dir, writer: syncWriter(), log: () => { } }); s.buffer = ''; await s._headChain; }
              s.buffer += R(4); M.noteHole(s); M.noteHole(s);   // the same place twice is one mark
              if (more) { s.buffer += R(5); M.noteHole(s); }
              s.buffer += recRange(more ? 6 : 5, to);
              const n = (s._headHoles || []).length + (s._headPend || []).filter((t) => t === '').length;
              M.handAtStop({ log: () => { } }); M.endLife(s);
              return `${n} ${digitsOf(headOf(dir, sid), to)} ${s._headHoles === null && s._headHoleGap === 0}`;
            };
            const EARLIER = anchA(FOUR, "  session._headHoleGap = all.slice(a, b).join('').length;", '  /* B-54e3 RED: the earlier mark alone */', 'b54e3-marks-early');
            const ADDED = anchA(FOUR, "  session._headHoleGap = all.slice(a, b).join('').length;", "  session._headHoleGap = (session._headHoleGap || 0) + all.slice(a, b).join('').length;", 'b54e3-marks-added');
            const LATER = anchA(EARLIER, '  if (b < P.length) P.splice(b, 1); else H.splice(a < P.length ? 0 : 1, 1);', '  if (a < P.length) P.splice(a, 1); else H.splice(0, 1);   // B-54e3 RED: the later mark alone', 'b54e3-marks-late');
            const MK = { six: await marks(FOUR, 'marks-6', { to: 6 }), seven: await marks(FOUR, 'marks-7', { to: 7 }), cutSix: await marks(FOUR, 'marks-c6', { to: 6, cut: true }), cutSeven: await marks(FOUR, 'marks-c7', { to: 7, cut: true }), again: await marks(FOUR, 'marks-8', { to: 8, more: true }), cutAgain: await marks(FOUR, 'marks-c8', { to: 8, more: true, cut: true }) };
            const MKR = { early: await marks(EARLIER, 'marks-early', { to: 6 }), late: await marks(LATER, 'marks-late', { to: 6 }), added: await marks(ADDED, 'marks-added', { to: 8, more: true }) };
            ok(MK.six === '2 110000 true' && MK.seven === '2 1111000 true' && MK.cutSix === MK.six && MK.cutSeven === MK.seven && MK.again === '2 11111000 true' && MK.cutAgain === MK.again && MKR.early.includes(' 1111') && MKR.late.includes(' 1110') && MKR.added.includes(' 11000000'),
              `B-54e3 r15140 (3): past their bound the two oldest marks become one, at the earlier place and counting from the later — neither hole enters the head, in the ring or in the waiting cuts, and an end drops them (marks, the head's records, dropped: ${JSON.stringify(MK)}); REDS (the earlier alone, the later alone): one of the two holes enters; (a second merge that adds the first one's gap): 3-4 in no place (${JSON.stringify(MKR)})`, JSON.stringify({ MK, MKR }));

            // WHAT WAITS IS COUNTED (r15140 (4)) — a test-sized bound of five records and a half: 1-2, the mark, 3-5 wait behind it; with 6-8 the waiting
            // text passes the bound: the keep has failed, said once by the session's id, the oldest piece goes, said once. RED: what waits not counted
            const SMALLQ = anchA(hdSrc, 'const QUEUE_MAX = 64 * 1024 * 1024;', `const QUEUE_MAX = ${Math.floor(R(1).length * 5.5)};   // a test-sized bound`, 'b54e3-waits');
            const waits = async (src, tag) => {
              const dir = dirOf(tag), sid = `sess-${tag}`, M = freshHD(tag, src), said = [], at = { buffersDir: dir, writer: syncWriter(), log: (l) => said.push(l) }, s = await lifeAt(M, dir, sid, recRange(1, 2)); s._ringHeadKept = true;
              M.noteHole(s); s.buffer += recRange(3, 9);
              M.keepCut(s, sid, recRange(1, 5), at); s.buffer = recRange(6, 9); await s._headChain; const first = s._headFailed || null;
              M.keepCut(s, sid, recRange(6, 8), at); s.buffer = R(9); await s._headChain;
              return { first, then: s._headFailed || null, said: said.filter((l) => l.includes(sid)).length, seen: digitsOf(recs(await M.wholeText(s, sid, { buffersDir: dir })), 9), head: digitsOf(headOf(dir, sid), 9) };
            };
            const WT = await waits(SMALLQ, 'waits'), WTR = await waits(anchA(SMALLQ, '    if (K && P.reduce((n, t) => n + t.length, K.waiting()) > QUEUE_MAX) failed(', '    if (false) failed(', 'b54e3-waits-r'), 'waits-red');
            ok(WT.first === null && WT.then === 'EQUEUE' && WT.said === 2 && WT.seen === '110001111' && WT.head === '110000000' && WTR.then === null,
              `B-54e3 r15140 (4): what waits behind a mark is counted within the one bound of the waiting text — past it the keep has failed and the oldest goes, each said once by the session's id (${JSON.stringify(WT)}); RED (not counted): it grows with no bound (${JSON.stringify(WTR)})`, JSON.stringify({ WT, WTR }));
          }

          // R6 THE EXIT's ORDER, BY LINE AND BY A LEG — an append store counts 0 bytes, so the smaller-first order put a kept head's append FIRST
          // of rank 1; its row asks `exitLast` and goes after every other store of its rank. RED: the release's order — the head first of rank 1
          {
            const SP = require(path.join(REPO, 'src/store-pace.js')), spSrc = fs.readFileSync(path.join(REPO, 'src/store-pace.js'), 'utf8'), swSrc = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
            const rows = [{ name: 'head', rank: 1, exitLast: true, bytes: 0, dirtySince: 1 }, { name: 'layouts', rank: 1, bytes: 5e6, dirtySince: 9 }, { name: 'todos', rank: 1, bytes: 10, dirtySince: 5 }, { name: 'meta', rank: 0, bytes: 900, dirtySince: 7 }];
            const SPR = require(mcA('b54e3-r6-red', REPO).write('src/store-pace.js', anchA(spSrc, ' || (a.exitLast ? 1 : 0) - (b.exitLast ? 1 : 0)', '', 'b54e3-r6-red'), 'b54e3-r6-red'));
            const ord = SP.exitOrder(rows).map((x) => x.name).join(','), ordR = SPR.exitOrder(rows).map((x) => x.name).join(',');
            const byLine = swSrc.includes('if (exitLast !== undefined) s.exitLast = !!exitLast;') && /exitLast: true/.test(hdSrc.split('const opts = {')[1].split('\n')[0]);
            ok(ord === 'meta,todos,layouts,head' && ordR === 'meta,head,todos,layouts' && byLine,
              `B-54e3 ROUND 395 R6: the exit's order — rank 0, then the rank-1 stores smaller first, the kept head's append LAST (${ord}); by line: the head's row asks exitLast and the writer keeps it (${byLine}); RED (the release's order): the head's append first of rank 1 (${ordR})`, JSON.stringify({ ord, ordR, byLine }));
          }

          // R7 A SESSION's LIFE ENDS AT ITS END — endLife takes it out of the lives' map: the stop hands nothing for it. RED: an endLife that does
          // nothing — the stop hands its ring. THE END ROADS' CENSUS: every line that drops a session from the hub's live sessions
          // (activeSessions.delete) in the files that do it has endLife within the five lines before it (what else ends with a session stands between the two); its control: one end line cut is named
          const NO_END = anchA(hdSrc, 'function endLife(session) { try { if (!session) return; session._headEnded = true; for (const [f, L] of LIVES) if (L.session === session) LIVES.delete(f); session._headHoles = null; session._headHoleGap = 0; } catch { } }', 'function endLife(session) { }   // B-54e3 RED: the life never ends', 'b54e3-r7-red');
          const endedLife = async (src, tag) => {
            const dir = dirOf(tag), sid = `sess-r7-${tag}`, M = freshHD(tag, src);
            const s = await lifeAt(M, dir, sid, recRange(1, 3));
            M.endLife(s);
            return { handed: M.handAtStop({ log: () => { } }).handed, head: sizeOf(dir, sid) };
          };
          const E7 = await endedLife(hdSrc, 'r7'), E7R = await endedLife(NO_END, 'r7-red');
          const endRoads = (files) => { const out = []; for (const [f, src] of files) { const L = src.split('\n'); L.forEach((l, i) => { if (/\bactiveSessions\.delete\(/.test(l) && !L.slice(Math.max(0, i - 5), i).some((x) => x.includes("journal-head.js').endLife("))) out.push(`${f}:${i + 1}`); }); } return out; };
          const ROAD_FILES = ['server.js', 'src/server/session-stdout.js', 'src/ws-handler.js', 'src/server/boot-restore.js'].map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]);
          const missing = endRoads(ROAD_FILES), sites = ROAD_FILES.reduce((n, [, t]) => n + (t.match(/\bactiveSessions\.delete\(/g) || []).length, 0);
          const cutOne = endRoads(ROAD_FILES.map(([f, t]) => [f, f === 'src/ws-handler.js' ? t.replace("try { require('./server/journal-head.js').endLife(session); } catch { }", '') : t]));
          ok(E7.handed === 0 && E7.head === 0 && E7R.handed === 1 && missing.length === 0 && sites === 5 && cutOne.length === 1 && /ws-handler/.test(cutOne[0] || ''),
            `B-54e3 ROUND 395 R7: a session's life ends at its end — the stop hands nothing for it (${JSON.stringify(E7)}); RED (endLife does nothing): its ring handed (${JSON.stringify(E7R)}); every one of the ${sites} lines that drop a live session has its end line (${JSON.stringify(missing)}); CONTROL (one end line cut): named (${JSON.stringify(cutOne)})`, JSON.stringify({ E7, E7R, missing, sites, cutOne }));
        } else leftOut('the kept head of an ACP conversation and its seam across a restart');
        // THE KEPT HEAD AND ITS SEAM: ENDS
      }
      // the ONE SEAM: off (0) lets nothing go; a hub within its budget lets nothing go
      const OFF = await letGo('c3-off', { budget: 0 }), UNDER = await letGo('c3-under', { budget: 1e12 });
      ok(OFF.res.stop === 'off' && OFF.loaded === true && UNDER.res.stop === 'under' && UNDER.loaded === true && OFF.frames + UNDER.frames === 0,
        'C3: the budget OFF (VIBESPACE_HISTORY_BUDGET=0 — today\'s hub) and a hub within its budget let NOTHING go', JSON.stringify({ off: OFF.res, under: UNDER.res }));
      // r8894 (4): READ AGAIN RIGHT BEFORE THE ACT — a page shows the window while its ring is being read: kept; RED: a copy that reads once
      const showDuring = ({ A, sid }) => { A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: true })); return turns(3); };
      const AG = await letGo('c3-again', { act: 'one', onRing: showDuring });
      const { mutantCopies: mcC3 } = await import('./mutant-copy.mjs');
      const { anchored: anchC3 } = await import('./scratch.mjs');
      const hrSrc = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
      const HRonce = require(mcC3('c3-release', REPO).write('src/server/history-release.js', anchC3(hrSrc, "  why = bar();   // 主开发 r8894 (4) / r8979 (c): AGAIN", "  why = null;   // C3 RED: the facts read once", 'c3-read-once'), 'c3-read-once'));
      const AGR = await letGo('c3-again-red', { act: 'one', onRing: showDuring, HRx: HRonce });
      ok(AG.res.done === false && AG.res.why === 'shown' && AG.loaded === true && AG.frames === 0 && AGR.res.done === true && AGR.loaded === false,
        'C3 (r8894 (4)): the facts are read AGAIN right before the act — a page that shows the window while its ring is read keeps it whole; RED CONTROL (a copy that reads them once): that window is let go while shown', JSON.stringify({ kept: AG.res, red: AGR.res }));
      // ── C3's FOLLOW (主开发 r8975 + r8979) on the real attach ──
      // (2) THE RECOUNT: the resident total after the act is the census's own (never before − after)
      const residentOf = (R) => HWc.historyCensus(R.sessions.values()).chars;
      // THE GROWTH HOLE (r8979): a history drawn from its ring takes every live record after it — grown past ONE RING (750 000
      // characters past the weight stamped at its draw) it is drawn from its ring again by the same act; within the margin, with a turn
      // running or shown, not; RED: a pass that judges only LOADED histories leaves it
      const bigText = (n, tag) => ({ type: 'assistant', uuid: `grow-${tag}-${n}`, timestamp: new Date(1788560000000 + n * 1000).toISOString(), message: { id: `msg_grow_${tag}_${n}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `${tag} ${n} ` + 'w'.repeat(200000) }] } });
      const grow = async (tag, { chars = 900000, prep = null, HRx = HR } = {}) => {
        const g = await letGo(tag, { keep: true, HRx });   // let go once (its whole history): drawn from its ring, stamped
        const stamped = Number(g.s._ringChars), w1 = HWc.historyCensus([g.s]).chars;
        for (let k = 0; k * 200000 < chars; k++) NZ.feedLive(g.s, bigText(k, tag));   // live records while no page shows it
        await turns(5);
        const w2 = HWc.historyCensus([g.s]).chars, frames0 = g.A.frames.filter((f) => f.type === 'history-let-go').length;
        if (prep) { prep(g); await turns(3); }
        const log = []; HRx.setJournal((l) => log.push(l));
        const r = await HRx.pass(); await turns(5);
        const w3 = HWc.historyCensus([g.s]).chars, frames1 = g.A.frames.filter((f) => f.type === 'history-let-go').length;
        const out = { stamped, w1, w2, w3, again: r.letGo, frames: frames1 - frames0, stop: r.stop, log, loaded: g.s._historyLoaded, resident: r.resident, censusNow: residentOf(g.R) };
        HRx.setNow(null); HRx.setBudget(null); HRx.setJournal(null);
        return out;
      };
      const GR = await grow('c3-grow');
      ok(Number.isFinite(GR.stamped) && GR.stamped === GR.w1 && GR.w2 > GR.stamped + 750000 && GR.again === 1 && GR.frames === 1 && GR.w3 < GR.w2 - 750000 && GR.loaded === false
        && GR.log.filter((l) => /: let go \(/.test(l)).length === 1 && /drawn from its ring again/.test(GR.log.filter((l) => /: let go \(/.test(l))[0] || '') && GR.resident === GR.censusNow,
        `C3 follow (r8979): a history drawn from its ring (stamped ${GR.stamped} at its draw) that took ${GR.w2 - GR.stamped} characters of live records while no page showed it — past ONE RING — is drawn from its ring AGAIN by the same act (${GR.w2} → ${GR.w3}), its page told; the journal says the kind; the pass's resident figure is the census's own after the act (r8975 (2): ${GR.resident})`, JSON.stringify({ ...GR, log: GR.log.map((l) => l.slice(0, 120)) }));
      const GW = await grow('c3-grow-within', { chars: 400000 });
      const GRun = await grow('c3-grow-running', { prep: ({ s }) => { s._isStreaming = true; } });
      const GSh = await grow('c3-grow-shown', { prep: ({ A, sid }) => A.h.message(JSON.stringify({ type: 'view-shown', sessionId: sid, shown: true })) });
      ok(GW.again === 0 && GRun.again === 0 && GSh.again === 0 && GW.frames + GRun.frames + GSh.frames === 0,
        'C3 follow (r8979): NOT drawn again — grown less than one ring past its draw; a turn running (between turns only: a turn that runs for hours grows inside itself — named, the window stage closes it); shown on a page', JSON.stringify({ within: [GW.w2 - GW.stamped, GW.stop], running: GRun.stop, shown: GSh.stop }));
      const scSrcF = fs.readFileSync(path.join(REPO, 'src/shown-clock.js'), 'utf8');
      const { mutantCopies: mcF } = await import('./mutant-copy.mjs');
      const { anchored: anchF } = await import('./scratch.mjs');
      const LOADED_ONLY = require(mcF('c3-follow', REPO).write('src/shown-clock.js', anchF(scSrcF, "    if (!s || typeof s !== 'object') continue;\n    const w = Number(weightOf(s)) || 0;", "    if (!s || typeof s !== 'object' || s._historyLoaded !== true) continue;   // C3 RED: judges only LOADED histories\n    const w = Number(weightOf(s)) || 0;", 'c3-loaded-only'), 'c3-loaded-only'));
      const planRed = LOADED_ONLY.releaseOrder([{ _historyLoaded: false, _historyNotLoaded: 'not_shown', _ringChars: 1000, _ringAt: 1, clients: new Map(), tag: 'r' }], 1_800_000_000_000, { budget: 1, floorMs: 1000, weightOf: () => 2_000_000, ringOk: () => true });
      const planOk = HWm.releaseOrder([{ _historyLoaded: false, _historyNotLoaded: 'not_shown', _ringChars: 1000, _ringAt: 1, clients: new Map(), tag: 'r' }], 1_800_000_000_000, { budget: 1, floorMs: 1000, weightOf: () => 2_000_000, ringOk: () => true });
      ok(planOk.order.length === 1 && planOk.loadedChars === 2_000_000 && planRed.order.length === 0 && planRed.loadedChars === 0 && planRed.stop === 'under',
        'C3 follow RED CONTROL (a pass that judges only LOADED histories): the grown ring-drawn history is left where nobody looks — no candidate, its weight outside the resident total', JSON.stringify({ ok: { n: planOk.order.length, total: planOk.loadedChars }, red: { n: planRed.order.length, total: planRed.loadedChars, stop: planRed.stop } }));
      // r8979: a record that arrived BETWEEN turns after a ring-drawn history was drawn again is there ONCE when the window is shown whole
      {
        const fullB = [...fullRecs];
        const g = await letGo('c3-between', { keep: true, full: fullB });
        const between = { type: 'assistant', uuid: 'between-turns-1', timestamp: new Date(1788570000000).toISOString(), message: { id: 'msg_between_1', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'MARK-between-turns-7 a reply that arrived while no page showed it' }] } };
        NZ.feedLive(g.s, between); fullB.push(between); await turns(3);   // live into the ring-drawn manager AND in the transcript
        HR.setNow(null); HR.setBudget(null); HR.setJournal(null);
        g.A.h.message(JSON.stringify({ type: 'attach', sessionId: g.sid, attachId: 9, caps: LET_CAPS }));
        const whole = await until(() => g.R.attached(g.A, g.sid).length >= 2 && g.s._historyLoaded === true, 4000);
        const n = (g.s._normalizer.messages || []).filter((m) => JSON.stringify(m.content || m.text || '').includes('MARK-between-turns-7')).length;
        ok(whole && n === 1, `C3 follow (r8979): a record that arrived BETWEEN turns while the history was drawn from its ring is there ONCE when the window is shown whole (${n})`, JSON.stringify({ whole, n }));
      }
      // r8975 (5) + 主开发 r9049 (2): THE FRAME ONLY WHERE IT IS NEWS, judged by THE ATTACH's OWN STAMP (the socket's newest attach number
      // of the conversation, kept by ws-handler at the attach's arrival) — never by the entry being the same object: a page whose entry a
      // helper view's attach on the same socket replaced (ws-handler seqStateOf) or a resize replaced IS told; one that attached again
      // during the rebuild (its number moved) is not; a headless sink never. RED: a copy that compares the entry object drops them all
      {
        const { mutantCopies: mcN } = await import('./mutant-copy.mjs');
        const { anchored: anchN } = await import('./scratch.mjs');
        const hrSrcN = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
        const sid = 'c3-news', LETN = [...SHOW_CAPS, HWm.LET_GO_CAP];
        const sock = (n) => ({ readyState: 1, ...(n != null ? { __attachLatest: new Map([[sid, n]]) } : {}) });
        const scene = (HRx) => {
          const wA = sock(4), wB = sock(7), wC = { readyState: 1, _headless: true }, wD = sock(null);
          const cl = new Map([[wA, { caps: LETN }], [wB, { caps: LETN }], [wC, {}], [wD, { caps: LETN }]]);
          const stamps = HRx.attachStamps({ clients: cl }, sid);   // right before the act
          cl.set(wA, { ...cl.get(wA), cols: 120, rows: 30, viewer: true });   // a helper view's attach on the same socket (seqStateOf keeps caps)
          wB.__attachLatest.set(sid, 8); cl.set(wB, { caps: LETN, pending: true });   // B attached AGAIN while the rebuild ran: its number moved
          cl.set(wD, { ...cl.get(wD), cols: 100, rows: 30, real: true });   // a resize replaced D's entry (D: a creator's page, no attach number)
          return HRx.newsTargets(stamps, cl, sid).map((w) => (w === wA ? 'A' : w === wB ? 'B' : w === wC ? 'C' : 'D')).sort();
        };
        const tg = scene(HR);
        const OBJ = require(mcN('c3-news-obj', REPO).write('src/server/history-release.js', anchN(anchN(hrSrcN, 'for (const ws of session.clients.keys()) out.set(ws, stampOf(ws, sid));', 'for (const [ws, e] of session.clients.entries()) out.set(ws, e);   /* C3 RED: the entry object kept */', 'c3-news-obj-a'), 'stamps.has(ws) && stamps.get(ws) === stampOf(ws, sid)', 'stamps.has(ws) && stamps.get(ws) === clientsNow.get(ws)   /* C3 RED: the same object */', 'c3-news-obj-b'), 'c3-news-obj'));
        const tgRed = scene(OBJ);
        ok(JSON.stringify(tg) === '["A","D"]' && JSON.stringify(tgRed) === '[]',
          `C3 follow (r8975 (5)) + 主开发 r9049 (2): the frame goes to every page whose ATTACH STAMP did not move during the act — one whose entry a helper view's attach replaced (A) and one a resize replaced (D) — never to a page that attached again under the new epoch (B) nor to a headless sink (C) — ${tg.join(',')}; RED CONTROL (the entry object compared): ${JSON.stringify(tgRed)}`, JSON.stringify({ tg, tgRed }));
      }
      // r8975 (6) THE STOP and (7) THE SWITCH read LIVE (the Settings row through the server's reader; the environment name, when set, wins)
      {
        HR.stop(); const sp = await letGo('c3-stopped');
        HR.resetStop();
        const wired = HR.stats();
        let setting = true;
        HR.wire({ activeSessions: new Map(), createSessionMessages: () => null, harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory, serverSetting: (k) => (k === 'chat.historyRelease' ? setting : undefined), hosts: null });
        const on1 = HR.budgetNow(); setting = false; const off1 = HR.budgetNow(); const offPass = await HR.pass(); setting = true;
        const prevEnv = process.env.VIBESPACE_HISTORY_BUDGET; process.env.VIBESPACE_HISTORY_BUDGET = '2Mi';
        const hrPath = require.resolve(path.join(REPO, 'src/server/history-release.js'));
        const keepMod = require.cache[hrPath]; delete require.cache[hrPath];
        const HRenv = require(hrPath); require.cache[hrPath] = keepMod;
        if (prevEnv === undefined) delete process.env.VIBESPACE_HISTORY_BUDGET; else process.env.VIBESPACE_HISTORY_BUDGET = prevEnv;
        HRenv.wire({ activeSessions: new Map(), serverSetting: () => false });
        const envWins = HRenv.budgetNow();
        ok(sp.res.letGo === 0 && sp.loaded === true && on1 === HWc.HISTORY_LOADED_PROPOSED_CHARS && off1 === 0 && offPass.stop === 'off' && envWins === 2 * 1048576,
          `C3 follow (r8975 (6) (7)): at the hub's stop the pass lets nothing go; the Settings row read LIVE at each pass — on: the budget ${on1}, off: 0 and the pass «off» (nothing runs); the environment name, when set, WINS over the row (${envWins})`, JSON.stringify({ stopped: sp.res, on1, off1, offPass, envWins, wired: !!wired }));
      }
      // ── C3's SECOND FOLLOW (主开发 r9049): the held part never stops the pass; the over line; the ring stamp's one writer; THE PACE ──
      {
        const SSm = require(path.join(REPO, 'src/session-store.js'));
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);   // nothing waits at the load line (the pass stops there)
        const { mutantCopies: mcS2 } = await import('./mutant-copy.mjs');
        const { anchored: anchS2 } = await import('./scratch.mjs');
        const MINS = 60 * 1000, CLK = Date.now() + 11 * MINS;
        const LETC = [...SHOW_CAPS, HWm.LET_GO_CAP];
        const mgr = (n) => { const m = NZ.createMessageManager('claude', 'c3s2-w'); m.fedChars = n; return m; };   // lane lg-rewind's count reads its fedChars
        const ringOf = (tag, n, size = 120) => Array.from({ length: n }, (_, k) => JSON.stringify({ type: 'assistant', uuid: `${tag}-${k}`, timestamp: new Date(1788580000000 + k * 1000).toISOString(), message: { id: `msg_${tag}_${k}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `${tag} ${k} ` + 'r'.repeat(size) }] } })).join('\n') + '\n';
        const loaded = (sid, w, { shown = false } = {}) => {
          const frames = [], p = { readyState: 1, frames, send: (t) => frames.push(JSON.parse(t)), __attachLatest: new Map([[sid, 1]]) };
          const s = { backend: 'claude', mode: 'chat', name: sid, claudeSessionId: 'c-' + sid, cwd: '/srv/stand-in', buffer: ringOf(sid, 3), clients: new Map([[p, { caps: LETC }]]), _normalizer: mgr(w), _historyLoaded: true, _loadedAt: CLK - 60 * MINS,
            _shown: shown ? { by: new Set([p]), endAt: 0, startAt: CLK - 5 * MINS } : { by: new Set(), endAt: CLK - 30 * MINS, startAt: CLK - 40 * MINS } };
          return { s, p };
        };
        const ringDrawn = (sid, w) => ({ backend: 'claude', mode: 'chat', name: sid, claudeSessionId: 'c-' + sid, cwd: '/srv/stand-in', buffer: '', clients: new Map(), _normalizer: mgr(w), _historyLoaded: false, _historyNotLoaded: 'not_shown', _ringChars: w, _ringAt: CLK - 60 * MINS });
        const reader = (s0, id, o) => new SSm.SessionMessages(s0, id, { buffersDir: scratchDir, ringOnly: !!(o && o.ringOnly === true) });   // THE ring reader (the parse of the output ring)
        const wireTo = (HRx, sessions) => HRx.wire({ activeSessions: sessions, createSessionMessages: reader, harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory, serverSetting: () => undefined, hosts: null });
        const runPass = async (HRx, sessions, budget, { at = CLK } = {}) => { const log = []; wireTo(HRx, sessions); HRx.setNow(() => at); HRx.setFloor(10 * MINS); HRx.setBudget(budget); HRx.setJournal((l) => log.push(l)); const r = await HRx.pass(); await turns(3); return { r, log }; };
        const BUDGET = 200 * 1048576;
        // (1) 300 ring-drawn histories within their ring (210 M characters: the held part alone past the budget) + ten loaded whole and hidden
        const world1 = () => { const m = new Map(), tens = []; for (let i = 0; i < 300; i++) m.set(`c3s2-ring-${i}`, ringDrawn(`c3s2-ring-${i}`, 700000)); for (let i = 0; i < 10; i++) { const sid = `c3s2-whole-${i}`, L = loaded(sid, 5000000); m.set(sid, L.s); tens.push(L); } return { m, tens }; };
        const W1 = world1();
        const P1 = await runPass(HR, W1.m, BUDGET);
        const tensGone = W1.tens.every((L) => L.s._historyLoaded === false && L.s._historyNotLoaded === 'not_shown' && L.p.frames.filter((f) => f.type === 'history-let-go').length === 1);
        const over1 = P1.log.filter((l) => /still over the budget/.test(l));
        const P1b = await runPass(HR, W1.m, BUDGET);   // the same figure a pass later: nothing said
        const P1c = await runPass(HR, W1.m, BUDGET, { at: CLK + 61 * MINS });   // an hour later: said again
        const idSaid = [...W1.m.keys()].some((sid) => over1.some((l) => l.includes(sid)));
        const hrSrc2 = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
        const HELDOVER = require(mcS2('c3-held-over', REPO).write('src/server/history-release.js', anchS2(hrSrc2, '  let resident = plan.loadedChars, stop = plan.stop, n = 0;\n', "  let resident = plan.loadedChars, stop = plan.stop, n = 0;\n  if (!stop && plan.heldChars > budget) stop = 'held-over';   // C3 RED: the held-over stop back\n", 'c3-held-over-back'), 'c3-held-over-back'));
        const W1r = world1();
        const P1r = await runPass(HELDOVER, W1r.m, BUDGET);
        ok(P1.r.letGo === 10 && tensGone && P1.r.stop === 'over' && P1.r.held > BUDGET && over1.length === 1 && !idSaid && /^\[history-release\] still over the budget after a pass: \d+ characters in memory of the budget \d+; \d+ of them cannot be let go now \(10 let go in this pass\)$/.test(over1[0] || '')
          && P1b.r.letGo === 0 && P1b.log.length === 0 && P1c.log.filter((l) => /still over the budget/.test(l)).length === 1
          && P1r.r.stop === 'held-over' && P1r.r.letGo === 0 && W1r.tens.every((L) => L.s._historyLoaded === true),
          `C3 SECOND FOLLOW (主开发 r9049 (1)): 300 ring-drawn histories within their ring (${P1.r.held} characters held — past the budget ${BUDGET} alone) and ten loaded whole and hidden: the TEN are let go, each page told once; the pass ends «over» and SAYS so once, by figures only (no id) — a pass later with the same figure nothing, an hour later again; RED CONTROL (a copy with the held-over stop back): none of the ten goes`,
          JSON.stringify({ r: P1.r, over: over1, again: P1b.log, hour: P1c.log.length, red: P1r.r }));
        // a hub whose SHOWN part alone is over the budget still lets go its hidden ones
        const m2 = new Map(), shownL = [], hidL = [];
        for (let i = 0; i < 5; i++) { const sid = `c3s2-shown-${i}`, L = loaded(sid, 50000000, { shown: true }); m2.set(sid, L.s); shownL.push(L); }
        for (let i = 0; i < 3; i++) { const sid = `c3s2-hid-${i}`, L = loaded(sid, 5000000); m2.set(sid, L.s); hidL.push(L); }
        const P2 = await runPass(HR, m2, BUDGET);
        ok(P2.r.letGo === 3 && hidL.every((L) => L.s._historyLoaded === false) && shownL.every((L) => L.s._historyLoaded === true && L.p.frames.length === 0) && P2.r.stop === 'over',
          `C3 SECOND FOLLOW (r9049 (1)): a hub whose SHOWN part alone is over the budget (5 × 50 M shown, the budget ${BUDGET}) still lets go of its three hidden histories; the shown ones are kept and their pages hear nothing`, JSON.stringify(P2.r));
        // (3) THE RING STAMP's ONE WRITER: the rebuild stamps at EVERY draw from the ring and clears at a whole load; the act writes none
        {
          const sid = 'c3s2-stamp', recA = makeRecords(4), recB = makeRecords(30);
          const draws = async (NZx) => {
            const x = { backend: 'claude', mode: 'chat', name: sid, claudeSessionId: 'c-' + sid, cwd: '/srv/stand-in', clients: new Map(), _normalizer: NZx.createMessageManager('claude', sid), _historyLoaded: false };
            await NZx.rebuildHistory(x, sid, recA, { notLoaded: 'not_shown' }); const a = { c: x._ringChars, at: x._ringAt, w: HWc.historyCensus([x]).chars };
            await NZx.rebuildHistory(x, sid, recB, {}); const whole = { c: x._ringChars, at: x._ringAt, loaded: x._historyLoaded };
            await NZx.rebuildHistory(x, sid, recB, { notLoaded: 'not_shown' }); const b = { c: x._ringChars, w: HWc.historyCensus([x]).chars };
            return { a, whole, b };
          };
          const D = await draws(NZ);
          const nzSrc = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
          const NOSTAMP = require(mcS2('c3-no-stamp', REPO).write('src/normalizers.js', anchS2(nzSrc, "      if (notLoaded === 'not_shown') { session._ringChars = require('./history-weight.js').historyCensus([session]).chars; session._ringAt = Date.now(); } else if (!notLoaded) { session._ringChars = null; session._ringAt = 0; }\n", '      /* C3 RED: the rebuild stamps nothing (only the act did) */\n', 'c3-no-stamp'), 'c3-no-stamp'));
          const DR = await draws(NOSTAMP);
          ok(D.a.c === D.a.w && D.a.c > 0 && D.a.at > 0 && D.whole.c === null && D.whole.at === 0 && D.whole.loaded === true && D.b.c === D.b.w && D.b.w > D.a.w
            && !/_ringChars\s*=/.test(hrSrc2.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')) && !Number.isFinite(DR.a.c) && !Number.isFinite(DR.b.c),
            `C3 SECOND FOLLOW (r9049 (3)): THE RING STAMP's ONE WRITER is the rebuild — a draw from the ring stamps the weight it was drawn at (${D.a.c}), a whole load clears it (${D.whole.c}, ${D.whole.at}), the next draw stamps afresh (${D.b.c}); the act writes none of its own; RED CONTROL (a rebuild that stamps nothing, as before): a draw leaves no stamp`, JSON.stringify({ D, red: DR }));
        }
        // B-54e3 unit 1 (主开发 r13917, lane hub-loop-stalls): THE NEVER-DRAWN CLOCK OVER A HUB — N conversations restored at boot, each
        // manager made empty and FED LIVE with NO page ever attached (no showing, no load, no ring draw). THE MEASURE: the hub's own census
        // (historyCensus, its resident characters) before the passes and after: the first pass stamps each one's moment and lets none go
        // (off screen for less than the floor), a pass past the floor lets them go to the budget. RED: the pass without its stamp (the
        // release's road) lets none go — every one's live output since its start stays resident.
        {
          const ND = 12, NDK = 220, NDBUDGET = 4 * 1048576;
          const SHOWNc = require(path.join(REPO, 'src/shown-clock.js'));
          const neverDrawn = (sid) => {
            const s = { backend: 'claude', mode: 'chat', name: sid, claudeSessionId: 'c-' + sid, cwd: '/srv/stand-in', buffer: ringOf(sid, 3), clients: new Map(), _normalizer: NZ.createMessageManager('claude', sid) };
            for (let k = 0; k < NDK; k++) NZ.feedLive(s, { type: 'assistant', uuid: `${sid}-live-${k}`, timestamp: new Date(1788600000000 + k * 1000).toISOString(), message: { id: `msg_${sid}_live_${k}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `${sid} ${k} ` + 'w'.repeat(4000) }] } });
            return s;
          };
          const measure = async (HRx, tag) => {
            const m = new Map();
            for (let i = 0; i < ND; i++) m.set(`c3nd-${tag}-${i}`, neverDrawn(`c3nd-${tag}-${i}`));
            const census = () => HWc.historyCensus([...m.values()]).chars;
            const before = census(), grown = [...m.values()].filter((s) => SHOWNc.residentKind(s, HWc.historyCensus([s]).chars) === 'grown').length;
            await runPass(HRx, m, NDBUDGET, { at: CLK });
            const mid = census(), stamped = [...m.values()].filter((s) => Number(s._unseenAt) === CLK).length;
            const p2 = await runPass(HRx, m, NDBUDGET, { at: CLK + 11 * MINS });
            const after = census(), gone = [...m.values()].filter((s) => s._historyNotLoaded === 'not_shown').length;
            return { before, grown, mid, stamped, after, gone, said: p2.log.slice(-1) };
          };
          const NDG = await measure(HR, 'cure');
          const NDNOCLOCK = require(mcS2('nd-no-stamp', REPO).write('src/server/history-release.js', anchS2(hrSrc2, '    SHOWN.noteUnseen(s, now());\n', '', "the pass without the never-drawn stamp (the release's road)"), 'nd-no-stamp'));
          const NDR = await measure(NDNOCLOCK, 'red');
          ok(NDG.grown === ND && NDG.stamped === ND && NDG.mid === NDG.before && NDG.gone >= 1 && NDG.after <= NDBUDGET && NDG.after < NDG.before
            && NDR.grown === ND && NDR.stamped === 0 && NDR.gone === 0 && NDR.after === NDR.before,
            `B-54e3 unit 1 (r13917): THE NEVER-DRAWN CLOCK over a hub of ${ND} conversations restored, fed live (${NDK} records each) with no page — THE MEASURE, the hub's own census: ${NDG.before} resident characters before, ${NDG.mid} after the first pass (each stamped at its first sight: ${NDG.stamped}; none let go inside the floor), ${NDG.after} after a pass past the floor (${NDG.gone} let go, the budget ${NDBUDGET}); RED (the pass without the stamp, the release's road): ${NDR.before} before, ${NDR.after} after, ${NDR.gone} let go — every one's live output stays resident`,
            JSON.stringify({ NDG, NDR }));
        }
        // B-54e3 (主开发 r14405), THE TRAIN FORM's OWN LEG — THE NEVER-DRAWN CLOCK (record 4424) AND THE CODEX RING READER TOGETHER, a behaviour
        // neither unit's gate read: N CODEX conversations restored, fed live with no page ever attached; the first run stamps each one's
        // moment and lets none go, a run past the floor lets them go by the codex ring reader (drawn from the ring as not loaded). REDS: the
        // codex store without its ring declaration (the release's) holds every one («harness»); the run without the never-drawn stamp (the
        // release's clock) lets none go
        {
          const N2 = 4, K2 = 220, SHOWNx = require(path.join(REPO, 'src/shown-clock.js')), CXSn = require(path.join(REPO, 'src/codex-session-store.js')), CXST2 = HREG.get('codex').store;
          const cxLine = (o) => JSON.stringify(o) + '\n';
          const cxRec = (sid, k) => ({ timestamp: new Date(Date.UTC(2026, 11, 20) + k * 1000).toISOString(), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `${sid} ${k} ` + 'w'.repeat(4000) }] } });
          const cxNever = (sid, i) => {
            const s = { backend: 'codex', mode: 'chat', name: sid, backendSessionId: `019b0000-0000-7000-8000-${String(900 + i).padStart(12, '0')}`, cwd: '/srv/stand-in', buffer: [0, 1, 2].map((k) => cxLine(cxRec(sid, 1000 + k))).join(''), clients: new Map(), _normalizer: NZ.createMessageManager('codex', sid) };
            for (let k = 0; k < K2; k++) NZ.feedLive(s, cxRec(sid, k));
            return s;
          };
          const cxReader = (s0, id, o) => new CXSn.CodexSessionMessages(s0, id, { buffersDir: scratchDir, ringOnly: !!(o && o.ringOnly === true) });
          const cxRun = async (HRx, m, at) => { HRx.wire({ activeSessions: m, createSessionMessages: cxReader, harnessOf: HREG.get, rebuildHistory: NZ.rebuildHistory, serverSetting: () => undefined, hosts: null }); HRx.setNow(() => at); HRx.setFloor(10 * MINS); HRx.setBudget(1); HRx.setJournal(() => { }); const r = await HRx.pass(); await turns(3); return r; };
          const cxMeasure = async (HRx, tag, { declared = true } = {}) => {
            const m = new Map(); for (let i = 0; i < N2; i++) m.set(`cxnd-${tag}-${i}`, cxNever(`cxnd-${tag}-${i}`, i));
            const kept = CXST2.ringReader; if (!declared) CXST2.ringReader = undefined;
            try {
              const census = () => HWc.historyCensus([...m.values()]).chars;
              const before = census(), grown = [...m.values()].filter((s) => SHOWNx.residentKind(s, HWc.historyCensus([s]).chars) === 'grown').length;
              const p1 = await cxRun(HRx, m, CLK);
              const stamped = [...m.values()].filter((s) => Number(s._unseenAt) === CLK).length;
              const p2 = await cxRun(HRx, m, CLK + 11 * MINS);
              const after = census(), gone = [...m.values()].filter((s) => s._historyNotLoaded === 'not_shown').length;
              return { before, grown, stamped, first: p1.letGo || 0, letGo: p2.letGo || 0, stop: p2.stop, after, gone };
            } finally { CXST2.ringReader = kept; HRx.setNow(null); HRx.setBudget(null); HRx.setJournal(null); HRx.setFloor(null); }
          };
          const CXG = await cxMeasure(HR, 'cure');
          const CXR1 = await cxMeasure(HR, 'red-store', { declared: false });
          const CXNOCLOCK = require(mcS2('cxnd-no-stamp', REPO).write('src/server/history-release.js', anchS2(hrSrc2, '    SHOWN.noteUnseen(s, now());\n', '', "the run without the never-drawn stamp (the release's clock)"), 'cxnd-no-stamp'));
          const CXR2 = await cxMeasure(CXNOCLOCK, 'red-clock');
          ok(CXG.grown === N2 && CXG.stamped === N2 && CXG.first === 0 && CXG.gone === N2 && CXG.after < CXG.before
            && CXR1.grown === N2 && CXR1.gone === 0 && CXR1.after === CXR1.before && CXR2.grown === N2 && CXR2.stamped === 0 && CXR2.gone === 0 && CXR2.after === CXR2.before,
            `B-54e3 (主开发 r14405) THE CLOCK AND THE CODEX RING READER TOGETHER: ${N2} codex conversations restored and fed live with no page (${CXG.before} resident characters, each «grown») — stamped at the first run (${CXG.stamped}, none let go), let go past the floor by the ring reader (${CXG.gone} drawn from the ring, ${CXG.after} characters after); REDS: the codex store without its declaration lets none go (${CXR1.gone}), the run without the never-drawn stamp lets none go (${CXR2.gone})`,
            JSON.stringify({ CXG, CXR1, CXR2 }));
        }
        // THE PACE (r9049 (1)): one act, then the loop's turn — the loop's LONGEST TURN (a setImmediate chain's widest gap) in one act at
        // the ring's bound (its parse by the real ring reader, then its rebuild) and in a first pass over 300 candidates
        {
          const loopWatch = () => { let last = performance.now(), max = 0, on = true; const tick = () => { const t = performance.now(); if (t - last > max) max = t - last; last = t; if (on) setImmediate(tick); }; setImmediate(tick); return () => { on = false; return Math.max(max, performance.now() - last); }; };   // the trailing gap too: a stretch no tick ever reached is a turn
          let bigRing = '';
          for (let k = 0; bigRing.length < 750000; k++) bigRing += JSON.stringify({ type: 'assistant', uuid: `pace-${k}`, timestamp: new Date(1788590000000 + k * 1000).toISOString(), message: { id: `msg_pace_${k}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `pace ${k} ` + 'q'.repeat(4900) }] } }) + '\n';
          const sid = 'c3s2-pace-ring', L = loaded(sid, 3000000); L.s.buffer = bigRing;
          wireTo(HR, new Map([[sid, L.s]])); HR.setNow(() => CLK); HR.setFloor(10 * MINS); HR.setBudget(1); HR.setJournal(() => { });
          const a0 = performance.now(), stopA = loopWatch(); const rA = await HR.releaseHistory(L.s, sid); const actMax = stopA(), actMs = performance.now() - a0;
          const mP = new Map(); for (let i = 0; i < 300; i++) { const id = `c3s2-pace-${i}`; mP.set(id, loaded(id, 1000000).s); }
          wireTo(HR, mP);
          const p0 = performance.now(), stopP = loopWatch(); const rP = await HR.pass(); const passMax = stopP(), passMs = performance.now() - p0;
          C3_PACE = `C3's act at the ring's bound (${bigRing.length} characters) held the loop ${actMax.toFixed(1)} ms at most (${actMs.toFixed(0)} ms whole); a first pass over 300 candidates: its longest turn ${passMax.toFixed(1)} ms, ${rP.letGo} let go in ${passMs.toFixed(0)} ms`;
          ok(rA.done === true && rA.kind === 'loaded' && L.s._historyLoaded === false && L.s._ringChars > 700000 && actMax < 250 && rP.letGo === 300 && passMax < 250,
            `C3 SECOND FOLLOW (r9049 (1)) THE PACE: ${C3_PACE} — no turn past the law's 250 ms`, JSON.stringify({ rA: { done: rA.done, kind: rA.kind, why: rA.why }, ring: L.s._ringChars, rP, actMax, passMax }));
        }
        HR.setNow(null); HR.setBudget(null); HR.setJournal(null); HR.setFloor(null);
      }
      // ── ONE ROAD FOR OLDER MESSAGES (主开发 r17789 (8)): the attach answer says no road any more. A page of before the update, which says the word «history-at» and reads that answer,
      // finds none and goes on by the places of the hub's list; the real attach, asked with the word and without it ──
      {
        const answerOf = async (tag, caps) => {
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
          const R = rigB(WSH, 1, tag, { backend: 'claude' }), sid = R.sids[0], A = R.connect();
          A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps, shown: false }));
          const got = await until(() => R.attached(A, sid).length === 1, 4000), f = R.attached(A, sid)[0] || {};
          return got ? [f.type, 'historyAt' in f] : 'no-answer';
        };
        const said = [await answerOf('one-road-word', [...SHOW_CAPS, 'history-at']), await answerOf('one-road-none', SHOW_CAPS)];
        ok(said.every((x) => JSON.stringify(x) === JSON.stringify(['attached', false])), `one road: the attach answer names none, to a page that says the word and to one that does not — ${JSON.stringify(said)}`, JSON.stringify(said));
        // A CONVERSATION THIS HUB BEGAN IS HELD FROM ITS FIRST LINE BEFORE ANY STAMP SAYS SO (主开发 r17893): a person's window of it, attached for real, looks at no file and starts no walk. One gone on with here (`_bornHere` false) has
        // its file looked at. RED: a copy of the attach that hands no such word looks at the file of both. …AND THE ANSWER HAS GONE BY THEN (主开发 r18081): the walk is begun with the «attached» frame written, RED: a copy with that line above the send
        const TSw = require(path.join(REPO, 'src/transcript-service.js')), CXw = require(path.join(REPO, 'src/adapters/codex.js')), realAttachWalk = TSw.attachWalk, realConvert = CXw.transcriptConvertAsync;
        const walked = async (WSHx, tag, born) => {
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); const whys = [], gone = []; let passes = 0, answers = () => -1;
          TSw.attachWalk = async (...a) => { gone.push(answers()); const r = await realAttachWalk(...a); whys.push(r.why || 'walked'); return r; }; CXw.transcriptConvertAsync = (fp, b, q, o) => { if (q && q.kind === 'pass') passes++; return realConvert(fp, b, q, o); };
          try {
            const R = rigB(WSHx, 1, tag, { backend: 'claude' }), sid = R.sids[0], s = R.sessions.get(sid), A = R.connect(); answers = () => R.attached(A, sid).length; s._historyLoaded = true; s._bornHere = born; s._normalizer.recordsFromStart = true;
            A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS, seen: true }));
            const got = await until(() => R.attached(A, sid).length === 1 && whys.length === 1, 4000);
            return `${got ? whys.join() : 'no-answer'}, ${passes} walks, answers gone by then: ${gone.join()}`;
          } finally { TSw.attachWalk = realAttachWalk; CXw.transcriptConvertAsync = realConvert; }
        };
        const WSsrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), WALK = WSsrc.split('\n').find((l) => l.includes(".attachWalk({ backend: session.backend || 'claude',")), SEND = '              ws.send(attachedFrameText(livePayload, resume,';
        const EARLY = MC.load('src/ws-handler.js', anchored(anchored(WSsrc, `${WALK}\n`, '', 'the live walk behind its answer'), SEND, `${WALK}\n${SEND}`, 'the live answer'), 'walk-first');
        const UNBORN = MC.load('src/ws-handler.js', anchored(WSsrc, "(require('./server/card-lines.js').bornHere(session) ? { byte: 0 } : null)", 'null', 'no word of a conversation begun here'), 'born-unsaid');
        const w = [await walked(WSH, 'born', true), await walked(WSH, 'gone-on', false), await walked(UNBORN, 'born-red', true), await walked(EARLY, 'walk-first', true)];
        ok(w[0] === 'held-whole, 0 walks, answers gone by then: 1' && w[1] === 'no-file, 0 walks, answers gone by then: 1' && w[2] === 'no-file, 0 walks, answers gone by then: 1' && w[3] === 'held-whole, 0 walks, answers gone by then: 0', `a conversation this hub began, attached for real: «${w[0]}», its file not looked at; one gone on with: looked at («${w[1]}») — REDS: the attach does not say it: «${w[2]}»; the walk begun above the answer: «${w[3]}»`, JSON.stringify(w));
        // …AND SO ARE THE LINES OF THE CARDS A LOAD MADE (主开发 r18268): asked for behind the answer, at each attach, never waited for (here the asking never ends). RED: a copy with that line above the send
        const CLx = require(path.join(REPO, 'src/server/card-lines.js')), realLoad = CLx.loadLines, LAID = WSsrc.split('\n').find((l) => l.includes(".loadLines(session)"));
        const laidAt = async (WSHx, tag) => {
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2); const gone = []; let answers = () => -1; CLx.loadLines = (s) => { gone.push(answers()); return new Promise(() => { }); };
          try { const R = rigB(WSHx, 1, tag, { backend: 'claude' }), sid = R.sids[0], A = R.connect(); answers = () => R.attached(A, sid).length; R.sessions.get(sid)._historyLoaded = true;
            for (const n of [1, 2]) { A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: n, caps: SHOW_CAPS, seen: true })); if (!await until(() => R.attached(A, sid).length === n && gone.length === n, 4000)) return `no answer ${n}: ${gone.join()}`; }
            return gone.join(); } finally { CLx.loadLines = realLoad; }
        };
        const LAIDFIRST = MC.load('src/ws-handler.js', anchored(anchored(WSsrc, `${LAID}\n`, '', 'the load\'s lines behind the answer'), SEND, `${LAID}\n${SEND}`, 'the live answer'), 'lines-first'), l = [await laidAt(WSH, 'lines-behind'), await laidAt(LAIDFIRST, 'lines-first')];
        ok(l[0] === '1,2' && l[1] === '0,1', `the lines of a load's cards are asked for with the answer gone, each time: «${l[0]}» — RED (above it): «${l[1]}»`, JSON.stringify(l));
        // THE ANSWER IS MADE IN A TURN OF ITS OWN (主开发 r18380, row B-88e9): the last stretch of a long reading, what the answer asks of every record, and the answer each hold the loop a while; in one turn everybody else waited for all three.
        // Told in turns of the loop: how many lie between the history standing and the records being asked, and between that and the answer. Whoever ends in one of them gets no answer. RED: a copy without the turns; one that waits behind its look at who still lives
        const APART = WSsrc.split('\n').find((x) => x.includes('await nextTurn(); if (typeof sm.askAhead')), LIVES = '                // A kill / CLI exit can land during the (now non-blocking)\n', DRAWN = '                // B-54e3 unit 7 (主开发 r15241): DRAWN';
        const inTurns = async (WSHx, tag, { ahead = true, act = null, when = 'second' } = {}) => {   // `act`: what comes in one of the two waits, the first or the second
          LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
          let turn = 0, on = true, stood = null, asked = null, sent = null; const tick = () => { turn++; if (on) setImmediate(tick); };
          const R = rigB(WSHx, 1, tag, { full: makeRecords(40), ahead: ahead ? () => { asked = turn; if (act && when === 'second') act(R, A); } : null }), sid = R.sids[0], s = R.sessions.get(sid), A = R.connect(), send = A.sock.send;
          let loaded = false; Object.defineProperty(s, '_historyLoaded', { configurable: true, get: () => loaded, set: (v) => { if (v && stood === null) { stood = turn; if (act && when === 'first') setImmediate(() => act(R, A)); } loaded = v; } });
          A.sock.send = (t) => { const f = JSON.parse(t); if (f.type === 'attached' || f.code === 'ended-during-attach') sent = sent || { f, turn }; send(t); };
          setImmediate(tick);
          try { await A.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: 1, caps: SHOW_CAPS, seen: true })); await until(() => sent !== null, act ? 50 : 4000); } finally { on = false; }
          const ask = asked === null ? 'not asked' : asked - stood > 0 ? 'asked apart' : 'asked at once', left = `${R.sessions.has(sid) ? `${s.clients.size} window(s), ` : ''}${LLQ.stats().slots} slots`;
          if (!sent || stood === null) return `no answer, ${ask}, ${left}`;
          return `${sent.f.type === 'attached' ? ((sent.f.messages || []).length > 0 ? 'its cards' : 'no card') : sent.f.code}, ${ask}, ${sent.turn - (asked === null ? stood : asked) > 0 ? 'answered apart' : 'answered at once'}${act ? `, ${left}` : ''}`;
        };
        const ends = (R) => R.sessions.delete(R.sids[0]), closes = (R, A) => { A.sock.readyState = 3; A.h.close(); }, GONE = '              if (ws.readyState !== WS_OPEN) break;   // r6974 belt: a socket gone meanwhile gets no answer text built\n';
        const JOINED = MC.load('src/ws-handler.js', anchored(WSsrc, `${APART}\n`, '', 'the answer behind the reading'), 'answer-joined'), LATE = MC.load('src/ws-handler.js', anchored(anchored(WSsrc, `${APART}\n${LIVES}`, LIVES, 'its turns'), DRAWN, `${APART}\n${DRAWN}`, 'behind the look'), 'answer-late');
        const at = [await inTurns(WSH, 'own-turn'), await inTurns(WSH, 'own-turn-plain', { ahead: false }), await inTurns(JOINED, 'joined'), await inTurns(LATE, 'late-ended', { act: ends })];
        ok(at[0] === 'its cards, asked apart, answered apart' && at[1] === 'its cards, not asked, answered apart' && at[2] === 'its cards, not asked, answered at once' && at[3].startsWith('its cards, asked apart'),
          `a window's answer has a turn of the loop to itself, and what it asks of every record another («${at[0]}»); a reader that cannot be asked ahead: «${at[1]}» — RED (no turn between): «${at[2]}»; (its turns behind the look at who lives) «${at[3]}», of a conversation that ended in one of them`, JSON.stringify(at));
        const UNLOOKED = MC.load('src/ws-handler.js', anchored(WSsrc, GONE, '', 'the look at the window before its answer'), 'window-unlooked'), away = [];
        for (const when of ['first', 'second']) away.push(await inTurns(WSH, `ended-${when}`, { act: ends, when }), await inTurns(WSH, `closed-${when}`, { act: closes, when }), await inTurns(UNLOOKED, `unlooked-${when}`, { act: closes, when }));
        ok([0, 3].every((k) => away[k] === 'ended-during-attach, asked apart, answered apart, 0 slots') && [1, 4].every((k) => away[k] === 'no answer, asked apart, 0 window(s), 0 slots') && [2, 5].every((k) => away[k].startsWith('its cards')),
          `in either of the two waits: a conversation that ends gets its word and no answer, a window that is closed gets none and stands nowhere, and no load is held («${away[0]}», «${away[1]}») — RED (the window not looked at before its answer): «${away[2]}»`, JSON.stringify(away));
      }
    } finally { H.store.warmTranscript = realWarm.t; H.store.warmTaskState = realWarm.s; }
  }

  // STAGE B (its ten lines, 4 — memo 1 law 6): THE PER-REQUEST ROAD PASSES THE LOAD LINE. The history route's view (src/transcript-
  // service.js view(): page / turnmap / search) of a conversation not loaded reads its whole tail into the main heap: one page asking
  // 20 views of 10 conversations at once (two requests each) — never more than 2 in the making, ONE read a conversation (the second
  // request joins the first's flight), all 20 answered, the line empty after. REDS: the release's road (no line handed: all 10 reads
  // at once) and a copy without the flight (the second request of a conversation reads its tail again: 20 reads)
  {
    const TSsrc = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
    const TS = require(path.join(REPO, 'src/transcript-service.js'));
    const noFlight = MC.load('src/transcript-service.js', anchored(TSsrc, 'flying = flights.get(key);', 'flying = null;   // STAGE B RED: no flight', 'stage B red: no flight'), 'no-flight');
    const viewScene = async (TSx, line, tag) => {
      LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
      const gates = new Map(), cnt = { reads: 0, open: 0, peak: 0 };
      const gate = (id) => { if (!gates.has(id)) { let r; const p = new Promise((x) => { r = x; }); gates.set(id, { p, r }); } return gates.get(id); };
      const svc = TSx.createTranscriptService({ activeSessions: new Map(), hosts: null, ...(line ? { loadLine: line } : {}),
        createSessionMessages: (shape) => ({ raw: () => [], async rawAsync() { cnt.reads++; cnt.open++; cnt.peak = Math.max(cnt.peak, cnt.open); await gate(shape.backendSessionId).p; cnt.open--; } }) });
      const ids = Array.from({ length: 10 }, (_, i) => `vw-${tag}-${i}`);
      const asks = ids.flatMap((id) => [0, 1].map(() => svc.page({ backend: 'opencode', sessionId: id, cwd: '/srv/stand-in' }, { offset: 0, limit: 5 })));
      await until(() => cnt.reads >= (line ? 2 : 10), 4000); await turns(20);
      const first = { reads: cnt.reads, inMaking: LLQ.stats().inMaking, waiting: LLQ.stats().waiting };
      let settled = false, peakLine = 0; const done = Promise.all(asks); done.then(() => { settled = true; }, () => { settled = true; });
      await until(() => { for (const g of gates.values()) g.r(); peakLine = Math.max(peakLine, LLQ.stats().inMaking); return settled; }, 8000);
      const out = await done.catch(() => []);
      return { first, peak: cnt.peak, peakLine, reads: cnt.reads, answered: out.filter((x) => x && Array.isArray(x.messages)).length, after: LLQ.stats() };
    };
    const vOn = await viewScene(TS, LLQ, 'on'), vOff = await viewScene(TS, null, 'off'), vNoFlight = await viewScene(noFlight, LLQ, 'no-flight');
    ok(vOn.first.reads === 2 && vOn.first.inMaking === 2 && vOn.first.waiting === 8 && vOn.peak <= 2 && vOn.peakLine <= 2 && vOn.reads === 10 && vOn.answered === 20 && vOn.after.slots === 0 && vOn.after.waiting === 0,
      'STAGE B, THE PER-REQUEST ROAD: one page asked 20 views of 10 conversations not loaded at once — 2 reads started, 8 conversations waited in the hub\'s line, never more than 2 in the making; ONE read a conversation (the second request joined its flight); all 20 answered; the line empty after', JSON.stringify(vOn));
    ok(vOff.first.reads === 10 && vOff.peak === 10 && vOff.answered === 20, `RED CONTROL (the release's road — no line handed): all ${vOff.first.reads} reads in the making at once`, JSON.stringify(vOff.first));
    ok(vNoFlight.reads === 20 && vNoFlight.answered === 20, `RED CONTROL (a copy without the flight): the second request of each conversation read its tail again — ${vNoFlight.reads} reads for 10 conversations`, JSON.stringify({ reads: vNoFlight.reads }));
  }

  // ── STAGE B's ROUND (主开发 r7927): THE SEAM BETWEEN A RING REBUILD AND A FULL ONE WHILE ONE OF THEM IS IN FLIGHT ──────────────────
  // THE LAW: (1) an attach's answer is built only from a SETTLED history — every attach, hidden or shown, joins a rebuild of its
  // conversation in flight before it reads anything of it; (2) a SHOWN attach is never answered by a RING rebuild — after the join, one
  // whose conversation is still not loaded loads it (its own read, its own rebuild). Each scene is formed by a hold PLACED IN THE
  // REBUILD CHAIN (the plant holds ONE named rebuild's conversion: its turn of the hub's one chain, every rebuild behind it waits) or by
  // a held read — never by load, never by a sleep; a join is SEEN by a witness on the conversation's rebuild promise (each await of it
  // counted). The page is its frames as src/lib/chat-view.js folds them: an `attached` slab replaces the window, `slab:'held'` keeps it
  // and applies the replay, a `msg` create adds one card; a shown re-attach sends `sinceSeq` / `sinceEpoch` from what it holds. REDS: the
  // attach as a3f787d25 had it (a copy of src/ws-handler.js with the cure's lines taken out), and each piece alone.
  {
    const H = require(path.join(REPO, 'src/harnesses')).get('claude');
    const realWarm = { t: H.store.warmTranscript, s: H.store.warmTaskState };
    H.store.warmTranscript = async () => true; H.store.warmTaskState = async () => true;
    const { MessageWindow } = require(path.join(REPO, 'src/message-window.js'));
    const realConvert = MessageWindow.prototype.convertHistoryAsync;
    const kinds = new WeakMap();   // a records array the stand-in reader handed → 'ring' | 'full'
    let hold = null; const holds = [];
    const placeHold = (kind) => { let r; const p = new Promise((x) => { r = x; }); hold = { kind, entered: false, p, open: () => r() }; holds.push(hold); return hold; };
    const openAll = () => { hold = null; for (const h of holds.splice(0)) h.open(); };
    MessageWindow.prototype.convertHistoryAsync = async function (records, opts) {   // THE PLANT: the named rebuild's conversion waits on its hold
      const h = hold;
      if (h && !h.entered && kinds.get(records) === h.kind) { h.entered = true; await h.p; }
      return realConvert.call(this, records, opts);
    };
    const SHOW_CAPS = ['op-seq', 'history-on-show'];
    const { createSessionBroadcast } = require(path.join(REPO, 'src/server/session-broadcast.js'));
    // a seam message is a whole turn — its answer and its result (a live assistant record with no result after it is a STREAM: the next
    // one replaces its text, as the CLI's partials do)
    // (r8028: the second is a STREAMING turn — two partial records of ONE message id, then its full text, then its result: the stream rule
    // edits the one card, drawn once with its final words)
    const seamRec = (k, streamed = k === 2) => [
      ...(streamed ? [`seam mes`, `seam message ${k} (so f`].map((text, i) => ({ type: 'assistant', uuid: `seam-${k}-p${i}`, timestamp: new Date(1788700000000 + k * 1000 + i).toISOString(), message: { id: `msg_seam_${k}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } })) : []),
      { type: 'assistant', uuid: `seam-${k}`, timestamp: new Date(1788700000100 + k * 1000).toISOString(), message: { id: `msg_seam_${k}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `seam message ${k}` }] } },
      { type: 'result', subtype: 'success', timestamp: new Date(1788700000500 + k * 1000).toISOString(), duration_ms: 10, total_cost_usd: 0 }];
    const rigS = (WSHx, tag, { host = null } = {}) => {
      const sid = `seam-${tag}`, transcript = makeRecords(6), RING = 10, cnt = { ring: 0, full: 0, reads: 0, ringRaws: 0, fetches: 0 }, doors = {};   // doors: holds the WALK places at the reader's awaits (r8028)
      const atDoor = async (name) => { const g = doors[name]; if (g && !g.used) { g.used = true; g.entered = true; await g.p; } };
      let readGate = null;
      const handed = (arr, kind) => { kinds.set(arr, kind); return arr; };
      const reader = (s0, id, opts) => {
        const ringOnly = !!(opts && opts.ringOnly === true);
        if (ringOnly) cnt.ring++; else cnt.full++;
        return { _read: false,
          raw() { if (ringOnly) { cnt.ringRaws++; return handed(transcript.slice(-RING), 'ring'); } return handed(transcript.slice(), 'full'); },   // the ring: the newest records alone
          async rawAsync() { if (ringOnly) { await atDoor('reader'); return []; } if (this._read) return []; cnt.reads++; this._read = true; const g = readGate; if (g) { g.entered = true; await g.p; } return []; },
          async loadWrapperMeta() { if (ringOnly) await atDoor('side'); },   // the real readers' side-file read (src/attach-read.js readSideFile, bounded 5 s)
          chatStatus: () => ({ model: ringOnly ? 'model-of-the-ring' : 'model-of-the-transcript' }), wrapperMeta: () => ({}), activePendingPermissions: () => ({}), taskState: () => null, isStreaming: false, notLoaded: null, fromStart: true };
      };
      const sessions = new Map(), BC = createSessionBroadcast({ event() { }, log: { warn() { } } });
      const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: scratchDir, SOCKETS_DIR: scratchDir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
        broadcastActiveSessions() { }, broadcastToSession: BC.broadcastToSession, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: reader,
        ...(host ? { hosts: { fetchTranscript: async () => { cnt.fetches++; await atDoor('fetch'); } } } : {}) }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
      const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
      WSHx.registerWsHandler(wss, ctx);
      const session = { backend: 'claude', mode: 'chat', claudeSessionId: 'cl-' + sid, cwd: '/srv/stand-in', buffer: '', name: sid, clients: new Map(), _normalizer: createMessageManager('claude', sid), _historyLoaded: false, _normEpoch: 1, ...(host ? { host } : {}) };
      session._normalizer.onOp((op) => BC.broadcastToSession(session, sid, { type: 'msg', sessionId: sid, ...op }));   // as boot-restore wires it (the rebuild carries the listener over)
      sessions.set(sid, session);
      const say = (recs) => { for (const rec of [].concat(recs)) { if (!/-p\d+$/.test(rec.uuid || '')) transcript.push(rec); feedLive(session, rec); } };   // the CLI writes it to the transcript AND the hub takes it live (a stream's partial records never reach the transcript)
      const connect = () => { const h = {}, frames = []; const sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wss.clients.add(sock); on.connection(sock); return { sock, h, frames }; };
      let aid = 0;
      const attach = (c, { shown = true, since = null } = {}) => { const id = ++aid; c.h.message(JSON.stringify({ type: 'attach', sessionId: sid, attachId: id, caps: SHOW_CAPS, ...(shown ? {} : { shown: false }), ...(since ? { sinceSeq: since.seq, sinceEpoch: since.epoch } : {}) })); return id; };
      const answer = (c, id) => c.frames.find((f) => f.type === 'attached' && f.sessionId === sid && f.attachId === id) || null;
      const gateRead = () => { let r; const p = new Promise((x) => { r = x; }); const g = { entered: false, p, open: () => { if (readGate === g) readGate = null; r(); } }; readGate = g; return g; };
      const witness = () => { const real = session._rebuildPromise, w = { joins: 0 }; if (real) session._rebuildPromise = { then: (a, b) => { w.joins++; return real.then(a, b); } }; return w; };
      const page = (c) => {   // the window as the page folds its frames
        let view = null, seq = null, epoch = null, cause = null; const twice = [];
        const add = (f) => {
          if (f.op === 'create' && f.message && view) { if (view.some((m) => m.id === f.message.id)) twice.push(f.message.id); else view.push(f.message); }
          else if (f.op === 'edit' && f.id && f.fields && view) { const m = view.find((x) => x.id === f.id); if (m) Object.assign(m, f.fields); }   // the page applies an edit to its card
          if (typeof f.seq === 'number') seq = f.seq;
        };
        for (const f of c.frames) {
          if (f.sessionId !== sid) continue;
          if (f.type === 'attached') { if (f.slab === 'held') { for (const x of f.replay || []) add(x); } else view = (f.messages || []).slice(); seq = f.opSeq; epoch = f.normEpoch; cause = f.historyNotLoaded || null; }
          else if (f.type === 'msg') add(f);
        }
        const ids = (view || []).map((m) => m.id), at = (k) => (view || []).map((m, i) => (Array.isArray(m.content) && m.content.some((b) => b && b.text === `seam message ${k}`) ? i : -1)).filter((i) => i >= 0);   // the FINAL words exactly
        return { ids, n: ids.length, seq, epoch, cause, twice, at };
      };
      const whole = () => session._normalizer.messages.map((m) => m.id);
      const settled = () => until(() => !session._rebuildPromise, 8000);
      return { sid, session, sessions, cnt, doors, say, connect, attach, answer, gateRead, witness, page, whole, settled, RING };
    };
    const seamOk = (pg) => [1, 2, 3].every((k) => pg.at(k).length === 1) && pg.at(1)[0] < pg.at(2)[0] && pg.at(2)[0] < pg.at(3)[0] && pg.twice.length === 0;
    const wshText = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const TOP = ['\n              if (session._rebuildPromise) {\n', '\n              if (false) {   // RED: no join at the top\n'];
    const LOOP = [['\n                    for (let j = 0; session._rebuildPromise && j < 8; j++)', '\n                    for (let j = 0; false; j++)   /* RED: no join at the rebuild call */'], ['if (!session._historyLoaded && !settleSaid && !(asShort && !anew && SHORT.owed(session))) await rebuildHistory(session, data.sessionId, sm.raw(),', 'await rebuildHistory(session, data.sessionId, sm.raw(),'],
      ["if (session._rebuildPromise) settleSaid = settleSpent(data.sessionId, 'the shown load');", "/* RED: as a3f787d25 — no spent-rounds answer */"]];   // (the a3f787d25 form: the rebuild call's own reply taken as the answer)
    const SETTLE = ['              if (session._rebuildPromise && !settleSaid) {\n', '              if (false) {   // RED: no settle before the answer (r8028)\n'];
    const CAUSE = ['if (hidden && (!session._historyNotLoaded || unlookedLetGo(session))) {', "if (hidden && session._historyNotLoaded !== 'not_shown') {   // RED: the ring rebuild over another page's cause"];
    const MODEL = ['if (!chatStatus.fromRing) session._transcriptModel =', 'session._transcriptModel =   /* RED: the ring writes the model */'];
    const a3f = copy('stage-b-a3f787d25', [TOP, ...LOOP, CAUSE, MODEL, SETTLE]), noLoop = copy('stage-b-no-call-join', LOOP);   // (r8028: the settle before the answer now catches M1 too — its red is a3f787d25's form; the walk's red pins the settle alone)

    // M1 — TWO PAGES: page C's window off-screen (its ring rebuild, not_shown); page A SHOWS it (a full rebuild, HELD in the chain); page
    // B attaches it hidden during the hold. The law: B joins and is answered from the settled history; B's LATER SHOW (its cheap ask,
    // then its shown re-attach from its own seq and epoch) holds the whole history, once, in order.
    const m1 = async (WSHx, tag) => {
      LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
      const R = rigS(WSHx, tag), C = R.connect(), A = R.connect(), B = R.connect();
      try {
        const c1 = R.attach(C, { shown: false });
        const cOk = await until(() => !!R.answer(C, c1));
        const h = placeHold('full');
        const a1 = R.attach(A);
        const held = await until(() => h.entered);
        const W = R.witness();
        const b1 = R.attach(B, { shown: false });
        const formed = held && await until(() => !!R.answer(B, b1) || W.joins >= 1);
        const bDuring = !!R.answer(B, b1);
        h.open();
        const done = await until(() => !!R.answer(A, a1) && !!R.answer(B, b1));
        const bf = R.answer(B, b1) || {};
        B.h.message(JSON.stringify({ type: 'history-ask', sessionId: R.sid }));
        const ready = await until(() => B.frames.some((f) => f.type === 'history-ready' && f.sessionId === R.sid));
        const before = R.page(B);
        const b2 = R.attach(B, { since: { seq: before.seq, epoch: before.epoch } });
        const shown = await until(() => !!R.answer(B, b2));
        const b2f = R.answer(B, b2) || {}, pg = R.page(B), wh = R.whole();
        return { cOk, formed, joins: W.joins, bDuring, done, ready, shown, first: { cause: bf.historyNotLoaded || null, n: (bf.messages || []).length, epoch: bf.normEpoch }, second: { held: b2f.slab === 'held', cause: b2f.historyNotLoaded || null }, page: { n: pg.n, cause: pg.cause, twice: pg.twice.length }, same: JSON.stringify(pg.ids) === JSON.stringify(wh), whole: wh.length, epoch: R.session._normEpoch, reads: R.cnt.reads };
      } finally { openAll(); await R.settled(); }
    };
    // M2 + THE SEAM — a SHOWN ask behind a RING rebuild in flight, (top) the ring rebuild already running when the shown attach
    // arrives (its own page's window had been off-screen), (call) another page's hidden attach starting it while the shown attach's own
    // read waits (a held read): the shown attach meets it at its rebuild call. A message arrives between the hidden attach and the shown
    // load, a turn streams while the load is held, and one more after the answer: the window ends LOADED (no cause), the whole history,
    // each message exactly once and in order.
    const m2 = async (WSHx, tag, at) => {
      LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
      const R = rigS(WSHx, tag), P = R.connect(), Q = R.connect();
      try {
        let ringHold, W, s1, ringIn;
        if (at === 'top') {
          ringHold = placeHold('ring');
          R.attach(P, { shown: false });
          ringIn = await until(() => ringHold.entered);
          W = R.witness();
          R.say(seamRec(1));
          s1 = R.attach(P);
        } else {
          const g = R.gateRead();
          s1 = R.attach(P);
          const readIn = await until(() => g.entered);
          ringHold = placeHold('ring');
          R.attach(Q, { shown: false });
          ringIn = readIn && await until(() => ringHold.entered);
          W = R.witness();
          R.say(seamRec(1));
          g.open();
        }
        const fullHold = placeHold('full');
        const formed = ringIn && await until(() => W.joins >= 1);
        ringHold.open();
        const fullIn = await until(() => fullHold.entered || !!R.answer(P, s1));
        R.say(seamRec(2));
        fullHold.open();
        const answered = await until(() => !!R.answer(P, s1));
        R.say(seamRec(3));
        await until(() => R.page(P).at(3).length >= 1);
        const sf = R.answer(P, s1) || {}, pg = R.page(P), wh = R.whole();
        return { formed, joins: W.joins, fullIn: fullIn && fullHold.entered, answered, cause: sf.historyNotLoaded || null, n: pg.n, whole: wh.length, same: JSON.stringify(pg.ids) === JSON.stringify(wh), seam: seamOk(pg), at: [1, 2, 3].map((k) => pg.at(k)), twice: pg.twice.length, loaded: !!R.session._historyLoaded, reads: R.cnt.reads, ring: R.RING };
      } finally { openAll(); await R.settled(); }
    };
    // THE SMALLS: (model) a hidden attach writes no transcript model from the ring's status; (cause) a hidden attach's ring rebuild
    // never replaces a cause another page waits on (its code and its retry time)
    const smalls = async (WSHx, tag) => {
      LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
      const R = rigS(WSHx, tag + '-m'), P = R.connect();
      R.session._transcriptModel = 'model-held-before';
      const p1 = R.attach(P, { shown: false });
      await until(() => !!R.answer(P, p1));
      const hiddenModel = R.session._transcriptModel;
      const p2 = R.attach(P);
      await until(() => !!R.answer(P, p2));
      const shownModel = R.session._transcriptModel;
      await R.settled();
      const S = rigS(WSHx, tag + '-c'), Q = S.connect(), info = { storageHung: false, retryAt: 1788800000000, readerGone: false, readerCause: 'restarting', notKnownYet: false };
      S.session._historyNotLoaded = 'transcript_reader_restarting'; S.session._historyNotLoadedInfo = info;
      const q1 = S.attach(Q, { shown: false });
      await until(() => !!S.answer(Q, q1));
      const qa = S.answer(Q, q1) || {};
      await S.settled();
      return { hiddenModel, shownModel, cause: qa.historyNotLoaded || null, kept: S.session._historyNotLoaded, infoKept: S.session._historyNotLoadedInfo === info, ringRaws: S.cnt.ringRaws };
    };
    try {
      // E8 CUT (ii), UNIT 11 (主开发 r16307; the step: test-history-floor): A PAGE THAT CANNOT READ ABOUT A FLOOR, by the real attach. The conversation is
      // held from the page's arrival on (its answer still waits for the read: no mark yet), marked at the answer; a page that says the word marks
      // nothing. And the floor stands in the answer, the whole one and the one that replays; with none set the answer names none
      {
        const FLOOR = require(path.join(REPO, 'src/server/history-floor.js')), { HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME } = require(path.join(REPO, 'src/history-at.js'));
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigS(WSH, 'floor'), A = R.connect(), g = R.gateRead(), o = {};
        const a1 = R.attach(A), entered = await until(() => g.entered), S = R.session;
        o.waiting = [entered, !!R.answer(A, a1), !!S._floorWordless, FLOOR.wordlessSince(S) !== null];
        g.open(); await until(() => !!R.answer(A, a1)); await R.settled();
        const f1 = R.answer(A, a1) || {};
        o.marked = [!!S._floorWordless && S._floorWordless.epoch === S._normEpoch, 'historyFloor' in f1];
        S.clients.delete(A.sock); o.gone = FLOOR.wordlessSince(S) !== null;   // the page is closed: what it holds in its memory may come back in this epoch
        const floor = { at: 1, line: 2, file: 'a-mark', epoch: 1 }; S._historyFloor = floor;   // as the step writes it
        const a2 = R.attach(A); await until(() => !!R.answer(A, a2)); const f2 = R.answer(A, a2) || {};
        R.say(seamRec(1));
        const a3 = R.attach(A, { since: { seq: f2.opSeq, epoch: f2.normEpoch } }); await until(() => !!R.answer(A, a3)); const f3 = R.answer(A, a3) || {};
        o.floor = [f2.slab || null, f2.historyFloor || null, f3.slab || null, f3.historyFloor || null];
        const R2 = rigS(WSH, 'floor-word'), B = R2.connect();
        B.h.message(JSON.stringify({ type: 'attach', sessionId: R2.sid, attachId: 900, caps: [...SHOW_CAPS, HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME] })); await until(() => !!R2.answer(B, 900)); await R2.settled();
        o.word = [!!R2.answer(B, 900), !!R2.session._floorWordless, FLOOR.wordlessSince(R2.session)];
        ok(JSON.stringify(o.waiting) === '[true,false,false,true]' && o.marked[0] && o.gone, 'E8 cut (ii) unit 11, the real attach: a page without the word holds the conversation while its answer still waits, marks it at the answer, and the mark outlives its socket', JSON.stringify(o));
        ok(JSON.stringify(o.word) === '[true,false,null]', '…a page that says both words marks nothing and holds nothing', JSON.stringify(o.word));
        ok(o.marked[1] === false && JSON.stringify(o.floor) === JSON.stringify([null, floor, 'held', floor]), '…the answer names the floor where one stands, the whole one and the one that replays, and names none where none was set', JSON.stringify([o.marked, o.floor]));
      }
      const g1 = await m1(WSH, 'm1'), r1 = await m1(a3f, 'm1-a3f');
      ok(g1.cOk && g1.formed && g1.joins >= 1 && !g1.bDuring && g1.done && g1.first.cause === null && g1.first.n === g1.whole && g1.ready && g1.shown && g1.second.held && g1.page.cause === null && g1.same && g1.page.twice === 0 && g1.whole > 10,
        `STAGE B M1 (two pages, a full rebuild HELD in the chain): the hidden attach of page B JOINED it (${g1.joins} join) and was answered from the settled history (${g1.first.n} of ${g1.whole} messages, no cause); B's later show (its ask, then its re-attach by seq) holds the whole history, once, in order`, JSON.stringify(g1));
      ok(r1.formed && r1.bDuring && r1.first.cause === 'not_shown' && r1.first.n < r1.whole && r1.first.epoch === r1.epoch && r1.second.held && r1.page.cause === null && r1.page.n < r1.whole,
        `RED (the attach as a3f787d25 had it): page B was answered DURING the hold from the half-built history under the NEW epoch (${r1.first.n} messages, not_shown); its later show resumed by seq («held», no slab) — ${r1.page.n} of ${r1.whole} messages, the line gone: short and unmarked`, JSON.stringify({ r1 }));
      const g2 = await m2(WSH, 'm2-top', 'top'), r2 = await m2(a3f, 'm2-top-a3f', 'top');
      ok(g2.formed && g2.joins >= 1 && g2.fullIn && g2.answered && g2.cause === null && g2.loaded && g2.same && g2.whole > g2.ring && g2.seam,
        `STAGE B M2 (top) + THE SEAM: a SHOWN attach arriving while its window's RING rebuild is held in the chain joined it, then loaded the history itself (its own read and rebuild, held in its turn) — answered with no cause, the whole history (${g2.n} of ${g2.whole}); the message between the hidden attach and the shown load, the turn streamed during the load and the one after it each drawn ONCE, in order (at ${JSON.stringify(g2.at)})`, JSON.stringify(g2));
      ok(r2.formed && r2.answered && r2.cause === 'not_shown' && r2.n < g2.whole && !r2.loaded && r2.reads === 1,
        `RED (the attach as a3f787d25 had it): the shown attach read the transcript, then its rebuild call handed it the RING rebuild's promise — its records dropped, answered not_shown with the ring (${r2.n} of the ${g2.whole} messages), the history not loaded`, JSON.stringify(r2));
      const g3 = await m2(WSH, 'm2-call', 'call'), r3 = await m2(a3f, 'm2-call-a3f', 'call'), r3p = await m2(noLoop, 'm2-call-no-call-join', 'call');
      ok(g3.formed && g3.joins >= 1 && g3.fullIn && g3.answered && g3.cause === null && g3.loaded && g3.same && g3.whole > g3.ring && g3.seam && g3.reads === 1,
        `STAGE B M2 (at the rebuild call) + THE SEAM: the shown attach's read held while another page's hidden attach started a RING rebuild — it joined that rebuild at its own rebuild call, then rebuilt from its own records (1 read): answered with no cause, the whole history (${g3.n} of ${g3.whole}), each message once and in order (at ${JSON.stringify(g3.at)})`, JSON.stringify(g3));
      ok(r3.formed && r3.cause === 'not_shown' && !r3.loaded && r3.n < g3.whole && r3p.formed && r3p.cause === 'not_shown' && !r3p.loaded && r3p.n < g3.whole,
        `RED (a3f787d25's attach; and a copy without the join at the rebuild call alone): the shown attach was answered by the ring rebuild — not_shown, the history not loaded (${r3.n} / ${r3p.n} of the ${g3.whole} messages)`, JSON.stringify({ r3, r3p }));
      const sm = await smalls(WSH, 'smalls'), rsm = await smalls(a3f, 'smalls-a3f');
      ok(sm.hiddenModel === 'model-held-before' && sm.shownModel === 'model-of-the-transcript',
        `STAGE B (r7927, required): a hidden attach writes no transcript model from the ring's status — the hub's «${sm.hiddenModel}» stands until the shown load writes «${sm.shownModel}»`, JSON.stringify(sm));
      ok(sm.cause === 'transcript_reader_restarting' && sm.kept === 'transcript_reader_restarting' && sm.infoKept && sm.ringRaws === 0,
        'STAGE B (r7927, required): a hidden attach of a conversation whose cause another page waits on (the reader restarting, its retry time) makes no ring rebuild over it — answered with that cause, the cause and its time kept', JSON.stringify(sm));
      ok(rsm.hiddenModel === 'model-of-the-ring' && rsm.cause === 'not_shown' && rsm.kept === 'not_shown' && rsm.ringRaws === 1,
        `RED (a3f787d25's attach): the ring wrote the model («${rsm.hiddenModel}») and the ring rebuild put not_shown over the reader's cause`, JSON.stringify(rsm));
      // THE WALK (主开发 r8028 (1)): EVERY AWAITED DOOR OF THE HIDDEN ATTACH ROAD — the kept load, the reader's door, the side-file read, the
      // remote fetch, the load line. At each: page A has SHOWN the window (its read held); the door's hold is placed; page B attaches it
      // HIDDEN; A's read ends INSIDE B's wait, so A's full rebuild swaps its new history and epoch in and converts (held in the chain);
      // then the door opens, then the rebuild. B's later show (its ask, then its re-attach by seq and epoch) holds the whole history,
      // once, in order. A door the hidden road does not await is SAID so (B answered before A's rebuild began). RED: the tip as it stood
      // (f61c48f0e — the join at the top only, no settle before the answer)
      const doorGate = () => { let r; const p = new Promise((x) => { r = x; }); return { entered: false, used: false, p, open: () => r() }; };
      const walk = async (WSHx, tag, door) => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigS(WSHx, tag, { host: door === 'remote-fetch' ? 'stand-in-host' : null }), C = R.connect(), A = R.connect(), B = R.connect(), d = doorGate();
        let occupy = null;
        try {
          if (door !== 'reader') { const c1 = R.attach(C, { shown: false }); await until(() => !!R.answer(C, c1)); }   // the conversation already says not_shown (the reader's door is a first hidden attach's)
          const g = R.gateRead(), a1 = R.attach(A);
          const aRead = await until(() => g.entered);
          if (door === 'kept-load') R.session._keptLoad = { then: (ok_, no) => { d.entered = true; return d.p.then(ok_, no); } };
          else if (door === 'reader') R.doors.reader = d;
          else if (door === 'side-file') R.doors.side = d;
          else if (door === 'remote-fetch') R.doors.fetch = d;
          else if (door === 'load-line') occupy = await LLQ.enter('walk-another-conversation');   // the line full: a slot-taker would wait
          const b1 = R.attach(B, { shown: false });
          await until(() => d.entered || !!R.answer(B, b1));
          const waits = d.entered && !R.answer(B, b1);
          const h = placeHold('full');
          g.open();
          const inside = await until(() => h.entered);   // A's full rebuild began (and stands, held) while B waited at the door
          const W = R.witness();
          d.open(); if (occupy) { occupy.leave(); occupy = null; }
          await until(() => !!R.answer(B, b1) || W.joins >= 1);
          const bEarly = !!R.answer(B, b1);
          h.open();
          const both = await until(() => !!R.answer(A, a1) && !!R.answer(B, b1));
          const bf = R.answer(B, b1) || {};
          B.h.message(JSON.stringify({ type: 'history-ask', sessionId: R.sid }));
          const ready = await until(() => B.frames.some((f) => f.type === 'history-ready' && f.sessionId === R.sid));
          const pb = R.page(B), b2 = R.attach(B, { since: { seq: pb.seq, epoch: pb.epoch } });
          const shown = await until(() => !!R.answer(B, b2));
          const pg = R.page(B), wh = R.whole();
          return { door, aRead, waits, inside, joins: W.joins, bEarly, both, ready, shown, first: { cause: bf.historyNotLoaded || null, n: (bf.messages || []).length }, page: { n: pg.n, cause: pg.cause, twice: pg.twice.length }, same: JSON.stringify(pg.ids) === JSON.stringify(wh), whole: wh.length, fetches: R.cnt.fetches };
        } finally { d.open(); if (occupy) occupy.leave(); openAll(); await R.settled(); }
      };
      const DOORS = [['kept-load', true], ['reader', true], ['side-file', true], ['remote-fetch', false], ['load-line', false]];
      const walked = [];
      for (const [door] of DOORS) walked.push(await walk(WSH, 'walk-' + door, door));
      const wOk = (w, awaited) => w.aRead && w.inside && w.waits === awaited && w.both && w.ready && w.shown && w.page.cause === null && w.same && w.page.twice === 0 && w.whole > 10;
      ok(DOORS.every(([door, awaited], i) => wOk(walked[i], awaited)),
        `STAGE B (r8028 (1)), THE WALK: at each awaited door of the hidden attach road (${DOORS.filter(([, a]) => a).map(([d]) => d).join(', ')}) page A's full rebuild began inside B's wait — B's later show holds the whole history, once, in order; the remote fetch and the load line are not doors of the hidden road (B answered before A's rebuild began: ${walked.filter((w) => !w.waits).map((w) => w.door).join(', ')}) and its show holds it whole too`,
        JSON.stringify(walked));
      const noSettle = copy('stage-b-no-settle', [['              if (session._rebuildPromise && !settleSaid) {\n', '              if (false) {   // RED: the tip as it stood — no settle before the answer\n']]);
      const redSide = await walk(noSettle, 'walk-red-side', 'side-file');
      ok(redSide.waits && redSide.inside && redSide.bEarly && redSide.first.cause === 'not_shown' && redSide.page.n < redSide.whole && redSide.page.cause === null,
        `RED (the tip as it stood, f61c48f0e — the join at the top only): at the side-file read B was answered from the half-built history under A's new epoch (${redSide.first.n} messages, not_shown); its later show resumed «held» — ${redSide.page.n} of ${redSide.whole}, the line gone: short and unmarked`, JSON.stringify(redSide));
      // r8044, ONE SOURCE PIN: from the END of the settle before the answer to the send of the attached frame NOTHING awaits — the walk
      // covers the doors it names; this pins the rest (an await added there would let a rebuild swap in under the answer again)
      {
        const wsh = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
        const a = wsh.indexOf("if (session._rebuildPromise) settleSaid = settleSpent(data.sessionId, 'the answer');");
        const b = a < 0 ? -1 : wsh.indexOf('\n              }\n', a), c = b < 0 ? -1 : wsh.indexOf('ws.send(attachedFrameText(livePayload, resume', b);
        const between = a > 0 && b > a && c > b ? wsh.slice(b, c).replace(/\/\/.*$/gm, '') : null;
        ok(between !== null && !/\bawait\b/.test(between) && between.split('\n').length > 20,
          `STAGE B (r8044): from the settle before the answer to the send of the attached frame NOTHING awaits (${between === null ? 'NOT FOUND' : between.split('\n').length + ' lines read'})`);
      }
      // THE EPOCH MOVES AT EVERY REBUILD (r8028, found by the walk): a ring rebuild and a full one in the same millisecond shared one epoch
      // (Date.now()), so a page answered under the first resumed «held» across the second and kept its slab. Two rebuilds with the clock
      // held still: two epochs. RED: the release's line (a copy of src/normalizers.js)
      const twoInOneMs = async (NZx) => {
        const realNow = Date.now, t0 = realNow(); Date.now = () => t0;
        try {
          const s = { backend: 'claude', _normalizer: NZx.createMessageManager('claude', 'ep'), _historyLoaded: false };
          await NZx.rebuildHistory(s, 'ep', makeRecords(1)); const e1 = s._normEpoch;
          s._historyLoaded = false; await NZx.rebuildHistory(s, 'ep', makeRecords(1));
          return { e1, e2: s._normEpoch };
        } finally { Date.now = realNow; }
      };
      const NZsrc = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
      const ep = await twoInOneMs(require(path.join(REPO, 'src/normalizers.js')));
      const epRed = await twoInOneMs(MC.load('src/normalizers.js', anchored(NZsrc, '  session._normEpoch = Math.max(Date.now(), (Number(session._normEpoch) || 0) + 1);', '  session._normEpoch = Date.now();   // RED: the release', 'r8028 red: the epoch'), 'epoch-release'));
      ok(ep.e2 > ep.e1 && epRed.e2 === epRed.e1, `STAGE B (r8028): two rebuilds in one millisecond take two epochs (${ep.e1} → ${ep.e2}); RED (the release's Date.now()): one epoch twice (${epRed.e1} = ${epRed.e2})`, JSON.stringify({ ep, epRed }));
    } finally { openAll(); MessageWindow.prototype.convertHistoryAsync = realConvert; H.store.warmTranscript = realWarm.t; H.store.warmTaskState = realWarm.s; }

    // ONE NAME A CONVERSATION (r7927, required): the view road (src/transcript-service.js view()) enters the hub's load line under the
    // LIVE conversation's own key — the attach's — so a view asked while the attach's read holds the slot JOINS it and, the history
    // loaded by it, reads nothing. REDS: a copy with the view's own key (a second slot, a second read) and one without the loaded pass
    {
      const TSsrc = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
      const TS = require(path.join(REPO, 'src/transcript-service.js'));
      const ownKey = MC.load('src/transcript-service.js', anchored(TSsrc, 'const fk = liveId || `view:', 'const fk = `view:', 'r7927 red: the view\'s own key'), 'view-own-key');
      const noPass = MC.load('src/transcript-service.js', anchored(TSsrc, '        if (session && session._historyLoaded && session._normalizer && session._normalizer.total > 0) return { mm: session._normalizer, session };', '        // RED: no loaded pass', 'r7927 red: no loaded pass'), 'view-no-pass');
      H.store.warmTranscript = async () => true; H.store.warmTaskState = async () => true;
      const oneName = async (TSx, tag) => {
        LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
        const R = rigS(WSH, tag), P = R.connect(), g = R.gateRead();
        try {
          const s1 = R.attach(P);
          const formed = await until(() => g.entered);
          const v = { reads: 0, done: false };
          const svc = TSx.createTranscriptService({ activeSessions: R.sessions, hosts: null, loadLine: LLQ, createSessionMessages: () => ({ raw: () => [], async rawAsync() { v.reads++; } }) });
          const vp = svc.page({ backend: 'claude', sessionId: 'cl-' + R.sid, cwd: '/srv/stand-in' }, { offset: 0, limit: 5 }).then((x) => { v.done = true; return x; }, (e) => { v.done = true; return { error: String((e && e.message) || e) }; });
          await until(() => LLQ.stats().joined >= 1 || LLQ.stats().inMaking >= 2 || v.reads >= 1);
          const during = { joined: LLQ.stats().joined, admitted: LLQ.stats().admitted, inMaking: LLQ.stats().inMaking, viewReads: v.reads };   // admitted: the slots taken since the reset (a view's slot may have come and gone by now)
          g.open();
          const both = await until(() => !!R.answer(P, s1) && v.done);
          const out = await vp;
          return { formed, during, both, viewReads: v.reads, attachReads: R.cnt.reads, messages: out && Array.isArray(out.messages) ? out.messages.length : null, after: LLQ.stats().slots };
        } finally { g.open(); await R.settled(); }
      };
      try {
        const o = await oneName(TS, 'one-name'), ok1 = await oneName(ownKey, 'own-key'), np = await oneName(noPass, 'no-pass');
        ok(o.formed && o.during.joined === 1 && o.during.admitted === 1 && o.during.inMaking === 1 && o.both && o.viewReads === 0 && o.attachReads === 1 && o.messages === 5 && o.after === 0,
          'STAGE B (r7927, required), ONE NAME A CONVERSATION: a view asked while the attach\'s read holds the conversation\'s slot JOINED that slot (one in the making) and, the history loaded by the attach, read nothing — its page answered from the loaded history', JSON.stringify(o));
        ok(ok1.formed && ok1.during.admitted === 2 && ok1.during.joined === 0 && ok1.viewReads === 1 && np.formed && np.during.joined === 1 && np.during.admitted === 1 && np.viewReads === 1,
          `RED (a copy with the view's own key: a second slot, ${ok1.viewReads} read beside the attach's; a copy without the loaded pass: joined, then read the tail again — ${np.viewReads})`, JSON.stringify({ ownKey: ok1, noPass: np }));
      } finally { H.store.warmTranscript = realWarm.t; H.store.warmTaskState = realWarm.s; }
    }

    // THE STORE's RING-ONLY LAW (r7927, required — deleting it stayed green in every fast suite): src/session-store.js SessionMessages
    // built { ringOnly: true } never names the conversation's transcript — neither its warm (rawAsync) nor its parse (raw); the reader's
    // reads of the session's transcript ids are counted on a witness over the session. Control: the full reader names it. REDS: a copy
    // without the law at the parse, and one without it at the warm
    {
      const SSsrc = fs.readFileSync(path.join(REPO, 'src/session-store.js'), 'utf8');
      const SS = require(path.join(REPO, 'src/session-store.js'));
      const noParse = MC.load('src/session-store.js', anchored(SSsrc, 'const historySessionId = this._ringOnly ? null : getHistorySessionId(session);', 'const historySessionId = getHistorySessionId(session);   // RED: the parse names the transcript', 'r7927 red: ring-only parse'), 'ring-only-parse');
      const noWarm = MC.load('src/session-store.js', anchored(SSsrc, 'const id = this._ringOnly ? null : getHistorySessionId(this._session);', 'const id = getHistorySessionId(this._session);   // RED: the warm names the transcript', 'r7927 red: ring-only warm'), 'ring-only-warm');
      const named = (SSx, ringOnly, road) => {
        const seen = [];
        const s = new Proxy({ backend: 'claude', mode: 'chat', claudeSessionId: '00000000-0000-4000-8000-0000000b5a1e', cwd: path.join(scratchDir, 'no-such-project'), buffer: '', name: 'stand-in' }, { get: (t, k) => { if (k === 'claudeSessionId' || k === 'backendSessionId') seen.push(k); return t[k]; } });
        const sm = new SSx.SessionMessages(s, 'sess-ring-law', { buffersDir: scratchDir, ...(ringOnly ? { ringOnly: true } : {}) });
        try { if (road === 'warm') { const p = sm.rawAsync(); if (p && typeof p.catch === 'function') p.catch(() => { }); }   // the warm's naming is synchronous: counted at its first step (no warm awaited here)
        else sm.raw(); } catch { }   // a read of no file may refuse: the naming came before it
        return seen.length;
      };
      const law = { warm: named(SS, true, 'warm'), parse: named(SS, true, 'parse'), full: named(SS, false, 'parse'), redParse: named(noParse, true, 'parse'), redWarm: named(noWarm, true, 'warm') };
      ok(law.warm === 0 && law.parse === 0 && law.full >= 1,
        `STAGE B (r7927, required), THE STORE's RING-ONLY LAW: a reader built { ringOnly: true } named no transcript at its warm (${law.warm}) nor its parse (${law.parse}); the full reader named it (${law.full})`, JSON.stringify(law));
      ok(law.redParse >= 1 && law.redWarm >= 1, `RED (a copy without the law at the parse: ${law.redParse} names; one without it at the warm: ${law.redWarm})`, JSON.stringify(law));
    }
  }

  LLQ.resetLoadLine(); LLQ.setLoadLineBound(2);
  try { fs.rmSync(hubData, { recursive: true, force: true }); } catch { }
}


// ── C1 (stage C, 主开发 r7047; memo 2's «budget» unit 1): VIBESPACE's OWN NOTICES KEPT ON THE CONVERSATION ──────────────────────────
// A card VibeSpace writes itself (no msgId, no `recorded`) lives in ONE bounded ring on the session and every rebuild places it by its own
// time; past the bound (256 KiB of text, BYTES ONLY — r7067) one counted line stands where the dropped ones were. r7067's three laws, each a
// leg with its red: (a) only a card with no twin in the transcript is ringed (④); (b) a ring card never moves a turn number (⑧); (c) a
// notice that still waits for the person's act stays past the bound (① and ⑨). Each leg with its red.
{
  const NR = require(path.join(REPO, 'src/notice-ring.js'));
  const NZ = require(path.join(REPO, 'src/normalizers.js'));
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const nzSrc = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
  const nrSrc = fs.readFileSync(path.join(REPO, 'src/notice-ring.js'), 'utf8');
  const MC1 = mutantCopies('c1-notices', REPO);
  const nzCopy = (tag, from, to) => MC1.load('src/normalizers.js', anchored(nzSrc, from, to, 'C1 red: ' + tag), tag);
  const J = (x) => JSON.stringify(x);
  // ① PURE (r7067: the bound is BYTES ONLY — no count of cards; a notice that still waits for the person's act stays past it)
  let r = { list: [], dropped: 0, bytes: 0 };
  for (let i = 0; i < 70; i++) r = NR.addNotice(r, { card: { fromName: 'VibeSpace', text: 'notice ' + i }, at: 1000 + i, msg: null }).ring;
  const big = 'x'.repeat(100 * 1024);
  const threeBig = (NRx, first, opts) => { let w = NRx.addNotice(null, first, opts).ring; for (let i = 1; i < 3; i++) w = NRx.addNotice(w, { card: { text: big }, at: 10 + i }, opts).ring; return w; };
  const rb = threeBig(NR, { card: { text: big }, at: 10 });
  const rInf = threeBig(NR, { card: { text: big }, at: 10 }, { bytes: Infinity });
  ok(r.list.length === 70 && r.dropped === 0 && rb.list.length === 2 && rb.dropped === 1 && rb.droppedAt === 10 && rb.list[0].at === 11 && NR.utf8Len('é漢') === 5 && NR.cardBytes({ text: 'é漢' }) === NR.utf8Len('{"text":"é漢"}') && NR.entryBytes({ card: { text: 'é漢' } }) === NR.cardBytes({ text: 'é漢' }) + NR.ENTRY_BYTES
    && NR.isOwnNotice({ text: 'a' }) && !NR.isOwnNotice({ text: 'a', msgId: 'm1' }) && !NR.isOwnNotice({ text: 'a', recorded: 'x' })
    && NR.droppedText(1) === '1 earlier VibeSpace notice of this conversation was not kept' && NR.droppedText(6) === '6 earlier VibeSpace notices of this conversation were not kept'
    && NR.byTime({ list: [{ at: 5, k: 1 }, { at: 1 }, { at: 5, k: 2 }] }).map((e) => `${e.at}${e.k || ''}`).join(',') === '1,51,52',
    'C1 (PURE, r7067 — bytes only): 70 small notices are ALL kept (no count of cards); 256 KiB of text keeps 2 of three 100 KiB cards (the oldest dropped and counted, its time kept for the line); an own notice has no msgId and no `recorded`; the counted line\'s words; by time, equal times in order', J({ r: r.list.length, rb: rb.list.length, droppedAt: rb.droppedAt }));
  ok(rInf.list.length === 3 && rInf.dropped === 0, 'C1 RED CONTROL (a bound of Infinity planted): the third 100 KiB card is kept and nothing is counted');
  const NR64 = MC1.load('src/notice-ring.js', anchored(anchored(nrSrc, '  if (r.bytes > bytes) {', '  if (r.bytes > bytes || r.list.length > 64) {', 'C1 red: count-64 (the gate)'), 'for (let i = 0; r.bytes > bytes && i < r.list.length - 1;) {', 'for (let i = 0; (r.bytes > bytes || r.list.length > 64) && i < r.list.length - 1;) {', 'C1 red: count-64 (the loop)'), 'count-64');
  let r64 = { list: [], dropped: 0, bytes: 0 };
  for (let i = 0; i < 70; i++) r64 = NR64.addNotice(r64, { card: { fromName: 'VibeSpace', text: 'notice ' + i }, at: 1000 + i, msg: null }).ring;
  ok(r64.list.length === 64 && r64.dropped === 6, 'C1 RED CONTROL (r7067 — the count of 64 planted back): 6 of 70 small notices dropped', J({ kept: r64.list.length }));
  // (c) PURE: an OPEN credit offer is passed over by the bound — read off the card the view shows (a resolution lands THERE)
  const rcOf = (resolved) => ({ available: 1, mode: 'ask', accountKey: 'acc-c1w', ...(resolved ? { resolved: { how: 'used' } } : {}) });
  const offerEntry = (resolved) => ({ card: { text: big, resetCredit: rcOf(false) }, at: 10, msg: { resetCredit: rcOf(resolved) } });
  const wOpen = threeBig(NR, offerEntry(false)), wDone = threeBig(NR, offerEntry(true)), wRed = threeBig(NR, offerEntry(false), { waiting: () => false });
  ok(wOpen.list.length === 2 && wOpen.list[0].at === 10 && wOpen.list[1].at === 12 && wOpen.dropped === 1 && wOpen.droppedAt === 11 && wDone.list[0].at === 11
    && NR.isWaiting(offerEntry(false)) && !NR.isWaiting(offerEntry(true)) && !NR.isWaiting({ card: { text: 'a' }, msg: {} }) && NR.isWaiting({ card: { resetCredit: rcOf(false) } }),
    'C1 (r7067 (c), PURE): an OPEN credit offer stays past the bound — the oldest notice that does not wait goes instead (its time kept for the counted line); an offer resolved on its card goes like any other', J({ open: wOpen.list.map((e) => e.at), done: wDone.list.map((e) => e.at) }));
  ok(wRed.list[0].at === 11 && wRed.list.length === 2, 'C1 RED CONTROL (r7067 (c) — nothing waits): the open offer was dropped', J(wRed.list.map((e) => e.at)));
  // THE LINE's PLACE WITHIN ONE MILLISECOND (gate 3 at 99f7902f2: the offer and 70 notices fed in one tick — the line stood ABOVE the open
  // offer kept from before them): every entry carries its order of arrival; the line stands before the first kept one that came after
  let wEq = NR.addNotice(null, { ...offerEntry(false), at: 7 }).ring;
  for (let i = 0; i < 2; i++) wEq = NR.addNotice(wEq, { card: { text: big }, at: 7 }).ring;
  ok(wEq.dropped === 1 && wEq.droppedSeq === 2 && wEq.droppedAt === 7 && NR.byTime(wEq).map((e) => e.seq).join(',') === '1,3' && NR.lineIndex(wEq) === 1 && NR.lineIndex({ ...wEq, droppedSeq: 3 }) === 2,
    'C1 (PURE): notices of ONE millisecond keep their order of arrival — the counted line stands after the open offer that came before the dropped one and before the notice that came after it', J({ seqs: NR.byTime(wEq).map((e) => e.seq), at: NR.lineIndex(wEq) }));
  const NRtime = MC1.load('src/notice-ring.js', anchored(nrSrc, '(Number(e.at) || 0) > at || ((Number(e.at) || 0) === at && (Number(e.seq) || 0) > sq)', '(Number(e.at) || 0) >= at', 'C1 red: line-by-time-only'), 'line-by-time-only');
  ok(NRtime.lineIndex(wEq) === 0, 'C1 RED CONTROL (the line placed by time alone): it stands ABOVE the open offer of the same millisecond', J({ at: NRtime.lineIndex(wEq) }));
  // r7351 THE MUST: THE BOUND COUNTS EVERYTHING AN ENTRY STORES — a «Machines» card's run block (its command and output heads, up to
  // about 12 KiB) was stored and never counted. 70 such cards with 8 KiB heads: the ring holds no more than its 256 KiB of what it
  // stores; RED: the release's count (text and sender only, no entry) keeps all 70 (about 0.6 MiB stored)
  const runCard = (i) => ({ fromName: 'Machines · box1', kind: 'notification', text: `ran step ${i} on box1 (C1)`, exitRun: { cmd: 'bash step.sh ' + i, code: 0, stdout: 'o'.repeat(8192), stderr: '' } });
  let rRun = null; for (let i = 0; i < 70; i++) rRun = NR.addNotice(rRun, { card: runCard(i), at: 2000 + i }).ring;
  const stored = (ring) => ring.list.reduce((m, e) => m + NR.cardBytes(e.card), 0);
  const NRtext = MC1.load('src/notice-ring.js', anchored(anchored(nrSrc, "const cardBytes = (card) => { try { return utf8Len(JSON.stringify(card || {})); } catch { return utf8Len(String(card && card.text)); } };", "const cardBytes = (card) => utf8Len(`${(card && card.text) || ''}${(card && card.fromName) || ''}`);", 'C1 red: text-only count'), 'const ENTRY_BYTES = 1024;', 'const ENTRY_BYTES = 0;', 'C1 red: no entry counted'), 'text-only-count');
  let rRunRed = null; for (let i = 0; i < 70; i++) rRunRed = NRtext.addNotice(rRunRed, { card: runCard(i), at: 2000 + i }).ring;
  ok(rRun.list.length < 70 && rRun.dropped === 70 - rRun.list.length && rRun.bytes <= NR.RING_BYTES && stored(rRun) + rRun.list.length * NR.ENTRY_BYTES === rRun.bytes,
    'C1 (r7351 THE MUST): the bound counts EVERYTHING an entry stores — 70 «Machines» cards with 8 KiB run blocks: the ring keeps what fits in 256 KiB of what it stores (cards and entries), the rest counted', J({ kept: rRun.list.length, bytes: rRun.bytes, stored: stored(rRun) }));
  ok(rRunRed.list.length === 70 && stored(rRunRed) > 2 * NR.RING_BYTES, 'C1 RED CONTROL (the release\'s count: text and sender only): all 70 kept — more than twice the bound stored', J({ kept: rRunRed.list.length, stored: stored(rRunRed) }));
  // a single card larger than the WHOLE bound is refused by name, never kept whole
  const huge = NR.addNotice(null, { card: { fromName: 'VibeSpace', text: 'y'.repeat(300 * 1024) }, at: 1 });
  ok(huge.refused === 'too_large' && huge.ring.list.length === 0 && huge.ring.bytes === 0 && huge.size > NR.RING_BYTES && huge.droppedNow === 1 && huge.ring.dropped === 1 && !huge.ring.droppedAt,
    'C1 (r7351, r7387 (1)): a single card larger than the whole bound is REFUSED by name (too_large) — never kept whole — and COUNTED in the one line (which keeps its place: the earlier notices the bound dropped)', J({ refused: huge.refused, size: huge.size, dropped: huge.ring.dropped }));
  const NRsilent = MC1.load('src/notice-ring.js', anchored(nrSrc, "    return { ring: r, droppedNow: 1, refused: 'too_large', size };\n", "    r.dropped -= 1; return { ring: r, droppedNow: 0, refused: 'too_large', size };\n", 'C1 red: a refusal not counted'), 'refusal-uncounted');
  const hugeRed = NRsilent.addNotice(null, { card: { fromName: 'VibeSpace', text: 'y'.repeat(300 * 1024) }, at: 1 });
  ok(hugeRed.refused === 'too_large' && hugeRed.ring.dropped === 0, 'C1 RED CONTROL (r7387 (1) — the cure\'s refusal, uncounted): the refused card is in no count a person sees', J({ dropped: hugeRed.ring.dropped }));
  // r7351 S3: THE WAITING SET IS BOUNDED — an offer that draws no button does not wait; only the WAITING_MAX newest open offers wait
  const offerOf2 = (i, available = 1) => ({ card: { fromName: 'VibeSpace', text: 'offer ' + i, resetCredit: { available, mode: 'ask', accountKey: 'acc-w' + i } }, at: 100 + i });
  const wSize = NR.entryBytes(offerOf2(1)), pSize = NR.entryBytes({ card: { fromName: 'VibeSpace', text: 'plain 6' } });
  let wb = null; for (let i = 1; i <= 5; i++) wb = NR.addNotice(wb, offerOf2(i), { bytes: 3 * wSize + pSize, waitingMax: 3 }).ring;
  wb = NR.addNotice(wb, { card: { fromName: 'VibeSpace', text: 'plain 6' }, at: 106 }, { bytes: 3 * wSize + pSize, waitingMax: 3 }).ring;
  ok(NR.WAITING_MAX === 64 && !NR.isWaiting(offerOf2(9, 0)) && NR.isWaiting(offerOf2(9, 1)) && wb.list.map((e) => e.seq).join(',') === '3,4,5,6' && wb.dropped === 2,
    'C1 (r7351 S3): the waiting set is bounded — an offer with nothing to offer (no button) does not wait; only the newest WAITING_MAX (64 — the manager\'s own list of open offers) wait: past 3 here, the two oldest open offers went', J({ seqs: wb.list.map((e) => e.seq), dropped: wb.dropped }));
  // r7351 S5: ONE ADD IS CHEAP — the ring changes in place with a running total
  const r0 = { list: [], dropped: 0, bytes: 0 }, r0b = NR.addNotice(r0, { card: { text: 'a' }, at: 1 }).ring;
  ok(r0b === r0 && r0.list.length === 1 && r0.bytes === NR.entryBytes({ card: { text: 'a' } }), 'C1 (r7351 S5): an add changes the session\'s ring in place (no copy of the list), its total running');

  // the scenes: the REAL rebuildHistory over planted records stamped around now
  const T0 = Date.now() - 600000;
  const recs = (from, n, base) => { const out = []; let ts = base; for (let i = from; i < from + n; i++) {
    out.push({ type: 'user', uuid: 'cu' + i, timestamp: new Date(ts += 1000).toISOString(), message: { role: 'user', content: 'question ' + i } });
    out.push({ type: 'assistant', uuid: 'ca' + i, timestamp: new Date(ts += 1000).toISOString(), message: { id: 'cmsg_' + i, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'answer ' + i }] } });
    out.push({ type: 'result', subtype: 'success', timestamp: new Date(ts += 1000).toISOString(), duration_ms: 1, total_cost_usd: 0 }); } return out; };
  const mkSession = (NZx, sid) => ({ backend: 'claude', name: sid, claudeSessionId: 'c-' + sid, cwd: '/srv/stand-in', clients: new Map(), _normalizer: NZx.createMessageManager('claude', sid), _historyLoaded: false });
  const textOf = (m) => J(m && m.content);
  // ② a notice fed AFTER the full load survives the next rebuild, at its own time between the records it fell between; placed QUIETLY
  const keptScene = async (NZx, tag) => {
    const sid = 'c1-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 3, T0);
    await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Taken over by the browser (C1 scene)', kind: 'notification' });
    const ops = []; s._normalizer.onOp((op) => ops.push(op));
    const after = recs(3, 2, Date.now() + 1000);   // the conversation went on after the notice
    await NZx.rebuildHistory(s, sid, [...before, ...after], {});
    const msgs = s._normalizer.messages;
    const iN = msgs.findIndex((m) => /Taken over by the browser \(C1 scene\)/.test(textOf(m)));
    return { n: msgs.filter((m) => /Taken over by the browser \(C1 scene\)/.test(textOf(m))).length, iN, iBefore: msgs.findIndex((m) => /answer 2/.test(textOf(m))), iAfter: msgs.findIndex((m) => /question 3/.test(textOf(m))),
      createOps: ops.filter((o) => o && o.op === 'create' && /C1 scene/.test(J(o.message && o.message.content))).length, turnOk: (() => { const a = msgs[msgs.findIndex((m) => /answer 2/.test(textOf(m)))], b = msgs[iN], c = msgs[msgs.findIndex((m) => /question 3/.test(textOf(m)))]; return !!(a && b && c) && a.turnIndex < b.turnIndex && b.turnIndex < c.turnIndex; })() };   // the count after turn 2's result (the result record moves it on), then question 3's
  };
  const kept = await keptScene(NZ, 'kept');
  const keptRed = await keptScene(nzCopy('no-ring-placed', '...GC.ringCards(session._groupCards), ...noticeDues(session)]', '...GC.ringCards(session._groupCards)]'), 'kept-red');   // stale-pins: kept — the red copy's form of the release's list
  ok(kept.n === 1 && kept.iBefore >= 0 && kept.iBefore < kept.iN && kept.iN < kept.iAfter && kept.createOps === 0 && kept.turnOk,
    'C1: a VibeSpace notice fed AFTER the full load survives the next rebuild — ONE card, at its own time between the records it fell between, placed quietly (no op mid-rebuild), the turns in order around it', J(kept));
  ok(keptRed.n === 0, 'C1 RED CONTROL (the release\'s road — no ring placed at the rebuild): the notice is gone after the rebuild', J(keptRed));
  // ③ a wall card's credit offer RESOLVED after it was drawn is still resolved after a rebuild (read off the message it was)
  const offerScene = async (NZx, tag) => {
    const sid = 'c1o-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 2, T0); await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Usage limit reached (C1 offer)', kind: 'notification', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-c1' } });
    const n1 = s._normalizer.resolveResetCreditOffers(['acc-c1'], { kind: 'used', at: Date.now() + 5, untilSec: 60 });
    await NZx.rebuildHistory(s, sid, before, {});
    const m = s._normalizer.messages.find((x) => /Usage limit reached \(C1 offer\)/.test(textOf(x)));
    return { n1, found: !!m, resolved: !!(m && m.resetCredit && m.resetCredit.resolved), how: m && m.resetCredit && m.resetCredit.resolved ? m.resetCredit.resolved.how : null };
  };
  const offer = await offerScene(NZ, 'offer');
  const offerRed = await offerScene(nzCopy('offer-input-only', 'resetCredit: (was && was.resetCredit) || e.card.resetCredit || null', 'resetCredit: e.card.resetCredit || null'), 'offer-red');
  ok(offer.n1 === 1 && offer.found && offer.resolved && offer.how === 'used', 'C1: a wall card\'s credit offer resolved after it was drawn is still RESOLVED after a rebuild (read off the message it was)', J(offer));
  ok(offerRed.found && !offerRed.resolved, 'C1 RED CONTROL (the ring keeping the card\'s input only): the offer came back open', J(offerRed));
  // ④ r7067 (a): ONLY A CARD WITH NO TWIN IN THE TRANSCRIPT IS RINGED — every delivery the CLI records (peer mail, a jobs notice the ladder
  // posted, a group message the ladder posted) carries `recorded` (the rebuild's own rule, replayCard): the rebuild draws its record ONCE
  const DELIVERIES = [
    ['peer mail', { fromName: 'Alpha', text: 'hello from Alpha (C1)', kind: 'peer' }, /hello from Alpha \(C1\)/],
    ['a jobs notice', { fromName: 'Background Work · nightly', text: 'nightly finished, exit 0 (C1)', kind: 'notification' }, /nightly finished, exit 0 \(C1\)/],
    ['a group message', { fromName: 'Alpha', text: 'group hello (C1)', kind: 'peer', group: { id: 'g-0c1a0c1a', name: 'Stand-ins', at: Date.now(), from: 'Alpha', via: 'wake' } }, /group hello \(C1\)/],
  ];
  const recordedScene = async (NZx, tag, [name, card, re]) => {
    const sid = `c1r-${tag}-${name.replace(/\W+/g, '-')}`, s = mkSession(NZx, sid);
    const before = recs(0, 2, T0); await NZx.rebuildHistory(s, sid, before, {});
    const said = 'Another Claude session sent a message:\n' + card.text;
    NZx.feedPeerCard(s, { ...card, recorded: said });
    const rec = { type: 'user', uuid: 'cpeer', timestamp: new Date(Date.now() + 2000).toISOString(), origin: { kind: 'peer', from: 'unknown' }, message: { role: 'user', content: said } };
    await NZx.rebuildHistory(s, sid, [...before, rec], {});
    return { name, n: s._normalizer.messages.filter((m) => re.test(textOf(m))).length, ring: (s._noticeCards && s._noticeCards.list.length) || 0 };
  };
  const NZrec = nzCopy('recorded-ringed', '  const own = NR.isOwnNotice(card);\n', '  const own = !!card && !card.msgId;\n');
  const recd = [], recdRed = [];
  for (const d of DELIVERIES) { recd.push(await recordedScene(NZ, 'recorded', d)); recdRed.push(await recordedScene(NZrec, 'recorded-red', d)); }
  ok(recd.length === 3 && recd.every((x) => x.n === 1 && x.ring === 0), 'C1 (r7067 (a)): a delivery the CLI recorded — peer mail, a jobs notice, a group message, each carrying `recorded` — is not ringed; the rebuild draws its record ONCE (the 2.362.2 lesson)', J(recd));
  ok(recdRed.every((x) => x.n === 2), 'C1 RED CONTROL (r7067 (a) — every no-msgId card ringed): each delivery stands twice after the rebuild', J(recdRed));
  // ⑤ THE SKEPTIC's MUST: a «Machines» notice that UPGRADED its running Bash card is not ringed — after a rebuild the call is ONE card
  const upgradeScene = async (NZx, tag) => {
    const sid = 'c1u-' + tag, s = mkSession(NZx, sid);
    const bash = { type: 'assistant', uuid: 'cbash', timestamp: new Date(T0 + 1000).toISOString(), message: { id: 'cmsg_bash', role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id: 'toolu_c1', name: 'Bash', input: { command: 'vibespace-exit run box1 -- ls' } }] } };
    const before = [...recs(0, 1, T0 - 10000), bash];
    await NZx.rebuildHistory(s, sid, before, {});
    const host = NZx.feedPeerCard(s, { fromName: 'Machines · box1', text: 'ran ls on box1 (C1)', kind: 'notification', belongsTo: (cmd) => /vibespace-exit run box1/.test(cmd) });
    const upgraded = s._normalizer.messages.some((m) => m.exitCard && /ran ls on box1 \(C1\)/.test(J(m.exitCard)));
    await NZx.rebuildHistory(s, sid, before, {});
    const msgs = s._normalizer.messages;
    return { host, upgraded, ring: (s._noticeCards && s._noticeCards.list.length) || 0, bashCards: msgs.filter((m) => m.role === 'tool' && /toolu_c1|vibespace-exit run box1/.test(J(m.content))).length, noticeCards: msgs.filter((m) => m.originKind === 'peer-message' && /ran ls on box1 \(C1\)/.test(textOf(m))).length };
  };
  const up = await upgradeScene(NZ, 'upgrade');
  const upRed = await upgradeScene(nzCopy('upgrade-ringed', "  if (!session || !msg || msg.originKind !== 'peer-message') return false;\n", '  if (!session || !msg) return false;\n'), 'upgrade-red');
  ok(up.upgraded && up.ring === 0 && up.bashCards === 1 && up.noticeCards === 0, 'C1 (THE SKEPTIC\'s MUST): a «Machines» notice that upgraded its running Bash card is not ringed — after a rebuild the call is exactly ONE card', J(up));
  ok(upRed.upgraded && upRed.bashCards === 1 && upRed.noticeCards === 1, 'C1 RED CONTROL (an upgrade ringed): the rebuild drew the call AND a second card for its notice', J(upRed));
  // ⑥ THE BOUND IN A REBUILD (bytes only): 70 notices of 4 KiB ⇒ the newest 64 placed (256 KiB) and ONE counted line where the dropped ones
  // were; 70 small notices ⇒ all 70 placed and no line
  const OVER = NR.entryBytes({ card: { fromName: 'VibeSpace', text: '', kind: 'notification' } });   // r7351: an entry counts its whole card and itself
  const padded = (i) => { const head = `bound notice ${i} (C1) `; return head + 'n'.repeat(4096 - OVER - head.length); };   // each entry exactly 4 KiB
  {
    const sid = 'c1b', s = mkSession(NZ, sid);
    const before = recs(0, 1, T0); await NZ.rebuildHistory(s, sid, before, {});
    for (let i = 0; i < 70; i++) NZ.feedPeerCard(s, { fromName: 'VibeSpace', text: padded(i), kind: 'notification' });
    await NZ.rebuildHistory(s, sid, before, {});
    const msgs = s._normalizer.messages;
    const lines = msgs.filter((m) => m.noticeKind === 'notices-dropped');
    const iLine = msgs.findIndex((m) => m.noticeKind === 'notices-dropped'), iFirst = msgs.findIndex((m) => /bound notice 6 \(C1\)/.test(textOf(m)));
    const kept = msgs.filter((m) => /bound notice \d+ \(C1\)/.test(textOf(m))).length, gone = msgs.some((m) => /bound notice 5 \(C1\)/.test(textOf(m)));
    const t = mkSession(NZ, 'c1b-small'); await NZ.rebuildHistory(t, 'c1b-small', before, {});
    for (let i = 0; i < 70; i++) NZ.feedPeerCard(t, { fromName: 'VibeSpace', text: `small notice ${i} (C1)`, kind: 'notification' });
    await NZ.rebuildHistory(t, 'c1b-small', before, {});
    const small = t._normalizer.messages.filter((m) => /small notice \d+ \(C1\)/.test(textOf(m))).length, smallLines = t._normalizer.messages.filter((m) => m.noticeKind === 'notices-dropped').length;
    ok(lines.length === 1 && lines[0].content[0].noticesDropped === 6 && /^6 earlier VibeSpace notices of this conversation were not kept$/.test(lines[0].content[0].text) && iLine >= 0 && iLine === iFirst - 1 && kept === 64 && !gone && small === 70 && smallLines === 0,
      'C1: past the bound (256 KiB) the rebuild draws the newest 64 notices of 4 KiB and ONE counted line right before the oldest kept («6 earlier VibeSpace notices of this conversation were not kept») — nothing dropped in silence; 70 small notices are all drawn, no line (bytes only)', J({ lines: lines.length, iLine, iFirst, kept, gone, small, smallLines }));
  }
  // ⑧ r7067 (b): A RING CARD NEVER MOVES A TURN NUMBER — live and after a rebuild every record carries the number the transcript ALONE gives
  // it (a conversion of the same records with no notice: what memo 3's disk range counts); the notice carries the turn it fell in, the same
  // before and after the rebuild; the minimap keeps the notice's row
  const turnScene = async (NZx, tag) => {
    const sid = 'c1t-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 3, T0);
    await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Taken over by the browser (C1 turns)', kind: 'notification' });
    const after = recs(3, 2, Date.now() + 1000);
    for (const rec of after) NZx.feedLive(s, rec);
    const numbers = (mm) => { const o = {}; for (const m of mm.messages) { if (/C1 turns/.test(textOf(m))) o.notice = m.turnIndex; else if (m.uuid) o[m.uuid] = m.turnIndex; } return o; };
    const live = numbers(s._normalizer);
    await NZx.rebuildHistory(s, sid, [...before, ...after], {});
    const rebuilt = numbers(s._normalizer);
    const plain = mkSession(NZx, sid + '-plain'); await NZx.rebuildHistory(plain, sid + '-plain', [...before, ...after], {});
    const truth = numbers(plain._normalizer);
    const upTo = mkSession(NZx, sid + '-upto'); await NZx.rebuildHistory(upTo, sid + '-upto', before, {});
    truth.countThere = upTo._normalizer.turnIndex;   // where the count stood when the notice fell (after turn 2's result)
    const rows = s._normalizer.turnMap().filter((t) => t.role === 'user').map((t) => String(t.preview || '').slice(0, 40));
    return { live, rebuilt, truth, rows };
  };
  const tn = await turnScene(NZ, 'turns');
  const tnRed = await turnScene(nzCopy('ring-card-counts-a-turn', 'const asOwn = (card) => ({ ...card, ownNotice: true });', 'const asOwn = (card) => ({ ...card });'), 'turns-red');
  const recKeys = Object.keys(tn.truth).filter((k) => k !== 'countThere');
  ok(recKeys.length >= 10 && recKeys.every((k) => tn.live[k] === tn.truth[k] && tn.rebuilt[k] === tn.truth[k]) && tn.live.notice === tn.truth.countThere && tn.rebuilt.notice === tn.live.notice && tn.truth.cu3 > tn.live.notice
    && tn.rows.length === 6 && tn.rows.some((x) => /Taken over by the browser/.test(x)),
    'C1 (r7067 (b)): a ring card never moves a turn number — live and after the rebuild every record carries the number the transcript alone gives it; the notice takes the number the count stood at where it fell (after turn 2\'s result) and adds none, the same before and after the rebuild; the minimap keeps its row (5 turns + the notice)', J(tn));
  ok(recKeys.some((k) => tnRed.rebuilt[k] !== tn.truth[k]) && tnRed.live.cu3 === tn.truth.cu3 + 1, 'C1 RED CONTROL (r7067 (b) — the notice counts a turn, the release\'s injectPeerCard): every turn after it is numbered one higher than the transcript numbers it', J({ live: tnRed.live, truth: tn.truth }));
  // ⑨ r7067 (c) IN A REBUILD: a wall card whose credit offer is still OPEN stays past the bound — drawn once, open, before the counted line
  const waitScene = async (NZx, tag) => {
    const sid = 'c1w-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 1, T0); await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Usage limit reached (C1 wait)', kind: 'notification', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-c1w' } });
    for (let i = 0; i < 70; i++) NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: padded(i), kind: 'notification' });
    await NZx.rebuildHistory(s, sid, before, {});
    const msgs = s._normalizer.messages;
    const offers = msgs.filter((m) => /Usage limit reached \(C1 wait\)/.test(textOf(m)));
    const line = msgs.find((m) => m.noticeKind === 'notices-dropped');
    return { offers: offers.length, open: !!(offers[0] && offers[0].resetCredit && !offers[0].resetCredit.resolved), iOffer: msgs.indexOf(offers[0]), iLine: msgs.indexOf(line), dropped: line ? line.content[0].noticesDropped : 0, kept: msgs.filter((m) => /bound notice \d+ \(C1\)/.test(textOf(m))).length };
  };
  const wt = await waitScene(NZ, 'wait');
  const wtRed = await waitScene(nzCopy('offer-not-waiting', 'const { ring, droppedNow, refused, size } = NR.addNotice(session._noticeCards, { card: kept, at: Number(at) || Number(msg.ts) || Date.now(), msg });', 'const { ring, droppedNow, refused, size } = NR.addNotice(session._noticeCards, { card: kept, at: Number(at) || Number(msg.ts) || Date.now(), msg }, { waiting: () => false });'), 'wait-red');
  ok(wt.offers === 1 && wt.open && wt.iOffer >= 0 && wt.iOffer < wt.iLine && wt.dropped === 7 && wt.kept === 63,
    'C1 (r7067 (c)): a wall card whose credit offer is still OPEN stays past the bound — drawn once and open after the rebuild, before the counted line («7 earlier…»); the 63 newest notices of 4 KiB fill the rest of the 256 KiB', J(wt));
  ok(wtRed.offers === 0, 'C1 RED CONTROL (r7067 (c) — nothing waits): the open offer was dropped by the bound', J(wtRed));
  // ⑩ r7351 THE MUST IN THE NORMALIZER: «Machines» cards that find no host call are ringed — the ring holds no more than its bound of what
  // it stores; a card larger than the whole bound is refused by name in the journal (never kept whole)
  {
    const s = mkSession(NZ, 'c1m'); await NZ.rebuildHistory(s, 'c1m', recs(0, 1, T0), {});
    for (let i = 0; i < 70; i++) NZ.feedPeerCard(s, { fromName: 'Machines · box1', kind: 'notification', text: `ran step ${i} on box1 (C1 m)`, exitRun: { cmd: 'bash step.sh ' + i, code: 0, stdout: 'o'.repeat(8192), stderr: '' } });
    const ring = s._noticeCards;
    const said = []; const origLog = console.log; console.log = (...x) => said.push(x.join(' '));
    try { NZ.feedPeerCard(s, { fromName: 'VibeSpace', kind: 'notification', text: 'z'.repeat(300 * 1024) }); } finally { console.log = origLog; }
    const keptN = ring.list.length;
    await NZ.rebuildHistory(s, 'c1m', recs(0, 1, T0), {});
    const lineM = s._normalizer.messages.find((m) => m.noticeKind === 'notices-dropped');
    ok(!!ring && keptN < 70 && ring.bytes <= NR.RING_BYTES && ring.list.every((e) => e.card.exitRun && e.card.exitRun.stdout.length === 8192) && s._noticeCards.list.length === keptN && said.some((l) => /larger than its ring's whole bound .*refused: too_large/.test(l))
      && ring.dropped === 70 - keptN + 1 && !!lineM && lineM.content[0].noticesDropped === ring.dropped,
      'C1 (r7351 THE MUST, the real normalizer; r7387 (1)): 70 «Machines» cards with their run blocks — the ring holds no more than its 256 KiB of what it stores, run blocks counted; a 300 KiB notice is refused by name in the journal, nothing of it kept, and the line a person sees after the rebuild COUNTS it', J({ kept: keptN, bytes: ring && ring.bytes, dropped: ring && ring.dropped, line: lineM && lineM.content[0].noticesDropped, said: said.slice(0, 1) }));
  }
  // ⑪ r7351 S1: A CREDIT OFFER ANSWERED WHILE A REBUILD IS IN FLIGHT STAYS ANSWERED — the resolution lands in the rebuild's wait (the new
  // manager in place, its offers not placed yet); RED: the manager's own resolve alone (the release's road) — placed OPEN, its button live
  const inFlight = async (tag, resolve) => {
    const sid = 'c1s1-' + tag, s = mkSession(NZ, sid);
    const before = recs(0, 2, T0); await NZ.rebuildHistory(s, sid, before, {});
    NZ.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Usage limit reached (C1 s1)', kind: 'notification', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-s1' } });
    const ev = { kind: 'used', at: Date.now() + 5, untilSec: 60 };
    const pending = NZ.rebuildHistory(s, sid, before, {});
    const n = resolve(s, ev);
    await pending;
    const m = s._normalizer.messages.find((x) => /Usage limit reached \(C1 s1\)/.test(textOf(x)));
    return { n, found: !!m, resolved: !!(m && m.resetCredit && m.resetCredit.resolved), open: (s._normalizer._rcOffers || []).length };
  };
  const s1 = await inFlight('green', (s, ev) => NZ.resolveOffersOf(s, ['acc-s1'], ev));
  const s1Red = await inFlight('red', (s, ev) => s._normalizer.resolveResetCreditOffers(['acc-s1'], ev));
  ok(s1.n === 1 && s1.found && s1.resolved && s1.open === 0, 'C1 (r7351 S1): a credit offer answered while a rebuild is in flight (the resolution in its wait) is placed ANSWERED — the ring\'s copy resolved too (resolveOffersOf, the pool engine\'s call)', J(s1));
  ok(s1Red.found && !s1Red.resolved && s1Red.open === 1, 'C1 RED CONTROL (the manager\'s own resolve alone — the release\'s road): the new manager held no offer yet; the card placed OPEN, its button live', J(s1Red));
  const engSrc = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  ok(/n \+= resolveOffersOf\(s, \[\.\.\.keys\], ev\)/.test(engSrc) && !/s\._normalizer\.resolveResetCreditOffers\(/.test(engSrc), 'C1 (r7351 S1): the pool engine resolves every conversation\'s offers through resolveOffersOf (the view and the ring), never the manager alone');   // stale-pins: kept — the leg asserts the release's call is GONE
  // ⑫ r7351 S2: A NOTICE THAT ARRIVES DURING A REBUILD KEEPS ITS ARRIVAL TIME — queued while the rebuild runs, drained a minute later (a
  // planted clock); the next rebuild places it BEFORE a turn recorded after it arrived; RED: the drain's time (the release's road)
  const arrived = async (NZx, tag) => {
    const realNow = Date.now; let fake = realNow();
    Date.now = () => fake;
    try {
      const sid = 'c1s2-' + tag, s = mkSession(NZx, sid);
      const before = recs(0, 2, T0); await NZx.rebuildHistory(s, sid, before, {});
      const pending = NZx.rebuildHistory(s, sid, before, {});
      const at = fake;
      NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'arrived during a rebuild (C1 s2)', kind: 'notification' });
      fake += 60000;   // the drain comes a minute later
      await pending;
      const after = recs(2, 1, at + 30000);   // a turn recorded after the notice arrived, before the drain
      await NZx.rebuildHistory(s, sid, [...before, ...after], {});
      const msgs = s._normalizer.messages;
      return { at, ringAt: s._noticeCards && s._noticeCards.list[0] ? s._noticeCards.list[0].at : null, iNotice: msgs.findIndex((m) => /arrived during a rebuild/.test(textOf(m))), iQ2: msgs.findIndex((m) => /question 2/.test(textOf(m))) };
    } finally { Date.now = realNow; }
  };
  const s2 = await arrived(NZ, 'green');
  const s2Red = await arrived(nzCopy('drain-time', 'ringNotice(session, e.card, mm.injectPeerCard(asOwn({ ...e.card, cameAt: e.at })), e.at)', 'ringNotice(session, e.card, mm.injectPeerCard(asOwn(e.card)))'), 'red');   // stale-pins: kept — the red's replacement (the release's drain), not an anchor
  ok(s2.ringAt === s2.at && s2.iNotice >= 0 && s2.iQ2 > s2.iNotice, 'C1 (r7351 S2): a notice queued while a rebuild ran keeps its ARRIVAL time — the next rebuild places it before the turn recorded after it arrived', J(s2));
  ok(s2Red.ringAt === s2Red.at + 60000 && s2Red.iNotice > s2Red.iQ2, 'C1 RED CONTROL (the drain\'s time): the notice lands a minute late, after that turn', J(s2Red));
  // ⑬ r7351 S4: THE RE-POINT — an offer resolved AFTER a first rebuild (on the card that rebuild drew) stays resolved at the next one;
  // RED: no re-point — the ring still holds the first card, open
  const repoint = async (NZx, tag) => {
    const sid = 'c1rp-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 2, T0); await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'Usage limit reached (C1 rp)', kind: 'notification', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-rp' } });
    await NZx.rebuildHistory(s, sid, before, {});
    const n = s._normalizer.resolveResetCreditOffers(['acc-rp'], { kind: 'used', at: Date.now() + 5, untilSec: 60 });
    await NZx.rebuildHistory(s, sid, before, {});
    const m = s._normalizer.messages.find((x) => /Usage limit reached \(C1 rp\)/.test(textOf(x)));
    return { n, resolved: !!(m && m.resetCredit && m.resetCredit.resolved) };
  };
  const rp = await repoint(NZ, 'green');
  const rpRed = await repoint(nzCopy('no-repoint', '    e.msg = m;   // re-pointed: a later fact (a credit used) edits the card this view shows now\n', ''), 'red');
  ok(rp.n === 1 && rp.resolved, 'C1 (r7351 S4): the ring\'s entry is re-pointed at the card each rebuild draws — an offer resolved after the first rebuild is still answered after the next', J(rp));
  ok(rpRed.n === 1 && !rpRed.resolved, 'C1 RED CONTROL (no re-point): the next rebuild draws the first card again — OPEN', J(rpRed));
  // ⑭ r7351 S4: A NOTICE INSIDE A RUNNING TURN carries that turn's number and keeps its own row; the prompt keeps its row (no consumer keys a
  // row by turn number: the page's minimap keys its markers by the turn object, a jump goes by startIdx); RED: turnMap without the rule
  {
    const s = mkSession(NZ, 'c1mt'); await NZ.rebuildHistory(s, 'c1mt', recs(0, 1, T0), {});
    const t = Date.now();
    NZ.feedLive(s, { type: 'user', uuid: 'cu-mt', timestamp: new Date(t).toISOString(), message: { role: 'user', content: 'question mid-turn (C1)' } });
    NZ.feedPeerCard(s, { fromName: 'VibeSpace', text: 'a notice inside the running turn (C1 mt)', kind: 'notification' });
    NZ.feedLive(s, { type: 'assistant', uuid: 'ca-mt', timestamp: new Date(t + 10).toISOString(), message: { id: 'cmsg_mt', role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: 'answer mid-turn' }] } });
    const msgs = s._normalizer.messages, q = msgs.find((m) => /question mid-turn/.test(textOf(m))), nt = msgs.find((m) => /inside the running turn/.test(textOf(m)));
    const rowsOf = (tm) => tm.filter((x) => x.role === 'user').map((x) => String(x.preview || '').slice(0, 40));
    const rows = rowsOf(s._normalizer.turnMap());
    const mwSrc = fs.readFileSync(path.join(REPO, 'src/message-window.js'), 'utf8');
    const MWred = MC1.load('src/message-window.js', anchored(mwSrc, 'if (turnIndex === lastTurn && !m.ownNotice) continue;', 'if (turnIndex === lastTurn) continue;', 'C1 red: turnMap without the notice rule'), 'turnmap-red');
    const rowsRed = rowsOf(MWred.MessageWindow.prototype.turnMap.call(s._normalizer));
    ok(!!q && !!nt && nt.turnIndex === q.turnIndex && rows.some((x) => /question mid-turn/.test(x)) && rows.some((x) => /inside the running turn/.test(x)),
      'C1 (r7351 S4): a notice INSIDE a running turn carries that turn\'s number and keeps its own row; the prompt\'s row stays', J({ q: q && q.turnIndex, n: nt && nt.turnIndex, rows: rows.slice(-3) }));
    ok(rowsRed.some((x) => /question mid-turn/.test(x)) && !rowsRed.some((x) => /inside the running turn/.test(x)), 'C1 RED CONTROL (turnMap without the notice rule): the notice\'s row is gone', J(rowsRed.slice(-3)));
  }
  // ⑮ r7351 S4: THE CODEX AND ACP MANAGERS' OWN NOTICE — it moves no turn number; a placement takes its own instant and says no op;
  // RED: the codex manager that counts it (its release line planted back)
  {
    const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
    const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
    const probe = (mm) => {
      const ops = []; mm.onOp((op) => ops.push(op));
      const t0 = mm.turnIndex;
      const own = mm.injectPeerCard({ fromName: 'VibeSpace', text: 'own notice (C1 x)', kind: 'notification', ownNotice: true });
      const t1 = mm.turnIndex;
      mm.injectPeerCard({ fromName: 'peer-x', text: 'a peer card (C1 x)', kind: 'peer' });
      const t2 = mm.turnIndex, ops2 = ops.length;
      const placed = mm.injectPeerCard({ fromName: 'VibeSpace', text: 'placed notice (C1 x)', kind: 'notification', ownNotice: true, at: 1234567 });
      return { moved: t1 - t0, peerMoved: t2 - t1, own: !!(own && own.ownNotice), placedTs: placed && placed.ts, placedOps: ops.length - ops2 };
    };
    const cx = probe(new CodexMessageManager('c1-cx')), acp = probe(new AcpMessageManager('c1-acp'));
    const cxSrc = fs.readFileSync(path.join(REPO, 'src/codex-message-manager.js'), 'utf8');
    const CXred = MC1.load('src/codex-message-manager.js', anchored(cxSrc, '    if (!ownNotice) this.turnIndex++;   // r7067 (b): an own notice (the ring\'s card) takes the turn it fell in, never one of its own\n', '    this.turnIndex++;\n', 'C1 red: codex counts the notice'), 'codex-red');
    const cxRed = probe(new CXred.CodexMessageManager('c1-cx-red'));
    const good = (x) => x.moved === 0 && x.peerMoved === 1 && x.own && x.placedTs === 1234567 && x.placedOps === 0;
    ok(good(cx) && good(acp), 'C1 (r7351 S4): the codex and the ACP managers\' own notice moves no turn number (a peer card still does); a placement takes its own instant and says no op', J({ cx, acp }));
    ok(cxRed.moved === 1, 'C1 RED CONTROL (the codex manager that counts it): the turn number moved', J(cxRed));
  }
  // ⑯ r7351: A NOTICE A REWIND MARKED keeps its mark at a rebuild (the cut's kind, carried from the card it was); RED: no carry
  const rewoundScene = async (NZx, tag) => {
    const sid = 'c1rw-' + tag, s = mkSession(NZx, sid);
    const before = recs(0, 2, T0); await NZx.rebuildHistory(s, sid, before, {});
    NZx.feedPeerCard(s, { fromName: 'VibeSpace', text: 'a notice the rewind took back (C1 rw)', kind: 'notification' });
    const live = s._normalizer.messages.find((m) => /the rewind took back/.test(textOf(m)));
    if (live) live.rewound = 'rollback';   // as rewind-ops applyRewound marks it
    await NZx.rebuildHistory(s, sid, before, {});
    const m = s._normalizer.messages.find((x) => /the rewind took back/.test(textOf(x)));
    return { found: !!m, rewound: m ? m.rewound || null : null };
  };
  const rw = await rewoundScene(NZ, 'green');
  const rwRed = await rewoundScene(nzCopy('no-rewound-carry', '    if (was && was.rewound && !m.rewound) m.rewound = was.rewound;\n', ''), 'red');
  ok(rw.found && rw.rewound === 'rollback', 'C1 (r7351): a notice a rewind marked keeps its mark at the next rebuild (the cut\'s kind)', J(rw));
  ok(rwRed.found && rwRed.rewound === null, 'C1 RED CONTROL (no carry): the notice comes back unmarked', J(rwRed));
  // ⑦ the page draws the counted line in its language (the rewind notice's contract) — its branch, read from the renderer
  const rend = fs.readFileSync(path.join(REPO, 'src/lib/chat-renderers.js'), 'utf8');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok(/msg\.noticeKind === 'notices-dropped'/.test(rend) && /t\('\{n\} earlier VibeSpace notices of this conversation were not kept', \{ n \}\)/.test(rend) && zh.includes('"{n} earlier VibeSpace notices of this conversation were not kept": "这个对话较早的 {n} 条 VibeSpace 提示没有保留"') && ja.includes('"{n} earlier VibeSpace notices of this conversation were not kept":'),
    'C1: the page draws the counted line by its number in this device\'s language (en / zh / ja)');
}

// ── C2 OF STAGE C (主开发 r7043 / r7047 / r7067; RE-FORMED r7676 on lane lg-rewind's weight): THE HUB LEARNS WHAT IS ON SCREEN, INERT ─
// PURE src/shown-clock.js (the shown clock, the held verdict, the off-screen part). THE WEIGHT IS LANE lg-rewind's (src/history-weight.js
// recordWeight / historyCensus, MessageWindow.fedChars — their legs: test-memory-census §7): C2 hands their census the «off» sessions
// only, and keeps no weight, no census row and no budget of its own. Each leg with its red (a mutant copy that forgets the piece).
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const MC2 = mutantCopies('c2-shown', REPO);
  const SC = require(path.join(REPO, 'src/shown-clock.js'));
  const HW = require(path.join(REPO, 'src/history-weight.js'));   // lane lg-rewind's weight (read, never changed)
  // ① THE MUST (memo 2's skeptic): a window shown for TWO HOURS and hidden ONE MINUTE ago is one minute off screen — held, never released;
  // the end of a showing is its own time; two pages: one hiding keeps it shown while the other shows it
  const T0 = 1_800_000_000_000, H2 = 2 * 3600 * 1000, M1 = 60 * 1000;
  const clock = (SCx) => {
    const s = {}; SCx.noteShown(s, 'page-a', true, T0); SCx.noteShown(s, 'page-a', false, T0 + H2);
    const s2 = {}; SCx.noteShown(s2, 'a', true, T0); SCx.noteShown(s2, 'b', true, T0 + 10); SCx.noteShown(s2, 'a', false, T0 + 20);
    const mid = SCx.shownNow(s2); SCx.noteGone(s2, 'b', T0 + 30);
    return { off: SCx.offScreenFor(s, T0 + H2 + M1), verdict: SCx.heldVerdict(s, T0 + H2 + M1), late: SCx.heldVerdict(s, T0 + H2 + 11 * M1), mid, end2: s2._shown.endAt, never: SCx.offScreenFor({}, T0), neverVerdict: SCx.heldVerdict({}, T0) };
  };
  const C0 = clock(SC);
  ok(C0.off === M1 && C0.verdict === 'recent' && C0.late === 'off' && C0.mid === true && C0.end2 === T0 + 30 && C0.never === null && C0.neverVerdict === 'off',
    'C2 THE MUST: a window shown for two hours and hidden one minute ago is ONE MINUTE off screen — held («recent»), off only past the ten-minute floor; one of two pages hiding leaves it shown; the end is the last page\'s; a conversation NO page has shown since the hub started has no end to count from and is «off» — let go first (r8512 (c))', JSON.stringify(C0));
  const scSrc = fs.readFileSync(path.join(REPO, 'src/shown-clock.js'), 'utf8');
  const SCR = require(MC2.write('src/shown-clock.js', anchored(scSrc, '  if (was && !is) c.endAt = Number(now) || 0;', '  if (was && !is) c.endAt = c.startAt;   // C2 RED: the end read off the start', 'c2-end-from-start'), 'c2-end-from-start'));
  const CR = clock(SCR);
  ok(CR.verdict === 'off' && CR.off === H2 + M1, `RED CONTROL (the showing's end read off its START): the window shown two hours and hidden one minute ago counts ${Math.round(CR.off / 60000)} minutes off screen — «${CR.verdict}», a release would take it`, JSON.stringify(CR));
  // ② THE OFF-SCREEN PART, weighed by THEIR count: five loaded conversations, one of each holding (shown / a turn running / a question
  // waiting / shown within the floor / off screen), one not loaded: lg-rewind's historyCensus handed the «off» one only
  const now = T0 + H2;
  const mk = (w, { shown = false, endAgo = null, running = false, asking = false, loaded = true } = {}) => {
    const s = { _historyLoaded: loaded, _isStreaming: running, _normalizer: { fedChars: w, pendingAsks: () => (asking ? [{ id: 'q' }] : []) } };
    if (shown) SC.noteShown(s, 'p', true, now - 1000); else if (endAgo != null) { SC.noteShown(s, 'p', true, now - endAgo - 1000); SC.noteShown(s, 'p', false, now - endAgo); }
    return s;
  };
  const map = new Map([['a', mk(100, { shown: true })], ['b', mk(200, { running: true, endAgo: 3600e3 })], ['c', mk(300, { asking: true, endAgo: 3600e3 })], ['d', mk(400, { endAgo: M1 })], ['e', mk(500, { endAgo: 11 * M1 })], ['f', mk(9999, { loaded: false })]]);
  const handed = []; const spy = (ss) => { const list = [...ss]; handed.push(list.length); return HW.historyCensus(list); };
  const part = SC.offScreenPart(map.values(), now, spy), all = HW.historyCensus(map.values());
  const before = [...map.values()].map((x) => [x._historyLoaded, x._normalizer]);
  ok(part.count === 1 && part.chars === 500 && part.floorMin === 10 && handed.length === map.size + 3 && handed.slice(0, map.size).every((n) => n === 1) && handed.slice(map.size).join() === '1,5,6' && part.loaded === 5 && part.loadedChars === 1500 && part.resident === 6 && part.residentChars === all.chars && part.at === now && all.loadedChars === 1500 && SC.offScreenPart(map.values(), now, null) === null
    && [...map.values()].every((x, i) => x._historyLoaded === before[i][0] && x._normalizer === before[i][1]),
    `C2 THE OFF-SCREEN PART: lg-rewind's census handed the one «off» conversation — ${part.chars} characters — and every loaded one AT THE SAME MOMENT (r8512 MUST 3: ${part.loadedChars} of ${all.loadedChars}, the part never above it), and (C3 follow, r8979 (a)) every RESIDENT one beside them (${part.residentChars} of ${all.chars}; r9049 (4): each weighed once by their census to count the ${part.resident} that hold a history); shown, running, asking, recent held; INERT: nothing is let go; no census handed, no part`, JSON.stringify({ part, handed, all: all.loadedChars }));
  const PR = require(MC2.write('src/shown-clock.js', anchored(scSrc, "    if (offNow(s, now, floorMs)) off.push(s);", "    if (!shownNow(s)) off.push(s);   /* C2 RED: every conversation not shown counted off */", 'c2-off-not-shown'), 'c2-off-not-shown'));
  const partR = PR.offScreenPart(map.values(), now, HW.historyCensus);
  ok(partR.count === 4 && partR.chars === 1400, `RED CONTROL (a part that counts every conversation not on screen): a running turn, a waiting question and a window hidden a minute ago weighed as «off» — ${partR.count} conversations, ${partR.chars} characters`, JSON.stringify(partR));
  // ④ (主开发 r8512 MUST 1) A CREATOR THAT IS NOT A PAGE IS NOT COUNTED: the headless sinks (conversation-ops createHeadless, inbox-reopen's
  // headlessCreator — their own shape: a send, readyState open, `_headless`) show nothing they open, and emit no close; a page's socket
  // shows the window it opened. RED: a creator rule without the headless mark — the conversation no person looks at reads shown for ever
  const creators = (SCx) => {
    const sink = { readyState: 1, _headless: true, frames: [], send(f) { this.frames.push(f); } }, page = { readyState: 1, send() { } };
    const a = {}, b = {}; SCx.noteCreator(a, sink, now); SCx.noteCreator(b, page, now);
    return { headless: SCx.shownNow(a), headlessVerdict: SCx.heldVerdict(a, now + 3600e3), page: SCx.shownNow(b) };
  };
  const CRt = creators(SC), wcSrc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const opsSrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf8'), reopenSrc = fs.readFileSync(path.join(REPO, 'src/server/inbox-reopen.js'), 'utf8');
  ok(!CRt.headless && CRt.headlessVerdict === 'off' && CRt.page && wcSrc.includes("if (sessionMode === 'chat') require('./shown-clock.js').noteCreator(session, ws, Date.now());") && /_headless: true/.test(opsSrc) && /_headless: true/.test(reopenSrc),
    'C2 (r8512 MUST 1): a headless creator (an agent\'s or a job\'s open, a For-you reply reopening) shows NOTHING it opened — the conversation is «off» an hour on, let go first; a page\'s socket shows the window it opened; ws-create stamps the creator through the clock\'s one rule, and both real sinks carry the mark', JSON.stringify(CRt));
  const CRR = creators(require(MC2.write('src/shown-clock.js', anchored(scSrc, "creator._headless === true || ", "/* C2 RED: the headless mark not read */ ", 'c2-headless'), 'c2-headless')));
  ok(CRR.headless === true && CRR.headlessVerdict === 'shown', `RED CONTROL (a creator rule that does not read the headless mark): the conversation no person looks at reads «${CRR.headlessVerdict}» an hour on — never let go`, JSON.stringify(CRR));
  // ⑤ (r8512 (a)) THE COST ON THE LOOP: a thousand stand-in conversations — 600 shown, 200 shown within the floor, 150 past it whose cards
  // never asked, 50 past it whose cards did (half still asking) — the asks are walked for the 50 alone (the clock first; the cheap count
  // before the walk); the time measured and printed. RED: the release's order (every conversation's facts, then the clock: 1000 walks)
  const thousand = () => {
    const m = new Map(); let walks = 0;
    for (let i = 0; i < 1000; i++) {
      const asked = i >= 950;
      const s = { _historyLoaded: true, _isStreaming: false, _normalizer: { fedChars: 1000, _askIds: new Set(asked ? ['card'] : []), pendingAsks: () => { walks++; return asked && i % 2 ? [{ id: 'q' }] : []; } } };
      if (i < 600) SC.noteShown(s, 'p' + i, true, now - 1000);
      else if (i < 800) { SC.noteShown(s, 'p', true, now - M1 - 1000); SC.noteShown(s, 'p', false, now - M1); }
      else { SC.noteShown(s, 'p', true, now - 3600e3); SC.noteShown(s, 'p', false, now - 3600e3 + 1000); }
      m.set('c' + i, s);
    }
    return { m, walks: () => walks };
  };
  const cost = (SCx) => { const T = thousand(); const t0 = process.hrtime.bigint(); const p = SCx.offScreenPart(T.m.values(), now, HW.historyCensus); return { ms: Number(process.hrtime.bigint() - t0) / 1e6, walks: T.walks(), count: p.count, loaded: p.loaded }; };
  const CO = cost(SC);
  ok(CO.walks === 50 && CO.count === 175 && CO.loaded === 1000,
    `C2 (r8512 (a)) THE COST: a thousand stand-in conversations — the asks walked for the ${CO.walks} past the floor whose cards ever asked, none for the 600 shown, the 200 recent or the 150 whose cards never asked; ${CO.count} off of ${CO.loaded} loaded; measured ${CO.ms.toFixed(2)} ms on this machine`, JSON.stringify(CO));
  const COR = cost(require(MC2.write('src/shown-clock.js', anchored(scSrc, "    if (offNow(s, now, floorMs)) off.push(s);", "    if (heldVerdict(s, now, factsOf(s)) === 'off') off.push(s);   /* C2 RED: the release's order — every conversation's facts first */", 'c2-facts-first'), 'c2-facts-first')));
  C2_COST = `C2's off-screen part over 1000 stand-in conversations ${CO.ms.toFixed(2)} ms, ${CO.walks} walks (the release's order ${COR.ms.toFixed(2)} ms, ${COR.walks} walks)`;
  ok(COR.walks === 1000 && COR.count === 175, `RED CONTROL (the release's order: every conversation's facts, then the clock): ${COR.walks} walks of the asks for the same answer (${COR.count} off) — measured ${COR.ms.toFixed(2)} ms`, JSON.stringify(COR));
  // ③ NO SECOND WEIGHT, NO SECOND CENSUS, NO BUDGET of C2's own: the shown clock exports none; the sampler's caches list is the release's;
  // the System window reads lg-rewind's histories field and the part beside it on GET /api/sysinfo
  const srvSrc = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), railSrc = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-rail.js'), 'utf8');
  ok(SC.OFF_SCREEN_FLOOR_MS === 10 * 60 * 1000 && !Object.keys(SC).some((k) => /WEIGHT|textWeight|census/i.test(k)) && SC.HISTORY_BUDGET_DEFAULT === HW.HISTORY_LOADED_PROPOSED_CHARS && !/\brequire\(/.test(scSrc.replace("const { mayRun } = require('./server/turn-facts.js');", '').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')),
    'C2 (restated by C3, r8894): the shown clock is PURE (it requires nothing but the judge of a turn, which is PURE too: row B-5418 — their census is handed in) and holds no weight and no census; C3\'s budget policy lives here, its default the very number of lane lg-rewind\'s row (never a second one)', JSON.stringify(Object.keys(SC)));
  ok(srvSrc.includes("serverMemory: memSampler.latest() || undefined, historiesOff: require('./src/server/history-release.js').offPart(activeSessions.values()) });") && !srvSrc.includes('history-census')
    && /function offPart\(sessions\) \{\n  const list = \[\.\.\.\(sessions \|\| \[\]\)\];[^\n]*\n  const p = SHOWN\.offScreenPart\(list, now\(\), HW\.historyCensus, \{ floorMs \}\);\n  const b = budgetNow\(\);\n  return p \? \{ \.\.\.p, budget: b, held: b > 0 \? heldNow\(list, b\) : null \} : null;/.test(fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8'))
    && railSrc.includes("if (!hostId && d.serverMemory && d.historiesOff) d.serverMemory = { ...d.serverMemory, historiesOff: d.historiesOff };") && railSrc.includes("const h = c.histories, off = c.historiesOff || null, mi = ") && railSrc.includes("row(resid ? tr('chat histories in memory') : tr('chat histories loaded'), null,") && railSrc.includes("row(tr('chat histories off screen'), null,") && railSrc.includes("const now = off && off.at ? { loaded: off.loaded, loadedChars: off.loadedChars, resident: off.resident, residentChars: off.residentChars } : h;"),
    'C2 (wiring, restated by C3): GET /api/sysinfo hands the off-screen part (historiesOff) beside serverMemory — through the release\'s module (the floor and the budget IN FORCE beside it, C3); the System window draws both rows as characters (never summed into the caches\' heap bytes)');
}

// ── C3 OF STAGE C (主开发 r8894 GO): WHICH LOADED HISTORIES A HUB OVER ITS BUDGET LETS GO, AND IN WHAT ORDER — PURE src/shown-clock.js
// (letGoBar, releaseOrder, the budget's seam). Least recently shown first; off EVERY page for the WHOLE floor (a history no page ever
// showed: since it loaded); never a running turn, a waiting question, a rebuild, a non-ring harness or an older page; the pass stops at
// the budget — and (主开发 r9049 (1)) the held part never stops it from letting go of the rest. Each with its red (a mutant copy).
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const MC3 = mutantCopies('c3-policy', REPO);
  const SC = require(path.join(REPO, 'src/shown-clock.js'));
  const scSrc = fs.readFileSync(path.join(REPO, 'src/shown-clock.js'), 'utf8');
  const T0 = 1_800_000_000_000, MIN = 60 * 1000, FLOOR = 10 * MIN;
  const cl = (caps = [SC.LET_GO_CAP]) => new Map([[{}, { caps: ['op-seq', 'history-on-show', ...caps] }]]);
  // a: hidden 30 min ago; b: hidden 15 min ago; c: shown; d: never shown, loaded 40 min ago; e: never shown, loaded 2 min ago; f: an older page
  const mk = (o) => ({ _historyLoaded: true, clients: cl(), ...o });
  const hid = (ago) => ({ by: new Set(), endAt: T0 - ago, startAt: T0 - ago - MIN });
  const W = { a: 400, b: 300, c: 500, d: 200, e: 100, f: 50, g: 70 };
  const world = () => {
    const S = { a: mk({ _shown: hid(30 * MIN) }), b: mk({ _shown: hid(15 * MIN) }), c: mk({ _shown: { by: new Set(['p']), endAt: 0, startAt: T0 - MIN } }), d: mk({ _loadedAt: T0 - 40 * MIN }), e: mk({ _loadedAt: T0 - 2 * MIN }), f: mk({ _shown: hid(50 * MIN), clients: cl([]) }), g: mk({ _shown: hid(60 * MIN), clients: new Map([[{ _headless: true }, {}], [{}, { caps: ['op-seq', 'history-on-show', SC.LET_GO_CAP] }]]) }) };   // g: a headless creator's sink (no caps) beside a page that said the word
    for (const [k, s] of Object.entries(S)) s.tag = k;
    return S;
  };
  const plan = (SCx, budget, S = world()) => { const r = SCx.releaseOrder(Object.values(S), T0, { budget, floorMs: FLOOR, weightOf: (s) => W[s.tag], ringOk: () => true }); return { ...r, order: r.order.map((s) => s.tag) }; };
  const P = plan(SC, 1000);
  ok(P.stop === null && JSON.stringify(P.order) === '["g","d","a","b"]' && P.loadedChars === 1620 && P.heldChars === 650,
    `C3 (PURE): the order is LEAST RECENTLY SHOWN FIRST — g (60 min: its clients a headless creator's sink, which is no page, and a page that said the word), a history no page ever showed counted off since it LOADED (d, 40 min), then a (30 min), then b (15 min); the shown (c), the just loaded (e: 2 min, less than the floor) and the older page (f) are held — ${JSON.stringify(P)}`);
  const stops = { off: plan(SC, 0).stop, under: plan(SC, 2000).stop, held: plan(SC, 600) };
  ok(stops.off === 'off' && stops.under === 'under' && stops.held.stop === null && JSON.stringify(stops.held.order) === '["g","d","a","b"]' && stops.held.heldChars === 650,
    'C3 (PURE) + 主开发 r9049 (1): the stops — the budget OFF lets nothing go; a hub within its budget nothing; the HELD part alone over the budget (650 of 600) NEVER stops the rest: every history it may let go is in the order (the held-over stop C3 was taken with is gone)', JSON.stringify({ off: stops.off, under: stops.under, held: { stop: stops.held.stop, order: stops.held.order, heldChars: stops.held.heldChars } }));
  // RED CONTROLS, each a copy that forgets one piece
  const red = (needle, repl, tag) => require(MC3.write('src/shown-clock.js', anchored(scSrc, needle, repl, tag), tag));
  const R1 = plan(red("  cands.sort((a, b) => (a.since - b.since) || (b.w - a.w));", "  cands.sort((a, b) => (b.since - a.since));   // C3 RED: newest first", 'c3-newest-first'), 1000);
  const R2 = plan(red("  if (loadedChars <= budget) return out('under');\n", "  if (loadedChars <= budget) return out('under');\n  if (heldChars > budget) return out('held-over');   // C3 RED: the held-over stop back\n", 'c3-pure-held-over-back'), 600);
  const R3 = plan(red("  if (since == null || (Number(now) || 0) - since < floorMs) return 'recent';", "  if (since == null) return 'recent';   // C3 RED: no floor", 'c3-no-floor'), 1000);
  const R4 = plan(red("  if (end > 0) return end;\n  const at = Number(session._loadedAt) || Number(session._ringAt) || Number(session._unseenAt) || 0;", "  if (end > 0) return end;\n  return 0;   // C3 RED: never shown = off for ever", 'c3-never-forever'), 1000);
  const R5 = plan(red("if (!(k && k._headless === true) && !(c && Array.isArray(c.caps) && c.caps.includes(LET_GO_CAP))) return 'old-page';", "if (!c) return 'old-page';   /* C3 RED: the caps word not read */", 'c3-no-caps'), 1000);
  ok(JSON.stringify(R1.order) === '["b","a","d","g"]' && R2.stop === 'held-over' && R2.order.length === 0 && R3.order.includes('e') && R4.order.includes('e') && R5.order.includes('f'),
    'C3 RED CONTROLS: newest first lets go of the window hidden last; with the held-over stop back NOTHING goes (the red of r9049); without the floor the window loaded 2 min ago goes; «never shown = off for ever» lets the just-loaded one go; without the caps word an older page\'s window goes',
    JSON.stringify({ R1: R1.order, R2: [R2.stop, R2.order], R3: R3.order, R4: R4.order, R5: R5.order }));
  // C3's FOLLOW (r8975 (1) (4); r8979): THE NEW BARS — an attach still in its waits (its entry down, pending) is a page that shows it; a
  // history that cannot be read back now is held; a ring-drawn history is resident only past one ring of growth. Each with its red.
  {
    const attaching = mk({ _shown: hid(30 * MIN), clients: new Map([[{}, { caps: ['op-seq', 'history-on-show', SC.LET_GO_CAP], pending: true }]]) });
    const offline = mk({ _shown: hid(30 * MIN) });
    const ringIn = { _historyLoaded: false, _historyNotLoaded: 'not_shown', _ringChars: 1000, _shown: hid(30 * MIN), clients: cl() };
    const B = { attaching: SC.letGoBar(attaching, T0, { floorMs: FLOOR, ringOk: true }), offline: SC.letGoBar(offline, T0, { floorMs: FLOOR, ringOk: true, readable: false }),
      within: SC.letGoBar(ringIn, T0, { floorMs: FLOOR, ringOk: true, weight: 1000 + SC.RING_MARGIN }), grown: SC.letGoBar(ringIn, T0, { floorMs: FLOOR, ringOk: true, weight: 1001 + SC.RING_MARGIN }), kind: SC.residentKind(ringIn, 1001 + SC.RING_MARGIN) };
    const noPending = red("  if (s.clients && typeof s.clients.values === 'function') for (const c of s.clients.values()) if (c && c.pending === true) return 'attaching';", "  /* C3 RED: an attach in its waits not read */", 'c3-no-attaching');
    ok(B.attaching === 'attaching' && B.offline === 'unreadable' && B.within === 'ring-within' && B.grown === null && B.kind === 'grown' && SC.RING_MARGIN === 750000
      && noPending.letGoBar(attaching, T0, { floorMs: FLOOR, ringOk: true }) === null,
      'C3 follow (PURE): an attach still in its waits holds the history («attaching»; RED: a copy that does not read it lets it go); a history that cannot be read back now is held («unreadable»); a ring-drawn history is a candidate only past ONE RING (750 000 characters) of growth since its draw', JSON.stringify(B));
  }
  // 主开发 r9049: THE GROWTH's THIRD DOOR — a chat conversation whose manager was never drawn since the hub started (boot-restore made it
  // empty; the live feed fills it while no page attaches) counts its growth from 0; a terminal, a conversation with no manager, or one
  // whose reader refused (another cause) is not one. RED: a copy without the door leaves it where nobody looks
  {
    const never = { mode: 'chat', _normalizer: {}, clients: cl() };
    const K = { past: SC.residentKind(never, SC.RING_MARGIN + 1), within: SC.residentKind(never, SC.RING_MARGIN), terminal: SC.residentKind({ mode: 'terminal', _normalizer: {} }, 2e6), noMgr: SC.residentKind({ mode: 'chat' }, 2e6),
      refused: SC.residentKind({ mode: 'chat', _normalizer: {}, _historyNotLoaded: 'reader_busy' }, 2e6), bar: SC.letGoBar({ ...never, _shown: hid(30 * MIN) }, T0, { floorMs: FLOOR, ringOk: true, weight: 2e6 }) };
    // row B-0577: a history NOBODY LOOKED AT is drawn whole from the copy kept here: resident as a loaded one, and let go as one; a reader's other refusals are not
    const { NOT_LOOKED } = require(path.join(REPO, 'src/transcript-service.js')), kept = { ...never, _historyLoaded: false, _historyNotLoaded: 'transcript_reader_restarting', _historyNotLoadedInfo: { readerCause: NOT_LOOKED }, _shown: hid(30 * MIN) }, stays = red("  if (s._historyNotLoaded != null && s._historyNotLoadedInfo?.readerCause === NOT_LOOKED) return 'loaded';", '', 'not-looked-stays');
    const L = [kept, { ...kept, _historyNotLoadedInfo: { readerCause: 'made up' } }, { ...kept, _shown: hid(1 * MIN) }].map((s) => `${SC.residentKind(s, 10)}, ${SC.letGoBar(s, T0, { floorMs: FLOOR, ringOk: true })}`), L2 = `${stays.residentKind(kept, 10)}, ${stays.letGoBar(kept, T0, { floorMs: FLOOR, ringOk: true })}`;
    ok(JSON.stringify(L) === JSON.stringify(['loaded, null', 'null, not-loaded', 'loaded, recent']) && L2 === 'null, not-loaded', 'a history nobody looked at, for its machine did not let VibeSpace look by itself, may be let go from memory past the floor as a loaded one; RED (a copy without the door): it stays until a person looks', JSON.stringify([L, L2]));
    const noDoor = red("  const drawn = s._historyNotLoaded === 'not_shown' || (s._historyNotLoaded == null && s.mode === 'chat' && !!s._normalizer);", "  const drawn = s._historyNotLoaded === 'not_shown';   // C3 RED: the never-drawn door shut", 'c3-no-never-drawn');
    ok(K.past === 'grown' && K.within === null && K.terminal === null && K.noMgr === null && K.refused === null && K.bar === null && noDoor.residentKind(never, 2e6) === null,
      'C3 SECOND FOLLOW (PURE, r9049): a chat conversation whose manager was NEVER drawn since the hub started is a candidate past one ring of growth from 0 (its bar null when off screen past the floor); not within one ring, not a terminal, not one with no manager, not one whose reader refused; RED CONTROL (the door shut): it stays where nobody looks', JSON.stringify(K));
  }
  // B-54e3 unit 1 (主开发 r13917, lane hub-loop-stalls): THE NEVER-DRAWN CLOCK — the leg above PLANTS a showing that ended; a conversation
  // restored at boot and never shown nor drawn has NO showing and no stamp: offSince knew no moment for it, letGoBar answered 'recent' for
  // ever and it was never let go. The release's pass stamps its moment at the FIRST pass that sees it (noteUnseen, one stamp, never the ring
  // stamp); offSince reads it last; the floor counts from there. RED: offSince without the stamp (the release's road)
  {
    const truly = () => ({ mode: 'chat', _normalizer: {}, clients: cl() });
    const barOf = (s, at, M = SC) => M.letGoBar(s, at, { floorMs: FLOOR, ringOk: true, weight: 2e6 });
    const n0 = truly(), before = barOf(n0, T0);
    const n1 = truly(), first = SC.noteUnseen(n1, T0 - 30 * MIN), again = SC.noteUnseen(n1, T0 - 5 * MIN), since = SC.offSince(n1), past = barOf(n1, T0);
    const n2 = truly(); SC.noteUnseen(n2, T0 - 2 * MIN); const within = barOf(n2, T0);
    const not = { loaded: SC.noteUnseen({ ...truly(), _historyLoaded: true }, T0), ring: SC.noteUnseen({ ...truly(), _historyNotLoaded: 'not_shown', _ringAt: T0 - MIN }, T0),
      ended: SC.noteUnseen({ ...truly(), _shown: hid(30 * MIN) }, T0), terminal: SC.noteUnseen({ mode: 'terminal', _normalizer: {} }, T0), noMgr: SC.noteUnseen({ mode: 'chat' }, T0) };
    const noClock = red("  const at = Number(session._loadedAt) || Number(session._ringAt) || Number(session._unseenAt) || 0;", "  const at = Number(session._loadedAt) || Number(session._ringAt) || 0;   // C3 RED: no moment for a never-drawn conversation", 'nd-no-clock');
    const n3 = truly(); SC.noteUnseen(n3, T0 - 30 * MIN); const redBar = barOf(n3, T0, noClock);
    ok(before === 'recent' && first === true && again === false && since === T0 - 30 * MIN && past === null && within === 'recent' && Object.values(not).every((v) => v === false) && redBar === 'recent',
      'B-54e3 unit 1 (PURE, r13917): a TRULY never-shown, never-drawn chat conversation (no showing, no stamp) stood «recent» for ever; its first sight stamps ONE moment (a second sight keeps the first), offSince reads it, and past the floor its bar is null — inside the floor still «recent»; nothing else is stamped (a load, a ring draw, an ended showing, a terminal, no manager: their own moments); RED CONTROL (offSince without the stamp): «recent» for ever', JSON.stringify({ before, first, again, since: since && T0 - since, past, within, not, redBar }));
  }
  // r9049 (4): THE WORDS — the System row counts only the conversations that HOLD a history (a weight above 0); the Settings row's note
  // says «in memory» as the row does; the row says what of it cannot be let go now (r9049 (1), from the part's `held`)
  {
    const cen = (list) => ({ conversations: list.length, chars: list.reduce((t, x) => t + (x.w || 0), 0), loaded: list.filter((x) => x._historyLoaded).length, loadedChars: list.filter((x) => x._historyLoaded).reduce((t, x) => t + (x.w || 0), 0) });
    const part = SC.offScreenPart([{ _historyLoaded: true, w: 10, clients: cl() }, { mode: 'terminal', w: 0 }, { _historyNotLoaded: 'not_shown', w: 5 }, { mode: 'chat', w: 0 }], T0, cen, { floorMs: FLOOR });
    const schemaSrc = fs.readFileSync(path.join(REPO, 'src/lib/settings-schema.js'), 'utf8'), railS = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-rail.js'), 'utf8');
    ok(part.resident === 2 && part.residentChars === 15 && part.loaded === 1 && schemaSrc.includes("details: [t('On: when the chat histories in memory on this hub pass their budget") && !schemaSrc.includes('chat histories loaded on this hub')
      && railS.includes("tr('{x} cannot be let go now', { x: mi(off.held) })"),
      'C3 SECOND FOLLOW (r9049 (4)): the System row counts the conversations that HOLD a history (2 of 4: a terminal and an empty manager are not), the Settings row\'s note says «in memory», and the row says what cannot be let go now', JSON.stringify(part));
  }
  // THE SEAM's TEXT (the load line's form): absent ⇒ the default (lane lg-rewind's number); 0 / off ⇒ off; a number, with Ki / Mi / Gi;
  // anything else ⇒ the default AND said; the floor's seam takes ≥ 1000 ms only
  const B = { none: SC.budgetOf(undefined), empty: SC.budgetOf(' '), zero: SC.budgetOf('0'), off: SC.budgetOf('Off'), n: SC.budgetOf('1048576'), mi: SC.budgetOf('512Mi'), bad: SC.budgetOf('lots'), badSaid: SC.budgetWords('lots'), okSilent: SC.budgetWords('512Mi'), floor: SC.floorOf('2000'), floorBad: SC.floorOf('5') };
  ok(B.none === 256 * 1048576 && B.empty === B.none && B.zero === 0 && B.off === 0 && B.n === 1048576 && B.mi === 512 * 1048576 && B.bad === B.none && /not a number of characters/.test(B.badSaid || '') && B.okSilent === null && B.floor === 2000 && B.floorBad === 10 * MIN,
    'C3: VIBESPACE_HISTORY_BUDGET — absent: 256 Mi characters (ON, 主开发 r8894); 0 / off: OFF (today, the rollback); a number (Ki/Mi/Gi); a value not read stands at the default and is SAID; VIBESPACE_HISTORY_FLOOR_MS ≥ 1000 only', JSON.stringify(B));
  // THE ACT's ONE CALLER: only src/server/history-release.js rebuilds a LOADED history from its ring (the hidden attach's ring rebuild
  // runs only for a history not loaded, a copy nobody looked at that was let go among them); the act touches no store of the page's (drafts, uploads) — it rebuilds the manager and sends one frame
  const hrSrc = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8'), wsSrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const cvSrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), wsjs = fs.readFileSync(path.join(REPO, 'src/lib/ws.js'), 'utf8');
  const letGoFn = (cvSrc.match(/\n  _onHistoryLetGo\(msg = null\) \{\n[\s\S]*?\n  \}\n/) || [''])[0];
  ok(/session\._historyLoaded = false;[^\n]*\n  session\._loadedAt = 0;\n  if \(!sm\) session\._normEpoch = [^\n]*\n  const done = sm && deps\.rebuildHistory\(session, sid, sm\.raw\(\), \{[^\n]*notLoaded: 'not_shown'/.test(hrSrc) && !/drafts|uploads|saveDraft|stateSync|getSyncStore/i.test(hrSrc.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, ''))
    && /if \(hidden && \(!session\._historyNotLoaded \|\| unlookedLetGo\(session\)\)\) \{/.test(wsSrc) && /const unlookedLetGo = \(s\) => !!s\.host && !s\._copyMark && notLooked\(s\._historyNotLoadedInfo\);/.test(wsSrc) && wsSrc.includes("require('./server/history-release.js').wire({ activeSessions, createSessionMessages, harnessOf, rebuildHistory, serverSetting, hosts });")
    && wsjs.includes("const ATTACH_CAPS = ['op-seq', 'letters', 'history-on-show', 'history-let-go', 'history-at', 'history-floor', 'history-floor-rewind', 'history-list-name'];") && wsjs.includes("(d.type === 'attach' || d.type === 'create') && !d.caps ? { ...d, caps: ATTACH_CAPS }") && fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8').includes('{ const c0 = session.clients.get(ws); if (c0) c0.caps = clientCaps(data); }') && /this\._seqPoisoned = true;\n    try \{ this\._reattach\(\); \} catch \{ \}/.test(letGoFn) && !/_chatInput|clearDraft|saveDraft|_upload/.test(letGoFn),
    'C3: ONE act (history-release.js clears «loaded» in the turn it rebuilds from the ring as not_shown) wired once by the ws-handler; it touches no page store (the typed words live in the drafts store and the box, an upload in the box); the page says the caps word on its attach AND its create (the creating page\'s client entry keeps it) and, at the frame, re-attaches by the reorder heal\'s road — its box untouched', JSON.stringify({ letGoFn: letGoFn.length }));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed${C2_COST ? '; ' + C2_COST : ''}${C3_PACE ? '; ' + C3_PACE : ''}${CX_PACE ? '; ' + CX_PACE : ''})` : `\nALL PASS (${pass}${C2_COST ? '; ' + C2_COST : ''}${C3_PACE ? '; ' + C3_PACE : ''}${CX_PACE ? '; ' + CX_PACE : ''})`);
process.exit(fail ? 1 : 0);
