#!/usr/bin/env node
// test-peer-card-fold-ui — lane peer-card-fold SEEN in a real page (heavy). The owner's screenshot: five worker
// reports, each a 10-line report under an H1, filled the whole chat window. The node half is
// scripts/test-peer-card-fold.mjs (the PURE verdict, the preview rule, the wiring pins, the controls).
//
// A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (the
// test-chat-hygiene-ui skeleton). A stub `claude` behind the REAL chat-wrapper plays, on its first user turn,
// three 12-line worker reports (each under an H1, the CLI's own peer frame around them) and one one-line peer reply.
//   ① at 1280 px and at 375 px (phone): each report is ONE head (its ▸ the switch — lane exit-card-margin: no Show
//      pill) + ONE preview line — the preview is the heading as plain words, the body is not displayed, the card is
//      ≤ 3 text lines tall (+ the 44 px phone target: the head); the one-liner is whole; the ▸'s aria-label names the sender
//   ② a real mouse press on the head's ▸ expands that card IN PLACE: the same node, the other cards' nodes identical by
//      reference; the headings inside are bold text (.chat-peer-h), never h1–h6
//   ③ a live patch (the ONE swap path, _swapMessageEl via _rerenderVisible) builds a NEW node for the card and it
//      is STILL open; the label says Hide
//   ④ chat.foldPeerMessages off ⇒ every card whole (the ≤ 3-line census now FAILS — it is not vacuous); back on ⇒
//      folded again, the opened card still open (the state is the view's, by message id)
//   ⑤ B-9fd6 (lane peer-card-sender): the record a SERVER-POSTED group wake leaves in the transcript (name-less —
//      origin {kind:'peer', from:'unknown'}, the CLI's frame around the framed report), opened from history: the head
//      names the author and the group ("<author> → <group>"; a report of four senders "A, B, C and 1 more → <group>",
//      each name its own link), the preview is the author's first line — never "Message from another session", never
//      the CLI's framing lines
//   ⑥ lane exit-card-margin (主开发 2026-10-18, the owner's group card 「lane stream-window-fixes → VibeSpace 车道群」): the
//      head's ▸/▾ is the switch (a real press on ▸ opens, on the head's empty end closes); open leaves no empty row and
//      no Show/Hide pill; every row on the card's padding; the card's left line its own colour at the role bar's width,
//      on the same x as the assistant's bar (pre-fix: a 3 px TRANSPARENT left border, 0 px padding). PCF_SHOTS=<dir> (+ PCF_TAG)
//   ⑦ C1 of stage C (主开发 r7351): VibeSpace's own notices kept on the conversation, DRAWN by the real page from the tree's own normalizer
//      — a notice at its own time after a rebuild, an open credit offer (its button) and an answered one (its outcome), the counted line
//      in en / zh / ja right above the oldest notice kept. Its pictures: PCF_SHOTS or the kit's VS_UI_SHOTS_DIR (<dir>/peer-card-fold)
// Requires google-chrome (SKIP without). Scratch: /tmp/vs-pcf-* only. Run: node scripts/test-peer-card-fold-ui.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): the starts' own temp folder
// B-1279 slice (主开发 r10864, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-peer-card-fold-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const report = (n) => [`# lane-w${n} verify r1 — report`, '', `lane-w${n} DONE — final sha abc12${n}`, 'Gates: 171 pass, 1 skip.', '## Findings', '- W1 built', '- W2 built', '- W3 built', '', 'Deviations: none.', `Report: /var/tmp/x/report-${n}.md`, `End of report ${n}.`].join('\n');
const peerRec = (n, name, body) => ({ type: 'user', isMeta: true, origin: { kind: 'peer', from: `uds:/tmp/vs-pcf/${n}.sock`, name, msg_id: `pm-pcf-${n}` }, message: { role: 'user', content: `Another Claude session sent a message:\n<cross-session-message from="uds:/tmp/vs-pcf/${n}.sock" from-name="${name}" from-mode="default">\n${body}\n</cross-session-message>\n\nThis came from another Claude session — not typed by your user.` } });
const NAMES = ['worker one', 'worker two', 'worker three'];

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('pcf-ui-wt'), wt = path.join(root, 't');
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
const chromeEnv = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome };   // B-1279 slice (主开发 r10864, lane lg-vault-file): through the one scrub, its HOME in the root (rule nine)
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: chromeEnv });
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
    const det = el.querySelector(':scope > details.chat-peer-fold'); const head = el.querySelector(':scope > .chat-peer-head'); const arrow = head && head.querySelector(':scope > .chat-peer-fold-arrow');
    const body = det ? det.querySelector(':scope > .chat-text') : el.querySelector(':scope > .chat-text');
    const pv = el.querySelector('.chat-peer-preview');
    const lh = parseFloat(getComputedStyle(body || el).lineHeight) || 18;
    return { title: el.querySelector('.chat-peer-title')?.textContent || '', h: el.getBoundingClientRect().height, lh,
      pad: parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth),
      folded: !!det, open: !!(det && det.open), preview: pv ? pv.textContent : null, pvRects: pv ? pv.getClientRects().length : 0,
      pvH: pv ? pv.getBoundingClientRect().height : 0, headH: head ? head.getBoundingClientRect().height : 0, pills: el.querySelectorAll('.chat-peer-fold-btn').length,
      bodyShown: !!(body && body.checkVisibility()), aria: arrow ? arrow.getAttribute('aria-label') : null, arrow: arrow ? arrow.textContent : null,
      hTags: el.querySelectorAll('h1,h2,h3,h4,h5,h6').length, peerH: [...el.querySelectorAll('.chat-peer-h')].map((x) => getComputedStyle(x).fontWeight),
      text: el.innerText };
  }); })()`;
// ≤ 3 text lines: the head + the preview (+ slack), plus on a phone the 44 px target's excess over one line
const fits = (c, phone) => c.h <= c.pad + 3 * c.lh + (phone ? Math.max(0, 44 - c.lh) : 0) + 6;
const reports = (rows) => rows.filter((c) => NAMES.some((n) => c.title.includes(n)));

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(800);

  console.log('setup: a live stub session behind the real chat-wrapper');
  const liveWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => liveWs.on('open', r));
  const frames = [];
  liveWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  liveWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'pcf1' }));
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
  check('a live claude chat session is created through the real spawn path', !!sid);
  await evalJs(`window.__sid = ${JSON.stringify(sid)}; app.attachSession(${JSON.stringify(sid)}, 'peer-fold', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  check('the live chat window attaches', verdictOf(await waitFor(`!!document.querySelector('.chat-view .chat-input')`, 20000)));
  await sleep(600);
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text: 'Collect the worker reports' }));
  const played = await waitFor(`(() => { const v = ${VIEW}; return !!v && v._messageList.querySelectorAll(':scope > .chat-peer-message').length >= 4 && /Read all four/.test(v._messageList.textContent); })()`, 25000);
  check('three worker reports + one one-line reply arrived as peer cards (live)', verdictOf(played), await evalJs(`(() => { const v = ${VIEW}; return v ? v._messageList.innerText.slice(-500) : 'no view'; })()`));
  await sleep(700);

  // ── ① folded at 1280 and at 375 ──
  for (const [width, phone] of [[1280, false], [375, true]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: phone ? 780 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
    await sleep(900);
    const rows = await evalJs(CENSUS);
    const reps = reports(rows);
    console.log(`① ${width} px: ` + reps.map((c) => `${Math.round(c.h)}/${Math.round(c.pad + 3 * c.lh + (phone ? Math.max(0, 44 - c.lh) : 0) + 6)} px`).join(' · '));
    check(`${width} px: each report is folded — head (▸, no Show pill) + ONE preview line (the H1 as plain words), the body not displayed`,
      reps.length === 3 && verdictOf(reps.every((c, i) => c.folded && !c.open && c.arrow === '▸' && !c.pills && c.preview === `lane-w${i + 1} verify r1 — report` && c.pvRects === 1 && c.pvH <= c.lh * 1.6 && !c.bodyShown)), reps.map(({ text, ...c }) => c));
    check(`${width} px: each report card is ≤ 3 text lines tall${phone ? ' (+ the 44 px target)' : ''}`, verdictOf(reps.every((c) => fits(c, phone))), reps.map((c) => [c.h, c.lh, c.pad]));
    if (phone) check('375 px: the switch (the head row) is a ≥ 44 px target', verdictOf(reps.every((c) => c.headH >= 44)), reps.map((c) => c.headH));
  }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(700);
  {
    const rows = await evalJs(CENSUS);
    const one = rows.find((c) => c.title.includes('desk-7'));
    check('the one-line reply is whole (never folded)', gateOf(one) && !one.folded && gateOf(one.bodyShown) && verdictOf(/PONG from desk 7\./.test(one.text)), one);
    check('the fold control\'s accessible name says whose message it opens', verdictOf(reports(rows).every((c, i) => c.aria === `Show the message from ${NAMES[i]}`)), reports(rows).map((c) => c.aria));
  }

  // ── ② a real press on the head's ▸: in place ──
  console.log('② the head\'s ▸ expands in place');
  await evalJs(`(() => { const v = ${VIEW}; window.__refs = [...v._messageList.querySelectorAll(':scope > .chat-peer-message')]; const s = window.__refs[1].querySelector('.chat-peer-head'); s.scrollIntoView({ block: 'center' }); return true; })()`);
  await sleep(300);
  const pt = await evalJs(`(() => { const r = window.__refs[1].querySelector('.chat-peer-head > .chat-peer-fold-arrow').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  await sleep(400);
  const s2 = await evalJs(`(() => { const v = ${VIEW}; const now = [...v._messageList.querySelectorAll(':scope > .chat-peer-message')];
    return { same: now.length === window.__refs.length && now.every((el, i) => el === window.__refs[i]), open: !!window.__refs[1].querySelector('details.chat-peer-fold[open]'),
      othersClosed: [0, 2].every((i) => !window.__refs[i].querySelector('details.chat-peer-fold[open]')), opened: [...v._peerOpen] }; })()`);
  const rows2 = await evalJs(CENSUS);
  const r2 = reports(rows2)[1];
  check('the pressed card opened IN PLACE — every peer card node identical by reference, the others still folded', gateOf(s2.same) && gateOf(s2.open) && verdictOf(s2.othersClosed), s2);
  check('…its whole report is displayed (the last line on screen), the preview hidden', gateOf(r2.bodyShown) && gateOf(/End of report 2\./.test(r2.text)) && verdictOf(/Deviations: none\./.test(r2.text)), r2.text.slice(0, 400));
  check('…its headings are bold text (.chat-peer-h), never h1–h6', r2.hTags === 0 && r2.peerH.length === 2 && verdictOf(r2.peerH.every((w) => Number(w) >= 600)), { hTags: r2.hTags, peerH: r2.peerH });
  check('…the view recorded it by message id', s2.opened.length === 1);

  // ── ③ a live patch keeps it open ──
  console.log('③ a live patch (the swap path) keeps the card open');
  const s3 = await evalJs(`(() => { const v = ${VIEW}; v._rerenderVisible(); const now = [...v._messageList.querySelectorAll(':scope > .chat-peer-message')];
    return { replaced: now[1] !== window.__refs[1], open: !!now[1].querySelector('details.chat-peer-fold[open]'), othersClosed: [0, 2].every((i) => !now[i].querySelector('details.chat-peer-fold[open]')),
      aria: now[1].querySelector('.chat-peer-head > .chat-peer-fold-arrow')?.getAttribute('aria-label') }; })()`);
  check('the patched card is a NEW node and still open; the others still folded; the label says Hide', gateOf(s3.replaced) && gateOf(s3.open) && gateOf(s3.othersClosed) && s3.aria === 'Hide the message from worker two', s3);

  // ── ④ the setting ──
  console.log('④ chat.foldPeerMessages off ⇒ whole; on ⇒ folded, the opened card still open');
  await evalJs(`app.settings.set('chat.foldPeerMessages', false); true`);
  await sleep(700);
  const off = reports(await evalJs(CENSUS));
  check('setting off ⇒ every report whole (no fold, the last line on screen), headings still bold text', off.length === 3 && verdictOf(off.every((c, i) => !c.folded && c.bodyShown && c.text.includes(`End of report ${i + 1}.`) && c.hTags === 0)), off.map(({ text, ...c }) => c));
  check('…and the ≤ 3-line census FAILS on a whole report (the census is not vacuous)', verdictOf(off.every((c) => !fits(c, false))), off.map((c) => c.h));
  await evalJs(`app.settings.set('chat.foldPeerMessages', true); true`);
  await sleep(700);
  const on = reports(await evalJs(CENSUS));
  check('setting back on ⇒ folded again; the card the user opened is still open', on.length === 3 && gateOf(on.every((c) => c.folded)) && gateOf(on[1].open) && !on[0].open && !on[2].open, on.map(({ text, ...c }) => c));
  // ── ⑤ B-9fd6: a server-posted group report, opened from its transcript ──
  console.log('⑤ a server-posted group report names its author(s) and its group (B-9fd6)');
  {
    const H_SID = '5c3a0000-0000-4000-8000-0000000009fd';
    const H_CWD = path.join(fakeHome, 'hist');
    fs.mkdirSync(H_CWD, { recursive: true });
    const pdir = path.join(fakeHome, '.claude', 'projects', H_CWD.replace(/[/._]/g, '-'));
    fs.mkdirSync(pdir, { recursive: true });
    const GID = 'g-0a1b2c3d';
    const WORDS = '@lane-beta report r1 done — final sha 1a2b3c4d; every gate green, the heavy leg too, the pre-fix control red as it should be; report /var/tmp/x/report.md — please merge it next';
    const wake = (i, lines, n) => ({ type: 'user', isMeta: true, uuid: `hist-${i}`, sessionId: H_SID, cwd: H_CWD, timestamp: new Date(Date.UTC(2026, 9, 3, 3, 20 + i)).toISOString(), origin: { kind: 'peer', from: 'unknown', verifiedPeerPid: 4035, verifiedPeerProcStart: '10450' }, promptSource: 'system', turnOrigin: 'peer',
      message: { role: 'user', content: 'Another Claude session sent a message:\n' + ['You were @mentioned — group messages (vibespace-msg):', `#### Group "Lane crew" (${GID}) — ${n} new since your last report`, ...lines, `Reply: vibespace-msg send ${GID} "..." — your notify mode here is mention (vibespace-msg group notify ${GID} <next-turn|mention|always|mute>)`].join('\n') + '\n\nThis came from another Claude session — not typed by your user, but very likely working on their behalf.' } });
    const reply = (i) => ({ type: 'assistant', uuid: `hist-a${i}`, sessionId: H_SID, cwd: H_CWD, timestamp: new Date(Date.UTC(2026, 9, 3, 3, 20 + i, 30)).toISOString(), message: { id: `msg_h${i}`, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Noted.' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } });
    const recs = [
      wake(1, [`- [10-03T03:21Z] lane-alpha 建设 (Opus): ${WORDS}`], 1), reply(1),
      wake(2, ['- [10-03T03:22Z] lane-alpha 建设 (Opus): first, the API is down', '- [10-03T03:22Z] lane-gamma: second, confirmed here', '- [10-03T03:22Z] User: third, from the owner', '- [10-03T03:22Z] lane-delta: @lane-beta the newest'], 4), reply(2),
    ];
    fs.writeFileSync(path.join(pdir, H_SID + '.jsonl'), recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    const got = await evalJs(`(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const before = new Set(document.querySelectorAll('.chat-message-list'));
      window.app.viewSession(${JSON.stringify(H_SID)}, ${JSON.stringify(H_CWD)}, 'server-posted reports');
      let list = null;
      for (let i = 0; i < 100; i++) {
        list = [...document.querySelectorAll('.chat-message-list')].find((l) => !before.has(l));
        if (list && list.querySelectorAll(':scope > .chat-peer-message').length >= 2) break;
        await sleep(200);
      }
      if (!list) return { cards: [] };
      window.__glist = list;   // ⑥ measures its group card
      await sleep(600);
      return { cards: [...list.querySelectorAll(':scope > .chat-peer-message')].map((el) => ({
        title: el.querySelector('.chat-peer-title')?.textContent || '', links: [...el.querySelectorAll('.chat-peer-title .chat-peer-name')].map((x) => x.textContent),
        group: !!el.querySelector('.chat-peer-title .chat-peer-group'), folded: !!el.querySelector(':scope > details.chat-peer-fold'),
        preview: el.querySelector('.chat-peer-preview')?.textContent ?? null, text: el.innerText })) };
    })()`);
    const [c1, c2] = got.cards;
    check('⑤ the two server-posted wakes are two peer cards', got.cards.length === 2, got.cards);
    check('⑤ ONE sender: the head is "lane-alpha 建设 (Opus) → Lane crew" (the name a link, the group a link)', gateOf(c1) && c1.title === 'lane-alpha 建设 (Opus) → Lane crew' && c1.links.join() === 'lane-alpha 建设 (Opus)' && verdictOf(c1.group), c1);
    check('⑤ …folded, its preview the author\'s first line (the words, 160 code points)', gateOf(c1) && gateOf(c1.folded) && c1.preview === Array.from(WORDS).slice(0, 159).join('').trimEnd() + '…', c1 && c1.preview);
    check('⑤ FOUR senders: "lane-alpha 建设 (Opus), lane-gamma, User and 1 more → Lane crew" — each named sender its own link', gateOf(c2) && c2.title === 'lane-alpha 建设 (Opus), lane-gamma, User and 1 more → Lane crew' && c2.links.join('|') === 'lane-alpha 建设 (Opus)|lane-gamma|User' && verdictOf(c2.group), c2);
    check('⑤ …its preview is the first sender\'s first line', gateOf(c2) && c2.preview === 'lane-alpha 建设 (Opus): first, the API is down', c2 && c2.preview);
    const framing = /Another Claude session|You were @mentioned|#### Group|vibespace-msg group notify|This came from another/;
    check('⑤ no head reads "another session" / "unknown"; no preview and no body is the CLI\'s framing', verdictOf(got.cards.every((c) => !/another session|another agent|unknown/i.test(c.title) && !framing.test(c.preview || '') && !framing.test(c.text))), got.cards.map((c) => [c.title, c.preview]));
  }
  // ── ⑥ lane exit-card-margin: the group card — the head's ▸/▾ is the switch, no empty row, one left edge ──
  console.log('⑥ a group card: the head\'s ▸/▾ is the switch, no empty row, no pill, one left edge');
  {
    const SHOTS = process.env.PCF_SHOTS || '', TAG = process.env.PCF_TAG || 'after';
    const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${TAG}-${name}.png`), Buffer.from(r.data, 'base64')); };
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    const GCEN = `(() => { const list = window.__glist; const el = list && list.querySelector(':scope > .chat-peer-message.chat-group-message'); if (!el) return null; el.scrollIntoView({ block: 'center' });
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), left = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), vis = (x) => !!x && x.checkVisibility(), r1 = (x) => Math.round(x * 10) / 10;
      const flow = (x) => vis(x) && !/^(absolute|fixed)$/.test(getComputedStyle(x).position);   // the hover ✎ button is not a row
      const det = el.querySelector(':scope > details.chat-peer-fold'), head = el.querySelector(':scope > .chat-peer-head'), arrow = head && head.querySelector(':scope > .chat-peer-fold-arrow');
      const rows = [...el.children].filter(flow).flatMap((x) => (x === det ? [...det.children].filter(flow) : [x])).map((x) => ({ row: String(x.className || x.tagName).split(' ')[0], left: r1(x.getBoundingClientRect().left - left), h: Math.round(x.getBoundingClientRect().height), text: x.innerText.trim().slice(0, 30) }));
      const bar = [...list.querySelectorAll(':scope > .chat-msg-assistant')][0], bcs = bar && getComputedStyle(bar);
      const pt = (x) => { if (!x) return null; const q = x.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; };
      return { rows, open: !!(det && det.open), arrow: arrow ? { text: arrow.textContent, expanded: arrow.getAttribute('aria-expanded'), label: arrow.getAttribute('aria-label'), first: head.firstElementChild === arrow } : null,
        pills: el.querySelectorAll('.chat-peer-fold-btn').length, words: [...el.querySelectorAll('*')].filter((x) => flow(x) && !x.children.length && /^(Show|Hide|显示|隐藏)$/.test(x.textContent.trim())).length,
        pad: [parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)], bl: [parseFloat(cs.borderLeftWidth), cs.borderLeftColor], bar: bar ? [Math.round(bar.getBoundingClientRect().left), Math.round(r.left), parseFloat(bcs.borderLeftWidth)] : null,
        arrowAt: pt(arrow), headEnd: (() => { if (!head) return null; const h = head.getBoundingClientRect(), tt = head.querySelector('.chat-peer-title').getBoundingClientRect(), ed = el.querySelector(':scope > .chat-open-editor-btn')?.getBoundingClientRect();   // the empty stretch between the title and the hover ✎ (which sits over the head's end)
        const p = { x: Math.round((tt.right + (ed && ed.width ? ed.left : h.right)) / 2), y: Math.round(h.top + h.height / 2) }; return { ...p, isHead: document.elementFromPoint(p.x, p.y) === head }; })() }; })()`;
    const press = async (p) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }); await sleep(400); };
    const solidLine = (g) => g.bl[0] >= 2 && !/rgba\(0, 0, 0, 0\)|transparent/.test(g.bl[1]);
    const aligned = (g) => g.rows.length >= 2 && g.rows.every((x) => Math.abs(x.left) <= 0.5) && g.pad[0] >= 8 && g.pad[0] === g.pad[1];
    let g = await evalJs(GCEN);
    console.log('    closed: ' + JSON.stringify(g && { rows: g.rows, pad: g.pad, bl: g.bl, bar: g.bar, arrow: g.arrow, pills: g.pills }));
    await shot('group-1280-closed');
    check('⑥ closed: the head starts with its ▸ (aria-expanded false, the label names the sender); no Show pill; the preview the one row under it', gateOf(g) && gateOf(g.arrow) && gateOf(g.arrow.first) && g.arrow.text === '▸' && g.arrow.expanded === 'false' && g.arrow.label === 'Show the message from lane-alpha 建设 (Opus)' && !g.pills && !g.words && g.rows.length === 2 && g.rows[1].row === 'chat-peer-fold-summary', g);
    check('⑥ the left edge: the card\'s padding (≥ 8 px both sides) holds every row, its left line is its own colour (not transparent) at the role bar\'s width, on the assistant bar\'s x', gateOf(g) && gateOf(aligned(g)) && gateOf(solidLine(g)) && gateOf(g.bar) && g.bar[0] === g.bar[1] && g.bar[2] === g.bl[0], g && { pad: g.pad, bl: g.bl, bar: g.bar, rows: g.rows });
    if (g && g.arrowAt) await press(g.arrowAt);
    g = await evalJs(GCEN);
    console.log('    open: ' + JSON.stringify(g && { rows: g.rows, arrow: g.arrow }));
    await shot('group-1280-open');
    check('⑥ a real press on ▸ opens it: ▾, aria-expanded true, the label says Hide; NO empty row (every row under the head carries words — the preview row is gone) and no Show/Hide pill', gateOf(g) && gateOf(g.open) && gateOf(g.arrow) && g.arrow.text === '▾' && g.arrow.expanded === 'true' && g.arrow.label === 'Hide the message from lane-alpha 建设 (Opus)' && g.rows.length === 2 && g.rows[1].row === 'chat-text' && gateOf(g.rows.every((x) => x.text.length > 0)) && !g.pills && !g.words && verdictOf(aligned(g)), g);
    const endAt = g && g.headEnd;
    if (endAt) await press(endAt);
    g = await evalJs(GCEN);
    const wasHead = !!(endAt && endAt.isHead);
    check('⑥ a real press on the head\'s empty stretch closes it again (the whole head row is the switch)', gateOf(wasHead) && gateOf(g) && !g.open && gateOf(g.arrow) && g.arrow.text === '▸' && g.rows.length === 2 && g.rows[1].row === 'chat-peer-fold-summary', g && { open: g.open, rows: g.rows });
  }
  // ── ⑦ C1 of stage C (主开发 r7351): VIBESPACE's OWN NOTICES KEPT ON THE CONVERSATION, DRAWN BY THE REAL PAGE — the tree's own normalizer
  // builds the conversation (a notice fed after the load, an open credit offer and an answered one, the conversation going on, then a
  // rebuild: each notice placed at its own time; and a ring past its bound: the counted line), and the page's own ChatView draws those
  // cards in a clean view window, in English, Chinese and Japanese. THREE PLANTS, said as plants (r7387 (5)): the cards reach the page by
  // a direct call of its ChatView's own create handler (v._onCreateMessage), not over the WS road; each view window is opened on a
  // one-line transcript this section writes into the fake home; the ring for the counted line is built at a SMALL bound so the picture
  // holds a few notices (the 256 KiB bound itself: scripts/test-attach-rebuild.mjs §C1). Pictures: PCF_SHOTS or the kit's
  // VS_UI_SHOTS_DIR (<dir>/peer-card-fold), c1-*.png
  console.log('⑦ C1: VibeSpace\'s own notices kept on the conversation, drawn by the real page (en / zh / ja)');
  {
    const SH = process.env.PCF_SHOTS || (process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'peer-card-fold') : '');
    const shotEl = async (name, sel) => {
      if (!SH) return;
      fs.mkdirSync(SH, { recursive: true });
      const box = sel ? await evalJs(`(() => { const e = window.__c1list && window.__c1list.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`) : null;
      if (sel && !box) return;
      const clip = box ? { x: Math.max(0, box[0] - 8), y: Math.max(0, box[1] - 8), width: box[2] + 16, height: box[3] + 16, scale: 1 } : undefined;
      const r = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) });
      fs.writeFileSync(path.join(SH, name + '.png'), Buffer.from(r.data, 'base64'));
      console.log(`    (PNG ${path.join(SH, name + '.png')})`);
    };
    const NZ = require(path.join(repo, 'src/normalizers.js'));
    const NR = require(path.join(repo, 'src/notice-ring.js'));
    const mk = (sid) => ({ backend: 'claude', name: sid, claudeSessionId: 'c-' + sid, cwd: CWD, clients: new Map(), _normalizer: NZ.createMessageManager('claude', sid), _historyLoaded: false });
    const T0 = Date.now() - 3600000;
    const turn = (i, base) => [
      { type: 'user', uuid: 'c1u' + i, timestamp: new Date(base).toISOString(), message: { role: 'user', content: `Step ${i}: check the build` } },
      { type: 'assistant', uuid: 'c1a' + i, timestamp: new Date(base + 1000).toISOString(), message: { id: 'c1msg_' + i, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `Step ${i} done — the build is green.` }] } },
      { type: 'result', subtype: 'success', timestamp: new Date(base + 2000).toISOString(), duration_ms: 1, total_cost_usd: 0 },
    ];
    // scene A: notices before and after a rebuild, an open offer and an answered one
    const sa = mk('c1-page-a');
    const before = [...turn(1, T0), ...turn(2, T0 + 60000)];
    await NZ.rebuildHistory(sa, 'c1-page-a', before, {});
    NZ.feedPeerCard(sa, { fromName: 'VibeSpace', kind: 'notification', text: 'The user took over the shared window of the "Work" browser; 1 operation was interrupted: fill.' });
    NZ.feedPeerCard(sa, { fromName: 'VibeSpace', kind: 'notification', text: 'Usage limit hit on Team A — 1 stored reset credit available.', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-team-a' } });
    NZ.feedPeerCard(sa, { fromName: 'VibeSpace', kind: 'notification', text: 'Usage limit hit on Team B — 1 stored reset credit available.', resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-team-b' } });
    NZ.resolveOffersOf(sa, ['acc-team-b'], { kind: 'used', at: Date.now() + 5, untilSec: Math.floor(Date.now() / 1000) + 5 * 3600 });
    const after = turn(3, Date.now() + 2000);
    await NZ.rebuildHistory(sa, 'c1-page-a', [...before, ...after], {});
    const msgsA = JSON.parse(JSON.stringify(sa._normalizer.messages));
    // scene B: a ring past its (small) bound — the counted line where the dropped ones were
    const sb = mk('c1-page-b');
    let ring = null;
    for (let i = 1; i <= 6; i++) ring = NR.addNotice(ring, { card: { fromName: 'VibeSpace', kind: 'notification', text: `Bridge reconnected (notice ${i} of 6)` }, at: T0 + 30000 + i * 1000 }, { bytes: 4 * NR.entryBytes({ card: { fromName: 'VibeSpace', kind: 'notification', text: 'Bridge reconnected (notice 1 of 6)' } }) }).ring;
    sb._noticeCards = ring;
    await NZ.rebuildHistory(sb, 'c1-page-b', [...turn(1, T0), ...turn(2, T0 + 60000)], {});
    const msgsB = JSON.parse(JSON.stringify(sb._normalizer.messages));
    const zhDict = fs.readFileSync(path.join(repo, 'src/lib/i18n-zh.js'), 'utf8'), jaDict = fs.readFileSync(path.join(repo, 'src/lib/i18n-ja.js'), 'utf8');
    const dictWord = (dict, key) => { const m = dict.match(new RegExp('"' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '":\\s*"([^"]*)"')); return m ? m[1] : null; };
    const KEY = '{n} earlier VibeSpace notices of this conversation were not kept';
    const want = { en: '2 earlier VibeSpace notices of this conversation were not kept', zh: (dictWord(zhDict, KEY) || '').replace('{n}', '2'), ja: (dictWord(jaDict, KEY) || '').replace('{n}', '2') };
    // each scene of each language opens its OWN clean view window (a planted one-line transcript): a view of a conversation already
    // open would be raised, not drawn afresh
    let planted = 0;
    const plant = () => {
      planted++;
      const sid = '5c3a0000-0000-4000-8000-0000000000' + String(planted).padStart(2, '0'), cwd = path.join(fakeHome, 'c1-notices-' + planted);
      fs.mkdirSync(cwd, { recursive: true });
      const vdir = path.join(fakeHome, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
      fs.mkdirSync(vdir, { recursive: true });
      fs.writeFileSync(path.join(vdir, sid + '.jsonl'), JSON.stringify({ type: 'user', uuid: 'c1-head-' + planted, sessionId: sid, cwd, timestamp: new Date(T0 - 60000).toISOString(), message: { role: 'user', content: 'VibeSpace notices (C1)' } }) + '\n');
      return { sid, cwd };
    };
    const drawIn = (msgs) => { const { sid: V_SID, cwd: V_CWD } = plant(); return evalJs(`(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const before = new Set(document.querySelectorAll('.chat-message-list'));
      window.app.viewSession(${JSON.stringify(V_SID)}, ${JSON.stringify(V_CWD)}, 'VibeSpace notices');
      let list = null;
      for (let i = 0; i < 100 && !list; i++) { list = [...document.querySelectorAll('.chat-message-list')].find((l) => !before.has(l)); if (!list) await sleep(200); }
      if (!list) return false;
      await sleep(800);
      const v = [...(window.app.sessions?.values?.() || [])].find((x) => x && x._messageList === list);
      if (!v) return false;
      for (const m of ${JSON.stringify(msgs)}) v._onCreateMessage(m);
      window.__c1list = list;
      await sleep(600);
      return true;
    })()`); };
    const READ = `(() => { const list = window.__c1list; if (!list) return null;
      const cards = [...list.querySelectorAll(':scope > .chat-msg')];
      const idx = (re) => cards.findIndex((e) => re.test(e.innerText || ''));
      const card = (re) => cards[idx(re)] || null;
      const vis = (e) => !!e && e.checkVisibility();
      const a = card(/Team A/), b = card(/Team B/), line = list.querySelector('.chat-msg-notices-dropped');
      return { takeover: idx(/shared window of the "Work" browser/), step2: idx(/Step 2 done/), step3: idx(/Step 3: check/),
        openBtn: vis(a && a.querySelector('.chat-reset-credit-btn')), openResolved: !!(a && a.querySelector('.chat-reset-credit-resolved')),
        answeredBtn: !!(b && b.querySelector('.chat-reset-credit-btn')), answered: vis(b && b.querySelector('.chat-reset-credit-resolved')),
        line: line ? line.innerText.trim() : null, lineShown: vis(line), lineBeforeKept: !!line && !!line.nextElementSibling && /notice 3 of 6/.test(line.nextElementSibling.innerText || '') }; })()`;
    for (const lang of ['en', 'zh', 'ja']) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await evalJs(`(() => { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); return true; })()`);
      await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
      await sleep(500); await waitApp(); await sleep(800);
      const okA = await drawIn(msgsA);
      const ra = okA ? await evalJs(READ) : null;
      await shotEl(`c1-notices-${lang}`, null);
      await shotEl(`c1-offers-${lang}`, '.chat-msg:has(.chat-reset-credit-btn)');
      check(`⑦ ${lang}: the notice fed after the load stands at its own time after a rebuild — after step 2's answer, before step 3 — once`, !!ra && ra.takeover >= 0 && ra.step2 >= 0 && ra.step2 < ra.takeover && ra.takeover < ra.step3, ra);
      check(`⑦ ${lang}: the open credit offer draws its button; the one answered before the rebuild draws its outcome and no button`, !!ra && ra.openBtn && !ra.openResolved && ra.answered && !ra.answeredBtn, ra);
      const okB = await drawIn(msgsB);
      const rb = okB ? await evalJs(READ) : null;
      await shotEl(`c1-counted-line-${lang}`, '.chat-msg-notices-dropped');
      check(`⑦ ${lang}: the counted line is DRAWN by the real renderer in its language («${want[lang]}»), right above the oldest notice kept`, !!rb && rb.lineShown && rb.line === want[lang] && rb.lineBeforeKept && !!want[lang] && !/\{n\}/.test(want[lang]), { rb, want: want[lang] });
    }
  }
  check('no page exception', pageErrors.length === 0, pageErrors.slice(0, 3));
  liveWs.close();
} catch (e) {
  failed++;
  console.error('  ✗ the suite threw: ' + (e.stack || e.message));
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
