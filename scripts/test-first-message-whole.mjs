#!/usr/bin/env node
// THE FIRST MESSAGE OF A NEW CHAT REACHES ITS PROGRAM WHOLE, ONCE, AND STANDS IN THE CHAT ONCE (主开发 r19054).
//
// A new chat runs behind two terminals: the hub's own, whose other end the holder's client reads, and the one the holder opens for the wrapper.
// Each is born in LINE mode: it repeats what is written into it, and it keeps no more than about four thousand characters of one line. The holder's
// client sets the first raw before it says its first byte; the wrapper sets the second raw when it starts to read. A page writes the first message
// the moment the hub says `created`, which is before either.
//
// The real hub over a real holder and the real wrapper, a stand-in for the agent program that writes down what it hears. What is slow is slow by a
// file the scene writes: the wrapper's start (`hold-wrapper`), the holder's own (`hold-holder`; its wrapper's terminal is then raw from its birth, so
// that scene reads the hub's terminal ALONE). A message sent a second behind `created` into a wrapper held for two reads the wrapper's terminal ALONE.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, vncEnv, anchored } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
armWatchdog();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 50) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const J = JSON.stringify, sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

const DTACH = ['/usr/bin/dtach', '/usr/local/bin/dtach'].find((p) => fs.existsSync(p));
if (!DTACH) { console.log('SKIP: no dtach on this machine'); process.exit(0); }
const [PORT] = await freePorts(1);
const VNC_ENV = await vncEnv();
const ROOT = mintRoot('first-message'), home = path.join(ROOT, 'home'), BIN = path.join(ROOT, 'fake-bin'), WORK = path.join(home, 'work'), SAID = path.join(ROOT, 'said.log');
const HOLD_WRAPPER = path.join(ROOT, 'hold-wrapper'), HOLD_HOLDER = path.join(ROOT, 'hold-holder'), ENDS = path.join(ROOT, 'ends');
for (const d of ['home/.claude/projects', 'home/.claude/sessions', 'home/.config', 'home/.vibespace', 'home/work', 'fake-bin']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2); if (a[0] === '--version') { console.log('2.1.358 (Claude Code)'); process.exit(0); }
if (!a.includes('stream-json')) process.exit(0);
if (fs.existsSync(${J(ENDS)})) { setTimeout(() => process.exit(3), 1500); } else {
const id = '5f1d0000-0000-4000-8000-' + String(process.pid).padStart(12, '0'), sha = (s) => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 12);
const say = (o) => process.stdout.write(JSON.stringify({ session_id: id, uuid: require('crypto').randomUUID(), ...o }) + '\\n');
say({ type: 'system', subtype: 'init', cwd: process.cwd(), model: 'claude-opus-5-6', tools: [], mcp_servers: [], permissionMode: 'default', slash_commands: [], apiKeySource: 'none' });
let buf = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue; let f = null; try { f = JSON.parse(line); } catch { fs.appendFileSync(${J(SAID)}, JSON.stringify({ cwd: process.cwd(), torn: line.length }) + '\\n'); continue; }
  if (f.type !== 'user') continue; const c = f.message.content, t = typeof c === 'string' ? c : c.map((b) => b.text || '').join('');
  fs.appendFileSync(${J(SAID)}, JSON.stringify({ cwd: process.cwd(), id, n: t.length, sha: sha(t), ...(Array.isArray(c) && c.some((b) => b.type === 'image') ? { picture: sha(c.find((b) => b.type === 'image').source.data) } : {}) }) + '\\n');
  say({ type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'ok', usage: { input_tokens: 1, output_tokens: 1 } }); } }); }
process.stdin.on('end', () => process.exit(0)); process.on('SIGTERM', () => process.exit(0));
`, { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'dtach'), `#!/bin/sh\nif [ "$1" = -c ] && [ -s '${HOLD_HOLDER}' ]; then sleep "$(cat '${HOLD_HOLDER}')"; stty raw -echo; fi\nexec ${DTACH} "$@"\n`, { mode: 0o755 });
const LOGIN_SH = path.join(ROOT, 'login-shell');
fs.writeFileSync(LOGIN_SH, `#!/bin/sh\nPATH='${BIN}':/usr/bin:/bin; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });

const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
{ const f = path.join(wt, 'data/bin/chat-wrapper.js');   // THE SLOW START: the program loads, and does nothing for as long as the scene's file says
  fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), '#!/usr/bin/env node\n', `#!/usr/bin/env node\ntry { const ms = Number(require('fs').readFileSync(${J(HOLD_WRAPPER)}, 'utf8')) || 0; if (ms < 0) process.exit(1); if (ms) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { }\n`, 'the slow start')); }

const hubEnv = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN_SH, CLAUDE_CMD: path.join(BIN, 'claude'), PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CODEX_CMD']) delete hubEnv[k];
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env: hubEnv });
const up = await hub.ready({ ms: 120000 });
check('the scratch hub answers', up === true, hub.log().slice(-600));
if (!up) process.exit(1);

const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
const frames = []; let onCreated = null;
ws.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } frames.push(m); if (m.type === 'created' && onCreated) { const f = onCreated; onCreated = null; f(m); } });
const heard = (cwd) => { try { return fs.readFileSync(SAID, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.cwd === cwd); } catch { return []; } };
const textOf = (m) => (Array.isArray(m && m.content) ? m.content : []).map((b) => (b && b.text) || '').join('');
/** the messages of the person that stand in the chat, as a window that watched it holds them */
const stands = (id) => { const by = new Map(); for (const f of frames) if (f.type === 'msg' && f.sessionId === id && f.message && f.message.role === 'user') by.set(f.message.id, textOf(f.message)); return [...by.values()]; };
const notes = (id) => frames.filter((f) => f.sessionId === id && /did not reach Claude/.test(J(f))).length;

/** every mark that a bubble of the chat was given: «removed», «undelivered» … */
const marks = (id) => frames.filter((f) => f.type === 'msg' && f.sessionId === id && f.op === 'edit' && f.fields && f.fields.queueState).map((f) => [f.fields.queueState, f.fields.doubt || null].join()).join(' ');
const SIZED = (n, bytes) => { const end = ' and the last word'; let s = `the words ${n}`; for (let i = 0; s.length < bytes; i++) s += ` w${i}`; return bytes ? s.slice(0, bytes - end.length) + end : `the words I typed ${n}`; };
let n = 0;
const answersTo = (msgId) => frames.filter((f) => f.msgId === msgId).map((f) => [f.type, f.code || (f.waits === undefined ? null : f.waits)].join(' '));
/** one chat, and a first message sent `after` ms behind `created` → what its program heard and what stands in the chat. `ask`: more of the create's frame; `then(id)`: what is sent right behind the message */
async function first(bytes, { wrapper = 0, holder = 0, after = 0, ask = {}, before = null, then = null, waits = 9000, keeps = false, picture = null } = {}) {
  const words = SIZED(++n, bytes), text = picture ? J({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: picture } }, { type: 'text', text: words }] } }) : words, cwd = ask.cwd || path.join(WORK, `c${n}`), msgId = `${Date.now()}-m${n}`; fs.mkdirSync(cwd, { recursive: true });
  fs.writeFileSync(HOLD_WRAPPER, wrapper ? String(wrapper) : ''); fs.writeFileSync(HOLD_HOLDER, holder ? String(holder / 1000) : '');
  const had = heard(cwd).length, got = new Promise((r) => { onCreated = r; });
  ws.send(J({ type: 'create', reqId: 'r' + n, backend: 'claude', mode: 'chat', cwd, sessionName: 'c' + n, cols: 120, rows: 30, ...ask }));
  const m = await Promise.race([got.then(async (x) => { if (after) await sleep(after); before?.(x.sessionId); ws.send(J({ type: 'chat-input', sessionId: x.sessionId, text, msgId })); then?.(x.sessionId); return x; }), sleep(60000).then(() => null)]);
  if (!m) return { created: null, last: frames.slice(-3) };
  await until(() => heard(cwd).length > had || answersTo(msgId).some((a) => a.startsWith('error')) || notes(m.sessionId) > 0, waits); await sleep(1200);
  if (!keeps) ws.send(J({ type: 'kill', sessionId: m.sessionId }));
  const h = heard(cwd).slice(had), s = stands(m.sessionId).filter((t) => t.startsWith('the words')), want = sha(words);
  return { id: m.sessionId, cwd, conv: h.length ? h[0].id : null, heard: h.map((r) => r.torn ? `torn ${r.torn}` : `${r.n}${r.sha === want ? '' : ' (another text)'}`), whole: h.length === 1 && h[0].sha === want, stands: s.map((t) => `${t.length}${t === words ? '' : ' (another text)'}`), once: s.length === 1 && s[0] === words, picture: h.map((r) => r.picture || null).join(), marks: marks(m.sessionId), notes: notes(m.sessionId), told: answersTo(msgId) };
}
const KINDS = [['a short message', 0], ['one of 5,000 bytes', 5000], ['one of 20,000', 20000], ['one of 200,000', 200000]];
const SCENES = [
  ['an ordinary start', {}, 3],
  ['the wrapper starts two seconds late', { wrapper: 2000 }, 1],
  ['the wrapper starts two seconds late and the message comes a second behind (its own terminal alone)', { wrapper: 2000, after: 1000 }, 1],
  ['the holder starts two seconds late, the wrapper\'s terminal raw from its birth (the hub\'s terminal alone)', { holder: 2000 }, 1],
];
let last = null;
for (const [name, o, times] of SCENES) {
  console.log(name);
  for (const [kind, bytes] of KINDS) {
    const all = []; for (let i = 0; i < times; i++) { const r = await first(bytes, o); all.push(r); console.log(`    ${kind}: ${J(r)}`); last = r; }
    const whole = all.filter((r) => r.whole === true).length, once = all.filter((r) => r.once === true).length;
    check(`${name}: ${kind} reaches the program whole, once (${whole} of ${times})`, whole === times, all);
    check(`${name}: ${kind} stands in the chat once (${once} of ${times})`, once === times, all);
  }
}
console.log('every other start that carries a message');
{
  const goes = async (name, o) => { const r = await first(20000, { wrapper: 1000, ...o }); console.log(`    ${name}: ${J(r)}`); check(`${name}: 20,000 bytes reach the program whole, once, and stand there once`, r.whole === true && r.once === true, r); return r; };
  const conv = last.conv || '5f1d0000-0000-4000-8000-00000000abcd';
  await sleep(1500);
  await goes('a stopped conversation that is resumed with a message', { ask: { resume: true, resumeId: conv, ignoreNoConvo: true, cwd: last.cwd } });
  await goes('a fork with its first message', { ask: { resume: true, resumeId: conv, fork: true, ignoreNoConvo: true, cwd: path.join(WORK, 'fork') } });
  await goes('a mode, a model and an effort picked right behind the message', { then: (id) => { ws.send(J({ type: 'set-permission-mode', sessionId: id, mode: 'plan' })); ws.send(J({ type: 'set-model', sessionId: id, model: 'claude-sonnet-5-6' })); ws.send(J({ type: 'set-effort', sessionId: id, effort: 'high' })); } });
  const g = await first(20000, { wrapper: 1000, then: (id) => ws.send(J({ type: 'set-goal', sessionId: id, goal: 'all of it is done' })) }); console.log(`    a goal set right behind it: ${J(g)}`);
  check('a goal set right behind the message: the program hears the message first, whole, and the goal behind it', g.heard.length === 2 && g.heard[0] === '20000' && g.heard[1].endsWith('(another text)') && g.once === true, g);
}
{
  const g = await first(20000, { wrapper: 5000, waits: 9000, then: (id) => { ws.send(J({ type: 'set-goal', sessionId: id, goal: 'all of it is done' })); setTimeout(() => ws.send(J({ type: 'interrupt', sessionId: id })), 1500); } }), of = frames.filter((f) => f.sessionId === g.id && f.code === 'turn-stopped').map((f) => f.of); console.log(`    a goal behind it, then a Stop: ${J(g)} ${J(of)}`);
  check('a message, a goal behind it, then a Stop, all before the wrapper reads: the program hears neither, and the page is told of each', g.heard.length === 0 && g.stands.length === 0 && g.told.some((a) => a.startsWith('error')) && J(of) === J(['set-goal']), { g, of });
}
console.log('a picture');
for (const [name, bytes] of [['of 150,000 characters', 150000], ['of three million', 3000000]]) {
  const picture = crypto.randomBytes(bytes * 3 / 4).toString('base64'), r = await first(0, { picture, wrapper: 1000 }); console.log(`    ${name}: ${J(r)}`);
  check(`a picture ${name} with the first message: the program has it byte for byte, once, with its words, and it stands in the chat once`, r.whole === true && r.picture === sha(picture) && r.once === true, r);
}
console.log('a wrapper that reads behind the bound');
{   // a terminal that still keeps lines cuts a long one that stands alone (test-first-message-chrome ④: torn, marked, given back). Behind a whole line it stops taking, and gives the rest once it is read
  const r = await first(6000, { wrapper: 24000, waits: 40000, before: (id) => ws.send(J({ type: 'set-effort', sessionId: id, effort: 'high' })) }); console.log(`    a line in front of it: ${J(r)}`);
  check('six thousand bytes behind another line, passed on at the bound: heard whole, once, it stands in the chat once and wears no mark', r.whole === true && r.once === true && r.marks === '' && r.notes === 0 && frames.some((f) => f.code === 'start-unsaid' && f.sessionId === r.id), r);
}
console.log('a start that does not become one');
{
  const t0 = Date.now(), slow = await first(20000, { wrapper: 5000, waits: 20000 });
  check('five seconds late: the page heard from the third on that the message waits, and it went', slow.whole === true && slow.told.includes('send-wait true') && frames.filter((f) => f.code === 'start-waits' && f.sessionId === slow.id).length === 1, { slow, ms: Date.now() - t0 });
  const killed = await first(20000, { wrapper: 8000, then: (id) => setTimeout(() => ws.send(J({ type: 'kill', sessionId: id })), 1000) });
  check('ended before its wrapper read: the message is refused by name, so that its page gives the words back; no program heard it', killed.heard.length === 0 && killed.told.includes('error send-refused'), killed);
  const never = await first(20000, { wrapper: -1 });
  check('a wrapper that never comes up: the same', never.heard.length === 0 && never.told.includes('error send-refused') && never.stands.length === 0, never);
  fs.writeFileSync(ENDS, '1'); const over = await first(20000, { waits: 6000, keeps: true }); fs.unlinkSync(ENDS); console.log(`    ends unread: ${J(over)}`);
  check('its wrapper read the message, and the program ended before it did: the bubble says that it was not delivered', over.heard.length === 0 && over.stands.length === 1 && over.marks === 'undelivered,', over);
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
