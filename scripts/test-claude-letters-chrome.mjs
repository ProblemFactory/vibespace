#!/usr/bin/env node
// test-claude-letters-chrome — row B-f955, unit two (主开发 r18932 / r18936): CLAUDE'S REPLY LETTER BY LETTER, in real pages. A throwaway hub in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (the skeleton
// of test-letters-chrome); `claude` is a stand-in that says its lines in the order that was measured on 2.1.358, behind the REAL chat wrapper, through the REAL create path. No real claude, no vendor. What a page SHOWS is read fifty
// times a second, from the drawn card.
//   ① the setting as it comes (on): the program is started with the switch; two pages, a desk in English and a phone in Chinese, show each text as it is written, a beginning of it at every look, never shorter than before; a tool between
//      two texts; one card each. The line over the box says «responding» from the first letters of each text, once, and names the tool between them (主开发 r19223)
//   ② a table, a block of code and a link in pieces are drawn as such · while a text is open the list stands at its end on a page that is in front · a Stop in the middle: the half text stands · an attempt that is cut: its letters go, and the text that is made anew stands alone · a text that Claude leaves out of its record: it stays, and says so
//   ③ the hub starts again in the middle of a text: both pages have it from its beginning before it ends, in one card
//   ④ the setting switched off in Settings by a person's press: the next chat is started without the switch, and its text comes whole
//   ⑤ the button of the model says «Opus 5.6» before the hub's list has that model, and once it has it by the turns that ran here
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`). How letters go to pages of any program, slow ones and older ones: test-letters, test-letters-chrome.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { LETTERS_FLAG } = require('../src/harnesses/claude-transport.js');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify, SHOTS = process.env.VS_UI_SHOTS_DIR || null;
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };

const TMP = scratchDir('stmp-claude-letters-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('claude-letters-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), WORK = path.join(home, 'work', 'harbour');
for (const d of [bin, chromeHome, WORK, path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the texts: every sentence has its day, so a piece that is missing, twice or out of its place is seen ──
const DAY = (w) => (_, i) => `${w} ${i + 1}: the lamp on the north pier is out, and ${i + 4} boats lie behind the wall.${(i + 1) % 4 ? ' ' : '\n\n'}`, cutUp = (w) => Array.from({ length: 300 }, DAY(w)).join('').match(/\s*\S{1,5}|\s+$/g);
const MARKUP = 'Here is the list.\n\n| boat | place |\n|---|---|\n| Anna | pier |\n| Ole | wall |\n\n```js\nconst lamp = pier.find((x) => x.on);\n```\n\nSee [the harbour log](https://example.com/log) for **more**.';
const TEXTS = { Day: cutUp('Day'), Night: cutUp('Night'), Mark: MARKUP.match(/\s*\S{1,5}|\s+$/g) }, upTo = (w, n) => TEXTS[w].slice(0, n).join(''), bare = (s) => s.replace(/\s+/g, '');
const SAID = path.join(root, 'said.json'), ARGV = path.join(root, 'argv.jsonl'), GO = path.join(root, 'go'), GO2 = path.join(root, 'go-2');
// ── the stand-in: a message says what it writes. `TEXT` a text of 300 pieces that waits behind 160 until GO is there, a tool, a text of 60 · `HOLD` one that waits behind 150, then 150 more · `GROW` one that waits twice, behind 100 and behind 200 · `CUT` 150 pieces, and with GO the line is cut, the text
//    anew · `MARK` a table, a block of code, a link · `LOSE`
//    a text of 60 pieces whose record never comes, then a tool and a text. With the switch it says the pieces, a hundred a second; without it the records alone ──
fs.writeFileSync(path.join(bin, 'claude'), `#!${process.execPath}
const fs = require('fs'), A = process.argv.slice(2); if (A[0] === '--version') { console.log('2.1.358 (Claude Code) stand-in'); process.exit(0); } if (A[0] === '--help') { console.log('Usage: claude [options]\\n  ${LETTERS_FLAG}  each piece as it comes'); process.exit(0); }
fs.appendFileSync(${J(ARGV)}, JSON.stringify(A) + '\\n');
const T = ${J(TEXTS)}, ON = A.includes(${J(LETTERS_FLAG)}), v = (f) => { const i = A.indexOf(f); return i < 0 ? null : A[i + 1]; }, SID = v('--session-id') || v('--resume') || 'c0000000-0000-4000-8000-00000000f955';
let n = 0, m = 0, stop = null; const uid = () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0'), out = (o) => process.stdout.write(JSON.stringify({ session_id: SID, uuid: uid(), ...o }) + '\\n'), nap = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (event) => { if (ON) out({ type: 'stream_event', event, parent_tool_use_id: null }); }, sys = (subtype, o) => out({ type: 'system', subtype, ...o }), note = (o) => { fs.writeFileSync(${J(SAID)} + '.t', JSON.stringify(o)); fs.renameSync(${J(SAID)} + '.t', ${J(SAID)}); };
const says = (id, block) => out({ type: 'assistant', parent_tool_use_id: null, timestamp: new Date().toISOString(), message: { id, type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [block], stop_reason: null, usage: { input_tokens: 3, output_tokens: 5 } } });
const starts = () => { const id = 'msg_' + (++m) + '_' + SID.slice(0, 8); if (ON) sys('status', { status: 'requesting' }); ev({ type: 'message_start', message: { id, role: 'assistant', content: [] } }); return id; }, ends = () => ev({ type: 'message_stop' });
/** a text in pieces: \`hold\` waits behind so many, \`how\` = its end: kept, cut, lost */
const text = async (id, i, w, all, { hold = 0, again = 0, how = 'kept' } = {}) => {
  ev({ type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } }); let k = 0;
  while (k < all && !stop) { if ((hold && k === hold && !fs.existsSync(${J(GO)})) || (again && k === again && !fs.existsSync(${J(GO2)}))) { note({ w, k }); await nap(20); continue; } ev({ type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: T[w][k++] } }); note({ w, k }); await nap(ON ? 10 : 1); }
  if (how === 'kept') says(id, { type: 'text', text: T[w].slice(0, k).join('') }); ev({ type: 'content_block_stop', index: i }); return !stop;
};
const tool = async (id, i) => { const t = 'toolu_' + id + '_' + i; ev({ type: 'content_block_start', index: i, content_block: { type: 'tool_use', id: t, name: 'Bash', input: {} } }); ev({ type: 'content_block_delta', index: i, delta: { type: 'input_json_delta', partial_json: '{"command":"ls"}' } }); says(id, { type: 'tool_use', id: t, name: 'Bash', input: { command: 'ls' } }); ev({ type: 'content_block_stop', index: i }); ends(); await nap(30); out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: t, content: 'pier.txt' }] } }); };
const over = (subtype = 'success') => { note({ over: true }); out({ type: 'result', subtype, is_error: subtype !== 'success', num_turns: 1, result: '', total_cost_usd: 0.01, usage: { input_tokens: 3, output_tokens: 5 } }); sys('session_state_changed', { state: 'idle' }); };
async function turn(t) {
  stop = null; sys('session_state_changed', { state: 'running' }); sys('init', { cwd: process.cwd(), tools: ['Bash'], model: 'claude-opus-5-6', permissionMode: 'default', claude_code_version: '2.1.358' });
  let id = starts();
  if (t.includes('CUT')) { await text(id, 0, 'Night', 160, { how: 'cut', hold: 150 }); ends(); sys('api_retry', { attempt: 1, max_retries: 10, retry_delay_ms: 400, error_status: null, error: 'unknown' }); await nap(400); id = starts(); await text(id, 0, 'Day', 100); ends(); }
  else if (t.includes('LOSE')) { await text(id, 0, 'Night', 60, { how: 'lost' }); await tool(id, 1); id = starts(); await text(id, 0, 'Day', 40); ends(); }
  else if (t.includes('MARK')) { await text(id, 0, 'Mark', T.Mark.length); ends(); }
  else if (t.includes('GROW')) { await text(id, 0, 'Day', 300, { hold: 100, again: 200 }); ends(); }
  else if (t.includes('HOLD')) { await text(id, 0, 'Day', 300, { hold: 150 }); ends(); }
  else { if (await text(id, 0, 'Day', 300, { hold: 160 })) { await tool(id, 1); id = starts(); await text(id, 0, 'Night', 60); } ends(); }
  if (stop) out({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } }); over(stop ? 'error_during_execution' : 'success');
}
let b = '', line = Promise.resolve(); process.stdin.on('end', () => process.exit(0));
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { let o = null; try { o = JSON.parse(b.slice(0, i)); } catch { } b = b.slice(i + 1); if (!o) continue;
  if (o.type === 'control_request') { if (o.request && o.request.subtype === 'interrupt') stop = true; out({ type: 'control_response', response: { subtype: 'success', request_id: o.request_id, response: {} } }); }
  else if (o.type === 'user') { const c = o.message && o.message.content, t = typeof c === 'string' ? c : (c || []).map((x) => x.text || '').join(''); line = line.then(() => turn(t)); } } });
`, { mode: 0o755 });
const said = () => { try { return JSON.parse(fs.readFileSync(SAID, 'utf8')); } catch { return {}; } }, wrote = (w, k, ms = 30000) => until(() => { const s = said(); return s.w === w && s.k >= k ? s : null; }, ms, 20), argvs = () => { try { return fs.readFileSync(ARGV, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };

// ── the hub and the browser ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), J({ 'agents.stopBookkeepingNudge': false }));
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(bin, 'claude'), VIBESPACE_OPENCODE_SERVE: '0', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws');
const speak = async (url) => {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  return (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(J({ id, method, params })); });
};
const version = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).webSocketDebuggerUrl, 30000, 250);
if (!version) { console.error('✗ chrome never answered on its port'); process.exit(1); }
const browser = await speak(version), VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`, BOX = `${VIEW}._container.querySelector('textarea.chat-input')`;
const tab = async (lang, width, height, { mobile = false } = {}) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId }), cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300); await ev(`(localStorage.setItem('vibespace.lang', ${J(lang)}), window.__before = true)`); await cdp('Page.reload');
  const up = await until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);
  return { ev, up, press: realClicker({ evalJs: ev, cdp }), front: () => cdp('Page.bringToFront'),
    open: async (sid) => { await ev(`(window.__sid = ${J(sid)}, app.attachSession(${J(sid)}, 'Harbour log', ${J(WORK)}, { mode: 'chat', backend: 'claude' }), true)`); if (!(await until(() => ev(`!!${VIEW} && !!${BOX}`), 20000))) return false; return !!(await until(async () => { await ev(`(app.wm.revealWindow([...app.sessions].find(([, v]) => v.sessionId === window.__sid)[0]), true)`); if (mobile) await sleep(700); return ev(`${BOX}.getClientRects().length > 0`); }, 10000)); },
    /** the drawn text cards behind the person's last message are looked at fifty times a second from now on: what each showed, by its place, and where it was no beginning of its text or shorter than before */
    watch: () => ev(`(() => { const T = ${J({ Day: bare(TEXTS.Day.join('')), Night: bare(TEXTS.Night.join('')) })}, s = window.__s = { cards: {}, bad: [], back: 0, most: 0 }, old = new Set(${VIEW}._messages.map((m) => m.id)); clearInterval(window.__look);
      const line = ${VIEW}._chatInput._streamStatus, look = () => { const t = line.classList.contains('hidden') ? '' : line.querySelector('.chat-stream-label')?.textContent || ''; if (s.line.at(-1) !== t) s.line.push(t); }; s.line = []; window.__line?.disconnect(); window.__line = new MutationObserver(look); window.__line.observe(line, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
      window.__look = setInterval(() => { const v = ${VIEW}; if (!v) return; const shown = v._messages.filter((m) => !old.has(m.id) && m.role === 'assistant' && m.content?.[0]?.type === 'text').map((m) => [m.id, v._elements.get(m.id)]).filter(([, el]) => el && el.getClientRects().length); s.most = Math.max(s.most, shown.length);
        for (const [id, el] of shown) { const t = el.querySelector('.chat-text').textContent.replace(/\\s+/g, ''), c = s.cards[id] ||= { lens: [] }, w = t.startsWith('Night') ? 'Night' : 'Day'; if (c.lens.at(-1) === t.length) continue; if (!T[w].startsWith(t) && !w.startsWith(t)) s.bad.push(t.slice(-30)); if (t.length < (c.lens.at(-1) || 0)) s.back++; c.lens.push(t.length); } }, 20); return true; })()`),
    /** each word that stood on the line over the box since then, in their order; the empty one: no line */
    line: () => ev('window.__s.line.filter((t, i) => t || i)'), model: () => ev(`${VIEW}._statusBar.element.querySelector('.chat-status-model-label')?.textContent || ''`),
    seen: () => ev(`(({ cards, bad, back, most }) => ({ bad, back, most, cards: Object.values(cards).map((c) => ({ steps: c.lens.length, first: c.lens[0], last: c.lens.at(-1) })) }))(window.__s)`),
    /** what stands on the page behind the person's last message: each card of text that is seen, its words without spaces, and the line under it */
    stands: () => ev(`(() => { const v = ${VIEW}, m = v._messages; let i = m.length - 1; while (i >= 0 && !(m[i].role === 'user' && /TEXT|HOLD|GROW|CUT|MARK|LOSE/.test(m[i].content?.[0]?.text || ''))) i--; return m.slice(i + 1).filter((x) => x.role === 'assistant' && x.content?.[0]?.type === 'text').map((x) => v._elements.get(x.id)).filter((el) => el && el.getClientRects().length).map((el) => ({ text: el.querySelector('.chat-text').textContent.replace(/\\s+/g, ''), under: el.querySelector('.chat-cut-off')?.textContent || '', hover: el.querySelector('.chat-cut-off')?.title || '' })); })()`),
    /** what the newest text is drawn as: the rows of its table, its code, its link, its words */
    drawn: () => ev(`(() => { const v = ${VIEW}, m = v._messages.filter((x) => x.role === 'assistant' && x.content?.[0]?.type === 'text').at(-1), el = m && v._elements.get(m.id)?.querySelector('.chat-text'); if (!el || m.status === 'streaming') return null; const c = el.cloneNode(true); c.querySelectorAll('.chat-code-toolbar').forEach((x) => x.remove()); return { rows: el.querySelectorAll('tr').length, code: el.querySelector('pre code, pre')?.textContent.trim() || '', link: el.querySelector('a[href*="example.com"]')?.getAttribute('href') || '', bold: el.querySelector('strong')?.textContent || '', words: c.textContent.replace(/\\s+/g, ' ').trim() }; })()`),
    /** how far the list is from its end, in pixels; `follows(false)`: this page's list goes after nothing, till it is given back what it had */
    gap: () => ev(`(() => { const l = ${VIEW}._messageList; return Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); })()`), follows: (on) => ev(`(() => { const v = ${VIEW}; if (${on}) delete v._scrollToBottom; else v._scrollToBottom = () => { }; return true; })()`),
    shot: async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `claude-${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`claude-${name}-${lang}-${width}.png`); } };
};
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); ws.on('error', () => { }); await new Promise((r) => ws.on('open', r));
const create = async (reqId, sock = ws, got = frames) => { sock.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId, cols: 80, rows: 24 })); const f = await until(() => got.find((m) => m?.type === 'created' && m.reqId === reqId), 20000); return f && f.sessionId; };

try {
  const desk = await tab('en', 1280, 800), phone = await tab('zh', 390, 844, { mobile: true }), two = [desk, phone], all = async (fn, pages = two) => { const r = []; for (const p of pages) r.push(await fn(p)); return r; };
  const sid = await create('cr-1'), opened = await all(async (p) => !!sid && !!p.up && await p.open(sid)), flags = (a) => a.filter((x) => x === LETTERS_FLAG).length;
  ok(opened.every(Boolean) && argvs().length === 1 && flags(argvs()[0]) === 1, 'a Claude chat begins through the real create path, its program started with the switch once', { sid, opened, argv: argvs(), frames: frames.slice(-2) });
  const send = async (text) => { fs.rmSync(SAID, { force: true }); for (const f of [GO, GO2]) fs.rmSync(f, { force: true }); await all((p) => p.watch()); return desk.ev(`(app.ws.send({ type: 'chat-input', sessionId: window.__sid, text: ${J(text)}, msgId: 'm-${++seq}' }), true)`); };
  const over = () => until(() => said().over, 40000, 50), idle = () => until(() => desk.ev(`!${VIEW}._chatInput?.isStreaming`), 15000);
  /** `last`: the list was read anew from the program's lines, of which none is a typed message (this stand-in keeps no transcript): the last cards of it are looked at */
  const stand = async (want, ms = 10000, pages = two, { last = false } = {}) => { let got = null; const same = await until(async () => { got = await all((p) => p.stands(), pages); return got.every((g) => J((last ? g.slice(-want.length) : g).map((c) => c.text)) === J(want.map(bare))); }, ms); return { same: !!same, got: got && got.map((g) => g.map((c) => [c.text.length, c.text.slice(0, 12), c.under, c.hover])) }; };
  const grew = (s, cards = 1) => !s.bad.length && !s.back && s.cards.length >= cards && s.cards[0].steps > 5;

  console.log('① each text as it is written');
  await send('TEXT Read me the harbour log'); await wrote('Day', 160); await sleep(300); await all((p) => p.shot('it-writes')); const midway = await all((p) => p.seen()); fs.writeFileSync(GO, ''); await over(); const s1 = await stand([upTo('Day', 300), upTo('Night', 60)]), d1 = await all((p) => p.seen());
  ok(midway.every((s) => s.cards.length === 1 && s.cards[0].last > bare(upTo('Day', 80)).length && s.cards[0].last < bare(upTo('Day', 300)).length), 'in the middle of a text both pages show what is written of it', midway);
  ok(s1.same && d1.every((s) => grew(s, 2) && s.most === 2 && s.cards[1].steps > 2), 'a text, a tool, a text: each grows in the one card it has, a beginning of its text at every look, never shorter than before, and stands whole at the end', { s1, d1 });
  await idle(); await until(async () => (await all((p) => p.line())).every((l) => l.at(-1) === ''), 10000); const lines = await all((p) => p.line()), LINES = [['thinking...', 'responding', 'running Bash', 'thinking...', 'responding', ''], ['正在思考', '正在回复', '正在运行 Bash', '正在思考', '正在回复', '']];
  ok(J(lines) === J(LINES), 'the line over the box: «responding» with the first letters of each text, once; the tool\'s own word between them, in each page\'s language', lines); const unlisted = await desk.model(); await all((p) => p.shot('it-has-ended'));

  console.log('② a Stop, a cut, a text that is left out');
  await phone.front(); await phone.follows(false); await send('GROW A long one'); await wrote('Day', 100); await sleep(300); const left = await phone.gap(); await phone.follows(true); fs.writeFileSync(GO, ''); await wrote('Day', 200);
  const ends = []; for (const p of [phone, desk]) { await p.front(); ends.push(!!(await until(async () => (await p.gap()) <= 2, 10000))); } const open = !said().over; fs.writeFileSync(GO2, ''); await over(); await idle();
  ok(ends.every(Boolean) && open && left > 2, 'while a text is written the list stands at its end, on a page in front; RED (a list that goes after nothing): its last lines are below the edge', { ends, open, left });
  await send('HOLD And once more'); await wrote('Day', 150); await desk.front(); await sleep(300); const stopped = await desk.press(`(${VIEW}._container.querySelector('.chat-interrupt-btn'))`); await over(); const s2 = await stand([upTo('Day', 150)]), d2 = await all((p) => p.seen());
  ok(stopped === true && s2.same && d2.every((s) => grew(s)), 'a Stop in the middle: what was written until then stands on both pages, once', { stopped, s2, d2 }); await idle();
  await send('CUT And the night'); await wrote('Night', 150); await sleep(300); await all((p) => p.shot('before-the-cut')); const before = await all((p) => p.stands()); fs.writeFileSync(GO, ''); await over(); const s3 = await stand([upTo('Day', 100)]);
  ok(before.every((g) => g.length === 1 && g[0].text.startsWith('Night')) && s3.same, 'an attempt that is cut: its letters were there, they go, and the text that is made anew stands alone', { before: before.map((g) => g.map((c) => c.text.length)), s3 }); await idle(); await desk.shot('behind-the-cut');
  const marked = (m) => !!m && m.rows === 3 && m.code === 'const lamp = pier.find((x) => x.on);' && m.link === 'https://example.com/log' && m.bold === 'more', markup = (p) => until(async () => { const m = await p.drawn(); return marked(m) ? m : null; }, 10000);
  await send('MARK As a list'); await over(); const m1 = await all(markup); ok(m1.every(marked) && J(m1[0]) === J(m1[1]), 'a table, a block of code, a link and a bold word, each cut into pieces: drawn as such at the end, on both pages', m1.map((m) => m || 'none')); await idle(); await all((p) => p.shot('marked-up'));
  await send('LOSE And what is left out'); await over(); const s4 = await stand([upTo('Night', 60), upTo('Day', 40)]), under = s4.got.map((g) => g.map((c) => c[2])), hover = s4.got.map((g) => g[0][3]);
  ok(s4.same && under[0][0] === 'Not kept by Claude Code' && !under[0][1] && under[1][0] === 'Claude Code 没有保留这段文字' && !under[1][1] && hover[0].startsWith('Claude Code left this text out of its own record') && hover[1].startsWith('Claude Code 没有把这段文字写进'), 'a text that Claude leaves out of its record stays, and says so in the page\'s language, with what that means under the pointer', { s4 }); await idle(); await all((p) => p.shot('left-out'));

  console.log('③ the hub starts again in the middle');
  await send('HOLD From the beginning'); await wrote('Day', 150); await sleep(300); hub.stop({ hubOnly: true }); const down = !!(await until(() => desk.ev('!app.ws.connected'), 15000, 50));
  const again = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-again' }), upAgain = !!(await again.ready()), on = await all((p) => until(() => p.ev('app.ws.connected'), 60000, 250)), s5 = await stand([upTo('Day', 40), upTo('Day', 150)], 20000, two, { last: true }); await desk.shot('the-hub-started-again');
  fs.writeFileSync(GO, ''); await over(); const s6 = await stand([upTo('Day', 40), upTo('Day', 300)], 20000, two, { last: true });
  ok(down && upAgain && on.every(Boolean) && s5.same && s6.same, 'behind the answer before it both pages have the text from its beginning before it goes on, and the whole of it at the end, in one card', { down, on, s5, s6 }); await idle();

  console.log('④ the switch in Settings');
  await desk.front(); await desk.ev(`(app._settingsUI.open({ focusKey: 'chat.replyLetters' }), true)`);
  const ROW = `([...document.querySelectorAll('.settings-row')].find((r) => r.dataset.path === 'chat.replyLetters'))`, there = !!(await until(() => desk.ev(`!!${ROW}`), 10000)); if (there) await desk.ev(`(${ROW}.scrollIntoView({ block: 'center' }), true)`); await sleep(400); await desk.shot('the-setting');
  const words = there ? await desk.ev(`${ROW}.textContent`) : '', pressed = there && await desk.press(`(${ROW}.querySelector('input[type=checkbox]')?.closest('label') || ${ROW}.querySelector('input[type=checkbox], button, [role=switch]'))`), saved = !!(await until(() => { try { return JSON.parse(fs.readFileSync(path.join(wt, 'data', 'settings.json'), 'utf8'))['chat.replyLetters'] === false; } catch { return false; } }, 10000));
  ok(there && words.includes("Show Claude's replies letter by letter") && pressed === true && saved, 'the row stands in Settings, on, and a press switches it off', { there, words: words.slice(0, 200), pressed, saved });
  const ws2 = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), got2 = []; ws2.on('message', (d) => { try { got2.push(JSON.parse(String(d))); } catch { } }); ws2.on('error', () => { }); await new Promise((r) => ws2.on('open', r));
  const n0 = argvs().length, sid2 = await create('cr-2', ws2, got2), off = !!sid2 && await phone.open(sid2); await until(() => argvs().length > n0, 10000); fs.rmSync(SAID, { force: true }); fs.writeFileSync(GO, ''); await phone.watch(); await phone.ev(`(app.ws.send({ type: 'chat-input', sessionId: window.__sid, text: 'TEXT Without it', msgId: 'm-${++seq}' }), true)`); await over();
  const s7 = await stand([upTo('Day', 300), upTo('Night', 60)], 15000, [phone]), d7 = await phone.seen();
  ok(off && argvs().length === n0 + 1 && flags(argvs().at(-1)) === 0 && s7.same && d7.cards.every((c) => c.first === c.last), 'the next chat is started without the switch, and each text comes whole', { off, argv: argvs().at(-1), s7, d7 });
  fs.rmSync(SAID, { force: true }); await phone.ev(`(app.ws.send({ type: 'chat-input', sessionId: window.__sid, text: 'MARK As a list', msgId: 'm-${++seq}' }), true)`); await over(); const m2 = await markup(phone); ok(!!m2 && J(m2) === J(m1[1]), 'the same text said whole is drawn the very same', { whole: m2, pieces: m1[1] });

  console.log('⑤ the name of the model');
  const row = await until(async () => { const list = await (await fetch(`http://127.0.0.1:${PORT}/api/available-models`)).json(); return (list.claude || []).find((m) => m.id === 'claude-opus-5-6'); }, 60000, 500);
  await desk.ev(`(localStorage.setItem('vibespace.lang', 'en'), window.__before = true, location.reload(), true)`); await until(() => desk.ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);
  const back = await desk.open(sid), after = back && await until(async () => { const m = await desk.model(); return m === 'Opus 5.6' ? m : null; }, 10000);
  ok(unlisted === 'Opus 5.6' && row?.label === 'Opus 5.6' && after === 'Opus 5.6', 'the button says «Opus 5.6» before the hub\'s list has the model and once it has it', { unlisted, row, back, after: after || (back && await desk.model()) }); await desk.shot('its-name');
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
