#!/usr/bin/env node
// B-1747 (主开发 r6811 / r6852, lane bl-ci, 2026-12-01): THE TWO CENSUSES THE GUARD GENERATOR's IMPORT IS JUDGED AGAINST.
// scripts/guard-inline-helpers.mjs (applied by the integrator as a generated commit over scripts/*.mjs and scripts/lib/*.mjs) puts its
// import WHERE THE FILE's IMPORTS STAND, on a line of its own (importPlace): a blank line there is taken, else every later line
// moves by one. On the file's last code line (the release's place) test-writer-sweep's copy — which links what its OWN import
// lines name — never saw it, and the 2.369.427 hosted proof read it red. So:
//   ① EVERY SCRIPT IN THE GENERATOR's SCOPE THAT READS ITS OWN TEXT (a read or a copy of its own file: its URL, fileURLToPath of it,
//     __filename, argv[1], a name bound to its own path, or its own name inside the read's argument) has a ROW with its CLASSES,
//     each class a STATED CONSEQUENCE of the generated text. A self-reader with no row is RED BY NAME; a row no longer found is red.
//   ② EVERY FILE THAT CITES A LINE NUMBER of a script in that scope (`<name>.mjs:<n>`) has a row with its class (prose or a sample):
//     a citation of a line below a NEW import line reads one off. A citing file with no row is RED BY NAME.
//   CONTROLS: planted lines the rule must see (each spelling) and must not (another file read relative to this one; a script
//   excluding itself from a scope by name).
// The consequences are READ at the dry (主开发 r6852 point 6): the whole fast tier and every suite of ① at the generated tip.
// In-process: three `git grep` over the tracked texts, each by FIXED strings (the read calls, the self-bound names, the lines that
// may cite a script's line) — the citations are read from those lines here; nothing is read whole. Its search words are built
// in pieces, so this file reads as no self-reader. NOT SEEN (said): a read call split across lines, a path in a template literal,
// a name bound to its own path through another call (path.resolve), and a census that reads EVERY script, itself among them.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { gitEnvFrom } from './git-env.mjs';

const { ok, report } = checker();
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(REPO, 'scripts');
// the generator's own scope (guard-inline-helpers.mjs runTree): scripts/*.mjs and scripts/lib/*.mjs
const SCOPE = new Set([...fs.readdirSync(SCRIPTS).filter((f) => f.endsWith('.mjs')), ...fs.readdirSync(path.join(SCRIPTS, 'lib')).filter((f) => f.endsWith('.mjs')).map((f) => 'lib/' + f)]);
const SPEC = [':(glob)scripts/*.mjs', ':(glob)scripts/lib/*.mjs'];
const grep = (args, spec) => {
  try { return execFileSync('git', ['-C', REPO, 'grep', '-n', ...args, '--', ...spec], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'], env: gitEnvFrom(process.env) }); }
  catch (e) { if (e.status === 1) return ''; throw e; }   // 1 = nothing found
};
const rows = (out) => out.split('\n').filter(Boolean).map((l) => { const a = l.indexOf(':'), b = l.indexOf(':', a + 1); return { file: l.slice(0, a), line: Number(l.slice(a + 1, b)), text: l.slice(b + 1) }; });

// ── the rule (PURE): which read calls on a line read THIS file ─────────────────────────────────────────────────────────────
const CALLS = [['read', 'FileSync('], ['copy', 'FileSync('], ['cp', 'Sync('], ['read', 'File('], ['create', 'ReadStream(']].map((p) => p.join(''));
const IMU = ['import', 'meta', 'url'].join('.');
const SELF_ARGS = [`new URL(${IMU})`, `new URL(${IMU}).pathname`, `fileURLToPath(${IMU})`, '__filename', 'process.argv[1]', ['import', 'meta', 'filename'].join('.')];
/** the argument text of the call opening at i (balanced parentheses; quotes skipped) */
function argAt(text, i) {
  let d = 0, q = null;
  for (let k = i; k < text.length; k++) {
    const c = text[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '(') d++;
    else if (c === ')') { if (--d === 0) return text.slice(i + 1, k); }
  }
  return text.slice(i + 1);
}
/** does this line read or copy the file `rel` (scripts-relative) itself? `bound`: names its own text binds to its own path */
function readsItself(text, rel, bound = new Set()) {
  const base = rel.split('/').pop();
  for (const call of CALLS) {
    for (let i = text.indexOf(call); i !== -1; i = text.indexOf(call, i + 1)) {
      const arg = argAt(text, i + call.length - 1), first = arg.split(',')[0].trim();
      if (SELF_ARGS.includes(first) || bound.has(first)) return true;
      if (arg.includes(`'${base}'`) || arg.includes(`/${base}'`) || arg.includes(`"${base}"`) || arg.includes(`/${base}"`)) return true;
    }
  }
  return false;
}
const BIND_RE = new RegExp(`\\b(?:const|let|var)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*(?:fileURLToPath\\(${IMU.replace(/\./g, '\\.')}\\)|new URL\\(${IMU.replace(/\./g, '\\.')}\\))`, 'g');

// ── ① the self-readers ─────────────────────────────────────────────────────────────────────────────────────────────────────
const CLASSES = {
  imports: 'reads its OWN IMPORT LINES (a ^import match): the generated import opens a line of its own — seen (test-guard-inline-helpers ⑫ proves it with this very reader)',
  copies: 'copies ITSELF elsewhere: the copy carries the generated import — it resolves ./lib/check.mjs only where its own import lines are linked beside it',
  counts: 'COUNTS its own calls, asserts or bindings: the generator adds a guard statement on a helper\'s opening line and verdictOf / gateOf around conditions — no call is added or removed; a count by TEXT of a wrapped condition reads otherwise (read at the dry)',
  anchors: 'holds its own HEADINGS / ANCHORS once each (a heavy twin\'s §T check): the generator edits only a helper\'s opening line and a call\'s condition — an anchor spelling either reads otherwise (read at the dry)',
  slices: 'SLICES its own text between markers and judges what the slice names: its markers are comments or code heads the generator never edits',
  absence: 'its own text NEVER SPELLS a word: the generated text adds only verdictOf / gateOf and the import line — a census of such a word would see them',
  hash: 'HASHES its own bytes against the tree\'s blob: at the generated commit both are the generated bytes',
  table: 'reads its own TABLE lines to write them again: the import line is no table line',
  child: 'the read is a CHILD script\'s own (its text in a string), never this file\'s',
};
const SELF_READERS = {
  'ci.mjs': ['hash'],
  'gen-gh-grammar.mjs': ['table'],
  'lib/s3-sign-standin.mjs': ['hash'],   // B-b8a3: its own file stands for a program in the fence's legs (taken by the SHA-256 of its bytes): the sum and the file are read in the same breath
  'test-accounts-store-writer.mjs': ['anchors'],   // §T: the lines its heavy twin test-accounts-store-writer-kill holds (主开发 r13940)
  'test-app-system-chain.mjs': ['anchors'],
  'test-browser-builds.mjs': ['anchors'],
  'test-browser-geo-hold.mjs': ['anchors'],
  'test-browser-keeper.mjs': ['anchors'],
  'test-browser-login.mjs': ['anchors'],
  'test-browser-tabs.mjs': ['anchors'],
  'test-cache-bounds.mjs': ['anchors'],
  'test-channel-groups.mjs': ['anchors'],
  'test-channels-agent-cli.mjs': ['anchors'],
  'test-ci-gate.mjs': ['anchors'],
  'test-ci-heavy-queue.mjs': ['counts'],
  'test-ci-remote.mjs': ['absence'],
  'test-claude-steer-chrome.mjs': ['slices'],
  'test-claude-wrapper-queue.mjs': ['slices'],
  'test-cli-config-status-off-loop.mjs': ['anchors'],
  'test-cli-env.mjs': ['anchors'],
  'test-engine-distribution.mjs': ['anchors'],
  'test-fs-canary.mjs': ['anchors'],
  'test-index-journal.mjs': ['anchors'],
  'test-job-no-procfs.mjs': ['counts'],   // B-8e39 (r11763 (3)): its seam pin's positive control counts its own setProcRoot calls
  'test-ledger-rebuild.mjs': ['anchors'],
  'test-local-discovery-device.mjs': ['slices'],
  'test-loop-hold-live.mjs': ['counts'],
  'test-mount-store-writes.mjs': ['anchors'],
  'test-notify-retry.mjs': ['anchors'],
  'test-oauth-loopback.mjs': ['absence'],
  'test-peer-text-census.mjs': ['anchors'],
  'test-progress-archive.mjs': ['anchors'],   // §T: the lines its heavy twin test-progress-archive-imports holds (主开发 r13943)
  'test-record-clear-census-interp.mjs': ['slices'],   // r15698: its two tables' text, from the head to the closing brace: a key written twice
  'test-record-shape.mjs': ['counts'],
  'test-remote-save-equal.mjs': ['slices'],   // B-3972 unit 2 (主开发 r14503): ⓪ slices its stand-in rig between two comment markers and finds it the fast suite's, byte for byte
  'test-store-write-census-scenes.mjs': ['counts'],
  'test-store-write-census.mjs': ['anchors'],
  'test-stream-mac.mjs': ['anchors'],
  'test-subagent-transcript.mjs': ['anchors'],
  'test-tailnet-reach-chrome.mjs': ['counts'],
  'test-user-state-bounds.mjs': ['anchors'],
  'test-user-state-echo.mjs': ['anchors'],
  'test-vault-job-wrapper.mjs': ['child'],   // its CHILDHALF program, moved from test-vault-job.mjs verbatim (B-7e49 cut 5, record 2974; 主开发 r7907)
  'test-vault-job.mjs': ['child'],
  'test-writer-sweep.mjs': ['imports', 'copies', 'counts'],
};
console.log('① every script in the generator\'s scope that reads its own text, with its classes');
const reads = rows(grep(CALLS.flatMap((c) => ['-F', '-e', c]), SPEC)), binds = rows(grep(['-F', '-e', `fileURLToPath(${IMU})`, '-e', `new URL(${IMU})`], SPEC));
const boundOf = new Map();
for (const b of binds) for (const m of b.text.matchAll(BIND_RE)) { const rel = b.file.replace(/^scripts\//, ''); if (!boundOf.has(rel)) boundOf.set(rel, new Set()); boundOf.get(rel).add(m[1]); }
const found = new Map();
for (const r of reads) {
  const rel = r.file.replace(/^scripts\//, '');
  if (!SCOPE.has(rel) || !readsItself(r.text, rel, boundOf.get(rel) || new Set())) continue;
  if (!found.has(rel)) found.set(rel, []);
  found.get(rel).push(r.line);
}
const unclassed = [...found.keys()].filter((f) => !SELF_READERS[f]).sort(), gone = Object.keys(SELF_READERS).filter((f) => !found.has(f)).sort();
const badClass = Object.entries(SELF_READERS).filter(([, cs]) => !cs.length || cs.some((c) => !CLASSES[c])).map(([f]) => f);
ok(unclassed.length === 0, `① every self-reader has a row with its classes (${found.size} found)${unclassed.length ? ' — UNCLASSED: ' + unclassed.map((f) => `${f} (line ${found.get(f).join(', ')})`).join(' · ') : ''}`, unclassed);
ok(gone.length === 0, `① every row is still a self-reader${gone.length ? ' — NO LONGER FOUND (take its row out): ' + gone.join(', ') : ''}`, gone);
ok(badClass.length === 0 && Object.keys(CLASSES).every((c) => Object.values(SELF_READERS).some((cs) => cs.includes(c))), `① every row's classes are of the closed list, and every class has a row (${Object.keys(CLASSES).join(', ')})`, badClass);
ok(found.size >= 30, `① the census is not vacuous: ${found.size} self-readers in ${SCOPE.size} scripts`);
for (const [c, why] of Object.entries(CLASSES)) console.log(`    ${c} (${Object.entries(SELF_READERS).filter(([, cs]) => cs.includes(c)).length}): ${why}`);

// ── the rule's CONTROLS: planted lines it must see, and must not ───────────────────────────────────────────────────────────
{
  const [R, C2] = CALLS;
  const sees = [
    `const here = fs.${R}new URL(${IMU}), 'utf8');`,
    `const here = fs.${R}fileURLToPath(${IMU}), 'utf8');`,
    `const t = fs.${R}new URL(${IMU}).pathname, 'utf8');`,
    `fs.${C2}new URL(${IMU}), copy);`,
    `const me = fs.${R}path.join(REPO, 'scripts/z-planted.mjs'), 'utf8');`,
    `const me = fs.${R}SELF_PATH, 'utf8');`,
    `const t = await fs.promises.${['read', 'File('].join('')}new URL(${IMU}), 'utf8');`,
    `const s = fs.${['create', 'ReadStream('].join('')}fileURLToPath(${IMU}));`,
    `const f = fs.${R}${['import', 'meta', 'filename'].join('.')}, 'utf8');`,
  ];
  const misses = [
    `const other = fs.${R}new URL('../src/x.js', ${IMU}), 'utf8');`,
    `const scope = files.filter((f) => f !== 'scripts/z-planted.mjs' && fs.${R}f, 'utf8').includes('x'));`,
    `const twin = fs.${R}path.join(REPO, 'scripts/z-planted-twin.mjs'), 'utf8');`,
  ];
  const seen = sees.map((t) => readsItself(t, 'z-planted.mjs', new Set(['SELF_PATH']))), missed = misses.map((t) => readsItself(t, 'z-planted.mjs', new Set(['SELF_PATH'])));
  ok(seen.every(Boolean), `CONTROL: the rule sees each spelling of a self-read (its URL, fileURLToPath, .pathname, a copy, its own name in the read, a bound name) — ${seen.map(String).join(' ')}`);
  ok(missed.every((x) => !x), `CONTROL: the rule passes another file read relative to this one, a script excluding itself by name, a twin's name — ${missed.map(String).join(' ')}`);
  const binder = `const SELF_PATH = fileURLToPath(${IMU});`;
  ok([...binder.matchAll(BIND_RE)].map((m) => m[1]).join() === 'SELF_PATH', 'CONTROL: a name bound to its own path is read as such');
}

// ── ② what cites a script's line number ────────────────────────────────────────────────────────────────────────────────────
console.log('② every file that cites a line number of a script in the generator\'s scope');
const CITE_CLASSES = {
  prose: 'a person reads it: a citation of a line below a NEW import line reads one off — the dry names every file whose import took a new line',
  sample: 'a sample of a report\'s text, read by no rule',
};
const CITERS = {
  'docs/changelog-engineering.md': 'prose',
  'docs/design-communication-panel.md': 'prose',
  'docs/design-communication-panel.zh.md': 'prose',
  'docs/design-decision-api.zh.md': 'prose',
  'docs/design-gear-menu-hierarchy.md': 'prose',
  'docs/design-harness-features.md': 'prose',
  'docs/design-harness-settings.zh.md': 'prose',
  'docs/kb-bugfix-invariants.md': 'prose',
  'docs/kb-file-structure.md': 'prose',
  'scripts/test-jobs-memory-scopes.mjs': 'prose',   // a comment citing a line of scripts/lib/stop-scenes.mjs
};
// `<name>.mjs:<n>` and `<name>.mjs, line <n>`: the lines are found by FIXED strings (a pattern over the docs read 10 s on the test
// machine), the citations read from them here
const CITE_RE = /([a-z0-9-]+\.mjs)(?::|, line )\d+/g;
const citesIn = (text) => [...String(text).matchAll(CITE_RE)].map((m) => m[1]);
const isMachine = (f, cls) => (/\.json$/.test(f) || f.startsWith('scripts/fixtures/')) && cls !== 'sample';   // a fixture or a JSON a rule reads
const citeLines = rows(grep(['-F', '-e', ['.mjs', ':'].join(''), '-e', ['.mjs', ', line '].join('')], ['docs', 'scripts', 'src', 'CLAUDE.md']));
const citing = new Map();
for (const c of citeLines) for (const m of c.text.matchAll(CITE_RE)) {
  const name = m[1];
  if (!SCOPE.has(name) && !SCOPE.has('lib/' + name)) continue;
  if (!citing.has(c.file)) citing.set(c.file, new Set());
  citing.get(c.file).add(m[0]);
}
const unclassedC = [...citing.keys()].filter((f) => !CITERS[f]).sort(), goneC = Object.keys(CITERS).filter((f) => !citing.has(f)).sort();
const machine = [...citing.keys()].filter((f) => isMachine(f, CITERS[f]));
ok(citesIn(['ci', 'mjs:12'].join('.')).join() === 'ci.mjs' && citesIn(['see ci', 'mjs, line 12 and lib/x', 'mjs:3'].join('.')).join() === 'ci.mjs,x.mjs' && citesIn(['a', 'mjs) not', 'mjs:x'].join('.')).length === 0 && isMachine('scripts/fixtures/x.json', 'prose') && isMachine('docs/x.json', 'prose')
   && !isMachine('scripts/fixtures/x.json', 'sample') && !isMachine('docs/kb.md', 'prose') && !isMachine('scripts/test-x.mjs', 'prose'),
  'CONTROL ②: both citation forms read as the cited script; a fixture or a JSON citing a line is machine-read unless it is a sample; a doc or a script\'s comment is prose');
ok(unclassedC.length === 0, `② every file citing a script's line has a row (${citing.size} files, ${[...citing.values()].reduce((n, s) => n + s.size, 0)} citations)${unclassedC.length ? ' — UNCLASSED: ' + unclassedC.map((f) => `${f} (${[...citing.get(f)].slice(0, 3).join(', ')})`).join(' · ') : ''}`, unclassedC);
ok(goneC.length === 0, `② every row still cites one${goneC.length ? ' — NO LONGER CITING (take its row out): ' + goneC.join(', ') : ''}`, goneC);
ok(machine.length === 0, `② no machine-read file keys a script's line (a fixture or a script that would read one off after a moved line)${machine.length ? ': ' + machine.join(', ') : ''}`, machine);
ok(Object.values(CITERS).every((c) => CITE_CLASSES[c]), '② every row\'s class is of the closed list (prose, sample)');
for (const [c, why] of Object.entries(CITE_CLASSES)) console.log(`    ${c} (${Object.values(CITERS).filter((x) => x === c).length}): ${why}`);
report();
