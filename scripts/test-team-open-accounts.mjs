#!/usr/bin/env node
// A LEAD OPENS A MEMBER ON THE ACCOUNT THAT THE SETTINGS GIVE, ON A REAL HUB (row B-5418; kb-bugfix-invariants «TWO NAMES FOR ONE SUBSCRIPTION»). 2.369.467 shipped a team whose lead could open nobody on any
// subscription of Claude or Codex: the hub told the program's own subscription and its accounts' by two names. The quick suites had one stand-in for both, and the page's suite no account at all.
// A THROWAWAY hub in a git worktree over a HOME and a data folder of its own, with made-up accounts of each shape in it; every conversation is a stand-in `claude` or `codex` behind the real wrapper, and the members
// are opened by the real command, data/bin/vibespace-team, with the lead's own sign-in. No limit of the team is touched: what is asked is what the first person meets who makes one.
//   ① the settings give a pool of every subscription: the lead opens a member with its first task, stops it and brings it back; the page is told that both programs run on subscriptions. A message to one that is stopped says what brings it back
//   ② each other account the settings may give: a pool by its list and one subscription open; a key, a pool that falls back on another maker's, one with another maker's account among its own do not, and nothing is started
//      …nor does a sign-in that is billed by use, alone or in a pool, nor any account beside a cloud or a key in the person's own Claude settings: what an account is CALLED says nothing of who pays
//   ③ Codex, on its own subscription; on one that was signed in with a key it does not. A Codex lead that reads only opens a member of Claude, which never asks either
//   ④ the list of model providers cannot be read as the hub starts: the lead is told to ask again, not that it bills by use
//   ⑤ RED: the program's own subscription by a name of its own, as that release had it: the same opening on the same data is refused
// Who counts as what, shape by shape and program by program, in this process: test-team-acts ⑨.
// Run: node scripts/test-team-open-accounts.mjs   (SKIPs without dtach)
import { anchored, freePorts, vncEnv, fixtureSid } from './scratch.mjs';
import { execFile, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { teamStandIn } from './lib/team-stand-in.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const VNC_ENV = await vncEnv(), [PORT] = await freePorts(1), BASE = `http://127.0.0.1:${PORT}`, { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(150); } };

// ── the world ──
const root = mintRoot('team-open-accounts'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), DATA = path.join(wt, 'data'), stubDir = path.join(root, 'stub'), CWD = path.join(fakeHome, 'harbour');
const { fixtureLitter } = require('../src/fixture-guard.js'), REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects'), realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
for (const d of [stubDir, CWD, path.join(root, 'cap'), ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
// no real program of a stand-in's name is in reach of the hub or of a conversation: asked before anything is started
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [stubDir, pathWithout(['claude', 'codex'])].join(':'), HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), CODEX_CMD: path.join(stubDir, 'codex'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['claude', 'codex'], searchPath: HUB_ENV.PATH, roots: [root] });
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — no conversation can be started here'); process.exit(0); }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const CLAUDE = path.join(stubDir, 'claude'), CODEX = path.join(stubDir, 'codex'), STARTS = path.join(stubDir, 'starts.log'); fs.writeFileSync(STARTS, '');
fs.writeFileSync(CLAUDE, teamStandIn({ dir: stubDir, sid: fixtureSid('0').slice(0, -12) }), { mode: 0o755 });
fs.writeFileSync(CODEX, `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
const fs = require('fs'), sid = '019b0000-0000-7000-8000-' + process.pid.toString(16).padStart(12, '0');
fs.appendFileSync(${J(STARTS)}, JSON.stringify({ sid, codex: process.env.CODEX_HOME || null }) + '\\n');
fs.writeFileSync(${J(stubDir)} + '/env-' + sid + '.json', JSON.stringify({ api: process.env.VIBESPACE_API, token: process.env.VIBESPACE_SESSION_TOKEN }), { mode: 0o600 });
Object.assign(process.env, { STAND_IN_CAPTURE_DIR: ${J(path.join(root, 'cap'))}, STAND_IN_THREAD: sid });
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
const id = {}, late = [];   // `late`: the rows that come at ⑤ (another maker's subscription, and one that is billed by use, would be of «every one of them» at ①)
{
  const { AccountManager } = require(path.join(repo, 'src/accounts.js')), MP = require(path.join(repo, 'src/model-providers.js')), am = new AccountManager({ dataDir: DATA }), now = Date.now(), S = Math.floor(now / 1000), word = (...a) => ['made', 'up', ...a].join('-');
  const other = MP.normalizeProvider({ ...MP.draftOf('deepseek', {}), id: 'pv-made-up', label: 'Somebody else' }); fs.writeFileSync(path.join(DATA, 'providers.json'), J({ v: 1, providers: [other] }));
  for (const k of ['one', 'two', 'theirs', 'used']) { id[k] = am.createSubscription({ name: `Made up ${k}` }).id; fs.writeFileSync(path.join(am.subDir(id[k]), '.credentials.json'), J({ claudeAiOauth: { accessToken: word(k), refreshToken: word(k, 'r'), expiresAt: now + 60 * 36e5, refreshTokenExpiresAt: now + 29 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 }); fs.writeFileSync(path.join(am.subDir(id[k]), '.claude.json'), J({ oauthAccount: { emailAddress: `${k}@example.test`, billingType: k === 'used' ? 'usage_based' : 'stripe_subscription' } }), { mode: 0o600 }); }
  id.codex = am.createCodexSubscription({ name: 'Made up codex' }).id; fs.writeFileSync(path.join(am.codexSubDir(id.codex), 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { access_token: word('cx'), refresh_token: word('cx', 'r') }, last_refresh: new Date(now).toISOString() }), { mode: 0o600 });
  id.codexKey = am.createCodexSubscription({ name: 'Made up codex, by a key' }).id; fs.writeFileSync(path.join(am.codexSubDir(id.codexKey), 'auth.json'), J({ auth_mode: 'apikey', OPENAI_API_KEY: word('cx', 'key') }), { mode: 0o600 });
  fs.mkdirSync(path.join(DATA, 'usage-cache'), { recursive: true }); for (const k of ['one', 'two', 'codex']) fs.writeFileSync(path.join(DATA, 'usage-cache', `${id[k]}.json`), J({ fetchedAt: now - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: S + 7200 }, sevenDay: { utilization: 0.2, resetsAt: S + 3 * 86400 } }));
  const pool = (k, members) => { id[k] = am.createPool({ name: `Pool ${k}`, ...(members ? { members } : {}) }).id; am.setPoolTarget(id[k], id.one); };
  pool('every'); pool('listed', [id.one, id.two]); pool('falls', [id.one, id.two]); pool('mixed', [id.one, id.theirs]); pool('usedIn', [id.one, id.used]);
  am.get(id.falls).fallbackProviders = [other.id]; am.get(id.theirs).providerId = other.id;   // (by the record: the page's own doors want a vault with a key in it)
  id.key = 'acct-made-up-key'; am._state.accounts.push({ id: id.key, name: 'Made up key', tail: 'a1b2', createdAt: 1 });   // a record from before there were types: a key
  await am.displaySettled();   // (a manager's first look at a sign-in writes its whole list once more: behind this nobody but the hub writes it)
  am._state.accounts = am._state.accounts.filter((a) => ![id.theirs, id.mixed, id.used, id.usedIn].includes(a.id) || !late.push(a)); am.setDefault(id.codex); am.setDefault(id.every); require(path.join(repo, 'src/store-writer.js')).storeWriter().flushSync();
}
const accountsFile = path.join(DATA, 'accounts.json'), rewrite = (change) => { const now = JSON.parse(fs.readFileSync(accountsFile, 'utf8')); fs.writeFileSync(accountsFile, J({ ...now, ...change(now) })); };   // (only while no hub runs)
fs.writeFileSync(path.join(DATA, 'settings.json'), J({ 'agents.stopBookkeepingNudge': false }));

let hub = null, ws = null, frames = [];
armWatchdog({ capMs: 420e3, exit: () => process.exit(1), pending: () => [] });
async function boot(log) {
  hub = startHub({ root, tree: wt, port: PORT, log, nodeArgs: ['-r', HERE], env: { ...HUB_ENV, HOME: fakeHome } });
  if (!(await hub.ready({ ms: 90000 }))) { ok(false, `the hub answers (${log})`, hub.log().slice(-2000)); report(); process.exit(1); }
  frames = []; ws = new (require('ws'))(`ws://127.0.0.1:${PORT}/ws`, { headers: { Origin: BASE } }); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); }); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
}
/** the hub alone ends, and what it started stays: a restart, as an update is one */
const restart = async (log, between) => { ws.close(); await hub.stop({ hubOnly: true }); between(); await boot(log); await until(async () => (await active()).some((s) => `claude:${s.backendSessionId || s.claudeSessionId}` === LEAD)); };
const api = async (method, p, body) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, 'Sec-Fetch-Site': 'same-origin' }, ...(body ? { body: J(body) } : {}) }); return r.json().catch(() => null); };
const active = async () => ((await api('GET', '/api/active')) || {}).sessions || [];
/** the real command, as that conversation runs it → { code, text } */
const asAgent = (key, args, tool = 'vibespace-team') => new Promise((done) => { const who = JSON.parse(fs.readFileSync(path.join(stubDir, `env-${key.slice(key.indexOf(':') + 1)}.json`), 'utf8'));
  execFile(process.execPath, [path.join(wt, 'data/bin', tool), ...args], { cwd: CWD, timeout: 90000, env: { PATH: HUB_ENV.PATH, HOME: fakeHome, VIBESPACE_API: who.api, VIBESPACE_SESSION_TOKEN: who.token } }, (e, so, se) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, text: `${so}${se}`.trim() })); });
let LEAD = null, T = null;
const members = async () => ((await api('GET', `/api/teams/${T}`)) || { team: { members: [] } }).team.members, called = async (name) => (await members()).find((m) => m.name === name) || null;
const gives = async (account) => { const r = await api('POST', '/api/accounts/default', { id: account }); if (!r || !r.success) throw new Error(`the settings did not take ${account}: ${J(r)}`); };
/** an opening that names no account → what became of it, and how many programs were started by it */
const opens = async (name, more = []) => { const n = starts().length, r = await asAgent(LEAD, ['open', name, '--for', 'Looks after the quay', ...more]), m = r.code === 0 ? await until(() => called(name)) : await called(name); return { ...r, member: !!m && m.runs === true, started: starts().length - n, on: m ? ((await active()).find((s) => `${s.backend || 'claude'}:${s.backendSessionId || s.claudeSessionId}` === m.key) || {}).accountId || null : null }; };
/** …of one that shall be refused: where somebody was opened all the same it is put away again, or its place would be missing to every leg behind it */
const refusals = async (name, more) => { const v = await opens(name, more); if (v.code === 0) await asAgent(LEAD, ['archive', name, '--force']); return v; };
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
  const P = (await called('Pilot') || {}).key || null, log = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${String(P).slice(7)}.jsonl`); if (!P) ok(false, 'it stops it and brings it back, as the same conversation', 'there is nobody to stop');
  if (P) {
  await until(() => fs.existsSync(log) && fs.readFileSync(log, 'utf8').includes('"assistant"'), 90000);
  const halt = await asAgent(LEAD, ['stop', 'Pilot', '--force']), stopped = await until(async () => { const m = await called('Pilot'); return m && !m.runs; }), note = await asAgent(LEAD, ['send', 'Pilot', 'And the next one', '--wake'], 'vibespace-msg'), n = starts().length, back = await asAgent(LEAD, ['resume', 'Pilot']), again = await until(async () => { const m = await called('Pilot'); return m && m.runs && m.key === P && starts().length > n; });
  ok(note.code === 1 && note.text.includes('member-stopped') && note.text.includes('vibespace-team resume') && !note.text.includes('open a scope'), 'a message to it while it is stopped is refused with what brings it back', note);
  ok(halt.code === 0 && !!stopped && back.code === 0 && !!again && starts().length === n + 1 && starts().at(-1).resumed && `claude:${starts().at(-1).sid}` === P, 'it stops it and brings it back, as the same conversation', { halt, back, starts: starts().slice(n) });
  }

  console.log('② the other accounts that the settings may give');
  await gives(id.listed); const listed = await opens('Mate'); ok(opened(listed, id.listed), 'a pool that names its accounts', listed);
  await gives(id.two); const one = await opens('Cook'); ok(opened(one, id.two), 'one subscription by itself', one);
  await gives(id.key); const key = await refusals('By a key'); ok(refused(key, 'account_not_allowed') && key.text.includes('bills by use'), 'a key bills by use: nobody is opened, and the lead hears why', key);
  await gives(id.falls); const falls = await refusals('By another'); ok(refused(falls, 'account_not_allowed') && falls.text.includes('bills by use'), 'a pool that goes on with another maker\'s account when its own are used up bills by use too', falls);

  // …and one subscription again, with the person's own Claude settings beside it: the program reads them whatever account it is given
  const own = path.join(fakeHome, '.claude', 'settings.json'), beside = async (name, env) => { fs.writeFileSync(own, J({ env })); try { return await refusals(name); } finally { fs.unlinkSync(own); } }; await gives(id.one);
  const cloud = await beside('By a cloud', { CLAUDE_CODE_USE_BEDROCK: '1' }), keyed = await beside('By a key of the person', { ANTHROPIC_API_KEY: ['made', 'up'].join('-') }); ok([cloud, keyed].every((r) => refused(r, 'account_not_allowed') && r.text.includes('a key or a cloud in the person\'s own settings of claude')), 'a cloud or a key in the person\'s own Claude settings pays, whatever account is given: nobody is opened', { cloud, keyed });

  console.log('③ Codex');
  const cx = await opens('Writer', ['--agent', 'codex']); ok(opened(cx, id.codex), 'a member of the other program, on the subscription that the settings give for it', cx);
  await gives(id.codexKey); const cxKey = await refusals('Copyist', ['--agent', 'codex']); ok(refused(cxKey, 'account_not_allowed') && cxKey.text.includes('bills by use'), 'an account whose folder was signed in with a key bills by use, though it is kept as a subscription', cxKey); await gives(id.codex);
  // a second team, led by a Codex chat that reads only
  const was = [LEAD, T], n2 = starts().length; ws.send(J({ type: 'create', reqId: 'lead-2', backend: 'codex', mode: 'chat', cwd: CWD, name: 'The reader', permissionMode: 'read-only', cols: 80, rows: 24 })); const second = await until(() => starts()[n2]);
  LEAD = `codex:${second && second.sid}`; await until(async () => (await active()).some((s) => s.backendSessionId === (second || {}).sid)); const crew = await api('POST', '/api/teams', { title: 'Readers', lead: LEAD }); T = crew && crew.team;
  const strict = await opens('Reader', ['--agent', 'claude']); ok(opened(strict, id.one) && /mode dontAsk/.test(strict.text), 'under a lead that reads only and never asks, a member of Claude is opened in the mode that never asks either', { crew, strict }); [LEAD, T] = was;

  console.log('④ the list of model providers cannot be read');
  const providers = path.join(DATA, 'providers.json'); await restart('hub-held', () => { fs.renameSync(providers, providers + '.away'); fs.mkdirSync(providers); rewrite(() => ({ defaultAccountId: id.falls })); });
  const held = await refusals('Early'); ok(refused(held, 'account_unread') && !held.text.includes('bills by use'), 'whose an account is hangs on that list: the lead is told that nobody can say it now and to ask again, not that the account bills', held);

  console.log('⑤ another maker\'s account among its own, and the red');
  await restart('hub-red', () => { fs.rmdirSync(providers); fs.renameSync(providers + '.away', providers); rewrite((now) => ({ defaultAccountId: id.mixed, accounts: [...now.accounts, ...late] })); });
  const mixed = await refusals('In between'); ok(refused(mixed, 'account_not_allowed') && mixed.text.includes('bills by use'), 'a pool with another maker\'s account among its own bills by use', mixed);
  await gives(id.used); const used = await refusals('By use'), page = Object.fromEntries((((await api('GET', '/api/teams/leaders')) || {}).agents || []).map((a) => [a.id, a.account])); await gives(id.usedIn); const usedIn = await refusals('By one of them');
  ok([used, usedIn].every((r) => refused(r, 'account_not_allowed') && r.text.includes('bills by use')) && /an account of the pool the settings give/.test(usedIn.text) && page.claude === 'billed', 'a sign-in that says of itself that it is billed by use is no subscription, alone or among a pool\'s, and the page is told so', { used, usedIn, page });
  await gives(id.listed); const still = await opens('Hand'); ok(opened(still, id.listed), 'and behind the restarts the pool of subscriptions opens as before', still); await asAgent(LEAD, ['archive', 'Hand', '--force']);
  const AF = path.join(wt, 'src/accounts.js'); await restart('hub-before', () => fs.writeFileSync(AF, anchored(anchored(fs.readFileSync(AF, 'utf8'), 'const own = { backend: be }, p = this._providerRead(own); if (p) return p;', '', 'the road of its members'), "id: accountProviderId(own) || 'pv-'", "id: 'pv-'", 'the table of accounts')));
  const red = await refusals('Nobody'); ok(refused(red, 'account_not_allowed') && red.text.includes('bills by use'), 'RED (the program\'s own subscription by a name of its own, as 2.369.467 had it): that very opening is refused, for an account that «bills by use»', red);
  const away = fs.readFileSync(AWAY, 'utf8').split('\n').filter(Boolean); console.log(`  (${away.length ? `kept on this computer: ${[...new Set(away)].join(', ')}` : 'the hub asked nobody outside this computer'})`);
} catch (e) { ok(false, 'the walk goes to its end', `${(e && e.stack) || e}\n${hub ? hub.log().slice(-2500) : ''}`); }
try { ws.close(); } catch { }
await hub.stop();
{ // the real folder of conversations, by its names alone
  const added = (() => { try { return fs.readdirSync(REAL_PROJECTS); } catch { return []; } })().filter((n) => !realBefore.has(n)).map((name) => ({ name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, name)).mtimeMs; } catch { return Date.now(); } })() })), lit = fixtureLitter(added);
  ok(lit.offenders.length === 0, 'the real folder of conversations gained nothing of this suite', lit.offenders.slice(0, 3));
}
report();
