#!/usr/bin/env node
// WHO SET A VALUE IN MANAGE AGENTS, AND WHEN (row B-6631; src/set-by.js, src/server/who-set.js, src/lib/who-set.js): in one process, the real stores, the real routes and the page's real drawing (lib/key-world.mjs, lib/page-dom.mjs).
//   ① THE MARK, pure: it speaks of one value, and of no other; who sets what stands already decides nothing anew; a list that only lost what is gone keeps its author
//   ② WHO, out of the request: this page's person and which browser, a signed-in one by its handle, an agent by its token and its name, a key for automation, and whatever has no page behind it: not known
//   ③ WHAT NEW CONVERSATIONS START ON: a press writes it, beside the value and in the same write; VibeSpace's own acts are told by their rule (the account is gone, its pool is empty, the key is gone, the first sign-in)
//   ④ A POOL: who is in it and in which order, each with its own author; a save that changes neither changes none
//   ⑤ WHICH AGENTS MAY USE A KEY, over a hub taken back too · ⑥ a computer that stays free of VibeSpace's tools
//   ⑦ A VALUE THAT SOMEBODY ELSE WROTE (an older release, a file put back by hand) is «not known», never the last author's · what a page is told holds no handle of a sign-in
//   ⑧ THE PAGE: one sign beside each, none where nobody ever set it; a press opens who and when, and does nothing else
// Each with the copy that would say it wrong (RED).
// Run: node scripts/test-who-set.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';
import { keyWorld, serve, require, REPO, KEY } from './lib/key-world.mjs';
// scope-census: installs document

const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('who-set', REPO);
const SET = require(path.join(REPO, 'src/set-by.js')), WHO = require(path.join(REPO, 'src/server/who-set.js'));
const CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const bearer = (kind, rest) => ({ Authorization: ['Bearer ', kind, '_', rest].join('') }), lean = (x) => (x ? [x.kind, x.rule || x.name || ''].join(':') : x), T0 = Date.now();

console.log('① the mark');
{
  const ann = { kind: 'person', id: 'h1', name: 'Chrome, Linux' }, m = SET.mark(SET.keyOf('a'), ann, 5);
  ok(lean(SET.told(m, '=a')) === 'person:Chrome, Linux' && SET.told(m, '=b') === null && SET.told(null, '=a') === null && SET.told({ v: '=a' }, '=a') === null, 'it is told of the value it names, and of no other; what is no mark says nothing');
  const again = SET.after(m, '=a', '=a', { kind: 'agent', name: 'Other' }, 9), moved = SET.after(m, '=a', '=b', { kind: 'agent', name: 'Other' }, 9), blank = SET.after(null, '=a', '=a', ann, 9);
  ok(again.at === 5 && again.by.kind === 'person' && moved.at === 9 && moved.by.name === 'Other' && blank.at === 9, 'who sets what stands already decides nothing anew; where nobody knew, whoever says it again is written down', [again, moved, blank]);
  ok(SET.setKey(['b', 'a']) === SET.setKey(['a', 'b']) && SET.keyOf(['b', 'a']) !== SET.keyOf(['a', 'b']) && SET.keyOf(null) !== SET.keyOf([]) && SET.keyOf('a') !== SET.keyOf(['a']), 'a list of members has no order, a list of turns has; «all of them» is no empty list');
  ok(SET.carried(m, '=a', '=c').v === '=c' && SET.carried(m, '=x', '=c') === null && J(SET.authorOf({ kind: 'boss', id: 'x' })) === J({ kind: 'unknown' }) && J(SET.authorOf({ kind: 'hub', id: 'made-up' })) === J({ kind: 'unknown' }), 'its author goes along only from a value that it spoke of; a kind, or a rule of VibeSpace\'s, that nobody knows is no author');
}

console.log('② who, out of the request');
{
  const at = { host: 'box.example', origin: 'http://box.example' }, req = (headers) => ({ headers: { host: 'box.example', ...headers } }), sessions = new Map([['w1', { agentToken: ['vsst', '_', 'its-own'].join(''), name: 'Prices' }]]), who = (headers) => WHO.ofReq(req(headers), { sessions, idOf: () => 'conv-1' });
  ok(lean(who({ ...at, 'user-agent': CHROME })) === 'person:Chrome, Linux' && who({ ...at, 'user-agent': CHROME }).id === 'local' && lean(who({ ...at, 'user-agent': PHONE })) === 'person:Safari, iOS', 'this page\'s person, and which browser', who({ ...at, 'user-agent': CHROME }));
  const mine = who({ ...at, authorization: bearer('vsst', 'its-own').Authorization, 'user-agent': CHROME }), other = who({ ...at, authorization: bearer('vsst', 'nobody-has-it').Authorization }), key = who({ ...at, authorization: bearer('vsak', 'x').Authorization });
  ok(J(mine) === J({ kind: 'agent', id: 'conv-1', name: 'Prices' }) && other.kind === 'agent' && !other.name && key.kind === 'key', 'whoever hands a token is not the page, whatever else came with it: an agent by its name, a key for automation', [mine, other, key]);
  ok(who({}).kind === 'unknown' && who({ host: 'box.example', origin: 'http://elsewhere.example' }).kind === 'unknown', 'no page behind it, or another site\'s: not known, and never the person');
  const Any = M.load('src/server/who-set.js', anchored(read('src/server/who-set.js'), "return page ? authorOf({ kind: 'person'", "return true ? authorOf({ kind: 'person'", 'a script taken for the person'), 'any'); ok(Any.ofReq(req({})).kind === 'person', 'RED (every call is the person\'s): a script\'s press wears the person\'s sign');
}

const W = await keyWorld('whoset'), { am, store } = W, sub = W.sub('Work'), two = W.sub('Spare'), three = W.sub('Third'), ds = (await store.add({ preset: 'deepseek', key: KEY })).provider;
const live = new Map([['w1', { agentToken: ['vsst', '_', 'its-own'].join(''), name: 'Prices' }]]);
const roads = (A, P, data) => (app) => { require(path.join(REPO, 'src/routes/providers.js')).registerProviderRoutes(app, { providers: P, onChange: () => A.providersChanged() });
  require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app, rootDir: data + '-routes', HOST: '127.0.0.1', CLAUDE_CMD: 'claude-must-not-run', NODE_CMD: process.execPath, activeSessions: live, auth: { requireAuth: (q, r, n) => n() }, engine: { clearSealedOrders() { } }, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => '', getAccounts: () => A, getHosts: () => null, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null });
  A.setProviderLookup((a) => P.forAccount(a)); };
fs.mkdirSync(W.DATA + '-routes/data', { recursive: true }); const S = await serve(roads(am, store, W.DATA)), UA = { 'User-Agent': CHROME }, put = (id, headers = UA) => S.call('POST', '/api/accounts/default', { id, backend: 'claude' }, headers), F = 'defaultAccountId', said = (A = am) => A.list().defaultsSetBy[F];

console.log('③ what new conversations start on');
{
  ok(!(F in am.list().defaultsSetBy), 'nobody ever chose one: nothing is said of it', am.list().defaultsSetBy);
  const a = await put(sub), s1 = said(); ok(a.status === 200 && lean(s1) === 'person:Chrome, Linux' && s1.at >= T0 && W.pushed.at(-1).defaultsSetBy[F].at === s1.at, 'the press writes who and when, and every page hears of both', [a.body, s1]);
  await put(sub, { 'User-Agent': PHONE }); ok(J(said()) === J(s1), 'the same one chosen again on a phone: it was chosen before that', said());
  await put(two, { ...bearer('vsst', 'its-own'), ...UA }); const s2 = said(); await put(null, { 'User-Agent': PHONE }); const s3 = said(); ok(lean(s2) === 'agent:Prices' && lean(s3) === 'person:Safari, iOS' && am.list()[F] === null, 'an agent\'s own act is the agent\'s; taken back, that too is somebody\'s choice', [s2, s3]);
  const a1 = await put(two), had = said(), a2 = await put(sub, { 'User-Agent': PHONE }), undo = await S.call('POST', '/api/accounts/default', { id: two, backend: 'claude', ifNow: sub }, { 'User-Agent': PHONE }), s0 = said(); await S.call('POST', '/api/accounts/default', { id: sub, backend: 'claude', ifNow: two }, { 'User-Agent': PHONE });
  ok(a1.status === 200 && a2.status === 200 && undo.status === 200 && J(s0) === J(had) && lean(said()) === 'person:Safari, iOS', 'a press that is taken back gives the value to whoever had chosen it before, with its time; one step, and no further', [had, s0, said()]);
  await put(three); am.remove(three); const s4 = said(); await put(ds.id); const s5 = said(); await S.call('DELETE', `/api/providers/${ds.id}`); const s6 = said();
  ok(lean(s4) === 'hub:account-gone' && lean(s5) === 'person:Chrome, Linux' && lean(s6) === 'hub:key-gone' && am.list()[F] === null, 'the account it named is removed, or the key: VibeSpace ended it, by that rule', [s4, s5, s6]);
  const solo = W.sub('Solo'), pool = am.createPool({ name: 'Small', members: [solo] }).id; await put(pool); am.remove(solo); ok(lean(said()) === 'hub:pool-empty', 'nobody is left in the pool it named', said());
  am.setDefault(two, 'claude', { by: SET.hub('first-signin') }); ok(lean(said()) === 'hub:first-signin' && /adoptFirstSignin[\s\S]{0,900}hub\('first-signin'\)/.test(read('src/server/account-usage-routes.js')), 'the first sign-in here became it');
  const raw = JSON.parse(J(am._state)); ok(raw.defaultsSetBy.claude.v === SET.keyOf(two) && !('defaultsSetBy' in (am.exportBundle ? am.exportBundle() : {})), 'it stands in the list of accounts itself, beside the value, and leaves with no exported file', raw.defaultsSetBy);
  const Mute = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'if (list[f] === id) this._defaultGoes(list, f, null, \'account-gone\');', 'if (list[f] === id) list[f] = null;', 'a default that ends without a word'), 'mute'), W2 = await keyWorld('whoset-mute', { Mods: { accounts: Mute } }), x = W2.sub('X'); W2.am.setDefault(x, 'claude', { by: { kind: 'person', id: 'local' } }); W2.am.remove(x);
  ok(W2.am.list().defaultsSetBy[F] === null, 'RED (the value is ended and its mark left): nobody can say why it is gone', W2.am.list().defaultsSetBy);
}

console.log('④ a pool');
const P = (await S.call('POST', '/api/accounts/pool', { name: 'Main', members: [sub, two] }, UA)).body.id, row = (A = am, id = P) => A.list().accounts.find((a) => a.id === id), patch = (body, headers = UA) => S.call('PATCH', `/api/accounts/pool/${P}`, body, headers);
{
  const r0 = row().setBy; ok(lean(r0.members) === 'person:Chrome, Linux' && !('priority' in r0), 'made by a press: who chose its members; its order is VibeSpace\'s own, so nobody is named', r0);
  const o = await patch({ priority: [two, sub], priorityOpened: [] }, { 'User-Agent': PHONE }), r1 = row().setBy; ok(o.status === 200 && lean(r1.priority) === 'person:Safari, iOS' && J(r1.members) === J(r0.members), 'an order made on the phone is that one\'s; the members stay whose they were', [o.body, r1]);
  const same = await patch({ members: [two, sub], membersOpened: { all: false, ids: [sub, two] }, priority: [two, sub], priorityOpened: [two, sub] }), r2 = row().setBy; ok(same.status === 200 && J(r2) === J(r1), 'a save that says what stands already changes neither', r2);
  const extra = W.sub('Extra'); await patch({ members: [sub, two, extra], membersOpened: { all: false, ids: [sub, two] } }); const r3 = row().setBy; am.remove(extra); const r4 = row().setBy;
  ok(r3.members.at >= r2.members.at && J(r3.priority) === J(r1.priority) && r4.members && r4.members.at === r3.members.at, 'one more member: a new choice, the order keeps its author; an account that is removed takes nothing of it along', [r3, r4]);
  await patch({ withoutMember: two }); const r5 = row().setBy; ok(lean(r5.members) === 'person:Chrome, Linux' && lean(r5.priority) === 'person:Safari, iOS' && J(row().priority) === J([sub]), 'whoever is taken out leaves the order too, and it is still the order that somebody made', [r5, row().priority]);
  await patch({ priority: [], priorityOpened: [sub] }); ok(lean(row().setBy.priority) === 'person:Chrome, Linux', 'back to automatic: that is a choice as well', row().setBy);
}

console.log('⑤ which agents may use a key');
{
  const k = (await S.call('POST', '/api/providers', { preset: 'deepseek', key: KEY, label: 'Key' }, UA)).body.provider, before = k.programsSetBy, a = await S.call('PATCH', `/api/providers/${k.id}`, { programs: [] }, UA), noted = await S.call('PATCH', `/api/providers/${k.id}`, { note: 'x' }, { 'User-Agent': PHONE });
  ok(before === null && lean(a.body.provider.programsSetBy) === 'person:Chrome, Linux' && J(noted.body.provider.programsSetBy) === J(a.body.provider.programsSetBy) && !('programsBy' in a.body.provider), 'nobody chose at first; a tick is somebody\'s; a note that is written says nothing of it', [before, a.body.provider.programsSetBy]);
  const PS = require(path.join(REPO, 'src/server/provider-store.js')), D2 = scratchDir('whoset-back'), v = JSON.parse(J({ v: 1, providers: [store.get(k.id)] })); for (const f of ['note', 'programs', 'programsBy']) delete v.providers[0][f];
  fs.writeFileSync(path.join(D2, 'providers.json'), J(v)); fs.writeFileSync(path.join(D2, 'providers-said.json'), J({ v: 1, said: { [k.id]: { note: 'x', programs: [], programsBy: store.get(k.id).programsBy } } })); const back = PS.create({ dataDir: D2, vault: () => W.vault, log: () => { } }).get(k.id);
  ok(J(back.programs) === '[]' && SET.told(back.programsBy, SET.setKey(back.programs)).kind === 'person', 'a hub that was taken back wrote the record without all three: here they are again', back);
}

console.log('⑥ a computer that stays free of VibeSpace\'s tools');
{
  const { HostManager } = require(path.join(REPO, 'src/hosts.js')), H = new HostManager({ dataDir: scratchDir('whoset-hosts') }); H._state.hosts.push({ id: 'host-box', name: 'Box', user: 'u', host: 'box.example', port: 22 });
  H.keepToolsOff('host-box', true, { by: { kind: 'person', id: 'secret-handle', name: 'Chrome, Linux' } }); const on = H.toolsKeptOffBy('host-box'), out = J([H.list(), H.get('host-box'), H.exportBundle()]), kept = J(H._state);
  const H2 = new HostManager({ dataDir: scratchDir('whoset-hosts-2') }); H2.importBundle(JSON.parse(J(H.exportBundle()))); H._state.hosts[0].toolsOff = { at: 5 }; const older = [H.toolsKeptOff('host-box'), H.toolsKeptOffBy('host-box')]; H.keepToolsOff('host-box', false);
  ok(lean(on) === 'person:Chrome, Linux' && on.at >= T0, 'who keeps it so, and since when', on); ok(older[0] === 5 && older[1] === null && H.toolsKeptOffBy('host-box') === null, 'one from before says when and not who; one that has them again says nothing', older);
  ok(!out.includes('secret-handle') && /toolsOff/.test(out) && kept.includes('secret-handle') && H2.toolsKeptOff('host-box') > 5 && H2.toolsKeptOffBy('host-box') === null, 'a machine\'s record goes whole to every page and into an exported file: no handle of a sign-in in either, and a hub that takes the file in names nobody, for nobody pressed there', out.slice(0, 200));
}

console.log('⑦ a value that somebody else wrote');
{
  const HIDES = { kind: 'person', id: 'secret-handle', name: 'Chrome, Linux' }, k2 = (await store.add({ preset: 'deepseek', key: KEY, programs: ['claude'] }, { by: HIDES })).provider, listed = J((await S.call('POST', '/api/providers/list')).body);
  am.setDefault(sub, 'claude', { by: HIDES }); am.updatePool(P, { priority: [sub] }, { by: HIDES }); const l = J(am.list()) + J(W.pushed.at(-1)) + listed + J(am.exportBundle()), p = am.get(P); ok(!l.includes('secret-handle') && J(am._state).split('secret-handle').length === 3 && J(store.get(k2.id)).includes('secret-handle') && lean(row().setBy.priority) === 'person:Chrome, Linux', 'a page is told the browser and the time, never the handle of a sign-in');
  am._state[F] = two; p.members = [sub, two]; ok(said() === null && row().setBy.members === null, 'changed without its mark: not known, and never the last author\'s', [said(), row().setBy]);
  const Loose = M.load('src/set-by.js', anchored(read('src/set-by.js'), 'return x && x.v === v ? x : null; };', 'return x; };', 'a mark that counts for any value'), 'loose'); ok(Loose.told(SET.mark('=a', { kind: 'person', name: 'Chrome' }, 5), '=b').name === 'Chrome', 'RED (a mark that is not held against the value): the last author is named for what another one did');
}
await S.close();

console.log('⑧ the page');
{
  const dom = installPageDom(), WS = await import(path.join(REPO, 'src/lib/who-set.js')), PR = await import(path.join(REPO, 'src/lib/provider-roster.js')), MA = await import(path.join(REPO, 'src/lib/manage-agents.js')), PC = await import(path.join(REPO, 'src/lib/program-cards.js')), box = () => document.querySelectorAll('.who-pop').at(-1), act = (el) => { const e = { target: el, stopPropagation() { }, preventDefault() { } }; return WS.whoPress(e); };
  const el = document.createElement('div'); document.body.append(el); el.innerHTML = WS.whoSetHtml({ kind: 'person', name: 'Chrome, Linux', at: Date.now() - 3600e3 }, 'Who is in the pool') + WS.whoSetHtml(null, 'The order') + WS.whoSetHtml({ kind: 'hub', rule: 'key-gone', at: 5 }, 'The default') + '<button class="other"></button>'; const [mine, none, hub] = el.querySelectorAll('button.who-set');
  ok(mine.textContent.trim() === '' && /Who is in the pool · You · Chrome, Linux/.test(mine.title) && mine.getAttribute('aria-label') === mine.title && act(el.querySelector('.other')) === false, 'a sign and no words; the words are its title, and a reader\'s', mine.title);
  const a = act(mine), w1 = box().textContent; act(none); const w2 = box().textContent; act(hub); const w3 = box().textContent; ok(a === true && /Who is in the pool/.test(w1) && /You · Chrome, Linux/.test(w1) && /Not known/.test(w2) && /VibeSpace: the key it named was removed/.test(w3) && document.querySelectorAll('.who-pop').length === 1, 'a press opens who and when, one box at a time', [w1, w2, w3]);
  class App { } MA.installManageAgents(App, {}); const page = new App(); page._accounts = { accounts: [], defaultAccountId: 'a', defaultsSetBy: { defaultAccountId: { kind: 'person', at: 5 } } }; const star = page._whoChose('claude'), other = page._whoChose('codex'); ok(star?.kind === 'person' && star.at === 5 && other === null, 'of the program whose default somebody chose the page knows who; nothing where nobody did', [star, other]);
  // …AND IT KEEPS WHAT THE HUB SAYS OF IT: the page's list is laid at two places, out of the answer and out of the news, each field by its name. This one was named at neither, so no page ever said it (found by the walk over the lines)
  const laid = read('src/lib/app.js').split('\n').filter((l) => /this\._accounts = \{.*accountRowsOf\((?:withTails\()?(?:msg|d)\b/.test(l)); ok(laid.length === 2 && laid.every((l) => /defaultsSetBy: (?:msg|d)\.defaultsSetBy/.test(l)), 'the page keeps who chose each default, out of the answer and out of the news', laid.length);
  const fits = { claude: { ok: true } }, KEYS = [{ id: 'pv-one', label: 'One', fits, tested: {}, programs: null, programsSetBy: null }, { id: 'pv-two', label: 'Two', fits, tested: {}, programs: ['claude'], programsSetBy: { kind: 'person', name: 'Safari, iOS', at: 5 } }], body = document.createElement('div'); document.body.append(body); const acts = [];
  await PR.renderSharedKeys(body, { list: Promise.resolve({ providers: KEYS }), programs: [{ key: 'claude', label: 'Claude Code', installed: true }], starts: { on: (id) => (id === 'pv-two' ? ['claude'] : []), who: () => ({ kind: 'person', name: 'Firefox, Linux', at: Date.now() - 7200e3 }), take: (b, p) => acts.push(p.id), leave: () => acts.push('leave'), after: () => '' } }); const rows = (id) => body.querySelectorAll('.acct-provider-row').find((r) => r.dataset.provider === id);
  ok(rows('pv-one').querySelectorAll('.who-set').length === 0 && rows('pv-two').querySelectorAll('.acct-takers > .who-set').length === 1 && rows('pv-two').querySelectorAll('.acct-key-actions > .who-set').length === 0 && acts.length === 0, 'on a key\'s row: beside the agents that may use it, where somebody chose them; the default has its one word on the line', rows('pv-two').innerHTML.slice(0, 300));
  rows('pv-two').querySelector('.acct-takers > .who-set').click(); ok(acts.length === 0 && /Which agents may use Two/.test(box().textContent), 'the press on the sign presses nothing else of the line', acts);
  const head = (id) => { const d = document.createElement('div'); d.innerHTML = PC.rowHeadHtml(rows(id)); return d.querySelectorAll('.row-head-line').map((x) => x.textContent); }; ok(head('pv-two').some((x) => /^Default chosen by: You · Firefox, Linux · 2 ?h ago$/.test(x)) && !head('pv-one').some((x) => /chosen by/.test(x)), 'who chose the default, and when, is a line at the head of its «…»; on another key there is none', head('pv-two')); dom.restore();
}
report();
