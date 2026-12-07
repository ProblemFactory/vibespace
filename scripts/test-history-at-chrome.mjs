#!/usr/bin/env node
// E7 STEP ONE «history-at» ON A REAL PAGE (memo 3 §E7 «one position on the wire»; 主开发 r9141 / r9254; lane bl-chat-a). A scratch hub
// (hub-boot.mjs) with a stand-in `claude` (init for the resumed id, then idle — no vendor, VS_NO_REAL_CLI) and headless Chrome over raw
// CDP; conversations opened by the page's own resume road and attached by its own reconnect road (shown: loaded whole):
//   E — long (2600 records, real uuids): the attach answer says `historyAt: true`; REAL WHEEL GESTURES page it up to its first message —
//       NO index ask on the wire (no /api/session-messages?offset=), the first older page names the window's anchor (`at=1&before=`),
//       every later one a line (`at=1&endLine=`), each with the stamp's `sid`; every card drawn ONCE, the drawn ids the very ids the hub's
//       own list holds (its index route, asked from this process); the window's first card never redrawn (the older pages only add
//       above); the teleport's ask carries the `sid`. A picture at the first message (VS_UI_SHOTS_DIR).
//   F — opened with history.rangeCards OFF (the ONE rollback, r9141 (4)): its attach answer says `historyAt: false` and its older page is
//       an index ask — the CONTROL that the wire's witness sees an index ask when one is made.
//   G — its window's anchor rewritten in the page to a uuid no line holds: the hub says `anchor: 'unplaced'` and THAT page goes by index
//       (r9141 (7)); the hub's own word read by name.
//   H — (主开发 r9361 / r9421) 40-record conversations wholly in their windows (the window at the hub's first card); PLANTED in the page:
//       the hub's answers that send a page back by name. H1 the line road from the resident's start; H3 a start not known is asked
//       once (info); H4 the hub's present start read over a stale one; H5 a later page sent back over-budget says the plain sentence.
//       REDS: H2 today's rule (nothing loaded, nothing said), H3r no ask, H4r the stale line, H5r the promise «try again in a moment».
//   STEP TWO (主开发 r9479, law 1 — a position names its file): H4 THE BAND (the hub's lower present start never moves the window's own
//       line: the band is in the range read; RED: the pick form's rule), H5 its range refused over-budget (the row names the jump, no
//       Retry; RED: the promise), R a jump during the info ask (nothing scheduled; RED: no check), K1 / K2 the road holding another
//       file's mark (PLANTED) refused by the hub: on by id, or the row with its press «Open again» (pressed: the window's own reload),
//       J the hub's marks (append same, adoption / replaced other) and a REAL adoption the stand-in drives. Pictures: the two rows.
//   Every scene of the road says history.rangeCards ON by name (its default is OFF in the release .436).
// EVERY WAIT IS ON THE FACT IT JUDGES (主开发 r4340 law 1): its bound is generous and its expiry is a named harness line.
// Run: node scripts/test-history-at-chrome.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9515): THE ONE SCRUB of the browser's start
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
const root = mintRoot('history-at'), wt = path.join(root, 't');
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
// the browser's own temp and runtime folders under the run (record 3246's form): its start never takes the session's (B-1279, r9515)
const RUN_TMP = path.join(root, 'tmp'), RUN_XDG = path.join(root, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const chromeRoot = scratch('history-at-chrome');
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const NOW = Date.now(), DAY = 86400e3;
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const SIDS = { e: fixtureSid('e7e001'), f: fixtureSid('e7f002'), g: fixtureSid('e7c003'), h1: fixtureSid('e7d001'), h2: fixtureSid('e7b002'), h3: fixtureSid('e7a003'), h3r: fixtureSid('e7d004'), h4: fixtureSid('e7d005'), h4r: fixtureSid('e7d006'), h5: fixtureSid('e7d007'), h5r: fixtureSid('e7d008'), r: fixtureSid('e7d009'), rr: fixtureSid('e7d00a'), k1: fixtureSid('e7d00b'), k2: fixtureSid('e7d00c'), jo: fixtureSid('e7d00d'), jr: fixtureSid('e7d00e') };
const J_NEW = fixtureSid('e7d00f');   // the id the stand-in's resume of «jo» says first — the hub's own implicit-fork adoption (claude-stream-json.js)
const ADOPT_TRIGGER = path.join(fakeHome, 'adopt.trigger');
const TITLES = { e: 'Echo long plan', f: 'Foxtrot with the road closed', g: 'Golf with an unknown anchor', h1: 'Hotel sent back, by line', h2: 'Hotel sent back, today\'s page', h3: 'Hotel sent back, its start asked', h3r: 'Hotel sent back, its start not asked', h4: 'Hotel sent back, the hub\'s start', h4r: 'Hotel sent back, a stale start', h5: 'Hotel sent back twice, said plainly', h5r: 'Hotel sent back twice, a promise', r: 'Romeo, a jump during the ask', rr: 'Romeo, the ask that crossed a jump', k1: 'Kilo, its file moved, its id kept', k2: 'Kilo, its file moved, its id gone', jo: 'Juliet adopted under a new id', jr: 'Juliet replaced' };
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'history-at') : null;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });

// THE STAND-IN CLAUDE: init with the id it resumes, then idles (exec keeps its pid)
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
out="$sid"; if [ "$sid" = "${SIDS.jo}" ]; then while [ ! -f ${JSON.stringify(ADOPT_TRIGGER)} ]; do sleep 0.2; done; out="${J_NEW}"; fi
case " $* " in *" --output-format "*) sleep 1; printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$out" "$PWD";; esac
n=0
while IFS= read -r line; do
  n=$((n+1)); ts=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
  rec="{\\"type\\":\\"assistant\\",\\"uuid\\":\\"a-reply-$n-$sid\\",\\"timestamp\\":\\"$ts\\",\\"sessionId\\":\\"$sid\\",\\"cwd\\":\\"$PWD\\",\\"session_id\\":\\"$sid\\",\\"message\\":{\\"id\\":\\"msg_reply_$n\\",\\"role\\":\\"assistant\\",\\"model\\":\\"claude-fable-5\\",\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"REPLY-after-let-go $n\\"}]}}"
  printf '%s\\n' "$rec" >> ${JSON.stringify(path.join(fakeHome, '.claude', 'projects'))}"/$(printf '%s' "$PWD" | sed 's#[/._]#-#g')/$sid.jsonl"
  printf '%s\\n' "$rec"
  printf '{"type":"result","subtype":"success","session_id":"%s","duration_ms":10,"total_cost_usd":0,"is_error":false}\\n' "$sid"
done
exec sleep 900
`, { mode: 0o755 });

// THE HISTORIES: E long (2600 records), F and G shorter (240): every record with a REAL uuid (the id column reads «"uuid":"<36>"»)
const CWD = path.join(fakeHome, 'work', 'planning'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const HEX = { e: 'e', f: 'f', g: 'c', h1: 'd', h2: 'b', h3: 'a', h3r: '1', h4: '2', h4r: '3', h5: '4', h5r: '5', r: '6', rr: '7', k1: '8', k2: '9', jo: '0', jr: '0' };   // each conversation's uuids in its own hex block
const uuidOf = (tag, i) => `e7${HEX[tag]}00000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const rec = (sid, tag, i, role, text) => (role === 'user'
  ? { type: 'user', uuid: uuidOf(tag, i), timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: uuidOf(tag, i), timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { id: `msg_${tag}_${i}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }] } });
const PARA = 'The outline keeps its sections in the order the team reads them, each with its owner, its open questions and the date it is due. ';
const many = (sid, tag, n, paras) => Array.from({ length: n }, (_, k) => { const i = k + 1; return rec(sid, tag, i, i % 2 ? 'user' : 'assistant', `${i % 2 ? 'Question' : 'Answer'} ${i} of ${tag}: ${PARA.repeat(paras)}`); });
// E past the page's 2000 lines an older page asks (its first page by the anchor's id, the next by line); F and G short
// H1–H5r: 40 records — the whole of each in its window (the window at the hub's first card)
const RECS = { e: many(SIDS.e, 'e', 2600, 2), f: many(SIDS.f, 'f', 240, 8), g: many(SIDS.g, 'g', 240, 8), ...Object.fromEntries(['h1', 'h2', 'h3', 'h3r', 'h4', 'h4r', 'h5', 'h5r', 'r', 'rr', 'k1', 'k2', 'jo', 'jr'].map((k) => [k, many(SIDS[k], k, 40, 8)])) };
// «jo»'s fork: the same records under the new id (the fork's own file — whether the CLI keeps the parent's ids is NOT VERIFIED; this one does)
fs.writeFileSync(path.join(projDir, J_NEW + '.jsonl'), RECS.jo.map((r) => JSON.stringify(r)).join('\n') + '\n');
for (const k of Object.keys(RECS)) fs.writeFileSync(path.join(projDir, SIDS[k] + '.jsonl'), RECS[k].map((r) => JSON.stringify(r)).join('\n') + '\n');

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || '') } });
let client = null;
process.on('exit', () => { try { client && client.kill('SIGKILL'); } catch { } try { fs.rmSync(chromeRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });

// THE PAGE's WITNESSES (a script the page runs before its own): every attach frame the socket sends (its caps as SENT — while
// window.__stripLetGo is on, the caps word «history-let-go» is LEFT OUT: the older page of C), every «history-let-go» it hears,
// the creates and their answers (the resume road's)
const SPY = `(() => { window.__letGo = []; window.__attachOut = []; window.__stripLetGo = false; window.__creates = []; window.__answers = []; window.__fetches = []; window.__attached = [];
  window.__byId = [];
  const f0 = window.fetch; window.fetch = function (u, o) { let s = ''; try { s = String(u && u.url || u); if (s.includes('/api/session-messages') || s.includes('/api/session-history-gap')) window.__fetches.push({ url: s, at: Date.now() }); } catch { } const p = f0.apply(this, arguments); if (/[?&]before=/.test(s)) p.then((r) => r.clone().json().then((j) => window.__byId.push({ url: s, body: j }), () => { }), () => { }); return p; };
  const s0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    try { if (typeof d === 'string' && d.startsWith('{"type":"attach"')) { const o = JSON.parse(d); if (window.__stripLetGo && Array.isArray(o.caps)) { o.caps = o.caps.filter((x) => x !== 'history-let-go'); d = JSON.stringify(o); } window.__attachOut.push({ sid: o.sessionId, shown: o.shown !== false, caps: o.caps || null, at: Date.now() }); } } catch { }
    return s0.call(this, d);
  };
  const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || !app.ws.onGlobal || app.ws.__c3) return; app.ws.__c3 = true; clearInterval(iv);
    const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && o.type === 'create') window.__creates.push({ resumeId: o.resumeId || null, reqId: o.reqId || null }); } catch { } return s(m); };
    app.ws.onGlobal((m) => { if (m && m.type === 'history-let-go') window.__letGo.push({ sid: m.sessionId, epoch: m.epoch == null ? null : m.epoch, at: Date.now() }); if (m && m.type === 'attached') window.__attached.push({ sid: m.sessionId, historyAt: m.historyAt === undefined ? null : m.historyAt, normEpoch: m.normEpoch || null, n: Array.isArray(m.messages) ? m.messages.length : null, at: Date.now() }); if (m && (m.type === 'created' || m.type === 'error') && m.reqId) window.__answers.push({ type: m.type, reqId: m.reqId, sessionId: m.sessionId || null }); }); }, 20);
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
  const chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${chromeRoot}`, 'about:blank'], { suite: 'test-history-at-chrome', wait: 'browser', polls: 120, everyMs: 250, env: driverEnv({ ...process.env }, { roots: [root], tmp: RUN_TMP, xdg: RUN_XDG, home: chromeHome, runnerNames: false }) });   // B-1279 (主开发 r9515): through the one scrub
  client = chrome.child;
  check('the browser door answered with the browser socket', !!chrome.target && typeof chrome.target.webSocketDebuggerUrl === 'string', chrome.target);
  if (!chrome.target || !chrome.target.webSocketDebuggerUrl) throw new Error('no browser');
  cdp = new WebSocket(chrome.target.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const P = await newPage();
  check('the page is up', !!P.ready);
  // a conversation opened by the resume road, then attached SHOWN by the page's own reconnect road (loaded whole); → its attach answer
  const open = async (key, { whole = false } = {}) => {
    const S0 = await living(P, SIDS[key], TITLES[key]);
    if (!S0) return { S0: null };
    const t0 = await P.ev('Date.now()');
    await P.ev(`(${VIEW(S0)}._reattach(), true)`);
    const ans = await waitFor('the attach answer of ' + key, () => P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}).pop() || null`), 30000, 50);
    // the view has TAKEN that answer (its epoch) and its window stands still (the same first card over a second) — a window drawn
    // by the resume road's own read is replaced by the attach's answer, and nothing is judged on the one it replaces
    const took = ans && await waitFor('the view of ' + key + ' to take its attach answer', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._normEpoch === ${JSON.stringify(ans.normEpoch)} && (v._lastAttachedAt || 0) >= ${t0} ? true : null; })()`), 30000, 100);
    let still = null;
    for (let k = 0; k < 40 && took && !still; k++) { const a = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); await sleep(500); const b = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); if (a && a === b) still = a; }
    // H (whole): the window holds the conversation from its first message, and the time map's probe has answered (its seek row stands)
    const drawn = still && (whole
      ? await waitFor('the window of ' + key + ' at its first message, its time map up', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._windowStart === 0 && (v._messages || []).length > 5 && v._gapMinimapActive ? 'whole' : null; })()`), 30000, 100)
      : await waitFor('the window of ' + key + ' drawn past its first message', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._windowStart > 0 && (v._messages || []).length > 5 ? v._windowStart : null; })()`), 30000, 100));
    return { S0, ans, drawn };
  };
  // REAL WHEEL GESTURES at the message list until the first message is drawn (or the page says there is nothing earlier)
  const listPoint = async (S0) => P.ev(`(() => { const v = ${VIEW(S0)}; const b = v._messageList.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; })()`);
  const pageUp = async (S0, firstText, { rounds = 80 } = {}) => {
    const pt = await listPoint(S0);
    for (let k = 0; k < rounds; k++) {
      const done = await P.ev(`(() => { const v = ${VIEW(S0)}; return v._container.textContent.includes(${JSON.stringify(firstText)}) || !v._hasEarlier(); })()`);
      if (done) return k;
      for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -1200 });
      await sleep(400);
    }
    return null;
  };
  const asksOf = (since) => P.ev(`window.__fetches.filter((x) => x.at >= ${since}).map((x) => x.url)`);

  // ── E: the road, to the first message ──
  // every scene of the road needs history.rangeCards ON — set by name (主开发 r9361: its default is OFF in the release .436)
  const on = await P.ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'history.rangeCards': true }) }).then((r) => r.ok)`);
  check(`history.rangeCards set ON by name for the road's scenes (E, G, H): ${on}`, on === true);
  const E = await open('e');
  check(`E: the attach answer says the road — historyAt ${E.ans && E.ans.historyAt} (a claude conversation on this hub, the setting at its default); its window starts past its first message (at ${E.drawn})`, !!E.S0 && !!E.ans && E.ans.historyAt === true && Number.isInteger(E.drawn) && E.drawn > 0, E.ans);
  const firstWindowId = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const m = (v._messages || [])[0]; return m ? m.id : null; })()`);
  await P.ev(`(() => { const v = ${VIEW(E.S0)}; window.__firstEl = v._elements && v._elements.get(${JSON.stringify(firstWindowId)}) || null; return !!window.__firstEl; })()`);
  const tE = await P.ev('Date.now()');
  // the FIRST older page by wheel: once its cards stand above the window, the window's first card must be the very element it was
  const ptE = await listPoint(E.S0);
  let firstLanded = null;
  for (let k = 0; k < 40 && !firstLanded; k++) {
    for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptE.x, y: ptE.y, deltaX: 0, deltaY: -1200 });
    await sleep(400);
    firstLanded = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const n = v._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]').length; return n > 0 ? { gap: n, same: !!window.__firstEl && window.__firstEl.isConnected && v._elements.get(${JSON.stringify(firstWindowId)}) === window.__firstEl } : null; })()`);
  }
  const rounds = await pageUp(E.S0, 'Question 1 of e:');
  const urls = (await asksOf(tE)) || [];
  const index = urls.filter((u) => u.includes('/api/session-messages') && /[?&]offset=/.test(u));
  const gap = urls.filter((u) => u.includes('/api/session-history-gap') && !u.includes('fullturnmap=') && !u.includes('info=1'));
  const byId = gap.filter((u) => /[?&]at=1/.test(u) && /[?&]before=/.test(u)), byLine = gap.filter((u) => /[?&]at=1/.test(u) && /[?&]endLine=/.test(u));
  check(`E: REAL wheel gestures page it to its FIRST message (${rounds} rounds) with NO index ask on the wire (${index.length}); its older pages ask the road — ${byId.length} by the anchor's id, then ${byLine.length} by line — each with the stamp's sid`,
    Number.isInteger(rounds) && index.length === 0 && byId.length === 1 && byLine.length >= 1 && gap.indexOf(byId[0]) === 0 && gap.every((u) => /[?&]sid=/.test(u)), { rounds, index: index.slice(0, 3), gap: gap.slice(0, 4) });
  const drawnIds = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const ids = (v._messages || []).map((m) => m.id); for (const g of v._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')) ids.push(g.dataset.gapId); return ids; })()`);
  const windowEnd = await P.ev(`${VIEW(E.S0)}._windowEnd`);   // a trim below the reader may have let the newest cards go: the judge stops at the window's end
  const hubList = await (async () => { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/session-messages?backend=claude&backendSessionId=${encodeURIComponent(SIDS.e)}&cwd=${encodeURIComponent(CWD)}&offset=0&limit=5000`); return (await r.json()).messages || []; } catch { return null; } })();
  const hubIds = (hubList || []).map((m) => m.id).slice(0, Number.isInteger(windowEnd) ? windowEnd : undefined), drawnSet = new Set(drawnIds || []);
  const same = Array.isArray(drawnIds) && drawnSet.size === drawnIds.length && hubIds.length > 0 && hubIds.every((id) => drawnSet.has(id)) && drawnIds.every((id) => hubIds.includes(id) || (hubList || []).some((m) => m.id === id));
  check(`E: every card drawn ONCE (${drawnIds && drawnIds.length} drawn, ${drawnSet.size} distinct), and the drawn ids are the very ids of the hub's own list (${hubIds.length}, its index route asked from this process) — none missing, none other`, same, { drawn: drawnIds && drawnIds.length, distinct: drawnSet.size, hub: hubIds.length, missing: hubIds.filter((id) => !drawnSet.has(id)).slice(0, 3), extra: (drawnIds || []).filter((id) => !hubIds.includes(id)).slice(0, 3) });
  const kept = firstLanded ? firstLanded.same : null;
  check(`E: the window\'s first card is never redrawn — when the first older page has landed (${firstLanded && firstLanded.gap} cards above), it is the very element it was: the older pages only add above it (r9141 (8))`, kept === true, { firstWindowId, firstLanded });
  await P.ev(`(() => { const v = ${VIEW(E.S0)}; v._messageList.scrollTop = 0; return 1; })()`); await sleep(400);
  await shotOf(P, 'history-at-first-message.en.png', E.S0);
  const tT = await P.ev('Date.now()');
  await P.ev(`(${VIEW(E.S0)}._seekTeleport(20), true)`);
  const tele = await waitFor('the teleport\'s ask', async () => { const u = await asksOf(tT); return (u || []).find((x) => /startLine=/.test(x)) || null; }, 15000, 100);
  check('E: the teleport\'s ask carries the stamp\'s sid (r9141 (9))', !!tele && /[?&]sid=/.test(tele) && /[?&]at=1/.test(tele), tele);

  // ── G: an anchor the hub cannot place → that page by index ──
  const G = await open('g');
  await P.ev(`(() => { const v = ${VIEW(G.S0)}; const m = (v._messages || []).find((x) => x && typeof x.uuid === 'string'); if (m) m.uuid = 'e7fff000-0000-4000-8000-000000000999'; return !!m; })()`);
  const tG = await P.ev('Date.now()');
  const pt = await listPoint(G.S0);
  for (let r = 0; r < 40; r++) { const u = (await asksOf(tG)) || []; if (u.some((x) => /[?&]before=/.test(x)) && u.some((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x))) break; for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -1200 }); await sleep(400); }
  const gIndex = await waitFor('G\'s page by index', async () => { const u = await asksOf(tG); return (u || []).find((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)) || null; }, 30000, 200);
  const gAsk = ((await asksOf(tG)) || []).find((u) => /[?&]before=/.test(u));
  const gWord = await waitFor('the hub\'s word on G\'s page by id', () => P.ev(`(window.__byId.find((x) => x.url.includes('e7fff000-0000-4000-8000-000000000999')) || {}).body || null`), 10000, 100);
  check(`G: a window anchor the hub cannot place (a uuid no line holds) — the hub says so BY NAME («${gWord && gWord.anchor}», ${gWord && gWord.cause}) and THAT page goes by index (r9141 (7))`, !!G.ans && G.ans.historyAt === true && !!gAsk && !!gIndex && !!gWord && gWord.anchor === 'unplaced' && gWord.cause === 'none', { gAsk, gIndex, gWord });

  // ── H (主开发 r9361, THE MUST — NOT READ IS NEVER EMPTY AND NEVER THE END): the window at the hub's FIRST card (a 40-record
  // conversation, all of it drawn) whose FIRST older page the hub sends back by name. PLANTED in the page: the resident starts past
  // line 0 (the tail of a large file: _gapBounds.tailStartLine 20) and EVERY ask by id is answered `range-not-ready` (a range the hub
  // cannot draw yet, as it says for as long as it cannot) — every other ask goes to the hub. H1: the page takes the LINE road
  // from the resident's start; H3: with no resident start known, the retry row says why; H2, the RED (today's rule planted: the
  // index road): nothing loaded, nothing said ──
  // `answer` (page source): the hub's answer PLANTED for an ask (null = the hub answers); `{ __delay, __data }` answers late. `onInfo`
  // (page source) runs once, when the first info ask has gone out, and the wheels stop there. Every real answer refused `file-moved` is
  // counted (the hub's own)
  const sentBack = async (key, plant, answer = REFUSE_ID, { onInfo = null } = {}) => {
    const H = await open(key, { whole: true });
    if (!H.S0 || !H.drawn) return { H, back: 0 };
    // the seek row at the window's top stands again as the probe left it (an earlier automatic read may have ended it at line 0)
    await P.ev(`(() => { const v = ${VIEW(H.S0)}; v._atStart = false; const s = v._installSeekSentinel(); if (s) { s._gapCursor = null; s._gapLoading = false; s._gapRetryAt = 0; } ${plant}; const real = v._gapFetch.bind(v); window.__sentBack = 0; window.__info = 0; window.__moved = 0; window.__once = 0; const ans = (${answer}); v._gapFetch = (u) => { const a = ans(u); if (!a) return real(u).then((r) => { if (r && r.data && r.data.refused === 'file-moved') window.__moved++; return r; }); if (/[?&]before=/.test(u)) window.__sentBack++; if (/[?&]info=1/.test(u)) window.__info++; window.__fetches.push({ url: u, at: Date.now(), stub: 1 }); const out = { ok: true, data: a.__data || a }; return a.__delay ? new Promise((res) => setTimeout(() => res(out), a.__delay)) : Promise.resolve(out); }; return true; })()`);
    const t = await P.ev('Date.now()'); const ptH = await listPoint(H.S0);
    const wheel = async () => { for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptH.x, y: ptH.y, deltaX: 0, deltaY: -1200 }); await sleep(400); };
    const rowOf = `(() => { const v = ${VIEW(H.S0)}; const el = v._historyStatus; return el && el.isConnected && el.dataset.kind !== 'loading' ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`;
    let r = 0, fired = false;
    for (; r < 30; r++) {
      const st = await P.ev(`(() => ({ back: window.__sentBack, info: window.__info, row: ${rowOf} }))()`);
      if (onInfo && !fired && st && st.info >= 1) { fired = true; await P.ev(`(() => { const v = ${VIEW(H.S0)}; ${onInfo}; return true; })()`); break; }   // the jump landed: no more wheels (a new press would rightly ask again)
      const asks = (await asksOf(t)) || [];
      if (st && st.back > 0 && (st.row || asks.some((x) => /[?&]at=1&endLine=\d+/.test(x)) || r >= 12)) break;
      await wheel();
    }
    await sleep(1500);
    const asks = (await asksOf(t)) || [];
    const st = await P.ev(`(() => { const v = ${VIEW(H.S0)}; return { back: window.__sentBack, info: window.__info, moved: window.__moved, ws: v._windowStart, row: ${rowOf} }; })()`);
    const lines = asks.map((x) => (/[?&]at=1&endLine=(\d+)/.exec(x) || [])[1]).filter(Boolean).map(Number);
    const realIds = await P.ev(`window.__fetches.filter((x) => x.at >= ${t} && !x.stub && /[?&]before=/.test(x.url)).length`);
    // r9479 (6): a road that drew nothing must have READ TO THE TRUE END — the page's own state (the road reached the file's first line:
    // `_hasEarlier()` false), never only its «No earlier messages» row, which says itself once and hides after 2.5 s; wheels at the top until
    // the road's cards stand above the window or its end is reached (each wheel is the person's own ask)
    let end = null;
    for (let k = 0; k < 8; k++) {
      end = await P.ev(`(() => { const v = ${VIEW(H.S0)}; return { gapCards: v._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]').length, atStart: v._atStart === true, hasEarlier: v._hasEarlier(), endRow: ${rowOf} }; })()`);
      if (!end || end.gapCards > 0 || end.hasEarlier === false) break;
      await wheel();
    }
    return { H, back: st && st.back, info: st && st.info, moved: st && st.moved, ws: st && st.ws, row: st && st.row, lines, line: lines.includes(20) ? 'at=1&endLine=20' : null, realIds, gapCards: end && end.gapCards, atStart: end && end.atStart, hasEarlier: end && end.hasEarlier, endRow: end && end.endRow, index: asks.filter((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)).length, rounds: r };
  };
  // a road that read: cards above the window, or the true end reached — the line road read to the file's first line, so the page holds
  // nothing earlier (_hasEarlier() false: its cursor at line 0); a road that drew nothing and stopped short keeps a cursor past 0 (red)
  const readOrEnd = (H) => (H.gapCards > 0 || H.hasEarlier === false);
  const TAIL20 = 'v._gapBounds = { ...(v._gapBounds || {}), tailStartLine: 20 }';
  const REFUSE_ID = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : null)`;
  const H1 = await sentBack('h1', TAIL20);
  check(`H1 (r9361): the window at the hub's first card (at ${H1.ws}), its first older page SENT BACK by name (range-not-ready) — the page takes the LINE road from the resident's start (${H1.line ? 'at=1&endLine=20 asked' : 'NOT asked'}), the road that can read, and it read: ${H1.gapCards} cards above the window or the true end (${H1.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'})`, H1.back >= 1 && H1.ws === 0 && !!H1.line && readOrEnd(H1), H1);
  const H2 = await sentBack('h2', `${TAIL20}; v._atBackRoad = () => 'index'`);
  check(`H2 — RED CONTROL (today's rule planted: a first page sent back goes to the index road, where the window at the hub's first card reads nothing): NOTHING loaded (${H2.line ? 'a line ask' : 'no line ask'}, ${H2.index} index ask), NOTHING said (${H2.row ? 'a row' : 'no row'})`, H2.back >= 1 && H2.ws === 0 && !H2.line && !H2.row, H2);
  // 主开发 r9421 (b): NO resident start known — the page asks the hub for it ONCE (the release's info ask; PLANTED: the hub's answer says
  // line 20) and takes the line road from it; RED: today's leg, which never asks, can only speak
  const H3 = await sentBack('h3', 'v._gapBounds = null', `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : /[?&]info=1/.test(u) ? { gap: { tailStartLine: 20, totalLines: 40 } } : null)`);
  check(`H3 (r9421 (b)): with NO resident start known the page ASKS the hub for it once (${H3.info} info ask) and takes the line road from what it says (asked: ${JSON.stringify(H3.lines)}), and it read: ${H3.gapCards} cards or the true end (${H3.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'}); no error row`, H3.back >= 1 && H3.ws === 0 && H3.info === 1 && H3.lines.includes(20) && readOrEnd(H3) && !(H3.row && /^error:/.test(H3.row)), H3);
  const H3r = await sentBack('h3r', 'v._gapBounds = null; v._atLearnStart = async () => ({ ok: true })');
  check(`H3r — RED CONTROL (today's leg planted: the start never asked): nothing asked (${H3r.info} info ask, lines ${JSON.stringify(H3r.lines)}), only words («${H3r.row}»)`, H3r.back >= 1 && H3r.info === 0 && H3r.lines.length === 0 && typeof H3r.row === 'string', H3r);
  // 主开发 r9479 (2), THE BAND — A MUST: the hub's PRESENT start (12, said with its answer, PLANTED) BELOW the first line the window was drawn
  // from (the page's own start, 20): the line road reads up to the WINDOW's line, so the lines between are fetched (the range) or refused
  // by name — RED: the pick form's rule (the page takes the hub's lower start): it reads up to 12 and the band 12–19 is read by no road,
  // and nothing says so
  const LOWER = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true, tailStartLine: 12 } : null)`;
  const H4 = await sentBack('h4', TAIL20, LOWER);
  check(`H4 — THE BAND (r9479 (2)): the hub's present start (12) below the window's own first line (20) — the line road reads up to the window's line (asked: ${JSON.stringify(H4.lines)}), so the band is in the range it reads; and it read: ${H4.gapCards} cards or the true end (${H4.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'})`, H4.back >= 1 && H4.lines.includes(20) && !H4.lines.includes(12) && readOrEnd(H4) && !(H4.row && /^error:/.test(H4.row)), H4);
  const H4r = await sentBack('h4r', `${TAIL20}; v._atAdoptStart = (d) => { if (d && Number.isInteger(d.tailStartLine)) v._gapBounds = { ...(v._gapBounds || {}), tailStartLine: d.tailStartLine }; }`, LOWER);
  check(`H4r — RED CONTROL (the pick form's rule planted: the hub's lower start taken): the line road reads up to 12 (asked: ${JSON.stringify(H4r.lines)}) — the band 12–19 read by no road, and nothing said (${H4r.row ? '«' + H4r.row + '»' : 'no row'})`, H4r.back >= 1 && H4r.lines.includes(12) && !H4r.lines.includes(20) && !(H4r.row && /^error:/.test(H4r.row)), H4r);
  // 主开发 r9479 (2) «or the row says so» + (3): the band's range refused for a cause FINAL for this file (over-budget, PLANTED on the line
  // ask — the hub refuses so for lines past its present start when the convert is past its bound): the row names the cause and the road
  // that works (the jump), and offers NO Retry; RED: the earlier words, a promise («try again in a moment») that cannot come true
  const BAND_REFUSED = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true, tailStartLine: 12 } : /[?&]at=1&endLine=/.test(u) ? { refused: 'range-not-ready', why: 'over-budget', at: true, tailStartLine: 12 } : null)`;
  const H5 = await sentBack('h5', TAIL20, BAND_REFUSED);
  const h5Press = H5.H.S0 ? await P.ev(`(() => { const v = ${VIEW(H5.H.S0)}; const el = v._historyStatus; return el ? el.querySelectorAll('span').length : null; })()`) : null;
  check(`H5 (r9479 (2) (3)): the band's range refused over-budget — the row SAYS so, names the cause and the jump («${H5.row}»), with no Retry (${h5Press} press)`, H5.back >= 1 && H5.lines.includes(20) && typeof H5.row === 'string' && /^error: .*too long to draw them.*minimap$/.test(H5.row) && h5Press === 0, { ...H5, h5Press });
  if (H5.H.S0) await shotOf(P, 'history-at-over-budget-row.en.png', H5.H.S0);
  const H5r = await sentBack('h5r', `${TAIL20}; v._atRowCode = (c) => c`, BAND_REFUSED);
  check(`H5r — RED CONTROL (the earlier words planted): «${H5r.row}» — a promise that cannot come true`, H5r.back >= 1 && typeof H5r.row === 'string' && /in a moment/.test(H5r.row), H5r);
  // 主开发 r9479 (5): A JUMP DURING THE INFO ASK — the ask answers late (PLANTED: 1.5 s, line 20); a jump lands meanwhile (the page's own
  // reset, as a minimap jump makes it): the continuation schedules NOTHING; RED: a check that always says «still» — the stale start is
  // asked above the jumped view
  const LATE_INFO = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : /[?&]info=1/.test(u) ? { __delay: 1500, __data: { gap: { tailStartLine: 20, totalLines: 40 } } } : null)`;
  const R = await sentBack('r', 'v._gapBounds = null', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });
  check(`R (r9479 (5)): a jump during the info ask — the late answer schedules nothing (${R.info} info ask, lines asked after: ${JSON.stringify(R.lines)})`, R.back >= 1 && R.info >= 1 && R.lines.length === 0, R);
  const Rr = await sentBack('rr', 'v._gapBounds = null; v._atStill = () => true', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });
  check(`Rr — RED CONTROL (no check after the await): the stale start asked across the jump (${JSON.stringify(Rr.lines)})`, Rr.back >= 1 && Rr.lines.includes(20), Rr);
  // 主开发 r9479, LAW 1 — A POSITION NAMES ITS FILE. PLANTED: the mark the road holds is ANOTHER file's (the switch an adoption or a replaced
  // file makes — the scene J below drives a real adoption); the hub itself refuses the line ask `file-moved`. K1: the road goes on BY ID in
  // the present file (the id is there) and reads. K2: the id is not in the present file — the row says so and CARRIES THE PRESS that opens
  // the conversation again (the window's own reload), drawing nothing over the window until it is pressed
  const ONCE_ID = `(u) => (/[?&]before=/.test(u) && !window.__once ? (window.__once = 1, { refused: 'range-not-ready', why: 'slab', at: true }) : null)`;
  const STALE = `s._gapFile = 'x0x0x0x0x0x0x0x0'`;
  const K1 = await sentBack('k1', `${TAIL20}; ${STALE}`, ONCE_ID);
  check(`K1 (law 1): the line asked with another file's mark is refused BY THE HUB (${K1.moved} file-moved) — the road goes on BY ID in the present file (${K1.realIds} ask by id after it) and reads: ${K1.gapCards} cards or the true end (${K1.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'}); no error row`, K1.moved >= 1 && K1.realIds >= 1 && readOrEnd(K1) && !(K1.row && /^error:/.test(K1.row)), K1);
  const UNKNOWN = `const m = (v._messages || []).find((x) => x && typeof x.uuid === 'string' && !/-0{11,}1?$/.test(x.uuid)); if (m) m.uuid = 'e7fff000-0000-4000-8000-000000000998'`;
  const K2 = await sentBack('k2', `${TAIL20}; ${STALE}; ${UNKNOWN}`, ONCE_ID);
  const k2Row = K2.H.S0 ? await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const el = v._historyStatus; const link = el && el.querySelector('span'); return { press: link ? link.textContent : null, first: (v._messages || [])[0] && v._messages[0].id }; })()`) : null;
  check(`K2 (law 1 + r9479 (3)): the id is not in the present file — the row says the history moved («${K2.row}») and carries the press «${k2Row && k2Row.press}»`, K2.moved >= 1 && typeof K2.row === 'string' && /^error: Couldn't load more of this conversation: its saved history moved/.test(K2.row) && k2Row && k2Row.press === 'Open again', { ...K2, k2Row });
  if (K2.H.S0) await shotOf(P, 'history-at-file-moved-row.en.png', K2.H.S0);
  if (K2.H.S0 && k2Row && k2Row.press) {
    await sleep(1000);
    const still = await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; return (v._messages || [])[0] && v._messages[0].id; })()`);
    const tP = await P.ev('Date.now()');
    await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const link = v._historyStatus && v._historyStatus.querySelector('span'); if (link) link.click(); return true; })()`);
    const reopened = await waitFor('the press\'s own reload (an attach answer)', () => P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(K2.H.S0)} && x.at >= ${tP}).length || null`), 20000, 100);
    const rowAfter = await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const el = v._historyStatus; return el && el.isConnected ? el.textContent.trim() : null; })()`);
    check(`K2: nothing was drawn over the window until the press (its first card the same: ${still === k2Row.first}); the press opens it again — the window's own reload (${reopened || 0} attach answer), the row gone (${rowAfter ? '«' + rowAfter + '»' : 'none'})`, still === k2Row.first && !!reopened && !(rowAfter && /saved history moved/.test(rowAfter)), { still, first: k2Row.first, reopened, rowAfter });
  }
  // 主开发 r9479 (1) + (7) (ii): THE MARK ON THE REAL HUB, AND A REAL ADOPTION. The hub's own info answers (the road's word): the same mark
  // after an append, another for the adopted id's file and for a replaced file; then the stand-in's resume of «jo» speaks first under a NEW
  // id (the CLI's implicit fork — the hub's own adoption road, claude-stream-json.js): the page's asks name the new file
  const markOf = (bsid) => P.ev(`fetch('/api/session-history-gap?backend=claude&backendSessionId=${bsid}&cwd=' + encodeURIComponent(${JSON.stringify(CWD)}) + '&info=1&at=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`);
  const JO = await open('jo', { whole: true });
  const m1 = await markOf(SIDS.jo);
  fs.appendFileSync(path.join(projDir, SIDS.jo + '.jsonl'), JSON.stringify(rec(SIDS.jo, 'jo', 41, 'user', 'Question 41 of jo: appended while open')) + '\n');
  const m1b = await markOf(SIDS.jo), mNew = await markOf(J_NEW), mR1 = await markOf(SIDS.jr);
  { const fpR = path.join(projDir, SIDS.jr + '.jsonl'); fs.copyFileSync(fpR, fpR + '.new'); fs.renameSync(fpR + '.new', fpR); }
  const mR2 = await markOf(SIDS.jr);
  check(`J (r9479 (1)): the hub's mark of a file (${m1}) is the SAME after an append (${m1b}), ANOTHER for the adopted id's file (${mNew}) and for a replaced file (${mR1} → ${mR2}) — never the raw numbers`, typeof m1 === 'string' && m1.length === 16 && m1b === m1 && typeof mNew === 'string' && mNew !== m1 && typeof mR1 === 'string' && typeof mR2 === 'string' && mR2 !== mR1, { m1, m1b, mNew, mR1, mR2 });
  fs.writeFileSync(ADOPT_TRIGGER, '1');
  const adopted = JO.S0 ? await waitFor('the hub\'s adoption of the new id', () => P.ev(`(() => { const v = ${VIEW(JO.S0)}; const ids = v && v._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(J_NEW)} ? ids.backendSessionId : null; })()`), 30000, 200) : null;
  const askMark = adopted ? await P.ev(`fetch('/api/session-history-gap?' + ${VIEW(JO.S0)}._gapQueryBase() + '&info=1&at=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`) : null;
  check(`J (r9479 (7) (ii)): the stand-in DROVE a real adoption — its resume spoke first under a new id and the hub adopted it (the page's ids name ${adopted ? 'the new id' : 'the OLD id still'}); the page's own ask now reads the new file (its mark ${askMark === mNew ? 'is the fork’s' : 'is ' + askMark})`, adopted === J_NEW && askMark === mNew, { adopted, askMark, mNew });


  // ── F: the ONE rollback — history.rangeCards OFF: the attach says no road, the older page is an index ask (the witness's CONTROL) ──
  const off = await P.ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'history.rangeCards': false }) }).then((r) => r.ok)`);
  const F = await open('f');
  const tF = await P.ev('Date.now()');
  const ptF = await listPoint(F.S0);
  for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptF.x, y: ptF.y, deltaX: 0, deltaY: -1200 });
  const fIndex = await waitFor('F\'s older page', async () => { const u = await asksOf(tF); return (u || []).find((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)) || null; }, 30000, 200);
  const fRoad = ((await asksOf(tF)) || []).filter((u) => /[?&]at=1/.test(u));
  check(`F (the rollback, r9141 (4)): with history.rangeCards OFF (set: ${off}) the attach answer says historyAt ${F.ans && F.ans.historyAt} and the older page is an INDEX ask — the CONTROL: the wire's witness sees one when one is made`, off === true && !!F.ans && F.ans.historyAt === false && !!fIndex && fRoad.length === 0, { fIndex, fRoad });
  const errs = String(hub.log() || '').split('\n').filter((l) => /TypeError|ReferenceError|history-at.*fail/.test(l));
  check('the hub said no failure', errs.length === 0, errs.slice(0, 3));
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
