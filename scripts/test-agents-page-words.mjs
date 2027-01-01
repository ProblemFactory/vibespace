#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19485): WHAT MANAGE AGENTS SAYS AND WHAT ITS BUTTONS DO, WHERE THE TWO PARTED. In-process: each piece of the page's own source is cut out and run
// over stand-ins; nothing is asked of a vendor and no page is drawn.
//   ① the refresh asks for what stands on the page: every machine's Claude accounts, or those of the one that is chosen · ② with another machine chosen no button adds an account on this computer ·
//   ③ a pool of ChatGPT accounts that was just made is drawn · ④ removing the integration asks first here too · ⑤ each «Accounts & pool…» of the first start opens · ⑥ a third party's
//   key is called by its name in Session Properties · ⑦ «Re-check» asks this computer's shell · ⑧ no sentence names a tab that is drawn nowhere · ⑨ drawn anew, the page keeps its place
//   ③b ③c a ChatGPT account's first sign-in: gone on with, and opened as every later one. Each but ③b ③c with the release's line, or a planted one, beside it as its RED. Run: node scripts/test-agents-page-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { stripComments } from './ci.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { pathToFileURL } from 'node:url';
import { addOffers, installPageDom, pageCtx } from './lib/page-dom.mjs';
import zh from '../src/lib/i18n-zh.js';
import ja from '../src/lib/i18n-ja.js';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify, read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MA = read('src/lib/manage-agents.js'), FLOWS = read('src/lib/setup-flows.js'), PROPS = read('src/lib/session-props.js');
/** a piece of a source, from one text up to the next one behind it */
const cut = (text, from, to) => { const i = text.indexOf(from), j = text.indexOf(to, i + from.length); if (i < 0 || j < 0) throw new Error(`no such piece: ${from.slice(0, 70)}`); return text.slice(i, j); };
const t = (s, p = {}) => s.replace(/\{(\w+)\}/g, (_m, k) => (p[k] === undefined ? `{${k}}` : p[k]));
/** runs a piece with these names, on this page → what `last` says */
const run = (page, names, code, last = '') => new Function(...Object.keys(names), `${code}\n${last}`).apply(page, Object.values(names));
const El = () => ({ kids: [], append(...k) { this.kids.push(...k); }, getBoundingClientRect: () => ({ left: 0, bottom: 0 }) });

console.log('① whom the refresh asks');
{
  const hub = { id: '', name: 'hub', home: true }, h1 = { id: 'h1', name: 'one' }, h2 = { id: 'h2', name: 'two' };
  const asks = async (text, view) => {
    const sent = [], page = { settings: { get: () => 'manual' }, _accounts: { accounts: [{ id: 'a1', backend: 'claude', type: 'subscription', loggedIn: true }, { id: 'a2', backend: 'claude', type: 'subscription', loggedIn: false }, { id: 'c1', backend: 'codex', type: 'subscription', loggedIn: true }] }, _usageGlobal: { loggedIn: true }, _ownSignIn: (_c, _k, m) => ({ sub: m.id !== 'h2' }), _hostVerdicts: { h1: { kept: { usable: true, how: 'host-held' }, no: { usable: false }, a1: { usable: true, how: 'oat' }, a2: { usable: true, how: 'oat' } }, h2: { a1: { usable: true, how: 'ship' } } } };
    const names = { t, localStorage: { getItem: () => '1' }, billingRow: (b) => ({ usage: (b || 'claude') === 'claude' ? 'accounts' : 'store' }), signinUnread: () => false, fetchJson: async (_u, o) => { sent.push(JSON.parse(o.body)); return {}; }, refreshUnsavedWords: () => null, broughtNothingNew: () => false, groupWalls: () => [], showToast: () => { }, setTimeout: (f) => f() };
    const method = run(page, names, `return ({ ${cut(text, '  async _refreshAllQuota(', '\n  },')}\n  } })._refreshAllQuota;`); await method.call(page, { classList: { add() { }, remove() { } } }, { querySelectorAll: () => [] }, { view }); return sent;
  };
  const here = await asks(MA, [hub]), one = await asks(MA, [h1]), all = await asks(MA, [hub, h1, h2]);
  ok(J(here) === J([{ account: '__global__' }, { account: 'a1' }]) && J(one) === J([{ host: 'h1' }, { host: 'h1', account: 'kept' }, { account: 'a1' }]) && J(all) === J([{ account: '__global__' }, { account: 'a1' }, { host: 'h1' }, { host: 'h1', account: 'kept' }]), 'with one machine chosen its own Claude accounts: its sign-in, the ones kept there, and once each account of this computer that stands there because it runs there; over all machines each of them once, and none of a machine whose Claude Code is not signed in', { here, one, all });
  const red = await asks(anchored(MA, "for (const h of view) {\n        if (h.home) continue;", "for (const h of [{ id: 'h1' }, { id: 'h2' }]) {", 'every machine too'), [hub]);
  ok(red.filter((x) => x.host).length === 2, 'RED (the release): a press on this computer\'s page asks with every machine\'s sign-in as well', red);
  ok(/act: \(btn\) => this\._refreshAllQuota\(btn, page, \{ view \}\)/.test(MA) && /if \(billingRow\(b\.key\)\.usage === 'accounts' && \(its\.some\(\(x\) => x\.mine && x\.mine\.in\) \|\| accountsOf\(b\.key\)\.some\(/.test(MA) && zh['Refresh Claude usage'].includes('Claude') && ja['Refresh Claude usage'].includes('Claude'), 'its words name Claude in each language, it stands at Claude Code\'s own figures, and it does not stand where nobody is signed in');
}

console.log('② ③ the buttons that add an account');
{
  const dom = installPageDom(), M = mutantCopies('agents-page-words', REPO), real = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const ACCTS = [{ id: 's1', name: 'Work', type: 'subscription', loggedIn: true }, { id: 'c1', backend: 'codex', name: 'Chat', type: 'subscription', loggedIn: true }], wasFetch = globalThis.fetch;
  globalThis.fetch = async (u) => ({ ok: true, status: 200, json: async () => (String(u) === '/api/accounts' ? { accounts: ACCTS, subscription: {}, cliKey: {} } : {}) });
  /** what the «add» of a program offers with this machine chosen, over the real rosters */
  const adds = async (mod, key, chosen, press = null) => {
    class App { } mod.installManageAgents(App, {}); const page = new App(), pools = []; let drawn = 0; Object.assign(page, { refreshAccounts: async () => (page._accounts = { accounts: ACCTS }), settings: { get: () => null }, _createPoolDialog: (b, then) => { pools.push(b); then?.(); } });
    const st = { [key]: { installed: true, loggedIn: true } }, ctx = pageCtx({ key, chosen, hosts: [{ id: 'h1', name: 'one' }], facts: { '': { status: st }, h1: { status: st, accounts: { verdicts: {}, subscription: { loggedIn: true } } } }, st, refresh: () => { drawn++; } });
    await (key === 'codex' ? page._renderCodexAccounts(ctx) : page._renderClaudeAccounts(ctx)); return { words: addOffers(ctx, press), pools, drawn };
  };
  const there = (await adds(real, 'claude', 'h1')).words, here = (await adds(real, 'claude', '')).words, HERE = ['Add a pay-as-you-go account (Console)…', 'Add API key…', 'Add a third-party model…'];
  ok(J(there) === J(['New subscription — log in on one…', 'Log in on one as “Work”…']) && HERE.every((w) => here.includes(w)), '② Claude\'s: with another machine chosen only what signs in there; what adds an account here stands on this computer\'s page', { there, here });
  const red = await import(pathToFileURL(M.write('src/lib/manage-agents.js', anchored(MA, '      if (!selectedHost) items.push(\n        { label: t(\'Add a pay-as-you-go account (Console)…\')', '      items.push(\n        { label: t(\'Add a pay-as-you-go account (Console)…\')', 'on every card'), 'on-every-page')).href), redWords = (await adds(red, 'claude', 'h1')).words; ok(redWords.includes('Add API key…'), 'RED (the release): «Add API key…» with another machine chosen, and the key lands here', redWords);
  const cHere = await adds(real, 'codex', '', 'New pool of accounts…'), cThere = await adds(real, 'codex', 'h1');
  ok(J(cThere.words) === J(['Log in on one…']) && J(cHere.words) === J(['Add ChatGPT account…', 'Add a third-party model…', 'New pool of accounts…']), '② ChatGPT\'s: with another machine chosen the one that signs in there, for each of the others acts here', { cHere, cThere });
  ok(J(cHere.pools) === '["codex"]' && cHere.drawn === 1 && !/this\._refreshAgents\b/.test(MA), '③ behind a new pool of ChatGPT accounts the list is drawn anew', cHere);
  const mute = await import(pathToFileURL(M.write('src/lib/manage-agents.js', anchored(MA, "this._createPoolDialog('codex', refresh);", "this._createPoolDialog('codex', () => this._refreshAgents?.());", 'a name that is nowhere'), 'a-name-that-is-nowhere')).href), dumb = await adds(mute, 'codex', '', 'New pool of accounts…');
  ok(dumb.pools.length === 1 && dumb.drawn === 0, 'RED (the release): it calls a function that exists nowhere, and the new pool is not seen', dumb);
  globalThis.fetch = wasFetch; dom.restore();
}

console.log('③a a press settles the order of the accounts');
{ // in its first seconds the page asks for the places again, for the list of conversations may not be here yet; a row that is answered in those seconds went down the list from under the finger (test-signin-again-chrome §9, in a browser)
  const dom = installPageDom(), M = mutantCopies('agents-page-order', REPO), real = await import(path.join(REPO, 'src/lib/manage-agents.js')), wasFetch = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
  const orderOf = async (mod, pressed) => {
    const sub = (id, name, more = {}) => ({ id, name, backend: 'claude', type: 'subscription', loggedIn: true, facts: { state: 'read' }, loginState: { state: 'ok' }, ...more }), rows = [sub('z', 'Zoe', { loggedIn: false, loginState: { state: 'logged-out' }, reloginAsk: { at: 1, email: 'zoe@example.invalid' } }), sub('a', 'Ann'), sub('b', 'Ben')];
    class App { } mod.installManageAgents(App, {}); const page = new App(); Object.assign(page, { _accounts: { accounts: rows }, refreshAccounts: async () => page._accounts, settings: { get: () => null } }); const st = { claude: { installed: true, loggedIn: false } }, order = { at: Date.now(), views: {} };
    const drawn = async () => { const ctx = pageCtx({ key: 'claude', st, facts: { '': { status: st } }, order }); await page._renderClaudeAccounts(ctx); const box = ctx.body.querySelector('.acct-group.is-subs'), ids = box.querySelectorAll('.acct-key-row').map((r) => r.dataset.id).filter((x) => 'zab'.includes(x)); return { ids: ids.join(''), box }; };
    const first = await drawn(); if (pressed) first.box.querySelector('.acct-key-row[data-id="z"] [data-relogin-answer="same"]').click(); rows[0] = sub('z', 'Zoe'); return [first.ids, (await drawn()).ids];
  };
  const pressed = await orderOf(real, true), alone = await orderOf(real, false), red = await orderOf(await import(pathToFileURL(M.write('src/lib/manage-agents.js', anchored(MA, 'places.touched = true;', '', 'the places not settled by a press'), 'not-settled')).href), true);
  ok(J(pressed) === J(['zab', 'zab']) && J(alone) === J(['zab', 'abz']), 'the row that asks stands first, and stays there once it is answered; with nobody\'s hand on the list its first seconds still settle by what is known', { pressed, alone });
  ok(J(red) === J(['zab', 'abz']), 'RED: the answered row goes to the end of the list', red);
  globalThis.fetch = wasFetch; dom.restore();
}

console.log('③b a ChatGPT account whose first sign-in was never finished');
{
  const offers = (a) => { const items = [{ label: 'check' }]; run({}, { a, id: 'c1', items, selectedHost: '', signinUnread: (x) => !!x.unread, t, doSignIn: null }, cut(MA, "        if (!a?.pooled && !selectedHost && (a?.loggedIn || a?.signInRefused || signinUnread(a))) items.splice(", '        if (!a?.pooled && a?.loggedIn && (!a.email')); return items.map((x) => x.label).filter((x) => x !== 'Refresh usage').join(); };
  const got = [{ neverSignedIn: true }, { loggedIn: true }, { signInRefused: true }, { unread: true }, {}, { pooled: true }].map(offers);
  ok(J(got) === J(['Finish the sign-in…,check', 'check,Sign in again', 'check,Sign in again', 'check,Sign in again', 'check', 'check']), 'its menu goes on with it; one that is signed in, refused, or not read yet is signed in again; one that somebody signed out of, and a pool, have neither', got);
}

{ // «+ Add ChatGPT account…»: the record first, then the road of every later sign-in; no line that writes into the account's own folder
  const adds = async (text, { answers = {} } = {}) => { const did = [], page = { _joinTick: () => null, openSignInTerminal: (_h, o) => did.push(`terminal: ${o.initialCommand}`), _watchSignInAgain: (id, n) => did.push(`watches ${id} ${n}`) };
    const names = { t, showInputDialog: async () => ' Work ', showConfirmDialog: async (o) => { did.push(`asks: ${o.title}`); return false; }, showToast: (m) => did.push(`says: ${m.slice(0, 40)}`), fetchJson: async (u, o) => { did.push(`${u} ${o.body}`); return u in answers ? answers[u] : u.endsWith('/signin-again') ? { success: true, attempt: 'n1', loginCmd: 'the line' } : { success: true, id: 'c1', attempt: 'n0', loginCmd: 'the first line' }; } };
    Object.assign(page, run(page, names, `return ({ ${cut(text, '  async _addCodexSubscription() {', '\n  },')}\n  },\n${cut(text, '  async _signInCodexAgain(', '\n  },')}\n  } });`)); await page._addCodexSubscription(); return did; };
  const MADE = '/api/accounts/codex-subscription', bare = { [MADE]: { success: true, id: 'c1' } }, got = await adds(MA), later = await adds(MA, { answers: bare }), open = await adds(MA, { answers: { ...bare, '/api/accounts/c1/signin-again': { code: 'signin_open', attempt: 'n0' } } }), none = await adds(MA, { answers: { [MADE]: { error: 'held' } } }), SAYS = `says: ${'A terminal opened — sign in with the ChatGPT account'.slice(0, 40)}`;
  ok(J(got) === J([`${MADE} {"name":"Work"}`, 'terminal: the first line', SAYS, 'watches c1 n0']) && J(later) === J([`${MADE} {"name":"Work"}`, '/api/accounts/c1/signin-again {}', 'terminal: the line', SAYS, 'watches c1 n1']), '③c a new one is made, and its first sign-in opens as every later one does; where the hub could not begin it, that same press is made here', { got, later });
  ok(open.includes('asks: Finish the sign-in') && !open.some((x) => x.startsWith('terminal')) && J(none) === J(['/api/accounts/codex-subscription {"name":"Work"}', 'says: held']), '③c what stands in the way is said in the words of a first one; one that could not be made opens nothing', { open, none });
  const ROUTES = stripComments(read('src/server/account-usage-routes.js')), route = cut(ROUTES, "app.post('/api/accounts/codex-subscription', ", "app.post('/api/accounts/codex-subscription/:id/finalize'"); ok(!/CODEX_HOME|\bdir\b/.test(route) && /signInAgain\.begin\(id\)/.test(route), '③c the hub hands out no line that writes into an account\'s own folder', route); }

console.log('④ removing the integration');
{
  const bodies = [], words = [], press = async (text, yes, m = { home: true, name: 'hub', id: '' }, ticks = false, agy = false) => { const sent = [], asked = [], body = cut(text, '    const hookRemove = async (m) => {', '\n    };\n'); await run({}, { t, m, hooked: () => [{ key: 'claude' }, ...(agy ? [{ key: 'antigravity' }] : [])], integrationOf: (k) => ({ here: k === 'antigravity' }), document: { querySelectorAll: () => [], createElement: (tag) => ({ tag, checked: ticks, its: [], append(...x) { this.its.push(...x); } }) }, showConfirmDialog: async (o) => { asked.push(o); words.push(o.message); return yes; }, fetchJson: async (u, how) => { sent.push(u); bodies.push([how.body || null, asked.at(-1)?.extra?.its[1]?.textContent || null]); return { success: true }; }, showToast: () => { }, lookAgain: () => { } }, `${body}\n    };`, 'return hookRemove(m);'); return [asked.length, sent.length, asked.length ? !!asked[0].message && asked[0].danger === true : null]; };
  const far = { home: false, name: 'one', id: 'h1' }, got = [await press(MA, false), await press(MA, true), await press(MA, false, far), await press(MA, true, far)], line = cut(MA, "        if (!(await showConfirmDialog({ title: t('Remove the VibeSpace integration from this computer?')", '        const r = await fetchJson(\'/api/agent-hooks/uninstall\'');
  ok(J(got) === J([[1, 0, true], [1, 1, true], [1, 0, true], [1, 1, true]]), 'on this computer as on another it asks first, says what goes, and a no removes nothing', got); words.length = 0; await press(MA, false); await press(MA, false, undefined, false, true); ok(words.map((w) => /Antigravity/.test(w)).join() === 'false,true', 'the question names Antigravity only where its hook may stand', words);
  bodies.length = 0; await press(MA, true, far, true); await press(MA, true, far); await press(MA, true); ok(J(bodies) === J([['{"keepOff":true}', 'Do not install them there again'], ['{"keepOff":false}', 'Do not install them there again'], [null, null]]), 'beside the question of another computer stands a tick, empty at first: do not install them there again; the hub hears which it was, and this computer needs none (what is removed here stays off)', bodies); const red = await press(anchored(MA, line, '', 'no question'), false); ok(red[0] === 0 && red[1] === 1, 'RED (the release): the press removes it at once', red);
}

console.log('⑤ the first start');
{
  const opens = (text) => { let n = 0; const door = () => ({ on: [], addEventListener(_e, f) { this.on.push(f); } }), doors = [door(), door()]; run({ _showAgentsDialog: () => { n++; } }, { el: { querySelector: () => doors[0], querySelectorAll: () => doors }, refresh: () => { } }, `${cut(text, text.includes("for (const door of el.querySelectorAll('.ob-accounts'))") ? "for (const door of el.querySelectorAll('.ob-accounts'))" : "el.querySelector('.ob-accounts')?.", '\n          });')}\n});`); for (const d of doors) for (const f of d.on) f(); return n; };
  ok(opens(FLOWS) === 2, 'each program\'s «Accounts & pool…» opens the page'); const line = cut(FLOWS, "for (const door of el.querySelectorAll('.ob-accounts')) door.addEventListener('click', () => {", '\n');
  ok(opens(anchored(FLOWS, line, "el.querySelector('.ob-accounts')?.addEventListener('click', () => {", 'the first alone')) === 1, 'RED (the release): the second one does nothing');
}

console.log('⑥ a key\'s own name');
{
  const says = (text, a) => new Function('a', 't', 'badgeTail', 'placementNote', `${cut(text, 'const authLabel = ', '    // remote session: the login is')}\nreturn authLabel;`)(a, t, () => '', () => '');
  const got = [{ source: 'api-other', provider: true, name: 'DeepSeek' }, { source: 'api-other', detail: 'env key' }, { source: 'api-other' }].map((a) => says(PROPS, a)); ok(J(got) === J(['API — DeepSeek · pay per use', 'API — env key · pay per use', 'API — other key source · pay per use']), 'a third party is named; a key of the machine keeps its own word', got);
  const red = says(anchored(PROPS, "a.detail || (a.provider && a.name) || t('other key source')", "a.detail || t('other key source')", 'its name dropped'), { source: 'api-other', provider: true, name: 'DeepSeek' }); ok(red === 'API — other key source · pay per use', 'RED (the release): whose key pays was not said', red);
}

console.log('⑦ ⑧ the foot, and what the notes name');
{
  const looks = { '': { at: 5 }, h1: { at: 5 }, h2: { at: 5 } }, again = (view, text = MA) => { const page = {}, l = JSON.parse(J(looks)); let drawn = 0; run(page, { view, looks: l, refresh: () => { drawn++; } }, `${cut(text, '    const askAnew = (m) =>', '\n    /** something was done')}\n${cut(text, '        const recheck = () =>', '        const more = iconButton(')}`, 'recheck();'); return [page._cliRecheckDue === true, Object.keys(l).filter((k) => !l[k].at), drawn]; };
  ok(J([again([{ id: '' }, { id: 'h1' }, { id: 'h2' }]), again([{ id: 'h1' }])]) === J([[true, ['', 'h1', 'h2'], 1], [true, ['h1'], 1]]), '⑦ it asks this computer\'s shell anew and looks at each machine on the page again, or at the one that is chosen');
  ok(J(again([{ id: '' }], anchored(MA, 'const recheck = () => { for (const m of view) askAnew(m); this._cliRecheckDue = true; refresh(); };', 'const recheck = () => refresh();', 'a redraw alone'))) === J([false, [], 1]), 'RED (the release): the page is drawn again, and no shell is asked');
  const code = stripComments(MA), told = Object.keys(zh).filter((k) => /“Accounts” tab/.test(k) && code.includes(k)), tabs = code.includes("['accounts', t('Accounts')]");   // stale-pins: kept — a rule about sentences that must stand nowhere
  const nowhere = (text) => /“This machine”/.test(text); ok(nowhere(code + "t('… lives under “This machine”.')"), 'RED: such a sentence planted is found');   // stale-pins: kept — a rule about sentences that must stand nowhere, its red planted
  ok(!nowhere(code) && tabs && told.length === 0, '⑧ no sentence of the page names a «This machine» that is drawn nowhere, and none sends a person to the tab «Accounts»: every account stands on the page they read it on', { told });
}

console.log('⑨ the page keeps its place');
{ // the numbers of src/lib/redraw-place.js; the page itself, with its focus and its scroll, is test-agents-place-chrome
  const PLACE = read('src/lib/redraw-place.js'), of = (text) => new Function(`${text.replace(/^export /gm, '')}\nreturn { standing, wayBack, sameControl };`)(), P = of(PLACE);
  const rows = (...l) => l.map(([key, top, h, inside = -1]) => ({ key, top, bottom: top + h, of: inside })), down = (l, from, by) => l.map((r) => (r.top >= from ? { ...r, top: r.top + by, bottom: r.bottom + by } : r));
  // two rosters with their accounts in them, a foot; the top of the view lies in the account b
  const was = rows(['tabs', -300, 30], ['one', -260, 200], ['a', -240, 40, 1], ['two', -50, 300], ['b', -30, 40, 3], ['c', 20, 40, 3], ['foot', 260, 30]), stood = P.standing(was, 0), keys = stood.map((r) => r.key);
  ok(J(keys) === J(['b', 'c', 'foot']) && stood[0].off === -30 && J(P.standing(was, 10).map((r) => r.key)) === J(['c', 'foot']) && P.standing(was, 900).length === 0, '⑨ who stands at the top of the view: the innermost row there, and all behind it', { keys, off: stood[0].off });
  const grown = down(was, -50, 85), gone = grown.filter((r) => r.key !== 'b');
  ok(P.wayBack(stood, was, 0, false) === 0 && P.wayBack(stood, grown, 0, false) === 85 && P.wayBack(stood, gone, 0, false) === null && P.wayBack(stood, gone, 0, true) === 85 && P.wayBack(stood, rows(['tabs', 0, 30]), 0, true) === null, '⑨ a row above has grown: the page goes that far, and the row stands where it stood; not back yet: it waits; gone for good: the next one below it', [P.wayBack(stood, grown, 0, false), P.wayBack(stood, gone, 0, false), P.wayBack(stood, gone, 0, true)]);
  const outer = of(anchored(PLACE, '(at < 0 || r.of === at)', 'at < 0', 'the outer row alone')).standing(was, 0), inner = grown.map((r) => (r.key === 'two' ? was[3] : r)); ok(outer[0].key === 'two' && P.wayBack(outer, inner, 0, true) === 0 && P.wayBack(stood, inner, 0, true) === 85, 'RED: held by the roster around it, an account that came above inside that roster pushes the row away unseen', { outer: outer[0], way: P.wayBack(outer, inner, 0, true) });
  const btn = (name, n) => ({ name, n }), one = ['BUTTON Log in', 'BUTTON Re-check'], two = ['BUTTON Update', 'BUTTON Rules', 'BUTTON Re-check'], stars = ['BUTTON .acct-icon.acct-def', 'BUTTON .acct-icon.acct-menu'];
  ok(P.sameControl(btn('BUTTON Re-check', 1), one) === 1 && P.sameControl(btn('BUTTON Re-check', 1), two) === 2 && P.sameControl(btn('BUTTON Log in', 0), two) === -1 && P.sameControl(btn(stars[0], 0), stars) === 0 && P.sameControl(btn('BUTTON Re-check', 1), ['BUTTON Re-check', 'BUTTON Re-check']) === 1, '⑨ the button that was pressed is found by its name; one that is gone gives the focus to no other act');
  const near = of(anchored(PLACE, 'names.indexOf(was.name)', 'was.n', 'the place in the row')); ok(near.sameControl(btn('BUTTON Log in', 0), two) === 0, 'RED: by its place in the row, Enter behind «Log in» would press «Update»');
  ok(MA.includes('const release = place.redraw({ keep: tab === drawnTab, stays, holds: before }); drawnTab = tab;') && MA.includes('place.swap(() => { before.replaceWith(sec); keepNoteField(); });') && MA.indexOf('placed.then(() => { if (!stale()) release(); })') > MA.indexOf('this._agentsFill = Promise.allSettled(fills)') && MA.includes('this._agentsFill = Promise.allSettled(fills)') && MA.includes("surface.signal.addEventListener('abort', place.stop, { once: true });") && /\.agents-strut \{ order: 1;/.test(read('public/style.css')), '⑨ …the page does so at each pass, lets go once every row has come (a pass that a newer one overtook lets go of nothing), and with the surface');
}
report();
