// Per-PROCESS scratch paths + free ports for the suites that spawn a throwaway
// server / headless chrome / git worktree (2.369.76). Fixed `/tmp/vs-<name>`
// paths and fixed ports were a MACHINE-wide collision: the heavy tier, a
// verifier agent running the same gate suite in its own worktree, and a
// developer's local run all shared `/tmp/vs-chatpage-smoke`, the chrome
// profile dir and port 3990 — one run's cleanup `git worktree remove --force`
// deleted another run's worktree mid-build (heavy tier RED at 40ad936d on
// test-chat-paging: esbuild lost its input, the retry's `worktree add` hit the
// path the other run had just recreated). 2.369.46 fixed ONE instance
// (test-chat-e2e's port 3995) inline; this is the third strike, so the idiom is
// shared and test-architecture sweeps every scripts/test-*.mjs for the fixed
// shapes. NOT a test-*.mjs on purpose: the tier census would demand a tier.
//
// SINCE 2026-09-09 the prefix and the tmp root are NOT literals here: they come
// from src/fixture-guard.js, the ONE declaration of what a fixture looks like.
// The production usage walk and session discovery skip exactly what this
// function mints, and the standing sweep (scripts/test-fixture-isolation.mjs)
// checks the real ~/.claude/projects for exactly what this function mints — so
// a suite that renames its scratch dir cannot walk out from under the guard.
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { stampScratchRun, readRunRecord, runOwnerState, RUN_RECORD, PRODUCT_ROOT_RE, PRODUCT_TMP_NAMES } from './scratch-run.mjs';
const require = createRequire(import.meta.url);
const { FIXTURE_CWD_PREFIX, TMP_ROOTS, FIXTURE_SID_PREFIX } = require('../src/fixture-guard.js');
const TEMP_SWEEPERS = require('../src/temp-sweepers.js');   // r1213: the PRODUCT's table of its temp-root sweepers (pure)
// B-ba47's follow-up pick (主开发 r791): A SUITE CARRIES NO CALLER CONVERSATION NAMES. Run from inside a conversation, a suite's
// children would reach the CALLER's hub with the caller's own credential (and a wrapper's leg read the caller's id). Removed at
// the FIRST import of this module, whether or not anything re-homes; src/conversation-env.js is the one list (test-architecture
// §112 holds it to the hub's injector sites). A suite that needs a conversation's names mints its own after the import.
// THE PROCESS MARKS STAY (主开发 r863 MUST 2): the conversation id and the two job marks are ids — no route, no credential — and
// they are how the person's Stop (src/left-behind.js) and a job's stop (src/jobs.js) find what a suite's children left behind;
// the line says they were kept. Names only on stderr, never a value.
// THE COMPUTED MARK (主开发 r979): with the hub's VIBESPACE_HANDED (the names the road that started the caller ADDED or
// CHANGED, written where the env was built), exactly those names go — a name nobody listed included — and the mark with
// them; a name the person's own shell set and the hub did not touch is in no mark and stays. Without a mark (a conversation
// started before it), the list in src/conversation-env.js is the floor. A harness that needs such a name sets it AFTER this
// import, in its own child, by name — never by inheritance.
const { withoutConversationNames } = require('../src/conversation-env.js');
export const CALLER_CONVERSATION_NAMES = (() => {
  const { dropped, kept, by } = withoutConversationNames(process.env, { keepMarks: true });
  for (const k of dropped) delete process.env[k];
  if (dropped.length) process.stderr.write(`scratch: the caller's conversation names are not carried: ${dropped.join(', ')}${kept.length ? `; the process marks are kept: ${kept.join(', ')}` : ''} (${by === 'mark' ? "by the hub's mark" : 'by the list: no mark'})\n`);
  return Object.freeze(dropped);
})();
export { stampScratchRun, readRunRecord, runOwnerState, RUN_RECORD };

/** The first-run Welcome wizard is skipped when localStorage 'vs-onboarded' is
 *  set OR when the machine already has sessions (app.js _checkOnboarding). A
 *  chrome suite that does not pre-set the flag is therefore GREEN on a
 *  developer box (whose ~/.claude has sessions) and RED on the Actions runner
 *  (empty ~/.claude): the wizard's modal covers the chrome under test and its
 *  own capture-phase Escape eats the first Esc (2.369.125 r7 — test-gear-menu's
 *  Esc legs, and the three suites red on every mirror run since 2.369.75).
 *  Every suite passes this to Page.addScriptToEvaluateOnNewDocument BEFORE its
 *  first Page.navigate; test-architecture §47 is the census.
 *  Lane vault-e2e-password: the same source snoozes the vault's setup ask (`vs-vault-later`, an epoch ms — src/lib/
 *  vault-unlock.js maybeNagVault): a scratch hub's vault is never set up, and its modal would cover the chrome under test
 *  the way the wizard did. A LOCKED vault's unlock modal is not snoozed by anything. */
/** The keys the preset writes. A suite that censuses what a PAGE stored excludes exactly these (test-slack-relay ④) — never
 *  a literal of its own: the .314 mirror went red when the vault key joined and the relay census still knew only the first. */
export const PRESET_KEYS = Object.freeze({ 'vs-onboarded': '1', 'vs-vault-later': '9999999999999', 'vs-rail-labels': 'done' });   // vs-rail-labels (lane door-day-one-landing): the first week's rail words, done
export const ONBOARDED_SOURCE = `try { ${Object.entries(PRESET_KEYS).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(' ')} } catch {}`;
// lane setting-doors (主开发 2026-11-16): EVERY Chrome a suite launches keeps its own store — Chrome's basic store flag + the mock
// keychain, the product's own src/browser-attach.js PROFILE_STORE (test-architecture pins the two equal) — so a suite never asks
// the session bus's Secret Service: a LOCKED login keyring hung 14 heavy Chrome suites to their full budget on 2026-11-15.
// scripts/chrome-store-census.mjs + test-architecture §47b: a Chrome launch without it is red.
export const CHROME_STORE = Object.freeze(['--password-store=basic', '--use-mock-keychain']);
// B-9dd0 unit 2 (主开发 2026-11-20 r198): EVERY Chrome a suite launches starts with its BACKGROUND NETWORK ROADS OFF — no
// component / variations / safe-browsing updates, no sync, no default apps, no pings, no domain-reliability or metrics uploads
// — so a suite's Chrome reaches only the loopback the suite drives (the hub under test, a stand-in), never Google's servers. No
// --disable-features here: a suite that passes its own would lose one of the two lists (Chrome keeps the last switch).
// scripts/chrome-store-census.mjs + test-architecture §47c: a Chrome launch without it is red.
// B-9dd0 (主开发 r3727): THE NAMES RULE, in the same list — every Chrome a suite launches resolves NO name but the loopback's
// and the suite's own: the measure (55394096f, 164 rows) saw every suite Chrome reach Google's background services in spite of
// the switches above. The switch and its grammar as the vendor's source has them (chromium.googlesource.com, tag 157.0.8103.78):
// services/network/public/cpp/network_switches.cc `kHostResolverRules[] = "host-resolver-rules"` («These mappings only apply to
// the host resolver»); net/base/host_mapping_rules.cc splits the list at «,» and a rule at « », the FIRST matching MAP wins, and an
// EXCLUDE that matches stops the search (the name resolves as usual); net/dns/mapped_host_resolver.cc fails a name mapped to
// «^NOTFOUND» with ERR_NAME_NOT_RESOLVED — on the box, no question leaves it. A suite that needs a name of its own gets it HERE:
// `map` (a name → an address, ahead of the rest) and `own` (EXCLUDE: resolved as usual) — never a switch of its own around this
// one (Chrome keeps the LAST copy of a switch). scripts/chrome-store-census.mjs + test-architecture §47d: a launch that names the
// switch itself is red by name.
export const chromeNames = ({ map = {}, own = [] } = {}) => {
  // r3968 / r4009: a name holding a space or a comma would SPLIT the rule (the vendor splits the list at «,» and a rule at « »);
  // a wildcard in `own` (« * » or « ? », base/strings/pattern.h's two) or an empty name would OPEN it (EXCLUDE * = the rule off):
  // each is refused by name, never written. Case needs nothing: the vendor lowers every pattern (AddRuleFromString:
  // `rule.hostname_pattern = base::ToLowerASCII(parts[1]);`) and a page's host is canonical lower case
  const word = (h, what) => { const v = String(h ?? ''); if (!v || /[\s,]/.test(v) || (what === 'own' && /[*?]/.test(v))) throw new Error(`chromeNames: ${what} «${v}» would ${v && /[\s,]/.test(v) ? 'split' : 'open'} the names rule — name each host, with no space, comma, star or question mark`); return v; };
  const maps = Object.entries(map || {}).map(([h, to]) => `MAP ${word(h, 'map')} ${word(to, 'map')}`);
  const keep = [...new Set([...(own || [])].map((h) => word(h, 'own')))].map((h) => `EXCLUDE ${h}`);
  return `--host-resolver-rules=${[...maps, 'MAP * ^NOTFOUND', 'EXCLUDE 127.0.0.1', 'EXCLUDE [::1]', 'EXCLUDE localhost', ...keep].join(', ')}`;
};
export const CHROME_QUIET = Object.freeze(['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--no-pings', '--disable-domain-reliability', '--metrics-recording-only', '--no-first-run', '--no-default-browser-check', chromeNames()]);
// B-9dd0's remainder (2) (主开发 r1134): THE BELT, for a Chrome whose page must reach only the suite's OWN targets — a dead proxy
// (127.0.0.1:9; Chrome never proxies the loopback) bypassed only for `own`, and a resolver that answers every NAME «not found»
// but the loopback's and `own`'s. `own` = the suite's own targets past the loopback (test-https-hub-chrome: the box's LAN address
// its hub serves on). THE GAP, named: the dead proxy and the resolver map do not cover the browser's direct UDP (WebRTC / STUN to
// an address literal). reachFrom (below) = the proof IN THE CHROME UNDER TEST, chromeReach = its CONTROL; each from a blank tab
// (no app CSP to report the probes).
export const chromeBelt = (own = []) => {
  const list = [...new Set([...own].map((h) => String(h || '')).filter(Boolean))];
  return Object.freeze(['--proxy-server=http://127.0.0.1:9', ...(list.length ? [`--proxy-bypass-list=${list.join(';')}`] : []), chromeNames({ own: list })]);   // r3727: the names rule from its ONE builder
};
// B-8695 (主开发 r4364): THE AGENT BROWSER's OWN CHROME. The real driver launches its Chrome with ONE line of switches — its config's
// `args` (a scratch HOME's ~/.agent-browser/config.json, a --config file) or AGENT_BROWSER_ARGS — and CUTS that line at every comma and
// every line break, each piece trimmed, empty pieces dropped: agent-browser 0.38.2 (the version the tree pins), its published source
// cli/src/native/actions.rs launch_options_from_env, `v.split([',', '\n']).map(|s| s.trim().to_string()).filter(|s| !s.is_empty())`;
// the tree's own reading is src/browser-verbs.js driverArgsList. chromeNames' rule holds «, », so it arrives there in pieces: the
// catch-all alone (which takes 127.0.0.1 too) and stray words. So the line carries ONE rule with no comma: DRIVER_NAMES maps EVERY
// name, and an address written as numbers (the vendor's MatchPattern has no branch for one: the r3968 round), to the loopback, where
// every suite's own names and pages live. A page the agent browser opens at the box's own LAN address or name reaches it on the
// loopback; nothing it asks resolves off the box. The fence (allowedDomains) refuses no such switch (the same source:
// allowed_domains_disallowed_chrome_arg names profile, restore and app switches, startup URLs and positional words only).
export const DRIVER_NAMES = '--host-resolver-rules=MAP * 127.0.0.1';
/** THE ONE BUILDER of a suite's driver line (a config's `args`, an AGENT_BROWSER_ARGS): the switches handed (lists flattened),
 *  CHROME_QUIET's own names rule swapped for DRIVER_NAMES, DRIVER_NAMES last — written by the product's ONE writer of that line
 *  (src/browser-verbs.js driverArgsText), which refuses a switch the driver would cut (a comma or a line break inside it, a blank at
 *  an end) by name. Any other resolver rule is refused by name: the line holds one. scripts/chrome-store-census.mjs driverCensus +
 *  test-architecture §47e: a driver line a suite writes without it is red. → the line (a string) */
export const driverArgs = (...switches) => {
  const quiet = chromeNames(), list = switches.flat().map(String).filter((s) => s !== quiet);
  const rules = list.filter((s) => /^--host-resolver-rules(=|$)/.test(s));
  if (rules.length) throw new Error(`driverArgs: ${rules.map((s) => `«${s}»`).join(', ')} — the driver's line holds ONE resolver rule, DRIVER_NAMES (every name to the loopback, where a suite's own names live)`);
  const r = require('../src/browser-verbs.js').driverArgsText([...list, DRIVER_NAMES]);
  if (!r.ok) throw new Error(`driverArgs: ${r.error}`);
  return r.args;
};
/** DOOR (a) (B-8695's follow, 主开发 r4974 (1)): THE HOME a suite hands a REAL driver (a child's HOME, a keeper's homeDir) holds the
 *  driver's line from its FIRST launch: `<home>/.agent-browser/config.json` with `args` = driverArgs(CHROME_QUIET, ...args) (DRIVER_NAMES
 *  among them) beside the keys handed (`config`). The driver reads that file when no config is named, and the keeper builds every
 *  launch config FROM it with its args kept (src/server/browser-keeper.js machineConfigFile), so the product's own launches carry it
 *  too — the product's own switches after it, untouched. Only into a home under a temp root (a suite's own scratch): a real home is
 *  refused by name. → the home. scripts/chrome-store-census.mjs homeCensus + test-architecture §47g: a real-driver suite's home with
 *  no such config is red. */
export function driverHome(home, { args = [], config = {} } = {}) {
  const r = resolveFs(home) || path.resolve(String(home || '')), roots = [...TMP_ROOTS, os.tmpdir()].map((t) => resolveFs(t) || t);
  if (!home || !HV.tempRootOf(r, roots)) throw new Error(`driverHome: ${home} is under no temp root — the driver's line is written only into a suite's own scratch home`);
  fs.mkdirSync(path.join(home, '.agent-browser'), { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(home, '.agent-browser', 'config.json'), JSON.stringify({ ...config, args: driverArgs(CHROME_QUIET, ...args) }));
  return home;
}
// B-8695 (主开发 r4611 / r4612): THE ATTACH ROAD's OWN CHROME. A keeper wired with a real display keeper starts stock Chrome ITSELF
// (src/browser-attach.js launchRoad → src/server/browser-attach-launch.js spawnChrome) with the product's own argv: the driver's line
// (driverArgs) never reaches it, and the egress probe read its network service speaking to the vendor (row 912). That road finds its
// Chrome as the first of CHROME_NAMES on the KEEPER env's PATH (browser-attach-launch.js chromeExecutable), and that env is the
// suite's world. So this program — written into the suite's OWN world folder, first on that keeper env's PATH and on no other — execs
// the real Chrome with the names rule FIRST (chromeNames() whole: an argv word is never cut) and the product's argv after it,
// unchanged; exec keeps the pid, so the keeper's identity of its Chrome holds. A keeper given no program finds the real Chrome exactly
// as at the release. The switch is the one chromeNames quotes above (services/network/public/cpp/network_switches.cc, 157.0.8103.78).
// scripts/chrome-store-census.mjs attachCensus + test-architecture §47f: a world that wires a real display keeper and a real Chrome
// without this program is red by name.
export const NAMES_PROGRAM_MARK = 'VIBESPACE-CHROME-NAMES-PROGRAM';
/** the program's TEXT (PURE): `real` = the real Chrome's absolute path, `rule` = the names rule, `more` = the switches behind it, each single-quoted for sh */
export const chromeNamesProgramText = (real, rule, more = []) => {
  const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
  if (!String(real || '').startsWith('/')) throw new Error(`chromeNamesProgramText: the real Chrome «${real}» is no absolute path`);
  return `#!/bin/sh\n# ${NAMES_PROGRAM_MARK} (B-8695): the names rule first, then the product's own argv; exec keeps the pid\nexec ${[real, rule, ...more].map(q).join(' ')} "$@"\n`;
};
/** writes the program into `dir` (the suite's OWN world folder) over `env` (the world's keeper env) → { dir, program, real, rule, env }
 *  (`env` = a copy of that env with `dir` FIRST on its PATH: hand it to the KEEPER alone), or null when that PATH finds no Chrome */
export function chromeNamesProgram(dir, env, names = {}) {
  const real = require('../src/server/browser-attach-launch.js').chromeExecutable(env);   // the product's own lookup: the Chrome the release finds
  if (!real) return null;
  if (path.resolve(path.dirname(real)) === path.resolve(dir)) throw new Error(`chromeNamesProgram: ${dir} is already first on that PATH — the real Chrome would be the program itself`);
  const rule = chromeNames(names);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const program = path.join(dir, 'google-chrome');
  fs.writeFileSync(program, chromeNamesProgramText(real, rule), { mode: 0o700 });
  return Object.freeze({ dir, program, real, rule, env: { ...env, PATH: `${dir}:${(env && env.PATH) || ''}` } });
}
/** B-9dd0's remainder (2) and the round's CONTROL (主开发 r1246; r1521: THE CHROME UNDER TEST is probed, never a second one):
 *  reachFrom(cdpPort) opens ONE fresh blank tab in the Chrome listening on `cdpPort` — the suite's OWN Chrome: its proxy and
 *  resolver switches are the whole browser's, so a tab of it is that browser — asks it three probes and closes the tab
 *  → { own, vendor, testnet } each 'reached' | 'refused' | 'timed out' (an opaque no-cors fetch resolves only when something
 *  answered), or { error }:
 *    own     — the box's OWN NAME at a listener of this process (0.0.0.0, a free port): a name that resolves and answers and is no
 *              target — the probe that tells a belt from no belt;
 *    vendor  — https://vendor.example/ (a reserved name: it never resolves, belt or not);
 *    testnet — https://192.0.2.1/ (often refused by the box's routing alone).
 *  The belt's leg: all three refused in the suite's own Chrome. Since r3727 CHROME_QUIET's names rule alone refuses all
 *  three (its catch-all takes an address written as numbers too), so the leg proves the suite's Chrome refuses them, rule and
 *  belt together, and no longer tells the belt from no belt (r3968): the CONTROL does that by the box's own name; its CONTROL
 *  (chromeReach below): `own` REACHED by a Chrome with no belt — where it is not, this box cannot show the belt and the suite
 *  says so by name (a SKIP), never a green it did not earn. test-ci-gate §2n: a suite that probes a second Chrome is red. */
export async function reachFrom(cdpPort, { timeoutMs = 20000 } = {}) {
  const http = (await import('node:http')).default, os = (await import('node:os')).default;
  const srv = http.createServer((q, r) => { r.writeHead(204, { 'access-control-allow-origin': '*' }); r.end(); });
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(0, '0.0.0.0', res); });
  const ownUrl = `http://${os.hostname()}:${srv.address().port}/`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let tab = null;
  try {
    for (const end = Date.now() + timeoutMs; !tab && Date.now() < end;) { try { const r = await fetch(`http://127.0.0.1:${cdpPort}/json/new?about:blank`, { method: 'PUT' }); if (r.ok) tab = await r.json(); } catch { /* not yet */ } if (!tab) await sleep(250); }
    if (!tab || !tab.webSocketDebuggerUrl) return { error: 'the Chrome under test opened no blank tab', ownUrl };
    const WebSocket = require('ws');
    const sock = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((res, rej) => { sock.once('open', res); sock.once('error', rej); });
    const urls = [ownUrl, 'https://vendor.example/', 'https://192.0.2.1/'];
    const expression = `Promise.all(${JSON.stringify(urls)}.map((u) => Promise.race([fetch(u, { mode: 'no-cors', cache: 'no-store' }).then(() => 'reached', () => 'refused'), new Promise((r) => setTimeout(() => r('timed out'), 5000))])))`;
    const got = await new Promise((resolve) => { const t = setTimeout(() => resolve(null), 9000); sock.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m.id === 1) { clearTimeout(t); resolve(m.result && m.result.result ? m.result.result.value : null); } }); sock.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
    try { sock.close(); } catch { /* gone */ }
    return Array.isArray(got) ? { own: got[0], vendor: got[1], testnet: got[2], ownUrl } : { error: 'the probe did not answer', ownUrl };
  } finally {
    if (tab && tab.id) { try { await fetch(`http://127.0.0.1:${cdpPort}/json/close/${tab.id}`); } catch { /* gone with its browser */ } }
    try { srv.closeAllConnections && srv.closeAllConnections(); } catch { /* none */ }
    await new Promise((r) => srv.close(() => r()));
  }
}
/** B-fbbe (lane nl-mounts, 主开发 r7903 / r8071 / r8072): THE ENV FOR A CHROME A SUITE STARTS — the browsers' ONE verdict
 *  (src/browser-verbs.js withUtf8Ctype): a character type not named, or named C / POSIX ⇒ LC_CTYPE=C.UTF-8 ALONE (unverified: handed
 *  only where its failure costs nothing); nothing else of the runner's locale changes. Asked at the shared starts — chromeReach below,
 *  scripts/cdp-page-target.mjs launchChrome / startChrome. A suite whose browser must WRITE a file under a non-ASCII name asks this
 *  helper for its environment. Nothing is rewritten at import (r8071 (3)). A stub checkout carries no product: the env as it is. */
export function chromeEnv(env = process.env) {
  let BV = null;
  try { BV = require('../src/browser-verbs.js'); } catch (e) { if (!e || e.code !== 'MODULE_NOT_FOUND') throw e; return { ...env }; }
  return BV.withUtf8Ctype(env, 'C.UTF-8', process.platform, { verified: false });
}
/** THE CONTROL's Chrome (r1246): ONE headless Chrome of its own with `args` beyond CHROME_QUIET + CHROME_STORE (none, for the
 *  control: no belt), probed by reachFrom on its own port; killed by its handle at the end. Never the belt's proof (r1521). */
export async function chromeReach(chromeBin, { args = [], env = process.env, dir, timeoutMs = 20000 } = {}) {
  const { spawn } = await import('node:child_process');
  const cdpPort = await freePort();
  fs.mkdirSync(dir, { recursive: true });
  // r3727: CHROME_QUIET's names rule refuses every name, the box's own too; the CONTROL proves the belt by reaching that one name,
  // so it gets it through the rule's allow list (`own`), the last copy of the switch (Chrome keeps the last) — never the rule left off
  // (r3968) a caller's `args` come AFTER this rule, so a caller's own copy would win: NO caller hands one — test-https-hub-chrome and
  // test-plugin-consent-chrome pass none; test-ci-gate's r1521 control plants a form with chromeBelt as TEXT, never launched
  const ch = spawn(chromeBin, [...CHROME_QUIET, chromeNames({ own: [os.hostname()] }), ...CHROME_STORE, ...args, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore', env: chromeEnv(env) });
  try { return await reachFrom(cdpPort, { timeoutMs }); }
  finally {
    try { ch.kill('SIGKILL'); } catch { /* gone */ }
    await new Promise((r) => { if (ch.exitCode !== null || ch.signalCode) return r(); ch.once('exit', r); setTimeout(r, 3000); });
  }
}
/** THE ONE RELAY of a server broadcast to a page (主开发 2026-11-20 04:54Z, lane bl-tests-chrome — 2.369.413's fourth hosted run:
 *  test-channel-window-render ⑫c walked the page's LIVE handler list and skipped the open picker's handler, right after a stale
 *  one that took itself out). Page-side JS source that hands ONE message object to every global handler over a SNAPSHOT of the
 *  list, each handler isolated — src/lib/ws.js's own dispatch (`[...this.globalHandlers].forEach(call)`): a handler that
 *  removes itself while handling (offGlobal splices the live list) never hides the next, and a handler that throws is SAID as
 *  the product says it (console.error('[ws] handler error', err)). `msg` = page-side JS source of the
 *  message; `list` = the page expression of the handler list. test-ci-gate §2l: its control, and the census that makes any
 *  suite still walking the live list red. */
export const relayBroadcastJs = (msg, list = 'window.app.ws.globalHandlers') => `{ const __msg = (${msg}); for (const __h of [...${list}]) { try { __h(__msg); } catch (__e) { console.error('[ws] handler error', __e); } } }`;

/** `/tmp/vs-<name>-<pid>` — unique per process, cleaned by the owning suite. */
// B-d8e3: name → the path this PROCESS decided for it (below) — one map for every copy of this module in the process (a mutant)
const MINTED = (globalThis[Symbol.for('vibespace.scratch.minted')] ??= new Map());
/** lane setting-doors pick 0 (2026-11-14): THE OWNER'S PAGE, written once for every suite — the marks a browser on this instance's own
 *  page sends (Sec-Fetch-Site same-origin and its Origin). A spend.* row changes ONLY with them (src/routes/persistence.js
 *  refuseSpendRows: a bearer, or a request with no mark of the page, is refused): a suite that writes a spending row on its scratch
 *  hub writes it with these headers, so «who may write» has one place in the tests too (test-spend-rows-owner ⑤ is the census). */
/** B-0248 (lane bl-loop-b): THE STORE WRITER'S CONTRACT AT THE CALL, for a suite whose world reads a store's file right after its door
 *  (the release wrote at the call): dirty() writes the bytes NOW on this thread — a pid temp, then the rename, as the writer names
 *  them; `makeDir` made — and calls onWritten; a write that throws is OWED (pending, durable() answers false, onWritten(false, err))
 *  until the next hand-off of that file lands it. Never a measure of the off-loop road: test-store-write-census ⑭ is */
export function landingWriter() {
  const failed = new Map();
  const write = (file, o) => {
    const b = o.produce ? o.produce() : null;
    if (b == null) return;
    if (typeof b === 'symbol') return 'later';   // not ready (the writer's LATER — an appender reading its file's end, an archive being rolled): nothing written, nothing answered, its store asks again
    if (o.makeDir) fs.mkdirSync(path.dirname(file), { recursive: true });
    // B-574d family 2: an APPEND store (src/device-audit.js journal's batch, `{ append }`) is appended NOW — past its `rotateAt` the live
    // file moves to `.1` (or the ring's own `rotateTo`) first, as the writer's thread rolls a ring (store-writer-worker.js)
    if (b && typeof b === 'object' && !Buffer.isBuffer(b) && !Array.isArray(b) && typeof b.append === 'string') {
      if (o.rotateAt > 0) { let size = 0; try { size = fs.statSync(file).size; } catch { /* a first line */ } if (size > 0 && size + Buffer.byteLength(b.append) > o.rotateAt) fs.renameSync(file, o.rotateTo || file + '.1'); }
      fs.appendFileSync(file, b.append);
      return;
    }
    const parts = Array.isArray(b) ? b : [b];
    const tmp = `${file}.${process.pid}.tmp`;
    for (let i = 0; i < parts.length; i++) fs.writeFileSync(tmp, parts[i], { flag: i ? 'a' : 'w' });
    fs.renameSync(tmp, file);
  };
  return {
    dirty(file, o = {}) {
      try { if (write(file, o) === 'later') return; failed.delete(file); }
      catch (e) { failed.set(file, e); try { if (o.onWritten) o.onWritten(false, e); } catch { /* the store's */ } return; }
      try { if (o.onWritten) o.onWritten(true, null); } catch { /* the store's */ }
    },
    durable(file, { answer = null } = {}) { const ok = !failed.has(file); if (answer) answer(ok); return Promise.resolve(ok); },
    pending: (file) => failed.has(file),
    flushSync: (files) => ({ written: [], left: (files || []).filter((f) => failed.has(f)).map((f) => ({ file: f, why: String((failed.get(f) && failed.get(f).code) || 'failed') })) }),
    whyNotDurable: (file) => (failed.has(file) ? { why: 'failed', code: (failed.get(file) && failed.get(file).code) || null } : null),
    forget: (file) => { failed.delete(file); },
  };
}
/** B-574d (主开发 r15071): A FILE AS ITS APPENDER LEAVES IT, for a suite that reads one right after the act that wrote it (the release
 *  appended at the call; now a line is queued for the store writer): what is owed of THAT file is written — the writer's own synchronous
 *  flush, a stop's — and its path answered. A leg that says «nothing was written» reads through it too: a queued line is not nothing. */
export function landedFile(file) {
  const w = require('../src/store-writer.js').storeWriter();
  for (let i = 0; i < 64 && w.pending(file); i++) w.flushSync([file]);
  return file;
}
/** The same for every appender's file of ONE FOLDER (the usage anchors: a file an identity). → the folder */
export function landedIn(dir) { require('../src/device-audit.js').settleNow(dir); return dir; }
/** B-574d (主开发 r15081): THE WRITER PLACED — a stand-in for the process's one store writer while `scene` runs, for the queue of an
 *  append-only file (src/device-audit.js journal; its owner asks for the writer at each hand-off). A write happens when the scene says so:
 *  `write(file)` puts the next batch on disk (`land`: true = whole, a number = that many bytes of it) and leaves its answer to the scene
 *  (`answer(true | false)`), `step(file)` does both; `of(file)` = the last hand-off; `asks` = how many there were. A line queued before the
 *  scene is not seen by it: settle first. */
export async function placedWriter(scene) {
  const SW = require('../src/store-writer.js'), real = SW.storeWriter, owes = new Map();
  const P = {
    asks: 0, of: (f) => owes.get(f) || null,
    write(f, { land = true, sync = false } = {}) {
      const o = owes.get(f), b = o ? o.produce({ sync }) : null; if (!b || typeof b === 'symbol') return null;
      const bytes = Buffer.from(b.append), fd = fs.openSync(f, 'a');
      try { fs.writeSync(fd, land === true ? bytes : bytes.subarray(0, land)); } finally { fs.closeSync(fd); }
      return { answer: (yes) => o.onWritten(yes, yes ? null : Object.assign(new Error('EIO'), { code: 'EIO' })) };
    },
    step(f, { land = true, answer = true, sync = false } = {}) { const w = P.write(f, { land, sync }); if (w) w.answer(answer); return w; },
  };
  const W = {
    dirty(f, o) { owes.set(f, o); P.asks++; }, durable: async (f) => { P.step(f); return true; }, flushSync([f]) { P.step(f, { sync: true }); },
    pending: (f) => owes.has(f) && require('../src/device-audit.js').journal({ file: f }).pending().length > 0,
  };
  SW.storeWriter = () => W;
  try { return await scene(P); } finally { SW.storeWriter = real; }
}
export function ownerPageHeaders(base) { return { Origin: new URL(base).origin, 'Sec-Fetch-Site': 'same-origin' }; }

/** r1213: the temp-sweeper row (src/temp-sweepers.js) whose prefix the folder a scratch NAME mints (`vs-<name>-<pid>`) would wear,
 *  or null — `rows` for a census's plant. */
export function sweeperRowOf(name, rows = TEMP_SWEEPERS.ROWS) { return TEMP_SWEEPERS.rowOfName(`${FIXTURE_CWD_PREFIX}${name}-`, rows); }

/** r6054 (lane bl-vault): the product's row a suite's scratch NAME would wear — judged by the NAME (its folder `vs-<name>-<pid>` BEGINS
 *  with a row's prefix), never by the minted string against a row's whole shape: six of the rows' shapes end in six letters or digits
 *  (the made-for-one-act names), so a whole-shape judge refused such a name only when the process number happened to have six digits —
 *  a refusal by a pid is a red nobody can place. → the row, or null. PURE */
export function productRowOfName(name, rows = PRODUCT_TMP_NAMES) { const head = `${FIXTURE_CWD_PREFIX}${name}-`; return rows.find((r) => head.startsWith(r.prefix)) || null; }
export function scratch(name) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error(`scratch(): bad name ${JSON.stringify(name)}`);
  // lane H verify r2: `vs-ab-<n>` is the PRODUCT's socket-dir fallback shape (src/browser-profiles.js socketDirDecision),
  // which the scratch reaper (scripts/ci.mjs PRODUCT_ROOT_RE) never judges — a suite minting it would hide from the sweep
  if (name === 'ab') throw new Error('scratch(): "ab" would mint /tmp/vs-ab-<pid> — the product\'s own socket-dir shape; pick another name');
  { const row = productRowOfName(name, PRODUCT_TMP_NAMES.filter((r) => !r.mark)); if (row) throw new Error(`scratch(): "${name}" would mint /tmp/${FIXTURE_CWD_PREFIX}${name}-<pid> — its folder begins with ${row.prefix}, the product's own ${row.what} (${row.file}), which the gate's reaper and sweep spare; pick another name`); }   // r5981 / r6054: no suite hides under the product's shape, whatever its pid (a product SWEEPER's prefix: sweeperRowOf below, its table's own words)
  // r1152 (A — the suites' hygiene) + r1213 (THE CLASS): no suite's folder wears a name a PRODUCT SWEEPER owns — every row of
  // src/temp-sweepers.js (the product's own table of the files that remove folders under the temp root by a name prefix: the
  // vault run door's run folders, the sign-in card's scratch, the token mint's) is refused by READING that table, never a hand
  // list: on 2026-11-21 another suite's hub shredded a running test-vault-run's copies (a mutant-copy folder is `<name>-mut`)
  const sw = sweeperRowOf(name);
  if (sw) throw new Error(`scratch(): "${name}" would mint /tmp/${FIXTURE_CWD_PREFIX}${name}-<pid> — the folder shape of ${sw.file} (${sw.prefix}…, which a hub's start sweep judges); pick another name`);
  if (MINTED.has(name)) return MINTED.get(name);
  let p = path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}${name}-${process.pid}`);
  if (fs.existsSync(p)) p = leftoverAside(p);
  MINTED.set(name, p);
  if (IS_SUITE) endScratchAtExit(p);
  return p;
}
/** B-d8e3 (lane bl-scratch, 2026-11-17): A FOLDER THIS PROCESS DID NOT MAKE IS NOT ITS FOLDER. The name carries the pid, and a
 *  pid comes back: a leftover of an earlier run (killed by a gate's timeout, so no exit hook ran) under the same name broke
 *  the next suite that drew that pid — test-vault-run's first write into a read-only stand-in the old run had left
 *  (EACCES). So a name is decided once per process (`MINTED`: the same name answers the same path), and when the pid-keyed
 *  path already exists at that first ask, the run takes a FRESH name beside it (`<name>-<pid>-<6 chars>`, unique by mkdtemp,
 *  then removed so the caller still gets a path that does not exist) and says so on stderr. The leftover is never touched
 *  here: the gate's directory sweep (scripts/scratch-sweep.mjs) judges it by its holders and its age. */
function leftoverAside(p) {
  const fresh = fs.mkdtempSync(`${p}-`);
  fs.rmdirSync(fresh);
  process.stderr.write(`scratch(): ${p} already exists and this process did not make it (an earlier run's leftover under a recycled pid) — left for the gate's sweep; this run uses ${fresh}\n`);
  return fresh;
}

/** B-60d2 (2026-10-07): A SUITE ENDS WHAT IT MADE. /tmp is tmpfs (RAM + swap) and held 30 of 62 GB: 13 986 `vs-*`
 *  directories older than a day — 157 names minted here by 75 suites had no removal on any path, and a suite with one
 *  removes nothing when it throws before its cleanup line. So a SUITE's mint (argv[1] is a scripts/test-*.mjs; a helper,
 *  a dbg probe and ci.mjs mint nothing that is removed for them) is registered, and removed when the process exits —
 *  a red, a throw, process.exit, the end of the event loop. A suite that HANDS its root to a detached process the reaper
 *  owns calls keepScratch(dir), and is an EXEMPT row of test-architecture §84 with its reason. A suite killed by a signal
 *  runs no exit hook: the gate's directory sweep (scripts/scratch-sweep.mjs) reaps that dir once nothing holds it and its
 *  newest write is a day old. */
const IS_SUITE = /^test-[A-Za-z0-9._-]+\.mjs$/.test(path.basename(process.argv[1] || ''));
const ENDS = new Set();
/** B-0d6d (lane bl-scratch, 2026-11-17): THE ROOTS ARE REMOVED LAST. Exit listeners run in the order they were added, and a
 *  suite's first scratch() came before its own exit hook — so a hook that reads its root at exit (a fake daemon's
 *  launches.log, which names the pids to kill) read a root already removed, and the fakes outlived the suite (`sleep 600`
 *  each, adopted by the user manager). So the closer is moved behind every other exit listener at the moment the exit is
 *  emitted: every road out of a process that runs exit listeners at all (the loop's end, process.exit, an uncaught throw
 *  or rejection — measured on Node 22 and 24) goes through process.emit('exit'), and emit copies its listener list only
 *  after this move. A hook that THROWS stops the listeners after it, so the closer also runs in the emit's finally (it
 *  was first before, and always ran). A second copy of this module (a mutant) wraps the wrapper; both run after the hooks. */
function armCloser() {
  process.on('exit', endAll);
  const emit = process.emit;
  process.emit = function emitRootsLast(event, ...rest) {
    if (event !== 'exit') return emit.call(this, event, ...rest);
    process.removeListener('exit', endAll); process.on('exit', endAll);
    try { return emit.call(this, event, ...rest); } finally { endAll(); }
  };
}
let closerArmed = false;
/** The delete helper: `dir` is removed when this process exits (idempotent; a non-scratch path is refused). */
export function endScratchAtExit(dir) {
  if (!String(dir).startsWith(path.join(TMP_ROOTS[0], FIXTURE_CWD_PREFIX))) throw new Error(`endScratchAtExit(): ${JSON.stringify(dir)} is not a ${TMP_ROOTS[0]}/${FIXTURE_CWD_PREFIX}* scratch dir`);
  if (!closerArmed) { closerArmed = true; armCloser(); }
  ENDS.add(dir);
  return dir;
}
/** A root handed to a detached process: not removed at exit (the dir sweep judges it by its holders). */
export function keepScratch(dir) { ENDS.delete(dir); return dir; }
/** r5870 (lane bl-vault): A SUITE's FOLDER IS REMOVABLE AT ITS END, WHATEVER ITS LEGS DID TO THE MODES. test-vault-run's fixture
 *  (scripts/vault-run-world.mjs) keeps a read-only stand-in bin — `ghbin`, 0555, a file in it — and a plain rm -rf cannot unlink
 *  inside a folder its owner may not write: 525 `vs-vault-run-<pid>` folders stood on the build machine, each holding only that bin,
 *  the end's error swallowed. A removal refused (EACCES / EPERM) gives the tree's own DIRECTORIES their owner's rwx back — lstat
 *  first: a link is never followed, a file's mode never touched — and removes it again; what still stands is the caller's to SAY.
 *  → true, or the error that stands. The gate's dir sweep (scripts/scratch-sweep.mjs removeUnit) removes a judged unit the same way.
 *  THE WALK NEVER ENTERS ANOTHER FILE SYSTEM (主开发 r5962): the root's device is read ONCE; a directory on another device (a mount
 *  point — the desktop suites have left document-portal and file-service mounts under their scratch folders) is not listed, not
 *  changed and never removed through. The tree's remover (fs.rmSync) cannot be told to stay on one device, so the tree is walked
 *  BEFORE any removal, and a unit in which a mount point stands is not handed to it at all: it is left for a person, said by name
 *  (EXDEV, «a mount point stands in it: …»). A bind mount of the SAME device is not seen by a device check (said). `lstat` is the
 *  legs' seam (a stand-in device for one entry); the product of the walk is the real lstat */
export function removeOwnTree(dir, { rm = fs.rmSync, lstat = fs.lstatSync } = {}) {
  const opts = { recursive: true, force: true, maxRetries: 3, retryDelay: 50 };
  let root = null;
  try { root = lstat(dir); } catch (e) { return e && e.code === 'ENOENT' ? true : (e || new Error('unreadable')); }
  if (!root.isDirectory()) { try { rm(dir, opts); return true; } catch (e) { return e; } }
  const walk = (giveBack) => {   // → the mount points found (each NOT listed, NOT changed); with giveBack, this device's folders get their owner's rwx back
    const mounts = [];
    for (const stack = [dir]; stack.length;) {
      const d = stack.pop();
      let st = null; try { st = lstat(d); } catch { continue; }
      if (!st.isDirectory()) continue;   // a file, a link, anything else: never followed, its mode never touched
      if (st.dev !== root.dev) { mounts.push(d); continue; }   // another file system: not entered
      if (giveBack && (st.mode & 0o700) !== 0o700) { try { fs.chmodSync(d, (st.mode & 0o7777) | 0o700); } catch { continue; } }   // not ours to change: the removal says it
      let names = []; try { names = fs.readdirSync(d); } catch { continue; }
      for (const n of names) stack.push(path.join(d, n));
    }
    return mounts;
  };
  const leftFor = (mounts) => Object.assign(new Error(`a mount point stands in it: ${mounts.slice(0, 3).map((m) => path.relative(dir, m) || '.').join(', ')}${mounts.length > 3 ? ` and ${mounts.length - 3} more` : ''} — not removed, left for a person`), { code: 'EXDEV', mounts });
  let mounts = walk(false);   // BEFORE any removal: a unit holding a mount point is never handed to the remover
  if (mounts.length) return leftFor(mounts);
  try { rm(dir, opts); return true; } catch (e) { if (!e || (e.code !== 'EACCES' && e.code !== 'EPERM')) return e || new Error('removal failed'); }
  mounts = walk(true);   // the refused removal: this device's folders given back their owner's bits (a mount made meanwhile stops it too)
  if (mounts.length) return leftFor(mounts);
  try { rm(dir, opts); return true; } catch (e) { return e; }
}
function endAll() {
  for (const d of ENDS) { const r = removeOwnTree(d); if (r !== true) { try { process.stderr.write(`scratch(): ${d} could not be removed at this run's end (${(r && r.code) || 'failed'}: ${String((r && r.message) || r).slice(0, 160)}) — left for the gate's dir sweep\n`); } catch { } } }
  ENDS.clear();
}

/** B-ba47 pick B (lane cli-update-needs-nothing, 2026-11-14): A SUITE RUNS ON A HOME OF ITS OWN. The 2.369.401 hotfix night
 *  handed a claim's suites the person's HOME (launched outside the lane env): hubs that named no HOME of their own found
 *  the real CLIs in ~/.local/bin, walked ~/.claude/projects and created their usage index under ~/.vibespace. So it is
 *  decided ONCE, here, at import — before the suite's own body runs: a SUITE or a DEBUG SCRIPT (argv[1] is a
 *  scripts/test-*.mjs or dbg-*.mjs — a person runs those by hand from a real shell) handed a home outside every temp
 *  root (src/home-verdict.js suiteRehome — the hub boot's own verdict) runs on /tmp/vs-rehome-<pid>, re-homed by the
 *  ONE value rule (rehomeEnv): HOME there, the four XDG base dirs unset (they follow it), every value naming a path under
 *  the handed home dropped (in either spelling, normalised), EVERY PATH entry under it dropped — node, npm and npx
 *  linked by name into the new home's own .vs-bin (binLinks; an agent CLI never). Every hub the suite starts with its env — spread, inherited, or
 *  HOME read from it — inherits the temp home by construction. A home already under a temp root (the lane env's) is
 *  left alone, so on a lane nothing changes. One stderr line says it: the NAMES dropped, never a value.
 *  test-architecture §113 holds every hub-booting suite to this module and every boot site's env to its class. */
const HV = require('../src/home-verdict.js');
/** What the process was handed — before the re-home: its home, PATH and CLI pins (the REAL-CLI ALLOW LIST's), and the node
 *  it was started with. */
// THE ACCOUNT ENTRY'S HOME IS THE HOME COMPARED when the handed HOME is empty or relative (主开发 01:18Z b): a path compared,
// never opened — with no home to compare against every value naming the account's own home would be carried
const accountHome = () => os.userInfo().homedir;
const HOME_COMPARED = (() => { const h = os.homedir(); return h && h.startsWith('/') ? h : accountHome(); })();
const HANDED = Object.freeze({ HOME: HOME_COMPARED, PATH: process.env.PATH || '', EXEC: process.execPath,
  // the agent CLI PINS as handed (VS_<CLI>_BIN) — the real-CLI accessor's alone: the built environment carries none of them
  ...Object.fromEntries(HV.AGENT_CLIS.map((c) => `VS_${c.toUpperCase().replace(/-/g, '_')}_BIN`).map((k) => [k, process.env[k] || ''])),
  // the browser DRIVER's pin as handed (主开发 r2068): the driver's door below reads it alone
  VS_AGENT_BROWSER_BIN: process.env.VS_AGENT_BROWSER_BIN || '',
  // …and its INSTALLED BROWSERS as handed (主开发 r2777): the folder door below reads it alone
  VS_AGENT_BROWSER_BROWSERS: process.env.VS_AGENT_BROWSER_BROWSERS || '' });
/** THE ENVIRONMENT THIS PROCESS WAS STARTED WITH (B-ba47 B2, 主开发 2026-11-15 11:17Z item 3): the kernel's copy of the
 *  exec-time block, which no setenv changes (measured: a planted name, a changed one, a removed one, a long title set on the process
 *  leave it as it was) — what tells a name the suite set ITSELF from one it was handed (rehomeEnv `handed`: its own is kept
 *  as it is). A suite that loads this module only after its own code ran — a dynamic import of a module that loads it
 *  (`import('./mutant-copy.mjs')`: hub-home-census.mjs `lateLoads`) — keeps what it planted. null where there is no /proc. */
const STARTED_ENV = (() => {
  let t; try { t = fs.readFileSync('/proc/self/environ', 'utf8'); } catch { return null; }
  const o = {}; for (const kv of t.split('\0')) { const i = kv.indexOf('='); if (i > 0 && !Object.prototype.hasOwnProperty.call(o, kv.slice(0, i))) o[kv.slice(0, i)] = kv.slice(i + 1); }
  return Object.freeze(o);
})();
/** The re-home's folders are minted with this prefix (REHOMED's mkdtemp below spells the same path) — ci.mjs's reaper knows a
 *  re-home root by it (judgeScratch). */
export const REHOME_PREFIX = path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}rehome-`);
/** This checkout's scripts folder: an accessor's row is a FILE here (主开发 18:25Z item 2). */
const SCRIPTS_DIR = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/\/+$/, '');
/** Where this process's main file RESOLVES — read once, at import. null for a text given to node (-e, a pipe): what stands behind it on the
 *  line is a word for it, never its main file. */
const BY_TEXT = process._eval !== undefined;
const ME = (() => { if (BY_TEXT) return null; try { return fs.realpathSync(process.argv[1]); } catch { return null; } })();
/** THE MAIN FILES THAT RUN ON THE HANDED HOME ON PURPOSE (主开发 01:18Z f): every other main file of this checkout's
 *  scripts folder that loads this module re-homes (and so does a test-* / dbg-* file anywhere). Each row a reason. */
const BY_HAND_BROWSER = "by hand: it drives the person's OWN browser driver (agent-browser, found on the person's PATH) — on purpose, the measurement's point";
export const NOT_REHOMED = Object.freeze([
  Object.freeze({ file: 'ci.mjs', why: "the TIER RUNNER: each suite re-homes itself from the env it hands; its own `gh api` runs on the account's gh sign-in and its usage-index sweep reads ~/.vibespace/db on purpose" }),
  Object.freeze({ file: 'probe-claude-stdout.mjs', why: "the owner's ONE real turn on the owner's own login, by hand — the stdout registry's wire probe" }),
  Object.freeze({ file: 'measure-tier3.mjs', why: "its §12.36 leg finds the stock Chrome in the person's own agent-browser install, on purpose, by hand" }),
  // 主开发 r1083 / r1139: the REMOTE tier's driver ships a snapshot and runs ITS ci.mjs over ssh
  Object.freeze({ file: 'ci-remote.mjs', why: "the REMOTE tier's driver: it ships a snapshot to the test machine and runs that snapshot's ci.mjs over ssh; the suites run there under the machine's lane homes (temp folders), so they are never re-homed; its own git, rsync and ssh run on the account's own config and agent, on purpose" }),
  // 主开发 r15123 (hosted run 50957914090, 2.369.454's candidate): re-homed, it handed the tier runner a BUILT environment — no claude on its PATH
  Object.freeze({ file: 'ci-step-bound.mjs', why: "the suite steps' OUTSIDE bound: it runs nothing of its own, its one child is the TIER RUNNER (the row above), which must get the environment the workflow's step was handed, whole; each suite re-homes itself from that" }),
  // the by-hand browser measurements (主开发 02:28Z cure 6): re-homed, they no longer found the person's driver and SKIPPED in silence
  ...['measure-browser-windows.mjs', 'measure-dialog-hold.mjs', 'measure-held-enable.mjs', 'measure-hidden-window-cpu.mjs', 'measure-input-receipts.mjs', 'measure-navigation-loop.mjs', 'measure-shared-profile-freeze.mjs'].map((file) => Object.freeze({ file, why: BY_HAND_BROWSER })),
]);
const REHOMES = (() => {
  const base = BY_TEXT ? '' : path.basename(process.argv[1] || '');
  const dirReal = (() => { try { return fs.realpathSync(SCRIPTS_DIR); } catch { return SCRIPTS_DIR; } })();
  const inScripts = !!ME && path.dirname(ME) === dirReal;
  // a row is the FILE that resolves (a link named like the tier runner is not the tier runner — 主开发 02:28Z 8a)
  if (inScripts && NOT_REHOMED.some((r) => { try { return fs.realpathSync(path.join(dirReal, r.file)) === ME; } catch { return false; } })) return false;
  return /^(?:test|dbg)-[A-Za-z0-9._-]+\.mjs$/.test(base) || inScripts;
})();
/** A PROGRAM FROM OUTSIDE ON A REAL HOME STOPS (主开发 2027-01-02). Neither re-homed nor a row: a main file that does not stand in this checkout's
 *  scripts folder (one of scripts/lib run by itself too), a text given to node, a link that leads to such a file. This module never gave it a home of
 *  its own, and said nothing: a small program of an agent's own loaded it, believed itself on a scratch home and wrote 52 made-up conversations into
 *  the home of the person at this computer. So it stops at the import, by the same verdict of the home as a suite's (a lane's home, a scratch home a
 *  suite gave its child: under a temp root, left alone as ever); and by the seven names of HOME_NAMES, which a conversation on an account of its own
 *  carries: a HOME under a temp root with one of them still in the account's own home would write there all the same. Loading ci.mjs loads this module.
 *  What it does not see: a program that loads src/ itself, or never loads this module. In a worker thread the exit ends that thread alone. On Windows
 *  no path here is one of this checkout's scripts folder, so every program stops, a suite too: nobody loads it there today. */
const OUTSIDE = !REHOMES && !NOT_REHOMED.some((r) => { try { return ME !== null && fs.realpathSync(path.join(SCRIPTS_DIR, r.file)) === ME; } catch { return false; } });
const HOME_NAMES = ['CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'GEMINI_CLI_HOME', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME'];   // what leads a program back into the home it was taken from
function stopOutside() {
  const resolve = makeResolver(), real = HV.suiteRehome({ home: HANDED.HOME, tmpRoots: TMP_ROOTS, varRoots: [os.tmpdir()], notTemp: SEAM ? [SEAM] : [], resolve }).rehome;
  const own = (() => { try { return accountHome(); } catch { return null; } })();   // an account with no entry has no home of its own to lead back into
  const keys = HV.homeKeys([...(real ? [HANDED.HOME] : []), own], resolve), back = HOME_NAMES.filter((n) => process.env[n] && HV.judgePath(process.env[n], keys, { resolve }));
  if (!real && !back.length) return;
  process.stderr.write(`[scratch] ${BY_TEXT ? 'a text given to node' : path.basename(process.argv[1] || 'node')}: STOPPED. It is not a program of this checkout's scripts folder, and ${real ? 'its home is the real one' : `${back.join(', ')} still ${back.length > 1 ? 'lead' : 'leads'} into the real home`}: this module gives it no home of its own, so what it runs could write there. `
    + `${real ? 'Give it one first, then start it again: HOME=$(mktemp -d /var/tmp/my-home-XXXX)' : 'Start it again without:'} ${back.length ? `env ${back.map((n) => `-u ${n}`).join(' ')} ` : ''}node … (or name it test-*.mjs or dbg-*.mjs: those get a home of their own here)\n`);
  process.exit(1);
}
// THE FILE-SYSTEM SIDE of the re-home — the resolver (src/home-verdict.js walk over lstat and readlink) and the linker — is
// src/home-links.js, shared with the hub's boot re-home (src/server/throwaway-root.js, B-ba47 shape H): one copy, both callers
const HL = require('../src/home-links.js');
export const linkTools = HL.linkTools;
/** THE DRIVER'S DOOR (主开发 r2068 / r2095): the real browser driver a RE-HOMED suite runs. The re-home BUILDS its PATH (its own
 *  .vs-bin + the system's folders), so a driver the run hands on PATH (npm -g puts it in node's own folder, never carried, r1083
 *  V1) no longer reaches the suites' fence (src/browser-facts.js binaryResolver over the suite's own PATH): every real-driver suite
 *  skipped whole. THE VARIABLE ONLY (r2095): a real browser's driver runs only where a runner NAMES it, on purpose — the program
 *  VS_AGENT_BROWSER_BIN names (as handed) is linked into the suite's own .vs-bin (a process LEFT ALONE: into a folder of its own, first
 *  on its PATH — DRIVER_LEFT_ALONE below, r2775); named and unusable (gone, not executable, or
 *  VibeSpace's own shim by its marker) is none, said by name; with no name, none — the fence skips in its own words, and no driver
 *  standing on a person's PATH is ever picked up. PURE over its probes (`usable`, `isShim`). */
// `skip`: THE ONE SENTENCE every real-driver suite's driver-less skip begins with (主开发 r2095), whole or a leg — the integrator's runner finds
// a skipped driver leg in any row's output by this fixed string and reports it NO READING / PARTIAL, never a plain green
export const DRIVER = Object.freeze({ name: 'agent-browser', env: 'VS_AGENT_BROWSER_BIN', browsersEnv: 'VS_AGENT_BROWSER_BROWSERS', shimMarker: 'VIBESPACE-AGENT-BROWSER-SHIM',   // test-home-verdict pins name + marker to src/browser-verbs.js
  skip: 'NO REAL DRIVER (VS_AGENT_BROWSER_BIN names none usable here):' });
export function driverDoor({ named = '', usable = () => false, isShim = () => false } = {}) {
  if (!named) return { path: null, named: false };
  return named.startsWith('/') && usable(named) && !isShim(named) ? { path: named, named: true } : { path: null, named: true, why: `${DRIVER.env} names ${named}: no usable ${DRIVER.name} there` };
}
const isExecFile = (p) => { try { const st = fs.statSync(p); return st.isFile() && (st.mode & 0o111) !== 0; } catch { return false; } };
const isDriverShim = (p) => { try { const fd = fs.openSync(p, 'r'); try { const b = Buffer.alloc(512); const n = fs.readSync(fd, b, 0, 512, 0); return b.subarray(0, n).toString('utf8').includes(DRIVER.shimMarker); } finally { fs.closeSync(fd); } } catch { return false; } };
/** THE DRIVER'S INSTALLED BROWSERS (主开发 r2777, the box's row 401): a real-driver suite that needs the driver's OWN installed Chrome
 *  builds reads them where the driver installs them, <home>/.agent-browser/browsers (os.homedir(): test-browser-live-input,
 *  test-browser-live-fit, test-browser-profiles-ui; test-browser-live uses them when there), and a suite's own home — re-homed, or
 *  a row's scratch — has none. The driver documents NO variable for that folder (agent-browser.dev/configuration: only
 *  AGENT_BROWSER_EXECUTABLE_PATH, «Custom browser executable path», ONE executable — the suites list builds), so THE SAME LAW AS THE
 *  DOOR: the folder VS_AGENT_BROWSER_BROWSERS names (as handed; the driver's layout, chrome-<version>/chrome) reaches the suite at
 *  <home>/.agent-browser/browsers — since B-8695's follow (主开发 r4974 (2)) as the HARNESS's builds over it (placeBrowsers below),
 *  never a link of it; named and not a folder is none, said by name; with no name, none — never found, never fetched.
 *  PURE over its probe (`isDir`). */
export function browsersDoor({ named = '', isDir = () => false } = {}) {
  if (!named) return { path: null, named: false };
  return named.startsWith('/') && isDir(named) ? { path: named, named: true } : { path: null, named: true, why: `${DRIVER.browsersEnv} names ${named}: no folder of installed browsers there` };
}
const isDirAt = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
/** DOOR (b) (B-8695's follow, 主开发 r4974 (2)): THE DRIVER's OWN LAUNCH meets the harness's Chrome program through the driver's OWN
 *  lookup. agent-browser 0.38.2, when no executable is named (the product names one only for a build a person chose), takes the Chrome
 *  of ITS CACHE first — cli/src/native/cdp/chrome.rs find_chrome → cli/src/install.rs find_installed_chrome: `<home>/.agent-browser/
 *  browsers`, the entries whose name starts with «chrome-», the highest name first, in each `chrome` else `chrome-linux64/chrome`
 *  (DRIVER_CACHE) — and only then `which google-chrome`. A box row names that cache (VS_AGENT_BROWSER_BROWSERS), so a program on the
 *  PATH was never reached there: the probe row 1024's driver-launched Chromes ran with no names rule. So the cache a suite's home
 *  holds is THE HARNESS's: a folder of that home's own, one build folder per build of the named folder, its `chrome` the harness's
 *  Chrome program (chromeNamesProgramText) over that build's REAL binary BY ITS REAL PATH — the names rule first, the driver's argv
 *  after it whole; exec keeps the pid and the real path, so Chrome finds its own files and the product's build list
 *  (src/browser-builds.js, `chrome-<version>/chrome`, an executable file) reads the same versions. THE BOUNDS (r4974 (2)): the named
 *  folder is only READ (listed, resolved) — nothing is written into, renamed in or linked over it; the builds are made only in a home
 *  under a temp root (the re-home's own, or a left-alone suite's row scratch: r2203) — a real home is refused by name. A stamp
 *  (BROWSERS_STAMP: the form, the named folder's real path, the builds) tells «placed there already by a sibling of this run» from
 *  another folder, which is never covered. The folder stays with its home, as the link did (r2825 (3)). → null (no name) |
 *  { at, target, builds } | { at: null, why[, same] }. test-home-verdict judges it through the import; its RED control is the
 *  release's link (the driver's lookup then finds the build's real binary: no rule). */
export const DRIVER_CACHE = Object.freeze({ rel: ['.agent-browser', 'browsers'], prefix: 'chrome-', binaries: Object.freeze(['chrome', 'chrome-linux64/chrome']) });
export const BROWSERS_STAMP = '.vs-browsers.json', BROWSERS_FORM = 'vs-browsers-1';
const existsAt = (p) => { try { fs.statSync(p); return true; } catch { return false; } };
/** the driver's own pick in a cache folder (its rule, DRIVER_CACHE) → the binary's path | null — PURE over `list` / `exists` */
export function driverCachedChrome(dir, { list = (d) => { try { return fs.readdirSync(d); } catch { return []; } }, exists = existsAt } = {}) {
  for (const e of list(dir).filter((n) => n.startsWith(DRIVER_CACHE.prefix)).sort().reverse()) for (const bn of DRIVER_CACHE.binaries) { const f = path.join(dir, e, bn); if (exists(f)) return f; }
  return null;
}
/** A BUILD FROM OUTSIDE HAS NO SANDBOX OF ITS OWN HERE (主开发 r19306, box row 4568): this system lets a browser make its sandbox only where a rule of the
 *  system names the program's path, and that is Chrome's own folder. A build that lies elsewhere ends at its start («No usable sandbox!»), before a leg. So the
 *  one program over each build of a folder named from outside brings --no-sandbox, on every road a suite takes: its own spawn, a keeper's driver, a paired
 *  machine's, the google-chrome of a PATH. Where the folder named is a driver's own cache (its path ends so) it is started to the letter as before. PURE */
export const outsideSwitches = (named) => (String(named).endsWith(path.join(path.sep, ...DRIVER_CACHE.rel)) ? [] : ['--no-sandbox']);
function placeBrowsers(home, me) {
  const b = browsersDoor({ named: HANDED[DRIVER.browsersEnv], isDir: isDirAt });
  if (!b.named) return null;
  const none = (why) => { process.stderr.write(`[scratch] ${me}: ${why} — its installed-browser legs cannot run\n`); return Object.freeze({ at: null, why }); };
  if (!b.path) return none(b.why);
  let real = b.path; try { real = fs.realpathSync(b.path); } catch { }
  const roots = [...TMP_ROOTS, os.tmpdir()].map((t) => resolveFs(t) || t), homeAt = resolveFs(home) || path.resolve(home);
  if (!HV.tempRootOf(homeAt, roots)) return none(`${DRIVER.browsersEnv} names ${b.path}: ${home} is under no temp root — the harness's builds are placed only in a scratch home, never a real one`);
  // THE PLAN, read from the named folder (never written): each build whose binary the driver would take, by its real path
  let names = []; try { names = fs.readdirSync(real); } catch { }
  const builds = [];
  for (const e of names.filter((n) => n.startsWith(DRIVER_CACHE.prefix)).sort()) for (const bn of DRIVER_CACHE.binaries) {
    const f = path.join(real, e, bn); if (!existsAt(f)) continue;
    let rb = f; try { rb = fs.realpathSync(f); } catch { }
    builds.push({ name: e, real: rb }); break;
  }
  if (!builds.length) return none(`${DRIVER.browsersEnv} names ${b.path}: no build there holds a Chrome the driver would take (${DRIVER_CACHE.prefix}*/${DRIVER_CACHE.binaries.join(' or ')})`);
  const parent = path.join(home, ...DRIVER_CACHE.rel.slice(0, -1)), at = path.join(home, ...DRIVER_CACHE.rel);
  const stands = () => { try { fs.lstatSync(at); return true; } catch { return false; } };
  const thereAlready = () => {
    let st = null; try { st = JSON.parse(fs.readFileSync(path.join(at, BROWSERS_STAMP), 'utf8')); } catch { }
    const now = builds.map((x) => x.name);
    if (st && st.form === BROWSERS_FORM && st.named === real && JSON.stringify(st.builds) === JSON.stringify(now)) return Object.freeze({ at: null, why: 'the named builds are placed there already', same: true });
    if (st && st.form === BROWSERS_FORM && st.named === real) {   // 主开发 r5102: the harness's own placement of OTHER builds is said, never taken for the same
      process.stderr.write(`[scratch] ${me}: ${at} holds the harness's placement of other builds (${(st.builds || []).join(', ') || 'none'}; the named folder now: ${now.join(', ')}) — ${DRIVER.browsersEnv} left unplaced\n`);
      return Object.freeze({ at: null, why: `${at} holds other builds` });
    }
    process.stderr.write(`[scratch] ${me}: ${at} is there already — ${DRIVER.browsersEnv} left unplaced\n`);
    return Object.freeze({ at: null, why: `${at} is there already` });
  };
  if (stands()) return thereAlready();
  const rule = chromeNames();
  let tmp = null;
  try {
    fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
    tmp = fs.mkdtempSync(path.join(parent, '.browsers-'));
    for (const x of builds) { const d = path.join(tmp, x.name); fs.mkdirSync(d, { mode: 0o700 }); fs.writeFileSync(path.join(d, 'chrome'), chromeNamesProgramText(x.real, rule, outsideSwitches(real)), { mode: 0o700 }); }
    fs.writeFileSync(path.join(tmp, BROWSERS_STAMP), JSON.stringify({ form: BROWSERS_FORM, named: real, builds: builds.map((x) => x.name), pid: process.pid }));
    fs.renameSync(tmp, at); tmp = null;   // whole or not at all: a sibling never reads a half-made cache
  } catch (e) {
    if (tmp) { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } }
    if (e && ['EEXIST', 'ENOTEMPTY', 'ENOTDIR', 'EISDIR'].includes(e.code) && stands()) return thereAlready();   // placed by another between the look and the rename
    return none(`${DRIVER.browsersEnv} names ${b.path}: ${at} cannot take it (the harness's builds: ${(e && (e.code || e.message)) || 'refused'})`);
  }
  return Object.freeze({ at, target: real, builds: Object.freeze(builds.map((x) => x.name)) });
}
export const makeResolver = HL.makeResolver;
export const resolveFs = HL.resolveFs;
const isFile = HL.isFile;
/** THE SEAM (主开发 23:36Z, on three conditions): `VS_REHOME_NOT_TEMP=<a folder a suite made under a temp root>` — that
 *  folder is NOT a temp root for the verdict, so a stand-in home made in it is re-homed. It can only turn a re-home ON;
 *  a value outside every temp root is ignored; the line names it when used. Set by test-home-verdict (and a reader's
 *  probe) only — test-architecture §113 pins that nothing in the product or the wrappers sets or reads it. */
export const NOT_TEMP_ENV = 'VS_REHOME_NOT_TEMP';
const SEAM_AT = (() => {
  const v = process.env[NOT_TEMP_ENV]; if (!v || !v.startsWith('/')) return null;
  const r = resolveFs(v), roots = [...TMP_ROOTS, os.tmpdir()].map((t) => resolveFs(t) || t);
  if (!r || !HV.tempRootOf(r, roots)) return null;   // a value outside every temp root is IGNORED
  return { path: r, isRoot: roots.includes(r) };       // the seam set to a temp root ITSELF is refused at the re-home (d)
})();
const SEAM = SEAM_AT && !SEAM_AT.isRoot ? SEAM_AT.path : null;
/** THE SUITE'S OWN NODE (主开发 18:25Z A1, 23:36Z's five amendments): when the node this process runs RESOLVES under the
 *  handed home, every `spawn(process.execPath)`, `fork()`, daemon and `dirname(process.execPath)` PATH would bring that
 *  folder back — with the agent CLIs a per-account install keeps beside node. So the suite gets a node of its own, out of
 *  the home: `<cache>/vs-node-<key>/bin/node` (key = the file's identity), a LINK of the file where the system allows it,
 *  else a COPY; npm / npx beside it as links to the handed install's own. Made ASIDE and renamed into place; RUN ONCE where
 *  it stands (it must print this node's version), else the re-home REFUSES by name; reused only when OURS — judged by lstat,
 *  never through a link: a folder, our owner, mode 0700, its stamp agreeing with the file's own identity; anything else at
 *  the name is never adopted (this run makes its own, removed at exit). Each use touches the folder; the gate sweep reaps
 *  a `vs-node-*` folder a day after its last use (age alone). The cache is /var/tmp (disk: /tmp may be RAM, a copy is the
 *  node binary's size); with the seam set, beside the seam folder. */
export const NODE_CACHE_PREFIX = 'vs-node-';
/** The present FORM of a node folder, in its name: an older form of our own shape never blocks this one (主开发 02:28Z cure 4) —
 *  the sweep ages the old ones out by their shape. */
export const NODE_CACHE_FORM = 'v2';
export function nodeKeyOf(st) { return require('node:crypto').createHash('sha256').update(`${st.dev}:${st.ino}:${st.size}:${st.mtimeMs}`).digest('hex').slice(0, 16); }
/** The node folder at `dir`, if it is OURS for `key` — judged without following a link, and holding EXACTLY what was made
 *  (主开发 01:18Z a: a program installed into it later makes it not ours). → { file } | null */
export function oursNode(dir, key, { lstat = fs.lstatSync, read = (f) => fs.readFileSync(f, 'utf8'), readdir = (d) => fs.readdirSync(d), uid = process.getuid() } = {}) {
  try {
    const d = lstat(dir), b = lstat(path.join(dir, 'bin')), sf = lstat(path.join(dir, 'stamp.json')), f = lstat(path.join(dir, 'bin', 'node'));
    if (!d.isDirectory() || d.uid !== uid || (d.mode & 0o777) !== 0o700 || !b.isDirectory() || !sf.isFile() || !f.isFile()) return null;
    const st = JSON.parse(read(path.join(dir, 'stamp.json')));
    if (st.source !== key || !st.file || st.file.ino !== f.ino || st.file.size !== f.size || st.file.mtimeMs !== f.mtimeMs) return null;
    if (JSON.stringify([...readdir(dir)].sort()) !== '["bin","stamp.json"]' || JSON.stringify([...readdir(path.join(dir, 'bin'))].sort()) !== JSON.stringify([...(st.bin || [])].sort())) return null;
    return { file: path.join(dir, 'bin', 'node') };
  } catch { return null; }
}
/** Put the node file at `dst`: a COPY of `src`, with the clone flag (主开发 01:18Z must-fix 1: never a link — a link moves
 *  the person's own file's link count and changed-time; a copy changes nothing under the handed home). */
export function placeNodeFile(src, dst, { copy = (a, b) => { fs.copyFileSync(a, b, fs.constants.COPYFILE_FICLONE); fs.chmodSync(b, 0o755); } } = {}) {
  copy(src, dst);
}
const runOnce = (file) => spawnSync(file, ['-p', 'process.version'], { encoding: 'utf8', cwd: '/', env: { PATH: '/usr/bin:/bin' }, timeout: 20000 });
/** The suite's own node for `src` (resolved, under the handed home): → { file, made, dir, own? } or { refused: why }. */
export function ownNode(src, nodeInstall, opt = {}) {
  try { return makeOwnNode(src, nodeInstall, opt); } catch (e) { return { refused: `its node cache cannot be made (${(e && e.code) || e}${e && e.path ? ' at ' + e.path : ''})` }; }
}
function makeOwnNode(src, nodeInstall, { root = SEAM ? `${SEAM}.node-cache` : '/var/tmp', run = runOnce, place = placeNodeFile } = {}) {
  const st = fs.statSync(src), key = nodeKeyOf(st);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const final = path.join(root, `${NODE_CACHE_PREFIX}${NODE_CACHE_FORM}-${key}`);
  const touch = (d) => { const t = new Date(); try { fs.utimesSync(d, t, t); } catch { } };
  const have = oursNode(final, key);
  if (have) { touch(final); return { ...have, dir: final }; }
  const aside = fs.mkdtempSync(`${final}.tmp-`);
  try { return makeIn(aside); } catch (e) { try { fs.rmSync(aside, { recursive: true, force: true }); } catch { } throw e; }   // a make that throws removes what it made (cure 5)
  function makeIn(aside) {
  fs.chmodSync(aside, 0o700);
  fs.mkdirSync(path.join(aside, 'bin'), { mode: 0o700 });
  const file = path.join(aside, 'bin', 'node');
  place(src, file);
  const made = ['node'];
  for (const n of ['npm', 'npx']) { const b = path.join(nodeInstall, n); if (fs.existsSync(b)) try { fs.symlinkSync(b, path.join(aside, 'bin', n)); made.push(n); } catch { } }
  const ran = run(file);
  if (ran.status !== 0 || String(ran.stdout).trim() !== process.version) {
    fs.rmSync(aside, { recursive: true, force: true });
    return { refused: `it does not run out of the home (${ran.error ? ran.error.code : `exit ${ran.status}`}${ran.stderr ? ', ' + String(ran.stderr).trim().split('\n')[0].slice(0, 120) : ''})` };
  }
  const fst = fs.lstatSync(file);
  fs.writeFileSync(path.join(aside, 'stamp.json'), JSON.stringify({ source: key, file: { ino: fst.ino, size: fst.size, mtimeMs: fst.mtimeMs }, bin: made }) + '\n', { mode: 0o600 });
  try { fs.renameSync(aside, final); return { file: path.join(final, 'bin', 'node'), dir: final }; } catch { }
  const won = oursNode(final, key);   // another import won the race: used only after the SAME check
  if (won) { fs.rmSync(aside, { recursive: true, force: true }); touch(final); return { ...won, dir: final }; }
  process.on('exit', () => { try { fs.rmSync(aside, { recursive: true, force: true }); } catch { } });   // never adopted: this run's own
  return { file, dir: aside, own: true };
  }
}
/** null when this process was left alone; else { home, why, dropped, notCarried, linked, node, initPaths, seam }. */
export const REHOMED = (() => {
  if (!REHOMES) { if (OUTSIDE) stopOutside(); return null; }
  const resolve = makeResolver();
  const v = HV.suiteRehome({ home: HANDED.HOME, tmpRoots: TMP_ROOTS, varRoots: [os.tmpdir()], notTemp: SEAM ? [SEAM] : [], resolve });
  if (!v.rehome) return null;
  const me = path.basename(process.argv[1]);
  const refuse = (what) => { process.stderr.write(`[scratch] ${me}: handed a home outside every temp root, and ${what} — it REFUSES to run there: run it with a node outside the home (a system node), or through the lane's environment (a home under a temp root)\n`); process.exit(1); };
  if (SEAM_AT && SEAM_AT.isRoot) refuse(`the seam ${NOT_TEMP_ENV} names a temp root itself (${SEAM_AT.path}) — it may name only a folder a suite made under one`);
  const checkout = path.dirname(SCRIPTS_DIR);
  const src = resolve(HANDED.EXEC) || HANDED.EXEC;
  const nodeUnder = HV.judgePath(src, HV.homeKeys([HANDED.HOME], resolve), { resolve });
  let node = null;
  if (nodeUnder) {
    node = ownNode(src, path.dirname(src));
    if (node.refused) refuse(`the node it runs (${src.startsWith(HANDED.HOME + '/') ? '~' + src.slice(HANDED.HOME.length) : 'under that home'}) ${node.refused}`);
  }
  // the new home is MADE, never assumed (主开发 17:06Z item D): a fresh unique folder, 0700 — never a fixed name that may exist
  const home = endScratchAtExit(fs.mkdtempSync(path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}rehome-`)));
  fs.chmodSync(home, 0o700);
  stampScratchRun(home);   // as the scratch homes are (主开发 18:25Z item 6): a hub that inherits it is attributable to this run
  const { env, carried, notCarriedNames, notCarried, handedPath, binDir, own, ownPath } = HV.rehomeEnv(process.env, { oldHome: HANDED.HOME, newHome: home, platform: process.platform, resolve, checkout, handed: STARTED_ENV });
  env.npm_config_prefix = path.join(home, '.npm-global');   // npm's global folder dies with the run (主开发 01:18Z a) — never the node cache's own
  const dropped = notCarriedNames.map((x) => x.name);
  const runs = node ? node.file : src;
  const linked = linkTools(binDir, HV.binLinks({ execPath: runs, nodeInstall: path.dirname(src), handedPath, home: HANDED.HOME, exists: isFile, resolve, platform: process.platform }));
  // THE DRIVER'S DOOR (主开发 r2068 / r2095, above): the one program the run NAMES, linked as agent-browser into this home's own folder
  const drv = driverDoor({ named: HANDED[DRIVER.env], usable: isExecFile, isShim: isDriverShim });
  if (drv.path) { let real = drv.path; try { real = fs.realpathSync(drv.path); } catch { } linked.push(...linkTools(binDir, [{ name: DRIVER.name, target: real }])); }
  else if (drv.named) process.stderr.write(`[scratch] ${me}: ${drv.why} — its real-driver legs cannot run\n`);
  const browsers = placeBrowsers(home, me);   // the driver's installed browsers the run NAMES (r2777), in this home of its own
  for (const k of Object.keys(process.env)) if (!Object.prototype.hasOwnProperty.call(env, k)) delete process.env[k];
  Object.assign(process.env, env);
  let initPaths = null;
  if (node) {
    process.execPath = node.file; process.argv[0] = node.file;   // the suite's own answers to «where is node» (A1)
    const M = require('node:module');
    initPaths = typeof M._initPaths === 'function';   // the CJS global folders follow the new HOME and node
    if (initPaths) M._initPaths();
  }
  const n = dropped.length, groups = new Map();
  const KNOBS = (() => { try { return new Set(JSON.parse(fs.readFileSync(path.join(SCRIPTS_DIR, 'suite-env-knobs.json'), 'utf8')).knobs); } catch { return new Set(); } })();
  for (const x of notCarriedNames) { const t = HV.ENV_NOT.find((r) => r.name === x.name)?.tag || (KNOBS.has(x.name) ? "a suite's own knob — to carry it, name it under VS_" : x.why); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(x.name); }
  process.stderr.write(`[scratch] ${me}: handed a home outside every temp root — it runs on its own (${home}): HOME there; the environment is BUILT: ${carried.length} name${carried.length === 1 ? '' : 's'} carried`
    + `${n ? `, ${n} not carried — ${[...groups].map(([t, l]) => `${l.join(', ')} (${t})`).join('; ')} — one a suite needs: add it to src/home-verdict.js ENV_ROWS with its shape, or run through the lane's environment` : ''}; `
    + `${node ? `node: its own (${node.file}, a copy), out of the home${initPaths ? '' : ' — the module folders were NOT re-read (this node has no Module._initPaths)'}; ` : ''}`
    + `PATH is its own: ${binDir} (${linked.join(', ') || 'nothing linked'}) + the system's directories`
    + `${notCarried.length ? ` — not carried: ${notCarried.join(', ')}` : ''}; a tool missing there: install it in a system directory, or add a named row to src/home-verdict.js TOOL_ROWS (a real agent CLI: scripts/scratch.mjs REAL_CLI_ALLOW)`
    + `${SEAM ? `; the seam ${NOT_TEMP_ENV} made ${SEAM} not a temp root` : ''}`
    + `${own.length || ownPath.length ? `; LOADED AFTER ITS OWN CODE RAN — what it set itself is kept as it is: ${[...own, ...(ownPath.length ? [`${ownPath.length} PATH entr${ownPath.length === 1 ? 'y' : 'ies'} of its own (in front)`] : [])].join(', ')}` : ''}`
    + `${STARTED_ENV ? '' : '; the environment it was started with is not readable here (no /proc): every name was judged'}\n`);
  return Object.freeze({ home, why: v.why, dropped: Object.freeze(dropped), notCarried: Object.freeze(notCarried), linked: Object.freeze(linked), node: node ? Object.freeze({ file: node.file }) : null, initPaths, seam: SEAM, carried: Object.freeze(carried), notCarriedNames: Object.freeze(notCarriedNames), compared: HANDED.HOME, own: Object.freeze(own), ownPath: Object.freeze(ownPath), browsers });
})();
/** THE HOME THAT A SHARED SCENE (scripts/lib) LAYS ITS FILES UNDER, asked for at its load and before it loads anything of the tree. A suite and a debug script have a home of their own by here; a main file of any other name has not, and a
 *  measuring script that loaded such a scene had its folders made in the person's home (01-01, seen and taken away). Such a home is refused by name and nothing is made, read or started; a scene makes its folders when a conversation is laid, never at its load. scripts/test-home-verdict.mjs ⑨ holds every file of scripts/lib to it */
export function sceneHome() {
  const home = os.homedir(), v = HV.suiteRehome({ home, tmpRoots: TMP_ROOTS, varRoots: [os.tmpdir()], notTemp: SEAM ? [SEAM] : [], resolve: makeResolver() });
  if (v.rehome) throw new Error(`sceneHome(): ${path.basename(process.argv[1] || 'this process')} runs on a home under no temp root, and a scene of scripts/lib lays its files under the home: nothing was made. Name the script test-*.mjs or dbg-*.mjs (it gets a home of its own), or start it with HOME set to a folder you made under ${TMP_ROOTS.join(' or ')}`);
  return home;
}
/** THE DRIVER'S DOOR, LEFT ALONE (主开发 r2775, the box's real-driver rows read NO READING): a process the re-home LEAVES ALONE (its
 *  handed home is already under a temp root — every box row's own scratch home, r2203; a file the re-home judges only: a test-* /
 *  dbg-* file, or a main file of this checkout's scripts folder that is no NOT_REHOMED row — never the tier runner) keeps the PATH it was handed, and a runner
 *  names the driver in the variable only (r2095). The door applies WHEREVER A RUNNER NAMES A USABLE DRIVER, re-homed or not: here
 *  the one program VS_AGENT_BROWSER_BIN names is linked as agent-browser into a folder of this run's own (under the scratch temp
 *  root, stamped, removed at exit) put FIRST on PATH, so the suite's fence (src/browser-facts.js binaryResolver over its own PATH)
 *  finds THAT program; named and unusable (gone, not executable, the shim) is none, said by name; with no name, none: nothing
 *  changes. null when re-homed (the re-home's own door above) or with no name; else { dir, linked, target } or { dir: null, why }. */
export const DRIVER_LEFT_ALONE = (() => {
  if (!HANDED[DRIVER.env] && !HANDED[DRIVER.browsersEnv]) return null;   // NEITHER NAME: nothing at all, not one file call (r2825 (1))
  if (!REHOMES || REHOMED) return null;   // only a file the re-home judges (REHOMES) and left alone — never the tier runner, never a person's home
  const v = HV.suiteRehome({ home: HANDED.HOME, tmpRoots: TMP_ROOTS, varRoots: [os.tmpdir()], notTemp: SEAM ? [SEAM] : [], resolve: makeResolver() });
  if (v.rehome || v.why !== 'temp-home') return null;   // its home is a throwaway (a box row's own scratch, a lane's): the door's case
  const me = path.basename(process.argv[1] || '');
  const drv = driverDoor({ named: HANDED[DRIVER.env], usable: isExecFile, isShim: isDriverShim });
  let driver = null;
  if (drv.named && !drv.path) { process.stderr.write(`[scratch] ${me}: ${drv.why} — its real-driver legs cannot run\n`); driver = { dir: null, why: drv.why }; }
  else if (drv.path) {
    let real = drv.path; try { real = fs.realpathSync(drv.path); } catch { }
    try {
      const dir = endScratchAtExit(fs.mkdtempSync(path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}driver-`)));
      stampScratchRun(dir);   // this run's own, as the scratch homes are
      const linked = linkTools(dir, [{ name: DRIVER.name, target: real }]);
      process.env.PATH = dir + (process.env.PATH ? path.delimiter + process.env.PATH : '');
      driver = { dir, linked: Object.freeze(linked), target: real };
    } catch (e) {   // a temp root that cannot take its folder: none, said by the variable's name — never a stack trace (r2825 (2))
      const why = `${DRIVER.env} names ${drv.path}: no folder of this run's own could hold it (${(e && (e.code || e.message)) || 'refused'})`;
      process.stderr.write(`[scratch] ${me}: ${why} — its real-driver legs cannot run\n`); driver = { dir: null, why };
    }
  }
  const browsers = placeBrowsers(HANDED.HOME, me);   // the home is the runner's: the link stays with it (placeBrowsers)
  return driver || browsers ? Object.freeze({ ...(driver || { dir: null }), browsers }) : null;
})();
/** Is the process whose main file RESOLVES to `me` a row of `rows` — the row's FILE in this checkout's scripts folder,
 *  compared where both resolve (主开发 18:25Z item 2: a file with a row's name elsewhere, or a link named after one, is not
 *  the row)? The model is ACCIDENT, not adversary: a suite that rewrites its own argument list is deliberate evasion,
 *  which no accessor stops. Pure over `resolve`. */
export function isRowCaller(me, rows, { scriptsDir = SCRIPTS_DIR, resolve = (f) => { try { return fs.realpathSync(f); } catch { return null; } } } = {}) {
  return !!me && rows.some((r) => resolve(path.join(scriptsDir, r.suite)) === me);
}
/** THE WATCHERS (主开发 17:06Z item C): a suite whose law is «the person's home is untouched» READS the handed home on
 *  purpose — through this ONE accessor, which answers only a process whose main file resolves to a row's file in this
 *  checkout, and throws for every other. A row may READ, never write. test-architecture §113 holds every caller to a row;
 *  each watcher is RED (never a skip) when the accessor fails. */
export const HOME_WATCHERS = Object.freeze([
  Object.freeze({ suite: 'test-fixture-isolation.mjs', why: "READS the real transcript folder (~/.claude/projects) — the standing sweep for fixture litter the gate runs last on purpose" }),
  Object.freeze({ suite: 'test-claude-retention.mjs', why: "READS the person's ~/.claude tree to hash it — «the owner's home is untouched» by the retention sweep" }),
]);
export function handedHome() {
  if (!isRowCaller(ME, HOME_WATCHERS)) throw new Error(`handedHome(): ${path.basename(process.argv[1] || '')} is not a row of HOME_WATCHERS (scripts/scratch.mjs) as a file of this checkout — only a watcher reads the handed home`);
  return HANDED.HOME;
}
/** THE REAL-CLI ALLOW LIST (主开发's rulings, 2026-11-14): a script that runs a REAL agent CLI found on the HANDED env (the
 *  one it was started with, before the re-home) is a row here with its reason. A SUITE row is FENCED — a home of its own,
 *  no person's sign-in, no turn beyond the one the hosted run is sanctioned for — and the CLI is its point; a BY-HAND row
 *  is never a gate. handedCliCandidates() answers only a process whose main file resolves to a row's file in this checkout; test-architecture §113 holds every caller to one. */
export const REAL_CLI_ALLOW = Object.freeze([
  Object.freeze({ suite: 'test-claude-steer-chrome.mjs', kind: 'suite', why: "§A, the fenced leg: the real claude behind the real wrapper, under the leg's own scratch HOME, talking only to a loopback mock of POST /v1/messages — nothing billed, no sign-in read" }),
  // row 7 (主开发 r1083 cure 2): the SAME fenced shape — §A runs the real claude behind the real wrapper against a loopback mock
  Object.freeze({ suite: 'test-claude-wrapper-queue.mjs', kind: 'suite', why: "§A, the fenced leg: the real claude behind the real wrapper, under the leg's own scratch HOME, talking only to a loopback mock of the messages API — nothing billed, no sign-in read" }),
  // B-1bdf unit 1 (lane bl-windows, 主开发 r6856 ruling 2): the vendor's PreToolUse deny contract, measured in the same fence — ONE row the coordinator orders
  Object.freeze({ suite: 'test-sign-in-notice-cli.mjs', kind: 'suite', why: "§A, the fenced leg: the real claude under the leg's own scratch HOME with our PreToolUse hook registered by the product's own applier, talking only to a loopback mock of POST /v1/messages and a loopback stand-in hub — a made-up key, nothing billed; it measures that the hook's deny holds the Read of an SSH key (the sign-in notice's card claims nothing until it is green); §C (主开发 r9749) the real codex in the same fence — a scratch HOME and CODEX_HOME, a loopback mock of POST /v1/responses, every other request sent to a refusing proxy of the suite's own, our hook untrusted / with the trust bypass / absent, per road (exec, app-server)" }),
  // B-437e unit 2 (主开发 r15039, lane card-door-in-chat): «Rewind to here» run once on the real program — ONE row the coordinator orders
  Object.freeze({ suite: 'test-claude-rewind-cli.mjs', kind: 'suite', why: "the fenced legs: the real claude behind the real wrapper, under a scratch HOME of each leg's own, its whole environment written by scripts/lib/claude-rewind-legs.mjs, its base address a loopback mock of POST /v1/messages and its proxy for every other address one of the suite's own that refuses — a made-up key, nothing started where a machine-wide place the program reads is there; it takes three turns back, presses while one runs, and puts one edited scratch file back" }),
  // B-2063 unit 1 (lane bl-ci, 主开发 r15107: the owner allowed the offline run, 2026-12-22): the Antigravity CLI against its measured record — by word, ONE row the coordinator orders
  Object.freeze({ suite: 'test-agy-cli-probe.mjs', kind: 'suite', why: "the installed agy OFFLINE — every start inside bwrap --unshare-net with a scratch HOME, no session bus, empty /tmp and /run/user: --version, --help, the refusal of an unsigned start, the shipped wrapper and the /usage capture on it; nothing signed in, no turn can leave the box — the CLI is its point" }),
  // row 2 (主开发 2026-11-14 12:20Z): KEPT on three conditions — its reason below; no tier, suite or other script names or
  // imports it (test-architecture §113); nobody in a lane runs it (it reads pool members' sign-ins — the owner's word per run)
  Object.freeze({ suite: 'dbg-oat-pool-live.mjs', kind: 'by-hand', why: "by hand only, on the owner's word for that run; never a gate — the LIVE pool test (real subscriptions, the owner's quota): its throwaway hub runs on a temp home and is handed the real claude as CLAUDE_CMD; the sign-in goes by value (CLAUDE_CODE_OAUTH_TOKEN) and by the creds it copies from data/subs" }),
  // rows 3–5 (主开发 17:08Z): the three suites that look for the real CLI — each judged by what it DOES with it
  Object.freeze({ suite: 'test-chat-e2e.mjs', kind: 'suite', why: "a WHOLE TURN — the ONE haiku turn through the product's own chat pipe (the fast tier's EXCEPTION row): on a scratch home of its own, signed in by the CI token alone (VIBESPACE_CI_OAT, by value), the turn the hosted run is sanctioned for — the real CLI is its point" }),
  Object.freeze({ suite: 'test-init-frame.mjs', kind: 'suite', why: "READS the installed CLI's bytes (its init-frame schema) — never spawned for a turn, no sign-in: it tells us when the CLI's frames change — the CLI is its point" }),
  // row 8 (主开发 r2084): the record oracle READS the pinned claude's bytes — FENCED to the hosted runner, by the runner's own mark
  Object.freeze({ suite: 'test-record-shape.mjs', kind: 'suite', why: "READS the installed claude's bytes (strings over the binary) for the record oracle — never spawned, no sign-in; FENCED to the hosted runner, known by its own mark (GITHUB_ACTIONS=true), where the workflow's pin step installed it: on a person's machine, and under VS_NO_REAL_CLI=1, it reads NO real install (a named skip); a file named by a person's own hand is read only where the suite is not re-homed" }),
  // row 6 (the re-land, 2026-11-21): the train's codex protocol drift gate reads the installed version
  Object.freeze({ suite: 'test-codex-protocol-drift.mjs', kind: 'suite', why: "READS the installed codex's version off its package.json — the codex VibeSpace would run, by the handed env — to pick the measured protocol table; a native install with no package.json above it is asked its --version once (no sign-in, a scratch HOME): the CLI is its point" }),
  Object.freeze({ suite: 'test-stdout-registry.mjs', kind: 'suite', why: "greps the installed CLI's bytes and asks `--version` — no turn (its one real turn lives in scripts/probe-claude-stdout.mjs), no sign-in: the stdout consumers against the CLI's own strings — the CLI is its point" }),
]);
/** The REAL `cli` a row may run: the first of handedCliCandidates that resolves to a file, resolved — or null. A row only. */
export function handedCli(cli) {
  return handedCliCandidates(cli).map((c) => { try { return fs.realpathSync(c); } catch { return null; } }).find((c) => isFile(c)) || null;
}
/** Where a REAL `cli` may be, by the handed env: $VS_<CLI>_BIN, each handed PATH dir, the handed ~/.local/bin. */
export function handedCliCandidates(cli) {
  if (!isRowCaller(ME, REAL_CLI_ALLOW)) throw new Error(`handedCliCandidates(): ${path.basename(process.argv[1] || '')} is not a row of REAL_CLI_ALLOW (scripts/scratch.mjs) as a file of this checkout`);
  return cliCandidatesOf(cli, HANDED);
}
/** Where the RUN NAMES its real `cli` (主开发 r1139): the HANDED `VS_<CLI>_BIN` — the workflow sets it where it installs the
 *  program — or null. Never a PATH candidate (a candidate is where a program MAY be). A row only. */
export function handedCliNamed(cli) {
  if (!isRowCaller(ME, REAL_CLI_ALLOW)) throw new Error(`handedCliNamed(): ${path.basename(process.argv[1] || '')} is not a row of REAL_CLI_ALLOW (scripts/scratch.mjs) as a file of this checkout`);
  return HANDED[`VS_${String(cli).toUpperCase().replace(/-/g, '_')}_BIN`] || null;   // the key as HANDED spells it
}
/** PURE — WHICH binary a fenced leg runs (主开发 r1156): the NAMED path ITSELF when the run names one (another usable candidate
 *  never stands in for it: named and unusable is «named and not found»), else the first usable candidate; none under the
 *  switch. `usable(p)` → the resolved usable file, or null. */
export function fencedProgram({ off = false, named = null, candidates = [], usable = () => null } = {}) {
  if (off) return null;
  if (named) return usable(named) || null;
  for (const c of candidates || []) { const r = usable(c); if (r) return r; }
  return null;
}
/** PURE — a FENCED real-program leg's verdict (主开发 r1083 / r1139), ONE for every fenced suite: the lanes' switch (VS_NO_REAL_CLI)
 *  ⇒ a counted skip; a usable program ⇒ run; the run NAMES its program (the handed variable) and it is not there ⇒ RED; not
 *  named and not found ⇒ a counted skip said by name. Never a pass for a leg that did not run. */
export function fencedVerdict({ off = false, named = null, found = null } = {}) {
  if (off) return { act: 'skip', why: 'VS_NO_REAL_CLI=1 — the real program is not run here' };
  if (found) return { act: 'run', why: '' };
  if (named) return { act: 'red', why: `the run NAMES its program (${named}) and no usable binary is there` };
  return { act: 'skip', why: 'the run names no program (no handed VS_<CLI>_BIN) and none is found by the handed env' };
}
/** PURE: where a REAL `cli` may be, by a handed env `{ HOME, PATH, VS_<CLI>_BIN }`. */
export function cliCandidatesOf(cli, handed) {
  return [handed[`VS_${String(cli).toUpperCase()}_BIN`], ...String(handed.PATH || '').split(':').filter(Boolean).map((d) => path.join(d, cli)), path.join(handed.HOME || '/nonexistent', '.local/bin', cli)].filter(Boolean);
}

/** lane app-page-csp (design q-043 D6, §5 P0-d): EVERY CHROME SUITE ENDS WITH ZERO CSP REPORTS — the ONE teardown check.
 *  A SUITE's hubs inherit `VIBESPACE_CSP_REPORTS_FILE` (set here at import; server.js hands it to src/server/csp-reports.js):
 *  every report the app page's report-only policy (src/app-csp.js) posts to a scratch hub lands in THIS process's one
 *  file, whatever the suite's tree, data dir or cleanup order. At exit — before the scratch roots are removed — that file
 *  and every `<root>/data/csp-reports.jsonl` / `<root>/<dir>/data/csp-reports.jsonl` under a root still standing (a hub
 *  spawned without the inherited env) are read: a line ⇒ the reports are printed and the suite FAILS (exit 1). That is
 *  how the policy is proven complete before a later lane enforces it. A suite that posts reports ON PURPOSE
 *  (test-csp-report) hands its sink an explicit file of its own. */
export const CSP_REPORTS_ENV = 'VIBESPACE_CSP_REPORTS_FILE';
// B-d8e3: the same pid-keyed name, so the same rule — a folder this process did not make (a killed run's, its report lines in it)
// is left to the sweep and this run takes a fresh one beside it (never another run's reports, never its folder removed here)
export const CSP_REPORTS_FILE = IS_SUITE ? path.join((() => { const d = path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}csp-reports-${process.pid}`); return fs.existsSync(d) ? leftoverAside(d) : d; })(), 'csp-reports.jsonl') : null;
/** THE ONE EXCEPTION LIST (主开发's ruling, 2026-10-20): a report a suite may end with, pinned by suite + directive + what
 *  was blocked + where. Every other report in any suite FAILS it. Never 'unsafe-inline' on the app page instead.
 *  EMPTY since lane design-frame-host (B-8679): its two rows — test-design-window's artboard / print / print-all srcdoc
 *  frames and test-channels-aggregate-ui's mail frame, both inheriting the app page's policy — went when those frames
 *  moved to the hub's frame host (src/server/frame-host.js: their own policy, a real header). A suite's OWN probe frame
 *  (a srcdoc it makes to read or forge a document) takes its reports with `takeCspReports`. */
export const CSP_EXCEPTIONS = Object.freeze([]);
/** The exception row a report line is excused by, or null. `suite` = the suite file's basename. */
export function cspExcused(line, suite = path.basename(process.argv[1] || '')) {
  let r; try { r = typeof line === 'string' ? JSON.parse(line) : line; } catch { return null; }
  return CSP_EXCEPTIONS.find((x) => x.suite === suite && r && (!x.directive || x.directive.test(String(r.directive))) && (x.blocked == null || r.blocked === x.blocked) && (x.source == null || r.source === x.source) && r.document === x.document) || null;
}
/** A NEGATIVE CONTROL THAT PARSES HOSTILE MARKUP RUNS HERE (lane chrome-156-drift): `expression` is evaluated in a FRESH
 *  about:blank tab of the suite's own Chrome — a page with no content-security policy — over that tab's own socket, and the
 *  tab is closed; resolves the value (returnByValue). Since Chrome 156 an inline handler is reported when its attribute is
 *  SET — in an inert document (createHTMLDocument / DOMParser / <template>) too, as the page that ran the code, at the
 *  position of the statement (measured on 156.0.8078.47; 155 reported only a handler that compiled). On the app page such a
 *  control IS a CSP report: the runner's «script-src-attr inline, line 1 column 101, source ""» was three suites' own
 *  control — `d.innerHTML =` at column 101 of the evaluated line. The same browser parses the same markup here; nothing
 *  reports and no handler runs. Bounded: a tab that never answers rejects after `ms`. */
export async function evalInBlankTab(cdpPort, expression, { ms = 15000 } = {}) {
  const t = await (await fetch(`http://127.0.0.1:${cdpPort}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  try {
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('the blank tab\'s socket did not open')); });
    const r = await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error(`the blank tab gave no answer in ${ms} ms`)), ms);
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) { clearTimeout(timer); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
    });
    if (r.exceptionDetails) throw new Error('the blank tab threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  } finally {
    try { ws.close(); } catch { }
    try { await fetch(`http://127.0.0.1:${cdpPort}/json/close/${t.id}`); } catch { }
  }
}

/** WHAT THE DOOR SAW, SAID (lane bl-tests-e — the 2.369.413 hosted run: test-exit-access-ui's «a real click on 显示输出» logged
 *  «covered at press time by DIV.» and «measured again at (0, 0)» — an empty class named nothing, and a ZERO box was called a cover).
 *  The page half's helpers, one text every page source of the door carries. `desc` names an element by its tag, id, classes (three)
 *  and its box [left,top width×height]; one with no id and no class names its nearest ancestor that has one. `hider` = the NEAREST
 *  ancestor-or-self that hides it: display: none, content-visibility: hidden, or where a visibility other than visible STARTS.
 *  `winSay` = a product window's facts: its id, type, title, the conversation it shows, on show or every reason it is not (the
 *  window manager's own flags — minimized, another desktop, the Stage, a hidden tab — then the DOM: a hider, no box, a hidden page).
 *  `lostSay` = a target that is not under its point: gone (it left the document), NOT LAID OUT (a zero box) or hidden, each with its
 *  hider and its window. Read only: nothing here writes the page. */
const NAME_SRC = String.raw`const cls = (n) => String(typeof n.className === 'string' ? n.className : (typeof n.getAttribute === 'function' && n.getAttribute('class')) || '').trim(); const nm = (n) => String(n.tagName || '?').toLowerCase() + (n.id ? '#' + n.id : '') + (cls(n) ? '.' + cls(n).split(/\s+/).slice(0, 3).join('.') : ''); const named = (n) => { let s = nm(n); if (!n.id && !cls(n)) { let a = n.parentElement; while (a && !a.id && !cls(a)) a = a.parentElement; s += a ? ' (no id, no class — inside ' + nm(a) + ')' : ' (no id, no class)'; } return s; };`;
// the press instant's listeners (ARM_REAL) name what they saw WITHOUT a box: reading a box there would flush layout before the product's handlers
const NAME_ONLY_SRC = NAME_SRC + String.raw` const desc = (n) => (n && n.tagName ? named(n) : null);`;
const DESC_SRC = NAME_SRC + String.raw` const box = (n) => { const q = n.getBoundingClientRect(); return '[' + Math.round(q.left) + ',' + Math.round(q.top) + ' ' + Math.round(q.width) + '×' + Math.round(q.height) + ']'; }; const desc = (n) => { if (!n || !n.tagName) return null; const s = named(n), i = s.indexOf(' ('); return i < 0 ? s + ' ' + box(n) : s.slice(0, i) + ' ' + box(n) + s.slice(i); };`;
// hider: the nearest ancestor-or-self that hides `e` — a visibility only when e itself is not visible (a visible descendant is drawn), and
// only where it STARTS; content-visibility: hidden only on an ancestor (e's own box is drawn); a CLOSED <details> hides all but its summary
const SAY_SRC = DESC_SRC + String.raw` const hider = (e) => { const own = getComputedStyle(e).visibility !== 'visible'; for (let n = e, prev = null; n && n.nodeType === 1; prev = n, n = n.parentElement) { const cs = getComputedStyle(n), why = []; if (cs.display === 'none') why.push('display: none'); if (n !== e && cs.contentVisibility === 'hidden') why.push('content-visibility: hidden'); if (own && cs.visibility !== 'visible' && !(n.parentElement && n.parentElement.nodeType === 1 && getComputedStyle(n.parentElement).visibility !== 'visible')) why.push('visibility: ' + cs.visibility); if (prev && String(n.tagName).toUpperCase() === 'DETAILS' && !n.open && !(String(prev.tagName).toUpperCase() === 'SUMMARY' && (typeof n.querySelector !== 'function' || n.querySelector(':scope > summary') === prev))) why.push('a closed details: only its summary is drawn'); if (why.length) return desc(n) + ' (' + why.join(', ') + ')'; } return null; };
 const frameOf = (w) => { const A = typeof app !== 'undefined' ? app : null; const ch = w && w._tabChain; const host = ch && Array.isArray(ch.tabs) && A && A.wm && A.wm.windows ? A.wm.windows.get(ch.tabs[0]) : null; return host || w; };
 const winSay = (w, el) => { const top = w ? frameOf(w) : null; const frame = (top && top.element) || el || null; const node = (w && w.content) || el || frame; const why = []; if (top) { if (top.isMinimized) why.push('minimized' + (top !== w ? ' (its tab group)' : '')); if (top._hiddenByDesktop) why.push('on another desktop'); if (top._hiddenByStage) why.push('behind the Stage'); } if (w && w.content && w.content.classList && w.content.classList.contains('tab-hidden')) why.push('a hidden tab'); if (node) { const h = hider(node); if (h) why.push('hidden by ' + h); const q = node.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0)) why.push('not laid out'); } if (document.visibilityState !== 'visible') why.push('the page is ' + document.visibilityState); const A = typeof app !== 'undefined' ? app : null; const s = w && A && A.sessions && typeof A.sessions.get === 'function' ? A.sessions.get(w.id) : null; return { id: w ? w.id : (el && el.id) || null, type: w ? w.type : null, title: w ? w.title : null, conv: (s && s.sessionId) || null, ...(top && top !== w ? { tabOf: top.id } : {}), onShow: !why.length, why, box: node ? box(node) : null, active: !!(frame && frame.classList && frame.classList.contains('window-active')) }; };
 const winOf = (e) => { const A = typeof app !== 'undefined' ? app : null; const pick = (part) => { let best = null, depth = -1; for (const v of A.wm.windows.values()) { const n0 = v[part]; if (!n0 || typeof n0.contains !== 'function' || !n0.contains(e)) continue; let d = 0; for (let n = n0; n; n = n.parentElement) d++; if (d > depth) { depth = d; best = v; } } return best; }; const best = A && A.wm && A.wm.windows ? (pick('content') || pick('element')) : null; if (best) return winSay(best); const el = typeof e.closest === 'function' ? e.closest('.window') : null; return el ? winSay(null, el) : null; };
 const lostSay = (e) => { if (!e) return { gone: 'no target' }; if (!e.isConnected) return { gone: 'it left the document' }; let out; try { const q = e.getBoundingClientRect(); out = { laid: q.width > 0 && q.height > 0, size: Math.round(q.width) + '×' + Math.round(q.height) }; } catch (x) { return { sayErr: String((x && x.message) || x) }; } try { out.hiddenBy = hider(e); out.win = winOf(e); } catch (x) { out.sayErr = String((x && x.message) || x); } return out; };`;
/** PURE: the Node half of the words — a miss the page half described (lostSay's fields + `hit`, what stood under the point) → one
 *  sentence. A zero box is NOT LAID OUT and names what hides it and the window it sits in, on show or why not — never «covered». */
export function lostWords(m) {
  if (!m) return 'nothing measured (no such element on the page)';
  if (m.gone) return m.gone === 'no target' ? 'no target' : `it left the page (${m.gone})`;
  const w = m.win;
  if (m.sayErr && m.laid !== false) return `the page could not say why (${m.sayErr}); under its point: ${m.hit || 'nothing'}`;
  const where = w ? `in window ${w.id || '(no id)'} (${[w.type, w.title ? `«${clipWords(w.title, SCENE_BOUNDS.title)}»` : null, w.conv ? `conversation ${w.conv}` : null, w.tabOf ? `a tab of ${w.tabOf}` : null].filter(Boolean).join(', ') || 'no window record'}${w.box ? ' ' + w.box : ''}), on show: ${w.onShow ? 'yes' : `no — ${(w.why || []).join(', ')}`}` : 'in no window';
  if (m.laid === false) return `NOT LAID OUT (${m.size}) — ${m.hiddenBy ? `hidden by ${m.hiddenBy}` : m.sayErr ? `the page could not say what hides it (${m.sayErr})` : 'no ancestor hides it (an empty box)'} — ${where}`;
  if (m.hiddenBy) return `HIDDEN by ${m.hiddenBy} — ${where}; under its point: ${m.hit || 'nothing'}`;
  return `covered by ${m.hit || 'nothing'} — ${where}`;
}

/** THE PAGE AS IT STANDS (lane bl-tests-e, the .413 facts unit — a red press is placed from what the page held, never guessed): the
 *  page half, PURE (a string), read only → { page, size, desktop, windows: [winSay + name + over], open, error? }. Every product
 *  window: the conversation it shows (`names` = { sessionId: a suite's own name }), on show or every reason not, and — when on show —
 *  what stands OVER the middle of its part on the page (each named as the highest ancestor that does not hold the window — a popup
 *  inside #main-wrapper is the popup; a window in a tab group is judged by its group's frame, as the product's own hider is). `open` = what is open over the page: the For-you
 *  popup, a dialog's overlay, a popover, a menu, a toast — laid out and not hidden. */
export function pageSceneSource({ names = {} } = {}) {
  return `(() => { try { ${SAY_SRC} const NAMES = ${JSON.stringify(names)}; const A = typeof app !== 'undefined' ? app : null;
    const out = { page: document.visibilityState + (typeof document.hasFocus === 'function' ? (document.hasFocus() ? ', focused' : ', not focused') : ''), size: innerWidth + '×' + innerHeight, desktop: null, windows: [], open: [] };
    try { out.desktop = A && A.desktopManager ? (A.desktopManager.activeDesktopId || null) : null; } catch { }
    const top = (n, frame) => { let k = n; while (k.parentElement && k.parentElement !== document.body && !k.parentElement.contains(frame)) k = k.parentElement; return k; };   // the highest ancestor that does not hold the window (a popup inside #main-wrapper is the popup, never #main-wrapper)
    for (const w of (A && A.wm && A.wm.windows ? [...A.wm.windows.values()] : [])) {
      const s = winSay(w); if (s.conv && Object.prototype.hasOwnProperty.call(NAMES, s.conv)) s.name = NAMES[s.conv]; s.over = [];
      const frame = (frameOf(w) || w).element || w.element;
      if (s.onShow && frame && typeof document.elementsFromPoint === 'function') { const c = (w.content || frame).getBoundingClientRect(); const l = Math.max(c.left, 0), r = Math.min(c.left + c.width, innerWidth), t = Math.max(c.top, 0), b = Math.min(c.top + c.height, innerHeight); if (!(r > l && b > t)) s.over.push('(its middle is off the page)'); else { const seen = new Set(); for (const n of document.elementsFromPoint((l + r) / 2, (t + b) / 2)) { if (frame.contains(n)) break; const k = top(n, frame); if (!seen.has(k)) { seen.add(k); if (s.over.length < 12) s.over.push(desc(k)); } } s.overCount = seen.size; } }
      out.windows.push(s);
    }
    for (const n of document.querySelectorAll('#user-todos-popup, .dialog-overlay, [data-popover], .context-menu, .taskbar-context-menu, #global-toasts > .global-toast')) { const q = n.getBoundingClientRect(); if (q.width > 0 && q.height > 0 && !hider(n)) { out.openCount = (out.openCount || 0) + 1; if (out.open.length < 40) out.open.push(desc(n)); } }
    return out; } catch (x) { return { error: String((x && x.message) || x) }; } })()`;
}
/** PURE: a string cut to `n` characters, the cut said («…») — every page-made word a log prints goes through it */
export const clipWords = (s, n = 80) => { const t = String(s == null ? '' : s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
export const SCENE_BOUNDS = Object.freeze({ title: 80, item: 160, windows: 12, open: 6, over: 4 });
/** PURE: a scene (pageSceneSource's answer) → lines a log reads, BOUNDED (SCENE_BOUNDS: a title, each named element, the windows, the
 *  open list — a cut list says how many more). */
export function sceneWords(sc) {
  const B = SCENE_BOUNDS, more = (list, n, total = list.length) => (total > n ? [...list.slice(0, n), `${total - n} more`] : list.slice(0, n));
  if (!sc) return ['(no scene was read)'];
  if (sc.error) return [`(the page could not be read: ${clipWords(sc.error, B.item)})`];
  const wins = Array.isArray(sc.windows) ? sc.windows : [];
  const lines = [`page: ${clipWords(sc.page, B.item)} · ${clipWords(sc.size, 20)}${sc.desktop ? ` · desktop ${clipWords(sc.desktop, B.title)}` : ''} · ${wins.length} window(s)`];
  for (const w of wins.slice(0, B.windows)) {
    const what = [clipWords(w.type, 20), w.title ? `«${clipWords(w.title, B.title)}»` : null, w.conv ? `conversation ${clipWords(w.conv, B.title)}${w.name ? ` (${clipWords(w.name, B.title)})` : ''}` : null, w.tabOf ? `(a tab of ${clipWords(w.tabOf, B.title)})` : null].filter(Boolean).join(' ');
    const over = Array.isArray(w.over) ? w.over : [];
    lines.push(`window ${clipWords(w.id, B.title)} ${what} — ${w.onShow ? `ON SHOW ${clipWords(w.box, 40)}${w.active ? ', active' : ''}${over.length ? ` · over its middle: ${more(over.map((x) => clipWords(x, B.item)), B.over, Number.isFinite(w.overCount) ? w.overCount : over.length).join(' · ')}` : ' · nothing over its middle'}` : `NOT on show: ${(w.why || []).slice(0, 8).map((x) => clipWords(x, B.item)).join(', ')}`}`);
  }
  if (wins.length > B.windows) lines.push(`${wins.length - B.windows} more window(s)`);
  const open = Array.isArray(sc.open) ? sc.open : [];
  const openN = Number.isFinite(sc.openCount) ? sc.openCount : open.length;
  lines.push(openN ? `open over the page: ${more(open.map((x) => clipWords(x, B.item)), B.open, openN).join(' · ')}` : 'open over the page: nothing');
  return lines;
}

/** THE MEASURE, PURE (B-4f03, lane bl-tests-e — the three last copies' needs, folded into the one door): realClicker's page half
 *  as a string. `sel` = a selector, or an EXPRESSION (a string that starts with «(», evaluated in the page — pairing-ui-harness's
 *  text matches). `scroll` = 'center' (the default) | 'nearest' (the least move: a row in a list) | 'if-needed' (centred ONLY when
 *  the target is not wholly in view — a press that scrolls its own target moves it under the pointer: test-wake-approve-card-
 *  chrome measured a second centre scroll move a centred Approve by 40 px and the press arm rightly refused it). `aimLeft` = aim
 *  that many px in from the target's left edge, the centre when it is narrower than twice that (a row's centre may hold its own buttons). The
 *  element is kept as window.__vsRealClickEl for the still look, the under-the-pointer ask and the landing arm. */
export function realClickMeasureSource(sel, { scroll = 'center', aimLeft = null } = {}) {
  const s = String(sel);
  const target = s.startsWith('(') ? s : `document.querySelector(${JSON.stringify(s)})`;
  const SCROLL = {
    center: "e.scrollIntoView({ block: 'center' });",
    nearest: "e.scrollIntoView({ block: 'nearest' });",
    'if-needed': "{ const p = e.getBoundingClientRect(); if (p.top < 0 || p.bottom > innerHeight || p.left < 0 || p.right > innerWidth) e.scrollIntoView({ block: 'center' }); }",
  };
  if (!Object.hasOwn(SCROLL, scroll)) throw new Error(`realClick: scroll is center / nearest / if-needed (got ${JSON.stringify(scroll)})`);
  if (aimLeft != null && !(Number.isFinite(aimLeft) && aimLeft >= 0)) throw new Error(`realClick: aimLeft is a number of px ≥ 0 (got ${JSON.stringify(aimLeft)})`);
  const aim = aimLeft == null ? 'q.left + q.width / 2' : `q.left + Math.min(q.width / 2, ${aimLeft})`;
  return `(() => { ${SAY_SRC} const e = ${target}; if (!e) return null; ${SCROLL[scroll]} const q = e.getBoundingClientRect(); const x = ${aim}, y = q.top + q.height / 2; window.__vsRealClickEl = e; const hit = document.elementFromPoint(x, y); const hits = !!hit && (hit === e || e.contains(hit)); return { x, y, w: q.width, h: q.height, hit: desc(hit), hits, ...(hits ? {} : lostSay(e)) }; })()`;
}

/** THE PRESS ARM, ASKED OF THE PRODUCT (lane bl-tests-e — the 2.369.413 checkpoint's hosted red: test-exit-access-ui's Allow,
 *  pressed through this door ~80 ms after the door was called, counted for NOTHING — the product rightly ignored it — and the ask
 *  expired 60 s later in a cascade of fifteen legs). An approval the product ARMS (src/lib/press-arm.js: a press counts only once the
 *  control sat still ARM_MS since it appeared or moved) is pressed as a person's press: the door reads EVERY arm mark the product
 *  keeps on the target and its ancestors — `_armSince` (with `_armTop`: none, or a top that moved since the product last read it,
 *  is re-armed at the press — press-arm.js armAfterLayout), `_openedAt` (a card / dock opened under the pointer), an Outbox card's
 *  `data-armed-at` (the time it may decide, on the Date clock) — never a list of selectors, and waits for the LATEST of them by
 *  the page's own clock. The For-you WINDOW's pane arm is not readable from the page (its state getter carries no armAt) — a suite
 *  that presses an armed action there keeps its own wait. The page half, PURE (a string): → { marks: [{ mark, since, age |
 *  readyIn, moved }] }. */
export function armProbeSource() {
  return `(() => { const e = window.__vsRealClickEl; const marks = []; if (!e) return { marks }; const now = performance.now();
    for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
      if (typeof n._armSince === 'number') { const moved = !!n.isConnected && (typeof n._armTop !== 'number' || Math.abs(n.getBoundingClientRect().top - n._armTop) > 1); marks.push({ mark: '_armSince', self: n === e, since: n._armSince, age: now - n._armSince, moved }); }
      if (typeof n._openedAt === 'number') marks.push({ mark: '_openedAt', since: n._openedAt, age: now - n._openedAt, moved: false });
      if (n.dataset && n.dataset.armedAt && Number.isFinite(Number(n.dataset.armedAt))) { const at = Number(n.dataset.armedAt); marks.push({ mark: 'data-armed-at', since: at, readyIn: at - Date.now(), moved: false }); }
    }
    return { marks }; })()`;
}
/** PURE: one probe → the door's next step: 'press' (no mark, or every mark ARM_MS old / past its ready time), or { wait: ms } — the
 *  LATEST mark's rest, a whole arm when any moved since the product last read it (its next pass re-arms it, then it ages). */
export function armStep(probe, armMs) {
  const marks = (probe && Array.isArray(probe.marks)) ? probe.marks : [];
  if (!marks.length) return 'press';
  if (marks.some((m) => m.moved)) return { wait: armMs, moved: true };
  const rest = Math.max(...marks.map((m) => (Number.isFinite(m.readyIn) ? m.readyIn : Number.isFinite(m.age) ? armMs - m.age : armMs)));
  return rest <= 0 ? 'press' : { wait: Math.ceil(rest) };
}
let _armMs = null, _armErr = null;
/** the product's ARM_MS, read from its own module (never typed here) — once, at the first armed target; a failed read says why */
async function armMsOf() {
  if (_armMs == null) { try { _armMs = (await import(new URL('../src/lib/press-arm.js', import.meta.url).href)).ARM_MS; } catch (e) { _armMs = NaN; _armErr = e; } }
  if (!Number.isFinite(_armMs)) throw new Error('realClick: the product\'s press arm (src/lib/press-arm.js ARM_MS) could not be read', { cause: _armErr || undefined });
  return _armMs;
}

/** A REAL CLICK AS ONE ACT (int358 — test-channel-jump ② was red 4 runs of 7 on the 2.369.358 train): a suite's real click
 *  MEASURED its element, then pressed where it HAD been; rows that move while an agent's turn lands (the card grows, the
 *  chat's tail pin scrolls it) put a NEIGHBOUR under the pointer, and the product rightly opened the neighbour. This door
 *  measures (scrolled into view), moves the pointer there and asks AT PRESS TIME whether the element under the pointer
 *  (document.elementFromPoint) is the measured one or inside it; a target that moved is re-aimed ONCE and said in the log;
 *  still not under the pointer ⇒ no press (false; `realClick.lastMiss` says why). `realClick.reaimed` = the last re-aim.
 *  `evalJs(expr)` = the suite's Runtime.evaluate (returnByValue); `cdp(method, params)` = its socket; `beforePress` = a
 *  test hook between the measure and the press (a RED control's scripted late shift). B-4f03: `scroll` / `aimLeft` / an
 *  EXPRESSION target (realClickMeasureSource above); `uncover` = the suite's own hook, run ONCE a call when another element
 *  covers the target's point (its toasts), then the point is measured again. A HIDDEN page is brought to the front first. An ARMED
 *  target (armProbeSource above) is pressed only once its latest mark is ARM_MS old — measured after the page is in front and the
 *  point proven; one that does not age within three arm times is NOT pressed and fails by name; a press the product re-stamped
 *  the target's own arm at (it moved) fails by name. `realClick.armed` =
 *  { mark, waitedMs } of the last armed press. `sleep` is injectable (a suite's fast legs drive the door on a scripted clock).
 *  WHAT IT SAW IS SAID (lane bl-tests-e, the .413 facts unit): every miss carries `why` (lostWords — an element by its tag, id,
 *  classes and box); a target with a ZERO box is NOT LAID OUT — named with the ancestor that hides it and the window it sits in, on
 *  show or why not — never «covered», never aimed at its (0, 0); at the measure and at the press it is looked at once more (laid
 *  out and covered there: the suite's uncover once, as before), then fails by name; after the press arm's wait it fails at once. A
 *  box under a hiding ancestor is HIDDEN, never «moved». The door never changes which page is in front without saying so in its
 *  line (`realClick.front`). */
export function realClicker({ evalJs, cdp, log = (line) => console.log(line), sleep = (ms) => new Promise((res) => setTimeout(res, ms)) }) {
  const desc = NAME_ONLY_SRC;   // the press instant's words (NAME_ONLY_SRC above): tag, id, classes — never an empty class; no box read there
  const MEASURE = (sel, o) => realClickMeasureSource(sel, o);
  const UNDER = (x, y) => `(() => { ${SAY_SRC} const e = window.__vsRealClickEl, hit = document.elementFromPoint(${x}, ${y}); const hits = !!e && e.isConnected && !!hit && (hit === e || e.contains(hit)); return { hit: desc(hit), hits, ...(hits ? {} : lostSay(e)) }; })()`;
  // B-8b8c (lane dialog-press): the same door's two halves — it waits while its target MOVES (THE still verdict: its rect on
  // two looks a frame apart, a running box-moving transition on it or an ancestor), then checks where the press LANDED. A
  // disabled or covered target is not waited on (a suite may press one on purpose; the re-aim below handles a cover).
  const ARM_REAL = `(() => { ${desc} const e = window.__vsRealClickEl; const S = window.__vsStillSeen = { down: null, up: null, click: null }; const rec = { down: (ev) => ({ mine: !!e && (ev.target === e || e.contains(ev.target)), what: desc(ev.target) }), up: (ev) => { if (!e || !e.isConnected) return { gone: true }; const h = document.elementFromPoint(ev.clientX, ev.clientY); return { mine: !!h && (h === e || e.contains(h)), what: desc(h) }; }, click: (ev) => ({ mine: !!e && (ev.target === e || e.contains(ev.target)), anc: !!e && ev.target !== e && typeof ev.target.contains === 'function' && ev.target.contains(e), what: desc(ev.target) }) }; const on = (type, key) => { const f = (ev) => { if (!S[key]) S[key] = rec[key](ev); document.removeEventListener(type, f, true); }; document.addEventListener(type, f, true); }; on('pointerdown', 'down'); on('pointerup', 'up'); on('click', 'click'); const own = () => (e && typeof e._armSince === 'number' ? e._armSince : null); const sd = () => { S.stampDown = own(); document.removeEventListener('pointerdown', sd, true); }; document.addEventListener('pointerdown', sd, true); const sc = () => { document.removeEventListener('click', sc, true); setTimeout(() => { S.stampAfter = own(); }, 0); }; document.addEventListener('click', sc, true); return true; })()`;
  const realClick = async (sel, { beforePress = null, stillMs = 3000, scroll = 'center', aimLeft = null, uncover = null } = {}) => {
    realClick.lastMiss = null; realClick.reaimed = null; realClick.landed = null; realClick.armed = null; realClick.front = false;
    const mo = { scroll, aimLeft };
    // a HIDDEN page is brought to the front first (a background tab advances no animation: the still look would wait for ever, and
    // the press arm is measured on the page a person looks at); a visible page is left as the suite put it. The door SAYS it in its
    // line: which page is in front is the suite's world, and a press made after the door changed it is read with that line beside it
    let hiddenPage = false;
    try { hiddenPage = !!(await evalJs(`document.visibilityState === 'hidden'`)); } catch { }
    if (hiddenPage) {
      try { await cdp('Page.bringToFront'); realClick.front = true; log(`  [realClick] ${sel}: the page was HIDDEN (another page in front) — the door brought it to the front (Page.bringToFront) before the measure`); }
      catch (x) { log(`  [realClick] ${sel}: the page is HIDDEN and could not be brought to the front (${(x && x.message) || x})`); }
    }
    let uncovered = false;
    const clearOnce = async (at) => { if (!uncover || uncovered) return false; uncovered = true; await uncover(at); return true; };
    const missOf = (m, extra = {}) => (m ? { ...m, ...extra, why: extra.why || lostWords(m) } : null);   // null stays null: no such element
    let r = await evalJs(MEASURE(sel, mo));
    if (r && !r.hits && r.laid === false) r = await evalJs(MEASURE(sel, mo));   // a ZERO box is NOT a cover: looked at once more, never uncovered
    if (r && !r.hits && r.laid !== false && await clearOnce(r)) r = await evalJs(MEASURE(sel, mo));
    if (!r || !r.hits) { realClick.lastMiss = missOf(r); return false; }
    {
      const t0 = Date.now(); let prev = null, look = null, v = 'moving';
      while (Date.now() - t0 < stillMs) { look = await evalJs(stillLookSource('JS:window.__vsRealClickEl')); v = stillVerdict(prev, look); if (v !== 'moving') break; prev = look; await sleep(40); }
      if (v === 'moving') { realClick.lastMiss = { ...r, why: `it never held still in ${stillMs} ms${look && look.movers && look.movers.length ? ` (moving: ${look.movers.join(', ')})` : ''}` }; log(`  [realClick] ${sel}: ${realClick.lastMiss.why} — no press`); return false; }
      // a look with no box (stillVerdict 'gone') is never the aim: its centre is (0, 0), the page's corner — the press loop below says it
      if (look && look.found && Array.isArray(look.rect) && look.rect[2] > 0 && look.rect[3] > 0) r = { ...r, ...(aimLeft == null ? { x: look.x, y: look.y } : { x: look.rect[0] + Math.min(look.rect[2] / 2, aimLeft), y: look.rect[1] + look.rect[3] / 2 }) };
    }
    if (beforePress) await beforePress(r);
    for (let aim = 0; ; aim++) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
      const u = await evalJs(UNDER(r.x, r.y));
      if (u && u.hits) break;
      const again = (m) => (!m ? 'nothing (gone)' : m.hits ? `(${Math.round(m.x)}, ${Math.round(m.y)})` : m.laid === false ? lostWords(m) : `(${Math.round(m.x)}, ${Math.round(m.y)}) — still not under its point: ${lostWords(m)}`);
      if (u && u.laid === false) {   // a ZERO box: NOT LAID OUT — never «covered»; looked at once more (the one re-aim), then failed by name
        let r2 = aim === 0 ? await evalJs(MEASURE(sel, mo)) : null, cleared2 = false;
        // laid out again on that look but not under its point: the suite's uncover runs once there, as the old door's did, and it is measured again
        if (r2 && !r2.hits && r2.laid !== false && await clearOnce(r2)) { cleared2 = lostWords(r2); r2 = await evalJs(MEASURE(sel, mo)); }
        const then = !r2 ? '' : r2.hits ? `; laid out again at ${again(r2)}` : r2.laid === false ? ' and once more' : `; on one more look ${again(r2)}`;
        const uncov = cleared2 ? ` (on that look ${cleared2} — the suite's uncover ran once)` : '';
        if (r2 && r2.hits) { realClick.reaimed = { from: { x: Math.round(r.x), y: Math.round(r.y) }, notLaidOut: true, to: { x: Math.round(r2.x), y: Math.round(r2.y) }, ...(cleared2 ? { uncovered: true } : {}) }; log(`  [realClick] ${sel}: ${lostWords(u)} — seen at the press${uncov}${then} — re-aimed once`); r = r2; continue; }
        realClick.lastMiss = { ...r, atPress: u, again: r2, why: `${lostWords(u)} — seen at the press${uncov}${then}` }; log(`  [realClick] ${sel}: ${realClick.lastMiss.why} — not pressed`); return false;
      }
      const cleared = aim === 0 ? await clearOnce(u) : false;
      if (aim === 1) { realClick.lastMiss = { ...r, atPress: u, why: `still not under the pointer after one re-aim — ${lostWords(u)}` }; log(`  [realClick] ${sel}: still not under the pointer after one re-aim (${lostWords(u)}) — no press`); return false; }
      const r2 = await evalJs(MEASURE(sel, mo));
      realClick.reaimed = { from: { x: Math.round(r.x), y: Math.round(r.y) }, under: u && u.hit, to: r2 ? { x: Math.round(r2.x), y: Math.round(r2.y) } : null, ...(cleared ? { uncovered: true } : {}) };
      if (cleared) log(`  [realClick] ${sel}: ${u && u.hiddenBy ? `HIDDEN at press time — ${lostWords(u)}` : `covered at press time by ${u && u.hit}`} — the suite's uncover ran once; measured again: ${again(r2)}`);
      else log(`  [realClick] ${sel}: ${u && u.gone ? `it left the page between the measure and the press (${u.gone})` : u && u.hiddenBy ? `HIDDEN at press time — ${lostWords(u)}` : 'it moved between the measure and the press'} — at (${Math.round(r.x)}, ${Math.round(r.y)}) the pointer was over ${u && u.hit}; re-aimed once at ${again(r2)}`);
      if (!r2 || !r2.hits) { realClick.lastMiss = missOf(r2); return false; }
      r = r2;
    }
    // THE PRESS ARM (armProbeSource): an approval the product arms is pressed only once its mark is ARM_MS old, never inside it
    let arm = await evalJs(armProbeSource());
    const armedNow = (p) => !!(p && Array.isArray(p.marks) && p.marks.length);
    const marksSaid = (p) => (p && p.marks || []).map((m) => m.mark + (m.moved ? ' (moved)' : '')).join(' + ');
    if (armedNow(arm)) {
      const ARM = await armMsOf();
      let waited = 0;
      for (let step = armStep(arm, ARM); step !== 'press'; step = armStep(arm, ARM)) {
        if (waited >= 3 * ARM) { const mv = arm.marks.some((m) => m.moved); realClick.lastMiss = { ...r, arm, why: `ARMED (${marksSaid(arm)}) and not ${ARM} ms still after ${waited} ms${mv ? ' — a STALE stamp: it moved since the product last read it and no pass of the product read it again (a person would press, be told, and press again)' : ''} — not pressed` }; log(`  [realClick] ${sel}: ${realClick.lastMiss.why}`); return false; }
        const w = Math.min(step.wait + 30, 3 * ARM - waited); await sleep(w); waited += w;
        arm = await evalJs(armProbeSource());
      }
      realClick.armed = { mark: marksSaid(arm), waitedMs: waited };
      if (waited) {
        const u2 = await evalJs(UNDER(r.x, r.y));
        if (!u2 || !u2.hits) { realClick.lastMiss = { ...r, atPress: u2, why: `not under the pointer after the arm's ${waited} ms — not pressed (${u2 ? lostWords(u2) : 'nothing measured'})` }; log(`  [realClick] ${sel}: ${realClick.lastMiss.why}`); return false; }
      }
    }
    const ownStamp = armedNow(arm) ? (arm.marks.find((m) => m.mark === '_armSince' && m.self) || null) : null;   // the target carries its OWN stamp: judged at the press itself (ARM_REAL)
    await evalJs(ARM_REAL);
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    let seen = null;
    for (let i = 0; i < 40; i++) { seen = await evalJs('window.__vsStillSeen || null'); if (seen && seen.down) break; await sleep(25); }
    realClick.landed = landingVerdict(seen, { click: 'any' });
    if (!realClick.landed.ok) { realClick.lastMiss = { ...r, seen, why: realClick.landed.why }; log(`  [realClick] ${sel}: MISSED — ${realClick.landed.why}`); return false; }
    if (ownStamp) {   // the product re-stamped the target's OWN arm AT the press (it moved): the press counted for nothing — said here, never as a cascade.
      // The stamp is read at the INSTANT of the press (the capture listener, before any handler) and right after the click's dispatch —
      // never a round trip later, where a later row pass that moved the same element would read as a re-arm of a press that counted
      for (let i = 0; i < 20 && !(seen && Object.prototype.hasOwnProperty.call(seen, 'stampAfter')); i++) { await sleep(25); seen = await evalJs('window.__vsStillSeen || null'); }
      if (seen && Number.isFinite(seen.stampDown) && Number.isFinite(seen.stampAfter) && seen.stampAfter > seen.stampDown) { realClick.lastMiss = { ...r, arm, seen, why: 'the product RE-ARMED it at the press (_armSince) — the press counted for nothing' }; log(`  [realClick] ${sel}: ${realClick.lastMiss.why}`); return false; }
    }
    return true;
  };
  realClick.lastMiss = null; realClick.reaimed = null; realClick.landed = null; realClick.armed = null; realClick.front = false;
  return realClick;
}

/** THE STILL PRESS (B-8b8c, lane dialog-press — MEASURED on test-refresh-note-chrome, the .390 mirror's red): a form drawn
 *  21–30 ms after the suite's own sidebar toggle rides #main-wrapper's 0.2 s margin-left slide WITH the whole workspace; 确定's
 *  centre, read during the slide, was 取消 by the time the press arrived (or the footer: the mousedown on 确定, the release
 *  after it slid ⇒ the click on their common ancestor). The dialog never moved inside its window — the ground under it did.
 *  A press lands only on a target that is STILL: the element at its own point, enabled, the same rect on two looks a frame
 *  apart, and NO running transition / animation that can move it (on it or any ancestor — document.getAnimations by effect
 *  target, a property that moves a box). Then it CHECKS WHERE IT LANDED (a one-shot capture listener: pointerdown, click): a
 *  press that lands elsewhere is a named miss, never a silent one.
 *  PURE parts: STILL_MOVERS, stillVerdict, landingVerdict (scripts/test-still-press.mjs). */
export const STILL_MOVERS = /^(left|top|right|bottom|inset|margin|padding|transform|translate|scale|rotate|width|height|min-width|min-height|max-width|max-height|flex|grid|gap|border-width|border-left-width|border-top-width|font-size|line-height|zoom)/;
/** One look → the next: 'gone' (no target / no box) · 'disabled' · 'moving' (a mover runs, or the rect changed since the
 *  last look, or there is no last look) · 'covered' (another element at its point) · 'press'. */
export function stillVerdict(prev, now, { epsilon = 0.5 } = {}) {
  if (!now || !now.found) return 'gone';
  if (!Array.isArray(now.rect) || !(now.rect[2] > 0 && now.rect[3] > 0)) return 'gone';
  if (now.disabled) return 'disabled';
  if (Array.isArray(now.movers) && now.movers.length) return 'moving';
  if (!prev || !prev.found || !Array.isArray(prev.rect) || prev.rect.some((v, i) => Math.abs(v - now.rect[i]) > epsilon)) return 'moving';
  if (!now.hits) return 'covered';
  return 'press';
}
/** Where it landed (the capture listener's record {down, up, click}) → {ok, why}. down = the pointerdown's target; up = what
 *  stood under the RELEASE point (elementFromPoint — a pointer capture retargets the event, never the point; `gone` = the
 *  target left the page on its press, nothing to judge); click = its target, `anc` = an ancestor of the target (the release
 *  retargeted by a capture, e.g. a title bar's drag — it lands when the release was over the target). `click: false` = a target
 *  that acts on its pointerdown (no click owed); `click: 'any'` = none owed, but one that came must land. */
export function landingVerdict(seen, { click = true } = {}) {
  if (!seen || !seen.down) return { ok: false, why: 'no pointerdown reached the page' };
  if (!seen.down.mine) return { ok: false, why: `the press landed on ${seen.down.what}, not on the target` };
  if (seen.up && !seen.up.gone && !seen.up.mine) return { ok: false, why: `released over ${seen.up.what} — the target moved between the press and the release` };
  if (!click) return { ok: true };
  if (!seen.click) return click === 'any' ? { ok: true } : { ok: false, why: 'no click followed the press' };
  if (!seen.click.mine && !(seen.click.anc && seen.up && seen.up.mine)) return { ok: false, why: `the click went to ${seen.click.what}` };
  return { ok: true };
}
/** The page half (one expression): the target by selector, or `JS:<expression>` → what a look reads. */
export function stillLookSource(sel) {
  const target = sel.startsWith('JS:') ? sel.slice(3) : `document.querySelector(${JSON.stringify(sel)})`;
  return `(() => { const e = ${target}; if (!e || !e.isConnected) return { found: false };
    const desc = (n) => (n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') : null);
    // a target that WRAPS (an inline link over two lines) is aimed at its FIRST line fragment: its bounding box's centre is its own
    // paragraph, never the link (lane login-request-card — the UI train's hosted mirror: «covered, under its point: div.ut-text»)
    const q = e.getBoundingClientRect(); const fr = typeof e.getClientRects === 'function' ? e.getClientRects() : null; const a = fr && fr.length > 1 && fr[0].width > 0 && fr[0].height > 0 ? fr[0] : q;
    const x = a.left + a.width / 2, y = a.top + a.height / 2; const h = document.elementFromPoint(x, y);
    const MOV = ${STILL_MOVERS};
    const kebab = (p) => String(p).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    const movers = (typeof document.getAnimations === 'function' ? document.getAnimations() : []).filter((a) => a.playState === 'running' && a.effect && a.effect.target && typeof a.effect.target.contains === 'function' && a.effect.target.contains(e))
      .flatMap((a) => (a.transitionProperty ? [a.transitionProperty] : typeof a.effect.getKeyframes === 'function' ? [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))] : []).map(kebab).filter((p) => MOV.test(p)).map((p) => p + '@' + desc(a.effect.target)));
    return { found: true, rect: [q.left, q.top, q.width, q.height], x, y, hits: !!h && (h === e || e.contains(h)), under: desc(h), disabled: !!e.disabled || e.getAttribute('aria-disabled') === 'true', movers }; })()`;
}
export function stillPresser({ evalJs, cdp, log = (line) => console.log(line), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const ARM = (sel) => {
    const target = sel.startsWith('JS:') ? sel.slice(3) : `document.querySelector(${JSON.stringify(sel)})`;
    return `(() => { const e = ${target}; const desc = (n) => (n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') : null);
      const S = window.__vsStillSeen = { down: null, up: null, click: null };
      const rec = { down: (ev) => ({ mine: !!e && (ev.target === e || e.contains(ev.target)), what: desc(ev.target) }), up: (ev) => { if (!e || !e.isConnected) return { gone: true }; const h = document.elementFromPoint(ev.clientX, ev.clientY); return { mine: !!h && (h === e || e.contains(h)), what: desc(h) }; }, click: (ev) => ({ mine: !!e && (ev.target === e || e.contains(ev.target)), anc: !!e && ev.target !== e && typeof ev.target.contains === 'function' && ev.target.contains(e), what: desc(ev.target) }) };
      const on = (type, key) => { const f = (ev) => { if (!S[key]) S[key] = rec[key](ev); document.removeEventListener(type, f, true); }; document.addEventListener(type, f, true); };
      on('pointerdown', 'down'); on('pointerup', 'up'); on('click', 'click'); return true; })()`;
  };
  /** press(sel, {touch, timeoutMs, click, gate, aim, hold}) → true | false (`hold` = ms between the mouse's down and its up) (press.last says what it saw); `gate: false` = the
   *  mutant road (no still gate — a RED control's): it presses the first look that is under its point; `aim(look)` = a test
   *  hook between the look and the press that may hand back another point (a RED control's stale aim: where it WAS). */
  const press = async (sel, { touch = false, timeoutMs = 5000, click = true, gate = true, aim = null, hold = 0 } = {}) => {
    const t0 = Date.now();
    let prev = null, now = null, verdict = 'gone', looks = 0;
    while (Date.now() - t0 < timeoutMs) {
      now = await evalJs(stillLookSource(sel)); looks++;
      verdict = gate ? stillVerdict(prev, now) : (now && now.found && now.hits && !now.disabled ? 'press' : 'gone');
      if (verdict === 'press') break;
      prev = now;
      await sleep(40);   // two frames apart at the least: the next look sees a rect that moved
    }
    press.last = { sel, verdict, look: now, looks, waitedMs: Date.now() - t0, seen: null, landed: null };
    if (verdict !== 'press') {
      log(`  [stillPress] ${sel}: NOT pressed — ${verdict} after ${press.last.waitedMs} ms, ${looks} looks (under its point: ${now && now.under}${now && now.movers && now.movers.length ? `; moving: ${now.movers.join(', ')}` : ''})`);
      return false;
    }
    await evalJs(ARM(sel));
    const { x, y } = aim ? ((await aim(now)) || now) : now;
    if (touch) { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); if (hold > 0) await sleep(hold); await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); }   // hold (lane vault-2fa-pick): a person's press lasts tens of ms — what moves between the down and the up is judged by the release
    let seen = null;
    for (let i = 0; i < 40; i++) { seen = await evalJs('window.__vsStillSeen || null'); if (seen && seen.down && (seen.click || !click)) break; await sleep(25); }
    const landed = landingVerdict(seen, { click });
    press.last = { ...press.last, seen, landed };
    if (!landed.ok) { log(`  [stillPress] ${sel}: MISSED — ${landed.why} (aimed at (${Math.round(x)}, ${Math.round(y)}) after ${press.last.waitedMs} ms)`); return false; }
    return true;
  };
  press.last = null;
  return press;
}
/** A suite that plants a violation ON PURPOSE (a negative control) TAKES its report: waits ≤ `ms` for `want` lines matching
 *  `match` (a parsed line → bool) in this suite's file, removes them and returns them (the hub never writes the same key
 *  twice). What is left is what the teardown judges. */
// THE TAKE NEVER REWRITES THE HUB'S FILE (B-c327 — it read the file, wrote the rest to a .take and renamed that over it:
// a report the hub appended between the read and the rename was lost, and the teardown could not see it). The file stays
// the hub's, append-only; what this suite took is kept HERE, line by line, and every reader of this suite's file —
// cspReportLines: the take itself, a suite's own read, the teardown (cspReportsIn) — leaves it out.
const CSP_TAKEN = new Map(); // a taken line's text → how many times it was taken
/** The report lines of `file` (this suite's CSP_REPORTS_FILE by default), less every line this suite took from it. */
export function cspReportLines(file = CSP_REPORTS_FILE) {
  let lines = []; try { lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean); } catch { }
  if (file !== CSP_REPORTS_FILE || !CSP_TAKEN.size) return lines;
  const left = new Map(CSP_TAKEN);
  return lines.filter((l) => { const n = left.get(l) || 0; if (n) left.set(l, n - 1); return !n; });
}
export async function takeCspReports(match, { ms = 5000, step = 100, want = 1 } = {}) {
  const t0 = Date.now();
  for (;;) {
    const lines = cspReportLines();
    const parsed = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } });
    const hit = parsed.filter((r) => r && match(r));
    if (hit.length >= want || Date.now() - t0 > ms) {
      lines.forEach((l, i) => { if (parsed[i] && match(parsed[i])) CSP_TAKEN.set(l, (CSP_TAKEN.get(l) || 0) + 1); });
      return hit;
    }
    await new Promise((r) => setTimeout(r, step));
  }
}
/** A SUITE'S OWN PROBE IS NEVER COUNTED AS THE APP'S (lane ci-mirror-hygiene, 2.369.362 — the mirror's Chrome 156 ran
 *  test-chat-mermaid-chrome red on 2.369.361, both tries, on its OWN XSS probe). A hostile payload a suite plants ON THE
 *  APP PAGE to prove the product drops it can still be REPORTED: the product's sanitizer parses it in an inert document,
 *  and since Chrome 156 a dropped inline handler is reported when its attribute is SET (evalInBlankTab) — nothing ran.
 *  One browser files that report, another does not, so it is EXPECTED — keyed by the probe's own payload: `key` names all
 *  of PROBE_KEY_FIELDS (`sample` = the payload's handler text, the browser's ≤ 40-character cut; `source` = the code that
 *  set it; `document` = the app page) and a line must match every one exactly; a key that names fewer throws (it would
 *  take somebody else's report). Called once the reports have landed (a report-uri post takes ~0.4 s): the matching
 *  lines are taken out of this suite's file → { taken, ok, kind, noticed } — `ok` = none (a browser that does not report
 *  it, Chrome 154) or EXACTLY one; `kind` / `noticed` = the hub's verdict on the taken line (lane csp-mermaid-sites r2:
 *  the take alone took a NOTICED line as gladly as the sanitizer's — the suite judges them, probeVerdictFault below).
 *  A line that differs in any field is not taken: the suite's legs and the teardown name it, red.
 *  Never a wider policy, never a dropped probe, never a leg skipped by the browser's version. */
export const PROBE_KEY_FIELDS = Object.freeze(['directive', 'blocked', 'sample', 'source', 'document']);
export async function takeProbeCspReport(key, { ms = 0 } = {}) {
  const missing = PROBE_KEY_FIELDS.filter((k) => typeof key?.[k] !== 'string' || !key[k]);
  if (missing.length) throw new Error(`takeProbeCspReport: the key names no ${missing.join(' / ')} — a probe's report is keyed by its own payload`);
  const taken = await takeCspReports((r) => PROBE_KEY_FIELDS.every((k) => r[k] === key[k]), { ms, want: 1 });
  return { taken, ok: taken.length <= 1, kind: taken[0] ? taken[0].kind || null : null, noticed: !!(taken[0] && taken[0].noticed) };
}
/** THE HUB'S VERDICT ON A PROBE THE SANITIZER DROPPED (lane csp-mermaid-sites r2 — merged beside the take, the real-browser
 *  leg passed whether the hub judged the probe's report the sanitizer's or filed the For-you notice). A browser that
 *  reports a dropped inline handler (Chrome ≥ REPORTS_DROPPED_HANDLER) files EXACTLY the probe's one line, and the hub
 *  judged it the sanitizer's parse: kind `sanitizer-parse`, no notice, no page-security notice in For you, and the count
 *  Diagnostics shows (GET /api/csp-reports — lines) +1 for the sanitizer, +0 for the app page; an older one files none and
 *  counts none. `probe` = takeProbeCspReport's answer, `major` = the browser's, `forYou` = the hub's open For-you items
 *  keyed `csp-report`, `count` = { before, after } (the summary before the probe was drawn and once its report landed).
 *  → '' when so, else what is wrong, in words (the leg prints it, red by name). */
export const REPORTS_DROPPED_HANDLER = 156;
export function probeVerdictFault(probe, { major, forYou = [], count = null } = {}) {
  const n = probe && Array.isArray(probe.taken) ? probe.taken.length : 0, p0 = n ? probe.taken[0] : null, out = [];
  const reports = Number(major) >= REPORTS_DROPPED_HANDLER;
  if (reports && n !== 1) out.push(`Chrome ${major} reports a dropped inline handler, and ${n} line(s) of the probe's arrived (want exactly 1)`);
  if (!reports && n !== 0) out.push(`Chrome ${major} reports no dropped inline handler, yet ${n} line(s) of the probe's arrived`);
  if (p0 && probe.kind !== 'sanitizer-parse') {
    let table = null; try { table = require('../src/app-csp.js').PARSE_SCRIPTS; } catch { }
    const script = (() => { try { return new URL(p0.source).pathname; } catch { return p0.source; } })();
    out.push(`the hub judged the probe's report the APP page's (kind ${probe.kind || 'none'}), not the sanitizer's parse — set by ${p0.source} at ${p0.line}:${p0.column}; ${table && table.includes(script) ? `${script} is in app-csp PARSE_SCRIPTS, so its parse site is not where the browser reported it` : `${script} is NOT in app-csp PARSE_SCRIPTS (${JSON.stringify(table)}): the CSP judge does not know this sanitizer`}`);
  }
  if (p0 && probe.noticed) out.push('the hub filed a For-you notice for it');
  const notices = (forYou || []).filter((x) => x && x.status !== 'done' && x.status !== 'dismissed');
  if (notices.length) out.push(`For you holds ${notices.length} page-security notice(s): ${notices.map((x) => `«${x.text}»`).join(' ')}`);
  if (count) {
    const d = (side) => (count.after?.[side]?.lines ?? NaN) - (count.before?.[side]?.lines ?? NaN);
    const want = reports ? 1 : 0;
    if (d('sanitizer') !== want || d('app') !== 0) out.push(`the count Diagnostics shows moved sanitizer +${d('sanitizer')} / app page +${d('app')} (want +${want} / +0)`);
  }
  return out.join('; ');
}
/** WHAT a report line names, in words (lane chrome-156-drift — the runner's line «script-src-attr inline, line 1 column
 *  101, source ""» named no element): the directive, the code's own SAMPLE (src/app-csp.js 'report-sample'; a suite's hub
 *  keeps it), where the code that set it ran — a line with no source is a script with no URL, the SUITE's own
 *  Runtime.evaluate — and, for an inline handler, the Chrome 156 rule that reports one when its attribute is SET. */
export function cspWhat(line) {
  let r; try { r = typeof line === 'string' ? JSON.parse(line) : line; } catch { return 'an unreadable line'; }
  if (!r || !r.directive) return 'an unreadable line';
  const at = `${r.line == null ? '?' : r.line}:${r.column == null ? '?' : r.column}`;
  const where = r.source ? `code in ${r.source} at ${at}` : `code with NO URL at ${at} — a script this SUITE evaluated over CDP (Runtime.evaluate), not the app's bundle`;
  const what = r.sample ? `«${r.sample}»` : (/^script-src/.test(r.directive) ? '(no sample — a hub outside this suite\'s file keeps none)' : `${r.blocked}`);
  if (r.kind === 'sanitizer-parse') return `${r.directive} ${r.blocked} — ${what}, set by ${where}, on ${r.document || 'the page'} · the SANITIZER's parse: DOMPurify's inert DOMParser document set this handler and dropped it, nothing ran (src/app-csp.js THE SANITIZER'S PARSE — counted apart, never a notice, not a gap in the policy)`;
  const attr = r.directive === 'script-src-attr' ? ' · an inline HANDLER: since Chrome 156 one is reported when its attribute is SET — in an inert document (createHTMLDocument / DOMParser / <template>) too — so a negative control built from markup belongs in a blank tab with no policy' : '';
  return `${r.directive} ${r.blocked} — ${what}, set by ${where}, on ${r.document || 'the page'}${attr}`;
}
/** A line the collector named the sanitizer's parse (src/app-csp.js KIND_SANITIZER) — printed at the end, never a failure:
 *  the policy is complete exactly when nothing ELSE was reported (lane chrome-156-followups). */
export const cspSanitizerLine = (l) => { try { return JSON.parse(l).kind === 'sanitizer-parse'; } catch { return false; } };
/** The report lines in these files: [{ file, lines }] (a file that is missing or empty is not listed). */
export function cspReportsIn(files) {
  const out = [];
  for (const f of files) { const lines = cspReportLines(f); if (lines.length) out.push({ file: f, lines }); } // this suite's own file less what it took (B-c327)
  return out;
}
function cspReportsAtExit() {
  const files = [CSP_REPORTS_FILE];
  for (const r of ENDS) {
    files.push(path.join(r, 'data', 'csp-reports.jsonl'));
    try { for (const e of fs.readdirSync(r, { withFileTypes: true })) if (e.isDirectory()) files.push(path.join(r, e.name, 'data', 'csp-reports.jsonl')); } catch { }
  }
  const all = cspReportsIn(files);
  try { fs.rmSync(path.dirname(CSP_REPORTS_FILE), { recursive: true, force: true }); } catch { }
  const excused = all.flatMap((f) => f.lines.filter((l) => cspExcused(l)));
  if (excused.length) console.log(`\n  CSP: ${excused.length} report(s) excused by the ONE exception list (scripts/scratch.mjs CSP_EXCEPTIONS — ${[...new Set(excused.map((l) => cspExcused(l).suite))].join(', ')})`);
  const dropped = all.flatMap((f) => f.lines.filter((l) => !cspExcused(l) && cspSanitizerLine(l)));
  if (dropped.length) { console.log(`\n  CSP: ${dropped.length} line(s) of the sanitizer's parse — not a gap in the policy:`); for (const l of dropped.slice(0, 10)) console.log(`      ↳ ${cspWhat(l)}`); }
  const found = all.map((f) => ({ ...f, lines: f.lines.filter((l) => !cspExcused(l) && !cspSanitizerLine(l)) })).filter((f) => f.lines.length);
  if (!found.length) return;
  const n = found.reduce((a, f) => a + f.lines.length, 0);
  console.error(`\n  ✗ CSP: the app page reported ${n} thing(s) its content-security policy would block (src/app-csp.js — the policy must be complete before it is enforced):`);
  for (const f of found) { console.error(`    ${f.file}`); for (const l of f.lines.slice(0, 40)) console.error(`      ${l}\n        ↳ ${cspWhat(l)}`); if (f.lines.length > 40) console.error(`      … ${f.lines.length - 40} more`); }
  console.error('FAILED (CSP reports at the end of the suite)');
  process.exitCode = 1;
}
if (CSP_REPORTS_FILE) { process.env[CSP_REPORTS_ENV] = CSP_REPORTS_FILE; process.on('exit', cspReportsAtExit); }

/** WHAT THE GATE'S DIRECTORY SWEEP MAY JUDGE (B-60d2) — scripts/scratch-sweep.mjs reads these, never a hand list.
 *  `prefixes`: a unit is a directory `<under>/<prefix><name>` — what scratch() mints, and a verify workspace
 *  `/tmp/vs-work/<lane>` (lane-ops: verifiers work there; the workspace itself is never a unit). `production`: never a
 *  unit — the product's agent-browser socket dir (src/browser-profiles.js socketDirDecision: /tmp/vs-ab-<uid>, the shape
 *  scratch('ab') refuses), sock-path's tmp rung (src/sock-path.js: /tmp/vs-dev-<uid>) and the workspace. */
export const WORK_ROOT = path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}work`);
export const SCRATCH_SWEEP = Object.freeze({
  prefixes: Object.freeze([Object.freeze({ under: TMP_ROOTS[0], prefix: FIXTURE_CWD_PREFIX }), Object.freeze({ under: WORK_ROOT, prefix: '' }), Object.freeze({ under: '/var/tmp', prefix: NODE_CACHE_PREFIX, nameRe: /^vs-node-(?:v\d+-)?[0-9a-f]{16}(?:\.tmp-[A-Za-z0-9]{6})?$/, marker: 'stamp.json', markerExempt: /\.tmp-/, staleMs: 7 * 24 * 3600e3 }), Object.freeze({ under: '/var/tmp', prefix: 'vs-hv-', nameRe: /^vs-hv-[A-Za-z0-9]{6}$/ })]),   // the suites' own node (B-ba47 A1): by its own shape, a week after its last use (a half-made one by its name); the home-verdict suite's made stand-ins
  production: Object.freeze([PRODUCT_ROOT_RE, new RegExp(`^${WORK_ROOT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)]),   // r5981: the product's own BY THE ONE LIST (scripts/scratch-run.mjs), its marked folders judged by the driver
});

/** `scratch(name)` CREATED and OWNED (B-1d08, 2026-09-29): the directory plus
 *  its run record `<dir>/.vs-run.json` naming this process (pid + starttime +
 *  boot). The gate's scratch-orphan reaper (scripts/ci.mjs) never touches a
 *  process that names a root whose owner is alive, and convicts the ones under
 *  a root whose owner is gone — so a suite that PLANTS a detached process (a
 *  stray it wants to observe) plants it under a root made here, or another
 *  run's sweep may read it as litter. Returns the path; the caller removes it. */
export function scratchDir(name) {
  const dir = scratch(name);
  fs.mkdirSync(dir, { recursive: true });
  stampScratchRun(dir);
  return dir;
}

/** An ISOLATED $HOME for a suite that boots a server and needs discovery
 *  (2026-09-09). The server can only discover transcripts under the home it
 *  runs with, so the fixture goes HERE and the developer's real ~/.claude is
 *  never touched. `dirs` are pre-created because a spawned CLI/server must not
 *  race the first mkdir. Returns the home path; the caller removes it in its
 *  exit AND signal handlers. Stamped with this process's run record (B-1d08):
 *  the server's detached device daemon lives under this HOME, and it is litter
 *  exactly when this suite is gone. */
export function scratchHome(name, fsArg, dirs = ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) {
  const home = scratch(name);
  for (const d of dirs) (fsArg || fs).mkdirSync(path.join(home, d), { recursive: true });
  (fsArg || fs).mkdirSync(home, { recursive: true });
  stampScratchRun(home);
  return home;
}

/** B-0d3e: THE ONE DOOR FOR A RED CONTROL'S EDIT. `src` with `anchor` (a string, or a RegExp) replaced by `to` (a string
 *  or a replacer). The anchor must be in `src` exactly `count` times (1 by default; `count: 'any'` = at least once):
 *  anything else THROWS BY NAME — «ANCHOR GONE» / «ANCHOR NOT UNIQUE: n times» with the control's name and the anchor's
 *  first characters — so a control never builds nothing in silence, and the red says which product line moved.
 *  A string anchor's `to` is literal; a RegExp anchor's string `to` reads `$1` as String.prototype.replace does; a replacer
 *  is called once per match as replace calls it (match, …groups, offset, string), whatever `count` is. A RegExp that can
 *  match the empty string is refused by name (it would "match" between every character); a sticky flag is ignored. */
export function anchored(src, anchor, to, name, { count = 1 } = {}) {
  const text = String(src);
  const label = `${name ? `«${name}»: ` : ''}${String(anchor instanceof RegExp ? anchor : JSON.stringify(anchor)).slice(0, 80)}`;
  let n, all = null;
  if (anchor instanceof RegExp) {
    all = new RegExp(anchor.source, anchor.flags.replace(/[gy]/g, '') + 'g');
    if (new RegExp(`(?:${anchor.source})`, anchor.flags.replace(/[gy]/g, '')).test('') || [...text.matchAll(all)].some((m) => m[0] === '')) throw new Error(`ANCHOR MATCHES NOTHING ${label} — a RegExp anchor that can match the empty string marks no product line`);
    n = [...text.matchAll(all)].length;
  } else n = anchor === '' ? 0 : text.split(String(anchor)).length - 1;
  if (!n) throw new Error(`ANCHOR GONE ${label} — the control's anchor is not in the source (move it with the product line)`);
  if (count !== 'any' && n !== count) throw new Error(`ANCHOR NOT UNIQUE ${label} — ${n} times, the control expects ${count}`);
  if (all) return count === 1 ? text.replace(new RegExp(anchor.source, anchor.flags.replace(/[gy]/g, '')), to) : text.replace(all, to);
  const rep = typeof to === 'function' ? to : () => to;
  return count === 1 ? text.replace(String(anchor), rep) : text.replaceAll(String(anchor), rep);
}

/** A suite's synthetic conversation id: `e2e00000-0000-4000-8000-<12 hex>`.
 *  Nothing else may mint one — the walk and discovery both refuse this family
 *  wherever it lands, which is the only guard that still works when the
 *  fixture carries no cwd at all (a hand-written `assistant` record has none). */
export function fixtureSid(suffix) {
  if (!/^[0-9a-f]{1,12}$/.test(suffix)) throw new Error(`fixtureSid(): bad suffix ${JSON.stringify(suffix)}`);
  return FIXTURE_SID_PREFIX + suffix.padStart(12, '0');
}

// THE PORT BAND (主开发 r13736 / r13738 / r13756, lane bl-tests-a, 2026-12-18). A number this file LET GO went back to the kernel's
// local port range, and the kernel hands that range to every listen on port 0 and to every outbound connection's local port
// on the box: in the gap between a pick and its use, another suite's stand-in could be handed it. Run 3268ca630 (UTC zone):
// test-browser-providers' «dead» CDP port, dialed by the product under test, reached test-msg-cli-groups' stub, which read
// «GET /devtools/browser/fake-vs-bp-…» as its own last request. The picks now come from OUTSIDE the box's own range
// (/proc/sys/net/ipv4/ip_local_port_range, read once a run), random over their band (never a walk from its low end), each
// bind-tested and held until all are chosen: the kernel never hands such a number to anyone, so only another explicit pick
// can meet it. LIVE picks (freePorts: a port a hub, a browser or a stand-in will listen on) come from ABOVE the range (61000–
// 65535 on a box whose range ends at 60999): the product's port watch ignores a listener above 32767 as ephemeral (src/port-
// forward.js — at or below it a NEW listener on this machine is toasted to every hub's page), and no product band stands
// there. DEAD picks (deadPorts: a port to dial and be refused) come from 10000–19999, under every product band read at
// ec8321d6a — the agent door listens at random in 20000–32767 (src/server/agent-listener.js), frp's public ports are
// 20000–25000 on its server — and nothing ever listens on them. Two picks of one number in their gaps are what THE CLAIM
// below ends (主开发 r13926): no two live processes hold one number. A box with no room above its range, or a range that covers the dead band, or no
// range file at all, falls back to the old road (a listen on port 0) for that kind, said by name once a run, never silent and
// never a red by itself. test-architecture §81b reads where the picks come from every run, with its red.
export const DEAD_BAND = Object.freeze([10000, 19999]);   // under every product band (the agent door's 20000–32767, frp's 20000–25000)
const TOP_PORT = 65535, ROOM = 2000;   // a band narrower than ROOM ports is no band (two picks would meet too often)
/** The bands for a local port range's text («lo<TAB>hi»): { range, live, dead, fallback: { live, dead } } — a band is an inclusive
 *  [a, b], or null with its fallback's why. */
export function portBandOf(rangeText) {
  const out = { range: null, live: null, dead: null, fallback: { live: null, dead: null } };
  if (rangeText == null) { out.fallback.live = out.fallback.dead = 'no local port range file (/proc/sys/net/ipv4/ip_local_port_range)'; return out; }
  const m = /^\s*(\d+)\s+(\d+)\s*$/.exec(String(rangeText));
  if (!m) { out.fallback.live = out.fallback.dead = `an unreadable local port range (${JSON.stringify(String(rangeText).slice(0, 40))})`; return out; }
  const lo = Number(m[1]), hi = Number(m[2]);
  out.range = [lo, hi];
  if (TOP_PORT - hi >= ROOM) out.live = [hi + 1, TOP_PORT];
  else out.fallback.live = `the local port range ends at ${hi}: no room above it (fewer than ${ROOM} ports)`;
  if (lo > DEAD_BAND[1] || hi < DEAD_BAND[0]) out.dead = [...DEAD_BAND];
  else out.fallback.dead = `the local port range ${lo}–${hi} covers the dead band ${DEAD_BAND.join('–')}`;
  return out;
}
let PORT_BAND = null;
/** This box's bands, read once a run; a fallback is said by name, once. */
export function portBand() {
  if (PORT_BAND) return PORT_BAND;
  let text = null;
  try { text = fs.readFileSync('/proc/sys/net/ipv4/ip_local_port_range', 'utf-8'); } catch { text = null; }
  PORT_BAND = portBandOf(text);
  const fb = PORT_BAND.fallback, said = [fb.live && `live picks: ${fb.live}`, fb.dead && `dead picks: ${fb.dead}`].filter(Boolean);
  if (said.length) process.stderr.write(`[scratch] PORTS FALL BACK — ${said.join('; ')} — ${fb.live ? 'live picks by the old road (a listen on port 0: a number let go can be handed to another listen in its gap)' : ''}${fb.live && fb.dead ? '; ' : ''}${fb.dead ? `dead picks still by a refused connect in ${DEAD_BAND.join('–')}, never a listen (inside the range a number can be handed out in its gap)` : ''}\n`);
  return PORT_BAND;
}
// THE CLAIM (主开发 r13904 / r13926, lane bl-tests-a, 2026-12-19). The band keeps the kernel off a pick; it did not keep another
// suite's pick off it: two picks of one number could meet while both stood in their gaps (r13772: about 1 in 2 000 rows at twelve
// lanes, loud — a release tier cannot carry it). So each band pick is CLAIMED before it is returned: an ABSTRACT unix socket named
// for the port ('\0' + CLAIM_NAME + <port>), bound by the picking process and held for that process's whole life (unref'd: it never
// keeps a suite alive). A name is exclusive in the machine's network namespace — the scope a TCP port has — so a second claim of the
// number fails (EADDRINUSE) and that pick takes another number; a process never hands its own claimed number to a second pick
// either. The kernel ends a claim with its process, however it ends (SIGKILL included): no file is written, nothing is left, nothing
// is reaped, and a recycled pid can never hold a stale claim (Node binds an abstract name from v20.8.0: «it will disappear
// automatically when all open references to the socket are closed» — its own net docs). THE FIRST PICK OF A PROCESS PROVES the claim
// before using it: two different probe names held at once, the first claimed again (it must fail EADDRINUSE), closed, and claimed
// again (it must be free). Anything else — not Linux, a Node before 20.8 — turns the claims OFF for the run, said by name once
// («[scratch] PORT CLAIMS OFF — <why>»): the band pick, unclaimed. test-architecture §81c reads the claim with its red at will and
// its death leg; §81d keeps every suite on these picks (no listen on port 0 then close of its own).
export const CLAIM_NAME = 'vibespace-port-claim-';   // the abstract name is '\0' + CLAIM_NAME + <port>
const CLAIMS = new Map();   // port → its claim's server, held for this process's life
let CLAIM_STATE = null;     // { on: true } | { on: false, why } — proved once, at the first pick
const bindName = (name) => new Promise((res, rej) => {
  const s = net.createServer(); s.unref(); s.once('error', rej);
  s.listen({ path: '\0' + name }, () => res(s));
});
const closeServer = (s) => new Promise((r) => s.close(() => r()));
async function claimState() {
  if (CLAIM_STATE) return CLAIM_STATE;
  let why = null;
  if (process.platform !== 'linux') why = `not Linux (${process.platform}): no abstract socket names`;
  else {
    const tag = `${CLAIM_NAME}probe-${process.pid}-${Math.random().toString(36).slice(2, 10)}-`, held = [];
    try {
      held.push(await bindName(tag + 'a'), await bindName(tag + 'b'));   // two different names at once
      let again = null;
      try { again = await bindName(tag + 'a'); } catch (e) { again = e; }
      if (!(again instanceof Error)) { held.push(again); why = 'a second claim of one name was granted (it must fail: the address in use)'; }
      else if (again.code !== 'EADDRINUSE') why = `a second claim of one name failed with ${again.code || again.message} (it must be: the address in use)`;
      else { await closeServer(held.shift()); held.push(await bindName(tag + 'a')); }   // closed, the name is free again
    } catch (e) { why = `an abstract name could not be held (${(e && (e.code || e.message)) || e})`; }
    await Promise.all(held.map(closeServer));
  }
  CLAIM_STATE = why ? { on: false, why } : { on: true };
  if (why) process.stderr.write(`[scratch] PORT CLAIMS OFF — ${why} — the band picks stand unclaimed (two picks of one number can meet in their gaps)\n`);
  return CLAIM_STATE;
}
/** Claim `port` for this process's life: true (held now), false (another live process holds it, or this one did already), null
 *  (the claims are off on this box). */
export async function claimPort(port) {
  if (!(await claimState()).on) return null;
  if (CLAIMS.has(port)) return false;   // never a second pick of one number in one process
  try { CLAIMS.set(port, await bindName(CLAIM_NAME + port)); return true; } catch (e) { if (e && e.code === 'EADDRINUSE') return false; throw e; }
}
/** Give a claimed number back before this process ends — nothing needs to: the claim ends with the process. */
export async function releasePort(port) {
  const s = CLAIMS.get(port);
  if (!s) return false;
  CLAIMS.delete(port); await closeServer(s); return true;
}
/** Where the claims stand: { on, why, held } — test-architecture §81c reads it. */
export async function portClaims() { const st = await claimState(); return { on: st.on, why: st.why || null, held: [...CLAIMS.keys()] }; }
const listenOn = (port) => new Promise((res, rej) => {
  const s = net.createServer(); s.unref(); s.once('error', rej);
  s.listen(port, '127.0.0.1', () => res(s));
});
const listen0 = () => listenOn(0);
// 主开发 r14415 (lane bl-tests-a): A DEAD PICK NEVER LISTENS. The product's port watch (src/port-forward.js: a pass every 30 s over the
// machine a hub runs on) toasts every NEW listener at or under 32767 to every page of that hub, once a port — so a dead pick proved by
// a bind in 10000–19999, however short, could show a person «a new port» a test made. A dead pick is CLAIMED by its abstract name as
// every pick is, and proved dead by a REFUSED CONNECT to it on the loopback: a connect that is answered, or that says anything but
// refused within its bound, is no dead port (its claim is given back, another number is tried). Nothing of ours listens there.
const REFUSE_MS = 1000;
const refusedAt = (port, ms = REFUSE_MS) => new Promise((res) => {
  const c = net.connect({ port, host: '127.0.0.1' }); let done = false;
  const end = (v) => { if (done) return; done = true; clearTimeout(t); c.destroy(); res(v); };
  const t = setTimeout(() => end(false), ms);
  c.once('connect', () => end(false)); c.once('error', (e) => end(!!e && e.code === 'ECONNREFUSED'));
});
const PICK_TRIES = 64;
async function pickDeadIn([a, b], { random = Math.random, claim = true } = {}, taken = new Set()) {
  for (let i = 0; i < PICK_TRIES; i++) {
    const port = a + Math.floor(random() * (b - a + 1));
    if (taken.has(port)) continue;   // one call's picks are distinct whether or not the claims are on
    if (claim && (await claimPort(port)) === false) continue;   // another live process claims it — or this one picked it already
    if (await refusedAt(port)) return port;
    if (claim) await releasePort(port);   // something answered there (or no refusal came): not a dead port
  }
  throw new Error(`scratch ports: ${PICK_TRIES} random ports in ${a}–${b} were all claimed or answered — no dead port found`);
}
async function pickIn([a, b], { random = Math.random, claim = true } = {}) {
  for (let i = 0; i < PICK_TRIES; i++) {
    const port = a + Math.floor(random() * (b - a + 1));   // random over the whole band, each try
    if (claim && (await claimPort(port)) === false) continue;   // another live process claims it — or this one picked it already
    try { return await listenOn(port); } catch (e) { if (claim) await releasePort(port); if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e; }
  }
  throw new Error(`scratch ports: ${PICK_TRIES} random ports in ${a}–${b} were all held or claimed — this box's band is full`);
}
/** THE PICK, with its seams (test-architecture §81c): `random` the band's random source; `claim: false` the pick as the band unit
 *  stood, unclaimed — the red at will's copy. Every caller in this file hands neither. */
export async function picksWith(n, kind, opts = {}) {
  const band = portBand(), servers = [];
  if (kind === 'dead' && opts.prove !== 'bind') {   // 主开发 r14415: a dead pick never listens — claimed, then a refused connect
    const ports = [];
    try { for (let i = 0; i < n; i++) ports.push(await pickDeadIn(band.dead || DEAD_BAND, opts, new Set(ports))); }
    catch (e) { if (opts.claim !== false) await Promise.all(ports.map((q) => releasePort(q))); throw e; }
    return ports;
  }
  try { for (let i = 0; i < n; i++) servers.push(band[kind] ? await pickIn(band[kind], opts) : await listen0()); }
  catch (e) {
    if (band[kind] && opts.claim !== false) await Promise.all(servers.map((s) => releasePort(s.address().port)));
    await Promise.all(servers.map((s) => new Promise((r) => s.close(r)))); throw e;
  }
  const ports = servers.map((s) => s.address().port);
  await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
  return ports;
}
const picks = (n, kind) => picksWith(n, kind);

/** N distinct free loopback ports to LISTEN on, from the live band (above the kernel's range). Every listener is held open until
 *  ALL are chosen (closing each before the next pick may hand the same port back). */
export async function freePorts(n) { return picks(n, 'live'); }

export async function freePort() { return (await freePorts(1))[0]; }

/** A DEAD loopback port: claimed and proved dead by a REFUSED CONNECT — never a listen (主开发 r14415) — a port nothing on this box holds, from the DEAD band (10000–19999: under
 *  every product band, outside the kernel's local port range, so no listen on port 0 is ever handed it): a connect is refused. Dead for the NEXT SECONDS only: use it at once, never write it down. NEVER a
 *  fixed "nobody listens on 19888" literal (2026-10-06, mirror-green-220: test-browser-ephemeral's fake answered
 *  `get cdp-url` with ws://127.0.0.1:19888 — another project's workbench listened there on the dev box and answered
 *  404, the product read "answered", the local heavy stayed green while the runner was red). test-architecture §81
 *  is the census: no suite names a literal loopback endpoint. */
export async function deadPort() { return (await picks(1, 'dead'))[0]; }
/** N distinct dead ports from the dead band (all held until every one is chosen — see freePorts). */
export async function deadPorts(n) { return picks(n, 'dead'); }
/** `${scheme}://127.0.0.1:<deadPort>${rest}` — a URL nothing answers. */
export async function deadUrl(scheme = 'http', rest = '') { return `${scheme}://127.0.0.1:${await deadPort()}${rest}`; }

/** THE SINGLETON DESKTOP'S NAMES, PER RUN (2026-09-25 — the heavy RED on
 *  69720f2b). src/vnc.js's singleton Desktop claims the MACHINE-GLOBAL X display
 *  `:7` and RFB port 5901 unless VIBESPACE_VNC_DISPLAY / VIBESPACE_VNC_PORT name
 *  others, and it ADOPTS whatever already listens on its port (by design —
 *  KasmVNC, an app-only restart). This box has Xtigervnc on PATH since
 *  2026-09-21, so every scratch server that opened the Desktop started — or
 *  adopted — ONE Xtigervnc shared by every run on the box and by the owner's
 *  production instance, and `:7` sits in the band `-displayfd` hands out
 *  lowest-first to every desktop-app keeper's Xvfb (measured: picks 6 9 11 …
 *  around a live :7), so a suite's Xvfb could hold the display the singleton
 *  needs. Every suite that spawns server.js spreads this into the server env
 *  (test-architecture §57 is the census). The port comes from freePort(); the
 *  display from `freeDisplay` seeded by that port. */
export async function vncEnv() {
  const port = await freePort();
  return { VIBESPACE_VNC_DISPLAY: `:${freeDisplay(port)}`, VIBESPACE_VNC_PORT: String(port) };
}
/** THE GTK ROW (B-4260, lane ci-aidev-desktop-batch): what THIS box's desktop stack draws the suites' GNOME Calculator
 *  as — measured at provision INSIDE a private xpra (scripts/ci-provision-aidev.sh, its gtk-row step) into
 *  scripts/fixtures/gtk-rows.json, keyed by the GTK 4 major.minor: `calcSize2x` (the window at GDK_SCALE=2), `calcMin2x`
 *  (its minimum once settled — 720×1232 on the hub's 4.22, 694×980 on AIDev's 4.14, which first announces 694×1004),
 *  `calcButtonBound` (the minimum ignores Xft.dpi — 50 does, 46 does not), `pushButtonRole` ("button" from at-spi2-core
 *  2.60, "push button" before). A GTK with no row THROWS, naming the measurement: a pixel leg on a box nobody measured
 *  would judge nothing — never a skip. `version` / `rows` are seams. */
export function gtkRow({ version, rows } = {}) {
  if (version === undefined) { try { version = require('node:child_process').execFileSync('dpkg-query', ['-W', '-f=${Version}', 'libgtk-4-1'], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/[+~].*$/, '').trim(); } catch { version = ''; } }
  if (rows === undefined) { try { rows = JSON.parse(fs.readFileSync(new URL('./fixtures/gtk-rows.json', import.meta.url), 'utf-8')).rows; } catch { rows = {}; } }
  const key = String(version || '').split('.').slice(0, 2).join('.');
  const row = rows && key && rows[key];
  if (!row) throw new Error(`no measured GTK row for GTK ${version || '(libgtk-4-1 not installed)'} on this box — run scripts/ci-provision-aidev.sh's gtk-row step here and add its row to scripts/fixtures/gtk-rows.json under "${key || '?'}"`);
  return { key, ...row };
}

/** Far above the lowest-first `-displayfd` band the keepers draw from, below
 *  the X TCP ceiling (6000 + n). */
export const VNC_DISPLAY_RANGE = Object.freeze({ lo: 1000, span: 20000 });
/** The first X display number at or after a seed-derived start whose lock file
 *  AND socket are both absent (a lock alone is left behind by a SIGKILLed
 *  server; a socket alone by a crashed one — either may still be claimed).
 *  `exists` is a parameter so the rule is testable without an X server. */
export function freeDisplay(seed, { exists = (p) => fs.existsSync(p) } = {}) {
  const { lo, span } = VNC_DISPLAY_RANGE;
  const s = Math.abs(Math.trunc(Number(seed) || 0));
  for (let i = 0; i < span; i++) {
    const n = lo + ((s + i) % span);
    if (!exists(`/tmp/.X${n}-lock`) && !exists(`/tmp/.X11-unix/X${n}`)) return n;
  }
  throw new Error(`freeDisplay(): no free X display in :${lo}..:${lo + span - 1}`);
}

/** EVERY PROCESS ROOTED IN A SCRATCH DIR — the teardown of a suite whose worktree
 *  server spawned sessions (2026-09-25, test-browser-resources: 140 live leftovers
 *  from 20 runs). A server's terminal/chat sessions run under dtach — DETACHED by
 *  design (production's must outlive a restart; systemd's KillMode=process is the
 *  same rule) — so killing the server ends none of them, and they run with the
 *  REAL HOME and cwd `/tmp`: the scratch root is only in their arguments
 *  (`dtach -c <root>/…/data/sockets/cw-…`, `node <root>/…/data/bin/pty-wrapper.js`).
 *  A suite that boots a server owns what that server started: this lists every
 *  process whose cwd, HOME, daemon root (DAEMON_ROOT_ENV — B-442c: the server's
 *  device daemon is title-rewritten, so neither its argv nor `pkill -f <root>` names
 *  the root) or any argv token (its start, or after `=`) lies in `root` — never
 *  this process or its ancestors — and signals each (SIGKILL by default;
 *  synchronous, so it runs inside an 'exit' handler). Returns the pids. The gate's
 *  reaper (scripts/ci.mjs argvScratchRoots) is the net for a suite that never got
 *  here; test-architecture §57b names a server-booting suite that never calls this. */
/** THE IDENTITY JUDGE the rooted ends signal through (src/proc-identity.js, loaded when an end runs). A tree that cannot load it
 *  (a copy without src/) SAYS so on stderr before it throws — its callers swallow the throw (主开发 r6091 (b)) — and signals nothing. */
function rootedEndJudge(end) {
  try { return require('../src/proc-identity.js'); } catch (e) { process.stderr.write(`scratch: ${end}(): src/proc-identity.js could not be loaded (${e && e.message}) — NOTHING was signalled; this root's processes are left running\n`); throw e; }
}
// THE ONE TIE RULE of the two shared rooted enders (this file and scripts/hub-boot.mjs, which imports it from here as it imports
// daemonNamed; 主开发 r8010): a word lies inside a root BY PATH SEGMENTS, THROUGH NO LINK — its lexical path (dot-dot segments
// resolved) AND its real path (every link followed) both inside the root's real path. A word that leads out of the root by dot-dot,
// or through a link in the root that points out of it, is NOT inside. Here, never a file of its own: a tree copied without it would
// not load scratch.mjs (test-home-verdict's and the gate's stub trees copy this file by name).
/** A path's REAL spelling: every link followed; a part that is not there is kept as written, under its parent's real spelling. */
export const realOf = (p) => { const r = path.resolve(String(p)); try { return fs.realpathSync(r); } catch { const d = path.dirname(r); return d === r ? r : path.join(realOf(d), path.basename(r)); } };

/** Is `p` the folder `dir` or inside it, by whole path segments (never a string prefix of a longer name)? */
export const isIn = (p, dir) => p === dir || p.startsWith(dir === '/' ? '/' : dir + '/');

/** Is the word `v` (an absolute path) inside the root whose REAL path is `rootReal`? By path segments, through no link. */
export function insideRoot(v, rootReal) {
  if (!v || !path.isAbsolute(String(v))) return false;
  const lex = path.resolve(String(v));
  return isIn(lex, rootReal) && isIn(realOf(lex), rootReal);
}

/** The kernel's link of a working folder reads «<path> (deleted)» once that folder is gone: both enders read past it the same way. */
export const cwdTarget = (link) => String(link == null ? '' : link).replace(/ \(deleted\)$/, '');
/** r7706 (THE BOX's LAW — a suite opens the environment of nothing it did not make): THE ROOTED LISTING, PURE over `procRoot` (a
 *  stand-in table in the legs — it signals nothing). → the identities rooted in `r`. (1) NOTHING BORN BEFORE `since` IS JUDGED AT
 *  ALL — its start (stat field 22) is all that is read of it; (2) among those born since, of a process whose parents lead back to
 *  this run (`self`, or one already `placed`), or a child recorded while its placed parent lived (`kin`): the working folder and the
 *  command line first, then the ENVIRONMENT. r7906: the device DAEMON is placed by its SHAPE (daemonNamed: its comm, or the runtime
 *  with the bundle at the script's position — never any word of a command line) AND a tie that needs no environment (its working
 *  folder or its script under the root); nothing of it is opened. Of every process born since: its command line, its comm and its
 *  working folder's link are read, never its environment; (3) what that loses is LEFT (the gate's reaper names leftovers by
 *  root) — never found by opening a stranger. r7726 (主开发's law): what this end judges as the run's own is shown by a FACT THE RUN
 *  HOLDS — its lineage, a child recorded while its placed parent lived (`kin`, pid:start — endRootedProcesses reads it from the
 *  parent's children list during its grace), the daemon's shape with its tie (r7906), or (r7711) the session keeper (dtach, an argument a socket under the root's own
 *  …/data/sockets/, nothing opened) — never by a time compared across processes (the start only EXCLUDES: born before the run); a
 *  process NEAR the root (its cwd or an argv in it) it cannot show as its own is pushed to `near` (said by the end) and left: never
 *  opened, never signalled. `narrow: false` = the listing before r7706 (every same-uid process judged, every environment opened,
 *  the folder and the command line alone placing): the legs' red control only. `read` = the legs' counting seam. */
export function rootedIdsOf(root, { procRoot = '/proc', self = process.pid, since = 0, read = fs.readFileSync, placed = new Set(), names = null, skip = null, narrow = true, PI = null, near = null, kin = null } = {}) {
  const r = path.resolve(String(root || ''));
  const rr = realOf(r);   // r8010: the root's real path
  const under = (x) => insideRoot(x, rr);   // r8010: THE ONE TIE RULE (insideRoot, below) — by path segments, through no link
  const J = PI || rootedEndJudge('rootedIdsOf');
  let pids = names; if (!pids) { try { pids = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { return []; } }
  const skipped = skip || new Set([self]);
  const born = [];
  for (const pid of pids) {
    if (skipped.has(pid)) continue;
    const id = J.identityOf(pid, { procRoot }); // its start time, read BEFORE the judgment below
    if (!id) continue;
    if (narrow && !(Number(id.starttime) >= Number(since))) continue;   // (1) born before the root: nothing more of it is read
    let ppid = 0; if (narrow) try { const st = String(read(`${procRoot}/${pid}/stat`, 'latin1')); ppid = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]) || 0; } catch { }
    born.push({ pid, id, ppid });
  }
  born.sort((a, b) => Number(a.id.starttime) - Number(b.id.starttime) || a.pid - b.pid);   // parents before their children
  const byPid = new Map(born.map((b) => [b.pid, b]));
  const leadsHere = (ppid) => { for (let q = ppid, k = 0; q > 1 && k < 64; k++) { if (q === self || placed.has(q)) return true; const b = byPid.get(q); if (!b) return false; q = b.ppid; } return false; };
  const out = [];
  const births = narrow && born.length ? birthRecordsUnder(r, { procRoot, PI: J, read }) : new Set();   // r8020 (1): the agent's own birth records under the root
  for (const { pid, id, ppid } of born) {
    // what places it NEAR the root: its working folder, or an argv in it (its command and arguments — read of one born since only)
    // r7906: of EVERY process born since, its command line (and, through daemonNamed, its comm) is read — never its environment
    let nr = null, raw = '', cwdIn = false;
    try { cwdIn = under(cwdTarget(fs.readlinkSync(`${procRoot}/${pid}/cwd`))); } catch { }   // r8010 (2): read past the kernel's «(deleted)»
    try { raw = String(read(`${procRoot}/${pid}/cmdline`, 'utf8')); } catch { }
    if (cwdIn) nr = 'cwd'; else if (raw.split(/[\0\s]+/).some((t) => under(t) || t.split('=').slice(1).some((v) => under(v)))) nr = 'argv';
    const argv = raw.split('\0').filter(Boolean);
    let rooted = false;
    const own = !narrow || leadsHere(ppid) || (kin && kin.has(`${pid}:${id.starttime}`));   // r7726: a fact the run holds — its lineage, or a child RECORDED while its placed parent lived (`kin`)
    const rec = !own && births.has(`${pid}:${id.starttime}`);   // r8020 (1): the ONE process an agent's birth record under the root names
    const dn = !own && !rec && daemonNamed(pid, procRoot, read);   // r8010 (3): the daemon's shape asked ONCE a process
    if (own) {
      rooted = !!nr;
      if (!rooted) try { const env = String(read(`${procRoot}/${pid}/environ`, 'utf8')).split('\0'); rooted = ['HOME', ...DAEMON_ROOT_ENV].some((k) => under((env.find((kv) => kv.startsWith(k + '=')) || '').slice(k.length + 1))); } catch { }   // (2)
    } else if (rec) rooted = true;   // r8020 (1): named by the agent's own birth record (pid, start, boot) — nothing of it opened
    else if (dn && (cwdIn || (argv.length > 1 && under(argv[1])))) rooted = true;   // r7906: the DAEMON by its SHAPE, tied to the root by its working folder or its script (no environment): nothing opened
    else if (nr && argv.length > 1 && path.basename(argv[0]) === 'dtach' && argv.slice(1).some((t) => under(t) && /(?:^|\/)data\/sockets\//.test(path.relative(r, path.resolve(t))))) rooted = true;   // r7711: the SESSION KEEPER by its command and arguments — nothing opened
    else { if ((nr || dn) && near) near.push({ pid, starttime: id.starttime, near: dn ? 'daemon' : nr }); continue; }   // r7726: near, not shown as the run's — said and left; r7914: the daemon's shape with no tie — said and left, its environment never opened
    if (!rooted) continue;
    placed.add(pid);
    out.push(id);
  }
  return out;
}
export function endRootedProcesses(root, { signal = 'SIGKILL', procRoot = '/proc', self = process.pid, late = true, since = null, read = fs.readFileSync, narrow = true, reread = true } = {}) {   // reread (r9166): false = the release's form, a red control only; late: r7620 (4)'s second listing (false: the suite's red control only); since / read: r7706 (the start before which nothing is judged; the legs' counting seam)
  const r = path.resolve(String(root || ''));
  if (!r || r === '/' || !r.startsWith('/tmp/')) throw new Error(`endRootedProcesses(): refusing root ${JSON.stringify(root)} (a /tmp scratch dir only)`);
  const skip = new Set();
  for (let q = self; q > 1 && !skip.has(q);) {
    skip.add(q);
    try { const st = fs.readFileSync(`${procRoot}/${q}/stat`, 'latin1'); q = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { break; }
  }
  const hit = [];
  let pids = []; try { pids = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { return hit; }
  const PI = rootedEndJudge('endRootedProcesses'); // 主开发 r5980: A SUITE SIGNALS A PROCESS ONLY BY ITS PID AND ITS START TIME, READ AGAIN AT THE SIGNAL
  // r7311 (lane bl-windows): the rooted identities, judged first — then signalled (graced when the signal is the hard one); r7620 (4):
  // the listing is a function, asked once more after the grace
  const from = since != null ? Number(since) : rootSince(r, { procRoot, self, read });
  if (from == null) { try { process.stderr.write(`scratch: endRootedProcesses(): this run's own start could not be read — nothing in ${r} judged, nothing signalled (r7906: not read is never ours)\n`); } catch { } return hit; }
  const placed = new Set();   // r7706: pids this end placed as rooted — a later process's lineage may lead to one of them
  const nearBy = new Map();   // r7726: pid:start → the processes near the root this end cannot show as the run's own (said once, left)
  // r7726: THE CHILDREN A PLACED PROCESS HELD WHILE IT LIVED — a rooted process whose own end starts a child and exits orphans it before
  // the late listing (no lineage then). During the grace each placed process still standing (its start time unchanged) has its
  // children list read and each child recorded by its identity: a fact the run holds, kept per root (a later end of the same root
  // knows it too) — never a time compared across processes
  const kin = ROOTED_KIN.get(r) || new Set(); ROOTED_KIN.set(r, kin);
  const listRooted = (names) => { const nr = []; const got = rootedIdsOf(r, { procRoot, self, since: from, read, placed, names, skip, narrow, PI, near: nr, kin }); for (const n of nr) nearBy.set(`${n.pid}:${n.starttime}`, n); return got; };
  // r9166 (主开发, (B)): a near process is said only while it is still that process — its pid and start read again AFTER the grace
  // (when this end signalled nothing, a short bounded wait of its own, ROOTED_NEAR_WAIT_MS, that ends the moment every one is gone);
  // one that left meanwhile gets no line
  const nearStands = (n) => { try { const st = fs.readFileSync(`${procRoot}/${n.pid}/stat`, 'latin1'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return String(f[19]) === String(n.starttime) && f[0] !== 'Z'; } catch { return false; } };
  const sayNear = (waited) => {
    if (reread && !waited) { const until = Date.now() + ROOTED_NEAR_WAIT_MS; while (Date.now() < until && [...nearBy.values()].some((n) => !placed.has(n.pid) && nearStands(n))) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { break; } } }
    for (const n of nearBy.values()) {
      if (placed.has(n.pid)) continue;
      if (reread && !nearStands(n)) continue;
      let comm = '?'; try { comm = String(read(`${procRoot}/${n.pid}/comm`, 'utf8')).trim() || '?'; } catch { }
      process.stderr.write(n.near === 'daemon'
        ? `scratch: endRootedProcesses(): left pid ${n.pid} (${comm}) alone — the device daemon's shape, but nothing this run holds ties it to ${r} (no lineage, no recorded parent, no birth record under it names it, neither its working folder nor its script inside): its environment was never opened, nothing signalled (r7914)\n`
        : `scratch: endRootedProcesses(): left pid ${n.pid} (${comm}) alone — its ${n.near === 'cwd' ? 'working directory' : 'argv'} lies in ${r}, but it is not this run's (no lineage to it, not its session keeper, not the device daemon's shape with its tie): its environment was never opened, nothing signalled\n`);
    }
  };
  const ids = listRooted(pids);
  // THE GRACE BEFORE THE HARD END (主开发 r7304 / r7311 — the dead display sockets): an X server ended by SIGKILL leaves its socket and
  // lock behind. With the hard signal: SIGTERM to every identity, a SYNCHRONOUS bounded wait (ROOTED_GRACE_MS, Atomics.wait — this end
  // runs in exit hooks) that ends the moment every one is gone (no pid, another start time, or a zombie of this process), then the hard
  // signal to what still lives — each only while it is still the process judged. Any other signal (signal 0: listed) as before.
  if (signal === 'SIGKILL' && ids.length) {
    for (const id of ids) if (PI.signalIdentity(id, 'SIGTERM', { procRoot }).ok) hit.push(id.pid);
    const aliveAs = (id) => { try { const st = fs.readFileSync(`${procRoot}/${id.pid}/stat`, 'latin1'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return String(f[19]) === String(id.starttime) && f[0] !== 'Z'; } catch { return false; } };
    let live = ids.filter((id) => hit.includes(id.pid));
    const recordKin = (xs) => { for (const id of xs) { if (!aliveAs(id)) continue; let kids = []; try { kids = String(read(`${procRoot}/${id.pid}/task/${id.pid}/children`, 'utf8')).trim().split(/\s+/).map(Number).filter((n) => n > 0); } catch { continue; } for (const k of kids) { const kid = PI.identityOf(k, { procRoot }); if (kid) kin.add(`${k}:${kid.starttime}`); } } };
    const until = Date.now() + rootedGrace(ROOTED_GRACE_MS);   // r7620 (5): on a signal's road, only what is left of its ONE deadline
    recordKin(live);
    while (live.length && Date.now() < until) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); } catch { break; } recordKin(live); live = live.filter(aliveAs); }
    for (const id of live) PI.signalIdentity(id, signal, { procRoot });
    // r7620 (4): a rooted process whose own end STARTED a rooted child inside the grace (the old immediate hard end had no such window)
    // is caught by ONE more listing after it — bounded: what it finds gets SIGTERM, a short bounded wait, then the hard signal
    const seen = new Set(ids.map((id) => `${id.pid}:${id.starttime}`));
    let now2 = []; if (late) try { now2 = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { now2 = []; }
    const after = late ? listRooted(now2).filter((id) => !seen.has(`${id.pid}:${id.starttime}`)) : [];
    if (after.length) {
      for (const id of after) if (PI.signalIdentity(id, 'SIGTERM', { procRoot }).ok) hit.push(id.pid);
      let left = after.filter((id) => hit.includes(id.pid));
      const until2 = Date.now() + rootedGrace(ROOTED_LATE_MS);
      while (left.length && Date.now() < until2) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { break; } left = left.filter(aliveAs); }
      for (const id of left) PI.signalIdentity(id, signal, { procRoot });
    }
    sayNear(true);
    return hit;
  }
  for (const id of ids) if (PI.signalIdentity(id, signal, { procRoot }).ok) hit.push(id.pid); // only while it is still the process judged (signal 0: listed)
  sayNear(false);
  return hit;
}
export const ROOTED_NEAR_WAIT_MS = 200;   // r9166: the near ones' own short wait, when this end signalled nothing
export const ROOTED_GRACE_MS = 2000;   // r7311: endRootedProcesses' wait between SIGTERM and the hard end (ends early when all are gone)
const ROOTED_KIN = new Map();          // r7726: resolved root → Set('pid:starttime') — children recorded while their placed parent lived
export const ROOTED_LATE_MS = 500;     // r7620 (4): the late listing's own short grace (a child started inside the first one)
/** r7706 (1): THE START BEFORE WHICH NOTHING CAN CARRY `root` — in the stat file's clock (ticks since boot, USER_HZ 100): THIS RUN's own
 *  start (`self`'s field 22) less 2 ticks (hub-boot's rule 1 keeps the same margin). Never the root folder's birth time: a daemon makes
 *  its own root AFTER it starts (it would be skipped), and the boot clock's btime is whole seconds (a process started within the
 *  second after a folder was made read as older). r7906: null when unreadable — the end then judges NOTHING (never everything). */
function rootSince(r, { procRoot = '/proc', self = process.pid, read = fs.readFileSync } = {}) {
  let selfStart = NaN; try { const st = String(read(`${procRoot}/${self}/stat`, 'latin1')); selfStart = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[19]); } catch { }
  return Number.isFinite(selfStart) && selfStart > 0 ? Math.max(0, selfStart - 2) : null;
}
/** THE DEVICE DAEMON's SHAPE (主开发 r7906 — the process's own shape, NEVER any word of a command line: an editor on the bundle's
 *  file, or a shell command naming it, is no daemon): its comm (title-rewritten, `vibespace-device` cut to 15), or the runtime as
 *  the PROGRAM (argv[0]) AND an agentd bundle at the SCRIPT's position (argv[1] — a re-exec child before it renames itself). The one
 *  gate both rooted ends and endDaemonIdsOf keep; it opens nothing, and alone it places nothing (a tie to the root comes with it). */
const DAEMON_RUNTIMES = new Set(['node', 'nodejs', path.basename(process.execPath)]);
export function daemonNamed(pid, procRoot = '/proc', read = fs.readFileSync) {
  let comm = '', argv = [];
  try { comm = String(read(`${procRoot}/${pid}/comm`, 'utf8')).trim(); } catch { }
  if (comm.startsWith(DAEMON_COMM)) return true;
  try { argv = String(read(`${procRoot}/${pid}/cmdline`, 'utf8')).split('\0').filter(Boolean); } catch { }
  return argv.length > 1 && DAEMON_RUNTIMES.has(path.basename(argv[0])) && DAEMON_ARGV.test(argv[1]);
}
/** 主开发 r8020 (1), THE AGENT's OWN BIRTH RECORD (the cost r7914 accepted, closed): a device agent writes `<its root>/state/agentd.birth`
 *  ({pid, start, boot}, since 2.369.430) at its start. Both rooted enders read the records UNDER the root — the root's own state folder and
 *  that of each folder inside it, BIRTH_DEPTH folders down, never through a link (a record whose real path leaves the root is not under
 *  it) — and each names ONE process: the one whose pid carries the record's start NOW (stat field 22), on this boot (the record's boot,
 *  where both are read). Nothing of that process is opened; at the signal its start and boot are read again (signalIdentity). A record
 *  missing, unreadable, without a start (`birth: 'unread'`), without its boot, of another boot, or naming a pid that now carries another
 *  start (gone, a number reused): it names nothing — the shape road stands, as before. Bounded: BIRTH_DIRS folders read at most (the rest are not read:
 *  nothing named). → Set('pid:starttime') */
export const BIRTH_DEPTH = 5, BIRTH_DIRS = 2000;
export function birthRecordsUnder(root, { procRoot = '/proc', PI = null, read = fs.readFileSync, depth = BIRTH_DEPTH, maxDirs = BIRTH_DIRS } = {}) {
  const r = path.resolve(String(root || '')), rr = realOf(r), out = new Set();
  let J = PI, level = [rr], dirs = 0;   // r8265: walked from the root's REAL path — the tie below compares real paths (a linked TMPDIR would name nothing)
  for (let k = 0; k <= depth && level.length; k++) {
    const next = [];
    for (const d of level) {
      if (++dirs > maxDirs) return out;
      const f = path.join(d, 'state', 'agentd.birth');
      let b = null;
      if (insideRoot(f, rr)) { try { b = JSON.parse(String(read(f, 'utf8'))); } catch { b = null; } }   // r8265 (1): the TIE BEFORE THE READ — a state folder that leads out of the root (a pipe, a stalled mount behind it) is never opened
      const st = b && /^l\d+$/.test(String(b.start || '')) ? Number(String(b.start).slice(1)) : NaN;
      if (Number(b && b.pid) > 1 && st > 0 && typeof b.boot === 'string' && b.boot) {   // r8265 (2): a record with no boot names nothing (every agent from 430 writes it)
        J = J || rootedEndJudge('birthRecordsUnder');
        const cur = J.identityOf(Number(b.pid), { procRoot });
        if (cur && Number(cur.starttime) === st && !(cur.bootId && String(b.boot) !== String(cur.bootId))) out.add(`${Number(b.pid)}:${st}`);
      }
      let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { }
      for (const e of ents) if (e.isDirectory() && e.name !== 'node_modules' && e.name !== '.git') next.push(path.join(d, e.name));   // a link is no folder here: never followed
    }
    level = next;
  }
  return out;
}
/** r7620 (5): ONE DEADLINE ON A SIGNAL's ROAD — the same per-process object scripts/lib/ends-by-identity.mjs keeps (signalRoad /
 *  graceOnRoad: hub-boot's armed end and a suite's own signal listener start it); read here without importing that lib (it loads
 *  src/proc-identity.js, which a tree copied without src/ cannot). Off the road a grace is its own. */
function rootedGrace(ms) { const road = globalThis[Symbol.for('vibespace.signal-road')]; const g = Math.max(0, Number(ms) || 0); return road && road.end ? Math.min(g, Math.max(0, road.end - Date.now() - 1500)) : g; }

/** The env names a vibespace-device daemon takes its root from (src/agentd/agentd.js ROOT: VIBESPACE_DEVICE_ROOT, else
 *  VIBESPACE_AGENTD_ROOT, else ~/.vibespace/agentd under HOME) — both kept by agent-env.js daemonEnv across a re-exec. */
export const DAEMON_ROOT_ENV = Object.freeze(['VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT']);
/** A daemon's argv (the bundle it runs) and its comm (vibespace-device, cut to 15 bytes by the kernel) — exported so a suite that
 *  ends a daemon by its own pid judges it by THIS rule, never a copy (B-b403 cure 3). */
export const DAEMON_ARGV = /(?:^|\/)(?:vibespace-)?agentd\.js$/;
export const DAEMON_COMM = 'vibespace-devic';
/** B-442c (2026-10-02, the 16:23 OOM): END THE DAEMON(S) OF ONE DAEMON ROOT, MID-RUN — and nothing else its server started
 *  (a suite restarting its server over a fresh daemon keeps its dtach sessions). A daemon = a process whose
 *  VIBESPACE_DEVICE_ROOT / VIBESPACE_AGENTD_ROOT lies in `root` AND that is one (comm `vibespace-devic…`, or an argv
 *  naming an agentd bundle: a re-exec child before it renames itself). The root's pid FILE is not read (主开发 r6091 M2: a number
 *  from a file is no identity, a name no root). The pid file ALONE is what test-restore-liveness trusted: a self-upgrade spawns the NEW daemon before it writes
 *  its pid, so a kill in that window ended the old pid, the suite then deleted the root, and the orphan — its
 *  bundle gone — grew to 45.7 GB. Two passes, `settleMs` apart: a re-exec forked between the scan and the kill is
 *  caught by the second. Synchronous (an 'exit' handler may call it); returns the pids signalled. */
export function endDaemonsOf(root, opts = {}) { return endDaemonIdsOf(root, opts).map((x) => x.pid); }
/** endDaemonsOf's own road, BY IDENTITY (主开发 r5980 / r6091 M2): each daemon's start time is read before it is judged and again at
 *  the signal; the root's pid FILE is not read at all (a number from a file is no identity — the agent's state/agentd.pid and
 *  agentd.lock hold its pid only, no start). r7906: born since the run; then the daemon's SHAPE (daemonNamed); then a tie that needs
 *  no environment (its working folder or its script under the root) ends it with nothing opened; else only a daemon of this run's
 *  LINEAGE has its environment read for the root's mark. r7914 (the coordinator's ruling): a shape with no tie and no lineage is
 *  LEFT AND SAID — its environment is never opened (on the hub box it is a person's own device agent). */
function endDaemonIdsOf(root, { signal = 'SIGKILL', procRoot = '/proc', passes = 2, settleMs = 150, since = null, self = process.pid } = {}) {
  const PI = rootedEndJudge('endDaemonsOf');
  const r = path.resolve(String(root || ''));
  if (!r || r === '/' || !r.startsWith('/tmp/')) throw new Error(`endDaemonsOf(): refusing root ${JSON.stringify(root)} (a /tmp scratch dir only)`);
  const hit = new Map(); // pid → its identity
  const leftSaid = new Set();   // r7914: a daemon's shape nothing ties to this root — said once (pid:start), left
  const from = since != null ? Number(since) : rootSince(r, { procRoot, self });   // r7706 (1)
  if (from == null) { try { process.stderr.write(`scratch: endDaemonsOf(): this run's own start could not be read — no daemon of ${r} judged, nothing signalled (r7906)\n`); } catch { } return []; }
  const end = (id) => { if (id && id.pid > 0 && id.pid !== process.pid && !hit.has(id.pid) && PI.signalIdentity(id, signal, { procRoot }).ok) hit.set(id.pid, id); };
  // 主开发 r6091 M2: no branch for the root's pid FILE — a number read from a file is never an identity, and a name is no root (a real
  // hub's own device daemon carries that name): the rooted scan (daemonIdsOf) finds every daemon of this root, by its own mark AND its name
  for (let k = 0; k < passes; k++) {
    if (k) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, settleMs);
    const left = [];
    for (const id of daemonIdsOf(r, { procRoot, since: from, self, PI, left })) end(id);
    for (const { pid, starttime } of left) {   // r7914 (the coordinator's ruling): LEFT AND SAID, its environment never opened
      if (leftSaid.has(`${pid}:${starttime}`)) continue;
      leftSaid.add(`${pid}:${starttime}`); let comm = '?'; try { comm = fs.readFileSync(`${procRoot}/${pid}/comm`, 'utf8').trim() || '?'; } catch { }
      // 主开发 r10769: the line also says ITS PARENT and ITS START AGAINST THIS RUN's START, from its stat line (field 4, and field 22 in the
      // stat clock, USER_HZ 100, against `from` = this run's own start less 2 ticks) — never its environment, never its command line
      let ppid = '?'; try { const st = fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1'); ppid = st.slice(st.lastIndexOf(')') + 2).split(' ')[1] || '?'; } catch { }
      const bornS = Number.isFinite(Number(starttime)) ? ((Number(starttime) - (from + 2)) / 100).toFixed(2) : '?';
      try { process.stderr.write(`scratch: endDaemonsOf(): left pid ${pid} (${comm}) alone — the device daemon's shape, but nothing this run holds ties it to ${r} (no lineage, no birth record under it names it, neither its working folder nor its script inside): its environment was never opened, nothing signalled (r7914); its parent pid ${ppid}, born ${bornS} s after this run's start (its stat line)\n`); } catch { }
    }
  }
  return [...hit.values()];
}
/** r8020 (1): endDaemonsOf's ONE PASS as a LISTING, PURE over `procRoot` (a stand-in table in the legs, as rootedIdsOf — it signals nothing).
 *  → the identities that pass ends: born since `since`; then the ONE process an agent's own birth record under the root names (nothing
 *  of it opened); then the daemon's SHAPE (daemonNamed) with a tie that needs no environment (its working folder or its script under the
 *  root, nothing opened); else only a daemon of this run's LINEAGE has its environment read for the root's mark. A shape with no tie, no
 *  record and no lineage is pushed to `left` ({pid, starttime}: the ender says it) — its environment never opened (r7914). */
export function daemonIdsOf(root, { procRoot = '/proc', since = 0, self = process.pid, PI = null, left = null } = {}) {
  const J = PI || rootedEndJudge('daemonIdsOf');
  const r = path.resolve(String(root || ''));
  const rReal = realOf(r), under = (x) => insideRoot(x, rReal);   // r8010: the ONE tie rule — by path segments, through no link
  const out = [];
  let pids = []; try { pids = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { return out; }
  const born = new Map();   // r7906: pid → {id, ppid} of every process born since the run (stat files only)
  for (const pid of pids) {
    const id = J.identityOf(pid, { procRoot }); if (!id) continue; // its start time, read BEFORE the judgment
    if (!(Number(id.starttime) >= Number(since))) continue;   // r7706 (1): born before the root — nothing more of it is read
    let ppid = 0, state = ''; try { const st = String(fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1')), f = st.slice(st.lastIndexOf(')') + 2).split(' '); state = f[0]; ppid = Number(f[1]) || 0; } catch { }
    if (state === 'Z') continue;   // it has ended, and only its parent has not collected it yet: no daemon any more, as endDaemonsAndWait (below) counts it. Its folder is gone with it, so the next root's pass took one of this run's own for a stranger's (test-restore-liveness r10939 (a), on a busy machine)
    born.set(pid, { id, ppid });
  }
  const leads = (q0) => { for (let q = q0, n = 0; q > 1 && n < 64; n++) { if (q === self) return true; const b = born.get(q); if (!b) return false; q = b.ppid; } return false; };
  const births = born.size ? birthRecordsUnder(r, { procRoot, PI: J }) : new Set();   // r8020 (1): the agent's own birth records under the root
  for (const [pid, { id, ppid }] of born) {
    if (births.has(`${pid}:${id.starttime}`)) { out.push(id); continue; }   // r8020 (1): the ONE process a birth record names — nothing of it opened
    if (!daemonNamed(pid, procRoot)) continue;   // r7906: the daemon's SHAPE first — an editor or a shell command naming the bundle is no daemon
    let cwd = ''; try { cwd = cwdTarget(fs.readlinkSync(`${procRoot}/${pid}/cwd`)); } catch { }   // r8010 (2): past the kernel's «(deleted)»
    let argv = []; try { argv = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch { }
    if (under(cwd) || (argv.length > 1 && under(argv[1]))) { out.push(id); continue; }   // r7906: tied by its working folder or its script — nothing opened
    if (!leads(ppid)) { if (left) left.push({ pid, starttime: id.starttime }); continue; }   // r7914: only its environment could tie it — left (said by the ender), never opened
    let env; try { env = fs.readFileSync(`${procRoot}/${pid}/environ`, 'utf8').split('\0'); } catch { continue; }   // a daemon of this run's lineage
    if (DAEMON_ROOT_ENV.some((n) => under((env.find((kv) => kv.startsWith(n + '=')) || '').slice(n.length + 1)))) out.push(id);
  }
  return out;
}

/** mirror-green-217 (the 2.369.217 Actions red, ENOTEMPTY rmdir of agentd/state): END a daemon root's daemon(s) AND WAIT
 *  until each is gone — only then may the caller delete the root. The daemon's SIGTERM handler appends "SIGTERM — exiting"
 *  to <root>/state/agentd.log, so an rmSync racing that exit re-creates the file between rimraf's unlink and its rmdir.
 *  Gone = no /proc entry, or a zombie (state Z: every fd closed — a daemon this process spawned stays one while this
 *  synchronous wait holds the loop that would reap it). Bounded: SIGKILL at `timeoutMs`, then the same wait. Synchronous
 *  (an 'exit' handler may call it); returns { pids, gone, killed }. */
export function endDaemonsAndWait(root, { signal = 'SIGTERM', timeoutMs = 5000, pollMs = 10, procRoot = '/proc' } = {}) {
  const goneOne = (pid) => { try { return fs.readFileSync(`${procRoot}/${pid}/stat`, 'utf8').replace(/^.*\) /s, '')[0] === 'Z'; } catch { return true; } };
  const waitGone = (pids) => {
    const until = Date.now() + timeoutMs;
    while (!pids.every(goneOne) && Date.now() < until) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, pollMs);
    return pids.every(goneOne);
  };
  const ids = endDaemonIdsOf(root, { signal, procRoot }), pids = ids.map((x) => x.pid);
  const PI = rootedEndJudge('endDaemonsAndWait');
  let killed = false;
  if (!waitGone(pids)) { killed = true; for (const id of ids) PI.signalIdentity(id, 'SIGKILL', { procRoot }); } // the same identities, read again at the signal (主开发 r5980)
  return { pids, gone: waitGone(pids), killed };
}

/** The ambient vendor credentials a REAL agent CLI would bill against instead
 *  of the login the leg means to use (B-5f0b, the 2.369.69 lesson): a fake
 *  CODEX_HOME / HOME removes the LOGIN, never an env key — a leaked
 *  OPENAI_API_KEY / CODEX_API_KEY lets a real `codex app-server`'s own idle
 *  drain run a billed turn, and ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN
 *  outrank the oat/subscription a claude leg seeds. */
export const VENDOR_KEY_ENV = Object.freeze(['OPENAI_API_KEY', 'CODEX_API_KEY', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN']);

/** A copy of `env` without VENDOR_KEY_ENV — every spawn of a REAL claude /
 *  codex / opencode in a suite goes through this (test-architecture §50). */
export function withoutVendorKeys(env = process.env) {
  const out = { ...env };
  for (const k of VENDOR_KEY_ENV) delete out[k];
  return out;
}

/** STOP A WRAPPER, THEN REMOVE ITS SCRATCH DIR — in that order (2.369.172 r1,
 *  the Actions mirror's red on test-codex-p2-client: `ENOTEMPTY: directory not
 *  empty, rmdir /tmp/vs-cxfork-…`). Since 2.369.172 every wrapper answers
 *  SIGTERM/SIGHUP/SIGINT with a synchronous record — the meta first, then the
 *  buffer, then a log line (`appendFileSync` CREATES chat-wrapper.log /
 *  codex-chat-wrapper.log when it is absent) — so a suite that kills the wrapper
 *  and calls `rmSync(dir)` in the same tick races that append: on the 2-vCPU
 *  runner the log file landed between rmSync's listing and its rmdir. Four fast
 *  suites had exactly that shape (no exit wait at all); this is the ONE idiom.
 *  Waits for the child's exit (SIGKILL after `graceMs`), then removes the dir
 *  with retries. Safe on a child that already exited. */
export async function stopWrapper(child, { dir = null, graceMs = 3000 } = {}) {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = new Promise((resolve) => child.once('exit', resolve));
    try { child.kill('SIGTERM'); } catch { }
    const t = setTimeout(() => { try { child.kill('SIGKILL'); } catch { } }, graceMs);
    await exited;
    clearTimeout(t);
  }
  if (dir) { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
}

/** THE HOSTED RUNNER'S FACE (ci358-reds — the 2.369.358 mirror red on test-chat-scroll and test-artifacts-handover-ui, both
 *  green here; desktop-small's .358 hotfix measured the same): the Actions runner's sans-serif is DejaVu Sans, this box's is
 *  not, and a layout a face can tip (a paragraph's wrap, a chip's width) went red there only. A chrome suite whose legs
 *  measure such a layout runs as FONT LEGS: `dejavu` — its Chrome under a scratch fontconfig naming only the dirs the runner
 *  has (DejaVu, Liberation, Noto CJK, the colour emoji face; the system conf.d still applies) — then `box`, the box's own
 *  face, never run where that IS DejaVu Sans (the runner). `--font dejavu|box` runs one leg; without it the suite runs each
 *  leg as a child (runFontLegs) and fails if one does. A box without the DejaVu dir runs `box` alone and says so. */
export const RUNNER_FONT_DIRS = Object.freeze(['/usr/share/fonts/truetype/dejavu', '/usr/share/fonts/truetype/liberation', '/usr/share/fonts/opentype/noto']);
const EMOJI_FACE = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'; // linked alone: its dir also holds Noto Sans, which would be the sans-serif
/** The face this box's fontconfig answers for sans-serif ('' when fc-match is missing). */
export function boxSans() { try { return execFileSync('fc-match', ['-f', '%{family}', 'sans-serif'], { encoding: 'utf8', timeout: 10000 }).trim(); } catch { return ''; } }
/** The legs this box runs: ['dejavu', 'box'] | ['dejavu'] (the box IS DejaVu) | ['box'] (no DejaVu dir). */
export function fontLegs() {
  if (!fs.existsSync(path.join(RUNNER_FONT_DIRS[0], 'DejaVuSans.ttf'))) return ['box'];
  return /^DejaVu Sans(,|$)/.test(boxSans()) ? ['dejavu'] : ['dejavu', 'box'];
}
/** The `dejavu` leg's Chrome env: { FONTCONFIG_FILE } of a fontconfig written under `dir` (the suite removes `dir`). */
export function runnerFontEnv(dir) {
  const emoji = path.join(dir, 'emoji');
  fs.mkdirSync(emoji, { recursive: true });
  if (fs.existsSync(EMOJI_FACE)) { try { fs.symlinkSync(EMOJI_FACE, path.join(emoji, path.basename(EMOJI_FACE))); } catch { } }
  const file = path.join(dir, 'fonts.conf');
  fs.writeFileSync(file, `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n${[...RUNNER_FONT_DIRS, emoji].map((d) => `  <dir>${d}</dir>\n`).join('')}  <cachedir>${path.join(dir, 'cache')}</cachedir>\n  <include ignore_missing="yes">/etc/fonts/conf.d</include>\n</fontconfig>\n`);
  return { FONTCONFIG_FILE: file };
}
/** Run `script` once per font leg (`--font <leg>` appended), output inherited; the exit code is the first failing leg's. */
export function runFontLegs(script, argv = process.argv.slice(2)) {
  let code = 0;
  for (const leg of fontLegs()) {
    console.log(`── font leg ${leg}${leg === 'dejavu' ? " (the hosted runner's sans-serif, a scratch fontconfig)" : ` (this box's own: ${boxSans() || '?'})`} ──`);
    const r = spawnSync(process.execPath, [script, ...argv, '--font', leg], { stdio: 'inherit', env: process.env });
    if (r.status !== 0 && !code) code = r.status || 1;
  }
  return code;
}
/** The face Chrome drew `selector`'s text in (CSS.getPlatformFontsForNode — the most glyphs), or null; `cdp(method, params)`.
 *  The LAST match first: an element content-visibility skips has drawn nothing (an empty font list). */
export async function drawnFace(cdp, selector) {
  try {
    await cdp('DOM.enable'); await cdp('CSS.enable');
    const { root } = await cdp('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
    for (const nodeId of [...(nodeIds || [])].reverse().slice(0, 20)) {
      const { fonts } = await cdp('CSS.getPlatformFontsForNode', { nodeId });
      const top = [...(fonts || [])].sort((a, b) => b.glyphCount - a.glyphCount)[0];
      if (top?.familyName) return top.familyName;
    }
    return null;
  } catch { return null; }
}

const askClockModule = () => { try { return require('./cdp-ask-clock.cjs'); } catch { return null; } };   // null: a scratch tree that copies this file alone. At the line's head, where the gate's reader of a bare import finds what this file loads (ci.mjs bareLoads)
/** THE ASKS' CLOCK (主开发 r17704 / r17707, scripts/cdp-ask-clock.cjs — its laws stand there): a suite that asks a browser something, gets no answer and
 *  then does nothing more for four minutes is looked at. Its page answers a small ask ⇒ one line, nothing is red. It does not ⇒ the suite ends red, and
 *  its last line says who stood still, the page or the browser. Laid here because this is every suite's first import: 251 suites waited for their
 *  browser's answers with no end. A suite that speaks of no browser, and whose twin (the suite it takes its legs from) speaks of none, gets no clock
 *  and does not load the ws package. VS_ASK_LOOK_MS (a leg's own) shortens the four minutes. */
export const ASK_CLOCK = (() => {
  if (!IS_SUITE) return null;
  const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const C = askClockModule(); if (!C) return null;
  if (!C.underClock(read(process.argv[1]), (name) => read(path.join(path.dirname(process.argv[1]), name)))) return null;
  let WS = null; try { WS = require('ws'); } catch { /* a tree without its packages: node's own socket alone */ }
  const look = Number(process.env.VS_ASK_LOOK_MS) || 0;
  return C.installAskClock({ WS, ...(look > 0 ? { lookMs: look, ownMs: Math.min(C.OWN_MS, look) } : {}) });
})();
