#!/usr/bin/env node
// test-trail-doors — EVERY DOOR WRITES WHO GAVE WHAT, AND BY WHAT RIGHT (the book of decisions, data/trail.jsonl: src/trail.js, src/server/trail.js, src/server/who-acts.js, src/server/grants-store.js).
// The real routes behind the real middlewares, over the real engines of the doors (scripts/team-doors-world.mjs) and one store of the grants that is on the disk. What a line looks like, a beginning and the way back: test-trail.
//   ① each of the fourteen doors through its own route: one act of the person = one line, with who, which device, which door, and what moved from what to what; the same act once more is none
//   ② a level that is raised says from what to what; five people in one Save are one line
//   ③ who: the page, a sign-in, an agent, a job of it, the maintainer's key, a call with no page behind it, a paired frontend, a rule of VibeSpace's own; an agent that hands a page's headers with its token is that agent
//   ④ one of a team lets another one use something: the line leans on the right the giver had, the way back ends at the person, two givers are two lines, and what falls with a taken share says by which it fell
//   ④b a machine that a person removes takes its lists along, and that is that person's act
//   ⑤ a card's answer says which item of For you it answered; a Save that is refused writes nothing
//   ⑥ the word that stands in a row is the door's own as before, so what VibeSpace added beside a person's list is the person's once that list is saved
// Run: node scripts/test-trail-doors.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { linesIn } from './lib/trail-lines.mjs';
process.env.VIBESPACE_TEST_DOORS_ON_DISK = '1';
const W = await import('./team-doors-world.mjs'), { REPO, src, quiet, finish, GM, key, WHO, live, real, grants, tasks, store, teamsNow, T, statusKey, groupsOf, lineageOf, exit, windows, LINK, PROFILE, bk, keeper, SITE, login, logins, FEED, OPS, channels, automation, minted, SECRET, API, sealed, DOORS, cid } = W;
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), TRAIL = src('trail.js'), ACTS = src('server/who-acts.js'), GS = src('server/grants-store.js'), M = mutantCopies('trail-doors', REPO);
/** one file of the product with one thing of it changed */
const cutOf = (file, from, to, name) => M.load(file, anchored(fs.readFileSync(path.join(REPO, file), 'utf8'), from, to, name), name);
const GIVES = src('server/team-gives.js'), { K, partsOf } = TRAIL, who = (w) => `conversation:${WHO[w]}`, C = (w) => ({ kind: 'conversation', key: WHO[w] });

// ── the hub in front of the doors, as server.js has it: the answer behind the landing, then who acts, then the routes ──
GS.install(real);
let n = 0; for (const [, s] of live) s.agentToken = ['vsst', `made-up-${++n}`].join('_');
const JOB = ['jbt', 'made-up-job'].join('_'), token = (w) => live.get(`w-${w}`).agentToken; let signIn = false;
ACTS.wire({ sessions: () => live, idOf: (s) => s.claudeSessionId || null, jobs: () => ({ jobByToken: (t) => (t === JOB ? { id: 'jb-1', of: WHO.lead } : null) }), ownerOf: (j) => j.of, signIn: () => signIn, login: () => ({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1' }), keyOf: (t) => (src('automation-keys.js').isMaintainerToken(t) ? 'maintainer' : null) });
const express = require('express'), app = express(); app.use(express.json()); app.use('/api', GS.answerAfterLanding); app.use('/api', ACTS.middleware);
const HOST = { id: 'host-1', name: 'Box', transport: 'ssh' }, cards = new Map(), userTodos = { add: (sk, it) => { const id = `fy-${cards.size + 1}`; cards.set(id, { ...it, id, status: 'open', sessionKey: sk }); return cards.get(id); }, get: (id) => cards.get(id) || null, setStatus: (id, status) => { cards.get(id).status = status; }, resolve() { }, openItems: () => [...cards.values()].filter((x) => x.status === 'open') };
src('routes/connections.js').registerConnectionRoutes(app, { store: { readable: () => true, get: (id) => (id === LINK ? { id, label: 'Gate' } : null), list: () => ({ connections: [] }) }, serverSetting: (k) => k === 'connections.cliLogins', getGrants: () => grants, activeSessions: live });
src('server/exit-routes.js').create({ app, rootDir: REPO, AGENT_BIN_DIR: REPO, activeSessions: live, auth: null, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll() { }, integrationEnabled: () => true, unpairDialDevice() { }, hosts: { list: () => [HOST], get: () => HOST }, getExitProxy: () => exit, getMounts: () => null, getPortForwards: () => null });
const desktop = src('routes/desktop-apps.js'), browser = src('routes/browser-trace.js'), chats = src('routes/channels.js');
desktop.setup({ keeper: { get: (id) => (id === 'win-1' ? { id, label: 'App', state: 'ready' } : null), listApps: () => [] }, windowEngine: windows, serverSetting: () => undefined, activeSessions: live }); app.use(desktop.router || desktop);
browser.setup({ keeper, activeSessions: live, keyForPickedSession: async (id) => ({ ok: true, key: live.get(id)._browserKey }) }); app.use(browser.router || browser);
const raw = Object.assign(Object.create(channels), { apiAccounts: () => [{ id: FEED, kind: 'fake', label: 'Made up' }] }); raw.rawApi = src('server/channel-api.js').create({ dataDir: W.sub('raw'), engine: raw, now: () => Date.now() });
chats.setup({ getEngine: () => raw, getGroups: () => null, activeSessions: live, serverSetting: () => undefined }); app.use(chats.router || chats);
const jobAsks = src('server/vault-job-door.js').create({ vault: W.keyVault, grants: () => grants, userTodos, nameOf: () => 'Conversation lead', log() { } });
src('routes/vault.js').registerVaultRoutes(app, { vault: { ...W.keyVault, facts: () => ({ state: 'unlocked' }) }, activeSessions: live, logins, contents: { windowFacts: () => ({ open: true }) }, run: { useGrants: sealed }, jobAsks });
src('routes/automation.js').registerAutomationRoutes(app, { engine: automation, callerOf: () => null });
src('server/task-groups-wiring.js').mountRoutes({ app, tasks, taskFanout: { mark: () => ({}) }, activeSessions: live, sameToken: src('pairing-token.js').sameToken, serverSetting: () => undefined, sessionStatusKey: statusKey, spendGuard: null });
const signs = src('server/sign-in-notice.js').create({ userTodos, grants: () => grants, log() { } }); src('routes/sign-in-notice.js').register(app, { engine: signs, activeSessions: live });
const mayUse = src('server/may-use.js').create({ activeSessions: live, sessionKeyOf: statusKey, grants, log() { }, doors: { channels: () => channels, browser: () => keeper, logins, vaultUse: () => sealed, automation, exits: () => exit, windows: () => windows } }), names = Object.fromEntries(Object.keys(WHO).map((w) => [w, `Conversation ${w}`]));
const shares = { grants: () => grants, teams: teamsNow, answers: (f) => mayUse.answersOf(f), groupName: () => 'Harbour works', doors: { channels: () => channels, vault: () => sealed, connections: () => ({ get: (id) => ({ id, label: 'Gate' }) }), keyOfGrant: (id, how) => automation.keyOfGrant(id, how) }, vault: () => ({ blocked() { } }) };
src('routes/team-agent.js').registerTeamAgentRoutes(app, { acts: src('server/team-acts.js').create({ tasks: () => store, sessions: () => live, keyOf: (s) => key(s.claudeSessionId), shares, log() { } }), callerOf: (t) => { const hit = [...live].find(([, s]) => s.agentToken === t); return hit ? { sessionKey: key(hit[1].claudeSessionId), conversationId: hit[1].claudeSessionId } : null; } });
const server = http.createServer(app); await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
const PAGE = { 'sec-fetch-site': 'same-origin', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36' }, bearer = (t) => ({ authorization: `Bearer ${t}` });
/** one request of whoever has these headers → { status, …its answer } */
const call = (method, url, body, headers = PAGE) => new Promise((yes, no) => {
  const text = body === undefined ? '' : J(body), r = http.request({ host: '127.0.0.1', port: server.address().port, method, path: url, headers: { ...headers, 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) } }, (res) => { let all = ''; res.on('data', (d) => { all += d; }); res.on('end', () => { let o = {}; try { o = JSON.parse(all); } catch { o = { text: all.slice(0, 200) }; } yes({ http: res.statusCode, ...o }); }); });
  r.on('error', no); r.end(text);
});
let seen = 0;
/** the lines since the last look */
const fresh = () => { const all = linesIn(real).filter((l) => l.n > seen); if (all.length) seen = all[all.length - 1].n; return all; };
/** what a line says, in short: [who, the door, [head, resource, principal, from, to] of each thing] */
const short = (l) => [l.by.kind === 'person' ? `${l.by.id}, ${l.by.name}` : l.by.id || l.by.said, l.via, l.sets.map((s) => { const p = partsOf(s.k); return [p.head, p.door, p.resource, p.who, s.from, s.to]; })];
const ME = 'local, Chrome, Windows', stampAt = (d, r) => src('grant-save.js').rowStamp(real.rowsFor(d, r)[0] || null), said = (r) => ({ http: r.http, code: r.code, error: r.error }), byOf = (l) => (l.by.kind === 'hub' ? l.by.id : l.by.kind); fresh();

console.log('① each door through its own route');
const saw = new Set();
/** `go` is one act of the person by a route: one line, that says these sets (`again`: the same once more, which is none) */
async function door(name, go, via, want, { again = null, more = null } = {}) {
  const r = await go(), l = fresh(), s = l.length === 1 ? short(l[0]) : null; for (const x of s ? s[2] : []) saw.add(x[1]);
  ok(r.http === 200 && !!s && s[0] === ME && s[1] === via && same(s[2], want) && (!more || more(l[0], r)), `① ${name}: one act of the person is one line: who, by which door, and what moved from what to what`, { ...said(r), lines: l.map(short) });
  if (again) { const r2 = await again(), then = fresh(); ok(then.length === 0, `① ${name}: …the same once more moves nothing, and is no line`, { ...said(r2), lines: then.map(short) }); }
  return r;
}
/** a row that stands before a scene begins, not of the scene */
const stands = (d, r, row) => { const x = real.set(d, r, row, 'user'); if (!x.ok) throw new Error(`NOT FORMED: ${d} ${r}: ${x.code} ${x.error}`); fresh(); };
const link = (w, more = {}) => call('PUT', `/api/connections/${LINK}/grant`, { to: w.map(C), except: [], base: stampAt('connection', LINK), ...more }), lent = (use) => call('PATCH', '/api/hosts/host-1/exit-access', { use, base: exit.view('host-1').base });
const access = (list, more = {}, headers = PAGE) => call('PUT', `/api/channels/adapters/${FEED}/access`, { access: list.map(([w, authority]) => ({ principal: { kind: 'agent', id: WHO[w] }, authority })), base: reads(), ...more }, headers), reads = () => { const g = channels.adapterView(channels.adapterRecords().adapters.find((r) => r.id === FEED)).accountGrain || { access: [], watchers: [] }; return src('channel-filter.js').grainStamp({ access: g.access, watchers: g.watchers }); };
const ACCOUNT = `account:${FEED}`, TITLE = `${SITE}#bob`;
{
  await door('exit', () => lent({ mode: 'only', who: [{ kind: 'session', session: 'w-out' }] }), 'api/hosts', [['grant', 'exit', 'host-1:use', who('out'), null, true]], { again: () => lent({ mode: 'only', who: [{ kind: 'session', session: 'w-out' }] }) });
  await door('connection', () => link(['out']), 'api/connections', [['grant', 'connection', LINK, who('out'), null, true]], { again: () => link(['out']) });
  await door('connection, one left out', () => link([], { to: [{ kind: 'everyone' }], except: [C('out')] }), 'api/connections', [['grant', 'connection', LINK, 'everyone', null, true], ['grant', 'connection', LINK, who('out'), true, null], ['except', 'connection', LINK, who('out'), null, true]]);
  await door('window', () => call('POST', '/api/desktop/apps/win-1/reach', { principal: { kind: 'session', id: WHO.out } }), 'api/desktop', [['grant', 'window', 'win-1', who('out'), null, { origin: 'user' }]]);
  await door('window, taken back', () => call('DELETE', '/api/desktop/apps/win-1/reach', { principal: { kind: 'session', id: WHO.out } }), 'api/desktop', [['grant', 'window', 'win-1', who('out'), { origin: 'user' }, null]]);
  await door('browser-profile', () => call('PATCH', `/api/browser/profiles/${PROFILE}`, { use: { mode: 'only', who: [{ kind: 'session', session: 'w-out' }] }, base: src('browser-profiles.js').useStamp(keeper.profile(PROFILE)) }), 'api/browser', [['grant', 'browser-profile', PROFILE, who('out'), null, true], ['grant', 'browser-profile', PROFILE, 'everyone', true, null]]);
  await door('browser-login', () => call('POST', '/api/vault/web-logins/grants', { name: login('bob'), scope: 'this-account', subject: `session:${WHO.out}` }), 'api/vault', [['grant', 'browser-login', TITLE, who('out'), null, true]]);
  await door('browser-login, taken back', () => call('POST', '/api/vault/web-logins/ungrant', { resource: TITLE, principal: who('out') }), 'api/vault', [['grant', 'browser-login', TITLE, who('out'), true, null]]);
  await door('vault-use', () => call('POST', '/api/vault/use-grants', { id: SECRET, to: [{ ...C('out'), hosts: [API] }], except: [], rev: sealed.publicFor(SECRET).rev, page: 'p1' }), 'api/vault', [['grant', 'vault-use', SECRET, who('out'), null, { scopes: [{ host: API, source: 'owner' }] }]], { more: (l) => !/"mac"|"sig"/.test(J(l)) });
  await door('vault-use, taken back', () => call('POST', '/api/vault/use-grants/revoke', { id: SECRET, principal: who('out') }), 'api/vault', [['grant', 'vault-use', SECRET, who('out'), { scopes: [{ host: API, source: 'owner' }] }, null]]);
  stands('vault-job', SECRET, { to: [{ ...C('lead'), jobs: ['jb-0000aaaa', 'jb-0000bbbb'] }] }); await door('vault-job', () => call('POST', '/api/vault/job/revoke', { entry: SECRET, job: 'jb-0000aaaa' }), 'api/vault', [['grant', 'vault-job', SECRET, who('lead'), { jobs: ['jb-0000aaaa', 'jb-0000bbbb'] }, { jobs: ['jb-0000bbbb'] }]]);
  await door('channel-reach', () => access([['out', 'draft']]), 'api/channels', [['grant', 'channel-reach', ACCOUNT, who('out'), null, { authority: 'draft' }]]);
  await door('channel-watch', () => call('PUT', `/api/channels/adapters/${FEED}/watchers`, { watchers: [{ principal: { kind: 'agent', id: WHO.out }, mode: 'all' }], base: reads() }), 'api/channels', [['grant', 'channel-watch', ACCOUNT, who('out'), null, { notify: 'wake', mode: 'all', digestMinutes: 30, dailyWakeCap: 40 }]]);
  await door('channel-watch, taken back', () => call('PUT', `/api/channels/adapters/${FEED}/watchers`, { watchers: [], base: reads() }), 'api/channels', [['grant', 'channel-watch', ACCOUNT, who('out'), { notify: 'wake', mode: 'all', digestMinutes: 30, dailyWakeCap: 40 }, null]]);
  await door('channel-api', () => call('PUT', `/api/channels/api/${FEED}/grants`, { grants: [{ principal: { kind: 'agent', id: WHO.out }, tier: 'read' }], base: channels.apiStampOf(FEED) }), 'api/channels', [['grant', 'channel-api', FEED, who('out'), null, { tier: 'read' }]]);
}
const KEY3 = minted('Evening runs'); fresh(); let G3 = null;
{
  const r = await call('POST', `/api/automation/keys/${KEY3}/grants`, { subjects: [`session:${WHO.out}`], reach: 'opened' }), l = fresh(); G3 = r.added && r.added[0] && r.added[0].id; const s = l.map(short); for (const x of s.flatMap((y) => y[2])) saw.add(x[1]);
  ok(r.http === 200 && l.length === 1 && s[0][0] === ME && s[0][1] === 'api/automation' && s[0][2].some((x) => same(x.slice(0, 5), ['grant', 'automation-key-use', G3, who('out'), null])), '① automation-key-use: a key given to one conversation is one line', { ...said(r), s });
  const stamp = () => automation.list().keys.find((k) => k.id === KEY3).grants.find((g) => g.id === G3).stamp, r2 = await call('POST', `/api/automation/grants/${G3}/reach`, { reach: 'instance', base: stamp() }), l2 = fresh(), s2 = l2.map(short); for (const x of s2.flatMap((y) => y[2])) saw.add(x[1]);
  ok(r2.http === 200 && l2.length === 1 && s2[0][0] === ME && s2[0][2].length > 0 && s2[0][2].every((x) => x[1] === 'automation-key-reach' && x[2] === G3), '① automation-key-reach: how far it reaches is one line', { ...said(r2), s2 });
  const r3 = await call('DELETE', `/api/automation/grants/${G3}`), l3 = fresh(), s3 = l3.map(short); ok(r3.http === 200 && l3.length === 1 && s3[0][2].every((x) => x[5] === null) && same([...new Set(s3[0][2].map((x) => x[1]))].sort(), ['automation-key-reach', 'automation-key-use']), '① …taken back, both go in one line', { ...said(r3), s3 });
  await door('group-visibility', () => call('PATCH', `/api/tasks/${T}`, { externalVisibility: 'messageable' }), 'api/tasks', [['grant', 'group-visibility', T, `group:${T}`, null, { level: 'messageable' }]], { again: () => call('PATCH', `/api/tasks/${T}`, { externalVisibility: 'messageable' }) });
  // the sign-in card: the ask is the agent's, the answer the person's; the item of For you is said
  const v = signs.verdict({ conversationKey: WHO.out, conversationKeys: [WHO.out], sessionKey: key(WHO.out), name: names.out }, { tool: 'Bash', kind: 'ssh', file: '~/.ssh/id_ed25519', act: 'name' }), card = [...cards.values()].pop(); if (v.decision !== 'deny' || !card) throw new Error('NOT FORMED: the sign-in ask');
  await door('sign-in-place', () => call('POST', `/api/sign-in-notices/asks/${card.action.askId}`, { answer: 'always' }), 'api/sign-in-notices', [['grant', 'sign-in-place', 'ssh', who('out'), null, true]], { more: (l) => l.how === 'card' && l.ask === card.id });
  await door('sign-in-place, taken back', () => call('DELETE', `/api/sign-in-notices/always/ssh?conversation=${WHO.out}`), 'api/sign-in-notices', [['grant', 'sign-in-place', 'ssh', who('out'), true, null]]);
  ok(same([...saw].sort(), [...GM.DOORS].sort()), 'every door of the grants was gone through', { missing: GM.DOORS.filter((d) => !saw.has(d)) });
}

console.log('② a level, and five in one Save');
{
  const may = await call('PUT', `/api/channels/adapters/${FEED}`, { policy: 'direct', base: null }), quietly = fresh().length, send = await access([['out', 'send']]), l = fresh(); ok(may.http === 200 && quietly === 0 && send.http === 200 && l.length === 1 && same(short(l[0])[2], [['grant', 'channel-reach', ACCOUNT, who('out'), { authority: 'draft' }, { authority: 'send' }]]), '② one that may write drafts may send now: from what to what', { ...said(send), l: l.map(short) });
  const five = [1, 2, 3, 4, 5].map((x) => ({ kind: 'conversation', key: `${String(x + 4).repeat(8)}-0000-4000-8000-000000000000` })), r = await link([], { to: five, removeExcept: [who('out')] }), f = fresh(); ok(r.http === 200 && f.length === 1 && f[0].sets.filter((s) => s.to === true).length === 5 && f[0].sets.length === 7, '② five in one Save, and the two that it took off: one line', { ...said(r), f: f.map(short) });
}

console.log('③ who');
{
  const only = (r) => { const l = fresh(); return { ...said(r), n: l.length, who: l.map((x) => [byOf(x), x.by.kind === 'hub' ? undefined : x.by.id, x.by.name, x.by.job, x.by.said].map((y) => y ?? '').join('|')), via: l[0] && l[0].via }; }, G2 = tasks.create({ title: 'A group of no team' }).id, seen2 = async (level, headers) => only(await call('PATCH', `/api/tasks/${G2}`, { externalVisibility: level }, headers));
  const none = await seen2('visible', {}), agent = only(await access([['out', 'draft']], {}, bearer(token('one')))), job = only(await access([['out', 'draft'], ['two', 'draft']], {}, bearer(JOB))), page = only(await access([['out', 'draft']], {}, { ...PAGE, ...bearer(token('one')) }));
  ok(none.http === 200 && none.n === 1 && none.who[0] === 'unknown||||user: no page behind it' && none.via === 'api/tasks' && real.trail.health().unknown.doors['api/tasks'] === 1, '③ a call with no page behind it, on a hub that asks for no sign-in: nobody that is known, never the person; the door is named and counted', none);
  ok(agent.http === 200 && same(agent.who, [`agent|${WHO.one}|${names.one}||`]) && same(job.who, [`agent|${WHO.lead}|${names.lead}|jb-1|`]) && same(page.who, agent.who), '③ an agent by its own token, a background job by the conversation it is of, and an agent that says a page\'s words beside its token', { agent, job, page });
  const later = cutOf('src/server/who-acts.js', 'if (/^(?:vsst_|jbt_)/.test(token)) return bearerOf(token);', '', 'no-token-first').ofReq({ headers: { host: 'x', ...PAGE, ...bearer(token('one')) }, body: null }); ok(later.kind === 'unknown', '③ RED (the token is not asked first): the same agent is nobody that is known', later);
  const maker = await seen2('messageable', bearer(['vsmk', 'made-up'].join('_'))), other = await seen2('visible', bearer('something-else')); ok(maker.who[0] === 'key|maintainer|||' && other.who[0] === 'unknown||||agent: a token of another kind', '③ the maintainer\'s key, and a token of another kind', { maker, other });
  signIn = true; const cookie = { ...PAGE, cookie: 'vs_token=abc123' }, h = src('auth.js').Auth.signInHandle({ headers: cookie }), signed = await seen2('messageable', cookie), bare = await seen2('visible', PAGE); signIn = false;
  ok(!!h && signed.who[0] === `person|${h}|Safari, iOS||` && bare.who[0] === 'unknown||||user: no sign-in', '③ where a sign-in is asked for: that sign-in, and the device it signed in with', { h, signed, bare });
  // a rule of VibeSpace's own beside a person's press, and out of any request
  stands('exit', 'host-1:run', { to: [{ kind: 'everyone' }], except: [C('lead')] }); ACTS.as(ACTS.program('w-lead', live.get('w-lead')), () => real.leaveOutAlong(WHO.lead, cid(9), 'window-went-on', { here: 'claude' })); const along = fresh(), k = K.except('exit', 'host-1:run', who('lead'));
  ok(along.length >= 1 && along.every((x) => byOf(x) === 'left-out-along') && along.some((x) => x.under.includes(k)), '③ who is left out goes on being left out under another id: by the rule, on the word that it goes along with', along.map((x) => [byOf(x), x.under]));
  ACTS.as(ACTS.program('w-out', live.get('w-out')), () => real.set('exit', 'host-1:run', { to: [], except: [C('lead')], removeExcept: [`conversation:${cid(9)}`] }, 'agent')); const prog = fresh(); ok(prog.length === 1 && prog[0].by.kind === 'program' && prog[0].by.id === WHO.out, '③ …and what the agent program did, where nobody pressed', prog.map(short));
}

console.log('④ one of a team lets another one use it');
const team = (verb, w, body) => call('POST', `/api/agent/team/${verb}`, body, bearer(token(w))), WHAT = 'exit:host-1:use', kOf = (p) => K.grant('exit', 'host-1:use', p), place = (w, from) => `member:${T} ${WHO[w]} ${WHO[from]}`;
/** the way back of one right, in short */
const back = async (k) => { const a = await real.trail.ask('walk', { key: k }); return a.ok ? a.steps.map((s) => s.none || (s.line.by.kind === 'hub' ? s.line.by.id : s.line.by.name)) : a; };
{
  await lent({ mode: 'only', who: [{ kind: 'session', session: 'w-lead' }, { kind: 'session', session: 'w-one' }] }); const first = fresh();
  const a = await team('give', 'lead', { member: names.two, what: WHAT }), la = fresh(), b = await team('give', 'one', { member: names.two, what: WHAT }), lb = fresh();
  ok(a.http === 200 && la.length === 1 && la[0].by.id === WHO.lead && la[0].via === 'agent/team' && same(la[0].sets, [{ k: kOf(place('two', 'lead')), from: null, to: true }]) && same(la[0].under, [kOf(who('lead'))]), '④ the lead lets a member use it: by the lead, on what the person gave the lead', { ...said(a), la });
  ok(b.http === 200 && lb.length === 1 && lb[0].by.id === WHO.one && same(lb[0].sets.map((s) => s.k), [kOf(place('two', 'one'))]) && same(lb[0].under, [kOf(who('one'))]), '④ another member lets the same one use it too: a line of its own, on what that one has', { ...said(b), lb });
  ok(same(await back(kOf(place('two', 'lead'))), [names.lead, 'Chrome, Windows']) && first.length === 1, '④ the way back goes from the share to its giver, and from there to the person', await back(kOf(place('two', 'lead'))));
  const t = await team('take', 'one', { member: names.two, what: WHAT }), lt = fresh(); ok(t.http === 200 && lt.length === 1 && lt[0].by.id === WHO.one && same(lt[0].sets, [{ k: kOf(place('two', 'one')), from: true, to: null }]) && same(await back(kOf(place('two', 'lead'))), [names.lead, 'Chrome, Windows']), '④ one of the two takes its own back: the other one\'s stays, and so does its way back', { ...said(t), lt });
  // the person takes the lead off the list: what hung on that goes too, and that is nobody's press
  await lent({ mode: 'only', who: [{ kind: 'session', session: 'w-lead' }] }); fresh(); const c = await team('give', 'two', { member: names.one, what: WHAT }), lc = fresh(); real.onChange(GIVES.create({ where: () => null, memberOf: () => null, called: String, ...shares, log() { } }).below(() => { }));
  const d = await lent({ mode: 'only', who: [{ kind: 'session', session: 'w-out' }] }); await new Promise((go) => { setTimeout(go, 20); }); const ld = fresh(), fell = ld.filter((x) => byOf(x) === 'share-fell');
  ok(c.http === 200 && lc.length === 1 && same(lc[0].under, [kOf(place('two', 'lead'))]) && d.http === 200 && ld[0].by.kind === 'person' && same(ld[0].sets, [{ k: kOf(who('out')), from: null, to: true }, { k: kOf(who('lead')), from: true, to: null }]), '④ a member lets another one use what was shared with it: on that share. Then the person takes the first of them off', { c, lc, d, ld });
  ok(same(fell.flatMap((x) => x.sets.map((s) => s.k)).sort(), [place('two', 'lead'), place('one', 'two')].map(kOf).sort()) && fell.every((x) => x.sets.every((s) => s.to === null) && x.under.includes(kOf(who('lead')))), '④ …and what hung on it falls, by the rule, on what the person took away', ld.map((x) => [byOf(x), x.sets, x.under]));
  const dumb = cutOf('src/server/team-gives.js', 'TRAIL.saying({ under }, () => (x.door', 'TRAIL.saying({}, () => (x.door', 'its-right-unsaid').create({ where: (c0) => ({ ok: true, tk: store, T, raw: store.get(T), team: store.ledOf(T), here: store.get(T).sessions, me: c0.sessionKey }), memberOf: (_w, word) => ({ ok: true, key: word }), called: String, ...shares, log() { } });
  await lent({ mode: 'only', who: [{ kind: 'session', session: 'w-lead' }] }); fresh(); await dumb.give({ member: key(WHO.one), what: WHAT }, { sessionKey: key(WHO.lead) }); const ln = fresh(), end = await back(kOf(place('one', 'lead'))); ok(ln.length === 1 && ln[0].under.length === 0 && !end.includes('Chrome, Windows'), '④ RED (the giver does not say by which right): the way back ends at the share, and never reaches the person', { ln, end });
}

console.log('④b a machine that is removed');
{
  const PRESSER = ACTS.ofFrontend({ id: 'local', name: 'Chrome, Windows' }), list = exit.hosts.list, away = (fn) => { fresh(); exit.hosts.list = () => []; fn(); exit.hosts.list = list; return fresh(); };
  stands('exit', 'host-1:use', { to: [C('one'), C('out')], except: [C('two')], removePlaces: true }); const gone = away(() => ACTS.as(PRESSER, () => exit.pruneLists(), 'api/hosts')); stands('exit', 'host-1:use', { to: [C('one')], except: [] }); const alone = away(() => exit.pruneLists());
  ok(gone.length === 1 && gone[0].by.kind === 'person' && gone[0].how === 'machine-removed' && gone[0].sets.every((x) => x.to === null) && [who('one'), who('out')].every((p) => gone[0].sets.some((x) => x.k === kOf(p))) && alone.length === 1 && byOf(alone[0]) === 'machine-removed', '④b a person removes a machine: its lists go by that person, with the word for it. One that is gone from the list with nobody there is VibeSpace\'s own step', { gone, alone });
}

console.log('⑤ a card, and what is refused');
{
  const mute = cutOf('src/server/sign-in-notice.js', "TRAIL.saying({ ask: rec.todoId, how: 'card' }, () => g.set(DOOR, rec.kind, { to, except: was.except || [] }, by))", 'g.set(DOOR, rec.kind, { to, except: was.except || [] }, by)', 'the-card-unsaid').create({ userTodos, grants: () => grants, log() { } }); mute.verdict({ conversationKey: WHO.two, conversationKeys: [WHO.two], sessionKey: key(WHO.two), name: names.two }, { tool: 'Bash', kind: 'ssh', file: '~/.ssh/id_ed25519', act: 'name' }); const asked2 = [...cards.values()].pop(); await mute.answer(asked2.action.askId, 'always'); const [dumb] = fresh();
  ok(!!dumb && dumb.ask === undefined, '⑤ RED (the answer does not say its item): the line is there, and nobody can tell which question it answered', dumb);
  const rq = await channels.request(W.asker('one'), FEED, W.NEWS, 'to answer the thread'); if (!rq.ok) throw new Error(`NOT FORMED: the ask for a chat: ${rq.code}`); fresh(); const yes = await call('POST', `/api/channels/reach-requests/${rq.request.id}/approve`, {}), l = fresh();
  ok(yes.http === 200 && l.length === 1 && l[0].by.kind === 'person' && l[0].how === 'card' && l[0].ask === 't' && partsOf(l[0].sets[0].k).resource === `conversation:${FEED}/${W.NEWS}#request`, '⑤ the person allows what an agent asked for: by the person, and which item of For you it answers', { ...said(yes), l });
  const stale = await link(['one'], { base: 'another list' }), forbidden = await call('PUT', `/api/connections/${LINK}/grant`, { to: [C('one')], base: null }, bearer(token('one'))); ok(stale.http === 409 && forbidden.http === 403 && fresh().length === 0, '⑤ a Save that is refused, and an agent at a person\'s door, write nothing', [said(stale), said(forbidden)]);
}

console.log('⑥ the word in the row');
{
  const all = { to: [{ kind: 'everyone' }] }; signIn = true; const cookie = { ...PAGE, cookie: 'vs_token=abc123' };
  stands('connection', LINK, { ...all, except: [C('lead')], removeExcept: (real.rowsFor('connection', LINK)[0] || { except: [] }).except.map(GM.principalKey) }); real.leaveOutAlong(WHO.lead, cid(8), 'window-went-on', { here: 'claude' }); const marked = real.laidOnes().some((x) => x.key === cid(8));
  const r = await call('PUT', `/api/connections/${LINK}/grant`, { ...all, except: [C('lead'), { kind: 'conversation', key: cid(8) }, C('out')], base: stampAt('connection', LINK) }, cookie), row = real.rowsFor('connection', LINK)[0], l = fresh().filter((x) => x.by.kind === 'person'); signIn = false;
  ok(marked && r.http === 200 && row.by === 'user' && !row.except.some((e) => e.along) && !real.laidOnes({ only: { door: 'connection', resource: LINK } }).length, '⑥ the row keeps the word of its door, so whom VibeSpace left out beside the person\'s list is the person\'s own once that list is saved', { ...said(r), row });
  ok(l.length === 1 && l[0].by.id !== 'local' && same(l[0].sets.map((s) => s.k), [K.except('connection', LINK, who('out'))]), '⑥ …and the line has the sign-in, and only what moved', l);
}
// (6) nobody at a door is somebody: the walk above left a line without a name only where its legs asked for one (test-architecture §116, rule 7)
const nobodys = Object.fromEntries(Object.entries(real.trail.health().unknown.doors).filter(([d]) => /^(?:api|agent|ws)[/:]/.test(d))); ok(same(nobodys, { 'api/tasks': 3 }), 'every door through its own route names whoever acted; the three lines that name nobody are the three calls of ③ that had nobody behind them', real.trail.health().unknown);
const health = real.trail.health(); ok(health.odd === 0 && health.lost.total === 0 && health.strange.length === 0, 'no line that could not be made, none lost, no word of a writer that nobody has judged', health);
await finish(); server.close(); server.closeAllConnections();
report();
