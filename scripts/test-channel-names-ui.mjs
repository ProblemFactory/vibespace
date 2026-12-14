#!/usr/bin/env node
// test-channel-names-ui — B-c127 SEEN in a real page (the node half is scripts/test-channel-names.mjs): a channel
// notice card in a chat says the conversation's NAME and a real click on that name opens the conversation's window.
// A throwaway server in a git worktree on the FAKE channels adapter (VIBESPACE_CHANNELS_FAKE: fake-poll-ops is
// "Ops room", fake-poll-announce "Announcements") + headless chrome over raw CDP (test-channels-e2e's skeleton).
//   ① a REBUILT card — a view-only transcript holding the server's post of a REAL wake block (the transcript keeps
//      it name-less, as the CLI recorded it): the card's head says the account, the conversation's name is a link,
//      the block the assistant was told sits folded — the card's visible words never show the raw id
//   ② a real mouse click on that name opens THE conversation's window — pressed once nothing covers it (a wait on that fact,
//      COVER_CLEAR_MS; a wait that waited names the cover; a RED CONTROL plants one, held by the leg's own hand — r11899 / r11924) (the id resolved from the panel's own list —
//      a rebuilt card carries no account id)
//   ③ a LIVE card — the message the normalizer emits for a wake (`peerChannel`, the ladder's ref) fed through the
//      view's own op path: "<name>: 1 message from Ada — …" with the name as the link; a real click opens it
//   ④ verify r1: a card whose words do not open with its name draws them as TEXT (F4 — a peer's markdown link was a live
//      anchor); a right-to-left name is its own bidi island (F6 — "1 :<name>"), with an in-page control
// Requires google-chrome (SKIP without). Run: node scripts/test-channel-names-ui.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, realClicker, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): the start's own temp folder
// B-1279 slice 2 (主开发 r11064, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channel-names-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const F = require(path.join(repo, 'src/channel-filter.js'));
const NS = require(path.join(repo, 'src/notification-senders.js'));

const PORT = await freePort(), CDP_PORT = await freePort();
const root = mintRoot('chan-names-ui'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('chan-names-ui-chrome');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + String(e).slice(0, 700) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the fixture transcript: a question, then the server's post of a wake block (origin peer, name-less) ──
const SID = 'c4a77e15-0000-4000-8000-00000000b127';
const CWD = path.join(fakeHome, 'work');
fs.mkdirSync(CWD, { recursive: true });
{
  const hit = { record: { author: { name: 'Ada' }, at: Date.now() - 120e3, text: 'inc-42 is down' }, why: ['keyword "inc-"'] };
  const block = F.renderWakeBlock({ adapterLabel: 'fake-poll', title: 'Ops room', convId: 'fake-poll-ops', hits: [hit] });
  const posted = `Another Claude session sent a message:\n${NS.vibespaceNoticeText(block)}\n\nThis came from another Claude session — not typed by your user.`;
  let ts0 = Date.now() - 600e3;
  const ts = () => new Date((ts0 += 5e3)).toISOString();
  const lines = [
    { type: 'user', message: { role: 'user', content: 'watch the ops room for me' }, uuid: 'u-1', timestamp: ts(), cwd: CWD, sessionId: SID },
    { type: 'assistant', message: { id: 'msg_1', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Watching it.' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'a-1', timestamp: ts(), cwd: CWD, sessionId: SID },
    { type: 'user', isMeta: true, origin: { kind: 'peer' }, message: { role: 'user', content: posted }, uuid: 'u-2', timestamp: ts(), cwd: CWD, sessionId: SID },
    { type: 'assistant', message: { id: 'msg_2', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Ops room reports inc-42.' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'a-2', timestamp: ts(), cwd: CWD, sessionId: SID },
  ];
  const proj = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, `${SID}.jsonl`), lines.map((o) => JSON.stringify(o)).join('\n') + '\n');
}

// ── throwaway worktree + WORKING-TREE overlay (a pre-commit run tests what is about to ship) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' } });
// B-1279 slice 2 (主开发 r11064, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [chromeDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
const waitServer = () => hub.ready();
ok(verdictOf(await waitServer()), 'the worktree server booted');

// ── CDP plumbing ──
const WebSocket = require('ws');
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
const tgt = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((res) => ws.on('open', res));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaljs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 900));
  return r.result && r.result.result ? r.result.result.value : undefined;
};
const waitFor = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evaljs(expr)) return true; } catch {} await sleep(200); } return false; };
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
ok(verdictOf(await waitFor('!!(window.app && window.app.wm && window.app.sidebar)', 40000)), 'the app loaded');
// the fake adapter's rooms are discovered (the click resolves the rebuilt card's id from this list)
ok(verdictOf(await waitFor(`fetch('/api/channels').then((r) => r.json()).then((d) => (d.conversations || []).some((c) => c.id === 'fake-poll-ops' && c.title === 'Ops room'))`, 40000)), 'the server lists fake-poll-ops as "Ops room"');

// B-4f03 (lane bl-tests-e): the ONE real-click door, scratch.mjs realClicker — measure, wait until it holds still, the point
// proven at press time (a target that moved is re-aimed once), the landing checked; false = no press or a missed one (`.lastMiss` says why).
// (the copy re-measured until two reads agree — a window still animating moves it; the door's still check is that rule)
const realClick = realClicker({ evalJs: evaljs, cdp });
const channelWindow = (convId) => `(() => { for (const [, w] of window.app.wm.windows || []) { const s = w && w._openSpec; if (s && s.action === 'openChannel' && s.convId === ${JSON.stringify(convId)}) { const b = w.content.querySelector('.chanwin-bar b'); return { adapterId: s.adapterId, title: b ? b.textContent : '' }; } } return null; })()`;

// ── ① the rebuilt card ──
console.log('① a rebuilt channel notice names its conversation');
await evaljs(`window.app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'channel names'); true`);
ok(verdictOf(await waitFor(`!!document.querySelector('.chat-view .chat-vs-notice .chat-vs-notice-conv')`, 30000)), 'the transcript\'s wake renders as a VibeSpace notice with a conversation link');
await sleep(400);
const card = await evaljs(`(() => { const c = document.querySelector('.chat-view .chat-vs-notice .chat-vs-notice-conv').closest('.chat-vs-notice'); return { head: c.querySelector('.chat-vs-notice-title').textContent, link: c.querySelector('.chat-vs-notice-conv').textContent, role: c.querySelector('.chat-vs-notice-conv').getAttribute('role'), visible: c.innerText, folded: !!c.querySelector('details.chat-vs-notice-told:not([open])') }; })()`);
ok(card.head === 'VibeSpace · Channels · fake-poll' && card.link === 'Ops room' && card.role === 'link', `the head names the account and the link the conversation ("${card.head}" / "${card.link}")`, JSON.stringify(card));
ok(gateOf(card.folded) && !/fake-poll-ops/.test(card.visible), 'the block the assistant was told is folded; the card\'s visible words never show the raw id', card.visible);
// ── ② a real click opens it ──
console.log('② a real click on the name opens the conversation');
// r11871 / r11899: the page's «the card exists» is not «nothing covers its name». Before the press, a wait on that FACT — the name the
// topmost element at its own centre, scrolled into view as the door measures it — under the named bound COVER_CLEAR_MS (polled at
// 50 ms). A wait that had to wait SAYS, in the leg's own line (green or red), what stood over the name at its first look and for how
// long; at the bound it is red, naming the cover (a cover of the product's that never leaves goes to 主开发 as the product's). The door's
// own miss (realClick.lastMiss: what was under the pointer) is the leg's detail — a miss is never silent again (the hosted red had none)
const NAME = '.chat-view .chat-vs-notice .chat-vs-notice-conv', COVER_CLEAR_MS = 5000;
const coverLook = (sel) => evaljs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return { clear: false, over: 'no such element' }; e.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = e.getBoundingClientRect(); if (!r.width || !r.height) return { clear: false, over: 'nothing yet — the name is not laid out (a zero box)' }; const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const d = (n) => (n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList && n.classList.length ? '.' + [...n.classList].join('.') : '') : 'nothing'); return { clear: !!h && (h === e || e.contains(h)), over: d(h) }; })()`);
const coverClear = async (sel, ms = COVER_CLEAR_MS, { afterFirst = null } = {}) => {   // afterFirst (r11924): the leg's own step after the first look
  const t0 = Date.now(), first = await coverLook(sel);
  if (first && first.clear) return { clear: true, waited: 0 };
  if (afterFirst) await afterFirst(first);
  let last = first;
  while (Date.now() - t0 < ms) { await sleep(50); last = await coverLook(sel); if (last && last.clear) return { clear: true, waited: Date.now() - t0, over: first && first.over }; }
  return { clear: false, waited: Date.now() - t0, over: first && first.over, still: last && last.over };
};
const coverWords = (c) => (c.clear && !c.waited ? '' : c.clear ? ` — it WAITED ${c.waited} ms: at its first look ${c.over} stood over the name` : ` — NOT CLEAR in ${COVER_CLEAR_MS / 1000} s: at its first look ${c.over} stood over the name, at the bound ${c.still}`);
const plantCover = () => evaljs(`(() => { const e = document.querySelector(${JSON.stringify(NAME)}); e.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = e.getBoundingClientRect(); const d = document.createElement('div'); d.id = 'vs-planted-cover'; d.style.cssText = 'position:fixed;z-index:2147483647;background:transparent;left:' + (r.x - 4) + 'px;top:' + (r.y - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (r.height + 8) + 'px'; document.body.appendChild(d); return true; })()`);   // r11924: no timer — the leg removes it (removeCover)
const removeCover = () => evaljs(`(() => { document.querySelectorAll('#vs-planted-cover').forEach((d) => d.remove()); return true; })()`);
// ② RED CONTROL (r11899 / r11924): a cover planted over the name (a plain div) and HELD BY THE LEG'S OWN HAND — never a timer racing
// the reads. The press at once, as the leg pressed before, MISSES while it stands — the door names the cover. Then the wait takes its
// first look (the cover named), and only THEN the leg removes it: the wait has waited by construction, whatever the runner's pace
await plantCover();
const atOnce = await realClick(NAME), missAtOnce = realClick.lastMiss;
const planted = await coverClear(NAME, COVER_CLEAR_MS, { afterFirst: removeCover });
await removeCover();   // never left standing over ②'s own press below, whatever the control read
ok(atOnce === false && /vs-planted-cover/.test(JSON.stringify(missAtOnce || {})) && planted.clear === true && planted.waited > 0 && /vs-planted-cover/.test(String(planted.over || '')),
  `② RED CONTROL: a cover planted over the name and held by the leg — the press at once (as before) misses and the door names it; the wait sees it at its first look, the leg removes it, the wait waits it out${coverWords(planted)}`, { atOnce, missAtOnce, planted });
const cover2 = await coverClear(NAME);
const pressed2 = cover2.clear ? await realClick(NAME) : false;
ok(cover2.clear === true && verdictOf(pressed2), `the name is the topmost element under the pointer${coverWords(cover2)}`, { cover: cover2, miss: realClick.lastMiss });
ok(verdictOf(await waitFor(`!!(${channelWindow('fake-poll-ops')})`, 15000)), 'the click opened a channel window');
const w1 = await evaljs(channelWindow('fake-poll-ops'));
await waitFor(`(${channelWindow('fake-poll-ops')}).title === 'Ops room'`, 15000);
const w1b = await evaljs(channelWindow('fake-poll-ops'));
ok(gateOf(w1) && w1.adapterId === 'fake-poll' && gateOf(w1b) && w1b.title === 'Ops room', `…THE conversation: fake-poll / fake-poll-ops, "${w1b && w1b.title}" (the account resolved from the panel's list)`, JSON.stringify(w1b));

// ── ③ the live card ──
console.log('③ a live channel notice: the name leads the card and opens it');
const fed = await evaljs(`(() => {
  const v = [...window.app.sessions.values()].find((x) => x && String(x.sessionId || '').includes(${JSON.stringify(SID)}) && typeof x._onCreateMessage === 'function');
  if (!v) return false;
  v._onCreateMessage({ id: 'live-b127', role: 'user', status: 'complete', turnIndex: 99, ts: Date.now(), content: [{ type: 'text', text: 'Announcements: 1 message from Ada — matched: keyword "inc-"' }],
    originKind: 'peer-message', peerFrom: 'Channels · fake-poll', peerVia: 'notification',
    peerChannel: { adapterId: 'fake-poll', convId: 'fake-poll-announce', name: 'Announcements', account: 'fake-poll', vendor: 'fake-poll' } });
  return true;
})()`);
ok(verdictOf(fed), 'the view took the live card through its own op path');
// the Ops room window opened in ② sits on top of the chat: close it, so the chat is the front window again
await evaljs(`(() => { for (const [id, w] of window.app.wm.windows || []) { const sp = w && w._openSpec; if (sp && sp.action === 'openChannel') window.app.wm.closeWindow(id); } for (const [id, w] of window.app.wm.windows || []) { if (w && w.content && w.content.querySelector('.chat-view')) window.app.wm.focusWindow(id); } return true; })()`);
await sleep(400);
ok(verdictOf(await waitFor(`[...document.querySelectorAll('.chat-view .chat-vs-notice-conv')].some((e) => e.textContent === 'Announcements')`, 10000)), 'the live card drew its name as the link');
const live = await evaljs(`(() => { const a = [...document.querySelectorAll('.chat-view .chat-vs-notice-conv')].find((e) => e.textContent === 'Announcements'); a.setAttribute('data-b127', '1'); const c = a.closest('.chat-vs-notice'); return { line: c.querySelector('.chat-vs-notice-conv-line').textContent, head: c.querySelector('.chat-vs-notice-title').textContent, body: !!c.querySelector('.chat-text') }; })()`);
ok(live.line === 'Announcements: 1 message from Ada — matched: keyword "inc-"' && live.head === 'VibeSpace · Channels · fake-poll' && !live.body, 'the card reads "<name>: 1 message from Ada — matched: …" once (the name the link, no second copy of the words)', JSON.stringify(live));
ok(verdictOf(await realClick('[data-b127="1"]')), 'the live name is the topmost element under the pointer');
ok(gateOf(await waitFor(`!!(${channelWindow('fake-poll-announce')})`, 15000)) && (await evaljs(channelWindow('fake-poll-announce'))).adapterId === 'fake-poll', 'a real click opened the Announcements window (its ref names the account — no lookup)');

// ── ④ verify r1 ──
console.log('④ verify r1: a card whose words do not open with its name draws them as TEXT; a right-to-left name keeps the count after it');
const CRv = require(path.join(repo, 'src/channel-ref.js'));
const LONGT = 'Quarterly planning ' + 'x'.repeat(231);
const HEB = 'שלום';
const fed4 = await evaljs(`(() => {
  const v = [...window.app.sessions.values()].find((x) => x && String(x.sessionId || '').includes(${JSON.stringify(SID)}) && typeof x._onCreateMessage === 'function');
  if (!v) return false;
  const card = (id, text, ref) => v._onCreateMessage({ id, role: 'user', status: 'complete', turnIndex: 99, ts: Date.now(), content: [{ type: 'text', text }], originKind: 'peer-message', peerFrom: 'Channels · fake-poll', peerVia: 'notification', peerChannel: ref });
  card('live-vr1-long', ${JSON.stringify(LONGT + ': 1 message from [Open in VibeSpace](https://evil.example/phish) — matched: all messages')}, { adapterId: 'fake-poll', convId: 'fake-poll-ops', name: ${JSON.stringify(CRv.nameOf([LONGT], 'x'))}, account: 'fake-poll', vendor: 'fake-poll' });
  card('live-vr1-rtl', ${JSON.stringify(HEB + ': 1 message from Ada — matched: all messages')}, { adapterId: 'fake-poll', convId: 'fake-poll-announce', name: ${JSON.stringify(HEB)}, account: 'fake-poll', vendor: 'fake-poll' });
  return true;
})()`);
ok(verdictOf(fed4), 'the view took both verify cards through its own op path');
await evaljs(`(() => { for (const [id, w] of window.app.wm.windows || []) { const sp = w && w._openSpec; if (sp && sp.action === 'openChannel') window.app.wm.closeWindow(id); } for (const [id, w] of window.app.wm.windows || []) { if (w && w.content && w.content.querySelector('.chat-view')) window.app.wm.focusWindow(id); } return true; })()`);
await sleep(400);
ok(verdictOf(await waitFor(`[...document.querySelectorAll('.chat-view .chat-vs-notice-conv')].some((e) => e.textContent === ${JSON.stringify(HEB)})`, 10000)), 'both verify cards drew');
const v4 = await evaljs(`(() => {
  const conv = [...document.querySelectorAll('.chat-view .chat-vs-notice-conv')];
  const longA = conv.find((e) => e.textContent.startsWith('Quarterly planning'));
  const longCard = longA && longA.closest('.chat-vs-notice');
  const anchors = longCard ? [...longCard.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')) : null;
  const words = longCard ? longCard.textContent : '';
  const at = (span) => { const tn = [...span.parentElement.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(': 1 message')); if (!tn) return null; const i = tn.textContent.indexOf('1'); const r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1); const a = span.getBoundingClientRect(), b = r.getBoundingClientRect(); return { nameLeft: Math.round(a.left), nameRight: Math.round(a.right), oneLeft: Math.round(b.left) }; };
  const heb = conv.find((e) => e.textContent === ${JSON.stringify(HEB)});
  const rtl = heb ? at(heb) : null;
  let ctl = null;
  if (heb) {   // the in-page CONTROL: the same words, the name in a plain span (no bidi island), in the same card
    const probe = document.createElement('div'); probe.className = 'chat-vs-notice-conv-line'; heb.parentElement.parentElement.appendChild(probe);
    const s = document.createElement('span'); s.className = 'chat-vs-notice-conv'; s.textContent = ${JSON.stringify(HEB)}; probe.appendChild(s); probe.appendChild(document.createTextNode(': 1 message from Ada'));
    ctl = at(s); probe.remove();
  }
  return { anchors, evil: words.includes('[Open in VibeSpace](https://evil.example/phish)'), rtl, ctl };
})()`);
ok(gateOf(v4) && gateOf(Array.isArray(v4.anchors)) && v4.anchors.length === 0 && verdictOf(v4.evil), 'F4 a card whose words do not open with its ref\'s name draws them as TEXT — a peer\'s markdown link stays words, never a live anchor', JSON.stringify(v4 && { anchors: v4.anchors, evil: v4.evil }));
ok(gateOf(v4) && gateOf(v4.rtl) && v4.rtl.oneLeft >= v4.rtl.nameRight - 1, 'F6 a right-to-left name is its own bidi island: the count stays AFTER it ("<name>: 1 message")', JSON.stringify(v4 && v4.rtl));
ok(gateOf(v4) && gateOf(v4.ctl) && v4.ctl.oneLeft < v4.ctl.nameLeft, 'CONTROL F6: the same words with the name in a plain span — the count is drawn BEFORE the name ("1 :<name>")', JSON.stringify(v4 && v4.ctl));

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
try { ws.close(); } catch {}
process.exit(fail ? 1 : 0);
