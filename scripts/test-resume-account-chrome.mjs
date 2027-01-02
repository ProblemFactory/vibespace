#!/usr/bin/env node
// THE RESUME BAR SAYS WHY THE PINNED ACCOUNT CANNOT SERVE, WITH ITS TWO DOORS — WITH A REAL CHROME (lane
// resume-account-door, owner 2026-10-15 「无法 resume 一个对话」).
// HEAVY: a scratch worktree server (private HOME, fake claude that records its resume argv + account env) + headless
// Chrome clients over raw CDP. Fixtures through the real routes, shaped like the real data: "Account B" (sub-<12hex>
// minted by the server) logged in and then WIPED three days ago (the CLI's wiped shape, the file's mtime), "Account C"
// healthy inside "Pool P", "Account K" an API key and the default. A stopped conversation's per-session config pins B.
//   desk 1100 · the Resume press ⇒ the refusal IN THE BAR (sentence names B and the day it stopped, two buttons), no
//     create sent, no toast; 「重新登录」 opens Manage agents and runs that account's own re-login door (spied — no login
//     terminal, no CLI); the login finishing (accounts-updated) turns the bar back into Resume; B wiped again ⇒ the
//     press re-reads the list and refuses again; 「改用别的账号」 ⇒ the picker PRE-FILLED with the pool ⇒ confirm ⇒ the
//     create carries Pool P, the fake claude resumes the conversation on the pool's credentials dir, the window is live,
//     the on-resume account is saved as Pool P only once the server confirmed the spawn
//   phone 390 · the same refusal, its buttons ≥ 44 px and inside the viewport, the picker open (zh)
//   another machine (row B-a69b, 主开发 r16701 (A)), desk + phone · nothing picked and the default not used there ⇒ the bar asks once: the sentence, that
//     machine's own login on its own button, the accounts behind the picker; that machine's answer names the login in the bar (one bar, never under an
//     open picker); the press meets the conversation's own run there (r16770): nothing starts, no pick is saved, the two ways stand in the bar; its end asked
//     for, the start goes on that login and is saved as the conversation's pick. The machine and its refusal are planted in the page: none is reached
//   RED control · the old path (resumeSession without the verdict, as the base's press did) ⇒ the create is refused ⇒
//     a red toast and the bar unchanged — and that last-resort toast now names both doors
// PNGs: $VIBESPACE_RAD_PNG_DIR/{desk,desk-picker,phone,phone-picker,red-toast,away-desk,away-stands,away-phone}.png
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, relayBroadcastJs, CHROME_QUIET, stillPresser } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts, and the name of the run's own socket folder
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the starts' own temp folder
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-resume-account-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const phoneSaid = [];   // whose button was the first of the phone's page, at each tap
const until = async (fn, ms = 30000, step = 250) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const PNG_DIR = process.env.VIBESPACE_RAD_PNG_DIR || null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const wt = scratch('rad-chrome');
const fakeHome = scratchHome('rad-home', fs);
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const NOW = Date.now(), DAY = 86400e3;
const SID_DESK = fixtureSid('ad0001'), SID_PHONE = fixtureSid('ad0002'), SID_RED = fixtureSid('ad0003'); // minted before the worktree: a bad id must not strand it

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// THE FAKE CLAUDE: answers init with the id it was asked to resume, records argv + which account env it got, then idles
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
const FAKE_LOG = path.join(fakeHome, 'fake-claude.log');
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
printf '%s|%s|%s\\n' "$sid" "\${CLAUDE_SECURESTORAGE_CONFIG_DIR:-}" "\${ANTHROPIC_API_KEY:+api-key}" >> ${JSON.stringify(FAKE_LOG)}
case " $* " in *" --output-format "*) sleep 1; printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$sid" "$PWD";; esac
exec sleep 600
`, { mode: 0o755 });

// two stopped conversations (desk, phone) — transcripts under the private HOME
const CWD = path.join(fakeHome, 'work', 'planning'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const rec = (sid, i, role, text) => JSON.stringify(role === 'user'
  ? { type: 'user', uuid: `u-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - 5 * DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: `a-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - 5 * DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 } } });
for (const sid of [SID_DESK, SID_PHONE, SID_RED]) fs.writeFileSync(path.join(projDir, sid + '.jsonl'), [rec(sid, 1, 'user', 'Draft the quarterly plan outline'), rec(sid, 2, 'assistant', 'Here is a first outline with four sections.'), rec(sid, 3, 'user', 'Tighten section two'), rec(sid, 4, 'assistant', 'Section two now has three bullets.')].join('\n') + '\n');

// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the hub's base through THE ONE SCRUB (it drops the session names the suite cut by hand), TMPDIR this
// suite's own folder; the names the scrub keeps stay dropped inside the one function, each with its reason; THE LEG reads a copy
// built with every name the old code dropped PLANTED (an absence read that can fail on every runner)
const HUB_DROPPED = ['ANTHROPIC_API_KEY'];   // the vendor's key: a hub in a suite never holds a real one, and the scrub keeps it
const HUB_OLD_DROPS = ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'ANTHROPIC_API_KEY'];   // what the old hand cut dropped: each must be gone in the planted build
const baseOf = (plant = {}) => { const e = { ...driverEnv({ ...process.env, ...plant }), TMPDIR: SCRUB_TMP }; for (const k of HUB_DROPPED) delete e[k]; return e; };
const baseEnv = { ...baseOf() };
const plantedBase = baseOf(Object.fromEntries(HUB_OLD_DROPS.map((k) => [k, 'planted'])));
check('B-1279 hub slice C: the hub\'s base built on the one scrub from a copy with every name the old code dropped PLANTED drops each of them, names this suite\'s own TMPDIR and gains the run\'s own socket folder', HUB_OLD_DROPS.every((k) => !(k in plantedBase)) && plantedBase.TMPDIR === SCRUB_TMP && !!plantedBase[SOCKET_BASE_ENV], { left: HUB_OLD_DROPS.filter((k) => k in plantedBase), ownTmp: plantedBase.TMPDIR === SCRUB_TMP, socketFolder: !!plantedBase[SOCKET_BASE_ENV] });
const srvEnv = { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || '') };
const srvLog = [];
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
const srvHeld = holdGroup(srv);
srv.stdout.on('data', (d) => srvLog.push(String(d))); srv.stderr.on('data', (d) => srvLog.push(String(d)));
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${scratch('rad-client')}`, 'about:blank'], { stdio: 'ignore', detached: true, env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const clientHeld = holdGroup(client);
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) check(`END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, false, r); return r; };
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  endHeld(clientHeld, 'the browser');
  endHeld(srvHeld, 'the hub');
  for (const root of [wt, fakeHome]) { try { endRootedProcesses(root); } catch { } }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

const api = async (p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${PORT}` }, body: JSON.stringify(body) }); return r.json(); };   // (as this hub's own page: a key paid by use becomes the default by a person's press alone)
const WIPED = (dl) => ({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: dl, scopes: ['user:inference', 'user:profile'] } });
const LIVE = (tag) => ({ claudeAiOauth: { accessToken: 'at-' + tag, refreshToken: 'rt-' + tag, expiresAt: NOW + 6 * 3600e3, refreshTokenExpiresAt: NOW + 25 * DAY, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } });

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch server answers (private HOME + runtime dir)', up === 'up', srvLog.join('').slice(-600));
  if (up !== 'up') throw new Error('no server');

  // ── fixtures through the real routes ──
  const credsOf = (id) => path.join(wt, 'data', 'subs', id, '.credentials.json');
  const mkSub = async (name) => (await api('/api/accounts/subscription', { name })).id;
  const B = await mkSub('Account B'), C = await mkSub('Account C');
  fs.writeFileSync(credsOf(C), JSON.stringify(LIVE('c')));
  const WIPED_AT = Math.round((NOW - 3 * DAY) / 1000) * 1000;
  const wipeB = () => { fs.writeFileSync(credsOf(B), JSON.stringify(WIPED(NOW + 17 * DAY))); fs.utimesSync(credsOf(B), new Date(WIPED_AT), new Date(WIPED_AT)); };
  wipeB();
  // THE LIST ANSWERS ITS KEPT SIGN-IN FACTS (B-360d, line 228; 主开发 r2067): a file written BEHIND the store — here by this suite's
  // own hand — is seen at the hub's next confirmation (the usage timer's settle confirms every folder by stamp every 30 s; a shown
  // row older than 60 s is re-read), never at the very next read. So after each plant the suite waits, bounded, until the hub's
  // list shows it, then goes on exactly as before.
  const seenByHub = async (id, pred, what) => { const row = await until(async () => { const L = await api('/api/accounts'); const a = (L.accounts || []).find((x) => x.id === id); return a && pred(a) ? a : null; }, 75000, 500); check(`the hub's list shows ${what} (its next confirmation of a file written behind the store)`, !!row, row); return row; };
  await seenByHub(B, (a) => a.loginState?.state === 'logged-out', 'Account B wiped');
  await seenByHub(C, (a) => a.loggedIn === true, 'Account C signed in');
  const K = (await api('/api/accounts', { name: 'Account K', key: 'sk-ant-api03-' + 'k'.repeat(80) })).account?.id;
  const P = (await api('/api/accounts/pool', { name: 'Pool P', members: [C] })).id;
  await api('/api/accounts/default', { id: K });
  const L0 = await api('/api/accounts');
  check('fixtures: B (sub-<12hex>) wiped, C healthy in Pool P, K the default API key', gateOf(/^sub-[0-9a-f]{12}$/.test(B)) && !!K && !!P && L0.defaultAccountId === K
    && L0.accounts.find((a) => a.id === B)?.loggedIn === false && L0.accounts.find((a) => a.id === B)?.loginState?.state === 'logged-out'
    && L0.accounts.find((a) => a.id === P)?.current === C, L0.accounts?.map((a) => ({ id: a.id, name: a.name, loggedIn: a.loggedIn, ls: a.loginState?.state, current: a.current })));

  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  // the page's ws: every create it sends + every answer it gets (the money path's evidence), toasts as they appear
  const SPY = `(() => { window.__creates = []; window.__answers = []; window.__toasts = []; window.__toastTexts = () => [...window.__toasts, ...document.querySelectorAll('.global-toast')].map((n) => n.textContent || '');
    const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || app.ws.__spied) return; app.ws.__spied = true; clearInterval(iv);
      const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && o.type === 'create') window.__creates.push(o); } catch {} return s(m); };
      app.ws.onGlobal((m) => { if (m && (m.type === 'created' || m.type === 'error')) window.__answers.push({ type: m.type, reqId: m.reqId, message: m.message, billing: m.billing || null, sessionId: m.sessionId }); }); }, 50);
    new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts.push(n); }).observe(document.documentElement, { childList: true, subtree: true }); })();`;
  async function newPage(w, h, mobile, lang) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.ws.__spied) && !document.getElementById('loading-screen') && (app._accounts?.accounts || []).length > 0"), 60000, 300);
    return { S, ev, ready };
  }
  const shot = async (S, f, clip) => { if (!PNG_DIR) return null; const r = await S('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); if (!r.result) return null; fs.mkdirSync(PNG_DIR, { recursive: true }); const out = path.join(PNG_DIR, f); fs.writeFileSync(out, Buffer.from(r.result.data, 'base64')); return out; };
  const press = async (S, ev, sel, { between = null } = {}) => { // a REAL pointer press at the element's centre (what a person's click does)
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    if (!r || r.__err) return false;
    // r8595 (the hosted red of run 47084495676): `between(point)` — a scene's own act between this press's read of its point and the press
    // itself (the PLACED stand-in is raised there: AT the point this press then presses, whatever moved before)
    if (between) await between(r);
    for (const type of ['mousePressed', 'mouseReleased']) await S('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
    return true;
  };
  const tap = async (S, ev, sel) => {
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    if (!r || r.__err) return false;
    await S('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
    await S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return true;
  };
  const view = (sid) => `(app.sidebar.setSessionConfig('claude:' + ${JSON.stringify(sid)}, { account: ${JSON.stringify(B)} }), app.viewSession(${JSON.stringify(sid)}, ${JSON.stringify(CWD)}, 'Quarterly plan', { backend: 'claude', backendSessionId: ${JSON.stringify(sid)} }), true)`;
  const winSel = (sid) => `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.backendSessionId === ${JSON.stringify(sid)} && w._openSpec.action === 'viewSession')`;
  const barFacts = (sid) => `(() => { const w = ${winSel(sid)}; const bar = w && w.element.querySelector('.chat-resume-bar'); if (!bar) return null;
    const btns = [...bar.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => { const q = b.getBoundingClientRect(); return { cls: b.className, text: b.textContent.trim(), h: Math.round(q.height), l: Math.round(q.left), r: Math.round(q.right), disabled: b.disabled }; });
    const sel = bar.querySelector('.chat-account-pick select'); const pick = bar.querySelector('.chat-account-pick');
    return { account: bar.classList.contains('chat-account-bar'), why: bar.dataset.why || null, note: (bar.querySelector('.chat-resume-note') || {}).textContent || '', btns,
      pickOpen: !!pick && !pick.hidden, picked: sel ? sel.value : null, options: sel ? [...sel.options].map((o) => o.textContent) : [], vw: innerWidth, win: !!w }; })()`;

  // ════ desk 1100 ════
  console.log('── desk 1100 ──');
  const D = await newPage(1100, 800, false, 'zh');
  check('desk: the app is up with the accounts list loaded', !!D.ready);
  await D.ev(view(SID_DESK));
  const deskBar0 = await until(() => D.ev(`(() => { const f = ${barFacts(SID_DESK)}; return f && !f.account && f.btns.length ? f : null; })()`), 30000);
  check('desk: the stopped conversation shows its history and the Resume bar', !!deskBar0 && verdictOf(zhLike('Resume this session').test(deskBar0.btns[0]?.text || '')), deskBar0);
  await D.ev('(window.__creates.length = 0, window.__toasts.length = 0, true)');
  await press(D.S, D.ev, '.chat-resume-btn');
  const refusal = await until(() => D.ev(`(() => { const f = ${barFacts(SID_DESK)}; return f && f.account ? f : null; })()`), 15000, 150);
  const dayZh = await D.ev(`new Date(${WIPED_AT}).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })`);
  check(`desk: the press is refused IN THE BAR — 「${refusal?.note}」`, !!refusal && refusal.why === 'wiped' && gateOf(refusal.note.includes('Account B')) && verdictOf(refusal.note.includes(dayZh)), { refusal, dayZh });
  check('desk: two doors — 「重新登录 Account B」 then 「改用别的账号」', !!refusal && refusal.btns.length === 2 && refusal.btns[0].text === '重新登录 Account B' && refusal.btns[1].text === '改用别的账号', refusal?.btns);
  const quiet = await D.ev('({ creates: window.__creates.length, toasts: window.__toastTexts() })');
  check('desk: no create was sent and no toast shown — the bar is the answer', quiet.creates === 0 && !quiet.toasts.some((x) => /Account error|账号/.test(x)), quiet);
  check('desk: the window is still there (a refusal never closes the conversation)', verdictOf(await D.ev(`!!${winSel(SID_DESK)}`)));
  const winRect = () => D.ev(`(() => { const q = ${winSel(SID_DESK)}.element.getBoundingClientRect(); const x = Math.max(0, q.left), y = Math.max(0, q.top); return { x, y, width: Math.min(innerWidth - x, q.width), height: Math.min(innerHeight - y, q.height) }; })()`);
  const pDesk = await shot(D.S, 'desk.png', await winRect());

  // 「重新登录」: Manage agents opens, and that account's own re-login door runs (spied — no terminal, no CLI)
  await D.ev(`(window.__relogin = [], app._reloginSubscription = (id, a) => { window.__relogin.push([id, a && a.name]); }, true)`);
  await press(D.S, D.ev, '.chat-account-relogin');
  const agents = await until(() => D.ev(`(() => { const rail = app.sidebar && app.sidebar._activeTab === 'agents' && !document.querySelector('#sidebar')?.classList.contains('collapsed'); const modal = !!document.getElementById('agents-dialog-overlay'); return (rail || modal) && window.__relogin.length ? { rail, modal, relogin: window.__relogin } : null; })()`), 10000, 150);
  check('desk: 「重新登录」 opens Manage agents and runs Account B\'s own re-login door', !!agents && agents.relogin.length === 1 && agents.relogin[0][0] === B && agents.relogin[0][1] === 'Account B', agents);
  // the login finishes: B's file holds a live login again, the list broadcasts ⇒ the bar is Resume again
  fs.writeFileSync(credsOf(B), JSON.stringify(LIVE('b')));
  await seenByHub(B, (a) => a.loggedIn === true, 'Account B signed in again');
  await D.ev(`app.refreshAccounts().then(() => { ${relayBroadcastJs(`{ type: 'accounts-updated', accounts: app._accounts.accounts, defaultAccountId: app._accounts.defaultAccountId, defaultCodexAccountId: app._accounts.defaultCodexAccountId }`, 'app.ws.globalHandlers')} return true; })`);
  const back = await until(() => D.ev(`(() => { const f = ${barFacts(SID_DESK)}; return f && !f.account && ${zhLike('Resume this session')}.test(f.btns[0]?.text || '') ? f : null; })()`), 10000, 150);
  check('desk: the re-login finished (accounts-updated) ⇒ the bar is Resume again', !!back, back);
  // wiped again ⇒ the press re-reads the list (fresh facts) and refuses again
  wipeB();
  await seenByHub(B, (a) => a.loginState?.state === 'logged-out', 'Account B wiped again');
  await press(D.S, D.ev, '.chat-resume-btn');
  const again = await until(() => D.ev(`(() => { const f = ${barFacts(SID_DESK)}; return f && f.account ? f : null; })()`), 15000, 150);
  check('desk: wiped again ⇒ the press re-reads the accounts list and refuses again (no create)', !!again && again.why === 'wiped' && (await D.ev('window.__creates.length')) === 0, again);

  // 「改用别的账号」 ⇒ the picker, PRE-FILLED with the pool ⇒ confirm ⇒ the resume proceeds on it
  await press(D.S, D.ev, '.chat-account-switch');
  const picker = await until(() => D.ev(`(() => { const f = ${barFacts(SID_DESK)}; return f && f.pickOpen ? f : null; })()`), 5000, 100);
  check(`desk: 「改用别的账号」 opens the picker pre-filled with the pool — ${JSON.stringify(picker?.options)}`, !!picker && picker.picked === P && picker.options[0] === 'Pool P（池）' && gateOf(picker.options.includes('Account K（默认账号，按量付费）')) && !picker.options.some((o) => /Account B/.test(o)), picker);
  const pDeskPick = await shot(D.S, 'desk-picker.png', await winRect());
  const fakeBefore = fs.existsSync(FAKE_LOG) ? fs.readFileSync(FAKE_LOG, 'utf8') : '';
  await press(D.S, D.ev, '.chat-account-go');
  const created = await until(() => D.ev(`(() => { const c = window.__creates.find((x) => x.resumeId === ${JSON.stringify(SID_DESK)}); const a = c && window.__answers.find((x) => x.reqId === c.reqId); return a ? { create: { accountId: c.accountId, resumeId: c.resumeId }, answer: a } : null; })()`), 30000, 200);
  check('desk: confirm ⇒ the create carries Pool P and the server answers created', !!created && created.create.accountId === P && created.answer.type === 'created', created);
  const fakeLine = await until(() => { const s = fs.existsSync(FAKE_LOG) ? fs.readFileSync(FAKE_LOG, 'utf8').slice(fakeBefore.length) : ''; return s.split('\n').find((l) => l.startsWith(SID_DESK + '|')) || null; }, 20000, 200);
  check(`desk: the fake claude resumed THIS conversation on the pool (its per-session link ${((fakeLine || '').split('|')[1] || '-').replace(wt, '<wt>')})`, !!fakeLine && verdictOf(fakeLine.split('|')[1].includes(path.join('pool-links', P) + path.sep)), fakeLine);
  const live = await until(() => D.ev(`(() => { const s = [...app.sessions.values()].find((v) => v && v.sessionId === ${JSON.stringify(created?.answer?.sessionId || '-')}); return s && !s._readOnly ? { live: true, cfg: app.sidebar.getSessionConfig('claude:' + ${JSON.stringify(SID_DESK)}), oldWin: !!${winSel(SID_DESK)} } : null; })()`), 20000, 200);
  check('desk: the conversation is live, the read-only window replaced, the on-resume account saved as Pool P (after the spawn)', !!live && live.cfg?.account === P && live.oldWin === false, live);

  // ════ RED control: the base's page — no verdict anywhere ════
  console.log('── RED control: no verdict (the base\'s press) ──');
  const pressIn = async (sid, sel, opts = {}) => press(D.S, D.ev, `.vs-rad-${sid.slice(-4)} ${sel}`, opts);
  const tagWin = (sid) => D.ev(`(() => { const w = ${winSel(sid)}; if (!w) return false; w.element.classList.add('vs-rad-' + ${JSON.stringify(sid.slice(-4))}); return true; })()`);
  await D.ev(`(window.__creates.length = 0, app.resumeAccountCheck = null, true)`);
  await D.ev(view(SID_RED));
  await until(() => D.ev(`(() => { const f = ${barFacts(SID_RED)}; return f && !f.account && f.btns.length ? f : null; })()`), 30000);
  await until(() => tagWin(SID_RED), 5000, 100);
  const RSEL = `.vs-rad-${SID_RED.slice(-4)} .chat-resume-btn`;
  // B-1217 (主开发 r5173, lane lg-remote-hardening): the release mirror's re-run (runner image ubuntu24 20261116.376) read the HARNESS line
  // of this control red once and green on its retry — the aim saw the button under its point, the press went out, no create came. The
  // release's press read its point AGAIN with no look at what stood there, and nothing said whether the click reached the button (hosted
  // run 45584145109, r4209, had added the aim). Now the press goes through THE STILL DOOR (scratch.mjs stillPresser, B-8b8c): it WAITS ON
  // THE FACT — the tagged window's own Resume button, the same rect on two looks, no running mover, that element under its centre —
  // presses THERE, and its LANDING is the WITNESS (the pointerdown and the click on that very element). The control is judged only on a
  // press that landed. A scene that does not form is a RED of the suite by name (r5874; 主开发 r5950 — it was a named skip under r5135 law 1), its line saying
  // what each try saw and whether a press was sent; a button that stays DISABLED is a fact of the product and its own red. PLACED first (red at will): a stand-in raised over the button between the
  // release's aim and its press, for one press — the release's routine presses the stand-in and records no create.
  const stillPress = stillPresser({ evalJs: D.ev, cdp: (m, prm) => D.S(m, prm) });
  // (PLACED) the release's routine — its aim, then a stand-in over the button (gone after the one press on it), then its press
  const aim0 = await D.ev(`(() => { const e = document.querySelector(${JSON.stringify(RSEL)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2, at = document.elementFromPoint(x, y); return { x, y, under: at ? (at.closest(${JSON.stringify(RSEL)}) ? 'the button' : String(at.className || at.tagName || '?').slice(0, 60)) : null }; })()`);
  // r8595 (run 47084495676's first try: {"hits":0,"creates":1,"cover":true}): the stand-in was laid over the box a SEPARATE look read,
  // and the release's press read the button AGAIN after the view moved — it pressed the button itself, beside its stand-in, and the resume
  // began. Now the stand-in is raised AT THE PRESS's OWN POINT, between the release's read of its point and its press (the press's hook):
  // the scene forms by construction, whatever moved before — no wait added
  let placed = false;
  const raise = async (pt) => {
    placed = await D.ev(`(() => { const c = document.createElement('div'); c.className = 'vs-rad-cover';
      c.style.cssText = 'position:fixed;left:' + (${Number(pt.x)} - 24) + 'px;top:' + (${Number(pt.y)} - 24) + 'px;width:48px;height:48px;z-index:2147483647;background:transparent';
      window.__radCoverHits = 0; c.addEventListener('mousedown', () => { window.__radCoverHits++; }, true); c.addEventListener('mouseup', () => setTimeout(() => c.remove(), 0), true);
      document.body.appendChild(c); return true; })()`) === true;
  };
  const pressed0 = !!aim0 && aim0.under === 'the button' ? (await pressIn(SID_RED, '.chat-resume-btn', { between: raise })) && placed : false;
  await sleep(1500);
  const missed = await D.ev(`({ hits: window.__radCoverHits || 0, creates: window.__creates.filter((x) => x.resumeId === ${JSON.stringify(SID_RED)}).length, cover: !!document.querySelector('.vs-rad-cover') })`);
  const placedWhy = !aim0 ? 'no aim was read, so no press was sent' : aim0.under !== 'the button' ? `the release's aim saw ${aim0.under} under its point, so no press was sent` : placed !== true ? 'the stand-in was not raised at the press\'s point (the press went out without it)' : !pressed0 ? 'the release\'s press was not sent' : `the release's press was sent and the stand-in counted ${missed ? missed.hits : '?'} hit(s), not one`;
  if (!pressed0 || !missed || missed.hits !== 1) check(`PLACED (red at will): the scene did not form (r5874, a red by name) — the stand-in over the Resume button was not read by the release's press: ${placedWhy}`, false, { aim0, placed, pressed0, missed });
  else check('PLACED (red at will): a stand-in raised over the Resume button between the release\'s aim and its press — the release\'s routine presses the stand-in and records NO create (the mirror\'s HARNESS line, made at will)', missed.creates === 0 && !missed.cover, { aim0, missed });
  // (THE CURE) through THE still door: the fact waited on, the press at the button's still centre, its landing witnessed on that very element
  // r5950: the stand-in is removed after its read, whatever the release's routine did with it — a cover no press reached would stand over
  // the button and spoil the cure's tries with the suite's own plant
  await D.ev(`(document.querySelectorAll('.vs-rad-cover').forEach((c) => c.remove()), true)`);
  let aim = null, clicked = false, tries = 0;
  const triesSeen = [];   // r5950: EACH try's look, kept — what the door read, whether a press was sent, where it landed
  // r8595: a PLACED press that reached the button itself sent a create — the control's window is spent before its first try (its Resume
  // button never comes back under the tag): said by name, never read as the door's «gone»
  const spent = !!missed && missed.creates > 0;
  while (!spent && tries < 2 && !clicked) {
    tries++; clicked = await stillPress(RSEL, { timeoutMs: 10000 }); const L = stillPress.last;
    aim = L && L.look ? { x: L.look.x, y: L.look.y, under: L.look.hits ? 'the button' : L.look.under, verdict: L.verdict, landed: L.landed } : null;
    triesSeen.push({ verdict: L ? L.verdict : 'gone', sent: !!L && L.verdict === 'press', landed: L && L.landed ? (L.landed.ok ? 'on the button' : L.landed.why) : null, under: L && L.look ? (L.look.hits ? 'the button' : L.look.under) : null, looks: L ? L.looks : 0, waitedMs: L ? L.waitedMs : 0 });
  }
  const triesSaid = triesSeen.map((x, i) => `try ${i + 1}: ${x.sent ? `a press was SENT and ${x.landed === 'on the button' ? 'landed on the button' : `did not land (${x.landed})`}` : `NO press was sent — the door read «${x.verdict}» after ${x.looks} look(s), ${x.waitedMs} ms (under its point: ${x.under})`}`).join('; ');
  const disabledTry = triesSeen.find((x) => x.verdict === 'disabled');
  const went = clicked ? await until(() => D.ev(`(() => { const c = window.__creates.find((x) => x.resumeId === ${JSON.stringify(SID_RED)}); return c ? { reqId: c.reqId, creates: window.__creates.length } : null; })()`), 15000, 100) : null;
  if (spent) check(`RED control: the scene did not form (r5874, a red by name) — the PLACED step's press reached the Resume button itself (${missed.creates} create(s) sent before the control's first try): the control's window was spent`, false, { missed });
  else if (!clicked && disabledTry) check(`RED control: the tagged window's own Resume button stood DISABLED — a fact of the product, not of the scene (a person could not resume here): ${triesSaid}`, false, { tries: triesSeen });
  else if (!clicked) check(`RED control: the scene did not form (r5874, a red by name) — ${triesSaid}`, false, { aim, tries: triesSeen });
  else if (!went) check('RED control: the press landed on the tagged window\'s own Resume button (the door\'s witness) — with no verdict the page sends the create', false, { aim, tries, creates: await D.ev('window.__creates.length') });
  else {
    const red = await until(() => D.ev(`(() => { const t = window.__toastTexts().find((x) => /Account error/.test(x)); return t ? { toast: t, creates: window.__creates.length } : null; })()`), 30000, 200);
    await sleep(4000); // longer than the press's bounded re-read: a page with no verdict never draws the refusal
    const redBar = await D.ev(`(() => { const f = ${barFacts(SID_RED)}; return f ? { account: f.account, btns: f.btns.map((b) => b.text) } : null; })()`);
    check(`RED: with no verdict the press goes to the create ⇒ a red toast and the plain Resume bar — "${(red?.toast || '').slice(0, 90)}"`, !!red && red.creates === 1 && gateOf(/subscription not logged in: Account B/.test(red.toast)) && !!redBar && redBar.account === false, { red, redBar });
    check('the last-resort toast now names both doors (Manage agents, Session Properties)', !!red && gateOf(/Manage agents/.test(red.toast)) && verdictOf(/Session Properties/.test(red.toast)), red?.toast);
    { const ans = await D.ev(`(window.__answers.find((x) => x.reqId === ${JSON.stringify(went.reqId)}) || null)`), endN = await D.ev('window.__creates.length'); console.log(`  [probe] RED press: under the point ${aim.under}; creates right after the press ${went.creates}, when the wait ended ${endN}; the create's answer ${JSON.stringify(ans)}`); }   // print-only (r4209): a slow hub from a missed press
  }
  const pRed = await shot(D.S, 'red-toast.png');
  // the verdict back; a resume that never asks (the sidebar card's resumeSession) ⇒ the create refuses ⇒ the rescued
  // window's bar says it with its doors
  await D.ev(`(delete app.resumeAccountCheck, window.__creates.length = 0, app.resumeSession(${JSON.stringify(SID_RED)}, ${JSON.stringify(CWD)}, 'Quarterly plan', { mode: 'chat', backend: 'claude', backendSessionId: ${JSON.stringify(SID_RED)} }), true)`);
  const cardBar = await until(() => D.ev(`(() => { const f = ${barFacts(SID_RED)}; return f && f.account ? { why: f.why, btns: f.btns.map((b) => b.text), creates: window.__creates.length } : null; })()`), 30000, 200);
  check('the card path (resumeSession, never asked): the create refuses ⇒ the rescued window\'s bar says it with its two doors', !!cardBar && cardBar.why === 'wiped' && cardBar.creates === 1 && cardBar.btns.join('|') === '重新登录 Account B|改用别的账号', cardBar);

  // ════ another machine, nothing picked (row B-a69b, 主开发 r16701 (A)) ════
  // the window's conversation is said to have run on «Box H» and that machine's answers are planted in the page (none is reached): the words, the buttons and the press are the page's own
  const AWAY = 'h-away', LONG = 'a-long-first-name.and-a-long-family-name@a-department.example.invalid', viewOf = (sid) => `[...app.sessions.values()].find((v) => v && v.winInfo === ${winSel(sid)})`;
  const goAway = (ev, sid) => ev(`(() => { const v = ${viewOf(sid)}; if (!v) return 'no view'; const was = v._getSessionIds.bind(v); v._getSessionIds = () => ({ ...was(), host: ${JSON.stringify(AWAY)} }); window.__home = () => { delete v._getSessionIds; return true; };
    app._hostLabel = () => 'Box H'; window.__asked = 0; app._warmHostAccountCache = async () => { window.__asked++; }; app.refreshAccounts = async () => {}; app._hostVerdicts = {}; app._hostOwnLogins = {}; app._accounts = { ...app._accounts, defaultAccountId: ${JSON.stringify(P)} };
    app.sidebar.setSessionConfig('claude:' + ${JSON.stringify(sid)}, { account: '' }); v._reaskAccount?.(); return true; })()`);
  const answers = (ev, sid, verdicts, own) => ev(`(delete app._hostUnheard?.[${JSON.stringify(AWAY)}], app._hostVerdicts = { [${JSON.stringify(AWAY)}]: ${JSON.stringify(verdicts)} }, app._hostOwnLogins = { [${JSON.stringify(AWAY)}]: { claude: ${JSON.stringify(own)} } }, ${viewOf(sid)}._reaskAccount(${JSON.stringify(AWAY)}), ${winSel(sid)}.element.querySelectorAll('.chat-resume-bar').length)`);
  const awayBar = (ev, sid) => until(() => ev(`(() => { const f = ${barFacts(sid)}; return f && f.account && f.why === 'default-not-there' ? f : null; })()`), 15000, 150);
  const THERE_C = { [C]: { usable: true, how: 'host-held' } }, ASKS = '你的默认账号“Pool P”不会在 Box H 上使用。请选择这个对话在那里用什么来运行。', ON = (who) => `用Box H 自己的登录（${who}）恢复`;
  console.log('── another machine, nothing picked ──');
  const away0 = await goAway(D.ev, SID_RED), plain = await until(() => D.ev(`(() => { const f = ${barFacts(SID_RED)}; return f && !f.account && f.btns.length ? f : null; })()`), 10000, 150);
  await D.ev('(window.__creates.length = 0, true)'); await press(D.S, D.ev, '.chat-resume-btn');
  const asks = await awayBar(D.ev, SID_RED);
  check(`another machine, desk: the default pool is not used there ⇒ the press asks IN THE BAR — 「${asks?.note}」, that machine's own login first, the accounts behind the second button, nothing sent, the machine asked once`,
    away0 === true && !!plain && !!asks && verdictOf(asks.note.includes(ASKS)) && asks.btns.map((b) => b.text).join('|') === `${ON('这里不知道是哪个账号')}|改用别的账号` && (await D.ev('window.__creates.length')) === 0 && (await D.ev('window.__asked')) === 1, { away0, asks });
  const bars1 = await answers(D.ev, SID_RED, THERE_C, { email: 'w@example.invalid' }), told = await awayBar(D.ev, SID_RED);
  check('another machine, desk: its answer lands ⇒ the same bar names whose login it is and offers the account signed in there, one bar', bars1 === 1 && !!told && told.btns[0]?.text === ON('w@example.invalid') && told.options.join('|') === 'Account C|Account K（按量付费）', { bars1, told });
  await press(D.S, D.ev, '.chat-account-switch'); await answers(D.ev, SID_RED, {}, null);
  const under = await awayBar(D.ev, SID_RED);
  check('another machine, desk: an answer never redraws the bar under an open picker', !!under && under.pickOpen && under.options.join('|') === 'Account C|Account K（按量付费）', under);
  await press(D.S, D.ev, '.chat-account-cancel'); await answers(D.ev, SID_RED, THERE_C, { email: LONG });
  const pAway = await shot(D.S, 'away-desk.png');
  // the create carries that machine, as the page sends it; the scratch hub knows no other machine, so its answer is played here first («its own run still stands there», 主开发 r16770), and the start a person asks for then runs on this one
  await D.ev(`(() => { window.__toAway = []; const hub = window.__hubSend = app.ws.send; app.ws.send = (m) => { const o = typeof m === 'string' ? JSON.parse(m) : m; if (!o || o.type !== 'create' || o.hostId !== ${JSON.stringify(AWAY)}) return hub(m);
    const { hostId, endHeld, ...rest } = o; window.__toAway.push([hostId, o.accountId || 'no account', o.heldSid || '-', endHeld || '-'].join()); if (endHeld) return hub(typeof m === 'string' ? JSON.stringify(rest) : rest);
    setTimeout(() => ${relayBroadcastJs(`{ type: 'error', reqId: o.reqId, code: 'held-running', heldSid: 'run-1', heldIn: 'chat', hostId: ${JSON.stringify(AWAY)}, message: 'This conversation still runs on Box H.', i18n: { key: 'This conversation still runs on {machine}, on an account VibeSpace does not know, so nothing was started. Go back into it as it runs, or end it first.', params: { machine: 'Box H' } } }`)}, 50); return true; }; return true; })()`);
  await press(D.S, D.ev, '.chat-account-first');
  const standsBar = await until(() => D.ev(`(() => { const w = ${winSel(SID_RED)}, bar = w && w.element.querySelector('.chat-run-stands'); if (!bar) return null; const f = ${barFacts(SID_RED)}; return { ...f, bars: w.element.querySelectorAll('.chat-resume-bar').length, cost: bar.querySelector('.chat-account-none').textContent, cfg: (app.sidebar.getSessionConfig('claude:' + ${JSON.stringify(SID_RED)}) || {}).account || '' }; })()`), 15000, 150);
  const pStands = await shot(D.S, 'away-stands.png');
  check(`another machine, desk: its own run still stands there ⇒ nothing started and no pick saved; the two ways stand in the bar — 「${standsBar?.btns?.map((b) => b.text).join('」「')}」 — with what an end costs`,
    !!standsBar && standsBar.bars === 1 && standsBar.note.includes('这个对话还在 Box H 上运行') && standsBar.btns.map((b) => b.cls.split(' ')[1]).join() === 'chat-run-back,chat-run-end' && standsBar.btns.every((b) => b.r <= standsBar.vw) && standsBar.btns[1].text.includes(LONG) && standsBar.cost.length > 5 && standsBar.cfg === '' && (await D.ev('window.__creates.length')) === 0, standsBar);
  await press(D.S, D.ev, '.chat-run-end');
  const onIt = await until(() => D.ev(`(() => { const c = window.__creates.find((x) => x.resumeId === ${JSON.stringify(SID_RED)}), a = c && window.__answers.find((x) => x.reqId === c.reqId); return a ? { accountId: c.accountId, type: a.type, cfg: (app.sidebar.getSessionConfig('claude:' + ${JSON.stringify(SID_RED)}) || {}).account || '' } : null; })()`), 30000, 200);
  const keptPick = await until(() => D.ev(`(app.sidebar.getSessionConfig('claude:' + ${JSON.stringify(SID_RED)}) || {}).account === 'subscription'`), 10000, 150), toAway = await D.ev('(app.ws.send = window.__hubSend, window.__toAway)');
  check('another machine, desk: the press sends that machine and that login; the end asked for sends the same start with the run it ends, it starts, and the pick is saved with the conversation', !!onIt && onIt.accountId === 'subscription' && onIt.type === 'created' && keptPick === true && JSON.stringify(toAway) === JSON.stringify([`${AWAY},subscription,-,-`, `${AWAY},subscription,-,run-1`]), { onIt, keptPick, toAway });

  // ════ phone 390 ════
  console.log('── phone 390 ──');
  const Ph = await newPage(390, 844, true, 'zh');
  check('phone: the app is up', !!Ph.ready);
  await Ph.ev(view(SID_PHONE));
  const pbar0 = await until(() => Ph.ev(`(() => { const f = ${barFacts(SID_PHONE)}; return f && !f.account && f.btns.length ? f : null; })()`), 30000);
  check('phone: the Resume bar', !!pbar0, pbar0);
  // THE PHONE'S PAGE HAS THE DESK'S WINDOWS TOO (the layout is the hub's), one of them pressed a moment ago: which Resume button is the first of the page is
  // a matter of when that layout was saved. A tap is at the button of THIS conversation's window, once that button stands under its own point; what the page
  // held is said (`first` = whose button the first of the page is)
  const phoneAt = (sel) => Ph.ev(`(() => { const w = ${winSel(SID_PHONE)}; if (!w) return { win: false }; w.element.classList.add('vs-rad-phone');
    const all = [...document.querySelectorAll(${JSON.stringify(sel)})], e = w.element.querySelector(${JSON.stringify(sel)}), of = (x) => ([...app.wm.windows.values()].find((y) => y.element.contains(x)) || {})._openSpec || {};
    if (e) e.scrollIntoView({ block: 'nearest' }); const q = e && e.getBoundingClientRect(), u = q && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    return { win: true, onShow: app.wm.activeWindowId === w.id, windows: app.wm.windows.size, buttons: all.length, first: all[0] ? (of(all[0]).action || 'no window') + ' ' + String(of(all[0]).backendSessionId || '').slice(-4) : null, own: !!e, under: !u ? null : u === e || e.contains(u) ? 'the button' : u.tagName + ' ' + String(u.className || u.id).slice(0, 60) }; })()`);
  const tapPhone = async (sel) => { const first = await phoneAt(sel), then = first.under === 'the button' ? first : await until(async () => { const f = await phoneAt(sel); return f.under === 'the button' ? f : null; }, 10000, 100);
    console.log(`  [probe] phone tap ${sel}: ${JSON.stringify(first)}${then === first ? '' : ` then ${JSON.stringify(then)}`}`); phoneSaid.push(first.first); return then ? tap(Ph.S, Ph.ev, `.vs-rad-phone ${sel}`) : false; };
  // PLACED (red at will): another Resume button first in the page, as a window of the desk's leaves one — the tap of old goes there, and this conversation says nothing
  await Ph.ev(`(() => { const c = document.createElement('div'); c.className = 'vs-rad-other'; c.style.cssText = 'position:fixed;left:50%;top:50%;opacity:0;z-index:99999'; c.innerHTML = '<button class="chat-resume-btn">x</button>'; document.body.prepend(c); return true; })()`);
  const beside = await phoneAt('.chat-resume-btn'); await tap(Ph.S, Ph.ev, '.chat-resume-btn'); await sleep(1500);
  const unheard = await Ph.ev(`(() => { const f = ${barFacts(SID_PHONE)}; document.querySelectorAll('.vs-rad-other').forEach((c) => c.remove()); return f; })()`);
  check('PLACED (red at will): with another Resume button first in the page, a tap at «the page\'s Resume button» asks this conversation nothing', String(beside.first).startsWith('no window') && beside.own === true && !!unheard && unheard.account === false, { beside, unheard });
  await tapPhone('.chat-resume-btn');
  const pref = await until(() => Ph.ev(`(() => { const f = ${barFacts(SID_PHONE)}; return f && f.account ? f : null; })()`), 15000, 150);
  check(`phone: the refusal in the bar — 「${pref?.note}」`, !!pref && pref.why === 'wiped' && verdictOf(pref.note.includes('Account B')), pref);
  check('phone: both doors ≥ 44 px tall and inside the viewport', !!pref && pref.btns.length === 2 && verdictOf(pref.btns.every((b) => b.h >= 44 && b.l >= 0 && b.r <= pref.vw)), pref?.btns);
  const pPhone = await shot(Ph.S, 'phone.png');
  await tapPhone('.chat-account-switch');
  const ppick = await until(() => Ph.ev(`(() => { const f = ${barFacts(SID_PHONE)}; return f && f.pickOpen ? f : null; })()`), 5000, 100);
  check('phone: the picker opens pre-filled with the pool, its buttons ≥ 44 px inside the viewport', !!ppick && ppick.picked === P && verdictOf(ppick.btns.filter((b) => /chat-account-(go|cancel)/.test(b.cls)).every((b) => b.h >= 44 && b.r <= ppick.vw)), ppick);
  const pPhonePick = await shot(Ph.S, 'phone-picker.png');
  const away1 = await goAway(Ph.ev, SID_PHONE); await until(() => Ph.ev(`(() => { const f = ${barFacts(SID_PHONE)}; return f && !f.account && f.btns.length ? f : null; })()`), 10000, 150);
  await tapPhone('.chat-resume-btn'); const asksP = await awayBar(Ph.ev, SID_PHONE); await answers(Ph.ev, SID_PHONE, THERE_C, { email: LONG }); const longP = await awayBar(Ph.ev, SID_PHONE);
  check('phone, another machine: the same question; both ways on ≥ 44 px and inside the viewport, a long address folded inside its button', away1 === true && !!asksP && !!longP && longP.btns.length === 2 && longP.btns[0].text === ON(LONG) && verdictOf(longP.btns.every((b) => b.h >= 44 && b.l >= 0 && b.r <= longP.vw)), { away1, asksP, longP });
  const pPhoneAway = await shot(Ph.S, 'away-phone.png');
  if (PNG_DIR) console.log('  PNGs:', [pDesk, pDeskPick, pRed, pAway, pStands, pPhone, pPhonePick, pPhoneAway].filter(Boolean).join(' '));
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + (e && e.stack || e));
} finally {
  if (failed) console.error(srvLog.join('').slice(-1500));
  cleanup();
}
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
console.log(failed ? `\n${failed} FAILED` : `\nALL PASS — the phone's taps: the first such button of the page was ${phoneSaid.join(', ') || 'not asked'}`);   // the last line is all a green slow row keeps
process.exit(failed ? 1 : 0);
