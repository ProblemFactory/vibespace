#!/usr/bin/env node
// A LEAD OPENS A MEMBER ON THE ACCOUNT THAT THE SETTINGS GIVE, ON A REAL HUB (row B-5418; kb-bugfix-invariants «TWO NAMES FOR ONE SUBSCRIPTION»). 2.369.467 shipped a team whose lead could open nobody on any
// subscription of Claude or Codex: the hub told the program's own subscription and its accounts' by two names. The quick suites had one stand-in for both, and the page's suite no account at all.
// A THROWAWAY hub in a git worktree over a HOME and a data folder of its own, with made-up accounts of each shape in it; every conversation is a stand-in `claude` or `codex` behind the real wrapper, and the members
// are opened by the real command, data/bin/vibespace-team, with the lead's own sign-in. No limit of the team is touched: what is asked is what the first person meets who makes one.
//   ① the settings give a pool of every subscription: the lead opens a member with its first task, stops it and brings it back; the page is told that both programs run on subscriptions
//   ② each other account the settings may give: a pool by its list and one subscription open; a key, a pool that falls back on another maker's, one with another maker's account among its own do not, and nothing is started
//   ③ Codex, on its own subscription
//   ④ the list of model providers cannot be read as the hub starts: the lead is told to ask again, not that it bills by use
//   ⑤ RED: the program's own subscription by a name of its own, as that release had it: the same opening on the same data is refused
// Who counts as what, shape by shape and program by program, in this process: test-team-acts ⑨.
// Run: node scripts/test-team-open-accounts.mjs   (SKIPs without dtach)
import { anchored, freePorts, vncEnv, fixtureSid } from './scratch.mjs';
import { execFile, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { teamStandIn } from './lib/team-stand-in.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — no conversation can be started here'); process.exit(0); }
const VNC_ENV = await vncEnv(), [PORT] = await freePorts(1), BASE = `http://127.0.0.1:${PORT}`, { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(150); } };

// ── the world ──
const root = mintRoot('team-open-accounts'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), DATA = path.join(wt, 'data'), stubDir = path.join(root, 'stub'), CWD = path.join(HOME, 'harbour');
for (const d of [stubDir, CWD, path.join(root, 'cap'), ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(HOME, x))]) fs.mkdirSync(d, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const CLAUDE = path.join(stubDir, 'claude'), CODEX = path.join(stubDir, 'codex'), STARTS = path.join(stubDir, 'starts.log'); fs.writeFileSync(STARTS, '');
fs.writeFileSync(CLAUDE, teamStandIn({ dir: stubDir, sid: fixtureSid('0').slice(0, -12) }), { mode: 0o755 });
fs.writeFileSync(CODEX, `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
require('fs').appendFileSync(${J(STARTS)}, JSON.stringify({ codex: process.env.CODEX_HOME || null }) + '\\n');
Object.assign(process.env, { STAND_IN_CAPTURE_DIR: ${J(path.join(root, 'cap'))}, STAND_IN_THREAD: '019b0000-0000-7000-8000-00000000d0c1' });
require(${J(path.join(repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'))});
`, { mode: 0o755 });
const starts = () => fs.readFileSync(STARTS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
// nothing of the hub leaves this computer, whatever it finds in the made-up sign-ins: a connection elsewhere is refused before it is made
const HERE = path.join(root, 'here.cjs'), AWAY = path.join(root, 'away.log'); fs.writeFileSync(AWAY, '');
fs.writeFileSync(HERE, `const net = require('net'), fs = require('fs'), go = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) { const o = (Array.isArray(a[0]) ? a[0] : a).find((x) => x && typeof x === 'object' && !Array.isArray(x)) || {}, host = o.path ? null : String(o.host || 'localhost');
  if (host && !/^(localhost|127\\.|::1|\\[::1\\])/.test(host)) { fs.appendFileSync(${J(AWAY)}, host + '\\n'); process.nextTick(() => this.destroy(Object.assign(new Error('kept on this computer'), { code: 'ECONNREFUSED' }))); return this; } return go.apply(this, a); };
`);

// ── the accounts, by the product's own store: signed in by made-up words, with a usage reading each ──
const id = {}, late = [];   // `late`: the rows that come at ⑤ (another maker's subscription would be one of «every one of them» at ①)
{
  const { AccountManager } = require(path.join(repo, 'src/accounts.js')), MP = require(path.join(repo, 'src/model-providers.js')), am = new AccountManager({ dataDir: DATA }), now = Date.now(), S = Math.floor(now / 1000), word = (...a) => ['made', 'up', ...a].join('-');
  const other = MP.normalizeProvider({ ...MP.draftOf('deepseek', {}), id: 'pv-made-up', label: 'Somebody else' }); fs.writeFileSync(path.join(DATA, 'providers.json'), J({ v: 1, providers: [other] }));
  for (const k of ['one', 'two', 'theirs']) { id[k] = am.createSubscription({ name: `Made up ${k}` }).id; fs.writeFileSync(path.join(am.subDir(id[k]), '.credentials.json'), J({ claudeAiOauth: { accessToken: word(k), refreshToken: word(k, 'r'), expiresAt: now + 60 * 36e5, refreshTokenExpiresAt: now + 29 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 }); }
  id.codex = am.createCodexSubscription({ name: 'Made up codex' }).id; fs.writeFileSync(path.join(am.codexSubDir(id.codex), 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { access_token: word('cx'), refresh_token: word('cx', 'r') }, last_refresh: new Date(now).toISOString() }), { mode: 0o600 });
  fs.mkdirSync(path.join(DATA, 'usage-cache'), { recursive: true }); for (const k of ['one', 'two', 'codex']) fs.writeFileSync(path.join(DATA, 'usage-cache', `${id[k]}.json`), J({ fetchedAt: now - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: S + 7200 }, sevenDay: { utilization: 0.2, resetsAt: S + 3 * 86400 } }));
  const pool = (k, members) => { id[k] = am.createPool({ name: `Pool ${k}`, ...(members ? { members } : {}) }).id; am.setPoolTarget(id[k], id.one); };
  pool('every'); pool('listed', [id.one, id.two]); pool('falls', [id.one, id.two]); pool('mixed', [id.one, id.theirs]);
  am.get(id.falls).fallbackProviders = [other.id]; am.get(id.theirs).providerId = other.id;   // (by the record: the page's own doors want a vault with a key in it)
  id.key = 'acct-made-up-key'; am._state.accounts.push({ id: id.key, name: 'Made up key', tail: 'a1b2', createdAt: 1 });   // a record from before there were types: a key
  await am.displaySettled();   // (a manager's first look at a sign-in writes its whole list once more: behind this nobody but the hub writes it)
  am._state.accounts = am._state.accounts.filter((a) => ![id.theirs, id.mixed].includes(a.id) || !late.push(a)); am.setDefault(id.codex); am.setDefault(id.every); require(path.join(repo, 'src/store-writer.js')).storeWriter().flushSync();
}
const accountsFile = path.join(DATA, 'accounts.json'), rewrite = (change) => { const now = JSON.parse(fs.readFileSync(accountsFile, 'utf8')); fs.writeFileSync(accountsFile, J({ ...now, ...change(now) })); };   // (only while no hub runs)
fs.writeFileSync(path.join(DATA, 'settings.json'), J({ 'agents.stopBookkeepingNudge': false }));

let hub = null, ws = null, frames = [];
armWatchdog({ capMs: 420e3, exit: () => process.exit(1), pending: () => [] });
async function boot(log) {
  hub = startHub({ root, tree: wt, port: PORT, log, nodeArgs: ['-r', HERE], env: { ...strippedEnv(), ...VNC_ENV, HOME, CLAUDE_CMD: CLAUDE, CODEX_CMD: CODEX, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } });
  if (!(await hub.ready({ ms: 90000 }))) { ok(false, `the hub answers (${log})`, hub.log().slice(-2000)); report(); process.exit(1); }
  frames = []; ws = new (require('ws'))(`ws://127.0.0.1:${PORT}/ws`, { headers: { Origin: BASE } }); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); }); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
}
/** the hub alone ends, and what it started stays: a restart, as an update is one */
const restart = async (log, between) => { ws.close(); await hub.stop({ hubOnly: true }); between(); await boot(log); await until(async () => (await active()).some((s) => `claude:${s.backendSessionId || s.claudeSessionId}` === LEAD)); };
const api = async (method, p, body) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, 'Sec-Fetch-Site': 'same-origin' }, ...(body ? { body: J(body) } : {}) }); return r.json().catch(() => null); };
const active = async () => ((await api('GET', '/api/active')) || {}).sessions || [];
/** the real command, as that conversation runs it → { code, text } */
const asAgent = (key, args) => new Promise((done) => { const who = JSON.parse(fs.readFileSync(path.join(stubDir, `env-${key.slice(key.indexOf(':') + 1)}.json`), 'utf8'));
  execFile(process.execPath, [path.join(wt, 'data/bin/vibespace-team'), ...args], { cwd: CWD, timeout: 90000, env: { PATH: process.env.PATH, HOME, VIBESPACE_API: who.api, VIBESPACE_SESSION_TOKEN: who.token } }, (e, so, se) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, text: `${so}${se}`.trim() })); });
let LEAD = null, T = null;
const members = async () => ((await api('GET', `/api/teams/${T}`)) || { team: { members: [] } }).team.members, called = async (name) => (await members()).find((m) => m.name === name) || null;
const gives = async (account) => { const r = await api('POST', '/api/accounts/default', { id: account }); if (!r || !r.success) throw new Error(`the settings did not take ${account}: ${J(r)}`); };
/** an opening that names no account → what became of it, and how many programs were started by it */
const opens = async (name, more = []) => { const n = starts().length, r = await asAgent(LEAD, ['open', name, '--for', 'Looks after the quay', ...more]), m = r.code === 0 ? await until(() => called(name)) : await called(name); return { ...r, member: !!m && m.runs === true, started: starts().length - n, on: m ? ((await active()).find((s) => `${s.backend || 'claude'}:${s.backendSessionId || s.claudeSessionId}` === m.key) || {}).accountId || null : null }; };
const opened = (v, account) => v.code === 0 && v.member && v.started === 1 && v.on === account, refused = (v, code) => v.code !== 0 && v.text.includes(code) && !v.member && v.started === 0;

try {
  console.log('① the settings give a pool of every subscription');
  await boot('hub');
  ws.send(J({ type: 'create', reqId: 'lead', backend: 'claude', mode: 'chat', cwd: CWD, name: 'The lead', cols: 80, rows: 24 }));
  const born = await until(() => frames.find((m) => m.reqId === 'lead' && /^(created|error)$/.test(m.type))), first = await until(() => starts()[0]); if (!first) throw new Error(`no lead: ${J(born)} ${hub.log().slice(-1500)}`);
  LEAD = `claude:${first.sid}`; await until(async () => (await active()).some((s) => (s.backendSessionId || s.claudeSessionId) === first.sid));
  const made = await api('POST', '/api/teams', { title: 'Harbour crew', lead: LEAD }); T = made && made.team; if (!T) throw new Error(`no team: ${J(made)}`);
  const limits = (await api('GET', `/api/teams/${T}`)).team.limits; ok(!limits.agents || Object.values(limits.agents).every((a) => (a.accounts || 'default') === 'default'), 'a team is made, and its limits are the ones every team begins with', limits);
  const told = ((await api('GET', '/api/teams/leaders')) || {}).agents || [], kinds = Object.fromEntries(told.map((a) => [a.id, a.account])); ok(kinds.claude === 'subscription' && kinds.codex === 'subscription', 'the page is told that Claude and Codex run on a subscription here', kinds);
  const a = await opens('Pilot', ['--say', 'Chart the route']); ok(opened(a, id.every), 'its lead opens a member, and it runs on that pool', a);
  const P = (await called('Pilot') || {}).key || null, log = path.join(HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${String(P).slice(7)}.jsonl`); if (!P) ok(false, 'it stops it and brings it back, as the same conversation', 'there is nobody to stop');
  if (P) {
  await until(() => fs.existsSync(log) && fs.readFileSync(log, 'utf8').includes('"assistant"'), 90000);
  const halt = await asAgent(LEAD, ['stop', 'Pilot', '--force']), stopped = await until(async () => { const m = await called('Pilot'); return m && !m.runs; }), n = starts().length, back = await asAgent(LEAD, ['resume', 'Pilot']), again = await until(async () => { const m = await called('Pilot'); return m && m.runs && m.key === P && starts().length > n; });
  ok(halt.code === 0 && !!stopped && back.code === 0 && !!again && starts().length === n + 1 && starts().at(-1).resumed && `claude:${starts().at(-1).sid}` === P, 'it stops it and brings it back, as the same conversation', { halt, back, starts: starts().slice(n) });
  }

  console.log('② the other accounts that the settings may give');
  await gives(id.listed); const listed = await opens('Mate'); ok(opened(listed, id.listed), 'a pool that names its accounts', listed);
  await gives(id.two); const one = await opens('Cook'); ok(opened(one, id.two), 'one subscription by itself', one);
  await gives(id.key); const key = await opens('By a key'); ok(refused(key, 'account_not_allowed') && key.text.includes('bills by use'), 'a key bills by use: nobody is opened, and the lead hears why', key);
  await gives(id.falls); const falls = await opens('By another'); ok(refused(falls, 'account_not_allowed') && falls.text.includes('bills by use'), 'a pool that goes on with another maker\'s account when its own are used up bills by use too', falls);

  console.log('③ Codex');
  const cx = await opens('Writer', ['--agent', 'codex']); ok(opened(cx, id.codex), 'a member of the other program, on the subscription that the settings give for it', cx);

  console.log('④ the list of model providers cannot be read');
  const providers = path.join(DATA, 'providers.json'); await restart('hub-held', () => { fs.renameSync(providers, providers + '.away'); fs.mkdirSync(providers); rewrite(() => ({ defaultAccountId: id.falls })); });
  const held = await opens('Early'); ok(refused(held, 'account_unread') && !held.text.includes('bills by use'), 'whose an account is hangs on that list: the lead is told that nobody can say it now and to ask again, not that the account bills', held);

  console.log('⑤ another maker\'s account among its own, and the red');
  await restart('hub-red', () => { fs.rmdirSync(providers); fs.renameSync(providers + '.away', providers); rewrite((now) => ({ defaultAccountId: id.mixed, accounts: [...now.accounts, ...late] })); });
  const mixed = await opens('In between'); ok(refused(mixed, 'account_not_allowed') && mixed.text.includes('bills by use'), 'a pool with another maker\'s account among its own bills by use', mixed);
  await gives(id.listed); const still = await opens('Hand'); ok(opened(still, id.listed), 'and behind the restarts the pool of subscriptions opens as before', still); await asAgent(LEAD, ['archive', 'Hand', '--force']);
  const AF = path.join(wt, 'src/accounts.js'); await restart('hub-before', () => fs.writeFileSync(AF, anchored(anchored(fs.readFileSync(AF, 'utf8'), 'const own = { backend: be }, p = this._providerRead(own); if (p) return p;', '', 'the road of its members'), "id: accountProviderId(own) || 'pv-'", "id: 'pv-'", 'the table of accounts')));
  const red = await opens('Nobody'); ok(refused(red, 'account_not_allowed') && red.text.includes('bills by use'), 'RED (the program\'s own subscription by a name of its own, as 2.369.467 had it): that very opening is refused, for an account that «bills by use»', red);
  const away = fs.readFileSync(AWAY, 'utf8').split('\n').filter(Boolean); console.log(`  (${away.length ? `kept on this computer: ${[...new Set(away)].join(', ')}` : 'the hub asked nobody outside this computer'})`);
} catch (e) { ok(false, 'the walk goes to its end', `${(e && e.stack) || e}\n${hub ? hub.log().slice(-2500) : ''}`); }
try { ws.close(); } catch { }
await hub.stop();
report();
