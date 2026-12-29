// scripts/lib/quiet-hub-world.mjs — THE ONE SCENE of test-quiet-hub and test-data-drive-page (row B-e5ba, 主开发 r18781, lane hub-loop-stalls): a real hub in a worktree of its own, with the watch
// loaded before its first line (scripts/lib/quiet-hub-watch.cjs), and one of everything that works by itself: a pool of three made-up accounts with a conversation in the middle of a turn, the
// linked accounts, a job, a terminal, a Task Group, the usage check. The first suite's own lines, moved word for word into a function.
import { freePorts, vncEnv } from '../scratch.mjs';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mintRoot, startHub, strippedEnv } from '../hub-boot.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), J = JSON.stringify;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (fn, ms, step = 100) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(step); } };

/** the hub up, with everything in it at work; `ok` / `report`: the suite's own checker (a hub that does not come up ends it) */
export async function quietHub({ ok, report, name = 'quiet-hub', drive = false }) {   // `drive`: the gate in front of a drive is told that the hub's tree lies on one
// ── the tree, the home, the program that stands in ──
const root = mintRoot(name), wt = path.join(root, 't'), HOME = path.join(root, 'home'), DATA = path.join(wt, 'data'), CWD = path.join(HOME, 'proj'), DOOR = path.join(root, 'd.sock');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace', 'proj', 'notes']) fs.mkdirSync(path.join(HOME, d), { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: ['ignore', 'ignore', 'pipe'] });   // (what git says stands in the error)
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin'), 'docs']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const stub = path.join(root, 'claude'), SID = 'f01d0000-0000-4000-8000-0000000000a1';
fs.writeFileSync(stub, `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
if (args.includes('/usage')) { console.log('Current session: 31% used \\u00b7 resets 11:20pm (UTC)\\nCurrent week (all models): 21% used \\u00b7 resets in 3 days'); process.exit(0); }
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), sid = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : ${J(SID)};
out({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.281' });
let n = 0, going = null;
process.stdin.on('data', (d) => { if (going || !/"type":"user"/.test(String(d))) return; going = setInterval(() => { n++; out({ type: 'assistant', session_id: sid, message: { id: 'msg_' + n, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'step ' + n }], stop_reason: null, usage: { input_tokens: 900, output_tokens: 40, cache_read_input_tokens: 20000 } } }); }, 1500); });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── what it finds at its start: three accounts of a pool, a reading each, the usage check as an owner may choose it ──
{
  const { AccountManager } = require(path.join(repo, 'src/accounts.js')), am = new AccountManager({ dataDir: DATA }), now = Date.now(), ids = [];
  fs.mkdirSync(path.join(DATA, 'usage-cache'), { recursive: true });
  for (const [i, name] of ['Member A', 'Member B', 'Member C'].entries()) {
    const id = am.createSubscription({ name }).id, win = (u, h) => ({ utilization: u, usedPercent: u * 100, windowMinutes: h * 60, resetsAt: Math.floor(now / 1000) + h * 1800 }); ids.push(id);
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), J({ claudeAiOauth: { accessToken: ['made', 'up', i].join('-'), refreshToken: ['re', i].join('-'), expiresAt: now + 60 * 36e5, refreshTokenExpiresAt: now + 29 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 });
    fs.writeFileSync(path.join(am.subDir(id), '.claude.json'), J({ oauthAccount: { accountUuid: `00000000-0000-4000-8000-00000000000${i + 1}`, emailAddress: `member${i}@example.com`, organizationUuid: `10000000-0000-4000-8000-00000000000${i + 1}` } }), { mode: 0o600 });
    fs.writeFileSync(path.join(DATA, 'usage-cache', id + '.json'), J({ fetchedAt: now - 60e3, source: 'on-demand', fiveHour: win(0.2 + i / 10, 5), sevenDay: win(0.2, 168) }));
  }
  const pool = am.createPool({ name: 'the pool' }).id; am.setPoolTarget(pool, ids[0]); am.updatePool(pool, { auto: true, hot: true });
  require(path.join(repo, 'src/store-writer.js')).storeWriter().flushSync();
  fs.writeFileSync(path.join(DATA, 'settings.json'), J({ 'accounts.onDemandQuotaRefresh': 'auto-cli' }));
  globalThis.POOL = pool;
}
// the two planted calls (②): a file of the hub's own, asked for by the watch's suite alone
fs.writeFileSync(path.join(wt, 'src', 'planted-here.js'), `const fs = require('fs'), path = require('path');
setInterval(function plantedOften() { try { fs.readdirSync(path.join(__dirname, '..', 'data')); } catch { } }, 5000).unref();
setInterval(function plantedHourly() { fs.existsSync(path.join(__dirname, '..', 'data', 'planted')); }, 3600e3).unref();
`);
{ const f = path.join(wt, 'server.js'), s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s + "\nrequire('./src/planted-here.js');\n"); }

const [PORT] = await freePorts(1);
const hub = startHub({ root, tree: wt, port: PORT, nodeArgs: ['-r', path.join(repo, 'scripts/lib/quiet-hub-watch.cjs')], env: { ...strippedEnv(), ...(await vncEnv()), HOME, CLAUDE_CMD: stub, CODEX_CMD: stub, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', ...(drive ? { QUIET_HUB_DRIVE: '1' } : {}), QUIET_HUB_DATA: DATA, QUIET_HUB_TREE: wt, QUIET_HUB_DOOR: DOOR } });
const up = await hub.ready({ ms: 90000 });
ok(!!up, 'the hub answers', up ? undefined : hub.log().slice(-3000));
if (!up) report();
/** one ask of the watch inside the hub */
const door = await new Promise((res, rej) => { const c = net.connect(DOOR, () => res(c)); c.on('error', rej); });
let back = '', waits = [], over = false; door.on('data', (d) => { back += d; let i; while ((i = back.indexOf('\n')) >= 0) { const l = back.slice(0, i); back = back.slice(i + 1); waits.shift()?.(JSON.parse(l)); } });
const lost = (why) => { if (over) return; over = true; ok(false, `the hub is there to the end: ${why}`, hub.log().slice(-3000)); hub.stop(); report(); };
door.on('close', () => lost('its door closed')); door.on('error', () => lost('its door broke'));
const ask = (m) => new Promise((r) => { const t = setTimeout(() => lost(`no answer to «${m.do}» in a minute`), 60e3); waits.push((v) => { clearTimeout(t); if (v && v.error) lost(`«${m.do}»: ${v.error}`); r(v); }); door.write(J(m) + '\n'); });
const post = async (p, body) => { const r = await fetch(hub.url(p), { method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: J(body) }); return r.json().catch(() => ({ status: r.status })); };

// ── one of everything, and a page that looks on ──
const ws = new (require('ws'))(`ws://127.0.0.1:${PORT}/ws`), frames = [];
await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); }); ws.on('message', (d) => { try { frames.push(JSON.parse(d)); } catch { } });
const create = async (reqId, m) => { ws.send(J({ type: 'create', reqId, cwd: CWD, cols: 80, rows: 24, ...m })); const f = await until(() => frames.find((x) => x.reqId === reqId && /^(created|error)$/.test(x.type)), 20000); return (f && f.sessionId) || J(f); };
const chat = await create('q-chat', { backend: 'claude', mode: 'chat', accountId: globalThis.POOL }), shell = await create('q-shell', { backend: 'shell', mode: 'terminal' });
ws.send(J({ type: 'attach', sessionId: chat })); ws.send(J({ type: 'chat-input', sessionId: chat, text: 'go on by yourself' }));
await until(async () => (await fetch(hub.url('/api/jobs')).catch(() => ({}))).status === 200, 25000);   // the jobs' engine is up
const job = await post('/api/jobs', { kind: 'task', name: 'a long job', cmd: { argv: ['sh', '-c', 'while sleep 2; do echo a line; done'], cwd: CWD } }), group = await post('/api/tasks', { title: 'A group', folders: [CWD], contextDir: path.join(HOME, 'notes') });
const answers = () => frames.filter((f) => f.sessionId === chat && /step \d/.test(J(f))).length;
const works = await until(async () => { const j = await (await fetch(hub.url('/api/jobs'))).json().catch(() => ({})), c = await (await fetch(hub.url('/api/channels'))).text().catch(() => ''); return answers() > 1 && (j.jobs || []).some((x) => x.state === 'up') && /fake-poll/.test(c); }, 25000, 500);
ok(!!works && !!group.task, 'one of everything works by itself: a conversation on a pool in the middle of a turn, a job, a terminal, a Task Group, the linked accounts', { chat, shell, job, group, answers: answers(), log: hub.log().slice(-1500) });
return { root, wt, HOME, DATA, CWD, SID, PORT, hub, ask, post, ws, frames, chat, shell, job, group, answers, end: () => { over = true; ws.close(); door.destroy(); hub.stop(); } };
}
