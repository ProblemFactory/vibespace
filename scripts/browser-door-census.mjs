// THE DOOR CENSUS (主开发 r5701, lane bl-tests-chrome, 2026-11-28). Read by test-browser-door, and by the move tool of the unit's
// second commit. Every Chrome a suite spawns with a DevTools port goes through the door (scripts/cdp-page-target.mjs: its
// launcher keeps the browser's last lines and stamps its spawn, and its waiter applies the law of 9a759dff3 and prints the time to
// the target) — or its suite is a row of the ONE-WAY list scripts/fixtures/browser-door-list.json.
//   · A LAUNCH is read by the store census's own reading (scripts/chrome-store-census.mjs launchesOf — EVERY NAME KIND: a program
//     named like Chrome under any callee, or a child-process spawner under any of its names — an import alias, a require rename,
//     a promisify, a plain alias — whose argv holds a Chrome marker inline or as an array variable of the file). It counts here
//     when its argv names the DevTools PORT switch. It is THROUGH THE DOOR when its callee is the door's launchChrome / startChrome
//     under a name the file binds from the door module (an import, renamed or not; a namespace import; an awaited import's
//     destructuring); every other callee — spawn under any name, a suite's own wrapper, a local function that only shares the
//     door's name — is OUTSIDE. A Chrome spawner whose argv the reading cannot read is OUTSIDE too (unread), never skipped.
//   · THE WAIT of a file with a launch outside is said with its row (the reason the move tool reads): `child` — it hands the
//     door's waiter its child (the verdict and the time are the door's since r5701; its stderr is not kept); `door` — it waits
//     through the door without its child (no verdict, no time); `browser` — it waits on a BROWSER target (/json/version, or a
//     tab it opens with /json/new); `page` — its own page-target loop; `other` — none of those (read by hand).
//   · ONE-WAY (the B-1747 list's rule, test-ci-gate-tiers §7b): a file whose launches outside outnumber its row (a new suite: no
//     row) is ADDED — red by name, the row that would admit it printed; a file that fell (fewer, or none) is only SAID: forty
//     lanes merge suites into one train, and the move is the integrator's generated commit.
// The marker texts are built from pieces: this file is in the store census's scope and launches nothing.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { launchesOf, census as storeCensus } from './chrome-store-census.mjs';

export const DOOR_MODULE = 'cdp-page-target.mjs';
export const DOOR_LAUNCHERS = Object.freeze(['launchChrome', 'startChrome']);
export const LIST_FILE = 'scripts/fixtures/browser-door-list.json';
export const PORT_SWITCH = ['--remote', 'debugging', 'port'].join('-');
export const WAITS = Object.freeze({
  child: 'hands the door its child: the verdict and the time are the door\'s (r5701), its stderr is not kept — the launch is its own spawn',
  door: 'waits through the door WITHOUT its child: no verdict, no time, no last lines — the launch is its own spawn',
  browser: 'waits on a BROWSER target (/json/version, or a tab it opens with /json/new) in a loop of its own, over its own spawn',
  page: 'its own page-target loop over its own spawn',
  other: 'its own wait of another kind (read by hand)',
});
const DOOR_FROM = /['"]\.\/cdp-page-target\.mjs['"]/;

/** the local names a file binds the door's launchers to → Set (a namespace import binds the launchers' own names: x.launchChrome) */
export function doorNamesOf(src) {
  const names = new Set();
  const take = (list, sep) => { for (const part of list.split(',')) { const [a, b] = part.split(sep).map((x) => x.trim()); if (DOOR_LAUNCHERS.includes(a)) names.add(b || a); } };
  for (const m of String(src).matchAll(/import\s*\{([^}]*)\}\s*from\s*(['"][^'"]+['"])/g)) if (DOOR_FROM.test(m[2])) take(m[1], /\s+as\s+/);
  for (const m of String(src).matchAll(/\{([^}]*)\}\s*=\s*await\s+import\(\s*(['"][^'"]+['"])\s*\)/g)) if (DOOR_FROM.test(m[2])) take(m[1], ':');
  for (const m of String(src).matchAll(/import\s*\*\s*as\s+\w+\s+from\s*(['"][^'"]+['"])/g)) if (DOOR_FROM.test(m[1])) for (const n of DOOR_LAUNCHERS) names.add(n);
  return names;
}

/** a file's wait, read from its text (the reason its row carries) */
export function waitOf(src) {
  const s = String(src);
  if (/\bwaitPage(?:Target|List)\(\s*[^,()]+,\s*\{[^}]*\bchild\s*:/.test(s)) return 'child';
  if (/\bwait(?:PageTarget|PageList|BrowserTarget)\(/.test(s)) return 'door';
  if (/\/json\/(?:version|new)\b/.test(s)) return 'browser';
  if (/['"`]page['"`]/.test(s)) return 'page';
  return 'other';
}

/** one file's source and its launch reading ({ launches, unread } — the store census's) → { parsed, door, outside, unread,
 *  lines: [outside lines], callees: { name: n }, wait } */
export function readingFrom(src, r) {
  const names = doorNamesOf(src), callees = {};
  let door = 0, outside = 0;
  const lines = [];
  for (const l of r.launches) {
    if (!l.port) continue;
    const c = l.callee || '(no name)';
    callees[c] = (callees[c] || 0) + 1;
    if (names.has(l.callee)) door++; else { outside++; lines.push(l.line); }
  }
  for (const u of r.unread) lines.push(u.line);
  return { parsed: true, door, outside, unread: r.unread.length, lines, callees, wait: outside + r.unread.length ? waitOf(src) : null };
}
/** one file's source, read on its own (a planted file; the tool's single file) */
export function readingOf(src, { acorn }) {
  const r = launchesOf(src, { acorn });
  return r.parsed ? readingFrom(src, r) : { parsed: false, error: r.error, door: 0, outside: 0, unread: 0, lines: [], callees: {}, wait: null };
}

/** the list file → { read, files: { 'scripts/x.mjs': { n, wait } } } */
export function readList(repo, file = LIST_FILE) {
  try { const j = JSON.parse(fs.readFileSync(path.join(repo, file), 'utf8')); const ok = !!j && typeof j.files === 'object' && j.files !== null && !Array.isArray(j.files); return { read: ok, files: ok ? j.files : {} }; } catch (e) { return { read: false, files: {}, error: e.message }; }
}

/** THE ONE-WAY JUDGE (pure): per-file outside counts vs the list → { added: [{ file, n, listed }], fell: [{ file, n, listed }] } */
export function judge(per, listed) {
  const added = [], fell = [];
  for (const [file, x] of Object.entries(per)) { const n = x.outside + x.unread, was = (listed[file] && listed[file].n) || 0; if (n > was) added.push({ file, n, listed: was, wait: x.wait }); }
  for (const [file, row] of Object.entries(listed)) { const x = per[file], n = x ? x.outside + x.unread : 0; if (n < row.n) fell.push({ file, n, listed: row.n }); }
  return { added, fell };
}

/** THE DOOR CENSUS over the store census's own pass (`store` = scripts/chrome-store-census.mjs census(repo) — its perFile: no second
 *  parse of the tree) → { per: { file: reading }, through: [file], outside: [file], launches, door, callees, unparsed, judged:
 *  { added, fell }, list } — `extra` = files read on their own as if in the scope (planted controls), `list` = the rows judged
 *  against (default: the tree's list file) */
export function doorCensus(repo, { store, acorn = null, extra = {}, list = null } = {}) {
  const A = acorn || createRequire(path.join(repo, 'package.json'))('acorn');
  const L = list ? { read: true, files: list } : readList(repo);
  const out = { per: {}, through: [], outside: [], launches: 0, door: 0, callees: {}, unparsed: [...store.unparsed], list: L };
  const take = (f, x) => {
    if (!x.parsed) { out.unparsed.push(`${f}: ${x.error}`); return; }
    if (!x.door && !x.outside && !x.unread) return;
    out.per[f] = x;
    out.launches += x.door + x.outside + x.unread; out.door += x.door;
    for (const [c, n] of Object.entries(x.callees)) out.callees[c] = (out.callees[c] || 0) + n;
    (x.outside || x.unread ? out.outside : out.through).push(f);
  };
  for (const [f, r] of Object.entries(store.perFile)) take(f, readingFrom(fs.readFileSync(path.join(repo, f), 'utf8'), r));
  for (const [f, src] of Object.entries(extra)) take(f, readingOf(src, { acorn: A }));
  out.judged = judge(Object.fromEntries(out.outside.map((f) => [f, out.per[f]])), L.files);
  return out;
}
/** the census on its own (the tool): the store census's pass, then the door's */
export function census(repo, { acorn = null, extra = {}, list = null } = {}) {
  const A = acorn || createRequire(path.join(repo, 'package.json'))('acorn');
  return doorCensus(repo, { store: storeCensus(repo, { acorn: A }), acorn: A, extra, list });
}

/** the row that admits a file, as the list holds it */
export const rowOf = (file, x) => `${JSON.stringify(file)}: ${JSON.stringify({ n: x.outside + x.unread, wait: x.wait })}`;
