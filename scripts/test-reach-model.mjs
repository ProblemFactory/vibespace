#!/usr/bin/env node
// STATIC REACH (q-036 P0, lane affected-static-reach, 2026-10-14): scripts/reach-model.mjs (PURE) and its wiring in
// scripts/ci.mjs (reachContext + affectedSuites), over the REAL tree and over throwaway repositories.
//
// §1 the token derivation over three real suites · §2 the attribution over real files (a client window module, a
// routes module, a hub, a hub's import, a page asset, the composition root, a spawned program, an agent CLI, a shared
// table) · §3 the meet rule and the verdict (api: one segment meets its children, cls: only cls:, a client module never
// reaches a suite with no browser) · §4 the hubs (DERIVED by count; RED control: without the hub rule a utils.js
// change selects fewer suites) · §5 the rails over a stub repository — a change inside a suite's reach selects it
// (CONTROL: the same suite with its reach emptied is dropped), a suite that loads the file keeps it, server.js and a
// spawned program keep every boot, a dependency bump selects everything, a derived-empty reach runs on everything, the
// sentinel is always in (CONTROL: without always it is not), the declaration census (CONTROL: a declaration missing a
// derived token is RED), --why says ✓ / ✗ / ◇ · §6 the sentinel's census — the tree's GET routes against
// scripts/fixtures/boot-sentinel-gets.json (CONTROL: a new GET is RED, a dead row is RED) and its two judges.
// `node scripts/test-reach-model.mjs --table` also prints the three train ranges the design measured, old → new.
// B-7e49 (主开发 r11353): §4's RED CONTROL (without the hub rule a utils.js change reaches fewer booting suites) runs in the heavy
// twin test-reach-model-reds, moved word for word; both read REPO, the counts, ok, the heavy suites and the reach context from the
// one world scripts/reach-model-world.mjs. This file still goes red in the fast tier: §1's RED «a probe by count alone», §4's hub
// rule over its planted graph (19 importers make no hub), §5's CONTROLs and §6's.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this suite runs on a temp home of its own before any of its code
import * as RM from './reach-model.mjs';
import { SUITES, affectedSuites, reachContext } from './ci.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { REPO, pass, fail, ok, heavy, rc } from './reach-model-world.mjs';   // THE ONE WORLD of the suite and its heavy twin (B-7e49, 主开发 r11353)
// B-1279 (主开发 r9481, lane bl-ci): a PLANT's start is BUILT AT RUN TIME FROM PIECES, so this file's text holds no start
// (scripts/test-start-scrub-debt.mjs); every planted text passes plantText(), and their digest is printed at the end — the same
// before and after the rebuild (a plant that lost a character by it is seen)
const PLANT_SPAWN = ['sp', 'awn'].join('');
const PLANTED_TEXTS = [];
const plantText = (t) => { PLANTED_TEXTS.push(t); return t; };
const plantDigest = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
// the §47 passport word, built from parts: a stub suite that drives a page says it, and THE TIER RULE reads this file too
const PASSPORT = ['ONBOARDED', 'SOURCE'].join('_');
const GIT_ENV = gitEnvFrom(process.env);
const tmpDirs = [];
const mktmp = (tag) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `vs-reach-${tag}-`)); tmpDirs.push(d); return d; };
const git = (root, args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf-8', env: GIT_ENV }); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${(r.stderr || '').trim()}`); return (r.stdout || '').trim(); };
const sel = (a) => a.selected.map((s) => s.name).sort().join(',');
try {
const byName = (n) => heavy.find((s) => s.name === n);

// ── §1 THE TOKEN DERIVATION (three real suites) ─────────────────────────
console.log('§1 the token derivation (three real suites, their closures)');
{
  const want = {
    'test-browser-profiles-ui': ['win:browser-profiles', 'api:browser/profiles'],
    'test-inbox-window-ui': ['win:inbox', 'api:user-todos', 'bin:vibespace-ask'],
    'test-design-window': ['win:design', 'api:design', 'bin:vibespace-design'],
  };
  for (const [n, toks] of Object.entries(want)) {
    const s = byName(n);
    if (!s) { ok(false, `${n} is a heavy row (the derivation's real sample)`); continue; }
    const f = rc.suite(s);
    ok(gateOf(f.boots) && gateOf(f.browser) && gateOf(toks.every((k) => f.derived.has(k))) && !f.reach.all, `${n}: boots, drives a browser, derives ${toks.join(' ')} (${RM.reachCore(f.derived).length} core tokens)`, RM.reachCore(f.derived).join(' '));
  }
  ok(gateOf(rc.probe.has('api:home')) && verdictOf([...rc.probe].every((k) => k.startsWith('api:'))), `the PROBE routes are derived (≥ ${RM.PROBE_MIN} booting suites spell them) and never a window or a module: ${[...rc.probe].join(' ')}`);
  ok(!heavy.some((s) => rc.suite(s).derived.has('api:home')), 'a probe route is no suite\'s reach (every boot waits on /api/home — the sentinel smokes it)');
  // 主开发 r9013: A PROBE IS A ROUTE THE BOOT HELPER ITSELF WAITS ON. A route PROBE_MIN booting suites only READ stays their reach
  // (/api/user-todos reached 60 spellers with B-3dc8's frontends suite, and the count alone took it from every For-you suite).
  // Over a stub repository: PROBE_MIN booting suites each spell /api/home and /api/foo/list; the boot helper's code spells /api/home
  // only (a comment of it names the other: no wait). CONTROL: the helper's code spelling both makes both probes (its text decides).
  // RED: a copy of ci.mjs without the helper's clause makes the merely-read route a probe again.
  {
    const repo = mktmp('probe');
    const w = (rel, body) => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), body); };
    w('package.json', '{}\n');
    w('server.js', "require('./src/routes/foo.js');\n");
    w('src/routes/foo.js', "router.get('/api/home', (q, r) => r.json({}));\nrouter.get('/api/foo/list', (q, r) => r.json([]));\n");
    const helper = (routes) => w(RM.BOOT_HELPER, routes.map((r) => `await fetch(base + '${r}');`).join('\n') + "\n// a comment naming '/api/foo/list' is no wait\n");
    const P = Array.from({ length: RM.PROBE_MIN }, (_, i) => ({ name: `test-probe-${i}` }));
    for (const s of P) w(`scripts/${s.name}.mjs`, plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\nawait fetch('/api/home');\nawait fetch('/api/foo/list');\n`));
    const probeOf = (make) => [...make({ suites: P, root: repo }).probe].sort().join(' ');
    helper(['/api/home']);
    const rcp = reachContext({ suites: P, root: repo }), one = rcp.suite(P[0]);
    ok(gateOf(probeOf(reachContext) === 'api:home') && gateOf(one.boots) && verdictOf(one.derived.has('api:foo/list') && !one.derived.has('api:home')), `${RM.PROBE_MIN} booting suites spell /api/home and /api/foo/list; the boot helper (${RM.BOOT_HELPER}) waits on /api/home alone ⇒ the probe is api:home and api:foo/list stays every suite's reach (probe: ${probeOf(reachContext)})`);
    helper(['/api/home', '/api/foo/list']);
    ok(verdictOf(probeOf(reachContext) === 'api:foo/list api:home'), `CONTROL: the helper's code waiting on both makes both probes — the rule reads its text, never a typed list (probe: ${probeOf(reachContext)})`);
    helper(['/api/home']);
    const CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), RULE = 'n >= RM.PROBE_MIN && bootWaits.has(k)';
    const OLD = await import(pathToFileURL(mutantCopies('reach-probe-count', REPO).write('scripts/ci.mjs', CISRC.replace(RULE, 'n >= RM.PROBE_MIN'), 'count-only', { esm: true })).href);
    const red = probeOf(OLD.reachContext);
    ok(CISRC.split(RULE).length === 2 && verdictOf(red === 'api:foo/list api:home'), `RED «a probe by count alone»: the copy without the helper's clause takes the merely-read route out of every suite's reach (probe: ${red})`);
  }
  ok(!rc.probe.has('api:user-todos') && gateOf([...rc.probe].every((k) => RM.suiteTokens(fs.readFileSync(path.join(REPO, RM.BOOT_HELPER), 'utf-8')).has(k))), `the real tree: every probe is a route ${RM.BOOT_HELPER} spells; the For-you route is reach (probe: ${[...rc.probe].join(' ')})`);
  ok(gateOf(['scripts/scratch.mjs', 'scripts/git-env.mjs'].every((f) => rc.harness.has(f))) && !rc.harness.has('scripts/reach-model.mjs'), `the harness is derived (≥ ${RM.HARNESS_MIN} heavy suites load it): ${[...rc.harness].join(' ')}`);
  // THE HARNESS IMPORTS NOTHING OF THE GATE'S (主开发 r436, 2026-11-20: .414 line 46's dynamic import of ci.mjs in
  // scripts/scratch-run.mjs put ci.mjs, reach-model.mjs and affected-model.mjs in the harness, so every ci.mjs change would have
  // selected every heavy suite). By name, two ways: no file of RM.TOOLING is in the derived harness, and no harness file's code
  // (comments stripped) quotes one as a module path — a static import, a dynamic one, a new URL. CONTROL: line 46's own spelling.
  // a DATA ROW that names a gate file as a MAIN file by its `file:` key (scripts/scratch.mjs NOT_REHOMED: «ci.mjs re-homes nothing
  // itself») is no module path — every other quote still counts (B-ba47 pick B's re-land; CONTROL below)
  const toolNamed = (src) => { const code = RM.stripComments(src).replace(/\bfile:\s*(['"`])[\w.-]+\.mjs\1/g, 'file: 0'); return RM.TOOLING.filter((t) => new RegExp(`['"\`](?:\\.{1,2}/|[^'"\`\\s]*/)?${path.basename(t).replace(/\./g, '\\.')}['"\`]`).test(code)); };
  const toolsIn = RM.TOOLING.filter((t) => rc.harness.has(t));
  const naming = [...rc.harness].filter((f) => !RM.TOOLING.includes(f)).map((f) => { let src = ''; try { src = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { } return [f, toolNamed(src)]; }).filter(([, n]) => n.length);
  ok(toolsIn.length === 0 && naming.length === 0, `the harness imports nothing of the gate's (${RM.TOOLING.join(' ')}) — in the harness: ${toolsIn.join(' ') || 'none'}; a harness file quoting one: ${naming.map(([f, n]) => `${f} → ${n.join(' ')}`).join(' · ') || 'none'} (${rc.harness.size} harness files read)`);
  ok(!toolNamed("const NOT_REHOMED = [{ file: 'ci.mjs', why: 'the tier runner' }];").length && toolNamed("const NOT_REHOMED = [{ file: 'ci.mjs' }]; await import('./ci.mjs');").join() === 'scripts/ci.mjs',
    'CONTROL: a data row naming a gate file by its `file:` key is no module path; the same file imported beside it still is');
  ok(toolNamed("export async function f() { const { scratchRootOf } = await import('./ci.mjs'); return scratchRootOf; }").join() === 'scripts/ci.mjs' && toolNamed("import { x } from '../scripts/reach-model.mjs';").join() === 'scripts/reach-model.mjs'
    && toolNamed("const u = new URL('./affected-model.mjs', import.meta.url);").join() === 'scripts/affected-model.mjs' && toolNamed("// const { x } = await import('./ci.mjs');\nconsole.error('run node scripts/ci.mjs --reap');").length === 0,
    'CONTROL: line 46\'s spelling (a dynamic import of ./ci.mjs), a static import of reach-model.mjs and a new URL of affected-model.mjs are named; a comment and a message naming a command are not');
  // A FILE'S ROUTES ARE READ FROM ITS FIRST CHARACTER, whatever was read before it (2026-12-27, lane hub-loop-stalls): the token of ONE path left its place in the
  // shared /g pattern, and the next file's matchAll began there. A route in a file's first characters was lost, or not, by which file came before
  const firstRoute = (M) => { M.apiToken('/api/a-longer-name/and-its-verb'); return [...M.ownTokens('src/routes/x.js', "router.get('/api/foo/list', h);\n")].join(' '); };
  const RMSRC = fs.readFileSync(path.join(REPO, 'scripts/reach-model.mjs'), 'utf-8'), ONE = 'const m = API_ONE.exec(';
  const LEFT = await import(pathToFileURL(mutantCopies('reach-one-path', REPO).write('scripts/reach-model.mjs', RMSRC.replace(ONE, 'API_RE.lastIndex = 0; const m = API_RE.exec('), 'place-left', { esm: true })).href);
  ok(firstRoute(RM) === 'mod:src/routes/x.js api:foo/list', `a file read right after one path was named gives the route in its first characters (${firstRoute(RM)})`);
  ok(RMSRC.split(ONE).length === 2 && firstRoute(LEFT) === 'mod:src/routes/x.js', `RED (the copy that names one path by the shared pattern): that route is lost (${firstRoute(LEFT)})`);
  // the window-type literal rule: a transcript record's `type: 'system'` names no window; createWindow / a hyphenated type does
  const ctx = RM.tokenContext({ types: new Map([['system', {}], ['browser-live', {}]]), actionType: new Map([['openSystem', 'system']]) });
  const t1 = RM.suiteTokens("{ type: 'system', subtype: 'init' }", ctx), t2 = RM.suiteTokens("wm.createWindow({ id, type: 'system' }); w.type === 'browser-live'; app.openSystem();", ctx);
  ok(!t1.has('win:system') && gateOf(t2.has('win:system')) && verdictOf(t2.has('win:browser-live')), 'a record\'s type: \'system\' names no window; createWindow({ type }), a hyphenated type and an open action do');
  const t3 = RM.suiteTokens("fetch(`${base}/api/channels/send`); fetch('/api/sessions/' + id); q('.chan-row'); x.then(); 'a.json'; '.json'", ctx);
  ok(gateOf(t3.has('api:channels/send')) && gateOf(t3.has('api:sessions')) && gateOf(t3.has('cls:chan-row')) && !t3.has('cls:then') && !t3.has('cls:json'), 'api: two segments from a template, one when the second is dynamic; a selector\'s class, never a member call or a file extension');
}

// ── §2 THE ATTRIBUTION (real files) ─────────────────────────────────────
console.log('\n§2 the attribution (real files)');
{
  const a = (f) => rc.attr(f);
  const cp = a('src/lib/channels-panel.js');
  ok(!cp.all && gateOf(cp.client) && gateOf(cp.tokens.has('win:channels')) && gateOf(cp.tokens.has('api:channels')) && verdictOf(cp.tokens.has('mod:src/lib/channels-panel.js')), `src/lib/channels-panel.js: a client module — the window it registers, the routes it fetches, its own path (${cp.why})`);
  const br = a('src/routes/browser.js');
  ok(!br.all && !br.client && gateOf(br.tokens.has('api:browser/profiles')) && verdictOf(br.tokens.has('mod:src/routes/browser.js')), `src/routes/browser.js: the routes it mounts (${br.why})`);
  const cf = a('src/channel-focus.js');
  ok(gateOf(cf.tokens.has('win:channels')) && verdictOf(cf.tokens.has('mod:src/lib/channels-panel.js')), 'src/channel-focus.js (shared PURE): ONE HOP — its importers add their path and the window they register');
  ok(!a('src/lib/sidebar-rail.js').tokens.has('mod:src/lib/app.js') && gateOf(rc.roots.has('src/lib/app.js')) && verdictOf(rc.roots.has('server.js')), `a composition root adds nothing as an importer (roots: ${[...rc.roots].join(' ')})`);
  ok(a('src/lib/utils.js').all === 'ALL-BROWSER' && verdictOf(/hub/.test(a('src/lib/utils.js').why)), `src/lib/utils.js: a hub ⇒ every browser suite (${a('src/lib/utils.js').why})`);
  ok(a('src/lib/i18n-zh.js').all === 'ALL-BROWSER' && verdictOf(/imported by the hub/.test(a('src/lib/i18n-zh.js').why)), 'src/lib/i18n-zh.js: imported by a hub ⇒ on every page');
  ok(a('public/style.css').all === 'ALL-BROWSER' && a('src/lib/settings-schema.js').all === 'ALL-BROWSER', 'a page asset and a shared table (affected-model MODELED) ⇒ every browser suite');
  ok(a('server.js').all === 'ALL' && verdictOf(/kept/.test(a('server.js').why)), 'server.js keeps every boot (KEPT_BOOT)');
  ok(a('data/bin/chat-wrapper.js').all === 'ALL' && verdictOf(/spawns/.test(a('data/bin/chat-wrapper.js').why)), `data/bin/chat-wrapper.js: a program the product spawns keeps every boot (${rc.spawned.size} spawned)`);
  const clis = rc.bins.filter((b) => /^vibespace-/.test(b) && !rc.spawned.has(b));
  const cli = clis.includes('vibespace-msg') ? 'vibespace-msg' : clis[0];
  const msg = cli ? a('data/bin/' + cli) : { all: 'none', tokens: new Set() };
  ok(clis.length >= 3 && !msg.all && gateOf(msg.tokens.has('bin:' + cli)) && verdictOf([...msg.tokens].some((k) => k.startsWith('api:'))), `data/bin/${cli}: an agent CLI no server module spawns — the suites that run it, the routes it calls (${clis.length} such CLIs: ${clis.join(' ')})`);
  ok(RM.spawnedPrograms(['vs-cli'], [['src/x.js', "// data/bin/vs-cli is the agent's CLI\nconst a = 1;"]]).size === 0 && RM.spawnedPrograms(['vs-cli'], [['src/x.js', "spawn(path.join(BIN, 'vs-cli'));"]]).size === 1, 'a comment naming a data/bin program spawns nothing; a spawn of it does');
  ok(!a('src/lib/channels-panel.js').tokens.has('cls:active') && verdictOf(rc.sharedCls.has('cls:active')), `a class ≥ ${RM.SHARED_CLS_MIN} client modules draw is no key (${rc.sharedCls.size} shared classes: active, hidden, btn-create …)`);
}

// ── §3 THE MEET RULE AND THE VERDICT ────────────────────────────────────
console.log('\n§3 the meet rule and the verdict (PURE)');
{
  ok(gateOf(RM.tokensMeet('api:channels', 'api:channels/send')) && gateOf(RM.tokensMeet('api:channels/send', 'api:channels')) && !RM.tokensMeet('api:channels/send', 'api:channels/rows') && !RM.tokensMeet('api:chan', 'api:channels/x'), 'api:x meets every api:x/… (both ways); two different second segments never meet; a prefix of a segment is no segment');
  ok(!RM.tokensMeet('cls:channels', 'win:channels') && RM.meet(new Set(['cls:x']), new Set(['cls:x'])).length === 1, 'cls: meets only cls:');
  const suite = (reach, browser = true) => ({ reach: RM.effectiveReach(undefined, new Set(reach)), browser });
  const attr = (tokens, extra = {}) => ({ all: null, tokens: new Set(tokens), why: '', ...extra });
  ok(verdictOf(RM.reachVerdict(suite(['win:channels']), 'f', attr(['win:channels'])).hit), 'a suite whose reach meets the attribution is selected');
  ok(!RM.reachVerdict(suite(['win:doc']), 'f', attr(['win:channels'])).hit, 'CONTROL: a reach outside the attribution is not (a doc-window suite, a channels change)');
  ok(gateOf(RM.reachVerdict(suite([]), 'f', attr(['win:channels'])).hit) && verdictOf(/derived empty/.test(RM.reachVerdict(suite([]), 'f', attr(['win:x'])).why)), 'a derived-EMPTY undeclared reach runs on everything (\'all\')');
  ok(!RM.reachVerdict(suite(['win:channels'], false), 'f', attr(['win:channels'], { client: true })).hit && verdictOf(RM.reachVerdict(suite(['api:channels'], false), 'f', attr(['api:channels'])).hit), 'a client module never reaches a suite with no browser; a server module does');
  ok(gateOf(RM.reachVerdict(suite(['win:doc'], true), 'f', { all: 'ALL-BROWSER', tokens: new Set(), why: 'hub' }).hit) && !RM.reachVerdict(suite(['win:doc'], false), 'f', { all: 'ALL-BROWSER', tokens: new Set(), why: 'hub' }).hit && verdictOf(RM.reachVerdict(suite(['win:doc'], false), 'f', { all: 'ALL', tokens: new Set(), why: 'kept' }).hit),
    'ALL-BROWSER = every browser suite and no other; ALL = every boot');
  ok(gateOf(RM.effectiveReach('all', new Set(['win:x'])).all) && verdictOf(RM.effectiveReach(['win:a'], new Set(['win:b'])).tokens.has('win:b')), "a declared 'all' is all; a declared list is unioned with the derivation (never blind)");
  ok(RM.declarationFindings(['win:a'], new Set(['win:a', 'cls:z'])).length === 0 && RM.declarationFindings(['win:a'], new Set(['win:b'])).length === 1, 'the declaration census: ⊇ the derived non-class tokens holds; CONTROL: a derived token the row misses is RED');
  ok(RM.declarationFindings([], new Set(), { reads: ['x/'] }).length === 0 && RM.declarationFindings([], new Set()).length === 1 && RM.declarationFindings(['nope'], new Set()).length === 1 && RM.declarationFindings(['api:channels'], new Set(['api:channels/send'])).length === 0,
    'reach: [] only beside reads:; a malformed token is named; a one-segment api: covers its children');
}

// ── §4 THE HUBS ─────────────────────────────────────────────────────────
console.log('\n§4 the hubs (derived by count)');
{
  const importers = new Map(), imports = new Map();
  const edge = (from, to) => { if (!importers.has(to)) importers.set(to, new Set()); importers.get(to).add(from); if (!imports.has(from)) imports.set(from, new Set()); imports.get(from).add(to); };
  for (let i = 0; i < 20; i++) edge(`src/lib/m${i}.js`, 'src/lib/hub.js');
  for (let i = 0; i < 19; i++) edge(`src/lib/m${i}.js`, 'src/lib/almost.js');
  edge('src/lib/hub.js', 'src/lib/table.js'); edge('src/lib/table.js', 'src/deep.js');
  const h = RM.hubModules(importers, imports);
  ok(gateOf(h.has('src/lib/hub.js')) && !h.has('src/lib/almost.js') && gateOf(h.has('src/lib/table.js')) && verdictOf(h.has('src/deep.js')), `${RM.HUB_MIN} src/lib importers make a hub, ${RM.HUB_MIN - 1} do not; what a hub imports (transitively) is on every page too`);
  const real = [...rc.hubs].filter(([, w]) => /importers/.test(w)).map(([f]) => f.replace('src/lib/', '')).sort();
  ok(verdictOf(['i18n.js', 'utils.js', 'icons.js', 'window-types.js'].every((f) => real.includes(f))), `the real hubs (by count): ${real.join(' ')}`);
}

// ── §5 THE RAILS (a stub repository, the real wiring) ──────────────────
console.log('\n§5 the rails (ci.mjs affectedSuites over a stub repository)');
{
  const repo = mktmp('repo');
  const w = (rel, body) => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), body); };
  w('package.json', '{ "scripts": { "build": "esbuild src/client.js --bundle --outfile=public/bundle.js" } }\n');
  w('server.js', "require('./src/routes/foo.js');\n");
  w('src/client.js', "import './lib/app.js';\n");
  w('src/lib/app.js', "import './foo-window.js';\nimport './doc-window.js';\n");
  w('src/lib/window-types.js', 'export function registerWindowType() {}\n');
  w('src/lib/foo-window.js', "registerWindowType({ type: 'foo', action: 'openFoo', replay: (a) => a.openFoo() });\nfetch('/api/foo/list');\n");
  w('src/lib/doc-window.js', "registerWindowType({ type: 'doc', action: 'openDoc', replay: (a) => a.openDoc() });\n");
  w('src/routes/foo.js', "router.get('/api/foo/list', (q, r) => r.json([]));\n");
  w('src/foo-model.js', 'module.exports = {};\n');
  w('src/x1.js', "module.exports = require('./x2.js');\n"); w('src/x2.js', "module.exports = require('./foo-model.js');\n");
  w('data/bin/vs-wrapper.js', '// a wrapper\n');
  w('src/spawner.js', "spawn(path.join(BIN, 'vs-wrapper.js'));\n");
  w('scripts/test-foo-ui.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\naddScript(${PASSPORT});\napp.openFoo();\n`));
  w('scripts/test-foo-emptied.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\naddScript(${PASSPORT});\napp.openDoc();\n`));
  w('scripts/test-doc-ui.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\naddScript(${PASSPORT});\napp.openDoc();\n`));
  w('scripts/test-blank.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\naddScript(${PASSPORT});\nclickAt(10, 10);\n`));
  w('scripts/test-loader.mjs', `import m from '../src/x1.js';\nspawn(process.execPath, ['server.js']);\naddScript(${PASSPORT});\napp.openDoc();\n`);
  w('scripts/test-srv.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\nawait fetch('/api/foo/list');\n`));
  w('scripts/test-boot-sentinel.mjs', plantText(`${PLANT_SPAWN}(process.execPath, ['server.js']);\n`));
  w('scripts/test-doc-only.mjs', "console.log('docs');\n");
  const S = ['test-foo-ui', 'test-foo-emptied', 'test-doc-ui', 'test-blank', 'test-loader', 'test-srv', 'test-doc-only'].map((name) => ({ name })).concat([{ name: RM.SENTINEL, always: true }]);
  const rc0 = (ctx, name, f) => ctx.verdict(S.find((s) => s.name === name), f).hit;
  const run = (changed, suites = S, extra = {}) => affectedSuites({ range: 'x..y', suites, root: repo, changed, ...extra });
  const a1 = run(['src/lib/foo-window.js']);
  ok(gateOf(a1.selected.some((s) => s.name === 'test-foo-ui')) && verdictOf(/reach win:foo ∩ src\/lib\/foo-window\.js/.test(a1.why.get('test-foo-ui'))), `a change inside a suite's reach selects it (${a1.why.get('test-foo-ui')})`);
  ok(!a1.selected.some((s) => s.name === 'test-foo-emptied') && verdictOf(a1.dropped.has('test-foo-emptied')), 'CONTROL: the same suite with its reach emptied of win:foo (it opens doc) is DROPPED — a reach that misses the change is RED for it');
  ok(!a1.selected.some((s) => s.name === 'test-doc-ui') && gateOf(a1.selected.some((s) => s.name === 'test-blank')) && verdictOf(/derived empty/.test(a1.why.get('test-blank'))), 'a doc suite is outside a foo change; a suite that derives nothing runs on it (\'all\' until declared)');
  ok(!a1.selected.some((s) => s.name === 'test-srv') && verdictOf(/drives no browser/.test(a1.dropped.get('test-srv') || '')), 'a client module never reaches the server-only suite, even through a route it shares');
  ok(gateOf(a1.selected.some((s) => s.name === RM.SENTINEL)) && verdictOf(/boot sentinel/.test(a1.why.get(RM.SENTINEL))), 'the sentinel is always in');
  ok(!run(['docs/x.md'], S.map((s) => (s.name === RM.SENTINEL ? { name: s.name } : s))).selected.length && sel(run(['docs/x.md'])) === RM.SENTINEL, 'CONTROL: without always: a change nothing reads selects no sentinel — always is what carries it');
  const a2 = run(['src/routes/foo.js']);
  ok(gateOf(a2.selected.some((s) => s.name === 'test-srv')) && !a2.selected.some((s) => s.name === 'test-doc-ui') && verdictOf(/reach api:foo\/list ∩ src\/routes\/foo\.js/.test(a2.why.get('test-srv'))), 'a routes module reaches the suites that call its route — a server-only one too — and not a doc suite', JSON.stringify({ selected: sel(a2), why: a2.why.get('test-srv') || null, dropped: a2.dropped.get('test-srv') || null }));
  const a3 = run(['src/foo-model.js']);
  const rcs = reachContext({ suites: S, root: repo });
  ok(gateOf(a3.selected.some((s) => s.name === 'test-loader')) && gateOf(/^loads src\/foo-model\.js/.test(a3.why.get('test-loader'))) && !rc0(rcs, 'test-loader', 'src/foo-model.js'),
    'THE RAIL: a suite that loads the file (two imports down) keeps it — the old rule\'s precise reason — though its reach does not meet the file\'s attribution');
  ok(sel(run(['server.js'])) === S.filter((s) => s.name !== 'test-doc-only').map((s) => s.name).sort().join(','), 'server.js keeps every boot (and the sentinel)');
  ok(run(['data/bin/vs-wrapper.js']).selected.length === S.length - 1, 'a program the product spawns keeps every boot');
  ok(run(['package.json']).selected.length === S.length, 'a dependency bump is a global input: everything');
  ok(sel(run(['docs/x.md'])) === RM.SENTINEL, 'a file nothing reads selects only the always row');
  const old = run(['src/lib/foo-window.js'], S, { reach: false });
  ok(old.selected.length > a1.selected.length && verdictOf(a1.selected.every((s) => old.selected.includes(s))), `the reach only narrows: the old rule's ${old.selected.length} ⊇ the reach's ${a1.selected.length}`);
  const why = run(['src/lib/foo-window.js'], S, { why: true }).summary;
  ok(gateOf(/✓ test-foo-ui ← .*reach win:foo/.test(why)) && gateOf(/✗ test-doc-ui — reach \{win:doc\} ∌ src\/lib\/foo-window\.js/.test(why)) && gateOf(/◇ src\/lib\/foo-window\.js — reach: \{.*win:foo.*\} .* ⇒ \d+ of \d+ booting suites/.test(why)) && verdictOf(/✓ test-boot-sentinel ← always \(the boot sentinel/.test(why)),
    '--why: ✓ per selected suite and why, ✗ per dropped suite and the reach it lacks, one ◇ line per file');
  ok(!/✓|✗/.test(run(['src/lib/foo-window.js']).summary) && verdictOf(/static reach: \d+ booting suite/.test(run(['src/lib/foo-window.js']).summary)), 'without --why: the old · lines and one line counting the drop');
  // the census over a declaration: declared ⊇ derived, else RED
  const D = [{ name: 'test-foo-ui', reach: ['win:doc'] }];
  const rcd = reachContext({ suites: D, root: repo });
  ok(verdictOf(RM.declarationFindings(D[0].reach, rcd.suite(D[0]).derived).some((p) => /win:foo is not declared/.test(p))), 'CONTROL: a declaration that misses a derived token (win:foo) is RED in the census');
  // 主开发 r13177 (lane bl-ci): THE REACH CONTEXT BUILT ON ITS FIRST ASK — a listing over a range WITH changed files is the eager form's,
  // line for line (--why too), and a range with NONE builds no context at all (the speed unit of test-ci-gate-hosts: its push-road child)
  const CIT = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), LAZY = '  let rcBuilt = null; const rcOf = ', BUILD = '(rcBuilt = reachContext({ suites, root, memo }))';
  const MCL = mutantCopies('reach-lazy', REPO), lazyOk = CIT.split(LAZY).length === 2 && CIT.split(BUILD).length === 2;
  const EAGER = lazyOk ? await import(pathToFileURL(MCL.write('scripts/ci.mjs', CIT.replace(LAZY, '  let rcBuilt = reachOn ? reachContext({ suites, root, memo }) : null; const rcOf = '), 'eager', { esm: true })).href) : null;
  const COUNTED = lazyOk ? await import(pathToFileURL(MCL.write('scripts/ci.mjs', CIT.replace(BUILD, '(globalThis.__vsReachBuilt = (globalThis.__vsReachBuilt || 0) + 1, rcBuilt = reachContext({ suites, root, memo }))'), 'counted', { esm: true })).href) : null;
  const viaMod = (mod, changed, extra = {}) => mod.affectedSuites({ range: 'x..y', suites: S, root: repo, changed, ...extra });
  const lazyEq = (changed, extra = {}) => { const a = run(changed, S, extra), b = viaMod(EAGER, changed, extra); return a.summary === b.summary && sel(a) === sel(b); };
  ok(!!EAGER && ['src/lib/foo-window.js', 'src/routes/foo.js', 'src/foo-model.js', 'docs/x.md'].every((f) => lazyEq([f], { why: true }) && lazyEq([f]))
    && lazyEq(['src/lib/foo-window.js', 'src/foo-model.js'], { why: true }) && lazyEq([], { why: true }) && lazyEq([]),
    'the reach context built on its first ask: every listing — a range WITH changed files, with --why and without, and a range with none — is the eager form\'s, line for line');
  globalThis.__vsReachBuilt = 0; if (COUNTED) viaMod(COUNTED, [], { why: true });
  const builtNone = globalThis.__vsReachBuilt || 0; if (COUNTED) viaMod(COUNTED, ['src/lib/foo-window.js'], { why: true });
  const builtOne = (globalThis.__vsReachBuilt || 0) - builtNone;
  ok(!!COUNTED && builtNone === 0 && builtOne === 1, `a range with no changed file builds no reach context (${builtNone}); one with a changed file builds it once (${builtOne})`);
}

// ── §6 THE SENTINEL'S CENSUS AND JUDGES ─────────────────────────────────
console.log('\n§6 the sentinel\'s census (the tree\'s GET routes) and its judges');
{
  const table = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/boot-sentinel-gets.json'), 'utf-8'));
  const files = git(REPO, ['ls-files', '--', 'src', 'server.js']).split('\n').filter((f) => /\.(?:m?js|cjs)$/.test(f) && !f.startsWith('src/lib/'));
  const texts = files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf-8')]);
  const routes = RM.getRoutes(texts);
  const c = RM.getCensus(routes, table);
  ok(routes.length >= 200 && !c.unclassified.length && !c.dead.length && !c.both.length && !c.reasonless.length, `every GET route of the tree is in exactly one list (${routes.length}: ${c.smoke.length} smoke, ${c.skip.length} skip) — no dead row, no reason-less skip`, [...c.unclassified, ...c.dead.map((p) => 'DEAD ' + p)].join(' · '));
  const plus = RM.getCensus(RM.getRoutes([...texts, ['src/routes/new.js', "router.get('/api/sentinel-new', (q, r) => r.json({}));"]]), table);
  ok(plus.unclassified.length === 1 && verdictOf(/\/api\/sentinel-new \(src\/routes\/new\.js\)/.test(plus.unclassified[0])), 'CONTROL: a NEW GET in neither list is RED (named with its file)');
  ok(gateOf(RM.getCensus(routes, { ...table, skip: { ...table.skip, '/api/gone': 'x' } }).dead.includes('/api/gone')) && verdictOf(RM.getCensus(routes, { ...table, query: { ...table.query, '/api/gone': 'a=1' } }).dead.includes('/api/gone')), 'CONTROL: a row no route answers (a skip, a query) is DEAD');
  ok(RM.getCensus(routes, { ...table, skip: { [table.smoke[0]]: 'x' } }).both.length === 1 && RM.getCensus(routes, { ...table, skip: { '/api/x': ' ' } }).reasonless.length === 1, 'CONTROL: a route in both lists, a skip without a reason');
  ok(RM.fillRoute('/api/a/:id/b/:which', { id: 'x y' }) === '/api/a/x%20y/b/sentinel-none' && RM.fillRoute('/api/file/serve/*') === '/api/file/serve/sentinel-none', 'a :param is filled by name, else the default; a trailing * too');
  const v = (o) => RM.getVerdict({ budgetMs: 2000, ...o });
  ok(gateOf(v({ status: 200, type: 'application/json', body: '{}', ms: 5 }).ok) && verdictOf(v({ status: 404, type: 'text/html', body: '<p>', ms: 5 }).ok), 'a 2xx JSON and a 4xx page pass');
  ok(!v({ status: 500, body: '' }).ok && !v({ status: 503, body: '' }).ok && verdictOf(v({ status: 503, body: '', allow: [503] }).ok), 'CONTROL: a 5xx is RED (the lost-export class) unless the table names it the route\'s deliberate answer');
  ok(!v({ status: 200, type: 'application/json; charset=utf-8', body: '{nope' }).ok && !v({ status: 200, body: '{}', ms: 2500 }).ok, 'CONTROL: a JSON route whose body does not parse, a route slower than the budget');
  const wv = RM.windowVerdict;
  ok(gateOf(wv({ type: 'doc', types: ['doc'] }).ok) && !wv({ type: 'doc', types: ['editor'] }).ok && !wv({ type: 'doc', types: ['doc'], events: [{ kind: 'console.error', text: 'x' }] }).ok && !wv({ type: 'doc', types: ['doc'], events: [{ kind: 'uncaught', text: 'y' }] }).ok && !wv({ type: 'doc', threw: 'z' }).ok,
    'the window judge: the type must appear; CONTROL: another type, a console error, an uncaught exception, a throwing replay are RED');
  const reg = RM.windowRegistry(git(REPO, ['ls-files', '--', 'src/lib']).split('\n').filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf-8')]));
  const skip = (table.windows && table.windows.skip) || {};
  ok(reg.types.size >= 30 && gateOf([...reg.types].every(([t, r]) => r.actions.length || skip[t])) && verdictOf(Object.keys(skip).every((t) => reg.types.has(t))), `every registered window type has an open action or a windows.skip row (${reg.types.size} types, ${Object.keys(skip).length} skipped)`);
  const s = SUITES.filter((x) => x.name === RM.SENTINEL);
  ok(s.length === 1 && s[0].tier === 'heavy' && s[0].always === true && verdictOf(fs.existsSync(path.join(REPO, 'scripts', RM.SENTINEL + '.mjs'))), 'the sentinel is ONE heavy row, always: true, and its file exists');
}

// ── --table: the three train ranges the design measured, old → new ─────
if (process.argv.includes('--table')) {
  console.log('\n--table: the three train ranges (pre-bump; package.json / package-lock.json / src/agentd/version.js removed)');
  const BUMP = ['package.json', 'package-lock.json', 'src/agentd/version.js'];
  for (const [range, tag] of [['79743b74b..a6e60f7a7', '.265'], ['a6e60f7a7..2dd2f322a', '.266'], ['2dd2f322a..d5f352538', '.267']]) {
    const [a, b] = range.split('..');
    const has = (x) => spawnSync('git', ['-C', REPO, 'cat-file', '-e', `${x}^{commit}`], { env: GIT_ENV }).status === 0;
    if (!has(a) || !has(b)) { console.log(`  ${tag} ${range}: SKIP — a depth-1 checkout has no ${has(a) ? b : a} (test-architecture §75)`); continue; }
    const files = git(REPO, ['diff', '--name-only', a, b]).split('\n').filter((f) => f && !BUMP.includes(f));
    const env = { LANG: 'C.UTF-8' };
    const old = affectedSuites({ range, suites: heavy, root: REPO, changed: files, env, reach: false }).selected.length;
    const now = affectedSuites({ range, suites: heavy, root: REPO, changed: files, env }).selected.length;
    const noSrv = files.includes('server.js') ? affectedSuites({ range, suites: heavy, root: REPO, changed: files.filter((f) => f !== 'server.js'), env }).selected.length : null;
    console.log(`  ${tag} ${range}: ${files.length} files — old ${old} → new ${now}${noSrv !== null ? ` (without server.js ${noSrv})` : ''}`);
  }
}
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
}
console.log(`  · B-1279 (主开发 r9481): the planted texts this run read — ${PLANTED_TEXTS.length}, ${PLANTED_TEXTS.reduce((a, t) => a + t.length, 0)} chars in all, fnv-1a ${plantDigest(PLANTED_TEXTS.join('\u0000'))} (the same before and after their starts were built from pieces)`);
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
