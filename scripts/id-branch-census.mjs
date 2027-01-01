#!/usr/bin/env node
// LITERAL-ID BRANCH CENSUS (lane dc-ratchet, 2026-10-04 — the RATCHET of the decoupling review, rv-harnesses T18).
// The owner's standard: a harness / channel vendor / display backend / browser provider / plugin is ONE file
// (or folder) + ONE registration line, and the core gates on DECLARED rows, never on an id. This census counts,
// per family and per file OUTSIDE the family's owner, the lines that branch on a quoted member id. The counts are
// pinned in scripts/fixtures/id-branch-baseline.json ({family: {file: count}}, written 2026-10-04 from master
// 8d934bb1); test-architecture §78 is RED when a file rises above its baseline (a new branch) and RED when one
// falls below it (the lane that removed a branch lowers the baseline in the same commit — `node
// scripts/id-branch-census.mjs --lower` writes min(baseline, now) and never raises a row).
//
// A BRANCH LINE (one count per line per family, however many ids it names) is a code line (comment-only lines
// are skipped) that carries one of:
//   compare  [!=]==? 'id'  or  'id' [!=]==?           x === 'claude', 'xpra' !== stream
//   case     case 'id':                               a switch arm
//   key      ^ / { / , then id or 'id' then a single :  a DISPATCH MAP keyed by ids ({ claude: …, codex: … }) —
//            only when the same object (the same line, or the sibling keys at the same indent inside the block)
//            carries a SECOND id of the family; a lone { shell: true } / { agents: 0 } / { chromium: '146…' } is a
//            property that happens to share a member's name, not a map keyed by members
// Quotes may be ' " or a backtick. NOT counted (named so nobody re-litigates): .includes(['a','b']) sets,
// || 'claude' defaults, ids inside strings / URLs / labels, ternary arms (? 'a' : 'b').
// SCOPE: tracked + untracked-not-ignored src/** · server.js · data/bin/** code (.js .mjs .cjs, extensionless
// CLIs), minus the i18n dictionaries; scripts/ (the tests) are not the core.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
// lane chat-needs-you-card (amendment 1 — the owner's registry law): the For-you ACTION TYPES are the registry's rows
const FORYOU_TYPES = createRequire(import.meta.url)('../src/foryou-actions.js').ROWS.map((r) => r.type);

export const FAMILIES = {
  harness: { ids: ['claude', 'codex', 'opencode', 'antigravity', 'acp', 'shell'], owners: [{ dir: 'src/harnesses/' }, { dir: 'src/adapters/' }] },
  channel: { ids: ['lark', 'slack', 'gmail', 'fake', 'agents'], owners: [{ dir: 'src/channels/' }] },
  display: { ids: ['xpra', 'vnc', 'desktop-singleton', 'x11vnc'], owners: [{ file: 'src/desktop-backends.js', table: /^const DISPLAY_BACKENDS\s*=/m }] },
  browser: { ids: ['chromium', 'agent-browser'], owners: [{ file: 'src/browser-switch.js' }, { file: 'src/browser-profiles.js', table: /^const PROVIDERS\s*=/m }] },
  plugin: { ids: ['tailscale', 'frp'], owners: [{ dir: 'src/plugins/' }, { file: 'src/plugin-settings.js', table: /^const PLUGIN_SETTINGS\s*=/m }] },   // lane dc-plugins: a member = src/plugins/<id>.js + one index line
  // lane dc-apps-rows (2026-10-04, rv-desktop-apps F-A1): an app KIND is its own file in src/app-kinds/ + one index line (lane dc-app-kinds; the generic words
  // source / remove / search / move are kinds too, but every other family's code says them — only the kind-only ids count)
  appkind: { ids: ['apt', 'deb', 'appimage', 'uv-tool', 'npm', 'installer'], owners: [{ dir: 'src/app-kinds/' }] },
  // lane dc-mount-providers (rv-server M6): a storage provider is src/mount-providers/<id>.js + one index line
  mount: { ids: ['s3', 'drive', 'gmail', 'onedrive', 'cloud', 'webdav', 'vibespace', 'sftp', 'rclone', 'cephfs'], owners: [{ dir: 'src/mount-providers/' }] },
  // lane chat-needs-you-card (amendment 1): a For-you ACTION TYPE is ONE row of src/foryou-actions.js — every other line that
  // branches on a quoted type is counted; the ratchet lets the count only fall (a new surface reads the registry's fields)
  foryou: { ids: FORYOU_TYPES, owners: [{ file: 'src/foryou-actions.js' }] },
  // B-cfe6 (window-restore-hook): a window KIND is ONE registration (src/lib/window-types.js registerWindowType: its icon, its replay, its
  // layout capture and restore rows) — counted in src/lib/layout.js only (`files`: the family's scope; the kinds' own names are common
  // words elsewhere), where the literal type branches left (the presets' match keys, the few chat / terminal reads outside capture and
  // restore — B-cfe6 slice 2 moved those two kinds' capture and restore onto their rows: 25 → 19; B-b7c3: the preset load knows an open
  // conversation window by the capture's identity, a chat's too: 19 → 18) only fall
  wintype: { ids: ['terminal', 'chat', 'files', 'editor', 'viewer', 'hex-viewer', 'browser', 'stage-placeholder'], owners: [{ file: 'src/lib/window-types.js' }], files: /^src\/lib\/layout\.js$/ },
};

// FALSE POSITIVES — a line the regexes match that is not a branch on a family member. Each row: the family, the
// file, a regex over the line, and WHY it is not a member branch. Keep the reasons honest: a row here is a line
// the ratchet no longer sees.
export const ALLOW = [
  { family: 'harness', file: /^src\/codex-message-manager\.js$/, line: /\bn === 'shell'/, reason: 'Codex\'s own tool name (exec / shell / local_shell → bash), not the shell harness' },
  { family: 'appkind', file: /^src\/browser-profiles\.js$/, line: /t\.phase === 'npm'/, reason: 'the browser install\'s npm STEP (its progress phase), not the npm app kind' },
  { family: 'appkind', file: /^src\/command-words\.js$/, line: /^const (?:INSTALL|RUN)_VERBS = Object\.freeze\(\{/, reason: 'a shell command\'s PROGRAM (the first word of a permission request\'s command line — `npm install`, `apt install`), worded for the card; not the npm / apt app kinds (lane door-healthy-chat)' },
  { family: 'mount', file: /^src\/machine-mounts\.js$/, line: /rclone !== 'rclone'/, reason: 'the rclone BINARY resolved off PATH (the bare name = none found), not the rclone storage provider' },
  { family: 'channel', file: /^src\/lib\/(?:manage-agents|sidebar-rail)\.js$/, line: /_activeTab\s*[!=]==?\s*'agents'/, reason: 'the sidebar rail\'s Agents tab, not the agents channel vendor' },
  // lane dc-harness-tail (2026-10-05)
  { family: 'harness', file: /^src\/acp-message-manager\.js$|^src\/server\/stdout\/acp-events\.js$|^src\/said-journal\.js$/, line: /\.type [!=]== 'acp'/, reason: 'the ACP wrapper journal\'s FRAME type (data/bin/acp-wrapper.js and agy-wrapper.js write {type:\'acp\'}), not the acp harness id' },
  { family: 'harness', file: /^src\/local-index\.js$/, line: /rec\.type === 'acp'/, reason: 'lane human-cli: the ACP wrapper journal\'s FRAME type ({type:\'acp\'} — data/bin/acp-wrapper.js / agy-wrapper.js), the record family the person\'s CLI renders — not the acp harness id' },
  { family: 'foryou', file: /^public\/card\.html$/, line: /const vroute = \(type, rid\) => \(type === 'secret-request' \? V \+/, reason: 'B-3dc8 U3: the one-card page\'s ONE dispatch line — the vault page row\'s own answer door; test-foryou-actions-census pairs every `page: true` row of src/foryou-actions.js to exactly this branch (a row without it, or it without a row, is red)' },
  { family: 'foryou', file: /^src\/lib\/xpra-client\.js$/, line: /case 'setting-change':/, reason: 'lane setting-doors pick 2: the xpra PROTOCOL\'s own packet name (the server\'s setting-change packet, ignored like ping_echo), not the For-you action type' },
  { family: 'harness', file: /^server\.js$/, line: /console\.log\(`\s*dtach: /, reason: 'the boot log line naming the resolved CLI paths (ids inside a template string, not keys)' },
];

// EXEMPT — a DECLARED registry / table / oracle keyed by member ids BY DESIGN (lane dc-harness-tail, 2026-10-05): its
// rows ARE the members' declarations, so the ratchet counts the real branches only. Each row: the family, the file,
// the table it covers (a regex for the table's first line; no table = the whole file) and WHY. The census prints every
// row with the lines it covers; test-architecture §78 reds a row whose table is gone or that covers nothing (a dead
// exemption would hide a new branch).
export const EXEMPT = [
  { family: 'harness', file: 'src/backend-caps.js', table: /^const BACKEND_CAPS\s*=/m, reason: 'THE caps registry — one declared row per built-in harness (a contributed one arrives through register())' },
  { family: 'harness', file: 'src/waits-as-typed.js', table: /^const WAITS\s*=/m, reason: 'B-b79a: how a mode reaches the program behind each chat wrapper whose messages wait — one declared row a wrapper, which takes its own by name; no line of the rule asks which it is' },
  { family: 'harness', file: 'src/harness-settings.js', table: /^const HARNESS_SETTINGS\s*=/m, reason: 'the declared per-harness settings tables (design-harness-settings §2) — the descriptor joins its own by identity' },
  { family: 'harness', file: 'src/harness-settings-words.js', table: /^const HARNESS_SETTINGS_WORDS\s*=/m, reason: 'B-82b8: the WORDS of those tables (a person\'s — the device bundle never loads them), keyed by the same ids' },
  { family: 'harness', file: 'src/harness-settings-words.js', table: /^const PERMISSION_MODE_WORDS\s*=/m, reason: 'the words of each permission mode, one table for every door a person meets one at — one declared row per agent program, keyed by the same ids' },
  { family: 'harness', file: 'src/harness-settings-words.js', table: /^const OWN_MODE\s*=/m, reason: 'which programs\' own permission setting is told before a start, and by what it is read — one declared row per agent program, keyed by the same ids' },
  { family: 'harness', file: 'src/lib/agent-meta.js', table: /^export const BACKEND_META\s*=/m, reason: 'the client META registry — the descriptor rows mirrored key for key (test-harness-contract deep-compares)' },
  { family: 'harness', file: 'src/record-shape.js', reason: 'the transcript-record SCHEMA ORACLE per harness:carrier:shape — naming the harness whose record shape it states is its job' },
  { family: 'harness', file: 'src/server/cli-env.js', table: /^const AVAILABLE_MODELS\s*=/m, reason: 'the /api/available-models seed table (the model list a harness offers before its own source answers)' },
  // lane harness-add-census (2026-10-20): the family's id list is itself a FENCE scripts/harness-fences.mjs derives — antigravity joined it, and the two client
  // tables its rows had never counted are declared here (the ratchet's baseline fell to 0 for both: `--lower`)
  { family: 'harness', file: 'src/lib/app.js', table: /^const BACKEND_SESSION_OPTIONS\s*=/m, reason: 'the per-harness session options (models / effort) the New Session dialog offers — one declared row per chat harness' },
  { family: 'harness', file: 'src/start-ticks.js', table: /^const BRINGS_BACK\s*=/m, reason: 'row B-604a: the words that bring an older conversation back, for the New Session form alone, one row per program that has such words; the start asks the adapter itself, and test-start-ticks holds this table to every registered adapter\'s own answer' },
  { family: 'harness', file: 'src/team-ceiling.js', table: /^const MODES\s*=/m, reason: 'row B-5418: what each permission mode lets run with nobody asked, by the vendor\'s own words — one declared row per program, the one without an agent too; no line of the rule asks which it is' },
  { family: 'harness', file: 'src/team-approval.js', table: /^const LIST\s*=/m, reason: 'row B-5418: by which field of its request each program names a step, and which steps its lead may say yes to — one declared row per program; one without a row goes to the person' },
  { family: 'harness', file: 'src/team-approval.js', table: /^const PLAIN\s*=/m, reason: 'row B-5418: the fields of a request that say nothing of why it asks, in each program\'s own words; any other one sends it to the person' },
  { family: 'harness', file: 'src/lib/permission-mode-labels.js', reason: 'the permission-mode WORDS per harness (the values a CLI takes, in plain words) — each harness\'s vocabulary is declared here, not branched on' },
];

const BRANCH = (ids) => {
  const I = ids.map((s) => s.replace(/[-]/g, '\\-')).join('|');
  const Q = '([\'"`])';
  return [
    new RegExp(`[!=]==?\\s*${Q}(?:${I})\\1`), new RegExp(`${Q}(?:${I})\\1\\s*[!=]==?`),
    new RegExp(`\\bcase\\s+${Q}(?:${I})\\1\\s*:`),
  ];
};
export const PATTERNS = Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, BRANCH(f.ids)]));
const KEY = (ids) => new RegExp(`(?:^|[{,])\\s*(['"]?)(${ids.map((s) => s.replace(/[-]/g, '\\-')).join('|')})\\1\\s*:(?!:)`, 'g');
export const KEYS = Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, KEY(f.ids)]));
const keyIds = (fam, ln) => new Set([...ln.matchAll(KEYS[fam])].map((m) => m[2]));
// B-2c31: a line counts only through a PATTERN (a member id quoted whole) or a key (`id:` / `'id':`) — a text with neither
// shape of any of a family's ids has no line of that family, and its lines are not read for it (8 families × every line of src)
const CANDIDATE = Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => { const I = f.ids.map((s) => s.replace(/[-]/g, '\\-')).join('|'); return [k, new RegExp(`(['"\`])(?:${I})\\1|(?:${I})['"]?\\s*:`)]; }));
const indentOf = (ln) => ln.match(/^\s*/)[0].length;
// a key line is a dispatch-map entry when its object holds a second member id as a key
function dispatchKey(fam, L, i) {
  const here = keyIds(fam, L[i]);
  if (!here.size) return false;
  if (here.size > 1) return true;
  const ind = indentOf(L[i]), seen = new Set(here);
  for (const dir of [-1, 1]) {
    for (let j = i + dir; j >= 0 && j < L.length && Math.abs(j - i) < 400; j += dir) {
      if (!L[j].trim()) continue;
      const d = indentOf(L[j]);
      if (d < ind) break;
      if (d === ind) for (const id of keyIds(fam, L[j])) seen.add(id);
    }
  }
  return seen.size > 1;
}

export function scopeFiles(repo) {
  const out = execFileSync('git', ['-C', repo, 'ls-files', '--cached', '--others', '--exclude-standard', 'src', 'server.js', 'data/bin'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  return [...new Set(out.split('\n').filter(Boolean))].filter((f) => (/\.(?:c|m)?js$/.test(f) || /^data\/bin\/[^./]+$/.test(f))
    && !/^src\/lib\/i18n-[a-z]+\.js$/.test(f) && f !== 'src/lib/build-version.js' && fs.existsSync(path.join(repo, f))).sort();
}

// the [first, last] 1-based line span of a balanced { … } / [ … ] block that starts at `re`; `skipComments` (the
// EXEMPT rows' tables, whose essays say "harness's") steps over // and /* */ comments so an apostrophe there is no quote
export function tableSpan(text, re, { skipComments = false } = {}) {
  const m = re.exec(text);
  if (!m) return null;
  let i = m.index + m[0].length, d = 0, opened = false, q = null;
  for (; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (skipComments && c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) { const end = text[i + 1] === '/' ? '\n' : '*/'; const k = text.indexOf(end, i + 2); i = k < 0 ? text.length : k + end.length - 1; continue; }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if (c === '{' || c === '[' || c === '(') { d++; opened = true; } else if (c === '}' || c === ']' || c === ')') { d--; if (opened && d <= 0) break; }
  }
  const lineOf = (k) => text.slice(0, k).split('\n').length;
  return [lineOf(m.index), lineOf(i)];
}

const ownerOf = (fam, f) => FAMILIES[fam].owners.find((o) => (o.dir && f.startsWith(o.dir)) || o.file === f);

// census(repo, { read }) → { counts: {family: {file: n}}, lines: {family: [{file, line, text}]}, allowed: {family: n}, owners,
//   exempt: {family: [{file, span, lines, reason}]} }
// `read` lets a negative control hand in a planted text for one file.
export function census(repo, { read = (f) => fs.readFileSync(path.join(repo, f), 'utf8'), files = scopeFiles(repo) } = {}) {
  const counts = {}, lines = {}, allowed = {}, owners = {}, exempt = {};
  for (const fam of Object.keys(FAMILIES)) { counts[fam] = {}; lines[fam] = []; allowed[fam] = 0; owners[fam] = []; exempt[fam] = []; }
  for (const f of files) {
    let text; try { text = read(f); } catch { continue; }
    if (!text) continue;
    const L = text.split('\n');
    for (const fam of Object.keys(FAMILIES)) {
      if (FAMILIES[fam].files && !FAMILIES[fam].files.test(f)) continue;   // a family scoped to its files (B-cfe6: wintype)
      const own = ownerOf(fam, f);
      let span = null;
      if (own) {
        if (!own.table) { const o = own.dir || f; if (!owners[fam].includes(o)) owners[fam].push(o); continue; }
        span = tableSpan(text, own.table);
        owners[fam].push(span ? `${f}:${span[0]}-${span[1]}` : `${f} (table NOT FOUND)`);
      }
      const ex = EXEMPT.filter((e) => e.family === fam && e.file === f).map((e) => ({ e, span: e.table ? tableSpan(text, e.table, { skipComments: true }) : [1, L.length], n: 0 }));
      if (CANDIDATE[fam].test(text)) L.forEach((ln, i) => {
        if (span && i + 1 >= span[0] && i + 1 <= span[1]) return;
        const t = ln.trim();
        if (!t || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        if (!PATTERNS[fam].some((re) => re.test(ln)) && !dispatchKey(fam, L, i)) return;
        if (ALLOW.some((a) => a.family === fam && a.file.test(f) && a.line.test(ln))) { allowed[fam]++; return; }
        const x = ex.find((r) => r.span && i + 1 >= r.span[0] && i + 1 <= r.span[1]);
        if (x) { x.n++; return; }
        counts[fam][f] = (counts[fam][f] || 0) + 1;
        lines[fam].push({ file: f, line: i + 1, text: t.slice(0, 160) });
      });
      for (const r of ex) exempt[fam].push({ file: f, span: r.span, lines: r.n, reason: r.e.reason });
    }
  }
  return { counts, lines, allowed, owners, exempt };
}

// judge(baseline, counts) → { rises: [{family, file, base, now}], falls: [...] }
export function judge(baseline, counts) {
  const rises = [], falls = [];
  for (const fam of new Set([...Object.keys(baseline), ...Object.keys(counts)])) {
    const b = baseline[fam] || {}, c = counts[fam] || {};
    for (const f of new Set([...Object.keys(b), ...Object.keys(c)])) {
      const base = b[f] || 0, now = c[f] || 0;
      if (now > base) rises.push({ family: fam, file: f, base, now });
      else if (now < base) falls.push({ family: fam, file: f, base, now });
    }
  }
  return { rises, falls };
}

export const total = (byFile) => Object.values(byFile || {}).reduce((a, b) => a + b, 0);

// `--lower`: write min(baseline, now) per row (a zero row is dropped); NEVER raises a row — a rise is fixed in
// the code (or, for a genuine false positive, an ALLOW row with its reason), not by editing the baseline.
export function lowered(baseline, counts) {
  const out = {};
  for (const fam of Object.keys(baseline)) {
    out[fam] = {};
    for (const [f, n] of Object.entries(baseline[fam])) { const m = Math.min(n, (counts[fam] || {})[f] || 0); if (m > 0) out[fam][f] = m; }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const BASE = path.join(repo, 'scripts/fixtures/id-branch-baseline.json');
  const { counts, lines, exempt } = census(repo);
  if (process.argv.includes('--write-initial')) {
    if (fs.existsSync(BASE)) { console.error('baseline exists — use --lower'); process.exit(1); }
    fs.writeFileSync(BASE, JSON.stringify(counts, null, 1) + '\n');
  } else if (process.argv.includes('--lower')) {
    fs.writeFileSync(BASE, JSON.stringify(lowered(JSON.parse(fs.readFileSync(BASE, 'utf8')), counts), null, 1) + '\n');
  } else if (process.argv.includes('--seed-family')) {
    // a NEW family's first counts (lane chat-needs-you-card: the foryou family) — refused for a family the baseline has
    const fam = process.argv[process.argv.indexOf('--seed-family') + 1], base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
    if (!FAMILIES[fam] || base[fam]) { console.error(`--seed-family ${fam}: ${!FAMILIES[fam] ? 'no such family' : 'the baseline has it — use --lower'}`); process.exit(1); }
    base[fam] = counts[fam]; fs.writeFileSync(BASE, JSON.stringify(base, null, 1) + '\n');
  } else if (process.argv.includes('--lines')) {
    for (const [fam, rows] of Object.entries(lines)) for (const r of rows) console.log(`${fam}\t${r.file}:${r.line}\t${r.text}`);
  }
  for (const fam of Object.keys(counts)) console.log(`${fam}: ${total(counts[fam])} lines in ${Object.keys(counts[fam]).length} files`);
  for (const [fam, rows] of Object.entries(exempt)) for (const r of rows) console.log(`  EXEMPT ${fam}\t${r.file}${r.span ? ':' + r.span.join('-') : ' (table NOT FOUND)'}\t${r.lines} lines — ${r.reason}`);
}
