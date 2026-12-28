#!/usr/bin/env node
// WITH NOBODY PRESSING ANYTHING, A DATA FOLDER THAT DOES NOT ANSWER HOLDS NO PAGE (row B-e5ba, 主开发 r18763 / r18781; lane hub-loop-stalls). Heavy, a real hub in
// a worktree of its own (scripts/hub-boot.mjs), about a minute alone.
//
// The hub's own thread draws every page. A call it makes there on its data folder holds all of them for as long as the drive with that folder does not answer.
// Reading by name cannot prove that no clock of the hub makes one (a call asked of an object by a common name is not seen): so the hub is started, given one of
// everything that works by itself (a pool of accounts with a conversation in the middle of a long turn, the made-up linked accounts, a background job, a terminal,
// a Task Group, the automatic usage check, a page that looks on), and left alone. scripts/lib/quiet-hub-watch.cjs, loaded before its first line, writes down each
// synchronous call of the main thread on that folder: its asker, its file, and which clock or timer it came from.
//   ① THE LIST: twenty real seconds, then the hub's clocks moved on, by minutes, twice by an hour, once by a day: each clock has run. EVERY CALL IS ONE OF THE TABLE's
//     (scripts/fixtures/quiet-hub-calls.json: its asker by file and function, the clocks it comes from, a reason and the day it was written), judged by its asker and
//     its clock and never by a count: a busy machine reddens nothing. A name of the table that was not met is red, for an old name lets the call come back unseen;
//     one that a run may miss says so (`rare`, with why).
//   ② NOT BLIND: two calls planted in the hub's own tree, one on a clock of five seconds, one on a clock of an hour, are both on the list by their names.
//   ③ THE THREADS, and their law (主开发 r18912): WHOEVER ASKS A FILE BY A CLOCK HAS ONE LOOK OUT. A bound ends the wait, never the call. The folder goes away (each call beside the loop on it is taken and does not answer) and an hour passes, the bounds of its askers with it. How
//     many of the hub's thirty-two threads stand there is said, by asker. One that asks the same file again while its last call is out takes a thread more each
//     time: it is red, or in the table's second list with its reason. The hub's own thread is watched on: a road that only a silent folder opens is judged by ①'s table.
// Run: node scripts/test-quiet-hub.mjs
import { freePorts, vncEnv } from './scratch.mjs';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const { ok, report } = checker({ whole: true });
const { calls: TABLE, again: AGAIN } = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/quiet-hub-calls.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 100) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(step); } };

// ── the tree, the home, the program that stands in ──
const root = mintRoot('quiet-hub'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), DATA = path.join(wt, 'data'), CWD = path.join(HOME, 'proj'), DOOR = path.join(root, 'd.sock');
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
const hub = startHub({ root, tree: wt, port: PORT, nodeArgs: ['-r', path.join(repo, 'scripts/lib/quiet-hub-watch.cjs')], env: { ...strippedEnv(), ...(await vncEnv()), HOME, CLAUDE_CMD: stub, CODEX_CMD: stub, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', QUIET_HUB_DATA: DATA, QUIET_HUB_TREE: wt, QUIET_HUB_DOOR: DOOR } });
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

// ── ① left alone ──
// what a start owes in its first two minutes is a start's: its waits of more than 15 s come with the clock, the shorter ones (the look for sessions left on other machines,
// at 8 s; a first round of the pools that waits for what is being read) by the real one, those that the jump began too
await ask({ do: 'jump', ms: 120e3 }); await sleep(17000); await ask({ do: 'jump', ms: 30e3 }); await sleep(3000);
await ask({ do: 'arm', on: true, fresh: true });
await sleep(20000);
for (const ms of [60e3, 60e3, 3660e3, 60e3, 60e3, 3660e3, 60e3, 24 * 3600e3, 60e3]) { await ask({ do: 'jump', ms }); await sleep(ms > 100e3 ? 4000 : 1500); }
const seen = await ask({ do: 'read' }); await ask({ do: 'arm', on: false });
const planted = seen.calls.filter((c) => /planted-here/.test(c.key)), real = seen.calls.filter((c) => !/planted-here/.test(c.key)).sort((a, b) => (a.key < b.key ? -1 : 1));
console.log(`\n  ${real.length} calls on the data folder by ${seen.clocks.length} clocks and what they started, nobody pressing anything:`);
/** what started a call, as the table says it: no line, and no length of a timer's wait (some are drawn by lot) */
const begun = (w) => w.replace(/:\d+$/, '').replace(/^a timer of [\d.]+ m?s/, 'a timer');
/** the calls that the table does not hold, or not from there */
const strangers = (list) => list.flatMap((c) => { const row = TABLE[c.key], by = [...new Set(c.by.map(begun))].filter((b) => !(row && row.by.includes(b))); return by.length ? [`${c.key} — ${row ? 'in the table, but not ' : ''}by ${by.join('; ')} — ${c.files.join(', ')} — ${c.at}`] : []; });
const tell = (list) => { for (const c of list) console.log(`    ${strangers([c]).length ? '✗' : '·'} ${c.key} (line ${c.line}, ${c.n} times): ${c.files.join(', ')} | by ${c.by.join('; ')} | ${c.at}`); };
tell(real); const missed = Object.keys(TABLE).filter((k) => !real.some((c) => c.key === k)), slept = seen.clocks.filter((c) => c.stood && !c.ran).map((c) => c.words);
if (missed.length) console.log(`  of the table, not met this time: ${missed.map((k) => `${k}${TABLE[k].rare ? ` (${TABLE[k].rare})` : ''}`).join('; ')}`);
if (seen.own.length) console.log(`  beside them, files of the install itself on the loop: ${seen.own.map((c) => `${c.key} (${c.files.join(', ')})`).join('; ')}`);
ok(hub.child.exitCode === null && answers() > 10, 'the hub and its conversation worked all the while', { answers: answers(), log: hub.log().slice(-1500) });
ok(strangers(real).length === 0, '① every call that the hub makes by itself on its data folder, on its own thread, is one of the table\'s', strangers(real));
ok(missed.every((k) => TABLE[k].rare), '① …and each name of the table is a call it still makes', missed.filter((k) => !TABLE[k].rare));
ok(seen.clocks.length > 20 && slept.length === 0, `① each of the ${seen.clocks.length} clocks that stood there has run`, slept);
ok([...Object.values(TABLE), ...Object.values(AGAIN)].every((r) => r && typeof r.why === 'string' && r.why.length > 20 && /^\d{4}-\d{2}-\d{2}$/.test(r.since)) && Object.values(TABLE).every((r) => Array.isArray(r.by) && r.by.length > 0), '① each name of the table has its reason, its day and its clocks');
ok(['plantedOften › readdirSync', 'plantedHourly › existsSync'].every((k) => planted.some((c) => c.key.endsWith(k))), '② the two planted calls are on the list, the one of five seconds and the one of an hour', planted);

// ── ③ the drive with the folder goes away, for an hour ──
await ask({ do: 'arm', on: true, fresh: true }); await ask({ do: 'away', on: true });
for (let i = 0; i < 320; i++) { await ask({ do: 'jump', ms: i < 120 ? 5000 : 15000 }); await sleep(100); }   // ten minutes in steps of five seconds, then fifty in steps of fifteen: a clock of five minutes shows itself too
await sleep(500);
const gone = await ask({ do: 'read' }), by = new Map(); for (const h of gone.held) by.set(h.key, [...(by.get(h.key) || []), h]);
console.log(`\n  the drive away for an hour: ${gone.held.length} calls stand there, of the hub's 32 threads:`);
for (const [k, hs] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`    ${hs.length} × ${k}: ${[...new Set(hs.flatMap((h) => h.files))].slice(0, 4).join(', ')} | by ${[...new Set(hs.map((h) => h.by))].slice(0, 3).join('; ')} | ${hs[0].at}`);
const twice = [...by].map(([k, hs]) => [k, Math.max(...[...new Set(hs.map((h) => J(h.files)))].map((f) => hs.filter((h) => J(h.files) === f).length))]).filter(([, n]) => n > 2), quiet = gone.calls.filter((c) => !/planted-here/.test(c.key));
console.log(`  on the hub's own thread in that time: ${quiet.length ? '' : 'nothing'}`); tell(quiet);
ok(gone.held.length > 0, '③ the scene is real: calls stand in the folder that is away'); ok(gone.held.length <= 24, `③ ${gone.held.length} calls stand there after an hour: the hub has threads left`, gone.held.length);   // (19 at 2.369.464, one a clock: a new clock with its one look adds one, and that is lawful; eight of the thirty-two are kept for every other disk)
ok(twice.every(([k]) => AGAIN[k]), '③ WHOEVER ASKS A FILE BY A CLOCK HAS ONE LOOK OUT: nobody asks the same file again and again while the last call is out', twice.filter(([k]) => !AGAIN[k]).map(([k, n]) => `${k}: ${n} times the same`));
ok(strangers(quiet).length === 0, '③ …and the hub\'s own thread asks that folder nothing that ① did not name', strangers(quiet));
await ask({ do: 'arm', on: false }); await ask({ do: 'away', on: false }); await sleep(1500);
ok(hub.child.exitCode === null && (await fetch(hub.url('/api/home')).then((r) => r.ok, () => false)), '③ …and when it answers again, so does the hub', hub.log().slice(-1500));
over = true; ws.close(); door.destroy(); hub.stop();
report();
