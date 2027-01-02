#!/usr/bin/env node
// test-tunnel-last-bytes — 主开发 r15990 A (lane bl-tests-chrome): AN ORDERLY END LEAVES A TUNNEL'S CHANNEL BEHIND ITS OWN LAST BYTES.
//   A channel may have 256 KiB on the way before the far end grants more; what does not fit waits in the sender's queue. The word that a
//   channel ended rides the control line, which waits for nothing, so it passed the last bytes: the other end let the channel go and the
//   bytes that came after it fell away. A reply cut short, with no error anywhere.
//   THE RULE IS ONE FILE AT BOTH ENDS (src/agentd/tunnel-end.js), so each of its sentences has its red ONCE, in ⓪, and the doors have the scenes a
//   person meets, over two REAL agents (the built bundle, and a copy with the rule as it was) and the hub's own DeviceManager (and copies).
//   Between them a «far» link: everything passes, and on a word one direction's bytes are held, as a long way holds them.
//   ⓪ THE RULE ALONE, a real Mux and a real socket, this suite as the far side: an orderly end waits for the queue; an abort does not; an ended
//      socket still takes and grants, one window of it; what was taken and not granted is granted when the wait begins; a fault of writing
//      back after the FIN is no abort; the far side's end leaves every byte to our socket, read on or not, and one that sends on does not hold it; a
//      reset behind bytes a paused socket has not read is seen when it reads on
//   ① a server on the machine answers more than the window and closes: the caller on the hub has every byte — also one that rests meanwhile (row B-54e3),
//      beside this agent and beside an older one; and one that never says how it fares is granted all it is given
//   ② a program on the machine sends more than the window to the hub's own door and closes: the door has every byte
//   ③ the hub's own door answers more than the window and closes: the program on the machine has every byte — also one that reads late,
//      from the agent's own memory: the hub counts it as work of the link meanwhile, and a link that ends then takes nothing of it
//   ④ AN ABORT DOES NOT WAIT, at each of the three doors
//   ⑧ THE SMALL ENDS, as they were before the rule (no red of their own): a reply without a byte at both doors, a dial that is refused, and, NAMED AND NOT
//      CURED, a program that closes its sending side and waits for a reply
//   ⑤ WHAT ENDS THE WAIT when nobody takes the bytes: the other side leaves, the link ends, the far side goes on sending past one window; and what a
//      link's end does not take: what a program had sent whole, still in the hub's memory
//   ⑥ AN OLDER END on either side: each new end sends its own last bytes before its end; an older agent says its end ahead of them, and a forward of this
//      hub takes them all the same (row B-54e3); what a program beside an older agent sends to the hub's own door is cut as it was, and what that agent
//      has in its memory for such a program when it hears of an end, it still lets go
//   ⑦ a write into a forward whose far end has closed makes nothing anew
//   ⑨ A CALLER OF A FORWARD THAT LEFT behind its upload (src/port-forward.js `callerClosed`), the real agent and the hub's own manager: a program that has
//      not taken all of it yet, part of it still in the agent's memory, has every byte: the hub waits for it, and where the hub's own end comes
//      first the agent gives the program what it holds; RED: an agent that ends it at once
// Every wait is bounded on what happened. The agents and the sockets are this suite's own.
// Run: node scripts/test-tunnel-last-bytes.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait, anchored } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 20000, STILL_MS = 50, HELD_MS = 100;   // HELD_MS: how long the last bytes are held before the look for an end told too early — a busy machine can only miss one, never make one
const tick = () => new Promise((r) => setImmediate(r));
const until = async (fn, ms = WAIT_MS, step = 1) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const T = scratchDir('tunnel-end');
const kids = [], links = [], servers = [], socks = [];
const endAll = () => {
  for (const l of links) { try { l.dm.stop(); } catch { } for (const s of l.ends) { try { s.destroy(); } catch { } } }
  for (const s of socks) { try { s.destroy(); } catch { } }
  for (const s of servers) { try { s.close(); } catch { } }
  for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } }
  try { endDaemonsAndWait(T); } catch { }
};
process.on('exit', () => { endAll(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(128 + os.constants.signals[sig]));

// ── the two ends as they are, and as they were ──
const VERSION = require('../package.json').version;
const bundle = await agentdBundle({ version: VERSION, outfile: path.join(T, 'agentd.js') });
const bsrc = fs.readFileSync(bundle, 'utf8');
const { PortForwardManager } = require('../src/port-forward.js');
const { Mux, T: KIND, encodeFrame, INITIAL_WINDOW: W } = require('../src/agentd/mux.js');
const M = mutantCopies('tunnel-end', REPO), REL = 'src/agentd/tunnel-end.js', CREL = 'src/agentd/client.js';
const rule = fs.readFileSync(path.join(REPO, 'src/agentd/tunnel-end.js'), 'utf8'), csrc = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
const WHOLE = 'sentWhole = (sock, bad) => !bad || sock.readableEnded', TAKES = 'takesNoMore = (sock) => sock.destroyed || sock.writableEnded', GIVES = 'giveTheRest = (sock) => {', FORGETS = 'noMore = (mux, chan) => mux.forget(chan)';
const WAS = [[WHOLE, 'sentWhole = (sock, bad) => false'], [TAKES, 'takesNoMore = (sock) => false'], [GIVES, `${GIVES} sock.destroy(); return;`], [FORGETS, 'noMore = (mux, chan) => undefined']];   // the sentences as they were
const inBundle = WAS.map(([from]) => bsrc.split(from).length - 1);
const agentWas = WAS.reduce((t, [from, to]) => t.replace(from, () => to), bsrc);
const ruleWas = WAS.reduce((t, [from, to]) => anchored(t, from, to, REL), rule);
ok(inBundle.every((n) => n === 1), `(the base: the built agent ${VERSION} carries the rule, and a copy of it with each of the four sentences as it was: found ${inBundle.join(', ')} time(s))`);
const RULE = require('../src/agentd/tunnel-end.js'), NOW = require('../src/agentd/client.js').DeviceManager;
const hubOver = (file, tag, from = csrc) => M.load(CREL, anchored(from, "const { tunnelEnd } = require('./tunnel-end.js');", `const { tunnelEnd } = require(${JSON.stringify(file)});`, CREL), tag).DeviceManager;
const SAID = "if (m.op === 'tcp-close' && sessions.get(m.chan)?.onFarClose) { sessions.get(m.chan).onFarClose(); return; }";   // row B-54e3: this hub asks for what the far side still holds; the older one took the word as it is said
const OLD = hubOver(M.write(REL, ruleWas, 'was'), 'hub-was', anchored(csrc, SAID, '', CREL));

const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });
const install = (name, src) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  return { name, root, state, token };
};
const listenOn = (fn) => new Promise((res, rej) => { const s = net.createServer((c) => { socks.push(c); c.on('error', () => { }); fn(c); }); servers.push(s); s.once('error', rej); s.listen(0, '127.0.0.1', () => res(s)); });

/** the hub `Mgr` on the agent `d` over a far link. `hold.up` holds what the hub sends (its grants too), `hold.down` what the agent sends */
const linkTo = async (d, Mgr, name) => {
  const at = await until(() => { try { const p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  if (!at) throw new Error(`the agent ${d.name} opened no socket in ${WAIT_MS / 1000} s`);
  const hold = { up: false, down: false }, kept = { up: [], down: [] }, ends = [];
  const pass = (dir, to, b) => { if (hold[dir]) kept[dir].push([to, b]); else to.write(b); };
  const far = await listenOn((c) => {
    const u = net.connect(at); ends.push(c, u); u.on('error', () => { });
    c.on('data', (b) => pass('up', u, b)); u.on('data', (b) => pass('down', c, b));
    c.on('close', () => u.destroy()); u.on('close', () => c.destroy());
  });
  const sock = net.connect(far.address().port, '127.0.0.1'); ends.push(sock); sock.on('error', () => { });
  await new Promise((r, j) => { sock.once('connect', r); sock.once('error', j); });
  const dataDir = path.join(T, 'hub', name); fs.mkdirSync(dataDir, { recursive: true });
  const dm = new Mgr({ dataDir, bundlePath: bundle, version: VERSION, log: () => { }, transport: { kind: 'stream', hostToken: d.token, getStream: () => sock } });
  const l = { dm, ends, hold, told: [], accepted: [], given: new Map(), bytes: new Map(), granted: new Map(), noGrant: new Set(),
    release: (dir) => { hold[dir] = false; for (const [to, b] of kept[dir].splice(0)) to.write(b); } };
  links.push(l);
  const conn = l.conn = await dm.connect();
  const ctl = conn.mux.onControl, data = conn.mux.onData, credit = conn.mux.credit.bind(conn.mux), give = conn.mux.data.bind(conn.mux);
  conn.mux.data = (chan, b) => { l.given.set(chan, (l.given.get(chan) || 0) + b.length); return give(chan, b); };   // what the hub's own end took from its socket
  conn.mux.onControl = (m, n) => { if (m.op === 'tcp-close') l.told.push(m.chan); if (m.op === 'tcp-accept') l.accepted.push(m.chan); return ctl(m, n); };
  conn.mux.onData = (chan, b) => { l.bytes.set(chan, (l.bytes.get(chan) || 0) + b.length); return data(chan, b); };
  conn.mux.credit = (chan, n) => { l.granted.set(chan, (l.granted.get(chan) || 0) + n); return l.noGrant.has(chan) ? undefined : credit(chan, n); };   // noGrant: a reader of the hub's that stands still
  l.round = async () => (await conn.mux.ping(WAIT_MS)) && conn.mux.ping(WAIT_MS);   // twice there and back: what the agent had to read before the first is read
  l.dies = async () => { dm.stop(); for (const x of ends) x.destroy(); return until(() => conn.mux._dead); };
  l.gone = (chan) => !conn.sessions.has(chan) && !conn.mux._sendWin.has(chan) && !conn.mux.queued(chan);
  return l;
};

// ── the bytes: three windows and a last piece. Two windows pass freely; then the grants are held, one whole window fills what the
//    sender may have on the way, and the last piece stands in its queue when the end comes ──
const LAST = 1000, BODY = crypto.randomBytes(3 * W + LAST), HEAD = BODY.subarray(0, 2 * W), FILL = BODY.subarray(2 * W, 3 * W), TAIL = BODY.subarray(3 * W), PIECE = BODY.subarray(0, 65536), STEP = BODY.subarray(0, W - PIECE.length);
const taker = () => { const t = { n: 0, parts: [], ended: false, take: (b) => { t.n += b.length; t.parts.push(b); } }; t.whole = () => t.n === BODY.length && Buffer.concat(t.parts).equals(BODY); return t; };
const said = (t) => `${t.n} of ${BODY.length} bytes`;
let partAt = performance.now(); const parts = [], part = (name) => { const t = performance.now(); if (parts.length) parts[parts.length - 1][1] = Math.round(t - partAt); partAt = t; if (name) { parts.push([name, 0]); console.log(name); } };

/** ① a server on the machine → a caller on the hub. `end(s)` ends the server's side; `stands` = the caller grants nothing more, the link itself
 *  free: else the far link holds the grants. `closed`: the server's own socket, which the machine's end follows. `lookMs`: how long an end told too early
 *  is looked for, WAIT_MS where one must come */
const serverReply = async (l, { end = (s) => s.end(TAIL), stands = false, lookMs = HELD_MS } = {}) => {
  let at = null; const srv = await listenOn((s) => { at = s; });
  const got = taker(), f = await l.dm.tcpForward(srv.address().port), chan = f.chan;
  f.onData = got.take; f.onClose = () => { got.ended = true; };
  await until(() => at); at.write(HEAD);
  await until(() => got.n === HEAD.length); const round = await l.round();   // its grants are at the agent before the answer to this
  if (stands) l.noGrant.add(chan); else l.hold.up = true;
  at.write(FILL);
  const filled = await until(() => got.n === 3 * W);
  let closed = false; at.once('close', () => { closed = true; });
  await end(at, l); await until(() => closed);
  const early = !!(await until(() => l.told.includes(chan), lookMs));
  return { l, got, f, chan, at, filled: !!filled && round, early };
};
const letGo = async (r, dir = 'up') => { r.l.release(dir); await until(() => r.got.ended); r.gone = !!(await until(() => r.l.gone(r.chan))); r.whole = r.got.whole() && r.got.ended && r.gone; return r; };

/** ① again: a caller that takes two windows and RESTS (its onData answers false: nothing more is granted) while the server says the rest and closes; then it takes on */
const restingCaller = async (l) => {
  let at = null, rests = true, ends = 0, closed = false; const srv = await listenOn((s) => { at = s; });
  const got = taker(), f = await l.dm.tcpForward(srv.address().port), chan = f.chan;
  f.onData = (b) => { got.take(b); return !(rests && got.n > HEAD.length); }; f.onClose = () => { ends++; got.ended = true; };
  await until(() => at); at.write(HEAD); await until(() => got.n === HEAD.length);
  at.write(FILL); const filled = await until(() => got.n === 3 * W); at.once('close', () => { closed = true; }); at.end(TAIL);
  await until(() => closed); const round = await l.round();   // the machine's end has seen the close, and its word, if it says one now, is here
  const early = got.ended, told = l.told.includes(chan), owed = 3 * W - (l.granted.get(chan) || 0);
  rests = false; f.drained(); await until(() => got.ended); const gone = !!(await until(() => l.gone(chan)));
  return { filled: !!filled && round, early, told, owed, ends, gone, n: got.n, whole: got.whole() && ends === 1 && gone };
};
/** ① again: a caller whose onData gives nothing back, as every caller did before row B-54e3: it is granted what it is given, at once */
const plainCaller = async (l, want) => {
  let at = null; const srv = await listenOn((s) => { at = s; }), f = await l.dm.tcpForward(srv.address().port); let n = 0;
  f.onData = (b) => { n += b.length; }; await until(() => at); at.write(HEAD); await until(() => n >= want); const round = await l.round(); const r = { n, granted: l.granted.get(f.chan) || 0, round }; f.close(); return r;
};

/** ② a program on the machine → the hub's own door */
const programSends = async (l, { end = (p) => p.end(TAIL), stands = false } = {}) => {
  const got = taker(); let there = null;
  const door = await listenOn((s) => { there = s; s.on('data', got.take); s.on('close', () => { got.ended = true; }); });
  const { port } = await l.dm.reverseForward({ port: 0, connectLocal: () => net.connect(door.address().port, '127.0.0.1') });
  const seen = l.accepted.length, p = net.connect(port, '127.0.0.1'); socks.push(p); p.on('error', () => { }); p.resume();
  p.write(HEAD); await until(() => got.n === HEAD.length && l.accepted.length > seen);
  const chan = l.accepted[l.accepted.length - 1];
  await until(() => l.granted.get(chan) === HEAD.length); const round = await l.round();
  if (stands) l.noGrant.add(chan); else l.hold.up = true;
  p.write(FILL); const filled = await until(() => got.n === 3 * W);
  let closed = false; p.once('close', () => { closed = true; });
  await end(p, l); await until(() => closed);
  const early = !!(await until(() => l.told.includes(chan), HELD_MS));
  return { l, got, chan, there, p, filled: !!filled && round, early };
};

/** ③ the hub's own door → a program on the machine */
const doorReply = async (l, { end = (s) => s.end(TAIL) } = {}) => {
  let at = null; const got = taker(), door = await listenOn((s) => { at = s; });
  const { port } = await l.dm.reverseForward({ port: 0, connectLocal: () => net.connect(door.address().port, '127.0.0.1') });
  const seen = l.accepted.length, p = net.connect(port, '127.0.0.1'); socks.push(p); p.on('error', () => { }); p.on('data', got.take); p.on('close', () => { got.ended = true; });
  await until(() => at && l.accepted.length > seen); const chan = l.accepted[l.accepted.length - 1];
  at.write(HEAD); await until(() => got.n === HEAD.length && l.conn.mux._sendWin.get(chan) === W);   // every grant is back
  l.hold.down = true; at.write(FILL); const filled = await until(() => got.n === 3 * W);
  let closed = false; at.once('close', () => { closed = true; });
  await end(at, l, chan); await until(() => closed);
  const early = !!(await until(() => got.ended, HELD_MS));
  return { l, got, chan, p, filled: !!filled, early };
};
/** ③ again: a program that reads nothing until the door's end is at the agent, which then still holds bytes for it in its own memory. `meanwhile` = what happens before it reads */
const lateReader = async (l, meanwhile = null) => {
  let at = null, put = 0; const door = await listenOn((s) => { at = s; });
  const { port } = await l.dm.reverseForward({ port: 0, connectLocal: () => net.connect(door.address().port, '127.0.0.1') });
  const seen = l.accepted.length, p = net.connect(port, '127.0.0.1'); socks.push(p); p.on('error', () => { }); p.pause();
  await until(() => at && l.accepted.length > seen); const chan = l.accepted[l.accepted.length - 1], mux = l.conn.mux;
  const put1 = async (b, end) => { put += b.length; if (end) at.end(b); else at.write(b); return (await until(() => l.given.get(chan) === put)) && l.round(); };
  // the agent grants what its socket has taken: a window that is not whole after a round there and back is bytes in the agent's memory
  while (await put1(STEP)) if (mux._sendWin.get(chan) < W) break;   // one piece less than a window: what is left of it takes the tail
  const owes = W - mux._sendWin.get(chan); let closed = false; at.once('close', () => { closed = true; });
  const sent = await put1(TAIL, true); await until(() => closed); await l.round();   // the end is at the agent
  const held = l.conn.sessions.has(chan) && l.dm._holdsLive(l.conn);
  if (meanwhile) await meanwhile();
  let n = 0, ended = false; p.on('data', (b) => { n += b.length; }); p.on('close', () => { ended = true; }); p.resume();
  await until(() => ended); const free = !!(await until(() => !l.conn.sessions.has(chan)));
  return { n, put, owes, held, free, whole: !!sent && owes > 0 && n === put };
};
/** a caller of a forward on the hub that hands an upload on, ends its side and is gone (told by word), while the program it is for reads nothing yet: the hub has
 *  sent all of it, and part stands in the agent's memory. `closes`: how long the forward's own close is looked for before that program reads on */
const leaver = async (l, id, closes) => {
  let at = null, put = 0, n = 0, ended = false, closed = false; const sent = crypto.createHash('sha256'), came = crypto.createHash('sha256'), srv = await listenOn((s) => { s.pause(); at = s; }), dataDir = path.join(T, 'forwards', id); fs.mkdirSync(dataDir, { recursive: true });
  const m = new PortForwardManager({ dataDir, hosts: { deviceBounded: async () => l.dm }, log: () => { }, leftMs: 40 }), rec = { id, hostId: 'far', remotePort: srv.address().port }; m._state.forwards.push(rec);
  const { localPort } = await m._start(rec), chan = l.conn.nextChan, mux = l.conn.mux, c = net.connect(localPort, '127.0.0.1'); socks.push(c); c.on('error', () => { }); c.on('close', () => { closed = true; }); c.resume();
  await until(() => at);
  const put1 = async (b, end) => { put += b.length; sent.update(b); if (end) c.end(b); else c.write(b); return (await until(() => l.given.get(chan) === put)) && l.round(); };
  while (await put1(STEP)) if (mux._sendWin.get(chan) < W) break;   // as in lateReader: what is not granted after a round is the agent's to hold
  const owes = W - mux._sendWin.get(chan), out = !!(await put1(TAIL, true)), queued = mux.queued(chan), port = c.localPort;
  const told = m.callerClosed(id, localPort, port, { stands: true }), early = !!(await until(() => closed, closes));
  at.on('data', (b) => { n += b.length; came.update(b); }); at.on('close', () => { ended = true; }); at.resume(); await until(() => ended && closed);
  await m.unforward(id).catch(() => { }); const same = sent.digest('hex') === came.digest('hex'); return { told, out, owes, queued, early, n, put, same, ended, closed, whole: out && owes > 0 && queued === 0 && n === put && same };
};
/** do bytes for that socket stand in our own memory, and for STILL_MS? Seen once they may be on their way out: a busy machine takes a buffer's worth later than a turn, and its buffers grow */
const stays = async (sock) => { for (let at = sock.writableLength, since = performance.now(); at > 0;) { await sleep(1); const is = sock.writableLength; if (is !== at) { at = is; since = performance.now(); } else if (performance.now() - since >= STILL_MS) return true; } return false; };
/** a program that sent and closed, and a door of the hub's that reads nothing until the link has ended: the hub still holds bytes for it */
const lateDoor = async (l) => {
  let there = null, mine = null, put = 0; const door = await listenOn((s) => { s.pause(); there = s; });
  const { port } = await l.dm.reverseForward({ port: 0, connectLocal: () => (mine = net.connect(door.address().port, '127.0.0.1')) });
  const seen = l.accepted.length, q = net.connect(port, '127.0.0.1'); socks.push(q); q.on('error', () => { }); q.resume(); await until(() => there && mine && l.accepted.length > seen);
  socks.push(mine); const chan = l.accepted[l.accepted.length - 1]; while (!(await stays(mine))) { q.write(FILL); put += FILL.length; if (!(await until(() => l.bytes.get(chan) === put))) break; }
  q.end(); const told = !!(await until(() => l.told.includes(chan))), owes = mine.writableLength, counted = l.conn.sessions.has(chan);
  const dead = await l.dies(); await tick();
  let n = 0, ended = false; there.on('data', (b) => { n += b.length; }); there.on('close', () => { ended = true; }); there.resume(); await until(() => ended);
  return { told, owes, counted, dead: !!dead, n, put, whole: told && owes > 0 && !!dead && n === put };
};

// ── ⓪ the rule alone: a real Mux whose far side is this suite, over a real socket whose other end (`peer`) reads only when told ──
const CH = 7;
const bench = async (mod) => {
  const b = { sent: 0, granted: 0, put: 0, ends: [], closed: false }; let feed = null, end = null;
  const srv = await listenOn((s) => { s.pause(); b.peer = s; });
  const sock = b.sock = net.connect(srv.address().port, '127.0.0.1'); socks.push(sock); sock.on('error', () => { });
  const wire = { on: (e, f) => { if (e === 'data') feed = f; }, write: (f) => { const k = f.readUInt8(4); if (k === KIND.DATA) b.sent += f.length - 9; if (k === KIND.CREDIT) b.granted += f.readUInt32BE(9); return true; } };
  const mux = b.mux = new Mux(wire, { heartbeat: false, onWritable: () => end.writable(), onData: (_c, d) => end.take(d) });
  end = b.end = mod.tunnelEnd(mux, CH, sock, () => { b.ends.push({ sent: b.sent, queued: mux.queued(CH) }); mux.forget(CH); });
  sock.on('close', () => { b.closed = true; });
  b.grant = (n) => { const p = Buffer.alloc(4); p.writeUInt32BE(n, 0); feed(encodeFrame(KIND.CREDIT, CH, p)); };
  b.far = (d) => { b.put += d.length; feed(encodeFrame(KIND.DATA, CH, d)); };
  b.fill = async () => { b.peer.write(FILL); await until(() => b.sent === W); };   // one window on the way, not a byte granted
  // more for the peer than the machine's own buffers hold: what stands in our memory has stood still for STILL_MS, and a window more goes on top. A busy
  // machine takes a buffer's worth later than a turn: bytes seen waiting once may all have left before the scene uses them
  b.stuff = async () => {
    for (let at = 0, since = performance.now(); ;) {
      if (!(b.sock.writableLength > 0)) b.far(PIECE);
      await (b.sock.writableLength > 0 ? sleep(1) : tick());
      if (b.sock.writableLength !== at) { at = b.sock.writableLength; since = performance.now(); } else if (at > 0 && performance.now() - since >= STILL_MS) break;
    }
    for (let i = 0; i < W / PIECE.length; i++) b.far(PIECE);
  };
  await until(() => b.peer); return b;
};
/** A SCENE WHOSE PEER TAKES NOTHING MORE, judged by its own fact and built again where it did not stand, for the rule and for each copy alike: a machine that had no time for its network looked full to `stuff`, and took all of it a moment later. Six times at the most: what the last one says is what is judged */
const stood = async (scene, stands) => { let r = null; for (let i = 0; i < 6; i++) { r = await scene(); if (stands(r)) break; } return r; };
/** the peer sent a window and a last piece, then closed */
const endedSock = async (mod) => { const b = await bench(mod); await b.fill(); b.peer.end(TAIL); await until(() => b.closed); return b; };
const RULES = {
  orderly: async (mod) => { const b = await endedSock(mod), held = b.ends.length; b.grant(LAST); return { held, told: b.ends.length, sent: b.sent, at: b.ends[0] }; },
  abort: async (mod) => { const b = await bench(mod); await b.fill(); b.peer.write(TAIL); const queued = await until(() => b.mux.queued(CH) === LAST); b.peer.resetAndDestroy(); await until(() => b.closed); return { queued, told: b.ends.length, sent: b.sent }; },
  takesOn: async (mod) => { const b = await endedSock(mod); for (let i = 0; i < W / PIECE.length; i++) b.far(PIECE); const one = { granted: b.granted, told: b.ends.length }; b.far(BODY.subarray(0, 1)); return { one, told: b.ends.length, sent: b.sent }; },
  // the peer's bytes go on until our socket, paused behind the queue, reads no further; then it is reset. `ms`: how long the word is waited for once the queue is out
  behind: async (mod, ms = WAIT_MS) => {
    const b = await bench(mod); await b.fill(); b.peer.write(TAIL); const queued = await until(() => b.mux.queued(CH) === LAST); b.peer.write(FILL);
    const stands = await until(() => b.sock.isPaused() && b.sock.readableLength >= b.sock.readableHighWaterMark); b.peer.resetAndDestroy(); await sleep(HELD_MS);
    const held = b.ends.length; b.grant(W); await until(() => b.ends.length, ms); return { queued: queued && stands, held, told: b.ends.length, sent: b.sent, closed: b.closed };
  },
  faulted: (mod) => stood(async () => { const b = await bench(mod); await b.stuff(); await b.fill(); b.peer.end(TAIL); await until(() => b.sock.readableEnded && b.mux.queued(CH) === LAST); const owed = b.put - b.granted; b.peer.destroy(); await until(() => b.closed); const r = { owed, held: b.ends.length, short: b.put - b.granted }; b.grant(LAST); return { ...r, told: b.ends.length, sent: b.sent }; }, (r) => r.owed > 0),
  left: async (mod) => {
    const b = await bench(mod); await b.stuff(); await b.fill(); b.peer.write(BODY.subarray(0, W - PIECE.length)); await until(() => b.mux.queued(CH) > 0); await tick();
    const all = 2 * W - PIECE.length, unread = b.sock.bytesRead < all; let n = 0, stood = false; b.end.left(true);
    b.peer.on('data', (d) => { n += d.length; if (!stood && b.sock.writableLength === 0) { stood = true; b.peer.pause(); } }); b.peer.resume();
    await until(() => b.closed); stood = true; b.peer.resume();   // a busy machine closes our socket before the peer's first look: no pause after this, nobody would end it
    const gone = !!(await until(() => b.peer.destroyed));
    return { unread, left: all - b.sock.bytesRead, n, put: b.put, told: b.ends.length, gone };   // left: what our socket had not read when it closed
  },
  // (`read` of one window: it closed because what it had went out after all, before a byte more had come)
  leftSending: (mod) => stood(async () => { const b = await bench(mod); await b.stuff(); await b.fill(); b.end.left(true); b.peer.write(BODY); const all = W + BODY.length; await until(() => b.closed || b.sock.bytesRead === all); return { closed: b.closed, read: b.sock.bytesRead, all }; }, (r) => r.read > W),
};
const copyOf = (from, to, tag) => M.load(REL, anchored(rule, from, to, REL), tag);

try {
  part('⓪ THE RULE ALONE');
  {
    const waits = copyOf(WHOLE, 'sentWhole = (sock, bad) => true', 'abort-waits'), wasRule = M.load(REL, ruleWas, 'rule-was');
    const deaf = copyOf(TAKES, 'takesNoMore = (sock) => false', 'deaf'), endless = copyOf('pastOneWindow = (bytes) => bytes > INITIAL_WINDOW', 'pastOneWindow = (bytes) => false', 'endless');
    const byteLater = copyOf('pastOneWindow = (bytes) => bytes > INITIAL_WINDOW', 'pastOneWindow = (bytes) => bytes > INITIAL_WINDOW + 1', 'byte-later'), still = copyOf('else { try { sock.resume(); } catch { } }', '', 'still');
    const anyFault = copyOf(WHOLE, 'sentWhole = (sock, bad) => !bad', 'any-fault'), unsettled = copyOf('waits = true; settle(); return;', 'waits = true; return;', 'unsettled'), unread = copyOf('sock.resume(); sock.destroySoon();', 'sock.destroySoon();', 'unread');
    const run = (name, ...mods) => Promise.all(mods.map((m) => RULES[name](m)));
    const [[o, oR], [a, aR], [t, tDeaf, tLater], [f, fAny, fOwed], [l, lUnread, lWas], [s, sR], h, hR] = await Promise.all([run('orderly', RULE, wasRule), run('abort', RULE, waits), run('takesOn', RULE, deaf, byteLater), run('faulted', RULE, anyFault, unsettled), run('left', RULE, unread, wasRule), run('leftSending', RULE, endless), RULES.behind(RULE), RULES.behind(still, HELD_MS)]);
    ok(o.held === 0 && o.told === 1 && o.sent === W + LAST && o.at.sent === W + LAST && o.at.queued === 0, 'an orderly end is told once, after the last byte the far side granted', o);
    ok(oR.held === 1 && oR.at.queued === LAST && oR.sent === W, 'RED: told at the close, the last bytes still queued, and they never go', oR);
    ok(a.queued && a.told === 1 && a.sent === W, 'a socket that is reset is told at once, and what was queued does not go', a);
    ok(aR.queued && aR.told === 0, 'RED: every end waits: an abort stands behind a grant', aR);
    ok(t.one.granted === W && t.one.told === 0, 'AN ENDED SOCKET STILL TAKES: while its end waits, a window of the far side\'s bytes is granted back, so neither end waits for the other', t);
    ok(tDeaf.one.granted === 0 && tDeaf.told === 0, 'RED: nothing is granted and nothing is told: each end waits for the other\'s grant for good', tDeaf);
    ok(t.told === 1 && t.sent === W && tLater.one.granted === W && tLater.told === 0, 'and ONE BYTE past that window the end is told as an abort (RED: a copy whose bound is one byte later waits on)', { t, tLater });
    ok(h.queued && h.held === 0 && h.told === 1 && h.closed && h.sent >= W + LAST, `A RESET BEHIND A BACKLOG: a socket that is paused reads nothing, its reset neither; the queue goes out, it reads on, and the end is told once (${h.sent - W} bytes went after the grant)`, h);
    ok(hR.queued && hR.told === 0 && hR.sent === W + LAST, 'RED: a socket that is not read on when the queue is out: the channel stands', hR);
    ok(f.owed > 0 && f.held === 0 && f.told === 1 && f.sent === W + LAST, 'a fault of writing back, after the FIN was read, is no cut of what was sent: it waits, and goes whole', f);
    ok(fAny.held === 1 && fAny.sent === W, 'RED: any fault is an abort: the last bytes are gone', fAny);
    ok(f.short === 0 && fOwed.short === fOwed.owed && fOwed.owed > 0, 'what was taken from the channel and not yet granted is granted when the wait begins (RED: it stays owed)', { f, fOwed });
    ok(l.unread && l.left === 0 && l.n === l.put && l.told === 1 && l.gone, `THE FAR SIDE'S END IS NO RESET: our socket is given all ${l.put} bytes, though its other end had sent bytes nobody would read`, l);
    ok(lUnread.unread && lUnread.left > 0 && lUnread.gone, `RED: closed with ${lUnread.left} of those bytes unread, which TCP answers with a reset: what had not left this machine's buffer by then is gone (here ${lUnread.n} of ${lUnread.put} came; how much is the machine's)`, lUnread);
    ok(lWas.n < lWas.put && lWas.gone, `RED: destroyed at the word, as it was: ${lWas.n} of ${lWas.put}`, lWas);
    ok(s.closed && s.read > W && s.read < s.all && !sR.closed, 'and one that goes on sending is ended past one window (RED: a copy with no bound reads on)', { s, sR });
  }

  // two first forms, a copy each: an agent whose link takes the rest with it, and a hub that keeps the rest in the link's map
  const LETS = /tcpChans\.delete\(chan\);(\s*t\._vsTunnel\.left\()/g, lets = [...bsrc.matchAll(LETS)].length;
  ok(lets === 1, `(the base: the built agent lets a socket that is given the rest out of the link's map: found ${lets} time(s))`);
  const KEEPS = M.load(CREL, anchored(csrc, 'onClose: () => { ended = true; t.left(!mux._dead); },', 'onClose: () => { ended = true; if (!mux._dead && !sock.destroyed) sessions.set(chan, { onClose: () => sock.destroy() }); t.left(!mux._dead); },', CREL), 'hub-keeps').DeviceManager;
  const BLIND = M.load(CREL, anchored(csrc, 'if (ended) return; sessions.set(chan, {});', 'if (ended) return; sessions.delete(chan);', CREL), 'hub-counts-nothing').DeviceManager;
  const dNow = install('now', bsrc), dWas = install('was', agentWas), dKeeps = install('keeps', bsrc.replace(LETS, (_, rest) => rest));
  const [now, was, oldHub, oldAgent] = await Promise.all([linkTo(dNow, NOW, 'now'), linkTo(dWas, OLD, 'was'), linkTo(dNow, OLD, 'old-hub'), linkTo(dWas, NOW, 'old-agent')]);
  const good = (r) => r.filled && !r.early && r.whole, cutShort = (r) => r.filled && r.got.ended && r.got.n === 3 * W, seen = (r) => ({ filled: r.filled, early: r.early, ended: r.got.ended, gone: r.gone, n: r.got.n });

  part('① A SERVER ON THE MACHINE ANSWERS AND CLOSES');
  {
    const [g, r] = await Promise.all([now, was].map(async (l) => letGo(await serverReply(l))));   // a link of its own each
    ok(good(g), `the caller has every byte: ${said(g.got)}; it was told of no end while the last ${LAST} were on hold, and the channel is gone after them`, seen(g));
    ok(cutShort(r), `RED: the end's word passed them: ${said(r.got)}, the last ${LAST} fell away and nothing said so`, seen(r));
    const STARVES = M.load(CREL, anchored(csrc, 'if (dataFn(b) === false) owed += b.length;', 'if (!dataFn(b)) owed += b.length;', CREL), 'hub-grants-the-truthy').DeviceManager;
    const [[rest, plain], restOld, restR, plainR] = await Promise.all([(async () => [await restingCaller(now), await plainCaller(now, HEAD.length)])(), restingCaller(oldAgent), restingCaller(was), linkTo(dNow, STARVES, 'starves').then((l) => plainCaller(l, W))]);
    ok(rest.filled && !rest.early && !rest.told && rest.owed === W && rest.whole, `A CALLER THAT RESTS meanwhile is told of no end; it takes on and has every byte (${rest.n} of ${BODY.length}), then one end`, rest);
    ok(restOld.filled && !restOld.early && restOld.told && restOld.owed === W && restOld.whole, `…the same beside an older agent, which says its end at once: the caller hears it behind the last byte (${restOld.n} of ${BODY.length})`, restOld);
    ok(restR.filled && restR.early && restR.n === 3 * W, `RED (that word taken as it is said): the caller hears the end while it rests, and the last ${LAST} never come`, restR);
    ok(plain.round && plain.n === HEAD.length && plain.granted === HEAD.length && plainR.round && plainR.n === W && plainR.granted === 0, 'a caller whose reader gives nothing back is granted all it is given, past one window (RED: a hub that wants a yes stands at the first)', { plain, plainR });
  }

  part('② A PROGRAM ON THE MACHINE SENDS AND CLOSES');
  {
    const [g, r] = await Promise.all([now, was].map(async (l) => letGo(await programSends(l))));
    ok(good(g), `the hub's door has every byte: ${said(g.got)}, and the channel is gone`, seen(g));
    ok(cutShort(r), `RED: ${said(r.got)}`, seen(r));
  }

  part('③ THE HUB\'S OWN DOOR ANSWERS AND CLOSES');
  {
    const [g, r] = await Promise.all([now, was].map(async (l) => letGo(await doorReply(l), 'down')));
    ok(good(g), `the program has every byte: ${said(g.got)}, and the channel is gone`, seen(g));
    ok(cutShort(r), `RED: ${said(r.got)}`, seen(r));
    const cutBy = async (d, name) => { const l = await linkTo(d, NOW, name); return lateReader(l, async () => { await l.dies(); await (await linkTo(d, NOW, `${name}-next`)).round(); }); };   // the next link is served after the agent has seen the first one end
    const [late, blind, gone, goneR] = await Promise.all([lateReader(now), linkTo(dNow, BLIND, 'blind').then((l) => lateReader(l)), cutBy(dNow, 'dies'), cutBy(dKeeps, 'dies-red')]);
    ok(late.whole, `a program that reads only after the door has ended has every byte too: ${late.n} of ${late.put}, ${late.owes} of them from the agent's own memory`, late);
    ok(late.held && late.free && blind.whole && !blind.held, 'until it has them that channel counts as work of the link, so an update of the agent waits for it (RED: a hub that forgets it at the door\'s end)', { late, blind });
    ok(gone.whole, `AND THE LINK MAY END MEANWHILE: ${gone.n} of ${gone.put}`, gone);
    ok(goneR.owes > 0 && goneR.n < goneR.put, `RED: an agent whose link takes the rest with it: ${goneR.n} of ${goneR.put}`, goneR);
  }

  part('④ AN ABORT DOES NOT WAIT');
  {
    // the last piece is read by the machine's end before the reset (l.round), else it would be the reset that is read
    const reset = async (s, l) => { s.write(TAIL); await l.round(); s.resetAndDestroy(); };
    for (const [who, scene] of [['a server of the machine', serverReply], ['a program of the machine', programSends]]) {
      const r = await scene(now, { stands: true, end: reset }), told = !!(await until(() => now.told.includes(r.chan)));
      now.noGrant.delete(r.chan); now.conn.mux.credit(r.chan, W); const round = await now.round();
      ok(r.filled && told && round && now.bytes.get(r.chan) === 3 * W, `${who} resets: the hub is told with not a byte more granted, and the last ${LAST} do not follow, a late grant or not`, { filled: r.filled, told, round, bytes: now.bytes.get(r.chan) });
    }
    let queued = false;
    const r = await doorReply(now, { end: async (s, l, chan) => { s.write(TAIL); queued = !!(await until(() => l.conn.mux.queued(chan) === LAST)); s.resetAndDestroy(); } }), at = !!(await until(() => !now.conn.mux._sendWin.has(r.chan)));
    now.release('down'); await until(() => r.got.ended); const after = !!(await until(() => now.gone(r.chan)));
    ok(r.filled && queued && at && after && r.got.ended && r.got.n === 3 * W, 'the hub\'s own door resets: what was queued is dropped before a grant comes, and the program\'s connection ends without them', { ...seen(r), queued, at, after });
  }

  part('⑧ THE SMALL ENDS');
  {
    const srv = await listenOn((s) => s.end()), t = taker(), f = await now.dm.tcpForward(srv.address().port); f.onData = t.take; f.onClose = () => { t.ended = true; };
    await until(() => t.ended); const gone = !!(await until(() => now.gone(f.chan))), times = now.told.filter((c) => c === f.chan).length;
    ok(t.ended && t.n === 0 && gone && times === 1, 'a server that closes without a byte: the caller hears one end, and the channel is gone', { ended: t.ended, n: t.n, gone, times });
    const door = await listenOn((s) => s.end()), { port } = await now.dm.reverseForward({ port: 0, connectLocal: () => net.connect(door.address().port, '127.0.0.1') });
    const seenN = now.accepted.length, p = net.connect(port, '127.0.0.1'); socks.push(p); p.on('error', () => { }); p.resume(); let ended = false; p.on('close', () => { ended = true; });
    await until(() => ended && now.accepted.length > seenN); const chan = now.accepted[seenN], pGone = !!(await until(() => now.gone(chan)));
    ok(ended && p.bytesRead === 0 && pGone, 'the hub\'s own door closes without a byte: the same for the program', { ended, n: p.bytesRead, gone: pGone });

    const no = now.conn.nextChan, why = await now.dm.tcpForward(1).then(() => 'it connected', (e) => String(e.message)), told = !!(await until(() => now.told.includes(no))), hubGone = now.gone(no);
    now.conn.mux.data(no, PIECE); const round = await now.round(), left = now.conn.mux._sendWin.get(no); now.conn.mux.forget(no);   // an entry that stood would grant them
    ok(/ECONNREFUSED/.test(why) && told && hubGone && round && left === W - PIECE.length, 'a dial that is refused: the caller is told why, the close word follows it, and neither end keeps an entry (bytes sent there are granted by nobody)', { why, told, hubGone, left });

    const h = await programSends(now, { stands: true }); h.there.write(FILL);
    const took = !!(await until(() => now.given.get(h.chan) === W && now.conn.mux._sendWin.get(h.chan) === W)), waits = !now.told.includes(h.chan);
    now.noGrant.delete(h.chan); now.conn.mux.credit(h.chan, W); await until(() => h.got.ended); const hGone = !!(await until(() => now.gone(h.chan)));
    ok(h.filled && !h.early && took && waits && h.got.whole() && h.got.ended && hGone && h.p.bytesRead === 0, `NAMED, NOT CURED: a program that closes its sending side and waits for the reply gets none of it, as before the rule. What it sent is whole (${said(h.got)}); the ${W} bytes of reply that came while its end waited were taken and granted, and nobody is told`, { ...seen(h), took, waits, reply: h.p.bytesRead });
  }

  part('⑤ WHAT ENDS THE WAIT');
  {
    const late = async (l, chan) => { l.noGrant.delete(chan); const a = await l.round(); l.conn.mux.credit(chan, W); return a && (await l.round()); };   // a grant after it: nothing may come of it
    const c = await serverReply(now, { stands: true }); c.f.close();
    ok(c.filled && !c.early && (await late(now, c.chan)) && now.bytes.get(c.chan) === 3 * W && now.told.includes(c.chan), 'the caller leaves while the machine\'s end waits: not a byte more is sent on that channel, and its end is told', { bytes: now.bytes.get(c.chan), told: now.told.includes(c.chan) });
    const d = await programSends(now, { stands: true }); d.there.destroy(); const dGone = !!(await until(() => now.gone(d.chan)));
    ok(d.filled && !d.early && dGone && (await late(now, d.chan)) && now.bytes.get(d.chan) === 3 * W && now.told.includes(d.chan), 'the hub\'s door leaves while a program\'s end waits: the same', { gone: dGone, bytes: now.bytes.get(d.chan), told: now.told.includes(d.chan) });
    const e = await programSends(now, { stands: true }); e.there.write(FILL); e.there.write(FILL); const eTold = !!(await until(() => now.told.includes(e.chan)));
    ok(e.filled && !e.early && eTold && now.bytes.get(e.chan) === 3 * W, 'the hub\'s door goes on sending to a program that has ended: past one window the end is told without the last bytes, and neither side stands', { told: eTold, bytes: now.bytes.get(e.chan) });
    const p = await doorReply(now), waits = now.conn.mux.queued(p.chan) === LAST && now.conn.sessions.has(p.chan); now.conn.mux.onControl({ op: 'tcp-close', chan: p.chan }, 0);   // the program's leaving, its word handed in alone (on the way it stands behind the grants)
    ok(p.filled && waits && now.gone(p.chan), 'the program leaves while the hub\'s end waits: the channel is gone', { waits, gone: now.gone(p.chan) }); now.release('down'); p.p.destroy();
    const after = await letGo(await serverReply(now));
    ok(good(after), 'the next channel of the same link is whole', seen(after));
    const [[last, wait3, h], hR] = await Promise.all([(async () => [await serverReply(now, { stands: true }), await programSends(now, { stands: true }), await lateDoor(now)])(), linkTo(dNow, KEEPS, 'keeps-rest').then((l) => lateDoor(l))]);
    await until(() => last.got.ended && wait3.got.ended);
    ok(last.got.ended && last.got.n === 3 * W && wait3.got.ended, 'the link ends while two ends wait: the caller and the hub\'s door are told', { caller: seen(last), door: seen(wait3) });
    ok(h.whole && !h.counted, `and what a program had sent whole is given to the hub's door though the link has ended: ${h.n} of ${h.put}, ${h.owes} of them from the hub's memory (no work of the link: an update of the agent need not wait)`, h);
    ok(hR.told && hR.owes > 0 && hR.n < hR.put, `RED: a hub that keeps that socket in the link's map: ${hR.n} of ${hR.put}`, hR);
    const again = await linkTo(dNow, NOW, 'again'), g = await letGo(await serverReply(again));
    ok(good(g), 'the same agent serves the next link', seen(g));

    part('⑨ A CALLER THAT LEFT BEHIND ITS UPLOAD');
    const SENT = M.load(CREL, anchored(csrc, 'handle.untaken = () => conn.mux.queued(chan) + Math.max(0, INITIAL_WINDOW - (conn.mux._sendWin.get(chan) ?? INITIAL_WINDOW));', 'handle.untaken = () => conn.mux.queued(chan);', CREL), 'hub-counts-the-sent').DeviceManager;
    const [u, uR, uN] = await Promise.all([leaver(again, 'pf-left', 3 * HELD_MS), linkTo(dWas, SENT, 'counts-the-sent').then((l) => leaver(l, 'pf-left-red', WAIT_MS)), linkTo(dNow, SENT, 'counts-the-sent-now').then((l) => leaver(l, 'pf-left-first', WAIT_MS))]);
    ok(u.whole && u.told && !u.early && u.ended && u.closed, `the program has every byte: ${u.n} of ${u.put}, ${u.owes} of them from the agent's own memory, and then its end`, u);
    ok(uR.told && uR.owes > 0 && uR.queued === 0 && uR.early && uR.n < uR.put, `RED (a hub that asks only what it has not sent yet closes the forward while an older agent still holds a part): ${uR.n} of ${uR.put}`, uR);
    ok(uN.told && uN.early && uN.whole && uN.ended, `the same hub beside this agent: the forward is closed first, and the program is still given what the agent holds for it, ${uN.n} of ${uN.put} (the RED above is its red too: an agent that ends it at once)`, uN);

    part('⑦ A WRITE AFTER THE FAR END CLOSED');
    const RAW = M.load(CREL, anchored(csrc, 'gone || conn.mux.data(chan,', 'conn.mux.data(chan,', CREL), 'hub-writes-on').DeviceManager, raw = await linkTo(dNow, RAW, 'raw');
    const wr = async (l) => { const x = await letGo(await serverReply(l)); const said1 = x.f.write(TAIL); return { said: said1, made: l.conn.mux._sendWin.has(x.chan) }; };
    const w1 = await wr(again), w2 = await wr(raw);
    ok(w1.said === true && !w1.made && w2.made, 'it is dropped, and the channel\'s send state is not made anew (RED: a window nobody would grant again)', { w1, w2 });
  }

  part('⑥ AN OLDER END ON EITHER SIDE');
  {
    const [[a, b], [c, d, q, e]] = await Promise.all([(async () => [await letGo(await serverReply(oldHub)), await letGo(await programSends(oldHub))])(), (async () => [await letGo(await doorReply(oldAgent), 'down'), await letGo(await serverReply(oldAgent, { lookMs: WAIT_MS })), await letGo(await programSends(oldAgent)), await lateReader(oldAgent)])()]);
    ok(a.whole && b.whole, 'this agent with an older hub: what the machine sends is whole', { server: seen(a), program: seen(b) });
    ok(c.whole, 'this hub with an older agent: what the hub sends is whole', seen(c));
    ok(d.filled && d.early && d.whole, `and what a server beside the older agent answers is whole too: it says its end ahead of the last ${LAST}, and this hub's forward still takes them (${said(d.got)})`, seen(d));
    ok(cutShort(q), `(what a program beside it sends to the hub's own door is cut as it was, until that agent is updated: ${said(q.got)})`, seen(q));
    ok(e.owes > 0 && e.n < e.put, `RED of ③'s late reader, and what an older agent still does beside this hub: at the word of the end it lets go what its program had not read (${e.n} of ${e.put})`, e);
  }
} catch (e) {
  ok(false, `the suite threw: ${String((e && e.stack) || e).slice(0, 1200)}`);
}
part(null);
console.log(`(each part's ms: ${parts.map(([n, t]) => `${n.slice(0, 1)} ${t}`).join(' · ')})`);
report();
