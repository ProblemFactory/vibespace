#!/usr/bin/env node
// B-ae8c THE JOURNAL NAMES NO PERSON (主开发 r11492 / r11494, lane bl-ci): a census of the hub's journal lines, read as TEXT (never run).
// THE LAW: a journal line names a storage, a profile, a machine or a conversation by its id or its code name, never by the name a person
// gave, never by a path under the data folder. WHY (r11494 (b)): two readers carry the journal's text off the machine — src/opslog.js
// (every console.log / warn / error copied to VIBESPACE_OPSLOG_DIR, a folder a fleet admin reads) and the incident ring of
// src/server/incident-wiring.js (the last console lines, into every incident bundle a person sends) — so what a line holds leaves the
// machine with them. No leg reads those two: they are the reason the census stands.
// THE SEAMS: the hub's SERVER-SIDE files are the import closure of server.js (src/agentd/ excluded: the device agent writes to its own
// files on its own machine). In them a journal line is a console.log / info / warn / error / debug call, a process.stdout / stderr
// write, a local writer named say / journal, or an INJECTED logger (a module handed { log: console } that calls log.warn(…), this.log(…)).
// A line is PERSON-GIVEN when a value it interpolates or concatenates is one of THE CLOSED LIST BY NAME (FIELDS below, each by its
// spellings), or a bare name declared on one line of the same file from one (ONE HOP: `const who = into.name || id`). A name-shaped
// bare value (who, name, label, title, display…) the census cannot follow is the BLIND SHAPE: counted as UNSEEN, printed with its
// count, held in the table so it only falls — never green by silence.
// THE ID TABLE (r11494 (a)): what stands in a line instead of the name — ID_TABLE below, one id a kind; an id that can hold a person's
// address is no id: it is on the closed list by its spelling (FIELDS 'an id built from an address').
// THE TABLE scripts/fixtures/journal-names-debt.json: ONE ROW A FILE {field: lines}, and its UNSEEN count, in ONE BLOCK A LANE; each
// lane's JOURNAL_NAMES_RATCHET [hits, unseen] only falls. RED: a file above its row (a NEW person-given line) or with hits and no row;
// a file below its row or a row whose file has none (lower or remove the row in the commit that cures it); a lane's total that rises;
// a block of an unknown lane; a file in two blocks. Each owning lane cures its own files in small cuts (r11494 (2)).
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANES = Object.freeze(['bl-ci']);
const JOURNAL_NAMES_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [156, 27],   // 2026-12-12, lane bl-ci, 主开发 r11494: B-ae8c U1 — the census's first table at the train's tip after pick 2 (213e46a56): every row in lane bl-ci's block until 主开发 moves it to its owning lane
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
const NAME_SHAPED = /^(?:who|name|label|title|display|displayName|nick|nickname)$/;
const SEAM = /console\.(?:log|info|warn|error|debug)\(|process\.std(?:out|err)\.write\(|\b(?:say|journal)\(|\b(?:this\.|opts\.|cfg\.|deps\.|o\.)?(?:log|logger)\.(?:log|warn|error|info)\(|\b(?:this\.|opts\.|cfg\.|deps\.)log\(/;
const IMPORT = /(?:require\(\s*|from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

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

/** one file's text → { hits: {field: lines}, unseen, at: ['field:line'], blind: ['line'] } */
function judgeText(text) {
  const L = String(text).split('\n'), out = { hits: {}, unseen: 0, at: [], blind: [] };
  const declOf = (nm) => { const m = new RegExp(`\\b(?:const|let|var)\\s+${nm.replace(/\$/g, '\\$')}\\s*=\\s*([^;\\n]{1,200})`).exec(text); return m ? m[1] : null; };
  for (let i = 0; i < L.length; i++) {
    const line = L[i];
    if (line.trimStart().startsWith('//')) continue;
    const m = SEAM.exec(line);
    if (!m) continue;
    let t = line.slice(m.index), k = i, depth = (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length;
    while (depth > 0 && k + 1 < L.length && k - i < 4) { k++; t += ' ' + L[k].trim(); depth += (L[k].match(/\(/g) || []).length - (L[k].match(/\)/g) || []).length; }
    const parts = [...t.matchAll(/\$\{([^}]{1,200})\}/g)].map((x) => x[1]).concat([...t.matchAll(/\+\s*([A-Za-z_$][\w$.]*(?:\([^()]{0,30}\))?)/g)].map((x) => x[1]));
    let vals = parts.join(' '), blind = false;
    for (const p of parts) {
      const nm = p.trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(nm)) continue;
      const d = declOf(nm);
      if (d && FIELDS.some(([, rx]) => rx.test(d))) vals += ' ' + d;   // ONE HOP: a bare name declared from a person-given value
      else if (NAME_SHAPED.test(nm)) blind = true;
    }
    let hit = false;
    for (const [field, rx] of FIELDS) if (rx.test(vals)) { out.hits[field] = (out.hits[field] || 0) + 1; out.at.push(`${field}:${i + 1}`); hit = true; }
    if (!hit && blind) { out.unseen++; out.blind.push(String(i + 1)); }
  }
  return out;
}

/** the whole census over the tree → { files: {file: {hits, unseen}}, lines, server } */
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
    if (Object.keys(j.hits).length || j.unseen) files[f] = j;
  }
  return { files, lines, server: server.length };
}

/** the table's verdict → [findings] (empty = green) */
function tableFindings(census, table, ratchet = JOURNAL_NAMES_RATCHET, lanes = LANES) {
  const out = [], seen = new Map();
  for (const [lane, rows] of Object.entries(table.rows || {})) {
    if (!lanes.includes(lane)) out.push(`a block of an unknown lane: ${lane}`);
    for (const f of Object.keys(rows)) { if (seen.has(f)) out.push(`${f}: in two blocks (${seen.get(f)}, ${lane})`); seen.set(f, lane); }
  }
  const rowOf = (f) => { for (const rows of Object.values(table.rows || {})) if (rows[f]) return rows[f]; return null; };
  for (const [f, j] of Object.entries(census.files)) {
    const row = rowOf(f);
    if (!row) { out.push(`${f}: ${Object.entries(j.hits).map(([k, v]) => `${v} ${k}`).join(', ') || '0 named'}${j.unseen ? ` + ${j.unseen} UNSEEN` : ''} — NO ROW (a NEW person-given line: name the id instead, ${Object.values(ID_TABLE).join(' / ')})`); continue; }
    for (const [k, v] of Object.entries(j.hits)) if (v > (row[k] || 0)) out.push(`${f}: ${v} ${k} above its row's ${row[k] || 0} (a NEW person-given line, at ${j.at.filter((x) => x.startsWith(k + ':')).map((x) => x.split(':').pop()).join(', ')})`);
    if (j.unseen > (row.unseen || 0)) out.push(`${f}: ${j.unseen} UNSEEN above its row's ${row.unseen || 0} (a NEW name-shaped value the census cannot follow, at ${j.blind.join(', ')})`);
  }
  for (const [lane, rows] of Object.entries(table.rows || {})) for (const [f, row] of Object.entries(rows)) {
    const j = census.files[f] || { hits: {}, unseen: 0 };
    for (const [k, v] of Object.entries(row)) { const now = k === 'unseen' ? j.unseen : (j.hits[k] || 0); if (now < v) out.push(`${f}: its row's ${v} ${k} above the file's ${now} — lower the row in the commit that cures it (lane ${lane})`); }
  }
  for (const lane of lanes) {
    const rows = (table.rows || {})[lane] || {}, entries = ratchet[lane] || [];
    const tot = [0, 0];
    for (const row of Object.values(rows)) for (const [k, v] of Object.entries(row)) tot[k === 'unseen' ? 1 : 0] += v;
    for (let i = 1; i < entries.length; i++) if (entries[i][0] > entries[i - 1][0] || entries[i][1] > entries[i - 1][1]) out.push(`lane ${lane}'s ratchet rises at entry ${i + 1} (${entries[i - 1].join('/')} → ${entries[i].join('/')})`);
    const last = entries[entries.length - 1];
    if (!last || last[0] !== tot[0] || last[1] !== tot[1]) out.push(`lane ${lane}'s last ratchet entry ${last ? last.join('/') : 'none'} is not its block's totals ${tot.join('/')}`);
  }
  return out;
}

{
  const census = censusOf(REPO);
  const table = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'journal-names-debt.json'), 'utf8'));
  const hits = Object.values(census.files).reduce((a, j) => a + Object.values(j.hits).reduce((x, y) => x + y, 0), 0);
  const unseen = Object.values(census.files).reduce((a, j) => a + j.unseen, 0);
  console.log(`B-ae8c THE CENSUS: ${census.server} server-side files (the import closure of server.js, src/agentd/ out), ${census.lines} journal call lines; person-given hits ${hits} in ${Object.values(census.files).filter((j) => Object.keys(j.hits).length).length} files; UNSEEN (the blind shape, name-shaped values not followed) ${unseen}`);
  console.log(`  THE ID TABLE: ${Object.entries(ID_TABLE).map(([k, v]) => `${k} → ${v}`).join(' · ')}`);
  const f = tableFindings(census, table);
  ok(f.length === 0, 'no NEW person-given journal line, no row above its file, every lane\'s total only falls (scripts/fixtures/journal-names-debt.json)', f);
  ok(census.server > 100 && census.lines > 1000, `the census reads the hub's server side (${census.server} files, ${census.lines} journal call lines): a census that reads nothing finds nothing`, { server: census.server, lines: census.lines });

  // ── PLANTED CONTROLS (a census that can find nothing is no census: each built here at run time, judged by the same reader) ──
  const one = (src) => judgeText(src);
  const W = '`';
  ok(Object.keys(one(`console.warn(${W}[x] \${session.name}: held${W});\n`).hits).join() === 'conversation name/title' && Object.keys(one(`console.warn(${W}[x] \${session.id}: held${W});\n`).hits).length === 0,
    'PLANTED: a line naming a conversation by its name is a hit; the same line naming its id is none');
  const planted = {
    'conversation name/title': '${s.title}', 'machine name': '${h.name}', 'profile label': '${profile.label}', 'storage (account) name': '${account.name}',
    'a name looked up by id': '${nameOf(key)}', 'a person address': '${user.email}', 'Task Group title': '${group.title}',
    'channel conversation title': '${thread.title}', 'mount name': '${mount.name}', 'a folder a person chose': '${cwd}', 'an id built from an address': '${emailKey}',
  };
  const wrong = Object.entries(planted).filter(([field, v]) => !(one(`console.log(${W}[x] ${v}${W});\n`).hits[field] === 1));
  ok(wrong.length === 0 && Object.keys(planted).length === FIELDS.length, `PLANTED: each of the ${FIELDS.length} fields of the closed list, planted once, is counted in its field`, wrong);
  const idLines = ['${h.id}', '${profileId}', '${m.id}', '${account.id}', '${sessionId}'].filter((v) => Object.keys(one(`console.log(${W}[x] ${v}${W});\n`).hits).length);
  ok(idLines.length === 0, 'PLANTED: the ids of THE ID TABLE (a machine\'s, a profile\'s, a mount\'s, an account row\'s, a conversation\'s) are no hit', idLines);
  ok(one(`const hosts = create({ log: console });\nfunction f(h) {\n  this.log(${W}[hosts] \${h.name} gone${W});\n  log.warn(${W}[hosts] \${h.name} back${W});\n}\n`).hits['machine name'] === 2,
    'PLANTED: an INJECTED logger (this.log, log.warn) naming a machine is counted');
  ok(one(`const who = into.name || intoId;\nconsole.log(${W}[accounts] \${who}: merged${W});\n`).hits['storage (account) name'] === 1, 'PLANTED: ONE HOP — a bare name declared on one line from a person-given value is counted by that value');
  const blind = one(`function f(who) { console.log(${W}[x] \${who}: gone${W}); }\n`);
  ok(blind.unseen === 1 && Object.keys(blind.hits).length === 0, 'PLANTED: the BLIND SHAPE — a name-shaped value the census cannot follow is UNSEEN, counted, never green by silence');
  ok(Object.keys(one(`// console.log(${W}\${session.name}${W});\n`).hits).length === 0, 'PLANTED: a commented-out line is no journal line');
  const t0 = { rows: { 'bl-ci': { 'a.js': { 'machine name': 1 } } } }, R = { 'bl-ci': [[1, 0]] };
  const reds = [
    ['a file above its row', tableFindings({ files: { 'a.js': { hits: { 'machine name': 2 }, unseen: 0, at: ['machine name:1', 'machine name:2'], blind: [] } } }, t0, R)],
    ['a file with hits and no row', tableFindings({ files: { 'a.js': { hits: { 'machine name': 1 }, unseen: 0, at: [], blind: [] }, 'b.js': { hits: { 'mount name': 1 }, unseen: 0, at: ['mount name:3'], blind: [] } } }, t0, R)],
    ['a row above its cured file', tableFindings({ files: {} }, t0, R)],
    ['a ratchet that rises', tableFindings({ files: { 'a.js': { hits: { 'machine name': 1 }, unseen: 0, at: [], blind: [] } } }, t0, { 'bl-ci': [[1, 0], [2, 0]] })],
    ['an UNSEEN above its row', tableFindings({ files: { 'a.js': { hits: { 'machine name': 1 }, unseen: 1, at: [], blind: ['4'] } } }, t0, R)],
    ['a block of an unknown lane', tableFindings({ files: {} }, { rows: { 'bl-ci': {}, 'nobody': {} } }, { 'bl-ci': [[0, 0]] })],
  ];
  const quiet = reds.filter(([, f]) => f.length === 0).map(([w]) => w);
  ok(quiet.length === 0, 'PLANTED: the table reads red for a file above its row, a file with no row, a row above its cured file, a ratchet that rises, an UNSEEN above its row, a block of an unknown lane', quiet);
  ok(tableFindings({ files: { 'a.js': { hits: { 'machine name': 1 }, unseen: 0, at: [], blind: [] } } }, t0, R).length === 0, 'PLANTED: a table at its files\' counts reads green');
  report();
}
