#!/usr/bin/env node
// test-signin-again-chrome.mjs — THE REFUSED CODEX ACCOUNT's ROW AND ITS PRESS, IN CHROME (row B-8764, its second commit; 主开发 r18776, lane bl-fleet).
//
// The REAL Codex section of Manage Agents (src/lib/manage-agents.js _renderCodexAccounts, its ⋯ menu, its presses) over the REAL store and the REAL routes (src/server/account-usage-routes.js,
// with src/server/signin-again.js behind them) on a scratch data folder. The line the page would run in a terminal is run by the suite with sh, a stand-in for the vendor's program first on its
// path; the refusal is planted, the sign-ins and the usage readings are made up. The page is opened over plain http by a name, as a hub in a home network is: there a browser says where a request
// comes from at a POST alone. zh, but for §6. (The judging, the ends and the line itself: test-signin-again, quick.)
//   §1 the row says that its sign-in was refused, whole, and its press opens the sign-in; signed in as the same account, it is said and the line goes
//   §2 signed in as another account: said by name, and the row stays as it was
//   §3 the ⋯ menu's «重新登录»; on an account that is well it asks first, and «cancel» opens nothing; one that never signed in has no such press
//   §4 by the keyboard: Enter on the line is its press; Space while one is open: told so, with «start over»; §5 a phone, 390 wide
//   §6 A NARROW LIST, 195, 215 and 335 wide, in three languages, the account with a usage reading: the line whole and over nothing, the star and the ⋯ inside the list and to be pressed, a name one can read
//   §7 A CLAUDE ACCOUNT's ROW THAT ASKS WHOSE ITS NEW SIGN-IN IS (2.369.468, a person: «我也没法回复这个问题啊»): the question names both sides, its two answers whole and to be pressed in a list 128 to 700 wide and on a
//      phone, in three languages, in the side panel's sheet and in the Agents window's; the same two in the ⋯ menu; what was answered stands on the row, after a reload too, and is taken back; and where the
//      row's own sign-in is known, the real route asks nobody
//   §8 THE SAME QUESTION IN FOR YOU, its real tray and its real window over the real store: said whole with its answers whole, in three languages; no ✓ or ✕ beside it that reads as an answer; the item's door opens
//      Manage agents at the row; and the second half of a double click never answers the next account's question
//      «Hide» and «Mark all seen»: the first says where the question stays, the second passes it by and says so
//   §9 MANAGE AGENTS DRAWN ANEW KEEPS ITS PLACE, on a phone, in a window and in the side panel: after an answer the row stands where it was read, and nothing else lies under the finger; and where a door led to a
//      machine, or the person scrolled, while machines had yet to answer, that is where it stays
// PNGs → $VS_UI_SHOTS_DIR/test-signin-again-chrome or the scratch folder: row / signed-in / another / menu / well / open / phone-row / phone-another / narrow-<language>-<width>, and narrow-red-en-195 (the red copy).
import { freePort, scratchDir, anchored, ONBOARDED_SOURCE, CHROME_QUIET, chromeNames, stillPresser } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly } from './lib/standin-reach.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})'); process.exit(0); }
const ROOT = scratchDir('codex-again-page'), TMP = scratchDir('stmp-codex-again-page'); fs.chmodSync(TMP, 0o700);
const PNG = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-signin-again-chrome') : ROOT; fs.mkdirSync(PNG, { recursive: true });
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real one
// the program of the sign-in's line: a stand-in, first on the line's path
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'codex'), '#!/bin/sh\ncat "$VS_SIGN_IN" > "$CODEX_HOME/auth.json"\n', { mode: 0o755 });
const LINE_ENV = { PATH: `${BIN}:/usr/bin:/bin`, HOME: ROOT };
// no real codex is in reach of the line (r19540): asked before anything is started
standInsOnly({ names: ['codex'], searchPath: LINE_ENV.PATH, roots: [ROOT] });
const { AccountManager } = require(path.join(REPO, 'src/accounts.js')), AGAIN = require(path.join(REPO, 'src/server/signin-again.js')), ROUTES = require(path.join(REPO, 'src/server/account-usage-routes.js'));
const express = require(path.join(REPO, 'node_modules/express')), WS = require(path.join(REPO, 'node_modules/ws')), esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v || Date.now() > end) return v; await sleep(40); } };

// ── the store: two accounts in a pool, the first one refused, and a third that never signed in ──
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const signIn = (user, email, n) => JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: [b64({ alg: 'none' }), b64({ email, 'https://api.openai.com/auth': { chatgpt_user_id: user, chatgpt_account_id: 'space-one', chatgpt_plan_type: 'plus' } }), 'x'].join('.'), access_token: ['made-up', n].join('-'), refresh_token: ['made-up-r', n].join('-') } });
let tray = null; const am = new AccountManager({ dataDir: path.join(ROOT, 'data'), onChange: (l) => { if (tray) tray.heard(l); } }), A = am.createCodexSubscription({ name: 'Work ChatGPT' }).id, B = am.createCodexSubscription({ name: 'Second ChatGPT' }).id, NEVER = am.createCodexSubscription({ name: 'Third ChatGPT' }).id;
const fileA = path.join(am.codexSubDir(A), 'auth.json');
fs.writeFileSync(fileA, signIn('user-one', 'one@example.test', 1), { mode: 0o600 }); fs.writeFileSync(path.join(am.codexSubDir(B), 'auth.json'), signIn('user-two', 'two@example.test', 1), { mode: 0o600 });
// …and three of Claude's: two that ask (one address in two organisations; two addresses), one whose own reading knows
const claudeAs = (dir, email, org, company, name = '.claude.json') => { fs.mkdirSync(dir, { recursive: true }); claudeAs.n = (claudeAs.n || 0) + 1; fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-' + claudeAs.n, refreshToken: 'rt-' + claudeAs.n, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 25 * 864e5 + claudeAs.n, scopes: ['user:inference'], subscriptionType: 'max' } })); fs.writeFileSync(path.join(dir, name), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: 'p-' + email, organizationUuid: org, organizationName: company } })); };
const signedIn = (dir, attempt) => fs.writeFileSync(path.join(dir, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state: 'success', attempt, updatedAt: Date.now() }));
const LONG = 'a-long-first-name.last-name@department.example.test', claude = (name, email, company) => { const id = am.createSubscription({ name }).id; claudeAs(am.subDir(id), email, 'org-' + company, company); am.finalizeSubscription(id); claudeAs(am.subDir(id), email, 'org-' + company, company); return id; };   // (written twice: nothing ties the second to the store's own look, so the folder names its address alone)
const again = (id, email, company) => { const b = am.reloginBegin(id); claudeAs(am.subDir(id), email, 'org-' + company, company); signedIn(am.subDir(id), b.attempt); return am.reloginResolve(id).outcome; };
const Q1 = claude('Work Max', LONG, 'First Company'), Q2 = claude('A very long subscription account name that runs to sixty chars', 'one@example.test', 'First Company'), KNOWN = claude('Known Max', 'known@example.test', 'First Company');
am.setEmail(Q2, 'typed@example.test'); const asked7 = [again(Q1, LONG, 'Second Company'), again(Q2, 'someone.else@example.test', 'Second Company')];
am.setPoolTarget(am.createPool({ name: 'Work pool', backend: 'codex', members: [A, B] }).id, B);
for (const x of am.list().accounts) am.displayRefresh(x.id);
await am.displaySettled();
const refused = new Map([[A, Date.now() - 4 * 60e3]]);
const heard = [];   // the notices, as the hub sends them to every page
/** the fresh folders that lie in the accounts': the sign-ins that are open */
const open = () => [A, B].flatMap((id) => fs.readdirSync(am.codexSubDir(id)).filter((n) => n.startsWith(AGAIN.PREFIX)).map(() => id));

// ── the page: the section, its toasts, its terminal's line ──
const WWW = path.join(ROOT, 'www'); fs.mkdirSync(WWW);
const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const entry = `import { installManageAgents } from './manage-agents.js';
import { showToast } from './utils.js'; import { noticeWords, takeOwnNotice } from './notice-words.js'; import { t } from './i18n.js';
class App { constructor() { this.ws = { onGlobal() { return () => { }; } }; this._codexAccountUsage = ${JSON.stringify(Object.fromEntries([[A, 0.42], [B, 0.08]].map(([id, u]) => [id, { fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: u, resetsAt: Math.floor(Date.now() / 1000) + 7200 }, sevenDay: { utilization: u / 2, resetsAt: Math.floor(Date.now() / 1000) + 4 * 86400 }, scopedWeekly: [] }])))}; } async refreshAccounts() { return (this._accounts = await (await fetch('/api/accounts')).json()); } openSignInTerminal(cwd, o) { window.__lines.push(o.initialCommand); } }
installManageAgents(App, {});
window.__lines = []; const app = window.app = new App();
window.draw = async () => { const body = document.querySelector('#body'); body.textContent = ''; await app._renderCodexAccounts({ body, selectedHost: null, done() { }, run() { }, refresh: () => window.draw(), st: { codex: { loggedIn: false } } }); };
window.drawClaude = async () => { const body = document.querySelector('#body'); body.textContent = ''; await app._renderClaudeAccounts({ body, selectedHost: null, done() { }, run() { }, refresh: () => window.drawClaude(), st: {} }); };
/** every line of an element's words inside the list and inside each box round it that cuts what runs over, and drawn there (its middle is the element's) */
window.uncut = (el, list) => { const r = document.createRange(); r.selectNodeContents(el); const at = [...r.getClientRects()].filter((b) => b.width > 1), cuts = []; for (let p = el.parentElement; p; p = p === list ? null : p.parentElement) if (p === list || (getComputedStyle(p).overflowX !== 'visible' && getComputedStyle(p).display !== 'contents')) cuts.push(p.getBoundingClientRect()); return at.length > 0 && at.every((b) => { const hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); return !!hit && el.contains(hit) && cuts.every((c) => b.left >= c.left - 1 && b.right <= c.right + 1 && b.top >= c.top - 1 && b.bottom <= c.bottom + 1); }); };
/** THE SISTERS: the other presses that stood in a row's cut line — the pool's «Move them back», the long-lived token's question (its press was the ⋯ menu's alone), the reset credit's «Use…»; planted in the lists the page draws */
window.sisters = async (width, ids) => {
  const real = app.refreshAccounts, was = app._codexAccountUsage; const plant = (l) => ({ ...l, accounts: [...l.accounts.map((a) => (a.id === ids.token ? { ...a, oat: true, oatDaysLeft: 200, oatIdentity: 'hint', oatIdentityOther: ids.long || 'Somebody else’s Max' } : a)), { id: 'pool-planted', name: 'Main pool', type: 'pooled', pooled: true, backend: 'claude', loggedIn: true, facts: { state: 'read' }, current: ids.token, currentName: 'Known Max', members: [ids.token], memberOptions: [], loginState: { state: 'ok' }, fallbackStatus: [{ provider: 'pv-x', label: 'Some provider', running: 2, canReturn: 2, waiting: 1 }] }] });
  app.refreshAccounts = async () => plant(await real.call(app)); app._codexAccountUsage = { ...was, [ids.reset]: { ...was[ids.reset], resetCredits: { availableCount: 2, credits: [{ expiresAt: Math.floor(Date.now() / 1000) + 20 * 86400 }] } } };
  const out = {}; try { for (const [draw, sels] of [[window.drawClaude, ['.pool-fb-back', '.acct-oat-door']], [window.draw, ['.acct-reset-use']]]) { await draw(); const list = document.querySelector('.acct-list'); list.style.width = width + 'px'; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); for (const s of sels) { const e = list.querySelector(s); out[s] = !!e && window.uncut(e, list) && list.scrollWidth <= list.clientWidth + 1 && (!ids.finger || e.getBoundingClientRect().height >= 40); } } } finally { app.refreshAccounts = real; app._codexAccountUsage = was; }
  return out;
};
/** what is wrong with the rows that ask, in a list \`width\` wide (none: the page's own) */
window.asks = async (ids, width, inWindow = false) => {
  document.body.classList.toggle('agents-dialog', inWindow);   // the Agents window's own rules of its presses (style.css .agents-dialog .agent-btn)
  await window.drawClaude(); const list = document.querySelector('.acct-list'); if (width) list.style.width = width + 'px'; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const box = (e) => e.getBoundingClientRect(), L = box(list), bad = [], says = [];
  for (const id of ids) { const row = list.querySelector('.acct-key-row[data-id="' + id + '"]'), q = row.querySelector('.acct-row-q') || row.querySelector('.ob-warn'), at = [...ids].indexOf(id) + 1;
    says.push(q.textContent); if (!window.uncut(q, list)) bad.push(at + ': the question is cut');
    const presses = [...row.querySelectorAll('[data-relogin-answer]')]; if (presses.length !== 2) bad.push(at + ': ' + presses.length + ' answers');
    for (const p of presses) { const b = box(p); if (!(b.width > 0 && b.left >= L.left - 1 && b.right <= L.right + 1 && b.height >= 18) || !window.wholeText(p)) bad.push(at + ': «' + p.dataset.reloginAnswer + '» cannot be read or pressed'); }
    for (const p of presses) { const b = box(p), r = document.createRange(); r.selectNodeContents(p); if ([...r.getClientRects()].some((x) => x.right > b.right + 1 || x.bottom > b.bottom + 1)) bad.push(at + ': the words of «' + p.dataset.reloginAnswer + '» run out of the button'); }
    for (const s of ['.acct-def', '.acct-menu']) { const e = row.querySelector(s), b = box(e), hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); if (!hit || !e.contains(hit)) bad.push(at + ': ' + s + ' cannot be pressed'); } }
  if (list.scrollWidth > list.clientWidth + 1) bad.push('the list scrolls sideways');
  return { bad, says, wide: Math.round(L.width) };
};
window.hear = (m) => { if (!takeOwnNotice(m.key)) showToast(noticeWords(m, t), { type: m.level >= 2 ? 'error' : undefined, duration: 60000 }); };   // app.js's rule: a press of this page is said by the press itself
/** every line of an element's words is drawn, and nothing lies over it: at its two ends and in its middle the page finds the element itself */
window.wholeText = (el) => { const r = document.createRange(); r.selectNodeContents(el); const at = [...r.getClientRects()].filter((b) => b.width > 1); return at.length > 0 && at.every((b) => [b.left + 1, (b.left + b.right) / 2, b.right - 1].every((x) => { const hit = document.elementFromPoint(x, (b.top + b.bottom) / 2); return !!hit && el.contains(hit); })); };
/** what is wrong with a refused row in a list \`width\` wide, in words */
window.narrow = async (id, width) => {
  await window.draw(); const list = document.querySelector('.acct-list'); list.style.width = width + 'px'; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const row = list.querySelector('.acct-key-row[data-id="' + id + '"]'), q = (s) => row.querySelector(s), box = (e) => e.getBoundingClientRect(), L = box(list), out = [], chip = q('.acct-login-chip'), words = chip.querySelector('span'), name = q('.acct-key-name');
  const inside = (b) => b.width > 0 && b.left >= L.left - 1 && b.right <= L.right + 1, meets = (a, b) => a.width > 0 && b.width > 0 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  for (const [what, s] of [['the star', '.acct-def'], ['the ⋯', '.acct-menu']]) { const e = q(s), b = box(e), hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); if (!inside(b) || !hit || !e.contains(hit)) out.push(what + ' cannot be pressed'); }
  if (box(name).width < Math.min(name.scrollWidth, 60)) out.push('the name is ' + Math.round(box(name).width) + ' px wide');
  if (!inside(box(chip)) || !window.wholeText(words)) out.push('the line is cut');
  for (const [what, s] of [['the name', '.acct-key-name'], ['the address', '.acct-key-tail'], ['the reading', '.acct-usage-cell > *'], ['the buttons', '.acct-key-actions']]) for (const e of row.querySelectorAll(s)) if (meets(box(chip), box(e))) out.push('the line lies over ' + what);
  if ([...row.querySelectorAll('.acct-usage-cell *')].some((e) => box(e).width > 0 && !inside(box(e)))) out.push('the reading lies outside the list');
  return { bad: out, says: words.textContent, reading: [...row.querySelectorAll('.acct-usage-cell *')].some((e) => box(e).width > 0), wide: Math.round(L.width) };
};
window.ready = true;`;
// THE STAND PAGE (§8, §9): the real tray, the real For-you window and the whole of Manage agents, over an app that has nothing else; the hub's pushes come after each of the page's own requests
const stand = `import { installManageAgents } from './manage-agents.js'; import { installUserTodos } from './user-todos-panel.js'; import { openInboxWindow } from './inbox-window.js';
const heard = new Set(), phone = matchMedia('(max-width: 768px)').matches; window.__opened = [];
class App { constructor() { this.ws = { onGlobal: (f) => { heard.add(f); return () => heard.delete(f); }, on() { }, send() { }, onStateChange() { return () => { }; } }; this.sessions = new Map(); this.ready = Promise.resolve(); this.isMobile = phone; this.isTouch = phone; this.settings = { get: () => undefined, on() { }, off() { }, onSaveState() { return () => { }; } };
    this.sidebar = { _allSessions: [], isOpen: false, toggle() { }, _getSessionStateKey: () => '' }; const windows = new Map();
    this.wm = { windows, activeWindowId: null, revealWindow() { }, setInboxBadge() { }, createWindow: (o) => { const element = document.createElement('div'), content = document.createElement('div'); element.className = 'window window-active'; content.className = 'window-content'; element.style.cssText = 'position:fixed;left:20px;top:20px;width:min(860px, calc(100vw - 40px));height:560px;z-index:50;display:flex'; content.style.cssText = 'flex:1;min-width:0;display:flex'; element.append(content); document.body.append(element); const w = { id: 'w' + windows.size, type: o.type, element, content, _listenerCtl: new AbortController() }; windows.set(w.id, w); return w; } }; }
  viewportClass() { return phone ? 'compact' : 'wide'; } async refreshAccounts() { return (this._accounts = await (await real('/api/accounts')).json()); }
  openShellTerminal(c, o) { window.__opened.push(o && o.initialCommand); } openSignInTerminal(c, o) { window.__opened.push(o && o.initialCommand); } }
installManageAgents(App, {}); const real = window.fetch.bind(window), app = window.app = new App();
window.push = async () => { const d = await (await real('/api/user-todos')).json(); await app.refreshAccounts(); for (const f of heard) f({ type: 'user-todos-updated', todos: d.todos }); app._agentsRefreshHook?.({ byItself: true }); };
window.fetch = async (u, o) => { const r = await real(u, o); if (o && o.method === 'POST' && /relogin|user-todos/.test(String(u))) setTimeout(window.push, 30); return r; };
/** the side panel as the sidebar lays it: the panel, with a scroll of its own that it does not need, in the list that scrolls */
window.rail = (width) => { const list = document.createElement('div'), panel = document.createElement('div'); list.id = 'all-sessions-list'; list.style.cssText = 'position:fixed;left:0;top:0;height:640px;overflow-y:auto;z-index:60;background:var(--bg);width:' + width + 'px'; panel.className = 'rail-panel rail-panel-agents'; list.append(panel); document.body.append(list); app._showAgentsDialog({ container: panel }); };
installUserTodos(app); window.inbox = (o) => openInboxWindow(app, o || {});
/** which of an element's words are drawn: every letter's box inside the element's own */
window.drawnOf = (e) => { const b = e.getBoundingClientRect(), r = document.createRange(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let out = ''; for (let n; (n = w.nextNode());) for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const c = r.getBoundingClientRect(); if (c.width && c.bottom <= b.bottom + 1 && c.right <= b.right + 1) out += n.data[i]; } return out; };
app.refreshAccounts().then(() => { window.ready = true; });`;
const bundle = (outfile, plugins, contents = entry) => esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(WWW, outfile), logLevel: 'silent', loader: { '.css': 'text' }, plugins });
await bundle('page.js', [stub]);
// the red copy: the line as a bare child of the name's own line, and no key heard there
const CHIP = "loginExpiryChipHtml(a, { local: !selectedHost })", HOME = "${acctExtrasHtml({ login: isPool ? '' : " + CHIP + " })}</span>\n        <span class=\"acct-usage-cell\"${isPool ? (a.current ? ` data-usage-src=\"codex\"";
const old = (t) => anchored(anchored(anchored(anchored(t, HOME, HOME.replace("${acctExtrasHtml({ login: isPool ? '' : " + CHIP + " })}", ''), 'not below the name'), "${ident}${hint}</span>${(isPool ? a.current", "${ident}${hint}</span>${isPool ? '' : " + CHIP + "}${(isPool ? a.current", 'in the name\'s own line'), "that serve Codex\n    left.onkeydown = loginChipKeys;\n", 'that serve Codex\n', 'no key is heard'), " && (a?.loggedIn || a?.signInRefused || signinUnread(a))) items.splice(1, 0, { label: t('Sign in again')", ") items.splice(1, 0, { label: t('Sign in again')", 'offered on every row');
await bundle('old.js', [stub, { name: 'old', setup(b) { b.onLoad({ filter: /[\\/]manage-agents\.js$/ }, (x) => ({ contents: old(fs.readFileSync(x.path, 'utf8')), loader: 'js' })); } }]);
// …and the question as the release drew it: in the row's one cut line, naming neither side
const asOf467 = (t) => anchored(anchored(t, "  if (a && a.reloginAsk && local) return escHtml(", "  if (a && a.reloginAsk) { const R = (x, w) => `<button type=\"button\" class=\"btn-create acct-relogin-answer\" data-relogin-answer=\"${x}\">${escHtml(w)}</button>`; return `<span class=\"acct-relogin-ask\"><span class=\"ob-warn\">${escHtml(t('Is the new sign-in the same account as this row?'))}</span> ${R('same', t('The same account: keep this row'))} ${R('another', t('Another account: make a new row'))}</span>`; }\n  if (a && a.reloginAsk && local) return escHtml(", 'the release\'s tail'), "${selectedHost ? '' : reloginAskHtml(a) + reloginDoneHtml(a)}", '', 'nothing under the row');
await bundle('asks467.js', [stub, { name: 'asks467', setup(b) { b.onLoad({ filter: /[\\/]manage-agents\.js$/ }, (x) => ({ contents: asOf467(fs.readFileSync(x.path, 'utf8')), loader: 'js' })); } }]);
await bundle('stand.js', [stub], stand);
// …and the red one: the window hears a declared press at once, and the form is drawn anew from its top
await bundle('stand-red.js', [stub, { name: 'red', setup(b) { b.onLoad({ filter: /[\\/]inbox-window\.js$/ }, (x) => ({ contents: anchored(fs.readFileSync(x.path, 'utf8'), "if (a.startsWith('btn:') && (btnOf(it, a) || {}).armed &&", "if (false && a.startsWith('btn:') &&", 'a declared press heard at once'), loader: 'js' })); b.onLoad({ filter: /[\\/]manage-agents\.js$/ }, (x) => ({ contents: anchored(fs.readFileSync(x.path, 'utf8'), '      place.hold(tab);\n', '', 'the place not held'), loader: 'js' })); } }], stand);
// …and its first form: the old end laid in the form and not in what scrolls, and the first pass's place kept whatever was scrolled since
await bundle('stand-first.js', [stub, { name: 'first', setup(b) { b.onLoad({ filter: /[\\/]keep-place\.js$/ }, (x) => ({ contents: anchored(anchored(fs.readFileSync(x.path, 'utf8'), "      if (getComputedStyle(held.s).position === 'static') { held.s.style.position = 'relative'; held.placed = true; }\n      held.s.appendChild(held.end);", "      body.style.position = 'relative'; body.appendChild(held.end);", 'the old end in the form'), 'held.what === what && still()) return;', 'held.what === what) return;', 'the first place stands'), loader: 'js' })); } }], stand);
const SHEETS = [...fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8').matchAll(/<link rel="stylesheet" href="\/([\w-]+\.css)">/g)].map((m) => m[1]).filter((f) => fs.existsSync(path.join(REPO, 'public', f)));   // the page's own, in its order (one that the build makes may not lie there)
for (const f of SHEETS) fs.copyFileSync(path.join(REPO, 'public', f), path.join(WWW, f));
for (const [html, js] of [['index.html', 'page.js'], ['old.html', 'old.js'], ['asks467.html', 'asks467.js'], ['stand.html', 'stand.js'], ['stand-red.html', 'stand-red.js'], ['stand-first.html', 'stand-first.js']]) fs.writeFileSync(path.join(WWW, html), '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + SHEETS.map((f) => `<link rel="stylesheet" href="/${f}">`).join('') + '</head><body>' + (/^stand/.test(html) ? '<div id="sidebar"><div class="sidebar-section"></div></div><div id="phone-home" class="hidden"></div><button id="mobile-nav-todos"></button><div id="taskbar-user-todos" class="taskbar-user-todos" style="position:fixed;right:40px;bottom:8px;width:60px;height:24px"></div><div id="user-todos-popup" class="usage-popup ut-popup hidden"></div>' : '<div id="body" style="padding:12px;max-width:760px"></div>') + '<script>localStorage.setItem("vibespace.lang", new URLSearchParams(location.search).get("lang") || "zh")</' + 'script><script src="/' + js + '"></' + 'script></body></html>');
const questions = []; const app = express(); app.use(express.json()); app.use((req, res, next) => { if (/\/signin-again(\/|$)/.test(req.path)) questions.push([/signin-again\/./.test(req.path) ? 'question' : 'press', req.headers['x-vibespace-by-itself'] || 'a person'].join()); next(); });
ROUTES.create({ app, rootDir: ROOT, activeSessions: new Map(), auth: {}, NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: 'helper', CLAUDE_CMD: 'claude', buildClaudeSubscriptionLoginCommand: ({ attempt }) => 'sign in ' + attempt, engine: { shownUsageCache: () => null, signInRefusedAt: (id) => refused.get(id) || null, noteSignedIn: (id) => { refused.delete(id); } }, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(),
  getAccounts: () => am, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null, openPages: () => 1,
  serverNotice: (key, text, o) => heard.push({ type: 'server-notice', key, level: o.level, text, i18n: o.i18n }) });   // → how many: said
// For you: the real store, brought up to the accounts list by the hub's own module; the page's two doors as server.js has them
fs.mkdirSync(path.join(ROOT, 'todos')); const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), todos = new UserTodoManager({ dataDir: path.join(ROOT, 'todos'), onChange() { }, expirySweepMs: 0 }); tray = require(path.join(REPO, 'src/server/relogin-ask.js')).create({ todos: () => todos }); tray.heard(am.list());
app.get('/api/user-todos', (req, res) => res.json({ todos: { ...todos.snapshot(), now: Date.now() } }));
require(path.join(REPO, 'src/routes/user-todos-reply.js')).registerResolveManyRoute(app, { userTodos: todos });
let machines = 0; app.get('/api/hosts', (req, res) => res.json({ hosts: Array.from({ length: machines }, (_, i) => ({ id: 'h-' + i, name: 'made-up-' + i, host: 'made-up-' + i, transport: 'ssh' })) })); app.use('/api/hosts/', (req, res) => setTimeout(() => res.json({ error: 'made up: does not answer' }), 2500));   // §9: machines that take their time
app.post('/api/user-todos/:id', (req, res) => { try { res.json({ success: true, item: todos.setStatus(req.params.id, req.body.status, 'user', { shown: req.body.shown }) }); } catch (e) { res.status(400).json({ error: e.message }); } });
app.use(express.static(WWW));
const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));

// ── the terminal: the line, run by sh, the stand-in first on its path ──
const runs = (line, text) => new Promise((r) => { const f = path.join(ROOT, 'sign-in.json'); fs.writeFileSync(f, text); spawn('sh', ['-c', line], { env: { ...LINE_ENV, VS_SIGN_IN: f }, stdio: 'ignore' }).on('exit', r); });

const HUB = 'hub.example.test'; let chrome = null, sock = null;
try {
  const home = path.join(ROOT, 'home'), run = path.join(ROOT, 'xdg'); fs.mkdirSync(home); fs.mkdirSync(run, { mode: 0o700 });
  const at = await startChrome(CHROME, [...CHROME_QUIET, chromeNames({ map: { [HUB]: '127.0.0.1' } }), '--headless=new', '--remote-debugging-port=' + (await freePort()), '--no-first-run', '--disable-gpu', '--password-store=basic', '--window-size=900,700', '--user-data-dir=' + path.join(ROOT, 'chrome'), 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: home, XDG_RUNTIME_DIR: run }, suite: 'test-signin-again-chrome' });
  chrome = at.child; sock = new WS(at.target.webSocketDebuggerUrl); await new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); });
  let seq = 0; const pend = new Map(), errors = [];
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'the page threw'); return r.result.value; };
  const seen = (e) => until(() => ev(`!!(${e})`));
  const shot = async (name, sel = null) => { await sleep(350); /* what moves in has come to rest */ const clip = sel ? await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: Math.max(0, b.left - 8), y: Math.max(0, b.top - 8), width: b.width + 16, height: b.height + 16, scale: 2 }; })()`) : undefined; fs.writeFileSync(path.join(PNG, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) })).data, 'base64')); };
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const size = (width, height, mobile) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  const goto = async (at) => { await cdp('Page.navigate', { url: `http://${HUB}:${srv.address().port}/${at}` }); await seen(`window.ready === true && location.href.endsWith(${JSON.stringify('/' + at)})`); };
  /** a key, on the element that has the focus */
  const key = async (k) => { const e = { key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: k === ' ' ? 32 : 13, text: k === ' ' ? ' ' : '\r' }; await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...e }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...e, text: undefined }); };
  await size(900, 700, false); await goto('');
  const ROW = `.acct-key-row[data-id="${A}"]`, WELL = `.acct-key-row[data-id="${B}"]`, chip = (row) => `document.querySelector('${row} .acct-login-chip')`;
  /** the hub's notice arrives, and the page has asked how its own press ended: what stands there then, and how often it says `words` */
  const toldOnce = async (words) => { await until(() => heard.length); await hearAll(); await seen(`[...document.querySelectorAll('.global-toast-body')].some((x) => x.textContent.includes(${JSON.stringify(words)}))`); await ev('window.draw()'); return ev(`[...document.querySelectorAll('.global-toast-body')].filter((x) => x.textContent.includes(${JSON.stringify(words)})).length`); };
  const toasts = () => ev(`[...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).join(' | ')`), lines = () => ev('window.__lines.length'), dialog = `[...document.querySelectorAll('.dialog-overlay, .modal-overlay, dialog, .dialog')].at(-1)`;
  const hearAll = async () => { for (const m of heard.splice(0)) await ev(`window.hear(${JSON.stringify(m)})`); };
  const wipe = () => ev(`document.querySelectorAll('.global-toast').forEach((x) => x.remove())`);
  /** where the row's line stands: whole (nothing of it cut), inside its row, and what it says */
  const placed = (row) => ev(`(() => { const c = ${chip(row)}; if (!c) return null; const s = c.querySelector('span') || c, b = c.getBoundingClientRect(), r = document.querySelector('${row}').getBoundingClientRect(); return { text: s.textContent, whole: window.wholeText(s), inside: b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1, right: Math.round(b.right), wide: innerWidth, page: document.documentElement.scrollWidth }; })()`);

  // §1
  await ev('window.draw()'); const p1 = await placed(ROW), none = await ev(`!${chip(WELL)}`); await shot('row', '#body');
  ok(!!p1 && p1.text === '登录被拒绝——请重新登录' && p1.inside && p1.whole && none, '§1 the refused account\'s row says it, whole and inside its row; the one that is well says nothing', { p1, none });
  await ev(`${chip(ROW)}.click()`); await seen('window.__lines.length === 1'); const line = await ev('window.__lines[0]'), t1 = await toasts();
  ok(line.includes('"$p" login --device-auth') && line.trim().endsWith('"codex"') /* the program it runs, named last */ && line.includes(AGAIN.PREFIX) && t1.includes('已打开终端') && t1.includes('Work ChatGPT'), '§1 its press opens the vendor\'s own sign-in in a terminal, at once, and says with whom to sign in', { line: line.slice(-160), t1 });
  await wipe(); await runs(line, signIn('user-one', 'one@example.test', 2)); const n2 = await toldOnce('已在“Work ChatGPT”上重新登录'), t2 = await toasts(); await shot('signed-in');
  ok(n2 === 1 && await ev(`!${chip(ROW)}`) && fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2), '§1 signed in as the same account: it is said, once, the row\'s line is gone, the new sign-in is the account\'s', { n2, t2 });

  // §2
  refused.set(A, Date.now() - 60e3); await wipe(); await ev('window.draw()'); await ev(`${chip(ROW)}.click()`); await seen('window.__lines.length === 2'); await wipe();
  await runs(await ev('window.__lines[1]'), signIn('user-three', 'three@example.test', 3)); const n3 = await toldOnce('three@example.test'), t3 = await toasts(); await shot('another');
  ok(n3 === 1 && t3.includes('不是同一个账号') && t3.includes('没有做任何改动') && t3.includes('添加 ChatGPT 账号') && !!(await placed(ROW)) && fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2), '§2 signed in as another account: said by name with the way to add it; the row and its sign-in stay as they were', t3);

  // §3
  await wipe(); const menuOf = async (row) => { await ev(`document.querySelector('${row} .acct-menu').click()`); await seen(`[...document.querySelectorAll('.context-menu *')].some((x) => x.textContent.trim() === '重新登录')`); };
  const press = (words, within = '.context-menu') => ev(`[...document.querySelectorAll('${within} *')].filter((x) => x.textContent.trim() === '${words}').at(-1).click()`);
  await menuOf(WELL); await shot('menu'); const drawn = await ev(`getComputedStyle(document.querySelector('.context-menu')).backgroundColor`); await press('重新登录'); await seen(`document.body.textContent.includes('据 VibeSpace 所知')`); await shot('well'); const n0 = await lines();
  await ev(`[...document.querySelectorAll('button')].filter((x) => /^取消$/.test(x.textContent.trim())).at(-1).click()`); await sleep(150);
  ok(/^rgba?\(/.test(drawn) && drawn !== 'rgba(0, 0, 0, 0)', 'the menu is drawn as the page draws it (its sheets are the page\'s own)', { drawn, SHEETS });
  ok(n0 === 2 && await lines() === 2 && open().length === 0, '§3 on an account that is well the menu\'s «重新登录» asks first, and «取消» opens nothing', { n0, after: await lines(), open: open().length });
  const offered = async () => { await ev(`document.querySelector('.acct-key-row[data-id="${NEVER}"] .acct-menu').click()`); await seen(`[...document.querySelectorAll('.context-menu *')].some((x) => x.textContent.trim() === '重命名账号')`); const l = await ev(`[...document.querySelectorAll('.context-menu *')].map((x) => x.textContent.trim())`); await ev(`document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); document.querySelectorAll('.context-menu').forEach((x) => x.remove())`); return l; }, offers = await offered();
  ok(offers.includes('重命名账号') && !offers.includes('重新登录'), '§3 one that never signed in is offered no «重新登录»: whose the new one is could be compared with nobody', offers);

  // §4
  await ev(`${chip(ROW)}.focus()`); await key('Enter'); await seen('window.__lines.length === 3'); const entered = await lines(); await ev(`${chip(ROW)}.focus()`); await key(' '); const spoke = await seen(`document.body.textContent.includes('已经在一个终端里打开')`); await shot('open');
  ok(entered === 3 && spoke, '§4 Enter on the row\'s line is its press, and so is Space', { entered, spoke });
  await ev(`[...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === '重新开始').at(-1).click()`); await seen('window.__lines.length === 4');
  const both = [await ev('window.__lines[2]'), await ev('window.__lines[3]')]; await runs(both[0], signIn('user-one', 'one@example.test', 8)); await sleep(150); const still = fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2);
  ok(both[0] !== both[1] && still && open().join() === A, '§4 a second press while one is open is told so; started over, the first one counts for nothing', { still });

  // §5
  await size(390, 844, true); await wipe(); await ev('window.draw()'); const p5 = await placed(ROW); await shot('phone-row');
  ok(!!p5 && p5.text === '登录被拒绝——请重新登录' && p5.inside && p5.whole && p5.right <= 390 && p5.page <= 390, '§5 on a phone the line stands whole inside its row, and nothing scrolls sideways', p5);
  await runs(both[1], signIn('user-three', 'three@example.test', 9)); const n5 = await toldOnce('three@example.test'); await sleep(200); await shot('phone-another');
  const box = await ev(`(() => { const b = [...document.querySelectorAll('.global-toast')].at(-1).getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; })()`);
  ok(n5 === 1 && box.left >= 0 && box.right <= 390 && box.top >= 0 && box.bottom <= 844, '§5 …and so does the refusal of the wrong account', box);

  // §6
  const LANGS = ['en', 'zh', 'ja'], WIDE = [195, 215, 335], faults = async (page, pic) => { const out = {}; for (const lang of LANGS) { await goto(`${page}?lang=${lang}`); for (const w of WIDE) { const at = `${lang} ${w}`; out[at] = await ev(`window.narrow(${JSON.stringify(A)}, ${w})`); const name = pic(lang, w); if (name) await shot(name, '.acct-list'); } } return out; };
  refused.set(A, Date.now() - 4 * 60e3); await size(900, 700, false); const now = await faults('', (l, w) => `narrow-${l}-${w}`), red = await faults('old.html', (l, w) => (l === 'en' && w === 195 ? 'narrow-red-en-195' : null));
  ok(Object.entries(now).every(([at, x]) => x.bad.length === 0 && x.reading && x.wide === Number(at.split(' ')[1])) && new Set(Object.values(now).map((x) => x.says)).size === 3, '§6 the line stands whole and over nothing, the star and the ⋯ can be pressed and the name can be read, in a list 195, 215 and 335 wide, in three languages, beside a usage reading', now);
  ok(['en 195', 'en 215', 'ja 195', 'ja 215'].every((at) => red[at].bad.some((x) => x.includes('cannot be pressed'))) && red['en 335'].bad.length > 0, '§6 RED CONTROL: in the name\'s own line it pushes the star and the ⋯ out of a narrow list, and takes the name\'s place in a wider one', Object.fromEntries(Object.entries(red).map(([at, x]) => [at, x.bad.join('; ')])));
  // §7
  const post = async (id, door, body) => (await fetch(`http://127.0.0.1:${srv.address().port}/api/accounts/${id}/${door}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })).json();
  const WIDTHS = [128, 170, 215, 260, 320, 480, 700], bothOf = JSON.stringify([Q1, Q2]), at7 = async (page, langs, pic) => { const out = {}; for (const lang of langs) { await goto(`${page}?lang=${lang}`); for (const w of WIDTHS) { out[`${lang} ${w}`] = await ev(`window.asks(${bothOf}, ${w})`); if (pic) await shot(`${pic}-${lang}-${w}`, '.acct-list'); } } return out; };
  await size(900, 1400, false); const drawn7 = await at7('', LANGS, 'asks'), red7 = await at7('asks467.html', ['zh', 'en'], 'asks-red'), named = (x, ...has) => has.every((h) => x.includes(h));
  ok(asked7.join() === 'ask,ask' && Object.values(drawn7).every((x) => x.bad.length === 0) && LANGS.every((l) => named(drawn7[l + ' 170'].says[0], 'First Company', 'Second Company') && !drawn7[l + ' 170'].says[0].includes('@') && named(drawn7[l + ' 170'].says[1], 'one@example.test', 'someone.else@example.test')) && new Set(Object.values(drawn7).map((x) => x.says[1])).size === 3, `§7 a row that asks: the question names both sides, whole, with its two answers whole and to be pressed, in a list ${WIDTHS.join(', ')} wide, in three languages`, Object.fromEntries(Object.entries(drawn7).filter(([, x]) => x.bad.length)));
  const drawn7w = {}; for (const lang of LANGS) { await goto(`?lang=${lang}`); for (const w of [128, 170, 215, 320]) drawn7w[`${lang} ${w}`] = await ev(`window.asks(${bothOf}, ${w}, true)`); } await shot('asks-window-ja-320', '.acct-list'); await ev(`document.body.classList.remove('agents-dialog')`);
  ok(Object.values(drawn7w).every((x) => x.bad.length === 0), '§7 …and in the Agents window, whose own rule keeps a press on one line', Object.fromEntries(Object.entries(drawn7w).filter(([, x]) => x.bad.length)));
  await goto('?lang=ja'); await ev(`document.head.insertAdjacentHTML('beforeend', '<style>.agents-dialog .agent-btn { white-space: nowrap !important; }</style>')`); const redW = await ev(`window.asks(${bothOf}, 128, true)`); await ev(`document.body.classList.remove('agents-dialog')`);
  ok(redW.bad.some((x) => x.includes('run out of the button')), '§7 RED CONTROL: under that rule the words run out of the button', redW.bad);
  const cutAt = (l, which) => WIDTHS.filter((w) => red7[`${l} ${w}`].bad.some((x) => x.includes(`«${which}»`)));
  ok(['zh', 'en'].every((l) => [170, 215, 260, 320].every((w) => cutAt(l, 'same').includes(w) && cutAt(l, 'another').includes(w)) && cutAt(l, 'another').includes(480)) && !red7['zh 170'].says[0].includes('@'), '§7 RED CONTROL, as 2.369.467 drew it: neither answer to be pressed at 170 to 320, the second not at 480 either, and no side named', Object.fromEntries(['zh', 'en'].map((l) => [l, { same: cutAt(l, 'same'), another: cutAt(l, 'another') }])));
  const sis = {}; for (const lang of ['zh', 'en']) { await goto(`?lang=${lang}`); for (const w of [...WIDTHS, 300, 341, 360, 420]) sis[`${lang} ${w}`] = await ev(`window.sisters(${w}, ${JSON.stringify({ token: KNOWN, reset: B })})`); }
  ok(Object.values(sis).every((x) => Object.keys(x).length === 3 && Object.values(x).every((v) => v === true)), '§7 its sisters: a pool\'s «Move them back», the press of a long-lived token\'s question and a reset credit\'s «Use…» stand whole in their rows, at every width', Object.fromEntries(Object.entries(sis).filter(([, x]) => Object.values(x).some((v) => !v))));
  const longAt = {}; for (const lang of LANGS) { await goto(`?lang=${lang}`); for (const w of [170, 190, 215, 300]) longAt[`${lang} ${w}`] = (await ev(`window.sisters(${w}, ${JSON.stringify({ token: KNOWN, reset: B, long: 'a-really-long-first-name.last-name@subdomain.of.a.long.example.invalid' })})`))['.acct-oat-door']; }
  ok(Object.values(longAt).every((x) => x === true), '§7 …a long-lived token\'s question that names another row by a long address: whole, and the list never scrolls sideways', longAt);
  for (const w of [390, 320]) { await size(w, 844, true); const f = {}; for (const lang of LANGS) { await goto(`?lang=${lang}`); f[lang] = await ev(`window.sisters(${w - 24}, ${JSON.stringify({ token: KNOWN, reset: B, finger: true })})`); } if (w === 390) await shot('sisters-phone'); ok(Object.values(f).every((x) => Object.values(x).every((v) => v === true)), `§7 …on a phone ${w} wide each of the sisters' presses is 40 px high, whole`, f); }
  await size(280, 1300, true); await goto('?lang=en'); const p280 = await ev(`window.asks(${bothOf}, 0, true)`); ok(p280.bad.length === 0, '§7 …and the two answers on the narrowest phone, 280 wide', p280);
  await size(390, 844, true); await goto('?lang=zh'); const p7 = await ev(`window.asks(${bothOf}, 0)`); await shot('asks-phone'); ok(p7.bad.length === 0 && await ev('document.documentElement.scrollWidth') <= 390, '§7 …and on a phone, 390 wide', p7);
  await size(900, 1400, false); await goto('?lang=zh'); await ev('window.drawClaude()'); await ev(`document.querySelector('.acct-list').style.width = '260px'`);
  const R1 = `.acct-key-row[data-id="${Q1}"]`, R2 = `.acct-key-row[data-id="${Q2}"]`, menu7 = async (row) => { await ev(`document.querySelector('${row} .acct-menu').click()`); await seen(`document.querySelector('.context-menu')`); return ev(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((x) => x.textContent.trim())`); };
  const m7 = await menu7(R1); await shot('asks-menu'); ok(m7[0] === '同一个账号：保留这一行' && m7[1] === '另一个账号：新建一行' && !m7.some((x) => x.includes('登录')), '§7 the ⋯ menu begins with the same two answers, and offers no other sign-in beside them', m7);
  await press('同一个账号：保留这一行'); await seen(`document.querySelector('${R1} .acct-relogin-done')`); const s7 = await ev(`document.querySelector('${R1} .acct-relogin-done').textContent`); await shot('answered', '.acct-list');
  ok(s7.includes('已回答：是同一个账号') && !s7.includes('@') && s7.includes('收回') && am.readSubCreds(Q1).loggedIn, '§7 answered in the menu: the row holds the sign-in, and says what was answered', s7);
  const rows7 = () => am.list().accounts.length, n7 = rows7(), rest = () => sleep(800); /* a press counts on what has stood (press-arm.js) */ await wipe(); await rest(); await ev(`document.querySelector('${R2} [data-relogin-answer="another"]').click()`); await seen(`document.querySelector('${R2} .acct-relogin-done')`); await goto('?lang=zh'); await ev('window.drawClaude()'); const s8 = await ev(`document.querySelector('${R2} .acct-relogin-done').textContent`); await shot('answered-both', '.acct-list');
  ok(rows7() === n7 + 1 && s8.includes('已回答：不是') && s8.split('someone.else@example.test').length === 2, '§7 «不是，新建一行» under the row: a new row, and the row still says so to a page opened later (another device)', s8);
  await rest(); await ev(`document.querySelector('${R2} .acct-relogin-back').click()`); await seen(`document.querySelector('${R2} [data-relogin-answer="same"]')`); await shot('taken-back', '.acct-list');
  ok(rows7() === n7 && !!am.get(Q2).reloginAsk && await ev(`!document.querySelector('${R2} .acct-relogin-done')`), '§7 «收回»: the question stands again with its two answers, and the row that was made is gone', rows7());
  const begun = await post(KNOWN, 'relogin'); claudeAs(am.subDir(KNOWN), 'known@example.test', 'org-First Company', 'First Company'); signedIn(am.subDir(KNOWN), begun.loginCmd.split(' ').at(-1)); const fin = await post(KNOWN, 'relogin-finalize');
  ok(fin.outcome === 'same' && !am.get(KNOWN).reloginAsk, '§7 over the real routes: where the row\'s own sign-in is known by its address and its organisation, the same account signed in again is kept in its row, and nothing is asked', fin);
  // §8
  const itemOf = (id) => todos.idsWhere((i) => i.action && i.action.accountId === id).map((x) => todos.get(x)).find((i) => i.status === 'open'), bothAsk = async () => { for (const id of [Q1, Q2]) if (!am.get(id).reloginAsk) { am.reloginTakeBack(id); } };
  // the first press of two goes through the still door; the second is one PLACE pressed again, whatever stands there by then: that is what is asked here, so no door can aim it
  const aimed = stillPresser({ evalJs: ev, cdp }), again = async ({ x, y }, finger) => { if (finger) { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); return cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 2 }); };
  await bothAsk(); await size(1280, 900, false); const tray8 = {};
  for (const lang of LANGS) { await goto(`stand.html?lang=${lang}`); await ev(`document.getElementById('taskbar-user-todos').click()`); await seen(`document.querySelectorAll('#user-todos-popup .ut-item .ut-armed').length === 4`); await sleep(250);
    tray8[lang] = await ev(`[...document.querySelectorAll('#user-todos-popup .ut-item')].map((r) => { const t = r.querySelector('.ut-text'); const all = (e) => window.drawnOf(e).replace(/\\s+/g, '') === e.textContent.replace(/\\s+/g, ''); return { whole: all(t), says: t.textContent, presses: [...r.querySelectorAll('.ut-armed')].map((b) => all(b) && b.getBoundingClientRect().height >= 24), closers: [...r.querySelectorAll('.ut-done, .ut-dismiss')].map((b) => b.className.includes('ut-hide') + ':' + b.title) }; })`); await shot('foryou-tray-' + lang, '#user-todos-popup'); }
  const q8 = am.list().accounts.find((x) => x.id === Q1).reloginAsk, faults8 = Object.entries(tray8).flatMap(([l, rows]) => rows.flatMap((r) => [...(r.whole ? [] : [l + ': cut: ' + r.says]), ...(r.presses.length === 2 && r.presses.every(Boolean) ? [] : [l + ': an answer cut']), ...(r.closers.length === 1 && r.closers[0].startsWith('true:') ? [] : [l + ': closers ' + r.closers.join()])]));
  ok(LANGS.every((l) => tray8[l].length === 2 && tray8[l].some((r) => named(r.says, LONG, q8.was.org, q8.now.org)) && tray8[l].some((r) => named(r.says, 'typed@example.test', 'someone.else@example.test'))) && !faults8.length, '§8 in the tray each question stands whole over its two whole answers, with what the row says: both organisations of the one address, or the address the row was given; its one closer is «Hide»; in three languages', { faults8, tray8: tray8.zh });
  // a double click, at one place, in the window: it goes on to the next account's question, whose two answers stand where these stood
  // THE PREMISE IS LAID, NOT HOPED FOR: how many lines a question takes is a machine's fonts' say, and where one of the two took a line more (the hosted runner), the next one's answers stood lower and the second click fell
  // beside them, on the page as it is and on the red copy alike. So both are opened once, and what stands over the answers is given the height that the taller of the two needs
  const over8 = async (id) => { await ev(`window.inbox({ itemId: ${JSON.stringify(itemOf(id).id)} })`); await seen(`document.querySelector('.iw-title').textContent.includes(${JSON.stringify(am.get(id).name.slice(0, 20))}) && [...document.querySelectorAll('.iw-act')].some((x) => /留在这一行/.test(x.textContent))`); await sleep(150);
    return ev(`(() => { const acts = document.querySelector('.iw-actions'), b = [...acts.querySelectorAll('.iw-act')].find((x) => /留在这一行/.test(x.textContent)).getBoundingClientRect(); return { at: [Math.round(b.x), Math.round(b.y)], over: [...acts.parentElement.children].slice(0, [...acts.parentElement.children].indexOf(acts)).map((e) => [e.className.split(' ')[0], e.getBoundingClientRect().height]) }; })()`); };
  const level8 = async () => { const a = await over8(Q1), b = await over8(Q2), most = {}; for (const [c, h] of [...a.over, ...b.over]) most[c] = Math.max(most[c] || 0, h); const css = Object.entries(most).filter(([, h]) => h > 0).map(([c, h]) => `.${c} { min-height: ${h}px; box-sizing: border-box; }`).join(' ');
    await ev(`document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(css)} })), 1`); const now = [await over8(Q1), await over8(Q2)].map((x) => x.at.join()); places8.push({ before: [a.at.join(), b.at.join()], now }); return now[0] === now[1]; };
  const places8 = [], twice = async (page) => { await bothAsk(); await goto(`${page}?lang=zh`); if (!(await level8())) return ['the two answers do not stand in one place', places8.at(-1)]; await ev(`window.inbox({ itemId: ${JSON.stringify(itemOf(Q2).id)} })`); await seen(`[...document.querySelectorAll('.iw-act')].some((x) => /留在这一行/.test(x.textContent))`); await sleep(900);
    const first = await ev(`document.querySelector('.iw-title').textContent`); await shot('foryou-window'); const hit8 = await aimed(`JS:[...document.querySelectorAll('.iw-act')].find((x) => /留在这一行/.test(x.textContent))`); await seen(`document.querySelector('.iw-title').textContent !== ${JSON.stringify(first)}`); await again(aimed.last.look); await sleep(700); if (!hit8) return ['the first press missed', aimed.last];
    return [Q2, Q1].map((id) => !!am.get(id).reloginDone); };
  const two8 = await twice('stand.html'), told8 = await toasts(), red8 = await twice('stand-red.html');
  ok(JSON.stringify(two8) === '[true,false]' && told8.includes('看清楚后再按一次'), '§8 a double click on an answer answers the question that was read; the next account\'s, which has just come to that place, is not answered, and it is said', { two8, told8, places8 });
  ok(JSON.stringify(red8) === '[true,true]', '§8 RED CONTROL: heard at once, the second click answered the next account too', { red8, places8 });
  // «Hide», and «Mark all seen» on their band
  await bothAsk(); await goto('stand.html?lang=zh'); await ev(`document.getElementById('taskbar-user-todos').click()`); await seen(`document.querySelectorAll('#user-todos-popup .ut-item .ut-armed').length === 4`); await sleep(300);
  await ev(`document.querySelector('#user-todos-popup .ut-item .ut-armed').closest('.ut-band').querySelector('.ut-seen-all').click()`); await seen(`/留给你/.test([...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' '))`); const all9 = await toasts(), left9 = [Q1, Q2].map((id) => !!itemOf(id)); await shot('foryou-mark-all'); await wipe();
  await ev(`[...document.querySelectorAll('#user-todos-popup .ut-item')].find((r) => r.textContent.includes('Work Max')).querySelector('.ut-hide').click()`); await seen(`document.querySelector('.global-toast')`); const hid9 = await toasts(); await shot('foryou-hidden');
  ok(all9.includes('还有 2 个问题留给你') && left9.every(Boolean), '§8 «Mark all seen» passes the two questions by and says so', { all9, left9 });
  ok(hid9.includes('已隐藏。问题仍在“Work Max”那一行，回答前停用。') && !hid9.includes('再次出现') && !itemOf(Q1) && !!am.get(Q1).reloginAsk, '§8 …and «Hide» says where the question stays, never that it comes back', hid9);
  // §9
  const kept = async (page, w, h, mobile, finger) => { await bothAsk(); await size(w, h, mobile); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 }); await goto(`${page}?lang=zh`); await ev(`app._showAgentsDialog({ forceModal: true })`); await seen(`document.querySelector('.acct-key-row[data-id="${Q1}"] [data-relogin-answer="same"]')`); await sleep(900);
    const look = `(() => { const s = [...document.querySelectorAll('.agents-dialog-body')].at(-1), row = document.querySelector('.acct-key-row[data-id="${Q1}"]'), b = row && row.getBoundingClientRect(), o = s.getBoundingClientRect(); return { top: b && Math.round(b.top - o.top), seen: !!b && b.top < o.bottom - 20 && b.bottom > o.top + 20, scroll: Math.round(s.scrollTop) }; })()`;
    const same9 = `.acct-key-row[data-id="${Q1}"] [data-relogin-answer="same"]`; await ev(`document.querySelector(${JSON.stringify(same9)}).scrollIntoView({ block: 'center' })`); const before = await ev(look);
    if (page === 'stand.html') await shot(`form-${w}-before`); const hit9 = await aimed(same9, { touch: finger }), p9 = aimed.last.look; await sleep(100); await again(p9, finger); await seen(`document.querySelector('.acct-key-row[data-id="${Q1}"] .acct-relogin-done')`); await sleep(900); const after = await ev(look); if (page === 'stand.html') await shot(`form-${w}-after`);
    return { hit9, before, after, opened: await ev('window.__opened.length'), under: await ev(`(document.elementFromPoint(${p9.x}, ${p9.y})?.closest('button') || {}).textContent || ''`), done: (am.get(Q1).reloginDone || {}).answer || null }; };
  const ph9 = await kept('stand.html', 390, 760, true, true), wd9 = await kept('stand.html', 1280, 620, false, false), red9 = await kept('stand-red.html', 390, 760, true, true), holds = (x) => x.hit9 && x.before.scroll > 0 && x.after.seen && Math.abs(x.after.top - x.before.top) <= 2 && x.opened === 0 && x.done === 'same';
  ok(holds(ph9) && holds(wd9), '§9 an answer, tapped twice, in Manage agents on a phone and in its window: the row stands where it was, with what was answered; the second tap does nothing, and no program\'s button has come under it', { ph9, wd9 });
  ok(!red9.after.seen || red9.after.scroll < red9.before.scroll - 40, '§9 RED CONTROL: with the place not held the form goes to its top, the row out of sight', red9);
  // the side panel, where the form opens on a desktop: the list scrolls, not the form
  const inRail = async (page) => { am.reloginTakeBack(Q1); await bothAsk(); await size(900, 700, false); await goto(`${page}?lang=zh`); await ev('window.rail(320)'); const at9 = `.acct-key-row[data-id="${Q1}"] [data-relogin-answer="same"]`; await seen(`document.querySelector('${at9}')`); await sleep(900); await ev(`document.querySelector('${at9}').scrollIntoView({ block: 'center' })`);
    const look = `(() => { const s = document.getElementById('all-sessions-list'), b = document.querySelector('.acct-key-row[data-id="${Q1}"]').getBoundingClientRect(); return { top: Math.round(b.top), seen: b.top < 620 && b.bottom > 20, scroll: Math.round(s.scrollTop) }; })()`, before = await ev(look); await ev(`document.querySelector('${at9}').click()`); await seen(`document.querySelector('.acct-key-row[data-id="${Q1}"] .acct-relogin-done')`); await sleep(900); if (page === 'stand.html') await shot('form-rail-after'); return { before, after: await ev(look) }; };
  const rail9 = await inRail('stand.html'), railRed = await inRail('stand-first.html');
  ok(rail9.before.scroll > 0 && rail9.after.seen && Math.abs(rail9.after.top - rail9.before.top) <= 2 && Math.abs(railRed.after.top - railRed.before.top) > 40, '§9 …and in the side panel, where the list scrolls and not the form (red: the old end laid in the form, and the list goes to its top)', { rail9, railRed });
  // a door that leads to a machine, and a person who scrolls, while the machines have yet to answer: the next change of the accounts leaves them where they are
  const late9 = async (page) => { machines = 24; try { await goto(`${page}?lang=zh`); await ev(`localStorage.setItem('vibespace.agentsTab', 'machines')`); await ev(`app._showAgentsDialog({ forceModal: true })`); await seen(`document.querySelector('.agents-mach-acc[data-host="h-23"]')`); await sleep(600);
      const S = `[...document.querySelectorAll('.agents-dialog-body')].at(-1)`, look = `(() => { const s = ${S}, o = s.getBoundingClientRect(), b = document.querySelector('.agents-mach-acc[data-host="h-1"]').getBoundingClientRect(); return { scroll: Math.round(s.scrollTop), seen: b.top < o.bottom && b.bottom > o.top }; })()`;
      const drawn9 = async () => { await sleep(400); await seen(`document.querySelector('.agents-mach-acc[data-host="h-23"]')`); await sleep(150); };   // (its cards stand, and none has answered yet)
      await ev(`${S}.scrollTop = 99999`); await sleep(150); const end = await ev(look); await ev(`app._showAgentsFor('h-1', { forceModal: true })`); await drawn9(); const door = await ev(look); await ev(`app._agentsRefreshHook({ byItself: true })`); await drawn9(); const after = await ev(look);
      await ev(`${S}.scrollTop = 140`); await sleep(150); await ev(`app._agentsRefreshHook({ byItself: true })`); await drawn9(); const person = await ev(look); return { end, door, after, person }; } finally { machines = 0; await ev(`localStorage.removeItem('vibespace.agentsTab')`); } };
  const l9 = await late9('stand.html'), l9red = await late9('stand-first.html');
  ok(!l9.end.seen && l9.door.seen && l9.after.seen && Math.abs(l9.person.scroll - 140) <= 2 && l9red.door.seen && (!l9red.after.seen || Math.abs(l9red.person.scroll - 140) > 2), '§9 a door that led to a machine, and a person\'s own scroll, stand when the accounts change before the machines have answered (red: the first place comes back)', { l9, l9red });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await bothAsk(); await size(390, 844, true); const ph8 = {};   // (a finger's page: the touch scale's own rows)
  for (const lang of ['en', 'ja', 'zh']) { await goto(`stand.html?lang=${lang}`); await ev(`document.getElementById('mobile-nav-todos').click()`); await seen(`document.querySelectorAll('.ut-item .ut-go-door').length === 2 && document.querySelector('.ut-item .ut-go-door').getBoundingClientRect().width > 0`); await sleep(300); await shot('foryou-phone-' + lang);
    ph8[lang] = await ev(`[...document.querySelectorAll('.ut-item')].filter((r) => r.offsetParent).map((r) => { const t = r.querySelector('.ut-text'), g = r.querySelector('.ut-go-door'), a = g.getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(t); const meets = [...q.getClientRects()].some((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1); return { whole: window.drawnOf(t).replace(/\\s+/g, '') === t.textContent.replace(/\\s+/g, ''), door: g.dataset.label, meets, high: a.height, inside: a.right <= innerWidth, room: g.scrollWidth <= g.clientWidth + 1 }; })`); }
  ok(Object.values(ph8).every((l) => l.length === 2 && l.every((r) => r.whole && !r.meets && r.high >= 44 && r.inside && r.room)) && ph8.zh[0].door === '打开账号', '§8 …on a phone the closed item says its question whole, and the one button on it is the door to the account, beside the words', ph8);
  await ev(`[...document.querySelectorAll('.ut-item')].filter((r) => r.offsetParent).find((r) => r.textContent.includes('Work Max')).querySelector('.ut-go-door').click()`); const there = await seen(`(() => { const r = document.querySelector('.acct-key-row[data-id="${Q1}"]'); if (!r) return false; const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })()`); await shot('door-at-the-row');
  ok(there, '§8 the item\'s door opens Manage agents with the account\'s row in view');
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await size(900, 700, false);
  await goto('old.html?lang=zh'); await ev('window.draw()'); const secure = await ev('window.isSecureContext'); ok((await offered()).includes('重新登录'), '§3 RED CONTROL: offered on every row, one that never signed in has it too');
  await ev(`${chip(ROW)}.focus()`); await key('Enter'); await sleep(300); ok(await lines() === 0, '§4 RED CONTROL: where no key is heard, Enter on the line does nothing', await lines());
  ok(secure === false, 'the page stood on plain http all the while: what the page that pressed heard, it heard there', secure);
  ok(new Set(questions.filter((x) => x.startsWith('question'))).size === 1 && questions.includes('question,1') && !questions.includes('press,1'), 'the page says of its own question that nobody pressed it, and of a press that somebody did', [...new Set(questions)]);
  ok(errors.length === 0, 'no page exception', errors);
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e).slice(0, 600)); }
finally {
  try { if (sock) sock.close(); } catch { }
  try { if (chrome) chrome.kill('SIGKILL'); } catch { }
  srv.close(); if (srv.closeAllConnections) srv.closeAllConnections();
  console.log('PNGs: ' + PNG);
}
report('test-signin-again-chrome');
