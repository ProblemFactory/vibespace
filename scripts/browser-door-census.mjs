// THE DOOR CENSUS (主开发 r5701, lane bl-tests-chrome, 2026-11-28). Read by test-architecture §47h, and by the move tool of the unit's
// second commit. Every Chrome a suite spawns with a DevTools port goes through the door (scripts/cdp-page-target.mjs: its
// launcher keeps the browser's last lines and stamps its spawn, and its waiter applies the law of 9a759dff3 and prints the time to
// the target) — or its suite is a row of the ONE-WAY list scripts/fixtures/browser-door-list.json.
//   · THE SPELLING (r5779 MUST 1): the port switch is read as a literal, a template, a `+` join by its leftmost string, a name of the
//     file bound to one of those, or a spread of an array variable of the file (chrome-store-census.mjs launchesOf's portIn). A switch
//     built by a call, imported from another module or computed otherwise is NOT read — so a file of the scope whose TEXT names the
//     switch while no launch carrying it is read (through, outside or unread) is UNSEEN: red by name, never skipped.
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
/** COUNTED BY HAND (r5779): a file whose Chrome carries a DevTools port by a road the reading cannot follow — each READ, its launches
 *  counted here as OUTSIDE (then judged by the one-way list like any other), its `pin` the road's own text; a row whose pin no longer
 *  holds, whose file no longer names the switch or now reads a port launch, or that is gone, is STALE (red). A row marked `through`
 *  (r6023 (5)) launches through the door's launcher by that road: counted as the door's, and STALE too when its file imports nothing
 *  from the door */
export const HAND_ROWS = Object.freeze({
  'scripts/test-tailnet-reach-chrome.mjs': { n: 1, through: true, wait: 'child', why: 'its own wrapper chrome(argv, tag) launches Chrome through the door (launchChrome) with the switch its CALLER hands as a parameter (port 0), and hands the door\'s port-file waiter its child once its own stderr listener stands (r6023 (5), r6402)', pin: /async function chrome\(argv, tag\) \{\n[^\n]*\n  const c = launchChrome\(CHROME, [^\n]*\n[^\n]*\n  let err = ''; c\.stderr\.on\([^\n]*await waitPortFile\(ud, \{ child: c/ },
});
/** NAMED BY TEXT, NO PORT LAUNCH (r5779): a file whose text names the switch while every Chrome it starts carries none — each READ,
 *  its `pin` the text that names it; stale the same way */
export const TEXT_ROWS = Object.freeze({
  'scripts/test-browser-tier3-chrome.mjs': { why: 'the FORBIDDEN-flag list it asserts (AUTOMATION_FLAGS): its desktop Chrome starts with NO DevTools port, and a comment says so', pin: /const AUTOMATION_FLAGS = \[/ },
});
export const PORT_TEXT = new RegExp(PORT_SWITCH.slice(2).replace(/-/g, '[-]'));   // the switch's own words anywhere in a file's text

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
  if (/\bwait(?:PageTarget|PageList|BrowserTarget)\(\s*[^,()]+,\s*\{[^}]*\bchild\s*[:,}]/.test(s)) return 'child';   // `child: x` or the shorthand `{ child }`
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
  // ONE CALL, ONE LAUNCH: the store census reads a call's argv AND an array variable it spreads when both hold a marker (two records
  // of one call) — the door counts the call once, when any of its records names the port switch
  const calls = new Map();
  for (const l of r.launches) if (l.port && !calls.has(l.call ?? `line ${l.line}`)) calls.set(l.call ?? `line ${l.line}`, l);
  for (const l of calls.values()) {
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
 *  { added, fell }, unseen: [file] (its text names the port switch, no launch carrying it read), hand / text: [file] (the named rows met),
 *  stale: [why], list } — `extra` = files read on their own as if in the scope (planted controls), `list` = the rows judged
 *  against (default: the tree's list file) */
export function doorCensus(repo, { store, acorn = null, extra = {}, list = null, hands = HAND_ROWS, texts = TEXT_ROWS } = {}) {
  const A = acorn || createRequire(path.join(repo, 'package.json'))('acorn');
  const L = list ? { read: true, files: list } : readList(repo);
  const out = { per: {}, through: [], outside: [], unseen: [], stale: [], hand: [], text: [], launches: 0, door: 0, callees: {}, unparsed: [...store.unparsed], list: L };
  const seenRows = new Set();
  const take = (f, x0, src) => {
    if (!x0.parsed) { out.unparsed.push(`${f}: ${x0.error}`); return; }
    let x = x0;
    const none = !x.door && !x.outside && !x.unread, hand = hands[f], text = texts[f];
    if (hand || text) { seenRows.add(f); const row = hand || text, noDoor = !!(hand && hand.through && !DOOR_FROM.test(src)); if (!none || !PORT_TEXT.test(src) || !row.pin.test(src) || noDoor) out.stale.push(`${f} (${!none ? 'it now reads a port launch' : !PORT_TEXT.test(src) ? 'it no longer names the switch' : !row.pin.test(src) ? 'its pin no longer holds' : 'it imports nothing from the door'})`); }
    // a row counted by hand THROUGH the door (r6023 (5)): its launch is the door's launcher, the switch its caller's — counted as the door's
    if (none && hand) { x = hand.through ? { ...x, door: hand.n, lines: ['(counted by hand through the door: browser-door-census.mjs HAND_ROWS)'], wait: hand.wait, hand: true } : { ...x, outside: hand.n, lines: ['(counted by hand: browser-door-census.mjs HAND_ROWS)'], wait: hand.wait, hand: true }; out.hand.push(f); }
    else if (none && text) { out.text.push(f); return; }
    else if (none) { if (PORT_TEXT.test(src)) out.unseen.push(f); return; }
    out.per[f] = x;
    out.launches += x.door + x.outside + x.unread; out.door += x.door;
    for (const [c, n] of Object.entries(x.callees)) out.callees[c] = (out.callees[c] || 0) + n;
    (x.outside || x.unread ? out.outside : out.through).push(f);
  };
  for (const [f, r] of Object.entries(store.perFile)) { const src = fs.readFileSync(path.join(repo, f), 'utf8'); take(f, readingFrom(src, r), src); }
  for (const [f, src] of Object.entries(extra)) take(f, readingOf(src, { acorn: A }), src);
  for (const f of [...Object.keys(hands), ...Object.keys(texts)]) if (!seenRows.has(f)) out.stale.push(`${f} (${fs.existsSync(path.join(repo, f)) ? 'it holds no Chrome launch the store census reads' : 'gone'})`);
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
