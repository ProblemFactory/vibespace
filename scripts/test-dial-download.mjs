#!/usr/bin/env node
// test-dial-download — B-a1c5 (主开发 r11053, a hotfix): A PAIRED MACHINE's DOWNLOAD, its three doors (a file's download, every
// preview, a folder's zip) — L1 a cut transfer is never a whole file; L2 the hub holds at most one window of it; L3 a reply that has
// closed holds nothing; L4 the bound is by silence, never a clock from the start; L5 the browser's pause is not the machine's
// silence (a second bound of its own, said once in the journal); L6 every other caller of the client's stream op keeps today's form
// (a census of the callers); L7 every place a file's or a machine's bytes are ended into a reply (a census of the sibling roads).
// Driven through the REAL src/remote-fs.js and the REAL src/agentd/client.js over a STAND-IN LINK: the machine is a scripted sender
// that sends only while its 256 KiB window is open (as the agent pauses its child's output) and the link routes each piece as
// client.js connect() does (credited at once unless the session credits itself); the reply is a REAL http reply read by a real
// client. Each leg has its red: a copy of the product with ONE named edit (scripts/mutant-copy.mjs). The bounds are shortened by
// the instance's _dialBounds seam (400 ms of silence, 1.5 s untaken), never a real wait of minutes. A leg that counts what the hub
// HOLDS has no system socket under its reply (inMemory: how much such a socket takes is the machine's own). The real agent, a file larger
// than several windows through the real door: scripts/test-dial-download-real.mjs (heavy).
// r10878 (3) (主开发 r11240, r11443): ONLY THE ZIP HANDS AN END — asked at the reply's close and at the client's bounds, its answer said
// once in the journal; N1 «not found» only where the program found nothing; N3 the Windows road's drain bounded by the taker's clock;
// N4 one drain wait at a time, its listeners taken off together; the zip command law run with a REAL zip on both roads.
// Run: node scripts/test-dial-download.mjs
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { Duplex, PassThrough } from 'node:stream';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const unformed = [];   // r11638 Z6: a leg whose scene cannot form here (no zip on the runner) is said BY NAME and counted, never a pass
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const has = (c) => require('node:child_process').spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const ZIP = has('zip');
const MUT = mutantCopies('dial-download', REPO);
const root = scratch('dial-download');
fs.mkdirSync(root, { recursive: true });
const RFS = 'src/remote-fs.js', CLI = 'src/agentd/client.js';
const rfsText = fs.readFileSync(path.join(REPO, RFS), 'utf8');
const cliText = fs.readFileSync(path.join(REPO, CLI), 'utf8');
const REAL = { RemoteFs: require(path.join(REPO, RFS)).RemoteFs, DeviceManager: require(path.join(REPO, CLI)).DeviceManager };
const WINDOW = 262144, PIECE = 65536;
const BOUNDS = { silenceMs: 400, takerMs: 1500 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// ── the red copies: ONE named edit each ──
const rfsCopy = (from, to, tag) => MUT.load(RFS, anchored(rfsText, from, to, tag), tag).RemoteFs;
const cliCopy = (edits, tag) => { let t = cliText; for (const [from, to] of edits) t = anchored(t, from, to, tag); return MUT.load(CLI, t, tag).DeviceManager; };
const RED_L1 = rfsCopy('if (!clean && wrote) {', 'if (false) {', 'L1-clean-end');
const N1_LINE = "if (!clean && !wrote && !res.headersSent) { unname(); return notFoundOnFail && foundNone ? res.status(404).end() : res.status(502).json({ error: r.error || (r.truncated ? 'the transfer was cut short before its first byte' : `the program ended with ${r.code}`) }); }";
const RED_EMPTY = rfsCopy(N1_LINE, 'if (r.code !== 0 && !wrote && notFoundOnFail && !res.headersSent) { unname(); return res.status(404).end(); }', 'b-named-empty');
const RED_L2 = rfsCopy('{ paced: { take, ...(this._dialBounds || DIAL_BOUNDS) }, by: this._actBy,', '{ onData: (b) => { take(b); }, by: this._actBy,', 'L2-unpaced');
const RED_L3 = rfsCopy('if (gone || res.destroyed) return true;', 'if (false) return true;', 'L3-writes-after-close');
const RED_L4 = cliCopy([['const deadline = paced ? null : setTimeout(', 'const deadline = setTimeout('], ['async _streamOp(req, { onData, timeoutMs = 120000,', 'async _streamOp(req, { onData, timeoutMs = 1000,']], 'L4-clock-from-start');
const RED_L5A = cliCopy([['clock = held === 0\n', 'clock = true\n']], 'L5-pause-is-silence');
const RED_L5B = cliCopy([['untaken: true }), paced.takerMs)', 'untaken: true }), 1e9)']], 'L5-no-taker-bound');
// r11122 T2: the tail's stall ARMED while the hub holds (the line that keeps it off, cut)
const RED_T2 = cliCopy([["      if (paced && held > 0) { clearTimeout(stall); return; }   // B-a1c5: the tail waits on the hub's own credit, not the machine\n", '']], 'T2-stall-armed-while-held');
// r11122 T4: the ssh road's end before the cure (clean after a byte, whatever the child said) — on the train form the joined block
// (r10638's zip law with B-a1c5 L1 for every transfer) cut whole
const RED_T4 = rfsCopy("      if (wrote && code !== 0) {   // r10638 / B-a1c5 L1: after its first byte, by the program's own law — for EVERY transfer\n        if (zip && code === 18 && !signal) { res.end(); if (typeof zip.notice === 'function') { try { zip.notice(zip.base, said.leftOut()); } catch { } } return; }   // a zip's FINISHED archive with files left out: delivered, the person told\n        try { res.destroy(); } catch { }   // a link that dropped (ssh's own 255), a signal, a cat that failed, any other end: a cut\n        return;\n      }\n", '', 'T4-ssh-clean-end');

// r10878 (3) N1: the release's line — «not found» for ANY end before the first byte (a lost link, silence, a short count)
const RED_N1 = rfsCopy(N1_LINE, 'if (!clean && !wrote && !res.headersSent) { unname(); return notFoundOnFail ? res.status(404).end() : res.status(502).json({ error: r.error || `the program ended with ${r.code}` }); }', 'N1-any-end-not-found');
// r10878 (3) P1: the reply's close asks no end (the release: the program ran on after the person left)
const RED_ZIPEND = rfsCopy("res.once('close', () => { gone = true; if (ac && !streamDone) ac.abort(); });", "res.once('close', () => { gone = true; });", 'P1-no-end-at-close');
// r10878 (3) P2: every door hands an end (a file's cat ended too)
const RED_ONLYZIP = rfsCopy('const ac = zip ? new AbortController() : null;', 'const ac = new AbortController();', 'P2-every-door-ends');
// r10878 (3) N4: the drain wait's close listener left behind (the Windows road's release form: «res.once('close')» at every wait, never taken off)
const RED_N4 = rfsCopy("const end = (why) => { res.off('drain', onDrain); res.off('close', onClose); if (t) clearTimeout(t); ok(why); };", "const end = (why) => { res.off('drain', onDrain); if (t) clearTimeout(t); ok(why); };", 'N4-close-left');
// r10878 (3) N3: the Windows road's drain with no bound (the release: a reply that takes nothing holds the download for good)
const RED_N3 = rfsCopy("if ((await drainOf(res, takerMs)) === 'bound')", "if ((await drainOf(res)) === 'bound')", 'N3-no-taker-bound');
// r10878 (3) (a): the folder's name handed to zip without «./» (read as an option when it leads with a dash) — each road
const RED_ZLAW_DIAL = rfsCopy("['-c', `cd ${shq(parent)} && exec zip -r -nw - ${shq('./' + base)}`]", "['-c', `cd ${shq(parent)} && exec zip -r -nw - ${shq(base)}`]", 'zip-law-dial');
const RED_ZLAW_SSH = rfsCopy('cd "$p" && exec zip -r -nw - "./$b"', 'cd "$p" && exec zip -r -nw - "$b"', 'zip-law-ssh');   // the ssh line is the builder's form (B-3972 (ii-a))
// r11638 Z7: the folder's name expanded as a wildcard by zip itself (no -nw) — a folder named «*» would take its siblings
const RED_NW_DIAL = rfsCopy("['-c', `cd ${shq(parent)} && exec zip -r -nw - ${shq('./' + base)}`]", "['-c', `cd ${shq(parent)} && exec zip -r - ${shq('./' + base)}`]", 'zip-no-nw-dial');
// r11638 Z2: a file system's root taken as one archive (the refusal cut)
const RED_ROOT_RFS = rfsCopy("if (!base || base === '.' || base === '..') {", 'if (false) {', 'zip-root-taken');
// r11638 Z7: the taker's bound asks no end (the client's bound settles only)
const RED_TAKER_END = cliCopy([['    const atBound = (extra) => { if (signal && !endAsked) { endWanted = true; if (acked) endIt(); } settle(extra); };', '    const atBound = (extra) => settle(extra);']], 'Z7-taker-bound-asks-nothing');

// ── the stand-in link and machine ──
// steps: each an async ({ send, exit, lose, st }) → … ; the machine sends only while its window is open
function standIn(DM, steps, { caps = [] } = {}) {
  const dm = new DM({ dataDir: root, bundlePath: path.join(root, 'no-bundle.js'), version: '0', log: () => { } });
  const conn = { nextId: 1, nextChan: 1, pending: new Map(), sessions: new Map(), info: { capabilities: caps, platform: 'linux', posixShells: ['sh'], daemonVersion: '0' } };
  const st = { sent: 0, credited: 0, maxHeld: 0, bytes: [], ran: null, asked: [], endAsked: [], stop: false };
  let win = WINDOW, wake = null;
  const deliver = (chan, buf) => {   // the link's router, as src/agentd/client.js connect() writes it (mux.onData)
    const s = conn.sessions.get(chan);
    s?.onData?.(buf);
    if (!s?.manualCredit) conn.mux.credit(chan, buf.length);
  };
  conn.mux = {
    control: (m) => setImmediate(() => {
      const r = conn.pending.get(m.id);
      if (r) conn.pending.delete(m.id);
      if (m.op === 'run-stream') { st.asked.push({ cmd: m.cmd, args: m.args }); r?.({ id: m.id }); st.ran = run(m.chan); return; }
      if (m.op === 'run-stream-end') {   // r10878 (3): the agent's end — its program ended by the signal, its exit said with what it sent
        st.endAsked.push(m.chan); st.stop = true; r?.({ id: m.id, ended: true });
        if (wake) { const w = wake; wake = null; w(); }
        setImmediate(() => conn.sessions.get(m.chan)?.onExitMsg?.({ code: 143, signal: 'SIGTERM', error: 'the program was ended by SIGTERM', sent: st.sent }));
        return;
      }
      r?.({ id: m.id, ok: true });
    }),
    data: () => true, closeChan: () => { },
    credit: (chan, n) => { st.credited += n; win += n; if (wake) { const w = wake; wake = null; w(); } },
  };
  dm.connect = async () => conn; dm._conn = conn;
  const send = async (chan, n, { gapMs = 0, piece = PIECE } = {}) => {
    for (let left = n; left > 0 && !st.stop;) {
      while (win <= 0 && !st.stop) await new Promise((r) => { wake = r; });
      if (st.stop) break;
      const k = Math.min(piece, left, win), b = crypto.randomBytes(k);
      st.bytes.push(b); win -= k; st.sent += k; left -= k;
      st.maxHeld = Math.max(st.maxHeld, st.sent - st.credited);
      deliver(chan, b);
      await (gapMs ? sleep(gapMs) : new Promise((r) => setImmediate(r)));
    }
  };
  async function run(chan) {
    const ctl = {
      st, send: (n, o) => send(chan, n, o), blocked: () => win <= 0,
      exit: (m = {}) => conn.sessions.get(chan)?.onExitMsg?.({ code: 0, sent: st.sent, ...(typeof m === 'function' ? m(st) : m) }),
      lose: () => conn.sessions.get(chan)?.onClose?.(),
    };
    for (const step of steps) { if (st.stop) break; await step(ctl); }
  }
  return { dm, conn, st };
}
const SEND = (n, o) => (c) => c.send(n, o);
const EXIT = (m) => (c) => c.exit(m);
const LOSE = () => (c) => c.lose();
const HANG = () => () => new Promise(() => { });
// r11122 T2: the exit TOLD while bytes are still owed — once the machine's window is full (the hub holding them: a fact), then the rest sent
const OWED = (n) => async (c) => { const p = c.send(n); while (!c.blocked()) { if (c.st.sent >= n) break; await new Promise((r) => setImmediate(r)); } c.exit({ sent: n }); await p; };

// EACH SCENE's SERVER ANSWERS ONLY ITS OWN REQUEST (2026-12-22: on a loaded runner one scene read 4 MiB sent and an end asked of a
// SECOND program — a second request had come to its port, whose is not known, and the scene counted it as its own): the path is made
// for the scene, any other is refused before a byte of the scene runs, counted, and told at the end by its path and its caller's own name
const ownPath = () => `/${crypto.randomBytes(12).toString('hex')}`;
const strangers = [], STRANGE = '/a-stranger';   // STRANGE: the leg's own second caller asks this path
function isOwn(req, res, mine, { open = false, seen = null } = {}) {
  if (open || req.url === mine) return true;   // open: the red leg's server, which answers everybody (this suite's form until then)
  if (seen) seen.strangers++;
  strangers.push(`${/^\//.test(req.url) ? req.url.split('?')[0].slice(0, 40) : 'no path of its own'} («${String(req.headers['user-agent'] || 'no name').slice(0, 40)}»)`);
  res.statusCode = 404; res.end();
  return false;
}
// A REPLY WITH NO SYSTEM SOCKET UNDER IT (主开发 r17586): the two ends of a connection in this process's own memory, given to the real http
// server as its connection and to the real client as its own. What a system socket takes is the machine's own, and the hub holds the rest:
// 12-25, from one hour on, the red copy's hub held 16 or 17 pieces on one test machine, at every load, where it had held 140 and more, and
// ③ was red there and nowhere else (that its sockets took the others fits the counts; its settings were not read). Here a write is taken
// once the OTHER end asks for more, so all that its reader has not taken stays counted on the hub's side.
const MARK = 16384;   // each end's mark, on every machine
class End extends Duplex {
  constructor() { super({ readableHighWaterMark: MARK, writableHighWaterMark: MARK }); this.other = null; this.owed = null; }
  _read() { const taken = this.owed; this.owed = null; taken?.(); }
  _write(b, enc, taken) { if (!b.length || this.other.destroyed) { process.nextTick(taken); return; } this.other.owed = taken; this.other.push(b); }
  _final(done) { if (!this.other.destroyed) this.other.push(null); done(); }
  _destroy(e, done) { done(e); setImmediate(() => this.other.destroy()); }   // an end that is gone ends the other, as a cut connection does
}
const connection = () => { const hub = new End(), reader = new End(); hub.other = reader; reader.other = hub; return { hub, reader }; };
// ③'s TWO READERS BEGIN AT ONE FACT, never at a time: the copy's hub holds over four bounds, or its machine has sent all; AND the product's
// machine stands, its window shut, or its hub holds as much as that (a product that credits on arrival), or it has sent all. One outer
// limit, which says by name what did not come
const ALL = 16 * 1048576, HELD = WINDOW + MARK + 1024;   // HELD: what a hub may hold: the window, the reply's mark, the chunk frames (a few bytes a piece)
function oneBegin(limitMs) {
  const came = new Set(), names = { product: 'its machine never stood', copy: `its hub never held over ${4 * HELD} bytes and not all ${ALL} were sent` };
  let go; const begun = new Promise((r) => { go = r; }), limit = setTimeout(() => go(), limitMs);
  const much = (seen, st) => seen.maxOut > 4 * HELD || st.sent >= ALL, stands = (seen, st) => st.sent - st.credited >= WINDOW;
  const watch = (who, fact) => (seen, st) => { if (!fact(seen, st)) return; came.add(who); if (came.size === 2) { clearTimeout(limit); go(); } };
  return { begun, product: watch('product', (...a) => stands(...a) || much(...a)), copy: watch('copy', much), missing: () => Object.keys(names).filter((k) => !came.has(k)).map((k) => `the ${k}: ${names[k]}`) };
}
// ── one door, one transfer: a real http server, the REAL RemoteFs over the stand-in, a real client ──
async function transfer({ RemoteFs = REAL.RemoteFs, DM = REAL.DeviceManager, door = 'download', steps, pauseMs = 0, abortAfter = 0, waitMs = 6000, machine = 'm1', bounds = BOUNDS, caps = [], zipPath = '/home/u/folder', stranger = false, open = false, inMemory = false, begin = null, watch = null }) {
  const m = standIn(DM, steps, { caps });
  const hosts = { get: (id) => ({ id, name: `the name of ${id}`, transport: 'dial' }), deviceBounded: async () => m.dm, dataPlaneOn: () => false };   // B-ae8c: the journal names a machine by its id (machine), never its name
  const rfs = new RemoteFs(hosts);
  rfs._dialBounds = bounds;
  const seen = { maxOut: 0, writesAfterClose: 0, closed: false, reply: null, strangers: 0, system: null, atBegin: null };
  const mine = ownPath();
  const server = http.createServer((req, res) => {
    if (!isOwn(req, res, mine, { open, seen })) return;
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
    seen.reply = res; seen.system = res.socket instanceof net.Socket;
    res.once('close', () => { seen.closed = true; });
    res.on('error', () => { });   // a red copy's write into a closed reply is counted, never an uncaught error
    const w = res.write.bind(res);
    res.write = (...a) => { if (seen.closed) seen.writesAfterClose++; const r = w(...a); seen.maxOut = Math.max(seen.maxOut, res.writableLength); watch?.(seen, m.st); return r; };
    if (door === 'zip') rfs.downloadZipTo(machine, zipPath, res);
    else rfs.downloadTo(machine, '/home/u/f.bin', res, door === 'download' ? { attachment: true } : {});
  });
  const pair = inMemory ? connection() : null;
  if (pair) server.emit('connection', pair.hub); else await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const got = await new Promise((resolve) => {
    let settled = false; const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    const timer = setTimeout(() => done({ status: 0, body: Buffer.alloc(0), complete: null, timedOut: true }), waitMs);
    const req = http.get({ host: '127.0.0.1', path: mine, ...(pair ? { createConnection: () => pair.reader } : { port: server.address().port }) }, (res) => {
      const chunks = []; let n = 0;
      if (stranger) res.once('data', () => { http.get({ host: '127.0.0.1', port: server.address().port, path: STRANGE }, (r) => { r.on('error', () => { }); r.resume(); }).on('error', () => { }); });   // the leg's own second caller
      if (pauseMs) { res.pause(); setTimeout(() => res.resume(), pauseMs); }
      if (begin) { res.pause(); begin.then(() => { seen.atBegin = { sent: m.st.sent, owed: m.st.sent - m.st.credited }; res.resume(); }); }   // it takes nothing until that fact
      res.on('data', (b) => { chunks.push(b); n += b.length; if (abortAfter && n >= abortAfter) req.destroy(); });
      res.on('error', () => { });
      res.on('close', () => { clearTimeout(timer); done({ status: res.statusCode, body: Buffer.concat(chunks), complete: res.complete }); });
    });
    req.on('error', () => { clearTimeout(timer); done({ status: 0, body: Buffer.alloc(0), complete: false }); });
  });
  if (abortAfter) await sleep(BOUNDS.silenceMs * 2);   // L3: what still arrives after the leave
  if (pair) pair.hub.destroy(); else { server.close(); server.closeAllConnections?.(); }
  return { ...got, m, seen, whole: got.body.length === m.st.sent && sha(got.body) === sha(Buffer.concat(m.st.bytes)) };
}

// r10878 (3) N4 / N3: a reply stood in by an emitter that answers every write «full» — its drain at the next turn (N4), or never (N3);
// the listeners on it counted at every write
function fakeReply({ drains = true } = {}) {
  const r = new EventEmitter(); r.setMaxListeners(0);
  Object.assign(r, { headersSent: false, destroyed: false, writes: 0, maxClose: 0, maxDrain: 0, ended: false, statusCode: 200,
    setHeader() { }, removeHeader() { }, status(c) { r.statusCode = c; return r; }, json() { r.headersSent = true; r.ended = true; return r; },
    write() { r.headersSent = true; r.writes++; r.maxClose = Math.max(r.maxClose, r.listenerCount('close')); r.maxDrain = Math.max(r.maxDrain, r.listenerCount('drain')); if (drains) setImmediate(() => r.emit('drain')); return false; },
    end() { r.ended = true; r.headersSent = true; },
    destroy() { if (r.destroyed) return; r.destroyed = true; setImmediate(() => r.emit('close')); } });
  return r;
}
// N4: 4 MiB into a reply that is full at every write (a wait at every piece) — the paired machine's road, and the Windows road (its
// read-range answering 64 KiB a read, as an agent may answer less than asked)
async function n4Run(RemoteFs, road = 'dial') {
  const res = fakeReply();
  if (road === 'win') {
    const rfs = new RemoteFs({ get: (id) => ({ id, name: 'w-n4', transport: 'dial' }), dataPlaneOn: () => false });
    rfs._dialBounds = BOUNDS;
    const dm = { fsStat: async () => ({ stat: { size: 4 * 1048576, isDir: false } }), fsReadRange: async (p, pos, len) => ({ data: Buffer.alloc(Math.min(len, PIECE)), counted: true }) };
    await rfs._winStreamTo(dm, '/f.bin', res, { hostId: 'w-n4' });
    return { res };
  }
  const m = standIn(REAL.DeviceManager, [SEND(4 * 1048576), EXIT({ code: 0 })]);
  const rfs = new RemoteFs({ get: (id) => ({ id, name: 'm-n4', transport: 'dial' }), deviceBounded: async () => m.dm, dataPlaneOn: () => false });
  rfs._dialBounds = BOUNDS;
  await rfs._devStreamTo('m1', 'cat', ['/home/u/f.bin'], res, { notFoundOnFail: true });
  return { res, m };
}
// N3: a Windows machine's 12 MiB file into a reply that never drains — its taker's bound 0.5 s, judged at 2.5 s (5×)
async function n3Run(RemoteFs) {
  const rfs = new RemoteFs({ get: (id) => ({ id, name: 'w-past', transport: 'dial' }), dataPlaneOn: () => false });
  rfs._dialBounds = { silenceMs: 400, takerMs: 500 };
  const dm = { fsStat: async () => ({ stat: { size: 12 * 1048576, isDir: false } }), fsReadRange: async (p, pos, len) => ({ data: Buffer.alloc(len), counted: true }) };
  const res = fakeReply({ drains: false });
  const out = await Promise.race([rfs._winStreamTo(dm, '/f.bin', res, { hostId: 'w-past' }).then(() => 'returned'), sleep(2500).then(() => 'still held')]);
  return { out, res };
}
/** a zip's entry names, read from its central directory (no unzip needed) → [names] | null (no archive). The end record's count and
 *  offset first; where they do not lead to the directory (a zip64 end), every central header found in the archive's bytes */
function zipNames(b) {
  if (!b || b.length < 22 || b.subarray(0, 2).toString() !== 'PK') return null;
  const at = (q) => (q + 46 <= b.length && b.readUInt32LE(q) === 0x02014b50 ? b.readUInt16LE(q + 28) : -1);
  const nameAt = (q) => b.subarray(q + 46, q + 46 + b.readUInt16LE(q + 28)).toString('utf8');
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e >= 0) {
    const names = [], count = b.readUInt16LE(e + 10); let q = b.readUInt32LE(e + 16);
    for (let i = 0; i < count && at(q) >= 0; i++) { names.push(nameAt(q)); q += 46 + b.readUInt16LE(q + 28) + b.readUInt16LE(q + 30) + b.readUInt16LE(q + 32); }
    if (count > 0 && names.length === count) return names;
  }
  const found = [];
  for (let q = b.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])); q >= 0; q = b.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), q + 4)) if (at(q) >= 0) found.push(nameAt(q));
  return found.length ? found : null;
}
// (a): a folder whose name leads with a dash and holds a space and a quote
const ZROOT = path.join(root, 'zip-law'), ZNAME = "-x a'b";
// r11638 Z7: THE NAMES THE ROUND LISTED — a newline, a dollar, a backquote, a name ending in a backslash, a name of dots, and a
// folder whose name is a wildcard with a sibling beside it — each folder under its own parent (its archive must hold it alone)
const ODD = ['a\nb', '$x', 'a`b', 'a\\', '...', '*'];
const ODD_ROOT = path.join(root, 'zip-odd');
ODD.forEach((n, i) => { const d = path.join(ODD_ROOT, String(i), n); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'inner.txt'), 'the law\n'); fs.mkdirSync(path.join(ODD_ROOT, String(i), 'sib'), { recursive: true }); fs.writeFileSync(path.join(ODD_ROOT, String(i), 'sib', 'inner.txt'), 'a sibling\n'); });
fs.mkdirSync(path.join(ZROOT, ZNAME), { recursive: true }); fs.writeFileSync(path.join(ZROOT, ZNAME, 'inner.txt'), 'the law\n');

const DOORS = ['download', 'raw', 'zip'];
const CUTS = {
  'the link lost': [SEND(3 * PIECE), LOSE()],
  'a short count': [SEND(3 * PIECE), EXIT((st) => ({ sent: st.sent + 4096 }))],
  'the silence bound': [SEND(3 * PIECE), HANG()],
  'a program that fails after bytes': [SEND(3 * PIECE), EXIT({ code: 1 })],
};

// ALL THE TRANSFERS AT ONCE (each its own server, link and machine), judged below in order — the journal heard for the whole run
const said = [], warnWas = console.warn;
console.warn = (...a) => { said.push(a.join(' ')); };
const STEPS16 = [SEND(ALL), EXIT({ code: 0 })], STEPS2 = [SEND(2 * 1048576), EXIT({ code: 0 })];
// r11122 T3: EACH LEG's BOUNDS IN A RATIO A LOADED RUNNER CANNOT FLIP (every pair ≥ 4×): the moving leg a piece every 50 ms against 2 s of
// silence (40×), its ~3 s run against the red copy's 1 s clock (3×); the paused leg 1.25 s against 0.25 s of silence (5×) and 5 s of taker
// (4×); the past leg 2.5 s against 0.5 s of taker (5×); the owed leg (T2) 1.5 s against 0.3 s of silence (5×) and 8 s of taker (5.3×)
const MOVING = [SEND(60 * 16384, { gapMs: 50, piece: 16384 }), EXIT({ code: 0 })];
const B_MOVE = { silenceMs: 2000, takerMs: 30000 }, B_PAUSE = { silenceMs: 250, takerMs: 5000 }, B_PAST = { silenceMs: 250, takerMs: 500 }, B_OWED = { silenceMs: 300, takerMs: 8000 }, B_SLOW = { silenceMs: 400, takerMs: 30000 };
const BEGIN = oneBegin(15000);   // ③'s two readers
const L1ROWS = [];
for (const door of DOORS) for (const [cut, steps] of Object.entries(CUTS)) L1ROWS.push({ door, cut, steps });
const RUN = {
  l1: Promise.all(L1ROWS.map(async (x) => ({ ...x, now: await transfer({ door: x.door, steps: x.steps }), red: await transfer({ RemoteFs: RED_L1, door: x.door, steps: x.steps }) }))),
  zip18: transfer({ door: 'zip', steps: [SEND(3 * PIECE), EXIT({ code: 18 })] }),
  cat18: transfer({ door: 'download', steps: [SEND(3 * PIECE), EXIT({ code: 18 })] }),
  clean: transfer({ door: 'download', steps: [SEND(3 * PIECE + 17), EXIT({ code: 0 })] }),
  none: transfer({ door: 'download', steps: [EXIT({ code: 1 })] }),
  emptyShort: transfer({ door: 'download', steps: [EXIT({ sent: 4096 })] }), emptyShortRed: transfer({ RemoteFs: RED_EMPTY, door: 'download', steps: [EXIT({ sent: 4096 })] }),
  moving: transfer({ steps: MOVING, bounds: B_MOVE }), movingRed: transfer({ DM: RED_L4, steps: MOVING, bounds: B_MOVE }),
  slow: transfer({ steps: STEPS16, inMemory: true, begin: BEGIN.begun, watch: BEGIN.product, waitMs: 20000, bounds: B_SLOW }), slowRed: transfer({ RemoteFs: RED_L2, steps: STEPS16, inMemory: true, begin: BEGIN.begun, watch: BEGIN.copy, waitMs: 20000, bounds: B_SLOW }),
  left: transfer({ steps: STEPS2, abortAfter: 2 * PIECE }), leftRed: transfer({ RemoteFs: RED_L3, steps: STEPS2, abortAfter: 2 * PIECE }),
  paused: transfer({ inMemory: true, steps: STEPS16, pauseMs: 1250, waitMs: 20000, bounds: B_PAUSE }), pausedRed: transfer({ DM: RED_L5A, inMemory: true, steps: STEPS16, pauseMs: 1250, waitMs: 20000, bounds: B_PAUSE }),
  past: transfer({ inMemory: true, steps: STEPS16, pauseMs: 2500, waitMs: 20000, machine: 'm-past', bounds: B_PAST }), pastRed: transfer({ DM: RED_L5B, inMemory: true, steps: STEPS16, pauseMs: 2500, waitMs: 20000, bounds: B_PAST }),
  // r11122 T2: the exit told with 16 MiB still owed while the reader is paused 1.5 s — RED: the stall armed while the hub holds
  owed: transfer({ inMemory: true, steps: [OWED(ALL)], pauseMs: 1500, waitMs: 20000, bounds: B_OWED }), owedRed: transfer({ DM: RED_T2, inMemory: true, steps: [OWED(ALL)], pauseMs: 1500, waitMs: 20000, bounds: B_OWED }),
  // r11122 T5: an exit with NO count (an agent older than the count), every byte sent, the reader paused: what the paced form does today
  noCount: transfer({ inMemory: true, steps: [SEND(3 * PIECE), EXIT({ sent: undefined })], pauseMs: 600, waitMs: 20000, bounds: B_PAUSE }),
  // r10878 (3) N1: the link lost before the first byte — RED: the release's line (any such end «not found»)
  lostFirst: transfer({ door: 'download', steps: [LOSE()] }), lostFirstRed: transfer({ RemoteFs: RED_N1, door: 'download', steps: [LOSE()] }),
  // r10878 (3) P1 / P2: the person leaves a zip — its end asked at the reply's close; a file's download hands none; an older agent is
  // never asked; the client's own bound asks it; a zip that ended asks nothing
  zipEnd: transfer({ door: 'zip', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-zipend' }),
  zipEndRed: transfer({ RemoteFs: RED_ZIPEND, door: 'zip', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-zipend-red' }),
  // the scene the runner read red, with a second caller of the leg's own: refused; and on a server that answers everybody
  strange: transfer({ RemoteFs: RED_ZIPEND, door: 'zip', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-strange', stranger: true }),
  strangeOpen: transfer({ RemoteFs: RED_ZIPEND, door: 'zip', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-strange-open', stranger: true, open: true }),
  dlNoEnd: transfer({ door: 'download', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-dl' }),
  dlNoEndRed: transfer({ RemoteFs: RED_ONLYZIP, door: 'download', caps: ['run-stream-end'], steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-dl-red' }),
  zipOld: transfer({ door: 'zip', steps: STEPS2, abortAfter: 2 * PIECE, machine: 'm-zipold' }),
  zipSilent: transfer({ door: 'zip', caps: ['run-stream-end'], steps: [SEND(3 * PIECE), HANG()], machine: 'm-zipsilent' }),
  zipClean: transfer({ door: 'zip', caps: ['run-stream-end'], steps: [SEND(3 * PIECE + 9), EXIT({ code: 0 })], machine: 'm-zipclean' }),
  // r10878 (3) N4 / N3 (each with its red copy)
  n4: n4Run(REAL.RemoteFs), n4Red: n4Run(RED_N4), n4Win: n4Run(REAL.RemoteFs, 'win'), n4WinRed: n4Run(RED_N4, 'win'),
  n3: n3Run(REAL.RemoteFs), n3Red: n3Run(RED_N3),
  // r10878 (3) (a): the paired machine's zip command for that folder (run below with a real zip)
  zipLaw: transfer({ door: 'zip', zipPath: path.join(ZROOT, ZNAME), steps: [EXIT({ code: 0 })] }),
  // r11638 Z7: the taker's bound asks the end (a reader paused 2.5 s against a 0.5 s taker bound) — RED: a client whose bound settles only
  zipPast: transfer({ inMemory: true, door: 'zip', caps: ['run-stream-end'], steps: STEPS16, pauseMs: 2500, waitMs: 20000, bounds: B_PAST, machine: 'm-zippast' }),
  zipPastRed: transfer({ DM: RED_TAKER_END, inMemory: true, door: 'zip', caps: ['run-stream-end'], steps: STEPS16, pauseMs: 2500, waitMs: 20000, bounds: B_PAST, machine: 'm-zippast-red' }),
  // r11638 Z2: a file system's root and a path ending in «..» — refused, nothing asked of the machine; RED: the refusal cut
  rootDial: transfer({ door: 'zip', zipPath: '/', steps: [EXIT({ code: 0 })] }),
  rootDotDot: transfer({ door: 'zip', zipPath: '/home/u/..', steps: [EXIT({ code: 0 })] }),
  rootDialRed: transfer({ RemoteFs: RED_ROOT_RFS, door: 'zip', zipPath: '/', steps: [EXIT({ code: 0 })] }),
  // r11638 Z7: the device road's command for each odd name (run below with a real zip); RED: zip expands the name as a wildcard
  oddDial: Promise.all(ODD.map((n, i) => transfer({ door: 'zip', zipPath: path.join(ODD_ROOT, String(i), n), steps: [EXIT({ code: 0 })] }))),
  oddDialRed: Promise.all(ODD.map((n, i) => transfer({ RemoteFs: RED_NW_DIAL, door: 'zip', zipPath: path.join(ODD_ROOT, String(i), n), steps: [EXIT({ code: 0 })] }))),
  zipLawRed: transfer({ RemoteFs: RED_ZLAW_DIAL, door: 'zip', zipPath: path.join(ZROOT, ZNAME), steps: [EXIT({ code: 0 })] }),
};
let R;
try { R = Object.fromEntries(await Promise.all(Object.entries(RUN).map(async ([k, p]) => [k, await p]))); }
finally { console.warn = warnWas; }

console.log('① L1 — A CUT TRANSFER IS NEVER A WHOLE FILE, on each of the three doors (RED: the release\'s clean end, a copy)');
for (const x of R.l1) {
  ok(x.now.body.length > 0 && x.now.complete === false, `${x.door}: ${x.cut} after ${x.now.body.length} bytes — the reply DESTROYED (the body is not complete)`, { got: x.now.body.length, complete: x.now.complete, status: x.now.status });
  ok(x.red.complete === true, `RED ${x.door}, ${x.cut}: the release's rule ends it CLEAN (a short file saved as whole)`, { complete: x.red.complete });
}
ok(R.zip18.complete === true && R.zip18.whole, 'zip: its 18 (a FINISHED archive, unreadable files skipped: the program\'s own law) ends clean and whole', { complete: R.zip18.complete, whole: R.zip18.whole });
ok(R.cat18.complete === false, 'a file\'s download: an 18 is no clean end there — destroyed', { complete: R.cat18.complete });
ok(R.clean.complete === true && R.clean.whole, 'the program\'s own clean end, every byte it sent received: ended clean, whole, in order', { complete: R.clean.complete, whole: R.clean.whole });
ok(R.none.status === 404, `before any byte the door answers its refusal as today (404, no name), got ${R.none.status}`);
const errOf = (x) => { try { return JSON.parse(x.body.toString()).error || ''; } catch { return ''; } };
ok(R.emptyShort.status === 502 && !!errOf(R.emptyShort), `r11070 (b) with r10878 (3) N1: exit 0 with a short count and NOTHING received (a tail that never came) is a cut before the first byte — 502 with its words «${errOf(R.emptyShort)}», never «not found», never a named empty file — got ${R.emptyShort.status}`);
ok(R.lostFirst.status === 502 && errOf(R.lostFirst) === 'device link lost' && R.lostFirstRed.status === 404, `N1: the link lost before the first byte says so (502 «${errOf(R.lostFirst)}») — RED (the release's line, a copy): «not found» (${R.lostFirstRed.status})`);
ok(R.emptyShortRed.status === 200 && R.emptyShortRed.complete === true, `RED (b): the release's corner — a named EMPTY file answered 200, ended clean (got ${R.emptyShortRed.status})`);

console.log('② L4 — A TRANSFER THAT MOVES IS NOT CUT, however long (RED: a clock from the start, the old belt at 1 s in a copy)');
ok(R.moving.complete === true && R.moving.whole, 'moving for ~3 s (a piece every 50 ms against 2 s of silence: 40×; three times the red copy\'s old clock): not cut, whole, ended clean', { complete: R.moving.complete, whole: R.moving.whole, got: R.moving.body.length });
ok(R.movingRed.complete === false, 'RED: the clock from the start cuts it at 1 s', { complete: R.movingRed.complete, got: R.movingRed.body.length });

console.log('③ L2 — A SLOW TAKER: THE HUB HOLDS AT MOST ONE WINDOW (counted at every write; RED: today\'s road, credited on arrival)');
{
  const s = R.slow, c = R.slowRed, missing = BEGIN.missing();
  ok(!missing.length && s.seen.system === false && c.seen.system === false, `the scene: neither reply has a system socket under it, and both readers took nothing until the copy's hub held over four bounds (${4 * HELD})${missing.length ? ` — NOT FORMED in 15 s: ${missing.join('; ')}` : ''}`, { missing, system: [s.seen.system, c.seen.system], product: s.seen.atBegin, copy: c.seen.atBegin });
  ok(s.whole && s.complete === true, '16 MiB to that reader, which then reads: whole, in order, ended clean', { whole: s.whole, complete: s.complete });
  ok(s.seen.maxOut <= HELD, `the bytes the hub held for it (handed to the reply, not yet taken) never passed the window + the reply's mark: ${s.seen.maxOut} ≤ ${HELD}`);
  ok(s.m.st.maxHeld === WINDOW && s.seen.atBegin?.owed === WINDOW && s.seen.atBegin.sent < ALL, `the hub REALLY held (r11122 T3), and its machine stood: arrived and not yet credited ${s.m.st.maxHeld}, the window and no more; ${s.seen.atBegin?.sent} of ${ALL} bytes sent as the reader began`, { maxHeld: s.m.st.maxHeld, ...s.seen.atBegin });
  ok(c.seen.maxOut > 4 * HELD, `RED: credited on arrival, by the same measure the hub held ${c.seen.maxOut} bytes (over four times the bound)`, { held: c.seen.maxOut, ...c.seen.atBegin });
}

console.log('④ L3 — A REPLY THAT HAS CLOSED HOLDS NOTHING (RED: a copy that writes after the close)');
ok(R.left.seen.closed && R.left.seen.writesAfterClose === 0, `the person left after ${2 * PIECE} bytes: no write after the close`, { writes: R.left.seen.writesAfterClose });
ok(R.left.m.st.sent === 2 * 1048576 && R.left.m.st.credited === R.left.m.st.sent, `what still arrived was credited and dropped (${R.left.m.st.credited} of ${R.left.m.st.sent}): the program ran to its end`);
ok(R.left.m.conn.sessions.size === 0, 'the stream settled at the program\'s end (the hub keeps no session for it)', { sessions: R.left.m.conn.sessions.size });
ok(R.leftRed.seen.writesAfterClose > 0, `RED: the copy wrote ${R.leftRed.seen.writesAfterClose} time(s) into the closed reply`);

console.log('⑤ L5 — THE BROWSER\'S PAUSE IS NOT THE MACHINE\'S SILENCE; a reply that takes nothing past ITS bound is destroyed, said once');
{
  ok(R.paused.whole && R.paused.complete === true && R.paused.m.st.maxHeld > 0, `a reader paused 1.25 s (5× the 0.25 s silence bound, a quarter of the 5 s taker bound), the hub REALLY holding (${R.paused.m.st.maxHeld} owed to the machine): whole, ended clean — the silence clock did not run`, { whole: R.paused.whole, complete: R.paused.complete, held: R.paused.m.st.maxHeld });
  ok(R.pausedRed.complete === false, 'RED: a copy whose silence clock runs while the hub holds: cut at 0.25 s', { complete: R.pausedRed.complete });
  const lines = said.filter((l) => /^\[remote-fs\] a download from m-past was ended: the reply took nothing for 1 s/.test(l));   // its own machine's id (B-ae8c): the L3 red copy's held reply is ended at its own bound
  ok(R.past.complete === false && R.past.m.st.maxHeld > 0, `a reader that takes nothing for 2.5 s (5× the 0.5 s taker bound), the hub REALLY holding (${R.past.m.st.maxHeld}): the reply destroyed`, { complete: R.past.complete, held: R.past.m.st.maxHeld });
  ok(lines.length === 1, `said ONCE in the journal (the whole run heard): ${lines.length} line(s)`, said);
  ok(R.pastRed.complete === true, 'RED: a copy with no taker bound holds it for good (here: until the reader came back)', { complete: R.pastRed.complete });
}

console.log('⑤b r11122 T2 — THE TAIL\'s STALL IS NOT ARMED WHILE THE HUB HOLDS; T5 — AN EXIT WITH NO COUNT');
ok(R.owed.whole && R.owed.complete === true && R.owed.m.st.maxHeld > 0, `the exit told with bytes still owed while the reader was paused 1.5 s (5× the 0.3 s silence the tail waits at most): not cut; the reader went on — whole, ended clean (${R.owed.body.length} bytes)`, { complete: R.owed.complete, got: R.owed.body.length, sent: R.owed.m.st.sent });
ok(R.owedRed.complete === false, 'RED (the stall armed while the hub holds, a copy): «its tail never came» after 0.3 s — a reader paused near the end would be cut', { complete: R.owedRed.complete, got: R.owedRed.body.length });
ok(R.noCount.complete === true && R.noCount.whole && R.noCount.m.st.maxHeld > PIECE, 'T5 with r10878 (3) N2: an exit with NO count (an agent older than the count), the reader paused: the paced form waits for the hub\'s own credit, then a quiet spell, and ends clean — whole (its tail legs: scripts/test-run-stream-end.mjs ③)', { complete: R.noCount.complete, whole: R.noCount.whole, held: R.noCount.m.st.maxHeld });

console.log('⑤c r11122 T4 — AFTER A BYTE ON THE ssh ROAD: a child that fails is a cut (RED: the release\'s clean end, a copy)');
{
  const { spawn } = require('node:child_process');
  const sshRun = async (RemoteFs, door, script) => {
    const hosts = { get: (id) => ({ id, name: 'ssh1', transport: 'ssh' }), dataPlaneOn: () => false };
    const rfs = new RemoteFs(hosts);
    rfs._spawn = () => spawn('sh', ['-c', script], { stdio: ['ignore', 'pipe', 'pipe'] });   // the far end stood in: its bytes, then its end
    const mine = ownPath();
    const server = http.createServer((req, res) => {
      if (!isOwn(req, res, mine)) return;
      res.status = (c) => { res.statusCode = c; return res; }; res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
      res.on('error', () => { });
      if (door === 'zip') rfs.downloadZipTo('ssh1', '/home/u/folder', res); else rfs.downloadTo('ssh1', '/home/u/f.bin', res, { attachment: true });
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const got = await new Promise((resolve) => {
      const req = http.get({ host: '127.0.0.1', port: server.address().port, path: mine }, (res) => {
        const chunks = []; res.on('data', (b) => chunks.push(b)); res.on('error', () => { });
        res.on('close', () => resolve({ status: res.statusCode, bytes: Buffer.concat(chunks).length, complete: res.complete }));
      });
      req.on('error', () => resolve({ status: 0, bytes: 0, complete: false }));
    });
    server.close(); server.closeAllConnections?.();
    return got;
  };
  const BYTES = 'head -c 300000 /dev/zero';
  const ROWS = [
    ['a file: the link dropped (ssh\'s 255) after bytes', 'download', `${BYTES}; exit 255`, false],
    ['a file: a signal after bytes', 'download', `${BYTES}; kill -KILL $$`, false],
    ['a file: a cat that failed after bytes', 'download', `${BYTES}; exit 1`, false],
    ['a folder\'s zip: its 18 (a FINISHED archive) after bytes', 'zip', `${BYTES}; exit 18`, true],
    ['a folder\'s zip: a zip that failed after bytes', 'zip', `${BYTES}; exit 12`, false],
  ];
  for (const [what, door, script, clean] of ROWS) {
    const now = await sshRun(REAL.RemoteFs, door, script), red = await sshRun(RED_T4, door, script);
    ok(now.bytes > 0 && now.complete === clean, `${what}: ${clean ? 'ended clean' : 'the reply DESTROYED'} (${now.bytes} bytes, complete ${now.complete})`, now);
    if (!clean) ok(red.complete === true, `RED ${what}: the release's clean end (${red.bytes} bytes saved as whole)`, red);
  }
}

console.log('⑤d r10878 (3) P1 P2 — ONLY THE ZIP HANDS AN END: asked at the reply\'s close and at the client\'s bound, its answer said once');
{
  const lineOf = (who, tail) => said.filter((l) => l === `[remote-fs] the archive program on ${who} ${tail}`).length;
  const z = R.zipEnd.m.st, zr = R.zipEndRed.m.st;
  ok(z.endAsked.length === 1 && z.endAsked[0] === 1 && z.sent < 2 * 1048576 && lineOf('m-zipend', 'was ended') === 1,
    `the person left a zip after ${2 * PIECE} bytes: its end asked ONCE, of its channel (${z.endAsked.join(',')}), the program stopped at ${z.sent} of ${2 * 1048576} bytes, said once in the journal`, { endAsked: z.endAsked, sent: z.sent, said: said.filter((l) => /m-zipend/.test(l)) });
  ok(zr.endAsked.length === 0 && zr.sent === 2 * 1048576, `RED (the reply's close asks nothing, a copy): the program ran on to its end (${zr.sent} bytes), never asked`, { endAsked: zr.endAsked, sent: zr.sent });
  const s = R.strange, so = R.strangeOpen.m.st;
  ok(s.seen.strangers >= 1 && s.m.st.endAsked.length === 0 && s.m.st.sent === 2 * 1048576, `the same scene with a second caller at its port: refused (${s.seen.strangers}), one program ran (${s.m.st.sent} bytes) — another's request is never read as the scene's`, { strangers: s.seen.strangers, endAsked: s.m.st.endAsked, sent: s.m.st.sent });
  ok(so.asked.length === 2 && so.sent > 2 * 1048576, `RED (a server that answers everybody, this suite's form until 2026-12-22): ${so.asked.length} programs ran, ${so.sent} bytes, an end asked of [${so.endAsked.join(',')}]`, { asked: so.asked.length, sent: so.sent, endAsked: so.endAsked });
  const d = R.dlNoEnd.m.st, dr = R.dlNoEndRed.m.st;
  ok(d.endAsked.length === 0 && d.sent === 2 * 1048576 && dr.endAsked.length === 1, `a file's download hands no end (its cat runs to its end, ${d.sent} bytes, taken and dropped) — RED (every door ends, a copy): asked ${dr.endAsked.length}`, { d: d.endAsked, red: dr.endAsked });
  const o = R.zipOld.m.st;
  ok(o.endAsked.length === 0 && o.sent === 2 * 1048576 && lineOf('m-zipold', 'was not ended (its agent is older and cannot be asked (what it still sends is taken and dropped)): it runs on to its own end') === 1,
    'an older agent (no run-stream-end in its hello) is never asked: what it still sends is taken and dropped, and the journal says so once', { endAsked: o.endAsked, sent: o.sent, said: said.filter((l) => /m-zipold/.test(l)) });
  const sl = R.zipSilent.m.st;
  ok(sl.endAsked.length === 1 && R.zipSilent.complete === false && lineOf('m-zipsilent', 'was ended') === 1, 'a zip whose machine went silent past its bound: the end asked there by the client, the reply destroyed, said once', { endAsked: sl.endAsked, complete: R.zipSilent.complete });
  const c = R.zipClean.m.st;
  ok(c.endAsked.length === 0 && R.zipClean.complete === true && R.zipClean.whole && !said.some((l) => /m-zipclean/.test(l)), 'a zip that ended on its own: whole, clean, no end asked at the reply\'s close and nothing said', { endAsked: c.endAsked, complete: R.zipClean.complete });
  // the journal's words for every answer, read from the one place that says them (r11443 (2): «settled» is reached no more — such a word is said raw)
  const heard = [], was = console.warn; console.warn = (...a) => heard.push(a.join(' '));
  const rfs = new REAL.RemoteFs({ get: (id) => ({ id, name: 'the name of m-w', transport: 'dial' }), dataPlaneOn: () => false });   // B-ae8c: said by its id, never its name
  try { for (const a of [{ ended: true }, { ended: false, why: 'not-asked' }, { ended: false, why: 'link-gone' }, { ended: false, why: 'request-timeout' }, { ended: false, why: 'not-opened' }, { ended: false, why: 'no-stream' }, { ended: false, why: 'already-ending' }, { ended: false, why: 'link_lost' }, { ended: false, why: 'settled' }, null]) rfs._saidEnd('m-w', a); }
  finally { console.warn = was; }
  const WORDS = [
    '[remote-fs] the archive program on m-w was ended',
    '[remote-fs] the archive program on m-w was not ended (its agent is older and cannot be asked (what it still sends is taken and dropped)): it runs on to its own end',
    '[remote-fs] the archive program on m-w was not ended (its link is gone (the agent keeps the program running into its own bounded log)): it runs on to its own end',
    '[remote-fs] the archive program on m-w was not ended (no answer in time): it runs on to its own end',
    '[remote-fs] the archive program on m-w was not ended: its open failed, so the hub holds no stream of it to end',
    // r11638 Z1: three answers that are NOT «it runs on» — each its own true sentence
    '[remote-fs] the archive program on m-w was not ended: it was no longer running there, or was never opened there — nothing was left to end',
    '[remote-fs] the archive program on m-w was already being ended',
    '[remote-fs] the archive program on m-w: its link was lost before the agent answered the end — whether it was ended is not known (if it was not, the agent keeps it running into its own bounded log)',
    '[remote-fs] the archive program on m-w was not ended (settled): it runs on to its own end',
    '[remote-fs] the archive program on m-w was not ended (no answer): it runs on to its own end',
  ];
  ok(JSON.stringify(heard) === JSON.stringify(WORDS) && !heard.some((l) => l.includes('the name of')), `the end's answer in the journal, one line each, its words by case (${heard.length} lines), the machine named by its registry id, never the name it was given (B-ae8c)`, heard);
}

console.log('⑤e r10878 (3) N3 N4 — ONE DRAIN WAIT AT A TIME, its listeners off together; THE WINDOWS ROAD\'s WAIT BOUNDED by the taker\'s clock');
{
  for (const [road, n, nr] of [['the paired machine\'s road', R.n4.res, R.n4Red.res], ['the Windows road', R.n4Win.res, R.n4WinRed.res]]) {
    ok(n.ended && n.writes === 64 && n.maxClose <= 2 && n.maxDrain <= 1 && nr.maxClose >= 32,
      `${road}: 4 MiB into a reply full at every write (${n.writes} writes, a wait at each): at most ${n.maxClose} close listener(s) stood at any write (the road's own, and one wait's at most) — RED (the wait's close listener left behind, a copy): ${nr.maxClose}`, { real: [n.writes, n.maxClose, n.maxDrain], red: [nr.writes, nr.maxClose] });
  }
  const lines = said.filter((l) => l === '[remote-fs] a download from w-past was ended: the reply took nothing for 1 s — its reply was destroyed');
  ok(R.n3.out === 'returned' && R.n3.res.destroyed && R.n3.res.writes === 1 && lines.length === 1 && R.n3Red.out === 'still held' && !R.n3Red.res.destroyed,
    `a Windows machine's file into a reply that takes nothing: ended at the taker's bound (0.5 s), destroyed, said once — RED (no bound, a copy): ${R.n3Red.out} at 2.5 s`, { real: R.n3.out, red: R.n3Red.out, lines: lines.length });
}

console.log('⑤f r10878 (3) (a) — THE ZIP COMMAND LAW: a folder that leads with a dash, with a space and a quote, reaches zip as a PATH on both roads (a REAL zip; RED: the name without «./», a copy)');
if (!ZIP) notFormed('⑤f the zip command law', 'no zip on this runner');
else {
  const { spawnSync, spawn } = require('node:child_process');
  const WANT = `${ZNAME}/ | ${ZNAME}/inner.txt`;
  const listOf = (names) => (names ? names.slice().sort().join(' | ') : '(no archive)');
  const scriptOf = (x) => (x.m.st.asked[0] && x.m.st.asked[0].args && x.m.st.asked[0].args[1]) || '';
  const runDial = (x) => { const out = spawnSync('sh', ['-c', scriptOf(x)], { maxBuffer: 1 << 24 }); return { code: out.status, list: listOf(zipNames(out.stdout || Buffer.alloc(0))) }; };
  const d = runDial(R.zipLaw), dr = runDial(R.zipLawRed);
  ok(d.code === 0 && d.list === WANT, `a paired machine: its command, run by a real sh and zip, archives the folder by its own name (${d.list})`, { script: scriptOf(R.zipLaw), d });
  ok(!(dr.code === 0 && dr.list === WANT), `RED (the name without «./», a copy): zip reads it as an option — exit ${dr.code}, ${dr.list}`, { script: scriptOf(R.zipLawRed), dr });
  const sshZip = async (RemoteFs) => {
    const rfs = new RemoteFs({ get: (id) => ({ id, name: 'ssh1', transport: 'ssh' }), dataPlaneOn: () => false });
    rfs._spawn = (id, script) => spawn('sh', ['-c', script], { stdio: ['ignore', 'pipe', 'pipe'] });   // the far end's shell stood in by sh: the command as the road builds it
    const mine = ownPath();
    const server = http.createServer((req, res) => {
      if (!isOwn(req, res, mine)) return;
      res.status = (c) => { res.statusCode = c; return res; }; res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
      res.on('error', () => { });
      rfs.downloadZipTo('ssh1', path.join(ZROOT, ZNAME), res);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const got = await new Promise((resolve) => {
      const req = http.get({ host: '127.0.0.1', port: server.address().port, path: mine }, (res) => {
        const chunks = []; res.on('data', (b) => chunks.push(b)); res.on('error', () => { });
        res.on('close', () => resolve({ status: res.statusCode, list: listOf(zipNames(Buffer.concat(chunks))), complete: res.complete }));
      });
      req.on('error', () => resolve({ status: 0, list: '(no archive)', complete: false }));
    });
    server.close(); server.closeAllConnections?.();
    return got;
  };
  const sh = await sshZip(REAL.RemoteFs), shr = await sshZip(RED_ZLAW_SSH);
  ok(sh.status === 200 && sh.complete === true && sh.list === WANT, `an ssh host: its command through the real reply, a whole archive of the folder by its own name (${sh.list})`, sh);
  ok(shr.list !== WANT, `RED (the name without «./», a copy): ${shr.status}, ${shr.list}`, shr);
}

console.log('⑤g r11638 Z2 — A ROOT IS NOT ONE ARCHIVE: refused by name on the paired machine\'s road, the ssh road and this machine\'s road');
{
  const errOf = (x) => { try { return JSON.parse(x.body.toString()); } catch { return {}; } };
  const d = R.rootDial, dd = R.rootDotDot, dr = R.rootDialRed, askedRed = (dr.m.st.asked[0] && dr.m.st.asked[0].args && dr.m.st.asked[0].args[1]) || '';
  ok(d.status === 400 && errOf(d).code === 'zip_root_refused' && d.m.st.asked.length === 0 && dd.status === 400 && errOf(dd).code === 'zip_root_refused' && dd.m.st.asked.length === 0 && /zip -r -nw - '\.\/'$/.test(askedRed),
    `a paired machine: «/» and «/home/u/..» refused (${d.status} ${errOf(d).code}), nothing asked of the machine — RED (the refusal cut, a copy): it asked «${askedRed}»`, { d: d.status, dd: dd.status, askedRed });
  // the ssh road: its spawn recorded and never run (a root is never archived here, not even in a red)
  const sshRoot = async (RemoteFs) => {
    const asked = [], rfs = new RemoteFs({ get: (id) => ({ id, name: 'ssh1', transport: 'ssh' }), dataPlaneOn: () => false });
    rfs._spawn = (id, script) => { asked.push(script); return require('node:child_process').spawn('true', [], { stdio: ['ignore', 'pipe', 'pipe'] }); };
    const res = fakeReply(); res.json = (o) => { res.body = o; res.ended = true; return res; };
    rfs.downloadZipTo('ssh1', '/', res); await new Promise((r) => setTimeout(r, 50));
    return { status: res.statusCode, body: res.body, asked };
  };
  const s0 = await sshRoot(REAL.RemoteFs), s1 = await sshRoot(RED_ROOT_RFS);
  ok(s0.status === 400 && s0.body && s0.body.code === 'zip_root_refused' && s0.asked.length === 0 && s1.asked.length === 1 && /zip -r -nw - '\.\/'$|zip -r -nw - "\.\/\$b"' sh '\/' ''$/.test(s1.asked[0]),   // the raw form, or the builder's (B-3972 (ii-a))
    `an ssh host: «/» refused (${s0.status}), nothing spawned — RED (the refusal cut, a copy): it would have run «${s1.asked[0] || '(nothing)'}»`, { s0, s1 });
}

console.log('⑤h r11638 Z7 — THE TAKER\'s BOUND ASKS THE END; THE NAMES THE ROUND LISTED, read with a REAL zip on the paired machine\'s road and on this machine\'s own');
{
  const p0 = R.zipPast.m.st, pr = R.zipPastRed.m.st, lineOf = (who) => said.filter((l) => l === `[remote-fs] the archive program on ${who} was ended`).length;
  ok(p0.endAsked.length === 1 && R.zipPast.complete === false && lineOf('m-zippast') === 1 && pr.endAsked.length === 0,
    `a zip whose reader takes nothing past the taker's bound (0.5 s; paused 2.5 s): the end asked there, said once, the reply destroyed — RED (a client whose bound settles only, a copy): ${pr.endAsked.length} asked`, { endAsked: p0.endAsked, red: pr.endAsked });
  if (!ZIP) notFormed('⑤h the odd names with a real zip', 'no zip on this runner');
  else {
    const { spawnSync } = require('node:child_process');
    const listOf = (names) => (names ? names.slice().sort().join(' | ') : '(no archive)');
    const want = (n) => listOf([`${n}/`, `${n}/inner.txt`]);
    const scriptOf = (x) => (x.m.st.asked[0] && x.m.st.asked[0].args && x.m.st.asked[0].args[1]) || '';
    const runDial = (x) => { const out = spawnSync('sh', ['-c', scriptOf(x)], { maxBuffer: 1 << 24 }); return { code: out.status, list: listOf(zipNames(out.stdout || Buffer.alloc(0))) }; };
    const dial = R.oddDial.map(runDial), dialRed = R.oddDialRed.map(runDial);
    ok(dial.every((x, i) => x.code === 0 && x.list === want(ODD[i])),
      `a paired machine: ${ODD.map(JSON.stringify).join(', ')} — each archive holds that folder alone, by its own name (a «*» with a sibling beside it included); without -nw (a copy) the same while each folder stands: ${dialRed.map((x, i) => (x.list === want(ODD[i]) ? 'same' : x.list)).join(' ; ')} — zip matches a name as a wildcard only when no file of that name stands (its red below)`, { dial, dialRed });
    // this machine's own road: the files router, its real zip (argv, no shell)
    const express = require('express'), { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
    const POOL = new SafeFs({ poolSize: 1, name: 'test-dial-download' });
    const FILES_REL = 'src/routes/files.js', FILES_SRC = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
    const filesNoNw = MUT.load(FILES_REL, anchored(FILES_SRC, "const child = spawn('zip', ['-r', '-y', '-nw', '-', `./${base}`],", "const child = spawn('zip', ['-r', '-y', '-', `./${base}`],", 'local-zip-no-nw'), 'local-zip-no-nw');
    const filesRootTaken = MUT.load(FILES_REL, anchored(FILES_SRC, '  if (!path.basename(fp)) return res.status(400).json(', '  if (false) return res.status(400).json(', 'local-zip-root-taken'), 'local-zip-root-taken');
    const serve = async (router, fn) => {
      const app = express(); app.set('env', 'test'); app.locals.safeFs = POOL; app.use(router);
      const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
      try { return await fn(`http://127.0.0.1:${srv.address().port}`); } finally { srv.closeAllConnections?.(); await new Promise((r) => srv.close(() => r())); }
    };
    const getZip = (base, p) => new Promise((resolve) => {
      const req = http.get(`${base}/api/download-zip?path=${encodeURIComponent(p)}`, (res) => { const chunks = []; res.on('data', (b) => chunks.push(b)); res.on('error', () => { }); res.on('close', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks) })); });
      req.on('error', () => resolve({ status: 0, body: Buffer.alloc(0) }));
    });
    try {
      const local = await serve(require(path.join(REPO, FILES_REL)), async (b) => { const out = []; for (let i = 0; i < ODD.length; i++) { const r = await getZip(b, path.join(ODD_ROOT, String(i), ODD[i])); out.push({ status: r.status, list: listOf(zipNames(r.body)) }); } return out; });
      const localRed = await serve(filesNoNw, async (b) => { const out = []; for (let i = 0; i < ODD.length; i++) { const r = await getZip(b, path.join(ODD_ROOT, String(i), ODD[i])); out.push({ status: r.status, list: listOf(zipNames(r.body)) }); } return out; });
      ok(local.every((x, i) => x.status === 200 && x.list === want(ODD[i])),
        `this machine: the same names — each archive holds that folder alone; without -nw (a copy of the route) the same while each folder stands: ${localRed.map((x, i) => (x.list === want(ODD[i]) ? 'same' : x.list)).join(' ; ')}`, { local, localRed });
      notFormed('⑤h this machine\'s wildcard red', 'its route reads the folder before zip (404 when it is gone), so only a race between that read and zip could hand zip a name that matches nothing: the paired machine\'s road forms the red (below)');
      // r11638 Z2 on this machine's road: «/» refused; RED (the refusal cut, a copy) — with a STAND-IN zip first on the PATH that only
      // records what it was asked (a root is never archived here, not even in a red)
      const bin = path.join(root, 'zip-stand-in'); fs.mkdirSync(bin, { recursive: true }); const askedFile = path.join(root, 'zip-asked.txt');
      fs.writeFileSync(path.join(bin, 'zip'), `#!/bin/sh\nprintf '%s\\n' "$PWD" "$@" > ${JSON.stringify(askedFile)}\nexit 0\n`); fs.chmodSync(path.join(bin, 'zip'), 0o755);
      const pathWas = process.env.PATH; process.env.PATH = `${bin}:${pathWas}`;
      let lr = null, lrr = null;
      try { lr = await serve(require(path.join(REPO, FILES_REL)), (b) => getZip(b, '/')); lrr = await serve(filesRootTaken, (b) => getZip(b, '/')); await new Promise((r) => setTimeout(r, 200)); }
      finally { process.env.PATH = pathWas; }
      const askedLines = fs.existsSync(askedFile) ? fs.readFileSync(askedFile, 'utf8').split('\n') : [];
      let code = null; try { code = JSON.parse(lr.body.toString()).code; } catch { }
      ok(lr.status === 400 && code === 'zip_root_refused' && askedLines[0] === '/' && askedLines.slice(1, 6).join(' ') === '-r -y -nw - ./archive',
        `this machine: «/» refused (${lr.status} ${code}) before any zip — RED (the refusal cut, a copy; a stand-in zip that only records): asked «${askedLines.slice(1, 6).join(' ')}» in «${askedLines[0]}» — the release's fallback name, a folder nobody chose`, { lr: lr && lr.status, lrr: lrr && lrr.status, askedLines });
      // r11638 Z7, THE WILDCARD's HARM in its own scene (the paired machine's road, the device's command run by sh with a REAL zip): the
      // folder named «*» GONE before zip reads it (the race between the press and zip), its sibling standing — with -nw zip archives
      // nothing; RED (without -nw, a copy): zip matches «./*» against the parent and archives the sibling
      fs.rmSync(path.join(ODD_ROOT, '5', '*'), { recursive: true, force: true });
      const goneNow = runDial(R.oddDial[5]), goneRed = runDial(R.oddDialRed[5]);
      ok(goneNow.list === listOf(null) && goneNow.code !== 0,
        `a paired machine, the folder «*» gone and its sibling standing: zip -nw archives nothing (exit ${goneNow.code})${/\bsib\//.test(goneRed.list) ? ` — RED (without -nw, a copy): the archive holds «${goneRed.list}»` : ''}`, { goneNow, goneRed });
      // MEASURED at 9739f44cd (run 9739f44cd-20261213164455-both): the test machine's zip archived nothing WITHOUT -nw too (exit 12): it
      // expands no wildcard in a name it is handed, standing or gone — -nw is a belt against a zip that does; its red is said, not passed
      if (!/\bsib\//.test(goneRed.list)) notFormed('⑤h the wildcard\'s red (the folder «*» gone)', `this zip expands no wildcard in a name it is handed, with or without -nw (without: exit ${goneRed.code}, ${goneRed.list}): -nw is a belt here, its harm NOT MEASURED`);
    } finally { POOL.close(); }
  }
}

console.log('⑥ L6 — A CALLER THAT DID NOT OPT IN: its bytes, its end words, its timing as today');
{
  const m = standIn(REAL.DeviceManager, [SEND(3 * PIECE + 5), EXIT({ code: 0 })]);
  const got = [];
  const r = await m.dm.runStream('sh', ['-c', 'true'], { onData: (b) => got.push(b), by: 'system:usage-harvest' });
  ok(sha(Buffer.concat(got)) === sha(Buffer.concat(m.st.bytes)) && r.code === 0 && r.error === undefined && !('silent' in r) && !('untaken' in r), 'its bytes whole and in order, its end { code: 0 } as today', r);
  ok(m.st.maxHeld <= PIECE, `credited on arrival as today: never more than one piece outstanding (${m.st.maxHeld})`);
  const h = standIn(REAL.DeviceManager, [SEND(PIECE), HANG()]);
  const t0 = Date.now();
  const rh = await h.dm.runStream('sh', ['-c', 'true'], { onData: () => { }, timeoutMs: 400, by: 'system:usage-harvest' });
  const ms = Date.now() - t0;
  ok(rh.error === 'run-stream timed out' && rh.timedOut === true, `a caller's own clock (400 ms, as the install rung names one): «run-stream timed out», as today (it fired after ${ms} ms; no wall-clock bound is judged)`, rh);
}

console.log('⑦ L6 — THE CENSUS OF THE STREAM OP\'s CALLERS: each names its form; only the three doors are paced');
{
  const CALLERS = [
    { file: 'src/agentd/client.js', needle: "this._streamOp({ op: 'run-stream'", kind: 'pass', form: 'hands its caller\'s choice on (runStream: its clock, its pace and its end — record 3788)' },
    { file: 'src/agentd/client.js', needle: "this._streamOp({ op: 'usage-scan'", kind: 'whole', form: 'whole, 120 s from the start (the default)' },
    { file: 'src/hosts.js', needle: 'dm.runStream(HostManager.scannerNodeOf(dm)', kind: 'whole', form: 'whole, 120 s (the usage walk)' },
    { file: 'src/machine-mounts.js', needle: "dm.runStream('sh', ['-c', script]", kind: 'named', form: 'its own named clock (the mount program\'s install: its fetch alone may take 300 s)' },
    { file: 'src/remote-fs.js', needle: 'dm.runStream(cmd, args, { paced:', kind: 'paced', form: 'PACED — the three doors (a file, every preview, a folder\'s zip)' },
    { file: 'src/remote-fs.js', needle: "dm.runStream('sh', ['-c', cmd], { onData:", kind: 'whole', form: 'whole, 120 s (a copy into a local file for the previews)' },
    { file: 'src/server/desktop-access.js', needle: 'timeoutMs: installMs + holdMs', kind: 'named', form: 'its own named clock (the install rung)' },
    { file: 'src/server/desktop-access.js', needle: '{ onData: (d) => { seen(d); onData(d); }, timeoutMs: installMs', kind: 'named', form: 'its own named clock' },
    { file: 'src/server/desktop-access.js', needle: '{ onData, timeoutMs: installMs, by', kind: 'named', form: 'its own named clock' },
  ];
  const formOf = (t) => /\{ onData, timeoutMs, paced, signal, onEnd \}/.test(t) ? 'pass' : /\bpaced:/.test(t) ? 'paced' : /\bpaced\b/.test(t) ? 'unknown' : /\btimeoutMs\b/.test(t) ? 'named' : 'whole';
  const sites = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(c|m)?js$/.test(e.name)) sites.push(p); } };
  walk(path.join(REPO, 'src'));
  const found = [];
  for (const f of sites) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => { if (/\.(runStream|_streamOp)\(/.test(l) && !/^\s*async (runStream|_streamOp)\(/.test(l)) found.push({ file: path.relative(REPO, f), line: i + 1, text: l }); });
  }
  for (const s of found) {
    const rows = CALLERS.filter((c) => c.file === s.file && s.text.includes(c.needle));
    ok(rows.length === 1, `${s.file}:${s.line} — ${rows[0] ? rows[0].form : 'NO ROW: a new caller of the stream op chooses its form by name here'}`);
    if (rows.length === 1) ok(formOf(s.text) === rows[0].kind, `  ${s.file}:${s.line} reads as «${formOf(s.text)}», its row says «${rows[0].kind}»`);
  }
  for (const c of CALLERS) ok(found.some((s) => s.file === c.file && s.text.includes(c.needle)), `the row «${c.file}: ${c.needle.slice(0, 50)}» has its caller in the tree`);
  ok(cliText.includes('async _streamOp(req, { onData, timeoutMs = 120000, consent = false, paced = null, signal = null, onEnd = null } = {}) {'), 'the stream op\'s default clock stays 120 s for every caller that does not opt in');
  ok(found.filter((x) => formOf(x.text) === 'paced').length === 1, 'exactly ONE caller is paced: the three doors\' road');
}

console.log('⑧ L7 — THE CENSUS OF EVERY REPLY END ON THE SIBLING ROADS: each ends clean only on its source\'s own clean end');
{
  // each row: the site (a needle on its line), what it does at a cut, and the line that PROVES it (a needle in the same file)
  const ENDS = [
    { file: 'src/remote-fs.js', needle: 'const r = await dm.runStream(cmd, args, { paced:', road: 'a paired machine (cat / zip), the three doors', cut: 'clean only on exit 0 (a zip\'s 18) with no error word and no short count; every other end destroys after a byte, refuses by name before one', proof: 'if (!clean && wrote) {' },
    { file: 'src/remote-fs.js', needle: 'child.stdout.pipe(res, { end: false });', road: 'an ssh host (cat / zip), the three doors', cut: 'clean only on the child\'s 0 (a zip\'s 18, no signal: a finished archive, delivered with its left-out notice, r10638); ssh\'s 255, a signal, a failed cat after bytes, for every transfer: destroyed', proof: 'if (wrote && code !== 0) {   // r10638 / B-a1c5 L1' },
    { file: 'src/remote-fs.js', needle: '// r7308 (the short-read law', road: 'a Windows machine (read-range), a file and every preview', cut: 'clean only when every piece came (pos = size, counted or unmoved); a read-range that fails at piece N throws: destroyed', proof: '{ this._endUnread(res, notReadWhole(filePath, pos, st.size || 0)); return; }' },
    { file: 'src/remote-fs.js', needle: 'if (r.error || r.truncated || (exitZero && r.code !== 0)) throw', road: 'a paired machine → a LOCAL file for the previews (_streamCmdToFile)', cut: 'a cut after bytes throws by name; a cat (exitZero, r11079 (g)) that ended non-zero after bytes too; an archive entry\'s program keeps its own law (an unzip\'s 1 is a warning with a whole output)', proof: '(exitZero && r.code !== 0)) throw new Error(`${what} was not read whole' },
    { file: 'src/remote-fs.js', needle: "if (code === null || code === 255) throw new Error(`${what} was not read whole", road: 'an ssh host → a LOCAL file for the previews (_streamCmdToFile)', cut: 'its bound (a signal) or ssh\'s 255 throws by name (a cat that fails inside the pipe to head is not seen: no pipefail — said)', proof: "code === null ? 'its bound ended it' : 'the link dropped'" },
    { file: 'src/routes/files.js', needle: 'child.stdout.pipe(res, { end: false });', road: 'this machine\'s folder zip', cut: 'by the program\'s own law, src/server/file-reply.js zipReply (r10528 R1): 0 whole; 18 a finished archive, delivered with its left-out notice; any other end or a signal after bytes: destroyed; before one: a 500 by name with the body\'s headers withdrawn (r11079 (e))', proof: 'zipReply(child, res, { base, notice: zipLeftOutNotice });' },
    { file: 'src/routes/files.js', needle: "res.sendFile(filePath, { dotfiles: 'allow'", road: 'this machine\'s file preview (send)', cut: 'the library: a read error after the head goes to next(err) and the default handler destroys the socket (read from express 4 / finalhandler, not run here)', proof: 'res.sendFile(filePath, {' },
    { file: 'src/routes/files.js', needle: "res.download(filePath, { dotfiles: 'allow' });", road: 'this machine\'s file download (send)', cut: 'as the row above (the library)', proof: 'res.download(filePath' },
    { reads: true, file: 'src/agent-routes.js', needle: 'st.pipe(res);', road: 'an attachment\'s bytes', cut: 'a read error destroys', proof: "st.on('error', () => res.destroy());" },
    { reads: true, file: 'src/routes/channels.js', needle: 'rs.pipe(res);', road: 'a person\'s avatar picture (held by the train\'s one reader, r11123)', cut: 'fileReader (src/server/file-reply.js): before the head a 404 (gone) or 500 with the picture\'s length, type and cache lifetime withdrawn, destroyed after', proof: 'const rs = fileReader(r.file, res);' },
    { reads: true, file: 'src/routes/channels.js', needle: 'st.pipe(res);', road: 'a channel\'s file or a custom emoji (held by the train\'s one reader, r11123)', cut: 'fileReader: before the head a 404 (gone) or 500 with the file\'s name, length, type and cache lifetime withdrawn, destroyed after', proof: 'const st = fileReader(r.file, res);' },
    { reads: true, file: 'src/routes/draft-pictures.js', needle: 'rs.pipe(res);', road: 'a picture that came back into the input box (row B-1e68)', cut: 'a read error destroys: its length was stated, so the page sees a broken transfer', proof: "rs.on('error', () => res.destroy());" },
    { reads: true, file: 'src/routes/chat-attachments.js', needle: 'rs.pipe(dec).pipe(res);', road: 'a picture in a conversation\'s record', cut: 'a read error or its decoder\'s destroys (主开发 r9801 (4): every stream of the answer holds its error)', proof: "const dec = base64Decoder(); dec.on('error', () => res.destroy());" },
    { reads: true, file: 'src/routes/window-targets.js', needle: 's.pipe(res);', road: 'a window\'s picture (CURED here: it ended clean)', cut: 'a read error after the head destroys; before it, the refusal withdraws the picture\'s own header (X-Window-Shot) — its type is the refusal\'s JSON', proof: "{ res.removeHeader('X-Window-Shot'); fail(res, e); } else res.destroy(); });" },
    { reads: true, file: 'src/server/loop-holds.js', needle: 'st.pipe(res); });', road: 'a held loop\'s profile (CURED here: it ended clean)', cut: 'a read error after the head destroys; before it, the refusal withdraws the profile\'s name (its type is the refusal\'s JSON, no length was stated)', proof: "if (named) res.removeHeader('Content-Disposition'); res.status(404).json({ error: 'no such profile' }); } else res.destroy(); });" },
    { reads: true, file: 'src/server/plugin-loader.js', needle: '.pipe(res);', road: 'a plugin\'s files (held on the train by its one reader, 主开发 r9801 (4): on the release they had no listener — a folder or a vanished file was an uncaught error, the hub\'s end)', cut: 'fileReader (src/server/file-reply.js): before the head a 404 (gone) or 500 with the body\'s headers withdrawn (r10528 R2), destroyed after', proof: 'fileReader(fp, res).pipe(res);' },
    { reads: true, file: 'src/server/published-pages.js', needle: '.pipe(res);', road: 'a published file (held on the train by its one reader, r9801 (4))', cut: 'fileReader: before the head a 404 (gone) or 500 with the file\'s length, type and name withdrawn (r10528 R2, r11079 (d): its length was stated), destroyed after', proof: 'fileReader(fp, res).pipe(res);' },
    { file: 'src/server/published-pages.js', needle: 'return res.sendFile(fp);', road: 'a published page (send)', cut: 'the library, as above', proof: 'return res.sendFile(fp);' },
    { reads: true, file: 'src/server/mounts-plugins-wiring.js', needle: '.pipe(res);', road: 'a runtime\'s file for a machine (held on the train by its one reader, r9801 (4))', cut: 'fileReader: before the head a 404 (gone) or 500 with the body\'s headers withdrawn (r10528 R2), destroyed after', proof: 'fileReader(dest, res).pipe(res);' },
    { reads: true, file: 'src/webdav.js', needle: 'return stream.pipe(res);', road: 'a WebDAV read (held by the one reader, its range alone)', cut: 'fileReader: before the head a 404 (gone) or 500 with the body\'s headers withdrawn, destroyed after; a file shorter by now than its stat said: destroyed (the length it promised is not there)', proof: 'const stream = fileReader(target, res, { start, end });' },
    { file: 'src/routes/browser-trace.js', needle: 'res.sendFile(path.resolve(fp));', road: 'a trace\'s frame (send)', cut: 'the library, as above', proof: 'res.sendFile(path.resolve(fp));' },
    { file: 'src/server/frame-host.js', needle: 'res.sendFile(path.relative(f.dir, real)', road: 'a frame host\'s file (send)', cut: 'the library, as above', proof: 'res.sendFile(path.relative(f.dir, real)' },
    { reads: true, file: 'src/agentd/agentd.js', needle: 'rs.pipe(res); }); return;', road: 'the AGENT\'s own file server (its end with the reply: 主开发 r15957)', cut: 'its head goes out once the file is open: before it a status with no byte (主开发 r15990 D), after it a read error destroys, and a file shorter than its head said too', proof: "rs.on('error', (e) => { if (res.headersSent) { cut(); return; }" },
    { file: 'src/interface/relay.js', needle: 'a.pipe(res, { end: false });', road: 'NOT a file: an answer relayed from another server', cut: 'out of this census by its kind', proof: 'a.pipe(res, { end: false });' },
    { file: 'src/server/egress-proxy.js', needle: 'ur.pipe(res);', road: 'NOT a file: an upstream answer (the egress proxy)', cut: 'out of this census by its kind', proof: 'ur.pipe(res);' },
    { file: 'src/server/path-mounts.js', needle: 'ur.pipe(res);', road: 'NOT a file: an upstream answer (a path mount)', cut: 'out of this census by its kind', proof: 'ur.pipe(res);' },
  ];
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(c|m)?js$/.test(e.name)) files.push(p); } };
  walk(path.join(REPO, 'src'));
  const sites = [];
  for (const f of files) {
    const rel = path.relative(REPO, f), lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (/\.pipe\(res\b|\bres\.sendFile\(|\bres\.download\(/.test(l) || (rel === 'src/remote-fs.js' && /\bres\.end\(\)/.test(l) && !/res\.status\(/.test(l))) sites.push({ file: rel, line: i + 1, text: l });
    });
  }
  // remote-fs's own clean ends are judged by the road whose function holds them: each res.end() there must sit below its road's proof
  const rfsLines = rfsText.split('\n');
  const proofAt = (needle) => rfsLines.findIndex((l) => l.includes(needle)) + 1;
  for (const s of sites) {
    let row = ENDS.find((e) => e.file === s.file && s.text.includes(e.needle));
    if (!row && s.file === 'src/remote-fs.js' && /\bres\.end\(\)/.test(s.text)) {
      const owners = ENDS.filter((e) => e.file === s.file).map((e) => ({ e, at: proofAt(e.proof) })).filter((x) => x.at > 0 && x.at <= s.line && s.line - x.at <= 12);
      row = owners.length ? owners[owners.length - 1].e : null;
    }
    ok(!!row, `${s.file}:${s.line} — ${row ? row.road + ': ' + row.cut : 'NO ROW: a reply end on a sibling road says what it does at a cut, or is cured'}`, s.text.trim().slice(0, 160));
  }
  for (const e of ENDS) {
    const text = e.file === 'src/remote-fs.js' ? rfsText : fs.readFileSync(path.join(REPO, e.file), 'utf8');
    ok(text.includes(e.proof), `  its proof stands in ${e.file}: ${e.proof.slice(0, 90)}`);
  }
  // THE ONE WHO ASKED LEFT (主开发 r15957): `pipe` only pauses its source, so a file read into a reply is closed with that reply — by the
  // train's reader, or by its rule beside a reader of the site's own (src/server/file-reply.js fileReader / endsWithReply, on the very
  // name the site pipes), or in the agent's own bundle by its own lines. A row that reads a file here says so (`reads`), and a site with a
  // file's reader made on its line or within the nine above it, whose row does not, is named. LIMITS: src/ alone is walked, and a `.pipe(res` alone is seen — a pipeline, a
  // reader's `data` written by hand or a reply under another name is not
  const codeOf = (l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l.replace(/\s\/\/\s.*$/, ''));
  const above = (text, line) => text.split('\n').slice(Math.max(0, line - 10), line).map(codeOf).join('\n');
  const rowOf = (s) => ENDS.find((e) => e.file === s.file && s.text.includes(e.needle));
  const heard = (s, text) => {
    const near = above(text, s.line), name = (/(\w+)\.pipe\(/.exec(s.text) || [])[1];
    if (/\bfileReader\([^()]*\)\.pipe\(/.test(near.split('\n').pop())) return true;
    if (!name) return false;
    if (s.file === 'src/agentd/agentd.js') return near.includes(`const left = () => ${name}.destroy();`) && near.includes("res.once('close', left); req.socket.once('close', left);");
    return new RegExp(`\\b${name} = fileReader\\(|\\bendsWithReply\\(${name}, res\\)`).test(near);
  };
  const textAt = (s) => fs.readFileSync(path.join(REPO, s.file), 'utf8'), nameOf = (s) => `${s.file}:${s.line}`;
  const reading = sites.filter((s) => (rowOf(s) || {}).reads), READER = /\bcreateReadStream\(|\bfileReader\(/;
  const deaf = reading.filter((s) => !heard(s, textAt(s))).map(nameOf), unsaidWith = (says) => sites.filter((s) => !says(s) && READER.test(above(textAt(s), s.line))).map(nameOf), unsaid = unsaidWith((s) => (rowOf(s) || {}).reads);
  ok(ENDS.filter((e) => e.reads).every((e) => reading.some((s) => rowOf(s) === e)) && !deaf.length && !unsaid.length, `a file read into a reply is closed with that reply, at every one of its ${reading.length} sites (${[...deaf, ...unsaid.map((x) => `${x}: its row does not say that it reads a file`)].join(', ') || 'none left out'})`);
  const cutAll = reading.filter((s) => !heard(s, textAt(s).replace(/\bfileReader\(|\bendsWithReply\(|\bres\.once\('close', left\)/g, 'nobodyHears('))).map(nameOf);
  const another = reading.filter((s) => s.file !== 'src/agentd/agentd.js' && !heard(s, textAt(s).replace(/\bfileReader\([^()]*\)\.pipe\(/g, 'another.pipe(').replace(/\b\w+ = fileReader\(/g, 'another = fileReader(').replace(/\bendsWithReply\(\w+, res\)/g, 'endsWithReply(another, res)'))).map(nameOf);
  ok(cutAll.length === reading.length && another.length === reading.length - 1, `RED: that rule cut at each site ⇒ each is named (${cutAll.length} of ${reading.length}); given to another name ⇒ each of the hub's (${another.length})`, { cutAll, another });
  const silent = unsaidWith(() => false);
  ok(silent.length === reading.length && reading.every((s) => silent.includes(nameOf(s))), `RED: no row saying that it reads a file ⇒ every one of those sites is named, and no other (${silent.length})`, silent);
  // …and the one reader is closed with its reply by that rule itself, or every site that only names it would stand on nothing
  const FRP = 'src/server/file-reply.js', frpText = fs.readFileSync(path.join(REPO, FRP), 'utf8'), RULE = '  return endsWithReply(rs, res);\n}';
  const holds = (t) => { const i = t.indexOf('function fileReader('), j = i < 0 ? -1 : t.indexOf('\n}', i); return j > 0 && t.slice(i, j + 2).endsWith(RULE); };
  ok(holds(frpText) && !holds(anchored(frpText, RULE, '  return rs;\n}', 'reader-unheld')), `${FRP} fileReader ends with its reply by the rule (endsWithReply); RED: a reader handed back bare is seen`);
}

console.log('⑨ 主开发 r15957\'s class — THE ONE WHO ASKED LEFT before anything was started for them (their `close` is past and is not said again)');
{
  const gone = () => { const r = fakeReply(); r.destroyed = true; return r; };
  const dial = async (RemoteFs) => {   // …while the machine was being reached: no program is started there
    const m = standIn(REAL.DeviceManager, [SEND(PIECE), EXIT({ code: 0 })]), rfs = new RemoteFs({ get: (id) => ({ id, name: 'm-gone', transport: 'dial' }), deviceBounded: async () => m.dm, dataPlaneOn: () => false }), res = gone();
    rfs._dialBounds = BOUNDS;
    await rfs._devStreamTo('m1', 'cat', ['/home/u/f.bin'], res, { notFoundOnFail: true });
    return { asked: m.st.asked.length, writes: res.writes };
  };
  const ssh = (RemoteFs) => {   // …while its path was being resolved: the program that stands is ended
    const child = Object.assign(new EventEmitter(), { stdout: new PassThrough(), stderr: new PassThrough(), ends: [] }); child.kill = (s) => { child.ends.push(s); };
    new RemoteFs({ get: (id) => ({ id, name: 'm-gone', transport: 'ssh' }), dataPlaneOn: () => false })._streamChild(child, gone());
    return { ends: child.ends.join() };
  };
  const win = async (RemoteFs) => { let asks = 0; await new RemoteFs({ get: (id) => ({ id, name: 'w-gone', transport: 'dial' }), dataPlaneOn: () => false })._winStreamTo({ fsStat: async () => { asks++; return { stat: null }; } }, 'C:/f.bin', gone(), { hostId: 'w-gone' }); return asks; };   // …a Windows machine: its file is not asked for
  const RED_DIAL = rfsCopy('      if (replyGone(res)) return;   // gone while the machine was being reached: nothing is started for nobody\n', '', 'gone-asked-anyway');
  const RED_SSH = rfsCopy("if (replyGone(res)) left(); else res.on('close', left);", "res.on('close', left);", 'gone-left-running');
  const RED_WIN = rfsCopy('gone already: nothing is read for nobody\n    if (gone) return;\n', 'gone already: nothing is read for nobody\n', 'gone-asked-of-windows');
  const w = await win(REAL.RemoteFs), wRed = await win(RED_WIN);
  ok(w === 0 && wRed === 1, `a Windows machine: its file is not asked for (${w}); RED (a copy): it is (${wRed})`, { w, wRed });
  const d = await dial(REAL.RemoteFs), dRed = await dial(RED_DIAL), s = ssh(REAL.RemoteFs), sRed = ssh(RED_SSH);
  ok(d.asked === 0 && d.writes === 0 && dRed.asked === 1, `a paired machine: nothing is asked of it (${d.asked}); RED (the reply not asked, a copy): its program is started (${dRed.asked})`, { d, dRed });
  ok(s.ends === 'SIGTERM' && sRed.ends === '', `an ssh host: the program is ended (${s.ends}); RED (a copy): it sends a whole file to nobody (${sRed.ends || 'no end'})`, { s, sRed });
}

const others = strangers.filter((x) => !x.startsWith(STRANGE));
if (others.length) console.log(`  - ${others.length} request(s) that were not this suite's came to its scenes' ports and were refused: ${others.slice(0, 5).join('; ')}`);
report();
