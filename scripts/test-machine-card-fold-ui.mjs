#!/usr/bin/env node
// test-machine-card-fold-ui — lane machine-card-fold SEEN in a real page (heavy). The owner's phone (2026-10-04): an agent
// working on WIN-DESK1 put one "VibeSpace · Machines · WIN-DESK1" card per vibespace-exit call into the chat, each
// spelling a 700-character `powershell … -EncodedCommand WwBDAG8A…` line. Here the server's OWN words (exit-reach
// cardText / cardOutput / transferCardText) are fed live into a real ChatView (zh, 390 px and 1280 px): six cards of one
// machine fold to ONE head ("WIN-DESK1 · 4 条命令 · 复制了 2 个文件 · 最后：退出码 0 · 11:39–11:41"); opening it shows the
// six; the encoded command reads as its decoded script with the line one click away; a FAILED card stays on screen
// and turns the head to the alert style; a new card patches the closed group in place (the members are the same
// nodes); another machine's card is not swallowed. MCF_SHOTS=<dir> (+ MCF_TAG) saves the PNGs. SKIPs without chrome.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-machine-card-fold-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const report = (n) => [`# lane-w${n} verify r1 — report`, '', `lane-w${n} DONE — final sha abc12${n}`, 'Gates: 171 pass, 1 skip.', '## Findings', '- W1 built', '- W2 built', '- W3 built', '', 'Deviations: none.', `Report: /var/tmp/x/report-${n}.md`, `End of report ${n}.`].join('\n');
const peerRec = (n, name, body) => ({ type: 'user', isMeta: true, origin: { kind: 'peer', from: `uds:/tmp/vs-pcf/${n}.sock`, name, msg_id: `pm-pcf-${n}` }, message: { role: 'user', content: `Another Claude session sent a message:\n<cross-session-message from="uds:/tmp/vs-pcf/${n}.sock" from-name="${name}" from-mode="default">\n${body}\n</cross-session-message>\n\nThis came from another Claude session — not typed by your user.` } });
const NAMES = ['worker one', 'worker two', 'worker three'];

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('mcf-ui-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
fs.mkdirSync(CWD, { recursive: true });
const LIVE_SID = '5c3a0000-0000-4000-8000-00000000pcf1'.replace('pcf1', 'fcf1');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });

const stubPath = path.join(stubDir, 'claude');
const PLAY = [
  ...NAMES.map((name, i) => peerRec(i + 1, name, report(i + 1))),
  peerRec(4, 'desk-7', 'PONG from desk 7.'),
  { type: 'assistant', message: { id: 'msg_p1', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Read all four.' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } },
];
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = ${JSON.stringify(LIVE_SID)};
const PLAY = ${JSON.stringify(PLAY)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' });
let buf = '';
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m || m.type !== 'user') continue;
    let j = 0;
    const next = () => {
      if (j < PLAY.length) { out({ ...PLAY[j], session_id: SID, uuid: 'pcf-' + j }); j++; setTimeout(next, 60); return; }
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 900, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
    };
    setTimeout(next, 200);
  }
});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  // the hub and every process it caused (dtach, the wrapper, the stub, the worktree's daemon) end with hub-boot.mjs's root
};
process.on('exit', cleanup);
await hub.ready();

// ── raw CDP ─────────────────────────────────────────────────────────────────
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
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(expr)) return true; await sleep(150); } return evalJs(expr); };
const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
// the chat view of the live session (the page's own ChatView)
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid) || [...(window.app.sessions?.values?.() || [])].filter((v) => v && v._messageList).pop())`;
// one row per peer card, in list order: geometry, the fold, the label, what is displayed
const CENSUS = `(() => { const v = ${VIEW}; const list = v._messageList;
  return [...list.querySelectorAll(':scope > .chat-peer-message')].map((el) => {
    const cs = getComputedStyle(el);
    const det = el.querySelector(':scope > details.chat-peer-fold'); const sum = det && det.querySelector(':scope > summary');
    const body = det ? det.querySelector(':scope > .chat-text') : el.querySelector(':scope > .chat-text');
    const pv = el.querySelector('.chat-peer-preview');
    const lh = parseFloat(getComputedStyle(body || el).lineHeight) || 18;
    return { title: el.querySelector('.chat-peer-title')?.textContent || '', h: el.getBoundingClientRect().height, lh,
      pad: parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth),
      folded: !!det, open: !!(det && det.open), preview: pv ? pv.textContent : null, pvRects: pv ? pv.getClientRects().length : 0,
      pvH: pv ? pv.getBoundingClientRect().height : 0, sumH: sum ? sum.getBoundingClientRect().height : 0,
      bodyShown: !!(body && body.checkVisibility()), aria: sum ? sum.getAttribute('aria-label') : null,
      hTags: el.querySelectorAll('h1,h2,h3,h4,h5,h6').length, peerH: [...el.querySelectorAll('.chat-peer-h')].map((x) => getComputedStyle(x).fontWeight),
      text: el.innerText };
  }); })()`;
// ≤ 3 text lines: the head + the preview (+ slack), plus on a phone the 44 px target's excess over one line
const fits = (c, phone) => c.h <= c.pad + 3 * c.lh + (phone ? Math.max(0, 44 - c.lh) : 0) + 6;
const reports = (rows) => rows.filter((c) => NAMES.some((n) => c.title.includes(n)));

const SHOTS = process.env.MCF_SHOTS || '';
const TAG = process.env.MCF_TAG || 'after';
const E = require(path.join(repo, 'src/exit-reach.js'));
const enc16 = (s) => Buffer.from(s, 'utf16le').toString('base64');
const SCRIPT = '$ErrorActionPreference = "Stop"\r\nGet-ChildItem E:\\house3d\\jobs | Select-Object -Last 3\r\nWrite-Output "@@STATUS DONE 0 15"';
const ENC = `powershell -NoProfile -NonInteractive -EncodedCommand ${enc16(SCRIPT)}`;
const ENC2 = `powershell -NoProfile -NonInteractive -EncodedCommand ${enc16('Get-Content E:\\house3d\\jobs\\h3d-1\\progress.log -Tail 5')}`;
const M = 'WIN-DESK1';
const T0 = Date.UTC(2026, 9, 4, 11, 39);
let n = 0;
const mcard = (machine, text, extra = {}) => { n++; return { id: `mcf-${n}`, role: 'user', status: 'complete', content: [{ type: 'text', text }], ts: T0 + (n - 1) * 25000, turnIndex: 100 + n, originKind: 'peer-message', peerFrom: `Machines · ${machine}`, peerVia: 'notification', ...extra }; };
const ran = (machine, cmd, code, out) => mcard(machine, E.cardText({ outcome: 'ran', cmd, code, ms: 1400 }, { machine }), { exitRun: E.cardOutput({ cmd, code, ms: 1400, heads: E.outputHeads({ stdout: out, stderr: code ? 'Access is denied.' : '' }) }) });
const xfer = (machine, verb) => mcard(machine, E.transferCardText({ verb, outcome: 'done', remote: 'E:\\house3d\\jobs\\h3d-1\\out.png', local: '/var/tmp/mart/h3d-1/out.png', bytes: 1258291, sha256: 'a'.repeat(64), verified: 'sha256', ms: 420 }, { machine }));
const SIX = [ran(M, ENC, 0, '@@STATUS DONE 0 15\n@@OFF 493199\n@@MORE 0'), xfer(M, 'pull'), ran(M, 'hostname', 0, 'WIN-DESK1'), xfer(M, 'push'), ran(M, ENC2, 0, 'frame 12/40'), ran(M, 'dir E:\\house3d', 0, 'jobs')];
const FAILED = ran(M, 'del E:\\house3d\\locked.tmp', 1, '');
const OTHER = ran('linux-box', 'uname -a', 0, 'Linux');
const hm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };   // the page's local time = this process's
// the head's time is page-time's ONE span form (lane ui-language, 主开发 2026-11-15): the date ONCE when both ends share a day —
// on a zh page «10/4 11:39–11:41» (the fixture's day is not today), «11:39–11:41» on the day itself, the year when it is not this one
const dayOnce = (ts) => { const d = new Date(ts), n = new Date(); return d.toDateString() === n.toDateString() ? '' : d.getFullYear() === n.getFullYear() ? `${d.getMonth() + 1}/${d.getDate()} ` : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} `; };
const spanOf = (a, b) => `${dayOnce(a)}${hm(a)}–${hm(b)}`;
const SPAN = spanOf(T0, T0 + 5 * 25000);
const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${TAG}-${name}.png`), Buffer.from(r.data, 'base64')); };
const MCENSUS = `(() => { const v = ${VIEW}; const list = v._messageList;
  const hs = [...list.querySelectorAll(':scope > .chat-run-header')].map((h) => { const r = h.getBoundingClientRect(); return { label: h.querySelector('.chat-run-label')?.textContent || '', time: h.querySelector('.chat-run-time')?.textContent || '', timeIn: (() => { const s = h.querySelector('.chat-run-time'); if (!s) return false; const q = s.getBoundingClientRect(); return q.width > 0 && q.right <= r.right + 0.5 && s.scrollWidth <= s.clientWidth + 1; })(), alert: h.classList.contains('chat-run-alert'), open: h.classList.contains('open'), h: Math.round(r.height), cut: h.scrollWidth > h.clientWidth + 1 }; });
  const cards = [...list.querySelectorAll(':scope > .chat-msg')].filter((el) => String(el._rawMsg?.peerFrom || '').startsWith('Machines · ')).map((el) => { const line = el.querySelector(':scope > .chat-mline'), w = line && line.querySelector('.chat-mline-what'), err = el.querySelector(':scope > .chat-mline-err'), vis = (x) => !!x && x.checkVisibility();
    return { id: el._rawMsg.id, shown: el.offsetParent !== null, compact: el.classList.contains('chat-machine-compact'), lineShown: vis(line), what: w ? w.textContent : '', out: line?.querySelector('.chat-mline-out')?.textContent || '',
      alert: !!line && line.classList.contains('chat-mline-alert'), expanded: line ? line.getAttribute('aria-expanded') : null, oneLine: !!w && w.getClientRects().length === 1 && w.getBoundingClientRect().height < parseFloat(getComputedStyle(w).fontSize) * 2, lineH: line ? Math.round(line.getBoundingClientRect().height) : 0,
      h: Math.round(el.getBoundingClientRect().height), top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom, bt: parseFloat(getComputedStyle(el).borderTopWidth), bb: parseFloat(getComputedStyle(el).borderBottomWidth), btc: getComputedStyle(el).borderTopColor, brc: getComputedStyle(el).borderRightColor, headShown: vis(el.querySelector(':scope > .chat-vs-notice-head')), wordsShown: vis(el.querySelector(':scope > .chat-text, :scope > details.chat-peer-fold')),
      detailShown: vis(el.querySelector(':scope > .chat-exit-run')), scriptShown: vis(el.querySelector(':scope > .chat-exit-run .chat-exit-cmd-enc')), techShown: vis(el.querySelector(':scope > .chat-exit-run > details[data-fold="tech"] > summary')), rawShown: vis(el.querySelector(':scope > .chat-exit-run .chat-exit-cmd-raw > summary')), outShown: vis(el.querySelector(':scope > .chat-exit-run .chat-exit-out')),
      errShown: vis(err), err: err ? err.textContent : '', titled: !!el.querySelector('.chat-mline[title], .chat-mline [title]'), seen: el.innerText }; });
  return { hs, cards }; })()`;
const feed = (msgs) => evalJs(`(async () => { const v = ${VIEW}; for (const m of ${JSON.stringify(msgs)}) v._onCreateMessage(m); await new Promise((r) => setTimeout(r, 500)); return true; })()`);
const clickHead = () => evalJs(`(async () => { const v = ${VIEW}; const h = v._messageList.querySelector(':scope > .chat-run-header'); h.scrollIntoView({ block: 'center' }); h.click(); await new Promise((r) => setTimeout(r, 400)); return true; })()`);
const lineOf = (id) => `[...(${VIEW})._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(id)})?.querySelector(':scope > .chat-mline')`;
const clickLine = (id) => evalJs(`(async () => { const l = ${lineOf(id)}; l.scrollIntoView({ block: 'center' }); l.click(); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
const openTech = (id) => evalJs(`(async () => { const el = [...(${VIEW})._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(id)}); const d = el && el.querySelector(':scope > .chat-exit-run > details[data-fold="tech"]'); if (!d) return false; d.querySelector(':scope > summary').click(); await new Promise((r) => setTimeout(r, 300)); return d.open; })()`);
const keyLine = (id) => evalJs(`(async () => { const l = ${lineOf(id)}; l.focus(); l.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch (e) { }" });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(800);
  const H_SID = '5c3a0000-0000-4000-8000-0000000000cf';
  const H_CWD = path.join(fakeHome, 'mcf');
  fs.mkdirSync(H_CWD, { recursive: true });
  const pdir = path.join(fakeHome, '.claude', 'projects', H_CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(pdir, { recursive: true });
  const ts = (s) => new Date(T0 - 60000 + s * 1000).toISOString();
  fs.writeFileSync(path.join(pdir, H_SID + '.jsonl'), [
    { type: 'user', uuid: 'mcf-u1', sessionId: H_SID, cwd: H_CWD, timestamp: ts(0), message: { role: 'user', content: '在 WIN-DESK1 上渲染 house3d 的第 12 帧' } },
    { type: 'assistant', uuid: 'mcf-a1', sessionId: H_SID, cwd: H_CWD, timestamp: ts(5), message: { id: 'msg_mcf1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: '好的，我在那台机器上开始渲染。' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  await evalJs(`(async () => { window.__sid = ${JSON.stringify(H_SID)}; window.app.viewSession(${JSON.stringify(H_SID)}, ${JSON.stringify(H_CWD)}, 'machine fold'); return true; })()`);
  check('the conversation opens', verdictOf(await waitFor(`!!(${VIEW}) && (${VIEW})._messageList.querySelectorAll(':scope > .chat-msg').length >= 2`, 20000)));
  await feed(SIX);
  await shot('390-zh-six');
  console.log('① six cards of one machine at 390 px (zh)');
  let c = await evalJs(MCENSUS);
  const mh = c.hs.filter((h) => h.label.startsWith(M));
  check('① ONE head for the six: "WIN-DESK1 · 4 条命令 · 2 个文件 · 最后：退出码 0" + the time span in its own span', mh.length === 1 && mh[0].label === 'WIN-DESK1 · 4 条命令 · 2 个文件 · 最后：退出码 0' && mh[0].time === `· ${SPAN}` && !mh[0].alert, c.hs);
  check('① …closed: none of the six cards is on screen', c.cards.length === 6 && verdictOf(c.cards.every((x) => !x.shown)), c.cards);
  check('① …the head is ONE line at 390 px (≤ 32 px tall) and its time span is whole on screen', gateOf(mh[0]) && mh[0].h <= 32 && verdictOf(mh[0].timeIn), mh[0]);
  console.log('② open: the six, the decoded script, the line one click away');
  await clickHead();
  c = await evalJs(MCENSUS);
  check('② open ⇒ the six cards are shown', c.cards.length === 6 && gateOf(c.cards.every((x) => x.shown)) && verdictOf(c.hs.some((h) => h.open)), c.cards);
  check('② …each as ONE compact line (a ~40 px row at 390 px): no "VibeSpace · Machines" header, no machine name, no words / script / output', c.cards.length === 6 && verdictOf(c.cards.every((x) => x.compact && x.lineShown && x.oneLine && !x.headShown && !x.wordsShown && !x.detailShown && !x.seen.includes(M) && x.lineH >= 38 && x.lineH <= 42 && x.h <= 44)), c.cards);
  const headOf = (m) => /`([^`]*)`/.exec(m.content[0].text)[1];
  const framed = (cs) => cs.every((x, i) => i === 0 || Math.abs(x.top - cs[i - 1].bottom) <= 1) && cs.slice(0, -1).every((x) => x.bb === 0) && cs[cs.length - 1].bb >= 1 && cs.every((x) => x.bt >= 1) && cs.slice(1).every((x) => x.btc !== x.brc);
  check('② …the open group is ONE framed list: the rows touch (no gap), a thin divider between rows, the frame only round the whole', verdictOf(framed(c.cards)), c.cards.map((x) => ({ id: x.id, top: x.top, bottom: x.bottom, bt: x.bt, bb: x.bb, btc: x.btc, brc: x.brc })));
  check('② …the line: the verb + the readable command, then the outcome ("PowerShell: … · 退出码 0 · 1.4 s" — a run\'s outcome in the page\'s words, lane phone-run-box —, "pulled … → … · 1.2 MiB · 0.4 s")', c.cards[0].what === headOf(SIX[0]) && gateOf(c.cards[0].what.startsWith('PowerShell: $ErrorActionPreference')) && c.cards[0].out === '· 退出码 0 · 1.4 s' && c.cards[1].what === 'pulled E:\\house3d\\jobs\\h3d-1\\out.png → /var/tmp/mart/h3d-1/out.png' && c.cards[1].out === '· 1.2 MiB · 0.4 s' && c.cards[2].what === 'hostname', c.cards.slice(0, 3));
  check('② …the whole text is ON the line (no hover title), each line closed (aria-expanded=false)', verdictOf(c.cards.every((x) => !x.titled && x.expanded === 'false')), c.cards);
  await evalJs(`(() => { const v = ${VIEW}; v._messageList.querySelector(':scope > .chat-run-header').scrollIntoView({ block: 'start' }); return true; })()`);
  await shot('390-zh-compact');
  await clickLine('mcf-1');
  c = await evalJs(MCENSUS);
  check('② a click on the encoded call\'s line opens ITS detail in place (the output + a closed 技术细节 — lane exit-card-margin: the script under it) — the other five stay one line', gateOf(c.cards[0].detailShown) && gateOf(c.cards[0].outShown) && gateOf(c.cards[0].techShown) && !c.cards[0].scriptShown && !c.cards[0].rawShown && gateOf(c.cards[0].lineShown) && !c.cards[0].headShown && c.cards[0].expanded === 'true' && verdictOf(c.cards.slice(1).every((x) => x.lineShown && !x.detailShown)), c.cards);
  const techOpened = await openTech('mcf-1');
  c = await evalJs(MCENSUS);
  check('② 技术细节 opened: the decoded script and 显示完整命令 inside it', gateOf(techOpened) && gateOf(c.cards[0].scriptShown) && verdictOf(c.cards[0].rawShown), c.cards[0]);
  const encCard = await evalJs(`(() => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === 'mcf-1'); if (!el) return null;
    const raw = el.querySelector('.chat-exit-cmd-raw'); return { head: el.querySelector('.chat-vs-notice-title')?.textContent + ' | ' + (el.querySelector(':scope > .chat-text')?.textContent || el.innerText.slice(0, 200)), what: el.querySelector('.chat-exit-cmd-what')?.textContent || '', script: el.querySelector('.chat-exit-cmd-enc .chat-exit-cmd')?.textContent || '', raw: raw ? raw.querySelector('summary').textContent : null, rawShown: raw ? raw.open : null }; })()`);
  check('② the encoded card\'s words say actor + verb + object (在 WIN-DESK1 上运行了一条命令 — 退出码 0 · 1.4 s; its compact line keeps "PowerShell: …"), the decoded script (zh label), the line behind 显示完整命令', gateOf(encCard) && encCard.head === 'VibeSpace · Machines · WIN-DESK1 | 在 WIN-DESK1 上运行了一条命令 — 退出码 0 · 1.4 s' && gateOf(/PowerShell 脚本（由 -EncodedCommand 解码）/.test(encCard.what)) && gateOf(encCard.script.startsWith('$ErrorActionPreference = "Stop"\nGet-ChildItem')) && encCard.raw === '显示完整命令' && encCard.rawShown === false, encCard);
  await evalJs(`(() => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === 'mcf-1'); el.scrollIntoView({ block: 'start' }); return true; })()`);
  await shot('390-zh-compact-one-open');
  await clickLine('mcf-1');
  c = await evalJs(MCENSUS);
  check('② a second click closes it again (one line)', !c.cards[0].detailShown && gateOf(c.cards[0].lineShown) && c.cards[0].expanded === 'false', c.cards[0]);
  await keyLine('mcf-3');
  c = await evalJs(MCENSUS);
  const k3 = c.cards[2];
  await keyLine('mcf-3');
  c = await evalJs(MCENSUS);
  check('② Enter on a line opens that call too, and Enter again closes it', gateOf(k3.detailShown) && k3.expanded === 'true' && !c.cards[2].detailShown, [k3, c.cards[2]]);
  await clickHead();
  console.log('③ a FAILED card: on screen, the head in the alert style; the closed group patched in place');
  await evalJs(`(() => { const v = ${VIEW}; window.__mcfEls = [...v._messageList.querySelectorAll(':scope > .chat-msg')].filter((e) => String(e._rawMsg?.peerFrom || '').startsWith('Machines · ')); return true; })()`);
  await feed([FAILED]);
  c = await evalJs(MCENSUS);
  const fh = c.hs.filter((h) => h.label.startsWith(M));
  check('③ still ONE head, now "… · 5 条命令 · 2 个文件 · 1 个失败 · 最后：退出码 1" in the alert style, closed, its time whole at 390 px', fh.length === 1 && fh[0].label === 'WIN-DESK1 · 5 条命令 · 2 个文件 · 1 个失败 · 最后：退出码 1' && fh[0].time === `· ${spanOf(T0, FAILED.ts)}` && gateOf(fh[0].timeIn) && gateOf(fh[0].alert) && !fh[0].open, c.hs);
  check('③ the failed card stays ON SCREEN outside the closed fold; the six stay folded', c.cards.length === 7 && c.cards.filter((x) => x.shown).map((x) => x.id).join() === FAILED.id, c.cards);
  const fc = c.cards.find((x) => x.id === FAILED.id);
  check('③ …as ONE compact line too, in the alert style, its first error line under it ("Access is denied.")', gateOf(fc) && gateOf(fc.compact) && gateOf(fc.lineShown) && gateOf(fc.alert) && fc.out === '· 退出码 1 · 1.4 s' && gateOf(fc.errShown) && fc.err === 'Access is denied.' && !fc.headShown && !fc.detailShown && !fc.seen.includes(M), fc);
  const same = await evalJs(`(() => { const v = ${VIEW}; const now = [...v._messageList.querySelectorAll(':scope > .chat-msg')].filter((e) => String(e._rawMsg?.peerFrom || '').startsWith('Machines · ')); return window.__mcfEls.every((e, i) => e.isConnected && now[i] === e); })()`);
  check('③ the group was patched in place: the six members are the SAME nodes (no re-creation)', same === true);
  await evalJs(`(() => { const v = ${VIEW}; v._messageList.querySelector(':scope > .chat-run-header').scrollIntoView({ block: 'center' }); return true; })()`);
  await shot('390-zh-failed');
  console.log('④ another machine\'s card is not swallowed; 1280 px');
  await feed([OTHER]);
  c = await evalJs(MCENSUS);
  check('④ linux-box\'s card is its own (on screen), the WIN-DESK1 head unchanged', gateOf(c.cards.find((x) => x.id === OTHER.id)?.shown) && c.hs.filter((h) => h.label.startsWith(M)).length === 1 && !c.hs.some((h) => h.label.startsWith('linux-box')), c);
  const oc = c.cards.find((x) => x.id === OTHER.id);
  check('④ …a LONE card (another machine) stays the full card: its header, its words, its command + output; no compact line', gateOf(oc) && gateOf(oc.shown) && !oc.compact && !oc.lineShown && gateOf(oc.headShown) && gateOf(oc.wordsShown) && verdictOf(oc.detailShown), oc);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  c = await evalJs(MCENSUS);
  const wh = c.hs.filter((h) => h.label.startsWith(M));
  check('④ at 1280 px: one WIN-DESK1 head (alert, one line), the failed and the other machine\'s card shown, the six folded', wh.length === 1 && gateOf(wh[0].alert) && wh[0].h <= 32 && c.cards.filter((x) => x.shown).map((x) => x.id).join() === [FAILED.id, OTHER.id].join(), c);
  await shot('1280-zh-failed');
  await clickHead();
  c = await evalJs(MCENSUS);
  check('④ 1280 px open: the seven WIN-DESK1 calls are one ~30 px row each in ONE framed list (the failed one in the alert style), linux-box whole', gateOf(c.cards.filter((x) => x.id !== OTHER.id).every((x) => x.compact && x.lineShown && x.oneLine && !x.headShown && !x.detailShown && x.h >= 28 && x.h <= (x.errShown ? 56 : 34))) && gateOf(framed(c.cards.filter((x) => x.id !== OTHER.id))) && gateOf(c.cards.find((x) => x.id === FAILED.id)?.alert) && gateOf(c.cards.find((x) => x.id === OTHER.id)?.headShown) && verdictOf(c.hs.find((h) => h.label.startsWith(M))?.timeIn), c.cards.map((x) => [x.id, x.compact, x.lineShown, x.oneLine, x.headShown, x.detailShown, x.h, x.bt, x.bb, Math.round(x.top), Math.round(x.bottom), x.errShown, x.btc === x.brc]));
  // ── ⑤ lane exit-calls-in-history: a HISTORY of vibespace-exit Bash calls (no injected card exists after a rebuild) ──
  console.log('⑤ a rebuilt history: the vibespace-exit Bash calls are machine cards (zh)');
  const XM = 'BOX-STUDIO', X_SID = '5c3a0000-0000-4000-8000-0000000000ec', X_CWD = path.join(fakeHome, 'xc');
  fs.mkdirSync(X_CWD, { recursive: true });
  const xdir = path.join(fakeHome, '.claude', 'projects', X_CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(xdir, { recursive: true });
  // what the CLI prints (data/bin/vibespace-exit: stdout, then stderr ending in its own line), merged as claude records it
  const xres = (stdout, stderr, code) => { const b = [stdout, stderr].filter(Boolean).join('\n'); return code ? `Exit code ${code}\n${b}` : b; };
  const XCALLS = [
    ['vibespace-exit list', xres(`  ${XM}   network: yes · commands: yes   id=host-dial-${XM}`, '', 0)],
    [`vibespace-exit run ${XM} -- hostname`, xres(XM, E.cliLine({ outcome: 'ran', code: 0, ms: 412 }, { machine: XM }), 0)],
    [`vibespace-exit run ${XM} -- 'nvidia-smi -L'`, xres('', 'nvidia-smi: command not found\n' + E.cliLine({ outcome: 'ran', code: 127, ms: 90 }, { machine: XM }), 127)],
    [`vibespace-exit pull ${XM} /home/me/render/frame-12.png /tmp/frame-12.png`, xres(E.transferCliLine({ verb: 'pull', remote: '/home/me/render/frame-12.png', local: '/tmp/frame-12.png', bytes: 3355443, sha256: 'cd'.repeat(32), verified: 'sha256', ms: 1240 }, { machine: XM }), '', 0)],
    [`vibespace-exit run ${XM} -- 'blender -b scene.blend -f 12'`, xres('Blender 4.2 (hash 1)\nFra:12 Mem:812M', E.cliLine({ outcome: 'ran', code: null, ms: 30010, timedOut: true }, { machine: XM }), 124)],
  ];
  const xts = (k) => new Date(T0 + 3600000 + k * 7000).toISOString();
  const xrecs = [{ type: 'user', uuid: 'xc-u0', sessionId: X_SID, cwd: X_CWD, timestamp: xts(0), message: { role: 'user', content: '在 BOX-STUDIO 上渲染第 12 帧并取回' } }];
  XCALLS.forEach(([command, content], k) => {
    xrecs.push({ type: 'assistant', uuid: `xc-a${k}`, sessionId: X_SID, cwd: X_CWD, timestamp: xts(2 * k + 1), message: { id: `msg_xc${k}`, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'tool_use', id: `toolu_xc${k}`, name: 'Bash', input: { command, description: 'machine' } }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } } });
    xrecs.push({ type: 'user', uuid: `xc-r${k}`, sessionId: X_SID, cwd: X_CWD, timestamp: xts(2 * k + 2), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_xc${k}`, content, is_error: /^Exit code /.test(content) }] } });
  });
  xrecs.push({ type: 'assistant', uuid: 'xc-t', sessionId: X_SID, cwd: X_CWD, timestamp: xts(20), message: { id: 'msg_xct', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: '帧已取回；渲染超时了，我换个分辨率再试。' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } });
  xrecs.push({ type: 'assistant', uuid: 'xc-l', sessionId: X_SID, cwd: X_CWD, timestamp: xts(21), message: { id: 'msg_xcl', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'tool_use', id: 'toolu_xcl', name: 'Bash', input: { command: 'ls -la /tmp/frame-12.png' } }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } } });
  xrecs.push({ type: 'user', uuid: 'xc-lr', sessionId: X_SID, cwd: X_CWD, timestamp: xts(22), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_xcl', content: '-rw-r--r-- 1 me me 3355443 Oct  4 10:40 /tmp/frame-12.png', is_error: false }] } });
  fs.writeFileSync(path.join(xdir, X_SID + '.jsonl'), xrecs.map((r) => JSON.stringify(r)).join('\n') + '\n');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await evalJs(`(async () => { window.__sid = ${JSON.stringify(X_SID)}; window.app.viewSession(${JSON.stringify(X_SID)}, ${JSON.stringify(X_CWD)}, 'exit history'); return true; })()`);
  check('⑤ the rebuilt conversation opens', verdictOf(await waitFor(`!!(${VIEW}) && (${VIEW})._messageList.querySelectorAll(':scope > .chat-msg').length >= 7`, 20000)));
  await sleep(800);
  const XCENSUS = `(() => { const v = ${VIEW}; const list = v._messageList; const vis = (x) => !!x && x.checkVisibility();
    const calls = [...list.querySelectorAll(':scope > .chat-exit-call')].map((el) => { const line = el.querySelector(':scope > .chat-mline'), w = line && line.querySelector('.chat-mline-what');
      return { shown: el.offsetParent !== null, compact: el.classList.contains('chat-machine-compact'), lineShown: vis(line), what: w ? w.textContent : '', out: line?.querySelector('.chat-mline-out')?.textContent || '', alert: !!line && line.classList.contains('chat-mline-alert'),
        oneLine: !!w && w.getClientRects().length === 1 && w.getBoundingClientRect().height < parseFloat(getComputedStyle(w).fontSize) * 2, h: Math.round(el.getBoundingClientRect().height), title: el.querySelector('.chat-vs-notice-title')?.textContent || '', toolId: el.dataset.toolId || '' }; });
    const bash = [...list.querySelectorAll(':scope > .chat-msg-tool-result')].map((el) => el.textContent);
    const hs = [...list.querySelectorAll(':scope > .chat-run-header')].map((h) => ({ label: h.querySelector('.chat-run-label')?.textContent || '', alert: h.classList.contains('chat-run-alert'), open: h.classList.contains('open'), cut: h.scrollWidth > h.clientWidth + 1, h: Math.round(h.getBoundingClientRect().height) }));
    return { calls, bash, hs }; })()`;
  let xc = await evalJs(XCENSUS);
  check('⑤ the five vibespace-exit calls are five machine cards (keyed to their tool calls); no Bash card says vibespace-exit; the plain ls stays a Bash card', xc.calls.length === 5 && gateOf(xc.calls.every((x) => /^toolu_xc\d$/.test(x.toolId))) && !xc.bash.some((t) => t.includes('vibespace-exit')) && xc.bash.length === 1 && verdictOf(xc.bash[0].includes('ls -la')), xc);
  const xh = xc.hs.filter((h) => h.label.startsWith(XM));
  check('⑤ ONE machine head for them: the machine, 3 commands, 1 file, 1 lookup, 2 failed (alert), the last outcome — the failures counted once (no extra "2 ✗")', xh.length === 1 && gateOf(xh[0].alert) && gateOf(/3 条命令/.test(xh[0].label)) && gateOf(/1 个文件/.test(xh[0].label)) && gateOf(/1 次查询/.test(xh[0].label)) && gateOf(/2 个失败/.test(xh[0].label)) && !/✗/.test(xh[0].label), xc.hs);
  check('⑤ closed: the two failures (exit 127, the timeout) stay on screen, the three others folded', xc.calls.filter((x) => x.shown).length === 2 && verdictOf(xc.calls.filter((x) => x.shown).every((x) => x.alert)), xc.calls);
  await shot('history-1280-zh');
  await clickHead();
  xc = await evalJs(XCENSUS);
  check('⑤ 1280 px open: five one-line rows (command · outcome); list is a row too, in the UI language (int209); failures red', gateOf(xc.calls.every((x) => x.shown && x.compact && x.lineShown && x.oneLine && x.h <= 60)) && xc.calls[0].what === zhSays('listed the machines open to this conversation') && xc.calls[1].what === 'hostname' && gateOf(xc.calls[3].what.startsWith('pulled /home/me/render/frame-12.png')) && xc.calls.filter((x) => x.alert).length === 2, xc.calls);
  await shot('history-1280-zh-open');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  xc = await evalJs(XCENSUS);
  check('⑤ 390 px open: the same five one-line rows, the head one line', gateOf(xc.calls.every((x) => x.shown && x.compact && x.oneLine)) && verdictOf(xc.hs.filter((h) => h.label.startsWith(XM)).every((h) => h.h <= 64)), xc);
  await shot('history-390-zh-open');
  await clickHead();
  await shot('history-390-zh');
  // LIVE (client): the pending Bash call, then the server's edit that upgrades it (exitCard), then its result — ONE card
  console.log('⑤ live: the pending call upgraded in place, then its result — one card');
  const LC = `vibespace-exit run ${XM} -- uptime`, LT = E.cardText({ outcome: 'ran', cmd: 'uptime', code: 0, ms: 300 }, { machine: XM });
  const LX = E.cardOutput({ cmd: 'uptime', code: 0, ms: 300, heads: E.outputHeads({ stdout: ' 10:41:02 up 3 days\n' }) });
  const liveCount = `(() => { const l = (${VIEW})._messageList; return { calls: l.querySelectorAll(':scope > .chat-exit-call').length, bash: [...l.querySelectorAll(':scope > .chat-msg-tool-result')].filter((e) => e.textContent.includes('uptime')).length, cards: [...l.querySelectorAll(':scope > .chat-msg')].filter((e) => String(e._rawMsg?.peerFrom || '').startsWith('Machines · ')).length, text: [...l.querySelectorAll(':scope > .chat-exit-call')].pop()?.textContent || '' }; })()`;
  await evalJs(`(async () => { const v = ${VIEW}; v._onCreateMessage({ id: 'xc-live', role: 'tool', status: 'pending', ts: Date.now(), toolCallId: 'toolu_live', content: [{ type: 'tool_call', toolCallId: 'toolu_live', toolName: 'Bash', input: { command: ${JSON.stringify(LC)} } }] }); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
  const lc0 = await evalJs(liveCount);
  await evalJs(`(async () => { const v = ${VIEW}; v._onEditMessage('xc-live', { exitCard: { from: ${JSON.stringify('Machines · ' + XM)}, text: ${JSON.stringify(LT)}, exitRun: ${JSON.stringify(LX)} } }); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
  const lc1 = await evalJs(liveCount);
  await evalJs(`(async () => { const v = ${VIEW}; v._onEditMessage('xc-live', { status: 'complete', content: [{ type: 'tool_result', toolCallId: 'toolu_live', toolName: 'Bash', input: { command: ${JSON.stringify(LC)} }, output: ${JSON.stringify(' 10:41:02 up 3 days\n' + E.cliLine({ outcome: 'ran', code: 0, ms: 300 }, { machine: XM }))}, status: 'success' }] }); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
  const lc2 = await evalJs(liveCount);
  check('⑤ live: running = a Bash card; the server\'s upgrade = the SAME message drawn as the machine card; its result = still ONE card, the same words', lc0.calls === 5 && lc0.bash === 1 && lc1.calls === 6 && lc1.bash === 0 && lc1.cards === 0 && lc2.calls === 6 && lc2.bash === 0 && lc2.cards === 0 && gateOf(lc2.text.includes('uptime')) && verdictOf(lc2.text.includes('退出码 0')), { lc0, lc1, lc2 });   // the zh page says 退出码 on the row, the card and the head (lane phone-run-box, 主开发's look 2026-11-18 02:34Z)
  // ── ⑥ lane exit-card-margin (the owner 2026-10-18: 「这个卡片的 margin 有点问题」 + the standing 「No raw strings in cards」):
  //    a LONE run card — the owner's Macbook card, in the default compact chat — every row starts on the card's own padding;
  //    the words say actor + verb + object; the command (its length, its paths) only inside ONE closed 技术细节 fold, as text ──
  console.log('⑥ a lone run card: one left edge, the words, the command under 技术细节 (zh)');
  const KM = 'Macbook', K_SID = '5c3a0000-0000-4000-8000-0000000000ed', K_CWD = path.join(fakeHome, 'kc');
  fs.mkdirSync(K_CWD, { recursive: true });
  const kdir = path.join(fakeHome, '.claude', 'projects', K_CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(kdir, { recursive: true });
  const kts = (s) => new Date(T0 + 7200000 + s * 1000).toISOString();
  fs.writeFileSync(path.join(kdir, K_SID + '.jsonl'), [
    { type: 'user', uuid: 'kc-u1', sessionId: K_SID, cwd: K_CWD, timestamp: kts(0), message: { role: 'user', content: '看看 Macbook 上的录屏权限' } },
    { type: 'assistant', uuid: 'kc-a1', sessionId: K_SID, cwd: K_CWD, timestamp: kts(4), message: { id: 'msg_kc1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: '我在那台机器上读一下。' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  const KCMD = `~/.vibespace/helpers/vibespace-screen --disclaim facts 2>/dev/null | python3 -c "import json,sys; d=json.load(sys.stdin); t=d['tcc']; h=d['helper']; print(t['screen'], t['accessibility'], h['path'], h['cdhash'], h['version'], d['displays'], sep=' | ')"`;   // 252 characters, two paths
  const KCARD = mcard(KM, E.cardText({ outcome: 'ran', cmd: KCMD, code: 0, ms: 200 }, { machine: KM }), { exitRun: E.cardOutput({ cmd: KCMD, code: 0, ms: 200, heads: E.outputHeads({ stdout: 'granted denied /Users/me/.vibespace/helpers/vibespace-screen 4b7bcb1e31e9 2.369.305 [2, 3]\n', stderr: '' }) }) });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await evalJs(`(async () => { window.__sid = ${JSON.stringify(K_SID)}; window.app.viewSession(${JSON.stringify(K_SID)}, ${JSON.stringify(K_CWD)}, 'lone card'); return true; })()`);
  check('⑥ the conversation opens', verdictOf(await waitFor(`!!(${VIEW}) && (${VIEW})._messageList.querySelectorAll(':scope > .chat-msg').length >= 2`, 20000)));
  await feed([KCARD]);
  // every visible row of the card (its own children, then the run block's) as its left edge AND its first text's left edge,
  // both from the card's content box (border + padding-left) — the owner saw the words line start ON the border
  const KCEN = `(() => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(KCARD.id)}); if (!el) return null;
    const cs = getComputedStyle(el), left = el.getBoundingClientRect().left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), vis = (x) => !!x && x.checkVisibility(), r1 = (x) => Math.round(x * 10) / 10;
    const textLeft = (x) => { const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() && n.parentElement.checkVisibility() ? 1 : 3) }); const n = w.nextNode(); if (!n) return null; const g = document.createRange(); g.selectNodeContents(n); const q = g.getClientRects()[0]; return q ? q.left : null; };
    const run = el.querySelector(':scope > .chat-exit-run');
    const flow = (x) => vis(x) && !/^(absolute|fixed)$/.test(getComputedStyle(x).position);   // the hover ✎ button is not a row
    const rows = [...[...el.children].filter((x) => x !== run && flow(x)), ...(run ? [...run.children].filter(flow) : [])].map((x) => { const tl = textLeft(x); return { row: String(x.className || x.tagName).split(' ')[0], left: r1(x.getBoundingClientRect().left - left), text: tl == null ? null : r1(tl - left) }; });
    const tech = run && run.querySelector(':scope > details[data-fold="tech"]'), sum = tech && tech.querySelector(':scope > summary'), pre = tech && tech.querySelector('.chat-exit-cmd');
    return { pad: parseFloat(cs.paddingLeft), padR: parseFloat(cs.paddingRight), bl: [parseFloat(cs.borderLeftWidth), cs.borderLeftColor], bar: (() => { const u = v._messageList.querySelector(':scope > .chat-msg-assistant'); return u ? [Math.round(u.getBoundingClientRect().left), Math.round(el.getBoundingClientRect().left), parseFloat(getComputedStyle(u).borderLeftWidth)] : null; })(), rows, title: el.querySelector('.chat-vs-notice-title')?.textContent || '', words: el.querySelector(':scope > .chat-text')?.innerText.trim() || '',
      seen: el.innerText, techs: el.querySelectorAll('details[data-fold="tech"]').length, open: !!(tech && tech.open), summary: sum ? sum.textContent : null, caption: tech?.querySelector('.chat-exit-cmd-len')?.textContent || '',
      cmd: pre ? pre.textContent : null, cmdShown: vis(pre), cmdOutside: [...el.querySelectorAll('*')].filter((x) => !x.children.length && x.checkVisibility() && x.textContent.includes('--disclaim facts') && !(tech && tech.contains(x))).length,   // on screen (the group's compact line is drawn only in a group)
      links: [...el.querySelectorAll('a, [role="link"]')].map((a) => a.textContent), outShown: vis(el.querySelector('.chat-exit-out')), out: el.querySelector('.chat-exit-out')?.textContent || '' }; })()`;
  const kOpen = (open) => evalJs(`(async () => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(KCARD.id)}); const d = el.querySelector('.chat-exit-run > details[data-fold="tech"]'); el.scrollIntoView({ block: 'start' }); if (d && d.open !== open) d.querySelector(':scope > summary').click(); await new Promise((r) => setTimeout(r, 300)); return true; })()`);
  const aligned = (k) => !!k && k.pad >= 8 && k.pad === k.padR && k.rows.length >= 4 && k.rows.every((x) => Math.abs(x.left) <= 0.5) && k.rows.filter((x) => /^chat-(vs-notice-head|text)$/.test(x.row)).every((x) => x.text != null && x.text >= -0.5 && x.text <= 20);
  await evalJs(`(() => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(KCARD.id)}); el?.scrollIntoView({ block: 'center' }); return true; })()`);
  let k = await evalJs(KCEN);
  console.log('    rows @1280 closed: ' + JSON.stringify(k && { pad: k.pad, rows: k.rows }));
  await shot('1280-zh-lone');
  check('⑥ 1280 px, compact chat: the card keeps its own padding (≥ 8 px, both sides) and EVERY row — head, words, output, fold — starts on it (pre-fix the padding was 0: the words sat on the border)', verdictOf(aligned(k)), k && { pad: k.pad, padR: k.padR, rows: k.rows });
  check('⑥ …its left line is its own accent (not the role indicator\'s transparent 3 px) at the role bar\'s width, on the assistant bar\'s x', gateOf(k) && k.bl[0] >= 2 && !/rgba\(0, 0, 0, 0\)|transparent/.test(k.bl[1]) && gateOf(k.bar) && k.bar[0] === k.bar[1] && k.bar[2] === k.bl[0], k && { bl: k.bl, bar: k.bar });
  check('⑥ the words: actor + verb + object — 「在 Macbook 上运行了一条命令 — 退出码 0 · 0.2 s」 under 「VibeSpace · Machines · Macbook」', gateOf(k) && k.title === 'VibeSpace · Machines · Macbook' && k.words === '在 Macbook 上运行了一条命令 — 退出码 0 · 0.2 s', k && [k.title, k.words]);
  check('⑥ closed: the command (its length, its paths) is nowhere on screen; ONE 技术细节 fold, closed; no link on the card; the output (the result) shown', gateOf(k) && k.techs === 1 && !k.open && k.summary === '技术细节' && !k.cmdShown && !/vibespace-screen --disclaim|2>\/dev\/null|个字符/.test(k.seen) && k.cmdOutside === 0 && !k.links.length && gateOf(k.outShown) && verdictOf(k.out.startsWith('granted denied')), k && { techs: k.techs, open: k.open, summary: k.summary, seen: k.seen, cmdOutside: k.cmdOutside, links: k.links });
  await kOpen(true);
  k = await evalJs(KCEN);
  await shot('1280-zh-lone-tech');
  check('⑥ open 技术细节: the WHOLE command, its length (命令 · 252 个字符), as TEXT — no link inside; every row still on the padding', gateOf(k) && gateOf(k.open) && gateOf(k.cmdShown) && k.cmd === KCMD && k.caption === `命令 · ${KCMD.length} 个字符` && !k.links.length && k.cmdOutside === 0 && verdictOf(aligned(k)), k && { open: k.open, cmd: k.cmd, caption: k.caption, links: k.links, rows: k.rows });
  await kOpen(false);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true });
  await sleep(500);
  await evalJs(`(() => { const v = ${VIEW}; const el = [...v._messageList.querySelectorAll(':scope > .chat-msg')].find((e) => e._rawMsg?.id === ${JSON.stringify(KCARD.id)}); el?.scrollIntoView({ block: 'center' }); return true; })()`);
  k = await evalJs(KCEN);
  console.log('    rows @390 closed: ' + JSON.stringify(k && { pad: k.pad, rows: k.rows }));
  await shot('390-zh-lone');
  check('⑥ 390 px: the same — one left edge on the padding, the same words, the command folded away', gateOf(aligned(k)) && k.words === '在 Macbook 上运行了一条命令 — 退出码 0 · 0.2 s' && !k.open && !/vibespace-screen --disclaim/.test(k.seen), k && { pad: k.pad, rows: k.rows, words: k.words });
  await feed([{ id: 'kc-peer', role: 'user', status: 'complete', content: [{ type: 'text', text: 'PONG from desk 7.' }], ts: T0 + 7300000, turnIndex: 300, originKind: 'peer-message', peerFrom: 'desk-7', peerVia: 'peer' }]);
  const pk = await evalJs(`(() => { const el = [...(${VIEW})._messageList.querySelectorAll(':scope > .chat-peer-message')].pop(); if (!el) return null; const cs = getComputedStyle(el); return { pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(parseFloat), compact: !!el.closest('.chat-compact') }; })()`);
  check('⑥ the same rule no longer flattens a PEER card in the compact chat either: its own 8px 12px (pre-fix 1px 0)', gateOf(pk) && gateOf(pk.compact) && pk.pad.join() === '8,12,8,12', pk);
  check('no page exception', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('  ✗ the suite threw: ' + (e.stack || e.message));
}
cleanup();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
