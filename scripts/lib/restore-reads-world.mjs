// scripts/lib/restore-reads-world.mjs — THE ONE WORLD of test-restore-reads and test-restore-reads-late (row B-434b, lane bl-fleet, 主开发 r18760: one suite read close to
// its ten seconds by itself and is two now): the first suite's own lines, moved word for word — its waits, the main thread's wait for a CPU, a scene of survivors over the REAL
// boot-restore, the restore with the fake fuser on PATH, the slow disk's writer and its end, and the short cap (`shortCap`, which was the head and the foot of ③b).
// Each suite has its own scratch root (scratchDir gives a run its own), its own check and its own copies of the product.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir } from '../scratch.mjs';
import { noProcessPid } from './no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
const NP = (n) => noProcessPid(n);   // every planted wrapper and child number past the kernel's limit (boot-restore reads /proc for each)
import { mutantCopies } from '../mutant-copy.mjs';
import { HELD_FAKE } from './probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const M = mutantCopies('restore-reads', REPO);
const DIR = scratchDir('restore-reads');
const BR_REL = 'src/server/boot-restore.js', BR_SRC = fs.readFileSync(path.join(REPO, BR_REL), 'utf8');
const WP = require(path.join(REPO, 'src/server/webui-pids.js')), OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
const quiet = { warn() { }, log() { } };
// a bound that HOLDS the loop (a ref'd timer, cleared once the race is decided): an unref'd one beside a top-level await is exit 13
delete process.env.VIBESPACE_PROBE_CAP_MS; delete process.env.VIBESPACE_PROBE_MORE_MS;   // the product's own cap, but where a scene shortens it
const CEIL_MS = 15000;   // the ceiling of every wait for a fact (r18302): it ends a run that never gets there, and judges nothing
const within = (p, ms = CEIL_MS, late = 'late') => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(late), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
/** the main thread's wait for a CPU so far, in ms (the kernel's count, field 2 of /proc/thread-self/schedstat); null: this machine keeps none */
const SCHED = (() => { try { return fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { return null; } })(), schedBuf = Buffer.alloc(128);
const cpuWaitMs = () => { if (SCHED === null) return null; try { const n = fs.readSync(SCHED, schedBuf, 0, schedBuf.length, 0), w = Number(schedBuf.toString('latin1', 0, n).trim().split(/\s+/)[1]); return Number.isFinite(w) ? w / 1e6 : null; } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = CEIL_MS) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, 10)); } };

/** a scene: N survivors (socket files the fake fuser owns, each one's record, side file and history) and a REAL boot-restore over the folders */
const sceneOf = (tag, survivors, { mod = path.join(REPO, BR_REL), seed = null, backfillMs = undefined } = {}) => {
  const d = path.join(DIR, tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), HELD_FAKE, { mode: 0o755 });
  const ids = [];
  survivors.forEach((sv, i) => {
    const n = i + 1, sock = `cw-${n}-${1793300000000 + n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793300000000, cwd: d, backend: 'shell', mode: sv.mode || 'terminal', name: `${tag}-${n}`, ...(sv.meta || {}) }));
    if (sv.side !== undefined && !sv.fifo) fs.writeFileSync(path.join(BUF, id + '.json'), typeof sv.side === 'string' ? sv.side : JSON.stringify(sv.side));
    if (sv.fifo) spawnSync('mkfifo', [path.join(BUF, id + '.json')]);
    if (sv.buf !== undefined) fs.writeFileSync(path.join(BUF, id + '.buf'), sv.buf);
    ids.push({ id, sock, fifo: !!sv.fifo });
  });
  const active = new Map(), attached = [], lates = { n: 0 }, backfills = { n: 0 }, wrote = { ms: 0 };   // `wrote`: what this stand-in writer's own writes held the loop (the product's writer hands them over), its wait for a CPU not counted
  const readMeta = (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } };
  const pass = seed ? WP.create({ activeSessions: active, buffersDir: BUF, set: seed.set, fsp: seed.fsp, readMs: 60000, log: quiet }) : null;
  const api = require(mod).create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: (id) => { attached.push(id); }, setupSessionPty: () => { },
    // the stand-in writer, as the product's (src/server/session-stdout.js writeSessionMeta → sessionMetaOwnerConflict): with no earlier
    // record handed (`prev`), its owner check READS the record first — r6829: the late road's writes hand the record in hand
    readSessionMeta: readMeta, writeSessionMeta: (s, m, o) => { if (!o || o.prev === undefined) readMeta(s); const w = cpuWaitMs() || 0, t = performance.now(); fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)); wrote.ms += performance.now() - t - ((cpuWaitMs() || 0) - w); }, deleteSessionMeta: () => { },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { },
    refreshWebuiPids: pass ? () => pass.refresh() : () => { }, ...(pass && seed.seeding !== false ? { seedWebuiPids: (e) => pass.seed(e) } : {}),
    // the restore's own step wrapper (the boot trace's): a late survivor's turn is counted once it has RUN — a scene waits on that fact
    step: (name, fn) => { try { return fn(); } finally { if (name === 'restore-late') lates.n++; } },
    // r6937 (1): the start's billing backfill — its witness, and (a scene that asks) its 3 s wait made 0
    onBackfilled: () => { backfills.n++; }, ...(backfillMs !== undefined ? { backfillMs } : {}) });
  return { api, bin, BUF, SOCK, META, ids, active, attached, pass, lates, backfills, wrote };
};
/** probes (optional) and the restore with the fake fuser on PATH and the restore's own lines quiet; `reads` = false: the release's road */
const restore = async (sc, { probes = true, reads = true, countSync = false } = {}) => {
  const p0 = process.env.PATH, l0 = console.log, w0 = console.warn;
  process.env.PATH = sc.bin + ':' + p0;
  let P = null, sync = 0;
  const rfs = fs.readFileSync;
  try {
    if (probes) P = await sc.api.probeSockets();
    // under a scene's SHORT cap what is no FIFO has been read when the restore takes it in hand (its own landing, r18302): that cap is there for the read that nobody answers, and at a load the others would miss it too. With the
    // product's own cap nothing is waited for here: that the probes return with their reads in hand is the product's word
    if (P && P.reads && process.env.VIBESPACE_PROBE_CAP_MS) for (const x of sc.ids) { const r = x.fifo ? null : P.reads.get(x.sock); if (r) await within(r.landed); }
    if (P && !reads) P.reads = null;   // the release's road: no read before listen
    console.log = console.warn = () => { };
    if (countSync) fs.readFileSync = function (f, ...a) { if (typeof f === 'string' && f.startsWith(sc.BUF)) sync++; return rfs.call(this, f, ...a); };
    sc.api.restoreSessions();
  } finally { fs.readFileSync = rfs; console.log = l0; console.warn = w0; process.env.PATH = p0; }
  return { P, sync };
};
// a FIFO's only writer (a worker): it opens once a reader waits in it (O_WRONLY|O_NONBLOCK succeeds only then), holds D ms, writes,
// closes, rests 100 ms (a reader's end-of-file read must never meet a second writer); it posts how many it served. `held` (r18302): it
// writes nothing until the scene says «go», so a read is still out at the cap because nobody answered it, never because D is the longer time
const FIFO_SERVER = "const { workerData, parentPort } = require('worker_threads'); const fs = require('fs'); let busy = false, rest = 0, served = 0, go = !workerData.held, told = null;"
    + " const t = setInterval(() => { if (busy || Date.now() < rest) return; let fd; try { fd = fs.openSync(workerData.file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; }"
    + " busy = true; const answer = () => setTimeout(() => { try { fs.writeSync(fd, workerData.text); } catch { } try { fs.closeSync(fd); } catch { } busy = false; rest = Date.now() + 100; served++; parentPort.postMessage(served); }, workerData.D); if (go) answer(); else told = answer; }, 5);"
    + " parentPort.on('message', (m) => { if (m === 'go') { go = true; if (told) { told(); told = null; } } if (m === 'stop') { clearInterval(t); parentPort.close(); } });";
/** a scene's FIFO at its end: every reader still waiting in it is answered (`text`), then a regular file holding `text` takes its place */
const settleFifo = async (file, text) => {
  for (let i = 0; i < 50; i++) {
    let fd = null;
    try { fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { break; }   // ENXIO: nobody waits in it
    try { fs.writeSync(fd, text); } catch { } try { fs.closeSync(fd); } catch { }
    await sleep(120);
  }
  try { fs.unlinkSync(file); } catch { }
  try { fs.writeFileSync(file, text); } catch { }
};
/** a leg under a SHORT cap (200 ms, the pass closing 50 ms past it, B-6bb9), put back at its end; it is handed `restoreCapped`: the restore of a scene of ONE
 *  survivor whose read no writer serves before it returns — out at ANY cap, so its cap is 100 ms (the time) */
const shortCap = async (leg) => {
  const cap0 = process.env.VIBESPACE_PROBE_CAP_MS, more0 = process.env.VIBESPACE_PROBE_MORE_MS;
  process.env.VIBESPACE_PROBE_CAP_MS = '200'; process.env.VIBESPACE_PROBE_MORE_MS = '50';   // B-6bb9: the pass closes 50 ms past its cap
  const restoreCapped = async (sc) => { const c = process.env.VIBESPACE_PROBE_CAP_MS; process.env.VIBESPACE_PROBE_CAP_MS = '100'; try { return await restore(sc); } finally { process.env.VIBESPACE_PROBE_CAP_MS = c; } };
  try { await leg(restoreCapped);
  } finally { for (const [k, v] of [['VIBESPACE_PROBE_CAP_MS', cap0], ['VIBESPACE_PROBE_MORE_MS', more0]]) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
};

export { require, REPO, M, DIR, BR_REL, BR_SRC, WP, OPS, NP, quiet, within, cpuWaitMs, sleep, until, sceneOf, restore, FIFO_SERVER, settleFifo, shortCap };
