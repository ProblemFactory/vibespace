#!/usr/bin/env node
// THE RESET MARK's ONE TRY, PICTURED (主开发 r8033: «your own chrome suite carries these four as pictures, en and zh, the phone width for
// L1»; lane bl-accounts). The REAL client modules — the conversation's strip (src/lib/chat-status-bar.js), the resume dialog
// (src/lib/bulk-resume.js openResumeStoppedDialog), the press's answer (src/lib/account-wall-words.js claimAnsweredWords + utils
// showToast, as the usage meter says it) and the notice card (src/lib/chat-renderers.js) — bundled by esbuild into one page with the
// REAL public/style.css + chat.css, in a real headless Chrome, over the facts the REAL product makes (scripts/lib/mark-proof-scenes.mjs:
// the usage-pool engine, auto-resume, the stopped-list route — the page's GET /api/sessions/stopped is answered LIVE by the route's own
// handler — and the typing path, over a stand-in pool: Work the default, Home marked reset by a person, Spare):
//   ① L1 THE BUTTON — «Continue on Home: your reset mark's one try» on the stopped conversation's strip, at a desk (1200 px) and a phone
//      (390 px, mobile emulation, the billing pill drawn as the phone draws it): from the server's markTry, read WHOLE (never cut, never
//      under another chip, never behind a fold), on the two rows a row of its own
//   ② L2 THE DIALOG's LINE — the resume dialog over the route's own reply: «"Parser refactor" goes to Home first: your reset mark's one try.»
//   ③ L3 THE SECOND PRESS — a start took the mark, its conversation went before its turn ran, the person presses again: the toast promises
//      NO start, and the next conversation says where its start went: its strip's «Conversation settings» door, pressed, its «Who pays»
//      row (the pool → Work; on a desk the bar keeps the billing pill behind that door, the title bar's chip is the window's)
//   ④ L4 THE TYPED CARD — the card above the person's own message: their message IS the try, no continue's time
//   ⑤ 主开发 r8256 (i) A PIN THAT IS USED UP — twenty conversations armed on Work, each pinned to Spare (used up) and riding it: the press's
//      toast names the conversation that went to Home («… moved to this account …», nineteen waiting), and that conversation's card
//   ⑥ 主开发 r8244 (3) A REFRESH THAT READ NOTHING — the toast in the page's words for a sign-in with no reading on demand and for a new
//      Claude Code being checked: no route word, no code word, NOT the error colour — en and zh, a desk and a phone
//   ⑦ …and THE MARK's DIALOG for such a member: a turn on it confirms the mark, no «refresh» named — en and zh, a desk and a phone
//   ⑧ 主开发 r8321 (3) / r8329 A GUESSED LIMIT SAID WHERE A PERSON LOOKS — Anthropic refused without naming a limit and the hub booked the
//      turn's family's own cap by a guess: the roster's usage cell (the REAL renderer over the REAL writer's own guessed mark: a dotted
//      ring, a «guessed» note on the row, each one's words) and the strip's armed line, en and zh; the pool's notice in English (it is
//      English on every page — one language a sentence, r8329). Their reds are in the fast suite (test-fable-cap-pool-storm §2c (3)).
//   RED CONTROLS (law 1: each judged on a witness, a plant never in force is a named SKIP): ① the bar without the button's own row AND
//   chat.css without its whole rules ⇒ at 390 px the button is cut, under a chip or folded; ② the stopped list's mapper as 22/n had it
//   ⇒ the dialog draws no line. ③ and ④ have their reds in the fast suite (test-pool-mark-proof, r8033 L3 / L4: the 18/n promise, the
//   22/n card) on the same engine; this suite pictures the cure.
// PICTURES: VS_UI_SHOTS_DIR/test-pool-mark-proof-chrome (the kit's --shots) else the scratch dir: marktry-<scene>-<lang>-<width>.png.
// LAW 2: every position is read PAINTED (two animation frames). LAW 3: the run names its Chrome. No hub, no network, no sign-in, no
// vendor program; every other /api read answers {}. Scratch: the suite's own scratch root only.
import './scratch.mjs';   // FIRST (§113): the scenes write data dirs — the re-home comes before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_QUIET, anchored, stillPresser } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';   // THE ONE assertion helper (B-1747): the condition FIRST, a boolean
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { markProofScenes, TITLES, TYPED_WORDS } from './lib/mark-proof-scenes.mjs';
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok: okStrict, report, counts } = checker();
const ok = (cond, name, detail) => { if (typeof name !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof name} — the arguments are swapped`); return okStrict(!!cond, name, detail); };   // the swap guard; a page answer that threw ({ threw }) reads as a plain red, never a non-boolean
let notJudged = 0;
const skip = (m) => { notJudged++; console.log(`SKIP: ${m}`); };   // law 1: a plant never in force — counted in the closing line
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome on this machine'); process.exit(0); }
const ROOT = scratch('pool-mark-proof-chrome'); fs.mkdirSync(ROOT, { recursive: true });
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-pool-mark-proof-chrome') : path.join(ROOT, 'png');
fs.mkdirSync(SHOTS, { recursive: true });
const LANGS = ['en', 'zh'];
/** a window width → its page: a phone (≤ 430 px: mobile emulation at 2×) or a desk */
const sizeOf = (w) => (w <= 430 ? { w, phone: true, vw: w, vh: 844, dsf: 2 } : { w, phone: false, vw: w + 100, vh: 900, dsf: 1 });

// ── THE PRODUCT's FACTS (scripts/lib/mark-proof-scenes.mjs): the real engine, auto-resume, route and typing path ──
const SC = await markProofScenes({ repo: REPO, root: path.join(ROOT, 'scenes') });
// ⑧ the facts: Member W's stored reading as the REAL writer leaves it after a guessed Opus cap (the capture's own arguments: the lane
// refused, `guessMarks`), the pool's REAL notice over it (Member P's week spent, an Opus conversation), and the armed status as
// auto-resume pushes it (its cause's rejector wall carries `guess` — the fast suite's §2c (7) reads it off the real engine's arm)
const G8 = (() => {
  const UW = require(path.join(REPO, 'src/usage-cache-write.js'));
  const dir = path.join(ROOT, 'guess-cache'); fs.mkdirSync(dir, { recursive: true });
  const nowS = Math.floor(Date.now() / 1000), R = nowS + 5 * 86400 + 3 * 3600, R5 = nowS + 3 * 3600;
  UW.writeCacheObject({ cacheDir: dir, key: 'acct-w', obj: { fetchedAt: Date.now(), source: 'rate-limit-event', fiveHour: { utilization: 0.12, resetsAt: R5 }, sevenDay: { utilization: 0.41, resetsAt: R }, scopedWeekly: [{ name: 'Opus', utilization: 1, status: 'limited', resetsAt: R }] },
    measuredAt: Date.now(), backend: 'claude', stated: ['model:opus'], refused: ['model:opus'], guessMarks: { lanes: ['model:opus'], guess: 'cap' } });
  const u = UW.readCacheObject(dir, 'acct-w');
  const P = { fetchedAt: Date.now(), fiveHour: { utilization: 0.3, resetsAt: R5 }, sevenDay: { utilization: 1, status: 'limited', resetsAt: nowS + 86400 } };
  const PA = require(path.join(REPO, 'src/account-pool-auto.js')), MF = require(path.join(REPO, 'src/model-family.js'));
  const d = PA.decidePoolSwitch({ currentId: 'acct-p', members: [{ id: 'acct-p', name: 'Member P' }, { id: 'acct-w', name: 'Member W' }], readCache: (id) => MF.projectCacheForFamily(id === 'acct-w' ? u : P, 'opus'), nowSec: nowS, proactive: false, hot: true, explain: true });
  const notice = PA.poolBlockedNotice(d, { poolName: 'Pool', currentName: 'Member P' });
  const armed = { enabled: true, armed: true, resetsAt: R5 * 1000, cause: { scope: 'pool', soonest: { id: 'acct-p', name: 'Member P', bucket: { label: '5h', resetsAt: R5 * 1000 } }, rejector: { id: 'acct-w', name: 'Member W', ownWall: { label: 'opus', resetsAt: R * 1000, guess: 'cap' }, floor: [] } } };
  return { u, notice, armed };
})();
if (SC.skip) { console.log(`SKIP: ${SC.skip}`); process.exit(0); }
const row0 = SC.route.body && Array.isArray(SC.route.body.eligible) ? SC.route.body.eligible[0] : null;
ok(!!SC.button.status && !!SC.button.status.markTry && SC.button.status.markTry.name === 'Home' && !SC.button.status.armed && !!SC.button.press && SC.button.press.code === 'off',
  `the product's facts: the person's press on Home answers «off» and the stopped conversation's status carries the try on Home (${J(SC.button.status && SC.button.status.markTry)})`);
ok(SC.route.code === 200 && SC.route.body.eligible.length === 1 && !!row0 && !!row0.markTry && row0.markTry.name === 'Home', `…the route's own reply carries it on its one row (${J(SC.route.body && SC.route.body.eligible)})`);
ok(SC.second.first === 'Home' && SC.second.bound && !!SC.second.reply && SC.second.reply.code === 'nobody' && SC.second.reply.proof !== true && SC.second.next !== 'Home',
  `…the second press promises no start, and the next start goes to ${SC.second.next} (${J({ first: SC.second.first, reply: SC.second.reply, next: SC.second.next })})`);
ok(SC.typed.ok && SC.typed.onAtWrite === 'Home' && !!SC.typed.card && !/Its continue goes at/.test(SC.typed.card), `…the typed message went to Home, and its card names no continue's time (${J(SC.typed.card)})`);
ok(!!SC.riders && !!SC.riders.reply && SC.riders.reply.code === 'moved' && SC.riders.went.length === 1 && SC.riders.stayed === 19 && !!SC.riders.card, `…twenty pinned riders: the press moved ONE to Home, nineteen stay (${J(SC.riders && { reply: SC.riders.reply, went: SC.riders.went, stayed: SC.riders.stayed })})`);

// THE RED's ROUTE (②): the stopped list's mapper as 22/n had it — the row's try dropped (anchored), a copy outside the checkout
const MPM = mutantCopies('mark-proof-chrome', REPO);
const BR_FILE = 'src/server/bulk-resume-routes.js', BR_SRC = fs.readFileSync(path.join(REPO, BR_FILE), 'utf8');
const MAPPER_TRY = ', ...(e.markTry ? { markTry: { member: String(e.markTry.member), name: e.markTry.name || null } } : {}) });';
const brOld = MPM.load(BR_FILE, anchored(BR_SRC, MAPPER_TRY, ' });', 'the stopped list\'s mapper without the row\'s try'), 'route-drops-try');
const SCR = await markProofScenes({ repo: REPO, root: path.join(ROOT, 'scenes-red'), mods: { routes: brOld } });
let redRouteAsks = 0;
const ROUTES = { real: SC.route.handler, red: SCR.route && SCR.route.handler ? (req, res) => { redRouteAsks++; return SCR.route.handler(req, res); } : null };
ok(typeof ROUTES.real === 'function' && typeof ROUTES.red === 'function', 'the route\'s own GET /api/sessions/stopped handler, and its red copy\'s, both formed');

// ── the page: the strip, the dialog, the press's answer, the notice card — the real modules, one bundle (and the strip's red copy) ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const L = (p) => J(path.join(REPO, p));
const BAR = path.join(REPO, 'src/lib/chat-status-bar.js'), BAR_SRC = fs.readFileSync(BAR, 'utf8');
const entry = `import { ChatStatusBar } from ${J(BAR)};
import { openResumeStoppedDialog } from ${L('src/lib/bulk-resume.js')};
import { claimAnsweredWords, laneWords, refreshAnswerWords, claimConfirmWords } from ${L('src/lib/account-wall-words.js')};
import { showToast, showConfirmDialog, usageDoorWords } from ${L('src/lib/utils.js')};
import { ChatRenderers } from ${L('src/lib/chat-renderers.js')};
import { SettingsManager } from ${L('src/lib/settings.js')};
import { t } from ${L('src/lib/i18n.js')};
import { installManageAgents } from ${L('src/lib/manage-agents.js')};
window.T = t;
const caption = (host, mark, s) => { const d = document.createElement('div'); d.className = 'acct-guess-caption'; d.style.cssText = 'font-size:12px;line-height:16px;color:var(--text-secondary);padding:4px 10px;white-space:normal'; d.textContent = mark + ' ' + s; host.appendChild(d); };
window.bootGuess = (u, width) => {   // ⑧ the roster's usage cell as Manage agents draws it (its tooltips written under it for the picture)
  const host = hostOf(width);
  class A { } installManageAgents(A, {}); const app = new A();
  host.innerHTML = '<div class="acct-guess-row" style="display:flex;align-items:center;gap:12px;padding:8px 10px;background:var(--bg-secondary);border-radius:6px"><span style="font-weight:600;min-width:90px">Member W</span>' + app._acctUsageHtml(u, null) + '</div>';
  const ring = host.querySelector('.acct-donut-guessed'), note = host.querySelector('.acct-usage-guess');
  if (ring) caption(host, '◌', ring.getAttribute('title') || ''); if (note) caption(host, '▸', note.getAttribute('title') || '');
  return { ring: ring ? ring.getAttribute('title') || '' : '', note: note ? note.textContent.trim() : '', noteTitle: note ? note.getAttribute('title') || '' : '', rings: host.querySelectorAll('.acct-usage-donut').length };
};
window.armedLine = () => {   // ⑧ the armed chip's words (its title), written under the strip for the picture
  const c = window.sb && window.sb.element.querySelector('.chat-status-autoresume'), title = c ? (c.getAttribute('title') || '') : '';
  if (title) caption(document.getElementById('host'), '⏵', title);
  return title;
};
window.bootNotice = (text) => { showToast(text, { type: 'warning', duration: 600000 }); return text; };
const appOf = async () => { const settings = new SettingsManager(); await settings.load();
  return { settings, isMobile: innerWidth <= 768, ws: { onGlobal: () => () => {}, offGlobal() {}, onStateChange() {}, offStateChange() {} }, wm: { windows: new Map(), createWindow: () => null, revealWindow() {} } }; };
const hostOf = (width) => { const host = document.getElementById('host'); host.innerHTML = ''; host.style.width = width + 'px'; return host; };
window.bootBar = async (status, billing, width) => {
  const app = await appOf(), host = hostOf(width);
  const ws = { send() {}, onGlobal() {}, offGlobal() {}, on() {}, off() {} };
  const sb = new ChatStatusBar(ws, 'sid-s', { backend: 'claude', app, getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {}, onDesignRequest: () => {}, onJumpToAsk: () => {} });
  host.appendChild(sb.element); sb.popupContainer = host;
  sb.applyStatus({ model: 'claude-opus-5-5', contextWindow: 200000, lastUsage: { input_tokens: 76000 }, permissionMode: 'default', effort: 'high' });
  sb.setTurnState('idle');
  if (billing) sb.setBilling(billing, () => {});   // the phone's billing pill (the app feeds it on a phone)
  sb.setAutoResume(status);   // auto-resume statusFor's own answer, as the server pushes it
  sb.render(); window.sb = sb; return true;
};
window.button = () => {
  const bar = window.sb.element, br = bar.getBoundingClientRect(), hr = document.getElementById('host').getBoundingClientRect();
  const chip = bar.querySelector('[data-chip="marktry"]'), btn = chip ? chip.querySelector('.chat-status-marktry-btn') : null;
  const r = btn ? btn.getBoundingClientRect() : null, cr = chip ? chip.getBoundingClientRect() : null;
  const others = [...bar.querySelectorAll('[data-chip]')].filter((c) => c !== chip && !c.classList.contains('chat-status-rowbreak') && c.getBoundingClientRect().width > 0);
  const meets = (q) => !!r && q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 0.5 && q.bottom > r.top + 0.5;
  const pts = r ? [[r.left + 3, r.top + r.height / 2], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 3, r.top + r.height / 2]] : [];
  return { chip: !!chip, btn: !!btn, words: btn ? btn.textContent.replace(/\\s+/g, ' ').trim() : '',
    whole: !!btn && btn.scrollWidth <= btn.clientWidth + 1 && btn.scrollHeight <= btn.clientHeight + 1 && !!cr && r.right <= cr.right + 0.5 && r.left >= cr.left - 0.5 && r.width > 40,
    inBar: !!r && r.left >= br.left - 0.5 && r.right <= br.right + 0.5 && r.top >= br.top - 0.5 && r.bottom <= br.bottom + 0.5,
    barInHost: br.left >= hr.left - 0.5 && br.right <= hr.right + 0.5, under: others.filter((c) => meets(c.getBoundingClientRect())).map((c) => c.getAttribute('data-chip')),
    onTop: pts.every(([x, y]) => { const h = document.elementFromPoint(x, y); return !!h && (h === btn || btn.contains(h)); }),
    folded: !!(chip && chip.closest('.chat-status-folded')), twoRows: bar.classList.contains('chat-status-two-rows'),
    ownRow: !!r && others.every((c) => { const q = c.getBoundingClientRect(); return q.top >= r.bottom - 0.5 || q.bottom <= r.top + 0.5; }),
    width: r ? Math.round(r.width) : 0 };
};
window.bootDialog = async () => { const app = await appOf(); hostOf(0); window.__dlg = openResumeStoppedDialog(app, {}); return true; };
window.dialog = () => {
  const d = document.querySelector('.resume-stopped-dialog'), lines = d ? [...d.querySelectorAll('.resume-stopped-marktry')] : [];
  const r = lines[0] ? lines[0].getBoundingClientRect() : null, dr = d ? d.getBoundingClientRect() : null;
  return { open: !!d, lines: lines.map((x) => x.textContent.trim()), shown: !!r && r.width > 0 && r.height > 0 && r.top >= dr.top - 0.5 && r.bottom <= dr.bottom + 0.5 && r.right <= dr.right + 0.5 };
};
window.bootSecond = async (reply, next, width) => {
  const what = laneWords('plan:7d', { t });
  const said = claimAnsweredWords({ ok: true, test: reply }, { t, what, name: 'Home' });   // the usage meter's own words for the press's answer
  await window.bootBar(null, { source: 'pooled', name: 'Pool', poolTarget: next }, width);   // the NEXT conversation's strip: where its start went
  document.getElementById('host').style.marginTop = Math.round(innerHeight * 0.55) + 'px';   // the strip stands LOW, above the input, as in a chat window: its doors open upward onto the page
  showToast(said.text, { ...(said.type ? { type: said.type } : {}), duration: 600000 });
  return said.text;
};
window.second = () => {
  const toasts = [...document.querySelectorAll('#global-toasts .global-toast-body')], toast = toasts[toasts.length - 1] || null, pill = document.querySelector('.chat-status-settings-row[data-row="billing"] .chat-status-settings-value');
  const tr = toast ? toast.getBoundingClientRect() : null;
  return { toast: toast ? toast.textContent.replace(/\\s+/g, ' ').trim() : '', toastWhole: !!toast && toast.scrollHeight <= toast.clientHeight + 1 && toast.scrollWidth <= toast.clientWidth + 1 && tr.right <= innerWidth + 0.5 && tr.bottom <= innerHeight + 0.5,
    pill: pill ? pill.textContent.replace(/\\s+/g, ' ').trim() : '', pillTip: pill && pill.parentElement ? (pill.parentElement.title || '') : '',
    pillShown: (() => { const row = pill && pill.closest('.chat-status-settings-row'), q = row ? row.getBoundingClientRect() : null; return !!q && q.width > 0 && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; })() };
};
window.bootCard = async (card, words, width) => {
  const app = await appOf(), host = hostOf(width);
  const list = document.createElement('div'); list.className = 'chat-messages'; host.appendChild(list);
  const cr = new ChatRenderers({ ws: { send() {}, onGlobal() {}, offGlobal() {} }, sessionId: 'sid-typed', app, backend: 'claude', compact: false, messageList: list });
  list.appendChild(cr._renderVibespaceNotice({ peerFrom: 'VibeSpace', role: 'system' }, card));   // the notice card as the conversation draws it
  const u = document.createElement('div'); u.className = 'chat-msg chat-msg-user'; const tx = document.createElement('div'); tx.className = 'chat-text'; tx.textContent = words; u.appendChild(tx); list.appendChild(u);
  return true;
};
window.bootRider = async (card, reply, width) => {
  await window.bootCard(card, '', width);
  const u = document.querySelector('.chat-msg-user'); if (u) u.remove();   // no person's words here: the press moved it
  const what = laneWords('plan:7d', { t });
  const said = claimAnsweredWords({ ok: true, test: reply }, { t, what, name: 'Home' });
  showToast(said.text, { ...(said.type ? { type: said.type } : {}), duration: 600000 });
  return said.text;
};
window.bootRefresh = (answer) => {   // the meter's own call: the route's answer said through refreshAnswerWords, its type for the toast
  const w = refreshAnswerWords(answer, { t, name: 'Home', doorWords: usageDoorWords });
  showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 600000 });
  return w.text;
};
window.toastNow = () => { const els = [...document.querySelectorAll('#global-toasts .global-toast')], el = els[els.length - 1] || null, body = el ? el.querySelector('.global-toast-body') : null, r = el ? el.getBoundingClientRect() : null;
  return { text: body ? body.textContent.replace(/\\s+/g, ' ').trim() : '', cls: el ? el.className : '', whole: !!body && body.scrollWidth <= body.clientWidth + 1 && body.scrollHeight <= body.clientHeight + 1 && !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; };
window.bootClaimDialog = (onDemand) => { const w = claimConfirmWords({ t, name: 'Home', lane: 'plan:7d', onDemand }); window.__cd = showConfirmDialog({ title: w.title, message: w.message, confirmText: w.confirmText }); return w.message; };
window.dialogNow = () => { const d = [...document.querySelectorAll('.dialog')].pop() || null, r = d ? d.getBoundingClientRect() : null;
  return { open: !!d, text: d ? d.textContent.replace(/\\s+/g, ' ').trim() : '', inView: !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5, sel: d ? (d.className || d.getAttribute('role') || '') : '' }; };
window.card = () => {
  const el = document.querySelector('.chat-vs-notice'), title = el ? el.querySelector('.chat-vs-notice-title') : null, body = el ? el.querySelector('.chat-text') : null;
  return { title: title ? title.textContent.trim() : '', body: body ? body.textContent.replace(/\\s+/g, ' ').trim() : '', folded: !!(el && el.querySelector('details')), dots: !!el && /…/.test(el.textContent) };
};
// LAW 2: a position is read PAINTED — after two animation frames
window.painted = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(true))));
// LAW 1's witnesses: the planted line's counter, and the stylesheet's plant read off the button's chip
window.plants = () => { const chip = window.sb && window.sb.element.querySelector('[data-chip="marktry"]');
  return { ownRow: window.__vsPlantOwnRow || 0, flexBasis: chip ? getComputedStyle(chip).flexBasis : null }; };
window.__ready = true;`;
const build = (name, plugins = []) => esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(ROOT, name + '.js'), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
await build('page');
// THE RED COPY (①): the bar without the button's own row (its _arranged line, anchored: it exists once, or this throws)
const OWN_ROW_LINE = "    if (!one) { const iMt = ordered.findIndex((c) => c.key === 'marktry'); if (iMt >= 0) { const [mt] = ordered.splice(iMt, 1); ordered.unshift(mt, mark('row-break-marktry', 'chat-status-rowbreak')); } }\n";
const noOwnRow = { name: 'no-own-row', setup(b) { b.onLoad({ filter: /chat-status-bar\.js$/ }, () => ({ contents: anchored(BAR_SRC, OWN_ROW_LINE, '    window.__vsPlantOwnRow = (window.__vsPlantOwnRow || 0) + 1;   // RED CONTROL: the button\'s own row taken out (the counter: its witness)\n', 'the bar without the button\'s own row'), loader: 'js', resolveDir: path.dirname(BAR) })); } };
await build('noownrow', [noOwnRow]);

// ── the page server: the bundles, the real stylesheets, the route's own handler (real, or its red copy's) ──
const express = require(path.join(REPO, 'node_modules/express'));
const CSS0 = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8'), CSS1 = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8');
// the red copy's stylesheet: chat.css without the button's whole rules (each exists once, or this throws)
const WHOLE_RULES = ['.chat-status-bar > .chat-status-marktry.chat-status-marktry[data-chip] { flex: 0 0 auto; max-width: 100%; overflow: visible; }\n',
  '.chat-status-bar.chat-status-two-rows > .chat-status-marktry.chat-status-marktry[data-chip] { flex: 1 1 100%; justify-content: flex-start; }\n',
  '.chat-status-bar > .chat-status-marktry.chat-status-marktry[data-chip] > .chat-status-marktry-btn { white-space: normal; text-align: left; max-width: 100%; }\n'];
const CSS1_PRE = WHOLE_RULES.reduce((css, rule, i) => anchored(css, rule, '', `the button's whole rule ${i + 1}`), CSS1);
let route = 'real';
const web = express();
web.get('/s0.css', (req, res) => res.type('css').send(CSS0));
web.get('/s1.css', (req, res) => res.type('css').send(CSS1));
web.get('/s1-pre.css', (req, res) => res.type('css').send(CSS1_PRE));
web.get('/:b.js', (req, res) => (/^(page|noownrow)$/.test(req.params.b) ? res.type('js').send(fs.readFileSync(path.join(ROOT, req.params.b + '.js'))) : res.status(404).end()));
web.get('/api/sessions/stopped', (req, res) => ROUTES[route](req, res));   // the route's OWN handler, live (the dialog's source)
web.all(/^\/api\//, (req, res) => res.json({}));   // every other read of the page: nothing known
web.get('/', (req, res) => {
  const lang = req.query.lang === 'zh' ? 'zh' : 'en', w = Number(req.query.w) || 1200, pad = req.query.phone === '1' ? 0 : 12, bundle = req.query.b === 'noownrow' ? 'noownrow' : 'page';
  res.type('html').send(`<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}</script>
<link rel="stylesheet" href="/s0.css"><link rel="stylesheet" href="/s1${req.query.css === 'pre' ? '-pre' : ''}.css">
<style>body{margin:0;background:var(--bg-root)} #stage{padding:${pad}px;width:${w + 2 * pad}px;box-sizing:border-box}</style>
</head><body><div id="stage"><div class="chat-view" style="display:block;position:relative;height:auto"><div id="host" style="position:relative"></div></div></div><script src="/${bundle}.js"></script></body></html>`);
});
const PORT = await freePort();
const server = await new Promise((r) => { const s = web.listen(PORT, '127.0.0.1', () => r(s)); });

// ── Chrome through the door (scripts/cdp-page-target.mjs): its own scratch profile, no keyring, no bus, no display ──
const CDP = await freePort();
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars',
  '--password-store=basic', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { env: { ...process.env, HOME: ROOT, XDG_RUNTIME_DIR: ROOT, DISPLAY: '', DBUS_SESSION_BUS_ADDRESS: '' }, suite: 'test-pool-mark-proof-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
if (!target) { try { server.close(); } catch { } ok(false, 'boot: a chrome page target'); report(); }
const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
let seq = 0; const pend = new Map(); const pageErrors = [];
cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '?'); });
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
const ev = async (js) => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { threw: String(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text || '?').slice(0, 400) }; return r.result && r.result.result ? r.result.result.value : undefined; };
await send('Runtime.enable'); await send('Page.enable');
{ const v = await send('Browser.getVersion'); console.log(`  the browser of this reading (law 3): ${(v.result && v.result.product) || '?'}`); }
await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: every chrome suite pre-sets vs-onboarded
// THE WAIT IS ON THE FACT, bounded; its expiry is a NAMED line, never a quiet false
const until = async (js, what, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await ev(js)) === true) return true; await sleep(50); } console.log(`    (the wait for ${what} ran out after ${ms} ms)`); return false; };
async function open(lang, S, { bundle = 'page', css = '' } = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width: S.vw, height: S.vh, deviceScaleFactor: S.dsf, mobile: S.phone });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?lang=${lang}&w=${S.w}${S.phone ? '&phone=1' : ''}&b=${bundle}${css ? '&css=' + css : ''}` });
  if (!(await until('window.__ready === true && document.readyState === "complete"', `the page (${lang} ${S.w})`))) return false;
  await ev('document.fonts.ready.then(() => true)');
  return true;
}
const pictures = [];
const shot = async (name, clip) => {
  const s = await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } });
  const d = s.result && s.result.data;
  if (!d) { console.log(`    (no picture for ${name})`); return false; }
  const f = path.join(SHOTS, name); fs.writeFileSync(f, Buffer.from(d, 'base64')); pictures.push(f);
  return true;
};
const press = stillPresser({ evalJs: ev, cdp: send });   // THE still door (test-still-press ⑤): every press of this suite goes through it
const frameOf = (sel, m = 6) => ev(`(() => { const r = document.querySelector(${J(sel)}).getBoundingClientRect(); return { x: Math.max(0, r.left - ${m}), y: Math.max(0, r.top - ${m}), width: Math.min(innerWidth, r.width + ${2 * m}), height: r.height + ${2 * m} }; })()`);
const T = (k, p = {}) => ev(`T(${J(k)}, ${J(p)})`);
const KEY_BUTTON = 'Continue on {account}: your reset mark\'s one try', KEY_LINE = '«{name}» goes to {account} first: your reset mark\'s one try.';
const KEY_TYPED = 'Pool "{pool}": your message in "{title}" goes to {member} as your reset mark\'s one try — no continue is sent for it; one turn tells.';

try {
  for (const lang of LANGS) {
    // ① L1 THE BUTTON — a desk and a phone
    for (const w of [1200, 390]) {
      const S = sizeOf(w), at = `① ${lang} ${w} px`;
      if (!ok(await open(lang, S) && (await ev(`window.bootBar(${J(SC.button.status)}, ${S.phone ? J({ source: 'pooled', name: 'Pool', poolTarget: 'Work' }) : 'null'}, ${w})`)) === true, `${at}: the page booted (the real strip over auto-resume's own status)`)) continue;
      const want = await T(KEY_BUTTON, { account: 'Home' });
      const m = await ev('window.painted().then(() => window.button())');
      ok(!!m && m.chip && m.btn && m.words === want && (lang === 'en' || want !== KEY_BUTTON.replace('{account}', 'Home')), `${at}: the button is drawn in the language's words («${m && m.words}»)`, m);
      ok(!!m && m.whole && m.inBar && m.barInHost && m.under.length === 0 && m.onTop && !m.folded && (!m.twoRows || m.ownRow),
        `${at}: the button is read WHOLE (${m && m.width} px) — inside the bar, never under another chip, never behind a fold${m && m.twoRows ? ', a row of its own' : ''}`, m);
      ok(await shot(`marktry-button-${lang}-${w}.png`, await frameOf('#host')), `${at}: the strip pictured whole (marktry-button-${lang}-${w}.png)`);
    }
    // ② L2 THE DIALOG's LINE — over the route's own reply
    { const S = sizeOf(1200), at = `② ${lang}`; route = 'real';
      if (ok(await open(lang, S) && (await ev('window.bootDialog()')) === true && await until('!!document.querySelector(".resume-stopped-dialog")', `the resume dialog (${at})`), `${at}: the resume dialog opened over GET /api/sessions/stopped (the route's own handler)`)) {
        const want = await T(KEY_LINE, { name: row0.name, account: 'Home' });
        const d = await ev('window.painted().then(() => window.dialog())');
        ok(!!d && d.open && d.lines.length === 1 && d.lines[0] === want && d.shown, `${at}: the dialog says the try in its own line («${d && d.lines[0]}»)`, d);
        ok(await shot(`marktry-dialog-${lang}-1200.png`, await frameOf('.resume-stopped-dialog')), `${at}: the dialog pictured (marktry-dialog-${lang}-1200.png)`);
      } }
    // ③ L3 THE SECOND PRESS — the toast, and the next conversation's strip
    { const S = sizeOf(1200), at = `③ ${lang}`;
      if (ok(await open(lang, S) && typeof (await ev(`window.bootSecond(${J(SC.second.reply)}, ${J(SC.second.next)}, 1200)`)) === 'string', `${at}: the second press's answer said as the usage meter says it, the next conversation's strip drawn`)) {
        const promise = await T('The next new conversation of the pool starts on this account, as your mark\'s one try.'), promise2 = await T('Or the next new conversation of the pool starts on this account: whichever comes first takes that same one try.');
        const old = await T('No stopped conversation is waiting on this account right now. The next new conversation of its pool starts on it, and with Auto-continue on, the next one that stops at a limit moves there: one turn tells whether your reset holds; if it is refused, you are told.');
        // a real press on the strip's «Conversation settings» door through THE still door (scratch.mjs stillPresser: measured, still, pressed,
        // its landing checked): its «Who pays» row names the next start's account
        ok(await press('.chat-status-settings'), `${at}: a real press on the strip's «Conversation settings» door through the still door`, press.last);
        await until('!!document.querySelector(\'.chat-status-settings-row[data-row="billing"]\')', `the «Who pays» row in the opened door (${at})`);
        const s2 = await ev('window.painted().then(() => window.second())');
        ok(!!s2 && !!s2.toast && !s2.toast.includes(promise) && !s2.toast.includes(promise2) && !s2.toast.includes(old) && s2.toastWhole, `${at}: the toast promises no start («${s2 && s2.toast}»), read whole`, s2);
        ok(!!s2 && s2.pill.includes(SC.second.next) && !s2.pill.includes('Home') && s2.pillShown, `${at}: the next conversation's «Who pays» (its strip's door, pressed) says where its start went, on the page («${s2 && s2.pill}»)`, s2);
        ok(await shot(`marktry-second-press-${lang}-1200.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: the toast and the strip pictured (marktry-second-press-${lang}-1200.png)`);
      } }
    // ④ L4 THE TYPED CARD
    { const S = sizeOf(1200), at = `④ ${lang}`;
      if (ok(await open(lang, S) && (await ev(`window.bootCard(${J(SC.typed.card)}, ${J(TYPED_WORDS)}, 760)`)) === true, `${at}: the typed turn's card drawn by the real renderer`)) {
        const head = await T('VibeSpace · {what}', { what: await T('Your message tries {member}: your reset mark', { member: 'Home' }) });
        const ttl = (/your message in "(.+?)" goes to/.exec(SC.typed.card) || [])[1] || TITLES.typed;   // the title as the engine named it (convName)
        const body = await T(KEY_TYPED, { pool: 'Pool', title: ttl, member: 'Home' });
        const c = await ev('window.painted().then(() => window.card())');
        ok(!!c && c.title === head && c.body.includes(body.replace(/\s+/g, ' ').trim()) && !c.folded && !c.dots && !/goes at|继续在|发出/.test(c.body), `${at}: the card says the person's message is the try, whole, with no time («${c && c.title}» · «${c && c.body}»)`, { c, head, body });
        ok(await shot(`marktry-typed-card-${lang}-1200.png`, await frameOf('#host')), `${at}: the card pictured above the person's message (marktry-typed-card-${lang}-1200.png)`);
      } }
  }
  // ⑤ 主开发 r8256 (i): the press moved ONE pinned rider — the toast names it, and its card
  for (const lang of LANGS) {
    const S = sizeOf(1200), at = `⑤ ${lang}`;
    if (!ok(await open(lang, S) && typeof (await ev(`window.bootRider(${J(SC.riders.card)}, ${J(SC.riders.reply)}, 760)`)) === 'string', `${at}: the press's answer and the moved conversation's card drawn`)) continue;
    const s5 = await ev('window.painted().then(() => window.second ? { toast: [...document.querySelectorAll("#global-toasts .global-toast-body")].map((x) => x.textContent.replace(/\\s+/g, " ").trim()).pop() || "", card: window.card() } : null)');
    const wantHead = await T('Tries {member}: your reset mark', { member: 'Home' });
    ok(!!s5 && s5.toast.includes(SC.riders.title) && s5.toast.includes('19') && !!s5.card && s5.card.title.includes(wantHead) && s5.card.body.includes(SC.riders.title) && (lang === 'en' || !/moved to this account/.test(s5.toast)),
      `${at}: the toast names the conversation that went («${s5 && s5.toast}») and its card says it tries Home («${s5 && s5.card && s5.card.title}»)`, s5);
    ok(await shot(`marktry-rider-moved-${lang}-1200.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (marktry-rider-moved-${lang}-1200.png)`);
  }
  // ⑥ 主开发 r8244 (3): a refresh that read nothing, in the page's words, never in the error colour for a state that is no failure
  const RAW6 = 'not refreshed — not probed (unprobeable:oat-folder-no-panel: long-lived token in the account\'s folder: claude 2.1.332 prints no quota lines for a folder-token login; refreshes when a session uses it)';
  const ANSWERS6 = {
    'folder-token': { error: RAW6, code: 'not-probed', el: 'unprobeable:oat-folder-no-panel', rung: 'panel', identityVerified: false },
    'cli-checking': { error: 'not refreshed — Claude Code 2.1.335 is being checked on this machine (about 5 min, started 1 min ago) — it rejoins the pool when the check passes', code: 'not-probed', el: 'unprobeable:cli-unmeasured', wall: { code: 'cli-unmeasured', cli: '2.1.335', local: { state: 'checking', typicalMin: 5 } }, rung: 'panel', identityVerified: false },
  };
  for (const lang of LANGS) for (const w of [1200, 390]) for (const [tag, ans] of Object.entries(ANSWERS6)) {
    const S = sizeOf(w), at = `⑥ ${tag} ${lang} ${w} px`;
    if (!ok(await open(lang, S) && typeof (await ev(`window.bootRefresh(${J(ans)})`)) === 'string', `${at}: the refresh's answer said as the meter says it`)) continue;
    const tn = await ev('window.painted().then(() => window.toastNow())');
    ok(!!tn && !!tn.text && !/not refreshed|not probed|unprobeable|oat-folder|cli-unmeasured|not-probed/.test(tn.text) && tn.text.includes('Home') && !/error/.test(tn.cls) && tn.whole && (lang === 'en' || !/cannot be read on demand|rejoins once/.test(tn.text)),
      `${at}: «${tn && tn.text}» — no route word, no code word, not the error colour (${tn && tn.cls}), whole`, tn);
    ok(await shot(`refresh-${tag}-${lang}-${w}.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (refresh-${tag}-${lang}-${w}.png)`);
  }
  // ⑦ …and the mark's dialog for a member that cannot be read on demand: a turn on it confirms, no «refresh» named
  for (const lang of LANGS) for (const w of [1200, 390]) {
    const S = sizeOf(w), at = `⑦ ${lang} ${w} px`;
    if (!ok(await open(lang, S) && typeof (await ev('window.bootClaimDialog(false)')) === 'string' && await until('window.dialogNow().open', `the mark's dialog (${at})`), `${at}: the mark's dialog open for a member read only by a turn`)) continue;
    const dn = await ev('window.painted().then(() => window.dialogNow())');
    ok(!!dn && dn.open && !/refresh/i.test(dn.text) && !/刷新/.test(dn.text) && dn.inView && (lang === 'en' ? /next turn of a conversation on it confirms/.test(dn.text) : /下一轮/.test(dn.text)),
      `${at}: the dialog says a turn on it confirms, names no refresh («${dn && dn.text.slice(0, 160)}»)`, dn);
    ok(await shot(`claim-dialog-no-demand-${lang}-${w}.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (claim-dialog-no-demand-${lang}-${w}.png)`);
  }
  // ⑧ 主开发 r8321 (3): a guessed limit said where a person looks — the row and its ring, the armed line (en, zh); the notice (en)
  ok(!!G8.u && (G8.u.scopedWeekly || []).some((b) => /opus/i.test(b.name || '') && b.guess === 'cap'), '⑧ the REAL writer stored the guessed Opus cap with its `guess` mark', G8.u && G8.u.scopedWeekly);
  for (const lang of LANGS) {
    const S = sizeOf(1200), at = `⑧ ${lang}`;
    const g = (await open(lang, S)) ? await ev(`window.bootGuess(${J(G8.u)}, 760)`) : null;
    if (ok(!!g && g.rings >= 2, `${at}: the roster's usage cell drawn by the real renderer (${g && g.rings} rings)`, g)) {
      const noteW = await T('guessed');
      ok(g.note === noteW && (lang === 'en' ? /a guess — Anthropic refused without naming a limit/.test(g.ring) && /a guess — Anthropic refused/.test(g.noteTitle) : /推测——Anthropic 拒绝时没有指明限额/.test(g.ring) && /推测/.test(g.noteTitle)),
        `${at}: the row says «${g.note}» and the ring says it is a guess («${g.ring.slice(0, 140)}»)`, g);
      await ev('window.painted()');
      ok(await shot(`guess-row-${lang}-1200.png`, await frameOf('#host')), `${at}: the row and its ring pictured (guess-row-${lang}-1200.png)`);
    }
    if (ok(await open(lang, S) && (await ev(`window.bootBar(${J(G8.armed)}, null, 1200)`)) === true, `${at}: the strip booted armed (auto-resume's own status shape, its rejector's wall a guess)`)) {
      const line = await ev('window.painted().then(() => window.armedLine())');
      ok(typeof line === 'string' && (lang === 'en' ? /Member W: its opus limit is a guess — Anthropic refused without naming a limit/.test(line) : /Member W：它的 opus 限额是推测/.test(line)),
        `${at}: the armed line says the rejector's wall is a guess («${String(line).slice(0, 160)}»)`, line);
      ok(await shot(`guess-armed-${lang}-1200.png`, await frameOf('#host')), `${at}: the armed line pictured (guess-armed-${lang}-1200.png)`);
    }
  }
  {
    const S = sizeOf(1200), at = '⑧ the notice (en)';
    if (ok(await open('en', S) && typeof (await ev(`window.bootNotice(${J(G8.notice)})`)) === 'string', `${at}: the pool's own notice shown as the page shows a server notice`)) {
      const tn = await ev('window.painted().then(() => window.toastNow())');
      ok(!!tn && /Member W \(opus 0% until [^)]*— a guess: the refusal named no limit\)/i.test(tn.text) && tn.whole, `${at}: «${tn && tn.text.slice(0, 200)}» — the guess said in its English sentence, whole`, tn);
      ok(await shot('guess-notice-en-1200.png', { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (guess-notice-en-1200.png)`);
    }
  }
  // RED CONTROL ① — THE CURE TAKEN OUT (the bar without the button's own row AND chat.css without its whole rules): at 390 px the button
  // is cut, under a chip or folded
  if (await open('en', sizeOf(390), { bundle: 'noownrow', css: 'pre' }) && (await ev(`window.bootBar(${J(SC.button.status)}, ${J({ source: 'pooled', name: 'Pool', poolTarget: 'Work' })}, 390)`)) === true) {
    const m = await ev('window.painted().then(() => window.button())'), pl = await ev('window.plants()');
    if (!(pl && pl.ownRow >= 1 && pl.flexBasis !== '100%')) skip(`RED CONTROL ① (the cure taken out): its plant was not in force (the planted line passed ${pl && pl.ownRow} times; the chip's flex-basis ${pl && pl.flexBasis}) — not judged`);
    else ok(!!m && m.chip && (!m.whole || m.under.length > 0 || !m.onTop || m.folded || (m.twoRows && !m.ownRow)), `RED CONTROL ①: the cure taken out — at 390 px the button is no longer read whole (${J(m && { whole: m.whole, under: m.under, onTop: m.onTop, folded: m.folded, width: m.width })})`, { m, pl });
  } else ok(false, 'the red control ①\'s page booted');
  // RED CONTROL ② — the stopped list's mapper as 22/n had it: the dialog draws no line
  route = 'red';
  if (await open('en', sizeOf(1200)) && (await ev('window.bootDialog()')) === true && await until('!!document.querySelector(".resume-stopped-dialog")', 'the red control ②\'s dialog')) {
    const d = await ev('window.painted().then(() => window.dialog())');
    if (!(redRouteAsks >= 1)) skip('RED CONTROL ② (the 22/n mapper): the page never asked the red route — not judged');
    else ok(!!d && d.open && d.lines.length === 0, `RED CONTROL ②: over the 22/n mapper the dialog draws no line of the try (${J(d)}; the red route asked ${redRouteAsks} times)`, d);
  } else ok(false, 'the red control ②\'s page booted');
  ok(pageErrors.length === 0, `no page error on the way (${pageErrors.length})`, pageErrors.slice(0, 3));
  for (const r of copiesCensus(MPM.files, MPM.dir, REPO, { minCopies: 1, label: 'mark proof chrome: ' })) ok(r.pass, r.name, r.detail);
  console.log(`  pictures: ${SHOTS} (${pictures.length} PNGs)`);
} finally { try { cdp.close(); } catch { } try { server.close(); } catch { } try { chrome.kill('SIGKILL'); } catch { } }
if (notJudged) { console.log(`\n${counts.fail ? counts.fail + ' FAILED, ' : ''}${counts.pass} passed, ${notJudged} red control(s) not judged (named above) — not ALL PASS`); process.exit(counts.fail ? 1 : 0); }
report();
