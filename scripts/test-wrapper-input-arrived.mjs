#!/usr/bin/env node
// test-wrapper-input-arrived — WHAT WENT ON A LINK THAT DIED MAY NOT HAVE ARRIVED (row B-4816, 主开发 r18297). A conversation of Claude on another machine: a message
// goes on the link, the link dies under it, and nobody said a word of it: it was drawn as sent, and its turn was waited for. Now each attach has a name, the next one
// asks that machine how much of the ones before it came as far as its agent, and what did not is given again, first and once.
// THE WHOLE ROAD, nothing of ours a stand-in: the real wrapper (data/bin/chat-wrapper.js, only its pauses between two attaches made short), the real attach, the real bridge
// and client of the hub, the BUILT agent bundle. In the middle of the link to that machine stands the suite's own WIRE, which reads the frames (src/agentd/mux.js) and
// passes on, swallows, keeps back or cuts what a conversation is given. The program there is a small stand-in that writes down each line it reads, never an agent program.
//  ① swallowed: given again, in its order, before what was typed later · the same without the hub in between (the ssh road) · RED: not asked; the hub does not hand it on; a line measured by its characters
//  ② what an older link brings after it was asked for is dropped · RED (an agent that takes it): the program reads the message twice
//  ③ there, and waiting for a program that does not read: neither again nor back · RED (what waits taken for what never came)
//  ④ …and that program closes its input: back into the box, once, whether a link stands or not · RED: the agent does not tell the link that stands; the answer without that word
//  ⑤ an agent started anew knows no name, an older one gives no count: «not known» is no «did not arrive» · RED: taken for it, the message runs twice
//  ⑥ cut in two, inside a character: into the box, its picture named, and not given again · RED (given again): it is in both places · one that lacks its own end alone gets that end first
//  ⑦ a Stop behind it: into the box, the Stop itself goes · RED: it is given again and runs
//  ⑧ six links that were given nothing push no name out · RED (each has one) · more than four that hold a line: the oldest is not known, and its line runs once · RED (taken for lost)
//  ⑨ its program ends while it waits: back into the box at the end · RED: not said · it ends while what was swallowed is not asked for yet: the same · RED (not asked)
//  ⑩ two links that die between their open and its answer: the one after them asks once more, and the count is the same · RED (each name asked for once)
//  ⑪ the way to the hub ends alone, the machine's link stands: what still waits there for its credit gets it, so the old channel is closed · RED (dropped without credit): it stays for as long as the link
// The count against the link's own word, and what an agent keeps: scripts/test-wrapper-input-counted.mjs.
// Every step waits for what happened, never for a time; what must not come (a second word in the box) is given a moment. A scene that does not form is one red line by that name.
// Run: node scripts/test-wrapper-input-arrived.mjs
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
const { T: TYPE, encodeFrame, INITIAL_WINDOW } = require(path.join(REPO, 'src/agentd/mux.js'));   // the frame, its types and a channel's window are that file's
if (process.platform === 'win32') { console.log('  – SKIPPED BY NAME: a pipe conversation needs mkfifo, which Windows has not'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = 20000;   // how long an answer that must come is waited for (a full machine)
const until = async (fn, ms = LONG, step = 15) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };

const T = scratchDir('input-arrived'), kids = [], started = [];
const endAll = () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } try { endIds(started, 'SIGKILL'); } catch { } try { endDaemonsAndWait(T); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endAll(); process.exit(128 + os.constants.signals[sig]); });
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };   // the wrapper never calls the real prompt-context / stop-check API
for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];

// ── the bundles, and the wrapper with short pauses ──
const AGENT = path.join(REPO, 'src/agentd/agentd.js'), agentSrc = fs.readFileSync(AGENT, 'utf8'), MUT = mutantCopies('input-arrived', REPO);
const bundleOf = async (name, src = null, roads = null) => {
  const outfile = path.join(T, name + '.js');
  await require('esbuild').build({ entryPoints: [AGENT], bundle: true, platform: 'node', external: ['node-pty', 'xlsx'], preserveSymlinks: true, outfile, logLevel: 'error', plugins: [{ name: 'red', setup(b) {
    if (src !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]agentd\.js$/ }, () => ({ contents: src, loader: 'js' }));
    if (roads !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]attach-roads\.js$/ }, () => ({ contents: roads, loader: 'js' }));
  } }] });
  return fs.readFileSync(outfile, 'utf8');
};
const roadsSrc = fs.readFileSync(path.join(REPO, 'src/agentd/attach-roads.js'), 'utf8');
const NO_COUNT = anchored(agentSrc, 'const { sid, chan } = msg, o = this._inputs.open(sid, msg.input,', 'const { sid, chan } = msg, o = this._inputs.open(sid, null,', 'an agent that knows the field');
const CLOSED = '    if (row && row.closed) { back(buf.length); return true; }\n';
const [SRC, SRC_OLDER, SRC_TAKES, SRC_HUSH, SRC_NOCODE] = await Promise.all([bundleOf('agent'), bundleOf('agent-older', NO_COUNT),
  bundleOf('agent-takes', anchored(agentSrc, CLOSED, '', 'what comes after the asking dropped')),
  bundleOf('agent-hush', anchored(agentSrc, CLOSED, '    if (row && row.closed) { return true; }\n', '…and given back'),   // the REDs of ④ and of ⑪ in one agent: no scene meets both
    anchored(roadsSrc, 'row.code = code; for (const tell of row.tell) tell(words(row));', 'row.code = code;', 'told to the link that stands')),
  bundleOf('agent-nocode', agentSrc, anchored(roadsSrc, ', ...(r.code ? { code: r.code } : {}) });', ' });', 'the word in the answer'))]);
const VERSION = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(SRC) || [])[1], WORD = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time

/** one agent of its own root → { at, again(), log() } */
const agent = async (name, src = SRC) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state'); let c, at;
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(state, 'token'), WORD, { mode: 0o600 });
  const up = async () => {
    c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
    c.unref(); kids.push(c);
    at = await until(() => { try { const p = fs.readFileSync(path.join(state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  };
  await up();
  return { name, get at() { return at; }, log: () => { try { return fs.readFileSync(path.join(state, 'agentd.log'), 'utf8'); } catch { return ''; } }, again: async () => { const old = c, end = new Promise((r) => old.once('exit', r)); old.kill('SIGKILL'); await end; try { fs.unlinkSync(at); } catch { } try { fs.unlinkSync(path.join(state, 'socket-path')); } catch { } await up(); } };
};

const FILE = 'data/bin/chat-wrapper.js', wrapperSrc = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const QUICK = anchored(wrapperSrc, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two attaches');
const red = (tag, from, to, what) => MUT.write(FILE, anchored(QUICK, from, to, what), tag);
const CW = MUT.write(FILE, QUICK, 'quick');
const RED_NOT_ASKED = red('not-asked', 'next.asks = new Set(oldFeeds.map((f) => f.id));', 'next.asks = new Set();', 'the ones before it asked for');
const RED_WAITS = red('waits', '(f.silent ? countLate : countArrived)(f, arrived);', '(f.silent ? countLate : countArrived)(f, taken);', 'what waits there told from what never came');
const LOST = "const notKnown = (f, why) => { oldFeeds = oldFeeds.filter((x) => x !== f);", RED_UNKNOWN = red('unknown', LOST, LOST + ' if (f.lostAfter === null) { countArrived(f, 0); return; }', 'not known is not «did not arrive»');
const RED_TORN = red('torn', 'goAgain(f, past.filter(whole)), torn = past.find((r) => !whole(r));', 'goAgain(f, past), torn = null;', 'a line cut in two is said');
const RED_STOP = red('stop', 'if (isStop(line)) stopped = !over;', '', 'a Stop behind it');
const RED_STOP2 = red('stop2', 'let stopped = !over && inputQueue.some(isStop);', 'let stopped = false;', 'a Stop typed while the link was down');
const RED_NAMES = MUT.write(FILE, anchored(anchored(QUICK, '  if (!f.rows.length && !f.again.length && !f.wait && !askedRows.some((r) => r.of === f)) return;\n', '', 'one that was given nothing needs no name'), 'if (code || !f.rows.length) oldFeeds', 'if (code) oldFeeds', '…and one that holds nothing goes'), 'names');
const RED_BARE = red('bare', '  if (bare && endOwed !== bare.line) sayCut(bare.line, 1);\n', '', 'its end given first');
const RED_END = red('end', 'for (const f of oldFeeds.splice(0).concat(feed)) sayUnread(f, why, true);', 'sayUnread(feed, why, true);', "the wrapper's end says theirs too");
const RED_ONCE = red('once', 'next.asks = new Set(oldFeeds.map((f) => f.id));', 'next.asks = new Set(oldFeeds.filter((f) => !f.once && (f.once = true)).map((f) => f.id));', 'asked for until an answer is here');
const RED_CHARS = red('chars', 'Buffer.byteLength(line) + 1', 'line.length + 1', 'a line measured in bytes');
const BRIDGE = 'src/dial-session-bridge.js', CLIENT = 'src/agentd/client.js', ATTACH = path.join(REPO, 'src/agentd/attach-cli.js');
const { DialSessionBridge } = require(path.join(REPO, BRIDGE)), { DeviceManager } = require(path.join(REPO, CLIENT));
const RED_BRIDGE = MUT.load(BRIDGE, anchored(fs.readFileSync(path.join(REPO, BRIDGE), 'utf8'), '              ...(msg.input ? { input: msg.input } : {}),', '             ', 'the names handed on'), 'bridge').DialSessionBridge;
const RED_CLIENT = MUT.load(CLIENT, anchored(fs.readFileSync(path.join(REPO, CLIENT), 'utf8'), 'exited: m.exited, inputs: m.inputs });', 'exited: m.exited });', 'the answer handed on'), 'client').DeviceManager;
const hub = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, token: WORD })); });
await new Promise((r) => hub.listen(0, '127.0.0.1', r));

// ── THE WIRE: [u32 length][u8 type][u32 channel][payload], as src/agentd/mux.js writes them. What a conversation is given = DATA on a channel that is not 0. `mute`: so many links end at the open's answer, which is not passed on ──
const { DATA, CLOSE, PING, PONG } = TYPE;
const framesOf = (on) => { let acc = Buffer.alloc(0); return (d) => { acc = Buffer.concat([acc, d]); while (acc.length >= 4 && acc.length >= 4 + acc.readUInt32BE(0)) { const n = 4 + acc.readUInt32BE(0), f = acc.subarray(0, n); acc = acc.subarray(n); on(f[4], f.readUInt32BE(5), f.subarray(9), f); } }; };
const wireTo = async (A) => {
  const W = { up: true, links: [], mute: 0 };
  const srv = net.createServer((s) => {
    s.on('error', () => { }); if (!W.up) { s.destroy(); return; }
    const a = net.connect({ path: A.at }), L = { s, a, given: 0, eaten: 0, left: Infinity, noEnd: false, kept: null, only: null, chan: null, closed: new Set(), pongs: 0, back: 0 }; W.links.push(L); a.on('error', () => { });
    s.on('data', framesOf((type, chan, b, whole) => {
      if (type === CLOSE) L.closed.add(chan);
      if (type !== DATA || chan === 0) { a.write(whole); return; }
      if (L.only !== null && chan !== L.only) { a.write(whole); return; }   // …held back on that channel alone
      L.chan = chan; L.given += b.length; const n = L.noEnd && b.at(-1) === 10 ? b.length - 1 : Math.min(b.length, L.left); L.left -= n;
      if (n) a.write(encodeFrame(DATA, chan, b.subarray(0, n)));
      if (n < b.length) { L.eaten += b.length - n; if (L.kept) L.kept.push(encodeFrame(DATA, chan, b.subarray(n))); }
    }));
    a.on('data', framesOf((type, chan, b, whole) => { L.back++; if (W.mute && type === DATA && chan === 0 && b.includes('"pipe-session-open"')) { W.mute--; s.destroy(); return; } if (type === PONG && L.asked) { L.asked--; L.pongs++; return; } s.write(whole); }));
    s.on('close', () => { if (!L.kept) a.end(); }); a.on('close', () => s.destroy());
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); W.port = srv.address().port;
  W.close = () => new Promise((r) => { for (const L of W.links) { L.s.destroy(); L.a.destroy(); } srv.close(r); });
  Object.defineProperty(W, 'now', { get: () => W.links.at(-1) });
  /** that agent has handled all that was passed on to it: its answer to a ping that stands behind it */
  W.handled = async (L = W.now) => { const n = L.pongs; L.asked = (L.asked || 0) + 1; L.a.write(encodeFrame(PING, 0)); return !!(await until(() => L.pongs > n)); };
  return W;
};

// ── the program on that machine: it writes down what it reads (`in`), and answers a message with a turn. `waits`: it reads nothing before a file says so; `shuts`: it closes its input and lives ──
const PROG = `const fs = require('fs'), d = process.env.IA_DIR, there = (f) => fs.existsSync(d + '/' + f), say = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const idle = () => say({ type: 'system', subtype: 'session_state_changed', state: 'idle' }); let b = '', did = false; setTimeout(() => process.exit(0), 60000);
const read = () => { did = true; process.stdin.setEncoding('latin1'); process.stdin.on('data', (x) => { fs.appendFileSync(d + '/in', x, 'latin1'); b += x; for (let i; (i = b.indexOf('\\n')) >= 0; b = b.slice(i + 1)) { let o = null; try { o = JSON.parse(b.slice(0, i)); } catch { }
  if (o && o.type === 'user') { say({ type: 'system', subtype: 'init', session_id: 'c1' }); say({ type: 'result', subtype: 'success', is_error: false, session_id: 'c1' }); idle(); } } }); };
idle(); if (!process.env.IA_WAITS) read(); setInterval(() => { if (there('over')) process.exit(0); if (did) return; if (there('reads')) read(); else if (there('shuts')) { did = true; fs.closeSync(0); fs.writeFileSync(d + '/shut', ''); say({ type: 'ia_shut' }); } else if (there('ends')) process.exit(0); }, 15);`;
const bytes = (line) => Buffer.byteLength(line) + 1, CHARS = '链路断开之前说过的话。'.repeat(40), PICTURED = '一张图片';
const said = (id, words = '', more = []) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: `${id} ${words}` }, ...more] }, webui_msg_id: id });
const asks = (id, subtype = 'mcp_status') => JSON.stringify({ type: 'control_request', request_id: id, request: { subtype } });
const MOMENT = 100, wide = (n) => 'x'.repeat(n), HALF = 100000;   // more than a pipe holds (64 KiB at the most), less than a link's window

/** one conversation over one wire, its scene, what became of it */
let seq = 0;
const scene = async (A, { wrapper = CW, waits = false, direct = false, loop = false, Bridge = DialSessionBridge, Device = DeviceManager }, run) => {
  const sid = 'ia-' + ++seq, d = path.join(T, sid), f = {}; fs.mkdirSync(d);
  const W = await wireTo(A), mark = (n) => fs.writeFileSync(path.join(d, n), ''), text = (n) => { try { return fs.readFileSync(path.join(d, n), 'latin1'); } catch { return ''; } };
  let port = W.port, bridge = null, dm = null, front = null, way = null;
  if (!direct) {
    dm = new Device({ dataDir: d, bundlePath: path.join(T, 'agent.js'), version: VERSION, log: () => { }, transport: { kind: 'stream', hostToken: WORD, getStream: () => net.connect(W.port, '127.0.0.1') } });
    bridge = new Bridge({ deviceForDial: async () => dm, hostTokenFor: () => WORD, log: () => { } }); port = await bridge.ensure({ sid, deviceId: 'd-' + sid });
    if (loop) { const to = port; front = net.createServer((s) => { way = s; const h = net.connect(to, '127.0.0.1'); for (const x of [s, h]) x.on('error', () => { }); s.pipe(h); h.pipe(s); s.on('close', () => h.destroy()); h.on('close', () => s.destroy()); }); await new Promise((r) => front.listen(0, '127.0.0.1', r)); port = front.address().port; }   // between the attach and the hub: it can end alone
  }
  const cfg = path.join(d, 'attach.json'); fs.writeFileSync(cfg, JSON.stringify({ tcp: { port }, hub: { port: hub.address().port }, sid, version: VERSION, spawn: { cmd: process.execPath, args: ['-e', PROG], cwd: HOMEN, env: { IA_DIR: d, ...(waits ? { IA_WAITS: '1' } : {}) } } }), { mode: 0o600 });
  const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), process.execPath, ATTACH, '--config', cfg, '--offset', '__VS_OFFSET__'], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: sid, VIBESPACE_SESSION_TOKEN: 'fixture' }, stdio: ['pipe', 'pipe', 'pipe'] });
  kids.push(w); const recs = [], closed = new Promise((r) => w.on('close', r)); let part = ''; w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const S = {
    W, mark, recs, note: {}, endsLoop: () => way.destroy(), queued: (ch) => dm._conn.mux.queued(ch), read: (line) => text('in').includes(Buffer.from(line.slice(1) + '\n').toString('latin1')),   // to the byte; the wrapper lays its stamp in front of a person's line (stampFrame)
    /** that agent has written down that the program will not take what waits for it */
    lost: async () => !!(await until(() => A.log().includes(`pipe-session ${sid}: its input did not arrive`))),
    gone: async () => { const m = /attached sid=\S+ pid=(\d+)/.exec(S.journal()); return !!m && !!(await until(() => idOf(Number(m[1])) === null)); },   // its program is over
    there: (n) => fs.existsSync(path.join(d, n)), journal: () => text('chat-wrapper.log'), type: (...lines) => w.stdin.write(lines.join('\n') + '\n'), ended: () => w.exitCode !== null,
    /** every line that program read, by its name; `half`: one that is no line of ours */
    got: () => text('in').split('\n').slice(0, -1).map((l) => { try { const o = JSON.parse(l); return o.type === 'user' ? o.webui_msg_id || o.message.content[0].text.split(' ')[0] : o.request_id; } catch { return l === '' ? 'end' : 'half'; } }),
    box: () => recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => (r.items || []).map((it) => `${it.msgId} ${r.by}`)), items: () => recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => r.items || []),
    acked: (id) => until(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === id)), stands: (n) => until(() => (S.journal().match(/\] attached sid=/g) || []).length >= n),
    /** these lines are given, and all of them have come as far as the wire */
    gives: async (...lines) => { const L = W.now, at = L.given; S.type(...lines); return !!(await until(() => L.given - at >= lines.reduce((n, l) => n + bytes(l), 0))); },
    drop: () => { W.now.s.destroy(); },
  };
  f.up = !!(await until(() => recs.some((r) => r.type === 'system' && r.subtype === 'session_state_changed'))) && !!(await S.stands(1));
  Object.assign(f, await run(S, W));
  const got = S.got().join(); S.type(asks('zz')); f.all = !!(await until(() => S.ended() || recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'zz'))); if (S.ended()) await Promise.race([closed, sleep(LONG)]);   // that program's lines are read from a file, what the wrapper says from its output: behind this receipt, or its end, all that it said before has been read too
  const out = { f, note: S.note, got, box: S.box().join(), tail: S.journal().split('\n').filter((l) => /input |interrupt|reconnect|exited/.test(l)).slice(-9).map((l) => l.slice(25, 200)) };
  for (const m of S.journal().matchAll(/attached sid=\S+ pid=(\d+)/g)) { const id = idOf(Number(m[1])); if (id && !started.some((x) => x.pid === id.pid)) started.push(id); }
  if (w.exitCode === null) w.kill('SIGKILL'); mark('over'); try { bridge?.close(sid); } catch { } try { dm?.stop?.(); } catch { } if (front) { way?.destroy(); front.close(); } await W.close();
  return out;
};
const formed = (r) => Object.values(r.f).every((v) => v === true);
/** the program has read this one: whatever was given before it has been read, or never will be */
const probe = async (S, id) => { S.type(asks(id)); return !!(await until(() => S.got().includes(id))); };

const swallowed = async (S, W) => {
  const f = {}, m1 = said('m1', CHARS), m2 = said('m2', '吞掉了'); f.first = await S.gives(m1); f.read = !!(await until(() => S.got().includes('m1'))); f.whole = S.read(m1);
  W.now.left = 0; f.eaten = await S.gives(asks('c1'), m2); W.mute = S.mute || 0; S.drop(); S.type(said('m3', 'typed later')); f.again = !!(await S.stands(2)); f.probe = await probe(S, 'p1'); await until(() => S.got().includes('m3'), S.hold || LONG);
  f.words = S.read(m2) === !S.hold; f.muted = W.mute === 0; return f;
};
const muted = (fn) => (S, W) => { S.mute = 2; return fn(S, W); };
const TWICE = (r, id) => r.got.split(',').filter((x) => x === id).length;
const late = async (S, W) => {
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1')));
  const L = W.now; L.kept = []; L.left = 0; f.eaten = await S.gives(said('m2', 'late')); S.drop(); f.again = !!(await S.stands(2)); f.came = !!(await until(() => S.got().includes('m2')));
  for (const x of L.kept.splice(0)) L.a.write(x); f.handled = await W.handled(L); f.probe = await probe(S, 'p1');
  return f;
};
const waiting = (then) => async (S, W) => {   // the program reads nothing: what is given fills its pipe, and the rest waits at the agent
  const f = {}; f.given = await S.gives(said('m1', wide(HALF)), asks('c2')); f.handled = await W.handled(); Object.assign(f, await then(S, W)); return f;
};
const reads = waiting(async (S) => { S.drop(); const again = !!(await S.stands(2)); S.mark('reads'); return { again, probe: await probe(S, 'p1') }; });
const shutsAfter = waiting(async (S) => { S.drop(); const again = !!(await S.stands(2)); S.mark('shuts'); const shut = !!(await until(() => S.recs.some((r) => r.type === 'ia_shut'))); await until(() => S.box().length, S.hold || LONG); await sleep(MOMENT); return { again, shut }; });
const shutsBetween = waiting(async (S, W) => { W.up = false; S.drop(); S.mark('shuts'); const shut = !!(await until(() => S.there('shut'))), lost = await S.lost(); W.up = true; const again = !!(await S.stands(2)); await until(() => S.box().length, S.hold || LONG); await sleep(MOMENT); return { again, shut, lost }; });
const restarted = (A) => async (S) => {
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1'))); S.drop(); await A.again(); f.again = !!(await S.stands(2)); f.next = await S.gives(said('m2')); f.probe = await probe(S, 'p1'); return f;
};
const PICTURE = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: wide(HALF) } };
const cut = async (S, W) => {
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1')));
  const m = JSON.stringify({ ...JSON.parse(said('m2', PICTURED, [PICTURE])), uuid: crypto.randomUUID() }); W.now.left = Buffer.byteLength(m.slice(0, m.indexOf(PICTURED))) + 1; f.eaten = await S.gives(m);   // …after the first of a character's three bytes (a line that has its stamp goes as it is, so this is the place)
  f.handled = await W.handled(); S.drop(); f.again = !!(await S.stands(2)); f.probe = await probe(S, 'p1'); f.next = await S.gives(said('m3')); f.last = await probe(S, 'p2');
  return { ...f, ...(S.items().length ? { said: S.items().every((it) => it.text === 'm2 ' + PICTURED && JSON.stringify((it.attachments || []).map((x) => [x.type, x.mime])) === '[["image","image/png"]]') } : {}) };
};
const bare = async (S, W) => {
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1')));
  W.now.noEnd = true; f.eaten = await S.gives(said('m2', 'its end alone is missing')); f.kept = W.now.eaten === 1; f.handled = await W.handled(); S.drop(); f.again = !!(await S.stands(2)); await until(() => S.got().includes('m2'), S.hold || LONG); f.early = S.got().includes('m2') === !S.hold; f.probe = await probe(S, 'p1'); return f;
};
const stop = (when) => async (S, W) => {
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1'))); W.now.left = 0;
  const m = said('m2', 'stopped'), s = asks('stop', 'interrupt');
  if (when === 'on the link') { f.eaten = await S.gives(m) && await S.gives(s); S.drop(); } else { f.eaten = await S.gives(m); W.up = false; S.drop(); f.down = !!(await until(() => /reconnect #/.test(S.journal()))); S.type(s); f.typed = !!(await until(() => /interrupt: dropped/.test(S.journal()))); W.up = true; }
  f.again = !!(await S.stands(2)); f.stop = !!(await until(() => S.got().includes('stop'))); f.probe = await probe(S, 'p1'); return f;
};
const sixDrops = waiting(async (S) => { let n = 1; for (let i = 0; i < 6; i++) { S.drop(); if (!await S.stands(++n)) return { drops: false }; } S.mark('shuts'); const shut = !!(await until(() => S.recs.some((r) => r.type === 'ia_shut'))); await until(() => S.box().length, S.hold || LONG); await sleep(MOMENT); return { drops: true, shut }; });
const sixHold = (named) => waiting(async (S, W) => { let n = 1; const f = {}; for (let i = 3; i < 8; i++) { S.drop(); f['stands' + i] = !!(await S.stands(++n)); f['given' + i] = await S.gives(asks('c' + i)); f['handled' + i] = await W.handled(); } S.drop(); f.last = !!(await S.stands(++n)); if (named) f.pushed = /more than 4 links/.test(S.journal()); S.mark('reads'); f.probe = await probe(S, 'p1'); return f; });
const ends = waiting(async (S, W) => { W.up = false; S.drop(); S.mark('ends'); const lost = await S.lost(); W.up = true; return { lost, over: !!(await until(S.ended)) }; });
const endsUnasked = async (S, W) => {   // what was swallowed is not asked for yet, and that program ends
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1')));
  W.now.left = 0; f.eaten = await S.gives(said('m2', '吞掉了')); W.up = false; S.drop(); S.mark('over'); f.gone = await S.gone(); W.up = true; f.over = !!(await until(S.ended)); return f;
};
const loopEnds = async (S, W) => {   // more than a channel's window, all of it held on the wire; then the attach's own way to the hub ends, the machine's link stands
  const f = {}; f.first = await S.gives(said('m1')); f.read = !!(await until(() => S.got().includes('m1')));
  const L = W.now, old = L.chan, m = said('m2', wide(INITIAL_WINDOW)); Object.assign(L, { kept: [], left: 0, only: old }); S.type(m);
  f.queued = !!(await until(() => S.queued(old) > 0)); S.endsLoop(); f.again = !!(await S.stands(2)); f.same = W.now === L; f.came = !!(await until(() => S.got().includes('m2'))); f.stays = !L.closed.has(old);
  L.left = Infinity; for (const x of L.kept.splice(0)) L.a.write(x); S.note.closed = !!(await until(() => L.closed.has(old), S.hold || LONG)); f.probe = await probe(S, 'p1'); return f;
};
const HOLD = 1500, held = (fn) => (S, W) => { S.hold = HOLD; return fn(S, W); };   // how long a RED's silence is watched

const [A, OLD, TAKES, HUSH, NOCODE, R1, R2] = await Promise.all([agent('agent-0'), agent('older', SRC_OLDER), agent('takes', SRC_TAKES), agent('hush', SRC_HUSH), agent('nocode', SRC_NOCODE), agent('again-1'), agent('again-2')]);
const X = {}, took = {}, T0 = Date.now();
await Promise.all(Object.entries({
  s1: [A, {}, swallowed], s1d: [A, { direct: true }, swallowed], r1: [A, { wrapper: RED_NOT_ASKED }, held(swallowed)], r1b: [A, { Bridge: RED_BRIDGE }, held(swallowed)], r1c: [A, { Device: RED_CLIENT }, held(swallowed)], r1e: [A, { wrapper: RED_CHARS }, held(swallowed)],
  s2: [A, {}, late], r2: [TAKES, {}, late], s3: [A, { waits: true }, reads], r3: [A, { waits: true, wrapper: RED_WAITS }, reads],
  s4: [A, { waits: true }, shutsAfter], r4: [HUSH, { waits: true }, held(shutsAfter)], s4b: [A, { waits: true }, shutsBetween], r4b: [NOCODE, { waits: true }, held(shutsBetween)],
  s5: [R1, {}, restarted(R1)], r5: [R2, { wrapper: RED_UNKNOWN }, restarted(R2)], s5o: [OLD, { waits: true }, reads],
  s6: [A, {}, cut], r6: [A, { wrapper: RED_TORN }, cut], s6b: [A, {}, bare], r6b: [A, { wrapper: RED_BARE }, held(bare)],
  s7: [A, {}, stop('on the link')], r7: [A, { wrapper: RED_STOP }, stop('on the link')], s7b: [A, {}, stop('while it is down')], r7b: [A, { wrapper: RED_STOP2 }, stop('while it is down')],
  s8: [A, { waits: true }, sixDrops], r8: [A, { waits: true, wrapper: RED_NAMES }, held(sixDrops)], s8b: [A, { waits: true }, sixHold(true)], r8b: [A, { waits: true, wrapper: RED_UNKNOWN }, sixHold(false)],
  s9: [A, { waits: true }, ends], r9: [A, { waits: true, wrapper: RED_END }, ends], s9b: [A, {}, endsUnasked], r9b: [A, { wrapper: RED_NOT_ASKED }, endsUnasked],
  s10: [A, { direct: true }, muted(swallowed)], r10: [A, { direct: true, wrapper: RED_ONCE }, held(muted(swallowed))], s11: [A, { loop: true }, loopEnds], r11: [HUSH, { loop: true }, held(loopEnds)],
}).map(async ([k, [a, o, fn]]) => { const t = Date.now(); X[k] = await scene(a, o, fn); took[k] = Date.now() - t; }));
console.log(`  · the scenes took ${Date.now() - T0} ms side by side; the longest: ${Object.entries(took).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, ms]) => `${k} ${ms}`).join(' · ')}`);
const bad = Object.entries(X).filter(([, r]) => !formed(r)).map(([k, r]) => [k, r.f, r.tail]);
ok(bad.length === 0, `(the scenes formed: ${Object.keys(X).length})`, bad);
const is = (r, got, box) => r.got === got && r.box === box, less = (r) => ({ ...r, got: r.got.split(',').filter((x) => x !== 'p1').join() });   // `less`: the probe may stand before a message that waited for its turn
ok(is(less(X.s1), 'm1,c1,m2,m3', ''), '① what the link swallowed is given again, first and in its order: a request, a message; then what was typed later', X.s1);
ok(is(less(X.s1d), 'm1,c1,m2,m3', ''), '① …and so without the hub in between: the attach and that agent alone', X.s1d);
for (const [r, how] of [[X.r1, 'the ones before it not asked for'], [X.r1b, 'the bridge does not hand the names on'], [X.r1c, 'the client does not hand the answer on'], [X.r1e, 'a line measured by its characters, which are fewer than its bytes']]) ok(is(r, 'm1,p1', ''), `RED ① (${how}): the message is gone, and the one typed later waits for its turn`, r);
ok(is(X.r1b, 'm1,p1', '') && is(X.r1c, 'm1,p1', ''), '① …and that is all: beside a hub of an older release the conversation goes on as before, nothing runs twice and nothing comes back', [X.r1b, X.r1c]);
ok(is(X.s2, 'm1,m2,p1', ''), '② what the older link brings after it was asked for is dropped: the message runs once', X.s2);
ok(TWICE(X.r2, 'm2') === 2, 'RED ② (an agent that takes it all the same): it runs twice', X.r2);
ok(is(X.s3, 'm1,c2,p1', ''), '③ what is there and waits for a program that does not read is neither given again nor given back', X.s3);
ok(TWICE(X.r3, 'c2') === 2, 'RED ③ (what waits taken for what never came): it runs twice', X.r3);
ok(is(X.s4, '', 'm1 unread'), '④ …that program closes its input, the next link stands: back into the box, once', X.s4);
ok(is(X.r4, '', ''), `RED ④ (the agent does not tell the link that stands): in ${HOLD} ms nothing is said`, X.r4);
ok(is(X.s4b, '', 'm1 unread'), '④ …it closes it while no link stands: the next answer says so', X.s4b);
ok(is(X.r4b, '', ''), `RED ④ (the answer without that word): in ${HOLD} ms nothing is said`, X.r4b);
ok(is(X.s5, 'm1,m2,p1', ''), '⑤ an agent started anew knows no name: the message it had handed on is not given again, and the conversation goes on', X.s5);
ok(TWICE(X.r5, 'm1') === 2, 'RED ⑤ (not known taken for «did not arrive»): it runs twice', X.r5);
ok(is(X.s5o, 'm1,c2,p1', ''), '⑤ an agent that gives no count: as before, nothing twice and nothing back', X.s5o);
ok(is(X.s6, 'm1,half,p1,m3,p2', 'm2 unread') && X.s6.f.said === true, '⑥ a message cut in two, inside a character, is in the box, its words and its picture named, and is not given again; the next one is a line of its own', X.s6);
ok(TWICE(X.r6, 'm2') === 1 && X.r6.box === '', 'RED ⑥ (given again): the program read a broken line and then the whole message', X.r6);
ok(is(X.s6b, 'm1,m2,p1', ''), '⑥ one that lacks its own end alone has arrived: that end goes first, and it is read with nothing typed behind it', X.s6b);
ok(is(X.r6b, 'm1,m2,p1', ''), `RED ⑥ (its end not given): in ${HOLD} ms it is not read; the next line ends it`, X.r6b);
ok(is(X.s7, 'm1,stop,p1', 'm2 stop') && is(X.s7b, 'm1,stop,p1', 'm2 stop'), '⑦ a Stop behind it, on the same link or typed while none stood: the message is in the box, the Stop goes', [X.s7, X.s7b]);
ok(is(X.r7, 'm1,m2,stop,p1', '') && is(X.r7b, 'm1,m2,stop,p1', ''), 'RED ⑦ (the Stop not looked at): it is given again and runs first', [X.r7, X.r7b]);
ok(is(X.s8, '', 'm1 unread'), '⑧ six links that were given nothing do not push the one out that holds a message: that program closes its input, and it is back', X.s8);
ok(is(X.r8, '', ''), `RED ⑧ (each of them has a name): it was pushed out, and in ${HOLD} ms nothing is said`, X.r8);
ok(is(X.s8b, 'm1,c2,c3,c4,c5,c6,c7,p1', ''), '⑧ more than four that hold a line: the oldest is not known any more, and its lines run once', X.s8b);
ok(TWICE(X.r8b, 'c2') === 2, 'RED ⑧ (the one that went taken for lost): they run twice', X.r8b);
ok(is(X.s9, '', 'm1 exit'), '⑨ its program ends while it waits: back into the box at the end, as the end it is', X.s9);
ok(is(X.r9, '', ''), "RED ⑨ (the wrapper's end says its last link's alone): gone without a word", X.r9);
ok(is(X.s9b, 'm1', 'm2 exit'), '⑨ …it ends before what was swallowed is asked for: back into the box, as the end it is', X.s9b);
ok(is(X.r9b, 'm1', ''), 'RED ⑨ (not asked for): gone without a word', X.r9b);
ok(is(less(X.s10), 'm1,c1,m2,m3', ''), '⑩ two links die between their open and its answer: the third asks once more, is told the same count, and the message goes again, once', X.s10);
ok(is(X.r10, 'm1,p1', ''), 'RED ⑩ (each name asked for once): the message is nowhere', X.r10);
ok(is(X.s11, 'm1,m2,p1', '') && X.s11.note.closed === true, "⑪ the attach's way to the hub ends alone, more than a window of its message on the way: it goes again and runs once, and the old channel gets its credit, so it is closed", X.s11);
ok(is(X.r11, 'm1,m2,p1', '') && X.r11.note.closed === false, `RED ⑪ (dropped without credit): in ${HOLD} ms that channel is not closed`, X.r11);
await new Promise((r) => hub.close(r));
report();
