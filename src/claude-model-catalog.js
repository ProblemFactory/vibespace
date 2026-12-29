'use strict';
// THE INSTALLED CLAUDE CODE'S OWN MODEL CATALOG, READ AS DATA (lane cli-update-needs-nothing, 2.369.390 — the owner's founding
// requirement, 2026-03-22 item 7: an ordinary Claude Code update needs no update of this project). PURE: no I/O; the hub's
// reader (src/server/cli-model-catalog.js) hands in the bytes. Every Claude Code build carries ONE baked catalog literal
// (measured on 2.1.312 / .314 / .319 / .321: `var X={"//":"Hand-maintained baked-in model catalog …",schema_version:1,
// pricing_tiers:{…},models:[…],aliases:{…},defaults:{},best:"…",latest_per_family:{…},alias_migration:{}}`, ~20 KB) and,
// beside its other constants, `VERSION:"2.1.321",…,BUILD_TIME:"2026-11-09T15:53:28Z"`. The binary is DATA FROM OUTSIDE:
// the literal is parsed by a strict grammar (objects, arrays, strings, numbers, !0/!1, null, void 0 — anything else is
// refused by name; nothing is ever evaluated), and every field is validated by the provider record's own validators
// (src/model-providers.js) — a value out of bounds is refused by name, never clamped, and its id keeps the shipped row.
const MP = require('./model-providers.js');

// 2 (lane oat-add-door, 2.369.399): the same streamed read also reads the CLI's own subscription values (src/claude-plan-catalog.js)
// — a binary read by 1 is read once more
// 3 (lane level-signal-2b, majordomo piece 2b): the same read also says whether the build DECLARES the background level signal in
// its own record union (levelSignalAt) — a binary read by 2 is read once more
// 4 (lane bl-ci, 主开发 r15168): a build that carries NO SOURCE TEXT is a kind of its own (`no-source-text`), never «no-anchor» with the
// signal «not declared» — a binary read by 3 is read once more
const READER_VERSION = 4;
const ANCHOR = 'schema_version:1,pricing_tiers:{';
const LITERAL_MAX = 512 * 1024;
const BACK_MAX = 4096;          // how far before the anchor the literal's `{` may sit (the `"//"` comment is ~250 B)
const DEPTH_MAX = 12, ARRAY_MAX = 2000, STRING_MAX = 4096;
// THE LOOP LAW (acceptance r1, law D): one read's synchronous work is bounded whatever the file — at most START_TRIES
// candidate starts, and PARSE_BUDGET characters parsed across all of them (a crafted file with nested openings before
// the anchor held the loop 339–364 ms with 64 full tries; the real catalog parses in ~2 ms from its first start)
const START_TRIES = 8, PARSE_BUDGET = LITERAL_MAX; // one window's worth in all (the real catalog, ~22 KB, parses from its first start)
// a family / an alias / a key that is a built-in property name is refused by name (r1: `constructor`, `toString`, …)
const RESERVED = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype', '__proto__']);
const RATE_MAX = 1000;          // $ per million tokens: Opus 3 was $75 output, the preview tiers $125 — 1000 is far above any
const OUTPUT_MAX = 10000000;
const FAMILY = /^[a-z][a-z0-9]{0,23}$/;
const ALIAS = /^[a-z][a-z0-9-]{0,23}$/;
const TIER_NAME = /^[A-Za-z0-9_]{1,64}$/;
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
// The ids 2.1.321's catalog names (the newest this release read). An id OUTSIDE this list is what the maintainers want to
// hear about first (the `cli-unknown-model` event); it changes NO behaviour — every reader takes the catalog as it is.
const KNOWN_CATALOG_IDS = Object.freeze(['claude-3-5-haiku', 'claude-haiku-4-5', 'claude-haiku-5-5', 'claude-3-5-sonnet', 'claude-3-7-sonnet',
  'claude-sonnet-4-0', 'claude-sonnet-4-5', 'claude-sonnet-4-6', 'claude-sonnet-5', 'claude-sonnet-5-5', 'claude-opus-4-0', 'claude-opus-4-1',
  'claude-opus-4-5', 'claude-opus-4-6', 'claude-opus-4-7', 'claude-opus-4-8', 'claude-opus-5', 'claude-opus-5-5', 'claude-fable-5', 'claude-fable-5-1',
  'claude-fable-5-2', 'claude-mythos-5', 'claude-mythos-5-1', 'claude-mythos-5-2']);

/** THE STRICT LITERAL GRAMMAR. → { ok:true, value, end } or { ok:false, code, at } (at = offset from `start`). */
function parseLiteral(s, start) {
  let i = start, depth = 0;
  const fail = (code) => { const e = new Error(code); e.code = code; e.at = i - start; throw e; };
  const ws = () => { while (i < s.length && (s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) i++; };
  const str = () => {
    const q = s[i++]; let out = '';
    while (i < s.length && s[i] !== q) {
      if (s[i] === '\\') {
        const c = s[i + 1]; i += 2;
        if (c === 'u') { const h = s.slice(i, i + 4); if (!/^[0-9a-fA-F]{4}$/.test(h)) fail('bad-escape'); out += String.fromCharCode(parseInt(h, 16)); i += 4; }
        else if (c === 'n') out += '\n'; else if (c === 't') out += '\t'; else if (c === '"' || c === "'" || c === '\\' || c === '/') out += c;
        else fail('bad-escape');
      } else { if (s[i] === '\n') fail('newline-in-string'); out += s[i++]; }
      if (out.length > STRING_MAX) fail('string-long');
    }
    if (s[i] !== q) fail('unterminated-string');
    i++; return out;
  };
  const num = () => { const m = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i, i + 40)); if (!m) fail('bad-number'); i += m[0].length; return Number(m[0]); };
  const key = () => {
    ws();
    if (s[i] === '"') return str();
    const m = /^[A-Za-z_$][\w$]*/.exec(s.slice(i, i + 80));
    if (m) { i += m[0].length; return m[0]; }
    if (/[0-9]/.test(s[i] || '')) return String(num());
    return fail('bad-key');
  };
  const val = () => {
    ws();
    const c = s[i];
    if (c === '{') {
      if (++depth > DEPTH_MAX) fail('too-deep');
      i++; const o = Object.create(null); ws();
      if (s[i] === '}') { i++; depth--; return o; }
      for (;;) {
        const k = key(); ws();
        if (s[i] !== ':') fail('expected-colon');
        i++;
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') fail('forbidden-key');
        o[k] = val(); ws();
        if (s[i] === ',') { i++; ws(); if (s[i] === '}') { i++; break; } continue; }
        if (s[i] === '}') { i++; break; }
        fail('expected-comma');
      }
      depth--; return o;
    }
    if (c === '[') {
      if (++depth > DEPTH_MAX) fail('too-deep');
      i++; const a = []; ws();
      if (s[i] === ']') { i++; depth--; return a; }
      for (;;) {
        a.push(val()); if (a.length > ARRAY_MAX) fail('array-long'); ws();
        if (s[i] === ',') { i++; ws(); if (s[i] === ']') { i++; break; } continue; }
        if (s[i] === ']') { i++; break; }
        fail('expected-comma');
      }
      depth--; return a;
    }
    if (c === '"') return str();
    if (s.startsWith('!0', i)) { i += 2; return true; }
    if (s.startsWith('!1', i)) { i += 2; return false; }
    if (s.startsWith('void 0', i)) { i += 6; return undefined; }
    for (const [w, v] of [['null', null], ['true', true], ['false', false]]) if (s.startsWith(w, i) && !/[\w$]/.test(s[i + w.length] || '')) { i += w.length; return v; }
    if (c === '-' || (c >= '0' && c <= '9') || (c === '.' && s[i + 1] >= '0' && s[i + 1] <= '9')) return num(); // `...x` (a spread) is no number
    return fail('not-a-literal');
  };
  try {
    const value = val();
    if (i - start > LITERAL_MAX) return { ok: false, code: 'literal-long', at: i - start };
    return { ok: true, value, end: i };
  } catch (e) { return { ok: false, code: e.code || 'parse', at: Number.isFinite(e.at) ? e.at : 0 }; }
}

/** The catalog literal in a text window that holds the anchor at `anchorAt`: the `{` that opens it is the nearest `={`
 *  before the anchor; failing that, every `{` stepping back (≤ BACK_MAX) until one parses into an object holding both
 *  `models` and `pricing_tiers`. → { ok:true, raw, start, bytes } or { ok:false, code, at }. */
function catalogIn(text, anchorAt) {
  const lo = Math.max(0, anchorAt - BACK_MAX);
  const tries = [];
  const eq = text.lastIndexOf('={', anchorAt);
  if (eq >= lo) tries.push(eq + 1);
  for (let j = anchorAt; j >= lo && tries.length < START_TRIES; j--) if (text[j] === '{' && !tries.includes(j)) tries.push(j);
  let first = null; // the refusal said is the PRIMARY candidate's (the `={` one): later tries only probe a different start
  let spent = 0, parsed = 0; // the work census (law D): starts parsed and characters parsed, returned with every answer
  for (const at of tries) {
    if (spent > PARSE_BUDGET) return { ...(first || { ok: false, code: 'parse-budget', at: 0 }), spent, parsed, candidates: tries.length };
    let r = parseLiteral(text, at);
    parsed++; spent += r.ok ? r.end - at : r.at + 1;
    // small r2 (1): a parse that ran into the window's END is a literal larger than the bound — named for what it is
    if (!r.ok && at + r.at >= text.length - 1) r = { ok: false, code: 'literal-long', at: r.at };
    if (!r.ok) { if (!first) first = r; continue; }
    const v = r.value;
    if (v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.models) && v.pricing_tiers && typeof v.pricing_tiers === 'object' && r.end > anchorAt) return { ok: true, raw: v, start: at, bytes: r.end - at, spent, parsed, candidates: tries.length };
  }
  return { ...(first || { ok: false, code: 'no-literal', at: 0 }), spent, parsed, candidates: tries.length };
}


const isRate = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= RATE_MAX;
/** A catalog tier → the price row's shape ({input, output, cacheWrite5m, cacheWrite1h, cacheRead, long?}), or the refusal. */
function priceRowOf(tier) {
  if (!tier || typeof tier !== 'object') return { refused: 'price-missing' };
  const pick = (t) => ({ input: t.input, output: t.output, cacheWrite5m: t.cache_write_5m, cacheWrite1h: t.cache_write_1h, cacheRead: t.cache_read });
  const row = pick(tier);
  for (const [f, v] of Object.entries(row)) if (!isRate(v)) return { refused: 'price-range', field: f };
  if (!(row.input > 0 && row.output > 0)) return { refused: 'price-range', field: row.input > 0 ? 'output' : 'input' };
  const lp = tier.long_prompt;
  if (lp !== undefined && lp !== null) {
    const above = lp.above_prompt_tokens;
    if (!(Number.isInteger(above) && above >= 1 && above <= MP.CONTEXT_MAX)) return { refused: 'price-range', field: 'long.above' };
    const long = { above, ...pick(lp) };
    for (const f of ['input', 'output', 'cacheWrite5m', 'cacheWrite1h', 'cacheRead']) if (!isRate(long[f])) return { refused: 'price-range', field: 'long.' + f };
    row.long = long;
  }
  return { row };
}

/** THE VALIDATION: the raw literal → the ledger's view { models, aliases, latestPerFamily, best, refused[] }. */
function validateCatalog(raw) {
  const refused = [];
  const models = [];
  const ids = new Set();
  const no = (id, field, code) => { if (refused.length < 200) refused.push({ id: String(id || '').slice(0, MP.ID_MAX), field, code }); };
  const list = raw && Array.isArray(raw.models) ? raw.models : [];
  const tiers = raw && raw.pricing_tiers && typeof raw.pricing_tiers === 'object' ? raw.pricing_tiers : {};
  for (const m of list.slice(0, MP.MODELS_MAX)) {
    const id = m && typeof m.id === 'string' ? m.id : '';
    if (!id || id.length > MP.ID_MAX || !MP.ID_PATTERNS.anthropic.test(id)) { no(id, 'id', 'id-pattern'); continue; }
    if (ids.has(id)) { no(id, 'id', 'id-duplicate'); continue; }
    const family = typeof m.family === 'string' && FAMILY.test(m.family) ? m.family : null;
    if (!family) { no(id, 'family', 'family-pattern'); continue; }
    if (RESERVED.has(family)) { no(id, 'family', 'reserved-name'); continue; }
    ids.add(id);
    let label = typeof m.display_name === 'string' ? m.display_name.trim() : '';
    if (label && label.length > MP.LABEL_MAX) { no(id, 'display_name', 'label-long'); label = ''; }
    else if (label && /[\u0000-\u001f\u007f<>]/.test(label)) { no(id, 'display_name', 'label-chars'); label = ''; } // a control char or markup: refused for what it is
    const fp = m.provider_ids && typeof m.provider_ids.first_party === 'string' ? m.provider_ids.first_party : null;
    const firstParty = fp && fp.length <= MP.ID_MAX && MP.ID_PATTERNS.anthropic.test(fp) ? fp : null;
    if (fp && !firstParty) no(id, 'provider_ids.first_party', 'id-pattern');
    const ctx = m.context && typeof m.context === 'object' ? m.context : null;
    let window = null;
    if (ctx && ctx.window !== undefined) {
      if (Number.isInteger(ctx.window) && ctx.window >= 1 && ctx.window <= MP.CONTEXT_MAX) window = ctx.window; else no(id, 'context.window', 'context-range');
    }
    // a real 1M form: native, or the 1M beta (`maximum_window`); `supports_1m_suffix` alone only means the CLI accepts the spelling
    const oneM = ctx ? (ctx.native_1m === true ? 'native' : ctx.supports_1m_beta === true ? 'beta' : null) : null;
    const mo = m.max_output_tokens && typeof m.max_output_tokens === 'object' ? m.max_output_tokens : null;
    let maxOutput = null;
    if (mo && mo.default !== undefined) { if (Number.isInteger(mo.default) && mo.default >= 1 && mo.default <= OUTPUT_MAX) maxOutput = mo.default; else no(id, 'max_output_tokens.default', 'output-range'); }
    let price = null, tier = null;
    if (typeof m.pricing === 'string' && TIER_NAME.test(m.pricing)) {
      tier = m.pricing;
      const p = priceRowOf(Object.prototype.hasOwnProperty.call(tiers, tier) ? tiers[tier] : null);
      if (p.row) price = p.row; else no(id, 'price' + (p.field ? '.' + p.field : ''), p.refused);
    } else if (m.pricing !== undefined) no(id, 'pricing', 'tier-name');
    const caps = Array.isArray(m.capabilities) ? m.capabilities.filter((c) => typeof c === 'string') : [];
    models.push({
      id, family, label: label || id, firstParty, window, oneM, maxOutput, tier, price,
      defaultEffort: EFFORTS.includes(m.default_effort) ? m.default_effort : null, fast: caps.includes('fast_mode'),
      fallback: typeof m.fallback_3p === 'string' && MP.ID_PATTERNS.anthropic.test(m.fallback_3p) ? m.fallback_3p : null,
    });
  }
  if (list.length > MP.MODELS_MAX) no('', 'models', 'models-many');
  const aliases = {};
  for (const [name, a] of Object.entries(raw && raw.aliases && typeof raw.aliases === 'object' ? raw.aliases : {})) {
    const to = a && typeof a.default === 'string' ? a.default : null;
    if (!ALIAS.test(name)) { no(name, 'aliases', 'alias-name'); continue; }
    if (RESERVED.has(name)) { no(name, 'aliases', 'reserved-name'); continue; }
    if (!to || !ids.has(to)) { no(name, 'aliases.' + name, 'alias-target'); continue; }
    aliases[name] = to;
  }
  const latestPerFamily = {};
  for (const [fam, to] of Object.entries(raw && raw.latest_per_family && typeof raw.latest_per_family === 'object' ? raw.latest_per_family : {})) {
    if (RESERVED.has(fam)) { no(fam, 'latest_per_family', 'reserved-name'); continue; }
    if (FAMILY.test(fam) && typeof to === 'string' && ids.has(to)) latestPerFamily[fam] = to; else no(fam, 'latest_per_family', 'alias-target');
  }
  const best = raw && typeof raw.best === 'string' && Object.prototype.hasOwnProperty.call(aliases, raw.best) ? raw.best : null;
  return { ok: models.length > 0, models, aliases, latestPerFamily, best, refused };
}

const oneMForm = (id) => id + '[1m]';
const fmtWindow = (n) => (n >= 1000000 && n % 100000 === 0 ? `${n / 1000000}M` : n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : String(n));
const { core } = require('./model-core.js');   // THE name rule (lowercased, no `claude-`, no `[1m]`) — the lock's verdict reads it too

/** A MODEL A BUILD WITH NO SOURCE TEXT NAMES (主开发 r15168, step two). Such a build states no list, yet its strings hold every model id it can
 *  send and every name it can print. A new model is taken from them only by a JOIN that is proved: an id `claude-<family>-<n>[-<m>]`
 *  standing at least twice, of a family some list this project read names, its number ABOVE every one a list gives that family, AND the
 *  name the id spells («Opus 5.6») standing in the same bytes. (The id spells the name on 24 of 24 rows of 2.1.321's catalogue; its newest of
 *  each family is the highest number, 4 of 4. 2.1.354 gives exactly two, 2.1.335 none.) It says no window and no price — nothing does.
 *  `numberOf(id)` → {family, n, m, name} | null; `idAt(text)` → the ONE id at the text's start | null (strings stand glued together in
 *  such a file: what follows an id is any letter, never a digit, nor a dated tail). */
const NAMED_MIN = 2, NAMED_MAX = 8, ID_NEEDLE = 'claude-', ID_LOOK = 48;
const ID_HERE = /^claude-([a-z]{2,23})-(\d{1,2})(?:-(\d{1,2}))?(?!\d)(?!-\d)/;
function idAt(text) { const m = ID_HERE.exec(text); return m ? m[0] : null; }
function numberOf(id) {
  const m = ID_HERE.exec(typeof id === 'string' ? id : '');
  if (!m || m[0] !== id) return null;
  return { family: m[1], n: Number(m[2]), m: m[3] === undefined ? 0 : Number(m[3]), name: `${m[1][0].toUpperCase()}${m[1].slice(1)} ${Number(m[2])}${m[3] === undefined ? '' : '.' + Number(m[3])}` };
}
/** `counts` = {id: how often it stands}, `lists` = every id the lists read so far name → [{id, family, label, ids}] — the name still owed */
function newerIds(counts, lists) {
  const top = new Map();
  for (const id of Array.isArray(lists) ? lists : []) { const v = numberOf(id); if (!v) continue; const t = top.get(v.family); if (!t || v.n > t.n || (v.n === t.n && v.m > t.m)) top.set(v.family, v); }
  const out = [];
  for (const [id, ids] of Object.entries(counts || {})) {
    const v = numberOf(id), t = v ? top.get(v.family) : null;
    if (!t || !(ids >= NAMED_MIN) || !(v.n > t.n || (v.n === t.n && v.m > t.m))) continue;
    out.push({ id, family: v.family, label: v.name, ids });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id)).slice(0, NAMED_MAX);
}

/** WHAT THE PROGRAM ANSWERS OF ITS MODELS (主开发 r15178, step three): the `models` of its reply to `initialize`, DATA FROM OUTSIDE — each field
 *  by a strict pattern and a bound. A row whose `value` is no model word, or stands twice, is counted and never kept; a field outside its
 *  pattern is left out of its row. Everything else the reply holds (its account block first of all) stops here: only the NAMES of what was
 *  left are told. The form is a measured answer (2.1.354, one offline question: scripts/fixtures/claude-models-answer-2.1.354.json): its `value`s
 *  are the alias words, and `resolvedModel` states the model each one means — kept as `id` when it is a full Claude id, else only its name is told.
 *  → {ok: true, models: [{value, id?, name?, about?, efforts?}], refused, left, rowLeft} | {ok: false, why, left} */
const ANSWERED_MAX = 40, LEFT_MAX = 64;   // the measured reply holds 24 other names or more: 24 was the bound then
const ANSWER_READER = 2;   // (2: a row's `id`) a row kept by an older reader of the answer is asked once more (src/server/cli-self-measure.js askDue)
const ANSWERED_VALUE = /^[a-z][a-z0-9.-]{0,79}(?:\[1m\])?$/, ANSWERED_ID = /^claude-[a-z0-9][a-z0-9.-]{0,79}(?:\[1m\])?$/, KEY_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,39}$/;
const wordsIn = (x, max) => (typeof x === 'string' && x.length > 0 && x.length <= max && !/[\p{C}\p{Zl}\p{Zp}]/u.test(x) && x.trim() === x ? x : null);
function answeredModels(reply) {
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const namesOf = (keys) => [...new Set(keys)].filter((k) => KEY_NAME.test(k)).sort().slice(0, LEFT_MAX);
  if (!isObj(reply)) return { ok: false, why: 'no-reply', left: [] };
  const left = namesOf(Object.keys(reply).filter((k) => k !== 'models'));
  if (!Array.isArray(reply.models)) return { ok: false, why: 'no-models', left };
  const models = [], seen = new Set(), rowLeft = [];
  let refused = Math.max(0, reply.models.length - ANSWERED_MAX);
  for (const m of reply.models.slice(0, ANSWERED_MAX)) {
    const value = isObj(m) && typeof m.value === 'string' && ANSWERED_VALUE.test(m.value) && !RESERVED.has(m.value) && !seen.has(m.value) ? m.value : null;
    if (!value) { refused++; continue; }
    seen.add(value);
    const name = wordsIn(m.displayName, 60), about = wordsIn(m.description, 240), id = typeof m.resolvedModel === 'string' && ANSWERED_ID.test(m.resolvedModel) ? m.resolvedModel : null;
    const efforts = Array.isArray(m.supportedEffortLevels) ? EFFORTS.filter((e) => m.supportedEffortLevels.includes(e)) : [];
    models.push({ value, ...(id ? { id } : {}), ...(name ? { name } : {}), ...(about ? { about } : {}), ...(efforts.length ? { efforts } : {}) });
    rowLeft.push(...Object.keys(m).filter((k) => !['value', 'displayName', 'description', 'supportedEffortLevels', ...(id ? ['resolvedModel'] : [])].includes(k)));
  }
  return models.length ? { ok: true, models, refused, left, rowLeft: namesOf(rowLeft) } : { ok: false, why: 'no-valid-model', left };
}
/** the same rows once they were kept (the check's child sends them, its file holds them): every one judged again → the rows | null (one that is not
 *  what answeredModels writes, or none at all: nought is never a list) */
function answeredRows(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > ANSWERED_MAX) return null;
  const keys = new Set(['value', 'id', 'name', 'about', 'efforts']), seen = new Set(), out = [];
  for (const m of rows) {
    if (!m || typeof m !== 'object' || Array.isArray(m) || Object.keys(m).some((k) => !keys.has(k))) return null;
    if (typeof m.value !== 'string' || !ANSWERED_VALUE.test(m.value) || RESERVED.has(m.value) || seen.has(m.value)) return null;
    if (m.id !== undefined && !(typeof m.id === 'string' && ANSWERED_ID.test(m.id))) return null;
    if ((m.name !== undefined && !wordsIn(m.name, 60)) || (m.about !== undefined && !wordsIn(m.about, 240))) return null;
    if (m.efforts !== undefined && !(Array.isArray(m.efforts) && m.efforts.length && m.efforts.length <= EFFORTS.length && m.efforts.every((e) => EFFORTS.includes(e)))) return null;
    seen.add(m.value); out.push({ ...m });
  }
  return out;
}

/** WHAT THE BUILD IN USE STATED OF ITS MODELS, MARKED ON THE ROWS (主开发 r15580). `a` = {cli, listed, rows}: the rows its program answered, kept for
 *  these very bytes (answeredRows) | nothing. THE LIST KEEPS ITS ROWS AND ITS ORDER — every reader that walks it (the provider's rows, a key's
 *  limits, another machine's menu) reads what it read before; the dividing line is drawn where a menu is shown (src/lib/value-words.js menuGroups,
 *  by `stated.n`, the answer's own order). A row the program stated carries its words (`stated`) and the id its alias means (`resolves` — a fact to
 *  show, never what a pick saves: `id` stays the alias). A word no list has stands last, `unlisted`. The answer's `default` gets no row: the menu's
 *  first row means «no model named», and a person's own setting may stand behind that one */
function withStated(rows, a) {
  const said = (a && Array.isArray(a.rows) ? a.rows : []).filter((r) => r.value !== 'default');
  if (!said.length) return rows;
  const alone = (id) => ({ id, label: id, context: null, unlisted: true });
  const marks = new Map(said.map((r, n) => [r.value, { ...(r.id ? { resolves: r.id } : {}),
    stated: { by: 'Claude Code', cli: a.cli || null, listed: a.listed || null, n, ...(r.name ? { name: r.name } : {}), ...(r.about ? { about: r.about } : {}) } }]));
  const out = rows.map((r) => {
    const m = r && marks.get(r.id);
    if (!m) return r;
    marks.delete(r.id);
    return { ...(r.named ? alone(r.id) : r), ...m };   // stated is more than named
  });
  return [...out, ...[...marks].map(([id, m]) => ({ ...alone(id), ...m }))];
}
/** A row NO LIST has: one a build's bytes name, or one its program alone stated. It is offered, and it is no listed row of the provider's
 *  (src/model-providers.js listedRows, by the same two marks) */
const inNoList = (r) => !!(r && (r.named || r.unlisted));
/** A ROW ANOTHER MACHINE IS NOT OFFERED (no list has it, or an earlier build's kept list alone: `seed` false) whose id a list from elsewhere has too — a
 *  listing by key, a model this hub served: it remembers that row's words (`also`), and the other machine is offered the model by those (remoteRows;
 *  the page's rowsElsewhere): whose program names it here says nothing there, and that a key lists it was never that program's word (主开发 r15971).
 *  What a row remembers already stays (a listing's words before a served model's) */
const withAlso = (rows, from) => rows.map((r) => { const m = r && !r.also && (inNoList(r) || r.seed === false) ? from.find((x) => x.id === r.id) : null; return m ? { ...r, also: { label: m.label || m.id } } : r; });
/** the rows with what a listing by key added (src/server/cli-env.js fetchModels): the key's own row for an id a list has too, a shipped one still
 *  marked as shipped (`seed`: another machine keeps it) — but a row the program stated keeps its words, and a row NO LIST has stands, as it does over
 *  every change of the view (rejoined): each id once */
function withKeyRows(rows, models) {
  const stand = rows.filter((k) => k.stated || inNoList(k) || !models.some((m) => m.id === k.id)), ids = new Set(stand.map((k) => k.id));
  const seedOf = (id) => { const k = rows.find((r) => r.id === id); return k && k.seed ? { seed: k.seed } : {}; };
  return [...withAlso(stand, models), ...models.filter((m) => !ids.has(m.id)).map((m) => ({ ...m, ...seedOf(m.id) }))];
}
/** A MODEL's NAME OUT OF ITS ID, for one that no list here states: two numbers side by side are a version (主开发 r19223), as the page's own faces have it (src/lib/strip-faces.js modelTokenFace; test-strip-table ⑥ holds the two equal):
 *  claude-opus-5-6 → «Opus 5.6» */
const bareId = (id) => String(id).replace(/^claude-/, '').replace(/-\d{8}$/, ''), inWords = (s) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const nameOfId = (id) => inWords(bareId(id).replace(/(?<!\d-)\b(\d{1,2})-(\d{1,2})\b(?!-\d)/g, '$1.$2'));
/** …and of one in the list of served models: what an earlier hub made of the id, a blank for every hyphen, is said anew; any other name stands as it was written */
const servedName = (id, label) => (!label ? id : label === inWords(bareId(id)) ? nameOfId(id) : label);
/** the rows with the models this hub SERVED (src/usage-routes.js ingestPassiveModels, every pass of its clock): one no row has stands after the rest;
 *  one that has a row here which another machine is not offered is remembered on it, like a listing's (nothing new: the very list that stood) */
function withServed(rows, served) {
  const ids = new Set(rows.map((r) => r && r.id)), told = withAlso(rows, served), more = served.filter((r) => !ids.has(r.id));
  return more.length || told.some((r, i) => r !== rows[i]) ? [...told, ...more] : rows;
}
/** the list again after a view changed: `base` = the rows it gives now, `prev` = the list that stood, `was` = the ids its base had, `behind` = the rows
 *  from elsewhere (that listing, the models this hub served) that wait behind a base row of the same id. A catalog read never drops a row from
 *  elsewhere: one whose id the base has too waits — the base's row says whose word it is, and a typed window word is not lost to it — and
 *  stands again once the base has it no more; what a row of the list that stood remembered (`also`) waits the same way. → {rows, behind} */
const behindOf = (base, from) => from.filter((r) => base.some((b) => b.id === r.id));
function rejoined(base, { prev = [], was = new Set(), behind = [] } = {}) {
  const stood = (Array.isArray(prev) ? prev : []).filter(Boolean);
  const told = stood.filter((r) => r.also && was.has(r.id) && !behind.some((b) => b.id === r.id)).map((r) => ({ id: r.id, label: r.also.label }));
  const from = [...stood.filter((r) => !was.has(r.id)), ...behind, ...told];
  return { rows: [...withAlso(base, from), ...from.filter((r) => !base.some((b) => b.id === r.id))], behind: behindOf(base, from) };
}
/** the list without the answer: no mark of it, and nothing only the program stated (another machine's menu: this hub's program said nothing of that
 *  one's) */
function asListed(rows) {
  return (Array.isArray(rows) ? rows : []).filter((r) => r && !r.unlisted).map((r) => { if (!r.stated) return r; const { resolves, stated, ...own } = r; return own; });
}

/** THE PICKER's rows for the installed CLI (ruling R4/R5): the seed aliases (and the catalog's own alias names), each labelled
 *  by what it means ON THIS CLI («fable · Fable 5.2 · 1M»); then per family the catalog's latest id + every id the shipped
 *  list names, each with its [1m] form when the CLI says it has one; rows carry the catalog's window as `context`. Any other
 *  catalog id stays reachable by typing it (the harness-listed provider is open). `view` null ⇒ the shipped rows as they are.
 *  `view.kept` (主开发 r15168) = the newest list an EARLIER build stated, standing because the build in use cannot be read: a full id keeps
 *  what that list said of it, an ALIAS stands by its name alone — which model it means, and its window, is the build in use's to say.
 *  `view.named` = what that build NAMES beyond every list (newerIds): a full id, its name, whose word it is — no window, no price (`asked`: only an earlier
 *  build's program said it, when this hub asked).
 *  `view.stated` = what that build's program ANSWERED of its models: marked on the rows (withStated). */
const menuRows = (view, seedAliases, seedKnown) => withStated(listRows(view, seedAliases, seedKnown), view && view.stated);
function listRows(view, seedAliases, seedKnown) {
  const seedA = Array.isArray(seedAliases) ? seedAliases : [], seedK = Array.isArray(seedKnown) ? seedKnown : [];
  const named = (view && Array.isArray(view.named) ? view.named : []).filter((r) => ![...seedA, ...seedK].some((k) => k && k.id === r.id)).map((r) => ({ id: r.id, label: r.label, context: null, named: { by: 'Claude Code', cli: r.by || view.namedBy || null, ...(r.asked ? { asked: true } : {}) } }));
  if (!view || !Array.isArray(view.models) || !view.models.length) return [...seedA, ...named, ...seedK];
  const byId = new Map(view.models.map((m) => [m.id, m]));
  const byCore = new Map();
  for (const m of view.models) { byCore.set(core(m.id), m); if (m.firstParty) byCore.set(core(m.firstParty), m); }
  const sizeOf = (m, oneM) => (oneM ? 1000000 : m.window);
  const aliasRow = (name) => {
    if (view.kept) return { id: name, label: `${name} (latest)`, context: null };
    const bare = name.replace(/\[1m\]$/i, ''), oneM = bare !== name;
    const to = view.aliases && view.aliases[bare] ? byId.get(view.aliases[bare]) : null;
    if (!to) return null;
    const n = sizeOf(to, oneM);
    return { id: name, label: `${name} · ${to.label}${n ? ' · ' + fmtWindow(n) : ''}`, context: n || null, resolves: to.id };
  };
  const rows = [], seen = new Set();
  const push = (r) => { if (r && !seen.has(r.id)) { seen.add(r.id); rows.push(r); } };
  for (const a of seedA) push(a && a.id ? (aliasRow(a.id) || a) : a);
  for (const name of Object.keys(view.aliases || {})) {
    push(aliasRow(name));
    const to = byId.get(view.aliases[name]);
    if (to && to.oneM) push(aliasRow(name + '[1m]'));
  }
  const after = rows.length;   // the named ones stand here, once the list's own rows are known: a word this list has is the list's
  const full = (m, id) => {
    push({ id, label: m.label, context: m.window || null });
    if (m.oneM && !/\[1m\]$/i.test(id)) push({ id: oneMForm(id), label: `${m.label} [1m]`, context: 1000000 });
  };
  for (const k of seedK) {
    const m = k && k.id ? byCore.get(core(k.id)) : null;
    if (!m) { push(k); continue; }
    if (/\[1m\]$/i.test(k.id)) push({ id: k.id, label: `${m.label} [1m]`, context: 1000000 });
    else full(m, k.id);
  }
  for (const fam of Object.keys(view.latestPerFamily || {})) { const m = byId.get(view.latestPerFamily[fam]); if (m) full(m, m.id); }
  rows.splice(after, 0, ...named.filter((r) => !seen.has(r.id)));
  const seedIds = new Set([...seedA, ...seedK].map((r) => r && r.id));
  // `seed`: a row the shipped lists name (remoteRows keeps only those). Of a KEPT list 'kept', and false on a row that list alone knows — a named one says so itself
  return rows.map((r) => (r && seedIds.has(r.id) ? { ...r, seed: view.kept ? 'kept' : true } : r && view.kept && !r.named ? { ...r, seed: false } : r));
}

/** The catalog's family PER MODEL (acceptance r2, law C final): an exact map, the id's core (no `claude-`, no `[1m]`) and its
 *  first-party (dated) id's core → the family. model-family reads it by id, never as a word; its quota LANE is decided per
 *  account's reading (a reading that carries a bucket of the family's whole name) — src/model-family.js. */
function familiesOf(view) {
  const map = {};
  for (const m of (view && Array.isArray(view.models) ? view.models : [])) { map[core(m.id)] = m.family; if (m.firstParty) map[core(m.firstParty)] = m.family; }
  return map;
}
/** small r2 (6): EVERY door that lists models for ANOTHER machine (the New Session menu, a running conversation's menu)
 *  answers through ONE parameter: the rows the shipped lists name, aliases plain (label = the alias), no size claimed —
 *  nothing this hub's catalog alone knows, nor a model only THIS hub's build names (`named`, round 422: with no list ever read no row
 *  is marked `seed`). Where the build in use states no list, a row from elsewhere (a listing by key, a model this hub served) is offered there, as it
 *  was while no earlier list was kept in its place (主开发 r15971: such a row bears no `seed` of its own; a listing's row for a shipped id keeps that id's). Reading that machine's own catalog is a later lane. */
function remoteRows(all) {
  const rows = (Array.isArray(all) ? all : []).map((r) => (r && r.also ? { id: r.id, label: r.also.label } : r));
  const list = asListed(rows).filter((r) => !r.named);
  const anySeed = list.some((r) => r.seed), kept = list.some((r) => r.seed === 'kept');
  return list.filter((r) => r.id === '' || r.seed || !anySeed || (kept && r.seed === undefined)).map((r) => (r.id === '' ? { id: '', label: r.label } : /^claude-/.test(r.id) ? { id: r.id, label: r.label } : { id: r.id, label: r.id }));
}

/** THE ALIAS GUARD (census rows M10/M11): the lock's modelsMatch and the chip's sameModel hold an alias family-wide by its WORD
 *  (`fable` ~ `claude-fable-5-2`). True for every alias of 2.1.312–.321; → the aliases whose target does NOT start with the
 *  alias word (a catalog that breaks the rule — the hub says it once in Diagnostics). */
function aliasGuard(view) {
  const out = [];
  for (const [name, to] of Object.entries((view && view.aliases) || {})) if (!core(to).startsWith(name)) out.push({ alias: name, to });
  return out;
}

/** The price layer for the price table (src/catalog-pricing.js merges it): the union of every catalog read, the newest build
 *  winning per id. Keys = the id without `claude-` (the longest-substring rule of usage-history _tier). Install an OLDER
 *  claude and the model LIST is the installed one's, while a price a newer build knew stays (it is the newest statement). */
function priceLayerOf(entries) {
  const rows = {};
  const sorted = (Array.isArray(entries) ? entries : []).filter((e) => e && e.state === 'read' && Array.isArray(e.models)).sort((a, b) => String(a.builtAt || '').localeCompare(String(b.builtAt || '')));
  for (const e of sorted) for (const m of e.models) {
    if (!m.price) continue;
    rows[core(m.id)] = { id: m.id, firstParty: m.firstParty || null, label: m.label, row: m.price, cli: e.cli || null, builtAt: e.builtAt || null };
  }
  return Object.keys(rows).length ? { rows } : null;
}

// THE BACKGROUND LEVEL SIGNAL and the build's identity live in src/claude-level-signal.js (B-24e2: the device agent bundles that
// PURE module alone, not the whole catalog); re-exported here unchanged
const { LEVEL_SIGNAL, LEVEL_NEEDLE, levelSignalAt, identityIn, createVersionLines } = require('./claude-level-signal.js');

module.exports = {
  READER_VERSION, ANCHOR, LEVEL_SIGNAL, LEVEL_NEEDLE, levelSignalAt, LITERAL_MAX, RATE_MAX, KNOWN_CATALOG_IDS, START_TRIES, PARSE_BUDGET,
  NAMED_MIN, NAMED_MAX, ID_NEEDLE, ID_LOOK, idAt, numberOf, newerIds, ANSWERED_MAX, LEFT_MAX, ANSWER_READER, answeredModels, answeredRows,
  parseLiteral, catalogIn, identityIn, createVersionLines, priceRowOf, validateCatalog, menuRows, withKeyRows, nameOfId, servedName, withServed, behindOf, rejoined, asListed, familiesOf, remoteRows, aliasGuard, priceLayerOf, fmtWindow, core,
};
