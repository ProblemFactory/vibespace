#!/usr/bin/env node
// THE ★ PICKS THE ANTIGRAVITY ACCOUNT YOU CHOOSE (lane antigravity-card-fixes, the owner 2026-10-20: Manage agents ›
// Antigravity CLI showed 「Google 登录 未登录 ★」 over 「Personal Ultra 已登录 ☆」, and a click on Personal Ultra's star
// changed nothing). The click posted, the server stored the harness's own field (accounts.setDefault →
// defaultAntigravityAccountId, the descriptor's creds.defaultIdField) — and the CLIENT'S ACCOUNT CACHE copied two
// hand-picked fields from the answer (claude's defaultAccountId, codex's defaultCodexAccountId), so every read of
// antigravity's field (the roster's star, the New Session dialog's default, the resume verdict) saw undefined and the
// machine login stayed ★. The cache now copies EVERY harness's field (agent-meta accountDefaultsOf, off the billing rows).
// DOM-mini: the REAL roster renderers (src/lib/manage-agents.js) over a fake document, the REAL refreshAccounts body
// (lifted from src/lib/app.js), the REAL client fetch helpers over a stubbed fetch that answers from the REAL accounts
// store (src/accounts.js, a scratch data dir) the way the routes do.
//   ① accountDefaultsOf (PURE) carries every billing row's field;
//   ② antigravity: no default ⇒ the machine login is ★; a click on an account's ☆ posts {id, backend}, the store keeps
//      defaultAntigravityAccountId, the refresh draws that account ★ and the machine row ☆; clearing goes back;
//   ③ the codex twin (its roster reads defaultCodexAccountId by name — it was never broken; pinned so it stays so);
//   ④ the accounts-updated push keeps the field too (the other cache writer);
//   ⑤ NEGATIVE CONTROLS: the pre-fix refreshAccounts body ⇒ the antigravity ★ leg RED (codex stays green); a roster
//      copy reading the CLAUDE field (defaultAccountId) ⇒ RED;
//   ⑤b the accounts' own read (lane bl-ci): the list alone is the answer, the ends of the stored values are asked behind it, only the
//      newest read says «could not be read», an answer with an error empties nothing — app.js's own bodies, each with its RED.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { addOffers, installPageDom, pageCtx } from './lib/page-dom.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }

const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));

// ── the document: a small one that the real renderers write into (scripts/lib/page-dom.mjs) ──
const { document: doc } = installPageDom();
/** The roster's rows as data: [{ id, def }] — `def` = the row's star is on: the one that a person chose (then the row is the default too), or, where nobody chose, the sign-in that new conversations start on (`is-here`, a mark and no press). */
const rowsOf = (left) => (left ? left.querySelectorAll('.acct-key-row') : []).map((r) => { const s = r.querySelector('.acct-key-actions > .acct-def'), on = !!s && s.classList.contains('on'), here = !!s && s.classList.contains('is-here'); return { id: r.dataset.id, def: on, here, half: r.classList.contains('is-default') !== (on && !here) }; });

// ── the REAL accounts store in a scratch data dir (HOME = a scratch machine home) ──
const ROOT = scratch('manage-agents');
fs.rmSync(ROOT, { recursive: true, force: true });
const MACHINE = path.join(ROOT, 'machine-home'), DATA = path.join(ROOT, 'data');
fs.mkdirSync(MACHINE, { recursive: true }); fs.mkdirSync(DATA, { recursive: true });
process.env.HOME = MACHINE;
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const am = new AccountManager({ dataDir: DATA });
const g1 = am.createHomeSubscription('antigravity', { name: 'Personal Ultra' });
const g2 = am.createHomeSubscription('antigravity', { name: 'Work' });
for (const g of [g1, g2]) { fs.writeFileSync(path.join(g.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(g.id); }
const c1 = am.createCodexSubscription({ name: 'ChatGPT A' });

// ── fetch, answered the way the routes answer (src/server/account-usage-routes.js) ──
const posted = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const answer = (body, status = 200) => ({ ok: status < 400, status, statusText: '', json: async () => body });
  if (u === '/api/accounts' && (!opts.method || opts.method === 'GET')) return answer({ ...am.list(), subscription: {}, cliKey: {} });
  if (u === '/api/accounts/tails' && opts.method === 'POST') {   // B-ba7d: the person's read (src/routes/account-tails.js); B-ee0a: { hostId } ⇒ that machine's CLI-key tail
    const b = (() => { try { return JSON.parse(opts.body || '{}'); } catch { return {}; } })();
    if (!b.hostId) globalThis.__tailsAsks = (globalThis.__tailsAsks || 0) + 1;   // the accounts' read asked (B-ee0a smalls: one a push)
    if (globalThis.__tailsRefused) return answer({ ok: false, code: 'human_only' }, 403);
    if (globalThis.__tailsHang) return new Promise((_, no) => { opts.signal?.addEventListener('abort', () => no(opts.signal.reason)); });   // no answer: only the page's own bound ends it
    if (b.hostId) return answer({ ok: true, tails: { hostCliKey: globalThis.__hostTail ?? null } });
    const tails = am.keyTails();   // read FIRST: the CLI key just read may move the word (as the route does)
    return answer({ ok: true, tails, gen: am.tailsGen() });
  }
  if (u === '/api/accounts/default' && opts.method === 'POST') {
    const b = JSON.parse(opts.body || '{}'); posted.push(b);
    try { am.setDefault(b.id || null, b.backend || 'claude'); return answer({ success: true }); } catch (e) { return answer({ error: e.message }, 400); }
  }
  return answer({ error: 'unexpected ' + u }, 404);
};
const { fetchJson } = await import(path.join(REPO, 'src/lib/utils.js'));
const ATL = await import(path.join(REPO, 'src/lib/account-tails.js'));   // B-ba7d: the refresh body and the push line lay the person's tails on

// ── THE REAL refreshAccounts body, lifted from app.js (a control swaps in the pre-fix line) ──
const APP = read('src/lib/app.js');
const RA = /\n  refreshAccounts\(\) \{\n([\s\S]*?)\n  \}\n/.exec(APP);
const PRE_LINE = "      if (d) this._accounts = { accounts: d.accounts || [], defaultAccountId: d.defaultAccountId || null, defaultCodexAccountId: d.defaultCodexAccountId || null, subscription: d.subscription || {}, cliKey: d.cliKey || {} };";
const refreshFrom = (body) => new Function('fetchJson', 'accountDefaultsOf', 'accountRowsOf', 'askTails', 'withTails', 'olderList', `return function refreshAccounts() {\n${body}\n}`)(fetchJson, AM.accountDefaultsOf, AM.accountRowsOf, ATL.askTails, ATL.withTails, ATL.olderList);   // accountRowsOf: lane lg-providers U5 (the providers' rows beside the accounts)
const PUSH = /if \(msg\.type === 'accounts-updated' && Array\.isArray\(msg\.accounts\)\) \{\n\s*(this\._accounts = [^\n]*)\n/.exec(APP);

/** ② ③ ④ as rows, over a roster module and a refreshAccounts body. */
async function starLegs(Mod, raBody) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof pass !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof pass}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); return (out.push({ name, pass: !!pass, detail })); };
  am.setDefault(null, 'antigravity'); am.setDefault(null, 'codex');
  class App { }
  Mod.installManageAgents(App, {});
  const app = new App();
  app.refreshAccounts = refreshFrom(raBody);
  app._acctUsageHtml = () => '';
  app.settings = { get: () => null };
  let refreshes = 0;
  const render = async (be) => {
    const st = { [be]: { installed: true, loggedIn: true, email: 'own@example.invalid' } }, ctx = pageCtx({ key: be, st, refresh: () => { refreshes++; } });   // (the CLI is signed in by itself too: its own sign-in is a row like the others)
    if (be === 'codex') await app._renderCodexAccounts(ctx); else await app._renderHomeAccounts(ctx, be);
    const left = ctx.body.querySelector('.acct-list')?.parentElement || null;
    return { rows: rowsOf(left), left };
  };
  const click = async (left, id) => { left.querySelector(`.acct-key-row[data-id="${id}"] .acct-def`).click(); for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };
  // antigravity
  let r = await render('antigravity');
  const defs = (rows) => rows.filter((x) => x.def).map((x) => x.id).join(',');
  leg('antigravity, no default: the machine login wears the ★ (a mark: what new conversations start on here) and both Google accounts ☆', defs(r.rows) === '__home_global__' && r.rows.find((x) => x.def).here && r.rows.length === 3 && !r.rows.some((x) => x.half), JSON.stringify(r.rows));
  await click(r.left, g1.id);
  leg('a click on Personal Ultra\'s ☆ posts {id, backend: antigravity} and the store keeps defaultAntigravityAccountId', posted.at(-1)?.id === g1.id && posted.at(-1)?.backend === 'antigravity' && am.list().defaultAntigravityAccountId === g1.id && refreshes === 1, JSON.stringify(posted.at(-1)));
  r = await render('antigravity');
  leg('THE REPORT: the refresh draws Personal Ultra ★ and the machine login none (the star moved)', defs(r.rows) === g1.id && !r.rows.some((x) => x.here) && !r.rows.some((x) => x.half), JSON.stringify(r.rows));
  await click(r.left, g2.id);
  r = await render('antigravity');
  leg('a click on Work moves the ★ there (one ★ at a time)', defs(r.rows) === g2.id, JSON.stringify(r.rows));
  await click(r.left, g2.id);
  r = await render('antigravity');
  leg('a click on the ★ itself clears it: the machine login is ★ again', defs(r.rows) === '__home_global__' && am.list().defaultAntigravityAccountId === null, JSON.stringify(r.rows));
  await click(r.left, g1.id);
  leg('…the claude and codex defaults never moved', am.list().defaultAccountId === null && am.list().defaultCodexAccountId === null);
  leg('the cache the New Session dialog and the resume verdict read carries antigravity\'s field (billingRow(be).defaultIdField)', (await app.refreshAccounts())?.[AM.billingRow('antigravity').defaultIdField] === g1.id);
  // codex twin
  let c = await render('codex');
  leg('codex, no default: its machine login is ★', defs(c.rows) === '__codex_global__', JSON.stringify(c.rows));
  am.setDefault(c1.id, 'codex');
  c = await render('codex');
  leg('THE CODEX TWIN: a starred ChatGPT account draws ★ and un-stars the machine row', defs(c.rows) === c1.id, JSON.stringify(c.rows));
  am.setDefault(null, 'codex');
  // the push
  if (PUSH) {
    const self = { _accounts: { accounts: [], subscription: { x: 1 } } };
    const msg = { type: 'accounts-updated', ...am.list() };
    new Function('msg', 'accountDefaultsOf', 'accountRowsOf', 'withTails', PUSH[1]).call(self, msg, AM.accountDefaultsOf, AM.accountRowsOf, ATL.withTails);   // accountRowsOf: lane lg-providers U5 (the push carries the providers' rows too)
    leg('the accounts-updated push keeps antigravity\'s field (and the fields it does not carry)', self._accounts.defaultAntigravityAccountId === g1.id && self._accounts.subscription?.x === 1, JSON.stringify(self._accounts));
  } else leg('the accounts-updated push line is found in app.js', false);
  am.setDefault(null, 'antigravity');
  return out;
}

console.log('① accountDefaultsOf (PURE)');
{
  const fields = AM.defaultIdFields();
  ok(`every billing row's field, read off the rows: ${fields.join(', ')}`, gateOf(['defaultAccountId', 'defaultCodexAccountId', 'defaultAntigravityAccountId'].every((f) => fields.includes(f))) && verdictOf(Object.keys(AM.BACKEND_META).every((be) => fields.includes(AM.billingRow(be).defaultIdField))));
  const d = AM.accountDefaultsOf({ defaultAccountId: 'a', defaultCodexAccountId: 'b', defaultAntigravityAccountId: 'c', other: 1 });
  ok('an answer\'s fields are copied, nothing else', d.defaultAccountId === 'a' && d.defaultCodexAccountId === 'b' && d.defaultAntigravityAccountId === 'c' && !('other' in d));
  ok('a missing field / no answer ⇒ null each', gateOf(Object.values(AM.accountDefaultsOf({})).every((v) => v === null)) && verdictOf(Object.values(AM.accountDefaultsOf(null)).every((v) => v === null)));
}

console.log('② ③ ④ the rosters over the real store');
ok('app.js\'s refreshAccounts body is found (the legs run the product\'s own line)', !!RA && verdictOf(/\.\.\.accountDefaultsOf\(d\)/.test(RA[1])));
for (const x of await starLegs(MA, RA ? RA[1] : '')) ok(x.name, verdictOf(x.pass), x.detail);

console.log('— wiring');
{
  ok('both client cache writers copy every harness\'s field through accountDefaultsOf (no hand-picked default field left in app.js)', (APP.match(/\.\.\.accountDefaultsOf\(/g) || []).length === 3 && !/defaultCodexAccountId:/.test(APP) && !/defaultAccountId: (d|msg)\./.test(APP));
  const ma = read('src/lib/manage-agents.js');
  ok('the isolated-home roster reads ITS harness\'s field (bill.defaultIdField), never claude\'s', verdictOf(/const defId = accts\[bill\.defaultIdField\] \|\| null;/.test(ma)));
}

console.log('⑤ negative controls');
{
  ok('control pre-fix: the base refreshAccounts line is swapped in', !!RA);
  const pre = RA ? RA[1].replace(/^ {6}if \(d\) this\._accounts = [^\n]*$/m, PRE_LINE) : '';
  ok('…the swap took (the pre-fix line is in the body)', verdictOf(pre.includes(PRE_LINE)));
  const redP = (await starLegs(MA, pre)).filter((x) => !x.pass).map((x) => x.name);
  ok(`control pre-fix cache (two hand-picked fields — the owner's card): THE REPORT leg is RED (${redP.length} red), the codex twin stays green`, gateOf(redP.some((n) => /^THE REPORT/.test(n))) && !redP.some((n) => /CODEX TWIN/.test(n)), redP.join(' | ').slice(0, 300));
  const M = mutantCopies('manage-agents', REPO);
  const SRC = read('src/lib/manage-agents.js');
  const FIND = 'const defId = accts[bill.defaultIdField] || null;';
  ok('control claude-field: the roster line exists', verdictOf(SRC.includes(FIND)));
  const f = M.write('src/lib/manage-agents.js', editAnchor(SRC, FIND, 'const defId = accts.defaultAccountId || null;', "src/lib/manage-agents.js"), 'claude-field');
  const Mut = await import(pathToFileURL(f).href);
  const redM = (await starLegs(Mut, RA ? RA[1] : '')).filter((x) => !x.pass).map((x) => x.name);
  ok(`control claude-field (the roster reads defaultAccountId): THE REPORT leg is RED (${redM.length} red)`, verdictOf(redM.some((n) => /^THE REPORT/.test(n))), redM.join(' | ').slice(0, 300));
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// ── THE ACCOUNTS' OWN READ (lane bl-ci): app.js's refreshAccounts and _accountsUnread as they are, over answers and timers the leg hands out one by one.
// The LIST is the answer — the ends of the stored values are asked behind it, and an ask of theirs that hangs holds nothing; only the newest read says
// «could not be read»; an answer that carries an error leaves the list read before. RED: the same body with one of them undone
console.log('⑤b the accounts\' own read');
{
  const UNREAD = /\n  _accountsUnread\(\) \{\n([\s\S]*?)\n  \}\n/.exec(APP);
  const PUSHED = /\n( {8}this\._accounts = \{ \.\.\.\(this\._accounts \|\| \{\}\), accounts: accountRowsOf\(withTails\(msg\)\)[\s\S]*?\n {8}askTails\(msg\.tailsGen\)[^\n]*)\n/.exec(APP);
  ok('app.js\'s _accountsUnread body and its push of the accounts are found', !!UNREAD && !!PUSHED);
  const LIST = (gen, ...ids) => ({ accounts: ids.map((id) => ({ id, type: 'api', name: id })), tailsGen: gen });
  const page = (body, push = PUSHED ? PUSHED[1] : '') => {
    const lists = [], tails = [], timers = [], asks = [], drawn = []; let last = {};   // `last`: the ends the page read last, as account-tails.js keeps them (a refused ask leaves none)
    const app = new Function('fetchJson', 'accountDefaultsOf', 'accountRowsOf', 'askTails', 'withTails', 'olderList', 'setTimeout', 'clearTimeout', 'AbortSignal', `return { refreshAccounts() {\n${body}\n}, _accountsUnread() {\n${UNREAD ? UNREAD[1] : ''}\n}, push(msg) {\n${push}\n} };`)(
      (u, o) => { asks.push(o?.signal?.ms || 0); return new Promise((r) => lists.push(r)); }, AM.accountDefaultsOf, AM.accountRowsOf, () => new Promise((r) => tails.push(r)), (d, tl) => ATL.withTails(d, tl || last), ATL.olderList,
      (f, ms) => timers.push({ f, ms, on: true }), (id) => { if (timers[id - 1]) timers[id - 1].on = false; }, { timeout: (ms) => ({ ms }) });
    const turn = () => new Promise((r) => setImmediate(r));
    const now = () => [String(app._accounts?.answered), (app._accounts?.accounts || []).map((a) => a.id + (a.tail ? ' …' + a.tail : '')).join('+')].join(' ');
    app._nsFollowAccounts = () => drawn.push(now());   // an open New Session form, drawn from what stands then
    return { app, timers, asks, drawn, now, list: async (i, d) => { lists[i](d); await turn(); }, tails: async (i, d) => { last = { accounts: d }; tails[i](last); await turn(); }, due: (i) => { const x = timers[i]; if (x && x.on) { x.on = false; x.f(); } } };
  };
  const reads = async (body) => {
    const out = {};
    { const p = page(body); p.app.refreshAccounts(); await p.list(0, LIST('g1', 'a')); out.hang = p.now(); p.due(0); out.hangLate = p.now(); await p.tails(0, { a: 'Wm3k' }); out.tails = p.now(); }
    { const p = page(body); p.app.refreshAccounts(); p.app.refreshAccounts(); p.due(0); out.older = p.now(); await p.list(0, null); out.olderFails = p.now(); p.due(1); out.newest = p.now(); await p.list(1, LIST('g1', 'a')); out.lands = p.now(); out.bound = p.timers.map((x) => x.ms).join(); out.asks = p.asks.join(); }
    { const p = page(body); p.app.refreshAccounts(); await p.list(0, LIST('g1', 'a', 'b')); await p.tails(0, {}); p.app.refreshAccounts(); await p.list(1, { error: 'the suite: not now' }); out.error = p.now(); p.app.refreshAccounts(); await p.list(2, { hostNames: {} }); out.noList = p.now(); }
    { const p = page(body); p.app.refreshAccounts(); await p.list(0, { error: 'the suite: not now' }); out.firstError = p.now(); }
    { const p = page(body); p.app.refreshAccounts(); await p.list(0, LIST('g1', 'a')); p.app._accounts = { ...p.app._accounts, accounts: [{ id: 'pushed' }] }; await p.tails(0, { a: 'Wm3k' }); out.pushed = p.now(); }
    return out;
  };
  // a key replaced elsewhere: its push asks for the ends, a read of the list lands meanwhile (with one account more), and the asks are refused — the old end goes, the newer list stays
  const rekeyed = async (push) => { const p = page(BODY, push), out = {}; p.app.refreshAccounts(); await p.list(0, LIST('g1', 'a')); await p.tails(0, { a: 'Wm3k' }); p.app.push(LIST('g2', 'a')); out.push = p.now(); await p.tails(1, {}); out.refused = p.now(); out.form = p.drawn.at(-1);
    p.app.push(LIST('g3', 'a')); p.app.refreshAccounts(); await p.list(1, LIST('g3', 'a', 'b')); await p.tails(2, {}); await p.tails(3, {}); out.newer = p.now(); return out; };
  const BODY = RA ? RA[1] : '', is = await reads(BODY);
  ok('the list stands as soon as it answers, while the ask behind it hangs — nothing is «not read» then, at its time either; the ends are laid on when they come', is.hang === 'true a' && is.hangLate === 'true a' && is.tails === 'true a …Wm3k', is);
  ok('two reads on their way: the older one\'s time, or its failure, says nothing; the newest one\'s time does (15 s each); a list that lands after all is taken, and is waited for 30 s', is.older === 'undefined ' && is.olderFails === 'undefined ' && is.newest === 'false ' && is.lands === 'true a' && is.bound === '15000,15000' && is.asks === '30000,30000', is);
  ok('an answer that carries an error, or no list, leaves the list read before; with none read before the accounts are «not read»', is.error === 'true a+b' && is.noList === 'true a+b' && is.firstError === 'false ', is);
  ok('a push that came while the ends were asked stands (it asks for its own)', is.pushed === 'true pushed', is);
  const key = await rekeyed(), keyR = await rekeyed(anchored(PUSHED ? PUSHED[1] : '', 'if (this._accounts === laid) this._accounts = { ...laid, accounts: withTails({ accounts: rows }).accounts };', 'if (this._accounts && Array.isArray(this._accounts.accounts)) this._accounts = { ...this._accounts, accounts: withTails({ accounts: this._accounts.accounts }).accounts };', 'the push that lays on whatever stands'));
  ok('a push lays the ends read last at once and its own answer behind it: refused, the end goes; a list read since stands. RED the release\'s line keeps the end of the key replaced', key.push === 'true a …Wm3k' && key.refused === 'true a' && key.newer === 'true a+b' && keyR.refused === 'true a …Wm3k', { key, keyR });
  const formR = await rekeyed(anchored(PUSHED ? PUSHED[1] : '', ' this._nsFollowAccounts?.(); });', ' });', 'the push that does not tell the form'));
  ok('…and the open New Session form is drawn from it; RED a push that does not tell the form: it keeps the end of the key replaced', key.form === 'true a' && formR.form === 'true a …Wm3k', { key, formR });
  const red = async (from, to, what) => reads(anchored(BODY, from, to, what));
  const waits = await red("      const laid = lay(withTails(d0));\n      return askTails(d0.tailsGen).then((tl) => (this._accounts === laid ? lay(withTails(d0, tl)) : this._accounts));", "      return askTails(d0.tailsGen).then((tl) => lay(withTails(d0, tl)));", 'the list that waits for the ask behind it');
  ok('RED (the list laid only once the second ask answered): one that hangs, and the page has no accounts', waits.hang === 'undefined ' && waits.pushed === 'true a …Wm3k', waits);
  const all = await red('if (n === this._acctAsk) ', '', 'every read that speaks');
  ok('RED (every read speaks): the older one\'s time says «not read» while the newer is on its way', all.older === 'false ', all);
  const empties = await red('if (!d0 || d0.error || !Array.isArray(d0.accounts)) return none();', 'if (!d0) return none();', 'an error taken for a list');
  ok('RED (an error taken for a list): the list read before is emptied', empties.error === 'true ', empties);
  // a list the hub made BEFORE a push, landing after it (that answer is packed off the hub's loop, a push leaves at once): the push's rows stand, with the ends its own
  // ask brings; only what no push carries is laid on. Its word counts up within one start of the hub, so ten is after nine; the same word, or another start's, is laid
  const overtaken = async (body, made = 'h:9', pushed = 'h:10') => { const p = page(body), rows = (out, ...ids) => ({ ...LIST(out, ...ids), cliKey: { present: out === made } }), out = {};
    p.app.refreshAccounts(); await p.list(0, rows('h:8', 'a')); await p.tails(0, {}); p.app.refreshAccounts(); p.app.push(rows(pushed, 'a', 'b')); await p.list(1, rows(made, 'a')); out.lands = p.now(); out.key = !!p.app._accounts.cliKey?.present; await p.tails(1, { b: 'Wm3k' }); out.ends = p.now(); return out; };
  const over = await overtaken(BODY), overR = await overtaken(anchored(BODY, 'if (olderList(d0.tailsGen, this._accounts?.gen)) {', 'if (false) {', 'the list laid whatever its word says')), equal = await overtaken(BODY, 'h:10'), start = await overtaken(BODY, 'k:2');
  ok('a list made before a push and landing after it moves no row: the push\'s stand, their ends laid on, and the CLI\'s own key is taken from it; RED the release\'s: the older rows are back', over.lands === 'true a+b' && over.key === true && over.ends === 'true a+b …Wm3k' && overR.lands === 'true a', { over, overR });
  ok('…a list under the same word, or from another start of the hub, is laid as ever', equal.lands === 'true a' && start.lands === 'true a', { equal, start });
  // the ask behind the list ends by its own bound: every later ask waits for the one on its way
  const bound = async (file) => {
    const T = await import(file), was = AbortSignal.timeout, time = new AbortController(), turn = () => new Promise((r) => setImmediate(r)); let ms = 0, end = 'hangs';
    AbortSignal.timeout = (n) => { ms = n; return time.signal; }; globalThis.__tailsHang = true;
    T.askTails('g1').then(() => { end = 'ended'; }); await turn(); const early = end; time.abort(); await turn(); await turn();
    AbortSignal.timeout = was; globalThis.__tailsHang = false;
    return { early, end, ms };
  };
  const ends = await bound(pathToFileURL(path.join(REPO, 'src/lib/account-tails.js')).href + '?bound');
  const BM = mutantCopies('manage-agents-tails-bound', REPO);
  const hangs = await bound(pathToFileURL(BM.write('src/lib/account-tails.js', anchored(read('src/lib/account-tails.js'), ", signal: AbortSignal.timeout?.(15000) }", ' }', 'the ask without a bound'), 'no-bound')).href);
  ok('the ask behind the list ends after 15 s as one that got no answer; RED without its bound it hangs, and every later one with it', ends.early === 'hangs' && ends.end === 'ended' && ends.ms === 15000 && hangs.end === 'hangs', { ends, hangs });
  for (const r of copiesCensus(BM.files, BM.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// ── THE PROVIDER REMOVE CONFIRM, DRIVEN WITH A STAND-IN APP (lane lg-providers, B-d578; the coordinator's 21:50Z: the Vault
// window's Remove sentence, the sidebar's rename winning over the raw name and the «and N more» join were pinned by source
// text only). The REAL provider-roster.js over a stand-in sidebar: namedLiveRows (the names the sidebar shows) → the ONE words
// function both doors call (the roster's Remove… with the provider's row, the Vault window's with ITS row shape)
{
  const PR = await import(path.join(REPO, 'src/lib/provider-roster.js'));
  const live = [{ id: 'w1', accountId: 'pv-ds1', name: 'Session 7' }, { id: 'w2', accountId: 'pv-ds1', name: 'Session 8' }, { id: 'w3', accountId: 'sub-x', name: 'Elsewhere' },
    ...Array.from({ length: 9 }, (_, i) => ({ id: 'n' + i, accountId: 'pv-ds1', name: 'run ' + i }))];
  const standIn = { sidebar: { _webuiSessions: live,
    _allSessions: [{ webuiId: 'w1', name: 'Session 7', cwd: '/home/u/proj' }, { webuiId: 'w2', name: 'Refactor the parser', cwd: '/home/u/p2' }],
    getCustomName: (row) => (row && row.webuiId === 'w1' ? 'Fix the build' : '') } };
  const WANT = ' Running on it now: Fix the build, Refactor the parser, run 0, run 1, run 2, run 3, run 4, run 5 and 3 more';
  const drive = (Mod) => {
    const rows = Mod.namedLiveRows(standIn);
    return { rows, vault: Mod.providerRemoveWords({ entry: 'provider:pv-ds1', field: 'key', kind: 'api-key', label: 'Model provider key · DeepSeek' }, rows),
      roster: Mod.providerRemoveWords({ id: 'pv-ds1', label: 'DeepSeek' }, rows), none: Mod.providerRemoveWords({ id: 'pv-ds2', label: 'Kimi' }, rows) };
  };
  const real = drive(PR);
  ok('the provider Remove confirm, driven: the rename wins over the raw name («Fix the build», never «Session 7»), the sidebar row\'s name over the live payload\'s, eight named then «and 3 more»; the Vault window\'s row names the provider by its name (never «Model provider key · …»); both doors say the same words; none on it ⇒ no sentence',
    gateOf(real.vault.message.endsWith(WANT)) && real.vault.title === 'Remove the model provider "DeepSeek"?' && real.vault.confirm === 'Remove'
    && real.roster.title === real.vault.title && real.roster.message === real.vault.message && !real.none.message.includes('Running on it now') && real.none.title === 'Remove the model provider "Kimi"?',
    JSON.stringify({ vault: real.vault, none: real.none.message.slice(-60) }).slice(0, 400));
  const VW = read('src/lib/vault-window.js');
  const RS0 = read('src/lib/provider-roster.js');
  ok('the Vault window\'s provider Remove IS that function over the page\'s named rows (its one line), its confirm asked with the app and handed on to the words (every hop), and the roster\'s dialog shows the words it was given',
    gateOf(VW.includes('  provider: (row, app) => providerRemoveWords(row, namedLiveRows(app), (id) => (app._afterWords ? app._afterWords(id) : \'\')),')) && gateOf(VW.includes('const w = confirmWords(d.confirm, row, app);')) && gateOf(VW.includes('  return w ? w(row, app) : {'))
    && verdictOf(RS0.includes('const yes = await showConfirmDialog({ title: w.title, message: w.message, confirmText: w.confirm, danger: true });')));
  const PM = mutantCopies('manage-agents-pv', REPO);
  const RS = read('src/lib/provider-roster.js');
  const NAME = "(names && (() => { try { return names.nameOfLive(s); } catch { return ''; } })()) || (s && s.name) || ''";
  const MORE = " + (on.more ? ' ' + t('and {n} more', { n: on.more }) : '')";
  ok('controls: each anchor is in provider-roster.js once', RS.split(NAME).length === 2 && RS.split(MORE).length === 2);
  const raw = drive(await import(pathToFileURL(PM.write('src/lib/provider-roster.js', anchored(RS, NAME, "(s && s.name) || ''", 'the live payload\'s raw name'), 'raw-name')).href));
  ok('CONTROL: the live payload\'s raw name in place of the sidebar\'s («Session 7») ⇒ the leg goes RED', !raw.vault.message.endsWith(WANT) && verdictOf(raw.vault.message.includes('Session 7')), raw.vault.message.slice(-120));
  const cut = drive(await import(pathToFileURL(PM.write('src/lib/provider-roster.js', anchored(RS, MORE, '', 'the join without «and N more»'), 'no-more')).href));
  ok('CONTROL: the join without «and N more» (three conversations go unsaid) ⇒ the leg goes RED', !cut.vault.message.endsWith(WANT) && !cut.vault.message.includes('more'), cut.vault.message.slice(-80));
  for (const r of copiesCensus(PM.files, PM.dir, REPO, { minCopies: 2 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// ── THE KEY TAILS ON THE PAGE (B-ba7d — the owner's decision 2026-11-18): the accounts list carries no tail; the page lays the
// person's own read (POST /api/accounts/tails) onto the rows it holds — the roster's «API …<tail>» and the CLI key's import
// compare read it. The REAL src/lib/account-tails.js over the fetch stand-in above (it answers as the routes do)
{
  const T = await import(path.join(REPO, 'src/lib/account-tails.js'));
  const TAIL = ['Wm3', 'k8Pz', 'Q'].join('');   // the last 8 of a key built at runtime
  const kid = am.add({ name: 'Console', key: ['sk-ant-', 'api03-', 'j'.repeat(30), TAIL].join('') }).id;
  const want = am.keyTails().accounts[kid];
  const bare = await fetchJson('/api/accounts');
  const laid = await T.accountsWithTails();
  const row = (d) => (d.accounts || []).find((a) => a.id === kid) || {};
  ok('the page\'s own read: the list it fetches holds no tail; the person\'s read lays it on the API-key row (the roster\'s «API …» and the import compare read it)',
    !!want && !('tail' in row(bare)) && row(laid).tail === want && gateOf(T.tailsMissing(bare, { accounts: {} })) && !T.tailsMissing(bare, { accounts: { [kid]: want } }), { want, laid: row(laid).tail });
  globalThis.__tailsRefused = true;
  const T2 = await import(pathToFileURL(path.join(REPO, 'src/lib/account-tails.js')).href + '?refused');   // a fresh page (no earlier read)
  const refused = await T2.accountsWithTails();
  globalThis.__tailsRefused = false;
  ok('a refused read (not the person: 403) lays nothing — the row reads «API key» with no characters, never a wrong one', !('tail' in row(refused)), row(refused));
  const pushLaid = T.withTails({ type: 'accounts-updated', ...am.list() });
  const provLaid = T.withTails({ providerRows: [{ id: 'pv-x1', type: 'provider', name: 'DeepSeek' }] }, { accounts: {}, cliKey: null, providers: { 'pv-x1': '7c2e' } });
  ok('the providers\' rows get their tail from the same read (the pickers\' «DeepSeek — API …7c2e»)', provLaid.providerRows[0].tail === '7c2e', provLaid.providerRows);
  // a RE-KEYED provider on another tab: the cache's merged row (first laid «7c2e») re-laid at the next push takes the NEW tail
  const merged = T.withTails({ accounts: [{ id: 'pv-x1', type: 'provider', name: 'DeepSeek', tail: '7c2e' }] }, { accounts: {}, cliKey: null, providers: { 'pv-x1': '9b1f' } });
  ok('a re-keyed provider\'s row in the merged cache takes the NEW tail at the next re-lay (never the first lay\'s)', merged.accounts[0].tail === '9b1f', merged.accounts);
  ok('the accounts-updated push (no tail) gets the person\'s last read laid on by the page — the cache keeps showing it', row(pushLaid).tail === want && !JSON.stringify(am.list()).includes(want), row(pushLaid).tail);
  const AP = read('src/lib/app.js'), MAs = read('src/lib/manage-agents.js');
  ok('the page wiring: the app\'s refresh lays the list with the tails read last, and the person\'s read behind it; its push handler lays the last read and asks again at every push (a re-keyed provider\'s new tail, never the old); the roster\'s own read goes through the same',
    gateOf(AP.includes('const laid = lay(withTails(d0));')) && gateOf(AP.includes('return askTails(d0.tailsGen).then((tl) => (this._accounts === laid ? lay(withTails(d0, tl)) : this._accounts));')) && gateOf(AP.includes('accounts: accountRowsOf(withTails(msg))')) && gateOf(AP.includes('        askTails(msg.tailsGen).then(() => { if (this._accounts === laid) this._accounts = { ...laid, accounts: withTails({ accounts: rows }).accounts };'))
    && verdictOf(MAs.includes('    try { acct = await accountsWithTails(); } catch {}')));
  const SC2 = read('src/lib/session-card.js'), CV = read('src/lib/chat-view.js'), SPp = read('src/lib/session-props.js'), WN = read('src/lib/window.js');
  ok('the conversation badges carry no key tail (the live payload reaches every client): the page reads the person\'s read by the badge\'s account id — the card, the chat header, Session Properties, the window chip',
    T.tailOf(kid) === want && T.tailOf('acct-unknown') === null
    && gateOf(SC2.includes("${badgeTail(a) ? ' (…' + badgeTail(a) + ')' : ''}")) && gateOf(CV.includes("(badgeTail(a) ? ' (…' + badgeTail(a) + ')' : '')"))
    && gateOf(SPp.includes("tail: badgeTail(a) ? ' (…' + badgeTail(a) + ')' : ''")) && gateOf(WN.includes("(badgeTail(auth) ? ' (…' + badgeTail(auth) + ')' : '')"))
    && gateOf([SC2, CV, SPp, WN].every((s) => s.includes("import { badgeTail } from './account-tails.js';"))) && T.badgeTail({ accountId: kid }) === want && T.badgeTail({ tail: 'abcd' }) === 'abcd');
  const TM = mutantCopies('manage-agents-tails', REPO);
  const TS = read('src/lib/account-tails.js');
  const LAY = "  if (Array.isArray(d.accounts)) out.accounts = d.accounts.map((a) => { if (!a) return a; const v = a.type === 'provider' ? prov[a.id] : tails[a.id]; return typeof v === 'string' ? { ...a, tail: v } : a; });";
  ok('control: the lay-on is one line of account-tails.js', TS.split(LAY).length === 2);
  const Tx = await import(pathToFileURL(TM.write('src/lib/account-tails.js', anchored(TS, LAY, '  // CONTROL: the lay-on cut', 'the page without the lay-on'), 'no-lay')).href);
  ok('CONTROL: the page without the lay-on shows no tail on the API-key row though the person\'s read answered it ⇒ the legs above go RED', !('tail' in row(await Tx.accountsWithTails())));
  for (const r of copiesCensus(TM.files, TM.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// B-ee0a smalls: ONE tails ask a TAILS GENERATION (each ask is a synchronous read of the CLI's file on the hub's main loop) — and its
// reader's MUST: never a wrong tail. The list carries the hub's word (am.tailsGen()); a read is reused only under the same word: two
// asks at once are one, the roster's refresh takes the read, the CLI's own key seen different (nothing pushed it) asks again, a
// refused read is asked again, an answer with no word asks
{
  const oneGen = async (T) => {
    globalThis.__tailsAsks = 0;
    const g0 = am.tailsGen();
    await Promise.all([T.askTails(g0), T.askTails(g0)]); const first = globalThis.__tailsAsks;
    await T.askTails(am.tailsGen()); await T.accountsWithTails(); const reused = globalThis.__tailsAsks;
    am._noteCliTail(['Zz', 'q9', 'W1x7'].join('')); am._noteCliTail(['Yy', 'p8', 'V2w6'].join(''));   // the CLI's own key seen different — the word moves
    await T.accountsWithTails(); await T.accountsWithTails(); const afterCli = globalThis.__tailsAsks;
    globalThis.__tailsRefused = true; am._notify(); await T.accountsWithTails(); globalThis.__tailsRefused = false; await T.accountsWithTails(); const afterRefusal = globalThis.__tailsAsks;
    await T.askTails(); const noWord = globalThis.__tailsAsks;
    // an ask IN FLIGHT under an older word (its delta read): the store moves while it is out — the reader of the new word asks once more
    const pA = T.askTails('an-older-word'); am._notify(); const pB = T.askTails(am.tailsGen()); await Promise.all([pA, pB]); const inflightOther = globalThis.__tailsAsks;
    return { first, reused, afterCli, afterRefusal, noWord, inflightOther };
  };
  const r1 = await oneGen(await import(pathToFileURL(path.join(REPO, 'src/lib/account-tails.js')).href + '?onegen'));   // a fresh page
  const APP2 = read('src/lib/app.js');
  ok('ONE tails ask a generation: two at once are one, the roster\'s refresh takes the read, the CLI\'s own key seen different asks again (never a wrong tail), a refused read is asked again, no word asks; the app\'s push and refresh pass the list\'s word',
    r1.first === 1 && r1.reused === 1 && r1.afterCli === 2 && r1.afterRefusal === 4 && r1.noWord === 5 && r1.inflightOther === 7 && gateOf(APP2.includes('        askTails(msg.tailsGen).then(')) && gateOf(APP2.includes('askTails(d0.tailsGen)'))
    && verdictOf(APP2.includes("try { this.refreshAccounts?.(); } catch { }   // B-ee0a (its delta read): an accounts push missed while away")), r1);
  // the credential doors' refusals in the page's words — the reveal, the export and the import dialogs ask ONE function
  const CW = await import(pathToFileURL(path.join(REPO, 'src/lib/account-tails.js')).href + '?words');
  ok('the credential doors\' refusals are worded by ONE page function (the reveal, the export and the import dialogs): each code its words, anything else none',
    gateOf(/^Only the person, on this VibeSpace page/.test(CW.credentialDoorWords({ code: 'credential_person_only' }) || '')) && gateOf(/^Only the person, on this VibeSpace page/.test(CW.credentialDoorWords({ code: 'credential_page_only' }) || '')) && CW.credentialDoorWords({ code: 'x' }) === null
    // the export's and the import's refusal lines AS RULED (主开发 08:55Z — seamed with the release's Task Groups cure by int361): the
    // release's TASK_GROUPS_UNREAD branch first, then (export) a store hold's words (heldWordsOf — test-hosts-held-census §8), then credentialDoorWords(d), then d.error, then the fallback — each branch named, none
    // optional, each line once
    && APP2.split("err.textContent = d.code === 'TASK_GROUPS_UNREAD' ? t(\"Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.\") : (heldWordsOf(d) || credentialDoorWords(d) || d.error || t('Export failed'));").length === 2
    && APP2.split("err.textContent = d.code === 'TASK_GROUPS_UNREAD' ? t(\"Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.\") : (credentialDoorWords(d) || d.error || t('Import failed'));").length === 2
    && verdictOf(read('src/lib/vault-reveal.js').includes('const cw = credentialDoorWords(r);')));
  const OTS = read('src/lib/account-tails.js');
  const SAME = '  if (!inflight && same()) return Promise.resolve(last);\n';
  const OM = mutantCopies('manage-agents-onegen', REPO);
  const r0 = await oneGen(await import(pathToFileURL(OM.write('src/lib/account-tails.js', anchored(OTS, SAME, '  if (!inflight && readGen != null) return Promise.resolve(last);\n', 'the page that reuses a read under any word'), 'any-word')).href));
  ok('CONTROL: the page that reuses its read under any word keeps the old CLI-key tail after the key changed on disk ⇒ the leg above goes RED', r0.afterCli === r0.reused, r0);
  for (const r of copiesCensus(OM.files, OM.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// B-ee0a (its delta read, S3): a paired machine whose tail is UNKNOWN is never «already imported» — the REAL predicate the host roster's
// «Import its key» and the login swap's import-first step ask; CONTROL: the old Set (a tail-less row's undefined matched an unknown tail)
{
  const MA0 = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const accts = [{ id: 'sub-1', type: 'subscription' }, { id: 'acct-1', type: 'api', tail: 'Kc4mR8vn' }];
  const unknown = MA0.hostKeyImported(accts, { present: true }), known = MA0.hostKeyImported(accts, { present: true, tail: 'Kc4mR8vn' }), other = MA0.hostKeyImported(accts, { present: true, tail: 'Zz9yX8wv' });
  const MAs2 = read('src/lib/manage-agents.js');
  ok('a paired machine\'s key with an UNKNOWN tail is never «already imported» (its import offered — idempotent); a known tail matching an account is; another is not; both doors (the menu\'s «Import its key», a login that would replace it) ask this one predicate',
    unknown === false && known === true && other === false && verdictOf(MAs2.split('!hostKeyImported(this._accounts?.accounts || [], o.cliKey)').length === 3), { unknown, known, other });
  const OLDP = "  return !!(cliKey && typeof cliKey.tail === 'string' && cliKey.tail && tails.has(cliKey.tail));";
  const HM = mutantCopies('manage-agents-hostkey', REPO);
  const MAx = await import(pathToFileURL(HM.write('src/lib/manage-agents.js', anchored(MAs2, OLDP, '  return new Set((accts || []).map((a) => a && a.tail)).has(cliKey && cliKey.tail);', 'the old Set predicate'), 'old-set')).href);   // every tail-less row put undefined in it
  ok('CONTROL: the predicate as it was (the old Set) reads an unknown tail as «already imported» — the host\'s Console key would be orphaned ⇒ the leg above goes RED', MAx.hostKeyImported(accts, { present: true }) === true);
  for (const r of copiesCensus(HM.files, HM.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail);
}

// B-ee0a: A PAIRED machine's CLI-key tail — its accounts-status answer carries none; the REAL page helper lays the person's read on
// (withHostKeyTail: Manage Agents' host roster «API key …», «Import its key» and the «already imported» compare read it)
{
  const T = await import(path.join(REPO, 'src/lib/account-tails.js'));
  const HT = ['Hx', '4v', 'Lm9q'].join('');
  globalThis.__hostTail = HT;
  const st = { cliKey: { present: true }, subscription: {} };
  const laid = await T.withHostKeyTail('host-1', st);
  const none = await T.withHostKeyTail('host-1', { cliKey: { present: false } });
  globalThis.__tailsRefused = true; const refused = await T.withHostKeyTail('host-1', st); globalThis.__tailsRefused = false;
  globalThis.__hostTail = undefined;
  const MA = read('src/lib/manage-agents.js');
  ok('a paired machine\'s CLI-key tail: the person\'s read lays it on the machine\'s answer (a copy — the answer itself untouched); none asked for no key; a refused read lays nothing; every look at another machine reads through it',
    laid.cliKey.tail === HT && !('tail' in st.cliKey) && !('tail' in none.cliKey) && !('tail' in refused.cliKey)
    && verdictOf(MA.includes("get(`/api/hosts/${id}/accounts-status`, { byItself }).then((r) => withHostKeyTail(m.id, r)).then((r) => { take('accounts', r || {});")), { laid: laid.cliKey, refused: refused.cliKey });
}

// ── ⑥ B-4373 UNIT C: THE POOL's PAGES (lane bl-accounts, 主开发 r7362). An Antigravity pool on the REAL store and the REAL
// isolated-home roster over the fake document. The section sets the harness's `pool` (and the derived memberBound) BOTH WAYS in this
// process — off for the «no pool is offered» leg, on for the rest — and puts the row back after: the page reads the served row, never
// the name, and the legs hold on either side of unit C's last commit (the flip). Legs: a pool is offered where the caps say pool (none where they do not); the pool's row by its own
// branch (what it does, never «no target», its members lit by a press); the pools' ⋯ block without a hot item; «Exclude
// from pool» on an account's ⋯ in the member-bound words; the Members dialog's parts; the create line and body. Each with its RED.
console.log('⑥ B-4373 unit C: an Antigravity pool on the roster');
{
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const cap = BC.capsOf('antigravity'), was = { pool: cap.pool, memberBound: cap.memberBound };
  const READING = { limits: [{ limitId: 'gemini', name: 'Gemini Models', windows: [{ kind: 'weekly', minutes: 10080, usedPct: 40 }] }], fetchedAt: Date.now() };
  const draw = async (Mod) => {
    class App { }
    Mod.installManageAgents(App, {});
    const app = new App();
    app.refreshAccounts = async () => (app._accounts = { accounts: am.list().accounts, defaultAntigravityAccountId: null });
    app._acctUsageHtml = (v) => `<i data-u="${v.windows.length}"></i>`;
    app._homeAccountUsage = { [g1.id]: READING };
    app.settings = { get: () => null };
    const ctx = pageCtx({ key: 'antigravity', st: { antigravity: { installed: true, loggedIn: false } } });
    await app._renderHomeAccounts(ctx, 'antigravity');
    return { app, body: ctx.body, adds: ctx.adds };
  };
  const offered = (d) => addOffers(d);
  const ADD = 'New pool of accounts…', FIRST = 'Add Google account…';
  const poolLegs = async (Mod, poolId) => {
    const d = await draw(Mod), row = d.body.querySelector(`.acct-key-row[data-id="${poolId}"]`), cellOf = (id) => { const c = d.body.querySelector(`.acct-key-row[data-id="${id}"] > .acct-usage-cell`); return c ? [c.dataset.usageKey, !!c.querySelector('i[data-u="1"]')] : null; }, r = row ? row.outerHTML : '', lights = (() => { if (!row) return []; row.click(); return d.body.querySelectorAll('.acct-list .acct-key-row').filter((x) => x.classList.contains('is-lit')).map((x) => x.dataset.id); })();
    return {
      add: offered(d), lights,
      row: !!row && row.dataset.pooled === '1' && row.querySelector('.acct-kind').title === 'Pooled account — each conversation starts on one of your Google accounts and stays on it until it reaches a limit there' && row.__facts.also.includes('starts each conversation on the account with the most room') && !/no target/.test(r) && !/logged in|signed in/.test(row.querySelector('.acct-words').textContent),
      cells: JSON.stringify([cellOf(g1.id), cellOf(g2.id)]) === JSON.stringify([[g1.id, true], [g2.id, false]]) && !!row && !row.querySelector('[data-usage-key]'),
      menu: d.app._poolMenuItems(poolId, am.list().accounts.find((x) => x.id === poolId), () => { }).map((x) => x.label || x.caption),
      exclude: d.app._excludeFromPoolItems(am.list().accounts.find((x) => x.id === g1.id), am.list().accounts.filter((x) => x.backend === 'antigravity'), () => { }),
      r,
    };
  };
  let pool = null;
  try {
    cap.pool = false; cap.memberBound = false;
    const off = await draw(MA);
    ok('caps say NO pool: its one «add» is «Add Google account…» by itself, no pool is offered', offered(off).join() === FIRST, offered(off).join(' | '));
    cap.pool = true; cap.memberBound = true;
    pool = am.createPool({ name: 'Team', backend: 'antigravity' });
    const L = await poolLegs(MA, pool.id);
    ok('caps say pool: the same «add» offers both, «Add Google account…» and «New pool of accounts…» (the served row, never the name)', L.add.join() === `${FIRST},${ADD}`, L.add.join(' | '));
    ok('the pool\'s row by its own branch: data-pooled, what it does as its icon\'s tip and at the head of its «…» («starts each conversation on the account with the most room») — never «no target», never a login\'s words', L.row, L.r.slice(0, 400));
    ok('…EACH member\'s own reading stands on the member\'s own row, a cell the poll repaints by its key (Personal Ultra read, Work not read), and the pool\'s row says none twice', L.cells, L.r.slice(0, 600));
    ok('…and a press on the pool lights up its own row and its members\', so whose readings those are is one press away (r10031: the ⋯ keeps its place)', [...L.lights].sort().join() === [pool.id, g1.id, g2.id].sort().join() && /<\/button><\/span><span class="acct-words"/.test(L.r), JSON.stringify([L.lights, L.r.slice(-300)]));
    ok('the pool\'s ⋯: the pools\' ONE block — «Members & placement…» alone (a member-bound pool has no link: no hot item, no caption)', L.menu.join() === 'Members & placement…', L.menu.join(' | '));
    ok('an account\'s ⋯ gains «Exclude from pool “Team”», in the member-bound words (nothing moves off it; new conversations no longer start there)',
      L.exclude.length === 1 && L.exclude[0].label === 'Exclude from pool “Team”' && /new conversations of the pool no longer start on it; conversations already on it stay there/.test(L.exclude[0].title), JSON.stringify(L.exclude.map((x) => [x.label, x.title])));
    const MAs = read('src/lib/manage-agents.js');
    ok('the home roster\'s ⋯ is wired to both blocks (a pool: _poolMenuItems + Rename + Remove; an account: + _excludeFromPoolItems)',
      MAs.includes('      pageMenu(r, a?.pooled ? [\n        ...this._starItems(keyRow), ...this._poolMenuItems(id, a, refresh, r),') && MAs.includes('        ...this._intoPoolItems(a, list, refresh, r), ...this._excludeFromPoolItems(a, list, refresh),   // one click into a pool, or off it (B-ad05)'));
    const line = MA.boundPoolLine('antigravity');
    ok('the create dialog\'s line says how the pool behaves, in the billing row\'s account word (r7362 (a): no rule about pooling)', line === 'A new conversation starts on whichever of your Google accounts has the most room; each conversation stays on the account it started on until it reaches a limit there.' && MA.boundPoolLine('claude') === null && MA.boundPoolLine('codex') === null, line);
    ok('…and the create sends the roster\'s own harness every time (a Claude call too), and nobody in it (the owner 2026-12-30): body {name, backend, members: []}', MAs.includes("made = await api('/api/accounts/pool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, backend, members: [] }) }); }") && !MAs.includes("codex ? { name, backend: 'codex' } : { name }"));   // stale-pins: kept — an absence check: the Codex-only body is gone
    const P0 = MA.poolDialogParts({ bound: true }), P1 = MA.poolDialogParts({ bound: false });
    ok('«Members & placement…» of a member-bound pool: its members alone — no placement radio, no keys section, no per-member gather / pin item; a Claude / Codex pool keeps all three',
      !P0.placement && !P0.keys && !P0.memberActs && P1.placement && P1.keys && P1.memberActs, JSON.stringify([P0, P1]));
    ok('…the dialog draws by those parts (the radio, the keys section, the rows\' items) and judges by the served row, never `be === \'codex\'`',
      MAs.includes("      ${!parts.placement ? '' : `<div class=\"pool-place-row\" role=\"radiogroup\"") && MAs.includes("      ${!parts.keys ? '' : fallbackSectionHtml({ codex,") && MAs.includes(".map((r) => (parts.memberActs ? r : { ...r, actions: [] }));")
      && MAs.includes('    const codex = !billingRow(be).apiKeys;') && !MAs.includes("const codex = be === 'codex';"));   // stale-pins: kept — an absence check: the name compare is gone
    // REDs on patched copies, over the same store and caps
    const SRC = read('src/lib/manage-agents.js');
    const RM = mutantCopies('manage-agents-unitc', REPO);
    const imp = async (text, tag) => import(pathToFileURL(RM.write('src/lib/manage-agents.js', text, tag)).href);
    const noBranch = await poolLegs(await imp(editAnchor(SRC, "      if (a.type === 'pooled') return { a, facts: { head: [t('{n} accounts'", "      if (a.type === 'none') return { a, facts: { head: [t('{n} accounts'", 'src/lib/manage-agents.js'), 'no-pool-branch'), pool.id);
    ok('RED: the roster without the pool\'s branch draws it as an account row (a crown, a reading of its own) ⇒ the row leg is red', !noBranch.row && !noBranch.cells, noBranch.r.slice(0, 300));
    const dull = await poolLegs(await imp(editAnchor(SRC, "poolPress(e, { members, keep: (id) => { this._agentsLit = id; } })", 'false', 'src/lib/manage-agents.js'), 'r10031-no-light'), pool.id);
    ok('RED (r10031): a page whose pool answers no press lights up nobody ⇒ the «one press away» leg is red', dull.lights.length === 0 && dull.cells, dull.lights.join(' | '));
    const hot = await poolLegs(await imp(editAnchor(SRC, '    if (a.memberBound) return items;', '', 'src/lib/manage-agents.js'), 'hot-item'), pool.id);
    ok('RED: the pools\' block without the member-bound return draws a hot switch for a pool with no link ⇒ the ⋯ leg is red', hot.menu.join() !== 'Members & placement…' && /without a restart/.test(hot.menu.join()), hot.menu.join(' | '));
    const partsAll = await imp(editAnchor(SRC, '  return bound ? { placement: false, keys: false, memberActs: false } : { placement: true, keys: true, memberActs: true };', '  return { placement: true, keys: true, memberActs: true };', 'src/lib/manage-agents.js'), 'parts-all');
    ok('RED: parts that ignore the served row draw the placement radio and the keys section for a member-bound pool ⇒ the dialog leg is red', partsAll.poolDialogParts({ bound: true }).placement && partsAll.poolDialogParts({ bound: true }).keys);
    // r15289 (b): «Move without asking» says what happens there with Auto-continue on and off, in each language; the row under «Ask me first» promises nothing
    const T = async (l) => { const d = l === 'en' ? {} : (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default; return (k) => d[k] || k; }, esc = (x) => String(x);
    const said = async (m, l, boundMove) => (/<div class="usage-note pool-bound-note">([\s\S]*?)<\/div>/.exec(m.boundMoveRowHtml({ bound: true, boundMove }, await T(l), esc)) || [])[1] || '';
    const SAYS = { en: 'With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.', zh: zhSays('Allow once moves it to {to} now. With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.').split('。').slice(1).join('。'), ja: '自動続行がオンなら、そこで自動で続行します。オフなら、入力するまで何も送信しません。' };
    const wordsOf = async (m) => { const o = {}; for (const l of Object.keys(SAYS)) o[l] = (await said(m, l, 'allow')).includes(SAYS[l]) && !(await said(m, l, 'ask')).includes(SAYS[l]); return o; };
    const both = await wordsOf(MA), OLD_WORDS = await wordsOf(await imp(editAnchor(SRC, 'With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.', 'It is ready there, and nothing is sent until you type.', 'src/lib/manage-agents.js'), 'bound-row-old-words'));
    ok('«Move without asking»: with Auto-continue on it goes on there by itself, otherwise nothing is sent until you type (English, Chinese, Japanese)', both.en && both.zh && both.ja, JSON.stringify(both));
    ok('RED: the row with the sentence of the release before says nothing is sent whatever the switch says ⇒ that leg is red', !OLD_WORDS.en && !OLD_WORDS.zh && !OLD_WORDS.ja, JSON.stringify(OLD_WORDS));
    am.remove(pool.id); pool = null;   // removed while its caps still say pool (the store's own road), then the caps say no pool
    cap.pool = false; cap.memberBound = false;
    const gateless = await draw(await imp(editAnchor(SRC, '      ...(poolCapable(be) && list.some(', '      ...(list.some(', 'src/lib/manage-agents.js'), 'no-caps-gate'));
    ok('RED: the add control without its caps gate is drawn where the caps say no pool ⇒ the «no pool is offered» leg is red', offered(gateless).includes(ADD), offered(gateless).join(' | '));
    for (const r of copiesCensus(RM.files, RM.dir, REPO, { minCopies: 4 })) ok(r.name, r.pass, r.detail);
  } finally {
    if (pool) { try { am.remove(pool.id); } catch { } }
    cap.pool = was.pool; cap.memberBound = was.memberBound;
  }
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['A new conversation starts on whichever of your {login} accounts has the most room; each conversation stays on the account it started on until it reaches a limit there.', 'starts each conversation on the account with the most room',
    'no account of the pool is signed in — it can start no conversation', 'Pooled account — each conversation starts on one of your {login} accounts and stays on it until it reaches a limit there',
    'Removes “{name}” from the pool’s member list: new conversations of the pool no longer start on it; conversations already on it stay there.',
    'None of the selected members is signed in — the pool could start no conversation. Sign one in first.', 'All {login} accounts', 'Every {login} account is in the pool, including ones you add later', 'Pool set to all {login} accounts (incl. future ones)'];
  const missing = KEYS.filter((k) => !zh.includes(`\n  ${JSON.stringify(k)}:`) || !ja.includes(`\n  ${JSON.stringify(k)}:`));
  ok(`the pages' ${KEYS.length} new sentences each have a zh and a ja row`, missing.length === 0, missing.join(' | '));
}

// ── ⑦ THE PICTURES SUITE's SETUP, WALKED FAST (主开发 r7403 (2): a real-run suite has a fast twin of its setup). test-agy-pool-pages-chrome
// (heavy: a real hub and Chrome) plants scripts/agy-pool-plant.mjs into its hub's data folder and hands each scene's envelope to the hub
// through the usage door. Here the SAME plant in a scratch data folder, and the SAME fields read: the pool's row (member-bound, both
// accounts offered), each scene's envelope through agy's own judge (src/harnesses/antigravity-usage.js — the door's), and the pick
// each scene must give (src/account-pool-auto.js decideBoundStart, the limit by the descriptor's modelGroupOf) — so a wrong premise
// (an envelope the judge refuses, a scene that would pick another account) is red in the lane's own gate, never first on the box.
console.log('⑦ the pictures suite\'s plant, walked fast (test-agy-pool-pages-chrome\'s setup)');
{
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const cap = BC.capsOf('antigravity'), was = { pool: cap.pool, memberBound: cap.memberBound };
  try {
    cap.pool = true; cap.memberBound = true;   // as the chrome suite runs it (it SKIPs by name while the caps say no pool)
    const PL = await import(pathToFileURL(path.join(REPO, 'scripts/agy-pool-plant.mjs')).href);
    const { am: pam, ids } = await PL.plantAccounts(path.join(ROOT, 'plant-data'));
    const rows = pam.list().accounts;
    const pairOk = (pr, i) => { const row = rows.find((x) => x.id === pr.pool); return !!row && row.memberBound === true && row.name === PL.PAIRS[i].pool && (row.memberOptions || []).map((m) => m.id).sort().join() === [pr.P, pr.W].sort().join() && PL.MEMBERS.every((m) => rows.some((x) => x.id === pr[m.key] && x.loggedIn && x.name === PL.memberName(m.key, i))); };
    ok(`the plant: ${PL.PAIRS.length} pairs, each a MEMBER-BOUND pool offering its own two signed-in Google accounts («${PL.POOL_NAME}» the first), made by the product's own AccountManager`,
      ids.pairs.length === PL.PAIRS.length && ids.pool === ids.pairs[0].pool && ids.pairs.every(pairOk), JSON.stringify(rows.map((x) => ({ n: x.name, mb: x.memberBound, o: (x.memberOptions || []).map((m) => m.id), li: x.loggedIn }))));
    // THE DOOR's MINUTE (cli-usage-door PACE_MS, every caller — 主开发 r7868 / r7871): a scene that presses reads a pair no scene before it
    // read; a scene that presses nothing (`readBy`) stands on the readings its named scene read on the same pair — never a wait
    const readPairs = [], bad = [];
    for (const sc of PL.SCENES) {
      if (sc.readBy) { const by = PL.SCENES.find((x) => x.key === sc.readBy); if (!by || by.pair !== sc.pair || JSON.stringify(by.readings) !== JSON.stringify(sc.readings) || PL.SCENES.indexOf(by) > PL.SCENES.indexOf(sc)) bad.push(sc.key); continue; }
      if (!sc.readings) continue;
      if (readPairs.includes(sc.pair)) bad.push(sc.key); else readPairs.push(sc.pair);
    }
    ok('the scenes are separated by WHICH accounts the door has read: each press on a pair no scene before it read, each `readBy` on its scene\'s readings and pair', bad.length === 0, bad.join(' '));
    const U = require(path.join(REPO, 'src/harnesses/antigravity-usage.js')), WALL = require(path.join(REPO, 'src/harnesses/antigravity-wall.js')), AUTO = require(path.join(REPO, 'src/account-pool-auto.js'));
    const now = Date.now();
    for (const sc of PL.SCENES) {
      const judged = {};
      const members = PL.MEMBERS.map((m) => {
        const spec = sc.readings && sc.readings[m.key];
        if (!spec) return { id: ids.pairs[sc.pair][m.key], limits: [] };
        const j = U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(PL.envelope(spec, now)), stderr: '', measuredAt: now });
        judged[m.key] = j.verdict;
        return { id: ids.pairs[sc.pair][m.key], limits: j.verdict === 'reading' ? j.reading.limits : null };
      });
      const d = AUTO.decideBoundStart({ members, limitId: sc.model ? WALL.modelGroupOf(sc.model) : null, walls: [], left: [], nowSec: Math.floor(now / 1000) });
      ok(`scene «${sc.key}»: each envelope is a READING to agy's own judge, and the pick is «${sc.want.basis}» on ${sc.want.member}${sc.want.pct != null ? ` (${sc.want.pct} % left)` : ''}`,
        members.every((m) => m.limits !== null) && !!d && d.basis === sc.want.basis && d.member === ids.pairs[sc.pair][sc.want.member] && (sc.want.pct == null || Math.round(Number(d.pct)) === sc.want.pct), JSON.stringify({ judged, d }));
    }
    ok('the suite\'s row in ci.mjs is heavy and names its fast twin', /\{ name: 'test-agy-pool-pages-chrome', tier: 'heavy',[^\n]*test-manage-agents ⑦/.test(read('scripts/ci.mjs')));
  } finally {
    cap.pool = was.pool; cap.memberBound = was.memberBound;
  }
}

// ── ⑧ B-ae8c (主开发 r12025 / r12029, the form of r11789): THE ACCOUNT's ID IN ITS OWN RENAME DIALOG. The journal names an account and a pool
// by its row's own id, so the dialog a person opens for that account (⋯ → Rename account, all three rosters, a pool's too) shows it
// READ-ONLY with the product's copy control — through the shared input dialog's ONE option for it, `rows` (lane lg-vault-file's B-ae8c:
// read-only lines under the box, each with Session Properties' copy control); no field of this page's own. Never a taller row, a new
// column or a menu row. The dialog itself needs a browser page (this suite's fake document draws none of it), so the leg reads the PURE
// helper (the row's id; none for a login's `__…__` row) and the wiring (every Rename account hands it; the dialog draws `rows` with the
// copy control). RED on the base product: no helper, no row handed. Total on both products: every part is a boolean
console.log('⑧ B-ae8c: an account\'s ID in its Rename dialog');
{
  const helper = typeof MA.accountIdRows === 'function'
    && JSON.stringify(MA.accountIdRows(g1.id)) === JSON.stringify([{ label: 'ID', value: g1.id }]) && JSON.stringify(MA.accountIdRows('__home_global__')) === '[]' && JSON.stringify(MA.accountIdRows(undefined)) === '[]';
  const UT = read('src/lib/utils.js'), MAs = read('src/lib/manage-agents.js');
  const renames = (MAs.match(/showInputDialog\(\{ title: a\?\.pooled \? t\('Rename pool'\) : t\('Rename account'\)[^\n]*/g) || []);
  const handed = renames.filter((l) => l.includes("confirmText: t('Save'), rows: accountIdRows(a?.id) })")).length;
  const draws = /from = null, rows = null, tick = null \} = \{\}\) \{/.test(UT) && UT.includes('for (const rw of Array.isArray(rows) ? rows : []) {') && UT.includes("v.className = 'session-detail-value session-detail-copyable'");
  ok('B-ae8c: the ONE «Rename» dialog (of each roster, for a pool too) hands the account\'s ID (the id the journal prints — the row\'s own; none for a login\'s row) through the shared input dialog\'s read-only rows, drawn with Session Properties\' copy control',
    helper && renames.length === 1 && handed === 1 && (MAs.match(/this\._renameItem\(a, refresh\)/g) || []).length === 4 && !/title: t\('Rename account'\)/.test(MAs) && draws, JSON.stringify({ helper, renames: renames.length, handed, draws }));
}

console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed)' : 'ALL PASS (' + pass + ')'}`);
process.exit(fail ? 1 : 0);
