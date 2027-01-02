#!/usr/bin/env node
// ROW B-333c: A CONVERSATION IS CALLED ONE THING EVERYWHERE — on a real hub (scripts/hub-boot.mjs), with a stand-in for Claude Code behind the real wrapper: heavy. A person renames a conversation on the page (the page
// keeps the name in the person's own state, and nothing else); whoever else reads what it is called has the new name from then on: another agent's list, a message, a notice, For you, the list of what runs.
//   ① before · ② a name given on the page · ③ the program finds a title of its own meanwhile: the person's stands · ④ the hub starts again · ⑤ the name taken away: back to what its program said LAST, not to the first
// No program of a vendor is started. Run: node scripts/test-shown-name-hub.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { mintRoot, startHub } from './hub-boot.mjs';
const require = createRequire(import.meta.url), { WebSocket } = require('ws'), { ok, report } = checker(), J = JSON.stringify;
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), until = async (fn, ms = 15000, step = 60) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, step)); } };
const TMP = scratchDir('stmp-shown-name'); fs.chmodSync(TMP, 0o700);
const root = mintRoot('shown-name'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), BIN = path.join(root, 'bin'), REG = path.join(root, 'reg'), EMIT = path.join(root, 'emit');
for (const d of [path.join(HOME, '.claude/projects'), path.join(HOME, '.claude/sessions'), path.join(HOME, 'a'), path.join(HOME, 'b'), BIN, REG, EMIT]) fs.mkdirSync(d, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin')]) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// the stand-in: its id from its pid, its token kept for this suite, and every line that the suite drops for it said on its stream and in its transcript (a title, as the program writes one)
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), a = process.argv.slice(2);
if (a.includes('--version')) { console.log('2.1.290 (Claude Code) stub'); process.exit(0); } if (a.includes('--help')) { console.log('Usage: claude [options]\\n  -n, --name <name>  the name of the session'); process.exit(0); }
const SID = (a[a.indexOf('--resume') + 1] && a.includes('--resume') ? a[a.indexOf('--resume') + 1] : '5e551000-0000-4000-8000-' + String(process.pid).padStart(12, '0')), F = path.basename(process.cwd()), T = path.join(process.env.HOME, '.claude', 'projects', process.cwd().replace(/[/._]/g, '-'), SID + '.jsonl');
fs.mkdirSync(path.dirname(T), { recursive: true }); const LOCKS = path.join(process.env.HOME, '.claude', 'sessions'); fs.mkdirSync(LOCKS, { recursive: true }); fs.writeFileSync(path.join(LOCKS, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: process.cwd(), procStart: fs.readFileSync('/proc/self/stat', 'utf8').split(') ')[1].split(' ')[19], startedAt: Date.now() })); process.on('exit', () => { try { fs.rmSync(path.join(LOCKS, process.pid + '.json')); } catch { } });
fs.writeFileSync(${J(REG)} + '/' + F + '.json', JSON.stringify({ SID, token: process.env.VIBESPACE_SESSION_TOKEN }));
const out = (o) => process.stdout.write(JSON.stringify({ ...o, session_id: SID }) + '\\n'), rec = (o) => fs.appendFileSync(T, JSON.stringify({ ...o, sessionId: SID, cwd: process.cwd(), uuid: 'u-' + process.pid + '-' + Math.random(), timestamp: new Date().toISOString() }) + '\\n');
if (!fs.existsSync(T)) rec({ type: 'user', message: { role: 'user', content: 'Draft the launch post for ' + F } });
if (a.includes('--name')) rec({ type: 'custom-title', customTitle: a[a.indexOf('--name') + 1] });   // (as Claude Code does: the name it is started with is written down as the one a person gave there)
out({ type: 'system', subtype: 'hook_started', hook_name: 'SessionStart' }); out({ type: 'system', subtype: 'init', cwd: process.cwd(), model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
setInterval(() => { for (const f of fs.readdirSync(${J(EMIT)}).filter((x) => x.startsWith(F + '.') && x.endsWith('.json'))) { const p = path.join(${J(EMIT)}, f), o = JSON.parse(fs.readFileSync(p, 'utf8')); fs.rmSync(p); out(o); fs.appendFileSync(T, JSON.stringify({ ...o, session_id: SID }) + '\\n'); } }, 100);
process.stdin.on('data', () => { }); process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'codex'), '#!/bin/sh\necho "codex-cli 0.0.0-stub"\n', { mode: 0o755 });
const [PORT] = await freePorts(1), VNC = await vncEnv(), env = { ...driverEnv(process.env), TMPDIR: TMP, ...VNC, PATH: [BIN, pathWithout(['claude', 'codex'])].join(':'), CLAUDE_CMD: path.join(BIN, 'claude'), CODEX_CMD: path.join(BIN, 'codex'), HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
standInsOnly({ names: ['claude', 'codex'], searchPath: env.PATH, roots: [root] });
const at = `http://127.0.0.1:${PORT}`, api = async (method, url, body, headers = {}) => { try { const r = await fetch(at + url, { method, headers: { Origin: at, 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : J(body) }), text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { } return { status: r.status, j, text }; } catch (e) { return { status: 0, j: null, text: String(e.message) }; } };
const title = (f, t) => { const p = path.join(EMIT, `${f}.${Date.now()}`); fs.writeFileSync(p + '.tmp', J({ type: 'system', subtype: 'session_title_changed', title: t, uuid: `t-${Date.now()}` })); fs.renameSync(p + '.tmp', p + '.json'); };
let hub = null, sock = null; const frames = [];
const start = async (log) => { hub = startHub({ root, tree: wt, port: PORT, env, log }); const r = await until(async () => { const b = await api('GET', '/api/boot'); return !!b.j && b.j.phase === 'ready'; }, 60000, 200); sock = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { Origin: at } }); sock.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); await new Promise((a, b) => { sock.on('open', a); sock.on('error', b); }); return r; };
ok(await start('first') === true, 'a hub of its own is up');
const open = async (f) => { const reqId = `r-${f}`; sock.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: path.join(HOME, f), cols: 80, rows: 24, reqId })); const c = await until(() => frames.find((m) => m.type === 'created' && m.reqId === reqId)), reg = await until(() => { try { return JSON.parse(fs.readFileSync(path.join(REG, `${f}.json`), 'utf8')); } catch { return null; } }); return { wid: c && c.sessionId, sid: reg && reg.SID, token: reg && reg.token }; };
const A = await open('a'), B = await open('b'), bearer = (x) => ({ Authorization: ['Bearer', x.token].join(' ') }); ok(!!(A.wid && A.sid && A.token && B.wid && B.sid && B.token), 'two conversations run, each with its id and its own token', [A.wid, A.sid, B.wid, B.sid]);
await until(async () => ((await api('GET', '/api/channel-groups/roster')).j || { sessions: [] }).sessions.length >= 2); await api('POST', `/api/sessions/${encodeURIComponent(A.wid)}/msg-reachability`, { level: 'messageable' });
/** what A is called, by everyone who says it: the list of what runs, the other agent's list, the groups' roster, an item that its agent files in For you, and the message that it sends, as the other one reads it */
let n = 0; const called = async () => {
  await api('GET', '/api/sessions');   // (a page asks for the list every few seconds: its walk reads what each program calls its conversation)
  const run = ((await api('GET', '/api/active')).j || {}).sessions || [], a = run.find((s) => s.id === A.wid || s.sessionId === A.wid) || {}, peers = await api('GET', '/api/agent/msg/peers', undefined, bearer(B)), roster = ((await api('GET', '/api/channel-groups/roster')).j || {}).sessions || [];
  const filed = await api('POST', '/api/agent/user-todo', { add: { text: `Which way, ${++n}?` } }, bearer(A)); const todo = ((((await api('GET', '/api/user-todos')).j || {}).todos || {}).open || []).find((i) => i.text === `Which way, ${n}?`) || {}; if (todo.id) await api('POST', '/api/agent/user-todo', { resolve: todo.id }, bearer(A));
  return { runs: a.name, peer: ((peers.j && (peers.j.peers || peers.j.sessions)) || []).filter((p) => [p.conversationId, p.cid, p.id].includes(A.sid)).map((p) => p.name).join(), roster: (roster.find((s) => s.cid === A.sid) || {}).name, foryou: todo.sessionName || null, ...(todo.sessionName ? {} : { filed: `${filed.status} ${filed.text.slice(0, 200)}` }) };
};
const all = (c, want) => Object.values(c).every((v) => v === want), settles = async (want) => { let c = null; await until(async () => all(c = await called(), want), 8000, 250); return c; };
/** the page's road: one field of the person's own state, and nothing else */
const rename = async (name) => { const names = { ...(((await api('GET', '/api/user-state')).j || {}).customNames || {}) }; if (name) names[`claude:${A.sid}`] = name; else delete names[`claude:${A.sid}`]; return (await api('PATCH', '/api/user-state', { customNames: names })).status; };
try {
  const first = await called(); ok(Object.keys(first).length === 4 && Object.values(first).every((v) => typeof v === 'string' && v), 'four places say what it is called', first);
  title('a', 'Launch post, draft'); let c = await settles('Launch post, draft'); ok(all(c, 'Launch post, draft'), '① its program calls it something: so do all of them', c);
  const put = await rename('My launch'); c = await settles('My launch'); ok(put === 200 && all(c, 'My launch'), '② renamed on the page: the list of what runs, another agent\'s list, the groups\' roster and For you say the new name', c);
  title('a', 'Launch post, second'); await new Promise((r) => setTimeout(r, 1200)); c = await called(); ok(all(c, 'My launch'), '③ its program finds another title meanwhile: the person\'s name stands', c);
  // the other agent writes by the name it knew a moment ago, and by the new one
  const say = async (to) => { const r = await api('POST', '/api/agent/msg/send', { to, text: `Is the post of «${to}» ready?` }, bearer(B)); return r.status === 200 && !!r.j && r.j.ok !== false && J(r.j).includes('My launch') ? true : `${r.status} ${J(r.j)}`.slice(0, 300); }, byOld = await say('Launch post, draft'), byNew = await say('My launch');
  ok(byOld === true && byNew === true, 'a message to it by the name it had a moment ago arrives, as one by the new name does', { byOld, byNew });
  // ④ renamed, and the hub goes down in the same moment: whatever its record has by then
  const last = await rename('My harbour'); sock.close(); hub.stop({ hubOnly: true }); frames.length = 0; ok(last === 200 && await start('second') === true, 'the hub is started again right behind a rename');
  await until(async () => ((await api('GET', '/api/channel-groups/roster')).j || { sessions: [] }).sessions.length >= 2, 20000); c = await settles('My harbour'); ok(all(c, 'My harbour'), '④ …and all of them say that name', c);
  const gone = await rename(''); c = await settles('Launch post, second'); ok(gone === 200 && all(c, 'Launch post, second'), '⑤ the name taken away: back to what its program said last, not to the first', c);
  // ⑥ it ends under the person's name and is opened again: its program is started with that name and writes it down as its own title
  await rename('My quay'); await settles('My quay'); title('a', 'Launch post, third'); await new Promise((r) => setTimeout(r, 1200)); sock.send(J({ type: 'kill', sessionId: A.wid })); await until(async () => !(((await api('GET', '/api/active')).j || {}).sessions || []).some((s) => s.id === A.wid));
  sock.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: path.join(HOME, 'a'), cols: 80, rows: 24, reqId: 'r-again', resume: true, resumeId: A.sid, sessionName: 'My quay' })); const again = await until(() => frames.find((m) => m.type === 'created' && m.reqId === 'r-again')); A.wid = again && again.sessionId; A.token = (await until(() => { try { const r = JSON.parse(fs.readFileSync(path.join(REG, 'a.json'), 'utf8')); return r.token !== A.token && r; } catch { return null; } }) || {}).token;
  const T = path.join(HOME, '.claude', 'projects', path.join(HOME, 'a').replace(/[/._]/g, '-'), `${A.sid}.jsonl`), written = fs.readFileSync(T, 'utf8').includes('"customTitle":"My quay"'); await api('POST', `/api/sessions/${encodeURIComponent(A.wid)}/msg-reachability`, { level: 'messageable' }); c = await settles('My quay'); ok(!!A.wid && written && all(c, 'My quay'), '⑥ opened again under the person\'s name, which its program has written down as its own title: all of them say it', { c, written });
  await rename(''); await new Promise((r) => setTimeout(r, 1500)); c = await called(); ok(Object.values(c).every((v) => v && v !== 'My quay'), '…and taken away then: nobody calls it so any more, though its program wrote that name down (the title under it is read by the list\'s walk, which passes a suite\'s own folders over: scripts/test-program-names.mjs)', c);
} finally { try { sock.close(); } catch { /* it is closed */ } await hub.stop(); }
report();
