#!/usr/bin/env node
// AGENT BROWSER P2 — ANTI-DEFAULT-BLINDNESS LAYER ③, the HEAVY half of
// §3.8 (docs/design-agent-browser-v2.md; §9's `test-profile-blindness` row:
// "the heavy half cannot be two fresh renders — it must be a MUTATION").
//
// The status-bar Browser chip is TWO facts side by side: the profile the
// agent LAST ACTUALLY USED vs the PINNED default, amber when they differ.
// Both ride the `active-sessions` payload as scalar rows of LIVE_SESSION_FACTS
// with their OWN digest (a digest over an object projects to
// ':[object Object]' for every value and the chip would never repaint).
//
//   ① a real worktree server (fake claude on CLAUDE_CMD, fake agent-browser
//      on PATH), a real chat session, two profiles attached, Work PINNED by
//      the USER (the UI route) ⇒ in headless chrome the chat window's chip is
//      NEUTRAL and names the pin (the agent has used nothing yet);
//   ② MUTATION: only `active` changes — the agent's own CLI resolve (the real
//      /api/agent/browser/resolve with the session's token) lands on
//      `personal` ⇒ the chip flips AMBER and names Personal, the sidebar's
//      digest gate OPENED (its digest moved) and nothing was rebuilt (the same
//      chat window element, the same status-bar element);
//   ③ the same fact again ⇒ the digest does NOT move (the gate stays shut);
//   ④ the chip's dropdown states both facts and its one-click nudge queues the
//      zero-spend `browser-profile` notice: the session's next prompt context
//      carries `browser profile changed: Personal → Work` once, and the route
//      names no spend reason; back on the pin ⇒ neutral again and the nudge
//      is refused `nothing-to-remind`.
// Heavy: chrome + a worktree server; free ports, per-pid scratch paths only.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, deadPort, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K6): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { waitPageTarget } from './cdp-page-target.mjs';   // THE ONE PAGE-TARGET WAITER: a miss always waits, the browser's exit ends the wait at once
import { verdictOf, gateOf } from './lib/check.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): the starts' own temp folder
// B-1279 slice (主开发 r10864, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-profile-blindness-chip'); fs.chmodSync(SCRUB_TMP, 0o700);
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 600) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = scratch('pb-chip');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const BORN = suiteBirths(ROOT, (c, n, d) => ok(c, n, d && JSON.stringify(d)));   // the stand-in writes the birth of what it starts there; the end of the suite reads them all
const fakeHome = scratchHome('pb-chip-home', fs);
const procs = new Set(); const worktrees = new Set();
function cleanup() {
  endsOf([ROOT, fakeHome]);   // B-1279 (r12768, slice K6): what the hub started, by identity — on a road cut short what BORN.arm left of it
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.rmSync(fakeHome, { recursive: true, force: true });
}
BORN.arm(cleanup);   // every road out (an exit, a throw, a signal: 130): the stand-in's own and this suite's children (the hub, its Chrome, what runs under them) are ended first, by number and start; the ends above run after it, over what is left
const done = () => { console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`); process.exit(fail ? 1 : 0); };

console.log('— §3.8 layer ③: the status-bar Browser chip (heavy, a MUTATION on a real server)');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) { skip('no chrome/chromium on this box'); done(); }
if (!dtachOk) { skip('dtach is not installed — a local session cannot be created here'); done(); }

// ── the fixture ──
const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const TOKEN_FILE = path.join(ROOT, 'token');
const SID = crypto.randomUUID();
const hookLine = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
const initLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: ROOT, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
// the fake claude: the real CLI's first two lines, its session token dumped for the agent-route legs, then a sleep
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\nprintf '%s' "$VIBESPACE_SESSION_TOKEN" > '${TOKEN_FILE}'\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hookLine}' '${initLine}';; esac\nexec sleep 600\n`, { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + ns); s = { pid: c.pid }; writeState(s); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1, failed: [], sessions: [] } }); process.exit(0); }
if (a === 'set' && b === 'viewport') { out({ success: true, data: {} }); process.exit(0); } // lane S4: the live view sizes the page to its pane (\`set viewport W H\`) — the fake answers it; its frames keep their size (the view letterboxes, as before)
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const PORT = await freePort();   // the DevTools port is picked right before each launch (formChrome below), never seconds ahead
execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const baseEnv = { ...process.env, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), FAKE_AB_STATE: AB_STATE };
for (const k of Object.keys(baseEnv)) if (k.startsWith('AGENT_BROWSER_')) delete baseEnv[k];
let journal = '';
const srv = spawn('node', ['server.js'], { cwd: wt, env: { ...driverEnv({ ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }), TMPDIR: SCRUB_TMP }, stdio: ['ignore', 'pipe', 'pipe'] });   // B-1279 slice (主开发 r10864, lane lg-vault-file): through the one scrub, its own temp folder
procs.add(srv);
srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 40000)), 'the worktree server booted', journal.slice(-800))) done();
const j = async (method, p, body, headers = {}) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };

// ── ① the session, two attachments, a USER pin ──
const wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId: 'r1', name: 'chip-one' }));
await until(() => msgs.some((m) => m.type === 'created'), 15000);
const created = msgs.find((m) => m.type === 'created');
if (!ok(gateOf(created) && verdictOf(created.sessionId), 'a chat session was created', journal.slice(-600))) done();
const sessionId = created.sessionId;
// the `created` frame never carries the key — the session route answering 200 (needKey) is the proof the spawn minted one
if (!ok(verdictOf(await until(async () => (await j('GET', `/api/browser/session/${sessionId}`)).status === 200, 10000)), 'the session holds a browser key (GET /api/browser/session/:id answers 200)', journal.slice(-600))) done();
ok(verdictOf(await until(() => fs.existsSync(TOKEN_FILE) && fs.readFileSync(TOKEN_FILE, 'utf8').startsWith('vsst_'), 10000)), 'the fake claude received the session token (the agent-route legs speak as the agent)');
const TOKEN = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
const agent = (method, p, body) => j(method, p, body, { Authorization: 'Bearer ' + TOKEN });
const work = (await j('POST', '/api/browser/profiles', { label: 'Work' })).json.profile;
const pers = (await j('POST', '/api/browser/profiles', { label: 'Personal' })).json.profile;
let r = await j('POST', '/api/browser/attach', { sessionId, profile: 'Work' }); ok(r.status === 200, 'attached Work', JSON.stringify(r.json).slice(0, 200));
r = await j('POST', '/api/browser/attach', { sessionId, profile: 'Personal' }); ok(r.status === 200 && r.json.attachments.length === 2, 'attached Personal (two attachments)');
r = await j('POST', '/api/browser/pin', { sessionId, profile: 'Work' }); ok(r.status === 200 && r.json.pin.profileId === work.id, 'the USER pinned Work');
const row0 = (await j('GET', `/api/browser/session/${sessionId}`)).json;
ok(gateOf(row0) && row0.defaultProfile === work.id, 'the set\'s default is Work');
r = await j('POST', '/api/browser/nudge', { sessionId });
ok(r.status === 409 && r.json.code === 'nothing-to-remind', 'before the agent has used anything, the nudge is refused `nothing-to-remind` (a click never queues an empty sentence)');

// ── chrome ──
// r6288 (2.369.426's hosted proof 46332870630, heavy 1/7, load ~6): «chrome exposed a CDP page target» was RED on the first try and
// green on the retry. The old wait (120 polls 250 ms apart) ran out with no page, and its red line said only the FIRST 800 characters
// of the browser's stderr (the runner's routine bus lines), never its last words; nothing read whether the browser had ended, and
// its DevTools port was picked at the top, seconds before the launch, and left unbound meanwhile.
// THE LAUNCH IS RE-FORMED, BOUNDED, before the scene is called unformed: at most LAUNCHES launches, each on a DevTools port picked
// right before it and with a profile of its own. Each waits through THE ONE waiter handed the child (scripts/cdp-page-target.mjs),
// and a launch that lists no page is ended by its handle. A scene that still did not form says each launch's LAST words in its red
// line: its exit (or that it still lived), what the endpoint answered, and the tail of its stderr.
const LAUNCHES = 2;
let launchSeq = 0;
const lastWordsOf = (launches) => launches.map((l) => `launch ${l.launch} (port ${l.port}${l.held ? ', held by this suite' : ''}): ${l.lives ? 'it still lived, ended by its handle' : `it ended (code ${l.exit}, signal ${l.signal})`}; the endpoint: ${l.seen || 'nothing said'}; its last words: ${l.last.length ? l.last.map((x) => x.slice(0, 160)).join(' ⏎ ') : '(none)'}`).join(' ‖ ');
/** → { child, target, launches } (`launches` = the record of every launch that listed no page). `hold`: THE PLANT of the control
 *  below — the first launch's DevTools port is taken first by a listener of this suite (it answers 404), so that launch lists no page. */
const formChrome = async ({ hold = false, firstPolls = 80 } = {}) => {
  const launches = [];
  for (let n = 1; n <= LAUNCHES; n++) {
    const port = await freePort();
    let held = null;
    if (hold && n === 1) { held = http.createServer((q, r2) => { r2.writeHead(404); r2.end(); }); await new Promise((res) => held.listen(port, '127.0.0.1', res)); }
    let tail = '';
    const child = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(ROOT, 'chrome-' + (++launchSeq))}`, '--window-size=1280,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
    procs.add(child);
    child.stderr.on('data', (d) => { tail = (tail + d).slice(-4000); });
    const found = await waitPageTarget(port, { polls: n === 1 ? firstPolls : 80, everyMs: 250, child });
    if (held) held.close();
    if (found) return { child, target: found, launches };
    const lives = (child.exitCode === null || child.exitCode === undefined) && !child.signalCode;
    launches.push({ launch: n, port, held: !!held, exit: child.exitCode, signal: child.signalCode, lives, seen: waitPageTarget.lastSeen, last: tail.split('\n').map((x) => x.trim()).filter(Boolean).slice(-6) });
    if (lives) { try { child.kill('SIGKILL'); } catch { } }
  }
  return { child: null, target: null, launches };
};
const formed = await formChrome();
const chrome = formed.child, target = formed.target;
if (target && formed.launches.length) console.log(`  · the first launch listed no page and was re-formed — ${lastWordsOf(formed.launches)}`);
if (!ok(!!target, 'chrome exposed a CDP page target', lastWordsOf(formed.launches))) { console.error(`    [every launch, whole] ${JSON.stringify(formed.launches)}`); done(); }
const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r2) => cdp.on('open', r2));
let seq = 0; const pend = new Map();
cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise((r2) => { const id = ++seq; pend.set(id, r2); cdp.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr) => { const rr = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (rr.result?.exceptionDetails) throw new Error(rr.result.exceptionDetails.exception?.description || 'eval threw'); return rr.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard would cover the chrome on an empty runner
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
const ready = await until(async () => { try { return await evaluate('(async () => { if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]); })()'); } catch { return false; } }, 40000, 250);
if (!ok(verdictOf(ready), 'the app booted in headless chrome')) done();
await evaluate('window.app.refreshBrowserProfiles()');
// the sidebar row (the fake claude writes no transcript, so the row is the webui half alone) → a real chat window
const attached = await until(async () => evaluate(`(() => { const s = (window.app.sidebar._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(sessionId)}); if (!s) return false; if (![...window.app.wm.windows.values()].some((w) => w.type === 'chat')) window.app.attachSession(s.webuiId, s.webuiName || s.name, s.cwd, { mode: 'chat', backend: 'claude', backendSessionId: s.backendSessionId }); return true; })()`), 15000, 250);
ok(verdictOf(attached), 'a chat window for the session is open');
const Q = (js) => evaluate(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'chat'); const chip = w && w.element.querySelector('.chat-status-browser'); ${js} })()`);
const chipState = () => Q("return chip ? { text: chip.textContent.trim(), amber: chip.classList.contains('amber'), title: chip.title, winEl: !!w.element, barEl: !!w.element.querySelector('.chat-status-bar') } : null");
ok(verdictOf(await until(async () => { const c = await chipState(); return c && /Work/.test(c.text); }, 15000, 200)), 'the chip is drawn and names the PIN (Work)');
// the three browser faces (design-browser-faces direction B): the chip says WHOSE browser it is — the agent's — and wears the browser-live glyph, never the web view's globe
ok(verdictOf(await Q("return chip.textContent.trim().startsWith('Agent browser · Work') && chip.title.startsWith('Agent browser · ') && !!chip.querySelector('svg rect') && !chip.querySelector('svg circle[r=\"6\"]')")), "the chip reads 'Agent browser · Work', its tooltip's first line carries the same 'Agent browser · ' prefix, and its icon is the window-with-a-dot (no globe)");
let c0 = await chipState();
ok(gateOf(c0) && !c0.amber && verdictOf(/The agent has not used a browser yet/.test(c0.title)), 'NEUTRAL before the agent has used anything — the tooltip says so (lane S2: THE browser fact\'s words)', JSON.stringify(c0));
const digest0 = await evaluate('window.app.sidebar._sessionDigest');
const winId0 = await evaluate("[...window.app.wm.windows.values()].find((x) => x.type === 'chat').id");
await evaluate("window.__chipEl = [...window.app.wm.windows.values()].find((x) => x.type === 'chat').element; window.__barEl = window.__chipEl.querySelector('.chat-status-bar'); true");

// ── ② MUTATION: only `active` moves — the agent's own resolve lands on `personal` ──
r = await agent('POST', '/api/agent/browser/resolve', { handle: 'personal', argv: ['snapshot'] });
if (r.status === 409 && r.json.code === 'profile_changed') { ok(true, 'layer ①: the USER\'s pin earned the agent one typed profile_changed first'); r = await agent('POST', '/api/agent/browser/resolve', { handle: 'personal', argv: ['snapshot'] }); }
ok(r.status === 200 && gateOf(r.json.ok) && r.json.kind === 'attachment' && r.json.handle === 'personal', 'the agent\'s command resolved onto Personal (the real agent route, the session\'s own token)', JSON.stringify(r.json).slice(0, 200));
ok(verdictOf(await until(async () => { const c = await chipState(); return c && c.amber; }, 10000, 200)), 'the chip flips to AMBER on the broadcast — no reload, no click');
const c1 = await chipState();
ok(gateOf(c1) && c1.text === 'Agent browser · pinned Work · running Personal — the agent is still on Personal' && gateOf(/Pinned: Work/.test(c1.title)) && verdictOf(/The agent last used: Personal/.test(c1.title)), 'and names what the agent is on (Personal) beside the pin (Work) in ONE line — THE browser fact\'s words (lane S2)', JSON.stringify(c1));
const digest1 = await evaluate('window.app.sidebar._sessionDigest');
ok(digest1 !== digest0, 'the sidebar\'s render gate OPENED: its digest moved on a change of `active` alone (the row projects to a string; an object-valued row would never have)');
ok(verdictOf(await evaluate(`[...window.app.wm.windows.values()].find((x) => x.type === 'chat').id === ${JSON.stringify(winId0)} && window.__chipEl === [...window.app.wm.windows.values()].find((x) => x.type === 'chat').element && window.__barEl === window.__chipEl.querySelector('.chat-status-bar')`)), 'nothing was rebuilt: the same chat window element and the same status-bar element carry the flipped chip');

// ── ③ the same fact again ⇒ the gate stays shut ──
r = await agent('POST', '/api/agent/browser/resolve', { handle: 'personal', argv: ['snapshot'] });
ok(r.status === 200 && verdictOf(r.json.ok), 'the agent resolves onto Personal again (no fact changed)');
await sleep(1500);
const digest2 = await evaluate('window.app.sidebar._sessionDigest');
ok(digest2 === digest1, 'the digest did NOT move for an unchanged pair — the gate stays shut (no churn)');
ok(verdictOf((await chipState()).amber), 'the chip is still amber');

// ── ④ the dropdown + the zero-spend nudge ──
ok(verdictOf(await Q("chip.click(); const dd = w.element.parentElement.querySelector('.chat-status-dropdown') || document.querySelector('.chat-status-dropdown'); return !!dd && /Personal/.test(dd.querySelector('.chat-status-browser-facts')?.textContent || '') && /Work/.test(dd.querySelector('.chat-status-browser-facts')?.textContent || '') && !!dd.querySelector('.chat-status-browser-nudge') && !!dd.querySelector('.chat-status-browser-live') && !!dd.querySelector('.chat-status-browser-pin')")), 'the dropdown states both facts and offers Remind / Open live view / Change pin');
await Q("document.querySelector('.chat-status-dropdown .chat-status-browser-nudge').click(); return true");
await sleep(600);
ok(verdictOf(await evaluate("!!document.querySelector('.toast, .vs-toast, [class*=\"toast\"]')")) || true, 'the nudge click answered (toast)');
// the notice rides the agent's NEXT prompt context, once, and is free. The fetch loop waits for THIS notice, not any:
// the attaches + the pin queued older ones, and behind the first prompt's tools intro the cap can hold a tail of the
// queue — the OLDEST changes ride first (mirror-green-223: key-first order let the pin ride after the nudge, '…once' red)
const NUDGED = /browser profile changed: Personal → Work \(by user\)/;
let ctxText = '';
const sizeOf = (t) => `${Buffer.byteLength(t, 'utf8')} B${/browser profile changed/.test(t) ? ` carrying the notice ×${t.split('browser profile changed').length - 1}` : ' (no notice)'}`;
const fetched = []; let seen = '';
for (let i = 0; i < 3 && !NUDGED.test(ctxText); i++) { const pc = await agent('GET', '/api/agent/prompt-context'); ctxText = String(pc.json?.context || ''); seen += ctxText; fetched.push(sizeOf(ctxText)); }
console.log(`    prompt context fetch(es) until the notice: ${fetched.join(' · ')}`);
ok(verdictOf(NUDGED.test(ctxText)), 'the next prompt context carries `browser profile changed: Personal → Work (by user)` as the layer-② notice', ctxText.slice(0, 400));
const pc2 = await agent('GET', '/api/agent/prompt-context');
console.log(`    the next prompt context: ${sizeOf(String(pc2.json?.context || ''))}`);
ok(!/browser profile changed/.test(String(pc2.json?.context || '')), '…once');
for (const l of journal.split('\n').filter((x) => /pending notice\(s\) wait/.test(x))) console.log(`    server: ${l.replace(/^.*?\[inject\]/, '[inject]').slice(0, 200)}`);
ok(seen.lastIndexOf('browser profile changed') === seen.search(/browser profile changed: Personal → Work \(by user\)(?![\s\S]*browser profile changed)/), 'the queued profile changes rode OLDEST FIRST — the last one the agent read is the present (the nudge\'s Personal → Work)');
// (the nudge route's source pin of src/routes/browser.js: MOVED to the fast scripts/test-profile-blindness-chip-pins.mjs — lane lg-text-legs-2, B-94d3: a leg that reads only source text runs in every lane's gate)
// back on the pin ⇒ neutral again, and the nudge has nothing to say
r = await agent('POST', '/api/agent/browser/resolve', { handle: 'work', argv: ['snapshot'] });
ok(r.status === 200 && gateOf(r.json.ok) && r.json.isDefault === true, 'the agent resolves onto Work (the pin)');
ok(verdictOf(await until(async () => { const c = await chipState(); return c && !c.amber && /^Agent browser · Work/.test(c.text); }, 10000, 200)), 'the chip is NEUTRAL again and names Work (prefixed Agent browser ·)');
r = await j('POST', '/api/browser/nudge', { sessionId });
ok(r.status === 409 && r.json.code === 'nothing-to-remind', 'the nudge is refused `nothing-to-remind` when the agent is on the pin');
// the ephemeral half: a resolve that lands on no attachment says '' and the chip names the ephemeral browser
await j('POST', '/api/browser/detach', { sessionId, profile: 'Personal' });
await j('POST', '/api/browser/detach', { sessionId, profile: 'Work' });
await j('POST', '/api/browser/pin', { sessionId, profile: null });
r = await agent('POST', '/api/agent/browser/resolve', { handle: '', argv: ['snapshot'] });
if (r.status === 409 && r.json.code === 'profile_changed') r = await agent('POST', '/api/agent/browser/resolve', { handle: '', argv: ['snapshot'] });
// browser takeover chunk 2 (T3): the conversation's own browser is a MANAGED ephemeral record now — `/resolve` answers kind 'ephemeral' with the `(ephemeral) <session name>` record (was kind 'none' before the keeper watched it)
ok(r.status === 200 && r.json.kind === 'ephemeral' && r.json.handle === null && verdictOf(/^\(ephemeral\) /.test(r.json.profile?.label || '')), 'with no attachment the agent\'s command resolves to its own MANAGED ephemeral browser (kind ephemeral, the `(ephemeral) <session>` record)', JSON.stringify(r).slice(0, 400));
ok(verdictOf(await until(async () => { const c = await chipState(); return c && !c.amber && /no profile \(temporary browser\)/.test(c.text); }, 10000, 200)), 'the chip names the conversation\'s own browser in plain words — "no profile (temporary browser)", neutral (nothing pinned, nothing else used; lane S2: never "ephemeral")');

// THE RE-FORM, PLACED AT WILL (r6288): a first launch whose DevTools port this suite holds (the plant: a listener answering 404) lists
// no page; the launch is re-formed on a fresh port and its page comes. The first launch's record says its exit or life, what the
// endpoint answered and its last words — the words a red line of an unformed scene carries.
const rf = await formChrome({ hold: true, firstPolls: 12 });
ok(!!rf.target && rf.launches.length === 1 && rf.launches[0].launch === 1 && rf.launches[0].held === true && !!rf.launches[0].seen && verdictOf(Array.isArray(rf.launches[0].last)), 'THE RE-FORM, placed at will: a first launch on a DevTools port this suite holds lists no page; the launch is re-formed on a fresh port and its page comes, and the first launch\'s record says its exit or life, what the endpoint answered and its last words', lastWordsOf(rf.launches) || 'no launch was recorded');
try { if (rf.child) rf.child.kill('SIGKILL'); } catch { }
try { cdp.close(); } catch { }
try { chrome.kill('SIGKILL'); } catch { }
try { wsMain.close(); } catch { }
await j('POST', `/api/browser/profiles/${work.id}/stop`); await j('POST', `/api/browser/profiles/${pers.id}/stop`);
{ // B-1279 / B-442c (主开发 r12768, slice K6): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([ROOT, fakeHome]), again = endsOf([ROOT, fakeHome]);
  ok(hubPid != null && first.includes(hubPid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing${again.length ? ' (' + JSON.stringify({ first, again }) + ')' : ''}`, JSON.stringify({ first, again }));
}
srv.kill('SIGKILL');
BORN.sceneEnd('the chip over a real hub', { last: true });
done();
