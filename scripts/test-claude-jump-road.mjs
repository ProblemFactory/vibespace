#!/usr/bin/env node
// test-claude-jump-road — «NOW» REACHES A CLAUDE ON ANOTHER MACHINE OVER THE WHOLE ROAD (row B-60a0, 主开发 r18712, lane bl-paired-term): the real wrapper (data/bin/chat-wrapper.js, only its pauses made short), the real
// attach, the real bridge and client of the hub, the BUILT agent. In the middle of the link stands the suite's own WIRE, which reads the frames (src/agentd/mux.js) and passes on, swallows or keeps back what a conversation
// is given. The program there is a small stand-in that writes down each line it reads and answers an interrupt as the recorded Claude does (its answer first, then the turn's end); no agent program is started.
//  ① asked to stop, it answers, and the message runs first: over the hub's bridge, and on the ssh road
//  ② THE SAME WITH THE AGENT OF 2.369.462, which counts nothing and closes nothing: the proof is that program's own word, so it is served too. That agent is built from its own commit; where its bytes are not the published ones (a package updated since) that is said, and the leg goes on
//  ③ …and where that agent's link swallows the message, nobody can say whether it arrived: it runs nowhere, is never given again, and is said to be not known
//  ④ a stop that is held up on the way: its link is ended, the next one asks that machine, and what comes later is dropped there · RED (an agent that takes it): it stops a turn that began since
// The wrapper's laws one by one: scripts/test-claude-jump-there.mjs. Every step waits for what happened, never for a time. A scene that does not form is one red line by that name.
// Run: node scripts/test-claude-jump-road.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, endDaemonsAndWait, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { endIds, idOf } from './lib/ends-by-identity.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker(), require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const { T: TYPE, encodeFrame } = require(path.join(REPO, 'src/agentd/mux.js'));
if (process.platform === 'win32') { console.log('  – SKIPPED BY NAME: a pipe conversation needs mkfifo, which Windows has not'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LONG = 20000, HOLD = 500;
const until = async (fn, ms = LONG) => { for (const end = Date.now() + ms; ; await sleep(15)) { const v = fn(); if (v || Date.now() > end) return v; } };
const T = scratchDir('jump-road'), kids = [], started = [];
const endAll = () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } try { endIds(started, 'SIGKILL'); } catch { } try { endDaemonsAndWait(T); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endAll(); process.exit(128 + os.constants.signals[sig]); });
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];

// ── the agents ──
const AGENT = path.join(REPO, 'src/agentd/agentd.js'), agentSrc = fs.readFileSync(AGENT, 'utf8');
const bundleOf = async (name, src = null) => {
  const outfile = path.join(T, name + '.js');
  await require('esbuild').build({ entryPoints: [AGENT], bundle: true, platform: 'node', external: ['node-pty', 'xlsx'], preserveSymlinks: true, outfile, logLevel: 'error', plugins: [{ name: 'red', setup(b) { if (src !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]agentd\.js$/ }, () => ({ contents: src, loader: 'js' })); } }] });
  return outfile;
};
/** the agent of 2.369.462 from its own commit, by its own builder: { file, sha, published }; null where this checkout has no such commit (a shallow clone) */
const RELEASED = '2767981844b22de1df3ba3e3decb007b23eaf386';
const releasedAgent = async () => {
  const git = (...a) => spawnSync('git', a, { cwd: REPO, maxBuffer: 1 << 28 });
  if (spawnSync('git', ['cat-file', '-e', `${RELEASED}^{commit}`], { cwd: REPO }).status !== 0) return null;
  const ar = git('archive', '--format=tar', RELEASED, 'src', 'scripts/agentd-bundle.mjs', 'scripts/agentd-bundle-strip.mjs', 'package.json', 'release/agentd/manifest.json'), dst = path.join(T, 'released'); if (ar.status !== 0) return null;
  fs.mkdirSync(dst, { recursive: true }); if (spawnSync('tar', ['-x', '-C', dst], { input: ar.stdout, maxBuffer: 1 << 26 }).status !== 0) return null;
  fs.symlinkSync(fs.realpathSync(path.join(REPO, 'node_modules')), path.join(dst, 'node_modules'));
  const published = JSON.parse(fs.readFileSync(path.join(dst, 'release/agentd/manifest.json'), 'utf8')), { agentdBundle } = await import(pathToFileURL(path.join(dst, 'scripts/agentd-bundle.mjs')).href), file = path.join(T, 'agent-released.js');
  await agentdBundle({ version: published.version, outfile: file }); return { file, version: published.version, published: published.sha256, sha: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
};
const CLOSED = '    if (row && row.closed) { back(buf.length); return true; }\n', NO_COUNT = 'const { sid, chan } = msg, o = this._inputs.open(sid, msg.input,';
const [NOW_FILE, TAKES_FILE, released] = await Promise.all([bundleOf('agent'), bundleOf('agent-takes', anchored(agentSrc, CLOSED, '', 'what comes after the asking dropped')), releasedAgent()]);
const VERSION = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(fs.readFileSync(NOW_FILE, 'utf8')) || [])[1], WORD = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time
const OLD = released || { file: await bundleOf('agent-older', anchored(agentSrc, NO_COUNT, 'const { sid, chan } = msg, o = this._inputs.open(sid, null,', 'an agent that knows the field')), version: VERSION, sha: '', published: '' };
if (!released) console.log('  – this checkout has no commit of 2.369.462: an agent of this tree that does not know the count stands in for it');

/** one agent of its own root → where it listens, and what it says of itself */
const agent = async (name, file, version = VERSION) => {
  const root = path.join(T, name), inst = path.join(root, version), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.copyFileSync(file, path.join(inst, 'agentd.js')); fs.symlinkSync(inst, path.join(root, 'current')); fs.mkdirSync(state, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(state, 'token'), WORD, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  const at = await until(() => { try { const p = fs.readFileSync(path.join(state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  return { at, file, version };
};

// ── the hub's side ──
const FILE = 'data/bin/chat-wrapper.js', MUT = mutantCopies('jump-road', REPO), SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const CW = MUT.write(FILE, anchored(anchored(SRC, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two attaches'), 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 300,', 'said soon'), 'quick');
const ATTACH = path.join(REPO, 'src/agentd/attach-cli.js'), { DialSessionBridge } = require(path.join(REPO, 'src/dial-session-bridge.js')), { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const hub = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(J({ ok: true, token: WORD })); }); await new Promise((r) => hub.listen(0, '127.0.0.1', r));

// ── the wire: what a conversation is given = DATA on a channel that is not 0 ──
const { DATA, PING, PONG } = TYPE;
const framesOf = (on) => { let acc = Buffer.alloc(0); return (d) => { acc = Buffer.concat([acc, d]); while (acc.length >= 4 && acc.length >= 4 + acc.readUInt32BE(0)) { const n = 4 + acc.readUInt32BE(0), f = acc.subarray(0, n); acc = acc.subarray(n); on(f[4], f.readUInt32BE(5), f.subarray(9), f); } }; };
const wireTo = async (A) => {
  const W = { links: [] };
  const srv = net.createServer((s) => {
    s.on('error', () => { }); const a = net.connect({ path: A.at }), L = { s, a, eats: false, eaten: 0, kept: null, pongs: 0, asked: 0 }; W.links.push(L); a.on('error', () => { });
    s.on('data', framesOf((type, chan, b, whole) => { if (type !== DATA || chan === 0 || !L.eats) { a.write(whole); return; } L.eaten += b.length; if (L.kept) L.kept.push(whole); }));
    a.on('data', framesOf((type, chan, b, whole) => { if (type === PONG && L.asked) { L.asked--; L.pongs++; return; } s.write(whole); })); s.on('close', () => { if (!L.kept) a.end(); }); a.on('close', () => s.destroy());
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); W.port = srv.address().port;
  W.close = () => new Promise((r) => { for (const L of W.links) { L.s.destroy(); L.a.destroy(); } srv.close(r); });
  Object.defineProperty(W, 'now', { get: () => W.links.at(-1) });
  /** what was held up arrives now, and that agent has handled it: its answer to a ping behind it */
  W.arrives = async (L) => { for (const x of L.kept.splice(0)) L.a.write(x); const n = L.pongs; L.asked++; L.a.write(encodeFrame(PING, 0)); return !!(await until(() => L.pongs > n)); };
  return W;
};
// ── the program there: a message whose words begin with HOLD keeps its turn open till it is stopped. `own`: a file by which it begins a turn of its own, which stays open too ──
const PROG = `const fs = require('fs'), d = process.env.JR_DIR, say = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), sys = (subtype, more) => say({ type: 'system', subtype, ...more }), state = (s) => sys('session_state_changed', { state: s });
let b = '', open = false, own = false; setTimeout(() => process.exit(0), 60000);
const begin = (ids, stays) => { state('running'); sys('init', { session_id: 'c0ffee00-0000-4000-8000-000000000001', ...(ids ? { user_message_uuids: ids } : {}) }); open = true; if (!stays) end(false); };
const end = (cut) => { open = false; say(cut ? { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming' } : { type: 'result', subtype: 'success', is_error: false }); state('idle'); };
state('idle'); setInterval(() => { if (fs.existsSync(d + '/over')) process.exit(0); if (!own && fs.existsSync(d + '/own')) { own = true; if (open) end(false); begin(null, true); fs.writeFileSync(d + '/own-runs', ''); } }, 15);
process.stdin.on('data', (x) => { b += x; for (let i; (i = b.indexOf('\\n')) >= 0; b = b.slice(i + 1)) { let o = null; try { o = JSON.parse(b.slice(0, i)); } catch { } if (!o) continue; fs.appendFileSync(d + '/in', b.slice(0, i) + '\\n');
  if (o.type === 'user') begin(o.uuid ? [o.uuid] : null, /HOLD/.test(JSON.stringify(o.message)));
  else if (o.type === 'control_request' && o.request.subtype === 'interrupt') { say({ type: 'control_response', response: { subtype: 'success', request_id: o.request_id, response: { still_queued: [] } } }); if (open) end(true); }
  else if (o.type === 'control_request') say({ type: 'control_response', response: { subtype: 'success', request_id: o.request_id, response: {} } }); } });`;

let seq = 0; const WORDS = 'read this first';
const scene = async (A, { direct = false, bound = 60000 }, run) => {
  const sid = 'jr-' + ++seq, d = path.join(T, sid), f = {}; fs.mkdirSync(d); const text = (n) => { try { return fs.readFileSync(path.join(d, n), 'utf8'); } catch { return ''; } }, W = await wireTo(A);
  let port = W.port, bridge = null, dm = null;
  if (!direct) { dm = new DeviceManager({ dataDir: d, bundlePath: A.file, version: A.version, log: () => { }, transport: { kind: 'stream', hostToken: WORD, getStream: () => net.connect(W.port, '127.0.0.1') } }); bridge = new DialSessionBridge({ deviceForDial: async () => dm, hostTokenFor: () => WORD, log: () => { } }); port = await bridge.ensure({ sid, deviceId: 'd-' + sid }); }
  const cfg = path.join(d, 'attach.json'); fs.writeFileSync(cfg, J({ tcp: { port }, hub: { port: hub.address().port }, sid, version: A.version, spawn: { cmd: process.execPath, args: ['-e', PROG], cwd: HOMEN, env: { JR_DIR: d } } }), { mode: 0o600 });
  const w = spawn(process.execPath, [CW, path.join(d, 's.buf'), path.join(d, 's.json'), process.execPath, ATTACH, '--config', cfg, '--offset', '__VS_OFFSET__'], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: sid, VIBESPACE_SESSION_TOKEN: 'fixture', CLAUDE_WEBUI_JUMP_STOP_MS: String(bound) }, stdio: ['pipe', 'pipe', 'pipe'] }); kids.push(w);
  const recs = [], ended = new Promise((r) => w.on('close', r)); let part = ''; w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const kind = (o) => o.webui_msg_id || (o.webui_origin === 'jump' ? (o.message.content[0].text === WORDS ? 'message' : 'MESSAGE') : /^vs-jump-\d/.test(o.request_id) ? 'stop' : o.request_id);
  const S = {
    W, recs, mark: (n) => fs.writeFileSync(path.join(d, n), ''), there: (n) => until(() => fs.existsSync(path.join(d, n))), raw: (o) => w.stdin.write(J(o) + '\n'), journal: () => text('chat-wrapper.log'), got: () => text('in').split('\n').filter(Boolean).map((l) => kind(JSON.parse(l))), has: (k, ms) => until(() => S.got().includes(k), ms).then(Boolean),
    message: (id, words = '') => S.raw({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: `${id} ${words}` }] }, webui_msg_id: id }), stands: (n) => until(() => (S.journal().match(/\] attached sid=/g) || []).length >= n).then(Boolean),
    told: () => recs.filter((r) => r.type === 'jump_notice').map((r) => r.jump.lost || (r.jump.unsure ? 'unsure' : 'runs')).join(), back: () => recs.filter((r) => r.type === 'peer_result' && r.ok === false).map((r) => (r.maybe ? 'maybe' : 'back')).join(), listed: () => (recs.findLast((r) => r.type === 'queue_changed') || { items: [] }).items.filter((x) => x.kind === 'peer').length,
    idle: (n) => until(() => recs.filter((r) => r.state === 'idle').length >= n).then(Boolean),
  };
  f.up = await S.idle(1) && await S.stands(1); S.message('m0', 'HOLD'); f.runs = await S.has('m0'); f.served = !!(await until(() => { try { return J(JSON.parse(text('s.json')).caps.jumpLevels) === '["now"]'; } catch { return false; } }));
  Object.assign(f, await run(S, W)); S.raw({ type: 'control_request', request_id: 'probe', request: { subtype: 'mcp_status' } }); f.probe = await S.has('probe');
  const out = { f, got: S.got().filter((k) => k !== 'probe').join(' '), told: S.told(), back: S.back(), listed: S.listed(), tail: S.journal().split('\n').filter((l) => /jump|input |attached|exited/.test(l)).slice(-7).map((l) => l.slice(25, 210)) };
  for (const m of S.journal().matchAll(/attached sid=\S+ pid=(\d+)/g)) { const id = idOf(Number(m[1])); if (id && !started.some((x) => x.pid === id.pid)) started.push(id); }
  if (w.exitCode === null) w.kill('SIGKILL'); await ended; S.mark('over'); try { bridge?.close(sid); } catch { } try { dm?.stop?.(); } catch { } await W.close(); return out;
};
const JUMP = { type: 'peer-message', text: WORDS, fromName: 'worker one', kind: 'peer', jump: 'now', jumpId: 'rec-1' };
const serves = async (S) => { S.raw(JUMP); const goes = await S.has('MESSAGE'), over = await S.idle(3), named = !!(await until(() => S.listed() === 0)); return { goes, over, named }; };
/** the link swallows the message, and dies */
const swallows = async (S, W) => { S.raw(JUMP); const stop = await S.has('stop'); W.now.eats = true; const eaten = !!(await until(() => W.now.eaten > 0)); W.now.s.destroy(); const again = await S.stands(2), told = !!(await until(() => S.told().includes('unsure'))); S.message('m1'); return { stop, eaten, again, told, next: await S.has('m1') }; };
/** the stop is held up on the way past its bound; the program begins a turn of its own, and then it comes */
const heldUp = async (S, W) => { const L = W.now; L.kept = []; L.eats = true; S.raw(JUMP); const eaten = !!(await until(() => L.eaten > 0)), again = await S.stands(2), back = !!(await until(() => S.back() !== '')); S.mark('own'); const own = await S.there('own-runs'), came = await W.arrives(L); return { eaten, again, back, own, came }; };

const [A, B, C] = await Promise.all([agent('now', NOW_FILE), agent('older', OLD.file, OLD.version), agent('takes', TAKES_FILE)]);
const [bridge, ssh, older, olderSsh, lost, held, takes] = await Promise.all([scene(A, {}, serves), scene(A, { direct: true }, serves), scene(B, {}, serves), scene(B, { direct: true }, serves), scene(B, { direct: true }, swallows), scene(A, { direct: true, bound: 400 }, heldUp), scene(C, { direct: true, bound: 400 }, heldUp)]);
for (const [k, r] of Object.entries({ bridge, ssh, older, olderSsh, lost, held, takes })) { const no = Object.entries(r.f).filter(([, v]) => v !== true).map(([x]) => x); if (no.length) ok(false, `SCENE ${k} did not form: ${no.join(', ')}`, r); }
const runs = (r) => r.got === 'm0 stop MESSAGE' && r.told === 'runs' && r.back === '' && r.listed === 0;
ok(runs(bridge) && runs(ssh), '① asked to stop, that program answers, and the message runs first: over the hub\'s bridge, and on the ssh road', { bridge, ssh });
if (released && OLD.sha !== OLD.published) console.log(`  – the agent of 2.369.462, built from its own commit with this tree's packages, has other bytes than the published one (${OLD.sha.slice(0, 12)}, ${OLD.published.slice(0, 12)}): a package was updated since. Its source is that commit's, and the leg goes by it`);
ok(runs(older) && runs(olderSsh), '② …and it serves the jump as well: the proof is the program\'s own word, no count of that agent', { older, olderSsh });
ok(lost.got === 'm0 stop m1' && lost.told === 'runs,unsure' && lost.back === 'maybe' && lost.listed === 0, '③ its link swallows the message: it runs nowhere, is not given again, and is said to be not known', lost);
ok(held.got === 'm0' && held.told === 'link' && held.back === 'back', '④ a stop held up on the way: its link is ended, the next one asks that machine, and what comes later is dropped there', held);
ok(takes.got === 'm0 stop' && takes.told === 'link', '④ RED (an agent that takes what comes after it was asked): the turn that began since is stopped', takes);
hub.close(); report();
