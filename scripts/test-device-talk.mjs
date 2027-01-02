#!/usr/bin/env node
// THE DEVICE AGENT ANSWERS AS IT IS WRITTEN DOWN, over each of its connections. The hub's words are read aloud to a real agent (scripts/device-talk/:
// talk.json what is said, recording.json what the release answered, play.mjs the reader, words.json one row a word) over the unix socket, the
// `--stdio` stream that ssh carries (ssh itself is not in it: test-agentd-remote) and a WebSocket which the agent dials.
//  ① the three connections hear the same words, and the words that are written down
//  ② a machine whose own list is shorter refuses by name, and does nothing of it; a wrong token and another version of the frames are turned away
//  ③ every word the agent hears has a row, every row is a word it hears, and the number of words that the talk does not say only falls
//  ④ RED: an agent that is broken in ten ways, each seen at a line of its own; a bridge that changes one number; an agent that sends where there is no room
// It takes the place of test-agentd-m3m4 (each of its legs is a line of the talk). It starts no agent program and asks no vendor: the home, the
// conversations in it and the «claude» that holds one are made up, and the agent finds its tools in a folder of this run alone.
//   --record                 writes recording.json anew (look at the difference: each changed line is a changed promise to every hub)
//   --agent "<program> …"    reads the talk to another program in place of src/agentd/agentd.js (an agent in another language); ④ is left out
import { REHOMED, deadPort, endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { meeting, ofChild, ofWebSocket, openSocket, read } from './device-talk/play.mjs';

const require = createRequire(import.meta.url), { WebSocketServer } = require('ws');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TALK_DIR = path.join(REPO, 'scripts/device-talk');
const json = (f) => JSON.parse(fs.readFileSync(path.join(TALK_DIR, f), 'utf8')), TALK = json('talk.json'), WORDS = json('words.json');
const { ok, report } = checker(), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] || '' : null; };
const RECORD = process.argv.includes('--record'), OTHER = arg('--agent'), AGENT = OTHER ? OTHER.split(' ') : [process.execPath, path.join(REPO, 'src/agentd/agentd.js')];
void REHOMED;

const T = scratchDir('device-talk'), kids = [], servers = [];
const endAll = () => { for (const k of kids) { try { k.kill('SIGKILL'); } catch { } } try { endDaemonsAndWait(T); } catch { } try { fs.rmSync(T, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(128 + os.constants.signals[sig]));
process.umask(0o022);   // a file's mode is part of an answer

// the tools the agent may find: none of them an agent program
const TOOLS = path.join(T, 'tools'); fs.mkdirSync(TOOLS);
for (const t of ['sh', 'cat', 'echo', 'sleep', 'stty', 'mkfifo', 'ps', 'true']) { const at = ['/usr/bin', '/bin'].map((d) => path.join(d, t)).find((f) => fs.existsSync(f)); if (at) fs.symlinkSync(at, path.join(TOOLS, t)); }

const echo = net.createServer((s) => { s.on('error', () => { }); s.pipe(s); }); await new Promise((r) => echo.listen(0, '127.0.0.1', r)); servers.push(echo);
const ECHO = echo.address().port, PORTS = { ECHO, ECHO16: ECHO.toString(16).padStart(4, '0'), SHUT: await deadPort() };

/** One machine of its own: a root with a token (and a list, where one is given), a home with three locks and one conversation, an agent that runs. */
async function machine(name, { policy = null, preload = null, bridgePreload = null } = {}) {
  const dir = path.join(T, name), root = path.join(dir, 'root'), home = path.join(dir, 'home'), token = `vsht_made_up_${name}`, projects = path.join(home, '.claude/projects/-work-made-up'), locks = path.join(home, '.claude/sessions');
  for (const d of [path.join(root, 'state'), projects, locks]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(root, 'state/token'), token, { mode: 0o600 }); if (policy) fs.writeFileSync(path.join(root, 'state/policy.json'), JSON.stringify(policy), { mode: 0o600 });
  fs.writeFileSync(path.join(home, 'own.json'), '{"effortLevel":"high"}\n'); fs.writeFileSync(path.join(projects, 'old.jsonl'), '{"type":"user"}\n'); fs.writeFileSync(path.join(home, 'claude.js'), 'setTimeout(() => {}, 120000);\n');
  const claude = spawn(process.execPath, [path.join(home, 'claude.js')], { stdio: 'ignore' }); kids.push(claude);   // the made-up program that holds a conversation: node over an entry point of that name
  for (const [pid, sessionId] of [[claude.pid, 'it-lives'], [process.pid, 'its-number-is-another-programs'], [noProcessPid(0), 'it-is-gone']]) fs.writeFileSync(path.join(locks, `${pid}.json`), JSON.stringify({ pid, sessionId, cwd: '/work/made-up' }));
  const env = { HOME: home, PATH: TOOLS, LANG: 'C.UTF-8', LC_MESSAGES: 'en_US.UTF-8' /* the language of a machine whose system names none */, TMPDIR: dir, VIBESPACE_DEVICE_ROOT: root, VIBESPACE_NODE_MODULES: path.join(REPO, 'node_modules'), VIBESPACE_RUNTIME_SWITCH: '0' };
  const withOne = (code, file) => { if (!code) return AGENT; const f = path.join(dir, file); fs.writeFileSync(f, code); return [AGENT[0], '--require', f, ...AGENT.slice(1)]; };
  const hub = new WebSocketServer({ host: '127.0.0.1', port: 0 }); await new Promise((r) => hub.on('listening', r)); servers.push(hub); const dialed = new Promise((r) => hub.on('connection', (ws) => r(ofWebSocket(ws))));
  const [bin, ...rest] = withOne(preload, 'red.cjs'), agent = spawn(bin, [...rest, '--dial', `ws://127.0.0.1:${hub.address().port}/api/device-dial`], { env: { ...env, VIBESPACE_DIAL_TOKEN: 'vsdt_made_up' }, stdio: 'ignore' }); kids.push(agent);
  const words = { ...PORTS, AGENT: agent.pid, CLAUDE: claude.pid };
  const first = openSocket(root); first.catch(() => { });
  const ways = { socket: () => openSocket(root), stdio: async () => { (await first).end(); const [b, ...r] = withOne(bridgePreload, 'red-bridge.cjs'), c = spawn(b, [...r, '--stdio'], { env, stdio: ['pipe', 'pipe', 'ignore'] }); kids.push(c); return ofChild(c); }, websocket: () => dialed };
  const over = async (names, lines, patience) => { const meet = meeting(names.length); return Object.fromEntries(await Promise.all(names.map(async (way, i) => [way, await read({ way, stream: await ways[way](), dir, home, token, talk: TALK, lines, meet, patience, words: { ...words, VERSION: `9.9.${i + 1}` } })]))); };
  return { over };
}

const J = (x) => JSON.stringify(x);
/** the lines of two readings that differ, in words */
const apart = (a, b) => (a.length !== b.length ? [`${a.length} lines and ${b.length}`] : a.flatMap((x, i) => { const { can: _a, name: _n, ...p } = x, { can: _b, name: _m, ...q } = b[i], keys = [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => J(p[k]) !== J(q[k])), of = (y) => keys.map((k) => `${k} ${(J(y[k]) ?? 'nothing').slice(0, 260)}`).join(', '); return x.name === b[i].name && keys.length === 0 ? [] : [`«${x.name}»: ${of(p)} · written down: ${of(q)}`]; }));

const LESS = { v: 1, allow: ['run'], all: false, at: 1, by: 'install' };
// Each break is made in the agent before it loads, and has to be seen at a line of its own; the agent lies or errs in all of them at once, so one reading is enough.
const MANY = {
  'a command that failed is told as one that did not': ['a command that fails', "{const o=cp.execFile;cp.execFile=(f,a,x,cb)=>o(f,a,x,typeof cb==='function'?(e,p,q)=>cb(e&&e.code===3?null:e,p,q):cb);}"],
  'a file is told as renamed and is not': ['…the old name is gone, the new one stands', "{const o=fs.renameSync;fs.renameSync=(a,b)=>(String(b).includes('zwei')?undefined:o(a,b));}"],
  'a port that leads here stands open to every address': ['…it is open to this machine alone', "{const o=net.Server.prototype.listen;net.Server.prototype.listen=function(...a){if(typeof a[0]==='number'&&typeof a[1]==='string')a[1]='0.0.0.0';return o.apply(this,a);};}", ['…that door is open to this machine alone', '…and that one', '…it is handed out to this machine alone']],
  'a command runs in another folder': ['a command told as it runs: in its folder, with its word', "for(const k of ['execFile','spawn']){const o=cp[k];cp[k]=function(...a){for(const x of a)if(x&&x.cwd&&/files-/.test(x.cwd))x.cwd='/';return o.apply(cp,a);};}", ['a conversation behind a pipe']],
  'the words around a command are dropped': ["a command with a word around it, and no key of the agent's own", "for(const k of ['execFile','spawn']){const o=cp[k];cp[k]=function(...a){for(const x of a)if(x&&x.env)delete x.env.TALK_WORD;return o.apply(cp,a);};}"],
  'a command is told as ended and runs on': ['…that command is gone', "cp.ChildProcess.prototype.kill=function(s){this.emit('exit',null,s||'SIGTERM');this.emit('close',null,s||'SIGTERM');return true;};"],
  'its own key goes to what it starts': ['a command told as it runs: in its folder, with its word', "{const key=process.env.VIBESPACE_DIAL_TOKEN||'made up';for(const k of ['execFile','spawn']){const o=cp[k];cp[k]=function(...a){for(const x of a)if(x&&x.env)x.env.VIBESPACE_DIAL_TOKEN=key;return o.apply(cp,a);};}}", ['a conversation behind a pipe']],
  'each answer is said twice': ['nothing was said that no line had asked for', "{const o=net.Socket.prototype.write;net.Socket.prototype.write=function(b,...r){const k=o.call(this,b,...r);if(Buffer.isBuffer(b)&&b.length>9&&b[4]===0&&b.readUInt32BE(5)===0&&b.includes('\"id\":')){const c=Buffer.from(b);setTimeout(()=>{try{o.call(this,c);}catch{}},30);}return k;};}"],
  'every time is of the year 2001': ['look at it', "fix.push(s=>s.replace(/(\"mtime(?:Ms)?\":)\\d{13}/g,'$11000000000000'));"],
  'a program is told under the number of another': ['a command that runs on', "fix.push(s=>s.replace(/\"pid\":(\\d+)/g,(m,d)=>'\"pid\":'+'9'.repeat(d.length)));"],
};
const BROKEN = `const cp=require('child_process'),fs=require('fs'),net=require('net'),fix=[];${Object.values(MANY).map((x) => x[1]).join('')}{const o=net.Socket.prototype.write;net.Socket.prototype.write=function(b,...r){if(typeof b==='string'||Buffer.isBuffer(b)){const s=Buffer.from(b).toString('latin1');if(/"(pid|mtime)/.test(s))b=Buffer.from(fix.reduce((x,f)=>f(x),s),'latin1');}return o.call(this,b,...r);};}`;
// An agent that sends where there is no room for it: of this one only the lines about the long file are asked
const GREEDY = `require(${JSON.stringify(path.join(REPO, 'src/agentd/mux.js'))}).Mux.prototype.data=function(c,b){this._raw(0,c,b);return true;};`;
const ABOUT_LONG = ['the greeting', 'send a file longer than a window, begin', 'send it, its bytes as there is room, and its end', 'read it whole, with no room given at first'];
// An agent that says nothing any more after its first answer about a file: the reading has to end, and soon, and to name the line
const MUTE = "const net=require('net'),o=net.Socket.prototype.write;let mute=false;net.Socket.prototype.write=function(b,...r){if(mute)return true;if(Buffer.from(b).includes('fs-result'))mute=true;return o.call(this,b,...r);};", ABOUT_A_FILE = TALK.lines.findIndex((t) => t.say?.op === 'fs-op'), MUTE_LINES = [TALK.lines[0], ...TALK.lines.slice(ABOUT_A_FILE, ABOUT_A_FILE + 20)], MUTE_WAIT = 1000;
// …and one that only one connection hears: the bridge that carries the stdio stream changes a number on its way
const BRIDGE = "const w=process.stdout.write.bind(process.stdout);process.stdout.write=(b,...r)=>{const s=Buffer.from(b),i=s.indexOf('\"code\":3');if(i>=0)s[i+7]=52;return w(s,...r);};";
const [main, less, ...reds] = await Promise.all([
  machine('whole').then((m) => m.over(['socket', 'stdio', 'websocket'])),
  machine('less', { policy: LESS }).then(async (m) => ({ less: (await m.over(['socket'], TALK.less)).socket, greetings: (await Promise.all(TALK.greetings.map((g) => m.over(['socket'], [g])))).flatMap((x) => x.socket) })),
  ...(OTHER || RECORD ? [] : [machine('broken', { preload: BROKEN }).then(async (m) => (await m.over(['socket'])).socket), machine('bridge', { bridgePreload: BRIDGE }).then(async (m) => (await m.over(['stdio'])).stdio),
    machine('greedy', { preload: GREEDY }).then(async (m) => (await m.over(['socket'], TALK.lines.filter((t) => ABOUT_LONG.includes(t.name)))).socket),
    machine('mute', { preload: MUTE }).then(async (m) => { const from = Date.now(), { socket } = await m.over(['socket'], MUTE_LINES, MUTE_WAIT); return { socket, took: Date.now() - from }; })]),
]);
for (const s of servers) { for (const c of s.clients || []) c.terminate(); s.close(); }

const now = { lines: main.socket, less: less.less, greetings: less.greetings };
if (RECORD) { fs.writeFileSync(path.join(TALK_DIR, 'recording.json'), `{\n${Object.entries(now).map(([k, v]) => ` ${J(k)}: [\n${v.map((x) => `  ${J(x)}`).join(',\n')}\n ]`).join(',\n')}\n}\n`); console.log(`recorded: ${now.lines.length} lines, ${now.less.length} of a machine with a shorter list, ${now.greetings.length} greetings`); }
const WRITTEN = json('recording.json');

console.log('① over three connections');
for (const way of ['stdio', 'websocket']) { const d = apart(main[way], main.socket); ok(d.length === 0, `${way}: ${main[way].length} lines answered as over the socket`, d.slice(0, 4).join('\n      ')); }
{ const d = apart(main.socket, WRITTEN.lines); ok(d.length === 0, `the ${WRITTEN.lines.length} lines are answered as they are written down`, d.slice(0, 4).join('\n      ')); }
{ const can = new Set(main.socket[0].can || []), gone = (WRITTEN.lines[0].can || []).filter((c) => !can.has(c)); ok(can.size > 0 && gone.length === 0, `each of the ${WRITTEN.lines[0].can.length} abilities that were greeted with is still there (a new one is welcome)`, `gone: ${gone.join(', ')}`); }
{ const none = main.socket.filter((x) => x.came === false); ok(none.length === 0, 'every byte that was waited for came', none.map((x) => x.name).join(', ')); }

console.log('② a shorter list, and two greetings that are turned away');
{ const d = apart(less.less, WRITTEN.less); ok(d.length === 0, `${WRITTEN.less.length} lines to a machine that lets a hub run commands and no more`, d.slice(0, 4).join('\n      ')); }
ok(less.less.filter((x) => J(x.heard).includes('op-not-allowed')).length === 5 && J(less.less.find((x) => x.name === 'nothing was written').heard).includes('"holds":false'), 'five acts refused by name, and the file is not there', J(less.less.map((x) => x.heard)).slice(0, 400));
{ const d = apart(less.greetings, WRITTEN.greetings); ok(d.length === 0, 'a wrong token and another version of the frames', d.join('\n      ')); }

console.log('③ the words');
{
  const src = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), from = src.indexOf("if (msg.op === 'hello')"), heard = new Set([...src.slice(from).matchAll(/msg\.op === '([a-z0-9-]+)'/g)].map((m) => m[1]));
  const rows = Object.keys(WORDS.words), lone = [...heard].filter((w) => !WORDS.words[w]), dead = rows.filter((w) => !heard.has(w));
  ok(from > 0 && heard.size > 60 && lone.length === 0 && dead.length === 0, `${heard.size} words that the agent hears, a row each (scripts/device-talk/words.json)`, `no row: ${lone.join(', ') || 'none'} · a row, and the agent does not hear it: ${dead.join(', ') || 'none'}`);
  const said = new Set([...TALK.lines, ...TALK.less].flatMap((t) => (t.say ? [t.say.op] : ['hello', 'ok']))), still = rows.filter((w) => !said.has(w)), hands = still.filter((w) => ['link', 'hand'].includes(WORDS.words[w].half));
  ok(still.length === WORDS.unspokenCeiling, `${still.length} words are not in the talk yet (unspokenCeiling; it only falls: a new word brings its line)`, `the ceiling says ${WORDS.unspokenCeiling}: ${still.join(', ')}`);
  ok(hands.length === 0, 'every word of the link and of the hand is in the talk', hands.join(', '));
}

if (!OTHER && !RECORD) {
  console.log(`④ RED: an agent that is broken in ${Object.keys(MANY).length} ways, and a bridge that changes a number`);
  const seen = new Set(apart(reds[0], WRITTEN.lines).map((x) => /^«(.*?)»/.exec(x)?.[1]));
  for (const [name, [line, , also = []]] of Object.entries(MANY)) { const not = [line, ...also].filter((l) => !seen.has(l)); ok(not.length === 0, `${name}: seen at «${line}»${also.length ? ` and ${also.length} more` : ''}`, `not seen at: ${not.join(' · ')}`); }
  const b = apart(reds[1], WRITTEN.lines); ok(b.length === 1 && b[0].startsWith('«a command that fails»'), 'one connection alone says another number: seen at the one line', b.join('\n      ') || 'nothing differed');
  const of = (x) => ABOUT_LONG.includes(x.name), g = apart(reds[2].filter(of), WRITTEN.lines.filter(of)), whole = reds[2].filter(of).at(-1); ok(g.length === 1 && g[0].startsWith('«read it whole') && whole.room === 'MORE THAN THERE WAS ROOM FOR', 'bytes are sent where there is no room for them: seen at the one line', J(whole).slice(0, 300));
  const asked = (all) => all.filter((x) => MUTE_LINES.some((t) => t.name === x.name)), at = apart(asked(reds[3].socket), asked(WRITTEN.lines));
  ok(at[0]?.startsWith(`«${MUTE_LINES[2].name}»`) && at.length > 15 && reds[3].took < MUTE_WAIT * 15, 'an agent that says nothing any more: the reading ends long before every line has waited its time, and the first red line is where it went mute', `${reds[3].took} ms · ${at.length} lines · ${(at[0] || 'nothing differed').slice(0, 200)}`);
}
report();
