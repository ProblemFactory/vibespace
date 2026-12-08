#!/usr/bin/env node
// THE DECLARED BILLING ROW (lane dc-client-billing, 2026-10-04 — rv-client F1/F5/F7, rv-harnesses M8/M13). The
// client's billing surfaces used to pick their words and fields with `=== 'codex'` (~35 sites in 8 files: the New
// Session account picker, the status bar, Session Properties, the usage meter, Manage Agents, the session card, the
// chat view, the billing switcher); the window id was re-spelled per harness 4×, the legacy claudeSessionId 8×, and
// a non-codex row was labelled 'Claude'. Now every one reads BACKEND_META[be].ui — the client mirror of the harness
// descriptor's `ui` row (test-harness-contract deep-compares) — through billingRow / uiRow / accountUsageStore /
// viewIdFor / legacyIdFor. PROOF that a third subscription-billed harness needs no core edit:
//   ① a FAKE harness row ('acme', its own words / fields / usage bucket) patched into BACKEND_META answers through
//     the helpers every surface calls; claude keeps view-<id> + its claudeSessionId, codex view-codex-<id>; an
//     unknown id gets the neutral row; labels come from META.
//   ② the REAL ChatStatusBar (test-billing-chip's counting fake DOM) on the acme backend: the billing chip names
//     acme's CLI login, on a host "<login> @ <host>"; claude / codex keep their words.
//   ③ NEGATIVE CONTROL — a scripts/mutant-copy.mjs copy of chat-status-bar.js with the pre-lane
//     `this._backend === 'codex' ? t('ChatGPT login') : t('CLI login')` restored names acme "CLI login".
//   ④ the surface census over the 10 client files: no pre-lane billing-word / label / view-id / claudeSessionId /
//     default-field / isCodex spelling left, with a patched-copy control (session-props' ternary restored ⇒ caught).
//     Per-file harness branch COUNTS are test-architecture §78's (the id-branch ratchet), not this suite's.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + JSON.stringify(extra) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf-8');
const MUT = mutantCopies('billing-row', repo);

// ── the fake DOM (copied from test-billing-chip: what the status bar touches, nothing more) ──
const counters = { created: 0, innerHTML: 0 };
class FakeEl {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.childNodes = []; this.parentNode = null; this.parentElement = null; this._html = ''; this.innerSets = 0; this.dataset = {}; this.style = {}; counters.created++; const self = this;
    this.classList = {
      _set() { return new Set((self.getAttribute('class') || '').split(/\s+/).filter(Boolean)); },
      contains(c) { return this._set().has(c); },
      add(...cs) { const s = this._set(); cs.forEach((c) => s.add(c)); self.setAttribute('class', [...s].join(' ')); },
      remove(...cs) { const s = this._set(); cs.forEach((c) => s.delete(c)); self.setAttribute('class', [...s].join(' ')); },
      toggle(c, on) { const s = this._set(); const want = on === undefined ? !s.has(c) : !!on; if (want) s.add(c); else s.delete(c); self.setAttribute('class', [...s].join(' ')); return want; },
    };
  }
  get children() { return this.childNodes.filter((n) => n instanceof FakeEl); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get title() { return this.getAttribute('title') || ''; }
  get innerHTML() { return this._html; }
  set innerHTML(h) { this._html = String(h); this.innerSets++; counters.innerHTML++; }
  get textContent() { return this._html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<'); }
  appendChild(n) { return this.insertBefore(n, null); }
  insertBefore(n, ref) {
    if (ref && !this.childNodes.includes(ref)) throw new Error('insertBefore: reference is not a child');
    if (n.parentNode) n.parentNode.removeChild(n);
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n);
    n.parentNode = this; n.parentElement = this; return n;
  }
  insertAdjacentElement(pos, el) { if (pos !== 'afterend' || !this.parentNode) throw new Error('insertAdjacentElement: ' + pos); const p = this.parentNode; const i = p.childNodes.indexOf(this); return p.insertBefore(el, p.childNodes[i + 1] || null); }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i < 0) throw new Error('removeChild: not a child'); this.childNodes.splice(i, 1); n.parentNode = null; n.parentElement = null; return n; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  // the one selector shape the title-bar chip asks: ':scope > .win-auth-badge' (and '.win-auth-badge')
  querySelector(sel) { const m = /\.([\w-]+)\s*$/.exec(sel); return m ? (this.children.find((c) => c.classList.contains(m[1])) || null) : null; }
  addEventListener() {}
  get isConnected() { return true; }
}

globalThis.document = { createElement: (t) => new FakeEl(t) };
globalThis.window = globalThis;
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.getItem) Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true });
Object.assign(globalThis.document, { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: new FakeEl('body'), documentElement: new FakeEl('html'), removeEventListener() {} });
globalThis.document.addEventListener = () => {};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.MutationObserver = class { observe() {} disconnect() {} };
// no requestAnimationFrame: _fitChipsSoon returns before measuring (the form decision is test-title-chips')

const { BACKEND_META, billingRow, uiRow, viewIdFor, legacyIdFor, accountUsageStore, getBackendMeta } = await import(pathToFileURL(path.join(repo, 'src/lib/agent-meta.js')).href);
const ACME_BILLING = { globalLogin: 'Acme plan', cliLogin: 'Acme login', pickLogin: 'Acme login (pick)', pickLoginHost: 'Acme login (on the host)', planSuffix: '', switchLogin: 'Acme switch', defaultIdField: 'defaultAcmeAccountId', apiKeys: false, longLivedToken: false, hostLogin: false, machineUsage: false, usage: 'codexAccounts', globalUsageKey: '__global_acme__', estimates: false };
BACKEND_META.acme = { ...BACKEND_META.codex, id: 'acme', label: 'Acme', shortLabel: 'ACME', iconSrc: '', ui: { billing: ACME_BILLING, effortReport: 'per-turn', effortLevels: 'model-catalog', modelLock: false, legacyIds: false, resumeResend: true } };

console.log('① the helpers every billing surface calls answer from the declared row');
ok(billingRow('acme') === ACME_BILLING && uiRow('acme').modelLock === false && uiRow('acme').resumeResend === true, 'billingRow / uiRow hand back the fake harness\'s own row');
ok(viewIdFor('acme', 'x1') === 'view-acme-x1' && viewIdFor('codex', 'x1') === 'view-codex-x1' && viewIdFor('claude', 'x1') === 'view-x1', 'ONE view-id rule: the legacy view-<id> form only on the legacyIds row');
ok(legacyIdFor('acme', 'x1') === null && legacyIdFor('claude', 'x1') === 'x1' && legacyIdFor(undefined, 'x1') === null, 'the legacy claudeSessionId only on the legacyIds row (exact backend, no default — layout\'s old null for a missing backend)');
const app = { _accountUsage: { a: 'accounts-map' }, _codexAccountUsage: { a: 'codex-map' } };
ok(accountUsageStore(app, 'acme').a === 'codex-map' && accountUsageStore(app, 'claude').a === 'accounts-map' && accountUsageStore(app, 'opencode').a === 'accounts-map', 'the usage bucket comes from the row (a harness without billing reads the accounts map, as the old non-codex arm did)');
ok(getBackendMeta('acme').label === 'Acme' && getBackendMeta('opencode').label === 'OpenCode', 'backend labels come from META (an OpenCode row no longer says Claude)');
ok(uiRow('nope').billing === null && billingRow('nope').cliLogin === 'CLI login' && uiRow('nope').modelLock === false, 'an unknown backend gets the neutral row');
ok(billingRow(undefined) === BACKEND_META.claude.ui.billing, 'billingRow defaults to claude (settingsPrefixFor\'s rule)');

console.log('② the REAL ChatStatusBar on the fake harness');
const { ChatStatusBar } = await import(pathToFileURL(path.join(repo, 'src/lib/chat-status-bar.js')).href);
const mkBar = (K, backend) => new K({ send() {} }, 'sid-row', { backend, getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
const chipText = (K, backend, auth) => {
  const bar = mkBar(K, backend);
  bar.applyStatus({ model: 'm-1', permissionMode: 'default' });
  bar.setBilling(auth, () => {});
  const r = (bar._doorRows || []).find((e) => e.key === 'billing');   // (lane mask-value-shape) a row of «⚙ 对话设置» now
  return r ? String(r.html).replace(/<[^>]*>/g, '') : '';
};
const local = chipText(ChatStatusBar, 'acme', { source: 'subscription' }), onHost = chipText(ChatStatusBar, 'acme', { source: 'subscription', hostName: 'box' });
ok(gateOf(local.includes('Acme login')) && !local.includes('CLI login'), 'the billing chip names the fake harness\'s CLI login', local);
ok(verdictOf(onHost.includes('Acme login @ box')), 'on a host it names the machine after the row\'s word', onHost);
ok(gateOf(chipText(ChatStatusBar, 'claude', { source: 'subscription' }).includes('CLI login')) && verdictOf(chipText(ChatStatusBar, 'codex', { source: 'subscription' }).includes('ChatGPT login')), 'claude / codex keep their words (behaviour identical)');

console.log('③ NEGATIVE CONTROL — the pre-lane id ternary restored');
const sbSrc = read('src/lib/chat-status-bar.js'), line = 'const glogin = t(billingRow(this._backend).cliLogin);';
ok(verdictOf(sbSrc.includes(line)), 'the row read sits where the control expects it');
const { ChatStatusBar: Old } = await import(pathToFileURL(MUT.write('src/lib/chat-status-bar.js', editAnchor(sbSrc, line, "const glogin = this._backend === 'codex' ? t('ChatGPT login') : t('CLI login'); // CONTROL: the pre-lane id ternary", "src/lib/chat-status-bar.js"))).href);
const oldText = chipText(Old, 'acme', { source: 'subscription' });
ok(!oldText.includes('Acme login') && verdictOf(oldText.includes('CLI login')), 'the patched copy names the fake harness "CLI login" — ② is red on it', oldText);

console.log('④ the surface census (pre-lane spellings) + its control');
const FILES = ['app', 'chat-status-bar', 'session-props', 'usage-meter', 'usage-window', 'manage-agents', 'session-card', 'chat-view', 'session-lifecycle', 'layout'].map((f) => `src/lib/${f}.js`);
const OLD = [
  [/[!=]==?\s*'(?:claude|codex)'\s*\?\s*(?:t|tr)\(\s*'(?:ChatGPT login|CLI login|Subscription)/, 'a billing word picked by a harness id'],
  [/[!=]==?\s*'(?:claude|codex)'\s*\?\s*'(?:Claude|Codex)'/, 'a backend label picked by a harness id'],
  [/`view-\$\{[\w.]+\}-\$\{/, 'a re-spelled view-id rule'],
  [/claude(?:Session)?Id\s*[:=]\s*[\w.]+\s*===\s*'claude'/, 'a re-spelled legacy claudeSessionId'],
  [/defaultCodexAccountId\s*:\s*this\._accounts/, 'the default-account field picked by an id'],
  [/\bisCodex\b/, 'an isCodex partition'],
];
const census = (text) => OLD.filter(([re]) => re.test(text)).map(([, why]) => why);
for (const f of FILES) { const hits = census(read(f)); ok(hits.length === 0, `${f}: no pre-lane billing / label / view-id spelling`, hits); }
const sp = read('src/lib/session-props.js'), want = 'const globalLabel = t(bill.globalLogin);';
ok(gateOf(sp.includes(want)) && census(sp.replace(want, "const globalLabel = sbe === 'codex' ? t('ChatGPT login') : t('Subscription');")).length === 1, 'census control: session-props with the pre-lane ternary restored is caught');

// ── B-4373 unit C (主开发 r7362): SESSION PROPERTIES › BILLING › «Pool» — a member-bound pool's conversation put IN a pool or OUT ──
{
  const AW = await import(pathToFileURL(path.join(repo, 'src/lib/account-wall-words.js')).href);
  const CODES = ['not_member_bound_pool', 'not_a_member', 'store_unread', 'no_conversation_id', 'remote_session'];
  const said = CODES.map((c) => AW.poolMarkRefusalWords({ ok: false, code: c }));
  const other = AW.poolMarkRefusalWords({ ok: false, code: 'nope' });
  ok(new Set(said).size === CODES.length && !said.includes(other) && AW.poolMarkRefusalWords({ code: 'store_unwired' }) === AW.poolMarkRefusalWords({ code: 'store_unread' }) && said.every((w) => /—|\.$/.test(w)), 'unit C: each refusal of the pool-mark route is said in its own words (an unknown code: the plain fallback)', said);
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const words = ['Pool', 'Stay on this account', 'Marked in pool «{pool}».', 'Stays on {name}.', '{login} — {pool} → {name}', ...CODES.map((c) => AW.poolMarkRefusalWords({ code: c })), other];
  const missing = words.filter((k) => !(ZH.includes(JSON.stringify(k) + ':') && JA.includes(JSON.stringify(k) + ':')));
  ok(missing.length === 0, `unit C: the Pool row's ${words.length} sentences each have their zh and ja rows`, missing);
  const sp2 = read('src/lib/session-props.js');
  const GATE = /const pools = acctId && !s\.host && s\.webuiId && memberBound\(sbe0\) \? \(app\._accounts\?\.accounts \|\| \[\]\)\.filter\(\(x\) => x && x\.type === 'pooled' && x\.memberBound && \(x\.backend \|\| 'claude'\) === sbe0 && \(!Array\.isArray\(x\.members\) \|\| x\.members\.includes\(acctId\)\)\) : \[\];/;
  const POST = /fetchJson\('\/api\/accounts\/pool-mark', \{ method: 'POST', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ sessionId: s\.webuiId, pool \}\) \}\)/;
  ok(GATE.test(sp2) && POST.test(sp2) && /stay\.textContent = t\('Stay on this account'\)/.test(sp2), 'unit C: the Pool row is drawn only for a member-bound harness\'s conversation on this machine, from the pools of that harness that list its account, and its press is the mark\'s person-only route with the conversation\'s own id');
  ok(!GATE.test(sp2.replace(' && memberBound(sbe0) ?', ' ?')), 'unit C RED: a row drawn for every harness (the member-bound gate dropped) fails that pin');
  // unit C 5/n (r7362): the New Session form's Account row — a member-bound pool's option says what Create will do; the paired machine's stays disabled
  const appSrc = read('src/lib/app.js');
  const OPT = /if \(onHost\) opts\.push\(\[a\.id, a\.name \+ ' — ' \+ t\('pool \(this machine only\)'\), true\]\);\n\s*else if \(a\.memberBound\) opts\.push\(\[a\.id, t\('\{pool\} — the account with the most room', \{ pool: a\.name \}\)\]\);/;
  ok(OPT.test(appSrc) && ZH.includes('"{pool} — the account with the most room":') && JA.includes('"{pool} — the account with the most room":'), 'unit C: the form\'s option for a member-bound pool says «{pool} — the account with the most room» (zh / ja), the paired machine\'s row disabled before it');
  ok(!OPT.test(appSrc.replace("          else if (a.memberBound) opts.push([a.id, t('{pool} — the account with the most room', { pool: a.name })]);", '')), 'unit C RED: without the option\'s branch a member-bound pool reads «· pool», which says nothing of what Create does');
  // unit C 6/n (r7362): THE LINE AFTER A CREATE — five variants by the pick's basis, the toast and Billing › This run the same sentence
  const NOW = Date.parse('2026-12-02T12:00:00Z'), mk = (basis, more = {}) => AW.boundPickWords({ basis, ...more }, { member: 'Work', pool: 'Team', now: NOW, when: () => '14:10' });
  const five = { read: mk('read', { pct: 62.4, readAt: NOW - 3 * 3600e3, group: 'Gemini Models' }), unread: mk('unread'), tightest: mk('tightest', { pct: 40.2, readAt: NOW - 2 * 3600e3 }), lifted: mk('lifted-unread', { readAt: NOW - 5 * 3600e3 }), all: mk('all-at-limit', { liftsAt: Math.floor((NOW + 2 * 3600e3) / 1000), group: 'Gemini Models' }) };
  ok(/^Started on Work: 62 % left for Gemini Models \(read 3 h ago\)\.$/.test(five.read) && /no reading of its limit for this model yet/.test(five.unread) && /^Started on Work: 40 % left by its tightest limit \(read 2 h ago\)\.$/.test(five.tightest) && /^Started on Work: its limit has lifted since its last reading, 5 h ago \(not read since\)\.$/.test(five.lifted)
    && /^Every account of Team is at its limit for Gemini Models\. Started on Work: its limit lifts first, at 14:10\.$/.test(five.all) && new Set(Object.values(five)).size === 5 && AW.boundPickWords(null) === '' && AW.boundPickWords({ basis: 'other' }) === '', 'unit C: the line after a create says which account, on what reading and how old — five variants by the pick\'s basis (the all-at-limit one with its hour)', five);
  const pickKeys = ['Started on {member}: {pct} % left for {group} (read {age} ago).', 'Started on {member}: {pct} % left (read {age} ago).', 'Started on {member}: no reading of its limit for this model yet.', 'Started on {member}: {pct} % left by its tightest limit (read {age} ago).', 'Started on {member}: {pct} % left by its tightest limit (when it was read is not known).', 'Started on {member}: {pct} % left for {group} (when it was read is not known).', 'Started on {member}: {pct} % left (when it was read is not known).', 'Started on {member}: its limit has lifted since its last reading, {age} ago (not read since).', 'Every account of {pool} is at its limit for {group}. Started on {member}: when its limit lifts is not known.', 'Every account of {pool} is at its limit. Started on {member}: when its limit lifts is not known.', 'Started on {member}: its limit has lifted since its last reading (not read since).', 'Every account of {pool} is at its limit for {group}. Started on {member}: its limit lifts first, at {time}.', 'Every account of {pool} is at its limit. Started on {member}: its limit lifts first, at {time}.'];
  ok(pickKeys.every((k) => ZH.includes(JSON.stringify(k) + ':') && JA.includes(JSON.stringify(k) + ':')), 'unit C: the thirteen pick sentences have their zh and ja rows', pickKeys.filter((k) => !(ZH.includes(JSON.stringify(k) + ':') && JA.includes(JSON.stringify(k) + ':'))));
  // 主开发 r9926: AT A PERSON's CREATE WITH EVERY READING UNREAD OR OLD the line says how old the reading is and NEVER claims room it did
  // not read — a reading with no hour says «when it was read is not known», a limit with no lift says «when its limit lifts is not known»,
  // an unread or lifted member names no percentage; never a hollow «(read  ago)», «, ago» or «at .»
  const hollow = (w) => !w || /\(read\s+ago\)|reading,\s+ago|at \.$|\{\w+\}/.test(w);
  const pickCases = (W) => {
    const m2 = (basis, more = {}) => W.boundPickWords({ basis, ...more }, { member: 'Work', pool: 'Team', now: NOW, when: () => '14:10' });
    const OLD = NOW - 30 * 3600e3;
    return {
      noAge: { readG: m2('read', { pct: 62, group: 'Gemini Models' }), read: m2('read', { pct: 62 }), tightest: m2('tightest', { pct: 40 }), lifted: m2('lifted-unread'), allG: m2('all-at-limit', { group: 'Gemini Models' }), all: m2('all-at-limit'), unread: m2('unread') },
      old: { read: m2('read', { pct: 62, readAt: OLD, group: 'Gemini Models' }), tightest: m2('tightest', { pct: 40, readAt: OLD }), lifted: m2('lifted-unread', { readAt: OLD }) },
    };
  };
  const pickSays = ({ noAge, old }) => Object.values(noAge).every((w) => !hollow(w)) && Object.values(old).every((w) => !hollow(w) && / ago\b/.test(w))
    && /\(when it was read is not known\)\.$/.test(noAge.readG) && /\(when it was read is not known\)\.$/.test(noAge.read) && /\(when it was read is not known\)\.$/.test(noAge.tightest)
    && /when its limit lifts is not known\.$/.test(noAge.allG) && /when its limit lifts is not known\.$/.test(noAge.all) && !/%/.test(noAge.unread) && !/%/.test(noAge.lifted) && !/%/.test(old.lifted);
  const casesNow = pickCases(AW);
  ok(pickSays(casesNow), 'r9926: at a create on readings unread, old or of no known hour, the line says how old each reading is or that it is not known, and never claims room it did not read', casesNow);
  const awSrc = read('src/lib/account-wall-words.js');
  const awRed = async (tag, from, to) => pickSays(pickCases(await import(pathToFileURL(MUT.write('src/lib/account-wall-words.js', editAnchor(awSrc, from, to, 'src/lib/account-wall-words.js'), tag)).href)));
  ok(!(await awRed('r9926-read-no-hour', "      if (!age) return group ? t('Started on {member}: {pct} % left for {group} (when it was read is not known).'", "      if (false) return group ? t('Started on {member}: {pct} % left for {group} (when it was read is not known).'")), 'r9926 RED: a reading of no known hour said as «read  ago» fails that leg');
  ok(!(await awRed('r9926-tightest-no-age', "    case 'tightest': return age ? ", "    case 'tightest': return false ? ")), 'r9926 RED: a tightest line that never says its reading\'s age (unit C\'s first cut said none) fails that leg');
  ok(!(await awRed('r9926-lift-unknown', "      if (!at) return group ? ", "      if (false) return group ? ")), 'r9926 RED: an all-at-limit line with no known lift said «at .» fails that leg');
  const slSrc0 = read('src/lib/session-lifecycle.js');
  // 主开发 r10031 (the full round's R1–R5): the pick's own pool, the lift's day, the refusal's instant, no bare gap, the select's memory
  {
    const require = createRequire(import.meta.url);
    const wcSrcR = read('src/ws-create.js'), engSrcR = read('src/server/usage-pool-engine.js');
    const agySrc = read('src/harnesses/antigravity.js');
    const stubAccounts = { get: (id) => ({ 'acct-w': { id: 'acct-w', name: 'Work', type: 'subscription' }, 'pool-a': { id: 'pool-a', name: 'Team', type: 'pooled' }, 'pool-b': { id: 'pool-b', name: 'Team B', type: 'pooled' } })[id] || null };
    const pickOf = (H, mark, pick) => (H.billingIdentity({ _accountId: 'acct-w', _poolMark: mark, _poolPick: pick }, { accounts: stubAccounts, withHost: (x) => x }) || {}).pick || null;
    const pickCases = (H) => ({ same: pickOf(H, { pool: 'pool-a' }, { pool: 'pool-a', basis: 'all-at-limit', liftsAt: 1 }), moved: pickOf(H, { pool: 'pool-b' }, { pool: 'pool-a', basis: 'all-at-limit', liftsAt: 1 }), unowned: pickOf(H, { pool: 'pool-a' }, { basis: 'read', pct: 62 }) });
    const pickHolds = (c) => !!c.same && c.moved === null && c.unowned === null;
    const AGY = require(path.join(repo, 'src/harnesses/antigravity.js'));
    const pc = pickCases(AGY);
    ok(pickHolds(pc), 'R1: the billing identity sends the pick only while the conversation is in the pool the create picked in — moved to another pool (or a pick with no pool), no pick, so Billing never says a pool nobody read is full', pc);
    const AGYold = MUT.load('src/harnesses/antigravity.js', editAnchor(agySrc, '...(s._poolPick && s._poolPick.pool === s._poolMark.pool ? { pick: s._poolPick } : {})', '...(s._poolPick ? { pick: s._poolPick } : {})', 'src/harnesses/antigravity.js'), 'r10031-pick-any-pool');   // stale-pins: kept — the red's copy rebuilds unit C's first cut (r10031)
    ok(!pickHolds(pickCases(AGYold)), 'R1 RED: the identity of unit C\'s first cut (the pick sent whatever the pool) sends the old pool\'s pick after a move ⇒ that leg is red', pickCases(AGYold));
    ok(/_poolPick: spawnAccount && spawnAccount\.pool && spawnAccount\.pool\.pick \? \{ pool: spawnAccount\.pool\.id, basis:/.test(wcSrcR) && engSrcR.includes("  if (!pool || !s._poolMark || s._poolMark.pool !== pool.id) s._poolPick = null;\n  s._poolMark = pool ? { pool: pool.id } : null;"), 'R1: the pick is born with its pool (ws-create) and a changed mark drops it (setConversationPoolMark)');
    // R2: the lift's instant says its DAY when it is not today (the page's near-date words), the hour alone only for today
    const PT = await import(pathToFileURL(path.join(repo, 'src/lib/page-time.js')).href);
    const awSrc2 = read('src/lib/account-wall-words.js');
    const dayCases = (W) => { const later = NOW + 3 * 86400e3 + 1800e3, today = NOW + 1800e3; return { later: W.boundPickWords({ basis: 'all-at-limit', liftsAt: Math.floor(later / 1000) }, { member: 'Work', pool: 'Team', now: NOW }), today: W.boundPickWords({ basis: 'all-at-limit', liftsAt: Math.floor(today / 1000) }, { member: 'Work', pool: 'Team', now: NOW }), laterWords: PT.stampAt(Math.floor(later / 1000) * 1000, { words: true, now: NOW }), laterClock: PT.clockOf(Math.floor(later / 1000) * 1000) }; };
    const dayHolds = (c) => c.laterWords !== c.laterClock && c.later.endsWith('at ' + c.laterWords + '.') && !c.later.endsWith('at ' + c.laterClock + '.');
    const dc = dayCases(AW);
    ok(dayHolds(dc), 'R2: an all-at-limit line whose first lift is three days ahead says that day, not the hour alone', dc);
    const AWhour = await import(pathToFileURL(MUT.write('src/lib/account-wall-words.js', editAnchor(awSrc2, "const whenOf = typeof when === 'function' ? when : (ms) => stampAt(ms, { words: true, now });", "const whenOf = typeof when === 'function' ? when : clockOf;", 'src/lib/account-wall-words.js'), 'r10031-hour-alone')).href);
    ok(!dayHolds(dayCases(AWhour)), 'R2 RED: the hour alone (unit C\'s first cut) reads a lift three days ahead as today ⇒ that leg is red', dayCases(AWhour));
    // R4: a missing pool name says the pool's id, never a bare gap
    const gapOf = (W) => W.boundPickWords({ basis: 'all-at-limit', pool: 'pool-x1', liftsAt: Math.floor((NOW + 1800e3) / 1000) }, { member: 'Work', pool: '', now: NOW, when: () => '14:10' });
    ok(/^Every account of pool-x1 is at its limit\./.test(gapOf(AW)) && !/of +is at/.test(gapOf(AW)), 'R4: with its name missing, the line names the pool by its id — never «Every account of  is at its limit»', gapOf(AW));
    const AWgap = await import(pathToFileURL(MUT.write('src/lib/account-wall-words.js', editAnchor(awSrc2, "p = String(pool || pick.pool || '')", "p = String(pool || '')", 'src/lib/account-wall-words.js'), 'r10031-bare-gap')).href);   // stale-pins: kept — the red's copy rebuilds unit C's first cut (r10031)
    ok(/of +is at/.test(gapOf(AWgap)), 'R4 RED: the words of unit C\'s first cut leave a bare gap where the name is missing ⇒ that leg is red', gapOf(AWgap));
    ok(slSrc0.includes("pool: msg.billing.pool.name || msg.billing.pool.id || ''"), 'R4: the page\'s created line hands the pool\'s id when its name is missing');
    // R3: the automation's refusal carries its lift as an INSTANT, worded by the page
    const SW = await import(pathToFileURL(path.join(repo, 'src/lib/stopped-why.js')).href);
    const at = NOW + 3 * 86400e3, swSrc = read('src/lib/stopped-why.js');
    const instOf = (M) => M.i18nParams({ params: { pool: 'Team', time: at }, instants: ['time'] });
    ok(wcSrcR.includes("params: { pool: spawnAccount.pool.name, time: liftsAt * 1000 }, instants: ['time'] }") && instOf(SW).time === PT.stampAt(at, { words: true }) && instOf(SW).pool === 'Team', 'R3: the refusal pool_all_at_limit sends its lift as an instant (ms) named in `instants`, and the page words it in its near-date words — never a raw time string', instOf(SW));
    const SWraw = await import(pathToFileURL(MUT.write('src/lib/stopped-why.js', editAnchor(swSrc, "  for (const k of (i && Array.isArray(i.instants) ? i.instants : [])) if (Number(p[k]) > 0) p[k] = stampAt(Number(p[k]), { words: true });\n", '', 'src/lib/stopped-why.js'), 'r10031-raw-instant')).href);
    ok(instOf(SWraw).time === at, 'R3 RED: params without the page\'s words hand the bare number into the sentence ⇒ that leg is red', instOf(SWraw));
    // R5 / 主开发 r10091 (1): THE SELECT's MEMORY IS THE POOL A CHANGE THAT WORKED SENT — a person picks B, then C before B's reply; the
    // replies come back in order or out of order; the select ends on the pool the conversation is in
    const deferred = () => { let res; const pr = new Promise((x) => { res = x; }); return { pr, res }; };
    const selScene = async (W, order, answers) => {
      const sel = { value: 'A' }, d = { B: deferred(), C: deferred() };
      const h = W.poolSelectChange(sel, 'A', (pool) => d[pool].pr);
      sel.value = 'B'; const hB = h(); sel.value = 'C'; const hC = h();
      for (const k of order) { d[k].res(answers[k] ? { ok: true } : { ok: false, code: 'not_a_member' }); await (k === 'B' ? hB : hC); }
      return sel.value;
    };
    const selCases = async (W) => ({ inOrder: await selScene(W, ['B', 'C'], { B: true, C: false }), outOfOrder: await selScene(W, ['C', 'B'], { B: true, C: false }), bothOutOfOrder: await selScene(W, ['C', 'B'], { B: true, C: true }) });
    const selHolds = (c) => c.inOrder === 'B' && c.outOfOrder === 'B' && c.bothOutOfOrder === 'C';
    const sc = await selCases(AW);
    ok(selHolds(sc), 'R5 (r10091 (1)): the Pool select ends on the pool the conversation is in — B worked and C refused, in order or out of order: B; both worked: C, the later sent', sc);
    const AWsel = await import(pathToFileURL(MUT.write('src/lib/account-wall-words.js', editAnchor(awSrc2, "    if (worked && mine > okSeq) { cur = pool || ''; okSeq = mine; }\n    if (!pending || (!worked && mine === seq)) sel.value = cur;\n", "    if (worked) cur = sel.value || '';\n    else sel.value = cur;\n", 'src/lib/account-wall-words.js'), 'r10091-select-at-reply')).href);
    ok(!selHolds(await selCases(AWsel)), 'R5 RED: the memory taken from the select when a reply arrives (r10031\'s form) leaves the select on C, a refused pool ⇒ that leg is red', await selCases(AWsel));
    ok(sp2.includes("sel.onchange = poolSelectChange(sel, cur, (pool) => fetchJson('/api/accounts/pool-mark'"), 'R5: the Pool row\'s select runs that one handler');
  }
  const slSrc = read('src/lib/session-lifecycle.js');
  ok(/if \(msg\.billing && msg\.billing\.pool && msg\.billing\.pick\) \{ try \{ const w = boundPickWords\(msg\.billing\.pick, /.test(slSrc) && /if \(a && a\.source === 'login-account' && a\.pool && a\.pick\) \{ const w = boundPickWords\(a\.pick, /.test(sp2), 'unit C: the created branch toasts the line and Billing › This run draws the same sentence (desktop and phone)');
  ok(!/boundPickWords\(a\.pick, /.test(sp2.replace(/    if \(a && a\.source === 'login-account' && a\.pool && a\.pick\)[^\n]*\n/, '')), 'unit C RED (r7362 (2)): the line on the toast alone (a phone has no hover) fails that pin');
  const engSrc = read('src/server/usage-pool-engine.js'), wcSrc = read('src/ws-create.js');
  ok(/let group = null; if \(limitId\) for \(const m of members\)/.test(engSrc) && /group: spawnAccount\.pool\.pick\.group \|\| null \} \}/.test(wcSrc) && /_poolPick: spawnAccount && spawnAccount\.pool && spawnAccount\.pool\.pick \?/.test(wcSrc), 'unit C: the pick names its model\'s group (the limit\'s own name), the created frame and the conversation keep it');
  const agy = read('src/harnesses/antigravity.js');
  ok(/accountId: s\._accountId, \.\.\.\(pool \? \{ pool: pool\.name \|\| s\._poolMark\.pool, poolId: s\._poolMark\.pool, \.\.\.\(s\._poolPick && s\._poolPick\.pool === s\._poolMark\.pool \? \{ pick: s\._poolPick \} : \{\}\) \} : \{\}\)/.test(agy), 'unit C: the Antigravity billing identity carries the account\'s id and its pool\'s id (the Pool row\'s two facts)');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
