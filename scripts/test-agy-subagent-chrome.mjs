#!/usr/bin/env node
// AN ANTIGRAVITY SUBAGENT ON A REAL PAGE (lane agy-subagent-cards, 2026-10-21 — the owner, in an Antigravity conversation:
// «使用子代理的时候怎么没有子代理卡片查看细节» / «子代理细节不在你设计的harness框架里吗？»). A worktree server, a STUB agy (scripts/
// fixtures/antigravity-agy: the invoke_subagent row + subagent_info the owner's journal recorded) behind the REAL
// data/bin/agy-wrapper.js, the server's HOME holding a FIXTURE agy store (scripts/fixtures/agy-store — copied in SHAPE
// from the owner's, names/texts replaced) whose subagent has answered and written report.md, and headless Chrome over
// raw CDP. No vendor call.
//   K1 THE CARD in the parent chat: the subagent's role and type, its state, how long it ran, the task the parent gave
//      (folded), its answer, the file it wrote — every store string escaped (a <b> in the role stays text)
//   K2 a REAL click on «Open timeline» opens the sub's own timeline — the virtual session sub-<id>: the task as a bubble
//      from the parent, its tool cards (read_file, run_command, write_file, send_message), its last words
//   K3 the agent's text links its subagent as [`<id>`](conversation://<id>): the link is ours (.chat-link, data-sub) and
//      a real click opens THAT sub's timeline; a link to a sub this conversation does not know carries the chip that
//      says so; the same click on the link WRAPPED across two lines (the runner's DejaVu breaks the id at a hyphen —
//      forced here by narrowing its paragraph) still opens it, and the CONTROL shows the old aim (the centre of the
//      link's union box, on the paragraph between its two pieces) pressing nothing
//   K4 the Artifacts chip counts the file the SUB wrote (the helper door read its transcript in the store), and its
//      card names it
//   K5 CONTROL: the same page on the PRE-LANE normalizer (its `subagent` case removed in the scratch worktree, the
//      server restarted): no card, no timeline button — the row is a plain tool row (the owner's state); the legs above
//      can go red
//   K6 B-2063 (主开发 r9720 / r9724): agy 1.5.25 starts a subagent in a step of its own — the MEASURED turn (scripts/fixtures/
//      antigravity-stream-1.5.25-subagents.ndjson, spoken verbatim by the fake agy): two CARDS, no «Antigravity started» line; a
//      REAL click opens the first one's timeline                                                  agy-1525-cards.png, agy-1525-card-opened.png
//   K7 B-2063 law 3: the SAME turn under the RELEASE's wrapper branch (the owner's twenty: the line twice a start, no card), then
//      the update (the new wrapper file on disk, the server restarted, the chat re-attached while its running wrapper keeps the
//      old code): the rebuilt history draws the two cards where the lines were, one line a start   agy-1525-release-lines.png,
//                                                                                                   agy-1525-history-cards.png
//   K8 row B-512b (主开发 r19448): A STORE OF HELPERS THAT ANSWERS AFTER TEN SECONDS (the server's own reader of it, slowed), the hub started anew each time so
//      that no card is kept: the live chat, and its Resume after it was ended, have their history on the page while the store still stands, both starts
//      saying that their cards are being read; then each card comes to its own row, and no row is added or moved. Its View History is drawn from the record
//      that VibeSpace keeps (row B-333c): it has both cards at once   agy-late-*.png
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-agy-subagent-chrome.mjs   (pictures: $VS_UI_SHOTS_DIR/test-agy-subagent-chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-agy-subagent-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — a chat session cannot be created here'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('agy-sub-chrome-wt');
const fakeHome = scratchHome('agy-sub-chrome-home', fs);
const stubDir = scratch('agy-sub-chrome-stub');
fs.rmSync(stubDir, { recursive: true, force: true });
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
fs.mkdirSync(CWD, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : ''}`); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the fixture store in the server's HOME (the machine's own Antigravity login = HOME) ──
const P = '9c0f0000-0000-4000-8000-0000000000a1', S = '49120000-0000-4000-8000-0000000000b1', UNKNOWN = 'dead0000-0000-4000-8000-00000000beef', SG = '.system_generated';
const FIXS = path.join(repo, 'scripts/fixtures/agy-store');
const store = path.join(fakeHome, '.gemini', 'antigravity-cli');
fs.mkdirSync(store, { recursive: true });
fs.cpSync(path.join(FIXS, 'brain'), path.join(store, 'brain'), { recursive: true });
fs.copyFileSync(path.join(FIXS, 'answer.json'), path.join(store, 'brain', P, SG, 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
// the role carries markup: a store string is the AGENT's, so the card must show it as text
const ROLE = '示例评审专家 <b>bold</b>';
const subJson = path.join(store, 'brain', P, SG, 'subagents', `${S}.json`);
fs.writeFileSync(subJson, fs.readFileSync(subJson, 'utf8').replace('"role": "示例评审专家"', `"role": ${JSON.stringify(ROLE)}`));
// B-2063: THE MEASURED 1.5.25 CONVERSATION's store (ids made up as in the fixture): the parent's two subagents rows, each sub's own
// folder (the fixture sub's, for its timeline), and the parent's transcript in the measured shape (two invoke_subagent calls in ONE
// planner step, then one GENERIC step a start — int359/board/agy-subagent-cards/agy-1.5.25-store-shape.txt, values made up)
const P0 = '00000001-0000-4000-8000-000000000001', S1 = '00000002-0000-4000-8000-000000000002', S2 = '00000003-0000-4000-8000-000000000003';
const ROLES0 = { [S1]: 'Probe part00', [S2]: 'Probe part01' };
// r9901 (4): the prompts the measured stream names at each start — the parent's planner gave the same (its transcript below)
const PROMPT0 = Object.fromEntries(fs.readFileSync(path.join(repo, 'scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  .filter((o) => o.step_update?.state === 'DONE' && o.step_update.tool_name === 'invoke_subagent').map((o) => [o.step_update.subagent_info.subagents[0].conversation_id, o.step_update.subagent_info.subagents[0].initial_prompt]));
fs.mkdirSync(path.join(store, 'brain', P0, SG, 'subagents'), { recursive: true }); fs.mkdirSync(path.join(store, 'brain', P0, SG, 'logs'), { recursive: true });
for (const [id, role] of Object.entries(ROLES0)) {
  fs.writeFileSync(path.join(store, 'brain', P0, SG, 'subagents', `${id}.json`), JSON.stringify({ conversationId: id, subagentDescriptor: { typeName: 'self', role }, state: 'SUBAGENT_STATE_ALIVE', spawnStepIndex: id === S1 ? 2 : 3, workspaceUris: ['file:///work/probe'] }));
  fs.cpSync(path.join(store, 'brain', S), path.join(store, 'brain', id), { recursive: true });
  // its own files name ITS id and the measured parent (the fixture's name the older sub and parent)
  const walk = (d) => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, n.name); if (n.isDirectory()) walk(f); else if (/\.jsonl?$/.test(n.name)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split(S).join(id).split(P).join(P0)); } };
  walk(path.join(store, 'brain', id));
  // r9901 (5): 1.5.25's store keeps NO messages folder for a sub (the measured layout) — the copy's goes: no task, no answer read there
  fs.rmSync(path.join(store, 'brain', id, SG, 'messages'), { recursive: true, force: true });
}
{
  const at = (k) => `2026-12-07T06:00:0${k}.000Z`, made = (id) => `Created the following subagent: {\n  "conversationId": "${id}"\n}`;
  fs.writeFileSync(path.join(store, 'brain', P0, SG, 'logs', 'transcript.jsonl'), [
    { step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: at(0), content: 'measured1525' },
    { step_index: 1, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: at(1), tool_calls: [{ name: 'invoke_subagent', args: { Prompt: PROMPT0[S1], Role: 'Probe part00', TypeName: 'self', Workspace: '/work/probe' } }, { name: 'invoke_subagent', args: { Prompt: PROMPT0[S2], Role: 'Probe part01', TypeName: 'self', Workspace: '/work/probe' } }] },
    { step_index: 2, source: 'MODEL', type: 'GENERIC', status: 'DONE', created_at: at(2), content: made(S1) },
    { step_index: 3, source: 'MODEL', type: 'GENERIC', status: 'DONE', created_at: at(3), content: made(S2) },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
}
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-agy-subagent-chrome') : path.join(stubDir, 'shots');

// ── the stub agy: the fixture's fake agy on THIS conversation (its store), the spawn at the task's step ──
const stubPath = path.join(stubDir, 'agy');
fs.writeFileSync(stubPath, `#!${process.execPath}
process.env.AGY_STUB_CID = (() => { try { return require('fs').readFileSync(${JSON.stringify(path.join(stubDir, 'cid'))}, 'utf8').trim() || ${JSON.stringify(P)}; } catch { return ${JSON.stringify(P)}; } })(); process.env.AGY_STUB_SPAWN_STEP = '6'; process.env.AGY_STUB_SUB_ROLE = ${JSON.stringify(ROLE)};
require(${JSON.stringify(path.join(repo, 'scripts/fixtures/antigravity-agy'))});
`, { mode: 0o755 });

// ── throwaway server in a scratch worktree (overlays the working src/ + the built public/) ──
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
let srv = null;
const SRV_LOG = path.join(stubDir, 'server.log');
const startServer = () => { const fd = fs.openSync(SRV_LOG, 'a'); srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, ANTIGRAVITY_CMD: stubPath, CLAUDE_CMD: '/bin/false', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }, stdio: ['ignore', fd, fd] }); fs.closeSync(fd); };
const waitServer = async () => { for (let i = 0; i < 120; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
startServer();
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv && srv.kill('SIGKILL'); } catch {}
  for (const root of [wt, fakeHome, stubDir]) { try { endRootedProcesses(root); } catch { } } // dtach, the wrapper, the stub agy — every process this suite caused runs under one of these roots
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [wt, `${wt}-chrome`, fakeHome, stubDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
await waitServer();

// ── raw CDP ──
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
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch {} await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
/** A REAL click at the element's centre that the ELEMENT received (a layout that moves between the measure and the press —
 *  an auto-opened document tiling beside the chat — is measured again, up to 4 times). The centre is that of one of the
 *  element's OWN boxes (getClientRects): an inline link that wraps has two, and the centre of their union box is the
 *  paragraph between them — the 2.369.341 runner red, where the id broke at a hyphen in DejaVu (ci-341-reds). */
const realClickEl = async (expr) => {
  for (let i = 0; i < 4; i++) {
    if (!(await evalJs(`(() => { const e = ${expr}; if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; })()`))) return false;
    await sleep(350); // the chat re-pins / re-folds after a scroll — press where the element IS, not where it was
    const r = await evalJs(`(() => { const e = ${expr}; if (!e) return null; window.__vsHit = false; e.addEventListener('click', () => { window.__vsHit = true; }, { once: true, capture: true }); const on = (h) => !!h && (h === e || e.contains(h)); const boxes = [...e.getClientRects()].filter((q) => q.width > 0 && q.height > 0); if (!boxes.length) boxes.push(e.getBoundingClientRect()); for (const q of boxes) { const x = q.left + q.width / 2, y = q.top + q.height / 2; if (on(document.elementFromPoint(x, y))) return { x, y, hits: true }; } const q = boxes[0]; return { x: q.left + q.width / 2, y: q.top + q.height / 2, hits: false }; })()`);
    if (!r) return false;
    if (r.hits) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
      await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
      await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
      if (await evalJs('window.__vsHit === true')) return true;
    }
    await sleep(400);
  }
  return false;
};

const VIEW = (sid) => `[...app.sessions.values()].find((v) => v && v.sessionId === ${JSON.stringify(sid)})`;
const LIST = (sid) => `(${VIEW(sid)})?._messageList`;
const CARD = (sid) => `(${LIST(sid)})?.querySelector('.chat-sub-card[data-sub-id="${S}"]')`;
const SUBWIN = `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.virtualId === 'sub-${S}')`;
let liveWs = null; const frames = [];
const openWs = async () => { liveWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => liveWs.on('open', r)); liveWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} }); };
const create = async (reqId) => {
  const before = frames.filter((m) => m?.type === 'created').length;
  liveWs.send(JSON.stringify({ type: 'create', backend: 'antigravity', mode: 'chat', cwd: CWD, reqId }));
  for (let i = 0; i < 80; i++) { const made = frames.filter((m) => m?.type === 'created'); if (made.length > before) return made[made.length - 1].sessionId; await sleep(250); }
  return null;
};
const attach = async (sid, name) => {
  await evalJs(`app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(name)}, ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }); true`);
  return waitFor(`!!(${VIEW(sid)})?._messageList`, 20000);
};
const TURN = `please start a subagent — its timeline is [\`${S}\`](conversation://${S}); this one is not ours: [\`${UNKNOWN.slice(0, 8)}\`](conversation://${UNKNOWN})`;

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(500);
  await openWs();

  console.log('K1 THE CARD in the parent chat');
  const sid = await create('agy-sub-1');
  check('an Antigravity chat is created (the stub agy behind the real agy-wrapper)', !!sid);
  check('the chat window attaches', verdictOf(await attach(sid, 'agy subagents')));
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text: TURN }));
  check('the invoke_subagent row becomes a SUBAGENT CARD (read from the agy store by the wrapper)', verdictOf(await waitFor(`!!(${CARD(sid)})`, 25000)), await evalJs(`(${LIST(sid)})?.innerText?.slice(-600) || ''`));
  await waitFor(`!(${CARD(sid)})?.querySelector('.chat-tool-output-pending')`, 15000);
  const k1 = await evalJs(`(() => { const c = ${CARD(sid)}; const lbl = c.querySelector('.chat-tool-label'); return { label: lbl.textContent, html: lbl.innerHTML, type: c.querySelector('.chat-agent-model')?.textContent, elapsed: c.querySelector('.chat-sub-elapsed')?.textContent, since: c.querySelector('.chat-sub-elapsed')?.dataset.subSince || null, btn: c.querySelector('.chat-agent-view-btn')?.textContent, sums: [...c.querySelectorAll('summary')].map((s) => s.textContent), files: c.querySelector('.chat-sub-files')?.textContent || '', task: c.querySelector('details pre')?.textContent || '', answerHtml: c.querySelector('.chat-text')?.innerHTML || '', bTags: c.querySelectorAll('b').length }; })()`);
  check('its head: «Subagent: <role>», the type chip, how long it ran (0:54), «Open timeline» — finished (no spinner)', gateOf(/Subagent: 示例评审专家 <b>bold<\/b>/.test(k1.label)) && k1.type === 'self' && k1.elapsed === '0:54' && !k1.since && k1.btn === 'Open timeline', k1);
  check('a store string is TEXT: the role\'s <b> is escaped (no <b> element in the card)', k1.bTags === 0 && verdictOf(/&lt;b&gt;bold&lt;\/b&gt;/.test(k1.html)), k1.html.slice(0, 200));
  check('the task the parent gave (folded, its title), its answer (folded, the first line as its summary), the file it wrote', gateOf(k1.sums[0].startsWith('Task')) && gateOf(/Message from Parent Agent/.test(k1.sums[0])) && gateOf(/按 100 分制打分/.test(k1.task)) && gateOf(k1.sums.some((s) => /✓ 评审完成：88\/100/.test(s))) && gateOf(/88\/100/.test(k1.answerHtml)) && verdictOf(/Files it wrote: \/home\/u\/workspace\/示例项目\/report\.md/.test(k1.files)), k1);

  // the sub's report.md is a deliverable: the Artifacts auto-open tiles it beside the chat (artifacts.autoOpenDocs) — let it land
  await waitFor(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.action === 'openDoc')`, 8000); await sleep(600);
  console.log('K2 «Open timeline» opens the sub\'s own timeline (the virtual session sub-<id>)');
  // the card folds with its run of tool rows exactly like claude's Agent card (chat.collapseKinds 'agent' — the default);
  // the run's header opens it, as a person does
  const MSG = `(${CARD(sid)}).closest('.chat-msg')`;
  const HEAD = `(() => { let x = (${MSG}).previousElementSibling; while (x && !x.classList.contains('chat-run-header')) x = x.previousElementSibling; return x; })()`;
  if (await evalJs(`(${MSG}).classList.contains('chat-run-collapsed')`)) {
    let opened = false;
    for (let i = 0; i < 4 && !opened; i++) { await realClickEl(HEAD); opened = await waitFor(`!(${MSG}).classList.contains('chat-run-collapsed') && (${CARD(sid)}).getBoundingClientRect().height > 0`, 2500); } // a fold pass may rebuild the header under the pointer
    check('the card folds with its run like claude\'s Agent card; a REAL click on the run\'s header opens it', verdictOf(opened));
  }
  check('a REAL click on «Open timeline» lands on the button', verdictOf(await realClickEl(`(${CARD(sid)}).querySelector('.chat-agent-view-btn')`)));
  check('a window opens for sub-<id>', verdictOf(await waitFor(`!!(${SUBWIN})`, 10000)), await evalJs(`[...app.wm.windows.values()].map((w) => w.title)`));
  check('…and draws the sub\'s timeline', verdictOf(await waitFor(`(${SUBWIN})?.content?.querySelectorAll('.chat-msg').length >= 6`, 15000)), await evalJs(`(${SUBWIN})?.content?.innerText?.slice(0, 400) || ''`));
  const k2 = await evalJs(`(() => { const w = ${SUBWIN}; const msgs = [...w.content.querySelectorAll('.chat-msg')]; return { title: w.title, n: msgs.length, seen: w.content.innerText, all: w.content.textContent, titles: msgs.map((m) => m._rawMsg && m._rawMsg.backendMeta && m._rawMsg.backendMeta.title).filter(Boolean) }; })()`);
  check('the task as a bubble from «Parent Agent», its tool rows in the order it ran them (read_file, run_command, write_file, send_message — folded into runs like any chat), its last words',
    gateOf(/Message from “Parent Agent”/.test(k2.seen)) && gateOf(/按 100 分制打分/.test(k2.seen)) && k2.titles.join() === 'read_file,run_command,write_file,send_message' && gateOf(/wc -l/.test(k2.all)) && gateOf(/Created file \/home\/u\/workspace\/示例项目\/report\.md/.test(k2.seen)) && verdictOf(/I sent my evaluation to the Parent Agent/.test(k2.seen)),
    { title: k2.title, n: k2.n, titles: k2.titles, seen: k2.seen.slice(0, 500) });
  await evalJs(`(() => { const w = ${SUBWIN}; app.wm.closeWindow ? app.wm.closeWindow(w.id) : w.onClose?.(); return true; })()`);
  await waitFor(`!(${SUBWIN})`, 5000);

  console.log('K3 the conversation:// links in the agent\'s text');
  // the AGENT's text (its reply echoes the turn — the user's own bubble renders the same links, clipped when long)
  const LINK = `[...((${LIST(sid)})?.querySelectorAll('.chat-msg-assistant .chat-sub-link[data-sub="${S}"]') || [])].pop()`, ULINK = `[...((${LIST(sid)})?.querySelectorAll('.chat-msg-assistant .chat-sub-link[data-sub="${UNKNOWN}"]') || [])].pop()`;
  check('the agent\'s [`<id>`](conversation://<id>) is OUR link (.chat-link, data-sub) — not inert text', verdictOf(await waitFor(`!!(${LINK}) && (${LINK}).classList.contains('chat-link')`, 10000)), await evalJs(`(${LIST(sid)})?.querySelector('.chat-msg-assistant:last-of-type')?.innerHTML?.slice(0, 600) || ''`));
  const u = await evalJs(`(() => { const l = ${ULINK}; return l ? { unknown: l.classList.contains('chat-sub-unknown'), chip: l.querySelector('.chat-sub-chip')?.textContent || '' } : null; })()`);
  check('a link to a sub this conversation does not know carries the chip that says so', !!u && gateOf(u.unknown) && u.chip === 'unknown subagent', u);
  check('a REAL click on the known link…', verdictOf(await realClickEl(LINK)));
  check('…opens THAT sub\'s timeline (the same window the card opens)', verdictOf(await waitFor(`!!(${SUBWIN}) && (${SUBWIN}).content.querySelectorAll('.chat-msg').length >= 6`, 15000)));
  // THE RUNNER'S WRAP on every box (ci-341-reds): the runner's DejaVu broke the id at a hyphen across two lines, so the
  // centre of the link's union box was the paragraph between its pieces and the old aim never pressed. Narrow the
  // agent's paragraph until the link breaks the same way — the premise asserted (two line boxes, the union centre OFF
  // the link) — then the CONTROL presses that centre (the pre-fix aim: it lands on the paragraph and opens nothing) and
  // the leg's aim (inside one of the link's own boxes) opens THAT sub's timeline.
  await evalJs(`(() => { const w = ${SUBWIN}; app.wm.closeWindow(w.id); return true; })()`);
  await waitFor(`!(${SUBWIN})`, 5000);
  const WRAP = `(() => { const e = ${LINK}; const p = e.closest('p') || e.parentElement; const on = (h) => !!h && (h === e || e.contains(h)); const full = Math.floor(p.getBoundingClientRect().width); for (let w = full; w >= 60; w -= 4) { p.style.width = w + 'px'; e.scrollIntoView({ block: 'center' }); const rs = e.getClientRects(); if (rs.length < 2) continue; const q = e.getBoundingClientRect(); if (!on(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2))) return { width: w, boxes: rs.length }; } p.style.width = ''; return null; })()`;
  const wrap = await evalJs(WRAP);
  check('the runner\'s premise holds here: the link breaks across two lines and the centre of its union box is OFF it', !!wrap, wrap);
  if (wrap) {
    await sleep(350); // the chat re-pins after the scroll (as realClickEl allows) — the press below re-reads the box
    const pre = await evalJs(`(() => { const e = ${LINK}; window.__vsWrapClicks = []; document.addEventListener('click', (ev) => { window.__vsWrapClicks.push({ target: ev.target.tagName + '.' + [...ev.target.classList].join('.'), onLink: !!ev.target.closest?.('.chat-sub-link[data-sub]') }); }, { capture: true, once: true }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, boxes: e.getClientRects().length }; })()`);
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pre.x, y: pre.y });
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: pre.x, y: pre.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pre.x, y: pre.y, button: 'left', clickCount: 1 });
    await waitFor('window.__vsWrapClicks.length > 0', 5000); // the click's own record: the sub's window opens inside the handler, synchronously
    const ctl = await evalJs(`({ clicks: window.__vsWrapClicks, opened: !!(${SUBWIN}) })`);
    check('CONTROL (the pre-fix aim): a press at the wrapped link\'s union-box centre lands on the paragraph and opens nothing — the runner\'s red', pre.boxes >= 2 && ctl.clicks.length === 1 && !ctl.clicks[0].onLink && !ctl.opened, { pre, ...ctl });
    check('a REAL click on the WRAPPED link (inside one of its own line boxes)…', verdictOf(await realClickEl(LINK)));
    check('…opens THAT sub\'s timeline', verdictOf(await waitFor(`!!(${SUBWIN}) && (${SUBWIN}).content.querySelectorAll('.chat-msg').length >= 6`, 15000)), await evalJs(`[...app.wm.windows.values()].map((w) => w._openSpec?.virtualId || w._openSpec?.action)`));
    await evalJs(`(() => { const p = (${LINK}).closest('p') || (${LINK}).parentElement; p.style.width = ''; return true; })()`);
  }

  console.log('K4 the Artifacts chip counts the file the SUB wrote');
  // (lane mask-value-shape) 产出 is drawn in EVERY chat view now, even at zero — read THIS conversation's own bar
  const AFCHIP = `(${VIEW(sid)})?._statusBar?.element?.querySelector('.chat-status-artifacts')`;
  check('the chip reads «Artifacts · 1»', verdictOf(await waitFor(`/Artifacts · 1/.test((${AFCHIP})?.textContent || '')`, 10000)), await evalJs(`(${AFCHIP})?.textContent || '(no chip)'`));
  const card = await evalJs(`(() => { const c = (${LIST(sid)})?.querySelector('.chat-artifact-card'); return c ? { name: c.querySelector('.chat-artifact-name')?.textContent || '', text: c.textContent } : null; })()`);
  check('…and its card names report.md', !!card && verdictOf(/report\.md/.test(card.name)), card);
  check('no page error on the way', pageErrors.length === 0, pageErrors);

  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (name) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
  const CARDOF = (s0, id) => `(${LIST(s0)})?.querySelector('.chat-sub-card[data-sub-id="${id}"]')`;
  const linesIn = (s0) => evalJs(`(((${LIST(s0)})?.textContent || '').match(/Antigravity started 1 subagent/g) || []).length`);   // r9901 (6): textContent — a folded run's member counts too
  // r9901 (4)(5): each 1.5.25 card's Task (the stream's prompt / the planner's) and its words where no answer is read
  const CARDSAY = (s0) => `[${JSON.stringify(S1)}, ${JSON.stringify(S2)}].map((id) => { const c = (${LIST(s0)})?.querySelector('.chat-sub-card[data-sub-id="' + id + '"]'); return c ? { task: c.querySelector('details pre')?.textContent || '', words: c.querySelector('.chat-sub-noanswer')?.textContent || '' } : null; })`;
  const SAYS_TRUE = (s0) => `(${CARDSAY(s0)}).every((c, i) => c && c.task === ${JSON.stringify([PROMPT0[S1], PROMPT0[S2]])}[i] && c.words === 'Its reply is not shown here')`;
  const openRuns = async (s0) => { for (let i = 0; i < 3; i++) { const h = await evalJs(`[...((${LIST(s0)})?.querySelectorAll('.chat-run-header') || [])].filter((x) => x.nextElementSibling && x.nextElementSibling.classList.contains('chat-run-collapsed')).length`); if (!h) return; await realClickEl(`[...(${LIST(s0)}).querySelectorAll('.chat-run-header')].find((x) => x.nextElementSibling && x.nextElementSibling.classList.contains('chat-run-collapsed'))`); await sleep(300); } };

  console.log('K6 B-2063: agy 1.5.25 starts a subagent in a step of its own — the measured turn draws CARDS, no line');
  fs.writeFileSync(path.join(stubDir, 'cid'), P0);   // this chat's agy speaks the measured conversation
  const sid6 = await create('agy-sub-6');
  check('a second Antigravity chat on the measured conversation is created and attached', !!sid6 && verdictOf(await attach(sid6, 'agy 1.5.25')));
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid6, text: 'measured1525' }));
  check('the measured turn draws TWO cards — one a start, linked to its sub by the id the stream names', verdictOf(await waitFor(`!!(${CARDOF(sid6, S1)}) && !!(${CARDOF(sid6, S2)})`, 25000)), await evalJs(`(${LIST(sid6)})?.innerText?.slice(-600)`));
  await sleep(800);
  await openRuns(sid6);   // r9901 (6): counted with every run unfolded
  check('…and NO «Antigravity started» line (the release said it twice a start)', (await linesIn(sid6)) === 0, await linesIn(sid6));
  check('each card\'s Task is what the stream named at its start, and it says «Its reply is not shown here» — never «It sent no answer» (1.5.25 keeps no messages)', verdictOf(await waitFor(SAYS_TRUE(sid6), 15000)), await evalJs(CARDSAY(sid6)));
  await evalJs(`(() => { const c = ${CARDOF(sid6, S1)}; c && c.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300);
  await shot('agy-1525-cards.png');
  const SUBWIN1 = `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.virtualId === 'sub-${S1}')`;
  check('a REAL click on the first card\'s «Open timeline» lands on it', verdictOf(await realClickEl(`(${CARDOF(sid6, S1)}).querySelector('.chat-agent-view-btn')`)));
  check('…and opens THAT sub\'s timeline (the card, opened)', verdictOf(await waitFor(`!!(${SUBWIN1}) && (${SUBWIN1}).content.querySelectorAll('.chat-msg').length >= 1`, 15000)), await evalJs(`[...app.wm.windows.values()].map((w) => w.title)`));
  await sleep(500); await shot('agy-1525-card-opened.png');
  await evalJs(`(() => { const w = ${SUBWIN1}; if (w) { app.wm.closeWindow ? app.wm.closeWindow(w.id) : w.onClose?.(); } return true; })()`);
  try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid6 })); } catch {}
  await sleep(1500);

  console.log('K7 B-2063 law 3: the same turn under the RELEASE\'s wrapper branch, then the update — cards where there were lines');
  const WRAPPER7 = path.join(wt, 'data/bin/agy-wrapper.js'), wsrc = fs.readFileSync(WRAPPER7, 'utf8');
  const OPEN = "      if (s.tool_name === 'invoke_subagent' && !spawns.has(key)) {\n";
  const ONCE = "      if (!toolSeen.has(key)) {\n        toolSeen.set(key, true);\n        if (!spawns.has(key)) notice('info', startedLine(started), 'subagents', { once: true });\n";
  check('the release-branch needles are present (the copy changes exactly them)', wsrc.split(OPEN).length === 2 && wsrc.split(ONCE).length === 2);
  fs.writeFileSync(WRAPPER7, wsrc.replace(OPEN, "      if (false) {\n").replace(ONCE, "      if (s.state === 'DONE' || !toolSeen.has(key)) {\n        toolSeen.set(key, true);\n        if (!spawns.has(key)) notice('info', startedLine(started), 'subagents');\n"));
  const sid7 = await create('agy-sub-7');
  check('a chat whose wrapper is the RELEASE\'s branch is created and attached', !!sid7 && verdictOf(await attach(sid7, 'agy 1.5.25 old')));
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid7, text: 'measured1525' }));
  check('under the release\'s branch: the line TWICE a start and no card — the owner\'s state', verdictOf(await waitFor(`(((${LIST(sid7)})?.innerText || '').match(/Antigravity started 1 subagent/g) || []).length === 4`, 20000)) && !(await evalJs(`!!(${CARDOF(sid7, S1)}) || !!(${CARDOF(sid7, S2)})`)), await linesIn(sid7));
  await shot('agy-1525-release-lines.png');
  fs.writeFileSync(WRAPPER7, wsrc);   // THE UPDATE: the new wrapper on disk — the conversation's running wrapper keeps the old code (dtach)
  try { srv.kill('SIGKILL'); } catch {}
  await sleep(500);
  startServer(); await waitServer();
  await cdp('Page.reload', { ignoreCache: true }); await waitApp(); await sleep(500);
  try { liveWs.close(); } catch {}
  await openWs();
  check('the chat re-attaches on the updated server (its running wrapper is still the release\'s)', verdictOf(await attach(sid7, 'agy 1.5.25 old')));
  check('after the update the rebuilt history draws the TWO cards where the lines were', verdictOf(await waitFor(`!!(${CARDOF(sid7, S1)}) && !!(${CARDOF(sid7, S2)})`, 25000)), await evalJs(`(${LIST(sid7)})?.innerText?.slice(-600)`));
  await openRuns(sid7);   // r9901 (6): counted with every run unfolded
  check('…and ONE line a start (the second, the release\'s DONE line, is folded in the reading — the journal keeps it)', (await linesIn(sid7)) === 2, await linesIn(sid7));
  check('…each history card\'s Task is what the parent\'s planner gave its call (its transcript), and it says «Its reply is not shown here»', verdictOf(await waitFor(SAYS_TRUE(sid7), 15000)), await evalJs(CARDSAY(sid7)));
  await evalJs(`(() => { const c = ${CARDOF(sid7, S1)}; c && c.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300);
  await shot('agy-1525-history-cards.png');
  check('no page error in K6 / K7', pageErrors.length === 0, pageErrors);

  console.log('K8 row B-512b: a store of helpers that answers after TEN seconds — the history at once, each card later, in its own row');
  const CARDS8 = path.join(wt, 'src/agy-cards.js'), csrc = fs.readFileSync(CARDS8, 'utf8'), DOOR8 = "const { snapshotsOf } = require('./agy-store-fs');\n";
  check('the reader of the store is where the ten seconds go in', csrc.split(DOOR8).length === 2);
  fs.writeFileSync(CARDS8, csrc.replace(DOOR8, "const { snapshotsOf: read } = require('./agy-store-fs');\nconst snapshotsOf = (x) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10000); return read(x); };\n"));
  const anew = async (meanwhile = () => { }) => {   // the hub forgets every card it has read
    try { srv.kill('SIGKILL'); } catch {}
    await sleep(500); meanwhile(); startServer(); await waitServer();
    await cdp('Page.reload', { ignoreCache: true }); await waitApp(); await sleep(500);
    try { liveWs.close(); } catch {}
    await openWs();
  };
  const OF = (ro) => `[...app.sessions.values()].find((v) => v && v._messageList && !!v._readOnly === ${ro} && v._getSessionIds && v._getSessionIds().backendSessionId === ${JSON.stringify(P0)})`;
  const comesLate = async (what, V, openIt, pic, starts = false) => {
    const L = `(${V})?._messageList`, reads = `(${L})?.querySelectorAll('.chat-sub-reading').length`, ids = `[...((${L})?.querySelectorAll('[data-msg-id]') || [])].filter((e) => !e.querySelector('.chat-artifact-card')).map((e) => e.dataset.msgId)`;
    const t0 = Date.now(); await openIt();
    const there = verdictOf(await waitFor(`${reads} === 2 && !(${L}).querySelector('.chat-sub-card')`, 9000)), ms = Date.now() - t0, before = await evalJs(ids);
    check(`${what}: its history is on the page after ${ms} ms, the store still silent; both starts say that their cards are being read`, there && before.length >= 3, { before, text: await evalJs(`(${L})?.innerText?.slice(-400) || ''`) });
    await shot(`agy-late-${pic}-reading.png`);
    check('…each card comes to its own row, and the row says it no more', verdictOf(await waitFor(`${reads} === 0 && [${JSON.stringify(S1)}, ${JSON.stringify(S2)}].every((id) => (${L}).querySelectorAll('.chat-sub-card[data-sub-id="' + id + '"]').length === 1)`, 25000)), await evalJs(`(${L})?.innerText?.slice(-400) || ''`));
    const after = await evalJs(ids);
    check(`…no row${starts ? ' above what the started program says' : ''} is added, none moves`, JSON.stringify(starts ? after.slice(0, before.length) : after) === JSON.stringify(before), { before, after });
    await shot(`agy-late-${pic}-cards.png`);
  };
  await anew();
  await comesLate('the live chat', VIEW(sid7), () => attach(sid7, 'agy 1.5.25 old'), 'live');
  try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid7 })); } catch {}
  await sleep(1500);
  // agy holds a conversation by its database, and that turn is the only one of its transcript: the chat of K6, which told the same steps first, is none of it here (agy gives no step twice)
  fs.mkdirSync(path.join(store, 'conversations'), { recursive: true }); { const db = new (require('node:sqlite').DatabaseSync)(path.join(store, 'conversations', `${P0}.db`)); db.exec('CREATE TABLE trajectory_meta (trajectory_id text)'); db.close(); }
  const KEPT = path.join(wt, 'data/own-lines'), runs = () => fs.readdirSync(KEPT).flatMap((d) => fs.readdirSync(path.join(KEPT, d)).map((f) => path.join(KEPT, d, f))).filter((f) => f.endsWith('.jsonl') && fs.readFileSync(f, 'utf8').includes(P0)), told = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('Antigravity started 1 subagent')).length; let ofK6 = [];
  await anew(() => { ofK6 = runs().filter((f) => !told(f)); for (const f of ofK6) fs.rmSync(f); });
  check('of the two chats that told that turn the older wrapper\'s alone is kept, its line twice a start', ofK6.length === 1 && runs().length === 1 && told(runs()[0]) === 4, { ofK6, left: runs().map(told) });
  { // row B-333c: a View History is drawn from the record that VibeSpace keeps of the conversation, and that has the cards: nobody waits for the store, and no row says that it does
    const L = `(${OF(true)})?._messageList`, t0 = Date.now(); await evalJs(`app.viewSession(${JSON.stringify(P0)}, ${JSON.stringify(CWD)}, 'agy 1.5.25 old', { backend: 'antigravity', backendSessionId: ${JSON.stringify(P0)} }); true`);
    const there = verdictOf(await waitFor(`[${JSON.stringify(S1)}, ${JSON.stringify(S2)}].every((id) => (${L})?.querySelectorAll('.chat-sub-card[data-sub-id="' + id + '"]').length === 1)`, 9000)), ms = Date.now() - t0;
    const now = await evalJs(`(() => { const l = ${L}; return l ? { reading: l.querySelectorAll('.chat-sub-reading').length, lines: ((l.textContent || '').match(/Antigravity started 1 subagent/g) || []).length } : null; })()`);
    check(`its View History: both cards are on the page after ${ms} ms, the store still silent, and no row says that one is being read`, there && !!now && now.reading === 0, now);
    check('…and a start that only the older wrapper\'s line tells of says it once (that line stands twice in its lines)', !!now && now.lines === 2, now);
    await shot('agy-late-view-cards.png');
  }
  await evalJs(`(() => { for (const [id, v] of [...app.sessions]) if (v && v._readOnly) app.wm.closeWindow(id); return true; })()`);
  await sleep(500); await anew();
  await comesLate('its Resume, in the window that makes the chat', OF(false), () => evalJs(`app.resumeSession(${JSON.stringify(P0)}, ${JSON.stringify(CWD)}, 'agy 1.5.25 again', { mode: 'chat', backend: 'antigravity', backendSessionId: ${JSON.stringify(P0)} }); true`), 'resume', true);
  { const sid8 = await evalJs(`(${OF(false)})?.sessionId || ''`); if (sid8) try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid8 })); } catch {} }
  await sleep(500);
  fs.writeFileSync(CARDS8, csrc);
  check('no page error in K8', pageErrors.length === 0, pageErrors);

  console.log('K5 CONTROL: the pre-lane normalizer (no `subagent` case) — the owner\'s state');
  const NORM = path.join(wt, 'src/acp-message-manager.js');
  const ns = fs.readFileSync(NORM, 'utf8'), CASE = "      case 'subagent': return this._processSubagent(record, emit);\n";
  check('CONTROL needle present', verdictOf(ns.includes(CASE)));
  fs.writeFileSync(NORM, ns.replace(CASE, ''));
  try { srv.kill('SIGKILL'); } catch {}
  await sleep(500);
  startServer(); await waitServer();
  await cdp('Page.reload', { ignoreCache: true }); await waitApp(); await sleep(500);
  try { liveWs.close(); } catch {}
  await openWs();
  check('the chat re-attaches on the restarted server', verdictOf(await attach(sid, 'agy subagents')));
  await waitFor(`(${LIST(sid)})?.querySelectorAll('.chat-msg').length >= 3`, 15000);
  const ctl = await evalJs(`(() => { const l = ${LIST(sid)}; return { cards: l.querySelectorAll('.chat-sub-card').length, btns: l.querySelectorAll('.chat-agent-view-btn').length, row: [...l.querySelectorAll('.chat-msg-tool-result')].some((el) => el._rawMsg && el._rawMsg.backendMeta && el._rawMsg.backendMeta.title === 'invoke_subagent' && el._rawMsg.toolName === 'Tool') }; })()`);
  check('CONTROL: no card and no timeline button — the row is a plain tool row (the legs above can go red)', ctl.cards === 0 && ctl.btns === 0 && verdictOf(ctl.row), ctl);
  try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid })); liveWs.close(); } catch {}
} catch (e) {
  failed++;
  console.error('✗ suite threw: ' + (e && e.stack || e));
}
console.log(`  pictures in ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
cleanup();
process.exit(failed ? 1 : 0);
