#!/usr/bin/env node
// B-ae8c THE JOURNAL NAMES NO PERSON (主开发 r11492 / r11494 / r11577, lane bl-ci): a census of the hub's journal lines, read as TEXT
// (never run). THE LAW: a journal line names a storage, a profile, a machine or a conversation by its id or its code name, never by the
// name a person gave, never by a path under the data folder. WHY (r11494 (b)): two readers carry the journal's text off the machine —
// src/opslog.js (every console.log / warn / error copied to VIBESPACE_OPSLOG_DIR, a folder a fleet admin reads) and the incident ring of
// src/server/incident-wiring.js (the last console lines, into every incident bundle a person sends) — so what a line holds leaves the
// machine with them. No leg reads those two: they are the reason the census stands.
// THE SEAMS: the hub's SERVER-SIDE files are the import closure of server.js (src/agentd/ excluded: the device agent writes to its own
// files on its own machine). A journal line is: a console call (its optional form `console.warn?.(` too); a process.stdout / stderr
// write; a local writer named say / journal; a WRITER HANDED ON, called bare as `log(` (a module's { log } option, wired to the console
// by its caller); an INJECTED logger (log.warn(…), this.log(…), L.log.warn(…), their optional forms `log.warn?.(` — the browser
// keeper's seam, r11577 (c)); a LOCAL WRAPPER — a function of the file whose body hands ONE OF ITS OWN PARAMETERS, whole, to a seam as
// the text (the keeper's ledgerSay). Its call is read to its matching close (strings, templates and comments skipped: no line limit).
// A bare `warn(` / `note(` that is no local wrapper is A WRITER NOT PLACED: UNSEEN when what it hands carries a name.
// THE VALUES of a line: every ${…} of its templates, read whole to its matching brace (a helper's arguments inside it too); every value
// concatenated with +; every bare argument of the call (a line built in a variable first). A bare name is followed ONE HOP to its one
// declaration, read to the end of its statement (`const line = `…${h.name}…`;` then `console.log(line)`).
// A line is PERSON-GIVEN (a HIT, counted once a field) when a value carries one of THE CLOSED LIST BY NAME (FIELDS below). Otherwise it is
// THE BLIND SHAPE (r11494 (1), r11577 (2a)), UNSEEN, counted by its shape, held in the table, never green by silence: a value whose last
// part is name-shaped (name, label, title, display…), WHATEVER ITS RECEIVER; a bare name-shaped value (who too) not followed to a
// field; a call whose own name is name-shaped (labelOf, nameFor, titleOf, basename…); a bare argument the reader cannot follow (a
// parameter, a name declared twice or reassigned); a writer not placed; a call not closed. THE ONE SHORT LIST OF RECEIVERS PROVABLY NO
// PERSON'S (r11577 (2b)): an error's own `.name` (e, err, error, ex) and a class's `.constructor.name` — each planted both ways.
// THE ID TABLE (r11494 (a)): what stands in a line instead of the name — ID_TABLE below, one id a kind; an id that can hold a person's
// address is no id: it is on the closed list by its spelling (FIELDS 'an id built from an address').
// THE TABLE scripts/fixtures/journal-names-debt.json: ONE ROW A FILE {field: lines, 'unseen: <shape>': lines}, in ONE BLOCK A LANE; each
// lane's JOURNAL_NAMES_RATCHET [hits, unseen] only falls. RED: a file above its row (a NEW person-given or blind line) or with hits and
// no row; a row above its cured file (lower or remove the row in the commit that cures it); a lane's total that rises; a block of an
// unknown lane; a file in two blocks. Each owning lane cures its own files in small cuts (r11494 (2)).
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANES = Object.freeze(['bl-ci', 'bl-jobs']);
const JOURNAL_NAMES_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [176, 514],   // 2026-12-13, lane bl-ci, 主开发 r11494 / r11577: B-ae8c — the census's first table at the train's tip after pick 2 (213e46a56), REPLACED by the follow (r11577 (2e): the census's reach grew — the blind shape takes every name-shaped value whatever its receiver, the keeper's optional-call seam, the writers handed on, whole calls; nothing of it has shipped): every row in lane bl-ci's block until 主开发 moves it to its owning lane
    [176, 510],   // 2026-12-14, lane bl-jobs, 主开发 r11999: B-ae8c — src/jobs.js (1 unseen) and src/proc-identity.js (3 unseen) moved to lane bl-jobs's block
  ]),
  'bl-jobs': Object.freeze([
    [0, 4],   // 2026-12-14, lane bl-jobs, 主开发 r11999: B-ae8c — its two files' rows as moved from lane bl-ci's block (src/jobs.js 1, src/proc-identity.js 3, all unseen)
    [0, 0],   // 2026-12-14, the same commit: each journal line read whole — proc-identity's refusal line by a local of its own, keptOut's line by the holding road's code name (road), and jobs.js's start-asked words renamed to what they are (tellUndone: the job's record and its owner's message, never the journal)
  ]),
});
const ID_TABLE = Object.freeze({
  conversation: 'the conversation\'s id (its session id)',
  machine: 'the machine\'s id (its host id)',
  profile: 'the profile\'s id',
  mount: 'the mount\'s id',
  account: 'the account ROW\'s own id',
});
const FIELDS = Object.freeze([
  ['conversation name/title', /\b(?:session|sess|s|entry|conv|conversation|target)\.(?:name|title)\b|\bsessionName\b/],
  ['machine name', /\b(?:h|host|hostRec|remote|peer|machine|hostEntry)\.(?:name|label)\b|\bhostName\b/],
  ['profile label', /\b(?:profile|prof|pr)\.(?:label|name)\b|\bprofileLabel\b|\bprofileName\b/],
  ['storage (account) name', /\b(?:into|from|acct|account|member|row)\.name\b|\baccountName\b/],
  ['a name looked up by id', /\bnameOf\(/],
  ['a person address', /\b(?:email|emailAddress)\b|\.email\b|\bmailbox\.self\b|\b(?:auth|me)\.user\b/],
  ['Task Group title', /\b(?:group|tg|taskGroup)\.(?:title|name)\b|\bgroupTitle\b/],
  ['channel conversation title', /\b(?:channel|chan|thread|chat|room)\.(?:title|name)\b|\bchannelName\b|\bthreadTitle\b|\bchatName\b/],
  ['mount name', /\b(?:mount|mt)\.(?:name|label)\b|\bmountName\b|\blentName\(/],
  ['a folder a person chose', /\bcwd\b/],
  ['an id built from an address', /\b(?:emailKey|keyOfEmail|loginName|lookupName|fileOfEmail|emailFile)\b/],
]);
const NAME_PART = '(?:name|label|title|display|displayName|nick|nickname)';
const NAME_SHAPED = /^(?:who|name|label|title|display|displayName|nick|nickname)$/;   // a BARE name-shaped value (who too)
const NAME_MEMBER = new RegExp(`((?:[A-Za-z_$][\\w$]*\\??\\.)*[A-Za-z_$][\\w$]*)\\??\\.${NAME_PART}\\b`, 'g');
const NAME_CALL = /(?<![\w$])((?:[A-Za-z_$][\w$]*)?(?:[Nn]ame|[Ll]abel|[Tt]itle)(?:Of|For)?)\s*\(/g;
const NO_PERSON = Object.freeze(['e', 'err', 'error', 'ex']);   // an error's own .name; and any `.constructor.name` (a class's name)
const SEAM = /console\.(?:log|info|warn|error|debug)(?:\?\.)?\(|process\.std(?:out|err)\.write\(|(?<![\w$.])(?:say|journal|log)\(|\b(?:this\.|opts\.|cfg\.|deps\.|o\.|L\.)?(?:log|logger)\.(?:log|warn|error|info)(?:\?\.)?\(|\b(?:this\.|opts\.|cfg\.|deps\.|o\.|L\.)log(?:\?\.)?\(/;
const MAYBE = /(?<![\w$.])(warn|note)\(/;
const IMPORT = /(?:require\(\s*|from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** the import closure of a start file, relative paths only, src/agentd/ excluded → [repo-relative file] */
function closureOf(start, { read, exists }) {
  const seen = new Set(), todo = [start];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || !/\.(?:js|cjs|mjs)$/.test(f)) continue;
    seen.add(f);
    const s = read(f);
    if (s == null) continue;
    for (const m of s.matchAll(IMPORT)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1]));
      const r = [base, base + '.js', base + '.cjs', base + '.mjs', path.posix.join(base, 'index.js')].find((c) => exists(c));
      if (r && !seen.has(r)) todo.push(r);
    }
  }
  return [...seen].filter((f) => !f.startsWith('src/agentd/')).sort();
}

// ── THE SCANNER: strings, templates (their ${} read as code), comments ──
function strEnd(s, k) { const q = s[k]; let j = k + 1; while (j < s.length && s[j] !== q && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; return Math.min(j + 1, s.length); }
function codeEnd(s, k) {
  let d = 0;
  while (k < s.length) {
    const c = s[k];
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (d === 0 && c === '}') return k + 1; d--; }
    k++;
  }
  return s.length;
}
function tplEnd(s, k) {
  let j = k + 1;
  while (j < s.length) {
    if (s[j] === '\\') { j += 2; continue; }
    if (s.startsWith('${', j)) { j = codeEnd(s, j + 2); continue; }
    if (s[j] === '`') return j + 1;
    j++;
  }
  return s.length;
}
/** s[op] is '(' → [the call's text, closed] */
function callFrom(s, op, cap = 6000) {
  let d = 0, k = op;
  while (k < s.length && k - op < cap) {
    const c = s[k];
    if (c === '/' && s[k + 1] === '/') { const e = s.indexOf('\n', k); k = e < 0 ? s.length : e; continue; }
    if (c === '/' && s[k + 1] === '*') { const e = s.indexOf('*/', k + 2); k = e < 0 ? s.length : e + 2; continue; }
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { d--; if (d === 0) return [s.slice(op, k + 1), true]; }
    k++;
  }
  return [s.slice(op, k), false];
}
/** every ${…} of every template in the text, whole */
function tplParts(text) {
  const out = [];
  let k = 0;
  while (k < text.length) {
    const c = text[k];
    if (c === '\'' || c === '"') { k = strEnd(text, k); continue; }
    if (c === '`') {
      let j = k + 1;
      while (j < text.length) {
        if (text[j] === '\\') { j += 2; continue; }
        if (text.startsWith('${', j)) { const e = codeEnd(text, j + 2), inner = text.slice(j + 2, e - 1); out.push(inner, ...tplParts(inner)); j = e; continue; }
        if (text[j] === '`') { j++; break; }
        j++;
      }
      k = j; continue;
    }
    k++;
  }
  return out;
}
/** top-level commas of an argument list */
function splitTop(inner) {
  const out = []; let d = 0, cur = '', k = 0;
  while (k < inner.length) {
    const c = inner[k];
    if (c === '\'' || c === '"') { const e = strEnd(inner, k); cur += inner.slice(k, e); k = e; continue; }
    if (c === '`') { const e = tplEnd(inner, k); cur += inner.slice(k, e); k = e; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    if (c === ',' && d === 0) { out.push(cur); cur = ''; k++; continue; }
    cur += c; k++;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
/** from `at` to the end of its statement (a ; or a line end at depth 0; strings and templates whole) */
function stmtRhs(s, at) {
  let d = 0, k = at;
  while (k < s.length && k - at < 4000) {
    const c = s[k];
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    else if (d <= 0 && (c === ';' || c === '\n')) break;
    k++;
  }
  return s.slice(at, k);
}
const IDENT = /^[A-Za-z_$][\w$]*$/;

/** one file's text → { hits: {field: lines}, unseen: {'unseen: <shape>': lines}, at: ['field:line'], blind: ['line'] } */
function judgeText(text) {
  const L = String(text).split('\n'), out = { hits: {}, unseen: {}, at: [], blind: [] }, add = (o, k) => { o[k] = (o[k] || 0) + 1; };
  const starts = [0];
  for (const l of L.slice(0, -1)) starts.push(starts[starts.length - 1] + l.length + 1);
  // A LOCAL WRAPPER: a function whose body (its first 300 chars) hands ONE OF ITS OWN PARAMETERS, whole, to a seam as the text
  const wrappers = new Set(), spans = [];
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^()]*)\)\s*=>|\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^()]*)\)/g)) {
    const nm = m[1] || m[3], params = (m[1] ? m[2] : m[4]).split(',').filter((x) => x.trim()).map((x) => x.trim().split('=')[0].trim());
    if (['say', 'journal', 'log'].includes(nm) || !params.length) continue;
    const end = m.index + m[0].length, body = text.slice(end, end + 300), sm = SEAM.exec(body);
    if (!sm) continue;
    const [c] = callFrom(body, sm.index + sm[0].length - 1), textargs = splitTop(c.slice(1, -1)).map((x) => x.trim());
    if (params.some((q) => IDENT.test(q) && textargs.includes(q))) { wrappers.add(nm); spans.push([end, end + 300, new Set(params)]); }
  }
  const WRAP = wrappers.size ? new RegExp(`(?<![\\w$.])(?<!function )(${[...wrappers].sort().map(esc).join('|')})\\(`) : null;
  const memo = new Map();
  const follow = (nm) => {   // one hop: ONE declaration, never reassigned → its rhs; else null (memoized per file)
    if (memo.has(nm)) return memo.get(nm);
    const ds = [...text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${esc(nm)}\\s*=\\s*`, 'g'))];
    let r = null;
    if (ds.length === 1) {
      const d = ds[0], rest = text.slice(0, d.index) + text.slice(d.index + d[0].length);
      if (!new RegExp(`(?:^|[;{}\\s])${esc(nm)}\\s*(?:\\+|-)?=(?!=)`).test(rest)) r = stmtRhs(text, d.index + d[0].length);
    }
    memo.set(nm, r);
    return r;
  };
  for (let i = 0; i < L.length; i++) {
    const line = L[i];
    if (line.trimStart().startsWith('//')) continue;
    let m = SEAM.exec(line) || (WRAP ? WRAP.exec(line) : null), maybe = false;
    if (!m) { m = MAYBE.exec(line); if (!m) continue; maybe = true; }
    if (WRAP && !maybe && !SEAM.test(line) && new RegExp(`\\b(?:const|let|var|function)\\s+${esc(m[1])}\\b`).test(line.slice(0, m.index + m[0].length))) continue;   // the wrapper's own definition
    const op = starts[i] + m.index + m[0].length - 1;
    const [call, closed] = callFrom(text, op), inner = closed ? call.slice(1, -1) : call.slice(1);
    if (spans.some(([a0, a1, ps0]) => a0 <= op && op < a1 && splitTop(inner).length && splitTop(inner).every((x) => ps0.has(x.trim())))) continue;   // the wrapper's own body, forwarding its parameters
    const isWrapCall = !!WRAP && !maybe && !SEAM.test(line);
    const pa = /(?:\(([^()]*)\)|([A-Za-z_$][\w$]*))\s*=>\s*(?:\{\s*(?:try\s*\{\s*)?)?$/.exec(line.slice(0, m.index).trimEnd());
    if (pa) {   // A WRITER HANDED ON: an arrow whose body only forwards its own parameters to the seam (its callers are read)
      const ps = new Set((pa[1] !== undefined ? pa[1] : pa[2]).split(',').filter((x) => x.trim()).map((x) => x.trim().replace(/^\.+/, '').split('=')[0].trim()));
      const av = splitTop(inner).map((x) => x.trim().replace(/^\.+/, ''));
      if (av.length && av.every((x) => ps.has(x))) continue;
    }
    const parts = tplParts(call).concat([...call.matchAll(/\+\s*([A-Za-z_$][\w$.]*(?:\([^()]{0,60}\))?)/g)].map((x) => x[1]));
    const bareArgs = splitTop(inner).map((a) => a.trim()).filter((a) => /^[A-Za-z_$][\w$.?]*$/.test(a));
    let vals = parts.concat(bareArgs).join(' ');
    const shapes = new Set();
    for (const p of new Set(parts.map((x) => x.trim()).concat(bareArgs))) {
      if (!IDENT.test(p)) continue;
      const d = follow(p);
      if (d !== null) vals += ' ' + d;
      else if (bareArgs.includes(p) && !isWrapCall) shapes.add('unseen: a variable not followed');
      else if (NAME_SHAPED.test(p)) shapes.add('unseen: a name-shaped value');
    }
    const hits = FIELDS.filter(([, rx]) => rx.test(vals)).map(([f]) => f);
    if (!closed) shapes.add('unseen: a call not closed');
    if (!hits.length) {
      for (const mm of vals.matchAll(NAME_MEMBER)) {
        const recv = mm[1].replace(/\?/g, ''), last = recv.split('.').pop(), tail = vals.slice(mm.index, mm.index + mm[0].length);
        if (/\.name\b/.test(tail) && (NO_PERSON.includes(last) || last === 'constructor')) continue;
        shapes.add('unseen: a name-shaped value'); break;
      }
      for (const mm of vals.matchAll(NAME_CALL)) if (mm[1] !== 'nameOf') { shapes.add('unseen: a name-shaped call'); break; }
      for (const mm of parts.join(' ').matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(?![\w$.(])/g)) if (NAME_SHAPED.test(mm[1]) && follow(mm[1]) === null) shapes.add('unseen: a name-shaped value');
    }
    if (maybe) {
      if (hits.length || [...shapes].some((x) => x !== 'unseen: a variable not followed' && x !== 'unseen: a call not closed')) { add(out.unseen, 'unseen: a writer not placed'); out.blind.push(String(i + 1)); }
      continue;
    }
    for (const h of hits) { add(out.hits, h); out.at.push(`${h}:${i + 1}`); }
    if (!hits.length) for (const sh of [...shapes].sort()) { add(out.unseen, sh); out.blind.push(String(i + 1)); }
  }
  return out;
}

/** the whole census over the tree → { files: {file: judgement}, lines, server } */
function censusOf(repo) {
  const read = (f) => { try { return fs.readFileSync(path.join(repo, f), 'utf8'); } catch { return null; } };
  const exists = (f) => { try { return fs.statSync(path.join(repo, f)).isFile(); } catch { return false; } };
  const server = closureOf('server.js', { read, exists });
  const files = {};
  let lines = 0;
  for (const f of server) {
    const s = read(f);
    if (s == null) continue;
    lines += s.split('\n').filter((l) => !l.trimStart().startsWith('//') && SEAM.test(l)).length;
    const j = judgeText(s);
    if (Object.keys(j.hits).length || Object.keys(j.unseen).length) files[f] = j;
  }
  return { files, lines, server: server.length };
}
const countsOf = (j) => ({ ...j.hits, ...j.unseen });

/** the table's verdict → [findings] (empty = green) */
function tableFindings(census, table, ratchet = JOURNAL_NAMES_RATCHET, lanes = LANES) {
  const out = [], seen = new Map();
  for (const [lane, rows] of Object.entries(table.rows || {})) {
    if (!lanes.includes(lane)) out.push(`a block of an unknown lane: ${lane}`);
    for (const f of Object.keys(rows)) { if (seen.has(f)) out.push(`${f}: in two blocks (${seen.get(f)}, ${lane})`); seen.set(f, lane); }
  }
  const rowOf = (f) => { for (const rows of Object.values(table.rows || {})) if (rows[f]) return rows[f]; return null; };
  for (const [f, j] of Object.entries(census.files)) {
    const row = rowOf(f), c = countsOf(j);
    if (!row) { out.push(`${f}: ${Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ')} — NO ROW (a NEW person-given or blind line: name the id instead, ${Object.values(ID_TABLE).join(' / ')})`); continue; }
    for (const [k, v] of Object.entries(c)) if (v > (row[k] || 0)) out.push(`${f}: ${v} ${k} above its row's ${row[k] || 0} (a NEW line, at ${(k.startsWith('unseen: ') ? j.blind : j.at.filter((x) => x.startsWith(k + ':')).map((x) => x.split(':').pop())).join(', ')})`);
  }
  for (const [lane, rows] of Object.entries(table.rows || {})) for (const [f, row] of Object.entries(rows)) {
    const c = census.files[f] ? countsOf(census.files[f]) : {};
    for (const [k, v] of Object.entries(row)) if ((c[k] || 0) < v) out.push(`${f}: its row's ${v} ${k} above the file's ${c[k] || 0} — lower the row in the commit that cures it (lane ${lane})`);
  }
  for (const lane of lanes) {
    const rows = (table.rows || {})[lane] || {}, entries = ratchet[lane] || [], tot = [0, 0];
    for (const row of Object.values(rows)) for (const [k, v] of Object.entries(row)) tot[k.startsWith('unseen: ') ? 1 : 0] += v;
    for (let i = 1; i < entries.length; i++) if (entries[i][0] > entries[i - 1][0] || entries[i][1] > entries[i - 1][1]) out.push(`lane ${lane}'s ratchet rises at entry ${i + 1} (${entries[i - 1].join('/')} → ${entries[i].join('/')})`);
    const last = entries[entries.length - 1];
    if (!last || last[0] !== tot[0] || last[1] !== tot[1]) out.push(`lane ${lane}'s last ratchet entry ${last ? last.join('/') : 'none'} is not its block's totals ${tot.join('/')}`);
  }
  return out;
}

{
  const census = censusOf(REPO);
  const table = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'journal-names-debt.json'), 'utf8'));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const hits = Object.values(census.files).reduce((a, j) => a + sum(j.hits), 0);
  const byShape = {};
  for (const j of Object.values(census.files)) for (const [k, v] of Object.entries(j.unseen)) byShape[k] = (byShape[k] || 0) + v;
  console.log(`B-ae8c THE CENSUS: ${census.server} server-side files (the import closure of server.js, src/agentd/ out), ${census.lines} journal call lines; person-given hits ${hits} in ${Object.values(census.files).filter((j) => Object.keys(j.hits).length).length} files; UNSEEN (the blind shape, by shape) ${sum(byShape)}: ${Object.entries(byShape).map(([k, v]) => `${k.slice(8)} ${v}`).join(' · ')}`);
  console.log(`  THE ID TABLE: ${Object.entries(ID_TABLE).map(([k, v]) => `${k} → ${v}`).join(' · ')}`);
  const f = tableFindings(census, table);
  ok(f.length === 0, 'no NEW person-given or blind journal line, no row above its file, every lane\'s total only falls (scripts/fixtures/journal-names-debt.json)', f);
  ok(census.server > 100 && census.lines > 1000, `the census reads the hub's server side (${census.server} files, ${census.lines} journal call lines): a census that reads nothing finds nothing`, { server: census.server, lines: census.lines });

  // ── PLANTED CONTROLS (a census that can find nothing is no census: each built here at run time, judged by the same reader) ──
  const one = (src) => judgeText(src), W = '`', U = (j, k) => j.unseen[`unseen: ${k}`] || 0;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(same(Object.keys(one(`console.warn(${W}[x] \${session.name}: held${W});\n`).hits), ['conversation name/title']) && same(one(`console.warn(${W}[x] \${session.id}: held${W});\n`), { hits: {}, unseen: {}, at: [], blind: [] }),
    'PLANTED: a line naming a conversation by its name is a hit; the same line naming its id is none');
  const planted = {
    'conversation name/title': '${s.title}', 'machine name': '${h.name}', 'profile label': '${profile.label}', 'storage (account) name': '${account.name}',
    'a name looked up by id': '${nameOf(key)}', 'a person address': '${user.email}', 'Task Group title': '${group.title}',
    'channel conversation title': '${thread.title}', 'mount name': '${mount.name}', 'a folder a person chose': '${cwd}', 'an id built from an address': '${emailKey}',
  };
  const wrong = Object.entries(planted).filter(([field, v]) => !(one(`console.log(${W}[x] ${v}${W});\n`).hits[field] === 1));
  ok(wrong.length === 0 && Object.keys(planted).length === FIELDS.length, `PLANTED: each of the ${FIELDS.length} fields of the closed list, planted once, is counted in its field`, wrong);
  const idLines = ['${h.id}', '${profileId}', '${m.id}', '${account.id}', '${sessionId}'].filter((v) => { const j = one(`console.log(${W}[x] ${v}${W});\n`); return Object.keys(j.hits).length || Object.keys(j.unseen).length; });
  ok(idLines.length === 0, 'PLANTED: the ids of THE ID TABLE (a machine\'s, a profile\'s, a mount\'s, an account row\'s, a conversation\'s) are neither a hit nor UNSEEN', idLines);
  ok(one(`const hosts = create({ log: console });\nfunction f(h) {\n  this.log(${W}[hosts] \${h.name} gone${W});\n  log.warn(${W}[hosts] \${h.name} back${W});\n}\n`).hits['machine name'] === 2,
    'PLANTED: an INJECTED logger (this.log, log.warn) naming a machine is counted');
  ok(one(`const who = into.name || intoId;\nconsole.log(${W}[accounts] \${who}: merged${W});\n`).hits['storage (account) name'] === 1, 'PLANTED: ONE HOP — a bare name declared from a person-given value is counted by that value');
  const blind = one(`function f(who) { console.log(${W}[x] \${who}: gone${W}); }\n`);
  ok(U(blind, 'a name-shaped value') === 1 && Object.keys(blind.hits).length === 0, 'PLANTED: the BLIND SHAPE — a bare name-shaped value the census cannot follow is UNSEEN, counted, never green by silence');
  ok(Object.keys(one(`// console.log(${W}\${session.name}${W});\n`).hits).length === 0, 'PLANTED: a commented-out line is no journal line');
  // r11577 (2a): whatever the receiver, and a name-shaped call
  ok(U(one(`console.log(${W}[x] \${a.name}${W});\n`), 'a name-shaped value') === 1 && U(one(`console.log(${W}[x] \${pool.label}${W});\n`), 'a name-shaped value') === 1,
    'PLANTED (r11577 (2a)): a name-shaped value on ANY receiver the closed list does not spell (a.name, pool.label) is UNSEEN, never green by silence');
  ok(U(one(`console.log(${W}[x] \${labelOf(x)}${W});\n`), 'a name-shaped call') === 1 && U(one(`console.log(${W}[x] \${path.basename(file)}${W});\n`), 'a name-shaped call') === 1,
    'PLANTED (r11577 (2a)): a call whose own name is name-shaped (labelOf, basename) is UNSEEN');
  // r11577 (2b): THE NAMED NO-PERSON RECEIVERS, both ways; a closed-list field counted once
  const nope = ['${e.name}', '${err.name}', '${error.name}', '${ex.name}', '${x.constructor.name}'].filter((v) => { const j = one(`console.log(${W}[x] ${v}${W});\n`); return Object.keys(j.hits).length || Object.keys(j.unseen).length; });
  ok(nope.length === 0 && U(one(`console.log(${W}[x] \${e.label}${W});\n`), 'a name-shaped value') === 1,
    'PLANTED (r11577 (2b)): an error\'s own .name (e, err, error, ex) and a class\'s .constructor.name are no person\'s — none; the same receiver\'s .label is UNSEEN', nope);
  const once = one(`console.log(${W}[x] \${session.name} \${p.label}${W});\n`);
  ok(same(once.hits, { 'conversation name/title': 1 }) && same(once.unseen, {}), 'PLANTED (r11577 (2b)): a closed-list field stays a hit, counted once — never also UNSEEN', once);
  // r11577 (2c): THE KEEPER's seam — an optional call
  ok(U(one(`log.warn?.(${W}[browser] \${p.id} "\${p.label}": held${W});\n`), 'a name-shaped value') === 1 && one(`log.log?.(${W}[browser] \${h.name}${W});\n`).hits['machine name'] === 1 && one(`console.warn?.(${W}[x] \${h.name}${W});\n`).hits['machine name'] === 1,
    'PLANTED (r11577 (2c)): the browser keeper\'s seam, an OPTIONAL call (log.warn?.(…), log.log?.(…), console.warn?.(…)), is read');
  // r11577 (2d): every seam shape the reader could not see — each read, or counted UNSEEN
  const wrap = one(`const ledgerSay = (L, line) => { try { L.log.warn(line); } catch { } };\nledgerSay(L, ${W}[x] \${h.name}${W});\n`);
  const shapes = {
    'a writer handed on, called bare (log)': one(`log(${W}[x] \${h.name}${W});\n`).hits['machine name'] === 1,
    'a local wrapper (its own parameter is the text)': same(wrap.hits, { 'machine name': 1 }) && same(wrap.unseen, {}),
    'a writer not placed (note) — UNSEEN': U(one(`note(${W}[x] \${h.name}${W});\n`), 'a writer not placed') === 1,
    'a line built in a variable first': one(`const line = ${W}[x] \${h.name}${W};\nconsole.log(line);\n`).hits['machine name'] === 1,
    'a variable reassigned — UNSEEN': U(one('let line = a;\nline = b + c;\nconsole.log(line);\n'), 'a variable not followed') === 1,
    'a call longer than five lines': one(`console.warn(\n  '[x]',\n  1,\n  2,\n  3,\n  4,\n  ${W}\${h.name}${W}\n);\n`).hits['machine name'] === 1,
    'a helper that builds the text (its arguments read)': U(one(`log.warn?.(${W}[browser] \${BE.line({ id: p.id, label: p.label })}${W});\n`), 'a name-shaped value') === 1,
    'a pass-through writer is no line': same(one('const o = { log: (m) => console.log(m) };\n'), { hits: {}, unseen: {}, at: [], blind: [] }),
  };
  const missed = Object.entries(shapes).filter(([, v]) => !v).map(([k]) => k);
  ok(missed.length === 0, `PLANTED (r11577 (2d)): every seam shape the reader could not see is read or counted UNSEEN — ${Object.keys(shapes).join('; ')}`, missed);
  const t0 = { rows: { 'bl-ci': { 'a.js': { 'machine name': 1 } } } }, R = { 'bl-ci': [[1, 0]] }, J = (hits, unseen = {}, at = [], blind = []) => ({ hits, unseen, at, blind });
  const reds = [
    ['a file above its row', tableFindings({ files: { 'a.js': J({ 'machine name': 2 }, {}, ['machine name:1', 'machine name:2']) } }, t0, R)],
    ['a file with hits and no row', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }), 'b.js': J({ 'mount name': 1 }, {}, ['mount name:3']) } }, t0, R)],
    ['a row above its cured file', tableFindings({ files: {} }, t0, R)],
    ['a ratchet that rises', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }) } }, t0, { 'bl-ci': [[1, 0], [2, 0]] })],
    ['an UNSEEN above its row', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }, { 'unseen: a name-shaped value': 1 }, [], ['4']) } }, t0, R)],
    ['a block of an unknown lane', tableFindings({ files: {} }, { rows: { 'bl-ci': {}, 'nobody': {} } }, { 'bl-ci': [[0, 0]] })],
  ];
  const quiet = reds.filter(([, f0]) => f0.length === 0).map(([w]) => w);
  ok(quiet.length === 0, 'PLANTED: the table reads red for a file above its row, a file with no row, a row above its cured file, a ratchet that rises, an UNSEEN above its row, a block of an unknown lane', quiet);
  ok(tableFindings({ files: { 'a.js': J({ 'machine name': 1 }) } }, t0, R).length === 0, 'PLANTED: a table at its files\' counts reads green');
  report();
}
