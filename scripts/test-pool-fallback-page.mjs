#!/usr/bin/env node
// THE FALLBACK MEMBER's PAGE (row B-d578 unit F3b, lane lg-providers — 主开发 r3316): the «When every member is out» section of
// «Members & placement…» and the pool row's fallback counts with its ONE press. The REAL src/lib/manage-agents.js builders (a
// stand-in document, as test-manage-agents), the real AccountManager, the real roster rows — made-up pools and providers only.
//   ① the section: «Ask me first» is the DEFAULT; «Move without asking» says the BILL (continues there, billed there); a Codex pool
//     says its sentence and lists nothing; three providers, one with no stored key worded beside it — never a greyed control;
//     the bound said; the providers that fit Claude only, once each
//   ② the row: the counts → «3 conversations run on Router» + the ONE press only when some can come back; «waiting their turn»
//   ③ the counts ride the accounts list (the pool row) and a change TELLS the clients without moving the tails generation
//   ④ the roster rows say WHY a provider cannot start (the vault locked / no key) — the list's word
//   ⑤ the wiring: the switch and the list ride the dialog's ONE save (Claude only); the ninth refused in words; the press is a
//     person's (the tree's one verdict) and its reply says QUEUED and how many — and how many could not (no first model)
//   ⑥ (F3b's cure, round w65f93fa5 / r3886) THE SAVE SENDS WHAT THE PERSON CHANGED (a members-only save carries neither the switch
//     nor the list); a provider ON the list that the store does not know now is LISTED with its word and kept by a save; while the
//     store is held the section says ITS words; the press's words (idle / busy, already on their way, «nothing» only alone), held in flight
//   ⑦ THE HUB's OWN LAWS: a CHANGE of the list refused BY NAME while the provider store cannot be read (the prune's fact); a listed id
//     the store does not know is kept, a new unknown one refused; the PATCH's two spend fields and the press are a PERSON's — by
//     REQUESTS carrying a bearer, through the real routes; a change saved on one page rides the push another page draws
//   ⑫ (row B-6f71) TWO PAGES, ONE POOL: who is in it and in which order it uses them. A page that opened it earlier never puts a member back nor takes one out
//     unless this page's hand did: an untouched list is not sent, a touched one goes with what was read and is refused by name where the pool moved; a body
//     that does not say what it read puts nobody in; «Exclude from pool» names one member; after a refusal the hand stays, with what is saved beside it
//   RED COPIES — each LOADED and its leg RUN on it: the bill's words cut; the press always offered; the save that re-sends both;
//     the listed provider dropped; the «already» line cut; the hub's refusal cut; the kept listed id refused; the PATCH's verdict cut.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }
const el = (tag) => ({ tagName: tag, className: '', style: {}, innerHTML: '', textContent: '', title: '', children: [], isConnected: true, onclick: null,
  append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); return c; }, querySelector() { return { querySelectorAll: () => [] }; }, querySelectorAll() { return []; } });
globalThis.document = { createElement: el, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null /* a toast places its stack a moment later */, addEventListener() { }, removeEventListener() { }, body: el('body'), documentElement: el('html') };   // the page module wires a listener at its import
globalThis.window = globalThis.window || { addEventListener() { }, removeEventListener() { }, innerWidth: 1280, innerHeight: 900 };   // utils' instant tooltip binds at load (the train's utils.js)
const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
const T = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : String(s));
const ESC = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ROWS = [
  { id: 'pv-demo-router', name: 'Router', type: 'provider', backend: 'claude', loggedIn: true },
  { id: 'pv-demo-router', name: 'Router', type: 'provider', backend: 'codex', loggedIn: true },   // the same provider's codex row: listed once, for Claude
  { id: 'pv-demo-deep', name: 'DeepThink', type: 'provider', backend: 'claude', loggedIn: true },
  { id: 'pv-demo-local', name: 'Local Gateway', type: 'provider', backend: 'claude', loggedIn: false, notReady: 'no-key' },
  { id: 'pv-demo-codexonly', name: 'Codex Only', type: 'provider', backend: 'codex', loggedIn: true },
];

console.log('— ① the section');
{
  const choices = MA.fallbackChoices(ROWS, 'claude');
  ok(choices.length === 3 && choices.map((c) => c.id).join() === 'pv-demo-router,pv-demo-deep,pv-demo-local' && choices[2].ready === false && choices[2].notReady === 'no-key',
    '① the list offers the providers that FIT Claude, each once (a provider\'s codex row and a codex-only provider are not offered)', choices);
  const never = MA.fallbackSectionHtml({ cross: 'never', picked: ['pv-demo-router'], choices }, T, ESC);
  const allow = MA.fallbackSectionHtml({ cross: 'allow', picked: ['pv-demo-router', 'pv-demo-local'], choices }, T, ESC);
  const codex = MA.fallbackSectionHtml({ codex: true, choices }, T, ESC);
  ok(/value="never" checked/.test(never) && !/value="allow" checked/.test(never) && /asks you in For you before a conversation moves to one of these keys/.test(never),
    '① «Ask me first» is the default and says the pool asks in For you first');
  ok(/value="allow" checked/.test(allow) && /continues there and is BILLED THERE, on that key's own bill at its vendor, not on this pool's subscriptions/.test(allow.replace(/&#39;|'/g, "'")),
    '① «Move without asking» says the BILL in plain words: the conversation continues on that provider and is billed THERE, on its own bill');
  ok((never.match(/class="pool-fb-row"/g) || []).length === 3 && /This key&#39;s value is not stored yet — add it in the account dialog first|This key's value is not stored yet — add it in the account dialog first/.test(never) && !/disabled/.test(never + allow)
    && /data-id="pv-demo-router" checked/.test(never) && /At most 8\./.test(never),
    '① three providers, the one with no stored key worded beside its row — no control greyed (none disabled); the picked one checked; the bound said (8)');
  ok(/Pay-as-you-go API keys are for Claude pools/.test(codex) && !/pool-fb-row/.test(codex) && !/pool-fb-mode/.test(codex), '① a ChatGPT pool says its sentence and lists nothing (no switch, no rows)');
  ok(MA.fallbackNotReadyWords('vault-locked', T) === 'The vault is locked — this key can take conversations once you unlock it' && MA.fallbackNotReadyWords(null, T) === null,
    '① the vault locked has its own word; a ready provider wears none');
}

console.log('— ② the pool row');
{
  const lines = MA.fallbackStatusLines([{ provider: 'pv-demo-router', label: 'Router', running: 3, canReturn: 2, waiting: 0 }], T);
  const one = MA.fallbackStatusLines([{ provider: 'pv-demo-router', label: 'Router', running: 1, canReturn: 0, waiting: 26 }], T);
  const rowBack = MA.fallbackRowHtml({ id: 'pool-demo', fallbackStatus: [{ provider: 'pv-demo-router', label: 'Router', running: 3, canReturn: 2, waiting: 0 }] }, T, ESC);
  const rowNone = MA.fallbackRowHtml({ id: 'pool-demo', fallbackStatus: [{ provider: 'pv-demo-router', label: 'Router', running: 1, canReturn: 0, waiting: 26 }] }, T, ESC);
  ok(lines.length === 1 && lines[0].text === '3 conversations run on Router' && lines[0].back === true && one.map((l) => l.text).join(' | ') === '1 conversation runs on Router | Router: 26 waiting their turn' && one.every((l) => !l.back),
    '② the counts in words: «3 conversations run on Router» (a singular for one), «Router: 26 waiting their turn»', { lines, one });
  ok(/Move them back/.test(rowBack) && /data-pool="pool-demo"/.test(rowBack) && !/Move them back/.test(rowNone) && /26 waiting their turn/.test(rowNone) && MA.fallbackRowHtml({ id: 'p', fallbackStatus: null }, T, ESC) === '',
    '② the ONE press is offered only when some can come back; a row with no counts draws nothing');
}

{
  const why = MA.fallbackStatusLines([{ provider: 'pv-demo-router', label: 'Router', running: 4, canReturn: 0, waiting: 0, lapsed: 2, familyUnknown: 1, noModel: 1 }], T).map((l) => l.text);
  ok(why.includes("2 cannot come back yet: the pool's default member has lapsed") && why.includes("1 cannot come back yet: VibeSpace cannot tell their first model's family") && why.includes('1 cannot come back by themselves: their first model is unknown'),
    '② (r3338 (2)) the row says WHY some stay, each count apart, in words a person can act on (the default lapsed, the family unknown, the first model unknown)', why);
  const S2 = read('src/lib/pool-priority-model.js');   // (r3918) the press's reply words moved to the PURE pool model (the strip says the same)
  ok(S2.includes("[['lapsed', '{n} cannot come back yet: the pool\\'s default member has lapsed — renew it, or pick another default in Members & placement'], ['familyUnknown',") && read('src/server/account-usage-routes.js').includes("lapsed: (r && r.lapsed) || 0, familyUnknown: (r && r.familyUnknown) || 0, otherRecord: (r && r.otherRecord) || 0"),
    '② (r3338 (2) (4)) the press\'s reply carries each reason and its toast words each one');
}
const login = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 20 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 });
console.log('— ③ the counts ride the accounts list');
{
  const dir = scratchDir('pool-fallback-page-accounts');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  let told = 0;
  const am = new AccountManager({ dataDir: dir, onChange: () => { told++; } });
  const A = am.createSubscription({ name: 'Team Max' }).id; login(am, A);   // a pool needs a signed-in member (the release's createPool)
  const P = am.createPool({ name: 'Team', members: [A] }).id;
  const counts = [{ provider: 'pv-demo-router', label: 'Router', running: 3, canReturn: 2, waiting: 0 }];
  am.setFallbackStatusLookup((id) => (id === P ? counts : []));
  const row = am.list().accounts.find((r) => r.id === P), sub = am.list().accounts.find((r) => r.id === A);
  const t0 = told, g0 = am.list().tailsGen;
  am.noteFallbackStatus();
  ok(row && JSON.stringify(row.fallbackStatus) === JSON.stringify(counts) && sub && sub.fallbackStatus === undefined && told === t0 + 1 && am.list().tailsGen === g0,
    '③ the pool\'s row carries the engine\'s counts (a subscription row none); a change TELLS the clients (one push) and moves no tails generation', { row: row && row.fallbackStatus, told: told - t0 });
}

console.log('— ④ the roster rows say why a provider cannot start');
{
  const MP = require(path.join(REPO, 'src/model-providers.js'));
  const p = MP.normalizeProvider({ id: 'pv-demo-local', preset: 'deepseek', kind: 'anthropic-compatible', label: 'Local Gateway' });   // the record carries its kind (normalizeProvider reads `kind`, never the preset's)
  const rows = MP.rosterRowsOf([p], { usable: false, whyNot: () => 'no-key' }), ready = MP.rosterRowsOf([p], { usable: true, whyNot: () => 'no-key' });
  ok(rows.length > 0 && rows.every((r) => r.loggedIn === false && r.notReady === 'no-key') && ready.every((r) => r.loggedIn === true && !('notReady' in r)),
    '④ a provider that cannot start carries its reason (no-key / vault-locked) beside `loggedIn`; a ready one carries none', { rows: rows.map((r) => [r.backend, r.notReady]) });
  ok(read('src/server/account-usage-routes.js').includes("whyNot: (p) => (!open ? 'vault-locked' : !providers.hasKey(p.id) ? 'no-key' : null)"), '④ the hub wires the reason from the vault\'s state and the record\'s entry (read off the names, no key read)');
}

console.log('— ⑤ the wiring');
{
  const S = read('src/lib/manage-agents.js'), R = read('src/server/account-usage-routes.js');
  ok(S.includes("body: JSON.stringify(poolSaveBody({ members, priority, codex, cross: st.cross, fb: st.fb, cross0, fb0, crossTouched, fbTouched, billing: st.billing, billing0, billingTouched, boundMove: bound ? st.boundMove : undefined, boundMove0, boundMoveTouched, membersRead, priorityRead, membersTouched: whoTouched, ordered: !bound })) });")
    && S.includes("cross: fresh.crossProvider === 'allow' ? 'allow' : 'never',") && S.includes("if (st.fb.length >= FALLBACK_MAX) { cb.checked = false; showToast(t('A pool lists at most {n} pay-as-you-go API keys — remove one first', { n: FALLBACK_MAX })")
    && S.includes("if (c && !c.ready) { const why = fallbackNotReadyWords(c.notReady, t); if (why) showToast(why"),
    '⑤ the switch and the list ride the dialog\'s ONE save (Claude pools only), the switch starts from the pool\'s own (never unless allow), the ninth is refused in words, a provider that cannot start says why at its press');
  ok(R.includes("app.post('/api/accounts/:poolId/fallback/move-back', (req, res) => {") && R.includes("const who = require('../routes/vault.js').personVerdict(req);")
    && R.includes("res.json({ ok: true, queued: (r && r.queued) || 0, already: (r && r.already) || 0, noModel: (r && r.noModel) || 0, lapsed: (r && r.lapsed) || 0, familyUnknown: (r && r.familyUnknown) || 0, otherRecord: (r && r.otherRecord) || 0, ...(r && r.notMade ? { notMade: r.notMade } : {}), ...(r && r.to ? { to: r.to, toLabel: r.toLabel } : {}) });") && S.includes("'/fallback/move-back', { method: 'POST'")
    && read('src/lib/pool-priority-model.js').includes("t('{n} cannot move back by a press — VibeSpace does not know the model they came from; pick a model for each in Session Properties', { n: nm })"),
    '⑤ the press is a person\'s (the tree\'s one verdict for a sign-in that is not the page\'s); its reply says QUEUED and how many, and how many could not move (no first model) in words');
}

const eqA = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const BEARER = 'Bearer ' + ['demo', '-key-', '0001'].join('');   // any bearer: never a person's own page (built at runtime)
const PAGE = { 'sec-fetch-site': 'same-origin' };   // what the person's own page sends (src/write-origin.js pageVerdict)
const MP = require(path.join(REPO, 'src/model-providers.js'));
const recOf = (id, label) => MP.normalizeProvider({ id, preset: 'deepseek', kind: 'anthropic-compatible', label });
const legs6 = (X) => {
  const body = (o) => X.poolSaveBody({ members: ['m1'], priority: [], cross0: 'allow', fb0: ['pv-a'], cross: 'allow', fb: ['pv-a'], ...o });
  const only = body({}), mem = body({ membersTouched: true, membersRead: { all: false, ids: ['m1', 'm2'] }, priorityRead: ['m2'] }), sw = body({ cross: 'never' }), li = body({ fb: ['pv-a', 'pv-b'] }), swBack = body({ crossTouched: true }), liBack = body({ fbTouched: true });
  const boundTeam = body({ membersTouched: true, membersRead: { all: false, ids: ['m1', 'm2'] }, ordered: false });
  const cx = X.poolSaveBody({ members: ['m1'], priority: [], codex: true, cross: 'allow', cross0: 'never', fb: ['pv-x'], fb0: [] });
  const listed = [{ id: 'pv-demo-router', label: 'Router' }, { id: 'pv-gone-1', label: 'pv-gone-1', known: false }];
  const ch = X.fallbackChoicesWithListed(ROWS, 'claude', listed), gone = ch.find((c) => c.id === 'pv-gone-1');
  const sec = X.fallbackSectionHtml({ cross: 'never', picked: ['pv-demo-router', 'pv-gone-1'], choices: ch }, T, ESC);
  const after = X.poolSaveBody({ members: ['m1'], priority: [], cross0: 'never', cross: 'never', fb0: ['pv-demo-router', 'pv-gone-1'], fb: ['pv-demo-router', 'pv-gone-1', 'pv-demo-deep'] });
  const w = (r) => X.fallbackPressToasts(r, T).map((m) => m.text);
  return {
    save: eqA(only, {}) && eqA(mem, { members: ['m1'], membersOpened: { all: false, ids: ['m1', 'm2'] }, priority: [], priorityOpened: ['m2'] }) && eqA(boundTeam, { members: ['m1'], membersOpened: { all: false, ids: ['m1', 'm2'] } }) && sw.crossProvider === 'never' && sw.crossProviderOpened === 'allow' && !('fallbackProviders' in sw) && eqA(li.fallbackProviders, ['pv-a', 'pv-b']) && eqA(li.fallbackProvidersOpened, ['pv-a']) && !('crossProvider' in li) && !('members' in sw) && !('members' in li) && eqA(cx, {}),
    touched: swBack.crossProvider === 'allow' && swBack.crossProviderOpened === 'allow' && eqA(liBack.fallbackProviders, ['pv-a']) && eqA(liBack.fallbackProvidersOpened, ['pv-a']),
    nofit: (() => { const c = X.fallbackChoicesWithListed([], 'claude', [{ id: 'pv-lab', label: 'Lab', fits: false }])[0]; return !!c && c.notReady === 'no-fit' && c.name === 'Lab' && /no longer serves Claude Code/.test(X.fallbackNotReadyWords(c.notReady, T) || ''); })(),
    listed: !!gone && gone.ready === false && gone.notReady === 'unknown' && /data-id="pv-gone-1" checked/.test(sec) && /VibeSpace does not find this key now/.test(sec) && eqA(after.fallbackProviders, ['pv-demo-router', 'pv-gone-1', 'pv-demo-deep']),
    words: (() => { const a2 = w({ queued: 2 }), al = w({ queued: 0, already: 2 }), rs = w({ queued: 0, otherRecord: 1 }), no = w({}), nm = w({ notMade: 1 }), n2 = w({ queued: 1, notMade: 2 }); return eqA(nm, ['Nothing moved now — press again in a few minutes']) && n2.length === 2 && n2[1] === '2 conversations were not moved now — press again in a few minutes' && /now if it is idle, or when its turn is over/.test(a2[0]) && al.length === 1 && /2 conversations are already on their way back/.test(al[0]) && rs.length === 1 && !rs.some((x) => /Nothing moved back/.test(x)) && no.length === 1 && /Nothing moved back/.test(no[0]); })(),
    seen: { only, mem, sw, li, cx, gone, after, swBack, liBack },
  };
};
console.log('— ⑥ the save sends what the person changed; the list keeps what the page cannot see; the press in words (r3886)');
{
  const L = legs6(MA);
  ok(L.save, '⑥ (r3886 (A), B-6f71) what nobody touched is not sent; the members and their order go together, with what the dialog read of them; a members-only save carries NEITHER the switch nor the list (a dialog opened on «Move without asking» never turns it on again; the pool\'s queued moves are left alone); a changed switch alone carries the switch, a changed list alone the list; a ChatGPT pool carries neither', L.seen);
  ok(L.listed, '⑥ (r3886 (C)) a provider ON the pool\'s list that the store does not know now is LISTED, checked, with its word — a save after adding another keeps it (it leaves only by the person\'s own uncheck)', L.seen);
  const held = MA.fallbackSectionHtml({ cross: 'never', picked: [], choices: [], unread: 'providers.json in VibeSpace\'s data folder could not be read (EIO).' }, T, ESC);
  ok(/could not be read \(EIO\)/.test(held) && !/No pay-as-you-go API key serves Claude yet/.test(held), '⑥ (r3886 (B)) while the provider store is held the section says the store\'s OWN words, never «no key serves Claude yet»');
  ok(L.touched, '⑥ (r3908 (1)) a field the person TOUCHED is sent even when changed and changed back, WITH the value the dialog opened with (the hub then refuses a stale one by name)', L.seen);
  ok(L.nofit, '⑥ (r3908 small) a listed provider the store still holds that no longer serves Claude is said as that, by its label — not as removed');
  const dmg = MA.fallbackSectionHtml({ cross: 'never', picked: ['pv-x'], choices: [], damaged: { copy: 'providers.json.corrupt-demo' } }, T, ESC);
  ok(/The list of model providers was damaged, so it starts empty/.test(dmg) && /providers\.json\.corrupt-demo/.test(dmg) && /until VibeSpace restarts with the list it reads now/.test(dmg) && !/No pay-as-you-go API key serves Claude yet/.test(dmg),
    '⑥ (r3908 (2)) after a torn lift the section says the family\'s own sentence for a list that started empty, names the copy set aside, and says the way out (a restart reads the list again)');
  ok(L.words, '⑥ (smalls, (F)) the press says QUEUED with an idle one\'s words (now) and a busy one\'s (its turn\'s end); a second press says those already on their way, never «queued» again; one the hub could not make at that instant «nothing moved now» (主开发 r16849); «nothing moved back» only when no other line says why');
  const S = read('src/lib/manage-agents.js');
  ok(S.includes("b.disabled = true;   // (r3886 small) held while its request is in flight") && S.includes("} finally { b.disabled = false; }") && S.includes("if (fbLock) { cb.checked = st.fb.includes(id); showToast(fbLock, { type: 'error' }); return; }"),
    '⑥ (small, (B)) the press is held only while its request is in flight (released in a finally); a checkbox pressed while the store is held is put back and says the store\'s words');
}

const M = mutantCopies('pool-fallback-page', REPO);
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const hubWorld = (AM) => {
  const dir = scratchDir('pool-fallback-page-hub'), recs = { 'pv-x': recOf('pv-x', 'X'), 'pv-y': recOf('pv-y', 'Y'), 'pv-z': recOf('pv-z', 'Z') }, st = { clean: true, unread: null, damaged: null };
  const am = new AM({ dataDir: dir });
  am.setProviderLookup((x) => recs[x && x.id] || null, { clean: () => st.clean, unread: () => st.unread, damaged: () => st.damaged });
  const A = am.createSubscription({ name: 'Hub' }).id; login(am, A);
  const P = am.createPool({ name: 'Hub pool', members: [A] }).id;
  am.updatePool(P, { fallbackProviders: ['pv-x', 'pv-y'] });
  return { am, A, P, recs, st };
};
const lawB = (AM) => {
  const w = hubWorld(AM); w.st.clean = false; w.st.unread = 'providers.json in VibeSpace\'s data folder could not be read (EIO).';
  let refused = null; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x'] }); } catch (e) { refused = { code: e.code, message: e.message }; }
  const afterTry = [...(w.am.get(w.P).fallbackProviders || [])];   // read at once: the next save below sends the whole list again
  let same = 'ok'; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x', 'pv-y'] }); } catch (e) { same = e.message; }
  let mem = 'ok'; try { w.am.updatePool(w.P, { members: [w.A] }); } catch (e) { mem = e.message; }
  return { refused, afterTry, same, mem, list: w.am.get(w.P).fallbackProviders };
};
const lawC = (AM) => {
  const w = hubWorld(AM); delete w.recs['pv-y'];   // removed behind the store, still on the list
  const row = (w.am.list().accounts.find((r) => r.id === w.P) || {}).fallbackProviders;
  let kept = 'ok'; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x', 'pv-y', 'pv-z'] }); } catch (e) { kept = e.message; }
  let fresh = null; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x', 'pv-y', 'pv-z', 'pv-w'] }); } catch (e) { fresh = e.message; }
  return { row, kept, fresh, list: w.am.get(w.P).fallbackProviders };
};
const AUR = require(path.join(REPO, 'src/server/account-usage-routes.js'));
const mount = (MOD, am, more = {}) => {
  const handlers = new Map(), purged = [];
  const app = { get: (p, h) => handlers.set('GET ' + p, h), post: (p, h) => handlers.set('POST ' + p, h), put: (p, h) => handlers.set('PUT ' + p, h), delete: (p, h) => handlers.set('DELETE ' + p, h), patch: (p, h) => handlers.set('PATCH ' + p, h), use: () => { }, locals: {} };
  const root = scratchDir('pool-fallback-page-routes'); fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  const eng = { fallbackMoveBack: () => ({ queued: 1 }), fallbackStatus: () => [], purgePoolMadeMoves: (id) => purged.push(id), ...more };
  MOD.create({ app, rootDir: root, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: new Map(), auth: { enabled: false }, engine: eng,
    serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => am, getHosts: () => null, getMounts: () => null,
    getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }) });
  const call = async (key, params, body, headers = {}) => { const h = handlers.get(key); if (!h) return { missing: key }; let out = null, code = 200; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; } }; await h({ params, body, headers, socket: {} }, res); return { code, body: out }; };
  return { call, purged };
};
const lawD = async (MOD) => {
  const dir = scratchDir('pool-fallback-page-door'), am = new AccountManager({ dataDir: dir });
  const A = am.createSubscription({ name: 'Door' }).id; login(am, A);
  const P = am.createPool({ name: 'Door pool', members: [A] }).id;
  const { call } = mount(MOD, am);
  const bearerSwitch = await call('PATCH /api/accounts/pool/:id', { id: P }, { crossProvider: 'allow' }, { authorization: BEARER });
  const afterBearer = am.get(P).crossProvider || 'never';
  const bearerMembers = await call('PATCH /api/accounts/pool/:id', { id: P }, { members: [A] }, { authorization: BEARER });
  const page = await call('PATCH /api/accounts/pool/:id', { id: P }, { crossProvider: 'allow' }, PAGE);
  const afterPage = am.get(P).crossProvider || 'never';
  const pressBearer = await call('POST /api/accounts/:poolId/fallback/move-back', { poolId: P }, {}, { authorization: BEARER });
  const pressPage = await call('POST /api/accounts/:poolId/fallback/move-back', { poolId: P }, {}, PAGE);
  // (B-4373 step 2, r13915) the pool's «Move without asking» on a member-bound pool is a person's field too
  const bearerBound = await call('PATCH /api/accounts/pool/:id', { id: P }, { boundMove: 'allow' }, { authorization: BEARER });
  return { bearerSwitch, afterBearer, bearerMembers: bearerMembers.code, page: page.code, afterPage, pressBearer, pressPage, bearerBound };
};
console.log('— ⑦ the hub\'s own laws, by the store and by requests (r3886 (B) (C) (D) (F))');
{
  const b = lawB(AccountManager);
  ok(b.refused && b.refused.code === 'providers_unread' && /could not be read \(EIO\)/.test(b.refused.message) && eqA(b.afterTry, ['pv-x', 'pv-y']) && b.same === 'ok' && b.mem === 'ok' && eqA(b.list, ['pv-x', 'pv-y']),
    '⑦ (r3886 (B)) while the provider store cannot be read, a CHANGE of the list is refused BY NAME with the store\'s own words — nothing shortened; the same list and a members-only save pass', b);
  const c = lawC(AccountManager);
  ok(eqA(c.row, [{ id: 'pv-x', label: 'X' }, { id: 'pv-y', label: 'pv-y', known: false }]) && c.kept === 'ok' && /no such provider on this hub: pv-w/.test(c.fresh || '') && eqA(c.list, ['pv-x', 'pv-y', 'pv-z']),
    '⑦ (r3886 (C)) the pool\'s row carries its SAVED list (a provider the store does not know now marked known:false); a save that keeps it beside a new one is taken, a NEW unknown id refused by name', c);
  const d = await lawD(AUR);
  ok(d.bearerSwitch.code === 403 && d.bearerSwitch.body && d.bearerSwitch.body.code === 'human_only' && d.afterBearer === 'never' && d.bearerMembers === 200 && d.page === 200 && d.afterPage === 'allow'
    && d.pressBearer.code === 403 && d.pressBearer.body && d.pressBearer.body.code === 'human_only' && d.pressPage.code === 200 && d.pressPage.body && d.pressPage.body.queued === 1,
    '⑦ (r3886 (D)) BY REQUESTS through the real routes: a PATCH carrying the switch with a bearer is refused (human_only) and changes nothing; a members-only PATCH with it is judged as before; the page\'s own PATCH sets it; the press with a bearer is refused, the page\'s press queues', d);
  ok(d.bearerBound.code === 403 && d.bearerBound.body && d.bearerBound.body.code === 'human_only',
    '⑦ (B-4373 step 2) a PATCH carrying the bound pool\'s move setting with a bearer is refused by the same verdict (human_only)', d.bearerBound);
  // (F) TWO PAGES: a change saved on one page rides the push every open page redraws from
  const pushes = [], dir = scratchDir('pool-fallback-page-two'), am = new AccountManager({ dataDir: dir, onChange: (l) => pushes.push(l) });
  const A = am.createSubscription({ name: 'Two' }).id; login(am, A);
  const P = am.createPool({ name: 'Two pool', members: [A] }).id;
  am.setFallbackStatusLookup((id) => (id === P ? [{ provider: 'pv-demo-router', label: 'Router', running: 2, canReturn: 2, waiting: 0 }] : []));
  pushes.length = 0; am.updatePool(P, { crossProvider: 'allow' });
  const pushed = pushes.length ? (pushes[pushes.length - 1].accounts || []).find((r) => r.id === P) : null;
  const drawn = pushed ? MA.fallbackRowHtml(pushed, T, ESC) : '';
  const APP = read('src/lib/app.js'), SRV = read('server.js');
  ok(pushed && pushed.crossProvider === 'allow' && /2 conversations run on Router/.test(drawn) && /Move them back/.test(drawn)
    && APP.includes("if (msg.type === 'accounts-updated' && Array.isArray(msg.accounts)) {") && APP.includes('try { this._agentsRefreshHook?.({ byItself: true }); } catch {}') && SRV.includes("const json = JSON.stringify({ type: 'accounts-updated', ...list });"),
    '⑦ (r3886 (F)) TWO PAGES: a change saved on one page is in the push the hub sends every page (accounts-updated, the whole list), and the other page\'s row draws it from that push with no reload (the app redraws an open roster on that frame)', { pushes: pushes.length, cross: pushed && pushed.crossProvider });
}

const lawE = (AM) => {
  const w = hubWorld(AM);
  w.am.updatePool(w.P, { fallbackProviders: ['pv-x'] });   // ANOTHER page removes pv-y (no opening value: judged as before)
  let list = null; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x', 'pv-y', 'pv-z'], fallbackProvidersOpened: ['pv-x', 'pv-y'] }); } catch (e) { list = { code: e.code, message: e.message }; }
  const listAfter = [...(w.am.get(w.P).fallbackProviders || [])];
  w.am.updatePool(w.P, { crossProvider: 'allow' });   // ANOTHER page turns «Move without asking» on
  let sw = null; try { w.am.updatePool(w.P, { crossProvider: 'never', crossProviderOpened: 'never' }); } catch (e) { sw = { code: e.code, message: e.message }; }
  const swAfter = w.am.get(w.P).crossProvider || 'never';
  let fresh = 'ok'; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x', 'pv-z'], fallbackProvidersOpened: ['pv-x'], crossProvider: 'never', crossProviderOpened: 'allow' }); } catch (e) { fresh = e.message; }
  return { list, listAfter, sw, swAfter, fresh, end: { list: w.am.get(w.P).fallbackProviders, cross: w.am.get(w.P).crossProvider || 'never' } };
};
const lawLock = (AM) => {
  const w = hubWorld(AM); w.st.clean = false; w.st.damaged = { copy: 'providers.json.corrupt-demo', at: 1 };
  const lockD = (({ providersUnread, providersDamaged }) => ({ providersUnread, providersDamaged }))(w.am.list());
  let refD = null; try { w.am.updatePool(w.P, { fallbackProviders: ['pv-x'] }); } catch (e) { refD = { code: e.code, message: e.message }; }
  w.st.damaged = null; w.st.unread = 'providers.json in VibeSpace\'s data folder could not be read (EIO).';
  const lockH = (({ providersUnread, providersDamaged }) => ({ providersUnread, providersDamaged }))(w.am.list());
  w.st.clean = true; w.st.unread = null;
  const lockC = (({ providersUnread, providersDamaged }) => ({ providersUnread, providersDamaged }))(w.am.list());
  w.recs['pv-y'] = MP.normalizeProvider({ id: 'pv-y', kind: 'self-hosted', wire: 'openai-responses', baseUrl: 'https://lab.invalid/v1', label: 'Lab' });   // still held, speaks Responses: Codex only
  const row = (w.am.list().accounts.find((r) => r.id === w.P) || {}).fallbackProviders;
  return { lockD, refD, lockH, lockC, row };
};
console.log('— ⑧ the follow\'s laws on the hub: a stale dialog\'s edit refused by name; ONE fact for the lock (r3908)');
{
  const e = lawE(AccountManager);
  ok(e.list && e.list.code === 'pool_changed_elsewhere' && /changed on another page/.test(e.list.message) && eqA(e.listAfter, ['pv-x']),
    '⑧ (r3908 (1)) THE LIST: a dialog opened on [X, Y]; another page removed Y; the stale dialog ticks Z and saves [X, Y, Z] — refused BY NAME (changed on another page), Y never back on the spend list', e);
  ok(e.sw && e.sw.code === 'pool_changed_elsewhere' && e.swAfter === 'allow' && e.fresh === 'ok' && eqA(e.end.list, ['pv-x', 'pv-z']) && e.end.cross === 'never',
    '⑧ (r3908 (1)) THE SWITCH: a dialog opened on «Ask me first»; another page set «Move without asking»; the stale dialog\'s touched switch is refused by name and the other page\'s value stays — a dialog opened on what is stored now saves', e);
  const l = lawLock(AccountManager);
  ok(l.lockD.providersDamaged && l.lockD.providersDamaged.copy === 'providers.json.corrupt-demo' && !l.lockD.providersUnread && l.refD && l.refD.code === 'providers_damaged' && /providers\.json\.corrupt-demo/.test(l.refD.message) && /restarts/.test(l.refD.message)
    && /could not be read \(EIO\)/.test(l.lockH.providersUnread || '') && !l.lockH.providersDamaged && l.lockC.providersUnread === null && !l.lockC.providersDamaged,
    '⑧ (r3908 (2)) ONE FACT: after a torn lift the list carries providersDamaged (the copy) and the hub\'s refusal names that copy and the restart; while held, providersUnread (the store\'s words); reading, neither — the page\'s lock and the hub\'s refusal read the same flag', l);
  ok(eqA(l.row, [{ id: 'pv-x', label: 'X' }, { id: 'pv-y', label: 'Lab', fits: false }]), '⑧ (r3908 small) a listed provider the store still holds that no longer serves Claude rides the row by its label, marked fits:false — not as removed', l.row);
}

// ⑫ (row B-6f71) TWO PAGES, ONE POOL: who is in it and in which order it uses them — who pays. A page reads the pool, ANOTHER page changes it, the
// first one saves: through the real body builder, the real «Exclude from pool» press, the real route and the real store
let worlds12 = 0;   // a folder of its own for each world: one name is one folder, and a world would find the accounts and pools of those before it
const door12 = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'pool-page-door' });   // one file door for all of them: a store given none starts a worker thread of its own
const membersWorld = async (MOD, AM, { members = 'ABC', order = '' } = {}) => {
  const am = new AM({ dataDir: scratchDir('pool-fallback-page-members-' + (++worlds12)), safeFs: door12 }), id = {}, asked = [];
  const sign = (n) => { id[n] = am.createSubscription({ name: n }).id; login(am, id[n]); return id[n]; };
  for (const n of 'ABCD') sign(n);
  for (const n of 'ABCD') am.displayRefresh(id[n]);   // B-360d: the sign-in files are this suite's own writes; a page's rows say what was read of them
  await am.displaySettled();
  const ids = (s) => [...s].map((n) => id[n]), nameOf = (x) => Object.keys(id).find((n) => id[n] === x) || String(x);
  const P = am.createPool({ name: 'Team', members: members === 'all' ? null : ids(members) }).id;
  if (order) am.updatePool(P, { priority: ids(order) });
  const { call } = mount(MOD, am, { memberRemoved: (_p, gone) => { asked.push('removed ' + gone.map(nameOf).join('')); return { removed: gone, moved: [], restarted: [], stayed: [] }; }, maybePoolAutoSwitchForPool: () => { asked.push('pass'); } });
  const patch = (body) => call('PATCH /api/accounts/pool/:id', { id: P }, JSON.parse(JSON.stringify(body)), PAGE);   // what JSON does not carry never arrives
  const stands = () => { const a = am.get(P), p = Array.isArray(a.priority) ? a.priority : []; return `${a.members && a.members.length ? a.members.map(nameOf).join('') : 'all'} · ${p.map(nameOf).join('') || 'automatic'} · ${a.billedLastResort === 'never' ? 'never' : 'allow'} · on ${nameOf(am.poolCurrent(P))}`; };
  return { am, id, ids, nameOf, P, asked, patch, sign, stands, rows: () => am.list().accounts };
};
/** a page: the dialog opened on what the hub says NOW; `save(hand)` = the person's hand on it (members: letters or 'all', order: letters, billing), sent as the dialog sends it */
const poolPage = (X, w) => {
  const rows = w.rows(), row = rows.find((r) => r.id === w.P), subs = rows.filter((r) => r.type === 'subscription' && !r.pooled).map((r) => r.id);
  const all0 = !(Array.isArray(row.members) && row.members.length), ids0 = all0 ? subs : row.members.slice(), order0 = row.priority.slice(), billing0 = row.billedLastResort;
  const save = (hand) => {
    const all = 'members' in hand ? hand.members === 'all' : all0, ids = 'members' in hand && !all ? w.ids(hand.members) : ids0, order = 'order' in hand ? w.ids(hand.order) : order0;
    return w.patch(X.poolSaveBody({ members: all ? null : ids, priority: order.filter((x) => all || ids.includes(x)), cross: 'never', cross0: 'never', fb: [], fb0: [], billing: hand.billing || billing0, billing0, billingTouched: 'billing' in hand,
      membersRead: { all: all0, ids: ids0 }, priorityRead: order0, membersTouched: 'members' in hand || 'order' in hand }));
  };
  /** the member's own ⋯ › «Exclude from pool», pressed on the rows this page holds */
  const exclude = async (n) => {
    class App { } X.installManageAgents(App, {});
    const said = [], node = (tag) => ({ ...el(tag), dataset: {}, classList: { add() { }, remove() { }, contains: () => false }, setAttribute() { }, addEventListener() { }, remove() { } });
    const was = { fetch: globalThis.fetch, createElement: document.createElement, byId: document.getElementById }, stack = { ...node('div'), appendChild(t) { said.push(t.children.map((c) => c.textContent).join(' ')); return t; } };
    let answer = null;
    document.createElement = node; document.getElementById = (i) => (i === 'global-toasts' ? stack : null);
    globalThis.fetch = async (_u, o) => { answer = await w.patch(JSON.parse(o.body)); return { ok: answer.code < 400, status: answer.code, json: async () => answer.body }; };
    try { await new App()._excludeFromPoolItems(rows.find((r) => r.id === w.id[n]), rows, () => { })[0].action(); }
    finally { globalThis.fetch = was.fetch; document.createElement = was.createElement; document.getElementById = was.byId; }
    return { code: answer && answer.code, body: answer && answer.body, said };
  };
  return { save, exclude };
};
const legs12 = async (X, MOD, AM, only = null) => {
  const out = {}, refusedOf = (r) => [r.code, r.body && r.body.code, r.body && r.body.field].filter(Boolean).join(' ');
  /** page 1 opens, page 2 does `other`, page 1 saves `hand` → what stood before that save, what it answered, what stands, and what the engine was asked to do */
  /** the same save sent TWICE (the button pressed twice; or the first one's answer was lost and the person pressed again) → the second's answer, how the first was answered, how often the store wrote for it */
  const twice = async (w, press) => { const first = await press(), save = w.am._save.bind(w.am); let wrote = 0; w.am._save = (...x) => { wrote++; return save(...x); }; w.asked.length = 0; return { ...await press(), first: first.code, wrote }; };
  const run = async (name, start, other, hand) => {
    if (only && !only.includes(name)) return;
    const w = await membersWorld(MOD, AM, start), one = poolPage(X, w); await other(w, poolPage(X, w)); const before = w.stands(); w.asked.length = 0;
    const r = typeof hand === 'function' ? await hand(w, one) : await one.save(hand);
    out[name] = { before, answer: refusedOf(r), stands: w.stands(), asked: w.asked.join(', '), ...(r.said ? { said: r.said } : {}), ...('wrote' in r ? { first: r.first, wrote: r.wrote } : {}), error: (r.body && r.body.error) || undefined };
    w.am.close();
  };
  const nobody = async () => { };
  await run('same', {}, nobody, { members: 'AC', order: 'CA' });   // nothing moved: the save is taken as ever
  await run('takenOut', {}, (w, two) => two.save({ members: 'AC' }), { billing: 'never' });
  await run('putIn', {}, async (w) => { w.am.updatePool(w.P, { members: w.ids('ABCD') }); }, { billing: 'never' });   // straight into the store: it is in, whatever the page under test sends
  await run('reordered', { order: 'ABC' }, (w, two) => two.save({ order: 'CAB' }), { billing: 'never' });
  await run('allNarrowed', { members: 'all' }, (w, two) => two.save({ members: 'AC' }), { billing: 'never' });
  await run('handAdds', {}, (w, two) => two.save({ members: 'AC' }), { members: 'ABCD' });
  await run('handTakes', {}, (w, two) => two.save({ members: 'ABCD' }), { members: 'AB' });
  await run('handOrders', { order: 'ABC' }, (w, two) => two.save({ order: 'CAB' }), { order: 'BAC' });
  await run('handAll', { members: 'all' }, async (w) => { w.sign('E'); }, { members: 'ABCD' });   // an account added elsewhere is in a pool of all: this page never showed it
  await run('exclude', {}, (w, two) => two.save({ members: 'AC' }), (w, one) => one.exclude('C'));
  await run('excludeAll', { members: 'all' }, nobody, (w, one) => one.exclude('C'));
  await run('goneAlready', {}, (w, two) => two.save({ members: 'AC' }), (w) => w.patch({ withoutMember: w.id.B }));
  await run('goneFromAll', { members: 'all' }, async (w) => { w.am.remove(w.id.D); }, (w, one) => one.exclude('D'));   // the account itself was removed on the other page
  await run('last', { members: 'A' }, nobody, (w) => w.patch({ withoutMember: w.id.A }));
  // an id on the record that is no account of the pool (a save an older hub took) keeps nobody in it; one that is not signed in takes no conversation over
  const older = async (w) => { w.am.get(w.P).members = [w.id.A, 'pv-old-1']; };
  await run('provLeft', { members: 'A' }, older, (w) => w.patch({ withoutMember: w.id.A }));
  await run('provOnly', { members: 'A' }, older, (w) => w.patch({ members: ['pv-old-1'] }));
  await run('noList', {}, nobody, (w) => w.patch({ members: w.id.A, membersOpened: { all: false, ids: w.ids('ABC') } }));   // a script's slip: one id, no list
  await run('noOne', {}, nobody, (w) => w.patch({ members: [], membersOpened: { all: false, ids: w.ids('ABC') } }));   // …and a list of nobody
  await run('noOneSaid', {}, nobody, (w) => w.patch({ members: [] }));
  await run('madeAll', {}, async (w) => { w.am.updatePool(w.P, { members: null }); }, (w, one) => one.exclude('C'));   // the page still shows a list of three
  await run('noneOn', { members: 'A' }, async (w) => { w.id.E = w.am.createSubscription({ name: 'E' }).id; w.am.updatePool(w.P, { members: w.ids('AE') }); }, (w) => w.patch({ withoutMember: w.id.A }));
  await run('notRead', { members: 'A' }, async (w) => {   // E's folder was not read yet
    w.id.E = w.am.createSubscription({ name: 'E' }).id; w.am.updatePool(w.P, { members: w.ids('AE') });
    const list = w.am.list.bind(w.am); w.am.list = (...a) => { const l = list(...a); return { ...l, accounts: l.accounts.map((x) => (x.id === w.id.E ? { ...x, loggedIn: null, facts: { state: 'unread' } } : x)) }; };
  }, (w) => w.patch({ withoutMember: w.id.A }));
  await run('switchAlone', {}, nobody, (w) => w.patch({ crossProvider: 'allow', crossProviderOpened: 'never' }));
  await run('pressedTwice', {}, nobody, (w, one) => twice(w, () => one.save({ members: 'AC', order: 'CA', billing: 'never' })));
  await run('allTwice', {}, nobody, (w, one) => twice(w, () => one.save({ members: 'all' })));
  await run('switchTwice', {}, nobody, (w) => twice(w, () => w.patch({ crossProvider: 'allow', crossProviderOpened: 'never' })));
  await run('boundTwice', {}, async (w) => { w.am.memberBoundPool = () => true; }, (w) => twice(w, () => w.patch({ boundMove: 'allow', boundMoveOpened: 'ask' })));   // a pool that starts each conversation on one of its accounts
  await run('bothPages', { order: 'ABC' }, (w, two) => two.save({ members: 'AC' }), { members: 'AC' });   // the same change made on the other page
  await run('again', {}, (w, two) => two.save({ members: 'AC' }), async (w, one) => { const first = await one.save({ members: 'ABCD' }); return first.code === 409 ? poolPage(X, w).save({ members: 'ABCD' }) : { code: 0 }; });
  // a body that says nothing of what it read (a page older than the update, a script)
  await run('bareGives', {}, (w, two) => two.save({ members: 'AC' }), (w) => w.patch({ members: w.ids('ABC'), priority: [] }));
  await run('bareAll', {}, (w, two) => two.save({ members: 'AC' }), (w) => w.patch({ members: null }));
  await run('bareTakes', {}, (w, two) => two.save({ members: 'AC' }), (w) => w.patch({ members: w.ids('A') }));
  return out;
};
/** the dialog after a refusal, by its own functions: `was` = the pool as that dialog read it, `hand` = its state when Save was pressed, `now` = the pool read anew; `ids` / `keys` = the
 *  accounts and the keys there are now, `not` = the fields whose controls nobody touched, `before` = the hand that dialog was opened with → what the dialog shows then, and what it says is saved now */
const kept12 = (X) => {
  const asRead = (l, more = {}) => ({ all: false, checked: [...l], picked: [...l], mode: 'automatic', order: [], cross: 'never', billing: 'allow', boundMove: 'ask', fb: [], ...more }), ranked = (l, o) => asRead(l, { mode: 'priority', order: [...o] });
  const again = (was, hand, now, { ids = 'ABCDE', keys = ['x', 'y', 'z'], not = [], before = null } = {}) => {
    const touched = Object.fromEntries(['members', 'order', 'cross', 'fb', 'billing', 'boundMove'].map((f) => [f, !not.includes(f)]));
    const h = X.poolHandOf(hand, touched, was, before), st = X.keepPoolHand(JSON.parse(JSON.stringify(now)), h, { ids: [...ids], keys });
    return { hand: Object.keys(h.set).join(), ticks: st.checked.join(''), mode: st.mode, order: st.order.join(''), all: st.all, picked: st.picked.join(''), fb: st.fb.join(''), cross: st.cross, billing: st.billing,
      words: X.poolSavedNow({ now, st, hand: h, nameOf: (x) => ('ABCDE'.includes(x) ? 'Team ' + x : undefined), keyName: (x) => 'Key ' + x, allWords: 'All subscriptions' }, T) };
  };
  const byTick = { not: ['order'] };   // a tick changes the order's text too; nobody touched the placement or a row's place
  return {
    ticked: again(asRead('ABC'), asRead('ABCD', { billing: 'never' }), asRead('AC', { cross: 'allow' })),   // D ticked, «Wait for a reset» picked; B is out on the other page, the switch moved
    unticked: again(asRead('ABC'), asRead('AB'), asRead('ABCD')),   // C unticked; D was put in on the other page
    gone: again(asRead('ABC'), asRead('ABCD'), asRead('AC'), { ids: 'ABC' }),   // D ticked, and D's account was removed
    moved: again(ranked('ABC', 'ABC'), ranked('ABC', 'CAB'), ranked('AC', 'AC')),   // a row moved, nobody ticked
    unmoved: again(ranked('ABC', 'ABC'), ranked('ACB', 'ACB'), ranked('AC', 'AC'), byTick),   // B unticked and ticked again
    all: again(asRead('ABC'), { ...asRead('ABCDE', { all: true }), picked: [...'ABC'] }, asRead('AC')),   // «All» ticked
    toAuto: again(ranked('ABC', 'ABC'), ranked('ABCD', 'ABCD'), asRead('ABC'), byTick),   // D ticked here, the other page chose Automatic
    turned: again(ranked('ABC', 'ABC'), ranked('AB', 'AB'), ranked('ABC', 'CBA'), byTick),   // C unticked here, the other page turned the order round
    toManual: again(asRead('ABC'), asRead('ABCD'), ranked('ABC', 'CAB'), byTick),   // D ticked here, the other page chose an order
    joined: again(ranked('ABC', 'ABC'), ranked('ABC', 'CAB'), ranked('ABCE', 'EABC')),   // a row moved here, E put in first on the other page
    key: again(asRead('A', { fb: ['x', 'y'] }), asRead('A', { fb: ['x', 'y', 'z'] }), asRead('A', { fb: ['x'] }), { keys: ['x', 'z'] }),   // z ticked; the key y was removed
    keyOff: again(asRead('A', { fb: ['x', 'y'] }), asRead('A', { fb: ['x', 'y', 'z'] }), asRead('A', { fb: ['x'] })),   // z ticked; y was only taken off the list
    keyOrder: again(asRead('A', { fb: ['x', 'y'] }), asRead('A', { fb: ['y', 'x'] }), asRead('A', { fb: ['x', 'y', 'z'] })),   // x unticked and ticked again: used after y; z was put on the list elsewhere
    chosen: again(asRead('ABC'), ranked('ABC', 'ABC'), asRead('ABCE')),   // «Manual priority» chosen here, E put in on the other page
    toAll: again(ranked('AB', 'AB'), ranked('ABD', 'ABD'), { ...ranked('ABCDE', 'AB'), all: true }, byTick),   // D ticked here, «All» on the other page
    outOfAll: again(asRead('ABC'), asRead('AB'), asRead('ABCDE', { all: true })),   // C unticked here, «All» on the other page
    allOff: again(asRead('ABCD', { all: true }), asRead('AB'), asRead('ABCDE', { all: true })),   // «All» unticked, C and D too; E was added since
    fixed: again(asRead('ABC', { all: true }), asRead('ABC'), asRead('ABCDE', { all: true })),   // «All» unticked alone: the accounts of today, no later one
    twice: again(asRead('AC'), asRead('AC'), asRead('ABC'), { before: { set: { all: false, checked: ['A', 'C'] }, was: { all: false, checked: ['A', 'B', 'C'] } } }),   // refused before with B unticked; the pool stood alike then, and holds B now
    second: again(asRead('A'), asRead('AC'), asRead('ABD'), { before: { set: { all: false, checked: ['A', 'B', 'C'] }, was: { all: false, checked: ['A', 'B'] } } }),   // refused before with C ticked, B taken out by the other page; now that page has put B in again, and D
    tookBack: again(asRead('AB'), asRead('AB'), asRead('ABC'), { before: { set: { all: false, checked: ['A', 'B', 'C'] }, was: { all: false, checked: ['A', 'B'] } } }),   // refused before with C ticked; unticked again, and the other page put C in since
    back: again(asRead('AC'), asRead('AC', { billing: 'allow' }), asRead('AC', { billing: 'never' }), { before: { set: { billing: 'never' }, was: { billing: 'allow' } } }),   // refused before with «Wait for a reset»; the person took it back, and the other page chose it since
    alike: again(asRead('ABC'), asRead('AC'), asRead('AC')),   // the same change was made on the other page
    stray: again(asRead(['A', 'B', 'old-1']), asRead(['A', 'old-1']), asRead(['A', 'old-1'])),   // a removed account's id on the record
    line: X.poolSavedNowHtml({ what: 'Team A, <b>', puts: 'Team B', takes: '' }, T, ESC), noLine: X.poolSavedNowHtml(undefined, T, ESC),
    toast: X.poolMovedWords('members', T), other: X.poolMovedWords(undefined, T), unread: X.poolMovedWords('members', T, false), closed: X.poolMovedWords('members', T, null),
  };
};
/** the same save of the keys sent twice to the store */
const keysTwice = (AM) => { const w = hubWorld(AM), body = { fallbackProviders: ['pv-x', 'pv-z'], fallbackProvidersOpened: ['pv-x', 'pv-y'] }; try { w.am.updatePool(w.P, body); w.am.updatePool(w.P, body); return 'taken ' + w.am.get(w.P).fallbackProviders.join(); } catch (e) { return e.code || e.message; } };
/** the dialog's Save pressed twice before the first answer came, and once after it → what was sent, what each press was answered, and when its button was dead */
const press12 = async (X) => {
  const out = [], dead = [], save = X.oneSave(() => new Promise((r) => { out.push(r); }), (on) => dead.push(on)), two = [save(), save()], sentByTwo = out.length;
  for (const r of out) r('one'); const got = await Promise.all(two), next = save(); out[out.length - 1]('two');
  return { sentByTwo, got: got.join(), next: await next, sent: out.length, dead: dead.join() };
};
/** the dialog's controls that change who is in the pool (`members`) or its placement and order (`order`), and which of them do not say so (text) */
const handlers12 = (src) => {
  const i = src.indexOf('    const wire = (rows) => {'), j = src.indexOf('    const send = async () => {', i), who = (x) => (/\bst\.(all|checked) = /.test(x) ? 'members' : 'order');
  const own = src.slice(i, j).split(/(?=\.onchange = |action: \(\) => \{|addEventListener\('drop')/).filter((x) => /\bst\.(all|checked|mode|order) = /.test(x));
  return { of: own.map(who).join(), silent: own.filter((x) => !x.includes(who(x) + 'Touched = true;')).length };
};
/** who hands the store's updatePool a list of members: `files` = [[name, text]] */
const listGivers = (files) => files.flatMap(([f, src]) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).flatMap((l) => [...l.matchAll(/\.updatePool\(([^\n]*)/g)].map((m) => ({ f, members: /\bmembers\b/.test(m[1]) }))));
console.log('— ⑫ two pages, one pool: the members and their order (B-6f71)');
{
  const m = await legs12(MA, AUR, AccountManager), MOVED = '409 pool_changed_elsewhere members';
  ok(m.same.answer === '200' && m.same.stands === 'AC · CA · allow · on A', '⑫ nothing moved since: the save is taken, members and order', m.same);
  ok(m.takenOut.answer === '200' && m.takenOut.stands === 'AC · automatic · never · on A', '⑫ B taken out on another page, this one changes the billed row alone: that is saved, and B is NOT back in the pool', m.takenOut);
  ok(m.putIn.answer === '200' && m.putIn.stands === 'ABCD · automatic · never · on A', '⑫ D put in on another page, this one changes the billed row alone: D stays', m.putIn);
  ok(m.reordered.answer === '200' && m.reordered.stands === 'ABC · CAB · never · on A', '⑫ the order changed on another page, this one changes the billed row alone: the new order stays', m.reordered);
  ok(m.allNarrowed.answer === '200' && m.allNarrowed.stands === 'AC · automatic · never · on A', '⑫ a pool of all accounts narrowed on another page, this one changes the billed row alone: it is not a pool of all again', m.allNarrowed);
  for (const [k, stands, words] of [['handAdds', 'AC · automatic · allow · on A', 'B taken out elsewhere, D ticked here'], ['handTakes', 'ABCD · automatic · allow · on A', 'D put in elsewhere, C unticked here'],
    ['handOrders', 'ABC · CAB · allow · on A', 'the order changed on both'], ['handAll', 'all · automatic · allow · on A', 'an account added elsewhere to a pool of all, a list picked here']]) {
    ok(m[k].answer === MOVED && m[k].stands === stands && m[k].before === stands && m[k].asked === '', `⑫ ${words}: refused by name, nothing written, nobody moved`, m[k]);
  }
  ok(m.exclude.answer === '200' && m.exclude.stands === 'A · automatic · allow · on A', '⑫ «Exclude from pool» on C pressed on a page that still shows B in it: C goes, B is not back', m.exclude);
  ok(m.bareGives.answer.startsWith('409 ') && m.bareGives.stands === m.bareGives.before && m.bareGives.asked === '' && m.bareAll.answer.startsWith('409 ') && m.bareAll.stands === m.bareAll.before, '⑫ a body that does not say what it read puts nobody in, by a list or by «all»: refused by name, nothing written', { gives: m.bareGives, all: m.bareAll });
  ok(m.bareTakes.answer === '200' && m.bareTakes.stands === 'A · automatic · allow · on A', '⑫ …and it may take a member out', m.bareTakes);
  ok(m.excludeAll.answer === '200' && m.excludeAll.stands === 'ABD · automatic · allow · on A' && m.goneAlready.answer === '200' && m.goneAlready.stands === 'AC · automatic · allow · on A' && m.goneAlready.asked === '' && m.goneFromAll.answer === '200' && m.goneFromAll.stands === 'all · automatic · allow · on A', '⑫ the one-name press on a pool of all names the others; on a member that is out already it writes no list and moves nobody: a pool of all stays one', { all: m.excludeAll, gone: m.goneAlready, goneFromAll: m.goneFromAll });
  ok(m.last.answer === '409 last_member' && m.last.stands === 'A · automatic · allow · on A', '⑫ …and never the last one (an empty list is «all» in the store): refused by name', m.last);
  ok(m.provLeft.answer === '409 last_member' && m.provLeft.stands === m.provLeft.before && m.provLeft.asked === '' && m.provOnly.answer === '400' && m.provOnly.stands === m.provOnly.before && /never a pool member/.test(m.provOnly.error), '⑫ …an id on the record that is no account keeps nobody in the pool: the last account stays, and a list of nothing but such ids is refused (dropped, it would be «all»)', { left: m.provLeft, only: m.provOnly });
  ok(m.noneOn.answer === '409 none_signed_in' && m.noneOn.stands === 'AE · automatic · allow · on A' && m.noneOn.asked === '', '⑫ …nor is a member taken out that leaves nobody signed in (the pool would go on with the one taken out): refused by name', m.noneOn);
  ok(m.notRead.answer === '200' && m.notRead.stands.startsWith('E ·'), '⑫ …while one whose sign-in was not read yet is no «not signed in», as in the dialog', m.notRead);
  ok(m.noList.answer === '400' && m.noList.stands === m.noList.before && m.noList.asked === '', '⑫ …and a body whose `members` is no list is refused, never taken for «all»', m.noList);
  let made = null; { const w = await membersWorld(AUR, AccountManager); const p = w.am.createPool({ name: 'Nobody', members: [] }); made = [p.current, w.am.nobodyIn(p.id), w.am.poolMembers(p.id).length]; w.am.close(); }
  ok(m.noOne.answer === '400' && m.noOne.stands === m.noOne.before && m.noOneSaid.answer === '400' && m.noOneSaid.stands === m.noOneSaid.before && /at least one account id, or null for all of them/.test(m.noOne.error) && JSON.stringify(made) === '[null,true,0]', '⑫ …nor is a list of nobody (r17233): null is the one word for «all». A pool that stands refuses it; a new one that says it is a pool that nobody is in (row B-6631), never one of all', { opened: m.noOne, unsaid: m.noOneSaid, made });
  ok(['pressedTwice', 'allTwice', 'switchTwice', 'boundTwice'].every((k) => m[k].first === 200 && m[k].answer === '200' && m[k].wrote === 0 && !/removed/.test(m[k].asked)) && m.pressedTwice.stands === 'AC · CA · never · on A' && m.allTwice.stands.startsWith('all ·') && m.bothPages.answer === '200' && m.bothPages.stands === 'AC · AC · allow · on A',
    '⑫ (r17233) Save pressed twice, or again after its answer was lost: what is asked stands already, so it is answered yes and nothing is written; the same change made on both pages is no refusal either', { pressedTwice: m.pressedTwice, allTwice: m.allTwice, switchTwice: m.switchTwice, boundTwice: m.boundTwice, bothPages: m.bothPages });
  ok(keysTwice(AccountManager) === 'taken pv-x,pv-z', '⑫ …and so are the keys', keysTwice(AccountManager));
  const p2 = await press12(MA);
  ok(eqA(p2, { sentByTwo: 1, got: 'one,one', next: 'two', sent: 2, dead: 'true,false,true,false' }), '⑫ …the page sends one save at a time: a second press gets the first one\'s answer, the button is dead meanwhile and alive after it', p2);
  ok(m.madeAll.answer === '200' && m.madeAll.stands === 'ABD · automatic · allow · on A' && /lists its members explicitly/.test(m.madeAll.said.join()) && !/explicitly/.test(m.exclude.said.join()), '⑫ the press says that the pool now lists its members by what the hub found, not by what the page had read', { all: m.madeAll, list: m.exclude });
  ok(m.switchAlone.answer === '200' && m.switchAlone.asked === 'pass', '⑫ a save of the keys\' switch alone asks the pool\'s pass at once, as when the order rode with it', m.switchAlone);
  ok(m.again.answer === '200' && m.again.stands === 'ABCD · automatic · allow · on A', '⑫ refused, read anew, saved again by the person: their list is taken as it was shown', m.again);
  const k = kept12(MA);
  ok(k.ticked.hand === 'all,checked,billing' && k.ticked.ticks === 'ACD' && k.ticked.billing === 'never' && k.ticked.cross === 'allow' && k.gone.ticks === 'AC', '⑫ after a refusal the fields the person changed keep their hand (an account removed meanwhile is not ticked), the others take what stands now', k);
  ok(k.unticked.ticks === 'ABD' && k.outOfAll.ticks === 'ABDE' && k.outOfAll.all === false && k.allOff.ticks === 'ABE' && k.allOff.all === false && k.fixed.ticks === 'ABCDE' && k.fixed.all === false && k.keyOff.fb === 'xz', '⑫ …the ticks one by one (r17227): only those this hand changed lie on what stands; whom the other page took out stands out, whom it put in stands in, an account and a key alike', { ticked: k.ticked, unticked: k.unticked, outOfAll: k.outOfAll, allOff: k.allOff, fixed: k.fixed, keyOff: k.keyOff });
  ok(k.moved.hand === 'mode,order' && k.moved.ticks === 'AC' && k.moved.order === 'CA' && k.unmoved.hand === '' && k.unmoved.ticks === 'AC' && k.all.ticks === 'ABCDE' && k.all.picked === 'AC', '⑫ …a tick the hand did not make does not come back: a row moved, or a box ticked back, keeps nobody the pool has let go, and «All» unticked brings what stands', { moved: k.moved, unmoved: k.unmoved, all: k.all });
  ok(k.toAuto.hand === 'all,checked' && k.toAuto.mode === 'automatic' && k.toAuto.order === '' && k.toAuto.ticks === 'ABCD' && k.turned.order === 'BA' && k.turned.ticks === 'AB' && k.unmoved.order === 'AC', '⑫ …a tick claims no order: the placement and the order chosen on the other page stay', { toAuto: k.toAuto, turned: k.turned, unmoved: k.unmoved });
  ok(k.toManual.order === 'CABD' && k.joined.hand === 'mode,order' && k.joined.ticks === 'ABCE' && k.joined.order === 'CABE' && k.chosen.order === 'ABCE' && k.toAll.all === true && k.toAll.order === 'AB', '⑫ …and nobody ticked is without a place in that order: whom the hand ticked, or the other page put in, stands last (a pool made one of all has the one ticked here, and ranks nobody by it)', { toManual: k.toManual, joined: k.joined, chosen: k.chosen, toAll: k.toAll });
  ok(k.twice.hand === 'all,checked' && k.twice.ticks === 'AC' && k.twice.words.members.takes === 'Team B' && k.second.ticks === 'ABDC' && eqA(k.second.words.members, { what: 'Team A, Team B, Team D', puts: 'Team C', takes: '' }), '⑫ …a second refusal lets nothing of the hand go, and takes nothing the other page did for the hand\'s', { twice: k.twice, second: k.second });
  ok(k.back.hand === '' && k.back.billing === 'never' && eqA(k.back.words, {}) && k.tookBack.hand === '' && k.tookBack.ticks === 'ABC', '⑫ …and what the person took back is not held as theirs', { back: k.back, tookBack: k.tookBack });
  ok(k.keyOrder.hand === 'fb' && k.keyOrder.fb === 'yxz', '⑫ …the keys in the hand\'s own order, which is the order they are used in (r17233); one put on the list elsewhere stands last', k.keyOrder);
  ok(k.key.hand === 'fb' && k.key.fb === 'xz', '⑫ …and a key removed meanwhile is not kept (it has no row to untick, and the hub refuses it at every save)', k.key);
  ok(eqA(k.ticked.words.members, { what: 'Team A, Team C', puts: 'Team D', takes: '' }) && eqA(k.outOfAll.words.members, { what: 'All subscriptions', puts: '', takes: 'Team C' }) && eqA(k.toAll.words, {}) && /^Go on, billed/.test(k.ticked.words.billing.what) && !('cross' in k.ticked.words) && eqA(k.moved.words, { order: { what: 'Placement: Manual priority (Team A, Team C)' } }) && eqA(k.keyOff.words.fb, { what: 'Key x', puts: 'Key z', takes: '' }),
    '⑫ …with what is saved now beside each of them, and whom the next Save puts in and takes out', k);
  ok(eqA(k.alike.words, {}) && k.alike.hand === 'all,checked' && eqA(k.stray.words, {}) && eqA(k.unmoved.words, {}) && k.noLine === '' && k.line === '<div class="usage-note pool-saved-now">Saved now: Team A, &lt;b&gt;. Save replaces it with your choice. Save puts in: Team B.</div>', '⑫ …no line where the kept hand and the pool agree, the names escaped', { alike: k.alike, stray: k.stray, line: k.line });
  ok(/^«Pool members or their order» was changed on another page — nothing was saved\./.test(k.toast) && /^«When every member is out: pay-as-you-go API keys» was changed/.test(k.other) && /could not be read again/.test(k.unread) && k.closed === '«Pool members or their order» was changed on another page — nothing was saved.', '⑫ the toast names the field that moved and says that nothing was saved (the dialog closed meanwhile: that alone)', k);
  const S12 = read('src/lib/manage-agents.js'), own = handlers12(S12);
  ok(own.of === 'order,members,members,order,order' && own.silent === 0 && S12.includes("poolHandOf(st, { members: membersTouched, order: orderTouched, cross: crossTouched, fb: fbTouched, billing: billingTouched, boundMove: boundMoveTouched }, JSON.parse(st0), hand), again)"), '⑫ each of the dialog\'s five controls says what the person touched, who is in or the order, and a refusal keeps the hand by that', own);
  const src = (await import(pathToFileURL(path.join(REPO, 'scripts/tracked-files.mjs')).href)).trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(c|m)?js$/.test(f)).map((f) => [f, read(f)]), calls = listGivers(src);
  ok(calls.length >= 4 && eqA(calls.filter((c) => c.members).map((c) => c.f), ['src/server/account-usage-routes.js']) && listGivers([['src/x.js', '  accounts.updatePool(id, { members: req.body.members });']])[0].members === true, '⑫ ONE door hands the store a page\'s list of members (the PATCH route, which asks what was read); the hub\'s own calls carry none', calls);
}

console.log('— ⑩ each row says what it is — its name, its vendor, ••••its last four (the person\'s read only) — in the order the pool uses them (r3945)');
{
  const AT = await import(path.join(REPO, 'src/lib/account-tails.js'));
  const LIST = { providerRows: [
    { id: 'pv-demo-router', name: 'Router', type: 'provider', backend: 'claude', loggedIn: true, preset: 'deepseek', kind: 'anthropic-compatible' },
    { id: 'pv-demo-deep2', name: 'DeepSeek', type: 'provider', backend: 'claude', loggedIn: true, preset: 'deepseek', kind: 'anthropic-compatible' },
    { id: 'pv-demo-lab', name: 'Home lab', type: 'provider', backend: 'claude', loggedIn: true, preset: 'other', kind: 'self-hosted' },
  ] };
  const TAILS = { 'pv-demo-router': 'e9b6', 'pv-demo-deep2': '41c2', 'pv-demo-lab': '7f30' };
  const subs = (h) => [...h.matchAll(/<span class="pool-mem-sub pool-fb-what">([^<]*)<\/span>/g)].map((m) => m[1]);
  const ids = (h) => [...h.matchAll(/<label class="pool-fb-row" data-id="([^"]+)"/g)].map((m) => m[1]);
  const bare = MA.fallbackSectionHtml({ cross: 'never', picked: [], choices: MA.fallbackChoices(LIST.providerRows, 'claude') }, T, ESC);
  const laid = AT.withTails(LIST, { accounts: {}, cliKey: null, providers: TAILS });   // the person's read (POST /api/accounts/tails) laid on the rows
  const html = MA.fallbackSectionHtml({ cross: 'never', picked: ['pv-demo-lab', 'pv-demo-router'], choices: MA.fallbackChoices(laid.providerRows, 'claude') }, T, ESC);
  ok(eqA(subs(bare), ['DeepSeek', 'DeepSeek', 'Other or self-hosted']) && !/••••/.test(bare),
    '⑩ (r3945 (1)) each row names its VENDOR under its name — the preset the person chose (two keys of DeepSeek, one self-hosted) — and, before the person\'s read, no characters of a key', subs(bare));
  ok(eqA(subs(html), ['Other or self-hosted · ••••7f30', 'DeepSeek · ••••e9b6', 'DeepSeek · ••••41c2']) && subs(html)[1] !== subs(html)[2],
    '⑩ (r3945 (1)) with the person\'s read laid on: the vendor and ••••the last four — two keys of ONE vendor told apart at a glance', subs(html));
  ok(eqA(ids(html), ['pv-demo-lab', 'pv-demo-router', 'pv-demo-deep2']) && eqA(ids(bare), ['pv-demo-router', 'pv-demo-deep2', 'pv-demo-lab']),
    '⑩ (r3945 (3)) the rows stand in the order the pool uses them: the checked ones first, in the saved list\'s order, then the others (the engine\'s order: test-pool-fallback)', { checked: ids(html), none: ids(bare) });
  const S = read('src/lib/manage-agents.js');
  ok(/When every member is out: pay-as-you-go API keys/.test(html) && /Each row is one API key you added, paid as you go: its vendor bills its use on that key&#39;s own bill|Each row is one API key you added, paid as you go: its vendor bills its use on that key's own bill/.test(html)
    && /Used only when every member is out, top first: the first key that can take the conversation then\. At most 8\./.test(html)
    && S.includes("try { list = await accountsWithTails(); } catch {") && S.includes("draw();   // (r3945 (3)) the row stands where the pool will use it"),
    '⑩ (r3945 (2)) the section is named for what it lists — METERED keys, each billed by its vendor on its own bill, used only when every member is out, top first; the dialog reads the rows with the person\'s tails (the roster\'s own read) and redraws a checked row into its place');
  // B-ba7d: THE LIST AND ITS PUSH CARRY NO TAIL — a real store of three keys (two of one vendor, one self-hosted), the pool listing all three
  const tailsLaw = (MPX) => {
    const dir = scratchDir('pool-fallback-page-tails'), pushes = [];
    const am = new AccountManager({ dataDir: dir, onChange: (l) => pushes.push(l) });
    const rec = (id, o, tail) => ({ ...MP.normalizeProvider({ id, ...o }), tail });
    const recs = { 'pv-t1': rec('pv-t1', { preset: 'deepseek', kind: 'anthropic-compatible', label: 'Router' }, 'Qz7w'), 'pv-t2': rec('pv-t2', { preset: 'deepseek', kind: 'anthropic-compatible', label: 'DeepSeek' }, 'Kx4p'),
      'pv-t3': rec('pv-t3', { preset: 'other', kind: 'self-hosted', wire: 'anthropic-messages', baseUrl: 'https://lab.invalid/v1', label: 'Home lab' }, 'Mv9t') };
    am.setProviderLookup((x) => recs[x && x.id] || null);
    am.setProviderRows(() => MPX.rosterRowsOf(Object.values(recs), { usable: true }));
    const A = am.createSubscription({ name: 'Tails' }).id; login(am, A);
    const P = am.createPool({ name: 'Tails pool', members: [A] }).id;
    pushes.length = 0; am.updatePool(P, { fallbackProviders: ['pv-t1', 'pv-t2', 'pv-t3'] });
    const all = JSON.stringify(am.list()) + JSON.stringify(pushes);
    return { pushes: pushes.length, rows: (am.list().providerRows || []).length, listed: ((am.get(P) || {}).fallbackProviders || []).length, tails: ['Qz7w', 'Kx4p', 'Mv9t'].filter((x) => all.includes(x)) };
  };
  const tl = tailsLaw(MP);
  ok(tl.pushes > 0 && tl.rows >= 3 && tl.listed === 3 && tl.tails.length === 0,
    '⑩ (B-ba7d) the accounts list and its push carry NO character of a key after this change — the rows\' tails come only from the person\'s own read on the page', tl);
  const MPS = read('src/model-providers.js');
  const tx = tailsLaw(M.load('src/model-providers.js', anchored(MPS, 'localOnly: true,', 'localOnly: true, tail: p.tail,', 'the list carries the tail'), 'mp-list-tail'));
  ok(tx.tails.length === 3, 'CONTROL (loaded, run): a model-providers copy whose roster rows carry the tail puts the three tails in the list and its push ⇒ the leg goes RED', tx);
}

console.log('— ⑪ the rows\' follow (r4028): the vendor through the REAL roster\'s rows; a hostile name and tail escaped on the new span');
const HOSTILE = { id: 'pv-demo-hostile', name: '<img src=x onerror=1>"q', type: 'provider', backend: 'claude', loggedIn: true, preset: 'deepseek', kind: 'anthropic-compatible', tail: '<"x>' };
const hostileOk = (h) => !/<img/.test(h) && !/<"x>/.test(h) && /&lt;img src=x onerror=1&gt;&quot;q/.test(h) && /DeepSeek · ••••&lt;&quot;x&gt;/.test(h);
{
  // (3) the vendor through the REAL roster's rows (model-providers rosterRowsOf over normalized records — the accounts list's own rows), never a hand-built list
  const rec = (id, o) => MP.normalizeProvider({ id, ...o });
  const real = MP.rosterRowsOf([rec('pv-r1', { preset: 'deepseek', kind: 'anthropic-compatible', label: 'Router' }), rec('pv-r2', { preset: 'deepseek', kind: 'anthropic-compatible', label: 'DeepSeek' }),
    rec('pv-r3', { preset: 'other', kind: 'self-hosted', wire: 'anthropic-messages', baseUrl: 'https://lab.invalid/v1', label: 'Home lab' })], { usable: true });
  const h = MA.fallbackSectionHtml({ cross: 'never', picked: [], choices: MA.fallbackChoices(real, 'claude') }, T, ESC);
  const subs = [...h.matchAll(/<span class="pool-mem-sub pool-fb-what">([^<]*)<\/span>/g)].map((m) => m[1]);
  ok(eqA(subs, ['DeepSeek', 'DeepSeek', 'Other or self-hosted']) && real.every((r) => !('tail' in r)),
    '⑪ (r4028 (3)) the vendor reaches each row through the REAL roster\'s rows (rosterRowsOf carries the preset; no tail) — two DeepSeek keys and a self-hosted one', { subs, rows: real.length });
  // (2) a HOSTILE name and tail (a tag and a quote) on the new span: escaped in the name, its aria-label and the vendor-and-tail line
  const hh = MA.fallbackSectionHtml({ cross: 'never', picked: ['pv-demo-hostile'], choices: MA.fallbackChoices([HOSTILE], 'claude') }, T, ESC);
  ok(hostileOk(hh), '⑪ (r4028 (2)) a key named «<img src=x onerror=1>"q» with the tail «<"x>» is drawn escaped — no tag and no bare quote reach the page, in its name, its label or its vendor-and-tail line', hh.slice(0, 600));
}

const PMOD = await import(path.join(REPO, 'src/lib/pool-priority-model.js'));
const strip9 = (X) => {
  const on = { on: { sid: 's1', poolId: 'pool-demo', provider: 'pv-demo-router', label: 'Router', back: { id: 'sub-a', name: 'Team Max' }, why: null } };
  const onNo = { on: { ...on.on, back: null, why: 'no-member' } };
  const can = { can: { sid: 's2', poolId: 'pool-demo', provider: 'pv-demo-router', label: 'Router', askId: 'ask-1' } };
  const onQ = { on: { ...on.on, queued: true } };   // (r4199 (6)) its move back already queued
  const a = X.fallbackStripOf(on, T), b = X.fallbackStripOf(onNo, T), c = X.fallbackStripOf(can, T), n = X.fallbackStripOf(null, T), q = X.fallbackStripOf(onQ, T);
  return { a, b, c, n, q,
    queued: !!q && !q.press && !q.request && /Runs on Router — billed there, on Router's own bill · on its way back to Team Max/.test(q.words),
    back: !!a && /Runs on Router — billed there, on Router's own bill/.test(a.words) && a.press === 'Move back to Team Max' && a.request && a.request.url === '/api/accounts/pool-demo/fallback/move-back' && eqA(a.request.body, { sids: ['s1'] }),
    none: !!b && !b.press && !b.request && /no member can take it back yet/.test(b.words) && n === null,
    to: !!c && c.press === "Move to Router — billed there, on Router's own bill" && c.request && c.request.url === '/api/accounts/pool-cross/asks/ask-1' && eqA(c.request.body, { answer: 'once', sid: 's2' }) };
};
console.log('— ⑨ the conversation\'s own press in its status strip (r3918)');
{
  const z = strip9(PMOD);
  ok(z.back && z.to, '⑨ (r3918 (b)) the strip\'s words say where it runs and the BILL; «Move back to {member}» names THIS conversation; «Move to {provider} — billed there, on {provider}\'s own bill» is the ask\'s Allow once for THIS conversation', z);
  ok(z.none, '⑨ (r3918 (c) (d)) with no member able to take it back the strip says why and draws NO press; with no fact, nothing', z.b);
  ok(z.queued, '⑨ (r4199 (6)) a conversation whose move back is already queued: the strip says where it runs, the bill and «on its way back to Team Max» — and offers NO second press', z.q);
  const BAR4 = read('src/lib/chat-status-bar.js'), CSS4 = read('public/chat.css');
  ok(BAR4.includes("[{ text: where ? t('This conversation is already on its way to {provider}', { provider: where }) : t('This conversation is already on its way — it says in its own line where it went'), type: 'info' }]") && BAR4.includes("const where = r.toLabel || r.to, said = fs.request.kind === 'to' || Number(r.already) > 0") && BAR4.includes("? (Number(r.already) > 0")
    && read('src/lib/user-todos-actions.js').includes("under = al ? t('Already on the way: {n} — each conversation says in its own line where it went', { n: al }) : '', none = notMadeWords(r, t);")   // (主开发 r16801, r16849) the For-you item's Allow once: those on their way already, and those not made at that instant, apart
    && read('src/lib/user-todos-actions.js').includes(": none && r.state === 'always' ? t('This pool now moves a conversation to its fallback by itself') : r.state === 'always' ? t(")   // …and «always» never says «none waits» of those
    && read('src/lib/user-todos-actions.js').includes(": under || none || t('Nothing moved — no conversation waits any more')") && BAR4.includes("const none = notMadeWords(r, t); if (none) { showToast(none, { type: 'info', duration: 8000 }); return; }")
    && BAR4.includes("if (!one) { const iFb = ordered.findIndex((c) => c.key === 'fallback'); if (iFb >= 0) { const [fb] = ordered.splice(iFb, 1); ordered.unshift(fb, mark('row-break-fallback', 'chat-status-rowbreak')); } }")
    && CSS4.includes('.chat-status-bar.chat-status-two-rows > .chat-status-fallback.chat-status-fallback[data-chip] { flex: 1 1 100%; }')
    && CSS4.includes('.chat-status-bar > .chat-status-fallback.chat-status-fallback[data-chip] > span.chat-status-fb-words { white-space: normal; overflow: visible; text-overflow: clip;'),
    '⑨ (r4199 (4) and the pictures\' must) a second page\'s «Move to» on a move already made says «already on its way» (never «could not move it»); on the two rows the fallback line is a ROW OF ITS OWN, its words wrapping whole, never cut (the picture script measures it on the page)');
  const BAR = read('src/lib/chat-status-bar.js'), VIEW = read('src/lib/chat-view.js'), TAB = read('src/lib/strip-table.js');
  ok(BAR.includes("<span class=\"chat-status-fb-words\">${escHtml(fs.words)}</span>${fs.press ? ` <button type=\"button\" class=\"agent-btn chat-status-fb-press\"${this._fbBusy ? ' disabled' : ''}>${escHtml(fs.press)}</button>` : ''}")
    && BAR.includes("if (e.target.closest('.chat-status-fb-press')) { e.stopPropagation(); this._fbPress(); return; }")
    && BAR.includes("} finally { this._fbBusy = false; this.render(); }") && BAR.includes(": fallbackPressToasts(r, t);")
    && VIEW.includes("this._statusBar?.setPoolFallback?.(row.poolFallback || null);") && TAB.includes("row('fallback', 'I', 'row1', 35, { exists: true }),"),
    '⑨ (r3918 (c)) the press is a BUTTON beside the words (only its own click acts — the words are never made clickable), held only while its request is in flight (released in a finally); a «Move back» reply in the pool row\'s own words; the chat view feeds it the payload\'s fact; the strip\'s table places it on row 1');
  // (e) WHO SEES THE FACT — the live payload's roads, and nothing else
  const SRV = read('server.js'), WSH = read('src/ws-handler.js');
  const tracked = (await import(pathToFileURL(path.join(REPO, 'scripts/tracked-files.mjs')).href)).trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(c|m)?js$/.test(f));
  const callers = tracked.filter((f) => read(f).split('\n').some((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && /activeSessionsPayload\(\)/.test(l)));
  const factUsers = tracked.filter((f) => read(f).split('\n').some((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && /\bfallbackFactOf\s*\(/.test(l)));   // a CALL (or its definition) on a code line — a comment naming it is no reader
  ok(SRV.includes("poolPin: poolPinFactOf(s), poolFallback: (() => { try { return fallbackFactOf(id, Date.now(), { shown: true }); } catch { return null; } })(),")
    && eqA(callers.sort(), ['server.js', 'src/ws-handler.js']) && SRV.includes("const msg = JSON.stringify({ type: 'active-sessions', sessions: activeSessionsPayload() });") && WSH.includes("ws.send(JSON.stringify({ type: 'active-sessions', sessions: activeSessionsPayload() }));")
    && SRV.includes("if (pathname === '/ws') {\n    if (!auth.requestAuthed(req)) return deny();") && read('src/auth.js').includes('return this.checkToken(Auth.cookieToken(req));')
    && eqA(factUsers.sort(), ['server.js', 'src/server/account-usage-routes.js', 'src/server/usage-pool-engine.js']),
    '⑨ (r3918 (e)) WHO SEES THE FACT: the live payload is built only for the page\'s /ws (its broadcast and its first frame — the only two callers in the tree), and /ws admits only the person\'s page (the same-origin verdict and the owner\'s cookie, never a bearer); the fact is read nowhere else but the engine and the routes\' own one-conversation checks — no agent, job or automation read carries it', { callers, factUsers });
}

console.log('— RED COPIES (each LOADED, its leg RUN on it — r3886 (E))');
{
  const S = read('src/lib/manage-agents.js');
  const loadMA = async (src, tag) => import(pathToFileURL(M.write('src/lib/manage-agents.js', src, tag)).href);
  const BILL = "t('The pool moves a conversation to one of these keys by itself — it then continues there and is BILLED THERE, on that key\\'s own bill at its vendor, not on this pool\\'s subscriptions.')";
  const WHAT = '<span class="pool-mem-sub pool-fb-what">${esc(what)}</span>';
  const noEsc = await loadMA(anchored(S, WHAT, '<span class="pool-mem-sub pool-fb-what">${what}</span>', 'the new span unescaped'), 'what-unescaped');
  ok(!hostileOk(noEsc.fallbackSectionHtml({ cross: 'never', picked: ['pv-demo-hostile'], choices: noEsc.fallbackChoices([HOSTILE], 'claude') }, T, ESC)), 'CONTROL (loaded, run): a copy whose vendor-and-tail span drops its escape puts the hostile tail on the page raw ⇒ ⑪\'s escape leg goes RED');
  const noBill = await loadMA(anchored(S, BILL, "t('The pool moves a conversation to one of these keys by itself.')", 'the bill cut'), 'no-bill');
  ok(!/BILLED THERE/.test(noBill.fallbackSectionHtml({ cross: 'allow', picked: [], choices: [] }, T, ESC)), 'CONTROL (loaded, run): a copy whose «Move without asking» says no bill draws the section WITHOUT the bill ⇒ ①\'s bill leg goes RED');
  const BACK = "${back ? ` <button class=\"agent-btn pool-fb-back\"";
  const always = await loadMA(anchored(S, BACK, BACK.replace('${back ?', '${true ?'), 'the press always offered'), 'always-press');
  ok(/Move them back/.test(always.fallbackRowHtml({ id: 'pool-demo', fallbackStatus: [{ provider: 'pv-demo-router', label: 'Router', running: 1, canReturn: 0, waiting: 26 }] }, T, ESC)), 'CONTROL (loaded, run): a copy that always offers the press draws it with nothing to bring back ⇒ ②\'s press leg goes RED');
  const SAVE = "  if (crossTouched || cross !== cross0) { body.crossProvider = cross; body.crossProviderOpened = cross0; }\n  if (fbTouched || !sameIds(fb, fb0)) { body.fallbackProviders = (Array.isArray(fb) ? fb : []).slice(); body.fallbackProvidersOpened = (Array.isArray(fb0) ? fb0 : []).slice(); }\n";
  const resend = await loadMA(anchored(S, SAVE, "  body.crossProvider = cross;\n  body.fallbackProviders = (Array.isArray(fb) ? fb : []).slice();\n", 'the save re-sends both'), 'resend');
  ok(!legs6(resend).save, 'CONTROL (loaded, run): a copy whose save re-sends the switch and the list as they opened (the release before the cure) ⇒ ⑥\'s save leg goes RED');
  const LISTED = "    out.push({ id: x.id, name: x.label || x.id, ready: false, notReady: x.notFor ? 'not-for' : x.fits === false ? 'no-fit' : 'unknown', preset: null, tail: null });   // (r3908 small) a held record that no longer serves this vendor, said as that\n";
  const dropped = await loadMA(anchored(S, LISTED, '', 'the listed provider dropped'), 'dropped');
  ok(!legs6(dropped).listed, 'CONTROL (loaded, run): a copy that lists only the roster\'s providers drops the one the store does not know ⇒ ⑥\'s list leg goes RED');
  const ALREADY = "  if (al) out.push({ text: al === 1 ? t('1 conversation is already on its way back') : t('{n} conversations are already on their way back', { n: al }), type: 'info' });\n";
  const PPM = read('src/lib/pool-priority-model.js');
  const NOBACK = "    if (!f.on.back || !f.on.back.id) return { words: words + ' · ' + t('no member can take it back yet'), press: null, request: null };\n";
  const pressAlways = await import(pathToFileURL(M.write('src/lib/pool-priority-model.js', anchored(PPM, NOBACK, '', 'a press with no member'), 'press-always')).href);
  let crashed = false; try { strip9(pressAlways); } catch { crashed = true; }
  ok(crashed || !strip9(pressAlways).none, 'CONTROL (loaded, run): a pool-model copy that offers «Move back» with no member to take it ⇒ ⑨\'s no-press leg goes RED');
  const noAlP = await import(pathToFileURL(M.write('src/lib/pool-priority-model.js', anchored(PPM, ALREADY, '', 'the already line cut'), 'no-already')).href);
  ok(!legs6({ ...MA, fallbackPressToasts: noAlP.fallbackPressToasts }).words, 'CONTROL (loaded, run): a copy whose press does not say «already on their way» says «nothing moved back» to a second press ⇒ ⑥\'s words leg goes RED');
  const noNm = await import(pathToFileURL(M.write('src/lib/pool-priority-model.js', anchored(PPM, "if (none) out.push({ text: none, type: 'info' });", '', 'the line of a press not made cut'), 'no-not-made')).href);
  ok(!legs6({ ...MA, fallbackPressToasts: noNm.fallbackPressToasts }).words, 'CONTROL (loaded, run): a copy without the line of a press the hub could not make says «no conversation can come back» of it ⇒ ⑥\'s words leg goes RED');
  const ACC = read('src/accounts.js');
  const REFUSE = "      if (idsOf(fallbackProviders) !== idsOf(a.fallbackProviders)) {";
  const noLaw = M.load('src/accounts.js', anchored(ACC, REFUSE, '      if (false) {', 'the hub\'s refusal cut'), 'no-law').AccountManager;
  const bx = lawB(noLaw);
  ok(!bx.refused && eqA(bx.afterTry, ['pv-x']), 'CONTROL (loaded, run): a store copy without the refusal SHORTENS the list while the provider store cannot be read ⇒ ⑦\'s (B) leg goes RED', bx);
  const STALE_LIST = "    if (fallbackProviders !== undefined && fallbackProvidersOpened !== undefined && idsOf(fallbackProviders) !== idsOf(a.fallbackProviders) && idsOf(a.fallbackProviders) !== idsOf(fallbackProvidersOpened)) {";
  const ex = lawE(M.load('src/accounts.js', anchored(ACC, STALE_LIST, '    if (false) {', 'the stale list let through'), 'stale-list').AccountManager);
  ok(!ex.list && eqA(ex.listAfter, ['pv-x', 'pv-y', 'pv-z']), 'CONTROL (loaded, run): a store copy without the list\'s check takes the stale [X, Y, Z] — Y back on the spend list, nobody choosing it ⇒ ⑧\'s list leg goes RED', ex);
  const STALE_SW = "    if (crossProvider !== undefined && crossProviderOpened !== undefined && crossProvider !== crossNow && crossNow !== (crossProviderOpened === 'allow' ? 'allow' : 'never')) {";
  const ey = lawE(M.load('src/accounts.js', anchored(ACC, STALE_SW, '    if (false) {', 'the stale switch let through'), 'stale-switch').AccountManager);
  ok(!ey.sw && ey.swAfter === 'never', 'CONTROL (loaded, run): a store copy without the switch\'s check writes the stale «Ask me first» over the other page\'s choice ⇒ ⑧\'s switch leg goes RED', ey);
  const KEEP = "      if (!p || p.known === false) { if (listed) { if (!out.includes(pv)) out.push(pv); continue; } throw new Error('no such provider on this hub: ' + pv); }";
  const noKeep = M.load('src/accounts.js', anchored(ACC, KEEP, "      if (!p || p.known === false) throw new Error('no such provider on this hub: ' + pv);", 'the listed id refused'), 'no-keep').AccountManager;
  const cx = lawC(noKeep);
  ok(cx.kept !== 'ok', 'CONTROL (loaded, run): a store copy that refuses a listed id the store does not know refuses the person\'s save ⇒ ⑦\'s (C) leg goes RED', cx);
  const AURS = read('src/server/account-usage-routes.js');
  // ⑫ (B-6f71): each rule's own copy, the scenes it answers for run on it
  const MOVED_Q = "    if ((members !== undefined && membersOpened !== undefined && !asStands && membersMoved(membersOpened)) || (priority !== undefined && priorityOpened !== undefined && idsOf(priority) !== idsOf(a.priority) && idsOf(a.priority) !== idsOf(priorityOpened))) {";
  const e12 = await legs12(MA, AUR, M.load('src/accounts.js', anchored(ACC, MOVED_Q, '    if (false) {', 'the stale members let through'), 'stale-members').AccountManager, ['handAdds', 'handTakes', 'handOrders', 'handAll']);
  ok(e12.handAdds.stands.startsWith('ABCD ·') && e12.handTakes.stands.startsWith('AB ·') && e12.handOrders.stands.startsWith('ABC · BAC') && e12.handAll.stands.startsWith('ABCD ·'), 'CONTROL (loaded, run): a store copy without the fifth question puts B back, takes D out, writes the old order over the new one and drops the account never shown ⇒ ⑫\'s four refusals go RED', e12);
  const SHOWN = " && (listed || !!kept));", n12 = await legs12(MA, AUR, M.load('src/accounts.js', anchored(ACC, "(setOf(read.ids) !== setOf(listed ? own : this.poolMembership(id))" + SHOWN, "(listed && setOf(read.ids) !== setOf(a.members));", 'what a pool of all showed not asked'), 'all-unshown').AccountManager, ['handAll', 'handAdds']);
  ok(n12.handAll.stands.startsWith('ABCD ·') && n12.handAdds.answer.startsWith('409 '), 'CONTROL (loaded, run): a store copy that does not ask which accounts a pool of all showed drops the one added since ⇒ that leg alone goes RED', n12);
  const BODY = "  const body = membersTouched ? { members, membersOpened: membersRead, ...(ordered ? { priority, priorityOpened: priorityRead } : {}) } : {};";
  const s12 = await legs12(await loadMA(anchored(S, BODY, "  const body = { members, priority };", 'the list sent at every save'), 'list-always'), AUR, AccountManager, ['takenOut', 'putIn', 'same']);   // stale-pins: kept — the red plants the body as it was before B-6f71
  ok(s12.takenOut.answer !== '200' && s12.putIn.stands.startsWith('ABC ·') && s12.same.answer === '200', 'CONTROL (loaded, run): a page copy that sends its list at every save (the release before the cure) saves no billed row over a member taken out, and takes out the one put in ⇒ ⑫\'s untouched legs go RED', s12);
  // (r17233) the five questions as they were asked before: of what stands already too; and a save that changes nothing written all the same
  const asked12 = [[' && crossProvider !== crossNow', ''], [' && billedLastResort !== billedNow', ''], [' && boundMove !== boundNow', ''], [' && idsOf(fallbackProviders) !== idsOf(a.fallbackProviders) && idsOf(a', ' && idsOf(a'], [' && !asStands', '']].reduce((src, [was, now]) => anchored(src, was, now, 'what stands asked too'), ACC);
  const askedAM = M.load('src/accounts.js', asked12, 'stands-asked').AccountManager, q12 = await legs12(MA, AUR, askedAM, ['pressedTwice', 'allTwice', 'switchTwice', 'boundTwice', 'bothPages']);
  ok(Object.keys(q12).length === 5 && Object.values(q12).every((x) => x.answer.startsWith('409 pool_changed_elsewhere')) && keysTwice(askedAM) === 'pool_changed_elsewhere', 'CONTROL (loaded, run): a store copy that asks its five questions of what stands already too refuses the person\'s own second press ⇒ ⑫\'s twice legs go RED', q12);
  const y12 = await legs12(MA, AUR, M.load('src/accounts.js', anchored(ACC, '    if (changed) this._save();', '    this._save();', 'written all the same'), 'writes-same').AccountManager, ['pressedTwice']);
  ok(y12.pressedTwice.answer === '200' && y12.pressedTwice.wrote === 1, 'CONTROL (loaded, run): a store copy that writes a save which changes nothing ⇒ ⑫\'s «nothing is written» goes RED', y12);
  const two12 = await press12(await loadMA(anchored(S, '  return () => { if (!out) { out = send()', '  return () => { if (true) { out = send()', 'every press sent'), 'every-press'));
  ok(two12.sentByTwo === 2, 'CONTROL (loaded, run): a page copy that sends at every press sends two saves ⇒ ⑫\'s one-at-a-time leg goes RED', two12);
  // the one-name press's three facts
  const wasAll12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, '{ wasAll: !listed }', '{ wasAll: false }', 'never said to be a pool of all'), 'was-all'), AccountManager, ['madeAll']);
  ok(wasAll12.madeAll.answer === '200' && !/explicitly/.test(wasAll12.madeAll.said.join()), 'CONTROL (loaded, run): a routes copy that does not say it was a pool of all: the press says nothing of the list the pool now has ⇒ ⑫\'s leg goes RED', wasAll12);
  const gone12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, 'members = membersBefore.includes(gone) ? membersBefore.filter((m) => m !== gone) : undefined;', 'members = membersBefore.filter((m) => m !== gone);', 'a list written for one who is out'), 'out-listed'), AccountManager, ['goneFromAll']);
  ok(gone12.goneFromAll.stands.startsWith('ABC ·'), 'CONTROL (loaded, run): a routes copy that writes a list for one who is out already makes a pool of all one of a list, and no later account is in it ⇒ ⑫\'s leg goes RED', gone12);
  const all12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, 'members = membersBefore.includes(gone) ? membersBefore.filter((m) => m !== gone) : undefined;', 'members = (listed || []).filter((m) => m !== gone);', 'the record\'s list alone'), 'listed-alone'), AccountManager, ['excludeAll']);
  ok(all12.excludeAll.answer === '409 last_member', 'CONTROL (loaded, run): a routes copy that reads the record\'s list alone finds nobody in a pool of all and refuses the press ⇒ ⑫\'s leg goes RED', all12);
  const x12 = await legs12(await loadMA(anchored(S, "body: JSON.stringify({ withoutMember: a.id }) });", "body: JSON.stringify({ members: p.members.filter((x) => x !== a.id) }) });", 'the press sends its list'), 'exclude-list'), AUR, AccountManager, ['exclude']);
  ok(x12.exclude.answer === '409 members_unsaid' && x12.exclude.stands.startsWith('AC ·'), 'CONTROL (loaded, run): a page copy whose «Exclude from pool» sends the list it read is refused, C stays ⇒ ⑫\'s press leg goes RED', x12);
  const UNSAID = "    } else if (rec && members !== undefined && req.body?.membersOpened === undefined && (", ONLY = "      if (members && !members.length) return res.status(409)", NONE = "      if (members && !(accounts.list().accounts || []).some(on)) return", LEFT = "      members = membersBefore.includes(gone) ? membersBefore.filter((m) => m !== gone) : undefined;";
  const u12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, UNSAID, "    } else if (false && (", 'a silent body taken'), 'unsaid'), AccountManager, ['bareGives', 'bareAll', 'bareTakes']);
  ok(u12.bareGives.stands.startsWith('ABC ·') && u12.bareAll.stands.startsWith('all ·') && u12.bareTakes.answer === '200', 'CONTROL (loaded, run): a routes copy that asks nothing of a body that says nothing puts B back, and everybody in ⇒ ⑫\'s silent-body leg goes RED', u12);
  const noListAM = M.load('src/accounts.js', anchored(ACC, "    refuseNoMembers(members);\n    if (Array.isArray(members) && (", "    if (Array.isArray(members) && members.length && (", 'anything taken for a list'), 'no-list').AccountManager;   // stale-pins: kept — the red plants the store as it was before r17233: an empty list is one of ALL
  const l12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(anchored(AURS, ONLY, "      if (false) return res.status(409)", 'the last one taken out'), NONE, "      if (false) return", 'nobody left'), 'last-out'), noListAM, ['last']);
  ok(l12.last.stands.startsWith('all ·'), 'CONTROL (loaded, run): a routes copy without the last member\'s refusal, over a store that takes an empty list, makes the pool one of ALL accounts ⇒ ⑫\'s last leg goes RED', l12);
  const o12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, NONE, "      if (false) return", 'nobody signed in left'), 'none-on'), AccountManager, ['noneOn']);
  ok(o12.noneOn.answer === '200' && o12.noneOn.stands === 'E · automatic · allow · on A', 'CONTROL (loaded, run): a routes copy that does not ask who is left signed in takes A out and goes on with A ⇒ ⑫\'s signed-in leg goes RED', o12);
  const r12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, "(x.loggedIn || (x.facts && x.facts.state !== 'read'));", "x.loggedIn;", 'not read taken for signed out'), 'not-read'), AccountManager, ['notRead']);
  ok(r12.notRead.answer === '409 none_signed_in', 'CONTROL (loaded, run): a routes copy that takes «not read yet» for «not signed in» refuses the press ⇒ ⑫\'s leg goes RED', r12);
  const pvAcc = M.load('src/accounts.js', anchored(ACC, " || members.every(isPv))) throw", ")) throw", 'a list of nothing but provider ids taken'), 'pv-only').AccountManager;
  const p12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(anchored(AURS, LEFT, "      members = (listed || membersBefore).includes(gone) ? (listed || membersBefore).filter((m) => m !== gone) : undefined;", 'any id counted as a member'), NONE, "      if (false) return", 'nobody left'), 'pv-left'), pvAcc, ['provLeft', 'provOnly']);
  ok(p12.provLeft.stands.startsWith('all ·') && p12.provOnly.stands.startsWith('all ·'), 'CONTROL (loaded, run): the copies that count a provider\'s id as a member and take a list of nothing else make the pool one of ALL accounts ⇒ ⑫\'s leg goes RED', p12);
  const w12 = await legs12(MA, M.load('src/server/account-usage-routes.js', anchored(AURS, "'billedLastResort', 'crossProvider', 'fallbackProviders', 'boundMove']", "'billedLastResort']", 'the pass at the order and the billed row alone'), 'no-pass'), AccountManager, ['switchAlone']);
  ok(w12.switchAlone.answer === '200' && w12.switchAlone.asked === '', 'CONTROL (loaded, run): a routes copy that asks the pass at the order and the billed row alone leaves the switch to the next one ⇒ ⑫\'s leg goes RED', w12);
  const h12 = kept12(await loadMA(anchored(S, "  Object.assign(st, hand.set);\n", "", 'the hand let go'), 'hand-lost'));
  ok(h12.ticked.billing === 'allow', 'CONTROL (loaded, run): a page copy that lets the hand go shows the stored «Go on, billed» as the person\'s choice ⇒ ⑫\'s kept-hand leg goes RED', h12.ticked);
  const WHOLE = ["here(layTicks(now.checked, own), ids);", "here(hand.set.checked, ids);"], w = kept12(await loadMA(anchored(anchored(S, ...WHOLE, 'the hand\'s whole list kept'), "const list = layTicks(now.fb, ticksOf(hand, 'fb'));", "const list = hand.set.fb;", 'its whole list of keys'), 'whole-list'));
  ok(w.ticked.ticks === 'ABCD' && w.unticked.ticks === 'AB' && w.keyOff.fb === 'xyz', 'CONTROL (loaded, run): a page copy that keeps the hand\'s whole list puts B back, whom the other page took out, leaves out D, whom it put in, and puts the key y back ⇒ ⑫\'s one-by-one leg goes RED', { ticked: w.ticked, unticked: w.unticked, keyOff: w.keyOff });
  const v12 = kept12(await loadMA(anchored(S, "st.fb = here([...hand.set.fb.filter((x) => list.includes(x)), ...less(list, hand.set.fb)], keys);", "st.fb = here(list, keys);", 'the stored order'), 'stored-order'));
  ok(v12.keyOrder.fb === 'xyz' && v12.keyOff.fb === 'xz', 'CONTROL (loaded, run): a page copy that lists the keys as they are stored uses x before y again ⇒ ⑫\'s order leg goes RED', v12.keyOrder);
  const a12 = kept12(await loadMA(anchored(S, "changedFrom(f, st, read, holds(before, f) ? before : null);", "holds(before, f) ? before.was : read;", 'the first dialog\'s list as the measure'), 'others-hand'));   // stale-pins: kept — the red plants the measure as it was before r17227
  ok(a12.second.ticks === 'ADC', 'CONTROL (loaded, run): a page copy that measures a second refusal by the list the FIRST dialog read takes the other page\'s change for the hand\'s, B goes out again ⇒ ⑫\'s second-refusal leg goes RED', a12.second);
  const t12 = kept12(await loadMA(anchored(anchored(S, ...WHOLE, 'the whole list kept'), " && (fieldDiffers(st, read, f) || fieldDiffers(st, from, f))) for (", ") for (", 'touched is changed'), 'old-ticks'));
  const g12 = kept12(await loadMA(anchored(anchored(S, "holds(before, f) ? before : null);", "null);", 'the first hand forgotten'), "here([...new Set([...st.order, ...stood, ...(st.all ? [] : st.checked)])], st.checked)", "here(st.order, st.checked)", 'an order of the ranked alone'), 'one-refusal'));
  ok(g12.twice.ticks === 'ABC' && g12.toManual.order === 'CAB' && g12.joined.order === 'CAB', 'CONTROL (loaded, run): a page copy that forgets the first hand at a second refusal, and gives a newcomer no place ⇒ ⑫\'s two legs go RED', { twice: g12.twice, toManual: g12.toManual, joined: g12.joined });
  ok(t12.back.billing === 'allow', 'CONTROL (loaded, run): the copy that holds whatever was touched holds what the person took back ⇒ ⑫\'s leg goes RED', t12.back);
  ok(t12.moved.ticks === 'ABC' && t12.unmoved.ticks === 'ACB', 'CONTROL (loaded, run): a page copy that keeps the ticks with the order, or whatever was touched, ticks B again after a row was moved ⇒ ⑫\'s old-tick leg goes RED', { moved: t12.moved, unmoved: t12.unmoved });
  const c12 = await legs12(MA, AUR, noListAM, ['noList', 'noOne', 'noOneSaid']);
  ok(['noList', 'noOne', 'noOneSaid'].every((k) => c12[k].stands.startsWith('all ·')), 'CONTROL (loaded, run): a store copy that takes one id, or nobody, for a list makes the pool one of ALL accounts ⇒ ⑫\'s two legs go RED', c12);
  const f12 = kept12(await loadMA(anchored(anchored(S, /  if \(holds\(hand, 'fb'\)\) \{ const list = [^\n]*\n/, "", 'the removed key kept'), "if (holds(hand, f) && fieldDiffers(had, st, f)) out[f]", "if (holds(hand, f)) out[f]", 'a line for every kept field'), 'key-kept'));
  ok(f12.key.fb === 'xyz' && Object.keys(f12.alike.words).join() === 'members', 'CONTROL (loaded, run): a page copy that keeps a removed key, and says «saved now» where nothing differs ⇒ ⑫\'s two legs go RED', { key: f12.key, alike: f12.alike });
  const said12 = [...S.matchAll(/(members|order)Touched = true;/g)].map((x) => handlers12(S.slice(0, x.index) + S.slice(x.index + x[0].length)).silent);
  ok(said12.length === 5 && said12.every((n) => n === 1), 'CONTROL (text): the page with any one of the five controls silent is caught ⇒ ⑫\'s control leg goes RED', said12);
  const VERDICT = "    if (req.body && (req.body.crossProvider !== undefined || req.body.fallbackProviders !== undefined || req.body.billedLastResort !== undefined || req.body.boundMove !== undefined)) { const who = require('../routes/vault.js').personVerdict(req);";   // (B-87fd (1)) the owner's never-bill setting joined the verdict's fields
  const noVerdict = M.load('src/server/account-usage-routes.js', anchored(AURS, VERDICT, "    if (false) { const who = require('../routes/vault.js').personVerdict(req);", 'the PATCH\'s verdict cut'), 'no-verdict');
  const dx = await lawD(noVerdict);
  ok(dx.bearerSwitch.code === 200 && dx.afterBearer === 'allow', 'CONTROL (loaded, run): a routes copy without the PATCH\'s verdict lets a bearer turn «Move without asking» on ⇒ ⑦\'s (D) leg goes RED', { code: dx.bearerSwitch.code, after: dx.afterBearer });
  ok(!(dx.bearerBound.body && dx.bearerBound.body.code === 'human_only'), 'CONTROL (loaded, run): the same copy lets a bearer\'s bound-move setting through to the store ⇒ ⑦\'s B-4373 leg goes RED', dx.bearerBound);
}

report();
