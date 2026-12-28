#!/usr/bin/env node
// C3 OF STAGE C ON A REAL PAGE (主开发 r8894 GO; memo 2's «one heavy leg»; lane bl-chat-a): A HUB OVER ITS BUDGET LETS GO OF THE
// HISTORY OF A WINDOW OFF SCREEN — end to end. A scratch hub (hub-boot.mjs) with a stand-in `claude` (init for the resumed id, then
// idle — no vendor, VS_NO_REAL_CLI) and headless Chrome over raw CDP; the hub starts with ITS BUDGET set from the very records this
// suite writes (VIBESPACE_HISTORY_BUDGET = A + C + a quarter of B and D, characters fed, by lane lg-rewind's own recordWeight) and the floor's
// seam at 2 s (VIBESPACE_HISTORY_FLOOR_MS — the policy's ten minutes are a suite's wait otherwise). Three conversations, each opened
// through the page's own resume road, then attached by the page's own reconnect road (shown, so loaded whole):
//   A — small, stays SHOWN (held: on a page);
//   B — long, a draft typed in its box, then MINIMIZED: off every page past the floor, the pass the census tick starts lets it go —
//       the page hears «history-let-go», re-attaches hidden (answered from its ring, «not_shown»); RESTORED, it says
//       «Loading its saved history…», then loads WHOLE (its last record drawn) with the draft still in its box (主开发 r8894 (4): the
//       typed words live in the box and the drafts store, never in what the act rebuilds);
//   C — small, opened while the page's attach frames LEAVE OUT the caps word «history-let-go» (an older page), then MINIMIZED: past the
//       floor too, it is NEVER let go (the red control of the caps rule: the same hub, the same tick, the same off-screen time).
//   D — long like B, minimized with it, its page's handler of «history-let-go» a no-op (C3's follow, r8975 (8)): let go too (the budget
//       asks for both), it keeps cards of a DEAD epoch while B stands on the frame's — the frame is what moves a page (the red).
// THE FOLLOW's legs (r8975 (8)): a turn sent to B while no page shows it (the stand-in answers and writes its transcript as the CLI
// does), then B shown: every message id distinct, its turns a contiguous run to the newest, the turn's reply there ONCE.
// The hub's journal names B by its id only, never by its title. Pictures (VS_UI_SHOTS_DIR): B's line at its showing, B loaded with
// its draft. EVERY WAIT IS ON THE FACT IT JUDGES (主开发 r4340 law 1): its bound is generous and its expiry is a named harness line.
// Run: node scripts/test-history-release-chrome.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-history-release-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check(${n}): the condition must be a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const waitFor = async (what, fn, ms = 30000, step = 200) => { const v = await until(fn, ms, step); if (v == null) { failed++; console.error(`  ✗ HARNESS: the wait for ${what} expired after ${Math.round(ms / 1000)} s`); } return v; };   // r4340 law 1
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const root = mintRoot('history-release'), wt = path.join(root, 't');
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
const chromeRoot = scratch('history-release-chrome');
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const NOW = Date.now(), DAY = 86400e3;
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const HWr = require(path.join(repo, 'src/history-weight.js'));   // lane lg-rewind's weight: the budget is set from the records it counts
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const SIDS = { a: fixtureSid('c3a001'), b: fixtureSid('c3b002'), c: fixtureSid('c3c003'), d: fixtureSid('c3d004') };
const TITLES = { a: 'Alpha notes', b: 'Bravo quarterly plan', c: 'Charlie older page', d: 'Delta page that ignores the frame' };
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'history-release') : null;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });

// THE STAND-IN CLAUDE: init with the id it resumes, then idles (exec keeps its pid). A line that sets something (a hub writes one to every open chat 60 s after its start) gets its receipt and no message, as in test-history-at-chrome: it takes no reply's number
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
case " $* " in *" --output-format "*) sleep 1; printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$sid" "$PWD";; esac
n=0
while IFS= read -r line; do
  case "$line" in *'"type":"control_request"'*)
    printf '{"type":"control_response","response":{"subtype":"success","request_id":"%s","response":{}}}\\n' "$(printf '%s' "$line" | sed 's/.*"request_id":"\\([^"]*\\)".*/\\1/')"
    continue;;
  esac
  n=$((n+1)); ts=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
  rec="{\\"type\\":\\"assistant\\",\\"uuid\\":\\"a-reply-$n-$sid\\",\\"timestamp\\":\\"$ts\\",\\"sessionId\\":\\"$sid\\",\\"cwd\\":\\"$PWD\\",\\"session_id\\":\\"$sid\\",\\"message\\":{\\"id\\":\\"msg_reply_$n\\",\\"role\\":\\"assistant\\",\\"model\\":\\"claude-fable-5\\",\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"REPLY-after-let-go $n\\"}]}}"
  printf '%s\\n' "$rec" >> ${JSON.stringify(path.join(fakeHome, '.claude', 'projects'))}"/$(printf '%s' "$PWD" | sed 's#[/._]#-#g')/$sid.jsonl"
  printf '%s\\n' "$rec"
  printf '{"type":"result","subtype":"success","session_id":"%s","duration_ms":10,"total_cost_usd":0,"is_error":false}\\n' "$sid"
done
exec sleep 900
`, { mode: 0o755 });

// THE HISTORIES: A and C a few short turns; B long (its records' text is what the budget weighs); B's last turn is the one its
// whole view must draw again after the let-go
const CWD = path.join(fakeHome, 'work', 'planning'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const rec = (sid, i, role, text) => (role === 'user'
  ? { type: 'user', uuid: `u-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: `a-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }] } });
const PARA = 'The outline keeps its sections in the order the team reads them, each with its owner, its open questions and the date it is due. ';
const B_LAST = 'Answer 300: the closing section of the plan, the one the view draws last.';
const RECS = {
  a: [1, 2, 3, 4].map((i) => rec(SIDS.a, i, i % 2 ? 'user' : 'assistant', i % 2 ? `Question ${i} about the notes` : `Answer ${i}: the next note.`)),
  c: [1, 2, 3, 4].map((i) => rec(SIDS.c, i, i % 2 ? 'user' : 'assistant', i % 2 ? `Question ${i} for the older page` : `Answer ${i}: kept.`)),
  b: Array.from({ length: 300 }, (_, k) => { const i = k + 1; return rec(SIDS.b, i, i % 2 ? 'user' : 'assistant', i === 300 ? B_LAST : `${i % 2 ? 'Question' : 'Answer'} ${i}: ${PARA.repeat(18)}`); }),
  d: Array.from({ length: 300 }, (_, k) => { const i = k + 1; return rec(SIDS.d, i, i % 2 ? 'user' : 'assistant', `${i % 2 ? 'Question' : 'Answer'} ${i} of Delta: ${PARA.repeat(18)}`); }),
};
for (const k of Object.keys(RECS)) fs.writeFileSync(path.join(projDir, SIDS[k] + '.jsonl'), RECS[k].map((r) => JSON.stringify(r)).join('\n') + '\n');
const W = Object.fromEntries(Object.entries(RECS).map(([k, rs]) => [k, rs.reduce((n, r) => n + HWr.recordWeight(r), 0)]));
const BUDGET = Math.ceil(W.a + W.c + (W.b + W.d) / 4);
console.log(`  the histories weigh A ${W.a}, B ${W.b}, C ${W.c}, D ${W.d} characters; the hub's budget ${BUDGET} (A + C + a quarter of B and D), its floor 2 s`);

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || ''), VIBESPACE_HISTORY_BUDGET: String(BUDGET), VIBESPACE_HISTORY_FLOOR_MS: '2000' } });
let client = null;
process.on('exit', () => { try { client && client.kill('SIGKILL'); } catch { } try { fs.rmSync(chromeRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });

// THE PAGE's WITNESSES (a script the page runs before its own): every attach frame the socket sends (its caps as SENT — while
// window.__stripLetGo is on, the caps word «history-let-go» is LEFT OUT: the older page of C), every «history-let-go» it hears,
// the creates and their answers (the resume road's)
const SPY = `(() => { window.__letGo = []; window.__attachOut = []; window.__stripLetGo = false; window.__creates = []; window.__answers = [];
  const s0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    try { if (typeof d === 'string' && d.startsWith('{"type":"attach"')) { const o = JSON.parse(d); if (window.__stripLetGo && Array.isArray(o.caps)) { o.caps = o.caps.filter((x) => x !== 'history-let-go'); d = JSON.stringify(o); } window.__attachOut.push({ sid: o.sessionId, shown: o.shown !== false, caps: o.caps || null, at: Date.now() }); } } catch { }
    return s0.call(this, d);
  };
  const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || !app.ws.onGlobal || app.ws.__c3) return; app.ws.__c3 = true; clearInterval(iv);
    const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && o.type === 'create') window.__creates.push({ resumeId: o.resumeId || null, reqId: o.reqId || null }); } catch { } return s(m); };
    app.ws.onGlobal((m) => { if (m && m.type === 'history-let-go') window.__letGo.push({ sid: m.sessionId, epoch: m.epoch == null ? null : m.epoch, at: Date.now() }); if (m && (m.type === 'created' || m.type === 'error') && m.reqId) window.__answers.push({ type: m.type, reqId: m.reqId, sessionId: m.sessionId || null }); }); }, 20);
})()`;

let cdp = null; const pend = new Map(); let seq = 0;
const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
async function newPage() {
  const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
  const sess = a.result.sessionId; const S = (m, p) => send(m, p, sess);
  await S('Page.enable'); await S('Runtime.enable');
  await S('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'en'); } catch {}` });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
  await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 300) }; return r.result && r.result.result ? r.result.result.value : undefined; };
  const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.ws.__c3 && app.ws.connected) && !document.getElementById('loading-screen')"), 60000, 300);
  return { S, ev, ready };
}
// a living conversation, opened through the page's own resume road (its window shown: its history loaded whole)
async function living(P, sid, title) {
  await P.ev(`(window.__creates.length = 0, app.resumeSession(${JSON.stringify(sid)}, ${JSON.stringify(CWD)}, ${JSON.stringify(title)}, { mode: 'chat', backend: 'claude', backendSessionId: ${JSON.stringify(sid)} }), true)`);
  const made = await until(() => P.ev(`(() => { const c = window.__creates.find((x) => x.resumeId === ${JSON.stringify(sid)}); const a = c && window.__answers.find((x) => x.reqId === c.reqId); return a || null; })()`), 30000);
  const S0 = made && made.sessionId;
  const live = S0 && await until(() => P.ev(`(() => { const v = [...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(S0)}); return v && !v._readOnly && v._chatInput ? true : null; })()`), 30000);
  return live ? S0 : null;
}
const VIEW = (S0) => `[...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(S0)})`;
const WIN = (S0) => `([...app.sessions].find(([, v]) => v && v.sessionId === ${JSON.stringify(S0)}) || [])[0]`;
const sysinfo = async () => { try { return await (await fetch(`http://127.0.0.1:${PORT}/api/sysinfo`)).json(); } catch { return null; } };
const shotOf = async (P, file, S0) => {
  if (!SHOTS) return null;
  const r = await P.ev(`(() => { const w = app.wm.windows.get(${WIN(S0)}); if (!w || !w.element) return null; const b = w.element.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`);
  if (!r || !(r.w > 0)) { console.log(`    (no picture ${file}: the window is not drawn)`); return null; }
  const pic = await P.S('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  if (!pic.result || !pic.result.data) return null;
  fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64')); console.log(`    (PNG ${path.join(SHOTS, file)})`);
  return file;
};

try {
  const up = await hub.ready({ ms: 120000 });
  check('the scratch hub answers', !!up, String(hub.log() || '').slice(-600));
  if (!up) throw new Error('no hub');
  // B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  const chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${chromeRoot}`, 'about:blank'], { suite: 'test-history-release-chrome', wait: 'browser', polls: 120, everyMs: 250, env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
  client = chrome.child;
  check('the browser door answered with the browser socket', !!chrome.target && typeof chrome.target.webSocketDebuggerUrl === 'string', chrome.target);
  if (!chrome.target || !chrome.target.webSocketDebuggerUrl) throw new Error('no browser');
  cdp = new WebSocket(chrome.target.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const P = await newPage();
  check('the page is up', !!P.ready);

  // THE THREE CONVERSATIONS. A resumed window reads its history over HTTP and the creating page never re-attaches (session-lifecycle:
  // «the creator never gets an 'attached' payload»): the hub holds it NOT loaded until an attach. Each window then attaches by the
  // page's own road (the reconnect's: chat-view _reattach) — shown, so the hub loads it whole; C's attach leaves the caps word out
  const Sa = await living(P, SIDS.a, TITLES.a), Sb = await living(P, SIDS.b, TITLES.b), Sc = await living(P, SIDS.c, TITLES.c), Sd = await living(P, SIDS.d, TITLES.d);
  const attach = async (S0, strip) => {
    const t0 = await P.ev('Date.now()');
    await P.ev(`(window.__stripLetGo = ${strip ? 'true' : 'false'}, ${VIEW(S0)}._reattach(), true)`);
    const sent = await waitFor('the attach of ' + S0, () => P.ev(`window.__attachOut.find((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}) || null`), 15000, 50);
    await P.ev('(window.__stripLetGo = false, true)');
    return sent;
  };
  const aA = Sa && await attach(Sa, false), aB = Sb && await attach(Sb, false), aC = Sc && await attach(Sc, true), aD = Sd && await attach(Sd, false);
  // THE RED of the frame (r8975 (8)): D's page IGNORES «history-let-go» (its view's handler a no-op) — it keeps cards of a dead epoch
  if (Sd) await P.ev(`(${VIEW(Sd)}._onHistoryLetGo = function () { }, true)`);
  const cOld = !!aC && Array.isArray(aC.caps) && aC.caps.includes('history-on-show') && !aC.caps.includes('history-let-go');
  const bCaps = aB ? [aB.caps] : null;
  const loaded0 = await waitFor('the three histories to be loaded', async () => { const s = await sysinfo(); return s && s.historiesOff && s.historiesOff.loaded === 4 ? s.historiesOff : null; }, 60000, 500);
  check(`four living conversations, each loaded at its showing (${loaded0 && loaded0.loaded} loaded, ${loaded0 && loaded0.loadedChars} characters fed; resident ${loaded0 && loaded0.residentChars}); B's page said «history-let-go», C's attach left it out; the budget in force is the suite's (${loaded0 && loaded0.budget})`,
    !!Sa && !!Sb && !!Sc && !!Sd && !!aD && !!loaded0 && loaded0.residentChars >= loaded0.loadedChars && loaded0.loadedChars > BUDGET && loaded0.budget === BUDGET && Array.isArray(bCaps) && bCaps.some((c) => Array.isArray(c) && c.includes('history-let-go')) && !!cOld, { Sa, Sb, Sc, loaded0, aA, aB, aC });

  // THE DRAFT in B's box, then B and C off every page (minimized); A stays shown
  const DRAFT = 'a draft typed before the window was let go';
  await P.ev(`(() => { const v = ${VIEW(Sb)}; const ta = v._chatInput._element.querySelector('textarea'); ta.focus(); return 1; })()`);
  await P.S('Input.insertText', { text: DRAFT });   // a real keystroke road (CDP's own text input), not a value set
  const typed = await waitFor('the draft in B\'s box', () => P.ev(`(() => { const v = ${VIEW(Sb)}; return v._chatInput._element.querySelector('textarea').value === ${JSON.stringify(DRAFT)} || null; })()`), 10000, 100);
  await P.ev(`(() => { app.wm.minimize(${WIN(Sb)}); app.wm.minimize(${WIN(Sc)}); app.wm.minimize(${WIN(Sd)}); return 1; })()`);
  const hid = await waitFor('B, C and D to be off screen', () => P.ev(`(() => { const b = ${VIEW(Sb)}, c = ${VIEW(Sc)}, d = ${VIEW(Sd)}; return b && c && d && b._suspended === true && c._suspended === true && d._suspended === true ? true : null; })()`), 15000, 100);
  const tHide = Date.now();

  // THE PASS (the memory census's minute tick starts it): B is let go — the page hears it; the hub holds A and C
  const heard = await waitFor('the hub to let go of B (its census tick runs once a minute)', () => P.ev(`window.__letGo.find((x) => x.sid === ${JSON.stringify(Sb)}) || null`), 150000, 500);
  const heardD = await waitFor('the hub to let go of D', () => P.ev(`window.__letGo.find((x) => x.sid === ${JSON.stringify(Sd)}) || null`), 90000, 500);
  const after = await sysinfo(), off = after && after.historiesOff;
  const cHeard = await P.ev(`window.__letGo.filter((x) => x.sid === ${JSON.stringify(Sc)}).length`);
  check(`C3: B — off every page past the floor on a hub over its budget — is LET GO by the pass ${heard ? ((heard.at - tHide) / 1000).toFixed(1) + ' s after its hiding' : 'NEVER'}: the page heard «history-let-go» (and D's after it: the budget asked for both); the hub holds ${off && off.loaded} histories loaded whole (A shown, C), resident ${off && off.residentChars} of the budget ${off && off.budget}`,
    !!typed && !!hid && !!heard && !!heardD && heard.at - tHide >= 2000 && !!off && off.loaded === 2 && off.residentChars <= BUDGET, { heard, heardD, off, tHide });
  check('C3 RED CONTROL (the caps rule): C, off screen as long on the same hub, opened by a page that left out «history-let-go», is NEVER let go', cHeard === 0 && !!off && off.loaded === 2, { cHeard });
  const jl = String(hub.log() || '').split('\n').filter((l) => l.includes('[history-release]'));
  check(`C3 (r8894 (4)): the hub's journal names B by its id only, never by its title — «${(jl[0] || '').slice(0, 160)}»`, jl.length >= 1 && jl.some((l) => l.includes(Sb || '\u0000')) && !jl.some((l) => l.includes(TITLES.b) || l.includes(TITLES.c)), jl);

  // THE PAGE's ROAD: hidden, B re-attached and was answered from its ring («not_shown»: nothing read)
  const ringed = await waitFor('B\'s hidden re-attach to be answered not_shown', () => P.ev(`(() => { const v = ${VIEW(Sb)}; return v && v._historyNotShown === true ? true : null; })()`), 30000, 100);
  const reSent = await P.ev(`window.__attachOut.filter((x) => x.sid === ${JSON.stringify(Sb)} && x.at >= ${heard ? heard.at : 0}).map((x) => x.shown)`);
  check('C3: after the frame B re-attached HIDDEN (shown:false) and was answered from its ring («not_shown»)', !!ringed && Array.isArray(reSent) && reSent.length >= 1 && reSent[0] === false, { ringed, reSent });
  const epochs = await P.ev(`({ b: ${VIEW(Sb)}._normEpoch, d: ${VIEW(Sd)}._normEpoch })`);
  check(`C3 follow RED CONTROL (r8975 (8)): the frame is what moves a page — B (it re-attached) stands on the frame's epoch (${epochs && epochs.b} = ${heard && heard.epoch}); D, whose page ignores the frame, keeps cards of a DEAD epoch (${epochs && epochs.d} ≠ ${heardD && heardD.epoch})`,
    !!epochs && !!heard && !!heardD && heard.epoch != null && epochs.b === heard.epoch && epochs.d !== heardD.epoch, { epochs, heard, heardD });
  // r8975 (8): A TURN ON A LET-GO CONVERSATION WITH NO PAGE SHOWING IT, THEN SHOWN — its records there ONCE (the transcript and the ring meet
  // at the whole load). The turn goes by the socket (the box keeps its draft); the stand-in answers and writes its transcript as the CLI does
  const TURN = 'TURN-ON-LET-GO a question while no page shows the window';
  await P.ev(`(app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(Sb)}, text: ${JSON.stringify(TURN)}, msgId: 'c3-turn-1' }), true)`);
  const bFile = path.join(projDir, SIDS.b + '.jsonl');
  const replied = await waitFor('the stand-in\'s reply in B\'s transcript', () => (fs.readFileSync(bFile, 'utf8').includes('REPLY-after-let-go 1') ? true : null), 30000, 200);

  // RESTORED: its line, then its whole view at the newest message, the draft still in its box
  await P.ev(`(() => { const ws = window.app.ws.ws, h = ws.onmessage; let once = 0; ws.onmessage = function (e) { if (!once && typeof e.data === 'string' && e.data.startsWith('{"type":"attached"') && e.data.includes(${JSON.stringify(JSON.stringify(Sb))})) { once = 1; setTimeout(() => h.call(ws, e), 1500); return; } return h.call(ws, e); }; return true; })()`);   // THE PICTURE's PLANT: the hub's answer held 1500 ms in the page, so the line stands for the camera
  await P.ev(`(() => { app.wm.restore(${WIN(Sb)}); return 1; })()`);
  const line = await until(() => P.ev(`(() => { const v = ${VIEW(Sb)}; const el = v && v._historyNotLoadedEl; return el && el.isConnected ? el.textContent.trim() : null; })()`), 5000, 10);
  await shotOf(P, 'let-go-shown-line.en.png', Sb);
  const whole = await waitFor('B to load whole', () => P.ev(`(() => { const v = ${VIEW(Sb)}; return v && !v._historyNotShown && v._container && v._container.textContent.includes(${JSON.stringify(B_LAST)}) ? true : null; })()`), 60000, 200);
  await sleep(600);
  await shotOf(P, 'let-go-loaded.en.png', Sb);
  const box = await P.ev(`(() => { const v = ${VIEW(Sb)}; return v._chatInput._element.querySelector('textarea').value; })()`);
  const back = await sysinfo();
  check(`C3: B SHOWN again says «${line}», then loads WHOLE (its last turn drawn again; the hub holds ${back && back.historiesOff && back.historiesOff.loaded} histories loaded whole)`, line === 'Loading its saved history…' && !!whole && !!back && back.historiesOff.loaded === 3, { line, whole, back: back && back.historiesOff });
  check(`C3 (r8894 (4)): the draft typed before the let-go is STILL in B's box («${box}») — the act rebuilds the history, never the box`, box === DRAFT, { box });
  const seen = await P.ev(`(() => { const v = ${VIEW(Sb)}; const nums = [], ids = []; let reply = 0, turn = 0;
    for (const m of v._messages || []) { ids.push(m.id); const s = JSON.stringify(m); const k = /(?:Question|Answer) (\\d+): /.exec(s); if (k) nums.push(Number(k[1])); if (s.includes('REPLY-after-let-go 1')) reply++; if (s.includes(${JSON.stringify(TURN)})) turn++; }
    return { nums, ids: ids.length, distinctIds: new Set(ids).size, reply, turn }; })()`);
  const nums = (seen && seen.nums) || [], uniq = [...new Set(nums)].sort((x, y) => x - y);
  const contiguous = uniq.length > 0 && uniq.length === nums.length && uniq.every((n, i) => i === 0 || n === uniq[i - 1] + 1) && uniq[uniq.length - 1] === 300;
  check(`C3 follow (r8975 (8)): at the whole load after the let-go, every message id in B's view is DISTINCT (${seen && seen.distinctIds} of ${seen && seen.ids}); B's own turns drawn are a CONTIGUOUS run up to the newest (${uniq[0]}…${uniq[uniq.length - 1]}, none twice, none missing); the turn taken while no page showed it is there ONCE (the reply ${seen && seen.reply}, the question ${seen && seen.turn})`,
    !!replied && !!seen && seen.ids > 0 && seen.distinctIds === seen.ids && contiguous && seen.reply === 1 && seen.turn <= 1, { replied, seen: seen && { ...seen, nums: undefined }, first: uniq[0], last: uniq[uniq.length - 1], n: nums.length });
  const errs = String(hub.log() || '').split('\n').filter((l) => /\[history-release\].*failed|TypeError|ReferenceError/.test(l));
  check('the hub said no failure of the release', errs.length === 0, errs.slice(0, 3));
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + String(e && e.stack || e).slice(0, 800));
}
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
if (failed) console.error(String(hub.log() || '').slice(-1500));
console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
