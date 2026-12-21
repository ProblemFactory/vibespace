#!/usr/bin/env node
// THE i18n CENSUS OF THE COMMUNICATION PANEL (heavy tier; a3 of the polish,
// docs/design-communication-panel-polish-audit.md §1 — owner 2026-09-17
// "似乎没太做好 i18n").
//
// WHAT IT ASSERTS: under zh AND under ja, every one of the eight surfaces —
// the Channels rail panel, the conversation window, the composer + inline
// approval cards + the Outbox window, the Assign & filter editor, the Reach &
// policy editor, the account dialogs (r4: connect type-first incl. a custom Lark client, re-authorize with the port-busy notice, edit, duplicate, remove refused), the
// Options / Push / Search / rule-grain dialogs, and ⚙ → Integrations — renders ZERO visible
// text nodes (and title/placeholder attributes) whose letters are Latin-only,
// except a PRINTED allowlist: proper nouns (Lark, 飞书's Latin twin, Gmail,
// Pub/Sub, OAuth, Google, VibeSpace, the CLI names), URLs / emails / ids /
// version strings, and the fixture's OWN DATA excused by DOM PATH (a
// conversation title, a participant list, a vendor message body, the user's
// typed proposal, a callback URL, a masked key) — text no dictionary could or
// should hold. The census is the a1 driver's `<lang>-desktop-dark-latin-
// leaks.json` (every Latin-only visible string, with the surfaces and DOM
// paths it appeared on), so the gate and the audit read the same evidence.
//
// THE NEGATIVE CONTROL runs BEFORE chrome: the PURE census is handed one
// planted English literal on a chrome path and must go red — an allowlist
// that could excuse everything is not a census.
//
// ④ THE LOOK'S RECT CENSUS (channel-polish, 2026-09-27): the driver's IM pass
// (a seeded Lark group + Gmail thread, the attention list at the 200 / 260 /
// 340 / 500 px rails, an account card, the windows, the phone) under the
// RUNNER'S face ('DejaVu Sans' forced — the .185 lesson), zh / ja / en, dark
// (+ en light): `imCensus` — nothing overlaps, nothing is cut, no part leaves
// its row, nothing scrolls sideways, every phone target ≥ 36 px, every
// avatar's initials ≥ 4.5 : 1 on its computed fill. Its own negative control
// (a planted overlap, a cut time, a 28 px phone button, a 3 : 1 avatar) runs
// before chrome too.
//
// Everything is per-pid (scripts/scratch.mjs); chrome and the worktree server
// are the driver's, torn down by it. Run: node scripts/test-channels-i18n.mjs
// (SKIPs without chrome). VS_UI_LANGS narrows the languages (default zh,ja).
import { spawnSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The Lark callback URL is DEFINED in the registry and spelled nowhere else
// (test-integration-registry's census fails a second holder) — the control
// fixture below imports it, exactly as scripts/dbg-comm-surfaces.mjs does.
const { LARK_CALLBACK_URL } = createRequire(import.meta.url)(path.join(repo, 'src/channels/lark/manifest.js'));

// ── THE ALLOWLIST (printed by the run) ───────────────────────────────────────
// A Latin token is excused when it is one of these words (case-insensitive),
// or when the whole string is a URL / email / id / version / a bare code the
// product deliberately shows as a value (an enum a select offers).
export const ALLOWED_WORDS = [
  // vendors, products, protocols
  'lark', 'feishu', 'gmail', 'google', 'pub', 'sub', 'oauth', 'vibespace', 'cloakbrowser', 'cloak', 'claude', 'codex', 'webhook' /* lane webhook-l1-server: the protocol's own name, kept in zh / ja */, 'slack' /* lane oauth-setup-instructions: the vendor's name on its setup card in ⚙ → Integrations */,
  'api', 'id', 'ids', 'url', 'http', 'https', 'json', 'utc', 'iana',
  // the product's own untranslated terms (the dictionaries map them to themselves)
  'agent', 'agents', 'turn',
  // the fixture's adapter ids (shown as the option VALUES a select offers and in the Options dialog's brand choices)
  'fake', 'poll', 'push', 'scan',
  // the Lark option's declared values — VALUES, not words (§16: never wrap protocol values)
  'im', 'message', 'send_as_user',
  // the Gmail option's declared placeholders / defaults are query syntax
  'label', 'inbox', 'projects', 'project', 'topics', 'topic', 'subscriptions', 'name',
  // the Push dialog's exclusivity choices start with the enum word by design
  'unknown', 'shared', 'exclusive',
  // registry field labels that ARE the vendor's console words
  'app', 'secret',
  // the fixture's people (the fake adapter's participants)
  'ada', 'brook', 'cass',
];
// A whole string is excused when it matches one of these (URLs, emails, ids,
// versions, masked secrets, the CLI's names, key-shaped values).
export const ALLOWED_PATTERNS = [
  /^https?:\/\/\S+$/i,                 // a URL
  /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/,      // an email
  /^v?\d+(\.\d+)+([.-]\w+)?$/,         // a version string
  /^[\w.-]*[•]{2,}[\w.-]*$/,           // a masked secret
  /^(cli_|cb_|fake_|GOCSPX-|sk-|bb_live_)[\w…-]*$/, // key-shaped placeholders / ids (bb_live_: the Browserbase key row, the window's card since r4)
  /^vibespace-[a-z-]+$/,               // an agent CLI's name
  /^[a-z0-9]+(-[a-z0-9]+)+$/,          // a hyphenated id / code shown as a value (fake-poll, send-not-available)
  /^\[\[fake:[a-z]+\]\]$/,             // the fixture's own directives
  /^[A-Z]{2,5}$/,                      // an acronym (ID, URL, HH:MM's parts)
  /^\d[\d:.\s%/×-]*[a-z]{0,2}$/i,     // a number with a unit (5m, 30s, 12.5%)
  /^[a-z][\w.-]*(:[\w.-]+)+(\s+[a-z][\w.-]*(:[\w.-]+)+)*$/, // an OAuth scope list — the vendor's scope NAMES (int206: the narrowing row's title lists Lark's wide scopes)
];
// A text node is DATA — vendor / user content — when its DOM path carries one
// of these classes (or a tag under one): a conversation's title / participants,
// a message body, the user's typed proposal, a callback URL, a masked key…
export const DATA_PATH_CLASSES = [
  'chan-row-title', 'chan-row-sub',
  'chan-search-head', 'chan-search-text',   // a search hit's conversation title / author / message text
  'chanmsg-dlv',   // lane group-pending: the line under a group message names a RECIPIENT ("Waiting for beta's next turn") — its words are t()'d, the name is data
  'chan-orow-title', 'chan-orow-text', 'chan-orow-acct',   // B-f467: an Outbox row's recipients / conversation name, the draft's first line, the account's own label
  'chanwin-bar', 'chanmsg-head', 'chanmsg-body', 'chan-prop-text', 'chan-prop-link', 'chan-prop-orig', 'chan-prop-honesty-line',
  'chan-prop-edit', 'chan-prop-rejectbox',
  'integ-cb-url', 'integ-mask', 'integ-plain', 'chan-flow-input', 'chan-opt-input', 'chan-af-rule',
  // lane notify-rules-r2: the rule preview's hit = a stored message's own words (sender · title · the line + its mark)
  'chan-rule-preview-who', 'chan-rule-preview-line',
  'integ-test-error',  // a Test verdict's words are the RUNNER'S / VENDOR'S own (our refusal sentence is `.integ-test-refusal`, censused)
  'window-title', 'win-title', 'titlebar', 'taskbar', 'rail-badge',
  'chan-reach-who',   // the principal's own name (a session / group title)
  'chandraft-text',   // lane gmail-draft-not-a-message: an unsent draft's own words (the account's mail text; its tag + time are t()'d)
  'chan-cred-chip',   // r4: the account's client chip carries a PRESET's label (the cluster's own words) after the translated "Preset:"
  // g3 (design §22, the IM-first panel): an agent GROUP's name, its last line and a source's label are
  // AGENT / vendor data; so are member names (the detail + the New group picker), an invite's context,
  // a system record's names and an @-autocomplete candidate
  'chan-grow-title', 'chan-grow-last', 'chan-src-chip', 'chan-gm-name', 'chanmsg-ctx', 'chanmsg-sys-line', 'chan-mention-item',
  // R3 (design §23): the first screen's tag names its AGENT in its own span (the words around it are chrome,
  // censused); an attachment's name is the vendor's file name
  'chan-tag-who', 'chanmsg-att-name',
  // channel-polish (2026-09-27): THE PRINCIPAL PICKER — a session's / group's name (row, chip, trigger), a
  // session's folder, its Task Group chip, a Task Group section's own title; an access row's principal name
  'pp-name', 'pp-chip-name', 'pp-trigger-name', 'pp-folder', 'pp-tg', 'pp-tghead', 'chan-access-who',
];
// The eight surfaces' shot-name stems; a leak seen ONLY on the house-style
// reference shots (`house-*`, the full page) is not this feature's to answer for.
export const FEATURE_SHOT = /^(panel|win|card|outbox|dialog|wizard|integ|toast|narrow)-/;

const LATIN_WORD = /[A-Za-z]{3,}/;
const CJK = /[぀-ヿ㐀-鿿]/;
const tokens = (s) => String(s).split(/[^A-Za-z_]+/).filter((w) => /[A-Za-z]{2,}/.test(w));

/** Is this ONE leak entry excused? Returns `{excused, by}` — `by` names the
 *  rule (a printed reason), so the run's log is the allowlist's audit. */
export function excuse(entry) {
  const text = String(entry.text || '').trim();
  if (!LATIN_WORD.test(text) || CJK.test(text)) return { excused: true, by: 'not-latin-only' };
  const paths = Array.isArray(entry.paths) ? entry.paths : [];
  const cls = paths.join(' ');
  for (const c of DATA_PATH_CLASSES) if (cls.includes(c)) return { excused: true, by: `data-path:${c}` };
  for (const re of ALLOWED_PATTERNS) if (re.test(text)) return { excused: true, by: `pattern:${re.source.slice(0, 24)}` };
  const words = tokens(text);
  const allowed = new Set(ALLOWED_WORDS);
  const bad = words.filter((w) => !allowed.has(w.toLowerCase()) && !/^[A-Z]{2,5}$/.test(w) && !/^\d/.test(w));
  if (!bad.length) return { excused: true, by: 'allowed-words' };
  return { excused: false, by: `latin:${bad.slice(0, 4).join(',')}` };
}

/** The PURE census over one language's leak list: violations + the excused tally. */
export function census(leaks) {
  const violations = [], excused = {};
  for (const e of leaks || []) {
    const surfaces = Array.isArray(e.surfaces) ? e.surfaces : [];
    if (surfaces.length && !surfaces.some((s) => FEATURE_SHOT.test(s))) { excused['house-shot-only'] = (excused['house-shot-only'] || 0) + 1; continue; }
    const v = excuse(e);
    if (v.excused) excused[v.by] = (excused[v.by] || 0) + 1;
    else violations.push({ text: e.text, why: v.by, surfaces: e.surfaces || [], paths: e.paths || [] });
  }
  return { violations, excused };
}

// The eight surfaces, by the driver's shot-name stems (each must have been shot in each language).
export const SURFACES = [
  ['panel', /^panel-02-rows$/],
  ['window', /^win-01-sendable$/],
  ['outbox', /^outbox-window$/],
  // R4 (2026-09-27): access and notification are two operations — Grant access… then Notify…
  ['grant access', /^dialog-access$/],
  ['notify', /^dialog-notify-filter$/],
  ['reach', /^dialog-reach$/],
  // r4 (design-integrations-per-account, chunk 3): the account dialogs are the storage dialog
  // component — connect (type-first, Lark + Custom), re-authorize, edit, duplicate, remove refused
  ['account dialogs', /^wizard-01-connect$/],
  ['account dialogs (Lark, custom client)', /^wizard-02-connect-lark-custom$/],
  ['re-authorize', /^wizard-04-reauth-port-busy$/],
  ['edit', /^wizard-05-edit$/],
  ['duplicate', /^wizard-06-duplicate$/],
  ['remove refused', /^wizard-07-remove-refused$/],
  ['options/push', /^dialog-(options-lark|push)$/],
  // 2026-09-26 (aggregated IM): the Track… picker is gone; search + the rule grain are new surfaces
  ['search', /^dialog-search$/],
  ['rule grain', /^dialog-rule-access$/],
  ['integrations', /^integ-01-window$/],
];

// ── THE LOOK'S RECT CENSUS (channel-polish, 2026-09-27; the owner: "这个当作 IM 用还是有必要把界面好好
// 优化下至少保证人能看清楚必要的信息") ─────────────────────────────────────────────────────────────
// The driver's IM pass (VS_UI_IM=only) writes, per shot, `im` = every row / bar / message / chip it knows
// with the rect of each PART and whether a part that must be WHOLE is cut. `imCensus(shot)` = the
// violations: two parts of one container OVERLAP (a time drawn over the text, an avatar over a name); a
// part past its container's edge; a WHOLE part cut (a time, an unread count, a tag's words, a day pill, a
// button's label, a file's size); a list that scrolls sideways; on a phone (viewport ≤ 480 px) an
// interactive target under 36 px (tall, and wide when it carries no words); an avatar whose initials read
// under 4.5 : 1 on its own fill (the COMPUTED colours — the palette as the theme resolved it).
const IM_TARGET_EXEMPT = /(^|\s)(win-btn|chanblk-a)(\s|$)/;
/** sRGB channels 0..255 from a computed colour (`rgb()` / `rgba()` / `color(srgb …)`). */
export function parseColor(c) {
  const s = String(c || '').trim();
  let m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  m = s.match(/^color\(srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)/i);
  if (m) return [Number(m[1]) * 255, Number(m[2]) * 255, Number(m[3]) * 255];
  return null;
}
/** WCAG 2 contrast ratio of two sRGB colours (0..255). */
export function contrast(a, b) {
  const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const x = L(a), y = L(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const overlapArea = (a, b) => { const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]); const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return w > 1.5 && h > 1.5 ? w * h : 0; };   // a shared 1 px border (a segmented control's seam) is not an overlap
export function imCensus(shot) {
  const out = [];
  const im = shot && shot.im;
  const where = `${shot && shot.tag}/${shot && shot.name}`;
  if (!im || im.missing) return [{ where, what: 'no-measurement', detail: im && im.missing }];
  for (const g of im.groups || []) {
    const parts = Object.entries(g.parts || {});
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const [an, a] = parts[i], [bn, b] = parts[j];
      const area = overlapArea(a.r, b.r);
      if (area > 2) out.push({ where, what: 'overlap', detail: `${g.name}#${g.idx} ${an} × ${bn} (${Math.round(area)} px²) ${JSON.stringify([a.text, b.text])}` });
    }
    for (const [pn, p] of parts) {
      if (p.cut) out.push({ where, what: 'cut', detail: `${g.name}#${g.idx} ${pn} ${JSON.stringify(p.text)}` });
      if (p.r[0] < g.r[0] - 1 || p.r[0] + p.r[2] > g.r[0] + g.r[2] + 1) out.push({ where, what: 'outside', detail: `${g.name}#${g.idx} ${pn} ${JSON.stringify(p.text)} [${p.r}] vs [${g.r}]` });
    }
    for (const w of g.whole || []) if (w.cut) out.push({ where, what: 'cut', detail: `${g.name}#${g.idx} ${w.sel} ${JSON.stringify(w.text)}` });
  }
  for (const h of im.hscroll || []) if (h.over) out.push({ where, what: 'hscroll', detail: h.past ? `${h.cls} — passed by «${h.past.text}» (${h.past.tag}.${h.past.cls}, ${h.past.w} px, ${h.past.by} px past the list's ${h.past.list} px)` : h.cls });   // r8183: the element past the list's edge, named
  const phone = Array.isArray(im.viewport) && im.viewport[0] <= 480;
  if (phone) for (const tg of im.targets || []) {
    if (IM_TARGET_EXEMPT.test(tg.cls || '')) continue;
    const [, , w, h] = tg.r;
    if (h < 35.5 || (tg.iconOnly && w < 35.5)) out.push({ where, what: 'small-target', detail: `${tg.tag}.${(tg.cls || '').split(/\s+/)[0]} ${JSON.stringify(tg.text)} ${Math.round(w)}×${Math.round(h)}` });
  }
  for (const a of im.avatars || []) {
    const fg = parseColor(a.color), bg = parseColor(a.background);
    const cr = fg && bg ? contrast(fg, bg) : 0;
    if (cr < 4.5) out.push({ where, what: 'avatar-contrast', detail: `${JSON.stringify(a.text)} hue ${a.hue}${a.self ? ' (self)' : ''}: ${cr.toFixed(2)} : 1 (${a.color} on ${a.background})` });
    if (a.ariaHidden !== 'true') out.push({ where, what: 'avatar-not-paint', detail: JSON.stringify(a.text) });
  }
  return out;
}

// 主开发 r14616 (lane bl-tests-a): THE THREE PASS FAMILIES. The row read 656.9 s alone (an eleven-minute row is the long pole of its
// shard; no wait left in it becomes a fact that takes minutes off), so its three pass families run as THREE heavy rows: ONE table, each
// section named once with its part. scripts/test-channels-i18n-im.mjs and scripts/test-channels-i18n-auto.mjs set the part IN THEIR OWN
// PROCESS (a global: no row, kit or machine can hand it in) before they load this file; this file run by itself runs 'census'. A section
// is a section() call: one off the table runs in no part, a leg outside every section in each — each red. Each part keeps its own red
// controls and its own boot (its own driver run: its own worktree server and chrome); the debug driver stays one file.
export const I18N_PARTS = ['census', 'im', 'auto'];
export const I18N_ROW = { census: 'test-channels-i18n', im: 'test-channels-i18n-im', auto: 'test-channels-i18n-auto' };
export const I18N_SECTIONS = [
  ['① the pure census can go red', 'census'], ['① the rect census can go red', 'im'],
  ['②–③ the census passes, every surface in every language', 'census'], ['④ the look', 'im'], ['⑤ the fetch by itself’s pictures', 'auto'],
];
/** r14616: the parts of `table` as `part` sees them — PURE: its own count, every part's, a section named twice, one in no part; whole = a
 *  known part, every id once, none in two parts, none in no part, every part holding a section */
export function partsOf(table, part, parts = I18N_PARTS) {
  const ids = table.map(([x]) => x), byId = new Map();
  for (const [x, q] of table) byId.set(x, [...(byId.get(x) || []), q]);
  const twice = [...byId].filter(([, qs]) => qs.length > 1).map(([x]) => x), none = table.filter(([, q]) => !parts.includes(q)).map(([x]) => x);
  const count = Object.fromEntries(parts.map((q) => [q, table.filter(([, r]) => r === q).length]));
  return { mine: count[part] || 0, count, twice, none, whole: parts.includes(part) && new Set(ids).size === ids.length && !twice.length && !none.length && parts.every((q) => count[q] > 0) };
}
/** 主开发 r14633 (1): THE PROCESS IS BOUND TO ITS PART — PURE: `file` (a process's own script) is the row the table names for `part` */
export function boundTo(file, part) { return path.basename(String(file || '')).replace(/\.mjs$/, '') === I18N_ROW[part]; }

const RUN_HERE = (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) || globalThis.__VS_CHANNELS_I18N_PART !== undefined;
if (RUN_HERE) {
  let pass = 0, fail = 0, CUR = null; const STRAY = [];   // r14616: CUR = the section running (a leg outside every section is STRAY)
  const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!CUR) STRAY.push(String(n).slice(0, 80)); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };

  const PART = globalThis.__VS_CHANNELS_I18N_PART === undefined ? 'census' : globalThis.__VS_CHANNELS_I18N_PART;
  const MET = new Map();
  const section = async (id, fn) => {
    MET.set(id, (MET.get(id) || 0) + 1);
    const row = I18N_SECTIONS.find(([x]) => x === id);
    if (!row || row[1] !== PART) { console.log(`    (${id}: ${row ? `the ${row[1]} part — ${I18N_ROW[row[1]]}` : 'OFF THE TABLE'})`); return; }
    CUR = id; try { await fn(); } finally { CUR = null; }
  };
  // r14616: this run's part and the other two are disjoint, their union the whole table (a pure check, its controls planted)
  CUR = 'the table';
  const H = partsOf(I18N_SECTIONS, PART);
  ok(verdictOf(H.whole), `r14616 THE THREE PARTS: this run is the ${PART} part (${H.mine} sections, ${I18N_ROW[PART] || '?'}), the others ${I18N_PARTS.filter((q) => q !== PART).map((q) => `${I18N_ROW[q]} (${H.count[q]})`).join(' and ')} — disjoint, their union the whole table of ${I18N_SECTIONS.length}`, JSON.stringify(H));
  const another = (q) => I18N_PARTS[(I18N_PARTS.indexOf(q) + 1) % I18N_PARTS.length];
  ok(!partsOf([...I18N_SECTIONS, [I18N_SECTIONS[0][0], another(I18N_SECTIONS[0][1])]], PART).whole && !partsOf([...I18N_SECTIONS, ['⑥ planted', 'neither']], PART).whole && !partsOf(I18N_SECTIONS, 'all').whole && !partsOf(I18N_SECTIONS.filter(([, q]) => q !== 'auto'), PART).whole,
    'r14616 CONTROLS: a section named in two parts, one in no part, a part that is no part, a part left empty — each is red');
  // 主开发 r14633 (1): the table proves itself disjoint and whole, not that each row's process runs its own part (a twin copied with the
  // wrong part word leaves a family run by no process while every row reads green): this process's own file is the row the table names
  // for the part it was handed
  ok(verdictOf(boundTo(process.argv[1], PART)), `r14633 THIS PROCESS RUNS ITS OWN ROW'S PART: ${path.basename(String(process.argv[1] || '?'))} is ${I18N_ROW[PART] || '?'}, the row the table names for the ${PART} part`, JSON.stringify({ file: process.argv[1] || null, part: PART }));
  ok(!boundTo(path.join(repo, 'scripts', `${I18N_ROW[another(PART)]}.mjs`), PART) && !boundTo(path.join(repo, 'scripts', 'test-channels-i18n-im.mjs'), 'auto') && !boundTo(path.join(repo, 'scripts', 'test-channels-i18n.mjs'), 'im') && verdictOf(boundTo(path.join(repo, 'scripts', 'test-channels-i18n-auto.mjs'), 'auto')),
    'r14633 CONTROLS: another row\'s file handed this part, the IM twin handed the auto part, the census file handed the IM part — each is red; the auto twin handed its own part is bound');
  CUR = null;

  await section('① the pure census can go red', async () => {
  // ── ① the negative control, BEFORE chrome ──
  console.log('① the PURE census can go red');
  const planted = census([{ text: 'Nothing is fetched yet', paths: ['div.chan-empty < div.chan-list'], surfaces: ['panel-01-fresh'] }]);
  ok(planted.violations.length === 1 && verdictOf(/latin:/.test(planted.violations[0].why)), 'NEGATIVE CONTROL: one planted English literal on a chrome path is a violation', JSON.stringify(planted));
  // int258 → lane llm-plugin-rename (the key card is named by its provider): zh / ja give the card's name their own words
  // (语言模型 / 言語モデル) — no allowlist row; the untranslated Latin label stays a violation on a chrome path
  const dn = census([{ text: 'Language model (OpenAI / OpenRouter)', paths: ['b < div.integ-card-head'], surfaces: ['integ-01-window'] }]);
  ok(dn.violations.length === 1 && verdictOf(/latin:Language/.test(dn.violations[0].why)), 'CONTROL: the card name "Language model" left untranslated on the Integrations card is a violation (ja says 言語モデル; no allowlist row excuses it)', JSON.stringify(dn));
  // (the URL sits on a CHROME path here so the pattern rule — not the data-path rule — is what excuses it)
  const excusedData = census([{ text: 'Ops room', paths: ['span.chan-row-title < div.chan-row-line'], surfaces: ['panel-02-rows'] }, { text: LARK_CALLBACK_URL, paths: ['code < div.mounts-field-hint'], surfaces: ['wizard-02-connect-lark-custom'] }, { text: 'Lark / 飞书', paths: ['b < div.chan-sec-head'], surfaces: ['panel-02-rows'] }]);
  ok(excusedData.violations.length === 0 && excusedData.excused['data-path:chan-row-title'] === 1 && verdictOf(Object.keys(excusedData.excused).some((k) => k.startsWith('pattern:'))), 'CONTROL: a fixture title (by path), a callback URL (by pattern) and a brand beside CJK are excused, each by a NAMED rule', JSON.stringify(excusedData.excused));
  {   // int206: a vendor scope list (the narrowing row's title) is excused by the scope-list pattern — and a prose word inside it is not
    const SCOPES = 'auth:user.id:read im:message:readonly im:message.group_msg:get_as_user docx:document drive:drive';
    const sl = census([{ text: SCOPES, paths: ['div.mounts-oauth-narrow'], surfaces: ['wizard-04-reauth-port-busy'] }]);
    const prose = census([{ text: SCOPES + ' then retry', paths: ['div.mounts-oauth-narrow'], surfaces: ['wizard-04-reauth-port-busy'] }, { text: 'Note: retry later', paths: ['div.mounts-field-hint'], surfaces: ['wizard-04-reauth-port-busy'] }]);
    ok(sl.violations.length === 0 && gateOf(Object.keys(sl.excused).some((k) => k.startsWith('pattern:^[a-z][\\w.-]*(:'))) && prose.violations.length === 2, 'CONTROL: an OAuth scope list is excused by the scope-list pattern; a prose word in it, or a "Label: words" sentence, is still a leak', JSON.stringify({ sl, prose: prose.violations.map((v) => v.why) }));
  }
  console.log('  … allowed words: ' + ALLOWED_WORDS.join(', '));
  console.log('  … allowed patterns: ' + ALLOWED_PATTERNS.map((r) => r.source).join('  |  '));
  console.log('  … data-path classes: ' + DATA_PATH_CLASSES.join(', '));
  });
  await section('① the rect census can go red', async () => {
  // the rect census's negative control (④ below): every rule fires on a planted shot
  {
    const planted = { tag: 'control', name: 'planted', im: { viewport: [375, 667], groups: [
      { name: 'grow', idx: 0, r: [0, 0, 200, 40], parts: { title: { r: [40, 4, 120, 16], cut: false, text: 'A title' }, at: { r: [150, 4, 30, 16], cut: true, text: '12:00' } }, whole: [{ sel: '.chan-tag-words', text: 'to approve', cut: true }] },
      { name: 'msg', idx: 0, r: [0, 50, 200, 40], parts: { body: { r: [44, 60, 150, 20], cut: false, text: 'words' }, hover: { r: [180, 60, 30, 14], cut: false, text: '12:01' } } },
    ], targets: [{ tag: 'button', cls: 'icon-btn', text: '', iconOnly: true, r: [0, 0, 28, 28] }, { tag: 'button', cls: 'win-btn', text: '✕', iconOnly: false, r: [0, 0, 20, 20] }],
    avatars: [{ text: 'AE', hue: '1', color: 'rgb(120, 120, 120)', background: 'rgb(60, 60, 60)', ariaHidden: 'true', r: [0, 0, 28, 28] }, { text: 'B', hue: '2', color: 'rgb(230, 230, 230)', background: 'rgb(30, 30, 50)', ariaHidden: null, r: [0, 0, 28, 28] }],
    hscroll: [{ cls: 'chanwin-list', over: true }] } };
    const v = imCensus(planted);
    const kinds = [...new Set(v.map((x) => x.what))].sort();
    ok(gateOf(['avatar-contrast', 'avatar-not-paint', 'cut', 'hscroll', 'outside', 'overlap', 'small-target'].every((k) => kinds.includes(k))) && v.filter((x) => x.what === 'small-target').length === 1 && v.filter((x) => x.what === 'cut').length === 2,
      `NEGATIVE CONTROL (the rect census): a planted shot trips every rule — an overlap (the hover time over the text), a part past its row, a cut time + cut tag words, a 28 px phone button (the window's own chrome exempt), a 2.3 : 1 avatar, an avatar exposed to assistive tech, a sideways scroll (${kinds.join(', ')})`, JSON.stringify(v));
    const clean = imCensus({ tag: 'control', name: 'clean', im: { viewport: [1200, 800], groups: [{ name: 'seg', idx: 0, r: [0, 0, 200, 26], parts: { focus: { r: [0, 0, 101, 26], cut: false, text: 'a' }, all: { r: [100, 0, 100, 26], cut: false, text: 'b' } } }], targets: [{ tag: 'button', cls: 'icon-btn', text: '', iconOnly: true, r: [0, 0, 20, 20] }], avatars: [{ text: 'AE', color: 'color(srgb 0.9 0.9 0.95)', background: 'color(srgb 0.12 0.12 0.2)', ariaHidden: 'true' }], hscroll: [] } });
    ok(clean.length === 0, 'CONTROL: a segmented control\'s shared 1 px seam, a 20 px desktop icon button and a 12 : 1 avatar (a `color(srgb …)` computed value) are NOT violations', JSON.stringify(clean));
  }
  });

  // ── ② the driver, zh AND ja, desktop, dark ──
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) { console.log('SKIP: no chrome/chromium — the census needs the rendered surfaces'); console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed) — chrome legs skipped`); process.exit(fail ? 1 : 0); }
  // r14616: the helpers every part's driver run reads (each part boots its own driver run below)
  // WHERE THE TIME GOES (lane bl-mail, 主开发 r5685): the driver stamps each of its lines (+N s since its start); each pass's time and
  // the largest gaps between two of its lines (the line that ENDED each gap: what was waited for) are printed — read, never judged
  const timeOf = (what, text) => {
    const rows = [];
    for (const l of String(text).split('\n')) { const m = /^\[shots\] \+(\d+(?:\.\d+)?)s (.*)$/.exec(l); if (m) rows.push({ t: Number(m[1]), l: m[2] }); }
    if (!rows.length) { console.log(`  · ⏱ ${what}: the driver printed no time`); return; }
    const passes = [];
    for (const r of rows) { if (/^=== (IM |AUTO )?PASS /.test(r.l)) passes.push({ name: r.l.replace(/^=== |\s*===$/g, ''), t: r.t }); }
    const end = rows[rows.length - 1].t;
    console.log(`  · ⏱ ${what}: ${end.toFixed(1)} s of lines — ${passes.map((p, k) => `${p.name} ${((k + 1 < passes.length ? passes[k + 1].t : end) - p.t).toFixed(1)} s`).join(' · ')}${passes.length ? ` (before the first pass ${passes[0].t.toFixed(1)} s)` : ''}`);
    const gaps = rows.slice(1).map((r, k) => ({ ms: Math.round((r.t - rows[k].t) * 1000), l: r.l })).sort((a, b) => b.ms - a.ms).slice(0, 15);
    console.log(`  · ⏱ ${what}: the 15 largest gaps — ${gaps.map((x) => `${(x.ms / 1000).toFixed(1)} s → ${x.l.slice(0, 70)}`).join(' | ')}`);
  };
  // THE SCENES' WITNESSES (主开发 r5727 / r5874): the driver says of each scene it stages whether it FORMED (rows `name: 'SCENE'`); a
  // scene that did not form is the SUITE's OWN RED, by name — a premise it sets up and cannot reach (sixteen stood unformed while the row
  // read green); never a pass over a shot that does not hold it
  const sceneOf = (rows) => rows.filter((s) => s && s.name === 'SCENE');
  const sayScenes = (what, rows) => {
    const formed = rows.filter((r) => r.formed), not = rows.filter((r) => !r.formed);
    console.log(`  · ${what}: ${formed.length} of ${rows.length} scene(s) FORMED, each witnessed — ${[...new Set(formed.map((r) => r.scene))].join(' · ') || 'none'}`);
    for (const r of not) ok(false, `${r.tag}: the scene did not form — ${r.scene}: ${r.why} (主开发 r5874: a premise the suite sets up and cannot reach is the suite's own red)`);
    ok(rows.length > 0 && !not.length, `${what}: every scene the driver staged FORMED (${formed.length} of ${rows.length}, each witnessed)`);
  };
  await section('②–③ the census passes, every surface in every language', async () => {
  const LANGS = (process.env.VS_UI_LANGS || 'zh,ja').split(',').map((s) => s.trim()).filter(Boolean);
  const out = scratch('chan-i18n');
  fs.mkdirSync(out, { recursive: true });
  console.log(`② rendering every surface under ${LANGS.join(' + ')} (scripts/dbg-comm-surfaces.mjs → ${out})`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(repo, 'scripts/dbg-comm-surfaces.mjs')], {
    cwd: repo, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000,
    env: { ...process.env, VS_UI_SHOTS_DIR: out, VS_UI_LANGS: LANGS.join(','), VS_UI_VIEWPORTS: 'desktop', VS_UI_THEMES: 'dark' },
  });
  const log = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(path.join(out, 'driver.log'), log);
  timeOf('② the census passes', log);
  ok(r.status === 0, `the driver exited 0 in ${Math.round((Date.now() - t0) / 1000)}s (log: ${path.join(out, 'driver.log')})`, r.status === 0 ? '' : log.split('\n').slice(-12).join('\n'));
  let index = null;
  try { index = JSON.parse(fs.readFileSync(path.join(out, 'index.json'), 'utf-8')); } catch {}
  ok(!!index, 'the driver wrote its index');
  const shots = ((index && index.shots) || []).filter((s) => s.name !== 'SCENE');
  sayScenes('② the census passes', sceneOf((index && index.shots) || []));
  ok(!shots.some((s) => s.name === 'PASS-FAILED'), 'no language pass failed', JSON.stringify(shots.filter((s) => s.name === 'PASS-FAILED')));

  // ── ③ every surface, in every language; zero violations ──
  for (const lang of LANGS) {
    const tag = `${lang}-desktop-dark`;
    console.log(`③ ${lang}`);
    for (const [name, re] of SURFACES) {
      const hit = shots.find((s) => s.tag === tag && re.test(s.name) && !s.missing);
      ok(!!hit, `${lang}: the ${name} surface was rendered and measured (${re.source})`);
    }
    let leaks = null;
    try { leaks = JSON.parse(fs.readFileSync(path.join(out, `${tag}-latin-leaks.json`), 'utf-8')); } catch {}
    ok(verdictOf(Array.isArray(leaks)), `${lang}: the driver wrote the Latin-leak census (${tag}-latin-leaks.json)`);
    const c = census(leaks || []);
    console.log(`  … ${lang}: ${(leaks || []).length} Latin-only strings on screen, excused by rule: ${JSON.stringify(c.excused)}`);
    ok(c.violations.length === 0, `${lang}: ZERO visible Latin-only text nodes outside the allowlist on the eight surfaces`,
      c.violations.slice(0, 40).map((v) => `${JSON.stringify(v.text)} [${v.why}] on ${v.surfaces.slice(0, 3).join(', ')} at ${v.paths[0] || '?'}`).join('\n    '));
    // the census is NON-VACUOUS: the fixture's own data is on screen and was excused BY PATH
    ok((leaks || []).length > 0 && verdictOf(Object.keys(c.excused).some((k) => k.startsWith('data-path:'))), `${lang}: the census saw the fixture's data and excused it by path (a census that sees nothing is not a census)`);
  }

  });

  await section('④ the look', async () => {
  // ── ④ THE LOOK: the IM pass under the runner's face, the rect census over every shot ──
  {
    const hasDejaVu = (() => { try { return /DejaVu Sans/.test(execSync('fc-list : family', { encoding: 'utf8' })); } catch { return false; } })();
    const FACE = hasDejaVu ? 'DejaVu Sans' : '';
    if (!hasDejaVu) console.log("  SKIP (the face only): DejaVu Sans is not installed here (fc-list : family) — the IM pass runs under this box's own face");
    const imOut = scratch('chan-look');
    fs.mkdirSync(imOut, { recursive: true });
    const IM_LANGS = (process.env.VS_UI_IM_LANGS || 'zh,ja,en').split(',').map((x) => x.trim()).filter(Boolean);
    console.log(`④ the look: the IM pass (${IM_LANGS.join(' + ')} · desktop at 200 / 260 / 340 / 500 px + phone · dark + en light${FACE ? ` · '${FACE}'` : ''}) → ${imOut}`);
    const t1 = Date.now();
    const r2 = spawnSync(process.execPath, [path.join(repo, 'scripts/dbg-comm-surfaces.mjs')], {
      cwd: repo, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024, timeout: 20 * 60 * 1000,
      env: { ...process.env, VS_UI_IM: 'only', VS_UI_FACE: FACE, VS_UI_SHOTS_DIR: imOut, VS_UI_LANGS: IM_LANGS.join(','), VS_UI_VIEWPORTS: 'desktop,mobile', VS_UI_THEMES: 'dark,light', VS_UI_LIGHT_LANGS: 'en' },
    });
    const log2 = (r2.stdout || '') + (r2.stderr || '');
    fs.writeFileSync(path.join(imOut, 'driver.log'), log2);
    // r8183 (lane lg-providers): THE KIT's PICTURES (its --shots hands VS_UI_SHOTS_DIR): the list at 200 / 260 px and the accounts at 260 px,
    // desktop, every language and theme — PNGs only, copied out of the pass's own scratch folder (which goes at the end)
    if (process.env.VS_UI_SHOTS_DIR) { try { const keep = path.join(process.env.VS_UI_SHOTS_DIR, 'test-channels-i18n'); fs.mkdirSync(keep, { recursive: true }); for (const f of fs.readdirSync(imOut)) if (/^im-[a-z]{2}-desktop-(?:dark|light)-(?:list-focus-200|list-focus-260|list-all-260|accounts-260)\.png$/.test(f)) fs.copyFileSync(path.join(imOut, f), path.join(keep, f)); } catch (e) { console.log(`  · the kit's pictures were not copied (${(e && e.code) || e})`); } }
    timeOf('④ the IM passes', log2);
    ok(r2.status === 0, `the IM pass exited 0 in ${Math.round((Date.now() - t1) / 1000)}s (log: ${path.join(imOut, 'driver.log')})`, r2.status === 0 ? '' : log2.split('\n').slice(-12).join('\n'));
    let idx2 = null;
    try { idx2 = JSON.parse(fs.readFileSync(path.join(imOut, 'index.json'), 'utf-8')); } catch {}
    const imShots = ((idx2 && idx2.shots) || []).filter((x) => x.im);
    sayScenes('④ the IM passes', sceneOf((idx2 && idx2.shots) || []));
    ok(!((idx2 && idx2.shots) || []).some((x) => x.name === 'PASS-FAILED'), 'no IM pass failed', JSON.stringify(((idx2 && idx2.shots) || []).filter((x) => x.name === 'PASS-FAILED')));
    const want = ['list-focus-200', 'list-focus-260', 'list-focus-340', 'list-focus-500', 'list-all-260', 'accounts-260', 'win-lark', 'win-lark-top', 'win-lark-hover', 'win-gmail', 'win-gmail-open', 'win-readonly', 'm-list-focus', 'm-win-lark', 'm-win-gmail', 'm-win-readonly',
      // the plain-words dialogs (Grant access… with the picker + the authority answers; Notify… as three questions + the preview)
      'dlg-access', 'dlg-notify', 'dlg-notify-rule', 'm-dlg-access', 'm-dlg-notify', 'm-dlg-notify-rule',
      // B-f467: the Outbox window's rows, and one opened (its full card under it)
      'outbox-rows', 'outbox-open', 'm-outbox-rows', 'm-outbox-open'];
    for (const lang of IM_LANGS) {
      const tags = [`im-${lang}-desktop-dark`, `im-${lang}-mobile-dark`];
      const missing = want.filter((n) => !imShots.some((x) => tags.includes(x.tag) && x.name === n && !x.missing));
      ok(!missing.length, `${lang}: every IM surface was shot and measured (${want.length})`, JSON.stringify(missing));
    }
    const viol = [];
    let groups = 0, avatars = 0, targets = 0;
    for (const sh of imShots) {
      let d = null;
      try { d = JSON.parse(fs.readFileSync(path.join(imOut, sh.file.replace(/\.png$/, '.json')), 'utf-8')); } catch {}
      if (!d) { viol.push({ where: sh.name, what: 'no-json' }); continue; }
      groups += ((d.im && d.im.groups) || []).length; avatars += ((d.im && d.im.avatars) || []).length; targets += ((d.im && d.im.targets) || []).length;
      if (FACE) ok(verdictOf(new RegExp(FACE).test((d.im && d.im.face) || '')), `${d.tag}/${d.name}: measured under '${FACE}'`, (d.im && d.im.face) || '');
      viol.push(...imCensus(d));
    }
    const byKind = viol.reduce((m, x) => ({ ...m, [x.what]: (m[x.what] || 0) + 1 }), {});
    console.log(`  … ${imShots.length} IM shots · ${groups} rows / bars / messages · ${avatars} avatars · ${targets} targets measured; violations ${JSON.stringify(byKind)}`);
    ok(imShots.length >= want.length * IM_LANGS.length && groups > 200 && avatars > 100, 'the census is NON-VACUOUS (it measured the rows, the avatars and the targets it judges)', JSON.stringify({ shots: imShots.length, groups, avatars }));
    // ci-344-reds: the STATE the shots measure — the first-week rail (its words, 68 px: a newcomer's screen, and the stricter
    // one — 24 px less panel); the 200 px setting lays out at the labelled rail's 224 px floor, so the panel keeps 156 px
    const railOf = (x) => (x.rail && x.rail.state) || '?';
    const desk = imShots.filter((x) => /-desktop-/.test(x.tag));
    const railStates = imShots.reduce((m, x) => { const k = `${/-desktop-/.test(x.tag) ? 'desktop' : 'phone'}:${railOf(x)}`; return { ...m, [k]: (m[k] || 0) + 1 }; }, {});
    console.log(`  … the rail in the shots: ${JSON.stringify(railStates)}`);
    const lists = desk.filter((x) => /^list-/.test(x.name));
    ok(lists.length > 0 && gateOf(desk.every((x) => railOf(x) === 'labelled' || railOf(x) === 'none')) && verdictOf(lists.every((x) => railOf(x) === 'labelled')),
      'the desktop shots are the FIRST-WEEK rail (its words) — the list at every width included: the census measures what a newcomer sees', JSON.stringify(desk.filter((x) => railOf(x) !== 'labelled').map((x) => `${x.tag}/${x.name}:${railOf(x)}`).slice(0, 8)));
    const at200 = desk.filter((x) => x.name === 'list-focus-200');
    ok(at200.length > 0 && verdictOf(at200.every((x) => x.rail.sidebar >= 224 && x.rail.sidebar - x.rail.w >= 156)),
      '…and at the 200 px setting the words come out of the sidebar, not the panel: sidebar ≥ 224 px, panel ≥ 156 px (what the 200 px floor gave it before the words)', JSON.stringify(at200.map((x) => x.rail)));
    // ci358-reds (the .358 mirror's list-focus-200 red — the sidebar CLOSED, its 68 px rail measured): a pass's page left
    // open reconnected to the next pass's server and its layout record closed that pass's sidebar mid-shot. A shot never
    // inherits another pass's page: the driver closes each pass's TAB, and every IM shot says the app pages it saw
    const crowded = imShots.filter((x) => x.pages !== 1);
    ok(imShots.length > 0 && crowded.length === 0, 'every IM shot was taken with ONE app page in the browser — its own pass\'s (an earlier pass\'s tab, left open, reconnected to the next server and its layout record closed the sidebar mid-pass)', JSON.stringify(crowded.slice(0, 8).map((x) => `${x.tag}/${x.name}: ${x.pages}`)));
    ok(viol.length === 0, 'THE LOOK: nothing overlaps, nothing is cut, no part leaves its row, nothing scrolls sideways, every phone target ≥ 36 px, every avatar ≥ 4.5 : 1 and paint — at every rail width, in every language, under the runner\'s face',
      viol.slice(0, 30).map((v) => `${v.what} ${v.where}: ${v.detail}`).join('\n    '));
  }

  });

  await section('⑤ the fetch by itself’s pictures', async () => {
  // ── ⑤ THE FETCH BY ITSELF's PICTURES (B-5ab4 part B unit 2, lane bl-vault; 主开发 r7403 (1) / r7430): the driver's AUTO pass —
  // the account card paused and why, its kept line, a room's kept pictures, the tiles' finds (PLANTS, each said: unit 1's own door
  // wrote them), a too-large file before and after a person's open, the size's row — Chinese and English, desktop and phone. Every
  // scene must FORM; with the kit's --shots (VS_UI_SHOTS_DIR handed to this suite) its PNGs are copied there for the coordinator's look
  {
    const autoOut = scratch('chan-auto');
    fs.mkdirSync(autoOut, { recursive: true });
    const AUTO_LANGS = ['zh', 'en'], AUTO_VIEWS = ['desktop', 'mobile'];
    console.log(`⑤ the fetch by itself's pictures (${AUTO_LANGS.join(' + ')} · ${AUTO_VIEWS.join(' + ')} · dark) → ${autoOut}`);
    const t3 = Date.now();
    const r3 = spawnSync(process.execPath, [path.join(repo, 'scripts/dbg-comm-surfaces.mjs')], {
      cwd: repo, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000,
      env: { ...process.env, VS_UI_AUTO: 'only', VS_UI_IM: '', VS_UI_SHOTS_DIR: autoOut, VS_UI_LANGS: AUTO_LANGS.join(','), VS_UI_VIEWPORTS: AUTO_VIEWS.join(','), VS_UI_THEMES: 'dark' },
    });
    const log3 = (r3.stdout || '') + (r3.stderr || '');
    fs.writeFileSync(path.join(autoOut, 'driver.log'), log3);
    timeOf('⑤ the auto passes', log3);
    ok(r3.status === 0, `the auto pass exited 0 in ${Math.round((Date.now() - t3) / 1000)}s (log: ${path.join(autoOut, 'driver.log')})`, r3.status === 0 ? '' : log3.split('\n').slice(-12).join('\n'));
    let idx3 = null;
    try { idx3 = JSON.parse(fs.readFileSync(path.join(autoOut, 'index.json'), 'utf-8')); } catch {}
    const rows3 = (idx3 && idx3.shots) || [];
    ok(!rows3.some((x) => x.name === 'PASS-FAILED'), 'no auto pass failed', JSON.stringify(rows3.filter((x) => x.name === 'PASS-FAILED')));
    sayScenes('⑤ the auto passes', sceneOf(rows3));
    const AUTO_SHOTS = ['card-paused', 'tile-kept', 'card-kept', 'card-read', 'tile-over-open', 'tile-over-opened', 'tile-gone', 'tile-failed', 'tile-disk', 'tile-max', 'settings-size-row'];
    const missing = [];
    for (const lang of AUTO_LANGS) for (const v of AUTO_VIEWS) for (const n of AUTO_SHOTS) { if (n === 'card-read' && lang !== 'zh') continue;   /* r7830: the card with the disk read, Chinese (its third life) */ const f = path.join(autoOut, `auto-${lang}-${v}-${n}.png`); if (!fs.existsSync(f) || fs.statSync(f).size < 1500) missing.push(path.basename(f)); }
    ok(missing.length === 0, `every picture the coordinator asked is taken: ${AUTO_SHOTS.length} scenes × ${AUTO_LANGS.length} languages × ${AUTO_VIEWS.length} widths`, missing.join(', '));
    const kitShots = process.env.VS_UI_SHOTS_DIR;   // the kit's --shots folder (its pack carries PNGs only, bounded)
    if (kitShots) {
      const dest = path.join(kitShots, 'channels-auto');
      fs.mkdirSync(dest, { recursive: true });
      let n = 0;
      for (const f of fs.readdirSync(autoOut)) if (/^auto-(zh|en)-(desktop|mobile)-[a-z-]+\.png$/.test(f)) { fs.copyFileSync(path.join(autoOut, f), path.join(dest, f)); n++; }
      console.log(`  · ⑤ the pictures: ${n} PNG(s) copied to the kit's shots folder (channels-auto/)`);
    }
  }

  });

  CUR = 'the table';   // r14616: every row of the table met ONE section call, none off it, no leg outside a section
  const unmet = I18N_SECTIONS.map(([x]) => x).filter((x) => MET.get(x) !== 1), offTable = [...MET.keys()].filter((x) => !I18N_SECTIONS.some(([y]) => y === x));
  ok(unmet.length === 0 && offTable.length === 0 && STRAY.length === 0, `r14616 NO LEG FALLS BETWEEN THE THREE: each of the table's ${I18N_SECTIONS.length} rows met ONE section call (${H.mine} run here, the rest named for the other two rows), none off the table, no leg outside a section`, JSON.stringify({ unmet, offTable, stray: STRAY.slice(0, 4) }));
  CUR = null;
  console.log(`the ${PART} part (主开发 r14616) — the other rows: ${I18N_PARTS.filter((q) => q !== PART).map((q) => I18N_ROW[q]).join(', ')}`);
  console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
  process.exit(fail ? 1 : 0);
}
