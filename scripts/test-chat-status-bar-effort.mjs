#!/usr/bin/env node
// THE EFFORT MENU IS THE HARNESS'S OWN (lane effort-menu-per-harness; the owner 2026-10-21 13:4xZ, on an Antigravity
// conversation's status bar — model gemini-4-argon-high, 推理强度: ? — the effort menu offered 默认(重置) / low / medium /
// high / xhigh / max / ultracode: «antigravity 也是这几个档位吗？»).
//
// agy --effort takes low|medium|high|xhigh|max. GET /api/session-options answered ONE list made for claude (the claude
// CLI's parsed levels + claude's declared ultracode) to every backend, the bar's `?? the harness's own extras` fallback
// never fired (claude's were always there), and a picked ultracode reached agy as NO effort, without a word.
//
//   ① THE ROWS — every chat harness declares ui.effortLevels / effortExtras on its descriptor (= the client META):
//      antigravity = agy's five (the adapter's AGY_EFFORTS, the one array; the wrapper's list agrees), no extras;
//      claude 'cli-help' + ultracode; codex 'model-catalog'; opencode null.
//   ② THE ANSWER per backend — the route's PURE sessionOptionsAnswer over the REAL harness registry.
//   ③ THE CLIENT BUILDER per backend — effortOptions(backend, answer) = the harness's rows; hasEffortMenu; the seed.
//   ④ THE REAL BAR (a fake DOM, no chrome) — the chip per backend: antigravity shows the COMMANDED effort «as asked at
//      start», «?» only when nothing was asked; opencode has NO effort chip; the menu asks with its backend.
//   ④b THE PERMISSION CHIP OPENS THE HARNESS'S MODES (lane agy-harness-fixes-2, the owner 2026-10-25): a status that names NO
//      modes (`[]` — an agy journal whose head the ring cut) keeps the declared list, and the bar's own delegated click opens
//      it (a fake container that measures); a told list still replaces the seed. B-2063 A: with no mode picked the chip says the mode
//      the agent program NAMED at its start (its face, its own word in the title, no row marked), a pick stands before it, a later
//      program's new name changes it live.
//   ⑤ THE REFUSAL BY NAME — agyFlags / the chat spawn / the mid-session pick throw effort_not_supported with agy's
//      levels, and the REAL ws-create (a stub pty) answers an antigravity create asking ultracode by name, spawning nothing.
//   ⑥ MUTANTS — the route answering claude's rows to every backend (the base) ⇒ ② RED; the agy adapter dropping
//      instead of refusing (the base) ⇒ ⑤ RED; the bar's base guards (`[]` is truthy) ⇒ ④b RED (an empty menu); a bar that
//      never reads the named mode (the release) ⇒ ④b RED («Default»).
//   ⑦ A CODEX CONVERSATION ON ANOTHER MACHINE (主开发 r11618 F2, row B-0444): its own answer's rows carry no levels — the
//      ladder reads the whole list, as the release did (RED: the bar at 5372cecc3 falls to the classic five), and rows that
//      carry no levels never overwrite the page's catalogue (RED: agent-meta at 5372cecc3 loses the label and the hint).
// The menu itself, opened in a real document: scripts/test-effort-menu-chrome.mjs (heavy).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = (x) => JSON.stringify(x);
const FIVE = ['low', 'medium', 'high', 'xhigh', 'max'];
const H = require(path.join(REPO, 'src/harnesses'));
const E = require(path.join(REPO, 'src/harness-efforts.js'));
const AGY = require(path.join(REPO, 'src/adapters/agy.js'));
const am = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href);
// the codex catalog shape /api/available-models carries (src/harnesses/codex-models.js: efforts per model)
const CATALOG = { codex: [{ id: 'gpt-a', efforts: ['low', 'medium', 'high', 'xhigh'] }, { id: 'gpt-b', efforts: ['minimal', 'low', 'max', 'ultra'] }] };
const answer = (fn, backend, extra = {}) => fn({ backend, ...extra }, { harnessOf: (id) => H.get(id), cliLevels: FIVE, permissionModes: ['default'], catalog: CATALOG });

console.log('— ① THE ROWS: each chat harness declares its own effort levels + extras (descriptor = client META)');
{
  const row = (id) => H.get(id).ui;
  ok(row('antigravity').effortLevels === AGY.AGY_EFFORTS && J(row('antigravity').effortLevels) === J(FIVE) && !row('antigravity').effortExtras,
    'antigravity: ui.effortLevels IS the adapter\'s AGY_EFFORTS (one array: low|medium|high|xhigh|max), no effortExtras', row('antigravity').effortLevels);
  const wrapperList = (read('data/bin/agy-wrapper.js').match(/const EFFORTS = Object\.freeze\((\[[^\]]*\])\)/) || [])[1];
  ok(gateOf(wrapperList) && J(JSON.parse(wrapperList.replace(/'/g, '"'))) === J(['', ...FIVE]), 'the agy wrapper\'s own list (a standalone file) is the same five + agy\'s default', wrapperList);
  ok(row('claude').effortLevels === 'cli-help' && J((row('claude').effortExtras || []).map((x) => x.value)) === '["ultracode"]',
    'claude: \'cli-help\' (the CLI\'s parsed --effort levels) + its own ultracode extra');
  ok(row('codex').effortLevels === 'model-catalog' && !row('codex').effortExtras, 'codex: \'model-catalog\' (per model), no extras');
  ok(row('opencode').effortLevels === null && !row('opencode').effortExtras, 'opencode: null — no effort menu');
  ok(H.get('shell').ui === undefined && !am.hasEffortMenu('shell'), 'shell (a terminal harness, no chat): no ui row, no effort menu');
  for (const id of ['claude', 'codex', 'shell', 'opencode', 'antigravity']) {
    ok(J(am.BACKEND_META[id].ui?.effortLevels ?? null) === J(H.get(id).ui?.effortLevels ?? null) && J(am.BACKEND_META[id].ui?.effortExtras ?? null) === J(H.get(id).ui?.effortExtras ?? null),
      `${id}: the client META carries the same effortLevels / effortExtras`);
  }
}

console.log('— ② THE ANSWER per backend: GET /api/session-options?backend=<id> (the PURE sessionOptionsAnswer, the real registry)');
const ANSWER_ROWS = [
  ['antigravity', {}, FIVE, []],
  ['claude', {}, FIVE, ['ultracode']],
  ['codex', { model: 'gpt-a' }, ['low', 'medium', 'high', 'xhigh'], []],
  ['codex', {}, ['minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'], []],
  ['shell', {}, null, []],
  ['opencode', {}, null, []],
  ['no-such-harness', {}, null, []],
];
function judgeAnswers(fn) {
  return ANSWER_ROWS.map(([be, q, lv, ex]) => {
    const a = answer(fn, be, q);
    const got = [a.effortLevels, (a.effortExtras || []).map((x) => x.value)];
    return J(got) === J([lv, ex]) ? '' : `${be}${q.model ? '/' + q.model : ''}: ${J(got)} ≠ ${J([lv, ex])}`;
  });
}
{
  const v = judgeAnswers(E.sessionOptionsAnswer);
  ANSWER_ROWS.forEach(([be, q, lv, ex], i) => ok(!v[i], `${be}${q.model ? ` (model ${q.model})` : ''}: levels ${J(lv)}, extras ${J(ex)} — its OWN rows`, v[i]));
  const legacy = E.sessionOptionsAnswer({}, { harnessOf: (id) => H.get(id), cliLevels: FIVE, permissionModes: ['default'], catalog: CATALOG });
  ok(legacy.backend === 'claude' && J(legacy.effortLevels) === J(FIVE) && legacy.effortExtras.map((x) => x.value).join() === 'ultracode' && J(legacy.permissionModes) === '["default"]',
    'an ask without a backend is the old claude ask (an older client keeps its answer)');
  const noXhigh = E.sessionOptionsAnswer({ backend: 'claude' }, { harnessOf: (id) => H.get(id), cliLevels: ['low', 'medium', 'high', 'max'] });
  ok(noXhigh.effortExtras.length === 0, 'claude whose CLI parsed no xhigh ⇒ ultracode is absent by name (the effort-ultracode gate, unchanged)');
  const route = read('server.js').match(/app\.get\('\/api\/session-options'[\s\S]*?\n\}\);/)?.[0] || '';
  ok(gateOf(/sessionOptionsAnswer\(req\.query, \{ harnessOf: [^}]*cliLevels: EFFORT_LEVELS, permissionModes: PERMISSION_MODES, catalog: AVAILABLE_MODELS \}\)/.test(route)) && !/EFFORT_EXTRAS/.test(read('server.js')),
    'the route answers sessionOptionsAnswer(req.query, …) — no claude-only EFFORT_EXTRAS left in server.js', route.slice(0, 300));
}

console.log('— ③ THE CLIENT BUILDER per backend: effortOptions(backend, the answer) = that harness\'s rows');
{
  const head = { value: '', label: 'Default (reset)' };
  const rows = (be) => { const a = answer(E.sessionOptionsAnswer, be); return am.effortOptions(be, a.effortLevels, a.effortExtras, { head, capitalize: false }).map((r) => r.value); };
  ok(J(rows('antigravity')) === J(['', ...FIVE]), 'antigravity: Default + low … max — no ultracode', rows('antigravity'));
  ok(J(rows('claude')) === J(['', ...FIVE, 'ultracode']), 'claude: Default + low … max + ultracode', rows('claude'));
  ok(gateOf(am.hasEffortMenu('antigravity')) && gateOf(am.hasEffortMenu('claude')) && gateOf(am.hasEffortMenu('codex')) && !am.hasEffortMenu('opencode') && !am.hasEffortMenu('no-such-harness'),
    'hasEffortMenu = the declared row: antigravity / claude / codex yes, opencode / an unknown harness no');
  ok(J(am.effortSeedLevels('antigravity')) === J(FIVE) && J(am.effortSeedLevels('claude')) === J(FIVE) && J(am.effortSeedLevels('opencode')) === '[]',
    'the seed (before / without an answer): the declared list (antigravity), the classic five (claude\'s --help), none (opencode)');
  const caps = ['claude', 'codex', 'shell', 'opencode', 'antigravity'].filter((id) => 'effort' in (am.BACKEND_META[id].caps || {}));
  ok(caps.length === 0, 'the client-only caps.effort flag is gone (it said false for antigravity while the bar offered claude\'s ladder) — one fact, the declared row', caps);
  const app = read('src/lib/app.js'), props = read('src/lib/session-props.js');
  ok(gateOf(app.includes("['row-effort', isShell || !hasEffortMenu(backend)]")) && gateOf(props.includes("if (hasEffortMenu(s.backend || 'claude'))"))
    && gateOf(app.includes("efforts: effortOptions('antigravity', uiRow('antigravity').effortLevels, uiRow('antigravity').effortExtras,"))
    && verdictOf(app.includes("fetchJson('/api/session-options?backend=claude')")),
    'the New Session dialog\'s effort row and Session Properties\' follow hasEffortMenu; the dialog\'s antigravity rows are its declared levels; claude\'s fetch asks for claude');
}

console.log('— ④ THE REAL BAR (a fake DOM): the effort chip per backend');
class FakeEl {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.childNodes = []; this.parentNode = null; this._html = ''; this.style = {}; this.dataset = {}; }
  get children() { return this.childNodes.filter((n) => n instanceof FakeEl); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get title() { return this.getAttribute('title') || ''; } set title(v) { this.setAttribute('title', v); }
  get innerHTML() { return this._html; }
  set innerHTML(h) { this._html = String(h); }
  get textContent() { return this._html.replace(/<[^>]*>/g, ''); }
  set textContent(v) { this._html = String(v); }
  appendChild(n) { return this.insertBefore(n, null); }
  insertBefore(n, ref) { if (n.parentNode) n.parentNode.removeChild(n); const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  addEventListener() {}
  get isConnected() { return true; }
}
{
  const { ChatStatusBar } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href);
  globalThis.document = { createElement: (t) => new FakeEl(t) };
  const chip = (backend, status) => {
    const bar = new ChatStatusBar({ send() {} }, 'sid-effort', { backend, getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
    if (status) bar.applyStatus(status);
    // lane mask-value-shape (the strip's step two): the thinking level is a PART of the model door (its own span, its own menu);
    // its face is the level's WORD (page §4: «超强推理» — the cure of 644a67ec2), the raw value in data-raw and first in its title
    const m = bar.element.children.find((c) => c.getAttribute('data-chip') === 'model');
    const x = m && /<span class="chat-status-effort[^"]*" data-door-part="effort" data-raw="([^"]*)" title="([^"]*)">(?:<span class="chat-status-says">Effort <\/span>)?([^<]*)<\/span>/.exec(m.innerHTML);
    const un = (v) => v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    return x ? { text: un(x[3]), raw: un(x[1]), title: un(x[2]) } : null;
  };
  // RESTATED (lane lg-providers, 主开发 r5749 — law 9: the old case was «the chip is the effort asked at start» for every agy model):
  // agy's slugs carry their level, so a model whose slug fixes its effort shows THAT level as a fact, asked or not
  const asked = chip('antigravity', { model: 'gemini-4-argon-high', effort: 'max' });
  ok(gateOf(asked) && asked.text === 'High' && asked.raw === 'high' && verdictOf(/^Set by the model: gemini-4-argon-high carries its own effort \(high\) — there is no second choice$/.test(asked.title)),
    'antigravity on gemini-4-argon-high (its slug fixes «high»), «max» asked: the face is the MODEL\'s level «High» (raw «high»), its title «Set by the model» naming it — never the asked «max» (r5749)', asked);
  const asked0 = chip('antigravity', { model: '', effort: 'high' });
  ok(gateOf(asked0) && asked0.text === 'High' && asked0.raw === 'high' && verdictOf(/^high — Reasoning effort as asked at start/.test(asked0.title)),
    'antigravity on its own default model (no level in a slug — 主开发 r5979 (a), the release\'s road): the COMMANDED effort «High», «as asked at start»', asked0);
  const fixedLow = chip('antigravity', { model: 'gemini-4-argon-low' });
  ok(gateOf(fixedLow) && fixedLow.text === 'Low' && fixedLow.raw === 'low', 'antigravity on gemini-4-argon-low, nothing asked: the model\'s own «Low» (its slug), not «not reported»', fixedLow);
  const none = chip('claude', { model: 'claude-fable-5-1' });
  ok(gateOf(none) && none.text === 'effort: not reported' && verdictOf(/^Reasoning effort not set\/reported/.test(none.title)),
    'claude, nothing asked: «effort: not reported» (was «?», lane ui-language) — its title says the effort is not set or reported (agy\'s nothing-asked face moved to its model\'s own effort, r5749)', none);
  ok(chip('opencode', { model: 'm' }) === null, 'opencode (no effort levels): NO effort chip — not a «?» that opens claude\'s ladder');
  const cl = chip('claude', { model: 'claude-fable-5-1', effort: 'xhigh' }), cx = chip('codex', { model: 'gpt-a', effort: 'high' });
  ok(gateOf(cl) && gateOf(/as last commanded/.test(cl.title)) && gateOf(cx) && verdictOf(/as reported per turn/.test(cx.title)), 'claude (commanded) and codex (per turn) keep their own titles', [cl?.title, cx?.title]);
  const bar = read('src/lib/chat-status-bar.js');
  ok(gateOf(bar.includes("fetch(`/api/session-options?backend=${encodeURIComponent(this._backend || 'claude')}`)")) && !bar.includes("fetch('/api/session-options')")
    && verdictOf(bar.includes('addItems(ladder(effortSeedLevels(this._backend)));')),
    'the bar\'s menu asks /api/session-options WITH its backend; a failed ask falls back to THIS harness\'s seed (never claude\'s five + ultracode)');
}

console.log('— ④c THE ⚙ DEFAULT-MODEL SELECT (the reader\'s F7): the served model list\'s default row is the page\'s «Default»');
{
  const VW = await import(pathToFileURL(path.join(REPO, 'src/lib/value-words.js')).href);
  const mk = (x, p) => '‹' + String(x).replace(/\{(\w+)\}/g, (m, k) => (p && k in p ? p[k] : m)) + '›';
  const opts = typeof VW.modelOptions === 'function' ? VW.modelOptions([{ id: '', label: 'Default' }, { id: 'opus', label: 'opus (latest, 200k)' }, { id: 'gpt-x' }], mk) : null;
  const appSrc = read('src/lib/app.js');
  ok(!!opts && opts[0].value === '' && opts[0].label === '‹Default›' && gateOf(opts[1].label.startsWith('opus')) && opts[2].label === 'gpt-x' && verdictOf(/const toSchemaOptions = \(models\) => modelOptions\(models, t\);/.test(appSrc)),
    'the settings select\'s served model rows go through value-words modelOptions: the default row is worded (‹Default›), a model keeps its name; app.js reads it', opts);
}
console.log('— ④d THE PHONE PERMISSION MENU (the reader\'s F3): its decision words are never squeezed to one character per line');
{
  // a row = the words + the protocol value as a dim hint: on a 390 px phone a hint that never shrank (flex 0 0 auto) left the
  // words a column one character wide. The law in the rule text: the row wraps, the words keep a min-width, the hint shrinks.
  const css = read('public/chat.css');
  const rule = (sel) => { const m = new RegExp('(?:^|\\n)' + sel.replace(/[.+]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(css); return m ? m[1] : ''; };
  const item = rule('.chat-status-perm-item'), value = rule('.chat-status-perm-value'), words = rule('.chat-status-perm-words');
  const bar = read('src/lib/chat-status-bar.js');
  ok(gateOf(/flex-wrap:\s*wrap/.test(item)) && gateOf(/min-width:\s*min\(\d+(\.\d+)?em,\s*100%\)/.test(words)) && gateOf(/flex:\s*1 1 auto/.test(words)) && gateOf(/flex:\s*0 1 auto/.test(value)) && gateOf(/min-width:\s*0/.test(value))
    && gateOf(/val\.className = 'chat-status-perm-value';/.test(bar)) && verdictOf(/words\.className = 'chat-status-perm-words';/.test(bar)),
    'the permission menu row WRAPS: its words take the rest with a min-width, the mode VERBATIM shrinks and drops under them on a narrow menu (no one-character column on a phone)', { item, value, words });
  // 主开发 r19980: our words first, in the row's own size and colour (a mode that asks nothing: red), the program's own word behind them, small and dim; alone it is the row's text
  const small = rule('.chat-status-perm-words + .chat-status-perm-value'), first = (src) => { const i = src.indexOf("words.className = 'chat-status-perm-words'"), j = src.indexOf("val.className = 'chat-status-perm-value'"); return i > 0 && j > i; }, turned = bar.replace("words.className = 'chat-status-perm-words'", 'X').replace("val.className = 'chat-status-perm-value'", "words.className = 'chat-status-perm-words'").replace('X', "val.className = 'chat-status-perm-value'");
  ok(first(bar) && !first(turned) && !/font-size|color/.test(words) && !/font-size|color/.test(value) && gateOf(/font-size:\s*10px/.test(small)) && gateOf(/color:\s*var\(--text-dim\)/.test(small)), 'our words stand first and large, the program\'s own word behind them, small and dim (RED, the two turned round as the release had them)', { words, value, small });
}
console.log('— ④a THE READER\'S MUST (pick 4): a POOL auto-continue wait with a cause is DRAWN — its lines name the reset in the page\'s one format');
{
  // chat-status-bar render(): a local string named like the page-time import (`const when = …`) was called inside the pool
  // lines' closure — a TypeError the moment a pool wait with a cause was drawn (the reader's F1; census ⑦ now sees closures)
  const mod = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href);
  const bar = new mod.ChatStatusBar({ send() {} }, 'sid-pool', { backend: 'claude', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
  const T = Date.now() + 2 * 3600e3, T2 = Date.now() + 3600e3;
  let threw = null, title = '';
  try {
    bar.setAutoResume({ enabled: true, armed: true, watch: false, resetsAt: T, cause: { scope: 'pool', soonest: { id: 'b', name: 'B-Stack Max', bucket: { label: '7d', resetsAt: T } }, rejector: { id: 'p', name: 'userP', ownWall: { label: '5h', resetsAt: T2 } } } });
    const el = bar.element.children.find((c) => c.getAttribute('data-chip') === 'autoresume');
    title = el ? el.title : '(no chip)';
  } catch (e) { threw = String(e && e.message); }
  ok(!threw && gateOf(/Earliest usable account: B-Stack Max \(7d resets at [^)]*\d[^)]*\)/.test(title)) && verdictOf(/userP: 5h resets at [^.]*\d/.test(title)),
    'a pool auto-continue wait with a cause draws its chip: the rejector\'s reset and the soonest account\'s reset, each a time (no TypeError — the reader\'s F1)', threw || title);
}
console.log('— ④b THE PERMISSION CHIP OPENS THE HARNESS\'S MODES: a status naming no modes (`[]`) keeps the declared list');
// the chip's menu, opened through the bar's OWN delegated click (_onClick) under the fake DOM: a container that measures,
// the dropdown it fills — returns the chip's label, the menu's rows, the bar's list
async function permMenu(mod, backend, status, app = undefined, history = false, byHand = '', own = {}) {
  globalThis.document = { createElement: (t) => new FakeEl(t), addEventListener() {}, removeEventListener() {} };
  globalThis.getComputedStyle = () => ({ position: 'relative', minWidth: '0' });
  const bar = new mod.ChatStatusBar({ send() {} }, 'sid-perm', { backend, app, onRestartSession: history ? null : () => {}, pickedByHand: () => byHand, getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
  if (status) bar.applyStatus(status);
  Object.assign(bar, own);
  const box = new FakeEl('div');
  box.getBoundingClientRect = () => ({ left: 0, top: 0, right: 800, bottom: 40, width: 800, height: 40 });
  box.querySelector = (sel) => box.children.find((c) => ('.' + c.className.split(' ').join('.')).includes(sel)) || null;
  bar._popupContainer = box;
  const chip = bar.element.children.find((c) => c.getAttribute('data-chip') === 'perm');
  if (!chip) return null;
  chip.getBoundingClientRect = () => ({ left: 100, top: 0, right: 180, bottom: 30, width: 80, height: 30 });
  bar._onClick({ target: { closest: (sel) => (sel === '.chat-status-perm' ? chip : null) }, stopPropagation() {} });
  const dd = box.children.find((c) => c.className === 'chat-status-dropdown');
  // a row = the mode VERBATIM + its words as the hint (protocol values ruling, 主开发 2026-11-14): the row's MODE is its value span
  const modeOf = (i) => (i.children.find((c) => c.className === 'chat-status-perm-value') || i.children[0] || i).textContent;
  // the face as it stands (read again after a later word: the strip may draw a new element)
  const face = () => { const c = bar.element.children.find((x) => x.getAttribute('data-chip') === 'perm'); return { label: c.textContent.trim(), raw: c.getAttribute('data-raw') || '', title: c.title, danger: /\bdanger\b/.test(c.className) }; };
  const pick = (mode) => dd.children.find((i) => modeOf(i) === mode).onclick({ stopPropagation() {} });
  return { bar, face, pick, label: chip.textContent.trim(), raw: (chip.getAttribute && chip.getAttribute('data-raw')) || '', items: dd ? dd.children.map(modeOf) : null, active: dd ? dd.children.filter((i) => /\bactive\b/.test(i.className)).map(modeOf) : null, list: bar.permissionModes };
}
/** the chip of an antigravity chat whose program named `named` at its start, `picked` = the mode picked here ('' = none) */
async function namedFace(mod, named, picked = '') {
  const m = await permMenu(mod, 'antigravity', { model: 'gemini-4-argon-high', permissionMode: picked, permissionModeNamed: named, permissionModes: am.BACKEND_META.antigravity.permissionModes });
  const { bar, face, items, active } = m, out = { ...face(), items, active };
  for (const [k, v] of [['bar', bar], ['now', face]]) Object.defineProperty(out, k, { value: v });   // not printed with a red
  return out;
}
/** B-a69b (主开发 r16880): a window that went back into a program that ran already. Its page hears the hub's word through the view's OWN line; `status` = what else it is told */
const TOLD = (() => { const s = read('src/lib/chat-view.js'), i = s.indexOf("    if ('permissionNotKnown' in meta)"); return i < 0 ? '' : s.slice(i, s.indexOf('\n', i)); })();
async function wentBack(mod, backend, status = {}, meta = { permissionNotKnown: true }) {
  const m = await permMenu(mod, backend, { model: 'm', permissionModes: am.BACKEND_META[backend].permissionModes, ...status });
  new Function('meta', TOLD).call({ _statusBar: m.bar }, meta);
  return m;
}
{
  const mod = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href);
  const FOUR = am.BACKEND_META.antigravity.permissionModes;
  const cut = await permMenu(mod, 'antigravity', { model: 'gemini-4-argon-high', permissionMode: 'bypassPermissions', permissionModes: [] });
  ok(!!cut && J(FOUR) === J(['accept-edits', 'auto', 'plan', 'bypassPermissions']) && J(cut.items) === J(FOUR) && J(cut.active) === J(['bypassPermissions']) && cut.raw === 'bypassPermissions' && verdictOf(/All allowed$/.test(cut.label)),
    'antigravity, a status with permissionModes [] (its journal head cut): the chip still holds bypassPermissions (its data-raw; its FACE «All allowed» — the cure of 644a67ec2) and its click opens agy\'s FOUR declared modes, the current one marked', cut);
  const told = await permMenu(mod, 'antigravity', { permissionMode: 'plan', permissionModes: ['plan', 'auto'] });
  ok(!!told && J(told.items) === J(['plan', 'auto']) && J(told.list) === J(['plan', 'auto']), 'a status that NAMES modes still replaces the seed (the live list wins)', { items: told?.items, list: told?.list });
  // row B-4492: the instance's extra arguments name a mode too: the menu's last line says what a start with them runs in, unless a stricter one is picked here (that one holds: src/mode-args.js givesWay)
  const withArgs = (map) => ({ settings: { get: (k) => map[k] } }), skipWord = '--dangerously-' + 'skip-permissions', MODES = am.BACKEND_META.claude.permissionModes;
  const line = async (m, backend, map, history, byHand, own) => { const x = await permMenu(m, backend, { permissionMode: 'plan' }, map && withArgs(map), history, byHand, own), n = am.BACKEND_META[backend].permissionModes.length; return x.items.slice(n).join(' | ') || '-'; };
  const HOLDS = 'A start with the default extra args runs in the permission mode “Plan only (a command can still change files)”, unless a stricter one is picked here.', NEVER = HOLDS.replace('Plan only (a command can still change files)', 'Allow everything, never ask');
  const FROM = 'From your next message on. The turn that runs keeps its mode, and a message that already waits runs in the one it was sent in, or a narrower one.';   // B-b79a: a Codex chat's menu says from when a pick holds, where the wrapper that runs has said so itself
  const lined = [await line(mod, 'claude', { 'claude.defaultExtraArgs': '--verbose --permission-mode plan' }), await line(mod, 'claude', { 'claude.defaultExtraArgs': skipWord }), await line(mod, 'claude', { 'claude.defaultExtraArgs': '--verbose' }), await line(mod, 'claude', null), await line(mod, 'codex', { 'codex.defaultExtraArgs': '--yolo' }, false, '', { modeFrom: 'next-message' }), await line(mod, 'antigravity', { 'antigravity.defaultExtraArgs': '--mode plan' }), await line(mod, 'claude', { 'claude.defaultExtraArgs': '--permission-mode plan' }, true), await line(mod, 'claude', { 'claude.defaultExtraArgs': skipWord }, false, 'plan'), await line(mod, 'claude', { 'claude.defaultExtraArgs': skipWord }, false, 'default')];
  ok(MODES.length > 3 && J(lined) === J([HOLDS, NEVER, '-', '-', FROM, 'Default extra args name a permission mode too (--mode plan): the agent may go on in that one, unless a stricter one is picked here.', '-', '-', '-']), 'under the modes of its menu: what the instance\'s extra arguments do at the next start, said where the mode in force would not hold or the menu has one that would not; nothing where a mode is saved as picked by hand, the one in force or another, and every other one is stricter than the arguments, nothing where none of them names one, nothing of them in a Codex chat, whose menu says from when a pick holds, and nothing in a window of a history', lined);
  const unsaid = [await line(mod, 'codex', null), await line(mod, 'codex', null, false, '', { modeFrom: 'some-day' })];
  ok(J(unsaid) === J(['-', '-']), 'a Codex conversation whose wrapper is of an older build, which keeps no mode for what waits, says nothing of it, and so does its menu', unsaid);
  // 主开发 r19992: …and behind the modes a way to what was allowed beforehand, which two of their sentences speak of
  const CAPS = require(path.join(REPO, 'src/backend-caps.js')), LOOK = 'See what was allowed beforehand…', look = async (backend, row, m = mod) => { const opened = [], app = { settings: { get: () => '' }, sidebar: { _allSessions: row ? [{ webuiId: 'sid-perm', name: 'N', ...row }] : [], _memberKey: () => 'k', _teamOf: () => null, _tasks: [] }, openSessionProps: (s, o) => opened.push(`${s.webuiId} ${o.section}`) };
    const menu = await permMenu(m, backend, { permissionMode: '' }, app), at = menu.items.indexOf(LOOK), was = menu.bar._statusPermMode; if (at >= 0) menu.pick(LOOK); return at < 0 ? 'no line' : `behind ${menu.items[at - 1]} → ${opened.join()}${menu.bar._statusPermMode === was ? '' : ' and a mode picked'}`; };
  const last = (b) => am.BACKEND_META[b].permissionModes.at(-1), ruled = (b) => !!CAPS.capsOf(b).permissionRules.source, ALL = Object.keys(am.BACKEND_META).filter((b) => (am.BACKEND_META[b].permissionModes || []).length), doors = []; for (const b of ALL) doors.push(await look(b, {})); doors.push(await look('claude', { host: 'h1' }), await look('claude', null));
  ok(ruled('claude') && !ALL.every(ruled) && J(doors) === J([...ALL.map((b) => (ruled(b) ? `behind ${last(b)} → sid-perm rules` : 'no line')), 'no line', 'no line']), 'behind the modes the line «See what was allowed beforehand…» opens the conversation\'s Properties at its rules and picks nothing; none for a program that keeps no rules to read, a conversation of another machine, one this page does not know', doors);
  // B-2063 A (主开发 r15107): no mode picked ⇒ the chip says the mode the agent program NAMED at its start
  const asked = await namedFace(mod, 'request-review'), all = await namedFace(mod, 'always-proceed'), odd = await namedFace(mod, 'mode-of-a-later-build'), none = await namedFace(mod, ''), picked = await namedFace(mod, 'always-proceed', 'plan');
  ok(asked.label === 'Request review' && asked.raw === 'request-review' && gateOf(asked.title.startsWith('No mode is picked here; the agent program started in this one · request-review — ')) && asked.danger === false && J(asked.active) === '[]' && J(asked.items) === J(FOUR),
    'antigravity, no mode picked, the program named «request-review» at its start: the chip says «Request review», its title that nothing is picked here and the program\'s own word; the menu still offers the four, none marked', asked);
  ok(all.label === 'All allowed' && all.danger === true && gateOf(all.title.includes(' · always-proceed — ')), '…«always-proceed» is said as «All allowed», in the warning colour: the program asks for nothing', all);
  ok(odd.label === 'mode-of-a-later-build' && gateOf(odd.title.includes(' · mode-of-a-later-build — ')) && odd.danger === false, '…a name this page does not know is said by the program\'s own word, never as one of the four', odd);
  ok(none.label === 'Default' && none.raw === 'default' && gateOf(none.title.startsWith('Default: Antigravity’s own setting · default — ')), '…named nothing yet: «Default», its title that the program\'s own setting counts (the release drew the raw word with no sentence)', none);
  ok(picked.label === 'Plan only' && picked.raw === 'plan' && J(picked.active) === J(['plan']), '…a mode PICKED here stands before the named one', picked);
  none.bar.setPermModeNamed('always-proceed'); const later = none.now(); none.bar.setPermModeNamed(''); const cleared = none.now();
  ok(later.label === 'All allowed' && later.danger === true && cleared.label === 'Default' && cleared.danger === false, 'live (`permission-mode-named`): the name said later is drawn at once, and a start that names none takes it back', { later, cleared });
  // A RUN GONE BACK INTO (B-a69b, 主开发 r16880): nobody has read its mode, so the chip names none, until the program says its own or a person picks one here
  const WORDS = 'This window went back into a program that was already running, and nobody has read which permission mode it runs in: it may ask for nothing. Pick a mode to set one. — ';
  ok(TOLD.length > 0, 'setup: the view hands the hub\'s word to the bar at one line of its own');
  for (const [be, plain, raw, other, freest] of [['claude', 'Own setting', '', 'plan', 'bypassPermissions'], ['codex', 'Default', 'default', 'read-only', 'yolo']]) {
    const own = await wentBack(mod, be, {}, {}), back = await wentBack(mod, be), first = back.face();
    ok(own.face().label === plain && own.face().raw === raw && first.label === 'Not known' && first.raw === '' && first.danger === false && gateOf(first.title.startsWith(WORDS)), `${be}, back in a program that ran already: the chip says «Not known», its title that nobody has read the mode and that it may ask for nothing; a start of its own with no mode told says «${plain}», as before`, { own: own.face(), first });
    back.bar.applyStatus({ model: 'm', permissionModes: [] }); const later = back.face(); back.pick(other);
    const picked = back.face(); back.bar.revertPermMode(); const refused = back.face(); back.bar.applyStatus({ permissionMode: freest }); const named = back.face();
    ok(later.label === 'Not known' && picked.raw === other && refused.label === 'Not known' && named.label === 'All allowed' && named.raw === freest && named.danger === true, `${be}: a status that names no mode leaves it so; a mode picked here is drawn, one the program refused goes back to «Not known», and the mode the program itself says is drawn, «All allowed» in the warning colour`, { later, picked, refused, named });
  }
  // NONE PICKED, AND ITS PROGRAM HAS NOT SAID ITS MODE (主开发 r20023): Claude Code's own setting decides, and no mode is claimed for it; its first word takes the place, and a pick does
  const fresh = await wentBack(mod, 'claude', {}, {}), at0 = fresh.face(); fresh.bar.applyStatus({ permissionMode: 'default' }); const spoke = fresh.face();
  ok(at0.title.startsWith('Claude Code’s own setting — ') && at0.danger === false && spoke.label === 'Ask every time' && spoke.raw === 'default', 'a chat of Claude Code with none picked says «Own setting» till its program has said its mode', { at0, spoke });
  const agyBack = (await wentBack(mod, 'antigravity', { permissionModeNamed: 'request-review' })).face();
  ok(agyBack.label === 'Request review', 'a program that named its mode at its start is drawn by that name there too', agyBack);
}

console.log('— ⑤ THE REFUSAL BY NAME: agy cannot take it ⇒ effort_not_supported with its levels, never dropped');
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const Wp = (f) => '/w/' + f;
const registry = () => createAdapterRegistry({
  claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: Wp('chat-wrapper.js'), codexChatWrapper: Wp('codex-chat-wrapper.js'),
  acpWrapper: Wp('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: Wp('pty-wrapper.js'), buffersDir: '/b',
});
const caught = (fn) => { try { fn(); return null; } catch (e) { return e; } };
{
  const e1 = caught(() => AGY.agyFlags({ effort: 'ultracode' }));
  ok(e1?.code === 'effort_not_supported' && J(e1.levels) === J(FIVE) && verdictOf(/Antigravity has no reasoning effort "ultracode" — agy --effort takes low, medium, high, xhigh, max/.test(e1.message)),
    'agyFlags({effort: ultracode}) THROWS effort_not_supported naming agy\'s five (was: silently no --effort)', e1?.message);
  ok(J(AGY.agyFlags({ effort: 'max' })) === '["--effort","max"]' && J(AGY.agyFlags({ effort: '' })) === '[]', 'a level agy has rides --effort; Default (\'\') rides nothing');
  const agy = registry().get('antigravity');
  const e2 = caught(() => agy.buildSessionArgs({ mode: 'chat', effort: 'ultracode' })), e3 = caught(() => agy.formatSetEffort('ultracode'));
  ok(e2?.code === 'effort_not_supported' && e3?.code === 'effort_not_supported', 'the chat spawn spec and the mid-session pick (formatSetEffort) refuse it the same way', [e2?.message, e3?.message]);
  ok(agy.buildSessionArgs({ mode: 'chat', effort: 'xhigh' }).env.AGY_WEBUI_EFFORT === 'xhigh' && JSON.parse(agy.formatSetEffort('low')).effort === 'low',
    'a level agy has: AGY_WEBUI_EFFORT carries it; the pick is the ACP set-effort frame');
  const ws = read('src/ws-handler.js');
  ok(gateOf(/try \{ effortLine = adapter\.formatSetEffort\(data\.effort\); \}\s*catch \(e\) \{\s*if \(e\?\.code === 'effort_not_supported'\) \{ try \{ ws\.send\(JSON\.stringify\(\{ type: 'error', code: e\.code, scope: 'action', sessionId: data\.sessionId, effort: e\.effort, levels: e\.levels/.test(ws))
    && ws.indexOf('effortLine = adapter.formatSetEffort') < ws.indexOf('session._effort = data.effort || null;'),
    'ws set-effort: a refused pick answers the client by name BEFORE anything is written or remembered as the session\'s effort');
}
const SOCK = scratchDir('effort-sock'), BUF = buffersOf('effort-hub'), CWD = scratchDir('effort-cwd');
async function drive(mod, data, reg = registry(), notices = null) {
  const sent = [], spawned = [], active = new Map(), noop = () => undefined;
  const ctx = new Proxy({
    ...(notices ? { serverNotice: (key, words, o) => { notices.push({ key, words, i18n: o && o.i18n }); return 1; } } : {}),
    activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: reg, hosts: null, accounts: null, os, fs, path,
    execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: Wp('pty-wrapper.js'), CHAT_WRAPPER: Wp('chat-wrapper.js'),
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
    serverSetting: noop, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null,
    pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
    setupSessionPty: (s, id, p) => { s.pty = p; },
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = mod.createWsCreateHandler({
    ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: '/home/u' }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
    execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null,
    getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p,
  });
  await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'chat', cwd: CWD, reqId: 'r1', ...data }, new Set());
  return { sent, spawned };
}
/** the verdict of an antigravity create asking ultracode: '' = refused by name, nothing spawned */
const refusedByName = (x) => {
  const err = x.sent.find((m) => m.type === 'error');
  if (x.spawned.length) return `SPAWNED (AGY_WEBUI_EFFORT=${J(x.spawned[0].env?.AGY_WEBUI_EFFORT)}) — the pick dropped, no word`;
  if (!err || err.code !== 'effort_not_supported' || J(err.levels) !== J(FIVE) || !/"ultracode"/.test(err.message)) return `no named refusal: ${J(x.sent).slice(0, 200)}`;
  return '';
};
const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
{
  const nx = [];
  const x = await drive(wsCreate, { backend: 'antigravity', effort: 'ultracode' }, registry(), nx);
  ok(gateOf(/^SPAWNED \(AGY_WEBUI_EFFORT=""\)/.test(refusedByName(x))) && verdictOf(nx.some((n) => /^effort-verdict-/.test(n.key) && /«ultracode» is not one of/.test(n.words))),
    'the REAL ws-create (主开发 r5979 (c), RESTATED — was: refused by name): an antigravity create asking ultracode (a word agy has none for — a stored pair of an older release) starts at agy\'s default with the word DROPPED and SAID; the verdict judges it before the word fence', { x: refusedByName(x), said: nx.map((n) => n.words) });
  // RESTATED (r5749, law 9 — the old case: «an antigravity create asking high carries --effort high» for any model): a model that
  // carries its own level rides NO --effort (the CLI refused a second one); the level it has is the model's own
  const y = await drive(wsCreate, { backend: 'antigravity', model: 'gemini-4-argon-high', effort: 'high' });
  ok(y.spawned.length === 1 && y.spawned[0].env.AGY_WEBUI_EFFORT === '' && y.spawned[0].env.AGY_WEBUI_MODEL === 'gemini-4-argon-high' && !y.sent.some((m) => m.type === 'error'),
    'an antigravity create on gemini-4-argon-high asking its own «high»: the model rides, NO --effort beside it (AGY_WEBUI_EFFORT empty) — its slug is its level', y.spawned[0]?.env?.AGY_WEBUI_EFFORT);
  const z = await drive(wsCreate, { backend: 'claude', effort: 'ultracode' });
  ok(z.spawned.length === 1 && !z.sent.some((m) => m.type === 'error'), 'claude asking ultracode still starts (it IS claude\'s own extra) — the refusal is per harness');  // r5979 (e): the effort REACHES the spawn on the roads the verdict leaves alone (claude's levels and extra; a codex model with no held row)
  const zm = await drive(wsCreate, { backend: 'claude', effort: 'max' }), cx = await drive(wsCreate, { backend: 'codex', model: 'gpt-typed-by-hand', effort: 'ultra' });
  const carries = (sp, v) => !!sp && (JSON.stringify(sp.args || []).includes(v) || JSON.stringify(sp.env || {}).includes(`"${v}"`));
  ok(gateOf(carries(z.spawned[0], 'ultracode')) && gateOf(carries(zm.spawned[0], 'max')) && cx.spawned.length === 1 && gateOf(carries(cx.spawned[0], 'ultra')) && !cx.sent.some((m) => m.type === 'error'),
    'the effort REACHES the spawn where the verdict judges nothing: claude «ultracode» and «max», a codex model with no held row «ultra» (the server never drops a codex effort)', { z: z.spawned[0] && (z.spawned[0].args || []).join(' ').slice(0, 200), cx: cx.spawned.length });
}

console.log('— ⑦ THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749): NO DOOR OFFERS OR SENDS A PAIR THE HARNESS WILL REFUSE');
// The owner (2026-11-28): New Session's model list (agy's own rows, «Gemini 4 Carbon (High)») beside a free effort choice — any
// effort but automatic started a conversation the CLI ended at once (that model has no «max» effort; available low, medium,
// high) and its resume sent the same pair again. ONE pure verdict (src/effort-verdict.js) at every door; stand-in catalogues only.
const EV = require(path.join(REPO, 'src/effort-verdict.js'));
const agyUi = H.get('antigravity').ui;
const vOf = (ui, model, effort, extra = {}) => EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model, effort, ...extra });
{
  const a1 = vOf(agyUi, 'gemini-4-carbon-high', 'max');
  ok(a1.kind === 'fixed' && a1.fixed === 'high' && a1.effort === '' && gateOf(a1.changed) && a1.why === 'fixed',
    'the owner\'s pair, gemini-4-carbon-high + «max»: FIXED «high» (the slug\'s level, one of agy\'s own --effort words) — nothing sent, a CHANGE to say', a1);
  const a2 = vOf(agyUi, 'gemini-4-carbon-high', 'high');
  ok(a2.kind === 'fixed' && !a2.changed && a2.effort === '', 'the same model asked its own level: fixed, no change to say, still no second --effort', a2);
  const a3 = vOf(agyUi, '', 'high'), a4 = vOf(agyUi, 'claude-opus-5-5', 'low');
  ok(a3.kind === 'choose' && !a3.changed && a3.effort === 'high' && J(a3.offer) === J(FIVE) && a4.kind === 'choose' && a4.effort === 'low' && !a4.changed,
    'agy\'s own default (no slug) and a typed slug with no level KEEP THE RELEASE\'S ROAD (主开发 r5979 (a): no capture shows the CLI refusing an effort there): its five levels offered, the effort SENT', [a3.kind, a3.effort, a4.kind, a4.effort]);
  const rows = H.get('antigravity').models().filter((m) => m.id);
  ok(rows.length >= 14 && verdictOf(rows.every((m) => vOf(agyUi, m.id, '').kind === 'fixed')),
    `every shipped agy row (${rows.length}: agy models 1.5.5 measured + the docs' slugs) carries its level in its slug: each is FIXED — no second effort control on agy`, rows.filter((m) => vOf(agyUi, m.id, '').kind !== 'fixed').map((m) => m.id));
  const cxUi = H.get('codex').ui;
  const c1 = EV.effortVerdict({ ui: cxUi, model: 'gpt-a', row: CATALOG.codex[0], effort: 'max' }), c2 = EV.effortVerdict({ ui: cxUi, model: 'gpt-a', row: CATALOG.codex[0], effort: 'xhigh' });
  ok(c1.kind === 'choose' && J(c1.offer) === J(['low', 'medium', 'high', 'xhigh']) && gateOf(c1.changed) && c1.why === 'not-offered' && c2.effort === 'xhigh' && !c2.changed,
    'codex (a stand-in catalogue): the MODEL\'s own levels — «max» is not gpt-a\'s ⇒ falls to automatic; «xhigh» is', [c1.why, c2.effort]);
  const k1 = vOf(H.get('claude').ui, 'claude-fable-5-1', 'max'), o1 = vOf(H.get('opencode').ui, 'm', 'high');
  ok(k1.kind === 'choose' && k1.effort === 'max' && !k1.changed && o1.kind === 'none' && verdictOf(o1.changed),
    'claude (its levels are its CLI\'s --help parse, a menu\'s fact): a server door judges the model axis only — «max» kept; opencode (no effort menu): none', [k1.kind, o1.kind]);
  const said = EV.effortSaid(a1, { model: 'gemini-4-carbon-high' }), no = EV.effortRefusal(a1, { model: 'gemini-4-carbon-high' });
  ok(gateOf(said) && said.words === 'In This conversation, gemini-4-carbon-high sets its own effort (high), so «max» was not sent: it runs at the model\'s own level.' && said.key === EV.EFFORT_WORDS.fixed && said.params.was === 'max'
    && gateOf(no) && no.code === 'effort_not_for_model' && no.message === 'Effort not changed: gemini-4-carbon-high sets its own effort (high). Pick another model for another level.',
    'the words: said once (the model, its level, the value not sent) and the refusal by name — no path, no account', [said?.words, no?.message]);
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [...Object.values(EV.EFFORT_WORDS), ...Object.values(EV.REFUSAL_WORDS), '{level} — set by the model', 'Set by the model', 'Set by the model: {model} carries its own effort ({level}) — there is no second choice'];
  ok(verdictOf(keys.every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'))), 'every sentence of the verdict has its zh and ja row', keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':')));
}
{
  const notices = [];
  const s1 = await drive(wsCreate, { backend: 'antigravity', model: 'gemini-4-carbon-high', effort: 'max' }, registry(), notices);
  const n1 = notices.filter((n) => /^effort-verdict-/.test(n.key));
  ok(s1.spawned.length === 1 && s1.spawned[0].env.AGY_WEBUI_EFFORT === '' && s1.spawned[0].env.AGY_WEBUI_MODEL === 'gemini-4-carbon-high' && !s1.sent.some((m) => m.type === 'error')
    && n1.length === 1 && gateOf(/^In .+, gemini-4-carbon-high sets its own effort \(high\), so «max» was not sent/.test(n1[0].words)) && n1[0].i18n?.key === EV.EFFORT_WORDS.fixed,
    'THE STORED PAIR STARTS (r5749 (5)): the REAL ws-create given the owner\'s pair (what a resume re-sends) STARTS — the model rides, «max» does NOT — and SAYS once, by name, what it changed', { env: s1.spawned[0]?.env?.AGY_WEBUI_EFFORT, notices: n1 });
  const cr = s1.sent.find((m) => m.type === 'created');
  ok(!!cr && cr.effort === null && cr.effortSent === '' && cr.effortDropped === 'max' && gateOf(/^In /.test(n1[0]?.words || '')) && verdictOf(/^effort-verdict-antigravity:/.test(n1[0]?.key || '')),
    'its reply says it SENT no effort (effortSent \'\', so the creator\'s chip never falls back to «max») and names the value not sent (the creator mends the saved pair); the notice names the conversation and is keyed by it, not by the start', { effort: cr?.effort, dropped: cr?.effortDropped, key: n1[0]?.key });
  const notices2 = [];
  const s2 = await drive(wsCreate, { backend: 'antigravity', effort: 'high' }, registry(), notices2);
  ok(s2.spawned.length === 1 && s2.spawned[0].env.AGY_WEBUI_EFFORT === 'high' && !notices2.some((n) => /^effort-verdict-/.test(n.key)),
    'agy\'s own default model asked «high» (a carried default): starts WITH --effort high, as the release did, nothing said (r5979 (a))', notices2.map((n) => n.words));
  // r5979 (c): a STORED word of an older release on a harness whose models carry their level — dropped and said, never a refusal by name
  const notices3 = [];
  const s3 = await drive(wsCreate, { backend: 'antigravity', model: 'gemini-4-carbon-high', effort: 'ultracode' }, registry(), notices3);
  ok(s3.spawned.length === 1 && s3.spawned[0].env.AGY_WEBUI_EFFORT === '' && !s3.sent.some((m) => m.type === 'error') && verdictOf(notices3.some((n) => /^effort-verdict-/.test(n.key) && /«ultracode» was not sent/.test(n.words))),
    'A STORED WORD agy has none for («ultracode», an older release\'s) beside a levelled model: the start runs at the model\'s level and SAYS it — never a refusal by name (the verdict runs before the word fence there)', { spawned: s3.spawned.length, sent: s3.sent.map((m) => m.type), notices: notices3.map((n) => n.words) });
}
{
  const CS = require(path.join(REPO, 'src/conversation-spec.js')), OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const T = OPS.specTables();
  const r1 = CS.openSpecVerdict({ backend: 'antigravity', cwd: '/w', model: 'gemini-4-carbon-high', effort: 'max' }, T);
  const r2 = CS.openSpecVerdict({ backend: 'antigravity', cwd: '/w', model: 'gemini-4-carbon-high' }, T), r3 = CS.openSpecVerdict({ backend: 'claude', cwd: '/w', effort: 'max' }, T);
  const r5 = CS.openSpecVerdict({ backend: 'antigravity', cwd: '/w', model: 'gemini-4-carbon-high', effort: 'high' }, T), r6 = CS.openSpecVerdict({ backend: 'antigravity', cwd: '/w', effort: 'medium' }, T);
  ok(r1.ok === false && r1.code === 'effort_not_for_model' && gateOf(/^gemini-4-carbon-high sets its own effort \(high\)/.test(r1.why)) && r2.ok === true && r3.ok === true && r5.ok === true && r6.ok === true && T.byBackend.antigravity?.ui?.modelEffort === 'slug-suffix',
    'THE AUTOMATION ROAD (vibespace-api conversations open), its effort row kept (r5979 (b)): the owner\'s pair is refused BY THE VERDICT (effortPair, the model\'s level named); the model\'s own level, the model alone, agy\'s default with «medium» and claude\'s «max» open', [r1, r2.ok, r3.ok, r5.ok, r6.ok]);
  const fx = T.effortPair('antigravity', 'gemini-4-carbon-high', 'max');
  ok(gateOf(fx) && fx.code === 'effort_not_for_model' && fx.fixed === 'high' && T.effortPair('antigravity', 'gemini-4-carbon-high', 'high') === null, 'the real tables hand the open spec THE verdict (effortPair): the owner\'s pair refused with the model\'s level; its own level lawful', fx);
  const STAND = { backends: ['stand'], byBackend: { stand: { models: [], modelFree: true, efforts: FIVE, effortFree: false, permissionModes: [], ui: agyUi } },
    effortPair: (b, m, e) => EV.effortRefusal(EV.effortVerdict({ ui: agyUi, levels: EV.declaredLevelsOf(agyUi), model: m, effort: e }), { model: m || 'stand' }) };
  const r4 = CS.openSpecVerdict({ backend: 'stand', cwd: '/w', model: 'gemini-4-carbon-high', effort: 'max' }, STAND);
  ok(r4.ok === false && r4.code === 'effort_not_for_model' && verdictOf(/^gemini-4-carbon-high sets its own effort \(high\)/.test(r4.why)), 'a harness that still OFFERS levels (a stand-in table) whose model carries its own: the PURE open spec refuses the pair by name, the verdict handed in by its tables', r4);
  globalThis.__effortStand = STAND;
}
{
  const { ChatStatusBar } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href);
  globalThis.document = { createElement: (t) => new FakeEl(t) };
  const bar = new ChatStatusBar({ send() {} }, 'sid-fixed', { backend: 'antigravity', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
  bar.applyStatus({ model: 'gemini-4-carbon-medium' });
  const m = bar.element.children.find((c) => c.getAttribute('data-chip') === 'model');
  ok(!!m && verdictOf(/data-door-part="effort" data-raw="medium" title="Set by the model: gemini-4-carbon-medium carries its own effort \(medium\)/.test(m.innerHTML)), 'THE REAL BAR: on gemini-4-carbon-medium the effort part is the model\'s «medium», said as the model\'s', m?.innerHTML?.slice(0, 200));
}

console.log('— ⑥ MUTANTS: each restores the base shape in a copy ⇒ the leg goes RED');
{
  const M = mutantCopies('chat-status-bar-effort', REPO);
  const src = read('src/harness-efforts.js');
  const A = "  return { backend, ...effortAnswerFor(harness, { cliLevels, catalogModels: catalog?.[backend] || [], model }), permissionModes: permissionModes || [] };\n";
  ok(src.split(A).length === 2, 'setup: the answer is ONE identifiable statement in src/harness-efforts.js');
  const base = M.load('src/harness-efforts.js', editAnchor(src, A, "  return { backend, ...effortAnswerFor(harnessOf('claude'), { cliLevels }), permissionModes: permissionModes || [] }; // the base: claude's answer to every backend\n", "src/harness-efforts.js"), 'claude-for-all');
  const v = judgeAnswers(base.sessionOptionsAnswer);
  ok(gateOf(/^antigravity: \[\["low","medium","high","xhigh","max"\],\["ultracode"\]\]/.test(v[0])) && verdictOf(/^opencode: /.test(v[5])),
    'MUTANT the route answering claude\'s rows to every backend (2.369.336) ⇒ ② RED: antigravity gets ultracode, opencode a ladder', v.filter(Boolean));
  const asrc = read('src/adapters/agy.js');
  const R = "  if (!v || AGY_EFFORTS.includes(v)) return null;\n";
  ok(asrc.split(R).length === 2, 'setup: the refusal is ONE identifiable statement in src/adapters/agy.js');
  const mut = M.load('src/adapters/agy.js', editAnchor(editAnchor(asrc, R, "  return null; // the base: no refusal\n", "src/adapters/agy.js"), "          AGY_WEBUI_EFFORT: effort || '',", "          AGY_WEBUI_EFFORT: AGY_EFFORTS.includes(effort) ? effort : '',", "src/adapters/agy.js"), 'agy-drops');
  const reg = registry(), real = reg.get('antigravity');
  const mutAgy = new mut.AgyAdapter(real.config);
  const mutE = caught(() => mutAgy.buildSessionArgs({ mode: 'chat', effort: 'ultracode' })), realE = caught(() => real.buildSessionArgs({ mode: 'chat', effort: 'ultracode' }));
  ok(!mutE && gateOf(realE) && realE.code === 'effort_not_supported', 'MUTANT the agy adapter dropping instead of refusing (2.369.336) ⇒ the spawn spec\'s refusal leg RED: the copy builds a spec for «ultracode» without a word (ws-create now drops and says it before the adapter — r5979 (c))', { mut: mutE && mutE.code, real: realE && realE.code });
  const bsrc = read('src/lib/chat-status-bar.js');
  const G1 = '    if (status.permissionModes?.length) this._permissionModes = status.permissionModes;\n';
  const G2 = "    const modes = this._permissionModes?.length ? this._permissionModes : ['default', 'acceptEdits', 'bypassPermissions', 'plan', 'auto'];\n";
  ok(bsrc.split(G1).length === 2 && bsrc.split(G2).length === 2, 'setup: the bar\'s two `[]` guards are ONE identifiable line each in src/lib/chat-status-bar.js');
  const baseBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(editAnchor(bsrc, G1, '    if (status.permissionModes) this._permissionModes = status.permissionModes;\n', "src/lib/chat-status-bar.js"),
    G2, "    const modes = this._permissionModes || ['default', 'acceptEdits', 'bypassPermissions', 'plan', 'auto'];\n", "src/lib/chat-status-bar.js"), 'perm-empty', { esm: true })).href);
  const e = await permMenu(baseBar, 'antigravity', { model: 'gemini-4-argon-high', permissionMode: 'bypassPermissions', permissionModes: [] });
  ok(!!e && gateOf(Array.isArray(e.items)) && e.items.length === 0 && J(e.list) === '[]', 'MUTANT the base guards (2.369.353: `[]` is truthy) ⇒ ④b RED: the status\'s [] replaced the declared list and the chip opens an EMPTY menu', { items: e?.items, list: e?.list });
  const deafBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(bsrc, "chipArgsSay(this._app?.settings, this._backend, { picked: byHand || this._statusPermMode || '', hand: !!byHand })", "''", 'src/lib/chat-status-bar.js'), 'perm-args-unread', { esm: true })).href);
  const dm = await permMenu(deafBar, 'claude', { permissionMode: 'plan' }, { settings: { get: () => '--permission-mode plan' } });
  ok(J(dm.items) === J(am.BACKEND_META.claude.permissionModes), 'MUTANT the bar that never reads the instance\'s extra arguments (before row B-4492) ⇒ ④b RED: the modes alone, and not a word that a less strict pick ends with this run', dm.items);
  const blindBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(bsrc, 'hand: !!byHand', 'hand: false', 'src/lib/chat-status-bar.js'), 'perm-hand-unread', { esm: true })).href);
  const bm = await permMenu(blindBar, 'claude', { permissionMode: 'plan' }, { settings: { get: () => '--dangerously-' + 'skip-permissions' } }, false, 'plan');
  ok(bm.items.length === am.BACKEND_META.claude.permissionModes.length + 1, 'MUTANT the bar that does not read whose the mode is ⇒ ④b RED: a mode picked by hand, which the next start keeps, is said to end there', bm.items);
  const NAMED = "    const permNamed = this._statusPermMode ? '' : (this._statusPermNamed || '');\n";
  ok(bsrc.split(NAMED).length === 2, 'setup: the named mode is read at ONE identifiable line in src/lib/chat-status-bar.js');
  const unnamedBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(bsrc, NAMED, "    const permNamed = '';\n", 'src/lib/chat-status-bar.js'), 'perm-named-unread', { esm: true })).href);
  const un = await namedFace(unnamedBar, 'always-proceed');
  const UNREAD = "|| (permUnread || permOwn ? '' : 'default');", FACE = "const permLabel = permUnread ? t('Not known') : ";
  ok(bsrc.split(UNREAD).length === 2 && bsrc.split(FACE).length === 2, 'setup: the word for a mode nobody has read stands at ONE identifiable place each in src/lib/chat-status-bar.js');
  const defaultBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(editAnchor(bsrc, UNREAD, "|| 'default';", 'src/lib/chat-status-bar.js'), FACE, 'const permLabel = ', 'src/lib/chat-status-bar.js'), 'perm-unread-default', { esm: true })).href);
  const asDefault = [(await wentBack(defaultBar, 'claude')).face(), (await wentBack(defaultBar, 'codex')).face()].map((x) => `${x.label}/${x.raw}`);
  ok(J(asDefault) === J(['Ask every time/default', 'Default/default']), 'MUTANT the bar that falls back to its default word (the release) ⇒ ④b RED: a run with full access, gone back into, is shown as «Ask each time» or «Default»', asDefault);
  ok(un.label === 'Default' && un.raw === 'default' && un.danger === false, 'MUTANT the bar that never reads the named mode (the release) ⇒ ④b RED: the program runs with every tool allowed and the chip says «Default»', un);
}
{
  // THE CLIENT DOORS' ONE VIEW (src/effort-verdict.js effortDoorView, read by New Session and the parameters popover through
  // agent-meta's effortDoorViewFor): the options a door offers, the value it holds, the fact and the note — driven, not pinned
  const OPTS = [{ value: '', label: 'Auto' }, ...FIVE.map((v) => ({ value: v, label: v }))];
  const d1 = EV.effortDoorView({ ui: agyUi, options: OPTS, model: 'gemini-4-carbon-high', effort: 'max' });
  ok(J(d1.offered.map((o) => o.value)) === '[""]' && d1.value === '' && d1.fact === 'fixed' && d1.v.fixed === 'high' && d1.note === 'fixed',
    'a door on the owner\'s pair: offers ONLY the automatic head (no level beside a model that fixes its own), holds \'\', shows «high» as a fact, says why', d1);
  const cxUi = H.get('codex').ui;
  const d2 = EV.effortDoorView({ ui: cxUi, options: [{ value: '' }, ...['minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'].map((v) => ({ value: v }))], model: 'gpt-a', row: CATALOG.codex[0], effort: 'ultra' });
  ok(J(d2.offered.map((o) => o.value)) === J(['', 'low', 'medium', 'high', 'xhigh']) && d2.value === '' && d2.note === 'not-offered' && !d2.fact,
    'codex on gpt-a (a stand-in catalogue row): offers gpt-a\'s OWN levels only; «ultra» it does not take falls to automatic, said', d2.offered.map((o) => o.value));
  const d3 = EV.effortDoorView({ ui: H.get('claude').ui, options: [{ value: '' }, { value: 'low' }], model: 'claude-fable-5-1', effort: 'xhigh' });
  ok(d3.value === 'xhigh' && !d3.note && d3.offered.length === 2, 'claude (its levels the LOCAL --help parse — a paired machine\'s CLI may know more): never judged «not offered», a saved «xhigh» kept', d3);
  const app = read('src/lib/app.js'), card = read('src/lib/session-card.js'), bar = read('src/lib/chat-status-bar.js');
  ok(gateOf(app.includes('const dv = effortDoorViewFor(be, { options: cfg.efforts, model, row: catRow, effort: was });')) && gateOf(app.includes("effortSel.dispatchEvent(new Event('change'))"))
    && gateOf(card.includes('const dv = effortPopoverRow(backend, {')) && gateOf(card.includes("const noCustom = key === 'effort' && !!uiRow(backend).modelEffort;"))
    && gateOf(app.includes("let effort = this.settings.get(`${prefix}.defaultEffort`) ?? '';")) && !app.includes('uiRow(backend).modelEffort ? \'\''),
    'the wiring: New Session and the popover draw THAT view (the footer told by a change event; Custom… effort gone only where a harness\'s models carry their own); the harness\'s default effort STAYS (r5979 (b)) and the view judges it');
  ok(gateOf(bar.includes("const reEffort = this._statusEffort ? effortVerdictFor(this._backend, { model, effort: this._statusEffort, asHub: true }) : null;")) && verdictOf(read('src/lib/session-lifecycle.js').includes('msg.effortDropped')),
    'the bar\'s model pick judges the saved effort again; the creator mends the conversation\'s saved pair when the start names a dropped value');
}
{
  // THE TWO DOORS OF A RUNNING CONVERSATION, DRIVEN: the REAL ws-handler over fake sockets (test-codex-history-line's rig), an agy
  // conversation with a stored effort, the real agy adapter's frames written to a stand-in pty
  const os2 = require('os');
  const scene = async (WSH, { model = 'gemini-4-carbon-high', effort = 'max', frame }) => {
    const sid = `w-eff-${Math.random().toString(36).slice(2, 8)}`, sessions = new Map(), writes = [], metas = [], notes = [], frames = [];
    const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, adapterRegistry: registry(), BUFFERS_DIR: BUF, SOCKETS_DIR: SOCK, fs, path, os: os2, telemetry: { record() { } },
      serverNotice: (k, w) => { notes.push({ k, w }); return 1; }, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
      readSessionMeta: () => ({}), writeSessionMeta: (n, m) => { metas.push(m); return Promise.resolve(true); }, readLayouts: () => ({}), writeLayouts() { } },
      { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
    const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
    WSH.registerWsHandler(wss, ctx);
    sessions.set(sid, { backend: 'antigravity', mode: 'chat', name: 'effort scene', clients: new Map(), sockName: 'cw-eff', buffer: '', _effort: effort, _spawnModel: model, pty: { write: (t) => writes.push(String(t)) } });
    const h = {}, sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    wss.clients.add(sock); on.connection(sock);
    await h.message(JSON.stringify({ ...frame, sessionId: sid }));
    for (let k = 0; k < 20; k++) await new Promise((r) => setTimeout(r, 5));
    const kinds = writes.map((w) => { try { const j = JSON.parse(w); return `${j.type}:${j.type === 'set-effort' ? j.effort : j.model}`; } catch { return '?'; } });
    return { kinds, metas, notes, frames, session: sessions.get(sid) };
  };
  globalThis.__effortScene = scene;
  const WSH = require(path.join(REPO, 'src/ws-handler.js'));
  const m1 = await scene(WSH, { model: 'gemini-4-carbon-high', effort: 'max', frame: { type: 'set-model', model: 'gemini-4-carbon-medium', reqId: 'r1' } });
  ok(J(m1.kinds) === J(['set-effort:', 'set-model:gemini-4-carbon-medium']) && m1.session._effort === null && gateOf(m1.metas.some((m) => m.effort === null)) && verdictOf(m1.notes.some((n) => /^effort-verdict:/.test(n.k) && /«max» was not sent/.test(n.w))),
    'SET-MODEL, DRIVEN (r5749 (3)): a stored «max», the model changed to gemini-4-carbon-medium — the effort is set back (set-effort \'\') BEFORE the model reaches the CLI, remembered as none, SAID', { kinds: m1.kinds, effort: m1.session._effort, notes: m1.notes });
  const m2 = await scene(WSH, { model: 'gemini-4-carbon-high', effort: 'medium', frame: { type: 'set-model', model: 'gemini-4-carbon-medium', reqId: 'r2' } });
  ok(J(m2.kinds) === J(['set-effort:', 'set-model:gemini-4-carbon-medium']) && !m2.notes.some((n) => /^effort-verdict:/.test(n.k)),
    '…the new model\'s OWN level held («medium» beside gemini-4-carbon-medium): still set back — never a second --effort beside a model that fixes its own — and nothing to say', m2.kinds);
  const e1 = await scene(WSH, { model: 'gemini-4-carbon-high', effort: '', frame: { type: 'set-effort', effort: 'max' } });
  ok(e1.kinds.length === 0 && verdictOf(e1.frames.some((f) => f.type === 'error' && f.code === 'effort_not_for_model' && f.fixed === 'high' && /sets its own effort \(high\)/.test(f.message))),
    'SET-EFFORT, DRIVEN: «max» on gemini-4-carbon-high is REFUSED BY NAME (effort_not_for_model, the model\'s level), nothing written', { kinds: e1.kinds, frames: e1.frames.map((f) => f.code) });
  const e2 = await scene(WSH, { model: 'gemini-4-carbon-high', effort: '', frame: { type: 'set-effort', effort: 'high' } });
  ok(e2.kinds.length === 0 && !e2.frames.some((f) => f.type === 'error'), '…its own «high» asked: nothing to send (no second --effort), no refusal', e2.kinds);
}

console.log('— ⑦b 主开发 r5979: a page\'s list judges nothing; a saved choice changes only by a press; the bar clears only where the hub resets');
{
  const MAm = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href);
  // M1: a Codex model with NO held row (typed by hand, the list not yet arrived) and a saved level the page's list lacks
  const pageList = [{ value: '' }, { value: 'low' }, { value: 'medium' }, { value: 'high' }];
  const dvNoRow = MAm.effortDoorViewFor('codex', { options: pageList, model: 'gpt-typed-by-hand', effort: 'ultra' });
  ok(dvNoRow.value === 'ultra' && !dvNoRow.note && dvNoRow.v.kind === 'choose', 'M1: a Codex model with no held row keeps its saved «ultra» — a page\'s list is not the model\'s own (judged «not offered» only by a held row or a declared list)', { value: dvNoRow.value, note: dvNoRow.note });
  const dvRow = MAm.effortDoorViewFor('codex', { options: pageList, model: 'gpt-x', row: { id: 'gpt-x', efforts: ['low', 'medium'] }, effort: 'ultra' });
  ok(dvRow.value === '' && dvRow.note === 'not-offered', '…a model whose OWN held row lacks it is judged «not offered» (the row decides)', { value: dvRow.value, note: dvRow.note });
  const card = read('src/lib/session-card.js');
  ok(gateOf(card.includes("        if (dv.write) { overrides.effort = dv.value; persistOverrides(); }")) && gateOf(card.includes("el.addEventListener('change', () => { if (personPut(el)) judgeEffort(true); });"))   /* B-b589 (r6227, law 9): a fill's change of the custom box writes nothing */ && gateOf(card.includes('judgeEffort(false);')) && verdictOf(card.includes('const dv = effortPopoverRow(backend, {')),
    'M1: the parameters popover draws THROUGH effortPopoverRow and writes only what it says to write (a press)');
  // r6090 (3): THE POPOVER OPENED AND CLOSED WITH NOTHING PRESSED — the row's own decision driven, the saved effort read back
  const held = [{ id: 'gpt-x', efforts: ['low', 'medium'] }];
  MAm.noteModelCatalog && MAm.noteModelCatalog('codex', held);
  const pageList2 = [{ value: '' }, { value: 'low' }, { value: 'medium' }, { value: 'high' }, { value: '__custom__' }];
  const saved = { model: 'gpt-x', effort: 'ultra' };
  const opened = MAm.effortPopoverRow('codex', { options: pageList2, model: saved.model, effort: saved.effort, press: false });
  if (opened.write) saved.effort = opened.value;   // the popover's own rule: it writes only what the row says to write
  ok(saved.effort === 'ultra' && opened.value === 'ultra' && opened.note === null && gateOf(opened.offered.some((o) => o.value === 'ultra')) && !opened.write,
    'r6090 (3) M1 DRIVEN: a Codex popover opened and closed with nothing pressed — the saved «ultra» is read back UNCHANGED, drawn as SAVED (the select on it), no «back to automatic» sentence', JSON.stringify({ saved, opened: { value: opened.value, note: opened.note } }));
  const pressed = MAm.effortPopoverRow('codex', { options: pageList2, model: 'gpt-x', effort: 'ultra', press: true });
  ok(!pressed.write && pressed.value === 'ultra', 'r6090 (2): a Codex level the held row lacks is drawn as the START WILL SEND IT, even after a press (the hub judges no catalogue — the next start sends «ultra»)', JSON.stringify(pressed));
  const agyDraw = MAm.effortPopoverRow('antigravity', { options: [{ value: '' }, ...FIVE.map((v) => ({ value: v }))], model: 'gemini-4-carbon-high', effort: 'max', press: false });
  const agyPress = MAm.effortPopoverRow('antigravity', { options: [{ value: '' }, ...FIVE.map((v) => ({ value: v }))], model: 'gemini-4-carbon-high', effort: 'max', press: true });
  ok(agyDraw.note === 'fixed' && agyDraw.value === '' && !agyDraw.write && gateOf(agyPress.write) && agyPress.value === '', '…the sentence is said only where the HUB will drop the level (agy beside a levelled model): drawn so, written only on a press', JSON.stringify({ agyDraw: [agyDraw.note, agyDraw.write], agyPress: agyPress.write }));
  const app = read('src/lib/app.js');
  ok(gateOf(app.includes('this._nsEffortBe = be;')) && gateOf(app.includes('this._judgeSessionEffort(this._nsEffortBe, { person: true })')) && !app.includes('this._judgeSessionEffort(be, { person: true }); } }); }'),
    'M2: New Session\'s ONE effort listener judges a pick as the harness the dialog holds NOW (driven in the heavy test-new-session-dialog: fill as Claude, switch to Codex, pick)');
  // (d) the Codex switch: the hub never resets a Codex effort (no declared list, no held row there) — the bar keeps the chip too
  const hubV = require(path.join(REPO, 'src/effort-verdict.js')).effortVerdict({ ui: H.get('codex').ui, levels: require(path.join(REPO, 'src/effort-verdict.js')).declaredLevelsOf(H.get('codex').ui), model: 'gpt-x', effort: 'ultra' });
  MAm.noteModelCatalog && MAm.noteModelCatalog('codex', [{ id: 'gpt-x', efforts: ['low', 'medium'] }]);
  const barV = MAm.effortVerdictFor('codex', { model: 'gpt-x', effort: 'ultra', asHub: true }), pageV = MAm.effortVerdictFor('codex', { model: 'gpt-x', effort: 'ultra' });
  ok(!hubV.changed && !barV.changed && barV.effort === 'ultra', '(d): a Codex switch to a model whose cached row lacks «ultra»: the hub keeps sending it, and the bar (judged as the hub) keeps the chip — never a chip that says what the CLI is not sent', { hub: hubV.changed, bar: barV.changed, page: pageV.changed });
}

console.log('— ⑦ RED CONTROLS: the release\'s shape restored in a copy ⇒ the leg goes RED');
{
  const M = mutantCopies('chat-status-bar-effort-verdict', REPO);
  const wsrc = read('src/ws-create.js');
  const VA = "            if (ev.kind !== 'choose' || ev.changed) { data.effort = ev.effort || undefined; data._effortJudged = true; }   // a model that fixes its effort (or takes none) is sent no --effort at all\n";
  const relWs = M.load('src/ws-create.js', editAnchor(wsrc, VA, '', 'src/ws-create.js'), 'ws-create-no-verdict');
  const notices = [];
  const x = await drive(relWs, { backend: 'antigravity', model: 'gemini-4-carbon-high', effort: 'max' }, registry(), notices);
  ok(x.spawned.length === 1 && x.spawned[0].env.AGY_WEBUI_EFFORT === 'max',
    'RED CONTROL (the release: no verdict at the start): the owner\'s pair (the plant, read: the copy spawned with it) rides --effort max beside gemini-4-carbon-high — the pair the CLI refused', x.spawned[0]?.env?.AGY_WEBUI_EFFORT);
  const csrc = read('src/conversation-spec.js');
  const CA = "    if (pair) return no('effort_not_for_model', 'effort', pair.message.replace(/^Effort not changed: /, ''));   // agent-facing: the fact, no «not changed» (nothing was yet)\n";
  const relCs = M.load('src/conversation-spec.js', editAnchor(csrc, CA, '', 'src/conversation-spec.js'), 'spec-no-pair');
  const r1 = relCs.openSpecVerdict({ backend: 'stand', cwd: '/w', model: 'gemini-4-carbon-high', effort: 'max' }, globalThis.__effortStand);
  ok(r1.ok === true && r1.spec?.effort === 'max', 'RED CONTROL (the release: no pair check on the automation road): the owner\'s pair OPENS', r1);
  const hsrc = read('src/ws-handler.js');
  const relWsh = M.load('src/ws-handler.js', editAnchor(hsrc, '                if (EV.resetsOnModelChange(ev)) {', '                if (false) {', 'src/ws-handler.js'), 'wsh-no-reset');
  const rm = await globalThis.__effortScene(relWsh, { model: 'gemini-4-carbon-high', effort: 'max', frame: { type: 'set-model', model: 'gemini-4-carbon-medium', reqId: 'r9' } });
  ok(J(rm.kinds) === J(['set-model:gemini-4-carbon-medium']) && rm.session._effort === 'max',
    'RED CONTROL (the release\'s set-model: the effort rides on): the model change (read by the copy: it wrote set-model) leaves «max» beside gemini-4-carbon-medium — the restart the CLI refuses', rm.kinds);
  const vsrc = read('src/effort-verdict.js');
  // r5979 reds: the tip at 02a929e5f restored in copies
  const amsrc = read('src/lib/agent-meta.js');
  const drawWrites = await import(pathToFileURL(M.write('src/lib/agent-meta.js', editAnchor(amsrc, "write: press === true && value !== was }", "write: value !== was }", 'src/lib/agent-meta.js'), 'draw-writes')).href);
  const dw = drawWrites.effortPopoverRow('antigravity', { options: [{ value: '' }, ...FIVE.map((v) => ({ value: v }))], model: 'gemini-4-carbon-high', effort: 'max', press: false });
  ok(dw.write === true, 'RED CONTROL M1 (02a929e5f: the draw writes): an agy popover opened with nothing pressed WRITES the mended value — the saved choice changed by a draw', JSON.stringify(dw));
  const pageJudges = M.load('src/effort-verdict.js', editAnchor(vsrc, "  const declared = Array.isArray(ui?.effortLevels);", "  const declared = Array.isArray(ui?.effortLevels) || ui?.effortLevels === 'model-catalog';", 'src/effort-verdict.js'), 'page-list-judges');
  const pj = pageJudges.effortDoorView({ ui: H.get('codex').ui, options: [{ value: '' }, { value: 'low' }, { value: 'medium' }, { value: 'high' }], model: 'gpt-typed-by-hand', effort: 'ultra' });
  ok(pj.value === '' && pj.note === 'not-offered', 'RED CONTROL M1 (02a929e5f: the page\'s list judges a Codex model with no row): the saved «ultra» is judged «not offered» — the draw would erase it', { value: pj.value, note: pj.note });
  const noneSlug = M.load('src/effort-verdict.js', editAnchor(vsrc, "  if (fixed) return out('fixed', { fixed, changed: !!was && was !== fixed, why: was && was !== fixed ? 'fixed' : null });\n", "  if (fixed) return out('fixed', { fixed, changed: !!was && was !== fixed, why: was && was !== fixed ? 'fixed' : null });\n  if (ui && ui.modelEffort === 'slug-suffix') return out('none', { changed: !!was, why: was ? 'none' : null });\n", 'src/effort-verdict.js'), 'none-for-no-level');
  const nn = noneSlug.effortVerdict({ ui: agyUi, levels: FIVE, model: '', effort: 'high' });
  ok(nn.kind === 'none' && verdictOf(nn.changed), 'RED CONTROL (a) (02a929e5f: a slug naming no level takes NONE): agy\'s default asked «high» drops it — the release sent it', nn);
  const relEv = M.load('src/effort-verdict.js', editAnchor(vsrc, "  const offered = options.filter((o) => o && (!o.value || (v.kind === 'choose' && (!v.offer || v.offer.includes(String(o.value))))));", '  const offered = options.filter(Boolean);', 'src/effort-verdict.js'), 'ev-no-filter');
  const rd = relEv.effortDoorView({ ui: agyUi, options: [{ value: '' }, ...FIVE.map((v) => ({ value: v }))], model: 'gemini-4-carbon-high', effort: 'max' });
  ok(verdictOf(rd.offered.some((o) => o.value === 'max')), 'RED CONTROL (a door that filters nothing): «max» is OFFERED beside gemini-4-carbon-high — the owner\'s pair, pickable', rd.offered.map((o) => o.value));
}

console.log('— ⑦ r11618 F2: a codex conversation on another machine — the ladder reads what the release read; the page\'s catalogue keeps its levels');
{
  // the codex effort ladder, opened through the bar's OWN delegated click (④b's rig); its two asks answered by a stand-in of the
  // route: the conversation's own answer (another machine's rows: an id and a label, NO levels — the route's remoteRows) and the
  // whole list (this hub's catalogue: levels, the delegation hint, the label)
  const MODEL = 'gpt-r11618';
  const REMOTE = { models: [{ id: '', label: 'Default' }, { id: MODEL, label: MODEL }] };
  const WHOLE = { codex: [{ id: '', label: 'Default' }, { id: MODEL, label: 'GPT R (made up)', efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'], multiAgentEffort: 'high', effortHints: { ultra: 'Hands the work to helpers (made up)' } }] };
  const ladder = async (mod, answer = REMOTE, model = MODEL, whole = WHOLE) => {
    globalThis.document = { createElement: (t) => new FakeEl(t), addEventListener() {}, removeEventListener() {} };
    globalThis.getComputedStyle = () => ({ position: 'relative', minWidth: '0' });
    const asked = [], picked = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => { asked.push(String(url)); const body = /\?session=/.test(String(url)) ? answer : whole; return { json: async () => JSON.parse(JSON.stringify(body)) }; };
    try {
      const bar = new mod.ChatStatusBar({ send(m) { if (m && m.type === 'set-effort') picked.push(m.effort); } }, 'sid-remote', { backend: 'codex', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
      bar.applyStatus({ model, effort: 'max' });
      const box = new FakeEl('div');
      box.getBoundingClientRect = () => ({ left: 0, top: 0, right: 800, bottom: 40, width: 800, height: 40 });
      box.querySelector = (sel) => box.children.find((c) => ('.' + c.className.split(' ').join('.')).includes(sel)) || null;
      bar._popupContainer = box;
      const effortEl = new FakeEl('span'); effortEl.className = 'chat-status-effort';
      effortEl.getBoundingClientRect = () => ({ left: 100, top: 0, right: 180, bottom: 30, width: 80, height: 30 });
      bar._onClick({ target: { closest: (sel) => (sel === '.chat-status-effort' ? effortEl : null) }, stopPropagation() {} });
      const dd = box.children.find((c) => /chat-status-dropdown/.test(c.className));
      for (let i = 0; i < 200 && dd && !dd.children.some((c) => typeof c.onclick === 'function'); i++) await new Promise((z) => setTimeout(z, 2));
      const items = dd ? dd.children.filter((c) => typeof c.onclick === 'function') : [];
      for (const it of items) it.onclick({ stopPropagation() {} });
      return { asked, levels: picked.filter(Boolean) };
    } finally { if (realFetch) globalThis.fetch = realFetch; else delete globalThis.fetch; }
  };
  am.noteModelCatalog('codex', WHOLE.codex);   // the page's catalogue as the boot read it (app.js: the whole list)
  const real = await ladder(await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href));
  ok(real.levels.includes('max') && real.levels.includes('ultra') && real.asked.some((u) => /\?session=/.test(u)) && real.asked.includes('/api/available-models'),
    'a conversation on another machine: its own answer carries no levels ⇒ the ladder reads the whole list, as the release did — «max» and «ultra» offered', real);
  ok(am.modelLabelFor('codex', MODEL) === 'GPT R (made up)' && am.multiAgentReasoningFor('codex', MODEL) === 'high',
    'the page\'s catalogue after that ask still holds the local row: its label and its delegation hint', [am.modelLabelFor('codex', MODEL), am.multiAgentReasoningFor('codex', MODEL)]);
  // r11671 S2: the guard itself, handed the level-less rows ON THE REAL MODULE (the bar's fall-back keeps them from it above)
  am.noteModelCatalog('codex', REMOTE.models);
  ok(am.modelLabelFor('codex', MODEL) === 'GPT R (made up)' && am.multiAgentReasoningFor('codex', MODEL) === 'high',
    'S2: the real catalogue handed another machine\'s level-less rows keeps the local row\'s label and delegation hint', [am.modelLabelFor('codex', MODEL), am.multiAgentReasoningFor('codex', MODEL)]);
  const M = mutantCopies('chat-status-bar-effort-f2', REPO);
  const bsrc = read('src/lib/chat-status-bar.js');
  const F2 = "          if (!(Array.isArray(data?.models) && data.models.some(m => Array.isArray(m?.efforts) && m.efforts.length))) data = { models:";
  const redBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(bsrc, F2, '          if (!Array.isArray(data?.models)) data = { models:', 'src/lib/chat-status-bar.js'), 'ladder-session-rows', { esm: true })).href);
  const red = await ladder(redBar);
  ok(!red.levels.includes('max') && !red.levels.includes('ultra') && !red.asked.includes('/api/available-models'),
    'RED (5372cecc3 — the answer is still a list, the fall-back never runs): the ladder falls to the classic five, «max» and «ultra» gone', red);
  // r11671 S1: A CONVERSATION's OWN ANSWER THAT LISTS FEWER LEVELS (its home's CLI has not fetched lately) feeds ITS ladder and nothing
  // else: the page's shared catalogue is noted from a WHOLE read alone. RED (the bar at 93a913039): its scene read first — the ladder drew
  // from the conversation's own answer — then the harm: the shared catalogue now holds that home's fewer levels for the model
  const MODEL2 = 'gpt-r11671';
  const ALL6 = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'];
  const OWN = { models: [{ id: '', label: 'Default' }, { id: MODEL2, label: 'own home row (made up)', efforts: ['low', 'medium'], multiAgentEffort: '' }] };
  const WHOLE2 = { codex: [{ id: '', label: 'Default' }, { id: MODEL2, label: 'GPT S (made up)', efforts: ALL6, multiAgentEffort: 'high', effortHints: { ultra: 'Hands the work to helpers (made up)' } }] };
  const offered = () => am.effortDoorViewFor('codex', { options: [{ value: '' }, ...ALL6.map((v) => ({ value: v }))], model: MODEL2 }).offered.map((o) => o.value).filter(Boolean);
  const catalogue = () => ({ label: am.modelLabelFor('codex', MODEL2), hint: am.multiAgentReasoningFor('codex', MODEL2), offered: offered() });
  am.noteModelCatalog('codex', WHOLE2.codex);   // the boot's whole read
  const before = catalogue();
  const own = await ladder(await import(pathToFileURL(path.join(REPO, 'src/lib/chat-status-bar.js')).href), OWN, MODEL2, WHOLE2);
  const afterOwn = catalogue();
  ok(J(own.levels) === J(['low', 'medium']) && !own.asked.includes('/api/available-models') && J(afterOwn) === J(before) && afterOwn.offered.includes('ultra'),
    `S1: the conversation's own answer (fewer levels) drew its ladder (${own.levels.join(', ')}) — and the shared catalogue still holds the whole list's levels and hint for that model (${J(afterOwn)})`, { before, afterOwn });
  const S1 = "          if (data.whole === true) noteModelCatalog(this._backend, models);";
  const tipBar = await import(pathToFileURL(M.write('src/lib/chat-status-bar.js', editAnchor(bsrc, S1, '          noteModelCatalog(this._backend, models);', 'src/lib/chat-status-bar.js'), 'ladder-notes-own', { esm: true })).href);
  const redOwn = await ladder(tipBar, OWN, MODEL2, WHOLE2);
  const harmed = catalogue();
  ok(J(redOwn.levels) === J(['low', 'medium']) && (harmed.label !== before.label || harmed.hint !== before.hint || !harmed.offered.includes('ultra')),
    `RED (93a913039 — the own answer noted into the shared catalogue): the scene formed (its ladder drew ${redOwn.levels.join(', ')}), then the harm — every other surface now reads ${J(harmed)}`, { before, harmed });
  const msrc = read('src/lib/agent-meta.js');
  const G = "    if (!(Array.isArray(m.efforts) && m.efforts.length) && MODEL_CATALOG.get(`${backend}:${m.id}`)?.efforts?.length) continue;";
  const redMeta = await import(pathToFileURL(M.write('src/lib/agent-meta.js', editAnchor(msrc, G, '    // (5372cecc3: every row noted as it came)', 'src/lib/agent-meta.js'), 'catalogue-overwritten', { esm: true })).href);
  redMeta.noteModelCatalog('codex', WHOLE.codex); redMeta.noteModelCatalog('codex', REMOTE.models);
  ok(redMeta.modelLabelFor('codex', MODEL) === MODEL && redMeta.multiAgentReasoningFor('codex', MODEL) === '',
    'RED (5372cecc3\'s catalogue — level-less rows noted over it): the local row\'s label and delegation hint lost for every conversation on the page', [redMeta.modelLabelFor('codex', MODEL), redMeta.multiAgentReasoningFor('codex', MODEL)]);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
