#!/usr/bin/env node
// test-agentd-input-full — A PROGRAM THAT DOES NOT READ ITS INPUT HOLDS NOBODY ELSE (row B-4f35, 主开发 r16925 / r16949). The device agent hands a
// conversation's input to its program through a pipe; a pipe holds little (64 KiB on Linux), and the release wrote it with a write that waits, on
// the agent's one loop: every conversation of that machine stood still with it, and what could not arrive was given back as taken.
//  §1 THE FEED ALONE (src/agentd/attach-roads.js inputFeed) over a stand-in pipe: order, what is given back and when, its pauses, its bound, its ends.
//  §2 THE AGENT's BUILT bundle (esbuild, as test-agentd-debts): daemons of their own roots and HOME, the hub's links stand-ins on each socket,
//     the programs sh and cat, never an agent program. In each scene a SECOND conversation is asked an echo and the agent its own ping:
//     ① the program reads nothing · ② it has ended, one large frame · ③ it lives and has closed its input · ④ it ends while a program it
//     left behind holds its pipe open. RED: the release's write in a second bundle (①②③); the end at the exit cut (④).
//  §3 THE HUB'S OWN ROAD, whole: the real client (src/agentd/client.js), the real bridge, the real attach as a child of its own, that agent: the
//     word reaches the attach, which says after which byte and comes back. RED: the client without its branch, the reader of an OLDER hub: the
//     word is passed by, the conversation goes on.
// What the wrapper does with that byte: scripts/test-wrapper-input-gone.mjs (7). Every wait is bounded on what happened.
// Run: node scripts/test-agentd-input-full.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { endIds, idOf } from './lib/ends-by-identity.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { Mux, PROTO_VERSION, INITIAL_WINDOW } = require(path.join(REPO, 'src/agentd/mux.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 10) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
if (process.platform === 'win32') { console.log('  – SKIPPED BY NAME: a pipe conversation needs mkfifo, which Windows has not'); process.exit(0); }

const T = scratchDir('agentd-input-full');
const kids = [], started = [];   // the daemons; the identities of the programs their conversations started (each ended by its pid AND its birth)
const endAll = () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } try { endIds(started, 'SIGKILL'); } catch { } try { endDaemonsAndWait(T); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endAll(); process.exit(128 + os.constants.signals[sig]); });

// ── §1 THE FEED ALONE ──
const ROADS = 'src/agentd/attach-roads.js', roadsSrc = fs.readFileSync(path.join(REPO, ROADS), 'utf8'), AR = require(path.join(REPO, ROADS));
const MUT = mutantCopies('agentd-input-full', REPO);
/** a stand-in pipe: `room` bytes free, `code` thrown by the next open or write · its clock is a list: `tick()` runs the one pause that waits */
const pipeOf = (room) => {
  const P = { room, got: [], code: null, opens: 0, open: 0, waits: [], due: null, idle: 0 };
  P.fs = { constants: fs.constants, openSync: () => { if (P.code) throw Object.assign(new Error('x'), { code: P.code }); P.opens++; P.open++; return 9; }, closeSync: () => { P.open--; },
    writeSync: (fd, b, at, n) => { if (P.code) throw Object.assign(new Error('x'), { code: P.code }); const k = Math.min(n, P.room); if (!k) throw Object.assign(new Error('x'), { code: 'EAGAIN' }); P.room -= k; P.got.push(Buffer.from(b.subarray(at, at + k))); return k; } };
  P.later = (fn, ms) => { P.waits.push(ms); P.due = fn; return 1; };
  P.tick = () => { const f = P.due; P.due = null; if (f) f(); return !!f; };
  P.feed = (lib, max) => lib.inputFeed({ file: 'x', fs: P.fs, idle: () => { P.idle++; }, later: P.later, ...(max ? { max } : {}) });
  P.text = () => Buffer.concat(P.got).toString();
  return P;
};
console.log('§1 the feed alone, over a stand-in pipe');
{
  const inTurn = (lib) => {
    const P = pipeOf(5), said = [], f = P.feed(lib);
    f.put(Buffer.from('abc'), (c) => said.push(['1', c])); f.put(Buffer.from('defg'), (c) => said.push(['2', c])); f.put(Buffer.from('hi'), (c) => said.push(['3', c]));
    const first = JSON.stringify(said), held = f.held; P.room = 1; P.tick(); const second = JSON.stringify(said); P.room = 50; P.tick();
    return { text: P.text(), first, second, all: JSON.stringify(said), held, open: P.open, idle: P.idle, after: f.held };
  };
  const a = inTurn(AR);
  ok(a.text === 'abcdefghi' && a.first === '[["1",null]]' && a.second === a.first && a.all === '[["1",null],["2",null],["3",null]]' && a.held === 6 && a.after === 0 && a.open === 0,
    'what waits goes in its order; each frame is said taken once the pipe has ALL of it, not before; with nothing waiting no file stays open', a);
  const EARLY = MUT.load(ROADS, anchored(roadsSrc, "      if (q.length === 1) go();\n", "      if (q.length === 1) go();\n      done();\n", 'said taken at the hand-in'), 'early');
  const b = inTurn(EARLY);
  ok(b.first !== '[["1",null]]', 'RED (said taken at the hand-in, in a copy): frames the pipe has not taken are said taken', b);
  // the pauses: longer while nothing goes, short again once a byte does; a table with no room for one more open file is waited for too
  const P = pipeOf(0), f = P.feed(AR); let took = 0;
  f.put(Buffer.from('ab'), (c) => { if (!c) took++; }); for (let i = 0; i < 8; i++) P.tick();
  const slow = P.waits.slice(); P.room = 1; P.tick(); const again = P.waits.at(-1);
  P.room = 9; P.code = 'EMFILE'; P.tick(); const full = took; P.code = null; P.tick();
  ok(slow.every((x, i) => x === AR.INPUT_WAITS[Math.min(i, AR.INPUT_WAITS.length - 1)]) && again === AR.INPUT_WAITS[0] && full === 0 && took === 1 && P.text() === 'ab',
    `it is offered again after ${AR.INPUT_WAITS.join(', ')} ms, no longer; one byte taken makes the pause short again; a full file table (EMFILE) loses nothing`, { slow, again, full, took });
  // an end: nobody reads that pipe any more, in the middle of the second frame
  const Q = pipeOf(5), g = Q.feed(AR), ends = [];
  for (const w of ['abc', 'defg', 'hi']) g.put(Buffer.from(w), (c, n) => ends.push([c, n]));
  Q.code = 'EPIPE'; Q.tick();
  ok(JSON.stringify(ends) === '[[null,null],["EPIPE",2],["EPIPE",0]]' && Q.open === 0 && Q.idle === 2 && Q.due === null, 'nobody reads it any more: each frame that waits is said lost, with the bytes of it that went; its file is closed, nothing is tried again', { ends, open: Q.open, idle: Q.idle });
  const R = pipeOf(0), h = R.feed(AR), over = []; h.put(Buffer.from('abc'), (c, n) => over.push([c, n])); h.end();
  ok(JSON.stringify(over) === '[["over",0]]' && R.open === 0 && R.idle === 1, 'its program is over: what waits is said so at once', over);
  // the bound behind the links' windows
  const bound = (lib) => { const B = pipeOf(0), k = B.feed(lib, 8), out = []; for (const w of ['abcd', 'efgh', 'i']) k.put(Buffer.from(w), (c) => out.push(c || 'taken')); const refused = out.slice(), held = k.held; B.room = 99; B.tick(); return { refused, held, out, text: B.text() }; };
  const c = bound(AR), NOBOUND = MUT.load(ROADS, anchored(roadsSrc, "      if (q.length && held + buf.length > max) { done('input-full', 0); return; }\n", '', 'no bound'), 'nobound'), d = bound(NOBOUND);
  ok(c.refused.join() === 'input-full' && c.held === 8 && c.text === 'abcdefgh' && c.out.join() === 'input-full,taken,taken', 'past its bound the NEW frame is refused by name, and what waited before it still goes, whole', c);
  ok(!d.refused.length && d.held === 9, 'RED (no bound, in a copy): it grows', d);
  ok(AR.INPUT_MAX >= 2 * INITIAL_WINDOW, `the bound (${AR.INPUT_MAX}) is wider than a link's window (${INITIAL_WINDOW}): a sender that waits for its credit never meets it`);
}

// ── the bundles: the tree's, and two with the agent's lines changed in the build ──
const AGENT = path.join(REPO, 'src/agentd/agentd.js'), agentSrc = fs.readFileSync(AGENT, 'utf8');
const RELEASE_WRITE = `    try {
      const inFd = fs.openSync(this._paths(t.sid).fifo, 'r+');
      fs.writeSync(inFd, buf);
      fs.closeSync(inFd);
    } catch { }
    mux.credit(chan, buf.length);
`;   // stale-pins: kept (the release's write, planted back)
const w0 = agentSrc.indexOf('    const { sid } = t, back = () => {'), w1 = agentSrc.indexOf('    return true;\n  },\n  detachAll(mux) {', w0);
if (w0 < 0 || w1 < 0) throw new Error("ANCHOR GONE: the agent's writeStdin — move the RED with the product lines");
const bundleOf = async (name, src = null) => {
  const outfile = path.join(T, name + '.js');
  await require('esbuild').build({ entryPoints: [AGENT], bundle: true, platform: 'node', external: ['node-pty', 'xlsx'], preserveSymlinks: true, outfile, logLevel: 'error', plugins: src === null ? [] : [{ name: 'red', setup(b) { b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]agentd\.js$/ }, () => ({ contents: src, loader: 'js' })); } }] });
  return fs.readFileSync(outfile, 'utf8');
};
const [SRC, SRC_RELEASE, SRC_NOEND] = await Promise.all([bundleOf('agent'), bundleOf('agent-release', agentSrc.slice(0, w0) + RELEASE_WRITE + agentSrc.slice(w1)),
  bundleOf('agent-noend', anchored(agentSrc, '      this._feeds.get(sid)?.end();   // B-4f35: nothing waits for a program that is over', '      // ', 'the end at the exit'))]);
const VERSION = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(SRC) || [])[1];
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME

/** one agent of its own root, up and answering → { state, link() } */
const agent = async (name, src = SRC) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const word = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time
  fs.writeFileSync(path.join(state, 'token'), word, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  const at = await until(() => { try { const p = fs.readFileSync(path.join(state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } }, 10000);
  const link = async () => {
    const s = net.connect({ path: at }), said = [], got = new Map();
    await new Promise((res, rej) => { s.once('connect', res); s.once('error', rej); });
    const mux = new Mux(s, { onControl: (m) => said.push(m), onData: (ch, b) => { got.set(ch, Buffer.concat([got.get(ch) || Buffer.alloc(0), b])); mux.credit(ch, b.length); }, onDead: () => { } });
    const heard = (pred, ms = 10000) => until(() => said.find(pred), ms);
    mux.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: word });
    const ack = await heard((m) => m.op === 'hello-ack');
    const sent = new Map();
    return {
      ack, said, lostSaid: () => said.filter((m) => m.op === 'input-lost'), text: (ch) => (got.get(ch) || Buffer.alloc(0)).toString('latin1'),
      send: (ch, b) => { sent.set(ch, (sent.get(ch) || 0) + b.length); return mux.data(ch, b); },
      /** what the agent gave back of what this side sent: the bytes it says it took */
      credited: (ch) => (mux._sendWin.get(ch) ?? INITIAL_WINDOW) - INITIAL_WINDOW + (sent.get(ch) || 0) - mux.queued(ch),
      ping: (ms) => mux.ping(ms),
      open: async (ch, sid, script, ...args) => {
        mux.control({ op: 'open-pipe-session', chan: ch, sid, cmd: '/bin/sh', args: ['-c', script, 'sh', ...args], cwd: HOMEN, env: {}, offset: 0 });
        const m = await heard((x) => (x.op === 'pipe-session-open' || x.op === 'session-error') && x.chan === ch);
        if (m && m.pid) { const id = idOf(m.pid); if (id) started.push(id); }
        return m;
      },
    };
  };
  return { name, state, link, at, word };
};
const frames = (n, size, tag) => Array.from({ length: n }, (_, i) => Buffer.from(`${tag}${i}:`.padEnd(size - 1, String.fromCharCode(97 + (i % 26))) + '\n', 'latin1'));
/** the second conversation is asked an echo, and its link a ping, `ms` at most each → { echo, pong }: how long each took, null = not answered in that time */
const others = async (L, ch, word, ms) => {
  const t0 = Date.now(); let echo = null, pong = null;
  L.send(ch, Buffer.from(word + '\n'));
  await Promise.all([until(() => L.text(ch).includes(word), ms).then((v) => { if (v) echo = Date.now() - t0; }), L.ping(ms).then((v) => { if (v) pong = Date.now() - t0; })]);
  return { echo, pong };
};
const SLOW = 'echo up; while [ ! -e "$1" ]; do sleep 0.05; done; exec cat';   // it reads nothing before its flag stands; then it echoes all it was handed
const HOLD = 2500;

const s1 = async (d) => {
  const [L, O] = await Promise.all([d.link(), d.link()]), flag = path.join(T, d.name + '.go');
  await L.open(2, 'slow', SLOW, flag); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('up') && O.text(2).includes('up'), 10000);
  const before = await others(O, 2, 'before', HOLD), F = frames(4, 32768, 'f');
  for (const f of F) L.send(2, f);
  await sleep(50);
  const during = await others(O, 2, 'during', HOLD), given = L.credited(2);
  const t0 = Date.now(); fs.writeFileSync(flag, '');
  const whole = 'up\n' + Buffer.concat(F).toString('latin1');
  await until(() => L.text(2).length >= whole.length && O.text(2).includes('during'), 10000);
  return { before, during, given, sent: F.length * 32768, afterFlag: Date.now() - t0, otherCame: O.text(2).includes('during'), inOrder: L.text(2) === whole, givenAtEnd: L.credited(2) };
};
const s2 = async (d) => {
  const [L, O] = await Promise.all([d.link(), d.link()]);
  await L.open(2, 'over', 'echo up'); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('_remote_exit') && O.text(2).includes('up'), 10000);
  const small = Buffer.from('one line\n'), large = frames(1, 131072, 'g')[0]; L.send(2, small); L.send(2, large); await sleep(50);
  const during = await others(O, 2, 'during', HOLD), given = L.credited(2);
  // what lies in that pipe: read by the suite, never waiting itself (a held writer goes on by it alone)
  let lay = 0; const fifo = path.join(d.state, 'sessions', 'over.in');
  const empty = () => { try { const fd = fs.openSync(fifo, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK), b = Buffer.alloc(65536); try { for (;;) { const n = fs.readSync(fd, b, 0, b.length, null); if (!(n > 0)) break; lay += n; } } catch { } fs.closeSync(fd); } catch { } };
  await until(() => { empty(); return O.text(2).includes('during'); }, 10000);
  return { during, given, sent: small.length + large.length, lay, lost: L.lostSaid().length };
};
const SHUTS = 'echo up; read x; echo "got $x"; exec 0<&-; echo shut; while [ ! -e "$1" ]; do sleep 0.05; done; echo on; exec sleep 30';   // it takes one line, closes its input and lives
const s3 = async (d) => {
  const [L, O] = await Promise.all([d.link(), d.link()]), flag = path.join(T, d.name + '.go');
  await L.open(2, 'shuts', SHUTS, flag); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('up') && O.text(2).includes('up'), 10000);
  L.send(2, Buffer.from('one\n')); await until(() => L.text(2).includes('shut\n'), 10000);
  L.send(2, Buffer.from('two\n')); await until(() => L.lostSaid().length, 1000); L.send(2, Buffer.from('three\n'));
  const during = await others(O, 2, 'during', HOLD), given = L.credited(2);
  fs.writeFileSync(flag, ''); const goesOn = !!(await until(() => L.text(2).includes('on\n'), 10000));
  return { during, given, lost: L.lostSaid(), goesOn };
};
const LEAVES = 'echo up; exec 3<&0; sleep 30 <&3 & echo "kept $!"; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0';   // it ends, and a program it started keeps its pipe open
const s4 = async (d) => {
  const L = await d.link(), flag = path.join(T, d.name + '.go');
  await L.open(2, 'leaves', LEAVES, flag); await until(() => /kept \d+/.test(L.text(2)), 10000);
  const id = idOf(Number((/kept (\d+)/.exec(L.text(2)) || [])[1])); if (id) started.push(id);
  for (const f of frames(4, 32768, 'k')) L.send(2, f);
  await until(() => L.credited(2) >= 65536, 1000); const before = L.credited(2);
  fs.writeFileSync(flag, ''); await until(() => L.text(2).includes('_remote_exit'), 10000);
  await until(() => L.credited(2) >= 131072, 1000);
  return { kept: !!id, before, after: L.credited(2), lost: L.lostSaid().length };
};

console.log("§2 the agent's own bundle: a second conversation and the agent's ping beside each scene");
const [A, B, C, D, A0, B0, C0, D0] = await Promise.all([['reads-nothing'], ['has-ended'], ['shuts-input'], ['leaves-one'], ['red-1', SRC_RELEASE], ['red-2', SRC_RELEASE], ['red-3', SRC_RELEASE], ['red-4', SRC_NOEND]].map(([n, src]) => agent(n, src || SRC)));
const [m1, m2, m3, m4, r1, r2, r3, r4] = await Promise.all([s1(A), s2(B), s3(C), s4(D), s1(A0), s2(B0), s3(C0), s4(D0)]);
const quick = (x) => x.echo !== null && x.pong !== null;
ok(quick(m1.before) && quick(r1.before), `(the scene of ①: the second conversation answers before the frames: ${m1.before.echo} ms, the RED's ${r1.before.echo} ms)`, [m1.before, r1.before]);
ok(quick(m1.during), `① a program that reads nothing holds nobody else: the second conversation answers (${m1.during.echo} ms), the agent's ping too (${m1.during.pong} ms)`, m1);
ok(m1.given < m1.sent, `① its sender is given back what the program's pipe took and no more (${m1.given} of ${m1.sent})`, m1);
ok(m1.inOrder && m1.givenAtEnd === m1.sent, '① it reads again: every byte came, in order, and all of it is given back', m1);
ok(!quick(r1.during) && r1.otherCame, `RED ① (the release's write): in ${HOLD} ms neither answers; both do once that program reads`, r1);
ok(quick(m2.during) && m2.given === m2.sent && m2.lay === 0 && m2.lost === 0, `② a program that has ended: one large frame holds nobody (${m2.during.echo} ms, ${m2.during.pong} ms); nothing is written to its pipe, all of it is given back, and its own last line is what says it`, m2);
ok(!quick(r2.during) && r2.lay > 0, `RED ② (the release's write): nobody is answered until something reads that pipe empty (the suite: ${r2.lay} bytes)`, r2);
ok(quick(m3.during) && m3.goesOn, `③ a program that lives and has closed its input: the second conversation and the ping answer (${m3.during.echo} ms, ${m3.during.pong} ms), its output goes on`, m3);
ok(m3.given === 4 && m3.lost.length === 1 && m3.lost[0].taken === 4 && m3.lost[0].code === 'ENXIO' && m3.lost[0].chan === 2, '③ what it can never be handed is not given back; one word says it, once, with the bytes it did take (4: the line it read)', m3);
ok(r3.given > 4 && !r3.lost.length, `RED ③ (the release's write): ${r3.given} given back as taken, nothing said`, r3);
ok(m4.kept && m4.before < 131072 && m4.after === 131072 && m4.lost === 0, '④ a program that ends while one it left behind holds its pipe open: what waited is over with it, given back at its exit', m4);
ok(r4.kept && r4.after < 131072, `RED ④ (nothing at the exit): it goes on waiting (${r4.after} of 131072 given back)`, r4);
{ const L = await A.link(); ok((L.ack.capabilities || []).includes('input-lost'), "the agent says in its hello that it can say the word: 'input-lost'", L.ack.capabilities); }

// ── §3 THE HUB'S OWN ROAD ──
console.log("§3 the hub's own road: client, bridge, attach, that agent");
{
  const CLIENT = 'src/agentd/client.js', clientSrc = fs.readFileSync(path.join(REPO, CLIENT), 'utf8');
  const l0 = clientSrc.indexOf("                if (m.op === 'input-lost') {"), l1 = clientSrc.indexOf('\n', l0) + 1;
  if (l0 < 0) throw new Error("ANCHOR GONE: the client's branch for 'input-lost' — move the RED with the product line");
  const OLDER = MUT.load(CLIENT, clientSrc.slice(0, l0) + clientSrc.slice(l1), 'older-hub');
  const { DeviceManager } = require(path.join(REPO, CLIENT)), { DialSessionBridge } = require(path.join(REPO, 'src/dial-session-bridge.js'));
  const hub = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, token: C.word })); });
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  const ends = [];
  const road = async (sid, DM) => {
    const flag = path.join(T, sid + '.go'), log = [], dataDir = path.join(T, sid + '-data'); fs.mkdirSync(dataDir, { recursive: true });
    const dm = new DM({ dataDir, bundlePath: path.join(T, 'agent.js'), version: VERSION, log: (l) => log.push(String(l)), transport: { kind: 'stream', hostToken: C.word, getStream: () => net.connect({ path: C.at }) } });
    const bridge = new DialSessionBridge({ deviceForDial: async () => dm, hostTokenFor: () => C.word, log: () => { } });
    const port = await bridge.ensure({ sid, deviceId: 'd-' + sid }), f = path.join(T, sid + '.json');
    fs.writeFileSync(f, JSON.stringify({ tcp: { port }, hub: { port: hub.address().port }, sid, version: VERSION, spawn: { cmd: '/bin/sh', args: ['-c', 'echo "me $$"; ' + SHUTS, 'sh', flag], cwd: HOMEN, env: {} } }), { mode: 0o600 });
    const attach = (offset) => {
      const c = spawn(process.execPath, [path.join(REPO, 'src/agentd/attach-cli.js'), '--config', f, '--offset', String(offset)], { env: { PATH: process.env.PATH, HOME: HOMEN, VIBESPACE_SESSION_TOKEN: 'fixture' }, stdio: ['pipe', 'pipe', 'pipe'] });
      kids.push(c); const o = { c, out: '', err: '', bytes: 0 }; c.stdout.on('data', (d) => { o.out += d; o.bytes += d.length; }); c.stderr.on('data', (d) => { o.err += d; }); c.stdin.on('error', () => { });
      return o;
    };
    ends.push(() => { try { bridge.close(sid); } catch { } try { dm.stop?.(); } catch { } });
    const one = attach(0); await until(() => /me \d+\nup\n/.test(one.out), 10000);
    const id = idOf(Number((/me (\d+)/.exec(one.out) || [])[1])); if (id) started.push(id);
    one.c.stdin.write('one\n'); await until(() => one.out.includes('shut\n'), 10000);
    one.c.stdin.write('two\n'); await until(() => one.c.exitCode !== null, 1500);
    const said = { exit: one.c.exitCode, err: one.err.split('\n').filter((x) => /input lost|no longer takes/.test(x)), log: log.filter((x) => /did not reach its program/.test(x)).length };
    fs.writeFileSync(flag, '');
    const on = one.c.exitCode === null ? one : attach(one.bytes);
    said.goesOn = !!(await until(() => on.out.includes('on\n'), 10000));
    return said;
  };
  const [now, older] = await Promise.all([road('road', DeviceManager), road('road-older', OLDER.DeviceManager)]);
  ok(now.exit === 6 && now.err[0] === '[agentd-attach] input lost after byte 4' && /still runs: end the conversation and resume it/.test(now.err.at(-1) || '') && now.log === 1,
    'the word goes the whole way: the attach says after which byte its program took nothing more, then why in plain words, and ends to come back; the hub writes it down once', now);
  ok(now.goesOn, 'the attach that comes back reads the rest of what that program says', now);
  ok(older.exit === null && !older.err.length && older.log === 0 && older.goesOn, 'RED (the client without its branch, the reader of an OLDER hub): the word is passed by, nothing is said, and the conversation goes on as today', older);
  for (const e of ends) e();
  await new Promise((r) => hub.close(r));
}
report();
