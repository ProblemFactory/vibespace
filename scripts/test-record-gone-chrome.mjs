#!/usr/bin/env node
// test-record-gone-chrome — HEAVY (a real hub in a tree of its own, the real page in Chrome; no program is started): A CONVERSATION WHOSE PROGRAM'S OWN FILE IS GONE, AS A PERSON MEETS IT (row B-333c; src/record-copy.js, src/server/record-view.js viewGone).
//   ① its history is opened while its file stands: from then on it has a record, and the diagnostics say so
//   ② the file goes, and the hub starts anew: a while later it stands in the list again, as one that can be read
//   ③ OPENED: every message, an older page, the map; what a tool gave back is cut and says so, a picture is no longer kept; the line under it says what this is; no Resume, here or in the menu; on a phone, in a dark theme
//   ④ the page drawn anew has the window again, with the same words; and the file put back says its own
//   ⑤ a folder that cannot be read just now is said so, and asked again at a press; a file that was emptied shows what was read of it before
// Run: node scripts/test-record-gone-chrome.mjs   (SKIPs without chrome)
import { freePorts, scratch, vncEnv, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { loadPage } from './cdp-page-load.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, { ok, report } = checker({ whole: true });
const CHROME = [process.env.VS_CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (fn, ms = 15000, step = 120) => { const end = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { v = null; } if (v || Date.now() > end) return v; await sleep(step); } };

const root = mintRoot('record-gone'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), CWD = '/opt/record-gone/work'; for (const d of ['.claude/projects', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME, d), { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: ['ignore', 'ignore', 'pipe'] });
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin'), 'docs']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// two conversations of Claude's: a long one, with a long answer of a tool and a picture near its end, and a short one
const id = (n) => `9e551000-0000-4000-8000-00000000${n}`, A = id('a1a1'), B = id('b2b2'), FOLDER = path.join(HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(FOLDER, { recursive: true });
const T0 = Date.now() - 86400000, talkOf = (sid, turns, w) => { const out = []; let n = 0, prev = null; const row = (o) => { const uuid = `${sid.slice(0, 24)}${String(++n).padStart(12, '0')}`; out.push(J({ parentUuid: prev, isSidechain: false, cwd: CWD, sessionId: sid, uuid, timestamp: new Date(T0 + n * 1000).toISOString(), ...o })); prev = uuid; }, said = (m, block) => row({ type: 'assistant', message: { id: m, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [block], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } });
  for (let t = 1; t <= turns; t++) {
    row({ type: 'user', promptSource: 'sdk', message: { role: 'user', content: t === turns - 1 ? [{ type: 'text', text: `${w} in a picture` }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: `iVBORw0KGgo${'A'.repeat(9000)}` } }] : `${w} question ${t}` } });
    if (t === turns) { said(`msg_${w}_${t}a`, { type: 'tool_use', id: `toolu_${w}_${t}`, name: 'Bash', input: { command: 'cat harbour.log' } }); row({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${w}_${t}`, type: 'tool_result', content: 'the ships came in\n'.repeat(400) }] } }); }
    said(`msg_${w}_${t}`, { type: 'text', text: `${w} answer ${t}` });
  }
  return out.join('\n') + '\n'; };
const fileOf = (sid) => path.join(FOLDER, `${sid}.jsonl`), WORDS = talkOf(A, 160, 'quartzfinch'); fs.writeFileSync(fileOf(A), WORDS); fs.writeFileSync(fileOf(B), talkOf(B, 3, 'marblewren')); fs.mkdirSync(path.join(HOME, '.claude', 'projects', '-opt-other'));
const [PORT, CDP_PORT] = await freePorts(2), none = path.join(root, 'no-program'); fs.writeFileSync(none, '#!/bin/sh\n[ "$1" = --version ] && echo "2.1.281 (Claude Code) stub" && exit 0\necho started >> ' + path.join(root, 'ran.txt') + '\nexit 1\n', { mode: 0o755 });
const env = { ...strippedEnv(), ...(await vncEnv()), HOME, CLAUDE_CMD: none, CODEX_CMD: none, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }; let hub = startHub({ root, tree: wt, port: PORT, env });
const get = async (p) => { const r = await fetch(hub.url(p), { headers: { 'sec-fetch-site': 'same-origin' } }); return { status: r.status, body: await r.json().catch(() => null) }; };
const up = async () => (await hub.ready({ ms: 90000 })) && until(async () => (await get('/api/jobs')).status === 200, 30000), rowOf = async (sid) => ((await get('/api/sessions')).body?.sessions || []).find((s) => (s.backendSessionId || s.sessionId) === sid) || null, records = async () => (await get('/api/telemetry/summary?drift=1')).body?.records || {};
if (!await up()) { ok(false, 'the hub answers', hub.log().slice(-3000)); report(); }

const PROFILE = scratch('record-gone-chrome'), SHOTS = process.env.VS_UI_SHOTS_DIR || scratch('record-gone-shots'), TMP = scratch('record-gone-tmp'), CHOME = scratch('record-gone-chrome-home');   // (outside of the hub's own root: ② ends that hub, and whatever lives under its root goes with it)
for (const d of [SHOTS, TMP, CHOME]) fs.mkdirSync(d, { recursive: true });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: CHOME } });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } for (const d of [PROFILE, CHOME, TMP]) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }); } catch { /* the scratch root goes with the run */ } });
ok(!!target, 'Chrome shows a page'); if (!target) { hub.stop(); report(); }
const pageOf = async (wsUrl) => {
  const ws = new (require('ws'))(wsUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r)); let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d), p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); p(m); } });
  const call = (method, params = {}) => new Promise((res, rej) => { const n = ++seq; pend.set(n, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(J({ id: n, method, params })); });
  const ev = async (expression) => { const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  await call('Page.enable'); await call('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  return { call, ev, shot: async (n) => { await call('Page.bringToFront'); const r = await call('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n), Buffer.from(r.data, 'base64')); }, load: () => loadPage(call, hub.url('/'), { bootMs: 40000, sleep }) };
};
const P = await pageOf(target.webSocketDebuggerUrl); await P.load();
const CARD = (w) => `[...document.querySelectorAll('.session-item-card')].find((c) => c.textContent.includes(${J(w)}))`;
const open = (sid, name) => P.ev(`(async () => { app.viewSession(${J(sid)}, ${J(CWD)}, ${J(name)}, { backend: 'claude', backendSessionId: ${J(sid)} }); return true; })()`);
/** the window of a conversation as a person reads it: the words of its cards, the bar under it */
const windowOf = (sid) => P.ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.backendSessionId === ${J(sid)}); if (!w) return null; const el = w.element || w.el, q = (s) => [...el.querySelectorAll(s)]; const bar = q('.chat-resume-bar').pop(), v = [...app.sessions.values()].find((x) => x.winInfo === w); return { text: q('.chat-messages, .chat-message-list').map((e) => e.textContent).join(' ') || el.textContent, bar: bar ? bar.textContent.trim() : null, button: !!(bar && bar.querySelector('button')), total: v && v._total, first: v && v._windowStart, shown: v && v._messages && v._messages.length, strip: !!q('.chat-status-bar').find((e) => e.getClientRects().length) }; })()`);

try {
  console.log('① WHILE ITS FILE STANDS');
  await open(A, 'the harbour'); const a = await until(async () => { const w = await windowOf(A); return w && /quartzfinch answer 160/.test(w.text) ? w : null; }); await open(B, 'the other'); const made = await until(async () => { const r = await records(); return r.n >= 2 ? r : null; }, 60000, 500);
  ok(!!a && a.button && /Resume/.test(a.bar) && a.total > 320 && !!made && made.bytes > 0, 'its history opens from its file, with a Resume; a while later it has a record, and the diagnostics count it', { bar: a?.bar, total: a?.total, made });

  console.log('② ITS FILE GOES');
  hub.stop(); fs.unlinkSync(fileOf(A)); hub = startHub({ root, tree: wt, port: PORT, env, log: 'hub-2' }); const again = await up(), first = await rowOf(A); await P.load(); await open(B, 'the other');
  const row = await until(() => rowOf(A), 90000, 1000); ok(!!again && first === null && row && row.ownCopy === true && row.status === 'stopped' && row.name === 'the harbour' && !(await rowOf(B)).ownCopy, 'after the next start it is in no list; a while later it stands there again, by the name it had', { first, row, log: hub.log().split('\n').filter((l) => /record|own-lines/.test(l)).slice(-5) });

  console.log('③ OPENED');
  await until(() => P.ev(`!!${CARD('the harbour')}`), 20000); await P.ev(`(() => { for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id); return true; })()`); await P.ev(`(() => { const c = ${CARD('the harbour')}; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 10 })); })()`);
  const entries = await until(() => P.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].filter((e) => e.getClientRects().length).pop(), l = m ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()).filter(Boolean) : []; return l.length ? l : null; })()`)); await P.ev(`[...[...document.querySelectorAll('.context-menu')].pop().querySelectorAll('.context-menu-item')].find((x) => x.textContent.trim() === 'View History').click()`);
  const w = await until(async () => { const x = await windowOf(A); return x && /quartzfinch answer 160/.test(x.text) ? x : null; }, 30000); await sleep(600); await P.shot('1-read.png');
  ok(!!entries && entries.includes('View History') && !entries.some((x) => /Resume|Fork/.test(x)), 'its menu has its history, and neither a Resume nor a Fork', entries);
  ok(!!w && w.total === a.total && /more characters stand in its own file, which is not here/.test(w.text) && /Picture no longer kept/.test(w.text) && !w.button && /a copy that VibeSpace kept: Claude does not have this conversation here now/.test(w.bar) && w.strip === false, 'the same conversation; what this is stands under it, with no Resume and no strip of a model it has not; the cut answer and the picture say so at their place', w && { ...w, text: w.text.slice(-900) });
  const at = await P.ev(`(() => { const v = [...app.sessions.values()].find((x) => x.winInfo && x.winInfo._openSpec && x.winInfo._openSpec.backendSessionId === ${J(A)}), r = v._messageList.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const older = await until(async () => { await P.call('Input.dispatchMouseEvent', { type: 'mouseWheel', ...at, deltaX: 0, deltaY: -1500 }); const x = await windowOf(A); return x && x.first < w.first ? x : null; }, 20000, 200); ok(!!older, 'older messages come as it is scrolled up', { was: w.first, now: older?.first });
  const ran = () => { try { return fs.readFileSync(path.join(root, 'ran.txt'), 'utf8').split('\n').length; } catch { return 0; } }, was = ran();   // (the hub asks the program about itself as it starts)
  await P.ev(`(() => { app.resumeSession(${J(A)}, ${J(CWD)}, 'the harbour', { backend: 'claude', backendSessionId: ${J(A)} }); return true; })()`); await sleep(2500); ok(ran() === was, 'a Resume from any other door starts nothing', { was, now: ran() });

  console.log('④ THE PAGE DRAWN ANEW');
  await P.ev('(async () => { const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; await lm._doAutoSave(); return true; })()'); await P.load(); const back = await until(async () => { const x = await windowOf(A); return x && /quartzfinch answer 160/.test(x.text) && /does not have this conversation here now/.test(x.bar) ? x : null; }, 30000); ok(!!back && !back.button && back.total === w.total, 'the window is there again, with the same words and no Resume', back && { total: back.total, bar: back.bar });
  await P.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await P.load(); await sleep(1500); await P.shot('2-phone.png'); await P.call('Emulation.clearDeviceMetricsOverride');
  fs.writeFileSync(fileOf(A), WORDS); const own = await until(async () => { const r = await rowOf(A); return r && !r.ownCopy ? r : null; }, 60000, 1000); await P.load(); await P.ev(`(() => { for (const x of [...app.wm.windows.values()]) app.wm.closeWindow(x.id); return true; })()`); await open(A, 'the harbour'); const its = await until(async () => { const x = await windowOf(A); return x && /quartzfinch answer 160/.test(x.text) ? x : null; }, 30000);
  ok(!!own && !!its && its.button && !/does not have this conversation here now/.test(its.bar) && its.total === a.total, 'its file put back: the list and the window say its own again, and it can be resumed', { own: !!own, total: its?.total, bar: its?.bar });
  const only = async () => { await P.ev(`(() => { for (const x of [...app.wm.windows.values()]) app.wm.closeWindow(x.id); return true; })()`); await open(A, 'the harbour'); };
  console.log('⑤ ITS FOLDER CANNOT BE READ, AND THEN ITS FILE IS EMPTY'); await until(async () => (await records()).n >= 2, 30000, 500); fs.chmodSync(FOLDER, 0); await only(); const shut = await until(async () => { const x = await windowOf(A); return x && /quartzfinch answer 160/.test(x.text) && /what VibeSpace read of it last/.test(x.bar) ? x : null; }, 30000); const met = shut || await windowOf(A).then((x) => x && { ...x, text: x.text.slice(-400) }); await sleep(400); await P.shot('3-unsure.png'); fs.chmodSync(FOLDER, 0o700);
  await P.ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.backendSessionId === ${J(A)}); [...(w.element || w.el).querySelectorAll('.chat-resume-bar button')].pop().click(); })()`); const open2 = await until(async () => { const x = await windowOf(A); return x && /Resume/.test(x.bar) ? x : null; }, 20000);
  ok(!!shut && /Try again$/.test(shut.bar) && !/Resume/.test(shut.bar) && shut.total === a.total && !!open2 && open2.total === a.total, 'a folder that cannot be read just now: what was read last, and a way to ask again; once it can be read, its own history and its Resume', { shut: shut ? { bar: shut.bar, total: shut.total } : met, then: open2 && { bar: open2.bar, total: open2.total } });
  const none = await P.ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.backendSessionId === ${J(A)}), v = [...app.sessions.values()].find((x) => x.winInfo === w); v._sayEmpty({ ownCopy: 'cannot' }); const r = (w.element || w.el).querySelector('.chat-resume-bar').textContent; v._ownCopyIs(false); return [r, (w.element || w.el).querySelector('.chat-resume-bar').textContent]; })()`); ok(/cannot read it just now/.test(none[0]) && /Try again$/.test(none[0]) && /Resume/.test(none[1]), 'a copy that cannot be read either says so, and can be asked for again', none);
  fs.writeFileSync(fileOf(A), ''); await only(); const hollow = await until(async () => { const x = await windowOf(A); return x && /quartzfinch answer 160/.test(x.text) && /does not have this conversation here now/.test(x.bar) ? x : null; }, 30000); await P.shot('4-empty.png'); ok(!!hollow && !hollow.button && hollow.total === a.total, 'its file is there and holds nothing any more: what was read of it before, as a copy', hollow && { bar: hollow.bar, total: hollow.total });
} catch (e) { ok(false, 'the suite threw', String((e && e.stack) || e).split('\n').slice(0, 6).join(' | ')); console.log(hub.log().slice(-2500)); }
hub.stop(); report();
