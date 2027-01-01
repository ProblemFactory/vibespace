#!/usr/bin/env node
// AN OLDER CONVERSATION CARRIED ON IN THE TERMINAL IT WAS BROUGHT BACK IN, ON A REAL PAGE (row B-0848, step two). The rules are test-older-in-place's (quick, over a computer made of words); this suite runs the whole road once: a program under the
// real pty-wrapper takes what a person types on a real page, calls the real hook with it, and keeps its own record; the hub of this tree answers, and the page paints the bar and takes it down.
//
// THE PROGRAM is a stand-in for `claude` (a node script in this suite's own folder; no agent program is started). A line that is typed into it: `/resume <id>` goes on with that conversation, its hook first and its record some ms later, as the real
// one does; `/mode <word>` changes its permission mode; `/self` sends a prompt of its own, as at the end of a command it left running; anything else is a message. What the hub told it at each prompt it writes into a file that this suite reads.
//
//   ① brought back: the bar, with one line more · ② a prompt that the program sends itself, and keys that come by a socket which is no page: nothing changes · ③ a terminal that asks less than that conversation starts with: the bar says why ·
//   ④ a stricter mode, and the person's message: the window is that one, by its name, its agent told of its group; the bar is gone · ⑤ a start of the hub: the same · ⑥ back to the first one: at once, by itself · ⑦ in Chinese and in Japanese, 390 wide
//   RED CONTROL: a page whose live list lacks the new word shows the bar of before
//
// Run: node scripts/test-older-in-place-chrome.mjs — VS_UI_SHOTS_DIR=<dir> keeps the pictures. Without Chrome it is skipped; without dtach it is red.
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub boot (§57c)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // the browser door (§47h)
import { buildClientBundleApi } from './client-bundle.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a suite's browser start

const TMP = scratchDir('stmp-older-in-place-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), require = createRequire(import.meta.url), { WebSocket } = require('ws');
let skipped = 0; const { ok, counts } = checker(), skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify;
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); for (;;) { const v = await pred(); if (v) return v; if (Date.now() - t0 >= ms) return null; await sleep(every); } };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), ROOT = mintRoot('oip-page');
const CONV = fs.mkdtempSync(path.join(os.tmpdir(), 'oip-conv-'));   // the conversations' folder: outside this suite's own shape, which the hub never lists (src/fixture-guard.js)
let chrome = null, hub = null; const sockets = new Set();
process.on('exit', () => { for (const s of sockets) { try { s.close(); } catch { } } try { chrome?.kill('SIGKILL'); } catch { } try { hub?.stop(); } catch { } try { fs.rmSync(CONV, { recursive: true, force: true }); } catch { } });

const A = 'c0ffee1c-0000-4000-8000-0000000000b1', X = 'c0ffee1c-0000-4000-8000-0000000000b2', TOLD = path.join(ROOT, 'told.jsonl'), CWD = path.join(CONV, 'harbor'), HOOK = path.join(ROOT, 'wt', 'data', 'bin', 'vibespace-hook.mjs');
const STUB = `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
if (process.argv.includes('--version')) { console.log('2.1.358 (Claude Code)'); process.exit(0); }
const home = process.env.HOME, cwd = process.cwd(), dir = path.join(home, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-')), rec = path.join(home, '.claude', 'sessions', process.pid + '.json');
const stat = fs.readFileSync('/proc/self/stat', 'utf8'), start = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19], began = Date.now(); let id = ${J(A)}, since = 0, mode = 'default', n = 0;
let status = 'idle', wrote = began;
const record = (is = status) => { if (is !== status) wrote = Date.now(); status = is; fs.writeFileSync(rec, JSON.stringify({ pid: process.pid, sessionId: id, cwd, startedAt: began, ...(since ? { sessionSince: since } : {}), procStart: start, version: '2.1.358', kind: 'interactive', entrypoint: 'cli', status, updatedAt: wrote, statusUpdatedAt: wrote })); };
const line = (o) => { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(path.join(dir, id + '.jsonl'), JSON.stringify({ sessionId: id, cwd, version: '2.1.358', timestamp: new Date().toISOString(), uuid: 'c0ffee1c-1111-4000-8000-' + String(++n + process.pid * 1000).padStart(12, '0'), ...o }) + '\\n'); };
const hook = (event, more) => { const r = spawnSync(process.execPath, [${J(HOOK)}], { input: JSON.stringify({ session_id: id, hook_event_name: event, cwd, ...more }), encoding: 'utf8', timeout: 9000 }); let told = ''; try { told = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { } fs.appendFileSync(${J(TOLD)}, JSON.stringify({ event, id, mode, words: (more.prompt || '').slice(0, 40), told, err: (r.stderr || '').slice(0, 300) }) + '\\n'); };
const said = (prompt) => { record('busy'); line({ type: 'user', message: { role: 'user', content: prompt } }); hook('UserPromptSubmit', { prompt, permission_mode: mode }); line({ type: 'assistant', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'heard' }] } }); console.log('heard: ' + prompt.slice(0, 40)); record('idle'); };
record(); hook('SessionStart', { source: 'startup' }); console.log('open'); let held = '';
process.stdin.on('data', (d) => { held += d; for (let at; (at = held.search(/[\\r\\n]/)) >= 0;) { const l = held.slice(0, at).trim(); held = held.slice(at + 1); if (!l) continue;
  const [w, a] = l.split(' '); if (w === '/resume') { id = a; hook('SessionStart', { source: 'resume' }); setTimeout(() => { since = wrote = Date.now(); record(); console.log('runs ' + a); }, 20); } else if (w === '/mode') { mode = a; console.log('mode ' + a); } else if (w === '/self') said('<task-notification> a command has ended </task-notification>'); else said(l); } });
`;

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome or chromium here: every leg needs one');
else if (!dtachOk) ok(false, 'dtach is not installed: this suite cannot run its terminal here');
else await (async () => {
  try {
    const home = path.join(ROOT, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
    const wt = path.join(ROOT, 'wt'), BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true }); fs.mkdirSync(CWD, { recursive: true }); fs.writeFileSync(path.join(BIN, 'claude'), STUB, { mode: 0o755 });
    execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', timeout: 120000 });
    for (const f of ['src', 'public', 'server.js', 'package.json']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
    fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
    await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
    fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data'), { recursive: true }); fs.cpSync(path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin'), { recursive: true });   // the tracked wrappers
    // X, nine days old, in that folder's own list
    const dir = path.join(home, '.claude/projects', CWD.replace(/[^A-Za-z0-9]/g, '-')), old = new Date(Date.now() - 9 * 86400000), rowOf = (o, i) => J({ sessionId: X, cwd: CWD, version: '2.1.300', timestamp: new Date(old.getTime() + i * 1000).toISOString(), uuid: `c0ffee1c-2222-4000-8000-00000000000${i}`, ...o });
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${X}.jsonl`), [rowOf({ type: 'user', message: { role: 'user', content: 'The old pier plan' } }, 1), rowOf({ type: 'assistant', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'It stands.' }] } }, 2)].join('\n') + '\n'); fs.utimesSync(path.join(dir, `${X}.jsonl`), old, old);

    const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
    const boot = (log) => startHub({ root: ROOT, tree: wt, port: PORT, log, env: { ...strippedEnv(), ...VNC_ENV, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' } }), ready = (h) => until(() => h.log().includes('Ready.'), 60000);
    hub = boot('hub'); if (!ok(!!(await ready(hub)), 'the hub of this tree is up', hub.log().slice(-800))) return;

    // ── the browser ──
    const CDP = await freePort(), xdg = path.join(ROOT, 'xdg'); fs.mkdirSync(xdg, { mode: 0o700 });
    chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--window-size=1280,860', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ PATH: process.env.PATH }, { runnerNames: false, tmp: TMP }), HOME: home, XDG_RUNTIME_DIR: xdg } });
    const first = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: chrome }); if (!ok(!!first, 'the browser gave a page')) return;
    const targets = async () => { try { return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
    const NO_WORD = `(() => { const real = JSON.parse; JSON.parse = function (...a) { const v = real.apply(this, a); try { if (v && v.type === 'active-sessions' && Array.isArray(v.sessions)) for (const s of v.sessions) if (s.standing) { delete s.standing.invites; delete s.standing.stays; } } catch { } return v; }; })();`;
    const client = async (wsUrl, { phone = false, lang = 'en', plant = '' } = {}) => {
      const sock = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 }); sockets.add(sock); await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
      let seq = 0; const pend = new Map(); sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
      const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
      await send('Page.enable'); await send('Runtime.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` + plant });
      await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
      const P = { send, ev };
      P.boot = async () => { await send('Page.navigate', { url: `${BASE}/` }); const up = await until(async () => { try { return await ev('!!(window.app && window.app.desktopManager && window.app.desktopManager.activeDesktopId)'); } catch { return false; } }, 30000, 200); if (up) await ev('window.app.ready.then(() => true)'); return !!up; };
      P.shot = async (name) => { const to = process.env.VS_UI_SHOTS_DIR; if (!to) return; await send('Page.bringToFront'); await sleep(400); const img = await send('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, `older-in-place-${name}.png`), Buffer.from(img.data, 'base64')); };
      return P;
    };
    const newPage = async (o) => { const { targetId } = await D.send('Target.createTarget', { url: 'about:blank', newWindow: true }), t = await until(async () => (await targets()).find((x) => x.id === targetId), 6000, 150), P = await client(t.webSocketDebuggerUrl, o); P.close = () => D.send('Target.closeTarget', { targetId }).catch(() => { }); return P; };
    const D = await client(first.webSocketDebuggerUrl); if (!ok(await D.boot(), 'a page 1280 wide is up')) return;

    // ── a Task Group with X in it, and one the terminal is opened into ──
    const post = (url, body) => D.ev(`fetch(${J(url)}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${J(J(body))} }).then((r) => r.json())`);
    const pier = await post('/api/tasks', { title: 'Pier', objective: 'the standing words of Pier' }), harbor = await post('/api/tasks', { title: 'Harbour', objective: 'the standing words of Harbour' }), idOf = (r) => (r && (r.id || (r.task && r.task.id) || (r.group && r.group.id))) || null;
    const bound = await post(`/api/tasks/${idOf(pier)}/bind`, { sessionKey: `claude:${X}` }); if (!ok(!!idOf(pier) && !!idOf(harbor) && !bound.error, 'two Task Groups, the older conversation in one of them', { pier, harbor, bound })) return;
    const frames = [], ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); sockets.add(ctl); ctl.on('message', (d) => { try { const m = JSON.parse(String(d)); if (m.type === 'created' || m.type === 'error') frames.push(m); } catch { } }); await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
    ctl.send(J({ type: 'create', backend: 'claude', mode: 'terminal', cwd: CWD, cols: 100, rows: 24, reqId: 'h', sessionName: 'Harbor notes', taskIds: [idOf(harbor)] }));
    const made = await until(() => frames.find((m) => m.type === 'created' && m.reqId === 'h'), 20000), SID = made && made.sessionId; if (!ok(!!SID, 'a terminal runs the stand-in program', { frames: frames.slice(-3), log: hub.log().slice(-600) })) return;

    // ── what stands: the hub's own word of the terminal, what the page shows of it, and what the program was told ──
    const live = async () => { const r = await (await fetch(`${BASE}/api/active`)).json(); return (r.sessions || r).find((s) => (s.id || s.webuiId) === SID) || {}; }, holds = async () => { const s = await live(); return s.backendSessionId || s.claudeSessionId || null; };
    const told = () => { try { return fs.readFileSync(TOLD, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
    const win = `[...app.wm.windows.values()].find((w) => { const v = app.sessions.get(w.id); return v && v.sessionId === ${J(SID)}; })`;
    const bar = (P) => P.ev(`(() => { const w = ${win}, b = w && w.content.querySelector('.term-standing-bar'), m = b && b.querySelector('.term-standing-more'), r = b && b.getBoundingClientRect(); return { kind: b ? b.dataset.standing : null, text: b ? b.querySelector('.term-standing-words').firstChild.textContent : null, more: m ? m.textContent : null, presses: b ? [...b.querySelectorAll('button')].map((x) => x.dataset.press).join() : '', inside: !r || (r.left >= -1 && r.right <= innerWidth + 1), title: w ? w.titleBar.textContent.trim().slice(0, 80) : null }; })()`);
    const shows = async (P, want, ms = 15000) => { let last = null; const at = await until(async () => { last = await bar(P); return want(last); }, ms, 200); return { ok: !!at, last }; };
    const attach = (P) => P.ev(`(app.attachSession(${J(SID)}, 'Harbor notes', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }), true)`);
    /** a person's keys on the page: into the terminal's own text field */
    const types = async (P, text) => { await P.send('Page.bringToFront'); await P.ev(`(() => { const w = ${win}, v = app.sessions.get(w.id); app.wm.focusWindow(w.id); v.terminal.focus(); return true; })()`); await sleep(150); await P.send('Input.insertText', { text }); await P.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await P.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); };
    const heard = (words, ms = 15000) => until(() => told().find((t) => t.event === 'UserPromptSubmit' && t.words === words), ms);

    await attach(D); ok(!!(await until(async () => (await holds()) === A, 20000, 250)) && !!(await until(() => D.ev(`!!(${win})`), 15000)), 'it holds its own conversation, and its window stands on the page', await live());
    await types(D, 'first words'); ok(!!(await heard('first words')) && told().some((t) => t.id === A && t.told.includes('the standing words of Harbour')), 'what is typed on the page reaches the program, and its conversation has heard of the group the terminal was opened into (at its start: a message repeats nothing)', told().slice(-2));

    console.log('① brought back');
    await types(D, `/resume ${X}`); const s1 = await shows(D, (b) => b.kind === 'other' && !!b.more);
    ok(s1.ok && /^Send a message below to go on with the conversation “.*”$/.test(s1.last.text) && /account of this terminal/.test(s1.last.more) && s1.last.presses === 'open' && s1.last.inside && (await holds()) === null, 'the bar says what to do, whose account it then uses, and one other way. The window is nobody\'s', s1.last); await D.shot('en-1-brought-back');
    for (const phone of [false, true]) { const P = await newPage({ phone, lang: 'zh' }); await P.boot(); await attach(P); const r = await shows(P, (b) => (b.text || '').startsWith('在下面发一条消息')); ok(r.ok && r.last.inside, `the same in Chinese, ${phone ? 'on a phone' : '1280 wide'}`, r.last); await P.shot(`zh-${phone ? '390' : '1280'}-brought-back`); await P.close(); }
    { const R = await newPage({ plant: NO_WORD }); await R.boot(); await attach(R); const r = await shows(R, (b) => b.kind === 'other'); ok(r.ok && r.last.more === null && r.last.presses === 'open,restart' && /^This terminal now runs/.test(r.last.text), 'RED CONTROL: a page whose live list lacks that word shows the bar of before, which invites nobody', r.last); await R.close(); }

    console.log('② nobody wrote');
    ctl.send(J({ type: 'attach', sessionId: SID })); await sleep(300); ctl.send(J({ type: 'input', sessionId: SID, data: '/self\r' })); await until(() => told().find((t) => t.words.startsWith('<task-notification>')), 12000); const self = [await holds(), (await bar(D)).kind];
    ctl.send(J({ type: 'input', sessionId: SID, data: 'keys of a program\r' })); await heard('keys of a program'); await sleep(500); const program = [await holds(), (await bar(D)).kind];
    ok(J([self, program]) === J([[null, 'other'], [null, 'other']]), 'a prompt that the program made, and keys that came by a socket which is no person\'s page: the window stays nobody\'s', { self, program });

    console.log('③ this terminal may do more');
    await types(D, '/mode acceptEdits'); await types(D, 'go on with the pier'); await heard('go on with the pier'); const s3 = await shows(D, (b) => /permission mode that asks you more/.test(b.more || ''));
    ok(s3.ok && /^You can go on talking here, but the conversation “.*” cannot use VibeSpace's tools \(/.test(s3.last.text) && (await holds()) === null, 'it asks less than that conversation starts with: it stays nobody\'s. The program answered that message, and the bar says so, what is off here, why, and what to do', s3.last); await D.shot('en-3-asks-less');
    for (const [lang, w] of [['zh', '会多问你的权限模式'], ['ja', 'もっと確認する権限モード']]) { const P = await newPage({ phone: true, lang }); await P.boot(); await attach(P); const r = await shows(P, (b) => (b.more || '').includes(w)); ok(r.ok && r.last.inside, `the same on a phone, ${lang}, and the bar is no wider than it`, r.last); await P.shot(`${lang}-390-asks-less`); await P.close(); }

    console.log('④ a stricter mode, and a message');
    await types(D, '/mode default'); await types(D, 'and now the pier'); const p4 = await heard('and now the pier'), s4 = await shows(D, (b) => b.kind === null);
    ok(s4.ok && (await holds()) === X && !!p4 && p4.told.includes('the standing words of Pier') && !p4.told.includes('the standing words of Harbour') && /this conversation's own from here on/.test(p4.told), 'the window is that conversation: the bar is gone, and with that very message its agent was told of its own group, not of the terminal\'s, and that its tools are on', { bar: s4.last, holds: await holds(), told: p4 && p4.told.slice(0, 400), log: hub.log().split('\n').filter((l) => l.includes('[standing]')).slice(-6) });
    const named = await until(async () => { const b = await bar(D); return /old pier plan/i.test(b.title || '') ? b : null; }, 20000, 400); ok(!!named, 'and it goes by that one\'s name', await bar(D)); await D.shot('en-4-its-own');
    const rows = await D.ev(`fetch('/api/sessions').then((r) => r.json()).then((r) => (r.sessions || r).filter((s) => (s.backendSessionId || s.sessionId) === ${J(X)}).length)`); ok(rows <= 1, 'the list has it once', rows);

    console.log('⑤ a start of the hub');
    hub.stop({ hubOnly: true }); hub = boot('hub-2'); ok(!!(await ready(hub)) && !!(await until(() => D.ev('app.ws.connected === true'), 30000, 250)), 'the hub alone starts anew, and the terminal runs on', hub.log().slice(-600));
    const again = await until(async () => (await holds()) === X, 20000, 250); await sleep(1500); ok(!!again && (await bar(D)).kind === null, 'it is that conversation still', { holds: await holds(), bar: await bar(D) });

    console.log('⑥ the way home');
    await types(D, `/resume ${A}`); const homeAt = await until(async () => (await holds()) === A, 15000, 200), s6 = await shows(D, (b) => b.kind === null); await types(D, 'home again'); const p6 = await heard('home again');
    ok(!!homeAt && s6.ok && !!p6 && !p6.told.includes('the standing words of Pier'), 'back in the first conversation inside the program: the window is that one\'s at once, before a word', { bar: s6.last, log: hub.log().split('\n').filter((l) => l.includes('[standing]')).slice(-6) }); await D.shot('en-6-home');
    const back = await live(); ok(back.name === 'Harbor notes', 'by the name it was given', back.name);
    ok(!/\[standing\].*(was not judged|did not end as it should|failed)/.test(hub.log()), 'and nothing of it failed in the hub', hub.log().split('\n').filter((l) => l.includes('[standing]')).slice(-8));
  } catch (e) { ok(false, 'the suite threw', e && e.stack ? e.stack.split('\n').slice(0, 5).join(' | ') : String(e)); }
})();

console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(counts.fail ? 1 : 0);
