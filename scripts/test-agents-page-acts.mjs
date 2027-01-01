#!/usr/bin/env node
// lane bl-design (row B-6631): PRESSES ON MANAGE AGENTS THAT SAID, OR DID, WHAT WAS NOT SO, each found by a reader or an attacker on a real hub and driven here over the page's own code (lib/page-dom.mjs), with the copy that has the fault (RED).
//   ① «UNDO» of a star takes back that press alone: another choice made since, on another device, stands, and what holds is said; a pool is never said to run on every machine
//   ② A NOTE IS KEPT WHILE THE PAGE DRAWS ITSELF ANEW: the new rows take the place of the old ones in one step, the field stands in its row again in that step; not while a word is being composed; a note that another page changed is not put back by Esc
//   ③ THE SMALL WINDOW OF A PROGRAM, opened by a key, has the keys, and gives them back
//   ④ A MACHINE'S OWN SIGN-IN THAT IS AN ACCOUNT OF THE LIST says on that account's row what is wrong with it (a key helper that is billed in its place), and no star says that conversations start on it; a sign-in whose program was taken off keeps its line
//   ⑤ SOMEBODY ELSE'S SIGN-IN on another machine is not «done»: whose it is, in the toast and in the account's own words
//   ⑥ THE USAGE WINDOW: «Today» and «7 days» are the hub's own days in the Usage window too; a default that is a key has nothing to refresh
//   ⑦ TWO REFUSALS name what failed; «Cancel» in the second question of a new key stores nothing
//   ⑧ NOT KNOWN IS NOT «NOT INSTALLED»: no «Install» where a machine's login shell gave no answer
//   ⑨ THE «…» OF A PROGRAM OPENS: every name that its press reads is there
//   ⑩ AN ACT THAT ENDS WHILE THE PAGE LOOKS at that machine makes that look old: one more is made, and the row says what is there now
//   ⑪ A SIGN-IN ON A MACHINE THAT CANNOT SAY WHETHER ONE STANDS THERE asks first
// No hub, no vendor, no agent program. Run: node scripts/test-agents-page-acts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom, pageCtx, Ev } from './lib/page-dom.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), M = mutantCopies('agents-page-acts', REPO), url = (rel) => pathToFileURL(path.join(REPO, rel)).href, copy = (rel, text, name) => pathToFileURL(M.write(rel, text, name)).href;
const dom = installPageDom(), { document } = dom, PAGE = 'src/lib/manage-agents.js', NOTE = 'src/lib/account-note.js', CARDS = 'src/lib/program-cards.js', METER = 'src/lib/usage-meter.js', src = read(PAGE);
/** a piece of a source, from one text to the next one behind it */
const cut = (text, a, b) => { const i = text.indexOf(a), j = text.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`the product's own text is not found: ${a.slice(0, 80)}`); return text.slice(i, j); };
const pageOf = async (at = url(PAGE)) => { const { installManageAgents } = await import(at); class App { } installManageAgents(App, {}); return App; }, App = await pageOf();
const toasts = () => document.querySelectorAll('.global-toast'), clear = () => toasts().forEach((x) => x.remove()), said = () => toasts().map((x) => x.textContent).join(' | ');

console.log('① «Undo» of a star');
{
  const accounts = [{ id: 'sub-1', name: 'Work', type: 'subscription', backend: 'claude', loggedIn: true }, { id: 'sub-2', name: 'Lab', type: 'subscription', backend: 'claude', loggedIn: true }, { id: 'pool-1', name: 'Main', type: 'pooled', pooled: true, backend: 'claude', members: ['sub-1'] }];
  const run = async (Page, { meanwhile = null, from = 'pool-1', to = 'sub-1' } = {}) => {
    clear(); let now = from; const sent = [], real = globalThis.fetch, page = new Page(), list = () => ({ accounts, defaultAccountId: now }); globalThis.fetch = async (u, o = {}) => { const b = JSON.parse(o.body); sent.push(b); if (b.ifNow !== undefined && b.ifNow !== now) return { ok: false, status: 409, json: async () => ({ code: 'default_moved', error: 'moved' }) }; now = b.id; return { ok: true, status: 200, json: async () => ({ success: true }) }; };
    Object.assign(page, { _accounts: list(), refreshAccounts: async () => (page._accounts = list()) }); const ctx = pageCtx({ key: 'claude', hosts: [{ id: 'h1', name: 'gpu' }], facts: { '': { status: { claude: { installed: true } } }, h1: { status: { claude: { installed: true } }, accounts: { verdicts: { 'sub-1': { usable: true }, 'sub-2': { usable: true } } } } } });
    await page._setDefaultRow('claude', to, () => { }, { ctx }); const first = said(), undo = toasts().at(-1).querySelectorAll('button').find((b) => /Undo/.test(b.textContent)); if (meanwhile) now = meanwhile; clear(); undo.click(); await sleep(20); globalThis.fetch = real; return { first, now, sent, second: said() };
  };
  const plain = await run(App), moved = await run(App, { meanwhile: 'sub-2' });
  ok(plain.now === 'pool-1' && J(plain.sent.at(-1)) === J({ id: 'pool-1', backend: 'claude', ifNow: 'sub-1' }) && /start on “Work” now · on every machine/.test(plain.first), 'taken back: the pool again', plain); ok(/start on “Main” now · runs on hub alone/.test(plain.second), 'a pool runs on the computer VibeSpace runs on alone, and its toast says so', plain.second);
  ok(moved.now === 'sub-2' && /another choice was made since.*start on “Lab”/.test(moved.second), 'another device chose meanwhile: its choice stands, and what holds is said', moved);
  const Red = await pageOf(copy(PAGE, anchored(src, "...(undoes !== undefined ? { ifNow: undoes } : {})", '', 'an Undo that asks nothing'), 'undo')), r = await run(Red, { meanwhile: 'sub-2' }); ok(r.now === 'pool-1', 'RED (sent as it stands): the other device\'s choice is written over', r.now);
}

console.log('② a note, while the page draws itself anew');
{
  const row = (id, note) => `<div class="acct-key-row" data-id="${id}"><span class="acct-key-main">Name${note ? `<button class="acct-note"><span>${note}</span></button>` : ''}</span></div>`, pageWith = (rows) => { const p = document.createElement('div'); p.className = 'agents-dialog-body'; p.innerHTML = `<div class="agents-machine-sec">${rows}</div>`; document.body.append(p); return p; };
  const N = await import(url(NOTE)), type = (f, text) => { f.value = text; f.selectionStart = f.selectionEnd = text.length; f.dispatchEvent(new Ev('input')); }, esc = (f) => f.dispatchEvent(new Ev('keydown', { key: 'Escape' })), field = (p) => p.querySelector('.acct-note-field'), draw = (p, rows) => { p.querySelector('.agents-machine-sec').innerHTML = rows; document.activeElement = document.body; };
  for (const [name, mod] of [['', N], ['RED ', await import(copy(NOTE, anchored(read(NOTE), 'if (!n.busy && hub !== n.was) {', 'if (false) {', 'the words from when it was opened'), 'old-words'))]]) {
    const p = pageWith(row('a', '1111')); mod.writeNote(p.querySelector('.acct-key-row'), async () => true); draw(p, row('a', '2222')); mod.keepNoteField(); const shown = field(p).value; esc(field(p)); const after = p.querySelector('.acct-note > span').textContent;
    if (!name) ok(shown === '2222' && after === '2222', 'another page changed the note while the field stood open and nothing was written: the field shows the new words, and Esc leaves them', { shown, after }); else ok(after === '1111', 'RED (the words from when it was opened): Esc puts the old note back', after);
    if (name) continue;
    mod.writeNote(p.querySelector('.acct-key-row'), async () => true); type(field(p), '2222 and more'); draw(p, row('a', '3333')); mod.keepNoteField(); const kept = field(p).value; esc(field(p)); ok(kept === '2222 and more' && p.querySelector('.acct-note > span').textContent === '3333', 'words that were typed stay in the field; Esc goes back to what the note is now', kept);
    mod.writeNote(p.querySelector('.acct-key-row'), async () => true); const f = field(p); document.activeElement = f; const quiet = mod.noteBusy(); type(f, '3'); const typed = mod.noteBusy(); f.dispatchEvent(new Ev('compositionstart')); await sleep(1600); const composing = mod.noteBusy(); f.dispatchEvent(new Ev('compositionend')); await sleep(1600); const rests = mod.noteBusy(); document.activeElement = document.body; const away = mod.noteBusy(); esc(f);
    ok(!quiet && typed && composing && !rests && !away, 'busy: while a word is being composed, and for a moment behind a letter; an open field that nobody writes in holds nothing up', { quiet, typed, composing, rests, away });
  }
  // the page's own pass: the block stands until the new one is ready, and gives way in one step
  const pass = cut(src, '      const placed = this._agentsFill.then(async () => {\n', '      if (tab ===');
  const drive = async (text, { busyFor = 0, down = 0, stale = () => false } = {}) => { const body = document.createElement('div'), before = document.createElement('div'), sec = document.createElement('div'), log = []; let asks = 0; body.append(before); let busy = Date.now() + busyFor; const at = Date.now(), hand = { down: down ? at : 0 }; if (down) setTimeout(() => { hand.down = 0; }, down); let fill; const app = { _agentsFill: new Promise((r) => { fill = r; }) };
    const p = new Function('before', 'stale', 'hand', 'noteBusy', 'place', 'sec', 'keepNoteField', 'body', `${text}; return placed;`).call(app, before, stale, hand, () => { asks++; return Date.now() < busy; }, { swap: (f) => { log.push('swap'); f(); } }, sec, () => log.push(sec.parentNode === body ? 'field' : 'too early'), body); const stood = before.parentNode === body; fill(); await p; return { stood, log, asks, took: Date.now() - at, now: body.childNodes.length === 1 && body.childNodes[0] === sec }; };
  const plain = await drive(pass), wait = await drive(pass, { busyFor: 220 }), hand = await drive(pass, { down: 200 }), old = await drive(pass, { stale: () => true });
  ok(plain.stood && plain.now && J(plain.log) === J(['swap', 'field']) && plain.asks === 1 && wait.now && wait.asks > 1 && wait.took >= 200 && hand.now && hand.took >= 180 && !old.now && !old.log.length, 'the old block stands until the new one is ready; the field comes back in the same step; it waits for a word that is being written and for a finger that is down; a pass that a newer one overtook puts nothing there', { plain, wait, hand, old });
}

console.log('③ the small window of a program, by the keys');
{
  const heard = {}, add = globalThis.addEventListener; globalThis.addEventListener = (k, f) => { (heard[k] ||= []).push(f); }; const C = await import(pathToFileURL(M.write(CARDS, read(CARDS), 'keys', { same: true })).href); globalThis.addEventListener = add;
  const key = () => heard.keydown.forEach((f) => f()), pointer = () => heard.pointerdown.forEach((f) => f()), make = () => { const b = document.createElement('button'), pop = document.createElement('div'); pop.dataset.program = 'claude'; pop.innerHTML = '<button class="one">a</button><button class="two">b</button>'; document.body.append(b, pop); b.focus(); return { b, pop }; }, on = (pop, k, more = {}) => { const e = new Ev('keydown', { key: k, ...more }); pop.dispatchEvent(e); return e; };
  key(); const a = make(); C.keysInto(a.pop, a.b); const first = document.activeElement; a.pop.querySelector('.two').focus(); const e = on(a.pop, 'Tab'); ok(first === a.pop.querySelector('.one') && e.defaultPrevented && !a.pop.isConnected && document.activeElement === a.b, 'its first act has the focus; Tab behind the last one closes it and goes back to its button', first && first.className);
  const b = make(); C.keysInto(b.pop, b.b); const mid = on(b.pop, 'Tab').defaultPrevented; on(b.pop, 'Tab', { shiftKey: true }); const back = document.activeElement === b.b; key(); const c = make(); C.keysInto(c.pop, c.b); on(c.pop, 'Escape'); ok(!mid && back && !b.pop.isConnected && document.activeElement === c.b, 'Tab goes from one act to the next, Shift+Tab before the first goes back, and so does Esc', { mid, back });
  pointer(); const d = make(); C.keysInto(d.pop, d.b); ok(document.activeElement === d.b, 'a press of the pointer moves no focus');
  ok((src.match(/keysInto\(pop, at\)/g) || []).length === 1 && read(CARDS).includes('keysInto(pop, one)'), 'both small windows of the page do so: a program\'s, and the list of machines');
}

console.log('④ a machine\'s own sign-in');
{
  const A = { id: 'sub-1', name: 'Studio', email: 'studio@example.com', type: 'subscription', backend: 'claude', loggedIn: true }, ownFacts = (more = {}, claude = { installed: true, loggedIn: true }) => ({ status: { claude }, accounts: { subscription: { loggedIn: true, email: 'studio@example.com' }, verdicts: {}, ...more } });
  const at = (Page, facts, { chosen = 'h1', accounts = [A], dflt = null } = {}) => { const page = Object.assign(new Page(), { _accounts: { accounts, defaultAccountId: dflt }, settings: { get: () => 'manual' } }), ctx = pageCtx({ key: 'claude', hosts: [{ id: 'h1', name: 'box 2' }], chosen, facts: { '': { status: {} }, h1: facts } }); return { page, ctx, on: page._ownOn(ctx, 'claude', A), star: page._starOf(ctx, 'claude', A, {}), rows: page._ownRows(ctx, 'claude'), starts: page._startsWith(ctx, 'claude') }; };
  const plain = at(App, ownFacts()), help = at(App, ownFacts({ keyHelper: true })), all = at(App, ownFacts({ keyHelper: true }), { chosen: null }), other = at(App, { ...ownFacts({ keyHelper: true }), accounts: { subscription: { loggedIn: true, email: 'else@example.com' }, keyHelper: true, verdicts: {} } });
  ok(/start on this one/.test(plain.star) && plain.on.hot === '', 'signed in there as an account of the list: new conversations there start on it', plain.star);
  ok(/acct-warn/.test(help.on.hot) && /apiKeyHelper/.test(help.on.hot) && !/start on this one/.test(help.star) && help.starts.own === null && help.starts.helper === true && /box 2: /.test(all.on.hot), 'a key helper there is billed in its place: that account\'s row says so, by the machine\'s name where several are on show, and no star says that conversations start on it', [help.on.hot, help.star, all.on.hot]);
  ok(help.rows.length === 0 && other.rows.length === 1 && /apiKeyHelper/.test(other.rows[0].html), 'one that is in no list has a row of its own, which says it, as before', other.rows.length);
  ok(src.includes('words: mine.hot + words,') && src.includes('words: mine.hot + (a.loggedIn'), 'both lists of accounts draw it');
  const Red = await pageOf(copy(PAGE, anchored(src, "own: own && own.in && !own.left && !own.helper ? own : null", 'own: own && own.in ? own : null', 'a helper is no matter'), 'helper')); ok(/start on this one/.test(at(Red, ownFacts({ keyHelper: true })).star), 'RED (as it was): the star says that they start on this one, while the key is billed');
  const gone = at(App, { status: { claude: { installed: false, answer: 'none' } }, accounts: { subscription: { loggedIn: true, email: 'mini@example.com' }, verdicts: {} } }), never = at(App, { status: { claude: { installed: false } }, accounts: { subscription: { loggedIn: false }, verdicts: {} } });
  ok(gone.rows.length === 1 && /mini@example\.com/.test(gone.rows[0].html) && gone.rows[0].facts.also.some((x) => /Claude is not on box 2 now/.test(x)) && gone.page._ownItems(gone.ctx, 'claude', gone.ctx.chosen, gone.rows[0].facts.own).every((x) => !/Log in/.test(x.label)) && gone.starts.own === null && never.rows.length === 0, 'the program was taken off that machine and its sign-in stayed: its line stays, says that the program is not there, and offers no sign-in', gone.rows[0] && gone.rows[0].facts.also);
}

console.log('⑤ somebody else\'s sign-in on another machine');
{
  const text = cut(src, '      // …SOMEBODY ELSE\'S THAN THE ONE', '      // Refresh the open Agents surface in place'), run = (reason) => { const told = [], again = []; new Function('accountId', 'latest', 'showToast', 't', 'hostLabel', 'hostId', text).call({ _accounts: { accounts: [{ id: 'sub-1', name: 'Lab', backend: 'claude' }] }, _loginOnHostAs: (o) => again.push(o) }, 'sub-1', { verdicts: { 'sub-1': { usable: !reason, reason, dirEmail: 'somebody.else@example.com' } } }, (w, o) => told.push([w, o]), (k, p = {}) => k.replace(/\{(\w+)\}/g, (m, x) => p[x]), 'gpu', 'h1'); return { told, again }; };
  const bad = run('held-identity-mismatch'), good = run(null); bad.told[0][1].action.run(); ok(bad.told.length === 1 && /The sign-in on gpu is somebody\.else@example\.com, not “Lab”/.test(bad.told[0][0]) && bad.told[0][1].type === 'error' && bad.again[0].id === 'sub-1' && bad.again[0].hostId === 'h1', 'it is said whose sign-in lies there and what cannot start, with the way to do it again', bad); ok(/✓ Login on gpu updated/.test(good.told[0][0]), 'the right one is done', good.told[0][0]);
  const page = new App(), ctx = pageCtx({ key: 'claude', hosts: [{ id: 'h1', name: 'gpu' }], facts: { '': { status: { claude: { installed: true } } }, h1: { status: { claude: { installed: true } }, accounts: { verdicts: { 'sub-1': { usable: false, reason: 'held-identity-mismatch', dirEmail: 'somebody.else@example.com' } } } } } }), w = page._runsWhere(ctx, 'claude', { id: 'sub-1', type: 'subscription', loggedIn: true });
  ok(/gpu \(signed in there as somebody\.else@example\.com\)/.test(w.words) && !/somebody/.test(w.short), 'and at the head of that account\'s «…»', w);
}

console.log('⑥ the Usage window');
{
  // the Usage window names the hub's days, and computes no midnight
  const UW = read('src/lib/usage-window.js'), ask = (text, range) => { const block = cut(text, 'const RANGES = [', '];') + '];', query = cut(text, '  const filterQuery = () => {', '\n  };') + '\n  };'; const names = []; return new Function('t', 'DAY', 'QUARTER_MS', 'state', `${/const startOfToday/.test(text) ? cut(text, 'const startOfToday', '\n') : ''}\n${block}\n${query}\nreturn filterQuery().toString();`)((x) => x, 864e5, 9e5, { range, custom: null, ...names }); };
  ok(ask(UW, 'today') === 'span=today' && ask(UW, '7d') === 'span=week' && /^from=\d+$/.test(ask(UW, '30d')), '«Today» and «7 days» are asked by their names: one word, one figure, on both pages and in every time zone', [ask(UW, 'today'), ask(UW, '7d'), ask(UW, '30d')]);
  const { installUsageMeter } = await import(url(METER)).then((m) => ({ installUsageMeter: Object.values(m).find((f) => typeof f === 'function' && /^install/.test(f.name)) })); class P { } installUsageMeter(P); const p = new P(), sent = [], real = globalThis.fetch; globalThis.fetch = async (u) => { sent.push(String(u)); return { ok: true, status: 200, json: async () => ({}) }; };
  Object.assign(p, { _accounts: { accounts: [{ id: 'pv-stands00', name: 'DeepSeek', type: 'provider', backend: 'claude' }], defaultAccountId: 'pv-stands00' }, settings: { get: () => 'auto' }, _usageGlobal: { loggedIn: true, email: 'own@example.com' } }); const target = p._claudeSelResolved().target; p._maybeAutoRefreshQuota(); await p._refreshQuotaOnDemand(null, { silent: true }); await sleep(10); const own = Object.assign(new P(), { _accounts: { accounts: [], defaultAccountId: null }, settings: { get: () => 'auto' } })._claudeSelResolved().target; globalThis.fetch = real;
  ok(target === null && !sent.length && own === '__global__', 'the default is a key paid by use: nothing is asked, least of all this computer\'s own sign-in in its place', { target, sent, own });
  ok(/const body = byUse \? '' : noData/.test(read(METER)) && /odMode === 'off' \? '' : byUse \? ''/.test(read(METER)) && /const cBody = cByUse \? '' : cNoData/.test(read(METER)) && /const cxRefreshBtn = !cByUse && /.test(read(METER)), '…and its part of the popup draws neither the press nor «no usage captured yet»');
}

console.log('⑦ two refusals, and a cancel');
{
  const p = Object.assign(new App(), { settings: { get: () => null }, sidebar: { _allSessions: [] }, _accounts: { accounts: [{ id: 'cxs-1', name: 'With a friend', type: 'subscription', backend: 'codex' }] }, _usageKeyName: (id) => (id === 'cxs-1' ? 'With a friend' : 'CLI login'), refreshUsage() { } }), real = globalThis.fetch, { default: _d, ...m } = await import(url(METER)); void _d; Object.values(m).find((f) => typeof f === 'function' && /^install/.test(f.name))(App);
  clear(); globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({ error: 'made up' }) }); await p._refreshCodexQuota(null, { key: 'cxs-1' }); const w = said(); globalThis.fetch = real; ok(/With a friend/.test(w) && !/CLI login/.test(w), 'a ChatGPT account\'s refresh that failed in the hub names that account', w);
  const recheck = cut(src, '      const doRecheck = async () => {', '\n      };') + '\n      };', ask = async (text, answer) => { const told = []; await new Function('fetchJson', 'id', 'READ_FAILURE', 'showToast', 't', 'login', 'a', 'refresh', 'refreshAnswerWords', 'usageDoorWords', 'refreshUnsavedWords', `return (async () => { ${text} await doRecheck(); })();`).call({ _applyUsage() { } }, async () => answer, 'agy-1', {}, (x) => told.push(x), (k, q = {}) => k.replace(/\{(\w+)\}/g, (z, n) => q[n]), 'Google', { name: 'Home' }, () => { }, () => ({ text: '' }), {}, () => null).catch((e) => told.push('THREW ' + e.message)); return told.join(' | '); };
  const failed = await ask(recheck, { error: 'the hub failed' }), away = await ask(recheck, null), out = await ask(recheck, { loggedIn: false }); ok(/Could not read “Home” — the hub failed/.test(failed) && /Could not read “Home” — server unreachable/.test(away) && /Still not signed in/.test(out), 'a Google account whose hub failed is not said to be signed out; one that is, is', { failed, away, out });
  const add = cut(src, '    const addApiKey = async () => {', '\n    };') + '\n    };', type = async (text, answers) => { const sent = []; await new Function('showInputDialog', 't', 'fetchJson', 'showToast', 'refresh', 'done', `return (async () => { ${text} await addApiKey(); })();`)(async () => answers.shift(), (x) => x, async (u, o) => { sent.push(JSON.parse(o.body)); return { account: { name: 'x', id: 'acct-1' } }; }, () => { }, () => { }, () => { }); return sent; }, KEY = ['sk', 'made-up'].join('-');
  ok(!(await type(add, [KEY, null])).length && (await type(add, [KEY, '']))[0].name === '' && (await type(add, [KEY, 'Mine']))[0].name === 'Mine', '«Cancel» in the question for the name stores no key; a name left empty is a «Save»');
  ok((await type(anchored(add, "if (name === null || name === undefined) return;", '', 'a cancel that saves'), [KEY, null])).length === 1, 'RED (as it was): the paid key is stored all the same');
}

console.log('⑧ not known is not «not installed»');
{
  const acts = cut(src, '    const actsOf = (b, m, newest) => {', '\n    };') + '\n    };', of = (info, text = acts, home = false) => new Function('factsOf', 'ownProgramView', 't', 'tc', 'versionOf', 'installOn', 'UI_ICONS', 'installPurpose', 'runOn', 'looks', 'cliNewerCopyWords', 'versionCmp', 'updateOf', 'hookOf', 'takeOff', 'ago', 'BACKENDS', `${text} return actsOf;`).call({ _ownSignIn: () => null, _watchProgram() { } }, () => ({ status: { claude: info } }), () => null, (k, q = {}) => k.replace(/\{(\w+)\}/g, (z, n) => q[n]), (at, k) => k, (i) => i.version || '', () => null, {}, () => '', () => { }, {}, () => null, () => 0, () => ({}), () => null, () => { }, () => '5 min ago', [])({ key: 'claude', label: 'Claude Code', installCmd: 'install it' }, { id: home ? '' : 'h1', name: 'gpu', home }, '');
  const none = of({ installed: false, answer: 'none' }), mute = of({ answer: 'unanswered' }), old = of({ installed: true, version: '2.1', seenAt: 5 }), hub = of({ installed: false, answer: 'unanswered' }, acts, true);
  ok(!!none.install && !none.unsure && !mute.install && /not known whether it is installed/.test(mute.unsure) && !hub.install && !!hub.unsure && !old.unsure && /seen 5 min ago/.test(old.seen) && !old.install, '«Install» stands only where the login shell has said that there is none; one that was seen before is there, with the time', { none: Object.keys(none), mute: mute.unsure, old: old.seen });
  const red = of({ answer: 'unanswered' }, anchored(acts, "if (!info.installed && !own && (info.installed === undefined || info.answer === 'unanswered'))", 'if (false)', 'no answer is none')); ok(!!red.install, 'RED (no answer taken for none): an install is offered over what may stand there', red.install && red.install.tip);
  const C = await import(url(CARDS)), box = C.machineChips([{ m: { id: 'h1', name: 'gpu' }, ver: '', say: 'not known' }, { m: { id: 'h2', name: 'mini' }, ver: '2.1', say: 'seen 5 min ago' }], { open() { }, label: 'Claude Code' }), chips = box.querySelectorAll('.prog-chip'); ok(/gpu · not known/.test(chips[0].title) && chips[0].querySelector('small').textContent === '?' && /mini · 2\.1 · seen 5 min ago/.test(chips[1].title), 'its chip says so too', chips.map((c) => c.title));
}
console.log('⑨ the «…» of a program');
{
  // pressed with what the page hands it, and nothing else: a name that is declared nowhere throws at the press, and no menu opens
  const menu = cut(src, "        const more = iconButton({ icon: ROSTER_ICONS.DOTS, tip: t('{name}: more actions'", '        // ONE ⟳');
  const press = (text, over = {}) => {
    let items = null; const it = { m: { id: '', name: 'hub' }, info: { installed: true }, ver: '2.1.341' }, env = { iconButton: (o) => o, ROSTER_ICONS: {}, t: (x, v = {}) => x.replace(/\{(\w+)\}/g, (_, k) => v[k]), escHtml: (x) => String(x), b: { key: 'claude', label: 'Claude Code', cliName: 'claude' }, solo: it, on: [it], own: null, card: {}, folded: false, add: null, absent: false, withHub: false, programs: [], view: [], SETTINGS_SCHEMA: {},
      thereOf: () => ({ head: ['<i>there</i>'], items: [{ label: 'Update…' }] }), ownActs: () => [], openAll() { }, signInOn: () => false, allLinesItems: () => [{ label: 'Open all' }], notOffered: () => [], askAnew() { }, refresh() { }, done() { }, pageMenu: (at, its) => { items = its; }, ...over };
    try { new Function('env', `with (env) { ${text} return more; }`).call({}, env).act({ getBoundingClientRect: () => ({}) }); } catch (e) { return `${e.name}: ${e.message}`; }
    return items.map((x) => x.captionHtml || x.label || '—');
  };
  const one = press(menu), two = { m: { id: 'h1', name: 'gpu' }, info: { installed: true }, ver: '2.1.335', update: true }, many = press(menu, { solo: null, on: [two, { ...two, update: false }], own: { lines: ['signed in as somebody'], recheck: 'Look again' } });
  ok(J(one) === J(['<span class="row-head-line">2.1.341</span><i>there</i>', '—', 'Open all', 'Update…', 'Re-check']) && J(many) === J(['<span class="row-head-line">signed in as somebody</span>', '—', 'Open all', 'Update…', 'Look again']), 'it opens, on one machine and on several: what stands there, then what can be done', { one, many });
  const red = press(anchored(menu, '[...(own ? own.lines : []).filter(Boolean)', '[...[money.title, ...(own ? own.lines : [])].filter(Boolean)', 'a name that went')); ok(/^ReferenceError: money/.test(red), 'RED (it reads the strip\'s money, which went with the dollars): the press throws, and nothing opens', red);
}
console.log('⑩ an act that ends while the page looks at that machine');
{
  const look = cut(src, '    const lookAt = (m, {', '    /** …and before the first of them'), h1 = { id: 'h1', name: 'gpu' }, hub = { id: '', home: true };
  /** one look that is held; `mid`: what happens meanwhile → how often the machine was asked for its programs, what stands written at the end, who asked last */
  const drive = async (text, m, mid) => {
    let there = '2.1.355', hold = null; const asked = [], looks = {}, page = { _takeHostFacts() { } }, fetchJson = async (u, o = {}) => { if (!/backend-status(\?recheck=1)?$/.test(u)) return {}; asked.push(o.byItself === true); const says = there; if (asked.length === 1) await new Promise((r) => { hold = r; }); return { claude: { installed: !!says, version: says } }; };
    const lookAt = new Function('looks', 'fetchJson', 't', 'refusedByName', 'LOOK_KEEP_MS', 'BACKENDS', 'readCopies', 'withHostKeyTail', `${text}\nreturn lookAt;`).call(page, looks, fetchJson, (x) => x, () => false, 60e3, [], async () => null, async (id, r) => r), first = lookAt(m, { byItself: true }); await sleep(5);
    const gone = () => { there = ''; }; let second = null; await mid({ gone, old: () => { looks[m.id].at = 0; }, due: () => { page._cliRecheckDue = true; }, again: (o) => { second = lookAt(m, o); } }); hold(); const moved = await first; if (second) await second; const kept = await lookAt({ ...m, home: false }, {}); return { asked, version: looks[m.id].facts.status.claude.version, moved, kept };
  };
  const removed = async (w) => { w.gone(); w.old(); w.again({}); }, own = async (w) => { w.gone(); w.due(); w.again({ byItself: true }); }, drawn = async (w) => { w.again({}); w.again({ byItself: true }); };
  const a = await drive(look, h1, removed), b = await drive(look, hub, own), c = await drive(look, h1, drawn);
  ok(J(a) === J({ asked: [true, false], version: '', moved: true, kept: false }) && b.asked.length === 2 && b.version === '', 'the program is taken off while a look is on its way: that look began before, so one more is made, by the person who asked meanwhile, and the row says what is there now; on this computer the same', { a, b });
  ok(c.asked.length === 1 && c.version === '2.1.355', 'the page drawn again meanwhile, and nothing done on that machine: one look is enough', c);
  const red = await drive(anchored(look, 'const old = at.at === 0 || (m.home && !!this._cliRecheckDue),', 'const old = false,', 'the look that was on its way counts'), h1, removed); ok(red.asked.length === 1 && red.version === '2.1.355', 'RED (the look that was on its way counts): the row goes on with the version of a program that is gone', red);
}

console.log('⑪ a sign-in on a machine that cannot say whether one stands there');
{
  const box = () => document.body.querySelectorAll('.confirm-dialog, .modal-overlay, .dialog-overlay, [role="dialog"]').at(-1), go = async (Page, o, yes) => {
    const ran = [], page = Object.assign(new Page(), { _accounts: { accounts: [] }, _watchHostLogin() { }, _watchOwnSignIn() { } }), p = page._ownLogin({ backends: [{ key: 'claude', label: 'Claude Code', loginCmd: 'sign in' }], runOn: (m, cmd) => ran.push(m.id) }, 'claude', { id: 'h1', name: 'gpu' }, o); await sleep(20); const b = box(), text = b ? b.textContent : ''; if (b) b.querySelectorAll('button').find((x) => (yes ? /Open login terminal/ : /Cancel/).test(x.textContent)).click(); await p; return { text, ran: ran.length };
  };
  const facts = (loggedIn) => ({ status: { claude: { installed: true, loggedIn } }, accounts: { subscription: {}, verdicts: {} } }), ownOf = (loggedIn) => { const page = Object.assign(new App(), { _accounts: { accounts: [] } }), ctx = pageCtx({ key: 'claude', hosts: [{ id: 'h1', name: 'gpu' }], chosen: 'h1', facts: { '': { status: {} }, h1: facts(loggedIn) } }); return page._ownSignIn(ctx, 'claude', ctx.chosen); };
  const mute = ownOf(null), none = ownOf(false), no = await go(App, mute, false), yes = await go(App, mute, true), plain = await go(App, none, true);
  ok(mute.unseen === true && !mute.in && none.unseen === false && /cannot be seen from here/.test(no.text) && /takes the place/.test(no.text) && no.ran === 0 && yes.ran === 1 && plain.text === '' && plain.ran === 1, 'it asks first and says why, and only a yes opens the terminal; where that machine said that nobody is signed in, nothing is asked', { mute: [mute.in, mute.unseen], no, yes, plain });
  const Red = await pageOf(copy(PAGE, anchored(src, 'if (!o.in && o.unseen && !(await', 'if (false && !(await', 'not seen is nobody'), 'unseen')), red = await go(Red, mute, true); ok(red.text === '' && red.ran === 1, 'RED (not seen taken for nobody): the terminal opens, and somebody else\'s sign-in there may be gone', red);
}
await sleep(80); dom.restore();
report();
