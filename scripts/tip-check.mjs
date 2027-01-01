#!/usr/bin/env node
// THE ONE CHECK BEFORE A TIP IS HANDED OVER (主开发 r15196, lane bl-tests-a, 2026-12-22).
//
//   nice -n 19 node scripts/tip-check.mjs --base=<sha>     the tree this script stands in, as it is now, against <sha>
//   … --tree=<dir>                                          another checkout, read with this script's table (the proof's road)
//   … --whole                                               every check over the whole tree (slower; the small world's own control)
//   … --most=<seconds>                                      its bound (450), in its own processor time: a busy machine cuts nothing. The pins
//                                                           are read first, then the checks, the widest last; what is left is named
//                                                           (parts D and N are read whole between the two and are not counted in it)
//
// Why: in four days 491 tips were gated; of 185 with a red, 101 had a census or a pin red — a row or a quoted line that had not moved
// with the code — and 35 had nothing else. Each of those is a certain red that a reading of the diff can name before the gate is asked.
// Six parts, one page:
//   A  THE TABLES: the suites' own checks (TABLES below, each named by its words), read by scripts/lib/suite-slice.mjs — the suite's own
//      lines over the tree, in a read-only world; no suite runs, no rule is written twice; what a line says is what the gate would say
//   B  THE PINS: every text and every regular expression a suite holds that the diff takes out of the file it names — gone, or standing
//      another number of times where the suite counts it (a split's length, a match's length, an anchor that must stand once)
//   S  THE SECRETS: the push guard's own reading (scripts/secret-scan.mjs, scanRange) of every commit of the range and of what is not
//      committed yet: a shape in the first commit is published with it, whatever the tip holds (r15432)
//   D  THE ANSWERS THAT COME LATER NOW (scripts/lib/late-replies.mjs): a function of the range began to answer with a promise, and a call of it,
//      in a suite, a script or a product file, goes on reading the answer in place: the suites that run on one machine alone are read too (r18323)
//   N  ONE NAME TWICE IN ONE PLACE (scripts/lib/named-twice.mjs): a key of one object literal, a member of one class, a function of one body, that stands
//      once more in a changed script than at the base: the later replaces the earlier without a word (r19318: two lanes had put a line of one name into a table)
//   C  NOT READ, by name: a check whose reading needs what the read-only world refuses, and what this script never reads
// A suite names a product file itself, or by a constant it imports from a module of scripts/ (ROAD of lib/bridge-world.mjs): that one step is
// followed (r15460: an anchor of test-answer-road stood twice, and nobody asked that suite).
// RUN FIRST is a hint and no part of the verdict: the fast suites with no row here that search the source for a word this diff brings into a
// file or takes out of one (r15432: a list of files a changed one has to stand in).
// It starts nothing but git's questions and writes nothing. A find is a hint, the gate stays the judge.
// Exit 0: clean, and everything it can read of this diff was read; 1: finds; 2: no reading at all; 3: no find, but a part was NOT READ — the
// last line says how much and names the first ones (r15312: a cut reading once ended with the word CLEAN, and seven reds stood behind it).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readOnlyWorld, UNSAID } from './lib/suite-slice.mjs';
import { scanRange, scanText, allowRulesFrom, ALLOW_FILE, FIXTURE_RULE } from './secret-scan.mjs';
import { lateReplies } from './lib/late-replies.mjs';
import { namedTwice } from './lib/named-twice.mjs';

const acorn = createRequire(import.meta.url)('acorn');
const HERE = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const CODE = /^(?:src\/|server\.js$|data\/bin\/)/, SRC = /^(?:src\/|server\.js$)/, SCRIPTS = /^scripts\/.*\.(?:mjs|js|cjs|json)$/, DOCS = /^(?:docs\/|CLAUDE\.md$|package\.json$)/, ANY = /./;
const either = (...rs) => ({ test: (f) => rs.some((r) => r.test(f)) });
/** test-architecture's own sections, a row each: [the changed files that can move it, its words …]. */
const SECTIONS = [
  [CODE, 'imports nothing but pure', 'never reaches up (', 'pulls only shared/pure/device', 'over the wire only', 'a header that says «imports nothing»'], [CODE, '§48b no assignment'],
  [CODE, 'server-side private methods are defined'], [ANY, 'TRACKED file carries a NUL byte'], [CODE, '44d no retired key is read', '§52a every executable', 'string literals never', 'string literals (route'],
  [CODE, '(a) every process-table', '(a) no dead allowlist', 'in-scope file requires', 'sweep fact resolves'], [CODE, 'spells a harness id into a settings read'], [CODE, '46d every declared spawn row'],
  [SCRIPTS, '§47h EVERY CHROME'], [SCRIPTS, '§50 every real-CLI', '§50b every real'], [SCRIPTS, '§51 no script writes'], [/^\.gitignore$/, '§51 .gitignore hides'], [DOCS, '§52b docs/agent/*.md never'], [CODE, '§53 the 16-grid', '§53 the 24-grid', '§53 its consumers'],
  [CODE, '§54a the memory', '§54a …and the RSS-sum', 'askers are the three keepers', '§54b no report-only', '§54b the park map'], [SCRIPTS, '§55 every such'], [SCRIPTS, '§56 no suite pins'],
  [SCRIPTS, '§57 every server.js', '§57d every script', '§57d a row whose', '§57d a row that says «names its', '§57d a row that says «names ONE', '§57b every server-booting', 'calls or imports an old rooted'],
  [CODE, '§58 every icon'], [CODE, '§59a no document/window-level', '§59a every allow-list', '§59b every document-level'], [CODE, '§62 every .focusWindow(', 'file re-opens through .revealWindow('],
  [CODE, '§66a allowExit has', '§66b agentdMintDialPair is'], [CODE, '§64 only the engine'], [CODE, '§67 no module outside'], [SCRIPTS, '§68 no suite reads'], [CODE, '§68 src/ + server.js', '§68 data/bin reads'],
  [CODE, '§69a a package', '§69b the root-script', '§69c their argv', '§69d no direct'], [CODE, '§70 THE SCOPE:'], [CODE, '§71 no compare'], [CODE, '§72 every row is'], [CODE, 'no usage database, its worker'],
  [SCRIPTS, '§75 every old-object git read sits', 'every CLOCK_JUDGES row is still found'], [CODE, '§DB1 no file outside'], [SCRIPTS, 'each hands its children a private'], [CODE, 'KIND_VENDOR table, the fence'],
  [CODE, 'client billing words / backend labels'], [SCRIPTS, 'no new own picker', '§81d every debt'], [SCRIPTS, 'is in a tier or EXCLUDED', 'every listed suite has a'], [CODE, '§83 no shared channel file spells a vendor'],
  [SCRIPTS, 'every keepScratch caller', 'every raw /tmp/vs-* mint', 'no EXEMPT row outlives its leak'], [CODE, 'branch outside the agents module'], [CODE, '§89 every hub upgrade'], [CODE, '§92 no other agent'],
  [CODE, 'callers are EXACTLY the twelve sink writers', '§93 the filers'], [CODE, '§95 no child_process'],
  [CODE, '§99 the agent CLIs', '§99 no agent CLI', '§99 every CLI that', 'CLI list calls through it', '§99 every EXEMPT99'], [CODE, 'tracked files under'],
  [CODE, 'hold no hand-written membership test', 'no reader of the old fields over', '§97 (b) no dead', 'door write sites call the ONE writer'],
  [CODE, '§98a setupDirAutocomplete is', '§98b every door', '§98c every path-shaped', '§98c every exempt'],
  [CODE, '§101a THE ONE feed', 'src/agentd/stdin-held.js hold() attaches', '§101a the ssh roads', '§101b no NEW unlistened', '§101b every DEBT101'], [CODE, '§102 every client'],
  [CODE, '§103 a showInputDialog'],
  [CODE, '§104a every session', '§104b nothing else', 'spelled ONCE (src/local-index.js'], [CODE, '§105 no browser'], [SCRIPTS, '§105 every ENGINE_ID_ROWS'], [CODE, '§106 no anti-bot', '§106 every row'],
  [CODE, 'is a prefix src/agent-env.js agentEnv drops', 'are conversation names read as marks', 'roads that finish a child', '§112 the roads'],
  [SCRIPTS, 'each row has its kind and reason and asks'], [either(CODE, SCRIPTS), "THE HUB'S SEAM: "],
  [either(CODE, /^scripts\/modules\//), '§117 no new load runs', '§117 no new file of the hub starts', '§117 no new file of the hub loads a file of the page', '§117 every new load says', '§117 no file of the hub starts more programs', '§117 every file of the hub', '§117 the lists name', '§117 the list of old loads'],
];
/** One row a check: the suite, the changed files that can move it (its own suite, and any script or fixture it names, always can), its words;
 *  «?words»: a line the suite prints only when something is stale.
 *  'namers': the changed files and the suites that name one of them are read (an anchor of another suite stands where it stood).
 *  'each': the rule judges every suite by itself (and costs a minute over them all), so the changed ones alone are read.
 *  scripts/ci.mjs takes the suites' names from these lines (the reads of this script's own suite): a row stands on a line of its own, its suite first. */
export const TABLES = Object.freeze([
  ['test-sync-fs-census', SRC, ['sites is claimed by a row', "every row's count is exact", 'the owed rows are the']],
  ['test-sync-fs-census', CODE, ['callback cp site is on the allowlist']],
  ['test-loop-child-census', SRC, ['is a row with its exact count', 'says WHY it never holds the loop', 'debt rows — exactly DEBT_MAX']],
  ['test-deferred-save-census', SRC, ['every call site has a row', 'every row names a function that still calls a save', 'every verdict is of the closed set', 'every verdict holds in the code']],
  ['test-store-writer-dropped-census', SRC, ['producers handed to the store writer', 'callers of the synchronous flush']],
  ['test-positional-read-census', SRC, ['every positional read under src/']],
  ['test-positional-read-census', CODE, ['DEBT row whose site', 'the debt within its']],
  ['test-data-store-census', SRC, ['is in its module exactly once', "is in its file's row"]],
  ['test-data-store-census', CODE, ['code joins has its row', 'no cured one back, every cure marked', 'its anchor once, its block as fingerprinted', 'no remover reads empty outside']],
  ['test-start-door-census', SRC, ['every start that hands a folder', 'every door asks, ONE site']],
  ['test-session-schema', SRC, ['is registered in src/session-schema.js']],
  ['test-session-schema', CODE, ['every non-session receiver on', 'no dead schema rows', 'resume reads or a writer writes is declared']],
  ['test-held-words', SRC, ['code of the tree is classified', 'ending in unread / unreadable has a class']],
  ['test-held-words', CODE, ['names a code the tree answers', 'every classed code names a live code']],
  ['test-card-lines', SRC, ['every minting site is a row', "every Map and Set the page's view makes", 'every session field the code makes']],
  ['test-todos-held-census', SRC, ['For-you store is a row']],
  ['test-todos-held-census', CODE, ['every boot «reconcile» over']],
  ['test-store-write-census', SRC, ['rows — durable', 'every urgent or rank-0 writer is a row', 'the CHAIN pinned by scope']],
  ['test-store-write-census', SCRIPTS, ['keeper that saves the registry has its side']],
  ['test-peer-text-census', CODE, ['every piece a print line', 'every fromName the tree writes']],
  ['test-peer-text-census', CODE, ['every (file, door) site', 'site the tree still', 'every door is called somewhere', 'the belt is WIRED where', 'each a door or classified with a reason', 'no classified renderer', 'no judged fromName']],
  ['test-stop-rung', CODE, ['r9097 THE CENSUS']],
  ['test-integration-registry', either(SRC, SCRIPTS), ["nothing outside the route calls the store's test("]],
  ['test-integration-registry', either(CODE, SCRIPTS), ['no file outside the allowlist names', 'builds an env name or reads', 'names the presets directory', 'the Lark callback literal is defined', 'the Gmail fixed loopback literal']],
  ['test-self-reading-suites', SCRIPTS, ['every self-reader has a row with its classes', 'every row is still a self-reader', "every file citing a script's line has a row"]],
  ['test-self-reading-suites', SCRIPTS, ['no machine-read file keys']],
  ['test-planted-pid-census', SCRIPTS, ['r11210 (2)']],
  ['test-agent-end-census', SCRIPTS, ['no start shape is UNSEEN', 'no row is dead', 'every row holds:']],
  ['test-pid-identity', SCRIPTS, ['no suite signals more numbers than its row holds']],
  ['test-pid-identity', SCRIPTS, ['THE RING: no suite that starts', 'the ratchet only falls: a suite cured', 'THE ENVIRONMENT RATCHET:', '…and it only falls:']],
  ['test-ci-gate', SCRIPTS, ['every heavy row names a category', 'every fast row obeys THE TIER RULE', 'the over-list == the fast rows', 'every literal sha a script reads']],
  ['test-ci-gate', SCRIPTS, ['global handler list LIVE', 'captures with no bring-to-front at its capture is READ', 'reason still stands in its script', 'no verdict outlives', 'its file still builds its own way', 'no own-way build is fed to a page']],
  ['test-ci-gate-hosts', SCRIPTS, ['every hosted suite has a time on the runner']],
  ['test-ci-gate-hosts', SCRIPTS, ['host declaration is refused', 'every self-hosted suite', 'scripts/ci-provision-aidev.sh has a', 'every heavy suite that opens a door', 'THE SHARD LAW: each of the', 'THE QUICK LAW: each of the']],
  ['test-ci-gate-scripts', /^scripts\/test-/, ['no literal wall-clock bound under'], 'each'],
  ['test-ci-gate-tiers', SCRIPTS, ['no call hands its own helper a string', 'no inline helper prints a failure', 'red is a bare node:assert throw', 'catch counts a red and prints a crash line', 'the inline helpers without the swap guard only fall']],
  ['test-egress-census', CODE, ['the READERS the list was derived']],
  ['test-anchor-census', either(CODE, SCRIPTS), ['?ANCHOR ('], 'namers'],
  ['test-journal-names', CODE, ['no NEW person-given or blind journal line']],
  ['test-record-clear-census-interp', CODE, ['whose text field reaches a sink is classified', 'I no dead row (every receiver', 'is of a class the sink allows AND shows it', 'that reach the five stores write no file']],
  ['test-record-clear-census-interp', CODE, ['every CARRIER names the door']],
  ['test-jobs-side-files', CODE, ['every caller of the engine\'s lookup', 'every not-ready gate outside']],
  ['test-changelog-style', /^(?:CHANGELOG|docs\/changelog-engineering\.md$|package\.json$)/, ['bullets, 0 problems', 'in versions, dates, sections and bullet counts', 'each heads a section in docs/changelog-engineering.md', 'still holds every older version verbatim', 'or the one behind it', 'newest entry is the same version']],
  ['test-architecture', either(CODE, SCRIPTS), ['signal/alive sites', 'every row names a live site']],
  ['test-architecture', SRC, ['reader files (', 'every row names a live reader']],
  ['test-architecture', SRC, ['THE START CENSUS', 'no file branches on a member id more often']],
  ['test-architecture', SRC, ["every sync write inside a named store's sites", "every write row's site really times"]],
  ['test-architecture', SRC, ['each a literal row of the table', 'every product line naming the temp folder']],
  ['test-architecture', SCRIPTS, ["every chrome suite pre-sets 'vs-onboarded'", 'every driver line a suite writes']],
  ['test-architecture', SCRIPTS, ['THE ORDER (stated as', 'take the scratch import first']],
  ['test-architecture', SCRIPTS, ['every suite with such a read says', 'THE ENVIRONMENT IS BUILT, its table held both ways']],
  ['test-architecture', either(SRC, SCRIPTS), ["THE HUB'S OWN KNOBS:"]],
  ['test-architecture', DOCS, ['line is ≤ 300 characters or a moved', 'no INDEX line stranded', "past package.json's", '§82 ② every ⇒ kb-', '§82 ④ ', '§82 ⑦ CLAUDE.md carries', '§82 CONTROLS: ']],
  ['test-architecture', SCRIPTS, ['§47c every Chrome a suite', '§47d every Chrome a suite', 'carries CHROME_STORE', 'name a literal loopback'], 'each'],
  ...SECTIONS.map(([scope, ...words]) => ['test-architecture', scope, words]),
  // the suites whose own rows were red in the gates of 2026-12-17 … 22 and stood in no row here (r15283 / r15312)
  ['test-control-says-why', SRC, ['no NEW state-derived']],
  ['test-needs-doors', SRC, ['every sentence the need net catches is a row', 'every sentence its net catches is claimed', 'every surface that states it draws its door']],
  ['test-machine-needs', SRC, ['the net catches is claimed', 'sentence is keyed on opens the door', 'every surface that states it draws its door']],
  ['test-reach-model', SRC, ['every GET route of the tree is in exactly one list']],
  ['test-key-file-law', SRC, ['static census (SRC)', 'the shipped tree (']],
  ['test-record-clear-census', SRC, ['H2b every site that keeps a layout record', 'H3 THE BELT', 'H3 each declaration matches', 'H4 every long-lived Map / Set']],
  ['test-spend-paths', CODE, ['§5e every charge that builds', '§2b TAINT', 'B-64c1 CENSUS']],
  ['test-jobs-addressed', SRC, ['census row:']],
  ['test-jobs-store-writer', CODE, ['EVERY DOOR THAT CAN START A JOB']],
  ['test-job-model', SRC, ['every lane the ladder / engine journals']],
  ['test-job-hub-main', SRC, ['THE CENSUS: every road that ends']],
  ['test-boot-restore-batches', SRC, ['synchronous reads of a record left']],
  ['test-paced-wake-retry-rounds', SRC, ['THE CENSUS (reaches)', 'THE CENSUS (never received)']],
  ['test-status-bar-chips', SRC, ['⑧ CENSUS: no code line', '⑧ CENSUS: the live-init road']],
  ['test-live-set-roads', SRC, ['every read of the live set in the removers']],
  ['test-hosts-held-census', SRC, ['every caller of a lookup is a row', 'no row says why of a catch']],
  ['test-windows-device-fs-pins', SRC, ['every hub→device shell site is classified', 'every row names exactly one site']],
  ['test-vault-engine', SRC, ['every onLock subscriber of the tree']],
  ['test-auth', SRC, ['reads the session cookie']],
  ['test-live-socket-census', SRC, ['every accept, dial and raw hand-off']],
  ['test-stream-error-census', SRC, ['④ every pipe is judged']],
  ['test-channel-cold-store', SRC, ['files of src/ and server.js']],
  ['test-billing-slot-parity', SRC, ['every call of a resolver is a declared row']],
  ['test-harness-contract', SRC, ['client caps mirror the server row']],
  ['test-quota-model', CODE, ['no DEAD allowlist entry']],
  ['test-plain-words', SRC, ['stands only on the carriers that draw it']],
  ['test-message-origin', SRC, ['every site is named (', 'no row names a site that is gone']],
  ['test-raw-filename', SRC, ['every byte-serving site is in the table']],
  ['test-user-todos-layout', SRC, ['the census: ONE add() site']],
  ['test-inbox-reply', SRC, ['is a row of PRESS_DOORS']],
  ['test-msg-stash-held', SRC, ['calls of the accept and the peek']],
  ['test-settings-view', SRC, ['the advanced tier holds']],
  ['test-foryou-actions-census', SRC, ['ACTION_IDENTITY = the rows']],
  ['test-still-press', SCRIPTS, ['no heavy suite presses by coordinates']],
  ['test-start-scrub-debt', SCRIPTS, ['no NEW start outside the one scrub']],
  ['test-x-display-leftovers', SCRIPTS, ['files that start a display server ends it SIGTERM first']],
  ['test-browser-cli-tmpdir', SCRIPTS, ['every file that runs the CLI names a TMPDIR']],
  ['test-suite-files-parse', SCRIPTS, ['EVERY ONE PARSES', 'the unanchored control edits never rise', "the second list's edits (a text HANDED", 'the anchor helpers that do not fail by name never rise'], 'each'],
  ['test-ci-gate-pass', SCRIPTS, ['returns its last read as an answer'], 'each'],
  // THE WIDEST LAST (2.5 … 27 s each when the diff moved what they hold), those that were red more often before the others: a cut costs the end of this list
  ['test-store-write-census', CODE, ['the main thread still WAITS on', 'the SERVING waits (the debt', 'exported index.flush() by no file', 'every durable index update is AWAITED', 'index updates durable before', 'a first version written synchronously', 'every store with a set-aside', 'files outside the cache module', 'reads the readings folder ONLY', 'forget ONLY where a file', 'each of a lawful kind', 'every hub caller of src/fd-close.js', 'the agent tools: made again']],
  ['test-walk-reach-census', SCRIPTS, ['?and WALKS does not hold it', '?and its code walks no', "WALKS equals the walks the suites' code runs", 'holds every WALKS entry as a prefix', 'WALKS is sorted by name']],
  ['test-egress-census', /^scripts\/(?:ci\.mjs|egress-carried-rows\.json)$/, ['the CARRIED rows are exactly']],
  ['test-architecture', CODE, ['THE NAME CENSUS (by data flow']],
  ['test-needs-doors-stored-words', SRC, ['the census reads every For-you filing', 'that carries words is PLACED', 'a filing the store REFUSES', 'a legacy row whose sentence']],
  ['test-harness-add-census', either(CODE, SCRIPTS), ['is in every fence, or exempt with a reason']],
  ['test-vault-words', CODE, ['files, every one a row']],
  ['test-settings-view', SRC, ['the walk is whole: every hand-off']],
  ['test-foryou-actions-census', CODE, ['the baseline holds the family']],
  ['test-temp-rename-census', CODE, ['every region site has its row']],
]);
/** What this script never reads, said at the head of every page: by class, so nobody takes it for the gate. */
export const NEVER = 'what a suite does by running (behaviour, a page, a clock, a port) · the device bundle the build makes (§107) · a check with no row here: the forms and the boots of the suites (§103, §113, §57c), the argv table (§94), the driver ledgers (§81, §108), the CLI skip words, the usage cache\'s readers (test-account-reset-door, a leg that plants files) · a pin whose text is built at run time';

// ── B: the pins ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const count = (text, s) => { let n = 0; for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + s.length)) n++; return n; };
const PINNED = either(CODE, /^public\/[^/]+$/, /^scripts\/.*\.mjs$/, /^\.github\//);
const ONCE = new Set(['anchored', 'editAnchor', 'replaceOnce', 'swap', 'cut']);
/** From which argument on an edit is no longer asked for its anchor: the text put IN, then a name. It is never looked for, so it is no pin. */
const PUT_IN = { replace: 1, replaceAll: 1, anchored: 2, editAnchor: 2, replaceOnce: 2 };
const KEPT = /\/\/ stale-pins: kept/;   // a suite's own mark on a line it holds on purpose (the line as it was, planted back as a red control)
const A_FILE = /^[\w./-]+\.(?:mjs|cjs|js|json|md|css|html|sh|yml)$/;   // a file's name is no quoted line
const nameOf = (call) => (call.callee.type === 'Identifier' ? call.callee.name : call.callee.property && call.callee.property.name);
/** The hunks of one file: the old and the new lines of each, with `ctx` lines around. */
export function regionsOf(was, now, diff, ctx) {
  const a = was.split('\n'), b = now.split('\n'), out = [];
  for (const m of diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const [o, on, n, nn] = [+m[1], m[2] === undefined ? 1 : +m[2], +m[3], m[4] === undefined ? 1 : +m[4]], os = on ? o - 1 : o, ns = nn ? n - 1 : n;
    out.push([a.slice(Math.max(0, os - ctx), os + on + ctx).join('\n'), b.slice(Math.max(0, ns - ctx), ns + nn + ctx).join('\n')]);
  }
  return out;
}
/** The texts and the regular expressions a suite holds, each with how it is used: { text | re, line, use }. */
export function pinsOf(ast, src) {
  const out = [], up = [];
  const line = (i) => src.slice(0, i).split('\n').length;
  const constant = (n) => (n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : n.type === 'BinaryExpression' && n.operator === '+' ? ((l, r) => (l === null || r === null ? null : l + r))(constant(n.left), constant(n.right)) : null);
  // how the call around a text or a pattern uses it: 'once' (an edit's anchor), a COUNT held against a number written there (`split(x).length - 1
  // === 2`, `(s.match(re) || []).length >= 1`, `count(s, x) === 1`: { op, n, plus }), or 'holds' (its presence alone is read)
  const useOf = () => {
    let k = up.length - 1; const p = up[k]; if (!p || p.type !== 'CallExpression') return 'holds';
    const name = nameOf(p);
    if (ONCE.has(name)) return 'once';
    const asks = /^(?:split|match|matchAll)$/.test(name || ''); let plus = name === 'split' ? 1 : 0, len = !asks && /count|times|occur/i.test(name || '');
    for (k--; k >= 0; k--) {
      const n = up[k];
      if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'length') { len = true; continue; }
      if (/^(?:LogicalExpression|SpreadElement|ArrayExpression)$/.test(n.type) && !len) continue;
      if (n.type !== 'BinaryExpression' || !len) return 'holds';
      const [l, r] = [n.left, n.right].map((x) => (x.type === 'Literal' && typeof x.value === 'number' ? x.value : null));
      if (n.operator === '-' && r !== null) { plus -= r; continue; }
      if (r !== null && /^(?:[=!]==?|[<>]=?)$/.test(n.operator)) return { op: n.operator, n: r, plus };
      return l !== null && /^[=!]==?$/.test(n.operator) ? { op: n.operator, n: l, plus } : 'holds';
    }
    return 'holds';
  };
  // an edit by its two texts — a row [the anchor, the text put in, …], a suite's own copyOf(the anchor, the text put in, …): the text right before this one
  const beforeIt = (n) => { const l = up.at(-1), of = l && (l.type === 'ArrayExpression' ? l.elements : l.type === 'CallExpression' ? l.arguments : null), i = of ? of.indexOf(n) : -1, t = i > 0 && of[i - 1] ? constant(of[i - 1]) : null; return t && t.length >= 12 && !A_FILE.test(t) ? t : null; };
  (function go(n) {
    const c = constant(n);
    if (c !== null && c !== undefined) { if (c.length >= 12 && /[^\w-]/.test(c) && !A_FILE.test(c)) out.push({ text: c, at: n.start, end: n.end, use: useOf(), after: beforeIt(n) }); return; }
    if (n.type === 'Literal' && n.regex) { if (quoted(n.regex.pattern).length >= QUOTED) out.push({ re: n.regex, at: n.start, end: n.end, use: useOf() }); return; }
    if (n.type === 'ImportDeclaration') return;
    const into = n.type === 'CallExpression' && Object.hasOwn(PUT_IN, nameOf(n) || '') ? n.arguments.slice(PUT_IN[nameOf(n)]) : [];
    up.push(n);
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && !into.includes(x) && typeof x.type === 'string') go(x); } else if (v && typeof v.type === 'string') go(v); }
    up.pop();
  })(ast);
  for (const p of out) Object.defineProperty(p, 'line', { get: () => line(p.at) });
  return out;
}
/** The longest run of plain characters a pattern MUST find (none of an alternation's branches, of a group that may be absent, of a «not followed by»): a pattern with a
 *  long one quotes a line; one without is a scan over many files. */
export const quoted = (pattern) => {
  let best = '', run = '', from = 0; const up = [];
  for (const m of pattern.matchAll(/\\([\s\S])|\[(?:\\[\s\S]|[^\]\\])*\]|[\s\S]/g)) {
    if (m.index < from) continue;
    const t = m[0], top = up.at(-1);
    if (t === '(') { const how = /^\?(?::|<?[=!]|<\w+>)/.exec(pattern.slice(m.index + 1)); from = m.index + 1 + (how ? how[0].length : 0); up.push({ best, loose: !!how && how[0].endsWith('!') }); run = ''; continue; }
    if (t === '|') { if (!top) return ''; top.loose = true; run = ''; continue; }
    if (t === ')') { const g = up.pop(); if (g && (g.loose || /^(?:[?*]|\{0)/.test(pattern.slice(m.index + 1)))) best = g.best; run = ''; continue; }
    const c = m[1] !== undefined ? (/\w/.test(m[1]) ? '' : m[1]) : t.length === 1 && !/[.*+?^${}[\]]/.test(t) ? t : '';
    run = c ? run + c : ''; if (run.length > best.length) best = run;
  }
  return best;
};
const RE_MS = 60, QUOTED = 10, COMMON = 3, RARE = 40;
const sandbox = vm.createContext({});
const COUNTER = new vm.Script('ps.map(({ p, f }) => { const r = new RegExp(p, f); return ts.map((t) => { r.lastIndex = 0; let n = 0, m; while (n < 200 && (m = r.exec(t))) { n++; if (!m[0].length) r.lastIndex++; } return n; }); })');
const flagsOf = (f) => [...new Set([...f.replace(/[yd]/g, ''), 'g'])].join('');
/** How often each regular expression finds something in each text; null for one that does not end inside RE_MS, nor inside 25 of them (no loop is held). */
export function reCounts(res, texts) {
  const ask = (list, ms) => { sandbox.ps = list.map((r) => ({ p: r.pattern, f: flagsOf(r.flags) })); sandbox.ts = texts; try { return Array.from(COUNTER.runInContext(sandbox, { timeout: ms }), (x) => Array.from(x)); } catch { return null; } };
  return ask(res, RE_MS * 4) || res.map((r) => { const g = ask([r], RE_MS) || ask([r], RE_MS * 25); return g ? g[0] : null; });
}
const meant = ({ op, n, plus }, c) => { const v = c + plus; return op[0] === '=' ? v === n : op[0] === '!' ? v !== n : op === '>=' ? v >= n : op === '<=' ? v <= n : op === '>' ? v > n : v < n; };
const spelled = (f) => path.basename(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** ONE STEP through a module of scripts/: which scripts name a changed product file by a constant they import — `export const ROAD =
 *  'src/server/input-road.js'` in the module, `import { ROAD }` in the suite. script → the files. A function or a table that holds the name
 *  is no name of the file (a harness that boots server.js, the gate's own list). */
export function byOneStep({ textOf, changed, scripts }) {
  const files = changed.filter((f) => CODE.test(f) || /^public\//.test(f)), out = new Map(); if (!files.length) return out;
  const any = new RegExp(`['"\`/](?:${files.map(spelled).join('|')})['"\`]`), mods = [], read = (s) => { try { return textOf(s); } catch { return ''; } };
  for (const m of scripts) {
    if (/\/test-[^/]*$/.test(m)) continue;
    const src = read(m); if (!any.test(src) || !/^export\b/m.test(src)) continue;
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true }); } catch { continue; }
    const held = new Map(), given = new Map();
    for (const st of ast.body) {
      const d = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
      if (d && d.type === 'VariableDeclaration') for (const v of d.declarations) {
        if (v.id.type !== 'Identifier' || !v.init || !/^(?:Literal|TemplateLiteral|BinaryExpression|CallExpression|NewExpression|MemberExpression)$/.test(v.init.type)) continue;
        const said = src.slice(v.init.start, v.init.end), on = said.length <= 200 ? files.filter((f) => new RegExp(`['"\`/]${spelled(f)}['"\`]`).test(said)) : [];
        if (on.length) { held.set(v.id.name, on); if (d !== st) given.set(v.id.name, on); }
      }
      if (st.type === 'ExportNamedDeclaration' && !st.source) for (const x of st.specifiers) if (held.has(x.local.name)) given.set(x.exported.name, held.get(x.local.name));
    }
    if (given.size) mods.push({ from: new RegExp(`import\\s*(\\{[^}]*\\}|\\*\\s*as\\s+\\w+)\\s*from\\s*['"][^'"]*/${spelled(m)}['"]`, 'g'), base: path.basename(m), given });
  }
  if (mods.length) for (const s of scripts) {
    const src = read(s);
    for (const { from, base, given } of mods) if (src.includes(base)) for (const m of src.matchAll(from)) for (const [n, on] of given) if (m[1][0] === '*' || new RegExp(`[{,\\s]${n}(?=[\\s,}])`).test(m[1])) out.set(s, new Set([...(out.get(s) || []), ...on]));
  }
  return out;
}
export function stalePins({ world, base, changed, scripts, budgetMs = 120000, step = byOneStep({ textOf: (s) => world.textOf(path.join(world.root, s)), changed, scripts }) }) {
  const c0 = process.cpuUsage(), spent = () => { const c = process.cpuUsage(c0); return (c.user + c.system) / 1000; };
  const finds = [], slow = new Set(), files = [], left = []; let read = 0;
  const APART = '\n\u0000\n';
  for (const f of changed.filter((x) => PINNED.test(x))) {
    const w = world.git(['show', `${base}:${f}`], { encoding: 'utf8' }); if (w.status !== 0) continue;   // a new file: nothing pinned it
    let now = ''; try { now = world.textOf(path.join(world.root, f)); } catch { /* taken away: every pin on it is stale */ }
    const diff = world.git(['diff', '-U0', '--no-color', '--no-ext-diff', base, '--', f], { encoding: 'utf8' }).stdout, side = (ctx) => { const g = regionsOf(w.stdout, now, diff, ctx); return [g.map((x) => x[0]).join(APART), g.map((x) => x[1]).join(APART)]; };
    files.push({ f, named: new RegExp(`['"\`/]${spelled(f)}['"\`]`), was: w.stdout, now, near: side(3), far: side(40) });
  }
  // which of a list's pins a file's change can have moved: by the lines around its hunks first, then over the whole file
  const moved = (list, x, s) => {
    const texts = list.filter((p) => p.text !== undefined && count(x.near[0], p.text) !== count(x.near[1], p.text)).map((p) => ({ p, n: count(x.was, p.text), m: count(x.now, p.text) }));
    const res = list.filter((p) => p.re), far = res.length ? reCounts(res.map((p) => p.re), x.far) : [], cand = res.filter((p, i) => { if (!far[i]) slow.add(`${s}:${p.line}`); return far[i] && far[i][0] !== far[i][1]; });
    const whole = cand.length ? reCounts(cand.map((p) => p.re), [x.was, x.now]) : [];
    cand.forEach((p, i) => { if (!whole[i]) slow.add(`${s}:${p.line}`); else texts.push({ p, n: whole[i][0], m: whole[i][1] }); });
    return texts.filter(({ n, m }) => n && n !== m);
  };
  // a text that stands in COMMON other files of its kind is a way of writing, no line of this file: the suite that holds it means a rule
  const KINDS = [['src', 'server.js', 'data/bin', 'public'], ['scripts'], ['.github']], commons = new Map();
  const common = (f, p) => {
    const text = (p.text !== undefined ? p.text : quoted(p.re.pattern)).split('\n').sort((a, b) => b.length - a.length)[0], kind = KINDS.find((k) => k.some((d) => f === d || f.startsWith(`${d}/`))), key = `${kind[0]}|${text}`;
    if (!commons.has(key)) { const g = world.git(['grep', '-l', '-F', '-e', text, base, '--', ...kind], { encoding: 'utf8' }); commons.set(key, g.stdout.split('\n').filter(Boolean).map((l) => l.slice(base.length + 1))); }
    if (commons.get(key).filter((x) => x !== f && x !== p.of).length >= COMMON) return true;
    // a frozen copy the suite names (scripts/fixtures/, as the tip has it: often made by this same diff) holds the text: it is held of that copy
    const kept = `scripts/fixtures|${text}`; if (!commons.has(kept)) { const g = world.git(['grep', '-l', '-F', '-e', text, '--', 'scripts/fixtures'], { encoding: 'utf8' }); commons.set(kept, g.stdout.split('\n').filter(Boolean)); }
    return commons.get(kept).some((x) => x !== f && p.src.includes(path.basename(x)));
  };
  // the scripts that name a changed file, the small ones first: a cut leaves the few long ones, by name
  const names = (src, s) => files.filter((x) => x.f !== s && (x.named.test(src) || step.get(s)?.has(x.f) || (/^src\/server\/channels-/.test(x.f) && src.includes('engineSource')))), some = files.length ? new RegExp(`['"\`/](?:${files.map((x) => spelled(x.f)).join('|')})['"\`]|engineSource`) : null, asked = [];
  if (some) for (const s of scripts) { let src; try { src = world.textOf(path.join(world.root, s)); } catch { continue; } if ((step.has(s) || some.test(src)) && names(src, s).length) asked.push([s, src.length]); }
  for (const [s] of asked.sort((a, b) => a[1] - b[1])) {
    if (spent() >= budgetMs) { left.push(s); continue; }
    const src = world.textOf(path.join(world.root, s)), on = names(src, s);
    read++;
    // the suite's texts and patterns by its TOKENS first; its parse (how each is used) only when one of them moved
    const quick = tokensOf(src); if (!quick || !on.some((x) => moved(quick, x, s).length)) continue;
    // a text the suite did not hold at the base was written with this diff in view (a red copy quoting the line it replaces): no pin of it
    let old = null; if (changed.includes(s)) { const w = world.git(['show', `${base}:${s}`], { encoding: 'utf8' }); old = w.status === 0 ? w.stdout : ''; }
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true }); } catch { continue; }
    const pins = pinsOf(ast, src), seen = new Set();
    for (const x of on) for (const { p, n, m } of moved(pins, x, s)) {
      if (typeof p.use === 'object' ? !meant(p.use, n) || meant(p.use, m) : !(m === 0 || (p.use === 'once' && n === 1))) continue;   // it stood as it was meant at the base, and does not now
      if (old !== null && !old.includes(src.slice(p.at, p.end))) continue;
      if (m === 0 && p.after && x.now.includes(p.after)) continue;   // an edit whose anchor stands: this is what it puts in
      if (KEPT.test(src.slice(p.at, src.indexOf('\n', p.end)))) continue;   // the suite says so itself
      const what = p.text !== undefined ? `«${p.text}»` : `/${p.re.pattern}/`, key = `${x.f}|${what}`;
      if (seen.has(key)) continue; seen.add(key); if (common(x.f, { ...p, of: s, src })) continue;
      finds.push({ suite: s, line: p.line, file: x.f, what, was: n, now: m, use: p.use });
    }
  }
  return { finds, slow: [...slow], read, files: files.length, left };
}
/** The strings and patterns of a script by its tokens alone (null: it cannot be read so). */
function tokensOf(src) {
  const out = [], put = (o, at) => out.push(Object.defineProperty({ ...o, at }, 'line', { get: () => src.slice(0, at).split('\n').length }));
  try {
    for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true })) {
      if ((t.type === acorn.tokTypes.string || t.type === acorn.tokTypes.template) && typeof t.value === 'string' && t.value.length >= 6) put({ text: t.value }, t.start);
      else if (t.type === acorn.tokTypes.regexp && quoted(t.value.pattern).length >= QUOTED) put({ re: { pattern: t.value.pattern, flags: t.value.flags } }, t.start);
    }
  } catch { return null; }
  return out;
}

// ── S: the secrets, and the hint ────────────────────────────────────────────────────────────────────────────────────────────────────
/** What the push guard says of the range, and of what is not committed yet: { finds, error }. An error is no reading, never clean. */
export function secretsOf({ root, from, at, loose }) {
  try {
    const allow = allowRulesFrom([path.join(root, ALLOW_FILE)].filter((f) => fs.existsSync(f)));   // the hook's own: the file of the checkout it runs in
    const finds = [...(from === at ? [] : scanRange(`${from}..${at}`, { cwd: root, allow }).findings), ...scanText(loose(), '<not committed>', { allow })];
    return { finds, error: null };
  } catch (e) { return { finds: [], error: String(e.message).split('\n')[0] }; }
}
const SCANS = /ls-files|readdirSync\(|walkSrc|srcFiles|listFiles|trackedFiles|\bwalk\(/, ASKED = /\.(?:includes|split|indexOf|startsWith)\(\s*(['"])((?:(?!\1)[^\\\n]|\\.){5,80})\1/g, A_PATTERN = /[=(,:[]\s*\/((?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\]){6,200})\/[gimsuy]*/g, SHAPED = /[a-z][A-Z]|_|\w\.\w|\w\(|-\w+-/;
/** The fast suites with no row of the table that search the source for a word this diff brings into a changed file or takes out of one: a list
 *  the word's file has to stand in is moved with it. A word many files hold is a way of writing. A hint: [{ suite, word, file }], one a suite. */
export function runFirst({ world, base, changed, tables = TABLES }) {
  const text = (f) => { try { return world.textOf(path.join(world.root, f)); } catch { return ''; } }, files = changed.filter((f) => CODE.test(f)); if (!files.length) return [];
  const sides = files.map((f) => { const w = world.git(['show', `${base}:${f}`], { encoding: 'utf8' }), was = w.status === 0 ? w.stdout : '', now = text(f); return { f, was, now, lines: w.status === 0 ? regionsOf(was, now, world.git(['diff', '-U0', '--no-color', '--no-ext-diff', base, '--', f], { encoding: 'utf8' }).stdout, 0).flat().join('\n') : now }; });
  const rowed = new Set(tables.map(([s]) => s)), out = [], wide = new Map(); let src = null;
  const rare = (w) => { src ||= world.git(['ls-files', '-z', '--', 'src'], { encoding: 'utf8' }).stdout.split('\0').filter((f) => /\.[mc]?js$/.test(f)).map(text); if (!wide.has(w)) wide.set(w, src.reduce((n, t) => n + (t.includes(w) ? 1 : 0), 0) <= RARE); return wide.get(w); };
  for (const [, suite] of text('scripts/ci.mjs').matchAll(/\{ name: '(test-[\w-]+)', tier: 'fast'/g)) {
    const t = rowed.has(suite) ? '' : text(`scripts/${suite}.mjs`); if (!SCANS.test(t) || !t.includes('src')) continue;
    const words = [...[...t.matchAll(ASKED)].map((m) => m[2]), ...[...t.matchAll(A_PATTERN)].map((m) => quoted(m[1]))];
    for (const word of new Set(words)) {
      if (word.length < 6 || !SHAPED.test(word) || !/[A-Za-z_]{4}/.test(word) || A_FILE.test(word)) continue;
      const on = sides.find((x) => x.lines.includes(word) && x.was.includes(word) !== x.now.includes(word));   // the changed lines first: a word they do not hold did not come or go
      if (on && rare(word)) { out.push({ suite, word, file: on.f }); break; }
    }
  }
  return out;
}

// ── D: the answers that come later now ──────────────────────────────────────────────────────────────────────────────────────────────
const JS = /\.[mc]?js$/, TREE = ['src', 'server.js', 'data/bin', 'scripts'], NODE_BIN = /^data\/bin\/[\w-]+$/;
/** What parts D and N read of a range: a file's text as it is and as it was, and the changed scripts. A program of data/bin/ without an ending is one where
 *  its first line says node. */
function sidesOf({ world, base, changed }) {
  const text = (f) => { try { return world.textOf(path.join(world.root, f)); } catch { return ''; } }, was = (f) => { const w = world.git(['show', `${base}:${f}`], { encoding: 'utf8' }); return w.status === 0 ? w.stdout : ''; };
  const script = (f) => JS.test(f) || (NODE_BIN.test(f) && /^#!.*\bnode\b/.test(text(f)));
  return { text, was, script, mine: changed.filter((f) => TREE.some((d) => f === d || f.startsWith(`${d}/`)) && script(f)) };
}
/** What lateReplies says of the range, its texts read here: the changed files as they were and as they are, every other script as it is. */
export function lateOf({ world, base, changed }) {
  const none = { names: [], red: [], eye: [], dumb: [], error: null };
  try {
    const { text, was, script, mine } = sidesOf({ world, base, changed }); if (!mine.length) return none;
    const { late, red, eye, dumb } = lateReplies({ names: world.git(['ls-files', '-z', '--', ...TREE], { encoding: 'utf8' }).stdout.split('\0').filter((f) => f && script(f)), changed: mine, now: text, was });
    return { ...none, names: late.map((x) => x.name), red, eye, dumb };
  } catch (e) { return { ...none, error: String(e && e.message) }; }
}

// ── N: one name twice in one place ──────────────────────────────────────────────────────────────────────────────────────────────────
const treeOf = (src) => { for (const sourceType of ['module', 'script']) { try { return acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { /* the other kind */ } } return null; };
/** The names a changed script holds twice in one place, more often than at the base: { red: [{ file, line, name, place, first }], dumb, error } — `line` where the
 *  name stands again, `first` the line whose words are lost. A name that stood twice before the range is the base's, and no find of it. */
export function twiceOf({ world, base, changed }) {
  const out = { red: [], dumb: [], error: null };
  try {
    const { text, was, mine } = sidesOf({ world, base, changed });
    for (const f of mine) {
      const src = text(f), ast = treeOf(src); if (!ast) { if (src) out.dumb.push(f); continue; }
      const now = namedTwice(ast); if (!now.length) continue;
      const key = (x) => `${x.place} ${x.name}`, before = new Map(), tree = treeOf(was(f)), at = (i) => src.slice(0, i).split('\n').length;
      if (tree) for (const x of namedTwice(tree)) before.set(key(x), (before.get(key(x)) || 0) + 1);
      for (const x of now) { const n = before.get(key(x)) || 0; if (n) before.set(key(x), n - 1); else out.red.push({ file: f, line: at(x.at), name: x.name, place: x.place, first: at(x.first) }); }
    }
  } catch (e) { out.error = String(e && e.message); }
  return out;
}

// ── A: the tables, and the page ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** The rows a diff can move: by their own scope, or because the suite, or a script or fixture it names, is itself in the diff. */
export function rowsFor(changed, textOf, tables = TABLES) {
  const own = changed.filter((f) => /^scripts\//.test(f));
  return tables.filter(([suite, scope]) => { if (changed.some((f) => scope.test(f))) return true; let t = ''; try { t = textOf(`scripts/${suite}.mjs`); } catch { return false; } return own.some((f) => f === `scripts/${suite}.mjs` || t.includes(path.basename(f))); });
}
/** Rows of one suite read in one pass: what they share is read once, and let go before the next (47 of test-architecture's at once held 2.4 GB). */
const TOGETHER = 14;
const LATE = 'the bound was reached before it', NO_SUITE = 'no such suite in this tree';
export async function tipCheck({ root, base, tables = TABLES, whole = false, most = 450, pinsMost = most * 0.4 }) {
  let free = 0; const t0 = Date.now(), c0 = process.cpuUsage(), spent = () => { const c = process.cpuUsage(c0); return (c.user + c.system) / 1000 - free; }, world = Object.assign(readOnlyWorld(root), { root }), lines = (a) => a.split('\0').filter(Boolean); world.forget();
  const ask = (args) => { const r = world.git(args, { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${String(r.stderr).trim().slice(0, 200)}`); return r.stdout; };
  const from = ask(['rev-parse', '--verify', `${base}^{commit}`]).trim(), at = ask(['rev-parse', 'HEAD']).trim();
  const changed = lines(ask(['diff', '--name-only', '-z', '--no-renames', from])), scripts = lines(ask(['ls-files', '-z', '--', 'scripts'])).filter((f) => /\.mjs$/.test(f));
  const unheld = lines(ask(['ls-files', '-z', '--others', '--exclude-standard', '--', 'src', 'scripts', 'docs', 'data/bin']));
  const secrets = secretsOf({ root, from, at, loose: () => ask(['diff', '-U0', '--no-color', '--no-ext-diff', '--no-textconv', 'HEAD']) }), step = byOneStep({ textOf: (s) => world.textOf(path.join(root, s)), changed, scripts });
  const out = { from, at, changed, unheld, most, secrets, tables: [], pins: stalePins({ world, base: from, changed, scripts, budgetMs: pinsMost * 1000, step }), rows: [], ms: {} };   // the pins first: what they find no table says
  out.ms.pins = Date.now() - t0; out.first = runFirst({ world, base: from, changed, tables }); out.ms.first = Date.now() - t0 - out.ms.pins; const c1 = spent(); out.late = lateOf({ world, base: from, changed }); out.twice = twiceOf({ world, base: from, changed }); free = spent() - c1; out.ms.late = Date.now() - t0 - out.ms.pins - out.ms.first;
  const rows = rowsFor(changed, (f) => world.textOf(path.join(root, f)), tables);
  // each row's checks are first asked twice in a small world — the changed files alone, as they were and as they are: when all they came
  // to hold there is the same, the diff moved nothing they read; else (or when they do not stand there) the whole tree is read
  const was = readOnlyWorld(root, { view: { only: changed, base: from } }), now = readOnlyWorld(root, { view: { only: changed } });
  const told = async (w, rel, words, but) => { try { return await w.told(rel, words); } finally { w.forget(but); } };   // a view's trees are let go before the next is read, the suite's own kept while its rows last
  const namers = () => {
    const names = changed.filter((f) => CODE.test(f) || /^public\//.test(f)).map((f) => path.basename(f)), engine = changed.some((f) => /^src\/server\/channels-/.test(f));
    const on = names.length ? scripts.filter((s) => { let t = ''; try { t = world.textOf(path.join(root, s)); } catch { return false; } return step.has(s) || names.some((n) => t.includes(n)) || (engine && t.includes('engineSource')); }) : [];
    return readOnlyWorld(root, { view: { only: [...new Set([...changed, ...on])] } });
  };
  // an anchor on a file the build makes (git holds it neither here nor at the base) is judged in the gate, over the tip's own build: a lane's
  // tree has none, or an old one. Only what is left of the suite's lines is a find
  const known = new Map(), held = (f) => { if (!known.has(f)) known.set(f, !!ask(['ls-files', '--', f]) || !!ask(['ls-tree', '--name-only', from, '--', f])); return known.get(f); };
  const ours = (x) => { if (x.said !== '✗') return x; let on = true; const l = [x.line, ...(x.more || [])].filter((t) => { const m = /ANCHOR \(([^\s()]+)/.exec(t); if (!/^  /.test(t)) on = !m || held(m[1]); return on; }); return l.length ? { ...x, line: l[0], more: l.slice(1) } : { words: x.words, said: '✓', line: '(only what the build makes)' }; };
  const alone = readOnlyWorld(root, { view: { only: changed, hide: /^scripts\/test-/ } });
  let moved = [];   // the rows of the suite in hand whose lists moved: read over the whole tree together at its last row, for what they share is read once
  const readMoved = async (suite, rel) => { const all = moved; moved = []; for (let i = 0; i < all.length; i += TOGETHER) await readSome(suite, rel, all.slice(i, i + TOGETHER)); };
  const readSome = async (suite, rel, list) => {
    const t = Date.now(); world.forget(rel);
    const all = new Map((list.length > 1 ? await world.read(rel, list.flat(), { once: true }) : []).map((r) => [r.words, r])), plain = (w) => w.replace(/^\?/, '');
    for (const words of list) {
      const got = words.map((w) => all.get(plain(w)));   // a check that did not stand beside the others is asked again with its own row alone
      for (const r of got.every((r) => r && (r.said || r.why === UNSAID || r.why === NO_SUITE)) ? got : await world.read(rel, words)) out.tables.push({ suite, ...ours(r) });
    }
    out.ms[suite] = (out.ms[suite] || 0) + Date.now() - t; out.rows.push([suite, `${list.length} row(s)`, 'whole', Date.now() - t, Math.round(process.memoryUsage().heapUsed / 1e6)]);
  };
  for (const [i, [suite, , words, how]] of rows.entries()) {
    const t = Date.now(), rel = `scripts/${suite}.mjs`, but = rows[i + 1]?.[0] === suite ? rel : undefined;
    if (spent() >= most * 1000) { const why = fs.existsSync(path.join(root, rel)) ? LATE : NO_SUITE; out.tables.push(...words.map((x) => ({ suite, words: x.replace(/^\?/, ''), said: null, why }))); if (!but) { await readMoved(suite, rel); world.forget(); } continue; }
    const w = whole ? null : how === 'each' ? alone : how === 'namers' ? namers() : null;
    if (w) { for (const r of await w.read(rel, words)) out.tables.push({ suite, ...ours(r) }); w.forget(); out.ms[suite] = (out.ms[suite] || 0) + Date.now() - t; out.rows.push([suite, words[0], how, Date.now() - t]); if (!but) { await readMoved(suite, rel); world.forget(); } continue; }
    const a = whole ? null : await told(was, rel, words, but), b = a === null ? null : await told(now, rel, words, but);
    if (a !== null && a === b) out.tables.push(...words.map((w) => ({ suite, words: w, said: '=' })));
    else moved.push(words);
    const ms = Date.now() - t; out.ms[suite] = (out.ms[suite] || 0) + ms; out.rows.push([suite, words[0], a !== null && a === b ? '=' : 'moved', ms]);
    if (!but) { await readMoved(suite, rel); world.forget(); }
  }
  // this table's own words: a check reworded in the tree the table stands in leaves its row dead (test-tip-check ⑥ is red then)
  if (root === HERE) for (const x of out.tables) if (x.why === UNSAID) Object.assign(x, { said: '✗', line: `✗ TABLES names a check «${x.words}» that ${x.suite} does not say — move the words (scripts/tip-check.mjs)`, suite: 'test-tip-check', why: undefined });
  out.ms.all = Date.now() - t0; out.ms.cpu = Math.round(spent() + free);
  return out;
}
const EYE = { times: 'it answers later only at times', two: 'another function of that name answers at once', own: 'a name the language or nearly every handle has too' };
const WHERE = { key: 'a key of one object literal', member: 'a member of one class', function: 'a function of one body' };
const clip = (s, n) => { const t = String(s).replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
/** What of this diff was not read, by name: a cut at the bound, a refusal, a pattern without an end, a file git does not hold yet. A check the
 *  tree does not have (an older base) is no part of it: there is nothing to read. */
export function unreadOf(r) {
  const checks = r.tables.filter((x) => !x.said && x.why !== UNSAID && x.why !== NO_SUITE), P = r.pins, few = (a) => `${a.slice(0, 4).join(', ')}${a.length > 4 ? ', …' : ''}`, short = (f) => path.basename(f, '.mjs');
  const parts = [[P.left, (a) => `the pins of ${a.length} script(s), cut at the time bound (${few(a.map(short))})`], [checks, (a) => `${a.length} check(s) (${few(a.map((x) => `${x.suite} «${clip(x.words, 40)}»`))})`],
    [r.secrets.error ? [r.secrets.error] : [], (a) => `the secret scan of the range (${clip(a[0], 160)})`], [r.late.error ? [r.late.error] : [], (a) => `the answers that come later now (${clip(a[0], 160)})`], [r.twice.error ? [r.twice.error] : [], (a) => `the names that stand twice (${clip(a[0], 160)})`],
    [[...new Set([...r.late.dumb, ...r.twice.dumb])], (a) => `the answers and the names in ${a.length} file(s) no parser reads (${few(a)})`], [P.slow, (a) => `${a.length} pattern(s) without an end in ${RE_MS * 25} ms (${few(a.map((x) => x.replace(/^scripts\//, '')))})`], [r.unheld, (a) => `${a.length} file(s) git does not hold yet (${few(a)})`]].filter(([a]) => a.length);
  return { n: parts.reduce((k, [a]) => k + a.length, 0), said: parts.map(([a, say]) => say(a)).join('; ') };
}
const redOf = (r) => r.tables.filter((x) => x.said === '✗');
/** 1: finds. 3: no find, but a part was not read (never «clean»). 0: clean, and read whole. */
export const exitOf = (r) => (redOf(r).length || r.pins.finds.length || r.secrets.finds.length || r.late.red.length || r.twice.red.length ? 1 : unreadOf(r).n ? 3 : 0);
export function pageOf(r, { most = 40 } = {}) {
  const red = redOf(r), green = r.tables.filter((x) => x.said === '✓'), same = r.tables.filter((x) => x.said === '='), unread = r.tables.filter((x) => !x.said), P = r.pins, L = [], not = unreadOf(r), S = r.secrets.finds, D = r.late.red, N = r.twice.red;
  L.push(`tip-check ${r.at.slice(0, 9)} against ${r.from.slice(0, 9)}: ${r.changed.length} changed files · ${red.length + P.finds.length + S.length + D.length + N.length ? `${red.length} table(s) and ${P.finds.length} pin(s) stale${S.length ? `, ${S.length} secret-shaped text(s)` : ''}${D.length ? `, ${D.length} answer(s) read before they come` : ''}${N.length ? `, ${N.length} name(s) twice in one place` : ''}` : not.n ? 'no find, but NOT READ WHOLE (the last line)' : 'CLEAN'} · ${(r.ms.all / 1000).toFixed(1)} s`);
  L.push(`never read here, so no gate: ${NEVER}`);
  if (red.length) L.push('A · THE TABLES (the suite\'s own line):', ...red.flatMap((x) => [x.line, ...(x.more || [])].slice(0, 12).map((l) => `  ${x.suite} ${clip(l, 520)}`)));
  if (P.finds.length) L.push('B · THE PINS (a text or a pattern a suite holds of a changed file):', ...P.finds.slice(0, most).map((x) => `  ${x.suite}:${x.line} holds ${clip(x.what, 150)} — ${x.file}: ${x.was} → ${x.now}${x.now ? (typeof x.use === 'object' ? ` (it counts them: ${x.use.op} ${x.use.n - x.use.plus})` : ' (it must stand once)') : ''}`), ...(P.finds.length > most ? [`  … and ${P.finds.length - most} more`] : []));
  if (S.length) L.push(`S · THE SECRETS (what the push guard refuses; the first commit that holds one is where it is taken out; ${FIXTURE_RULE}):`, ...S.slice(0, most).map((x) => `  ${x.rule} ${x.file}:${x.line}${x.commit ? ` (commit ${x.commit.slice(0, 9)})` : ''} ${x.d} → ${x.snippet}`), ...(S.length > most ? [`  … and ${S.length - most} more`] : []));
  const later = (x) => `${x.file}:${x.line} ${x.name}(…) ${clip(x.kind, 60)}`, whose = (x) => `${x.of}${x.by && x.by !== x.name ? `, which hands on ${x.by}` : ''}`;
  if (D.length) L.push('D · ANSWERS READ BEFORE THEY COME (the function answers later since this range, and the call reads its answer in place: an await; a line that holds the promise on purpose says «// late-replies: kept»):', ...D.slice(0, most).map((x) => `  ${later(x)} — ${whose(x)}`), ...(D.length > most ? [`  … and ${D.length - most} more`] : []));
  if (N.length) L.push('N · ONE NAME TWICE IN ONE PLACE (the later replaces the earlier without a word: keep one, with what both said):', ...N.slice(0, most).map((x) => `  ${x.file}:${x.line} ${WHERE[x.place]} «${clip(x.name, 80)}» — it stood already at line ${x.first}, and that line is lost`), ...(N.length > most ? [`  … and ${N.length - most} more`] : []));
  const absent = unread.filter((x) => x.why === UNSAID || x.why === NO_SUITE), dumb = unread.filter((x) => !absent.includes(x));
  if (dumb.length) L.push('C · CHECKS WITHOUT A READING:', ...dumb.map((x) => `  ${x.suite} «${clip(x.words, 60)}»: ${clip(x.why, 200)}`));
  if (absent.length) L.push(clip(`not in that tree (it is older than this table): ${absent.map((x) => `${x.suite} «${x.words}»`).join(', ')}`, 400));
  if (r.first.length) L.push(`RUN FIRST (a hint, no verdict): ${r.first.slice(0, 8).map((x) => `${x.suite} («${clip(x.word, 40)}», ${x.file})`).join(', ')}${r.first.length > 8 ? `, and ${r.first.length - 8} more` : ''} — each searches the source for a word this diff brings into that file or takes out of it`);
  if (r.late.eye.length) {
    const g = new Map(); for (const x of r.late.eye) { const k = `${x.name} of ${x.of} (${EYE[x.why]})`; g.set(k, [...(g.get(k) || []), `${x.file}:${x.line} ${clip(x.kind, 40)}`]); }
    L.push(`BY EYE (a hint, no verdict; read in place, and a function of that name answers later since this range): ${[...g].slice(0, 5).map(([k, at]) => `${k} at ${at.slice(0, 3).join(', ')}${at.length > 3 ? ` and ${at.length - 3} more` : ''}`).join('; ')}${g.size > 5 ? `; and ${g.size - 5} more name(s)` : ''}`);
  }
  L.push(`read: the pins of ${P.read} scripts on ${P.files} changed files, ${green.length + red.length + same.length} checks of ${new Set(r.tables.filter((x) => x.said).map((x) => x.suite)).size} suites (${same.length} hold the same over the changed files as at the base, ${green.length + red.length} read over the whole tree)${not.n ? '' : ' · no gate: what the second line names is not read here, nor what only two units together break (a table, a count or a name both of them touch: that shows where they are joined)'}`);
  if (not.n) L.push(`NOT READ: ${not.n} — ${not.said}${P.left.length || unread.some((x) => x.why === LATE) ? ` — a longer bound reads them: --most=${Math.max(900, r.most * 3)}` : ''}`);
  return L.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
  const root = fs.realpathSync(arg('tree') || HERE), base = arg('base');
  if (!base) { console.error('usage: node scripts/tip-check.mjs --base=<sha> [--tree=<checkout>] [--most=<seconds>] [--whole] [--json]'); process.exitCode = 2; }
  else {
    try {
      const r = await tipCheck({ root, base, whole: process.argv.includes('--whole'), ...(arg('most') ? { most: Number(arg('most')) } : {}) });
      console.log(process.argv.includes('--json') ? JSON.stringify(r) : pageOf(r));
      process.exitCode = exitOf(r);
    } catch (e) { console.error(`tip-check: no reading — ${e.message}`); process.exitCode = 2; }
  }
}
