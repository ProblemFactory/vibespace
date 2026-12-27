#!/usr/bin/env node
// test-browser-propose-chrome — A REFUSED SIGN-IN BECOMES ONE PROPOSAL, on a real page (lane browser-propose; the owner,
// 2026-09-30: the agent PROPOSES, the user decides; D31 stands). lane engine-spi-egress L3 (主开发's D1 / D5): the
// anti-bot backend left the core with every plan that switched a browser — the proposal now offers nothing, and its card
// says the one sentence that is true with or without a browser plugin.
//
// A THROWAWAY server in a git worktree (own data/, a scratch HOME whose ~/.agent-browser/browsers links the real
// browsers dir) + headless chrome over raw CDP. A stub `claude` runs behind the REAL chat-wrapper through the REAL create
// path; on the user's turn it runs the SHIPPED data/bin/vibespace-browser: `open` of a LOCAL fixture page that reads like
// Google's refusal (its title + its /signin/rejected path — never the real site: the host is `signin.test`, mapped to
// 127.0.0.1 by the chromium config's host-resolver-rules), then `blocked --tier 2`.
//   ① the agent's own chromium browser opened the page with the AUTOMATION FLAG (step 1, production shape): the page's
//      beacon reads navigator.webdriver = false
//   ② ONE proposal card appears AT THE CLAIM'S POSITION (after the agent's Bash card, before its closing words): the
//      claim, then D5's sentence — no plan, no Approve, no Reject; ONE For-you NOTICE carrying the same words
//   ③ the phone (390 px): the card fits — nothing wider than the screen, its sentence wraps
//   ④ an agent's bearer on Approve ⇒ 403 agent_forbidden; the user's Approve ⇒ 409 proposal_unavailable; nothing moved
//   ⑤ a reload draws the same card from the keeper's record (unavailable, still no buttons); the For-you popup row shows
//      the sentence and offers no Approve
//   ⑥ row B-4112: a conversation's own browser RUNNING AT THE HUB's UPDATE (started without the WebMCP pair) is the same Chrome after
//      it, its page and typed text standing; CONTROL: the pair set by hand on the same command starts another Chrome
//   ⑦ row B-8656: a chat whose browser has two tabs is cleared: the driver, its socket folder, its Chrome and both page instances are the
//      ones of before, a command of the new conversation reaches them, and the conversation before, opened again, has a browser of its own
// SKIPs by name: no chrome / dtach (everything); no real agent-browser (①, ⑥ and ⑦). VS_SHOT_DIR=<dir> keeps the screenshots. ~60 s without ⑦.
import { execSync, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, realClicker, CHROME_STORE, CHROME_QUIET, DRIVER, DRIVER_LEFT_ALONE, REHOMED, driverArgs, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { endIds, procIds } from './lib/ends-by-identity.mjs'; // 主开发 r5980 / r6091 (a): a suite signals a process only by its pid AND its start time
import { verdictOf, gateOf } from './lib/check.mjs';
import { createHeld, holdBrowserRecords, holdSocketDaemons, holdAgentBirth, endHeld, verdict, verdictJudged, tiedUnder, REAL_PROC, heldTable, socketPlaces, ownProcesses } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9638): the end holds what the run starts
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';   // ⑥: hub 1 is a copy of the keeper that does not stamp a launch
import { anchored } from './scratch.mjs';
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const V = require('../src/browser-verbs.js');
const SW = require('../src/browser-switch.js');
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — a chat session cannot be created here'); process.exit(0); }
let failed = 0, passed = 0, skipped = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : ''}`); } return !!c; };
const skip = (n) => { skipped++; console.log(`  ⊘ SKIP ${n}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── what this machine has ──
const isShim = (p) => { try { return /vibespace-browser/.test(fs.readFileSync(p, 'utf8').slice(0, 4096)); } catch { return false; } };
// THE DRIVER BY THE RUNNER'S VARIABLE ONLY (主开发 r3062, the law of r2095): the one program VS_AGENT_BROWSER_BIN names, as
// scratch.mjs's door linked it into this run's own folder — re-homed (its own bin folder, on the PATH the re-home built) or
// left alone (a folder of its own, first on PATH). With no name there is none: a driver on a person's PATH is never picked up.
const namedDriver = () => {
  if (DRIVER_LEFT_ALONE && DRIVER_LEFT_ALONE.dir) return path.join(DRIVER_LEFT_ALONE.dir, DRIVER.name);
  if (REHOMED && Array.isArray(REHOMED.linked) && REHOMED.linked.includes(DRIVER.name)) { try { return require('../src/browser-facts.js').binaryResolver(DRIVER.name, process.env)(); } catch { return null; } }
  return null;
};
// the product's OWN resolver is exercised over a PATH of this suite's own: a scratch folder holding ONE link, to the named driver
// (made here, removed at exit), and that folder first on the hub's PATH, so the browser the leg judges is the named driver's
const NAMED = namedDriver();
const OWN_DRV = NAMED ? scratch('bprop-chrome-drv') : null;
if (OWN_DRV) { fs.rmSync(OWN_DRV, { recursive: true, force: true }); fs.mkdirSync(OWN_DRV, { recursive: true }); let real = NAMED; try { real = fs.realpathSync(NAMED); } catch { } fs.symlinkSync(real, path.join(OWN_DRV, DRIVER.name)); process.on('exit', () => { try { fs.rmSync(OWN_DRV, { recursive: true, force: true }); } catch { } }); }
const realAb = OWN_DRV ? V.resolveRealBinary({ PATH: OWN_DRV, exists: (p) => fs.existsSync(p), isShim }) : { ok: false, error: `${DRIVER.skip} the run named none (the product's resolver is never handed a person's PATH)` };
const HUB_PATH = OWN_DRV ? OWN_DRV + path.delimiter + (process.env.PATH || '') : (process.env.PATH || '');   // the named driver first on the hub's PATH; with no name, the PATH as before
console.log(`machine: agent-browser ${realAb.ok ? realAb.path : 'absent'}`);

// ── scratch roots ──
const [PORT, CDP_PORT, PAGE_PORT] = await freePorts(3);
const wt = scratch('bprop-chrome-wt');
const fakeHome = scratchHome('bprop-chrome-home', fs);
// B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
// vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
// names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
const RUN_TMP = path.join(fakeHome, 'tmp'), RUN_XDG = path.join(fakeHome, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
// B-1279 (主开发 r9726, with lane bl-tests-chrome): the wrapper scrubs the environment it is handed (the runner's by default) and hands the runtime folder it is given (RUN_XDG by default) — the hub's start hands lane bl-tests-chrome's HUB_BASE_ENV and its own runtime folder where both stand
const oneScrub = (own = null, base = process.env, xdg = RUN_XDG) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(base).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, fakeHome], tmp: RUN_TMP, xdg, ...(own ? { home: own } : {}) });
const stubDir = scratch('bprop-chrome-stub');
fs.rmSync(stubDir, { recursive: true, force: true });
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
fs.mkdirSync(CWD, { recursive: true });
const SID = 'b9a90000-0000-4000-8000-00000000b9a9';
const HOST = 'signin.test';
const CWD7 = path.join(fakeHome, 'cleared'), PLAN = (n) => `http://${HOST}:${PAGE_PORT}/stand?p=${n}`; fs.mkdirSync(CWD7, { recursive: true });
/** ⑦: what the person says in that chat, and the browser commands its program runs for it */
const TURNS7 = [['p1', 'open the two plans', [['open', PLAN('one')], ['fill', '#t', 'planks'], ['tab', 'new', PLAN('two')], ['wait', '--load', 'load'], ['fill', '#t', 'rope']]], ['p2', 'look at them again', [['tab', 'list'], ['fill', '#t', 'rope and nails']]], ['p3', 'open a plan of your own', [['open', PLAN('own')], ['tab', 'list']]]];
const REJECTED = `http://${HOST}:${PAGE_PORT}/v3/signin/rejected?TL=AInv3nt3d0x`;
const SIGNIN = `http://${HOST}:${PAGE_PORT}/v3/signin/identifier?TL=AInv3nt3d0y`;
// the agent-browser home: the real browsers dir linked (nothing downloaded), the fixture host mapped to loopback for chromium
fs.mkdirSync(path.join(fakeHome, '.agent-browser'), { recursive: true });
const realBrowsers = path.join(os.homedir(), '.agent-browser', 'browsers'); // the INSTALLED browser, read-only use (test-browser-live's rule): $HOME is the suite's home — never the passwd entry (verify r6: a pinned HOME must be the whole reach; test-architecture §68 census)
if (fs.existsSync(realBrowsers)) fs.symlinkSync(realBrowsers, path.join(fakeHome, '.agent-browser', 'browsers'));
fs.writeFileSync(path.join(fakeHome, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox') }));

// ── the LOCAL fixture page (never a vendor site): a title + a path that read like Google's refusal, and a beacon ──
const hits = [], beats = [];
const pageSrv = http.createServer((req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || HOST}`);
  // ⑥ (row B-4112): a page that stands — an id made at its load and its field's text, told every 400 ms; kept apart from `hits`
  if (u.pathname === '/beat') { beats.push({ at: Date.now(), id: u.searchParams.get('id') || '', v: u.searchParams.get('v') || '' }); res.writeHead(204); res.end(); return; }
  if (u.pathname === '/stand') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>A form</title><input id=t><script>const id = Math.random().toString(36).slice(2); const beat = () => fetch(\'/beat?id=\' + id + \'&v=\' + encodeURIComponent(document.getElementById(\'t\').value)).catch(() => {}); beat(); setInterval(beat, 400);</script>'); return; }
  hits.push({ at: Date.now(), path: u.pathname, host: String(req.headers.host || ''), wd: u.searchParams.get('wd'), p: u.searchParams.get('p') || '', mc: u.searchParams.get('mc'), t: u.searchParams.get('t') || '', ua: u.searchParams.get('ua') || '', via: String(req.headers['proxy-connection'] || req.headers.via || '') });
  if (u.pathname === '/beacon') { res.writeHead(204); res.end(); return; }
  const title = /\/signin\/rejected/.test(u.pathname) ? 'This browser or app may not be secure' : 'Sign in';
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(`<!doctype html><title>${title}</title><p>${title}</p><script>const mc = () => [...new Set([navigator, Navigator.prototype, document, Document.prototype, window].flatMap((o) => Object.getOwnPropertyNames(o)))].filter((n) => /modelcontext|webmcp/i.test(n)).sort().join(','); const b = (t) => fetch('/beacon?wd=' + navigator.webdriver + '&p=' + encodeURIComponent(location.pathname) + '&t=' + t + '&mc=' + encodeURIComponent(mc()) + '&ua=' + encodeURIComponent(navigator.userAgent)); b('load'); setTimeout(() => b('late'), 1000);</script>`);
});
await new Promise((r) => pageSrv.listen(PAGE_PORT, '127.0.0.1', r));

// ── the worktree (the working src/ + a built public/ overlaid, the shipped data/bin) ──
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const CLI = path.join(wt, 'data', 'bin', 'vibespace-browser');
// the shipped CLI reads the ACCOUNT's home off its passwd entry — the scratch HOME stands in for it through a preload
const PW = path.join(stubDir, 'passwd.cjs');
fs.writeFileSync(PW, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(fakeHome)} });\n`);

// ── the stub CLI ──
const CMD = `vibespace-browser open '${REJECTED}'; vibespace-browser blocked --url '${SIGNIN}' --why sign-in-refused --tier 2`;
const stubPath = path.join(stubDir, 'claude');
const TRANSCRIPT = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), SID + '.jsonl');
fs.mkdirSync(path.dirname(TRANSCRIPT), { recursive: true });
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const { execFile } = require('child_process');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
fs.writeFileSync(${JSON.stringify(stubDir)} + '/env-' + process.pid + '.json', JSON.stringify(process.env));
const CLI = ${JSON.stringify(CLI)}, PW = ${JSON.stringify(PW)}, path = require('path'), newId = () => require('crypto').randomUUID(), apart = path.basename(process.cwd()) === 'cleared';   // ⑦: a chat of its own, whose program begins a conversation, goes on with the one it is asked for, or is cleared
const CWD = apart ? ${JSON.stringify(CWD7)} : ${JSON.stringify(CWD)}, TR = () => path.join(${JSON.stringify(path.join(fakeHome, '.claude', 'projects'))}, CWD.replace(/[/._]/g, '-'), SID + '.jsonl');
let SID = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : apart ? newId() : ${JSON.stringify(SID)}; fs.mkdirSync(path.dirname(TR()), { recursive: true });
let n = 0, parent = null; const U = () => 'bp-' + process.pid + '-' + (++n);
const usage = { input_tokens: 1, output_tokens: 1 };
const out = (o) => process.stdout.write(JSON.stringify({ ...o, session_id: SID }) + '\\n');
const both = (o) => { const uuid = U(); const rec = { ...o, uuid, parentUuid: parent, timestamp: new Date().toISOString(), sessionId: SID, cwd: CWD, isSidechain: false, userType: 'external', version: '2.1.281' }; parent = uuid; fs.appendFileSync(TR(), JSON.stringify(rec) + '\\n'); out({ ...o, uuid }); };
const run = (argv) => new Promise((res) => execFile(process.execPath, ['--require', PW, CLI, ...argv], { env: process.env, cwd: CWD, timeout: 90000 }, (e, so, se) => res(String(so || '') + String(se || ''))));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const begins = () => out({ type: 'system', subtype: 'init', model: 'claude-fable-5', cwd: CWD, tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.281', uuid: U() }); begins();
/** a /clear, as Claude Code 2.1.358 prints it (measured): its own line under the id that is left, the first line of the next one, and a result of no turn */
const clears = () => { const next = newId(); out({ type: 'conversation_reset', new_conversation_id: next, trigger: 'clear', uuid: newId(), timestamp: new Date().toISOString() }); SID = next; parent = null; begins(); out({ type: 'result', subtype: 'success', is_error: false, num_turns: 0, result: '', total_cost_usd: 0, uuid: U() }); };
async function toolTurn(k, prompt, command, argvs, text) {
  both({ type: 'user', message: { role: 'user', content: prompt } });
  await wait(250);
  const tid = 'toolu_bp' + k;
  both({ type: 'assistant', message: { id: 'msg_bp' + k + 'a', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'browser' } }], stop_reason: 'tool_use', usage } });
  await wait(300);
  let log = '';
  for (const a of argvs) log += await run(a);
  // 主开发 r14640 (the hosted first try of 2.369.453's first dry tip): the turns file is written HERE — before the tool's result and
  // the closing words — so the words on the page imply the file by construction (it was appended last, after the result line, and the
  // leg read it the instant the words stood: a loaded runner showed the words with no file yet)
  fs.appendFileSync(${JSON.stringify(stubDir)} + '/turns.log', k + ' ' + log.replace(/\\n/g, ' | ') + '\\n');
  await wait(300);
  both({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: log.slice(0, 4000) || '(no output)', is_error: false }] } });
  await wait(250);
  both({ type: 'assistant', message: { id: 'msg_bp' + k + 'b', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }], stop_reason: 'end_turn', usage } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, num_turns: 1, result: text, total_cost_usd: 0, usage, uuid: U() });
}
let buf = '', chain = Promise.resolve();
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m || m.type !== 'user') continue;
    if (apart && JSON.stringify(m.message || '').includes('"/clear"')) { chain = chain.then(clears); continue; }
    const turn = apart && ${JSON.stringify(TURNS7)}.find((t) => JSON.stringify(m.message || '').includes(t[1])); if (turn) chain = chain.then(() => toolTurn(turn[0], turn[1], 'vibespace-browser ' + turn[2].map((a) => a[0]).join(', '), turn[2], 'Done.'));
    if (/sign in to the portal/.test(JSON.stringify(m.message || ''))) chain = chain.then(() => toolTurn(1, 'sign in to the portal', ${JSON.stringify(CMD)},
      [['open', ${JSON.stringify(REJECTED)}], ['blocked', '--url', ${JSON.stringify(SIGNIN)}, '--why', 'sign-in-refused', '--evidence', 'the page says: This browser or app may not be secure', '--tier', '2']], 'The site refused this browser — I told you on the card in the chat.'));
  }
});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

let srv = null;
const LOG = path.join(stubDir, 'server.log');
// r9693: the hub is never handed ANOTHER agent's root — the two names the device agent reads before its home are dropped from the hub's
// environment, so its agent's root is <the suite's own home>/.vibespace/agentd; the end reads the same environment
const AGENT_ROOT_NAMES = ['VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT'];
// r9727 (1) (row 2783: the hub's driver daemon put its socket under the RUNNER's runtime folder, outside the suite's roots, and the end left
// it): THE HUB IS HANDED A RUNTIME FOLDER UNDER THE SUITE's OWN ROOT, so every daemon its keeper starts keeps its socket where the end can
// prove it. A start that converts this hub to the one scrub keeps the same folder (and the two root names dropped); the leg after the
// hub's first answer reads it under the run's roots
const HUB_RUN_DIR = path.join(fakeHome, 'run'); fs.mkdirSync(HUB_RUN_DIR, { recursive: true, mode: 0o700 });
const HUB_BASE_ENV = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !AGENT_ROOT_NAMES.includes(k))), XDG_RUNTIME_DIR: HUB_RUN_DIR };
const startServer = () => { const fd = fs.openSync(LOG, 'a'); srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...oneScrub(null, HUB_BASE_ENV, HUB_BASE_ENV.XDG_RUNTIME_DIR), ...VNC_ENV, PATH: HUB_PATH, PORT: String(PORT), HOST: '127.0.0.1', HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }, stdio: ['ignore', fd, fd] }); fs.closeSync(fd); };
const waitServer = async () => { for (let i = 0; i < 160; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
startServer();
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { env: oneScrub(path.join(fakeHome, 'chrome-home')), stdio: 'ignore' });
// B-1279 (主开发 r9638; box rows 2715 and 2768 read green and each left TWO processes standing: the hub's own device agent and one driver
// daemon — neither carries a scratch path in its command line, which the pattern end below reads): THE END HOLDS WHAT THE RUN STARTS
// (record 3340's form, scripts/lib/keeper-record-ends.mjs): the hub's device agent by its OWN birth record (<root>/state/agentd.birth, the
// root by the agent's own rule, held only under the run's own roots: holdAgentBirth, r9693), the hub keeper's records (the worktree's data folder), each driver daemon whose own socket stands under the
// run's roots (the driver's own answer), the suite's own hub and Chrome with their children read now — all ended by identity; then the
// verdict «stood after it: nought» as the suite's own last leg
const held = createHeld({ say: (m) => console.error(`  ${m}`) });
const END_ROOTS = [wt, fakeHome, stubDir];
const UPD_DATA = path.join(stubDir, 'upd-data');   // ⑥'s own store (two hub lives of this process), under the run's root: read by the end as the hub's
let endDone = null;
function theEnd() {
  if (endDone) return endDone;
  try { holdAgentBirth(held, { env: { ...HUB_BASE_ENV, HOME: fakeHome }, roots: END_ROOTS.filter((r) => fs.existsSync(r)) }); } catch (e) { console.error(`  the end's read of the device agent's birth: ${e && e.message}`); }   // r9693: held only where its root lies under the run's own roots
  try { for (const dd of [path.join(wt, 'data'), UPD_DATA]) if (fs.existsSync(path.join(dd, 'browser-profiles.json'))) holdBrowserRecords(held, END_ROOTS, [dd]); } catch (e) { console.error(`  the end's read of the keeper's records: ${e && e.message}`); }
  try { if (realAb.ok) holdSocketDaemons(held, { bin: realAb.path, env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: fakeHome }, roots: END_ROOTS.filter((r) => fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
  for (const c of [srv, chrome]) { if (!c || !(Number(c.pid) > 1) || c.exitCode !== null || c.signalCode !== null) continue; const id = REAL_PROC.idOf(Number(c.pid)); if (id && held.add(id, 'a process the suite started', 'its own spawn')) held.addTree(id, 'a process the suite started', 'its own spawn'); }   // not yet reaped: the pid is still the suite's child
  let ended = { signalled: [], hard: [] }; try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  endDone = { ended, v: verdict(held) };
  return endDone;
}
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { theEnd(); } catch { /* said by its own lines */ }   // B-1279: what the run held, ended by identity, before the rest
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv && srv.kill('SIGKILL'); } catch {}
  try { pageSrv.close(); } catch {}
  // every process this suite caused carries one of these scratch paths (dtach, the wrapper, the stub, the daemons, both Chromes)
  for (const pat of [wt, fakeHome, stubDir]) endIds(procIds((d) => fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').replace(/\0/g, ' ').includes(pat)), 'SIGKILL'); // the pattern end onto the scan and the identity end
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [wt, `${wt}-chrome`, fakeHome, stubDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
check('the worktree server answered', verdictOf(await waitServer()));
check('r9727 (1): the hub\'s runtime folder lies under the run\'s own roots by its own path — its daemons\' sockets are the end\'s to prove', END_ROOTS.some((r) => tiedUnder(String(HUB_BASE_ENV.XDG_RUNTIME_DIR || ''), r)), HUB_BASE_ENV.XDG_RUNTIME_DIR || null);

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {}
  if (!target) await sleep(250);
}
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch {} await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
let lastMiss = null;
// B-4f03 (lane bl-tests-e): the ONE real-click door, scratch.mjs realClicker — measure, wait until it holds still, the point
// proven at press time (a target that moved is re-aimed once), the landing checked; false = no press or a missed one (`.lastMiss` says why).
// The copy's 900 ms pause before its press rides the door's beforePress — written for an Approve, which counts only after it
// sat still ARM_MS (700 ms, src/lib/press-arm.js; verify r1 ④b); the one press through it today is the For-you button. A press
// the door RE-AIMS (the target moved after the pause) is made at once, without a second pause: an armed Approve pressed through
// this wrapper and re-aimed would meet its «just moved» refusal — repeat the pause there before relying on it (B-4f03 reader).
const RC = realClicker({ evalJs, cdp });
const realClick = async (sel) => { const ok = await RC(sel, { beforePress: () => sleep(900) }); if (!ok) lastMiss = RC.lastMiss; return ok; };
const shot = async (name, sel, pad = 6) => {
  const dir = process.env.VS_SHOT_DIR;
  if (!dir) return;
  try {
    const r = sel ? await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const q = e.getBoundingClientRect(); return { x: Math.max(0, q.left - ${pad}), y: Math.max(0, q.top - ${pad}), width: q.width + ${2 * pad}, height: q.height + ${2 * pad}, scale: 1 }; })()`) : null;
    const img = await cdp('Page.captureScreenshot', { format: 'png', ...(r ? { clip: r } : {}), captureBeyondViewport: false });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(img.data, 'base64'));
    console.log(`    (screenshot ${name}.png)`);
  } catch (e) { console.log(`    (screenshot ${name} failed: ${e.message})`); }
};
const api = async (method, p, body, headers = {}) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
const stubToken = () => { for (const f of fs.readdirSync(stubDir).filter((x) => x.startsWith('env-'))) { try { const e = JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); if (e.VIBESPACE_SESSION_TOKEN) return e; } catch {} } return null; };
const VIEW = (sid) => `[...app.sessions.values()].find((v) => v && v.sessionId === ${JSON.stringify(sid)})`;
const CARD = '.chat-browser-proposal';
const cardState = () => evalJs(`(() => { const c = document.querySelector('${CARD}'); if (!c) return null; const txt = (s) => { const e = c.querySelector(s); return e && e.style.display !== 'none' ? e.textContent : ''; }; return { id: c.dataset.proposal, state: c.dataset.state, title: txt('.chat-browser-proposal-title'), claim: txt('.chat-browser-proposal-claim'), plan: [...c.querySelectorAll('.chat-browser-proposal-plan li')].map((l) => l.textContent), none: txt('.chat-browser-proposal-none'), line: txt('.chat-browser-proposal-state'), approve: (() => { const b = c.querySelector('.chat-browser-proposal-approve'); return b && b.offsetParent ? b.textContent : null; })(), reject: (() => { const b = c.querySelector('.chat-browser-proposal-reject'); return b && b.offsetParent ? b.textContent : null; })(), n: document.querySelectorAll('${CARD}').length }; })()`);
const attach = async (sid) => { await evalJs(`app.attachSession(${JSON.stringify(sid)}, 'Portal work', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`); return waitFor(`!!(${VIEW(sid)})?._messageList`, 20000); };

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp(); await sleep(600);

  console.log('setup: a live stub session (the real spawn path)');
  const ws0 = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => ws0.on('open', r));
  const frames = []; ws0.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  ws0.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'bp1', name: 'Portal work' }));
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
  check('a live claude chat session through the real spawn path (stub CLI behind the real wrapper)', !!sid, frames.slice(-3));
  let env = null;
  for (let i = 0; i < 80 && !env; i++) { env = stubToken(); if (!env) await sleep(250); }
  check('the stub has its session token and its browser pairs', !!env && gateOf(/^vsst_/.test(env.VIBESPACE_SESSION_TOKEN)) && verdictOf(/^vs-bk-/.test(env.AGENT_BROWSER_SESSION || '')), env && { tok: !!env.VIBESPACE_SESSION_TOKEN, sess: env.AGENT_BROWSER_SESSION });
  const TOKEN = env && env.VIBESPACE_SESSION_TOKEN;
  for (let i = 0; i < 40; i++) { const r = await api('GET', '/api/active-sessions').catch(() => null); if (r?.body && JSON.stringify(r.body).includes(SID)) break; await sleep(250); }
  check('the chat window attaches', verdictOf(await attach(sid)));
  await sleep(500);

  // ── ① + ② the turn: open the refusal page, file the claim ──
  console.log('① ② the agent opens a page that reads like a sign-in refusal and files `blocked --tier 2` ⇒ ONE card at the claim\'s position');
  await evalJs(`app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(sid)}, text: 'sign in to the portal' }); true`);
  const gotCard = await waitFor(`!!document.querySelector('${CARD}') && [...document.querySelectorAll('.chat-msg')].some((m) => /I told you on the card in the chat/.test(m.textContent))`, 90000);
  const turns = () => (fs.existsSync(path.join(stubDir, 'turns.log')) ? fs.readFileSync(path.join(stubDir, 'turns.log'), 'utf8').slice(0, 3000) : null);
  const tl = turns();
  // r14640 (2): the words stand on the page and the stand-in wrote its turns file BEFORE them — a file missing here did not form (a red by
  // name), never a null read as the judgment's failure
  if (gotCard && tl === null) check('the turn ran — NOT FORMED: the card and the stand-in\'s closing words stand on the page, but its turns file (written before those words) does not — the CLI\'s own words cannot be read', false, { gotCard, turnsFile: 'absent' });
  else check('the turn ran: the CLI opened the page and filed the claim (its proposal offers nothing)', gateOf(gotCard) && verdictOf(/proposal bl-[0-9a-f]{8}: nothing can be offered here/.test(tl || '')), tl);
  if (realAb.ok) {
    const b0 = hits.find((h) => h.path === '/beacon' && h.host.startsWith(HOST));
    check('① the agent\'s own chromium browser reached the fixture page by its name (host-resolver-rules) and its script read navigator.webdriver = false — the AUTOMATION FLAG, in the production shape (rung D\'s spawn config)', !!b0 && b0.wd === 'false', hits.slice(0, 6));
    // r14784: THE CONTROL IS FORMED BY WHAT THE DRIVER REALLY TAKES — the agent's own composition: the CLI's own rule (childEnv) over
    // the environment the agent's CLI ran with (the stand-in records it, env-<pid>.json — the very process.env its CLI calls inherit),
    // with THREE differences: a session name of its own, the pair taken out, and a profile folder of its own (r14836 — the agent's config
    // names its KEPT folder, so a control without its own would share the live agent browser's profile: Chrome's exit 21, PROFILE_IN_USE).
    // A failed step's NOT FORMED carries the DRIVER'S OWN WORDS for it, bounded, sign-ins and addresses masked before the cut.
    // row B-4112 (主开发 r14732 (1); row 3690 placed by the published source, 主开发 r14891): WHAT THE PAIR REMOVES, ON A REAL PAGE. The
    // fixture page reports, at its load and 1 s later, every own name of navigator, Navigator.prototype, document, Document.prototype and
    // window holding «modelContext» or «webmcp», and its browser's own user agent. The pair drops the driver's two TESTING switches
    // (agent-browser 0.38.2 cli/src/native/cdp/chrome.rs 439–442 — «--enable-features» WebMCPTesting, DevToolsWebMCPSupport) and with them
    // the TESTING interface's page names — navigator.modelContextTesting, RuntimeEnabled=WebMCPTesting in Chromium's
    // model_context_supplement.idl until main 1658818: a name holding «testing». THE JUDGMENT: WITH the pair (the agent's own browser —
    // /resolve's answer, the CLI, the real driver) no testing name; its CONTROL (the same answer's composition, the CLI's own childEnv over
    // /resolve, run through the real driver with the pair TAKEN OUT, a session and a profile folder of its own, onto /control) shows at
    // least one — else NOT FORMED by name with the browser's version (a build with no testing interface measures nothing). The PAGE-FACING
    // feature's names (WebMCPEvent, document.modelContext, ModelContext — RuntimeEnabled=WebMCP) are SAID by name, never judged: a Chrome
    // for Testing build switches that feature on through its own field-trial testing config, and this unit does not switch it off (a
    // decision about a person's browser). Each side's browser version is read from its own beacons and printed (row 3690's build was not).
    // Its daemon is closed here and ended by the run's end (its socket root is the run's).
    const namesOf = (h) => String(h.mc || '').split(',').filter(Boolean);
    const mine = hits.filter((h) => h.path === '/beacon' && h.p !== '/control' && h.host.startsWith(HOST));
    const ctl = await (async () => {
      const CTL_URL = `http://${HOST}:${PAGE_PORT}/control`;
      const ans = await api('POST', '/api/agent/browser/resolve', { handle: '', argv: ['open', CTL_URL], wrapper: true }, { Authorization: `Bearer ${TOKEN}` }).catch((e) => ({ status: 0, body: { error: String(e && e.message) } }));
      if (!ans || ans.status !== 200 || !ans.body || !Array.isArray(ans.body.env)) return { formed: false, why: 'its /resolve answer did not come', ans: ans && { status: ans.status, code: ans.body && ans.body.code } };
      const agentEnvNow = env && typeof env === 'object' ? env : null;   // the agent's CLI's own environment (the stand-in's record)
      if (!agentEnvNow) return { formed: false, why: 'the agent\'s own environment was not recorded by the stand-in' };
      const built = V.childEnv(agentEnvNow, ans.body, { home: fakeHome, uid: typeof process.getuid === 'function' ? process.getuid() : null });
      const hadPair = built.env.AGENT_BROWSER_NO_WEBMCP === '1';
      // r14794 (row 3633: «Session name … -wctl is too long. Socket path would be 106 bytes (max 103)» — the driver's own words): the
      // control's session name is NO LONGER than the agent's own — its LAST CHARACTER replaced by «w», which is no hex digit, while the
      // agent's name (vs-<browserKey>) ends in one — so the two names always differ (two sessions, never one) and the control's socket
      // path is exactly as long as the agent's: within the limit wherever the agent's own is
      const s0 = String(built.env.AGENT_BROWSER_SESSION || 'vs-ctl');
      const ctlSession = s0.slice(0, -1) + (s0.endsWith('w') ? 'x' : 'w');
      // r14836 (row 3685: Chrome exited 21 — Chromium 159's chrome_result_codes.h CHROME_RESULT_CODE_PROFILE_IN_USE, «The profile was in
      // use on another host»): the agent's spawn file names its KEPT folder as the browser's profile (browser-env keptDir →
      // generatedConfigParts' config.profile), and the control ran over that same config — the agent's own folder, held by its live
      // Chrome. So the control has a PROFILE FOLDER OF ITS OWN under the leg's scratch root (never the agent's, never a person's), handed
      // by AGENT_BROWSER_PROFILE — the driver takes it (help-0.38.2 203–205) and ranks the environment over a config file (282–287)
      const ownProfile = path.join(stubDir, 'wctl-profile'); fs.mkdirSync(ownProfile, { recursive: true });
      const envC = { ...built.env, AGENT_BROWSER_SESSION: ctlSession, AGENT_BROWSER_PROFILE: ownProfile };   // difference 1: its own session, the same length · difference 3: its own profile folder
      delete envC.AGENT_BROWSER_NO_WEBMCP;                                                                       // difference 2: the pair out
      const agentProfile = (() => { try { const c = JSON.parse(fs.readFileSync(String(built.env.AGENT_BROWSER_CONFIG || ''), 'utf8')); return c && typeof c.profile === 'string' ? c.profile : null; } catch { return null; } })();
      if (agentProfile && path.resolve(agentProfile) === path.resolve(ownProfile)) return { formed: false, why: 'the control\'s profile folder is the one the agent\'s config names — it would never launch beside the live agent browser' };
      const cwdC = path.join(stubDir, 'wctl'); fs.mkdirSync(cwdC, { recursive: true });
      const runC = (argv) => new Promise((resolve) => { let out = ''; let c = null; try { c = spawn(realAb.path, argv, { env: envC, cwd: cwdC, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { resolve({ code: 'spawn', out: String(e && e.message) }); return; } c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 90000); c.on('close', (code) => { clearTimeout(t); resolve({ code, out: out.slice(-600) }); }); });
      const ver = await runC(['--version']);   // round 379 (e): the driver's version the control met, named in its words
      const version = (String(ver.out || '').match(/\d+\.\d+\.\d+/) || [String(ver.out || '').trim().slice(0, 40) || 'unread'])[0];
      const opened = await runC(['open', CTL_URL]);
      // r14784: the driver's own words for a failed step — sign-ins and addresses masked BEFORE the cut, then bounded
      const wordsOf = (r) => String((r && r.out) || '').replace(/vsst_[A-Za-z0-9_-]+/g, 'vsst_<masked>').replace(/\b(bearer|token|password|passwd|secret|apikey|api_key)\b[=:\s]+\S+/gi, '$1 <masked>').replace(/\/\/[^/\s:@]+:[^/\s@]+@/g, '//<masked>@').replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/g, '<addr>').replace(/\s+/g, ' ').trim().slice(-400);
      const t0 = Date.now();
      while (Date.now() - t0 < 15000 && !hits.some((h) => h.path === '/beacon' && h.p === '/control' && h.t === 'late')) await sleep(200);
      const closed = await runC(['close']);
      const bc = hits.filter((h) => h.path === '/beacon' && h.p === '/control');
      return { formed: true, version, hadPair, ownProfile: path.basename(ownProfile), agentNamesAProfile: !!agentProfile, opened: opened.code, said: opened.code === 0 ? null : wordsOf(opened), closed: closed.code, beacons: bc.length, names: [...new Set(bc.flatMap(namesOf))] };
    })();
    // row 3690 (主开发 r14891): the testing interface's names are judged; the page-facing feature's are said; each side's browser named
    const TESTING = (n) => /testing/i.test(n);   // navigator.modelContextTesting (and its interface object, where a build exposes one)
    const chromeOf = (hs) => [...new Set(hs.map((h) => (String(h.ua || '').match(/Chrome\/(\d+(?:\.\d+){3})/) || [])[1]).filter(Boolean))].join(' + ') || 'not read';
    const mineNames = [...new Set(mine.flatMap(namesOf))];
    const mineTesting = mineNames.filter(TESTING), minePage = mineNames.filter((n) => !TESTING(n));
    const ctlNames = ctl.names || [], ctlTesting = ctlNames.filter(TESTING), ctlPage = ctlNames.filter((n) => !TESTING(n));
    const chromeMine = chromeOf(mine), chromeCtl = chromeOf(hits.filter((h) => h.path === '/beacon' && h.p === '/control'));
    const said = { mine: mine.map((h) => ({ p: h.p, t: h.t, mc: h.mc })), chrome: { mine: chromeMine, control: chromeCtl }, control: ctl };
    if (!ctl.formed || !ctl.beacons) check(`① B-4112 the WebMCP testing interface — NOT FORMED: the control page never reported (${!ctl.formed ? ctl.why : ctl.opened !== 0 ? `the control's own «open» exited ${ctl.opened} — the driver said «${ctl.said || 'nothing'}»` : 'its own browser opened and no beacon came'}; the driver ${ctl.version || 'unread'})`, false, said);
    else if (!ctlTesting.length) check(`① B-4112 the WebMCP testing interface — NOT FORMED: the composition WITHOUT the pair shows no name of the testing interface on the driver ${ctl.version}, Chrome ${chromeCtl} (its page shows ${ctlNames.join(', ') || 'no WebMCP name'}) — a build without the testing interface measures nothing`, false, said);
    else check(`① B-4112 the WebMCP testing interface on a real page (the driver ${ctl.version}; Chrome ${chromeMine} for the agent, ${chromeCtl} for the control): WITH the pair (the agent's own browser) none of its names; its CONTROL (the agent's own composition, the pair taken out, a session and a profile folder of its own) shows ${ctlTesting.join(', ')} · the page-facing feature's names, said and not judged — the agent's page ${minePage.join(', ') || 'none'}, the control's ${ctlPage.join(', ') || 'none'}`, mine.length > 0 && gateOf(ctl.hadPair) && verdictOf(mineTesting.length === 0), said);
  } else skip('① the automation flag on a real browser: ' + realAb.error);
  const c0 = await cardState();
  const order = await evalJs(`(() => { const all = [...document.querySelectorAll('.chat-msg')]; const card = all.findIndex((m) => m.matches('${CARD}')); const bash = all.findIndex((m) => m.matches('[data-tool-id="toolu_bp1"]') || !!m.querySelector('[data-tool-id="toolu_bp1"]')); const words = all.findIndex((m) => /I told you on the card in the chat/.test(m.textContent) && !m.matches('${CARD}')); return { card, bash, words, n: all.length }; })()`);
  check('② ONE card, AT THE CLAIM\'S POSITION: after the agent\'s Bash card, before its closing words', gateOf(c0) && c0.n === 1 && order.bash >= 0 && order.card > order.bash && (order.words < 0 || order.card < order.words), { c0, order });
  const prop0 = c0 ? ((await api('GET', `/api/browser/proposals/${c0.id}`)).body || {}).proposal : null;
  check('② the proposal (GET, the user\'s route): unavailable from birth — plan none, the site = signin.test', !!prop0 && prop0.state === 'unavailable' && prop0.plan.kind === 'none' && prop0.plan.why === 'unavailable' && prop0.site === HOST, prop0);
  const D5 = SW.NO_SWITCH_WORDS.unavailable;
  check('② the card says who claims what, then D5\'s sentence (⚙ → Plugins → Install plugin…, Change build…) — no plan list, no Approve, no Reject', gateOf(c0) && c0.state === 'unavailable' && gateOf(/The agent says a site refused its browser/.test(c0.title)) && gateOf(/signin\.test refused to sign in this browser/.test(c0.claim)) && c0.plan.length === 0 && c0.none === D5 && !c0.approve && !c0.reject, c0);
  await shot('proposal-card-desktop', CARD);
  const items = ((await api('GET', '/api/user-todos')).body || {}).todos;
  const mine = (items && items.open || []).filter((i) => i.origin === 'browser' && /signin\.test refused its browser/.test(i.text || ''));
  check('② ONE For-you NOTICE (origin browser, no Approve) carrying the card\'s words', mine.length === 1 && mine[0].kind === 'notice' && !mine[0].action && verdictOf(String(mine[0].detail || '').includes(D5)), items && items.open);

  // ── ③ the phone ──
  console.log('③ the phone (390 px): the card fits, its sentence wraps');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp('Page.reload', {}); await waitApp(); await sleep(800);
  check('③ the chat attaches on the phone', verdictOf(await attach(sid)));
  await waitFor(`!!document.querySelector('${CARD}')`, 20000);
  // ckpt61 hosted cure (bl-browser-a): the card's buttons read BY KIND — a decision (Approve / Reject, the actions row) or the
  // no-switch line's own doors (ui-needs-a-button pick 3, browser-profiles-19: «Install a browser plugin…», «Agent browser…»)
  const phoneProbe = () => evalJs(`(() => { const c = document.querySelector('${CARD}'); if (!c) return null; c.scrollIntoView({ block: 'center' }); const vw = window.innerWidth; const r = c.getBoundingClientRect(); const over = [...c.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.right > vw + 0.5 || q.left < -0.5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible'); }).map((e) => e.className || e.tagName); const none = c.querySelector('.chat-browser-proposal-none'); const rows = (() => { if (!none) return 0; const rg = document.createRange(); rg.selectNodeContents(none); return new Set([...rg.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size; })(); return { vw, card: { left: r.left, right: r.right, width: r.width }, over, rows, buttons: [...c.querySelectorAll('button')].filter((b) => b.offsetParent).length, decisions: [...c.querySelectorAll('.chat-browser-proposal-approve, .chat-browser-proposal-reject')].filter((b) => b.offsetParent).length, actionsShown: (() => { const a = c.querySelector('.chat-browser-proposal-actions'); return !!a && !!a.offsetParent && getComputedStyle(a).display !== 'none'; })(), shown: [...c.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => ({ door: b.dataset.door || null, label: b.textContent, inDoors: !!b.closest('.chat-browser-proposal-none-doors'), right: Math.round(b.getBoundingClientRect().right) })) }; })()`);
  const phone = await phoneProbe();
  check('③ nothing of the card is wider than the 390 px screen, and nothing inside it scrolls sideways', gateOf(phone) && phone.vw <= 390 && phone.card.right <= phone.vw + 0.5 && phone.card.left >= -0.5 && phone.over.length === 0, phone);
  // THE LAW (主开发 20:31Z, ckpt61's hosted red): the unavailable card shows NO decision button and its sentence wraps; the only
  // buttons are the no-switch line's own two doors, by name, inside its doors element, each fitting the card; a real press on
  // each opens its dialog (the old leg counted every button: 2 since 2aa089967 drew the doors — the product is right)
  const DOORS3 = [['browser-plugin', 'Install a browser plugin…', true], ['agent-browser', 'Agent browser…', true]];
  check('③ its sentence wraps, and NO decision button shows (no Approve, no Reject, the actions row hidden)', gateOf(phone) && phone.rows > 1 && phone.decisions === 0 && phone.actionsShown === false, phone);
  check('③ the only buttons are the no-switch line\'s own two doors, by name, inside its doors element, within the card', gateOf(phone) && JSON.stringify(phone.shown.map((b) => [b.door, b.label, b.inDoors])) === JSON.stringify(DOORS3) && verdictOf(phone.shown.every((b) => b.right <= phone.card.right + 0.5)), phone && phone.shown);
  const DOORS_SEL = `${CARD} .chat-browser-proposal-none-doors`;
  const pressPlugin = await realClick(`${DOORS_SEL} [data-door="browser-plugin"]`);
  const pluginOpen = pressPlugin && await waitFor("!!document.getElementById('plugin-install-dialog')", 10000);
  check('③ a real press on «Install a browser plugin…» opens the plugin install dialog', verdictOf(pluginOpen), { pressPlugin, miss: lastMiss });
  await evalJs("(() => { const d = document.getElementById('plugin-install-dialog'); if (d && d._shell) d._shell.door(); return true; })()");
  await waitFor("!document.getElementById('plugin-install-dialog')", 5000);
  const pressAgent = await realClick(`${DOORS_SEL} [data-door="agent-browser"]`);
  const agentOpen = pressAgent && await waitFor("[...window.app.wm.windows.values()].some((w) => w.type === 'browser-profiles')", 10000);
  check('③ a real press on «Agent browser…» opens the Agent browser window', verdictOf(agentOpen), { pressAgent, miss: lastMiss });
  await evalJs("(() => { for (const [id, w] of [...window.app.wm.windows]) if (w.type === 'browser-profiles') window.app.wm.closeWindow(id); return true; })()");
  // RED CONTROL: the same probe on this card with its decision row forced visible (the open state's Approve) reads it — the
  // decision count can fail; then the card is put back as it was
  const forced = await evalJs(`(() => { const c = document.querySelector('${CARD}'); const a = c && c.querySelector('.chat-browser-proposal-actions'); const ap = c && c.querySelector('.chat-browser-proposal-approve'); if (!a || !ap) return null; const was = [a.style.display, ap.style.display]; a.style.display = ''; ap.style.display = ''; window.__vsWas3 = was; return true; })()`);
  const ctl = forced ? await phoneProbe() : null;
  await evalJs(`(() => { const c = document.querySelector('${CARD}'); const w = window.__vsWas3; if (c && w) { c.querySelector('.chat-browser-proposal-actions').style.display = w[0]; c.querySelector('.chat-browser-proposal-approve').style.display = w[1]; } delete window.__vsWas3; return true; })()`);
  check('③ CONTROL: the same probe on the card with its decision row forced visible reads a decision button and the row shown — RED for the law', !!ctl && ctl.decisions >= 1 && ctl.actionsShown === true, ctl);
  await shot('proposal-card-phone', CARD);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.reload', {}); await waitApp(); await sleep(800);
  check('back on the desktop, the chat re-attaches with the card', gateOf(await attach(sid)) && verdictOf(await waitFor(`!!document.querySelector('${CARD}')`, 20000)));

  // ── ④ nobody approves what offers nothing ──
  console.log('④ owner-only, and nothing to approve');
  const ag = await api('POST', `/api/browser/proposals/${c0.id}/approve`, { shown: prop0 ? prop0.digest : 'pd-x' }, { Authorization: 'Bearer ' + TOKEN });
  check('④ the agent\'s own bearer on Approve ⇒ 403 agent_forbidden', ag.status === 403 && gateOf(ag.body) && ag.body.code === 'agent_forbidden', ag);
  const us = await api('POST', `/api/browser/proposals/${c0.id}/approve`, { shown: prop0 ? prop0.digest : 'pd-x' });
  check('④ the user\'s Approve of it ⇒ 409 proposal_unavailable (the card offers none; nothing ran)', us.status === 409 && gateOf(us.body) && us.body.code === 'proposal_unavailable', us);
  const profs = ((await api('GET', '/api/browser/profiles')).body || {}).profiles || [];
  check('④ …and nothing moved: the card still unavailable, no profile made', (await cardState()).state === 'unavailable' && profs.length === 0, { card: await cardState(), profs: profs.map((p) => p.label) });

  // ── ⑤ the same words everywhere it shows ──
  console.log('⑤ a reload draws the same card; the For-you popup row says the sentence and offers no Approve');
  await cdp('Page.reload', {}); await waitApp(); await sleep(800);
  check('⑤ the chat re-attaches', verdictOf(await attach(sid)));
  check('⑤ the reloaded card is the keeper\'s record: the same id, unavailable, still no buttons', gateOf(await waitFor(`!!document.querySelector('${CARD}')`, 20000)) && verdictOf(await (async () => { const c = await cardState(); return c && c.id === c0.id && c.state === 'unavailable' && c.none === D5 && !c.approve && !c.reject; })()), await cardState());
  check('⑤ the For-you button opens the popup', gateOf(await realClick('#taskbar-user-todos')) && verdictOf(await waitFor(`[...document.querySelectorAll('#user-todos-popup:not(.hidden) [data-id]')].some((r) => /signin\\.test refused its browser/.test(r.textContent))`, 10000)), lastMiss);
  const row = await evalJs(`(() => { const r = [...document.querySelectorAll('#user-todos-popup [data-id]')].find((x) => /signin\\.test refused its browser/.test(x.textContent)); return r ? { text: r.textContent.slice(0, 600), approve: !!r.querySelector('.ut-proposal-approve') } : null; })()`);
  check('⑤ the popup row: the notice\'s words, no Approve', !!row && !row.approve, row);
  await evalJs(`document.getElementById('taskbar-user-todos').click(); true`); // close the popup
  check('no page error in the client', pageErrors.length === 0, pageErrors.slice(0, 4));
} catch (e) {
  failed++; console.error('✗ threw: ' + (e && e.stack || e));
}

/** Chrome's number(s) under a daemon: each main process (no --type=) by its pid AND start — the run's own daemon's children only */
const chromesOf = (daemon) => ownProcesses({ roots: END_ROOTS.filter((r) => fs.existsSync(r)), under: [daemon], without: ' --type=' }).filter((x) => /^(chrome(-headless.*)?|chromium.*)$/.test(x.comm)).map((x) => REAL_PROC.idOf(x.pid)).filter(Boolean).map((i) => `${i.pid} (start ${i.starttime})`);
/** …read until ONE stands (a Chrome on its way out, or a child not yet named, is waited past), 5 s at most; `not` = the number that must
 *  have gone (the control's) — what is read last is what is judged */
const chromeOf = async (daemon, not = null) => { let l = []; for (let i = 0; i < 20; i++) { l = chromesOf(daemon); if (l.length === 1 && l[0] !== not) break; await sleep(250); } return l.join(' + ') || null; };

// ── ⑥ row B-4112 (主开发 r15036 / r15062): THE HUB's UPDATE OVER A RUNNING BROWSER, on the real driver ──
// The driver counts its WebMCP switch in a browser's launch identity (agent-browser 0.38.2, cli/src/native/actions.rs 324 and 5060–5096):
// the pair laid on a browser started WITHOUT it closes that browser and starts it again, its tabs and typed text gone. Two hub lives over
// ONE store, each the product's own keeper behind its own /resolve route, the agent's commands by the shipped CLI:
//   hub 1 = a copy that does not stamp a launch (a release before the pair): the agent opens a page in the conversation's own browser and
//           types into it; the hub ends as at an update — the browser stands
//   hub 2 = THIS tree's keeper adopts it; a live view left open asks its port, the hub asks its address again, the agent's next command runs
// THE JUDGMENT: Chrome's number under that daemon (its pid with its start) is the same, and the very page instance — an id the page made at
// its load — still beats with the typed text in its field. THE CONTROL: the same command by the same road, ONE difference — the pair set by
// hand in the route's answer ⇒ another Chrome number, and that page instance beats no more. A driver that does not restart on the pair
// measures nothing: the control's red says so. Nothing of the machine's own is read or named; the end holds this store's browser too.
console.log('⑥ B-4112: a browser running at the hub\'s update — the same Chrome, its page and its typed text, on the real driver');
if (realAb.ok) {
  const U = { why: null }, TYPED = 'half a form';
  const plainly = (t) => String(t || '').replace(/vsst_[A-Za-z0-9_-]+/g, 'vsst_<masked>').replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/g, '<addr>').replace(/\s+/g, ' ').trim().slice(-300);
  let updSrv = null; const hubs = [];
  try {
    const K = require('../src/server/browser-keeper.js'), BE = require('../src/server/browser-env.js'), FF = require('../src/browser-facts.js'), BST = require('../src/browser-stream.js'), RT = require('../src/routes/browser.js'), express = require('express');
    const KEY = 'bk-0000b411', TOKEN6 = 'vsst_bprop_update', QUIET = { log() { }, warn() { }, error() { }, info() { } };
    const updEnv = { ...oneScrub(null, HUB_BASE_ENV, HUB_BASE_ENV.XDG_RUNTIME_DIR), ...VNC_ENV, PATH: HUB_PATH, HOME: fakeHome };   // what the suite's own hub is handed
    const places = socketPlaces();
    const spawnOf = await BE.create({ dataDir: UPD_DATA, homeDir: fakeHome, env: updEnv, serverSetting: () => undefined, log: QUIET, facts: { floor: async () => ({ state: 'ok' }) }, ...(places.socketDirBase ? { socketDirBase: places.socketDirBase } : {}) }).envFor({ browserKey: KEY });
    const session = { agentToken: TOKEN6, _browserKey: KEY, _browserVariant: spawnOf.variant, _browserEnv: spawnOf.pairs, name: 'Update scene', cwd: CWD };
    const app = express(); app.use(express.json()); app.use(RT.router);
    updSrv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
    const API6 = `http://127.0.0.1:${updSrv.address().port}`;
    const served = (keeper) => RT.setup({ keeper, activeSessions: new Map([['sess-update', session]]), tasksForSession: () => [] });
    const hub = (Kmod) => { const k = Kmod.create({ ...places, daemonTable: heldTable(held), dataDir: UPD_DATA, homeDir: fakeHome, env: () => updEnv, serverSetting: () => undefined, liveKeys: () => new Set([KEY]), runtime: FF.createBrowserRuntime({ env: updEnv }), facts: FF.createBrowserFacts({ env: updEnv }), log: QUIET, install: false }); hubs.push(k); return k; };
    /** the agent's own command: the shipped CLI in the environment its shell has (its session's pairs, the hub's address, its token) */
    const agent = (argv) => new Promise((resolve) => {
      let out = ''; const c = spawn(process.execPath, ['--require', PW, CLI, ...argv], { env: { ...oneScrub(null, HUB_BASE_ENV, HUB_BASE_ENV.XDG_RUNTIME_DIR), ...VNC_ENV, PATH: HUB_PATH, HOME: fakeHome, ...BST.pairsToEnv(spawnOf.pairs), VIBESPACE_API: API6, VIBESPACE_SESSION_TOKEN: TOKEN6, VIBESPACE_SESSION_CWD: CWD }, cwd: CWD, stdio: ['ignore', 'pipe', 'pipe'] });
      c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
      const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 90000);
      c.on('close', (code) => { clearTimeout(t); resolve({ code, out: plainly(out), at: Date.now() }); });
    });
    /** the page instance's beats in one window of 4 s that opens half a second after a command ended — the same window for both sides */
    const beatsAfter = async (at, id) => { await sleep(Math.max(0, at + 4500 - Date.now())); return beats.filter((b) => b.id === id && b.at > at + 500 && b.at <= at + 4500); };
    const must = (c, why) => { if (!c) throw new Error(why); };

    // hub 1: no stamp, no pair
    const KS = fs.readFileSync(path.join(repo, 'src/server/browser-keeper.js'), 'utf8'), COPIES = mutantCopies('bprop-update', repo);
    const Kn = COPIES.load('src/server/browser-keeper.js', anchored(KS, ').length) rec.webmcpOff = true;\n    else delete rec.webmcpOff;\n', ').length) { /* a release before the pair: no stamp */ }\n', 'B-4112 no stamp at a launch'), 'no-stamp');
    const k1 = hub(Kn); served(k1);
    const opened = await agent(['open', `http://${HOST}:${PAGE_PORT}/stand`]);
    must(opened.code === 0, `the agent's own «open» under hub 1 exited ${opened.code}: ${opened.out}`);
    const typed = await agent(['fill', '#t', TYPED]);
    must(typed.code === 0, `the agent's own «fill» under hub 1 exited ${typed.code}: ${typed.out}`);
    for (let i = 0; i < 50 && !beats.some((b) => b.v === TYPED); i++) await sleep(200);
    const page = (beats.filter((b) => b.v === TYPED).pop() || {}).id;
    must(page, 'the page never beat with the typed text');
    const id = (Object.values(k1._reg().browsers)[0] || {}).profileId, rec1 = k1._reg().browsers[id] || {};
    U.daemon = rec1.pid; U.stamp1 = rec1.webmcpOff ?? null; U.before = await chromeOf(rec1.pid);
    must(U.before && !U.before.includes(' + ') && U.stamp1 === null, `Chrome's number under hub 1 was not read as one browser started without the pair (${U.before}, stamp ${U.stamp1})`);
    k1.shutdown();

    // hub 2: this tree's keeper over the same store
    const k2 = hub(K); await k2.boot(); served(k2);
    const rec2 = k2._reg().browsers[id] || {};
    U.adopted = rec2.state === 'ready' && !!rec2.adoptedAt && rec2.pid === U.daemon; U.stamp2 = rec2.webmcpOff ?? null;
    must(U.adopted, `hub 2 did not adopt the running browser (state ${rec2.state}): ${plainly(rec2.lastError)}`);
    const view = await k2.streamPortFor(BST.streamTargetFor({ browserKey: KEY, envPairs: spawnOf.pairs })), ep = await k2.cdpEndpointFor(id, { fresh: true });
    must(view.ok && ep.ok, `the live view's ask or the address's was not answered (${view.code || 'ok'}, ${ep.code || (ep.ok ? 'ok' : plainly(ep.error))})`);
    U.answer = k2.webmcpPairsForAnswer({ pairs: spawnOf.pairs });
    const next = await agent(['get', 'url']);
    must(next.code === 0, `the agent's next command under hub 2 exited ${next.code}: ${next.out}`);
    U.after = await chromeOf(U.daemon); const stood = await beatsAfter(next.at, page);
    U.next = next.out; U.stood = stood.length; U.kept = stood.length > 0 && stood.every((b) => b.v === TYPED);

    // THE CONTROL: the same hub, route, CLI and command — the answer carries the pair, set by hand
    served(Object.create(k2, { webmcpPairsForAnswer: { value: () => ['AGENT_BROWSER_NO_WEBMCP=1'] } }));
    const hand = await agent(['get', 'url']);
    must(hand.code === 0, `the control's command exited ${hand.code}: ${hand.out}`);
    U.control = await chromeOf(U.daemon, U.after); U.controlSaid = hand.out; U.controlBeats = (await beatsAfter(hand.at, page)).length;
    for (const r of copiesCensus(COPIES.files, COPIES.dir, repo, { label: '⑥ B-4112 CONTROL: ', minCopies: 1 })) check(r.name, verdictOf(!!r.pass), r.detail);
  } catch (e) { U.why = plainly((e && e.message) || e); }
  for (const k of hubs) { try { k.shutdown(); } catch { /* the end holds its record */ } }
  if (updSrv) { try { updSrv.closeAllConnections(); updSrv.close(); } catch { /* the suite's exit ends it */ } }
  if (U.why) check(`⑥ B-4112 a browser running at the hub's update — NOT FORMED: ${U.why}`, false, U);
  else {
    check(`⑥ B-4112 (主开发 r15036) a conversation's own browser, started without the pair and running at the hub's update: after the live view's ask, the hub's own and the agent's next command it is the SAME CHROME (${U.before} → ${U.after}), its page still open — the same page instance beat ${U.stood} times in the 4 s after it with the typed text in its field; no stamp added, no pair answered`, verdictOf(U.after === U.before) && verdictOf(U.stood >= 2 && U.kept) && verdictOf(U.stamp2 === null && U.answer.length === 0), U);
    check(`⑥ B-4112 CONTROL (the same command by the same road, the pair set by hand): the driver closes that Chrome and starts another (${U.after} → ${U.control}) and the page instance beats no more (${U.controlBeats} in the same window) — else the driver in hand does not restart on the pair and the leg above measured nothing`, gateOf(!!U.control) && verdictOf(U.control !== U.after) && verdictOf(U.controlBeats === 0), U);
  }
} else skip('⑥ a browser running at the hub\'s update, on the real driver: ' + realAb.error);
// ── ⑦ row B-8656 (主开发 r18489): A CHAT IS CLEARED AND ITS BROWSER GOES ALONG, on the real driver ──
// The whole road over the driver's stand-in: scripts/test-browser-resume-ui.mjs ⑫. What a stand-in cannot say is read here, over this run's hub and a chat of its own whose program runs the shipped CLI: that nothing was closed and
// started again underneath. BY FOUR READINGS: the driver's process (its pid with its start) and its socket folder, as the keeper has them on its record; the one Chrome under that process; and each of the two PAGE INSTANCES, which made
// an id at its load and tells it with the text of its field: a tab that was loaded again, or put back from a list, is another one. The conversation before, opened again, is read the same way: another driver, another Chrome, one tab.
console.log('⑦ B-8656: a chat with two tabs open is cleared — the same driver, the same Chrome, the same two pages, on the real driver');
if (realAb.ok) {
  const S7 = { why: null }, frames = []; let ws = null;
  try {
    const must = (c, why) => { if (!c) throw new Error(why); }, until = async (f, ms = 60000) => { const end = Date.now() + ms; for (;;) { const x = f(); if (x || Date.now() > end) return x; await sleep(150); } };
    ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { /* no frame of the hub's */ } });
    const send = (o) => ws.send(JSON.stringify(o)), idOf = (sid) => { const a = frames.filter((m) => m.type === 'active-sessions').pop(), s = a && a.sessions.find((x) => x.id === sid); return (s && s.backendSessionId) || ''; };
    const envFiles = () => fs.readdirSync(stubDir).filter((f) => /^env-\d+\.json$/.test(f)), jsonOf = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
    /** a chat in that folder, a new one or one that goes on with `from` → its window, its conversation, the key of its browser */
    const opens = async (reqId, from = null) => {
      const had = new Set(envFiles()); send({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD7, reqId, name: 'The plans', ...(from ? { resume: true, resumeId: from, ignoreNoConvo: true } : {}) });
      const made = await until(() => frames.find((m) => (m.type === 'created' || m.type === 'error') && m.reqId === reqId)); must(made && made.type === 'created', `the chat was not started (${made ? made.code || made.message : 'no answer'})`);
      const env = await until(() => envFiles().filter((f) => !had.has(f)).map((f) => jsonOf(path.join(stubDir, f))).find((e) => e && /^vs-bk-/.test(e.AGENT_BROWSER_SESSION || ''))); must(env, 'its program did not start with a browser of its own');
      const cid = await until(() => idOf(made.sessionId)); must(cid, 'the hub never named its conversation'); return { sid: made.sessionId, cid, key: env.AGENT_BROWSER_SESSION.slice(3) };
    };
    /** the person says it, and its program runs the commands → what they printed */
    const turn = async (sid, k) => { const [, says] = TURNS7.find((t) => t[0] === k), line = () => { let t = ''; try { t = fs.readFileSync(path.join(stubDir, 'turns.log'), 'utf8'); } catch { /* no turn has ended yet */ } return t.split('\n').find((l) => l.startsWith(k + ' ')); };
      send({ type: 'chat-input', sessionId: sid, text: says, msgId: `plans-${k}` }); const l = await until(line, 120000); must(l, `the turn «${says}» did not end`); return l; };
    /** what the keeper has on record of the browser of `key`, and the Chrome that runs under it */
    const recOf = (key) => { const d = jsonOf(path.join(wt, 'data', 'browser-profiles.json')) || {}, p = (d.profiles || []).find((x) => x && x.owner && x.owner.id === key), r = p && (d.browsers || {})[p.id]; return r && r.state === 'ready' && Number.isInteger(r.pid) && r.starttime != null && r.socketDir ? r : null; };
    const standing = async (key, what) => { const r = await until(() => recOf(key), 20000); must(r, `the keeper has no running browser on record ${what}`); return { driver: `${r.pid} (start ${r.starttime})`, socket: r.socketDir, stands: fs.existsSync(r.socketDir), chrome: await chromeOf(r.pid) }; };
    const holder = () => { const by = (jsonOf(path.join(wt, 'data', 'browser-env', 'bindings.json')) || {}).byConversation || {}; return Object.keys(by).filter((c) => by[c] && by[c].key === one.key).join(); };
    /** the page instance that tells `text`, from `at` on: two times at least */
    const tells = async (text, at) => { const its = () => { const n = new Map(); for (const b of beats) if (b.at > at && b.v === text) n.set(b.id, (n.get(b.id) || 0) + 1); return [...n].filter(([, c]) => c >= 2).map(([id]) => id); }; await until(() => its().length > 0, 20000); return its().join(' + ') || null; };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    const one = await opens('b8656-plans'); S7.opened = await turn(one.sid, 'p1'); const t0 = Date.now(), was = S7.was = { ...(await standing(one.key, 'before the clear')), first: await tells('planks', t0), second: await tells('rope', t0) };
    must(was.stands && was.chrome && !was.chrome.includes(' + ') && was.first && was.second && was.first !== was.second && holder() === one.cid, 'before the clear the chat does not have one browser with two pages in it');
    // the clear
    send({ type: 'chat-input', sessionId: one.sid, text: '/clear', msgId: 'plans-clear' }); const next = await until(() => (idOf(one.sid) !== one.cid ? idOf(one.sid) : ''), 30000); must(next, 'the window never named the conversation that began'); const t1 = Date.now();
    const now = S7.now = { ...(await standing(one.key, 'behind the clear')), first: await tells('planks', t1), second: await tells('rope', t1) }, held = holder();
    check('⑦ B-8656 (主开发 r18489): the chat is cleared, and nothing underneath was closed or started again: the same driver by its process and its socket folder, the same Chrome, and both pages are the very instances of before, with what was typed into them', verdictOf(same(now, was)), { was, now, held: held === one.cid });
    // a command of the new conversation
    const looked = S7.looked = await turn(one.sid, 'p2'), t2 = Date.now(), then = S7.then = { ...(await standing(one.key, 'behind the new one\'s command')), first: await tells('planks', t2), second: await tells('rope and nails', t2) }, whose = await until(() => (holder() === next ? next : ''), 15000);
    check('⑦ B-8656: a command of the new conversation reaches them: both tabs are in its list, what it types stands in the second page of before, the driver and the Chrome are the same, and the browser is that conversation\'s from here on', gateOf(looked.includes(PLAN('one')) && looked.includes(PLAN('two'))) && verdictOf(same(then, was)) && verdictOf(whose === next), { looked, was, then, whose: whose === next });
    // the conversation before the clear, opened again
    const first = await opens('b8656-before', one.cid), own = S7.own = await turn(first.sid, 'p3'), its = S7.its = await standing(first.key, 'of the conversation before'), t3 = Date.now(), still = S7.still = { ...(await standing(one.key, 'beside it')), first: await tells('planks', t3), second: await tells('rope and nails', t3) };
    check('⑦ B-8656: the conversation before the clear, opened again, has a browser of its own with nothing of them in it: its list has the one page it opened', gateOf(first.cid === one.cid && first.key !== one.key) && gateOf(own.includes(PLAN('own'))) && verdictOf(!own.includes(PLAN('one')) && !own.includes(PLAN('two'))), { own, keys: first.key !== one.key });
    check('⑦ B-8656 …read by the same readings that called the first one the same above: another driver, another Chrome (so those can tell two browsers apart), and the first one stands beside it as it was', gateOf(!!its.chrome) && verdictOf(its.driver !== was.driver && its.chrome !== was.chrome) && verdictOf(same(still, was)), { was, its, still });
  } catch (e) { S7.why = String((e && e.message) || e).replace(/vsst_[A-Za-z0-9_-]+/g, 'vsst_<masked>').slice(0, 600); }
  try { if (ws) ws.close(); } catch { /* the suite's exit ends it */ }
  if (S7.why) check(`⑦ B-8656 a chat with two tabs open is cleared — NOT FORMED: ${S7.why}`, false, S7);
} else skip('⑦ a chat with two tabs open is cleared, on the real driver: ' + realAb.error);
// THE END's OWN VERDICT (B-1279): what the run held, ended by identity — standing after its end: nought, judged
{
  const E = theEnd();
  console.log(`the end: ${E.ended.signalled.length} process(es) the run held ended by pid + start time (${E.ended.hard.length} by the hard signal) — ${E.v.line}`);
  const vj = verdictJudged(E.v, { ranDriver: !!realAb.ok });
  if (vj.judged) check(vj.text, !!vj.pass, E.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
}
console.log(`\n${failed ? 'FAILED' : 'ALL PASS'} (${passed} passed${failed ? `, ${failed} failed` : ''}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(failed ? 1 : 0);
