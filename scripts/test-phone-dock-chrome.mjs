#!/usr/bin/env node
// THE PHONE'S «WAITING FOR YOU» STRIP IS ONE ROW UNTIL TAPPED, IN A REAL CHROME (lane phone-dock-restore — the owner 2026-11-02 on
// the iPhone, .373: «等你操作的那个橙色的菜单，在画面最下方的 iPhone UI 上占据的显示面积过大»). Split out of
// test-chat-needs-card-chrome.mjs as its ㉓ (int374 seam, 2026-11-03): with ㉓ that suite outgrew its 840-s ceiling on the
// Actions runner (㉒ done at 771 s; 759.7 s for all of it on .373), so the phone legs run here on the SAME boot harness — a
// throwaway server in a git worktree (this tree's src/ + built public/), ONE stub `claude` conversation behind the real
// chat-wrapper, headless Chrome over raw CDP — and nothing of the needs cards' other sections:
//   ㉓ three shapes (a hub ask, a 3-option question, a run card) FOLDED at 390×844 (≤ 56 px: the count, the item's words on one
//     line, «View», the door to all; no answer on the row; the composer on screen) → «View» opens THAT item (its answers,
//     ≤ 45 % of the screen) → the head folds it; a newer item while it is open; r2: every button of the opened item answers
//     nothing for ARM_MS after the open, the folded row's clock (live / due / none), the folded count's attention fill; r3: the
//     clock's tap opens the item, nothing waits ⇒ no deadline stamp left and the ticker stopped; the desktop's strip never folds.
//     Row B-60d4: every answer's whole box stands inside the opened box before any scroll (a command of three lines beside a
//     warning row and beside the widest «Always», 390 × 844 and 360 × 800): the box's own height is the sheet's bound, no measure.
//   RED CONTROLS: the open's stamp taken back; the fill rule cut; the clock's rules cut; the r2 lines put back (a bundle built
//     from this source); the phone block's rules cut out of the page's sheet.
// (The phone pins that ride other sections — ⑰ ⑲ ㉑'s «View» opens and ㉑'s r14 folded-clock leg — stay in
// test-chat-needs-card-chrome: they read those sections' own conversations.)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, relayBroadcastJs, CHROME_QUIET } from './scratch.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a suite's changed client is built as the product builds its own
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): the starts' own temp folder
// B-1279 third slice (主开发 r11039, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-phone-dock-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public', 'bundle.js'))) { console.log('✗ no public/bundle.js — run `npm run build` first'); process.exit(1); }

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('phone-dock-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('phone-dock-chrome');
const stubDir = path.join(root, 'stub');
const MUT6 = scratch('phone-dock-mut6');
const WORK = path.join(stubDir, 'work', 'ops');
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-phone-dock-chrome') : scratch('phone-dock-shots');
for (const d of [stubDir, WORK, SHOTS]) fs.mkdirSync(d, { recursive: true });
const ORIGIN = `http://127.0.0.1:${PORT}`;
let pass = 0, fail = 0, skipped = 0;
/** a leg whose premise is a FONT fact absent here: said BY NAME with what was measured, never assumed (lane needs-card-tail r13) */
const skip = (n, why) => { skipped++; console.log(`  ○ SKIP ${n} — ${typeof why === 'string' ? why : JSON.stringify(why).slice(0, 1500)}`); };
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CONV = 'fake-poll/fake-poll-ops';

// ── the stub CLI: each user line = ONE turn; a line naming a verb RUNS the real CLI as a Bash tool call (tool_use → the CLI
//    through the hub → tool_result = its output), then one sentence; the CLIs are this tree's data/bin, run by node ──
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const { spawnSync } = require('child_process');
const SID = 'cn-' + process.pid;
const BIN = ${JSON.stringify(path.join(wt, 'data', 'bin'))};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.308' });
const VERBS = {
  ask: ['vibespace-ask', ['Which do we ship first?', '--detail', 'A: the payments fix — small, tested. B: the reports page — larger. I recommend A.', '--options', 'A — payments fix|B — reports page']],
  request: ['vibespace-channels', ['request', ${JSON.stringify(CONV)}, 'I watch the ops room for outages while you are away']],
  watch: ['vibespace-channels', ['watch', ${JSON.stringify(CONV)}, '--mode', 'wake', '--why', 'wake me on outages so I can open an incident']],
  tall: ['vibespace-ask', ['Before I merge the reports page tonight, which of the five rollout plans do we take, given that the payments fix already went out this morning, the team is away until Monday, the on-call rota has one person on it, and the last staged rollout took four hours to finish?', '--detail', 'Each plan is written up in the release notes. I recommend B.', '--options', 'Plan A — ship it all|Plan B — staged|Plan C — behind a flag|Plan D — wait a day|Plan E — ask the team']],
  // lane needs-card-tail r10 (⑰): a 400-character question, and one with six options
  big: ['vibespace-ask', ["Before we cut the release tonight, which of the rollout plans do we take for the reports page, given that the payments fix went out this morning, the team is away until Monday, the on-call rota has one person on it, the last staged rollout took four hours to finish, two customers asked for the export button by Friday, the database migration is still running on the replica, and the notes for support are not written yet?", '--detail', 'Plan A ships tonight; plan B waits for Monday. I recommend B.', '--options', 'A — tonight|B — Monday']],
  six: ['vibespace-ask', ['Which region do we open next?', '--detail', 'Six regions are ready; one at a time.', '--options', 'Frankfurt|Tokyo|São Paulo|Sydney|Toronto|Mumbai']],
};
let n = 0, buf = '', chain = Promise.resolve();
const turn = (line) => {
  const k = ++n;
  // lane needs-card-tail: «do:fill150» = 150 steps in this one turn, each a line of text + a tiny tool call (a text record and
  // a tool card — consecutive text alone merges into one record): the history that puts what came before far above the
  // window a chat loads at its tail (the window walks back to 24 text cards)
  const fill = /do:fill(\\d+)(t?)/.exec(line); // (lane needs-card-tail r10: «t» = a tall line — ⑰'s reader 5000 px up)
  if (fill) {
    for (let j = 0; j < Number(fill[1]); j++) {
      out({ type: 'assistant', session_id: SID, uuid: 'a-f' + k + '-' + j, message: { id: 'mf' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: fill[2] ? ('Filler line ' + j + ' of a long history, written long enough to wrap. ').repeat(14) : 'Filler line ' + j + ' of a long history.' }] } });
      out({ type: 'assistant', session_id: SID, uuid: 'a-ft' + k + '-' + j, message: { id: 'mft' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: 'toolu_f' + k + '_' + j, name: 'Bash', input: { command: 'echo ' + j } }] } });
      out({ type: 'user', session_id: SID, uuid: 'u-ft' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_f' + k + '_' + j, content: String(j), is_error: false }] } });
    }
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
    return;
  }
  const verb = Object.keys(VERBS).find((v) => line.includes('do:' + v));
  // the stress shape (acceptance round 2): «do:q3 do:q4 …» = one ask per number, each its own Bash call in this ONE turn
  // (lane needs-card-tail: «do:h73» = a stress question whose tool output keeps the item's id to itself — no record NAMES it)
  const calls = verb ? [[verb, ...VERBS[verb]]] : [...line.matchAll(/do:([qlhu])(\\d+)/g)].map((m) => [m[1] + m[2], 'vibespace-ask', [(m[1] === 'l' ? 'Longer question ' + m[2] + ': ship change ' + m[2] + ' today, once the reports page and the payments fix are both merged and the notes are written?' : 'Stress question ' + m[2] + ': ship change ' + m[2] + ' today?'), '--detail', 'Change ' + m[2] + ' is ready and tested. I recommend yes.', '--options', 'yes|no', ...(m[1] === 'u' ? ['--urgency', 'urgent'] : [])]]); // (r11: «do:u» = urgent — band 1, the announce's)
  // lane needs-card-tail r10 (⑰'s thirty): «do:par» files the turn's asks SIX at a time (one Bash card each, the same
  // records — the results land when their batch has run); a serial turn of 29 real CLI calls took ~90 s of the suite's clock
  if (/do:par/.test(line)) {
    const { spawn } = require('child_process');
    const one = ([vb, cli, argv], j) => new Promise((res) => {
      const tid = 'toolu_cn' + k + '_' + j;
      const command = cli + ' ' + argv.map((a) => (/^[\\w./:-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
      out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k + '-' + j, message: { id: 'mt' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'file it for the user' } }] } });
      const ch = spawn(process.execPath, [BIN + '/' + cli, ...argv], { env: process.env }); let text = '';
      ch.stdout.on('data', (d) => { text += d; }); ch.stderr.on('data', (d) => { text += d; });
      ch.on('close', (code) => { require('fs').appendFileSync(${JSON.stringify(path.join(stubDir, 'cli.log'))}, '### ' + vb + ' rc=' + code + '\\n' + text + '\\n'); out({ type: 'user', session_id: SID, uuid: 'u-t' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: text || '(no output)', is_error: code !== 0 }] } }); res(); });
    });
    return (async () => {
      for (let b = 0; b < calls.length; b += 6) await Promise.all(calls.slice(b, b + 6).map((c, i) => one(c, b + i)));
      out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'Filed them for you — they wait on your answer.' }] } });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
    })();
  }
  calls.forEach(([vb, cli, argv], j) => {
    const tid = 'toolu_cn' + k + '_' + j;
    const command = cli + ' ' + argv.map((a) => (/^[\\w./:-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
    out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k + '-' + j, message: { id: 'mt' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'file it for the user' } }] } });
    const r = spawnSync(process.execPath, [BIN + '/' + cli, ...argv], { env: process.env, encoding: 'utf8', timeout: 60000 });
    const text = String(r.stdout || '') + (r.stderr ? String(r.stderr) : '');
    require('fs').appendFileSync(${JSON.stringify(path.join(stubDir, 'cli.log'))}, '### ' + vb + ' rc=' + r.status + '\\n' + text + '\\n');
    out({ type: 'user', session_id: SID, uuid: 'u-t' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: vb[0] === 'h' ? 'filed.' : text || '(no output)', is_error: r.status !== 0 }] } });
  });
  out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: calls.length ? 'Filed it for you — it waits on your answer.' : 'ok' }] } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
};
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user') continue; const c = m.message && m.message.content; const txt = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x && x.text || '').join(' ') : ''; chain = chain.then(() => new Promise((res) => setTimeout(() => { Promise.resolve(turn(txt)).then(res, res); }, 120))); } });
process.stdin.on('end', () => setTimeout(() => process.exit(0), 300));
`, { mode: 0o755 });

// ── the RED CONTROL's bundle: THIS source without the needs cards (the base's chat — a missing anchor = a named red in ⓪) ──
// ── throwaway server in a worktree (the tree's src/ + built public/ + data/bin — the CLIs the stub runs) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', NO_AUTO_OPEN: '1' }, keepLog: path.join(SHOTS, 'server.log') });
const chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  for (const d of [chromeDir, MUT6]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);
const PENDS = new Map();
// run bare (no gate) the suite assumes its ci.mjs row's budget (budgetFor: a chrome heavy row, 900 s) and says so — lane
// needs-card-tail r5: a run by hand took the 300 s default, and its own clock fired at 270 s, 23 s into ⑬, on a suite that
// runs ~430 s alone (int361's direct run of 497beb03; the gate's runs were green)
const BARE = !process.env.VIBESPACE_SUITE_BUDGET_MS;
// (lane needs-card-tail r10: ⑰ — the strip's stress shapes, two pages, ~40 real CLI filings — lifts the suite's own ceiling
// 600 → 840 s, inside its row's 900 s budget less the watchdog's 30 s)
const WD = armWatchdog({ capMs: 420e3, env: BARE ? { ...process.env, VIBESPACE_SUITE_BUDGET_MS: '480000' } : process.env, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
console.log(`watchdog: ${Math.round(WD.deadline.ms / 1000)} s (${WD.deadline.capped ? "the suite's own ceiling" : 'the budget − 30 s'}; the budget ${Math.round(WD.deadline.budgetMs / 1000)} s — ${BARE ? "a bare run: its ci.mjs row's" : "the gate's"})`);
await hub.ready();

// ── raw CDP, one connection per page (+ the RED control's bundle through the Fetch domain) ──
const WebSocket = require('ws');
const FA = require(path.join(repo, 'src/foryou-actions.js')); // r11: newestFirst — the stack's and the dock's ONE order
let seq = 0; let mutant = null;
const pageErrors = [];
async function connect(target) {
  const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r));
  const pend = new Map();
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
    if (m.method === 'Fetch.requestPaused') {
      const p = m.params, u = new URL(p.request.url);
      if (mutant?.bundle && u.pathname === '/bundle.js') sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.fulfillRequest', params: { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: mutant.bundle.toString('base64') } }));
      else sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.continueRequest', params: { requestId: p.requestId } }));
    }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
    sock.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } try { return await evalJs(expr); } catch { return false; } };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
  // every card's FIRST sighting, stamped on the page's clock (= the hub's: one machine) — the «within 1 s» judge
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__cnSeen = {}; new MutationObserver(() => { for (const c of document.querySelectorAll('.cn-card[data-item]')) if (!window.__cnSeen[c.dataset.item]) window.__cnSeen[c.dataset.item] = Date.now(); }).observe(document, { childList: true, subtree: true });` });
  const device = async (w, h, { mouse = false } = {}) => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mouse ? 1 : 2, mobile: !mouse });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: !mouse, maxTouchPoints: mouse ? 1 : 5 });
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: mouse ? 'hover' : 'none' }, { name: 'pointer', value: mouse ? 'fine' : 'coarse' }] });
  };
  const load = async () => {
    const lp = await loadPage(cdp, ORIGIN + '/');   // B-1217 (13): the wait is tied to THIS navigation's document; a timeout is a named red (scripts/cdp-page-load.mjs)
    // (主开发 r1291) a load of a suite-built bundle PRINTS its time and its asks, so the margin shows on a green run
    if (mutant?.bundle) console.log(`  · a mutant load (the suite's own ${mutant.bundle.length}-byte bundle): the app booted in ${lp.ms} ms (${lp.asks} ask(s))`);
    await waitFor(`!document.getElementById('loading-screen')`, 15000); await sleep(900);
  };
  const tapAt = async (x, y) => {
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(60);
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(350);
  };
  const clickAt = async (x, y) => {
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(30);
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await sleep(40);
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(350);
  };
  const centre = (sel) => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView?.({ block: 'nearest' }); const b = e.getBoundingClientRect(); return b.width && b.height ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; })()`);
  const press = async (sel, { touch = true } = {}) => { const p = await centre(sel); if (!p) throw new Error('press: nothing at ' + sel); await (touch ? tapAt(p.x, p.y) : clickAt(p.x, p.y)); };
  const shot = async (name) => { try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
  return { cdp, evalJs, waitFor, device, load, tapAt, clickAt, press, shot, front: () => cdp('Page.bringToFront'), close: () => { try { sock.close(); } catch { } } };
}
// ── ㉓ r3's RED CONTROL: THIS source with the phone row's r2 lines put back — the capture's row test (the clock no row's child
//    ⇒ a dead zone) and the return before the clock's clearing (a hidden clock still stamped ⇒ the page's ticker kept counting) —
//    and row B-60d4's: the open's arm without the two doors, the open that lets no notice go, a run's command no strip calls cut ──
let DOCK_BUNDLE = null, DOCK_ERR = '';
try {
  fs.mkdirSync(MUT6, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT6}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT6, 'node_modules'));
  for (const [rel, from, to] of [['src/lib/chat-needs-card.js', "      if (open && !head) return;\n", "      if (!head && !ev.target.closest('.cad-look') && (open || !ev.target.closest('.cad-rows'))) return;\n"],
    ['src/lib/chat-needs-card.js', '    if (clock && !line && !clock.hidden) {', '    if (!entry) return;\n    if (clock && !line && !clock.hidden) {'],
    ['src/lib/chat-needs-card.js', " button, .cad-jump, .cad-all')", " button')"],
    ['src/lib/chat-needs-card.js', '    if (open && !was) this.app.foryouRows?.letGo?.(this._dockIds || []);\n', ''],
    ['src/lib/user-todos-panel.js', '({ left, top } = annTuck(pr.width, pr.height, vw, vh));', '({ left, top } = annFree(pr.width, pr.height, vw, vh, null));'],
    ['src/foryou-actions.js', 'stripCut: cmd.length > RUN_STRIP_SEG', 'stripCut: false']]) {
    const f = path.join(MUT6, rel), s = fs.readFileSync(f, 'utf8');
    if (s.split(from).length !== 2) throw new Error(`mutant anchor ${rel}: ` + from.trim().slice(0, 50));
    fs.writeFileSync(f, s.replace(from, () => to));
  }
  buildClientBundle({ repo, root: MUT6, outFile: path.join(MUT6, 'bundle-mut.js') });
  DOCK_BUNDLE = fs.readFileSync(path.join(MUT6, 'bundle-mut.js'));
} catch (e) { DOCK_ERR = String(e && e.message || e).split('\n')[0]; }

const targets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).filter((x) => x.type === 'page');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await targets())[0]; } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const A = await connect(target);

// ── the conversation (a stub claude behind the real chat-wrapper) and its turns ──
const hubWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const frames = [];
await new Promise((r) => hubWs.on('open', r)); hubWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
hubWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId: 'cn-ops' }));
let SID = null; for (let i = 0; i < 100 && !SID; i++) { const f = frames.find((m) => m?.type === 'created' && m.reqId === 'cn-ops'); if (f) SID = f.sessionId; else await sleep(150); }
const say = (text) => hubWs.send(JSON.stringify({ type: 'chat-input', sessionId: SID, text }));
const api = async () => (await (await fetch(`${ORIGIN}/api/user-todos`)).json()).todos;
const findOpen = async (pred, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const it = (await api()).open.find(pred); if (it) return it; await sleep(150); } return null; };
const cliLog = () => { try { return fs.readFileSync(path.join(stubDir, 'cli.log'), 'utf8'); } catch { return ''; } };
/** the CLI's output lands in the log when the CLI EXITS — a moment after its item is on the hub */
const logHas = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(cliLog())) return true; await sleep(120); } return re.test(cliLog()); };
const CHAT = (sid) => `[...app.wm.windows.values()].find((w) => w.type === 'chat' && app.sessions.get(w.id)?.sessionId === ${JSON.stringify(sid)})`;
const openChat = (P) => P.evalJs(`(() => { if (!${CHAT(SID)}) app.attachSession(${JSON.stringify(SID)}, 'ops watch', ${JSON.stringify(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
/** The card of item `id` in page P: where it sits (the record's command), its kind, its verbs, its words, its rect. */
const CARD = (id) => `(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return null; const host = c.closest('.chat-msg'); const raw = host && host._rawMsg; const b = c.getBoundingClientRect(); const lr = c.closest('.chat-message-list')?.getBoundingClientRect();
  return { open: c.classList.contains('cn-open'), done: c.classList.contains('cn-done'), kind: c.dataset.kind, hostRole: raw && raw.role, hostCmd: raw && raw.content && raw.content[0] && raw.content[0].input ? String(raw.content[0].input.command || '') : '', head: c.querySelector('.cn-head')?.textContent || '', text: c.querySelector('.ut-text')?.textContent || '', verb: c.querySelector('.cn-line-verb')?.textContent || '', line: c.querySelector('.cn-line')?.textContent || '',
    verbs: [...c.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => (x.getAttribute('data-label') || x.textContent || '').trim()), chips: [...c.querySelectorAll('.ut-opt')].map((x) => (x.getAttribute('aria-label') || x.textContent)), approve: !!c.querySelector('.ut-action-proposal[data-answer="approve"]'),
    rect: { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }, list: lr ? { top: Math.round(lr.top), bottom: Math.round(lr.bottom) } : null, flash: c.classList.contains('chat-ask-flash'), el: !!c }; })()`;
/** the conversation's ChatView in the page (its needs cards, its list) */
const VIEW = `(() => { for (const v of app.sessions?.values?.() || []) if (v && v._needsCards && v._messageList?.isConnected) return v; return null; })()`;
// lane phone-dock-restore: the phone's strip is ONE row until tapped — a phone leg that reads the item's answers opens it first
// (a tap on its «View»), then waits the press arm (what the open moved under the finger answers nothing for ARM_MS)
const OPENSTRIP = `(() => { const d = [...document.querySelectorAll('.chat-attn-dock:not([hidden])')].find((x) => x.getClientRects().length), b = d && d.querySelector(':scope > .cad-look'); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;
const openStrip = async (P) => { const at = await P.evalJs(SPOT("[...document.querySelectorAll('.chat-attn-dock:not([hidden]) > .cad-look')].find((x) => x.getClientRects().length)")); if (at && at.over) console.log(`  · over the middle of «View» lies ${at.over}: the tap goes to ${at.x == null ? 'nothing' : 'a point of its own'}`); if (at && at.x != null) { await P.tapAt(at.x, at.y); await sleep(800); } return !!at && at.x != null; };
/** WHERE A FINGER CAN PRESS `el` (an expression for it): its middle, or the point of its own nearest to that (3 px clear above and below) where something lies over the middle (`over` = what does);
 *  `free` of `of` = the points asked that are its own, x null = none is. A tap goes where this says, never blind to a middle: an arrival's notice can lie over it, and the tap is the notice's then. */
const SPOT = (el) => `(() => { const e = ${el}; if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
  const lies = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)) ? null : h ? (h.getAttribute('class') || h.tagName).slice(0, 40) : 'nothing'; };
  const pts = [[mx, my]]; for (const fx of [0.5, 0.25, 0.1]) for (let k = 0; k < 22; k++) pts.push([r.left + r.width * fx, r.top + r.height * (k + 0.5) / 22]);
  const free = pts.filter(([x, y]) => [-3, 0, 3].every((d) => lies(x, y + d) === null)).sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
  return { x: free.length ? free[0][0] : null, y: free.length ? free[0][1] : null, over: lies(mx, my), free: free.length, of: pts.length, top: Math.round(r.top), bottom: Math.round(r.bottom) }; })()`;
/** lane needs-card-tail r10: THE ATTENTION DOCK's count (the strip above the message box — the bar's chip is gone) */
const CHIP = `(() => { const c = document.querySelector('.chat-attn-dock:not([hidden]) .cad-count'); if (!c || !c.offsetParent) return null; return { text: c.textContent.trim(), title: c.title, clickable: !!c.closest('.chat-attn-dock').querySelector('.cad-rows .ut-text[role="button"]') }; })()`;
/** THE PERSON'S PRESS AFTER A SCROLL: the transcript moves the card's Approve (the row pass stamped it before), rests 1.5 s
 *  (past ARM_MS), then a real click where it stands — → {moved, at, toast} */
const scrollThenPress = async (P, id) => {
  const sel = `.cn-card[data-item="${id}"] .ut-action-proposal[data-answer="approve"]`;
  const m = await P.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; const l = b.closest('.chat-message-list'); const t0 = b.getBoundingClientRect().top; b.scrollIntoView({ block: 'center' }); if (Math.abs(b.getBoundingClientRect().top - t0) < 2) { l.scrollTop = Math.max(0, l.scrollTop - 60); if (Math.abs(b.getBoundingClientRect().top - t0) < 2) l.scrollTop += 120; } return { moved: Math.round(b.getBoundingClientRect().top - t0) }; })()`);
  await sleep(1500);
  const at = m && await P.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (at) await P.clickAt(at.x, at.y);
  await sleep(700);
  const toast = await P.evalJs(`[...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | ')`);
  return { ...(m || {}), at, toast };
};
const T0 = Date.now();
const lap = (what) => console.log(`  (${what} at ${((Date.now() - T0) / 1000).toFixed(1)} s)`);

try {
  // (the needs cards' setup — the ops conversation's ask and access request — is not this suite's: ㉓ files its own items)
  const J = (x) => JSON.stringify(x);
  const newConv = (tag) => new Promise((res) => { // (⑧'s \`frames\` shadows the hub's frame list here — the hub's answer heard directly)
    const on = (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { } if (m && m.type === 'created' && m.reqId === 'cn-' + tag) { hubWs.off('message', on); res(m.sessionId); } };
    hubWs.on('message', on); hubWs.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId: 'cn-' + tag })); setTimeout(() => { hubWs.off('message', on); res(null); }, 15000); });
  const sayTo = (sid, text) => hubWs.send(J({ type: 'chat-input', sessionId: sid, text }));
  const byText = async (re, n, ms = 20000) => { const t0 = Date.now(); let o = []; while (Date.now() - t0 < ms) { o = (await api()).open.filter((i) => re.test(i.text)); if (o.length >= n) break; await sleep(200); } return (o.length >= n ? o : markTimedOut(o, ms, `byText (${n} questions open)`)).sort((a, b) => a.createdAt - b.createdAt); };   // a wait that runs out says so (r1372; test-ci-gate §2p)
  const openOnly = (P, sid) => P.evalJs(`(() => { app.phoneHome?.hide?.(); for (const w of [...app.wm.windows.values()]) if (w.type === 'chat' && app.sessions.get(w.id)?.sessionId !== ${J(sid)}) app.wm.closeWindow(w.id); if (!${CHAT(sid)}) app.attachSession(${J(sid)}, 'round five', ${J(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
  const toConv = async (P, sid, ids, w, h, touch, max = !touch) => {
    await P.device(w, h, touch ? undefined : { mouse: true }); await P.load(); await openOnly(P, sid);
    if (max) { await P.waitFor(`!!${CHAT(sid)}`, 8000); await P.evalJs(`(() => { const w = ${CHAT(sid)}; if (!w) return false; if (${J(max)} === true) { if (!w.isMaximized) app.wm.toggleMaximize(w.id); } else { if (w.isMaximized) app.wm.toggleMaximize(w.id); app.wm.resizeWindowTo(w.id, ${J(max)}); } return true; })()`); }
    await P.waitFor(`${J(ids)}.every((id) => { const c = document.querySelector('.cn-card[data-item="' + id + '"]'); return !!c && c.getClientRects().length > 0; }) && !app.phoneHome?.shown?.()`, 15000); await sleep(900);
  };

  // ── ㉓ THE PHONE'S STRIP IS ONE ROW UNTIL TAPPED (lane phone-dock-restore — the owner 2026-11-02 on the iPhone, .373: «等你操作的那个
  //    橙色的菜单，在画面最下方的 iPhone UI 上占据的显示面积过大»; the base 74b98357e at 390×844: a hub ask's strip 254 px, a 3-option
  //    question's 192, a run card's 338 of the 844). Three shapes FOLDED (≤ 56 px: the count, the item's own words cut on one line,
  //    «View», the door to all; no answer on the row; the composer on screen) → «View» opens THAT item (its answers, ≤ 45 % of the
  //    screen, the composer on screen) → the head folds it. A newer item while it is open: folded, its words and count, the
  //    composer keeps the focus. The desktop's strip never folds. RED CONTROL: the phone block's rules cut out of the page's sheet
  //    ⇒ the folded-height leg red by name.
  console.log('㉓ THE PHONE\'S STRIP IS ONE ROW UNTIL TAPPED — folded ≤ 56 px, «View» opens the item in place (≤ 45 % of the screen), the head folds it (lane phone-dock-restore)');
  try {
    const PUSH23 = (list) => `(async () => { const d = await (await fetch('/api/user-todos')).json(); const todos = d.todos; todos.open = ${list}; ${relayBroadcastJs(`{ type: 'user-todos-updated', todos }`, "app.ws.globalHandlers")} return 1; })()`;
    const s23 = await newConv('strip'); await sleep(600); sayTo(s23, 'hello'); await sleep(1500);
    await A.front(); await toConv(A, s23, [], 390, 844, true);
    const KEY23 = await A.evalJs(`(app.foryouRows.keysForWin(${CHAT(s23)}.id) || [])[0] || null`);
    const T23 = Date.now(), NAME = 'gateway-integration-api-key-01';
    const more23 = [1, 2].map((k) => ({ id: 'ut-r23more' + k, sessionKey: KEY23, status: 'open', kind: 'action', by: 'agent', urgency: 'normal', text: ['Ship the payments fix tonight?', 'Keep the old VPN profile?'][k - 1], detail: '', createdAt: T23 - 900e3 - k * 60e3 }));
    const SHAPES23 = {
      hub: { answers: 3, words: 'ops bot wants to write a file on mac1', item: { id: 'ut-r23hub01', sessionKey: KEY23, status: 'open', kind: 'action', origin: 'machines', by: 'agent', urgency: 'urgent', createdAt: T23 - 19e3, expiresAt: T23 + 3600e3,
        text: 'ops bot wants to write a file on mac1', detail: 'write /home/userW/.vibespace/cursor.json · 40 B', action: { type: 'hub-act-ask', askId: 'h'.repeat(32), hostId: 'host-mac1', machine: 'mac1', kind: 'files' } } },
      q3: { answers: 3, words: 'Which region do we open next?', item: { id: 'ut-r23q3001', sessionKey: KEY23, status: 'open', kind: 'action', by: 'agent', urgency: 'normal', createdAt: T23 - 120e3, text: 'Which region do we open next?', detail: '', options: ['Frankfurt — the closest to the EU customers', 'Singapore — the APAC waitlist', 'São Paulo — the newest sign-ups'] } },
      run: { answers: 3, words: null, item: { id: 'ut-r23run01', sessionKey: KEY23, status: 'open', kind: 'action', origin: 'vault', by: 'agent', urgency: 'urgent', text: 'ops bot wants to run a command with a stored secret', detail: 'Program: key-probe.sh', createdAt: T23 - 19e3, expiresAt: T23 + 3600e3,
        action: { type: 'vault-run-ask', askId: 'r'.repeat(32), always: false, window: true, tool: 'key-probe.sh' },
        facts: { v: 2, who: 'ops bot', tool: { name: 'key-probe.sh', path: '~/workspace/ops/net/key-probe.sh', writable: false }, cmd: 'net/key-probe.sh --site default --check wan,lan', folder: '~/workspace/ops',
          secrets: [{ name: NAME, entry: NAME, ref: 'vault://secrets/' + NAME + '/value', as: { kind: 'env', name: 'GW_KEY' }, own: false, provenance: 'stored', forHost: null, sendsTo: null }],
          env: [], hosts: { known: false, list: [], why: 'tool-names-none' }, shape: 'tool', always: { offered: false, why: 'destination-unknown', directive: null },
          reason: { notOwn: true, away: [{ ref: 'vault://secrets/' + NAME + '/value', forHost: null, host: null, unknown: true, keep: false }] }, templates: [], masking: 'common-encodings',
          window: { offered: true, until: T23 + 3600e3, entries: [NAME], switchOn: true } } } },
    };
    const S23 = `(() => { const w = ${CHAT(s23)}, d = w && w.element.querySelector('.chat-attn-dock'); if (!d || d.hidden) return null;
      const box = (e) => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), w: Math.round(r.width) }; };
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const row = d.querySelector('.cad-rows > .ut-item'), q = row && row.querySelector(':scope > .ut-body > .ut-text'), head = d.querySelector(':scope > .cad-head'), comp = w.element.querySelector('.chat-input-area');
      const targets = [...d.querySelectorAll('button, [role="button"], summary')].filter(vis).map((b) => ({ k: (b.getAttribute('data-label') || b.textContent || '').trim().slice(0, 24), cls: b.className.split(' ')[0], ...box(b) }));
      const answers = [...d.querySelectorAll('.ut-exit-answer > button, .ut-opt')].filter(vis);
      return { id: row ? row.dataset.id : null, q: q && vis(q) ? q.textContent : null, qOne: !!q && Math.round(q.getBoundingClientRect().height) <= 46, num: vis(d.querySelector('.cad-num')) ? d.querySelector('.cad-num').textContent : null,
        look: vis(d.querySelector('.cad-look')), all: vis(d.querySelector('.cad-all')) ? getComputedStyle(d.querySelector('.cad-all'), '::after').content : null, answers: answers.length, open: d.classList.contains('cad-open'), expanded: head && head.getAttribute('aria-expanded'),
        dock: box(d), held: d.scrollHeight, shown: d.clientHeight, vh: innerHeight, comp: box(comp), targets, small: targets.filter((x) => x.h < 44 || x.w < 44).map((x) => x.k + ' ' + x.w + '×' + x.h), focus: document.activeElement ? document.activeElement.tagName + '.' + (document.activeElement.className || '').split(' ')[0] : null }; })()`;
    const onScreen = (x) => !!x && !!x.comp && x.comp.bottom <= x.vh + 1 && x.comp.top >= x.dock.bottom - 1;
    const foldedOk = (x, words) => !!x && !x.open && x.dock.h <= 56 && !!x.q && (words == null || x.q === words) && x.qOne && x.look && x.answers === 0 && !!x.all && /3/.test(x.num || '') && onScreen(x) && !x.small.length && x.expanded === 'false';
    const noToasts23 = `(() => { for (const t of document.querySelectorAll('#global-toasts > *')) t.remove(); return 1; })()`;
    const STRIP23 = `${CHAT(s23)}.element.querySelector('.chat-attn-dock')`;
    /** A person shuts the opened strip: a tap on its head where the head is its own, else on the item's question (the same press); says which and where. */
    const shutStrip = async () => {
      const head = await A.evalJs(SPOT(`${STRIP23}.querySelector(':scope > .cad-head')`)), q = head && head.x != null ? null : await A.evalJs(SPOT(`${STRIP23}.querySelector(':scope > .cad-rows > .ut-item > .ut-body > .ut-text')`));
      const at = head && head.x != null ? head : q && q.x != null ? q : null; if (at) { await A.tapAt(at.x, at.y); await sleep(500); }
      return { door: !at ? null : at === head ? 'its head' : 'its question', y: at && Math.round(at.y), head };
    };
    const show = async (it) => { await A.evalJs(PUSH23('[]')); await sleep(500); await A.evalJs(PUSH23(J([it, ...more23]))); await A.waitFor(`(() => { const x = ${S23}; return !!x && x.id === ${J(it.id)}; })()`, 8000); await sleep(900); await A.evalJs(noToasts23); await sleep(200); };
    for (const [name, S] of Object.entries(SHAPES23)) {
      await show(S.item);
      const f = await A.evalJs(S23);
      await A.shot(`phone-390-strip-${name}.png`);
      check(`㉓ ${name}: FOLDED on the phone — ${f && f.dock.h} px of ${f && f.vh} (≤ 56; the base drew this shape 192–338), the count «${f && f.num}», its words «${f && f.q && f.q.slice(0, 40)}» on ONE line, «View» and the door «${f && f.all}», no answer on the row (${f && f.answers}), every target ≥ 44 px, the composer on screen (${f && f.comp && f.comp.top}–${f && f.comp && f.comp.bottom})`, verdictOf(foldedOk(f, S.words)), f);
      await openStrip(A);
      const o = await A.evalJs(S23);
      await A.shot(`phone-390-strip-${name}-open.png`);
      check(`㉓ ${name}: «View» OPENS that item in place — its ${o && o.answers} answers (${S.answers}), ${o && o.dock.h} px ≤ 45 % of ${o && o.vh}, the composer on screen, the head says it is open (aria-expanded ${o && o.expanded})`,
        !!o && gateOf(o.open) && o.id === S.item.id && o.answers === S.answers && o.dock.h <= Math.round(0.45 * o.vh) + 1 && gateOf(onScreen(o)) && o.expanded === 'true' && !o.small.length, o);
      const hp = await shutStrip();
      const c = await A.evalJs(S23);
      check(`㉓ ${name}: a tap on the head FOLDS it again (${c && c.dock.h} px; the tap on ${hp.door}${hp.head && hp.head.over ? `, over its middle «${hp.head.over}»` : ''})`, hp.door === 'its head' && verdictOf(foldedOk(c, S.words)), { c, hp });
    }
    // a newer item while it is open: IT STAYS OPEN on the item the person opened (主开发 2026-11-13, the owner's case — law 7: «the
    // open state survives a redraw of the strip: a new item arriving, a count change»; it was: the row folded to the newer one),
    // the count says 4; the composer keeps the focus
    await show(SHAPES23.hub.item); await openStrip(A);
    await A.evalJs(`(() => { const t = [...${CHAT(s23)}.element.querySelectorAll('.chat-input-area ~ * textarea, textarea')].find((x) => !x.closest('.chat-attn-dock') && x.getClientRects().length); t.focus(); return document.activeElement === t; })()`);
    const newer = { ...SHAPES23.q3.item, id: 'ut-r23newer', text: 'Rotate the staging password now?', createdAt: Date.now() };
    await A.evalJs(PUSH23(J([newer, SHAPES23.hub.item, ...more23]))); await A.waitFor(`(() => { const w = ${CHAT(s23)}, d = w && w.element.querySelector('.chat-attn-dock'); return !!d && /4/.test(((d.querySelector('.cad-count') || {}).textContent || '') + ((d.querySelector('.cad-num') || {}).textContent || '')); })()`, 8000); await sleep(600); await A.evalJs(noToasts23);
    const nw = await A.evalJs(S23), cnt = await A.evalJs(`(() => { const d = ${CHAT(s23)}.element.querySelector('.chat-attn-dock'); return ((d.querySelector('.cad-count') || {}).textContent || '') + ' ' + ((d.querySelector('.cad-num') || {}).textContent || ''); })()`);
    check(`㉓ a NEWER item while the row is open: it STAYS open on the item opened («${nw && nw.q && nw.q.slice(0, 30)}»), the count says «${cnt}» — and the composer keeps the focus (${nw && nw.focus})`, !!nw && gateOf(nw.open) && nw.id === SHAPES23.hub.item.id && gateOf(/4/.test(cnt)) && verdictOf(/^TEXTAREA/.test(nw.focus || '')), { nw, cnt });
    // ── row B-60d4 (lane bl-storage) — EVERY ANSWER STANDS WHOLE IN THE OPENED BOX, before any scroll. The «≤ 45 %» above is the
    //    sheet's own max-height (45dvh, scrolling inside): the box is never taller, whatever it holds, so that leg cannot say that
    //    an answer went under its edge. Asked here: a command of three lines, whole (95 characters: the sheet breaks it anywhere); beside
    //    it a warning row, the widest «Always», or a warning and the «asked again» line; three approvals waiting; 390 × 844,
    //    360 × 800 and a phone's browser with its bars drawn (390 × 664, a lower box); each answer's whole box inside the box's own
    //    edges; the clock in the head's lines, its sentence not drawn; the two doors on one line under the answers. A LATE ask
    //    keeps its sentence (it says what an Allow does now) and no short clock, its answers whole too. RED CONTROLS: this row's
    //    rules matched to nothing in the page ⇒ every answer stands at least 40 px lower, and where `cut` names the screen one
    //    goes under the edge; the doors' one rule alone ⇒ the doors above the item, and at `doors` an answer under the edge
    //    (its picture = before that rule); given back ⇒ whole.
    const CMD3 = 'rclone copy /srv/backups/nightly/pictures remote:archive/pictures --include *.jpg --transfers 4', HOST3 = 'backup.example.com';
    const waits23 = [1, 2].map((k) => ({ ...SHAPES23.hub.item, id: 'ut-r23wait' + k, createdAt: T23 - 900e3 - k * 60e3, expiresAt: T23 + 3600e3 }));
    const long23 = (id, facts, action) => ({ ...SHAPES23.run.item, id, createdAt: Date.now() - 19e3, expiresAt: Date.now() + 3500e3, action: { ...SHAPES23.run.item.action, askId: id.slice(-4).repeat(8), tool: 'rclone', ...action },
      facts: { ...SHAPES23.run.item.facts, cmd: CMD3, tool: { name: 'rclone', path: '~/workspace/ops/bin/rclone', writable: false }, hosts: { known: true, list: [HOST3], why: null }, reason: null, window: null, ...facts } });
    const LONG23 = {
      warn: { answers: 'once,deny', cut: ['360x800', '390x664'], item: long23('ut-r23longwarn', { tool: { name: 'rclone', path: '~/workspace/ops/bin/rclone', writable: true }, always: { offered: false, why: 'program-writable', directive: null } }, { always: false, window: false }) },
      always: { answers: 'once,always,deny', cut: ['360x800', '390x664'], item: long23('ut-r23longalws', { always: { offered: true, why: null, directive: null } }, { always: true, window: false }) },
      again: { answers: 'once,deny', cut: ['390x844'], only: '390x844', item: long23('ut-r23longagin', { tool: { name: 'rclone', path: '~/workspace/ops/bin/rclone', writable: true }, always: { offered: false, why: 'program-writable', directive: null }, whyAgain: { code: 'folder' } }, { always: false, window: false }) },
    };
    const IN23 = `(() => { const w = ${CHAT(s23)}, d = w && w.element.querySelector('.chat-attn-dock'), row = d && d.querySelector('.cad-rows > .ut-item'); if (!row) return null;
      const dr = d.getBoundingClientRect(), top = dr.top + d.clientTop, bottom = top + d.clientHeight, head = d.querySelector(':scope > .cad-head').getBoundingClientRect(), on = (e) => !!e && e.getClientRects().length > 0, at = (e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top - top), b: Math.round(r.bottom - top), whole: r.top >= head.bottom - 1 && r.bottom <= bottom + 0.5 }; };
      const cmd = row.querySelector('.ut-run-cmd'), clock = d.querySelector(':scope > .cad-clock'), said = row.querySelector('.ut-deadline'), age = row.querySelector('.ut-meta'), all = d.querySelector(':scope > .cad-all'), jump = d.querySelector(':scope > .cad-jump'), says = row.querySelector('.ut-run-gist > .ut-run-cut');
      return { id: row.dataset.id, open: d.classList.contains('cad-open'), held: d.scrollHeight, shown: d.clientHeight, scrolled: d.scrollTop, vw: innerWidth, vh: innerHeight, rowsAt: Math.round(row.getBoundingClientRect().top - top),
        cmd: on(cmd) ? { full: cmd.textContent, lines: Math.round(cmd.getBoundingClientRect().height / parseFloat(getComputedStyle(cmd).lineHeight)), clipW: cmd.scrollWidth - cmd.clientWidth, clipH: cmd.scrollHeight - cmd.clientHeight, ...at(cmd) } : null,
        doors: on(jump) && on(all) ? { jump: at(jump), all: at(all) } : null, cut: on(says) ? says.textContent : null,
        gist: on(row.querySelector('.ut-run-gist')) ? row.querySelector('.ut-run-gist').textContent : null, ans: [...row.querySelectorAll('.ut-run-answer > button')].filter(on).map((b) => ({ k: b.dataset.answer, ...at(b) })),
        clock: on(clock) ? { text: clock.textContent, ...at(clock) } : null, said: on(said) ? { text: said.textContent, ...at(said) } : null, age: on(age) ? { text: age.textContent, ...at(age) } : null, all: on(all) ? { w: Math.round(all.getBoundingClientRect().width), name: all.textContent, drawn: getComputedStyle(all, '::after').content } : null, over: d.scrollWidth - d.clientWidth }; })()`;
    const showLong = async (it) => { await A.evalJs(PUSH23('[]')); await sleep(500); await A.evalJs(PUSH23(J([it, ...waits23]))); await A.waitFor(`(() => { const x = ${S23}; return !!x && x.id === ${J(it.id)}; })()`, 8000); await sleep(900); await A.evalJs(noToasts23); await sleep(200); await openStrip(A); };
    const wholeAll = (x, answers) => !!x && x.scrolled === 0 && x.ans.map((a) => a.k).join() === answers && x.ans.every((a) => a.whole);
    const wholeCmd = (x) => !!x && !!x.cmd && x.cmd.full === CMD3 && x.cmd.lines === 3 && x.cmd.clipW <= 1 && x.cmd.clipH <= 1 && x.cmd.whole;
    const saysOf = (x) => x && `the box holds ${x.held} px and shows ${x.shown}; the item begins at ${x.rowsAt}; the command ${x.cmd && x.cmd.lines} lines; the answers ${J(x.ans.map((a) => `${a.k} ${a.t}–${a.b}`))}`;
    // this row's rules taken off and given back in the page's own sheet: the opened box's rules on these parts, nothing else's
    const PARTS23 = ['.cad-clock', '.ut-deadline', '.ut-meta', '.ut-dock-fold', '.cad-all'], DOORS23 = ['.ut-run) > :is(.cad-jump, .cad-all)'];
    const under23 = (x) => !!x && !!x.doors && Math.abs(x.doors.jump.t - x.doors.all.t) <= 1 && x.ans.length > 0 && x.doors.jump.t >= Math.max(...x.ans.map((a) => a.b)) - 1;
    const OWN23 = (on, own = PARTS23) => `(() => { const parts = ${J(own)}; let n = 0;
      if (${on}) { for (const [r, sel] of window.__own23 || []) { r.selectorText = sel; n++; } window.__own23 = null; return n; }
      window.__own23 = []; const walk = (rules) => { for (const r of rules) { const s = r.selectorText; if (!s) { if (r.cssRules) walk(r.cssRules); continue; } if (s.includes('[data-vc="regular"]) .chat-attn-dock.cad-open') && parts.some((x) => s.includes(x))) { window.__own23.push([r, s]); r.selectorText = '.vs-rule-taken-off'; n++; } } };
      for (const sh of document.styleSheets) { let rules = null; try { rules = sh.cssRules; } catch { } if (rules) walk(rules); } return n; })()`;
    for (const [vw, vh] of [[390, 844], [360, 800], [390, 664]]) {
      const size = `${vw}x${vh}`, tag = vh === 664 ? size : vw;
      if (size !== '390x844') await toConv(A, s23, [], vw, vh, true);
      for (const [name, S] of Object.entries(LONG23)) {
        if (S.only && S.only !== size) continue;
        await showLong(S.item); const o = await A.evalJs(IN23);
        await A.shot(`phone-${tag}-strip-long-${name}-open.png`);
        check(`㉓ B-60d4 ${name} at ${vw} × ${vh}: a command of three lines stands whole and EVERY answer's whole box is inside the opened box, before any scroll — ${saysOf(o)}`, wholeCmd(o) && wholeAll(o, S.answers) && o.over <= 1, o);
        check(`㉓ B-60d4 ${name} at ${vw} × ${vh}: the two doors stand on one line under the answers (${J(o && o.doors)}); the command is drawn whole, so the strip does not call it cut (${J(o && o.cut)})`, under23(o) && !!o && o.cut === null, o);
        check(`㉓ B-60d4 ${name} at ${vw} × ${vh}: its clock stands in the head's lines («${o && o.clock && o.clock.text}»), above the item (${o && o.rowsAt} px down), and its sentence is not drawn (${o && o.said && o.said.text}); the age is still on the card, after the answers («${o && o.age && o.age.text}»); the door to all says «${o && o.all && o.all.drawn}» and keeps its name «${o && o.all && o.all.name}»`,
          !!o && !!o.clock && gateOf(/\d/.test(o.clock.text)) && o.clock.t >= 0 && o.clock.b <= o.rowsAt + 1 && !o.said && !!o.age && o.age.t >= Math.max(...o.ans.map((a) => a.t)) && !!o.all && o.all.w >= 44 && gateOf(/All/.test(o.all.drawn)) && gateOf(/2 more/.test(o.all.name)), o);
        const off = await A.evalJs(OWN23(false)); await sleep(300); const r = await A.evalJs(IN23);
        await A.shot(`phone-${tag}-strip-long-${name}-red-control.png`);
        const back = await A.evalJs(OWN23(true)); await sleep(300); const b = await A.evalJs(IN23);
        check(`CONTROL (㉓ B-60d4 ${name} at ${vw} × ${vh}): this row's rules taken off (${off}) ⇒ every answer stands at least 40 px lower${S.cut.includes(size) ? ' and one goes under the box\'s edge' : ''} — ${saysOf(r)}; given back (${back}) ⇒ as before`, off === 8 && back === 8 && !!o && !!r && r.ans.map((a) => a.k).join() === S.answers && r.ans.every((a, k) => a.t - o.ans[k].t >= 40) && (!S.cut.includes(size) || !wholeAll(r, S.answers)) && !!r.said && wholeAll(b, S.answers), { off, back, r, b });
        const doff = await A.evalJs(OWN23(false, DOORS23)); await sleep(300); const dr = await A.evalJs(IN23);
        await A.shot(`phone-${tag}-strip-long-${name}-doors-above.png`);
        const dback = await A.evalJs(OWN23(true)); await sleep(300); const db = await A.evalJs(IN23);
        check(`CONTROL (㉓ B-60d4 ${name} at ${vw} × ${vh}): the doors' one rule taken off (${doff}) ⇒ they stand above the item and every answer a line lower (${wholeAll(dr, S.answers) ? 'whole in the box there' : 'one of them not whole in the box'}: a figure of this font, no verdict) — ${saysOf(dr)}; given back (${dback}) ⇒ under the answers`, doff === 1 && dback === 1 && !!dr && !!dr.doors && !under23(dr) && dr.doors.all.b <= dr.rowsAt + 1 && dr.ans.map((a) => a.k).join() === S.answers && dr.ans.every((a, k) => a.t - o.ans[k].t >= 40) && under23(db) && wholeAll(db, S.answers), { doff, dback, dr, db });
      }
    }
    // what is not whole says so: a command longer than its three lines ends in «…» there, and the strip says that it is cut (its card holds the whole)
    const LONGCMD23 = `${CMD3} ${Array.from({ length: 8 }, (_, k) => `--exclude part-${k}/**`).join(' ')}`;
    for (const [vw, vh] of [[390, 664], [390, 844], [360, 800]]) {
      if (vh !== 664) await toConv(A, s23, [], vw, vh, true);
      await showLong({ ...LONG23.warn.item, id: 'ut-r23cut' + vh, facts: { ...LONG23.warn.item.facts, cmd: LONGCMD23 } }); const c = await A.evalJs(IN23);
      await A.shot(`phone-${vh === 664 ? '390x664' : vw}-strip-long-cut-open.png`);
      check(`㉓ B-60d4 a command of ${LONGCMD23.length} characters at ${vw} × ${vh}: three lines of it stand there and the strip says that it is cut («${c && c.cut}») — ${saysOf(c)}`, !!c && !!c.cmd && c.cmd.full === LONGCMD23 && c.cmd.lines === 3 && c.cmd.clipH > 8 && gateOf(/The command is cut — its card holds the whole/.test(c.cut || '')) && (vh === 664 || wholeAll(c, 'once,deny')), c);
    }
    const late23 = long23('ut-r23longlate', { always: { offered: false, why: 'program-writable', directive: null } }, { always: false, window: false, late: true });
    await showLong({ ...late23, createdAt: Date.now() - 80e3, expiresAt: Date.now() - 20e3 }); const lt = await A.evalJs(IN23);
    await A.shot('phone-360-strip-late-open.png');
    check(`㉓ B-60d4 a LATE ask keeps its own sentence on the opened item («${lt && lt.said && lt.said.text}») and no short clock beside the head (${J(lt && lt.clock)})`, !!lt && !!lt.said && gateOf(/Allow now/.test(lt.said.text)) && !lt.clock, lt);
    check(`㉓ B-60d4 …and its answers stand whole in the box all the same, the doors under them — ${saysOf(lt)}`, wholeAll(lt, 'once,deny') && under23(lt), lt);
    await toConv(A, s23, [], 390, 664, true);
    await showLong(LONG23.again.item); const ag = await A.evalJs(IN23); await A.shot('phone-390x664-strip-long-again-open.png'); console.log(`  · again at 390 × 664 (a warning and two lines more; a figure, no verdict): ${saysOf(ag)}`);
    // ── row B-60d4: THE NOTICES OF WHAT THE STRIP HOLDS GO WHEN A PERSON OPENS IT. The arrival's cards stand under the top bar for an
    //    ask's whole clock; three of them lay over the opened strip's head. The FOLDED strip's showing takes none; its opening
    //    takes those of every item it holds and no other: another conversation's stays, the badge says what it said, one that
    //    arrives while the strip is open comes; the next opening takes that one too. RED CONTROL: with the bundle below.
    const OTHER23 = { ...SHAPES23.hub.item, id: 'ut-r23other', sessionKey: 'claude:another-conversation', createdAt: Date.now() - 30e3, expiresAt: Date.now() + 3500e3, action: { ...SHAPES23.hub.item.action, askId: 'z'.repeat(32) } };
    const NOTES23 = `(() => { const b = document.getElementById('mobile-nav-todos'), d = ${CHAT(s23)}.element.querySelector('.chat-attn-dock'), h = d.querySelector(':scope > .cad-head').getBoundingClientRect();
      const on = (e) => !!e && e.getClientRects().length > 0, cards = [...document.querySelectorAll('.ut-announce > .uta-card')], shown = cards.filter(on), line = document.querySelector('.ut-announce > .uta-more'), all = [...shown, ...(on(line) ? [line] : [])], low = all.length ? Math.round(Math.max(...all.map((e) => e.getBoundingClientRect().bottom))) : 0;
      return { ids: cards.map((c) => c.dataset.id).sort(), shown: shown.map((c) => c.dataset.id), folded: cards.length - shown.length, line: on(line) ? line.textContent : null, low, headAt: Math.round(h.top), over: low > h.top + 1, badge: b ? b.textContent.trim() : null, open: d.classList.contains('cad-open'), id: d.querySelector('.cad-rows > .ut-item')?.dataset.id }; })()`;
    const notes23 = async (vw, vh, shot) => {
      await toConv(A, s23, [], vw, vh, true);
      const it = { ...LONG23.warn.item, id: 'ut-r23note' + vh, createdAt: Date.now() - 19e3, expiresAt: Date.now() + 3500e3 }, own = [it.id, ...waits23.map((w) => w.id)].sort();
      await A.evalJs(PUSH23('[]')); await sleep(500); await A.evalJs(PUSH23(J([it, OTHER23, ...waits23]))); await A.waitFor(`(() => { const x = ${S23}; return !!x && x.id === ${J(it.id)}; })()`, 8000); await sleep(1300); await A.evalJs(noToasts23);
      const folded = await A.evalJs(NOTES23); await A.shot(`phone-${vw}x${vh}-notices-folded${shot}.png`);
      await openStrip(A); const opened = await A.evalJs(NOTES23); await A.shot(`phone-${vw}x${vh}-notices-open${shot}.png`);
      const later = { ...LONG23.always.item, id: 'ut-r23later' + vh, createdAt: Date.now(), expiresAt: Date.now() + 3500e3 };
      await A.evalJs(PUSH23(J([later, it, OTHER23, ...waits23]))); await A.waitFor(`!!document.querySelector('.ut-announce > .uta-card[data-id="${later.id}"]')`, 8000); await sleep(500); await A.evalJs(noToasts23);
      const arrived = await A.evalJs(NOTES23); await A.shot(`phone-${vw}x${vh}-notices-later${shot}.png`);
      const tap = await shutStrip(), shut = await A.evalJs(NOTES23); await openStrip(A); const again = await A.evalJs(NOTES23);
      return { own, it: it.id, later: later.id, folded, opened, arrived, tap, shut, again };
    };
    const OTH = OTHER23.id, idsOf = (x) => (x ? x.ids.join() : null);
    const kept23 = (n) => idsOf(n.folded) === [...n.own, OTH].sort().join() && !n.folded.open;
    const gone23 = (n) => n.opened.open && n.opened.id === n.it && idsOf(n.opened) === OTH && n.opened.badge === n.folded.badge && /4/.test(n.opened.badge || '');
    // row B-5525: while the strip stands open nothing of the stack reaches its head, and what is folded for it is counted on the stack's own line
    const counted = (x) => (x.folded ? gateOf(String(x.line).startsWith(`${x.folded} more waiting`)) : x.line === null);
    const headFree = (x, h) => !!h && !x.over && h.over === null && h.y != null && counted(x);
    const laterOk = (n) => n.arrived.open && n.arrived.id === n.it && idsOf(n.arrived) === [OTH, n.later].sort().join() && headFree(n.arrived, n.tap.head) && n.tap.door === 'its head' && !n.shut.open && idsOf(n.shut) === idsOf(n.arrived) && n.again.open && idsOf(n.again) === OTH;
    const laterSays = (n) => `one that arrives while the strip is open comes (${idsOf(n.arrived)}; drawn: ${n.arrived.shown.join()}${n.arrived.line ? ` and «${n.arrived.line}»` : ''}, down to ${n.arrived.low} px); a tap on ${n.tap.door || 'NOTHING: neither its head nor its question has a free point'} (at ${n.tap.y}; the head ${n.tap.head && n.tap.head.top}–${n.tap.head && n.tap.head.bottom}, ${n.tap.head && n.tap.head.free} of ${n.tap.head && n.tap.head.of} points its own, over its middle ${n.tap.head && n.tap.head.over ? `«${n.tap.head.over}»` : 'nothing'}) shuts the strip (open: ${n.shut.open}) and it stays (${idsOf(n.shut)}); the next opening (open: ${n.again.open}) takes it (${idsOf(n.again)})`;
    for (const [vw, vh] of [[390, 664], [390, 844], [360, 800]]) {
      const n = await notes23(vw, vh, '');
      check(`㉓ B-60d4 the notices at ${vw} × ${vh}: the FOLDED strip's showing takes none (${idsOf(n.folded)}); OPENED by a person it takes those of all ${n.own.length} items it holds, another conversation's stays (${idsOf(n.opened)}, down to ${n.opened.low} px, the strip's head at ${n.opened.headAt}), the badge as it was («${n.folded.badge}» → «${n.opened.badge}»)`, kept23(n) && gone23(n) && !n.opened.over, n);
      check(`㉓ B-60d4 …${laterSays(n)}`, laterOk(n), n);
    }
    // ── row B-5525: FOUR NOTICES COME WHILE THE STRIP STANDS OPEN (three cards and a line reached 377 px down over a head at 227 on a phone
    //    664 px high: neither the head nor the question had a free point, the strip could not be shut). The cards that would reach it fold
    //    into the stack's line, the newest stay; the strip shuts by its head, and they come back with the room. The third (or the
    //    line they push down) comes back under the very finger: a tap on it answers nothing for ARM_MS, at 760 ms the card opens. RED
    //    CONTROLS: the bundle below (nothing folds); the stamp taken back ⇒ the early tap opens the card, the line's empties the stack.
    const HEAD23 = `${STRIP23}.querySelector(':scope > .cad-head')`, CARD23 = (id) => `document.querySelector('.ut-announce > .uta-card[data-id="${id}"]')`, AGE23 = (id) => `(() => { const c = ${CARD23(id)}; return c && c._backAt != null ? Math.round(performance.now() - c._backAt) : null; })()`;
    const tap23 = async (p) => { await A.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }); await sleep(30); await A.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }; // (a finger, 30 ms down: both arms' taps)
    const come23 = async (vw, vh, shot, { red = null } = {}) => {
      await toConv(A, s23, [], vw, vh, true);
      const now = Date.now(), it = { ...LONG23.warn.item, id: 'ut-r23held' + vh, createdAt: now - 19e3, expiresAt: now + 3500e3 }, more = (k) => ({ ...LONG23.always.item, id: `ut-r23come${k}`, createdAt: now + k, expiresAt: now + 3500e3 }), third = { ...OTHER23, id: 'ut-r23third', sessionKey: 'claude:a-third-conversation', createdAt: now + 9 };
      await A.evalJs(PUSH23('[]')); await sleep(500); await A.evalJs(PUSH23(J([it, ...waits23]))); await A.waitFor(`(() => { const x = ${S23}; return !!x && x.id === ${J(it.id)}; })()`, 8000); await sleep(900); await A.evalJs(noToasts23); await openStrip(A);
      await A.evalJs(PUSH23(J([third, more(2), more(1), OTHER23, it, ...waits23]))); await A.waitFor(`!!${CARD23(third.id)}`, 8000); await sleep(500); await A.evalJs(noToasts23);
      const up = await A.evalJs(NOTES23), head = await A.evalJs(SPOT(HEAD23)); await A.shot(`phone-${vw}x${vh}-notices-four${shot}.png`);
      const r = { all: [third.id, more(2).id, more(1).id, OTHER23.id], up, head }; if (!head || head.x == null) return r;
      await tap23(head); await A.waitFor(`!${STRIP23}.classList.contains('cad-open') && ${CARD23(more(1).id)}?._backAt != null`, 600).catch(() => {});
      r.back = await A.evalJs(NOTES23); if (red) await A.evalJs(`(() => { for (const c of document.querySelectorAll('.ut-announce > *')) c._backAt = null; return 1; })()`);
      const p = await A.evalJs(SPOT(`${CARD23(more(1).id)}.querySelector('.uta-go')`)); r.ageEarly = await A.evalJs(AGE23(more(1).id)); r.card = p && { top: p.top, bottom: p.bottom, over: p.over }; if (!p || p.x == null) return r;
      const LINE = `document.querySelector('.ut-announce > .uta-more')`, l = await A.evalJs(SPOT(LINE)); r.line = l && { top: l.top, bottom: l.bottom, over: l.over }; if (!l || l.x == null) return r;
      if (red !== 'line') await tap23(p); if (red !== 'card') { r.ageLine = await A.evalJs(`Math.round(performance.now() - (${LINE}._backAt ?? performance.now()))`); await tap23(l); }
      await sleep(120); r.early = await A.evalJs(NOTES23); await A.shot(`phone-${vw}x${vh}-notices-back${shot}.png`); if (red) return r;
      await A.evalJs(noToasts23); await sleep(Math.max(0, 760 - (await A.evalJs(AGE23(more(1).id)) ?? 0))); r.ageLate = await A.evalJs(AGE23(more(1).id)); await tap23(p); await sleep(300); r.late = await A.evalJs(NOTES23);
      return r;
    };
    const COME = 'ut-r23come1', upOk = (r) => r.up.open && idsOf(r.up) === [...r.all].sort().join() && headFree(r.up, r.head) && r.up.shown.join() === r.all.slice(0, r.up.shown.length).join() && r.up.shown.length >= 1;
    const upSays = (r) => `drawn ${r.up.shown.join()}${r.up.line ? ` and «${r.up.line}»` : ''}, down to ${r.up.low} px; the strip's head ${r.head && r.head.top}–${r.head && r.head.bottom}, ${r.head && r.head.free} of ${r.head && r.head.of} points its own, over its middle ${r.head && r.head.over ? `«${r.head.over}»` : 'nothing'}`;
    for (const [vw, vh] of [[390, 664], [390, 844], [360, 800]]) {
      const r = await come23(vw, vh, '');
      check(`㉓ B-5525 four notices come at ${vw} × ${vh} while the strip stands open: none reaches its head, the newest stay and the rest are counted — ${upSays(r)}`, upOk(r), r);
      check(`㉓ B-5525 …a tap on the head shuts the strip (open: ${r.back && r.back.open}) and they come back with the room (${r.back && r.back.shown.join()} and «${r.back && r.back.line}»)`, !!r.back && !r.back.open && r.back.shown.join() === r.all.slice(0, 3).join() && counted(r.back) && idsOf(r.back) === idsOf(r.up), r);
      if (r.up.shown.includes(COME)) continue; // (it had the room beside the open strip: it never went)
      check(`㉓ B-5525 …the card that came back (${J(r.card)}) answers no tap ${r.ageEarly} ms after it came, nor does the line under them (${J(r.line)}) at ${r.ageLine} ms (${r.early && r.early.shown.join()}); at ${r.ageLate} ms the same tap opens it (${r.late && idsOf(r.late)})`, r.ageEarly != null && r.ageEarly < 650 && r.ageLine > 0 && r.ageLine < 650 && !!r.early && idsOf(r.early) === idsOf(r.up) && r.ageLate >= 700 && !!r.late && !r.late.ids.includes(COME), r);
    }
    const nb = await come23(390, 664, '-red-control-arm', { red: 'card' }), nl = await come23(390, 844, '-red-control-line', { red: 'line' });
    check(`CONTROL (㉓ B-5525): the stamp of a card that came back taken away ⇒ the early tap opens it (${nb.early && idsOf(nb.early)}); the line's (${J(nl.line)}, where the strip's head was tapped at ${nl.head && nl.head.y}) ⇒ the early tap empties the stack for the For-you page (${nl.early && idsOf(nl.early)}) — «answers no tap» goes red`, !!nb.early && !nb.early.ids.includes(COME) && nb.early.ids.length > 0 && !!nl.early && nl.back.ids.length === 4 && !nl.early.ids.length, { nb, nl });
    await toConv(A, s23, [], 390, 844, true);
    // ── round 2 (the acceptance of 6aed457b7). P1: «View» put a chip / ✕ under the finger and a second tap 150 ms later
    //    answered (only the Allows were armed) — EVERY button of the opened item answers nothing for ARM_MS (700 ms) after the
    //    open; at 820 ms the same tap answers. Three shapes. RED CONTROL: the open's stamp taken back (round 1's arm — the
    //    Allows only) ⇒ the leg red by name.
    const SPY23 = `(() => { window.__p23 = []; if (!window.__spy23) { window.__spy23 = 1; const f = window.fetch; window.fetch = function (u, o) { const m = String((o && o.method) || 'GET').toUpperCase(); if (m !== 'GET') window.__p23.push(m + ' ' + String(u).replace(location.origin, '') + ' ' + String((o && o.body) || '').slice(0, 60)); return f.apply(this, arguments); }; } return 1; })()`;
    const UNDER23 = (p) => `(() => { const e = document.elementFromPoint(${p.x}, ${p.y}), b = e && e.closest('button'); return b ? b.className.split(' ').slice(0, 3).join('.') + ' «' + (b.textContent || '').trim().slice(0, 30) + '»' : (e ? String(e.className) : null); })()`;
    const plain23 = { id: 'ut-r23plain1', sessionKey: KEY23, status: 'open', kind: 'action', by: 'agent', urgency: 'normal', createdAt: T23 - 60e3, text: 'Did the nightly backup finish on mac1?', detail: '' };
    const twice23 = async (it, { red = false } = {}) => {
      await show(it); await A.evalJs(SPY23);
      const at = await A.evalJs(OPENSTRIP), t0 = Date.now();
      await tap23(at); if (red) await A.evalJs(`(() => { ${CHAT(s23)}.element.querySelector('.chat-attn-dock')._openedAt = null; return 1; })()`);
      await sleep(Math.max(0, 150 - (Date.now() - t0))); const under = await A.evalJs(UNDER23(at)), t1 = Date.now() - t0; await tap23(at);
      await sleep(Math.max(0, 450 - (Date.now() - t0))); const t2 = Date.now() - t0; await tap23(at);
      await sleep(120); const early = await A.evalJs('[...window.__p23]'), st = await A.evalJs(S23);
      await sleep(Math.max(0, 820 - (Date.now() - t0))); const t3 = Date.now() - t0; await tap23(at); await sleep(500);
      const late = await A.evalJs('[...window.__p23]');
      return { under, at: [t1, t2, t3], early, still: st && { id: st.id, open: st.open }, late };
    };
    for (const [name, it] of [['hub', SHAPES23.hub.item], ['q3', SHAPES23.q3.item], ['plain', plain23]]) {
      const r = await twice23(it);
      await A.shot(`phone-390-strip-${name}-second-tap.png`);
      check(`㉓ r2 ${name}: «View», then a tap on the SAME point at ${r.at[0]} and ${r.at[1]} ms (${r.under} under it) answers NOTHING — no POST (${J(r.early)}), the item still open (${J(r.still)}); at ${r.at[2]} ms the same tap answers (${J(r.late)})`,
        r.early.length === 0 && !!r.still && r.still.id === it.id && gateOf(r.still.open) && r.late.length >= 1 && r.at[1] < 700, r);
      await A.evalJs(noToasts23);
    }
    const rr = await twice23(SHAPES23.q3.item, { red: true });
    check(`CONTROL (㉓ r2): the open's stamp taken back (round 1's arm, the Allows only) ⇒ the ${rr.at[0]} ms tap on ${rr.under} POSTs (${J(rr.early)}) — «answers NOTHING» goes red`, rr.early.length >= 1, rr);
    await A.evalJs(noToasts23);
    // row B-60d4: THE TWO DOORS OF A RUN CARD STAND WHERE «View» WAS — armed as every button of the opened item: a second tap on «View»'s
    //    point (the landing's door is under it), and a tap on «All», answer nothing for ARM_MS; at 820 ms each does its own.
    //    RED CONTROL: with the bundle below (the arm without the doors)
    const DOORSPY23 = `(() => { const v = ${VIEW}, n = v._needsCards; window.__d23 = []; n.land = async (id) => { window.__d23.push('land ' + id); }; app.openInbox = (o) => { window.__d23.push('all ' + (o && o.sessionKey)); }; return 1; })()`;
    const DOOR23 = (sel) => `(() => { const b = ${CHAT(s23)}.element.querySelector('.chat-attn-dock > ${sel}'); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;
    const doorTwice = async (sel) => {
      await show(LONG23.always.item); await A.evalJs(DOORSPY23);
      const at = await A.evalJs(OPENSTRIP), t0 = Date.now(); await tap23(at);
      await sleep(Math.max(0, 150 - (Date.now() - t0))); const p = sel === '.cad-jump' ? at : await A.evalJs(DOOR23(sel)), under = await A.evalJs(UNDER23(p)), t1 = Date.now() - t0; await tap23(p);
      await sleep(Math.max(0, 450 - (Date.now() - t0))); const t2 = Date.now() - t0; await tap23(p); await sleep(120);
      const early = await A.evalJs('[...window.__d23]'), st = await A.evalJs(S23);
      await sleep(Math.max(0, 820 - (Date.now() - t0))); const t3 = Date.now() - t0; await tap23(p); await sleep(300);
      const late = await A.evalJs('[...window.__d23]'); await A.evalJs(noToasts23);
      return { under, at: [t1, t2, t3], early, open: !!st && st.open, late };
    };
    const doorOk = (r, cls, does) => r.at[1] < 700 && gateOf(String(r.under).includes(cls)) && r.early.length === 0 && r.open && r.late.length === 1 && gateOf(r.late[0].startsWith(does));
    for (const [sel, does] of [['.cad-jump', 'land ut-r23longalws'], ['.cad-all', 'all ']]) {
      const r = await doorTwice(sel);
      check(`㉓ B-60d4 the doors under the answers are armed: «View», then a tap at ${r.at[0]} and ${r.at[1]} ms on ${sel === '.cad-jump' ? 'the SAME point' : '«All»'} (${r.under} under it) does NOTHING (${J(r.early)}), the item still open (${r.open}); at ${r.at[2]} ms it does its own (${J(r.late)})`, doorOk(r, sel.slice(1), does), r);
    }
    // P2 (the deadline law: a card with a deadline shows its time left everywhere it renders — the folded row hid «…40 sec
    //    left»): the FOLDED row shows the item's clock after its words, counted by the page's ticker; past the end, the state
    //    the card says (its accent); an item with none shows none. RED CONTROL: the clock's rules cut ⇒ red by name.
    const CLK23 = `(() => { const d = ${CHAT(s23)}.element.querySelector('.chat-attn-dock'), c = d && d.querySelector(':scope > .cad-clock'), l = d && d.querySelector('.cad-rows .ut-deadline'), vis = !!c && c.getClientRects().length > 0, r = vis ? c.getBoundingClientRect() : null, dr = d.getBoundingClientRect(), q = d.querySelector('.cad-rows .ut-text');
      return { vis, text: c ? c.textContent : null, state: c ? c.dataset.state || null : null, warn: !!c && c.classList.contains('ut-deadline-warn'), line: l ? { state: l.dataset.state, warn: l.classList.contains('ut-deadline-warn') } : null, inRow: !!r && r.top >= dr.top - 1 && r.bottom <= dr.bottom + 1 && r.right <= innerWidth, after: !!r && !!q && r.left >= q.getBoundingClientRect().right - 1, qw: q ? Math.round(q.getBoundingClientRect().width) : 0, h: Math.round(dr.height), open: d.classList.contains('cad-open'), tab: vis ? getComputedStyle(c).fontVariantNumeric : null }; })()`;
    const live23 = { ...SHAPES23.hub.item, id: 'ut-r23clk01', createdAt: Date.now() - 19e3, expiresAt: Date.now() + 41e3 };
    await show(live23); const k1 = await A.evalJs(CLK23); await sleep(2100); const k2 = await A.evalJs(CLK23);
    await A.shot('phone-390-strip-clock.png');
    check(`㉓ r2 a FOLDED row with a deadline shows its clock after its words — «${k1 && k1.text}» → «${k2 && k2.text}» 2 s later (${k2 && k2.tab}), inside its one row (${k2 && k2.h} px), the words keeping ${k2 && k2.qw} px`,
      !!k1 && !!k2 && gateOf(k1.vis) && gateOf(k2.vis) && !k1.open && k1.state === 'live' && gateOf(/\d/.test(k1.text || '')) && k1.text !== k2.text && gateOf(k2.inRow) && gateOf(k2.after) && k2.h <= 56 && gateOf(/tabular-nums/.test(k2.tab || '')) && k2.qw >= 60, { k1, k2 });
    const due23 = { ...SHAPES23.hub.item, id: 'ut-r23clk02', createdAt: Date.now() - 70e3, expiresAt: Date.now() - 10e3 };
    await show(due23); const k3 = await A.evalJs(CLK23);
    check(`㉓ r2 …past its end the folded clock says the card's state («${k3 && k3.text}», ${k3 && k3.state}, its accent ${k3 && k3.warn}) as the item's own line does (${J(k3 && k3.line)})`, !!k3 && gateOf(k3.vis) && k3.state === 'due' && gateOf(k3.warn) && !!k3.line && k3.line.state === 'due' && gateOf(k3.line.warn) && verdictOf(k3.inRow), k3);
    await show(SHAPES23.q3.item); const k0 = await A.evalJs(CLK23);
    check(`㉓ r2 …an item with no deadline shows no clock on its row (${k0 && k0.vis})`, !!k0 && !k0.vis && !k0.line, k0);
    // ── r3 (Q2 — the folded row's clock was a dead zone beside «View»: it is no row's child) and (Q3 — the last item gone, the
    //    hidden clock kept its stamps: the page's ticker counted it for up to 60 min): a CDP tap on the clock's rect ⇒ the item
    //    open; nothing waits ⇒ no [data-deadline-at] in the page and the ticker stopped (a line put in after it stays blank).
    //    RED CONTROL (below, a load of its own after the CSS cuts): this source with the r2 lines put back.
    let n23 = 0;
    const CLKAT23 = `(() => { const c = ${CHAT(s23)}.element.querySelector('.chat-attn-dock > .cad-clock'); if (!c || !c.getClientRects().length) return null; const r = c.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2); return { x, y, w: Math.round(r.width), hit: document.elementFromPoint(x, y) === c }; })()`;
    const TICK23 = `(async () => { const p = document.createElement('i'); p.dataset.deadlineAt = String(Date.now() + 30e3); p.dataset.deadlineFrom = String(Date.now() - 10e3); document.body.appendChild(p); await new Promise((r) => setTimeout(r, 1500)); const s = p.textContent; p.remove(); return s; })()`;
    const r3leg = async () => {
      const it = { ...SHAPES23.hub.item, id: 'ut-r23r3c' + (++n23), createdAt: Date.now() - 19e3, expiresAt: Date.now() + 41e3 };
      await show(it); const at = await A.evalJs(CLKAT23); if (at) { await tap23(at); await sleep(500); }
      const opened = await A.evalJs(`${CHAT(s23)}.element.querySelector('.chat-attn-dock').classList.contains('cad-open')`);
      await A.evalJs(PUSH23('[]')); await sleep(1600); // (nothing waits: the ticker's next second finds no line counting)
      return { at, opened, left: await A.evalJs(`document.querySelectorAll('[data-deadline-at]').length`), ticked: await A.evalJs(TICK23) };
    };
    const q23 = await r3leg();
    check(`㉓ r3 a tap on the FOLDED row's clock (${J(q23.at)}) opens the item (${q23.opened}) — no dead zone beside «View»`, !!q23.at && gateOf(q23.at.hit) && q23.opened === true, q23);
    check(`㉓ r3 nothing waits ⇒ no deadline stamp left in the page (${q23.left}) and its ticker stopped — a line put in after it reads «${q23.ticked}»`, q23.left === 0 && q23.ticked === '', q23);
    await show(SHAPES23.q3.item); // (the fill legs below read a FOLDED row: the r3 leg left nothing waiting)
    // P3: the folded head's count wears the attention fill while an item is unseen (window-announce) — as the desktop's
    //    count does; none without. RED CONTROL: the fill rule cut ⇒ red by name.
    const FILL23 = `(() => { const w = ${CHAT(s23)}, n = w.element.querySelector('.chat-attn-dock > .cad-head > .cad-num'), y = document.createElement('i'); y.style.cssText = 'position:absolute;width:1px;height:1px;background:var(--yellow)'; w.element.appendChild(y); const want = getComputedStyle(y).backgroundColor; y.remove(); return { vis: !!n && n.getClientRects().length > 0, bg: n ? getComputedStyle(n).backgroundColor : null, want }; })()`;
    const ANN23 = (on) => `(() => { ${CHAT(s23)}.element.classList.toggle('window-announce', ${on}); return 1; })()`;
    await A.evalJs(ANN23(true)); await sleep(150); const f1 = await A.evalJs(FILL23); await A.shot('phone-390-strip-announce.png');
    await A.evalJs(ANN23(false)); await sleep(150); const f0 = await A.evalJs(FILL23);
    check(`㉓ r2 the FOLDED head's count wears the attention fill while an item is unseen (window-announce: ${f1 && f1.bg} = the fill ${f1 && f1.want}), none without (${f0 && f0.bg})`, !!f1 && gateOf(f1.vis) && f1.bg === f1.want && !!f0 && f0.bg === 'rgba(0, 0, 0, 0)', { f1, f0 });
    const CUT23 = (a, b) => `(() => { let n = 0; const walk = (sheet) => { for (let i = sheet.cssRules.length - 1; i >= 0; i--) { const r = sheet.cssRules[i]; if (r.cssRules && !r.selectorText) { walk(r); continue; } const s = r.selectorText || ''; if (s.includes(${J(a)}) && s.includes(${J(b)})) { sheet.deleteRule(i); n++; } } }; for (const s of document.styleSheets) { try { walk(s); } catch { } } return n; })()`;
    const cutF = await A.evalJs(CUT23('window-announce', 'cad-num'));
    await A.evalJs(ANN23(true)); await sleep(150); const fr = await A.evalJs(FILL23); await A.evalJs(ANN23(false));
    check(`CONTROL (㉓ r2): the fill rule cut out (${cutF}) ⇒ the folded count is bare under window-announce (${fr && fr.bg}) — «wears the attention fill» goes red`, cutF >= 1 && !!fr && gateOf(fr.vis) && fr.bg !== fr.want, { cutF, fr });
    const cutC = await A.evalJs(CUT23('[data-vc="regular"]', 'cad-clock'));
    const live23b = { ...live23, id: 'ut-r23clk03', createdAt: Date.now() - 19e3, expiresAt: Date.now() + 41e3 };
    await show(live23b); const kr = await A.evalJs(CLK23);
    check(`CONTROL (㉓ r2): the folded clock's rules cut out (${cutC}) ⇒ no clock on the row (${kr && kr.vis}; «${kr && kr.text}» in the DOM) — «shows its clock» goes red`, cutC >= 3 && !!kr && !kr.vis && verdictOf(/\d/.test(kr.text || '')), kr);
    if (!DOCK_BUNDLE) check('CONTROL (㉓ r3): the r2 lines\' bundle builds from this source (its anchors are this lane\'s lines)', false, DOCK_ERR);
    else {
      mutant = { bundle: DOCK_BUNDLE };
      try {
        await toConv(A, s23, [], 390, 844, true); const q23r = await r3leg();
        check(`CONTROL (㉓ r3): the r2 lines put back ⇒ the clock's tap opens nothing (${q23r.opened}), ${q23r.left} stamp left, a line put in after it reads «${q23r.ticked}» — both r3 legs red`, !!q23r.at && gateOf(q23r.at.hit) && q23r.opened === false && q23r.left >= 1 && q23r.ticked !== '', q23r);
        const dm = await doorTwice('.cad-jump');
        check(`CONTROL (㉓ B-60d4): the arm without the two doors ⇒ the ${dm.at[0]} ms tap on ${dm.under} lands (${J(dm.early)}) — «does NOTHING» goes red`, dm.early.length >= 1 && gateOf(String(dm.under).includes('cad-jump')), dm);
        await showLong({ ...LONG23.warn.item, id: 'ut-r23cutred', facts: { ...LONG23.warn.item.facts, cmd: LONGCMD23 } }); const cm = await A.evalJs(IN23);
        check(`CONTROL (㉓ B-60d4): a run's command that no strip calls cut ⇒ three lines, «…» and no word (${J(cm && cm.cut)}) — «says that it is cut» goes red`, !!cm && !!cm.cmd && cm.cmd.clipH > 8 && cm.cut === null, cm);
        const nf = await come23(390, 664, '-red-control');
        check(`CONTROL (㉓ B-5525): a stack that makes no room for an open strip, at 390 × 664 ⇒ ${upSays(nf)} — «none reaches its head» goes red`, nf.up.open && nf.up.shown.length === 3 && nf.up.over && !!nf.head && nf.head.over !== null && !upOk(nf), nf);
        for (const [vw, vh] of [[390, 664], [390, 844], [360, 800]]) {
          const nm = await notes23(vw, vh, '-red-control');
          check(`CONTROL (㉓ B-60d4): an open that lets no notice go, at ${vw} × ${vh} ⇒ all ${nm.own.length + 1} still there (${idsOf(nm.opened)}), down to ${nm.opened.low} px over the strip's head at ${nm.opened.headAt} (what a finger shuts that strip by with one more come, a figure: ${nm.tap.door || 'nothing, its head and its question lie under them'}; ${nm.tap.head && nm.tap.head.free} of ${nm.tap.head && nm.tap.head.of} points of the head free) — «takes those of all» goes red`, kept23(nm) && nm.opened.open && idsOf(nm.opened) === idsOf(nm.folded) && !gone23(nm), nm);
        }
      } finally { mutant = null; }
    }
    // THE DESKTOP NEVER FOLDS (the .373 strip the owner accepted): the answers on the strip, no «View», the head no door
    await toConv(A, s23, [], 1280, 800, false); await show(SHAPES23.hub.item);
    const dk = await A.evalJs(S23);
    check(`㉓ the DESKTOP's strip never folds: its answers on it (${dk && dk.answers}), no «View» (${dk && dk.look}), the head no door (${dk && dk.expanded})`, !!dk && !dk.open && dk.answers === 3 && !dk.look && dk.expanded === null && dk.dock.h > 56, dk);
    // row B-60d4: …and its command is one line: whole ⇒ no word of a cut, longer than its line ⇒ the word, and again when the window's width changes
    const wide23 = async (it) => { await show(it); return A.evalJs(IN23); };
    const dw = await wide23(LONG23.always.item), dc = await wide23({ ...LONG23.always.item, id: 'ut-r23deskcut', facts: { ...LONG23.always.item.facts, cmd: `${LONGCMD23} ${LONGCMD23}` } }); await A.shot('desktop-1280-strip-run-cut.png');
    // (a maximized window keeps its size: it is taken out of that first)
    const size23 = async (w) => { await A.evalJs(`(() => { const w = ${CHAT(s23)}; if (w.isMaximized) app.wm.toggleMaximize(w.id); app.wm.focusWindow?.(w.id); app.wm.resizeWindowTo(w.id, { w: ${w}, h: 720 }); return 1; })()`); await sleep(900); return A.evalJs(IN23); };
    const saysCut = (x) => !!x && !!x.cmd && x.cmd.clipW > 1 && gateOf(/The command is cut/.test(x.cut || '')), saysNone = (x) => !!x && !!x.cmd && x.cmd.clipW <= 1 && x.cut === null;
    check(`㉓ B-60d4 the desktop's strip says that a command longer than its line is cut («${dc && dc.cut}», ${dc && dc.cmd && dc.cmd.clipW} px past it), and nothing of a cut for one it draws whole (${J(dw && dw.cut)})`, saysNone(dw) && saysCut(dc) && dc.id !== dw.id, { dw, dc });
    await show(LONG23.always.item); const w0 = await size23(1180), w1 = await size23(420); await A.shot('desktop-window-420-strip-run-cut.png'); const w2 = await size23(1180);
    check(`㉓ B-60d4 …and the word follows the window's width: whole at 1180 px (${J(w0 && w0.cut)}), made 420 px wide the same command is ${w1 && w1.cmd && w1.cmd.clipW} px past its line and the word comes («${w1 && w1.cut}»), made wide again it goes (${J(w2 && w2.cut)})`, saysNone(w0) && saysCut(w1) && saysNone(w2) && w1.id === w0.id && w2.id === w0.id, { w0, w1, w2 });
    const off = await A.evalJs(`(() => { const o = app.sessions.get(${CHAT(s23)}.id)?._needsCards?._cutRO; if (!o) return false; o.disconnect(); return true; })()`), w3 = await size23(420);
    check(`CONTROL (㉓ B-60d4): the strip's size watched by nothing (${off}) ⇒ at 420 px the command is ${w3 && w3.cmd && w3.cmd.clipW} px past its line and no word comes (${J(w3 && w3.cut)}) — «the word follows» goes red`, off === true && !!w3 && !!w3.cmd && w3.cmd.clipW > 1 && w3.cut === null, w3);
    // RED CONTROL: the phone block's rules cut out of the page's sheet (this lane's style.css block) ⇒ the folded-height leg is red
    await A.front(); await toConv(A, s23, [], 390, 844, true); await show(SHAPES23.hub.item);
    const cut = await A.evalJs(`(() => { let n = 0; const walk = (sheet) => { for (let i = sheet.cssRules.length - 1; i >= 0; i--) { const r = sheet.cssRules[i]; if (r.cssRules && !r.selectorText) { walk(r); continue; } if ((r.selectorText || '').includes('[data-vc="regular"]) .chat-attn-dock')) { sheet.deleteRule(i); n++; } } }; for (const s of document.styleSheets) { try { walk(s); } catch { } } return n; })()`);
    await sleep(500);
    const red = await A.evalJs(S23);
    await A.shot('phone-390-strip-red-control.png');
    check(`CONTROL (㉓): the phone block's ${cut} rules cut out of the page ⇒ the strip draws the whole card (${red && red.dock.h} px, ${red && red.answers} answers on it) — «${'FOLDED on the phone'}» goes red`, cut >= 10 && !foldedOk(red, SHAPES23.hub.words) && !!red && red.dock.h > 150, { cut, red });
    await A.evalJs(PUSH23('[]')); await sleep(400);
  } catch (e) { fail++; console.log('  ✗ ㉓ threw: ' + (e?.message || e)); }
  lap('㉓ done');

  check('the shots are written (phone 390: three shapes folded and open, the clock, the announce, the red control)', verdictOf(['phone-390-strip-hub.png', 'phone-390-strip-hub-open.png', 'phone-390-strip-q3.png', 'phone-390-strip-run.png', 'phone-390-strip-clock.png', 'phone-390-strip-announce.png', 'phone-390-strip-red-control.png', 'phone-390-strip-long-warn-open.png', 'phone-390-strip-long-always-open.png', 'phone-360-strip-long-warn-open.png', 'phone-360-strip-long-always-open.png', 'phone-390x664-strip-long-warn-open.png', 'phone-390x664-strip-long-warn-doors-above.png', 'phone-390x664-notices-open.png', 'phone-390x844-notices-open.png', 'phone-360x800-notices-open.png', 'phone-360x800-notices-open-red-control.png'].every((f) => fs.existsSync(path.join(SHOTS, f)))));
  check('no page error', pageErrors.length === 0, pageErrors.slice(0, 5));
} catch (e) { fail++; console.log('  ✗ threw: ' + (e?.stack || e)); }

console.log(`\nshots: ${SHOTS}`);
console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''})` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
