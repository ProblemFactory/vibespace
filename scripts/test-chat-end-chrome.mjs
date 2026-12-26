#!/usr/bin/env node
// A VIEW THAT STANDS AT ITS END STAYS AT ITS END — seen in a real page (row B-7b3d; the rule's fast twin: scripts/test-chat-end.mjs).
//
// A throwaway hub in a worktree (the tree's src/ + public/), ONE live chat behind the REAL chat-wrapper over a stand-in `claude`; headless
// Chrome, the message typed key by key into the composer and sent. At the desk (1280 × 900) and at a phone's size (390 × 844, touch).
// EVERY PAINTED FRAME IS READ (the kit's `start` / `stop`): how far the list stands short of its end, before the paint. So «in the same
// frame» is measured, never «soon after».
//   ① FIVE LINES TYPED: the box grows line by line, the list loses as much; the last card stays in view at every frame
//   ② SENT: the box is one line again, the answer comes, the running line comes and goes with it
//   ③ THE RUNNING LINE ALONE comes and goes (a turn nobody typed)
//   ④ THE STOP THAT FAILS: the hub's own frame, handed to the page as its socket hands one: the line it is said in is ON THE SCREEN
//   ⑤ THE BOX AROUND IT LOSES 240 px (the window's own height; at the phone the page's, as where a browser makes the page smaller for its keyboard: no phone was measured); and gone and back, 60 px a frame; and 60 px less in the
//     very frame a scroll of the browser's own is told. Its red: the view's scroll handler without the keeper's word, which takes the pin off
//   ⑥ WHO READS STAYS, to the pixel, through three lines typed and a line of the page's own: 30 px above the end (still «following»: the pin
//     holds up to 50) and 400 px above; one whom a taller box brought to the end; at a card opened by hand, the last one;
//     where a jump has landed (once its own settling is over; during it the landing's own hold is judged beside today's page)
//   ⑦ ONE NOTCH UP WHILE THE BOX GROWS, a line in every frame before it and at its first three events (a wheel at the desk, a finger at the phone; both
//     begin by a pixel, as a trackpad's do): the notch stays. Its red: the same page, the view's word about the person's hand taken out
//   ⑧ A HIDDEN WINDOW DOES NOTHING, and stands at its end when it is shown again: minimized; behind another tab of its group; on another desktop
//   ⑨ NO OBSERVER IS LEFT BEHIND: every observer of the page is counted at its constructor; through a tab group and another desktop the list has as many
//     as before, and a closed view's list has as many as today's page leaves
//   ⑩ WITH THE KEPT PLACE OF A READER (src/lib/chat-place.js) IN ONE VIEW, over a window drawn anew by the hub's own answer: the pin says who has the word. Off: the
//     card they read stands where it stood, the box smaller in that very task, lines typed over the landing, the window hidden meanwhile (so too a question they were
//     answering in it, half typed), and where the new list ends right under it. On: the end, also for who stands 30 px above it (that much the page did before, too), and where the pin came back by itself
//     a second after a landing: its second hold does not pull the view up again. Its reds: a landing that leaves the pin on; a second hold that is not told of it
// THE RED: a second bundle out of a copy of src/, by a string-exact marker: `today` (the page as it was: no keeper) must fall short in ① ③ ④ ⑤.
// Its numbers are printed beside the cured page's, and by whom the page's own follow was asked meanwhile.
// --shots <dir> (or VS_UI_SHOTS_DIR): end-<desk|phone>-<typed|stop>-<before|after>.png. Requires google-chrome (SKIP without).
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // a changed client is built as the product builds its own
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: the browser starts through THE ONE SCRUB, with a temp folder of its own
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-chat-end-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// THE BOUNDS, each named after its mechanism
const BOOT_MS = 120000;     // the throwaway hub answers /api/home (hub.ready's own default)
const APP_MS = 30000;       // the page's app object after a load
const TURN_MS = 30000;      // a message's own card and the stand-in's answer
const STILL_MS = 6000;      // the list read the same twice, 250 ms apart
const EXIT_MS = 5000;       // chrome's exit after its kill
const AT_END = 2;           // «at the end»: src/lib/chat-end.js AT_END_PX (a scaled screen's scrollTop is a fraction)
const SHORT = 20;           // a red: more than a line of the box out of view

const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : J(e)).slice(0, 1600) : ''}`); } return c; };

// ── THE CURES, taken out by string-exact edits (the red copies): [file, the cure's text, what stands without it] ──
const VIEW_JS = 'src/lib/chat-view.js';
const KEEPER = [VIEW_JS, 'this._endKeeper = keepEnd(this._messageList, {', "window.__endCtl = 'keeper reverted'; this._endKeeper = ((list, o) => ({ line: (f) => f(), stays: () => false, dispose() {}, o }))(this._messageList, {"];
const BUILDS = { cured: [], today: [KEEPER] };

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('chat-end-chrome'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile'), fakeHome = path.join(root, 'home'), CWD = path.join(fakeHome, 'work'), copies = path.join(root, 'copies');
const chromeTmp = path.join(root, 'chrome-tmp'), FAKE_BIN = path.join(root, 'bin');
fs.mkdirSync(chromeTmp, { recursive: true, mode: 0o700 });
for (const d of [chromeHome, profile, CWD, copies, FAKE_BIN, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
const SID = crypto.randomUUID();   // a real CLI's conversation id; no transcript is written anywhere

// THE STAND-IN CLAUDE: «PLAY» = twenty paragraphs, a call after each (a text record right behind another is one card: the hub's streaming rule); «CARD» = a paragraph and a file of forty lines written behind it (no run folds a Write);
// «ASK <name>» = a question that stays open till its card is answered, and twelve paragraphs with their calls behind it, all by that name; anything else is answered with one line, 700 ms later (the running line stands meanwhile)
const STUB = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(STUB, `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = ${J(SID)}, MODEL = 'claude-fable-5', usage = { input_tokens: 1, output_tokens: 1 };
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
let n = 0;
const said = (content, stop) => out({ type: 'assistant', message: { id: 'msg_ce_' + (++n), type: 'message', role: 'assistant', model: MODEL, content, stop_reason: stop || null, usage }, session_id: SID, uuid: 'ce-a-' + n });
const result = () => out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage });
const THREE = [['Read', { file_path: '/work/room.js' }], ['Grep', { pattern: 'spawn', path: '/work' }], ['Bash', { command: 'ls /work', description: 'List' }]];
const calls = (list) => { for (const [name, input] of list) {
  const id = 'toolu_ce_' + (++n); said([{ type: 'tool_use', id, name, input }], 'tool_use');
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok\\nok\\nok\\nok' }] }, session_id: SID, uuid: 'ce-u-' + n }); } };
out({ type: 'system', subtype: 'init', session_id: SID, model: MODEL, cwd: process.cwd(), tools: ['Bash'], mcp_servers: [], permissionMode: 'default', claude_code_version: '2.1.281', apiKeySource: 'none' });
let buf = '', turn = 0;
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m) take(m, line); } });
process.stdin.on('end', () => process.exit(0));
function take(m, line) {
  if (m.type === 'control_request') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); return; }
  const answered = m.type === 'control_response' && /^ask-ce-(\\w+)$/.exec(m.response && m.response.request_id);
  if (answered) { const by = answered[1]; out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_ce_ask_' + by, content: 'answered' }] }, session_id: SID, uuid: 'ce-u-ask-' + by }); said([{ type: 'text', text: 'ASK-DONE ' + by + '.' }], 'end_turn'); result(); return; }
  if (m.type !== 'user') return;
  const k = ++turn;
  setTimeout(() => {
    if (/\\bPLAY\\b/.test(line)) { for (let i = 0; i < 20; i++) { said([{ type: 'text', text: 'Paragraph ' + i + ': ' + 'The numbers in the draft were checked against the table. '.repeat(3) }]); calls(THREE.slice(i % 3, i % 3 + 1)); } said([{ type: 'text', text: 'PLAY-DONE, all of it.' }], 'end_turn'); }
    else if (/\\bCARD\\b/.test(line)) { said([{ type: 'text', text: 'CARD-SAID: the file is written below.' }]); calls([['Write', { file_path: '/work/forty.js', content: Array.from({ length: 40 }, (_, i) => 'const row' + i + ' = ' + i + ';').join('\\n') }]]); }
    else if (/\\bASK \\w/.test(line)) { const by = /\\bASK (\\w+)/.exec(line)[1], input = { questions: [{ question: 'Which of the two?', header: 'Pick', multiSelect: false, options: [{ label: 'One', description: 'the first' }, { label: 'Two', description: 'the second' }] }] };
      said([{ type: 'tool_use', id: 'toolu_ce_ask_' + by, name: 'AskUserQuestion', input }], 'tool_use'); out({ type: 'control_request', request_id: 'ask-ce-' + by, request: { subtype: 'can_use_tool', tool_name: 'AskUserQuestion', input, tool_use_id: 'toolu_ce_ask_' + by } });
      for (let i = 0; i < 12; i++) said([{ type: 'text', text: 'ASK-BEHIND ' + by + ' ' + i + ': ' + 'What was written while the question waited. '.repeat(3) }]), calls(THREE.slice(i % 3, i % 3 + 1)); return; }
    else said([{ type: 'text', text: 'ack ' + k + '.' }], 'end_turn');
    result();
  }, 700);
}
`, { mode: 0o755 });

// ── the throwaway server in a worktree (the tree's src/ + public/; the copy list ends with server.js: test-fixture-isolation reads it there) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const BUNDLES = {};
for (const name of Object.keys(BUILDS)) {
  const was = new Map();
  for (const [file, cure, without] of BUILDS[name]) {
    const abs = path.join(wt, file), text = fs.readFileSync(abs, 'utf8');
    if (!was.has(abs)) was.set(abs, text);
    const n = text.split(cure).length - 1;
    if (n !== 1) check(`ANCHOR (${file}): the cure's text ${J(cure.slice(0, 80))} — found ${n} times, one meant: the copy is not the control it says`, false);
    fs.writeFileSync(abs, text.replace(cure, () => without));
  }
  BUNDLES[name] = path.join(copies, `${name}.js`);
  buildClientBundle({ repo, root: wt, outFile: BUNDLES[name] });
  for (const [abs, text] of was) fs.writeFileSync(abs, text);
}
fs.copyFileSync(BUNDLES.cured, path.join(wt, 'public/bundle.js'));
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: STUB, PATH: FAKE_BIN + ':' + (process.env.PATH || ''), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });

let chrome = null, target = null, sock = null, ctl = null, cleaned = false;
const pend = new Map();
const cleanup = () => { if (cleaned) return; cleaned = true; try { ctl && ctl.close(); } catch { } try { sock && sock.close(); } catch { } try { chrome && chrome.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
armWatchdog({ capMs: 540e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });

// ── the page's own reads (installed after each load) ──
// A PAINTED FRAME: a ResizeObserver that has just begun to watch is told after the frame's callbacks and its layout, before its paint, and after every
// observer made before it (the keeper's among them)
const kitOf = (S0) => `window.__ce = {
  view() { const all = window.app && window.app.sessions && typeof window.app.sessions.values === 'function' ? [...window.app.sessions.values()] : [];
    return all.find((v) => v && v.sessionId === ${J(S0)} && v._messageList && v._chatInput && v._chatInput._textarea) || null; },
  win() { const v = this.view(); return window.app.wm.windows.get([...window.app.sessions].find(([, x]) => x === v)[0]); },
  geo() { const v = this.view(), l = v._messageList; return { st: l.scrollTop, sh: l.scrollHeight, ch: l.clientHeight, gap: Math.round((l.scrollHeight - l.scrollTop - l.clientHeight) * 100) / 100, pin: !!v._pinned, box: v._chatInput._textarea.offsetHeight }; },
  start(card = null) { const l = this.view()._messageList, g0 = this.geo(), o = this.o = { card, off: 0, lost: 0, frames: 0, worst: 0, at: null, stMin: g0.st, stMax: g0.st, chMin: g0.ch, chMax: g0.ch, kept: 0, asked: [], moves: [], on: true, from: g0 };
    const names = (n) => String(new Error().stack).split('\\n').slice(3, 3 + n).map((x) => (x.match(/at (?:async )?([^ ]+) /) || [, '·'])[1].replace(/^.*\\./, '')).join(' < ');
    const v = this.view(), keep = v._keepAtEnd, follow = v._forceScrollToBottom; v._keepAtEnd = () => { o.kept++; keep.call(v); };
    v._forceScrollToBottom = () => { const by = names(4); if (!o.asked.includes(by)) o.asked.push(by); follow.call(v); };
    // who writes the list's scroll: a painted move with no writer before it is the browser's own (its anchoring)
    const P = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'); let by = [], last = g0;
    Object.defineProperty(l, 'scrollTop', { configurable: true, get() { return P.get.call(this); }, set(x) { by.push(names(3)); P.set.call(this, x); } });
    const look = () => { if (o.on) requestAnimationFrame(() => { if (o.on) ro.observe(l); }); };
    const ro = new ResizeObserver(() => { ro.disconnect(); if (!o.on) return; const g = this.geo(); o.frames++; if (g.gap > o.worst) { o.worst = g.gap; o.at = { ...g, frame: o.frames }; }
      if (o.card) { const c = this.card(o.card.id); if (c) o.off = Math.max(o.off, Math.round(Math.abs(c.top - o.card.top) * 100) / 100); else o.lost++; }
      if ((Math.abs(g.st - last.st) >= 1 || g.sh !== last.sh) && o.moves.length < 24) o.moves.push(o.frames + ': ' + last.st + ' → ' + g.st + ', ' + g.sh + ' high, box ' + g.ch + ', by ' + (by.join(' + ') || 'the browser')); last = g; by = [];
      o.stMin = Math.min(o.stMin, g.st); o.stMax = Math.max(o.stMax, g.st); o.chMin = Math.min(o.chMin, g.ch); o.chMax = Math.max(o.chMax, g.ch); look(); });
    look(); return true; },
  stop() { const o = this.o; o.on = false; delete this.view()._keepAtEnd; delete this.view()._forceScrollToBottom; delete this.view()._messageList.scrollTop; const { on, ...r } = o; return { ...r, now: this.geo() }; },
  landed() { const v = this.view(); return !v._fsbActive && !v._programmaticScroll && !(Date.now() - (v._lastJumpAt || 0) < 1500) && !(Date.now() - (v._resumeAt || 0) < 3000); },   // the resume's own re-tail is a series of 2.8 s
  frames(n) { return new Promise((r) => { let i = 0; const f = () => (++i >= n ? r(true) : requestAnimationFrame(f)); requestAnimationFrame(f); }); },
  card(id) { const l = this.view()._messageList, st = l.scrollTop, e = [...l.children].find((x) => x.dataset && x.dataset.msgId && x.offsetHeight > 0 && (id ? x.dataset.msgId === id : x.offsetTop + x.offsetHeight > st)); return e ? { id: e.dataset.msgId, top: Math.round((e.offsetTop - st) * 100) / 100 } : null; },
  // drawn anew by the product's own road for a view that missed an operation: it asks the hub again and draws the answer; then() runs in the very task of the redraw
  anew(then) { const v = this.view(), draw = v._fullViewReset; return new Promise((r) => { const late = setTimeout(() => { delete v._fullViewReset; r(false); }, 20000);
    v._fullViewReset = (m) => { delete v._fullViewReset; clearTimeout(late); draw.call(v, m); if (then) then(v); r(true); }; v._seqPoisoned = true; v._reattach(); }); },
  // the landing about to be made begins with the pin on, as where its page was asked for from a view at its end; after: …and has it on again as it ends
  pinned(after) { const v = this.view(), land = v._landPlace; v._landPlace = (...a) => { delete v._landPlace; v._pinned = true; const got = land.apply(v, a); if (after) v._pinned = true; return got; }; },
  // A PIN THAT CAME BACK BEFORE THE SECOND HOLD of a landing (chat-place.js _estimatesBack, 1.6 s after it), called in the landing's own task: as its mute ends the box grows by tall(), the browser cuts the scroll, the view's
  // own handler pins. The hold begins; 50 ms later the box gets smaller by small(), and the frames are counted from there. blind: the hold begins as if the pin were off
  second(tall, small, blind) { const v = this.view(), hold = v._estimatesBack; return new Promise((r) => {
    const late = setTimeout(() => { delete v._estimatesBack; r({ late: true }); }, 8000), grown = () => { if (v._programmaticScroll) requestAnimationFrame(grown); else tall(); };
    v._estimatesBack = (...a) => { delete v._estimatesBack; clearTimeout(late); const pin = v._pinned; if (blind) v._pinned = false; hold.apply(v, a); if (blind) v._pinned = pin;
      setTimeout(() => { Object.assign(this.o, { frames: 0, worst: 0, at: null, kept: 0, moves: [] }); small(); r({ pin }); }, 50); };
    requestAnimationFrame(grown); }); },
  settled() { const v = this.view(); return !v._owedPlace && !v._picture && !(v._placeLanded && Date.now() < v._placeLanded.until) && this.landed(); },
  sees(w) { const l = this.view()._messageList, e = [...l.children].filter((x) => x.offsetHeight > 0 && x.textContent.includes(w)).pop(); if (!e) return { drawn: false, inView: false }; const a = e.getBoundingClientRect(), b = l.getBoundingClientRect();
    return { drawn: true, inView: a.top >= b.top - 1 && a.bottom <= b.bottom + 1, below: Math.round(a.bottom - b.bottom) }; },
  text() { return this.view()._messageList.textContent; },
}; true`;

// EVERY OBSERVER OF THE PAGE, counted from its first script on: `__on(el)` = how many of each kind watch `el` now
const COUNT = `(() => { const live = new Map(); for (const K of ['ResizeObserver', 'MutationObserver']) { const B = window[K];
  window[K] = class extends B { observe(el, o) { const s = live.get(this) || { K, els: new Set() }; live.set(this, s); s.els.add(el); return super.observe(el, o); }
    unobserve(el) { live.get(this)?.els.delete(el); return super.unobserve(el); } disconnect() { live.delete(this); return super.disconnect(); } }; }
  window.__on = (el) => { const n = { ResizeObserver: 0, MutationObserver: 0 }; for (const s of live.values()) if (s.els.has(el)) n[s.K]++; return [n.ResizeObserver, n.MutationObserver]; }; })()`;

const shots = [], rows = [];
try {
  ({ child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
    '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, 'about:blank'], { env: driverEnv(process.env, { roots: [root], home: chromeHome, tmp: chromeTmp, runnerNames: false }), suite: 'test-chat-end-chrome' }));
  if (!target) throw new Error('chrome never exposed a CDP page target');
  check('the throwaway hub answered (hub.ready)', await hub.ready({ ms: BOOT_MS }), hub.log().slice(-600));
  const WebSocket = require('ws');
  ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  let created = null;
  ctl.on('message', (d) => { if (d.length > 65536) return; try { const m = JSON.parse(String(d)); if ((m.type === 'created' || m.type === 'error') && m.reqId === 'c0') created = m; } catch { } });
  await new Promise((r, j) => { ctl.on('open', r); ctl.on('error', j); });
  ctl.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'c0', name: 'chat end', cols: 80, rows: 24 }));
  for (const t0 = Date.now(); !created && Date.now() - t0 < TURN_MS;) await sleep(100);
  if (!created || created.type !== 'created') throw new Error('the conversation was not created: ' + J(created).slice(0, 400));
  const S0 = created.sessionId;

  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
  let seq = 0; const pageErrors = [];
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch { } }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 40000);
    pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); });
    sock.send(J({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const press = stillPresser({ evalJs, cdp });   // THE still door
  const waitFor = async (expr, ms, every = 150) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(every); } try { return !!(await evalJs(expr)); } catch { return false; } };
  const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name + '.png'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };
  const geo = () => evalJs('window.__ce.geo()');
  const still = async () => { let a = await geo(); for (const t0 = Date.now(); Date.now() - t0 < STILL_MS;) { await sleep(250); const b = await geo(); if (J(a) === J(b)) return b; a = b; } return { ...a, moving: true }; };

  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('vibespace.lang', 'en')}catch{}" });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: COUNT });
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });

  const SIZES = { desk: { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } };
  let played = false;
  const openPage = async (name, size) => {
    await cdp('Emulation.setDeviceMetricsOverride', SIZES[size]);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: size === 'phone' });
    fs.copyFileSync(BUNDLES[name], path.join(wt, 'public/bundle.js'));
    await evalJs('(window.__ceGone = 1, true)').catch(() => false);
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?c=${name}-${size}` });
    if (!await waitFor('!window.__ceGone && !!(window.app && window.app.ready && typeof window.app.attachSession === "function")', APP_MS)) return { up: false, why: 'the app never booted' };
    await evalJs('Promise.resolve(window.app.ready).then(() => true)');
    await evalJs(kitOf(S0));
    await waitFor('!!window.__ce.view()', 2000);   // the saved layout may open the window by itself
    await evalJs(`(window.__ce.view() || window.app.attachSession(${J(S0)}, 'chat end', ${J(CWD)}, { mode: 'chat', backend: 'claude' }), true)`);
    const seen = async (why) => ({ up: false, why, page: await evalJs(`(() => { const v = window.__ce.view(); return { views: window.app.sessions.size, view: !!v, rows: v ? v._messageList.childElementCount : 0, text: v ? window.__ce.text().slice(0, 300) : document.body.innerText.slice(0, 300) }; })()`).catch((e) => String(e.message)), hub: hub.log().slice(-900) });
    if (!await waitFor('!!window.__ce.view()', TURN_MS)) return seen('no view of the conversation');
    if (!played) { played = true; await sleep(500); ctl.send(J({ type: 'chat-input', sessionId: S0, text: 'PLAY the long answer' })); }
    if (!await waitFor('window.__ce.view()._messageList.childElementCount > 5 && /PLAY-DONE/.test(window.__ce.text())', TURN_MS)) return seen('the conversation was not drawn');
    if (size === 'desk') await evalJs(`(() => { const w = window.__ce.win(), b = document.getElementById('workspace').getBoundingClientRect(), s = w.element.style; s.left = '0px'; s.top = '0px'; s.width = b.width + 'px'; s.height = b.height + 'px'; if (w.onResize) w.onResize(); return true; })()`);
    await still();
    const served = await evalJs(`fetch([...document.scripts].map((s) => s.src).find((s) => /bundle\\.js/.test(s)) || '/bundle.js').then((r) => r.text()).then((x) => ['keeper reverted'].filter((k) => x.includes(k)))`);
    return { up: true, served };
  };
  /** back at the live end, the box empty, still: by the scroll alone where the window holds the tail (a jump there draws the cards anew and follows for a while). THEN
   *  UP UNTIL IT IS SEEN, AND DOWN AGAIN: a scroll the browser cut when the box got taller (the window drawn large, the lines just deleted) it puts back by itself when the box is
   *  smaller again (Chrome 159: all of it, 60 of 60 and 240 of 240 px), and neither page would have anything to answer. A scroll up is taken off what it still means to put back,
   *  and only the rest moves the list: 9 px up left 31 of 40 (hosted, 2.369.459: a hand at rest, nothing short under it). So 60 px at a time, twelve times at most, until 40 px lie below it.
   *  THE WAY DOWN IS THE PERSON'S, stamped as a wheel or a finger stamps it: ⑥ leaves readers whom a taller box brought to the end, the keeper takes them for readers until
   *  an act of theirs, and a bare write of scrollTop is none. Their hand is off the list again when this answers */
  const toEnd = async () => { await evalJs(`(() => { const v = window.__ce.view(), t = v._chatInput._textarea; if (t.value) { t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } if (v._windowEnd >= v._total) { v._messageList.scrollTop = 1e9; v._setPinned(true, 'suite'); return true; } return Promise.resolve(v.jumpToBottom()).then(() => true); })()`); const there = () => waitFor('window.__ce.geo().pin && window.__ce.geo().gap < 1 && window.__ce.landed()', TURN_MS);
    await there(); await evalJs('(async () => { const l = window.__ce.view()._messageList; for (let i = 0; i < 12 && window.__ce.geo().gap < 40; i++) { l.scrollTop -= 60; await window.__ce.frames(3); } const up = Math.round(window.__ce.geo().gap); window.__ce.view()._notePositioning("suite"); l.scrollTop = 1e9; await window.__ce.frames(3); return up; })()').then((up) => { if (up < 40) console.log(`  (on the way back only ${up} px came to lie below the list: the next scene may have no question)`); }); await there(); await waitFor('!window.__ce.view()._handOnList()', 5000); return still(); };
  const enter = async (mod) => { const k = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers: mod }; await cdp('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', ...k }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...k }); };
  /** `n` lines typed: each a few words, then Shift+Enter; two frames after every key, as a person's keys leave */
  const type = async (n) => { await evalJs('(window.__ce.view()._chatInput._textarea.focus({ preventScroll: true }), true)');
    for (let i = 1; i <= n; i++) { for (const w of [`line ${i} of`, ' the message', ' I am writing']) { await cdp('Input.insertText', { text: w }); await evalJs('window.__ce.frames(2)'); } if (i < n) { await enter(8); await evalJs('window.__ce.frames(2)'); } } };
  const START = (card = null) => evalJs(`window.__ce.start(${J(card)})`), STOP = () => evalJs('window.__ce.frames(8).then(() => window.__ce.stop())');
  const stopFails = () => evalJs(`(window.app.ws.heard({ type: 'error', scope: 'action', code: 'stop-undelivered', sessionId: ${J(S0)}, error: 'x', message: 'x' }), true)`);
  const SAID = 'Stop did not reach the agent';
  const row = (size, build, leg, o) => { rows.push({ size, build, leg, worst: o.worst, end: o.now.gap, frames: o.frames, ch: [o.from.ch, o.now.ch], kept: o.kept, asked: o.asked, own: o.moves.filter((x) => / by the browser$/.test(x)).length }); return o; };

  /** ①–⑤ on one page: the same acts on every build; the verdicts are the caller's */
  const scenes = async (size, build, only = null) => {
    const R = {}, want = (k) => !only || only.includes(k), leg = (k, o) => { R[k] = row(size, build, k, o); };
    if (want('typed')) {
      await toEnd(); await START(); await type(5); leg('typed', await STOP());
      await shot(`end-${size}-typed-${build === 'cured' ? 'after' : 'before'}`);
      if (want('sent')) {
        const acks = (await evalJs("(window.__ce.text().match(/ack \\d+\\./g) || []).length"));
        await evalJs('(window.__ce.view()._messageList.scrollTop = 1e9, window.__ce.frames(4))'); await START();   // from its end on every page: what the lines took is ①'s
        if (size === 'desk') await enter(0); else R.pressed = await press('JS:(window.__ce.view()._container.querySelector(".chat-send-btn"))', { touch: true });
        R.answered = await waitFor(`(window.__ce.text().match(/ack \\d+\\./g) || []).length > ${acks} && !window.__ce.view()._typingSince`, TURN_MS);
        await evalJs('window.__ce.frames(12)'); leg('sent', await STOP());
      }
    }
    if (want('line')) { await toEnd(); await START(); await evalJs('(window.__ce.view()._showTyping(), window.__ce.frames(4))'); R.lineUp = await geo(); await evalJs('(window.__ce.view()._hideTyping(), window.__ce.frames(4))'); leg('line', await STOP()); }
    if (want('stop')) {
      await toEnd(); await evalJs('(window.__ce.view()._showTyping(), window.__ce.frames(4))');
      if (build !== 'cured') { await evalJs('(window.__ce.view()._messageList.scrollTop = 1e9, window.__ce.frames(4))'); }   // the red is this line's alone: the running line's own loss is ③'s
      await START(); await stopFails(); leg('stop', await STOP()); R.seen = await evalJs(`window.__ce.sees(${J(SAID)})`);
      await shot(`end-${size}-stop-${build === 'cured' ? 'after' : 'before'}`);
      await evalJs('(window.__ce.view()._hideTyping(), true)');
    }
    if (want('less')) {
      await toEnd(); await START();
      if (size === 'phone') await cdp('Emulation.setDeviceMetricsOverride', { ...SIZES.phone, height: SIZES.phone.height - 240 });
      else await evalJs("(() => { const w = window.__ce.win(), s = w.element.style; s.height = (w.element.offsetHeight - 240) + 'px'; if (w.onResize) w.onResize(); return true; })()");
      await waitFor(`window.__ce.geo().ch < ${(await evalJs('window.__ce.o.from.ch'))} - 150`, 5000); leg('less', await STOP());
      if (size === 'phone') await cdp('Emulation.setDeviceMetricsOverride', SIZES.phone);
      else await evalJs("(() => { const w = window.__ce.win(), s = w.element.style; s.height = (w.element.offsetHeight + 240) + 'px'; if (w.onResize) w.onResize(); return true; })()");
      await still();
    }
    return R;
  };
  /** ⑧ ⑨ at the desk: the window behind another tab, on another desktop, closed; how many observers its list has after each, and how often the keeper wrote */
  const moves = async () => {
    const R = { on: [] }, on = async () => { R.on.push(await evalJs('window.__on(window.__ce.list)')); };
    const hidden = async (k) => { await waitFor('!!window.__ce.view()._suspended', 5000); await evalJs('(() => { const v = window.__ce.view(); window.__ce.keeps = 0; const f = v._keepAtEnd; v._keepAtEnd = () => { window.__ce.keeps++; f.call(v); }; return true; })()'); await stopFails(); await evalJs('window.__ce.frames(6)');
      R[k] = { hid: await evalJs('({ keeps: window.__ce.keeps, suspended: !!window.__ce.view()._suspended })') }; await evalJs('(delete window.__ce.view()._keepAtEnd, true)'); await on(); };
    const shown = async (k) => { await waitFor('!window.__ce.view()._suspended && window.__ce.geo().ch > 0 && window.__ce.geo().gap < 1', 5000); R[k].back = await still(); await on(); };
    await toEnd(); await evalJs('(window.__ce.list = window.__ce.view()._messageList, true)'); await on();
    await evalJs("(() => { const wm = window.app.wm, a = window.__ce.win(), b = wm.createWindow({ title: 'Beside', type: 'files', x: 20, y: 20, width: 500, height: 400 }); window.__ce.beside = b.id; wm.createTabChain(a, b); return true; })()");
    await hidden('tab');
    await evalJs('(() => { const wm = window.app.wm, a = window.__ce.win(), c = a._tabChain; wm.switchTab(c, c.tabs.indexOf(a.id)); return true; })()'); await shown('tab');
    await evalJs('(window.app.wm.closeWindow(window.__ce.beside), true)');
    await evalJs("(() => { const dm = window.app.desktopManager, a = window.__ce.win(); window.__ce.d1 = dm.activeDesktopId; window.__ce.d2 = dm.createDesktop('Two'); dm.moveWindowToDesktop(a.id, window.__ce.d2); return true; })()");
    await hidden('desk');
    await evalJs('Promise.resolve(window.app.desktopManager.switchTo(window.__ce.d2)).then(() => true)'); await shown('desk');
    await evalJs('(() => { const dm = window.app.desktopManager; dm.moveWindowToDesktop(window.__ce.win().id, window.__ce.d1); return Promise.resolve(dm.switchTo(window.__ce.d1)).then(() => dm.deleteDesktop(window.__ce.d2)).then(() => true); })()'); await waitFor('!window.__ce.view()._suspended && window.__ce.geo().ch > 0', 5000); await still();
    await evalJs('(window.app.wm.closeWindow(window.__ce.win().id), true)'); await waitFor('!window.__ce.view() && !window.__ce.list.isConnected', 5000); await evalJs('window.__ce.frames(3)');
    R.gone = await evalJs('!window.__ce.view() && !window.__ce.list.isConnected'); R.closed = await evalJs('window.__on(window.__ce.list)');
    return R;
  };
  /** a jump JUST landed, a line typed at once: its landing holds the row it went to at the middle of the box for 750 ms (chat-view-seek `_scrollElStable`), whatever the
   *  box does: where that row stands when it is over, and how far the view was moved for it. Both pages are asked: the landing is not this rule's */
  const justLanded = async () => {
    await toEnd(); await evalJs('Promise.resolve(window.__ce.view().jumpToIndex(12)).then(() => true)'); await START();
    await evalJs("(() => { const t = window.__ce.view()._chatInput._textarea; t.value += 'one\\ntwo\\nthree'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()");
    await waitFor('window.__ce.landed()', 5000); const o = await STOP();
    const mid = await evalJs("(() => { const v = window.__ce.view(), l = v._messageList.getBoundingClientRect(), e = v._lastJumpTargetEl; return e && e.isConnected ? Math.round((e.getBoundingClientRect().top - l.top - l.height / 2) * 10) / 10 : null; })()");
    await evalJs("(() => { const t = window.__ce.view()._chatInput._textarea; t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()");
    return { mid, moved: Math.round((o.now.st - o.from.st) * 10) / 10, less: o.from.ch - o.now.ch, kept: o.kept, gap: o.now.gap };
  };
  let were = null, held = null;   // today's page through the same moves
  /** the scene came about, and the keeper was the one who answered it (a line of the page's own by the follow it asks for) */
  const DONE = { typed: (o) => o.from.ch - o.now.ch > SHORT && o.kept > 0, sent: (o) => o.now.ch - o.from.ch > SHORT, line: (o) => o.from.ch - o.chMin > 10 && o.kept > 0, stop: (o) => o.now.sh > o.from.sh && o.asked.some((x) => /line|follow/.test(x)), less: (o) => o.from.ch - o.now.ch > 200 && o.kept > 0 };
  const words = { typed: 'five lines typed', sent: 'the message sent, answered', line: 'the running line alone, come and gone', stop: 'the line of a Stop that failed', less: '240 px less for the page' };

  for (const size of Object.keys(SIZES)) {
    console.log(`\n${size}: ${SIZES[size].width} × ${SIZES[size].height}`);
    const T = await openPage('today', size);
    check(`RED ${size}: the page as it was is served (${J(T.served)})`, T.up === true && J(T.served) === '["keeper reverted"]', T);
    if (T.page) throw new Error('the page never showed the conversation: nothing to measure');
    if (T.up) {
      const r = await scenes(size, 'today');
      check(`RED ${size} ①: five lines typed leave the view ${r.typed.now.gap} px short of its end (${r.typed.frames} frames)`, r.typed.now.gap > SHORT, r.typed);
      check(`RED ${size} ③: the running line takes ${r.lineUp.gap} px of the last card`, r.lineUp.gap > 10, r.lineUp);
      check(`RED ${size} ④: the Stop's line is drawn ${r.seen.below} px below the edge`, r.seen.drawn === true && r.seen.inView === false, { seen: r.seen, stop: r.stop });
      check(`RED ${size} ⑤: 240 px less for the page leave it ${r.less.now.gap} px short`, r.less.now.gap > SHORT, r.less);
      held = await justLanded();
      if (size === 'desk') were = await moves();
    }
    const C = await openPage('cured', size);
    check(`${size}: this tree's page is served`, C.up === true && J(C.served) === '[]', C);
    if (!C.up) continue;
    const r = await scenes(size, 'cured');
    check(`${size} ②: the message went and was answered`, r.answered === true && (size === 'desk' || r.pressed === true), { answered: r.answered, pressed: r.pressed });
    for (const k of ['typed', 'sent', 'line', 'stop', 'less']) check(`${size}: ${words[k]} — at its end in every frame painted (${r[k].frames} frames, the most ${r[k].worst} px; the list ${r[k].from.ch} → ${r[k].now.ch} px; kept ${r[k].kept} times)`, r[k].frames > 3 && DONE[k](r[k]) && r[k].worst < AT_END && r[k].now.gap < AT_END && r[k].now.pin === true, r[k]);
    check(`${size} ④: the Stop's line is on the screen`, r.seen.inView === true, r.seen);

    // ⑥ WHO READS STAYS
    const reads = async (what, pin, place) => {
      await toEnd(); const at = await place(); const g0 = await still();
      await START(); await type(3); await stopFails(); await evalJs('window.__ce.frames(12)'); const o = await STOP();
      check(`${size} ⑥: ${what} (${Math.round(g0.gap)} px above the end${g0.pin ? ', the pin on' : ''}) — not moved by a pixel (${o.frames} frames)`, at !== false && g0.gap >= AT_END && g0.pin === pin && g0.ch - o.now.ch > 10 && o.stMin === g0.st && o.stMax === g0.st && o.kept === 0, { at, g0, o });
      await evalJs('(window.__ce.view()._chatInput._textarea.value = "", window.__ce.view()._chatInput._autoSize(), true)');
    };
    const up = (px) => async () => evalJs(`(() => { const l = window.__ce.view()._messageList; l.scrollTop = l.scrollHeight - l.clientHeight - ${px}; return true; })()`);
    await reads('a reader a little above the end', true, up(30));
    await reads('a reader further up', false, up(400));
    // …a phone's keyboard gone and back, 60 px a frame (here a strip at the view's own foot): the browser cuts the scroll in one frame and tells it in the next. Who stands at
    // the end stands there; who stood 30 px above it is brought to it and is a reader still
    const board = async (above) => {
      await evalJs("(() => { const e = window.__ce.foot = document.createElement('div'); e.style.cssText = 'flex: none; height: 240px'; window.__ce.view()._container.appendChild(e); return window.__ce.frames(3); })()");
      await toEnd(); if (above) await up(above)(); const g0 = await still(); await START();
      const mid = await evalJs(`(async () => { const c = window.__ce.foot, step = (from, to) => new Promise((r) => { let px = from; const f = () => { px += Math.sign(to - from) * 60; c.style.height = px + 'px'; if (px === to) r(true); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
        await step(240, 0); await window.__ce.frames(4); const g = window.__ce.geo(); await step(0, 240); return g; })()`);
      const o = await STOP(); await evalJs('(window.__ce.foot.remove(), window.__ce.frames(3))'); return { g0, mid, o };
    };
    const k0 = await board(0), k30 = await board(30);
    check(`${size}: a keyboard gone and back over eight frames (the list ${k0.g0.ch} → ${k0.mid.ch} → ${k0.o.now.ch} px) — at its end in every frame painted (the most ${k0.o.worst} px; kept ${k0.o.kept} times)`, k0.mid.ch - k0.g0.ch > 200 && k0.o.now.ch === k0.g0.ch && k0.o.worst < AT_END && k0.o.now.gap < AT_END, k0);
    check(`${size} ⑥: a reader ${k30.g0.gap} px above the end through the same (${k30.mid.gap} px when it was gone) — no further down than they stood (${k30.o.now.gap} px)`, k30.g0.gap > 20 && k30.mid.gap < AT_END && k30.o.now.ch === k30.g0.ch && k30.o.now.st <= k30.g0.st + 1 && k30.o.now.gap >= k30.g0.gap - 1 && k30.o.kept === 0, k30);
    // …a scroll of the browser's own is told a frame late: beside a box 60 px smaller since then, the view's handler reads 61 px to the end, and nobody left it. `first` = the
    // keeper's own word before the act: the view stands at its end, and no reader of the scene before is left in it
    const told = async (blind) => {
      await evalJs("(() => { const e = window.__ce.foot = document.createElement('div'); e.style.cssText = 'flex: none; height: 0px'; window.__ce.view()._container.appendChild(e); return window.__ce.frames(3); })()");
      await toEnd(); await START();
      const first = await evalJs(`(async () => { const v = window.__ce.view(), l = v._messageList, k = v._endKeeper, was = k.stays, frame = () => new Promise((r) => requestAnimationFrame(r)), first = k.stays(v._geomSeen.sh); ${blind ? 'k.stays = () => false;' : ''}
        await frame(); l.scrollTop -= 1; await frame(); window.__ce.foot.style.height = '60px'; await window.__ce.frames(8); k.stays = was; return first; })()`);
      const o = await STOP(); await evalJs('(window.__ce.foot.remove(), window.__ce.frames(3))'); return { first, ...o };
    };
    const tr = await told(true), tc = await told(false);
    check(`RED ${size} ⑤: without the keeper's word the view's handler takes the pin off, ${tr.now.gap} px short`, tr.first === true && tr.now.pin === false && tr.now.gap > SHORT, tr);
    check(`${size} ⑤: 60 px less in the very frame a scroll is told — at its end in every frame painted (the most ${tc.worst} px; kept ${tc.kept} times), the pin on`, tc.first === true && tc.from.ch - tc.now.ch === 60 && tc.kept > 0 && tc.worst < AT_END && tc.now.gap < AT_END && tc.now.pin === true, tc);
    // …one whom a TALLER box brought to the end: five lines typed, 30 px up, the lines deleted, five typed again
    await toEnd(); await type(5); await up(30)(); const b0 = await still(); await evalJs(`(() => { const t = window.__ce.view()._chatInput._textarea; t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); const b1 = await still();
    await START(); await type(5); const b2 = await STOP();
    check(`${size} ⑥: a reader ${b0.gap} px above the end whom the box brought to it when it got ${b1.ch - b0.ch} px taller (${b1.gap} px): small again, no further down than they stood (${b2.now.gap} px above the end)`, b0.gap > 20 && b1.gap < AT_END && b2.now.ch === b0.ch && b2.stMax <= b0.st + 1 && b2.now.gap >= b0.gap - 1 && b2.kept === 0, { b0, b1, b2 });
    await toEnd(); await evalJs(`(window.app.ws.send({ type: 'chat-input', sessionId: ${J(S0)}, text: 'CARD and its lines' }), true)`);
    const LAST = "(() => { const v = window.__ce.view(), all = [...v._messageList.children].filter((x) => x.offsetHeight > 0), c = all.filter((x) => /forty\\.js/.test(x.textContent)).pop(); return c && all.indexOf(c) >= all.length - 2 ? c.querySelector('details.chat-diff') : null; })()";
    const drawn = await waitFor(`!window.__ce.view()._typingSince && !!${LAST}`, TURN_MS);
    await reads('a card opened by hand, the last one', true, async () => { const p = await press(`JS:(${LAST} || document.body).querySelector('summary')`, { touch: size === 'phone' }); return drawn && p && await evalJs(`!!${LAST} && ${LAST}.open`); });
    await reads('a jump that has landed', false, async () => { await evalJs('Promise.resolve(window.__ce.view().jumpToIndex(12)).then(() => true)'); return waitFor('window.__ce.landed()', 5000); });
    const jl = await justLanded();
    check(`${size} ⑥: a jump just landed, ${jl.less} px less for the list at once — its row held where today's page holds it (${jl.mid} px off the middle, ${held?.mid} there; the view moved ${jl.moved} px, ${held?.moved} there)`, jl.less > 10 && Math.abs(held?.less - jl.less) < 5 && jl.mid !== null && typeof held?.mid === 'number' && Math.abs(jl.mid - held.mid) < AT_END && jl.kept === 0 && jl.gap > 50, { jl, held });

    // ⑦ ONE NOTCH UP: `act` = the list as the page's own handler of the first event finds it; from there on no painted frame may show it lower
    const notch = async (blind) => {
      await toEnd(); await still(); const ev = size === 'phone' ? 'touchmove' : 'wheel';
      const at = await evalJs(`(() => { const v = window.__ce.view(), l = v._messageList, r = l.getBoundingClientRect(); ${blind ? 'v._handOnList = () => false;' : ''} return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await START();
      await evalJs(`(() => { const v = window.__ce.view(), l = v._messageList, t = v._chatInput._textarea, o = window.__ce.o, more = () => { t.value += 'one more\\n'; t.dispatchEvent(new Event('input', { bubbles: true })); };
        let n = 0; l.addEventListener('${ev}', () => { if (!o.act) { o.act = { st: l.scrollTop, kept: o.kept }; o.stMax = 0; } if (++n <= 3) more(); }, { passive: true });
        more(); return window.__ce.frames(1).then(() => { more(); return true; }); })()`);
      if (size === 'desk') for (const d of [1, 6, 12, 21]) await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: -d });
      else { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); for (const dy of [10, 14, 15, 16, 17, 19, 24, 34, 48]) await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y + dy }] }); await sleep(250); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      await evalJs('window.__ce.frames(30)'); const o = await STOP(), g1 = await still();
      await evalJs('(delete window.__ce.view()._handOnList, true)');
      const act = o.act || { st: NaN, kept: NaN };
      return { ...o, up: Math.round((act.st - g1.st) * 10) / 10, down: Math.round((o.stMax - act.st) * 10) / 10, after: o.kept - act.kept, still: g1 };
    };
    const nr = await notch(true), nc = await notch(false);
    check(`RED ${size} ⑦: with no word about the person's hand the view goes ${nr.down} px down under it (written ${nr.after} times)`, nr.after > 0 && nr.down > 5, nr);
    check(`${size} ⑦: one notch up while the box grows from ${nc.from.ch} to ${nc.still.ch} px for the list — it stays (${nc.up} px up, no frame lower than where it began: ${nc.down})`, nc.after === 0 && nc.from.ch - nc.still.ch > 30 && nc.up >= 15 && nc.down <= 0 && nc.still.gap >= nc.up, nc);
    // …a hand at rest on the list at its end while the box takes room: owed under it, given when it is off. The hand is held by a fact, not by the 150 ms of one stamp (what
    // the stamp and the scrollbar say of it: test-chat-trim-guard)
    await toEnd(); await START();
    const rest = await evalJs(`(() => { const v = window.__ce.view(), t = v._chatInput._textarea; v._handOnList = () => true; t.value += 'a\\nb\\nc\\nd'; t.dispatchEvent(new Event('input', { bubbles: true })); return window.__ce.frames(3).then(() => window.__ce.geo().gap); })()`);
    await evalJs('(delete window.__ce.view()._handOnList, true)'); await waitFor('window.__ce.geo().gap < 1', 5000); const off = await STOP();
    check(`${size} ⑦: the box takes ${off.from.ch - off.now.ch} px under a hand at rest: ${rest} px short under it, at the end when it is off (written ${off.kept} times)`, rest > SHORT && off.now.gap < AT_END && off.kept === 1, { rest, off });
    // …and a needs card opened by hand that holds lent room: the card stands still, the room gives way by its own road (chat-needs-card _roomCheck)
    await toEnd(); await evalJs('(window.__ce.view()._needsCards._lent = 0.5, true)'); await START(); await type(3); const lent = await STOP(); await evalJs('(window.__ce.view()._needsCards._lent = 0, true)');
    check(`${size} ⑦: while a needs card opened by hand holds lent room the keeper writes nothing`, lent.kept === 0 && lent.from.ch - lent.now.ch > 10, lent);

    // ⑧ HIDDEN
    await toEnd();
    await evalJs('(() => { const w = window.__ce.win(); window.__ce.id = w.id; const v = window.__ce.view(); window.__ce.keeps = 0; const k = v._keepAtEnd; v._keepAtEnd = () => { window.__ce.keeps++; k.call(v); }; window.app.wm.minimize(w.id); return true; })()');
    await waitFor('window.__ce.geo().ch === 0', 3000); await stopFails(); await evalJs('window.__ce.frames(6)');
    const hid = await evalJs('({ ch: window.__ce.geo().ch, keeps: window.__ce.keeps, suspended: !!window.__ce.view()._suspended })');
    await evalJs('(delete window.__ce.view()._keepAtEnd, window.app.wm.restore(window.__ce.id), true)');
    await waitFor('window.__ce.geo().ch > 0 && window.__ce.geo().gap < 1', 5000); const back = await still();
    check(`${size} ⑧: a minimized window does nothing when a line comes (${J(hid)}), and stands at its end when it is shown (${back.gap} px)`, hid.ch === 0 && hid.keeps === 0 && back.gap < AT_END && back.pin === true, { hid, back });
    if (size === 'desk') {
      const h = await moves();
      for (const [k, what] of [['tab', 'behind another tab of its group'], ['desk', 'on another desktop']]) check(`desk ⑧: ${what} it does nothing when a line comes (${J(h[k].hid)}), and stands at its end when it is shown (${h[k].back.gap} px)`, h[k].hid.keeps === 0 && h[k].hid.suspended === true && h[k].back.gap < AT_END && h[k].back.pin === true, h[k]);
      check(`desk ⑨: the list has as many observers behind a tab, back, on another desktop and back as before (${J(h.on)}): one ResizeObserver more than today's page (${J(were.on)})`, h.on.every((x) => J(x) === J(h.on[0])) && were.on.every((x) => J(x) === J(were.on[0])) && h.on[0][0] === were.on[0][0] + 1 && h.on[0][1] === were.on[0][1], { h: h.on, were: were.on });
      check(`desk ⑨: a closed view leaves as many as today's page does (${J(h.closed)})`, h.gone === true && were.gone === true && J(h.closed) === J(were.closed), { h, were });
    }

    // ⑩ BOTH RULES IN ONE VIEW, on a page loaded for it (⑨ counts observers, and closed its window)
    const P = await openPage('cured', size); check(`${size} ⑩: the page is there again`, P.up === true, P); if (!P.up) continue;
    const foot = (px) => `(window.__ce.foot.style.height = '${px}px')`;
    await evalJs("(() => { const e = window.__ce.foot = document.createElement('div'); e.style.cssText = 'flex: none; height: 0px'; window.__ce.view()._container.appendChild(e); return window.__ce.frames(3); })()");
    /** from `px` above the end, the strip at the view's foot `was` px high: drawn anew, the strip `now` px high in the very task; then `then()`; read when nothing is owed or held any more */
    const redrawn = async ({ px, was = 0, now = 0, pinOn = null, then = null, second = null }) => {
      await evalJs(`(${foot(was)}, window.__ce.frames(3))`); await toEnd(); if (px) await up(px)(); const g0 = await still(), c0 = await evalJs('window.__ce.card()');
      await START(c0); if (pinOn) await evalJs(`(window.__ce.pinned(${pinOn === 'left'}), true)`);
      const two = second && await evalJs(`(async () => { let got = null; const ok = await window.__ce.anew(() => { ${foot(now)}; got = window.__ce.second(() => { ${foot(second.tall)}; }, () => { ${foot(second.small)}; }, ${!!second.blind}); }); return { ok, ...(ok ? await got : {}) }; })()`);
      const anew = two ? two.ok : await evalJs(`window.__ce.anew(() => { ${foot(now)}; })`); await evalJs('window.__ce.frames(12)');
      if (then) await then(); const rest = await waitFor('window.__ce.settled()', 8000), o = await STOP(), g1 = await still(), c1 = c0 && await evalJs(`window.__ce.card(${J(c0.id)})`);
      await evalJs('(window.__ce.view()._chatInput._textarea.value = "", window.__ce.view()._chatInput._autoSize(), true)');
      return { anew, rest, g0, g1, c0, c1, off: c0 && c1 ? Math.round((c1.top - c0.top) * 100) / 100 : null, most: o.off, lost: o.lost, kept: o.kept, worst: o.worst, frames: o.frames, two, moves: o.moves.slice(-6) };
    };
    const came = (d) => d.anew === true && d.rest === true, stands = (d) => d.off !== null && Math.abs(d.off) < AT_END && d.kept === 0 && d.g1.pin === false;
    const a = await redrawn({ px: 400, now: 60, then: () => type(3) });
    check(`${size} ⑩: a reader 400 px above the end, the window drawn anew, 60 px less for the list in that task and three lines typed over the landing — their card stands where it stood in every frame painted (${a.frames} frames, the most ${a.most} px off, ${a.lost} without it), the pin off`, came(a) && a.g0.pin === false && a.g0.ch - a.g1.ch > 60 && a.frames > 3 && a.most < AT_END && a.lost === 0 && stands(a), a);
    const b = await redrawn({ px: 30, now: 60 });
    check(`${size} ⑩: 30 px above it, still followed (the pin on): drawn anew they stand at the end (${b.g1.gap} px short), as with every new card`, came(b) && b.g0.pin === true && b.g0.gap > 20 && b.g1.gap < AT_END && b.g1.pin === true, b);
    const f = await redrawn({ px: 0, now: 60 });
    check(`${size} ⑩: who stands at the end stands there after it, 60 px less for the list in that task (${f.g1.gap} px short; the most in a painted frame ${f.worst} px)`, came(f) && f.g0.ch - f.g1.ch === 60 && f.g1.gap < AT_END && f.g1.pin === true, f);
    // …the reader's card lands with the end of the new list right under it: 55 px above it, the box 60 px taller in that task, and as it was again while the landing is still held
    const smaller = () => evalJs(`(${foot(60)}, window.__ce.frames(12))`), end = { px: 55, was: 60, now: 0, then: smaller };
    const er = await redrawn({ ...end, pinOn: 'left' }), ec = await redrawn({ ...end, pinOn: 'before' });
    check(`RED ${size} ⑩: a landing at the very end that leaves the pin on: the end takes them down as the box gets small again (written ${er.kept} times)`, came(er) && er.kept > 0, er);
    check(`${size} ⑩: a landing at the very end, begun with the pin on, takes it off: as the box gets small again they stand where it had them (${ec.g1.gap} px above the end; ${ec.off} px off, by the taller box), the end written ${ec.kept} times`, came(ec) && ec.g0.pin === false && ec.g0.gap > 50 && ec.kept === 0 && ec.g1.pin === false && ec.g1.gap >= ec.g0.gap - 1 && ec.off >= -1, ec);
    // …and once more there, the box 60 px taller; a second later 20 px more bring the pin back by themselves, and 60 px less come as the landing holds for the second time. Asked again, twice at most, where a slow page had no pin by then
    const twice = async (blind) => { let r = null; for (let n = 0; n < 3; n++) { r = await redrawn({ px: 55, was: 100, now: 40, second: { tall: 20, small: 80, blind } }); if (r.two?.pin === true) break; } return r; };
    const sr = await twice(true), sc = await twice(false);
    check(`RED ${size} ⑩: a pin that came back before the second hold, which is not told of it: the view is pulled up from its end (${sr.worst} px)`, came(sr) && sr.two.pin === true && sr.worst >= AT_END, sr);
    check(`${size} ⑩: the second hold leaves a view alone whose pin came back: at its end in every frame painted (${sc.frames} frames, the most ${sc.worst} px; kept ${sc.kept} times)`, came(sc) && sc.two.pin === true && sc.frames > 3 && sc.kept > 0 && sc.worst < AT_END && sc.g1.gap < AT_END && sc.g1.pin === true, sc);
    // …hidden meanwhile: the window minimized, drawn anew, its box 60 px less, shown again
    const hiddenAnew = async (px, place = null) => {
      await evalJs(`(${foot(0)}, window.__ce.frames(3))`); await toEnd(); if (px) await up(px)(); const own = place && await place(), g0 = await still(), c0 = await evalJs(`window.__ce.card(${own ? J(own) : ''})`);
      await evalJs('(() => { const w = window.__ce.win(); window.__ce.id = w.id; const v = window.__ce.view(), k = v._keepAtEnd; window.__ce.keeps = 0; v._keepAtEnd = () => { window.__ce.keeps++; k.call(v); }; window.app.wm.minimize(w.id); return true; })()');
      const hid = await waitFor('!!window.__ce.view()._suspended && window.__ce.geo().ch === 0', 5000), anew = await evalJs(`window.__ce.anew(() => { ${foot(60)}; })`);
      await evalJs('window.app.wm.restore(window.__ce.id), true'); const rest = await waitFor('!window.__ce.view()._suspended && window.__ce.geo().ch > 0 && window.__ce.settled()', 12000), g1 = await still(), c1 = c0 && await evalJs(`window.__ce.card(${J(c0.id)})`);
      const kept = await evalJs('(delete window.__ce.view()._keepAtEnd, window.__ce.keeps)'); return { hid, anew, rest, g0, g1, c0, c1, off: c0 && c1 ? Math.round((c1.top - c0.top) * 100) / 100 : null, kept };
    };
    const hr = await hiddenAnew(400), hf = await hiddenAnew(0);
    check(`${size} ⑩: a reader 400 px above the end, the window hidden, drawn anew, 60 px less for the list, shown again — their card stands where it stood (${hr.off} px off), the end written ${hr.kept} times`, hr.hid === true && came(hr) && hr.g0.ch - hr.g1.ch === 60 && stands(hr), hr);
    check(`${size} ⑩: who stood at the end stands there (${hf.g1.gap} px short)`, hf.hid === true && came(hf) && hf.g0.ch - hf.g1.ch === 60 && hf.g1.gap < AT_END && hf.g1.pin === true, hf);
    // …and a question held under their caret, in the middle of the pane, half an answer typed into it: its place is the question's, and it is theirs still
    await evalJs(`(window.app.ws.send({ type: 'chat-input', sessionId: ${J(S0)}, text: 'ASK ${size} one thing' }), true)`);
    const FIELD = "[...window.__ce.view()._messageList.querySelectorAll('.chat-ask-custom')].pop()", asks = await waitFor(`!!${FIELD} && /ASK-BEHIND ${size} 11/.test(window.__ce.text())`, TURN_MS);
    const hq = await hiddenAnew(0, async () => { const id = await evalJs(`(() => { const f = ${FIELD}; if (!f) return null; f.closest('.chat-msg').scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); return f.closest('.chat-msg').dataset.msgId; })()`); if (id) await cdp('Input.insertText', { text: 'half an answer' }); return id; });
    const typed = await evalJs(`(${FIELD})?.value`);
    check(`${size} ⑩: a question they were answering, the window hidden, drawn anew, 60 px less for the list, shown again — it stands where it stood (${hq.off} px off), «${typed}» still in it, the end written ${hq.kept} times`, asks && hq.hid === true && came(hq) && hq.g0.pin === false && hq.g0.ch - hq.g1.ch === 60 && stands(hq) && typed === 'half an answer', { hq, typed });
    await press(`JS:${FIELD}.closest('.chat-ask-form').querySelector('.chat-ask-submit')`, { touch: size === 'phone' }); check(`${size} ⑩: …and it is answered`, await waitFor(`/ASK-DONE ${size}/.test(window.__ce.text())`, TURN_MS));
  }

  console.log('\n  what each page did (px short of the end: the most in a painted frame, then at the leg\'s end):');
  for (const x of rows) console.log(`    ${x.size.padEnd(5)} ${x.build.padEnd(7)} ${x.leg.padEnd(5)} most ${String(x.worst).padStart(6)}  end ${String(x.end).padStart(6)}  frames ${String(x.frames).padStart(4)}  list ${x.ch[0]} → ${x.ch[1]}  kept ${x.kept}  moved by the browser itself ${x.own}${x.asked.length ? `  follow asked by ${x.asked.join(' | ')}` : ''}`);
  if (SHOTS) check(`the pictures are written: ${SHOTS}`, shots.length >= 8 && shots.every((f) => fs.existsSync(f) && fs.statSync(f).size > 1000), shots);
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + ((e && e.stack) || e));
} finally {
  // THE ENDS: chrome by its handle, its exit awaited (bound EXIT_MS); the hub and everything it started, by identity; the folders removed
  try { ctl && ctl.close(); } catch { }
  try { sock && sock.close(); } catch { }
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const gone = new Promise((r) => chrome.once('exit', () => r(true)));
    try { chrome.kill('SIGKILL'); } catch { }
    if (!(await Promise.race([gone, sleep(EXIT_MS).then(() => false)]))) console.log(`  · chrome (pid ${chrome.pid}) had not exited ${EXIT_MS / 1000} s after its kill — hub-boot's end at exit reads it again`);
  }
  try { const st = hub.stop(); if (st && st.left && st.left.length) console.log(`  · the hub's stop left ${st.left.length}: ${J(st.left).slice(0, 300)}`); } catch (e) { console.log(`  · the hub's stop: ${(e && e.message) || e}`); }
  for (const d of [fakeHome, profile, chromeHome, chromeTmp, copies]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
  cleaned = true;
}
if (SHOTS) console.log(`\nshots: ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
