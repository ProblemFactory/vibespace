#!/usr/bin/env node
// RESUME ACCOUNT VERDICT (lane resume-account-door, owner 2026-10-15 「无法 resume 一个对话」) — FAST: no network, no CLI.
// A stopped conversation pinned to an account that cannot serve used to fail at the create (resolveForSpawn threw
// "subscription not logged in: <name>") into a red toast over an unchanged Resume bar. The Resume press now asks the
// PURE verdict (src/resume-account.js) first; a refusal is said in the bar with two doors.
//   ① the verdict table — every `why` from a fixture shaped like the real data: a REAL AccountManager in a scratch data
//     dir (sub-<12hex> ids minted at runtime), its list() rows, and the `logins` map built the way the usage route
//     builds it (login-state accountLoginState) — wiped / never-logged-in / expired / oat-expired / missing / remote /
//     pool-no-target / ok, with the instant each one stopped serving
//   ② the doors: relogin first, then switch — the pool first when one can serve, then the default, then the rest;
//     no pool off this machine; never the pinned account itself
//   ③ the verdict agrees with the create: every local refusal is a resolveForSpawn throw (bar `expired`, which the
//     create lets through to fail at the CLI's first refresh), every ok row spawns
//   ③b …and on another machine (row B-a69b): the create's own lines about the account and the page's question run side by side over the
//     real store — by ssh and paired, logins shipped or not, each account picked and as the default; nothing picked and the default not used
//     there ⇒ the bar asks once, every way on named by the login it starts on (主开发 r16701), and the pick is kept with the conversation
//     WHAT ITS 768 CASES ARE: 4 ways to a machine × 8 states of its own login and of the account's folder there × 12 accounts × picked / the default, each a RESUME. The start's own lines that run: the account ladder's
//     answer (AccountManager resolveForSpawn), then src/ws-create.js from «if (data.hostId && spawnAccount && (spawnAccount.pooled» to «THE LOGIN NAMED IS THE LOGIN USED», and that compare. HELD FIXED: one Linux machine that answers, whose
//     ChatGPT login is not known; the store as it stands; no run of the conversation still there (test-held-login-runs ⑫). NOT RUN: what comes after — the ship itself, the road's own guard (9: driven apart), the program; where a start
//     is «sent», «held there» or «refused» past those lines is read from the spawn row by `startOf`, by hand
//     (1b) THE LOGIN NEW SESSION NAMED IS THE ONE USED (r16770): the compare, over a machine whose login changed, or that does not answer; (10) the ended terminal's own Resume and its wiring, the page's real ask of a machine;
//     (10d) a run of the conversation that still stands there: the two ways, each as the create it sends, and who asks for an end; (11) the bars and the ended overlay drawn over a small DOM
//   ④ the sentences in three languages (en / zh / ja): the account named, the date said, no placeholder left
//   ⑤ RED control = the old path: no verdict ⇒ every refusing row goes straight to the create ⇒ the toast shape
//     (`Account error: <message>`, no door); the last-resort toast now names both doors; the press census (chat-view
//     asks before it resumes) with a planted copy that does not ask
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RA = require(path.join(REPO, 'src/resume-account.js'));
const { accountLoginState } = require(path.join(REPO, 'src/login-state.js'));
const AccountManager = require(path.join(REPO, 'src/accounts.js'));
const AM = AccountManager.AccountManager || AccountManager;
const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
const JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (extra !== undefined ? '\n    ' + JSON.stringify(extra).slice(0, 900) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const J = JSON.stringify;

// ── fixtures: the shape of the real data ──
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-resume-acct-'));
const accounts = new AM({ dataDir: tmp, onChange: () => {} });
const NOW = Date.now(), DAY = 86400e3;
const creds = (id, o) => fs.writeFileSync(accounts.subCredsPath(id), JSON.stringify({ claudeAiOauth: o }));
const live = (id) => creds(id, { accessToken: 'at-' + id, refreshToken: 'rt-' + id, expiresAt: NOW + 3600e3, refreshTokenExpiresAt: NOW + 20 * DAY, scopes: ['user:inference'] });
const sub = (name) => accounts.createSubscription({ name }).id;
const OAT = 'sk-ant-oat01-' + 'q'.repeat(48);
// Account B — logged in, then WIPED three days ago: the CLI's wiped shape (tokens blanked, deadline + scopes kept)
const B = sub('Account B');
creds(B, { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: NOW + 17 * DAY, scopes: ['user:inference'] });
const WIPED_AT = Math.round((NOW - 3 * DAY) / 1000) * 1000;
fs.utimesSync(accounts.subCredsPath(B), new Date(WIPED_AT), new Date(WIPED_AT));
const N = sub('Account N');                        // never signed in: an empty dir
const E = sub('Account E');                        // the login's refresh deadline passed two days ago (tokens still there)
const E_AT = NOW - 2 * DAY;
creds(E, { accessToken: 'at-e', refreshToken: 'rt-e', expiresAt: E_AT - 3600e3, refreshTokenExpiresAt: E_AT, scopes: ['user:inference'] });
const T = sub('Account T');                        // no login; its long-lived token ended (minted 400 days ago, lives 365)
accounts.setOat(T, OAT);
accounts.get(T).oatMintedAt = NOW - 400 * DAY;
const O = sub('Account O');                        // no login, a LIVE long-lived token: the token is the spawn
accounts.setOat(O, OAT);
const C = sub('Account C'); live(C);               // healthy
const D = sub('Account D'); live(D);               // healthy until its pool's last member goes
const K = accounts.add({ name: 'Account K', key: 'sk-ant-api03-' + 'z'.repeat(80) }).id; // an API key
const P = accounts.createPool({ name: 'Pool P', members: [C] }).id;   // serves through C
const Z = accounts.createPool({ name: 'Pool Z', members: [] }).id;    // nobody is in it yet (row B-6631)
const Q = accounts.createPool({ name: 'Pool Q', members: [D] }).id;   // …then D is wiped: no member can serve
creds(D, { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: NOW + 9 * DAY, scopes: ['user:inference'] });
const GONE = 'sub-' + 'f0e1d2c3b4a5';                                 // a removed account's id
accounts.setDefault(K);

// B-360d: THE ONE SEAM — this suite wrote the sign-in files itself: each folder asked again, then the settled wait (the list
// answers from the facts read off the loop)
for (const a of accounts.list().accounts) accounts.displayRefresh(a.id);
await accounts.displaySettled();
const list = () => accounts.list();
// the usage route's `logins` map, built the way usage-routes builds it (src/login-state.js, account level — B-360d: over the
// KEPT facts' reader; a folder not read has no entry)
const loginsOf = (rows) => Object.fromEntries(rows.filter((a) => a.type === 'subscription' && (a.backend || 'claude') === 'claude' && accounts.displayReaderOf(a.id))
  .map((a) => { const st = accountLoginState(accounts.subCredsPath(a.id), { backend: 'claude', oatMintedAt: a.oat ? (a.oatMintedAt || null) : null, rd: accounts.displayReaderOf(a.id) }); return [a.id, { state: st.state, usable: st.usable, since: st.since || null }]; }));
const L = list();
const NOTFOR = { id: 'pv-0a1b2c3d4e5f', name: 'Router', type: 'provider', backend: 'claude', notFor: true };   // a third party's key that this agent may not use (row B-6631), as the page hands it beside its list
const BYUSE = { id: 'pv-1a2b3c4d5e6f', name: 'Router', type: 'provider', backend: 'claude', loggedIn: true };   // …and one that it may
const LOGINS = loginsOf(L.accounts);
const nameOf = (id) => L.accounts.find((a) => a.id === id)?.name;
const verdict = (account, { host = null, hostVerdicts = null, ran = null, poolAvailable, defaultAccountId = L.defaultAccountId, machineLogin = { loggedIn: true }, fn = RA.resumeAccountVerdict } = {}) =>
  fn({ pinned: { account, backend: 'claude', host, ran }, accounts: [...L.accounts, NOTFOR, ...(defaultAccountId === BYUSE.id ? [BYUSE] : [])], loginStates: LOGINS, poolAvailable, defaults: { defaultAccountId, machineLogin, hostVerdicts } });

console.log('── ① the verdict table (a real AccountManager, its list() rows, the usage route\'s logins) ──');
ok('fixtures read as the real readers read them: B wiped (login-state) / logged-out (login-expiry), E expired, T\'s token ended, O\'s lives',
  LOGINS[B].state === 'wiped' && L.accounts.find((a) => a.id === B).loginState.state === 'logged-out'
  && L.accounts.find((a) => a.id === E).loginState.state === 'expired' && L.accounts.find((a) => a.id === T).oatDaysLeft < 0 && L.accounts.find((a) => a.id === O).oatDaysLeft >= 0,
  { B: LOGINS[B], Bls: L.accounts.find((a) => a.id === B).loginState, E: L.accounts.find((a) => a.id === E).loginState });
const HOST = 'host-' + '7c2e9a11';
const TABLE = [
  ['wiped (the incident)', B, {}, { why: 'wiped', name: 'Account B', since: WIPED_AT }],
  ['never logged in', N, {}, { why: 'never-logged-in', name: 'Account N', since: null }],
  ['expired', E, {}, { why: 'expired', name: 'Account E', since: E_AT }],
  ['oat expired', T, {}, { why: 'oat-expired', name: 'Account T' }],
  ['missing account', GONE, {}, { why: 'missing-account', name: null, since: null }],
  ['remote cannot ship (the host\'s verdict)', C, { host: HOST, hostVerdicts: { [C]: { usable: false, reason: 'ship-disabled' } } }, { why: 'remote-cannot-ship', name: 'Account C' }],
  ['remote: a pool never runs on a host', P, { host: HOST, hostVerdicts: {} }, { why: 'remote-cannot-ship', name: 'Pool P' }],
  ['pool with no member that can serve', Q, {}, { why: 'pool-no-target', name: 'Pool Q' }],
  ['a third party\'s key that this agent may not use (row B-6631)', NOTFOR.id, {}, { why: 'not-for-agent', name: 'Router', since: null }],
  ['a pool that nobody is in yet (row B-6631)', Z, {}, { why: 'pool-empty', name: 'Pool Z', since: null }],
  ['nothing picked, and the default is a third party\'s key, paid by use (row B-6631)', '', { defaultAccountId: BYUSE.id }, { why: 'default-by-use', name: 'Router', since: null }],
  ['remote, nothing picked: the default is not used there', '', { host: HOST, hostVerdicts: {}, defaultAccountId: P }, { why: 'default-not-there', name: 'Pool P' }],
  ['nothing picked, the account of its last run was removed (row B-a2bc)', '', { ran: { id: '', gone: true } }, { why: 'run-gone', name: null, since: null }],
];
for (const [label, id, o, want] of TABLE) {
  const v = verdict(id, o);
  ok(`${label}: ${want.why} · ${want.name ? '"' + want.name + '"' : '(no name: removed)'}${want.since !== undefined && want.since !== null ? ' · since ' + new Date(want.since).toISOString().slice(0, 10) : ''}`,
    !v.ok && v.why === want.why && (v.account?.name ?? null) === want.name && (want.since === undefined || v.since === want.since), v);
}
ok('oat expired: since = the token\'s own end (mint + 365 days)', verdictOf((() => { const v = verdict(T); return typeof v.since === 'number' && Math.abs(v.since - (NOW - 35 * DAY)) < DAY; })()), verdict(T));
const OKS = [['healthy subscription', C], ['API key', K], ['a live long-lived token, no login', O], ['a pool that can serve', P],
  ['the machine\'s own login', 'subscription'], ['the default account (pin empty → C)', '', { defaultAccountId: C }], ['a host whose verdict says usable', C, { host: HOST, hostVerdicts: { [C]: { usable: true, how: 'host-held' } } }],
  ['a host not answered yet: no claim', C, { host: HOST, hostVerdicts: null }]];
for (const [label, id, o] of OKS) { const v = verdict(id, o || {}); ok(`ok: ${label}`, v.ok === true, v); }
ok('a stale default id (the pin empty): refused as missing — the create throws unknown account too', verdictOf((() => { const v = verdict('', { defaultAccountId: GONE }); return !v.ok && v.why === 'missing-account' && v.viaDefault === true; })()), verdict('', { defaultAccountId: GONE }));
ok('the pin empty + a dead DEFAULT: refused, said as the default (viaDefault)', verdictOf((() => { const v = verdict('', { defaultAccountId: B }); return !v.ok && v.why === 'wiped' && v.viaDefault === true; })()));
ok('every why in the table is a declared why', gateOf(TABLE.every(([, , , w]) => RA.RESUME_ACCOUNT_WHYS.includes(w.why))) && new Set(TABLE.map((r) => r[3].why)).size === RA.RESUME_ACCOUNT_WHYS.length);

console.log('── ② the doors ──');
{
  const v = verdict(B);
  const [re, sw] = v.doors;
  ok('two doors, relogin first then switch', v.doors.length === 2 && re.kind === 'relogin' && re.accountId === B && re.via === 'login' && sw.kind === 'switch', v.doors);
  ok('switch.to: the pool first, then the accounts by the roster\'s order, the machine login, and the default last, for that is an API key, paid by use (row B-6631)',
    J(sw.to.map((c) => [c.kind, c.name])) === J([['pool', 'Pool P'], ['account', 'Account C'], ['account', 'Account O'], ['machine', null], ['default', 'Account K']]), sw.to);
  ok('never offered: the pinned account, a pool with no member (Q), a dead login (E, N, T, D)', !sw.to.some((c) => [B, Q, E, N, T, D].includes(c.id)));
  const nopool = verdict(B, { poolAvailable: false });
  ok('poolAvailable false ⇒ no pool offered', nopool.doors[1].to[0].name === 'Account C' && !nopool.doors[1].to.some((c) => c.kind === 'pool'), nopool.doors[1].to);
  const remote = verdict(C, { host: HOST, hostVerdicts: { [C]: { usable: false, reason: 'ship-disabled' }, [K]: { usable: true, how: 'ship' }, [O]: { usable: true, how: 'oat' } } });
  ok('a remote refusal: relogin opens Manage agents (via manage), no pool and no machine login offered there', remote.doors[0].via === 'manage' && J(remote.doors[1].to.map((c) => c.name)) === J(['Account O', 'Account K']), remote.doors);
  // an account whose sign-in never leaves this machine (an Antigravity one, its row's `hereOnly`): refused on another machine before that machine answers, and
  // the one door that works is offered — that machine's own login; «Open in Manage agents» (which could change nothing) is not
  const AGY = [{ id: 'agy-1', name: 'Work', type: 'subscription', backend: 'antigravity', loggedIn: true, hereOnly: true }, { id: 'agy-2', name: 'Home', type: 'subscription', backend: 'antigravity', loggedIn: true, hereOnly: true }];
  const agy = (account, host, rows = AGY, hostVerdicts = null, dflt = 'agy-1') => RA.resumeAccountVerdict({ pinned: { account, backend: 'antigravity', host }, accounts: rows, defaults: { defaultAccountId: dflt, hostVerdicts } });
  const away = [agy('agy-1', HOST), agy('agy-2', HOST)], THERE = { ok: false, why: 'default-not-there', account: { id: 'agy-1', name: 'Work' }, since: null, viaDefault: true, host: HOST, doors: [{ kind: 'switch', to: [{ id: 'subscription', name: null, kind: 'machine', login: null }] }] }, relRows = AGY.map(({ hereOnly, ...r }) => r);
  ok('an account that never leaves this machine: refused on another one with no answer of it yet; the machine\'s own login is the one door, no other account and no Manage agents — by default the same door, and the sentence of a default', J(agy('', HOST)) === J(THERE) && away.every((v, i) => !v.ok && v.why === 'remote-cannot-ship' && v.account.name === ['Work', 'Home'][i] && J(v.doors) === J([{ kind: 'switch', to: [{ id: 'subscription', name: null, kind: 'machine' }] }])) && agy('agy-1', null).ok === true && agy('subscription', HOST).ok === true, { away, byDefault: agy('', HOST) });
  ok('…its words: the machine named, no «no other account can run it»', verdictOf((() => { const w = RA.resumeAccountWords(away[0], { hostName: 'Box H' }); return w.sentence.includes('“Work” can’t run on Box H') && w.none === null && w.relogin === null && w.switchDoor === true; })()));
  ok('CONTROL: the rows without the field (the release\'s) — no claim before the machine answers, and its «ship-disabled» offers no door that works', agy('agy-1', HOST, relRows).unjudged === true && agy('agy-1', HOST, relRows, { 'agy-1': { usable: false, reason: 'ship-disabled' }, 'agy-2': { usable: false, reason: 'ship-disabled' } }).doors[1].to.length === 0);
  // a POOL of such accounts carries the field too: the same one door there; the bar's picker names that login as the machine's (its own line, lifted)
  const TEAM = [...AGY, { id: 'pool-a', name: 'Team', type: 'pooled', pooled: true, memberBound: true, backend: 'antigravity', loggedIn: true, hereOnly: true, memberOptions: [{ id: 'agy-1' }] }], teamAway = agy('pool-a', HOST, TEAM), teamRel = agy('pool-a', HOST, TEAM.map(({ hereOnly, ...r }) => r));
  ok('a pool of such accounts on another machine: that machine\'s own login is its one door; here it serves; CONTROL without the field: Manage agents, and two accounts that the create refuses there', !teamAway.ok && teamAway.account.name === 'Team' && J(teamAway.doors) === J([{ kind: 'switch', to: [{ id: 'subscription', name: null, kind: 'machine' }] }]) && agy('pool-a', null, TEAM).ok === true && teamRel.doors[0].via === 'manage' && J(teamRel.doors[1].to.map((c) => c.id)) === J(['agy-1', 'agy-2']), { teamAway, teamRel });
  const { billingRow } = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href), mcM = /\n  const machine = ([^;]+);/.exec(fs.readFileSync(path.join(REPO, 'src/lib/resume-account-bar.js'), 'utf8'));
  const named = (v, backend, line = mcM && mcM[1]) => (line ? RA.candidateLabel({ kind: 'machine' }, { machine: new Function('verdict', 'billingRow', 'backend', `return (${line});`)(v, billingRow, backend) }) : null);
  ok('…the picker\'s words for that login: «Google login (on the host)» on another machine, «Google login» here, a Claude one as before; RED the release\'s line: no machine named', J([named(away[0], 'antigravity'), named({}, 'antigravity'), named({ host: HOST }, 'claude'), named(away[0], 'antigravity', 'billingRow(backend).globalLogin')]) === J(['Google login (on the host)', 'Google login', 'Subscription', 'Google login']), mcM && mcM[1]);
  const gone = verdict(GONE);
  ok('missing account: no relogin door (nothing to log in), the switch door alone', gone.doors.length === 1 && gone.doors[0].kind === 'switch' && gone.doors[0].to.length > 0, gone.doors);
  ok('a pool refusal: relogin opens Manage agents on the pool (via manage)', verdict(Q).doors[0].via === 'manage');
  const lonely = RA.resumeAccountVerdict({ pinned: { account: B }, accounts: L.accounts.filter((a) => a.id === B), loginStates: LOGINS, defaults: {} });
  ok('nothing else can serve: the switch door is empty and the words say so', lonely.doors[1].to.length === 0 && verdictOf(/No other account/.test(RA.resumeAccountWords(lonely).none || '')), lonely);
}

console.log('── ③ the verdict agrees with the create (resolveForSpawn) ──');
const spawn = (id) => { try { accounts.resolveForSpawn(id); return { threw: null }; } catch (e) { return { threw: e.message }; } };
for (const [label, id] of [['wiped', B], ['never logged in', N], ['oat expired', T], ['missing', GONE]]) {
  const s = spawn(id);
  ok(`refused ${label} ⇒ the create would throw too ("${(s.threw || '').slice(0, 60)}")`, !!s.threw, s);
}
ok('the incident\'s exact sentence: subscription not logged in: Account B', spawn(B).threw === 'subscription not logged in: Account B', spawn(B));
{ const was = accounts._state.defaultAccountId; accounts._state.defaultAccountId = GONE; const st = spawn(''); accounts._state.defaultAccountId = was; ok('a stale default id ⇒ the create throws too (unknown account)', verdictOf(/unknown account/.test(st.threw || '')), st); }
ok('expired: the create lets it through (it parses loggedIn) — the verdict refuses it before the CLI\'s first refresh fails', spawn(E).threw === null && !verdict(E).ok);
for (const [label, id] of [['healthy', C], ['API key', K], ['live oat', O], ['pool', P]]) ok(`ok ${label} ⇒ the create spawns`, spawn(id).threw === null && verdictOf(verdict(id).ok), spawn(id));

console.log('── ③b on ANOTHER machine: the page\'s verdict and the create\'s own lines, over the same accounts ──');
{
  // the create's lines about the account (src/ws-create.js, from the pool to the look at the machine's own sign-in) and the page's question
  // (session-lifecycle `_resumeAccountVerdict`), both run as they stand, over the real store: a machine by ssh and a paired one, «Ship
  // subscription logins to remote hosts» on and off. Row B-a69b: with nothing picked the page judged the default as if it had been picked
  const textOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const cut = (src, a, b, what) => { const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i); if (i < 0 || j < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`the product's own text is not found once: ${what}`); return src.slice(i, j); };
  const WSC = textOf('src/ws-create.js'), LOOK = cut(WSC, '            if (data.hostId && spawnAccount && (spawnAccount.pooled ||', '\n          }\n          // THE LOGIN NAMED IS THE LOGIN USED', 'the create\'s look at the account');
  const NAMED = cut(WSC, '          const named = data.hostId && ', '\n          if (!data.heldSid && harness', 'the word of the page about a login'), COMPARE = cut(WSC, '          if (named) {\n', "\n\n          // A SUBSCRIPTION PICK SETS THE MACHINE'S KEY HELPER ASIDE", 'the login named, compared with the one that is there');
  const LIFE = textOf('src/lib/session-lifecycle.js'), ASK = cut(LIFE, "  _resumeAccountVerdict({ backend = 'claude', backendSessionId, hostId, account, ran = null } = {}) {", '\n  },\n  /** WHO PAYS A FORK', 'the page\'s question');
  const SENDS = cut(LIFE, '  _hostSends(hostId) {', '\n  },\n  /** WHOSE ACCOUNT AN ENDED CONVERSATION', 'may a login be sent there'), CHECK = cut(LIFE, '  async resumeAccountCheck(ids = {}) {', '\n  },\n  /** THE TWO WAYS ON WHERE', 'the press\'s question on fresh facts');
  const PAYS = cut(LIFE, '  async _resumePays(', "\n  },\n  /** The Resume press's question", 'whose account it goes on, asked of the hub');
  const WHOSE = cut(LIFE, '  _hostOwnLogin(hostId, backend) {', '\n  },\n  /** …ASKED ANEW', 'whose that machine\'s own login is'), ANEW = cut(LIFE, '  async _askHostLogin(hostId, ms = 3000) {', '\n  },\n  /** MAY A LOGIN BE SENT TO THAT MACHINE', 'that machine asked anew');
  const methods = (...texts) => new Function(`return { ${texts.map((x) => x + '\n}').join(',\n')} };`)();
  const KEEP = cut(LIFE, '  _persistAccountOnCreate(key, acctVal) {', '\n  },\n', 'where a pick is kept');
  const { spawnFor } = require(path.join(REPO, 'src/spawn/index.js')), { heldLoginCard, pairedLoginCard, defaultThereCard, loginThereCard } = require(path.join(REPO, 'src/spawn/line.js'));
  const AMETA = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href), WHY = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href), { wayBackOn } = await import(pathToFileURL(path.join(REPO, 'src/lib/resume-pacer.js')).href);
  process.env.CODEX_HOME = path.join(tmp, 'shared-codex');   // a ChatGPT account's folder links the shared one: never this machine's own
  const F = sub('Account F'); live(F); accounts.setEmail(F, 'f@example.invalid');   // healthy, its address known: a folder there can be judged
  const X = accounts.createCodexSubscription({ name: 'GPT X' }).id; fs.writeFileSync(path.join(accounts.codexSubDir(X), 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-x' } }));
  const R = accounts.createPool({ name: 'GPT pool', backend: 'codex', members: [X] }).id;
  for (const a of accounts.list().accounts) accounts.displayRefresh(a.id);
  await accounts.displaySettled();
  const rowsNow = accounts.list(), logins = loginsOf(rowsNow.accounts), FIELD = { claude: 'defaultAccountId', codex: 'defaultCodexAccountId' };
  const factsOf = (o) => ({ platform: 'linux', subscription: { email: o.own || 'machine@example.invalid', loggedIn: !o.out && !o.key }, cliKey: { present: !!o.key }, codex: { email: o.gpt || '' }, keyHelper: !!o.helper, hostSubs: Object.keys(o.held || {}), hostSubEmails: o.held || {}, hostId: HOST, transport: o.paired ? 'dial' : 'ssh' });
  /** where the start goes: 'key' · 'sent' · 'held there' · 'own login' (that machine's) · 'own login = it' · 'refused'. A login with no road to
   *  that machine is refused by the ladder itself (both, by name); one that would be SENT into a folder holding another's sign-in, by the ship's look */
  // `told` = what the page named before the press: by itself New Session's own word (its rule, over the same facts), or a word given, or none
  const KEY_OF = { claude: 'subscription', codex: 'codex' }, last = { said: null, asked: 0 };
  const pageNames = (id, o, be) => { const login = RA.machineLoginOf(factsOf(o), KEY_OF[be]), d = RA.defaultOnHost(rowsNow.accounts.find((a) => a.id === id), { verdict: verdictsOn(o)[id] || null, logins, ships: !!o.ships, paired: !!o.paired, login }); return d.on === 'machine' || d.there ? RA.machineLoginKey(login) : 'default'; };
  const startOf = async (id, o, { be = 'claude', dflt = P, look = LOOK, compare = COMPARE, word = NAMED, resume = false, typed = false, headless = false, fork = null, told = resume || headless || id ? null : 'page' } = {}) => {   // `fork` = a fork's create, on '' = nobody's account, or 'subscription'
    const was = accounts._state[FIELD[be]], sent = []; accounts._state[FIELD[be]] = dflt; last.said = null; last.asked = 0;
    try {
      let sa; try { sa = accounts.resolveForSpawn(id || fork || undefined, be, { remote: true }); } catch { return 'refused'; }
      const data = { hostId: HOST, accountId: id || fork || undefined, reqId: 1, ...(resume || typed || fork !== null ? { resumeId: 'conv-1' } : {}), ...(typed ? { _typedHere: true } : {}), ...(fork !== null ? { fork: true } : {}), ...(told ? { defaultTold: told === 'page' ? pageNames(dflt, o, be) : told } : {}) }, machine = { id: HOST, name: 'Box H', ...(o.paired ? { transport: 'dial' } : {}) };
      const r = await new Function('spawnAccount', 'data', 'accounts', 'hosts', 'spawnFor', 'serverSetting', 'heldLoginCard', 'defaultThereCard', 'loginThereCard', 'machineLoginOf', 'machineLoginKey', 'harness', 'ws', 'backend', 'pressedBy', `return (async () => { let linkedAccountId = null;\n${word}\n${look}\n${compare}\nreturn { spawnAccount, linkedAccountId }; })();`)(
        sa, data, accounts, { get: () => { if (o.unread) throw Object.assign(new Error('not read'), { code: 'hosts-unread' }); return machine; }, accountsStatus: async () => { last.asked++; if (o.mute) throw new Error('no answer'); return factsOf(o); } }, spawnFor, () => !!o.ships, heldLoginCard, defaultThereCard, loginThereCard, RA.machineLoginOf, RA.machineLoginKey, { creds: { hostFactsKey: KEY_OF[be] } }, { _headless: headless, send: (x) => sent.push(JSON.parse(x)) }, be, () => undefined);
      last.said = sent[0] || null;
      if (!r) return sent.length === 1 && sent[0].type === 'error' ? 'refused' : 'nothing said';
      sa = r.spawnAccount;
      if (!sa) return r.linkedAccountId ? 'own login = it' : 'own login';
      if (sa.secret) return 'key';
      if (sa._hostSubReady) return 'held there';
      if (sa._lookFailed && o.paired) return 'refused, not read';
      return !o.paired && o.ships && sa.remoteCreds && !(o.held && o.held[sa.id] && o.held[sa.id] !== 'f@example.invalid') ? 'sent' : 'refused';
    } finally { accounts._state[FIELD[be]] = was; }
  };
  /** what the page answers before that start: `saved` = the pick kept for the conversation, `ran` = the account its row names */
  const judged = new Map(), verdictsOn = (o) => { const k = J(o); if (!judged.has(k)) judged.set(k, Object.fromEntries(rowsNow.accounts.map((a) => [a.id, accounts.evaluateOnHost(accounts.get(a.id), factsOf(o), { allowShip: !!o.ships })]))); return judged.get(k); };
  const whoThere = (o) => RA.machineLoginOf(factsOf(o), 'subscription');   // the address its settings file names (`own`) may outlive the login
  const pageOf = (saved, o, { be = 'claude', dflt = P, ran = null, fn = RA.resumeAccountVerdict } = {}) => {
    const app = { ...methods(SENDS, WHOSE, ANEW), _hostOwnLogins: { [HOST]: { claude: whoThere(o), codex: null } }, _accounts: { ...rowsNow, [FIELD[be]]: dflt }, _usageLogins: logins, _hostVerdicts: { [HOST]: verdictsOn(o) }, settings: { get: (k) => k === 'accounts.shipSubscriptionToRemote' && !!o.ships },
      sidebar: { getSessionConfig: () => ({ account: saved }), _allSessions: ran ? [{ backend: be, backendSessionId: 'conv-1', status: 'stopped', accountId: ran }] : [], _hostsData: { hosts: [{ id: HOST, transport: o.paired ? 'dial' : undefined }] } } };
    const ask = new Function('wayBackOn', 'backendFeatureCaps', 'billingRow', 'resumeAccountVerdict', 'resumeAccountOf', 'accountBound', 'keptAccountOf', `return function ${ASK.trim()}\n};`)(wayBackOn, AMETA.backendFeatureCaps, AMETA.billingRow, fn, WHY.resumeAccountOf, AMETA.accountBound, WHY.keptAccountOf);
    return Object.assign(app, { _resumeAccountVerdict: ask, ids: { backend: be, backendSessionId: 'conv-1', hostId: HOST } });
  };
  const pageSays = (...a) => { const app = pageOf(...a); return app._resumeAccountVerdict(app.ids); };
  const WAYS = [['ssh, shipping off', {}], ['ssh, shipping on', { ships: true }], ['paired, shipping off', { paired: true }], ['paired, shipping on', { paired: true, ships: true }]];
  // (1) NOTHING PICKED: where the start goes, whatever the default is
  const byDefault = async (id, be, look, more) => { const out = []; for (const [, o] of WAYS) out.push(await startOf('', o, { be, dflt: id, look, ...more })); return out; };
  const OWN = Array(4).fill('own login'), NOT_SENT = ['own login', 'sent', 'own login', 'refused'];
  const dfl = { pool: await byDefault(P), gptPool: await byDefault(R, 'codex'), sub: await byDefault(C), gpt: await byDefault(X, 'codex'), key: await byDefault(K), wiped: await byDefault(B), emptyPool: await byDefault(Q), gone: await byDefault(GONE) };
  ok('nothing picked, four ways to a machine: a pool (Claude\'s and ChatGPT\'s) starts on that machine\'s own login; a sign-in is sent where logins are sent, else that machine\'s own login too, as at the release — and with logins sent, on a paired machine, whose road carries none, it is refused by name, never moved (主开发 r16701 (B)); an API key goes; a default signed out, gone, or a pool nobody can serve is refused',
    J(dfl) === J({ pool: OWN, gptPool: OWN, sub: NOT_SENT, gpt: NOT_SENT, key: Array(4).fill('key'), wiped: Array(4).fill('refused'), emptyPool: Array(4).fill('refused'), gone: Array(4).fill('refused') }), dfl);
  const cutOf = (from, to, what) => editAnchor(LOOK, from, to, `src/ws-create.js, ${what}`);
  const NO_ROAD = cutOf('return spawnFor(hosts?.get(data.hostId) || {}).shipsLogins !== false;', 'return true;', 'the road'), NO_TYPE = cutOf(" || accounts.get(spawnAccount.id)?.type === 'pooled'", '', 'the store\'s type');
  const redDfl = { gptPool: await byDefault(R, 'codex', NO_TYPE), pool: await byDefault(P, 'claude', NO_TYPE) };
  ok('RED (the release\'s question): a default ChatGPT pool was refused on every machine — never started on another login there', J(redDfl) === J({ gptPool: Array(4).fill('refused'), pool: OWN }), redDfl);
  // …and that start is New Session's alone, whose page says the login before the press: the card's own Resume, a resume of many and a start no page made stay refused, as at the release
  const untold = { resume: await byDefault(R, 'codex', LOOK, { resume: true }), headless: await byDefault(R, 'codex', LOOK, { headless: true }), older: await byDefault(R, 'codex', LOOK, { told: null }), olderYes: await byDefault(R, 'codex', LOOK, { told: true }), claude: await byDefault(P, 'claude', LOOK, { resume: true }) };
  const letIn = await byDefault(R, 'codex', cutOf(' && !named', ' && false', 'who was told'), { resume: true }), say = defaultThereCard({ reqId: 7, h: { name: 'Box H' }, account: { name: 'GPT pool' }, resumeId: 'conv-1' });
  ok('a default ChatGPT pool, a resume nobody was asked about, a start no page made, or a page that does not say it named the login (one older than this): refused by the default\'s name, with what to pick; a default Claude pool goes as at the release; RED (everyone let in): the card\'s Resume moved to that machine\'s own login in silence',
    J(untold) === J({ resume: Array(4).fill('refused'), headless: Array(4).fill('refused'), older: Array(4).fill('refused'), olderYes: Array(4).fill('refused'), claude: OWN }) && J(letIn) === J(OWN) && say.message === 'Account error: Nothing was started: your default, “GPT pool”, is not used on Box H. Pick an account for this conversation, or Box H’s own login, then start it again.' && !!ZH[say.i18n.key] && !!JA[say.i18n.key] && say.resumeId === 'conv-1', { untold, letIn, say });
  const moves = await byDefault(C, 'claude', editAnchor(LOOK, "try { allowShip = !!serverSetting('accounts.shipSubscriptionToRemote'); } catch {}", 'allowShip = maySend();', 'src/ws-create.js, the default\'s own line').replace(/( {12}const maySend = \(\) => \{[\s\S]*?\n {12}\};\n)/, '').replace(/^/, `            const maySend = () => { if (!serverSetting('x')) return false; try { return spawnFor(hosts?.get(data.hostId) || {}).shipsLogins !== false; } catch { return true; } };\n`), { told: null });
  ok('RED (the default asked the picked account\'s question): on a paired machine it is moved in silence to that machine\'s own login', J(moves) === J(['own login', 'sent', 'own login', 'own login']), moves);
  // (1b) THE LOGIN NAMED IS THE LOGIN USED (主开发 r16770): the create carries WHICH login New Session's line named, as one word; the start asks that machine at that moment, and starts nothing on another one
  const MACH = 'email:machine@example.invalid', GPT1 = 'email:g@example.invalid', from = async (dflt, be, told, o, more = {}) => { const r = await startOf('', o, { be, dflt, told, ...more }); return [r, last.said ? last.said.code : '-', last.asked].join(); };
  const kept1 = [await from(P, 'claude', MACH, {}), await from(R, 'codex', GPT1, { gpt: 'G@example.invalid' }), await from(F, 'claude', 'email:f@example.invalid', { own: 'f@example.invalid' }), await from(P, 'claude', 'helper', { helper: true }), await from(P, 'claude', 'none', { out: true }), await from(R, 'codex', 'not-known', {})];
  const moved1 = [await from(P, 'claude', MACH, { own: 'new@example.invalid' }), await from(R, 'codex', GPT1, { gpt: 'new@example.invalid' }), await from(F, 'claude', 'email:f@example.invalid', { own: 'new@example.invalid' }), await from(P, 'claude', MACH, { helper: true }), await from(P, 'claude', MACH, { out: true })], card1 = last.said;
  const dumb1 = [await from(P, 'claude', MACH, { mute: true }), await from(R, 'codex', 'not-known', { mute: true })], card2 = last.said;
  ok('New Session named a login of that machine and it is still that one: the start goes, that machine asked once; another is signed in there by then, or a key helper, or nobody — for a pool, for ChatGPT, and where that machine\'s own login WAS the default and no line stood: nothing starts, said by name; that machine does not answer: nothing starts either',
    J(kept1) === J([...Array(6).fill('own login,-,1')]) && J(moved1) === J(Array(5).fill('refused,machine_login_changed,1')) && J(dumb1) === J(Array(2).fill('refused,machine_login_unheard,1')) && [card1, card2].every((c) => c.reqId === 1 && c.message.includes('Box H') && !/@/.test(c.message) && !!ZH[c.i18n.key] && !!JA[c.i18n.key]) && card1.message.startsWith('Account error: Nothing was started: who is signed in on Box H is not who New Session named.'), { kept1, moved1, dumb1, card1, card2 });
  const itself1 = [await from(F, 'claude', 'default', { ships: true }), await from(K, 'claude', 'default', {}), await from(F, 'claude', 'email:f@example.invalid', { ships: true }), await from(F, 'claude', MACH, { ships: true }), await from(F, 'claude', 'default', {})];
  ok('…the default named as going there itself: it goes, nobody is asked; it goes since (logins are sent now) where the line named that very login, and not where it named another; it goes no more: nothing starts on that machine\'s own login', J(itself1) === J(['sent,-,0', 'key,-,0', 'sent,-,0', 'refused,machine_login_changed,0', 'refused,machine_login_changed,1']), itself1);
  const nopage = [await from(R, 'codex', GPT1, { gpt: 'g@example.invalid' }, { headless: true }), await from(R, 'codex', GPT1, { gpt: 'g@example.invalid' }, { resume: true }), await from(P, 'claude', MACH, { own: 'new@example.invalid' }, { headless: true })];
  ok('…and the word counts for nothing from a sender that is no person\'s page, or on a resume: a ChatGPT pool\'s start reads its refusal, a Claude default goes as at the release', J(nopage) === J([...Array(2).fill('refused,default_not_there,0'), 'own login,-,0']), nopage);
  const byFlag = [await from(P, 'claude', MACH, {}, { typed: true }), await from(P, 'claude', MACH, { own: 'new@example.invalid' }, { typed: true }), await from(R, 'codex', GPT1, { gpt: 'g@example.invalid' }, { typed: true })];
  ok('…but New Session\'s own form it is where a resume flag stands among its extra arguments (row B-eccc): held to its word as any other start of the form', J(byFlag) === J(['own login,-,1', 'refused,machine_login_changed,1', 'own login,-,1']), byFlag);
  // A FORK is held to its dialog's word as a new conversation is to New Session's (row B-22bb): that machine's own login, named where its source runs on it or where the default is not used there, or the default itself
  const OWNLOGIN = { fork: 'subscription' }, NONE = { fork: '' }, fork1 = [await from(P, 'claude', MACH, {}, OWNLOGIN), await from(K, 'claude', 'default', {}, NONE), await from(P, 'claude', MACH, { own: 'new@example.invalid' }, OWNLOGIN)], card3 = last.said, fork2 = [await from(F, 'claude', 'default', {}, NONE), await from(P, 'claude', MACH, { mute: true }, OWNLOGIN)], card4 = last.said;
  const DEAF = editAnchor(NAMED, "(data.fork ? !data.accountId || data.accountId === 'subscription' : !data.accountId && (!data.resumeId || data._typedHere === true))", '!data.accountId && !data.resumeId', 'src/ws-create.js, whose word counts'), red3 = await from(P, 'claude', MACH, { own: 'new@example.invalid' }, { ...OWNLOGIN, word: DEAF });
  ok('a fork whose dialog named that machine\'s own login, or the default itself: it goes where that is still so; somebody else is signed in there by then, the default goes there no more, or that machine does not answer: nothing starts, in the fork\'s own words',
    J([fork1, fork2]) === J([['own login,-,1', 'key,-,0', 'refused,machine_login_changed,1'], ['refused,machine_login_changed,1', 'refused,machine_login_unheard,1']]) && card3.message.startsWith('Account error: Nothing was started: who is signed in on Box H is not who the Fork dialog named.') && /this fork could have run on another one than its dialog named/.test(card4.message) && [card3, card4].every((c) => !/@|New Session/.test(c.message) && !!ZH[c.i18n.key] && !!JA[c.i18n.key]), { fork1, fork2, card3, card4 });
  ok('RED (a fork\'s word counts for nothing, as a resume\'s): it ran on whoever had signed in there since', red3 === 'own login,-,0', red3);
  const cmpOf = (a, b) => editAnchor(COMPARE, a, b, 'src/ws-create.js, the login named'), red1 = await from(P, 'claude', MACH, { own: 'new@example.invalid' }, { compare: cmpOf('if (named !== machineLoginKey(machineLoginOf(', 'if (false && named !== machineLoginKey(machineLoginOf(') }), red2 = await from(R, 'codex', 'not-known', { mute: true }, { compare: cmpOf('if (!facts || facts.error) { no(true); return; }', '') });
  ok('RED (nothing compared): the start ran on whoever had signed in there since; RED (no answer taken for an answer): it ran on a login nobody read', red1 === 'own login,-,1' && red2 === 'own login,-,1', [red1, red2]);
  const unread = await startOf(F, { ships: true, unread: true });
  ok('the machines list cannot be read: a picked account stays who it is (the start\'s own lookup refuses that machine by name a moment later)', unread === 'sent', unread);
  // (2) A PICKED account signed in THERE: a paired machine is asked with the setting on too
  const HELD = { [F]: 'f@example.invalid' }, OTHER = { [F]: 'other@example.invalid' }, picked = {}, redPicked = {};
  for (const [w, o] of WAYS) { picked[w] = [await startOf(F, { ...o, held: HELD }), await startOf(F, { ...o, own: 'f@example.invalid' }), await startOf(F, { ...o, held: OTHER }), await startOf(F, o), await startOf(P, o), await startOf(R, o, { be: 'codex' })]; redPicked[w] = await startOf(F, { ...o, held: HELD }, { look: NO_ROAD }); }
  const PICK = ['held there', 'own login = it', 'refused', 'refused', 'refused', 'refused'];
  ok('picked and signed in there: a paired machine\'s start runs on it, shipping on or off (its folder there, or that machine\'s own login where it is the same account), another\'s sign-in in that folder and an account not signed in there are refused; a picked pool is refused on every machine',
    J(picked) === J({ 'ssh, shipping off': PICK, 'ssh, shipping on': ['sent', 'sent', 'refused', 'sent', 'refused', 'refused'], 'paired, shipping off': PICK, 'paired, shipping on': PICK }), picked);
  ok('RED (the setting alone asked): with it on, an account signed in on a paired machine was refused there', J(Object.values(redPicked)) === J(['held there', 'sent', 'held there', 'refused']), redPicked);
  const mute = [await startOf(F, { paired: true, mute: true }), await startOf(F, { paired: true, ships: true, mute: true })];
  ok('a paired machine that did not answer the look: the start is refused, and knows that nobody read whether the account is signed in there', J(mute) === J(['refused, not read', 'refused, not read']), mute);
  // (3) THE PAGE AGREES: for every account, as the pick and as the default, on all four ways, with nothing there, its own sign-in there, another's, or that
  // machine's own login the very account (alone; with a folder of its own there beside it; with a key helper that bills before it; its address left in the settings file, with an API key there, or no login at all). A pick: refused exactly where the start refuses it. Nothing picked: let through only where the start runs on the default ITSELF
  const started = new Map(), startOnce = async (id, o, how) => { const k = J([id, o, how]); if (!started.has(k)) started.set(k, await startOf(id, o, how)); return started.get(k); };
  const THERE4 = [['nothing', {}], ['its own', { held: HELD }], ['another\'s', { held: OTHER }], ['the same account', { own: 'f@example.invalid' }], ['the same account, its folder there too', { own: 'f@example.invalid', held: HELD }], ['the same account, a key helper', { own: 'f@example.invalid', helper: true }], ['the same address left, an API key', { own: 'f@example.invalid', key: true }], ['the same address left, no login', { own: 'f@example.invalid', out: true }]], IDS = [['claude', [B, N, T, O, C, F, K, P, Q, GONE]], ['codex', [X, R]]];
  const named = (id) => nameOf(id) || (id === F ? 'Account F' : id === X ? 'GPT X' : id === R ? 'GPT pool' : 'gone'), itself = (id, s, o) => s === 'key' || s === 'sent' || (s === 'own login' && !!o.own && !o.helper && !o.key && !o.out && id === F);
  const every = async (opts = {}) => {
    const apart = [], ways = []; let n = 0, pressed = 0;
    for (const [w, o0] of WAYS) for (const [there, extra] of THERE4) for (const [be, ids] of IDS) for (const id of ids) for (const as of ['pick', 'default']) {
      const o = { ...o0, ...extra }, how = { be, dflt: as === 'default' ? id : be === 'codex' ? X : K, resume: true }, v = pageSays(as === 'pick' ? id : '', o, { ...how, ...opts });
      const s = await startOnce(as === 'pick' ? id : '', o, how), at = [w, there, as, named(id)].join(' · '); n++;
      if (v.ok !== (as === 'pick' ? s !== 'refused' : itself(id, s, o) && id !== K)) apart.push([at, v.ok ? 'offered' : v.why, s].join(' · '));
      // …and nothing picked, not used there: that machine's own login first, then the accounts — each press starts on the login its words name
      if (as === 'default' && !v.ok) {
        const to = v.doors.find((d) => d.kind === 'switch').to; pressed += to.length;
        if (!to.length || (o.out && be === 'claude' ? to.at(-1) : to[0]).kind !== 'machine' || to.filter((c) => c.kind === 'machine').length !== 1) ways.push(at + ' · not that machine first');   // last where no login was found there
        for (const c of to) { const r = await startOnce(c.id, o, how); if (c.kind === 'machine' ? r !== 'own login' : !/^(key|sent|held there|own login = it)$/.test(r)) ways.push([at, c.name || c.kind, r].join(' · ')); }
      }
    }
    return { n, apart, ways, pressed };
  };
  const both = await every();
  ok(`a Resume on another machine: a pick is refused exactly where the create's own lines (from the pool on) refuse it; with nothing picked it goes on its own only where the start runs on the default itself, and that is not paid by use (row B-6631: an API key goes there, and nothing that exists goes onto it by itself): ${both.n} cases (twelve accounts, each picked and as the default)`, both.n === 768 && both.apart.length === 0, both.apart.slice(0, 12));
  ok(`…everywhere else the bar asks, that machine's own login first (last where no login was found there), and every way on it offers starts, on the login it names (${both.pressed} presses)`, both.pressed > 288 && both.ways.length === 0, both.ways.slice(0, 12));
  const RASRC = textOf('src/resume-account.js').replace("require('./login-expiry.js')", `require(${J(path.join(REPO, 'src/login-expiry.js'))})`);
  const copyOf = (from, to, tag) => { const f = path.join(tmp, `ra-away-${tag}.cjs`); fs.writeFileSync(f, editAnchor(RASRC, from, to, 'src/resume-account.js')); return require(f).resumeAccountVerdict; };
  const silent = await every({ fn: copyOf("    if (d.on === 'itself' && !unheard && !billed) return ", "    if ((d.on === 'itself' && !unheard && !billed) || d.on === 'machine') return ", 'silent') });
  ok('RED (that machine\'s own login taken for an answer): the Resume goes to another login with nothing said — pools and sign-ins that are not sent', silent.apart.length > 0 && silent.apart.every((x) => / · default · .* · offered · (own login|refused)$/.test(x)) && WAYS.every(([w]) => silent.apart.includes(`${w} · nothing · default · Pool P · offered · own login`)) && silent.apart.includes('ssh, shipping off · nothing · default · Account C · offered · own login'), silent.apart.slice(0, 12));
  const asPicked = await every({ fn: copyOf('  const byDefault = viaDefault && !!host, ', '  const byDefault = false, ', 'as-picked') });
  ok('RED (the release: the default judged as if it had been picked): one kept in its own folder there was let through, and the start ran on that machine\'s own login; the machine\'s own login was no way on', asPicked.apart.includes('ssh, shipping off · its own · default · Account F · offered · own login') && asPicked.ways.some((x) => /not that machine first$/.test(x)), [asPicked.apart.slice(0, 12), asPicked.ways.slice(0, 3)]);
  const blind = await every({ fn: copyOf("  if (verdict && verdict.reason === 'held-identity-mismatch') return { on: 'refused', why: 'held' };\n", '', 'blind') });
  ok('RED (another\'s sign-in in the default\'s folder there not asked about): the one case that differs is the one where the login is sent, and that ship refuses it by name', J(blind.apart) === J(['ssh, shipping on · another\'s · default · Account F · offered · refused']), blind.apart);
  const ITS = "return verdict && verdict.linked && !(login && (login.helper || login.apiKey || login.out)) ? { on: 'itself', there: true } : { on: 'machine' };", deaf = await every({ fn: copyOf(ITS, "return { on: 'machine' };", 'deaf') });
  ok('RED (that machine\'s own login never compared): the person is asked though the start runs on the very default', deaf.apart.length === 4 && deaf.apart.every((x) => /shipping off · the same account(, its folder there too)? · default · Account F · default-not-there · own login$/.test(x)), deaf.apart);
  const beside = await every({ fn: copyOf('verdict.linked', "verdict.how === 'host-login'", 'beside') }), helped = await every({ fn: copyOf(' && !(login && (login.helper || login.apiKey || login.out))', '', 'helped') });
  ok('RED (its folder there taken for all there is): the person was told that the default is not used there, though that machine\'s own login is that very account', beside.apart.length === 2 && beside.apart.every((x) => /shipping off · the same account, its folder there too · default · Account F · default-not-there · own login$/.test(x)), beside.apart);
  ok('RED (the address alone minded): the Resume went, and the helper\'s or the API key there was billed, or it came up signed out, with nothing said', helped.apart.length === 6 && helped.apart.every((x) => /shipping off · the same (account, a key helper|address left, (an API key|no login)) · default · Account F · offered · own login$/.test(x)), helped.apart);
  // NEW SESSION SAYS THE SAME (its line under the account, its hold on Create): the one rule, over the same starts
  const says = []; for (const [w, o0] of WAYS) for (const [there, extra] of THERE4) for (const [be, ids] of IDS) for (const id of ids) {
    const o = { ...o0, ...extra }, d = RA.defaultOnHost(rowsNow.accounts.find((a) => a.id === id), { verdict: verdictsOn(o)[id] || null, logins, ships: !!o.ships, paired: !!o.paired, login: be === 'claude' ? whoThere(o) : null }), s = await startOnce('', o, { be, dflt: id });
    if (d.on !== (s === 'refused' ? 'refused' : itself(id, s, o) ? 'itself' : 'machine')) says.push([w, there, named(id), d.on, d.why || '-', s].join(' · '));
  }
  ok('what New Session says of «Default» on another machine — itself, that machine\'s own login, refused — is what the start does, for every default on all four ways', says.length === 0, says.slice(0, 12));
  const unreadRow = { id: 'u', type: 'subscription', loggedIn: null, facts: { state: 'unread' } };
  ok('a default whose sign-in is not read yet: where it would be sent nobody knows (the start judges); where it is not, that machine\'s own login', J([{ ships: true }, {}, { paired: true }, { ships: true, paired: true }].map((o) => RA.defaultOnHost(unreadRow, o).on)) === J([null, 'machine', 'machine', 'refused']));
  const spent = { id: 's', type: 'subscription', loggedIn: true, facts: { state: 'read' }, loginState: { state: 'expired', login: 'none', oatFile: true, oatExpired: true } };
  ok('a default whose folder here holds only our long-lived token, run out: the start refuses it wherever it goes, and so it is said', [{}, { ships: true }, { paired: true }].every((o) => J(RA.defaultOnHost(spent, o)) === J({ on: 'refused', why: 'oat-expired', since: null })), RA.defaultOnHost(spent, {}));
  // (4) THE PICK IS KEPT IN THE ONE PLACE A PICK LIVES, and it alone answers the next Resume; a pick that can no longer go there stays refused by its name
  const cfg = {}, heard = { clock: 'device' }, keeper = new Function('hubNow', 'hubClock', `return { ${KEEP}\n} };`)((at) => { heard.at = at; return at + 7e6; }, () => heard.clock); keeper.sidebar = { getSessionConfig: (k) => cfg[k], setSessionConfig: (k, v) => { cfg[k] = v; } };
  const keptAs = (pick, billing, okd = true) => { delete cfg.k; cfg.k = { model: 'm' }; keeper._persistAccountOnCreate('k', pick)(okd, { billing }); return J(cfg.k); };
  const kept = [keptAs('subscription', { accountId: null }), keptAs(F, { accountId: F }), keptAs('subscription', null, false)];
  delete cfg.k; const oldRetry = keeper._persistAccountOnCreate('k', F); cfg.k = { account: C }; oldRetry(true, { billing: { accountId: F } });
  ok('…and a start pressed before another account was saved for it (an old Retry) saves nothing over that later pick', J(cfg.k) === J({ account: C }), cfg.k);
  // row B-a2bc: …the hub saves it too, once the start runs on it: the word goes with the start, with how long ago the press was, and the answer says what was kept; '' = the run is on another account, and nobody saves one
  const kept9 = (created) => { delete cfg.k; const p = keeper._persistAccountOnCreate('k', F), word = p.keepAccount(); p(true, created); return [Object.keys(word).join(), word.age >= 0 && word.age < 60000 && (!word.at || word.at === heard.at + 7e6), cfg.k ? cfg.k.account : null]; }, k9 = [kept9({ billing: { accountId: F }, accountKept: F }), kept9({ billing: { accountId: F }, accountKept: '' })]; heard.clock = 'hub'; k9.push(kept9({ billing: { accountId: F }, accountKept: F }));
  ok('…the word goes with the start, with the moment of the press by the hub\'s clock where the page has heard that, and what the hub kept is what the page saves: nothing where the run is on another account', J(k9) === J([['age', true, F], ['age', true, null], ['age,at', true, F]]), k9);
  const after = [pageSays('subscription', {}), pageSays(F, { held: HELD }), pageSays(C, {}), pageSays(P, {})];
  ok('the pick is saved once the start is confirmed, beside what is saved already, as every pick of an account is; the next Resume asks nothing; an account or a pool saved for it that can no longer go there stays refused by its own name',
    J(kept) === J([J({ model: 'm', account: 'subscription' }), J({ model: 'm', account: F }), J({ model: 'm' })]) && after[0].ok && after[1].ok && [C, P].every((id, i) => !after[i + 2].ok && after[i + 2].why === 'remote-cannot-ship' && after[i + 2].account.id === id && !after[i + 2].viaDefault), { kept, after });
  // (5) THE PRESS ASKS THAT MACHINE TOO, bounded, only where the bar would ask the person: its answer may be that its own login IS the default
  let pressed1 = null;
  const press = async (dflt, { answer = true, stale = false, ships = false, text = CHECK, anew = ANEW } = {}) => {
    const o = { own: 'f@example.invalid', ...(ships ? { ships } : {}) }, app = Object.assign(pageOf('', o, { dflt }), methods(anew, PAYS)), full = app._hostVerdicts, asked = [];
    if (!stale) app._hostVerdicts = {}; app._hostAcctWarmAt = { [HOST]: 5 }; app.refreshAccounts = async () => { asked.push('accounts'); };
    app._hostAcctWarmErrAt = { [HOST]: 7 }; app._warmHostAccountCache = async (h) => { asked.push(app._hostAcctWarmAt[h] || app._hostAcctWarmErrAt[h] ? 'kept word' : 'machine'); if (answer) app._hostAcctWarmAt[h] = 9; if (answer) app._hostVerdicts = stale ? { [HOST]: verdictsOn({}) } : full; };
    const v = await new Function(`return { ${text}\n} };`)().resumeAccountCheck.call(app, app.ids); pressed1 = { v, app }; return [v.ok ? 'goes' : v.why, ...asked].join();
  };
  const presses = [await press(F), await press(F, { answer: false }), await press(P), await press(K), await press(F, { ships: true })], hasty = await press(F, { text: editAnchor(CHECK, '    if (!(v.ok ? v.there : v.viaDefault) || !ids.hostId) return v;\n', '    return v;\n', 'src/lib/session-lifecycle.js') });
  ok('the Resume press on another machine, nothing picked: that machine is asked anew before the bar asks the person, and where its own login is the default the Resume goes; a default that goes there asks nothing, but for one that is paid by use; RED (not asked): the person is asked',
    J(presses) === J(['goes,accounts,machine', 'default-not-there,accounts,machine', 'default-not-there,accounts,machine', 'default-by-use,accounts,machine', 'goes,accounts']) && hasty === 'default-not-there,accounts', { presses, hasty });
  const JUDGE = '    if (!(v.ok ? v.there : v.viaDefault) ||', moved = await press(F, { stale: true }), trusting = await press(F, { stale: true, text: editAnchor(CHECK, JUDGE, '    if (v.ok || !v.viaDefault ||', 'src/lib/session-lifecycle.js') });
  ok('that machine said a while ago that its own login is the default, and somebody else is signed in there now: it is asked before the start goes, and the person is asked; RED (that old word believed): the Resume went to the other login', moved === 'default-not-there,accounts,machine' && trusting === 'goes,accounts', { moved, trusting });
  // …and where it does not answer in that time, its word from before names nobody: the person is asked, in words that say so; its answer, late, gives the Resume back
  const HEARD = '    (this._hostUnheard ||= {})[hostId] = !this._hostAcctWarmAt[hostId];', silent2 = await press(F, { stale: true, answer: false }), { v: uv, app: ua } = pressed1, uw = RA.resumeAccountWords(uv, { hostName: 'Box H' });
  const button = RA.candidateLabel(RA.firstWay(uv), { hostName: 'Box H' }); delete ua._hostUnheard[HOST]; const late = ua._resumeAccountVerdict(ua.ids).ok;
  const CHECKSRC = textOf('src/lib/session-lifecycle.js'), clears = ['      delete this._hostUnheard?.[hostId];\n      this._hostOwnLogins = '].every((s) => CHECKSRC.split(s).length === 2), believed = await press(F, { stale: true, answer: false, anew: editAnchor(ANEW, HEARD, '', 'src/lib/session-lifecycle.js') });
  ok('that machine\'s own login was the default when it last spoke, and it does not answer now: whose login is there is not known, so the person is asked, and no address is named; its answer, when it comes, gives the Resume back; RED (the old word believed where no new one came): the Resume went',
    silent2 === 'default-not-there,accounts,machine' && uv.unheard === true && uw.sentence === 'Box H has not answered just now, so whose login is there is not known. Choose what this conversation runs on there.' && !!ZH['{host} has not answered just now, so whose login is there is not known. Choose what this conversation runs on there.'] && button === 'Box H’s own login (its account isn’t known here)' && late && clears && believed === 'goes,accounts,machine', { silent2, uv, uw, button, late, clears, believed });
  // (6) WHOSE THAT LOGIN IS: the machine's own answer, in words — nobody only where a file is all there is to look at
  const L6 = (facts, key = 'subscription') => RA.machineLoginWords(RA.machineLoginOf(facts, key), { hostName: 'Box H' }), S = (o = {}) => ({ platform: 'linux', subscription: { loggedIn: false, email: 'old@example.invalid' }, cliKey: { present: false }, codex: { email: null }, ...o });
  const IN = { loggedIn: true, email: 'w@example.invalid' }, whose = [L6(S({ subscription: IN })), L6(S({ subscription: IN, keyHelper: true })), L6(S({ cliKey: { present: true } })), L6(S()), L6(S({ platform: 'darwin' })), L6(S({ subscription: { loggedIn: true, email: null } })), L6(S({ codex: { email: 'g@example.invalid' } }), 'codex'), L6(S(), 'codex'), L6(S({ codexAuthMtime: null }), 'codex'), L6(null), L6({ error: 'not reached' })];
  const UNKNOWN = 'Box H’s own login (its account isn’t known here)';
  ok('that machine\'s own login: by its address, a Claude one as its settings file names it (a new sign-in there can be ahead of that file); a key helper before a sign-in, as its CLI has it; an API key; no sign-in found — never said of a Mac (its keychain) nor of a login whose file names nobody; ChatGPT\'s by its address, not known, or with no sign-in file found there',
    J(whose) === J(['Box H’s own login (w@example.invalid, by its Claude settings)', 'Box H’s own login (the key helper in its Claude settings)', 'Box H’s own login (an API key)', 'Box H’s own login (no sign-in was found there)', UNKNOWN, UNKNOWN, 'Box H’s own login (g@example.invalid)', UNKNOWN, 'Box H’s own login (no sign-in was found there)', UNKNOWN, UNKNOWN]), whose);
  const K6 = (facts, key = 'subscription') => RA.machineLoginKey(RA.machineLoginOf(facts, key)), keys6 = [K6(S({ subscription: { loggedIn: true, email: ' W@Example.invalid ' } })), K6(S({ codex: { email: 'w@example.invalid' } }), 'codex'), K6(S({ subscription: IN, keyHelper: true })), K6(S({ cliKey: { present: true } })), K6(S()), K6(S({ codexAuthMtime: null }), 'codex'), K6(S(), 'codex'), K6(null)];
  ok('…and as the one word a create carries and the start compares: an address is one however it is written, a key helper, an API key, nobody found, not known', J(keys6) === J([...Array(2).fill('email:w@example.invalid'), 'helper', 'api-key', 'none', 'none', 'not-known', 'not-known']), keys6);
  // (7) NO WAY ON THAT IS KNOWN: no login found there and no account that goes there ⇒ said, with the door where one is made; that machine's own login, which its login shell may still hold, stands behind the second button, never as the first
  const lone = RA.resumeAccountVerdict({ pinned: { host: HOST }, accounts: rowsNow.accounts.filter((a) => a.id === C), defaults: { defaultAccountId: C, hostVerdicts: {}, hostLogin: { out: true } } }), lw = RA.resumeAccountWords(lone, { hostName: 'Box H' });
  const keyed = RA.resumeAccountVerdict({ pinned: { host: HOST }, accounts: rowsNow.accounts.filter((a) => [C, K].includes(a.id)), defaults: { defaultAccountId: C, hostVerdicts: {}, hostLogin: { out: true } } });
  ok('no way on that is known: the bar says so and opens Manage agents; that machine\'s own login is no first button, and is offered with «no sign-in was found there»; an API key goes there, stands before it, and is no button of its own: it is paid by use', lone.why === 'default-not-there' && J(lone.doors.map((d) => d.kind)) === J(['relogin', 'switch']) && lone.doors[0].via === 'manage' && J(lone.doors[1].to.map((c) => c.kind)) === J(['machine']) && RA.firstWay(lone) === null && lw.relogin === 'Open Manage agents' && lw.switchDoor === true && lw.none === 'No sign-in was found on Box H, and no account here goes there. Sign in there in Manage agents, or add an API key.' && !!ZH['No sign-in was found on {host}, and no account here goes there. Sign in there in Manage agents, or add an API key.'] && RA.firstWay(keyed) === null && keyed.doors.at(-1).to[0].id === K && RA.resumeAccountWords(keyed, { hostName: 'Box H' }).switchDoor === true && keyed.doors.at(-1).to.at(-1).kind === 'machine' && RA.resumeAccountWords(keyed, { hostName: 'Box H' }).none === null, { lone, lw, keyed });
  const bare = RA.resumeAccountVerdict({ pinned: { host: HOST, backend: 'codex' }, accounts: rowsNow.accounts, defaults: { defaultAccountId: R, hostVerdicts: {}, hostLogin: { unfound: true } } });
  ok('ChatGPT, no sign-in file there: the same: no first button, that machine\'s own login offered with that said, and beside it the door where a sign-in is made; no API key is spoken of, none is kept here for it', J(bare.doors.map((d) => d.kind)) === J(['relogin', 'switch']) && bare.doors[0].via === 'manage' && RA.firstWay(bare) === null && J(bare.doors[1].to.map((c) => c.kind)) === J(['machine']) && RA.resumeAccountWords(bare, { hostName: 'Box H' }).none === 'No sign-in was found on Box H, and no account here goes there. Sign in there in Manage agents.' && [ZH, JA].every((d) => !!d['No sign-in was found on {host}, and no account here goes there. Sign in there in Manage agents.']) && RA.candidateLabel(bare.doors[1].to[0], { hostName: 'Box H' }) === 'Box H’s own login (no sign-in was found there)', bare);
  // (8) an account whose login here names nobody, signed in there as somebody: that address stands beside its name before the press
  const nobody = (more) => RA.candidateLabel(RA.resumeAccountVerdict({ pinned: { host: HOST }, accounts: rowsNow.accounts, defaults: { defaultAccountId: P, hostVerdicts: { [C]: { usable: true, how: 'host-held', dirEmail: 'who@example.invalid' } }, ...more } }).doors.at(-1).to.find((c) => c.id === C));
  ok('…and an account whose login here names nobody is offered with the address that is signed in there — not where its login here is sent over it (the newer of the two runs)', J([nobody({}), nobody({ paired: true, ships: true }), nobody({ ships: true })]) === J([...Array(2).fill('Account C (signed in there as who@example.invalid)'), 'Account C']), [nobody({}), nobody({ ships: true })]);
  // (9) THE PAIRED MACHINE'S OWN REFUSAL, both its roads (terminal and chat): the default by its name, a picked account by its own, the ways on named
  const DIAL = textOf('src/spawn/dial.js'), guards = [...DIAL.matchAll(/ {14}if \(spawnAccount && !spawnAccount\.secret && !dialAcctAssign\) \{\n([\s\S]*?)\n {14}\}\n/g)].map((m) => m[1]);
  const refuse = (g, accountId, backend = 'claude', more = {}) => { const out = []; new Function('ws', 'pairedLoginCard', 'data', 'id', 'h', 'spawnAccount', 'backend', g)({ send: (x) => out.push(JSON.parse(x)) }, pairedLoginCard, { reqId: 7, accountId }, 'cw-1', { id: HOST, name: 'Box H' }, { id: C, name: 'Account C', ...more }, backend); return out; };
  const cards = guards.map((g) => [refuse(g), refuse(g, C)]);
  ok('a sign-in on a paired machine is refused by name on both its roads, the default and a picked one each in its own sentence, with that machine\'s own login and an API key as ways on, and never «not implemented»',
    cards.length === 2 && cards.every(([d, p]) => d.length === 1 && p.length === 1 && [d[0], p[0]].every((x) => x.type === 'error' && x.reqId === 7 && x.code === 'paired_login' && x.message.startsWith('Account error: ') && x.message.includes('Box H’s own login') && x.message.includes('an API key') && x.i18n.params.name === 'Account C' && !!ZH[x.i18n.key] && !!JA[x.i18n.key]) && d[0].message.includes('Your default, “Account C”, is not used on Box H: a sign-in is never sent') && p[0].message.includes('it is not signed in there')) && !/is not implemented|§ban-safety\)\. Use/.test(DIAL), cards);
  const others = guards.flatMap((g) => [refuse(g, undefined, 'codex'), refuse(g, X, 'codex'), refuse(g, C, 'claude', { _lookFailed: true })]).map((o) => o[0]);
  ok('…ChatGPT, whose list knows no API key and no folder of its own there: that machine\'s own login alone; and where that machine did not answer, nothing is said of a sign-in nobody looked at', others.length === 6 && others.every((x) => !!ZH[x.i18n.key] && !!JA[x.i18n.key]) && others.every((x, i) => (i % 3 === 2 ? x.message.includes('Box H did not say whether “Account C” is signed in there') && !x.message.includes('it is not signed in') : !x.message.includes('API key') && x.message.endsWith('Pick Box H’s own login.'))), others.map((x) => x.message));
  // (10) A TERMINAL WINDOW'S OWN RESUME asks the same question in its overlay; every other answer starts as before
  const TERM = cut(LIFE, '  _terminalResume(term, ids, go) {', '\n  },\n', 'the terminal\'s Resume'), bars = await import(pathToFileURL(path.join(REPO, 'src/lib/resume-account-bar.js')).href);
  const ended = async (v, { text = TERM, gone = false, left = false } = {}) => {
    const went = [], shown = [], winInfo = { id: 'w1' }, hears = new Set(), term = { winInfo, exitWaits: () => () => !left, exitAsks: (b) => shown.push(b) }, bar = (x, o) => ({ x, o, isConnected: true, dataset: {}, querySelector: () => null, contains: () => false });
    const app = { ws: { onGlobal: (f) => hears.add(f), offGlobal: (f) => hears.delete(f) }, wm: { windows: new Map(gone ? [] : [['w1', winInfo]]) }, _hostLabel: () => 'Box H', resumeAccountCheck: async () => v, now: v, _resumeAccountVerdict: () => app.now };
    new Function('picksFirst', 'resumeAccountBar', 'barStands', 'redrawBar', 'app', 'term', 'ids', 'go', `({ ${text}\n} })._terminalResume.call(app, term, ids, go);`)(RA.picksFirst, bar, () => false, (_, draw) => draw(), app, term, { backend: 'claude', backendSessionId: 'conv-1', hostId: HOST }, (id) => went.push(id || 'as before'));
    await new Promise((r) => setImmediate(r)); return { app, term, went, shown, hears };
  };
  const asksV = pageSays('', {}), e1 = await ended(asksV), before = [e1.went.length, e1.shown.length]; e1.shown[0]?.o.resume('subscription'); e1.app.now = pageSays('', { own: 'n@example.invalid' }); e1.term._reaskAccount('another'); e1.term._reaskAccount(HOST); const heard1 = e1.hears.size; e1.app.now = { ok: true }; for (const f of [...e1.hears]) f({ type: 'accounts-updated' }); const heard0 = e1.hears.size, e5 = await ended({ ok: true }, { left: true });
  const e2 = [await ended({ ok: true }), await ended(null), await ended(pageSays(C, {}))].map((e) => [e.went.join(), e.shown.length]), e3 = await ended(asksV, { gone: true }), e4 = await ended(asksV, { text: editAnchor(TERM, "if (picksFirst(v)) ask(v); else go();", "if (false) ask(v); else go();", 'src/lib/session-lifecycle.js') });
  ok('a terminal window\'s Resume on another machine, nothing picked: the same bar in its overlay and nothing started; a press resumes on that login; that machine\'s answer draws it anew, and gives the button back once nothing is to be asked (an account added on another page too), with nothing left listening; dismissed while that machine is asked: nothing starts; an answer that serves, none, or a pick\'s own refusal starts as before; closed meanwhile: nothing; RED (not asked): it went to that machine\'s own login in silence',
    J(before) === J([0, 1]) && J(e1.went) === J(['subscription']) && e1.shown.length === 3 && e1.shown[1].x.doors.at(-1).to[0].login.email === 'n@example.invalid' && e1.shown[2] === null && heard1 === 1 && heard0 === 0 && !e5.went.length && !e5.shown.length && J(e2) === J(Array(3).fill(['as before', 0])) && !e3.went.length && !e3.shown.length && J(e4.went) === J(['as before']), { before, went: e1.went, shown: e1.shown.length, e2, e3: e3.went, e4: e4.went, heard: [heard1, heard0], e5: e5.went });
  // …and of a conversation whose last account was removed (row B-a2bc): the same bar there, in place of a start on the default with nobody asked
  const goneV = (dflt) => RA.resumeAccountVerdict({ pinned: { account: '', ran: { id: '', gone: true } }, accounts: rowsNow.accounts, defaults: { defaultAccountId: dflt } }), e6 = await ended(goneV(C)), shown6 = [e6.went.length, e6.shown.length, e6.shown[0]?.x.why]; e6.app.now = goneV(O); for (const f of [...e6.hears]) f({ type: 'accounts-updated' }); e6.shown[1]?.o.resume(C);
  const e7 = await ended(goneV(C), { text: editAnchor(TERM, "if (picksFirst(v)) ask(v)", "if (v && v.why === 'default-not-there') ask(v)", 'src/lib/session-lifecycle.js') });
  ok('a terminal window\'s Resume whose conversation last ran on an account that was removed: the bar in its overlay, nothing started; another default draws it anew; a press resumes on that account; RED (that reason not known there): the start went with nobody asked',
    J(shown6) === J([0, 1, 'run-gone']) && e6.shown.length === 2 && J([0, 1].map((i) => RA.firstWay(e6.shown[i].x).id)) === J([C, O]) && J(e6.went) === J([C]) && J(e7.went) === J(['as before']) && !e7.shown.length, { shown6, went: e6.went, shown: e6.shown.length, e7: e7.went });
  // (row B-6631) …and of one that nobody can say who paid for, where the default is a key paid by use, or a pool with nobody in it: the hub refuses the start by name and has nothing to pick from, so the bar comes first
  const keyRow = { id: 'pv-made-up', name: 'Mirror AI', type: 'provider', backend: 'claude', loggedIn: true }, useV = RA.resumeAccountVerdict({ pinned: { account: '' }, accounts: [...rowsNow.accounts, keyRow], defaults: { defaultAccountId: keyRow.id } }), noneV = RA.resumeAccountVerdict({ pinned: { account: 'pool-none' }, accounts: [...rowsNow.accounts, { id: 'pool-none', name: 'New pool', type: 'pooled', pooled: true, backend: 'claude', members: [] }], defaults: {} });
  const e8 = await ended(useV), e9 = await ended(noneV), e10 = await ended(useV, { text: editAnchor(TERM, "if (picksFirst(v)) ask(v)", "if (v && /^(default-not-there|run-gone)$/.test(v.why)) ask(v)", 'src/lib/session-lifecycle.js') });
  ok('a terminal window\'s Resume of one that nobody can say who paid for, the default a key paid by use; of one on a pool that nobody is in: the bar in its overlay. RED (as it was): the press ran into the hub\'s refusal, with nothing to pick from',
    useV.why === 'default-by-use' && noneV.why === 'pool-empty' && [e8, e9].every((e) => !e.went.length && e.shown.length === 1) && J(e10.went) === J(['as before']) && !e10.shown.length, { why: [useV.why, noneV.why], e8: e8.went, e9: e9.went, e10: e10.went });
  // …and the ended window's own Resume is wired to it: on another machine and on this one the question is asked first
  const WIRE = cut(LIFE, '      term.onSessionExited = () => {\n', '\n      };\n', 'the ended window\'s Resume'), wired = (host, text = WIRE, be = 'claude') => {
    const did = [], term = {}, spec = { backendSessionId: 'conv-1', cwd: '/w', name: 'N', ...(host ? { host } : {}) };
    const app = { sidebar: null, _terminalResume: (_t, ids, go) => { did.push('asked ' + J(ids)); go('subscription'); }, _persistAccountOnCreate: (k, a) => `keeps ${a} for ${k}`, resumeSession: (id, _c, _n, o) => did.push(['resumed', id, o.hostId || 'here', o.accountId || 'no account', o.onCreateResult || 'keeps nothing', o.mode, o.fromWin].join()) };
    new Function('term', 'winInfo', 'backend', 'showToast', 't', 'backendFeatureCaps', `${text}\n      };`).call(app, term, { id: 'w1', _openSpec: spec }, be, () => { }, (x) => x, AMETA.backendFeatureCaps); term.onSessionExited(); return did; };
  const wires = [wired(HOST), wired(null), wired(null, WIRE, 'opencode'), wired(HOST, editAnchor(WIRE, 'if (hostId || backendFeatureCaps(backend).accounts) this._terminalResume(term, { backend, backendSessionId, hostId }, go); else go();', 'go();', 'src/lib/session-lifecycle.js'))];
  ok('the ended terminal\'s Resume button: the question comes first, on another machine and on this one (row B-a2bc), and the answer pressed is the account the start carries and keeps; a program with no accounts here starts as before; RED (the start put straight back): nobody is asked',
    J(wires) === J([['asked ' + J({ backend: 'claude', backendSessionId: 'conv-1', hostId: HOST }), `resumed,conv-1,${HOST},subscription,keeps subscription for claude:conv-1,terminal,w1`], ['asked ' + J({ backend: 'claude', backendSessionId: 'conv-1' }), 'resumed,conv-1,here,subscription,keeps subscription for claude:conv-1,terminal,w1'], ['resumed,conv-1,here,no account,keeps nothing,terminal,w1'], [`resumed,conv-1,${HOST},no account,keeps nothing,terminal,w1`]]), wires);
  // (10c) THE PAGE'S REAL ASK OF A MACHINE: one at a time; answered, whose login is there is known and every open form and bar is told; failed, the address of before is never said again until it speaks
  const WARM = cut(LIFE, '  _warmHostAccountCache(hostId, { byItself = false } = {}) {', '\n  },\n', 'the ask of a machine'), warmApp = () => {
    const calls = [], told = []; const app = { ...new Function('api', 't', `return { ${WARM}\n}, ${WHOSE}\n}, ${ANEW}\n} };`)(() => new Promise((yes, no) => calls.push({ yes, no })), (x) => x), _hostOwnLogins: undefined, _nsFollowAccounts: () => told.push('form'), sessions: new Map([['w1', { _reaskAccount: (h) => told.push('bar ' + h) }]]) }; return { app, calls, told }; };
  const answerOf = (email) => ({ hostSubs: [], subscription: { email }, ownLogins: { claude: { email } }, verdicts: {} }), beat = () => new Promise((r) => setImmediate(r)), wa = warmApp(), says10 = () => { const l = wa.app._hostOwnLogin(HOST, 'claude'); return l.state + (l.login ? ' ' + l.login.email : ''); };
  const said10 = [], asked1 = wa.app._warmHostAccountCache(HOST), again1 = wa.app._warmHostAccountCache(HOST); said10.push(says10()); wa.calls[0].yes(answerOf('one@example.invalid')); await asked1; said10.push(says10());
  const young = wa.app._warmHostAccountCache(HOST), anew1 = wa.app._askHostLogin(HOST, 1e4); wa.calls[1].no(new Error('no answer')); await anew1; said10.push(says10()); const resting = wa.app._warmHostAccountCache(HOST), count10 = wa.calls.length;
  await wa.app._askHostLogin(HOST, 5); said10.push(says10()); wa.calls[2].yes(answerOf('two@example.invalid')); await beat(); said10.push(says10()); const unread10 = wa.app._askHostLogin(HOST, 1e4); wa.calls[3].yes(null); await unread10; said10.push(says10());
  ok('the page\'s real ask of a machine: a second one joins the one on its way; answered: named; a press asks anew however young that answer is, and a failure leaves nobody named — asked again at the next press, not by itself for a while; no answer in time: still nobody; its late answer is heard, an answer nobody can read names nobody again, the open form and the bars told each time',
    J(said10) === J(['asking', 'heard one@example.invalid', 'unheard', 'unheard', 'heard two@example.invalid', 'unheard']) && again1 === asked1 && young === undefined && resting === undefined && count10 === 2 && wa.calls.length === 4 && J(wa.told) === J(Array(4).fill(['form', 'bar ' + HOST]).flat()), { said10, count10, calls: wa.calls.length, told: wa.told });
  // (10d) ITS OWN RUN STILL STANDS THERE (主开发 r16770): the create was refused, nothing saved; the two ways, each a create of its own in the same window
  const WAYS2 = cut(LIFE, "  _runStandsWays(winInfo, asked, { sid, heldIn = 'chat', noBack = false, noEnd = false, why }) {", '\n  },\n', 'the two ways'), waysOf = (accountId, { closed = false, more = {}, heldIn, noBack, noEnd } = {}) => {
    const made = [], app = { ...new Function('machineLoginWords', 't', `return { ${WAYS2}\n} };`)(RA.machineLoginWords, (x, p) => x.replace(/\{(\w+)\}/g, (_, k) => p[k])), ...methods(WHOSE), _hostOwnLogins: { [HOST]: { claude: { email: 'm@example.invalid' } } }, _hostLabel: () => 'Box H', _accounts: rowsNow, _winIs: () => !closed, _markResume: () => made.push('marked'), _openStartNow: () => 'now', _reopenedAs: (id) => ({ syncId: id }), createSession: (o) => made.push(o) };
    const kept = (okd) => made.push('kept ' + okd), w = app._runStandsWays({ id: 'w1' }, { cwd: '/w', name: 'N', resumeId: 'conv-1', mode: 'chat', backend: 'claude', hostId: HOST, accountId, model: 'm', permission: 'p', effort: 'e', modelLock: true, lockModel: 'l', lockContext: '1m', outputStyle: 's', extraArgs: '--x', poolPin: 'x', savedPicks: {}, onCreateResult: kept, quiet: true, amongMany: true, syncId: 'old', ...more }, { sid: 'run-1', why: 'WHY', ...(heldIn ? { heldIn } : {}), ...(noBack ? { noBack } : {}), ...(noEnd ? { noEnd } : {}) });
    return { w, made, kept }; };
  const wF = waysOf(F), wM = waysOf('subscription'), wC = waysOf(F, { closed: true }); wF.w.back(); const backArgs = wF.made.splice(0); wF.w.end(); const endArgs = wF.made.splice(0); wC.w.back(); wC.w.end();
  const has = (o) => J(o), COMMON = { cwd: '/w', name: 'N', resumeId: 'conv-1', mode: 'chat', backend: 'claude', hostId: HOST };
  ok('a resume refused because its own run still stands on that machine: «back» is a create of the same window with no account, no model and no lock of one, no values and no pick kept, naming that run; «end» is the start as it was asked, the end of that very run asked for, its pick kept once it runs; each names the login; the window closed meanwhile: neither starts anything',
    J([wF.w.why, wF.w.on, wM.w.on]) === J(['WHY', 'Account F', 'Box H’s own login (m@example.invalid)']) && backArgs[0] === 'marked' && has(backArgs[1]) === has({ ...COMMON, openAt: 'now', syncId: 'w1', heldSid: 'run-1' }) && endArgs[0] === 'marked' && endArgs[1].onCreateResult === wF.kept && has(endArgs[1]) === has({ ...COMMON, accountId: F, model: 'm', permission: 'p', effort: 'e', modelLock: true, lockModel: 'l', lockContext: '1m', outputStyle: 's', extraArgs: '--x', poolPin: 'x', savedPicks: {}, openAt: 'now', syncId: 'w1', endHeld: 'run-1' }) && !wC.made.length, { on: [wF.w.on, wM.w.on], backArgs, endArgs, closed: wC.made });
  // …and where it stands in a TERMINAL there (B-fb3d's): back into it opens a terminal, and what the press would have started goes along for the day its road is lost; the end starts what was
  // pressed. A resume that carries a message has the end alone: a terminal takes none. A press that itself led into a terminal ends it for the chat it was
  const tF = waysOf(F, { heldIn: 'terminal' }); tF.w.back(); const tBack = tF.made.splice(0)[1]; tF.w.end(); const tEnd = tF.made.splice(0)[1], tSays = waysOf(F, { heldIn: 'terminal', more: { initialMessage: 'go on' } }).w, cSays = waysOf(F, { more: { initialMessage: 'go on' } }).w, shutSays = waysOf(F, { noBack: true }).w, keepSays = waysOf(F, { noEnd: true, more: { initialMessage: 'go on' } }).w;
  const led = waysOf(undefined, { heldIn: 'terminal', more: { mode: 'terminal', heldSid: 'run-1', instead: { led: true, accountId: F, mode: 'chat' } } }); led.w.end(); const ledEnd = led.made[1];
  ok('…of a program that stands in a terminal there: «back» opens a terminal on that very program, with no account, and carries what a start would have been; «end» starts the chat that was pressed, also where the press had been led into the terminal; a resume that carries a message is offered the end alone there, and both ways beside a chat, the bar told the words nobody was sent; a chat that this road cannot open: the end alone; a run that nothing here can end: the way back alone',
    tBack.mode === 'terminal' && tBack.heldSid === 'run-1' && tBack.accountId === undefined && tBack.onCreateResult === undefined && J(tBack.instead) === J({ led: false, accountId: F, mode: 'chat' }) && tBack.instead.onCreateResult === tF.kept && tEnd.mode === 'chat' && tEnd.endHeld === 'run-1' && tEnd.accountId === F && !('instead' in tEnd)
    && tSays.back === null && typeof tSays.end === 'function' && typeof cSays.back === 'function' && ledEnd.mode === 'chat' && ledEnd.accountId === F && ledEnd.endHeld === 'run-1' && ledEnd.heldSid === undefined
    && J([tSays.unsent, cSays.unsent, shutSays.unsent]) === J(['go on', 'go on', '']) && shutSays.back === null && typeof shutSays.end === 'function' && typeof keepSays.back === 'function' && keepSays.end === null, { tBack, tEnd, ledEnd, backs: [tSays.back, typeof cSays.back, shutSays.back] });
  const ENDS = /\n      endHeld: (\(endHeld \?\? \(!!excludeWebuiId && !unattended\)\) \|\| undefined),/.exec(LIFE), asksEnd = (o) => new Function('endHeld', 'excludeWebuiId', 'unattended', `return ${ENDS[1]};`)(o.endHeld, o.excludeWebuiId, o.unattended);
  ok('…who asks for the end of a run that stands: a person\'s Restart and a person\'s move to another account, and the second of the two ways; never a plain Resume, never a restart nobody pressed or one of a run that is over, and never the retry bar that stands for hours; a window that named no machine takes the hub\'s word for it',
    !!ENDS && J([asksEnd({ excludeWebuiId: 'cw-1' }), asksEnd({ endHeld: 'run-1' }), asksEnd({}), asksEnd({ excludeWebuiId: 'cw-1', unattended: true }), asksEnd({ excludeWebuiId: 'cw-1', endHeld: false })].map((x) => x ?? null)) === J([true, 'run-1', null, null, null]) && LIFE.split("if (msg.code === 'held-running' && msg.heldSid && (hostId || msg.hostId) && !createArgs.wayFrom) this.sessions.get(winInfo.id)?._showRunStandsBar?.(this._runStandsWays(winInfo, { ...createArgs, mode: sessionMode, hostId: hostId || msg.hostId }, { sid: msg.heldSid, heldIn: msg.heldIn, noBack: msg.noBack === true, noEnd: msg.noEnd === true, why: text })); };").length === 2 && LIFE.split('accountId, onCreateResult, extraArgs, agentKind, agentRole, agentNickname, endHeld: endNamed, restartOf,').length === 3 && LIFE.split('accountId, onCreateResult, extraArgs, agentKind, agentRole, agentNickname, restartOf,').length === 2 && LIFE.split('heldSid: (hostId && resumeId && !fork && heldSid) || undefined, endHeld: (hostId && resumeId && !fork && !heldSid && endHeld) || undefined,').length === 2);
  // (11) THE BAR ITSELF, drawn over a small page of its own: the first way on is a button that names its login; a press that starts nothing gives the button back; the picker closed asks anew; the keyboard stays
  const doc = { activeElement: null }, El = class { constructor(tag) { Object.assign(this, { tag, kids: [], dataset: {}, attrs: {}, hidden: false, disabled: false, className: '', own: '', value: '', style: {} }); }
    set innerHTML(h) { this.kids = []; this.own = ''; if (h.includes('<span></span>')) this.append(new El('span')); } set textContent(s) { this.kids = []; this.own = String(s); } get textContent() { return this.own + this.kids.map((k) => k.textContent).join(''); }
    get childElementCount() { return this.kids.length; } get classList() { return { add: (c) => { this.className += ' ' + c; } }; } append(...k) { for (const x of k) x.up = this; this.kids.push(...k); } appendChild(k) { this.append(k); return k; } remove() { if (this.up) this.up.kids = this.up.kids.filter((x) => x !== this); this.up = null; } replaceWith(n) { this.up.kids[this.up.kids.indexOf(this)] = n; n.up = this.up; this.up = null; } get isConnected() { return !!this.root || !!this.up?.isConnected; } setAttribute(k, v) { this.attrs[k] = v; } focus() { doc.activeElement = this; } all() { return this.kids.flatMap((k) => [k, ...k.all()]); }
    querySelectorAll(s) { return this.all().filter((e) => (s[0] === '.' ? e.className.split(' ').includes(s.slice(1)) : e.tag === s)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; } contains(e) { return e === this || this.all().includes(e); } };
  const hadDoc = globalThis.document; globalThis.document = Object.assign(doc, { createElement: (tag) => new El(tag) });
  try {
    const drawn = (v, resume, closed) => bars.resumeAccountBar(v, { backend: 'claude', hostName: 'Box H', resume, closed }), done = [], b1 = drawn(asksV, (id) => { done.push(id); return [undefined, { checking: true }, { row: 'w1', pending: true }][done.length - 1] ?? (done.length < 4 ? undefined : { row: 'w1' }); }, () => done.push('closed'));
    const first = b1.querySelector('.chat-account-first'), sw = b1.querySelector('.chat-account-switch'), after3 = []; for (let i = 0; i < 4; i++) { first.onclick(); after3.push([first.disabled, bars.barStands(b1)].join()); }
    const b2 = drawn(asksV, () => false, () => done.push('closed')), pick2 = b2.querySelector('.chat-account-pick'); b2.querySelector('.chat-account-switch').onclick(); const open2 = [pick2.hidden, bars.barStands(b2)]; b2.querySelector('.chat-account-cancel').onclick(); const shut2 = [pick2.hidden, bars.barStands(b2)];
    b2.querySelector('.chat-account-first').focus(); let b3 = null; bars.redrawBar(b2, () => (b3 = drawn(pageSays('', { own: 'n@example.invalid' }), () => false)));
    ok('the bar: one button names the login it runs on, the accounts stand behind the second; a press the page did not carry out (no window, «still checking», or another start of it on its way) gives the button back, one it did keeps it; an open picker holds the bar, closed it asks anew; drawn anew, the keyboard stays on the same button',
      first.textContent.trim() === 'Resume on Box H’s own login (machine@example.invalid, by its Claude settings)' && !!sw && J(after3) === J([...Array(3).fill('false,false'), 'true,true']) && J([open2, shut2]) === J([[false, true], [true, false]]) && J(done) === J([...Array(4).fill('subscription'), 'closed']) && !!b3 && doc.activeElement === b3.querySelector('.chat-account-first') && doc.activeElement.textContent.includes('n@example.invalid'),
      { first: first.textContent, after3, open2, shut2, done, at: doc.activeElement?.className });
    // (11b) the ended terminal's overlay, its own three methods: its Resume waits while that machine is asked, and stands aside for the bar
    const TERMJS = textOf('src/lib/terminal.js'), of3 = (head) => cut(TERMJS, head, '\n  }\n', head), T3 = new Function('t', `return { ${[of3('  _showExitedOverlay() {'), of3('  exitWaits() {'), of3('  exitAsks(bar) {')].map((x) => x + '\n}').join(',\n')} };`)((x) => x);
    const over = Object.assign(T3, { winInfo: { content: Object.assign(new El('div'), { root: true }) }, onSessionExited: () => { } }), standing = () => over.winInfo.content.all().filter((e) => e.tag === 'button' || e.stands).map((e) => (e.stands ? 'bar' : e.textContent + (e.disabled ? ' (waits)' : ''))).join(), seen11 = [];
    const none11 = over.exitWaits()(); over._showExitedOverlay(); seen11.push(standing()); const end1 = over.exitWaits(); seen11.push(standing()); const lives1 = end1(); seen11.push(standing()); const bar11 = Object.assign(new El('div'), { stands: true });
    over.exitAsks(bar11); seen11.push(standing()); over.exitAsks(null); seen11.push(standing()); const end2 = over.exitWaits(); over.winInfo.content.querySelector('.term-exit-dismiss').onclick(); const lives2 = end2(); seen11.push(standing()); over.exitAsks(bar11); seen11.push(standing());
    const RESUME = 'Resume this session', OUT = 'Dismiss';
    ok('the ended terminal\'s overlay: its Resume waits while that machine is asked and is given back after; the bar takes the button\'s place, with «Dismiss» beside it, and the button is back once nothing is to be asked; dismissed meanwhile: the wait says so, and a bar still raises the overlay again',
      none11 === true && lives1 === true && lives2 === false && J(seen11) === J([`${RESUME},${OUT}`, `${RESUME} (waits),${OUT}`, `${RESUME},${OUT}`, `bar,${OUT}`, `${RESUME},${OUT}`, '', `bar,${OUT}`]), { seen11, none11, lives1, lives2 });
    // (11c) the bar of a run that still stands
    const ways11 = [], b4 = bars.runStandsBar({ why: 'WHY', on: 'Account F', back: () => ways11.push('back'), end: () => ways11.push('end') }), btns = b4.querySelectorAll('button'), words4 = btns.map((b) => b.textContent.trim()), cost4 = b4.querySelector('.chat-account-none').textContent; btns[1].onclick(); const pressed4 = [btns.every((b) => b.disabled), bars.barStands(b4)]; const b5 = bars.runStandsBar({ why: 'WHY', back: () => ways11.push('back') }); b5.querySelectorAll('button')[0].onclick();
    const b6 = bars.runStandsBar({ why: 'WHY', back: null, unsent: 'Ship it\nnow', end: () => ways11.push('end') }), words6 = [b6.querySelectorAll('button').map((b) => b.textContent.trim()).join(), b6.querySelector('.chat-run-unsent').textContent, b4.querySelector('.chat-run-unsent')], UNSENT6 = 'Your message was not sent:', b7 = bars.runStandsBar({ why: 'WHY', back: () => { }, end: null }), words7 = [b7.querySelectorAll('button').map((b) => b.textContent.trim()).join(), b7.querySelector('.chat-account-none')];
    ok('…one that carried a message its run cannot take: its end alone is offered, and the words that were not sent stand in the bar, in the three languages; a resume that carried none shows none; a run that nothing here can end: the way back alone, with no word of what an end costs',
      J(words7) === J(['Go back into it as it runs', null]) && J(words6) === J(['End it and start again', `${UNSENT6}\nShip it\nnow`, null]) && !!ZH[UNSENT6] && !!JA[UNSENT6], words6);
    ok('its run still stands there: the bar says why and offers two buttons — back into it as it runs, or end it and start on the login named — with what an end costs in plain words; one press, and both are spent',
      b4.querySelector('.chat-resume-note').textContent === 'WHY' && J(words4) === J(['Go back into it as it runs', 'End it and start on Account F']) && b5.querySelectorAll('button')[1].textContent.trim() === 'End it and start again' && cost4 === 'If it is in the middle of a turn, ending it cuts that turn off.' && J(ways11) === J(['end', 'back']) && J(pressed4) === J([true, true]) && ['Go back into it as it runs', 'End it and start on {login}', 'End it and start again', cost4].every((k) => !!ZH[k] && !!JA[k]), { words4, cost4, ways11, pressed4 });
  } finally { if (hadDoc === undefined) delete globalThis.document; else globalThis.document = hadDoc; }
}

console.log('── ④ the sentences, in three languages ──');
const tOf = (dict) => (s, p) => { let x = (dict && dict[s]) || s; if (p) x = x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)); return x; };
const DATE = (ms) => new Date(ms).toISOString().slice(0, 10);
const LANGS = [['en', null], ['zh', ZH], ['ja', JA]];
for (const [label, id, o] of TABLE) {
  const v = verdict(id, o);
  const rows = LANGS.map(([lang, dict]) => [lang, RA.resumeAccountWords(v, { t: tOf(dict), date: DATE, hostName: 'Box H' })]);
  const nm = v.account?.name;
  const good = rows.every(([, w]) => w && w.sentence && !/\{\w+\}/.test(w.sentence) && (!nm || w.sentence.includes(nm)) && (!v.since || w.sentence.includes(DATE(v.since))) && w.switch && !/\{\w+\}/.test(w.relogin || ''));
  const translated = rows[1][1].sentence !== rows[0][1].sentence && rows[2][1].sentence !== rows[0][1].sentence && rows[1][1].switch === '改用别的账号';
  ok(`${v.why}: en / zh / ja name the account${v.since ? ' and the date' : ''} — zh: ${rows[1][1].sentence}`, gateOf(good) && verdictOf(translated), rows);
}
{
  const w = RA.resumeAccountWords(verdict(B), { t: tOf(ZH), date: DATE });
  ok('zh doors: 「重新登录 Account B」 · 「改用别的账号」', w.relogin === '重新登录 Account B' && w.switch === '改用别的账号', w);
  const wj = RA.resumeAccountWords(verdict(B), { t: tOf(JA), date: DATE });
  ok('ja doors: 「Account B に再ログイン」 · 「別のアカウントを使う」', wj.relogin === 'Account B に再ログイン' && wj.switch === '別のアカウントを使う', wj);
  ok('a remote refusal names the host', verdictOf(RA.resumeAccountWords(verdict(C, { host: HOST, hostVerdicts: { [C]: { usable: false, reason: 'dial-no-ship' } } }), { hostName: 'Box H' }).sentence.includes('Box H')));
  const c = verdict(B).doors[1].to;
  ok('the picker\'s labels: the pool and the default said, an API key as paid by use (row B-6631), the machine login in the billing row\'s word (zh)',
    J(c.map((x) => RA.candidateLabel(x, { t: tOf(ZH), machine: 'Subscription' }))) === J(['Pool P（池）', 'Account C', 'Account O', ZH.Subscription || 'Subscription', 'Account K（默认账号，按量付费）']), c.map((x) => RA.candidateLabel(x, { t: tOf(ZH), machine: 'Subscription' })));
  ok('…and a machine login that is known to be signed out says so', RA.candidateLabel({ kind: 'machine', out: true }, { t: tOf(ZH), machine: 'Subscription' }) === `${ZH.Subscription || 'Subscription'}（已退出登录）`, ZH['{name} (signed out)']);
  ok('an ok verdict has no words (the bar keeps its Resume button)', RA.resumeAccountWords({ ok: true }) === null);
}

console.log('── ⑤ RED control: the old path (no verdict) ⇒ the toast shape ──');
{
  const NO_VERDICT = () => ({ ok: true }); // the base's Resume press: it never asked, it went straight to the create
  const refusing = TABLE.filter(([, id, o]) => !verdict(id, o).ok);
  const red = refusing.filter(([, id, o]) => verdict(id, { ...o, fn: NO_VERDICT }).ok);
  ok(`RED: without the verdict every refusing row (${refusing.length}) goes to the create — none is said in the bar`, red.length === refusing.length && refusing.length === TABLE.length, red.length);
  // the base's ws-create.js line (quoted): `message: 'Account error: ' + e.message` — a red toast that names no door
  const OLD_TOAST = (e) => 'Account error: ' + e.message;
  const oldText = OLD_TOAST(new Error(spawn(B).threw));
  ok(`RED: the old toast for the incident names no door — "${oldText}"`, oldText === 'Account error: subscription not logged in: Account B' && !/Manage agents|Session Properties/.test(oldText));
  const wsCreate = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const line = wsCreate.split('\n').find((l) => l.includes("message: 'Account error: ' + e.message")) || '';
  ok('the last-resort toast (ws-create) now names both doors: Manage agents + Session Properties', gateOf(/log it in again in Manage agents/.test(line)) && verdictOf(/another account in Session Properties/.test(line)), line.trim().slice(0, 200));
  // a NEW conversation has no Session Properties: its words lead to the form it is made in; a create no page made (`_headless`: an automation's) keeps the line above, with the id its caller named
  const fresh = wsCreate.split('\n').find((l) => l.includes('if ((!data.resumeId || formPays) && !ws._headless) {')) || '';
  ok('…a new conversation\'s names the New Session form instead, no Session Properties — and only where a page asked', gateOf(fresh !== '') && verdictOf(/another account in the New Session form/.test(fresh) && !/Session Properties/.test(fresh)) && wsCreate.indexOf(fresh) < wsCreate.indexOf(line), fresh.trim().slice(0, 200));
  // the press census: chat-view's _resumeAndClose asks resumeAccountCheck BEFORE it calls resumeSession
  const pressAsks = (src) => {
    const i = src.indexOf('  _resumeAndClose(');
    const body = i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i));
    const ask = body.indexOf('this.app.resumeAccountCheck('), go = body.indexOf('this.app.resumeSession(');
    return ask > 0 && go > ask && /_showAccountRefusalBar\(v, q\)/.test(body);
  };
  const cv = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  ok('census: the Resume press asks the verdict before the create, and a refusal draws the bar', verdictOf(pressAsks(cv)));
  const planted = cv.replace('this.app.resumeAccountCheck(q)', 'Promise.resolve({ ok: true })');
  ok('census control: a planted press that does not ask is RED', planted !== cv && !pressAsks(planted));
  const sl = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  ok('the two pickers (the chat\'s bar, the terminal\'s) and the billing switcher persist through ONE door (_persistAccountOnCreate)', (sl.match(/this\._persistAccountOnCreate\(/g) || []).length === 2 && gateOf(/this\.app\._persistAccountOnCreate\?\.\(/.test(cv)) && !/const persistOnSuccess = \(ok2, createdMsg\) =>/.test(sl));
}

console.log('── ⑥ planted mutants: the table bites ──');
{
  const src = fs.readFileSync(path.join(REPO, 'src/resume-account.js'), 'utf8').replace("require('./login-expiry.js')", J(path.join(REPO, 'src/login-expiry.js')).replace(/^/, 'require(') + ')');
  const load = (s) => { const f = path.join(tmp, `ra-mutant-${Math.random().toString(16).slice(2)}.cjs`); fs.writeFileSync(f, s); return require(f); };
  const M = [
    ['the wiped reading ignored ⇒ the incident reads never-logged-in', "if ((ls && ls.state === 'logged-out') || (cred && cred.state === 'wiped'))", 'if (false)', () => verdict(B, { fn: mut.resumeAccountVerdict }).why !== 'wiped'],
    ['the pool not put first ⇒ the default leads the picker', "for (const a of rows.filter(isPool).sort(byRoster)) add(a, 'pool');", '', () => verdict(B, { fn: mut.resumeAccountVerdict }).doors[1].to[0].kind !== 'pool'],
    ['the dead login trusted ⇒ expired reads ok', 'if (!ls || loginUsable(ls)) return { ok: true };', 'return { ok: true };', () => verdict(E, { fn: mut.resumeAccountVerdict }).ok],
  ];
  var mut;
  for (const [label, from, to, red] of M) {
    ok(`mutant anchor found: ${label}`, verdictOf(src.includes(from)));
    mut = load(editAnchor(src, from, to, "src/resume-account.js"));
    ok(`RED mutant: ${label}`, verdictOf(red()));
  }
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
