#!/usr/bin/env node
// lane bl-design (row B-6631, the owner 2026-12-30: «a new pool begins empty and is of no use until somebody is in it; pools that exist stay as they are»): in one process, the real accounts store, the real routes and the real create (lib/key-world.mjs).
//   ① IT BEGINS EMPTY at the page's own door, and with a body that says nothing of members; `null` is still «all of them»; a list is that list. An empty pool serves nobody: no member, no candidate, no current one, no login of its own
//   ② POOLS THAT EXIST STAY: one with no list (all), one with a list, and one whose record holds an EMPTY list from an older release, which has always read as «all»
//   ③ «NOBODY» IS A NAME ON THE RECORD, never an empty list: the release's own reader of the same file finds nobody either (RED: a record that says `[]` would let every subscription pay there)
//   ④ EVERY CHOOSER REFUSES IT, by its own words: a start, a resume, the star, the page's own judge of an account (the Resume bar, the Fork dialog)
//   ⑤ THE FIRST MEMBER makes it a pool like any other: it takes the default link, a conversation starts on that member; a stale form over it is refused; its last member cannot be taken out
//   ⑦ ITS LAST ACCOUNT IS REMOVED: it is empty like one that began so, the page says so before the press, and it is no default any more; the record keeps the name, so the account that an import brings back is in it again
//   ⑥ «PUT IT INTO…» ON THE ACCOUNT'S OWN LINE puts the first one in, on the page's real code over the real route (it said «is in now» and sent nothing: an empty list read as «all of them»)
// Run: node scripts/test-empty-pool.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';
import { keyWorld, serve, require, REPO } from './lib/key-world.mjs';

const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('empty-pool', REPO);
const W = await keyWorld('emptypool'), { am } = W, a1 = W.sub('First'), a2 = W.sub('Second'), out = W.sub('Out', { signed: false }), rowOf = (id) => am.list().accounts.find((a) => a.id === id);
const ENGINE = { clearSealedOrders() { }, turnsNow: () => null };
const S = await serve((app) => require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app, rootDir: W.DATA, HOST: '127.0.0.1', CLAUDE_CMD: 'claude-must-not-run', NODE_CMD: process.execPath, activeSessions: new Map(), auth: { requireAuth: (q, r, n) => n() }, engine: ENGINE, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => '', getAccounts: () => am, getHosts: () => ({ list: () => [] }), getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null }));

console.log('① it begins empty');
const made = (await S.call('POST', '/api/accounts/pool', { name: 'Weekend', members: [] })).body, id = made.id;
{
  const bare = (await S.call('POST', '/api/accounts/pool', { name: 'Bare' })).body, all = (await S.call('POST', '/api/accounts/pool', { name: 'All', members: null })).body, two = (await S.call('POST', '/api/accounts/pool', { name: 'Two', members: [a1, a2] })).body;
  ok(made.success === true && made.current === null && J(rowOf(id).members) === '[]' && J(rowOf(bare.id).members) === '[]', 'the page\'s own ask, and one that says nothing of members: a pool that nobody is in', [made, rowOf(id).members]);
  ok(rowOf(all.id).members === null && am.poolMembers(all.id).length === 2 && J(am.poolMembership(two.id)) === J([a1, a2]) && !!all.current && !!two.current, '`null` is all of them, and a list is that list, as before', [all, two]);
  ok(am.nobodyIn(id) && !am.nobodyIn(all.id) && !am.nobodyIn(two.id) && am.poolMembers(id).length === 0 && am.poolMembership(id).length === 0 && am.poolRoster(id).length === 0 && !am.isPoolMember(id, a1) && am.poolCurrent(id) === null && !am.poolsListing(a1).includes(id) && !am.poolsWithMember(a1).some((p) => p.id === id), 'nobody can be placed through it: no member, no candidate, no current one; no account counts itself in it');
  ok(rowOf(id).memberOptions.length === 0 && rowOf(id).loggedIn !== true && am.poolLoginState(id).members.length === 0, 'its row says so, and no sign-in is asked for it', rowOf(id));
  ok(W.pushed.some((l) => (l.accounts || []).some((a) => a.id === id && J(a.members) === '[]')), 'the other pages hear of it');
  const odd = await S.call('POST', '/api/accounts/pool', { name: 'Odd', members: 'all' }); ok(odd.status === 400 && !am.list().accounts.some((a) => a.name === 'Odd'), 'what is no list is refused, and no pool is left behind', odd.body);
  const All = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'const begins = Array.isArray(members) && !members.length;', 'const begins = false; if (Array.isArray(members) && !members.length) members = null;', 'an empty list taken for all'), 'all'), W2 = await keyWorld('emptypool-all', { Mods: { accounts: All } }); W2.sub('Payer'); const p = W2.am.createPool({ name: 'P', members: [] });
  ok(W2.am.poolMembers(p.id).length === 1 && !!p.current, 'RED (an empty list taken for «all»): somebody pays whom nobody picked', p);
}

console.log('② pools that exist stay');
{
  const old = am.createPool({ name: 'Old', members: null }).id, listed = am.createPool({ name: 'Listed', members: [a1] }).id; am.get(old).members = [];   // (as an older release may have written it)
  ok(!am.nobodyIn(old) && am.poolMembers(old).length === 2 && rowOf(old).members === null, 'a record with an empty list is «all», as in every release, and its row says so in the one word for it', rowOf(old).members);
  ok(J(rowOf(listed).members) === J([a1]) && am.poolMembers(listed).length === 1, 'a list stays that list');
}

console.log('③ «nobody» is a name on the record');
{
  await am._writer?.durable?.(am._file).catch(() => { }); const raw = JSON.stringify(am.get(id).members), names = am.get(id).members; ok(names.length === 1 && !am.get(names[0]), 'the record names somebody who is no account', raw);
  // the release's own rule, in its own words (src/accounts.js of 2.369.467), over that record
  const release = (a) => { const all = am._state.accounts.filter((x) => am._acctType(x) === 'subscription' && am._acctBackend(x) === 'claude'); return (Array.isArray(a?.members) && a.members.length ? all.filter((x) => a.members.includes(x.id)) : all).map((x) => x.name); };
  ok(release(am.get(id)).length === 0, 'a hub that is taken back to the release finds nobody in it either', release(am.get(id))); ok(release({ members: [] }).length === 3, 'RED (a record that says «[]»): there, every subscription would be in it');
  ok(!J(am.list()).includes(J(names[0])), 'and that name is on no page', names);
}

console.log('④ every chooser refuses it');
{
  const x = await W.start({ accountId: id }), y = await W.start({ accountId: id, resume: true, resumeId: 'conv-made-up-2', ignoreNoConvo: true });
  ok(x.spawned.length === 0 && x.err && x.err.code === 'pool_empty' && x.err.i18n.params.pool === 'Weekend' && /Weekend/.test(x.err.message), 'a start names it, and starts on nobody else', x.err); ok(y.spawned.length === 0 && y.err && y.err.code === 'pool_empty', 'a resume too', y.err);
  const star = await S.call('POST', '/api/accounts/default', { id, backend: 'claude' }); ok(star.status !== 200 && star.body.code === 'pool_empty' && am.list().defaultAccountId === null, 'no star on it: new conversations stay where they were', star.body);
  const RA = require(path.join(REPO, 'src/resume-account.js')), v = RA.resumeAccountVerdict({ pinned: { account: id, backend: 'claude' }, accounts: am.list().accounts, defaults: { machineLogin: { loggedIn: true } } }), w = RA.resumeAccountWords(v);
  ok(v.why === 'pool-empty' && /Nobody is in the pool “Weekend” yet/.test(w.sentence) && w.relogin === 'Open Weekend in Manage agents' && !v.doors.find((d) => d.kind === 'switch').to.some((c) => am.nobodyIn(c.id)), 'the bar says it, and offers no pool that nobody is in', [w, v.doors]);
  const Loose = M.load('src/accounts.js', anchored(read('src/accounts.js'), '      if (this.nobodyIn(id)) throw emptyPool(a);   // (row B-6631) refused by its own words, before any road that would look for somebody else to pay\n', '', 'a start that does not ask whether anybody is in it'), 'loose'), W3 = await keyWorld('emptypool-loose', { Mods: { accounts: Loose } }); W3.sub('One'); const p = W3.am.createPool({ name: 'P', members: [] }).id, z = await W3.start({ accountId: p });
  ok(z.spawned.length === 0 && z.err && /signed out/.test(z.err.message), 'RED (without that question): it would send the person to sign in accounts that nobody put there', z.err);
}

console.log('⑤ its first member');
{
  const none = await S.call('PATCH', `/api/accounts/pool/${id}`, { members: [], membersOpened: { all: false, ids: [] } }); ok(none.status === 200 && am.nobodyIn(id), 'saved with nobody ticked: it stays as it is, and nothing is refused', none.body);
  const dead = await S.call('PATCH', `/api/accounts/pool/${id}`, { members: [out], membersOpened: { all: false, ids: [] } }); ok(dead.status === 200 && am.poolCurrent(id) === null && J(rowOf(id).members) === J([out]), 'one that is not signed in may be put in: the pool serves once it is', dead.body); await S.call('PATCH', `/api/accounts/pool/${id}`, { members: [out, a2], membersOpened: { all: false, ids: [out] } });
  const x = await W.start({ accountId: id }); ok(am.poolCurrent(id) === a2 && x.spawned.length === 1 && x.session._accountId === id && !x.err, 'the first that can serve takes its default, and a conversation starts on it', [am.poolCurrent(id), x.err]);
  const stale = await S.call('PATCH', `/api/accounts/pool/${id}`, { members: [a1], membersOpened: { all: false, ids: [] } }); ok(stale.status === 409 && stale.body.code === 'pool_changed_elsewhere' && am.poolMembership(id).length === 2, 'a form that was opened while it was empty does not write over who is in it now', stale.body);
  await S.call('PATCH', `/api/accounts/pool/${id}`, { withoutMember: out }); const last = await S.call('PATCH', `/api/accounts/pool/${id}`, { withoutMember: a2 }), wipe = await S.call('PATCH', `/api/accounts/pool/${id}`, { members: [], membersOpened: { all: false, ids: [a2] } });
  ok(last.status === 409 && last.body.code === 'last_member' && wipe.status !== 200 && J(am.poolMembership(id)) === J([a2]), 'a pool that serves is never emptied by a save: its conversations would have nobody', [last.body, wipe.body]);
  const star = await S.call('POST', '/api/accounts/default', { id, backend: 'claude' }); ok(star.status === 200 && am.list().defaultAccountId === id, 'and now it may carry the star');
}
console.log('⑥ «Put it into…» on the account\'s own line');
{
  const dom = installPageDom(), real = globalThis.fetch, file = 'src/lib/manage-agents.js', IF_EMPTY = 'Array.isArray(ids) && !ids.includes(id)'; globalThis.fetch = async (u, o = {}) => { const r = await S.call(o.method || 'GET', String(u), o.body ? JSON.parse(o.body) : undefined); return { ok: r.status < 400, status: r.status, json: async () => r.body }; };
  const press = async (url, name) => { const { installManageAgents } = await import(url); class App { } installManageAgents(App, {}); const at = (await S.call('POST', '/api/accounts/pool', { name, members: [] })).body.id; await App.prototype._joinPool.call({ refreshAccounts: async () => am.list(), _agentsRefreshHook() { } }, at, a1); return J(rowOf(at).members); };
  const put = await press(pathToFileURL(path.join(REPO, file)).href, 'By a press'), red = await press(pathToFileURL(M.write(file, anchored(read(file), IF_EMPTY, 'ids && ids.length && !ids.includes(id)', 'an empty list taken for «it is in already»'), 'joined')).href, 'By a press, red'); globalThis.fetch = real; await new Promise((r) => setTimeout(r, 80)); dom.restore();   // (its toast is placed a moment later)
  ok(put === J([a1]), 'its first account is really put in', put); ok(red === '[]', 'RED (an empty list taken for «it is in already»): the page said so, and nothing was sent', red);
}
console.log('⑦ its last account is removed');
{
  const lone = W.sub('Lone'), p = (await S.call('POST', '/api/accounts/pool', { name: 'Solo', members: [lone] })).body.id; await S.call('POST', '/api/accounts/default', { id: p, backend: 'claude' });
  const dom = installPageDom(), { installManageAgents } = await import(pathToFileURL(path.join(REPO, 'src/lib/manage-agents.js')).href); class App { } installManageAgents(App, {}); const page = Object.assign(new App(), { _accounts: am.list() }), before = page._afterWords(lone), other = page._afterWords(W.sub('Elsewhere')); dom.restore();
  ok(/The pool “Solo” has nobody in it then\..*New conversations of Claude.* start on it now/.test(before) && other === '', 'the question before that press says that the pool will have nobody, and what becomes of the new conversations that start on it', [before, other]);
  const gone = await S.call('DELETE', `/api/accounts/${lone}`), x = await W.start({ accountId: p }), star = await S.call('POST', '/api/accounts/default', { id: p, backend: 'claude' }), next = await W.start({});
  ok(gone.status === 200 && am.nobodyIn(p) && J(rowOf(p).members) === '[]' && x.spawned.length === 0 && x.err.code === 'pool_empty' && star.body.code === 'pool_empty', 'it is empty like one that began so: a start says so by its name, and no star stands on it', [gone, rowOf(p).members, x.err && x.err.code, star.body.code]);
  ok(am.list().defaultAccountId === null && next.spawned.length === 1 && !next.session._accountId, '…and it is no default any more: the next conversation starts on what the machine is signed in as, as the page said', [am.list().defaultAccountId, next.err]);
  const kept = am.get(p).members, saved = await S.call('PATCH', `/api/accounts/pool/${p}`, { members: [a1], membersOpened: { all: false, ids: [] } }); ok(kept.includes(lone) && saved.status === 200 && J(rowOf(p).members) === J([a1]), 'its record keeps the name (an import of that account finds its pool); a form that was opened on the empty list is no stale one, and puts the first one in', [kept, saved.body]);
  const Raw = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'return own && own.filter((m) => this._state.accounts.some((x) => x.id === m)); }', 'return own; }', 'a list that counts who is gone'), 'raw'), W4 = await keyWorld('emptypool-raw', { Mods: { accounts: Raw } }), o4 = W4.sub('Only'), p4 = W4.am.createPool({ name: 'P', members: [o4] }).id; W4.am.remove(o4); const z = await W4.start({ accountId: p4 });
  ok(!W4.am.nobodyIn(p4) && z.spawned.length === 0 && /signed out/.test(z.err.message), 'RED (the removed one is counted): not empty, and the person is sent to sign in a member that is not there', z.err);
}
await S.close();
report();
