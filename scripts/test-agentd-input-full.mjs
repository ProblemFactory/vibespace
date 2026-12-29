#!/usr/bin/env node
// test-agentd-input-full — A PROGRAM THAT DOES NOT READ ITS INPUT HOLDS NOBODY ELSE (row B-4f35, 主开发 r16925 / r16949). The device agent hands a
// conversation's input to its program through a pipe; a pipe holds little (64 KiB on Linux, 8 KiB for a user who has many open), and the release
// wrote it with a write that waits, on the agent's one loop: every conversation of that machine stood still with it, and what could not arrive was
// given back as taken.
//  §1 THE FEED ALONE (src/agentd/attach-roads.js inputFeed) over a stand-in pipe: order, what is given back and when, its pauses, its bound, its ends;
//     the frames of §2 in a pipe of each size a machine gives; and when a scene of §2 may read what an agent gave back (allRead).
//  §2 THE AGENT's BUILT bundle (esbuild, as test-agentd-debts): daemons of their own roots and HOME, the hub's links stand-ins on each socket,
//     the programs sh and cat, never an agent program. In each scene a SECOND conversation is asked an echo and the agent its own ping:
//     ① the program reads nothing · ② it has ended, one large frame · ③ it lives and has closed its input · ④ it ends while a program it
//     left behind holds its pipe open · ⑤ the same, the program one an EARLIER agent started, opened again or gone back into (no start asked) ·
//     ⑥ more than the agent's bound waits · ⑦ the same, and the program ends · ⑧ it has ended and nobody collects it (its agent stands still) ·
//     ⑨ a link goes in the middle of a line, and another comes · ⑩ (row B-4816) ⑥ by an attach that has a name: what was refused is not counted as arrived.
//     RED: the release's write in a second bundle (①②③); the end at the exit cut (④⑤); nobody watching the one gone back into (⑤); the word said
//     before what waited has gone (⑥); what was refused never given back (⑦); its pid taken for its life (⑧); the lines joined (⑨); what was refused counted (⑩).
//  §3 THE HUB'S OWN ROAD, whole: the real client (src/agentd/client.js), the real bridge, the real attach as a child of its own, that agent: the
//     word reaches the attach, which says after which byte and comes back. RED: the client without its branch, the reader of an OLDER hub: the
//     word is passed by, the conversation goes on. And an input given BEFORE the attach has opened arrives (RED: the release's attach, which reads
//     at once); at its end it says how much of it went on the link: none where it never opened, or met an ended conversation; what a link held back is
//     not counted (RED: all it read); a hub that leaves a channel no machine will ever read closes it (RED: it waits). A program that ENDS with words on the way: the
//     attach says that it is over and reads on to its last line (RED: that word not heard, or not said on: «It still runs»).
// What the wrapper does with that byte: scripts/test-wrapper-input-gone.mjs (7). Every wait is bounded on what happened.
// Run: node scripts/test-agentd-input-full.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { Duplex } from 'node:stream';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait, anchored, deadPort } from './scratch.mjs';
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

// HOW MUCH A PIPE HOLDS IS THE MACHINE'S: 65536 bytes, or two pages (8192; one before Linux 5.14) for a user who has many pipes open (man 7 pipe,
// pipe-user-pages-soft): a hub with many conversations is such a user. So no scene here leans on 64 KiB: a frame is one page, which the smallest
// pipe takes whole, and a scene sends twice what the largest holds. (12-25: frames of 32768 were red on such a machine alone, none of them ever taken
// whole.) §2 with the old frames is no red where pipes are large, and no pipes are opened to force it: they would be taken from everybody who runs
// as this user. That red is §1's, over the stand-in pipe, on every machine: it reads these same numbers.
const FRAME = 4096, PIPES = [4096, 8192, 65536], MANY = 2 * PIPES.at(-1) / FRAME, BOUND = 24 * FRAME, WINDOW = INITIAL_WINDOW / FRAME;   // frames: of a scene, of a whole window · bytes: the small agent's bound

/** THE OTHER END HAS HANDLED ALL THAT THIS SIDE SENT, and what it gave back for it is here: the answer to a ping that stands in line behind it.
 *  A ping into a socket that still holds bytes over its mark says «false» at once, though it goes out behind them (12-25: ⑥ read what a pipe had taken
 *  at that moment, half of it, and was red once on a machine with much to do). So the socket is let out first. → false = not in that time */
const allRead = async (sock, mux, ms) => { const end = Date.now() + ms; while (sock.writableLength > 0 && Date.now() < end) await sleep(5); return mux.ping(Math.max(1, end - Date.now())); };
const askings = [];   // [agent, answer] of each one in §2: one that was not answered is a scene that did not form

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
  const EARLY = MUT.load(ROADS, anchored(roadsSrc, "      if (first) go();\n", "      if (first) go();\n      done();\n", 'said taken at the hand-in'), 'early');
  const b = inTurn(EARLY);
  ok(b.first !== '[["1",null]]', 'RED (said taken at the hand-in, in a copy): frames the pipe has not taken are said taken', b);
  // the pauses: longer while nothing goes, short again once a byte does; a table with no room for one more open file is waited for too
  const P = pipeOf(0), f = P.feed(AR); let took = 0;
  f.put(Buffer.from('ab'), (c) => { if (!c) took++; }); for (let i = 0; i < 8; i++) P.tick();
  const slow = P.waits.slice(); P.room = 1; P.tick(); const again = P.waits.at(-1);
  P.room = 9; P.code = 'EMFILE'; P.tick(); const full = took; P.code = null; P.tick();
  ok(slow.every((x, i) => x === AR.INPUT_WAITS[Math.min(i, AR.INPUT_WAITS.length - 1)]) && again === AR.INPUT_WAITS[0] && full === 0 && took === 1 && P.text() === 'ab',
    `it is offered again after ${AR.INPUT_WAITS.join(', ')} ms, no longer; one byte taken makes the pause short again; a full file table (EMFILE) loses nothing`, { slow, again, full, took });
  // the scenes' bytes, cut into frames of `size`, into a pipe that holds `room` and is read empty in each pause → what is given back before the first pause, and in all; the pauses
  const into = (room, size) => { const P = pipeOf(room), k = P.feed(AR), out = { first: 0, all: 0 }; for (let i = 0; i < MANY * FRAME / size; i++) k.put(Buffer.alloc(size, 120), (c) => { if (!c) out.all += size; }); out.first = out.all; while (P.due) { P.room = room; P.tick(); } return { ...out, came: P.text().length, waits: P.waits }; };
  const each = PIPES.map((room) => into(room, FRAME)), old = PIPES.map((room) => into(room, 32768));
  ok(each.every((x, i) => x.first === PIPES[i] && x.all === MANY * FRAME && x.came === x.all && x.waits.length === x.all / PIPES[i] - 1 && x.waits.every((ms) => ms === AR.INPUT_WAITS[0])),
    `a pipe of ${PIPES.join(', ')} bytes: of the scenes' frames each takes what it holds and not all, and that much is given back; the rest goes on by one such piece a pause of ${AR.INPUT_WAITS[0]} ms`, each);
  ok(old.map((x) => x.first).join() === '0,0,65536' && old.every((x) => x.came === MANY * FRAME), 'RED (frames of 32768, as §2 had them): a small pipe takes none of them whole, so nothing is given back, and that is right; only the large one gives back as much as ever', old);
  // an end: nobody reads that pipe any more, in the middle of the second frame
  const Q = pipeOf(5), g = Q.feed(AR), ends = [];
  for (const w of ['abc', 'defg', 'hi']) g.put(Buffer.from(w), (c, n) => ends.push([c, n]));
  Q.code = 'EPIPE'; Q.tick();
  ok(JSON.stringify(ends) === '[[null,null],["EPIPE",2],["EPIPE",0]]' && Q.open === 0 && Q.idle === 2 && Q.due === null, 'nobody reads it any more: each frame that waits is said lost, with the bytes of it that went; its file is closed, nothing is tried again', { ends, open: Q.open, idle: Q.idle });
  const R = pipeOf(0), h = R.feed(AR), over = []; h.put(Buffer.from('abc'), (c, n) => over.push([c, n])); h.end();
  ok(JSON.stringify(over) === '[["over",0]]' && R.open === 0 && R.idle === 1, 'its program is over: what waits is said so at once', over);
  // …a line that is open, nothing waiting behind it: its end closes the row as well
  const openEnd = (lib) => { const P = pipeOf(9), k = P.feed(lib), said = []; k.put(Buffer.from('ab'), (c) => said.push(c || 'taken'), {}); const before = P.idle; k.end(); return { said: said.join(), before, after: P.idle }; };
  const STAYS = MUT.load(ROADS, anchored(roadsSrc, ' if (q.length || open !== null) over(code); }', ' if (q.length) over(code); }', 'the end of an open line'), 'stays'), oe = openEnd(AR), oe0 = openEnd(STAYS);
  ok(oe.said === 'taken' && oe.before === 0 && oe.after === 1, 'a program that is over in the middle of a line, nothing waiting: its feed goes too', oe);
  ok(oe0.after === 0, 'RED (only what waits ended, in a copy): the feed stays for good', oe0);
  // a sender that went in the middle of a line, and another after it
  const torn = (lib) => { const P = pipeOf(6), k = P.feed(lib), A = {}, B = {}, said = []; for (const [w, from] of [['one\ntw', A], ['o\n', A], ['thr', A], ['four\n', B], ['five\n', A]]) k.put(Buffer.from(w), (c) => said.push(c || w.length), from); P.room = 99; P.tick(); return { text: P.text(), said: said.join(), held: k.held, idle: P.idle, open: P.open }; };
  const JOINS = MUT.load(ROADS, anchored(roadsSrc, "      if (open !== null && open !== from && buf[0] !== 10) { q.push({ buf: LINE_END, at: 0, done() { } }); held += LINE_END.length; }\n", '', 'no line end between them'), 'joins'), t = torn(AR), j = torn(JOINS);
  ok(t.text === 'one\ntwo\nthr\nfour\nfive\n' && t.said === '6,2,3,5,5' && t.held === 0 && t.idle === 1 && t.open === 0, "a sender that went in the middle of a line, then another: a line end between them, in nobody's count; the line one sender goes on with stays whole", t);
  ok(j.text === 'one\ntwo\nthrfour\nfive\n', "RED (no line end, in a copy): the next one's line joins it", j);
  const bare = (lib) => { const P = pipeOf(99), k = P.feed(lib), A = {}, B = {}; k.put(Buffer.from('thr'), () => { }, A); k.put(Buffer.from('\nfour\n'), () => { }, B); return { text: P.text(), idle: P.idle }; };
  const TWO = MUT.load(ROADS, anchored(roadsSrc, ' && buf[0] !== 10', '', 'a frame that begins with a line end'), 'two'), ba = bare(AR), ba0 = bare(TWO);
  ok(ba.text === 'thr\nfour\n' && ba.idle === 1, 'a next sender whose frame begins with a line end ends that line with it: no second one', ba);
  ok(ba0.text === 'thr\n\nfour\n', 'RED (not looked at, in a copy): an empty line between them', ba0);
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
const w0 = agentSrc.indexOf('    const { sid } = t, mine = () => '), w1 = agentSrc.indexOf('    return true;\n  },\n  detachAll(mux) {', w0);
if (w0 < 0 || w1 < 0) throw new Error("ANCHOR GONE: the agent's writeStdin — move the RED with the product lines");
const bundleOf = async (name, src = null, roads = null) => {
  const outfile = path.join(T, name + '.js');
  await require('esbuild').build({ entryPoints: [AGENT], bundle: true, platform: 'node', external: ['node-pty', 'xlsx'], preserveSymlinks: true, outfile, logLevel: 'error', plugins: [{ name: 'red', setup(b) {
    if (src !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]agentd\.js$/ }, () => ({ contents: src, loader: 'js' }));
    if (roads !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]attach-roads\.js$/ }, () => ({ contents: roads, loader: 'js' }));
  } }] });
  return fs.readFileSync(outfile, 'utf8');
};
// ⑤ the agent looks after a program it did not start every 4 s: here every 200 ms · ⑥ its bound: here BOUND, less than half of a link's window
const WATCH = anchored(agentSrc, '    }, 4000);\n    if (t.unref) t.unref();\n    this._adoptWatch.set(sid, t);\n', '    }, 200);\n    if (t.unref) t.unref();\n    this._adoptWatch.set(sid, t);\n', 'the watch over an adopted program');
const SMALL = anchored(roadsSrc, 'const INPUT_MAX = 2 * 1024 * 1024;', `const INPUT_MAX = ${BOUND};`, 'a small bound');
const [SRC, SRC_RELEASE, SRC_WATCH, SRC_WATCH_NOEND, SRC_SMALL, SRC_SMALL_ATONCE, SRC_NOEND, SRC_WATCH_BACK, SRC_SMALL_KEEPS, SRC_WATCH_ZOMBIE, SRC_JOINS] = await Promise.all([bundleOf('agent'), bundleOf('agent-release', anchored(agentSrc.slice(0, w0), 'existing: true, exited: m.exited }; // drain-only', 'existing: true }; // drain-only', 'an open that says it has ended') + RELEASE_WRITE + agentSrc.slice(w1)),
  bundleOf('agent-watch', WATCH), bundleOf('agent-watch-noend', anchored(WATCH, '      this._feeds.get(sid)?.end();   // B-4f35: as at the end of a child of its own, below\n', '', "the end at an adopted program's end")),
  bundleOf('agent-small', agentSrc, SMALL), bundleOf('agent-small-atonce', anchored(agentSrc, 'if (t.full && !t.lost && !t.waits) say(', 'if (t.full && !t.lost) say(', 'the word before what waited has gone'), SMALL),
  bundleOf('agent-noend', anchored(agentSrc, '      this._feeds.get(sid)?.end();   // B-4f35: nothing waits for a program that is over', '      // ', 'the end at the exit')),
  bundleOf('agent-watch-back', anchored(WATCH, 'if (m && m.childPid && m.exited === undefined) this._adopt(sid, m);', '', 'the watch over a program gone back into')), bundleOf('agent-small-keeps', anchored(anchored(agentSrc, '      if (over) { back(t.owed); t.owed = 0; }\n', '', 'what was refused given back at the end'), 't.full = true; if (row) row.arrived -= buf.length; }', 't.full = true; }', 'what was refused never arrived'), SMALL),   // the REDs of ⑦ and of ⑩: only ⑩ has a name
  bundleOf('agent-watch-zombie', anchored(WATCH, " && seen.v !== 'zombie'", '', 'one that has ended and is not collected')), bundleOf('agent-joins', anchored(agentSrc, '      if (code) keep(buf.length); else back(buf.length);\n    }, t);', '      if (code) keep(buf.length); else back(buf.length);\n    });', 'whose frame it is'))]);
const VERSION = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(SRC) || [])[1];
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME

/** one agent of its own root, up and answering → { state, link() } */
const agent = async (name, src = SRC) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const word = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time
  fs.writeFileSync(path.join(state, 'token'), word, { mode: 0o600 });
  let c, at;
  const up = async () => {
    c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
    c.unref(); kids.push(c);
    at = await until(() => { try { const p = fs.readFileSync(path.join(state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } }, 10000);
  };
  await up();
  /** this agent ends without a word, by the suite's own handle, and a new one of the same root takes over what it finds. `still`: it stands still instead (stopped), so it collects none of its programs that end */
  // the number of each program it started is on the disk first: it is written behind the start's answer (row B-a89e), and an agent that is killed or stopped before that leaves «not known»
  const told = () => { try { const dir = path.join(state, 'sessions'); return fs.readdirSync(dir).filter((n) => n.endsWith('.json')).every((n) => { const m = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); return !!m.childPid || m.exited !== undefined; }); } catch { return false; } };
  const again = async (still = false) => { if (!await until(told, 10000)) throw new Error('the scene never formed: a program\'s number did not reach the disk'); const old = c, end = new Promise((r) => old.once('exit', r)); old.kill(still ? 'SIGSTOP' : 'SIGKILL'); if (still) { try { fs.unlinkSync(path.join(state, 'agentd.lock')); } catch { } } else await end; try { fs.unlinkSync(at); } catch { } try { fs.unlinkSync(path.join(state, 'socket-path')); } catch { } await up(); };
  const link = async () => {
    const s = net.connect({ path: at }), said = [], got = new Map();
    await new Promise((res, rej) => { s.once('connect', res); s.once('error', rej); });
    const mux = new Mux(s, { onControl: (m) => said.push(m), onData: (ch, b) => { got.set(ch, Buffer.concat([got.get(ch) || Buffer.alloc(0), b])); mux.credit(ch, b.length); }, onDead: () => { }, heartbeat: false });   // no ping but the suite's own: an answer is to one of these
    const heard = (pred, ms = 10000) => until(() => said.find(pred), ms);
    mux.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: word });
    const ack = await heard((m) => m.op === 'hello-ack');
    const sent = new Map(), opens = async (ch, sid, input, script, ...args) => {
      mux.control({ op: 'open-pipe-session', chan: ch, sid, cmd: '/bin/sh', args: ['-c', script, 'sh', ...args], cwd: HOMEN, env: {}, offset: 0, ...(input ? { input } : {}) });
      const m = await heard((x) => (x.op === 'pipe-session-open' || x.op === 'session-error') && x.chan === ch);
      if (m && m.pid) { const id = idOf(m.pid); if (id) started.push(id); }
      return m;
    };
    return {
      ack, said, lostSaid: () => said.filter((m) => m.op === 'input-lost'), text: (ch) => (got.get(ch) || Buffer.alloc(0)).toString('latin1'),
      send: (ch, b) => { sent.set(ch, (sent.get(ch) || 0) + b.length); return mux.data(ch, b); },
      /** what the agent gave back of what this side sent: the bytes it says it took */
      credited: (ch) => (mux._sendWin.get(ch) ?? INITIAL_WINDOW) - INITIAL_WINDOW + (sent.get(ch) || 0) - mux.queued(ch),
      ping: (ms) => mux.ping(ms), leave: () => s.destroy(), allRead: async () => { askings.push([name, await allRead(s, mux, LONG)]); },
      back: async (ch, sid) => { mux.control({ op: 'attach-pipe-session', chan: ch, sid, offset: 0 }); return heard((x) => (x.op === 'pipe-session-open' || x.op === 'session-error') && x.chan === ch); },   // a way back: no start is asked for
      open: (ch, sid, script, ...args) => opens(ch, sid, null, script, ...args), named: (...of) => opens(...of),   // `named`: an attach that has a name, and asks for the ones before it
    };
  };
  return { name, state, link, again, get at() { return at; }, word };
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
const HOLD = 2500, LONG = 20000;   // how long a RED's silence is watched; how long an answer that must come is waited for (a full machine)

const s1 = async (d, ms = LONG) => {
  const [L, O] = await Promise.all([d.link(), d.link()]), flag = path.join(T, d.name + '.go');
  await L.open(2, 'slow', SLOW, flag); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('up') && O.text(2).includes('up'), 10000);
  const before = await others(O, 2, 'before', LONG), F = frames(MANY, FRAME, 'f');
  for (const f of F) L.send(2, f);
  await until(() => L.credited(2) >= FRAME, 10000);   // its pipe takes what it holds, a page at the least: the rest is at the agent
  const during = await others(O, 2, 'during', ms), given = L.credited(2);
  const t0 = Date.now(); fs.writeFileSync(flag, '');
  const whole = 'up\n' + Buffer.concat(F).toString('latin1');
  await until(() => L.text(2).length >= whole.length && O.text(2).includes('during') && L.credited(2) >= F.length * FRAME, 10000);
  return { before, during, given, sent: F.length * FRAME, afterFlag: Date.now() - t0, otherCame: O.text(2).includes('during'), inOrder: L.text(2) === whole, givenAtEnd: L.credited(2) };
};
const s2 = async (d, ms = LONG) => {
  const [L, O] = await Promise.all([d.link(), d.link()]);
  await L.open(2, 'over', 'echo up'); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('_remote_exit') && O.text(2).includes('up'), 10000);
  const small = Buffer.from('one line\n'), large = frames(1, MANY * FRAME, 'g')[0];   // no pipe holds it
  L.send(2, small); L.send(2, large); await until(() => L.credited(2) >= small.length, 10000);
  const during = await others(O, 2, 'during', ms), sent = small.length + large.length; if (during.echo !== null) await until(() => L.credited(2) >= sent, ms); const given = L.credited(2);
  // what lies in that pipe: read by the suite, never waiting itself (a held writer goes on by it alone)
  let lay = 0; const fifo = path.join(d.state, 'sessions', 'over.in');
  const empty = () => { try { const fd = fs.openSync(fifo, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK), b = Buffer.alloc(65536); try { for (;;) { const n = fs.readSync(fd, b, 0, b.length, null); if (!(n > 0)) break; lay += n; } } catch { } fs.closeSync(fd); } catch { } };
  await until(() => { empty(); return O.text(2).includes('during'); }, 10000);
  const again = await O.open(3, 'over', 'echo up');
  return { during, given, sent, lay, lost: L.lostSaid(), ended: again && again.exited };
};
const SHUTS = 'echo up; read x; echo "got $x"; exec 0<&-; echo shut; while [ ! -e "$1" ]; do sleep 0.05; done; echo on; exec sleep 30';   // it takes one line, closes its input and lives
const s3 = async (d, ms = LONG) => {
  const [L, O] = await Promise.all([d.link(), d.link()]), flag = path.join(T, d.name + '.go');
  await L.open(2, 'shuts', SHUTS, flag); await O.open(2, 'other', 'echo up; exec cat');
  await until(() => L.text(2).includes('up') && O.text(2).includes('up'), 10000);
  L.send(2, Buffer.from('one\n')); await until(() => L.text(2).includes('shut\n'), 10000);
  L.send(2, Buffer.from('two\n')); await until(() => L.lostSaid().length || L.credited(2) > 4, LONG); L.send(2, Buffer.from('three\n'));
  const during = await others(O, 2, 'during', ms), given = L.credited(2);
  fs.writeFileSync(flag, ''); const goesOn = !!(await until(() => L.text(2).includes('on\n'), 10000));
  return { during, given, lost: L.lostSaid(), goesOn };
};
const LEAVES = 'echo up; exec 3<&0; sleep 30 <&3 & echo "kept $!"; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0';   // it ends, and a program it started keeps its pipe open
const s4 = async (d, ms = LONG, adopted = false, exitMs = 10000) => {
  let L = await d.link(); const flag = path.join(T, d.name + '.go'), CALM = 'echo up; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0';
  await L.open(2, 'leaves', LEAVES, flag); await until(() => /kept \d+/.test(L.text(2)), 10000);
  const id = idOf(Number((/kept (\d+)/.exec(L.text(2)) || [])[1])); if (id) started.push(id);
  let taken = null, back = null; if (adopted) { await L.open(3, 'calm', CALM, flag); await d.again(); L = await d.link(); taken = (await L.open(2, 'leaves', LEAVES, flag))?.existing === true; back = (await L.back(3, 'calm'))?.existing === true; }
  for (const f of frames(MANY, FRAME, 'k')) L.send(2, f);
  await until(() => L.credited(2) >= FRAME, 10000); await L.allRead(); const before = L.credited(2);
  fs.writeFileSync(flag, ''); await until(() => L.text(2).includes('_remote_exit'), 10000);
  await until(() => L.credited(2) >= MANY * FRAME, ms);
  if (adopted) await until(() => L.text(3).includes('_remote_exit'), exitMs);
  return { kept: !!id, taken, back, backEnd: L.text(3).includes('_remote_exit'), over: L.text(2).includes('_remote_exit'), before, after: L.credited(2), lost: L.lostSaid() };
};
const s7 = async (d, ms = LONG) => {   // the frames of ⑥, and that program ends without having read one
  const L = await d.link(), flag = path.join(T, d.name + '-7.go');
  await L.open(4, 'full-ends', 'echo up; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0', flag); await until(() => L.text(4).includes('up'), 10000);
  for (const f of frames(WINDOW, FRAME, 'e')) L.send(4, f);
  await until(() => L.credited(4) >= FRAME, 10000); await L.allRead(); const before = L.credited(4);
  fs.writeFileSync(flag, ''); await until(() => L.text(4).includes('_remote_exit'), 10000); await until(() => L.credited(4) >= INITIAL_WINDOW, ms);
  return { before, after: L.credited(4), over: L.text(4).includes('_remote_exit'), lost: L.lostSaid().filter((m) => m.chan === 4) };
};

const s8 = async (d, ms = LONG) => {   // its agent stands still, so nobody collects a program that ends; the next agent went back into it
  let L = await d.link(); const flag = path.join(T, d.name + '.go');
  await L.open(2, 'uncollected', 'echo up; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0', flag); await until(() => L.text(2).includes('up'), 10000);
  await d.again(true); L = await d.link(); const b = await L.back(2, 'uncollected'), birth = () => { try { return fs.readFileSync(`/proc/${b.pid}/stat`, 'utf8').split(') ')[1][0]; } catch { return null; } };
  fs.writeFileSync(flag, ''); const left = await until(() => birth() === 'Z', 10000); await until(() => L.text(2).includes('_remote_exit'), ms);
  return { back: b?.existing === true, left, still: birth() === 'Z', over: L.text(2).includes('_remote_exit') };
};
const s9 = async (d) => {   // one link goes in the middle of a line; another comes back to that conversation
  const L = await d.link(); await L.open(5, 'torn', 'echo up; exec cat'); await until(() => L.text(5).includes('up\n'), 10000);
  L.send(5, Buffer.from('half a li')); await until(() => L.text(5).includes('half a li'), 10000); L.leave();
  const M = await d.link(), b = await M.back(6, 'torn'); M.send(6, Buffer.from('whole\n')); await until(() => M.text(6).includes('whole\n'), 10000); await M.allRead();
  return { back: b?.existing === true, text: M.text(6), given: M.credited(6) };
};
const s10 = async (d) => {   // the frames of ⑥ by an attach that has a name; its link goes before the word is said, and the next one asks for it
  const L = await d.link(), flag = path.join(T, d.name + '-10.go'); await L.named(7, 'full-named', { name: 'n1' }, SLOW, flag); await until(() => L.text(7).includes('up'), 10000);
  for (const f of frames(WINDOW, FRAME, 'n')) L.send(7, f);
  await until(() => L.credited(7) >= FRAME, 10000); await L.allRead(); const took = L.credited(7), early = L.lostSaid().filter((m) => m.chan === 7).length; L.leave();
  const M = await d.link(), m = await M.named(8, 'full-named', { name: 'n2', asks: ['n1'] }, SLOW, flag);
  return { took, early, said: (m && m.inputs) || null };
};

const s6 = async (d) => {   // as many frames as a link's window holds: `took` = what the pipe took at once, by its size; BOUND of them wait at the agent, the next one is past its bound
  const L = await d.link(), flag = path.join(T, d.name + '.go'), F = frames(WINDOW, FRAME, 'q');
  await L.open(2, 'full', SLOW, flag); await until(() => L.text(2).includes('up'), 10000);
  for (const f of F) L.send(2, f);
  await until(() => L.credited(2) >= FRAME, 10000); await L.allRead(); const early = L.lostSaid().length, took = L.credited(2);
  fs.writeFileSync(flag, ''); await until(() => L.lostSaid().length && L.text(2).length >= 3 + took + BOUND, LONG);
  L.send(2, Buffer.from('after it\n')); await L.allRead(); await sleep(300);   // what must not come is given its time
  const text = L.text(2);
  return { early, took, lost: L.lostSaid(), came: text.length - 3, whole: text === 'up\n' + Buffer.concat(F).toString('latin1').slice(0, text.length - 3), given: L.credited(2) };
};

// ── when a scene of §2 may read what was given back: a socket whose far end takes nothing yet ──
{
  let takes = false, wait = null, read = 0, said = null;
  const near = new Duplex({ read() { }, write(b, _e, cb) { const go = () => { far.push(b); cb(); }; if (takes) go(); else wait = go; } }), far = new Duplex({ read() { }, write(b, _e, cb) { near.push(b); cb(); } });
  const mux = new Mux(near, { heartbeat: false }); new Mux(far, { heartbeat: false, onData: (_c, b) => { read += b.length; } });
  for (const f of frames(WINDOW, FRAME, 'h')) mux.data(2, f);
  const alone = [await mux.ping(LONG), read], asked = allRead(near, mux, LONG).then((v) => { said = [v, read]; });
  await sleep(20); const early = said; takes = true; wait(); await asked;
  ok(early === null && said[0] === true && said[1] === INITIAL_WINDOW, `a scene reads what was given back once the other end has handled all that was sent (${said[1]} of ${INITIAL_WINDOW}), not before`, { early, said });
  ok(alone[0] === false && alone[1] === 0, 'RED (a ping alone, taken for that): it says «false» at once, with nothing handled yet', alone);
}

console.log("§2 the agent's own bundle: a second conversation and the agent's ping beside each scene");
const [A, B, C, D, E, F6, A0, B0, C0, D0, E0, F0, E1, F1, Z, Z0, J0] = await Promise.all([['reads-nothing'], ['has-ended'], ['shuts-input'], ['leaves-one'], ['taken-over', SRC_WATCH], ['past-bound', SRC_SMALL],
  ['red-1', SRC_RELEASE], ['red-2', SRC_RELEASE], ['red-3', SRC_RELEASE], ['red-4', SRC_NOEND], ['red-5', SRC_WATCH_NOEND], ['red-6', SRC_SMALL_ATONCE], ['red-5b', SRC_WATCH_BACK], ['red-7', SRC_SMALL_KEEPS], ['uncollected', SRC_WATCH], ['red-8', SRC_WATCH_ZOMBIE], ['red-9', SRC_JOINS]].map(([n, src]) => agent(n, src || SRC)));
const [m1, m2, m3, m4, m5, m6, r1, r2, r3, r4, r5, r6, r5b, m7, r7, m8, r8, m9, r9, m10, r10] = await Promise.all([s1(A), s2(B), s3(C), s4(D), s4(E, LONG, true), s6(F6), s1(A0, HOLD), s2(B0, HOLD), s3(C0, HOLD), s4(D0, HOLD), s4(E0, HOLD, true), s6(F0), s4(E1, LONG, true, HOLD), s7(F6), s7(F1, HOLD), s8(Z), s8(Z0, HOLD), s9(D), s9(J0), s10(F6), s10(F1)]);
ok(askings.length === 15 && askings.every(([, v]) => v), `(the scenes of ④ to ⑦, ⑨ and ⑩: each figure was read behind the agent's answer to all that was sent: ${askings.length} askings)`, askings);
const quick = (x) => x.echo !== null && x.pong !== null, mute = (x) => x.echo === null && x.pong === null;
ok(quick(m1.before) && quick(r1.before), `(the scene of ①: the second conversation answers before the frames: ${m1.before.echo} ms, the RED's ${r1.before.echo} ms)`, [m1.before, r1.before]);
ok(quick(m1.during), `① a program that reads nothing holds nobody else: the second conversation answers (${m1.during.echo} ms), the agent's ping too (${m1.during.pong} ms)`, m1);
ok(m1.given > 0 && m1.given < m1.sent, `① its sender is given back what the program's pipe took and no more (${m1.given} of ${m1.sent})`, m1);
ok(m1.inOrder && m1.givenAtEnd === m1.sent, '① it reads again: every byte came, in order, and all of it is given back', m1);
ok(mute(r1.during) && r1.otherCame, `RED ① (the release's write): in ${HOLD} ms neither answers; both do once that program reads`, r1);
ok(quick(m2.during) && m2.given === m2.sent && m2.lay === 0 && m2.lost.length === 1 && m2.lost[0].over === true && m2.lost[0].taken === 0, `② a program that has ended: one large frame holds nobody (${m2.during.echo} ms, ${m2.during.pong} ms); nothing is written to its pipe, all of it is given back, and one word says that it is over and took none of it`, m2);
ok(m2.ended === 0, '② the open of a conversation that has ended says so in its answer, as a way back is told: nothing is to be given to it', m2);
ok(mute(r2.during) && r2.lay > 0, `RED ② (the release's write): nobody is answered until something reads that pipe empty (the suite: ${r2.lay} bytes)`, r2);
ok(r2.ended === undefined, "RED ② (the release's open): of a conversation that has ended it says only that it exists", r2);
ok(quick(m3.during) && m3.goesOn, `③ a program that lives and has closed its input: the second conversation and the ping answer (${m3.during.echo} ms, ${m3.during.pong} ms), its output goes on`, m3);
ok(m3.given === 4 && m3.lost.length === 1 && m3.lost[0].taken === 4 && !('over' in m3.lost[0]) && m3.lost[0].code === 'ENXIO' && m3.lost[0].chan === 2, '③ what it can never be handed is not given back; one word says it, once, with the bytes it did take (4: the line it read)', m3);
ok(r3.given > 4 && !r3.lost.length, `RED ③ (the release's write): ${r3.given} given back as taken, nothing said`, r3);
ok(m4.kept && m4.over && m4.before < MANY * FRAME && m4.after === MANY * FRAME && m4.lost.length === 1 && m4.lost[0].over === true && m4.lost[0].taken >= m4.before && m4.lost[0].taken < MANY * FRAME, `④ a program that ends while one it left behind holds its pipe open: what waited is over with it, given back at its exit, and one word says how much its pipe had taken (${m4.lost[0]?.taken})`, m4);
ok(r4.kept && r4.over && r4.after < MANY * FRAME, `RED ④ (nothing at the exit): it goes on waiting (${r4.after} of ${MANY * FRAME} given back)`, r4);
ok(m5.kept && m5.taken && m5.over && m5.before < MANY * FRAME && m5.after === MANY * FRAME && m5.lost.length === 1 && m5.lost[0].over === true, '⑤ the same of a program an earlier agent started: what waited is given back once this one sees its end', m5);
ok(m5.back && m5.backEnd, '⑤ …and of one that is only gone back into, no start asked for: its end is seen and said too', m5);
ok(r5b.back && r5b.over && !r5b.backEnd, `RED ⑤ (nobody watches the one gone back into): in ${HOLD} ms nothing says that it has ended, and a message to it has no answer`, r5b);
ok(r5.kept && r5.taken && r5.over && r5.after < MANY * FRAME, `RED ⑤ (nothing at that end): it goes on waiting (${r5.after} of ${MANY * FRAME} given back)`, r5);
ok(m6.early === 0 && m6.lost.length === 1 && m6.lost[0].code === 'input-full' && m6.lost[0].taken === m6.came && m6.whole && m6.came === m6.took + BOUND && m6.came < INITIAL_WINDOW,
  `⑥ past the agent's bound: what waited before it still goes, then ONE word, with just what the program was handed (${m6.came} of ${INITIAL_WINDOW}: ${m6.took} its pipe took at once, and the bound); nothing of that channel follows`, m6);
ok(r6.lost.length === 1 && r6.lost[0].taken < r6.came, `RED ⑥ (said at once): the word says ${r6.lost[0]?.taken}, the program was handed ${r6.came}: the difference would come back into the box and be there twice`, r6);
ok(m7.before < INITIAL_WINDOW && m7.over && m7.after === INITIAL_WINDOW && m7.lost.length === 1 && m7.lost[0].over === true, `⑦ the same, and that program ends: what was refused is given back with what waited, so the channel can end (${m7.after} of ${INITIAL_WINDOW})`, m7);
ok(r7.over && r7.after < INITIAL_WINDOW, `RED ⑦ (what was refused never given back): ${r7.after} of ${INITIAL_WINDOW}`, r7);
ok(m8.back && m8.left && m8.over, '⑧ a program that has ended and that nobody collects (the agent that started it stands still) is over: its last line comes', m8);
ok(r8.back && r8.left && r8.still && !r8.over, `RED ⑧ (its pid still answers, so it is taken as alive): in ${HOLD} ms no last line`, r8);
ok(m9.back && m9.text === 'up\nhalf a li\nwhole\n' && m9.given === 6, "⑨ a link that went in the middle of a line: the next link's first line is a line of its own, and its count is its own", m9);
ok(r9.back && r9.text === 'up\nhalf a liwhole\n', "RED ⑨ (whose frame it is not said): the next link's line joins the half one, and neither is one", r9);
const first = (x) => (x.said || []).length === 1 && x.said[0].name === 'n1' && x.early === 0 && x.said[0].taken === x.took ? x.said[0].arrived - x.took : null;
ok(first(m10) === BOUND, `⑩ an attach that has a name, past the agent's bound, its link gone before the word: the next one is told what the pipe took and what waits (${m10.took} and ${BOUND}), so all behind it goes again`, m10);
ok(first(r10) === BOUND + FRAME, 'RED ⑩ (what was refused counted, a copy): the frame that was turned away is said to have arrived, and nobody gives it again', r10);
{ const L = await A.link(); ok((L.ack.capabilities || []).includes('input-lost'), "the agent says in its hello that it can say the word: 'input-lost'", L.ack.capabilities); }

// ── §3 THE HUB'S OWN ROAD ──
console.log("§3 the hub's own road: client, bridge, attach, that agent");
{
  const CLIENT = 'src/agentd/client.js', clientSrc = fs.readFileSync(path.join(REPO, CLIENT), 'utf8');
  const l0 = clientSrc.indexOf("                if (m.op === 'input-lost') {"), l1 = clientSrc.indexOf('\n', l0) + 1;
  if (l0 < 0) throw new Error("ANCHOR GONE: the client's branch for 'input-lost' — move the RED with the product line");
  const OLDER = MUT.load(CLIENT, clientSrc.slice(0, l0) + clientSrc.slice(l1), 'older-hub');
  const WAITS = MUT.load(CLIENT, anchored(clientSrc, 'if (!inputOver && conn.mux.queued(chan) > 0) drainThenClose = close; else close();', 'if (conn.mux.queued(chan) > 0) drainThenClose = close; else close();', 'a leave that waits for a machine that takes nothing'), 'leave-waits');
  const ATTACH = path.join(REPO, 'src/agentd/attach-cli.js'), attachSrc = fs.readFileSync(ATTACH, 'utf8');
  const AT_ONCE = MUT.write(ATTACH, anchored(anchored(attachSrc, ' takeInput(); return; }', ' return; }', 'the input from the open on'), '  function takeInput() {', '  takeInput();\n  function takeInput() {', "the release's: read at once"), 'reads-at-once');
  const ENDED_READS = MUT.write(ATTACH, anchored(attachSrc, 'if (msg.exited === undefined) takeInput(); return; }', 'takeInput(); return; }', 'an ended conversation given nothing'), 'ended-reads');
  const OVER_LIVES = MUT.write(ATTACH, anchored(attachSrc, '        if (msg.over) return;\n', '', 'a program that is over'), 'over-lives');
  const ALL_READ = MUT.write(ATTACH, anchored(attachSrc, 'log(`took ${given - unsent()} bytes of its input`)', 'log(`took ${given} bytes of its input`)', 'what a link held back counted as gone'), 'all-it-read');
  const { DeviceManager } = require(path.join(REPO, CLIENT)), BRIDGE = 'src/dial-session-bridge.js', { DialSessionBridge } = require(path.join(REPO, BRIDGE));
  const NOT_SAID_ON = MUT.load(BRIDGE, anchored(fs.readFileSync(path.join(REPO, BRIDGE), 'utf8'), ', ...(m.over ? { over: true } : {}) }); } catch { } };   // B-4f35: said on', ' }); } catch { } };   // B-4f35: said on', 'over said on'), 'over-not-said-on').DialSessionBridge;
  const hub = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, token: C.word })); });
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  const ends = [];
  /** the real attach against a stand-in for the hub's bridge that gives nothing back: `ended` = its conversation is over; `n` bytes are given to it, then the link goes → what came over the link, what the attach says of it */
  const heldAttach = async (name, file, n, ended = false) => {
    let came = 0, sock = null, open = false; const srv = net.createServer((s) => { sock = s; s.on('error', () => { }); const m = new Mux(s, { heartbeat: false, onDead() { }, onData: (c, b) => { came += b.length; },
      onControl: (x) => { if (x.op === 'hello') m.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: VERSION, capabilities: [] }); if (x.op === 'attach-pipe-session') { open = true; m.control({ op: 'pipe-session-open', chan: x.chan, sid: x.sid, pid: 1, existing: true, ...(ended ? { exited: 0 } : {}) }); } } }); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const f = path.join(T, name + '.json'); fs.writeFileSync(f, JSON.stringify({ tcp: { port: srv.address().port }, hub: { port: hub.address().port }, sid: name, version: VERSION }), { mode: 0o600 });
    const c = spawn(process.execPath, [file, '--config', f, '--offset', '0'], { env: { PATH: process.env.PATH, HOME: HOMEN, VIBESPACE_SESSION_TOKEN: 'fixture' }, stdio: ['pipe', 'pipe', 'pipe'] }); kids.push(c);
    let err = ''; c.stderr.on('data', (d) => { err += d; }); c.stdout.on('data', () => { }); c.stdin.on('error', () => { }); const closed = new Promise((r) => c.once('close', r));
    const FIRST = 100001; c.stdin.write(Buffer.alloc(FIRST, 120)); if (!ended) await until(() => came >= FIRST, LONG);   // …then the rest: a chunk of it stands across the window's end, so some of what was read is always held
    c.stdin.write(Buffer.alloc(n - FIRST, 120)); await until(() => /attached sid=/.test(err) && (ended || came >= INITIAL_WINDOW), LONG); if (ended) await until(() => came, 1000);   // what must not come is given its time
    if (sock) sock.destroy(); await Promise.race([closed, sleep(LONG)]); await new Promise((r) => srv.close(r));
    const m = /took (\d+) bytes of its input/.exec(err); return { open, came, took: m && Number(m[1]), exit: c.exitCode, last: err.trim().split('\n').at(-1) };
  };
  const roadOf = async (sid, DM, file = ATTACH, Bridge = DialSessionBridge, script = SHUTS) => {
    const flag = path.join(T, sid + '.go'), log = [], dataDir = path.join(T, sid + '-data'); fs.mkdirSync(dataDir, { recursive: true });
    const dm = new DM({ dataDir, bundlePath: path.join(T, 'agent.js'), version: VERSION, log: (l) => log.push(String(l)), transport: { kind: 'stream', hostToken: C.word, getStream: () => net.connect({ path: C.at }) } });
    const bridge = new Bridge({ deviceForDial: async () => dm, hostTokenFor: () => C.word, log: () => { } });
    const port = await bridge.ensure({ sid, deviceId: 'd-' + sid }), f = path.join(T, sid + '.json');
    const config = (over = {}) => fs.writeFileSync(f, JSON.stringify({ tcp: { port }, hub: { port: hub.address().port }, sid, version: VERSION, ...over, spawn: { cmd: '/bin/sh', args: ['-c', 'echo "me $$"; ' + script, 'sh', flag], cwd: HOMEN, env: {} } }), { mode: 0o600 });
    config();
    const attach = (offset) => {
      const c = spawn(process.execPath, [file, '--config', f, '--offset', String(offset)], { env: { PATH: process.env.PATH, HOME: HOMEN, VIBESPACE_SESSION_TOKEN: 'fixture' }, stdio: ['pipe', 'pipe', 'pipe'] });
      kids.push(c); const o = { c, out: '', err: '', bytes: 0, closed: new Promise((r) => c.once('close', r)) }; c.stdout.on('data', (d) => { o.out += d; o.bytes += d.length; }); c.stderr.on('data', (d) => { o.err += d; }); c.stdin.on('error', () => { });
      return o;
    };
    ends.push(() => { try { bridge.close(sid); } catch { } try { dm.stop?.(); } catch { } });
    const stands = async (one) => { await until(() => /me \d+\nup\n/.test(one.out), LONG); const id = idOf(Number((/me (\d+)/.exec(one.out) || [])[1])); if (id) started.push(id); };
    return { flag, log, dm, config, attach, stands };
  };
  const road = async (sid, DM, ms = LONG) => {
    const { flag, log, attach, stands } = await roadOf(sid, DM), one = attach(0); await stands(one);
    one.c.stdin.write('one\n'); await until(() => one.out.includes('shut\n'), LONG);
    one.c.stdin.write('two\n'); await Promise.race([one.closed, sleep(ms)]);
    const said = { exit: one.c.exitCode, err: one.err.split('\n').filter((x) => /input lost|no longer takes|bytes of its input/.test(x)), log: log.filter((x) => /did not reach its program/.test(x)).length };
    fs.writeFileSync(flag, '');
    const on = one.c.exitCode === null ? one : attach(one.bytes);
    said.goesOn = !!(await until(() => on.out.includes('on\n'), 10000));
    return said;
  };
  // a program that ends with words still on the way to it: more than any pipe holds
  const ends0 = async (sid, file, Bridge) => {
    const { flag, attach, stands, dm } = await roadOf(sid, DeviceManager, file, Bridge, 'echo up; while [ ! -e "$1" ]; do sleep 0.05; done; exit 0'), one = attach(0); await stands(one);
    for (const f of frames(MANY, FRAME, 'v')) one.c.stdin.write(f);
    const waits = () => [...dm._conn.sessions.keys()].some((ch) => (dm._conn.mux._sendWin.get(ch) ?? INITIAL_WINDOW) < INITIAL_WINDOW);
    const formed = !!(await until(waits, LONG)); fs.writeFileSync(flag, ''); await Promise.race([one.closed, sleep(LONG)]);
    return { formed, exit: one.c.exitCode, last: one.out.includes('_remote_exit'), err: one.err.trim().split('\n').slice(-4) };
  };
  // a line given with the attach's very start, long before it has a conversation to hand it to
  const early = async (sid, file, ms) => {
    const { attach, stands } = await roadOf(sid, DeviceManager, file), one = attach(0); one.c.stdin.write('one\n'); await stands(one);
    await until(() => one.out.includes('shut\n'), ms);
    return { up: one.out.includes('up\n'), got: one.out.includes('got one\n'), err: one.err.slice(-300) };
  };
  // …and one that never opens: nobody at the machine's door · no word from the hub
  const never = async () => {
    const { config, attach } = await roadOf('never', DeviceManager), shut = await deadPort();
    const one = async (over) => { config(over); const a = attach(0); a.c.stdin.write('one\n'); await Promise.race([a.closed, sleep(LONG)]); return { exit: a.c.exitCode, err: a.err.trim().split('\n') }; };
    return [await one({ tcp: { port: shut } }), await one({ hub: { port: shut } })];
  };
  // the hub's own end of a channel that no machine will ever read again: left after the word, and left before it
  const leave = async (sid, DM, ms) => {
    const { flag, dm } = await roadOf(sid, DM), out = [];
    for (const first of ['the word', 'the leave']) {
      const h = await dm.openPipeSession({ sid: `${sid}-${out.length}`, cmd: '/bin/sh', args: ['-c', SHUTS, 'sh', flag], cwd: HOMEN, env: {} }); let said = '', lost = 0;
      h.onData = (b) => { said += b; }; h.onInputLost = () => { lost++; };
      const id = idOf((await h.ready).pid); if (id) started.push(id);
      await until(() => said.includes('up\n'), LONG); h.write('one\n'); await until(() => said.includes('shut\n'), LONG);
      const conn = dm._conn; h.write(frames(1, 400000, 'w')[0]); const waits = conn.mux.queued(h.chan) > 0;
      if (first === 'the word') await until(() => lost, LONG);
      const left = h.detach(); await until(() => !conn.sessions.has(h.chan), ms);
      out.push({ first, waits, left, lost, there: conn.sessions.has(h.chan) });
    }
    fs.writeFileSync(flag, '');
    return out;
  };
  const [now, older, e1, e0, no, l1s, l0s, h1, h0, hEnd, hEnd0, o1, oA, oB] = await Promise.all([road('road', DeviceManager), road('road-older', OLDER.DeviceManager, HOLD), early('early', ATTACH, LONG), early('early-red', AT_ONCE, HOLD), never(), leave('leave', DeviceManager, LONG), leave('leave-red', WAITS.DeviceManager, HOLD), heldAttach('held', ATTACH, 600000), heldAttach('held-red', ALL_READ, 600000), heldAttach('held-ended', ATTACH, 200000, true), heldAttach('held-ended-red', ENDED_READS, 200000, true), ends0('ends', ATTACH, DialSessionBridge), ends0('ends-red', OVER_LIVES, DialSessionBridge), ends0('ends-red-2', ATTACH, NOT_SAID_ON)]);
  ok(now.exit === 6 && now.err[0] === '[agentd-attach] input lost after byte 4 (ENXIO)' && /still runs: end the conversation and resume it/.test(now.err.at(-1) || '') && now.log === 1,
    'the word goes the whole way: the attach says after which byte its program took nothing more, then why in plain words, and ends to come back; the hub writes it down once', now);
  ok(e1.up && e1.got, 'a line given with the start of the attach, before it has opened, reaches the program', e1);
  ok(e0.up && !e0.got, "RED (the release's attach, which reads at once): it is taken from the wrapper and reaches nobody", e0);
  ok(no.every((x) => x.exit !== 0 && x.err.length === 3 && x.err[1] === '[agentd-attach] took 0 bytes of its input' && x.err[0] === x.err[2]) && /bridge connect failed/.test(no[0].err[0]) && /no link token/.test(no[1].err[0]),
    'an attach that ends before it opened says that it read nothing, wherever it ended, and its last line is why (what a wrapper of an older release shows)', no);
  ok(h1.open && h1.came === INITIAL_WINDOW && h1.took === h1.came && h1.exit === 3 && /transport dead/.test(h1.last), `a link that gives nothing back, then goes: the attach says how much of its input went on it, to the byte (${h1.took}); what it had read and still held is not in that count`, h1);
  ok(h0.open && h0.took > h0.came, `RED (all it had read, a copy): it says ${h0.took} where ${h0.came} went, and the rest is lost without a word`, h0);
  ok(hEnd.open && hEnd.came === 0 && hEnd.took === 0, 'an attach whose conversation has ended gives nothing to it and says so: the wrapper still has those words', hEnd);
  ok(hEnd0.open && hEnd0.came > 0 && hEnd0.took > 0, 'RED (it reads its input all the same, a copy): they go on the link, and the wrapper counts them as gone', hEnd0);
  ok(o1.formed && o1.exit === 3 && o1.last && o1.err.some((x) => /^\[agentd-attach\] input lost after byte \d+ \(over\)$/.test(x)) && !o1.err.some((x) => /still runs/.test(x)), 'a program that ends with words on the way to it: the attach says after which byte, that it is over, reads on to its last line and ends with it', o1);
  for (const [x, how] of [[oA, 'the attach does not hear that it is over'], [oB, 'the bridge does not say that on']]) ok(x.formed && x.exit === 6 && x.err.some((y) => /still runs/.test(y)), `RED (${how}, a copy): it says that the program still runs`, x);
  ok(l1s.length === 2 && l1s.every((x) => x.waits && x.left === true && !x.there) && l1s[0].lost === 1, 'the hub leaves a channel whose machine takes no more, with more queued than its window: closed at once, after the word and before it', l1s);
  ok(l0s.length === 2 && l0s[0].waits && l0s[0].lost === 1 && l0s[0].there, 'RED (it waits for the queue to go): that channel is kept for as long as the link stands', l0s);
  ok(now.goesOn, 'the attach that comes back reads the rest of what that program says', now);
  ok(older.exit === null && !older.err.length && older.log === 0 && older.goesOn, 'RED (the client without its branch, the reader of an OLDER hub): the word is passed by, nothing is said, and the conversation goes on as today', older);
  for (const e of ends) e();
  await new Promise((r) => hub.close(r));
}
report();
