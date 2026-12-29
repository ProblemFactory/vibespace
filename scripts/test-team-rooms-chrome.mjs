#!/usr/bin/env node
// THE PERSON TALKS WITH A TEAM, WITH REAL PRESSES (row B-5418, 主开发 r18284 / r18288, lane bl-design). A THROWAWAY hub in a git worktree + headless Chrome over raw CDP; every conversation is a stand-in `claude` behind the
// real wrapper, which keeps its record as the program does. What the agents do they do by the real commands (data/bin/vibespace-team, -msg, -ask), each with its own sign-in.
//   ① a press on the lead's card opens the talk, in the room of all; whoever comes into the team comes into the list
//   ② what names nobody the lead takes, and the box says so before; the last words of its turn come back by themselves; @ and a name reach another one, who is seen writing; a list and a table look as they do in a chat, and words cut short lead to the chat that has them all
//   ③ a press on a member's card opens the room of that one alone: what is written there stands once, in its chat too, and what is written in the chat stands here; at both boxes it is said that the lead can read it
//   ④ a report in the middle of a turn: it stands there, the turn's last words behind a press; one that comes while another room is open is a number on its row and on the lead's card, until the room is opened; what is said while the connection is down stands there once it is back
//   ⑤ what a member asks stands under the talk: a half-written answer outlives what comes meanwhile, and once it is sent the question is gone here and in For you; one that is closed elsewhere stays under the one who writes, until they leave it
//   ⑥ one that is stopped is started by what is written to it, and the box says so before · ⑦ a small group: made by choosing two, left, joined again; two members among themselves are read and not written to
//   ⑧ what was typed in a room is there when the person comes back to it, and when its member has left the team · ⑨ loaded again, in zh: the same room · ⑩ a phone: the list or one room, nothing wider than the screen
//   ⑪ RED: five rules taken out and the page built anew: a card's press, a room that stays, a talk that is read again as a turn ends, last words behind a press, words laid out by their Markdown; and a team that is put away says so where somebody is chosen to talk to
// What can be judged without a page ⇒ test-team-rooms (fast); who may read, write and be started ⇒ test-team-room, test-private-room (fast).
//   SHOTS (--shots <dir> or VS_UI_SHOTS_DIR): the room of all, a private one, a question, a stopped one, a small group, the phone; en and zh
// Run: node scripts/test-team-rooms-chrome.mjs   (SKIPs without chrome or dtach)
import { anchored, freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, fixtureSid, realClicker, scratchDir } from './scratch.mjs';
import { execFile, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { DONE, FINE, teamStandIn } from './lib/team-stand-in.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of the browser's start…

const SCRUB_TMP = scratchDir('stmp-team-rooms-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // …which drops the run's TMPDIR: this suite's own
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — no conversation can be started here'); process.exit(0); }
const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
const { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-team-rooms-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ── the world: a hub of this tree over a HOME of its own ──
const [PORT, CDP_PORT] = await freePorts(2), BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('team-rooms-chrome'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), stubDir = path.join(root, 'stub'), CWD = path.join(fakeHome, 'harbour'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
for (const d of [stubDir, CWD, chromeHome, profile, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(fakeHome, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'person@example.test', billingType: 'stripe_subscription' } }));   // (the program's own sign-in, as a Mac says it: a subscription, so members may run on it)
const { fixtureLitter } = require('../src/fixture-guard.js'), REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
// THE STAND-IN (scripts/lib/team-stand-in.mjs): behind the real wrapper, with a record and an inbox as the program has them
const STUB = path.join(stubDir, 'claude'), STARTS = path.join(stubDir, 'starts.log'); fs.writeFileSync(STARTS, ''); fs.writeFileSync(STUB, teamStandIn({ dir: stubDir, sid: fixtureSid('0').slice(0, -12) }), { mode: 0o755 });
const starts = () => fs.readFileSync(STARTS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: STUB, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VIBESPACE_TEAMS_OPEN: '1' } });   // (teams are not open yet: src/team-record.js)
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,960', `--user-data-dir=${profile}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, polls: 40, everyMs: 250 });
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch { } }; process.on('exit', cleanup);   // (the hub and everything it started end with hub-boot's own end)
const pend = new Map(), pageErrors = [];
armWatchdog({ capMs: 540e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
const WebSocket = require('ws'), sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r)); let seq = 0;
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') { const x = m.params.exceptionDetails; pageErrors.push(String((x.exception && x.exception.description) || x.text).slice(0, 400)); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const click = realClicker({ evalJs, cdp }), shot = async (name) => { if (!SHOTS) return; await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); };
const api = async (method, p, body) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', Origin: BASE }, ...(body ? { body: J(body) } : {}) }); return r.json().catch(() => null); };

/** THE LEG: `read` (an expression of the page, or a function) is asked until `holds` says yes; → the last answer. The bound is far past what any of them takes: a leg judges what stands, never how fast */
async function see(name, read, holds, ms = 30000) {
  const end = Date.now() + ms; let v = null, yes = false, threw = null;
  for (;;) { try { v = await (typeof read === 'string' ? evalJs(read) : read()); yes = !!holds(v); threw = null; } catch (e) { threw = String((e && e.message) || e).slice(0, 300); } if (yes || Date.now() > end) break; await sleep(150); }
  ok(yes, name, yes ? null : threw ? { threw, v: brief(v) } : brief(v)); return v;
}
/** what a red says of a talk: its last lines (a red's words are cut) */
const brief = (v) => (!v || typeof v !== 'object' || Array.isArray(v) ? v : Array.isArray(v.lines) ? { earlier: Math.max(0, v.lines.length - 4), lines: v.lines.slice(-4), ...Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'lines')) } : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x && Array.isArray(x.lines) ? brief(x) : x])));
/** a real press on what an expression names; one that did not land is a red with the reason */
async function press(what, expr) {
  const end = Date.now() + 20000; let why = null;
  for (;;) { try { if (await click(`(${expr})`)) return true; why = (click.lastMiss && click.lastMiss.why) || 'it is not there'; } catch (e) { why = String((e && e.message) || e).slice(0, 300); } if (Date.now() > end) break; await sleep(200); }
  ok(false, `HARNESS: the press on ${what} did not land`, why); return false;
}

// ── the page's own places ──
const ASK = `[...document.querySelectorAll('.dialog-overlay .dialog')].filter((d) => d.id !== 'dialog-new-session' && d.getClientRects().length).pop()`, TOASTS = `[...document.querySelectorAll('.global-toast')].map((x) => x.textContent)`;
let T = null;   // the team
const BLOCK = () => `[...document.querySelectorAll('.team-block')].find((e) => e._teamOf === ${J(T)})`, NAMED = (n) => `[...${BLOCK()}.querySelectorAll('.session-card-name')].find((e) => e.textContent.trim() === ${J(n)})`;
/** a member's card stands below its lead's once the block is unfolded */
const cardOf = async (n) => { if (!(await evalJs(`!!${BLOCK()}.querySelector('.team-kids')`))) await press('the fold', `${BLOCK()}.querySelector('.team-fold')`); return press(`${n}’s card in the list`, NAMED(n)); };
const WIN = () => `[...app.wm.windows.values()].find((w) => w._talkOf === ${J(T)})`, TALK = () => `(${WIN()} || { content: null }).content`, PANE = () => `${TALK()}.querySelector('.team-t-pane.on')`;
const text = `const text = (e) => (e ? e.textContent.trim() : null);`;
/** the rooms as they stand in the list */
const ROOMS = () => `(() => { const p = ${TALK()}; if (!p) return null; ${text} const row = (b) => ({ name: text(b.querySelector('.team-t-name')), on: b.classList.contains('on'), lead: !!b.querySelector('.badge-team-lead'), waits: !!b.querySelector('.badge-team-waits'), news: text(b.querySelector('.badge-team-news')), last: text(b.querySelector('.team-t-l2')) });
  return { title: ${WIN()}.title, rooms: [...p.querySelectorAll('.team-t-room')].map(row), fold: text(p.querySelector('.team-t-fold')), card: text(${BLOCK()} && ${BLOCK()}.querySelector('.team-lead .badge-team-news')) }; })()`;
const ROOM = (n) => `[...${TALK()}.querySelectorAll('.team-t-room')].find((b) => b.querySelector('.team-t-name').textContent.trim() === ${J(n)})`;
/** the room that is open: its head, every line of talk in it, and what stands over the box */
const OPEN = () => `(() => { const p = ${TALK()} && ${PANE()}; if (!p) return null; ${text} const f = p.querySelector('.chanwin-foot'), b = f.querySelector('textarea'), asks = p.querySelector('.team-t-asks');
  return { head: text(p.querySelector('.chanwin-title-row b')), says: text(p.querySelector('.team-t-bar .chanwin-meta')), empty: text(p.querySelector('.chanwin-empty')), note: text(f.querySelector('.chanwin-note')), closed: text(f.querySelector('.chanwin-readonly')), box: b ? b.value : null, typ: text(p.querySelector('.team-t-typ')), asks: asks && !asks.hidden ? [...asks.querySelectorAll('.ut-item')].map((x) => x.textContent) : [],
    lines: [...p.querySelectorAll('.chanwin-list .chanmsg:not(.chanmsg-sys)')].map((e) => ({ me: e.classList.contains('chanmsg-self'), who: text(e.querySelector('.chanmsg-head b')), text: text(e.querySelector('.chanmsg-body')), sent: e.classList.contains('team-t-sent'), words: !!e.querySelector('.chanmsg-words'), strong: !!e.querySelector('.chanmsg-body strong'), quote: text(e.querySelector('.team-t-quote')), behind: [...e.querySelectorAll('.team-t-all')].map((x) => x.textContent) })) }; })()`;
const says = (v, words, me) => (v ? v.lines.filter((l) => l.me === me && (l.text || '').includes(words)) : []), BOX = () => `${PANE()}.querySelector('.chanwin-foot textarea')`;
const toRoom = async (n) => { await press(`the room «${n}»`, ROOM(n)); return see(`the room «${n}» is open`, OPEN(), (v) => v && v.head === n); };
const write = async (words) => { await press('the box', BOX()); await cdp('Input.insertText', { text: words }); }, send = () => press('Send', `${PANE()}.querySelector('.chanwin-composer-row .mounts-btn-primary')`);
const CHAT = (n) => `[...app.wm.windows.values()].find((w) => w.content && w.content.querySelector('.chat-message-list') && String(w.title).includes(${J(n)}))`;
const stateOf = async () => { const r = await api('GET', `/api/teams/${encodeURIComponent(T)}`); if (!r || !r.ok || !r.team) throw new Error(`the hub does not say how the team stands: ${J(r)}`); return r.team; }, keyOf = async (n) => ((await stateOf()).members.find((m) => m.name === n) || {}).key || null;
/** the real command, as that conversation runs it → { code, text } */
const asAgent = (key, tool, args) => new Promise((done) => {
  const who = JSON.parse(fs.readFileSync(path.join(stubDir, `env-${key.slice(key.indexOf(':') + 1)}.json`), 'utf8'));
  execFile(process.execPath, [path.join(wt, 'data', 'bin', tool), ...args], { cwd: CWD, timeout: 90000, env: { PATH: process.env.PATH, HOME: fakeHome, VIBESPACE_API: who.api, VIBESPACE_SESSION_TOKEN: who.token } }, (e, so, se) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, text: `${so}${se}`.trim() }));
});
const did = async (what, key, tool, args) => { const r = await asAgent(key, tool, args); ok(r.code === 0, what, r); return r; };
/** the long work of that one ends now */
const ends = (key) => fs.writeFileSync(path.join(stubDir, `end-${key.slice(key.indexOf(':') + 1)}`), '1');
/** what its program has in its own record, as text */
const recordOf = (key) => { const id = key.slice(key.indexOf(':') + 1), at = path.join(fakeHome, '.claude', 'projects'); for (const d of fs.readdirSync(at)) { const f = path.join(at, d, `${id}.jsonl`); if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8'); } return ''; };
const times = (hay, needle) => hay.split(needle).length - 1;
/** the page's connection to the hub, down and up again: while it is held no try to connect is made */
const drop = () => evalJs(`(() => { const w = app.ws; window.__held = false; w.connect = () => { window.__held = true; }; w.ws.close(); return true; })()`), back = () => evalJs(`(() => { const w = app.ws; delete w.connect; if (window.__held) w.connect(); return true; })()`);
/** the last words that are laid out with a list and a table, as they stand in the open room */
const LAID = () => `(() => { const b = [...${PANE()}.querySelectorAll('.chanmsg-body')].find((e) => e.textContent.includes('Two things first:')); if (!b) return null; const box = (e) => e.getBoundingClientRect(), li = b.querySelector('li'), p = b.querySelector('p'), tb = b.querySelector('table'); return { breaks: getComputedStyle(b).whiteSpace, indent: li ? Math.round(box(li).left - box(b).left) : null, gap: li ? Math.round(box(li).top - box(p).bottom) : null, line: tb ? parseFloat(getComputedStyle(tb.querySelector('td')).borderTopWidth) : null, framed: !!tb && tb.parentElement.className === 'chat-table-wrap' }; })()`, laidOut = (v) => !!v && v.breaks === 'normal' && v.indent >= 16 && v.gap >= 0 && v.gap <= 12 && v.line > 0 && v.framed;
let armed = false;
const boot = async (lang) => {
  if (!armed) { armed = true; await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); }
  await loadPage(cdp, `${BASE}/`); if ((await evalJs(`localStorage.getItem('vibespace.lang') || 'en'`)) !== lang) { await evalJs(`localStorage.setItem('vibespace.lang', ${J(lang)})`); await loadPage(cdp, `${BASE}/`); }
  await see(`the page is up (${lang})`, `!document.getElementById('loading-screen') && !!app.sidebar && app.sidebar._tasksLoaded === true`, (v) => v === true, 60000);
  await evalJs(`(() => { const s = app.sidebar; s._tabTouched = true; s._activeTab = 'tasks'; s._boardView = 'groups'; if (!s.isOpen && innerWidth > 900) s.toggle(true); s._updateTabs(); s._render(); return true; })()`);
};
const MASTER = 'Harbour master';

try {
  ok(await hub.ready(), 'the hub answers', 'no answer'); await boot('en');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); await new Promise((r) => ws.on('open', r));
  ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, sessionName: MASTER, reqId: 'lead' })); await see('a conversation runs', () => starts().length, (v) => v === 1, 60000); const LEAD = `claude:${starts()[0].sid}`;
  const made = await see('it leads a team', async () => { const r = await api('POST', '/api/teams', { title: 'Harbour crew', lead: LEAD }); return r && r.ok ? r : (await api('GET', '/api/tasks')).tasks.some((g) => g.led) ? { ok: true, late: true } : r; }, (v) => v && v.ok === true, 60000);
  T = ((await api('GET', '/api/tasks')).tasks || []).find((g) => g.led)?.id; if (!T) throw new Error(`no team: nothing after this can be judged: ${J(made)}`);

  console.log('① the talk, from the lead’s card');
  await see('its card is in the list', `!!${BLOCK()} && !!${NAMED(MASTER)}`, (v) => v === true); await press('the lead’s card', NAMED(MASTER));
  await see('the talk is open, in the room of all; the lead has a room of its own', ROOMS(), (v) => v && v.title === 'Harbour crew: talk' && J(v.rooms.map((r) => [r.name, r.on, r.lead])) === J([['Whole team', true, false], [MASTER, false, true]]) && v.fold === null);
  await see('nobody has said anything, and the box says who takes the first word', OPEN(), (v) => v && v.head === 'Whole team' && v.lines.length === 0 && v.empty === 'The team is made. Its lead does not start before you say the first word.' && v.note === `${MASTER} takes it. Write @ and a name to reach somebody else.`);
  await did('the lead opens a member with its first task', LEAD, 'vibespace-team', ['open', 'Pilot', '--for', 'Charts the route', '--model', 'sonnet', '--say', 'Say that you are there']); await did('and a second one', LEAD, 'vibespace-team', ['open', 'Cook', '--for', 'Writes the notes', '--model', 'sonnet', '--say', 'Say that you are there']);
  const PILOT = await keyOf('Pilot'), COOK = await keyOf('Cook'); await see('both have a room, each with what it is for', ROOMS(), (v) => v && J(v.rooms.map((r) => [r.name, r.last])) === J([['Whole team', v.rooms[0].last], [MASTER, ''], ['Pilot', 'Charts the route'], ['Cook', 'Writes the notes']]));

  console.log('② the room of all');
  await write('Where do we stand?'); await send(); await see('what was written stands there, and the last words of the lead’s turn come back by themselves, marked as such and as Markdown', OPEN(), (v) => v && v.box === '' && says(v, 'Where do we stand?', true).length === 1 && says(v, FINE, false).length === 1 && says(v, FINE, false)[0].words && says(v, FINE, false)[0].strong && says(v, FINE, false)[0].who === MASTER, 60000);
  ok(times(recordOf(LEAD), 'Where do we stand?') >= 1 && times(recordOf(PILOT), 'Where do we stand?') === 0, 'the lead has it in its chat, nobody else was called', { lead: times(recordOf(LEAD), 'Where do we stand?'), pilot: times(recordOf(PILOT), 'Where do we stand?') }); await shot('all-en');
  await write('@Pil'); const OFFERED = `[...${PANE()}.querySelectorAll('.chan-mention-item')].find((e) => e.textContent === 'Pilot')`; await see('Pilot is offered behind the @', `!!${OFFERED}`, (v) => v === true); await click(`(${OFFERED})`);   // (it takes the name as the pointer goes down and closes: no click lands on it. The box says whether it took)
  await see('pressed, the name stands in the box', OPEN(), (v) => v && v.box === '@Pilot '); await cdp('Input.insertText', { text: 'LONG-TASK: chart the route' }); await see('the box says whom it reaches now', OPEN(), (v) => v && v.note === 'Goes to Pilot' && v.box.startsWith('@Pilot'));
  await send(); await see('Pilot is seen writing', OPEN(), (v) => v && v.typ === 'Pilot: writing…', 60000); ends(PILOT); await see('its turn over, its last words stand there and nobody is writing', OPEN(), (v) => v && says(v, DONE, false).length === 1 && says(v, DONE, false)[0].who === 'Pilot' && !v.typ, 60000);
  ok(!recordOf(LEAD).includes('chart the route'), 'the lead was not called for it', recordOf(LEAD).slice(-300));
  await write('TABLE-TASK: the berths'); await send(); await see('a list and a table among the last words are laid out as in a chat', LAID(), laidOut, 60000); await shot('laid-en');
  await write('ESSAY-TASK: the quay'); await send(); const CUT = `[...${PANE()}.querySelectorAll('.chanmsg-words')].find((e) => e.textContent.startsWith('The last words of its turn, cut short'))`; await see('words too long for a room are cut short, and that is said', `!!${CUT}`, (v) => v === true, 60000);
  await press('the word that the rest is in its chat', CUT); await see('it leads to the chat that has them all, and not to the room of that one', `({ chat: !!${CHAT(MASTER)}, open: (${OPEN()} || {}).head })`, (v) => v.chat && v.open === 'Whole team'); await evalJs(`(app.wm.closeWindow(${CHAT(MASTER)}.id), true)`);

  console.log('③ one of them alone');
  await cardOf('Pilot'); const first = await see('its room is open, with what it is for and who can read along', OPEN(), (v) => v && v.head === 'Pilot' && v.says === 'Charts the route' && v.note === 'The lead can look up what the two of you say.');
  ok(first && !says(first, 'Say that you are there', true).length && !J(first.lines).includes('chart the route'), 'what its lead and the room of all said to it is no part of this talk', first && first.lines);
  await write('Which way is the wind?'); await send(); await see('what was written stands there once, and the answer below it, as Markdown', OPEN(), (v) => v && says(v, 'Which way is the wind?', true).length === 1 && !says(v, 'Which way is the wind?', true)[0].sent && says(v, FINE, false).length === 1 && says(v, FINE, false)[0].strong, 60000);
  ok(times(recordOf(PILOT), 'Which way is the wind?') === 1, 'it was typed into Pilot’s own chat, once', times(recordOf(PILOT), 'Which way is the wind?')); await shot('private-en');
  await press('«Its own chat»', `[...${PANE()}.querySelectorAll('.team-t-bar button')].find((b) => b.textContent === 'Its own chat')`);
  await see('its chat opens with the same words in it, and says at its box who can read along', `(() => { const w = ${CHAT('Pilot')}; if (!w) return null; const l = w.content.querySelector('.chat-team-line'); return { there: w.content.querySelector('.chat-message-list').textContent.includes('Which way is the wind?'), says: l && !l.hidden ? l.firstChild.textContent : null }; })()`, (v) => v && v.there && v.says === 'The lead of its team can read what you write here.'); await shot('chat-en');
  await press('the chat’s own box', `${CHAT('Pilot')}.content.querySelector('.chat-input-wrap textarea')`); await cdp('Input.insertText', { text: 'And the tide?' }); await press('the chat’s own Send', `${CHAT('Pilot')}.content.querySelector('.chat-send-btn')`);
  const NEWS = (v, who, n) => !!v && v.rooms.some((r) => r.name === who && r.news === n), heardLast = () => frames.filter((f) => f.type === 'channel-groups-updated').at(-1);
  await see('its answer there is a number on that room, and on the lead’s card', ROOMS(), (v) => NEWS(v, 'Pilot', '1') && v.card === '1', 60000); await press('the lines of the chat', `${CHAT('Pilot')}.content.querySelector('.chat-message-list')`); await see('looked at in the chat itself it is new no more in the room, and another device is told so', async () => ({ list: await evalJs(ROOMS()), other: (heardLast()?.alone || []).map((g) => g.unread) }), (v) => NEWS(v.list, 'Pilot', null) && v.list.card === null && v.other.length > 0 && v.other.every((n) => n === 0));
  await press('«To the team’s talk»', `${CHAT('Pilot')}.content.querySelector('.chat-team-line button')`); await see('what was written in the chat stands in the room too, with its answer', OPEN(), (v) => v && v.head === 'Pilot' && says(v, 'And the tide?', true).length === 1 && says(v, FINE, false).length === 2, 60000);
  await evalJs(`(app.wm.closeWindow(${CHAT('Pilot')}.id), true)`);

  console.log('④ what it reports');
  await write('LONG-TASK: look at the berth'); await send(); await see('it is at work', OPEN(), (v) => v && v.typ === 'Pilot: writing…', 60000); await did('it reports to the person in the middle of it', PILOT, 'vibespace-team', ['report', 'user', 'The north berth is free.']);
  await see('the report stands there, and nothing is called its last words while it writes', OPEN(), (v) => says(v, 'The north berth is free.', false).length === 1 && v.typ === 'Pilot: writing…' && !v.lines.some((l) => l.behind.length)); ends(PILOT);
  await see('the last words of that turn stand behind a press', OPEN(), (v) => v && !says(v, DONE, false).length && v.lines.some((l) => !l.me && l.text === null && l.behind.includes('The last words of its turn')), 60000); await shot('report-en');
  await press('The last words of its turn', `[...${PANE()}.querySelectorAll('.chanmsg .team-t-all')].find((b) => b.textContent === 'The last words of its turn')`); await see('pressed, they are there', OPEN(), (v) => says(v, DONE, false).length === 1);
  await toRoom('Whole team'); await did('another report comes while a different room is open', PILOT, 'vibespace-team', ['report', 'user', 'The south berth is taken.']); await see('it is a number on Pilot’s row and on the lead’s card', ROOMS(), (v) => v && v.card === '1' && J(v.rooms.filter((r) => r.news).map((r) => [r.name, r.news])) === J([['Pilot', '1']]));
  await press('the number on the lead’s card', `${BLOCK()}.querySelector('.team-lead .badge-team-news')`); await see('the number is a press of its own, into the room that has the new line', OPEN(), (v) => v && v.head === 'Pilot'); await see('opened, it is new no more', ROOMS(), (v) => v && v.card === null && v.rooms.every((r) => !r.news));
  await toRoom('Whole team'); await drop(); await see('the connection is down', 'app.ws.connected', (v) => v === false); await did('meanwhile Pilot tells the whole team something', PILOT, 'vibespace-team', ['report', 'team', 'The tide turned at noon.']); await did('and the person alone something', PILOT, 'vibespace-team', ['report', 'user', 'The gate is stuck.']);
  ok(!says(await evalJs(OPEN()), 'The tide turned at noon.', false).length, 'nothing of it reaches the page', null); await back(); await see('the connection is back: what was said to all stands there, once', OPEN(), (v) => says(v, 'The tide turned at noon.', false).length === 1 && says(v, 'Where do we stand?', true).length === 1); await press('the lines of the room', `${PANE()}.querySelector('.chanwin-list')`); await see('touched, it is new no more', ROOMS(), (v) => v && v.rooms.some((r) => r.name === 'Whole team' && !r.news)); await see('what was said to the person alone is a number on that room, though the room was opened before', ROOMS(), (v) => v && v.rooms.some((r) => r.name === 'Pilot' && r.news === '1')); await toRoom('Pilot'); await see('and stands in it', OPEN(), (v) => says(v, 'The gate is stuck.', false).length === 1); await write('Noted.'); await send(); await see('it is answered', OPEN(), (v) => says(v, 'Noted.', true).length === 1 && says(v, FINE, false).length === 3, 60000);

  console.log('⑤ what it asks');
  await did('Pilot asks the person something', PILOT, 'vibespace-ask', ['Which berth is it?', '--detail', 'North or south']); await see('the question stands under the talk, and its row says that it waits', async () => ({ open: await evalJs(OPEN()), list: await evalJs(ROOMS()) }), (v) => v.open && v.open.asks.length === 1 && v.open.asks[0].includes('Which berth is it?') && v.list.rooms.some((r) => r.name === 'Pilot' && r.waits)); await see('the newest line is in view still, above the question', `(() => { const l = ${PANE()}.querySelector('.chanwin-list'); return { below: Math.round(l.scrollHeight - l.scrollTop - l.clientHeight), long: l.scrollHeight > l.clientHeight }; })()`, (v) => v && v.long && v.below < 2); await shot('question-en');
  const REPLY = `${PANE()}.querySelector('.team-t-asks .ut-reply-input')`; await press('Reply', `${PANE()}.querySelector('.team-t-asks .ut-reply-btn')`); await press('the answer’s box', REPLY); await cdp('Input.insertText', { text: 'The nor' });
  await did('meanwhile it reports once more', PILOT, 'vibespace-team', ['report', 'user', 'A third berth came free.']); await see('that is drawn, and the half answer stands where it was', `({ open: ${OPEN()}, half: (${REPLY} || {}).value, held: document.activeElement === ${REPLY} })`, (v) => says(v.open, 'A third berth came free.', false).length === 1 && v.half === 'The nor' && v.held);
  await press('the answer’s box', REPLY); await cdp('Input.insertText', { text: 'th one' }); await press('Send, for the answer', `${PANE()}.querySelector('.team-t-asks .ut-reply-send')`);
  await see('sent, the question is gone here and in For you, and the answer is a line of this talk, with what it was about', async () => ({ open: await evalJs(OPEN()), left: ((await api('GET', '/api/user-todos')) || {}) }), (v) => v.open && v.open.asks.length === 0 && says(v.open, 'The north one', true).length === 1 && (says(v.open, 'The north one', true)[0].quote || '').includes('Which berth is it?') && Array.isArray((v.left.todos || {}).open) && !J(v.left.todos.open).includes('Which berth is it?'), 60000);

  await did('Pilot asks another thing', PILOT, 'vibespace-ask', ['Which crane is it?', '--detail', 'East or west']); await see('it stands there', OPEN(), (v) => v && v.asks.length === 1 && v.asks[0].includes('Which crane is it?')); await press('Reply', `${PANE()}.querySelector('.team-t-asks .ut-reply-btn')`); await press('the answer’s box', REPLY); await cdp('Input.insertText', { text: 'The ea' });
  const two = (((await api('GET', '/api/user-todos')) || {}).todos || {}).open || [], other = two.find((i) => J(i).includes('Which crane is it?')); ok(!!other, 'the question has a row in For you', two.length); const shut = other ? await api('POST', `/api/user-todos/${encodeURIComponent(other.id)}`, { status: 'done' }) : null;
  await see('it is closed somewhere else while the answer is being written: the half answer stays under the one who writes', `({ half: (${REPLY} || {}).value, held: document.activeElement === ${REPLY}, open: app.sidebar && [...document.querySelectorAll('.team-t-asks .ut-item')].length })`, (v) => shut && !shut.error && v.half === 'The ea' && v.held && v.open === 1); await sleep(700); ok(await evalJs(`(${REPLY} || {}).value`) === 'The ea', 'and it is still there a moment later', await evalJs(OPEN())); await shot('kept-answer-en');
  await press('the box of the talk', BOX()); await see('once it is left the question is gone', OPEN(), (v) => v && v.asks.length === 0);

  console.log('⑥ one that is stopped');
  await toRoom('Cook'); await evalJs(`(() => { const s = app.sidebar._allSessions.find((x) => x.sessionId === ${J(COOK.slice(COOK.indexOf(':') + 1))}); app.ws.send({ type: 'kill', sessionId: s.webuiId }); return true; })()`);
  await see('the box says that what is written starts it', OPEN(), (v) => v && v.head === 'Cook' && v.note === 'Cook is stopped: what you write starts it.' && !J(v.lines).includes('You were @mentioned')); await shot('stopped-en'); const before = starts().length;
  await write('Are you there?'); await evalJs(`(() => { const n = ${PANE()}.querySelector('.chanwin-foot .chanwin-note'); window.__notes = [n.textContent]; new MutationObserver(() => { if (window.__notes.at(-1) !== n.textContent) window.__notes.push(n.textContent); }).observe(n, { childList: true, characterData: true, subtree: true }); return true; })()`); await send(); await see('it runs again, as the same conversation, and has answered', async () => ({ open: await evalJs(OPEN()), last: starts().at(-1), n: starts().length }), (v) => v.n === before + 1 && v.last.resumed && `claude:${v.last.sid}` === COOK && says(v.open, 'Are you there?', true).length === 1 && says(v.open, FINE, false).length === 1 && v.open.note === 'The lead can look up what the two of you say.', 90000);
  ok(times(recordOf(COOK), 'Are you there?') === 1, 'it was typed once', times(recordOf(COOK), 'Are you there?')); { const n = await evalJs('window.__notes'), i = n.indexOf('Starting Cook…'); ok(i === 1 && !n.slice(i).some((x) => x.includes('is stopped')), 'from the press on the box says that it is being started, until it runs', n); }

  await see('its answer is a number on its row and on the lead’s card, though the room stands open', ROOMS(), (v) => NEWS(v, 'Cook', '1') && Number(v.card) >= 1, 60000); await press('the lines of the room', `${PANE()}.querySelector('.chanwin-list')`); await see('touched, it is new no more', ROOMS(), (v) => NEWS(v, 'Cook', null));
  await toRoom('Pilot'); await press('the lines of the room', `${PANE()}.querySelector('.chanwin-list')`); await see('nothing is new in any of them', ROOMS(), (v) => v && v.card === null && v.rooms.every((r) => !r.news)); await toRoom('Cook');

  console.log('⑦ a small group, and one that is not the person’s');
  const APART = (n) => `Groups you are not in: ${n}`;   // (what the lead said to each member as it opened it stands there too: two members' own talk)
  await see('the lead and each of its members have a talk of their own, once', ROOMS(), (v) => v && v.fold === APART(2));
  await press('«Talk to…»', `${TALK()}.querySelector('.team-t-new')`); await see('everybody of the team can be chosen', `[...${ASK}.querySelectorAll('.team-t-pick .team-t-name')].map((e) => e.textContent)`, (v) => J(v) === J([MASTER, 'Pilot', 'Cook'])); await see('each on a line of its own, with what it is for', `[...${ASK}.querySelectorAll('.team-t-pick')].map((l) => { const y = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }, c = y(l.querySelector('input')); return [...l.querySelectorAll('.team-dot, .team-t-name, .badge-team-lead, .team-t-said')].every((e) => Math.abs(y(e) - c) < 6); })`, (v) => v && v.length === 3 && v.every(Boolean)); for (const n of ['Pilot', 'Cook']) await press(n, `[...${ASK}.querySelectorAll('.team-t-pick')].find((l) => l.textContent.includes(${J(n)}))`); await shot('choose-en'); await press('Start talking', `${ASK}.querySelector('.btn-create')`);
  await see('two chosen are a group: it is open, and the first of them takes what names nobody', OPEN(), (v) => v && v.head === 'Pilot, Cook' && v.says === 'Pilot, Cook and you' && v.note === 'Pilot takes it. Write @ and a name to reach somebody else.'); await write('Share the work'); await send();
  await see('it is answered there', OPEN(), (v) => says(v, 'Share the work', true).length === 1 && says(v, FINE, false).length === 1 && says(v, FINE, false)[0].who === 'Pilot', 60000); ok(!recordOf(COOK).includes('Share the work') && !recordOf(LEAD).includes('Share the work'), 'and by nobody else', null); await shot('group-en');
  const FEW = await evalJs(`${ROOM('Pilot, Cook')}.dataset.room`), hears = (notify) => api('POST', `/api/channel-groups/${encodeURIComponent(FEW)}/notify`, { member: COOK.slice(COOK.indexOf(':') + 1), notify }); await hears('always'); await see('Cook hears every message there now, and the open box says so at once', OPEN(), (v) => v && v.note === 'Calls all 2 of them'); await hears('next-turn'); await see('and says it as before once that is taken back', OPEN(), (v) => v && v.note === 'Pilot takes it. Write @ and a name to reach somebody else.');
  await press('More actions', `${PANE()}.querySelector('.team-t-bar .icon-btn')`); await press('Leave this group', `[...document.querySelectorAll('.context-menu > *')].find((e) => e.textContent.trim() === 'Leave this group')`);
  await see('left, it stands apart, can be read and not written to', async () => ({ open: await evalJs(OPEN()), list: await evalJs(ROOMS()) }), (v) => v.list.fold === APART(3) && v.open.head === 'Pilot, Cook' && v.open.box === null && (v.open.closed || '').startsWith('You are not in this group.')); await press('Join', `${PANE()}.querySelector('.chanwin-readonly button')`);
  await see('joined again, it is a room as before', async () => ({ open: await evalJs(OPEN()), list: await evalJs(ROOMS()) }), (v) => v.list.fold === APART(2) && v.open.box === '' && v.list.rooms.some((r) => r.name === 'Pilot, Cook' && r.on));
  await did('Pilot writes to Cook', PILOT, 'vibespace-msg', ['send', 'Cook', 'Do you have the charts?']); await see('two among themselves stand apart, folded, and count as nothing new', ROOMS(), (v) => v && v.fold === APART(3) && v.card === null && v.rooms.length === 5); await press('the fold', `${TALK()}.querySelector('.team-t-fold')`);
  await press('their talk', `[...${TALK()}.querySelectorAll('.team-t-fold ~ .team-t-room')].find((b) => b.textContent.includes('Pilot · Cook'))`); await see('it can be read, and has no box', OPEN(), (v) => v && says(v, 'Do you have the charts?', false).length === 1 && v.box === null && (v.closed || '').startsWith('Two members talk here among themselves.')); await shot('pair-en');

  console.log('⑧ what was typed stays');
  /** a line that is not finished, a look into another room, and back → what the box holds */
  const draft = async (name, holds) => { await toRoom('Whole team'); await write('Half a thou'); await toRoom('Cook'); await toRoom('Whole team'); await see(name, OPEN(), (v) => v && holds(v.box)); };
  await draft('what was not finished is there again', (b) => b === 'Half a thou'); await evalJs(`(${BOX()}.select(), true)`); await press('the box', BOX()); await evalJs(`(${BOX()}.select(), true)`); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46, nativeVirtualKeyCode: 46 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46, nativeVirtualKeyCode: 46 });

  await did('the lead opens a third member', LEAD, 'vibespace-team', ['open', 'Mate', '--for', 'Keeps the log', '--model', 'sonnet', '--say', 'Say that you are there']); await see('it has a room', ROOMS(), (v) => v && v.rooms.some((r) => r.name === 'Mate')); const MATE = await keyOf('Mate'); await toRoom('Mate'); await write('Half a wo'); await toRoom('Whole team');
  await did('the lead stops it', LEAD, 'vibespace-team', ['stop', 'Mate', '--force']); await did('and archives it', LEAD, 'vibespace-team', ['archive', 'Mate', '--force']); await see('it is of the team no more', async () => (await stateOf()).members.map((m) => m.name), (v) => !v.includes('Mate')); await see('the page knows it: it is no member any more, and its room is put away', `({ here: (app.sidebar._taskById(${J(T)}).sessions || []).includes(${J(MATE)}), open: (app.teamTalks.now().alone || []).some((g) => g.name === 'Mate' && !g.archivedAt) })`, (v) => v && !v.here && !v.open);
  await toRoom('Mate'); await see('its room stays while something unsent stands in it, and says that it is archived', OPEN(), (v) => v && v.box === 'Half a wo' && v.note === 'It is archived. What was said is still here.'); await shot('unsent-en'); await send(); await see('a send is answered, and the words stay', async () => ({ said: await evalJs(TOASTS), box: (await evalJs(OPEN())).box }), (v) => v.said.length > 0 && v.box === 'Half a wo');
  await evalJs(`(() => { const b = ${BOX()}; b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

  console.log('⑨ loaded again, in Chinese');
  await toRoom('Pilot'); await see('the layout keeps the talk and its room', () => fs.readFileSync(path.join(wt, 'data', 'layouts.json'), 'utf8'), (v) => v.includes('openTeamTalk') && v.includes(T) && new RegExp(`"room":\\s*"${PILOT.slice(PILOT.indexOf(':') + 1)}"`).test(v)); await boot('zh');
  const zh = (en) => ZH[en] || `NO CHINESE FOR ${en}`; await see('it stands again in that room, in Chinese', async () => ({ open: await evalJs(OPEN()), list: await evalJs(ROOMS()) }), (v) => v.open && v.open.head === 'Pilot' && v.open.note === zh('The lead can look up what the two of you say.') && says(v.open, 'Which way is the wind?', true).length === 1 && v.list.rooms[0].name === zh('Whole team') && v.list.fold === zh('Groups you are not in: {n}').replace('{n}', '4'), 60000); await shot('private-zh');
  await toRoom(zh('Whole team')); await see('the room of all too', OPEN(), (v) => v && v.note === zh('{name} takes it. Write @ and a name to reach somebody else.').replace('{name}', MASTER) && says(v, 'Where do we stand?', true).length === 1); await shot('all-zh');

  console.log('⑩ on a phone');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await boot('zh');
  /** what of an element is wider than the screen, and the boxes a phone would zoom into; what is out of sight counts for nothing */
  const fits = (expr) => `(() => { const e = ${expr}; if (!e || !e.getClientRects().length) return null; const all = [e, ...e.querySelectorAll('*')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'), name = (x) => x.tagName.toLowerCase() + '.' + String(x.className && x.className.baseVal === undefined ? x.className : '').split(' ')[0]; return { wide: all.filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).map(name).slice(0, 6), small: all.filter((x) => /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName) && !/checkbox|radio/.test(x.type) && parseFloat(getComputedStyle(x).fontSize) < 16).map(name).slice(0, 6), low: all.filter((x) => x.tagName === 'BUTTON' && x.matches('.team-t-room, .team-t-fold, .team-t-new, .team-t-back') && x.getBoundingClientRect().height < 43).map(name).slice(0, 6) }; })()`;
  const fit = (v) => !!v && !v.wide.length && !v.small.length && !v.low.length, SIGHT = `(() => { const p = ${TALK()}, seen = (e) => !!e && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0; return p ? { list: seen(p.querySelector('.team-t-side')), room: seen(p.querySelector('.team-t-pane.on')) } : null; })()`;
  await evalJs(`(app.openTeamTalk(${J(T)}), true)`); await evalJs(`(${TALK()}.querySelector('.team-t').classList.remove('in-room'), true)`); await see('the list of rooms stands alone', SIGHT, (v) => v && v.list && !v.room); await see('nothing of it is wider than the screen', fits(TALK()), fit); await shot('list-phone-zh');
  await press('the room of all', ROOM(zh('Whole team'))); await see('a room takes its place', SIGHT, (v) => v && !v.list && v.room); await see('nothing of it is wider than the screen, and no box is zoomed into', fits(TALK()), fit); await shot('all-phone-zh'); await press('the way back', `${PANE()}.querySelector('.team-t-back')`); await see('and back to the list', SIGHT, (v) => v && v.list && !v.room);

  console.log('⑪ RED: five rules, taken out');
  {
    const put = (f, from, to, name) => { const at = path.join(wt, f); fs.writeFileSync(at, anchored(fs.readFileSync(at, 'utf8'), from, to, name)); };
    put('src/lib/sidebar-team.js', "card.onclick = () => this.app.openTeamTalk(id, { room }); card.title = '';", '', 'a-card-is-a-card'); put('src/lib/team-talk.js', 'const had = panes.get(r.id); if (had) return had; const element', "for (const x of panes.values()) { x._listenerCtl.abort(); x.element.remove(); } panes.clear(); const element", 'one-pane-for-all');
    put('src/lib/team-private-room.js', 'if (s !== mark) { mark = s; read(); } else draw();', 'if (!mark) { mark = s; read(); } else draw();', 'read-once'); put('src/lib/team-private-room.js', "if (msg.type === 'team-talk-moved' && msg.groupId === id) read();", '', 'and-no-word-of-it'); put('src/lib/team-private-room.js', 'if (raw.behind && !shown.has(r.id))', 'if (raw.behind && shown.has(r.id))', 'both-stand'); put('public/chat.css', '.last-words { white-space: normal; }\n', '', 'breaks-are-kept');
    execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' }); await cdp('Emulation.clearDeviceMetricsOverride'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await boot('en');
    await see('the talk is there again', ROOMS(), (v) => v && v.rooms.length >= 5, 60000); await evalJs(`(app.wm.closeWindow(${WIN()}.id), true)`); await cardOf('Pilot'); await see('RED (a card’s press is any card’s): the chat opens, and no talk', `({ talk: !!${WIN()}, chat: !!${CHAT('Pilot')} })`, (v) => v.chat && !v.talk);
    await evalJs(`(app.wm.closeWindow(${CHAT('Pilot')}.id), app.openTeamTalk(${J(T)}), true)`); await see('the talk is open', OPEN(), (v) => v && v.head === 'Whole team'); await draft('RED (one place for every room): what was typed is gone', (b) => b === '');
    await see('RED (the breaks of the text are kept beside its layout): a blank line stands between a sentence and its list', LAID(), (v) => !!v && !laidOut(v) && v.gap > 12);
    await toRoom('Pilot'); await see('RED (nothing stands behind a press): a report and the last words of the same turn say it twice', OPEN(), (v) => says(v, 'The north berth is free.', false).length === 1 && says(v, DONE, false).length === 1);
    const had = says(await evalJs(OPEN()), FINE, false).length; await api('POST', `/api/channel-groups/${encodeURIComponent(await evalJs(`${ROOM('Pilot')}.dataset.room`))}/post`, { text: 'One more thing' }); await see('Pilot has answered in its chat', () => times(recordOf(PILOT), 'One more thing'), (v) => v >= 1, 60000); await sleep(4000); const now = await evalJs(OPEN()); ok(says(now, 'One more thing', true).length === 0 && says(now, FINE, false).length === had, 'RED (the talk is read once): what was said since is not there', now && now.lines.slice(-3));
    const away = await api('PATCH', `/api/tasks/${encodeURIComponent(T)}`, { archived: true }); ok(away && away.success === true, 'the team is put away', away); await see('the page knows it', `!!(app.sidebar._taskById(${J(T)}) || {}).archived`, (v) => v === true); await press('«Talk to…»', `${TALK()}.querySelector('.team-t-new')`); await see('it is said that the team is archived, and nobody is offered', `({ said: ${TOASTS}, asks: !!(${ASK}) })`, (v) => v.said.some((x) => x.includes('This team is archived: bring it back first')) && !v.asks);
  }

  ok(pageErrors.length === 0, 'the page threw nothing on the way', pageErrors.slice(0, 4)); ws.close();
} catch (e) { ok(false, 'HARNESS: the suite threw', String((e && e.stack) || e)); console.error(hub.log().slice(-2500)); }
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() })), lit = fixtureLitter(added);
  ok(lit.offenders.length === 0, 'the real folder of conversations gained nothing of this suite', lit.offenders.slice(0, 3));
}
cleanup(); report();
