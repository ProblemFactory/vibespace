// CLAUDE CLI DUMP — the binary oracle's two extractors (moved here verbatim from test-record-shape.mjs,
// lane cli-2-1-288-records, B-e05e) and the dump that pins one CLI build as a TRACKED fixture.
//   node scripts/claude-cli-dump.mjs <claude binary>   → JSON on stdout (scripts/fixtures/claude-cli/<version>.json)
//   node scripts/claude-cli-dump.mjs --auto [--bin <claude>] [--data <dir>] [--force]   → the DRAFT of an unregistered build:
//     <data>/claude-cli-dumps/<version>.json (the same dump + `draft`: its diff against the newest pinned dump) and ONE JSON line
//     on stdout. The installed claude is NEVER executed — the version is the versions-dir name or the bundle's own stamp (lane
//     cli-2-1-308-records: the treadmill — the box that saw a new build takes its dump, the registration lane starts from it).
// METHOD (the same read §4 makes on the installed binary): `strings -n 8 <binary>` (latin1), then
// extractZodUnion (the SDK record union: shape → depth-1 keys, helper names read off the anchor) and
// extractPermissionSentences (the §4d tool_result census). The dump adds `zod` — the raw object literal of
// every subtype NEW against the previous dump (the evidence each declaration in src/record-shape.js cites) —
// and, since 2.1.307, `nested`: the depth-1 keys of each NESTED object src/record-shape.js judges one level
// down (NESTED_FIELDS; the flat union never saw them); and, since 2.1.335, `transcript`: the kinds a transcript row can have, off the
// program's own closed tables (row B-6455; the zod union is the stream's, a transcript's own rows stand in no schema).
// PURE functions + one CLI entry; the test imports the functions, never runs the entry.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

// ── THE EXTRACTOR (§4a, §4) ──
// The SDK record union in the installed binary is a run of zod object literals
// `<obj>({type:<lit>("…")[,subtype:<lit>("…")]…})`. The minifier RENAMES the helpers between builds —
// 2.1.274 … 2.1.280 spelled them `u(` / `R(`, 2.1.281 spells the object helper `d(` (2026-09-23: the
// literal extractor found `union 0 shapes` and five §4 legs went red the moment the CLI auto-updated).
// So the helper names are never written here: they are READ off an ANCHOR — the system/compact_boundary
// object (else init / task_started), which exists only in that union — and every object literal spelled
// with the anchor's pair is walked (string literals skipped, the depth-1 keys collected). The guard in
// front of the helper keeps a method call that merely ENDS in the helper's letter out: 2.1.281's MCP
// content blocks carry `QVt.extend({type:R("resource_link")})`, which a bare `d(` matched. No anchor ⇒
// an ERROR NAMING THE ANCHOR, never a silent 0 / 0 / 0.
const UNION_ANCHORS = ['compact_boundary', 'init', 'task_started'];
const HELPER = '[A-Za-z_$][A-Za-z0-9_$]*(?:\\.[A-Za-z_$][A-Za-z0-9_$]*)*';
const NOT_AFTER_IDENT = '(?<![A-Za-z0-9_$.])';
const reEsc = (s) => s.replace(/[$.]/g, '\\$&');
// How far one object literal may run before the walk gives up. 2.1.319's result/success is 58 668 characters: the old 40 000 dropped the
// whole shape with no word, and the dump diff read «result/success gone» (lane cli-2-1-319-records). A literal still open at this bound
// is NAMED in `unclosed` (the dump carries it, §4e reads it red), never silently absent.
export const UNION_LITERAL_BOUND = 400000;
export function extractZodUnion(text) {
  const pairs = new Map();
  for (const a of UNION_ANCHORS) {
    const re = new RegExp(NOT_AFTER_IDENT + '(' + HELPER + ')\\(\\{type:(' + HELPER + ')\\("system"\\),subtype:\\2\\("' + a + '"\\)', 'g');
    let m;
    while ((m = re.exec(text))) { const k = m[1] + ' ' + m[2]; if (!pairs.has(k)) pairs.set(k, { obj: m[1], lit: m[2], anchor: 'system/' + a }); }
  }
  if (!pairs.size) return { union: {}, helpers: [], error: 'NO ANCHOR: none of ' + UNION_ANCHORS.map((a) => '<obj>({type:<lit>("system"),subtype:<lit>("' + a + '")').join(' · ') + ' is in the bundle — the union\'s spelling changed again: read the binary around "compact_boundary" and teach extractZodUnion the new form' };
  const walkTo = (i) => { let depth = 0; for (let j = i; j < text.length && j < i + UNION_LITERAL_BOUND; j++) { const c = text[j]; if (c === '"' || c === "'" || c === '`') { const q = c; j++; while (j < text.length && text[j] !== q) { if (text[j] === '\\') j++; j++; } continue; } if (c === '(' || c === '{' || c === '[') depth++; else if (c === ')' || c === '}' || c === ']') { depth--; if (depth === 0) return j; } } return -1; };
  const union = {}, unclosed = [];
  for (const { obj, lit } of pairs.values()) {
    const re = new RegExp(NOT_AFTER_IDENT + reEsc(obj) + '\\(\\{type:' + reEsc(lit) + '\\("([a-z_]+)"\\)(?:,subtype:' + reEsc(lit) + '\\("([a-z_]+)"\\))?', 'g');
    let m;
    while ((m = re.exec(text))) {
      const key = m[1] + (m[2] ? '/' + m[2] : '');
      if (union[key]) continue;
      const i = m.index + m[0].indexOf('{'); const j = walkTo(i); if (j < 0) { if (!unclosed.includes(key)) unclosed.push(key); continue; }
      const body = text.slice(i, j + 1);
      let d = 0, cur = ''; const fields = [];
      for (let k = 0; k < body.length; k++) {
        const c = body[k];
        if (c === '"' || c === "'" || c === '`') { const q = c; k++; while (k < body.length && body[k] !== q) { if (body[k] === '\\') k++; k++; } cur = ''; continue; }
        if (c === '(' || c === '{' || c === '[') d++; else if (c === ')' || c === '}' || c === ']') d--;
        if (d === 1) { if (/[A-Za-z0-9_$]/.test(c)) cur += c; else { if (c === ':' && cur) fields.push(cur); cur = ''; } } else cur = '';
      }
      union[key] = fields.filter((f) => f !== 'type' && f !== 'subtype');
    }
  }
  // a key another literal did read is no miss (the same name, spelled twice in the bundle)
  const missed = unclosed.filter((k) => !union[k]);
  return { union, helpers: [...pairs.values()], error: null, ...(missed.length ? { unclosed: missed } : {}) };
}

/** §4d (lane S1 verify r5): the binary's OWN census of the tool_result texts it writes for a permission
 *  outcome. Anchor = the constant holding the interrupt marker; from it the two lists the binary keeps —
 *  `function X(){return[…,N,…]}` (the 2.1.281 `Gd()`, matched by startsWith in `Hd()`) and
 *  `Y=new Set([…,N,…])` (the exact is_error set, with `a+b` suffix forms) — name every constant; each
 *  is resolved to its string on a strings-dump DECLARATION that declares at least ONE OTHER member (a chunk
 *  declares them together; a reused minified name elsewhere in the bundle is not that). A declaration is
 *  the definition's line — through the line its closing backtick is on when a template literal is still
 *  open at the line's end. Template literals' VALUES end at the dump's line (a feedback tail after "the
 *  user said:" begins on the next line) — the rows are prefixes, as the binary's own matcher is; a `${M}`
 *  naming another member is expanded to M's sentence (2.1.314's correction). Never throws; every failure
 *  names its anchor. */
export function extractPermissionSentences(text) {
  const anchor = /(?<![\w$])([\w$]+)="\[Request interrupted by user for tool use\]"/.exec(text);
  if (!anchor) return { error: 'NO ANCHOR: "[Request interrupted by user for tool use]" is not a named constant in the bundle — the interrupt marker moved or was reworded: read the binary around "Tool call did not complete" and teach extractPermissionSentences the new form' };
  const N = anchor[1], esc = N.replace(/\$/g, '\\$');
  const gd = new RegExp('function ([\\w$]+)\\(\\)\\{return\\[((?:[\\w$]+,)*' + esc + '(?:,[\\w$]+)*)\\]\\}').exec(text);
  if (!gd) return { error: 'NO LIST: no `function X(){return[…,' + N + ',…]}` (the tool_result census the 2.1.281 bundle calls Gd) — the list moved: read the binary around "' + N + '" and teach extractPermissionSentences the new form' };
  // several chunks keep a Set naming the marker (2.1.281: If = [Jw,Ud], Fbe = [Jw,Ud,pb,ww,WO], IS = the 15-member exact
  // is_error set) — the census is the LARGEST, the one that lists every constant with its suffix forms
  const setRe = new RegExp('(?<![\\w$])([\\w$]+)=new Set\\(\\[((?:[\\w$+]+,)*' + esc + '(?:,[\\w$+]+)*)\\]\\)', 'g');
  let is = null; for (let m; (m = setRe.exec(text));) if (!is || m[2].split(',').length > is[2].split(',').length) is = m;
  if (!is) return { error: 'NO SET: no `Y=new Set([…,' + N + ',…])` (the exact is_error set the 2.1.281 bundle calls IS) — read the binary around "' + N + '"' };
  const from = new Map(); const suffixes = new Set();
  for (const tok of gd[2].split(',')) from.set(tok, 'Gd');
  // a head counts ONCE per list: 2.1.314's m9t sits in the set bare AND with its suffix (`m9t,m9t+SBe`) and on no `Jm()` — it is 'IS',
  // never 'both' (lane cli-2-1-314-records)
  const inSet = new Set();
  for (const tok of is[2].split(',')) { const [head, ...rest] = tok.split('+'); if (!inSet.has(head)) { inSet.add(head); from.set(head, from.has(head) ? 'both' : 'IS'); } for (const p of rest) suffixes.add(p); }
  const names = [...from.keys()];
  const defRe = (name, flags) => new RegExp('(?<![\\w$])' + name.replace(/\$/g, '\\$') + '=(?:"((?:[^"\\\\]|\\\\.)*)"|`([^`\\n]*))', flags);
  const defsOf = (name) => { const out = []; const re = defRe(name, 'g'); let m; while ((m = re.exec(text))) out.push({ at: m.index, value: m[1] !== undefined ? m[1] : m[2], tpl: m[1] === undefined }); return out; };
  const lineOf = (at) => { const a = text.lastIndexOf('\n', at) + 1; const b = text.indexOf('\n', at); return [a, b < 0 ? text.length : b]; };
  // 2.1.306: the feedback sentence (`D0=`…the user said:`) OPENS its line — the members before it moved to another chunk — and
  // its template's own newline ends the line; its closing backtick and the next member (`n2=`) begin the next one. The census
  // chunk still declares them together, so a template still open at the line's end is judged on its whole declaration,
  // through the line its closing backtick is on (≤ 4 KB on) — on the line alone it declared no other member and went
  // unresolved, its table row a GHOST (lane cli-2-1-306-records)
  const declOf = (at) => { const [a, b] = lineOf(at); if (!/^[\w$]+=`[^`]*$/.test(text.slice(at, b))) return text.slice(a, b); const close = text.indexOf('`', b); return close < 0 || close - b > 4096 ? text.slice(a, b) : text.slice(a, lineOf(close)[1]); };
  const declaresAnother = (name, at) => { const line = declOf(at); return names.some((o) => o !== name && defRe(o, '').test(line)); };
  const sentences = [], unresolved = [];
  for (const name of names) {
    // 2.1.288: the anchor's own name is REUSED on a 150 KB line that also declares one other member (`Eu="net.host.connection.subtype"`
    // beside `PE=…`) — so among several candidates the one whose line declares the MOST members wins (the census chunk declares
    // them together: 9 there); a tie stays unresolved, named (lane cli-2-1-288-records)
    const cands = defsOf(name).filter((d) => d.value.length >= 20 && declaresAnother(name, d.at));
    const members = (d) => { const line = declOf(d.at); return names.filter((o) => o !== name && defRe(o, '').test(line)).length; };
    const ranked = cands.length > 1 ? cands.map((d) => ({ d, n: members(d) })).sort((x, y) => y.n - x.n) : null;
    const pick = cands.length === 1 ? cands[0] : (ranked && ranked[0].n > ranked[1].n ? ranked[0].d : null);
    if (pick) sentences.push({ name, from: from.get(name), text: pick.value.replace(/\\"/g, '"'), at: pick.at, tpl: pick.tpl });
    else unresolved.push(name + ' (' + cands.length + ' candidate definitions on a line declaring another member)');
  }
  // 2.1.314: a member BUILDS ON another — `m9t=\`${Nh} Correction to the text above: …\`` (a RUNNING call cut off by a stream-json
  // Stop, written where 2.1.312 wrote Nh alone). A template's value is read RAW, so an interpolation naming another census member is
  // EXPANDED to that member's sentence: the row's text is the text the tool_result carries, the one the table's prefix lookup reads.
  // An interpolation of anything else (a variable, an expression, a member that itself interpolates) is UNRESOLVED, named
  // (lane cli-2-1-314-records)
  const interpolates = (x) => x.tpl && x.text.includes('${');
  const plain = new Map(sentences.filter((x) => !interpolates(x)).map((x) => [x.name, x.text]));
  for (let i = sentences.length - 1; i >= 0; i--) {
    const x = sentences[i];
    if (!interpolates(x)) continue;
    const refs = [...x.text.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]);
    const bad = refs.filter((r) => !plain.has(r));
    if (!refs.length || bad.length) { sentences.splice(i, 1); unresolved.push(x.name + ' (interpolates ' + (bad.join(', ') || 'an open ${') + ' — not a census sentence)'); continue; }
    x.text = x.text.replace(/\$\{([^}]*)\}/g, (_, r) => plain.get(r));
  }
  return { anchor: N, list: gd[1], set: is[1], sentences, unresolved, suffixes: [...suffixes] };
}
/** PURE: the binary's sentences vs the table — {unclassified: sentences the table lacks, ghosts: rows the binary lacks}. A sentence that
 *  EXTENDS a row (2.1.314's m9t = ww + a correction) is named by that row and its tail: `m9t = ww + " Correction to the text above…"`. */
export function outcomeCensus(sentences, rows, literalText = '') {
  const texts = new Set(sentences.map((x) => x.text));
  const nameOf = (x) => { const base = rows.filter((r) => r.text.length < x.text.length && x.text.startsWith(r.text)).sort((a, b) => b.text.length - a.text.length)[0]; return x.name + ' = ' + (base ? base.id + ' + ' + JSON.stringify(x.text.slice(base.text.length, base.text.length + 90)) : JSON.stringify(x.text.slice(0, 90))); };
  const unclassified = sentences.filter((x) => !rows.some((r) => r.text === x.text)).map(nameOf);
  const ghosts = rows.filter((r) => (r.binary === 'literal' ? !literalText.includes(r.text) : !texts.has(r.text))).map((r) => r.id + ' (' + r.binary + ')');
  return { unclassified, ghosts };
}

/** The raw zod object literal of one union key (`system/ui_toast`, `tombstone`) — bounded, the evidence. */
export function zodLiteralOf(text, helpers, key) {
  const [type, subtype] = key.split('/');
  for (const { obj, lit } of helpers) {
    const needle = obj + '({type:' + lit + '("' + type + '")' + (subtype ? ',subtype:' + lit + '("' + subtype + '")' : '');
    const i = text.indexOf(needle);
    if (i < 0) continue;
    let depth = 0;
    for (let j = i + obj.length; j < text.length && j < i + 8000; j++) {
      const c = text[j];
      if (c === '"' || c === "'" || c === '`') { const q = c; j++; while (j < text.length && text[j] !== q) { if (text[j] === '\\') j++; j++; } continue; }
      if (c === '(' || c === '{' || c === '[') depth++; else if (c === ')' || c === '}' || c === ']') { depth--; if (depth === 0) return text.slice(i, j + 1); }
    }
  }
  return null;
}

// ── THE NESTED OBJECTS (lane cli-2-1-307-records) ──
// src/record-shape.js judges six objects one level down (SHAPES[…].nested: rate_limit_event.rate_limit_info, …), but the
// union above is depth-1 — so a field a build added INSIDE one never reached the oracle: 2.1.296's
// rate_limit_info.overageEnabled drew a live red card on every rate-limited conversation and no leg named it. The dump
// records each object's depth-1 keys: its value is an inline object (`u({…})`) or a lazy schema named on the shape
// (`rate_limit_info:A2r()` → `A2r=p(()=>u({…}))`), resolved by name. Every miss is NAMED, never a silent [].
export const NESTED_FIELDS = Object.freeze([['rate_limit_event', 'rate_limit_info'], ['system/compact_boundary', 'compact_metadata'], ['system/task_notification', 'usage'], ['system/task_progress', 'usage'], ['system/api_error', 'error'], ['system/session_metadata', 'metadata'], ['tool_progress', 'subagent_retry']]);
// …and the one nested spec NOT read off the binary, with why: its value is a UNION, not an object
export const NESTED_UNIONS = Object.freeze({ 'control_request.request': 'a union of every control-protocol request subtype, both directions (initialize, interrupt, set_model … beside the five a host receives); its spec is hand-merged over the five CLI → host subtypes (can_use_tool, request_user_dialog, elicitation, hook_callback, mcp_message), so the whole union would name fields that never reach VibeSpace' });
const skipQuoted = (s, k) => { const q = s[k]; k++; while (k < s.length && s[k] !== q) { if (s[k] === '\\') k++; k++; } return k; };
/** PURE: the depth-1 [{key, value}] of the object literal opening at s[i] === '{' (string literals skipped), null if unclosed. */
export function objectMembers(s, i) {
  const out = []; let d = 0, cur = '', key = null, vs = -1;
  for (let k = i; k < s.length && k < i + 60000; k++) {
    const c = s[k];
    if (c === '"' || c === "'" || c === '`') { k = skipQuoted(s, k); if (key === null) cur = ''; continue; }
    if (c === '(' || c === '{' || c === '[') { d++; if (key === null) cur = ''; continue; }
    if (c === ')' || c === '}' || c === ']') { d--; if (d === 0) { if (key !== null) out.push({ key, value: s.slice(vs, k) }); return out; } continue; }
    if (d !== 1) continue;
    if (key === null) { if (/[A-Za-z0-9_$]/.test(c)) cur += c; else if (c === ':' && cur) { key = cur; vs = k + 1; cur = ''; } else cur = ''; } else if (c === ',') { out.push({ key, value: s.slice(vs, k) }); key = null; cur = ''; }
  }
  return null;
}
/** {'<shape>.<field>': [keys] | {error}} for NESTED_FIELDS — read off each shape's zod literal (zodLiteralOf). */
export function nestedOf(text, helpers) {
  const out = {};
  for (const [key, field] of NESTED_FIELDS) {
    const at = key + '.' + field, lit = zodLiteralOf(text, helpers, key);
    const f = lit && (objectMembers(lit, lit.indexOf('{')) || []).find((m) => m.key === field);
    if (!f) { out[at] = { error: lit ? 'no field ' + field + ' on the literal' : 'no literal for ' + key }; continue; }
    const v = f.value.trim(), named = /^([A-Za-z_$][\w$]*)\(\)/.exec(v), brace = v.indexOf('{');
    let body = null, i = -1;
    if (named && (brace < 0 || brace > named[0].length)) {
      const decl = new RegExp('(?<![\\w$.])' + named[1].replace(/\$/g, '\\$') + '=[A-Za-z_$][\\w$]*\\(\\(\\)=>').exec(text);
      if (decl) { body = text; i = text.indexOf('{', decl.index); }
      else { out[at] = { error: 'unresolved schema ' + named[1] }; continue; }
    } else if (brace >= 0) { body = v; i = brace; }
    const ms = body ? objectMembers(body, i) : null;
    out[at] = ms ? ms.map((m) => m.key) : { error: 'not an object literal: ' + v.slice(0, 60) };
  }
  return out;
}

/** The dump of one binary: {version, method, helpers, union, sentences, nested, zod:{key: literal}} (zod only for `newKeys`).
 *  `opts.text` (its strings, already read) spares the second read; `opts.version` names the build. B-5e52 (lane bl-tests-e): the
 *  binary is READ, never run — the build is `opts.version`, else versionOfBinary (the versions-dir name, else the bundle's own
 *  VERSION stamp); a binary that says neither is refused by name (a 0644 copy of the binary dumps the same). */
export function dumpBinary(bin, newKeys = [], opts = {}) {
  const text = opts.text || stringsOf(bin);
  const version = opts.version || versionOfBinary(bin, text);
  if (!version) throw new Error(`${bin} names no build (neither a versions-dir name nor one most frequent VERSION:"x.y.z" stamp) — copy it as …/versions/<x.y.z> (0644 is enough: it is only read), or pass opts.version`);
  const { union, helpers, error, unclosed } = extractZodUnion(text);
  if (error) throw new Error(error);
  const cen = extractPermissionSentences(text);
  const zod = {};
  for (const k of newKeys) zod[k] = zodLiteralOf(text, helpers, k);
  return {
    version,
    method: 'strings -n 8 <binary> (latin1) → extractZodUnion + extractPermissionSentences + nestedOf + extractTranscriptKinds (scripts/claude-cli-dump.mjs)',
    helpers: helpers.map((h) => h.obj + '/' + h.lit + ' @' + h.anchor),
    union: Object.fromEntries(Object.keys(union).sort().map((k) => [k, union[k]])),
    sentences: cen.error ? { error: cen.error } : { anchor: cen.anchor, list: cen.list, set: cen.set, suffixes: cen.suffixes, unresolved: cen.unresolved, rows: cen.sentences.map((x) => ({ name: x.name, from: x.from, text: x.text })) },
    nested: nestedOf(text, helpers),
    transcript: extractTranscriptKinds(text),
    ...(unclosed ? { unclosed } : {}),
    zod,
  };
}

/** PURE (row B-6455): THE KINDS A TRANSCRIPT ROW CAN HAVE, off the program's OWN CLOSED TABLES. The program keeps, for each question it asks
 *  of a row (how is it queued, how is it carried over a cut head), one object literal with one word for EVERY kind:
 *  `{user:"message",…,"last-prompt":"one",…}`. A table is a flat literal that holds "last-prompt" and at least 20 entries, each `kind:"word"`
 *  and nothing else. `kinds` = every kind of any table, `uneven` = those that do not stand in all of them, `tables` = how many there are.
 *  `beside` = the kinds the program asks for by name right before it looks into a table (`switch(e.type==="host-row"?"…":T[e.type])`).
 *  No table ⇒ an ERROR that says so, never an empty list. */
const TABLE_ENTRY = /^(?:"([a-z][a-z-]*)"|([a-z]+)):"[a-z-]+"$/, TABLE_BOUND = 8000, BEFORE_BOUND = 600;
export function extractTranscriptKinds(text) {
  const tables = new Map(), beside = new Set(), mark = '"last-prompt":"';
  for (let i = text.indexOf(mark); i >= 0; i = text.indexOf(mark, i + 1)) {
    const from = text.lastIndexOf('{', i), to = text.indexOf('}', i);
    if (from < 0 || to < 0 || to - from > TABLE_BOUND) continue;
    const entries = text.slice(from + 1, to).split(',').map((x) => TABLE_ENTRY.exec(x));
    if (entries.length < 20 || entries.some((m) => !m)) continue;
    const name = /([A-Za-z_$][\w$]*)=$/.exec(text.slice(Math.max(0, from - 80), from));
    tables.set((name ? name[1] : '') + '@' + from, { name: name && name[1], kinds: new Set(entries.map((m) => m[1] || m[2])) });
  }
  const all = [...tables.values()];
  if (!all.length) return { error: 'NO TABLE: no flat object literal of kind:"word" entries that holds "last-prompt" is in the bundle — its spelling changed: read the binary around "last-prompt"' };
  for (const name of new Set(all.map((x) => x.name).filter(Boolean))) {
    for (let i = text.indexOf(name + '['); i >= 0; i = text.indexOf(name + '[', i + 1)) {
      if (/[\w$.]/.test(text[i - 1] || '')) continue;
      const asked = /switch\(((?:[\w$]+\.type==="[a-z-]+"(?:\|\||\?"[a-z-]+":))+)$/.exec(text.slice(Math.max(0, i - BEFORE_BOUND), i));
      if (asked) for (const m of asked[1].matchAll(/==="([a-z-]+)"/g)) beside.add(m[1]);
    }
  }
  const kinds = [...new Set(all.flatMap((x) => [...x.kinds]))].sort();
  return { tables: all.length, kinds, uneven: kinds.filter((k) => !all.every((x) => x.kinds.has(k))), beside: [...beside].filter((k) => !kinds.includes(k)).sort() };
}

const stringsOf = (bin) => execFileSync('strings', ['-n', '8', bin], { maxBuffer: 1024 * 1024 * 1024, encoding: 'latin1' });

// ── THE DRAFT (lane cli-2-1-308-records — the treadmill, built) ──
// The hub's claude auto-updates (2.1.296 → 2.1.307 → 2.1.308 in ten days) faster than a registration lane lands. The box that
// SEES a new build takes its static dump at once — strings only, the binary never run — so the next lane starts from it.
const VERSION_RE = /^\d+\.\d+\.\d+$/;
/** PURE: the build a claude binary IS — the versions-dir name when its real path is one (…/claude/versions/2.1.308), else the
 *  most frequent `VERSION:"x.y.z"` stamp in its strings (2.1.308 carries 299, all one value); null when neither says. */
export function versionOfBinary(realPath, text) {
  const base = path.basename(String(realPath || ''));
  if (VERSION_RE.test(base)) return base;
  const n = new Map();
  for (const m of String(text || '').matchAll(/VERSION:"(\d+\.\d+\.\d+)"/g)) n.set(m[1], (n.get(m[1]) || 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1]);
  return top.length && (top.length === 1 || top[0][1] > top[1][1]) ? top[0][0] : null;
}
/** PURE: does this text hold the bundle's SOURCE? Until 2.1.335 a build carries it (332 identity stamps and the record union there); 2.1.354's
 *  strings hold neither one: the vendor ships that build in its compiled form alone (read 2026-12-22, lane bl-ci, 主开发 r15128), so nothing
 *  that reads the source as text can read it — this dump, the model catalogue, the level signal's declaration. */
export const holdsSource = (text) => /VERSION:"\d+\.\d+\.\d+"/.test(String(text || '')) || !extractZodUnion(String(text || '')).error;
/** The build by the npm package the binary lies in (its package.json, at most three folders up), for a binary that does not say it; else null. */
export function packageVersionOf(realPath) {
  let dir = path.dirname(String(realPath || ''));
  for (let i = 0; i < 4 && dir !== path.dirname(dir); i++, dir = path.dirname(dir)) {
    let p = null; try { p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { continue; }
    if (p && /^@anthropic-ai\/claude-code(?:-|$)/.test(String(p.name)) && VERSION_RE.test(String(p.version))) return p.version;
  }
  return null;
}
/** PURE: what a dump adds or drops against another (the newest pinned) — the registration lane's worklist. */
export function dumpDiff(prev, next) {
  const pu = prev.union || {}, nu = next.union || {};
  const fields = {};
  for (const k of Object.keys(nu)) if (k in pu) { const add = nu[k].filter((f) => !pu[k].includes(f)), gone = pu[k].filter((f) => !nu[k].includes(f)); if (add.length || gone.length) fields[k] = { add, gone }; }
  const nested = {};
  for (const [at, keys] of Object.entries(next.nested || {})) { const was = (prev.nested || {})[at]; if (Array.isArray(keys) && Array.isArray(was)) { const add = keys.filter((f) => !was.includes(f)), gone = was.filter((f) => !keys.includes(f)); if (add.length || gone.length) nested[at] = { add, gone }; } else if (!Array.isArray(keys)) nested[at] = { error: keys && keys.error }; }
  const texts = (d) => new Set(((d.sentences || {}).rows || []).map((r) => r.text));
  const ps = texts(prev), ns = texts(next);
  // lane cli-2-1-319-records r2: a key the walker could not read (`unclosed`) is no «gone» — the diff names it and counts it as a change
  const unread = Array.isArray(next.unclosed) ? next.unclosed : [];
  const out = { against: prev.version, newKeys: Object.keys(nu).filter((k) => !(k in pu)).sort(), goneKeys: Object.keys(pu).filter((k) => !(k in nu) && !unread.includes(k)).sort(), ...(unread.length ? { unclosed: unread.slice().sort() } : {}), fields, nested, sentencesAdded: [...ns].filter((t) => !ps.has(t)), sentencesGone: [...ps].filter((t) => !ns.has(t)) };
  out.changes = unread.length + out.newKeys.length + out.goneKeys.length + Object.values(fields).reduce((s, f) => s + f.add.length + f.gone.length, 0) + Object.values(nested).reduce((s, f) => s + (f.error ? 1 : f.add.length + f.gone.length), 0) + out.sentencesAdded.length + out.sentencesGone.length;
  return out;
}
const HERE = path.dirname(new URL(import.meta.url).pathname);
/** The installed claude's real file: --bin, else `claude` on PATH, else ~/.local/bin/claude (realpath — the versions-dir file). */
export function installedClaude(bin, env = process.env) {
  const cands = bin ? [bin] : [...String(env.PATH || '').split(':').filter(Boolean).map((d) => path.join(d, 'claude')), path.join(env.HOME || '', '.local/bin/claude')];
  for (const c of cands) { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile()) return real; } catch { } }
  return null;
}
/** The auto road: {version, registered, file, wrote, changes, error?}. Registered (SCHEMA_CLI_VERSIONS) ⇒ nothing written unless
 *  `force`; a draft already taken ⇒ kept (the box saw this build before). Writes <dataDir>/claude-cli-dumps/<version>.json
 *  (mode 0644, through a temp name) — the dump the recipe would write plus `draft` {takenAt, against, diff}. */
export function autoDraft({ bin = null, dataDir, force = false, env = process.env, now = Date.now() } = {}) {
  const pinned = createRequire(import.meta.url)('../src/record-shape.js').SCHEMA_CLI_VERSIONS;
  const real = installedClaude(bin, env);
  if (!real) return { error: 'no claude binary (--bin, `claude` on PATH, ~/.local/bin/claude)' };
  const text = stringsOf(real);
  const version = versionOfBinary(real, text) || packageVersionOf(real);
  if (!version) return { error: 'the binary names no version (neither a versions-dir name nor a VERSION:"x.y.z" stamp, nor an npm package around it)' };
  if (!holdsSource(text)) return { version, error: 'its binary carries no source text (neither a VERSION:"x.y.z" stamp nor the record union is in its strings): a build shipped in compiled form alone, which this road cannot read' };
  const registered = pinned.includes(version);
  const dir = path.join(dataDir, 'claude-cli-dumps'), file = path.join(dir, version + '.json');
  if (registered && !force) return { version, registered, file: null, wrote: false };
  if (fs.existsSync(file) && !force) { let d = null; try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { } return { version, registered, file, wrote: false, changes: d && d.draft && d.draft.diff ? d.draft.diff.changes : null }; }
  const newest = pinned[pinned.length - 1];
  const prev = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/claude-cli', newest + '.json'), 'utf8'));
  const newKeys = Object.keys(extractZodUnion(text).union).filter((k) => !(k in prev.union));
  const dump = dumpBinary(real, newKeys, { text, version });
  const diff = dumpDiff(prev, dump);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ ...dump, draft: { takenAt: new Date(now).toISOString(), against: newest, diff } }, null, 1) + '\n', { mode: 0o644 });
  fs.renameSync(tmp, file);
  return { version, registered, file, wrote: true, changes: diff.changes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  if (process.argv[2] === '--auto') {
    const a = process.argv.slice(3), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
    let r;
    try { r = autoDraft({ bin: opt('--bin'), dataDir: opt('--data') || path.join(HERE, '..', 'data'), force: a.includes('--force') }); } catch (e) { r = { error: String(e && e.message || e).slice(0, 300) }; }
    process.stdout.write(JSON.stringify(r) + '\n');
    process.exit(r.error ? 1 : 0);
  }
  const [given, prev] = process.argv.slice(2);
  if (!given) { console.error('usage: node scripts/claude-cli-dump.mjs <claude binary> [previous dump.json]'); process.exit(2); }
  // the REAL path first (B-5e52 cure): ~/.local/bin/claude is a symlink named «claude» — its target's versions-dir name names the
  // build, as --auto's installedClaude reads it; the path as given would leave the build to the VERSION-stamp vote alone
  let bin = given; try { bin = fs.realpathSync(given); } catch { }
  let newKeys = [];
  if (prev) {
    const old = JSON.parse(fs.readFileSync(prev, 'utf8')).union;
    const text = execFileSync('strings', ['-n', '8', bin], { maxBuffer: 1024 * 1024 * 1024, encoding: 'latin1' });
    newKeys = Object.keys(extractZodUnion(text).union).filter((k) => !(k in old));
  }
  process.stdout.write(JSON.stringify(dumpBinary(bin, newKeys), null, 1) + '\n');
}
