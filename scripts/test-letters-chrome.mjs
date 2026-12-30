#!/usr/bin/env node
// test-letters-chrome — row B-f955, unit one (主开发 r18790 / r18792): AN ANSWER THAT GROWS, in real pages. A throwaway hub in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP
// (test-codex-waits-chrome's skeleton); `codex` is a stand-in: its app-server is scripts/fixtures/codex-stand-in-app-server.cjs behind the REAL codex-chat-wrapper, through the REAL create path, and it writes an
// answer in a hundred pieces a second. No real codex, no vendor. What a page SHOWS is read fifty times a second, from the drawn card.
//   ① three pages on one conversation: a desk in English, a phone in Chinese, and one that does not say the word (as an older page). Each shows the text as it is written, a beginning of it at every look, never shorter
//      than before, and the whole of it at the end. The first two get the letters alone, some ten times a second; the third the whole text each time, and as seldom
//   ② a frame of letters that never reaches a page: it asks (through the hub's own socket handler) and goes on before the end; a page that is opened in the middle of an answer, and one whose link is cut in the middle: both have the
//      whole of it so far, and go on before it ends
//   ③ a Stop in the middle of an answer: what was written until then stands on every page
//   ④ the hub starts again in the middle of an answer: every page goes on before it ends, in the one card, and has the whole of it at the end
//   ⑤ RED: a page that does not take the letters shows the first ones until the answer ends
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify;
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const SHOTS = process.env.VS_UI_SHOTS_DIR || null;

const TMP = scratchDir('stmp-letters-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('letters-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), WORK = path.join(home, 'work', 'harbour');
for (const d of [bin, chromeHome, WORK, path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the answer: every sentence has its day, so a piece that is missing, twice or out of its place is seen ──
const DAY = (n) => `Day ${n}: the lamp on the north pier is out, and ${n + 3} boats lie behind the wall.${n % 4 ? ' ' : '\n\n'}`;
const PIECES = Array.from({ length: 600 }, (_, i) => DAY(i + 1)).join('').match(/\s*\S{1,5}|\s+$/g), upTo = (n) => PIECES.slice(0, n).join(''), bare = (s) => s.replace(/\s+/g, '');
const WRITE = path.join(root, 'write.json'), SAID = path.join(root, 'said.json'), GO = path.join(root, 'go.json'), END = path.join(root, 'end'), THREAD = '019b0000-0000-7000-8000-00000000f955';
// …written by the stand-in: once WRITE holds {id, n}, n pieces of the item `id` go out at a hundred a second, then the item whole; without `n` it writes on until GO says how many `more`, so no scene is a race with its end. What it has
// written so far stands in SAID. Its turn's end stops it
fs.writeFileSync(path.join(bin, 'codex'), `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
const fs = require('fs'), PIECES = ${J(PIECES)}, say = (method, params) => process.stdout.write(JSON.stringify({ method, params }) + '\\n');
Object.assign(process.env, { STAND_IN_TIMED_TURNS: '1', STAND_IN_TURN_MS: '80', STAND_IN_END_FILE: ${J(END)}, STAND_IN_THREAD: ${J(THREAD)} });
let turnId = null, job = null; const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (b, ...a) => { for (const l of String(b).split('\\n')) { if (l.includes('"turn/started"')) turnId = JSON.parse(l).params.turn.id; if (l.includes('"turn/completed"')) { turnId = null; if (job) { clearInterval(job.t); job = null; } } } return write(b, ...a); };
setInterval(() => {
  if (job || !turnId) return; let w = null; try { w = JSON.parse(fs.readFileSync(${J(WRITE)}, 'utf8')); fs.unlinkSync(${J(WRITE)}); } catch { return; }
  const at = { threadId: ${J(THREAD)}, turnId }, t0 = Date.now(); let n = 0, goal = w.n || PIECES.length; say('item/started', { ...at, item: { type: 'agentMessage', id: w.id, text: '' } });
  job = { t: setInterval(() => {
    if (!w.n) { try { const g = JSON.parse(fs.readFileSync(${J(GO)}, 'utf8')); fs.unlinkSync(${J(GO)}); goal = Math.min(PIECES.length, n + g.more); } catch { } }
    const due = Math.min(goal, Math.floor((Date.now() - t0) / 10)); while (n < due) say('item/agentMessage/delta', { ...at, itemId: w.id, delta: PIECES[n++] });
    fs.writeFileSync(${J(SAID)} + '.t', JSON.stringify({ id: w.id, n, done: n >= goal })); fs.renameSync(${J(SAID)} + '.t', ${J(SAID)});
    if (n >= goal) { clearInterval(job.t); job = null; say('item/completed', { ...at, item: { type: 'agentMessage', id: w.id, text: PIECES.slice(0, n).join('') } }); }
  }, 10) };
}, 20);
require(${J(path.join(repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'))});
`, { mode: 0o755 });
const said = () => { try { return JSON.parse(fs.readFileSync(SAID, 'utf8')); } catch { return {}; } };
let answers = 0; const begin = (n = 0) => { const id = `letters_${++answers}`; fs.writeFileSync(WRITE + '.t', J({ id, n })); fs.renameSync(WRITE + '.t', WRITE); return id; };
const wrote = (id, n, ms = 30000) => until(() => { const s = said(); return s.id === id && s.n >= n ? s : null; }, ms, 20);
/** one that writes on ends after so many `more` → how many it wrote in all */
const finish = async (id, more) => { fs.writeFileSync(GO + '.t', J({ more })); fs.renameSync(GO + '.t', GO); const s = await until(() => { const x = said(); return x.id === id && x.done ? x : null; }, 30000, 20); return s ? s.n : 0; };

// ── the hub and the browser ──
// no real program of a stand-in's name is in reach of it (r19540): asked before anything is started
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [bin, pathWithout(['codex'])].join(':'), HOME: home, CODEX_CMD: path.join(bin, 'codex'), VIBESPACE_OPENCODE_SERVE: '0', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['codex'], searchPath: HUB_ENV.PATH, roots: [root] });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), J({ 'agents.stopBookkeepingNudge': false }));   // VibeSpace's own reminder at an answer's end is a turn more: off here
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws');
/** one CDP socket → its `cdp` */
const speak = async (url) => {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  return (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(J({ id, method, params })); });
};
const version = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).webSocketDebuggerUrl, 30000, 250);
if (!version) { console.error('✗ chrome never answered on its port'); process.exit(1); }
const browser = await speak(version);

// ── a page: a browser context of its own. `older`: its attach leaves the word out, as a page of before does. What its socket brings of an answer is noted: when, which frame, how long ──
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`, BOX = `${VIEW}._container.querySelector('textarea.chat-input')`;
const LINK = `(() => { const W = window.WebSocket; window.__in = []; window.WebSocket = class extends W {
  constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (typeof e.data !== 'string' || !e.data.startsWith('{"type":"msg"')) return; const m = JSON.parse(e.data); if (m.op === 'letters' && window.__drop > 0) { window.__drop--; e.stopImmediatePropagation(); return; } window.__in.push({ at: performance.now(), op: m.op, id: m.id || (m.message && m.message.id), seq: m.seq, bytes: e.data.length }); }); }
  send(d) { if (typeof d === 'string' && d.includes('"letters-ask"')) window.__asked = (window.__asked || 0) + 1; if (window.__older && typeof d === 'string' && d.includes('"letters",')) { window.__cut = (window.__cut || 0) + 1; d = d.replace('"letters",', ''); } return super.send(d); } }; })();`;
const tab = async (lang, width, height, { mobile = false, older = false } = {}) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId });
  const cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const press = realClicker({ evalJs: ev, cdp });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__older = ${older};${LINK}` });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await ev(`(localStorage.setItem('vibespace.lang', ${J(lang)}), window.__before = true)`); await cdp('Page.reload');
  const up = await until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);
  const p = {
    ev, press, up, front: () => cdp('Page.bringToFront'),
    open: async (sid) => { await ev(`(window.__sid = ${J(sid)}, app.attachSession(${J(sid)}, 'Harbour log', ${J(WORK)}, { mode: 'chat', backend: 'codex' }), true)`); if (!(await until(() => ev(`!!${VIEW} && !!${BOX}`), 20000))) return false;
      return !!(await until(async () => { await ev(`(app.wm.revealWindow([...app.sessions].find(([, v]) => v.sessionId === window.__sid)[0]), true)`); if (mobile) await sleep(700); return ev(`${BOX}.getClientRects().length > 0`); }, 10000)); },
    /** what the page shows of the next answer (`there`: of the newest that stands) is looked at fifty times a second from now on: its length at each change, and where it was no beginning of the text */
    watch: (there = false) => ev(`(() => { const whole = ${J(bare(PIECES.join('')))}, s = window.__s = { lens: [], bad: [], back: 0, id: null, old: new Set(${there} ? [] : ${VIEW}._messages.map((m) => m.id)) }; window.__in.length = 0; clearInterval(window.__look);
      window.__look = setInterval(() => { const v = ${VIEW}, m = v && [...v._messages].reverse().find((x) => !s.old.has(x.id) && x.role === 'assistant' && x.content && x.content[0] && x.content[0].type === 'text'), t = m && /^\\s*Day/.test(m.content[0].text) && v._elements.get(m.id)?.querySelector('.chat-text'); if (!t || (s.id && s.id !== m.id && !s.moved)) return;
        s.id = s.id || m.id; const now = t.textContent.replace(/\\s+/g, ''); if (s.lens.at(-1) === now.length) return; if (!whole.startsWith(now)) s.bad.push(now.slice(-30)); if (now.length < (s.lens.at(-1) || 0)) s.back++; s.lens.push(now.length); }, 20); return true; })()`),
    /** …a restarted hub gives the cards new names */
    renamed: () => ev('(window.__s && (window.__s.moved = true, window.__s.old = new Set()), true)'),
    seen: () => ev(`(({ lens, bad, back, id }) => { const mine = window.__in.filter((f) => f.id === id), l = mine.filter((f) => f.op === 'letters'), e = mine.filter((f) => f.op === 'edit'); return { steps: lens.length, last: lens.at(-1) || 0, first: lens[0] || 0, bad, back, letters: l.length, whole: e.filter((f) => !Number.isInteger(f.seq)).length, numbered: e.filter((f) => Number.isInteger(f.seq)).length,
      bytes: mine.reduce((n, f) => n + f.bytes, 0), secs: mine.length ? (mine.at(-1).at - mine[0].at) / 1000 : 0, cut: window.__cut || 0 }; })(window.__s)`),
    /** the cards of text behind the person's last message (the stand-in's own word of it left out) */
    cards: () => ev(`(() => { const m = ${VIEW}._messages; let i = m.length - 1; while (i >= 0 && m[i].role !== 'user') i--; return m.slice(i + 1).filter((x) => x.role === 'assistant' && x.content?.[0]?.type === 'text' && !/^working on/.test(x.content[0].text)).length; })()`),
    has: (n, ms = 10000) => until(() => ev(`window.__s.lens.at(-1) === ${bare(upTo(n)).length}`), ms, 50),
    shot: async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`${name}-${lang}-${width}.png`); },
  };
  return p;
};
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); ws.on('error', () => { }); await new Promise((r) => ws.on('open', r));

try {
  const desk = await tab('en', 1280, 800), phone = await tab('zh', 390, 844, { mobile: true }), older = await tab('en', 1000, 700, { older: true }), three = [desk, phone, older];
  ws.send(J({ type: 'create', backend: 'codex', mode: 'chat', cwd: WORK, reqId: 'cr-1' })); const made = await until(() => frames.find((m) => m?.type === 'created' && m.reqId === 'cr-1'), 20000), sid = made && made.sessionId;
  const opened = []; for (const p of three) opened.push(!!sid && !!p.up && await p.open(sid));
  ok(opened.every(Boolean), 'a Codex conversation begins through the real create path and stands open in three pages', { sid, opened, frames: frames.slice(-2) });
  const turn = async (text) => { await desk.ev(`(app.ws.send({ type: 'chat-input', sessionId: window.__sid, text: ${J(text)}, msgId: 'm-${++seq}' }), true)`); return !!(await until(() => desk.ev(`!!${VIEW}._chatInput?.isStreaming`), 15000)); };
  const over = async () => { fs.writeFileSync(END, ''); return !!(await until(() => desk.ev(`!${VIEW}._chatInput?.isStreaming`), 15000)); };
  const all = async (pages, fn) => { const r = []; for (const p of pages) r.push(await fn(p)); return r; };

  console.log('① three pages and one answer');
  const runs = await turn('HOLD-1 Read me the harbour log'); await all(three, (p) => p.watch()); const N = 600, a1 = begin(N); await wrote(a1, 260); await all(three, (p) => p.shot('it-writes')); await wrote(a1, N);   // (its frames are counted: nothing is lost here)
  const whole = await all(three, (p) => p.has(N)), [d, f, o] = await all(three, (p) => p.seen());
  ok(runs && whole.every(Boolean) && [d, f, o].every((s) => !s.bad.length && !s.back && s.steps > 20), 'each shows the text as it is written: at every look a beginning of it, never shorter than before, and the whole of it at the end', { whole, d, f, o });
  ok([d, f].every((s) => s.letters >= 30 && s.letters <= N / 10 + 3 && s.whole === 0 && s.numbered === 1 && s.cut === 0), 'the two that say the word get the letters, some ten times a second for a hundred pieces, and the whole text once, with the end', { d, f });
  ok(o.cut > 0 && o.letters === 0 && o.whole >= 30 && o.whole <= N / 10 + 3 && o.numbered === 1, 'the one that does not say it gets the whole text each time, as seldom', o);
  ok(d.bytes < 10 * upTo(N).length && o.bytes > 4 * d.bytes, 'so what goes to a page is its text and the envelopes of the frames, not the text again with each', { text: upTo(N).length, letters: d.bytes, whole: o.bytes });
  await sleep(400); await all(three, (p) => p.shot('it-has-ended')); const quiet1 = await over();

  console.log('② a frame that is lost, a page that comes in the middle, and one whose link is cut');
  const runs2 = await turn('HOLD-2 And once more'); await all(three, (p) => p.watch()); const a2 = begin(); await wrote(a2, 100);
  await phone.ev('(window.__asked = 0, window.__drop = 1, true)'); await until(() => phone.ev('window.__drop === 0'), 10000, 20); const lostAt = said().n; await wrote(a2, lostAt + 200); const healed = await phone.seen(), asks = await phone.ev('window.__asked');
  ok(asks >= 1 && asks <= 3 && healed.last > bare(upTo(lostAt + 50)).length && !healed.bad.length && !healed.back, 'one frame of letters never reaches a page: it asks the hub, and goes on while the answer is still written', { asks, lostAt, healed });
  // what the late page must begin with: all that the hub had when it asked — another page showed it by then (what the program has written is ahead of the hub by its pace)
  const late = await tab('en', 1100, 720), M = (await desk.seen()).last, lateOpen = !!late.up && await late.open(sid); await late.watch(true); const cutAt = said().n; await desk.ev('(app.ws.ws.close(), true)');
  const cut = !!(await until(() => desk.ev('!app.ws.connected'), 5000, 10)), linked = !!(await until(() => desk.ev('app.ws.connected'), 15000, 20)), from2 = said().n; await wrote(a2, from2 + 200); const mid2 = await all([desk, late], (p) => p.seen()), T2 = await finish(a2, 200);
  const four = [...three, late], whole2 = await all(four, (p) => p.has(T2, 20000)), s2 = await all(four, (p) => p.seen());
  ok(quiet1 && runs2 && lateOpen && cut && linked && mid2.every((s) => s.last > bare(upTo(from2)).length && s.last < bare(upTo(T2)).length) && whole2.every(Boolean) && s2.every((s) => !s.bad.length), 'both have the whole of it so far and go on while it is still written, to its end', { M, cutAt, cut, linked, from2, mid2, whole2, s2 });
  ok(M >= bare(upTo(100)).length && s2[3].first >= M && s2[3].steps > 3 && s2.every((s) => s.back === 0), 'the one that came late begins with what was written by then, not with the next letters; and on none of the four a letter was ever taken away', { first: s2[3].first, by: M, steps: s2.map((s) => s.steps), back: s2.map((s) => s.back) });
  await late.shot('came-late'); const quiet2 = await over();

  console.log('③ a Stop in the middle of an answer');
  const runs3 = await turn('HOLD-3 And the rest'); await all(four, (p) => p.watch()); const a3 = begin(); await wrote(a3, 150); await desk.front(); const stopped = await desk.press(`(${VIEW}._container.querySelector('.chat-interrupt-btn'))`);
  const idle = !!(await until(() => desk.ev(`!${VIEW}._chatInput?.isStreaming`), 15000)), S = said(), whole3 = await all(four, (p) => p.has(S.n, 5000)), s3 = await all(four, (p) => p.seen()), status = await all(four, (p) => p.ev(`${VIEW}._messages.find((m) => m.id === window.__s.id)?.status`));
  ok(quiet2 && runs3 && stopped === true && idle && S.id === a3 && S.n >= 150 && !S.done && whole3.every(Boolean) && s3.every((s) => !s.bad.length && !s.back) && status.every((x) => x && x !== 'streaming'), 'what was written until then stands on every page, to the last letter, and its card is at its end', { stopped, idle, S, whole3, s3, status });
  await desk.shot('stopped');

  console.log('④ the hub starts again in the middle of an answer');
  const runs4 = await turn('HOLD-4 From the beginning'); await all(four, (p) => p.watch()); const a4 = begin(); await wrote(a4, 300); await all(four, (p) => p.renamed()); hub.stop({ hubOnly: true }); const down = !!(await until(() => desk.ev('!app.ws.connected'), 15000));
  const again = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-again' }), upAgain = !!(await again.ready()), on = await all(four, (p) => until(() => p.ev('app.ws.connected'), 60000, 250)), midway = said().n; await wrote(a4, midway + 300); const mid4 = await all(four, (p) => p.seen()), cards4 = await all(four, (p) => p.cards()), T4 = await finish(a4, 200);
  const whole4 = await all(four, (p) => p.has(T4, 20000)), s4 = await all(four, (p) => p.seen()), cardsEnd = await all(four, (p) => p.cards());
  ok(runs4 && down && upAgain && on.every(Boolean) && mid4.every((s) => s.last > bare(upTo(midway)).length && s.last < bare(upTo(T4)).length) && whole4.every(Boolean) && s4.every((s) => !s.bad.length), 'every page goes on while it is still written, and has the whole of it at the end', { runs4, down, upAgain, midway, mid4, whole4, s4 });
  ok([...cards4, ...cardsEnd].every((n) => n === 1), 'in the one card that it began in, on every page, in the middle and at the end', { cards4, cardsEnd });
  await desk.shot('the-hub-started-again');

  console.log('⑤ RED');
  const quiet4 = await over(); await desk.ev(`(${VIEW}._onLetters = () => { }, true)`); const runs5 = await turn('HOLD-5 The last one');
  await all([desk, late], (p) => p.watch()); const a5 = begin(); await wrote(a5, 250); const during = await all([desk, late], (p) => p.seen()), T5 = await finish(a5, 50), whole5 = await all([desk, late], (p) => p.has(T5)), after = await desk.seen();
  ok(quiet4 && runs5 && during[0].steps === 1 && during[0].last < 20 && during[0].letters > 10 && during[1].steps > 10 && whole5.every(Boolean) && after.steps === 2, 'a page that does not take the letters shows the first ones, and nothing more, until the answer ends; its neighbour goes on', { quiet4, runs5, during, whole5, after });
  fs.writeFileSync(END, '');
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
