#!/usr/bin/env node
// test-inbox-window-model — the For-you WINDOW's rules (docs/design-user-inbox-reply.md §9,
// 2026-09-27; the owner: long agent messages cannot be reviewed in the ~400 px popup).
// PURE src/lib/inbox-window-layout.js (imports nothing, DOM-free) as TABLES, each rule
// beside a patched copy of the module that breaks it (scripts/mutant-copy.mjs — outside
// the checkout), then the WIRING PINS (the window really calls every function; the popup's
// three ⤢ and the ⚙ row are the doors; the viewer modal is gone; every verb is THE model's):
//   ① nextSelection — the mail-client rule (next open below, else previous open above, else none)
//   ② holdSelection — the selection survives a broadcast / a filter while its row is listed
//   ③ paneMode      — one pane below NARROW_PX (the ONE threshold), unmeasured ⇒ keep, touch rows ≥ 36
//   ④ scopeRows     — tab · session scope (a key or a session's keys) · every filter term
//   ⑤ itemView      — the pane as STRUCTURE: meta words, chips, the reply verdict (fed the REAL
//                     replyButtonState), the action row, Copy's text; hostile strings verbatim
//   ⑧ readOnSight (lane inbox-fyi-mark-all) — an open notice that asks nothing is read by being read (NOTICE_READ_MS in
//      the pane, or ‹ back); one that offers a button (Check again, Show window…), chips, a card or a door never
//   ⑥ the patched-copy census (nothing written into src/)
//   ⑦ wiring pins + i18n + the ci.mjs row
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REL = 'src/lib/inbox-window-layout.js';
const SRC = fs.readFileSync(path.join(ROOT, REL), 'utf8');
const L = await import(pathToFileURL(path.join(ROOT, REL)).href);
const U = await import(pathToFileURL(path.join(ROOT, 'src/lib/user-todos-layout.js')).href);
let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + JSON.stringify(e) : '')); } };
const J = JSON.stringify;
const read = (f) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { return ''; } };
const M = mutantCopies('inbox-window-model', ROOT);
/** A patched copy of the PURE module with ONE named edit (the edit must apply). */
const mutant = async (tag, from, to) => {
  if (!SRC.includes(from)) { ok(false, `control ${tag}: the edit applies to the real module`, from); return null; }
  return import(pathToFileURL(M.write(REL, SRC.split(from).join(to), tag)).href);
};
const E = (id, { resolved = false, notice = false, key = 'claude:s1', text, detail = null, options = null } = {}) => ({ item: { id, sessionKey: key, text: text ?? id, detail, options, status: resolved ? 'done' : 'open', urgency: 'normal', createdAt: 1 }, resolved, notice, key });

console.log('imports nothing, DOM-free');
ok(!/^\s*(import|export)\s[^;]*\bfrom\s/m.test(SRC) && !/\brequire\(/.test(SRC) && !/\b(document|window)\./.test(SRC.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')), 'src/lib/inbox-window-layout.js imports nothing and touches no DOM');
ok(typeof L.NARROW_PX === 'number' && L.NARROW_PX >= 480 && L.NARROW_PX <= 800 && L.TOUCH_ROW_PX === 36 && J(L.TABS) === J(['actions', 'notices']), `the constants: NARROW_PX ${L.NARROW_PX}, TOUCH_ROW_PX 36, TABS actions|notices`);

console.log('① nextSelection — THE MAIL-CLIENT RULE');
const NEXT = [
  // [label, entries, resolvedId, want]
  ['the next open row below', [E('a'), E('b'), E('c')], 'b', 'c'],
  ['the last row ⇒ the previous open row above', [E('a'), E('b'), E('c')], 'c', 'b'],
  ['rows resolved in place are skipped (below)', [E('a'), E('b'), E('c', { resolved: true }), E('d')], 'b', 'd'],
  ['rows resolved in place are skipped (above)', [E('a'), E('b', { resolved: true }), E('c')], 'c', 'a'],
  ['nothing open left ⇒ null', [E('a', { resolved: true }), E('b'), E('c', { resolved: true })], 'b', null],
  ['the only row ⇒ null', [E('a')], 'a', null],
  ['the resolved row itself is skipped even while the list still shows it open (before the broadcast)', [E('a'), E('b')], 'a', 'b'],
  ['an id the list does not hold ⇒ the first open row', [E('a', { resolved: true }), E('b'), E('c')], 'zz', 'b'],
  ['…and none open ⇒ null', [E('a', { resolved: true })], 'zz', null],
  ['an empty list ⇒ null', [], 'a', null],
  ['a garbage list ⇒ null', null, 'a', null],
  ['groups are one flat display order (a notice row counts like any row)', [E('a', { key: 'k1' }), E('b', { key: 'k2', notice: true }), E('c', { key: 'k2' })], 'a', 'b'],
];
for (const [label, entries, id, want] of NEXT) ok(L.nextSelection(entries, id) === want, `${label} → ${J(want)}`, L.nextSelection(entries, id));
{
  const noNext = await mutant('next-first-open', 'for (let k = at + 1; k < list.length; k++) if', 'for (let k = at + 1; k < -1; k++) if');
  const takeResolved = await mutant('next-takes-resolved', 'for (let k = at + 1; k < list.length; k++) if (isOpenEntry(list[k]) &&', 'for (let k = at + 1; k < list.length; k++) if (');
  const rows = (m) => NEXT.filter(([, entries, id, want]) => m.nextSelection(entries, id) !== want).map(([label]) => label);
  ok(gateOf(noNext) && verdictOf(rows(noNext).includes('the next open row below')), `control: a copy without the "next below" leg picks the row ABOVE (${noNext ? rows(noNext).length : '?'} table rows red)`, noNext && rows(noNext));
  ok(gateOf(takeResolved) && verdictOf(rows(takeResolved).includes('rows resolved in place are skipped (below)')), `control: a copy that does not skip resolved rows selects a struck row (${takeResolved ? rows(takeResolved).length : '?'} table rows red)`, takeResolved && rows(takeResolved));
}

console.log('② holdSelection — the selection survives what does not remove its row');
const HOLD = [
  ['still listed and open ⇒ kept', [E('a'), E('b')], 'b', 'b'],
  ['still listed but resolved IN PLACE (another client\'s ✓) ⇒ kept — the reader is never moved', [E('a'), E('b', { resolved: true })], 'b', 'b'],
  ['no longer listed (filtered / purged) ⇒ the first OPEN row', [E('a', { resolved: true }), E('b'), E('c')], 'zz', 'b'],
  ['nothing selected ⇒ the first open row', [E('a'), E('b')], null, 'a'],
  ['nothing open ⇒ null (a struck row is never selected by itself)', [E('a', { resolved: true })], null, null],
  ['an empty list ⇒ null', [], 'a', null],
];
for (const [label, entries, id, want] of HOLD) ok(L.holdSelection(entries, id) === want, `${label} → ${J(want)}`, L.holdSelection(entries, id));
{
  const openOnly = await mutant('hold-open-only', 'if (selectedId != null && list.some((e) => idOf(e) === selectedId)) return selectedId;', 'if (selectedId != null && list.some((e) => idOf(e) === selectedId && !e.resolved)) return selectedId;');
  const bad = openOnly ? HOLD.filter(([, entries, id, want]) => openOnly.holdSelection(entries, id) !== want).map(([l]) => l) : [];
  ok(bad.length === 1 && verdictOf(/another client/.test(bad[0])), 'control: a copy that holds only OPEN rows moves the reader off an item another client resolved', bad);
}

console.log('③ paneMode — one pane or two');
const N = L.NARROW_PX;
const PANE = [
  [0, false, null], [NaN, false, null], [-5, false, null], [undefined, false, null],
  [390, false, { mode: 'single', rowMin: 0 }], [N - 1, false, { mode: 'single', rowMin: 0 }],
  [N, false, { mode: 'split', rowMin: 0 }], [1280, false, { mode: 'split', rowMin: 0 }],
  [390, true, { mode: 'single', rowMin: 36 }], [1280, true, { mode: 'split', rowMin: 36 }],
];
for (const [w, touch, want] of PANE) ok(J(L.paneMode(w, { touch })) === J(want), `paneMode(${w}, {touch: ${touch}}) → ${J(want)}`, L.paneMode(w, { touch }));
ok(J(L.paneMode(700)) === J({ mode: 'split', rowMin: 0 }), 'no options ⇒ not touch');
{
  const noSingle = await mutant('pane-never-single', "mode: w < NARROW_PX ? 'single' : 'split'", "mode: 'split'");
  const noHold = await mutant('pane-no-hold', 'if (!Number.isFinite(w) || w <= 0) return null;', '');
  const redS = noSingle ? PANE.filter(([w, touch, want]) => J(noSingle.paneMode(w, { touch })) !== J(want)).length : 0;
  const redH = noHold ? PANE.filter(([w, touch, want]) => J(noHold.paneMode(w, { touch })) !== J(want)).length : 0;
  ok(redS >= 3, `control: a copy with no narrow verdict keeps two panes on a phone (${redS} rows red)`);
  ok(redH >= 3, `control: a copy that judges an UNMEASURED window flips a minimized window to one pane (${redH} rows red)`);
}

console.log('③b viewAsMeasured — which of the two a window of one pane shows as its width is measured (row B-5418)');
{
  const VIEW = [
    ['a phone: a door named one item before the window had a width ⇒ that item', { mode: 'single', was: 'split', view: 'list', asked: 'a', selected: 'a' }, 'item'],
    ['…and its row is not the one selected any more ⇒ the list', { mode: 'single', was: 'split', view: 'list', asked: 'a', selected: 'b' }, 'list'],
    ['a phone: opened with no item named ⇒ the list, though a row is selected by itself', { mode: 'single', was: 'split', view: 'list', asked: null, selected: 'a' }, 'list'],
    ['one pane already, the item being read ⇒ it stays', { mode: 'single', was: 'single', view: 'item', asked: null, selected: 'a' }, 'item'],
    ['made wide ⇒ the list, for the day it gets narrow again', { mode: 'split', was: 'single', view: 'item', asked: null, selected: 'a' }, 'list'],
    ['two panes from the start, whoever was named ⇒ no choice to make', { mode: 'split', was: 'split', view: 'list', asked: 'a', selected: 'a' }, 'list'],
  ];
  for (const [label, o, want] of VIEW) ok(L.viewAsMeasured(o) === want, label, L.viewAsMeasured(o));
  const deaf = await mutant('view-hears-no-door', "asked && asked === selected ? 'item' : view", 'view'), any = await mutant('view-any-door', 'asked && asked === selected', 'selected');
  ok(gateOf(deaf) && deaf.viewAsMeasured(VIEW[0][1]) === 'list', 'control: a copy that hears no door leaves a phone on its list, one tap short of what was asked for (today\'s window)');
  ok(gateOf(any) && any.viewAsMeasured(VIEW[2][1]) === 'item', 'control: a copy that shows whatever row is selected never lets a phone see its list first');
  // WHICH ITEM COUNTS AS NAMED, by the window's own two functions: a door of this page, on a window of its own and on one that another device left (a phone has not measured it yet)
  const w = read('src/lib/inbox-window.js'), cut = (from, to) => { const a = w.indexOf(from), b = w.indexOf(to, a); return a < 0 || b < 0 ? null : w.slice(a, b + to.length); }, pending = cut('const applyPending = () => {', '\n  };\n'), show = cut('const show = ({ itemId: id = null', '\n  };\n'), begins = (/byDoor: ([^,\n]+),/.exec(w) || [])[1];
  const world = (text, syncId, spec = null) => new Function('viewAsMeasured', 'syncId', 'spec', `const root = { dataset: { view: 'list' } }, filter = {}, CSS = { escape: String }, list = { querySelector: () => null, focus() { } }, isNotice = () => false, model = { loaded: true, byId: (id) => ({ id, status: 'open', sessionKey: 's' }), keysFor: () => ['s'] };
    const st = { mode: 'split', measured: false, asked: null, byDoor: ${begins}, pendingItem: spec, selected: null, query: '', layout: null }, render = () => applyPending(); ${text}; render();
    return { show, measure: () => { root.dataset.view = viewAsMeasured({ mode: 'single', was: st.mode, view: root.dataset.view, asked: st.asked, selected: st.selected }); st.mode = 'single'; st.measured = true; st.asked = null; return root.dataset.view; } };`)(L.viewAsMeasured, syncId, spec);
  const seen = (text) => { const own = world(text, undefined, 'a'), left = world(text, 'w-1'), other = world(text, 'w-1', 'a'), again = world(text, 'w-1', 'b'); left.show({ itemId: 'a' }); again.show({ itemId: 'a' }); return [own, left, other, again].map((x) => x.measure()); };
  const text2 = pending && show && begins ? `${pending}${show}` : null, now = text2 ? seen(text2) : [], was = text2 && text2.split('!st.measured && st.byDoor').length === 2 ? seen(text2.replace('!st.measured && st.byDoor', '!st.measured && !syncId')) : [];
  ok(J(now) === J(['item', 'item', 'list', 'item']), 'a phone\'s door shows its item in a window of its own, and in one that another device left here; what the other device had named is not opened by itself', now);
  ok(J(was) === J(['item', 'list', 'list', 'list']), 'RED (only a window of its own hears its doors): one that another device left stays on its list', was);
}

console.log('③c boxInUse — the one word for a reply box in the person\'s hand: the tray\'s rows, the chat\'s cards and this window (row B-5418)');
{
  const ROW = 'src/lib/user-todos-row.js', at = 'export function boxInUse(box) {', src = read(ROW), from = src.indexOf(at), body = src.slice(from, src.indexOf('\n}\n', from) + 2).replace('export ', '');
  const judge = (text) => new Function('document', `${text}; return boxInUse;`)({ activeElement: 'the hand' });
  const box = ({ text = '', hand = false, has = [] } = {}) => ({ contains: (e) => hand && e === 'the hand', querySelector: (q) => (q === 'textarea' ? { value: text } : q.split(',').some((one) => has.includes(one.trim())) ? {} : null) });
  const USE = [['nothing in it and nobody there', {}, false], ['words', { text: 'x' }, true], ['the caret', { hand: true }, true], ['a picture', { has: ['.ut-reply-pic-item'] }, true], ['its microphone records', { has: ['.chat-voice-btn.recording'] }, true], ['what was spoken is being written down', { has: ['.chat-voice-btn.waiting'] }, true]];
  const real = from >= 0 ? judge(body) : () => null, mic = body.split(", .chat-voice-btn.waiting')").length === 2 ? judge(body.replace("!!box.querySelector('.chat-voice-btn.recording, .chat-voice-btn.waiting')", 'false')) : null;
  for (const [label, o, want] of USE) ok(real(box(o)) === want, `${label} ⇒ ${want ? 'in use' : 'free to go'}`);
  ok(real(null) === false && gateOf(mic) && mic(box(USE[4][1])) === false && mic(box(USE[1][1])) === true, 'control: a copy that does not ask the microphone takes the box from somebody who is speaking into it');
  const w = read('src/lib/inbox-window.js'), v = read('src/lib/voice-input.js');
  ok(gateOf(/\(boxInUse\(c\.reply\) \|\| /.test(w)) && gateOf(/btn\.className = chat \? '[^']*' : 'voice-btn chat-voice-btn';/.test(v)) && gateOf(/classList\.toggle\('recording', /.test(v)) && verdictOf(/classList\.toggle\('waiting', /.test(v)), 'the window asks the same word, and the microphone wears the two it reads');
}

console.log('④ scopeRows — the list the left pane shows');
const ROWS = [
  E('a1', { key: 'claude:s1', text: 'Deploy the API?', detail: 'staging first' }),
  E('a2', { key: 'webui:w1', text: 'Pick a colour', options: ['Teal', 'Amber'] }),
  E('n1', { key: 'accounts', text: 'Login ends in 20 h', notice: true }),
  E('a3', { key: 'claude:s2', text: 'Rename the column?', resolved: true }),
];
const ids = (r) => r.map((e) => e.item.id);
const SCOPE = [
  ['tab actions ⇒ no notice rows, order kept', { tab: 'actions' }, ['a1', 'a2', 'a3']],
  ['tab notices ⇒ only notice rows', { tab: 'notices' }, ['n1']],
  ['no tab ⇒ both', {}, ['a1', 'a2', 'n1', 'a3']],
  ['a session key', { tab: 'actions', sessionKey: 'claude:s1' }, ['a1']],
  ['a session\'s KEYS (its <backend>:<id> and its webui:<id> twin)', { tab: 'actions', sessionKey: ['claude:s1', 'webui:w1'] }, ['a1', 'a2']],
  ['an empty key list ⇒ every session', { tab: 'actions', sessionKey: [] }, ['a1', 'a2', 'a3']],
  ['a query term, case-insensitive, in the detail', { query: 'STAGING' }, ['a1']],
  ['EVERY term must match (AND)', { query: 'deploy staging' }, ['a1']],
  ['…a term that does not match drops the row', { query: 'deploy colour' }, []],
  ['an option label is searchable', { query: 'amber' }, ['a2']],
  ['whitespace only ⇒ no filter', { query: '   ' }, ['a1', 'a2', 'n1', 'a3']],
  ['resolved rows are filtered like any row', { query: 'rename' }, ['a3']],
];
for (const [label, opts, want] of SCOPE) ok(J(ids(L.scopeRows(ROWS, opts))) === J(want), `${label} → ${J(want)}`, ids(L.scopeRows(ROWS, opts)));
ok(J(ids(L.scopeRows(ROWS, { query: 'agent-words', textOf: (i) => (i.id === 'a2' ? 'the agent-words the device reads' : '') }))) === J(['a2']), 'textOf is the caller\'s words (the device\'s own t() of an i18n item, the session\'s display name)');
ok(J(L.scopeRows(null, {})) === '[]' && J(ids(L.scopeRows([null, { item: null }, ROWS[0]], {}))) === J(['a1']), 'garbage entries are skipped');
{
  const anyTerm = await mutant('scope-any-term', 'if (!terms.every((w) => hay.includes(w))) return false;', 'if (!terms.some((w) => hay.includes(w))) return false;');
  const bad = anyTerm ? SCOPE.filter(([, opts, want]) => J(ids(anyTerm.scopeRows(ROWS, opts))) !== J(want)).map(([l]) => l) : [];
  ok(bad.length === 1 && verdictOf(/does not match drops/.test(bad[0])), 'control: a copy that ORs the terms lets a half-matching row through', bad);
  const noScope = await mutant('scope-no-session', 'if (ks.size && !ks.has(e.item.sessionKey)) return false;', '');
  const bad2 = noScope ? SCOPE.filter(([, opts, want]) => J(ids(noScope.scopeRows(ROWS, opts))) !== J(want)).map(([l]) => l) : [];
  ok(bad2.length === 2, 'control: a copy without the session scope lists every session\'s rows under "this session"', bad2);
}

console.log('④b rowPreview — the list row\'s one-line cut of a detail (lane foryou-honest P1-2: never a strip that eats `__tests__/`; lane ui-language: a leading heading / quote mark and backtick pairs dropped)');
const PREV = [
  ['the first non-blank line, its marks kept', '\n\nMARK — **please review before Friday.**\nsecond line', 160, 'MARK — **please review before Friday.**'],
  ['THE STRESS ROW: an agent\'s `__tests__/` stays (the strip read «B tests__/» — the option the agent did not write)', 'A test/（现有）；B __tests__/', 160, 'A test/（现有）；B __tests__/'],
  ['a heading mark at the line\'s start is dropped (lane ui-language, 主开发 2026-11-13: the LIST subtitle drops leading marks; the pane stays as written)', '## The plan', 160, 'The plan'],
  ['…a list mark', '- first, the dry run', 160, '- first, the dry run'],
  ['…a quote mark and a backtick pair are dropped too', '> run `npm test` first', 160, 'run npm test first'],
  ['snake_case stays words', 'rename user_id to owner_id', 160, 'rename user_id to owner_id'],
  ['__emphasis__ marks stay (the pane is no markdown either)', 'this is __really__ urgent', 160, 'this is __really__ urgent'],
  ['a dunder INSIDE an identifier stays (the r0 preview printed window.xss)', '</div><img src=y onerror=window.__xss=3>', 160, '</div><img src=y onerror=window.__xss=3>'],
  ['cut at max with an ellipsis', 'x'.repeat(50), 20, 'x'.repeat(19) + '…'],
  ['nothing ⇒ empty', null, 160, ''],
];
for (const [label, d, max, want] of PREV) ok(L.rowPreview(d, max) === want, `${label} → ${J(want)}`, L.rowPreview(d, max));
{
  // RED CONTROL = the base's rule put back (it dropped the markdown marks a one-liner "should not show")
  const base = await mutant('preview-base-strip', "const plain = (String(detail || '').split('\\n').find((l) => l.trim()) || '').trim().replace(/^(?:#{1,6}|>)\\s+/, '').replace(/`([^`\\n]+)`/g, '$1');",   // lane ui-language: the line now also drops a leading mark
    "const line = String(detail || '').split('\\n').find((l) => l.trim()) || ''; const plain = line.replace(/\\*\\*|`/g, '').replace(/(^|[\\s(])__(?=\\S)|(?<=\\S)__(?=[\\s).,;:!?]|$)/g, '$1').replace(/^\\s*(?:#{1,6}|>|[-*+]|\\d+[.)])\\s+/, '').trim();");
  const red = base ? PREV.filter(([, d, max, want]) => base.rowPreview(d, max) !== want).map(([l]) => l) : [];
  // lane ui-language: the list row now drops a leading heading / quote mark too — the base agrees on those two rows, so ≥ 4 red
  ok(red.length >= 4 && gateOf(red.some((l) => /THE STRESS ROW/.test(l))) && base.rowPreview('A test/（现有）；B __tests__/', 160) === 'A test/（现有）；B tests__/', `RED CONTROL: the base's strip turns the agent's \`B __tests__/\` into «B tests__/» (${red.length} rows red)`, red);
}

console.log('⑤ itemView — the pane as STRUCTURE (fed the REAL replyButtonState)');
const tt = (s, p) => (p ? s.replace(/\{(\w+)\}/g, (_, k) => (p[k] != null ? String(p[k]) : `{${k}}`)) : s);
const T = (s, p) => '«' + tt(s, p) + '»'; // a marking t(): every word the pane shows must come through it
const chat = { live: true, mode: 'chat', remoteState: null, turn: 'idle' };
const ctx = (item, extra = {}) => ({
  t: T, words: item.text, detail: item.detail || '', name: 'my session', origin: { origin: 'agent', label: 'Agents' }, notice: item.kind === 'notice',
  reply: U.replyButtonState(item, extra.fact === undefined ? chat : extra.fact), ago: (ts) => `ago(${ts})`, expires: (ts) => (ts ? `exp(${ts})` : ''), resolvedBy: (by) => (by ? `by(${by})` : ''), ...extra,
});
const it = (x = {}) => ({ id: 'ut-1', sessionKey: 'claude:s1', text: 'Ship it?', detail: 'line one\n\nline two', urgency: 'high', kind: 'action', options: null, reply: null, status: 'open', createdAt: 100, resolvedAt: null, resolvedBy: null, ...x });
{
  const v = L.itemView(it({ options: ['Yes', 'No'] }), ctx(it({ options: ['Yes', 'No'] })));
  ok(J(v.actions) === J(['reply', 'done', 'dismiss', 'copy']) && gateOf(v.reply.show) && gateOf(v.reply.enabled) && v.reply.why === '', 'an open ask of a live chat session ⇒ Reply · Mark done · Dismiss · Copy, the box enabled', v);
  ok(J(v.options) === J([{ idx: 0, label: 'Yes' }, { idx: 1, label: 'No' }]), 'its option chips, addressed by INDEX');
  ok(J(v.meta) === J([{ kind: 'urgency', text: '«high»' }, { kind: 'age', text: 'ago(100)' }, { kind: 'origin', text: '«Agents»' }]), 'the meta words: urgency (t), age (the injected word), the producer (t of its label) — in that order', v.meta);
  ok(v.title === 'Ship it?' && v.detail === 'line one\n\nline two' && v.name === 'my session' && v.status === 'open' && v.urgency === 'high' && !v.resolved, 'title / detail / name verbatim, open, high');
  ok(v.copy === 'Ship it?\n\nline one\n\nline two', 'Copy = the title + the WHOLE detail', v.copy);
}
{
  const item = it();
  const v = L.itemView(item, ctx(item, { fact: null }));
  // lane inbox-reply-dead-session: `enabled` is the VERDICT (a direct send would be refused) — the window draws the box
  // TYPEABLE all the same (replyBoxView, §⑦'s wiring pins) and its send reopens the conversation
  ok(gateOf(v.reply.show) && !v.reply.enabled && v.reply.why === 'This conversation has ended — sending reopens it with this reply as its first message' && J(v.actions) === J(['reply', 'done', 'dismiss', 'copy']), 'a stopped session ⇒ the box is DRAWN with the verdict\'s sentence: the conversation ended, the send reopens it (the real verdict)', v.reply);
  const term = L.itemView(item, ctx(item, { fact: { live: true, mode: 'terminal' } }));
  ok(!term.reply.enabled && term.reply.why === 'Terminal session — reply in its window', 'a terminal session ⇒ the verdict refuses a direct send, "reply in its window" said', term.reply);
}
{
  const note = it({ sessionKey: 'accounts', kind: 'notice', expiresAt: 5000, text: 'Login ends' });
  const v = L.itemView(note, ctx(note, { origin: { origin: 'login', label: 'Login expiry' } }));
  ok(!v.reply.show && v.reply.why === '' && J(v.actions) === J(['done', 'dismiss', 'copy']) && J(v.options) === '[]', 'a notice not from a session (no_session) ⇒ no box, no chips, and NO sentence (noise on every notice)', v);
  ok(J(v.meta) === J([{ kind: 'notice', text: '«notice»' }, { kind: 'age', text: 'ago(100)' }, { kind: 'expires', text: 'exp(5000)' }, { kind: 'origin', text: '«Login expiry»' }]) && v.urgency === '', 'its meta: notice · age · expires · the producer', v.meta);
  const card = it({ action: { type: 'helper-ask', requestId: 'r1' } });
  const vc = L.itemView(card, ctx(card));
  ok(!vc.reply.show && vc.reply.why === U.replyButtonState(card, chat).why && gateOf(/conversation’s card/.test(vc.reply.why)) && vc.reply.code === 'card_item', 'a helper\'s ask (card_item) ⇒ no box, the pane SAYS where it is answered, and the view keeps the CODE (the parked ask\'s door is drawn off it — lane ui-needs-a-button)', vc.reply);
  const job = it({ jobId: 'job-1' });
  ok(gateOf(/job panel/.test(L.itemView(job, ctx(job)).reply.why)) && !L.itemView(job, ctx(job)).reply.show, 'a Background Work item ⇒ no box, "answer it in the job panel"');
}
{
  const done = it({ status: 'done', resolvedBy: 'reply', resolvedAt: 900, reply: { text: 'x'.repeat(300), at: 900 }, options: ['Yes', 'No'] });
  const v = L.itemView(done, ctx(done));
  ok(J(v.actions) === J(['reopen', 'copy']) && !v.reply.show && J(v.options) === '[]' && gateOf(v.resolved) && v.status === 'done', 'a resolved item ⇒ Reopen · Copy only; no box, no chips', v);
  ok(v.replied === 'x'.repeat(300), 'the WHOLE reply (a row shows 80 chars)', v.replied && v.replied.length);
  ok(J(v.meta) === J([{ kind: 'status', text: '«done»' }, { kind: 'by', text: 'by(reply)' }, { kind: 'age', text: 'ago(100)' }, { kind: 'resolved-at', text: 'ago(900)' }, { kind: 'origin', text: '«Agents»' }]), 'its meta: done · by your reply · filed · resolved', v.meta);
  ok(verdictOf(v.copy.endsWith('\n\n---\n\n«You replied: ' + 'x'.repeat(300) + '»')), 'Copy carries the reply too');
  const two = it({ status: 'done', resolvedBy: 'reply', resolvedAt: 900, reply: { text: 'the second', at: 950, before: [{ text: 'the first', at: 900, pictures: 1 }] } }), v2 = L.itemView(two, ctx(two));
  ok(v2.youSaid === '«You replied: the first · «1 picture(s)»»\n«You replied: the second»' && v2.replied === 'the second' && verdictOf(v2.copy.endsWith('\n\n---\n\n' + v2.youSaid)) && v.youSaid === '«You replied: ' + 'x'.repeat(300) + '»' && L.itemView(it(), ctx(it())).youSaid === '', 'answered twice (row B-5418) ⇒ both lines, the earliest first, in the pane and in the copy; answered once ⇒ the one line as ever; not answered ⇒ none', v2);
  const dis = it({ status: 'dismissed', resolvedAt: 5 });
  ok(L.itemView(dis, ctx(dis)).meta[0].text === '«dismissed»' && L.itemView(dis, ctx(dis)).status === 'dismissed', 'a dismissed item says dismissed');
  const inPlace = it();
  ok(J(L.itemView(inPlace, ctx(inPlace, { resolved: true })).actions) === J(['reopen', 'copy']), 'the ENTRY\'s resolved view wins (a row resolved in place before the item object says so)');
}
{
  // row B-5418: the question closes under the person's hand (`inHand`: words, a picture or the caret in its box) — another device, its own conversation or whoever leads the team ended it
  const held = (M, x = {}, more = {}) => { const o = it({ status: 'done', resolvedBy: 'agent', resolvedAt: 900, options: ['Yes', 'No'], ...x }); return M.itemView(o, ctx(o, { inHand: true, ...more })); };
  const v = held(L);
  ok(gateOf(v.reply.show) && gateOf(v.resolved) && v.status === 'done' && J(v.actions) === J(['reply', 'reopen', 'copy']) && J(v.options) === '[]', 'a question that is over while its box is in the hand ⇒ the box and its Reply stay, beside Reopen · Copy; it is over all the same, and has no chips', v);
  ok(v.reply.over === '«done» · by(agent)', '…and above the box stands the record\'s own word: that it is done, and by whom', v.reply);
  const led = held(L, { resolvedBy: 'lead', leadAnswer: { name: 'Lead', text: 'Take the new one.' } }), long = held(L, { resolvedBy: 'lead', leadAnswer: { name: 'Lead', text: 'x'.repeat(900) } });
  ok(led.reply.over === '«done» · by(lead) · Take the new one.' && long.reply.over === '«done» · by(lead) · ' + 'x'.repeat(200) + '…', 'whoever leads answered ⇒ what was said stands there too, its first 200 characters', [led.reply.over, long.reply.over.length]);
  const ended = held(L, {}, { fact: null });
  ok(gateOf(ended.reply.show) && !ended.reply.enabled && gateOf(/sending reopens it/.test(ended.reply.why)) && ended.reply.over === '«done» · by(agent)', 'its conversation ended as well ⇒ both are said: the question is over, and a send reopens the conversation', ended.reply);
  const app = held(L, { action: { type: 'app-install', id: 'p1' }, card: { state: 'done' } }, { reply: { show: true, enabled: true, why: '' } });
  ok(gateOf(app.reply.show) && app.actions[0] === 'reply', 'an app\'s card that is over keeps the words in the hand too', app);
  const none = held(L, { action: { type: 'helper-ask', requestId: 'r1' } }), free = held(L, {}, { inHand: false }), open = L.itemView(it(), ctx(it(), { inHand: true }));
  ok(!none.reply.show && J(none.actions) === J(['reopen', 'copy']) && !free.reply.show && J(free.actions) === J(['reopen', 'copy']), 'an item that has no box gets none, and a box in nobody\'s hand goes with its question', [none.reply, free.reply]);
  ok(gateOf(open.reply.show) && open.reply.over === undefined && J(open.actions) === J(['reply', 'done', 'dismiss', 'copy']), 'an open question reads as it always did, whoever holds its box', open);
  const gone = await mutant('box-goes-with-its-question', 'const late = resolved && !!ctx.inHand && !!rs.show;', 'const late = false;');
  ok(gateOf(gone) && !held(gone).reply.show && J(held(gone).actions) === J(['reopen', 'copy']), 'control: a copy whose box goes with its question takes the half-written words out of sight, and their Reply with them (today\'s window)');
  const mute = await mutant('late-says-nothing', "m.kind === 'status' || m.kind === 'by'", 'false');
  ok(gateOf(mute) && held(mute).reply.over === '', 'control: a copy that says nothing above the box leaves the person writing to a question that is over');
}
{
  const rc = it({ action: { type: 'reset-credit', accountKey: 'acct-1', sessionId: 'w1' } });
  const v = L.itemView(rc, ctx(rc, { fact: null }));
  ok(gateOf(v.actions.includes('producer')) && J(v.producer) === J({ type: 'reset-credit', accountKey: 'acct-1', sessionId: 'w1' }), 'a reset-credit ask ⇒ the producer\'s action (its facts, not a verb)', v);
  const unknown = it({ action: { type: 'something-new', accountKey: 'a' } });
  ok(!L.itemView(unknown, ctx(unknown)).actions.includes('producer'), 'an action type this client does not own ⇒ no button');
}
{
  const H = '<img src=x onerror=window.__xss=1>';
  const hostile = it({ text: H, detail: '</div><script>1</script>', options: ['"><svg onload=1>'] });
  const v = L.itemView(hostile, ctx(hostile, { name: '<b>n</b>' }));
  ok(v.title === H && v.detail === '</div><script>1</script>' && v.options[0].label === '"><svg onload=1>' && v.name === '<b>n</b>', 'hostile strings pass VERBATIM (structure, not markup — the painter escapes: textContent / the escaping markdown renderer)');
}
{
  // the verify round (2026-09-27): a RESOLVED item's snapshot carries a 300-char preview — the pane says so while the rest loads, and names a failure
  const prev = it({ detail: 'p'.repeat(300), detailTruncated: true });
  ok(L.itemView(it(), ctx(it())).cut === null && L.itemView(it(), ctx(it(), { detailState: 'whole' })).cut === null, 'a whole detail ⇒ no cut sentence');
  const loading = L.itemView(prev, ctx(prev, { detailState: 'loading' }));
  ok(!!loading.cut && loading.cut.state === 'loading' && loading.cut.text === '«Showing the first 300 characters — loading the rest…»', 'a previewed detail while the rest loads ⇒ "Showing the first 300 characters — loading the rest…" (through t)', loading.cut);
  const failed = L.itemView(prev, ctx(prev, { detailState: 'failed', loadError: 'server unreachable' }));
  ok(!!failed.cut && failed.cut.state === 'failed' && failed.cut.text === '«Could not load the rest of the text: server unreachable»', 'a failed load names its reason under the text (never silent)', failed.cut);
  ok(L.itemView(prev, ctx(prev, { detailState: 'garbage' })).cut === null && verdictOf(loading.copy.endsWith('p'.repeat(300))), 'an unknown state reads as whole; Copy carries what the pane holds (the window loads the rest before copying)');
  const noCut = await mutant('view-no-cut', "const cut = state === 'whole' ? null", "const cut = null; const _cutUnused = state === 'whole' ? null");
  ok(!!noCut && noCut.itemView(prev, ctx(prev, { detailState: 'loading' })).cut === null, 'control: a copy without the cut sentence shows 300 chars as if they were all');
}
{
  const resolvedOffers = await mutant('view-resolved-offers-done', "const actions = resolved ? [...(late ? ['reply'] : []), 'reopen', 'copy']", "const actions = resolved ? ['reopen', 'done', 'copy']");
  const done = it({ status: 'done' });
  ok(gateOf(resolvedOffers) && J(resolvedOffers.itemView(done, ctx(done)).actions) !== J(['reopen', 'copy']), 'control: a copy that offers Mark done on a resolved item fails the resolved row');
  const noiseNote = await mutant('view-no-session-noise', "why: rs.code && rs.code !== 'no_session' ? String(rs.why || '') : ''", "why: String(rs.why || '')");
  const note = it({ sessionKey: 'accounts', kind: 'notice' });
  ok(gateOf(noiseNote) && noiseNote.itemView(note, ctx(note)).reply.why !== '', 'control: a copy without the no_session rule prints "nothing to reply to" on every notice');
}

console.log('⑧ readOnSight — a notice that asks nothing is read by being read (lane inbox-fyi-mark-all)');
{
  const n = (x = {}) => ({ id: 'ut-n', sessionKey: 'accounts', kind: 'notice', origin: 'spend', status: 'open', text: 'fyi', ...x });
  const T = [
    [n(), true, 'an open notice with nothing to press'],
    [n({ urgency: 'urgent' }), true, '…urgent or not (a notice asks nothing)'],
    [n({ action: { type: 'browser-floor-check' } }), false, 'a notice with a producer button (Check again) — resolving it mid-read would take the button away'],
    [n({ action: { type: 'desktop-app-notify', appId: 'a' } }), false, '…Show window'],
    [n({ options: ['ok', 'later'] }), false, 'a notice with option chips'],
    [n({ options: [] }), true, '…an EMPTY options array is no chip'],
    [n({ card: { state: 'done' } }), false, 'a notice with a card'],
    [n({ open: { kind: 'plugin-settings', plugin: 'x' } }), false, 'a notice whose press opens a place (a door)'],
    [n({ status: 'done' }), false, 'a notice already read'],
    [n({ status: 'dismissed' }), false, '…or dismissed'],
    [n({ kind: 'action' }), false, 'an ASK is never read for the person'],
    [n({ kind: undefined }), false, '…nor an item without a kind (an ask)'],
    [null, false, 'null-safe'],
  ];
  for (const [it, want, m] of T) ok(L.readOnSight(it) === want, `${want ? 'READ' : 'kept'}: ${m}`, it);
  ok(L.NOTICE_READ_MS === 1500, 'NOTICE_READ_MS = 1.5 s — arrowing past a row reads nothing, opening one does', L.NOTICE_READ_MS);
  // CONTROL: the button guard dropped ⇒ the Check again notice would be read under the reader's pointer ⇒ RED here
  const Mx = await mutant('read-any-notice', '&& !i.action && ', '&& ');
  ok(gateOf(Mx) && Mx.readOnSight(n({ action: { type: 'browser-floor-check' } })) === true && L.readOnSight(n({ action: { type: 'browser-floor-check' } })) === false, 'CONTROL: without its button guard the rule reads a notice that offers Check again — the table above goes red on that copy');
}

console.log('⑥ the patched copies live outside the checkout');
for (const row of copiesCensus(M.files, M.dir, ROOT, { minCopies: 12, label: '⑥ ' })) ok(verdictOf(row.pass), row.name, row.detail);

console.log('⑦ wiring pins — the window really calls every rule; the doors; THE model\'s verbs');
{
  const w = read('src/lib/inbox-window.js');
  ok(gateOf(/import \{ TABS, nextSelection, holdSelection, paneMode, viewAsMeasured, scopeRows, rowPreview, itemView, readOnSight, NOTICE_READ_MS \} from '\.\/inbox-window-layout\.js';/.test(w)) && verdictOf(/const sub = rowPreview\(model\.detailOf\(i\), 160\);/.test(w)), 'inbox-window.js imports the seven rules + TABS from the PURE module (the row\'s cut form is rowPreview)');
  ok(gateOf(/const next = nextSelection\(st\.display, id\);/.test(w)) && gateOf(/if \(await model\.setStatus\(id, a === 'done' \? 'done' : 'dismissed', \{ shown \}\)\) advance\(id\);/.test(w)) && verdictOf(/if \(ok && wasOpen\) advance\(c\.id\);/.test(w)),
    'the mail-client rule runs after THIS client\'s Mark done / Dismiss succeeded and after a reply that resolved an OPEN item');
  ok(verdictOf(/st\.selected = holdSelection\(st\.display, st\.selected\);/.test(w)), 'every render holds the selection through holdSelection');
  ok(gateOf(/const m = paneMode\(root\.clientWidth, \{ touch \}\);/.test(w)) && gateOf(/if \(!m\) return;/.test(w)) && gateOf(/root\.classList\.toggle\('iw-single', m\.mode === 'single'\)/.test(w)) && verdictOf(/--iw-row-min/.test(w)), 'the pane mode is paneMode over the MEASURED width (unmeasured ⇒ kept), a class + the touch row floor');
  ok(gateOf(/scopeRows\(entries, \{ sessionKey: keys, query: st\.query, tab: st\.tab, textOf \}\)/.test(w)) && verdictOf(/const keys = st\.scopeKey \? model\.keysFor\(st\.scopeKey\) : null;/.test(w)), 'the list is scopeRows over the tab, the SESSION\'S keys (model.keysFor) and the filter');
  ok(gateOf(/itemView\(it, \{/.test(w)) && verdictOf(/reply: model\.replyState\(it\)/.test(w)), 'the pane is itemView fed THE model\'s reply verdict');
  ok(gateOf(/st\.layout = st\.layout \? nextLayout\(st\.layout, todos\) : openLayout\(sortGroups\(todos\.open\)\);/.test(w)) && gateOf(/splitNotices\(entriesFor\(layout, todos\)/.test(w)) && verdictOf(/noticeGroups\(ns, 'all', \{ prev: st\.noticeOrder \}\)/.test(w)),
    'the list is the popup\'s order: sortGroups → openLayout, nextLayout on every broadcast (resolved rows keep their slot), splitNotices, noticeGroups');
  const panel = read('src/lib/user-todos-panel.js');
  ok(gateOf(/const gs = sortGroups\(todos\.open\);/.test(panel)) && gateOf(/layout = layout \? nextLayout\(layout, todos\) : openLayout\(gs\);/.test(panel)) && !/const gs = \[\.\.\.groups\.entries\(\)\]\.sort/.test(panel), '…the SAME sortGroups the popup lays out by (moved out of the panel — one implementation)');
  ok(gateOf(/reconcileKeyed\(box, entries, \{/.test(w)) && gateOf(/reconcileKeyed\(container, entries, \{/.test(panel)) && verdictOf(/export function reconcileKeyed\(/.test(read('src/lib/user-todos-row.js'))), 'rows are keyed and patched in place by THE reconciler both surfaces use');
  // the verbs: every one THE model's (the same routes the popup calls) — the window has no fetch of its own
  ok(gateOf(/model\.setStatus\(id, 'open', \{ shown \}\)/.test(w)) && gateOf(/model\.postReply\(c\.id, body, \{ shown \}\)/.test(w)) && gateOf(/model\.runAction\(it\)/.test(w)) && gateOf(/model\.jump\(it\.sessionKey, it\)/.test(w)) && !/fetchJson|fetch\(/.test(w),
    'every verb is THE model\'s (setStatus / postReply / runAction / jump); the window holds no fetch of its own');
  const acts = read('src/lib/user-todos-actions.js');
  ok(gateOf(/export function inboxModel\(app\) \{\s*if \(app\._inboxModel\) return app\._inboxModel;/.test(acts)) && gateOf(/const model = inboxModel\(app\);/.test(panel)) && verdictOf(/const model = inboxModel\(app\);/.test(w)), 'ONE model per app, memoized — the popup and the window share it');
  ok(gateOf(/model\.on\('todos', \(\) => render\(\), \{ signal \}\)/.test(w)) && gateOf(/model\.on\('live', \(\) => \{/.test(w)) && verdictOf(/model\.on\('status', \(\) => patchBoardPane\(\), \{ signal \}\)/.test(w)), 'the window follows the three broadcasts (todos / live / status) and unsubscribes with its own listener signal');
  // the reply box keeps its node across broadcasts; Enter / Ctrl+Enter send, Shift+Enter is a newline, Esc returns to the list
  ok(gateOf(/if \(!st\.cur \|\| st\.cur\.id !== id\) \{/.test(w)) && gateOf(/if \(e\.key === 'Enter' && !e\.shiftKey && !e\.isComposing && e\.keyCode !== 229\) \{ e\.preventDefault\(\); sendReply\(ta\.value\); \}/.test(w))
    && gateOf(/if \(e\.key === 'Escape' && !e\.isComposing\) \{/.test(w)) && gateOf(/e\.key === 'ArrowDown' \|\| e\.key === 'j'/.test(w)) && verdictOf(/e\.key === 'ArrowUp' \|\| e\.key === 'k'/.test(w)), 'the pane is rebuilt only when the selected id changes (a typed reply survives); the keys: ↑/↓ j/k · Enter · Esc · (Ctrl/Cmd+)Enter');
  // XSS: item strings are TEXT; markdown through the escaping renderer + sanitizeHtml (src/lib/safe-html.js); the only innerHTML writes are those two
  const inner = [...w.matchAll(/\.innerHTML\s*=\s*([^;]+);/g)].map((m) => m[1].trim());
  // design 009: + an app install's ONE card — THE row renderer's escaped HTML (every hole escHtml'd or a closed value: scripts/test-app-card.mjs §5)
  // lane foryou-honest (P1-2): the words are THE tray's renderer (user-todos-row.js wordsHtml — every segment escaped), never markdown
  // lane wake-approve-card r7: + the vault-run card's FACTS — THE row renderer's escaped HTML (every value escHtml'd, an unknown code monospace: test-wake-approve-card ⑮)
  ok(J(inner) === J(['wordsHtml(src, { whole })', 'icon', 'runFactsHtml(it, t, { buttons: false })', 'appCardHtml(it, t, { lang: resolveLang(), resolved: v.resolved, buttons: false })', 'apiMoreHtml(it, t)']) && gateOf(/import \{[^}]*\bwordsHtml\b[^}]*\} from '\.\/user-todos-row\.js';/.test(w)) && !/from 'marked'/.test(w) && !/\bmdInto\(/.test(w) && verdictOf(/b\.append\(mk\('span', 'iw-act-label', label\)\)/.test(w)),
    'XSS: exactly five innerHTML writes — THE tray\'s escaped words (wordsHtml: plain text + its links, every segment escaped — no markdown since lane foryou-honest), a UI_ICONS constant, the run card\'s escaped facts (r7), an install card\'s escaped HTML (design 009) and the cut and the lines of a storage\'s command (THE row renderer\'s, every value escaped: test-card-grammar ⑤b); every other item string is textContent', inner);
  ok(!/<a\b|createElement\('a'\)/.test(w) && verdictOf(/if \(tg\.open === 'url' \|\| tg\.open === 'mail'\) \{ window\.open\(tg\.href, '_blank', 'noopener'\); return true; \}/.test(acts)), 'a link in an item opens beside the workspace, never in place of it (the pane draws no <a>: a link is a .fy-link span — THE model\'s openLink opens a new tab)');
  // the window type + the doors
  ok(gateOf(/registerWindowType\(\{\s*type: 'inbox', label: 'For you', singleton: true, icon: ICON,\s*action: 'openInbox',/.test(w)) && verdictOf(/app\.openInbox\(\{ itemId: spec && spec\.itemId, sessionKey: spec && spec\.sessionKey, syncId \}\)/.test(w)), "registered: type 'inbox', singleton, openSpec action 'openInbox' replayed with its itemId / sessionKey / syncId");
  ok(verdictOf(/app\.wm\.revealWindow\(id, \{ replay: !!syncId \}\);\s*if \(!syncId && w\._inbox\) w\._inbox\.show\(\{ itemId, sessionKey, scope: wantScope \}\);/.test(w)), 'an open window is REVEALED (a replay only raises) and re-pointed by a user\'s door, never by a replay');
  ok(verdictOf(/openInbox\(opts\) \{ return openInboxWindow\(this, opts \|\| \{\}\); \}/.test(read('src/lib/app.js'))), 'app.openInbox is THE door (app.js)');
  ok(gateOf(/if \(e\.target\.closest\('\.ut-tabs > \.ut-open-win'\)\) \{ hidePopup\('open-win'\); app\.openInbox\(\{ scope: 'all' \}\); return; \}/.test(panel)) && verdictOf(/else if \(scope === 'all'\) st\.scopeKey = null;/.test(w)), 'door (a): the popup\'s ⤢ opens the whole inbox — an open window another device scoped is WIDENED to all sessions (lane foryou-honest P3-7)');
  ok(gateOf(/else \{ hidePopup\('view'\); app\.openInbox\(\{ itemId: rec\.id \}\); \}/.test(panel)) && verdictOf(/app\.openInbox\(\{ itemId: rec\.id, sessionKey: rec\.sessionKey \}\)/.test(panel)), 'door (b): a row\'s ⤢ opens the window ON that item (the mini inbox\'s scoped to its session)');
  ok(gateOf(/if \(e\.target\.closest\('\.ut-mini-head > \.ut-open-win'\)\) \{ pop\.remove\(\); app\.openInbox\(\{ sessionKey: primaryKey\(mini\?\.keys \|\| keys\) \}\); \}/.test(panel)) && verdictOf(/wireMiniRows\(pop, \{ close: \(\) => pop\.remove\(\) \}\);/.test(panel)), 'door (c): the mini inbox\'s head ⤢ opens the window scoped to that session');
  ok(gateOf(/menu: 'gear', parent: 'comm', order: 5, icon: ICON,/.test(w)) && verdictOf(/label: \(\) => t\('For you…'\),\s*run: \(c\) => c\.app\.openInbox\(\),/.test(w)), 'door (d): ⚙ Communication ▸ For you…');
  // the viewer modal is retired — one door
  const css = read('public/style.css');
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1'); // comments may NAME the retired viewer
  ok(!/openViewer|createModalShell|ut-viewer/.test(code(panel)) && !/\.ut-viewer/.test(css) && !/Open in viewer \(copyable, rendered\)/.test(read('src/lib/user-todos-row.js') + read('src/lib/i18n-zh.js') + read('src/lib/i18n-ja.js')), 'the read-only viewer modal is gone (no openViewer / #ut-viewer / .ut-viewer-* CSS / its title key)');
  // the verify round (2026-09-27): the dead tail head, the scoped empty hint, the scope candidate, a navigation re-sorts, an empty Reply focuses the box, a previewed detail loads with its sentence
  ok(gateOf(/if \(st\.tailOpen && st\.selected && st\.tailIds\.has\(st\.selected\)\) st\.selected = null;/.test(w)) && verdictOf(/st\.tailIds = new Set\(tailRowsIn\.map\(\(e\) => e\.item\.id\)\);/.test(w)), 'closing the resolved tail while one of its rows is selected moves the selection off it (the head was dead: render re-opened the tail around the selection)');
  ok(verdictOf(/: st\.scopeKey \? \(st\.tab === 'notices' \? t\('No notices for this session\.'\) : t\('No open items for this session\.'\)\)/.test(w)), 'under a session scope the empty hint names the scope ("Nothing needs you right now" would be a lie)');
  ok(gateOf(/const selKey = sel && typeof sel\.sessionKey === 'string' && \(sel\.sessionKey\.includes\(':'\) \|\| sel\.sessionKey === 'jobs'\) \? sel\.sessionKey : null;/.test(w)) && verdictOf(/const cand = st\.scopeKey \|\| selKey;/.test(w)), 'the scope candidate is a SESSION (or Background Work) — never an instance-level `accounts` notice\'s first name');
  ok(gateOf(/st\.tab = tb\.dataset\.tab; st\.noticeOrder = null; st\.layout = null; render\(\);/.test(w)) && gateOf(/st\.scopeKey = sb\.dataset\.scope === 'all' \? null : \(sb\.dataset\.key \|\| null\); st\.layout = null; render\(\);/.test(w)) && verdictOf(/if \(id\) \{ st\.pendingItem = id; st\.byDoor = true; \}\s*\n\s*st\.layout = null;/.test(w)), 'a tab / scope switch and every door re-sort the list (a navigation is a new view; the append-only slots hold between navigations)');
  ok(verdictOf(/if \(!String\(txt\)\.trim\(\)\) \{ if \(st\.cur && !st\.cur\.ta\.disabled\) st\.cur\.ta\.focus\(\); return; \}/.test(w)), 'Reply with an empty box puts the cursor in the box instead of doing nothing');
  // lane inbox-reply-dead-session (userW inc-mvfuzlom-nwav: ten presses on a disabled box): THE BOX IS NEVER DISABLED
  const live = (w.match(/const patchLivePane = \(\) => \{[\s\S]*?\n  \};\n/) || [''])[0];
  ok(live.length > 400 && gateOf(/const box = model\.replyBox\(it\);\n    c\.ta\.disabled = false;/.test(live)) && !/\.disabled = [^;]*enabled/.test(live) && gateOf(/o\.disabled = false;/.test(live)) && gateOf(/rb\.disabled = false;/.test(live)) && verdictOf(/paintWorking\(c\.el, c\.id, model\.isWorking, model\.workingWords\(\)\);/.test(live)),
    'the window\'s live patch draws THE box (model.replyBox): the textarea never disabled; r10911: the send and the chips never held either — a press in flight says it works (the working state, drawn again at every live patch), every other control free — no `.disabled = …enabled` left', live.slice(0, 200));
  ok(gateOf(/lb\.textContent = t\(box\.send\)/.test(live)) && gateOf(/rb\.title = t\(box\.sendTitle\);/.test(live)) && gateOf(/t\(box\.note\.key, \{ why: box\.note\.why \|\| '' \}\)/.test(live)) && verdictOf(/box\.reopen \? t\('Reopen and send "\{label\}"', \{ label: o\.textContent \}\)/.test(live)),
    'an ended conversation\'s send READS "Reopen and send" (its visible label), the note says the fact or the last refusal, a chip\'s title says it reopens');
  ok(gateOf(/reply\.append\(why, voiceField\(ta, attachDictation\(ta, \{ onIdle: [^\n]+ \}\)\)\);/.test(w)) && verdictOf(/c\.reply\.prepend\(c\.why\)/.test(w)), 'the note sits ABOVE the box (built first, moved back to the front)');
  const actsSrc = read('src/lib/user-todos-actions.js');
  ok(gateOf(/const replyBox = \(i\) => replyBoxView\(replyState\(i\), replyFailures\.get\(i\.id\) \|\| null\);/.test(actsSrc)) && gateOf(/if \(r\.reopened\) \{ showToast\(t\('Reopened the conversation and sent your reply'\)\); openReopened\(r, at\); \}/.test(actsSrc)) && verdictOf(/replyFailures\.set\(id, \{ code: \(r && r\.code\) \|\| 'unreachable', why \}\);/.test(actsSrc)),
    'THE model: replyBox = the PURE replyBoxView over the verdict + this page\'s last refusal; a reopened reply toasts and OPENS the conversation\'s window; a refusal is kept for the note');
  const rowSrc = read('src/lib/user-todos-row.js');
  const apply = (rowSrc.match(/export function applyLive\(el, item, ctx\) \{[\s\S]*?\n\}\n/) || [''])[0];
  ok(apply.length > 400 && gateOf(/btn\.disabled = false;/.test(apply)) && gateOf(/c\.disabled = false;/.test(apply)) && gateOf(/send\.disabled = false;/.test(apply)) && gateOf(/paintWorking\(el, item\.id, ctx\.isWorking/.test(apply)) && !/disabled = !rs\.enabled/.test(apply) && gateOf(/\.ut-reply-why/.test(apply)) && verdictOf(/ut-reply-send-label/.test(apply)),
    'the TRAY row (and the mini inbox, the phone sheet — the same rows) never disables its Reply, its chips or its send; its box carries the note and "Reopen and send"');
  ok(gateOf(/if \(it\.detailTruncated\) loadDetail\(id\);/.test(w)) && gateOf(/model\.ensureDetail\(id\)\.then\(\(\{ error \}\) => \{ if \(error\) \{ st\.loadErr = \{ id, why: error \};/.test(w)) && gateOf(/detailState: !it\.detailTruncated \? 'whole' : \(st\.loadErr && st\.loadErr\.id === it\.id \? 'failed' : 'loading'\)/.test(w)) && gateOf(/const \{ error \} = await model\.ensureDetail\(id\);/.test(w)) && verdictOf(/c\.cutLine\.textContent !== cutTxt/.test(w)), 'a previewed detail (a resolved item\'s snapshot) is loaded whole through the model when shown and before Copy; the pane says loading / the failure by name (textContent)');
  ok(gateOf(/\.iw-detail-cut \{[^}]*var\(--text-dim\)/.test(css)) && verdictOf(/\.iw-detail-cut\[data-state="failed"\] \{[^}]*var\(--red, #e55\)/.test(css)), 'the cut line uses theme vars');
  // i18n: every new word has zh + ja
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const NEW = ['For you…', 'Open as a window', "Open this session's inbox as a window", 'Open in the For-you window', 'Only this session: {name}', '{n} options', 'Mark done', 'inbox::Dismiss', 'inbox::Actions', 'Copy the whole item', 'Select an item to read it here.', 'No notices right now.',
    'No open items for this session.', 'No notices for this session.', 'Showing the first {n} characters — loading the rest…', 'Could not load the rest of the text: {why}'];
  const missing = NEW.filter((k) => !zh.includes('  ' + J(k) + ':') || !ja.includes('  ' + J(k) + ':'));
  ok(!missing.length, `every new word (${NEW.length}) has a zh + a ja entry`, missing);
  ok(gateOf(/tc\('inbox', 'Actions'\)/.test(w)) && verdictOf(/tc\('inbox', 'Dismiss'\)/.test(w)), '"Actions" / "Dismiss" are contexted (tc) — the plain keys mean other things (操作 / 关闭)');
  ok(verdictOf(/\{ name: 'test-inbox-window-model', tier: 'fast'/.test(read('scripts/ci.mjs'))), 'ci.mjs carries this suite in the fast tier');
  // lane inbox-fyi-mark-all: «Mark all read» on the Notices tab + a notice read by being read
  ok(gateOf(/const readAll = mk\('button', 'iw-read-all', t\('Mark all read'\)\);/.test(w)) && verdictOf(/bar\.append\(tabs, readAll, scope, filter\);/.test(w)), '«Mark all read» sits in the bar right after the tabs (beside the Notices count — never inside the tab button)');
  ok(gateOf(/patchReadAll\(st\.tab === 'notices' \? noticeReadAll\(main, 'all'\) : null\);/.test(w)) && verdictOf(/const off = !st\.readIds\.length \|\| readAll\.dataset\.busy === '1';/.test(w)), '…on the Notices tab only; its ids are PURE noticeReadAll over what the list shows (scope + filter applied); disabled with its reason when none is open');
  ok(gateOf(/if \(e\.target\.closest\('\.iw-read-all'\)\) \{ readAllPress\(\); return; \}/.test(w)) && verdictOf(/await model\.readNotices\(ids, \{ shown: st\.readShown \|\| null, head: 'window-notices' \}\);/.test(w)), '…a press is THE model\'s ONE bulk verb (the window still holds no fetch of its own)');
  const arm = (w.match(/\n  function armRead\(\) \{[\s\S]*?\n  \}\n/) || [''])[0];
  ok(gateOf(/const want = it && readOnSight\(it\) && paneOnScreen\(\) \? it\.id : null;/.test(arm)) && gateOf(/\}, NOTICE_READ_MS\);/.test(arm)) && gateOf(/if \(st\.selected === want && cur && readOnSight\(cur\) && paneOnScreen\(\)\) model\.setStatus\(want, 'done', \{ shown: st\.cur && st\.cur\.id === want \? st\.cur\.el\.dataset\.shown \|\| null : null, quiet: true \}\)\.then\(\(ok\) => \{ if \(!ok\) \{ readFailed = \{ id: want, drawn \}; if \(readFor === want\) readFor = null; \} \}\);/.test(arm)) && gateOf(/if \(want && readFailed && readFailed\.id === want && st\.cur && st\.cur\.id === want && st\.cur\.drawn === readFailed\.drawn\) \{/.test(arm)) && !/advance\(/.test(arm),
    'read-on-sight: the selected notice that asks nothing, NOTICE_READ_MS on screen, re-checked when the clock ends, marked through THE status write (quiet) — the selection never moves under the reader; a read that failed (any failure) is not made again on the same copy, only on the copy as redrawn (r11067 T4)');
  ok(verdictOf(/const paneOnScreen = \(\) => root\.isConnected && root\.clientWidth > 0 && document\.visibilityState === 'visible' && root\.contains\(document\.activeElement\) && \(st\.mode === 'split' \|\| root\.dataset\.view === 'item'\);/.test(w)), '…"on screen" = the page visible, the person IN this window (focus), the pane showing (a window left behind others reads nothing)');
  ok(gateOf(/renderPane\(\);\n    armRead\(\);\n  \}/.test(w)) && gateOf(/if \(e\.target\.closest\('\.iw-back'\)\) \{ readOnBack\(\);/.test(w)) && verdictOf(/document\.addEventListener\('visibilitychange', \(\) => armRead\(\), \{ signal \}\);/.test(w)), '…every render arms the clock; ‹ back reads the notice at once; a hidden page stops the clock');
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
