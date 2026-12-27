#!/usr/bin/env node
import { scratchDir } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE VAULT'S LOCKED NOTICE IN THE PAGE'S LANGUAGE — THE FLAT FORM (B-627b, 主开发 r6522 / r6629 — the owner reads Chinese and met
// «VibeSpace (a website login)» inside a translated sentence). Fast, in-process. The item is LINES OF ONE LEVEL: a head line, then ONE
// LINE A WAITER, each the word of its KIND OF WAIT (src/vault-blocked.js WAITS), its params STRINGS only — the For-you store's law word
// for word (src/user-todos.js normalizeI18n); the release's renderer (src/lib/user-todos-layout.js saidLine) draws it in the page's
// language:
//   ① ONE LEG PER DOOR FAMILY (nine — the ninth, a website sign-in with a stored web login, B-627b follow 2): the family's refusals through the kinds its door passes, the item filed by THE builder
//      (vault-hooks blockedItemWords) AND by the REAL store (it takes the item as it is), drawn in zh and ja — no English phrase of
//      the family's door words left, every name a person typed as typed. ITS CONTROL IS THE JUDGE's (主开发 r6835 (4)): a copy of the
//      release's drawer written in this suite (releaseI18n + RELEASE_VERB), not a mutant of the product — it shows the judge tells the
//      release's English door words from translated lines; the product's own guard is the green leg (built by blockedItemWords) and
//      each door's own call, pinned.
//   ② THE CENSUS: the kinds the doors pass are exactly the table's rows (none unused, none outside it); the hub's OWN list of stores
//      (src/server/vault-engine.js STORE_KEYS) is read, so a new store row cannot fall to «the store {thing}» with a raw id unseen
//   ③ at most 8 waiter lines, then ONE «…and N more» (a number; «at least» when callers fell past the list)
//   ③b «at least N» is TRUE (r6835 (1)): a waiter past a bound is counted ONCE however often it is refused again; RED: the product
//      with today's count (a mutant of src/vault-blocked.js: every refusal past the bound counted)
//   ④ a notice stored before this unit (its who a joined string) still draws as it is
//   ⑤ a kind the table does not know: ONE honest word with the waiter's name — never «{x}», never English inside a Chinese line
//   ⑥ what an AGENT is answered: THE words, unchanged
//   ⑦ every word in zh and ja, with the same parameters
//   ⑧ the store's law stands: a word inside a word is still refused by name (the vault's item never needs one)
// Run: node scripts/test-vault-blocked-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const VB = require(path.join(REPO, 'src/vault-blocked.js'));
const VH = require(path.join(REPO, 'src/server/vault-hooks.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const LY = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-layout.js')).href);
const DICT = { zh: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default, en: {} };
const tOf = (lang) => (k, p) => String(DICT[lang][k] ?? k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
/** the item as the page draws it: its line, then its detail lines (THE renderer, saidLine, in `lang`) */
const draw = (lang, i18n) => [LY.saidLine(i18n.text, tOf(lang)), ...i18n.detail.map((l) => LY.saidLine(l, tOf(lang)))];
const summaryOf = (notes) => { const L = VB.createBlocked(); for (const [actor, verb] of notes) L.note({ actor, verb, at: 1, epoch: 1 }); return L.summary(); };
const DIR = scratchDir('vblocked-words');
const store = new UserTodoManager({ dataDir: DIR, expirySweepMs: 0 });
/** THE REAL STORE takes the item as it is (its law, normalizeI18n) → what it kept */
const filed = (i18n, detail) => store.add('vault', { origin: 'vault', kind: 'action', urgency: 'urgent', by: 'agent', sessionName: 'Vault', text: 'The vault is locked', detail, i18n, action: { type: 'vault-unlock' } });
/** THE RELEASE's item for the same refusals (1509228d5: its who one joined English string, each detail line «who — verbs · n×») */
const releaseI18n = (s, englishVerbs) => {
  const all = s.actors.slice(); all.sort((x, y) => (x.actor === VB.HUB) - (y.actor === VB.HUB));
  const name = (r) => r.actor || englishVerbs.actorOf(r);
  const what = (r) => r.verbs.map(englishVerbs.verb).join(', ');
  const who = all.slice(0, 4).map((r) => `${name(r)} (${what(r)})`).join(' · ') + (all.length > 4 ? ' · …' : '');
  return { text: { key: VH.BLOCKED_TEXT, params: { who } }, detail: all.slice(0, 11).map((r) => ({ key: VH.ROW_LINE, params: { who: name(r), what: `${what(r)} · ${r.n}×` } })) };
};
/** the release's English words for a kind (the doors' strings of 1509228d5) */
const RELEASE_VERB = { 'store-accounts': 'the accounts store', 'secret-weblogin': 'a website login', 'secret-host': 'a device link token', 'secret-provider': "a model provider's key", 'sealed-file': (t) => `the sealed file ${t}`, 'relay-token': 'set its token', 'relay-start': 'start', 'relay-publish': 'publish a public URL', link: (t) => `its link to ${t}`, 'link-any': 'its link to a paired machine', 'device-link': 'device link', 'channel-signin': 'its sign-in', api: 'vibespace-api conversations.rename', 'vault-request': 'vibespace-vault request', 'vault-run': 'vibespace-vault run', 'job-start': 'start', 'web-login': (t) => `a website login (${t})`, 'web-login-any': 'a website login (web-login)', 'team-share': 'its team\'s shares' };
const RELEASE_WHO = { relay: 'the relay', conversation: 'a conversation', machine: 'a paired machine', channel: 'a channel account', job: 'Background job' };
const englishVerbs = { verb: (v) => { const e = RELEASE_VERB[v.wait]; return typeof e === 'function' ? e(v.thing) : e; }, actorOf: (r) => RELEASE_WHO[r.cls] || 'an unnamed caller' };
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const count = (s, re) => (s.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;

const W = VB.wait, A = VB.actorOf;
const FAMILIES = [
  { n: 1, name: 'the hub\'s own reads (src/server/vault-engine.js: a store\'s key, a secret by its kind)',
    notes: [[VB.HUB, VB.secretWait('web-login:https://forum.example.test#u')], [VB.HUB, VB.storeWait('accounts')], [VB.HUB, VB.secretWait('host:host-0123456789abcdef')], [VB.HUB, VB.secretWait('provider:openai')]],
    english: ['a website login', 'the accounts store', 'a device link token', "a model provider's key", 'waits to'], names: ['VibeSpace'],
    pins: [['src/server/vault-engine.js', /const secretVerb = \(name\) => VB\.secretWait\(name\);/, 1], ['src/server/vault-engine.js', /return k \? VB\.storeWait\(k\.store\) : VB\.wait\('store-other', name\);/, 1]] },
  { n: 2, name: 'the sealed files (src/server/sealed-json.js)', notes: [[VB.HUB, W('sealed-file', 'accounts.json')]],
    english: ['the sealed file', 'waits to'], names: ['VibeSpace', 'accounts.json'], pins: [['src/server/sealed-json.js', /v\.blocked\(VB\.HUB, VB\.wait\('sealed-file', base\)\)/, 1]] },
  { n: 3, name: 'the relay (src/plugins/frp.js)', notes: [[null, W('relay-token')], [null, W('relay-start')], [null, W('relay-publish')]],
    english: ['the relay', 'set its token', 'start', 'publish a public URL'], names: [],
    pins: [['src/plugins/frp.js', /v\.blocked\(null, verb\)/, 1], ['src/plugins/frp.js', /lockedRefusal\(VB\.wait\('relay-(token|start|publish)'\)\)/, 4], ['src/plugins/frp.js', /lockedRefusal\('/, 0]] },
  { n: 4, name: 'device links (src/server/host-tokens.js)', notes: [[A('Lane Q'), W('link', 'mac-mini')], [A('host-0123456789abcdef'), W('device-link')], [A(''), W('link-any')], [A('mac-mini'), W('device-link')]],
    english: ['its link to', 'a paired machine', 'device link', 'a conversation'], names: ['Lane Q', 'mac-mini'],
    pins: [['src/server/host-tokens.js', /const machine = VB\.actorOf\(named\);/, 1], ['src/server/host-tokens.js', /v\.blocked\(VB\.actorOf\(who\.actor\), machine \? VB\.wait\('link', machine\) : VB\.wait\('link-any'\)\); else v\.blocked\(machine, VB\.wait\('device-link'\)\);/, 1]] },
  { n: 5, name: 'channel accounts\' sign-in (src/server/channels-engine.js)', notes: [[A('Lark — Inbox'), W('channel-signin')], [A(''), W('channel-signin')]],
    english: ['a channel account', 'its sign-in', 'sign in'], names: ['Lark — Inbox'],
    pins: [['src/server/channels-engine.js', /v\.blocked\(VB\.actorOf\(rec && rec\.label\), VB\.wait\('channel-signin'\)\)/, 1]] },
  { n: 6, name: 'the automation API (src/server/automation-engine.js)', notes: [[A('Worker one'), W('api')], [A('sess-1a2b3c4d'), W('api')]],
    english: ['a conversation', 'automation key', 'vibespace-api'], names: ['Worker one'],
    pins: [['src/server/automation-engine.js', /vault\.blocked\(VB\.actorOf\(caller && caller\.name\), VB\.wait\('api'\)\)/, 1]] },
  { n: 7, name: 'the agent\'s vault CLI (src/server/vault-run-door.js: request, run)', notes: [[A('Lane X'), W('vault-run')], [A(''), W('vault-request')]],
    english: ['a conversation', 'waits to run', 'waits to ask', 'vibespace-vault'], names: ['Lane X'],
    pins: [['src/server/vault-run-door.js', /vault\.blocked\(VB\.actorOf\(caller\.name\), VB\.wait\('vault-(run|request)'\)\)/, 9], ['src/server/vault-run-door.js', /vault\.blocked\(VB\.actorName\(/, 0]] },
  { n: 8, name: 'background jobs (src/jobs.js → src/server/vault-job-door.js)', notes: [[A('nightly backup'), W('job-start')]],
    english: ['Background job', 'start'], names: ['nightly backup'],
    pins: [['src/server/vault-job-door.js', /vault\.blocked\(VB\.actorOf\(label\), VB\.wait\('job-start'\)\)/, 1], ['src/jobs.js', /door\.blocked\(this\.labelOf\(job\)\);/, 1], ['src/jobs.js', /door\.blocked\(`Background job/, 0]] },
  { n: 9, name: 'a website sign-in with a stored web login (src/server/browser-logins.js — B-627b follow 2)', notes: [[A('Lane W'), W('web-login', 'shop.example.test')], [A(''), W('web-login-any')]],
    english: ['a website login', 'An agent', 'sign in', 'web login'], names: ['Lane W', 'shop.example.test'],
    pins: [['src/server/browser-logins.js', /vault\.blocked\?\.\(VB\.actorOf\(actor\), host \? VB\.wait\('web-login', host\) : VB\.wait\('web-login-any'\)\)/, 1], ['src/server/browser-logins.js', /'An agent'|`a website login \(/, 0]] },
  { n: 10, name: 'what one of a team lets another use (src/server/team-gives.js: give, take — row B-5418)', notes: [[A('Lane T'), W('team-share')], [A(''), W('team-share')]],
    english: ['a conversation', 'waits to change', 'team', 'shares'], names: ['Lane T'],
    pins: [['src/server/team-gives.js', /v\.blocked\(VB\.actorOf\(nameNow\(w\.me\)\), VB\.wait\('team-share'\)\)/, 1], ['src/server/mounts-plugins-wiring.js', /grants: \(\) => require\('\.\/grants-store\.js'\)\.store\(\), vault: \(\) => vault, teams:/, 1]] },
];
const judge = (lang, i18n, f) => { const lines = draw(lang, i18n), all = lines.join('\n'); return { left: f.english.filter((p) => all.includes(p)), missing: f.names.filter((n) => !all.includes(n)), lines }; };
const flat = (i18n) => [i18n.text, ...i18n.detail].every((l) => !l.params || Object.values(l.params).every((v) => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))));

console.log('① ONE LEG PER DOOR FAMILY — drawn in zh and ja; the REAL store takes it; the judge\'s control = a copy of the release\'s drawer');
for (const f of FAMILIES) {
  const s = summaryOf(f.notes), b = VH.blockedItemWords(s);
  const kept = filed(b.i18n, b.detail), item = kept && kept.i18n;
  const zh = judge('zh', item, f), ja = judge('ja', item, f);
  const old = releaseI18n(s, englishVerbs), zhR = judge('zh', old, f), jaR = judge('ja', old, f);
  ok(!!item && flat(b.i18n) && JSON.stringify(item) === JSON.stringify(b.i18n) && zh.left.length === 0 && ja.left.length === 0 && zh.missing.length === 0 && ja.missing.length === 0 && zh.lines[0] !== ja.lines[0],
    `(${f.n}) ${f.name}: the store takes it as it is (one level, params strings); drawn in zh and ja with no English door word (${f.english.join(' / ')}); every typed name as typed`, { zh: zh.lines, ja: ja.lines, left: [zh.left, ja.left], missing: [zh.missing, ja.missing] });
  ok(zhR.left.length > 0 && jaR.left.length > 0, `(${f.n}) THE JUDGE's CONTROL — a copy of the release's drawer (its joined text), drawn the same way, still carries English door words`, { zh: zhR.left, ja: jaR.left });
  const bad = f.pins.filter(([rel, re, n]) => count(src(rel), re) !== n).map(([rel, re, n]) => `${rel} ${re} ×${count(src(rel), re)} (want ${n})`);
  ok(bad.length === 0, `(${f.n}) the door passes its kind of wait (its own call, pinned)`, bad);
}

console.log('② THE CENSUS — the kinds the doors pass are exactly the table\'s rows');
{
  const doors = ['src/server/browser-logins.js', 'src/server/vault-engine.js', 'src/server/sealed-json.js', 'src/plugins/frp.js', 'src/server/host-tokens.js', 'src/server/channels-engine.js', 'src/server/automation-engine.js', 'src/server/vault-run-door.js', 'src/server/vault-job-door.js', 'src/server/team-gives.js'];
  // B-627b follow 2: THE DOORS ARE READ FROM THE TREE — every file that calls the lock's helper (vault.blocked / v.blocked, the engine's
  // own reads aside) is one of the doors above; a door the list misses is red BY NAME (the ninth, browser-logins.js, was missed)
  const HELPER = /\b(?:vault|v)\.blocked\??\.?\(/;
  // the hub's side only (the page's src/lib never holds the engine): src/*.js, src/server/, src/plugins/, src/routes/
  const walk = (rel, deep) => fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (deep ? walk(`${rel}/${d.name}`, true) : []) : /\.(c?js|mjs)$/.test(d.name) ? [`${rel}/${d.name}`] : []));
  const callers = [...walk('src', false), ...walk('src/server', true), ...walk('src/plugins', true), ...walk('src/routes', true)].filter((rel) => rel !== 'src/vault-blocked.js' && HELPER.test(src(rel)));
  const missed = callers.filter((rel) => !doors.includes(rel)), stale = doors.filter((rel) => rel !== 'src/server/vault-engine.js' && !callers.includes(rel));
  ok(callers.length >= 8 && missed.length === 0 && stale.length === 0 && HELPER.test("try { vault.blocked?.('Lane', 'x'); } catch {}") && !HELPER.test('DOOR.blocked(p)'),
    `every caller of the lock's helper in src/ is a door of this census (${callers.length}: ${callers.map((r) => r.split('/').pop()).join(', ')}); CONTROL: the matcher takes the optional call and refuses a storage door's blocked()`, { missed, stale });
  const direct = new Set(doors.flatMap((rel) => [...src(rel).matchAll(/VB\.wait\('([a-z-]+)'/g)].map((m) => m[1])));
  // r6835 (2): THE HUB's OWN LIST of stores — every store a key read can name has its own kind; a planted new store falls to «other»
  const hubStores = require(path.join(REPO, 'src/server/vault-engine.js')).STORE_KEYS.map((k) => k.store);
  const unnamedOf = (stores) => stores.filter((x) => !VB.STORE_KINDS[x] || VB.storeWait(x).wait === 'store-other');
  ok(hubStores.length >= 6 && unnamedOf(hubStores).length === 0 && unnamedOf([...hubStores, 'calendars']).join() === 'calendars',
    `every store of the hub's own list (src/server/vault-engine.js STORE_KEYS, ${hubStores.length}) has its own kind of wait; CONTROL: a planted new store («calendars») falls to the raw-id word and is named`, { hubStores, unnamed: unnamedOf(hubStores) });
  const viaBuilders = new Set([...[...hubStores, 'other-store'].map((x) => VB.storeWait(x).wait), ...['host:h', 'apikey:k', 'file:f', 'keyfile:k', 'agent:a', 'secret:s', 'web-login:w', 'provider:p', 'other:o'].map((x) => VB.secretWait(x).wait)]);
  const used = new Set([...direct, ...viaBuilders]), rows = Object.keys(VB.WAITS);
  const outside = [...used].filter((k) => !VB.WAITS[k]), unused = rows.filter((k) => !used.has(k));
  ok(outside.length === 0 && unused.length === 0 && rows.length === 30, `every kind a door passes is a row, and every row is passed by a door (${rows.length} rows)`, { outside, unused });
  const lit = doors.concat(['src/jobs.js']).flatMap((rel) => (src(rel).match(/\.blocked\([^)\n]*'(a conversation|a paired machine|a channel account|the relay|an unnamed caller|start|device link|its sign-in|set its token|publish a public URL|a stored credential)'/g) || []).map((m) => `${rel}: ${m}`));
  ok(lit.length === 0, 'no door passes an English door word as text any more', lit);
}

console.log('③ at most 8 waiter lines, then ONE «…and N more»');
{
  const s = summaryOf(Array.from({ length: 12 }, (_, i) => [`Lane ${i}`, W('vault-run')])), b = VH.blockedItemWords(s);
  const last = b.i18n.detail[b.i18n.detail.length - 1];
  const big = VH.blockedItemWords(summaryOf(Array.from({ length: 60 }, (_, i) => [`Lane ${i}`, W('vault-run')])));
  const lastB = big.i18n.detail[big.i18n.detail.length - 1];
  ok(b.i18n.detail.length === VB.WAIT_LINES_MAX + 1 && last.key === VH.MORE_LINE && last.params.n === 4 && lastB.key === VH.MORE_PLUS && lastB.params.n === VB.MAX_ACTORS - VB.WAIT_LINES_MAX + 10 && !!filed(big.i18n, big.detail),
    '12 waiters ⇒ 8 lines + «…and 4 more»; 60 (ten past the list) ⇒ 8 lines + «…and at least 52 more» — a number, the store takes it', { b: b.i18n.detail.length, last, lastB });
}

console.log('③b «at least N more» is TRUE — a waiter past a bound is counted ONCE (主开发 r6835 (1))');
{
  // THE MUTANT: the product's own module with today's count (every refusal past the bound counted) — its two lines, each anchored once
  const SRC = src('src/vault-blocked.js');
  const A1 = 'const first = firstPast(`${id}\\n${kv}`); if (first) more++;', A2 = '} else if (firstPast(`${id}\\n${kv}`)) { row.moreVerbs++;';
  ok(count(SRC, new RegExp(A1.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) === 1 && count(SRC, new RegExp(A2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) === 1, 'the mutant\'s two anchors stand once each in src/vault-blocked.js');
  const mutFile = path.join(DIR, 'vault-blocked-counted-every-time.cjs');
  fs.writeFileSync(mutFile, SRC.replace(A1, 'const first = true; more++;').replace(A2, '} else { row.moreVerbs++;'));
  const MUT = require(mutFile);
  const HUB8 = ['accounts', 'mounts', 'integrations', 'channels', 'app-secrets', 'passkeys'].map(VB.storeWait).concat([VB.secretWait('host:h'), VB.secretWait('apikey:k')]);
  // the scene: the hub's row holds its 8 kinds; a 9th kind of its own is refused 200 times overnight; one new conversation in the morning
  const night = (B) => { const L = B.createBlocked(); for (const v of HUB8) L.note({ actor: B.HUB, verb: v, epoch: 1 }); for (let i = 0; i < 200; i++) L.note({ actor: B.HUB, verb: B.secretWait('provider:p'), epoch: 1 }); const f = L.note({ actor: 'Lane M', verb: B.wait('vault-run'), epoch: 1 }); return { s: L.summary(), fresh: f.fresh }; };
  // past the list: 50 waiters, then a 51st refused 200 times
  const late = (B) => { const L = B.createBlocked(); for (let i = 0; i < B.MAX_ACTORS; i++) L.note({ actor: `Lane ${i}`, verb: B.wait('vault-run'), epoch: 1 }); const fr = []; for (let i = 0; i < 200; i++) fr.push(L.note({ actor: 'Lane late', verb: B.wait('vault-run'), epoch: 1 }).fresh); return { s: L.summary(), fresh: fr.filter(Boolean).length }; };
  const n1 = night(VB), n2 = late(VB), m1 = night(MUT), m2 = late(MUT);
  const said = (s) => { const b = VH.blockedItemWords(s), l = b.i18n.detail[b.i18n.detail.length - 1]; return { key: l.key, n: l.params && l.params.n, lines: b.i18n.detail.length }; };
  const w1 = said(n1.s), w2 = said(n2.s);
  ok(n1.fresh && w1.key === VH.MORE_PLUS && w1.n === 2 && w1.lines === VB.WAIT_LINES_MAX + 1,
    'the hub\'s 9th kind refused 200 times overnight, then ONE new conversation ⇒ «…and at least 2 more» (the hub\'s 8th line shown away + its 9th kind, counted once) — the morning\'s note refiles it', w1);
  ok(w2.key === VH.MORE_PLUS && w2.n === VB.MAX_ACTORS - VB.WAIT_LINES_MAX + 1 && n2.s.more === 1 && n2.fresh === 1,
    `a waiter past the list refused 200 times counts ONE (more = 1; «at least ${VB.MAX_ACTORS - VB.WAIT_LINES_MAX + 1}»), and only its first refusal is fresh`, { w2, more: n2.s.more, fresh: n2.fresh });
  const r1 = said(m1.s), r2 = said(m2.s);
  ok(r1.n === 201 && r2.n === VB.MAX_ACTORS - VB.WAIT_LINES_MAX + 200,
    `RED — the product with today's count (every refusal past the bound counted): «at least ${r1.n} more» for two waiters past the bound, «at least ${r2.n}» for one — numbers a person is told that are false`, { r1, r2 });
  const L = VB.createBlocked(); for (let i = 0; i < VB.MAX_ACTORS + 1500; i++) L.note({ actor: `Lane ${i}`, verb: W('vault-run'), epoch: 1 });
  const capped = L.summary();
  ok(capped.more === VB.COUNTED_MAX && VH.blockedItemWords(capped).i18n.detail.slice(-1)[0].key === VH.MORE_PLUS,
    `BOUNDED: the set of what was counted holds at most ${VB.COUNTED_MAX}; past it nothing more is counted, so «at least N» stays a lower bound (1500 waiters past the list ⇒ more ${capped.more})`, { more: capped.more });
}

console.log('④ a notice stored BEFORE this unit (who a joined string) still draws as it is');
{
  const old = { text: { key: VH.BLOCKED_TEXT, params: { who: 'VibeSpace (a website login)' } }, detail: [{ key: VH.ROW_LINE, params: { who: 'VibeSpace', what: 'a website login · 1×' } }] };
  const zh = draw('zh', old), en = draw('en', old);
  ok(zh[0].includes('VibeSpace (a website login)') && zh[0] !== en[0] && zh[1] === 'VibeSpace — a website login · 1×', 'its line drawn in zh around the kept text; its detail line as kept', { zh, en });
}

console.log('⑤ a kind the table does not know: the honest word');
{
  const b = VH.blockedItemWords(summaryOf([[A('Lane Z'), W('no-such-kind')], [null, 'a door\'s own words']]));
  const zh = draw('zh', b.i18n), ja = draw('ja', b.i18n);
  ok(b.i18n.detail.map((l) => l.key).join('|') === `${VB.UNKNOWN.named}|${VB.UNKNOWN.anon}` && zh.some((l) => l.includes('Lane Z')) && ![...zh, ...ja].some((l) => /\{\w+\}|no-such-kind|door's own words/.test(l)), 'its waiter by name, else «Something waits on the vault» — never «{x}», never the door\'s English', { zh, ja });
}

console.log('⑥ what an AGENT is answered: THE words, unchanged');
ok(VB.AGENT_WORDS === "the vault is locked — a person unlocks it on this instance's page; the user has already been told (their tray names what is waiting on it) — do not ask them to unlock it or for its password: wait, or do other work, and try again later"
  && VB.agentWords('x waits') === 'the vault is locked — x waits; the user has already been told (their tray names what is waiting on it) — do not ask them to unlock it or for its password: wait, or do other work, and try again later'
  && VB.actorName('', 'a conversation') === 'a conversation', 'AGENT_WORDS / agentWords / actorName (a string, for the doors\' other words): as on the release');

console.log('⑦ every word in zh and ja, with the same parameters');
{
  const keys = [...new Set([...Object.values(VB.WAITS).flatMap((r) => [r.named, r.anon].filter(Boolean)), VB.UNKNOWN.named, VB.UNKNOWN.anon, VH.WAITING_TEXT, VH.MORE_PLUS])];
  const ps = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const bad = keys.filter((k) => !(k in DICT.zh) || !(k in DICT.ja) || ps(DICT.zh[k]) !== ps(k) || ps(DICT.ja[k]) !== ps(k));
  ok(keys.length === 45 && bad.length === 0, `${keys.length} words, each in zh and ja with its parameters (39 + the four web-login words of follow 2 + the two of a team's share)`, bad);
}

console.log('⑧ the store\'s law stands: a word inside a word is refused by name');
{
  let refused = null; try { filed({ text: { key: '{c}', params: { c: { key: 'deep {x}', params: { x: { key: 'deeper' } } } } } }, 'x'); } catch (e) { refused = e.message; }
  ok(/must be a string or a finite number/.test(String(refused)), 'test-user-todos-layout r3\'s shape is still refused — the flat form needs no wider law', refused);
}
try { store.stop(); } catch { }
fs.rmSync(DIR, { recursive: true, force: true });
report();
