#!/usr/bin/env node
// scripts/test-mayrun-mark.mjs — B-0bd4 U2 (b), 主开发 r7574: THE MAY-RUN MARK on the hub's side, in-process (lane bl-chat-c).
// A pipe-mode orphan whose CLI MAY still live on its machine (the keeper could not prove its process: its record holds no birth,
// or its birth could not be read) is NEITHER «ended» NOR live: the keeper signals nothing and writes nothing ended, both chat
// wrappers end on its sentinel (test-remote-lasterror runs them for real), and the hub keeps the conversation LISTED STOPPED in a
// state of its own. Here, over the REAL modules and scratch dirs (no process is spawned, nothing is signalled):
//   ① THE TEARDOWN (the REAL session-stdout engine, a duck pty; its wrapper's final meta says remote.state may-run): the
//      conversation is kept STOPPED by the REAL boot-restore writer, reached through the running instance's registration; its
//      stopped row says reason may-run with the pid, why and machine; the exit frame carries the mark; the live meta goes; the
//      unexpected-exit resume is never asked. CONTROL: a plain end of the same shape asks it (the spy is not blind).
//      RED: a copy of session-stdout without the keep — no stopped row.
//   ② the stream's word when the final meta is unread (the session's remote state) keeps it too; A HUB START (a new instance over
//      the same folder) lists the same row, and the Resume-all offer never counts it (it reads the reason: never ended, never may-run).
//   ②b the unexpected-exit resume skipped — RED: a copy without the guard asks it for the may-run end.
//   ③ THE RANK: a NEWER restart's copy of the same conversation never turns the mark into «a restart ended it».
//      RED: today's rank (an end on purpose only).
//   ④ DELIVERY-WAKE: the reason named — a waiting delivery never wakes it, a granted job's neither, in the mark's words (code
//      may_run); a restart's record still wakes. RED: the reader without the named reason says «how it ended is not known».
//   ⑤ THE WORDS AGREE AND TEACH THE WAY (主开发 r7640 (1)): the stopped row's sentence and the writer sweep's refused Resume name the
//      same machine and pid and what a person runs there to see it and end it, then «press Resume again» — in en, and in zh / ja by
//      their dictionaries (every key held by both).
//   ⑤b A DEVICE's PID IS BOUNDED before any sentence or journal line (r7640 (2)): the sweep's REFUSED / UNPROVEN lines keep only a
//      positive safe integer (RED: a copy without the bound names 0 and a pid past 2^53 in the refusal); the may-run road bounds it at
//      every door (the wrappers, the hub's two stream consumers, the kept record, the exit frame, delivery-wake — the pins below).
//   ⑥ THE FAST TWIN of the heavy runs (r7403 (2)): the sentinel the keeper writes is the shape both wrappers read; both hub
//      command builders say --caps mayrun (an older reader is never told the new word).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const DW = require(path.join(REPO, 'src/delivery-wake.js'));
const WS = require(path.join(REPO, 'src/writer-sweep.js'));
const UE = require(path.join(REPO, 'src/server/unexpected-exit.js'));
const ROOT = scratch('mayrun-mark');
fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, counts } = checker();
const BUF = path.join(ROOT, 'buffers'), META = path.join(ROOT, 'meta'), SOCK = path.join(ROOT, 'sockets');
for (const d of [BUF, META, SOCK]) fs.mkdirSync(d, { recursive: true });
/** a fact read every 10 ms under a COUNTED ceiling (r5514: never a fixed span) → true when it held in time */
const waitFact = async (fn, n = 300) => { for (let i = 0; i < n; i++) { try { if (await fn()) return true; } catch { } await new Promise((r) => setTimeout(r, 10)); } return false; };

const activeSessions = new Map();
const frames = [];
const mkBoot = (Mx, meta) => Mx.create({ rootDir: ROOT, PORT: 0, BUFFERS_DIR: BUF, META_DIR: meta, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
  activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { }, readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { },
  broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
const makeEngine = (modPath) => require(modPath).create({
  rootDir: ROOT, BUFFERS_DIR: BUF, META_DIR: META,
  DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(),
  activeSessions, engine: {}, checkClaudeGoalStatus: () => { },
  broadcastToSession: (s, id, m) => frames.push({ id, ...m }), broadcastActiveSessions: () => { },
  noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
  daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst: () => { },
  getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
  getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null,
});
// the unexpected-exit resume, watched (the teardown asks it through the module's own export at its call)
let ueAsked = 0;
UE.onExit = () => { ueAsked++; };
const PID = 4242, MACHINE = 'build box';
/** One conversation torn down through the REAL onExit: its live meta (META/<sock>.json, a paired machine's chat) and its wrapper's
 *  final meta (BUF/<id>.json) planted first; `remote` = the session's remote state as its stream last said it */
function tear(eng, n, wrapperMeta, remote = null) {
  const id = `sess-mr-${n}`, sock = `cw-${n}-1796200000${String(n).padStart(3, '0')}`, cid = `e2e00000-0000-4000-8000-00000000c${String(n).padStart(3, '0')}`;
  fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, backend: 'claude', backendSessionId: cid, claudeSessionId: cid, name: `Mark ${n}`, cwd: '/home/far/proj', mode: 'chat', host: 'box-1', hostName: MACHINE, keeperSid: `k-${n}` }));
  if (wrapperMeta) fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify(wrapperMeta));
  let exitCb = null;
  const duck = { pid: 1, onData() { }, onExit(cb) { exitCb = cb; }, write() { }, resize() { }, kill() { } };
  // a shell-mode duck: the teardown reads the wrapper's meta and the session's facts; the claude stream's consumer is not the subject
  const session = { name: `Mark ${n}`, mode: 'terminal', backend: 'shell', clients: new Map(), buffer: '', socketPath: null, cwd: ROOT, sockName: sock, host: 'box-1', hostName: MACHINE, _remoteState: remote };
  activeSessions.set(id, session);
  eng.setupSessionPty(session, id, duck, { cleanupOnExit: true });
  const log = console.log; console.log = (...a) => { const s = a.join(' '); if (!/\[session\] exited|\[may-run\]/.test(s)) log(...a); };
  try { exitCb({ exitCode: 0 }); } finally { console.log = log; }
  return { id, sock, cid };
}

console.log('① the teardown of a wrapper that ended on the mark: kept STOPPED with it');
const boot = mkBoot(BR, META);   // the running hub's instance: it registers its writer (keepMayRunNow's road)
const eng = makeEngine(path.join(REPO, 'src/server/session-stdout.js'));
const MARK = { state: 'may-run', pid: PID, why: 'no-birth', at: 1796200000000 };
{
  ueAsked = 0;
  const a = tear(eng, 1, { childExitCode: null, childExitSignal: null, remote: MARK });
  const rowOf = async () => (await boot.stoppedSessions()).find((r) => r.backendSessionId === a.cid) || null;
  const landed = await waitFact(async () => !!(await rowOf()));
  const row = await rowOf();
  const ex = frames.find((f) => f.id === a.id && f.type === 'exited') || {};
  ok(landed && !!row && row.status === 'stopped' && row.stopReason === 'may-run' && !!row.mayRun && row.mayRun.pid === PID && row.mayRun.why === 'no-birth' && row.mayRun.machine === MACHINE && row.host === 'box-1',
    `① its stopped row: reason may-run, pid ${PID}, why no-birth, machine «${MACHINE}» (the REAL writer, through the running instance)`, row);
  ok(!!ex.mayRun && ex.mayRun.pid === PID && ex.mayRun.why === 'no-birth' && ex.mayRun.machine === MACHINE, '① the exit frame carries the mark (the window says the stopped row\'s sentence, never «Session ended.»)', ex);
  ok(await waitFact(() => !fs.existsSync(path.join(META, a.sock + '.json'))) && fs.existsSync(path.join(META, a.sock + '.json.stopped')), '① its live meta goes; its kept copy stays on disk (a hub start reads it back)', fs.readdirSync(META));
  ok(ueAsked === 0 && !activeSessions.has(a.id), '① the unexpected-exit resume is never asked for it (a start beside a writer that may live is two writers)', { ueAsked });
  // CONTROL: the same shape with no mark — a plain end: no kept copy, and the unexpected-exit judge IS asked (the spy is not blind)
  ueAsked = 0;
  const p = tear(eng, 2, { childExitCode: 0, childExitSignal: null });
  await new Promise((r) => setTimeout(r, 30));
  ok(ueAsked === 1 && !(await boot.stoppedSessions()).some((r) => r.backendSessionId === p.cid) && !fs.existsSync(path.join(META, p.sock + '.json.stopped')),
    'CONTROL: a plain end of the same shape keeps no copy and asks the unexpected-exit judge (the legs above are not blind)', { ueAsked });
  // RED: a copy of session-stdout without the keep (today's teardown: the record dropped with the session)
  const ssSrc = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
  const KEEP = "if (mayRunMeta) require('./boot-restore.js').keepMayRunNow(session.sockName, mayRunMeta, mayRunMark)";
  const engR = makeEngine(mutantCopies('mayrun-keep', REPO).write('src/server/session-stdout.js', anchored(ssSrc, KEEP, 'if (false) Promise.resolve()', 'no-keep'), 'no-keep'));
  const r = tear(engR, 3, { childExitCode: null, childExitSignal: null, remote: MARK });
  await new Promise((res) => setTimeout(res, 60));
  ok(!(await boot.stoppedSessions()).some((x) => x.backendSessionId === r.cid), 'RED: without the keep the conversation leaves the list (today\'s teardown drops its record)');
}

console.log('② the stream\'s word when the final meta is unread');
{
  const a = tear(eng, 4, null, { state: 'may-run', pid: PID, why: 'unread', at: Date.now() });
  const landed = await waitFact(async () => (await boot.stoppedSessions()).some((r) => r.backendSessionId === a.cid));
  const row = (await boot.stoppedSessions()).find((r) => r.backendSessionId === a.cid) || {};
  ok(landed && row.stopReason === 'may-run' && row.mayRun && row.mayRun.why === 'unread' && row.mayRun.pid === PID, '② no final meta: the may-run state its stream said keeps it (why unread)', row);
  // A HUB START: a new instance over the same folder reads the kept copies back — the same rows, in the same state
  const again = await mkBoot(BR, META).stoppedSessions();
  const back = again.filter((r) => r.stopReason === 'may-run' && r.mayRun && r.mayRun.pid === PID);
  ok(back.length === 2 && back.every((r) => r.status === 'stopped' && r.host === 'box-1' && r.mayRun.machine === MACHINE), `② a hub start lists the same ${back.length} rows with the mark (never «a dead conversation to restart»)`, again.map((r) => r.stopReason));
  const SW = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const lay = fs.readFileSync(path.join(REPO, 'src/lib/layout.js'), 'utf8');
  ok(SW.stoppedReasonFor('claude', back[0].backendSessionId, again) === 'may-run' && lay.includes("    stopped = stopped.filter((d) => reasonOf(d) !== 'ended' && reasonOf(d) !== 'may-run');"),
    '② the Resume-all offer reads the reason (stoppedReasonFor) and leaves a may-run row out, as an ended one');
}
console.log('②a the merge: a discovered stopped row of the same conversation takes the mark');
{
  const saSrc = fs.readFileSync(path.join(REPO, 'src/sessions-assemble.js'), 'utf8');
  const SA = require(path.join(REPO, 'src/sessions-assemble.js'));
  const kept = [BR.mayRunRecordOf({ backend: 'claude', backendSessionId: 'c-merge', host: 'box-1', hostName: MACHINE, name: 'Merged' }, { pid: PID, why: 'no-birth', at: 3 }, 9)].map((m) => ({ ...m, sessionId: 'c-merge', kept: 'cw-m' }));
  const rowsOf = (M) => M.mergeKeptStopped([{ backend: 'claude', sessionId: 'c-merge', backendSessionId: 'c-merge', status: 'stopped', name: 'first message' }], kept);
  const row = rowsOf(SA)[0];
  const MARKS = "      ...(k.mayRun && typeof k.mayRun === 'object' ? { mayRun: k.mayRun } : {}) });";
  const SAx = mutantCopies('mayrun-merge', REPO).load('src/sessions-assemble.js', anchored(saSrc, MARKS, '      });', 'merge-without-the-mark'), 'merge-without-the-mark');
  const red = rowsOf(SAx)[0];
  ok(row.stopReason === 'may-run' && !!row.mayRun && row.mayRun.pid === PID && row.mayRun.machine === MACHINE && red.stopReason === 'may-run' && !red.mayRun,
    '②a a paired machine\'s own stopped row of that conversation takes the mark from the kept record (the sentence names the pid and the machine) — RED: the merge without it keeps the reason and loses the pid', { row, red });
}
console.log('②b the unexpected-exit resume is skipped for it');
{
  const ssSrc = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
  const GUARD = "    if (!mayRunMark) try { require('./unexpected-exit').onExit(session, id, facts, { midTurn }); }";
  const engU = makeEngine(mutantCopies('mayrun-ue', REPO).write('src/server/session-stdout.js', anchored(ssSrc, GUARD, "    try { require('./unexpected-exit').onExit(session, id, facts, { midTurn }); }", 'ue-unguarded'), 'ue-unguarded'));   // stale-pins: kept — the release's unguarded line, planted by this RED on purpose
  ueAsked = 0;
  tear(engU, 5, { childExitCode: null, childExitSignal: null, remote: MARK });
  await new Promise((r) => setTimeout(r, 30));
  ok(ueAsked === 1, 'RED: without the guard the unexpected-exit judge is asked for the may-run end (its one automatic resume beside a writer that may live)', { ueAsked });
  mkBoot(BR, META);
}

console.log('③ the rank: a newer restart\'s copy never turns the mark into «a restart ended it»');
{
  const M2 = path.join(ROOT, 'meta-rank'); fs.mkdirSync(M2, { recursive: true });
  const CIDR = 'e2e00000-0000-4000-8000-00000000c0a1';
  fs.writeFileSync(path.join(M2, 'cw-31-1796200000031.json.stopped'), JSON.stringify(BR.mayRunRecordOf({ backend: 'claude', backendSessionId: CIDR, name: 'Ranked', host: 'box-1', hostName: MACHINE }, { pid: PID, why: 'no-birth', at: 1000 }, 1000)));
  fs.writeFileSync(path.join(M2, 'cw-32-1796200000032.json.stopped'), JSON.stringify({ backend: 'claude', backendSessionId: CIDR, name: 'Ranked', status: 'stopped', stoppedAt: 9000, stopReason: 'dead-socket-at-boot' }));
  const M3 = path.join(ROOT, 'meta-rank-red'); fs.cpSync(M2, M3, { recursive: true });   // the RED's world, copied before the real read (a losing copy's file is deleted)
  const ranked = (await mkBoot(BR, M2).stoppedSessions()).find((r) => r.backendSessionId === CIDR) || {};
  ok(ranked.stopReason === 'may-run' && ranked.mayRun && ranked.mayRun.pid === PID, '③ the mark stands over a NEWER restart\'s copy of the same conversation (it ranks as an end)', ranked);
  const brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const RK = 'const endRank = (m) => (m && (m.stopReason === STOP_ENDED || m.stopReason === STOP_MAY_RUN) ? 1 : 0);';
  const BRx = mutantCopies('mayrun-rank', REPO).load('src/server/boot-restore.js', anchored(brSrc, RK, 'const endRank = (m) => (m && m.stopReason === STOP_ENDED ? 1 : 0);', 'rank-of-an-end-only'), 'rank-of-an-end-only');   // stale-pins: kept — today's rank, planted by this RED on purpose
  const unranked = (await mkBoot(BRx, M3).stoppedSessions()).find((r) => r.backendSessionId === CIDR) || {};
  ok(unranked.stopReason === 'dead-socket-at-boot', 'RED: today\'s rank (an end on purpose only) — the newer restart copy wins, the mark is forgotten and a delivery may wake it', unranked);
  mkBoot(BR, META);   // the running instance again (the registration names the last created)
}

console.log('④ delivery-wake: the mark holds every waiting delivery, in its words');
{
  const rec = BR.mayRunRecordOf({ backend: 'claude', backendSessionId: 'c1', host: 'box-1', hostName: MACHINE }, { pid: PID, why: 'no-birth', at: 5 }, 7);
  const how = DW.endedHow(rec);
  const job = DW.endedRule(how, [{ jobId: 'j1', granted: true }]), peer = DW.endedRule(how, [{ gid: 'g1' }]);
  ok(how.kind === 'may-run' && how.pid === PID && how.machine === MACHINE && !job.ok && job.code === 'may_run' && !peer.ok && peer.code === 'may_run'
    && new RegExp(`not stopped: pid ${PID} on ${MACHINE} may still be running it`).test(job.why), '④ a granted job\'s delivery and a peer\'s wake both WAIT, in the mark\'s words (code may_run)', { how, job });
  ok(DW.endedRule(DW.endedHow({ stopReason: 'dead-socket-at-boot', stoppedAt: 1 }), []).ok === true, 'CONTROL: a restart\'s record still wakes on a delivery (the rule reads the reason, not «any record»)');
  const dwSrc = fs.readFileSync(path.join(REPO, 'src/delivery-wake.js'), 'utf8');
  const NAMED = /\n  if \(reason === MAY_RUN_REASON\) \{[^\n]*\n/;
  const DWx = mutantCopies('mayrun-wake', REPO).load('src/delivery-wake.js', anchored(dwSrc, NAMED, '\n', 'reason-unnamed'), 'reason-unnamed');
  const red = DWx.endedRule(DWx.endedHow(rec), []);
  ok(red.ok === false && red.code === 'ended_unknown' && !/may still be running/.test(red.why), 'RED: the reader without the named reason waits too, but says «not a restart», never the mark\'s words', red);
}

console.log('⑤ the words agree: the stopped row and the refused Resume');
{
  const SW = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const rowWords = SW.stoppedWhyText('may-run', { mayRun: { pid: PID, why: 'no-birth', machine: MACHINE } });
  const block = WS.sweepBlock({ unproven: [String(PID)], refused: [] }, MACHINE);
  const SAME = `pid ${PID} on ${MACHINE} may still be`, WAY = `on ${MACHINE}, «ps -p ${PID} -o args» shows what it is, and if it is this conversation's agent CLI, «kill ${PID}» ends it. Then press Resume again.`;
  ok(rowWords.startsWith('Not stopped: ') && rowWords.includes(SAME) && rowWords.endsWith(WAY) && !!block && block.message.startsWith('Not resumed: ') && block.message.includes(SAME) && block.message.endsWith(WAY),
    `⑤ en: the row and the refused Resume TEACH THE WAY in one tail — the machine, the pid, what to run there, then «press Resume again»`, { rowWords, block: block && block.message });
  const noPid = SW.stoppedWhyText('may-run', { host: 'box-1' });
  ok(noPid.includes('may still be running on box-1 — on box-1, find it among its processes') && noPid.endsWith('Then press Resume again.') && SW.stoppedWhyText('may-run', null).includes('its machine'), '⑤ no pid in the record: the sentence names the machine (or «its machine»), how to find it there, then «press Resume again»', noPid);
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
  const ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const ROW_KEY = "Not stopped: pid {pid} on {machine} may still be running this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Resume again.";
  const KEYS = [ROW_KEY, WS.SWEEP_BLOCK_KEY, "Not stopped: this conversation's agent CLI may still be running on {machine} — on {machine}, find it among its processes (for example with «ps -ef») and end it there. Then press Resume again.",
    "Not stopped: this conversation's agent CLI may still be running on its machine — find it there among its processes (for example with «ps -ef») and end it. Then press Resume again.", 'not stopped — may still run there', 'its machine',
    'it was not stopped: its agent CLI may still be running on its machine — end it there, then resume it'];
  const missing = KEYS.flatMap((k) => [zh[k] ? null : `zh: ${k.slice(0, 40)}`, ja[k] ? null : `ja: ${k.slice(0, 40)}`]).filter(Boolean);
  ok(missing.length === 0, `⑤ zh / ja hold every key of the mark (${KEYS.length})`, missing);
  const ZH_WAY = '——在 {machine} 上，«ps -p {pid} -o args» 会显示它是什么；如果它是这个对话的智能体 CLI，«kill {pid}» 会结束它。然后再按“恢复”。';
  const JA_WAY = ' — {machine} で «ps -p {pid} -o args» を実行すると正体がわかります。この会話のエージェント CLI なら «kill {pid}» で終了します。その後、もう一度「再開」を押してください。';
  ok(zh[ROW_KEY].includes('{machine} 上的进程 {pid} 可能仍在') && zh[ROW_KEY].endsWith(ZH_WAY) && zh[WS.SWEEP_BLOCK_KEY].endsWith(ZH_WAY)
    && ja[ROW_KEY].includes('{machine} の pid {pid} がまだこの会話を') && ja[ROW_KEY].endsWith(JA_WAY) && ja[WS.SWEEP_BLOCK_KEY].endsWith(JA_WAY),
    '⑤ zh / ja: the row and the refused Resume teach the way in the same words');
}

console.log('⑤b a device\'s pid is bounded before any sentence or journal line');
{
  const OUT = `UNPROVEN:0\nUNPROVEN:9999999999999999\nREFUSED:9999999999999998:unknown\nREFUSED:012:unknown\nUNPROVEN:77\nREFUSED:88:unknown\n`;
  const pr = WS.parseRefused(OUT), b = WS.sweepBlock(pr, MACHINE);
  ok(JSON.stringify(pr) === JSON.stringify({ refused: [{ pid: '88', why: 'unknown' }], unproven: ['77'] }) && !!b && b.i18n.params.pid === '77',
    '⑤b the sweep keeps only a positive safe integer from the device (0, a pid past 2^53 and a leading zero are dropped); the refusal names 77', pr);
  const wsSrc = fs.readFileSync(path.join(REPO, 'src/writer-sweep.js'), 'utf8');
  const BOUND = 'const pidOk = (s) => { const n = Number(s); return Number.isSafeInteger(n) && n > 0 && String(n) === s; };';
  const WSx = mutantCopies('mayrun-pid', REPO).load('src/writer-sweep.js', anchored(wsSrc, BOUND, 'const pidOk = () => true;', 'pid-unbounded'), 'pid-unbounded');
  const prx = WSx.parseRefused(OUT), bx = WSx.sweepBlock(prx, MACHINE);
  ok(prx.unproven[0] === '0' && prx.unproven.includes('9999999999999999') && !!bx && bx.message.includes('kill 0'), 'RED: without the bound the device\'s «0» reaches the sentence («kill 0»: every process of the group)', bx && bx.message);
  // the may-run road's doors, each bounding the pid before its sentence (a positive safe integer, else none)
  const doors = { 'data/bin/chat-wrapper.js': 'Number.isSafeInteger(msg.pid) && msg.pid > 0', 'data/bin/codex-chat-wrapper.js': 'Number.isSafeInteger(msg.pid) && msg.pid > 0',
    'src/server/stdout/claude-stream-json.js': 'Number.isSafeInteger(msg.pid) && msg.pid > 0', 'src/server/stdout/codex-events.js': 'Number.isSafeInteger(payload.pid) && payload.pid > 0',
    'src/server/boot-restore.js': 'Number.isSafeInteger(k.pid) && k.pid > 0', 'src/server/session-stdout.js': 'Number.isSafeInteger(mayRunMark.pid) && mayRunMark.pid > 0', 'src/delivery-wake.js': 'Number.isSafeInteger(k.pid) && k.pid > 0' };
  const unbounded = Object.entries(doors).filter(([f, b]) => !fs.readFileSync(path.join(REPO, f), 'utf8').includes(b)).map(([f]) => f);
  ok(unbounded.length === 0, `⑤b the may-run road bounds the device's pid at each of its ${Object.keys(doors).length} doors`, unbounded);
  ok(BR.mayRunRecordOf({}, { pid: 0, why: 'x' }).mayRun.pid === null && BR.mayRunRecordOf({}, { pid: 2 ** 60 }).mayRun.pid === null && BR.mayRunRecordOf({}, { pid: '12' }).mayRun.pid === null && BR.mayRunRecordOf({}, { pid: 12 }).mayRun.pid === 12,
    '⑤b the kept record keeps no pid that is not a positive safe integer (0, 2^60, a string)');
}

console.log('⑥ the fast twin of the heavy runs: the sentinel\'s shape, the capability on both command builders');
{
  const kp = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-remote-keeper'), 'utf8');
  const cw = fs.readFileSync(path.join(REPO, 'data/bin/chat-wrapper.js'), 'utf8');
  const xw = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
  ok(kp.includes("JSON.stringify({ type: '_remote_mayrun', pid: m.childPid, why })") && /mayLive\(m\) && caps\.includes\('mayrun'\)/.test(kp),
    '⑥ the keeper writes the sentinel {type _remote_mayrun, pid, why} only for a reader that said --caps mayrun');
  const readsIt = (src) => src.includes("if (msg.type === '_remote_mayrun') {") && src.includes("why: msg.why === 'unread' ? 'unread' : 'no-birth'") && src.includes('Number.isSafeInteger(msg.pid) && msg.pid > 0');
  ok(readsIt(cw) && readsIt(xw) && /remoteExited === null && remoteMayRun && !shuttingDown\) \{ endMayRun\(\); return; \}/.test(cw) && /finalizeExit\(null, null\);/.test(xw),
    '⑥ both wrappers read that shape (the pid a device\'s input: a positive safe integer only) and end on it, never a reconnect');
  const rs = fs.readFileSync(path.join(REPO, 'src/remote-shell.js'), 'utf8');
  ok(/run \$\{shq\(sid\)\} __VS_OFFSET__ --caps mayrun`/.test(rs) && /run \$\{meta\.keeperSid\} __VS_OFFSET__ --caps mayrun`/.test(fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8')),
    '⑥ both of the hub\'s keeper command builders say --caps mayrun (the create\'s and the restore\'s)');
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
