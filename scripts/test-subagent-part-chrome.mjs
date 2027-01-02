#!/usr/bin/env node
// B-12e0 (主开发 r8284 (2) / r8292): THE SUB-AGENT VIEWER SAYS «IN PART» ABOVE THE FIRST RECORD, in a real page. A THROWAWAY hub in a git
// worktree + headless chrome over raw CDP; a fake HOME holds a claude conversation and, beside it, one finished agent's transcript of
// 48 MiB — past the hub's 32 MiB bound on one viewer's read and the one page (4 MiB) the read may take past it. The conversation's history view opens the agent's viewer (the cold road,
// `sub-agent-<id>`), and the hub answers its NEWEST part with `loadPart`:
//   ① en: the view's HEAD LINE «Only the newest part of this agent's log is shown (… MB of 48 MB) — the rest is too large to show here.»
//      stands ABOVE the first record shown, outside the record list; the cards of the newest records below it
//   ② zh: the same view after the page's language is set to zh — the head line in the page's zh words
//   SHOTS (desktop 1280): the viewer's window in en and zh (--shots <dir> or VS_UI_SHOTS_DIR)
// Run: node scripts/test-subagent-part-chrome.mjs   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-subagent-part-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const [PORT, CDP_PORT] = await freePorts(2);
// the hub through hub-boot.mjs (§57c) in a minted root holding the tree, the fake home, the browser's home and profile (rule nine: the root's
// end ends what started under it)
const root = mintRoot('subpart-chrome'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
for (const d of [fakeHome, chromeHome, profile]) fs.mkdirSync(d, { recursive: true });
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-subagent-part-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { passed++; console.log('  ✓ ' + n); } else { failed++; console.log('  ✗ ' + n + (e === undefined ? '' : ' — ' + JSON.stringify(e).slice(0, 400))); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// the conversation (a few records) and its finished agent's transcript of 48 MiB, written a block at a time
const SID = '5b5b5b5b-1111-4222-8333-912e00000001', AID = 'b12e0000000000c1', MiB = 1048576;
const cwd = path.join(root, 'proj'); fs.mkdirSync(cwd, { recursive: true });
const ts = (i) => new Date(1700000000000 + i * 1000).toISOString();
const projDir = path.join(fakeHome, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
fs.mkdirSync(path.join(projDir, SID, 'subagents'), { recursive: true });
fs.writeFileSync(path.join(projDir, `${SID}.jsonl`), [
  { type: 'user', uuid: 'u-1', timestamp: ts(1), sessionId: SID, cwd, message: { role: 'user', content: [{ type: 'text', text: 'PART-MARKER read the whole project' }] } },
  { type: 'assistant', uuid: 'a-2', timestamp: ts(2), sessionId: SID, cwd, message: { role: 'assistant', id: 'msg-2', model: 'claude-fable-5', content: [{ type: 'text', text: 'PART-MARKER a helper reads it' }], usage: { input_tokens: 10, output_tokens: 5 } } },
].map((r) => JSON.stringify(r)).join('\n') + '\n');
const AFP = path.join(projDir, SID, 'subagents', `agent-${AID}.jsonl`);
{
  const fd = fs.openSync(AFP, 'w');
  try {
    let n = 0, i = 0; const text = 'the helper read one more file of the project and noted what it does. '.repeat(40);
    while (n < 48 * MiB) {
      let block = '';
      for (let k = 0; k < 64; k++, i++) block += JSON.stringify(i % 2 === 0
        ? { type: 'assistant', uuid: `pa-${i}`, timestamp: ts(10 + i), sessionId: SID, message: { role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `step ${i}: ${text}` }] } }
        : { type: 'user', uuid: `pu-${i}`, timestamp: ts(10 + i), sessionId: SID, message: { role: 'user', content: [{ type: 'text', text: `go on (${i})` }] } }) + '\n';
      fs.writeSync(fd, block); n += Buffer.byteLength(block);
    }
  } finally { fs.closeSync(fd); }
}
fs.writeFileSync(AFP.replace(/\.jsonl$/, '.meta.json'), JSON.stringify({ agentType: 'general-purpose', description: 'stand-in helper' }));
const TOTAL_MB = Math.ceil(fs.statSync(AFP).size / MiB);

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_OPEN: '1' } });
// the browser through THE DOOR (§47h: scripts/cdp-page-target.mjs startChrome — the launch and its page target's wait in one)
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${profile}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, polls: 40, everyMs: 250 });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { hub.stop(); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
};
process.on('exit', cleanup);

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, ms = 20000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > ms) return v; await sleep(150); } };
// the history view, then its agent's viewer (the cold road): → the viewer's window id
const openViewer = () => evalJs(`(async () => { const before = new Set(app.wm.windows.keys()); app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(cwd)}, 'part-view', { backend: 'claude', backendSessionId: ${JSON.stringify(SID)} });
  const hv = [...app.wm.windows.keys()].find((k) => !before.has(k)); for (let i = 0; i < 100 && !app.sessions.get(hv); i++) await new Promise((r) => setTimeout(r, 50));
  const cv = app.sessions.get(hv); const mid = new Set(app.wm.windows.keys()); cv._openSubagentViewer({ agentId: ${JSON.stringify(AID)}, description: 'stand-in helper' });
  return [...app.wm.windows.keys()].find((k) => !mid.has(k)) || null; })()`);
const headOf = (win) => `(() => { const w = app.wm.windows.get(${JSON.stringify(win)}); const el = w && w.element; if (!el) return null;
  const head = el.querySelector('.chat-head-note'), list = el.querySelector('.chat-message-list'), first = list && list.querySelector('.chat-msg');
  if (!head || !first) return null; const hb = head.getBoundingClientRect(), lb = list.getBoundingClientRect(), wb = el.getBoundingClientRect();
  // ABOVE the records: the head line's box ends where the record list's box begins (the list is scrolled to its newest end, so its first
  // record lies above the view — the list's own top is what the person sees the records start under)
  return { text: head.textContent, before: !!(head.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING), outside: !list.contains(head), above: hb.height > 0 && hb.bottom <= lb.top + 1, cards: list.querySelectorAll('.chat-msg').length, box: { x: wb.x, y: wb.y, w: wb.width, h: wb.height } }; })()`;
// what the page shows when a leg finds no head line: the viewer's window, its system lines, its cards, the page's answer time, the hub's last lines
const diagOf = async (win) => {
  const t0 = Date.now(); let page = null;
  try { page = await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(win)}); const el = w && w.element; const list = el && el.querySelector('.chat-message-list');
    return { wins: [...app.wm.windows.keys()].length, win: !!el, title: w && w.title, sys: el ? [...el.querySelectorAll('.chat-system')].map((x) => x.textContent.slice(0, 160)).slice(0, 4) : null, cards: list ? list.querySelectorAll('.chat-msg').length : null, head: !!(el && el.querySelector('.chat-head-note')), text: el ? el.innerText.slice(0, 200) : null }; })()`); } catch (e) { page = { threw: String(e && e.message || e).slice(0, 200) }; }
  let hubTail = ''; try { hubTail = String(hub.log ? hub.log() : '').split('\n').filter((l) => /subagent|transcript|whole|attach|refus|error|Error/i.test(l)).slice(-8).join(' | ').slice(0, 1200); } catch { }
  return { answeredMs: Date.now() - t0, page, hubTail };
};
const shot = async (name, box) => { if (!SHOTS || !box) return; const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.max(1, box.w), height: Math.max(1, box.h), scale: 1 } }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };

try {
  check('the hub boots', verdictOf(await hub.ready().then(() => true, () => false)));
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const openPage = async (lang) => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    await until('!!(window.app && app.wm)', 30000); await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
    await cdp('Page.reload'); await until('!!(window.app && app.wm)', 30000); await evalJs('app.ready'); await until(`!document.getElementById('loading-screen')`, 30000);
  };
  console.log(`① en — the agent's transcript is ${TOTAL_MB} MB (the hub's bound 32 MiB): the head line above the first record`);
  await openPage('en');
  const w1 = await openViewer();
  console.log(`  · the viewer's window: ${w1}`);
  const h1 = await until(`(() => { const h = ${headOf(w1)}; return h && h.cards > 1 ? h : null; })()`, 120000);
  if (!h1) console.log(`  · what the page showed (en): ${JSON.stringify(await diagOf(w1))}`);
  check(`the viewer's HEAD LINE says the newest part only: «${h1 && h1.text}»`, !!h1 && gateOf(/^Only the newest part of this agent’s log is shown \(\d+ MB of \d+ MB\) — the rest is too large to show here\.$/.test(h1.text)) && h1.text.includes(`of ${TOTAL_MB} MB`), h1);
  check('…ABOVE the first record shown, outside the record list (before it), the newest records drawn below it', !!h1 && h1.before && h1.outside && h1.above && h1.cards > 1, h1);
  await shot('desktop-1280-en-part.png', h1 && h1.box);
  console.log('② zh — the same view in the page\'s zh words');
  await openPage('zh');
  const w2 = await openViewer();
  const h2 = await until(`(() => { const h = ${headOf(w2)}; return h && h.cards > 1 ? h : null; })()`, 120000);
  if (!h2) console.log(`  · what the page showed (zh): ${JSON.stringify(await diagOf(w2))}`);
  check(`the head line in zh: «${h2 && h2.text}»`, !!h2 && gateOf(zhLike('Only the newest part of this agent’s log is shown ({shown} MB of {total} MB) — the rest is too large to show here.', { whole: true, as: { shown: '\\d+', total: '\\d+' } }).test(h2.text)) && h2.above && h2.outside, h2);
  await shot('desktop-1280-zh-part.png', h2 && h2.box);
  if (SHOTS) check('the shots are written (en and zh)', verdictOf(['desktop-1280-en-part.png', 'desktop-1280-zh-part.png'].every((f) => fs.existsSync(path.join(SHOTS, f)))));
} catch (e) {
  check('the run did not throw', false, e && e.stack);
}
console.log(`\n${failed ? '✗' : '✓'} test-subagent-part-chrome: ${passed} passed, ${failed} failed${SHOTS ? ` · shots: ${SHOTS}` : ''}`);
console.log(failed ? 'FAIL' : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
