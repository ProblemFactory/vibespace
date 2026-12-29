#!/usr/bin/env node
// test-usage-walk-bounds — lane lg-remote-hardening (row B-5278 unit 1; the coordinator's r442): THE TWO USAGE ROADS, bounded.
// FAST, in-process (the walker in this process; the shipped scanner and the agent's walk child each as one node child over
// the same fixture). Nothing large is allocated; no clock is read for a bound (the time bound runs on an injected clock).
//   ① L1 THE WALK's RUN BOUND (src/usage-walker.js, the shipped scanner's B-6ded law): a walk stops after a WHOLE line once
//     its output is spent, says `more`, its cursor that line's; the next walks land the rest, each record once, in order;
//     the scanner stops at the same line with the same cursor bytes; the agent's walk child takes `--max-out` and says
//     __more__; a time bound on an injected clock, counted from the walk's start or from its first line read (the push);
//     a compressed rollout stopped part-way (zpart) and read on, the scanner the same. CONTROLS: the line check cut, the time
//     check cut, the compressed rollout's line check cut — each passes its bound.
//   ② THE PUSH (src/agentd/answer-caps.js): a walk stopped on its bound has the rest walked after THAT batch's ack, never
//     before (a kick waits, at most the wait); a refused batch ends the wait; the dropped count rides the LAST chunk (a walk
//     with only dropped records still sends it); THE LOOP RUN (usagePushLoop over a stand-in child and hand-run timers): the
//     ack walks the rest, no ack walks again after the wait, one walk at a time, a dead link walks nothing. CONTROLS: the
//     batch's mark cut, the loop's wait cut — a kick walks before the ack.
//   ③ L2 THE CURSOR MAP = THE FILES ON DISK (the device walk child's: opt-in; the hub's own walk keeps its hourly L0 sweep),
//     by the hub's own proof (src/usage-history.js L0): an entry is dropped only when
//     its own folder was listed this walk, no longer holds its file, and still holds a LIVE entry — a gone file, agent or
//     rollout beside a live one; KEPT: an emptied folder (an unmounted mount point answers just that), a gone project
//     folder, a session with no subagents folder, one that could not be read (a file where it should be), a blocked one,
//     an unlisted projects or codex root. The scanner writes the same cursor bytes. CONTROL: the live-entry guard cut, in a
//     copy, drops the emptied folder's entries.
//   ④ L3 ONE EVENT's STRINGS: an id over 256 bytes or no string at all DROPPED AND COUNTED (never cut), a model over 128
//     bytes and a path over 4096 read as unknown; the cursor keeps no unbounded id; the scanner the same, its count as its
//     last line; the agent's child says __oversize__; a rollout's model persisted in its cursor bounded too; the hub's own
//     in-process walk says its count. The hub: usageScan hands down the harvest's bound and the map without sid, reads
//     __more__ / __oversize__; the count is said once on each road; an event-less walk still moves the hub's kept cursor.
//     CONTROL: the drop cut, in a copy.
//   ⑤ THE OLDEST AGENT THAT SAYS usage-scan-hub-cursor (18e7d9436, its walker a fixture checked against the history):
//     its walker, handed the map without sid, walks exactly as with it — events and cursors.
//   ⑥ B-5278 (b): ONE RECORD OVER THE LINE (its raw line 64 KiB of text, a 9 KB model and path, over a stand-in 4 KiB line) is pushed,
//     acked and never walked again — the push goes on. CONTROL: the producer's name cap cut, in a copy: refused at every walk.
//   ⑨ WHAT A DEVICE's WALK LEFT UNREAD IS TOLD (B-41bc unit 3, 主开发 r16491): the agent's walk child whose hub hears it goes on past a file
//     whose read is refused and names it (an older hub's ends by it, as before); one refused day folder costs that day alone, never all of
//     Codex, in the agent and in the shipped scanner, the list otherwise in Node's own order; the push tells it once, and again when it
//     changes or the hub asks anew; the hub keeps it with since when, its journal says the code alone, once. Each with its red.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { endAndRemove } from './lib/folder-end.mjs';   // r18434: the folder goes once nothing is owed to it (⑨'s machine lists are written by the store writer's thread)
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkbounds-'));
const W = require('../src/usage-walker.js');
const AC = require('../src/agentd/answer-caps.js');
const DOOR = require('../src/mount-door.js');
const SCANNER = path.join(REPO, 'data/bin/vibespace-usage-scan');
const AGENT = path.join(REPO, 'src/agentd/agentd.js');
const M = mutantCopies('usage-walk-bounds', REPO);
const WSRC = read('src/usage-walker.js');
let skipped = 0;

const TS = '2026-11-20T10:00:00.000Z';
const rec = (rid, { model = 'claude-fable-5', mid, cwd } = {}) => JSON.stringify({
  type: 'assistant', requestId: rid, timestamp: TS, ...(cwd ? { cwd } : {}),
  message: { id: mid || ('msg_' + rid), model, usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 5 } },
}) + '\n';
const put = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
const homeOf = (tag) => { const h = path.join(tmp, tag); fs.mkdirSync(path.join(h, '.claude', 'projects'), { recursive: true }); fs.mkdirSync(path.join(h, '.codex', 'sessions'), { recursive: true }); return h; };
const projOf = (h, pd) => path.join(h, '.claude', 'projects', pd);
const cxDirOf = (h) => path.join(h, '.codex', 'sessions');
const walk = (Lib, h, opts = {}) => Lib.runUsageWalk({ home: h, codexSessionsDir: cxDirOf(h), cursors: {}, ...opts });
const scan = (h, cursors, env = {}) => {
  const cf = path.join(h, 'scan-cursor.json'); fs.writeFileSync(cf, JSON.stringify(cursors));
  const out = execFileSync(process.execPath, [SCANNER], { encoding: 'utf8', env: { ...process.env, HOME: h, CODEX_HOME: path.join(h, '.codex'), VIBESPACE_USAGE_CURSOR: cf, ...env }, timeout: 30000 });
  return { lines: out.split('\n').filter(Boolean), cursorText: fs.readFileSync(cf, 'utf8') };
};
const child = (h, args) => {
  const r = spawnSync(process.execPath, [AGENT, '--usage-scan-child', path.join(h, 'none-cursor.json'), ...args], { encoding: 'utf8', env: { ...process.env, HOME: h, CODEX_HOME: path.join(h, '.codex') }, timeout: 30000 });
  const lines = String(r.stdout || '').split('\n').filter(Boolean);
  return { code: r.status, manifest: lines.length ? JSON.parse(lines[lines.length - 1]) : null, events: lines.slice(0, -1) };
};
const SID1 = 'a1a1a1a1-b2b2-c3c3-d4d4-e5e5e5e5e5e1', SID2 = 'a1a1a1a1-b2b2-c3c3-d4d4-e5e5e5e5e5e2', SID3 = 'a1a1a1a1-b2b2-c3c3-d4d4-e5e5e5e5e5e3', SID4 = 'a1a1a1a1-b2b2-c3c3-d4d4-e5e5e5e5e5e4';
const TID = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b', TID2 = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c';
const SID5 = 'a1a1a1a1-b2b2-c3c3-d4d4-e5e5e5e5e5e5';
const seqClock = (vals) => { let last = 0; return () => (last = vals.length ? vals.shift() : last + 1000); };   // an injected clock: these values, then +1 s a look

console.log('① L1 the walk\'s run bound: stops after a whole line, says more, the rest lands in later walks');
{
  const h = homeOf('l1'), p = projOf(h, '-home-u-a');
  for (const [sid, k] of [[SID1, 'a'], [SID2, 'b'], [SID3, 'c']]) { let s = ''; for (let i = 1; i <= 40; i++) s += rec(`req_${k}${String(i).padStart(3, '0')}`); put(path.join(p, sid + '.jsonl'), s); }
  const full = walk(W, h);
  const evBytes = Buffer.byteLength(full.events[0]) + 1, cap = evBytes * 50 + 7;
  ok(full.events.length === 120 && full.more === false, `unbounded (the hub's own in-process walk): all 120 records, more ${full.more}`, { n: full.events.length });
  const got = [], walks = []; let cur = {}, r;
  do { r = walk(W, h, { cursors: cur, maxOutBytes: cap }); got.push(...r.events); walks.push({ n: r.events.length, more: r.more, bytes: r.events.reduce((a, l) => a + Buffer.byteLength(l) + 1, 0) }); cur = r.cursors; } while (r.more && walks.length < 10);
  ok(walks.length === 3 && walks[0].more && walks[1].more && !walks[2].more && walks.slice(0, 2).every((w) => w.bytes >= cap && w.bytes < cap + evBytes) && got.join('\n') === full.events.join('\n'),
    `a ${cap}-byte bound: ${walks.length} walks (${walks.map((w) => w.n + (w.more ? '+more' : '')).join(', ')}), each stopped just past its bound after a WHOLE line; together every record once, in order`, walks);
  const first = walk(W, h, { maxOutBytes: cap });
  const stoppedIn = Object.entries(first.cursors).filter(([fp, c]) => c.offset < fs.statSync(fp).size);
  ok(stoppedIn.length === 1 && fs.readFileSync(stoppedIn[0][0]).subarray(0, stoppedIn[0][1].offset).toString('utf8').endsWith('\n') && Object.keys(first.cursors).length === 2,
    `the file it stopped in keeps the cursor of that whole line (${stoppedIn.length ? stoppedIn[0][1].offset : '?'} bytes, a line's end); the file after it has no entry yet`, first.cursors);
  const sc = scan(h, {}, { VIBESPACE_USAGE_SCAN_MAX_BYTES: String(cap) });
  ok(sc.lines.join('\n') === first.events.join('\n') && sc.cursorText === JSON.stringify(first.cursors), `the shipped scanner, the same bound: the same ${sc.lines.length} records and the same cursor bytes`, { scanner: sc.lines.length, walker: first.events.length });
  const ch = child(h, ['--max-out', String(cap)]);
  ok(ch.code === 0 && ch.manifest && ch.manifest.__more__ === true && ch.events.join('\n') === first.events.join('\n') && JSON.stringify(ch.manifest.__cursors__) === JSON.stringify(first.cursors),
    `the agent's walk child takes --max-out: the same ${ch.events.length} records, its manifest says __more__`, { code: ch.code, more: ch.manifest && ch.manifest.__more__ });
  const chAll = child(h, []);
  ok(chAll.code === 0 && chAll.events.length === 120 && !('__more__' in chAll.manifest) && read('src/agentd/agentd.js').includes("opts.maxOutBytes = argN('--max-out') || 32 * 1024 * 1024;"), `no bound named: the child walks under the scanner's own 32 MiB / 60 s (all 120 here, no __more__)`, { n: chAll.events.length });
  // the time bound, counted from the walk's START (the harvest roads: the hub's deadline is theirs) — a listing that ate it
  // leaves one line; counted from the first line READ (the push, r557 (1)) — the same listing leaves the walk its whole time
  const fromStart = walk(W, h, { maxMs: 2500, now: seqClock([0, 100000]) });
  const fromRead = walk(W, h, { maxMs: 2500, clock: 'read', now: seqClock([100000]) });
  ok(fromStart.more && fromStart.events.length === 1 && fromRead.more && fromRead.events.length === 3,
    `a 2.5 s time bound on an injected clock whose listing took 100 s: counted from the walk's start, ${fromStart.events.length} record (the harvest roads, the hub's deadline); counted from its first line read, ${fromRead.events.length} (the push: --clock-read)`, { start: fromStart.events.length, read: fromRead.events.length });
  const NoTime = M.load('src/usage-walker.js', anchored(WSRC, 'return now() - T0 >= Number(maxMs); };', 'return false; };', 'walk-time-bound'), 'walk-time-bound');
  ok(walk(NoTime, h, { maxMs: 2500, clock: 'read', now: seqClock([100000]) }).events.length === 120, 'CONTROL (the time check cut, in a copy): the same walk reads all 120 — RED');
  const Cut = M.load('src/usage-walker.js', anchored(WSRC, "          if (spent()) return; // B-5278 (L1) the run's bound: stop after this WHOLE line (its cursor is that line's)\n", '', 'walk-line-bound'), 'walk-line-bound');
  const cutFirst = walk(Cut, h, { maxOutBytes: cap });
  ok(cutFirst.events.length % 40 === 0 && cutFirst.events.length > 51, `CONTROL (the line check cut, in a copy): the walk passes its bound by whole files (${cutFirst.events.length} records for a ${cap}-byte bound) — RED`, { n: cutFirst.events.length });
  // a COMPRESSED rollout read part-way (r557 (5)): the run's bound stops inside it — `zpart` — and the next walks read on
  const zlib = require('node:zlib');
  if (!W.ZSTD_OK || typeof zlib.zstdCompressSync !== 'function') { skipped++; console.log('  - SKIP the compressed rollout legs: this runtime has no zstd'); }
  else {
    const hz = homeOf('l1z'), fz = path.join(cxDirOf(hz), '2026', '11', '20', `rollout-2026-11-20T10-00-00-${TID}.jsonl.zst`);
    let zbody = JSON.stringify({ timestamp: TS, type: 'turn_context', payload: { model: 'gpt-x', cwd: '/srv/p' } }) + '\n';
    for (let i = 1; i <= 30; i++) zbody += JSON.stringify({ timestamp: TS, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 10, output_tokens: 1 }, total_token_usage: { total_tokens: 100 + i * 11 } } } }) + '\n';
    put(fz, zlib.zstdCompressSync(Buffer.from(zbody)));
    const zAll = walk(W, hz), zTotal = zAll.events.reduce((a, l) => a + Buffer.byteLength(l) + 1, 0), zcap = (Buffer.byteLength(zAll.events[0]) + 1) * 10 + 50;   // a line + its newline, ten and a part: walks of 11, 11, 8 (a stop ON the last line is its own leg below)
    const zGot = [], zParts = []; let zc = {}, zr;
    do { zr = walk(W, hz, { cursors: zc, maxOutBytes: zcap }); zGot.push(...zr.events); zParts.push(zr.cursors[fz] && zr.cursors[fz].zpart); zc = zr.cursors; } while (zr.more && zParts.length < 8);
    ok(zAll.events.length === 30 && zParts.length >= 3 && zParts.slice(0, -1).every((z) => z === 1) && zParts[zParts.length - 1] === undefined && zGot.join('\n') === zAll.events.join('\n'),
      `a compressed rollout under a ${zcap}-byte bound: ${zParts.length} walks, each stopped one marked part-read (zpart), the last whole; every record once, in order`, { walks: zParts });
    const zsc = scan(hz, {}, { VIBESPACE_USAGE_SCAN_MAX_BYTES: String(zcap) }), z1 = walk(W, hz, { maxOutBytes: zcap });
    ok(zsc.lines.join('\n') === z1.events.join('\n') && zsc.cursorText === JSON.stringify(z1.cursors), 'the shipped scanner stops the compressed rollout at the same line, the same cursor bytes (zpart included)');
    const zEnd = walk(W, hz, { maxOutBytes: zTotal });
    ok(zEnd.events.length === 30 && zEnd.cursors[fz] && !('zpart' in zEnd.cursors[fz]), 'a bound that stops ON the last line leaves the rollout whole (no zpart): the next walk does not decompress it again for nothing');
    const ZCut = M.load('src/usage-walker.js', anchored(WSRC, '    if (stopAfterLine && stopAfterLine()) return false; // B-5278 (L1): after a WHOLE line\n', '', 'walk-zst-bound'), 'walk-zst-bound');
    ok(walk(ZCut, hz, { maxOutBytes: zcap }).events.length === 30, 'CONTROL (the compressed rollout\'s line check cut, in a copy): the walk passes its bound by the whole rollout — RED');
  }
}

console.log('② the push: the rest is walked after THAT batch\'s ack, never before; the dropped count rides the last chunk');
{
  const man = (extra) => JSON.stringify({ __cursors__: { f: { offset: 9 } }, ...extra });
  const stdout = (n, extra) => Array.from({ length: n }, (_, i) => JSON.stringify({ rid: 'r' + i, ts: 1 })).join('\n') + '\n' + man(extra) + '\n';
  const runLaw = (Lib, extra, refuseAt = -1) => {
    const st = { seq: 0, pendingCursors: new Map() }, out = []; let calls = 0, t0 = 1000;
    const r = Lib.usagePushWalked(st, stdout(1200, extra), (o) => { if (calls++ === refuseAt) return false; out.push(o); return true; }, () => { }, { now: () => t0 });
    return { st, r, out };
  };
  const a = runLaw(AC, { __more__: true });
  const waitBefore = AC.usagePushWaitMs(a.st, 1000 + 5000), waitLapsed = AC.usagePushWaitMs(a.st, 1000 + AC.PUSH_ACK_WAIT_MS);
  let more = 0; const acked = AC.usagePushAcked(a.st, a.r.seq, () => { }, () => { more++; });
  ok(a.r.more === true && waitBefore === AC.PUSH_ACK_WAIT_MS - 5000 && waitLapsed === 0 && acked === true && more === 1 && AC.usagePushWaitMs(a.st, 1000 + 6000) === 0,
    `a walk stopped on its bound: a kick 5 s later waits ${waitBefore} ms for that batch's ack (0 once ${AC.PUSH_ACK_WAIT_MS} ms passed: the hub's unacked batch walks again, as it always did); its ack walks the rest at once (${more}), and no wait is left`, { waitBefore, waitLapsed, more });
  const b = runLaw(AC, { __more__: true }, 1);
  ok(b.r.refusedAt === 1 && AC.usagePushWaitMs(b.st, 1000 + 1) === 0 && b.st.moreSeq === undefined, 'a bounded batch refused over the line: its pending cursor dropped and the wait with it (nothing is awaited that never went)');
  const c = runLaw(AC, { __oversize__: 3 });
  ok(c.out.length === 3 && c.out[2].oversize === 3 && c.out.slice(0, 2).every((o) => !('oversize' in o)) && c.out[2].seq === c.r.seq, 'the dropped records\' count (3) rides the LAST chunk with the seq, never another');
  const st4 = { seq: 0, pendingCursors: new Map() }, out4 = []; let committed4 = 0;
  const r4 = AC.usagePushWalked(st4, man({ __oversize__: 2 }) + '\n', (o) => { out4.push(o); return true; }, () => { committed4++; });
  ok(out4.length === 1 && out4[0].batch.length === 0 && out4[0].oversize === 2 && out4[0].seq === r4.seq && committed4 === 0 && st4.pendingCursors.has(r4.seq), 'a walk whose only records were dropped still sends their count (an empty batch with the seq), its cursor committed at the ack');
  const st5 = { seq: 0, pendingCursors: new Map() }; let committed5 = 0;
  const r5 = AC.usagePushWalked(st5, man({ __more__: true }) + '\n', () => { throw new Error('nothing to send'); }, () => { committed5++; });
  ok(r5.committed === true && r5.more === true && committed5 === 1, 'a walk stopped on its bound with nothing to send commits at once and says more (the agent walks the rest now)');
  // THE PUSH's LOOP, RUN (r557 (5)): usagePushLoop over a stand-in walk child and hand-run timers
  const loopOf = (Lib, outs) => {
    const q = []; let t = 1000;
    const timers = { setTimeout: (fn, ms) => { const tm = { fn, at: t + ms, live: true }; q.push(tm); return tm; }, clearTimeout: (tm) => { if (tm) tm.live = false; } };
    const due = (ms) => { t += ms; for (;;) { const i = q.findIndex((x) => x.live && x.at <= t); if (i < 0) break; const [x] = q.splice(i, 1); x.fn(); } };
    const st = { seq: 0, pendingCursors: new Map() }, sent = [], walks = [];
    Lib.usagePushLoop(st, { walk: (cb) => { walks.push(t); const o = outs.shift(); if (o === undefined) { st.held = cb; return; } cb(null, o); }, send: (o) => { sent.push(o); return true; }, commit: () => { }, now: () => t, timers });
    return { st, sent, walks, due };
  };
  const L1 = loopOf(AC, [stdout(3, { __more__: true }), stdout(2, {})]);
  L1.st.runWalk(); L1.st.kick(); L1.due(1500);
  const beforeAck = L1.walks.length; L1.st.acked(1); L1.due(0);
  ok(beforeAck === 1 && L1.walks.length === 2 && L1.sent.length === 2 && L1.sent[1].seq === 2, `a walk stopped on its bound: a kick 1.5 s later walks nothing (${beforeAck} walk) — its batch's ACK walks the rest at once (${L1.walks.length} walks)`, { walks: L1.walks });
  const L2 = loopOf(AC, [stdout(3, { __more__: true }), stdout(2, {})]);
  L2.st.runWalk(); L2.st.kick(); L2.due(1500); const held2 = L2.walks.length; L2.due(AC.PUSH_ACK_WAIT_MS);
  ok(held2 === 1 && L2.walks.length === 2, `no ack (the hub left the batch unacked): the kick waits ${AC.PUSH_ACK_WAIT_MS / 1000} s at most, then walks again from the committed cursor`, { walks: L2.walks });
  const L3 = loopOf(AC, [man({ __more__: true }) + '\n', stdout(1, {})]);
  L3.st.runWalk(); L3.due(200);
  ok(L3.walks.length === 2, 'a walk stopped on its bound with nothing to send walks the rest 200 ms later, unasked');
  const L4 = loopOf(AC, []);
  L4.st.runWalk(); L4.st.kick(); L4.due(1500); const during = L4.walks.length; L4.st.held(null, stdout(1, {})); L4.due(200);
  ok(during === 1 && L4.walks.length === 2, 'a kick while a walk runs walks again after it, never two at once');
  const L5 = loopOf(AC, [stdout(1, {})]); L5.st.dead = true; L5.st.runWalk(); L5.st.kick(); L5.due(5000);
  ok(L5.walks.length === 0, 'a dead link walks nothing');
  const AG = read('src/agentd/agentd.js');
  ok(AG.includes('AC.usagePushLoop(st, {') && AG.includes("String(AC.PUSH_WALK_MS), '--clock-read', ...(st.saysUnread ? ['--says-unread'] : [])],") && AG.includes('{ windowsHide: true, timeout: AC.PUSH_WALK_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024, env: spawnEnv() }, cb),') && AG.includes('if (st && st.acked) st.acked(msg.seq);'),
    `the agent runs that loop: its walk child under ${AC.sizeOf(AC.PUSH_WALK_BYTES)} / ${AC.PUSH_WALK_MS / 1000} s counted from its first line read, ${AC.PUSH_WALK_TIMEOUT_MS / 60000} min for the child (a listing of minutes, then its reading), the ack handed to it`);
  const LoopCut = M.load('src/agentd/answer-caps.js', anchored(read('src/agentd/answer-caps.js'), '    if (wait > 0) { if (!st.waitTimer)', '    if (false) { if (!st.waitTimer)', 'loop-wait'), 'loop-wait');
  const L6 = loopOf(LoopCut, [stdout(3, { __more__: true }), stdout(2, {})]); L6.st.runWalk(); L6.st.kick(); L6.due(1500);
  ok(L6.walks.length === 2, 'CONTROL (the loop\'s wait cut, in a copy): the kick walks before the bounded batch\'s ack — RED');
  const ACSRC = read('src/agentd/answer-caps.js');
  const NoMark = M.load('src/agentd/answer-caps.js', anchored(ACSRC, '  if (more) { st.moreSeq = seq; st.moreAt = now(); }', '  if (false) { }', 'push-mark'), 'push-mark');
  const d = runLaw(NoMark, { __more__: true });
  ok(NoMark.usagePushWaitMs(d.st, 1000 + 5000) === 0 && d.st.pendingCursors.has(d.r.seq), 'CONTROL (the batch\'s mark cut, in a copy): a kick walks at once while the bounded batch\'s ack is still pending — RED');
}

console.log('③ L2 the cursor map = the files on disk, by the hub\'s own proof: dropped only where its own folder was listed and still holds a live entry');
{
  const h = homeOf('l2'), P = path.join(h, '.claude', 'projects'), p1 = projOf(h, '-home-u-one'), p3 = projOf(h, '-home-u-three'), p4 = projOf(h, '-home-u-four');
  put(path.join(p1, SID1 + '.jsonl'), rec('req_k1'));
  fs.mkdirSync(path.join(p1, SID2), { recursive: true });                      // a session folder with no subagents folder
  put(path.join(p1, SID3, 'subagents'), 'not a folder\n');                     // a session's subagents folder that cannot be read
  put(path.join(p1, SID4, 'subagents', 'agent-live.jsonl'), rec('req_k4'));    // a subagents folder read, one agent gone from it
  put(path.join(p3, SID1 + '.jsonl'), rec('req_k3'));
  fs.mkdirSync(p4, { recursive: true });                                       // an EMPTIED folder (an unmounted mount point)
  const day = path.join(cxDirOf(h), '2026', '11', '20'), rollout = path.join(day, `rollout-2026-11-20T10-00-00-${TID}.jsonl`);
  put(rollout, JSON.stringify({ timestamp: TS, type: 'turn_context', payload: { model: 'gpt-x', cwd: '/srv/p' } }) + '\n');
  const key = (...a) => path.join(...a);
  const GONE = [key(p1, 'gone-' + SID1 + '.jsonl'), key(p1, SID4, 'subagents', 'agent-gone.jsonl'), key(day, `rollout-2026-11-20T10-00-00-${TID2}.jsonl`),
    key(p1, SID5, 'subagents', 'agent-z.jsonl'), key(p1, SID5, 'subagents', 'workflows', 'wf_1', 'agent-w.jsonl')];   // r557 (4): a DELETED session's agents (its folder gone from a live project folder)
  const KEPT = [key(P, '-home-u-two', SID1 + '.jsonl'), key(p1, SID2, 'subagents', 'agent-x.jsonl'), key(p1, SID3, 'subagents', 'agent-y.jsonl'), key(p4, SID1 + '.jsonl'), key(p4, SID2 + '.jsonl'), key(cxDirOf(h), '2026', '11', '19', `rollout-2026-11-19T10-00-00-${TID2}.jsonl`)];
  const map = { [key(p1, SID1 + '.jsonl')]: { offset: 0, lastRid: null }, [key(p1, SID4, 'subagents', 'agent-live.jsonl')]: { offset: 0, lastRid: null }, [rollout]: { offset: 0, lastRid: null } };
  for (const k of [...GONE, ...KEPT]) map[k] = { offset: 10, lastRid: 'x' };
  const r = walk(W, h, { cursors: map, prune: true });
  const has = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
  ok(GONE.every((k) => !has(r.cursors, k)) && r.pruned === GONE.length && KEPT.every((k) => has(r.cursors, k)) && has(r.cursors, key(p3, SID1 + '.jsonl')),
    `dropped (${r.pruned}): a gone file beside a live one, a gone agent beside a live one, a gone rollout beside a live one, a deleted session's agents and workflow agents; KEPT: an emptied folder's entries (an unmounted mount point answers just that), a gone project folder's, a session with no subagents folder, a folder that could not be read, a rollout day folder that is gone`, { pruned: r.pruned, kept: KEPT.filter((k) => has(r.cursors, k)).length, of: KEPT.length });
  const own = walk(W, h, { cursors: map });
  ok(GONE.every((k) => has(own.cursors, k)) && own.pruned === 0 && read('src/agentd/agentd.js').includes('    opts.prune = true;   // B-5278 (L2)'), 'the prune is the device walk child\'s (it asks for it); the hub\'s own in-process walk drops nothing here — its cursor writer keeps its own hourly L0 sweep', { pruned: own.pruned });
  const sc = scan(h, map);
  ok(sc.cursorText === JSON.stringify(r.cursors), 'the shipped scanner writes the same cursor bytes (the same five dropped, the same kept)', { scanner: Object.keys(JSON.parse(sc.cursorText)).length, walker: Object.keys(r.cursors).length });
  // a blocked folder (the door) keeps every entry — asked of the mount door the way the walk asks it
  const blockedKey = key(p3, 'gone-' + SID2 + '.jsonl');
  DOOR.register({ pathBlocked: (q) => (String(q).startsWith(p3) ? p3 : false) });
  let rb; try { rb = walk(W, h, { prune: true, cursors: { ...map, [key(p3, SID1 + '.jsonl')]: { offset: 0, lastRid: null }, [blockedKey]: { offset: 10, lastRid: 'x' } } }); } finally { DOOR.register(null); }
  ok(has(rb.cursors, blockedKey), 'a BLOCKED project folder (its storage not answering) is not read: its gone file\'s entry is kept beside its live one');
  const LiveCut = M.load('src/usage-walker.js', anchored(WSRC, '    if (!under || !rootLive) return false;', '    if (!under) return false;', 'prune-live-guard'), 'prune-live-guard');
  ok(!has(walk(LiveCut, h, { cursors: map, prune: true }).cursors, key(p4, SID1 + '.jsonl')), 'CONTROL (the live-entry guard cut, in a copy): the EMPTIED folder\'s entries are dropped — RED (a live cursor dropped re-walks its whole transcript)');
}

console.log('④ L3 one event\'s strings: an over-long id dropped AND counted, never cut; the count reaches the hub');
{
  const h = homeOf('l3'), p = projOf(h, '-home-u-c');
  const objRid = JSON.stringify({ type: 'assistant', requestId: { not: 'an id' }, timestamp: TS, message: { id: { nor: 'this' }, model: 'claude-fable-5', usage: { input_tokens: 1, output_tokens: 1 } } }) + '\n';
  put(path.join(p, SID1 + '.jsonl'), rec('req_ok1') + rec('req_okmid', { mid: 'msg_' + 'y'.repeat(300) }) + rec('req_model', { model: 'm'.repeat(200) }) + rec('req_cwd', { cwd: '/' + 'd'.repeat(5000) }) + objRid);
  put(path.join(p, SID2 + '.jsonl'), rec('req_' + 'x'.repeat(300)));   // its LAST record's id is the over-long one: the cursor's lastRid is bounded
  const rollout = path.join(cxDirOf(h), '2026', '11', '20', `rollout-2026-11-20T10-00-00-${TID}.jsonl`);
  put(rollout, JSON.stringify({ timestamp: TS, type: 'turn_context', payload: { model: 'g'.repeat(200), cwd: '/srv/p' } }) + '\n'
    + JSON.stringify({ timestamp: TS, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 50, cached_input_tokens: 10, output_tokens: 5 }, total_token_usage: { total_tokens: 55 } } } }) + '\n');
  const r = walk(W, h);
  const evs = r.events.map((l) => JSON.parse(l)), byRid = Object.fromEntries(evs.map((e) => [e.rid, e]));
  ok(r.oversize === 3 && evs.length === 4 && byRid.req_ok1 && byRid.req_model && byRid.req_model.model === null && byRid.req_cwd && byRid.req_cwd.cwd === null && !evs.some((e) => e.rid.length > 256 || (e.mid && e.mid.length > 256)),
    `an id over 256 bytes (a rid, a mid) or no string at all: DROPPED AND COUNTED (${r.oversize}), never cut; a 200-byte model and a 5001-byte path read as unknown (null); ${evs.length} events go`, { oversize: r.oversize, rids: evs.map((e) => e.rid.slice(0, 20)) });
  const fpLong = path.join(p, SID2 + '.jsonl'), lr = r.cursors[fpLong] && r.cursors[fpLong].lastRid;
  ok(typeof lr === 'string' && lr.length === 257 && lr === ('req_' + 'x'.repeat(300)).slice(0, 257) && Object.values(r.cursors).every((c) => Buffer.byteLength(JSON.stringify(c)) < 8192), `the cursor keeps no unbounded id: the dropped id's lastRid is its first 257 characters (still over the bound), every entry under 8 KiB`, { lastRid: lr && lr.length });
  const cx = evs.find((e) => e.be === 'codex');
  ok(cx && cx.model === null && r.cursors[rollout] && r.cursors[rollout].model === null, 'a rollout\'s 200-byte model reads as unknown in its event AND in its cursor entry (the map the hub keeps)', { model: cx && cx.model, cursorModel: r.cursors[rollout] && r.cursors[rollout].model });
  const sc = scan(h, {});
  ok(sc.lines.slice(0, -1).join('\n') === r.events.join('\n') && sc.lines[sc.lines.length - 1] === '{"__oversize__":3}' && AC.oversizeOf(sc.lines.join('\n') + '\n') === 3 && sc.cursorText === JSON.stringify(r.cursors),
    `the shipped scanner: the same ${sc.lines.length - 1} events and cursor bytes, its count as its own last line (${sc.lines[sc.lines.length - 1]}) — no rid, so an older hub's ingest skips it`, { last: sc.lines[sc.lines.length - 1] });
  const ch = child(h, []);
  ok(ch.code === 0 && ch.manifest.__oversize__ === 3, `the agent's walk child says __oversize__ (${ch.manifest && ch.manifest.__oversize__}) in its manifest`);
  ok(AC.droppedSaid('box-1', 2, 'usage push') === '[usage] box-1: 2 usage records left out of its usage push — an id longer than 256 bytes is no vendor id (B-5278); their tokens are not counted', `the hub's words: «${AC.droppedSaid('box-1', 2, 'usage push')}»`);
  // the hub's usageScan over a stand-in device: the harvest's bound handed down, the map without sid, the manifest read
  const { DeviceManager } = require('../src/agentd/client.js');
  const D = new DeviceManager({ dataDir: path.join(tmp, 'dm'), bundlePath: path.join(tmp, 'none.js'), version: '1.0.0', transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null } });
  D.connect = async () => ({ info: { capabilities: ['usage-scan', 'usage-scan-hub-cursor'] } });
  let asked = null;
  D._streamOp = async (req, { onData }) => { asked = req; onData(Buffer.from(JSON.stringify({ rid: 'r1', ts: 1 }) + '\n' + JSON.stringify({ __cursors__: { '/p/a.jsonl': { offset: 9 } }, __cursorsFrom__: 'hub', __more__: true, __oversize__: 2 }) + '\n')); return { code: 0 }; };
  const hub = { '/p/a.jsonl': { offset: 5, lastRid: 'x', sid: 's-1' }, '/c/r.jsonl': { offset: 2, lastRid: 'cx:1', model: 'gpt-x' } };
  const u = await D.usageScan({ hubCursor: hub, bound: { maxBytes: 64 * 1024 * 1024, maxMs: 60000 } });
  const down = asked && JSON.parse(Buffer.from(asked.stdin64, 'base64').toString('utf8'));
  ok(asked && asked.maxBytes === 64 * 1024 * 1024 && asked.maxMs === 60000 && down && !('sid' in down['/p/a.jsonl']) && down['/p/a.jsonl'].offset === 5 && JSON.stringify(down['/c/r.jsonl']) === JSON.stringify(hub['/c/r.jsonl']) && hub['/p/a.jsonl'].sid === 's-1' && u.more === true && u.oversize === 2,
    'the hub hands the walk its harvest\'s bound and the map WITHOUT sid (the hub\'s own copy untouched), and reads __more__ / __oversize__ back', { asked: asked && { maxBytes: asked.maxBytes, maxMs: asked.maxMs }, down, more: u.more, oversize: u.oversize });
  const HS = read('src/hosts.js');
  ok(HS.includes('r = await dm.usageScan({ hubCursor: hub ? hub.cursors : null, bound: usageScanBound(this.usageHarvestLimits || USAGE_HARVEST_LIMITS) });') && HS.includes("got = { text: r.ndjson, cursors: r.cursors || null, since: r.since || 'device', oversize: r.oversize || 0, notRead: r.notRead || null, lead: r.lead || 0 };")
    && HS.includes("const dropped = oversize || AC.oversizeOf(text);") && HS.includes("const said = (x) => { if (dropped && !(x && x.ack === false)) console.warn(AC.droppedSaid(id, dropped, 'usage walk')); if (passed && !(x && x.ack === false)) console.warn(AC.notReadSaid(id, passed, 'usage walk')); return x; };")   // B-ae8c (r12020 (E)): the journal names the machine by its id
    && HS.includes("return r && typeof r.then === 'function' ? r.then(out).then(said) : said(out(r));") && HS.includes("if (r !== false) { dm.ackUsageEvents(m.seq); said(); }") && HS.includes("{ dm.ackUsageEvents(seq); said(); }"),
    'the hub says the count once on each road, and only at its ACK (r557 (6)): the device walk (its manifest), the ssh scanner and the shipped-script fallback (their last line, through the one ingest, once it is durable), the push (its last chunk, at the batch\'s ack — a batch left unacked and sent again is unsaid till then)');
  // the hub's OWN machine walks in process (src/usage-history.js): its dropped count is said once there too
  const { UsageHistory } = require('../src/usage-history.js');
  const said = [], warn0 = console.warn; console.warn = (...a) => { said.push(a.join(' ')); };
  try { const uh = new UsageHistory({ dataDir: path.join(tmp, 'ledger-l3'), homeDir: h }); uh.codexSessionsDir = cxDirOf(h); await uh.scan({ force: true }); } finally { console.warn = warn0; }
  const own = said.filter((l) => /usage records left out of its usage walk/.test(l));
  ok(own.length === 1 && own[0].startsWith('[usage] this machine: 3 usage records'), `the hub's own in-process walk says its dropped count once («${own[0] || 'nothing said'}»)`, said.filter((l) => /\[usage\]/.test(l)).slice(0, 3));
  // a walk with NO events still hands its cursors to the hub's copy (the ledger takes an empty batch and commits them)
  const { UsageHistory: UH2 } = require('../src/usage-history.js');
  const led = new UH2({ dataDir: path.join(tmp, 'ledger-empty'), homeDir: path.join(tmp, 'nohome') }); led.codexSessionsDir = path.join(tmp, 'nohome', '.codex', 'sessions');
  const curs = { '/p/a.jsonl': { offset: 77, lastRid: 'r9' } };
  const ing = await led.ingestRemoteEvents('host-e', 'box-e', '', { cursors: curs, since: 'hub' });
  const kept = led.hostCursorOf('host-e');
  ok(kept && JSON.stringify(kept.cursors) === JSON.stringify(curs) && read('src/hosts.js').includes("const r = (text || cursors) ? ledger.ingestRemoteEvents(id, (h && h.name) || id, text || '', { cursors, since, lead })"),
    'an event-less walk (stopped on its bound with none, or every record dropped) moves the hub\'s kept cursor — the ingest runs for its cursors alone, never the same place re-read at every harvest', { kept: kept && kept.cursors, ing });
  // (r557 (3)) the hub's kept cursor is written only when it MOVED: an acked harvest that found nothing rewrites no file
  await led.whenHostCursorWritten('host-e');   // B-0248 unit 4: the cursor file is the store writer's — on disk once its write lands
  const cfE = led._hostCursorFile('host-e'), inoE = fs.statSync(cfE).ino;
  await led.ingestRemoteEvents('host-e', 'box-e', '', { cursors: curs, since: 'hub' }); await led.whenHostCursorWritten('host-e');
  const sameE = fs.statSync(cfE).ino === inoE;
  await led.ingestRemoteEvents('host-e', 'box-e', '', { cursors: { '/p/a.jsonl': { offset: 99, lastRid: 'r9' } }, since: 'hub' }); await led.whenHostCursorWritten('host-e');
  ok(sameE && fs.statSync(cfE).ino !== inoE && led.hostCursorOf('host-e').cursors['/p/a.jsonl'].offset === 99, 'the hub\'s kept cursor file is written only when the cursor moved — the same cursors again rewrite nothing (the same inode), a moved one is written', { same: sameE });
  const onDisk = JSON.parse(fs.readFileSync(cfE, 'utf8')), dig = led._hostCursorDigest && led._hostCursorDigest.get('host-e');
  // r4006 law C (r806 stands): NO SECOND COPY OF THE MAP's TEXT UNDER ANY NAME once its write landed — every own property of the
  // ledger is searched (strings, a Map's values, an object's values, a few levels down) for the cursor map's text
  const textOf = JSON.stringify({ '/p/a.jsonl': { offset: 99, lastRid: 'r9' } });
  const holdsText = (o, needle) => { const seen = new Set(); const has = (x, d) => { if (typeof x === 'string') return x.includes(needle); if (!x || typeof x !== 'object' || d > 3 || seen.has(x)) return false; seen.add(x);
    if (x instanceof Map) return [...x.values()].some((y) => has(y, d + 1)); if (Array.isArray(x) || x instanceof Set || Buffer.isBuffer(x)) return false; return Object.values(x).some((y) => has(y, d + 1)); };
    return Object.getOwnPropertyNames(o).some((k) => { let v; try { v = o[k]; } catch { return false; } return has(v, 0); }); };
  const secondCopy = holdsText(led, textOf);
  ok(!secondCopy && !led._hostCursorJson && typeof dig === 'string' && dig.length === 44 && onDisk.cursorsDigest === dig && onDisk.cursors['/p/a.jsonl'].offset === 99 && onDisk.v === 1,
    'r806: the hub keeps the map\'s DIGEST to compare (44 characters a machine), never a second copy of its text; the record is written from the one string, its digest in it (a restart compares without a second stringify)', { dig: dig && dig.length, keys: Object.keys(onDisk) });
  { const probe = Object.create(null); probe._anyNameAtAll = new Map([['host-e', { kept: textOf }]]);
    ok(holdsText(probe, textOf) && !holdsText({ _hostCursorDigest: new Map([['host-e', dig]]) }, textOf), 'r4006 law C, the pin\'s RED: a second copy kept under ANY name (a Map of records, here) is seen by it; the digest alone is not', { secondCopy }); }
  // the RESTART roads (round wf9pjdvd9): a record an OLDER hub wrote (no digest: computed once from its map) and one this hub
  // wrote (its digest read back) — after a restart (a new ledger over the same folder) the same cursors write nothing
  const dirR = path.join(tmp, 'ledger-restart'), noHome = path.join(tmp, 'nohome');
  const legacy = { v: 1, host: 'host-r', cursors: { '/p/x.jsonl': { offset: 5, lastRid: 'q' } }, since: 'hub', lastTs: null, lastRid: null, events: 0, at: 1 };
  const R1 = new UH2({ dataDir: dirR, homeDir: noHome }); R1.codexSessionsDir = path.join(noHome, '.codex', 'sessions');
  fs.mkdirSync(R1.hostCursorsDir, { recursive: true }); const cfR = R1._hostCursorFile('host-r'); fs.writeFileSync(cfR, JSON.stringify(legacy));
  const inoL = fs.statSync(cfR).ino;
  await R1.ingestRemoteEvents('host-r', 'box-r', '', { cursors: { '/p/x.jsonl': { offset: 5, lastRid: 'q' } }, since: 'hub' }); await R1.whenHostCursorWritten('host-r');
  const legacySame = fs.statSync(cfR).ino === inoL;
  await R1.ingestRemoteEvents('host-r', 'box-r', '', { cursors: { '/p/x.jsonl': { offset: 6, lastRid: 'q' } }, since: 'hub' }); await R1.whenHostCursorWritten('host-r');   // moved: written, its digest in it
  const inoM = fs.statSync(cfR).ino;
  const R2 = new UH2({ dataDir: dirR, homeDir: noHome }); R2.codexSessionsDir = R1.codexSessionsDir;   // the restart
  await R2.ingestRemoteEvents('host-r', 'box-r', '', { cursors: { '/p/x.jsonl': { offset: 6, lastRid: 'q' } }, since: 'hub' }); await R2.whenHostCursorWritten('host-r');
  ok(legacySame && inoM !== inoL && fs.statSync(cfR).ino === inoM && typeof JSON.parse(fs.readFileSync(cfR, 'utf8')).cursorsDigest === 'string',
    'after a restart the same cursors write nothing on both roads: a record an older hub wrote (no digest — computed once from its map) and one this hub wrote (its digest read back); a moved cursor is written', { legacySame, moved: inoM !== inoL, restartSame: fs.statSync(cfR).ino === inoM });
  // (r557 (2)) no bound named (an OLDER hub keeps no cursor of an event-less walk): the default bound fires only once an event went
  const hn = homeOf('l3-floor'); put(path.join(projOf(hn, '-home-u-floor'), SID1 + '.jsonl'), Array.from({ length: 5 }, () => JSON.stringify({ type: 'user', timestamp: TS }) + '\n').join('') + rec('req_n1') + rec('req_n2') + rec('req_n3'));
  const bare = walk(W, hn, { maxMs: 500, now: seqClock([0]) }), floor = walk(W, hn, { maxMs: 500, now: seqClock([0]), needEvent: true });
  ok(bare.more && bare.events.length === 0 && floor.more && floor.events.length === 1 && read('src/agentd/agentd.js').includes("if (!argN('--max-out') && !argN('--max-ms')) opts.needEvent = true;"),
    `five lines without usage, then three records, under a 0.5 s bound (the clock moves 1 s a look): the bound alone stops with ${bare.events.length} events (an older hub would drop that walk's cursors and walk the same place again); with no bound named the agent's child walks on to its first event (${floor.events.length})`, { bare: bare.events.length, floor: floor.events.length });
  const Keep = M.load('src/usage-walker.js', anchored(WSRC, '  if (badS(ev.rid, ID_MAX) || badS(ev.mid, ID_MAX)) return null;', '  if (false) return null;', 'drop-cut'), 'drop-cut');
  const kr = walk(Keep, h);
  ok(kr.oversize === 0 && kr.events.some((l) => JSON.parse(l).rid.length > 256), 'CONTROL (the drop cut, in a copy): the 304-byte id goes out uncounted — RED');
}

console.log('⑤ the oldest agent that says usage-scan-hub-cursor walks the map without sid exactly as with it');
{
  const OLDEST = '18e7d9436';
  // (r557 (5)) THE OLDEST WALKER IS A FIXTURE (scripts/fixtures/usage-walker-18e7d9436.js.txt, its file byte for byte): the leg
  // runs on every clone, a depth-1 one too; where the history is there, the fixture is checked against it
  const FIX = read('scripts/fixtures/usage-walker-18e7d9436.js.txt');
  const g = spawnSync('git', ['-C', REPO, 'show', `${OLDEST}:src/usage-walker.js`], { encoding: 'utf8', maxBuffer: 16 << 20 });
  if (g.status === 0 && g.stdout) ok(g.stdout === FIX, `the fixture is ${OLDEST}'s src/usage-walker.js byte for byte (this clone has the history)`);
  else console.log(`  - (this clone has no history of ${OLDEST}: the fixture alone — checked byte for byte wherever the history is)`);
  const libs = [['this tree\'s walker', W], [`the oldest hub-cursor agent's walker (${OLDEST}, the fixture)`, M.load('src/usage-walker.js', FIX, 'oldest-hub-cursor')]];
  const h = homeOf('l5'), p = projOf(h, '-home-u-five');
  put(path.join(p, SID1 + '.jsonl'), rec('req_f1') + rec('req_f2'));
  put(path.join(p, SID2 + '.jsonl'), rec('req_g1'));
  const w1 = walk(W, h), w2 = walk(W, h, { cursors: w1.cursors });   // the second walk: unchanged files keep their sid in the map
  fs.appendFileSync(path.join(p, SID1 + '.jsonl'), rec('req_f3'));
  const withSid = w2.cursors, without = AC.cursorsWithoutSid(withSid);
  const hadSid = Object.values(withSid).filter((c) => 'sid' in c).length;
  for (const [name, Lib] of libs) {
    const a = Lib.runUsageWalk({ home: h, codexSessionsDir: cxDirOf(h), cursors: withSid }), b = Lib.runUsageWalk({ home: h, codexSessionsDir: cxDirOf(h), cursors: without });
    ok(hadSid === 2 && a.events.length === 1 && a.events.join('\n') === b.events.join('\n') && JSON.parse(b.events[0]).sid === SID1 && JSON.stringify(a.cursors) === JSON.stringify(b.cursors),
      `${name}: handed the map without sid (${hadSid} entries had one), the same event (its sid from the path: ${b.events[0] ? JSON.parse(b.events[0]).sid.slice(0, 8) : '?'}…) and the same cursors as with it`, { a: a.events.length, b: b.events.length });
  }
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'mutant-copy: ' })) ok(r.pass, r.name, r.detail);
if (skipped) console.log(`  (${skipped} leg(s) skipped, each said above)`);
endAndRemove(tmp);
console.log('⑥ B-5278 (b): ONE usage record over the line can no longer stall a machine\'s push for good');
{
  // its RAW line is far over the push's line — here a stand-in bound of 4 KiB (the real one is the link's LINE_MAX): 64 KiB of
  // text, a 9 KB model and a 9 KB path. The producer's caps (L3) keep its EVENT a few hundred bytes, so its batch goes, the
  // hub's ack commits the cursor past it, and the next walk reads nothing again. Before L3 the same event rode its 9 KB model:
  // the batch was refused at every walk (the cursor saved before kept, the record walked again) — the push stalled for good
  const h = homeOf('overline'), p6 = projOf(h, '-home-u-c'), BOUND = 4096;
  const big = JSON.stringify({ type: 'assistant', requestId: 'req_big', timestamp: TS, cwd: '/' + 'p'.repeat(9000), message: { id: 'msg_big', model: 'm'.repeat(9000), content: [{ type: 'text', text: 'w'.repeat(64 * 1024) }], usage: { input_tokens: 7, output_tokens: 3 } } }) + '\n';
  put(path.join(p6, SID1 + '.jsonl'), rec('req_a') + big + rec('req_b'));
  const pushOnce = (Lib, st, cursors) => {
    const r = walk(Lib, h, { cursors });
    const out = r.events.join('\n') + (r.events.length ? '\n' : '') + JSON.stringify({ __cursors__: r.cursors, ...(r.oversize ? { __oversize__: r.oversize } : {}) }) + '\n';
    let committed = null, longest = 0;
    const res = AC.usagePushWalked(st, out, (o) => { const n = Buffer.byteLength(JSON.stringify(o)); longest = Math.max(longest, n); return n <= BOUND; }, (c) => { committed = c; });
    if (res.sent) AC.usagePushAcked(st, res.seq, (c) => { committed = c; }, () => { });
    return { events: r.events.length, sent: !!res.sent, refusedAt: res.refusedAt, committed, longest };
  };
  const st = { seq: 0, pendingCursors: new Map() };
  const a = pushOnce(W, st, {}), b = pushOnce(W, st, a.committed || {});
  ok(a.events === 3 && a.sent && a.longest <= BOUND && a.committed && b.events === 0 && !!b.committed,
    `the record over the line: its event goes within the line (the longest line sent ${a.longest} bytes ≤ ${BOUND}), the ack commits the cursor past it, and the next walk reads nothing again — the push goes on`, { first: a, second: { events: b.events } });
  const NoCap = M.load('src/usage-walker.js', anchored(WSRC, "  for (const k of ['model', 'tier']) if (badS(ev[k], NAME_MAX)) ev[k] = null;\n", '', 'walk-name-cap'), 'walk-name-cap');
  const stx = { seq: 0, pendingCursors: new Map() };
  const ax = pushOnce(NoCap, stx, {}), bx = pushOnce(NoCap, stx, ax.committed || {});
  ok(!ax.sent && !ax.committed && !bx.sent && !bx.committed && bx.events === 3, 'CONTROL (the producer\'s name cap cut, in a copy): the event rides its 9 KB model, its batch is refused at EVERY walk and the cursor never moves — the stall, for good (red)', { first: ax, second: bx });
}

// ── B-0248 step 2, unit 4 (lane bl-loop-b, 主开发 r3320 / r3883): THE HOST CURSOR IS WRITTEN BY THE STORE WRITER ───────────────
// The release wrote _host-cursors/<host>.json by a temp + rename on the loop at every harvest that moved a machine's cursor
// (~60 an hour per paired machine): a rename's whole delay on slow storage. A placed 400 ms stall in every main-thread write under
// the cursors' folder (scripts/fixtures/fs-stall.cjs; the writer's thread loads its own fs): three ingests that move the cursor
console.log('⑦ B-0248 unit 4: the hub\'s kept cursor is the store writer\'s — the loop never waits for its write');
{
  const STALL = require('../scripts/fixtures/fs-stall.cjs');
  const STALL_MS = 400, TICK_MS = 10;
  const lateMeter = () => { let last = performance.now(), worst = 0; const t = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last - TICK_MS); last = n; }, TICK_MS); return { stop() { clearInterval(t); return Math.round(worst); } }; };
  const { UsageHistory: UHS } = require('../src/usage-history.js');
  const SWs = require('../src/store-writer.js').storeWriter();
  let nS = 0;
  const cursorScene = async ({ releaseWrite = false } = {}) => {
    const led = new UHS({ dataDir: path.join(tmp, 'ledger-b0248-' + (++nS)), homeDir: path.join(tmp, 'nohome') }); led.codexSessionsDir = path.join(tmp, 'nohome', '.codex', 'sessions');
    fs.mkdirSync(led.hostCursorsDir, { recursive: true });
    // the RED copy: the process writer's hand-off of a cursor file written at the call instead (the release's temp + rename)
    const realDirty = SWs.dirty;
    if (releaseWrite) SWs.dirty = function (file, o) { if (String(file).startsWith(led.hostCursorsDir)) { const b = o.produce(); fs.writeFileSync(file + '.tmp', b); fs.renameSync(file + '.tmp', file); return; } return realDirty.call(this, file, o); };
    const S = STALL.install({ under: led.hostCursorsDir, ms: STALL_MS }), meter = lateMeter();
    let late = null;
    try {
      for (let i = 1; i <= 3; i++) { await led.ingestRemoteEvents('host-s', 'box-s', '', { cursors: { '/p/s.jsonl': { offset: 100 * i, lastRid: 'r' + i } }, since: 'hub' }); await new Promise((r) => setTimeout(r, 120)); }
      await led.whenHostCursorWritten('host-s');
    } finally { late = meter.stop(); S.restore(); SWs.dirty = realDirty; }
    let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(led._hostCursorFile('host-s'), 'utf8')); } catch { }
    return { late, stalled: S.calls.filter((c) => c.kind === 'write' && c.stalled).length, offset: onDisk && onDisk.cursors && onDisk.cursors['/p/s.jsonl'] && onDisk.cursors['/p/s.jsonl'].offset, mem: led.hostCursorOf('host-s').cursors['/p/s.jsonl'].offset };
  };
  const C6 = await cursorScene();
  ok(C6.late < STALL_MS && C6.stalled === 0 && C6.offset === 300 && C6.mem === 300, `⑦ THE PLACED STALL (${STALL_MS} ms in every main-thread write under _host-cursors/): three moved cursors, the loop's worst lateness ${C6.late} ms < one stall, NO main-thread write stalled, the newest cursor on disk (memory answers it at once)`, C6);
  const C6x = await cursorScene({ releaseWrite: true });
  ok(C6x.late >= STALL_MS && C6x.stalled > 0, `⑦ RED control (the cursor written at the call, the release's temp + rename on the loop): the loop is held a stall's length or more (${C6x.late} ms; ${C6x.stalled} main-thread writes stalled) (red)`, C6x);
}

console.log('⑧ B-54e3: a usage record past the line bound is passed over, never decoded — counted and said on every road');
{
  const BOUND = 64 * 1024, zlib = require('node:zlib'), zst = W.ZSTD_OK && typeof zlib.zstdCompressSync === 'function';
  const padClaude = (rid) => JSON.stringify({ type: 'assistant', requestId: rid, timestamp: TS, message: { id: 'msg_' + rid, model: 'claude-fable-5', usage: { input_tokens: 9, output_tokens: 9 }, content: [{ type: 'text', text: 'z'.repeat(200 * 1024) }] } }) + '\n';
  const tc = (tot, inp, pad) => JSON.stringify({ timestamp: TS, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: inp, cached_input_tokens: 0, output_tokens: 1 }, total_token_usage: { total_tokens: tot } }, ...(pad ? { pad: 'y'.repeat(pad) } : {}) } }) + '\n';
  const h = homeOf('linebound'), p = projOf(h, '-home-u-lb');
  const bigC = padClaude('req_lbbig'), bigX = tc(777, 7, 200 * 1024), bigZ = tc(888, 8, 200 * 1024);
  put(path.join(p, SID1 + '.jsonl'), rec('req_lb1') + bigC + rec('req_lb2'));
  put(path.join(cxDirOf(h), '2026', '11', '21', `rollout-2026-11-21T10-00-00-${TID}.jsonl`), tc(10, 9) + bigX + tc(30, 19));
  if (zst) put(path.join(cxDirOf(h), '2026', '11', '22', `rollout-2026-11-22T10-00-00-${TID2}.jsonl.zst`), zlib.zstdCompressSync(Buffer.from(tc(5, 4) + bigZ + tc(15, 9))));
  const wantBytes = [bigC, bigX, ...(zst ? [bigZ] : [])].reduce((n, x) => n + Buffer.byteLength(x) - 1, 0), wantN = zst ? 3 : 2;
  const rids = (x) => x.events.map((l) => JSON.parse(l).rid).sort().join(' ');
  W._setWalkLineBoundForTest(BOUND);
  let r = null; try { r = walk(W, h); } finally { W._setWalkLineBoundForTest(null); }
  const rOff = walk(W, h);
  const sizes = Object.entries(r.cursors).every(([f, c]) => f.endsWith('.zst') || c.offset === fs.statSync(f).size);
  ok(!/req_lbbig|:777|:888/.test(rids(r)) && /req_lb1/.test(rids(r)) && /req_lb2/.test(rids(r)) && /:10\b/.test(rids(r)) && /:30\b/.test(rids(r)) && r.notRead && r.notRead.records === wantN && r.notRead.bytes === wantBytes && sizes
    && /req_lbbig/.test(rids(rOff)) && /:777/.test(rids(rOff)) && !rOff.notRead,
    `⑧ the walk under a ${BOUND / 1024} KiB bound: a claude record, a plain rollout's line${zst ? ' and a compressed rollout\'s (judged from its two ends, before any decode)' : ''} past it are passed over and counted (${JSON.stringify(r.notRead)}), the records around them go, every cursor at its file's end — RED (the bound off): they are read (${rOff.events.length} events)`, { rids: rids(r), notRead: r.notRead });
  // the shipped scanner (its mirror's copy of the bound, a suite's own through --line-bound-for-test): the same events and cursors,
  // its count on its own last line
  const cf = path.join(h, 'scan-cursor.json'); fs.writeFileSync(cf, '{}');
  const outS = execFileSync(process.execPath, [SCANNER, '--line-bound-for-test', String(BOUND)], { encoding: 'utf8', env: { ...process.env, HOME: h, CODEX_HOME: path.join(h, '.codex'), VIBESPACE_USAGE_CURSOR: cf }, timeout: 30000 });
  const sl = outS.split('\n').filter(Boolean), lastS = sl[sl.length - 1];
  ok(sl.slice(0, -1).join('\n') === r.events.join('\n') && JSON.stringify(AC.notReadOf(outS)) === JSON.stringify(r.notRead) && lastS === JSON.stringify({ __notRead__: r.notRead }) && fs.readFileSync(cf, 'utf8') === JSON.stringify(r.cursors),
    `⑧ the shipped scanner: the same ${sl.length - 1} events and cursor bytes; its count line «${lastS}» (no rid: an older hub's ingest skips it)`);
  // a line past the bound STILL BEING WRITTEN: the cursor stays at its start, it is read again in chunks, said ONCE when its end comes
  const SRCW = read('src/usage-walker.js'), M8 = mutantCopies('usage-walk-line-bound', REPO);
  const TAILC = "      // incomplete trailing line stays unconsumed (offset not advanced past it) — one past the bound too: read again, said once ended\n";
  ok(SRCW.split(TAILC).length === 2, '⑧ control setup: the walk\'s unfinished-line note is present ONCE in src/usage-walker.js');
  const TailEvery = M8.load('src/usage-walker.js', anchored(SRCW, TAILC, '      { const t = carry.tail(); if (t && t.over) passedOver(t.bytes); }\n', 'tail-counted-every-walk'), 'tail-counted-every-walk');
  const three = (Lib, tag) => {
    const hu = homeOf('linebound-' + tag), fu = path.join(projOf(hu, '-home-u-lbu'), SID2 + '.jsonl'), big = padClaude('req_ubig');
    put(fu, rec('req_u1') + big.slice(0, 100 * 1024));
    Lib._setWalkLineBoundForTest(BOUND);
    try {
      const w1 = walk(Lib, hu);
      fs.appendFileSync(fu, big.slice(100 * 1024, 130 * 1024));
      const w2 = walk(Lib, hu, { cursors: w1.cursors });
      fs.appendFileSync(fu, big.slice(130 * 1024) + rec('req_u2'));
      const w3 = walk(Lib, hu, { cursors: w2.cursors });
      const n = (w) => (w.notRead ? w.notRead.records : 0);
      return { w1, w2, w3, fu, counted: n(w1) + n(w2) + n(w3) };
    } finally { Lib._setWalkLineBoundForTest(null); }
  };
  const u = three(W, 'ok'), ur = three(TailEvery, 'red');
  const off = (w) => w.cursors[u.fu] && w.cursors[u.fu].offset;
  ok(off(u.w1) === Buffer.byteLength(rec('req_u1')) && off(u.w2) === off(u.w1) && u.counted === 1 && u.w3.notRead && u.w3.notRead.records === 1 && u.w3.events.map((l) => JSON.parse(l).rid).join(' ') === 'req_u2' && off(u.w3) === fs.statSync(u.fu).size && ur.counted === 3,
    `⑧ a line past the bound still being written: the cursor stays at its start (${off(u.w1)}, ${off(u.w2)}), it is read again, counted ONCE when its end comes (${u.counted}) — RED (a copy counting the unfinished line at every walk): ${ur.counted}`);
  // THE DEVICE LINK, both ways (r9237 (3)): the agent's child names it beside __oversize__; the push carries it on its LAST chunk; the
  // hub's client reads it; an older agent sends none (nothing said, never a nought); an older hub reads the count line's __oversize__
  // alone (its reader is this one, unchanged) and skips a line with no rid
  const AGS = read('src/agentd/agentd.js');
  const stN = { seq: 0, pendingCursors: new Map() }, outN = []; let comN = 0;
  const rN = AC.usagePushWalked(stN, JSON.stringify({ __cursors__: { f: { offset: 9 } }, __notRead__: { records: 2, bytes: 500 } }) + '\n', (o) => { outN.push(o); return true; }, () => { comN++; });
  const stO = { seq: 0, pendingCursors: new Map() }, outO = []; let comO = 0;
  AC.usagePushWalked(stO, JSON.stringify({ __cursors__: { f: { offset: 9 } } }) + '\n', (o) => { outO.push(o); return true; }, () => { comO++; });
  ok(AGS.includes("...(r.notRead ? { __notRead__: r.notRead } : {})") && outN.length === 1 && outN[0].batch.length === 0 && JSON.stringify(outN[0].notRead) === '{"records":2,"bytes":500}' && outN[0].seq === rN.seq && comN === 0 && outO.length === 0 && comO === 1,
    '⑧ the agent\'s walk child names __notRead__ in its manifest; a walk whose only news is a record passed over still sends it, on its LAST chunk, its cursor held for the ack; an older agent\'s manifest (none) sends nothing and commits — nothing said');
  const { DeviceManager } = require('../src/agentd/client.js');
  const scanOf = async (extra) => {
    const D = new DeviceManager({ dataDir: path.join(tmp, 'dm-lb-' + Object.keys(extra).length), bundlePath: path.join(tmp, 'none.js'), version: '1.0.0', transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null } });
    D.connect = async () => ({ info: { capabilities: ['usage-scan'] } });
    D._streamOp = async (req, { onData }) => { onData(Buffer.from(JSON.stringify({ __cursors__: { '/p/a.jsonl': { offset: 9 } }, ...extra }) + '\n')); return { code: 0 }; };
    return D.usageScan({});
  };
  const withN = await scanOf({ __notRead__: { records: 1, bytes: 70000 } }), without = await scanOf({});
  const HS = read('src/hosts.js');
  ok(JSON.stringify(withN.notRead) === '{"records":1,"bytes":70000}' && !('notRead' in without) && HS.includes("if (m.seq != null && AC.notReadNorm(m.notRead)) console.warn(AC.notReadSaid((dm._machineName && dm._machineName()) || id, AC.notReadNorm(m.notRead), 'usage push'));") && HS.includes("const passed = AC.notReadNorm(notRead) || AC.notReadOf(text);")
    && AC.oversizeOf('{"__oversize__":2,"__notRead__":{"records":1,"bytes":3}}\n') === 2 && AC.oversizeOf('{"__notRead__":{"records":1,"bytes":3}}\n') === 0 && AC.notReadOf('{"__oversize__":2}\n') === null && AC.notReadNorm(undefined) === null,
    '⑧ the hub\'s client reads __notRead__ from an agent that sends it, and makes none of an older one\'s silence (never a nought); the hub says it on the push road and the harvest road (the same ingest, at its ACK); the count line\'s __oversize__ reads as before beside it, and alone it is no oversize');
  ok(AC.notReadSaid('box-1', { records: 2, bytes: 3 * 1048576 }, 'usage walk') === "[usage] box-1: 2 records of its agents' logs past the line bound (3 MiB in all) not read by its usage walk (B-54e3); their tokens are not counted",
    `⑧ the hub's words: «${AC.notReadSaid('box-1', { records: 2, bytes: 3 * 1048576 }, 'usage walk')}»`);
  // the hub's OWN machine walks in process (src/usage-history.js): said once there too
  const { UsageHistory } = require('../src/usage-history.js');
  const said = [], warn0 = console.warn; console.warn = (...a) => { said.push(a.join(' ')); };
  W._setWalkLineBoundForTest(BOUND);
  try { const uh = new UsageHistory({ dataDir: path.join(tmp, 'ledger-lb'), homeDir: h }); uh.codexSessionsDir = cxDirOf(h); await uh.scan({ force: true }); } finally { console.warn = warn0; W._setWalkLineBoundForTest(null); }
  const own = said.filter((l) => /past the line bound/.test(l));
  ok(own.length === 1 && own[0].startsWith(`[usage] this machine: ${wantN} records of its agents' logs past the line bound`), `⑧ the hub's own in-process walk says it once («${own[0] || 'nothing said'}»)`);
  // 主开发 r9291 (5): THE MIRROR's UNFINISHED LINE (its carry is a hand copy): three runs of the shipped scanner over a line past the bound
  // still being written — its cursor held at the line's start, counted once when its end comes. RED: a copy of the scanner whose carry
  // says an unfinished over line at the end of what it read (its cursor moved past a line not yet written)
  const scanRuns = (scanner, tag) => {
    const hs = homeOf('linebound-scan-' + tag), fs2 = path.join(projOf(hs, '-home-u-lbs'), SID3 + '.jsonl'), big = padClaude('req_sbig'), cfs = path.join(hs, 'scan-cursor.json');
    put(fs2, rec('req_s1') + big.slice(0, 100 * 1024)); fs.writeFileSync(cfs, '{}');
    const run = () => { const o = execFileSync(process.execPath, [scanner, '--line-bound-for-test', String(BOUND)], { encoding: 'utf8', env: { ...process.env, HOME: hs, CODEX_HOME: path.join(hs, '.codex'), VIBESPACE_USAGE_CURSOR: cfs }, timeout: 30000 }); return { nr: AC.notReadOf(o), off: (JSON.parse(fs.readFileSync(cfs, 'utf8'))[fs2] || {}).offset }; };
    const s1 = run(); fs.appendFileSync(fs2, big.slice(100 * 1024, 130 * 1024));
    const s2 = run(); fs.appendFileSync(fs2, big.slice(130 * 1024) + rec('req_s2'));
    const s3 = run();
    return { s1, s2, s3, size: fs.statSync(fs2).size, counted: [s1, s2, s3].reduce((n, x) => n + (x.nr ? x.nr.records : 0), 0) };
  };
  const MTAIL = "      if (nl === -1) { if (!over) { parts.push(Buffer.from(piece)); held += piece.length; } break; }\n";
  const SCAN_SRC = fs.readFileSync(SCANNER, 'utf8');
  ok(SCAN_SRC.split(MTAIL).length === 2, '⑧ control setup: the mirror carry\'s unfinished-line step is present ONCE in data/bin/vibespace-usage-scan');
  const redScanner = path.join(tmp, 'vibespace-usage-scan-tail-said');
  fs.writeFileSync(redScanner, anchored(SCAN_SRC, MTAIL, "      if (nl === -1) { if (!over) { parts.push(Buffer.from(piece)); held += piece.length; } else { out.push({ over: true, start, bytes: overBytes }); done(); } break; }\n", 'mirror tail said'));
  const ms = scanRuns(SCANNER, 'ok'), msr = scanRuns(redScanner, 'red');
  ok(ms.s1.off === Buffer.byteLength(rec('req_s1')) && ms.s2.off === ms.s1.off && ms.counted === 1 && ms.s3.nr && ms.s3.nr.records === 1 && ms.s3.off === ms.size && msr.counted >= 2,
    `⑧ the shipped scanner, a line past the bound still being written: its cursor held at the line's start (${ms.s1.off}, ${ms.s2.off}), counted ONCE when its end comes (${ms.counted}) — RED (a copy saying the unfinished line at each run): ${msr.counted}`);
  // 主开发 r9291 (5): THE PUSH ROAD THROUGH THE HUB's OWN HANDLER (src/hosts.js _armDirtyPush over a stand-in device): the not-read line
  // said ONCE, at the batch's ACK; a held batch (not made durable) neither acked nor said; an older agent's batch (none) says nothing
  {
    const { HostManager } = require('../src/hosts.js');
    let handler = null, ingested = true; const acks = [];
    const self = { onUsageEvents: () => ingested, invalidateDiscovery() { }, onDeviceDirty() { }, onSessionEvents() { } };
    const dmP = { watchDiscovery: () => Promise.resolve(), watchSessionEvents: () => Promise.resolve(), watchUsageEvents: (cb) => { handler = cb; return Promise.resolve(); }, ackUsageEvents: (q) => acks.push(q), _machineName: () => 'box-p' };
    HostManager.prototype._armDirtyPush.call(self, 'host-p', dmP);
    const saidP = [], warnP = console.warn; console.warn = (...a) => { saidP.push(a.join(' ')); };
    let afterChunk = -1, afterHeld = -1;
    try {
      handler({ batch: [JSON.stringify({ rid: 'p1', ts: 1 })] });   // a chunk before the last: no seq, no ack
      afterChunk = saidP.length;
      ingested = false; handler({ batch: [], seq: 6, notRead: { records: 3, bytes: 900 } });   // held: not durable — unacked, unsaid
      afterHeld = saidP.length; ingested = true;
      handler({ batch: [], seq: 7, notRead: { records: 3, bytes: 900 } });   // sent again, made durable: acked and said
      handler({ batch: [], seq: 8 });   // an older agent: nothing
    } finally { console.warn = warnP; }
    const lines = saidP.filter((l) => /past the line bound/.test(l));
    ok(typeof handler === 'function' && afterChunk === 0 && afterHeld === 0 && JSON.stringify(acks) === '[7,8]' && lines.length === 1 && lines[0].startsWith('[usage] box-p: 3 records of its agents\' logs past the line bound'),
      `⑧ the push road through the hub's own handler: said ONCE, at the ACK of the batch that carried it («${(lines[0] || 'nothing').slice(0, 90)}»); a held batch neither acked nor said; an older agent's says nothing`, { acks, said: saidP });
  }
  // 主开发 r9291 (5): THE AGENT's usage-scan CHILD under a small bound prints __notRead__ in its manifest (its walk the walker's)
  const chN = child(h, ['--line-bound-for-test', String(BOUND)]), chOff = child(h, []);
  ok([chN, chOff].every((c) => c.manifest.__clock__ > 1.7e12 && c.manifest.__clock__ <= Date.now()), 'B-4276: the walk child says this machine\'s own time beside its rows, for a harvest that asked for them');
  ok(chN.code === 0 && JSON.stringify(chN.manifest.__notRead__) === JSON.stringify(r.notRead) && !('__notRead__' in chOff.manifest),
    `⑧ the agent's walk child under a ${BOUND / 1024} KiB bound names __notRead__ (${JSON.stringify(chN.manifest && chN.manifest.__notRead__)}), the walker's own; at the real bound these records are read and it names none`);
  // 主开发 r9291 (2): THE LOOP GIVEN BACK INSIDE A PASSED-OVER LINE — the in-process walk (onBudget hooked) over a 17 MiB record past the bound
  // (on disk; the carry holds at most the bound): a budget point at each 8 MiB chunk, never only at the line's end. RED: a copy without it
  const PCH = "        { const t = carry.tail(); if (t && t.over && (meter.spent += n) >= meter.budget) { meter.spent %= meter.budget; yield; } }\n";
  ok(SRCW.split(PCH).length === 2, '⑧ control setup: the passed-over line\'s budget point is present ONCE in src/usage-walker.js');
  const NoChunkPoint = M8.load('src/usage-walker.js', anchored(SRCW, PCH, '', 'no budget point while passing over'), 'no-chunk-point');
  const hb = homeOf('linebound-budget');
  put(path.join(projOf(hb, '-home-u-lbb'), SID4 + '.jsonl'), rec('req_b1') + JSON.stringify({ type: 'assistant', requestId: 'req_bhuge', timestamp: TS, message: { id: 'msg_bhuge', model: 'claude-fable-5', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'h'.repeat(17 * 1024 * 1024) }] } }) + '\n' + rec('req_b2'));
  const yieldsOf = async (Lib) => {
    let n = 0; Lib._setWalkLineBoundForTest(BOUND);
    try { const w = await Lib.runUsageWalk({ home: hb, codexSessionsDir: cxDirOf(hb), cursors: {}, budgetBytes: 4 * 1024 * 1024, onBudget: () => { n++; return Promise.resolve(); } }); return { n, rids: w.events.map((l) => JSON.parse(l).rid).join(' '), nr: w.notRead }; } finally { Lib._setWalkLineBoundForTest(null); }
  };
  const yb = await yieldsOf(W), ybr = await yieldsOf(NoChunkPoint);
  ok(yb.rids === 'req_b1 req_b2' && yb.nr && yb.nr.records === 1 && yb.n >= 3 && ybr.n < yb.n && ybr.rids === yb.rids,
    `⑧ a 17 MiB record past the bound, walked in process with a 4 MiB budget: the loop given back ${yb.n} times (a budget point at each 8 MiB chunk while passing over), the records around it walked — RED (points only at a line's end): ${ybr.n}`);
  for (const x of copiesCensus(M8.files, M8.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass, x.name + (x.pass ? '' : ' — ' + x.detail));
}

console.log('⑨ B-41bc unit 3 (主开发 r16491): what a device\'s walk left unread is told to its hub; one refused day folder costs that day alone');
{
  const J = JSON.stringify, h = homeOf('unread'), p9 = projOf(h, '-home-u-nine'), cx9 = cxDirOf(h), f1 = path.join(p9, SID1 + '.jsonl'), NODE_LIST = 'fs.readdirSync(dir, { recursive: true })';
  put(f1, rec('req_u1')); put(path.join(p9, SID2 + '.jsonl'), rec('req_u2'));
  const roll = (dir, n, tid) => put(path.join(dir, `rollout-2026-11-20T10-00-0${n}-${tid}.jsonl`), J({ timestamp: TS, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 10, output_tokens: 1 }, total_token_usage: { total_tokens: 11 * n } } } }) + '\n');
  const day20 = path.join(cx9, '2026', '11', '20'), day21 = path.join(cx9, '2026', '11', '21'), TID3 = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d', TID4 = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2e';
  roll(path.dirname(day20), 4, TID4); roll(day20, 1, TID); roll(day21, 2, TID2); roll(path.join(h, 'elsewhere', '22'), 3, TID3); fs.symlinkSync(path.join(h, 'elsewhere'), path.join(cx9, '2026', 'linked'));
  // the storage's refusal, placed before the program's own code runs, in this process and in a child: one folder's list, one name's stat, one file's read, or its reads past its first 8 MiB. Node's recursive list asks its folders past `fs`, so the
  // refusal of one of them is given to that call as Node gives it: the whole of it
  const pre = path.join(tmp, 'refuse.cjs');
  fs.writeFileSync(pre, `const fs = require('fs');
const place = (verb, at, code) => { const real = { readdirSync: fs.readdirSync, statSync: fs.statSync, openSync: fs.openSync, readSync: fs.readSync }, of = new Map(), no = () => { throw Object.assign(new Error(code + ': placed by the suite'), { code }); };
  if (verb === 'list') fs.readdirSync = function (p, o) { if (String(p) === at || (o && o.recursive && at.startsWith(String(p)))) no(); return real.readdirSync.apply(this, arguments); };
  else if (verb === 'stat') fs.statSync = function (p) { if (String(p) === at) no(); return real.statSync.apply(this, arguments); };
  else { fs.openSync = function (p) { const fd = real.openSync.apply(this, arguments); of.set(fd, String(p)); return fd; }; fs.readSync = function (fd, b, off, len, pos) { if (of.get(fd) === at && (verb !== 'past' || pos >= 8 << 20)) no(); return real.readSync.apply(this, arguments); }; }
  return () => Object.assign(fs, real); };
module.exports = { place };
if (process.env.VS_REFUSE_FOR_TEST) place(...JSON.parse(process.env.VS_REFUSE_FOR_TEST));
`);
  const { place } = require(pre), refusing = (verb, at, code, fn) => { const undo = place(verb, at, code); try { return fn(); } finally { undo(); } };
  const kid = (args, refuse = null, program = [AGENT, '--usage-scan-child', path.join(h, 'none-cursor.json')], env = {}) => {
    const r = spawnSync(process.execPath, ['-r', pre, ...program, ...args], { encoding: 'utf8', env: { ...process.env, HOME: h, CODEX_HOME: path.join(h, '.codex'), ...env, ...(refuse ? { VS_REFUSE_FOR_TEST: J(refuse) } : {}) }, timeout: 30000 });
    const lines = String(r.stdout || '').split('\n').filter(Boolean); let last = null; try { last = JSON.parse(lines[lines.length - 1]); } catch { } const man = last && last.__cursors__ ? last : null;
    return { code: r.status, man, lines: man ? lines.slice(0, -1) : lines };
  };
  const idsOf = (lines) => lines.map((l) => JSON.parse(l).rid.split(':').pop()).sort().join(), all = walk(W, h);

  // (a) the agent's walk child
  const plain = kid([]), asked = kid(['--says-unread']);
  ok(plain.code === 0 && !('__unread__' in plain.man) && asked.man && asked.man.__unread__ === false && J(plain.lines) === J(asked.lines) && J(plain.man.__cursors__) === J(asked.man.__cursors__) && idsOf(plain.lines) === '11,22,33,44,req_u1,req_u2',
    '⑨ the walk child of a hub that hears it says «everything was read» (false); of an older hub it says nothing; the same rows and cursors', { plain: plain.man && Object.keys(plain.man), asked: asked.man && asked.man.__unread__ });
  const oldHub = kid([], ['read', f1, 'EIO']), newHub = kid(['--says-unread'], ['read', f1, 'EIO']), rest = newHub.man ? walk(W, h, { cursors: newHub.man.__cursors__ }).events : [];
  ok(oldHub.code === 1 && oldHub.man === null, '⑨ one transcript whose read is refused, an older hub: the walk ends by it, as before (nobody would hear what it left)', { code: oldHub.code });
  ok(newHub.code === 0 && J(newHub.man.__unread__) === J({ n: 1, code: 'EIO', place: f1 }) && idsOf(newHub.lines) === '11,22,33,44,req_u2' && idsOf(rest) === 'req_u1', '⑨ …a hub that hears it: that file alone is left, and named; the others are in; read again, its row comes, once', { unread: newHub.man && newHub.man.__unread__, rows: idsOf(newHub.lines), rest: idsOf(rest) });
  const part = kid(['--says-unread', '--max-out', '1']); ok(part.code === 0 && part.man.__more__ === true && part.man.__unread__ === null, '⑨ a walk stopped on its bound with nothing refused so far does not say «everything was read»', part.man && { more: part.man.__more__, unread: part.man.__unread__ });

  // 主开发 r16603 (f): refused in the MIDDLE of a file, in a real child: the rows of the piece that was read are in, its cursor stands after that piece's last whole line, the rest comes once
  {
    const hm = homeOf('unread-middle'), big = path.join(projOf(hm, '-home-u-nine'), SID1 + '.jsonl'), envM = { HOME: hm, CODEX_HOME: path.join(hm, '.codex') }, filler = (J({ type: 'user', pad: 'x'.repeat(1 << 20) }) + '\n').repeat(9);
    put(big, rec('req_m1') + filler + rec('req_m2'));
    const mid = kid(['--says-unread'], ['past', big, 'EIO'], undefined, envM), at = mid.man ? mid.man.__cursors__[big].offset : -1, after = mid.man ? walk(W, hm, { cursors: mid.man.__cursors__ }).events : [];
    ok(mid.code === 0 && idsOf(mid.lines) === 'req_m1' && J(mid.man.__unread__) === J({ n: 1, code: 'EIO', place: big }) && at > 1 << 20 && at < 8 << 20 && fs.readFileSync(big)[at - 1] === 10 && idsOf(after) === 'req_m2', '⑨ …refused in the middle of a file, a first piece of it read: that piece\'s rows are in, its cursor stands behind its last whole line, the file is named, and the next walk reads on from there', { code: mid.code, rows: idsOf(mid.lines), at, after: idsOf(after), unread: mid.man && mid.man.__unread__ });
  }

  // (b) one day folder of Codex's: that day alone, in the agent's walker and in the scanner for a machine with no agent; the list otherwise in Node's own order, a link followed; a list with a hole prunes nothing
  const NodeList = M.load('src/usage-walker.js', anchored(WSRC, '  tree: (dir) => treeHere(dir),\n', `  tree: (dir) => ${NODE_LIST},\n`, 'node-list'), 'node-list'), gone = path.join(day21, `rollout-2026-11-21T10-00-00-${TID}.jsonl`), kept = { [gone]: { offset: 5, lastRid: 'x' } };
  const DeepFirst = M.load('src/usage-walker.js', anchored(WSRC, '      if (kind !== null && kind.isDirectory()) dirs.push(rel);', '      if (kind !== null && kind.isDirectory()) dirs.unshift(rel);', 'deep-first'), 'deep-first'), inOrder = J(walk(NodeList, h).events), deep = walk(DeepFirst, h).events;
  ok(inOrder === J(all.events) && all.events.length === 6 && J(deep) !== inOrder && idsOf(deep) === idsOf(all.events), '⑨ the rollouts are listed in the order of Node\'s own recursive list, a linked folder in its place and one that lies beside the day folders in its own — RED (each folder\'s own folders first): another order', { mine: all.events.length });
  for (const code of ['EACCES', 'EIO']) {
    const w = refusing('list', day20, code, () => walk(W, h, { cursors: kept, prune: true })), red = refusing('list', day20, code, () => walk(NodeList, h, { cursors: kept, prune: true }));
    ok(idsOf(w.events) === '22,33,44,req_u1,req_u2' && J(w.unread || null) === J(code === 'EIO' ? { n: 1, code, places: [day20], more: 0 } : null) && gone in w.cursors && idsOf(red.events) === 'req_u1,req_u2', `⑨ a day folder that does not list (${code}): the other days are in${code === 'EIO' ? ', and it is named' : ''} — RED (Node's list): no Codex usage of that machine at all`, { rows: idsOf(w.events), red: idsOf(red.events), unread: w.unread || null });
    const cf = path.join(h, 'scan9.json'), run = (file) => { fs.writeFileSync(cf, J(kept)); const r = kid([], ['list', day20, code], [file], { VIBESPACE_USAGE_CURSOR: cf }); return { r, cursors: fs.readFileSync(cf, 'utf8') }; };
    const redScan = path.join(tmp, 'vibespace-usage-scan-node-list'); fs.writeFileSync(redScan, anchored(fs.readFileSync(SCANNER, 'utf8'), 'try { codexRead = treeHere(CODEX_DIR, rollouts); } catch { }', 'try { rollouts = fs.readdirSync(CODEX_DIR, { recursive: true }); codexRead = true; } catch { }', 'scanner node list'));
    const s = run(SCANNER), sr = run(redScan);
    ok(s.r.code === 0 && s.r.lines.join('\n') === w.events.join('\n') && s.cursors === J(w.cursors) && idsOf(sr.r.lines) === 'req_u1,req_u2', `⑨ …the shipped scanner the same (${code}), its cursors byte for byte — RED (Node's list): none of Codex`, { rows: idsOf(s.r.lines), red: idsOf(sr.r.lines), same: s.cursors === J(w.cursors) });
  }
  // 主开发 r16603 (a): a LINK among the rollouts whose stat is refused has a hole behind it, in both programs: the other folders are in and nothing is pruned (a folder may stand there)
  const link9 = path.join(cx9, '2026', 'linked'), live21 = path.join(day21, `rollout-2026-11-20T10-00-02-${TID2}.jsonl`), behind = path.join(link9, '22', `rollout-2026-11-22T10-00-00-${TID}.jsonl`), keptL = { [gone]: { offset: 5, lastRid: 'x' }, [live21]: { offset: 0 } };
  const redLink = path.join(tmp, 'vibespace-usage-scan-link'); fs.writeFileSync(redLink, anchored(fs.readFileSync(SCANNER, 'utf8'), "catch (err) { kind = null; if (!/^(?:ENOENT|ENOTDIR|ELOOP)$/.test(String(err && err.code))) whole = false; }", 'catch { kind = null; }', 'scanner link'));
  const scanWith = (file, cursors, refuse) => { const cf = path.join(h, 'scan9l.json'); fs.writeFileSync(cf, J(cursors)); const r = kid([], refuse, [file], { VIBESPACE_USAGE_CURSOR: cf }); return { code: r.code, rows: r.lines.join('\n'), cursors: fs.readFileSync(cf, 'utf8') }; };
  for (const code of ['EIO', 'EACCES']) {
    const w = refusing('stat', link9, code, () => walk(W, h, { cursors: keptL, prune: true })), s = scanWith(SCANNER, keptL, ['stat', link9, code]), sr = scanWith(redLink, keptL, ['stat', link9, code]), full = walk(W, h, { cursors: keptL, prune: true });
    ok(idsOf(w.events) === '11,22,44,req_u1,req_u2' && gone in w.cursors && !(gone in full.cursors) && J(w.unread || null) === J(code === 'EIO' ? { n: 1, code, places: [link9], more: 0 } : null), `⑨ a linked folder whose stat is refused (${code}): the others are in, nothing pruned${code === 'EIO' ? ', and it is named' : ''}`, { rows: idsOf(w.events), gone: gone in w.cursors, unread: w.unread || null });
    ok(s.code === 0 && s.rows === w.events.join('\n') && s.cursors === J(w.cursors) && !(gone in JSON.parse(sr.cursors)), `⑨ …the shipped scanner the same (${code}), its cursors byte for byte — RED (the refusal swallowed): the list told whole, a cursor pruned by it`, { same: s.cursors === J(w.cursors), red: Object.keys(JSON.parse(sr.cursors)).length });
  }
  // …and a link that leads NOWHERE is no hole: a dead link stops the pruning of no list, in either program
  const deadScan = path.join(tmp, 'vibespace-usage-scan-dead'); fs.writeFileSync(deadScan, anchored(fs.readFileSync(SCANNER, 'utf8'), "if (!/^(?:ENOENT|ENOTDIR|ELOOP)$/.test(String(err && err.code))) whole = false; }", 'whole = false; }', 'scanner dead link'));
  const DeadHole = M.load('src/usage-walker.js', anchored(WSRC, 'const holeAt = (e) => !!unansweredOf(e) || RIGHTS.has(systemOf(e));', 'const holeAt = () => true;', 'dead-hole'), 'dead-hole');
  for (const code of ['ENOENT', 'ENOTDIR', 'ELOOP']) {
    const [w, wr] = [W, DeadHole].map((Lib) => refusing('stat', link9, code, () => walk(Lib, h, { cursors: keptL, prune: true }))), s = scanWith(SCANNER, keptL, ['stat', link9, code]), sr = scanWith(deadScan, keptL, ['stat', link9, code]);
    ok(!(gone in w.cursors) && live21 in w.cursors && !w.unread && s.code === 0 && s.rows === w.events.join('\n') && s.cursors === J(w.cursors) && gone in wr.cursors && gone in JSON.parse(sr.cursors), `⑨ a link that leads nowhere (${code}): nothing is said, and the list prunes as ever, in both programs — RED (any refusal a hole): the cursor of a file that is gone stays`, { gone: gone in w.cursors, scan: s.cursors === J(w.cursors), red: [gone in wr.cursors, gone in JSON.parse(sr.cursors)], unread: w.unread || null });
  }
  // 主开发 r16603 (b): a day folder REFUSED FOR ITS RIGHTS is said where cursors stand under it (an earlier walk read it, so the newest usage is missing), as a refused root is; where none stand, «everything was read» (the legs above)
  const Silent = M.load('src/usage-walker.js', anchored(WSRC, ' lostUnder(rollouts.missed || [], codexDir);', '', 'rights-silent'), 'rights-silent'), read9 = walk(W, h).cursors;
  const askR9 = (Lib, verb, at, cursors) => { const u = refusing(verb, at, 'EACCES', () => walk(Lib, h, { cursors, prune: true })).unread; return u ? `${u.n} ${u.code} ${u.places.join()}` : '-'; }, year9 = path.join(cx9, '2026');
  const barred = [askR9(W, 'list', day20, read9), askR9(W, 'list', year9, read9), askR9(W, 'stat', link9, read9), askR9(W, 'stat', link9, { [behind]: { offset: 5 } }), askR9(W, 'list', day20, { [gone]: { offset: 5 } }), askR9(W, 'list', day20, { [day20 + '1/x.jsonl']: { offset: 5 } }), askR9(Silent, 'list', day20, read9)];
  ok(J(barred) === J([`1 EACCES ${day20}`, `1 EACCES ${year9}`, `1 EACCES ${link9}`, `1 EACCES ${link9}`, '-', '-', '-']), '⑨ a folder of the rollouts refused for its rights, read before: named, one that holds the day folders and a linked one too; with no cursor under it (a neighbour\'s, a longer name\'s): not — RED (not asked): silent', barred);
  // …a folder that LISTS and lets none of its files be asked (its right to be searched is gone): the files an earlier walk read are named, the others not
  const MuteFile = M.load('src/usage-walker.js', anchored(WSRC, ' lostFile(e, fp); continue; }', ' continue; }', 'file-silent'), 'file-silent'), shut = [askR9(W, 'stat', live21, read9), askR9(W, 'stat', live21, {}), askR9(W, 'stat', live21, { [gone]: { offset: 5 } }), askR9(MuteFile, 'stat', live21, read9)];
  ok(live21 in read9 && J(shut) === J([`1 EACCES ${live21}`, '-', '-', '-']), '⑨ a rollout whose stat is refused for its rights, read before: named; one no walk had read: not — RED (not asked): silent', shut);
  const barredKid = [read9, {}].map((c) => { const cf = path.join(h, 'rights9.json'); fs.writeFileSync(cf, J(c)); const r = kid(['--says-unread'], ['list', day20, 'EACCES'], [AGENT, '--usage-scan-child', cf]); return r.man ? r.man.__unread__ : r.code; });
  ok(J(barredKid) === J([{ n: 1, code: 'EACCES', place: day20 }, false]), '⑨ …and so says the agent\'s walk child to its hub', barredKid);

  // (c) the push: told once, told again when it changes or when the hub asks anew; a line of its own, no row and no ack; an older hub is told nothing
  const U1 = { n: 1, code: 'EIO', place: f1 }, man = (x, rows = 0) => Array.from({ length: rows }, (_, i) => J({ rid: 'p' + i, ts: 1 }) + '\n').join('') + J({ __cursors__: { f: { offset: 9 } }, ...x }) + '\n';
  const pushes = (Lib, says = true) => {
    const st = { seq: 0, pendingCursors: new Map(), saysUnread: says, unreadTold: null }, out = []; let commits = 0, line = true;
    const one = (x, rows = 0) => { const n = out.length; Lib.usagePushWalked(st, man(x, rows), (o) => { if (!line && 'unread' in o) return false; out.push(o); return true; }, () => { commits++; }); return out.slice(n).map((o) => ('unread' in o ? `unread ${o.unread === false ? 'none' : o.unread.code} ${o.batch.length} ${'seq' in o}` : `rows ${o.batch.length}`)).join(' + ') || '-'; };
    const got = [one({ __unread__: U1 }, 2), one({ __unread__: U1 }), one({ __unread__: null }), one({ __unread__: false }), one({ __unread__: false })]; st.unreadTold = null; got.push(one({ __unread__: false })); line = false; got.push(one({ __unread__: U1 })); line = true; got.push(one({ __unread__: U1 }));
    return { said: got.join(' | '), commits };
  };
  const pu = pushes(AC), pr = pushes(M.load('src/agentd/answer-caps.js', anchored(read('src/agentd/answer-caps.js'), 'if (told !== null && told !== st.unreadTold)', 'if (told !== null)', 'told-each-time'), 'told-each-time')), po = pushes(AC, false);
  ok(pu.said === 'unread EIO 0 false + rows 2 | - | - | unread none 0 false | - | unread none 0 false | - | unread EIO 0 false' && pu.commits === 7, '⑨ the push tells what a walk left once, «none» once it reads all, both again to a hub that asks anew, and again after a line that did not take it; its cursor waits for no ack of it', pu);
  ok(pr.said.startsWith('unread EIO 0 false + rows 2 | unread EIO 0 false | '), 'RED (told at each walk): the same line at every walk', pr.said); ok(po.said === 'rows 2 | - | - | - | - | - | - | -', '⑨ an older hub (it did not ask) is told nothing', po.said);
  const AG9 = read('src/agentd/agentd.js'), CL9 = read('src/agentd/client.js');
  ok(AG9.includes("if (msg.saysUnread === true) args.push('--says-unread');") && AG9.includes("Object.assign(this._usageEvWatch, { saysUnread: msg.saysUnread === true, unreadTold: null });") && AG9.includes("rs.child.on('close', () => { if (this._usageEvWatch) this._usageEvWatch.unreadTold = null; });") && CL9.split("op: 'usage-events-watch', saysUnread: true").length === 2 && CL9.split('this._askUsageEvents(').length === 3 && CL9.includes("{ op: 'usage-scan', cursorFile, saysUnread: true, "), '⑨ this hub asks for it at both watches and at the harvest\'s walk; the agent asks its walk child so, and forgets what it told at every new watch and after a harvest\'s walk');

  // (d) another machine's words: a code's characters alone, a bounded place, a count that is one
  const long = '/srv/' + 'p'.repeat(5000), nu = (x) => J(AC.unreadNorm(x));
  ok(nu(false) === 'false' && nu(undefined) === 'null' && nu({ n: 0, code: 'EIO' }) === 'null' && nu('x') === 'null' && nu({ n: 3, code: 'EIO', places: ['/a', '/b'], more: 0 }) === J({ n: 3, code: 'EIO', place: '/a', more: 1 }) && nu({ n: 60, code: 'EIO', places: ['/a', '/b'], more: 4 }) === J({ n: 60, code: 'EIO', place: '/a', more: 1, over: true })
    && nu(AC.unreadNorm({ n: 60, code: 'EIO', places: ['/a', '/b'], more: 4 })) === J({ n: 60, code: 'EIO', place: '/a', more: 1, over: true }) && nu({ n: 1, code: 'E\nIO «x»\u001b[1m', place: '/a\nb' }) === J({ n: 1, code: 'EIO x1m', place: '/a b' }) && nu({ n: 1, code: 'EIO', place: '/a\u202eb\u2066c\u2069d\u200fe\u061cf\u0085g\u2028h/中é' }) === J({ n: 1, code: 'EIO', place: '/a b c d e f g h/中é' }) && AC.unreadNorm({ n: 1, code: 'EIO', place: long }).place.length === 1024 && nu({ n: 1 }) === J({ n: 1, code: 'error' })
    && [{ n: 1, code: { toString: 1 } }, { n: 1, code: ['EIO'], place: { a: 1 }, more: { valueOf: 1 } }, { n: 1.5, places: [] }].every((x) => nu(x) === J({ n: 1, code: 'error' })) && [{ n: { valueOf: 1, toString: 1 } }, { n: '7' }, { n: -3 }, { n: NaN }, { n: Infinity }, [], null, true].every((x) => nu(x) === 'null'),
    '⑨ what the hub takes of another machine\'s words: the count, a code\'s characters, the first place within 1024 characters, no mark in it that turns the text round it, and how many more; the same read twice; words of any other shape throw nothing', [nu({ n: 1, code: 'E\nIO «x»\u001b[1m', place: '/a\nb' }), nu({ n: 60, code: 'EIO', places: ['/a', '/b'], more: 4 })]);

  // (e) the hub: kept with since when, said in its journal once by the code alone, gone when a walk reads all (or the agent does not say); the push, and a harvest
  const { HostManager } = require('../src/hosts.js'), { DeviceManager } = require('../src/agentd/client.js');
  const hubOf = (HM = HostManager) => {
    const hm = new HM({ dataDir: fs.mkdtempSync(path.join(tmp, 'hub9-')) }); hm.setDialToken('m9', 'x'.repeat(64)); const id = hm.findByDeviceId('m9').id, rows = [], acks = []; let handler = null;
    hm.onUsageEvents = (_h, text) => { rows.push(text); return true; };
    hm._armDirtyPush(id, { watchDiscovery: () => Promise.resolve(), watchSessionEvents: () => Promise.resolve(), watchUsageEvents: (cb) => { handler = cb; return Promise.resolve(); }, ackUsageEvents: (q) => acks.push(q) });
    const D = new DeviceManager({ dataDir: path.join(tmp, 'dm9'), bundlePath: path.join(tmp, 'none.js'), version: '1.0.0', transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null } }); let answer = {};
    D.connect = async () => ({ info: { capabilities: ['usage-scan', 'usage-scan-hub-cursor'] } }); D._streamOp = async (_q, { onData }) => { onData(Buffer.from(J({ __cursors__: {}, __cursorsFrom__: 'hub', ...answer }) + '\n')); return { code: 0 }; }; hm.deviceBounded = async () => D;
    return { hm, id, rows, acks, push: (m) => handler(m), harvest: async (a) => { answer = a; await hm.harvestUsage(id, { force: true, scannerPath: SCANNER, ledger: null }); return hm.usageLeftOf(id); } };
  };
  const said9 = [], warn9 = console.warn; console.warn = (...a) => { said9.push(a.join(' ')); }; const now9 = Date.now;
  try {
    const q = hubOf(); let at = 5000; Date.now = () => at; const left = () => J(q.hm.usageLeftOf(q.id));
    q.push({ batch: [], unread: U1 }); const first = left(); at = 9000; q.push({ batch: [], unread: { ...U1, n: 2, more: 1 } }); const second = left(), lines = said9.filter((l) => /left part of the conversations' folders unread/.test(l)); q.push({ batch: [], unread: false }); const none = left();
    q.push({ batch: ['{"rid":"p1","ts":1}'], seq: 3 }); Date.now = now9;
    ok(first === J({ ...U1, since: 5000 }) && second === J({ ...U1, n: 2, more: 1, since: 5000 }) && none === 'null' && lines.length === 1 && lines[0].includes('(EIO)') && !lines[0].includes(f1) && q.rows.length === 1 && J(q.acks) === '[3]', '⑨ the hub keeps what a push told, since when, until a walk read everything; its journal says it once, by the code, never the place; no row and no ack hangs on it', { first, second, none, lines, rows: q.rows.length, acks: q.acks });
    const got = [await q.harvest({ __unread__: U1 }), await q.harvest({ __unread__: null, __more__: true }), await q.harvest({ __unread__: false }), await q.harvest({ __unread__: U1 }), await q.harvest({})].map((x) => (x ? x.code : null));
    ok(J(got) === J(['EIO', 'EIO', null, 'EIO', null]), '⑨ a harvest the same: kept, kept by a part that says nothing yet, gone when all was read, or when the agent is one that does not say', got);
    // a fault in taking its word holds none of the rows that follow it: they are taken and acked
    const HeldBy = M.load('src/hosts.js', anchored(read('src/hosts.js'), 'try { this._usageLeft(id, AC.unreadNorm(m.unread)); } catch { } if', 'this._usageLeft(id, AC.unreadNorm(m.unread)); if', 'its word holds the rows'), 'its-word-holds').HostManager;
    const after = (HM) => { const z = hubOf(HM); z.hm._usageLeft = () => { throw new Error('made up'); }; z.push({ batch: [], unread: U1 }); z.push({ batch: ['{"rid":"p2","ts":1}'], seq: 7 }); return `${z.rows.length} ${J(z.acks)}`; }, okAfter = after(), redAfter = after(HeldBy);
    ok(okAfter === '1 [7]' && redAfter === '1 []', '⑨ a fault in taking what a machine left unread holds none of the rows that follow — RED (inside the same try): they are taken and never acked, so they come again for ever', { okAfter, redAfter });
    // the scanner answers in the walk's place: it does not say what it left, so nothing is said any more
    q.push({ batch: [], unread: U1 }); const D9 = await q.hm.deviceBounded(); D9.usageScan = async () => { throw new Error('made up: lacks usage-scan'); }; D9.runCmd = async () => ({ stdout: h }); D9.fsWrite = async () => ({}); D9.runStream = async () => ({ code: 0 });
    const stood = q.hm.usageLeftOf(q.id), byScanner = async () => { await q.hm.harvestUsage(q.id, { force: true, scannerPath: SCANNER, ledger: null }); const l = q.hm.usageLeftOf(q.id); return l && l.n; };
    const gone9 = await byScanner(); D9.runStream = async () => { q.push({ batch: [], unread: { ...U1, n: 4 } }); return { code: 0 }; }; const meanwhile = await byScanner();
    ok(!!stood && gone9 === null && meanwhile === 4, '⑨ a harvest the scanner answers (the walk failed): what an earlier walk left is no longer said; what a push tells while the scanner runs is', { stood, gone9, meanwhile });
    // the owner's door hands it on: the route's own text, over this hub
    const UR = read('src/usage-routes.js'), at0 = UR.indexOf('let _harvestLease = 0;'), DOOR9 = UR.slice(at0, UR.indexOf('\n});\n', at0) + 5), HAND = 'const left = hosts.usageLeftOf ? hosts.usageLeftOf(id) : null; if (left) out[id] = { ...out[id], unread: left };';
    const asked9 = async (text) => { let go = null, body = null; new Function('app', 'hosts', 'usageHistory', 'path', 'USAGE_CACHE_DIR', 'pressOfReq', 'heldBackBy', text)({ post: (p, f) => { go = f; } }, { list: () => [{ id: 'm-a' }, { id: 'm-b' }, { id: 'm-c' }], harvestUsage: async (id) => { if (id === 'm-b') throw new Error('made up'); return { added: 2 }; }, usageLeftOf: (id) => (id === 'm-c' ? null : { ...U1, since: 5 }) }, {}, path, tmp, () => null, () => false); await go({ body: {} }, { json: (b) => { body = b; } }); return J(body); };
    const door9 = await asked9(DOOR9), doorRed = await asked9(anchored(DOOR9, HAND, '', 'the door says nothing'));
    ok(door9 === J({ hosts: { 'm-a': { added: 2, unread: { ...U1, since: 5 } }, 'm-b': { error: 'made up', unread: { ...U1, since: 5 } }, 'm-c': { added: 2 } } }) && doorRed === J({ hosts: { 'm-a': { added: 2 }, 'm-b': { error: 'made up' }, 'm-c': { added: 2 } } }), '⑨ the harvest\'s answer to the owner\'s page hands it on, beside a harvest that failed too, and says nothing of a machine that left nothing — RED (that line gone): nobody is told', { door9, doorRed });
    q.push({ batch: [], unread: U1 }); const removed = q.hm.remove(q.id); ok(q.hm.usageLeftOf(q.id) === null, '⑨ a machine that is removed takes it along'); await removed;
  } finally { console.warn = warn9; Date.now = now9; }
  endAndRemove(tmp);
}

report();
