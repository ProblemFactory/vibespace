#!/usr/bin/env node
// THE TWO TERMINALS IN FRONT OF A NEW CHAT (主开发 r19054): the hub's own, whose other end the holder's client reads, and the one the holder opens for the wrapper. Each is born in LINE mode: it repeats what is written
// into it, and it keeps 4,095 bytes of one line and drops the rest. The real holder (dtach), the real wrappers and a stand-in for the agent program that writes down what it hears; no hub.
// ① what each of the two does to a line that is written before its reader made it raw · ② behind the wrapper's word both are raw: a line is not repeated, and one of 20,000 characters is whole · ③ each program's wrapper
// says that word · ④ a program that ends before it reads: each wrapper gives its message back by name, or says that it was not delivered. What the hub does with the word: test-first-line-waits; the whole road, with a hub: test-first-message-whole.
import { scratch, endRootedProcesses, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const pty = require('node-pty');
const DTACH = ['/usr/bin/dtach', '/usr/local/bin/dtach', '/opt/homebrew/bin/dtach'].find((p) => fs.existsSync(p));
if (!DTACH) { console.log('SKIP: no dtach on this machine'); process.exit(0); }
const ROOT = scratch('first-terminals'); fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(path.join(ROOT, 'home'), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await sleep(20); } return !!f(); };
const J = JSON.stringify, sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

const HOLD = path.join(ROOT, 'hold.js'), CLAUDE = path.join(ROOT, 'claude'), IDLE = path.join(ROOT, 'idle'), ENDS = path.join(ROOT, 'ends'), REFUSES = path.join(ROOT, 'refuses');
fs.writeFileSync(HOLD, 'const ms = Number(process.env.HOLD_MS) || 0; delete process.env.HOLD_MS; if (ms) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);\n');   // the slow start: loaded, and doing nothing yet
fs.writeFileSync(IDLE, `#!${process.execPath}\nprocess.stdin.resume(); process.stdin.on('end', () => process.exit(0));\n`, { mode: 0o755 });
fs.writeFileSync(ENDS, `#!${process.execPath}\nif (process.argv.includes('--version')) { console.log('1.0.0'); process.exit(0); } setTimeout(() => process.exit(3), 1500);\n`, { mode: 0o755 });
fs.writeFileSync(REFUSES, `#!${process.execPath}\nprocess.stdin.on('data', (d) => { for (const l of String(d).split('\\n')) { let m = null; try { m = JSON.parse(l); } catch { } if (m && m.id !== undefined) setTimeout(() => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, error: { code: -1, message: 'not today' } }) + '\\n'), 1500); } }); process.stdin.on('end', () => process.exit(0));\n`, { mode: 0o755 });   // an app-server that stands and refuses its first ask
fs.writeFileSync(CLAUDE, `#!${process.execPath}
const fs = require('fs'); let buf = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let f = null; try { f = JSON.parse(l); } catch { } if (f && f.type === 'user') fs.appendFileSync('said', JSON.stringify(f.message.content[0].text) + '\\n'); } });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

let n = 0; const open = [];
/** one new chat behind a real holder. `hold`: its wrapper starts so many ms late; `late`: the holder does, and the wrapper's terminal is raw from its birth */
function born(wrapper, program, { hold = 0, late = 0, bin = path.join(REPO, 'data/bin'), args = [] } = {}) {
  const cwd = path.join(ROOT, `c${++n}`); fs.mkdirSync(cwd);
  const line = [DTACH, '-c', path.join(cwd, 's'), '-E', '-r', 'none', process.execPath, '-r', HOLD, path.join(bin, `${wrapper}.js`), path.join(cwd, 'x.buf'), path.join(cwd, 'x.json'), program, ...args];
  const argv = late ? ['/bin/sh', '-c', `sleep ${late / 1000}; stty raw -echo; exec "$@"`, 'sh', ...line] : line;
  const c = { cwd, out: '', p: pty.spawn(argv[0], argv.slice(1), { name: 'xterm-256color', cols: 120, rows: 30, cwd, env: { PATH: '/usr/bin:/bin', HOME: path.join(ROOT, 'home'), HOLD_MS: String(hold) } }) };
  c.p.onData((d) => { c.out += d; }); c.p.onExit(() => { c.ended = true; }); open.push(c);
  c.records = () => c.out.split('\n').map((l) => { try { return JSON.parse(l.replace(/\r/g, '').replace(/^(?:\x1b\[[0-9;?]*[A-Za-z])+/, '')); } catch { return null; } }).filter(Boolean);
  c.reads = (ms) => until(() => c.records().some((r) => r.type === '_stdin_ack' && r.reads === true), ms);
  c.said = () => { try { return fs.readFileSync(path.join(cwd, 'said'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
  return c;
}
const leave = (c) => { try { c.p.kill(); } catch { } }, over = () => { for (const c of open.splice(0)) leave(c); };   // the holder's client; the holder, the wrapper and its program go at the end, by the home in this suite's folder
process.on('exit', () => { over(); try { endRootedProcesses(ROOT); } catch { } });

const text = (chars) => { const end = ' and the last word'; let s = `the words ${chars}`; for (let i = 0; s.length < chars; i++) s += ` w${i}`; return s.slice(0, chars - end.length) + end; };
const user = (t) => J({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: t }] }, webui_msg_id: 'm1' });
/** one message into it: `after` ms behind the start, or `word`: behind the wrapper's word → how often the terminal gave the line back, what the program heard, what the wrapper says of a line it could not read */
async function message(chars, { word = false, after = 0, ...o } = {}) {
  const c = born('chat-wrapper', CLAUDE, o), t = text(chars);
  if (word) await c.reads(15000); else if (after) await sleep(after);
  c.p.write(user(t) + '\n');
  const answered = () => c.said().length > 0 || c.records().some((r) => r.type === '_stdin_nack');
  await until(answered, (o.hold || 0) + (o.late || 0) + 6000); await sleep(300);
  const back = c.records().filter((r) => r.type === 'user' && r.webui_msg_id === 'm1').length, torn = c.records().filter((r) => r.type === '_stdin_nack').map((r) => r.bytes);
  const r = { back, heard: c.said().map((s) => (sha(s) === sha(t) ? 'whole' : `${s.length} of ${t.length}`)), torn, given: c.out.split('the words').length - 1 };
  leave(c); return r;
}

console.log('① a line that is written before the word');
const own = await Promise.all([message(24, { hold: 2000, after: 1000 }), message(20000, { hold: 2000, after: 1000 })]), hubs = await Promise.all([message(24, { late: 1500 }), message(20000, { late: 1500 })]);
console.log(`    the wrapper's own terminal alone: ${J(own)}\n    the hub's alone: ${J(hubs)}`);
ok(own[0].back === 1 && hubs[0].back === 1, 'EACH of the two gives a short line back, as if the program had said it', { own: own[0], hubs: hubs[0] });
ok(!own[1].heard.includes('whole') && !hubs[1].heard.includes('whole'), 'and through EITHER of them a message of 20,000 characters does not arrive', { own: own[1], hubs: hubs[1] });

console.log('② behind the word');
for (const [name, o] of [['a wrapper that starts at once', {}], ['one that starts two seconds late', { hold: 2000 }], ['a holder that does', { late: 1500 }]]) {
  const r = await Promise.all([message(24, { word: true, ...o }), message(20000, { word: true, ...o })]);
  ok(r.every((x) => x.back === 0 && J(x.heard) === J(['whole']) && x.torn.length === 0), `${name}: short or of 20,000 characters, it is heard whole, once, and nothing is given back`, r);
}

console.log('③ each program\'s wrapper');
for (const w of ['chat-wrapper', 'codex-chat-wrapper', 'acp-wrapper', 'agy-wrapper']) {
  const c = born(w, IDLE), said = await c.reads(15000);
  c.p.write(J({ type: 'queue-resync', msgId: 'long-1', webui_msg_id: 'long-1', pad: 'x'.repeat(20000) }) + '\n');
  const read = await until(() => c.records().some((r) => r.type === '_stdin_ack' && r.msg_id === 'long-1'), 8000);
  ok(said && read && !c.out.includes('xxxxxxxx'), `${w}: it says that it reads, and a line of 20,000 characters behind that is read whole and not given back`, { said, read, back: c.out.includes('xxxxxxxx'), out: c.out.slice(0, 300) });
  over();
}

console.log('④ a program that ends before it reads');
const BIN = path.join(ROOT, 'tree/data/bin');   // RED: copies of the wrappers that say nothing of it
fs.cpSync(path.join(REPO, 'data/bin'), BIN, { recursive: true }); for (const d of ['src', 'node_modules']) fs.symlinkSync(path.join(REPO, d), path.join(ROOT, 'tree', d));
for (const [w, at, to] of [['chat-wrapper', "  if (ids.length) record('input_handover', { state: 'undelivered', msg_ids: ids, via: 'exit' });", ''], ['codex-chat-wrapper', 'if (exit) for (const m of atGate) {', 'if (false) for (const m of atGate) {']]) { const f = path.join(BIN, w + '.js'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), at, to, w)); }
const PROJECTS = path.join(ROOT, 'home/.claude/projects');
/** a message right behind the word → what the wrapper says of it: `undelivered`, `unconfirmed`, or `back` with its words */
async function unread(wrapper, o = {}) {
  const c = born(wrapper, o.program || ENDS, o), t = text(60), said = await c.reads(15000);
  if (o.before) o.before(c.cwd);
  c.p.write((wrapper === 'chat-wrapper' ? user(t) : J({ type: 'chat-input', text: t, msgId: 'm1' })) + '\n');
  const words = () => c.records().map((r) => r.payload || r).filter((r) => (r.type === 'input_handover' && (r.msg_ids || []).includes('m1')) || ((r.type === 'queue_dropped' || r.kind === 'queue_dropped' || r.subtype === 'queue_dropped') && (r.items || []).some((i) => i.msgId === 'm1')));
  await until(() => words().length > 0 || c.ended, 9000); await sleep(200); const got = words().map((r) => (r.items ? (r.items.find((i) => i.msgId === 'm1').text === t ? 'back' : 'back, other words') : r.state)); leave(c); return { said, got, ...(got.length ? {} : { tail: c.out.slice(-600) }) };
}
const ALL = [['chat-wrapper', 'undelivered'], ['codex-chat-wrapper', 'back'], ['acp-wrapper', 'back'], ['agy-wrapper', 'back']], REDS = ['chat-wrapper', 'codex-chat-wrapper'];
const CONV = '5f1d0000-0000-4000-8000-00000000c0de', kept = (cwd) => { const d = path.join(PROJECTS, cwd.replace(/[/._]/g, '-')); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, CONV + '.jsonl'), J({ type: 'user', uuid: 'an-older-one', timestamp: new Date(Date.now() - 60000).toISOString(), sessionId: CONV, message: { role: 'user', content: 'before' } }) + '\n'); };
const [told, red, [again, dark, no]] = await Promise.all([Promise.all(ALL.map(([w]) => unread(w))), Promise.all(REDS.map((w) => unread(w, { bin: BIN }))), Promise.all([unread('chat-wrapper', { args: ['--resume', CONV], before: kept }), unread('chat-wrapper', { args: ['--resume', CONV] }), unread('codex-chat-wrapper', { program: REFUSES })])]);   // (side by side: each is a holder of its own)
for (const [i, [w, as]] of ALL.entries()) { const r = told[i]; ok(r.said && J(r.got) === J([as]), `${w}: its message is told of, once: ${as === 'back' ? 'its words come back' : 'not delivered'}`, r); }
for (const [i, w] of REDS.entries()) { const r = red[i]; ok(r.said && r.got.length === 0, `RED (${w} says nothing): the message stands in the chat as if it had gone`, r); }
ok(J(no.got) === J(['back']), 'codex-chat-wrapper, whose app-server stands and refuses the start: its words come back too', no);
ok(J(again.got) === J(['back']), 'a conversation that was resumed: its transcript has no such message, and it has a box, so the words come back as those of the others do (主开发 r19154; one that its transcript holds: test-claude-stop-early 14)', again);
ok(J(dark.got) === J(['back']), '…and where no transcript can be read: the same, for the program said no first word', dark);
report();
