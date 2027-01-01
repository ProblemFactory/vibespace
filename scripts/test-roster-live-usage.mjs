#!/usr/bin/env node
// THE AGENTS ROSTER REPAINTS FROM THE USAGE POLL (2026-09-18, owner: "agents 侧边栏
// 的内容不会实时更新，有时候我开着来看用量信息，结果一直不更新得重新打开一次才能看到最新的").
// The rail's Agents panel (and the Manage Agents dialog) painted every row's
// usage cell ONCE at render and again only on that row's ⟳ click; the usage
// meter's 8 s poll refreshed the taskbar pies and the popup only. FIX: every
// usage cell is STAMPED with where its numbers come from (data-usage-src /
// data-usage-key — the same decision the render made, as data), and
// `_repaintRosterUsage` (called from `_renderUsage`, i.e. every poll) resolves
// each cell's snapshot through the PURE `rosterUsageSnapshot`, replaces the
// html only when it changed, and re-derives the two-soonest highlight.
// Real methods over a fake document; the chrome smoke (test-roster-reset-eta)
// proves the end-to-end update on a rendered roster.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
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
const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
const { rosterUsageSnapshot, installManageAgents } = MA;

console.log('— rosterUsageSnapshot (pure)');
{
  const maps = { accounts: { 'sub-000000000104': { fiveHour: { utilization: 0.4 } } }, estimates: { 'sub-000000000104': { fiveHour: 0.5 }, __global__: { fiveHour: 0.1 } }, rateLimit: { fiveHour: { utilization: 0.2 } }, hostOwn: { 'host-1': { fiveHour: { utilization: 0.3 } }, 'host-2': { sevenDay: {} }, 'host-3': { sevenDay: { utilization: 0.25 } } }, hostAccounts: { 'host-1:sub-000000000104': { fiveHour: { utilization: 0.6 } } }, codex: { 'cxs-000000000100': { fiveHour: { utilization: 0.7 } }, __global_codex__: { fiveHour: { utilization: 0.8 } } } };
  const s = (src, key) => rosterUsageSnapshot({ usageSrc: src, usageKey: key }, maps);
  ok('accounts: the named claude account + its estimate', s('accounts', 'sub-000000000104')?.u.fiveHour.utilization === 0.4 && s('accounts', 'sub-000000000104').est.fiveHour === 0.5);
  ok('global: the machine login + the __global__ estimate', s('global', '__global__')?.u.fiveHour.utilization === 0.2 && s('global', '__global__').est.fiveHour === 0.1);
  ok('host-own: a host login only when it carries a reading — a 5h snapshot, or (lane no-5h-window) a weekly window that states a spend; an empty week is none (the render\'s own rule)', s('host-own', 'host-1')?.u.fiveHour.utilization === 0.3 && s('host-own', 'host-2') === null && s('host-own', 'host-3')?.u.sevenDay.utilization === 0.25);
  ok('host-account: the host-held account', s('host-account', 'host-1:sub-000000000104')?.u.fiveHour.utilization === 0.6);
  { const far = { hostOwn: { h1: { name: 'Box', fiveHour: { utilization: 0.3 }, codex: { fiveHour: { utilization: 0.9 } } }, h2: { name: 'Bare' } } }, c = (k) => rosterUsageSnapshot({ usageSrc: 'host-codex', usageKey: k }, far); ok('host-codex: a machine\'s own Codex login, never its Claude one (主开发 r19564); none said yet ⇒ null', c('h1')?.u.fiveHour.utilization === 0.9 && c('h1').backend === 'codex' && c('h2') === null && c('h3') === null); }
  ok('codex: a named ChatGPT account and the machine codex login', s('codex', 'cxs-000000000100')?.u.fiveHour.utilization === 0.7 && s('codex', '__global_codex__')?.u.fiveHour.utilization === 0.8);
  ok('a key the maps cannot answer ⇒ null (the cell keeps its last paint, never blanked)', s('accounts', 'sub-00000000011a') === null && s('accounts', 'sub-000000000104') !== null);
  ok('no stamp ⇒ null; unknown source ⇒ null', rosterUsageSnapshot({}, maps) === null && rosterUsageSnapshot(null, maps) === null && s('nope', 'sub-000000000104') === null);
}

console.log('— _repaintRosterUsage over a fake document');
{
  class App { }
  installManageAgents(App, {});
  const app = new App();
  app._acctUsageHtml = (u, est) => `U:${JSON.stringify(u)}|E:${JSON.stringify(est ?? null)}`;
  const listA = { id: 'listA', marks: 0 };
  const mkCell = (src, key, list = listA) => ({ dataset: { usageSrc: src, usageKey: key }, innerHTML: '', title: 'kept', closest: (sel) => (sel === '.acct-list' ? list : null) });
  const cells = [mkCell('accounts', 'sub-000000000104'), mkCell('accounts', 'sub-000000000108'), mkCell('global', '__global__'), { dataset: {}, innerHTML: 'unstamped', closest: () => null }];
  globalThis.document = { querySelectorAll: (sel) => (sel === '.acct-usage-cell[data-usage-src]' ? cells.slice(0, 3) : []) };
  // markSoonRows runs over the list: give it the shape it reads
  listA.querySelectorAll = () => [];
  app._accountUsage = { 'sub-000000000104': { fiveHour: { utilization: 0.42 } } }; app._usageEstimates = {}; app._rateLimit = { fiveHour: { utilization: 0.1 } };
  const n1 = app._repaintRosterUsage();
  ok('first poll paints the cells the maps can answer (A + the machine login), not the unanswerable one (B) nor the unstamped one', n1 === 2 && gateOf(cells[0].innerHTML.includes('0.42')) && gateOf(cells[2].innerHTML.includes('0.1')) && cells[1].innerHTML === '' && cells[3].innerHTML === 'unstamped', JSON.stringify(cells.map((c) => c.innerHTML)));
  ok('the cell\'s own tooltip (the ⟳ rung note) survives a repaint', cells[0].title === 'kept');
  const n2 = app._repaintRosterUsage();
  ok('an unchanged poll repaints NOTHING (no churn)', n2 === 0);
  app._accountUsage = { 'sub-000000000104': { fiveHour: { utilization: 0.77 } }, 'sub-000000000108': { fiveHour: { utilization: 0.05 } } };
  const n3 = app._repaintRosterUsage();
  ok('THE REPORT: fresh numbers land in place — A moves 42 → 77 and B, now answerable, is painted', n3 === 2 && gateOf(cells[0].innerHTML.includes('0.77')) && verdictOf(cells[1].innerHTML.includes('0.05')), JSON.stringify(cells.map((c) => c.innerHTML)));
  delete app._accountUsage['sub-000000000104'];
  const n4 = app._repaintRosterUsage();
  ok('a snapshot that DISAPPEARS from the maps leaves the last paint (never blanked by a poll)', n4 === 0 && verdictOf(cells[0].innerHTML.includes('0.77')));
  // «not saved yet» beside a row that was read (B-574d U2a): it stands while the hub says that a reading waits for the disk, and goes with the first poll that says none does
  let notes = [{}]; for (const x of notes) x.remove = () => { notes = notes.filter((y) => y !== x); };
  globalThis.document = { querySelectorAll: (sel) => (sel === '.acct-usage-cell[data-usage-src]' ? cells.slice(0, 1) : sel === '.acct-refresh-err[data-unsaved]' ? notes.slice() : []) };
  app._usageFolder = { unsaved: { count: 1, since: 1, code: 'ENOSPC' } }; app._repaintRosterUsage(); const waits = notes.length;
  app._usageFolder = { unsaved: null }; app._repaintRosterUsage();
  ok('«not saved yet» on a row stands while a reading waits for the disk and goes when none does', waits === 1 && notes.length === 0, JSON.stringify({ waits, then: notes.length }));
  const MA = fs.readFileSync(new URL('../src/lib/manage-agents.js', import.meta.url), 'utf8');
  ok('…it is the note of a row that was read and has nothing else to say, and it wraps', MA.includes(": !its ? { cls: 'acct-refresh-told usage-warn', text: '⚠ ' + msg, unsaved: true }"));
  { // RED: a repaint that leaves the note alone
    const M9 = mutantCopies('roster-unsaved', REPO), Mod = await import(pathToFileURL(M9.write('src/lib/manage-agents.js', editAnchor(MA, 'if (!(this._usageFolder && this._usageFolder.unsaved)) { for', 'if (false) { for', 'src/lib/manage-agents.js'), 'note-stays')).href);
    class App9 { } Mod.installManageAgents(App9, {}); const a9 = Object.assign(new App9(), { _acctUsageHtml: app._acctUsageHtml, _accountUsage: {}, _usageEstimates: {}, _rateLimit: {}, _usageFolder: { unsaved: null } });
    notes = [{}]; for (const x of notes) x.remove = () => { notes = notes.filter((y) => y !== x); }; a9._repaintRosterUsage(); const left = notes.length; app._repaintRosterUsage();
    ok('RED (a repaint that leaves the note alone): it says «not saved yet» for as long as the list is open', left === 1 && notes.length === 0, JSON.stringify({ left, then: notes.length }));
  }
  { // WHAT A ⟳ SAID OF A ROW outlives the drawing that its own answer brings (test-agents-overview, in a browser over a real hub): kept by the page, drawn into the row that was made anew
    const { installPageDom } = await import('./lib/page-dom.mjs'), D = installPageDom(), rowOf = (at = 0) => { const el = D.el('<div class="acct-key-row"><span class="acct-words" hidden></span></div>'); el.__facts = { snap: () => ({ u: { fetchedAt: at } }) }; return el; }, says = (el) => (el.querySelector('.acct-words .acct-refresh-err') || {}).textContent || '';
    const kept = {}, bad = { cls: 'usage-warn', text: '⚠ no token' }, t0 = Date.now(), first = rowOf(), again = rowOf(t0 - 5000), newer = rowOf(t0 + 60e3), later = rowOf();
    app._refreshSaid.call(kept, first, '|a', bad, 'no token'); app._refreshSaid.call(kept, again, '|a'); const other = rowOf(); app._refreshSaid.call(kept, other, '|b');
    ok('what a refresh said of a row is drawn into the row made anew, and into no other', says(first) === '⚠ no token' && says(again) === '⚠ no token' && again.querySelector('.acct-refresh-err').title === 'no token' && says(other) === '', JSON.stringify([says(first), says(again), says(other)]));
    app._refreshSaid.call(kept, newer, '|a'); app._refreshSaid.call(kept, later, '|a'); ok('…a reading that is newer than it ends it, for good', says(newer) === '' && says(later) === '');
    app._refreshSaid.call(kept, first, '|a', bad); app._refreshSaid.call(kept, first, '|a', null); const anew = rowOf(); app._refreshSaid.call(kept, anew, '|a'); ok('…and so does the next press on it that has nothing to say', says(first) === '' && says(anew) === '');
    app._refreshSaid.call(kept, first, '|a', bad); kept._refreshTold.get('|a').when -= 601e3; const old = rowOf(); app._refreshSaid.call(kept, old, '|a'); ok('…and ten minutes', says(old) === '');
    ok('…the rows of a list are told as they are put in their places', /_placeRows\(left, ctx[\s\S]{0,1600}this\._refreshSaid\(el, `\$\{at\}\|\$\{r\.a\.id\}`\)/.test(MA)); D.restore(); }
  globalThis.document = { querySelectorAll: () => [] };
  ok('no mounted roster ⇒ 0 and no throw', app._repaintRosterUsage() === 0);
  delete globalThis.document;
  ok('no document at all (a test or a worker) ⇒ 0 and no throw', app._repaintRosterUsage() === 0);
}

// ── THE CREDITS CHIP (2.369.189, the owner on the Agents roster, a row reading
// "正在使用付费溢出额度" beside its next-usable column: "这啥玩意啊 不如显示个钱的图标").
// An account on paid overage (in use) or whose org allows it past 100 % (B-ad05)
// wears UI_ICONS.money + ONE word; the sentence rides title + aria-label; the
// 8 s poll PATCHES the chip (same node), never re-creates it.
console.log('— the credits chip: the money icon + one word, the sentence in title/aria-label, patched in place');
const US = await import(path.join(REPO, 'src/lib/usage-source.js'));
const { UI_ICONS } = await import(path.join(REPO, 'src/lib/icons.js'));
const SA = (await import(path.join(REPO, 'src/spend-authorizer.js'))).default;
const DICT = { zh: (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja: (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default };
const tFor = (lang) => (str, p) => { let v = (DICT[lang] && DICT[lang][str]) || str; if (p) v = v.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)); return v; };
const decode = (v) => v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// a strict parse of THE chip markup: <span …attrs>ICON<span class="credits-chip-word">WORD</span></span>
const parseChip = (html) => {
  const m = /^<span ([^>]*)>(<svg[\s\S]*?<\/svg>)<span class="credits-chip-word">([^<]*)<\/span><\/span>$/.exec(html || '');
  if (!m) return null;
  const attrs = {}; for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = decode(a[2]);
  const word = { textContent: decode(m[3]) };
  return { attrs, svg: m[2], word, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); }, querySelector: (sel) => (sel === '.credits-chip-word' ? word : null) };
};
const fakeSlot = () => { let html = '', chip = null; return { get innerHTML() { return html; }, set innerHTML(h) { html = h; chip = h ? parseChip(h) : null; if (h && !chip) throw new Error('unparseable chip markup: ' + h.slice(0, 120)); }, querySelector: (sel) => (sel === '.credits-chip' ? chip : null) }; };
const now = Date.now();
const U = {
  inUse: (used = 4.25) => ({ fiveHour: { utilization: 1 }, overage: { inUse: true, asOf: now, status: 'allowed' }, spend: { used, limit: 20 } }),
  allowed: () => ({ fiveHour: { utilization: 0.3 }, overage: { inUse: false, status: 'allowed', asOf: now } }),
  disabled: () => ({ fiveHour: { utilization: 0.3 }, overage: { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled_until', asOf: now } }),
  plain: () => ({ fiveHour: { utilization: 0.3 } }),
};
const WORD = { en: 'Credits', zh: '按量', ja: '従量' };
// the legs, run against the real module AND against each patched copy
async function creditsLegs(MA) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof pass !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof pass}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); return (out.push({ name, pass: !!pass, detail })); };
  // (a) the face in three languages, from the PURE rule + the ONE builder
  for (const lang of ['en', 'zh', 'ja']) {
    const t = tFor(lang);
    for (const [kind, u, state] of [['in use', U.inUse(), 'in-use'], ['allowed', U.allowed(), 'allowed']]) {
      const chip = US.overageChip(SA.overageState(u), { t });
      const el = parseChip(US.creditsChipHtml(chip, { icon: UI_ICONS.money }));
      const sentence = kind === 'in use' ? t('Using paid overage credits — this account’s subscription quota is spent and its requests are billed pay-per-use.') : t('Extra usage is enabled on this org: requests past 100 % are billed pay-per-use. The pool moves conversations onto it only when no member has quota left.');
      leg(`${lang} · ${kind}: the chip = the money icon + "${WORD[lang]}", the sentence in title AND aria-label (role img), data-credits="${state}"`,
        gateOf(el) && el.svg === UI_ICONS.money && el.word.textContent === WORD[lang] && el.attrs.role === 'img' && el.attrs.title === chip.tip && el.attrs['aria-label'] === chip.tip && gateOf(el.attrs.title.startsWith(sentence)) && el.attrs['data-credits'] === state && el.attrs.class === 'credits-chip',
        JSON.stringify(el && { attrs: el.attrs, word: el.word.textContent }));
    }
  }
  leg('the money figure rides the TIP, never the face ("$4.25 / $20.00")', gateOf(/Spent this period: \$4\.25 \/ \$20\.00\./.test(US.overageChip(SA.overageState(U.inUse()), {}).tip)) && !/\$/.test(US.overageChip(SA.overageState(U.inUse()), {}).label));
  leg('a member NOT on credits draws no chip (disabled, unknown, a plain reading, no reading)',
    MA.creditsChipFor(U.disabled()) === null && MA.creditsChipFor(U.plain()) === null && MA.creditsChipFor(null) === null && US.creditsChipHtml(null) === '');
  leg('a hostile translation is escaped in both attributes and the word (the chip is interpolated HTML)',
    !/<img/.test(US.creditsChipHtml(US.overageChip(SA.overageState(U.allowed()), { t: () => '"><img src=x onerror=alert(1)>' }), { icon: UI_ICONS.money })));
  // (b) the REAL repaint over a fake roster: a credits row and a plain row
  class App { }
  MA.installManageAgents(App, {});
  const app = new App();
  app._acctUsageHtml = (u) => `U:${JSON.stringify(u.fiveHour)}|${JSON.stringify(u.spend || null)}`;
  const list = { querySelectorAll: () => [] };
  const mkRow = (key) => { const slot = fakeSlot(); const row = { querySelector: (sel) => (sel === '.acct-credits-slot' ? slot : null) }; const cell = { dataset: { usageSrc: 'accounts', usageKey: key }, innerHTML: '', closest: (sel) => (sel === '.acct-list' ? list : sel === '.acct-key-row' ? row : null) }; return { slot, row, cell }; };
  const cr = mkRow('sub-00000000010c'), pl = mkRow('sub-000000000128');
  const prevDoc = globalThis.document;
  globalThis.document = { querySelectorAll: (sel) => (sel === '.acct-usage-cell[data-usage-src]' ? [cr.cell, pl.cell] : []) };
  try {
    app._accountUsage = { 'sub-00000000010c': U.inUse(4.25), 'sub-000000000128': U.plain() }; app._usageEstimates = {};
    app._repaintRosterUsage();
    const c1 = cr.slot.querySelector('.credits-chip');
    leg('poll 1: the credits row gets its chip (in use, the word, the money in the tip); the plain row gets none',
      gateOf(c1) && c1.getAttribute('data-credits') === 'in-use' && c1.word.textContent === 'Credits' && gateOf(/\$4\.25/.test(c1.getAttribute('title'))) && pl.slot.querySelector('.credits-chip') === null && pl.slot.innerHTML === '',
      JSON.stringify({ cr: cr.slot.innerHTML.slice(0, 80), pl: pl.slot.innerHTML }));
    if (c1) c1.__mark = 'kept';
    app._accountUsage = { 'sub-00000000010c': { ...U.inUse(7.5), fiveHour: { utilization: 0.99 } }, 'sub-000000000128': U.plain() };
    const cellBefore = cr.cell.innerHTML;
    app._repaintRosterUsage();
    const c2 = cr.slot.querySelector('.credits-chip');
    leg('poll 2 (the donut AND the spend moved): the cell repaints, the chip is the SAME node, patched — title + aria-label say $7.50',
      cr.cell.innerHTML !== cellBefore && c2 === c1 && gateOf(c2) && c2.__mark === 'kept' && gateOf(/\$7\.50/.test(c2.getAttribute('title'))) && c2.getAttribute('aria-label') === c2.getAttribute('title'),
      JSON.stringify({ same: c2 === c1, title: c2 && c2.getAttribute('title') }));
    app._accountUsage = { 'sub-00000000010c': U.allowed(), 'sub-000000000128': U.plain() };
    app._repaintRosterUsage();
    const c3 = cr.slot.querySelector('.credits-chip');
    leg('poll 3 (money no longer flowing, the org still allows it): the same node turns to the dim state (data-credits="allowed")',
      c3 === c1 && gateOf(c3) && c3.getAttribute('data-credits') === 'allowed' && verdictOf(/Extra usage is enabled/.test(c3.getAttribute('aria-label'))));
    const n4 = app._repaintRosterUsage();
    leg('poll 4 (nothing changed): nothing is repainted or patched (0)', n4 === 0, String(n4));
    app._accountUsage = { 'sub-00000000010c': U.disabled(), 'sub-000000000128': U.plain() };
    app._repaintRosterUsage();
    leg('poll 5 (overage disabled): the chip is gone, the slot empty; the plain row never had one', cr.slot.querySelector('.credits-chip') === null && cr.slot.innerHTML === '' && pl.slot.innerHTML === '');
    const bare = MA.patchCreditsSlot(null, MA.creditsChipFor(U.inUse()));
    leg('a row without a slot (an older template) is a no-op, never a throw', bare === false);
  } catch (e) { leg('the repaint legs ran', false, e.stack || e.message); }
  finally { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; }
  return out;
}
{
  const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  for (const r of await creditsLegs(MA)) ok(r.name, verdictOf(r.pass), r.detail);
}
// NEGATIVE CONTROLS: a patched copy that IGNORES the credits state, and one that re-creates the chip wholesale
console.log('— the credits chip\'s negative controls (patched copies, scripts/mutant-copy.mjs)');
{
  const M = mutantCopies('roster-credits', REPO);
  const SRC = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const MUTANTS = [
    { tag: 'state-ignored', find: 'export function creditsChipFor(u) { return u ? overageChip(overageState(u), { t }) : null; }', repl: 'export function creditsChipFor(u) { return null; }', expect: /poll 1: the credits row gets its chip/ },
    { tag: 'recreate-wholesale', find: "  if (!cur) { slot.innerHTML = creditsChipHtml(chip, { esc: escHtml, icon: UI_ICONS.money }); return true; }", repl: "  if (cur || !cur) { slot.innerHTML = creditsChipHtml(chip, { esc: escHtml, icon: UI_ICONS.money }); return true; }", expect: /poll 2 .*the chip is the SAME node/ },
  ];
  for (const m of MUTANTS) {
    const found = SRC.includes(m.find);
    ok(`control ${m.tag}: the patched line exists in manage-agents.js (the control judges the current source)`, verdictOf(found));
    if (!found) continue;
    const f = M.write('src/lib/manage-agents.js', editAnchor(SRC, m.find, m.repl, "src/lib/manage-agents.js"), m.tag);
    const Mod = await import(pathToFileURL(f).href);
    const red = (await creditsLegs(Mod)).filter((r) => !r.pass).map((r) => r.name);
    ok(`control ${m.tag}: the patched copy turns its leg RED (${red.length} failed: ${red.slice(0, 2).join(' | ').slice(0, 160)})`, verdictOf(red.some((n) => m.expect.test(n))));
  }
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: MUTANTS.length })) ok(r.name, verdictOf(r.pass), r.detail);
}

console.log('— wiring pins');
{
  const ma = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const um = fs.readFileSync(path.join(REPO, 'src/lib/usage-meter.js'), 'utf8');
  // EVERY CELL THAT DRAWS A READING IS STAMPED, AND WITH THE SAME DECISION THE DRAWING MADE: the three rosters by their real renderers (scripts/lib/page-dom.mjs), each reading with a figure of its own, on the page of all
  // machines, of this one and of another. What the poll would paint from the stamp is what stands there; a row that draws a reading and says not where it is from would stand on its first figures (the owner's report)
  const { installPageDom, pageCtx } = await import('./lib/page-dom.mjs'), dom = installPageDom(), NOW = Date.now(), nowS = Math.floor(NOW / 1000);
  const R = (p, more = {}) => ({ fetchedAt: NOW - 60e3, fiveHour: { utilization: p / 100, resetsAt: nowS + 7200 }, sevenDay: { utilization: p / 100, resetsAt: nowS + 3 * 86400 }, ...more });
  const S = (id, name, o = {}) => ({ id, name, type: 'subscription', backend: 'claude', loggedIn: true, email: `${name.toLowerCase()}@example.invalid`, ...o });
  const drive = async (Mod) => {
    class App { } Mod.installManageAgents(App, {}); const app = Object.assign(new App(), { settings: { get: () => null }, refreshAccounts: async () => app._accounts, _agentAccessNow: () => null });
    Object.assign(app, { _accounts: { accounts: [S('sub-000000000201', 'Ada'), S('sub-000000000202', 'Bee'), S('sub-000000000203', 'Cid', { loggedIn: false, oat: true, oatDaysLeft: 200 }), S('sub-000000000204', 'Dee'), S('sub-000000000205', 'Gus'), S('sub-000000000206', 'Hal', { loggedIn: false, hostLogins: { h0: 1, h1: 2 } }), S('cxs-000000000201', 'Eve', { backend: 'codex' }), S('g-000000000201', 'Fay', { backend: 'antigravity' })], subscription: { loggedIn: true, email: 'own@example.invalid' }, cliKey: {} },
      _accountUsage: { 'sub-000000000201': R(11), 'sub-000000000202': R(12), 'sub-000000000203': R(13), 'sub-000000000204': R(14), 'sub-000000000205': R(15) }, _usageEstimates: {}, _rateLimit: R(21), _usageGlobal: {}, _usageCodexGlobal: { email: 'own@example.invalid' },
      _hostOwnUsage: { h1: { ...R(31), orgEmail: 'there@example.invalid', codex: R(32) } }, _hostAccountUsage: { 'h1:sub-000000000202': R(33), 'h1:sub-000000000206': R(36) }, _codexAccountUsage: { 'cxs-000000000201': R(41), __global_codex__: R(42) }, _homeAccountUsage: { 'g-000000000201': { fetchedAt: NOW - 60e3, limits: [{ limitId: 'gemini', name: 'Gemini', windows: [{ kind: '5h', minutes: 300, usedPct: 51, resetsAt: nowS + 7200 }] }] } } });
    app._usageCodexGlobal = { loggedIn: true, email: 'own@example.invalid' }; app._accounts.accounts.forEach((a) => { a.inPools = false; }); const KEYS = [...new Set(app._accounts.accounts.map((a) => a.backend))];   // (each program that an account of the list belongs to)
    const st = Object.fromEntries(KEYS.map((k) => [k, { installed: true, loggedIn: true, email: 'own@example.invalid' }]));
    const facts = { '': { status: st }, h1: { status: st, accounts: { subscription: { loggedIn: true, email: 'there@example.invalid' }, codex: { email: 'there@example.invalid' }, cliKey: {}, verdicts: { 'sub-000000000201': { usable: true, how: 'host-login' }, 'sub-000000000202': { usable: true, how: 'host-held' }, 'sub-000000000203': { usable: true, how: 'oat' }, 'sub-000000000204': { usable: true, how: 'ship' }, 'sub-000000000205': { usable: true, how: 'host-held', heldVerified: true }, 'cxs-000000000201': { usable: true, how: 'host-login' } } } } };
    globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => (String(url) === '/api/usage' ? { accounts: app._accountUsage, hosts: app._hostOwnUsage, hostAccounts: app._hostAccountUsage, globalLogin: null, rateLimit: app._rateLimit } : app._accounts) });
    const maps = { accounts: app._accountUsage, hostOwn: app._hostOwnUsage, hostAccounts: app._hostAccountUsage, codex: app._codexAccountUsage, home: app._homeAccountUsage, rateLimit: app._rateLimit, estimates: app._usageEstimates }, box = document.createElement('div'), seen = [];
    for (const [page, hosts, chosen] of [['all', [{ id: 'h1', name: 'one' }], null], ['h1', [{ id: 'h1', name: 'one' }], 'h1'], ['this', [], null]]) for (const key of KEYS) {
      const ctx = pageCtx({ key, st, hosts, chosen, facts }); ctx.acct = app._accounts;
      if (key === 'claude') await app._renderClaudeAccounts(ctx); else if (key === 'codex') await app._renderCodexAccounts(ctx); else await app._renderHomeAccounts(ctx, key);
      for (const row of ctx.body.querySelectorAll('.acct-key-row')) { const cell = row.querySelector('.acct-usage-cell'), fig = (/(\d+)%/.exec(cell.textContent) || [])[1]; if (!fig) continue;
        const snap = Mod.rosterUsageSnapshot(cell.dataset, maps); box.innerHTML = snap ? app._acctUsageHtml(snap.u, snap.est, null, snap.backend) : ''; seen.push({ at: `${page}/${key}/${row.dataset.id}${row.dataset.machine ? ':' + row.dataset.machine : ''}`, fig: Number(fig), src: cell.dataset.usageSrc || '', slot: !!row.querySelector('.acct-credits-slot') || key === 'antigravity', same: !!snap && box.textContent === cell.textContent }); }
    }
    return seen;
  };
  const drawn = await drive(await import(pathToFileURL(path.join(REPO, 'src/lib/manage-agents.js')).href)), figOf = (at) => (drawn.find((x) => x.at === at) || {}).fig ?? null, bad = drawn.filter((x) => !x.same).map((x) => x.at);
  ok('every row that draws a reading is stamped with where it is from, and the poll would paint the same figures from it: the three programs, on all machines, on another one, on this one alone', drawn.length >= 20 && bad.length === 0 && [...new Set(drawn.map((x) => x.src))].sort().join() === 'accounts,codex,global,home,host-account,host-codex,host-own', JSON.stringify([drawn.length, bad, [...new Set(drawn.map((x) => x.src))]]));
  ok('…each by its own reading: an account its own; on another machine the one that runs by that machine\'s sign-in draws that sign-in\'s, one that is signed in there itself what was read there, one that is sent there its own; the machines\' own sign-ins theirs, Claude\'s and Codex\'s', JSON.stringify([figOf('all/claude/sub-000000000201'), figOf('all/claude/sub-000000000203'), figOf('h1/claude/sub-000000000201'), figOf('h1/claude/sub-000000000202'), figOf('h1/claude/sub-000000000204'), figOf('all/claude/__global__'), figOf('all/claude/__global__:h1'), figOf('all/codex/cxs-000000000201'), figOf('all/codex/__codex_global__'), figOf('all/codex/__codex_global__:h1'), figOf('all/antigravity/g-000000000201')]) === JSON.stringify([11, 13, 31, 33, 14, 21, 31, 41, 42, 32, 51]), JSON.stringify(drawn.map((x) => [x.at, x.fig])));
  ok('…and one that is signed in there itself, by the same address, and that nobody read there yet draws its own reading, never an empty line', figOf('h1/claude/sub-000000000205') === 15 && figOf('all/claude/sub-000000000205') === 15, JSON.stringify([figOf('h1/claude/sub-000000000205'), figOf('all/claude/sub-000000000205')]));
  ok('…and one that is signed in on other machines alone: with all of them on show, what was read on the one where it was read', figOf('all/claude/sub-000000000206') === 36, String(figOf('all/claude/sub-000000000206')));
  ok('…and every such row of Claude and of Codex has the place for the word «Credits» among its words, so that the poll can fill it later', drawn.every((x) => x.slot), drawn.filter((x) => !x.slot).map((x) => x.at).join());
  const Mst = mutantCopies('roster-stamps', REPO);
  for (const [tag, from, to, at] of [['held-as-own', "{ src: 'host-account', key: heldKey }", "{ src: 'accounts', key: a.id }", 'h1/claude/sub-000000000202'], ['own-row-unstamped', "cellAttrs: cell && o.src ? ` data-usage-src=\"${o.src}\" data-usage-key=\"${escHtml(o.srcKey)}\"` : ''", "cellAttrs: ''", 'all/codex/__codex_global__:h1'], ['codex-row-unstamped', "cellAttrs: read ? ` data-usage-src=\"codex\" data-usage-key=\"${escHtml(a.id)}\"` : ''", "cellAttrs: ''", 'all/codex/cxs-000000000201']]) {
    const its = await drive(await import(pathToFileURL(Mst.write('src/lib/manage-agents.js', editAnchor(ma, from, to, 'src/lib/manage-agents.js'), tag)).href)), wrong = its.filter((x) => !x.same).map((x) => x.at); ok(`RED (${tag}): a row whose stamp says something else, or nothing, is found by name`, wrong.includes(at), wrong.join());
  }
  for (const r of copiesCensus(Mst.files, Mst.dir, REPO, { minCopies: 3 })) ok(r.name, verdictOf(r.pass), r.detail);
  dom.restore();
  ok('_renderUsage (every poll, every popup refresh) calls the repaint first', verdictOf(/_renderUsage\(\) \{\s*\n(\s*\/\/[^\n]*\n)*\s*try \{ this\._repaintRosterUsage\?\.\(\); \} catch \{ \}/.test(um)));
  ok('the repaint re-derives the two-soonest highlight per list it touched', verdictOf(/for \(const list of lists\) markSoonRows\(list\);/.test(ma)));
  ok('the per-row ⟳ path still repaints its own row — its credits chip from the same snapshot, and what the cards say beside their rings', verdictOf(ma.includes("if (u) { cell.innerHTML = this._acctUsageHtml(u, est); markSoonRows(cell.closest('.acct-list')); patchCreditsSlot(row.querySelector('.acct-credits-slot'), creditsChipFor(u)); this._drawPrograms(); }")));
  // THE CREDITS CHIP's wiring (2.369.189): every row that renders a usage cell renders its slot among its words (asked of the drawn rows above); the sign beside the name is made of it (program-cards.js flagsOf)
  ok('the usage CELL no longer draws either credits state (the in-use sentence pushed the next-usable column)', !/ovc\.kind !== 'credits'/.test(ma) && !/acct-usage-credits/.test(ma));
  ok('the usage popup draws the SAME chip (creditsChipHtml + UI_ICONS.money)', verdictOf(/if \(ovc\) parts\.push\(creditsChipHtml\(ovc, \{ esc: escHtml, icon: UI_ICONS\.money \}\)(?: \+ \(ovc\.kind === 'inUse' && !turnsAllowed \? ` <button [^`]*data-door=\"settings:spend\.allowOverageTurns\"[^`]*` : ''\))?\);/.test(um)));
  ok('ci.mjs runs this suite', verdictOf(/'test-roster-live-usage'/.test(fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8'))));
}
console.log('— B-ce1c: the machine login and a named account of the same identity are TWO sign-ins');
{
  // Owner, 2026-09-07: ~/.claude/.credentials.json (owner@example.com, alive to 09-10) and the pool's
  // copy sub-00000000013f (same account, expired 09-02) — the CLI-login row read "= “Account P”" and
  // the owner took the live machine login for Account P. One account ⇒ one quota (merged), two sign-ins.
  // SINCE ROW B-6631 a machine's own sign-in that is an account of the list has no row of its own: that account's row says it, for a machine is no account. The two sign-ins are said there, and the copy that VibeSpace keeps
  // goes on saying ITS state, whatever the machine's own one is worth: it is that copy the owner took for alive
  const { installPageDom, pageCtx } = await import('./lib/page-dom.mjs'), dom = installPageDom();
  const twoSignIns = async (Mod) => {
    class App { } Mod.installManageAgents(App, {}); const app = Object.assign(new App(), { settings: { get: () => null }, refreshAccounts: async () => app._accounts, _acctUsageHtml: () => '' });
    app._accounts = { accounts: [{ id: 'sub-000000000211', name: 'Account P', type: 'subscription', backend: 'claude', loggedIn: true, email: 'owner@example.invalid', loginState: { state: 'expired', at: Date.now() - 5 * 86400e3 } }, { id: 'sub-000000000212', name: 'Account Q', type: 'subscription', backend: 'claude', loggedIn: true, email: 'other@example.invalid' }, { id: 'cxs-000000000211', name: 'Account C', type: 'subscription', backend: 'codex', loggedIn: true, email: 'owner@example.invalid' }], subscription: { loggedIn: true, email: 'owner@example.invalid' }, cliKey: {} };
    app._usageCodexGlobal = { loggedIn: true, email: 'owner@example.invalid' }; globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => (String(url) === '/api/usage' ? { accounts: {} } : app._accounts) });
    const st = { claude: { installed: true, loggedIn: true }, codex: { installed: true, loggedIn: true } }, out = {};
    for (const key of ['claude', 'codex']) { const ctx = pageCtx({ key, st, facts: { '': { status: st } } }); ctx.acct = app._accounts; if (key === 'claude') await app._renderClaudeAccounts(ctx); else await app._renderCodexAccounts(ctx);
      out[key] = ctx.body.querySelectorAll('.acct-key-row').map((r) => ({ id: r.dataset.id, tip: r.querySelector('.acct-key-name')?.getAttribute('title') || r.querySelector('[title*="separate"]')?.getAttribute('title') || '', also: (r.__facts?.also || []).join(' | '), says: r.querySelector('.acct-words')?.textContent || '' })); }
    return out;
  };
  const two = await twoSignIns(MA), of = (o, key, id) => o[key].find((x) => x.id === id) || {}, SAID = 'hub: signed in as this one too, a separate sign-in';
  ok('B-ce1c: the account that this computer is signed in as says so, and that it is a separate sign-in: in its name\'s tip and at the head of its «…»; the other account says nothing; no second row stands for the same account', of(two, 'claude', 'sub-000000000211').tip.includes(SAID) && of(two, 'claude', 'sub-000000000211').also.includes(SAID) && !JSON.stringify(of(two, 'claude', 'sub-000000000212')).includes('separate') && two.claude.length === 2, JSON.stringify(two.claude));
  ok('B-ce1c: …and the copy that VibeSpace keeps says that ITS sign-in is over, beside that word: one account, two sign-ins, each with its own end', /login expired/i.test(of(two, 'claude', 'sub-000000000211').says), JSON.stringify(of(two, 'claude', 'sub-000000000211')));
  ok('B-ce1c: the codex twin says the same of a ChatGPT account', of(two, 'codex', 'cxs-000000000211').tip.includes(SAID) && of(two, 'codex', 'cxs-000000000211').also.includes(SAID) && two.codex.length === 1, JSON.stringify(two.codex));
  const maSrc = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  { const M2 = mutantCopies('roster-two-signins', REPO), bare = await twoSignIns(await import(pathToFileURL(M2.write('src/lib/manage-agents.js', editAnchor(maSrc, "t('{names}: signed in as this one too, a separate sign-in', { names: its.map((m) => m.name).join(' / ') })", "'= “' + a.name + '”'", 'src/lib/manage-agents.js'), 'bare-equals')).href));
    ok('B-ce1c RED: a copy that writes the old «= “Account P”» again says one thing where there are two', !of(bare, 'claude', 'sub-000000000211').also.includes('separate') && of(bare, 'claude', 'sub-000000000211').also.includes('= “Account P”') && !maSrc.includes("t('= “{name}”'"), JSON.stringify(bare.claude));
    for (const r of copiesCensus(M2.files, M2.dir, REPO, { minCopies: 1 })) ok(r.name, verdictOf(r.pass), r.detail); }
  dom.restore();
  const umSrc = fs.readFileSync(path.join(REPO, 'src/lib/usage-meter.js'), 'utf8');
  ok('B-ce1c WIRING: the usage popup\'s merged chip (claude + codex) says one quota, two separate sign-ins — never "also the CLI login"',
    (umSrc.match(/t\('same account as this machine’s CLI login — one quota, two separate sign-ins'\)/g) || []).length === 2 && !umSrc.includes('also the CLI login on this machine'));
  const keys = ['{names}: signed in as this one too, a separate sign-in', 'same account as this machine’s CLI login — one quota, two separate sign-ins'];
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok('B-ce1c: the words are in zh and ja (and the machines\' names stay in both)', keys.every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':')) && [DICT.zh, DICT.ja].every((d) => String(d[keys[0]]).includes('{names}')));
}
console.log('— a reset nobody confirmed is drawn RESET; a member never read says so (lane reset-unproven)');
{
  class AppR { }
  installManageAgents(AppR, {});
  const app = new AppR();
  const nowS = Math.floor(Date.now() / 1000);
  const ur = typeof MA.unreadUsageHtml === 'function' ? MA.unreadUsageHtml() : 'no unreadUsageHtml', roster0 = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const reset = app._acctUsageHtml({ fetchedAt: Date.now() - 4 * 86400e3, fiveHour: { utilization: 0.84, resetsAt: nowS - 3 * 86400 }, sevenDay: { utilization: 0.95, resetsAt: nowS - 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: nowS - 86400 }] }, null);
  // (row B-6631: where nobody has read anything the row says so in words, and no ring stands; a limit that began again is an empty whole ring with «≈0%» beside it, and it is said in its tooltip. No second drawing stands for a narrow page)
  const began = (h) => (h.match(/<span class="acct-usage-donut acct-donut-about" title="[^"]*unconfirmed — confirms when a session uses it[^"]*" style="background:var\(--ring-track, var\(--bg-input\)\)">/g) || []).length;
  ok('every bucket whose reset landed is drawn RESET — three empty rings with «≈0%», never the stale 84 / 95 / 100 %', began(reset) === 3 && (reset.match(/<b class="acct-donut-pct">≈0%<\/b>/g) || []).length === 3 && !/(84|95|100)%/.test(reset) && !/acct-donut-unconfirmed/.test(reset), reset.slice(0, 300));
  ok('…its words ride the tooltip of the ring and of the figure, and one drawing serves every width: no pill beside the rings', (reset.match(/unconfirmed — confirms when a session uses it/g) || []).length === 6 && !/acct-mini/.test(reset + roster0));
  const half = app._acctUsageHtml({ fetchedAt: Date.now() - 5 * 3600e3, fiveHour: { utilization: 0.97, resetsAt: nowS - 2400 }, sevenDay: { utilization: 0.7, resetsAt: nowS + 4 * 86400 } }, null);
  ok('PER BUCKET: the 5h that reset is drawn reset, the week inside its window keeps its reading (70 %)', began(half) === 1 && (half.match(/>≈0%</g) || []).length === 1 && gateOf(/7d: 70%/.test(half)) && />70%</.test(half) && !/97%/.test(half), half.slice(0, 300));
  const none = app._acctUsageHtml({ fetchedAt: Date.now() }, null);
  ok('a reading that states no window is NO READING — in words, «usage not read yet», with «no reading yet — confirms when a session uses it» as their tooltip: no ring and no figure', none === ur && (none.match(/class="acct-unread" title="no reading yet — confirms when a session uses it">usage not read yet</g) || []).length === 1 && !/%|acct-donut/.test(none), none);
  const fresh = app._acctUsageHtml({ fetchedAt: Date.now(), fiveHour: { utilization: 0.42, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.55, resetsAt: nowS + 2 * 86400 } }, null);
  ok('a reading inside its windows is drawn as before (no reset mark, 42 % / 55 %)', !/unconfirmed/.test(fresh) && gateOf(/5h: 42%/.test(fresh)) && verdictOf(/7d: 55%/.test(fresh)));
  ok('the never-read SUBSCRIPTION row (no file at all) puts the same words in its place; one that is signed in nowhere has none, for it says that instead', roster0.includes("cell: rowSnap ? usageHtml(rowSnap.u, rowSnap.est, probeNote) : usageStamp && (heldKey || (usageStamp.src === 'accounts' && !away)) ? unreadUsageHtml() : ''") && roster0.includes("cell: read ? usageHtml(u) || unreadUsageHtml() : ''"));
  const k = ['reset {time} · unconfirmed — confirms when a session uses it', 'reset · unconfirmed', 'no reading yet — confirms when a session uses it'];   // stale-pins: kept — rows of the dictionaries
  ok('zh + ja carry the three new phrases', verdictOf(k.every((x) => typeof DICT.zh[x] === 'string' && typeof DICT.ja[x] === 'string')), k.filter((x) => !DICT.zh[x] || !DICT.ja[x]).join(' | '));
}
console.log('— THE DISPLAY CENSUS: every quota renderer draws a landed reset RESET, never the pre-reset number (lane reset-unproven r3)');
{
  // 主开发's acceptance of r2: bucketView was replaced by the raw reading at the usage popup (v5/v7/scoped — the taskbar
  // pies and the phone chip ride the same views), the billing switcher's usageHint and the machines' host pill, and NINE
  // fast suites stayed green. Each renderer is DRIVEN here with readings whose every reset landed days ago (84 / 95 / 93 %
  // claude, 81 / 92 % codex) and must draw 0 % with the unconfirmed words; each site's bypass is a patched copy that reds
  // its leg BY NAME. (The text census over src/lib — a new raw reader outside the allowlist — is test-quota-model ㉒g.)
  const els = {};
  const el = (id) => (els[id] ||= { id, innerHTML: '', classList: { toggle() { } }, querySelectorAll: () => [], addEventListener() { } });
  globalThis.document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, addEventListener() { },
    createElement: () => ({ dataset: {}, style: { setProperty() { } }, classList: { add() { }, toggle() { } }, setAttribute() { }, appendChild() { }, outerHTML: '<span class="backend-icon"></span>' }) };
  globalThis.window ??= { addEventListener() { }, removeEventListener() { }, matchMedia: () => ({ matches: false, addEventListener() { } }), location: { search: '' } };
  globalThis.requestAnimationFrame ??= () => 0;
  const nowS = Math.floor(Date.now() / 1000), OLD = Date.now() - 4 * 86400e3;
  const STALE = { fetchedAt: OLD, fiveHour: { utilization: 0.84, resetsAt: nowS - 3 * 86400 }, sevenDay: { utilization: 0.95, resetsAt: nowS - 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.93, resetsAt: nowS - 86400 }] };
  const CX = { fetchedAt: OLD, fiveHour: { usedPercent: 81, resetsAt: nowS - 3 * 86400 }, sevenDay: { usedPercent: 92, resetsAt: nowS - 86400 } };
  const PRE = /\b(?:84|95|93|81|92)\s?%/; // a pre-reset number anywhere in what was drawn
  const M = mutantCopies('reset-census', REPO);
  const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const patchedImport = async (rel, tag, swaps) => {
    let src = srcOf(rel);
    for (const [a, b] of swaps) { if (src.split(a).length !== 2) return null; src = src.replace(a, b); }
    return import(pathToFileURL(M.write(rel, src, tag)).href);
  };
  // (1) THE USAGE POPUP + TASKBAR PIES + PHONE CHIP (usage-meter `_renderUsage`, the real method over a fake document)
  const meterLegs = (UM) => {
    for (const k of Object.keys(els)) delete els[k];
    class AppU { }
    UM.installUsageMeter(AppU, {});
    const app = new AppU();
    app.settings = { get: () => undefined };
    app._accounts = { accounts: [{ id: 'sub-000000000104', backend: 'claude', type: 'subscription', name: 'Account A' }, { id: 'cxs-000000000101', backend: 'codex', type: 'subscription', name: 'Account C' }], defaultAccountId: 'sub-000000000104', defaultCodexAccountId: 'cxs-000000000101' };
    app._accountUsage = { 'sub-000000000104': STALE }; app._codexAccountUsage = { 'cxs-000000000101': CX }; app._usageEstimates = {};
    let err = null;
    try { app._renderUsage(); } catch (e) { err = e.message; }
    const bar = el('taskbar-usage').innerHTML, pop = el('usage-popup').innerHTML, chip = el('mobile-nav-usage').innerHTML;
    const [cBar = '', xBar = ''] = bar.split('<div class="taskbar-usage-row">').slice(1);
    const [cPop = '', xPop = ''] = pop.split('<div class="usage-section-title">').slice(1);
    const scoped = (cPop.split('Fable weekly limit')[1] || '');   // stale-pins: kept — a title of the usage popup (src/lib/usage-meter.js)
    return [
      { name: 'usage popup: the CLAUDE taskbar pies (5h + 7d) are drawn reset — dashed, empty, the unconfirmed words in the tooltip, never 84 / 95', pass: !err && (cBar.match(/usage-donut-unconfirmed/g) || []).length === 2 && !PRE.test(cBar) && /unconfirmed — confirms when a session uses it/.test(cBar), detail: err || cBar.slice(0, 260) },
      { name: 'usage popup: …its 5h + 7d bars say «0% used» and the unconfirmed reset, never «84% used» / «95% used»', pass: !err && (cPop.match(/>0% used</g) || []).length >= 2 && !/(?:84|95)% used/.test(cPop) && (cPop.match(/usage-stat-unconfirmed/g) || []).length >= 2 },
      { name: 'usage popup: …the Fable (SCOPED) weekly bar says «0% used» and the unconfirmed reset, never «93% used»', pass: !err && />0% used</.test(scoped) && !/93% used/.test(scoped) && /usage-stat-unconfirmed/.test(scoped), detail: scoped.slice(0, 200) },
      { name: 'usage popup: the CODEX pies + bars (the usedPercent shape) are drawn reset — never 81 / 92', pass: !err && (xBar.match(/usage-donut-unconfirmed/g) || []).length === 2 && !PRE.test(xBar) && (xPop.match(/>0% used</g) || []).length === 2 && !/(?:81|92)% used/.test(xPop), detail: (xBar + xPop).slice(0, 260) },
      { name: 'usage popup: the PHONE nav chip (worst of every bucket) says 0, never the stale 95 / 93', pass: !err && />0<\/span>/.test(chip) && !PRE.test(chip.replace(/deg/g, '')), detail: chip },
    ];
  };
  const UM = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-meter.js')).href);
  for (const r of meterLegs(UM)) ok(r.name, verdictOf(r.pass), r.detail);
  // (2) THE BILLING SWITCHER's usage cluster (session-lifecycle showBillingSwitcher's `usageHint`, evaluated from the
  // module's own text — session-lifecycle loads xterm and cannot be imported here — with the module's real imports)
  const { t: tI18n } = await import(pathToFileURL(path.join(REPO, 'src/lib/i18n.js')).href);
  const U = await import(pathToFileURL(path.join(REPO, 'src/lib/utils.js')).href);
  const US = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-source.js')).href);
  const QM = await import(pathToFileURL(path.join(REPO, 'src/quota-model.js')).href);
  const AW = await import(pathToFileURL(path.join(REPO, 'src/lib/account-wall-words.js')).href);   // markT (hotfix .401: the age is a mark)
  const PT = await import(pathToFileURL(path.join(REPO, 'src/lib/page-time.js')).href);   // durationMark — THE one mark function (lane ui-language, 主开发 2026-11-14)
  const SL_FROM = '    const pctOf = (x) => (x == null ? null :', SL_TO = '    const rowHtml = (nameText, subText, usage) =>';
  const hintOf = (src) => {
    const i = src.indexOf(SL_FROM), j = src.indexOf(SL_TO, i);
    if (i < 0 || j < 0) return null;
    try { return new Function('t', 'escHtml', 'estDisplayPair', 'bucketView', 'quotaModel', 'unconfirmedText', 'markT', 'durationMark', src.slice(i, j) + '\nreturn usageHint;')(tI18n, U.escHtml, U.estDisplayPair, US.bucketView, QM, US.unconfirmedText, AW.markT, PT.durationMark); } catch { return null; }
  };
  const hintLegs = (usageHint) => {
    const h = usageHint ? usageHint(STALE, null) : '';
    return [{ name: 'billing switcher: a member row\'s 5h / 7d / Fable segments say 0 % with the unconfirmed tooltip, never 84 / 95 / 93', pass: !!usageHint && (h.match(/bsw-unconfirmed/g) || []).length === 3 && !PRE.test(h) && (h.match(/>0%</g) || []).length === 3, detail: h.slice(0, 260) }];
  };
  const SL = srcOf('src/lib/session-lifecycle.js');
  ok('billing switcher: its usageHint is found in session-lifecycle.js (the census judges the current source)', !!hintOf(SL));
  for (const r of hintLegs(hintOf(SL))) ok(r.name, verdictOf(r.pass), r.detail);
  // (3) WHAT AN ACCOUNT CAN DO NOW (account-lines.js: the figure of a pool, a member's small ring, «13/17» beside a program; the machines' quota pill, which stood here, went with row B-6631: a machine is no account) + (4) the rings
  const AL = await import(pathToFileURL(path.join(REPO, 'src/lib/account-lines.js')).href);
  const lineLegs = (L) => {
    const now = Date.now(), one = L.accountLine({ id: 'sub-000000000104', name: 'A', type: 'subscription', loggedIn: true }, { u: STALE, est: null, now, pair: U.estDisplayPair }), figs = one.all.map((l) => L.figureWords(l, now));
    return [{ name: 'what an account can do now: every limit of it that began again stands at «≈0%», and it can take a conversation, never 84 / 95 / 93', pass: figs.length === 3 && figs.every((x) => x === '≈0%') && one.state === 'serves' && L.stands(one.limit) === 0, detail: JSON.stringify([one.state, figs]) }];
  };
  for (const r of lineLegs(AL)) ok(r.name, verdictOf(r.pass), r.detail);
  const maLegs = (Mod) => {
    class AppM { }
    Mod.installManageAgents(AppM, {});
    const roster = new AppM()._acctUsageHtml(STALE, null);
    return [
      { name: 'roster: the donuts are three empty rings with «≈0%», never 84 / 95 / 93', pass: (roster.match(/>≈0%</g) || []).length === 3 && (roster.match(/unconfirmed — confirms when a session uses it/g) || []).length === 6 && !PRE.test(roster), detail: roster.slice(0, 200) },
      { name: 'roster: the row counts to nothing (its resets are behind it), and no second drawing of it carries a pre-reset number', pass: !/data-next-ms/.test(roster) && !/acct-mini/.test(roster), detail: roster.slice(0, 80) },
    ];
  };
  for (const r of maLegs(MA)) ok(r.name, verdictOf(r.pass), r.detail);
  // RED controls — each surface's bypass (the acceptance's mutant shape) on a patched copy; every one reds its own leg by name
  const red = async (tag, legs, needle) => {
    const failed = legs.filter((r) => !r.pass).map((r) => r.name);
    ok(`census RED ${tag}: the bypass reds «${needle}» (${failed.length} red)`, verdictOf(failed.some((n) => n.includes(needle))), failed.join(' | ').slice(0, 200));
  };
  const umRaw5 = ['const v5 = bucketView(quotaModel, rl?.fiveHour, estSel?.fiveHour, Date.now(), { readAt: rl?.fetchedAt });', 'const v5 = { reading: rl?.fiveHour, est: estSel?.fiveHour }; /* PATCHED */'];
  const umRaw7 = ['const v7 = bucketView(quotaModel, rl?.sevenDay, estSel?.sevenDay, Date.now(), { readAt: rl?.fetchedAt });', 'const v7 = { reading: rl?.sevenDay, est: estSel?.sevenDay }; /* PATCHED */'];
  const umRawSc = ['const vSc = bucketView(quotaModel, sc, scEst, Date.now(), { readAt: rl.scopedFetchedAt || rl.fetchedAt });', 'const vSc = { reading: sc, est: scEst }; /* PATCHED */'];
  const umRawCx = ['const cv5 = bucketView(quotaModel, codex?.fiveHour, cEstSel?.fiveHour, Date.now(), { readAt: codex?.fetchedAt });', 'const cv5 = { reading: codex?.fiveHour, est: cEstSel?.fiveHour }; /* PATCHED */'];
  const m1 = await patchedImport('src/lib/usage-meter.js', 'um-claude', [umRaw5, umRaw7]);
  if (m1) await red('usage-meter v5/v7', meterLegs(m1), 'CLAUDE taskbar pies'); else ok('census RED usage-meter v5/v7: the patched lines exist', false);
  const m2 = await patchedImport('src/lib/usage-meter.js', 'um-scoped', [umRawSc]);
  if (m2) { const L = meterLegs(m2); await red('usage-meter scoped', L, 'SCOPED'); await red('usage-meter scoped → phone chip', L, 'PHONE nav chip'); } else ok('census RED usage-meter scoped: the patched line exists', false);
  const m3 = await patchedImport('src/lib/usage-meter.js', 'um-codex', [umRawCx]);
  if (m3) await red('usage-meter codex', meterLegs(m3), 'CODEX pies'); else ok('census RED usage-meter codex: the patched line exists', false);
  const slRaw = ['const v = bucketView(quotaModel, raw0, e0, Date.now(), { readAt: u.fetchedAt });', 'const v = { reading: raw0, est: e0 }; /* PATCHED */'];
  ok('census RED session-lifecycle eff: the patched line exists', SL.split(slRaw[0]).length === 2);
  await red('session-lifecycle eff', hintLegs(hintOf(SL.replace(slRaw[0], slRaw[1]))), 'billing switcher: a member row');
  const al1 = await patchedImport('src/lib/account-lines.js', 'al-line', [['v = bucketView(quotaModel, bucket, estimate || null, now, { readAt });', 'v = { reading: bucket, est: estimate || null, display: { state: "read", resetAt: null } }; /* PATCHED */']]);
  if (al1) await red('account-lines limitsRead', lineLegs(al1), 'what an account can do now'); else ok('census RED account-lines limitsRead: the patched line exists', false);
  // the donut takes its bucket's reading instant since lane usage-two-rings (the cap ring hands `scopedFetchedAt || fetchedAt`) — same bypass
  const ma2 = await patchedImport('src/lib/manage-agents.js', 'ma-donut', [['const v = bucketView(quotaModel, x0, est0, now, { readAt });', 'const v = { reading: x0, est: est0 }; /* PATCHED */']]);
  if (ma2) await red('manage-agents donut', maLegs(ma2), 'donuts are three'); else ok('census RED manage-agents donut: the patched line exists', false);
  // the row's own countdown never waits for an instant that is behind it (usage-eta.js accountResetEta drops those; its own suite is test-usage-eta)
  { class AppM { } MA.installManageAgents(AppM, {}); const h = new AppM()._acctUsageHtml({ fetchedAt: OLD, fiveHour: { utilization: 0.99, resetsAt: nowS - 3 * 86400 }, sevenDay: { utilization: 0.95, resetsAt: nowS + 2 * 86400 } }, null); ok('roster: the row counts to the week\'s end, not to a five-hour limit that began again days ago', h.includes(`data-next-ms="${(nowS + 2 * 86400) * 1000}"`), h.slice(0, 80)); }
  // (3) B-2d35 (主开发's ruling 2026-11-19 22:23Z, B-87fd codexkey's law): THE CLAUDE AUTO VIEW NAMES THE ACCOUNT IT SHOWS — a
  // default set (an account, or a pool: its current member) ⇒ that account's OWN reading or «no reading yet», under its name;
  // NO default ⇒ the machine CLI login's reading under the plain label (Auto means the CLI login then). Five worlds, drawn by the
  // real meter; the account read from the Claude section's own title (its switcher's chips name every account); RED: an anchored
  // copy with the CLI login's fallback put back draws B's 90 % under A
  const nowS2d = Math.floor(Date.now() / 1000);
  const R2d = (u) => ({ fetchedAt: Date.now() - 60e3, fiveHour: { utilization: u, resetsAt: nowS2d + 7200 }, sevenDay: { utilization: u, resetsAt: nowS2d + 3 * 86400 } });
  const autoWorld = (UM, { def, cur = null, own = {}, linked = null }) => {
    for (const k of Object.keys(els)) delete els[k];
    class AppA { }
    UM.installUsageMeter(AppA, {});
    const app = new AppA();
    app.settings = { get: () => undefined };
    const ids = { A: 'sub-000000000106', B: 'sub-000000000107', P: 'pool-000000000102' };
    app._accounts = { accounts: [{ id: ids.A, backend: 'claude', type: 'subscription', name: 'Account A' }, { id: ids.B, backend: 'claude', type: 'subscription', name: 'Account B' },
      { id: ids.P, backend: 'claude', type: 'pooled', pooled: true, name: 'Pool one', members: [ids.A, ids.B], current: cur ? ids[cur] : null }], defaultAccountId: def ? ids[def] : null };
    app._accountUsage = Object.fromEntries(Object.entries(own).map(([k, u]) => [ids[k], R2d(u)]));
    app._rateLimit = R2d(0.9);   // the machine CLI login (account B): 90 %
    app._usageGlobal = { loggedIn: true, email: 'cli@example.invalid', ...(linked ? { accountId: ids[linked] } : {}) };
    app._usageAcctSel = 'auto'; app._usageEstimates = {}; app._codexAccountUsage = {};
    let err = null;
    try { app._renderUsage(); } catch (e) { err = e.message; }
    const pop = String(el('usage-popup').innerHTML || ''), bar = String(el('taskbar-usage').innerHTML || '');
    const cPop = (pop.split('<div class="usage-section-title">')[1] || '');
    const txt = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
    const title = txt(cPop).split(' Auto ')[0];
    const cBar = (bar.split('<div class="taskbar-usage-row">')[1] || '');
    return { err, title, pop: txt(cPop), n90: /90% used/.test(txt(cPop)) || /: 90%/.test(cBar), n40: /40% used/.test(txt(cPop)), none: /No usage captured yet/.test(txt(cPop)) };
  };
  const autoLegs = (UM) => {
    const w1 = autoWorld(UM, { def: 'A', own: { A: 0.4 } });
    const w2 = autoWorld(UM, { def: 'A' });
    const w3 = autoWorld(UM, { def: 'P', cur: 'A' });
    const w3b = autoWorld(UM, { def: 'P', cur: 'B', linked: 'B' });
    const w4 = autoWorld(UM, { def: null });
    return { w1, w2, w3, w3b, w4 };
  };
  const AW2d = autoLegs(UM);
  const showW = (w) => JSON.stringify(w && { err: w.err, title: w.title, n90: w.n90, n40: w.n40, none: w.none });
  ok('B-2d35 Claude Auto: a default ACCOUNT with its own reading — its name over ITS numbers (40 %), never the CLI login\'s 90 %', !AW2d.w1.err && gateOf(/Account A/.test(AW2d.w1.title)) && gateOf(AW2d.w1.n40) && !AW2d.w1.n90, showW(AW2d.w1));
  ok('B-2d35 Claude Auto: a default ACCOUNT with NO reading yet — its name and «no reading yet», never the CLI login\'s 90 % under it', !AW2d.w2.err && gateOf(/Account A/.test(AW2d.w2.title)) && gateOf(AW2d.w2.none) && !AW2d.w2.n90, showW(AW2d.w2));
  ok('B-2d35 Claude Auto: a POOL default right after a switch to A (no reading yet) — A\'s name and «no reading yet» (the plain label over the CLI login\'s numbers before)', !AW2d.w3.err && gateOf(/Account A/.test(AW2d.w3.title)) && gateOf(AW2d.w3.none) && !AW2d.w3.n90, showW(AW2d.w3));
  ok('B-2d35 Claude Auto: a POOL on B, the CLI login LINKED to B by email — B\'s name over that reading (it is B\'s own)', !AW2d.w3b.err && gateOf(/Account B/.test(AW2d.w3b.title)) && verdictOf(AW2d.w3b.n90), showW(AW2d.w3b));
  ok('B-2d35 Claude Auto: NO default — Auto means the CLI login: its 90 % under the plain «Claude» label, as before', !AW2d.w4.err && gateOf(/Claude/.test(AW2d.w4.title)) && !/Account [AB]/.test(AW2d.w4.title) && verdictOf(AW2d.w4.n90), showW(AW2d.w4));
  const umRed = await patchedImport('src/lib/usage-meter.js', 'claude-auto-fallback', [["      rl = !claudeDefId ? this._rateLimit : ((claudeDefKey && this._accountUsage?.[claudeDefKey]) || (claudeDefKey && gl.accountId === claudeDefKey ? this._rateLimit : null) || null);", "      rl = (claudeDefId && this._accountUsage?.[claudeDefId]) ? this._accountUsage[claudeDefId] : this._rateLimit;"]]);   // stale-pins: kept (the RED copy plants the release's fallback on purpose)
  const AW2dr = umRed ? autoLegs(umRed) : null;
  ok('B-2d35 RED: a copy with the CLI login\'s fallback put back draws B\'s 90 % under «Account A» (no reading of its own) — the legs see it', !!AW2dr && gateOf(/Account A/.test(AW2dr.w2.title)) && verdictOf(AW2dr.w2.n90), AW2dr ? showW(AW2dr.w2) : 'the patched line is not there');
  // B-2d35 small (round wfm9rn69h): a POOL default's note names what the view shows — the pool's CURRENT member, never «Default
  // account» (an account default keeps its note); RED: the release's note line in an anchored copy says «Default account» for the pool
  const poolNote = /current member · refreshes when you run it in a terminal session/, defNote = /Default account · refreshes when you run it in a terminal session/;
  ok('B-2d35 the POOL default\'s note says «The pool\'s current member · …», never «Default account»', gateOf(poolNote.test(AW2d.w3.pop)) && !defNote.test(AW2d.w3.pop), AW2d.w3.pop.slice(0, 300));
  ok('B-2d35 …an ACCOUNT default keeps «Default account · …»', gateOf(defNote.test(AW2d.w1.pop)) && !poolNote.test(AW2d.w1.pop), AW2d.w1.pop.slice(0, 300));
  const umNote = await patchedImport('src/lib/usage-meter.js', 'claude-pool-note', [["      if (defAcct) usageNote = claudeDefRow && claudeDefRow.type === 'pooled' ? t('The pool\\'s current member · refreshes when you run it in a terminal session') : t('Default account · refreshes when you run it in a terminal session');", "      if (defAcct) usageNote = t('Default account · refreshes when you run it in a terminal session');"]]); // stale-pins: kept — the RED plants the release's note line
  const wNoteRed = umNote ? autoWorld(umNote, { def: 'P', cur: 'A' }) : null;
  ok('B-2d35 RED (the note): the release\'s line says «Default account» for the pool — the leg sees it', !!wNoteRed && gateOf(defNote.test(wNoteRed.pop)) && !poolNote.test(wNoteRed.pop), wNoteRed ? wNoteRed.pop.slice(0, 200) : 'the patched line is not there');
  // r2047 (5): the CODEX pool default's note too — «The pool's current member · refreshes as its sessions run», never «Default account»
  const codexPoolWorld = (UM) => {
    for (const k of Object.keys(els)) delete els[k];
    class AppC { }
    UM.installUsageMeter(AppC, {});
    const app = new AppC();
    app.settings = { get: () => undefined };
    const ids = { A: 'cxs-000000000102', P: 'pool-000000000104' };
    app._accounts = { accounts: [{ id: ids.A, backend: 'codex', type: 'subscription', name: 'Account C' }, { id: ids.P, backend: 'codex', type: 'pooled', pooled: true, name: 'Pool two', members: [ids.A], current: ids.A }], defaultAccountId: null, defaultCodexAccountId: ids.P };
    app._accountUsage = {}; app._rateLimit = null; app._usageGlobal = {}; app._usageCodexGlobal = {};
    app._codexAccountUsage = { [ids.A]: R2d(0.3) };
    app._usageAcctSel = 'auto'; app._usageAcctSelCodex = 'auto'; app._usageEstimates = {};
    let err = null;
    try { app._renderUsage(); } catch (e) { err = e.message; }
    const txt = String(el('usage-popup').innerHTML || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
    return { err, txt };
  };
  const cw = codexPoolWorld(UM);
  ok('B-2d35 the CODEX pool default\'s note says «The pool\'s current member · refreshes as its sessions run», never «Default account» (r2047 (5))', !cw.err && gateOf(/current member · refreshes as its sessions run/.test(cw.txt)) && !/Default account · refreshes as its sessions run/.test(cw.txt), cw.err || cw.txt.slice(0, 300));
  const umCxNote = await patchedImport('src/lib/usage-meter.js', 'codex-pool-note', [["      if (defAcct) codexNote = codexDefRow && codexDefRow.type === 'pooled' ? t('The pool\\'s current member · refreshes as its sessions run') : t('Default account · refreshes as its sessions run');", "      if (defAcct) codexNote = t('Default account · refreshes as its sessions run');"]]); // stale-pins: kept — the RED plants the release's codex note line
  const cwr = umCxNote ? codexPoolWorld(umCxNote) : null;
  ok('B-2d35 RED (the codex note): the release\'s line says «Default account» for the codex pool — the leg sees it', !!cwr && verdictOf(/Default account · refreshes as its sessions run/.test(cwr.txt)), cwr ? cwr.txt.slice(0, 200) : 'the patched line is not there');
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6 })) ok(r.name, verdictOf(r.pass), r.detail);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
