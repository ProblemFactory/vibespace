#!/usr/bin/env node
// SEARCH EVERYTHING — the chrome leg (lane global-search-chrome, 2026-10-05; heavy; the leg lane global-search cut at
// budget). A worktree server on a free port over a scratch HOME seeded with the builder's fixtures
// (scripts/fixtures/global-search: the claude JSONL — padded with 60 later turns so its first message sits far above
// the fold — and the codex rollout), and one
// fake-claude live session whose Write record files note.md as an artifact (the registry's own door into the index).
// The index is built by the REAL backfill (60 s after boot) — the suite waits on GET /api/search/status, never a sleep.
//   ① ⚙ Tools ▸ Search everything… opens the `search` window; a second open focuses the same one (singleton)
//   ⑦ before the index is built the window says so from /status and PATCHES that line in place (Indexing N of M… —
//      one /status answer held at `running` through CDP Fetch: the real 2-conversation walk takes milliseconds — →
//      the real counts) — never a line that stays for ever; a query of only operators says "No matches", never an error
//   ② a 2-character Chinese query lists BOTH conversations, grouped under their names, snippets whose <mark>s are the
//      hit; the list is built from text nodes only (a peer's `<img onerror>` stays text)
//   ⑥ the scope chips filter IN PLACE: the rows that stay are the same nodes (keyed), Files lists the artifact only
//   ③ ↓ + Enter on the padded conversation's first-message hit opens it (dead ⇒ read-only history) and the message is
//      IN the chat viewport (a rect probe); the codex conversation's hit lands too
//   ④ the artifact hit opens the Doc window on note.md
//   ⑤ Ctrl+K: nothing named like the text ⇒ the "Search conversations and files for '…'" row is the only row; Enter
//      on it opens the window with the query
//   ⑨ Ctrl+Shift+F opens the window from a chat composer (the composer keeps its text); inside a terminal the terminal
//      owns its keys (the core rule): no window, no double action
//   ⑩ a message that its conversation was rewound past says so in its row, and the press lands on the struck card; beside the count it says how many conversations are still being read, then how many were not searched, or not all of them: a press lists them by
//      their why, one opens its conversation, and Back brings the results again (row B-333c)
//   ⑧ zh and ja words in the window; a 390 px phone page: the list fills, the chips wrap, nothing clipped (rect census)
// SKIPs with evidence without chrome / dtach. Free ports, scratch dirs only; no real vendor CLI is ever run.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { claudeTalk, CONV } from './lib/claude-talk.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice B (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice B (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice B (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-global-search-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 1200) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FIX = path.join(repo, 'scripts/fixtures/global-search');
const ROOT = scratch('global-search-ui');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const PORT = await freePort(), CDP = await freePort(), BIN = path.join(ROOT, 'bin'), fakeHome = scratchHome('global-search-ui-home', fs); fs.mkdirSync(BIN);
// B-1279 hub slice B (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const env = { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PATH: [BIN, pathWithout(['claude', 'codex'])].join(':'), CLAUDE_CMD: path.join(BIN, 'claude'), CODEX_CMD: path.join(BIN, 'codex'), PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
// no real program of a stand-in's name is in reach of the hub (r19540): asked before anything is started
standInsOnly({ names: ['claude', 'codex'], searchPath: env.PATH, roots: [ROOT] });
const procs = new Set(); const worktrees = new Set();
function cleanup() {
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  try { endRootedProcesses(ROOT); } catch { }
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });

const SID = '0f5e1a00-0000-4000-8000-00000000a001', TA = '0199aaaa-0000-7000-8000-00000000c0a1';
const HIT = 'Gmail 的限额什么时候刷新', XSS = '限额 <img src=x onerror="window.__gsXss=1"> 与 <b>粗体</b>';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!dtachOk) skip('dtach is not installed — the live session (the artifact door) cannot be created here');
else await (async () => {
  // ── the fixtures (scratch HOME only): the builder's claude JSONL + 60 later turns (one carries a peer's markup) ──
  const rec = (role, uuid, ts, text) => JSON.stringify(role === 'user'
    ? { type: 'user', uuid, sessionId: SID, timestamp: ts, cwd: '/w/proj', message: { role: 'user', content: text } }
    : { type: 'assistant', uuid, sessionId: SID, timestamp: ts, message: { id: 'msg_' + uuid, role: 'assistant', model: 'claude-fixture', content: [{ type: 'text', text }] } });
  const pad = [];
  for (let i = 0; i < 60; i++) {
    const ts = new Date(Date.UTC(2026, 9, 5, 9, 1 + i)).toISOString();
    pad.push(rec('user', `p-u${i}`, ts, `Padding question ${i}: walk the next step of the plan.`));
    pad.push(rec('assistant', `p-a${i}`, ts, i === 30 ? XSS : `Padding answer ${i}.\n\nThe plan moves one step: read, check, write.\n\n- a line\n- another line\n- a third line`));
  }
  const proj = path.join(fakeHome, '.claude/projects/-w-proj'); fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, SID + '.jsonl'), fs.readFileSync(path.join(FIX, `claude-${SID}.jsonl`), 'utf-8').trimEnd() + '\n' + pad.join('\n') + '\n');
  // …and one that was rewound (row B-333c): the first message of it that stands struck
  const SB = 'c1a0de00-0000-4000-8000-0000000b0001', back = claudeTalk(4, 30).map((r) => JSON.parse(JSON.stringify(r).replaceAll(CONV, SB))); fs.writeFileSync(path.join(proj, SB + '.jsonl'), back.map((r) => JSON.stringify(r) + '\n').join(''));
  const struck = (() => { const mm = require(path.join(repo, 'src/normalizers.js')).createMessageManager('claude', 'x', { threadId: SB }); mm.convertHistory(back.map((r) => structuredClone(r))); const of = (m) => (m.content.find((b) => b.type === 'text') || {}).text || '', said = mm.messages.map(of); return mm.messages.filter((m) => m.role === 'assistant' && m.rewound && m.rewound !== 'superseded').map(of).map((x) => x.split(' ').slice(0, 2).join(' ')).find((x) => /\d+\.\d+/.test(x) && said.filter((y) => y.startsWith(x + ' ') || y === x).length === 1) || ''; })();
  const cdir = path.join(fakeHome, '.codex/sessions/2026/10/05'); fs.mkdirSync(cdir, { recursive: true });
  fs.copyFileSync(path.join(FIX, 'codex-rollout-a.jsonl'), path.join(cdir, `rollout-2026-10-05T10-00-00-${TA}.jsonl`));


  // ── the fake claude (the live session): files note.md through a Write record on its stream, then idles ──
  const wt = path.join(ROOT, 'wt'), LIVE = path.join(ROOT, 'live');
  for (const d of [BIN, LIVE]) fs.mkdirSync(d, { recursive: true });
  const NOTE = path.join(LIVE, 'note.md'); fs.copyFileSync(path.join(FIX, 'note.md'), NOTE);
  const lines = [
    { type: 'system', subtype: 'init', session_id: '5e551000-0000-4000-8000-0000000a0001', cwd: LIVE, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] },
    { type: 'assistant', session_id: '5e551000-0000-4000-8000-0000000a0001', message: { id: 'msg_live_1', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'tu_live_1', name: 'Write', input: { file_path: NOTE, content: fs.readFileSync(NOTE, 'utf-8') } }] } },
  ];
  fs.writeFileSync(path.join(ROOT, 'live.jsonl'), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) ;; *) exec sleep 600;; esac\nsleep 1; cat '${path.join(ROOT, 'live.jsonl')}'\nexec sleep 600\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(BIN, 'codex'), `#!/bin/sh\ncase " $* " in *" --version "*) echo 'codex-cli 0.0.0-fake'; exit 0;; esac\nexec sleep 600\n`, { mode: 0o755 });

  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
  // the WORKING tree is what is judged (a pre-commit run tests what is about to ship)
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  const esbuild = require(path.join(repo, 'node_modules', 'esbuild'));
  await esbuild.build({ entryPoints: [path.join(wt, 'src/client.js')], bundle: true, outfile: path.join(wt, 'public/bundle.js'), format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, logLevel: 'silent' });
  let journal = '';
  const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv); srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 40000)), 'the worktree server booted', journal.slice(-800))) return;
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const msgs = []; ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
  const create = async (reqId, o) => { ws.send(JSON.stringify({ type: 'create', cols: 80, rows: 24, reqId, ...o })); await until(() => msgs.some((m) => m.type === 'created' && m.reqId === reqId), 15000); return msgs.find((m) => m.type === 'created' && m.reqId === reqId)?.sessionId || null; };
  const live = await create('live', { backend: 'claude', mode: 'chat', cwd: LIVE });
  const term = await create('term', { backend: 'shell', mode: 'terminal', cwd: ROOT });
  const status = async () => { try { return await (await fetch(`http://127.0.0.1:${PORT}/api/search/status`)).json(); } catch { return null; } };
  let chrome = null, cdp = null;
  try {
  ok(!!live && !!term, 'a fake-claude chat session and a shell terminal were created', journal.slice(-600));

  // B-1279 hub slice B (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(ROOT, 'chrome')}`, '--window-size=1280,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
  procs.add(chrome);
  let target = null; for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page'); } catch { } if (!target) await sleep(250); }
  if (!ok(!!target, 'chrome exposed a CDP page target')) return;
  cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map(); const pageErrors = [];
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(String(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '').slice(0, 300)); });
  const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
  const S = JSON.stringify;
  let holdRunning = false; // ⑦: while set, a /status answer the page asks for is the real one with the walk shown RUNNING
  let addIndex = null;      // ⑩: while set, each answer of the index, a search's and /status's, is the real one with these fields beside it
  let holdStatus = null;    // ⑦'s CONTROL: while an array, a /status request the page asks for waits in it UNANSWERED (released by answerStatus)
  const answerStatus = async (requestId) => {
    const real = (await status()) || {};
    const body = holdRunning ? { ...real, backfill: { ...(real.backfill || {}), running: true, done: 1, total: 2 }, index: real.index ? { ...real.index, lastBuild: null } : real.index } : real;
    send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') });
  };
  cdp.on('message', async (d) => {
    const m = JSON.parse(d); if (m.method !== 'Fetch.requestPaused') return;
    if (addIndex) { const u = m.params.request.url, real = await (await fetch(u)).json(), body = u.includes('/api/search/status') ? { ...real, ...addIndex } : { ...real, index: { ...real.index, ...addIndex }, hits: (real.hits || []).map((h) => ((addIndex.missedList || []).some((u) => u.part && u.sid === h.sid) ? { ...h, part: true } : h)) }; send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') }); return; }
    if (holdStatus) { holdStatus.push(m.params.requestId); return; }
    await answerStatus(m.params.requestId);
  });
  const ev = async (js) => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { const app = window.app, wm = app.wm; const sw = () => [...wm.windows.values()].find((w) => w.type === 'search') || null; const q = (s) => sw()?.content.querySelector(s) || null; const qa = (s) => [...(sw()?.content.querySelectorAll(s) || [])]; ${js} })()`, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw');
    return r.result?.result?.value;
  };
  const key = (key, code, vk, modifiers = 0, text) => send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) }).then(() => send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers }));
  const DOWN = () => key('ArrowDown', 'ArrowDown', 40), ENTER = () => key('Enter', 'Enter', 13, 0, '\r');
  const typeQuery = async (text) => { await ev(`const b = q('.search-input'); b.focus(); b.select(); return true;`); await send('Input.insertText', { text }); };
  const listState = () => ev(`const st = q('.search-status'); return { status: st ? st.textContent : null, groups: qa('.search-group').map((g) => ({ name: g.querySelector('.search-group-name')?.textContent || '', hits: [...g.querySelectorAll('.search-hit')].map((h) => h.querySelector('.search-snippet')?.textContent || '') })), marks: qa('.search-hit mark').map((m) => m.textContent) };`);
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }); // a headless page is never focused: the search box must really hold the focus
  await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard would cover the chrome on an empty runner
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const boot = async () => {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    for (let i = 0; i < 120; i++) { try { if (await ev('if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]);')) return true; } catch { } await sleep(250); }
    return false;
  };
  if (!ok(verdictOf(await boot()), 'the app booted in headless chrome (desktop, 1280×900)')) return;
  const pre = await status();
  ok(gateOf(pre) && !pre.backfill?.finishedAt, 'the index is not built yet (the backfill waits a minute after boot)', S(pre));

  console.log('\n① ⚙ Tools ▸ Search everything… opens the window; a second open focuses it');
  await ev(`document.querySelector('.global-settings-popover')?.remove(); document.getElementById('btn-global-settings').click(); return true;`);
  await until(() => ev(`return !!document.querySelector('.global-settings-popover .gs-menu-item[data-id="tools"]');`), 3000);
  await sleep(300); // the popover is placed on the next frame (test-gear-menu's own wait)
  await ev(`document.querySelector('.global-settings-popover .gs-menu-item[data-id="tools"]').click(); return true;`);
  const toolsRow = await until(() => ev(`return [...document.querySelectorAll('.global-settings-popover .gs-menu-item')].some((r) => /^Search everything…/.test(r.textContent.trim()));`), 3000);
  ok(verdictOf(toolsRow), 'the Tools flyout lists "Search everything…"', await ev(`return [...document.querySelectorAll('.global-settings-popover .gs-menu-item')].map((r) => r.textContent.trim()).join(' | ');`));
  await ev(`window.__gsClickAt = Date.now(); [...document.querySelectorAll('.global-settings-popover .gs-menu-item')].find((r) => /^Search everything…/.test(r.textContent.trim()))?.click(); return true;`);
  ok(verdictOf(await until(() => ev(`return !!sw();`), 4000)), 'the row opened a window of type `search`');
  const box0 = await until(() => ev(`return document.activeElement === q('.search-input');`), 3000);
  ok(verdictOf(box0), 'the search box holds the focus');
  await ev(`window.__gsStatusNode = q('.search-status'); window.__gsTexts = []; window.__gsAt = []; new MutationObserver(() => { window.__gsTexts.push(window.__gsStatusNode.textContent); window.__gsAt.push(Date.now()); }).observe(window.__gsStatusNode, { childList: true, characterData: true, subtree: true }); window.__gsTexts.push(window.__gsStatusNode.textContent); window.__gsAt.push(Date.now()); app.wm.focusWindow && null; return true;`);
  await ev(`app.openSearch({}); return true;`);
  const single = await ev(`return { n: [...wm.windows.values()].filter((w) => w.type === 'search').length, active: wm.windows.get(wm.activeWindowId)?.type || null };`);
  ok(single.n === 1 && single.active === 'search', 'a second open keeps ONE search window and it is the active one', S(single));

  console.log('\n⑦ the index state: said from /status, patched in place until it is built');
  // THE LINE IS JUDGED ONCE IT SAYS SOMETHING (主开发 r107, 2026-11-20 — the cut tree's hosted run 44719731500 read '' here):
  // the window makes its status line EMPTY at open and writes it only when its first /status answer arrives
  // (src/lib/search-window.js idleState); a snapshot taken after the focus alone races that answer. The leg waits, with its
  // own bound, for the line's FIRST WORDS (the observer keeps every text), then judges those words; a window that never
  // states its index state inside the bound is red BY NAME with the bound. Printed every run: how long a person saw the line
  // blank (from the row's click to the first words). The control (after the build, below) holds a window's first answer.
  const SAY_MS = 8000;
  const saidWithin = async (texts, ms) => {
    const t0 = Date.now(); let w = '';
    await until(async () => !!(w = await ev(`return (window.${texts} || []).find((x) => x !== '') || '';`)), ms);
    return w ? { text: w, ms: Date.now() - t0 } : { text: '', ms: Date.now() - t0, red: `the search window never said its index state within ${ms / 1000} s — its status line stayed empty` };
  };
  const first = await saidWithin('__gsTexts', SAY_MS);
  const blank = await ev(`const i = window.__gsTexts.findIndex((x) => x !== ''); return { i, click: window.__gsClickAt || null, at: i >= 0 ? window.__gsAt[i] : null, texts: window.__gsTexts.length };`);
  console.log(`    (the first moment a person sees: ${blank.i < 0 || !blank.click ? 'no words yet' : blank.i === 0 ? `the line already held its words when the suite looked, ${blank.at - blank.click} ms after the row's click — blank for at most that` : `the line was BLANK until ${blank.at - blank.click} ms after the row's click (its first /status answer), then «${first.text}»`})`);
  ok(!!first.text && verdictOf(/minute|^Indexing/.test(first.text)), first.text ? `before the backfill the window says the index is not built ("${first.text}") — never counts of a half-filled index` : first.red, S({ ...first, blank }));
  holdRunning = true; await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/search/status*', requestStage: 'Request' }] });
  ok(verdictOf(await until(() => ev(`return window.__gsStatusNode.textContent === 'Indexing 1 of 2 conversations…';`), 6000)), 'a running walk on /status is drawn as "Indexing 1 of 2 conversations…" on the same line', S(await ev(`return window.__gsTexts;`)));
  holdRunning = false; await send('Fetch.disable');
  const built = await until(async () => { const s = await status(); return !!(s && s.backfill && s.backfill.finishedAt && !s.backfill.running && s.index && s.index.rows > 0); }, 150000, 250);
  ok(verdictOf(built), 'the real backfill built the index (GET /api/search/status)', S(await status()));
  console.log('    ' + ((journal.match(/\[search-index\] backfill[^\n]*/) || ['(no backfill line in the journal)'])[0]));
  ok(verdictOf(await until(() => ev(`return /messages and \\d+ files indexed/.test(window.__gsStatusNode.textContent);`), 8000)), 'the SAME status line now reads the counts (patched in place, no reload, no reopen)', S(await ev(`return { now: window.__gsStatusNode.textContent, connected: window.__gsStatusNode.isConnected, seen: window.__gsTexts };`)));
  const seen = await ev(`return window.__gsTexts;`);
  ok(seen.length >= 3 && gateOf(seen.every((x, i) => i === 0 || x !== seen[i - 1])) && verdictOf(/files indexed$/.test(seen[seen.length - 1])), `the line changed only when its words did (${seen.length - 1} changes, a poll per second while unbuilt), ending at the counts`, S(seen));
  ok(verdictOf(await ev(`return window.__gsStatusNode.isConnected && q('.search-status') === window.__gsStatusNode;`)), 'the status node was never replaced');
  {
    // ⑦ CONTROL (the leg's red, made): the hosted run's race on purpose — a fresh window whose FIRST /status answer is held at
    // the door. The OLD snapshot (the line once the box has the focus) reads the blank line; the leg's wait with a short bound
    // is red BY NAME; the answer released, the same wait reads the window's words. Then an ordinary window again.
    await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); return true;`);
    holdStatus = []; await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/search/status*', requestStage: 'Request' }] });
    await ev(`app.openSearch({}); return true;`);
    await until(() => ev(`return document.activeElement === q('.search-input');`), 3000);
    await ev(`const n = q('.search-status'); window.__gsCtl = [n ? n.textContent : null]; if (n) new MutationObserver(() => window.__gsCtl.push(n.textContent)).observe(n, { childList: true, characterData: true, subtree: true }); return true;`);
    const held = await until(() => holdStatus.length > 0, 3000);
    const snap = await ev(`return window.__gsCtl[0];`);
    const red = await saidWithin('__gsCtl', 1500);
    ok(gateOf(held) && snap === '' && !red.text && red.red === 'the search window never said its index state within 1.5 s — its status line stayed empty', `CONTROL (⑦'s wait): a window whose first /status answer is held — the old snapshot reads the blank line ("${snap}") and the wait is red BY NAME: «${red.red || red.text}»`, S({ held: holdStatus.length, snap, red }));
    const ids = holdStatus; holdStatus = null; for (const id of ids) await answerStatus(id);
    const back = await saidWithin('__gsCtl', SAY_MS);
    ok(verdictOf(/files indexed$/.test(back.text)), `…the held answer released, the same wait reads the window's words («${back.text}» after ${back.ms} ms)`, S(back));
    await send('Fetch.disable');
    await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); return true;`);
    await ev(`app.openSearch({}); return true;`);
    await until(() => ev(`return document.activeElement === q('.search-input');`), 3000);
  }
  ok(verdictOf(await until(async () => (await (await fetch(`http://127.0.0.1:${PORT}/api/search?q=${encodeURIComponent('设计笔记')}&scope=artifacts`)).json()).total >= 1, 15000)), 'the live session\'s Write filed note.md and the index holds it (the registry\'s door)');

  console.log('\n② a 2-character Chinese query lists both conversations, grouped, marked');
  await typeQuery('限额');
  ok(verdictOf(await until(async () => (await listState()).groups.length >= 3, 8000)), 'results are drawn', S(await listState()));
  let ls = await listState();
  const names = ls.groups.map((g) => g.name);
  const cl = ls.groups.find((g) => g.hits.some((h) => h.includes('Gmail'))), cx = ls.groups.find((g) => g.hits.some((h) => h.includes('codex 线程')));
  ok(!!cl && !!cx && cl !== cx, 'the claude conversation and the codex conversation are each a group', S(ls));
  ok(gateOf(names.every((n) => n && !/^[0-9a-f]{8}$/.test(n))) && new Set(names).size === names.length, `groups carry names (${names.join(' · ')})`, S(names));
  ok(verdictOf(ls.groups.some((g) => g.name === 'Files' && g.hits.some((h) => h.includes('发现页')))), 'the artifact is listed under Files', S(ls));
  ok(ls.marks.length >= 3 && verdictOf(ls.marks.every((m) => m === '限额')), `every <mark> is the hit (${ls.marks.length} marks)`, S(ls.marks));
  const census = await ev(`const bad = qa('.search-list *').filter((e) => !['DIV', 'SPAN', 'MARK', 'BUTTON'].includes(e.tagName) || [...e.attributes].some((a) => !['class', 'role', 'title', 'aria-selected', 'data-key'].includes(a.name))).map((e) => e.outerHTML.slice(0, 80)); const x = qa('.search-snippet').find((s) => s.textContent.includes('onerror')); return { bad, xss: x ? x.textContent : null, fired: !!window.__gsXss };`);
  ok(census.bad.length === 0 && gateOf(census.xss) && gateOf(census.xss.includes('<img src=x')) && !census.fired, 'textContent census: a peer\'s <img onerror> is drawn as text — the list holds only div/span/mark/button', S(census));

  console.log('\n⑥ the scope chips filter in place (keyed rows)');
  await ev(`qa('.search-hit').forEach((r, i) => { r.__gsMark = 'k' + i; }); qa('.search-group').forEach((g) => { g.__gsMark = g.querySelector('.search-group-name').textContent; }); return true;`);
  const before = await ev(`return qa('.search-hit').map((r) => ({ m: r.__gsMark, t: r.querySelector('.search-snippet').textContent, art: r.closest('.search-group').querySelector('.search-group-name').textContent === 'Files' }));`);
  await ev(`qa('.search-chip')[1].click(); return true;`);
  ok(verdictOf(await until(async () => !(await listState()).groups.some((g) => g.name === 'Files'), 6000)), 'Conversations: the Files group leaves', S(await listState()));
  const chats = await ev(`return qa('.search-hit').map((r) => ({ m: r.__gsMark || null, t: r.querySelector('.search-snippet').textContent }));`);
  const kept = chats.filter((r) => before.some((b) => b.m === r.m && b.t === r.t));
  ok(chats.length > 0 && kept.length === chats.length, `every message row that stayed is the SAME node (${kept.length} of ${chats.length})`, S({ before, chats }));
  ok(verdictOf(await ev(`return qa('.search-group').every((g) => !!g.__gsMark);`)), '…and so is every group head');
  await ev(`qa('.search-chip')[2].click(); return true;`);
  ok(verdictOf(await until(async () => { const s = await listState(); return s.groups.length === 1 && s.groups[0].name === 'Files'; }, 6000)), 'Files: the artifact group only', S(await listState()));
  await ev(`qa('.search-chip')[0].click(); return true;`);
  ok(verdictOf(await until(async () => (await listState()).groups.length >= 3, 6000)), 'All: everything is back', S(await listState()));
  ok(verdictOf(await ev(`return qa('.search-chip').map((c) => c.classList.contains('on')).join() === 'true,false,false';`)), 'the chip that is on is All');

  console.log('\n⑦ a query of only operators');
  await ev(`window.__gsToasts = 0; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /error/.test(n.className || '')) window.__gsToasts++; }).observe(document.body, { childList: true, subtree: true }); return true;`);
  await typeQuery('AND OR NOT');
  ok(verdictOf(await until(() => ev(`return q('.search-status').textContent === 'No matches' && qa('.search-hit').length === 0;`), 6000)), 'it says "No matches" and lists nothing', S(await listState()));
  await sleep(500);
  ok(verdictOf(await ev(`return window.__gsToasts === 0;`)), 'no error toast');

  console.log('\n③ ↓ + Enter lands on the hit, in the chat viewport');
  await typeQuery('限额');
  await until(async () => (await listState()).groups.length >= 3, 8000);
  const idx = await ev(`return qa('.search-hit').findIndex((r) => r.textContent.includes('Gmail'));`);
  for (let i = 0; i <= idx; i++) await DOWN();
  ok(verdictOf(await ev(`const r = qa('.search-hit'); return r[${idx}].classList.contains('active') && r.filter((x) => x.classList.contains('active')).length === 1;`)), `↓ ×${idx + 1} selects the first-message hit`);
  await ENTER();
  const probe = (sid, needle) => ev(`const cv = [...app.sessions.values()].find((v) => v && v._search && typeof v._getSessionIds === 'function' && (v._getSessionIds() || {}).backendSessionId === ${S(sid)});
    if (!cv || !cv._messageList) return { cv: !!cv };
    const msg = [...cv._messageList.querySelectorAll('.chat-msg')].find((m) => m.textContent.includes(${S(needle)}));
    let sc = cv._messageList; while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    const cs = cv._search, dbg = { res: (cs._serverSearchResults || []).slice(0, 4).map((m) => [m.index, m.id]), at: cs._searchResultIdx, wb: cs._getWindowBounds ? cs._getWindowBounds() : null, full: cs._fullFileMode, q: cs._input && cs._input.value };
    if (!msg || !sc) return { cv: true, msg: !!msg, sc: !!sc, n: cv._messageList.querySelectorAll('.chat-msg').length, dbg };
    const a = msg.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const vis = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return { cv: true, msg: true, sc: true, vis, h: Math.round(a.height), tall: sc.scrollHeight / sc.clientHeight, top: Math.round(sc.scrollTop), atBottom: sc.scrollHeight - sc.scrollTop - sc.clientHeight < 4 };`);
  let landed = null;
  const land = await until(async () => { landed = await probe(SID, HIT); return !!(landed && landed.vis >= Math.min(20, landed.h)); }, 20000, 250);
  ok(verdictOf(land), 'the padded conversation opened and the first-message hit is IN the chat viewport', S(landed));
  ok(gateOf(landed) && landed.tall > 3 && !landed.atBottom, 'it is a long conversation and the view left its bottom (the jump moved it)', S(landed));
  ok(verdictOf(await ev(`return !(app.sidebar._webuiSessions || []).some((r) => r.backendSessionId === ${S(SID)} || r.claudeSessionId === ${S(SID)});`)), 'it opened as history (no live session was started for it)');
  await ev(`app.openSearch({}); return true;`);
  await until(() => ev(`return wm.windows.get(wm.activeWindowId)?.type === 'search';`), 3000);
  const cidx = await ev(`return qa('.search-hit').findIndex((r) => r.textContent.includes('codex 线程'));`);
  await ev(`qa('.search-hit')[${cidx}].click(); return true;`);
  let cl2 = null;
  ok(verdictOf(await until(async () => { cl2 = await probe(TA, 'codex 线程里也问了限额'); return !!(cl2 && cl2.msg && (cl2.vis >= Math.min(20, cl2.h) || !cl2.sc)); }, 20000, 250)), 'the codex conversation (dead) opened and its hit is in view', S(cl2));

  console.log('\n④ the artifact hit opens the Doc window on the file');
  await ev(`app.openSearch({}); return true;`);
  await until(() => ev(`return wm.windows.get(wm.activeWindowId)?.type === 'search';`), 3000);
  await ev(`qa('.search-hit').find((r) => r.closest('.search-group').querySelector('.search-group-name').textContent === 'Files').click(); return true;`);
  let doc = null;
  ok(verdictOf(await until(async () => { doc = await ev(`const w = [...wm.windows.values()].find((w) => w.type === 'doc'); return w ? { title: w.title, text: (w.content.textContent || '').slice(0, 400) } : null;`); return !!(doc && /设计笔记/.test(doc.text)); }, 15000)), 'a Doc window opened on note.md and shows its words', S(doc));

  console.log('\n⑩ a rewound message says so; what was not searched is said beside the count');
  const shot = async (name) => { if (!process.env.VS_UI_SHOTS_DIR) return; fs.mkdirSync(process.env.VS_UI_SHOTS_DIR, { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.VS_UI_SHOTS_DIR, `${name}.png`), Buffer.from(r.result.data, 'base64')); };
  await ev(`for (const w of [...wm.windows.values()]) if (w.type !== 'search') wm.closeWindow(w.id); app.openSearch({}); return true;`); await until(() => ev(`return document.activeElement === q('.search-input');`), 3000);
  ok(!!struck, 'the made-up conversation has a message that it was rewound past', struck); await typeQuery(struck); let hit = null;
  ok(verdictOf(await until(async () => { hit = await ev(`const r = qa('.search-hit').find((x) => x.querySelector('.search-hit-struck')); return r ? { tag: r.querySelector('.search-hit-struck').textContent, words: r.querySelector('.search-snippet').textContent, plain: qa('.search-hit').filter((x) => !x.querySelector('.search-hit-struck')).length } : null;`); return !!(hit && hit.words.includes(struck)); }, 8000)) && hit.tag === 'Removed by a rewind', `its row says «${hit && hit.tag}» («${struck}»)`, S(hit)); await shot('search-rewound');
  await ev(`qa('.search-hit').find((x) => x.querySelector('.search-hit-struck')).click(); return true;`); let at10 = null;
  ok(verdictOf(await until(async () => { at10 = await probe(SB, struck); at10 = at10 && at10.msg ? { ...at10, struck: await ev(`return !![...document.querySelectorAll('.chat-msg-rewound')].find((m) => m.textContent.includes(${S(struck)}));`) } : at10; return !!(at10 && at10.struck && (at10.vis >= Math.min(20, at10.h) || !at10.sc)); }, 20000, 250)), 'the press lands on that card, in view, struck', S(at10));
  await ev(`for (const w of [...wm.windows.values()]) if (w.type !== 'search') wm.closeWindow(w.id); app.openSearch({}); return true;`); await until(() => ev(`return document.activeElement === q('.search-input');`), 3000); const foot = () => ev(`const f = q('.search-foot'), b = f && f.querySelector('button'); return { text: f ? f.textContent : null, press: !!b, status: q('.search-status').textContent };`);
  await typeQuery('限额'); await until(async () => (await listState()).groups.length >= 3, 8000); const none = await foot(); ok(none.text === '' && !none.press, 'every conversation was searched: nothing stands beside the count', S(none));
  addIndex = { left: 2 }; await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/search*', requestStage: 'Request' }] }); await typeQuery('限额'); await until(async () => (await foot()).text !== '', 8000); const reading = await foot();
  const UNREAD = { missed: 5, missedList: [{ sid: SID, host: '', backend: 'claude', name: 'Gmail quotas', cwd: '/w/proj', why: 'too-large', part: true }, { sid: '9a000000-0000-4000-8000-000000000002', host: '', backend: 'claude', name: 'The long migration', cwd: '/w/c', why: 'too-large' }, { sid: 'ses_1', host: '', backend: 'opencode', program: 'OpenCode', name: 'Port the parser', cwd: '/w/b', why: 'program' }, { sid: 'ses_2', host: '', backend: 'opencode', program: 'OpenCode', name: 'Write the release notes', cwd: '/w/b', why: 'program' }, { sid: '9a000000-0000-4000-8000-000000000001', host: '', backend: 'claude', name: 'Old notes', cwd: '/w/c', why: 'storage' }] }; addIndex = UNREAD;
  ok(reading.text === 'Reading conversations, 2 left' && !reading.press, 'while the first walk is at it the foot says how many are left, and nothing of what was not searched', S(reading));
  ok(verdictOf(await until(async () => (await foot()).press, 8000)), 'the same question is asked again meanwhile, and then the foot says how many were not searched', S(await foot())); const said = await foot(), marked = await ev(`return qa('.search-group').filter((g) => g.querySelector('.search-group-part')).map((g) => [g.querySelector('.search-group-part').textContent, g.querySelectorAll('.search-hit').length]);`); await shot('search-foot');
  ok(S(marked) === S([['Partly searched', 3]]), 'among the hits the conversation of which not all was searched says so beside its name, and no other does', S(marked));
  await ev(`q('.search-unread').click(); return true;`); await until(async () => (await foot()).text === 'Back', 6000); const un = await listState(), f2 = await foot(); await shot('search-unread');
  ok(said.text === '5 conversations not fully searched' && f2.text === 'Back' && f2.status === said.text && S(un.groups.map((g) => [g.name, g.hits.length])) === S([['Partly searched: conversation too long', 1], ['Not searched: conversation too long', 1], ['Not searched: stored only in OpenCode', 2], ['Not searched: storage not responding', 1]]) && (await ev(`return qa('.search-goes .search-hit-opens svg').length;`)) === 5, 'a press lists them by their why, one that has hits above as searched in part, and each says that it opens', S({ said, f2, un }));
  await ev(`q('.search-unread').click(); return true;`); ok(verdictOf(await until(async () => { const l = await listState(); return l.marks.length >= 3 && (await foot()).text === '5 conversations not fully searched'; }, 8000)), 'Back brings the results again', S(await listState()));
  await ev(`q('.search-unread').click(); return true;`); await until(async () => (await foot()).text === 'Back', 6000); await DOWN(); await ENTER(); ok(verdictOf(await until(() => ev(`return [...app.sessions.values()].some((v) => v && typeof v._getSessionIds === 'function' && (v._getSessionIds() || {}).backendSessionId === ${S(SID)});`), 15000)), 'one of them opens its conversation, by the keys as by a press');
  addIndex = null; await send('Fetch.disable');

  console.log('\n⑤ Ctrl+K: the last row hands the words to Search everything');
  await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); document.activeElement?.blur?.(); return true;`);
  await key('k', 'KeyK', 75, 2);
  ok(verdictOf(await until(() => ev(`const i = document.querySelector('.session-palette input, .palette-input'); return !!i && document.activeElement === i;`), 4000)), 'Ctrl+K opened the palette with its input focused');
  await send('Input.insertText', { text: '发现页' });
  let pal = null;
  ok(verdictOf(await until(async () => { pal = await ev(`const rows = [...document.querySelectorAll('.palette-row, .palette-item')].filter((r) => r.offsetParent); return rows.map((r) => ({ t: r.textContent.trim(), all: r.classList.contains('palette-search-all') }));`); return !!(pal && pal.length && pal[pal.length - 1].all); }, 5000)), 'the last row is the "search everything" row', S(pal));
  ok(gateOf(pal) && pal.length === 1 && pal[0].t === "Search conversations and files for '发现页'", 'nothing is named like the text ⇒ it is the only row, and it names the words', S(pal));
  await ENTER();
  ok(verdictOf(await until(() => ev(`return !!sw() && q('.search-input').value === '发现页';`), 5000)), 'Enter opened the window WITH the query');
  ok(verdictOf(await until(async () => (await listState()).groups.some((g) => g.name === 'Files'), 6000)), '…and it ran (the artifact is listed)', S(await listState()));

  console.log('\n⑤b Ctrl+K with the pointer RESTING on the list (主开发 r12618: L3 the pointer takes the selection only when it moved; L5 Enter acts on the row shown as selected)');
  await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); document.activeElement?.blur?.(); return true;`);
  await key('k', 'KeyK', 75, 2);
  ok(verdictOf(await until(() => ev(`const i = document.querySelector('.palette-input'); return !!i && document.activeElement === i;`), 4000)), '⑤b Ctrl+K opened the palette with its input focused');
  let rows0 = null;
  await until(async () => { rows0 = await ev(`return [...document.querySelectorAll('.palette-item')].filter((r) => r.offsetParent).map((r) => { const b = r.getBoundingClientRect(); return { key: r.dataset.key || null, x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), live: !!r.querySelector('.palette-dot.on') }; });`); return !!(rows0 && rows0.length >= 2 && rows0[0].live && rows0[1].live && rows0[1].key); }, 6000);
  if (ok(gateOf(rows0 && rows0.length >= 2 && rows0[0].live && rows0[1].live && rows0[1].key), '⑤b the palette lists the two live conversations first, each row with its identity', S(rows0))) {
    // the pointer comes onto the first row (a real move) and RESTS there; every row node is marked (a node made again loses it)
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rows0[0].x, y: rows0[0].y - 3 });
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rows0[0].x, y: rows0[0].y });
    await sleep(150);
    await ev(`for (const r of document.querySelectorAll('.palette-item')) r.__r12618 = 1; return true;`);
    await DOWN();
    await sleep(2200);   // two of the discovery timer's ticks (900 ms) pass with the pointer resting on the list
    const st = await ev(`const rows = [...document.querySelectorAll('.palette-item')]; const a = rows.find((r) => r.classList.contains('active')); return { active: a ? a.dataset.key : null, kept: rows.length > 0 && rows.every((r) => r.__r12618 === 1), n: rows.length };`);
    ok(verdictOf(st.active === rows0[1].key && st.kept), '⑤b L3: the pointer RESTING on the first row, ArrowDown selects the second row and it STAYS selected through two timer ticks — no row node made again', S({ st, rows0 }));
    const wid = String(rows0[1].key).split(':').pop();   // the live conversation's own id (its key: session:<machine>:<id>)
    await ENTER();
    // the active WINDOW's conversation (app.sessions by the window's id → its sessionId, as ⑨ finds a chat window) — a window's own id
    // is never the conversation's
    const shown = `(() => { const v = app.sessions.get(wm.activeWindowId); return v ? v.sessionId : null; })()`;
    ok(verdictOf(await until(() => ev(`return !document.querySelector('.palette-overlay') && ${shown} === ${S(wid)};`), 5000)), '⑤b L5: Enter opened the conversation of the row SHOWN as selected', S(await ev(`return { want: ${S(wid)}, first: ${S(String(rows0[0].key).split(':').pop())}, active: wm.activeWindowId, its: ${shown}, overlay: !!document.querySelector('.palette-overlay') };`)));
  }

  console.log('\n⑨ Ctrl+Shift+F from a chat composer and from a terminal');
  await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); return true;`);
  await ev(`app.attachSession(${S(live)}, '', ${S(LIVE)}, { mode: 'chat', backend: 'claude' }); return true;`);
  const composer = `[...wm.windows.values()].map((w) => app.sessions.get(w.id)).find((v) => v && v.sessionId === ${S(live)})?.container?.querySelector('textarea') || [...document.querySelectorAll('.window textarea')].find((t) => t.offsetParent)`;
  ok(verdictOf(await until(() => ev(`return !!(${composer});`), 10000)), 'the live chat window shows its composer');
  await ev(`const t = ${composer}; t.focus(); return true;`);
  await send('Input.insertText', { text: 'draft' });
  await key('F', 'KeyF', 70, 10);
  ok(verdictOf(await until(() => ev(`return !!sw() && wm.windows.get(wm.activeWindowId)?.type === 'search';`), 4000)), 'from the composer: the search window opened and is active');
  ok(verdictOf(await ev(`return (${composer}).value === 'draft';`)), 'the composer kept its text (no F typed into it)', await ev(`return (${composer}).value;`));
  await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'search') wm.closeWindow(w.id); return true;`);
  await ev(`app.attachSession(${S(term)}, '', ${S(ROOT)}, { mode: 'terminal', backend: 'shell' }); return true;`);
  ok(verdictOf(await until(() => ev(`return !!document.querySelector('.xterm-helper-textarea');`), 10000)), 'the terminal window is drawn');
  await ev(`window.__gsSent = []; const o = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { window.__gsSent.push(String(d)); } catch { } return o.call(this, d); }; const t = [...document.querySelectorAll('.xterm-helper-textarea')].pop(); t.focus(); return document.activeElement === t;`);
  await key('F', 'KeyF', 70, 10);
  await sleep(600);
  const tk = await ev(`return { win: !!sw(), sent: window.__gsSent.length };`);
  await key('f', 'KeyF', 70, 2); // CONTROL: plain Ctrl+F reaches the pty as ^F (the probe can see a key the terminal sends)
  await until(() => ev(`return window.__gsSent.some((d) => (d.includes('\\\\u0006') || d.includes('\\u0006')));`), 3000);
  const tc = await ev(`return window.__gsSent.filter((d) => (d.includes('\\\\u0006') || d.includes('\\u0006'))).length;`);
  ok(!tk.win, 'inside the terminal the terminal owns its keys (the core rule): Ctrl+Shift+F opens no window', S(tk));
  ok(tc === 1, 'CONTROL: the probe sees the terminal\'s keys (Ctrl+F went to the pty as ^F once)', S({ tk, tc }));

  console.log('\n⑧ zh + ja words; a 390 px phone page');
  for (const lang of ['zh', 'ja']) {
    await ev(`localStorage.setItem('vibespace.lang', ${S(lang)}); return true;`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    if (!ok(verdictOf(await boot()), `${lang}: the app re-booted at 390×844`)) continue;
    await ev(`app.openSearch({ q: '限额' }); return true;`);
    await until(async () => (await listState()).groups.length >= 3, 8000);
    const w = await ev(`const r = q('.search-win').getBoundingClientRect(), L = q('.search-list').getBoundingClientRect(), chips = qa('.search-chip').map((c) => { const b = c.getBoundingClientRect(); return { t: c.textContent, l: b.left, r: b.right, top: b.top }; });
      const lim = { l: Math.max(0, r.left), r: Math.min(innerWidth, r.right) };
      const clipped = qa('.search-win *').filter((e) => e.offsetParent && e.getClientRects().length).map((e) => ({ e, b: e.getBoundingClientRect() })).filter(({ b }) => b.width > 0 && (b.left < lim.l - 1 || b.right > lim.r + 1)).map(({ e, b }) => e.className + ' ' + Math.round(b.left) + '..' + Math.round(b.right));
      const overflow = qa('.search-win *').filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && !/search-list|search-input/.test(e.className)).map((e) => e.className);
      return { win: [Math.round(r.left), Math.round(r.right)], list: Math.round(L.width), chips, clipped, overflow, words: { ph: q('.search-input').placeholder, chips: chips.map((c) => c.t), status: q('.search-status').textContent, files: qa('.search-group-name').map((n) => n.textContent) }, vw: innerWidth };`);
    ok(w.vw === 390 && w.win[1] - w.win[0] >= 360, `${lang}: the window spans the phone width (${w.win.join('..')})`, S(w));
    ok(w.list >= (w.win[1] - w.win[0]) - 40, `${lang}: the list fills it (${w.list} px)`, S(w));
    ok(w.clipped.length === 0 && w.overflow.length === 0, `${lang}: nothing clipped (rect census over the window)`, S(w));
    ok(verdictOf(w.chips.every((c) => c.r <= w.win[1] + 1)), `${lang}: the chips stay inside (wrap if they must)`, S(w.chips));
    const en = ['All', 'Conversations', 'Files', 'Search conversations and files…'];
    ok(!w.words.chips.some((c) => en.includes(c)) && !en.includes(w.words.ph) && !/matches/.test(w.words.status) && !w.words.files.includes('Files'), `${lang}: the window speaks ${lang} (${w.words.chips.join(' / ')} · ${w.words.status})`, S(w.words));
    // …and the foot, with what a press lists (⑩)
    const inView = () => ev(`const f = q('.search-foot'), b = f.getBoundingClientRect(), r = q('.search-win').getBoundingClientRect(); return { text: f.textContent, heads: qa('.search-group-name').map((n) => n.textContent), inside: b.height > 0 && b.left >= r.left && b.right <= r.right + 1 && b.bottom <= Math.min(innerHeight, r.bottom) + 1, wide: qa('.search-win *').filter((e) => e.getBoundingClientRect().right > Math.min(innerWidth, r.right) + 1).length };`), look = async (where) => {
      addIndex = UNREAD; await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/search*', requestStage: 'Request' }] }); await typeQuery('限额'); await until(async () => !!(await foot()).press, 8000); const a = await inView(); await shot(`search-${lang}-${where}-foot`); await ev(`q('.search-unread').click(); return true;`); await until(async () => (await inView()).text !== a.text, 6000); const b = await inView(); await shot(`search-${lang}-${where}-unread`); addIndex = null; await send('Fetch.disable');
      await typeQuery(struck); await until(() => ev(`return !!q('.search-hit-struck');`), 8000); const c = await ev(`return q('.search-hit-struck')?.textContent || '';`); await shot(`search-${lang}-${where}-rewound`); return { a, b, c };
    }, l = await look('phone');
    ok([l.a, l.b].every((x) => x.inside && x.wide === 0) && !/[a-z]{4}/i.test(l.a.text + l.b.text + l.c + l.b.heads.join('').replace('OpenCode', '')), `${lang}: what was not searched, its list and the mark of a rewound message, in ${lang} and inside the phone (${l.a.text} · ${l.b.heads.join(' / ')} · ${l.c})`, S(l));
    if (process.env.VS_UI_SHOTS_DIR && lang === 'zh') { await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); if (await boot()) { await ev(`app.openSearch({}); return true;`); await until(() => ev(`return !!q('.search-input');`), 4000); await look('window'); } }
  }
  ok(pageErrors.length === 0, 'no page exceptions', S(pageErrors));
  } finally {
    try { cdp?.close(); } catch { }
    try { chrome?.kill('SIGKILL'); } catch { }
    for (const sid of [live, term]) { try { ws.send(JSON.stringify({ type: 'kill', sessionId: sid })); } catch { } }
    await until(() => [live, term].every((sid) => !sid || msgs.some((m) => (m.type === 'killed' || m.type === 'exited') && m.sessionId === sid)), 8000);
    try { ws.close(); } catch { }
  }
})();

console.log(`${fail ? `\n${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''})` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`}`);
cleanup();
process.exit(fail ? 1 : 0);
