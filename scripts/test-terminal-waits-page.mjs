#!/usr/bin/env node
// A TERMINAL THAT WAITS FOR THE PERSON, ON A REAL PAGE (row B-1c52, unit 2). The rules and the reading are test-terminal-waits' (quick, over a computer made of
// words); this suite runs the whole road once: a program under the real pty-wrapper writes its own small record, the folder's watch tells the hub, the live list
// tells the page, and the page paints it.
//
// THE PROGRAM is a stand-in for `claude` (a node script in this suite's own folder; no agent program is started). It takes the words from a file that this suite writes, one
// file for each folder it is started in, and puts them into `$HOME/.claude/sessions/<its number>.json` as the real one does, with the start time that the kernel gives it.
//
//   ⓪ its first record says nothing: the card says «running», the title bar says nothing
//   ① idle, then working, and once more: the chip of the card and the mark in the title bar say so, and the card is the same element (the list was not drawn anew)
//   ② it asks for a permission: both say «waits for you»; no item yet. RED CONTROL: a page whose live list carries no such word says «running», as this suite's own trap makes it
//   ③ a wait whose time in the record lies 50 seconds back is told ten seconds later, not a minute later, and once; a restart of the hub alone tells nothing twice
//   ④ the item in the tray, its exact words, and a real press on its button brings the window back that was put away, on Terminal though it stood on Cards; on a phone too, in Chinese (the door of the folded row) and in Japanese
//     (the row opened first, its words whole), and nothing is wider than the phone
//   ⑤ it goes on: the item goes by itself
//   ⑥ a menu that the person opened: the list says it, and no item comes. A key typed into a terminal that waits begins its minute anew
//   ⑧ (unit 3) a Codex terminal, by what it tells its terminal in the output: a second stand-in program prints the published line, once, and the list has its word, over the restart of the hub too, and its item. No real Codex ran
//   ⑦ two terminals in one window: the tab of the one behind carries its dot; one is taken out again, and each title bar has its word
//
// Run: node scripts/test-terminal-waits-page.mjs — VS_UI_SHOTS_DIR=<dir> keeps the pictures. Without Chrome it is skipped; without dtach it is red.
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub boot (§57c)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // the browser door (§47h)
import { buildClientBundleApi } from './client-bundle.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a suite's browser start

const TMP = scratchDir('stmp-terminal-waits-page'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');
let skipped = 0;
const { ok, counts } = checker();
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); for (;;) { const v = await pred(); if (v) return v; if (Date.now() - t0 >= ms) return null; await sleep(every); } };
const J = JSON.stringify;
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = mintRoot('tw-page');
const CONV = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-conv-'));   // the conversations' folders: outside this suite's own shape, which the hub never lists (src/fixture-guard.js)
let chrome = null, hub = null; const sockets = new Set();
process.on('exit', () => { for (const s of sockets) { try { s.close(); } catch { } } try { chrome?.kill('SIGKILL'); } catch { } try { hub?.stop(); } catch { } try { fs.rmSync(CONV, { recursive: true, force: true }); } catch { } });

// ── the program that stands in for claude ──
const SCENES = path.join(ROOT, 'scenes');
const STUB = `#!${process.execPath}
const fs = require('fs'), path = require('path');
if (process.argv.includes('--version')) { console.log('2.1.358 (Claude Code)'); process.exit(0); }
const name = path.basename(process.cwd()), scene = path.join(${J(SCENES)}, name + '.json'), rec = path.join(process.env.HOME, '.claude', 'sessions', process.pid + '.json');
let first; try { first = JSON.parse(fs.readFileSync(scene, 'utf8')); } catch { process.exit(1); }
const stat = fs.readFileSync('/proc/self/stat', 'utf8'), start = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19], began = Date.now(); let last = '';
const look = () => { let text; try { text = fs.readFileSync(scene, 'utf8'); } catch { return; } if (text === last) return; let s; try { s = JSON.parse(text); } catch { return; } last = text;
  fs.writeFileSync(rec, JSON.stringify({ pid: process.pid, sessionId: first.id, cwd: process.cwd(), startedAt: began, procStart: start, version: '2.1.358', kind: 'interactive', entrypoint: 'cli', ...s.says })); };
look(); setInterval(look, 50); process.stdin.resume(); console.log(name + ' is open');
`;
const TELLS = `#!${process.execPath}
const fs = require('fs'), path = require('path');
if (process.argv.includes('--version')) { console.log('codex-cli 0.177.3'); process.exit(0); }
const name = path.basename(process.cwd()), scene = path.join(${J(SCENES)}, name + '.json'); let last = '';
if (!process.stdout.isTTY || !fs.existsSync(scene)) process.exit(1);
const look = () => { let s; try { s = JSON.parse(fs.readFileSync(scene, 'utf8')); } catch { return; } if (!s.tells || s.tells === last) return; last = s.tells; process.stdout.write('\\x1b]7501;' + last + '\\x1b\\\\'); };
look(); setInterval(look, 50); process.stdin.resume(); console.log(name + ' is open');
`;
const PEOPLE = { harbor: { name: 'Harbor notes', id: 'c0ffee1c-0000-4000-8000-0000000000a1' }, pier: { name: 'Pier notes', id: 'c0ffee1c-0000-4000-8000-0000000000a2' }, quay: { name: 'Quay notes', id: 'c0ffee1c-0000-4000-8000-0000000000a3', backend: 'codex' } };
/** …and the program of quay tells its terminal this, once */
const tell = (word) => { const fp = path.join(SCENES, 'quay.json'); fs.writeFileSync(fp + '.new', J({ id: PEOPLE.quay.id, tells: word })); fs.renameSync(fp + '.new', fp); };
/** the program of `who` says this from now on. `ago`: how long the word stands already, by the record's own time → that time */
function say(who, status, { waitingFor = null, ago = 0 } = {}) {
  const at = Date.now() - ago, says = status ? { status, ...(waitingFor ? { waitingFor } : {}), updatedAt: at, statusUpdatedAt: at } : {};
  const fp = path.join(SCENES, who + '.json'); fs.writeFileSync(fp + '.new', J({ id: PEOPLE[who].id, says })); fs.renameSync(fp + '.new', fp);
  return at;
}

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const home = path.join(ROOT, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [BIN, pathWithout(['claude', 'codex'])].join(':'), CLAUDE_CMD: path.join(BIN, 'claude'), CODEX_CMD: path.join(BIN, 'codex'), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' };
// no real program of a stand-in's name is in reach of the hub (r19540): asked before anything is started
standInsOnly({ names: ['claude', 'codex'], searchPath: HUB_ENV.PATH, roots: [ROOT] });
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome or chromium here: every leg needs one');
else if (!dtachOk) ok(false, 'dtach is not installed: this suite cannot run its terminals here');
else await (async () => {
  try {
    const wt = path.join(ROOT, 'wt'); fs.mkdirSync(SCENES, { recursive: true });
    fs.writeFileSync(path.join(BIN, 'claude'), STUB, { mode: 0o755 }); fs.writeFileSync(path.join(BIN, 'codex'), TELLS, { mode: 0o755 });
    execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', timeout: 120000 });
    for (const f of ['src', 'public', 'server.js', 'package.json']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
    fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
    await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
    fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
    fs.cpSync(path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin'), { recursive: true });   // the tracked wrappers

    const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
    const boot = (log) => startHub({ root: ROOT, tree: wt, port: PORT, log, env: HUB_ENV });
    const ready = (h) => until(() => h.log().includes('Ready.'), 60000);
    hub = boot('hub');
    if (!ok(!!(await ready(hub)), 'the hub of this tree is up', hub.log().slice(-800))) return;
    const items = async () => { const r = await (await fetch(`${BASE}/api/user-todos`)).json(); return [...r.todos.open, ...r.todos.resolved].filter((i) => i.action && i.action.type === 'terminal-waits'); };
    const openItems = async () => (await items()).filter((i) => i.status === 'open');

    // ── two terminals, and one of the other program ──
    const frames = []; const ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); sockets.add(ctl);
    ctl.on('message', (d) => { try { const m = JSON.parse(String(d)); if (m.type === 'created' || m.type === 'error') frames.push(m); } catch { } });
    await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
    for (const who of Object.keys(PEOPLE)) {
      say(who, null); const cwd = path.join(CONV, who); fs.mkdirSync(cwd, { recursive: true });
      ctl.send(J({ type: 'create', backend: PEOPLE[who].backend || 'claude', mode: 'terminal', cwd, cols: 80, rows: 24, reqId: who, sessionName: PEOPLE[who].name }));
      const made = await until(() => frames.find((m) => m.type === 'created' && m.reqId === who), 20000); PEOPLE[who].sid = made ? made.sessionId : null; PEOPLE[who].cwd = cwd;
    }
    const H = PEOPLE.harbor, P = PEOPLE.pier, Q = PEOPLE.quay;
    if (!ok(!!H.sid && !!P.sid && !!Q.sid, 'three terminals run, each with its stand-in program', { frames: frames.slice(-3), log: hub.log().slice(-600) })) return;
    ok(!!(await until(() => fs.readdirSync(path.join(home, '.claude/sessions')).length === 2, 15000)), '…and the two that keep a record wrote their own');

    // ── the browser ──
    const CDP = await freePort(), xdg = path.join(ROOT, 'xdg'); fs.mkdirSync(xdg, { mode: 0o700 });
    chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--window-size=1280,860', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ PATH: process.env.PATH }, { runnerNames: false, tmp: TMP }), HOME: home, XDG_RUNTIME_DIR: xdg } });
    const first = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: chrome });
    if (!ok(!!first, 'the browser gave a page')) return;
    const targets = async () => { try { return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
    // the red control's trap: the page's own live list, without the word (what a page of before the row had)
    const NO_WORD = `(() => { const real = JSON.parse; JSON.parse = function (...a) { const v = real.apply(this, a); try { if (v && v.type === 'active-sessions' && Array.isArray(v.sessions)) for (const s of v.sessions) delete s.says; } catch { } return v; }; })();`;
    const client = async (wsUrl, { phone = false, lang = 'en', plant = '' } = {}) => {
      const sock = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 }); sockets.add(sock);
      await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
      let seq = 0; const pend = new Map();
      sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
      const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
      await send('Page.enable'); await send('Runtime.enable');
      await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` + plant });
      await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
      if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const X = { send, ev, press: realClicker({ evalJs: ev, cdp: send }) };
      X.boot = async () => { await send('Page.navigate', { url: `${BASE}/` }); const up = await until(async () => { try { return await ev('!!(window.app && window.app.desktopManager && window.app.desktopManager.activeDesktopId)'); } catch { return false; } }, 30000, 200); if (up) await ev('window.app.ready.then(() => true)'); return !!up; };
      X.front = () => send('Page.bringToFront');
      X.shot = async (name) => {
        const dir = process.env.VS_UI_SHOTS_DIR; if (!dir) return;
        await send('Page.bringToFront'); await sleep(400);
        const img = await send('Page.captureScreenshot', { format: 'png' });
        fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `terminal-waits-${name}.png`), Buffer.from(img.data, 'base64'));
      };
      return X;
    };
    const newPage = async (o) => { const { targetId } = await D.send('Target.createTarget', { url: 'about:blank', newWindow: true }); const t = await until(async () => (await targets()).find((x) => x.id === targetId), 6000, 150); const X = await client(t.webSocketDebuggerUrl, o); X.close = () => D.send('Target.closeTarget', { targetId }).catch(() => { }); return X; };

    // what a page shows of a terminal: its card's chip (drawn, with its hover) and the mark in its window's title bar, or on its tab
    const list = (X) => X.ev('(() => { app.sidebar._activeView = null; app.sidebar.toggle(true); app.sidebar._render(); return true; })()');
    const cardOf = (who) => `[...document.querySelectorAll('.session-item-card')].find((c) => c._webuiId === ${J(PEOPLE[who].sid)})`;
    const winOf = (who) => `[...app.wm.windows.values()].find((w) => { const v = app.sessions.get(w.id); return v && v.sessionId === ${J(PEOPLE[who].sid)}; })`;
    const seen = (who) => `(() => { const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) } : null; };
      const c = ${cardOf(who)}, chip = c && c.querySelector('.session-card-row .sess-state-chip'), w = ${winOf(who)}, m = w && (w.titleBar.querySelector(':scope > .win-says') || document.querySelector('.tab-item[data-win-id="' + w.id + '"] > .win-says')), word = m && m.querySelector('.win-says-word');
      return { chip: chip ? (chip.querySelector('.chip-text') || chip).textContent.trim() : null, tip: chip ? chip.dataset.tip || '' : '', chipAt: box(chip), cardAt: box(c), mark: m ? m.dataset.says : null, word: word && box(word) ? word.textContent : null, markAt: box(m), barAt: w ? box(w.titleBar) : null, row: w ? [...w.titleBar.children].map((e) => e.classList[0]).filter((x) => x === 'win-auth-badge' || x === 'win-says').join(' ') : null, title: m ? m.title : null, onTab: !!(m && m.closest('.tab-item')) }; })()`;
    const shows = async (X, who, chip, mark, ms = 12000) => { let last = null; const at = await until(async () => { last = await X.ev(seen(who)); return last.chip === chip && last.mark === mark; }, ms); return { ok: !!at, last }; };
    const inside = (a, b) => !!a && !!b && a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1;

    const D = await client(first.webSocketDebuggerUrl);
    if (!ok(await D.boot(), 'a page 1280 wide is up')) return;
    for (const who of ['quay', 'pier', 'harbor']) await D.ev(`(app.attachSession(${J(PEOPLE[who].sid)}, ${J(PEOPLE[who].name)}, ${J(PEOPLE[who].cwd)}, { mode: 'terminal', backend: ${J(PEOPLE[who].backend || 'claude')} }), true)`);
    ok(!!(await until(() => D.ev(`!!(${winOf('harbor')}) && !!(${winOf('pier')}) && !!(${winOf('quay')})`), 15000)), 'each has a window on it');
    await list(D);

    console.log('⓪ nothing is known yet');
    const s0 = await shows(D, 'harbor', 'Open in a terminal', null);
    ok(s0.ok && s0.last.tip.includes('VibeSpace cannot tell whether it works or waits'), 'a record without a word: the card says that it is open in a terminal, its hover says that nothing tells, and the title bar has no mark', s0.last);

    const q0 = await shows(D, 'quay', 'Open in a terminal', null); tell('state=idle:app=codex'); const q1 = await shows(D, 'quay', 'At rest', 'idle'); tell('state=working:app=codex'); const q2 = await shows(D, 'quay', 'Working', 'working');
    ok(q0.ok && q1.ok && q2.ok && q2.last.word === 'Working', 'the Codex terminal says nothing yet, then that it rests, then that it works: its card and its title bar say so', { q0: q0.last, q1: q1.last, q2: q2.last });

    console.log('① idle, then working');
    say('harbor', 'idle'); const s1 = await shows(D, 'harbor', 'At rest', 'idle');
    ok(s1.ok && inside(s1.last.chipAt, s1.last.cardAt) && inside(s1.last.markAt, s1.last.barAt) && s1.last.word === 'At rest', 'idle: the chip of its card and the mark in its title bar, each inside its own frame', s1.last);
    // (a page that is new still learns this and that of its two rows: first the list stands still for longer than one look of the page, 5 s)
    const same = `window.__card === ${cardOf('harbor')} && window.__card.isConnected`;
    for (let i = 0; i < 6; i++) { await D.ev(`(window.__card = ${cardOf('harbor')}, window.__told = app.sidebar._sessionDigest, true)`); await sleep(6000); if (await D.ev(same)) break; }
    say('harbor', 'busy'); const s2 = await shows(D, 'harbor', 'Working', 'working');
    ok(s2.ok && s2.last.word === 'Working', 'working: both follow', s2.last);
    say('harbor', 'idle'); const s2b = await shows(D, 'harbor', 'At rest', 'idle'); say('harbor', 'busy'); const s2c = await shows(D, 'harbor', 'Working', 'working');
    ok(s2b.ok && s2c.ok && await D.ev(same), '…and after three turns the card is the very element of before: a turn that begins or ends draws no list anew', await D.ev(`(() => { const a = JSON.parse(window.__told || '[]'), b = JSON.parse(app.sidebar._sessionDigest || '[]'); return { was: a.filter((x) => !b.includes(x)), is: b.filter((x) => !a.includes(x)) }; })()`));

    console.log('② it asks for a permission');
    const at2 = say('harbor', 'waiting', { waitingFor: 'permission prompt' }); const s3 = await shows(D, 'harbor', 'Waits for you', 'waiting');
    ok(s3.ok && s3.last.word === 'Waits for you' && s3.last.tip.includes('its terminal asks for a permission') && inside(s3.last.markAt, s3.last.barAt), 'both say «Waits for you», and the hover says for what', s3.last);
    ok(Date.now() - at2 < 55000 && (await openItems()).length === 0, 'no item yet: its minute is not over');
    await D.shot('en-1280-waits');
    { const R = await newPage({ plant: NO_WORD }); const up = await R.boot(); await list(R); const r = await shows(R, 'harbor', 'Open in a terminal', null);
      ok(up && r.ok, 'RED CONTROL: a page whose live list lacks the word says of the same terminal only that it is open, and marks nothing', r.last); await R.close(); await D.front(); }

    console.log('③ the minute counts from the record, and one wait is told once');
    say('harbor', 'busy'); await shows(D, 'harbor', 'Working', 'working');
    const at3 = say('harbor', 'waiting', { waitingFor: 'permission prompt', ago: 50000 });
    const told = await until(async () => { const l = await openItems(); return l.length ? l : null; }, 30000, 250);
    ok(!!told && told.length === 1 && told[0].createdAt >= at3 + 60000 && told[0].createdAt < at3 + 85000, 'fifty seconds were over by the record: the item comes when the minute is, and there is one', told && told.map((i) => i.createdAt - at3));
    const item = (told || [])[0] || {};
    ok(item.text === 'Harbor notes is waiting for you: its terminal asks for a permission' && item.urgency === 'high' && item.action.sessionId === H.sid, 'it names the conversation and the kind of thing, nothing of the screen', { text: item.text, urgency: item.urgency, action: item.action });
    hub.stop({ hubOnly: true }); const hub1 = hub; hub = boot('hub-2');
    ok(!!(await ready(hub)) && !!(await until(() => D.ev('app.ws.connected === true'), 30000, 250)), 'the hub alone starts anew, the terminals run on, and the page is back on it', hub.log().slice(-600));
    say('pier', 'busy'); const s4p = await shows(D, 'pier', 'Working', 'working', 30000), s4 = await shows(D, 'harbor', 'Waits for you', 'waiting', 30000); await sleep(4000);
    ok(s4p.ok && s4.ok, 'the new hub reads both records: a word that the one writes now, and the wait of the other', { pier: s4p.last, harbor: s4.last });
    ok(s4.last.row === 'win-auth-badge win-says' && s4p.last.row === s4.last.row, 'in both title bars the word stands behind the billing chip, whichever of the two came first', [s4.last.row, s4p.last.row]);
    const q3 = await shows(D, 'quay', 'Working', 'working', 30000); ok(q3.ok, 'the Codex terminal said nothing again, and the new hub knows that it works: its wrapper kept the word', q3.last);
    const after = (await items()).filter((i) => i.createdAt >= at3 + 60000);   // (at3 lies fifty seconds back. The wait of ② may have had its own on a slow machine: before this one began)
    ok(after.length === 1 && after[0].id === item.id && after[0].status === 'open' && after[0].createdAt === item.createdAt && !after[0].resolvedAt, '…it finds the same wait again: the one item stands as it was filed, and nothing is told twice', after.map((i) => [i.id, i.status, i.resolvedBy, i.createdAt - item.createdAt]));

    console.log('④ the item, and the press that opens its window');
    const inRow = (box, what) => `${box} .ut-item[data-id="${item.id}"]${what}`, rowSel = (box) => inRow(box, ' .ut-text');
    // the person has turned its window to Cards: they would cover what is asked (src/lib/terminal-cards.js landOnTerminal)
    const face = (who) => `(() => { const w = ${winOf(who)}, v = w && app.sessions.get(w.id), p = w && w.content.querySelector('.term-cards'), a = document.activeElement; return { face: v && v.cards ? v.cards.face : null, covers: !!p && p.getClientRects().length > 0, keys: !!a && !!a.closest('.terminal-container') && w.content.contains(a), kept: (localStorage.getItem('vibespace.terminalFace') || '').includes(${J(PEOPLE[who].sid)}) }; })()`;
    await D.ev(`((${winOf('harbor')}).element.dataset.suite = 'harbor', app.wm.focusWindow((${winOf('harbor')}).id), true)`);
    const turned = await D.press('[data-suite="harbor"] .term-face-btn[data-face="cards"]'), cardsNow = await until(async () => { const f = await D.ev(face('harbor')); return f.face === 'cards' && f.covers ? f : null; }, 5000);
    ok(turned && !!cardsNow && cardsNow.kept && !cardsNow.keys, 'its window is turned to Cards by a press: they cover the terminal, and this browser keeps that face', { cardsNow, miss: D.press.lastMiss });
    await D.ev(`(app.wm.minimize((${winOf('harbor')}).id), true)`);
    ok(await D.ev(`(${winOf('harbor')}).isMinimized === true`), 'its window is put away');
    const tray = await D.press('#taskbar-user-todos') && !!(await until(() => D.ev(`!!document.querySelector(${J(rowSel('#user-todos-popup'))})`), 5000));
    ok(tray && (await D.ev(`document.querySelector(${J(rowSel('#user-todos-popup'))}).textContent`)).trim() === item.text, 'the tray holds it, in these words');
    await D.shot('en-1280-tray');
    const pressed = await D.press(inRow('#user-todos-popup', ' .ut-row-buttons .ut-action-exit'));
    ok(pressed && !!(await until(() => D.ev(`(() => { const w = ${winOf('harbor')}; return !!w && !w.isMinimized && app.wm.activeWindowId === w.id && w.element.getClientRects().length > 0; })()`), 8000)), 'a real press on its «Open the terminal»: the window is back, in front', D.press.lastMiss);
    const shown = await until(async () => { const f = await D.ev(face('harbor')); return f.face === 'terminal' && f.keys ? f : null; }, 5000) || await D.ev(face('harbor'));
    ok(shown.face === 'terminal' && !shown.covers && shown.keys && shown.kept, '…it shows the terminal, not its cards, the terminal has the keys, and the face that was chosen for it is kept', shown);
    ok((await openItems()).length === 1, '…and the item stands: it was opened, not answered');
    for (const [lang, chip, text] of [['zh', '等你', 'Harbor notes 在等你：终端里有一个权限要你决定'], ['ja', 'あなた待ち', 'Harbor notes があなたを待っています：ターミナルが許可を求めています']]) {
      const M = await newPage({ phone: true, lang }); if (!ok(await M.boot(), `a phone, 390 wide (${lang})`)) continue;
      const home = !!(await until(() => M.ev(`!!document.querySelector(${J(rowSel('#phone-home'))})`), 15000)) || (await M.ev(`(app.phoneHome.show(), !!document.querySelector(${J(rowSel('#phone-home'))}))`));
      const words = home ? await M.ev(`(() => { const e = document.querySelector(${J(rowSel('#phone-home'))}), r = e.getBoundingClientRect(); return { text: e.textContent.trim(), l: r.left, r: r.right }; })()`) : null;
      ok(!!words && words.text === text && words.l >= 0 && words.r <= 390, `its first screen holds the item in the page's language, within the phone (${lang})`, words);
      await M.shot(`${lang}-390-home`);
      const door = home ? await M.ev(`(() => { const r = document.querySelector(${J(inRow('#phone-home', ''))}), g = r.querySelector('.ut-go'), b = r.querySelector('.ut-row-buttons .ut-action-exit'); return [g && g.dataset.label, g && g.title, b && b.textContent.trim()]; })()`) : null;
      ok(!!door && door.every((x) => x === (lang === 'zh' ? '打开终端' : 'ターミナルを開く')), `the door of the folded row has the name of the opened one's button (${lang})`, door);
      // a folded row is one line of its words: the one phone opens it first and presses its button, the other presses the door that the folded row has
      let go = home;
      if (home && lang === 'ja') {
        const open = await M.press(inRow('#phone-home', '')) && !!(await until(() => M.ev(`!!document.querySelector(${J(inRow('#phone-home', '.ut-open'))})`), 5000));
        const whole = await M.ev(`(() => { const e = document.querySelector(${J(rowSel('#phone-home'))}), r = e.getBoundingClientRect(); return { l: r.left, r: r.right, wide: e.scrollWidth - e.clientWidth, tall: e.scrollHeight - e.clientHeight,
          doors: [...e.closest('.ut-item').querySelectorAll('.ut-go, .ut-row-buttons .ut-action-exit')].filter((x) => x.getClientRects().length).map((x) => x.classList[x.classList.length - 1]), out: [...e.closest('.ut-item').querySelectorAll('button')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className), page: document.getElementById('phone-home').scrollWidth - document.getElementById('phone-home').clientWidth }; })()`);
        ok(open && whole.l >= 0 && whole.r <= 390 && whole.wide <= 1 && whole.tall <= 1, 'a press on the row opens it in its place, and its words stand whole', { open, whole, miss: M.press.lastMiss }); await M.shot('ja-390-open');
        ok(whole.doors.join() === 'ut-action-exit' && !whole.out.length && whole.page <= 0, '…one door to the terminal, not two, and the words of no button run out of it or out of the phone', whole);
      }
      go = go && await M.press(inRow('#phone-home', lang === 'ja' ? ' .ut-row-buttons .ut-action-exit' : ' .ut-go'));
      ok(!!go && !!(await until(() => M.ev(`(() => { const w = ${winOf('harbor')}; return !!w && app.wm.activeWindowId === w.id && w.element.getClientRects().length > 0 && document.getElementById('phone-home').classList.contains('hidden'); })()`), 15000)), `a press on its button shows that terminal on the phone (${lang})`, M.press.lastMiss);
      const mf = await until(async () => { const f = await M.ev(face('harbor')); return f.face === 'terminal' ? f : null; }, 15000) || await M.ev(face('harbor')); ok(mf.face === 'terminal' && !mf.covers && mf.kept, `…the terminal itself, though this browser keeps Cards for it (${lang})`, mf);
      await list(M); const c = await shows(M, 'harbor', chip, 'waiting');
      ok(c.ok && inside(c.last.chipAt, c.last.cardAt) && c.last.cardAt.r <= 390, `its card says ${chip}, and nothing of it is wider than the phone`, c.last);
      await sleep(400); await M.shot(`${lang}-390-list`); await M.close();
    }
    await D.front();

    console.log('⑤ it goes on');
    say('harbor', 'busy'); const s5 = await shows(D, 'harbor', 'Working', 'working');
    const gone = await until(async () => { const i = (await items()).find((x) => x.id === item.id); return i && i.status !== 'open' ? i : null; }, 10000);
    ok(s5.ok && !!gone && gone.resolvedBy === 'wait-over' && (await openItems()).length === 0, 'the item goes by itself, and the list says that it works', { shown: s5.last, gone: gone && [gone.status, gone.resolvedBy] });

    console.log('⑥ a menu that the person opened, and a key typed into a terminal that waits');
    say('harbor', 'waiting', { waitingFor: 'dialog open', ago: 300000 }); const s6 = await shows(D, 'harbor', 'Open in a terminal', 'waiting');
    ok(s6.ok && s6.last.tip.includes('a menu stands open in its terminal'), 'a menu that the person opened there waits for nobody: the list says what is seen of it at the pointer, and not «waits for you»', s6.last);
    await D.ev(`(() => { const w = ${winOf('pier')}; app.wm.focusWindow(w.id); app.sessions.get(w.id).terminal.focus(); return true; })()`);
    say('pier', 'waiting', { waitingFor: 'input needed', ago: 30000 }); const s7 = await shows(D, 'pier', 'Waits for you', 'waiting');
    await D.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ', text: 'j' }); await D.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'j', code: 'KeyJ' });
    const atQ = Date.now(); tell('state=blocked:app=codex:kind=permission'); await sleep(35000);
    ok(s7.ok && s7.last.tip.includes('its terminal needs an answer') && (await openItems()).length === 0, 'thirty-five seconds on, past the minute of its record, neither has an item: a menu is never told, and the key began the minute of the other anew', { shown: s7.last, items: await openItems() });

    console.log('⑦ two terminals in one window');
    await D.ev(`(() => { const a = ${winOf('harbor')}, b = ${winOf('pier')}; app.wm.createTabChain(a, b); app.wm.focusWindow(a.id); return true; })()`);
    const tab = await until(async () => { const v = await D.ev(seen('pier')); return v.onTab && v.markAt ? v : null; }, 8000), other = await D.ev(seen('harbor'));
    const inBar = await D.ev(`[${winOf('harbor')}, ${winOf('pier')}].filter((w) => w.titleBar.querySelector(':scope > .win-says')).length`);
    ok(!!tab && tab.mark === 'waiting' && tab.word === null && other.onTab && other.mark === 'waiting' && inBar === 0, 'each tab carries the dot of its own terminal, without the word, and none is left beside the tabs', { tab, other, inBar });
    say('pier', 'busy'); const s8 = await until(async () => { const v = await D.ev(seen('pier')); return v.onTab && v.mark === 'working' ? v : null; }, 12000);
    ok(!!s8, 'the one goes on: its dot follows, on the tab', s8);
    await D.shot('en-1280-tabs');
    await D.ev(`(() => { const b = ${winOf('pier')}; app.wm._detachFromChain(b._tabChain, b.id); return true; })()`);
    const apart = await until(async () => { const v = [await D.ev(seen('pier')), await D.ev(seen('harbor'))]; return v.every((x) => !x.onTab && x.markAt && x.word) ? v : null; }, 5000);
    ok(!!apart && J(apart.map((x) => [x.mark, x.word])) === J([['working', 'Working'], ['waiting', 'a menu stands open in its terminal']]) && apart.every((x) => inside(x.markAt, x.barAt)), 'one is taken out of the group: each title bar has its terminal\'s word again, at once, though neither terminal said a new one', apart || [await D.ev(seen('pier')), await D.ev(seen('harbor'))]);

    console.log('⑧ a Codex terminal waits');
    const q4 = await shows(D, 'quay', 'Waits for you', 'waiting'), ofQuay = async (open) => (await items()).find((i) => i.action.sessionId === Q.sid && (i.status === 'open') === open) || null, qi = await until(() => ofQuay(true), 60000, 250);
    ok(q4.ok && q4.last.tip.includes('its terminal asks for a permission') && !!qi && qi.text === 'Quay notes is waiting for you: its terminal asks for a permission' && qi.createdAt >= atQ + 60000 && qi.createdAt < atQ + 85000, 'both say «Waits for you», and after its minute it has its item, in the words of the others', { shown: q4.last, item: qi && [qi.text, qi.createdAt - atQ] });
    await D.shot('en-1280-codex'); tell('state=working:app=codex'); const q5 = await shows(D, 'quay', 'Working', 'working'), over = await until(() => ofQuay(false), 10000);
    ok(q5.ok && !!over && over.resolvedBy === 'wait-over', 'it goes on: the list says so, and the item goes by itself', { shown: q5.last, item: over && [over.status, over.resolvedBy] });
    ok(!/\[says\].*(not read|not filed|not taken back)/.test(hub1.log() + hub.log()), 'and nothing of it failed in either hub', (hub1.log() + '\n' + hub.log()).split('\n').filter((l) => l.includes('[says]')).slice(-6));
  } catch (e) {
    ok(false, 'the suite threw', e && e.stack ? e.stack.split('\n').slice(0, 5).join(' | ') : String(e));
  }
})();

console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(counts.fail ? 1 : 0);
