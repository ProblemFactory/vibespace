#!/usr/bin/env node
// test-codex-rewind-chrome — row B-437e unit 3b (主开发 r15503): «Rewind to here» IN A CODEX CONVERSATION, in a real page. A throwaway hub in
// a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (test-rewind-dark-chrome's skeleton); `codex` is a stand-in: its
// app-server is scripts/fixtures/codex-stand-in-app-server.cjs (the shapes measured on the real 0.177.3) behind the REAL codex-chat-wrapper,
// through the REAL create path. No real codex, no vendor.
//   ① three messages typed and answered: each of the person's messages carries the door, no answer does
//   ② a real press on the second one's: the confirm says «2 turns» and that files on disk are not rolled back; nothing is asked yet
//   ③ «Rewind»: ONE thread/revert, naming the turn that message began; it and all below it are struck on the page, one notice, its words in
//      the empty box; the page read again draws the same
//   ④ the next message goes on from there, unstruck; while a turn runs the door asks nothing and says what to do first; a page's own bytes for
//      the agent program (a rewind written by hand) are refused by the hub: the door is the only road
//   ⑤ a conversation kept in the older form: the press says that it cannot be rewound and asks nothing; on a phone the press of the menu's row
//      says the same
//   ⑦ one that answers after seconds: a message sent meanwhile is refused by name and stays in the box, and goes once the answer is there; the
//      conversation ended with a press still out: that is said, not «nothing was taken back»
//   ⑧ VibeSpace's own reminder at the end of a turn that did something (off in the scenes above) is a turn nobody typed: the confirm counts it with the answer it
//      follows, pressed above it and below it, and it goes and stays with that answer
//   ⑨ a recorded conversation read from its files (B-2057): what Codex wrote into it itself is one grey line each, its text behind it as text; the
//      person's messages stay theirs, one that opens like such a note too; on a phone, in Chinese
//   ⑩ a sentence the wrapper sends as a code (row B-a134): the program refuses a narrower permission mode, and the conversation says so, once, in the
//      reader's language
//   ⑥ on a phone, in Chinese: the row in the message's menu; what was taken back, struck there too; ⑩'s sentence
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width.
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
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 150) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null;

const TMP = scratchDir('stmp-codex-rewind-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('codex-rewind-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home');
const MAIN = path.join(home, 'work', 'shop'), OLDER = path.join(home, 'work', 'older'), SLOW = path.join(home, 'work', 'slow'), TOLD = path.join(home, 'work', 'told'), REFUSES = path.join(home, 'work', 'refuses');
for (const d of [bin, chromeHome, MAIN, OLDER, SLOW, TOLD, REFUSES, path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the stand-in codex: the version it is asked for, or the stand-in app-server under this scene's switches (its folder says which) ──
const CAP = { [MAIN]: path.join(bin, 'cap-main'), [OLDER]: path.join(bin, 'cap-older'), [SLOW]: path.join(bin, 'cap-slow'), [TOLD]: path.join(bin, 'cap-told'), [REFUSES]: path.join(bin, 'cap-refuses') }; for (const d of Object.values(CAP)) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(bin, 'codex'), `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
const older = process.cwd() === ${JSON.stringify(OLDER)}, slow = process.cwd() === ${JSON.stringify(SLOW)}, told = process.cwd() === ${JSON.stringify(TOLD)}, refuses = process.cwd() === ${JSON.stringify(REFUSES)};
Object.assign(process.env, { STAND_IN_TIMED_TURNS: '1', STAND_IN_TURN_MS: '80', STAND_IN_CAPTURE_DIR: older ? ${JSON.stringify(CAP[OLDER])} : slow ? ${JSON.stringify(CAP[SLOW])} : told ? ${JSON.stringify(CAP[TOLD])} : refuses ? ${JSON.stringify(CAP[REFUSES])} : ${JSON.stringify(CAP[MAIN])},
  STAND_IN_THREAD: older ? '019b0000-0000-7000-8000-00000000c0b2' : slow ? '019b0000-0000-7000-8000-00000000c0b3' : told ? '019b0000-0000-7000-8000-00000000c0b4' : refuses ? '019b0000-0000-7000-8000-00000000c0b5' : '019b0000-0000-7000-8000-00000000c0b1', ...(older ? { STAND_IN_HISTORY_MODE: 'legacy' } : {}), ...(slow ? { STAND_IN_REVERT_MS: '8000' } : {}), ...(refuses ? { STAND_IN_REFUSE: 'thread/settings/update' } : {}) });
require(${JSON.stringify(path.join(repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'))});
`, { mode: 0o755 });
/** every request that conversation's app-server got */
const asked = (cwd, method) => fs.readdirSync(CAP[cwd]).flatMap((f) => fs.readFileSync(path.join(CAP[cwd], f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } })).filter((m) => m.method === method).map((m) => m.params);

// ── a conversation in Codex's own files, for ⑨: the recorded run's first (scripts/fixtures/codex-taken-back-0.177.3.json), with an AGENTS.md before its
// surroundings and a note of a stop behind its first answer, both laid by Codex's own source; the third message opens like that note
const RUN = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, RUN_FILE = Object.keys(RUN)[0], NOTED = /([0-9a-f-]{36})\.jsonl$/.exec(RUN_FILE)[1], NOTE_HEAD = '<turn_aborted> stands in my terminal, what is it?';
{
  const HARNESS = { provenance: { type: 'harness', hook: false } }, out = [], role = (r) => (r.type === 'response_item' && r.payload.type === 'message' ? r.payload.role : ''), textOf = (r) => r.payload.content.map((c) => c.text || '').join('');
  for (const r of RUN[RUN_FILE].map((l) => (typeof l === 'string' ? JSON.parse(l) : l))) {
    const md = role(r) && r.payload.internal_chat_message_metadata_passthrough;
    if (role(r) === 'user' && textOf(r).startsWith('<environment_context>')) { r.payload.content.unshift({ type: 'input_text', text: '# AGENTS.md instructions for /srv/stand-in\n\n<INSTRUCTIONS>\n<b id="vs-note-raw">Indent with tabs.</b>\n</INSTRUCTIONS>' }); md.content_item_kinds.unshift('agents_md.instructions'); md.content_item_metadata.unshift({ provenance: { type: 'agents_md' } }); }
    if (role(r) === 'user' && textOf(r).startsWith('VS-U13')) r.payload.content[0].text = NOTE_HEAD;
    if (role(r) === 'assistant' && textOf(r).startsWith('VS-A12')) r.payload.status = 'incomplete';   // row B-1970: cut off (the value is the service's own word; the run holds none)
    out.push(r);
    if (role(r) === 'assistant' && textOf(r).startsWith('VS-A11')) out.push({ timestamp: r.timestamp, type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '<turn_aborted>\nThe user interrupted the previous turn on purpose. Any running unified exec processes may still be running in the background. If any tools/commands were aborted, they may have partially executed.\n</turn_aborted>' }], internal_chat_message_metadata_passthrough: { turn_id: md.turn_id, content_item_kinds: ['generic.turn_aborted'], content_item_metadata: [HARNESS] } } });
  }
  const day = path.join(home, '.codex', 'sessions', ...RUN_FILE.slice('rollout-'.length, 'rollout-'.length + 10).split('-')); fs.mkdirSync(day, { recursive: true }); fs.writeFileSync(path.join(day, RUN_FILE), out.map((r) => JSON.stringify(r)).join('\n') + '\n');
}

// ── the hub and the browser ──
// no real program of a stand-in's name is in reach of it (r19540): asked before anything is started
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [bin, pathWithout(['codex'])].join(':'), HOME: home, CODEX_CMD: path.join(bin, 'codex'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['codex'], searchPath: HUB_ENV.PATH, roots: [root] });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// VibeSpace's own reminder at the end of an answer is a turn more, and the stand-in repeats it: off here, so the page holds what the scenes send and no more; scene ⑧ switches it on for itself
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), JSON.stringify({ 'agents.stopBookkeepingNudge': false }));
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [];
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws');
const target = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'), 30000, 250);
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
let seq = 0;
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const press = realClicker({ evalJs: ev, cdp }), shots = [];
const shot = async (name) => { if (!SHOTS) return; await sleep(450); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); shots.push(name); };

// ── the page ──
let lang = 'en'; const t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`;
/** the person's message with these words (its answer repeats them: the first one in the page is the person's) */
const MSG = (words) => `([...${VIEW}._messageList.querySelectorAll('.chat-msg')].find((e) => e._rawMsg && e._rawMsg.role === 'user' && e.textContent.includes(${JSON.stringify(words)})))`;
const DLG = () => `([...document.querySelectorAll('.dialog-footer')].map((f) => f.parentElement).find((d) => d && d.getClientRects().length > 0 && d.innerText.includes(${JSON.stringify(t('Rewind to before this message?'))})) || null)`;
const BOX = `${VIEW}._container.querySelector('textarea.chat-input')`, toasts = () => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).join(' | ')`);
/** the list as it is drawn: each message's words, a struck one between ~ */
const drawn = () => ev(`[...${VIEW}._messageList.querySelectorAll('.chat-msg')].filter((e) => e.getClientRects().length > 0 && (e.classList.contains('chat-msg-rewind-notice') || (e._rawMsg && (e._rawMsg.role === 'user' || e._rawMsg.role === 'assistant')))).map((e) => { const s = e.classList.contains('chat-msg-rewind-notice') ? '[' + e.textContent.trim() + ']' : (e._rawMsg.role === 'assistant' ? 'A: ' : '') + e._rawMsg.content.map((c) => c.text || '').join('').replace('working on: ', ''); return e.classList.contains('chat-msg-rewound') ? '~' + s + '~' : s; })`);
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
async function page(width, height, mobile, to) {
  lang = to;
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await ev(`(localStorage.setItem('vibespace.lang', ${JSON.stringify(to)}), window.__before = true)`); await cdp('Page.reload');
  return until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);   // the page after the reload, never the one before
}
const open = async (sid, name, cwd) => { await ev(`(window.__sid = ${JSON.stringify(sid)}, app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(name)}, ${JSON.stringify(cwd)}, { mode: 'chat', backend: 'codex' }), true)`); return until(() => ev(`!!${VIEW} && !!${BOX}`), 20000); };
const type = async (text) => { await ev(`(${BOX}.focus(), true)`); await cdp('Input.insertText', { text }); for (const k of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type: k, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); };
const answered = (words) => until(() => ev(`/working on: ${words}/.test(${VIEW}._messageList.textContent) && !${VIEW}._chatInput?.isStreaming`), 20000);
const over = async (words) => { const at = await ev(`(() => { const m = ${MSG(words)}; if (!m) return null; m.scrollIntoView({ block: 'center' }); const r = m.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`); if (at) await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at }); await sleep(350); };
const door = (words, scroll = 'center') => press(`(${MSG(words)} && ${MSG(words)}.querySelector(':scope > .chat-rewind-btn'))`, { scroll });
/** the list stands at its end, and something is above it (all of a conversation in sight is at its end too) */
const atEnd = async () => await ev(DOWN) <= 1 && await ev(`${VIEW}._messageList.scrollTop`) >= 1;
/** A finger's pull, touch by touch: the browser tool's own gesture (Input.synthesizeScrollGesture) reached a phone's page as a press and its moves, never as a scroll, 8 of 8. The first
 *  15 px of a pull tell the browser that it is one and move nothing; the finger rests before it is lifted, so that nothing rolls on */
const pull = async (at) => {
  const to = (d) => cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y - Math.sign(at.by) * d }] }), far = Math.abs(at.by) + 15;
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] });
  for (let d = 5; d < far; d += 5) { await to(d); await sleep(16); }
  await to(far); await sleep(250); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
/** THE LIST TURNED AS A PERSON TURNS IT, by the wheel over it or a finger on it, from its end until that message stands whole in it, its middle in the lower half, or the list is at its
 *  beginning. A scroll that a script writes is no act of a person's: in its first seconds on the screen a view takes it for its own cards being measured, keeps its pin and goes to
 *  its end once more (at 1.2 s and at 2: chat-view.js _applySuspend), behind an open confirm too. A person's turn ends that and takes the pin off. A turn is 60 px at most, and no
 *  longer than to the middle of the places that will do. The next one waits until the page has HEARD this one, the list has MOVED for it (the call waits for neither) and has
 *  then stood still for eight frames. `stood` = where it rested, `why` = what ended the turning before the message stood there */
const turnTo = async (words, finger = false) => {
  const heard = finger ? 'touchmove' : 'wheel';
  const look = () => ev(`(() => { const l = ${VIEW}._messageList, b = l.getBoundingClientRect(), m = ${MSG(words)}, r = m && m.getBoundingClientRect(); if (!r || !(b.height > 0)) return null;
    const top = r.top - b.top + l.scrollTop, half = top + (r.height - b.height) / 2, whole = top + r.height - b.height, want = Math.max(0, (half + whole) / 2);
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), high: Math.round(b.height), st: l.scrollTop, by: want ? Math.max(-60, Math.min(60, Math.round(want - l.scrollTop))) : -60, there: r.top >= b.top && r.bottom <= b.bottom && (l.scrollTop < 1 || l.scrollTop <= half) }; })()`);
  const rests = (from = null) => ev(`(async () => { const l = ${VIEW}._messageList, from = ${from}, end = performance.now() + 5000, frame = () => new Promise((r) => requestAnimationFrame(r));
    while (from !== null && Math.abs(l.scrollTop - from) < 1) { if (performance.now() > end) return 'a turn did not move the list'; await frame(); }
    for (let still = 0, was = l.scrollTop; still < 8; was = l.scrollTop) { if (performance.now() > end) return 'the list does not come to rest'; await frame(); still = l.scrollTop === was ? still + 1 : 0; } return ''; })()`);
  let why = !await until(look, 10000) ? 'the message is not in the list' : !await until(atEnd, 5000) ? 'the list never stood at its end with something above it' : await rests(), at = await look(), turns = 0;
  for (; !why && at && !at.there && at.by && turns < 60; turns++) {
    await ev(`(window.__turned = false, addEventListener('${heard}', () => { window.__turned = true; }, { once: true, passive: true, capture: true }), true)`);
    if (finger) await pull(at); else await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: at.by });
    if (!await until(() => ev('window.__turned'), 5000, 30)) { why = `the page did not hear the ${heard}`; break; }
    why = await rests(at.st); at = await look();
  }
  return { there: !why && !!at && at.there, turns, stood: at && at.st, high: at && at.high, why, pin: await ev(`${VIEW}._pinned`) };
};
/** the view has been on the screen for longer than that: it looks after itself for the last time at 2 s, and takes a script's scroll for its own cards till 2.8 s */
const past = (ms) => until(() => ev(`Date.now() - ${VIEW}._resumeAt > ${ms}`), 6000);
const standsAt = async () => { await past(2200); return ev(`${VIEW}._messageList.scrollTop`); };
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r));
const frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
const create = async (cwd, reqId) => { ws.send(JSON.stringify({ type: 'create', backend: 'codex', mode: 'chat', cwd, reqId })); const f = await until(() => frames.find((m) => m?.type === 'created' && m.reqId === reqId) || frames.find((m) => m?.type === 'created' && m.cwd === cwd), 20000); return f && f.sessionId; };
const ONE = 'Set up the shop page', TWO = 'Add a basket with a total', THREE = 'Now write tests for it', FOUR = 'Add only the basket icon', WORD = 'See ' + 'a_long_file_name_'.repeat(5), LONG = WORD + ' <i>x</i>', TAGGED = 'Make it <i>slanted</i>';
/** how far below the reader's place the conversation goes on, in px: under 50 the reader is at its end */
const DOWN = `Math.round(${VIEW}._messageList.scrollHeight - ${VIEW}._messageList.scrollTop - ${VIEW}._messageList.clientHeight)`;

try {
  const up = await page(1280, 800, false, 'en'), sid = await create(MAIN, 'cr-main'), opened = up && sid ? await open(sid, 'Shop page', MAIN) : false;
  ok(!!sid && !!opened, 'a Codex conversation begins through the real create path and opens in the page', { up, sid, opened, frames: frames.slice(-3) });

  console.log('① the door, on the person\'s messages');
  let all = true; for (const words of [ONE, TWO, THREE]) { await type(words); all = !!await answered(words) && all; }
  const doors = () => ev(`[...${VIEW}._messageList.querySelectorAll('.chat-msg')].filter((e) => e.querySelector(':scope > .chat-rewind-btn')).map((e) => e._rawMsg.role + ': ' + e._rawMsg.content.map((c) => c.text || '').join(''))`);
  const want = [ONE, TWO, THREE].map((w) => 'user: ' + w), three = await until(async () => { const d = await doors(); return JSON.stringify(d) === JSON.stringify(want) ? d : null; }, 8000);
  ok(all && !!three, 'each of the three carries it, no answer does', await doors());
  await over(TWO);
  const sees = await ev(`(() => { const b = ${MSG(TWO)}.querySelector(':scope > .chat-rewind-btn'), r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { shown: !!hit && b.contains(hit), title: b.title }; })()`);
  ok(sees.shown && sees.title === t('Rewind to here — take this message and everything after it back (files stay as they are)'), 'with the pointer on the message it is drawn, nothing over it, and says what it does', sees);
  await shot('offer-en-1280.png');

  console.log('② what is said before anything is asked');
  const p1 = await door(TWO), dlg = await until(() => ev(`(() => { const d = ${DLG()}; const h = d && [...d.querySelectorAll('.dialog-hint')].map((p) => p.textContent); return d && { hint: h[0], more: h.slice(1), down: ${DOWN}, ok: d.querySelector('.btn-create')?.textContent }; })()`), 10000);
  ok(p1 === true && !!dlg && dlg.hint === t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them. Files on disk are not rolled back: whatever the agent changed stays as it is now.', { n: 2 }) && dlg.more.length === (dlg.down < 50 ? 0 : 1) && dlg.ok === t('Rewind') && asked(MAIN, 'thread/revert').length === 0, 'two turns go, and files on disk stay as they are; Codex is asked nothing yet', { p1, miss: press.lastMiss, dlg });
  await shot('confirm-en-1280.png');

  console.log('③ the press');
  const began = await ev(`${VIEW}._messages.find((m) => m.role === 'user' && m.content.some((c) => c.text === ${JSON.stringify(TWO)})).turnId`), p2 = await press(`(${DLG()} && ${DLG()}.querySelector('.btn-create'))`);
  const back = [ONE, 'A: ' + ONE, `~${TWO}~`, `~A: ${TWO}~`, `~${THREE}~`, `~A: ${THREE}~`, `[${t('↶ Rewound to before your message — {n} messages taken back. Files were not rewound.', { n: 4 })}]`];
  const same = async (list) => !!await until(async () => JSON.stringify(await drawn()) === JSON.stringify(list), 10000), cut = await same(back), box = await ev(`${BOX}.value`), said = asked(MAIN, 'thread/revert');
  ok(p2 === true && said.length === 1 && !!began && said[0].beforeTurnId === began, 'ONE thread/revert, naming the turn that message began', { p2, miss: press.lastMiss, began, said });
  ok(cut && box === TWO, 'it and everything below it are struck, one notice says how many, and its words are back in the empty box', { drawn: await drawn(), box });
  await ev(`(${VIEW}._messageList.scrollTop = ${VIEW}._messageList.scrollHeight, true)`); await shot('taken-back-en-1280.png');
  // the same cut, had this page's press ended with no answer and its connection been gone when it came: the history says it, no op does
  const late = await ev(`(() => { const v = ${VIEW}, m = v._messages.find((x) => x.rewound && x.role === 'user'), b = ${BOX}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); v._rewindLate = { msgId: m.id, text: ${JSON.stringify(TWO)}, granularity: 'turn', until: Date.now() + 60000 };
    v._fullViewReset({ messages: v._messages.slice(), totalCount: v._total, isStreaming: false }); return { box: ${BOX}.value, waits: !!v._rewindLate }; })()`);
  ok(late.box === TWO && late.waits === false && await same(back), 'a page that reads the cut from the history gives the words back too', late);
  await page(1280, 800, false, 'en'); const reopened = await open(sid, 'Shop page', MAIN);
  ok(!!reopened && await same(back), 'the page read again draws the same', await drawn());

  console.log('④ on from there');
  await ev(`(() => { const b = ${BOX}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await type(FOUR); const four = await answered(FOUR), on = [...back, FOUR, 'A: ' + FOUR];
  ok(!!four && await same(on), 'the next message stands below the notice, unstruck', await drawn());
  // a page's own bytes for a chat conversation, while nothing runs: a rewind written by hand, no door asked
  const standing = await ev(`${VIEW}._messages.find((m) => m.role === 'user' && m.content.some((c) => c.text === ${JSON.stringify(FOUR)})).turnId`); ws.send(JSON.stringify({ type: 'input', sessionId: sid, data: JSON.stringify({ type: 'rewind-thread', requestId: 'by-hand', beforeTurnId: standing }) + '\n' }));
  const refused = await until(() => frames.find((f) => f && f.type === 'error' && f.code === 'not-a-terminal' && f.sessionId === sid), 6000); await sleep(700);
  ok(!!standing && !!refused && asked(MAIN, 'thread/revert').length === 1 && await same(on), 'bytes a page writes for the agent program are refused by name: Codex is asked nothing, nothing is struck', { standing, refused, asked: asked(MAIN, 'thread/revert') });
  await type('HOLD-1 a long answer'); await until(() => ev(`!!${VIEW}._chatInput?.isStreaming`), 10000); await over(ONE);
  const p3 = await door(ONE), busy = await until(async () => { const s = await toasts(); return s.includes(t('Stop the current answer first, then rewind.')) ? s : null; }, 8000);
  ok(p3 === true && !!busy && asked(MAIN, 'thread/revert').length === 1 && asked(MAIN, 'turn/interrupt').length === 0, 'while a turn runs: it says what to do first, asks Codex nothing and stops nothing', { p3, miss: press.lastMiss, toasts: await toasts() });

  console.log('⑤ a conversation kept in the older form');
  const old = await create(OLDER, 'cr-older'), CANNOT = 'This conversation is kept in an older form that cannot be rewound. New conversations can be.';
  const there = !!old && await open(old, 'Older one', OLDER); await type(ONE); await answered(ONE); await until(() => ev(`!!${MSG(ONE)}?.querySelector(':scope > .chat-rewind-btn')`), 8000); await over(ONE);
  const p4 = await door(ONE), cannot = await until(async () => { const s = await toasts(); return s.includes(t(CANNOT)) ? s : null; }, 8000);
  ok(!!there && p4 === true && !!cannot && asked(OLDER, 'thread/revert').length === 0, 'the press says that this one cannot be rewound, and that new ones can; Codex is asked nothing', { p4, miss: press.lastMiss, toasts: await toasts() });

  console.log('⑦ one that answers after seconds');
  const late1 = await create(SLOW, 'cr-slow'), far = !!late1 && await open(late1, 'Slow one', SLOW); for (const words of [ONE, TWO]) { await type(words); await answered(words); }
  const rewind = async (words) => { const n = asked(SLOW, 'thread/revert').length, d1 = await door(words); await until(() => ev(`!!${DLG()}`), 10000); const d2 = await press(`(${DLG()} && ${DLG()}.querySelector('.btn-create'))`); return d1 === true && d2 === true && !!await until(() => asked(SLOW, 'thread/revert').length === n + 1, 8000); };
  const out = await rewind(TWO); await type(FOUR);
  const HELD = t('A rewind is on its way — your message was not sent; it is back in the box. Send it after the rewind answers (in {s} s at the latest).', { s: '~' }).split('~')[0];
  const held = await until(async () => { const s = await toasts(); return s.includes(HELD) ? s : null; }, 4500), kept = await ev(`${BOX}.value`), starts = asked(SLOW, 'turn/start').length; await shot('held-en-1280.png');
  ok(far && out && !!held && kept === FOUR && starts === 2, 'a message sent while the rewind is out is not sent: that is said, and its words are back in the box', { far, out, miss: press.lastMiss, toasts: await toasts(), kept, starts });
  const slowBack = [ONE, 'A: ' + ONE, `~${TWO}~`, `~A: ${TWO}~`, `[${t('↶ Rewound to before your message — {n} messages taken back. Files were not rewound.', { n: 2 })}]`], came = await same(slowBack), still = await ev(`${BOX}.value`);
  const both = await until(async () => (await toasts()).includes(t('Rewound — {n} messages taken back. The box already had text, so your earlier words were not put back.', { n: 2 })), 6000);
  ok(came && still === FOUR && !!both, 'the answer comes: what was taken back is struck, and the words in the box stay the ones that were refused', { drawn: await drawn(), still, toasts: await toasts() });
  await ev(`(() => { const b = ${BOX}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await type(FOUR);
  ok(!!await answered(FOUR) && await same([...slowBack, FOUR, 'A: ' + FOUR]) && asked(SLOW, 'turn/start').length === 3, 'then the message goes', await drawn());
  const again = await rewind(FOUR), ENDED = t('The conversation ended before the rewind was answered. To keep the words of the message you pressed, copy them now. Then resume the conversation to see which messages still stand.'); ws.send(JSON.stringify({ type: 'kill', sessionId: late1 }));
  const over7 = await until(async () => { const s = await toasts(); return s.includes(ENDED) ? s : null; }, 20000); await shot('ended-en-1280.png');
  ok(again && !!over7 && !over7.includes(t('The conversation changed meanwhile — nothing was taken back. Try again.')), 'the conversation ended with a rewind out: that is said, never that nothing was taken back', { again, miss: press.lastMiss, toasts: await toasts() });

  console.log('⑧ VibeSpace\'s own reminder after an answer is counted with the answer it follows');
  // the settings as a person puts them, for this scene only: one reminder in a conversation, after the turn that ends next, however short that is. It comes behind a turn that did something, never behind one that only answered
  // (src/stop-nudge.js): the second message's turn runs a command, by the stand-in's own word for it, and lasts 300 ms, so that the command is in the hub's list as the turn ends
  const reminders = (on) => ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'agents.stopBookkeepingNudge': ${on}, 'agents.stopNudgeStaleMinutes': 0 }) }).then((r) => r.status)`), DID = `${TWO} HOLD-CMDEND HOLDMS-300-`;
  const told = await create(TOLD, 'cr-told'), seen8 = !!told && await open(told, 'Reminded one', TOLD); await type(ONE); await answered(ONE);
  const sw = await reminders(true); await type(DID); await answered(DID);
  const its = await until(async () => { const d = (await drawn()).filter((x) => /VibeSpace bookkeeping/.test(x)); return d.length && !await ev(`!!${VIEW}._chatInput?.isStreaming`) ? d : null; }, 15000);
  const swOff = await reminders(false); await type(THREE); await answered(THREE);
  const hintNow = async (words, scroll) => { const p = await door(words, scroll), hs = await until(() => ev(`(() => { const d = ${DLG()}; return d && [...d.querySelectorAll('.dialog-hint')].map((p) => p.textContent); })()`), 10000); return { p, miss: press.lastMiss, h: hs && hs[0], more: hs && hs.slice(1), down: await ev(DOWN) }; };
  /** what the confirm says beside the number to a reader who is not at the end: the newest of the agent's messages still standing, by the page's own list */
  const NEWEST = async () => t('The newest of the agent\'s messages that is taken back: “{text}”', { text: await ev(`${VIEW}._messages.filter((m) => m.role === 'assistant' && !m.rewound && m.content.some((c) => c.text)).at(-1).content.map((c) => c.text || '').join('').trim()`) });
  /** another height of the page, once the list has it and has moved for it: a list that stands at its end goes there again, and would do so behind the scroll of the next press.
   *  A window follows the page's height by its place as parts of the workspace, first noted when the layout is first kept, some 2 s after the last change: noted here, or a window
   *  just opened keeps its height and the whole conversation is in sight. More than 50 px: a line that goes below the list is no other height of the page */
  const tall = async (height) => { const has = () => ev(`${VIEW}._messageList.clientHeight`), was = await has(); await ev(`(() => { const w = ${VIEW}.winInfo; if (!w.gridBounds) app.wm._captureGridBounds(w); return true; })()`); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height, deviceScaleFactor: 1, mobile: false }); await until(async () => Math.abs(await has() - was) > 50, 5000); await until(async () => await ev(DOWN) <= 1, 1500); await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'); };
  const ends8 = async (yes) => { const p = await press(`(${DLG()} && ${DLG()}.querySelector('${yes ? '.btn-create' : '.btn-cancel'}'))`); await until(() => ev(`!${DLG()}`), 5000); return p === true; };
  const NOT = 'Files on disk are not rolled back: whatever the agent changed stays as it is now.', one8 = t('This message and everything after it are taken back — 1 turn. This cannot be undone, and the agent will no longer remember it. ' + NOT), two8 = t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them. ' + NOT, { n: 2 });
  await tall(460); const turned = await turnTo(DID), above = await hintNow(DID, 'nearest'), newest8 = await NEWEST(); await shot('reminder-confirm-en-1280.png'); const stays8 = await standsAt(), shut8 = await ends8(false); await tall(800); const turns8 = asked(TOLD, 'turn/start').length;
  ok(!!seen8 && sw === 200 && swOff === 200 && !!its && its.length === 1 && turns8 === 4 && above.p === true && above.h === two8 && shut8 && asked(TOLD, 'thread/revert').length === 0, 'pressed above it: four turns ran, three of them a person\'s; the confirm says 2 turns, the reminder\'s own is not counted beside the answer it follows', { seen8, sw, swOff, its, turns8, above, shut8 });
  ok(turned.there && turned.turns > 0 && above.down >= 50 && !!above.more && above.more.length === 1 && above.more[0] === newest8 && newest8.includes(THREE), 'the reader turned the wheel and is not at the end: the confirm names the newest message that goes, in one line', { turned, above, newest8 });
  ok(!!above.h && turned.pin === false && Math.abs(stays8 - turned.stood) < 1, 'behind the confirm the list stands where they left it', { turned, stays8, said: above.h });
  const below = await hintNow(THREE), went = await ends8(true), third = await until(async () => { const d = await drawn(); return d.includes(`~${THREE}~`) ? d : null; }, 10000), first8 = asked(TOLD, 'thread/revert');
  ok(below.p === true && below.h === one8 && went && !!third && third.filter((x) => /VibeSpace bookkeeping/.test(x)).every((x) => !x.startsWith('~')) && third.includes(DID) && first8.length === 1, 'pressed below it: 1 turn, and the reminder\'s answer stands with the message above', { below, went, third: third || await drawn(), first8 });
  await ev(`(() => { const b = ${BOX}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  const upper = await hintNow(DID), went2 = await ends8(true), whole = await until(async () => { const d = await drawn(); return d.includes(`~${DID}~`) ? d : null; }, 10000), second8 = asked(TOLD, 'thread/revert');
  ok(upper.p === true && upper.h === one8 && went2 && !!whole && whole.slice(0, 2).join('|') === `${ONE}|A: ${ONE}` && whole.slice(2).every((x) => /^[~[]/.test(x)) && whole.some((x) => x.startsWith('~') && /VibeSpace bookkeeping/.test(x)) && second8.length === 2 && second8[1].beforeTurnId !== second8[0].beforeTurnId, 'then above it: 1 turn, and the reminder\'s answer goes with the message it followed', { upper, went2, whole: whole || await drawn(), second8 });
  await shot('reminder-taken-back-en-1280.png');
  // for the phone below: an answer with one long word, and markup behind it, stands at this conversation's end
  await ev(`(() => { const b = ${BOX}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await type(TAGGED); await answered('Make it slanted'); await type(LONG); const long8 = await answered(WORD);
  // what a person types is text, wherever the page says it again: in its bubble and in the list of messages (the confirm that quotes it: below, on the phone)
  const said8 = await ev(`(() => { const e = ${MSG(TAGGED)}, x = e && e.querySelector('.chat-text'); return x && { text: x.textContent.trim(), tags: x.querySelectorAll('i').length }; })()`);
  const listed8 = await press(`(${VIEW}._messageList.parentElement.querySelector('.chat-minimap-toc-btn'))`), rows8 = await until(() => ev(`(() => { const r = [...document.querySelectorAll('.chat-minimap-toc-text')].map((e) => e.textContent.trim()); return r.some((x) => x.includes('slanted')) ? r : null; })()`), 8000);
  ok(!!said8 && said8.text === TAGGED && said8.tags === 0 && listed8 === true && !!rows8 && rows8.includes(TAGGED), 'a tag a person types stands in its bubble and in the list of messages as it was typed', { said8, listed8, miss: press.lastMiss, rows8 });
  await shot('typed-tag-en-1280.png'); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });

  console.log('⑨ what Codex wrote into a conversation itself');
  const NOTES = `([...(window.app.sessions?.values?.() || [])].findLast((v) => v && v._messageList && typeof v._getSessionIds === 'function' && (v._getSessionIds() || {}).backendSessionId === ${JSON.stringify(NOTED)}))`;
  const cards9 = () => ev(`(() => { const v = ${NOTES}; return v && [...v._messageList.querySelectorAll('.chat-msg')].filter((e) => e.getClientRects().length > 0 && !e.classList.contains('chat-msg-assistant') && (e.classList.contains('chat-msg-user') || e.querySelector(':scope > details > summary.chat-hook-summary'))).map((e) => e.classList.contains('chat-msg-user') ? 'you: ' + e.querySelector('.chat-text').textContent.trim() : 'note: ' + e.querySelector('summary').textContent.trim() + (e.querySelector('details').open ? ' (open)' : '')); })()`);
  const read9 = async () => { await ev(`(app.viewSession(${JSON.stringify(NOTED)}, '/srv/stand-in', 'Recorded one', { backend: 'codex', backendSessionId: ${JSON.stringify(NOTED)} }), true)`);
    const want9 = [`note: ${t('Context added by Codex')}`, 'you: VS-U11 go on', `note: ${t('Turn stopped')}`, 'you: VS-U12 go on', `you: ${NOTE_HEAD}`];   // (a tag in a person's words stands there as they typed it: row B-59eb)
    return until(async () => { const c = await cards9(); return c && c.join('|') === want9.join('|') ? c : null; }, 20000); };
  const cut9 = () => ev(`[...${NOTES}._messageList.querySelectorAll('.chat-msg-assistant')].filter((e) => e.getClientRects().length > 0 && e.querySelector('.chat-text')).map((e) => e.querySelector('.chat-text').textContent.trim() + ' / ' + [...e.querySelectorAll('.chat-cut-off')].filter((x) => x.getClientRects().length > 0).map((x) => x.textContent.trim()).join())`);
  const cutSaid = async () => { const want = ['VS-A11 done / ', `VS-A12 done / ${t('Cut off: the agent stopped before the end of this message')}`, 'VS-A13 done / '], got = await cut9(); ok(JSON.stringify(got) === JSON.stringify(want), 'the answer the program marked as cut off says so under its words, the two others say nothing', { got, want }); };
  const got9 = await read9(); await cutSaid();
  ok(!!got9, 'the surroundings and the AGENTS.md are one grey line, the stop another; the three messages are the person\'s, the one that opens like a note too', await cards9());
  await shot('notes-en-1280.png');
  const press9 = await press(`(${NOTES} && ${NOTES}._messageList.querySelector('summary.chat-hook-summary'))`, { scroll: 'center' }), inside9 = await until(() => ev(`(() => { const d = ${NOTES}._messageList.querySelector('details:has(> summary.chat-hook-summary)'), p = d && d.open && d.querySelector('pre'); return p && p.getClientRects().length > 0 ? { text: p.textContent, raw: !!document.getElementById('vs-note-raw') } : null; })()`), 8000);
  ok(press9 === true && !!inside9 && inside9.text.includes('<b id="vs-note-raw">Indent with tabs.</b>') && inside9.text.includes('<environment_context>') && inside9.raw === false, 'a press on the line shows what Codex wrote, as text: a tag in it is no element of the page', { press9, miss: press.lastMiss, inside9 });
  await shot('notes-open-en-1280.png');

  console.log('⑩ a sentence of the wrapper\'s, by its code');
  const NOT_TAKEN = 'The agent has not taken the narrower permission mode: a turn it begins by itself, for a goal or a queued message, may still run in the one before. A message you send while it is idle runs in the new one.';
  const lines9 = () => ev(`[...${VIEW}._messageList.querySelectorAll('.chat-harness-notice')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent.trim())`), said9 = () => until(async () => { const l = await lines9(); return l.length ? l : null; }, 10000);
  const nine = await create(REFUSES, 'cr-refuses'), seen9 = !!nine && await open(nine, 'One that refuses', REFUSES); await type(ONE); const one9 = await answered(ONE);
  ws.send(JSON.stringify({ type: 'set-permission-mode', sessionId: nine, mode: 'read-only' })); const en9 = await said9();
  ok(!!seen9 && !!one9 && JSON.stringify(en9) === JSON.stringify([t(NOT_TAKEN)]) && asked(REFUSES, 'thread/settings/update').some((p) => p.sandboxPolicy), 'a narrower permission mode the program refuses: one line in the conversation says what that means', { seen9, one9, en9, asked: asked(REFUSES, 'thread/settings/update') });
  await shot('mode-not-taken-en-1280.png');

  console.log('⑤ ⑥ ⑨ ⑩ on a phone, in Chinese');
  const menuOf = async (words, scroll = 'center') => { const p = await press(`(${MSG(words)} && ${MSG(words)}.querySelector('.chat-msg-more'))`, { scroll });
    const row = await until(() => ev(`(() => { const e = [...document.querySelectorAll('.chat-msg-menu > *')].find((x) => x.textContent.includes(${JSON.stringify(t('Rewind to here'))})); if (!e) return null; const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { text: e.textContent, shown: !!hit && e.contains(hit), off: e.getAttribute('aria-disabled') === 'true' || /disabled|\\boff\\b/.test(e.className), cls: e.className }; })()`), 8000);
    return { p, miss: press.lastMiss, row }; };
  const shut = async () => { await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(300); };
  await page(390, 844, true, 'zh'); await open(old, 'Older one', OLDER); const row9 = await menuOf(ONE);
  const p9 = !!row9.row && await press(`([...document.querySelectorAll('.chat-msg-menu > *')].find((x) => x.textContent.includes(${JSON.stringify(t('Rewind to here'))})))`), why9 = await until(async () => { const s = await toasts(); return s.includes(t(CANNOT)) ? s : null; }, 8000);
  ok(row9.p === true && !!row9.row && row9.row.shown && !row9.row.off && row9.row.text.trim() === t('Rewind to here') && p9 === true && !!why9 && asked(OLDER, 'thread/revert').length === 0, 'the older one: the row in the message\'s menu can be pressed, and the press says why it cannot be rewound; Codex is asked nothing', { row9, p9, miss: press.lastMiss, toasts: await toasts() });
  await shot('older-zh-390.png'); await shut();
  // far up on a phone, by a finger in the first seconds of the window: the confirm names the newest message that goes
  await page(390, 560, true, 'zh'); await open(told, 'Reminded one', TOLD); const turnedFar = await turnTo(ONE, true), upFar = await menuOf(ONE, 'nearest');
  const pf = !!upFar.row && await press(`([...document.querySelectorAll('.chat-msg-menu > *')].find((x) => x.textContent.includes(${JSON.stringify(t('Rewind to here'))})))`), farDlg = await until(() => ev(`(() => { const d = ${DLG()}; if (!d) return null; const h = [...d.querySelectorAll('.dialog-hint')], b = d.querySelector('.dialog-body'), wide = () => !b || b.scrollWidth > b.clientWidth + 1, is = wide();
    h.at(-1).style.overflowWrap = 'normal'; const unbroken = wide(); h.at(-1).style.overflowWrap = ''; return { hints: h.map((p) => p.textContent), wide: is, unbroken, down: ${DOWN} }; })()`), 10000), newestFar = await NEWEST();
  ok(turnedFar.there && turnedFar.turns > 0 && turnedFar.pin === false && pf === true && !!long8 && !!farDlg && farDlg.down >= 50 && farDlg.hints.length === 2 && farDlg.hints[1] === newestFar && newestFar.includes(LONG), 'far up, by a finger: the confirm names the newest message that goes, in Chinese, and the markup in it stands there as text', { turnedFar, upFar, pf, long8, miss: press.lastMiss, farDlg, newestFar });
  ok(!!farDlg && farDlg.wide === false && farDlg.unbroken === true, 'its long word is broken inside the dialog (left whole, it would run out of it)', farDlg);
  await shot('confirm-far-up-zh-390.png'); const staysFar = await standsAt(), openFar = await ev(`!!${DLG()}`);
  ok(!!farDlg && openFar && turnedFar.pin === false && Math.abs(staysFar - turnedFar.stood) < 1, 'behind that confirm the list stands where the finger left it, in a window just opened too', { turnedFar, staysFar, openFar }); await ends8(false);
  await page(390, 844, true, 'zh'); await open(sid, 'Shop page', MAIN);
  const zhBack = [...on.slice(0, 6), `[${t('↶ Rewound to before your message — {n} messages taken back. Files were not rewound.', { n: 4 })}]`, FOUR, 'A: ' + FOUR], zhSame = !!await until(async () => JSON.stringify((await drawn()).slice(0, zhBack.length)) === JSON.stringify(zhBack), 10000);
  ok(zhSame, 'what was taken back is struck there too, the notice in Chinese', await drawn());
  await ev(`(document.querySelector('.chat-msg-rewind-notice')?.scrollIntoView({ block: 'center' }), true)`); await shot('taken-back-zh-390.png');
  const live = await menuOf(FOUR);
  ok(live.p === true && !!live.row && live.row.shown && !live.row.off && live.row.text.trim() === t('Rewind to here'), 'and the row stands in the menu of a message that can be gone back to', live);
  await shot('offer-zh-390.png');
  const got9zh = await read9(); ok(!!got9zh, '⑨ on the phone: the same two lines, in Chinese', await cards9()); await cutSaid(); await shot('notes-zh-390.png');
  await shut(); await page(390, 844, true, 'zh'); await open(nine, 'One that refuses', REFUSES); const zh9 = await said9();
  ok(t(NOT_TAKEN) !== NOT_TAKEN && JSON.stringify(zh9) === JSON.stringify([t(NOT_TAKEN)]), 'the wrapper\'s sentence is read there in Chinese', zh9);
  await shot('mode-not-taken-zh-390.png');
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
