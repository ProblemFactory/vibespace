#!/usr/bin/env node
// LANE REMOTE-PROFILE-START (design 014 lane 3b, part 1) — a browser profile that lives on a PAIRED machine: the owner
// starts it from cold (the restart route's ONE door), browses it himself (the live view's own tab over the hub forward),
// deletes it WITH its folder there (the machine's own `remove` op, bounded to ~/.agent-browser/vs-bp-<id>), and a machine
// with no browser to run is said BY NAME with the one command for ITS platform. Never a real machine: FAKE DAEMONS with
// platform win32 / darwin / linux run the REAL browser-serve op table (src/browser-serve.js) behind the REAL agent client's
// capability gate (DeviceManager.prototype.browserServe) and the REAL access layer, keeper and routes. Each fix has a
// patched-copy CONTROL that turns its leg red (the copy's relative requires re-pointed at this tree).
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const S = require('../src/browser-serve.js');
const A = require('../src/server/browser-access.js');
const K = require('../src/server/browser-keeper.js');
const B = require('../src/browser-profiles.js');
const HM = require('../src/browser-human.js');
const LIMITS = require('../src/keeper-limits.js');
const { DeviceManager } = require('../src/agentd/client.js');
const M = await import('../src/lib/browser-new-profile-model.js');

// THE SLOW TWIN scripts/test-remote-profile-start-owner.mjs (this whole file with REMOTE_PROFILE_OWNER=1) runs ②c and ③b, whose browser a paired
// machine's profile is: some seventy red copies of the op table, the keeper and the routes (主开发 r15582, B-7e49's form — guarded, never moved nor re-indented)
const OWNER_LEGS = process.env.REMOTE_PROFILE_OWNER === '1';
if (!OWNER_LEGS) console.log('  ②c and ③b (whose browser a paired machine\'s profile is): run by the slow twin test-remote-profile-start-owner');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } return !!c; };
const ROOT = scratch('rps');
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const CLI_LOG = path.join(ROOT, 'hub-cli.log');
const servers = new Set();
process.on('exit', () => { for (const s of servers) { try { s.close(); } catch { /* gone */ } } fs.rmSync(ROOT, { recursive: true, force: true }); });
// a patched COPY of a src module: its relative requires re-pointed at this tree's src/ (the control's only difference = the patch)
function mutant(rel, from, to) {
  const src = fs.readFileSync(path.join(REPO, rel), 'utf8');
  if (!src.includes(from)) throw new Error(`mutant ${rel}: anchor missing ${from.slice(0, 80)}`);
  const dir = path.dirname(path.join(REPO, rel));
  const body = src.replace(from, to).replace(/require\('(\.{1,2}\/[^']+)'\)/g, (m, f) => `require(${JSON.stringify(path.resolve(dir, f))})`)
    .replace(/require\('([^.'][^']*)'\)/g, (m, f) => { try { const r = require.resolve(f, { paths: [dir] }); return r.startsWith('/') ? `require(${JSON.stringify(r)})` : m; } catch { return m; } }); // a bare package (express) from this tree's node_modules
  const out = path.join(ROOT, 'mut-' + path.basename(rel, '.js') + '-' + Math.random().toString(16).slice(2, 8) + '.js');
  fs.writeFileSync(out, body);
  return require(out);
}

// ── the hub's own CLI (the user's tab over the forward): a fake agent-browser that answers and logs ──
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs');
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
fs.appendFileSync(${JSON.stringify(CLI_LOG)}, JSON.stringify({ argv, cdp: process.env.AGENT_BROWSER_CDP || null, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n');
if (argv[0] === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (argv[0] === 'session' && argv[1] === 'info') { console.log(JSON.stringify({ success: true, data: { active: false, pid: null } })); process.exit(0); }
if (argv[0] === 'tab' && argv[1] === 'new') { console.log(JSON.stringify({ success: true, data: { tabId: 't2', targetId: 'ABCDEF0123456789ABCDEF0123456789' } })); process.exit(0); }
console.log(JSON.stringify({ success: true, data: {} })); process.exit(0);
`, { mode: 0o755 });
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
process.env.PATH = PATH_ENV; process.env.HOME = HOME;
const hubCli = () => { try { return fs.readFileSync(CLI_LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };

// ── a CDP endpoint the machines' browsers "serve" on their loopback (the hub reaches it only through the forward) ──
const cdp = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Chrome/141.0.7390.54', webSocketDebuggerUrl: 'ws://127.0.0.1/devtools/browser/x' })); });
servers.add(cdp);
const CDP_PORT = await new Promise((r) => cdp.listen(0, '127.0.0.1', () => r(cdp.address().port)));

// ── the FAKE MACHINES: the real op table over a runtime that launches nothing, a platform, an env and file facts ──
// the launch's own words where there is no Chrome, as published: agent-browser v0.38.2, cli/src/native/cdp/chrome.rs `launch_chrome` (its prefix: actions.rs, a command that starts the browser by itself)
const NO_CHROME = 'Auto-launch failed: Chrome not found. Checked:\n  - agent-browser cache: /home/x/.agent-browser/browsers\n  - System Chrome installations\n  - Puppeteer browser cache\n  - Playwright browser cache\nRun `agent-browser install` to download Chrome, or use --executable-path.';
function machine(name, { platform = 'linux', env = {}, files = [], dirs = {}, cli = '/usr/local/bin/agent-browser', noChrome = false, failSay = null, failErr = null } = {}) {
  const home = path.join(ROOT, 'm-' + name); fs.mkdirSync(path.join(home, '.agent-browser'), { recursive: true });
  const st = { running: new Map(), launches: [], noChrome, failSay, failErr };   // failErr (r13952): the driver refuses on STDERR, its words as given   // failSay (r9527): the driver refuses the launch in its OWN words, on stdout (its JSON mode), stderr empty
  // the name the fake machine REPORTS for its CLI — never run: `runtime` is injected (test-ci-gate's tier rule reads a quoted `cmd:` as a real program)
  const FAKE_CLI_NAME = 'agent-browser';
  const fset = new Set(files);
  const runtime = {
    launch: async (ns) => { st.launches.push(ns); if (st.failErr) return { ok: false, code: 1, stdout: '', stderr: st.failErr, json: null, error: 'Command failed: agent-browser open about:blank' }; if (st.failSay) return { ok: false, code: 1, stdout: JSON.stringify({ success: false, error: st.failSay }) + '\n', stderr: '', json: { success: false, error: st.failSay }, error: 'Command failed: agent-browser open about:blank' }; if (st.noChrome) return { ok: false, code: 1, stdout: JSON.stringify({ success: false, error: NO_CHROME }) + '\n', stderr: '', json: { success: false, error: NO_CHROME }, error: 'Command failed: agent-browser open about:blank' }; st.running.set(ns, true); return { ok: true }; },
    info: async (ns) => ({ active: !!st.running.get(ns), pid: st.running.get(ns) ? noProcessPid(1) : null, socketDir: null, version: '0.38.1' }),
    cdpUrl: async (ns) => (st.running.get(ns) ? { ok: true, url: `ws://127.0.0.1:${CDP_PORT}/devtools/browser/x` } : { ok: false, raw: { error: 'not running' } }),
    closeAll: async (ns) => { st.running.delete(ns); return { ok: true }; },
  };
  const fsx = { exists: (p) => fset.has(p) || (() => { try { return fs.statSync(p).isFile(); } catch { return false; } })(), list: (d) => (dirs[d] ? dirs[d] : (() => { try { return fs.readdirSync(d); } catch { return null; } })()) };
  // no process of this computer is read for a fake machine: its table is empty, a scene that needs rows hands its own (主开发 r15256 (c))
  const bs = { facts: { probeVersion: async () => (cli ? '0.38.1' : null), binPath: () => cli }, runtime, daemonRows: async () => [], homeDir: home, cmd: FAKE_CLI_NAME, displayProbe: async () => { throw new Error('the fake machine probes no display'); }, platform, env, fsx };
  return { name, home, st, bs };
}
const WIN_ENV = { Path: 'C:\\Windows\\system32;C:\\Users\\u\\AppData\\Roaming\\npm', PATHEXT: '.COM;.EXE;.BAT;.CMD', APPDATA: 'C:\\Users\\u\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local', ProgramFiles: 'C:\\Program Files' };
const op = (m, action, params = {}) => S.runBrowserServeOp(m.bs, action, params);

// ═══ ① THE OP TABLE, per platform: can a browser run here, the one step, a start refused by name, remove bounded ═══
console.log('— ① the machine\'s own facts + ops (win32 / darwin / linux)');
{
  const winNoCli = machine('win-nocli', { platform: 'win32', env: WIN_ENV, cli: null });
  const r1 = (await op(winNoCli, 'builds')).ready;
  ok(gateOf(r1) && r1.platform === 'win32' && !r1.cli.found && gateOf(r1.step) && r1.step.code === 'browser_cli_missing' && r1.step.command === 'npm install -g agent-browser; agent-browser install' && r1.step.shell === 'powershell', 'win32, no agent-browser on Path × PATHEXT (+ npm\'s global bin): browser_cli_missing, the PowerShell command', r1);
  const winCli = machine('win-cli', { platform: 'win32', env: WIN_ENV, files: ['C:\\Users\\u\\AppData\\Roaming\\npm\\agent-browser.CMD'] });
  const r2 = (await op(winCli, 'builds')).ready;
  ok(gateOf(r2.cli.found) && r2.cli.path === 'C:\\Users\\u\\AppData\\Roaming\\npm\\agent-browser.CMD' && !r2.browser.found && gateOf(r2.step) && r2.step.code === 'browser_missing' && r2.step.command === 'agent-browser install', 'win32, the npm .CMD shim found (case-blind `Path`), no Chrome anywhere: browser_missing → agent-browser install', r2);
  const winReady = machine('win-ready', { platform: 'win32', env: WIN_ENV, files: ['C:\\Users\\u\\AppData\\Roaming\\npm\\agent-browser.CMD', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'] });
  const r3 = (await op(winReady, 'builds')).ready;
  ok(r3.step === null && r3.browser.kind === 'system' && r3.browser.path === 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'win32 with Chrome in Program Files: ready (no step)', r3);
  const macNoCli = machine('mac-nocli', { platform: 'darwin', cli: null, files: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] });
  const r4 = (await op(macNoCli, 'builds')).ready;
  ok(gateOf(r4.step) && r4.step.code === 'browser_cli_missing' && r4.step.command === 'npm install -g agent-browser && agent-browser install' && r4.step.shell === 'sh' && verdictOf(r4.browser.found), 'darwin, Chrome.app present but no CLI: browser_cli_missing, the sh command', r4);
  const macPw = machine('mac-pw', { platform: 'darwin' });
  fs.mkdirSync(path.join(macPw.home, 'Library', 'Caches', 'ms-playwright', 'chromium-1187'), { recursive: true });
  ok((await op(macPw, 'builds')).ready.browser.kind === 'playwright', 'darwin: Playwright\'s cache counts (agent-browser reads it)');
  const linDl = machine('lin-dl', { platform: 'linux', env: { PATH: '/usr/bin:/bin' } });
  fs.mkdirSync(path.join(linDl.home, '.agent-browser', 'browsers', 'chrome-141.0.7390.54'), { recursive: true });
  ok((await op(linDl, 'builds')).ready.browser.kind === 'downloaded', 'linux: its own downloaded build counts');
  const linSys = machine('lin-sys', { platform: 'linux', env: { PATH: '/opt/x/bin:/usr/bin' }, files: ['/opt/x/bin/google-chrome-stable'] });
  ok((await op(linSys, 'builds')).ready.browser.path === '/opt/x/bin/google-chrome-stable', 'linux: a Chrome on PATH counts');
  const linNone = machine('lin-none', { platform: 'linux', env: { PATH: path.join(ROOT, 'empty') } });
  ok((await op(linNone, 'builds')).ready.step.code === 'browser_missing', 'linux with nothing: browser_missing');
  // a START on a machine with no CLI: refused BY NAME with the step, NOTHING created there
  const id = 'bp-0a0b0c0d';
  const s1 = await op(winNoCli, 'start', { profileId: id });
  ok(s1.ok === false && s1.code === 'browser_cli_missing' && gateOf(s1.step) && gateOf(s1.step.command.includes('npm install -g agent-browser')) && !/agent-browser/.test(s1.error) && gateOf(/Agent browser panel/.test(s1.error)) && !fs.existsSync(path.join(winNoCli.home, '.agent-browser', 'vs-' + id)) && winNoCli.st.launches.length === 0, 'start with no CLI: browser_cli_missing + the step (the sentence never names the CLI — an agent reads it), the profile folder NOT created, nothing launched', s1);
  const Sm = mutant('src/browser-serve.js', '{ const cli = cliFact(bs); if (!cli.found)', '{ const cli = cliFact(bs); if (false)');
  const s1c = await Sm.runBrowserServeOp(winNoCli.bs, 'start', { profileId: id });
  ok(s1c.code !== 'browser_cli_missing' && verdictOf(fs.existsSync(path.join(winNoCli.home, '.agent-browser', 'vs-' + id))), 'CONTROL (the check removed): the start creates the folder and is not refused by name', s1c);
  // the CLI's OWN "no Chrome" verdict at a launch ⇒ browser_missing + the step (never a generic launch_failed)
  const noChrome = machine('lin-nochrome', { platform: 'linux', noChrome: true });
  const s2 = await op(noChrome, 'start', { profileId: id });
  ok(s2.ok === false && s2.code === 'browser_missing' && gateOf(s2.step) && s2.step.command === 'agent-browser install', 'a launch the CLI answers «Chrome not found. Checked: …» (its published words): browser_missing + agent-browser install', s2);
  const s2d = await op(machine('lin-nochrome-doctor', { platform: 'linux', failErr: '✗ No Chrome binary found' }), 'start', { profileId: id }), Sm2w = mutant('src/browser-serve.js', '/Chrome not found\\. Checked|No Chrome binary found/i', '/No Chrome binary found/i');   // stale-pins: kept — an earlier form of the line, written back by this red control
  ok(s2d.code === 'browser_missing' && (await Sm2w.runBrowserServeOp(noChrome.bs, 'start', { profileId: id })).code === 'launch_failed', 'the sentence its doctor says counts as well; RED (that one alone, as until 2.369.453): a real launch with no Chrome is a generic launch_failed, and the one command is never shown');
  const Sm2 = mutant('src/browser-serve.js', "if (!r.ok && /Chrome not found\\. Checked|No Chrome binary found/i.test(", "if (false && /No Chrome binary found/i.test(");
  ok((await Sm2.runBrowserServeOp(noChrome.bs, 'start', { profileId: id })).code === 'launch_failed', 'CONTROL (no translation): the same launch is a generic launch_failed');
  // REMOVE: the profile's OWN folder + its launch views (three: the planned config, the build, the WebMCP switch; two stand here); a sibling, a running browser, a link — each kept and said
  const m = machine('lin-rm', { platform: 'linux' });
  const ab = path.join(m.home, '.agent-browser');
  const own = path.join(ab, 'vs-' + id), sib = path.join(ab, 'vs-bp-0e0e0e0e');
  fs.mkdirSync(path.join(own, 'Default'), { recursive: true }); fs.writeFileSync(path.join(own, 'Default', 'Cookies'), 'x');
  fs.mkdirSync(sib, { recursive: true }); fs.writeFileSync(path.join(sib, 'Cookies'), 'keep');
  fs.mkdirSync(path.join(m.home, '.vibespace', 'browser-serve'), { recursive: true });
  fs.writeFileSync(S.planFileOf(m.bs, 'vs-' + id) , '{}'); fs.writeFileSync(S.buildFileOf(m.bs, 'vs-' + id), '{}');
  m.st.running.set('vs-' + id, true);
  const rr = await op(m, 'remove', { profileId: id });
  ok(rr.ok === false && rr.code === 'running' && verdictOf(fs.existsSync(own)), 'remove while its browser runs there: refused `running`, the folder kept', rr);
  m.st.running.delete('vs-' + id);
  const rm = await op(m, 'remove', { profileId: id });
  ok(gateOf(rm.ok) && rm.removed === true && rm.views === 2 && !fs.existsSync(own) && fs.readFileSync(path.join(sib, 'Cookies'), 'utf8') === 'keep' && !fs.existsSync(S.planFileOf(m.bs, 'vs-' + id)), 'remove: the profile\'s own folder + the launch views that stand there (two of the three) gone; a sibling profile untouched', rm);
  // 主开发 r15331 (3): THE FOLDER GOES OFF THE AGENT's LOOP — held at the file system's own remove, the machine answers another profile's ask
  // meanwhile, and the removal's answer waits until the folder is gone
  { const sSrcR = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), realRm = fs.promises.rm;
    const heldRemove = async (Serve) => {
      fs.mkdirSync(path.join(own, 'Default'), { recursive: true }); fs.writeFileSync(path.join(own, 'Default', 'Cookies'), 'x');
      let go, met, asked = 0, done = false; const gate = new Promise((r) => { go = r; }), reached = new Promise((r) => { met = r; });
      fs.promises.rm = async (p, o) => { const f = path.resolve(String(p)); if (f === own || path.dirname(f) === own) { asked++; met(); await gate; } return realRm.call(fs.promises, p, o); };   // r15851: its entries first, each awaited, then the folder
      try {
        const first = Serve.runBrowserServeOp(m.bs, 'remove', { profileId: id }).then((r) => { done = true; met(); return r; });
        await reached;   // held at its first remove, or (the red copy) over: a fact, never a wait by the clock
        const other = await Serve.runBrowserServeOp(m.bs, 'status', { profileId: 'bp-0e0e0e0e' });
        const mid = { asked, done, there: fs.existsSync(own), other: other.ok === true };
        go(); const r = await first;
        return { mid, removed: r.removed === true, gone: !fs.existsSync(own) };
      } finally { go(); fs.promises.rm = realRm; }
    };
    const h = await heldRemove(S);
    ok(h.mid.asked === 1 && !h.mid.done && h.mid.there && h.mid.other && h.removed && h.gone, 'remove: the folder goes through the asynchronous remove — another profile is answered meanwhile, and the answer comes once it is gone (r15331 (3))', h);
    const OnLoopS = mutantCopies('rps-r15331', REPO).load('src/browser-serve.js', anchored(anchored(sSrcR, 'await fs.promises.rm(f, { recursive: true, force: true, maxRetries: 2 });', 'fs.rmSync(f, { recursive: true, force: true, maxRetries: 2 });', 'the folder removed on the loop'), "(await fs.promises.readdir(dir, { encoding: 'buffer' }))", 'fs.readdirSync(dir)', 'its list read on the loop'), 'onloop');   // stale-pins: kept — the RED: the release's own call
    const hr = await heldRemove(OnLoopS);
    ok(hr.mid.asked === 0 && hr.mid.done && !hr.mid.there, 'RED (the remove on the loop, a copy): it never asks the asynchronous one, and all of it is over before the agent answers anything else', hr);
    // 主开发 r15384 (2) b: A BROWSER TOOL THAT GAVE NO ANSWER IN TIME (its call ended at its bound) is no word that nothing runs — refused by
    // name, the folder and the launch views left
    const silent = { ...m.bs, runtime: { ...m.bs.runtime, info: async () => ({ ok: false, active: false, pid: null, socketDir: null, version: null, raw: { ok: false, killed: true } }) } };
    const quietRemove = async (Serve) => {
      fs.mkdirSync(own, { recursive: true }); fs.writeFileSync(path.join(own, 'Cookies'), 'x'); fs.writeFileSync(S.planFileOf(m.bs, 'vs-' + id), '{}');
      const r = await Serve.runBrowserServeOp(silent, 'remove', { profileId: id });
      return { ok: r.ok, code: r.code || null, error: r.error || '', there: fs.existsSync(path.join(own, 'Cookies')), view: fs.existsSync(S.planFileOf(m.bs, 'vs-' + id)) };
    };
    const q = await quietRemove(S);
    ok(q.ok === false && q.code === 'browser_unread' && q.there && q.view && gateOf(q.error.includes(own)), 'remove while the browser tool gives no answer: refused `browser_unread`, the folder kept and named (r15384 (2) b)', q);
    const UnaskedS = mutantCopies('rps-r15384', REPO).load('src/browser-serve.js', anchored(sSrcR, "    if (noAnswer(st)) return { ok: false, code: 'browser_unread',", "    if (false) return { ok: false, code: 'browser_unread',", 'the silence read as nothing runs'), 'unasked');
    const qr = await quietRemove(UnaskedS);
    ok(qr.ok === true && !qr.there, 'RED (a copy that reads the silence as «nothing runs», the release\'s form): the folder goes under a browser that may still run', qr); }
  ok((await op(m, 'remove', { profileId: id })).removed === false, 'remove again: ok, nothing there (removed:false)');
  const bad = await op(m, 'remove', { profileId: '../../etc' });
  ok(bad.ok === false && bad.code === 'bad-request', 'remove of a non-id ("../../etc"): bad-request — the machine composes the path from an id only', bad);
  const outside = path.join(ROOT, 'outside'); fs.mkdirSync(outside, { recursive: true }); fs.writeFileSync(path.join(outside, 'keep.txt'), 'k');
  fs.symlinkSync(outside, own);
  const rl = await op(m, 'remove', { profileId: id });
  ok(rl.ok === false && rl.code === 'not_a_folder' && verdictOf(fs.existsSync(path.join(outside, 'keep.txt'))), 'a LINK where the folder should be: left as it is, its target untouched (never followed)', rl);
  fs.unlinkSync(own);
}

// ═══ ② THE AGENT CLIENT'S CAPABILITY GATE (the real DeviceManager method) + the daemon's hello ═══
console.log('— ② the capability gate');
{
  const ask = async (caps, action) => { const self = { connect: async () => ({ info: { capabilities: caps } }), _request: async () => ({ result: { ok: true, asked: action } }) }; try { return await DeviceManager.prototype.browserServe.call(self, action, { profileId: 'bp-0a0b0c0d' }); } catch (e) { return { thrown: e.code, message: e.message }; } };
  const old = await ask(['browser-serve', 'browser-builds'], 'remove');
  ok(old.thrown === 'remove_unsupported' && verdictOf(/upgrade the agent/.test(old.message)), 'an agent without `browser-remove` is never asked to remove: remove_unsupported by name', old);
  ok((await ask(['browser-serve', 'browser-builds', 'browser-remove'], 'remove')).asked === 'remove' && (await ask(['browser-serve'], 'status')).asked === 'status', 'with the capability it is asked; other ops are unchanged');
  const daemon = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  ok(gateOf(/capabilities: \[[^\]]*'browser-remove'[^\]]*\]/.test(daemon)) && verdictOf(S.BROWSER_SERVE_OPS.includes('remove')), 'the daemon announces `browser-remove`; `remove` is in the shared op table');
}

// ═══ ②b B-e799: THE STRUCTURED STOP — the machine's `stop` answers its OUTCOME in fields (capability `browser-stop-facts`) ═══
// The hub's keeper reads these fields, never the op's words. A pid that outlives the grace is REPORTED, never signalled by the op.
console.log('— ②b the structured stop: the outcome in fields, the gate, the announcement');
{
  // the gate (the REAL DeviceManager method): a stop asked WITH facts of an agent that does not announce them is refused BY NAME,
  // before any request — its words true to how an agent is updated (the hub pushes its signed agent at the machine's next connection)
  const askP = async (caps, action, params) => { let asked = 0; const self = { connect: async () => ({ info: { capabilities: caps, daemonVersion: '2.369.414' } }), _request: async () => { asked++; return { result: { ok: true, asked: action } }; } }; try { const r = await DeviceManager.prototype.browserServe.call(self, action, params); return { ...r, asked }; } catch (e) { return { thrown: e.code, message: e.message, asked }; } };
  const OLD = ['browser-serve', 'browser-builds', 'browser-remove'], NEW = [...OLD, 'browser-stop-facts'];
  const g0 = await askP(OLD, 'stop', { profileId: 'bp-0a0b0c0d', facts: true });
  ok(g0.thrown === 'stop_facts_unsupported' && g0.asked === 0 && gateOf(/\(2\.369\.414\) predates the structured stop answer/.test(g0.message)) && gateOf(/updates it by itself when the machine next connects/.test(g0.message)) && verdictOf(/do not try to update it yourself/.test(g0.message)),
    'B-e799: an agent without `browser-stop-facts` is NEVER asked a stop with facts — refused by name, its words true to the update road (the hub updates it at its next connection; never by the asker)', g0);
  const g1 = await askP(NEW, 'stop', { profileId: 'bp-0a0b0c0d', facts: true }), g2 = await askP(OLD, 'stop', { profileId: 'bp-0a0b0c0d' });
  ok(g1.asked === 1 && g1.ok === true && g2.asked === 1 && g2.ok === true, 'B-e799: with the capability it is asked; a stop WITHOUT facts (a person\'s own stop) is asked of an older agent as before', { g1, g2 });
  const daemon = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  ok(verdictOf(/capabilities: \[[^\]]*'browser-stop-facts'[^\]]*\]/.test(daemon)), 'B-e799: the daemon announces `browser-stop-facts`');

  // the op's five outcomes over a stand-in machine (its runtime injected per case; the grace shortened to 50 ms)
  const m = machine('stop-facts', { files: ['/usr/bin/google-chrome'] });
  const SF = 'bp-5f5f0e79', place = S.placeOf(m.bs, SF);
  fs.mkdirSync(place.dir, { recursive: true });
  const stopWith = (rt) => S.runBrowserServeOp({ ...m.bs, runtime: { ...m.bs.runtime, ...rt }, stopGraceMs: 50 }, 'stop', { profileId: SF, facts: true });
  const DEAD = noProcessPid(1);   // a pid no process holds (past the kernel's limit, r11152: the stand-in daemon is gone the moment its close runs)
  const sStopped = await stopWith({ info: async () => ({ active: true, pid: DEAD }), closeAll: async () => ({ ok: true }) });
  const sSurvived = await stopWith({ info: async () => ({ active: true, pid: process.pid }), closeAll: async () => ({ ok: true }) });   // a pid that lives on (this suite's own: the op never signals)
  const sFailed = await stopWith({ info: async () => ({ active: true, pid: process.pid }), closeAll: async () => ({ ok: false, stderr: 'close --all: the daemon did not answer' }) });
  const sNone = await stopWith({ info: async () => ({ active: false, pid: null }), closeAll: async () => ({ ok: true }) });
  // round wvdrkjdvx (1): a lock whose pid is ALIVE but names no folder of ours (a recycled pid — here this suite's own node) is FREE
  // by the owner rule (browser-profiles profileLockVerdict) ⇒ «not_running», never «not ours»
  const lockAt = path.join(place.dir, 'SingletonLock');
  fs.symlinkSync(`${os.hostname()}-${process.pid}`, lockAt);   // written on THIS machine (a lock of another hostname is the verdict's other rule)
  const sRecycled = await stopWith({ info: async () => ({ active: false, pid: null }), closeAll: async () => ({ ok: true }) });
  fs.unlinkSync(lockAt);
  // (4) the fields ONLY when asked: a stop without facts (a person's own stop) answers today's shape
  const sPlain = await S.runBrowserServeOp({ ...m.bs, runtime: { ...m.bs.runtime, info: async () => ({ active: true, pid: DEAD }), closeAll: async () => ({ ok: true }) }, stopGraceMs: 50 }, 'stop', { profileId: SF });
  ok(gateOf(sStopped.ok) && sStopped.outcome === 'stopped' && gateOf(sStopped.daemon) && sStopped.daemon.pid === DEAD && sStopped.survivors.length === 0, 'B-e799: our daemon gone after the grace ⇒ outcome «stopped», its pid named', sStopped);
  ok(gateOf(sSurvived.ok) && sSurvived.outcome === 'survived' && sSurvived.survivors.length === 1 && sSurvived.survivors[0].pid === process.pid && gateOf(Number.isInteger(sSurvived.survivors[0].starttime)) && verdictOf(/still alive/.test(sSurvived.left || '')),
    'B-e799: a daemon alive after the grace ⇒ «survived» with its pid and start time (the words `left` kept for an older hub; the process NOT signalled)', sSurvived);
  ok(sFailed.ok === false && sFailed.code === 'stop_failed' && sFailed.outcome === 'failed', 'B-e799: a close that failed with the daemon still alive ⇒ «failed» (ok:false, its own code)', sFailed);
  ok(gateOf(sNone.ok) && sNone.outcome === 'not_running' && sNone.daemon === null, 'B-e799: nothing of ours ran and nothing holds its folder ⇒ «not_running»', sNone);
  ok(gateOf(sRecycled.ok) && sRecycled.outcome === 'not_running' && !sRecycled.holder, 'B-e799 (round wvdrkjdvx 1): a stale lock whose pid is alive but names no folder of ours (a recycled pid) ⇒ «not_running» — the owner rule says free, never «not ours»', sRecycled);
  ok(gateOf(sPlain.ok) && sPlain.closed === 1 && !('outcome' in sPlain) && !('survivors' in sPlain), 'B-e799 (round wvdrkjdvx 4): a stop asked WITHOUT facts (a person\'s own stop) answers today\'s shape — no outcome fields: its road is kept', sPlain);
  // the PURE outcome over the LOCK VERDICT's facts (a fast suite starts no real program): who holds the folder is judged by
  // browser-profiles profileLockVerdict — the keeper's launch mark, or the browser CLI's own --remote-debugging-port=0 on a folder
  // VibeSpace minted; the real driver scrubs every AGENT_BROWSER_* from its Chrome, so the environment is no witness
  const HOST = 'stand-in-machine', D0 = place.dir;
  const holderOf = (argv, extra = {}) => ({ lock: { host: HOST, pid: 4321 }, holder: { pid: 4321, alive: true, starttime: 777, cmdline: ['chrome', `--user-data-dir=${D0}`, ...argv].join('\0'), dirs: [D0], parentIsDaemon: false, ...extra } });
  const pure = (S2, o) => S2.stopFactsOf({ daemon: null, closed: { ok: true }, daemonAlive: false, dir: D0, mark: SF, hostname: HOST, ...o });
  const OWN_PRE = holderOf(['--remote-debugging-port=0']), OWN_MARK = holderOf([B.keeperMarkArg(SF)]), PERSON = holderOf([]);
  const pOwnPre = pure(S, { before: { active: false }, lockFacts: OWN_PRE }), pOwnMark = pure(S, { before: { active: false }, lockFacts: OWN_MARK }), pPerson = pure(S, { before: { active: false }, lockFacts: PERSON });
  const pLinger = pure(S, { before: { active: true }, daemon: { pid: DEAD, starttime: null }, lockFacts: OWN_PRE });   // (2) the daemon ended in the grace, its Chrome still holds the folder
  const pIdle = pure(S, { before: { active: false }, daemon: { pid: DEAD, starttime: null }, lockFacts: { lock: null, holder: null } });   // (3) an idle daemon, no browser, ended
  ok(pOwnPre.outcome === 'survived' && pOwnPre.survivors[0].pid === 4321 && pOwnMark.outcome === 'survived' && pPerson.outcome === 'not_ours' && pPerson.holder.user === true && pPerson.holder.pid === 4321,
    'B-e799 (round wvdrkjdvx 1): OUR OWN orphan (the CLI\'s --remote-debugging-port=0, or the keeper\'s launch mark) ⇒ «survived», named; a browser with no mark of ours ⇒ «not_ours», user', { pOwnPre, pOwnMark, pPerson });
  ok(pLinger.outcome === 'survived' && verdictOf(pLinger.survivors.some((x) => x.pid === 4321)), 'B-e799 (round wvdrkjdvx 2): the daemon ended inside the grace while OUR Chrome still holds the folder ⇒ «survived» (never «stopped» with its memory still there)', pLinger);
  ok(pIdle.outcome === 'not_running' && pIdle.daemonEnded === true, 'B-e799 (round wvdrkjdvx 3): an idle daemon with no browser, then ended ⇒ «not_running» with daemonEnded (the words say what happened)', pIdle);
  // RED (two copies): (1) today's environment rule — the holder judged by its namespace — calls OUR OWN orphan «not ours» (the false
  // cause a person would read); (2) the lock read only when the daemon was not active — a lingering Chrome after the grace is «stopped»
  const SSRC = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
  const MS = mutantCopies('rps-stop-holder', REPO);
  const S_ENV = MS.load('src/browser-serve.js', anchored(anchored(SSRC, "  const ownHolder = v.kind === 'own-orphan' && hh ? hh : null;", "  const ownHolder = lf.holder && lf.holder.namespace === 'vs-' + String(mark) && hh ? hh : null;", 'e799-env-rule'), "  if (!ran && v.kind === 'foreign' && hh) return", "  if (!ran && hh) return", 'e799-env-foreign'), 'e799-env-rule');
  const S_LATE = MS.load('src/browser-serve.js', anchored(SSRC, "  if (ownHolder) return { outcome: 'survived'", "  if (!ran && ownHolder) return { outcome: 'survived'", 'e799-lock-not-active-only'), 'e799-lock-not-active-only');
  const rEnv = pure(S_ENV, { before: { active: false }, lockFacts: OWN_PRE }), rLate = pure(S_LATE, { before: { active: true }, daemon: { pid: DEAD, starttime: null }, lockFacts: OWN_PRE });
  ok(rEnv.outcome === 'not_ours' && rLate.outcome === 'stopped', 'B-e799 RED (two copies): the environment rule calls our own orphan «not ours» (a false cause); the lock read only when the daemon was not active calls a lingering Chrome «stopped» (FREED with its memory there)', { rEnv: rEnv.outcome, rLate: rLate.outcome });
}

// ═══ ②c ROW B-456e, THE MACHINE'S HALF: a profile's folder names the VibeSpace that started it (capability `browser-owner`) ═══
// The harm the row names is the test: no scene in which two hubs write one profile folder. The real op table over fake machines; every
// call of a machine's runtime is logged with the owner that stood at that moment, so an ORDER is judged, never a clock.
if (OWNER_LEGS) console.log('— ②c whose a browser profile is: kept in its folder, asked by every op, taken over by a person\'s press only');
if (OWNER_LEGS) {
  const X = 'habcdefghij', Y = 'hzyxwvutsrq', PID = noProcessPid(1), RUNS = { pid: PID, starttime: null };
  const world = (name, opts = {}) => {
    const m = machine('own-' + name, { files: ['/usr/bin/google-chrome'], ...opts }), id = 'bp-0b456e01', place = S.placeOf(m.bs, id), calls = [], said = [];
    const file = path.join(place.dir, S.OWNER_FILE), base = m.bs.runtime, hold = {};
    const who = () => { const o = S.ownerOf(place.dir); return o.state === 'named' ? o.hub : o.state; };
    m.bs.runtime = Object.fromEntries(Object.keys(base).map((k) => [k, async (...a) => { calls.push(`${k}:${who()}`); if (hold[k]) await hold[k]; return base[k](...a); }]));
    m.bs.log = { warn: (l) => said.push(String(l)) }; m.bs.stopGraceMs = 50;
    // the machine's process table: the driver's process while the tool calls it active, and a Chrome under it unless `alone` says there is none
    const table = { alone: false, unread: false };
    m.bs.daemonRows = async () => (table.unread || !m.st.running.get('vs-' + id) ? [] : [{ pid: PID, ppid: 1, starttime: null, argv: ['/opt/agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(table.alone ? [] : [{ pid: noProcessPid(2), ppid: PID, starttime: null, argv: ['/opt/chrome/chrome', '--remote-debugging-port=0'] }])]);
    const ask = (hub, action, more = {}, T = S) => T.runBrowserServeOp(m.bs, action, { profileId: id, ...(hub ? { hub, hubName: hub === X ? 'desk-one' : 'desk-two' } : {}), ...more });
    return { m, id, dir: place.dir, file, calls, said, hold, who, ask, table, runs: () => m.st.running.get('vs-' + id) === true, clear: () => { calls.length = 0; } };
  };
  const SRC_S = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), MO = mutantCopies('rps-owner', REPO);
  const red = (name, from, to) => MO.load('src/browser-serve.js', anchored(SRC_S, from, to, name), name);
  const OPS = ['start', 'stop', 'cdp-url', 'end-daemon', 'remove'];
  ok(JSON.stringify([...S.OWNED_OPS].sort()) === JSON.stringify([...OPS].sort()) && S.BROWSER_SERVE_OPS.every((o) => S.OWNED_OPS.includes(o) || ['version', 'status', 'builds'].includes(o)),
    'every op of the table is owned, or one of the three that only answer (a new op must say which it is)', S.BROWSER_SERVE_OPS);

  // 1 · THE OWNER WRITTEN, AND EVERY OTHER HUB REFUSED BY NAME
  const w = world('two');
  const s1 = await w.ask(X, 'start');
  const doc = JSON.parse(fs.readFileSync(w.file, 'utf8'));
  ok(s1.ok === true && s1.owner.state === 'mine' && s1.owner.claimed === 'new' && doc.hub === X && doc.name === 'desk-one' && Number.isFinite(doc.at) && (fs.statSync(w.file).mode & 0o777) === 0o600 && w.calls.indexOf(`launch:${X}`) >= 0,
    'the first start writes whose the profile is INSIDE its folder (0600) before the browser runs on it, and says the profile is new', { s1, doc, calls: w.calls });
  w.clear();
  const no = {}; for (const o of OPS) no[o] = await w.ask(Y, o, o === 'end-daemon' ? RUNS : {});
  ok(OPS.every((o) => no[o].ok === false && no[o].code === 'another_hub' && no[o].owner.state === 'another' && no[o].owner.id === X && no[o].owner.name === 'desk-one' && no[o].owner.at === doc.at) && w.calls.length === 0 && w.runs() && fs.existsSync(w.dir) && w.who() === X,
    'another VibeSpace\'s start, stop, address, daemon\'s end and removal: each refused `another_hub` with NOTHING asked of the browser and the folder as it was', { no, calls: w.calls });
  ok(OPS.every((o) => !/desk-one/.test(no[o].error)) && w.said.length === 1 && !/desk-one/.test(w.said.join('\n')), 'the owner\'s computer name is a field of the answer only: in no message, in no journal line', { said: w.said });
  const st1 = await w.ask(Y, 'status');
  ok(st1.ok === true && st1.active === true && st1.pid === PID && st1.owner.state === 'another' && st1.owner.id === X, 'its status is answered to anyone, with whose it is (a press needs both)', st1);
  w.m.st.running.delete('vs-' + w.id);
  const Open = red('no-verdict', "  if (o.state === 'none' || (o.state === 'named' && hub && o.hub === hub)) return null;", '  return null;   /* RED: nobody is asked whose it is */');
  const open1 = await w.ask(Y, 'remove', {}, Open);
  ok(open1.ok === true && open1.removed === true && !fs.existsSync(w.dir), 'RED (the owner never asked, the release\'s way): the other VibeSpace\'s Delete removes the signed-in folder', open1);

  // 2 · THE OWNER ITSELF: a restart, a stop, its address, a restored backup (the same id), a Delete — with no word
  const w2 = world('own');
  await w2.ask(X, 'start'); const at1 = JSON.parse(fs.readFileSync(w2.file, 'utf8')).at;
  fs.writeFileSync(w2.file, JSON.stringify({ hub: X, at: at1 - 86400e3, name: 'desk-one' }));   // yesterday's own start
  const again = await w2.ask(X, 'start'), at2 = JSON.parse(fs.readFileSync(w2.file, 'utf8')).at, addr = await w2.ask(X, 'cdp-url'), stop2 = await w2.ask(X, 'stop'), end2 = await w2.ask(X, 'end-daemon', RUNS), rm2 = await w2.ask(X, 'remove');
  ok(again.ok === true && !('claimed' in again.owner) && again.owner.at === at2 && at2 !== at1 - 86400e3 && addr.ok === true && stop2.ok === true && end2.code === 'not_that_daemon' && rm2.removed === true && !fs.existsSync(w2.dir), 'the owner\'s own ops pass with no word, whatever the time in the file; its Delete takes the record with the folder', { again, addr, stop2, end2, rm2 });
  ok(S.ownerRefusal({ state: 'named', hub: X }, X, 'remove') === null, 'THE NAMED LIMIT (r15164 (1)): a copy on another computer that keeps the SAME id is not told apart here — the id alone decides');

  // 3 · A PROFILE MADE BEFORE THE RECORD: the first hub that starts it takes it, and that is said
  const w3 = world('old');
  fs.mkdirSync(path.join(w3.dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(w3.dir, 'Default', 'Cookies'), 'signed in');
  const q3 = await w3.ask(Y, 'status'), b3 = await w3.ask(Y, 'stop');
  ok(q3.owner.state === 'none' && q3.exists === true && b3.ok === true && w3.who() === 'none', 'a folder with no record and nothing running: its status says none, a stop answers as before and records nothing', { q3, b3 });
  const s3 = await w3.ask(X, 'start'), n3 = await w3.ask(Y, 'start');
  ok(s3.ok === true && s3.owner.claimed === 'old' && w3.said.some((l) => /no owner was recorded/.test(l)) && n3.code === 'another_hub' && fs.readFileSync(path.join(w3.dir, 'Default', 'Cookies'), 'utf8') === 'signed in',
    'an old profile belongs to the first VibeSpace that starts it — the answer says so (`claimed: old`), the agent\'s journal too; the next one is refused, its sign-ins untouched', { s3, said: w3.said, n3 });

  // 3b · NO RECORD, AND A BROWSER ALREADY RUNS (started before the record existed): only the hub whose own record names its daemon goes on
  const w3b = world('old-running'); await w3b.ask(null, 'start'); w3b.clear();
  const u3 = []; for (const o of ['start', 'stop', 'cdp-url']) u3.push(await w3b.ask(Y, o, o === 'stop' ? { daemon: { pid: PID + 1, starttime: null } } : {}));
  ok(u3.every((r) => r.ok === false && r.code === 'owner_unknown' && r.browser.pid === PID && r.owner.state === 'none') && w3b.calls.every((c) => c.startsWith('info:')) && w3b.runs() && w3b.who() === 'none',
    'no record and a browser running: a start, a stop and an address asked by a VibeSpace that cannot name its daemon are refused `owner_unknown` — nothing joined, closed, handed out or taken', { u3, calls: w3b.calls });
  const mine3 = await w3b.ask(X, 'cdp-url', { daemon: RUNS }), took3 = await w3b.ask(X, 'start', { daemon: RUNS });
  const copy3 = await w3b.ask(null, 'stop');
  ok(mine3.ok === true && mine3.owner.claimed === 'old' && mine3.owner.state === 'mine' && took3.ok === true && !('claimed' in took3.owner) && w3b.who() === X && copy3.code === 'hub_unnamed' && w3b.runs(), 'the VibeSpace whose record names that daemon has its address, and whose it is stands from then on: an older copy\'s Stop no longer closes it', { mine3, took3, copy3 });
  const Joins = red('no-meets', "    if (!hub || ownerOf(dir).state !== 'none') return null;", '    return null;   /* RED: a running browser is joined, whoever started it */');
  const w3c = world('red-old-running'); await w3c.ask(null, 'start'); w3c.clear();
  const j3 = await w3c.ask(Y, 'start', {}, Joins);
  ok(j3.ok === true && w3c.who() === Y && !!j3.cdpUrl, 'RED (nobody proves the running browser): the other VibeSpace\'s plain start takes the folder and is handed the browser that runs there', j3);

  // 3b′ · AN ASK THAT FAILED IS NOT «NOTHING RUNS»
  const UNREAD = async () => ({ ok: false, active: false, pid: null });
  const w3u = world('unread'); await w3u.ask(null, 'start'); w3u.clear(); const info3 = w3u.m.bs.runtime.info; w3u.m.bs.runtime.info = UNREAD;
  const un3 = await w3u.ask(Y, 'start'); w3u.m.bs.runtime.info = info3; await w3u.ask(X, 'start', { daemon: RUNS }); w3u.m.bs.runtime.info = UNREAD; w3u.clear();
  const un3p = await w3u.ask(Y, 'start', { take: { owner: X, browser: null } });
  ok(un3.code === 'browser_unread' && un3p.code === 'browser_unread' && un3p.owner.id === X && w3u.runs() && w3u.who() === X && w3u.calls.length === 0, 'the machine\'s browser tool did not say whether one runs: a start and a press are refused `browser_unread`, nothing joined and nothing closed unseen', { un3, un3p, calls: w3u.calls });
  const Blind = red('unread-is-idle', '  if (!i || i.ok === false) return', '  if (false) return');
  await w3u.ask(Y, 'start', { take: { owner: X, browser: null } }, Blind);
  ok(w3u.calls.includes(`closeAll:${X}`) && w3u.who() === Y, 'RED (an ask that failed read as «nothing runs»): the press closes a browser the person was never shown', w3u.calls);

  // 3b″ · A DRIVER THAT HANGS, under a browser from before the record: the process table names the very one this hub's own record names, so the
  // person's Stop goes on to the close and the start's sentence names Restart. Another's number, or no such table (a Mac), proves nothing
  const SILENT = async () => ({ ok: false, active: false, pid: null, raw: { killed: true } });
  const hung3 = async (name, op, { T = S, daemon = RUNS, unread = false } = {}) => { const v = world(name); await v.ask(null, 'start'); v.m.bs.runtime.info = SILENT; v.table.unread = unread; v.clear(); const r = await v.ask(X, op, { daemon }, T); return { ok: r.ok, code: r.code || null, said: r.error || '', who: v.who(), calls: v.calls.join(), runs: v.runs() }; };
  const hs3 = await hung3('hung-stop', 'stop'), hb3 = await hung3('hung-start', 'start'), STRANGER = { daemon: { pid: PID + 1, starttime: null } }, hx3 = await hung3('hung-another', 'stop', STRANGER), hm3 = await hung3('hung-no-table', 'stop', { unread: true });
  ok(hs3.ok === true && !hs3.runs && hs3.calls === `closeAll:${X}` && hb3.code === 'browser_unread' && /or the user presses Restart on its row/.test(hb3.said) && hb3.who === X && hb3.calls === '' && hb3.runs, 'a browser from before the record whose driver hangs: the VibeSpace whose record names that driver closes it with a Stop, and its start is refused with the words that name Restart', { hs3, hb3 });
  ok([hx3, hm3].every((r) => r.code === 'browser_unread' && !/presses Restart/.test(r.said) && r.who === 'none' && r.calls === '' && r.runs), 'the same named by another number, or on a machine whose process table names no driver: refused `browser_unread`, nothing closed, nothing taken', { hx3, hm3 });
  const hs3r = await hung3('red-hung-stop', 'stop', { T: red('hung-is-nobodys', 'const runs = silent ? await driverStands(bs, p.daemon) : seen;', 'const runs = seen;') }), hx3r = await hung3('red-hung-another', 'stop', { ...STRANGER, T: red('named-is-proven', '  return d && namesIt(named, d) ? d : null;', '  return named;') });
  ok(hs3r.code === 'browser_unread' && hs3r.runs, 'RED (a driver that hangs is nobody\'s): the person\'s Stop is refused for as long as it hangs, and the browser runs on', hs3r);
  ok(hx3r.ok === true && !hx3r.runs, 'RED (the number taken at its word): a Stop that names another driver closes this browser', hx3r);
  // …and a machine that has NO browser tool: a Stop answers as at the release, so a Restart reaches the start that names what to install
  const bare3 = async (name, T = S) => { const v = world(name, { cli: null }); fs.mkdirSync(v.dir, { recursive: true }); Object.assign(v.m.bs.runtime, { info: UNREAD, closeAll: async () => ({ ok: false, error: 'the tool is not there' }) }); return { stop: await v.ask(X, 'stop', {}, T), start: await v.ask(X, 'start', {}, T), look: await v.ask(X, 'status', {}, T), older: await v.ask(null, 'status', {}, T) }; };
  const bt3 = await bare3('no-tool'), bt3r = await bare3('red-no-tool', red('no-tool-asked', '    if (!cliFact(bs).found) return null;', '    if (false) return null;'));
  ok(bt3.stop.ok === true && bt3.start.code === 'browser_cli_missing' && bt3r.stop.code === 'browser_unread', 'no browser tool on the machine: the Stop goes through and the start names what is missing (RED, a tool that is not there asked: «ask again in a moment», for ever)', { bt3, red: bt3r.stop });
  const wl3 = world('look-unread'); wl3.m.bs.runtime.info = UNREAD; const lk3 = await wl3.ask(X, 'status');
  ok(bt3.look.unread === true && bt3.look.step.code === 'browser_cli_missing' && bt3.look.step.command === bt3.start.step.command && bt3.older.unread === true && !('step' in bt3.older) && lk3.unread === true && !('step' in lk3), '…and its look says so with the same one command, which the press reads first; a VibeSpace that names no hub, and a tool that is there and did not answer, are told as before', { look: bt3.look, older: bt3.older, there: lk3 });

  // 3c · A START THAT FAILS TAKES NOTHING
  const w3d = world('fails', { failSay: 'the driver refused' }); fs.mkdirSync(w3d.dir, { recursive: true });
  const f3 = await w3d.ask(Y, 'start'), miss3 = await w3d.ask(Y, 'start', { browser: { kind: 'build', version: '151.0.7922.34' } });
  ok(f3.ok === false && f3.code === 'launch_failed' && !('claimed' in f3.owner) && f3.owner.state === 'none' && w3d.who() === 'none' && miss3.code === 'browser_build_missing' && w3d.calls.filter((c) => c.startsWith('launch')).length === 1 && !('closed' in f3),
    'a plain start whose launch fails gives the folder back, and one whose build is not here never takes it: the VibeSpace it belongs to is not refused later', { f3, miss3, calls: w3d.calls });
  const w3f = world('fails-unread', { failSay: 'the driver refused' }); let asks3 = 0; w3f.m.bs.runtime.info = async () => (++asks3 === 1 ? { ok: true, active: false, pid: null } : UNREAD());
  const f3u = await w3f.ask(X, 'start');
  ok(f3u.ok === false && asks3 === 2 && w3f.who() === X && f3u.owner.claimed === 'new', 'a failed start that cannot read whether its browser came up keeps the record: a browser may run there', { f3u, asks3 });
  const Keeps = red('failed-start-keeps', '  if (took && now.runs === null &&', '  if (false &&');
  const w3e = world('red-fails', { failSay: 'the driver refused' }); await w3e.ask(Y, 'start', {}, Keeps);
  ok(w3e.who() === Y && (await w3e.ask(X, 'start')).code === 'another_hub', 'RED (the record left behind): a start that started nothing locks the other VibeSpace out');

  // 3c″ · A FOLDER THAT A FAILED START MADE ITSELF keeps one word: whose start that was. No owner — but the VibeSpace that made it knows it for its own (a known copy would else be locked out of its own new profile)
  const docOf = (v) => { try { return JSON.parse(fs.readFileSync(v.file, 'utf8')); } catch { return null; } };
  const made3 = async (name, T = S, more = {}) => {
    const v = world(name, { noChrome: true }), had = fs.existsSync(v.dir), first = await v.ask(X, 'start', more, T), doc = docOf(v), mode = doc ? fs.statSync(v.file).mode & 0o777 : null;
    return { v, had, first, doc, mode, who: v.who(), mine: (await v.ask(X, 'status', {}, T)).owner, theirs: (await v.ask(Y, 'status', {}, T)).owner };
  };
  const k3 = await made3('word'), k3s = await k3.v.ask(X, 'start'), k3d = docOf(k3.v); k3.v.m.st.noChrome = false; const k3n = await k3.v.ask(X, 'start');
  ok(!k3.had && k3.first.code === 'browser_missing' && k3.first.owner.state === 'none' && k3.first.owner.made === true && k3.who === 'none' && k3.doc.made === X && !('hub' in k3.doc) && !('name' in k3.doc) && k3.mode === 0o600 && k3.mine.made === true && !('made' in k3.theirs) && !JSON.stringify(k3.theirs).includes(X),
    'a first start on a machine with no Chrome: the folder it made names no owner and keeps the word of whose start it was (0600) — said to that VibeSpace alone', { first: k3.first, doc: k3.doc, mine: k3.mine, theirs: k3.theirs });
  ok(k3s.code === 'browser_missing' && k3d.made === X && k3n.ok === true && k3.v.who() === X && docOf(k3.v).made === undefined && !('made' in k3n.owner), 'a second failure keeps the word; once Chrome is there the same VibeSpace\'s start takes the folder, and the owner stands in the word\'s place', { again: k3s.code, d: k3d, next: k3n });
  const k3r = await made3('red-word', red('no-word', 'if (own.made && bareFolder(dir)) word(); else fs.unlinkSync(ownerFileOf(dir));', 'fs.unlinkSync(ownerFileOf(dir));'));
  ok(k3r.first.code === 'browser_missing' && k3r.doc === null && !('made' in k3r.mine), 'RED (the failed start\'s record taken away and nothing left): the folder it made is a folder nobody explains', { doc: k3r.doc, mine: k3r.mine });
  const k3b = await made3('word-build', S, { browser: { kind: 'build', version: '151.0.7922.34' } }), k3br = await made3('red-word-build', red('no-word-before-launch', 'else if (own.made && !own.claimed && bareFolder(dir)) {', 'else if (false) {'), { browser: { kind: 'build', version: '151.0.7922.34' } });
  ok(k3b.first.code === 'browser_build_missing' && k3b.doc.made === X && k3b.mine.made === true && k3br.first.code === 'browser_build_missing' && fs.existsSync(k3br.v.dir) && k3br.doc === null, 'the same where the chosen Chrome is not there and nothing was launched (RED: the folder is left with no word)', { doc: k3b.doc, red: k3br.doc });
  ok(!('made' in f3.owner) && docOf(w3d) === null, 'a folder that was there before the start keeps no such word: a failed start says nothing of who made it', { f3: f3.owner });
  // …and what ends the word: another VibeSpace's browser on that folder, and one too old to name itself; another's FAILED start changes nothing of it
  const k3y = await made3('word-other'), k3yf = await k3y.v.ask(Y, 'start'), k3yd = docOf(k3y.v); k3y.v.m.st.noChrome = false; const k3yo = await k3y.v.ask(Y, 'start'), k3yx = await k3y.v.ask(X, 'start');
  ok(k3yf.code === 'browser_missing' && !('made' in k3yf.owner) && k3yd.made === X && k3yo.ok === true && k3y.v.who() === Y && k3yx.code === 'another_hub', 'another VibeSpace\'s start that fails there too leaves the word as it was; one whose browser comes up owns the folder, and the word is gone', { after: k3yd, next: k3yx.code });
  // …and IT COUNTS IN A FOLDER THAT HOLDS NOTHING ELSE: what a browser wrote there may be another's sign-ins, whichever road put that browser there — a VibeSpace that names no hub, an agent from before the record (it reads no file and takes none away)
  const signed3 = (v) => { fs.mkdirSync(path.join(v.dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(v.dir, 'Default', 'Cookies'), 'signed in'); };
  const used3 = async (name, T = S) => { const m = await made3(name), v = m.v; v.m.st.noChrome = false; const s = await v.ask(null, 'start', {}, T); signed3(v); v.m.st.running.delete('vs-' + v.id); return { formed: m.mine.made === true && s.ok === true && docOf(v).made === X, mine: (await v.ask(X, 'status', {}, T)).owner }; };
  const k3o = await used3('word-used'), k3or = await used3('red-word-used', red('word-in-a-used-folder', '...(bareFolder(dir) ? { made: String(v.made) } : {})', 'made: String(v.made)'));
  ok(k3o.formed && k3o.mine.state === 'none' && !('made' in k3o.mine) && k3or.formed && k3or.mine.made === true, 'a VibeSpace that names no hub had its browser there: the word is still in the file and says nothing any more (RED: the folder with that one\'s sign-ins is still called the first one\'s own)', { mine: k3o.mine, red: k3or });
  const wrote3 = async (name, T = S) => { const v = world(name, { failSay: 'the display went away' }), launch = v.m.bs.runtime.launch; v.m.bs.runtime.launch = async (ns, o) => { signed3(v); return launch(ns, o); }; const r = await v.ask(X, 'start', {}, T); return { code: r.code, owner: r.owner, doc: docOf(v) }; };
  const k3w = await wrote3('word-after-browser'), k3wr = await wrote3('red-word-after-browser', red('word-after-a-browser', 'if (own.made && bareFolder(dir)) word(); else fs.unlinkSync(ownerFileOf(dir));', 'if (own.made) word(); else fs.unlinkSync(ownerFileOf(dir));'));
  ok(k3w.code === 'launch_failed' && k3w.doc === null && !('made' in k3w.owner) && k3wr.code === 'launch_failed' && k3wr.doc.made === X, 'a first start whose browser wrote there before it failed leaves no word at all (RED: a word on a folder that is not empty)', { r: k3w, red: k3wr });
  // …and only the call that MADE the folder leaves it: a look that failed (ESTALE, EIO) reads as «not there», and that is no making
  const blind3 = async (name, T = S) => { const v = world(name, { noChrome: true }), st3 = fs.statSync; fs.mkdirSync(v.dir, { recursive: true }); fs.statSync = (f, ...a) => { if (String(f) === v.dir) throw Object.assign(new Error('ESTALE: stale file handle'), { code: 'ESTALE' }); return st3(f, ...a); }; let r; try { r = await v.ask(X, 'start', {}, T); } finally { fs.statSync = st3; } return { code: r.code, doc: docOf(v) }; };
  const k3u = await blind3('word-unseen'), k3ur = await blind3('red-word-unseen', red('not-seen-is-not-made', "if (made !== undefined /* THIS call made it: `had` reads a stat that failed as «not there» */) own.made = own.hub;", 'if (!had) own.made = own.hub;'));
  ok(k3u.code === 'browser_missing' && k3u.doc === null && k3ur.code === 'browser_missing' && k3ur.doc.made === X, 'a folder that was there and could not be looked at keeps no such word (RED: it is said to be this start\'s own)', { r: k3u, red: k3ur });

  // 3c′ · THE DRIVER'S PROCESS IS NOT A BROWSER: the real driver's stands after a start that failed, with no Chrome under it
  const leaves3 = async (name, T = S, unread = false) => {
    const v = world(name, { failSay: 'the driver refused' }), launch = v.m.bs.runtime.launch;
    v.m.bs.runtime.launch = async (ns, o) => { const r = await launch(ns, o); if (!r.ok) { v.m.st.running.set(ns, true); v.table.alone = true; } else v.table.alone = false; return r; };
    v.table.unread = unread; const failed = await v.ask(X, 'start', {}, T), after = v.who(), st = await v.ask(Y, 'status', {}, T);
    v.m.st.failSay = null; v.clear(); return { v, failed, after, st, next: await v.ask(Y, 'start', {}, T) };
  };
  const l3 = await leaves3('fails-leaves'), l3u = await leaves3('fails-leaves-unread', S, true);
  ok(l3.failed.code === 'launch_failed' && l3.after === 'none' && l3.st.active === true && l3.st.daemon.chrome === false && l3.next.ok === true && l3.next.owner.claimed === 'old' && l3.v.who() === Y,
    'a failed start that LEAVES its driver\'s process with no Chrome started nothing: its record is gone and the other VibeSpace\'s start passes', { failed: l3.failed, after: l3.after, st: l3.st, next: l3.next });
  ok(l3u.after === X && l3u.next.code === 'another_hub', 'the same with a process table that does not name it (every one on a Mac): it counts as a browser, the record stands', { after: l3u.after, next: l3u.next });
  const Alone = red('driver-is-a-browser', '  return { runs: d && !d.chrome ? null : {', '  return { runs: false ? null : {');
  const l3r = await leaves3('red-fails-leaves', Alone);
  ok(l3r.after === X && l3r.next.code === 'another_hub', 'RED (the driver\'s process alone read as a browser): a start that started nothing keeps the record, and the other VibeSpace is told that this one uses the profile', { after: l3r.after, next: l3r.next });
  // …BUT A START WE STOPPED WAITING FOR (the tool's call ended at our own 60 s, the driver said nothing) is not over while that process stands:
  // the browser that comes up late finds its owner. The cost, named: until then another VibeSpace is sent to the press
  const cut3 = async (name, T = S, stands = true, line = '') => {   // `line`: what the driver had written before the cut
    const v = world(name); v.table.alone = true;
    v.m.bs.runtime.launch = async (ns) => { v.m.st.running.set(ns, stands); return { ok: false, code: 1, stdout: '', stderr: line, json: null, error: 'Command failed: agent-browser open about:blank', killed: true }; };
    const r = await v.ask(X, 'start', {}, T), after = v.who(); v.table.alone = false;   // its Chrome comes up now
    return { r, after, next: stands ? await v.ask(X, 'start', {}, T) : null, other: stands ? await v.ask(Y, 'stop', {}, T) : null };
  };
  const ct3 = await cut3('cut'), ct3g = await cut3('cut-gone', S, false), ct3r = await cut3('red-cut', red('cut-is-over', 'own.late = !r.ok && r.killed === true;', 'own.late = false;'));
  ok(ct3.r.code === 'launch_failed' && /did not start in time/.test(ct3.r.error) && ct3.after === X && ct3.next.ok === true && ct3.next.joined === true && ct3.other.code === 'another_hub', 'a first start cut at our own bound whose driver stands: whose the profile is stays written, and the browser that comes up late is joined by the next start of the VibeSpace that asked for it', ct3);
  ok(ct3g.r.code === 'launch_failed' && ct3g.after === 'none', '…and with no driver left behind nothing can come up: the profile is given back', ct3g);
  ok(ct3r.after === 'none' && ct3r.next.code === 'owner_unknown', 'RED (a start cut short read as over): its own browser comes up as nobody\'s, and the VibeSpace that started it is refused', ct3r);
  // …whatever that driver had written before the cut: OUR bound ended the call, and that is a fact of the call, no sentence's
  const LINE3 = 'warning: one other line of the driver', ct3w = await cut3('cut-after-a-line', S, true, LINE3), ct3wr = await cut3('red-cut-after-a-line', red('cut-by-its-sentence', 'own.late = !r.ok && r.killed === true;', 'own.late = B.startUnreadyOf(B.driverFailText(r)) === B.START_NO_ANSWER;'), true, LINE3);
  ok(ct3w.r.code === 'launch_failed' && ct3w.r.error.includes(LINE3) && ct3w.after === X && ct3w.next.ok === true && ct3w.next.joined === true && ct3w.other.code === 'another_hub', 'the same where the driver had written one other line before the cut: its words are said, and whose the profile is stays written', ct3w);
  ok(ct3wr.r.error.includes(LINE3) && ct3wr.after === 'none' && ct3wr.next.code === 'owner_unknown', 'RED (the cut read from the sentence): one line of the driver, and its own late browser is nobody\'s', ct3wr);
  // 主开发 r15396 (d): …and WHOSE IT IS IS READ AFTER THE LAUNCH: a record that went meanwhile, or whose text is not whole, is no word for this start —
  // it says nothing of a late browser, and gives nothing back
  const TORN3 = '{"hub":', lost3 = async (name, torn, cut, T = S) => {
    const v = world(name); v.table.alone = true; let stood = false;
    v.m.bs.runtime.launch = async (ns) => { stood = v.who() === X; if (torn) fs.writeFileSync(v.file, TORN3); else fs.unlinkSync(v.file); v.m.st.running.set(ns, cut); return { ok: false, code: 1, stdout: '', stderr: cut ? '' : 'the driver refused', json: null, error: 'Command failed: agent-browser open about:blank', killed: cut }; };
    const r = await v.ask(X, 'start', {}, T); return { formed: stood && r.code === 'launch_failed', late: 'late' in r, owner: r.owner.state, file: fs.existsSync(v.file) ? fs.readFileSync(v.file, 'utf8') : null };
  };
  const lost = { gone: await lost3('lost-cut', false, true), torn: await lost3('torn-cut', true, true), goneOver: await lost3('lost-over', false, false), tornOver: await lost3('torn-over', true, false) };
  ok(Object.values(lost).every((x) => x.formed && !x.late) && lost.gone.owner === 'none' && lost.gone.file === null && lost.goneOver.file === null && lost.torn.owner === 'unreadable' && lost.torn.file === TORN3 && lost.tornOver.file === TORN3, 'a failed start whose owner\'s record is gone or cannot be read by then: it says nothing of a late browser, writes nothing and takes nothing away', lost);
  const AnyMine = red('no-name-is-mine', "return o.state === 'named' && o.hub === own.hub; };", "return o.state !== 'named' || o.hub === own.hub; };");
  const lostR = { gone: await lost3('red-lost-cut', false, true, AnyMine), torn: await lost3('red-torn-cut', true, true, AnyMine), tornOver: await lost3('red-torn-over', true, false, AnyMine) };
  ok(Object.values(lostR).every((x) => x.formed) && lostR.gone.late && lostR.torn.late && lostR.tornOver.file !== TORN3, 'RED (a record that names nobody taken for this start\'s own): a late browser said of a folder that is nobody\'s, and a record nobody could read is gone', lostR);
  // …so a press on it names no browser, and its close is not judged by whether that process ends
  const alone3 = async (name, T = S) => {
    const v = world(name); await v.ask(X, 'start'); v.table.alone = true; const base = v.m.bs.runtime;
    v.m.bs.runtime = { ...base, info: async (ns, o) => ({ ...(await base.info(ns, o)), pid: null }), closeAll: async (ns, o) => { await base.closeAll(ns, o); return { ok: false, stderr: 'the driver did not answer' }; }, launch: async (ns, o) => { v.table.alone = false; return base.launch(ns, o); } };
    v.m.st.running.delete('vs-' + v.id); v.clear(); return { v, r: await v.ask(Y, 'start', { take: { owner: X, browser: null } }, T) };
  };
  const p3 = await alone3('press-close-fails'), p3r = await alone3('red-press-close-fails', red('close-judged-alone', "own.runs && c.code === 'stop_failed' && !c.daemon", "c.code === 'stop_failed' && !c.daemon"));
  ok(p3.v.calls.includes(`closeAll:${X}`) && p3.r.ok === true && p3.v.who() === Y, 'a press where nothing runs, and the close itself fails: never refused «running» — the folder\'s lock is free, the profile is taken', { r: p3.r, calls: p3.v.calls });
  ok(p3r.r.code === 'running' && p3r.v.who() === X, 'RED (the close\'s failure read as a browser): the press is refused `running` with nothing there', p3r.r);
  const stands3 = async (name, T = S) => {   // the driver's process outlives its close (this suite's own number stands in for it: it is asked only whether it is alive)
    const v = world(name); await v.ask(X, 'start'); const base = v.m.bs.runtime, up = { chrome: false };
    v.m.bs.runtime = { ...base, info: async () => ({ ok: true, active: true, pid: process.pid }), launch: async (ns, o) => { up.chrome = true; return base.launch(ns, o); } };
    v.m.bs.daemonRows = async () => [{ pid: process.pid, ppid: 1, starttime: null, argv: ['/opt/agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(up.chrome ? [{ pid: noProcessPid(2), ppid: process.pid, starttime: null, argv: ['/opt/chrome/chrome'] }] : [])];
    v.clear(); return { v, r: await v.ask(Y, 'start', { take: { owner: X, browser: null } }, T) };
  };
  const q3s = await stands3('press-driver-stands'), q3r = await stands3('red-press-driver-stands', red('driver-left-is-a-browser', '  const still = own.runs && c.left ?', '  const still = c.left ?'));   // stale-pins: kept — an earlier form of the line, written back by this red control
  ok(q3s.r.ok === true && q3s.v.who() === Y && q3r.r.code === 'running' && q3r.v.who() === X, 'the driver\'s process outlives its close with no Chrome: the profile is taken (RED, that process read as a browser: refused `running`)', { r: q3s.r, red: q3r.r });
  const w3g = world('press-alone'); await w3g.ask(X, 'start'); w3g.table.alone = true; w3g.clear();
  const shown3 = await w3g.ask(Y, 'start', { take: { owner: X, browser: RUNS } }), took3g = await w3g.ask(Y, 'start', { take: { owner: X, browser: null } });
  ok(shown3.code === 'owner_changed' && shown3.browser === null && took3g.ok === true && !('closed' in took3g) && w3g.who() === Y, 'what a press names for such a process is NO browser: one that names it is asked again, one that names none takes the profile', { shown3, took3g });

  // 4 · NOT READABLE IS NEVER «NO RECORD»
  const w4 = world('torn');
  fs.mkdirSync(w4.dir, { recursive: true });
  const shapes = { torn: () => fs.writeFileSync(w4.file, '{"hub":"habc'), empty: () => fs.writeFileSync(w4.file, ''), 'no id': () => fs.writeFileSync(w4.file, '{"hub":"someone","at":1}'), long: () => fs.writeFileSync(w4.file, ' '.repeat(5000)), link: () => { fs.writeFileSync(path.join(w4.m.home, 'elsewhere.json'), JSON.stringify({ hub: X, at: 1 })); fs.symlinkSync(path.join(w4.m.home, 'elsewhere.json'), w4.file); } };
  const seen4 = {};
  for (const [k, make] of Object.entries(shapes)) { fs.rmSync(w4.file, { force: true }); make(); seen4[k] = []; for (const o of OPS) seen4[k].push((await w4.ask(X, o, o === 'end-daemon' ? RUNS : {})).code); }
  ok(Object.values(seen4).every((c) => c.length === 5 && c.every((x) => x === 'owner_unreadable')) && w4.calls.length === 0 && fs.existsSync(w4.dir), 'a torn, empty, foreign, oversized or linked record refuses all five ops `owner_unreadable`, nothing asked of the browser', { seen4, calls: w4.calls });
  fs.rmSync(w4.file, { force: true }); shapes.torn();
  const un4 = await w4.ask(null, 'start');
  ok(un4.code === 'hub_unnamed' && !/Use it here/.test(un4.error) && /update this VibeSpace/.test(un4.error), 'an older VibeSpace on such a folder is told to update, never sent to a button it does not have', un4);
  const Absent = red('unread-is-none', "return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? { state: 'none' }", "return true ? { state: 'none' }");
  const a4 = await w4.ask(Y, 'remove', {}, Absent);
  ok(a4.removed === true, 'RED (a record not read taken for none): anyone\'s Delete removes the folder', a4);

  // 4b · A FOLDER THE AGENT MAY NOT LOOK INTO: a hub that names itself is refused; an older one meets the op's own words, never «update»
  const blind4 = async (name, code, T = S) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); v.clear();
    const real = fs.lstatSync; fs.lstatSync = (f, ...o) => { if (String(f) === v.file) throw Object.assign(new Error(`${code}: not to be looked into`), { code }); return real(f, ...o); };
    try { return { named: await v.ask(Y, 'start', {}, T), asked: v.calls.length, stop: await v.ask(null, 'stop', {}, T), addr: await v.ask(null, 'cdp-url', {}, T) }; } finally { fs.lstatSync = real; }
  };
  const dim4 = []; for (const c of ['EACCES', 'EIO', 'ESTALE']) dim4.push(await blind4('blind-' + c, c));
  ok(dim4.every((r) => r.named.code === 'owner_unreadable' && r.asked === 0 && r.stop.ok === true && r.addr.code === 'no_cdp' && !/update this VibeSpace/.test(JSON.stringify([r.stop, r.addr]))), 'the look at the record fails (EACCES, EIO, ESTALE): a VibeSpace that names itself is refused `owner_unreadable`; one that names none gets the release\'s answers', dim4);
  const dim4r = await blind4('red-blind', 'EACCES', red('unseen-is-a-record', '  if (!hub && o.unseen) return null;', '  if (false) return null;'));
  ok(dim4r.stop.code === 'hub_unnamed' && /update this VibeSpace/.test(dim4r.stop.error), 'RED (a look that failed read as a record): the older VibeSpace is told to update for a folder nobody could look into', dim4r.stop);

  // 5 · A VIBESPACE OLDER THAN THE RECORD names no hub: with no record the release's answers, field for field; with one, refused
  const w5 = world('older');
  const o5 = await w5.ask(null, 'start'), t5 = await w5.ask(null, 'status');
  ok(o5.ok === true && !('owner' in o5) && !('owner' in t5) && !fs.existsSync(w5.file), 'an older VibeSpace, no record: started as before, no record made for it, no new field in its answer', { o5, t5 });
  await w5.ask(X, 'start', { daemon: RUNS }); w5.clear();
  const n5 = []; for (const o of OPS) n5.push(await w5.ask(null, o, o === 'end-daemon' ? RUNS : {}));
  ok(n5.every((r) => r.ok === false && r.code === 'hub_unnamed' && !('owner' in r)) && w5.calls.length === 0 && w5.runs() && w5.who() === X, 'an older VibeSpace (a copy nobody updated) on a profile that names its owner: all five refused by name, the browser left running', n5);
  const Nameless = red('nameless-passes', "  if (!hub) return { ok: false, code: 'hub_unnamed'", "  if (!hub) return null;\n  if (false) return { ok: false, code: 'hub_unnamed'");
  await w5.ask(null, 'stop', {}, Nameless);
  ok(!w5.runs(), 'RED (a nameless ask let through): the older copy\'s Stop closes the owner\'s browser');
  const bad5 = await w5.ask(null, 'start', { hub: 'not an id' }), bad5t = await w5.ask(null, 'start', { take: { owner: X, browser: null } });
  ok(bad5.code === 'bad-request' && bad5t.code === 'bad-request', 'a hub id of another shape, and a take-over that names no hub: bad-request', { bad5, bad5t });

  // 6 · THE PERSON'S PRESS
  const w6 = world('press');
  await w6.ask(X, 'start'); await w6.ask(X, 'stop'); w6.clear();
  const t6 = await w6.ask(Y, 'start', { take: { owner: X, browser: null } }), back6 = await w6.ask(X, 'start');
  ok(t6.ok === true && t6.owner.state === 'mine' && t6.owner.claimed === 'taken' && w6.who() === Y && back6.code === 'another_hub' && back6.owner.name === 'desk-two', 'nothing runs: the press takes the profile over, and the VibeSpace that had it is refused by name at its next start', { t6, back6 });
  const w7 = world('press-running');
  await w7.ask(X, 'start'); w7.clear();
  const unsaid = await w7.ask(Y, 'start', { take: { owner: X, browser: null } });
  ok(unsaid.ok === false && unsaid.code === 'owner_changed' && /nothing was done/.test(unsaid.error) && unsaid.browser.pid === PID && w7.runs() && w7.who() === X && w7.calls.every((c) => c.startsWith('info:')), 'a browser runs there and the person was NOT told: `owner_changed` with the facts of now, nothing closed', { unsaid, calls: w7.calls });
  const wrong = await w7.ask(Y, 'start', { take: { owner: 'none', browser: RUNS } });
  ok(wrong.code === 'owner_changed' && wrong.owner.id === X && wrong.browser.pid === PID && w7.runs(), 'the owner is not the one the person was shown: `owner_changed` with the owner and the browser of now, nothing closed', wrong);
  w7.clear();
  const t7 = await w7.ask(Y, 'start', { take: { owner: X, browser: RUNS } });
  const iClose = w7.calls.indexOf(`closeAll:${X}`), iLaunch = w7.calls.indexOf(`launch:${Y}`);
  ok(t7.ok === true && w7.who() === Y && iClose >= 0 && iLaunch > iClose && !w7.calls.includes(`launch:${X}`), 'told and pressed: the running browser is closed FIRST while the old owner still stands, then the new owner is written, then the browser starts', w7.calls);
  w7.clear();
  const page2 = await w7.ask(Y, 'start', { take: { owner: X, browser: RUNS } });
  ok(page2.ok === true && !('claimed' in page2.owner) && !w7.calls.some((c) => c.startsWith('closeAll')) && w7.runs(), 'a second page\'s press finds the profile here already: a plain start, nothing closed', { page2, calls: w7.calls });
  const pressRed = async (name, from, to, more, T = red(name, from, to)) => { const v = world('red-' + name); await v.ask(X, 'start'); v.clear(); v.answer = await v.ask(Y, 'start', more, T); return v; };
  const r8 = await pressRed('unsaid-close', '  if (!own.shownBrowser(own.runs)) return', '  if (false) return', { take: { owner: X, browser: null } });
  ok(r8.calls.includes(`closeAll:${X}`), 'RED (the browser the person was shown never compared): a browser nobody named to the person is closed', r8.calls);
  const r8o = await pressRed('owner-not-shown', '  own.shown = (o) => ownerKey(o) === String(take.owner);', '  own.shown = () => true;', { take: { owner: 'none', browser: RUNS } });
  ok(r8o.calls.includes(`closeAll:${X}`) && r8o.who() === Y, 'RED (the owner the person was shown never compared): a press on «nobody\'s» profile takes another VibeSpace\'s', r8o.calls);
  const w10 = world('press-build'); await w10.ask(X, 'start'); w10.clear();
  const NOBUILD = { take: { owner: X, browser: RUNS }, browser: { kind: 'build', version: '151.0.7922.34' } }, nob = await w10.ask(Y, 'start', NOBUILD);
  ok(nob.ok === false && nob.code === 'browser_build_missing' && !('closed' in nob) && w10.runs() && w10.who() === X, 'the pressing VibeSpace\'s Chrome build is not on this machine: refused before anything is closed', nob);
  const r10 = await pressRed('build-late', '  if (pick.no) return pick.no;\n', '', NOBUILD);
  ok(r10.answer.ok === false && r10.calls.includes(`closeAll:${X}`) && !r10.runs(), 'RED (the build judged after the close only): the other VibeSpace\'s browser is closed for a start that cannot happen', r10.calls);
  const w11 = world('press-torn'); fs.mkdirSync(w11.dir, { recursive: true }); fs.writeFileSync(w11.file, '{');
  const t11 = await w11.ask(X, 'start', { take: { owner: 'unreadable', browser: null } });
  ok(t11.ok === true && t11.owner.claimed === 'taken' && w11.who() === X, 'a record that cannot be read: one press writes a new one', t11);
  const w11b = world('press-nameless-daemon'); await w11b.ask(X, 'start');
  w11b.m.bs.runtime.info = async () => ({ active: w11b.runs(), pid: null });
  const t11b = await w11b.ask(Y, 'start', { take: { owner: X, browser: { pid: null, starttime: null } } });
  ok(t11b.ok === true && w11b.who() === Y, 'a running browser whose number the machine cannot say is still one the person can be shown and take over', t11b);

  // 6b · A BROWSER THAT DOES NOT GO KEEPS ITS OWNER: the folder's lock is read after the close, and waited for
  const lockOf = (v, cmdline) => ({ lock: { host: os.hostname(), pid: 4321 }, holder: { pid: 4321, alive: true, starttime: 777, cmdline: cmdline ? ['chrome', `--user-data-dir=${v.dir}`, '--remote-debugging-port=0'].join('\0') : null, dirs: cmdline ? [v.dir] : [], parentIsDaemon: false } });
  for (const [name, readable] of [['its own Chrome', true], ['one whose command line cannot be read (every one on a Mac)', false]]) {
    const v = world(`stays-${readable}`); await v.ask(X, 'start'); v.clear(); v.m.bs.lockFactsOf = () => lockOf(v, readable);
    const stays = await v.ask(Y, 'start', { take: { owner: X, browser: RUNS } });
    ok(stays.ok === false && stays.code === 'running' && /pid 4321/.test(stays.error) && !('closed' in stays) && /the browser that ran there was asked to close/.test(stays.error) && /SingletonLock/.test(stays.error) === !readable && v.who() === X && !v.calls.some((c) => c.startsWith('launch')), `after the close a Chrome still holds the folder (${name}): refused \`running\` by its number, the owner stands, no second browser on the folder; the answer says that a close was asked`, { stays, calls: v.calls });
  }
  ok(ct3.r.late === true && ct3w.r.late === true && !('late' in ct3g.r), '…and the answer says it as a fact (`late`) where its driver stands, for the hub\'s row; where none stands it says nothing of the kind', { cut: ct3.r.late, line: ct3w.r.late, gone: ct3g.r });
  // …and where NOTHING RAN, a lock that names this computer's former name: no browser failed to close, and pressing again changes nothing
  const former6 = async (name, T = S) => { const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); v.clear(); v.m.bs.lockFactsOf = () => ({ lock: { host: 'its-former-name', pid: 4321 }, holder: null }); const r = await v.ask(Y, 'start', { take: { owner: X, browser: null } }, T); return { code: r.code, said: r.error || '', closed: 'closed' in r, who: v.who(), launched: v.calls.some((c) => c.startsWith('launch')) }; };
  const fo6 = await former6('former-name'), fo6r = await former6('red-former-name', red('locked-is-running', "own.runs || still.sure ? 'running' : 'folder_locked'", "'running'"));
  ok(fo6.code === 'folder_locked' && /SingletonLock/.test(fo6.said) && !/asked to close/.test(fo6.said) && !fo6.closed && fo6.who === X && !fo6.launched, 'a press where nothing runs, on a folder whose lock names the machine\'s former name: a refusal of its own, with the file to delete, nothing started', fo6);
  ok(fo6r.code === 'running' && /SingletonLock/.test(fo6r.said), 'RED (told as a browser that did not close): the page says «close it there, or press again», for ever', fo6r);
  const NoClose = red('no-lock-read', '  if (still) return {', '  if (false) return {');
  const w9 = world('red-stays'); await w9.ask(X, 'start'); w9.clear(); w9.m.bs.lockFactsOf = () => lockOf(w9, true);
  await w9.ask(Y, 'start', { take: { owner: X, browser: RUNS } }, NoClose);
  ok(w9.calls.includes(`launch:${Y}`), 'RED (the lock after the close not read): the new owner\'s browser starts on a folder the old one still holds', w9.calls);
  const w9b = world('leaves'); await w9b.ask(X, 'start'); w9b.m.bs.stopGraceMs = 30000;
  let reads9 = 0; w9b.m.bs.lockFactsOf = () => (++reads9 <= 2 ? lockOf(w9b, true) : { lock: null, holder: null });   // it goes a moment after its daemon
  const leaves = await w9b.ask(Y, 'start', { take: { owner: X, browser: RUNS } });
  ok(leaves.ok === true && reads9 === 3 && w9b.who() === Y, 'a Chrome that goes a moment after its daemon is waited for, then the profile is taken', { leaves, reads9 });

  const w9d = world('delete-held'); fs.mkdirSync(w9d.dir, { recursive: true }); w9d.m.bs.lockFactsOf = () => lockOf(w9d, true);
  const held9 = await w9d.ask(Y, 'remove'); w9d.m.bs.lockFactsOf = () => ({ lock: null, holder: null }); const free9 = await w9d.ask(Y, 'remove');
  ok(held9.ok === false && held9.code === 'running' && /pid 4321/.test(held9.error) && /was left/.test(held9.error) && free9.removed === true && !fs.existsSync(w9d.dir), 'a Delete under a Chrome whose daemon is gone leaves the folder and says who holds it; with the lock free it deletes', { held9, free9 });

  const deaf9 = async (name, T = S, hub = Y, cli = undefined) => { const v = world(name, cli === undefined ? {} : { cli }); fs.mkdirSync(v.dir, { recursive: true }); v.m.bs.runtime.info = UNREAD; return { v, r: await v.ask(hub, 'remove', {}, T) }; };
  const d9 = await deaf9('delete-unread'), d9o = await deaf9('delete-unread-older', S, null), d9n = await deaf9('delete-no-tool', S, Y, null), d9r = await deaf9('red-delete-unread', red('delete-deaf', '    if (own.hub && (!st || st.ok === false) && cliFact(bs).found) return', '    if (false) return'));
  ok(d9.r.code === 'browser_unread' && /nothing was deleted/.test(d9.r.error) && fs.existsSync(d9.v.dir) && d9o.r.removed === true && d9n.r.removed === true, 'a Delete whose question to the browser tool was not answered is refused `browser_unread`, the folder left; an older VibeSpace\'s, and one on a machine that has no such tool, delete as before', { d9: d9.r, older: d9o.r, none: d9n.r });
  ok(d9r.r.removed === true && !fs.existsSync(d9r.v.dir), 'RED (an ask not answered read as «not active»): the folder goes while nobody could say whether a browser runs on it', d9r.r);

  // 6c · AN ANSWER AFTER THE CLOSE SAYS THE CLOSE
  const w9c = world('press-fails'); await w9c.ask(X, 'start'); w9c.m.st.failSay = 'the driver refused';
  const after9 = await w9c.ask(Y, 'start', { take: { owner: X, browser: RUNS } });
  ok(after9.ok === false && after9.code === 'launch_failed' && after9.closed === true && /was closed before that; the profile is this VibeSpace's now/.test(after9.error) && after9.owner.claimed === 'taken' && w9c.who() === Y, 'the press closed the browser and the new one did not start: the answer says both, and whose the profile is now', after9);

  const thrown9 = async (name, T = S, hub = Y) => { const v = world(name); if (hub) await v.ask(X, 'start'); v.m.bs.runtime.launch = async () => { throw new Error('the driver could not be run'); }; try { return { v, r: await v.ask(hub, 'start', hub ? { take: { owner: X, browser: RUNS } } : {}, T) }; } catch (e) { return { v, threw: String(e.message) }; } };
  const t9 = await thrown9('press-throws'), t9o = await thrown9('older-throws', S, null), t9r = await thrown9('red-press-throws', red('throw-says-nothing', "if (op !== 'start' || !own.hub) throw e;", 'throw e;'));
  ok(!t9.threw && t9.r.code === 'launch_failed' && t9.r.closed === true && /could not be run/.test(t9.r.error) && /was closed before that/.test(t9.r.error) && t9.v.who() === Y && /could not be run/.test(t9o.threw || ''), 'a start that breaks off after the close is an answer that says the close; an older VibeSpace\'s breaks off as at the release', { t9: t9.r, older: t9o.threw });
  ok(/could not be run/.test(t9r.threw || '') && !/closed/.test(t9r.threw) && !t9r.v.runs(), 'RED (the break-off passed on): the browser that ran there is gone and no answer says it', t9r.threw);

  // 7 · ONE VIBESPACE AT A TIME: while one's op is on its way another's is refused by name — nothing waits, nothing crosses
  const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
  const reach = async (v, k) => { for (let i = 0; i < 200 && !v.calls.some((c) => c.startsWith(k + ':')); i++) await new Promise((r) => setImmediate(r)); return v.calls.some((c) => c.startsWith(k + ':')); };
  const PRESS = { take: { owner: X, browser: null } };
  /** an ask that must be ANSWERED while another one is held open: one that waits for it instead is a red by name, never a suite that hangs */
  const soon = (p) => { let t; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r({ ok: null, code: 'NOT_ANSWERED', error: '', owner: {} }), 10000); })]).finally(() => clearTimeout(t)); };
  /** X's op waits inside the machine's own call `k`; `then` is what happens meanwhile */
  const during = async (name, op, k, then, { stopped = true, T = S, more = {} } = {}) => {
    const v = world(name); await v.ask(X, 'start'); if (stopped) await v.ask(X, 'stop'); v.clear();
    const g = gate(); v.hold[k] = g.p; const slow = v.ask(X, op, more, T);
    const reached = await reach(v, k); v.hold[k] = null;
    const met = await soon(then(v)); g.open(); return { v, reached, met, slow: await slow };
  };
  const press = (T = S) => (v) => v.ask(Y, 'start', PRESS, T);
  const m1 = await during('meets-start', 'start', 'launch', press()), m2 = await during('meets-remove', 'remove', 'info', press()), m3 = await during('meets-stop', 'stop', 'closeAll', press(), { stopped: false }), m4 = await during('meets-address', 'cdp-url', 'cdpUrl', press(), { stopped: false });
  ok([m1, m2, m3, m4].every((m) => m.reached && m.met.ok === false && m.met.code === 'profile_busy' && m.met.owner.id === X && /nothing was started/.test(m.met.error)) && m1.slow.ok === true && m1.v.m.st.launches.length === 2 && m1.v.who() === X && m2.slow.removed === true && m3.slow.ok === true && m4.slow.ok === true,
    'a press while the owner\'s start, Delete, Stop or address is on its way: refused `profile_busy`, and the owner\'s op ends as it would have', { m: [m1, m2, m3, m4].map((m) => [m.reached, m.met.code, m.slow.ok]) });
  const late1 = await m1.v.ask(Y, 'start', PRESS);
  ok(late1.code === 'owner_changed' && late1.browser.pid === PID && m1.v.runs(), 'the press asked again meets what the owner\'s start left: a browser the person was not shown', late1);
  const NoTurn = red('no-turn', '  if (at && (alone || at.alone || at.key !== key)) return null;\n', '');
  const r7 = await during('red-turn', 'start', 'launch', press(NoTurn), { T: NoTurn });
  ok(r7.reached && r7.met.ok === true && r7.v.m.st.launches.length === 3 && r7.v.who() === Y, 'RED (no turn): two VibeSpaces\' browsers are launched on one folder, one inside the other\'s start', { met: r7.met, launches: r7.v.m.st.launches });
  // …the other way round: the press is on its way (its close), and the owner that sees its browser go starts again; a third VibeSpace presses too
  const v7 = world('press-first'); await v7.ask(X, 'start'); v7.clear();
  const g7 = gate(); v7.hold.closeAll = g7.p;
  const slow7 = v7.ask(Y, 'start', { take: { owner: X, browser: RUNS } }), reached7 = await reach(v7, 'closeAll'); v7.hold.closeAll = null;
  const Z = 'hbcdefghijk', again7 = await soon(v7.ask(X, 'start')), addr7 = await soon(v7.ask(X, 'cdp-url')), third7 = await soon(v7.ask(Z, 'start', { take: { owner: X, browser: RUNS } })), twice7 = await soon(v7.ask(Y, 'start', { take: { owner: X, browser: RUNS } })), st7 = await v7.ask(X, 'status');
  g7.open(); const done7 = await slow7;
  ok(reached7 && [again7, addr7, third7, twice7].every((r) => r.ok === false && r.code === 'profile_busy') && st7.ok === true && done7.ok === true && v7.who() === Y && v7.calls.filter((c) => c.startsWith('closeAll')).length === 1 && v7.calls.filter((c) => c.startsWith('launch')).join() === `launch:${Y}`,
    'a press on its way runs alone: the old owner\'s new start, a third VibeSpace\'s press and a second press of the same one are refused `profile_busy` (a status is answered); one close, one launch', { calls: v7.calls, codes: [again7, addr7, third7, twice7].map((r) => r.code) });
  const w7k = world('two-keys'), g7k = gate(); w7k.hold.launch = g7k.p;
  const slow7k = w7k.ask(null, 'start'), reached7k = await reach(w7k, 'launch'); w7k.hold.launch = null;
  const met7k = await w7k.ask(Y, 'start'); g7k.open(); const done7k = await slow7k;
  ok(reached7k && met7k.code === 'profile_busy' && done7k.ok === true && w7k.who() === 'none' && w7k.m.st.launches.length === 1, 'no press and no record: a start of one VibeSpace while another\'s is on its way is refused too', { met7k, done7k });
  const own7 = await during('same-hub', 'start', 'launch', (v) => v.ask(X, 'cdp-url'));
  ok(own7.reached && own7.met.code === 'no_cdp' && own7.slow.ok === true, 'a VibeSpace\'s own second ask is not held up by its first (as at the release)', { met: own7.met.code });
  // …and EVERY HUB OF TODAY names none: two of its asks overlap as at the release — a Stop and an address go on while its start is in the launch
  const today7 = async (name, T = S) => {
    const v = world(name), g = gate(); v.hold.launch = g.p; const slow = v.ask(null, 'start', {}, T), reached = await reach(v, 'launch'); v.hold.launch = null;
    const stop = await v.ask(null, 'stop', {}, T), addr = await v.ask(null, 'cdp-url', {}, T), calls = [...v.calls]; g.open(); return { v, reached, stop, addr, calls, slow: await slow };
  };
  const n7 = await today7('older-overlap'), n7r = await today7('red-older-overlap', red('turn-for-one', '  if (at && (alone || at.alone || at.key !== key)) return null;', '  if (at) return null;'));
  ok(n7.reached && n7.stop.ok === true && n7.addr.code === 'no_cdp' && n7.calls.includes('closeAll:none') && n7.calls.includes('cdpUrl:none') && n7.slow.ok === true && n7.v.who() === 'none' && n7.v.m.bs.turns.size === 0, 'two asks that name no hub overlap: the Stop and the address reach the browser tool while the start is still in its launch, and the start ends as it would have', { stop: n7.stop, addr: n7.addr, calls: n7.calls });
  ok(n7r.reached && n7r.stop.code === 'profile_busy' && n7r.addr.code === 'profile_busy' && !n7r.calls.some((c) => c.startsWith('closeAll')), 'RED (one ask at a time for all): today\'s hub is refused `profile_busy` by its own start', { stop: n7r.stop, addr: n7r.addr });
  ok([m1, m2, m3, m4, own7].every((m) => m.v.m.bs.turns.size === 0) && v7.m.bs.turns.size === 0, 'every turn is given back');

  // 7a′ · A REMOVAL IS AWAITED FILE BY FILE (r15331 (3)), so the machine answers its other asks in the middle of it. IT RUNS ALONE (主开发
  // r15851): held open after its first file, a press, and the same VibeSpace's own start, its address, a Stop, the end of a driver and a second
  // Delete are refused by name, a read of whose it is says «moving», and at every file that goes the folder still names its owner
  const inside = async (name, T = S) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop');
    for (const d of ['Cache', 'Default']) { fs.mkdirSync(path.join(v.dir, d), { recursive: true }); fs.writeFileSync(path.join(v.dir, d, 'one'), 'x'); }
    const real = fs.promises.rm, g = gate(), there = gate(), seen = [], n = v.m.st.launches.length, list = () => { try { return fs.readdirSync(v.dir).sort(); } catch { return null; } };
    fs.promises.rm = async (f, o) => { const at = path.resolve(String(f)); if (at === v.dir || path.dirname(at) === v.dir) { seen.push(list()); if (seen.length === 2) { there.open(); await g.p; } } return real.call(fs.promises, f, o); };
    try {
      const slow = v.ask(X, 'remove', {}, T), reached = await Promise.race([there.p.then(() => true), slow.then(() => false)]), mid = list();
      const press = await soon(v.ask(Y, 'start', PRESS, T)), addr = await soon(v.ask(X, 'cdp-url', {}, T)), mine = await soon(v.ask(X, 'start', {}, T)), look = await soon(v.ask(Y, 'status', {}, T));
      const more = []; if (T === S) for (const [op, q] of [['stop', {}], ['end-daemon', { pid: PID }], ['remove', {}]]) more.push(await soon(v.ask(X, op, q)));
      g.open(); const r = await slow;
      return { v, reached, mid, seen, press, addr, mine, look, more, r, launched: v.m.st.launches.length - n, gone: !fs.existsSync(v.dir), runs: v.runs() };
    } finally { g.open(); fs.promises.rm = real; }
  };
  const i7 = await inside('removal-open'), i7n = await i7.v.ask(Y, 'start');
  ok(i7.reached && i7.mid.length === 2 && i7.mid.includes(S.OWNER_FILE) && i7.more.length === 3 && [i7.press, i7.addr, i7.mine, ...i7.more].every((r) => r.ok === false && r.code === 'profile_busy') && /nothing was started/.test(i7.press.error) && /nothing was closed/.test(i7.more[0].error) && /nothing was deleted/.test(i7.more[2].error) && i7.press.owner.id === X && i7.launched === 0 && i7.r.removed === true && i7.gone && !i7.runs,
    'in the middle of a removal: a press, the same VibeSpace\'s own start, its address, its Stop, the end of a driver and a second Delete are refused `profile_busy`, nothing is launched, and the removal ends as it would have', { mid: i7.mid, codes: [i7.press, i7.addr, i7.mine, ...i7.more].map((r) => r.code), r: i7.r });
  ok(i7.look.ok === true && i7.look.moving === true && i7.look.owner.id === X && i7.seen.length === 3 && i7.seen.every((l) => l.includes(S.OWNER_FILE)) && i7.seen[2].length === 1, '…a read of whose it is is answered, and says it is moving; the folder names its owner while anything of it stands: its file goes last, with the folder', { look: i7.look, seen: i7.seen });
  ok(i7n.ok === true && i7n.owner.claimed === 'new' && i7.v.who() === Y && i7.v.m.bs.turns.size === 0, '…and once it is over the turn is given back: the next start makes a folder of its own', i7n);
  const i7p = await inside('red-removal-press', NoTurn), i7o = await inside('red-removal-start', red('removal-beside-others', "press || op === 'remove');", 'press);'));
  const files7 = ['Cache', 'Default'].filter((d) => fs.existsSync(path.join(i7p.v.dir, d, 'one')));
  ok(i7p.reached && i7p.press.ok === true && i7p.press.owner.claimed === 'taken' && i7p.runs && i7p.r.code === 'another_hub' && !i7p.gone && files7.length === 0, 'RED (no turn): the press takes a folder that is half gone and opens a browser on it, and the removal takes the rest of its files from under it before it reads the new owner', { press: i7p.press, r: i7p.r, files: files7 });
  ok(i7o.reached && i7o.press.code === 'profile_busy' && i7o.mine.ok === true && i7o.runs && i7o.gone && i7o.look.moving !== true, 'RED (a removal beside its own VibeSpace\'s asks): a start in that folder goes on, and its browser runs on a folder that is gone', { mine: i7o.mine, r: i7o.r });

  // 7b · THE BELT for an agent on another state folder of this home (its own turns): the owner read again right before what cannot be taken back
  const other = (hub) => (v) => { fs.writeFileSync(v.file, JSON.stringify({ hub, at: 1, name: null })); };
  const b1 = await during('belt-remove', 'remove', 'info', other(Y)), b2 = await during('belt-start', 'start', 'cdpUrl', other(Y)), b3b = await during('belt-stop', 'stop', 'info', other(Y), { stopped: false });
  ok(b1.reached && b1.slow.code === 'another_hub' && b1.slow.owner.id === Y && fs.existsSync(b1.v.dir) && b2.reached && b2.slow.code === 'another_hub' && !('cdpUrl' in b2.slow) && !/nothing was started/.test(b2.slow.error) && b3b.reached && b3b.slow.code === 'another_hub' && b3b.v.runs() && !b3b.v.calls.some((c) => c.startsWith('closeAll')),
    'the owner changed under a Delete, a start and a Stop on their way: nothing removed, no address handed out (and the answer does not say nothing was started), nothing closed — each with whose it is now', { b1: b1.slow, b2: b2.slow, b3: b3b.slow });
  const AGAIN = "const no = own.refused(some ? 'part of its folder was deleted before that' : undefined);";
  const Late = red('no-second-read', AGAIN + ' if (no) return no; ', '');
  const b4 = await during('red-belt', 'remove', 'info', other(Y), { T: Late });
  ok(b4.reached && b4.slow.removed === true && !fs.existsSync(b4.v.dir), 'RED (asked at the door only): the late Delete removes the folder another VibeSpace had just taken', { slow: b4.slow });
  // …and before EVERY entry: a removal can take minutes, and that other agent's press comes after its first file
  const crossed = async (name, T = S) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); for (const d of ['Cache', 'Default']) fs.mkdirSync(path.join(v.dir, d), { recursive: true });
    const real = fs.promises.rm; let n = 0; fs.promises.rm = async (f, o) => { await real.call(fs.promises, f, o); if (path.dirname(path.resolve(String(f))) === v.dir && ++n === 1) other(Y)(v); };
    try { const r = await v.ask(X, 'remove', {}, T); return { r, n, who: v.who(), left: fs.existsSync(v.dir) ? fs.readdirSync(v.dir) : null }; } finally { fs.promises.rm = real; }
  };
  const x1 = await crossed('belt-between'), x0 = await crossed('red-belt-between', red('asked-once', AGAIN, 'const no = some ? null : own.refused();'));
  ok(x1.r.code === 'another_hub' && x1.r.owner.id === Y && x1.n === 1 && x1.who === Y && x1.left.length === 2 && x1.left.includes(S.OWNER_FILE) && /part of its folder was deleted before that/.test(x1.r.error) && !/nothing was deleted/.test(x1.r.error), 'taken by another VibeSpace after the removal\'s first file: the rest and the new owner\'s record stay, and the answer says that part of the folder is gone', x1);
  ok(x0.r.removed === true && x0.left === null, 'RED (asked once, before the first file): the removal goes on over the folder that is another\'s by now', x0);
  const v7c = world('belt-press'); await v7c.ask(X, 'start'); v7c.clear();
  const g7c = gate(); v7c.hold.closeAll = g7c.p; const slow7c = v7c.ask(Y, 'start', { take: { owner: X, browser: RUNS } }), reached7c = await reach(v7c, 'closeAll'); other(Z)(v7c); g7c.open();
  const done7c = await slow7c;
  ok(reached7c && done7c.code === 'owner_changed' && done7c.closed === true && !/nothing was done/.test(done7c.error) && v7c.who() === Z && !v7c.calls.some((c) => c.startsWith('launch')), 'the owner changed during a press\'s close: not taken over, and the answer says the browser was closed', done7c);

  // 8 · A DELETE THAT STOPS HALFWAY STILL NAMES ITS OWNER, the record that cannot be written, the name's bounds, the device's journal, the gate
  const half = async (name, T = S, stuck = true) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); fs.mkdirSync(path.join(v.dir, 'Default'), { recursive: true });
    const real = fs.promises.rm, gone = []; fs.promises.rm = async (f, o) => { if (stuck && path.basename(String(f)) === 'Default') throw Object.assign(new Error('EBUSY: resource busy'), { code: 'EBUSY' }); gone.push(path.basename(String(f))); return real.call(fs.promises, f, o); };
    try { return { v, gone, r: await v.ask(X, 'remove', {}, T) }; } finally { fs.promises.rm = real; }
  };
  const h1 = await half('half'), h2 = await half('red-half', red('owner-not-last', "(await fs.promises.readdir(dir, { encoding: 'buffer' })).filter((n) => String(n) !== OWNER_FILE)", '(await fs.promises.readdir(dir)).sort()'));
  // …AND IT GIVES THE TURN BACK (主开发 r15861): the same VibeSpace's next Delete is answered by the machine, and takes what had stayed
  const after = async (h, T = S) => ({ turns: h.v.m.bs.turns.size, look: await h.v.ask(X, 'status', {}, T), again: await h.v.ask(X, 'remove', {}, T), gone: !fs.existsSync(h.v.dir) });
  ok(h1.r.code === 'remove_failed' && h1.r.owner.state === 'mine' && h1.v.who() === X && !h1.gone.includes(S.OWNER_FILE) && h2.r.code === 'remove_failed' && h2.gone.includes(S.OWNER_FILE) && h2.v.who() === 'none', 'a file that cannot be deleted stops the Delete: the folder that stays still says whose it is (RED: the record taken like any other file)', { r: h1.r, gone: h1.gone, red: h2.gone });
  const HeldTurn = red('turn-kept-by-a-failed-removal', '  } finally { done(); }', "  } finally { if (op !== 'remove' || !fs.existsSync(place.dir)) done(); }");
  const a1 = await after(h1), h3 = await half('red-half-turn', HeldTurn), a3 = await after(h3, HeldTurn);
  ok(a1.turns === 0 && a1.look.ok === true && a1.look.moving !== true && a1.look.owner.id === X && a1.again.ok === true && a1.again.removed === true && a1.gone, 'a Delete that failed in the middle gives the profile\'s turn back: a read of whose it is names its owner and does not say moving, and the next Delete is done', a1);
  ok(h3.r.code === 'remove_failed' && a3.turns === 1 && a3.look.moving === true && a3.again.code === 'profile_busy' && !a3.gone, 'RED (the turn given back by a removal that ended well only): the folder that stayed says it is moving, and the next Delete is refused `profile_busy`, for good', a3);
  // 8b · …NOR DOES A NEW AGENT CARE WHERE THE OLD ONE STOPPED (主开发 r15909 (f)): the turn is memory alone. An agent that ends in the middle of a
  // removal leaves a folder that is half gone and still names its owner: the next agent holds no turn, refuses another VibeSpace, and goes on
  const restarted = async (name, T = S) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); for (const d of ['Cache', 'Default']) fs.mkdirSync(path.join(v.dir, d), { recursive: true });
    const real = fs.promises.rm, met = gate(); let n = 0; fs.promises.rm = async (f, o) => { if (++n === 2) { met.open(); return new Promise(() => { }); } return real.call(fs.promises, f, o); };   // its second entry is never done: that process is over
    try { const slow = v.ask(X, 'remove', {}, T); const held = await Promise.race([met.p.then(() => true), slow.then(() => false)]); fs.promises.rm = real; const turn = v.m.bs.turns.size, busy = await v.ask(X, 'remove', {}, T);
      v.m.bs.turns = undefined; const look = await v.ask(X, 'status', {}, T), theirs = await v.ask(Y, 'start', {}, T); return { formed: held && turn === 1 && busy.code === 'profile_busy', look, theirs, who: v.who(), again: await v.ask(X, 'remove', {}, T), gone: !fs.existsSync(v.dir) }; } finally { fs.promises.rm = real; }
  };
  const ra = await restarted('agent-over'), ra0 = await restarted('red-agent-over', red('owner-first', "(await fs.promises.readdir(dir, { encoding: 'buffer' })).filter((n) => String(n) !== OWNER_FILE)", '(await fs.promises.readdir(dir)).sort()'));
  ok(ra.formed && ra.look.ok === true && ra.look.moving !== true && ra.look.owner.id === X && ra.theirs.code === 'another_hub' && ra.who === X && ra.again.removed === true && ra.gone, 'an agent that ends in the middle of a removal: the next one holds no turn, reads whose the half-empty folder is, refuses another VibeSpace\'s start, and the next Delete takes what stayed', ra);
  ok(ra0.formed && ra0.theirs.ok === true && ra0.who === Y && ra0.again.code === 'another_hub', 'RED (whose it is taken first): the half-empty folder is nobody\'s, and another VibeSpace\'s start takes it with what stayed in it', ra0);
  // 8c · WHAT APPEARS WHILE THE FOLDER GOES (主开发 r15909 (a)): the folder is listed again before the owner's file is taken, and is removed only empty.
  // `seen` = at each entry that goes: its name, who owns the folder at that moment, what else stands in it
  const appears = async (name, T, { after, times = 1, put = null }) => {
    const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); fs.mkdirSync(path.join(v.dir, 'Default'), { recursive: true });
    const real = fs.promises.rm, seen = []; let n = 0;
    fs.promises.rm = async (f, o) => { const at = path.resolve(String(f)), base = path.basename(at); if (path.dirname(at) !== v.dir) return real.call(fs.promises, f, o);
      seen.push({ base, who: v.who(), beside: fs.readdirSync(v.dir).filter((x) => x !== S.OWNER_FILE && x !== base).join() }); await real.call(fs.promises, f, o);
      if (base === after && n < times) { n++; if (put) put(v); else fs.writeFileSync(path.join(v.dir, `late-${n}`), 'x'); } };
    try { const r = await v.ask(X, 'remove', {}, T); return { r, order: seen.map((x) => x.base).join(), seen, n, who: v.who(), left: fs.existsSync(v.dir) ? fs.readdirSync(v.dir).filter((x) => x !== S.OWNER_FILE).length : null, turns: v.m.bs.turns.size, said: v.said.filter((l) => /written back/.test(l)) }; } finally { fs.promises.rm = real; }
  };
  const O = S.OWNER_FILE, Once = red('listed-once', '    list = await rest(); stopped = null;\n', '    list = []; stopped = null;\n'), NoBack = red('owner-not-written-back', "if (was.state === 'named') try { writeOwner(", 'if (false) try { writeOwner('), Over = red('written-over-theirs', ', { anew: true });', ');');
  const ap1 = await appears('appears', S, { after: 'Default' }), ap1r = await appears('red-appears', Once, { after: 'Default' });
  ok(ap1.n === 1 && ap1.r.removed === true && ap1.left === null && ap1.order === `Default,late-1,${O}` && ap1.seen.every((x) => x.who === X) && ap1.seen[2].beside === '', 'a file that appears after the list was read is taken before the owner\'s file, which goes when nothing is beside it', ap1);
  ok(ap1r.n === 1 && ap1r.seen.some((x) => x.base === O && x.beside === 'late-1'), 'RED (listed once): the owner\'s file goes while that file still stands beside it', ap1r);
  const ap2 = await appears('appears-late', S, { after: O }), ap2r = await appears('red-appears-late', NoBack, { after: O });
  ok(ap2.n === 1 && ap2.r.removed === true && ap2.left === null && ap2.order === `Default,${O},late-1,${O}` && ap2.seen.every((x) => x.who === X), '…a file that appears between the owner\'s file and the folder: the folder is not removed over it, the owner is written back, that file goes, and then both', ap2);
  ok(ap2r.n === 1 && ap2r.seen.some((x) => x.base === 'late-1' && x.who === 'none'), 'RED (not written back): content stands in a folder that names no owner', ap2r);
  const ap3 = await appears('appears-always', S, { after: O, times: 99 }), ap3r = await appears('red-appears-always', NoBack, { after: O, times: 99 });
  ok(ap3.r.code === 'remove_failed' && /files go on appearing in it/.test(ap3.r.error) && ap3.who === X && ap3.r.owner.state === 'mine' && ap3.left === 1 && ap3.n === 5 && ap3.turns === 0, '…files that go on appearing: read again five times, then the Delete says so, and the folder still names its owner', ap3);
  ok(ap3r.r.code === 'remove_failed' && ap3r.who === 'none' && ap3r.left === 1, 'RED (not written back): the Delete ends over a folder with content and no owner', ap3r);
  const ap4 = await appears('appears-theirs', S, { after: O, put: other(Y) }), ap4r = await appears('red-appears-theirs', Over, { after: O, put: other(Y) });
  ok(ap4.n === 1 && ap4.r.code === 'another_hub' && ap4.r.owner.id === Y && ap4.who === Y && /part of its folder was deleted before that/.test(ap4.r.error), '…another VibeSpace\'s owner file that appears there (an agent on another state folder of this home): it stands, and the Delete is refused by its name', ap4);
  ok(ap4r.n === 1 && ap4r.r.removed === true && ap4r.left === null, 'RED (written over): the Delete takes the folder that VibeSpace had just taken', ap4r);
  // 主开发 r15943 (c): A NAME THAT IS NO TEXT (one byte that ends no character) is a file like any other
  const odd = async (name, T) => { const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); fs.writeFileSync(Buffer.concat([Buffer.from(v.dir + path.sep), Buffer.from([0x6f, 0xff])]), 'x'); const there = fs.readdirSync(v.dir, { encoding: 'buffer' }).some((n) => n.includes(0xff)); return { there, r: await v.ask(X, 'remove', {}, T), left: fs.existsSync(v.dir), who: v.who() }; };
  const od = await odd('odd-name', S), odr = await odd('red-odd-name', red('names-read-as-text', "readdir(dir, { encoding: 'buffer' })", 'readdir(dir)'));
  ok(od.there && od.r.removed === true && !od.left, 'a file whose name is no text goes with the others, and the folder with them', od);
  ok(odr.there && odr.left && odr.r.code === 'remove_failed' && /stand there again each time they are removed/.test(odr.r.error) && !/go on appearing/.test(odr.r.error) && odr.who === X, 'RED (names read as text): it is never found by its name; the Delete says that what it removed stands there again, never that files go on appearing, and the folder still names its owner', odr);
  // …AN EMPTIED FOLDER THAT IS BUSY FOR A MOMENT is asked again; one that stays so is said by the file system's own word, over a folder that names its owner
  const busyDir = async (name, T, times) => { const v = world(name); await v.ask(X, 'start'); await v.ask(X, 'stop'); const real = fs.promises.rmdir; let n = 0; fs.promises.rmdir = async (f, ...o) => { if (path.resolve(String(f)) === v.dir && ++n <= times) throw Object.assign(new Error('EBUSY: placed by the suite'), { code: 'EBUSY' }); return real.call(fs.promises, f, ...o); };
    try { const r = await v.ask(X, 'remove', {}, T); return { r, n, left: fs.existsSync(v.dir), who: v.who() }; } finally { fs.promises.rmdir = real; } };
  const bd = await busyDir('dir-busy', S, 2), bdOn = await busyDir('dir-busy-on', S, 99), bdr = await busyDir('red-dir-busy', red('dir-asked-once', "const FOLDER_BUSY = Object.freeze(['ENOTEMPTY', 'EEXIST', 'EBUSY', 'EPERM', 'EMFILE', 'ENFILE']);", "const FOLDER_BUSY = Object.freeze(['ENOTEMPTY', 'EEXIST']);"), 2);
  ok(bd.r.removed === true && bd.n === 3 && !bd.left && bdOn.r.code === 'remove_failed' && /EBUSY/.test(bdOn.r.error) && bdOn.n === 5 && bdOn.who === X, 'the emptied folder is busy there twice: asked again, and it goes; busy for good: five asks, its own word, and its owner stands', { bd, bdOn });
  ok(bdr.r.code === 'remove_failed' && bdr.n === 1 && bdr.left && bdr.who === X, 'RED (asked once): a moment\'s refusal ends the Delete over an empty folder', bdr);
  // …THE WRITE BACK ITSELF FAILS: the person reads what stopped the removal, the agent's log says that nothing there names a VibeSpace
  const noBack = (v) => { fs.mkdirSync(path.join(v.dir, `${S.OWNER_FILE}.${process.pid}.tmp`, 'x'), { recursive: true }); }, SaysSecond = red('second-error-said', "what stands there names no VibeSpace`); throw e; }", "what stands there names no VibeSpace`); throw w; }");
  const nb = await appears('back-fails', S, { after: O, put: noBack }), nbr = await appears('red-back-fails', SaysSecond, { after: O, put: noBack });
  ok(nb.n === 1 && nb.r.code === 'remove_failed' && /rmdir/.test(nb.r.error) && !nb.r.error.includes(O) && nb.who === 'none' && nb.said.length === 1 && /could not be written back \(\w+\)/.test(nb.said[0]), 'the owner could not be written back: the Delete says what stopped the removal, and the log says the rest', nb);
  ok(nbr.n === 1 && nbr.r.code === 'remove_failed' && nbr.r.error.includes(O), 'RED (the later error said): the person reads of a temporary file instead of the folder', nbr);
  const w12 = world('unwritable'); fs.mkdirSync(path.join(w12.dir, `${S.OWNER_FILE}.${process.pid}.tmp`, 'x'), { recursive: true });   // its temp's name is taken by a folder
  const u12 = await w12.ask(X, 'start');
  ok(u12.ok === false && u12.code === 'owner_unwritable' && !w12.calls.some((c) => c.startsWith('launch')) && w12.who() === 'none', 'a record that cannot be written: the start is refused by name, no browser runs on a folder nobody owns', { u12, calls: w12.calls });
  const LRO = String.fromCharCode(0x202e), long = S.ownerNameOf(`  desk${LRO}\n\u0007 one ${'z'.repeat(300)}`);
  ok(long.startsWith('desk one z') && Array.from(long).length === S.OWNER_NAME_MAX && S.ownerNameOf('') === null && S.ownerNameOf({}) === null && S.ownerNameOf(LRO) === null, 'the computer\'s name: one line, no control or direction character, at most 64 characters; nothing left ⇒ none', { long });
  const DA = require('../src/device-acts.js');
  const line = JSON.stringify(DA.lineOf({ at: 1, hostId: 'dev-lin', payload: { op: 'browser-serve', action: 'start', params: { profileId: w.id, hub: X, hubName: 'desk-one' } }, by: 'system:test', ok: true }));
  ok(line.includes(w.id) && !line.includes('desk-one'), 'the hub\'s own journal of device acts names the profile, never the computer\'s name', line);
  const askC = async (caps, params) => { let sent = null; const self = { connect: async () => ({ info: { capabilities: caps, daemonVersion: '2.369.453' } }), _request: async (m) => { sent = m; return { result: { ok: true } }; } }; try { await DeviceManager.prototype.browserServe.call(self, 'start', params); return { sent }; } catch (e) { return { thrown: e.code, message: e.message, sent }; } };
  const OLDER = ['browser-serve', 'browser-builds', 'browser-remove', 'browser-end-daemon', 'browser-stop-facts'], P = { profileId: w.id, hub: X, hubName: 'desk-one' };
  const c1 = await askC(OLDER, { ...P, take: { owner: X, browser: null } }), c2 = await askC(OLDER, P), c0 = await askC(OLDER, { profileId: w.id }), c3 = await askC([...OLDER, 'browser-owner'], { ...P, take: { owner: X, browser: null } });
  ok(c1.thrown === 'owner_unsupported' && c1.sent === null && /updates it by itself when the machine next connects/.test(c1.message) && c2.sent.params.hub === X && c3.sent.params.take.owner === X && c0.sent.timeoutMs === 130_000 && c2.sent.timeoutMs === 130_000 && c3.sent.timeoutMs === 180_000,
    'AN OLDER AGENT keeps no owner: the press is refused by name before it is asked; a plain start is asked as before (it does not read the hub\'s name); a start has 130 s, with a name or without one (its own calls added up: ②d leg 12), a press longer (it closes a browser before it starts one)', { c1, c2: !!c2.sent, c3: !!c3.sent });
  ok(/capabilities: \[[^\]]*'browser-owner'[^\]]*\]/.test(fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8')), 'the agent announces `browser-owner`');
}

// ═══ ②d row B-4112 (主开发 r15181), THE MACHINE'S HALF: the driver's WebMCP testing interface is off on a paired machine too ═══
// The rule is the hub's (src/browser-verbs.js, its legs: test-browser-env ⑥); here: WHEN the pair is laid (a start where no browser runs) and
// WHO carries it after (every call while the process it was laid on stands). The REAL runtime over a driver that runs nothing and logs, for
// each call, the switch it carried: «open:1 get:1», or «-» for none. The driver's process is this suite's own number — it is only looked at
console.log('— ②d the WebMCP testing interface on a paired machine: the launch decides, its process carries it');
{
  const V = require('../src/browser-verbs.js'), RT = require('../src/browser-facts.js'), ID = 'bp-0b411201', NS = 'vs-' + ID, GONE = noProcessPid(3);
  const X = 'habcdefghij', Y = 'hzyxwvutsrq', MINE = { pid: process.pid, starttime: RT.procStart(process.pid) }, NAMES = { noWebmcp: false }, NO_DISPLAY = require('../src/browser-display.js').displayVerdict({ env: {}, runtimeDir: null, entries: [] });
  const SRC_W = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), MW = mutantCopies('rps-webmcp', REPO);
  const red = (name, ...edits) => { let t = SRC_W; for (let i = 0; i < edits.length; i += 2) t = anchored(t, edits[i], edits[i + 1], name); return MW.load('src/browser-serve.js', t, name); };
  const LAUNCHES = ['    if (at.runs) {', '    if (false) {', 'fresh = !at.no && !at.runs;', 'fresh = true;'];   // a start that never looks whether a browser runs
  const driven = (name, { config, runs = null, file = undefined, table = true, stays = false } = {}) => {   // `table` false: a process table that names no driver (a Mac's); `stays`: the driver's process outlives its close
    const m = machine('w-' + name), calls = [], said = [], view = S.webmcpFileOf(m.bs, NS), st = { pid: runs, chrome: !!runs, up: MINE.pid, deaf: 0, silent: false, noAddr: 0, infos: 0, fails: 0, nopid: false, mute: false, onGet: null }, exes = [], cfgs = [], waits = [];
    const say = (v) => fs.writeFileSync(path.join(m.home, '.agent-browser', 'config.json'), typeof v === 'string' ? v : JSON.stringify(v));
    if (config !== undefined) say(config);
    if (file !== undefined) { fs.mkdirSync(path.dirname(view), { recursive: true }); fs.writeFileSync(view, typeof file === 'string' ? file : JSON.stringify(file)); }
    const driver = (bin, args, opts, cb) => {
      const done = (data) => cb(null, JSON.stringify({ success: true, data }) + '\n', '');
      waits.push(opts.timeout);
      if (args[0] === 'session') { st.infos++; if (st.deaf > 0) { st.deaf--; return cb(Object.assign(new Error('Command failed'), { killed: st.silent }), '', ''); } return done({ active: !!st.pid && !st.mute, pid: st.nopid || st.mute ? null : st.pid, version: '0.38.2' }); }
      calls.push(`${args[0]}:${opts.env[V.WEBMCP_KEY] === undefined ? '-' : opts.env[V.WEBMCP_KEY]}`);
      exes.push(opts.env.AGENT_BROWSER_EXECUTABLE_PATH || null); cfgs.push(opts.env.AGENT_BROWSER_CONFIG || null);
      if (args[0] === 'open') { st.pid = st.pid || st.up; if (st.fails > 0) { st.fails--; return cb(new Error('Command failed'), '', 'the driver refused'); } st.chrome = true; return done({}); }
      if (args[0] === 'close') { if (!stays) st.pid = null; st.chrome = false; return done({}); }
      if (st.noAddr > 0) { st.noAddr--; return cb(new Error('Command failed'), '', 'it gave no address'); }
      if (st.onGet) st.onGet();
      return done({ url: `ws://127.0.0.1:${CDP_PORT}/devtools/browser/x` });
    };
    Object.assign(m.bs, { stopGraceMs: 0, log: { warn: (l) => said.push(String(l)) }, runtime: RT.createBrowserRuntime({ env: { HOME: m.home, PATH: PATH_ENV }, execFileImpl: driver, daemonCwd: () => ({ ok: true, dir: m.home }) }),   // never the machine's own shared working folder
      daemonRows: async () => (st.pid && table ? [{ pid: st.pid, ppid: 1, starttime: null, argv: ['/opt/agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(st.chrome ? [{ pid: noProcessPid(2), ppid: st.pid, starttime: null, argv: ['/opt/chrome/chrome', '--remote-debugging-port=0'] }] : [])] : []) });
    const ask = (op, T = S, more = {}) => T.runBrowserServeOp(m.bs, op, { profileId: ID, ...more });
    /** the ops one after another → what the driver was handed */
    const run = async (ops, T = S) => { calls.length = 0; for (const o of ops) await ask(o, T); return calls.join(' '); };
    return { m, st, calls, exes, cfgs, waits, said, view, say, ask, run, stamp: () => { try { return JSON.parse(fs.readFileSync(view, 'utf8')); } catch { return null; } } };
  };

  // 1 · NOTHING NAMES IT: laid at the start, carried by every call of that process
  const w1 = driven('plain'), s1 = await w1.ask('start'), at1 = w1.calls.join(' '), f1 = w1.stamp(), mode1 = f1 ? fs.statSync(w1.view).mode & 0o777 : null, after1 = await w1.run(['cdp-url', 'stop']);
  ok(s1.ok === true && at1 === 'open:1 get:1' && after1 === 'get:1 close:1' && MINE.starttime != null && f1 !== null && f1.pid === MINE.pid && String(f1.starttime) === String(MINE.starttime) && mode1 === 0o600,
    'a machine whose config does not name the feature: the start, its own address ask, a later address and the Stop all carry the driver\'s off switch; the file (0600) names the process it was laid on, with its start', { s1, at1, after1, f1, mode1 });
  const rm1 = await w1.ask('remove');
  ok(rm1.ok === true && rm1.views === 1 && w1.stamp() === null, 'a Delete takes that file away with the other launch views', rm1);

  // 2 · THE PERSON'S OWN CONFIG NAMES IT, or says nothing anybody can read: theirs stands
  const theirs2 = {}; for (const [k, config] of Object.entries({ key: NAMES, off: { noWebmcp: true }, args: { args: '--no-sandbox,--enable-features=WebMCPTesting' }, torn: '{ "noWebmcp": fal', list: '[]' })) { const v = driven('theirs-' + k, { config }); theirs2[k] = [await v.run(['start', 'cdp-url', 'stop']), v.stamp()]; }
  const dir2 = driven('theirs-folder'); fs.mkdirSync(path.join(dir2.m.home, '.agent-browser', 'config.json')); theirs2.folder = [await dir2.run(['start', 'cdp-url', 'stop']), dir2.stamp()];   // a file that stands and cannot be read
  ok(Object.values(theirs2).every(([c, f]) => c === 'open:- get:- get:- close:-' && f === null), 'the machine\'s own config names the feature (a key, a switch in its `args`), or does not parse, or cannot be read, or is not an object: no call carries the switch, no file', theirs2);
  const r2 = await driven('red-torn', { config: '{ "noWebmcp": fal' }).run(['start'], red('unread-is-empty', "else unread = WEBMCP_UNKNOWN; } catch (e) { if (!e || e.code !== 'ENOENT') unread = WEBMCP_UNKNOWN; }", '} catch { /* RED: the reader before this row — whatever did not read is «names nothing» */ }'));
  ok(r2 === 'open:1 get:1', 'RED (a config that does not read taken for one that names nothing): the switch is laid over a value nobody could read', r2);

  // 3 · A BROWSER THAT RUNS AT THE AGENT'S UPDATE keeps the view it was started with; its next launch is off
  const w3 = driven('update', { runs: MINE.pid }), on3 = await w3.run(['cdp-url', 'start', 'cdp-url']), f3 = w3.stamp(), next3 = await w3.run(['stop', 'start', 'cdp-url']);
  ok(on3 === 'get:- get:- get:-' && f3 === null && next3 === 'close:- open:1 get:1 get:1' && w3.stamp() !== null, 'a browser an older agent started: its address, a start that joins it (r15288: nothing opened) and its Stop carry nothing (what the pair would do to it: leg 11); the next launch carries it', { on3, f3, next3 });
  const r3 = await driven('red-update', { runs: MINE.pid }).run(['start'], red('every-start-is-a-launch', ...LAUNCHES));
  ok(r3 === 'open:1 get:1', 'RED (nobody asks whether one runs): the pair is laid on a running browser that was started without it', r3);

  // 4 · THE CONFIG NAMES IT SINCE: the process keeps its view, the next launch follows the person's word — also where the driver's tool failed before it said whether one runs
  const w4 = driven('since'); await w4.ask('start'); w4.say(NAMES);
  const on4 = await w4.run(['start', 'cdp-url']); w4.st.deaf = 1; const deaf4 = await w4.run(['start']), f4 = w4.stamp(), next4 = await w4.run(['stop', 'start', 'cdp-url']);
  ok(on4 === 'get:1 get:1' && deaf4 === 'open:1 get:1' && f4 !== null && next4 === 'close:1 open:- get:- get:-' && w4.stamp() === null, 'the config names the feature while the browser runs: every call keeps the view of its launch; stopped and started again, theirs stands and the file is gone', { on4, deaf4, f4, next4 });
  const w4r = driven('red-since'); await w4r.ask('start'); w4r.say(NAMES); w4r.st.deaf = 1;
  const r4 = await w4r.run(['start'], red('config-of-the-moment', 'const pair = fresh ? plan.webmcp : webmcpEnvOf(bs, ns);', 'const pair = plan.webmcp;'));
  ok(r4 === 'open:- get:1', 'RED (the config of the moment decides, where the driver\'s tool failed): the start asks a running browser under another view than its launch\'s', r4);

  // 5 · THE FILE NAMES A PROCESS, not itself: one an older agent left behind proves nothing about the browser that runs now
  const stale5 = { gone: { pid: GONE, starttime: 1 }, recycled: { pid: MINE.pid, starttime: Number(MINE.starttime) + 1 }, nostart: { pid: MINE.pid }, nullstart: { pid: MINE.pid, starttime: null }, torn: '{"pid":', empty: {}, words: '"x"' };
  const w5 = {}; for (const [k, file] of Object.entries(stale5)) w5[k] = await driven('stale-' + k, { runs: MINE.pid, file }).run(['cdp-url', 'start', 'stop']);
  ok(Object.values(w5).every((c) => c === 'get:- get:- close:-'), 'a file whose process is gone, whose number is another process\'s now, or that names none: the running browser\'s calls carry nothing', w5);
  const r5 = await driven('red-exists', { runs: MINE.pid, file: stale5.gone }).run(['cdp-url'], red('existence-is-the-view', 'return s && F.pidAlive(s.pid) && F.sameProcess(s.pid, s.starttime) ?', 'return s ?'));
  const r5n = await driven('red-number', { runs: MINE.pid, file: stale5.recycled }).run(['cdp-url'], red('the-number-alone', ' && F.sameProcess(s.pid, s.starttime) ?', ' ?'));
  ok(r5 === 'get:1' && r5n === 'get:1', 'RED (the file\'s existence is the view; the number without its start): an address ask carries the switch to a browser an older agent started without it (what that does to it: leg 11)', { r5, r5n });

  // 6 · THE DRIVER'S PROCESS OUTLIVES ITS BROWSER: a start there is a launch, and the file written for the browser before goes first
  const alone6 = async (name, T = S) => { const v = driven(name); await v.ask('start'); v.st.chrome = false; v.say(NAMES); return { v, did: await v.run(['start', 'cdp-url'], T) }; };
  const w6 = await alone6('driver-alone');
  ok(w6.did === 'open:- get:- get:-' && w6.v.stamp() === null, 'the driver\'s process stands with no browser under it and the config names the feature since: the start is a launch that names no switch, and the old file is gone', { did: w6.did, stamp: w6.v.stamp() });
  const CLEAR = "      if (fresh) { writeView(webmcpFileOf, bs, ns, null); if (!Object.keys(pair).length && Object.keys(webmcpEnvOf(bs, ns)).length) throw new Error('an older one could not be removed'); }";
  const r6 = await alone6('red-driver-alone', red('the-old-file-stays', CLEAR, ''));
  ok(r6.did === 'open:- get:1 get:1', 'RED (the old file left): the same process answers for the browser before, and the next ask lays the pair over the person\'s own word', r6.did);
  const stuck6 = async (name, config) => {
    const v = driven(name), unlink = fs.unlinkSync; await v.ask('start'); v.st.chrome = false; if (config) v.say(config); v.calls.length = 0;
    fs.unlinkSync = (f) => { if (String(f) === v.view) throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' }); return unlink(f); };
    try { return { r: await v.ask('start'), did: v.calls.join(' ') }; } finally { fs.unlinkSync = unlink; }
  };
  const s6b = await stuck6('stuck', NAMES), s6s = await stuck6('stuck-same', null);
  ok(s6b.r.ok === false && s6b.r.code === 'launch_failed' && /the launch view could not be written/.test(s6b.r.error) && s6b.did === '' && s6s.r.ok === true && s6s.did === 'open:1 get:1',
    'that file cannot be taken away, the process it names stands and the config says otherwise: the start is refused by name and nothing is launched; where both say the same it goes on', { s6b, s6s });

  // 6b · A LAUNCH THAT FAILED leaves no file, whatever its driver's process does; the next start is a launch again
  const w6f = driven('fails'); w6f.st.fails = 1; const s6f = await w6f.ask('start'), at6f = w6f.calls.join(' '), f6f = w6f.stamp(), next6f = await w6f.run(['cdp-url', 'start', 'cdp-url']);
  ok(s6f.ok === false && s6f.code === 'launch_failed' && at6f === 'open:1' && f6f === null && next6f === 'get:- open:1 get:1 get:1' && w6f.stamp() !== null, 'a start whose launch fails with its driver\'s process left standing: no file, a call in between carries nothing, the next start launches with the pair and writes it', { s6f, at6f, f6f, next6f });

  // 7 · THE DRIVER'S TOOL FAILED BEFORE IT SAID WHETHER ONE RUNS: what the file proves is carried, nothing is written. One that did not answer in
  // the bound is another case: a browser may stand there with its driver held, and the start is refused by name (r15305)
  const w7 = driven('deaf-stamped'); await w7.ask('start'); w7.st.deaf = 1; const c7 = await w7.run(['start']), f7 = w7.stamp();
  const w7u = driven('deaf-unknown', { runs: MINE.pid }); w7u.st.deaf = 1; const c7u = await w7u.run(['start']);
  ok(c7 === 'open:1 get:1' && f7 !== null && c7u === 'open:- get:-' && w7u.stamp() === null, 'the first question failed: a browser the file proves keeps the pair, one nobody knows gets none and no file is written', { c7, f7, c7u });
  const held7 = async (name, T = S) => { const v = driven(name); await v.ask('start'); v.say(NAMES); Object.assign(v.st, { deaf: 1, silent: true }); v.calls.length = 0; const r = await v.ask('start', T); return { said: r.ok ? 'ok' : r.code, did: v.calls.join(' '), kept: v.stamp() !== null }; };
  const h7 = await held7('silent'), h7r = await held7('red-silent', red('silence-is-a-failure', '    if (at.silent) return ', '    if (false) return '));
  ok(h7.said === 'browser_unread' && h7.did === '' && h7.kept && h7r.said === 'ok' && h7r.did === 'open:1 get:1', 'a driver that does not answer in the bound: the start is refused by name, nothing is launched and the file stands (RED, silence taken for a failed tool: a page is opened over the browser that may run)', { h7, h7r });

  // 7b · A DRIVER NO TABLE NAMES GIVES NO ADDRESS: it is launched into (r15288). An address not given does not prove that nothing runs, so the
  // launch lays nothing new: what the file proves is carried, nothing is written
  const w7n = driven('no-address', { runs: MINE.pid, table: false }); w7n.st.noAddr = 1; const c7n = await w7n.run(['start']);
  const w7s = driven('no-address-stamped', { table: false }); await w7s.ask('start'); w7s.st.noAddr = 1; const c7s = await w7s.run(['start']);
  const w7r = driven('red-no-address', { runs: MINE.pid, table: false }); w7r.st.noAddr = 1; const r7 = await w7r.run(['start'], red('no-address-is-nothing-runs', 'fresh = !at.no && !at.runs;', 'fresh = !at.no;'));
  ok(c7n === 'get:- open:- get:-' && w7n.stamp() === null && c7s === 'get:1 open:1 get:1' && w7s.stamp() !== null, 'a driver no process table names, and it gives no address: launched into without the pair and without a file; one the file proves keeps the pair', { c7n, c7s });
  ok(r7 === 'get:- open:1 get:1', 'RED (no address read as «nothing runs»): the pair is laid where a browser may stand that was started without it', r7);

  // 8 · THE FILE CANNOT BE WRITTEN after the launch: the browser runs, the journal says it, its later calls carry nothing
  const w8 = driven('unwritable'); fs.mkdirSync(path.join(`${w8.view}.${process.pid}.tmp`, 'x'), { recursive: true });   // its temp's name is taken by a folder
  const s8 = await w8.ask('start'), at8 = w8.calls.join(' '), c8 = await w8.run(['cdp-url']);
  ok(s8.ok === true && at8 === 'open:1 get:1' && c8 === 'get:-' && w8.said.length === 1 && /could not be written/.test(w8.said[0]) && !w8.said[0].includes(w8.m.home), 'the file cannot be written: the start answers its browser, one journal line says it (no path in it), a later call carries nothing', { s8, at8, c8, said: w8.said });
  const w8n = driven('no-number'); w8n.st.nopid = true; const c8n = await w8n.run(['start', 'cdp-url']);
  ok(c8n === 'open:1 get:1 get:-' && w8n.stamp() === null, 'a driver that does not say its process\'s number: the start\'s own calls carry the pair, nothing is written, a later call carries nothing', c8n);
  // …and a machine that keeps no process starts (a Mac): a number alone proves nothing — THE NAMED LIMIT
  const start8 = RT.procStart; RT.procStart = () => null;
  try { const w8m = driven('no-starts'), c8m = await w8m.run(['start', 'cdp-url']); ok(c8m === 'open:1 get:1 get:-' && w8m.stamp() === null, 'no process start can be read: the start\'s own calls carry the pair, no file is written, a later call carries nothing', c8m); } finally { RT.procStart = start8; }

  // 9 · WITH AN OWNER (row B-456e): the owner's question and this one are ONE ask; a press is a launch — judged after its close, not before
  const w9 = driven('owner'); const s9 = await w9.ask('start', S, { hub: X });
  const w9p = driven('press', { runs: GONE }); w9p.st.up = GONE; const s9p = await w9p.ask('start', S, { hub: Y, take: { owner: 'none', browser: { pid: GONE, starttime: null } } });
  ok(s9.ok === true && w9.st.infos === 2 && w9.calls.join(' ') === 'open:1 get:1' && s9p.ok === true && w9p.st.infos === 3 && w9p.calls.join(' ') === 'close:- open:1 get:1', 'a VibeSpace\'s first start asks the driver once before its launch (and once after); a person\'s press closes the older browser under its own view and launches with the pair', { infos: w9.st.infos, calls: w9.calls, s9p, pressInfos: w9p.st.infos, press: w9p.calls });
  // …where a browser runs its folder stands: the red's start writes there whose it is before it asks the address
  const press9 = async (name, T = S) => { const v = driven(name, { runs: GONE, table: false, stays: true }); fs.mkdirSync(S.placeOf(v.m.bs, ID).dir, { recursive: true }); await v.ask('start', T, { hub: Y, take: { owner: 'none', browser: { pid: GONE, starttime: null } } }); return v.calls.join(' '); };
  const c9 = await press9('press-stays'), r9 = await press9('red-press-stays', red('asked-again-after-the-close', ' own.at = { runs: null };', ''));
  ok(c9 === 'close:- open:1 get:1' && r9 === 'close:- get:-', 'a press where the driver\'s process outlives its close and no table names it: the folder\'s lock is free, so it is a launch (RED, the driver asked again: that process reads as a browser that runs, and the start joins what the press has just closed)', { c9, r9 });

  // 10 · BESIDE THE OTHER VIEWS: a chosen build and the pair ride together, to the Stop
  const w10 = driven('build'), exe10 = path.join(w10.m.home, '.agent-browser', 'browsers', 'chrome-148.0.1.1', 'chrome');
  fs.mkdirSync(path.dirname(exe10), { recursive: true }); fs.writeFileSync(exe10, '#!/bin/sh\n', { mode: 0o755 });
  const s10 = await w10.ask('start', S, { browser: { kind: 'build', version: '148.0.1.1' } }); await w10.ask('cdp-url'); await w10.ask('stop');
  ok(s10.ok === true && w10.calls.join(' ') === 'open:1 get:1 get:1 close:1' && w10.exes.length === 4 && w10.exes.every((x) => x === exe10), 'a start with a chosen build: every call names the build and carries the pair', { s10, calls: w10.calls, exes: w10.exes.map((x) => x === exe10) });

  // 10b · BESIDE A PLANNED CONFIG: a window this machine cannot draw — the launch runs with the planned copy, and the pair rides with it. The
  // person's own words are read from THEIR file (the plan's copy keeps them all), so a feature named there is theirs beside the plan too
  const planned = async (name, config) => { const v = driven(name, { config }); v.m.bs.displayProbe = async () => NO_DISPLAY; const s = await v.ask('start'); await v.ask('cdp-url'); await v.ask('stop'); return { v, s, did: v.calls.join(' '), plan: S.planFileOf(v.m.bs, NS) }; };
  const p10 = await planned('plan', { headed: true }), p10n = await planned('plan-theirs', { headed: true, ...NAMES }), kept10 = (x) => { try { return JSON.parse(fs.readFileSync(x.plan, 'utf8')); } catch { return null; } };
  ok(p10.s.ok === true && gateOf(p10.s.display.fallback) && p10.did === 'open:1 get:1 get:1 close:1' && p10.v.cfgs.length === 4 && p10.v.cfgs.every((x) => x === p10.plan) && kept10(p10) !== null && kept10(p10).headed === false,
    'a headed config on a machine with no display: every call names the planned copy AND carries the pair', { s: p10.s, did: p10.did, cfgs: p10.v.cfgs.map((x) => x === p10.plan) });
  ok(p10n.s.ok === true && p10n.did === 'open:- get:- get:- close:-' && p10n.v.stamp() === null && p10n.v.cfgs.every((x) => x === p10n.plan) && kept10(p10n) !== null && kept10(p10n).noWebmcp === false,
    '…and one whose own file names the feature: the planned copy keeps that word, no call carries the pair, no file', { s: p10n.s, did: p10n.did, kept: kept10(p10n) });

  // 11 · OVER A DRIVER THAT PLAYS THE LAUNCH IDENTITY (scripts/fixtures/fake-agent-browser.mjs `launchIdentity`: real processes, no Chrome): what
  // the logged switches above DO. A browser a differing call closes and starts again gets the next number. An older agent's browser, met by this
  // agent: joined, asked and still the same one; stopped and started, the next is launched off and stays one browser too
  const played = async (name, T, ops = 6) => {   // `ops`: how many of the six are played
    const m = machine('fab-' + name), dir = path.join(ROOT, 'fab-' + name), fake = writeFakeAgentBrowser(path.join(dir, 'bin'), path.join(dir, 'state'), { launchIdentity: true });
    process.on('exit', () => fake.reap());
    const rt = RT.createBrowserRuntime({ env: { HOME: m.home, PATH: `${path.join(dir, 'bin')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, FAKE_AB_STATE: path.join(dir, 'state') }, daemonCwd: () => ({ ok: true, dir: m.home }) });
    // «does one run» starts nothing and compares nothing: answered here, as the fake answers it, from its own state — only a call that can MOVE the browser is a process
    const info = async () => { const s = fake.stateOf(NS), up = !!s && RT.pidAlive(s.pid); return { ok: true, active: up, pid: up ? s.pid : null, socketDir: path.join(dir, 'state', NS, 'run'), version: up ? s.version : null, raw: {} }; };
    Object.assign(m.bs, { stopGraceMs: 5000, runtime: { ...rt, info } });
    const ask = (op, Mod) => Mod.runBrowserServeOp(m.bs, op, { profileId: ID }), now = () => { const s = fake.stateOf(NS); return s ? `${s.webmcpOff ? 'off' : 'on'} ${s.browserNo}` : 'none'; };
    const at = {}; for (const [k, op, Mod] of [['older', 'start', AGENT_BEFORE], ['joined', 'start', T], ['asked', 'cdp-url', T], ['stopped', 'stop', T], ['next', 'start', T], ['nextAsked', 'cdp-url', T]].slice(0, ops)) { const r = await ask(op, Mod); at[k] = r && r.ok ? now() : r; }
    await ask('stop', T);
    return { at, again: fake.relaunches().map((x) => `${x.verb}: ${x.from} to ${x.to}`) };
  };
  const AGENT_BEFORE = red('an-agent-before-this-row', 'const pair = fresh ? plan.webmcp : webmcpEnvOf(bs, ns);', 'const pair = {};');
  const [w11, r11] = await Promise.all([played('same', S), played('red', red('a-start-always-launches', ...LAUNCHES), 2)]);
  ok(JSON.stringify(w11) === JSON.stringify({ at: { older: 'on 1', joined: 'on 1', asked: 'on 1', stopped: 'none', next: 'off 1', nextAsked: 'off 1' }, again: [] }),
    'a browser an older agent started, over a driver that keeps the launch identity: a start that joins it, an address ask and the Stop leave it the SAME browser; the next one is launched off and its calls keep it', w11);
  ok(r11.again.length === 1 && r11.again[0] === 'open about:blank: 1 to 2' && r11.at.joined === 'off 2', 'RED (nobody asks whether one runs): the start that joins it closes the browser and starts another', r11);

  // 12 · THE HUB'S WAIT COVERS A START: the bounds of every call one start makes, added up, against the wait the real agent client hands its request.
  // A wait that ends first says «the machine did not answer» while the browser opens there, and the hub has no record of it
  const CSRC = 'src/agentd/client.js', bound = (rel, re) => Number((re.exec(fs.readFileSync(path.join(REPO, rel), 'utf8')) || [])[1]);
  const FIXED = require('../src/socket-dir.js').LOOK_MS + require('../src/desktop-display.js').CTYPE_START_MS + bound('src/browser-facts.js', /async function probeDisplay\(\{[^}]*connectMs = (\d+)/);   // asked before the calls: the socket folder's look, the character type's walk, the display's sockets (all at once)
  const waitOf = async (params, DM = DeviceManager) => { let ms = null; await DM.prototype.browserServe.call({ connect: async () => ({ info: { capabilities: ['browser-serve', 'browser-owner'] } }), _request: async (m) => { ms = m.timeoutMs; return { result: { ok: true } }; } }, 'start', params); return ms; };
  const TAKE = { hub: Y, take: { owner: 'none', browser: { pid: GONE, starttime: null } } };
  const again12 = async (v) => { await v.ask('start', S, { hub: X }); };
  const ROADS = {
    'an older VibeSpace': [{}], 'a first start': [{ hub: X }], 'its next start': [{ hub: X }, async (v) => { await again12(v); await v.ask('stop', S, { hub: X }); }], 'one that runs is joined': [{ hub: X }, again12],
    'no table names its driver, and it gives no address': [{ hub: X }, async (v) => { await again12(v); v.st.noAddr = 1; }, { table: false }],   // asked, launched into, asked again: the longest
    'the launch fails': [{ hub: X }, (v) => { v.st.fails = 1; }], 'not active after it': [{ hub: X }, (v) => { v.st.mute = true; }],
    'another\'s by the end': [{ hub: X }, (v) => { v.st.onGet = () => fs.writeFileSync(path.join(S.placeOf(v.m.bs, ID).dir, S.OWNER_FILE), JSON.stringify({ hub: Y, at: 1, name: 'desk-two' })); }],
  };
  const road = async (name, params, before, T, more = {}) => { const v = driven(name, more); if (before) await before(v); v.waits.length = 0; const r = await v.ask('start', T, params); return { ms: v.waits.reduce((a, b) => a + b, 0) + FIXED, calls: v.waits.length, said: r.ok ? 'ok' : r.code }; };
  const roads = async (tag, T = S) => { const o = {}; let i = 0; for (const [k, [params, before, more]] of Object.entries(ROADS)) o[k] = await road(`wait-${tag}-${i++}`, params, before, T, more); return o; };
  const longest = (o) => Math.max(...Object.values(o).map((x) => x.ms));
  const r12 = await roads('now'), press12 = await road('wait-press', TAKE, (v) => { v.st.up = GONE; }, S, { runs: GONE }), press12ms = press12.ms + 2 * S.STOP_GRACE_MS;   // a press: its close's grace, then the folder's lock, each STOP_GRACE_MS at most (0 in these scenes)
  const wait12 = [await waitOf({}), await waitOf({ hub: X }), await waitOf(TAKE)];
  ok(Object.values(r12).map((x) => `${x.said} ${x.calls}`).join(' · ') === 'ok 4 · ok 4 · ok 4 · ok 3 · ok 5 · launch_failed 3 · launch_failed 4 · another_hub 4' && press12.said === 'ok' && Object.values(r12).every((x) => x.ms <= wait12[0] && x.ms <= wait12[1]) && press12ms <= wait12[2],
    'every road of a start, its calls\' bounds added up, ends inside the wait of the hub that asked: a plain start\'s, one that names its VibeSpace, a person\'s press', { r12, press12ms, wait12, FIXED });
  ok(longest(r12) + 15000 > wait12[1], '…with less than one more call to spare: a call added to a start is seen here', { longest: longest(r12), wait: wait12[1] });
  const more12 = await roads('red-more', red('one-more-question', '    const r = await bs.runtime.launch(ns, {', '    await bs.runtime.info(ns, { dir });\n    const r = await bs.runtime.launch(ns, {')), late12 = await roads('red-late', red('asked-before-its-owner', '!own.proven && mine();', '!own.proven;'));
  const { DeviceManager: Was12 } = MW.load(CSRC, anchored(fs.readFileSync(path.join(REPO, CSRC), 'utf8'), "action === 'start' ? 130000 : 90000", '90000', 'the wait for a start'), 'the-wait-of-the-release'), was12 = await waitOf({ hub: X }, Was12), END12 = 'another\'s by the end';
  ok(longest(more12) > wait12[1] && was12 === 90000 && longest(r12) > was12, 'RED (one question more before the launch; the release\'s wait of 90 s): each runs over', { more: longest(more12), was12 });
  ok(late12[END12].ms === r12[END12].ms + 15000 && late12[END12].calls === r12[END12].calls + 1, 'RED (a failed start that asks before it looks whose the folder is): one question more, up to 15 s, with nothing to give back', { late: late12[END12], now: r12[END12] });
}

// ═══ ③ THE HUB: keeper + access layer + routes over the fake machines ═══
console.log('— ③ the owner\'s doors: start from cold, browse it himself, delete with its folder, no browser by name');
const mac = machine('dev-mac', { platform: 'darwin', files: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] });
const win = machine('dev-win', { platform: 'win32', env: WIN_ENV, cli: null });
const lin = machine('dev-lin', { platform: 'linux', env: { PATH: '/usr/bin' }, files: ['/usr/bin/google-chrome'] });
const CAPS = { 'dev-mac': ['browser-serve', 'browser-builds', 'browser-remove'], 'dev-win': ['browser-serve', 'browser-builds', 'browser-remove'], 'dev-lin': ['browser-serve', 'browser-builds'] };
const MACH = { 'dev-mac': mac, 'dev-win': win, 'dev-lin': lin };
const devices = {};
const GATE = { remove: null, at: 0 }; // verify r1: hold a machine's `remove` answer (the op has run there) — a start racing a delete; `at` = how many have come to stand here
// …and the start is asked once the op STANDS here, never at the first file it took: until its folder is gone whole that machine refuses a start by name (profile_busy), which is another scene (at a load of 39 the control met it)
const removeStands = async (n) => { for (let i = 0; i < 500 && GATE.at === n; i++) await new Promise((r) => setTimeout(r, 10)); return GATE.at > n; };
for (const [id, mm] of Object.entries(MACH)) {
  const self = { connect: async () => ({ info: { capabilities: CAPS[id] } }), _request: async ({ action, params }) => { const r = await S.runBrowserServeOp(mm.bs, action, params); if (action === 'remove' && GATE.remove) { GATE.at++; await GATE.remove; } return { result: r }; } };
  devices[id] = {
    browserServe: (action, params) => DeviceManager.prototype.browserServe.call(self, action, params),
    tcpForward: async (port) => {
      const up = net.connect({ host: '127.0.0.1', port });
      const h = { onData: null, onClose: null, write: (b) => { try { up.write(b); } catch { /* gone */ } }, close: () => { try { up.destroy(); } catch { /* gone */ } } };
      await new Promise((resolve, reject) => { up.once('connect', resolve); up.once('error', reject); });
      up.on('data', (b) => h.onData?.(b)); up.on('close', () => h.onClose?.()); up.on('error', () => h.onClose?.());
      return h;
    },
  };
}
const hosts = {
  isLocal: (id) => !id || id === 'local',
  get: (id) => { if (MACH[id] || id === 'dev-down') return { id }; throw new Error('host not found'); },
  deviceBounded: async (id) => { if (devices[id]) return devices[id]; throw new Error('device link not responding'); },
};
const log = { log: () => { }, warn: () => { }, error: () => { } };
const access = A.create({ hosts, env: () => ({ PATH: PATH_ENV, HOME }), homeDir: HOME, install: false, log });
const k = K.create({ dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { },
  getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false, access, hostKnown: (h) => access.hostKnown(h) });
const express = require('express');
function serve(R) {
  const app = express(); app.use(express.json());
  R.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null, forwards: () => access.forwards() });
  app.use(R.router);
  return new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => { servers.add(s); r(`http://127.0.0.1:${s.address().port}`); }); });
}
const R = require('../src/routes/browser.js');
const API = await serve(R);
const call = async (base, method, url, body) => { const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await res.json(); } catch { j = null; } return { status: res.status, json: j }; };
const owner = { owner: { kind: 'instance', id: null } };
{
  // 1 · START FROM COLD through the restart route (never started ⇒ no record)
  const p = k.createProfile({ label: 'Bank on the Mac', host: 'dev-mac' }, owner);
  const Rc = mutant('src/routes/browser.js', "    try { await k.stop(req.params.id, { why: 'user', act: pressOfReq(req) }); } catch (e) { if (!(remote && e && e.code === 'not-found')) throw e; cold = true; }", "    await k.stop(req.params.id, { why: 'user' });");
  const APIc = await serve(Rc);
  const c0 = await call(APIc, 'POST', `/api/browser/profiles/${p.id}/restart`);
  ok(c0.status === 404 && verdictOf(/no browser record/.test(c0.json && c0.json.error)), 'CONTROL (the base\'s stop-first restart): a never-started paired machine\'s profile answers 404 "no browser record"', c0);
  R.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null, forwards: () => access.forwards() });
  const c1 = await call(API, 'POST', `/api/browser/profiles/${p.id}/restart`);
  ok(c1.status === 200 && c1.json.cold === true && gateOf(c1.json.browser) && c1.json.browser.state === 'ready' && mac.st.launches.length === 1 && verdictOf(access.forwards().some((f) => f.hostId === 'dev-mac')), 'the owner STARTS it from cold: 200, started on dev-mac (one launch there), the hub forward up', c1);
  const c2 = await call(API, 'POST', `/api/browser/profiles/${p.id}/restart`);
  ok(c2.status === 200 && c2.json.cold === false && mac.st.launches.length === 2, 'a live one is RESTARTED (stop + start, cold:false) — the one door');
  // 2 · BROWSE IT YOURSELF: his own tab over the HUB FORWARD (never the machine's port), the live view's target
  const before = hubCli().length;
  const b1 = await call(API, 'POST', `/api/browser/profiles/${p.id}/browse`);
  const fwd = access.forwards().find((f) => f.hostId === 'dev-mac');
  const tabCalls = hubCli().slice(before).filter((c) => c.argv[0] === 'tab' && c.argv[1] === 'new');
  ok(b1.status === 200 && b1.json.key === HM.humanKeyFor(p.id) && tabCalls.length === 1 && gateOf(fwd) && gateOf(tabCalls[0].cdp) && gateOf(tabCalls[0].cdp.includes('127.0.0.1:' + fwd.localPort)) && !tabCalls[0].cdp.includes(':' + CDP_PORT + '/'), 'Browse yourself on a paired machine\'s profile: his own tab, opened over the hub forward 127.0.0.1:' + (fwd && fwd.localPort) + ' (not the machine\'s port)', { b1, tabCalls });
  const tg = k.humanTargetFor(b1.json.key);
  ok(gateOf(tg) && tg.ok !== false && tg.profileId === p.id, 'the live view\'s target for his browsing window exists (the view opens on it)', tg);
  const HMc = mutant('src/browser-human.js', "  if (p.host && hostKnown === false) return no('remote_profile'", "  if (p.host) return no('remote_profile'");
  ok(HMc.browseYourselfVerdict({ profile: { id: p.id, label: 'x', host: 'dev-mac' }, hostKnown: true }).code === 'remote_profile' && HM.browseYourselfVerdict({ profile: { id: p.id, label: 'x', host: 'dev-mac' }, hostKnown: true }).ok === true, 'CONTROL (the v1 line): the same verdict refuses remote_profile; this tree answers ok');
  const gone = HM.browseYourselfVerdict({ profile: { id: p.id, label: 'Bank', host: 'dev-gone' }, hostKnown: false });
  ok(gone.code === 'remote_profile' && verdictOf(/not paired with this VibeSpace any more/.test(gone.error)), 'a machine this VibeSpace no longer knows: remote_profile, said by name', gone);
  await k.quitHuman(b1.json.key);
  ok(!B.isLiveBrowser(k._reg().browsers[p.id]) && !mac.st.running.size, 'Quit the whole browser: stopped on the machine');
  // 3 · NO BROWSER THERE — said by name, with the one step for THAT platform (start + browse + the dialog's builds)
  const w = k.createProfile({ label: 'On the PC', host: 'dev-win' }, owner);
  const s1 = await call(API, 'POST', `/api/browser/profiles/${w.id}/restart`);
  ok(s1.status === 409 && s1.json.code === 'browser_cli_missing' && gateOf(s1.json.step) && s1.json.step.command === 'npm install -g agent-browser; agent-browser install' && s1.json.step.machine === 'dev-win' && gateOf(/dev-win: no browser can start on this machine/.test(s1.json.error)) && !fs.existsSync(path.join(win.home, '.agent-browser', 'vs-' + w.id)), 'start on a Windows machine with no agent-browser: 409 browser_cli_missing, the PowerShell step + the machine, nothing created there', s1);
  const s2 = await call(API, 'POST', `/api/browser/profiles/${w.id}/browse`);
  ok(s2.status === 409 && s2.json.code === 'browser_cli_missing' && gateOf(s2.json.step) && s2.json.step.shell === 'powershell', 'Browse yourself there: the same refusal by name + its step', s2);
  const bw = await call(API, 'GET', '/api/browser/builds?host=dev-win'), bm = await call(API, 'GET', '/api/browser/builds?host=dev-mac'), bl = await call(API, 'GET', '/api/browser/builds');
  ok(gateOf(bw.json.ready) && bw.json.ready.step.code === 'browser_cli_missing' && gateOf(bm.json.ready) && bm.json.ready.step === null && bl.json.ready === null, 'GET /api/browser/builds?host=: the machine\'s `ready` (dev-win: the step; dev-mac: none); this computer: null', { bw: bw.json.ready, bm: bm.json.ready, bl: bl.json.ready });
  // 4 · DELETE WITH ITS FOLDER THERE (the DELETE route and the panel's Delete… / forget)
  fs.mkdirSync(path.join(mac.home, '.agent-browser', 'vs-' + p.id, 'Default'), { recursive: true });
  const Rd = mutant('src/routes/browser.js', "    const r = k.removeProfile(req.params.id, { unpin, machine: snap, replyMs: REPLY_LAND_MS, act: pressOfReq(req) });", "    const r = k.removeProfile(req.params.id, { unpin, replyMs: REPLY_LAND_MS, act: pressOfReq(req) });");   // the moved2 cure 2: the machine is asked by the keeper's own step (the snapshot handed to it) — the control hands none   // lane lg-store-writes (the move's hunt, C): the machine's call is the ternary's second road (the first: a removal not on disk asks nothing)
  const APId = await serve(Rd);
  const p2 = k.createProfile({ label: 'Control twin', host: 'dev-mac' }, owner);
  fs.mkdirSync(path.join(mac.home, '.agent-browser', 'vs-' + p2.id), { recursive: true });
  const dc = await call(APId, 'DELETE', `/api/browser/profiles/${p2.id}`);
  ok(dc.status === 200 && gateOf(fs.existsSync(path.join(mac.home, '.agent-browser', 'vs-' + p2.id))) && !dc.json.machine, 'CONTROL (no machine removal): the record goes, its folder on the machine STAYS and nothing says so');
  R.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null, forwards: () => access.forwards() });
  const d1 = await call(API, 'DELETE', `/api/browser/profiles/${p.id}`);
  ok(d1.status === 200 && d1.json.removed === p.id && gateOf(d1.json.machine) && d1.json.machine.removed === true && d1.json.machine.host === 'dev-mac' && !fs.existsSync(path.join(mac.home, '.agent-browser', 'vs-' + p.id)) && verdictOf(fs.existsSync(path.join(mac.home, '.agent-browser', 'vs-' + p2.id))), 'DELETE: the record AND its folder on dev-mac gone (the machine\'s own op); another profile\'s folder there untouched', d1.json);
  const l = k.createProfile({ label: 'Old agent box', host: 'dev-lin' }, owner);
  const d2 = await call(API, 'DELETE', `/api/browser/profiles/${l.id}`);
  ok(d2.status === 200 && !k.profile(l.id) && gateOf(d2.json.machine) && d2.json.machine.removed === false && d2.json.machine.code === 'remove_unsupported' && gateOf(/vs-bp-[0-9a-f]{8} on dev-lin was left there/.test(d2.json.machine.left)) && verdictOf(/upgrade the agent/.test(d2.json.machine.left)), 'an agent that predates removal: the record goes, the answer says plainly which folder was LEFT on dev-lin and why', d2.json);
  const dn = k.createProfile({ label: 'Offline box', host: 'dev-down' }, owner);
  const d3 = await call(API, 'DELETE', `/api/browser/profiles/${dn.id}`);
  ok(d3.status === 200 && gateOf(d3.json.machine) && d3.json.machine.code === 'host_unavailable' && verdictOf(/was left there/.test(d3.json.machine.left)), 'an offline machine: removed here, its folder there named as left', d3.json);
  // the panel's Delete… (the forget route's service): a paired machine's profile — its folder there, said in the ledger
  const T = require('../src/server/browser-trace.js');
  const tr = T.create({ dataDir: DATA, homeDir: HOME, keeper: k, log, sweepEveryMs: 3600e3 });
  const f = k.createProfile({ label: 'Forget me', host: 'dev-mac' }, owner);
  fs.mkdirSync(path.join(mac.home, '.agent-browser', 'vs-' + f.id), { recursive: true });
  const fr = await tr.forgetProfile(f.id, {});
  ok(gateOf(fr.ok) && gateOf(fr.machine) && fr.machine.removed === true && !fs.existsSync(path.join(mac.home, '.agent-browser', 'vs-' + f.id)) && gateOf(/on dev-mac deleted there/.test(fr.ledger.why)) && !/already gone/.test(fr.ledger.why), 'the panel\'s Delete… of a paired machine\'s profile: its folder on dev-mac deleted, the ledger says so (never "already gone")', fr);
  try { tr.stop?.(); } catch { /* none */ }
}

// ═══ ③b ROW B-456e, THE HUB's HALF (主开发 r15164): two VibeSpaces and one paired machine ═══
// The harm the row names is the test: no scene in which two hubs write one profile folder. Two real keepers with their own data folders and
// the real access layer (and its real forward) over ONE stand-in machine running the real op table; the second folder is a COPY of the
// first. A «browser» there is a small server of its own, so a connection really breaks when it goes. An order or a fact is judged, never a clock.
if (OWNER_LEGS) console.log('— ③b two VibeSpaces, one paired machine: a copy asks first, the person\'s press, the side that loses a profile says so');
if (OWNER_LEGS) {
  const { ASK_REFUSALS, kindOf } = require('../src/device-acts.js'), { HostManager } = require('../src/hosts.js');
  const HMK = require('../src/hub-mark.js'), SW = require('../src/store-writer.js'), TS = require('../src/server/browser-trace.js'), PM = await import('../src/lib/browser-panel-model.js'), BMW = await import('../src/lib/browser-build-model.js'), TV = await import('../src/lib/browser-trace-view.js');
  const HOST = 'dev-shared', NEW_CAPS = ['browser-serve', 'browser-builds', 'browser-remove', 'browser-end-daemon', 'browser-stop-facts', 'browser-owner'];
  const hostname0 = os.hostname; let desk = 'desk-one'; os.hostname = () => desk;   // the computer's name a start says: a made-up one, never this machine's
  const land = () => { try { SW.storeWriter().flushSync(); } catch { /* none */ } };
  const until = async (f, ms = 5000) => { for (const t = Date.now() + ms; Date.now() < t; await new Promise((r) => setTimeout(r, 5))) if (f()) return true; return !!f(); };
  const quietFor = (ms) => new Promise((r) => setTimeout(r, ms));
  let seq = 0; const open = [];
  const shared = (tag, { older = false } = {}) => {
    const m = machine('shared-' + tag, { files: ['/usr/bin/google-chrome'] });
    const w = { m, older, down: 0, isDown: false, holdA: null, asked: 0, trail: [], live: new Map(), id: null, holds: [], holdClose: null, alone: false, unread: false };   // `asked` = the short questions its browsers answered; `holdA` = A's asks wait for it (an order placed, never a race)
    w.end = (ns) => { const b = w.live.get(ns); if (!b) return; w.live.delete(ns); b.srv.close(); b.srv.closeAllConnections(); };
    w.drop = () => { for (const b of w.live.values()) for (const c of b.held) c.destroy(); };   // a tab closed: its connection ends, the browser stays
    w.ns = () => 'vs-' + w.id; w.dir = () => S.placeOf(m.bs, w.id).dir; w.runs = () => (w.live.has(w.ns()) ? w.live.get(w.ns()).n : null);
    w.owner = () => { const o = S.ownerOf(w.dir()); return o.state === 'named' ? o.hub : o.state; };
    Object.assign(m.bs, { stopGraceMs: 50, hostname: 'the-machine', log: { warn: () => { } } });
    // its process table: the driver's process of each browser, and the Chrome under it (`alone`: that process stands with none)
    m.bs.daemonRows = async () => [...w.live.values()].flatMap((b) => [{ pid: b.pid, ppid: 1, starttime: null, argv: ['/opt/agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(w.alone ? [] : [{ pid: noProcessPid(900 + b.n), ppid: b.pid, starttime: null, argv: ['/opt/chrome/chrome'] }])]);
    m.bs.runtime = {
      launch: async (ns) => {
        if (w.failErr) return { ok: false, code: 1, stdout: '', stderr: w.failErr, json: null, error: 'Command failed' };
        w.trail.push(w.live.has(ns) ? 'launch (joined the running one)' : 'launch');
        if (!w.live.has(ns)) {
          const n = ++seq, held = new Set();
          const srv = http.createServer((q, s) => { w.asked++; s.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' }); s.end(JSON.stringify({ Browser: 'Chrome/141.0.7390.54', webSocketDebuggerUrl: `ws://127.0.0.1/devtools/browser/b${n}` })); });
          srv.on('connection', (c) => { c.on('error', () => { }); held.add(c); c.on('close', () => held.delete(c)); });
          servers.add(srv); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
          w.live.set(ns, { n, srv, held, port: srv.address().port, pid: noProcessPid(60 + n) });
        }
        return { ok: true };
      },
      info: async (ns) => (w.unread ? { ok: false, active: false, pid: null } : { active: w.live.has(ns), pid: w.live.has(ns) ? w.live.get(ns).pid : null, socketDir: null, version: '0.38.1' }),
      cdpUrl: async (ns) => (w.live.has(ns) ? { ok: true, url: `ws://127.0.0.1:${w.live.get(ns).port}/devtools/browser/b${w.live.get(ns).n}` } : { ok: false, raw: { error: 'not running' } }),
      closeAll: async (ns) => { w.trail.push('close'); w.end(ns); if (w.holdClose) await w.holdClose; return { ok: true }; },
    };
    return w;
  };
  /** One VibeSpace on `w`. `from` = its data folder is a copy of that one (its own id, the other's kept as the prior one); `data` = a restart. */
  const hub = (w, tag, { Mod = K, Acc = A, from = null, data = null, doubt = false } = {}) => {
    const dir = data || path.join(ROOT, `hub-${tag}-${++seq}`, 'data'), home = path.join(path.dirname(dir), 'home');
    fs.mkdirSync(path.join(dir, 'browser-env'), { recursive: true }); fs.mkdirSync(home, { recursive: true });
    const idDoc = (d, v) => { fs.mkdirSync(path.join(d, 'browser-env'), { recursive: true }); fs.writeFileSync(path.join(d, 'browser-env', HMK.ID_FILE), JSON.stringify(v)); };
    if (from) { land(); fs.cpSync(from.dir, dir, { recursive: true }); idDoc(dir, { id: HMK.mintHubId(), path: fs.realpathSync(dir), prior: from.id }); }
    if (doubt) { const X = HMK.mintHubId(), old = dir + '-old'; fs.mkdirSync(old, { recursive: true }); for (const d of [dir, old]) idDoc(d, { id: X, path: fs.realpathSync(old) }); }
    const asks = [], lines = [], note = (...a) => { lines.push(a.map(String).join(' ')); };
    const self = { connect: async () => ({ info: { capabilities: w.older ? NEW_CAPS.slice(0, -1) : NEW_CAPS, daemonVersion: '2.369.453' } }), _request: async ({ action, params, by }) => {
      if (w.isDown) { w.down++; throw new Error('the link is down'); }
      asks.push({ action, params, by }); w.trail.push(`${tag} ${action}`); if (w.holdA && tag === 'A') await w.holdA;
      for (const h of w.holds) if (h.tag === tag && h.at === asks.length - 1) await h.p;   // ONE question of one side waits (an order placed)
      if (w.listAsks && ['start', 'remove'].includes(action) && kindOf(by) !== 'human') throw Object.assign(new Error('the machine\'s Hub automation list asks first'), { code: ASK_REFUSALS[0] });   // what its list answers an act nobody pressed
      const q = { ...params }; if (w.older) for (const f of ['hub', 'hubName', 'daemon', 'take']) delete q[f];   // an agent from before the record: it reads none of these, and answers no owner
      const r = { ...(await (w.S || S).runBrowserServeOp(w.m.bs, action, q)) }; if (w.older) { delete r.owner; delete r.unread; delete r.moving; }
      if (w.late === action) throw Object.assign(new Error('browser-serve timeout'), { code: 'request-timeout', timedOut: true });   // the machine did it, and its answer came after this side stopped waiting (src/agentd/client.js _request)
      return { result: r };
    } };
    const dm = { browserServe: (action, params, o) => DeviceManager.prototype.browserServe.call(self, action, params, o),
      tcpForward: async (port) => {
        if (w.isDown) throw new Error('the link is down');
        const up = net.connect({ host: '127.0.0.1', port }); let ended = false;
        const h = { onData: null, onClose: null, write: (b) => { try { up.write(b); } catch { /* gone */ } }, close: () => { try { up.destroy(); } catch { /* gone */ } } }, over = () => { if (!ended) { ended = true; h.onClose?.(); } };
        await new Promise((resolve, reject) => { up.once('connect', resolve); up.once('error', reject); });
        up.on('data', (b) => { h.onData?.(b); if (/^HTTP\/1\.1 200/.test(b.toString('latin1', 0, 16))) over(); });   // the answer and the machine's close reach the hub together
        up.on('end', over); up.on('close', over); up.on('error', over);
        return h;
      } };
    // `w.list` (row B-0577): that machine is reached by SSH, no agent runs there and its list holds the hub: a connect in nobody's name is refused, a person's lays and starts it; the rule of a press's own opening is the product's
    const listHosts = { openFor: HostManager.prototype.openFor, connectedDevice: () => (w.list && !w.list.stands ? null : dm), hubActs: { verdict: (_h, _p, { consent } = {}) => ({ verdict: consent ? 'allow' : 'deny' }) } };
    const ac = Acc.create({ hosts: { ...listHosts, isLocal: (id) => !id || id === 'local', get: (id) => { if (id === HOST) return { id }; throw new Error('host not found'); }, unreadWords: () => w.unlisted || '', deviceBounded: async (_id, _ms, { by } = {}) => { if (w.list && !w.list.stands) { const theirs = kindOf(by) === 'human'; w.list.asked.push(theirs ? 'theirs' : '-'); if (w.list.holds) await w.list.holds; if (!theirs) throw Object.assign(new Error('the machine\'s Hub automation list holds it'), { code: ASK_REFUSALS[0] }); w.list.stands = true; } if (w.shut && kindOf(by) !== 'human') { w.shut.met = true; await w.shut.p; throw Object.assign(new Error('the machine\'s Hub automation list holds it'), { code: ASK_REFUSALS[0] }); } return dm; } }, env: () => ({ PATH: PATH_ENV, HOME: home }), homeDir: home, install: false, log });
    const kk = Mod.create({ dataDir: dir, homeDir: home, env: () => ({ PATH: PATH_ENV, HOME: home }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { },
      getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log: { log: note, warn: note, error: note }, tickMs: 3600e3, install: false, access: ac, hostKnown: (h) => ac.hostKnown(h), breakSettleMs: 5, now: () => (w.clock == null ? Date.now() : w.clock) });
    kk.list(); open.push(kk);
    const h = { tag, dir, home, k: kk, ac, asks, lines, id: kk.hubMark().id, kind: kk.hubMark().kind, name: tag === 'A' ? 'desk-one' : 'desk-two' };
    h.rec = () => kk._reg().browsers[w.id] || null; h.acts = () => asks.map((x) => x.action).join();
    const said = (p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, code: (e && e.code) || 'threw', message: String((e && e.message) || e), owner: (e && e.owner) || null, closed: !!(e && e.closed) }));
    h.start = (id = w.id) => { desk = h.name; return said(kk.start(id, { why: 'attach' })); };
    h.look = () => said(kk.ownerOnMachine(w.id)); h.press = (shown) => { desk = h.name; return said(kk.useHere(w.id, { shown })); };
    h.take = async () => { const l = await h.look(); return l.ok ? h.press(l.v.shown) : l; };
    /** a connection of this VibeSpace to the browser, held open as a page's is */
    h.wire = async () => { const n0 = w.live.get(w.ns()).held.size; const c = net.connect(h.rec().forward.localPort, '127.0.0.1'); c.on('error', () => { }); c.on('connect', () => c.write('GET /devtools/browser/x HTTP/1.1\r\n')); await until(() => w.live.get(w.ns()).held.size > n0); return c; };
    return h;
  };
  /** A started the profile; B is a copy of A's folder, made `before` the profile ever ran (no record of it there), or after (B's record is A's). */
  const twin = async (tag, { older = false, before = false, ModA = K, ModB = K, AccA = A } = {}) => {
    const w = shared(tag, { older }), a = hub(w, 'A', { Mod: ModA, Acc: AccA });
    w.id = a.k.createProfile({ label: 'Bank', host: HOST }, owner).id;
    let b = before ? hub(w, 'B', { from: a, Mod: ModB }) : null;
    const s = await a.start(), first = a.asks.slice();
    if (!b) b = hub(w, 'B', { from: a, Mod: ModB });
    a.asks.length = 0; b.asks.length = 0; w.trail.length = 0; w.asked = 0;
    return { w, a, b, first, formed: s.ok && w.runs() !== null && a.id !== b.id && a.kind === 'mine' };
  };
  const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), ASRC = fs.readFileSync(path.join(REPO, 'src/server/browser-access.js'), 'utf8'), MB = mutantCopies('rps-two-hubs', REPO);
  const T = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
  /** the row's one act as the page draws it, over the housekeeping's own row of the profile */
  const actOf = async (h, id) => { const tr = TS.create({ dataDir: h.dir, homeDir: h.home, keeper: h.k, log, sweepEveryMs: 3600e3 }); try { const row = (await tr.housekeeping()).profiles.find((x) => x.id === id); return (PM.rowPrimary(row, { w: { t: T }, held: ((h.k.list().browsers || {})[id] || {}).held, passkeys: 0 }) || {}).id || null; } finally { tr.shutdown(); } };
  const redK = (name, from, to) => MB.load('src/server/browser-keeper.js', anchored(KSRC, from, to, name), name);
  const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; }, turns = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  /** B takes the profile while A holds a connection to its browser; A's question is answered once the press is over → true when A's record ended. */
  const lose = async (t) => { const c = await t.a.wire(), g = gate(); t.w.holdA = g.p; const p = await t.b.take(); g.open(); t.w.holdA = null; const ended = await until(() => t.a.rec().state === 'stopped'); c.destroy(); return p.ok && ended; };
  const stopOf = (h, id, why = 'user') => h.k.stop(id, { why }).then((v) => v, (e) => ({ threw: e.code }));
  try {
    // 1 · A KNOWN COPY ASKS FIRST — a profile the copy never ran, whose folder is on the machine already
    const t1 = await twin('copy-first', { before: true }), r1 = await t1.b.start(), f1 = t1.b.k.elsewhereFact(t1.w.id);
    ok(t1.formed && r1.code === 'another_hub' && /nothing was started/.test(r1.message) && /«Use it here»/.test(r1.message) && t1.b.acts() === 'status' && !t1.b.rec() && t1.w.owner() === t1.a.id && t1.w.trail.join() === 'B status',
      'a copy\'s start of a profile whose folder is there already: the machine is asked one question, the start is refused by name, no record is made and nothing runs beside the original\'s browser', { r1, asks: t1.b.acts(), trail: t1.w.trail, rec: t1.b.rec() });
    ok(!!f1 && f1.state === 'another' && f1.name === 'desk-one' && f1.running === true && !JSON.stringify(f1).includes(t1.a.id), '…and its row knows whose it is: the other VibeSpace, by its computer\'s name, with no id', f1);
    const o1 = await twin('older', { older: true, before: true }), q1 = await o1.b.start(), p1 = await o1.b.look();
    ok(o1.formed && o1.w.owner() === 'none' && q1.code === 'copy_unproven' && /updates it by itself when the machine next connects/.test(q1.message) && o1.w.trail.every((x) => x === 'B status') && p1.code === 'owner_unsupported',
      'AN OLDER AGENT keeps no owner, and the copy still opens nothing beside the original: refused before it is asked to start; the press says what the machine waits for', { q1, p1, trail: o1.w.trail });
    const NOFIRST = redK('copy-does-not-ask', "if (p.host && prow.starts && !take && ['copy', 'elsewhere'].includes(keepsFolderOf(profileId, p))) {", 'if (false) {   /* RED: a copy starts at once */');
    const x1 = await twin('older-red', { older: true, before: true, ModB: NOFIRST }), n1 = x1.w.runs(), y1 = await x1.b.start();
    ok(x1.formed && y1.ok === true && x1.w.trail.includes('B start') && x1.w.runs() === n1, 'RED (the copy does not ask): with an older agent its start is handed the browser that runs on the original\'s folder — two VibeSpaces on one folder', { y1, trail: x1.w.trail });
    const own1 = t1.b.k.createProfile({ label: 'The copy\'s own', host: HOST }, owner).id, z1 = await t1.b.start(own1); await t1.b.k.stop(own1, { why: 'user' }); t1.b.asks.length = 0; const z2 = await t1.b.start(own1);
    ok(z1.ok && z2.ok && t1.b.acts() === 'start', 'a profile the copy makes itself starts with no press, and its next start asks nothing first: its record is the copy\'s own', { z1, z2, asks: t1.b.acts() });

    // 1b · A START THAT FAILED IS NO PROOF: the copy tried the profile before the original ever ran it
    const early1 = async (tag, Mod = K) => {
      const w = shared(tag, { older: true }), a = hub(w, 'A'); w.id = a.k.createProfile({ label: 'Bank', host: HOST }, owner).id; const b = hub(w, 'B', { from: a, Mod });
      w.failErr = 'no display'; const failed = await b.start(); w.failErr = null; const first = await a.start(), n = w.runs(); w.trail.length = 0;
      return { formed: failed.code === 'launch_failed' && first.ok && n !== null, again: await b.start(), keeps: b.k.keepsFolderOf(w.id), same: w.runs() === n, trail: w.trail };
    };
    const e1 = await early1('failed-first'), e1r = await early1('failed-first-red', redK('failed-start-proves', 'if (p.host && prow.starts && unprovenCopy(prevRec)) rec.unproven = true;', 'if (false) rec.unproven = true;'));
    ok(e1.formed && e1.again.code === 'copy_unproven' && e1.keeps === 'copy' && e1.same && e1.trail.join() === 'B status', 'a copy whose own start failed before the original ever ran the profile: its record is no proof — it still asks first, opens nothing beside the original, and its Delete is the record only', e1);
    ok(e1r.formed && e1r.again.ok && e1r.keeps === null && e1r.trail.includes('B start') && e1r.same, 'RED (a failed start taken for proof): the copy joins the original\'s browser, and its Delete would remove that folder', e1r);
    // 1b′ · ITS OWN NEW PROFILE, whose first start failed there (no Chrome on that machine): the folder is there, and nobody else's — the copy goes on without a press
    const self1 = async (tag, { Mod = K, Machine = S } = {}) => {
      const w = shared(tag), a = hub(w, 'A'), b = hub(w, 'B', { from: a, Mod }); w.S = Machine; w.id = b.k.createProfile({ label: 'The copy\'s own', host: HOST }, owner).id;
      w.failErr = '✗ No Chrome binary found.'; const first = await b.start(), there = fs.existsSync(w.dir()), second = await b.start(), act = await actOf(b, w.id); w.failErr = null; b.asks.length = 0; const third = await b.start();
      return { formed: b.id !== a.id && first.code === 'browser_missing' && there, second: second.code, act, third: third.ok || third.code, asks: b.acts(), mine: w.owner() === b.id, runs: w.runs() !== null };
    };
    const sf1 = await self1('own-first'), sf1m = await self1('own-first-red-machine', { Machine: MB.load('src/browser-serve.js', anchored(fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), 'if (own.made && bareFolder(dir)) word(); else fs.unlinkSync(ownerFileOf(dir));', 'fs.unlinkSync(ownerFileOf(dir));   /* RED: no word is left */', 'no-word-left'), 'no-word-left') });
    const sf1h = await self1('own-first-red-hub', { Mod: redK('word-not-read', "(st.owner.state === 'mine' || st.owner.made === true)", "st.owner.state === 'mine'") });
    ok(sf1.formed && sf1.second === 'browser_missing' && sf1.act !== 'use-here' && sf1.third === true && sf1.asks === 'status,start' && sf1.mine && sf1.runs, 'a copy\'s own new profile whose first start failed: the second start says the machine\'s same cause, and with Chrome there it starts — no press, no other VibeSpace named', sf1);
    ok([sf1m, sf1h].every((r) => r.formed && r.second === 'copy_unproven' && r.third === 'copy_unproven' && !r.runs), 'RED (two copies: the machine leaves no word; this side does not read it): the copy is locked out of its own profile, told that the folder may be another\'s', { machine: sf1m, hub: sf1h });
    // …BUT NOT ONCE A BROWSER WROTE THERE: between the copy's failed start and its next one the shared profile was used by a road that names nobody (an agent from before the record, put back for a while) and signed in
    const since1 = async (tag, Machine = S) => {
      const w = shared(tag), a = hub(w, 'A'); w.S = Machine; w.id = a.k.createProfile({ label: 'Bank', host: HOST }, owner).id; const b = hub(w, 'B', { from: a });
      w.failErr = '✗ No Chrome binary found.'; const first = await b.start(), word = S.ownerOf(w.dir()).made === b.id; w.failErr = null;
      fs.mkdirSync(path.join(w.dir(), 'Default'), { recursive: true }); fs.writeFileSync(path.join(w.dir(), 'Default', 'Cookies'), 'signed in');
      const next = await b.start(); return { formed: first.code === 'browser_missing' && word, next: next.ok || next.code, runs: w.runs() !== null, mine: w.owner() === b.id, act: next.ok ? null : await actOf(b, w.id) };
    };
    const sw1 = await since1('own-first-used'), sw1r = await since1('own-first-used-red', MB.load('src/browser-serve.js', anchored(fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), '...(bareFolder(dir) ? { made: String(v.made) } : {})', 'made: String(v.made)', 'word-outlives-a-browser'), 'word-outlives-a-browser'));
    ok(sw1.formed && sw1.next === 'copy_unproven' && !sw1.runs && !sw1.mine && sw1.act === 'use-here', 'a copy whose first start failed, on a folder a browser has signed in to since: refused with the press, and nothing opens', sw1);
    ok(sw1r.formed && sw1r.next === true && sw1r.runs && sw1r.mine, 'RED (the word counted whatever stands in the folder): the copy opens the other\'s sign-ins with no press, and the profile is written down as its own', sw1r);
    // …and WHEREVER THAT REFUSAL IS SAID THE ROW OFFERS THE PRESS IT NAMES: with a record of its own (a start that failed) as with none, and while the machine's agent is still an older one
    const named1 = async (tag, Mod = K) => {
      const w = shared(tag, { older: true }), a = hub(w, 'A'); w.id = a.k.createProfile({ label: 'Bank', host: HOST }, owner).id; const b = hub(w, 'B', { from: a, Mod });
      w.failErr = 'no display'; const failed = await b.start(); w.failErr = null; const first = await a.start(), older = await b.start(), actOlder = await actOf(b, w.id), press = await b.take();
      w.older = false; const again = await b.start(), act = await actOf(b, w.id); return { formed: failed.code === 'launch_failed' && first.ok && b.rec().state === 'failed', older: older.code, actOlder, press: press.code, again: again.code, act, taken: (await b.take()).ok, mine: w.owner() === b.id };
    };
    const na1 = await named1('press-named'), na1r = await named1('press-named-red', redK('no-press-beside-a-record', 'const w = (rec && rec.elsewhere) || copyRefused.get(profileId);', 'const w = rec ? rec.elsewhere : copyRefused.get(profileId);'));
    ok(na1.formed && na1.older === 'copy_unproven' && na1.actOlder === 'use-here' && na1.press === 'owner_unsupported' && na1.again === 'copy_unproven' && na1.act === 'use-here' && na1.taken && na1.mine, 'a copy with a failed start of its own on record is refused with the press named: its row offers that press — an older agent\'s answer to it says what the machine waits for, and after the agent\'s update it takes the profile', na1);
    ok(na1r.formed && na1r.again === 'copy_unproven' && na1r.act !== 'use-here', 'RED (the refusal looked at only where there is no record): the person is sent to a button the row does not draw', na1r);
    // 1c · DELETED WHILE ITS MACHINE WAS ASKED
    const gone1 = async (tag, Mod = K) => {
      const w = shared(tag), a = hub(w, 'A'), g = gate(); w.id = a.k.createProfile({ label: 'Bank', host: HOST }, owner).id; const b = hub(w, 'B', { from: a, Mod }); w.holds.push({ tag: 'B', at: 0, p: g.p });
      const s = b.start(), reached = await until(() => b.asks.length === 1); b.k.removeProfile(w.id); g.open(); return { reached, r: await s, trail: w.trail, rec: b.rec() };
    };
    const g1 = await gone1('deleted-meanwhile'), g1r = await gone1('deleted-meanwhile-red', redK('deleted-and-started', 'if (!profile(profileId)) throw namedError(\'not-found\', `no profile ${profileId}`);   // deleted while its machine was asked', '/* RED */   // deleted while its machine was asked'));
    ok(g1.reached && g1.r.code === 'not-found' && g1.trail.join() === 'B status' && !g1.rec, 'a profile deleted while its machine was asked: nothing is started for a row that is gone', g1);
    ok(g1r.reached && g1r.trail.includes('launch'), 'RED (the row not looked at again): a browser runs for a profile nobody has', g1r);
    ok(require('../src/browser-clone.js').CLONE_RUNTIME_NAMES.includes(S.OWNER_FILE), 'a profile\'s copy never carries whose the first one is: the owner\'s record is among the files left out');

    // 2 · WHAT AN ASK CARRIES
    const s2 = t1.first.find((x) => x.action === 'start').params;
    t1.a.rec().starttime = 777; t1.a.asks.length = 0; await t1.a.k._machineCall(HOST, 'cdp-url', { profileId: t1.w.id }).catch(() => null); const c2 = t1.a.asks[0].params;
    const stamp2 = t1.a.rec().hub; t1.a.rec().hub = t1.b.id; await t1.a.k._machineCall(HOST, 'cdp-url', { profileId: t1.w.id }).catch(() => null); const n2 = t1.a.asks[1].params; t1.a.rec().hub = stamp2;
    // 2b · a machine that says no start of a process (no /proc: a Mac), and a browser from before the owner's record
    const mac2 = async (tag, Mod = K) => { const t = await twin(tag, { older: true, ModA: Mod }); t.w.older = false; return { formed: t.formed && t.a.rec().starttime === null && t.w.owner() === 'none', r: await stopOf(t.a, t.w.id), runs: t.w.runs() !== null }; };
    const mc2 = await mac2('no-starts'), mc2r = await mac2('no-starts-red', redK('number-with-no-start', 'Number.isInteger(rec.pid) ? { pid: rec.pid, starttime: rec.starttime == null ? null : rec.starttime }', 'Number.isInteger(rec.pid) && rec.starttime != null ? { pid: rec.pid, starttime: rec.starttime }'));
    ok(mc2.formed && mc2.r.state === 'stopped' && !mc2.r.elsewhere && !mc2.runs, 'a machine that says no start of a process (a Mac): this VibeSpace still names its own browser by the number, and its Stop closes it', mc2);
    ok(mc2r.formed && mc2r.r.elsewhere && mc2r.r.elsewhere.state === 'unknown' && mc2r.runs, 'RED (named only with a start): its own browser is nobody\'s, and the Stop is refused', mc2r);
    const d2 = hub(t1.w, 'D', { doubt: true }), kind2 = d2.k.hubMark().kind; await d2.k._machineCall(HOST, 'status', { profileId: t1.w.id }).catch(() => null);
    ok(s2.hub === t1.a.id && s2.hubName === 'desk-one' && !('take' in s2) && !('daemon' in s2) && c2.hub === t1.a.id && !('hubName' in c2) && c2.daemon.pid === t1.a.rec().pid && c2.daemon.starttime === 777 && !('daemon' in n2),
      'every ask names this VibeSpace; a start says its computer\'s name; the daemon is named from this VibeSpace\'s own record only — never from one another VibeSpace stamped', { s2, c2, n2 });
    ok((kind2 === 'away' || kind2 === 'doubt') && d2.asks.length === 1 && !('hub' in d2.asks[0].params), 'an id that is not its own alone yet (moved, or a copy: not answered) names nobody', { kind: kind2, asks: d2.asks });

    // 2c · AN ID THAT COULD NOT BE SAVED names nobody, and the refusal says THAT, never «update this VibeSpace» (the machine's words are for one too old to name itself)
    const unsaved2 = async (tag, Mod = K, state = null) => {
      const t = await twin(tag), dir = path.join(ROOT, `hub-${tag}-unsaved`, 'data'); land(); fs.cpSync(t.a.dir, dir, { recursive: true }); fs.rmSync(path.join(dir, 'browser-env', HMK.ID_FILE));
      const reg = path.join(dir, K.STORE_FILE), doc = JSON.parse(fs.readFileSync(reg, 'utf8')); delete doc.browsers[t.w.id].hub; if (state) doc.browsers[t.w.id].state = state; fs.writeFileSync(reg, JSON.stringify(doc));   // a browser from before the ids: nobody's stamp
      const write = HMK.writeIdFile; HMK.writeIdFile = () => { throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); };
      try { const u = hub(t.w, 'U', { data: dir, Mod }), r = await u.k.stop(t.w.id, { why: 'user' }).then((v) => ({ ok: true, v }), (e) => ({ code: e.code, message: e.message, host: e.host, hubState: e.hubState })); return { formed: t.formed && u.kind === 'mine' && (state !== null || u.acts() === 'stop') && u.asks.every((x) => !('hub' in x.params)), asks: u.acts(), r, state: u.rec().state, runs: t.w.runs() !== null }; } finally { HMK.writeIdFile = write; }
    };
    const un2 = await unsaved2('unsaved'), un2s = await unsaved2('unsaved-not-live', K, 'stopped'), un2r = await unsaved2('unsaved-red', redK('machine-words', "if (e && e.code === 'hub_unnamed' && !hubOwnAlone()) {", 'if (false) {'));
    ok(un2.formed && un2.r.code === 'hub_unnamed' && /^dev-shared: "Bank" was not stopped: its machine keeps which VibeSpace it belongs to/.test(un2.r.message) && /own mark is written in its data folder — it could not be written/.test(un2.r.message) && /restart VibeSpace to try now/.test(un2.r.message) && !/update this VibeSpace/.test(un2.r.message) && un2.state === 'ready' && un2.runs, 'a VibeSpace whose id could not be saved: its Stop is refused with that cause and what helps, the browser and the record stand', un2);
    ok([un2, un2s].every((x) => x.r.host === HOST && x.r.hubState === 'unwritten' && /could not read or write its own mark/.test(BMW.machineRefusalWords(x.r, {}, T))), '…and it goes back with the machine and with which state stands, so the page has its own words for it (主开发 r15909 (b))', { un2: un2.r, un2s: un2s.r });
    ok(un2r.formed && /update this VibeSpace/.test(un2r.r.message), 'RED (the machine\'s words handed on): the person is sent to an update that changes nothing', un2r);
    // …and under a record that is NOT live the same Stop says the same: asked whose the profile is by nobody, the machine names nobody, and «not told to close» was silence
    const un2sr = await unsaved2('unsaved-not-live-red', redK('nobody-asks-whose', "if (!hubOwnAlone()) no = namedError('hub_unnamed',", "if (false) no = namedError('hub_unnamed',"), 'stopped');
    ok(un2s.formed && un2s.asks === '' && un2s.r.code === 'hub_unnamed' && /^dev-shared: "Bank" was not stopped: /.test(un2s.r.message) && /restart VibeSpace to try now/.test(un2s.r.message) && un2s.runs, 'its Stop under a record that is not live is refused with the same cause, and the machine is asked nothing', un2s);
    ok(un2sr.formed && un2sr.asks === 'status' && un2sr.r.ok === true && un2sr.runs, 'RED (the machine asked by nobody): the Stop reads as done, the browser runs on, and nobody is told', un2sr);

    // 2d · WHOSE PRESS IT IS (row B-1bcc): what a person presses in the Browser panel is asked of the machine in their name; an agent's first command
    // names nobody: it goes out as an act of this VibeSpace (the access layer's own name, «-» below), which that machine's list judges
    const ACT = 'human:owner', NOBODY = 'system:browser-access', namedAsks = (h) => h.asks.filter((x) => ['start', 'remove'].includes(x.action)).map((x) => `${x.action} ${x.by === NOBODY ? '-' : x.by || 'with no name at all'}`).join();
    const press2 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), k = t.a.k, id = t.w.id, out = {}, front = {};   // front (row B-0577): what goes before that act and beside it, each with who asks: on a machine reached by SSH the first of them opens the way there
      const did = async (name, f, ready = () => stopOf(t.a, id)) => { await ready(); t.a.asks.length = 0; const r = await f().then(() => 'done', (e) => (e && e.code) || 'threw'); out[name] = `${r} · ${namedAsks(t.a)}`; const last = t.a.asks.findLastIndex((x) => ['start', 'remove', 'stop'].includes(x.action)); front[name] = t.a.asks.slice(0, last + 1).map((x) => `${x.action} ${x.by === ACT ? 'theirs' : '-'}`); };
      await did('agent', () => k.start(id, { why: 'attach' }));
      await did('restart', () => k.restartProfile(id, { act: ACT }), async () => { });
      await did('browse', () => k.browse(id, { act: ACT }));
      let seen = null; await did('useHere', () => k.useHere(id, { shown: seen, act: ACT }), async () => { const lost = await lose(t), l = await t.a.look(); seen = lost && l.ok ? l.v.shown : null; });
      await did('stop', () => k.stop(id, { why: 'user', act: ACT }), async () => { }); await did('quit', () => k.start(id, { why: 'started by the user', act: ACT }).then(() => k.releaseAll(id, { act: ACT })), async () => { });
      await did('remove', async () => { const m = await (await k.removeProfile(id, { machine: k.profile(id), act: ACT }).landing).value.onMachine; if (!m.removed) throw new Error('left there'); });
      return { formed: t.formed && !!seen, out, front };
    };
    const pr2 = await press2('whose-press'), pr2r = await press2('whose-press-red', redK('press-names-nobody', '...(act ? [{ by: act }] : [])', '...[]'));
    ok(pr2.formed && pr2.out.agent === 'done · start -' && ['restart', 'browse', 'useHere'].every((n) => pr2.out[n] === `done · start ${ACT}`) && pr2.out.remove === `done · remove ${ACT}`, 'Restart, Browse, «Use it here» and Delete are asked of the machine in the name of the person who pressed; a start nobody pressed names nobody', pr2);
    const inName = (p) => ['restart', 'browse', 'useHere', 'stop', 'quit', 'remove'].every((n) => p.front[n].length > 0 && p.front[n].every((x) => x.endsWith(' theirs'))), pr2q = await press2('read-before-red', redK('read-before-names-nobody', '{ profileId }, { person: true, act })', '{ profileId }, { person: true })'));
    ok(inName(pr2) && pr2.front.useHere[0] === 'status theirs' && pr2.front.stop.includes('stop theirs'), '…and so is everything that is read before it, a Stop and a Quit too', pr2.front);
    ok(pr2q.formed && !inName(pr2q) && pr2q.front.useHere[0] === 'status -', 'RED (the look before the press names nobody): the first question of «Use it here» is an act of this VibeSpace', pr2q.front);
    ok(pr2r.formed && ['agent', 'restart', 'browse', 'useHere', 'remove'].every((n) => pr2r.out[n].endsWith(' -')), 'RED (the name not handed on): every one of those presses is an act of this VibeSpace', pr2r);
    // …a profile attached to a conversation, resumed there, and «Change build…» under one that runs
    const press3 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), k = t.a.k, id = t.w.id, CONV = 'bk-0000b1cc', out = {};
      const did = async (name, f, ready) => { await ready(); t.a.asks.length = 0; const r = await f().then(() => 'done', (e) => (e && e.code) || 'threw'); out[name] = `${[...new Set(namedAsks(t.a).split(','))].join()} · ${r}`; };
      await did('attach', () => k.attach({ profileId: id, browserKey: CONV, by: 'user', act: ACT }), () => stopOf(t.a, id));
      await did('resume', () => k.resumeAttachment({ profileId: id, browserKey: CONV, act: ACT }), () => stopOf(t.a, id));
      await did('build', () => k.setBrowserChoice({ profileId: id, choice: { kind: 'path', path: '/made/up/chrome' }, confirmed: true, act: ACT }), async () => { });
      return { formed: t.formed, out };
    };
    const pr3 = await press3('whose-press-more'), pr3r = await press3('whose-press-more-red', redK('press-names-nobody-more', '...(act ? [{ by: act }] : [])', '...[]'));
    ok(pr3.formed && ['attach', 'resume', 'build'].every((n) => pr3.out[n].startsWith(`start ${ACT} · `)), 'a profile attached to a conversation by its person, its Resume there, and «Change build…» while it runs start the browser in that person\'s name', pr3);
    ok(pr3r.formed && Object.values(pr3r.out).every((x) => x.startsWith('start - · ')), 'RED (the name not handed on): each of the three is an act of this VibeSpace', pr3r);
    // …AND A PRESS BESIDE A START THAT THE MACHINE'S LIST REFUSED is not given that start's answer: it asks once more, in the person's name
    const beside2 = async (tag, Mod = K, act = ACT) => {
      const t = await twin(tag, { ModA: Mod }), g = gate(); await stopOf(t.a, t.w.id); t.a.asks.length = 0; t.w.listAsks = true; t.w.holds.push({ tag: 'A', at: 0, p: g.p });
      const s = t.a.start(), one = await until(() => t.a.asks.length === 1), p = t.a.k.browse(t.w.id, { act }).then((v) => v.ok, (e) => (e && e.code) || 'threw'); await turns(); g.open();
      return { formed: t.formed && one, start: (await s).ok, press: await p, asks: namedAsks(t.a), runs: t.w.runs() !== null };
    };
    const bs2 = await beside2('press-beside-the-list'), bs2n = await beside2('nobody-beside-the-list', K, null), bs2r = await beside2('press-beside-the-list-red', redK('press-takes-the-refusal', 'catch (e) { if (!e || !e.unasked) throw e; }', 'catch (e) { throw e; }'));
    ok(bs2.formed && bs2.start === false && bs2.press === true && bs2.asks === `start -,start ${ACT}` && bs2.runs, 'a press beside a start the machine\'s list refused: that start stays refused, and the press asks in the person\'s own name and opens the browser', bs2);
    ok(bs2n.formed && bs2n.press !== true && bs2n.asks === 'start -' && !bs2n.runs, '…while a second start that nobody pressed shares the refusal and asks nothing more', bs2n);
    ok(bs2r.formed && bs2r.press !== true && bs2r.asks === 'start -' && !bs2r.runs, 'RED (the press handed that start\'s refusal): a person\'s press is refused as an act of this VibeSpace', bs2r);

    // …AND A PRESS ON A BROWSER THAT IS ON RECORD AS RUNNING (row B-0577), whose machine has no agent any more and whose list holds the hub: «Browse yourself» joins that record, and the way behind it is
    // opened first, in the person's name; the connections through it carry none. `through` = does one get there
    const gets = (port) => new Promise((r) => { const c = net.connect(port, '127.0.0.1', () => c.write('GET /json/version HTTP/1.1\r\nHost: x\r\n\r\n')); let got = ''; c.on('error', () => { }); c.on('data', (b) => { got += b; }); c.on('close', () => r(/200 OK/.test(got))); setTimeout(() => c.destroy(), 5000).unref(); });
    const joins2 = async (tag, { Mod = K, act = ACT } = {}) => {
      const t = await twin(tag, { ModA: Mod }), ran = t.w.runs(), port = t.a.rec().forward.localPort; t.w.list = { stands: false, asked: [] };
      const press = await t.a.k.browse(t.w.id, { act }).then((v) => v.how, (e) => (e && e.code) || 'threw'), asked = t.w.list.asked.slice(), through = await gets(port);
      return { formed: t.formed && ran !== null, press, asked: asked[0] || null, through, same: t.w.runs() === ran && t.a.rec().state === 'ready' };
    };
    const jn2 = await joins2('browse-joins'), jn2n = await joins2('nobody-joins', { act: null }), jn2r = await joins2('browse-joins-red', { Mod: redK('a-joined-press-opens-nothing', 'await acc().openFor?.(cur.hostId, act);', '') });
    ok(jn2.formed && jn2.press === 'join' && jn2.asked === 'theirs' && jn2.through && jn2.same, '«Browse yourself» on a browser on record, whose machine\'s list holds the hub and whose agent is gone: the way there is opened in the person\'s name, and what goes through it arrives', jn2);
    ok(jn2n.formed && jn2n.asked !== 'theirs' && !jn2n.through, '…with nobody pressing nothing is opened there', jn2n);
    ok(jn2r.formed && jn2r.asked !== 'theirs' && !jn2r.through, 'RED (a joined record handed back as it is): nobody is named, the list refuses, and nothing gets through at any press', jn2r);
    // …the same at the forward itself: one that stands, and one the hub was just opening, which the list refused
    const way2 = async (tag, Acc = A) => {
      const t = await twin(tag, { AccA: Acc }), rp = t.a.rec().forward.remotePort, g = gate(); t.w.list = { stands: false, asked: [] }; const kept = await t.a.ac.forwardCdp(HOST, rp, { by: ACT }), one = t.w.list.asked.join(), on = await gets(kept.localPort);
      t.a.ac.closeForward(`${HOST}:${rp}`, { force: true }); t.w.list = { stands: false, asked: [], holds: g.p }; const hub1 = t.a.ac.forwardCdp(HOST, rp).then(() => 'opened', (e) => (e.unasked ? 'refused' : e.code)); await turns(); const press = t.a.ac.forwardCdp(HOST, rp, { by: ACT }).then((f) => f.localPort, (e) => e.code); await turns(); g.open();
      const [h1, p1] = [await hub1, await press]; return { formed: t.formed, one, on, hub: h1, press: Number.isInteger(p1) && await gets(p1), asked: t.w.list.asked.join() };
    };
    const wy2 = await way2('a-kept-way'), wy2r = await way2('a-kept-way-red', MB.load('src/server/browser-access.js', anchored(ASRC, '    if (by && forwards.has(key)) await openFor(hostId, by);', '   ', 'a kept way handed back'), 'a-kept-way'));
    ok(wy2.formed && wy2.one === 'theirs' && wy2.on && wy2.hub === 'refused' && wy2.press === true && wy2.asked === '-,theirs', 'a forward that stands is opened behind it for a press, in that person\'s name; a press beside one of the hub\'s own that the list refused opens it anew in its own', wy2);
    ok(wy2r.formed && !/theirs/.test(wy2r.one) && !wy2r.on, 'RED (a kept forward handed back as it is): nobody\'s connections, and none arrives', wy2r);

    // 3 · THE PRESS on a copy's held row: what the person was shown, then the close, then the start
    const t3 = await twin('press'), s3 = await t3.b.start(), h3 = JSON.stringify(t3.b.rec()), v3 = t3.b.k.list().browsers[t3.w.id];
    ok(t3.formed && s3.code === 'browser_held' && /«Use it here»/.test(s3.message) && t3.b.asks.length === 0 && v3.held.remote === true && v3.held.take === true, 'a copy\'s record of a browser the original started: a start is refused with nothing asked, and the words name the press', { s3, held: v3.held });
    const l3 = await t3.b.look(), w3 = await t3.b.press('0'.repeat(32));
    ok(l3.ok && l3.v.state === 'another' && l3.v.name === 'desk-one' && l3.v.running === true && l3.v.exists === true && l3.v.machine === HOST && /^[0-9a-f]{32}$/.test(l3.v.shown) && !JSON.stringify(l3.v).includes(t3.a.id) && !JSON.stringify(l3.v).includes(String(t3.a.rec().pid)),
      'what the person is shown comes from the machine\'s answer of now: whose, its computer, a browser runs — no id and no process number', l3);
    ok(w3.code === 'owner_changed' && w3.owner.shown === l3.v.shown && t3.b.acts() === 'status,status' && t3.w.runs() !== null && t3.w.owner() === t3.a.id && JSON.stringify(t3.b.rec()) === h3, 'a press that carries something else than what stands now does nothing: the facts of now come back, the record is as it was', { w3, asks: t3.b.acts() });
    const n3 = t3.w.runs(), line3 = await t3.a.wire(); t3.w.trail.length = 0; let go; t3.w.holdA = new Promise((r) => { go = r; });   // A's question is answered once the press is over
    const u3 = await t3.b.press(l3.v.shown); go(); t3.w.holdA = null;
    ok(u3.ok && u3.v.was === 'another' && u3.v.browser.state === 'ready' && t3.w.trail.filter((x) => !/^A /.test(x)).join() === 'B status,B start,close,launch' && t3.w.runs() !== n3 && t3.w.owner() === t3.b.id && t3.b.rec().hub === t3.b.id && !t3.b.rec().held,
      'the press with what was shown: the running browser is closed FIRST, then one is started for this VibeSpace; the folder names it, and the record is its own', { u3, trail: t3.w.trail });

    // 3a · A MACHINE THAT HAS NO BROWSER TOOL: the look says what is missing with the one command, never «ask again in a moment»
    const bare3 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModB: Mod }); t.w.end(t.w.ns()); t.w.unread = true; t.w.m.bs.facts = { ...t.w.m.bs.facts, binPath: () => null, probeVersion: async () => null }; R.setup({ keeper: t.b.k, activeSessions: new Map(), browserEnv: () => null });
      const res = await fetch(`${API}/api/browser/profiles/${t.w.id}/owner`), j = await res.json(), words = M.machineStepWords(j.step, { t: T });
      return { formed: t.formed && t.b.acts() === 'status', status: res.status, code: j.code, said: j.error, command: j.step ? j.step.command : null, page: PM.useHereRefusal(j, { machine: HOST, step: words, common: BMW.machineRefusalWords(j, { machine: HOST }, T) }, T) };
    };
    const ba3 = await bare3('no-tool-there'), ba3r = await bare3('no-tool-there-red', redK('no-tool-is-unread', 'if (st.unread && st.step) throw', 'if (false) throw'));
    ok(ba3.formed && ba3.status === 409 && ba3.code === 'browser_cli_missing' && ba3.said === `${HOST}: ${S.NO_TOOL}` && /npm install/.test(ba3.command) && ba3.page.includes(HOST) && ba3.page.endsWith(ba3.command), '«Use it here» on a machine without the browser tool: the words its start has, and the one command on the page', ba3);
    ok(ba3r.formed && ba3r.code === 'browser_unread' && /press again in a moment/.test(ba3r.page), 'RED (the missing tool read as an ask not answered): «press again in a moment», for ever', ba3r);

    // 3b · A DRIVER'S PROCESS WITH NO CHROME is no browser: what the person reads, and what the press sends, name none
    const alone3 = async (tag, Mod = K) => { const t = await twin(tag, { ModB: Mod }); t.w.alone = true; const l = await t.b.look(); return { formed: t.formed && l.ok, running: l.ok && l.v.running, r: await t.b.press(l.v.shown), mine: t.w.owner() === t.b.id }; };
    const al3 = await alone3('driver-alone'), al3r = await alone3('driver-alone-red', redK('driver-is-a-browser', 'const runsThere = (st) => !!st.active && !(st.daemon && st.daemon.chrome === false);', 'const runsThere = (st) => !!st.active;'));
    ok(al3.formed && al3.running === false && al3.r.ok && al3.mine, 'a driver\'s process that stands with no Chrome: the person reads that nothing runs, and the press goes through at once', al3);
    ok(al3r.formed && al3r.running === true && al3r.r.code === 'owner_changed' && !al3r.mine, 'RED (its process read as a browser): the press is told that something changed', al3r);

    // 3c · A PRESS WHILE THIS SIDE'S RECORD STILL READS LIVE (it held no connection, so nothing told it that the profile was taken): the stale record ends first, never joined
    const stale3 = async (tag, Mod = K) => { const t = await twin(tag, { ModA: Mod }), b = await t.b.take(), port = (t.a.rec().forward || {}).localPort, live = t.a.rec().state; t.w.trail.length = 0; const p = await t.a.take(), r = t.a.rec(); return { formed: t.formed && b.ok && live === 'ready' && port > 0, ok: p.ok, was: p.ok && p.v.was, mine: t.w.owner() === t.a.id, moved: !!r.forward && r.remoteCdpUrl.endsWith(`/b${t.w.runs()}`), trail: t.w.trail.join() }; };
    const st3 = await stale3('stale-live'), st3r = await stale3('stale-live-red', redK('stale-joined', 'if (cur && !cur.held && B.isLiveBrowser(cur) && !starting.has(profileId)) remoteGone(', 'if (false) remoteGone('));
    ok(st3.formed && st3.ok && st3.was === 'another' && st3.mine && st3.moved && st3.trail === 'A status,A status,A start,close,launch', 'the press from a side whose record still reads «runs»: the other\'s browser is closed, one starts here, and the record is the new one\'s', st3);
    ok(st3r.formed && st3r.ok && !st3r.mine && !st3r.trail.includes('start'), 'RED (the record that reads live is joined): the person is told «used here now» while the other VibeSpace has it', st3r);

    // 4 · THE SIDE THAT LOST IT asks once, says so, and starts nothing over it
    const e4 = await until(() => t3.a.rec().state === 'stopped'); line3.destroy();
    ok(e4 && t3.a.acts() === 'status' && t3.a.rec().stoppedBy === 'elsewhere' && t3.a.rec().elsewhere.state === 'another' && t3.a.rec().elsewhere.name === 'desk-two' && /another VibeSpace uses this browser profile/.test(t3.a.rec().lastError) && !t3.a.ac.forwards().length,
      'the side that lost the profile: its connection broke, the machine is asked ONCE, its record ends and names the computer that uses it now', { rec: t3.a.rec(), asks: t3.a.acts() });
    const b4 = t3.w.runs(), g4 = await t3.a.start();
    ok(g4.code === 'another_hub' && t3.w.runs() === b4 && t3.a.rec().elsewhere.state === 'another', '…its next start is refused by name, and the other VibeSpace\'s browser runs on', { g4 });
    const DEAF = redK('deaf', "    if (!remoteRuns(rec)) return;\n    const ask = { again: false, timer: null };", '    return;   /* RED: a broken connection is nobody\'s business */\n    const ask = { again: false, timer: null };');
    const x4 = await twin('deaf', { ModA: DEAF }); let cut4 = false; (await x4.a.wire()).on('close', () => { cut4 = true; }); const y4 = await x4.b.take(), over4 = await until(() => cut4); await turns();
    ok(x4.formed && y4.ok && over4 && x4.a.rec().state === 'ready' && x4.a.asks.length === 0 && x4.a.k._breakLooks() === 0, 'RED (the broken connection not heard): the side that lost it still says its browser runs', { state: x4.a.rec().state });
    // 4a · THE PERSON'S OWN WINDOW ON IT ends with the browser that was taken there
    const mine4 = async (tag, Mod = K) => { const t = await twin(tag, { ModA: Mod }), b = await t.a.k.browse(t.w.id).then((v) => v.ok, (e) => e.code), had = !!t.a.k.humanOf(t.w.id), lost = await lose(t); return { formed: t.formed && b === true && had && lost, browse: b, still: !!t.a.k.humanOf(t.w.id), state: t.a.rec().state, runs: t.w.runs() !== null }; };
    const mi4 = await mine4('own-window'), mi4r = await mine4('own-window-red', redK('window-left', "if (humans.has(id)) endHuman(id, 'stopped', { closeTab: false })", "if (false) endHuman(id, 'stopped', { closeTab: false })"));
    ok(mi4.formed && !mi4.still && mi4.state === 'stopped' && mi4.runs, 'the person browses the profile here while it is taken there: their window ends with this side\'s record, and the other VibeSpace\'s browser runs on', mi4);
    ok(mi4r.formed && mi4r.still && mi4r.state === 'stopped', 'RED (the window left): the row still says that the person browses a browser this side no longer has', mi4r);
    // 4a′ · 主开发 r15357: BROWSE pressed while the profile's stop is on its way: the browser it then opens is the person's own (kept for them the longer time)
    const mine5 = async (tag, Mod = K) => { const t = await twin(tag, { ModA: Mod }), g = gate(); t.w.holdA = g.p; const stop = t.a.k.stop(t.w.id, { why: 'user' }); await until(() => t.a.asks.length > 0); const b = t.a.k.browse(t.w.id).then((v) => v.ok, (e) => e.code); await turns(); g.open(); t.w.holdA = null; await stop; const ok5 = await b, h = t.a.k.humanOf(t.w.id); return { formed: t.formed && ok5 === true && !!h, asks: t.a.acts(), launched: !!h && h.launched }; };
    const mi5 = await mine5('browse-beside-a-stop'), mi5r = await mine5('browse-beside-a-stop-red', redK('browse-judged-before', '      while (stopsNow.has(id)) await stopsNow.get(id);', ''));
    ok(mi5.formed && mi5.asks.startsWith('stop,start') && mi5.launched, 'Browse pressed while the stop of the profile is on its way: the browser it opens is known as the one the person launched', mi5);
    ok(mi5r.formed && !mi5r.launched, 'RED (who launched it read before that stop ended): the person\'s own browser counts as one they joined, and is kept the shorter time', mi5r);
    // 4b · A LOOK THAT COMES BEFORE THE TAKER IS WRITTEN (the press has closed the browser and still waits for the lock) is not the end of it
    const soon4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), c = await t.a.wire(), shut = gate(), say = gate(); t.w.holdClose = shut.p; t.w.holds.push({ tag: 'A', at: 1, p: say.p });   // its second question is answered once the press is over
      const l = await t.b.look(), p = t.b.press(l.v.shown), reached = await until(() => t.a.asks.length > 1 || t.a.rec().state === 'stopped'), mid = { state: t.a.rec().state, mine: t.w.owner() === t.a.id };
      shut.open(); t.w.holdClose = null; const r = await p; say.open(); await until(() => t.a.rec().state === 'stopped'); c.destroy();
      return { formed: t.formed && reached && r.ok && mid.mine, mid, rec: { state: t.a.rec().state, stoppedBy: t.a.rec().stoppedBy, elsewhere: t.a.rec().elsewhere || null }, asks: t.a.acts() };
    };
    const so4 = await soon4('soon'), so4r = await soon4('soon-red', redK('close-is-the-end', "if (st.moving) return 'moving';", ''));
    ok(so4.formed && so4.mid.state === 'ready' && so4.asks === 'status,status' && so4.rec.stoppedBy === 'elsewhere' && so4.rec.elsewhere.name === 'desk-two', 'the side that lost it asks while the press is still closing: the machine says one is on its way, and the next question finds whose it is', so4);
    ok(so4r.formed && so4r.rec.stoppedBy === 'ended-there' && !so4r.rec.elsewhere, 'RED (the press on its way not said): «its browser there ended», and nobody is told who uses the profile', so4r);
    const long4 = async (tag, Mod = K) => { const t = await twin(tag, { ModA: Mod }); await t.a.wire(); t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); t.w.end(t.w.ns()); const over = await until(() => t.a.asks.length > 6 || (t.a.asks.length > 3 && t.a.k._breakLooks() === 0)); t.a.k.shutdown(); return { formed: t.formed && over, asks: t.a.asks.length, state: t.a.rec().state }; };
    const lo4 = await long4('press-hangs'), lo4r = await long4('press-hangs-red', redK('moving-without-end', 'if (moving < MOVING_ASKS)', 'if (true)'));
    ok(lo4.formed && lo4.asks === 4 && lo4.state === 'ready', 'a press that never ends: four questions, then none, and the record stands', lo4);
    ok(lo4r.formed && lo4r.asks > 6, 'RED (no end to it): the machine is asked again and again', lo4r);
    // 4c · AN AGENT PUT BACK to one from before the record can no longer say whose the profile is: this VibeSpace remembers that it was another's
    const BEFORE = MB.load('src/browser-serve.js', anchored(fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), "if (o.state === 'none' || (o.state === 'named' && hub && o.hub === hub)) return null;", 'return null;', 'before-the-record'), 'before-the-record');   // that agent reads no owner: it refuses nobody
    const back4 = async (tag, Mod = K) => { const t = await twin(tag, { ModA: Mod }), lost = await lose(t); t.w.older = true; t.w.S = BEFORE; t.a.asks.length = 0; t.w.trail.length = 0; const n = t.w.runs(), r = await t.a.start(); return { formed: t.formed && lost && n !== null, r, asks: t.a.acts(), same: t.w.runs() === n, trail: t.w.trail, keeps: t.a.k.keepsFolderOf(t.w.id) }; };
    const ba4 = await back4('agent-back'), ba4r = await back4('agent-back-red', redK('elsewhere-not-asked', "['copy', 'elsewhere'].includes(keepsFolderOf(profileId, p))", "['copy'].includes(keepsFolderOf(profileId, p))"));
    ok(ba4.formed && ba4.r.code === 'another_hub' && /does not keep whose a profile is now/.test(ba4.r.message) && ba4.asks === 'status' && ba4.same && ba4.keeps === 'elsewhere', 'the machine\'s agent was put back to an older one: a profile that was another VibeSpace\'s is not started here, whoever made it', ba4);
    ok(ba4r.formed && ba4r.r.ok && ba4r.trail.includes('A start') && ba4r.same, 'RED (only a copy asks first): the older agent hands over the other VibeSpace\'s browser — two on one folder', ba4r);
    // 4d · A PRESS BESIDE A START ON ITS WAY is not dropped for it
    const beside4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), lost = await lose(t), l = await t.a.look(), g = gate(); t.a.asks.length = 0; t.w.holds.push({ tag: 'A', at: 0, p: g.p });
      const s = t.a.start(), one4 = await until(() => t.a.asks.length === 1), p = t.a.press(l.v.shown), two4 = await until(() => t.a.asks.length === 2); await turns(); g.open();
      return { formed: t.formed && lost && one4 && two4, s: await s, p: await p, mine: t.w.owner() === t.a.id };
    };
    const be4 = await beside4('press-beside'), be4r = await beside4('press-beside-red', redK('press-dropped', "if (how === 'wait' && take) {", 'if (false) {'));
    ok(be4.formed && be4.s.code === 'another_hub' && be4.p.ok && be4.mine, 'a press while an agent\'s start of the same profile is on its way: that start is refused as it would have been, and the press takes the profile', be4);
    ok(be4r.formed && be4r.p.code === 'another_hub' && !be4r.mine, 'RED (the press handed that start\'s answer): the person is told to press what was just pressed', be4r);
    // 4e · A REFUSAL BY NAME IS NOT «COULD NOT BE ASKED»: another's act is on its way there — the browser runs on, and so does the record; a Delete that cannot stop it takes it from nobody
    const busy4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }); t.a.k._reg().leases.push({ profileId: t.w.id, browserKey: 'bk-0b456e01', sessionId: null, at: 1 }); t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]);
      const del = await t.a.k.releaseAll(t.w.id).then(() => 'passed', (e) => e.code), leases = t.a.k._reg().leases.filter((l) => l.profileId === t.w.id).length, idle = await stopOf(t.a, t.w.id, 'idle'); return { formed: t.formed, del, leases, idle: idle.threw || idle.state, state: t.a.rec().state, runs: t.w.runs() !== null };
    };
    const bu4 = await busy4('busy'), bu4d = await busy4('busy-red-delete', redK('leases-first', 'if (p.host && B.isLiveBrowser(reg.browsers[profileId])) { await stop(', 'if (false) { await stop(')), bu4i = await busy4('busy-red-idle', redK('refusal-is-no-answer', "else if (!facts && e && STOP_REFUSED.includes(e.code)) throw", 'else if (false) throw'));
    ok(bu4.formed && bu4.del === 'profile_busy' && bu4.leases === 1 && bu4.idle === 'profile_busy' && bu4.state === 'ready' && bu4.runs, 'another VibeSpace\'s press is on its way there: a Delete is refused before any conversation loses the browser, and the idle stop leaves the record as it is', bu4);
    ok(bu4d.formed && bu4d.del === 'profile_busy' && bu4d.leases === 0, 'RED (the conversations first): the Delete is refused and they have lost the browser', bu4d);
    ok(bu4i.formed && bu4i.state === 'stopped' && bu4i.runs, 'RED (the refusal read as «could not be asked»): the record says stopped while the browser runs', bu4i);
    // 4e′ · …AND A DELETE WHOSE STOP LEARNS THAT THE PROFILE IS ANOTHER'S BY NOW is refused before any conversation loses the browser; asked again, it is the record only
    const late4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }); t.a.k._reg().leases.push({ profileId: t.w.id, browserKey: 'bk-0b456e02', sessionId: null, at: 1 }); const b = await t.b.take(), keeps = t.a.k.keepsFolderOf(t.w.id), live = t.a.rec().state === 'ready';
      const held = () => t.a.k._reg().leases.filter((l) => l.profileId === t.w.id).length, del = () => t.a.k.releaseAll(t.w.id).then(() => 'passed', (e) => e.code);
      const first = await del(), left = held(), then = t.a.k.deleteChanged(t.w.id, keeps), second = await del(); return { formed: t.formed && b.ok && live && keeps === null, first, left, then: then && then.code, keeps: t.a.k.keepsFolderOf(t.w.id), second, after: held(), runs: t.w.runs() !== null, folder: fs.existsSync(t.w.dir()) };
    };
    const la4 = await late4('delete-learns'), la4r = await late4('delete-learns-red', redK('detached-then-judged', '{ const dc = deleteChanged(profileId, keeps); if (dc) throw', '{ const dc = deleteChanged(profileId, keeps); if (false) throw'));
    ok(la4.formed && la4.first === 'delete_changed' && la4.left === 1 && la4.keeps === 'elsewhere' && la4.second === 'passed' && la4.after === 0 && la4.runs && la4.folder, 'a Delete whose stop learns that another VibeSpace has the profile: refused with the conversations as they were; the next one, read as «only its record», goes through', la4);
    ok(la4r.formed && la4r.first === 'passed' && la4r.left === 0 && la4r.then === 'delete_changed', 'RED (judged after the conversations): they have lost the browser, and then the Delete is refused', la4r);
    // 4e″ · …A DELETE PRESSED WHILE THIS SIDE'S OWN STOP IS ON ITS WAY THERE waits for that answer; refused by name, it asks in its own name, and it too takes the browser from nobody
    const joined4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), g = gate(); t.a.k._reg().leases.push({ profileId: t.w.id, browserKey: 'bk-0b456e03', sessionId: null, at: 1 }); t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); t.w.holds.push({ tag: 'A', at: 0, p: g.p });
      const idle = stopOf(t.a, t.w.id, 'idle'), out = await until(() => t.a.asks.length === 1), del = t.a.k.releaseAll(t.w.id).then(() => 'passed', (e) => e.code); await turns(); const joined = t.a.asks.length === 1; g.open();
      return { formed: t.formed && out && joined, idle: (await idle).threw || null, del: await del, leases: t.a.k._reg().leases.filter((l) => l.profileId === t.w.id).length, asks: t.a.acts(), state: t.a.rec().state, runs: t.w.runs() !== null };
    };
    const jo4 = await joined4('delete-joins'), jo4r = await joined4('delete-joins-red', redK('joined-refusal-unread', 'if (broke) return await stop(profileId, { why, unused, act });', ''));
    ok(jo4.formed && jo4.idle === 'profile_busy' && jo4.del === 'profile_busy' && jo4.asks === 'stop,stop' && jo4.leases === 1 && jo4.state === 'ready' && jo4.runs, 'a Delete that joined the idle stop\'s ask, refused there by name: it asks for itself, is refused, and the conversation keeps its browser', jo4);
    ok(jo4r.formed && jo4r.idle === 'profile_busy' && jo4r.leases === 0 && jo4r.runs, 'RED (the joined ask\'s refusal not read): the conversation has lost the browser for a Delete that did not happen', jo4r);
    // …the same where it is that machine's own list (row B-0577) that opens no way there for what VibeSpace asks by itself: a person's Stop pressed meanwhile is asked in that person's name
    const list4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), g = gate(); t.a.asks.length = 0; t.w.shut = { p: g.p, met: false };
      const idle = stopOf(t.a, t.w.id, 'idle'), out = await until(() => t.w.shut.met), stop = t.a.k.stop(t.w.id, { why: 'user', act: 'human:owner' }).then(() => 'done', (e) => e.code); await turns(); const joined = t.a.asks.length === 0; g.open();
      return { formed: t.formed && out && joined, idle: (await idle).threw || null, stop: await stop, asks: t.a.asks.map((x) => `${x.action} ${x.by === 'human:owner' ? 'theirs' : '-'}`).join(), runs: t.w.runs() !== null };
    };
    const li4 = await list4('list-refuses-idle'), li4r = await list4('list-refuses-idle-red', redK('list-refusal-swallowed', '            else if (e && e.unasked && stopJoined.has(profileId)) throw refusedThere(e);', ''));
    ok(li4.formed && li4.idle === 'host_unavailable' && li4.stop === 'done' && li4.asks === 'stop theirs' && !li4.runs, 'a Stop that joined one VibeSpace asked by itself, for which that machine\'s list opened no way: it is asked in the name of the person who pressed, and the browser ends', li4);
    ok(li4r.formed && li4r.stop === 'done' && li4r.asks === '' && li4r.runs, 'RED (that refusal taken for a machine that could not be asked): the person\'s Stop is never asked, and the browser runs on', li4r);
    // 4e″′ · …AND A START BESIDE THEM (round 618) waits for every stop that joined, the second one too; beside a Delete that joined it opens nothing: the profile is gone when it looks
    const behind4 = async (tag, { del = false, Mod = K } = {}) => {
      const t = await twin(tag, { ModA: Mod }), g = gate(), last = gate(), order = [], say = (what, p) => p.then((x) => { order.push(what); return x; }), ran = t.w.runs(); t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); t.w.holds.push({ tag: 'A', at: 0, p: g.p }, { tag: 'A', at: del ? 1 : 2, p: last.p });
      const idle = say('idle', stopOf(t.a, t.w.id, 'idle')), out = await until(() => t.a.asks.length === 1), start = say('start', t.a.start());
      const one = say('one', del ? t.a.k.releaseAll(t.w.id).then(() => { t.a.k.removeProfile(t.w.id, { unpin: true }); return 'removed'; }, (e) => e.code) : stopOf(t.a, t.w.id)), two = del ? null : say('two', stopOf(t.a, t.w.id)); await turns();
      const joined = t.a.asks.length === 1 && !order.length; g.open(); const asked = await until(() => t.a.asks.length === (del ? 2 : 3)); await turns(); const early = order.includes('start'); t.w.m.bs.turns = new Map(); last.open();   // the machine is free for the last ask
      const r = await start, a = await one, b = del ? null : await two; return { formed: t.formed && out && joined && asked && (await idle).threw === 'profile_busy', early, order: order.join(), one: a.threw || a.state || a, two: b && (b.threw || b.state), start: r.ok ? 'started' : r.code, stops: t.a.asks.filter((x) => x.action === 'stop').length, starts: t.a.asks.filter((x) => x.action === 'start').length, now: t.w.runs() === null ? 'nothing runs' : t.w.runs() === ran ? 'the old one runs' : 'a new one runs' };
    };
    const [bh2, bh2r, bhd, bhdr] = await Promise.all([behind4('two-joined'), behind4('two-joined-red', { Mod: redK('a-start-looks-twice', '    while (stopsNow.has(profileId)) await stopsNow.get(profileId);', '    for (let looks = 2; looks && stopsNow.has(profileId); looks--) await stopsNow.get(profileId);') }), behind4('delete-joined', { del: true }), behind4('delete-joined-red', { del: true, Mod: redK('a-start-waits-for-the-first-alone', 'has: (id) => stopsIn.has(id) || stopsJoined.has(id), get: (id) => stopsIn.get(id) || [...(stopsJoined.get(id) || [])][0]', 'has: (id) => stopsIn.has(id), get: (id) => stopsIn.get(id)') })]);
    ok(bh2.formed && !bh2.early && bh2.order === 'idle,one,two,start' && bh2.one === 'profile_busy' && bh2.two === 'stopped' && bh2.start === 'started' && bh2.stops === 3 && bh2.now === 'a new one runs', 'two Stops joined a refused one and a start waits: each asks in its own name, one after the other, and the start goes on behind the last of them, with a browser of its own', bh2);
    ok(bh2r.formed && bh2r.early && bh2r.start === 'started' && bh2r.starts === 0 && bh2r.two === 'stopped' && bh2r.now === 'nothing runs', 'RED (a start that looks twice and no more): «ready» is said of the browser that the second Stop then closes', bh2r);
    ok(bhd.formed && !bhd.early && bhd.order === 'idle,one,start' && bhd.one === 'removed' && bhd.start === 'not-found' && bhd.stops === 2 && bhd.starts === 0 && bhd.now === 'nothing runs', 'a Delete that joined the refused stop, and a start beside it: the profile is gone when the start looks, and nothing is opened for it', bhd);
    ok(bhdr.formed && bhdr.early && bhdr.start === 'started' && bhdr.one === 'removed' && bhdr.now === 'nothing runs', 'RED (it waits for the first stop alone): «ready» is said of a browser of the profile that is being removed', bhdr);
    // 4e‴ · A DELETE'S FOLDER REFUSED BY NAME (another act on that profile is on its way there) is asked again, three times at most: its record is gone here, so nobody would ask later
    const folder4 = async (tag, busy, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }); await stopOf(t.a, t.w.id); const there = fs.existsSync(t.w.dir()); let n = 0; t.a.asks.length = 0;
      t.w.m.bs.turns = new (class extends Map { get(k) { return ++n <= busy ? { key: 'x', alone: true, n: 1 } : super.get(k); } })();   // that act ends after `busy` asks
      const L = await t.a.k.removeProfile(t.w.id, { machine: t.a.k.profile(t.w.id) }).landing, m = await L.value.onMachine; return { formed: t.formed && there, asks: t.a.acts(), removed: m.removed, code: m.code || null, left: m.left, gone: !fs.existsSync(t.w.dir()), told: t.a.lines.filter((l) => l.includes('is not deleted yet')).length };
    };
    const fd4 = await folder4('folder-busy', 2), fd4e = await folder4('folder-busy-on', 1e9), fd4r = await folder4('folder-busy-red', 2, redK('folder-asked-once', 'n < MOVING_ASKS', 'false'));
    ok(fd4.formed && fd4.asks === 'remove,remove,remove' && fd4.removed === true && fd4.gone && fd4.left === null, 'a Delete whose folder is busy there for a moment: asked again, and the folder goes', fd4);
    ok(fd4e.formed && fd4e.asks === 'remove,remove,remove,remove' && fd4e.removed === false && fd4e.code === 'profile_busy' && /was left there/.test(fd4e.left) && !fd4e.gone, '…and busy for good: four asks, then the answer says that the folder was left', fd4e);
    ok(fd4r.formed && fd4r.asks === 'remove' && fd4r.removed === false && !fd4r.gone, 'RED (asked once): the folder and its sign-ins stay there for a moment\'s refusal, and nobody asks again', fd4r);
    // …AND THE JOURNAL SAYS IT ONCE, at the first busy answer (主开发 r15909 (d)): a folder still there seconds after its Delete has a line that says why
    const fd4l = await folder4('folder-busy-lines-red', 1e9, redK('every-busy-answer-a-line', 'if (n === 0) log.log?.(', 'if (true) log.log?.('));
    ok(fd4.told === 1 && fd4e.told === 1, 'the journal says once that another act is on its way there and that the folder is asked for again', { fd4: fd4.told, fd4e: fd4e.told });
    ok(fd4l.formed && fd4l.told === 3, 'RED (a line at every busy answer): three of them for one Delete', fd4l);
    // 4e⁗ · A REMOVAL THAT OUTLASTS THIS SIDE'S WAIT (主开发 r15909 (c)): the ask went out and no answer came in time — the machine may still be at it, so nobody says «was left there»; a machine that was never reached is told as before
    const overdue4 = async (tag, { Mod = K, Acc = A, down = false } = {}) => {
      const t = await twin(tag, { ModA: Mod, AccA: Acc }); await stopOf(t.a, t.w.id); const there = fs.existsSync(t.w.dir()); t.a.asks.length = 0; if (down) t.w.isDown = true; else t.w.late = 'remove';
      const L = await t.a.k.removeProfile(t.w.id, { machine: t.a.k.profile(t.w.id) }).landing, m = await L.value.onMachine; return { formed: t.formed && there, asks: t.a.acts(), removed: m.removed, code: m.code, left: String(m.left), gone: !fs.existsSync(t.w.dir()), lines: t.a.lines.filter((l) => l.includes(m.left)).length };
    };
    const od4 = await overdue4('removal-late'), od4d = await overdue4('removal-unreached', { down: true }), od4r = await overdue4('removal-late-red', { Acc: MB.load('src/server/browser-access.js', anchored(ASRC, '? { mayRun: true } : {}', '? {} : {}', 'late-is-unreached'), 'late-is-unreached') });
    ok(od4.formed && od4.asks === 'remove' && od4.removed === false && od4.code === 'remove_unanswered' && /is not known/.test(od4.left) && /may still be deleting it/.test(od4.left) && !/was left there/.test(od4.left) && od4.gone && od4.lines === 1, 'a machine that had not answered when VibeSpace stopped waiting: the answer and the journal say that it is not known, and the folder is gone', od4);
    ok(od4d.formed && od4d.asks === '' && od4d.code === 'host_unavailable' && /was left there/.test(od4d.left) && !od4d.gone, 'a machine that could not be reached was told nothing: its folder was left there, and that is what is said', od4d);
    ok(od4r.formed && od4r.gone && /was left there/.test(od4r.left) && od4r.code === 'host_unavailable', 'RED (no answer in time read as not reached): «was left there» is said of a folder the machine deleted', od4r);
    // 4f · …AND THE IDLE CLOCK DOES NOT ASK AT EVERY TICK: a stop the machine refused by name waits fifteen settles (75 ms here, by the scene's own clock)
    const idle4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), n = () => t.a.asks.filter((x) => x.action === 'stop').length, out = []; t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); t.w.clock = Date.now() + 30 * 864e5;
      const tick = async (ms) => { t.w.clock += ms; await t.a.k.tick(); await turns(60); out.push(n()); }; await tick(0); const idle = B.browserIdle(t.a.rec(), [], t.w.clock, B.DEFAULT_IDLE_TIMEOUT_MS).expired; await tick(1); await tick(73); await tick(1); t.w.m.bs.turns.clear(); await tick(74); const before = t.a.rec().state; await tick(1); const ended = await until(() => t.a.rec().state === 'stopped');
      return { formed: t.formed && idle, asked: out.join(), before, ended, closed: t.w.runs() === null };
    };
    const id4 = await idle4('idle-refused'), id4r = await idle4('idle-refused-red', redK('asked-every-tick', 'if (idleRefusedAt.has(id) && Math.abs(now() - idleRefusedAt.get(id).at) < 15 * breakSettleMs) continue;', ''));
    ok(id4.formed && id4.asked === '1,1,1,2,2,3' && id4.before === 'ready' && id4.ended && id4.closed, 'an idle browser whose machine refuses the stop by name: asked once, again after fifteen settles, and closed at the first ask that is let through', id4);
    ok(id4r.formed && id4r.asked.startsWith('1,2,3,4'), 'RED (no wait): the machine is asked at every tick', id4r);
    // 4f′ · THE ROUND THAT ENDS A DRIVER LEFT WITHOUT A BROWSER passes by one that is another VibeSpace's now
    const round4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }); await stopOf(t.a, t.w.id, 'idle'); const b = await t.b.take(), rows = t.w.m.bs.daemonRows; t.w.alone = true; t.w.m.bs.daemonRows = async () => (await rows()).map((r) => ({ ...r, starttime: 777 }));   // its driver stands with no Chrome, and the table knows its start
      t.a.asks.length = 0; t.w.clock = Date.now() + 30 * 864e5; const out = await t.a.k.orphanCensus('the round', t.w.clock, { force: true });
      return { formed: t.formed && b.ok && t.a.rec().stoppedBy === 'idle' && t.w.owner() === t.b.id, asks: t.a.acts(), told: out.reported.filter((x) => x.host === HOST).length, note: t.a.rec().note || null, runs: t.w.runs() !== null };
    };
    const ro4 = await round4('round-another'), ro4r = await round4('round-another-red', redK('another-ones-driver', "if (st && st.owner && st.owner.state === 'another') continue;", ''));
    ok(ro4.formed && ro4.asks === 'status' && ro4.told === 0 && ro4.note === null && ro4.runs, 'a driver with no browser under a profile that is another VibeSpace\'s by now: this side\'s round neither asks its end nor reports it', ro4);
    ok(ro4r.formed && ro4r.asks === 'status,end-daemon' && ro4r.told === 1 && /reported, not ended/.test(ro4r.note), 'RED (whose it is not looked at): its end is asked, the machine refuses, and this side\'s row speaks of the other one\'s driver', ro4r);
    // 4g · THE OTHER ONE'S TIME THERE IS OVER once the machine says that nobody owns the profile: taken there, deleted there, and this side's next start finds no Chrome
    const past4 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), lost = await lose(t), was = { state: (t.a.rec().elsewhere || {}).state, act: await actOf(t.a, t.w.id) };
      await t.b.k.stop(t.w.id, { why: 'user' }); const L = await t.b.k.removeProfile(t.w.id, { machine: t.b.k.profile(t.w.id) }).landing, gone = (await L.value.onMachine).removed === true && !fs.existsSync(t.w.dir());
      t.w.failErr = '✗ No Chrome binary found.'; const r = await t.a.start(); t.w.failErr = null;
      return { formed: t.formed && lost && was.state === 'another' && was.act === 'use-here' && gone, code: r.code, elsewhere: (t.a.rec().elsewhere || {}).state || null, act: await actOf(t.a, t.w.id), keeps: t.a.k.keepsFolderOf(t.w.id) };
    };
    const pt4 = await past4('other-is-over'), pt4r = await past4('other-is-over-red', redK('stale-other', "else if (e && e.owner && e.owner.state === 'none') delete at.elsewhere;", ''));
    ok(pt4.formed && pt4.code === 'browser_missing' && pt4.elsewhere === null && pt4.act !== 'use-here' && pt4.keeps === null, 'a start that failed on a profile nobody owns any more: the row names no other VibeSpace, and a Delete takes the folder this start made', pt4);
    ok(pt4r.formed && pt4r.code === 'browser_missing' && pt4r.elsewhere === 'another' && pt4r.act === 'use-here' && pt4r.keeps === 'elsewhere', 'RED (the mark carried on): the row still says that the other VibeSpace uses it now', pt4r);
    // back again by the person's press, and a Delete by the side that has it no longer: the record only
    const p4 = await t3.a.take(), wire4 = t3.b.rec().state;
    const stop4 = await t3.b.k.stop(t3.w.id, { why: 'user' }).then((v) => v, (e) => ({ threw: e.code }));
    ok(p4.ok && t3.w.owner() === t3.a.id && !t3.a.rec().elsewhere && wire4 === 'ready' && t3.b.acts().endsWith('stop') && stop4.state === 'stopped' && stop4.elsewhere.state === 'another' && t3.w.runs() !== null && t3.a.rec().state === 'ready',
      'pressed back; then a Stop from the side that did not know yet: the machine refuses it, that record ends with whose it is, and the other browser runs on', { p4, stop4, asks: t3.b.acts() });
    t3.b.asks.length = 0; const keeps4 = t3.b.k.keepsFolderOf(t3.w.id), rm4 = t3.b.k.removeProfile(t3.w.id, { machine: t3.b.k.profile(t3.w.id) }), L4 = await rm4.landing, m4 = await L4.value.onMachine;
    ok(keeps4 === 'elsewhere' && m4.removed === false && m4.code === 'another_hub' && t3.b.asks.length === 0 && !t3.b.k.profile(t3.w.id) && fs.existsSync(t3.w.dir()) && t3.w.owner() === t3.a.id, 'a Delete there takes its record only: the machine is asked nothing, the folder and its sign-ins stay', { m4, asks: t3.b.acts() });

    // 5 · A CONNECTION THAT ENDS IS NOT A PROFILE THAT IS LOST: a tab that closed, a browser that ended, a machine that does not answer
    const t5 = await twin('breaks'); await t5.a.wire(); t5.w.asked = 0; t5.w.drop();
    const e5 = await until(() => t5.w.asked > 0 && t5.a.k._breakLooks() === 0); await fetch(`http://127.0.0.1:${t5.a.rec().forward.localPort}/json/version`).then((r) => r.text()); await turns();   // one more short question by the same road: the look's own connection has ended before this one's
    ok(t5.formed && e5 && t5.w.asked === 2 && t5.a.k._breakLooks() === 0 && t5.a.asks.length === 0 && t5.a.rec().state === 'ready', 'a tab that closed: one short look at the browser, which answers — the machine is asked nothing, and the look does not start another', { asked: t5.w.asked, asks: t5.a.acts() });
    const LOOPS = MB.load('src/server/browser-access.js', anchored(ASRC, 'const first = !over && !question && !sock.destroyed;', 'const first = !over && !sock.destroyed;   /* RED: a question that was answered counts as a break */', 'look-loop'), 'look-loop');
    const x5 = await twin('look-loop', { AccA: LOOPS }); await x5.a.wire(); x5.w.asked = 0; x5.w.drop();
    ok(x5.formed && await until(() => x5.w.asked > 3), 'RED (the look\'s own connection counted as a break): one look brings the next, without end', { asked: x5.w.asked });
    x5.a.k.shutdown();
    const HASTY = redK('hasty', "    if (pr.ok && (!mine || !pr.path || pr.path === mine)) return 'same';", '    /* RED: no look at the browser first */');
    const v5 = await twin('hasty', { ModA: HASTY }); await v5.a.wire(); v5.w.drop();
    ok(v5.formed && await until(() => v5.a.asks.length > 0) && v5.a.acts() === 'status' && v5.w.runs() !== null, 'RED (no look first): the machine is asked about every tab that closes', { asks: v5.a.acts(), state: v5.a.rec().state });
    t5.w.isDown = true; const f5 = net.connect(t5.a.rec().forward.localPort, '127.0.0.1'); f5.on('error', () => { });
    const d5 = await until(() => t5.w.down > 0 && t5.a.k._breakLooks() === 0); f5.destroy();
    ok(d5 && t5.a.rec().state === 'ready' && t5.a.asks.length === 0, 'a machine that does not answer changes nothing: the record stands', { down: t5.w.down, state: t5.a.rec().state });
    t5.w.isDown = false; const t6 = await twin('ended'); await t6.a.wire(); t6.w.end(t6.w.ns());
    const e6 = await until(() => t6.a.rec().state === 'stopped'), r6 = { ...t6.a.rec() }, s6 = await t6.a.start();
    ok(t6.formed && e6 && t6.a.asks[0].action === 'status' && r6.stoppedBy === 'ended-there' && !r6.elsewhere && s6.ok && t6.w.owner() === t6.a.id, 'a browser that ended there by itself: the record ends and names nobody else, and the next start runs', { r6, s6 });

    // …and an agent from before the owner's record says neither whose it is nor that its tool did not answer: as at the release, the record stands
    const old5 = async (tag, Mod = K) => { const t = await twin(tag, { older: true, ModA: Mod }); await t.a.wire(); t.w.end(t.w.ns()); const over = await until(() => t.a.asks.length > 0 && t.a.k._breakLooks() === 0); return { formed: t.formed && over, asks: t.a.acts(), state: t.a.rec().state }; };
    const od5 = await old5('breaks-older'), od5r = await old5('breaks-older-red', redK('older-says-ended', "if (!st.owner) return 'stands';", "if (!st.owner) st.owner = { state: 'none' };"));
    ok(od5.formed && od5.asks === 'status' && od5.state === 'ready', 'an agent older than the record: one question, and the record stands as at the release', od5);
    ok(od5r.formed && od5r.state === 'stopped', 'RED (its silence read as an answer): the record ends on a word nobody said', od5r);

    // 6 · A PRESS THAT IS REFUSED leaves the record as it was; one that took the profile and failed to start says so, and it is this VibeSpace's
    const t7 = await twin('refused'), was7 = JSON.stringify(t7.b.rec());
    const holds7 = t7.w.m.bs.lockFactsOf = (dir) => ({ lock: { host: 'the-machine', pid: noProcessPid(7) }, holder: { pid: noProcessPid(7), alive: true, starttime: 777, cmdline: ['chrome', `--user-data-dir=${dir}`].join('\0'), dirs: [dir], parentIsDaemon: false } });   // a Chrome that outlives its daemon
    const r7 = await t7.b.take();
    ok(t7.formed && r7.code === 'running' && t7.w.owner() === t7.a.id && !t7.w.trail.includes('launch') && JSON.stringify(t7.b.rec()) === was7, 'a browser that does not let go of the folder: the press is refused, the profile stays where it was, and the row is as it was', { r7, rec: t7.b.rec() });
    const LOSES = redK('press-loses', "if (pressed) { unpress(); return namedError(code, msg); } rec.state = 'failed';", "rec.state = 'failed';");
    const x7 = await twin('refused-red', { ModB: LOSES }); x7.w.m.bs.lockFactsOf = t7.w.m.bs.lockFactsOf; const y7 = await x7.b.take();
    ok(x7.formed && y7.code === 'running' && !x7.b.rec().held, 'RED (a refused press keeps its own record): the copy\'s row no longer says it was set aside', { rec: x7.b.rec() });
    delete t7.w.m.bs.lockFactsOf; t7.w.failErr = 'no display'; const g7 = await t7.b.take(); t7.w.failErr = null;
    const own7 = t7.w.owner(), rec7 = { ...t7.b.rec() }, z7 = await t7.b.start();
    ok(g7.code === 'launch_failed' && own7 === t7.b.id && rec7.state === 'failed' && rec7.hub === t7.b.id && !rec7.held && z7.ok, 'a press that took the profile whose browser then did not start: the record says the failure as this VibeSpace\'s own, and a plain start goes on', { g7, rec7, z7 });

    // 6b · A STOP THAT WAITED FOR SUCH A PRESS finds the record the press put back, and nothing of it to stop: on the side that lost the profile, and on a copy's set-aside row
    const waits6 = async (tag, { Mod = K, copy = false } = {}) => {
      const t = await twin(tag, copy ? { ModB: Mod } : { ModA: Mod }), h = copy ? t.b : t.a, ready = copy ? !!h.rec().held : await lose(t), l = await h.look(), was = JSON.stringify(h.rec()), g = gate(); t.w.m.bs.lockFactsOf = holds7;
      h.asks.length = 0; t.w.holds.push({ tag: h.tag, at: 1, p: g.p }); const p = h.press(l.v.shown), sent = await until(() => h.asks.length === 2), s = stopOf(h, t.w.id); await turns(); g.open(); const r = await p, v = await s;
      return { formed: t.formed && ready && l.ok && sent && r.code === 'running', view: v.threw || v.state, held: !!v.held, asks: h.acts(), same: JSON.stringify(h.rec()) === was };
    };
    const NOLOOK = ['stop-goes-on', 'if (!isLocalRec(rec) && reg.browsers[profileId] !== rec) return', 'if (false) return'];
    const wa6 = await waits6('stop-waits'), wa6r = await waits6('stop-waits-red', { Mod: redK(...NOLOOK) }), wc6 = await waits6('stop-waits-copy', { copy: true }), wc6r = await waits6('stop-waits-copy-red', { copy: true, Mod: redK(...NOLOOK) });
    ok(wa6.formed && wa6.view === 'stopped' && wa6.asks === 'status,start' && wa6.same && wc6.formed && wc6.held && wc6.asks === 'status,start' && wc6.same, 'a Stop pressed while a press was on its way that is then refused: the row as it was before the press, and the machine is asked nothing more', { lost: wa6, copy: wc6 });
    ok(wa6r.formed && wa6r.asks === 'status,start,stop' && wc6r.formed && !wc6r.held, 'RED (the press\'s own record gone on with): a stop is asked for a browser that is not there, and a copy\'s row reads as one that starts', { lost: wa6r, copy: wc6r });

    const t7c = await twin('closed-then-fails'); t7c.w.failErr = 'no display'; R.setup({ keeper: t7c.b.k, activeSessions: new Map(), browserEnv: () => null });
    const at7 = `${API}/api/browser/profiles/${t7c.w.id}`, l7 = await (await fetch(`${at7}/owner`)).json(); desk = t7c.b.name;
    const c7 = await (await fetch(`${at7}/use-here`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: l7.owner && l7.owner.shown }) })).json();
    ok(t7c.formed && c7.code === 'launch_failed' && c7.closed === true && /was closed before that/.test(c7.error) && t7c.w.trail.includes('close'), 'a press that closed the browser and then failed: the page is told both', c7);

    // 7 · THE RESTART OF THE SIDE THAT LOST IT: its record still reads «runs», and the boot joins nothing
    const t8 = await twin('restart'), p8 = await t8.b.take(); t8.a.k.shutdown(); land();
    const a8 = hub(t8.w, 'A', { data: t8.a.dir }); await a8.k.boot(); await until(() => a8.rec().state === 'stopped');
    ok(t8.formed && p8.ok && a8.id === t8.a.id && a8.acts() === 'status' && a8.rec().state === 'stopped' && a8.rec().elsewhere.name === 'desk-two' && !a8.ac.forwards().length, 'a restart of the side that lost it: one question, no address asked, its record ends with whose the profile is', { asks: a8.acts(), rec: a8.rec() });

    const mute8 = async (tag, Mod = K) => { const t = await twin(tag); t.a.k.shutdown(); land(); t.w.unread = true; const n = t.w.runs(), a = hub(t.w, 'A', { data: t.a.dir, Mod }); await a.k.boot(); const over = await until(() => a.rec().state === 'stopped'), said = String(a.rec().lastError || ''); t.w.unread = false; const s = await a.start(); return { formed: t.formed && over, said, back: s.ok && t.w.runs() === n }; };
    const mu8 = await mute8('restart-unread'), mu8r = await mute8('restart-unread-red', redK('unread-is-gone', 'if (st.unread) return ended(', 'if (false) return ended('));
    ok(mu8.formed && /could not be read/.test(mu8.said) && !/gone/.test(mu8.said) && mu8.back, 'a restart while the machine\'s browser tool does not answer: the row says that it could not be read, and the next start finds the browser that runs', mu8);
    ok(mu8r.formed && /gone/.test(mu8r.said), 'RED (not answered read as gone): the row says that a browser which runs is gone', mu8r);

    // 8 · THE OWNER'S DOORS, AND THE PAGE'S ROW
    const t9 = await twin('doors'); R.setup({ keeper: t9.b.k, activeSessions: new Map(), browserEnv: () => null });
    const door = async (method, url, body, bearer = null) => { const res = await fetch(`${API}/api/browser/profiles/${t9.w.id}/${url}`, { method, headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: res.status, json: await res.json() }; };
    const AGENT = ['vsst', 'an-agent'].join('_'), a9 = [await door('GET', 'owner', null, AGENT), await door('POST', 'use-here', { shown: 'x' }, AGENT)];
    ok(t9.formed && a9.every((r) => r.status === 403 && r.json.code === 'agent_forbidden') && t9.b.asks.length === 0, 'an agent\'s token neither asks whose a profile is nor presses: both doors refuse it, the machine asked nothing', a9);
    // …nor does an automation key (the person's own program, no person)
    const RSRC = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), KEY = ['vsak', 'a-program'].join('_'), k9 = [await door('GET', 'owner', null, KEY), await door('POST', 'use-here', { shown: 'x' }, KEY)];
    ok(k9.every((r) => r.status === 403 && r.json.code === 'agent_forbidden') && t9.b.asks.length === 0, 'an automation key neither: both doors refuse it, the machine asked nothing', k9);
    const appOf = async (Rt, h) => { const ap = express(); ap.use(express.json()); Rt.setup({ keeper: h.k, activeSessions: new Map(), browserEnv: () => null }); ap.use(Rt.router); return new Promise((r) => { const x = ap.listen(0, '127.0.0.1', () => { servers.add(x); r(`http://127.0.0.1:${x.address().port}`); }); }); };
    const askAs = async (base, method, url, bearer, body) => { const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json() }; };
    const x9k = await twin('doors-red'), base9k = await appOf(MB.load('src/routes/browser.js', anchored(RSRC, 'if (!isAgentBearer(req) && !pressBearer(req.headers)) return false; res.status(403).json({ error, code: \'agent_forbidden\' }); return true; }', 'if (!isAgentBearer(req)) return false; res.status(403).json({ error, code: \'agent_forbidden\' }); return true; }', 'keys-pass'), 'keys-pass'), x9k.b), at9k = `/api/browser/profiles/${x9k.w.id}`;
    desk = x9k.b.name; const g9k = await askAs(base9k, 'GET', `${at9k}/owner`, KEY), y9k = await askAs(base9k, 'POST', `${at9k}/use-here`, KEY, { shown: g9k.json.owner && g9k.json.owner.shown });
    ok(x9k.formed && g9k.status === 200 && y9k.status === 200 && x9k.w.owner() === x9k.b.id, 'RED (the doors refuse an agent\'s token alone): a program with a key takes the profile over, and nobody was asked', { g: g9k.status, y: y9k.status });
    // QUIT, from the person's own browsing window, of a browser that is another VibeSpace's by now: the answer carries what the machine said, and the page says it
    const quit9 = async (tag, Rt) => { const t = await twin(tag), b = await t.b.take(), r = await askAs(await appOf(Rt, t.a), 'POST', `/api/browser/browse/${require('../src/browser-human.js').humanKeyFor(t.w.id)}/quit`, null, {}); return { formed: t.formed && b.ok && r.status === 200, stopped: r.json.stopped, toast: TV.stopToastOf(r.json, 'Bank'), runs: t.w.runs() !== null, id: JSON.stringify(r.json).includes(t.a.id) || JSON.stringify(r.json).includes(t.b.id) }; };
    const qu9 = await quit9('quit', R), qu9r = await quit9('quit-red', MB.load('src/routes/browser.js', anchored(RSRC, ', browser: browserFor(req, r.browser) || null });', ' });', 'quit-says-less'), 'quit-says-less'));
    ok(qu9.formed && qu9.stopped === false && qu9.toast.type === 'warn' && /was not closed: another VibeSpace uses it now/.test(qu9.toast.text) && qu9.runs && !qu9.id, 'Quit where the machine refused the stop: «not closed, another VibeSpace uses it now», as the row\'s Stop says it; the other browser runs on', qu9);
    ok(qu9r.formed && qu9r.toast.type === null && /^Stopped/.test(qu9r.toast.text) && qu9r.runs, 'RED (the answer without the browser): the person reads «Stopped» while it runs', qu9r);
    // 8b · A STOP, THEN A RESTART, OF THE SIDE WHOSE RECORD IS NOT LIVE (r15305 / r15328): its machine's stop is asked only where the profile is not known another's,
    // and that machine's own word is kept — whatever its agent can say, the other one's browser runs on and the Restart is refused by name
    const over8 = async (tag, { Mod = K, back = false, busy = false, older = false, refused = false } = {}) => {
      const t = await twin(tag, { ModA: Mod }); let a = t.a, ended;
      if (back) { ended = await lose(t); t.w.older = true; t.w.S = BEFORE; }   // this side knows; the machine's agent was put back to one that refuses nobody
      else { a.k.shutdown(); land(); t.w.unread = true; a = hub(t.w, 'A', { data: t.a.dir, Mod }); await a.k.boot(); ended = await until(() => a.rec().state === 'stopped'); t.w.unread = false; if (!busy && !refused) ended = ended && (await t.b.take()).ok; }   // its record ended unread, and the other one took the profile since
      if (older) { t.w.older = true; t.w.S = BEFORE; }   // …and the machine's agent keeps no owner: it answers `status` without one
      if (refused) a.rec().joinRefused = 'no_cdp';
      if (busy) t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]);   // …or its press is on its way there
      const n = t.w.runs(), knew = a.k.keepsFolderOf(t.w.id); a.asks.length = 0; t.w.trail.length = 0;
      const stop = await stopOf(a, t.w.id), rec = JSON.parse(JSON.stringify(a.rec())), act = await actOf(a, t.w.id), r = await askAs(await appOf(R, a), 'POST', `/api/browser/profiles/${t.w.id}/restart`, null, {});
      return { formed: t.formed && ended && n !== null, knew, stop: stop.threw || stop.state, elsewhere: (rec.elsewhere || {}).name || null, said: String(rec.lastError || ''), act, restart: `${r.status} ${r.json.code}`, asks: a.acts(), closed: t.w.trail.includes('close'), runs: t.w.runs() === n };
    };
    const ASKS_FIRST = '          if (!rec.joinRefused) {';   // whose the profile is, asked of its machine before the stop
    const ov8 = await over8('not-live-back', { back: true }), ov8r = await over8('not-live-back-red', { back: true, Mod: MB.load('src/server/browser-keeper.js', anchored(anchored(KSRC, ' && !rec.external && !keepsFolderOf(profileId)) {', ' && !rec.external) {', 'another-ones-stop-asked'), ASKS_FIRST, '          if (false) {', 'another-ones-stop-asked'), 'another-ones-stop-asked') });
    ok(ov8.formed && ov8.knew === 'elsewhere' && ov8.stop === 'stopped' && ov8.restart === '409 another_hub' && ov8.asks === 'status' && !ov8.closed && ov8.runs, 'the side that lost the profile presses Stop, then Restart, over an agent put back to one that keeps no owner: no stop reaches the machine, the other VibeSpace\'s browser runs on, the Restart is refused by name', ov8);
    ok(ov8r.formed && ov8r.asks.startsWith('stop') && ov8r.closed && !ov8r.runs, 'RED (whose the profile is not looked at): that Stop closes the other VibeSpace\'s browser', ov8r);
    const on8 = await over8('not-live-asked'), on8r = await over8('not-live-asked-red', { Mod: redK('another-ones-word-lost', 'if (elsewhereOf(e)) { theirs = elsewhereOf(e); left = `${rec.hostId}: ${e.message}`; }\n            else if (e && ', 'if (e && ') });
    ok(on8.formed && on8.knew === null && on8.stop === 'stopped' && on8.elsewhere === 'desk-two' && on8.act === 'use-here' && on8.restart === '409 another_hub' && on8.asks === 'status,stop,status,start' && !on8.closed && on8.runs, 'the same where this side does not know it yet and the agent keeps whose it is: one stop asked, refused by the machine — the row says whose the profile is and offers «Use it here», the Restart is refused by name, the other browser runs on', on8);
    ok(on8r.formed && on8r.elsewhere === null && /could not be asked to stop it/.test(on8r.said) && on8r.runs, 'RED (that answer read as «could not be asked»): the machine answered, and the row says that it did not', on8r);
    const ob8 = await over8('not-live-busy', { busy: true }), ob8r = await over8('not-live-busy-red', { busy: true, Mod: redK('refusal-then-a-start', '            else if (e && STOP_REFUSED.includes(e.code)) no = e;\n', '') });
    ok(ob8.formed && ob8.stop === 'profile_busy' && ob8.restart === '409 profile_busy' && ob8.asks === 'status,stop,status,stop' && ob8.runs, 'a stop the machine refuses by name (another\'s press is on its way there) goes back as that refusal, and the Restart starts nothing after it', ob8);
    ok(ob8r.formed && ob8r.asks.includes('start'), 'RED (the refusal swallowed): a start is asked beside a browser that still runs', ob8r);
    // 8c · TWO PRESSES AT ONCE THERE: the Restart that joined a Stop on its way to the machine waits for that answer; refused by name, it asks in its own name and starts nothing
    const two8 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), g = gate(); t.a.k.shutdown(); land(); t.w.unread = true; const a = hub(t.w, 'A', { data: t.a.dir, Mod }); await a.k.boot(); const ended = await until(() => a.rec().state === 'stopped'); t.w.unread = false;
      t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); const base = await appOf(R, a), n = t.w.runs(); a.asks.length = 0; t.w.holds.push({ tag: 'A', at: 1, p: g.p });
      const one = stopOf(a, t.w.id), out = await until(() => a.asks.length === 2), stops = a.k.stop; let pressed = false; a.k.stop = (...x) => { pressed = true; return stops(...x); };
      const two = askAs(base, 'POST', `/api/browser/profiles/${t.w.id}/restart`, null, {}), on = await until(() => pressed); await turns(); a.k.stop = stops; const joined = a.acts() === 'status,stop'; g.open(); const r = await two;
      return { formed: t.formed && ended && n !== null && out && on && joined, one: (await one).threw || null, two: `${r.status} ${r.json.code}`, asks: a.acts(), runs: t.w.runs() === n };
    };
    const tw8 = await two8('not-live-two'), tw8r = await two8('not-live-two-red', redK('not-live-join-unread', 'starting.has(profileId)) return joined();', 'starting.has(profileId)) return browserView(reg.browsers[profileId]);'));
    ok(tw8.formed && tw8.one === 'profile_busy' && tw8.two === '409 profile_busy' && tw8.asks === 'status,stop,status,stop' && tw8.runs, 'a Restart pressed while a Stop of the same record, not live here, is on its way to the machine: both are told the refusal, and nothing is started', tw8);
    ok(tw8r.formed && tw8r.one === 'profile_busy' && tw8r.asks.includes('start') && tw8r.runs, 'RED (that Stop\'s answer not waited for): a start is asked beside the browser the press was to end', tw8r);
    // 主开发 r15332: AN AGENT FROM BEFORE THE OWNER'S RECORD, and a side that does not know the profile is another's now: its machine would close whatever runs there
    const oo8 = await over8('not-live-older', { older: true }), oo8r = await over8('not-live-older-red', { older: true, Mod: redK('older-agent-told-to-close', ASKS_FIRST, '          if (false) {') });
    ok(oo8.formed && oo8.knew === null && oo8.stop === 'stopped' && oo8.elsewhere === null && oo8.asks === 'status,status,start' && !oo8.closed && oo8.runs, 'r15332: over an agent that does not say whose the profile is, a Stop and a Restart under a record that is not live close nothing: the other VibeSpace\'s browser runs on, and the start goes as at the release', oo8);
    ok(oo8r.formed && oo8r.asks.startsWith('stop') && oo8r.closed && !oo8r.runs, 'RED (that agent is told to stop unasked): the other VibeSpace\'s browser is closed', oo8r);
    const or8 = await over8('not-live-older-refused', { older: true, refused: true }), or8r = await over8('not-live-older-refused-red', { older: true, refused: true, Mod: redK('no-way-out', ASKS_FIRST, '          if (true) {') });
    ok(or8.formed && or8.asks === 'stop,status,start' && or8.closed && !or8.runs && or8.restart.startsWith('200'), 'r15332: …but where that agent refused this record\'s own start over the browser that runs there, the press ends it: the one way out', or8);
    ok(or8r.formed && !or8r.closed && !or8r.asks.includes('stop'), 'RED (asked nothing there too): the browser that refuses every start runs on', or8r);
    R.setup({ keeper: t9.b.k, activeSessions: new Map(), browserEnv: () => null });
    // THE KEEPER'S OWN MARKS of whose a record is (the hub's id, a start not proven, the daemon and the browser before) are in no view
    const marks9 = async (tag, Mod = K, Route = R) => { const t = await twin(tag, { ModA: Mod }); Object.assign(t.a.rec(), { unproven: true, daemonWas: { pid: 4242, starttime: 7 }, runWas: { id: '/devtools/browser/b0', at: 7 }, movedFrom: { pid: 4242, start: 7, places: ['/srv/was/here/data'] }, launchFile: true, healedClock: { at: 1, startedAt: 1, lastUsedAt: 1 } }); const at = `/api/browser/profiles/${t.w.id}`, base = await appOf(Route, t.a), seen = []; for (const b of [null, AGENT]) seen.push((await askAs(base, 'GET', '/api/browser/profiles', b)).json.browsers[t.w.id], (await askAs(base, 'GET', at, b)).json.browser); return { formed: t.formed && seen.every((v) => v && v.state === 'ready') && t.a.rec().hub === t.a.id, keys: [...new Set(seen.flatMap((v) => Object.keys(v).filter((k) => ['hub', 'unproven', 'daemonWas', 'runWas', 'movedFrom', 'launchFile'].includes(k))))].sort().join(), id: JSON.stringify(seen).includes(t.a.id), place: JSON.stringify(seen).includes('/srv/was/here'), clock: seen.map((v) => (v && v.healedClock ? 'told' : '-')).join() }; };
    const mk9 = await marks9('marks'), mk9r = await marks9('marks-red', redK('marks-in-views', 'return { ...rec, hub: undefined, unproven: undefined, daemonWas: undefined, runWas: undefined, movedFrom: undefined, launchFile: undefined /*', 'return { ...rec /*'));
    ok(mk9.formed && mk9.keys === '' && !mk9.id && !mk9.place, 'the list and the profile\'s own answer carry none of the keeper\'s marks, to the person or to an agent', mk9);
    const mk9c = await marks9('marks-clock-red', K, MB.load('src/routes/browser.js', anchored(RSRC, "  delete v.healedClock;", "  ;", 'clock-to-an-agent'), 'clock-to-an-agent'));
    ok(mk9.clock === 'told,told,-,-', 'the keeper\'s mark of its own relaunch: in the person\'s two answers, in neither of an agent\'s (主开发 r15909 (e))', mk9.clock);
    ok(mk9c.formed && mk9c.clock === 'told,told,told,told', 'RED (the mark left in): an agent\'s token reads it on both read routes', mk9c.clock);
    ok(mk9r.formed && mk9r.keys === 'daemonWas,hub,launchFile,movedFrom,runWas,unproven' && mk9r.id && mk9r.place, 'RED (the record handed as it is): the list carries this VibeSpace\'s id, the number of a process and the folder it moved from', mk9r);
    // 主开发 r15909 (b): A REFUSAL BY NAME GOES BACK WITH ITS MACHINE, from the routes of a Stop, of a Restart that has to stop and of one that has only to start
    const named9 = async (tag, Mod = K) => {
      const t = await twin(tag, { ModA: Mod }), base = await appOf(R, t.a), at = `/api/browser/profiles/${t.w.id}`, busy = () => { t.w.m.bs.turns = new Map([[t.w.id, { key: 'x', alone: true, n: 1 }]]); };
      busy(); const out = [await askAs(base, 'POST', `${at}/stop`), await askAs(base, 'POST', `${at}/restart`)]; t.w.m.bs.turns = new Map(); const ended = await stopOf(t.a, t.w.id); busy(); out.push(await askAs(base, 'POST', `${at}/restart`)); t.w.m.bs.turns = new Map();
      return { formed: t.formed && ended.state === 'stopped' && out.every((r) => r.status === 409 && r.json.code === 'profile_busy'), hosts: out.map((r) => String(r.json.host || '-')).join(), page: out.map((r) => (BMW.machineRefusalWords(r.json, {}, T) ? 'words' : '-')).join(), out: out.map((r) => r.json) };
    };
    const nm9 = await named9('refusal-named'), nm9r = await named9('refusal-named-red', MB.load('src/server/browser-keeper.js', anchored(anchored(KSRC, '{ host: rec.hostId, ...(e.code ===', '{ ...(e.code ===', 'refusal-with-no-machine'), 'row), ofMachine(e, p.host), e && e.step', 'row), {}, e && e.step', 'refusal-with-no-machine'), 'refusal-with-no-machine'));
    ok(nm9.formed && nm9.hosts === [HOST, HOST, HOST].join() && nm9.page === 'words,words,words', 'a Stop, a Restart that has to stop and a Restart that only starts, each refused by name: the answer names the machine, and the page has its words', nm9);
    ok(nm9r.formed && nm9r.hosts === '-,-,-' && nm9r.page === '-,-,-', 'RED (the refusal without its machine): a page that has no row to read it from is left with the server\'s sentence', nm9r);
    // 主开发 r15943 (a): «DID NOT ANSWER» IS SAID OF A MACHINE THAT DID NOT, at a Restart and at the press's look; where this side cannot read its list of machines nobody was asked, and the server's sentence stands
    const silent9 = async (tag, down, { Mod = K, Acc = A } = {}) => {
      const t = await twin(tag, { ModA: Mod, AccA: Acc }), base = await appOf(R, t.a), at = `/api/browser/profiles/${t.w.id}`; await stopOf(t.a, t.w.id); t.a.asks.length = 0; if (down) t.w.isDown = true; else t.w.unlisted = 'its file could not be read';
      const out = [await askAs(base, 'POST', `${at}/restart`), await askAs(base, 'GET', `${at}/owner`)]; return { formed: t.formed && !t.a.asks.length && out.every((r) => r.json.code === 'host_unavailable'), hosts: out.map((r) => String(r.json.host || '-')).join(), page: out.map((r) => (/did not answer/.test(BMW.machineRefusalWords(r.json, { machine: HOST }, T)) ? 'did not answer' : '-')).join(), said: out.map((r) => String(r.json.error)) };
    };
    const sl9 = await silent9('silent', true), un9 = await silent9('list-unread', false), un9r = await silent9('list-unread-red', false, { Mod: redK('any-cause-names-it', "(e && e.code === 'host_unavailable' && e.unanswered !== true ? {} : { host });", '({ host });') });
    ok(sl9.formed && sl9.hosts === [HOST, HOST].join() && sl9.page === 'did not answer,did not answer', 'a machine that gave no answer is named in the refusal, and the page says so', sl9);
    ok(un9.formed && un9.hosts === '-,-' && un9.page === '-,-' && un9.said.every((x) => /cannot be read right now/.test(x)), 'the list of paired machines cannot be read: the refusal names none, and the page keeps the server\'s sentence', un9);
    ok(un9r.formed && un9r.page === 'did not answer,did not answer', 'RED (every «not available» names the machine): it is said not to have answered, and nobody asked it', un9r);
    // 主开发 r15943 (e): THE TWO WRITE ROUTES that answer with a record, an attach and a switch of the backend: the read routes' own strip. The keeper stands in, its record is given raw
    const write9 = async (Route = R) => {
      const raw = () => ({ profileId: 'bp-00000009', state: 'ready', hub: 'THE-HUB', unproven: true, healedClock: { at: 1 }, elsewhere: { state: 'another', name: 'desk-two', at: 5 } }), set = { attachments: [], handles: [], defaultId: null };
      const keeper = { attach: async () => ({ ok: true, created: false, profile: { id: 'bp-00000009' }, browser: raw() }), setFor: () => set, profileByRef: () => ({ id: 'bp-00000009' }), profile: () => ({ id: 'bp-00000009' }), switchBackend: async () => ({ ok: true, mode: 'switch', browser: raw() }) };
      const ap = express(); ap.use(express.json()); Route.setup({ keeper, activeSessions: new Map([['s-9', { _browserKey: B.mintBrowserKey() }]]), browserEnv: () => null, tasksForSession: () => [] }); ap.use(Route.router); const base = await new Promise((r) => { const x = ap.listen(0, '127.0.0.1', () => { servers.add(x); r(`http://127.0.0.1:${x.address().port}`); }); });
      const seen = []; for (const b of [null, AGENT]) for (const at of ['attach', 'switch']) seen.push((await askAs(base, 'POST', `/api/browser/${at}`, b, { sessionId: 's-9', profile: 'bp-00000009', provider: 'chromium' })).json);
      return { formed: seen.every((v) => v && v.browser && v.browser.state === 'ready' && v.browser.elsewhere), clock: seen.map((v) => (v.browser && v.browser.healedClock ? 'told' : '-')).join(), desk: seen.map((v) => (JSON.stringify(v).includes('desk-two') ? 'told' : '-')).join(), hub: seen.some((v) => JSON.stringify(v).includes('THE-HUB')), seen };
    };
    const wr9 = await write9(), wr9r = await write9(MB.load('src/routes/browser.js', anchored(anchored(RSRC, '...(a.browser ? { browser: browserFor(req, a.browser) } : {}), ', '', 'attach-raw'), 'res.json({ ...r, browser: browserFor(req, r.browser) });', 'res.json(r);', 'switch-raw'), 'write-routes-raw'));
    ok(wr9.formed && wr9.clock === 'told,told,-,-' && wr9.desk === 'told,told,-,-' && !wr9.hub, 'an attach and a switch hand the person their view of the record, and an agent\'s token neither the other VibeSpace\'s computer nor the keeper\'s mark; the hub\'s own id leaves for nobody', wr9);
    ok(wr9r.formed && wr9r.clock === 'told,told,told,told' && wr9r.desk === 'told,told,told,told' && wr9r.hub, 'RED (the record handed as it is): an agent\'s token reads both on both routes', wr9r);
    R.setup({ keeper: t9.b.k, activeSessions: new Map(), browserEnv: () => null });
    const trail9 = TS.create({ dataDir: t9.b.dir, homeDir: t9.b.home, keeper: t9.b.k, log, sweepEveryMs: 3600e3 }), row9 = async () => (await trail9.housekeeping()).profiles.find((x) => x.id === t9.w.id);
    const xOf = (h) => ({ w: { t: T }, held: ((h.k.list().browsers || {})[t9.w.id] || {}).held, passkeys: 0 });
    const held9 = await row9(), hx9 = xOf(t9.b);
    ok(held9.keepsFolder === 'held' && PM.rowPrimary(held9, hx9).id === 'use-here' && PM.stateLines(held9, hx9).some((l) => l.key === 'held' && /press “Use it here”/.test(l.text)) && PM.rowMenu(held9, hx9).find((x) => x.id === 'delete').warn === false,
      'the page\'s own row of a copy\'s held profile: one act «Use it here», the line that names it, and a Delete that is the record only (the list carries what that Delete keeps)', { keeps: held9.keepsFolder, primary: PM.rowPrimary(held9, hx9) });
    desk = t9.b.name; const g9 = await door('GET', 'owner'), c9 = await door('POST', 'use-here', { shown: 'x' }), y9 = await door('POST', 'use-here', { shown: g9.json.owner.shown });
    ok(g9.status === 200 && g9.json.owner.name === 'desk-one' && c9.status === 409 && c9.json.code === 'owner_changed' && c9.json.owner.shown === g9.json.owner.shown && y9.status === 200 && y9.json.was === 'another' && t9.w.owner() === t9.b.id, 'the person\'s doors: what stands now; a press with something else is 409 with the facts of now; the press with what was shown takes it', { g9, c9, y9: y9.status });
    const trailA = TS.create({ dataDir: t9.a.dir, homeDir: t9.a.home, keeper: t9.a.k, log, sweepEveryMs: 3600e3 });
    await t9.a.k.stop(t9.w.id, { why: 'user' }).catch(() => null); const rowA = (await trailA.housekeeping()).profiles.find((x) => x.id === t9.w.id), ax = xOf(t9.a);
    ok(rowA.keepsFolder === 'elsewhere' && rowA.elsewhere.name === 'desk-two' && PM.rowPrimary(rowA, ax).id === 'use-here' && PM.stateLines(rowA, ax).some((l) => l.key === 'elsewhere' && l.text === 'Another VibeSpace uses this profile now: the one on desk-two'), 'the row of the side that lost it says which computer uses the profile now, and offers the same press', { rowA: { keeps: rowA.keepsFolder, elsewhere: rowA.elsewhere }, lines: PM.stateLines(rowA, ax) });
    // …and to a bearer that is not the person: that another VibeSpace uses it, never on which computer
    const BT = require('../src/routes/browser-trace.js'), app9 = express(); app9.use(express.json()); app9.use(R.router); app9.use(BT.router);
    const srv9 = await new Promise((r) => { const x = app9.listen(0, '127.0.0.1', () => { servers.add(x); r(`http://127.0.0.1:${x.address().port}`); }); });
    const as9 = (h, tr) => { R.setup({ keeper: h.k, activeSessions: new Map(), browserEnv: () => null }); BT.setup({ keeper: h.k, trace: tr, activeSessions: new Map(), releaseProfile: (id) => h.k.releaseAll(id), pinGuard: () => null, unpinProfile: () => ({ cleared: 0 }) }); };
    const get9 = async (url, bearer) => (await fetch(srv9 + url, { headers: bearer ? { Authorization: `Bearer ${bearer}` } : {} })).json();
    as9(t9.a, trailA); const names9 = []; for (const b of [null, AGENT]) { const l = await get9('/api/browser/profiles', b), one = await get9(`/api/browser/profiles/${t9.w.id}`, b), hk = await get9('/api/browser/housekeeping', b); names9.push([l.browsers[t9.w.id].elsewhere, one.browser.elsewhere, hk.profiles.find((x) => x.id === t9.w.id).elsewhere].map((e) => `${e && e.state}:${e && e.name}`).join()); }
    ok(names9[0] === 'another:desk-two,another:desk-two,another:desk-two' && names9[1] === 'another:null,another:null,another:null', 'the two lists and the profile\'s own answer carry the other VibeSpace\'s computer to the person alone: an agent\'s token reads that another one uses the profile, not where', names9);
    // …and THE DELETE ACTS ON WHAT THE PERSON READ: a confirm that said «only its record», and a press landed since
    as9(t9.b, trail9); const rq9 = PM.deleteRequest(held9), d9 = await fetch(srv9 + rq9.url, { method: rq9.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rq9.body) }), dj9 = await d9.json();
    ok(rq9.body.keeps === 'held' && d9.status === 409 && dj9.code === 'delete_changed' && PM.deleteRefusal(dj9, T).length > 0 && t9.b.rec().state === 'ready' && t9.w.runs() !== null && fs.existsSync(t9.w.dir()) && !!t9.b.k.profile(t9.w.id), 'a Delete confirmed as «only its record» after the profile was taken here: refused before anything is released — the browser, the folder and the row stand', { rq: rq9.body, status: d9.status, dj9 });
    const ANYWAY = redK('delete-as-now', '    if (shown === undefined || !p || !p.host) return null;', '    return null;'), x9 = await twin('delete-red', { ModB: ANYWAY }), xk = x9.b.k.keepsFolderOf(x9.w.id), xt = await x9.b.take(), trailX = TS.create({ dataDir: x9.b.dir, homeDir: x9.b.home, keeper: x9.b.k, log, sweepEveryMs: 3600e3 });
    await x9.b.k.releaseAll(x9.w.id); const xf = await trailX.forgetProfile(x9.w.id, { unpin: true, keeps: xk });
    ok(x9.formed && xk === 'held' && xt.ok && !fs.existsSync(x9.w.dir()), 'RED (what the person read not compared): the folder that was to be left is deleted with its sign-ins', { xk, xf });
    for (const x of [trail9, trailA, trailX]) { try { x.shutdown(); } catch { /* none */ } }

    // 9 · A VIBESPACE THAT LIVES ON THE PAIRED MACHINE: the folder there names another one
    fs.mkdirSync(path.join(t9.w.dir(), 'Default'), { recursive: true });
    const free = path.join(t9.w.m.home, '.agent-browser', 'vs-bp-0f4ee001'); fs.mkdirSync(path.join(free, 'Default'), { recursive: true });
    const there = K.create({ dataDir: path.join(ROOT, 'hub-there', 'data'), homeDir: t9.w.m.home, env: () => ({ PATH: PATH_ENV, HOME: t9.w.m.home }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { }, getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false, access, hostKnown: () => true });
    there.list(); open.push(there);
    const trailT = TS.create({ dataDir: path.join(ROOT, 'hub-there', 'data'), homeDir: t9.w.m.home, keeper: there, log, sweepEveryMs: 3600e3 }), H = await trailT.housekeeping(), kinds = Object.fromEntries(H.orphans.map((o) => [path.basename(o.dir), o.kind]));
    let ad = null; try { ad = trailT.adoptOrphan({ dir: t9.w.dir(), label: 'found' }); } catch (e) { ad = { code: e.code, message: e.message }; }
    const adFree = trailT.adoptOrphan({ dir: free, label: 'found' });
    ok(kinds['vs-' + t9.w.id] === 'another' && kinds['vs-bp-0f4ee001'] !== 'another' && ad.code === 'adopt_failed' && /another VibeSpace, which uses this computer as a paired machine/.test(ad.message) && !!adFree.profile, 'a VibeSpace that lives on that machine: the folder is listed as another VibeSpace\'s and is not adopted; one that names nobody is, as before', { kinds, ad, adFree: !!adFree.profile });
    try { trailT.shutdown(); } catch { /* none */ }
  } finally {
    os.hostname = hostname0; for (const x of open) { try { x.shutdown(); } catch { /* none */ } }
    R.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null, forwards: () => access.forwards() });
  }
}

// ═══ ④ THE NEW PROFILE DIALOG'S MACHINE ROW (PURE model) ═══
console.log('— ④ the New profile dialog: a machine with no browser, by name, with its command');
{
  const tEn = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
  const rows = M.machineChoices({ machines: [{ hostId: 'local' }, { hostId: 'dev-win', label: 'WIN-DESK1', connected: true, capabilities: ['browser-serve'] }, { hostId: 'dev-mac', label: 'Mac', connected: true, capabilities: ['browser-serve'] }, { hostId: 'dev-old', label: 'Old', connected: true, capabilities: ['probe'] }],
    ready: { 'dev-win': { step: { code: 'browser_cli_missing', command: 'npm install -g agent-browser; agent-browser install', shell: 'powershell' } }, 'dev-mac': { step: null } }, t: tEn });
  const rw = rows.find((r) => r.hostId === 'dev-win'), rm = rows.find((r) => r.hostId === 'dev-mac'), ro = rows.find((r) => r.hostId === 'dev-old');
  ok(rw.state === 'needs-browser' && gateOf(rw.pickable) && gateOf(/agent-browser is not installed on WIN-DESK1/.test(rw.note)) && gateOf(/PowerShell/.test(rw.note)) && rw.step.command === 'npm install -g agent-browser; agent-browser install', 'WIN-DESK1 with no CLI: needs-browser, BY NAME, its PowerShell command (copyable), still pickable', rw);
  ok(rm.state === 'ready' && !rm.step && ro.state === 'no-browser', 'a ready machine stays ready; an agent too old keeps its own words');
  const w2 = M.machineStepWords({ code: 'browser_missing', command: 'agent-browser install', shell: 'sh', machine: 'dev-lin' }, { t: tEn });
  ok(gateOf(w2) && gateOf(/dev-lin has no Chrome for agent-browser to run/.test(w2.note)) && gateOf(/terminal/.test(w2.note)) && w2.command === 'agent-browser install' && verdictOf(/No browser on dev-lin yet/.test(w2.title)), 'a refused start\'s step in words: the machine, the missing Chrome, where to type, the command');
  ok(M.machineStepWords(null) === null && verdictOf(M.MACHINE_STATES.includes('needs-browser')), 'no step ⇒ no words; the state is in the closed set');
  // the Agent browser panel's row: a paired machine's profile is the user's to browse and delete (never this machine's sweep's)
  const TR = require('../src/browser-trace.js');
  const rp = { id: 'bp-0a0b0c0e', label: 'Remote', provider: 'chromium', host: 'dev-mac', dir: null };
  const row = TR.housekeepingVerdict({ profiles: [rp], now: Date.now() })[0];
  const TRc = mutant('src/browser-trace.js', '    if (!q.ok && !remoteOwned(p, rowOf)) return', '    if (!q.ok) return');
  const rowC = TRc.housekeepingVerdict({ profiles: [rp], now: Date.now() })[0];
  ok(row.state === 'kept' && gateOf(row.canBrowse) && gateOf(row.canForget) && gateOf(TR.forgetVerdict({ profile: rp }).ok) && rowC.state === 'not-ours' && !rowC.canForget, 'the panel row of a paired machine\'s profile: kept, Browse yourself + Delete… offered (CONTROL: the base row is not-ours — no Browse, Delete greyed)', { row, rowC });
  ok(TR.queueVerdict(rp).code === 'not_ours' && TR.forgetVerdict({ profile: rp, browsers: { [rp.id]: { state: 'ready' } } }).code === 'running', 'this machine\'s sweep still never judges it (queueVerdict not_ours); a running one is refused first');
}

// ═══ ⑤ VERIFY R1: a start racing a delete · this computer's restart unchanged · two lines an inline comment had eaten ═══
console.log('— ⑤ verify r1');
{
  const setupWith = (Rm, extra = {}) => Rm.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null, forwards: () => access.forwards(), ...extra });
  // F4 · a DELETE racing an agent's first command: the record goes FIRST, the machine is asked after — no start lands between
  const raceOnce = async (base) => {
    const pr = k.createProfile({ label: 'Race ' + Math.random().toString(16).slice(2, 6), host: 'dev-mac' }, owner);
    const own = path.join(mac.home, '.agent-browser', 'vs-' + pr.id); fs.mkdirSync(path.join(own, 'Default'), { recursive: true }); fs.writeFileSync(path.join(own, 'Default', 'Cookies'), 'logins');
    let rel; GATE.remove = new Promise((r) => { rel = r; }); const was = GATE.at;
    const dP = call(base, 'DELETE', `/api/browser/profiles/${pr.id}`);
    const stood = await removeStands(was);
    let st; try { st = await k.start(pr.id, { why: 'attach' }); } catch (e) { st = { thrown: e.code }; }
    rel(); GATE.remove = null;
    const d = await dP;
    const res = { stood, st, d, kept: !!k.profile(pr.id), running: mac.st.running.has('vs-' + pr.id) };
    if (res.kept) { try { await k.stop(pr.id, { why: 'user' }); } catch { /* none */ } try { k.removeProfile(pr.id); } catch { /* none */ } }
    return res;
  };
  const Rr = mutant('src/routes/browser.js', `    const snap = typeof k.profile === 'function' ? k.profile(req.params.id) : null;
    // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING): the machine deletes the folder — with the passkeys, the
    // grant row, the marked config — once the record's removal is ON DISK (the keeper's step); the answer waits a bounded time:
    // landed = done, not yet = said by its code (\`finishes-on-landing\`: saved here, it finishes by itself), never half taken
    const r = k.removeProfile(req.params.id, { unpin, machine: snap, replyMs: REPLY_LAND_MS, act: pressOfReq(req) });
    const L = r && r.landing ? await r.landing : null;
    const v = L && L.landed ? L.value || null : null;
    const m = L ? (L.landed ? (v && v.onMachine ? await v.onMachine : null) : (snap && snap.host ? (r && r.kept) || { host: snap.host, left: 'asked by itself once the removal is on disk' } : null))
      : typeof k.removeOnMachine === 'function' ? await k.removeOnMachine(req.params.id, { profile: snap, act: pressOfReq(req) }) : null;   // a keeper without the law (a suite's stand-in)
    res.json({ ...r, ...(v ? { passkeys: v.passkeys } : {}), unpinned: u.cleared, ...(m ? { machine: m } : {}), ...(L && !L.landed ? FINISHES : {}) });`, `    const m = typeof k.removeOnMachine === 'function' ? await k.removeOnMachine(req.params.id) : null;
    res.json({ ...k.removeProfile(req.params.id, { unpin }), unpinned: u.cleared, ...(m ? { machine: m } : {}) });`);
  const APIr = await serve(Rr);
  const rc = await raceOnce(APIr);
  ok(gateOf(rc.stood) && rc.st.state === 'ready' && rc.d.status === 409 && rc.d.json.code === 'running' && gateOf(rc.kept) && verdictOf(rc.running), 'CONTROL (the machine asked BEFORE the record goes): the start lands in between — the folder\'s logins are gone there, yet the Delete answers 409 running and the profile stays listed', { stood: rc.stood, st: rc.st, d: rc.d.json });
  setupWith(R);
  const r1 = await raceOnce(API);
  ok(gateOf(r1.stood) && r1.st.thrown === 'not-found' && r1.d.status === 200 && gateOf(r1.d.json.machine) && r1.d.json.machine.removed === true && !r1.kept && !r1.running, 'a Delete racing an agent\'s first command: the record went first (that start is not-found), the folder there deleted, nothing runs there', { stood: r1.stood, st: r1.st, d: r1.d.json });
  // the panel's Delete… (forget) takes the same order
  const T2 = require('../src/server/browser-trace.js');
  const tr2 = T2.create({ dataDir: DATA, homeDir: HOME, keeper: k, log, sweepEveryMs: 3600e3 });
  const pf = k.createProfile({ label: 'Forget race', host: 'dev-mac' }, owner);
  fs.mkdirSync(path.join(mac.home, '.agent-browser', 'vs-' + pf.id), { recursive: true });
  let relf; GATE.remove = new Promise((r) => { relf = r; }); const wasF = GATE.at;
  const fP = tr2.forgetProfile(pf.id, {});
  const stoodF = await removeStands(wasF);
  let sf; try { sf = await k.start(pf.id, { why: 'attach' }); } catch (e) { sf = { thrown: e.code }; }
  relf(); GATE.remove = null;
  const fr = await fP;
  ok(gateOf(stoodF) && sf.thrown === 'not-found' && gateOf(fr.ok) && gateOf(fr.machine) && fr.machine.removed === true && !k.profile(pf.id) && !mac.st.running.has('vs-' + pf.id), 'the panel\'s Delete… racing a start: the same order (record first, then the machine)', { stoodF, sf, fr: fr && fr.machine });
  try { tr2.stop?.(); } catch { /* none */ }
  // F3 · THIS computer's never-started profile: the restart route still answers 404 "no browser record" (no launch, no `cold`)
  const here = k.createProfile({ label: 'Here' }, owner);
  const n0 = hubCli().length;
  const h1 = await call(API, 'POST', `/api/browser/profiles/${here.id}/restart`);
  ok(h1.status === 404 && gateOf(/no browser record/.test(h1.json.error)) && Object.keys(h1.json).join() === 'error,code' && hubCli().length === n0, 'this computer\'s never-started profile: restart answers 404 "no browser record" byte-for-byte as before — nothing launched', h1);
  // int220: this computer's restart goes through the keeper's restartProfile first (lane browser-unresponsive) — the cold-start mutant drops that door too
  const Rh = mutant('src/routes/browser.js', "    if (!remote && typeof k.restartProfile === 'function') return res.json({ browser: await k.restartProfile(req.params.id, { by: 'user' }) });\n    try { await k.stop(req.params.id, { why: 'user', act: pressOfReq(req) }); } catch (e) { if (!(remote && e && e.code === 'not-found')) throw e; cold = true; }", "    try { await k.stop(req.params.id, { why: 'user' }); } catch (e) { if (!(e && e.code === 'not-found')) throw e; cold = true; }");
  const APIh = await serve(Rh);
  const h2 = await call(APIh, 'POST', `/api/browser/profiles/${here.id}/restart`);
  ok(h2.status !== 404 && hubCli().length > n0, 'CONTROL (any profile cold-starts): this computer\'s profile is launched by a restart', h2);
  setupWith(R);
  try { await k.stop(here.id, { why: 'user' }); } catch { /* none */ } try { k.removeProfile(here.id); } catch { /* none */ }
  // F2 · fail(): a key minted by THIS call rides a refused answer (B-f7ab verify r2) — an inline comment had eaten the spread
  const late = { activeSessions: new Map([['s-1', { name: 'conv' }]]), ensureBrowserKey: () => ({ ok: true, key: 'bk-1a2b3c4d', minted: true, origin: 'new' }) };
  setupWith(R, late);
  const a1 = await call(API, 'POST', '/api/browser/attach', { sessionId: 's-1', profile: 'bp-deadbeef' });
  const Rm = mutant('src/routes/browser.js', " ? { step: e.step } : {}), ...(res.locals && res.locals.minted", " ? { step: e.step } : {}), // eaten ...(res.locals && res.locals.minted");
  const APIm = await serve(Rm); setupWith(Rm, late);
  const a2 = await call(APIm, 'POST', '/api/browser/attach', { sessionId: 's-1', profile: 'bp-deadbeef' });
  ok(a1.status === 404 && gateOf(a1.json.minted) && a1.json.minted.key === 'bk-1a2b3c4d' && a2.status === 404 && !a2.json.minted, 'a refused answer still carries the key this call minted (CONTROL: the comment-eaten line drops it)', { a1: a1.json, a2: a2.json });
  setupWith(R);
  // F1 · Browse yourself on this computer's profile whose backend cannot run: the verdict's own words (rule 5), before start()
  const ctl = { off: false };
  const kOf = (KK, dir) => { fs.mkdirSync(dir, { recursive: true }); return KK.create({ dataDir: dir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { },
    providers: { row: (x) => B.providerRow(x), control: (x, o) => (ctl.off ? { ok: false, code: 'provider_unavailable', error: 'cloakbrowser is not installed' } : B.providerControl(x, o)) },
    getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false, access, hostKnown: (h) => access.hostKnown(h) }); };
  const browseErr = async (kk) => { ctl.off = false; const pl = kk.createProfile({ label: 'Cloaked' }, owner); ctl.off = true; try { await kk.browse(pl.id); return null; } catch (e) { return e; } finally { ctl.off = false; } };
  const e1 = await browseErr(kOf(K, path.join(ROOT, 'data-f1')));
  const Kc = mutant('src/server/browser-keeper.js', 'hostKnown: p && p.host ? knownHost(p.host) : true, control: p && !isEph(p)', 'hostKnown: p && p.host ? knownHost(p.host) : true, eaten: p && !isEph(p)');
  const e2 = await browseErr(kOf(Kc, path.join(ROOT, 'data-f1c')));
  ok(gateOf(e1) && e1.code === 'backend_unavailable' && gateOf(/can't run on this computer right now/.test(e1.message)) && gateOf(e2) && !/can't run on this computer right now/.test(e2.message), 'Browse yourself, its backend unavailable: the verdict\'s own words (CONTROL: without `control` the start\'s raw sentence)', { e1: e1 && e1.message, e2: e2 && e2.message });
}


// ═══ ④ B-e799: THE MANAGER'S STOP OF A PAIRED MACHINE'S BROWSER — the keeper asks for the outcome and reads its FIELDS ═══
// The real keeper + access layer + the machine's real op over the stand-in runtime. FREED only on «stopped»; every other outcome
// is its own why; an agent that predates the answer is refused by name and NOTHING moves. RED: a keeper copy that reads the op's
// words (the release's road) — a browser of another namespace holding the folder there reads as FREED.
console.log('— ④ the manager\'s stop of a paired machine\'s browser: the outcome in fields, an old agent refused by name');
{
  const q = k.createProfile({ label: 'Reports on the Mac', host: 'dev-mac' }, owner);
  const qns = S.placeOf(mac.bs, q.id).ns, qdir = S.placeOf(mac.bs, q.id).dir;
  const start = async (kk, id) => { try { await kk.start(id, { why: 'user' }); } catch (e) { return e; } return (kk.browserOf(id) || {}).state === 'ready'; };
  const live = (kk, id) => B.isLiveBrowser(kk.browserOf(id));
  const info0 = mac.bs.runtime.info;
  mac.bs.stopGraceMs = 50;
  try {
    ok(await start(k, q.id) === true, 'B-e799: the named profile runs on dev-mac (the keeper\'s own start)');
    const row = k.stopRows().find((r) => r.id === q.id);
    ok(gateOf(row) && row.kind === 'profile' && row.machine === 'dev-mac' && row.tabsKept === false, 'B-e799: its stop row is a NAMED PROFILE on its machine (kind profile, machine dev-mac; its tabs are not kept — as a named profile here)', row);
    // (a) the machine's agent predates the answer (dev-mac announces no `browser-stop-facts`): refused BY NAME, nothing moves
    const launches0 = mac.st.launches.length;
    let e1 = null; try { await k.managerStop(q.id); } catch (e) { e1 = e; }
    ok(gateOf(e1) && e1.code === 'stop_facts_unsupported' && gateOf(/updates it by itself when the machine next connects/.test(e1.message)) && gateOf(live(k, q.id)) && mac.st.running.get(qns) === true && verdictOf(access.forwards().some((f) => f.hostId === 'dev-mac')),
      'B-e799: an agent that predates the structured answer — refused stop_facts_unsupported by name; the record, the browser there and its forward are untouched', { code: e1 && e1.code, live: live(k, q.id) });
    CAPS['dev-mac'].push('browser-stop-facts');
    // (b) «stopped»: freed, the record stopped by the manager, nothing left in its error field
    const r1 = await k.managerStop(q.id);
    const rec1 = k.browserOf(q.id);
    ok(r1.freed === true && !live(k, q.id) && rec1.stoppedBy === 'manager' && !rec1.lastError && !mac.st.running.get(qns), 'B-e799: outcome «stopped» ⇒ FREED: the browser gone there, the record stopped by the manager, no residue', { r1, lastError: rec1 && rec1.lastError });
    // (c) «survived»: a daemon alive after the grace there ⇒ NOT freed, its pid named (the op never signals it)
    ok(await start(k, q.id) === true && mac.st.launches.length > launches0, 'B-e799: started again');
    mac.bs.runtime.info = async (ns) => ({ active: ns === qns, pid: ns === qns ? process.pid : null });
    const r2 = await k.managerStop(q.id);
    ok(r2.freed === false && verdictOf(new RegExp(`still running there after the stop \\(pid ${process.pid}\\)`).test(r2.why || '')), 'B-e799: outcome «survived» ⇒ NOT freed, the surviving pid named', r2);
    // (d) «not_ours»: nothing of ours ran there, and a browser VibeSpace did not start holds the profile's folder (its lock facts INJECTED
    // through the stand-in machine: a holder that NAMES the folder and carries no mark of ours — the lock verdict calls it the user's) ⇒ NOT freed
    const personLock = (dir) => ({ lock: { host: os.hostname(), pid: 4321 }, holder: { pid: 4321, alive: true, starttime: 777, cmdline: ['chrome', `--user-data-dir=${dir}`].join('\0'), dirs: [dir], parentIsDaemon: false } });
    mac.bs.runtime.info = info0;
    ok(await start(k, q.id) === true, 'B-e799: started again');
    mac.bs.runtime.info = async () => ({ active: false, pid: null });
    mac.bs.lockFactsOf = personLock;
    const r3 = await k.managerStop(q.id);
    delete mac.bs.lockFactsOf;
    ok(r3.freed === false && gateOf(/a browser VibeSpace did not start holds this profile's folder there/.test(r3.why || '')) && verdictOf(/pid 4321/.test(r3.why || '')), 'B-e799: outcome «not_ours» ⇒ NOT freed — a browser of another namespace holds its folder there, its pid named, left running', r3);
    // RED: the release's road — a keeper copy that reads only the op's words — reads the same machine answer as FREED
    const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const MK = mutantCopies('rps-stop-facts', REPO);
    const KT = MK.load('src/server/browser-keeper.js', anchored(anchored(KSRC, "          if (r && typeof r.outcome === 'string') {", "          if (false) {", 'b-e799-no-fields'), "    if (remote) {\n      const o = stopOutcomes.get(profileId) || null;", "    if (false) {\n      const o = stopOutcomes.get(profileId) || null;", 'b-e799-text-road'), 'b-e799-text-road');
    const kT = KT.create({ dataDir: path.join(ROOT, 'data-e799-red'), homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { },
      getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false, access, hostKnown: (h) => access.hostKnown(h) });
    const qT = kT.createProfile({ label: 'Reports, read by words', host: 'dev-mac' }, owner);
    mac.bs.runtime.info = info0;
    const startedT = await start(kT, qT.id);
    mac.bs.runtime.info = async () => ({ active: false, pid: null });
    mac.bs.lockFactsOf = personLock;
    const rT = await kT.managerStop(qT.id);
    delete mac.bs.lockFactsOf;
    ok(startedT === true && rT.freed === true, 'B-e799 RED: a keeper that reads the op\'s words (the release\'s road) calls the same answer FREED while a browser of another namespace holds the folder there', rT);
    try { kT.shutdown(); } catch { /* none */ }
    // (e) round wvdrkjdvx (4): A PERSON'S OWN STOP KEEPS ITS ROAD on a new agent — no facts asked, so the machine answers today's
    // shape and the keeper reads its words as before (a surviving daemon said in the record's error field, the record stopped)
    mac.bs.runtime.info = info0;
    ok(await start(k, q.id) === true, 'B-e799: started again');
    mac.bs.runtime.info = async (ns) => ({ active: ns === qns, pid: ns === qns ? process.pid : null });
    let personAnswer = null; const call0 = access.call; access.call = async (...a) => { const r = await call0(...a); if (a[1] === 'stop') personAnswer = r; return r; };
    try { await k.stop(q.id, { why: 'user' }); } finally { access.call = call0; }
    const recP = k.browserOf(q.id);
    ok(gateOf(personAnswer) && !('outcome' in personAnswer) && !live(k, q.id) && recP.stoppedBy === 'user' && verdictOf(/daemon pid \d+ is still alive after close --all/.test(recP.lastError || '')), 'B-e799 (round wvdrkjdvx 4): a person\'s own stop asks no facts — the machine answers today\'s shape and the keeper reads its words as before (its road kept)', { answer: personAnswer, lastError: recP && recP.lastError });
  } finally { mac.bs.runtime.info = info0; delete mac.bs.stopGraceMs; }
}

// ═══ 主开发 r9426 (row B-ae3c): THE PAIRED MACHINE's END decides its socket root ONCE, at install, as the hub's keeper does — a long
// home with no runtime folder runs every op under the short per-user folder; with a runtime folder nothing is set (the release's
// environment); a planted short folder refuses a start BY NAME before anything is made on the machine. Over a stand-in exec that
// records each call's env; every path under one short scratch root of the run's own (removed in the finally). RED: the release's install ═══
console.log('— ⑥ B-ae3c: a paired machine on a long home with no runtime folder runs its browser under the short socket folder');
{
  const SB6 = scratch('rpsae3c'), uid6 = typeof process.getuid === 'function' ? process.getuid() : null, SHORT6 = path.join(SB6, `vs-ab-${uid6}`);
  const HOME6 = path.join(SB6, 'home-long-' + 'h'.repeat(30)), XDG6 = path.join(SB6, 'x');
  try {
    const seen = [];
    const stub = (bin, args, opts, cb) => { seen.push({ verb: args.slice(0, 2).join(' '), sd: (opts && opts.env && opts.env.AGENT_BROWSER_SOCKET_DIR) || null }); cb(null, JSON.stringify({ success: true, data: { active: false } }) + '\n', ''); };
    const installed = (Smod, env) => Smod.install({ env: { HOME: HOME6, PATH: PATH_ENV, ...env }, homeDir: HOME6, execFileImpl: stub, socketDirBase: SB6, platform: 'linux' });
    const long6 = installed(S, {});
    const atInstall6 = { needed: !!long6.socket.needed, use: long6.socket.use || null, made: fs.existsSync(SHORT6) };   // r13949: decided by NAME — nothing made or judged on the agent's main loop
    const n1 = seen.length; await S.runBrowserServeOp(long6, 'status', { profileId: 'bp-0000000e' });
    const ord6 = installed(S, { XDG_RUNTIME_DIR: XDG6 });
    const n2 = seen.length; await S.runBrowserServeOp(ord6, 'status', { profileId: 'bp-0000000e' });
    ok(atInstall6.needed && atInstall6.use === null && atInstall6.made === false && long6.socket.use === SHORT6 && seen.slice(n1, n2).length > 0 && seen.slice(n1, n2).every((x) => x.sd === SHORT6) && !ord6.socket.needed && seen.slice(n2).length > 0 && seen.slice(n2).every((x) => x.sd === null),
      '⑥ B-ae3c + r13949: the paired machine decides ONCE at install, by NAME (no folder made there, nothing on its main loop) — a long home with no runtime folder: its first op judges the folder by the bounded look and runs under it; with a runtime folder: no variable, the release\'s environment', { atInstall6, long: { needed: long6.socket.needed, use: long6.socket.use }, seen });
    // RED (the release's install, r13949): a copy whose install judges the folder there — made on the main loop before any op
    { const sSrcI6 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'); fs.rmSync(SHORT6, { recursive: true, force: true });
      const InstS = mutantCopies('rps-r13949-install', REPO).load('src/browser-serve.js', anchored(sSrcI6, "machineSocketRoot({ env, homeDir, platform, base: socketDirBase, log, look: false })", "machineSocketRoot({ env, homeDir, platform, base: socketDirBase, log, look: true })   /* RED: judged at install */", 'the install decides by name'), 'install');
      const inst6 = installed(InstS, {});
      ok(fs.existsSync(SHORT6) && inst6.socket.use === SHORT6, 'RED (the release\'s install: the folder judged and made at install, on the agent\'s main loop) — the folder stands before any op; the first ⑥ leg is red on it', { made: fs.existsSync(SHORT6), use: inst6.socket.use || null }); }
    const SBP6 = path.join(SB6, 'p'), elsewhere6 = path.join(SB6, 'elsewhere'); for (const d of [SBP6, elsewhere6]) fs.mkdirSync(d, { recursive: true });
    try {
      fs.symlinkSync(elsewhere6, path.join(SBP6, `vs-ab-${uid6}`));
      // r9530 (1) / r9635: decided at install, its folder LOOKED AT AGAIN at each start, through install's own runtime (one object
      // holds the decision and the reader every op reads) — judged by the ROOT each call CARRIED and the folder as it stood then
      const serveStarts = async (Smod, tag, { base, plant }) => {
        const m6 = machine('b-ae3c-' + tag), carried = [], short6 = path.join(base, `vs-ab-${uid6}`);
        const dirOk6 = (d) => { try { const ls = fs.lstatSync(d); return ls.isDirectory() && !ls.isSymbolicLink() && (ls.mode & 0o777) === 0o700; } catch { return false; } };
        const stub6 = (bin, args, opts, cb) => { const sd = (opts && opts.env && opts.env.AGENT_BROWSER_SOCKET_DIR) || null; carried.push({ verb: args.slice(0, 2).join(' '), sd, dirOk: sd ? dirOk6(sd) : null }); cb(null, JSON.stringify({ success: true, data: { active: false } }) + '\n', ''); };
        if (plant) { try { fs.symlinkSync(elsewhere6, short6); } catch { /* planted already */ } }
        const bsI = Smod.install({ env: { HOME: HOME6, PATH: PATH_ENV }, homeDir: HOME6, execFileImpl: stub6, socketDirBase: base, platform: 'linux', displayProbe: m6.bs.displayProbe });
        bsI.facts = m6.bs.facts;   // the fake machine's CLI facts: no real binary is asked
        const startOnce = async () => { const n0 = carried.length; const r = await Smod.runBrowserServeOp(bsI, 'start', { profileId: 'bp-0000000e' }); return { ok: !!r.ok, code: r.code || null, error: String(r.error || ''), calls: carried.slice(n0) }; };   // the refusal's WHOLE words: its cause and its way out stand past any cut
        const first = await startOnce();
        if (plant) fs.unlinkSync(short6); else fs.rmSync(short6, { recursive: true, force: true });   // put right / the folder gone
        const second = await startOnce();
        try { fs.rmSync(short6, { recursive: true, force: true }); } catch { }
        return { first, second, short6 };
      };
      const underShort = (r, d) => r.code !== 'socket_dir_unavailable' && r.calls.some((x) => x.verb.startsWith('open')) && r.calls.every((x) => x.sd === d && x.dirOk === true);
      const P6 = await serveStarts(S, 'planted', { base: SBP6, plant: true });
      ok(!P6.first.ok && P6.first.code === 'socket_dir_unavailable' && /SYMLINK/.test(P6.first.error) && /no restart/.test(P6.first.error) && /XDG_RUNTIME_DIR/.test(P6.first.error) && P6.first.calls.length === 0,
        '⑥ B-ae3c: a PLANTED short folder on the paired machine — its start refused BY NAME with the cause and the way out, nothing asked of the driver', P6.first);
      ok(underShort(P6.second, P6.short6), '⑥ B-ae3c (r9530 (1), r9636 (5)): put right, the paired machine\'s next start looks again and EVERY call it makes carries the short folder, a real folder of ours at that call (no restart)', P6.second);
      const SBG6 = path.join(SB6, 'g'); fs.mkdirSync(SBG6, { recursive: true });
      const G6 = await serveStarts(S, 'gone', { base: SBG6, plant: false });
      ok(underShort(G6.first, G6.short6) && underShort(G6.second, G6.short6), '⑥ B-ae3c (r9635): the decided folder REMOVED while the machine runs — its next start makes it again before any call of the driver, and every call carries it', { first: G6.first.calls, second: G6.second.calls });
      const sSrcK6 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
      const KeptS = mutantCopies('rps-b-ae3c-kept', REPO).load('src/browser-serve.js', anchored(sSrcK6, "    if (bs.socket && bs.socket.needed) { const looked = await require('./socket-dir.js').lookSocketRoot(bs.socket,", "    if (false) { const looked = await require('./socket-dir.js').lookSocketRoot(bs.socket,   /* RED: never looked at again */", 'the look at each start'), 'kept');
      const PK6 = await serveStarts(KeptS, 'kept', { base: SBP6, plant: true });
      const GK6 = await serveStarts(KeptS, 'kept-gone', { base: SBG6, plant: false });
      ok(PK6.second.code === 'socket_dir_unavailable' && !underShort(GK6.second, GK6.short6), 'RED (a copy that never looks again) — the folder put right, its start is still refused; the folder gone, it is handed to the driver missing: both legs above are red on it', { planted: PK6.second, gone: GK6.second.calls });
      // 主开发 r9966 (i): A LOOK THE TEMP FOLDER DID NOT ANSWER NEVER REPLACES THE MACHINE's HELD ROOT — browser A runs under the short
      // folder; a start of B meets a look that never answers (refused by name); A's Stop still carries the short folder
      const keepHeld = async (Smod, tag) => {
        const base = path.join(SB6, 'k' + tag); fs.mkdirSync(base, { recursive: true });
        const m6 = machine('b-ae3c-held-' + tag), carried = [], short6 = path.join(base, `vs-ab-${uid6}`);
        const stub6 = (bin, args, opts, cb) => { const sd = (opts && opts.env && opts.env.AGENT_BROWSER_SOCKET_DIR) || null; carried.push({ verb: args.slice(0, 2).join(' '), sd }); cb(null, JSON.stringify({ success: true, data: { active: false } }) + '\n', ''); };   // the stand-in that serveStarts uses
        const bsI = Smod.install({ env: { HOME: HOME6, PATH: PATH_ENV }, homeDir: HOME6, execFileImpl: stub6, socketDirBase: base, platform: 'linux', displayProbe: m6.bs.displayProbe });
        bsI.facts = m6.bs.facts;
        const out = { short6 };
        try {
          const na = carried.length; const a = await Smod.runBrowserServeOp(bsI, 'start', { profileId: 'bp-0000000e' }); out.a = { code: a.code || null, calls: carried.slice(na) };   // the stand-in's open answers no browser: judged by the calls, as serveStarts' legs are
          bsI.lookCheck = () => new Promise(() => { }); bsI.lookBoundMs = 150;   // the temp folder stops answering
          const b = await Smod.runBrowserServeOp(bsI, 'start', { profileId: 'bp-0000000f' }); out.b = { ok: !!b.ok, code: b.code || null, error: String(b.error || '') };
          // r13949: the Stop while the temp folder STILL does not answer — the held root needs no look (an op that is not a start looks
          // only where no folder is held)
          const n0 = carried.length; await Smod.runBrowserServeOp(bsI, 'stop', { profileId: 'bp-0000000e' }); out.stop = carried.slice(n0);
          delete bsI.lookCheck; delete bsI.lookBoundMs;
        } finally { try { fs.rmSync(base, { recursive: true, force: true }); } catch { } }
        return out;
      };
      const heldOk = (o) => o.a.code !== 'socket_dir_unavailable' && o.a.calls.some((x) => x.verb.startsWith('open')) && o.a.calls.every((x) => x.sd === o.short6) && !o.b.ok && o.b.code === 'socket_dir_unavailable' && /did not answer in time/.test(o.b.error) && o.stop.length > 0 && o.stop.every((x) => x.sd === o.short6);
      const held6 = async (pr) => { const keep = setInterval(() => { }, 1000); try { return await pr; } finally { clearInterval(keep); } };   // the look's bound is unref'd: the leg holds the loop
      const KH6 = await held6(keepHeld(S, 'k'));
      ok(heldOk(KH6), '⑥ B-ae3c (r9966 (i)): ON THE PAIRED MACHINE, a look the temp folder did not answer never replaces the held root — the start that met it is refused by name, and the running browser\'s Stop still carries the short folder', KH6);
      const NoHoldS = mutantCopies('rps-r9966', REPO).load('src/browser-serve.js', anchored(sSrcK6, " if (looked.refusedKind === 'unanswered') return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(looked, looked.refused) };", "   /* RED: the unanswered look replaces the held root */", 'the held root\'s guard'), 'nohold');
      const KHR6 = await held6(keepHeld(NoHoldS, 'r'));
      ok(!heldOk(KHR6) && (KHR6.stop.length === 0 || KHR6.stop.some((x) => x.sd !== KHR6.short6)), 'RED (the unanswered look written over the held root, the follow\'s form) — the running browser\'s Stop is refused or runs under the long folder and misses it; the leg above is red on it', KHR6);
    } finally { for (const d of [SBP6, elsewhere6]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
    // RED: the release's install (no decision) — the long home's ops carry no short folder
    const sSrc6 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
    const RelS = mutantCopies('rps-b-ae3c', REPO).load('src/browser-serve.js', anchored(sSrc6, "  return require('./socket-dir.js').decideSocketRoot({ names: B.KEEPER_SOCKET_NAMES,", "  return { needed: false };   /* RED: the release — no decision */\n  return require('./socket-dir.js').decideSocketRoot({ names: B.KEEPER_SOCKET_NAMES,", 'the machine decides its socket root'), 'release');
    const rel6 = installed(RelS, {});
    const n3 = seen.length; await rel6.runtime.info('vs-bp-0000000e', {});
    ok(!rel6.socket.use && seen.slice(n3).length > 0 && seen.slice(n3).every((x) => x.sd === null), 'RED (the release\'s install) — on the long home its ops carry no short folder (the real driver refuses the 104-byte socket); the first ⑥ leg is red on it', { seen: seen.slice(n3) });
    // ═══ r13949 / r13952: THE FIRST LOOK — (a) refused or past its bound: the first op that is not a start is refused BY NAME (as a start
    // is), never run with no folder and never hung, and the refusal is never kept; (b) two first ops at once share ONE look, a later start
    // looks for itself. Each with its RED in a copy of src/browser-serve.js ═══
    {
      const SD7 = require('../src/socket-dir.js'), elsewhere7 = path.join(SB6, 'elsewhere7'); fs.mkdirSync(elsewhere7, { recursive: true });
      const hold7 = async (pr) => { const keep = setInterval(() => { }, 1000); try { return await pr; } finally { clearInterval(keep); } };   // the look's bound is unref'd
      const lookIn = (Smod, tag, { plant = false, hang = false, count = null } = {}) => {
        const base = path.join(SB6, 'f' + tag); fs.mkdirSync(base, { recursive: true });
        const short = path.join(base, `vs-ab-${uid6}`), calls = [], m7 = machine('first-look-' + tag);
        const stub7 = (bin, args, opts, cb) => { calls.push({ verb: args.slice(0, 2).join(' '), sd: (opts && opts.env && opts.env.AGENT_BROWSER_SOCKET_DIR) || null }); cb(null, JSON.stringify({ success: true, data: { active: false } }) + '\n', ''); };
        if (plant) fs.symlinkSync(elsewhere7, short);
        const bsF = Smod.install({ env: { HOME: HOME6, PATH: PATH_ENV }, homeDir: HOME6, execFileImpl: stub7, socketDirBase: base, platform: 'linux', displayProbe: m7.bs.displayProbe });
        bsF.facts = m7.bs.facts;
        if (hang) { bsF.lookCheck = () => new Promise(() => { }); bsF.lookBoundMs = 150; }
        if (count) bsF.lookCheck = async (d, o) => { count.n++; await new Promise((r) => setTimeout(r, 40)); return SD7.ownedSocketDirAsync(d, o); };
        return { bsF, short, calls };
      };
      const status7 = (Smod, bsF, id = 'bp-0000000e') => Smod.runBrowserServeOp(bsF, 'status', { profileId: id });
      const refusedFirst = async (Smod, tag) => {
        const { bsF, short, calls } = lookIn(Smod, tag, { plant: true });
        const r1 = await status7(Smod, bsF), c1 = calls.length;
        fs.unlinkSync(short);   // put right
        const r2 = await status7(Smod, bsF);
        return { r1: { ok: !!r1.ok, code: r1.code || null, error: String(r1.error || '') }, c1, r2: { ok: !!r2.ok, code: r2.code || null }, after: calls.slice(c1), short };
      };
      const silentFirst = async (Smod, tag) => {
        const { bsF, short, calls } = lookIn(Smod, tag, { hang: true });
        const r1 = await status7(Smod, bsF), c1 = calls.length;   // it answers at all: the look's own bound ended the wait (its words say so)
        delete bsF.lookCheck; delete bsF.lookBoundMs;
        const r2 = await status7(Smod, bsF);
        return { r1: { code: r1.code || null, error: String(r1.error || '') }, c1, r2: { code: r2.code || null }, after: calls.slice(c1), short };
      };
      const countLooks = async (Smod, tag) => {
        const count = { n: 0 }, { bsF, short, calls } = lookIn(Smod, tag, { count });
        const [a, b] = await Promise.all([status7(Smod, bsF, 'bp-0000000e'), status7(Smod, bsF, 'bp-0000000f')]);
        const afterTwo = count.n;
        await Smod.runBrowserServeOp(bsF, 'start', { profileId: 'bp-0000000e' });   // the stand-in's open answers no browser: judged by its look
        return { afterTwo, afterStart: count.n, a: a.code || null, b: b.code || null, sd: [...new Set(calls.map((x) => x.sd))], short };
      };
      const refusedOk = (o) => o.r1.code === 'socket_dir_unavailable' && /SYMLINK/.test(o.r1.error) && o.c1 === 0 && o.r2.code === null && o.after.length > 0 && o.after.every((x) => x.sd === o.short);
      const silentOk = (o) => o.r1.code === 'socket_dir_unavailable' && /did not answer in time/.test(o.r1.error) && o.c1 === 0 && o.r2.code === null && o.after.length > 0 && o.after.every((x) => x.sd === o.short);
      const countOk = (o) => o.afterTwo === 1 && o.afterStart === 2 && !o.a && !o.b && o.sd.length === 1 && o.sd[0] === o.short;
      const RF = await hold7(refusedFirst(S, 'refused'));
      ok(refusedOk(RF), '⑥ r13952 (a): the FIRST op that is not a start meets a folder that is not ours — refused BY NAME as a start is (nothing asked of the driver, no op run with no folder); put right, the next op looks again and runs under the short folder (the refusal never kept)', RF);
      const SF = await hold7(silentFirst(S, 'silent'));
      ok(silentOk(SF), '⑥ r13952 (a): a first look past its bound — that op is refused by name WITHIN the bound (never hung on it), and the next op looks again and runs under the short folder', SF);
      const CL = await hold7(countLooks(S, 'count'));
      ok(countOk(CL), '⑥ r13952 (b): two first ops at once SHARE ONE look (1 check), and a later start still looks for itself (2); every call under the short folder', CL);
      const sSrcF7 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), MF7 = mutantCopies('rps-r13952', REPO);
      const NoFolderS = MF7.load('src/browser-serve.js', anchored(sSrcF7, " if (bs.socket && bs.socket.needed && bs.socket.fits !== false && !bs.socket.use) return { ok: false, code: 'socket_dir_unavailable', error: B.socketRootRefusal(bs.socket, bs.socket.refused) }; }", " }   /* RED: the op runs with no folder */", 'the first look\'s refusal'), 'nofolder');
      const RFr = await hold7(refusedFirst(NoFolderS, 'refused-red'));
      ok(!refusedOk(RFr) && RFr.c1 > 0, 'RED (a copy whose op runs after a refused first look) — the driver is asked with no folder; the (a) leg is red on it', RFr);
      const KeptRefS = MF7.load('src/browser-serve.js', anchored(sSrcF7, "if (!d || !d.needed || d.fits === false || d.use) return null;", "if (!d || !d.needed || d.fits === false || d.use || d.refused) return null;   /* RED: the refusal kept */", 'the first look looks again'), 'keptref');
      const RFk = await hold7(refusedFirst(KeptRefS, 'kept-red'));
      ok(!refusedOk(RFk) && RFk.r2.code === 'socket_dir_unavailable', 'RED (a copy that keeps the first look\'s refusal) — put right, the next op is still refused; the (a) leg is red on it', RFk);
      const EachS = MF7.load('src/browser-serve.js', anchored(anchored(sSrcF7, "  if (!bs.firstLook) {", "  if (true) {   /* RED: every op looks for itself */", 'the one look in flight'), "...(bs.lookCheck ? { check: bs.lookCheck } : {})", "...(bs.lookCheck ? { check: (...a) => bs.lookCheck(...a) } : {})   /* RED: a check of its own, never joined */", 'the look\'s check'), 'each');
      const CLr = await hold7(countLooks(EachS, 'count-red'));
      ok(!countOk(CLr) && CLr.afterTwo === 2, 'RED (a copy where each op starts a look of its own with a check of its own) — two first ops make two looks at once; the (b) leg is red on it', CLr);
      try { fs.rmSync(elsewhere7, { recursive: true, force: true }); } catch { }
    }
  } finally { try { fs.rmSync(SB6, { recursive: true, force: true }); } catch { } }
}


// ═══ 主开发 r9527 (WAY A): A PAIRED MACHINE's FAILED START — the driver's OWN words on the OWNER's ROW, as a start on the hub says them
// (record 3281's order: its JSON reply first), and TODAY's words in every reply an agent reads. Over a machine whose driver refuses the
// launch on stdout. REDS: the release's machine (no words beside its refusal), an access layer that drops them, and a keeper whose remote
// catch writes today's words on the row ═══
console.log('— ⑦ r9527: a paired machine\'s failed start — the driver\'s own words on the owner\'s row, today\'s words in every reply');
{
  const WORDS = "✗ the stand-in driver's own sentence: Chrome exited before its DevTools answered (code 21)";
  const say = machine('dev-say', { platform: 'linux', files: ['/usr/bin/google-chrome'], failSay: WORDS });
  const m7 = await S.runBrowserServeOp(say.bs, 'start', { profileId: 'bp-0000000a' });
  ok(!m7.ok && m7.code === 'launch_failed' && m7.said === WORDS && /^the browser did not start: Command failed/.test(String(m7.error)) && !String(m7.error).includes(WORDS),
    '⑦ r9527: the paired machine\'s failed start answers TODAY\'s words as its error (what every reply carries) and the driver\'s OWN sentence beside them (said, record 3281\'s order)', m7);
  const M7 = mutantCopies('rps-r9527', REPO);
  const RelS7 = M7.load('src/browser-serve.js', anchored(fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), ", said: B.driverFailText(r).text, display: plan.fact };", ", display: plan.fact };   /* RED: the release */", 'the driver\'s words beside the refusal'), 'release');
  const mr7 = await RelS7.runBrowserServeOp(say.bs, 'start', { profileId: 'bp-0000000a' });
  ok(!mr7.ok && mr7.said === undefined, 'RED (the release\'s machine): no driver words beside its refusal — the leg above is red on it', mr7);
  // 主开发 r15311 (2): a start whose time ran out — the driver's clock (its sentence at 0.38.2 is about a page: cli/src/native/browser.rs `to_ai_friendly_error`), on stdout (its JSON
  // mode) and on stderr; and the runtime's own bound, with no word of the driver
  const CLOCK = '✗ Operation timed out. The page may still be loading or the element may not exist.', sSrc7 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
  const clockM = (tag, how) => { const m = machine(`dev-clock-${tag}`, { platform: 'linux', files: ['/usr/bin/google-chrome'], ...how }); if (how.silent) m.bs.runtime.launch = async () => ({ ok: false, code: 1, stdout: '', stderr: '', json: null, error: 'Command failed: /x/driver open about:blank', killed: true, signal: 'SIGTERM' }); return m; };
  const clockOf = async (Smod, tag, how) => { const r = await Smod.runBrowserServeOp(clockM(tag, how).bs, 'start', { profileId: 'bp-0000000d' }); return { ok: r.ok, code: r.code || null, error: String(r.error || ''), said: String(r.said || '') }; };
  const toldAs = (o, w) => !o.ok && o.code === 'launch_failed' && o.error === `the browser did not start${w === B.START_NO_ANSWER ? ' in time' : ''}: ${w}` && o.said === w;
  const c1 = await clockOf(S, 'out', { failSay: CLOCK }), c2 = await clockOf(S, 'err', { failErr: CLOCK }), c4 = await clockOf(S, 'cut', { silent: true });
  ok(toldAs(c1, B.START_TIMED_OUT) && toldAs(c2, B.START_TIMED_OUT) && toldAs(c4, B.START_NO_ANSWER), 'r15311: a paired machine\'s start whose time ran out is told as a start, in the reply and on the row: by the driver\'s clock, or by ours with no word of the driver', { c1, c2, c4 });
  const RelC = M7.load('src/browser-serve.js', anchored(sSrc7, 'const u = r.ok ? null : B.startUnreadyOf(B.driverFailText(r));', 'const u = null;   /* RED: the words as they came */', 'the start\'s own words'), 'clock');
  const c3 = await clockOf(RelC, 'red', { failErr: CLOCK }), c5 = await clockOf(RelC, 'red-cut', { silent: true });
  ok(/page may still be loading/.test(c3.error) && /Command failed: \/x\/driver/.test(c5.error), 'RED (the release\'s machine): the person reads of a page that is still loading, or the driver\'s path, for a browser that never came up', { c3, c5 });
  // the hub: the keeper's remote start through the access layer, the machine reached as every paired machine of this suite is
  MACH['dev-say'] = say; CAPS['dev-say'] = ['browser-serve'];
  { const self = { connect: async () => ({ info: { capabilities: CAPS['dev-say'] } }), _request: async ({ action, params }) => ({ result: await S.runBrowserServeOp(say.bs, action, params) }) };
    devices['dev-say'] = { browserServe: (action, params) => DeviceManager.prototype.browserServe.call(self, action, params), tcpForward: async () => { throw new Error('no browser runs there'); } }; }
  // …and one whose agent is from before r15311 (2): its driver's sentence comes over the wire as it is
  MACH['dev-old'] = clockM('old', { failSay: CLOCK }); CAPS['dev-old'] = ['browser-serve'];
  { const self = { connect: async () => ({ info: { capabilities: CAPS['dev-old'] } }), _request: async ({ action, params }) => ({ result: await RelC.runBrowserServeOp(MACH['dev-old'].bs, action, params) }) };
    devices['dev-old'] = { browserServe: (action, params) => DeviceManager.prototype.browserServe.call(self, action, params), tcpForward: async () => { throw new Error('no browser runs there'); } }; }
  const hubStart = async (Kmod, Amod, tag, host = 'dev-say') => {
    const acc7 = Amod.create({ hosts, env: () => ({ PATH: PATH_ENV, HOME }), homeDir: HOME, install: false, log });
    const D7 = path.join(ROOT, 'data-r9527-' + tag); fs.mkdirSync(D7, { recursive: true });
    const k7 = Kmod.create({ dataDir: D7, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => { },
      getTelemetry: () => null, liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false, access: acc7, hostKnown: (h) => acc7.hostKnown(h) });
    try {
      const p7 = k7.createProfile({ label: 'Says on the machine ' + tag, host }, owner);
      let thrown = null; try { await k7.start(p7.id); } catch (e) { thrown = { code: (e && e.code) || null, message: String((e && e.message) || e) }; }
      const rec7 = k7.browserOf(p7.id);
      return { thrown, lastError: rec7 ? rec7.lastError : null };
    } finally { try { k7.shutdown(); } catch { } }
  };
  const rowOk = (o) => !!o.thrown && o.thrown.code === 'launch_failed' && !o.thrown.message.includes(WORDS) && /did not start: Command failed/.test(o.thrown.message) && o.lastError === `dev-say: the browser did not start: ${WORDS}`;
  const H7 = await hubStart(K, A, 'own');
  ok(rowOk(H7), '⑦ r9527: on the HUB, the person\'s row says the machine\'s driver words (as a start on the hub says its own), while the reply an agent reads keeps today\'s words', H7);
  const OLD7 = `dev-old: the browser did not start: ${B.START_TIMED_OUT}`, oldOk = (o) => !!o.thrown && o.thrown.code === 'launch_failed' && o.thrown.message === OLD7 && o.lastError === OLD7;
  const HO7 = await hubStart(K, A, 'old-agent', 'dev-old');
  const AO7 = M7.load('src/server/browser-access.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/browser-access.js'), 'utf8'), "const u = B.startUnreadyOf({ all: r.said });", 'const u = null;   /* RED: an older agent as it comes */', 'an older agent\'s start'), 'old-agent');
  const HOr = await hubStart(K, AO7, 'red-old-agent', 'dev-old');
  ok(oldOk(HO7), '⑦ r15311: a machine whose agent is older hands the driver\'s sentence about a page: on the hub the row and the reply tell a start', HO7);
  ok(!oldOk(HOr) && /page may still be loading/.test(String(HOr.lastError)), 'RED (an access layer that hands it on as it came): the row tells of a page that is still loading', HOr);
  const AR7 = M7.load('src/server/browser-access.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/browser-access.js'), 'utf8'), ", r && typeof r.said === 'string' && r.said ? { said: doorText(r.said, 300) } : {}", " /* RED: the words dropped */", 'the access layer carries the words'), 'access');
  const HA7 = await hubStart(K, AR7, 'red-access');
  const kSrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const KR7 = M7.load('src/server/browser-keeper.js', anchored(kSrc7, "const row = e && typeof e.said === 'string' && e.said ? `${p.host}: ${B.startSentence(B.maskSignIns(e.said))}` : null;", "const row = null;   /* RED: today's words on the row */", 'the remote catch\'s row'), 'keeper');
  const HK7 = await hubStart(KR7, A, 'red-keeper');
  ok(!rowOk(HA7) && !!HA7.thrown && HA7.lastError !== `dev-say: the browser did not start: ${WORDS}`, 'RED (an access layer that drops the words): the row says today\'s words — the hub leg above is red on it', HA7);
  ok(!rowOk(HK7) && !!HK7.thrown && HK7.lastError !== `dev-say: the browser did not start: ${WORDS}`, 'RED (a keeper whose remote catch writes today\'s words on the row): the hub leg above is red on it', HK7);
  // 主开发 r15332: a call our own bound ended: the driver goes on, so its browser can still come up — the row and the reply say «in time»
  MACH['dev-cut'] = clockM('cut-hub', { silent: true }); CAPS['dev-cut'] = ['browser-serve'];
  { const self = { connect: async () => ({ info: { capabilities: CAPS['dev-cut'] } }), _request: async ({ action, params }) => ({ result: await S.runBrowserServeOp(MACH['dev-cut'].bs, action, params) }) };
    devices['dev-cut'] = { browserServe: (action, params) => DeviceManager.prototype.browserServe.call(self, action, params), tcpForward: async () => { throw new Error('no browser runs there'); } }; }
  const CUT7 = `dev-cut: the browser did not start in time: ${B.START_NO_ANSWER}`, cutOk = (o) => !!o.thrown && o.thrown.code === 'launch_failed' && o.thrown.message === CUT7 && o.lastError === CUT7;
  const HC7 = await hubStart(K, A, 'cut', 'dev-cut');
  const KL7 = M7.load('src/server/browser-keeper.js', anchored(kSrc7, '${B.startSentence(B.maskSignIns(e.said))}', 'the browser did not start: ${B.maskSignIns(e.said)}', 'the row\'s sentence'), 'one-lead');   // stale-pins: kept — the one lead for every start, written back by this red control
  const HL7 = await hubStart(KL7, A, 'red-one-lead', 'dev-cut');
  ok(cutOk(HC7), '⑦ r15332: a paired machine\'s start our own bound ended: the row and the reply say it did not start in time', HC7);
  ok(!cutOk(HL7) && !!HL7.thrown && HL7.thrown.message === CUT7 && /did not start: its driver gave no answer/.test(String(HL7.lastError)), 'RED (a row with the one lead for every start): it says the browser did not start, and that browser can still come up', HL7);
  // 主开发 r9767: a NAMED control for WAY B — a keeper that puts the driver's words into the THROWN reply (the reply must keep today's words)
  const KB7 = M7.load('src/server/browser-keeper.js', anchored(kSrc7, "failed(e.code || 'launch_failed', `${p.host}: ${e.message}`, row)", "failed(e.code || 'launch_failed', row || `${p.host}: ${e.message}`, row)   /* RED: WAY B */", 'the thrown reply\'s words'), 'wayb');
  const HB7 = await hubStart(KB7, A, 'red-wayb');
  ok(!rowOk(HB7) && !!HB7.thrown && HB7.thrown.message.includes(WORDS), 'RED (WAY B: the driver\'s words in the thrown reply) — the reply an agent reads would carry them; the hub leg above is red on it', HB7);
}

// ═══ r13949 / r13952 (c)(d): ONE MASKING, THE MASK BEFORE THE CUT — a machine's failed start whose driver words carry a sign-in (a
// credential in a URL) straddling the cut: the agent masks before it cuts, in BOTH fields; the hub's door masks a machine's WHOLE text
// before it bounds it; THE MIXED PAIR both ways (a new agent with an older hub, a new hub with an older agent). REDS: an agent that cuts
// first, the release's agent and door together (no mask), a door that cuts first ═══
console.log('— ⑧ r13949: one masking for both fields of a failed start — the mask before the cut, the hub\'s door, the mixed pair');
{
  const CRED = ['https://alice', ':', 'opensesame', '@', 'mail.example.com/login'].join('');   // built at run time: a URL credential (what maskSignIns masks)
  const leaks = (t) => /alice|opens/.test(String(t || ''));
  const STRADDLE = 'x'.repeat(285) + ' ' + CRED + ' — the rest of the line';   // the credential begins at 286: a cut at 300 falls inside it
  const SHORT8 = 'the driver could not open ' + CRED;
  const agentRefusal = async (Smod, words, tag) => { const m = machine('mask-' + tag, { platform: 'linux', files: ['/usr/bin/google-chrome'], failErr: words }); const r = await Smod.runBrowserServeOp(m.bs, 'start', { profileId: 'bp-0000000c' }); return { code: r.code || null, error: String(r.error || ''), said: String(r.said || '') }; };
  const agentOk = (o) => o.code === 'launch_failed' && /^the browser did not start: x{20}/.test(o.error) && o.error.includes('https://***@') && o.said.includes('https://***@') && !leaks(o.error) && !leaks(o.said);
  const A8 = await agentRefusal(S, STRADDLE, 'agent');
  ok(agentOk(A8), '⑧ r13952 (c): the agent\'s refusal MASKS BEFORE IT CUTS, in both fields — a credential straddling the 300th character leaves no part of itself raw in error or said', A8);
  const sSrc8 = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), aSrc8 = fs.readFileSync(path.join(REPO, 'src/server/browser-access.js'), 'utf8'), M8 = mutantCopies('rps-r13949-mask', REPO);
  const ERR_NOW = "B.maskSignIns((r.stderr || r.error || r.stdout || '').trim()).slice(0, 300)";
  const CutFirstS = M8.load('src/browser-serve.js', anchored(sSrc8, ERR_NOW, "B.maskSignIns((r.stderr || r.error || r.stdout || '').trim().slice(0, 300))   /* RED: the cut first */", 'the agent masks before it cuts'), 'cutfirst');
  const A8c = await agentRefusal(CutFirstS, STRADDLE, 'agent-cutfirst');
  ok(!agentOk(A8c) && leaks(A8c.error), 'RED (an agent that cuts before it masks) — the credential\'s first half stays raw in error; the leg above is red on it', A8c);
  // the hub's door, over a device whose agent is this tree's or the release's, through this tree's door or the release's
  const OldS = M8.load('src/browser-serve.js', anchored(sSrc8, ERR_NOW, "(r.stderr || r.error || r.stdout || '').trim().slice(0, 300)   /* the release's agent: no mask on error */", 'the agent\'s error words'), 'oldagent');
  const OldA = M8.load('src/server/browser-access.js', anchored(anchored(aSrc8, "(r && r.error) ? doorText(r.error) : `browser-serve", "(r && r.error) || `browser-serve", 'the door\'s error words'), "{ said: doorText(r.said, 300) }", "{ said: r.said.slice(0, 300) }", 'the door\'s said words'), 'oldhub');   // stale-pins: kept — the release's door put back in a copy (the mixed pair's older hub), on purpose
  const hubSay = async (Smod, Amod, words, tag, reply = null) => {
    const id = 'dev-mask-' + tag, m = machine(id, { platform: 'linux', files: ['/usr/bin/google-chrome'], failErr: words });
    MACH[id] = m; CAPS[id] = ['browser-serve'];
    const self = { connect: async () => ({ info: { capabilities: CAPS[id] } }), _request: async ({ action, params }) => ({ result: reply ? reply : await Smod.runBrowserServeOp(m.bs, action, params) }) };
    devices[id] = { browserServe: (action, params) => DeviceManager.prototype.browserServe.call(self, action, params) };
    const acc = Amod.create({ hosts, env: () => ({ PATH: PATH_ENV, HOME }), homeDir: HOME, install: false, log });
    try { await acc.call(id, 'start', { profileId: 'bp-0000000c' }); return { thrown: null }; }
    catch (e) { return { thrown: { code: (e && e.code) || null, message: String((e && e.message) || ''), said: e && e.said != null ? String(e.said) : null } }; }
    finally { try { acc.shutdown(); } catch { } delete devices[id]; }
  };
  const hubOk = (o) => !!o.thrown && o.thrown.code === 'launch_failed' && o.thrown.message.includes('https://***@') && !leaks(o.thrown.message) && !leaks(o.thrown.said);
  const H8 = await hubSay(S, A, SHORT8, 'both-new');
  ok(hubOk(H8), '⑧ r13949: a new agent through the new door — the thrown refusal (every reader after the door: the keeper\'s record and its thrown error, the page, the browser CLI, a journal line) carries the masked words', H8);
  const H8a = await hubSay(S, OldA, SHORT8, 'new-agent-old-hub');
  ok(hubOk(H8a), '⑧ r13949 THE MIXED PAIR (a new agent with an older hub): the agent masks at the source, so the release\'s door hands on masked words', H8a);
  const H8b = await hubSay(OldS, A, SHORT8, 'old-agent-new-hub');
  ok(hubOk(H8b), '⑧ r13949 THE MIXED PAIR (a new hub with an older agent): the agent hands its raw words; the new door masks them', H8b);
  const H8r = await hubSay(OldS, OldA, SHORT8, 'both-old');
  ok(!hubOk(H8r) && leaks(H8r.thrown && H8r.thrown.message), 'RED (the release\'s agent and the release\'s door together) — the credential reaches every reader raw; the two mixed-pair legs above are red on it', H8r);
  // (c)(d) the door masks a machine's WHOLE text before it bounds it: an arbitrary refusal of 700 characters, a credential straddling 600
  const LONG8 = 'y'.repeat(585) + ' ' + CRED + ' ' + 'z'.repeat(80), reply8 = { ok: false, code: 'launch_failed', error: LONG8 };
  const D8 = await hubSay(S, A, '', 'door-long', reply8);
  const doorOk = (o) => !!o.thrown && !leaks(o.thrown.message) && o.thrown.message.length <= 600 && /^y{20}/.test(o.thrown.message);
  ok(doorOk(D8), '⑧ r13952 (c)(d): at the hub\'s door a machine\'s words are another party\'s text — the WHOLE text masked, then bounded (600): no part of a credential raw, nothing past the bound', { len: D8.thrown && D8.thrown.message.length, leaks: leaks(D8.thrown && D8.thrown.message) });
  const CutFirstA = M8.load('src/server/browser-access.js', anchored(aSrc8, "B.maskSignIns(String(s == null ? '' : s)).slice(0, max)", "B.maskSignIns(String(s == null ? '' : s).slice(0, max))   /* RED: the cut first */", 'the door masks before it cuts'), 'doorcut');
  const D8r = await hubSay(S, CutFirstA, '', 'door-cutfirst', reply8);
  ok(!doorOk(D8r) && leaks(D8r.thrown && D8r.thrown.message), 'RED (a door that cuts before it masks) — the credential\'s first half reaches the readers raw; the leg above is red on it', { leaks: leaks(D8r.thrown && D8r.thrown.message) });
}

console.log(`\ntest-remote-profile-start: ${pass} passed, ${fail} failed`);
if (!fail) console.log(`ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
