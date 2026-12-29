#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19485): WHAT MANAGE AGENTS SAYS AND WHAT ITS BUTTONS DO, WHERE THE TWO PARTED. In-process: each piece of the page's own source is cut out and run
// over stand-ins; nothing is asked of a vendor and no page is drawn.
//   ① the refresh asks for what stands on the page: this computer's Claude accounts, or the machines' · ② on another machine's card no button adds an account on this computer ·
//   ③ a pool of ChatGPT accounts that was just made is drawn · ④ removing the integration asks first here too · ⑤ each «Accounts & pool…» of the first start opens · ⑥ a third party's
//   key is called by its name in Session Properties · ⑦ «Re-check» at the foot asks this computer's shell · ⑧ no sentence names a tab that is drawn nowhere
//   ③b ③c a ChatGPT account's first sign-in: gone on with, and opened as every later one. Each but ③b ③c with the release's line, or a planted one, beside it as its RED. Run: node scripts/test-agents-page-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { stripComments } from './ci.mjs';
import { checker } from './lib/check.mjs';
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
  const asks = async (text, there) => {
    const sent = [], page = { settings: { get: () => 'manual' }, _accounts: { accounts: [{ id: 'a1', backend: 'claude', type: 'subscription', loggedIn: true }, { id: 'a2', backend: 'claude', type: 'subscription', loggedIn: false }, { id: 'c1', backend: 'codex', type: 'subscription', loggedIn: true }] }, _usageGlobal: { loggedIn: true }, _agentsHostsList: [{ id: 'h1', name: 'one' }, { id: 'h2', name: 'two' }], _hostVerdicts: { h1: { kept: { usable: true, how: 'host-held' }, no: { usable: false }, a1: { usable: true, how: 'oat' }, a2: { usable: true, how: 'oat' } }, h2: { a1: { usable: true, how: 'ship' } } } };
    const names = { t, localStorage: { getItem: () => '1' }, billingRow: (b) => ({ usage: (b || 'claude') === 'claude' ? 'accounts' : 'store' }), signinUnread: () => false, fetchJson: async (_u, o) => { sent.push(JSON.parse(o.body)); return {}; }, refreshUnsavedWords: () => null, broughtNothingNew: () => false, groupWalls: () => [], showToast: () => { }, setTimeout: (f) => f() };
    const method = run(page, names, `return ({ ${cut(text, '  async _refreshAllQuota(', '\n  },')}\n  } })._refreshAllQuota;`); await method.call(page, { classList: { add() { }, remove() { } } }, { querySelector: () => null }, { there }); return sent;
  };
  const here = await asks(MA, false), machines = await asks(MA, true);
  ok(J(here) === J([{ account: '__global__' }, { account: 'a1' }]) && J(machines) === J([{ host: 'h1' }, { host: 'h1', account: 'kept' }, { account: 'a1' }, { host: 'h2' }]), 'on the accounts\' tab this computer\'s own Claude accounts; on the machines\' tab each machine\'s sign-in, the accounts kept there, and once each account of this computer that a card lists because it runs there', { here, machines });
  const red = await asks(anchored(MA, 'for (const h of there ? this._agentsHostsList || [] : []) {', 'for (const h of this._agentsHostsList || []) {', 'every machine too'), false);
  ok(red.filter((x) => x.host).length === 3, 'RED (the release): a press on the accounts\' tab asks with every machine\'s sign-in as well', red);
  ok(MA.includes("refreshAll.onclick = () => this._refreshAllQuota(refreshAll, body, { there });") && MA.includes("const there = tab === 'machines', head") && MA.includes('...(there && !hostsList.length ? [] : [refreshAll])') && zh['Refresh Claude usage'].includes('Claude') && ja['Refresh Claude usage'].includes('Claude'), 'its words name Claude in each language, and it does not stand where there is no machine to ask');
}

console.log('② ③ the buttons that add an account');
{
  const menu = (text, selectedHost) => { let shown = null; const addAcctBtn = El(), acct = { id: 's1', name: 'Work', type: 'subscription', loggedIn: true };
    run({}, { addAcctBtn, selectedHost, importable: false, acct: {}, t, fetchJson: null, showToast: null, refresh: null, claudeAccts: [acct], racct: { verdicts: {} }, hostSubIds: [], hostOwnEmail: '', acctEmailOf: () => 'x', done: () => { }, hostLabel: 'one', addApiKey: () => { }, openProviderWizard: null, signinUnread: () => false, st: null, run: null, showContextMenu: (_x, _y, items) => { shown = items; } }, cut(text, 'addAcctBtn.onclick = () => {', '    head.append(title, addAcctBtn);'));
    addAcctBtn.onclick(); return shown.filter((x) => x.label).map((x) => x.label); };
  const there = menu(MA, 'h1'), here = menu(MA, ''), HERE = ['Add Console account…', 'Add API key…', 'Add a third-party model…'];
  ok(J(there) === J(['Log in on one as “Work”…', 'New subscription — log in on one…']) && HERE.every((w) => here.includes(w)), '② Claude\'s: on a machine\'s card only what signs in there; what adds an account here stands on this computer\'s list', { there, here });
  const red = menu(anchored(MA, '      if (!selectedHost) items.push(\n        { label: t(\'Add Console account…\')', '      items.push(\n        { label: t(\'Add Console account…\')', 'on every card'), 'h1'); ok(red.includes('Add API key…'), 'RED (the release): «Add API key…» on another machine\'s card, and the key lands here', red);
  const head = (text, selectedHost) => { const page = { pools: [], _createPoolDialog(b, then) { this.pools.push([b, then]); }, _addCodexSubscription() { } }, refresh = () => 'drawn', head2 = run(page, { document: { createElement: El }, t, codexAccts: [{ type: 'subscription', loggedIn: true }], selectedHost, done: () => { }, openProviderWizard: null, refresh, signinUnread: () => false }, cut(text, "    const head = document.createElement('div'); head.className = 'acct-roster-head btn-bar';\n    const title = document.createElement('b'); title.className = 'btn-bar-text'; title.textContent = t('ChatGPT / OpenAI accounts');", '    if (ctx.stale?.()) return;'), 'return head;');
    const pool = head2.kids.find((k) => /pooled/.test(k.textContent)); if (pool) pool.onclick(); return { words: head2.kids.map((k) => k.textContent), redraws: page.pools.length ? page.pools[0][1]() === 'drawn' : null }; };
  const cHere = head(MA, ''), cThere = head(MA, 'h1');
  ok(J(cThere.words) === J(['ChatGPT / OpenAI accounts']) && cHere.words.length === 4 && cHere.words[1] === '+ Add ChatGPT account…', '② ChatGPT\'s: no button on a machine\'s card, for each of them acts here', { cHere, cThere });
  ok(cHere.redraws === true && !/this\._refreshAgents\b/.test(MA), '③ behind a new pool of ChatGPT accounts the list is drawn anew', cHere);
  ok(head(anchored(MA, "this._createPoolDialog('codex', refresh);", "this._createPoolDialog('codex', () => this._refreshAgents?.());", 'a name that is nowhere'), '').redraws === false, 'RED (the release): it calls a function that exists nowhere, and the new pool is not seen');
}

console.log('③b a ChatGPT account whose first sign-in was never finished');
{
  const offers = (a) => { const items = [{ label: 'check' }]; run({}, { a, items, selectedHost: '', signinUnread: (x) => !!x.unread, t, doSignIn: null }, cut(MA, "        if (!a?.pooled && !selectedHost && (a?.loggedIn || a?.signInRefused || signinUnread(a))) items.splice(", '        if (!a?.pooled && a?.loggedIn && (!a.email')); return items.map((x) => x.label).join(); };
  const got = [{ neverSignedIn: true }, { loggedIn: true }, { signInRefused: true }, { unread: true }, {}, { pooled: true }].map(offers);
  ok(J(got) === J(['Finish the sign-in…,check', 'check,Sign in again', 'check,Sign in again', 'check,Sign in again', 'check', 'check']), 'its menu goes on with it; one that is signed in, refused, or not read yet is signed in again; one that somebody signed out of, and a pool, have neither', got);
}

{ // «+ Add ChatGPT account…»: the record first, then the road of every later sign-in; no line that writes into the account's own folder
  const adds = async (text, { answers = {} } = {}) => { const did = [], page = { openSignInTerminal: (_h, o) => did.push(`terminal: ${o.initialCommand}`), _watchSignInAgain: (id, n) => did.push(`watches ${id} ${n}`) };
    const names = { t, showInputDialog: async () => ' Work ', showConfirmDialog: async (o) => { did.push(`asks: ${o.title}`); return false; }, showToast: (m) => did.push(`says: ${m.slice(0, 40)}`), fetchJson: async (u, o) => { did.push(`${u} ${o.body}`); return u in answers ? answers[u] : u.endsWith('/signin-again') ? { success: true, attempt: 'n1', loginCmd: 'the line' } : { success: true, id: 'c1', attempt: 'n0', loginCmd: 'the first line' }; } };
    Object.assign(page, run(page, names, `return ({ ${cut(text, '  async _addCodexSubscription() {', '\n  },')}\n  },\n${cut(text, '  async _signInCodexAgain(', '\n  },')}\n  } });`)); await page._addCodexSubscription(); return did; };
  const MADE = '/api/accounts/codex-subscription', bare = { [MADE]: { success: true, id: 'c1' } }, got = await adds(MA), later = await adds(MA, { answers: bare }), open = await adds(MA, { answers: { ...bare, '/api/accounts/c1/signin-again': { code: 'signin_open', attempt: 'n0' } } }), none = await adds(MA, { answers: { [MADE]: { error: 'held' } } }), SAYS = `says: ${'A terminal opened — sign in with the ChatGPT account'.slice(0, 40)}`;
  ok(J(got) === J([`${MADE} {"name":"Work"}`, 'terminal: the first line', SAYS, 'watches c1 n0']) && J(later) === J([`${MADE} {"name":"Work"}`, '/api/accounts/c1/signin-again {}', 'terminal: the line', SAYS, 'watches c1 n1']), '③c a new one is made, and its first sign-in opens as every later one does; where the hub could not begin it, that same press is made here', { got, later });
  ok(open.includes('asks: Finish the sign-in') && !open.some((x) => x.startsWith('terminal')) && J(none) === J(['/api/accounts/codex-subscription {"name":"Work"}', 'says: held']), '③c what stands in the way is said in the words of a first one; one that could not be made opens nothing', { open, none });
  const ROUTES = stripComments(read('src/server/account-usage-routes.js')), route = cut(ROUTES, "app.post('/api/accounts/codex-subscription', ", "app.post('/api/accounts/codex-subscription/:id/finalize'"); ok(!/CODEX_HOME|\bdir\b/.test(route) && /signInAgain\.begin\(id\)/.test(route), '③c the hub hands out no line that writes into an account\'s own folder', route); }

console.log('④ removing the integration');
{
  const press = async (text, yes) => { const rmBtn = {}, sent = [], asked = []; run({}, { rmBtn, t, showConfirmDialog: async (o) => { asked.push(o); return yes; }, fetchJson: async (u) => { sent.push(u); return { success: true }; }, showToast: () => { }, refresh: () => { } }, cut(text, '              rmBtn.onclick = async () => {\n                ', '              actions.appendChild(rmBtn);')); await rmBtn.onclick(); return [asked.length, sent.length, asked.length ? !!asked[0].message && asked[0].danger === true : null]; };
  const got = [await press(MA, false), await press(MA, true)], line = cut(MA, "                if (!(await showConfirmDialog({ title: t('Remove the VibeSpace integration from this computer?')", '                rmBtn.disabled = true;');
  ok(J(got) === J([[1, 0, true], [1, 1, true]]), 'it asks first, says what goes, and a no removes nothing', got); const red = await press(anchored(MA, line, '', 'no question'), false); ok(red[0] === 0 && red[1] === 1, 'RED (the release): the press removes it at once', red);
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
  const foot = (tab, text = MA) => { const recheck = {}, page = {}; let drawn = 0; run(page, { recheck, tab, refresh: () => { drawn++; } }, cut(text, '        recheck.onclick = () =>', '        foot.append(note, recheck);')); recheck.onclick(); return [page._cliRecheckDue === true, drawn]; };
  ok(J([foot('accounts'), foot('machines')]) === J([[true, 1], [false, 1]]), '⑦ on the accounts\' tab it asks this computer\'s shell anew; on the machines\' tab it is a look at each open one');
  ok(J(foot('accounts', anchored(MA, "recheck.onclick = () => { if (tab === 'accounts') this._cliRecheckDue = true; refresh(); };", 'recheck.onclick = () => refresh();', 'a redraw alone'))) === J([false, 1]), 'RED (the release): the page is drawn again, and no shell is asked');
  const code = stripComments(MA), told = Object.keys(zh).filter((k) => /“Accounts” tab/.test(k) && code.includes(k)), tabs = code.includes("['accounts', t('Accounts')]");
  const nowhere = (text) => /“This machine”/.test(text); ok(nowhere(code + "t('… lives under “This machine”.')"), 'RED: such a sentence planted is found');
  ok(!nowhere(code) && tabs && told.length === 3 && told.every((k) => zh[k].includes(zh.Accounts) && ja[k].includes(ja.Accounts)), '⑧ no sentence of the page names a «This machine» that is drawn nowhere: the tab «Accounts» is named, by its own word in each language', { told, zh: told.map((k) => zh[k]) });
}
report();
