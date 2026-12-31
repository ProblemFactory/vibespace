#!/usr/bin/env node
// test-accounts-refused-row — row B-f892 (lane bl-accounts, 主开发 r18394): THE ACCOUNT'S OWN ROW IN MANAGE AGENTS SAYS WHY ITS NEWEST SIGN-IN IS REFUSED. Where a sign-in made on a row is another account's and could
// not leave its folder, or nobody could be asked whose it is, the pool and a start refuse that row (B-574d, test-accounts-foreign-signin); the pool's words said so, the row itself nothing. Now it has ONE line, the pool's
// own words, which is the press that ends it («sign in again»); it comes and goes on an open page by itself, for every mark has its push.
// FAST, in process: the real AccountManager and the real judge (scripts/lib/accounts-lives.mjs), then the real manage-agents over a page that is none.
//   A. the list's word for it, at each place a mark stays behind a refused act, the push that says so, and the push that says it has ended; what never carries it.
//   B. the row's line in the three languages, its one press, and where there is none.
// Run: node scripts/test-accounts-refused-row.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { livesOf, poolsOf, signInsOf } from './lib/accounts-lives.mjs';
import { installPageDom, rowSigns } from './lib/page-dom.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const kit = livesOf('accounts-refused-row'), { REPO, F0, mutant, AccountManager, hush, held, stop } = kit;
const { poolOf } = poolsOf(kit), { PERSON, OTHER, live, wrong, mends } = signInsOf(kit, { poolOf });
console.log('A. what the list says of the row, and when every open page is told');
{
  const known = async (x) => { live(x.am.subDir(x.id), PERSON); const f = path.join(x.am.subDir(x.id), '.claude.json'), c = JSON.parse(fs.readFileSync(f, 'utf8')); delete c.oauthAccount.organizationUuid; fs.writeFileSync(f, JSON.stringify(c)); };   // this row's address, no organization named: nobody can tell
  /** each list an act itself sends the pages from here on: what it says of this row (a push some timer makes for another reason proves nothing here) */
  const told = (x) => { const l = [], own = x.am._notify; let act = false; x.am._notify = function () { act = true; try { return own.call(this); } finally { act = false; } };
    x.am._onChange = (list) => { if (!act) return; const r = list.accounts.find((a) => a.id === x.id); l.push(r ? { how: r.leaving || null, asks: !!r.reloginAsk } : null); }; return l; };
  const last = (l) => l[l.length - 1] || null, says = (x) => { const r = x.am.list().accounts.find((a) => a.id === x.id); return r ? r.leaving || null : 'gone'; };
  const HOLD = (x) => path.join(x.am.subDir(x.id), '.vibespace-relogin-held'), N = ' this._notify();';
  const otherRow = (x) => hush(() => { const id = x.am.createSubscription({ name: 'Row of the other' }).id; live(x.am.subDir(id), OTHER); x.am.finalizeSubscription(id); });
  // THE FOUR PLACES A MARK STAYS BEHIND A REFUSED ACT, each with the end a person comes to. `cut` = the word to the pages, taken out (its red copy)
  const STAYS = {
    'the other account\'s new row is refused': { how: 'elsewhere', cut: `.set(id, kept);${N} throw e; }`, set: async (x) => x.L.S.failOn(F0, true), end: async (x) => { mends(x); return x.poll(); }, ends: 'split' },
    'its sign-in is not moved to its own row': { how: 'elsewhere', cut: `.set(id, kept);${N} return { outcome: 'refused', code: 'relogin_not_moved'`, set: async (x) => { otherRow(x); await x.am.persisted(); x.am._moveLogin = () => 0; }, end: async (x) => { delete x.am._moveLogin; return x.poll(); }, ends: 'moved' },
    'the question is not saved': { how: 'unproven', cut: `delete a.reloginAsk; this._save();${N}`, set: async (x) => { await known(x); x.L.S.failOn(F0, true); }, end: async (x) => { mends(x); return x.poll(); }, ends: 'ask' },
    'the sign-in in question is not set aside': { how: 'unproven', cut: `goesOn: true };${N} return { outcome: 'refused', code: 'relogin_hold_failed'`, set: async (x) => { await known(x); fs.writeFileSync(HOLD(x), 'a file where the hold would go'); }, end: async (x) => { fs.rmSync(HOLD(x)); await x.press(null); return x.poll(); }, ends: 'ask' },
  };
  // …and the sign-in the row's line asks for: this row's own, made while the other account's still sits there
  const OWN = { ...STAYS['the other account\'s new row is refused'], end: async (x) => { const b = await x.press(null); mends(x); live(x.am.subDir(x.id), PERSON); x.word('success', b); return x.poll(); }, ends: 'same' };
  const go = async (AM, s) => { const x = await wrong(AM, { durableMs: 300 }); const none = says(x); await s.set(x); const l = told(x), outcome = await x.poll(), at = { ...(last(l) || { how: 'nothing said' }) }, now = says(x), pool = (x.am._unplaceableWhy('claude', x.id) || {}).how || null; return { x, l, none, outcome, at, now, pool }; };
  const shown = ({ none, outcome, at, now, pool }) => ({ none, outcome, at, now, pool }), ended = async (v, s) => { v.l.length = 0; return { outcome: await s.end(v.x), at: last(v.l), now: says(v.x), how: v.x.am.leavingOf(v.x.id) }; };
  const clear = (e, s) => e.outcome === s.ends && e.how === null && !!e.at && e.at.how === null && e.now === null;
  for (const [name, s] of Object.entries(STAYS)) {
    const v = await go(AccountManager, s), e = await ended(v, s);
    ok(v.none === null && v.outcome !== 'split' && v.at.how === s.how && !v.at.asks && v.now === s.how && v.pool === s.how, `A ${name}: every page is told as it happens, and the row says what the pool says («${s.how}»)`, shown(v));
    ok(clear(e, s), `A …and as it ends (${s.ends}) the list sent then says nothing of it`, e);
    const r = await go(mutant('not-told-' + Object.keys(STAYS).indexOf(name), [s.cut, s.cut.replace(N, '')]), s);
    ok(r.now === s.how && r.at.how !== s.how, `RED CONTROL (the pages are not told): ${name}, and an open page shows a sound row`, shown(r));
  }
  const mine = await ended(await go(AccountManager, OWN), OWN);
  ok(clear(mine, OWN), 'A …and the press the line offers, answered by this row\'s own sign-in: the line goes, on every open page', mine);
  // the field itself, and what never carries it: a row being removed goes by itself, and a sound row has nothing to say
  const bare = await go(mutant('row-says-nothing', [', ...this._leavingShown(a.id) };', ' };']), STAYS['the question is not saved']);
  ok(bare.pool === 'unproven' && bare.at.how === null && bare.now === null, 'RED CONTROL (the list has no word for it): the pool refuses the row and the row says nothing', shown(bare));
  const going = async (AM) => { const x = await poolOf(AM); x.L.S.holdUntil(F0); const p = hush(() => x.am.landed(x.am.removing(x.id))), stood = await held(x.L), mid = { stood, how: x.am.leavingOf(x.id), row: says(x), sound: 'leaving' in x.am.list().accounts.find((a) => a.id === x.own) }; x.L.S.unhold(F0); await p; return { mid, last: says(x) }; };
  const g = await going(AccountManager), gx = await going(mutant('says-removed', ["return how === 'elsewhere' || how === 'unproven' ? { leaving: how } : {};", 'return how ? { leaving: how } : {};']));
  ok(g.mid.stood && g.mid.how === 'removed' && g.mid.row === null && !g.mid.sound && g.last === 'gone', 'A a row that is being removed asks for no sign-in while it waits, and a sound row carries no such field at all', g);
  ok(gx.mid.row === 'removed', 'RED CONTROL (every mark shown): the row that goes by itself would ask for a sign-in', gx.mid);
}
console.log('B. the row\'s line');
{
  const dom = installPageDom(), PC = await import(path.join(REPO, 'src/lib/program-cards.js'));   // (row B-6631: the row's words stand behind its signs, by the real template)
  const { unplaceableSaid } = require(path.join(REPO, 'src/account-pool-auto.js')), esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const FILE = 'src/lib/manage-agents.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8'), keyOf = (how) => unplaceableSaid({ code: 'leaving', how }).key;
  const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const built = async (text) => (await esbuild.build({ stdin: { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' }, bundle: true, write: false, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] })).outputFiles[0].text;
  /** the page's module in one language, over a page that is none */
  const pageIn = (code, lang) => {
    const el = () => new Proxy(function () { }, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : el()), apply: () => el(), construct: () => el(), set: () => true });
    const g = { console, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, URL, URLSearchParams, TextEncoder, TextDecoder, Intl, Date, Math, JSON, Promise, Map, Set, WeakMap, WeakSet, Symbol, Proxy, Reflect, Error, TypeError, RangeError, Array, Object, String, Number, Boolean, RegExp, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, structuredClone, localStorage: { getItem: (k) => (k === 'vibespace.lang' ? lang : null), setItem: () => { }, removeItem: () => { } }, navigator: { userAgent: 'node', language: 'en' }, location: { origin: 'http://x', href: 'http://x/', search: '' }, matchMedia: () => ({ matches: false, addEventListener() { }, removeEventListener() { } }), requestAnimationFrame: (f) => setTimeout(f, 0), fetch: async () => ({ ok: false, json: async () => ({}) }) };
    g.document = el(); g.window = g; g.self = g; g.globalThis = g; g.addEventListener = () => { }; g.removeEventListener = () => { }; g.dispatchEvent = () => true;
    vm.createContext(g); vm.runInContext(code, g, { timeout: 5000 }); return g.MA;
  };
  const words = (h) => String(h).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, '').replace(/&#39;/g, "'").trim(), presses = (h) => (String(h).match(/role="button"/g) || []).length;
  const code = await built(SRC), bare = await built(anchored(SRC, 'if (a && a.leaving && local) return', 'if (false) return', 'a row with no line'));
  const D = 864e5, row = (over) => ({ id: 'sub-made-up', type: 'subscription', loggedIn: true, loginState: { state: 'ok', msLeft: 20 * D, refreshExpiresAt: Date.now() + 20 * D }, ...over }), ended = { state: 'expired', msLeft: -D, refreshExpiresAt: Date.now() - D };
  const said = {}, HOWS = ['elsewhere', 'unproven'];
  for (const lang of ['en', 'zh', 'ja']) { const MA = pageIn(code, lang), T = lang === 'en' ? null : (await import(path.join(REPO, `src/lib/i18n-${lang}.js`))), dict = T ? T.default || T[lang] || Object.values(T)[0] : {};
    for (const how of HOWS) { const want = lang === 'en' ? keyOf(how) : dict[keyOf(how)], h = MA.loginExpiryChipHtml(row({ leaving: how })), over = MA.loginExpiryChipHtml(row({ leaving: how, loginState: ended })), extra = rowSigns(PC, { a: row({ leaving: how }), words: '<span class="acct-credits-slot"><span class="credits-chip" data-credits="inUse"></span></span>' + h, note: 'a note of the person' });
      said[`${lang} ${how}`] = words(h);
      ok(typeof want === 'string' && want.length > 5 && words(h) === want && presses(h) === 1 && h.includes('data-relogin="sub-made-up"') && /class="[^"]*\bacct-login-chip\b/.test(h) && extra[0]?.f === 'signin' && extra[0].tip.startsWith(want) && extra.el.querySelector('.acct-note')?.textContent.trim() === 'a note of the person', `B ${lang}, ${how}: one word in the pool's own words, behind the row's first sign, with the note on a line of its own, and it is the press that signs in again on this row`, { said: words(h), want, extra });
      ok(words(over) === want && presses(over) === 1, `B ${lang}, ${how}: in place of the word on that sign-in's own end, never beside it`, words(over)); }
    ok(MA.loginExpiryChipHtml(row({})) === '' && MA.loginExpiryChipHtml(row({ leaving: 'unproven', reloginAsk: { at: 1 } })) === '' && MA.loginExpiryChipHtml(row({ leaving: 'unproven' }), { local: false }) === '', `B ${lang}: nothing on a sound row, nothing beside the question that stands on it, nothing in another machine's list`); }
  // row B-8764: the vendor refused this account's sign-in in a turn: the same line, its own words
  for (const lang of ['en', 'zh', 'ja']) { const MA = pageIn(code, lang), T = lang === 'en' ? null : (await import(path.join(REPO, `src/lib/i18n-${lang}.js`))), dict = T ? T.default || T[lang] || Object.values(T)[0] : {}, key = unplaceableSaid({ code: 'signin-refused' }).key, want = lang === 'en' ? key : dict[key];
    const cx = (over) => ({ id: 'sub-made-up', type: 'subscription', backend: 'codex', loggedIn: true, loginState: undefined, ...over }), h = MA.loginExpiryChipHtml(cx({ signInRefused: { at: Date.now() - 6e4 } }));
    ok(typeof want === 'string' && want.length > 5 && words(h) === want && presses(h) === 1 && h.includes('data-relogin="sub-made-up"') && /class="[^"]*\bacct-login-refused\b/.test(h) && / title="[^"]{20,}"/.test(h), `B ${lang}, a sign-in the vendor refused in a turn: one red line, and it is the press that signs in again on this row`, { said: words(h), want });
    ok(MA.loginExpiryChipHtml(cx({})) === '' && MA.loginExpiryChipHtml(cx({ signInRefused: { at: Date.now() } }), { local: false }) === '' && MA.loginExpiryChipHtml(cx({ signInRefused: { at: Date.now() }, reloginAsk: { at: 1 } })) === '', `B ${lang}: …none on a sound row, none in another machine's list, none beside the question that stands on it`); }
  ok(new Set(Object.values(said)).size === 6, 'B …and the six are six: two causes, each in its own words in each language', said);
  const x = pageIn(bare, 'en');
  ok(HOWS.every((how) => x.loginExpiryChipHtml(row({ leaving: how })) === '') && /expired/.test(words(x.loginExpiryChipHtml(row({ leaving: 'unproven', loginState: ended })))), 'RED CONTROL (as it was): the refused row says nothing, or speaks of how long a sign-in lasts that is not known to be its own');
  dom.restore();
}
stop();
report('test-accounts-refused-row');
