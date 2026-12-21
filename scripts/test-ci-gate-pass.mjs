#!/usr/bin/env node
// THE RELEASE GATE'S OWN GATE, PART 10 OF 11 — THE ONE PASS AND ITS THREE READERS (主开发 r10415 / r10428, lane bl-ci, 2026-12-09).
// test-ci-gate read about 9 s alone on three tips, one UTC reading at 11.5 s, against a row stale at 6.9 s. A never-lined probe
// (e4d32be92) read where the seconds went. §2 tier hygiene's own legs took about 1.6 s. THE ONE PASS — the acorn pass over every
// script under scripts/ (1991 at a389b3e3d) for §2k, §2m and §2p — took 4159 / 4201 ms; the section profile charged it to §2, since
// it ran at the top level after §2's block. The pass grows with every script in the tree, so it stands alone here with its three
// readers, keeping their numbers (the tree's notes «§2k», «§2m», «§2p» find them in this file), their text word for word. The pass
// prints a header line of its own (§2kmp), so the profile names it. test-ci-gate §1 pins that this file is a fast row and holds the
// pass and the three, and that test-ci-gate holds none of them. What the parts share is scripts/ci-gate-kit.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import './scratch.mjs';   // THE ORDER (r1857): scratch.mjs is the first import after node's own
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { SUITES } from './ci.mjs';
import { REPO, ok, report } from './ci-gate-kit.mjs'; // the shared kit of the gate's parts
// B-54a9 (主开发 r2462): THE SECTION PROFILE — PRINTED, never judged. Each «\n§…» header this file prints opens a section; the
// end prints every section's own milliseconds (the process's start to the first header = the imports), the largest first, so
// the suite's cost is read by section, not guessed.
const PROFILE = [['(start → the first section: the imports)', 0]];
{ const log = console.log.bind(console); console.log = (...a) => { if (typeof a[0] === 'string' && a[0].startsWith('\n§')) PROFILE.push([a[0].slice(1, 90), performance.now()]); return log(...a); }; }
// (the section profile of test-ci-gate, the same lines: this part prints its own)
const printProfile = () => {
  const marks = [...PROFILE, ['(end)', performance.now()]];
  const rows = marks.slice(0, -1).map(([name, t], k) => [name, Math.round(marks[k + 1][1] - t)]).sort((x, y) => y[1] - x[1]);
  console.log(`\nTHE SECTION PROFILE (B-54a9; printed, never judged): ${rows.length} part(s), ${Math.round(performance.now())} ms from the process's start`);
  for (const [name, ms] of rows) console.log(`  · ${String(ms).padStart(6)} ms  ${name}`);
};

// ── THE ONE PASS (主开发 r2572 (5), row B-54a9, lane bl-tests-a, 2026-11-22). Four sections parsed every script with acorn: §2e (the
// wall-clock census over the fast tier), §2k (old page-target loops), §2m (old app waits) and §2p (last-read waits). Measured alone,
// they were 17.5 + 3.3 + 1.7 + 3.1 s of a 36 s run. Each script under scripts/ is now READ ONCE and PARSED AT MOST ONCE here; its
// tree goes to each reader and is dropped before the next file (a run's worth of trees is never held). The tree is the census's own
// strict parse (wall-clock-census PARSE_OPTIONS, locations on). The three that also accept a top-level `return` get a lenient
// parse only for a file the strict one refuses, so each gets the tree or the error its own parse gave. While the census shared it, it
// went LAST on each tree, since its walk writes a parent link into every node (the guard below still refuses such a tree to a helper:
// a unit check of treeOf, as no road here walks a census over the pass's trees any more). Each section reads its own results
// below, in its own order, and falls back to its own parse for a file the pass did not see.
// THE NINTH PART (row B-54a9, 主开发 r4734's fallback, lane bl-ci, 2026-11-26): §2e is scripts/test-ci-gate-scripts.mjs, on its own
// parse of the fast suites; this pass serves §2k, §2m and §2p alone — the census's half of each file's road is gone, its guard stays.
console.log('\n§2kmp THE ONE PASS: every script under scripts/ read once and parsed at most once, for §2k, §2m and §2p');
let ONE_PASS = null;
const ONE_PASS_GUARD = 'THE ONE PASS: this tree was already walked by the census (its parent links are on it) — a helper never reads it';
const onePass = async () => {
  const t0 = performance.now(), acorn = createRequire(import.meta.url)('acorn');
  const WC = await import('./wall-clock-census.mjs');
  const { oldPageLoops } = await import('./cdp-page-target.mjs'), { oldAppWaits } = await import('./cdp-page-load.mjs'), { lastReadWaits } = await import('./last-read-waits.mjs');
  const LENIENT_KEYS = ['ecmaVersion', 'sourceType', 'allowHashBang', 'allowAwaitOutsideFunction', 'allowReturnOutsideFunction', 'locations'];
  const lenientAsk = (o) => !!o && o.ecmaVersion === 'latest' && o.sourceType === 'module' && o.allowHashBang === true && o.allowAwaitOutsideFunction === true && o.allowReturnOutsideFunction === true && Object.keys(o).every((k) => LENIENT_KEYS.includes(k));
  const treeOf = (text) => {   // one file's parse, made at the first ask, at most once each way
    let strict = null, strictErr = null, lenient = null, lenientErr = null, s = false, l = false;
    const getStrict = () => { if (!s) { s = true; try { strict = acorn.parse(text, WC.PARSE_OPTIONS); } catch (e) { strictErr = e; } } return !strictErr; };
    return {
      parses: () => (s ? 1 : 0) + (l ? 1 : 0),
      strict: (src) => { if (src !== text) return acorn.parse(src, WC.PARSE_OPTIONS); if (!getStrict()) throw strictErr; return strict; },
      acorn: { parse: (src, o) => {
        if (src !== text || !lenientAsk(o)) return acorn.parse(src, o);   // a page's own code a suite ships, a planted text: its own parse
        // THE GUARD (主开发 r3135 (4)): the census's walk writes a parent link into every node, the root's included; a helper never reads
        // such a tree (its walk would follow the link back up): refused BY NAME, so the helper says it could not read the file
        if (getStrict() && Object.prototype.hasOwnProperty.call(strict, '_p')) throw new Error(ONE_PASS_GUARD);
        if (getStrict()) return strict;
        if (!l) { l = true; try { lenient = acorn.parse(text, { ...WC.PARSE_OPTIONS, allowReturnOutsideFunction: true }); } catch (e) { lenientErr = e; } }
        if (lenientErr) throw lenientErr;
        return lenient;
      } },
    };
  };
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'node_modules' ? [] : walk(path.join(d, x.name))) : /\.(mjs|js|cjs)$/.test(x.name) ? [path.join(d, x.name)] : []));
  const files = walk(path.join(REPO, 'scripts'));
  const suiteAt = new Set(SUITES.map((r) => path.join(REPO, 'scripts', r.name + '.mjs')));
  // ONE FILE'S ROAD (the pass and its controls run the same one): the three helpers on the shared tree (the census is the ninth part's)
  const perFile = (text, { suite = false } = {}) => {
    const one = treeOf(text), out = { pageLoops: oldPageLoops(text, one.acorn), appWaits: oldAppWaits(text, one.acorn) };
    if (suite) out.lastReads = lastReadWaits(text, one.acorn);
    out.parses = one.parses();
    return out;
  };
  const pageLoops = new Map(), appWaits = new Map(), lastReads = new Map();
  let parses = 0;
  for (const f of files) {
    const r = perFile(fs.readFileSync(f, 'utf8'), { suite: suiteAt.has(f) });
    pageLoops.set(f, r.pageLoops); appWaits.set(f, r.appWaits);
    if (r.lastReads) lastReads.set(f, r.lastReads);
    parses += r.parses;
  }
  console.log(`  (THE ONE PASS, r2572 (5): ${files.length} scripts read once, ${parses} parse(s) for §2k · §2m · §2p, ${Math.round(performance.now() - t0)} ms; printed, never judged)`);
  return { pageLoops, appWaits, lastReads, perFile, treeOf, WC };
};
ONE_PASS = await onePass();   // THE ONE PASS for §2k, §2m and §2p, where §2e ran it (§2e is the ninth part's: B-54a9, r4734)
{
  const WC = ONE_PASS.WC;   // the census module the guard leg plants with (the pass imported it for its parse options)
  // THE ONE PASS'S GUARD (主开发 r3135 (4)): a helper never reads a tree the census already walked — planted the WRONG way round (the census
  // first, on a text with a clock), the helper's ask is REFUSED by name, so its section says it could not read that file
  {
    const t = "const t0 = Date.now();\nif (Date.now() - t0 > 5) console.log('x');\n";
    const one = ONE_PASS.treeOf(t);
    const row = WC.censusRow({ name: 'planted-guard', tier: 'fast' }, t, one.strict);   // the census FIRST: its walk links every node
    let refused = null;
    try { one.acorn.parse(t, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, locations: true }); } catch (e) { refused = e.message; }
    ok(Array.isArray(row.findings) && refused === ONE_PASS_GUARD, `THE ONE PASS'S GUARD (r3135 (4)): a tree the census walked is never handed to a helper — the census first, then a helper's ask: ${refused ? 'refused by name' : 'NOT refused'}`);
  }
}

// ── §2k ONE PAGE-TARGET WAITER (B-fcae, lane bl-tests-chrome, 2026-11-18: test-age-badge-chrome «chrome never came up» on the
// hotfix's hosted run — a launch poll whose OWN wait was only on its error road gave up in ~70 ms on a Chrome whose DevTools
// endpoint answered before its page target was listed; 58 copies of that loop in 53 scripts, in six layouts). Every script asks
// the one waiter, scripts/cdp-page-target.mjs (waitPageTarget / waitPageList: a miss ALWAYS waits, each ask bounded, a deadline,
// the browser's exit ends it, the cause SAID), and NO loop anywhere under scripts/ compares something to 'page' with all its own
// waits on its error road — found by the tree (oldPageLoops over acorn), not a spelling. CONTROLS run the same detector: eight
// old shapes (each layout seen, two quote styles, a destructured type, other sleep names, a setTimeout promise, a .catch
// callback, the list kept) ARE found; five correct ones (the waiter, a wait outside the catch, a second wait, a wait in the
// loop's update, a correct nested waiter inside an outer loop) are NOT. The waiter's legs are COUNTS and an injected clock.
console.log('\n§2k one page-target waiter: no loop under scripts/ waits for a page target only on its error road (any layout)');
{
  const acorn = createRequire(import.meta.url)('acorn');
  const { waitPageTarget, waitPageList, oldPageLoops } = await import('./cdp-page-target.mjs');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'node_modules' ? [] : walk(path.join(d, x.name))) : /\.(mjs|js|cjs)$/.test(x.name) ? [path.join(d, x.name)] : []));
  const files = walk(path.join(REPO, 'scripts')), found = [], unread = [];
  for (const f of files) for (const h of (ONE_PASS.pageLoops.get(f) || oldPageLoops(fs.readFileSync(f, 'utf8'), acorn))) (h.error ? unread : found).push(`${path.relative(REPO, f)}:${h.line}${h.error ? ' ' + h.error.slice(0, 60) : ''}`);
  ok(files.length > 300 && found.length === 0, `no loop under scripts/ waits for a page target only on its error road — ${files.length} scripts walked (subfolders too), ${found.length} carry it${found.length ? ': ' + found.slice(0, 8).join(', ') : ''}`);
  ok(unread.length === 0, `…and every script that quotes 'page' parsed (an unparsable one would hide a loop): ${unread.length ? unread.slice(0, 4).join(', ') : 'all'}`);
  const U = '`http://127.0.0.1:${P}/json`';
  const OLD = {
    'one line': `for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(${U})).json()).find((t) => t.type === 'page'); } catch { await sleep(250); } }`,
    'compact': `for(let i=0;i<40&&!target;i++){try{target=(await(await fetch(${U})).json()).find(t=>t.type==='page');}catch{await sleep(250);}}`,
    'its try on lines': `for (let i = 0; i < 40 && !target; i++) {\n  try {\n    const list = await (await fetch(${U})).json();\n    target = list.find((t) => t.type == "page");\n  } catch { await sleep(250); }\n}`,
    'a destructured type, pause': `for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(${U})).json()).find(({ type }) => type === 'page'); } catch { await pause(250); } }`,
    'while, the url a const, nap': `const u = ${U}; while (!target) { try { const l = await (await fetch(u)).json(); target = l.find((t) => 'page' === t.type); } catch { await nap(200); } }`,
    'a setTimeout promise': `for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(${U})).json()).find((t) => t.type === 'page'); } catch { await new Promise((r) => setTimeout(r, 250)); } }`,
    'a .catch callback': `for (let i = 0; i < 40 && !target; i++) { target = await fetch(${U}).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => sleep(250)); }`,
    'the list kept': `for (let i = 0; i < 80 && !list; i++) { try { const l = await (await fetch('http://127.0.0.1:' + P + '/json')).json(); if (l.some((t) => t.type === 'page')) list = l; } catch { await sleep(200); } }`,
  };
  const CURED = {
    'the waiter': `target = await waitPageTarget(P, { polls: 40, everyMs: 250 });`,
    'a wait outside the catch': `for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(${U})).json()).find((t) => t.type === 'page'); } catch { } if (!target) await sleep(250); }`,
    'a second wait': `for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(${U})).json()).find((t) => t.type === 'page'); } catch { await sleep(50); } await pause(200); }`,
    'a wait in the update': `for (let i = 0; i < 40 && !target; i += (await sleep(250)) || 1) { try { target = (await (await fetch(${U})).json()).find((t) => t.type === 'page'); } catch { await sleep(250); } }`,
    'a correct nested waiter': `for (const face of faces) { for (let i = 0; i < 40 && !t; i++) { try { t = (await (await fetch(${U})).json()).find((x) => x.type === 'page'); } catch { } if (!t) await sleep(250); } try { await go(face); } catch { await sleep(100); } }`,
  };
  const seenOld = Object.entries(OLD).map(([k, v]) => [k, oldPageLoops(v, acorn).length]), seenCured = Object.entries(CURED).map(([k, v]) => [k, oldPageLoops(v, acorn).length]);
  // THE ONE PASS (主开发 r3135 (2)): over this section's planted texts the pass's road gives oldPageLoops the answer its own parse gives
  const passK = Object.entries({ ...OLD, ...CURED }).filter(([, v]) => JSON.stringify(ONE_PASS.perFile(v).pageLoops) !== JSON.stringify(oldPageLoops(v, acorn))).map(([k]) => k);
  ok(!passK.length && Object.values(OLD).every((v) => ONE_PASS.perFile(v).pageLoops.length > 0), `THE ONE PASS (r3135 (2)): over this section's planted texts the pass hands oldPageLoops what its own parse gives — each old form found through it too${passK.length ? ' — DIFFERS: ' + passK.join(', ') : ''}`);
  ok(seenOld.every(([, n]) => n === 1), `CONTROLS: each old shape, planted, is FOUND by the tree (${seenOld.map(([k, n]) => `${k} ${n}`).join(' · ')})`);
  ok(seenCured.every(([, n]) => n === 0), `CONTROLS: the correct shapes are NOT found (${seenCured.map(([k, n]) => `${k} ${n}`).join(' · ')})`);
  const stub = (pageAt, die = 0) => { let asks = 0; return { list: async () => { ++asks; if (die && asks >= die) throw new Error('refused'); return asks >= pageAt ? [{ type: 'browser' }, { type: 'page', id: 'p1' }] : [{ type: 'browser' }]; }, asks: () => asks }; };
  const s1 = stub(4); let naps = 0;
  const t = await waitPageTarget(0, { polls: 10, everyMs: 1, list: s1.list, sleep: async () => { naps++; }, quiet: true });
  ok(!!t && t.id === 'p1' && s1.asks() === 4 && naps === 3, `the waiter asks until the page is listed and WAITS after every page-less answer (asks ${s1.asks()}, waits ${naps}: three misses, three waits)`);
  const s2 = stub(99, 3); let naps2 = 0;
  const none = await waitPageTarget(0, { polls: 5, everyMs: 1, list: s2.list, sleep: async () => { naps2++; }, quiet: true });
  ok(none === null && s2.asks() === 5 && naps2 === 4 && /did not answer/.test(String(waitPageTarget.lastSeen)), `…at its bound it answers null after five asks and four waits (none after the last), saying what the LAST ask saw («${waitPageTarget.lastSeen}»)`);
  const s3 = stub(2); const dead = { exitCode: 1, signalCode: null };
  const gone = await waitPageList(0, { polls: 10, everyMs: 1, list: s3.list, sleep: async () => {}, child: dead, quiet: true });
  ok(gone === null && s3.asks() === 0 && /exited/.test(String(waitPageList.lastSeen)), `…a browser that EXITED ends the wait at once, asking nothing («${waitPageList.lastSeen}»)`);
  const s4 = stub(99); let clock = 0;
  const late = await waitPageTarget(0, { polls: 80, everyMs: 200, deadlineMs: 1000, list: async () => { clock += 300; return s4.list(); }, sleep: async (ms) => { clock += ms; }, now: () => clock, quiet: true });
  ok(late === null && s4.asks() === 2 && /deadline/.test(String(waitPageTarget.lastSeen)), `…and a DEADLINE ends it whatever the polls left: an endpoint that takes 300 ms an ask, 200 ms between, a 1000 ms deadline ⇒ ${s4.asks()} asks of 80 (an injected clock, no wall time)`);
  const s5 = stub(1); const l5 = await waitPageList(0, { polls: 3, everyMs: 1, list: s5.list, sleep: async () => {}, quiet: true });
  ok(Array.isArray(l5) && l5.length === 2, 'waitPageList answers the WHOLE list once it holds a page (the callers that read other targets too)');
}

// ── §2m THE ONE PAGE LOAD (B-1217 member 13, lane lg-leak-census, 主开发 r434 / r443 2026-11-20 — hosted run 44786427248:
// test-foryou-honest-chrome «page threw: ReferenceError: app is not defined», red then green; placed by
// the coordinator's readers). Twelve suites loaded the app with one copied shape: navigate, an UNCHECKED wait for window.app
// (the old document can answer it before the navigation commits, and its timeout was swallowed), then a bare evaluate of app.ready,
// which could land in a document whose boot had not run. They ask scripts/cdp-page-load.mjs loadPage now: the wait is tied to the
// navigation's own loader, the old document is marked, and a timeout is a NAMED red. THE CENSUS (oldAppWaits over acorn, every
// script under scripts/): the old shape outside its NAMED DEBT rows is red by name; each debt row is exact (a cure lowers its row in
// the same commit). THE HELPER over a FAKE PAGE (node:vm documents, an injected clock: no Chrome, no wall time): the old document
// answering first is never taken, by the loader and by the mark alone; a commit that never comes, a failed navigation, a
// same-document navigation and a dead page are named; RED CONTROL: the copied helper's own steps over the same fake throw the
// hosted ReferenceError (its wait renamed, so this file carries no old shape for the census to read).
// cdp-protocol-under-test — §2m's 'Page.navigate' literals are CDP MESSAGES to a FAKE page (node:vm documents), never a page of
// VibeSpace's: test-architecture §47's onboarding rule has no wizard to judge here (test-browser-windows declares the same)
console.log('\n§2m one page load: a suite waits for the NEW document\'s app, tied to its navigation — the old shape is red by name');
{
  const acorn = createRequire(import.meta.url)('acorn');
  const vm = await import('node:vm');
  const { loadPage, afterNavigation, oldAppWaits, APP_BOOTED, LOAD_MARK } = await import('./cdp-page-load.mjs');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'node_modules' ? [] : walk(path.join(d, x.name))) : /\.(mjs|js|cjs)$/.test(x.name) ? [path.join(d, x.name)] : []));
  const files = walk(path.join(REPO, 'scripts')), found = new Map(), unread = [];
  for (const f of files) for (const h of (ONE_PASS.appWaits.get(f) || oldAppWaits(fs.readFileSync(f, 'utf8'), acorn))) { const k = path.relative(REPO, f); if (h.error) unread.push(`${k} ${h.error.slice(0, 60)}`); else found.set(k, [...(found.get(k) || []), h.line]); }
  // THE NAMED DEBT: 0 since unit 2 (B-1217 (13), 2026-11-20). Each site was READ: a navigation the suite starts goes through
  // loadPage / afterNavigation; a page the suite has SEEN land, or one that may stay the same document (a cache restore, a HELD
  // reload), keeps its own wait CHECKED (test-mobile-back-chrome settle(): a timeout is a named red) — said in that suite, no row
  // here. A new old shape needs a row with its count and why, or the cure.
  const DEBT = {};
  const sites = [...found.values()].reduce((a, l) => a + l.length, 0), owed = Object.values(DEBT).reduce((a, [n]) => a + n, 0);
  const over = [...found].filter(([f, l]) => !DEBT[f] || l.length !== DEBT[f][0]).map(([f, l]) => `${f} line ${l.join(', ')} (its debt row: ${DEBT[f] ? DEBT[f][0] : 'none'})`);
  const stale = Object.keys(DEBT).filter((f) => !found.has(f));
  ok(files.length > 300 && over.length === 0 && stale.length === 0,
    `no script carries the old load shape beyond its named debt — ${files.length} scripts walked, ${sites} site(s): ${[...found].map(([f, l]) => `${path.basename(f)} ${l.join('/')}`).join(' · ') || 'none'}; debt ${owed} in ${Object.keys(DEBT).length} file(s)${over.length ? ' — RED: ' + over.join('; ') : ''}${stale.length ? ' — a debt row whose file is cured (lower it): ' + stale.join(', ') : ''}`);
  ok(Object.values(DEBT).every(([n, why]) => n > 0 && why.length > 20), `…each debt row names its count and why (${Object.keys(DEBT).length ? Object.entries(DEBT).map(([f, [n]]) => `${path.basename(f)} ${n}`).join(' · ') : 'none left: unit 2 cured the five sites in four files'})`);
  ok(unread.length === 0, `…and every script that names window.app parsed (an unparsable one would hide the shape): ${unread.length ? unread.slice(0, 4).join(', ') : 'all'}`);
  const OLD = {
    'the copied load': "const load = async () => { await cdp('Page.navigate', { url: U }); await waitFor('!!(window.app && app.ready)', 30000); await evalJs('app.ready.then(() => true)'); };",
    'on its own lines, templates': "async function boot() {\n  await cdp('Page.navigate', { url: U });\n  await waitFor(`!!(window.app && app.ready)`, 20000);\n  await evalJs(`app.ready.then(() => true)`);\n}",
    'a member wait, another read': "await page.waitForApp('!!window.app', 9000); await page.evaluate('app.wm.windows.size');",
    'in a switch case': "switch (k) { case 1: await waitFor('!!window.app'); await evalJs('app.ready'); break; }",
  };
  const CURED = {
    'the one page load': "await loadPage(cdp, U); await evalJs('app.ready.then(() => true)');",
    'a checked wait': "if (!(await waitFor('!!(window.app && app.ready)', 30000))) throw new Error('never booted'); await evalJs('app.ready.then(() => true)');",
    'a wait kept': "const booted = await waitFor('!!(window.app && app.ready)', 12000); await evalJs('app.ready.then(() => true)');",
    'a guarded read next': "await waitFor('!!window.app', 20000); await evalJs('window.app && app.ready');",
    'a wait for something else': "await waitFor('!!document.body', 20000); await evalJs('app.ready.then(() => true)');",
  };
  const seenOld = Object.entries(OLD).map(([k, v]) => [k, oldAppWaits(v, acorn).length]), seenCured = Object.entries(CURED).map(([k, v]) => [k, oldAppWaits(v, acorn).length]);
  // THE ONE PASS (主开发 r3135 (2)): over this section's planted texts the pass's road gives oldAppWaits the answer its own parse gives
  const passM = Object.entries({ ...OLD, ...CURED }).filter(([, v]) => JSON.stringify(ONE_PASS.perFile(v).appWaits) !== JSON.stringify(oldAppWaits(v, acorn))).map(([k]) => k);
  ok(!passM.length && Object.values(OLD).every((v) => ONE_PASS.perFile(v).appWaits.length > 0), `THE ONE PASS (r3135 (2)): over this section's planted texts the pass hands oldAppWaits what its own parse gives — each old form found through it too${passM.length ? ' — DIFFERS: ' + passM.join(', ') : ''}`);
  ok(seenOld.every(([, n]) => n === 1), `CONTROLS: each old shape, planted, is FOUND by the tree (${seenOld.map(([k, n]) => `${k} ${n}`).join(' · ')})`);
  ok(seenCured.every(([, n]) => n === 0), `CONTROLS: the correct shapes are NOT found (${seenCured.map(([k, n]) => `${k} ${n}`).join(' · ')})`);

  // A FAKE PAGE: each document is a node:vm context whose window is itself; `app` appears when the document boots. Every CDP ask is
  // one tick: a navigation commits `commitAfter` ticks after its navigate, its app boots `bootAfter` ticks after the commit.
  const fakePage = ({ commitAfter = 3, bootAfter = 2, errorText = null, sameDoc = false, neverCommit = false, lyingTree = false, deadAt = 0, markFails = false } = {}) => {
    let ticks = 0, pending = null, newLoader = null;
    const mkDoc = (loader, booted) => { const ctx = vm.createContext({}); ctx.window = ctx; if (booted) ctx.app = { ready: Promise.resolve(true) }; return { loader, ctx, bootsAt: Infinity }; };
    let doc = mkDoc('L-old', true);   // the document before the navigation: its app booted long ago
    const asked = [];
    const call = async (method, params = {}) => {
      ticks++; asked.push(method);
      if (deadAt && ticks >= deadAt) throw new Error(`cdp ${method}: no answer in 45000 ms`);
      if (markFails && method === 'Runtime.evaluate' && String(params.expression).includes(`window.${LOAD_MARK} = `)) throw new Error('Runtime.evaluate: Execution context was destroyed.');
      if (pending && ticks >= pending.commitAt) { doc = pending.doc; doc.bootsAt = ticks + bootAfter; pending = null; }
      if (doc.bootsAt <= ticks && !doc.ctx.app) doc.ctx.app = { ready: Promise.resolve(true) };
      if (method === 'Page.navigate') {
        if (errorText) return { frameId: 'F', errorText };
        if (sameDoc) return { frameId: 'F' };
        newLoader = `L-new-${ticks}`; if (!neverCommit) pending = { doc: mkDoc(newLoader, false), commitAt: ticks + commitAfter };
        return { frameId: 'F', loaderId: newLoader };
      }
      if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'F', loaderId: lyingTree && newLoader ? newLoader : doc.loader } } };
      if (method === 'Runtime.evaluate') {
        try { let v = vm.runInContext(params.expression, doc.ctx); if (params.awaitPromise && v && typeof v.then === 'function') v = await v; return { result: { type: typeof v, value: v } }; }
        catch (e) { return { result: { type: 'object' }, exceptionDetails: { text: 'Uncaught', exception: { description: `${e.name}: ${e.message}` } } }; }
      }
      return {};
    };
    return { call, asked, doc: () => doc, ticks: () => ticks };
  };
  const clock = () => { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; } }; };
  const U = 'http://127.0.0.1:1/';
  const tryLoad = async (fake, opts = {}) => { const c = clock(); try { return { ok: await loadPage(fake.call, U, { ...c, ...opts }), tookMs: c.now() }; } catch (e) { return { err: e, tookMs: c.now() }; } };
  // (1) the old document answers the boot test until the commit: loadPage takes only the new one
  const f1 = fakePage({ commitAfter: 4, bootAfter: 3 }), r1 = await tryLoad(f1);
  ok(r1.ok && f1.doc().loader.startsWith('L-new') && !!f1.doc().ctx.app && f1.doc().ctx[LOAD_MARK] === undefined && r1.ok.asks > 1,
    `the old document's answer is never taken: loadPage returned only once the navigation's own document booted (loader ${f1.doc().loader}, ${r1.ok ? r1.ok.asks : '?'} ask(s), ${r1.tookMs} ms on the injected clock; the asks: ${f1.asked.join(' ')})${r1.err ? ' — threw: ' + r1.err.message : ''}`);
  // (1b) THE MARK ALONE: a frame tree that names the new loader before the commit (a lying answer) — the old document carries the mark
  const f1b = fakePage({ commitAfter: 4, bootAfter: 2, lyingTree: true }), r1b = await tryLoad(f1b);
  ok(r1b.ok && f1b.doc().loader.startsWith('L-new') && !!f1b.doc().ctx.app, `…and by the mark alone: with a frame tree that names the new loader before the commit, the old (marked) document is still never taken (${r1b.ok ? r1b.ok.asks : '?'} ask(s))${r1b.err ? ' — threw: ' + r1b.err.message : ''}`);
  // (2) a commit that never comes: a NAMED red at the bound, on the clock that schedules the polls
  const f2 = fakePage({ neverCommit: true }), r2 = await tryLoad(f2, { bootMs: 3000, everyMs: 150 });
  ok(!!r2.err && /the app never booted in 3 s after the navigation to http:\/\/127\.0\.0\.1:1\/ — last seen: the old document still answers/.test(r2.err.message) && r2.tookMs >= 3000 && r2.tookMs < 3300,
    `a navigation that never commits is a NAMED red at its bound («${r2.err ? r2.err.message.slice(0, 170) : 'no error'}», at ${r2.tookMs} ms on the injected clock) — never a later ReferenceError`);
  // (3) a failed navigation, (4) a same-document navigation (no new loader: the marked document stays)
  const r3 = await tryLoad(fakePage({ errorText: 'net::ERR_CONNECTION_REFUSED' }));
  ok(!!r3.err && /the navigation to http:\/\/127\.0\.0\.1:1\/ failed \(net::ERR_CONNECTION_REFUSED\)/.test(r3.err.message) && r3.tookMs === 0, `a failed navigation is named at once («${r3.err ? r3.err.message.slice(0, 120) : 'no error'}»)`);
  const r4 = await tryLoad(fakePage({ sameDoc: true }), { bootMs: 1500 });
  ok(!!r4.err && /never booted in 2 s .* no new document has booted yet \(the old one carries the mark\)/.test(r4.err.message), `a navigation that makes no new document is named, not taken from the old one («${r4.err ? r4.err.message.slice(0, 170) : 'no error'}»)`);
  // (5) a dead page ends the wait at once through the caller's own rule (test-phone-titlebar-ui's deadPage)
  const f5 = fakePage({ neverCommit: true, deadAt: 4 }), r5 = await tryLoad(f5, { fatal: (e) => /no answer in/.test(e.message) });
  ok(!!r5.err && /^cdp Page\.getFrameTree: no answer in/.test(r5.err.message) && f5.ticks() === 4, `a dead page ends the wait at once through the caller's fatal rule («${r5.err ? r5.err.message : 'no error'}», ${f5.ticks()} asks)`);
  // (6) afterNavigation — a navigation the PAGE makes (unit 2): the act starts it, the old document is marked BEFORE the act, and
  // only the new one's boot counts (no loader is known: the mark alone ties the wait)
  const tryAfter = async (fake, opts = {}) => { const c = clock(); try { return { ok: await afterNavigation(fake.call, () => fake.call('Page.navigate', { url: U }), { ...c, ...opts }), tookMs: c.now() }; } catch (e) { return { err: e, tookMs: c.now() }; } };
  const f6 = fakePage({ commitAfter: 4, bootAfter: 3 }), r6 = await tryAfter(f6, { what: 'after location.href (a fake)' });
  ok(r6.ok && f6.doc().loader.startsWith('L-new') && !!f6.doc().ctx.app && f6.doc().ctx[LOAD_MARK] === undefined && r6.ok.loaderId === null,
    `afterNavigation: the old document's answer is never taken — it returned once the act's new document booted (${r6.ok ? r6.ok.asks : '?'} ask(s), by the mark alone: no loader)${r6.err ? ' — threw: ' + r6.err.message : ''}`);
  const r7 = await tryAfter(fakePage({ sameDoc: true }), { bootMs: 1500, what: 'after a hash change (a fake)' });
  ok(!!r7.err && /^afterNavigation: the app never booted in 2 s after a hash change \(a fake\) — last seen: no new document has booted yet \(the old one carries the mark\)/.test(r7.err.message),
    `…an act that makes no new document (a hash, a cache restore) is NAMED at its bound, never taken from the marked one («${r7.err ? r7.err.message.slice(0, 170) : 'no error'}») — such a site keeps its own wait`);
  // (6b) the round wes858b0x's should: a mark that cannot be set leaves afterNavigation NOTHING to tie its wait to — a named red,
  // and the act is never started (loadPage keeps the loader, so its mark's failure is not one)
  const f6b = fakePage({ markFails: true }), r6b = await tryAfter(f6b, { what: 'after location.href (a fake)', fatal: undefined });
  ok(!!r6b.err && /^afterNavigation: the old document could not be marked after location\.href \(a fake\) — the mark's ask failed: Runtime\.evaluate: Execution context was destroyed/.test(r6b.err.message) && !f6b.asked.includes('Page.navigate'),
    `afterNavigation: a mark that cannot be set is a NAMED red and the act never runs («${r6b.err ? r6b.err.message.slice(0, 160) : 'no error'}»; asks: ${f6b.asked.join(' ')}) — and an option passed as undefined (fatal) keeps its default`);
  const r6c = await tryLoad(fakePage({ markFails: true, commitAfter: 2, bootAfter: 2 }));
  ok(!!r6c.ok, `…loadPage over the same failed mark still loads, tied by the loader alone (${r6c.ok ? r6c.ok.asks + ' ask(s)' : r6c.err.message})`);
  // RED CONTROL (unit 2): the old settle's own steps after a page-led navigation (the act, an unchecked wait, a bare evaluate)
  const fc2 = fakePage({ commitAfter: 2, bootAfter: 3 }), cc2 = clock();
  let red2 = null; try { await fc2.call('Page.navigate', { url: U }); const e1 = await fc2.call('Runtime.evaluate', { expression: APP_BOOTED, returnByValue: true }); const e2 = await fc2.call('Runtime.evaluate', { expression: 'app.ready.then(() => true)', awaitPromise: true, returnByValue: true }); if (e2.exceptionDetails) throw new Error('page threw: ' + e2.exceptionDetails.exception.description); red2 = e1; } catch (e) { red2 = e; }
  const r8 = await tryAfter(fakePage({ commitAfter: 2, bootAfter: 3 }));
  ok(red2 instanceof Error && red2.message === 'page threw: ReferenceError: app is not defined' && !!r8.ok && cc2.now() === 0,
    `RED CONTROL (unit 2): the old settle after a page-led navigation throws the same red over the same fake («${red2 instanceof Error ? red2.message : 'it did not throw'}»: the old document answered, the bare evaluate met the new one before its boot); afterNavigation over it is green (${r8.ok ? r8.ok.asks + ' ask(s)' : r8.err.message})`);
  // RED CONTROL: the copied helper's own steps (navigate, an unchecked wait, a bare evaluate) over the same fake as (1)
  const copied = async (call, url, { now, sleep }) => {
    const evalJs = async (expr) => { const r = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
    const pollFor = async (expr, ms) => { const t0 = now(); while (now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
    await call('Page.navigate', { url });
    const booted = await pollFor(APP_BOOTED, 30000);   // the copy dropped this value; kept here only so this file holds no old shape
    await evalJs('app.ready.then(() => true)');
    return booted;
  };
  const fc = fakePage({ commitAfter: 2, bootAfter: 3 }), cc = clock();
  let red = null; try { await copied(fc.call, U, cc); } catch (e) { red = e; }
  const fl = fakePage({ commitAfter: 2, bootAfter: 3 }), rl = await tryLoad(fl);
  ok(!!red && red.message === 'page threw: ReferenceError: app is not defined' && !!rl.ok,
    `RED CONTROL: the copied load over the same fake throws the hosted red («${red ? red.message : 'it did not throw'}»: the old document answered the wait, the bare evaluate landed in the new one before its boot); loadPage over it is green (${rl.ok ? rl.ok.asks + ' ask(s)' : rl.err.message})`);
  // ── THE SETTLED OPTION (主开发 r14973, lane bl-tests-chrome): the boot's settled facts through the loader, a NAMED option ──
  // THE SCENE, by construction: a fake document whose restore ends only `settleAfter` asks after its app is there, so a loader that
  // returns at app.ready returns while it is STILL RESTORING. The facts are scripts/joint-step.mjs bootSettled's (one copy); the page
  // gets the few globals they read (history, location, document, performance, timers — a desktop page: no phone, no sidebar).
  const settledPage = (o = {}, settleAfter = 6) => {
    const f = fakePage(o); let asks = 0;
    const dress = (ctx) => { if (!ctx.app || ctx.__settleAt) return; ctx.__settleAt = asks + settleAfter; ctx.app.layoutManager = { _bootRestoring: true }; Object.assign(ctx, { history: { length: 1, state: null }, location: { pathname: '/', search: '' }, document: { getElementById: () => null }, performance, setTimeout, requestAnimationFrame: (cb) => setTimeout(cb, 0) }); };
    const call = async (method, params) => { asks++; const ctx = f.doc().ctx; dress(ctx); if (ctx.__settleAt && asks >= ctx.__settleAt) ctx.app.layoutManager._bootRestoring = false; return f.call(method, params); };
    return { ...f, call, restoring: () => { const a = f.doc().ctx.app; return !!(a && a.layoutManager && a.layoutManager._bootRestoring !== false); } };
  };
  const settledLoad = async (load, page, settled) => { const c = clock(), lines = []; try { return { ok: await load(page.call, U, { ...c, settled: settled && { log: (l) => lines.push(l), ...settled } }), tookMs: c.now(), lines }; } catch (e) { return { err: e, tookMs: c.now(), lines }; } };
  // (S1) the option awaits the facts: it returns with the restore ENDED, no ceiling line
  const sp1 = settledPage({ commitAfter: 2, bootAfter: 2 }, 6), s1 = await settledLoad(loadPage, sp1, { ceilingMs: 1000, where: 'a fake' });
  ok(!!s1.ok && s1.ok.settled === true && !sp1.restoring() && s1.lines.length === 0,
    `THE SETTLED OPTION (r14973): loadPage({ settled }) returned only once the boot's settled facts held — the fake's restore, ending 6 asks after its app, ENDED at the return (settled ${s1.ok ? s1.ok.settled : '?'}, no ceiling line)${s1.err ? ' — threw: ' + s1.err.message : ''}`);
  // (S0) FENCE (a): the default untouched — the same scene with no option returns at app.ready, as before (no `settled` in its answer)
  const sp0 = settledPage({ commitAfter: 2, bootAfter: 2 }, 6), s0 = await tryLoad(sp0);
  ok(!!s0.ok && !('settled' in s0.ok) && sp0.restoring(), `…and the DEFAULT is untouched: with no option the same scene returns at app.ready as it did — the fake STILL restoring, no «settled» in the answer (${s0.ok ? Object.keys(s0.ok).join(',') : s0.err.message})`);
  // (S2) the ceiling THE CALLER names: a document whose facts never settle — ONE line by name, the load goes on, settled false
  const sp2 = settledPage({ commitAfter: 2, bootAfter: 2 }, Infinity), s2 = await settledLoad(loadPage, sp2, { ceilingMs: 400, where: 'a fake that never settles' });
  ok(!!s2.ok && s2.ok.settled === false && s2.lines.length === 1 && /^ {2}· after a boot \(a fake that never settles\): its facts did not settle within the 400 ms ceiling — /.test(s2.lines[0]) && s2.tookMs >= 400,
    `…a ceiling reached is ONE line by name, never silent, and the load goes on («${(s2.lines[0] || 'no line').slice(0, 110)}…», ${s2.lines.length} line(s), settled ${s2.ok ? s2.ok.settled : '?'}, ${s2.tookMs} ms on the injected clock)`);
  // (S3) a ceiling not named by the caller: a named error BEFORE anything navigates
  const sp3 = settledPage(), s3 = await settledLoad(loadPage, sp3, {});
  ok(!!s3.err && /^loadPage: the settled option needs the caller's own ceiling — settled\.ceilingMs/.test(s3.err.message) && sp3.asked.length === 0,
    `…the ceiling is the CALLER's: an option naming none is a named error before anything navigates («${s3.err ? s3.err.message.slice(0, 90) : 'no error'}…», ${sp3.asked.length} ask(s))`);
  // RED CONTROL: a copy whose option returns BEFORE the facts — over the same scene as (S1) it returns while the fake is still restoring
  const MS = mutantCopies('ci-gate-settled', REPO);
  const LSRC = fs.readFileSync(path.join(REPO, 'scripts/cdp-page-load.mjs'), 'utf8');
  const early = await import(pathToFileURL(MS.write('scripts/cdp-page-load.mjs', anchored(LSRC, '  const ok = await bootSettled(', '  const ok = true || await bootSettled(', 'r14973 red: the option returns before the facts'), 'settled-early')).href);
  const spR = settledPage({ commitAfter: 2, bootAfter: 2 }, 6), sR = await settledLoad(early.loadPage, spR, { ceilingMs: 1000, where: 'a fake' });
  ok(!!sR.ok && sR.ok.settled === true && spR.restoring(),
    `RED CONTROL (r14973): a copy whose option returns BEFORE the facts answers «settled» over the same scene while the fake is STILL RESTORING — (S1)'s judgment is red on it (restoring ${spR.restoring()})${sR.err ? ' — threw: ' + sR.err.message : ''}`);
}

// ── §2p A WAIT THAT RUNS OUT SAYS SO (主开发 r1141 (2), 2026-11-21, lane bl-tests-chrome — the class of 2.369.414's mirror: the
// control of test-browser-resume-ui was read as a PRODUCT verdict because its settle() returned its last read when its bound ran
// out, with no timed-out mark). THE SHAPE (scripts/last-read-waits.mjs, read from the code, the Node code AND the page code a
// suite ships in template literals): a bounded poll that returns its READ when a separate test on it passes, and the same read
// (or one more) when its bound runs out. Its caller cannot tell «the state came» from «the bound ran out» and judges the
// product on a state that never came. Cured shapes are not named: a timed-out mark (a new object, a null or a false on
// exhaustion), or a wait whose test IS its read's truthiness. Its BREAK FORM too (r1372): a test that breaks the loop, then the read
// returned whichever way the loop ended. EVERY TIER is read (r1372: the fast tier held 2 of 773). THE RATCHET (per suite, the count it
// holds today) may only SHRINK: a wait more than its row is red by name that day; a cured one lowers its row in its cure's own commit.
// THE SPOTS IT DOES NOT READ, said: a wait SPLIT over helpers (the read in one function, its loop in another) — KNOWN, counted nine on
// 2026-11-21 and each read (none split: five honest, two the break form now read here, two silent timeouts cured through the mark);
// PAGE CODE BUILT FROM PIECES (a literal whose loop is itself an interpolated const) — NOT READ, by rule: page code that polls keeps
// its loop in its own literal.
console.log('\n§2p a wait that runs out says so: no suite returns its last read as an answer when its bound runs out (a ratchet, every tier)');
{
  const t0 = Date.now();
  const acorn = createRequire(import.meta.url)('acorn');
  const { lastReadWaits } = await import('./last-read-waits.mjs');
  const RATCHET = {};   // 2026-11-21: 35 waits in 20 heavy suites; each cure lowered its row — EMPTY since test-browser-resume-ui's last 3 fell to 0 at bl-browser-a's cure (block line 105) on the 2.369.416 train: the next one is a NEW one, RED by name
  const heavy = SUITES, per = new Map(), unread = [];   // every tier (r1372); the name kept for the lines below
  for (const x of heavy) {
    const f = path.join(REPO, 'scripts', x.name + '.mjs'); if (!fs.existsSync(f)) continue;
    const w = ONE_PASS.lastReads.get(f) || lastReadWaits(fs.readFileSync(f, 'utf8'), acorn);   // THE ONE PASS's result for this file
    for (const e of w.filter((y) => y.error)) unread.push(`${x.name}: ${e.error}`);
    const real = w.filter((y) => !y.error); if (real.length) per.set(x.name, real);
  }
  const sum = [...per.values()].reduce((a, w) => a + w.length, 0);
  const grown = [...per].filter(([k, w]) => w.length > (RATCHET[k] || 0)).map(([k, w]) => `${k} ${w.length} (its row ${RATCHET[k] || 0}): ${w.map((y) => `line ${y.line}${y.page ? ' (page code)' : ''} ${y.hit}`).join('; ')}`);
  const fell = Object.keys(RATCHET).filter((k) => (per.get(k) || []).length < RATCHET[k]).map((k) => `${k} ${(per.get(k) || []).length} < its row ${RATCHET[k]}`);
  ok(heavy.length > 1000 && grown.length === 0, `no suite returns its last read as an answer when its bound runs out beyond the ratchet — ${heavy.length} suites read (every tier), ${sum} wait(s) in ${per.size}${grown.length ? ' — NEW, red by name (give it a timed-out mark): ' + grown.join(' · ') : ''}`);
  ok(fell.length === 0, `…the ratchet only shrinks: a cured wait lowers its row in its cure's own commit${fell.length ? ' — lower: ' + fell.join(', ') : ''}`);
  ok(unread.length === 0, `…and every suite parses (an unparsable one would hide the shape)${unread.length ? ': ' + unread.slice(0, 4).join(', ') : ''}`);
  console.log(`  THE NAMED (${sum}, each a cure owed): ${[...per].map(([k, w]) => `${k} ${w.map((y) => y.line + (y.page ? 'p' : '')).join('/')}`).join(' · ')}`);
  // CONTROLS: the shape planted (Node code; page code in a template literal) is NAMED; its cures and look-alikes are NOT
  const POLL = (body) => `const sleep = (ms) => new Promise((r) => setTimeout(r, ms));\nconst settle = async () => { let r = null; for (let i = 0; i < 40; i++) { r = await read(); if (${'r.more && r.more.marked'}) return r; await sleep(25); } ${body} };`;
  const PAGE = (body) => "await ev(`const read = () => ({ more: document.querySelector('.m') }); for (let i = 0; i < 200; i++) { const r = read(); if (${cond}) return r; await new Promise((q) => setTimeout(q, 25)); } " + body + "`);";
  const BRK = (body) => `const sleep = (ms) => new Promise((r) => setTimeout(r, ms));\nconst byText = async (n) => { let o = []; for (let i = 0; i < 40; i++) { o = await open(); if (o.length >= n) break; await sleep(25); } ${body} };`;
  const NAMED = { 'the break form': BRK('return o.sort((a, b) => a - b);'), 'its last read, returned': POLL('return r;'), 'one more read, returned': POLL('return read();'), 'in page code, one more read': PAGE('return read();') };
  const NOT = { 'the break form, marked': BRK("return (o.length >= n ? o : markTimedOut(o, 40 * 25, 'byText')).sort((a, b) => a - b);"), 'the one mark (markTimedOut)': POLL("return markTimedOut(r, 40 * 25, 'settle');"), 'a timed-out mark': POLL('return { ...r, timedOut: true };'), 'a null when it runs out': POLL('return null;'), 'its test IS its read': 'const until = async (f) => { for (let i = 0; i < 9; i++) { const v = await f(); if (v) return v; await sleep(9); } return f(); };', 'in page code, a timed-out mark': PAGE('return { timedOut: true, last: read() };') };
  const seen = (o) => Object.entries(o).map(([k, v]) => [k, lastReadWaits(v, acorn).filter((y) => !y.error).length]);
  const sN = seen(NAMED), sX = seen(NOT);
  // THE ONE PASS (主开发 r3135 (2)): over this section's planted texts the pass's road gives lastReadWaits the answer its own parse gives
  const passP = Object.entries({ ...NAMED, ...NOT }).filter(([, v]) => JSON.stringify(ONE_PASS.perFile(v, { suite: true }).lastReads) !== JSON.stringify(lastReadWaits(v, acorn))).map(([k]) => k);
  ok(!passP.length && Object.values(NAMED).every((v) => ONE_PASS.perFile(v, { suite: true }).lastReads.filter((y) => !y.error).length > 0), `THE ONE PASS (r3135 (2)): over this section's planted texts the pass hands lastReadWaits what its own parse gives — each named shape found through it too${passP.length ? ' — DIFFERS: ' + passP.join(', ') : ''}`);
  ok(sN.every(([, n]) => n === 1), `CONTROLS: the shape, planted, is NAMED (${sN.map(([k, n]) => `${k}: ${n}`).join(' · ')})`);
  ok(sX.every(([, n]) => n === 0), `CONTROLS: its cures and look-alikes are NOT named (${sX.map(([k, n]) => `${k}: ${n}`).join(' · ')})`);
  // THE ONE MARK (scripts/lib/timed-out.mjs, 主开发 r1197): a wait that runs out answers its read with its TRUTHINESS KEPT — a null stays
  // a null and an undefined an undefined (a judge reading «nothing there» never goes green over a state that never came), a number or a
  // string stays itself, a list or an object carries `timedOut` beside its fields — and the state that never came is said on a line
  {
    const TO = await import('./lib/timed-out.mjs');
    const said = [], say = (m) => said.push(m);
    const cases = [['a null', null], ['an undefined', undefined], ['a number', 0], ['a string', 'x'], ['a list', []], ['an object', { a: 1 }]];
    const got = cases.map(([k, v]) => { const r = TO.markTimedOut(v, 1500, 'the probe', { say }); return [k, Boolean(v) === Boolean(r) && (v && typeof v === 'object' ? r === v && /^the probe: the state it waits for did not come in 1\.5 s$/.test(r.timedOut) && r.a === v.a : r === v)]; });
    ok(got.every(([, y]) => y) && said.length === cases.length && said.every((m) => /^    \(the probe: the state it waits for did not come in 1\.5 s .*its last read /.test(m)) && TO.never(null) === '' && /THE STATE NEVER CAME: the probe: /.test(TO.never(TO.markTimedOut({}, 1500, 'the probe', { say }))),
      `the ONE mark (scripts/lib/timed-out.mjs): each read keeps its truthiness and carries the mark where it can — ${got.map(([k, y]) => `${k} ${y ? 'kept' : 'BROKEN'}`).join(' · ')}; every one said on its own line; never() names it`, { got, said });
  }
  console.log(`  (§2p read ${heavy.length} suites, every tier, in ${Date.now() - t0} ms)`);
}

printProfile();
report();
