#!/usr/bin/env node
// A TEAM, FROM THE FORM TO ITS OWN PAGE, WITH REAL PRESSES (row B-5418, 主开发 r18278 / r18281 / r18288, lane bl-design). A THROWAWAY hub in a git worktree + headless Chrome over raw CDP; every conversation is a stand-in
// `claude` behind the real wrapper, which keeps its record as the program does. The members are opened by the real command, data/bin/vibespace-team, with the lead's own sign-in.
//   ① the form turned to a team: its own rows alone; pressed without a name it says what is missing and starts nothing; made with a new lead, in a Task Group, at most three members, one model left out
//   ② the list: the lead's card in the group's block, its members below it with what each is for; folded, how many and how many at work, and who waits for the person
//   ③ its page: the members and what each does; one stopped and brought back by the doors of its card; the settings hold at once, and a change made elsewhere is drawn there; what the hub did not take, or could not say,
//     costs nobody what was typed; what a member may use: shared by the lead's command it stands there, and a press takes it back;
//     what it may do to the others: the form, a right that is given on by that member's command, what goes with a right that is taken away, a form that was overtaken, and who speaks first
//   ④ who leads: one that runs takes the place at once; its card moves up, the one before is a member
//   ⑤ the lead archived: the team is named first and a No changes nothing; then nobody leads, both places say so, and one press lets a member lead; taken out of the team by hand it is the same question; a lead that is
//     stopped is said on the page, with the press that brings it back
//   ⑥ a new conversation leads a team that is made: the form's other side, one start, and it leads
//   ⑦ a team of a conversation that runs: made without a start; in the form a second team takes the first one's place
//   ⑧ RED: the start's word that it leads taken off the wire: it runs, nobody leads, and the page says so with a press to the team; a start that is refused leaves no team behind, and
//     the form with what was entered a press away
//   ⑨ RED: the question of ⑤ taken out: the lead goes unasked
//   ⑩ loaded again, in zh: the page stands on the tab it stood on, in Chinese; ⑪ a phone: the form, the list and the page, nothing wider than the screen
//   ⑬ (before ⑫) CLOSED, AS IT SHIPS (主开发 r18771): the hub started again without the knob. No door to a new team is drawn or answers, and the teams that stand are whole; ⑫ runs over that hub
//   ⑫ RED: ③'s rules about what was typed, and the one question of ④, taken out of the page and built anew: each of the four loses it, and two questions stand
// What can be judged without a page ⇒ test-team-page (fast); a store that cannot be read ⇒ there too, and test-task-detail-chrome for the window's own words.
//   SHOTS (--shots <dir> or VS_UI_SHOTS_DIR): form, list, members, settings, who leads, the question before an archive, the phone; en and zh
// Run: node scripts/test-team-page-chrome.mjs   (SKIPs without chrome or dtach)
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
import { teamStandIn } from './lib/team-stand-in.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of the browser's start…

const SCRUB_TMP = scratchDir('stmp-team-page-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // …which drops the run's TMPDIR: this suite's own
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — no conversation can be started here'); process.exit(0); }
const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
const { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-team-page-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ── the world: a hub of this tree over a HOME of its own ──
const [PORT, CDP_PORT] = await freePorts(2), BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('team-page-chrome'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), stubDir = path.join(root, 'stub'), CWD = path.join(fakeHome, 'harbour'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
for (const d of [stubDir, CWD, chromeHome, profile, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
const { fixtureLitter } = require('../src/fixture-guard.js'), REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
fs.writeFileSync(path.join(fakeHome, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'person@example.test', billingType: 'stripe_subscription' } }));   // (the program's own sign-in, as a Mac says it: a subscription, so members may run on it)
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
// THE STAND-IN (scripts/lib/team-stand-in.mjs): behind the real wrapper, with a record and an inbox as the program has them
const STUB = path.join(stubDir, 'claude'), STARTS = path.join(stubDir, 'starts.log'); fs.writeFileSync(STARTS, ''); fs.writeFileSync(STUB, teamStandIn({ dir: stubDir, sid: fixtureSid('0').slice(0, -12) }), { mode: 0o755 });
const starts = () => fs.readFileSync(STARTS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

/** teams are not open yet (src/team-record.js): the knob opens them for this suite; ⑬ reads how it ships */
const start = (log, open) => startHub({ root, tree: wt, port: PORT, log, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: STUB, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', ...(open ? { VIBESPACE_TEAMS_OPEN: '1' } : {}) } });
let hub = start('hub', true);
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
  ok(yes, name, threw ? { threw, v } : v); return v;
}
/** a real press on what an expression names; one that did not land is a red with the reason */
async function press(what, expr) {
  const end = Date.now() + 20000; let why = null;
  for (;;) { try { if (await click(`(${expr})`)) return true; why = (click.lastMiss && click.lastMiss.why) || 'it is not there'; } catch (e) { why = String((e && e.message) || e).slice(0, 300); } if (Date.now() > end) break; await sleep(200); }
  ok(false, `HARNESS: the press on ${what} did not land`, why); return false;
}
/** …and what a hand types into a box, over what stood there, and leaves it */
async function type(what, expr, text) {
  if (!(await press(what, expr))) return; await evalJs(`(${expr}).select()`); await cdp('Input.insertText', { text }); await leave();
}
async function leave() {
  for (const t of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type: t, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
}
/** a choice in a list of the page's own `select`, by its value or by a word of it (a list that is open is drawn by the browser: nothing to press) → the words chosen */
const choose = (expr, by) => evalJs(`(() => { const s = ${expr}, o = s && [...s.options].find((x) => ${by.value !== undefined ? `x.value === ${J(by.value)}` : `!x.disabled && x.value && x.textContent.includes(${J(by.word)})`}); if (!o) return s ? 'NOT THERE: ' + [...s.options].map((x) => x.textContent + (x.disabled ? ' (off)' : '')).join(' | ') : 'NO LIST'; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return o.textContent; })()`);

// ── the page's own places ──
const FORM = `document.getElementById('dialog-new-session')`, IN = (sel) => `${FORM}.querySelector(${J(sel)})`, FORM_OPEN = `!!${FORM} && !${FORM}.classList.contains('hidden') && ${FORM}.getClientRects().length > 0`;
const ASK = `[...document.querySelectorAll('.dialog-overlay .dialog')].filter((d) => d.id !== 'dialog-new-session' && d.getClientRects().length).pop()`, ASK_SAYS = `(() => { const d = ${ASK}; return d ? d.textContent : null; })()`;
const TOASTS = `[...document.querySelectorAll('.global-toast')].map((x) => x.textContent)`;
const BLOCK = (id) => `[...document.querySelectorAll('.team-block')].find((e) => e._teamOf === ${J(id)})`, WIN = (id) => `[...app.wm.windows.values()].find((w) => w._teamId === ${J(id)})`, PAGE = (id) => `(${WIN(id)} || { content: null }).content`;
const LIST = (id) => `(() => { const b = ${BLOCK(id)}; if (!b) return null; const card = b.querySelector('.team-lead'), text = (e) => (e ? e.textContent.trim() : null), up = b.closest('.folder-group');
  return { of: up ? up._collapseKey : null, lead: text(card.querySelector('.session-card-name')), badge: !!card.querySelector('.badge-team-lead'), waits: !!card.querySelector('.badge-team-waits'), nobody: card.classList.contains('team-nolead'), name: text(card.querySelector('.team-name')), fold: text(card.querySelector('.team-fold')),
    open: !!b.querySelector('.team-kids'), kids: [...b.querySelectorAll('.team-kids .session-item-card')].map((c) => ({ name: text(c.querySelector('.session-card-name')), for: text(c.querySelector('.team-for')) })) }; })()`;
const MEMBERS = (id) => `(() => { const p = ${PAGE(id)}; if (!p) return null; const text = (e) => (e ? e.textContent.trim() : null); return { title: ${WIN(id)}.title, of: text(p.querySelector('.team-w-of')), tabs: [...p.querySelectorAll('.team-w-tabs button')].map((b) => ({ words: b.textContent, on: b.classList.contains('active') })), lead: text(p.querySelector('.team-w-led .team-w-name')), nobody: !!p.querySelector('.team-w-members .team-w-nobody'),
  members: [...p.querySelectorAll('.team-w-m')].map((r) => ({ name: text(r.querySelector('.team-w-name')), does: text(r.querySelector('.team-w-does')), for: text(r.querySelector('.team-w-for')), acts: [...r.querySelectorAll('.team-w-acts [data-act]')].map((b) => b.dataset.act) })) }; })()`;
const ROW = (id, name, act) => `[...${PAGE(id)}.querySelectorAll('.team-w-m')].find((r) => r.querySelector('.team-w-name').textContent === ${J(name)}).querySelector('[data-act="${act}"]')`;
const TAB = (id, k) => `${PAGE(id)}.querySelector('[data-act="tab-${k}"]')`, FIELD = (id, f) => `${PAGE(id)}.querySelector('[data-f="${f}"]')`, SWAP = (id) => `[...${PAGE(id)}.querySelectorAll('[data-act="swap"]')].find((b) => b.getClientRects().length)`;
/** what in the form can be moved sideways, for something in it is wider than its place: nothing should */
const WIDE = `[...${FORM}.querySelectorAll('*')].filter((e) => e.getClientRects().length && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).map((e) => String(e.className || e.tagName))`;
const stateOf = async (id) => { const r = await api('GET', `/api/teams/${encodeURIComponent(id)}`); if (!r || !r.ok || !r.team) throw new Error(`the hub does not say how the team stands: ${J(r)}`); return r.team; };
const teams = async () => ((await api('GET', '/api/tasks')).tasks || []).filter((g) => g.led), byTitle = async (title) => (await teams()).find((g) => g.title === title) || null;
const memberCalled = async (id, name) => (await stateOf(id)).members.find((m) => m.name === name) || null;
/** the real command, as that conversation runs it → { code, text } */
const asAgent = (key, tool, args) => new Promise((done) => {
  const who = JSON.parse(fs.readFileSync(path.join(stubDir, `env-${key.slice(key.indexOf(':') + 1)}.json`), 'utf8'));
  execFile(process.execPath, [path.join(wt, 'data', 'bin', tool), ...args], { cwd: CWD, timeout: 90000, env: { PATH: process.env.PATH, HOME: fakeHome, VIBESPACE_API: who.api, VIBESPACE_SESSION_TOKEN: who.token } }, (e, so, se) => done({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, text: `${so}${se}`.trim() }));
});
let armed = false;
const boot = async (lang) => {
  if (!armed) { armed = true; await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); }
  await loadPage(cdp, `${BASE}/`); if ((await evalJs(`localStorage.getItem('vibespace.lang') || 'en'`)) !== lang) { await evalJs(`localStorage.setItem('vibespace.lang', ${J(lang)})`); await loadPage(cdp, `${BASE}/`); }
  await see(`the page is up (${lang})`, `!document.getElementById('loading-screen') && !!app.sidebar && app.sidebar._tasksLoaded === true`, (v) => v === true, 60000);
  await evalJs(`(() => { const s = app.sidebar; s._tabTouched = true; s._activeTab = 'tasks'; s._boardView = 'groups'; if (!s.isOpen && innerWidth > 900) s.toggle(true); s._updateTabs(); s._render(); return true; })()`);
};
const openForm = async () => { await press('New Session', `document.getElementById('btn-new-session')`); await see('the form is open', FORM_OPEN, (v) => v === true); };
const asTeam = async (name, parent) => { await openForm(); await press('«A team»', IN('#ns-what [data-what="team"]')); await type('the team name', IN('#input-session-name'), name); await choose(IN('#ns-team-parent'), { value: parent }); };
const inFolder = async () => { await type('the folder', IN('#input-cwd'), CWD); await evalJs(`(document.activeElement && document.activeElement.blur && document.activeElement.blur(), true)`); };
const CREATE = IN('.btn-create');
/** the hub says no to these requests from now on, as the page hears it (no `method`: to none) */
const refuse = (method, end) => evalJs(`(() => { if (!window.__hub) { window.__hub = window.fetch.bind(window); window.fetch = (u, o = {}) => { const at = window.__no; return at && (o.method || 'GET').toUpperCase() === at.method && String((u && u.url) || u).split('?')[0].endsWith(at.end) ? Promise.resolve(new Response(JSON.stringify({ error: 'the stand-in says no' }), { status: 503, headers: { 'Content-Type': 'application/json' } })) : window.__hub(u, o).then(async (r) => { const more = window.__more; if (!more || !new RegExp('/api/teams/[^/?]+$').test(String((u && u.url) || u)) || (o.method || 'GET') !== 'GET' || !r.ok) return r; const j = await r.json(); for (const m of (j.team || {}).members || []) if (Object.hasOwn(more, m.name)) Object.assign(m, more[m.name]); return new Response(JSON.stringify(j), { status: 200, headers: { 'Content-Type': 'application/json' } }); }); }; } window.__no = ${method ? J({ method, end }) : 'null'}; return true; })()`);
const QUESTIONS = `[...document.querySelectorAll('.dialog-overlay .dialog')].filter((d) => d.id !== 'dialog-new-session' && d.getClientRects().length).length`;
/** two presses in one moment → how many questions stand then */
const twice = async (id) => { await evalJs(`(() => { const b = ${SWAP(id)}; b.click(); b.click(); return true; })()`); await see('the question is open', ASK_SAYS, (v) => !!v); await sleep(900); return evalJs(QUESTIONS); };
const SET = (id) => `(() => { const p = ${PAGE(id)}, v = (f) => { const e = p.querySelector('[data-f="' + f + '"]'); return e ? e.value : null; }, unsaved = p.querySelector('[data-of="title"]'); return { name: v('title'), about: v('about'), parent: v('parent'), unsaved: !!unsaved && unsaved.getClientRects().length > 0, head: p.querySelector('.team-w-head').textContent, there: !!p.querySelector('.team-w-set') }; })()`;
/** THE THREE WAYS TO LOSE WHAT WAS TYPED on a team's settings: `holds(v)` of each says what the page is to show then */
const NUMBER = (id) => `${PAGE(id)}.querySelector('[data-most]')`;
const lose = {
  /** a name the hub did not take, and then a change of the same group from elsewhere (the other box shows that it was drawn) */
  save: async (id, name, holds) => { await refuse('PATCH', `/api/tasks/${id}`); await type('a name the hub does not take', FIELD(id, 'title'), 'Quay hands'); const aim = `Aim ${name.length}`; await sleep(400); await api('PATCH', `/api/tasks/${id}`, { objective: aim }); await see(name, SET(id), (v) => v && v.about === aim && holds(v)); await refuse(); },
  /** a look at the hub that found nothing, while the hand writes */
  read: async (id, name, holds) => { await press('the box of what it does', FIELD(id, 'about')); await evalJs(`(${FIELD(id, 'about')}).select()`); await cdp('Input.insertText', { text: 'Half a thou' }); await refuse('GET', `/api/teams/${id}`); const s = await stateOf(id); await api('POST', `/api/teams/${id}/limits`, { limits: { ...s.limits, most: s.limits.most === 5 ? 6 : 5 }, base: s.stamp }); await see(name, SET(id), (v) => v && holds(v)); await refuse(); },
  /** the Task Groups cannot be read while the hand is in the name's box: the box goes, and what left it was heard by nobody. They read again */
  held: async (id, name, holds) => {
    await press('the box of the name', FIELD(id, 'title')); await evalJs(`(${FIELD(id, 'title')}).select()`); await cdp('Input.insertText', { text: 'Quay team' });
    await evalJs(`(() => { const s = app.sidebar, box = ${FIELD(id, 'title')}; window.__groups = s._tasks; s._tasks = []; s._tasksUnread = 'held'; ${WIN(id)}._teamTab('settings'); box.dispatchEvent(new Event('change')); return true; })()`); await see('while the groups cannot be read the page says so', `${PAGE(id)}.querySelector('.team-w-body').textContent`, (v) => v.includes('cannot be read right now'));
    await evalJs(`(() => { const s = app.sidebar; s._tasks = window.__groups; s._tasksUnread = null; ${WIN(id)}._teamTab('settings'); return true; })()`); await see(name, SET(id), (v) => v && holds(v));
  },
  /** a number whose hand has not left the box, while a limit is changed elsewhere and this page has read that → the number that stands at the hub */
  number: async (id, name, holds) => {
    const box = NUMBER(id), s = await stateOf(id), most = s.limits.most === 7 ? 8 : 7; await press('the box of the number', box); await evalJs(`(${box}).select()`); await cdp('Input.insertText', { text: '3' }); await evalJs('(performance.clearResourceTimings(), true)');
    await api('POST', `/api/teams/${id}/limits`, { limits: { ...s.limits, most }, base: s.stamp }); await see('the page has read what was changed elsewhere', `performance.getEntriesByType('resource').some((e) => e.name.endsWith('/api/teams/${id}'))`, (v) => v === true); await sleep(500);
    await see(name, `${box}.value`, (v) => holds(v, String(most))); return String(most);
  },
  /** a place that was refused */
  place: async (id, name, holds) => { await refuse('PATCH', `/api/tasks/${id}`); await choose(FIELD(id, 'parent'), { value: '' }); await sleep(1200); await see(name, SET(id), (v) => v && holds(v)); await refuse(); },
};

try {
  ok(await hub.ready(), 'the hub answers', 'no answer');
  const G = (await api('POST', '/api/tasks', { title: 'Harbour works' })).task.id; await boot('en');

  console.log('① a team, made in the form with a new lead');
  await openForm(); await press('«A team»', IN('#ns-what [data-what="team"]'));
  const shown = (sel) => `!!${IN(sel)} && ${IN(sel)}.getClientRects().length > 0`;
  await see('turned to a team, the form asks for its name, where it belongs, what it does and who leads it; what is a conversation’s alone is gone', `({ name: ${IN('#row-session-name .ns-lab > span')}.textContent, go: ${CREATE}.textContent, parent: ${shown('#ns-team-parent')}, about: ${shown('#ns-team-about')}, pick: ${shown('#ns-team-pick')}, right: ${shown('#ns-right')}, groups: ${shown('#row-task-groups')} })`, (v) => v && v.name === 'Team name' && v.go === 'Create' && v.parent && v.about && v.pick && !v.right && !v.groups);
  await press('Create, with no name', CREATE); await see('pressed without a name it says what is missing, and the form stands', `({ said: ${TOASTS}, open: ${FORM_OPEN} })`, (v) => v.open && v.said.some((x) => x.includes('Give the team a name first')));
  ok((await teams()).length === 0 && starts().length === 0, 'no team was made and nothing was started', { teams: (await teams()).length, starts: starts() });
  await type('the team name', IN('#input-session-name'), 'Harbour crew'); await choose(IN('#ns-team-parent'), { value: G }); await type('what it does', IN('#ns-team-about'), 'Plans the new quay'); await inFolder();
  await press('Advanced options', IN('#ns-team-limits .ns-more-toggle')); await type('the most members', IN('[data-most]'), '3'); const out = await choose(IN('[data-add="claude"]'), { word: 'Haiku' });
  await see('the program is signed in with a subscription: nothing stands beside its account', async () => ({ hub: ((await api('GET', '/api/teams/leaders')).agents || []).filter((a) => a.id === 'claude').map((a) => a.account), note: await evalJs(`${IN('[data-note="claude"]')}.hidden`) }), (v) => J(v.hub) === J(['subscription']) && v.note === true);
  await press('Advanced options, closed again', IN('#ns-team-limits .ns-more-toggle')); await see('closed, the limits are one line that says what differs from the usual', `${IN('#ns-team-limits .ns-more-names')}.textContent`, (v) => /at most 3 members/.test(v) && /without Haiku/.test(v)); await shot('form-en');
  const cutOff = await evalJs(WIDE), wide = await evalJs(`(() => { const s = document.createElement('style'); s.textContent = '.ns-dialog.ns-team .ns-cols { align-items: start !important; }'; document.head.appendChild(s); const l = ${WIDE}; s.remove(); return l; })()`); ok(J(cutOff) === '[]' && wide.length === 1, 'however long that line is, the form is as wide as its window and nothing in it is cut at the edge. RED (its column stands at the start, as the two of a conversation do): it is as wide as the line', { cutOff, wide });
  await press('Create', CREATE); const T = ((await see('the team is made, with its lead', () => byTitle('Harbour crew'), (g) => g && g.led.lead && /^claude:/.test(g.led.lead) && !g.led.making, 60000)) || {}).id; if (!T) throw new Error('no team: nothing after this can be judged');
  const made = await stateOf(T), rec = await byTitle('Harbour crew'), LEAD = made.lead;
  ok(J(rec.parents) === J([G]) && rec.objective === 'Plans the new quay' && made.limits.most === 3 && made.limits.agents.claude.by === 'not' && made.limits.agents.claude.not.length === 1, 'it belongs to the group, and what was chosen under the fold is what the hub keeps', { parents: rec.parents, objective: rec.objective, limits: made.limits, out });
  ok(starts().length === 1 && LEAD === `claude:${starts()[0].sid}`, 'one start, and who was started leads', { starts: starts(), LEAD });
  await see('the form is closed, and the lead’s window is open for the first word', `({ form: ${FORM_OPEN}, chats: [...app.sessions.values()].filter((v) => v && v._messageList).length })`, (v) => v.form === false && v.chats === 1);

  /** …the team's page before every other window again, as «Open the team» brings it */
  const front = async (id) => { await sleep(700); await evalJs(`(app.openTeam(${J(id)}), true)`); await see('its page is before the other windows', `(() => { const p = ${PAGE(id)}; if (!p) return null; const r = p.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && p.contains(at); })()`, (v) => v === true); };

  console.log('② in the list');
  await see('in the block of its group: the lead’s card, unfolded, with no members yet', LIST(T), (v) => v && v.of === `group:${G}` && v.badge && v.lead === 'Harbour crew' && v.name === 'Team: Harbour crew' && v.open && v.kids.length === 0 && v.fold === 'No members yet');
  const pilot = await asAgent(LEAD, 'vibespace-team', ['open', 'Pilot', '--for', 'Charts the route', '--model', 'sonnet', '--say', 'LONG-TASK: chart the route']); ok(pilot.code === 0 && /its first task is with it/.test(pilot.text), 'the lead opens a member with its first task', pilot);
  const plain = await asAgent(LEAD, 'vibespace-team', ['open', 'Mate', '--for', 'Has no model']); ok(plain.code !== 0 && /model_not_said/.test(plain.text) && /all but "haiku"/.test(plain.text) && !(await memberCalled(T, 'Mate')), 'where a model is left out, an opening that names none is refused, and told what is allowed', plain);
  const cook = await asAgent(LEAD, 'vibespace-team', ['open', 'Cook', '--for', 'Writes the notes', '--model', 'sonnet', '--say', 'Say that you are there']); ok(cook.code === 0 && /its first task (?:is with it|is held and goes out by itself)/.test(cook.text), 'and a second one at once: its first task is with it, or waits for the turn before it on that account and goes out by itself', cook);
  { const at = (await memberCalled(T, 'Cook')).key.slice(7); await see('and it is given it', () => fs.existsSync(path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${at}.jsonl`)), (v) => v === true, 90000); }
  await see('both stand below the lead, each with what it is for', LIST(T), (v) => v && J(v.kids.map((k) => [k.name, k.for]).sort()) === J([['Cook', 'Writes the notes'], ['Pilot', 'Charts the route']]) && v.fold === 'Members: 2, at work: 1'); await shot('list-en');
  await press('the fold', `${BLOCK(T)}.querySelector('.team-fold')`); await see('folded, the lead’s card stands for them and says how many work', LIST(T), (v) => v && !v.open && v.kids.length === 0 && v.fold === 'Members: 2, at work: 1' && !v.waits);
  const PILOT = (await memberCalled(T, 'Pilot')).key, COOK = (await memberCalled(T, 'Cook')).key, asked = await asAgent(COOK, 'vibespace-ask', ['Which berth is it?', '--detail', 'North or south']);
  await see('a member that asked the person something is said on the lead’s card', LIST(T), (v) => v && v.waits, 30000); ok(asked.code === 0, 'the question went to For you', asked);

  console.log('③ its own page');
  await press('«Open the team»', `${BLOCK(T)}.querySelector('.team-go:last-of-type')`);
  await see('its members, the lead above them, and what each does now', MEMBERS(T), (v) => v && v.title === 'Harbour crew' && v.of === 'belongs to “Harbour works”' && v.lead === 'Harbour crew' && J(v.members.map((m) => [m.name, m.does, m.for]).sort()) === J([['Cook', 'waits for you', 'Writes the notes'], ['Pilot', 'at work', 'Charts the route']]) && v.members.every((m) => J(m.acts) === J(['stop', 'archive', 'lead', 'rights', 'uses']))); await shot('members-en');
  // what the hub says of a member's mode is a line under it (the hub's own half: test-team-acts, test-team-press)
  const LINES = `[...${PAGE(T)}.querySelectorAll('.team-w-m')].map((r) => [r.querySelector('.team-w-name').textContent, [...r.querySelectorAll('.team-w-says')].map((s) => s.textContent.trim()).join(' | ')])`, lined = async (more) => { await refuse(); await evalJs(`(window.__more = ${J(more)}, true)`); await api('PATCH', `/api/tasks/${T}`, { objective: more ? 'said of them' : '' }); }, of = (v, name) => (v.find((r) => r[0] === name) || [])[1] || '';
  await lined({ Cook: { asks: true }, Pilot: { picked: true } }); await see('one that asks for its lead\'s own check, and one whose mode the person picked by hand', LINES, (v) => of(v, 'Cook').startsWith('It asks you before each step') && of(v, 'Pilot').startsWith('You picked its permission mode by hand'));
  await lined({ Cook: { more: 'unknown' }, Pilot: { more: true } }); await see('one whose mode nobody knows here, and one that does more until its next start, with the press for that', LINES, (v) => of(v, 'Cook').startsWith('In which permission mode it runs is not known here') && of(v, 'Pilot').includes('until its next start') && of(v, 'Pilot').includes('Restart now')); await shot('lines-en'); await lined(null); await see('and nothing where there is nothing to say', LINES, (v) => v.every((r) => r[1] === ''));
  await press('Stop, on the member’s row', ROW(T, 'Cook', 'stop')); await see('it asks first, as the card does', ASK_SAYS, (v) => !!v && v.includes('Cook')); await press('Terminate', `${ASK}.querySelector('.btn-create')`);
  await see('stopped, its row offers to bring it back', MEMBERS(T), (v) => v && v.members.some((m) => m.name === 'Cook' && m.acts.includes('resume') && !m.acts.includes('stop')));
  await press('Resume', ROW(T, 'Cook', 'resume')); await see('brought back as the same conversation, and a member as before', async () => ({ row: (await stateOf(T)).members.find((m) => m.key === COOK), last: starts().at(-1) }), (v) => v.row && v.row.runs && v.last.resumed && `claude:${v.last.sid}` === COOK, 60000); await front(T);   // (its chat opened over the page)
  const idle = await asAgent(LEAD, 'vibespace-team', ['open', 'Stowaway', '--for', 'Was never spoken to', '--model', 'sonnet']); ok(idle.code === 0, 'a third one, with no task', idle); await see('it stands on the page too', MEMBERS(T), (v) => v && v.members.some((m) => m.name === 'Stowaway' && m.acts.includes('stop')));
  await press('Stop, on its row', ROW(T, 'Stowaway', 'stop')); await see('it asks first', ASK_SAYS, (v) => !!v && v.includes('Stowaway')); await press('Terminate', `${ASK}.querySelector('.btn-create')`);
  await see('one that ended before its first turn left no record and no list has it: its row still offers the archive', MEMBERS(T), (v) => v && v.members.some((m) => m.name === 'Stowaway' && m.does === 'stopped' && J(m.acts) === J(['archive', 'rights', 'uses']))); await press('Archive, on its row', ROW(T, 'Stowaway', 'archive')); await see('archived, it is of the team no more', async () => (await stateOf(T)).members.map((m) => m.name).sort(), (v) => J(v) === J(['Cook', 'Harbour crew', 'Pilot']));
  // what a member may use: the person gave a browser to the lead alone, the lead shares it by the real command, and the person takes that back here
  const leads1 = await evalJs(`(app.sidebar._allSessions.find((x) => x.sessionId === ${J(LEAD.slice(LEAD.indexOf(':') + 1))}) || {}).webuiId`), minted = await api('POST', '/api/browser/profiles', { label: 'Quay shop', use: { mode: 'only', who: [{ kind: 'session', session: leads1 }] } }), shop = (minted || {}).profile || {}, OF = (name) => `[...${PAGE(T)}.querySelectorAll('.team-w-m')].find((r) => r.querySelector('.team-w-name').textContent === ${J(name)})`;
  const USES = (name) => `(() => { const u = ${OF(name)}.querySelector('.team-w-use'); return u ? { shop: [...u.querySelectorAll('li')].filter((l) => l.textContent.includes('Quay shop')).map((l) => ({ words: l.textContent, act: (l.querySelector('[data-act]') || { dataset: {} }).dataset.act || null })), shares: (u.querySelector('[data-act="use-shares"]') || {}).checked, waits: u.textContent.includes('Reading what') } : null; })()`;
  await press('«What it may use», on the member', ROW(T, 'Cook', 'uses')); await see('what the person gave the lead alone is nothing of the member\'s, and it may share what it has', USES('Cook'), (v) => v && !v.waits && v.shop.length === 0 && v.shares === true); ok(!!shop.id, 'the person has a browser profile of its own', { minted, leads1 });
  const gave = await asAgent(LEAD, 'vibespace-team', ['give', 'Cook', `browser-profile:${shop.id}`]); await see('shared by the lead, it stands there with whose it is and the press that takes it back, with no look of the person\'s', USES('Cook'), (v) => v && v.shop.length === 1 && v.shop[0].act === 'use-cut' && v.shop[0].words.includes('given by the lead')); ok(gave.code === 0, 'the command said so', gave); await shot('uses-en');
  await press('the press beside it', `${OF('Cook')}.querySelector('[data-act="use-cut"]')`); await see('taken back, it is gone from the page', USES('Cook'), (v) => v && v.shop.length === 0); const its = await asAgent(COOK, 'vibespace-team', ['show', '--use']), leads = await asAgent(LEAD, 'vibespace-team', ['show', '--use']); ok(its.code === 0 && !its.text.includes('Quay shop') && leads.text.includes('Quay shop'), 'and the member hears the same, while the lead has it still', { its: its.text, leads: leads.text });
  await press('«What it may use», closed', ROW(T, 'Cook', 'uses')); await see('closed, its row is as it was', USES('Cook'), (v) => v === null);
  // what a member may do to the others: the person says it in the form, that member gives it on by the real command, and what hangs on a right goes with it
  const CHIPS = (name) => `[...${OF(name)}.querySelectorAll('.team-w-chip, .team-w-none')].map((c) => c.textContent)`, BOTH = `({ pilot: ${CHIPS('Pilot')}, cook: ${CHIPS('Cook')}, form: !!document.querySelector('.team-r'), said: ${TOASTS} })`, R = `document.querySelector('.team-r')`, RIGHT = (act, sel) => `${R}.querySelector('.team-r-row[data-act="${act}"] ${sel}')`, END = 'Stop, resume and archive', NONE = 'Manages nobody';
  await see('nobody was given anything', BOTH, (v) => J([v.pilot, v.cook]) === J([[NONE], [NONE]]));
  await press('«Change its rights…»', ROW(T, 'Pilot', 'rights')); await see('the form has a line for each right, and all of them say No', `[...${R}.querySelectorAll('.team-r-row .on')].map((b) => b.textContent)`, (v) => v && v.length === 7 && v.every((x) => x === 'No'));
  await press('the whole team', RIGHT('end', '[data-k="team"]')); await press('it may pass this on', RIGHT('end', '[data-pass]')); await press('by name', RIGHT('set', '[data-k="pick"]')); await see('a list with nobody ticked says that it is not given', `${RIGHT('set', '.team-r-none')}.textContent`, (v) => v.includes('it is not given'));
  await press('the one it is over', RIGHT('set', `[data-id="${COOK}"]`)); await shot('rights-en'); await press('Save', `${R}.querySelector('[data-save]')`);
  await see('saved, the form is closed, and the member shows what it may do and over whom', BOTH, (v) => !v.form && J(v.pilot) === J([`${END} · the whole team · may pass it on`, 'Change the model, the effort and the mode · Cook']));
  const on = await asAgent(PILOT, 'vibespace-team', ['give', 'Cook', 'manage:end', '--over', 'team']); await see('given on by that member, it stands beside the other one, over whom it reaches and whose it is', BOTH, (v) => J(v.cook) === J([`${END} · Pilot · from “Pilot”`])); ok(on.code === 0 && /Cook may stop, bring back and archive every member/.test(on.text), 'its command says the same: over the team', on); await shot('rights-on-en');
  await press('«Change its rights…», of the other one', ROW(T, 'Cook', 'rights')); await see('there it is no line of the form, but beside it, with whose it is', `(${R}.querySelector('.team-r-by') || { textContent: '' }).textContent`, (v) => v.includes(END) && v.includes('Pilot')); await press('Take back', `${R}.querySelector('[data-cut]')`);
  await see('taken back by itself, and the form stands', BOTH, (v) => v.form && J(v.cook) === J([NONE])); await press('Cancel', `${R}.querySelector('[data-shut]')`); await see('closed with nothing to ask about', BOTH, (v) => !v.form);
  const twice2 = await asAgent(PILOT, 'vibespace-team', ['give', 'Cook', 'manage:end', '--over', 'team']); await see('given on once more', BOTH, (v) => J(v.cook) === J([`${END} · Pilot · from “Pilot”`])); ok(twice2.code === 0, 'by the same command', twice2);
  await press('the form again', ROW(T, 'Pilot', 'rights')); await press('No, for that right', RIGHT('end', '[data-k=""]')); await press('Save', `${R}.querySelector('[data-save]')`); await see('a right that is taken away goes from whoever had it through that one too, and that is said', BOTH, (v) => !v.form && J(v.cook) === J([NONE]) && v.pilot.length === 1 && v.said.some((x) => x.includes('through this member') && x.includes('Cook')));
  await press('the form once more', ROW(T, 'Pilot', 'rights')); await see('it stands open', BOTH, (v) => v.form); const took = await asAgent(LEAD, 'vibespace-team', ['take', 'Pilot', 'manage:set']); await see('meanwhile its lead took the other one back', BOTH, (v) => J(v.pilot) === J([NONE])); ok(took.code === 0, 'by its command', took);
  await press('Yes, it may speak first', RIGHT('report', '[data-k="has"]')); await press('Save', `${R}.querySelector('[data-save]')`); await see('a form that was overtaken saves nothing: what stands is drawn, and what was changed here is kept, with what stands beside it', `({ said: ${TOASTS}, set: (${RIGHT('set', '.on')} || {}).textContent, report: (${RIGHT('report', '.on')} || {}).textContent, now: (${RIGHT('report', '.team-r-now')} || {}).textContent })`, (v) => v.said.some((x) => x.includes('changed somewhere else meanwhile')) && v.set === 'No' && v.report === 'Yes' && v.now === 'Now: No'); await shot('rights-overtaken-en');
  await press('Save', `${R}.querySelector('[data-save]')`); await see('pressed again it is saved, over what stands', BOTH, (v) => !v.form && J(v.pilot) === J(['Speak to you first']));
  // ticked and taken off again; a form that is left with something unsaved asks, and what was ticked is there still
  const TICKS = `({ own: (${RIGHT('words', '[data-own]')} || {}).checked, cook: (${RIGHT('words', `[data-id="${COOK}"]`)} || {}).checked, none: !!${RIGHT('words', '.team-r-none')}, sheet: !!document.querySelector('.dialog-unsaved'), form: !!${R} })`;
  await press('the form once more', ROW(T, 'Pilot', 'rights')); await press('by name', RIGHT('words', '[data-k="pick"]')); await press('those it opens', RIGHT('words', '[data-own]')); await press('one of them', RIGHT('words', `[data-id="${COOK}"]`)); await see('both are ticked', TICKS, (v) => v.own === true && v.cook === true && !v.none);
  await press('that one, taken off', RIGHT('words', `[data-id="${COOK}"]`)); await press('those it opens, taken off', RIGHT('words', '[data-own]')); await see('with nobody left it says that it is not given, and both can be ticked again', TICKS, (v) => v.own === false && v.cook === false && v.none);
  await press('that one again', RIGHT('words', `[data-id="${COOK}"]`)); await see('ticked', TICKS, (v) => v.cook === true); for (const t of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type: t, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await see('Escape asks about what is not saved', TICKS, (v) => v.sheet && v.form); await press('Keep editing', `document.querySelector('.dialog-unsaved-keep')`); await see('and what was ticked is there still', TICKS, (v) => !v.sheet && v.cook === true); await press('Cancel', `${R}.querySelector('[data-shut]')`); await see('Cancel saves nothing', BOTH, (v) => !v.form && J(v.pilot) === J(['Speak to you first']));
  await press('the tab Settings', TAB(T, 'settings')); await type('the name on its page', FIELD(T, 'title'), 'Harbour team');
  await see('a new name holds at once, in the list too', async () => ({ hub: (await stateOf(T)).title, list: (await evalJs(LIST(T))).name, win: await evalJs(`${WIN(T)}.title`) }), (v) => v.hub === 'Harbour team' && v.list === 'Team: Harbour team' && v.win === 'Harbour team');
  await see('the settings say who speaks to the person first', `${FIELD(T, 'first')}.textContent`, (v) => v.includes('Harbour crew') && v.includes('Pilot') && !v.includes('Cook'));
  await type('the most members, on its page', `${PAGE(T)}.querySelector('[data-most]')`, '4'); const four = await see('so does a limit', () => stateOf(T), (v) => v.limits.most === 4 && v.limits.agents.claude.not.length === 1);
  await api('POST', `/api/teams/${T}/limits`, { limits: { ...four.limits, most: 6 }, base: four.stamp }); await see('a limit changed elsewhere is drawn here, without a look of the person’s', `${PAGE(T)}.querySelector('[data-most]').value`, (v) => v === '6');
  await type('a number that cannot be', `${PAGE(T)}.querySelector('[data-most]')`, '99'); await see('a number that cannot be is said, and nothing is kept of it', async () => ({ most: (await stateOf(T)).limits.most, said: await evalJs(TOASTS) }), (v) => v.most === 6 && v.said.some((x) => x.includes('a whole number from'))); await shot('settings-en');
  const stood = await lose.number(T, 'a number that is not finished stands under the hand, whatever is changed elsewhere', (v) => v === '3'); await leave();
  await see('left, it is said that the limits were changed elsewhere since, and they are shown as they stand', async () => ({ box: await evalJs(`${NUMBER(T)}.value`), said: await evalJs(TOASTS), hub: String((await stateOf(T)).limits.most) }), (v) => v.box === stood && v.hub === stood && v.said.some((x) => x.includes('The limits were changed elsewhere')));
  await lose.save(T, 'a name that was not saved stands as it was typed, and says so', (v) => v.name === 'Quay hands' && v.unsaved); await shot('unsaved-en');
  await press('Try again, under the name', `${PAGE(T)}.querySelector('[data-of="title"] [data-act="resend"]')`); await see('sent again, it holds, and nothing is said any more', async () => ({ hub: (await stateOf(T)).title, page: await evalJs(SET(T)) }), (v) => v.hub === 'Quay hands' && v.page.name === 'Quay hands' && !v.page.unsaved);
  await refuse('PATCH', `/api/tasks/${T}`); await type('another name the hub does not take', FIELD(T, 'title'), 'Berth hands'); await see('it is said again', SET(T), (v) => v && v.name === 'Berth hands' && v.unsaved);
  await api('PATCH', `/api/tasks/${T}`, { title: 'Berth hands' }); await see('the hub has those very words from elsewhere: nothing is unsaved any more', SET(T), (v) => v && v.name === 'Berth hands' && !v.unsaved); await refuse();
  await lose.held(T, 'what was typed as the groups could not be read stands there again, and is said to be unsaved', (v) => v.name === 'Quay team' && v.unsaved); await press('Try again, under the name', `${PAGE(T)}.querySelector('[data-of="title"] [data-act="resend"]')`); await see('sent, it holds', () => stateOf(T), (v) => v.title === 'Quay team');
  await type('the name, as it was', FIELD(T, 'title'), 'Harbour team'); await see('and it is changed as before', () => stateOf(T), (v) => v.title === 'Harbour team');
  await lose.read(T, 'a look that found nothing leaves the settings there with what is being written, and is said above them', (v) => v.there && v.about === 'Half a thou' && v.head.includes('could not be read again'));
  await press('Try again, above', `${PAGE(T)}.querySelector('.team-w-head [data-act="again"]')`); await see('read again, that is gone, and what was written is kept by the hub', async () => ({ page: await evalJs(SET(T)), hub: (await byTitle('Harbour team')).objective }), (v) => !v.page.head.includes('could not be read') && v.hub === 'Half a thou');
  await lose.place(T, 'a place that was refused is not shown as if it held', (v) => v.parent === G);

  console.log('④ another one leads');
  const one = await twice(T); ok(one === 1, 'pressed twice in one moment it is one question', one); await see('the question names who leads now, and offers a new conversation first', `(() => { const d = ${ASK}; return d ? { says: d.textContent, first: d.querySelector('select').options[0].textContent, value: d.querySelector('select').value } : null; })()`, (v) => v && v.says.includes('“Harbour crew” becomes an ordinary member') && v.first === 'Start a new conversation' && v.value === '');
  const chosen = await choose(`${ASK}.querySelector('select')`, { word: 'Pilot' }); await shot('lead-en'); await press('Change', `${ASK}.querySelector('.btn-create')`);
  await see('a member that runs leads at once', async () => (await stateOf(T)).lead, (v) => v === PILOT); ok(chosen === 'Pilot', 'it was offered by its name', chosen);
  if (!(await evalJs(LIST(T))).open) await press('the fold', `${BLOCK(T)}.querySelector('.team-fold')`);   // (a member's chat that was opened unfolded it)
  await see('its card stands on top, and the one before is a member below it', LIST(T), (v) => v && v.lead === 'Pilot' && v.badge && v.kids.some((k) => k.name === 'Harbour crew') && !v.kids.some((k) => k.name === 'Pilot'));

  console.log('⑤ the lead is archived');
  const archive = async (id) => { await evalJs(`(() => { const c = ${BLOCK(id)}.querySelector('.team-lead'), r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 12 })); return true; })()`); await press('Archive, in the card’s menu', `[...document.querySelectorAll('.context-menu > *')].find((e) => e.textContent.trim() === 'Archive')`); };
  await archive(T); await see('the team that loses its lead is named first', ASK_SAYS, (v) => !!v && v.includes('Harbour team') && v.includes('without a lead')); await shot('archive-en');
  await press('Cancel', `${ASK}.querySelector('.btn-cancel')`); await sleep(700); ok((await stateOf(T)).lead === PILOT && (await evalJs(ASK_SAYS)) === null, 'a No changes nothing', (await stateOf(T)).lead);
  await archive(T); await press('Archive', `${ASK}.querySelector('.btn-create')`); await see('a Yes: it is archived, and nobody leads', () => stateOf(T), (v) => v.lead === null);
  await see('the list says so, in the place of the lead’s card', LIST(T), (v) => v && v.nobody && v.lead === 'Nobody leads this team');
  await press('the tab Members', TAB(T, 'members')); await see('so does its page, and it offers each member that runs', MEMBERS(T), (v) => v && v.nobody && v.lead === null && v.members.some((m) => m.name === 'Cook' && m.acts.includes('lead'))); await shot('nobody-en');
  await see('whoever is archived has a quiet dot, though its program still runs', `[...${PAGE(T)}.querySelectorAll('.team-w-m')].filter((r) => r.querySelector('.team-w-does').textContent === 'archived').map((r) => r.querySelector('.team-dot').dataset.does).join()`, (v) => v === 'off');
  await press('Let it lead', ROW(T, 'Cook', 'lead')); await see('one press, and it leads', () => stateOf(T), (v) => v.lead === COOK); await see('and the list has heard of it', LIST(T), (v) => v && !v.nobody && v.lead === 'Cook');
  await evalJs(`(window.__left = 'asked', app.sidebar._taskUnbind(${J(T)}, ${J(COOK)}).then((r) => { window.__left = r; }), true)`); await see('taken out of the team by hand, the same is said first', ASK_SAYS, (v) => !!v && v.includes('Harbour team') && v.includes('without a lead'));
  await press('Cancel', `${ASK}.querySelector('.btn-cancel')`); await see('a No leaves it there, and the tick that was pressed hears of it', async () => ({ left: await evalJs('window.__left'), lead: (await stateOf(T)).lead }), (v) => v.left === false && v.lead === COOK);
  const LED = `(() => { const l = ${PAGE(T)}.querySelector('.team-w-members > .team-w-led'); return l ? { name: l.querySelector('.team-w-name').textContent, does: l.querySelector('.team-w-does').textContent, says: (l.querySelector('.team-w-says') || { textContent: '' }).textContent, back: !!l.querySelector('[data-act="resume"]') } : null; })()`;
  await see('its page says of the lead what it does, too', LED, (v) => v && v.name === 'Cook' && v.does !== 'stopped' && !v.says && !v.back);
  await evalJs(`(() => { const s = app.sidebar._allSessions.find((x) => x.sessionId === ${J(COOK.slice(COOK.indexOf(':') + 1))}); app.ws.send({ type: 'kill', sessionId: s.webuiId }); return true; })()`); await see('a lead that is stopped is said, with the question it left and with what that means for the others', LED, (v) => v && v.does === 'stopped · waits for you' && v.says.includes('nobody opens, directs or ends the members') && v.back); await shot('lead-stopped-en');
  await press('Resume, on the lead’s line', `${PAGE(T)}.querySelector('.team-w-members > .team-w-led [data-act="resume"]')`); await see('brought back there, it leads as before', async () => ({ row: (await stateOf(T)).members.find((m) => m.key === COOK), page: await evalJs(LED) }), (v) => v.row && v.row.runs && v.row.lead && v.page && !v.page.says, 60000); await front(T);

  console.log('⑥ a new conversation leads it');
  const before = starts().length; await press('Change the lead', SWAP(T)); await see('the question is open', ASK_SAYS, (v) => !!v); await press('Change, with a new conversation chosen', `${ASK}.querySelector('.btn-create')`);
  await see('the form of every start, with a line that says what it will be, on the folder of the one that leads', `${FORM_OPEN} ? { line: ${IN('#ns-leads')}.textContent, seen: ${shown('#ns-leads')}, what: ${shown('#ns-what')}, cwd: ${IN('#input-cwd')}.value } : null`, (v) => v && v.seen && v.line === 'This conversation will lead the team “Harbour team”.' && !v.what && v.cwd === CWD); await shot('new-lead-en');
  await type('its name', IN('#input-session-name'), 'Harbour master'); await press('Create Session', CREATE);
  await see('it runs, and it leads', async () => ({ lead: (await stateOf(T)).lead, starts: starts() }), (v) => v.starts.length === before + 1 && v.lead === `claude:${v.starts.at(-1).sid}`, 60000);
  await see('nothing was said against it, and the list has it on top', `({ said: ${TOASTS}, list: ${LIST(T)} })`, (v) => v.list && v.list.lead === 'Harbour master' && !v.said.some((x) => x.includes('does not lead')));

  console.log('⑦ a team of a conversation that runs');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); await new Promise((r) => ws.on('open', r));
  ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, sessionName: 'Storekeeper', reqId: 'store' })); await see('another conversation runs', () => frames.find((m) => m.type === 'created' && m.reqId === 'store') || null, (v) => !!v); const run0 = starts().length;
  await asTeam('Stores', ''); let picked = null; await see('it is offered as a lead, by its name', async () => { picked = await choose(IN('#ns-team-pick'), { word: 'Storekeeper' }); return picked; }, (v) => v === 'Storekeeper');
  await see('chosen, the rest of the form is put away: nothing is to be started', `({ led: ${IN('#ns-team-led b')}.textContent, cwd: ${shown('#input-cwd')} })`, (v) => v.led === 'Storekeeper' && v.cwd === false); await press('Create', CREATE);
  const S = ((await see('the team stands at once, led by it', () => byTitle('Stores'), (g) => g && /^claude:/.test(g.led.lead || ''))) || {}).id; ok(starts().length === run0, 'and nothing was started', starts().length - run0);
  await see('its own page opens, and it is a block by itself in the list', `({ page: ${MEMBERS(S)}, list: ${LIST(S)} })`, (v) => v.page && v.page.title === 'Stores' && v.page.of === 'a Task Group by itself' && v.page.lead === 'Storekeeper' && v.list && v.list.of === `group:${S}`);
  await openForm(); await press('+ Pick Task Groups', IN('[data-tg-add]')); const TICK = (id) => `document.querySelector('.ns-tg-menu [data-tg="${id}"]')`, PICKED = `({ ids: app._nsTaskIds(), said: ${TOASTS} })`; await press('the one team', TICK(T)); await press('a group beside it', TICK(G)); await see('a conversation may start in a team and in a group', PICKED, (v) => J(v.ids) === J([T, G]));
  await press('the other team', TICK(S)); await see('a second team takes the first one’s place, and that is said', PICKED, (v) => J(v.ids) === J([G, S]) && v.said.some((x) => x.includes('of one team alone') && x.includes('Harbour team'))); await evalJs(`(document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), app.hideDialogs(), true)`);

  console.log('⑦b a new team from a conversation’s own card, in the group that has it (主开发 r18598)');
  const IN_G = `[...document.querySelectorAll('.folder-group')].find((g) => g._collapseKey === 'group:${G}')`, CARDS = (name) => `[...(${IN_G}).querySelectorAll('.session-item-card')].filter((c) => (c.querySelector('.session-card-name') || { textContent: '' }).textContent.trim() === ${J(name)})`, COUNTED = `Number((${IN_G}).querySelector('.folder-count').textContent)`;
  ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, sessionName: 'Quartermaster', taskIds: [G], reqId: 'quarter' })); await see('a conversation of the group runs, one card in its block', `${CARDS('Quartermaster')}.length`, (v) => v === 1, 60000); await sleep(600); const had = await evalJs(COUNTED);
  await evalJs(`(() => { const c = ${CARDS('Quartermaster')}[0], r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 12 })); return true; })()`); await press('«Let it lead a new team…», in the card’s menu', `[...document.querySelectorAll('.context-menu > *')].find((e) => e.textContent.trim() === 'Let it lead a new team…')`);
  await see('the form of a new team, with it as the lead, in its group', `${FORM_OPEN} ? { team: ${FORM}.classList.contains('ns-team'), led: ${IN('#ns-team-led b')}.textContent, parent: ${IN('#ns-team-parent')}.value } : null`, (v) => v && v.team && v.led === 'Quartermaster' && v.parent === G); ok(J(await evalJs(WIDE)) === '[]', 'and it fits its window', await evalJs(WIDE)); await shot('lead-from-card-en');
  await type('the team name', IN('#input-session-name'), 'Quarters'); await press('Create', CREATE); const Q = ((await see('the team stands, led by it', () => byTitle('Quarters'), (g) => g && !!g.led.lead && !g.led.making)) || {}).id;
  await see('it stands in the group’s block as that team’s lead, and nowhere else there: the group counts as many as before', `({ cards: ${CARDS('Quartermaster')}.length, leads: ${CARDS('Quartermaster')}.filter((c) => c.classList.contains('team-lead')).length, n: ${COUNTED} })`, (v) => v && v.cards === 1 && v.leads === 1 && v.n === had);

  console.log('⑦c what a team asks for, answered in the For you window');
  const DOCK = path.join(root, 'dock'); fs.mkdirSync(DOCK, { recursive: true }); const nowLeads = (await stateOf(T)).lead, half = await asAgent(nowLeads, 'vibespace-team', ['open', 'Diver', '--for', 'Looks below', '--model', 'sonnet', '--cwd', 'dock']), wants = await asAgent(nowLeads, 'vibespace-team', ['open', 'Diver', '--for', 'Looks below', '--model', 'sonnet', '--cwd', DOCK]);
  ok(half.code !== 0 && /bad_cwd/.test(half.text) && wants.code !== 0 && /folder_not_allowed/.test(wants.text), 'half a path is refused by name; a folder that is not the lead’s is asked for', { half, wants });
  const BOX = `[...app.wm.windows.values()].find((w) => w.type === 'inbox')`, DO = (a) => `(${BOX}).content.querySelector('.iw-act[data-act="${a}"]')`, open = ((await api('GET', '/api/user-todos')) || {}).todos || {}, item = ((open.open || []).find((i) => i.action && i.action.type === 'team-ask') || {}).id;
  await evalJs(`(app.openInbox({ itemId: ${J(item)} }), true)`); await see('it has two answers of its own there, and none that belongs to another question', `(${BOX}) && ${DO('team-allow')} ? [...(${BOX}).content.querySelectorAll('.iw-act')].filter((b) => /^(hub|team|exit)-/.test(b.dataset.act)).map((b) => [b.dataset.act, b.textContent.trim()]) : null`, (v) => J(v) === J([['team-allow', 'Allow'], ['hub-deny', 'Deny']])); await shot('ask-in-window-en');
  await sleep(1200); await press('Allow', DO('team-allow')); await see('an Allow is an allow: the folder is in the team’s record', async () => (await stateOf(T)).folders, (v) => J(v) === J([fs.realpathSync(DOCK)])); await evalJs(`(app.wm.closeWindow((${BOX}).id), true)`);

  console.log('⑧ RED: what a start says of the team, changed on the wire');
  await evalJs(`(() => { const send = app.ws.send.bind(app.ws); window.__wire = null; app.ws.send = (m) => { if (m && m.type === 'create' && window.__wire) { window.__wire(m); window.__wire = null; } return send(m); }; return true; })()`);
  await asTeam('Strays', ''); await inFolder(); await evalJs(`(window.__wire = (m) => { delete m.leads; delete m.leadsFrom; }, true)`); await press('Create', CREATE);
  await see('RED (the word that it leads is lost): it runs, and the page says that nobody leads the team, with a press to it', `({ said: ${TOASTS} })`, (v) => v.said.some((x) => x.includes('does not lead the team “Strays”') && x.includes('Open the team')), 60000);
  await evalJs(`(window.__wire = null, true)`); const strays = await byTitle('Strays'); ok(!strays || !strays.led.lead, '…and the hub made nobody its lead by itself', strays && strays.led);
  await asTeam('Ghosts', ''); await inFolder(); const run1 = starts().length; await evalJs(`(window.__wire = (m) => { m.leads = 'T-000000-nowhere'; }, true)`); await press('Create', CREATE);
  await see('a start that is refused leaves no team behind', async () => ({ left: ((await api('GET', '/api/tasks')).tasks || []).filter((g) => g.title === 'Ghosts').length, sent: await evalJs('window.__wire === null') }), (v) => v.sent && v.left === 0); ok(starts().length === run1, 'and nothing was started', starts().length - run1);
  const GONE = `[...document.querySelectorAll('.global-toast')].find((x) => x.textContent.includes('The team “Ghosts” was not made'))`; await see('it is said what became of the team, and that the form was kept', `(${GONE} || { textContent: '' }).textContent`, (v) => v.includes('What you entered was kept.')); await shot('refused-en');
  await press('Open the form', `[...${GONE}.querySelectorAll('button')].find((b) => b.textContent === 'Open the form')`); const KEPT = `({ open: ${FORM_OPEN}, team: ${FORM}.classList.contains('ns-team'), name: ${IN('#input-session-name')}.value, cwd: ${IN('#input-cwd')}.value, parent: ${IN('#ns-team-parent')}.value })`;
  await see('it stands as it was', KEPT, (v) => v.open && v.team && v.name === 'Ghosts' && v.cwd === CWD && v.parent === '');
  await evalJs(`(app.hideDialogs({ keepNs: true }), app.showNewSessionDialog({ team: true, taskId: ${J(G)} }), true)`); await see('asked for from a group, a form that was kept is for a team of that group', KEPT, (v) => v.open && v.team && v.name === 'Ghosts' && v.parent === G); await evalJs(`(app.hideDialogs(), true)`);

  console.log('⑨ RED: the question before the archive, taken out');
  await evalJs(`(app.sidebar._archiveAsks = (rows, go) => go(), true)`); await archive(S); await see('RED (nobody is asked): the lead goes, and its team was never named', async () => ({ lead: (await stateOf(S)).lead, asked: await evalJs(ASK_SAYS) }), (v) => v.lead === null && v.asked === null);

  await api('PATCH', `/api/tasks/${S}`, { archived: true }); await evalJs(`(app.openTeam(${J(S)}, { tab: 'members' }), true)`); await see('a team that is archived says so on its page', `${PAGE(S)}.querySelector('.team-w-head').textContent`, (v) => v.includes('This team is archived.'));
  await press('Choose a lead, for a team that is archived', SWAP(S)); await see('nobody is made its lead: it says what comes first', `({ said: ${TOASTS}, asked: ${ASK_SAYS}, form: ${FORM_OPEN} })`, (v) => v.said.some((x) => x.includes('bring it back first')) && v.asked === null && !v.form); await evalJs(`(app.openTeam(${J(T)}), true)`);

  console.log('⑩ loaded again, in Chinese');
  await press('the tab Settings', TAB(T, 'settings')); await see('the layout keeps the page and its tab', () => fs.readFileSync(path.join(wt, 'data', 'layouts.json'), 'utf8'), (v) => v.includes('openTeam') && v.includes(T) && /"tab":\s*"settings"/.test(v)); await boot('zh');
  const zh = (en) => ZH[en] || `NO CHINESE FOR ${en}`;
  await see('it stands again on that tab, in Chinese', `(() => { const p = ${PAGE(T)}; return p && p.querySelector('.team-w-set') ? { on: p.querySelector('.team-w-tabs .active').textContent, words: p.querySelector('.team-w-set').textContent, title: p.querySelector('[data-f="title"]').value } : null; })()`, (v) => v && v.on === zh('Settings') && v.title === 'Harbour team' && ['Which Task Group it belongs to', 'Roughly what it does', 'Lead', 'Changes take effect at once.', 'At most how many members'].every((x) => v.words.includes(zh(x))), 60000); await shot('settings-zh');
  await press('the tab Members', TAB(T, 'members')); await see('the members’ tab too', `${PAGE(T)}.querySelector('.team-w-members').textContent`, (v) => v.includes(zh('Change the lead…')) && v.includes(zh('Change its rights…')) && v.includes(zh('Manages nobody')) && !/at work|has nothing to do|Let it lead/.test(v)); await shot('members-zh');
  await asTeam('港口小队', ''); await see('and the form', `${IN('#row-team')}.textContent`, (v) => v.includes(zh('Which Task Group it belongs to')) && v.includes(zh('Lead'))); await shot('form-zh'); await evalJs(`(app.hideDialogs(), true)`);

  console.log('⑪ on a phone');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await boot('zh');
  /** what of an element is wider than the screen, and the boxes a phone would zoom into */
  const fits = (expr) => `(() => { const e = ${expr}; if (!e || !e.getClientRects().length) return null; const all = [e, ...e.querySelectorAll('*')].filter((x) => x.getClientRects().length), name = (x) => x.tagName.toLowerCase() + '.' + String(x.className && x.className.baseVal === undefined ? x.className : '').split(' ')[0]; return { wide: all.filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).map(name).slice(0, 6), small: all.filter((x) => /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName) && !/checkbox|radio/.test(x.type) && parseFloat(getComputedStyle(x).fontSize) < 16).map(name).slice(0, 6) }; })()`;
  const fit = (v) => !!v && v.wide.length === 0 && v.small.length === 0;
  await evalJs(`(app.showNewSessionDialog({}), true)`); await press('«A team»', IN('#ns-what [data-what="team"]')); await press('Advanced options', IN('#ns-team-limits .ns-more-toggle')); await see('the form with its limits open: nothing past the edge, no box the phone zooms into', fits(FORM), fit); await shot('form-phone-zh'); await evalJs(`(app.hideDialogs(), true)`);
  await evalJs(`(app.openTeam(${J(T)}, { tab: 'members' }), true)`); await see('its page, the members', fits(`${PAGE(T)} && ${PAGE(T)}.querySelector('.team-w-members')`), fit); await shot('members-phone-zh');
  const HAD = `${PAGE(T)}.querySelector('.team-w-m .team-w-chips').textContent`, chips0 = await evalJs(HAD); await press('the rights of a member', `${PAGE(T)}.querySelector('[data-act="rights"]')`); await press('by name', RIGHT('end', '[data-k="pick"]')); await press('the first one', RIGHT('end', '[data-id]')); await see('the form of the rights', fits(`${R}`), fit); await shot('rights-phone-zh'); await press('Cancel', `${R}.querySelector('[data-shut]')`); await see('Cancel closes it, and nothing was saved', `({ form: !!${R}, chips: ${HAD} })`, (v) => !v.form && v.chips === chips0);
  await press('the tab Settings', TAB(T, 'settings')); await see('its page, the settings', fits(`${PAGE(T)} && ${PAGE(T)}.querySelector('.team-w-set')`), fit); await shot('settings-phone-zh');

  await cdp('Emulation.clearDeviceMetricsOverride'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await boot('en');
  console.log('⑬ closed, as it ships');
  {
    const LINES = `[...document.querySelectorAll('.context-menu > *')].map((e) => e.textContent.trim()).filter(Boolean)`, put = `(document.querySelectorAll('.context-menu').forEach((e) => e.remove()), true)`;
    const menu = async (expr) => { await evalJs(put); await evalJs(`(() => { const e = ${expr}, r = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 12 })); return true; })()`); const l = await evalJs(LINES); await evalJs(put); return l; };
    const GROUP = `(${IN_G}).querySelector('.folder-header')`, HAND = `${CARDS('Deckhand')}[0]`, LEADS = 'Let it lead a new team…', NEW = 'New team in this Task Group…';
    const hand = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => hand.on('open', r)); hand.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, sessionName: 'Deckhand', taskIds: [G], reqId: 'hand' })); await see('a conversation that is of no team runs in the group', `${CARDS('Deckhand')}.length`, (v) => v === 1, 60000); hand.close();
    const wide = { group: await menu(GROUP), card: await menu(HAND) }; ok(wide.group.includes(NEW) && wide.card.includes(LEADS), 'open, the menu of a group and the menu of its card each have their line', wide);
    const stood = (await teams()).filter((g) => !g.led.making).map((g) => g.id).sort();   // (one that was never made whole goes at a start of the hub, open or closed: ⑧'s)
    await cdp('Page.navigate', { url: 'about:blank' }); hub.stop({ signal: 'SIGTERM', hubOnly: true }); await see('the hub ended, and its conversations run on', () => hub.child.exitCode !== null || hub.child.signalCode !== null, (v) => v === true);
    hub = start('hub-closed', false); ok(await hub.ready(), 'the hub answers, started as it ships', hub.notReady); await boot('en');
    await see('the conversation is in its group', `${CARDS('Deckhand')}.length`, (v) => v === 1, 60000); await see('and it runs', () => menu(HAND), (v) => v.includes('Terminate'), 60000);
    const shut = { group: await menu(GROUP), card: await menu(HAND) }; ok(J(shut.group) === J(wide.group.filter((l) => l !== NEW)) && !shut.card.includes(LEADS), 'closed, the menu of the group has that one line less, and the card does not offer to lead', { wide, shut });
    await openForm(); const HEAD = `({ first: ([...${FORM}.querySelector('.ns-body').children].find((e) => e.getClientRects().length) || {}).className, what: ${shown('#ns-what')}, team: ${FORM}.classList.contains('ns-team'), go: ${CREATE}.textContent })`, ordinary = (v) => v.first === 'ns-cols' && !v.what && !v.team && v.go === 'Create Session';
    await see('the form of a new session begins with its two columns: no switch, and no hole where it stood', HEAD, ordinary); await shot('form-closed-en'); await evalJs(`(app.hideDialogs({ keepNs: true }), app.showNewSessionDialog({ team: true, taskId: ${J(G)} }), true)`); await see('kept, and asked for as a team’s, it is a conversation’s', HEAD, ordinary); await evalJs(`(app.hideDialogs(), true)`);
    const no = await api('POST', '/api/teams', { title: 'Nobody' }), list = await api('GET', '/api/tasks'); ok(no && no.ok === false && no.code === 'teams_not_open' && !('teamsOpen' in list) && !list.tasks.some((g) => g.title === 'Nobody') && J(list.tasks.filter((g) => g.led).map((g) => g.id).sort()) === J(stood), 'the hub refuses to make one by name; every team that stood stands', { no, stood, now: list.tasks.filter((g) => g.led).map((g) => g.id) });
    await evalJs(`(app.openTeam(${J(T)}, { tab: 'settings' }), true)`); await see('the page of a team that stands opens with its settings, and the list draws it', `({ set: ${SET(T)}, list: ${LIST(T)} })`, (v) => v.set && v.set.there && v.set.name === 'Harbour team' && v.list && !!v.list.name, 60000);
    const st = await stateOf(T), most = st.limits.most === 7 ? 8 : 7, set = await api('POST', `/api/teams/${T}/limits`, { limits: { ...st.limits, most }, base: st.stamp }); ok(set && set.ok && (await stateOf(T)).limits.most === most, 'and it is set as before', set);
  }

  console.log('⑫ RED: the rules about what was typed, taken out');
  {
    const at = path.join(wt, 'src/lib/team-window.js'), put = (src, from, to, name) => anchored(src, from, to, name); let src = fs.readFileSync(at, 'utf8');
    src = put(src, "mine = box._stood !== undefined && box.value !== box._stood && box.value !== v && (under || personPut(box));", 'mine = under && box.value !== box._stood;', 'written-over'); src = put(src, ": facts ? null : no || t('Loading…');", ": no || (facts ? null : t('Loading…'));", 'one-bad-look'); src = put(src, "parent._html = null; if (!closed) draw(); };", "if (!closed) draw(); };", 'the-place-as-pressed'); src = put(src, 'if (asks) return; asks = true;', 'asks = true;', 'a-question-a-press'); src = put(src, '!busy && !ed.typing() && stamp', '!busy && stamp', 'over-the-hand');
    fs.writeFileSync(at, src); execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' }); await boot('en');
    await evalJs(`(app.openTeam(${J(T)}, { tab: 'settings' }), true)`); await see('the page is there, on its settings', SET(T), (v) => v && v.there && v.name === 'Harbour team' && v.parent === G, 60000);
    await lose.save(T, 'RED (a box follows the hub whenever the hand has left it): the name that was not saved is gone, without a word', (v) => v.name === 'Harbour team' && !v.unsaved);
    await lose.place(T, 'RED (the list is not written again): the team is shown where it does not stand', (v) => v.parent === '');
    const two = await twice(T); ok(two === 2, 'RED (each press asks): two questions lie over each other, and the second answers for a lead that is gone', two); await evalJs(`(() => { for (const d of [...document.querySelectorAll('.dialog-overlay .dialog')].filter((x) => x.id !== 'dialog-new-session' && x.getClientRects().length)) d.querySelector('.btn-cancel').click(); return true; })()`); await sleep(400);
    await lose.number(T, 'RED (nobody asks whether a number is being written there): it is gone under the hand', (v, hub) => v === hub);
    await lose.read(T, 'RED (one bad look takes the page): the settings go, and what was being written with them', (v) => !v.there);
  }

  ok(pageErrors.length === 0, 'the page threw nothing on the way', pageErrors.slice(0, 4)); ws.close();
} catch (e) { ok(false, 'HARNESS: the suite threw', String((e && e.stack) || e)); console.error(hub.log().slice(-2500)); }
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() })), lit = fixtureLitter(added);
  ok(lit.offenders.length === 0, 'the real folder of conversations gained nothing of this suite', lit.offenders.slice(0, 3));
}
cleanup(); report();
