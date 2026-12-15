#!/usr/bin/env node
// test-session-job-records — B-574d, the slice «session-and-job-records» (lane bl-jobs, 主开发 r4811): the records a conversation
// or a job leaves at its end or its birth, each written by its own temp and rename on the hub's loop with no sync, now each
// shaped by its RATE (the family's rulings: (a) a cadence or an event nobody pressed takes THE STORE WRITER; (b) a record made
// once at an END says who causes it and how often at worst; (c) a buffer nobody needs after a power loss asks no sync).
//   ① THE EXIT TOMB'S META (src/server/session-stdout.js finishTeardown → keepTomb): A MASS STOP — N teardowns in ONE turn of the
//      loop — makes N jobs of the store writer and NO write of a tomb's META on the loop (counted; WHAT IS LEFT on the loop at each
//      teardown, not counted here: the .tail's read and write and the 7-day sweep), each tomb whole on disk after the
//      writer's landing and its entry forgotten; RED the release's write (its temp and rename in the teardown) ⇒ 2N writes on the
//      loop, no job. A PLACED FAILED WRITE (the tombs folder a file) is SAID ONCE for its conversation and stays the writer's: the
//      folder back, it lands; RED the word cut ⇒ nothing said
//   ② A DEAD SOCKET'S STOPPED COPY (src/server/boot-restore.js retireDeadSocket → keepCopy): A REBOOT — N dead local conversations
//      in one boot pass — makes N writer jobs and NO write of a copy on the loop (counted), and each live meta is removed only
//      AFTER its copy landed (the copy on disk at its delete, every time); RED the release's write ⇒ 2N writes on the loop; RED the
//      delete before the landing ⇒ no copy on disk at a delete. A PLACED FAILED COPY (a folder where the copy goes) keeps its live
//      meta AND its dead socket (never deleted), SAID ONCE; the folder gone, the copy lands and then both go; RED the delete before
//      the landing ⇒ the meta gone with no copy. A KILL BETWEEN THE RETIRE AND THE LANDING (主开发 r5005; the copy's write held on a
//      stand-in writer thread, the thread ended): the dead socket is still there, and a SECOND START retires it again — listed
//      stopped with its name; RED e90ddbfcc (the socket removed at once) ⇒ a meta with no socket and no copy, never listed. A COPY
//      REMOVED WHILE ITS WRITE FLIES (a resume consumed it): gone after the landing; RED an unlink without the writer's forget ⇒ back
//   ③ AN END'S RECORD (keepEnded): a Terminate's record is ON DISK when keepEnded answers, written by the writer (no write of it from
//      this thread, its async forms counted too); RED the release's write ⇒ 2 from this thread. A PLACED FAILED RECORD answers null,
//      SAID («kept nothing»), lists no stopped row and leaves no writer entry; RED its road cut ⇒ a row listed with nothing on disk
//   ④ THE CONVERSATION INDEX (src/conversation-index.js, ruling (a): a cadence): A DISCOVERY'S BURST of claims makes ONE writer job
//      (owed, paced — the writer's exit flush writes what is owed at a stop) and NO write on the loop; no exit listener of its own;
//      the index whole after the landing; RED a write on the loop at a claim (the release's temp and rename) ⇒ 2 a claim
// FAST, in-process: the real engine module over scratch roots, the real store writer (its own thread); for ② the kill window and the
// in-flight removal, a stand-in writer thread (scripts/fixtures/store-stand-writer.cjs: the real writeJob after a placed hold).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { NONE_FAKE } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(10); } return !!(await fn()); };
const D = scratch('session-job-records'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
const SW = require(path.join(ROOT, 'src/store-writer.js')).storeWriter();
const M = mutantCopies('session-job-records', ROOT);
const jobsUnder = (dir) => SW.stats().filter((s) => typeof s.file === 'string' && s.file.startsWith(dir + path.sep)).length;

// THE COUNTER: every synchronous write, rename, copy or open of THIS thread, by the paths it names (the store writer writes on its
// own thread — never counted here). Patched before any module under test is loaded.
const touched = [];
for (const k of ['writeFileSync', 'renameSync', 'copyFileSync', 'openSync', 'appendFileSync']) {
  const real = fs[k];
  fs[k] = function (...a) { touched.push({ k, paths: a.slice(0, k === 'renameSync' || k === 'copyFileSync' ? 2 : 1).map(String) }); return real.apply(this, a); };
}
// the async forms too (③: the release wrote an end's record by fs.promises from this thread — its work on the thread pool, unsynced)
for (const k of ['writeFile', 'rename', 'copyFile', 'appendFile']) {
  const real = fs.promises[k];
  fs.promises[k] = function (...a) { touched.push({ k: 'promises.' + k, paths: a.slice(0, k === 'rename' || k === 'copyFile' ? 2 : 1).map(String) }); return real.apply(this, a); };
}
const onLoopSince = (i0, dir, re) => touched.slice(i0).filter((c) => c.paths.some((p) => p.startsWith(dir + path.sep) && re.test(p))).length;

// ── the session engine (setupSessionPty's teardown), as test-exit-forensics loads it ─────────────────────────
const SS_REL = 'src/server/session-stdout.js';
const SSTXT = fs.readFileSync(path.join(ROOT, SS_REL), 'utf8');
const activeSessions = new Map();
const engineOf = (modPath, root) => require(modPath).create({
  rootDir: root, BUFFERS_DIR: path.join(root, 'buffers'), META_DIR: path.join(root, 'meta'),
  DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(),
  activeSessions, engine: {}, checkClaudeGoalStatus: () => { },
  broadcastToSession: () => { }, broadcastActiveSessions: () => { },
  noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
  daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst: () => { },
  getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
  getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null,
});
/** a conversation's wrapper files as a finalized wrapper leaves them (the buffer and its meta) */
const placeWrapper = (root, id, i) => {
  const BUF = path.join(root, 'buffers'); fs.mkdirSync(BUF, { recursive: true });
  fs.writeFileSync(path.join(BUF, id + '.buf'), `line ${i}\n`);
  fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: 40000 + i, childExitCode: 0 }));
};
/** the REAL teardown of one conversation (setupSessionPty's onExit, cleanup on) — synchronous for a finalized wrapper */
const teardown = (eng, root, id) => {
  let exitCb = null;
  const duck = { pid: noProcessPid(1), onData() { }, onExit(cb) { exitCb = cb; }, write() { }, resize() { }, kill() { } };
  const session = { name: 'sjr', mode: 'terminal', backend: 'shell', clients: new Map(), buffer: '', socketPath: path.join(root, id + '.sock'), cwd: root };
  activeSessions.set(id, session);
  eng.setupSessionPty(session, id, duck, { cleanupOnExit: true });
  exitCb({ exitCode: 0 });
};
const quiet = (fn) => { const orig = console.log; console.log = (...a) => { const s = a.join(' '); if (!s.includes('[session] exited')) orig(...a); }; try { return fn(); } finally { console.log = orig; } };

console.log('— ① the exit tomb\'s meta: the store writer, one job a teardown (the .tail and the 7-day sweep stay on the loop: what is left) —');
const TOMB_CALL = 'keepTomb(path.join(tombDir, `${id}.meta.json`), JSON.stringify(tomb), id);';
const RELEASE_TOMB = "const tombPath = path.join(tombDir, `${id}.meta.json`), tmp = tombPath + '.tmp-' + process.pid; fs.writeFileSync(tmp, JSON.stringify(tomb)); fs.renameSync(tmp, tombPath);";
async function massStop(modPath, tag, n = 24) {
  const root = path.join(D, tag); fs.mkdirSync(root, { recursive: true });
  const eng = engineOf(modPath, root);
  const TD = path.join(root, 'data', 'exit-tombs');
  const ids = Array.from({ length: n }, (_, i) => `sess-sjr-${tag}-${i}`);
  ids.forEach((id, i) => placeWrapper(root, id, i));
  const i0 = touched.length;
  quiet(() => { for (const id of ids) teardown(eng, root, id); });   // ONE turn of the loop: a mass stop
  const onLoop = onLoopSince(i0, TD, /\.meta\.json/), jobs = jobsUnder(TD);
  const files = ids.map((id) => path.join(TD, id + '.meta.json'));
  const landed = await until(() => files.every((f) => fs.existsSync(f)) && jobsUnder(TD) === 0, 8000);
  let whole = 0; for (const f of files) { try { const t = JSON.parse(fs.readFileSync(f, 'utf8')); if (t.wrapperFate === 'finalized' && Number.isFinite(t.exitedAt)) whole++; } catch { } }
  const temps = fs.existsSync(TD) ? fs.readdirSync(TD).filter((f) => /\.tmp/.test(f)).length : -1;
  return { n, onLoop, jobs, landed, whole, temps, left: jobsUnder(TD) };
}
{
  const real = await massStop(path.join(ROOT, SS_REL), 'tomb');
  ok(real.onLoop === 0 && real.jobs === real.n, `① a MASS STOP (${real.n} teardowns in one turn of the loop): ${real.jobs} jobs of the store writer, ${real.onLoop} writes of a tomb's meta on the loop (the .tail's write and the 7-day sweep at each teardown stay on it: what is left, not counted here)`, real);
  ok(real.landed && real.whole === real.n && real.temps === 0 && real.left === 0, '① …each tomb is whole on disk after the writer\'s landing (the wrapper\'s meta + the teardown\'s facts), no temp left, the writer\'s entries forgotten', real);
  const red = await massStop(M.write(SS_REL, anchored(SSTXT, TOMB_CALL, RELEASE_TOMB, 'red-tomb-on-loop'), 'tomb-on-loop'), 'tomb-red');
  ok(red.onLoop === 2 * red.n && red.jobs === 0, `RED (the release's write: its temp and rename in the teardown) ⇒ ${red.onLoop} writes on the loop for ${red.n} teardowns, ${red.jobs} jobs`, red);
}
async function failedTomb(modPath, tag) {
  const root = path.join(D, tag); fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  const TD = path.join(root, 'data', 'exit-tombs');
  fs.writeFileSync(TD, 'a file where the folder goes');   // THE PLACED FAILURE: every write under it fails (ENOTDIR)
  const eng = engineOf(modPath, root);
  const id = `sess-sjr-${tag}`, file = path.join(TD, id + '.meta.json');
  placeWrapper(root, id, 1);
  const warns = [], ow = console.warn;
  console.warn = (...a) => warns.push(a.join(' '));
  let owed = 0, said = 0;
  try {
    quiet(() => teardown(eng, root, id));
    await until(() => warns.some((w) => w.includes(id)), 3000);
    SW.flushSync([file]);   // a second failed attempt (the writer's retry, now): said once all the same
    said = warns.filter((w) => w.includes(`exit tomb meta for ${id} not written`)).length;
    owed = jobsUnder(TD);
  } finally { console.warn = ow; }
  fs.rmSync(TD, { force: true }); fs.mkdirSync(TD, { recursive: true });   // the folder back
  SW.flushSync([file]);
  let t = null; try { t = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  return { said, owed, landed: !!(t && t.wrapperFate === 'finalized'), left: jobsUnder(TD), warns: warns.filter((w) => w.includes(id)) };
}
{
  const real = await failedTomb(path.join(ROOT, SS_REL), 'tomb-fail');
  ok(real.said === 1 && real.owed === 1, '① a PLACED FAILED WRITE (the tombs folder a file) is SAID ONCE for its conversation over two failed attempts, and stays the writer\'s (one entry owed)', real);
  ok(real.landed && real.left === 0, '① …the folder back, the writer lands it and forgets it', real);
  const mute = anchored(SSTXT, 'if (!said) { said = true; console.warn(`[session] exit tomb meta for ${id} not written yet', 'if (!said) { said = true; void (`[session] exit tomb meta for ${id} not written yet', 'red-tomb-mute');
  const red = await failedTomb(M.write(SS_REL, mute, 'tomb-mute'), 'tomb-fail-red');
  ok(red.said === 0, 'RED (the word cut) ⇒ the failed tomb is not said', red);
}

// ── boot-restore (the dead socket's road, an end's record), as test-dead-socket-keeps-chat-meta builds its worlds ──────────────
const BR_REL = 'src/server/boot-restore.js';
const BRTXT = fs.readFileSync(path.join(ROOT, BR_REL), 'utf8');
const UUID = (n) => `a9e10000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** a scratch data dir; fake fuser / pgrep that answer «no owner» first on PATH (every socket file is DEAD to the probes) */
function world(tag) {
  const d = path.join(D, tag), W = { d, bin: path.join(d, 'bin'), SOCK: path.join(d, 'sockets'), META: path.join(d, 'meta'), BUF: path.join(d, 'buffers'), deletes: [] };
  for (const x of [W.bin, W.SOCK, W.META, W.BUF]) fs.mkdirSync(x, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(W.bin, b), NONE_FAKE, { mode: 0o755 });
  W.add = (n) => { const sock = `cw-${n}-${1793300000000 + n}`; fs.writeFileSync(path.join(W.SOCK, sock), ''); fs.writeFileSync(path.join(W.META, sock + '.json'), JSON.stringify({ webuiSessionId: 'sess-' + sock.slice(3), createdAt: 1793300000000, name: `Kept ${n}`, cwd: '/srv/u/kiln', backend: 'antigravity', mode: 'chat', backendSessionId: UUID(n), accountId: 'agy-e0e0e0e0e0e0' })); return sock; };
  W.copy = (s) => path.join(W.META, s + '.json.stopped');
  return W;
}
const api = (modPath, W) => {
  const meta = (s) => { try { return JSON.parse(fs.readFileSync(path.join(W.META, s + '.json'), 'utf8')); } catch { return {}; } };
  return require(modPath).create({ rootDir: W.d, PORT: 0, BUFFERS_DIR: W.BUF, META_DIR: W.META, SOCKETS_DIR: W.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: meta, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(W.META, s + '.json'), JSON.stringify(m)),
    // THE ORDER'S WITNESS: at each live meta's delete, is its stopped copy on disk?
    deleteSessionMeta: (s) => { W.deletes.push({ s, copy: fs.existsSync(W.copy(s)) && fs.statSync(W.copy(s)).isFile() }); try { fs.unlinkSync(path.join(W.META, s + '.json')); } catch { } },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
};
const said = async (fn) => { const lines = [], ol = console.log, ow = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { await fn(); } finally { console.log = ol; console.warn = ow; } return lines; };
const withPath = async (W, fn) => { const p0 = process.env.PATH; process.env.PATH = W.bin + ':' + p0; try { return await fn(); } finally { process.env.PATH = p0; } };
const RETIRE_NEW = /      let W = null;\n[\s\S]*?waits for the landing too\n/;
const RETIRE_RELEASE = '      try { const tmp = `${stopped}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(kept)); fs.renameSync(tmp, stopped); } catch (e) { console.warn(`    ↳ ${sockFile}: its stopped copy could not be written (${e.message}) — the meta is left as it is, never deleted`); return; }\n      deleteSessionMeta(sockFile);\n';
const AFTER_LANDING = "      const landed = W.afterLanding(stopped, () => { dropSocket(socketPath); deleteSessionMeta(sockFile); }, { what: 'the dead socket and the live meta, removed once its stopped copy landed', timeoutMs: null });";
const DELETE_FIRST = '      dropSocket(socketPath); deleteSessionMeta(sockFile); const landed = Promise.resolve();';

// ①s r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): the exit tomb's tail read SHORT (the buffer's
// read answers 10 bytes, then 0) is «not read»: NO .tail is written from unread bytes, the .buf is KEPT (then the only whole evidence;
// the age sweep takes it, the tomb's own life) and the tomb's meta says `tailUnread`. RED CONTROL: the release's read — a .tail of
// zeros, and the buffer removed after it
console.log('— ①s (r7308) the exit tomb\'s tail read short: no tail from unread bytes, the buffer kept, said in the meta —');
async function shortTomb(modPath, tag) {
  const root = path.join(D, tag); fs.mkdirSync(root, { recursive: true });
  const eng = engineOf(modPath, root), id = `sess-sjr-${tag}`, bufF = path.join(root, 'buffers', id + '.buf');
  placeWrapper(root, id, 7); fs.writeFileSync(bufF, 'the last screen, its first line\nits second line\n');
  const ro = fs.openSync, rr = fs.readSync, fds = new Set(); let k = 0;
  fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === bufF) fds.add(fd); return fd; };
  fs.readSync = function (fd, b, off, len, pos, ...a) { if (fds.has(fd)) { const c = k++ === 0 ? Math.min(10, len) : 0; return c > 0 ? rr.call(this, fd, b, off, c, pos) : 0; } return rr.call(this, fd, b, off, len, pos, ...a); };
  try { quiet(() => teardown(eng, root, id)); } finally { fs.openSync = ro; fs.readSync = rr; }
  const TD = path.join(root, 'data', 'exit-tombs'), metaF = path.join(TD, id + '.meta.json'), tailF = path.join(TD, id + '.tail');
  await until(() => fs.existsSync(metaF) && jobsUnder(TD) === 0, 8000);
  let meta = null; try { meta = JSON.parse(fs.readFileSync(metaF, 'utf8')); } catch { meta = null; }
  const tail = fs.existsSync(tailF) ? fs.readFileSync(tailF) : null;
  return { tail: tail ? tail.length : null, zeros: !!tail && tail.includes(0), bufKept: fs.existsSync(bufF), unread: (meta && meta.tailUnread) || null };
}
{
  const g = await shortTomb(path.join(ROOT, SS_REL), 'tomb-short');
  ok(g.tail === null && g.bufKept && g.unread && g.unread.read === 10, `①s the tomb's tail read short (10 bytes, then 0): no .tail, the buffer KEPT, the meta says it (${JSON.stringify(g.unread)})`, g);
  const NOW_TAIL = "        let got = 0;\n        try { while (got < take) { const k = fs.readSync(fd, tail, got, take - got, st.size - take + got); if (!(k > 0)) break; got += k; } } catch { tailUnread = { asked: take, read: got }; } finally { fs.closeSync(fd); }\n        if (!tailUnread && got < take) tailUnread = { asked: take, read: got };\n        if (!tailUnread) fs.writeFileSync(path.join(tombDir, `${id}.tail`), tail);\n";
  const OLD_TAIL = "        fs.readSync(fd, tail, 0, take, st.size - take);\n        fs.closeSync(fd);\n        fs.writeFileSync(path.join(tombDir, `${id}.tail`), tail);\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
  const r = await shortTomb(M.write(SS_REL, anchored(SSTXT, NOW_TAIL, OLD_TAIL, 'r7308-release-tail'), 'release-tail'), 'tomb-short-red');
  ok(r.zeros && !r.bufKept, `①s RED CONTROL (the release's read): a .tail of zeros (${r.tail} bytes) and the buffer removed after it — the evidence gone`, r);
}

// r7522 (3): THE BUFFER IS KEPT WHENEVER NO TAIL LANDED — the buffer's open that throws (EMFILE) writes no tail and keeps the .buf; the
// tomb says why (`tailUnread.error`). RED CONTROL: the catch before the cure (it kept nothing on an open that threw)
async function openFailTomb(modPath, tag) {
  const root = path.join(D, tag); fs.mkdirSync(root, { recursive: true });
  const eng = engineOf(modPath, root), id = `sess-sjr-${tag}`, bufF = path.join(root, 'buffers', id + '.buf');
  placeWrapper(root, id, 7); fs.writeFileSync(bufF, 'the last screen, its first line\nits second line\n');
  const ro = fs.openSync;
  fs.openSync = function (f, ...a) { if (String(f) === bufF && a[0] === 'r') throw Object.assign(new Error('EMFILE: too many open files (a stand-in)'), { code: 'EMFILE' }); return ro.call(this, f, ...a); };
  try { quiet(() => teardown(eng, root, id)); } finally { fs.openSync = ro; }
  const TD = path.join(root, 'data', 'exit-tombs'), metaF = path.join(TD, id + '.meta.json'), tailF = path.join(TD, id + '.tail');
  await until(() => fs.existsSync(metaF) && jobsUnder(TD) === 0, 8000);
  let meta = null; try { meta = JSON.parse(fs.readFileSync(metaF, 'utf8')); } catch { meta = null; }
  return { tail: fs.existsSync(tailF), bufKept: fs.existsSync(bufF), unread: (meta && meta.tailUnread) || null };
}
{
  const g = await openFailTomb(path.join(ROOT, SS_REL), 'tomb-openfail');
  ok(!g.tail && g.bufKept && g.unread && g.unread.error === 'EMFILE', `①s r7522 (3) the buffer's open throws: no .tail, the buffer KEPT, the tomb says why (${JSON.stringify(g.unread)})`, g);
  const NEW_CATCH = "      } catch (e) { if (bufThere && !tailUnread) tailUnread = { error: (e && e.code) || 'error' }; }   // no buffer: nothing to keep\n";
  const r = await openFailTomb(M.write(SS_REL, anchored(SSTXT, NEW_CATCH, '      } catch { /* no buffer / read failed — nothing to keep */ }\n', 'r7522 the catch before the cure'), 'catch-before'), 'tomb-openfail-red');
  ok(!r.bufKept, 'r7522 RED CONTROL (the catch before the cure): an open that throws removes the conversation\'s only copy', r);
}

console.log('— ② a dead socket\'s stopped copy: the store writer; the live meta removed only after the copy landed —');
async function reboot(modPath, tag, n = 12) {
  const W = world(tag), socks = Array.from({ length: n }, (_, i) => W.add(i + 1));
  const A = api(modPath, W);
  const i0 = touched.length;
  const lines = await withPath(W, () => said(async () => { await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); }));
  const onLoop = onLoopSince(i0, W.META, /\.json\.stopped/);
  let whole = 0; for (const s of socks) { try { const k = JSON.parse(fs.readFileSync(W.copy(s), 'utf8')); if (k.status === 'stopped' && k.stopReason === 'dead-socket-at-boot' && k.accountId === 'agy-e0e0e0e0e0e0') whole++; } catch { } }
  const live = socks.filter((s) => fs.existsSync(path.join(W.META, s + '.json'))).length, sockets = socks.filter((s) => fs.existsSync(path.join(W.SOCK, s))).length;
  return { n, onLoop, whole, live, sockets, deletes: W.deletes.length, copyAtDelete: W.deletes.filter((x) => x.copy).length, left: jobsUnder(W.META), lines: lines.filter((l) => /stopped copy/.test(l)) };
}
{
  const real = await reboot(path.join(ROOT, BR_REL), 'reboot');
  ok(real.onLoop === 0 && real.whole === real.n && real.left === 0, `② A REBOOT (${real.n} dead local conversations in one boot pass): ${real.onLoop} writes of a copy on the loop; each copy whole on disk after the writer's landing, the writer's entries forgotten`, real);
  ok(real.deletes === real.n && real.copyAtDelete === real.n && real.live === 0 && real.sockets === 0, '② …each LIVE META and its DEAD SOCKET are removed only AFTER its copy landed (the copy on disk at every delete)', real);
  const rel = await reboot(M.write(BR_REL, anchored(BRTXT, RETIRE_NEW, RETIRE_RELEASE, 'red-copy-on-loop'), 'copy-on-loop'), 'reboot-red');
  ok(rel.onLoop === 2 * rel.n, `RED (the release's write: its temp and rename in the retire) ⇒ ${rel.onLoop} writes on the loop for ${rel.n} dead sockets`, rel);
  const first = await reboot(M.write(BR_REL, anchored(BRTXT, AFTER_LANDING, DELETE_FIRST, 'red-delete-first'), 'delete-first'), 'reboot-first');
  ok(first.deletes === first.n && first.copyAtDelete === 0, `RED (the live meta deleted at once, before the landing) ⇒ ${first.copyAtDelete} of ${first.deletes} deletes found the copy on disk`, first);
}
async function failedCopy(modPath, tag) {
  const W = world(tag), sock = W.add(1);
  fs.mkdirSync(W.copy(sock));   // THE PLACED FAILURE: a folder where the copy goes — its rename fails
  const A = api(modPath, W);
  const lines = await withPath(W, () => said(async () => {
    await A.probeSockets(); A.restoreSessions();
    await until(() => jobsUnder(W.META) === 1 && SW.stats().some((s) => s.file === W.copy(sock) && s.failures >= 1), 3000);
    SW.flushSync([W.copy(sock)]);   // a second failed attempt (the writer's retry, now)
  }));
  const kept = { live: fs.existsSync(path.join(W.META, sock + '.json')), owed: jobsUnder(W.META), said: lines.filter((l) => l.includes(`${sock}: its stopped copy is not written yet`)).length, deletesBefore: W.deletes.length, socket: fs.existsSync(path.join(W.SOCK, sock)) };   // AT the failure (before the folder goes)
  fs.rmSync(W.copy(sock), { recursive: true, force: true });   // the folder gone
  SW.flushSync([W.copy(sock)]);
  let k = null; try { k = JSON.parse(fs.readFileSync(W.copy(sock), 'utf8')); } catch { }
  return { ...kept, landed: !!(k && k.status === 'stopped'), liveAfter: fs.existsSync(path.join(W.META, sock + '.json')), socketAfter: fs.existsSync(path.join(W.SOCK, sock)), deletes: W.deletes, left: jobsUnder(W.META) };
}
{
  const real = await failedCopy(path.join(ROOT, BR_REL), 'copy-fail');
  ok(real.live && real.socket && real.owed === 1 && real.said === 1 && real.deletesBefore === 0, '② a PLACED FAILED COPY (a folder where it goes): the live meta and its dead socket are LEFT AS THEY ARE, never deleted; said ONCE over two failed attempts; the copy stays the writer\'s', real);
  ok(real.landed && !real.liveAfter && !real.socketAfter && real.deletes.length === 1 && real.deletes[0].copy && real.left === 0, '② …the folder gone, the copy lands, THEN the live meta and the socket go; the writer keeps no entry', real);
  const red = await failedCopy(M.write(BR_REL, anchored(BRTXT, AFTER_LANDING, DELETE_FIRST, 'red-delete-first-fail'), 'delete-first-fail'), 'copy-fail-red');
  ok(!red.live && red.deletesBefore === 1 && !red.deletes[0].copy, 'RED (the delete before the landing) ⇒ the live meta GONE while its copy never landed', red);
}
// ── ② THE KILL WINDOW (主开发 r5005) and A COPY REMOVED IN FLIGHT: a stand-in writer thread (scripts/fixtures/store-stand-writer.cjs,
// the REAL writeJob after a placed hold) is the process's writer while a life runs (boot-restore asks storeWriter() at each call)
const SWmod = require(path.join(ROOT, 'src/store-writer.js'));
const STAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs'));
async function withStand(tag, fn) {
  const S = STAND.make(path.join(D, tag + '-ctl')), lw = SWmod.create({ log: { warn() { }, log() { } }, workerPath: S.path });
  const real = SWmod.storeWriter; SWmod.storeWriter = () => lw;
  try { return await fn(S, lw); } finally { SWmod.storeWriter = real; try { lw.stop(); } catch { } }
}
async function killWindow(modPath, tag) {
  const W = world(tag), sock = W.add(1), copy = W.copy(sock);
  const window = await withStand(tag, async (S, lw) => {
    S.hold(path.basename(copy), 600000);   // the copy's write held on the writer's thread
    const A = api(modPath, W);
    await withPath(W, () => said(async () => { await A.probeSockets(); A.restoreSessions(); }));
    const flying = await until(() => lw.stats().some((s) => s.file === copy && s.inflight), 3000);
    lw.stop(); S.unhold(path.basename(copy));   // THE KILL: the hub ends here — its writer's thread with it, the copy unwritten, no step run
    return { flying, socket: fs.existsSync(path.join(W.SOCK, sock)), meta: fs.existsSync(path.join(W.META, sock + '.json')), copy: fs.existsSync(copy) };
  });
  // THE SECOND START: a new hub over the same data folder (the real module, the process's own writer)
  const A2 = api(path.join(ROOT, BR_REL), W);
  await withPath(W, () => said(async () => { await A2.probeSockets(); A2.restoreSessions(); await A2.stoppedSettled(); }));
  const row = (await A2.stoppedSessions()).find((r) => r.backendSessionId === UUID(1)) || null;
  return { window, listed: !!row, name: row ? row.name : null, socketAfter: fs.existsSync(path.join(W.SOCK, sock)), metaAfter: fs.existsSync(path.join(W.META, sock + '.json')), copyAfter: fs.existsSync(copy) };
}
{
  const real = await killWindow(path.join(ROOT, BR_REL), 'kill');
  ok(real.window.flying && real.window.socket && real.window.meta && !real.window.copy, '② A KILL BETWEEN THE RETIRE AND THE LANDING (the copy\'s write held on the writer\'s thread, the thread ended): the dead SOCKET is still there beside its live meta, no copy yet', real);
  ok(real.listed && real.name === 'Kept 1' && real.copyAfter && !real.socketAfter && !real.metaAfter, '② …a SECOND START retires it again: the conversation is listed stopped WITH ITS NAME, its copy on disk, the socket and the live meta gone', real);
  const KILL_TIP = [["      const landed = W.afterLanding(stopped, () => { dropSocket(socketPath); deleteSessionMeta(sockFile); }, {", "      const landed = W.afterLanding(stopped, () => deleteSessionMeta(sockFile), {"],
    ["      socketRides = true;   // the dead socket leaves in that step, never before it\n", "      dropSocket(socketPath); socketRides = true;\n"]];
  let tip = BRTXT; for (const [a, b] of KILL_TIP) tip = anchored(tip, a, b, 'red-socket-first');
  const red = await killWindow(M.write(BR_REL, tip, 'socket-first'), 'kill-red');
  ok(red.window.flying && !red.window.socket && red.window.meta && !red.listed, 'RED (e90ddbfcc: the dead socket removed at once, before the landing) ⇒ after the kill a live meta with no socket and no copy: the second start retires nothing, the conversation is not listed', red);
}
async function removedInFlight(modPath, tag) {
  const W = world(tag), sock = W.add(1), copy = W.copy(sock);
  return withStand(tag, async (S, lw) => {
    S.hold(path.basename(copy), 400);   // the copy's write flies 0.4 s on the writer's thread
    const A = api(modPath, W);
    await withPath(W, () => said(async () => { await A.probeSockets(); A.restoreSessions(); }));
    const flying = await until(() => lw.stats().some((s) => s.file === copy && s.inflight), 3000);
    S.unhold(path.basename(copy));   // what follows it (a removal's own unlink) is not held
    // THE REMOVAL while the write flies: a resume of the conversation ran a turn well — consumeKeptOf takes its copy (unlinkKept)
    const consumed = await A.consumeKeptOf({ backend: 'antigravity', backendSessionId: UUID(1), mode: 'chat' }, { type: 'result', subtype: 'success', is_error: false });
    // r12547 F5: the landing's witness is the write no longer IN FLIGHT — the release's unlink alone (the RED) leaves the writer's entry
    // (keptLanded finds no owed list to land: the removal's maps went with it), so «no entry» is no witness of a landing there
    const landed = await until(() => !lw.stats().some((s) => s.file === copy && s.inflight), 3000);
    await sleep(150);   // the writer's own removal after that landing runs on its thread next
    return { flying, consumed, landed, copy: fs.existsSync(copy), entries: lw.stats().filter((s) => s.file === copy).length };
  });
}
{
  const real = await removedInFlight(path.join(ROOT, BR_REL), 'inflight');
  ok(real.flying && real.consumed === 'cw-1-1793300000001' && real.landed && !real.copy && real.entries === 0, `② A COPY REMOVED WHILE ITS WRITE FLIES (a resume consumed it mid-write): the write lands, and the copy is GONE after it: a removed copy never comes back — and the writer holds NO ENTRY of it (${real.entries}: none left to write it back later)`, real);
  const UNLINK_KEPT = "  try { storeWriter().forget(file); } catch { }\n  fs.unlink(file, (err) => { saidUnlinkFailure(sockFile, err); if (done) done(); });";
  const red = await removedInFlight(M.write(BR_REL, anchored(BRTXT, UNLINK_KEPT, "  fs.unlink(file, (err) => { saidUnlinkFailure(sockFile, err); if (done) done(); });", 'red-unlink-only'), 'unlink-only'), 'inflight-red');
  ok(red.flying && red.consumed === 'cw-1-1793300000001' && red.landed && red.copy, `RED (the removal without the writer's forget: an unlink alone, as the release) ⇒ the write in flight lands AFTER the unlink: the removed copy is back on disk (the writer's entries of it ${red.entries})`, red);
}

console.log('— ③ an end\'s record: the store writer, on disk when keepEnded answers —');
const ENDED_NEW = /  let why = null, landed = false;\n  const change = \{ whole: kept \};\n  try \{ landed = [^\n]*\n  if \(!landed\) \{[^\n]*console\.warn\(`\$\{said\} could not be written[^\n]*kept nothing`\); return null; \}\n/;   // keepEnded's own landing by its journal line: since record 3064 (B-0bd4 U2) keepEnded lands through landKept, the ONE landing it shares with keepMayRun, which says the record's own name («${said}» — «[end] …: its ended record» for an end); the two lines that open it stand three times (B-882d's exit record and its start mark open with them too) — only landKept's line says «${said} could not be written … kept nothing» (主开发 r8289, lane nl-mounts)
const ENDED_RELEASE = '  const tmp = `${file}.${process.pid}.tmp`;\n  try { await fs.promises.writeFile(tmp, JSON.stringify(kept)); await fs.promises.rename(tmp, file); }\n  catch (e) { fs.unlink(tmp, () => { }); console.warn(`[end] ${sockFile}: its ended record could not be written (${e.message}) — kept nothing`); return null; }\n';
const END_META = (n) => ({ webuiSessionId: `sess-end-${n}`, backend: 'antigravity', mode: 'chat', backendSessionId: UUID(100 + n), name: `Ended ${n}`, cwd: '/srv/u/kiln' });
async function ended(modPath, tag, { place = false } = {}) {
  const W = world(tag), sock = `cw-9${tag.length}-1794880000001`, file = W.copy(sock);
  if (place) fs.mkdirSync(file);   // THE PLACED FAILURE: a folder where the record goes
  const A = api(modPath, W);
  const i0 = touched.length;
  let r;
  const lines = await said(async () => { r = await A.keepEnded(sock, END_META(1), { kind: 'person', actorId: null, name: null }); });
  const onDisk = (() => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } })();
  const rows = (await A.stoppedSessions()).filter((x) => x.backendSessionId === UUID(101));
  return { answered: !!r, onDisk: !!(onDisk && onDisk.stopReason === 'ended' && onDisk.endedBy && onDisk.endedBy.kind === 'person'), fromHere: onLoopSince(i0, W.META, /\.json\.stopped/), rows: rows.length, left: jobsUnder(W.META), said: lines.filter((l) => l.includes(`[end] ${sock}: its ended record could not be written`) && l.includes('kept nothing')).length };   // stale-pins: kept — a journal line read at run time: keepEnded hands these words to the one landing (landKept), which prints them whole
}
{
  const real = await ended(path.join(ROOT, BR_REL), 'end');
  ok(real.answered && real.onDisk && real.fromHere === 0 && real.rows === 1 && real.left === 0, '③ a TERMINATE\'s record is ON DISK when keepEnded answers (who ended it, why), written by the writer — no write of it from this thread — listed once, no writer entry left', real);
  const rel = await ended(M.write(BR_REL, anchored(BRTXT, ENDED_NEW, ENDED_RELEASE, 'red-end-here'), 'end-here'), 'end-red');
  ok(rel.onDisk && rel.fromHere === 2, `RED (the release's write: its temp and rename by fs.promises from this thread, unsynced) ⇒ ${rel.fromHere} writes from this thread`, rel);
  const fail = await ended(path.join(ROOT, BR_REL), 'end-fail', { place: true });
  ok(!fail.answered && fail.said === 1 && fail.rows === 0 && fail.left === 0, '③ a PLACED FAILED RECORD (a folder where it goes): keepEnded answers null, SAID «kept nothing», no stopped row listed, no writer entry left (no retry of a record it said it did not keep)', fail);
  const cut = await ended(M.write(BR_REL, anchored(BRTXT, /  if \(!landed\) \{ keptWithdraw\(file, change\);(?= console\.warn\(`\$\{said\} could not be written)/, '  if (false) { keptWithdraw(file, change);', 'red-end-unsaid'), 'end-unsaid'), 'end-fail-red', { place: true });
  ok(cut.answered && cut.rows === 1 && !cut.onDisk, 'RED (the failed landing\'s road cut) ⇒ a stopped row listed with nothing on disk', cut);
}

console.log('— ④ the conversation index: the store writer, paced; nothing on the loop —');
const CI_REL = 'src/conversation-index.js';
const CITXT = fs.readFileSync(path.join(ROOT, CI_REL), 'utf8');
async function burst(modPath, tag, n = 200) {
  const dir = path.join(D, tag); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'conversation-index.json'), ex0 = process.listenerCount('exit');
  const ix = new (require(modPath).ConversationIndex)({ dataDir: dir });
  const i0 = touched.length;
  for (let i = 0; i < n; i++) ix.note(`c-${tag}-${i}`, 'local', { cwd: '/srv/u', backend: 'claude', src: 'discovery' });   // ONE turn: a discovery's burst
  const owed = SW.stats().filter((s) => s.file === file && s.dirty).length;
  await sleep(20);
  SW.flushSync([file]);   // its landing now (the pace is 1.5 s — the writer's own; a stop's exit flush writes it the same way)
  let st = null; try { st = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  return { n, onLoop: onLoopSince(i0, dir, /conversation-index/), owed, whole: st && st.conv ? Object.keys(st.conv).length : -1, exitListeners: process.listenerCount('exit') - ex0 };
}
{
  const real = await burst(path.join(ROOT, CI_REL), 'conv-index');
  ok(real.onLoop === 0 && real.owed === 1 && real.exitListeners === 0, `④ A DISCOVERY'S BURST (${real.n} claims in one turn): ONE job of the store writer owed (paced), ${real.onLoop} writes on the loop, no exit listener of its own`, real);
  ok(real.whole === real.n, '④ …the index is whole on disk after the landing (every claim in it)', real);
  const SCHED = "    try { require('./store-writer.js').storeWriter().dirty(this.file, { name: 'conversation-index.write', debounceMs: 1500, produce: () => this._bytes() }); } catch { }";
  const red = await burst(M.write(CI_REL, anchored(CITXT, SCHED, "    const tmp = this.file + '.tmp'; fs.writeFileSync(tmp, this._bytes()); fs.renameSync(tmp, this.file);", 'red-index-on-loop'), 'index-on-loop'), 'conv-index-red', 20);
  ok(red.onLoop === 2 * red.n && red.owed === 0, `RED (a write on the loop at a claim: its temp and rename, as the release's flush wrote) ⇒ ${red.onLoop} writes on the loop for ${red.n} claims, no job`, red);
}

report();
