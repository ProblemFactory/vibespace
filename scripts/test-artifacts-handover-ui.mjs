#!/usr/bin/env node
// A HELPER'S DELIVERABLE, SEEN END TO END ON A REAL PAGE (lane artifacts-handover-chrome, heavy; the fast half is
// test-artifacts-handover). A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP
// (test-artifacts-chrome's skeleton). THREE stub `claude` chats behind the real chat-wrapper: "lead" (the one the user
// talks to — the page shows it), "helper" (same Task Group) and "outsider" (no group); each plays the step its user line
// names (STEP <id>) from a plan file, and runs the REAL shipped CLIs from its own session env:
//   ① lead's turn runs a Task whose sidechain (subagents/agent-<id>.jsonl + its meta's toolUseId) Writes notes.md ⇒ ONE
//     card at the Task result saying "By subagent <name>", the chip "Artifacts · 1"; a reload shows the same card once
//   ② helper (wrote report.md with Write, made a design with vibespace-design new) runs
//     `vibespace-msg send lead "设计好了" --artifact <design> <report.md>` ⇒ the CLI says both were handed over; lead's
//     chat gets the message (the waiting strip) AND two "Handed over by helper" cards, its Artifacts list both rows; the
//     Design window OPENS on the design (title = its name) and the Design home says "via helper"; helper's own rows
//     carry handedTo
//   ③ refusals through the real CLI: a path helper does not own / the outsider (no shared group) / 21 paths ⇒ refused
//     by name, nothing sent (lead's chat unchanged)
//   ④ `vibespace-design open <dir> --for lead` from helper = ②'s design part (card + window + home) — the person back in
//     lead's conversation first (an agent's Design opens beside a chat only where the person looks: agent-window-no-pop)
//   ⑤ zh at 390 px: the hand-over and subagent cards say 移交自 / 子代理, the chip and every card inside the viewport, no
//     card word clipped (rect census); the chip sits IN the phone bar's ONE row (chips past its width fold behind ⋯ —
//     display:none, a 0×0 rect: the 2.369.358 mirror red, «产出 · 4» folded in DejaVu Sans because the desk's 24 px mouse
//     floor widened the icon chips 20 → 24 px; CONTROL, DejaVu leg: that floor put back on the phone's chips folds it)
// FONT LEGS (ci358-reds): the whole suite runs in the hosted runner's DejaVu Sans (a scratch fontconfig, scratch.mjs
// runFontLegs) and in this box's face; VS_CPU_THROTTLE=<n> slows the page's main thread n×.
// Run: node scripts/test-artifacts-handover-ui.mjs [--font dejavu|box]   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, runFontLegs, runnerFontEnv, drawnFace, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): the start's own temp folder
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE START'S OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so the browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-artifacts-handover-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const VNC_ENV = await vncEnv();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
const fi = process.argv.indexOf('--font'), FONT = fi > 0 ? process.argv[fi + 1] : null; // one font leg; none = every leg, each a child
if (!FONT) process.exit(runFontLegs(fileURLToPath(import.meta.url)));
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('artifacts-handover-ui-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
const fontsDir = scratch('artifacts-handover-ui-fonts');
const FONT_ENV = FONT === 'dejavu' ? runnerFontEnv(fontsDir) : {};
fs.mkdirSync(stubDir, { recursive: true });
const CWD = { lead: path.join(fakeHome, 'lead'), helper: path.join(fakeHome, 'helper'), outsider: path.join(fakeHome, 'outsider') };
for (const d of Object.values(CWD)) fs.mkdirSync(d, { recursive: true });
const SIDS = { lead: '5c3a0000-0000-4000-8000-0000000ab001', helper: '5c3a0000-0000-4000-8000-0000000ab002', outsider: '5c3a0000-0000-4000-8000-0000000ab003' };
const NOTES = path.join(CWD.lead, 'notes.md'), REPORT = path.join(CWD.helper, 'report.md'), OTHER = path.join(CWD.helper, 'other.md');
const LANDING = path.join(CWD.helper, 'designs/landing'), POSTER = path.join(CWD.helper, 'designs/poster');
fs.writeFileSync(OTHER, '# not written by the helper\n');
const SUB = path.join(fakeHome, '.claude/projects', CWD.lead.replace(/[^a-zA-Z0-9]/g, '-'), SIDS.lead, 'subagents'); // the CLI's sidechain layout
const RUNLOG = path.join(stubDir, 'run.log'), PLAN = path.join(stubDir, 'plan.json');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));

// ── the plan: what each STEP plays (records on stdout; files on disk first; the real CLIs from the stub's own env) ──
const A = (id, content) => ({ type: 'assistant', message: { id, type: 'message', role: 'assistant', model: 'claude-fable-5', content, usage: { input_tokens: 1, output_tokens: 1 } } });
const R = (tid, extra = {}) => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: 'ok' }] }, ...extra });
const say = (id, text) => A(id, [{ type: 'text', text }]);
const W = (id, file, content) => A('msg_' + id, [{ type: 'tool_use', id, name: 'Write', input: { file_path: file, content } }]);
const side = { type: 'assistant', uuid: 'side-1', timestamp: new Date().toISOString(), cwd: CWD.lead, sessionId: SIDS.lead, isSidechain: true, agentId: 'a01', message: { id: 'msg_side1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_S1', name: 'Write', input: { file_path: NOTES, content: '# Notes\n' } }] } };
const MANY = Array.from({ length: 21 }, (_, i) => ['--artifact', path.join(CWD.helper, `f${i}.md`)]).flat();
const STEPS = {
  a1: { disk: [[NOTES, '# Notes\n'], [path.join(SUB, 'agent-a01.jsonl'), JSON.stringify(side) + '\n'], [path.join(SUB, 'agent-a01.meta.json'), JSON.stringify({ agentType: 'general-purpose', description: 'Draft the notes', toolUseId: 'toolu_T1' })]],
    recs: [say('msg_a1', 'Delegating the notes.'), A('msg_a2', [{ type: 'tool_use', id: 'toolu_T1', name: 'Task', input: { description: 'Draft the notes', prompt: 'write notes.md', subagent_type: 'general-purpose' } }]),
      R('toolu_T1', { tool_use_result: { status: 'completed', agentId: 'a01' } }), say('msg_a3', 'Notes drafted.')] },
  b1: { run: [['vibespace-design', 'new', 'landing', '--title', 'Landing'], ['vibespace-design', 'new', 'poster', '--title', 'Poster']], disk: [[REPORT, '# Report\n\nthe landing page\n']],
    recs: [W('toolu_B1', REPORT, '# Report\n\nthe landing page\n'), R('toolu_B1'), say('msg_b1', 'Design started.')] },
  b2: { run: [['vibespace-msg', 'send', 'lead', '设计好了', '--artifact', LANDING, REPORT]], recs: [say('msg_b2', 'Handed over.')] },
  b3: { run: [['vibespace-msg', 'send', 'lead', 'not mine', '--artifact', OTHER], ['vibespace-msg', 'send', 'outsider', 'a stranger', '--artifact', REPORT], ['vibespace-msg', 'send', 'lead', 'too many', ...MANY]], recs: [say('msg_b3', 'Refusals tried.')] },
  b4: { run: [['vibespace-design', 'open', POSTER, '--for', 'lead']], recs: [say('msg_b4', 'Poster handed over.')] },
};
fs.writeFileSync(PLAN, JSON.stringify(STEPS));
const stubPath = path.join(stubDir, 'claude');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs'), path = require('path'), cp = require('child_process');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const CWD = process.cwd(), NAME = path.basename(CWD);
const SID = ${JSON.stringify(SIDS)}[NAME] || '5c3a0000-0000-4000-8000-0000000ab0ff';
const BIN = ${JSON.stringify(path.join(wt, 'data/bin'))};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: CWD, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' });
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (b && b.text) || '').join('') : '';
let n = 0, buf = '';
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m || m.type !== 'user') continue;
    const k = n++;
    const id = (/STEP (\\w+)/.exec(textOf(m.message && m.message.content)) || [])[1];
    const st = (JSON.parse(fs.readFileSync(${JSON.stringify(PLAN)}, 'utf8')))[id] || {};
    for (const [f, c] of st.disk || []) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); } // the tool's own write, before its record
    for (const a of st.run || []) { // the REAL CLI over this session's env (VIBESPACE_API + its token)
      let rec;
      try { rec = { rc: 0, out: cp.execFileSync(process.execPath, [BIN + '/' + a[0], ...a.slice(1)], { cwd: CWD, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; }
      catch (e) { rec = { rc: e.status, out: String(e.stdout || '') + String(e.stderr || e.message) }; }
      fs.appendFileSync(${JSON.stringify(RUNLOG)}, JSON.stringify({ who: NAME, step: id, argv: a.slice(0, 4), ...rec }) + '\\n');
    }
    const P = st.recs || [say0('turn ' + k)];
    let j = 0;
    const next = () => {
      if (j < P.length) { out({ ...P[j], session_id: SID, uuid: 'ho-' + NAME + '-' + k + '-' + j }); j++; setTimeout(next, 60); return; }
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 500, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
      setTimeout(() => fs.appendFileSync(${JSON.stringify(RUNLOG)}, JSON.stringify({ who: NAME, step: id, done: true }) + '\\n'), 300);
    };
    setTimeout(next, 150);
  }
});
function say0(t) { return { type: 'assistant', message: { id: 'msg_' + Math.random().toString(36).slice(2), type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: t }], usage: { input_tokens: 1, output_tokens: 1 } } }; }
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const runs = (step, all = false) => { try { return fs.readFileSync(RUNLOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.step === step && (all || !r.done)); } catch { return []; } };

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), ...FONT_ENV, HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [fontsDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
await hub.ready();
const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); let j = null; try { j = await r.json(); } catch {} return { status: r.status, body: j }; };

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
const docs = [];   // 主开发 r9561 (record 3336's form): every Document request the page made — a landing is judged by its own request
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Network.requestWillBeSent' && m.params && m.params.type === 'Document') docs.push(m);
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
// BOUNDED (ci358-reds): a call the browser never answers is a named failure, never a hang
const cdp = (method, params = {}, ms = 30000) => new Promise((res, rej) => { const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error(`CDP ${method}: no answer in ${ms / 1000} s`)); }, ms); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
// 主开发 r9561 (lane bl-tests-chrome's hosted first-try red, record 3336's cure): A READ ACROSS A PAGE THAT RELOADS IS BOUNDED SHORT AND ASKED
// AGAIN — an evaluate sent as the page leaves can go unanswered for cdp()'s whole 30 s, longer than a wait's window, and the leg then read
// «not there». Every poll reads through evq (2 s, then asked again by its loop, whose own window is the outer guard); a page that throws is
// a read that says no, never a crash
const lostReads = { n: 0 };   // the red's stand-in: the next N reads go unanswered on purpose (answered only at their own bound)
const evb = async (expr, ms = 30000) => {
  if (lostReads.n > 0) { lostReads.n--; await sleep(ms); return null; }
  try { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, ms); if (r.exceptionDetails) return { __err: String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300) }; return r.result.value; } catch { return null; }
};
const EVQ_MS = 2000;
const evq = (expr) => evb(expr, EVQ_MS);
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await evq(expr); if (v && !v.__err) return true; await sleep(150); } const v = await evq(expr); return v && !v.__err ? v : false; };
const waitApp = async () => { const t0 = Date.now(); while (Date.now() - t0 < 30000) { if (await evq('window.app && app.ready ? Promise.resolve(app.ready).then(() => true) : null') === true) return true; await sleep(200); } throw new Error('no app after 30 s (each read bounded 2 s and asked again)'); };
/** the first Document request for `p` the page made since `mark` → its time after `t0` by the browser's own clock (ms), or null */
const docAt = (mark, p, t0) => { const m = docs.slice(mark).find((x) => { try { return new URL(x.params.request.url).pathname === p; } catch { return false; } }); return m ? Math.round(m.params.wallTime * 1000) - t0 : null; };
/** a reload LANDS by its own Document request, then the page is read (each read bounded short) */
const reloadLanded = async () => { const t0 = Date.now(), mark = docs.length; await cdp('Page.reload', {}); while (Date.now() - t0 < 20000 && docAt(mark, '/', t0) == null) await sleep(50); await reattach(); };
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`;
const CARDS = `[...((${VIEW})?._messageList?.querySelectorAll('.chat-artifact-card') || [])]`;
const cardsNow = () => evalJs(`(${CARDS}).map((e) => ({ key: e.dataset.key, kind: e.dataset.kind, name: e.querySelector('.chat-artifact-name')?.textContent, meta: e.querySelector('.chat-artifact-meta')?.textContent }))`);
const CHIP = `(document.querySelector('.chat-status-artifacts')?.textContent?.trim() || '')`;
const designWins = (dir) => `[...app.wm.windows.values()].filter((w) => w._design && w._design.dir === ${JSON.stringify(dir)}).map((w) => ({ title: String(w.title || ''), shown: !!(w.el || w.element) }))`;
let ws = null, leadWid = null;
const wid = {};
const turn = async (who, step) => { // the stub logs `done` after its result record (the off-page helper has no view to watch)
  ws.send(JSON.stringify({ type: 'chat-input', sessionId: wid[who], text: `STEP ${step}` }));
  for (let i = 0; i < 120; i++) { if (runs(step, true).some((r) => r.done)) return true; await sleep(250); }
  return false;
};
const reattach = async () => {
  await waitApp(); await sleep(1000);
  await evalJs(`window.__sid = ${JSON.stringify(leadWid)}; if (!${VIEW}) app.attachSession(${JSON.stringify(leadWid)}, 'lead', ${JSON.stringify(CWD.lead)}, { mode: 'chat', backend: 'claude' }); true`);
  await waitFor(`!!(${VIEW})?._messageList`, 20000);
};
try {
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');   // r9561: the Document requests (a landing's own)
  const THROTTLE = Number(process.env.VS_CPU_THROTTLE) || 0;
  if (THROTTLE > 1) { await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); console.log(`  (the page's CPU throttled ×${THROTTLE} — VS_CPU_THROTTLE)`); }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 860, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(800);
  ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => ws.on('open', r));
  const frames = [];
  ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });

  console.log('setup: lead on the page (its own createSession); helper + outsider created off-page; lead + helper in ONE Task Group');
  await evalJs(`app.createSession({ cwd: ${JSON.stringify(CWD.lead)}, name: 'lead', mode: 'chat', backend: 'claude' }); true`);
  for (let i = 0; i < 80 && !leadWid; i++) { leadWid = await evalJs(`([...app.sessions.values()].find((v) => v && v._messageList)?.sessionId) || null`); if (!leadWid) await sleep(250); }
  wid.lead = leadWid;
  await evalJs(`window.__sid = ${JSON.stringify(leadWid)}; true`);
  for (const name of ['helper', 'outsider']) {
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD[name], reqId: 'ho-' + name }));
    for (let i = 0; i < 80 && !wid[name]; i++) { const f = frames.find((m) => m?.type === 'created' && m.reqId === 'ho-' + name) || frames.find((m) => m?.type === 'created' && !Object.values(wid).includes(m.sessionId)); if (f) wid[name] = f.sessionId; else await sleep(250); }
    ws.send(JSON.stringify({ type: 'rename-session', webuiId: wid[name], name }));
  }
  await sleep(1500); // each stub's init record binds its conversation id (the hand-over below proves the names resolve)
  check('three live stub chats (lead on the page, helper + outsider off it)', !!(leadWid && wid.helper && wid.outsider), wid);
  const tg = await api('POST', '/api/tasks', { title: 'Hand-over', sessions: ['claude:' + SIDS.lead, 'claude:' + SIDS.helper] });
  const tid = tg.body && tg.body.task && tg.body.task.id;
  const tgs = await api('GET', '/api/tasks');
  check('lead + helper share ONE Task Group (the outsider is in none)', ((tgs.body.tasks || []).find((t) => t.id === tid)?.sessions || []).length === 2, tgs.body);
  check('lead\'s chat window attaches on the page', verdictOf(await waitFor(`!!document.querySelector('.chat-view .chat-input') && !!(${VIEW})`, 20000)));

  console.log('① lead\'s Task: its sidechain Writes notes.md ⇒ ONE card at the Task result, "By subagent …", the chip');
  check('lead\'s turn played (Task + its result carrying agentId)', verdictOf(await turn('lead', 'a1')));
  await waitFor(`(${CARDS}).length >= 1 && /Artifacts · 1/.test(${CHIP})`, 10000);
  const c1 = await cardsNow();
  check('ONE card for notes.md, saying "By subagent Draft the notes"', c1.length === 1 && c1[0].key === ':' + NOTES && verdictOf(/By subagent Draft the notes/.test(c1[0].meta || '')), c1);
  check('the chip reads "Artifacts · 1"', verdictOf(/Artifacts · 1/.test(await evalJs(CHIP))), await evalJs(CHIP));
  await reloadLanded();   // r9561: the landing by its own request, every read across it bounded short
  await waitFor(`(${CARDS}).length >= 1`, 15000); await sleep(600);
  const c1r = await cardsNow();
  check('a reload shows the same card ONCE, still "By subagent Draft the notes"', c1r.length === 1 && c1r[0].key === ':' + NOTES && verdictOf(/By subagent Draft the notes/.test(c1r[0].meta || '')), c1r);

  console.log('② helper hands its design + report over with the REAL vibespace-msg send --artifact');
  check('helper\'s first turn played (vibespace-design new ×2 + a Write of report.md)', verdictOf(await turn('helper', 'b1')), runs('b1'));
  await evalJs(`[...app.wm.windows.values()].filter((w) => w._design).forEach((w) => { try { app.wm.close ? app.wm.close(w.id) : w.close(); } catch {} }); true`);
  check('no Design window on the page before the hand-over (helper\'s own design opens on ITS user\'s view, not lead\'s)', (await evalJs(designWins(LANDING))).length === 0, await evalJs(designWins(LANDING)));
  check('helper\'s hand-over turn played', verdictOf(await turn('helper', 'b2')));
  const r2 = runs('b2')[0] || {};
  check('the CLI says BOTH were handed over to "lead" (the design and report.md)', r2.rc === 0 && gateOf(new RegExp(`handed over ${LANDING} \\(design\\) to "lead"`).test(r2.out)) && gateOf(new RegExp(`handed over ${REPORT} \\(doc\\) to "lead"`).test(r2.out)) && !/NOT handed over/.test(r2.out), r2);
  await waitFor(`(${CARDS}).length >= 3`, 10000);
  const c2 = await cardsNow();
  const ho = c2.filter((c) => /Handed over by helper/.test(c.meta || ''));
  check('lead\'s chat gets TWO "Handed over by helper" cards — the design (named Landing) and report.md', ho.length === 2 && gateOf(ho.some((c) => c.key === ':' + LANDING && c.kind === 'design' && c.name === 'Landing')) && verdictOf(ho.some((c) => c.key === ':' + REPORT && c.name === 'report.md')), c2);
  check('…and the message itself: the strip says a group message from helper waits for lead\'s next turn', verdictOf(await waitFor(`/helper/.test((${VIEW})?._chatInput?._stashStrip?.el?.textContent || '') && !(${VIEW})._chatInput._stashStrip.el.hidden`, 10000)), await evalJs(`(${VIEW})?._chatInput?._stashStrip?.el?.textContent || null`));
  check('lead\'s chip counts all three ("Artifacts · 3")', verdictOf(await waitFor(`/Artifacts · 3/.test(${CHIP})`, 8000)), await evalJs(CHIP));
  const la = await api('GET', `/api/artifacts?sessionId=${encodeURIComponent(leadWid)}`);
  const lrow = (p) => (la.body?.items || []).find((b) => b.path === p);
  check('lead\'s Artifacts list both handed rows, via the hand-over from helper', verdictOf(['design', 'doc'].every((k, i) => { const r = lrow([LANDING, REPORT][i]); return r && r.kind === k && r.via && r.via.kind === 'handover' && r.via.from?.name === 'helper'; })), la.body);
  const dw = await waitFor(`(${designWins(LANDING)}).length === 1`, 10000);
  const dws = await evalJs(designWins(LANDING));
  check('the Design window OPENS on the page for the design, titled by its name', gateOf(dw) && verdictOf(/Landing/.test(dws[0]?.title || '')), dws);
  await evalJs(`app.openDesign({}); true`);
  const homeRow = (name) => `[...document.querySelectorAll('.design-home *')].map((e) => e.closest('[class*="design-home-row"], li, .design-home-item') || e).find((e) => e.textContent.includes(${JSON.stringify(name)}) && /via helper/.test(e.textContent))`;
  check('the Design home lists Landing "via helper"', verdictOf(await waitFor(`!!(${homeRow('Landing')})`, 10000)), await evalJs(`(document.querySelector('.design-home')?.textContent || '').slice(0, 600)`));
  const ha = await api('GET', `/api/artifacts?sessionId=${encodeURIComponent(wid.helper)}`);
  const hrow = (p) => (ha.body?.items || []).find((b) => b.path === p);
  check('helper\'s own rows carry handedTo lead', verdictOf([LANDING, REPORT].every((p) => JSON.stringify(hrow(p)?.handedTo || '').includes('lead'))), ha.body);

  console.log('③ refusals through the real CLI: not its file / an outsider / 21 paths ⇒ refused by name, nothing sent');
  const before3 = (await cardsNow()).length;
  check('helper\'s refusal turn played', verdictOf(await turn('helper', 'b3')));
  const [nm, os, tm] = runs('b3');
  check('a path helper does not own ⇒ refused (not-yours): "NOT handed over", the path named, nothing sent', gateOf(nm) && nm.rc !== 0 && gateOf(/not-yours/.test(nm.out)) && gateOf(nm.out.includes(OTHER)) && gateOf(/nothing was sent/.test(nm.out)) && verdictOf(/NOT handed over/.test(nm.out)), nm);
  check('the outsider (no shared group) ⇒ refused by name', gateOf(os) && os.rc !== 0 && gateOf(/unreachable|not-found/.test(os.out)) && verdictOf(/outsider/.test(os.out)), os);
  check('21 paths ⇒ refused (too-many): "NOT handed over", nothing sent', gateOf(tm) && tm.rc !== 0 && gateOf(/too-many/.test(tm.out)) && gateOf(/\b21\b/.test(tm.out)) && gateOf(/nothing was sent/.test(tm.out)) && verdictOf(/NOT handed over/.test(tm.out)), tm);
  await sleep(800);
  check('lead\'s chat unchanged by the refusals (no new card)', (await cardsNow()).length === before3, await cardsNow());

  console.log('④ vibespace-design open <dir> --for lead = the same design hand-over');
  // lane agent-window-no-pop: the person goes back to lead's conversation (② ended in the Design home, which took the focus) —
  // an agent's Design opens beside a chat only where the person looks at it, else the chat gets a card
  check('the person is back in lead\'s conversation (its window active)', verdictOf(await evalJs(`(() => { const w = (${VIEW})?.winInfo; if (!w) return false; app.wm.focusWindow(w.id); return app.wm.activeWindowId === w.id; })()`)));
  check('helper\'s open --for turn played', verdictOf(await turn('helper', 'b4')));
  const r4 = runs('b4')[0] || {};
  check('the CLI says the poster was handed over to "lead"', r4.rc === 0 && verdictOf(new RegExp(`handed ${POSTER} over to "lead"`).test(r4.out)), r4);
  await waitFor(`(${CARDS}).some((e) => e.dataset.key === ${JSON.stringify(':' + POSTER)})`, 10000);
  const c4 = (await cardsNow()).find((c) => c.key === ':' + POSTER);
  check('lead\'s chat gets the Poster design card, "Handed over by helper"', gateOf(c4) && c4.kind === 'design' && c4.name === 'Poster' && verdictOf(/Handed over by helper/.test(c4.meta || '')), await cardsNow());
  check('the Design window opens on the poster, titled Poster', verdictOf(await waitFor(`(${designWins(POSTER)}).some((w) => /Poster/.test(w.title))`, 10000)), await evalJs(designWins(POSTER)));
  await evalJs(`app.openDesign({}); true`);
  check('the Design home lists Poster "via helper"', verdictOf(await waitFor(`!!(${homeRow('Poster')})`, 10000)), await evalJs(`(document.querySelector('.design-home')?.textContent || '').slice(0, 600)`));

  console.log('⑤ zh at 390 px: the cards say 移交自 / 子代理; the chip and the cards inside the viewport, no word clipped');
  await evalJs(`localStorage.setItem('vibespace.lang', 'zh'); true`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await reloadLanded();   // r9561: the landing by its own request, every read across it bounded short
  await waitFor(`(${CARDS}).length >= 4`, 20000); await sleep(600);
  const z = await cardsNow();
  check('zh: the hand-over cards say "移交自 helper", the subagent card "子代理 Draft the notes"', z.filter((c) => /移交自 helper/.test(c.meta || '')).length === 3 && gateOf(zhLike('By subagent {name}', { as: { name: 'Draft the notes' } }).test(z.find((c) => c.key === ':' + NOTES)?.meta || '')) && !z.some((c) => /Handed over|By subagent/.test(c.meta || '')), z);
  const census = await evalJs(`(() => {
    const vw = innerWidth, bad = [];
    const inV = (r) => r.width > 0 && r.left >= -0.5 && r.right <= vw + 0.5;
    for (const e of ${CARDS}) {
      e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      if (!inV(r)) bad.push(['card', e.dataset.key, Math.round(r.left), Math.round(r.right)]);
      for (const sel of ['.chat-artifact-kind', '.chat-artifact-name', '.chat-artifact-meta']) {
        const c = e.querySelector(sel); if (!c) { bad.push(['missing', sel, e.dataset.key]); continue; }
        const q = c.getBoundingClientRect();
        if (!(q.width > 0 && q.left >= r.left - 0.5 && q.right <= r.right + 0.5)) bad.push(['outside', sel, e.dataset.key, Math.round(q.left), Math.round(q.right), Math.round(r.right)]);
        if (sel === '.chat-artifact-meta' && c.scrollWidth > c.clientWidth + 1) bad.push(['clipped', sel, e.dataset.key, c.scrollWidth, c.clientWidth, c.textContent]);
      }
    }
    // the phone's status bar is the arrangement's TWO rows (lane mask-value-shape, the strip's step two — was ONE row with a ⋯
    // fold): the Artifacts chip must be IN row 2, its words whole — the row's widths reported
    const chip = document.querySelector('.chat-status-artifacts');
    const rest = chip ? Math.round(chip.getBoundingClientRect().left) : null;
    if (chip) chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const cr = chip && chip.getBoundingClientRect(), ct = chip && chip.querySelector('.chat-status-artifacts-text');
    if (!chip || !inV(cr) || (ct && ct.scrollWidth > ct.clientWidth + 1)) bad.push(['chip', chip ? [Math.round(cr.left), Math.round(cr.right)] : null]);
    const bar = chip && chip.parentElement;
    const row = bar ? [...bar.children].filter((e) => !e.classList.contains('chat-status-folded')).map((e) => [e.getAttribute('data-chip'), e.offsetWidth]) : null;
    return { vw, bad, chip: chip && chip.textContent.trim(), rest, n: ${CARDS}.length, folded: !!(chip && chip.classList.contains('chat-status-folded')), row, barW: bar ? bar.clientWidth : null };
  })()`);
  check('rect census at 390 px: every card and its kind / name / meta inside the viewport, no meta clipped; the chip IN the phone bar\'s ONE row (never folded behind ⋯), readable and counting 4', census.n >= 4 && census.bad.length === 0 && verdictOf(/4/.test(census.chip || '')), census);
  const face = await drawnFace(cdp, '.chat-status-artifacts');
  check(`the leg's face, read back from Chrome: ${face} (${FONT === 'dejavu' ? "the hosted runner's DejaVu Sans" : "this box's own"})`, FONT === 'dejavu' ? face === 'DejaVu Sans' : !!face, face);
  { // CONTROL, RE-MADE AGAIN (lane mask-value-shape, the chat status strip's step two — its premise moved): the strip has no
    // ⋯ fold any more (the owner's arrangement of 2026-11-14: the same two rows at every width, nothing behind «show more»), and
    // the goal is a row of «⚙ 对话设置», not a strip chip — no planted width can fold the Artifacts chip. The control is the
    // census's own: the chip planted HIDDEN leaves the row (red), taken off it is back (both faces). The flag is INTERPOLATED into
    // the page's expression (the hosted run's ReferenceError: «on» written as a bare name lived only in Node).
    const shown = (on) => evalJs(`(() => { const on = ${on ? 'true' : 'false'}; const st = document.getElementById('ah-hide-ctl'); if (on && !st) { const s2 = document.createElement('style'); s2.id = 'ah-hide-ctl'; s2.textContent = '.chat-status-bar .chat-status-artifacts { display: none !important; }'; document.head.appendChild(s2); } if (!on && st) st.remove(); const c = document.querySelector('.chat-status-artifacts'); const r = c && c.getBoundingClientRect(); return !!(r && r.width > 0 && r.height > 0); })()`);
    const hiddenShown = await shown(true); await sleep(100); const backShown = await shown(false);
    const noFold = await evalJs(`(() => !document.querySelector('.chat-status-bar .chat-status-more') && !document.querySelector('.chat-status-bar .chat-status-folded'))()`);
    check(`CONTROL (${FONT}): the strip has no fold (no ⋯, no folded chip); the Artifacts chip planted hidden leaves the row (${!hiddenShown}) and is back when taken off (${backShown})`, noFold === true && hiddenShown === false && backShown === true, { noFold, hiddenShown, backShown });
  }
  await evalJs(`localStorage.removeItem('vibespace.lang'); true`);
  // r9561 RED (record 3336's form, scaled to a 5 s window): the same reload with its FIRST read LOST on purpose — THE CURE's FORM (each read
  // bounded 0.5 s and asked again; the landing the Document's own request, then a read) sees it; THE RELEASE's FORM (each read bounded 7.5 s
  // — longer than its window, as 30 s was against 15–20 s — the landing a read alone) reads NO landing
  const reloadFor = async (form) => {
    const t0 = Date.now(), mark = docs.length;
    await cdp('Page.reload', {});
    lostReads.n = 1;
    let landed = null, doc = null;
    while (Date.now() - t0 < 5000 && landed == null) {
      if (form === 'cure' && doc == null) doc = docAt(mark, '/', t0);
      const x = await evb('(() => ({ ready: document.readyState, app: !!window.app }))()', form === 'cure' ? 500 : 7500);
      if (x && !x.__err && x.ready === 'complete' && x.app && (form !== 'cure' || doc != null)) landed = Date.now() - t0;
      await sleep(20);
    }
    const lostSpent = lostReads.n === 0; lostReads.n = 0;
    return { form, landed, doc, lostSpent, ms: Date.now() - t0 };
  };
  const rfCure = await reloadFor('cure'); await reattach();
  const rfRel = await reloadFor('release'); await reattach();
  check(`(r9561) the cure's wait over a page that reloads, its first read LOST: the document asked ${rfCure.doc} ms after the reload, the page read there ${rfCure.landed} ms after it — the lost read asked again`, rfCure.lostSpent === true && rfCure.doc != null && rfCure.landed != null, rfCure);
  check(`RED «the release's wait» (a read bounded longer than its window, the landing a read alone): its first read lost, it reads NO landing (${rfRel.landed}) in its window — the hosted run's shape, reproduced`, rfRel.lostSpent === true && rfRel.landed == null, rfRel);
  check('no page error', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++; console.error('✗ threw:', e && e.stack || e);
}
console.log(`\n${passed} passed, ${failed} failed`);
cleanup();
process.exit(failed ? 1 : 0);
