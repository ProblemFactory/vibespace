#!/usr/bin/env node
// 「刷新所有活着的会话」 WITH A REAL CHROME (lane refresh-live-sessions, userW's ask inc-mv8jk9wy-35s1; the owner
// 2026-10-15: manual only). HEAVY: a scratch worktree server (private HOME, a fake claude that answers init with the
// conversation it resumes, writes its pid and idles) + headless Chrome clients over raw CDP.
//   desk 1100 (zh) · three conversations resumed live; the third's CLI dies (its window stays: "Session ended.") ⇒ the
//     session list's ⋯ ⇒ its refresh entry (the first of its list-wide actions) ⇒ the confirm names 2 live + 1 open stopped, the note pre-filled in Chinese ⇒
//     确定 ⇒ the toast 「已排给 2 个，跳过 1 个已停止的」; the strip above the composer shows the note on the 2 live
//     windows (Details = its words), none on the stopped one; the stash file holds ONE note each under the 2 live
//     conversations and nothing under the stopped one; no create / input / kill frame left the page, no ledger row
//   phone 390 (zh) · a second client: the same strip on its own view of a live conversation (the existing broadcast);
//     the ⋯ from the drawer ⇒ the confirm (its buttons ≥ 44 px, inside the viewport) ⇒ an edited note ⇒ it REPLACES
//     the waiting one (one per conversation, the new words) — the desk strip still counts one
//   the still press (B-8b8c, lane dialog-press) · every press goes through THE still door (scripts/scratch.mjs stillPresser:
//     the target still — same rect on two looks, nothing running that moves it — then where it landed is checked). The leg: the
//     list unfolded ⇒ the form opened mid-slide (#main-wrapper's margin-left transition, slowed to a tenth by CDP
//     Animation.setPlaybackRate — the page's own, no load) ⇒ 确定 rides the workspace; RED CONTROL a press aimed where 确定 WAS
//     is a named miss; RED CONTROL the ungated door presses while it moves; the still door waits it out and lands on 确定
// PNGs: $VIBESPACE_RLS_PNG_DIR/{desk-menu,desk-dialog,desk-strip,desk-toast,phone-menu,phone-dialog,phone-strip}.png
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, stillPresser, stillLookSource, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts, and the name of the run's own socket folder
import { holdGroup, endGroup, endId } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the starts' own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-refresh-note-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 250) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const PNG_DIR = process.env.VIBESPACE_RLS_PNG_DIR || null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const wt = scratch('rls-chrome');
const fakeHome = scratchHome('rls-home', fs);
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const NOW = Date.now(), DAY = 86400e3;
const SIDS = [fixtureSid('afe001'), fixtureSid('afe002'), fixtureSid('afe003')]; // minted before the worktree: a bad id must not strand it
const NAMES = ['Planner', 'Writer', 'Reviewer'];
const NOTE_ZH = '共享的 skills / 上下文已更新：请重新读取你用到的 skill 和 CLAUDE.md，再继续。';

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// THE FAKE CLAUDE: answers init with the id it was asked to resume, writes its own stat line (its pid AND its start: the test ends ONE
// of them by both), idles
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
const PIDS = path.join(fakeHome, 'fake-pids'); fs.mkdirSync(PIDS, { recursive: true });
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
[ -n "$sid" ] && cat /proc/$$/stat > ${JSON.stringify(PIDS)}/"$sid"
case " $* " in *" --output-format "*) sleep 1; printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$sid" "$PWD";; esac
exec sleep 600
`, { mode: 0o755 });

const CWD = path.join(fakeHome, 'work', 'skills-demo'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const rec = (sid, i, role, text) => JSON.stringify(role === 'user'
  ? { type: 'user', uuid: `u-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: `a-${sid.slice(-4)}-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 } } });
SIDS.forEach((sid, k) => fs.writeFileSync(path.join(projDir, sid + '.jsonl'), [rec(sid, 1, 'user', `${NAMES[k]}: use the release-notes skill on this week's changes`), rec(sid, 2, 'assistant', 'Drafted the notes with the skill as it was this morning.')].join('\n') + '\n'));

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
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${scratch('rls-client')}`, 'about:blank'], { stdio: 'ignore', detached: true, env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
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
const stashFile = path.join(wt, 'data', 'msg-stash.json');
const refreshNotes = (file = stashFile) => { let j = {}; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { } const q = j.stash || j; const out = {}; for (const sid of SIDS) out[sid] = (Array.isArray(q[sid]) ? q[sid] : []).filter((e) => e && e.fromName === 'VibeSpace refresh').map((e) => e.text); return out; };
// 主开发 r15499: A REPLACING PRESS WRITES TWICE — the new note first, waited for; the old one's leave is HANDED to the store writer (a kill between
// them delivers again: a duplicate, never a loss) — so at the toast the file may hold both for the press's last conversation. The FACT is
// waited for, bounded: one note each, this very text; → what the file held at the last look, `one` = that look found the fact
const oneEach = async (text, { file = stashFile, ms = 10000 } = {}) => { let notes = null; const one = () => { notes = refreshNotes(file); return [SIDS[0], SIDS[1]].every((sid) => notes[sid].length === 1 && notes[sid][0] === text); }; const held = (await until(one, ms, 50)) === true; return { one: held, notes }; };

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch server answers (private HOME + runtime dir)', up === 'up', srvLog.join('').slice(-600));
  if (up !== 'up') throw new Error('no server');

  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  const pageErrors = [];
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  // the page's ws frames that could start / feed / end a turn, and every toast as it appears
  const SPY = `(() => { window.__frames = []; window.__toasts = []; window.__clicks = []; window.__fetches = []; const __f = window.fetch.bind(window); window.fetch = (u, o) => { const e = { u: String(u).slice(0, 60), m: (o && o.method) || 'GET', t0: Date.now() }; if (/refresh-note/.test(e.u)) window.__fetches.push(e); return __f(u, o).then((r) => { e.st = r.status; e.ms = Date.now() - e.t0; return r; }, (err) => { e.err = String(err).slice(0, 80); throw err; }); }; document.addEventListener('click', (e) => { const t = e.target; window.__clicks.push((t && (t.id || t.className || t.tagName)) + ''); }, true); window.__toastTexts = () => [...window.__toasts, ...document.querySelectorAll('.global-toast')].map((n) => ((n.querySelector && n.querySelector('.global-toast-body')) || n).textContent || '');
    const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || app.ws.__spied) return; app.ws.__spied = true; clearInterval(iv);
      const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && /^(create|input|chat-input|send|kill|interrupt)$/.test(o.type)) window.__frames.push(o.type); } catch {} return s(m); }; }, 50);
    const mo = new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts.push(n); });
    let tries = 0; const watch = () => { const root = document.documentElement; if (root) mo.observe(root, { childList: true, subtree: true }); else if (++tries < 500) setTimeout(watch, 10); }; watch(); })();`;   // .371 (int361): a frame's script can run before its root exists — observe once it does, so a real «Uncaught» shows as itself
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
    const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.ws.__spied && app.sidebar) && !document.getElementById('loading-screen')"), 60000, 300);
    return { S, ev, ready };
  }
  const shot = async (S, f, clip) => { if (!PNG_DIR) return null; const r = await S('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); if (!r.result) return null; fs.mkdirSync(PNG_DIR, { recursive: true }); const out = path.join(PNG_DIR, f); fs.writeFileSync(out, Buffer.from(r.result.data, 'base64')); return out; };
  // B-8b8c (lane dialog-press — MEASURED with this suite's own road: the desk 确定 was read while #main-wrapper's 0.2 s
  // margin-left slide, started by the suite's own sidebar.toggle(true), carried the whole workspace under the form; the press
  // landed on 取消 — the .390 mirror's row — or the footer — the .373 row): EVERY press of this suite goes through THE still
  // door (scripts/scratch.mjs stillPresser): the target at its own point, enabled, the same rect on two looks a frame apart,
  // nothing running that can move it (on it or an ancestor) — then it CHECKS WHERE IT LANDED; a miss is named, never silent.
  const doorOf = (S, ev) => stillPresser({ evalJs: ev, cdp: S });
  const pressUncovered = async (S, ev, sel) => {
    const door = doorOf(S, ev); const ok = await door(sel); const l = door.last || {}, k = l.look || {};
    return { ok, waitedMs: l.waitedMs, looks: l.looks, verdict: l.verdict, found: !!k.found, disabled: !!k.disabled, cover: { tag: k.under || null, cls: '', text: '' }, movers: k.movers || [], landed: l.landed, seen: l.seen,
      ...(ok ? {} : { dialog: await ev(`(() => { const o = document.getElementById('refresh-live-dialog'); return o ? { open: true, shown: o.offsetParent !== null, rect: o.getBoundingClientRect().toJSON() } : { open: false }; })()`) }) };
  };
  const press = async (S, ev, sel) => doorOf(S, ev)(sel);
  const tap = async (S, ev, sel) => doorOf(S, ev)(sel, { touch: true });
  const MENU_ITEM = `JS:[...document.querySelectorAll('.context-menu-item')].find((n) => ${zhLike('Refresh all live sessions')}.test(n.textContent))`;
  const winOf = (sid) => `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.backendSessionId === ${JSON.stringify(sid)})`;
  const stripOf = (sid) => `(() => { const w = ${winOf(sid)}; if (!w) return { win: false }; const el = w.element.querySelector('.chat-stash-strip'); const v = app.sessions.get(w.id);
    return { win: true, readOnly: !!(v && v._readOnly), shown: !!el && !el.hidden, head: el ? (el.querySelector('.chat-stash-head') || {}).textContent || '' : '', parts: el ? (el.querySelector('.chat-stash-parts') || {}).textContent || '' : '',
      rows: el ? [...el.querySelectorAll('.chat-stash-row')].map((r) => r.textContent) : [], detailsOpen: !!el && !!el.querySelector('.chat-stash-list') && !el.querySelector('.chat-stash-list').hidden }; })()`;
  const dialogFacts = `(() => { const o = document.getElementById('refresh-live-dialog'); if (!o) return null; const d = o.querySelector('.dialog'); const q = d.getBoundingClientRect();
    const btns = [...o.querySelectorAll('.dialog-footer button')].map((b) => { const r = b.getBoundingClientRect(); return { text: b.textContent, disabled: b.disabled, h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right) }; });
    return { title: (o.querySelector('.dialog-header h3') || {}).textContent, count: (o.querySelector('.refresh-live-count') || {}).textContent || '', skip: (o.querySelector('.refresh-live-skip') || {}).textContent || '', note: (o.querySelector('textarea') || {}).value, chars: (o.querySelector('.refresh-live-chars') || {}).textContent || '', btns, rect: { x: Math.max(0, q.left), y: Math.max(0, q.top), width: Math.min(innerWidth, q.width), height: Math.min(innerHeight, q.height) }, vw: innerWidth }; })()`;

  // ════ desk 1100 ════
  console.log('── desk 1100 (zh) ──');
  const D = await newPage(1100, 800, false, 'zh');
  check('desk: the app is up', !!D.ready);
  for (let k = 0; k < 3; k++) await D.ev(`(app.createSession({ cwd: ${JSON.stringify(CWD)}, name: ${JSON.stringify(NAMES[k])}, resumeId: ${JSON.stringify(SIDS[k])}, mode: 'chat', backend: 'claude' }), true)`);
  const live3 = await until(() => D.ev(`(() => { const ids = (app.sidebar._webuiSessions || []).map((s) => s.backendSessionId); return ${JSON.stringify(SIDS)}.every((x) => ids.includes(x)) ? ids : null; })()`), 60000, 300);
  check('desk: three conversations resumed — all three live on the server', !!live3, live3);
  const own = (line) => { const rest = line.slice(line.lastIndexOf(')') + 2).split(' '); return /^\d+ \(/.test(line) && /^\d+$/.test(rest[19] || '') ? { pid: Number(line.split(' ')[0]), starttime: rest[19] } : null; };
  const third = await until(() => { try { return own(fs.readFileSync(path.join(PIDS, SIDS[2]), 'utf8').trim()); } catch { return null; } }, 10000, 100);
  { const r = endId(third, 'SIGTERM'); if (!r.ok) check(`END NOT SENT: SIGTERM to the third conversation's CLI — ${r.why}`, false, r); }   // the scene's own subject
  const stopped = await until(() => D.ev(`(() => { const f = ${stripOf(SIDS[2])}; const ids = (app.sidebar._webuiSessions || []).map((s) => s.backendSessionId); return f.win && f.readOnly && !ids.includes(${JSON.stringify(SIDS[2])}) ? f : null; })()`), 30000, 250);
  check('desk: the third conversation\'s CLI died — its window stays, read-only ("Session ended."), gone from the live list', !!stopped, await D.ev(stripOf(SIDS[2])));
  await D.ev('(window.__frames.length = 0, window.__toasts.length = 0, true)');
  // the door: the session list's ⋯ (its list-wide actions) — the refresh entry first; the list is folded on the rail after the
  // windows opened, so its rail button (Folders) unfolds it first, as a person would
  await D.ev('(app.sidebar.toggle(true), true)');
  await until(() => D.ev("document.getElementById('session-list-menu')?.offsetParent ? true : null"), 5000, 100);
  const btn = await D.ev(`(() => { const b = document.getElementById('session-list-menu'); if (!b) return null; const q = b.getBoundingClientRect(); return { shown: b.offsetParent !== null, svg: !!b.querySelector('svg'), title: b.title, w: Math.round(q.width), row: b.parentElement.id }; })()`);
  check(`desk: the ⋯ sits in the session list's own header row, an SVG icon, titled 「${btn?.title}」`, !!btn && gateOf(btn.shown) && gateOf(btn.svg) && btn.row === 'session-filter-row' && btn.title === zhSays('Session list actions'), btn);
  await press(D.S, D.ev, '#session-list-menu');
  const menu = await until(() => D.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].pop(); if (!m) return null; return [...m.querySelectorAll('.context-menu-item')].map((n) => ({ text: n.textContent.trim(), svg: !!n.querySelector('svg') })); })()`), 5000, 100);
  // lane auto-resume-bulk (.349): the ⋯ also holds the two bulk auto-resume acts now — the refresh entry stays FIRST
  check(`desk: the menu's FIRST entry is 「${menu?.[0]?.text}」 with its SVG icon (the list-wide actions: refresh + the bulk auto-resume acts)`, !!menu && menu.length === 4 && menu[0].text === zhSays('Refresh all live sessions…') && gateOf(menu.every((x) => x.svg)) && verdictOf(menu[1].text === zhSays('Turn auto-continue on for every session')), menu);
  const sideRect = await D.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].pop(); const s = document.getElementById('sidebar').getBoundingClientRect(); const q = m.getBoundingClientRect(); return { x: 0, y: 0, width: Math.min(innerWidth, Math.max(s.right, q.right) + 12), height: Math.min(innerHeight, Math.max(q.bottom + 40, 260)) }; })()`);
  const pMenu = await shot(D.S, 'desk-menu.png', sideRect);
  await press(D.S, D.ev, MENU_ITEM);
  const dlg = await until(() => D.ev(dialogFacts), 5000, 100);
  check(`desk: the confirm — 「${dlg?.count}」`, !!dlg && dlg.title === zhSays('Refresh all live sessions') && dlg.count === zhSays('{n} live session(s) will be reminded (on their next turn — no wake, no charge)', { n: 2 }), dlg);
  check(`desk: …the stopped one named — 「${dlg?.skip}」; the note pre-filled in Chinese, editable (${dlg?.chars})`, !!dlg && dlg.skip === zhSays('{n} open session(s) that stopped or are read-only will be skipped', { n: 1 }) && dlg.note === NOTE_ZH && dlg.chars === `${[...NOTE_ZH].length} / 2000` && dlg.btns.map((b) => b.text).join('|') === `取消|${zhSays('Remind the live sessions (next turn)')}` /* lane ui-plain-words sidebar-sessions-14: the press says what it does */ && !dlg.btns[1].disabled, dlg);
  const pDialog = await shot(D.S, 'desk-dialog.png', dlg && { x: Math.max(0, dlg.rect.x - 16), y: Math.max(0, dlg.rect.y - 16), width: Math.min(1100, dlg.rect.width + 32), height: Math.min(800, dlg.rect.height + 32) });
  // an emptied note cannot be confirmed (said inline); the words back ⇒ 确定
  await D.ev(`(() => { const t = document.querySelector('#refresh-live-dialog textarea'); t.value = '  '; t.dispatchEvent(new Event('input')); return true; })()`);
  const emptied = await D.ev(`(() => { const o = document.getElementById('refresh-live-dialog'); return { ok: o.querySelector('.btn-create').disabled, err: o.querySelector('.refresh-live-error').textContent }; })()`);
  check(`desk: an emptied note — 确定 disabled, said inline 「${emptied?.err}」`, !!emptied && emptied.ok === true && emptied.err === '请先写提醒内容', emptied);
  await D.ev(`(() => { const t = document.querySelector('#refresh-live-dialog textarea'); t.value = ${JSON.stringify(NOTE_ZH)}; t.dispatchEvent(new Event('input')); return true; })()`);
  const deskOk = await pressUncovered(D.S, D.ev, '#refresh-live-dialog .btn-create');
  check(`desk: 确定 is pressed STILL and lands on 确定 (waited ${deskOk.waitedMs} ms, ${deskOk.looks} looks)${deskOk.ok ? '' : ` — NOT pressed: ${deskOk.found === false ? 'no button' : deskOk.disabled ? 'disabled' : deskOk.landed ? `MISSED — ${deskOk.landed.why}` : `${deskOk.verdict} (under its point: ${deskOk.cover?.tag}${deskOk.movers?.length ? `; moving: ${deskOk.movers.join(', ')}` : ''})`}`}`, verdictOf(deskOk.ok), deskOk);
  const toast = await until(() => D.ev(`(() => { const t = window.__toastTexts().find((x) => /已排给/.test(x)); return t && !document.getElementById('refresh-live-dialog') ? t : null; })()`), 10000, 150);
  check(`desk: 确定 ⇒ the dialog closes, the toast 「${toast}」`, toast === '已排给 2 个，跳过 1 个已停止的', { toast, all: await D.ev('window.__toastTexts()'), pageErrors, // .371: on a red, WHERE it stopped — the last clicks, the refresh-note request (status, ms) or none, the dialog's state
    after: await D.ev(`(() => { const o = document.getElementById('refresh-live-dialog'); const b = o && o.querySelector('.btn-create'); return { clicks: window.__clicks.slice(-6), fetches: window.__fetches, dialog: !!o, okDisabled: b ? b.disabled : null, err: o ? (o.querySelector('.refresh-live-error') || {}).textContent : null }; })()`) });
  const pToast = await shot(D.S, 'desk-toast.png');
  const notes1 = refreshNotes();
  check('desk: the stash holds ONE note each under the 2 live conversations, none under the stopped one', notes1[SIDS[0]].length === 1 && notes1[SIDS[1]].length === 1 && notes1[SIDS[0]][0] === NOTE_ZH && notes1[SIDS[2]].length === 0, notes1);
  check('desk: no create / input / kill frame left the page (never a wake — the note waits for the next turn)', (await D.ev('window.__frames.length')) === 0, await D.ev('window.__frames'));
  check('desk: the server says it: 2 queued, 1 skipped, no spend path', gateOf(srvLog.join('').includes('[stash] refresh note queued for 2 live conversation(s) (0 replaced, 1 skipped, 0 failed)')) && !/\[spend\][^\n]*refresh/i.test(srvLog.join('')), srvLog.join('').split('\n').filter((l) => /refresh|spend/.test(l)).slice(-6));
  const strips = await until(() => D.ev(`(() => { const a = ${stripOf(SIDS[0])}, b = ${stripOf(SIDS[1])}, c = ${stripOf(SIDS[2])}; return a.shown && b.shown ? { a, b, c } : null; })()`), 10000, 150);
  check(`desk: the strip above the composer on BOTH live windows — 「${strips?.a?.head}${strips?.a?.parts}」`, !!strips && strips.a.head === zhSays('1 notice is waiting for this agent’s next turn') && gateOf(/VibeSpace 通知/.test(strips.a.parts)) && verdictOf(strips.b.shown), strips);
  check('desk: …and none on the stopped window', !!strips && gateOf(strips.c.win) && !strips.c.shown, strips?.c);
  const winRect = (sid) => D.ev(`(() => { const q = ${winOf(sid)}.element.getBoundingClientRect(); const x = Math.max(0, q.left), y = Math.max(0, q.top); return { x, y, width: Math.min(innerWidth - x, q.width), height: Math.min(innerHeight - y, q.height) }; })()`);
  await D.ev(`(() => { const w = ${winOf(SIDS[0])}; app.wm.focusWindow ? app.wm.focusWindow(w.id) : null; const b = w.element.querySelector('.chat-stash-more'); b && b.click(); return true; })()`);
  const det = await until(() => D.ev(`(() => { const f = ${stripOf(SIDS[0])}; return f.detailsOpen && f.rows.length ? f : null; })()`), 5000, 100);
  check(`desk: Details — the note as the session will read it: 「${det?.rows?.[0]}」`, !!det && det.rows.length === 1 && det.rows[0] === `一条 VibeSpace 通知 · ${NOTE_ZH}`, det);
  const pStrip = await shot(D.S, 'desk-strip.png', await winRect(SIDS[0]));

  // ════ B-8b8c — THE STILL PRESS: a form in a SLIDING workspace (lane dialog-press) ════
  // The slide is the page's own (the list unfolded ⇒ #main-wrapper's margin-left transition), made LONG — CDP
  // Animation.setPlaybackRate 0.1: a tenth of its speed, no load on the box — so the leg is deterministic: the form stands in a
  // sliding workspace; a press aimed where 确定 WAS lands elsewhere and the door names it (RED control); the ungated door presses
  // while it still moves (RED control — the gate is what waits); the still door waits the slide out and lands on 确定.
  console.log('── the still press (B-8b8c): a form in a sliding workspace ──');
  const OK_SEL = '#refresh-live-dialog .btn-create';
  const DOOR = doorOf(D.S, D.ev);
  const settled = () => until(() => D.ev("(() => { const mw = document.getElementById('main-wrapper'); return mw && mw.getAnimations().length === 0 ? true : null; })()"), 10000, 100);
  const slideOpen = async () => {   // the list folded and still ⇒ unfolded (the slide starts) ⇒ ⋯ ⇒ the item ⇒ the form, mid-slide
    await D.ev("(() => { const o = document.getElementById('refresh-live-dialog'); if (o) o.querySelector('.btn-cancel')?.click(); return true; })()");
    await D.ev('(app.sidebar.toggle(false), true)'); await settled();
    await D.ev('(app.sidebar.toggle(true), true)');
    await until(() => D.ev("document.getElementById('session-list-menu')?.offsetParent ? true : null"), 5000, 30);
    await D.ev("(document.getElementById('session-list-menu').click(), true)");
    await until(() => D.ev(`(() => { const it = ${MENU_ITEM.slice(3)}; if (!it) return null; it.click(); return true; })()`), 5000, 30);
    return until(() => D.ev(`(() => { const o = document.getElementById('refresh-live-dialog'); const mw = document.getElementById('main-wrapper'); return o && o.querySelector('.btn-create') ? { sliding: mw.getAnimations().map((x) => x.transitionProperty).join(',') } : null; })()`), 5000, 30);
  };
  // EACH RED CONTROL LEAVES THE FORM AS IT FOUND IT (主开发 2026-11-18 20:38Z, B-2481 — the hosted shard s3c, red on BOTH tries at the
  // release's bytes, run 44383892468): control ③'s ungated press can LAND on 确定 (its log names no miss, unlike ②'s) — a real
  // confirm. On a slow runner its answer is still out when the real leg opens its form: the form disables 取消 while it posts, so
  // slideOpen's cancel did nothing, the menu RAISED that same singleton form, and the still door waited on its disabled 确定 until the
  // late answer removed it («gone after 5025 ms … found false») — the toast was the control's (try 2: after ④ cleared the list, so its
  // leg passed by accident; try 1: before, so null). Each control's press is now waited OUT — the form gone with its answer, or
  // standing with nothing in flight — and what it left is closed, a counted step
  const leaveAsFound = async (label) => {
    const out = await until(() => D.ev(`(() => { const o = document.getElementById('refresh-live-dialog'); if (!o) return { open: false }; const b = o.querySelector('.btn-create'), c = o.querySelector('.btn-cancel'); return b && c && !b.disabled && !c.disabled ? { open: true } : null; })()`), 15000, 100);
    if (out && out.open) await D.ev("(document.querySelector('#refresh-live-dialog .btn-cancel')?.click(), true)");
    const gone = await until(() => D.ev("document.getElementById('refresh-live-dialog') ? null : true"), 5000, 50);
    check(`still: ${label} leaves the form as it found it — its press waited out (the form ${out && out.open ? 'standing, nothing in flight' : 'gone with its answer'}) and nothing of it left open`, !!out && gone === true, { out, gone });
  };
  await D.S('Animation.enable'); await D.S('Animation.setPlaybackRate', { playbackRate: 0.1 });
  try {
    // ① the form opened mid-slide: 确定 rides the workspace
    const o1 = await slideOpen();
    const look0 = await D.ev(stillLookSource(OK_SEL));
    check(`still: the form stands in a SLIDING workspace — 确定 under its point, moving: ${(look0?.movers || []).join(', ')}`, !!o1 && !!look0 && gateOf(look0.found) && gateOf(look0.hits) && verdictOf((look0.movers || []).some((m) => /^margin-left@div#main-wrapper/.test(m))), { o1, look0 });
    // ② RED CONTROL — a press aimed where 确定 WAS (it presses once the button's LEFT edge has slid 20 px past that point — whatever its
    //   label's width; lane ui-plain-words pick 5 gave it a doing word, «提醒 N 个会话（下一轮）», wider than 2 × 60 px): a named miss
    const red1 = await DOOR(OK_SEL, { gate: false, aim: async (look) => { await until(() => D.ev(`(() => { const e = document.querySelector(${JSON.stringify(OK_SEL)}); if (!e) return null; const q = e.getBoundingClientRect(); return q.left - ${look.x} >= 20 ? true : null; })()`), 4000, 20); return { x: look.x, y: look.y }; } });
    check(`still: RED CONTROL — a press aimed where 确定 WAS (it slid wholly past that point since) is a named miss: «${DOOR.last?.landed?.why}»`, red1 === false && !!DOOR.last?.landed && !DOOR.last.landed.ok, DOOR.last);
    await leaveAsFound('RED CONTROL ②');
    // ③ RED CONTROL — the door WITHOUT its still gate presses while the workspace still moves (the gate is what waits)
    await slideOpen();
    const red2 = await DOOR(OK_SEL, { gate: false });
    const red2Look = DOOR.last && DOOR.last.look;
    check(`still: RED CONTROL — the ungated door presses at once, while 确定 still moves (moving at its press: ${(red2Look?.movers || []).join(', ') || 'nothing'})`, !!red2Look && (red2Look.movers || []).length > 0, { red2, last: DOOR.last });
    await leaveAsFound('RED CONTROL ③');
    // ④ THE STILL DOOR — it waits the slide out, then presses 确定 once; it lands; the dialog closes with the toast
    const o4 = await slideOpen();
    const stand4 = await D.ev(`(() => { const o = document.getElementById('refresh-live-dialog'); const b = o && o.querySelector('.btn-create'), c = o && o.querySelector('.btn-cancel'); return !!b && !b.disabled && !!c && !c.disabled; })()`);
    check('still: the real leg\'s form is OPEN and STANDING before its press — a fresh form, 确定 and 取消 enabled (nothing of the controls in flight)', !!o4 && stand4 === true, { o4, stand4 });
    await D.ev('(window.__toasts.length = 0, true)');
    const good = await DOOR(OK_SEL);
    const g = DOOR.last || {};
    check(`still: THE STILL DOOR waits the slide out (${g.waitedMs} ms, ${g.looks} looks) and presses 确定 when nothing moves it — it lands on 确定${g.landed && !g.landed.ok ? ` — MISSED: ${g.landed.why}` : ''}`, good === true && !!g.look && (g.look.movers || []).length === 0 && gateOf(g.landed) && gateOf(g.landed.ok) && g.waitedMs >= 500, g);
    const toast3 = await until(() => D.ev(`(() => { const t = window.__toastTexts().find((x) => /已排给/.test(x)); return t && !document.getElementById('refresh-live-dialog') ? t : null; })()`), 10000, 150);
    check(`still: …the dialog closes with the toast 「${toast3}」`, toast3 === '已排给 2 个，跳过 1 个已停止的', { toast3, all: await D.ev('window.__toastTexts()') });
  } finally {
    await D.S('Animation.setPlaybackRate', { playbackRate: 1 }); await D.S('Animation.disable');
    await D.ev("(() => { const o = document.getElementById('refresh-live-dialog'); if (o) o.querySelector('.btn-cancel')?.click(); return true; })()");
  }

  // ════ phone 390 — a second client ════
  console.log('── phone 390 (zh), a second client ──');
  const Ph = await newPage(390, 844, true, 'zh');
  check('phone: the app is up', !!Ph.ready);
  const w1 = await Ph.ev(`((app.sidebar._webuiSessions || []).find((s) => s.backendSessionId === ${JSON.stringify(SIDS[0])}) || {}).id || null`);
  await Ph.ev(`(app.attachSession(${JSON.stringify(w1)}, ${JSON.stringify(NAMES[0])}, ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude', backendSessionId: ${JSON.stringify(SIDS[0])} }), true)`);
  const pstrip = await until(() => Ph.ev(`(() => { const f = ${stripOf(SIDS[0])}; return f.shown ? f : null; })()`), 20000, 200);
  check(`phone: its own view of the live conversation shows the SAME note waiting — 「${pstrip?.head}」 (the existing broadcast)`, !!pstrip && pstrip.head === zhSays('1 notice is waiting for this agent’s next turn'), pstrip);
  await Ph.ev(`(() => { const w = ${winOf(SIDS[0])}; const b = w.element.querySelector('.chat-stash-more'); b && b.click(); return true; })()`);
  await until(() => Ph.ev(`(${stripOf(SIDS[0])}).detailsOpen`), 3000, 100);
  const pPhoneStrip = await shot(Ph.S, 'phone-strip.png');
  await Ph.ev('(app.sidebar.toggle(true), true)');
  const pbtn = await until(() => Ph.ev(`(() => { const b = document.getElementById('session-list-menu'); if (!b || b.offsetParent === null) return null; const q = b.getBoundingClientRect(); return q.width > 0 && q.right <= innerWidth ? { w: Math.round(q.width), h: Math.round(q.height) } : null; })()`), 5000, 150);
  check('phone: the ⋯ is in the drawer\'s list header, inside the viewport', !!pbtn, pbtn);
  // the drawer slides in: tap once its header stops moving (a tap mid-slide lands where the button WAS)
  let lastX = null;
  await until(async () => { const x = await Ph.ev("Math.round(document.getElementById('session-list-menu').getBoundingClientRect().left)"); const still = x === lastX; lastX = x; return still; }, 5000, 120);
  await tap(Ph.S, Ph.ev, '#session-list-menu');
  const pmenu = await until(() => Ph.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].pop(); return m ? [...m.querySelectorAll('.context-menu-item')].map((n) => n.textContent.trim()) : null; })()`), 5000, 100);
  check('phone: the same entries, the refresh first', !!pmenu && pmenu.length === 4 && pmenu[0] === zhSays('Refresh all live sessions…'), { pmenu, clicks: await Ph.ev('window.__clicks.slice(-5)'), at: await Ph.ev(`(() => { const b = document.getElementById('session-list-menu').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return e ? (e.id || e.className || e.tagName) + '' : null; })()`) });
  const pPhoneMenu = await shot(Ph.S, 'phone-menu.png');
  await tap(Ph.S, Ph.ev, MENU_ITEM);
  const pdlg = await until(() => Ph.ev(dialogFacts), 5000, 100);
  // r9348 (主开发): THE WINDOWS ARE ONE WORKSPACE — every client restores and syncs the same membership, and a stopped conversation's
  // window comes back on each as a read-only view with Resume; the phone truly holds the desk's stopped window. The skip is judged
  // against what the PHONE's own window manager holds, the rows the product reads (src/lib/refresh-live.js refreshRows: a history
  // view, or an attached window gone read-only) — never «none» by assumption
  const stoppedHere = `[...app.wm.windows.values()].filter((w) => { const s = w && w._openSpec; const cid = s && (s.backendSessionId || s.claudeSessionId); if (!cid) return false; if (s.action === 'viewSession') return true; const v = app.sessions && app.sessions.get(w.id); return s.action === 'attachSession' && !!(v && v._readOnly); }).length`;
  const pStopped = Number(await Ph.ev(stoppedHere)) || 0;
  const skipWords = (m) => (m ? zhSays('{n} open session(s) that stopped or are read-only will be skipped', { n: m }) : '');
  check(`phone: the confirm — 「${pdlg?.count}」, the skip named as the phone's OWN window manager holds it (${pStopped} open stopped / read-only: 「${pdlg?.skip}」)`, !!pdlg && pdlg.count === zhSays('{n} live session(s) will be reminded (on their next turn — no wake, no charge)', { n: 2 }) && pdlg.skip === skipWords(pStopped) && pdlg.note === NOTE_ZH, { pdlg, pStopped });
  check('phone: 取消 / 确定 ≥ 44 px tall and inside the viewport', !!pdlg && pdlg.btns.length === 2 && verdictOf(pdlg.btns.every((b) => b.h >= 44 && b.l >= 0 && b.r <= pdlg.vw)), pdlg?.btns);
  const NOTE2 = NOTE_ZH + '（第二次：release-notes skill 改了模板）';
  await Ph.ev(`(() => { const t = document.querySelector('#refresh-live-dialog textarea'); t.value = ${JSON.stringify(NOTE2)}; t.dispatchEvent(new Event('input')); return true; })()`);
  const pPhoneDialog = await shot(Ph.S, 'phone-dialog.png');
  await tap(Ph.S, Ph.ev, '#refresh-live-dialog .btn-create');
  const ptoast = await until(() => Ph.ev(`window.__toastTexts().find((x) => /已排给/.test(x)) || null`), 10000, 150);
  check(`phone: the toast 「${ptoast}」 (the phone's ${pStopped} skipped)`, ptoast === (pStopped ? `已排给 2 个，跳过 ${pStopped} 个已停止的` : zhSays('Queued for {n} live session(s) — on their next turn', { n: 2 })), { ptoast, pStopped });
  const second = await oneEach(NOTE2), notes2 = second.notes;
  check('a second press REPLACES the waiting note — still ONE per live conversation, the edited words', gateOf(second.one) && notes2[SIDS[0]].length === 1 && notes2[SIDS[1]].length === 1 && notes2[SIDS[0]][0] === NOTE2 && notes2[SIDS[2]].length === 0 && verdictOf(srvLog.join('').includes(`(2 replaced, ${pStopped} skipped, 0 failed)`)), { notes2, pStopped });
  {
    // RED CONTROL: the wait hides no note that is truly doubled — this very file with the first press's note put back beside the new one
    const doubled = path.join(fakeHome, 'doubled-stash.json'), j = JSON.parse(fs.readFileSync(stashFile, 'utf8')), q = (j.stash || j)[SIDS[1]] || [];
    const now = q.find((e) => e && e.fromName === 'VibeSpace refresh'); q.unshift({ ...now, text: NOTE_ZH }); fs.writeFileSync(doubled, JSON.stringify(j));
    const red = await oneEach(NOTE2, { file: doubled, ms: 1000 });
    check('RED CONTROL — the old note left standing beside the new one for good: the same wait ends without «one each»', red.one === false && red.notes[SIDS[0]].length === 1 && red.notes[SIDS[1]].join('|') === [NOTE_ZH, NOTE2].join('|'), red.notes);
  }
  const deskAfter = await until(() => D.ev(`(() => { const f = ${stripOf(SIDS[0])}; return f.rows.some((r) => r.includes('第二次')) ? f : null; })()`), 10000, 150);
  check('desk (the first client): its strip still counts ONE, now the edited note', !!deskAfter && deskAfter.head === zhSays('1 notice is waiting for this agent’s next turn') && deskAfter.rows.length === 1, deskAfter || await D.ev(stripOf(SIDS[0])));
  // THE OLD CASE KEPT ALIVE where it can still be formed (r9348): the phone closes the stopped window it holds (the shared workspace's
  // own close) — then a phone with NO stopped window open says NOTHING skipped. Its RED: the same «nothing skipped» read on the
  // confirm above, while that window was open, names the skip
  if (pStopped > 0) {
    await Ph.ev(`(() => { for (const [id, w] of [...app.wm.windows]) { const s = w && w._openSpec; const v = app.sessions && app.sessions.get(id); if (s && (s.action === 'viewSession' || (s.action === 'attachSession' && v && v._readOnly))) app.wm.closeWindow(id); } return true; })()`);
    const none = await until(async () => ((Number(await Ph.ev(stoppedHere)) || 0) === 0 ? true : null), 5000, 100);
    await Ph.ev('(app.sidebar.toggle(true), true)');
    let lastX2 = null;
    await until(async () => { const x = await Ph.ev("Math.round(document.getElementById('session-list-menu').getBoundingClientRect().left)"); const still = x === lastX2; lastX2 = x; return still; }, 5000, 120);
    await tap(Ph.S, Ph.ev, '#session-list-menu');
    await until(() => Ph.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].pop(); return m ? true : null; })()`), 5000, 100);
    await tap(Ph.S, Ph.ev, MENU_ITEM);
    const pdlg0 = await until(() => Ph.ev(dialogFacts), 5000, 100);
    check('phone: with NO stopped window open on it (closed there), the confirm names NOTHING skipped — the old case, formed', gateOf(none) && !!pdlg0 && pdlg0.count === zhSays('{n} live session(s) will be reminded (on their next turn — no wake, no charge)', { n: 2 }) && pdlg0.skip === '', { none, pdlg0 });
    check('phone: RED CONTROL — the same «nothing skipped» read on the confirm while the stopped window was open names the skip', !!pdlg && pdlg.skip !== '', pdlg && pdlg.skip);
    if (pdlg0) await tap(Ph.S, Ph.ev, '#refresh-live-dialog .btn-cancel');
    await until(() => Ph.ev("document.getElementById('refresh-live-dialog') ? null : true"), 5000, 100);
  } else console.log('  · phone: no stopped window open on the phone at its confirm — the old case read as is (nothing skipped); its close-and-read leg not formed');
  if (PNG_DIR) console.log('  PNGs:', [pMenu, pDialog, pToast, pStrip, pPhoneStrip, pPhoneMenu, pPhoneDialog].filter(Boolean).join(' '));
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
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
