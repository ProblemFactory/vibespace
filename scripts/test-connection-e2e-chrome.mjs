#!/usr/bin/env node
// test-connection-e2e-chrome — row B-2565 «Connections», unit U6 (lane bl-windows, 主开发 r11394 / r11395): THE END TO END WITH A
// STAND-IN TOOL, the last unit of the first train. ONE real hub (this tree, booted through scripts/hub-boot.mjs, HOST 127.0.0.1, the
// run's own HOME), ONE real Chrome page (zh — the owner's), TWO stub `claude` conversations behind the REAL chat-wrapper whose turns
// run the REAL `vibespace-connection` with their own session tokens, the REAL connection engine, door, grants, record, delivery
// ladder and spend guard — and a MADE-UP command-line tool that talks to nothing (no network, no gateway, no real sign-in, no ssh,
// no kubectl): its sign-in prints ONE approval line in the declared form (scripts/fixtures/connection-standin.mjs) and waits for a
// word in a file of its own folder; its status read answers JSON with NO expiry (signed out = exit 3); its «use» verb (what an agent
// runs) prints the approval line and exits non-zero while signed out; a second process reads the same folder while a sign-in waits.
// No leg bills a turn or starts a real agent CLI (the conversations are stubs: a canned stream, no vendor call); the spend ledger is
// the scratch hub's own.
//   THE SCENES (each a person's or an agent's walk across the seams U1–U5's in-process suites do not cross):
//   (i)    OFF BY DEFAULT: a declare refused by name; the switch on (the Settings row drawn off, then on); the connection declared
//   (ii)   the agent's run REFUSED before any grant (not_granted; the tool never ran); the person grants it on the page; the same run
//          ADMITTED — ONE «used» line in the record, drawn back in the dialog
//   (iii)  that run fails on the approval line (signed out): the conversation is a waiter, ONE For-you card
//   (iv)   CONTROL — an approval never written: the press, then a sign-in that ENDS UNAPPROVED — nobody woken, no attended line
//   (v)    the press «登录 · 批准后唤醒 1 个…» and the approval: the ONE waiter woken — counted at BOTH ENDS: ONE attended line
//          ('connection-approved') in the hub's own spend ledger AND ONE wake read in the stub's own stream; a later «Check now»
//          leaves both counts as they were (never twice)
//   (vi)   the renewal (the tool's period ends: the suite plays its clock; a person's «Check now» reads it signed out) — A's run
//          is REFUSED by that reading before the tool runs (nothing run) and A WAITS; B asks the person (request) and B WAITS;
//          each told so by the real CLI through the real door (r11422 (A1)/(B1): the waiters unit this suite stacks on)
//   (vii)  the grant taken away mid-wait: between the press and the approval the person removes A's grant; at the approval the real
//          door's grant read leaves A waiting while B, still granted, is woken in the same act (B's wait came from its REQUEST)
//   (viii) a hub restart between the press and the approval: the first hub stopped by the handle this suite holds (ONLY the hub —
//          its sign-in child and the conversations stand); the child ends BY ITSELF on the approval word; on the second hub a
//          «Check now» wakes A by the GATED twin ('connection-approved-auto', ONE stamp) and the row says a status check found it
//   WHAT IT DOES NOT PROVE (kb-file-structure, U5/U6's section): the real tool and its words, the real gateway's period and expiry, a
//   real approval in a browser with the owner's login, kubectl / ssh through the tool, a real agent CLI's turn, billing, several
//   devices, the phone layout. THE LAWS IT WALKS are pinned fast with their reds in test-connection-model / -engine / -door / -wake
//   and test-connections-record — none is proven twice here.
//   NOTHING OUTLIVES IT: every sign-in child ends by its own word (approve / deny) or its own bound (150 s); the first hub is stopped
//   by its handle; the second hub and everything rooted in this run's folder (the conversations carry its HOME) are ended by
//   hub-boot.mjs at the exit (its LEFTOVERS line reads nought). No fixed path under the temp folder, no machine-global name.
// Requires google-chrome (SKIP without). Run: node scripts/test-connection-e2e-chrome.mjs
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser, scratchDir as scrubTmpOf } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { armWatchdog } from './suite-watchdog.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c)
import { startChrome } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
import { checker } from './lib/check.mjs';
import { overWhatStands } from './grain-base.mjs';
import * as FX from './fixtures/connection-standin.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(150); } try { return await fn(); } catch { return null; } };
const VNC_ENV = await vncEnv();
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-connection-e2e-chrome') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
// ONE root: the tree, the hub's HOME, the stand-in tool and its folder, the stubs, the browser's HOME and profile
const ROOT = mintRoot('conn-e2e');
const BIN = path.join(ROOT, 'bin'), STATE = path.join(ROOT, 'standin-state'), STUB = path.join(ROOT, 'stub'), WORK = path.join(ROOT, 'work');
for (const d of [BIN, STATE, STUB, WORK]) fs.mkdirSync(d, { recursive: true });
const chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
const SCRUB_TMP = scrubTmpOf('stmp-connection-e2e-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // the start's own temp folder (B-1279's second law)
const PENDS = new Map();
armWatchdog({ capMs: 480e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── THE STAND-IN TOOL (made up; it talks to nothing): status / login (the sign-in and the renewal) / use (an agent's run) ──
const TOOL = path.join(BIN, 'vs-standin-e2e');
fs.writeFileSync(TOOL, `#!${process.execPath}
const fs = require('fs'), path = require('path');
const D = ${J(STATE)}; fs.mkdirSync(D, { recursive: true });
const verb = process.argv[2], f = (n) => path.join(D, n), approved = () => fs.existsSync(f('approved'));
const LINE = ${J(FX.FORM_LINE)};
if (verb === 'status') { if (approved()) { console.log('{"user":"standin-user"}'); process.exit(0); } console.log('{"user":null}'); process.exit(3); }
if (verb === 'use') {   // what an agent runs: while signed out it prints the approval line and exits non-zero (the measure's M3)
  fs.appendFileSync(f('uses.log'), JSON.stringify({ at: Date.now(), approved: approved() }) + '\\n');
  if (approved()) { console.log('the made-up service answered: ok'); process.exit(0); }
  process.stderr.write(LINE + '\\n'); process.exit(4);
}
if (verb === 'login') {   // the sign-in and the renewal: ONE approval line, then a word in its own folder decides; its own bound ends it
  console.log('Starting the made-up sign-in…'); console.log(LINE);
  fs.rmSync(f('word'), { force: true }); fs.writeFileSync(f('waiting'), String(process.pid));
  const t0 = Date.now(), BOUND = 150000;
  const end = (code) => { fs.rmSync(f('word'), { force: true }); fs.rmSync(f('waiting'), { force: true }); process.exit(code); };
  setInterval(() => { let w = ''; try { w = fs.readFileSync(f('word'), 'utf8').trim(); } catch { }
    if (w === 'approve') { fs.writeFileSync(f('approved'), '1'); end(0); }
    if (w === 'deny' || Date.now() - t0 > BOUND) end(1); }, 100);
} else process.exit(2);
`, { mode: 0o755 });
const word = (w) => fs.writeFileSync(path.join(STATE, 'word'), w);
const waitingChild = () => fs.existsSync(path.join(STATE, 'waiting'));
const usesLog = () => { try { return fs.readFileSync(path.join(STATE, 'uses.log'), 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };

// ── THE STUB CONVERSATION (a canned stream behind the real chat-wrapper): «hello:<tag>» names it; «do:run» runs the connection,
// «do:request» asks the person to look at it (r11483 (4): a waiter that comes from a request)
// through the REAL `vibespace-connection` with ITS OWN session token; every user line it reads is kept in its own stream log ──
fs.writeFileSync(path.join(STUB, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const fs = require('fs'), { spawnSync } = require('child_process');
const DIR = ${J(STUB)}, CLI = ${J(path.join(ROOT, 'head', 'data', 'bin', 'vibespace-connection'))}, TOOL = ${J(TOOL)};
const SID = require('crypto').randomUUID();   // a real CLI's conversation id
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.308' });
let tag = null, n = 0, buf = '';
// THE CLI's INBOX, STOOD IN (as test-deliveries-resume-hub's stub, place-8): a real claude registers ~/.claude/sessions/<pid>.json
// once started — its conversation id, pid, /proc start time and a SERVED socket — with a key file beside it; a post is an auth line
// then a user line. The delivery ladder's first lane posts there: every frame it takes is kept in this stub's own stream log
{
  const net = require('net'), crypto = require('crypto');
  const reg = ${J(path.join(ROOT, 'home', '.claude', 'sessions'))}, sock = DIR + '/in-' + process.pid + '.sock';
  const key = crypto.randomBytes(16).toString('hex'), st = fs.readFileSync('/proc/self/stat', 'utf8'), procStart = st.slice(st.lastIndexOf(')') + 2).split(' ')[19];
  const inbox = net.createServer((c) => { let b = '', authed = false; c.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m && m.type === 'auth') authed = m.token === key; else if (m && m.type === 'user' && authed) fs.appendFileSync(DIR + '/seen-' + (tag || process.pid) + '.log', JSON.stringify('[inbox] ' + textOf(m)) + '\\n'); } }); });
  inbox.listen(sock, () => { fs.mkdirSync(reg, { recursive: true }); fs.writeFileSync(reg + '/' + process.pid + '.' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) + '.key', key, { mode: 0o600 }); fs.writeFileSync(reg + '/' + process.pid + '.json', JSON.stringify({ pid: process.pid, sessionId: SID, messagingSocketPath: sock, procStart, startedAt: Date.now() })); });
}
const textOf = (m) => { const c = m.message && m.message.content; if (typeof c === 'string') return c; if (Array.isArray(c)) return c.map((x) => (x && x.type === 'text' ? x.text : '')).join(''); return ''; };
const turn = (line) => {
  const k = ++n, t = /\\bhello:(\\w+)/.exec(line);
  if (t && !tag) { tag = t[1]; fs.writeFileSync(DIR + '/tag-' + tag, JSON.stringify({ pid: process.pid, sid: SID, token: process.env.VIBESPACE_SESSION_TOKEN || null })); }
  fs.appendFileSync(DIR + '/seen-' + (tag || process.pid) + '.log', JSON.stringify(line) + '\\n');   // what the AGENT reads
  const asks = /\\bdo:request\\b/.test(line);
  if (asks || /\\bdo:run\\b/.test(line)) {
    const id = fs.readFileSync(DIR + '/conn-id', 'utf8').trim(), tid = 'toolu_e2e' + k;
    out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k, message: { id: 'mt' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: asks ? 'vibespace-connection request ' + id : 'vibespace-connection run ' + id + ' -- ' + TOOL + ' use', description: asks ? 'ask the user to look at the connection' : 'run the connection' } }] } });
    const r = spawnSync(process.execPath, asks ? [CLI, 'request', id] : [CLI, 'run', id, '--', TOOL, 'use'], { env: process.env, encoding: 'utf8', timeout: 60000 });
    const text = String(r.stdout || '') + String(r.stderr || '');
    fs.appendFileSync(DIR + '/cli-' + (tag || process.pid) + '.log', '### rc=' + r.status + '\\n' + text + '\\n');
    out({ type: 'user', session_id: SID, uuid: 'u-t' + k, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: text || '(no output)', is_error: r.status !== 0 }] } });
  }
  out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'ok' }] } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 50, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
};
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (!m || m.type !== 'user') continue; turn(textOf(m)); } });
process.stdin.on('end', () => setTimeout(() => process.exit(0), 300));
`, { mode: 0o755 });
const tagOf = (t) => { try { return JSON.parse(fs.readFileSync(path.join(STUB, 'tag-' + t), 'utf8')); } catch { return null; } };
const cliRuns = (t) => { try { return fs.readFileSync(path.join(STUB, 'cli-' + t + '.log'), 'utf8').split('### ').filter(Boolean); } catch { return []; } };
const wakesRead = (t) => { try { return fs.readFileSync(path.join(STUB, 'seen-' + t + '.log'), 'utf8').split('\n').filter((l) => /signed in again/.test(l)).length; } catch { return 0; } };

// ── THE TREE and THE HUB (the run's own HOME; the person's login shell finds the stand-in from that HOME's profile) ──
const wt = path.join(ROOT, 'head');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
const home = path.join(ROOT, 'home');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
for (const f of ['.profile', '.bash_profile', '.zprofile', '.zshenv']) fs.writeFileSync(path.join(home, f), `export PATH="${BIN}:$PATH"\n`);
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: '/bin/sh', CLAUDE_CMD: path.join(STUB, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
const boot = async (n) => {
  const port = await freePort();
  const hub = startHub({ root: ROOT, tree: wt, port, log: `hub-${n}`, env: HUB_ENV });
  const up = await hub.ready({ ms: 60000 });
  ok(up === true, `hub ${n} (this tree, the run's own HOME) answered /api/home`, up ? undefined : hub.log().slice(-800));
  return { hub, port, origin: `http://127.0.0.1:${port}` };
};
const ledger = () => { try { const b = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'spend-budget.json'), 'utf8')).budget || {}; return b; } catch { return {}; } };
const attendedWakes = () => (ledger().attended || []).filter((t) => t && t.reason === 'connection-approved' && t.planned === undefined).reduce((a, t) => a + (Number(t.count) || 1), 0);
const gatedStamps = () => Object.values(ledger().identities || {}).flat().filter((t) => t && t.reason === 'connection-approved-auto').length;
/** what a red scene prints beside its check: the hub's own deliver / spend / connections lines, both conversations' last CLI runs */
const facts = () => { let hl = ''; try { hl = H.hub.log(); } catch { } return { hub: String(hl).split('\n').filter((l) => /\[(deliver|spend|connections|stash)\]/.test(l)).slice(-14), cliA: cliRuns('A').slice(-2), cliB: cliRuns('B').slice(-2), seenA: wakesRead('A'), seenB: wakesRead('B') }; };
const okF = (cond, name, detail) => ok(cond, name, cond ? detail : { ...(detail && typeof detail === 'object' ? detail : { detail }), facts: facts() });

let H = await boot(1);
const WebSocket = require('ws');
const hubSocket = async (port) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); const frames = []; await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); return { ws, frames }; };
const S1 = await hubSocket(H.port);
const create = async (reqId) => { S1.ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId })); return until(() => (S1.frames.find((m) => m && m.type === 'created' && m.reqId === reqId) || {}).sessionId, 30000); };
const say = (sid, text) => S1.ws.send(J({ type: 'chat-input', sessionId: sid, text }));
const A = await create('e2e-a'), B = await create('e2e-b');
await sleep(600); say(A, 'hello:A'); say(B, 'hello:B');
const tA = await until(() => tagOf('A'), 30000), tB = await until(() => tagOf('B'), 30000);
ok(!!(A && B && tA && tB && /^vsst_/.test(String(tA.token || '')) && /^vsst_/.test(String(tB.token || ''))), 'setup: two stub conversations run behind the real chat-wrapper, each with its own session token (the agents the hub knows)', { A, B, tA: !!tA, tB: !!tB });

// ── THE PAGE (zh — the owner's; the onboarded mark and the language pre-set before every navigate, every origin) ──
const CDP_PORT = await freePort();
const started = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ suite: 'test-connection-e2e-chrome', polls: 120, everyMs: 250, env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const target = started.target;
if (!target) { ok(false, 'the browser exposed a CDP page target (the door said what it saw)', 'its line above names what it last saw'); report(); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(J({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return !!(await evalJs(expr)); } catch { return false; } };
const shot = async (name) => { if (!SHOTS) return; try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(data, 'base64')); } catch { } };
const api = (method, url, body) => evalJs(`(async () => { const r = await fetch(${J(url)}, { method: ${J(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${J(J(body))}` : ''} }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; })()`);
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { if (!localStorage.getItem('vibespace.lang')) localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });   // every origin the page meets is zh
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
/** a navigation is BOUNDED (U5's lesson): a miss is a named red, never the watchdog's hang */
const navTo = async (url, ms = 30000) => { let t; try { await Promise.race([cdp('Page.navigate', { url }), new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`Page.navigate ${url} gave no answer in ${ms} ms`)), ms); })]); return null; } catch (e) { return String(e && e.message); } finally { clearTimeout(t); } };
const load = async (why) => {
  const miss = await navTo(H.origin + '/');
  if (miss) { ok(false, `the page reached the hub (${why})`, miss); report(); }
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })');
  await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
};
const stillPress = stillPresser({ evalJs, cdp });
const press = async (expr, why) => {
  const made = await stillPress('JS:' + expr, { touch: false, timeoutMs: 6000 });
  await sleep(250);
  if (made) return true;
  const l = stillPress.last || {};
  ok(false, `the press was made: ${why}`, `${l.verdict}${l.look ? ` (under its point: ${l.look.under})` : ''}${l.landed && !l.landed.ok ? ` — ${l.landed.why}` : ''}`);
  return false;
};
const VIS = `(sel) => [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ visibilityProperty: true }))`;
const DLG = `((${VIS})('.conn-signin-dialog')).pop()`;
const WAKE_BTN = (n) => `(() => { const d = ${DLG}; return d ? [...d.querySelectorAll('.conn-signin-acts button')].find((b) => /(wakes ${n} waiting|唤醒 ${n} 个)/.test(b.textContent)) : null; })()`;
const TRAY = `[document.getElementById('user-todos-popup'), document.getElementById('phone-home')].filter((e) => e && !e.classList.contains('hidden') && e.getBoundingClientRect().width > 0)`;
const openTray = async () => { if (await evalJs(`(${TRAY}).length > 0`)) return true; await press(`(document.getElementById('taskbar-user-todos'))`, 'the For-you door'); return waitFor(`(${TRAY}).length > 0`, 5000); };
const closeAll = async () => { await load('a fresh page between scenes'); };
const conn = async () => { const r = await api('GET', '/api/connections'); return ((r && r.j && r.j.connections) || []).find((c) => c.id === CID) || null; };
const card = async () => { const r = await api('GET', '/api/user-todos'); const all = [...(((r && r.j && r.j.todos) || {}).open || [])]; return all.filter((i) => i.action && i.action.type === 'connection-sign-in' && i.action.connection === CID).pop() || null; };
const grant = (keys) => overWhatStands((base) => api('PUT', `/api/connections/${CID}/grant`, { to: keys.map((k) => ({ kind: 'conversation', key: 'webui:' + k })), except: [], base }));   // row B-708a
const signInDialog = async (n, name) => {
  await evalJs(`app.openConnectionSignIn(${J(CID)}); true`);
  const there = await waitFor(`!!${WAKE_BTN(n)}`, 12000);
  ok(!!there, `${name}: the sign-in button counts ${n} waiting conversation(s) and says the turn it starts`, await evalJs(`(() => { const d = ${DLG}; return d ? [...d.querySelectorAll('.conn-signin-acts button')].map((b) => b.textContent.trim()) : null; })()`));
  return there;
};
const pressWake = async (n, name) => { const made = await press(WAKE_BTN(n), name); return made && (await until(() => waitingChild(), 15000)); };

let CID = null;
await load('the first');
// ── (i) OFF BY DEFAULT · the switch on · the declaration ──
console.log('(i) off by default; the switch on; the connection declared');
{
  const off = await api('POST', '/api/connections', FX.decl('Standin tool', 'vs-standin-e2e'));
  ok(!!off && off.status === 409 && off.j && off.j.code === 'connections_off', '(i) OFF BY DEFAULT: a declare is refused by name before the switch is on', off);
  await evalJs(`app._settingsUI.open({ search: '连接（自带登录的命令行工具）' }); true`); await sleep(900); await shot('u6-01-settings-off');
  // the person turns the switch on with the page's own toggle (its row in Settings), and the picture shows it on
  const clicked = await evalJs(`(() => { const r = [...document.querySelectorAll('.settings-row')].find((x) => x.textContent.includes('连接（自带登录的命令行工具）')); const i = r && r.querySelector('input[type=checkbox]'); if (!i) return 'no-toggle'; if (!i.checked) i.click(); return i.checked ? 'on' : 'off'; })()`);
  await sleep(900); await shot('u6-02-settings-on');
  const dec = await until(async () => { const d = await api('POST', '/api/connections', FX.decl('Standin tool', 'vs-standin-e2e')); return d && d.j && d.j.row ? d : null; }, 15000);   // refused (off) until the switch lands on the hub
  CID = dec && dec.j && dec.j.row ? dec.j.row.id : null;
  ok(clicked === 'on' && !!CID, '(i) the person turns the switch on in Settings (the page\'s own toggle), and the connection is declared (the owner\'s route)', { clicked, dec });
  fs.writeFileSync(path.join(STUB, 'conn-id'), String(CID));
}
// ── (ii) refused before a grant · granted on the page · admitted, ONE use line ──
console.log('(ii) the agent\'s run refused before a grant; granted on the page; admitted');
{
  say(A, 'do:run');
  const r1 = await until(() => cliRuns('A')[0], 30000);
  ok(!!r1 && /^rc=1\n/.test(r1) && /refused \[not_granted\]/.test(r1) && usesLog() === 0, '(ii) BEFORE ANY GRANT the run is refused by name (not_granted) and the tool never ran — the seam\'s own control', r1);
  const g = await grant([A]);
  ok(!!g && g.status === 200 && g.j && g.j.ok === true, '(ii) the person grants it to conversation A (the grants store\'s own route from the page)', g);
  await closeAll(); await evalJs('app._openConnections(); true'); await sleep(1200); await shot('u6-03-granted');
  say(A, 'do:run');
  const r2 = await until(() => cliRuns('A')[1], 30000);
  const rec = await until(async () => { const r = await api('GET', '/api/connections/record'); const ls = (((r && r.j && r.j.connections) || {})[CID] || {}).lines || []; return ls.some((l) => l.verdict === 'used') ? ls : null; }, 15000);
  const used = (rec || []).filter((l) => l.verdict === 'used').length;
  ok(!!r2 && /^rc=4\n/.test(r2) && usesLog() === 1 && used === 1, '(ii) GRANTED, the same run is ADMITTED: the tool ran once (it exited 4, signed out) and the record holds ONE «used» line', { r2, uses: usesLog(), lines: rec });
}
// ── (iii) the failed run: the waiter and ONE card ──
console.log('(iii) the failed run makes the waiter and the card');
{
  const row = await until(async () => { const c = await conn(); return c && (c.waiterIds || []).length === 1 ? c : null; }, 15000);
  const c = await until(() => card(), 15000);
  ok(!!row && !!c && c.action.phase === 'needed', '(iii) the agent\'s failed run makes ONE waiter and ONE For-you card («signed out — sign in»)', { waiters: row && row.waiterIds, card: c && c.action });
  await closeAll(); await evalJs('app._openConnections(); true'); await sleep(1200); await shot('u6-04-row-record-line');
  await closeAll(); await openTray(); await sleep(700); await shot('u6-05-card-signed-out');
}
// ── (iv) CONTROL: an approval never written — nobody woken, no attended line ──
console.log('(iv) control: a sign-in that ends unapproved wakes nobody');
{
  await closeAll();
  const w0 = wakesRead('A'), a0 = attendedWakes();
  await signInDialog(1, '(iv)');
  const waiting = await pressWake(1, '(iv) the counted press');
  word('deny');
  const ended = await until(async () => { const c = await card(); return !waitingChild() && c && c.action.phase === 'endedWaiting' ? c : null; }, 20000);
  await sleep(1500);
  ok(!!waiting && !!ended && wakesRead('A') === w0 && attendedWakes() === a0 && (((await conn()) || {}).waiterIds || []).length === 1,
    '(iv) CONTROL — a sign-in that ends unapproved: nobody woken (the stub read nothing), NO attended line in the spend ledger, the waiter still waits, the card says the waiting conversations were not woken', { waiting, phase: ended && ended.action.phase, wakes: wakesRead('A'), attended: attendedWakes() });
}
// ── (v) the press and the approval: ONE wake, counted at both ends; a later Check adds nothing ──
console.log('(v) the press and the approval: one wake, counted at both ends');
{
  await closeAll();
  await signInDialog(1, '(v)'); await shot('u6-06-button-wakes-one');
  const waiting = await pressWake(1, '(v) the counted press');
  await sleep(600); await shot('u6-07-waiting-link-and-code');
  const link = await evalJs(`(() => { const a = (${DLG} || document).querySelector('.conn-signin-open'); return a ? new URL(a.href).host : null; })()`);
  okF(!!waiting && link === FX.APPROVAL_HOST, '(v) waiting: the approval page is offered for the DECLARED host only (U2\'s law, walked here)', { waiting, link });
  word('approve');
  const woke = await until(() => (wakesRead('A') >= 1 && attendedWakes() >= 1 ? true : null), 30000);
  await sleep(2000);
  const row = await conn();
  okF(!!woke && wakesRead('A') === 1 && attendedWakes() === 1 && gatedStamps() === 0 && !!row && (row.waiterIds || []).length === 0,
    '(v) THE WAKE, COUNTED AT BOTH ENDS: ONE attended line («connection-approved») in the hub\'s own spend ledger AND ONE wake read in the stub\'s own stream; the waiter left', { wakesA: wakesRead('A'), attended: attendedWakes(), gated: gatedStamps(), waiters: row && row.waiterIds, lastWake: row && row.lastWake });
  await closeAll(); await evalJs('app._openConnections(); true'); await sleep(1200); await shot('u6-08-row-after-approval');
  await closeAll(); await evalJs(`(() => { if (typeof app.attachSession === 'function') app.attachSession(${J(A)}, 'A', ${J(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`); await sleep(2500); await shot('u6-09-the-agent-woken');
  const chk = await api('POST', `/api/connections/${CID}/check`);
  await sleep(3000);
  okF(!!chk && chk.status === 200 && wakesRead('A') === 1 && attendedWakes() === 1 && gatedStamps() === 0, '(v) a later «Check now» that reads signed in leaves BOTH counts as they were — never twice', { check: chk && chk.status, wakesA: wakesRead('A'), attended: attendedWakes(), gated: gatedStamps() });
}
// ── (vi) the renewal · (vii) the grant taken away mid-wait ──
console.log('(vi) the renewal; (vii) the grant taken away mid-wait');
{
  fs.rmSync(path.join(STATE, 'approved'), { force: true });   // the tool's period ends (the suite plays the tool's own clock)
  await api('POST', `/api/connections/${CID}/check`);   // a person's «Check now» reads it signed out (an agent's read inside a minute keeps the last reading)
  const g = await grant([A, B]);
  const u6 = usesLog(), nA = cliRuns('A').length, nB = cliRuns('B').length;
  say(A, 'do:run'); say(B, 'do:request');
  const both = await until(async () => { const c = await conn(); return c && (c.waiterIds || []).length === 2 ? c : null; }, 30000);
  const toldRun = (n) => { const r = (cliRuns('A')[n] || ''); return /^rc=1\n/.test(r) && /refused \[approval_needed\]/.test(r) && /now waits for the sign-in: it is woken once the person approves it/.test(r); };
  const toldAsk = (n) => { const r = (cliRuns('B')[n] || ''); return /^rc=0\n/.test(r) && /this conversation waits for the sign-in: it is woken once the person approves it/.test(r); };
  const toldA = await until(() => toldRun(nA), 15000), toldB = await until(() => toldAsk(nB), 15000);
  okF(!!g && g.status === 200 && !!both && !!toldA && !!toldB && usesLog() === u6, '(vi) the renewal: A\'s run is REFUSED by the signed-out reading before the tool runs (its use count unchanged) and A WAITS; B asks the person (request) and B WAITS — each told so by the real CLI through the real door (r11422: a refused run and a request each make a waiter)', { waiters: both && both.waiterIds, uses: [u6, usesLog()], cliA: cliRuns('A').slice(-1), cliB: cliRuns('B').slice(-1) });
  await closeAll();
  await signInDialog(2, '(vii)'); await shot('u6-10-button-wakes-two');
  const waiting = await pressWake(2, '(vii) the counted press');
  const g2 = await grant([B]);   // the person takes A's grant away BETWEEN the press and the approval
  const a0 = attendedWakes();
  word('approve');
  const woke = await until(() => (wakesRead('B') >= 1 ? true : null), 30000);
  await sleep(2000);
  const row = await conn(), c = await card();
  okF(!!waiting && !!g2 && g2.status === 200 && !!woke && wakesRead('B') === 1 && wakesRead('A') === 1 && attendedWakes() === a0 + 1 && !!row && (row.waiterIds || []).length === 1
    && !!row.lastWake && row.lastWake.woken === 1 && row.lastWake.stays === 1 && !!c && c.action.phase === 'woken',
  '(vii) THE GRANT TAKEN AWAY MID-WAIT: at the approval the real door\'s grant read leaves A waiting while B, still granted, is woken in the same act (one more attended line) — B\'s wait came from its REQUEST (r11483 (4)); the card says not every waiting conversation was woken', { wakesA: wakesRead('A'), wakesB: wakesRead('B'), attended: attendedWakes(), waiters: row && row.waiterIds, lastWake: row && row.lastWake, card: c && c.action });
  await closeAll(); await openTray(); await sleep(700); await shot('u6-11-card-one-still-waiting');
  await closeAll(); await evalJs('app._openConnections(); true'); await sleep(1200); await shot('u6-12-row-still-waiting-one');
}
// ── (viii) a hub restart between the press and the approval ──
console.log('(viii) a hub restart between the press and the approval');
{
  fs.rmSync(path.join(STATE, 'approved'), { force: true });
  await api('POST', `/api/connections/${CID}/check`);   // read signed out before the press (the press counts A, still waiting from (vii))
  const g = await grant([A, B]);
  await closeAll();
  await signInDialog(1, '(viii)');
  const waiting = await pressWake(1, '(viii) the counted press (A)');
  const away = await navTo('about:blank', 20000);   // the page leaves the hub before it stops
  const stopped = await H.hub.stop({ hubOnly: true });   // ONLY the hub, by the handle this suite holds: its sign-in child and the conversations stand
  try { S1.ws.close(); } catch { }
  word('approve');
  const byItself = await until(() => (!waitingChild() && fs.existsSync(path.join(STATE, 'approved')) ? true : null), 15000);
  okF(!!g && g.status === 200 && !!waiting && !away && !!stopped && !!byItself, '(viii) the first hub stopped by its own handle (hubOnly) between the press and the approval; its sign-in child ended BY ITSELF on the approval word', { waiting, away, stopped, byItself });
  const s0 = gatedStamps(), w0 = wakesRead('A');
  H = await boot(2);   // the same tree and the same HOME: the waiter stands on the file
  await load('the second hub');
  let woke = null;
  for (let i = 0; i < 6 && !woke; i++) { await api('POST', `/api/connections/${CID}/check`); woke = await until(() => (wakesRead('A') > w0 ? true : null), 8000); }
  await sleep(2000);
  const row = await conn();
  okF(!!woke && wakesRead('A') === w0 + 1 && gatedStamps() === s0 + 1 && !!row && !!row.lastWake && row.lastWake.gated === true && row.lastWake.woken === 1 && (row.waiterIds || []).length === 0,
    '(viii) ON THE SECOND HUB a «Check now» wakes A by the GATED twin — A\'s wait came from its REFUSED run in (vi) (r11483 (4)): ONE «connection-approved-auto» stamp in the ledger, ONE more wake read in A\'s stream; the row says a status check found it signed in', { wakesA: wakesRead('A'), gated: gatedStamps(), lastWake: row && row.lastWake, waiters: row && row.waiterIds });
  await closeAll(); await evalJs('app._openConnections(); true'); await sleep(1200); await shot('u6-13-row-after-restart');
}
ok(!waitingChild(), 'NOTHING OF THE STAND-IN STANDS: no sign-in child waits (each ended by its own word); the hub and every process rooted in this run are ended at the exit by hub-boot.mjs');
ok(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 5));
report();
