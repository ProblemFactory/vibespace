#!/usr/bin/env node
// lane bl-design (row B-6631, the owner 2026-12-30: «a model of the person's own or of another maker may be the default of new conversations, ONLY by the person's own press; it costs by use; nothing ever moves there by itself, a pool never falls
// onto it»): in one process, the real stores, the real routes and the real create with a stub pty (lib/key-world.mjs).
//   ① THE PRESS: the page's own door takes such a key as a program's default, a person's press alone; one that the program cannot use, or may not, is refused by name and nothing is changed; every page hears of it
//   ② NEW CONVERSATIONS GO THERE BY EVERY DOOR ALIKE: the form, an agent's open, one in a terminal: on the key's own model, never on the instance's; with the vault locked nothing starts, and on nobody else
//   ③ NOTHING THAT EXISTS MOVES THERE BY ITSELF: a resume and a fork of which nobody can say who paid are refused by name, one whose account is known goes on that one, New Session's form beside a typed one goes. The page asks once, the key last
//   ④ ANOTHER MACHINE: the key runs here alone. A start there goes on that machine's own login where the page named it before the press, and only on that one; every other start says why not
//   ⑤ A POOL NEVER FALLS ONTO IT, and what is told to the doors that judge an open (an automation's limits, a team's) is the key and its own model, and that it bills
//   ⑦ THE PAGE: the key's own line wears the star, one for whichever programs start on it; a press asks which, where it serves several, and says what it costs before anything is sent; taken back at once; the question before a key goes says what becomes of them
//   ⑥ IT ENDS WITH THE KEY: removed, or not for that program any more, it is no default, in the same act, and the answer says whose; an unreadable list of keys takes nothing away
// Run: node scripts/test-default-by-use.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';
import { keyWorld, serve, require, REPO, KEY } from './lib/key-world.mjs';

const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('default-by-use', REPO), WC = 'src/ws-create.js', src = read(WC);
const W = await keyWorld('byuse'), { am, store } = W, sub = W.sub('Work'), at = () => am.list().defaultAccountId, atx = () => am.list().defaultCodexAccountId, modelOf = (x) => { const a = (x.spawned[0] || { args: [] }).args, i = a.indexOf('--model'); return i >= 0 ? a[i + 1] : null; };
const ds = (await store.add({ preset: 'deepseek', key: KEY })).provider, lab = (await store.add({ preset: 'other', key: KEY, baseUrl: 'http://127.0.0.1:9/v1', model: 'coder-1', label: 'Lab', wire: 'openai-responses' })).provider;
const roads = (app) => { require(path.join(REPO, 'src/routes/providers.js')).registerProviderRoutes(app, { providers: store, onChange: () => am.providersChanged() });
  require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app, rootDir: W.DATA + '-routes', HOST: '127.0.0.1', CLAUDE_CMD: 'claude-must-not-run', NODE_CMD: process.execPath, activeSessions: new Map(), auth: { requireAuth: (q, r, n) => n() }, engine: { clearSealedOrders() { } }, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => '', getAccounts: () => am, getHosts: () => null, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null });
  am.setProviderLookup((a) => store.forAccount(a)); am.setProviderSpawn(require(path.join(REPO, 'src/server/provider-spawn.js')).create({ providers: store, dataDir: W.DATA }), (id, be, model) => require(path.join(REPO, 'src/server/provider-spawn.js')).modelFor(store, id, model, be)); am.setProviderRows(() => W.MP.rosterRowsOf(store.thirdParty(), {}), () => W.MP.rowsNotFor(store.thirdParty())); };   // (the routes make a provider store of their own: this world's one stands)
fs.mkdirSync(W.DATA + '-routes/data', { recursive: true }); const S = await serve(roads), put = (id, backend, headers) => S.call('POST', '/api/accounts/default', { id, backend }, headers);

console.log('① the press');
{
  const before = W.pushed.length, a = await put(ds.id, 'claude'), b = await put(lab.id, 'codex'); ok(a.status === 200 && b.status === 200 && at() === ds.id && atx() === lab.id && am.defaultByUse('claude') === ds.id, 'each program has its own', [a.body, b.body, at(), atx()]); ok(W.pushed.slice(before).some((l) => l.defaultAccountId === ds.id), 'every page hears of it');
  const agent = await put(null, 'claude'), was = at(), mine = await put(ds.id, 'claude', { Authorization: ['Bearer vsst_', 'made-up'].join('') }), bare = await put(ds.id, 'claude', { Origin: 'http://elsewhere.example' }); ok(agent.status === 200 && was === null && mine.status === 403 && bare.status === 403 && at() === null, 'never by an agent\'s token, never from another site\'s page', [mine.body, bare.body]);
  const wrong = await put(lab.id, 'claude'), gone = await put('pv-000000000000', 'claude'); await store.patch(ds.id, { programs: [] }); const notFor = await put(ds.id, 'claude'); await store.patch(ds.id, { programs: null });
  ok(wrong.status === 409 && wrong.body.code === 'default_unfit' && /Lab/.test(wrong.body.error) && !!wrong.body.i18n && gone.status === 409 && gone.body.code === 'provider-unknown' && notFor.status === 409 && at() === null, 'one that the program cannot use, one that is gone, and one that it may not use, by the person\'s own choice, are refused by name', [wrong.body, gone.body, notFor.body]);
  await put(ds.id, 'claude');
}

console.log('② new conversations');
{
  const a = await W.start({}), t = await W.start({ mode: 'terminal' }), head = await W.start({}, { ws: null });
  ok(a.spawned.length === 1 && !a.err && a.session._accountId === ds.id && a.env.ANTHROPIC_BASE_URL === 'https://api.deepseek.com/anthropic' && modelOf(a) === 'deepseek-chat', 'one that names nobody runs on the key, on its own model', [a.err, modelOf(a)]); ok(t.spawned.length === 1 && t.session._accountId === ds.id && head.session._accountId === ds.id, 'in a terminal too, and by any other door: each comes through the one create', [t.err, head.err]);
  const inst = await W.start({ model: 'opus', spawnOriginHint: { model: 'instance' } }), pick = await W.start({ model: 'deepseek-reasoner' }), no = await W.start({ model: 'gpt-5.5' }); ok(modelOf(inst) === 'deepseek-chat' && modelOf(pick) === 'deepseek-reasoner' && no.spawned.length === 0 && no.err.code === 'model-not-served', 'the instance\'s default model gives way to the key\'s own; a picked one is taken, or refused by name', [modelOf(inst), modelOf(pick), no.err]);
  const named = await W.start({ accountId: sub }), own = await W.start({ accountId: 'subscription' }); ok(named.session._accountId === sub && own.spawned.length === 1 && !own.session._accountId, 'whoever names an account, or the machine\'s own login, gets that', [named.err, own.err]);
  W.vault.lock('door'); const shut = await W.start({}); await W.vault.unlock(W.PW, {}); ok(shut.spawned.length === 0 && shut.err.code === 'vault_locked' && /DeepSeek/.test(shut.err.message), 'with the vault locked it says so, and starts on nobody else', shut.err);
  const Blind = M.load(WC, anchored(src, "payer = data.accountId || (data.hostId ? '' : byUse) || '';", "payer = data.accountId || '';", 'a create that asks a default for no model'), 'blind'), red = await W.start({ model: 'opus', spawnOriginHint: { model: 'instance' } }, { mod: Blind }); ok(modelOf(red) === 'opus', 'RED (the model asked of the named account alone): another maker\'s service is sent «opus»', modelOf(red));
}

console.log('③ what exists');
{
  const RES = { resume: true, ignoreNoConvo: true }, r = await W.start({ ...RES, resumeId: 'conv-made-up-3' }), f = await W.start({ ...RES, resumeId: 'conv-made-up-3', fork: true }), k = await W.start({ ...RES, resumeId: 'conv-made-up-3', accountId: sub }), o = await W.start({ ...RES, resumeId: 'conv-made-up-4', accountId: ds.id });
  ok(r.spawned.length === 0 && r.err.code === 'default_by_use' && r.err.i18n.params.name === 'DeepSeek' && r.err.resumeId === 'conv-made-up-3', 'a resume of which nobody can say who paid does not start there', r.err); ok(f.spawned.length === 0 && f.err.code === 'default_by_use', 'a fork neither', f.err); ok(k.session && k.session._accountId === sub && o.session && o.session._accountId === ds.id, 'one whose account is known goes on that one, the key too where it was that', [k.err, o.err]);
  const Moves = M.load(WC, anchored(src, 'if (byUse && !data.hostId && data.resumeId && !data.keeperSid && !formPays) {', 'if (false) {', 'a create that sends what exists there'), 'moves'), red = await W.start({ ...RES, resumeId: 'conv-made-up-5' }, { mod: Moves }); ok(red.spawned.length === 1 && red.session._accountId === ds.id, 'RED (without that question): a conversation of nobody knows whose account goes on by use, and nobody asked', red.err);
  const RA = require(path.join(REPO, 'src/resume-account.js')), l = am.list(), v = (o2 = {}) => RA.resumeAccountVerdict({ pinned: { account: '', backend: 'claude', ...o2 }, accounts: [...l.accounts, ...l.providerRows], defaults: { defaultAccountId: ds.id, machineLogin: { loggedIn: true } } }), q = v(), ways = q.doors.find((d) => d.kind === 'switch').to.map((c) => c.id);
  ok(q.ok === false && q.why === 'default-by-use' && /DeepSeek.*paid by use/.test(RA.resumeAccountWords(q).sentence) && !q.doors.some((d) => d.kind === 'relogin') && ways[0] !== ds.id && ways[ways.length - 1] === ds.id && ways.includes(sub) && ways.includes('subscription'), 'the bar asks once: the accounts first, the machine\'s own login, and the key last', ways);
  ok(v({ ran: { id: sub, gone: false } }).ok === true && v({ ran: { id: ds.id, gone: false } }).ok === true, 'where the hub knows on whom it ran, nothing is asked');
}

console.log('④ another machine');
{
  const { machineLoginKey } = require(path.join(REPO, 'src/resume-account.js')), hosts = { get: (id) => (id === 'host-box' ? { id, name: 'Box', transport: 'ssh', host: 'box.example' } : null), list: () => [], accountsStatus: async () => ({ subscription: { loggedIn: true, email: 'own@example.com' }, platform: 'linux' }), sshArgs: () => { throw new Error('the road to that machine'); } }, there = (data) => W.start({ hostId: 'host-box', ...data }, { hosts }).catch((e) => ({ road: e.message, err: null, spawned: [] }));   // (a start that is let go meets that road; nothing is dialled)
  const bare = await there({}), told = await there({ defaultTold: machineLoginKey({ email: 'own@example.com' }) }), other = await there({ defaultTold: machineLoginKey({ email: 'who@example.com' }) }), said = (x) => (x.err ? x.err.code || x.err.message : '');
  ok(bare.spawned.length === 0 && said(bare) === 'default_not_there' && /DeepSeek/.test(bare.err.message) && /Box/.test(bare.err.message), 'a start there that nobody named a login for says that the default is not used there', bare.err);
  ok(told.road === 'the road to that machine' && !told.err && said(other) === 'machine_login_changed', 'where New Session named that machine\'s own login the start goes on that one, and on no other', [told.road, said(told), said(other)]);
  const d = require(path.join(REPO, 'src/resume-account.js')).defaultOnHost({ id: ds.id, type: 'provider', name: 'DeepSeek' }); ok(d.on === 'machine', 'and the form names it by the same rule', d);
}

console.log('⑤ pools, and the doors that judge an open');
{
  const p = am.createPool({ name: 'Pool', members: [sub] }).id; ok(am.poolFallbacksOf(p).length === 0 && am.poolMembers(p).length === 1 && !am.poolRoster(p).some((m) => m.id === ds.id), 'a pool knows nothing of the default: what it may go on with is its own list, which the person writes'); fs.writeFileSync(path.join(am.subDir(sub), '.credentials.json'), '{}'); let e = null; try { am.resolveForSpawn(p, 'claude'); } catch (x) { e = x; } ok(!!e && /signed out/.test(e.message), 'with all of its accounts out it says so, and does not go there', e && e.message);
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), d = OPS.openDefaults('claude', { accounts: am, harnessDeclares: () => true, harnessSetting: () => 'opus' }), cx = OPS.openDefaults('codex', { accounts: am }); ok(d.accountId === ds.id && d.model === 'deepseek-chat' && cx.accountId === lab.id && cx.model === 'coder-1', 'an open that names nothing is judged on the key and the model it would run', [d, cx]);
  const facts = require(path.join(REPO, 'src/server/team-acts.js')).factsOver({ accounts: () => am, defaults: () => d, catalog: () => [] })('claude'), kind = await facts.accountType(facts.accountId), fits = require(path.join(REPO, 'src/team-opening.js')).accountFits({ accounts: 'default' }, 'claude', { type: kind }); ok(kind === 'billed' && fits.ok === false && /bills by use/.test(JSON.stringify(fits)), 'a team opens no member on it until the person allows one that bills', [kind, fits]);
}

console.log('⑥ it ends with the key');
{
  const off = await S.call('PATCH', `/api/providers/${lab.id}`, { programs: [] }), same = await S.call('PATCH', `/api/providers/${ds.id}`, { note: 'x' }); ok(J(off.body.defaultsOff) === J(['codex']) && atx() === null && at() === ds.id && same.body.defaultsOff === undefined, 'a program that may use it no longer: its new conversations start on it no longer, and the answer says whose', [off.body.defaultsOff, atx()]);
  const lookup = am._providerStoreClean; am._providerStoreClean = () => false; const held = am.dropByUseDefaults(); am._providerStoreClean = lookup; ok(held.length === 0 && at() === ds.id, 'while the list of keys cannot be read nothing is taken for removed', held);
  const rm = await S.call('DELETE', `/api/providers/${ds.id}`), next = await W.start({}); ok(rm.status === 200 && J(rm.body.defaultsOff) === J(['claude']) && at() === null && next.spawned.length === 1 && !next.session._accountId, 'a removed one is no default any more: the next conversation starts on what the machine is signed in as, as the page said before the press', [rm.body, next.err]);
  const Kept = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'const off = this.dropByUseDefaults(); this._notify(); return { defaultsOff: off };', 'this._notify(); return { defaultsOff: [] };', 'a default that outlives its key'), 'kept'), W2 = await keyWorld('byuse-kept', { Mods: { accounts: Kept } }), q = (await W2.store.add({ preset: 'deepseek', key: KEY })).provider; W2.am.setDefault(q.id, 'claude'); await W2.store.remove(q.id); W2.am.providersChanged(); const z = await W2.start({}); ok(z.spawned.length === 0 && z.err.code === 'provider-unknown', 'RED (a default that outlives its key): no conversation starts any more, and no star says why', z.err);
}
await S.close();

console.log('⑦ the page');
{
  const dom = installPageDom(), PR = await import(path.join(REPO, 'src/lib/provider-roster.js')), MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const fits = (...b) => Object.fromEntries(b.map((x) => [x, { ok: true }])), KEYS = [{ id: 'pv-one', label: 'One', fits: fits('claude'), tested: {}, tail: 'abcd', defaultModel: 'm-1', note: 'ask finance' }, { id: 'pv-two', label: 'Two', fits: fits('claude', 'codex'), tested: {}, defaultModel: 'm-2' }];
  const programs = [{ key: 'claude', label: 'Claude Code', installed: true }, { key: 'codex', label: 'Codex', installed: true }], acts = [], menu = () => document.body.children.filter((x) => x.matches('.context-menu')).at(-1);
  const draw = async (on = {}) => { const body = document.createElement('div'); document.body.append(body); await PR.renderSharedKeys(body, { list: Promise.resolve({ providers: KEYS }), programs, starts: { on: (id) => on[id] || [], take: (be, p) => acts.push(['take', be, p.id]), leave: (be) => acts.push(['leave', be]), after: () => ' AFTER' } }); return (id) => body.querySelector(`[data-provider="${id}"]`); };
  const row = await draw(), star = row('pv-one').querySelector('button.acct-def'); ok(!!star && !star.classList.contains('on') && /paid by use/.test(star.title) && row('pv-one').querySelector('.acct-note > span').textContent === 'ask finance', 'each key wears a star, open, whose words say that it costs; the person\'s note stands under its name', star && star.title);
  star.click(); row('pv-two').querySelector('button.acct-def').click(); const its = menu().querySelectorAll('.context-menu-item').map((x) => x.textContent.trim()); menu().querySelectorAll('.context-menu-item')[1].click(); ok(J(acts) === J([['take', 'claude', 'pv-one'], ['take', 'codex', 'pv-two']]) && its.length === 2 && /Codex/.test(its[1]), 'one program: the press is for that one; several: it asks which', [acts, its]);
  const lit = await draw({ 'pv-two': ['codex'] }), s2 = lit('pv-two').querySelector('button.acct-def'); acts.length = 0; ok(s2.classList.contains('on') && /Codex/.test(s2.title) && !/Claude Code/.test(s2.title), 'filled as soon as one program starts on it, and says which', s2.title); lit('pv-two').querySelector('.acct-menu').click(); const words = menu().querySelectorAll('.context-menu-item').map((x) => x.textContent.trim()); ok(words.some((w) => w === 'No default of Codex any more') && words.some((w) => /Claude Code on it/.test(w)), 'the same choice in words, in the «…»', words.slice(0, 4));
  // the press itself, over the page's own act: what it costs is said, and only a yes sends anything
  class App { } MA.installManageAgents(App, {}); const page = new App(), sent = [], wasFetch = globalThis.fetch; globalThis.fetch = async (u, o) => { sent.push([String(u), o && o.body ? JSON.parse(o.body) : null]); return { ok: true, status: 200, json: async () => ({ success: true }) }; };
  const ROWS = { accounts: [{ id: 'pv-one', type: 'provider', backend: 'claude', name: 'One' }], defaultAccountId: null }; Object.assign(page, { _accounts: ROWS, refreshAccounts: async () => page._accounts });
  const press = async (yes) => { const p = page._startOnKey('claude', KEYS[0], () => { }, {}); await new Promise((r) => setTimeout(r, 20)); const box = document.body.querySelectorAll('.confirm-dialog, .modal-overlay, .dialog-overlay, [role="dialog"]').at(-1), said = box ? box.textContent : ''; const b = box.querySelectorAll('button').find((x) => (yes ? /Start them there/ : /Cancel/).test(x.textContent)); b.click(); await p; return said; };
  const no = await press(false), none = sent.length, yes = await press(true), asks = J(sent.filter((x) => x[0].endsWith('/default'))), said = [];
  for (const [id, type] of [['key-a', 'api'], ['sub-a', 'subscription']]) { document.querySelectorAll('.global-toast').forEach((x) => x.remove()); page._accounts = { accounts: [{ id, type, backend: 'claude', name: 'Row ' + type }], defaultAccountId: null }; await page._setDefaultRow('claude', id, () => { }, {}); said.push(document.querySelectorAll('.global-toast').map((x) => x.textContent).join(' ')); } page._accounts = ROWS; globalThis.fetch = wasFetch;
  ok(/One.*paid by use.*costs money/s.test(no) && none === 0 && asks === J([['/api/accounts/default', { id: 'pv-one', backend: 'claude' }]]) && !!yes, 'the question names the key and says that each new conversation costs; «Cancel» sends nothing, a yes sets it', [no.slice(0, 260), sent]);
  ok(/Row api.*paid by use/.test(said[0]) && /Row subscription/.test(said[1]) && !/paid by use/.test(said[1]), 'a star on an API key of the list says that it is paid by use as well; on a subscription nothing of the kind', said);
  page._accounts = { ...ROWS, defaultAccountId: 'pv-one' }; const after = page._afterWords('pv-one'); ok(/Claude/.test(after) && page._afterWords('pv-two') === '' && PR.providerRemoveWords(KEYS[0], [], page._afterWords.bind(page)).message.endsWith(after), 'before a key goes, the question says whose new conversations it takes along, and where they start then', after);
  dom.restore();
}
report();
