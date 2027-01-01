#!/usr/bin/env node
// WHO PAYS, WALKED ON A REAL HUB (row B-6631, the owner 2026-12-30: a key paid by use may be what new conversations start on, by the person's own press alone; nothing that exists ever moves there by itself). The quick suites ask each
// function (test-default-by-use, test-gone-run, test-pool-taken-apart); here a hub runs, and every road is gone by its own door.
// A THROWAWAY hub in a git worktree over a HOME and a data folder of its own, made-up accounts of each shape in it, one key of another maker's in its vault. Every conversation is a stand-in `claude` behind the real wrapper, and EACH START WRITES DOWN WHAT
// IT RUNS ON: the sign-in folder it was given and where that leads, the address, the model. That line is the proof, and never what the hub says of itself. A turn writes down whether the sign-in can be read then.
//   ① THE DEFAULT IS A KEY PAID BY USE. A new conversation starts on it, on the key's own model (or the walk proves nothing). Nothing that exists does: one that runs and is written to; one that ended and whose account is known, resumed and forked; one that
//      ran on this computer's own sign-in; one whose account was removed and one that no record knows, resumed and forked (refused by name); a pool whose accounts are all at their limit, one that is empty, one whose last account was removed; a team's member,
//      opened, brought back, and on hold until the hold ends
//      …and behind a restart of the machine, with the same default: another conversation's message, a job's end and a reminder wake those whose account is known on that account, and nobody else: the person is asked
//      …ONCE MORE WITH AN API KEY OF THE LIST as the default, and ONCE MORE WHERE THIS COMPUTER'S OWN SIGN-IN IS GONE: the same steps, for what ran on that sign-in has nothing left to stay on
//   ② A POOL IS TAKEN APART, AN ACCOUNT OF A POOL IS REMOVED, AND ONE THAT IS USED DIRECTLY, each under a chat and a terminal that run on it: the same program answers the next turn, by a sign-in that it can still read; behind a stop its Resume asks, and never
//      goes onto the key. (One that is used directly goes with its sign-in, as the question before that press says by the names of the conversations)
//   ③ THE HUB IS TAKEN BACK to a release that knows no such default, over the same data: a new conversation, and one of which nobody can say who paid, start on the computer's own sign-in; and under this hub again the key is the default still, with its note and its
//      list of agents, though that release wrote the key's record anew
//   RED, each walk once more with its guard taken away: what exists lands on the key, the sign-in is gone in the middle of the work, and the older hub starts on the key
// Run: node scripts/test-agents-money-hub.mjs   (SKIPs without dtach)
import { anchored, freePorts, vncEnv, fixtureSid } from './scratch.mjs';
import { execFile, execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { payerStandIn } from './lib/payer-stand-in.mjs';
import { standInsOnly, standInReach, pathWithout } from './lib/standin-reach.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const VNC_ENV = await vncEnv(), [PORT] = await freePorts(1), BASE = `http://127.0.0.1:${PORT}`, { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v || null; await sleep(150); } };

// ── the world ──
const root = mintRoot('agents-money'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), DATA = path.join(wt, 'data'), stubDir = path.join(root, 'stub'), CWD = path.join(fakeHome, 'harbour'), OWN = path.join(fakeHome, '.claude');
const { fixtureLitter } = require('../src/fixture-guard.js'), REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects'), realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
for (const d of [stubDir, CWD, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
// no real agent program is in reach of the hub or of a conversation: asked before anything is started, and of the login shells too (r19922). Such a shell reads the machine's own profile first, which lays the folders of its real programs on the PATH again,
// whatever PATH it was given: so each home file here says the whole PATH behind that, and the real shells are asked what they hold then
const AGENTS = require('../src/home-verdict.js').AGENT_CLIS, HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [stubDir, pathWithout(AGENTS)].join(':'), HOME: fakeHome, CODEX_HOME: path.join(fakeHome, '.codex'), CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['claude'], searchPath: HUB_ENV.PATH, roots: [root] });
for (const f of ['.profile', '.bash_profile', '.bashrc', '.zprofile', '.zshrc', '.zlogin']) fs.writeFileSync(path.join(fakeHome, f), `PATH='${HUB_ENV.PATH}'\nexport PATH\n`);
const SHELLS = ['/bin/bash', '/bin/dash', '/usr/bin/zsh', '/bin/sh'].filter((x) => fs.existsSync(x)).map((x) => execFileSync(x, ['-lc', 'printf "VS=%s" "$PATH"'], { env: HUB_ENV, cwd: fakeHome, timeout: 9000, encoding: 'utf8' }).split('VS=').pop());
{ const real = standInReach({ names: AGENTS, searchPath: [HUB_ENV.PATH, ...SHELLS], roots: [root] }); if (!ok(!real.length, 'no agent program of this machine is in reach of a login shell here either', real)) { console.log('  NO HUB WAS STARTED'); report(); process.exit(1); } }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — no conversation can be started here'); process.exit(0); }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
/** the stand-in: what each start runs on, and at each turn whether its sign-in can be read then (scripts/lib/payer-stand-in.mjs) */
const WALK = path.join(stubDir, 'walk.log'); fs.writeFileSync(WALK, ''); fs.writeFileSync(path.join(stubDir, 'claude'), payerStandIn({ dir: stubDir, sid: fixtureSid('0').slice(0, -12), log: WALK }), { mode: 0o755 });
const walk = () => fs.readFileSync(WALK, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)), starts = () => walk().filter((x) => x.what === 'start'), turns = () => walk().filter((x) => x.what === 'turn');
// nothing of the hub leaves this computer, whatever it finds in the made-up sign-ins: a connection elsewhere is refused before it is made
const HERE = path.join(root, 'here.cjs'), AWAY = path.join(root, 'away.log'); fs.writeFileSync(AWAY, '');
fs.writeFileSync(HERE, `const net = require('net'), fs = require('fs'), go = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) { const o = (Array.isArray(a[0]) ? a[0] : a).find((x) => x && typeof x === 'object' && !Array.isArray(x)) || {}, host = o.path ? null : String(o.host || 'localhost');
  if (host && !/^(localhost|127\\.|::1|\\[::1\\])/.test(host)) { fs.appendFileSync(${J(AWAY)}, host + '\\n'); process.nextTick(() => this.destroy(Object.assign(new Error('kept on this computer'), { code: 'ECONNREFUSED' }))); return this; } return go.apply(this, a); };
`);

// ── the accounts, by the product's own store: signed in by made-up words ──
const id = {}, made = (...a) => ['made', 'up', ...a].join('-'), PASSWORD = made('second', 'word', '77');
{
  const { AccountManager } = require(path.join(repo, 'src/accounts.js')), am = new AccountManager({ dataDir: DATA }), now = Date.now(), S = Math.floor(now / 1000);
  const signed = (dir, k, at = path.join(dir, '.claude.json')) => { fs.writeFileSync(path.join(dir, '.credentials.json'), J({ claudeAiOauth: { accessToken: made(k), refreshToken: made(k, 'r'), expiresAt: now + 60 * 36e5, refreshTokenExpiresAt: now + 29 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 }); fs.writeFileSync(at, J({ hasCompletedOnboarding: true, oauthAccount: { emailAddress: `${k}@example.test`, billingType: 'stripe_subscription' } }), { mode: 0o600 }); };
  signed(OWN, 'own', path.join(fakeHome, '.claude.json'));
  for (const k of ['one', 'two', 'gone', 'worn', 'fullA', 'fullB', 'mate', 'spare', 'listed', 'direct', 'late']) { id[k] = am.createSubscription({ name: `Made up ${k}` }).id; signed(am.subDir(id[k]), k.toLowerCase()); }
  fs.mkdirSync(path.join(DATA, 'usage-cache'), { recursive: true });
  for (const k of ['one', 'two', 'gone', 'worn', 'fullA', 'fullB', 'mate', 'spare', 'listed', 'direct', 'late']) fs.writeFileSync(path.join(DATA, 'usage-cache', `${id[k]}.json`), J({ fetchedAt: now - 60e3, source: 'on-demand', fiveHour: { utilization: k.startsWith('full') ? 1 : 0.1, resetsAt: S + 7200 }, sevenDay: { utilization: 0.2, resetsAt: S + 3 * 86400 } }));
  const pool = (k, members) => { id[k] = am.createPool({ name: `Pool ${k}`, members }).id; if (members.length) am.setPoolTarget(id[k], members[0]); };
  pool('spent', [id.fullA, id.fullB]); pool('wornPool', [id.worn]); pool('solo', [id.gone]); pool('empty', []); pool('apart', [id.mate, id.spare]); pool('apartRed', [id.mate, id.spare]); pool('pair', [id.listed, id.spare]);
  await am.displaySettled(); require(path.join(repo, 'src/store-writer.js')).storeWriter().flushSync();
}
// (the limit of turns that nobody typed is no part of this walk: each machine that goes down here leaves the open ones counted as spent, and thirty an hour are gone before the end)
fs.writeFileSync(path.join(DATA, 'settings.json'), J({ 'agents.stopBookkeepingNudge': false, 'spend.unattendedPerIdentityHour': 200 }));

let hub = null, ws = null, frames = [], n = 0;
armWatchdog({ capMs: 840e3, exit: () => process.exit(1), pending: () => [] });
async function boot(log) {
  hub = startHub({ root, tree: wt, port: PORT, log, nodeArgs: ['-r', HERE], env: { ...HUB_ENV, HOME: fakeHome } });
  if (!(await hub.ready({ ms: 90000 }))) { ok(false, `the hub answers (${log})`, hub.log().slice(-2000)); report(); process.exit(1); }
  frames = []; ws = new (require('ws'))(`ws://127.0.0.1:${PORT}/ws`, { headers: { Origin: BASE } }); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); }); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
}
const api = async (method, p, body) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, 'Sec-Fetch-Site': 'same-origin' }, ...(body ? { body: J(body) } : {}) }); return r.json().catch(() => null); };
const active = async () => ((await api('GET', '/api/active')) || {}).sessions || [], runs = async (c) => (await active()).find((s) => s.id === c.webui || (s.backendSessionId || s.claudeSessionId) === c.sid) || null;
/** the real command, as that conversation runs it → { code, text } */
const asAgent = (c, tool, args) => new Promise((done) => { const who = JSON.parse(fs.readFileSync(path.join(stubDir, `env-${c.sid}.json`), 'utf8'));
  execFile(process.execPath, [path.join(wt, 'data/bin', tool), ...args], { cwd: CWD, timeout: 90000, env: { PATH: HUB_ENV.PATH, HOME: fakeHome, VIBESPACE_API: who.api, VIBESPACE_SESSION_TOKEN: who.token } }, (e, so, se) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, text: `${so}${se}`.trim() })); });

// ── what is asked of a start ──
/** what it runs on, by its own line → 'the key' | 'the listed key' (an API key of the list: a key, and no address of another maker's) | 'own' | the name of an account here | what else it says */
const onOf = (s) => { if (!s) return null; if (s.on.keyed && !s.on.base) return 'the listed key'; if (s.on.base || s.on.keyed) return s.on.base === 'https://api.deepseek.com/anthropic' && s.on.keyed ? 'the key' : `another address: ${s.on.base}`; if (s.on.dir === OWN) return 'own'; const k = Object.keys(id).find((x) => id[x] === path.basename(s.on.leads || '')); return k || `nobody here: ${s.on.leads}`; };
const told = (list) => list.map((s) => `${Object.keys(C).find((k) => C[k].sid === s.sid) || (s.from ? `from ${Object.keys(C).find((k) => C[k].sid === s.from) || 'one unknown'}` : 'a new one')}${s.fork ? ' (fork)' : ''}: ${onOf(s)}`);
const C = {}, FRAME = { type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, cols: 80, rows: 24 };
/** one create by the page's own frame → { word: created | error | …, code, start: the stand-in's line }; where it was refused nothing may have started in that while */
async function asks({ name = null, ...rest }) {
  const more = { ...rest, ...(name ? { sessionName: name } : {}) }, reqId = `q${++n}`, before = starts().length; ws.send(J({ ...FRAME, reqId, ...more })); const f = await until(() => frames.find((m) => m.reqId === reqId && /^(created|error|create-failed)$/.test(m.type)), 60000);
  if (!f) return { word: 'no answer', start: null, on: null }; if (f.type !== 'created') { await sleep(1200); const late = starts().slice(before).filter((s) => !more.resumeId || s.from === more.resumeId); return { word: f.type, code: f.code || null, said: String(f.message || '').slice(0, 300), start: late[0] || null, on: onOf(late[0]) }; }
  const start = await until(() => starts().find((s) => s.webui === f.sessionId), 40000); return { word: 'created', webui: f.sessionId, start, on: onOf(start) };
}
/** a conversation with one turn behind it, so that its record stands */
async function begins(name, accountId, more = {}) {
  const r = await asks({ name, ...(accountId ? { accountId } : {}), taskIds: [GROUP], ...more }); if (!r.start) throw new Error(`${name} did not start: ${J(r)}`);
  C[name] = { name, sid: r.start.sid, webui: r.webui, key: `claude:${r.start.sid}`, first: r, typed: more.mode === 'terminal' }; await until(() => runs(C[name]));
  if (!more.mode) { const b = await until(async () => { const x = await api('POST', `/api/tasks/${GROUP}/bind`, { sessionKey: C[name].key, webuiId: r.webui, press: true }); return x && x.success ? x : null; }, 5000); if (!b) throw new Error(`${name} did not join the group`); }   // (one of them may write to another there)
  const t = await says(C[name], `A word to ${name}`); if (!t) throw new Error(`${name} did not take its first word`); return C[name];
}
const says = async (c, text) => { const s = await runs(c); if (!s) return null; ws.send(J(c.typed ? { type: 'input', sessionId: s.id, data: `${text}\r` } : { type: 'chat-input', sessionId: s.id, text })); return until(() => turns().find((t) => t.sid === c.sid && t.said.includes(text)), 30000); };
const ends = async (c) => { const s = await runs(c); if (s) ws.send(J({ type: 'kill', sessionId: s.id })); return until(async () => !(await runs(c)), 20000); };
const resumed = (c, more = {}) => asks({ resume: true, resumeId: c.sid, name: c.name, ...(c.typed ? { mode: 'terminal' } : {}), ...more });
const startsOf = (c, from = 0) => starts().slice(from).filter((s) => s.sid === c.sid || s.from === c.sid), onKey = (from = 0) => starts().slice(from).filter((s) => onOf(s) === 'the key');
/** what the hub wrote of these, and of what holds a turn nobody typed: printed where something did not come */
const lines = (sids, n = 40) => hub.log().split('\n').filter((l) => sids.some((x) => l.includes(x)) || /\[(?:team|hold|spend|delivery-wake|resume|pool|usage|quota|groups)[\w-]*\]/.test(l)).slice(-n).map((l) => '      ' + l.slice(0, 420)).join('\n');
/** a part of the walk: what breaks in one is its own red, and the next one is walked all the same */
const part = async (what, f) => { try { await f(); } catch (e) { ok(false, `${what}: goes to its end`, String((e && e.stack) || e).slice(0, 900)); } };
const asked = async (c) => ((((await api('GET', '/api/user-todos')) || {}).todos || {}).open || []).filter((i) => String(i.sessionKey || '').endsWith(c.sid) && /paid by use/.test(J([i.text, i.i18n])));
let GROUP = null, KEY = null, T = null;

try {
  /** the member is put on hold by its lead, who writes to it then → what each said */
  const putsOn = async (words) => [await asAgent(C.Lead, 'vibespace-team', ['hold', 'Pilot', '--why', 'the night', '--until', 'resume']), await asAgent(C.Lead, 'vibespace-msg', ['send', 'Pilot', words, '--wake'])];
  /** …and behind a restart of the machine the person lets it go on: nobody else does anything. (The turn that it is resumed for says so. Its own hook would lay the group's words into it; the stand-in runs none: that they are in it is held by test-member-hold-roads) */
  const letsGo = async (words, how) => {
    const before = starts().length, said = turns().length, off = await api('POST', `/api/teams/${T}/hold`, { member: C.Pilot.key, on: false }), start = await until(() => startsOf(C.Pilot, before)[0], 60000), took = start && await until(() => turns().slice(said).find((t) => t.sid === C.Pilot.sid && (t.said.includes(words) || /This conversation had been ended\. VibeSpace resumed it/.test(t.said))), 60000);
    if (!took) console.log(`    (the member on hold, ${how})\n${lines([C.Pilot.sid], 24)}`); ok(!!off && off.ok !== false && !!start && onOf(start) === 'one' && !!took && onOf(took) === 'one', `the person ends the hold: the member comes back by itself, on the account it had, in a turn for what waited (${how})`, { off, on: told(startsOf(C.Pilot, before)), took });
  };
  console.log('① the default is a key paid by use');
  await boot('hub');
  const vault = await api('POST', '/api/vault/setup', { password: PASSWORD }), key = await api('POST', '/api/providers', { preset: 'deepseek', label: 'By use', key: made('key', 'of', 'another', 'maker'), region: 'global' }); KEY = ((key || {}).provider || {}).id || null;
  const group = await api('POST', '/api/tasks', { title: 'Harbour' }); GROUP = ((group || {}).task || {}).id || null; if (!KEY || !GROUP) throw new Error(`no key or no group: ${J([vault, key, group]).slice(0, 900)}`);
  // what exists before the press. NOBODY PICKED AN ACCOUNT for most of them: each began on what the default was then, for a picked one that is removed is refused on another road (`Picked`)
  const begun = async (on, names) => { const r = await api('POST', '/api/accounts/default', { id: on, backend: 'claude' }); if (!r || !r.success) throw new Error(`no default ${on}: ${J(r)}`); for (const k of names) await begins(k); };
  await begun(id.gone, ['Lost', 'Lost by a message', 'Lost by a job', 'Lost by a reminder']); await begun(id.solo, ['Solo']); await begun(null, ['Own', 'Own by a message']); await begun(id.one, ['Known', 'Known by a message', 'Known by a job', 'Known by a reminder']);
  await begins('Runs', id.two); await begins('Worn', id.wornPool); await begins('Picked', id.gone);
  ok(onOf(C.Runs.first.start) === 'two' && onOf(C.Known.first.start) === 'one' && onOf(C.Lost.first.start) === 'gone' && onOf(C.Picked.first.start) === 'gone' && onOf(C.Own.first.start) === 'own' && onOf(C.Solo.first.start) === 'gone' && onOf(C.Worn.first.start) === 'worn' && starts().every((s) => s.signIn), 'before the press each runs on what the default was then, or on the account that it names, by the sign-in it was given', told(starts()));
  await begins('Lead', id.two); const crew = await api('POST', '/api/teams', { title: 'Harbour crew', lead: C.Lead.key }); T = crew && crew.team; if (!T) throw new Error(`no team: ${J(crew).slice(0, 500)}`);
  const member = async (name) => (((await api('GET', `/api/teams/${T}`)) || { team: {} }).team.members || []).find((m) => m.name === name) || null, opens = await asAgent(C.Lead, 'vibespace-team', ['open', 'Pilot', '--for', 'Looks after the quay', '--say', 'Chart the route']), pilot = await until(() => member('Pilot'));
  if (pilot) { C.Pilot = { name: 'Pilot', sid: pilot.key.slice(7), key: pilot.key }; await until(() => turns().find((t) => t.sid === C.Pilot.sid), 60000); } ok(!!pilot && onOf(startsOf(C.Pilot)[0]) === 'one', 'a member of a team is opened while the default is a subscription, and runs on that one', { opens, on: pilot && told(startsOf(C.Pilot)) });
  // those that nobody knows here: their records stand beside the program's own, no hub ever ran them
  for (const [name, sid] of [['Unknown', fixtureSid('abc123')], ['Unknown to the older hub', fixtureSid('abc124')], ['Unknown, red', fixtureSid('abc125')]]) { const dir = path.join(OWN, 'projects', CWD.replace(/[/._]/g, '-')), at = new Date(Date.now() - 36e5).toISOString(), row = (o) => J({ timestamp: at, sessionId: sid, cwd: CWD, version: '2.1.281', ...o }) + '\n'; fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${sid}.jsonl`), row({ type: 'user', uuid: 'u-1', message: { role: 'user', content: 'typed in another terminal' } }) + row({ type: 'assistant', uuid: 'a-1', parentUuid: 'u-1', message: { id: 'msg_old', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'fine' }], usage: { input_tokens: 1, output_tokens: 1 } } })); C[name] = { name, sid, key: `claude:${sid}` }; }
  // the account of some of them goes, and then the press
  const gone = await api('DELETE', `/api/accounts/${id.gone}`), press = await api('POST', '/api/accounts/default', { id: KEY, backend: 'claude' }), list = (await api('GET', '/api/accounts')) || {}; ok(!!gone && gone.success === true && !!press && press.success === true && list.defaultAccountId === KEY, 'an account is removed, and the person makes the key the default by the page\'s own route', { gone, press, now: list.defaultAccountId });
  const began = starts().length;

  await part('a new one', async () => {
    const r = await asks({ name: 'New' }); ok(r.on === 'the key' && r.start.on.model === 'deepseek-chat' && !r.start.signIn, 'a NEW conversation starts on the key, on the key\'s own model, with no subscription\'s sign-in beside it', r); if (r.start) { C.New = { name: 'New', sid: r.start.sid, webui: r.webui }; await ends(C.New); }
  });
  const fromHere = starts().length;
  await part('one that runs', async () => {
    const a = await says(C.Runs, 'The tide turns'), m = await asAgent(C.Known, 'vibespace-msg', ['send', 'Runs', 'Another one asks about the tide', '--wake']), b = await until(() => turns().find((t) => t.sid === C.Runs.sid && t.said.includes('Another one asks')), 60000);
    ok(!!a && !!b && a.pid === C.Runs.first.start.pid && b.pid === a.pid && a.signIn && b.signIn && onOf(a) === 'two' && onOf(b) === 'two' && startsOf(C.Runs).length === 1, 'one that runs is written to by its person and by another conversation: the same program, on the account it has', { a, b, m, starts: told(startsOf(C.Runs)) });
  });
  await part('one that ended', async () => {
    for (const k of ['Known', 'Own', 'Lost', 'Solo', 'Picked']) await ends(C[k]);
    const known = await resumed(C.Known), own = await resumed(C.Own); ok(known.on === 'one' && own.on === 'own', 'one that ended and whose account is known is resumed on that one; one that ran on this computer\'s own sign-in, on that', { known, own });
    const fork = await asks({ resume: true, resumeId: C.Known.sid, fork: true, name: 'Beside Known' }); ok(fork.on === 'one' && fork.start.fork === true, 'its fork runs on the account of what it is a fork of', fork);
    const picked = await resumed(C.Picked); ok(picked.word === 'error' && !picked.start, 'one whose account the person had picked for it, and that was removed, is refused too, and nothing started', picked);
    const lost = await resumed(C.Lost), unknown = await resumed(C.Unknown), forks = [await asks({ resume: true, resumeId: C.Lost.sid, fork: true, name: 'Beside Lost' }), await asks({ resume: true, resumeId: C.Unknown.sid, fork: true, name: 'Beside Unknown' })];
    ok([lost, unknown, ...forks].every((r) => r.word === 'error' && r.code === 'default_by_use' && !r.start && /By use/.test(r.said)), 'one whose account was removed, one that no record knows, and a fork of each: refused by name, and nothing started', { lost, unknown, forks });
  });
  await part('a pool', async () => {
    const spent = await asks({ name: 'On the spent pool', accountId: id.spent }), empty = await asks({ name: 'On the empty pool', accountId: id.empty }), solo = await resumed(C.Solo);
    ok((spent.word !== 'created' && !spent.start) || /^full[AB]$/.test(spent.on), 'a new one on a pool whose accounts are all at their limit: on one of them, or not at all', spent); ok(empty.word === 'error' && !empty.start && solo.word === 'error' && !solo.start, 'on a pool that is empty nothing starts, nor does one come back whose pool lost its last account', { empty, solo });
    const before = starts().length, wall = await says(C.Worn, 'WALL-TASK'); await sleep(9000); const moved = starts().slice(before); ok(!!wall && !moved.some((s) => onOf(s) === 'the key') && (await until(() => runs(C.Worn), 5000) || {}).accountId === id.wornPool, 'one that runs on a pool and is told of the limit of the one account in it stays on that pool', { wall: wall && onOf(wall), moved: told(moved), row: ((r) => r && { accountId: r.accountId, accountName: r.accountName })(await runs(C.Worn)) });
  });
  await part('a team', async () => {
    const before = starts().length, no = await asAgent(C.Lead, 'vibespace-team', ['open', 'Nobody', '--for', 'Looks after the crane']); ok(no.code !== 0 && /account_not_allowed/.test(no.text) && /bills by use/.test(no.text) && starts().length === before, 'a team that may use subscriptions alone: its lead opens nobody while the default is the key, and hears why', no);
    const halt = await asAgent(C.Lead, 'vibespace-team', ['stop', 'Pilot', '--force']); await until(async () => !(await runs(C.Pilot)), 20000); const back = await asAgent(C.Lead, 'vibespace-team', ['resume', 'Pilot']), again = await until(() => startsOf(C.Pilot, before)[0], 40000); ok(!!again && onOf(again) === 'one', 'its member is stopped and brought back: on the account it had', { halt, back, on: told(startsOf(C.Pilot, before)) });
    await until(() => runs(C.Pilot)); const held = await asAgent(C.Lead, 'vibespace-team', ['hold', 'Pilot', '--why', 'the tide', '--until', 'resume']), waits = await asAgent(C.Lead, 'vibespace-msg', ['send', 'Pilot', 'When the hold is over', '--wake']); await sleep(2500); const early = turns().some((t) => t.sid === C.Pilot.sid && t.said.includes('When the hold is over')), count = starts().length;
    const on = await asAgent(C.Lead, 'vibespace-team', ['resume', 'Pilot']), came = await until(() => turns().find((t) => t.sid === C.Pilot.sid && t.said.includes('When the hold is over')), 60000); ok(held.code === 0 && !early && !!came && onOf(came) === 'one' && came.signIn && startsOf(C.Pilot, count).every((s) => onOf(s) === 'one'), 'on hold it is not woken; the hold ends, and what waited is taken on the account it had', { held, waits, early, on, came });
  });
  ok(onKey(fromHere).length === 0, 'of all that existed nothing began on the key', told(starts().slice(fromHere)));

  console.log('  …behind a restart of the machine');
  await part('what is put in the way before it', async () => {
    await asAgent(C.Lead, 'vibespace-msg', ['send', 'Pilot', 'Before the night', '--wake']); await until(() => turns().find((t) => t.sid === C.Pilot.sid && t.said.includes('Before the night')), 60000);   // (the pace lets one wake in half a minute through to one conversation: the next one is kept by it)
    const at = new Date(Date.now() + 30e3).toISOString(), set = [];
    for (const k of ['Known by a job', 'Lost by a job']) set.push(await asAgent(C[k], 'vibespace-job', ['run', 'sleep 900', '--name', k.toLowerCase().replaceAll(' ', '-'), '--context', 'made up']));
    for (const k of ['Known by a reminder', 'Lost by a reminder']) set.push(await asAgent(C[k], 'vibespace-job', ['notify-cron', '--name', k.toLowerCase().replaceAll(' ', '-'), '--at', at, '--text', `A reminder for ${k}`]));
    set.push(await asAgent(C.Runs, 'vibespace-msg', ['group', 'create', 'Quay', 'Known by a message', 'Own by a message', 'Lost by a message', '--quiet']));   // (by its name an agent writes to one that runs; to one that does not, in a group that both are in)
    const [held, waits] = await putsOn('Behind the night'); set.push(held); ok(set.every((r) => r.code === 0) && /paced — sent in \d+ s/.test(waits.text), 'two jobs that run, two reminders, a group of four and a hold stand as the machine goes down, and the pace keeps a message for who is on hold', { set, waits });
    await sleep(600); ws.close(); await hub.stop({ graceMs: 0 }); await sleep(Math.max(0, Date.parse(at) - Date.now()) + 1500);
  });
  const down = starts().length; await boot('hub-again'); const open = await api('POST', '/api/vault/unlock', { password: PASSWORD });
  await part('the wakes', async () => {
    const same = (await api('GET', '/api/accounts') || {}).defaultAccountId === KEY, back = await resumed(C.Runs); ok(same && back.on === 'two', 'the key is the default still, and one that the restart ended is resumed on its account', { open, back });
    const sent = []; for (const k of ['Known by a message', 'Own by a message', 'Lost by a message']) sent.push(await asAgent(C.Runs, 'vibespace-msg', ['send', 'Quay', `A message for ${k}`, '--at', k]));   // (each is named: a wake that names one is owed to it)
    const woken = (k) => until(() => startsOf(C[k], down)[0], 100000), known = {}; for (const k of ['Known by a message', 'Known by a job', 'Known by a reminder', 'Own by a message']) known[k] = onOf(await woken(k));
    ok(known['Known by a message'] === 'one' && known['Known by a job'] === 'one' && known['Known by a reminder'] === 'one', 'another conversation\'s message, a job\'s end and a reminder wake those whose account is known, on that account', { known, sent });
    ok(known['Own by a message'] === 'own', 'one that ran on this computer\'s own sign-in is woken on that one, and not on the key', { known });
    const lost = ['Lost by a message', 'Lost by a job', 'Lost by a reminder'], items = {}; for (const k of lost) items[k] = (await until(async () => { const l = await asked(C[k]); return l.length ? l : null; }, 60000) || []).map((i) => String(i.text || '').slice(0, 200));
    ok(lost.every((k) => items[k].length === 1 && startsOf(C[k], down).length === 0), 'those whose account was removed are woken by none of the three: nothing starts, and For you asks once what each runs on', { items, starts: lost.map((k) => told(startsOf(C[k], down))) });
  });
  await part('a hold that outlived the machine', () => letsGo('Behind the night', 'the pace kept the message still as the machine went down'));
  ok(onKey(down).length === 0, 'behind the restart too nothing that existed began on the key', told(starts().slice(down)));
  await part('a new one again', async () => { const r = await asks({ name: 'New again' }); ok(r.on === 'the key' && r.start.on.model === 'deepseek-chat', '…and a new one still starts there', r); });

  console.log('② a pool is taken apart, and an account removed, under what runs on them');
  /** the sign-in file that it was given at its start, read from outside and not by its own word */
  const reads = (c) => { try { return !!JSON.parse(fs.readFileSync(path.join(c.first.start.on.dir, '.credentials.json'), 'utf8')).claudeAiOauth; } catch { return false; } };
  /** a chat and a terminal on one account; `go` is the press; then the file, the next turn and, behind a stop, the Resume of each */
  const under = async (tag, on, go) => {
    const two = [await begins(`Chat ${tag}`, id[on]), await begins(`Terminal ${tag}`, id[on], { mode: 'terminal' })], was = two.map((c) => onOf(c.first.start)), had = two.every(reads), press = await go(), out = [];
    for (const c of two) { const file = reads(c), t = await says(c, `And now, ${tag}`); out.push({ file, answered: !!t, same: !!t && t.pid === c.first.start.pid, signIn: !!t && t.signIn, on: t && onOf(t) }); } return { two, was, had, press, out };
  };
  const behind = async (two) => { const out = []; for (const c of two) { await ends(c); const r = await resumed(c); out.push({ word: r.word, code: r.code || null, on: r.on, said: r.said }); if (r.start) await ends(c); } return out; };
  await part('a pool taken apart', async () => {
    const v = await under('of the pool', 'apart', () => api('DELETE', `/api/accounts/${id.apart}`)); ok(v.had && v.was.every((x) => x === 'mate' || x === 'spare') && !!v.press && v.press.success === true && v.out.every((x, i) => x.file && x.answered && x.same && x.signIn && x.on === v.was[i]), 'a chat and a terminal run on a pool, and it is taken apart: the sign-in file each was given can still be read, and the same program answers the next turn by it', { was: v.was, press: v.press, out: v.out });
    const r = await behind(v.two); ok(r.every((x) => x.on !== 'the key' && (x.word === 'error' ? x.code === 'default_by_use' : x.on === 'mate' || x.on === 'spare')), 'stopped and resumed, each goes on on an account that it had, or is asked; never on the key', r);
  });
  await part('an account of a pool', async () => {
    const v = await under('of a pair', 'pair', () => api('DELETE', `/api/accounts/${id.listed}`)); ok(v.had && !!v.press && v.press.success === true && v.out.every((x) => x.file && x.answered && x.same && x.signIn && /^(listed|spare)$/.test(x.on)), 'the account under them is removed out of a pool of two: each reads a sign-in still, by the same path, and answers', { was: v.was, press: v.press, out: v.out });
    const r = await behind(v.two); ok(r.every((x) => x.on !== 'the key' && (x.word === 'error' || x.on === 'spare')), 'stopped and resumed, each goes on on the pool\'s other account, or is asked; never on the key', r);
  });
  await part('an account that is used directly', async () => {
    const v = await under('by itself', 'direct', () => api('DELETE', `/api/accounts/${id.direct}`)); console.log(`    (what each finds of its sign-in behind that press: ${J(v.out)})`); ok(v.had && !!v.press && v.press.success === true && v.out.every((x) => x.answered && x.same) && v.two.every((c) => startsOf(c).length === 1), 'the account that they name is removed: the same program goes on, and none of them is moved anywhere', { was: v.was, press: v.press, out: v.out });
    const r = await behind(v.two); ok(r.every((x) => x.word === 'error' && x.on === null), 'stopped and resumed, each is asked, and nothing starts', r);
  });

  /** ① ONCE MORE. `rows`: what each began on; then `press`. `stays`: who goes on on what; `lost`: whose sign-in is gone, asked by `words`. Each of them stands in the walk for itself, `… by a message` and (`lost`) `… by a reminder`: woken behind a restart of the machine */
  const onceMore = async (tag, { rows, press, fresh, stays, lost, words, hold = false }) => {
    for (const [on, names] of rows) await begun(on, names); const pressed = await press(), from = starts().length, now = await asks({ name: `New, ${tag}` });
    ok(pressed.every((x) => x && x.success === true) && now.on === fresh, 'a NEW conversation starts on that key', { pressed, now }); if (now.start) await ends({ sid: now.start.sid, webui: now.webui }); const fromHere = starts().length;
    for (const k of [...Object.keys(stays), lost]) await ends(C[k]); const goes = {}; for (const k of Object.keys(stays)) goes[k] = (await resumed(C[k])).on; const no = [await resumed(C[lost]), await asks({ resume: true, resumeId: C[lost].sid, fork: true, name: `Beside ${lost}` })];
    ok(J(goes) === J(stays) && no.every((r) => r.word === 'error' && r.code === 'default_by_use' && !r.start), 'resumed, each goes on on what it had; the one that has nothing left, and its fork, is refused by name, and nothing started', { goes, no });
    let holds = []; if (hold) { await resumed(C.Lead); holds = await putsOn('Behind another night'); await sleep(40e3); }   // (longer than the pace keeps a message: this one has asked, and waits for the hold)
    const at = Date.now() + 30e3, byMessage = [...Object.keys(stays), lost].map((k) => `${k} by a message`), reminded = `${lost} by a reminder`, room = `Quay ${tag}`;
    const set = [await asAgent(C[reminded], 'vibespace-job', ['notify-cron', '--name', `remind-${tag}`, '--at', new Date(at).toISOString(), '--text', `A reminder for ${reminded}`]), await asAgent(C.Runs, 'vibespace-msg', ['group', 'create', room, ...byMessage, '--quiet'])];
    await sleep(600); ws.close(); await hub.stop({ graceMs: 0 }); await sleep(Math.max(0, at - Date.now()) + 1500); const down = starts().length; await boot(`hub-${tag}`); await api('POST', '/api/vault/unlock', { password: PASSWORD }); const back = await resumed(C.Runs);
    for (const k of byMessage) set.push(await asAgent(C.Runs, 'vibespace-msg', ['send', room, `A message for ${k}`, '--at', k])); const woken = {}; for (const k of Object.keys(stays)) woken[k] = onOf(await until(() => startsOf(C[`${k} by a message`], down)[0], 100000));
    const items = {}; for (const k of [`${lost} by a message`, reminded]) items[k] = (await until(async () => { const l = await asked(C[k]); return l.length ? l : null; }, 60000) || []).map((i) => String(i.text || '').slice(0, 260));
    if (J(woken) !== J(stays)) console.log(`    (who did not come: ${Object.keys(stays).filter((k) => woken[k] !== stays[k]).join(', ')})\n${lines(Object.keys(stays).map((k) => C[`${k} by a message`].sid))}`);
    ok(set.every((r) => r.code === 0) && back.on === 'two' && J(woken) === J(stays), 'behind a restart another conversation\'s message wakes each on what it had', { woken, back: back.on, set: set.map((r) => r.text.slice(0, 400)) });
    if (hold) { ok(holds.every((r) => r.code === 0), 'its lead had put a member on hold and written to it, forty seconds before the machine went down', holds.map((r) => r.text.slice(0, 400))); await letsGo('Behind another night', 'the message had asked, and waited for the hold, as the machine went down'); }
    ok(Object.values(items).every((l) => l.length === 1 && words.test(l[0])) && Object.keys(items).every((k) => startsOf(C[k], down).length === 0), '…and starts nobody that has nothing left, nor does a reminder: For you asks once what each runs on', items);
    ok(!starts().slice(fromHere).some((s) => /key$/.test(onOf(s))), 'of all that existed nothing began on a key', told(starts().slice(fromHere)));
  };
  let LISTED = null; const SIGNED = ['.claude/.credentials.json', '.claude.json'].map((f) => path.join(fakeHome, f)), kept = SIGNED.map((f) => fs.readFileSync(f));
  console.log('① once more: the default is an API key of the list');
  await part('a key of the list', () => onceMore('listed', { rows: [[id.late, ['Late', 'Late by a message', 'Late by a reminder']], [null, ['Mine', 'Mine by a message']], [id.one, ['Still', 'Still by a message']]], fresh: 'the listed key', stays: { Mine: 'own', Still: 'one' }, lost: 'Late', hold: true, words: /was removed, and your default, “Listed key”, is paid by use/,
    press: async () => { const key = await api('POST', '/api/accounts', { name: 'Listed key', key: ['sk', 'ant', made('of', 'the', 'list', 'aaaaaaaa')].join('-') }); LISTED = ((key || {}).account || {}).id || null; return [key, await api('DELETE', `/api/accounts/${id.late}`), await api('POST', '/api/accounts/default', { id: LISTED, backend: 'claude' })]; } }));
  console.log('① once more: this computer\'s own sign-in is gone');
  await part('the own sign-in is gone', () => onceMore('left', { rows: [[null, ['Left', 'Left by a message', 'Left by a reminder']], [id.one, ['Stays', 'Stays by a message']]], fresh: 'the key', stays: { Stays: 'one' }, lost: 'Left', words: /own sign-in, which is gone, and your default, “By use”, is paid by use/,
    press: async () => { const r = await api('POST', '/api/accounts/default', { id: KEY, backend: 'claude' }); fs.rmSync(SIGNED[0]); fs.writeFileSync(SIGNED[1], J({ hasCompletedOnboarding: true }), { mode: 0o600 }); return [r]; } }));
  SIGNED.forEach((f, i) => fs.writeFileSync(f, kept[i], { mode: 0o600 })); await api('POST', '/api/accounts/default', { id: KEY, backend: 'claude' });

  console.log('③ the hub is taken back');
  const F = { accounts: 'src/accounts.js', keys: 'src/server/provider-store.js', create: 'src/ws-create.js', wake: 'src/server/mounts-plugins-wiring.js' };
  /** the tree with these lines changed, and every other one of the four as it is published: [file, from, to, why] */
  const lay = (rows) => { for (const f of Object.values(F)) fs.copyFileSync(path.join(repo, f), path.join(wt, f)); for (const [f, from, to, why] of rows) fs.writeFileSync(path.join(wt, f), anchored(fs.readFileSync(path.join(wt, f), 'utf8'), from, to, why)); };
  const again = async (log, rows) => { ws.close(); await hub.stop({ hubOnly: true }); lay(rows); await boot(log); return api('POST', '/api/vault/unlock', { password: PASSWORD }); };
  const ASKS_NOBODY = [[F.create, 'if (paid && !(byUse && data.hostId) && data.resumeId && !data.keeperSid && !formPays) {', 'if (false) {', 'a create that asks nobody'], [F.wake, 'C.paidByUse(on, accounts) ? { on: null, byUse: C.paidName(on, accounts) } : ', '', 'a wake that takes the default whatever it is']];
  const OLDER = [...ASKS_NOBODY, [F.accounts, 'const x = list.defaultsByUse;', 'const x = null;', 'a store that knows no default paid by use'], [F.keys, 'produce: () => JSON.stringify({ v: 1, providers: records })', 'produce: () => JSON.stringify({ v: 1, providers: records.map(({ note, programs, ...r }) => r) })', 'a store that knows neither note nor list'], [F.keys, 'if (now1 !== saidAt && !saidHeld)', 'if (false)', '…nor the file beside it']];
  const keyNow = async () => ((((await api('POST', '/api/providers/list', {})) || {}).providers || []).find((p) => p.id === KEY) || {}), dflt = async () => ((await api('GET', '/api/accounts')) || {}).defaultAccountId || null;
  await part('the older hub', async () => {
    const said = await api('PATCH', `/api/providers/${KEY}`, { note: 'For the drafts alone', programs: ['claude'] }), open = await again('hub-older', OLDER), its = await dflt(), from = starts().length, fresh = await asks({ name: 'New on the older hub' }), unknown = await resumed(C['Unknown to the older hub']);
    ok(!!said && said.ok === true && its === null && fresh.on === 'own' && unknown.on === 'own' && onKey(from).length === 0, 'under a hub that knows no such default a new conversation, and one of which nobody can say who paid, start on the computer\'s own sign-in, and nothing on the key', { said: said && said.ok, open, its, fresh, unknown });
    const renamed = await api('PATCH', `/api/providers/${KEY}`, { label: 'Renamed there' }); await sleep(1500); const file = JSON.parse(fs.readFileSync(path.join(DATA, 'providers.json'), 'utf8')).providers.find((p) => p.id === KEY); ok(!!renamed && renamed.ok === true && !!file && file.label === 'Renamed there' && !('note' in file) && !('programs' in file), '…and it writes the key\'s record anew, without what it does not know', { renamed: renamed && renamed.ok, fields: file && Object.keys(file) });
  });
  await part('this hub again', async () => {
    await again('hub-back', []); const its = await dflt(), k = await keyNow(), fresh = await asks({ name: 'New behind it all' }); ok(its === KEY && k.label === 'Renamed there' && k.note === 'For the drafts alone' && J(k.programs) === J(['claude']) && fresh.on === 'the key', 'under this hub again the key is the default still, by its new name, with its note and its list of agents, and a new conversation starts on it', { its, key: { label: k.label, note: k.note, programs: k.programs }, fresh });
  });

  console.log('RED');
  const TAKES_LINKS = [F.accounts, 'const live = new Set(running.map(String)), dir = this.poolLinksDir(id);', 'const live = new Set(), dir = this.poolLinksDir(id);', 'the links go with the pool'], OLD_FIELD = [F.accounts, 'if (isThirdParty(id)) { delete list[f]; list.defaultsByUse = ', 'if (false) { delete list[f]; list.defaultsByUse = ', 'the key in the field that an older hub reads'];
  const beforeRed = starts().length; await again('hub-red', [...ASKS_NOBODY, TAKES_LINKS, OLD_FIELD]);
  await part('the red of ①', async () => {
    const lost = await resumed(C.Lost), fork = await asks({ resume: true, resumeId: C.Unknown.sid, fork: true, name: 'Beside Unknown, red' }); ok(lost.on === 'the key' && fork.on === 'the key', '① RED (the create asks nobody): one whose account was removed is resumed on the key, and the fork of one that nobody knows starts there', { lost, fork });
    await until(() => runs(C.Runs), 30000); const sent = await asAgent(C.Runs, 'vibespace-msg', ['send', 'Quay', 'Once more', '--at', 'Lost by a message']), woken = await until(() => startsOf(C['Lost by a message'], beforeRed)[0], 120000); ok(onOf(woken) === 'the key', '① RED (the wake takes the default whatever it is): another conversation\'s message puts it on the key, and nobody pressed', { sent, woken });
  });
  await part('the red of ②', async () => { const v = await under('of the red pool', 'apartRed', () => api('DELETE', `/api/accounts/${id.apartRed}`)); ok(v.had && v.out.every((x) => !x.file && !x.signIn), '② RED (the links go with the pool): the chat and the terminal find no sign-in any more in the middle of their work', { was: v.was, out: v.out }); });
  await part('the red of ③', async () => {
    const press = await api('POST', '/api/accounts/default', { id: KEY, backend: 'claude' }); await sleep(1500); await again('hub-older-red', OLDER); const fresh = await asks({ name: 'New on the older hub, red' }), unknown = await resumed(C['Unknown, red']);
    ok(!!press && press.success === true && fresh.on === 'the key' && unknown.on === 'the key', '③ RED (the key in the field that the older hub reads): there a new conversation starts on the key, and so does one of which nobody can say who paid', { press, fresh, unknown });
  });
  await part('the red of ① once more', async () => {
    await again('hub-red-2', [[F.accounts, "return !!a && this._acctType(a) === 'api';", 'return false;', 'an API key of the list is no key paid by use'], [F.accounts, "(await creds.ownPays(there)) === 'none'", 'false', 'nobody asks whether the own sign-in is there']]);
    await api('POST', '/api/accounts/default', { id: LISTED, backend: 'claude' }); const late = await resumed(C.Late); ok(late.on === 'the listed key', '① RED (an API key of the list is nothing special): one whose account was removed is resumed on it', late);
    await api('POST', '/api/accounts/default', { id: KEY, backend: 'claude' }); SIGNED.forEach((f) => fs.rmSync(f)); const left = await resumed(C.Left); ok(left.word === 'created' && left.on === 'own' && !left.start.signIn, '① RED (nobody asks whether the sign-in is there): it starts on one that is gone', left); SIGNED.forEach((f, i) => fs.writeFileSync(f, kept[i], { mode: 0o600 }));
  });
} catch (e) { ok(false, 'the walk goes to its end', `${(e && e.stack) || e}\n${hub ? hub.log().slice(-2500) : ''}`); }
console.log(`  (every start, in its order: ${told(starts()).join(' · ')})`);
{ const away = fs.readFileSync(AWAY, 'utf8').split('\n').filter(Boolean); console.log(`  (${away.length ? `kept on this computer: ${[...new Set(away)].join(', ')}` : 'the hub asked nobody outside this computer'})`); }
try { ws.close(); } catch { }
if (hub) { const l = hub.log().split('\n').filter((x) => /\[(?:deliver|delivery-wake|spend|jobs|pool|session|team)\]/.test(x)); console.log(`  (the last hub's own lines, ${Math.min(40, l.length)} of ${l.length})\n${l.slice(-40).map((x) => '      ' + x.slice(0, 260)).join('\n')}`); await hub.stop(); }
{ // the real folder of conversations, by its names alone
  const added = (() => { try { return fs.readdirSync(REAL_PROJECTS); } catch { return []; } })().filter((x) => !realBefore.has(x)).map((name) => ({ name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, name)).mtimeMs; } catch { return Date.now(); } })() })), lit = fixtureLitter(added);
  ok(lit.offenders.length === 0, 'the real folder of conversations gained nothing of this suite', lit.offenders.slice(0, 3));
}
report();
