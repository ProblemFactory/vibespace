// THE SETTINGS VIEW MODEL (B-df40 part 2, 2026-10-03 — the design desk's
// settings-cleanup §2 P2). PURE: no DOM, no imports — the Settings window and
// scripts/test-settings-view.mjs call the same functions, and `t` is passed in.
//
// Two OPTIONAL row fields, both pure data (a derived harness row and a plugin's
// row survive a JSON round trip with them):
//
//   tier: 'advanced'            absent = everyday. An advanced row draws only
//                               while the header's "Show advanced settings"
//                               switch is on; off, each category ends with
//                               "N advanced settings hidden · Show".
//   when: <clause> | [<clause>, …]   the row matters only while EVERY clause
//                               holds; otherwise it is HIDDEN (never greyed —
//                               charter rule 7), and a search still finds it,
//                               with a chip that says why in words.
//
//   held: '<why>'               (lane cache-warmth-tiles, 2026-11-03) the row EXISTS — its key, its default, its line in
//                               docs/settings.md, `settings.get` — but the window does NOT draw it, not by a search, not
//                               when modified: its feature's surface has not landed yet. The words say why and until
//                               what; test-architecture §44 lists every held row with them (the census note). (The first
//                               user, `desktop.cacheWarmth`, was held from r1a′ until its band landed in r1b — lane
//                               cache-warmth-band; no row is held today.)
//
// A clause carries exactly ONE tag of the CLOSED set WHEN_KINDS:
//   { setting: 'chat.compactMode', is: true }     another row's value equals
//   { setting: 'channels.offHoursTz', isNot: '' } …or differs from a value
//   { setting: 'x' }                              …or is truthy
//   { fact: 'vnc' | 'desktopApps' }               a machine fact the client holds
//   { harness: 'codex' }                          that CLI is installed here
//   { channel: 'lark' }                           an account of that vendor is linked
// A clause the client cannot decide (the fact is not known yet, the read
// failed, an unknown tag, a key without a row) HOLDS: ignorance hides nothing.
// test-architecture 44e refuses at build time a tag outside WHEN_KINDS, a
// `setting` naming a key without a row, a `fact` outside WHEN_FACTS and a
// `tier` outside TIERS — so the runtime leniency only ever meets a contributed
// table. Lane channel-declared-settings derives `when: { channel }` rows on
// top of this set; a new tag is a new WHEN_KINDS entry + its words below.

export const WHEN_KINDS = Object.freeze(['setting', 'fact', 'harness', 'channel']);
export const WHEN_FACTS = Object.freeze(['vnc', 'desktopApps']);
export const TIERS = Object.freeze(['advanced']);
/** localStorage key of the header switch (per device, beside the nav folds). */
export const SHOW_ADVANCED_KEY = 'vibespace.settingsAdvanced';

/** The clauses of a `when` (an object or an array of them; absent = none). */
export function whenClauses(when) {
  if (when == null) return [];
  return Array.isArray(when) ? when : [when];
}

/** The ONE WHEN_KINDS tag a clause carries; null for none or more than one. */
export function clauseKind(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const kinds = WHEN_KINDS.filter((k) => Object.prototype.hasOwnProperty.call(c, k));
  return kinds.length === 1 ? kinds[0] : null;
}

const same = (a, b) => a === b || (a !== null && b !== null && typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));
const hasSet = (s) => !!s && typeof s.has === 'function';

/** true / false, or null when this client cannot decide (⇒ the clause holds). */
function clauseHolds(c, ctx) {
  const facts = (ctx && ctx.facts) || {};
  switch (clauseKind(c)) {
    case 'setting': {
      const v = ctx && typeof ctx.get === 'function' ? ctx.get(c.setting) : undefined;
      if (v === undefined) return null;
      if ('is' in c) return same(v, c.is);
      if ('isNot' in c) return !same(v, c.isNot);
      return !!v;
    }
    case 'fact': return typeof facts[c.fact] === 'boolean' ? facts[c.fact] : null;
    case 'harness': return hasSet(facts.harnesses) ? facts.harnesses.has(c.harness) : null;
    case 'channel': return hasSet(facts.channels) ? facts.channels.has(c.channel) : null;
    default: return null;
  }
}

/** The first clause of the row's `when` that is known to be false; null when the row is relevant. */
export function failingClause(row, ctx) {
  for (const c of whenClauses(row && row.when)) if (clauseHolds(c, ctx) === false) return c;
  return null;
}

/** Does this row matter here? `ctx = { get(key), facts: { vnc, desktopApps, harnesses: Set, channels: Set }, nameOf? }`. */
export function rowRelevant(row, ctx) { return failingClause(row, ctx) === null; }

/** WHY a row is not in use here, in words ('' when it is). `ctx.nameOf(kind, id)` names a row / harness / vendor. */
export function whyHidden(row, ctx, t = (s) => s) {
  const c = failingClause(row, ctx);
  return c ? clauseWords(c, ctx, t) : '';
}

function clauseWords(c, ctx, t) {
  const kind = clauseKind(c);
  const name = (id) => (ctx && typeof ctx.nameOf === 'function' && ctx.nameOf(kind, id)) || String(id);
  if (kind === 'setting') {
    const label = name(c.setting);
    if (('is' in c && c.is === true) || (!('is' in c) && !('isNot' in c))) return t('turn on “{label}” first', { label });
    if ('is' in c && c.is === false) return t('turn off “{label}” first', { label });
    if ('isNot' in c && c.isNot === '') return t('fill in “{label}” first', { label });
    if ('is' in c) return t('only used while “{label}” is {value}', { label, value: String(c.is) });
    return t('not used while “{label}” is {value}', { label, value: String(c.isNot) });
  }
  if (kind === 'fact' && c.fact === 'vnc') return t('this machine has no shared desktop (VNC)');
  if (kind === 'fact' && c.fact === 'desktopApps') return t('this machine has no display backend');
  if (kind === 'harness') return t('the {name} CLI is not installed on this machine', { name: name(c.harness) });
  if (kind === 'channel') return t('no {name} account is linked', { name: name(c.channel) });
  return t('not used in this setup');
}

/** What SettingsUI._renderContent draws. `categories` = the census list
 *  (SETTINGS_CATEGORIES — a row whose category is not listed is not drawn,
 *  exactly as before: test-architecture §44). The rules, in order:
 *   1. a SEARCH shows every match — relevance and tier ignored — each hidden
 *      row with its chip and the reason (the switch dialog's deep link);
 *   2. a MODIFIED row (value ≠ default) always shows, with its chips;
 *   3. otherwise a row whose `when` is false is not drawn, and a category with
 *      nothing left (no row, no hidden-advanced line) is not drawn — nor its
 *      nav item;
 *   4. an advanced row draws only while `showAdvanced`; off, its category
 *      counts it in `hiddenAdvanced` (the "N advanced settings hidden · Show"
 *      line). Rows rules 1–2 drew are never counted.
 *  `reveal` (lane setting-doors pick 1) = the ONE key a `vibespace://settings/<key>` link opened the window on
 *  (settingFocusOf): that row draws like a MODIFIED row for this open — past the advanced tier and a false `when`,
 *  with its chips — and the per-device switch is never flipped; a held row stays undrawn.
 *  Returns `{ sections, byCategory, drawn, hiddenAdvanced }`; a section is
 *  `{ category, rows: [{ path, schema, chips, advanced, modified, why }], hiddenAdvanced, show }`,
 *  a chip `{ kind: 'advanced' | 'unused' | 'reload', text, title? }`. */
export function settingsViewModel(schema, { categories = [], query = '', showAdvanced = false, ctx = {}, isModified = () => false, t = (s) => s, reveal = '' } = {}) {
  const q = String(query || '').toLowerCase();
  const byCategory = {};
  for (const cat of categories) byCategory[cat] = { category: cat, rows: [], hiddenAdvanced: 0, show: false };
  for (const [path, row] of Object.entries(schema || {})) {
    const sec = byCategory[row && row.category];
    if (!sec) continue;
    if (row.held) continue; // a HELD row is never drawn (the header's `held`)
    // lane attention-policy: a block's head words find its rows too (typing 需关注 / attention finds 「需关注 · 怎么判断」)
    if (q && !((row.label || '') + ' ' + (row.description || '') + ' ' + [].concat(row.details || []).join(' ') + ' ' + path + ' ' + (row.blockTitle || '')).toLowerCase().includes(q)) continue;   // lane ui-plain-words: a folded `details:` is still found
    const why = whyHidden(row, ctx, t);
    const advanced = row.tier === 'advanced';
    const modified = !!isModified(path);
    if (!q && !modified) {
      if (reveal && path === reveal) { /* lane setting-doors pick 1: the ONE row a link opened on draws like a modified row */ }
      else if (why) continue;
      else if (advanced && !showAdvanced) { sec.hiddenAdvanced++; continue; }
    }
    const chips = [];
    if (advanced) chips.push({ kind: 'advanced', text: t('advanced'), title: t('An advanced setting — shown while “Show advanced settings” is on') });
    const fc = why ? failingClause(row, ctx) : null; // B-544d r2: a harness folded because its CLI is not found here carries the Re-check door
    if (why) chips.push({ kind: 'unused', text: t('not in use here: {why}', { why }), title: why, ...(fc && clauseKind(fc) === 'harness' ? { recheck: String(fc.harness) } : {}) });
    if (!row.liveApply) chips.push({ kind: 'reload', text: t('reload'), title: t('Requires page reload to take effect') });
    sec.rows.push({ path, schema: row, chips, advanced, modified, why });
  }
  const sections = categories.map((c) => byCategory[c]);
  let drawn = 0, hiddenAdvanced = 0;
  for (const s of sections) { s.show = s.rows.length > 0 || s.hiddenAdvanced > 0; drawn += s.rows.length; hiddenAdvanced += s.hiddenAdvanced; }
  return { sections, byCategory, drawn, hiddenAdvanced };
}

/** A DOOR TO ONE SETTING (lane setting-doors pick 1): what the Settings window does for a link to `key`
 *  (`vibespace://settings/<key>`, app.openSettingAt) → `{ key, category, advanced, held }` — the row's category in view, the
 *  row drawn for this open (settingsViewModel `reveal`), scrolled to and marked — or null when the key names no row the
 *  window can draw (unknown, or its category is not in `categories`): Settings then opens as it always did. Reads only;
 *  a link opens, it never writes. */
export function settingFocusOf(schema, key, { categories = [] } = {}) {
  const k = typeof key === 'string' ? key : '';
  const row = k && schema && Object.prototype.hasOwnProperty.call(schema, k) ? schema[k] : null;
  if (!row || !categories.includes(row.category)) return null;
  return { key: k, category: row.category, advanced: row.tier === 'advanced', held: !!row.held };
}

/** The line that ends a category while advanced rows are folded. */
export function hiddenAdvancedText(n, t = (s) => s) {
  return n === 1 ? t('1 advanced setting hidden') : t('{n} advanced settings hidden', { n });
}

// ── A TYPED NUMBER IS NOT LIVE UNTIL IT COMMITS — AND THE ROW SAYS SO (lane owner-press-attended) ──────────────────────
// userW (2026-10-28) typed 200 into Settings → Spending at 00:40 and pressed «Hand over now» at 00:47 — refused: the file
// was written at 00:48:01. The number field committed on `change` (blur / Enter) only, and the row showed no unsaved state.
// r1 made every keystroke commit; the acceptance MEASURED what that does (r2, accept-r1 MAJOR): a pause of 500 ms after
// the first digit POSTed it — claude.transcriptRetentionDays typed «730» wrote cleanupPeriodDays=7 into
// ~/.claude/settings.json on the spot, browser.idleTimeoutMs committed 1 ms, a prefix under a row's min was stored AT the
// min. So A HALF-TYPED NUMBER NEVER REACHES THE SERVER: the commit stays on `change`, and only the WORDS ride `input`.
/** The number field's commit rule, wired onto an input-like object (`value`, `oninput`, `onchange` — the DOM's, or a
 *  suite's stand-in). `input` stores NOTHING: it only says whether the field now differs from the stored number
 *  (`onTyping(true)` → the row's «Not saved yet — press Enter or leave the field»). `change` (Enter / blur / a stepper
 *  click) commits, exactly as the base did: an out-of-range value is stored CLAMPED and written back into the field with
 *  its words (`onBound`), an empty / invalid field → the default; the store's own 500 ms debounce then POSTs it. No row
 *  and no schema flag commits a typed number on `input` — a live-commit road does not exist for one.
 *  `clamp(num)` → {value, bound} (the schema's clampToSchema); `onCommit()` after the store write (the row's mark). */
export function bindNumberField(input, { schema, path, settings, clamp, onBound = () => {}, onCommit = () => {}, onTyping = () => {} } = {}) {
  input.oninput = () => {
    const num = parseFloat(input.value);
    onTyping(!(Number.isFinite(num) && JSON.stringify(settings.get(path)) === JSON.stringify(num)));
  };
  input.onchange = () => {
    onTyping(false);
    const num = parseFloat(input.value);
    // B-0a33 (3): a Spending CAP left blank is stored EMPTY (null) — every turn nobody typed is held and the row says so —
    // never the default; any other row reverts to its default as before
    if (!Number.isFinite(num) && SPEND_CAP_PATHS.includes(path)) { settings.set(path, null); input.value = ''; onCommit(); return; }
    if (!Number.isFinite(num)) { settings.set(path, schema.default); input.value = schema.default; onCommit(); return; }
    const c = clamp(num);
    settings.set(path, c.value);
    if (c.bound) { input.value = c.value; onBound(c); }
    onCommit();
  };
}
/** B-0a33 (3): the three cap rows a blank field leaves EMPTY (the notice threshold is not a cap: blank = its default) */
export const SPEND_CAP_PATHS = Object.freeze(['spend.unattendedPerIdentityHour', 'spend.unattendedPerIdentityDay', 'spend.unattendedPerInstanceDay']);
/** The Spending rows whose number the SERVER's spend guard reads — path → its `budgetLimits` field. */
const SPEND_LIVE_FIELDS = Object.freeze({
  'spend.unattendedPerIdentityHour': 'perIdentityHour',
  'spend.unattendedPerIdentityDay': 'perIdentityDay',
  'spend.unattendedPerInstanceDay': 'perInstanceDay',
  'spend.budgetNoticePct': 'noticePct',
});
/** …of them the limits for turns nobody typed, whose rows say how they stand now (row B-8c64) */
export const SPEND_LIMIT_FIELDS = Object.freeze(Object.fromEntries(SPEND_CAP_PATHS.map((p) => [p, SPEND_LIVE_FIELDS[p]])));
/** HOW A LIMIT STANDS, one line: `x` = { used, cap, owed: how many of them are taken from the next window, waiting, every: ms between two turns of one that waits, on the average, next: when the first of them goes } | null (not known: '') */
export function spendNowWords(x, t = (s) => s, field = '', now = Date.now()) {
  if (!x || !Number.isFinite(x.used) || !(x.cap > 0)) return '';
  const used = (field === 'perInstanceDay' ? t('Right now: {used} of {cap} used', { used: x.used, cap: x.cap }) : t('Right now: {used} of {cap} used on the account that used most', { used: x.used, cap: x.cap }))
    + (x.owed > 0 ? ' · ' + (field === 'perIdentityHour' ? t('{n} of them taken from the next hour', { n: x.owed }) : t('{n} of them taken from the next 24 hours', { n: x.owed })) : '');
  if (x.used < x.cap) return used;
  if (!(x.waiting > 0)) return used + ' · ' + t('used up, and nothing waits');
  const min = Math.max(1, Math.round((x.waiting === 1 && Number(x.next) > 0 ? x.next - now : Number(x.every) || 0) / 60000));
  return used + ' · ' + (x.waiting === 1 ? t('used up: one conversation waits, and its turn comes in about {min} min', { min }) : t('used up: {n} conversations wait, on the average with a turn each about every {min} min', { n: x.waiting, min }));
}
/** The number the server USES for a Spending row — ONE source (r2): the server's own CONFIRMED `spend` (`live.spend`:
 *  the POST echo of this tab's save, REPLACED by the `spend` a settings-updated broadcast carries and cleared by a
 *  refetch — SettingsManager), else `budgetLimits` (the spend guard's own PURE reader, injected) over the values the
 *  server last confirmed — never the typed value. null for any other row. */
export function inForceOf(path, { live = null, server = () => undefined, budgetLimits = null } = {}) {
  const f = SPEND_LIVE_FIELDS[path];
  if (!f) return null;
  // B-0a33 (3): a cap left EMPTY is in force as «none» (every turn nobody typed is held) — never shown as 0, never the default
  const unset = (L) => !!(L && Array.isArray(L.unset) && L.unset.includes(f));
  if (live && live.spend && Number.isFinite(Number(live.spend[f]))) return unset(live.spend) ? IN_FORCE_UNSET : Number(live.spend[f]);
  if (typeof budgetLimits !== 'function') return null;
  const L = budgetLimits(server);
  if (unset(L)) return IN_FORCE_UNSET;
  const v = Number(L[f]);
  return Number.isFinite(v) ? v : null;
}
/** inForceOf's answer for a cap whose setting is empty (B-0a33 (3)) — saveMarkWords says it in words */
export const IN_FORCE_UNSET = 'unset';
/** The row's save mark: 'typed' «Not saved yet — press Enter or leave the field» (the field differs from the store; nothing
 *  is stored) → 'pending' / 'saving' «Saving…» (committed; the debounce, then the POST) → 'saved' «Saved» — it STAYS
 *  until the next edit | 'failed'; a Spending row adds the number in force (`inForce`, see inForceOf). '' = nothing. */
/** THE WINDOW'S FOOT (B-225b, 主开发 2026-11-20 12:54Z, pictures A4 / B1): «every change saves as you make it» is false while the
 *  settings are HELD — the foot then says nothing (the strip and the rows say the hold); otherwise its rule. PURE. */
/** B-225b (round wyzvr7567's cure 1): a Reset All a hold refused, said after its confirm — PURE (`heldWords`: the page's ONE sentence
 *  of a hold, utils.js storeHeldWords); no hold named (a read that never answered): the settings were not read yet */
export function resetRefusedWords(held, t = (s) => s, heldWords = null) {
  if (held && typeof heldWords === 'function') return t('Not reset: {why}', { why: heldWords(held) });
  return t('Not reset: the settings have not been read from VibeSpace yet — nothing was changed.');
}
export function footWords(held, t = (s) => s) { return held ? '' : t('Every change here saves as you make it — there is nothing to press at the end.'); }
export function saveMarkWords(state, t = (s) => s, { inForce = null, refused = null, held = false, away = false } = {}) {
  // the exit check (主开发 17:04Z): a value the server set aside — the reason AT THE ROW, by its code, in the page's language
  if (state === 'refused') return refused && refused.code === 'exit_url_invalid' ? t('Not saved — the exit check address must be a public https address with no user name or password in it; the stored one is kept') : t('Not saved — the server refused this value ({code}); the stored one is kept', { code: String((refused && refused.code) || '?') });
  const live = inForce === IN_FORCE_UNSET ? { value: t('none — every turn nobody typed is held until a number is set') } : inForce !== null && inForce !== undefined ? { value: inForce } : null;   // B-0a33 (3)
  if (state === 'typed') return live ? t('Not saved yet — press Enter or leave the field · in force now: {value}', live) : t('Not saved yet — press Enter or leave the field');
  if (state === 'pending' || state === 'saving') return t('Saving…');
  if (state === 'failed' && away) return t("Not saved: the drive that holds VibeSpace's data did not answer. Change it again once it does.");   // (row B-574d (c); it stands there also when the drive is back)
  if (state === 'failed') return held ? t('Not now — VibeSpace cannot read your settings right now; this change was not saved.') : t('Not saved — the server did not answer; change it again to retry');   // B-225b: refused by a HOLD
  if (state === 'saved') return live ? t('Saved · in force now: {value}', live) : t('Saved');
  return live ? t('In force now: {value}', live) : '';
}
