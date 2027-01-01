#!/usr/bin/env node
// THE RESET MARK ON 2.369.433, PICTURED WHERE A PAGE CHANGES (主开发 r8033; r8865 (8): «pictures ONLY where a page a person sees changes
// against 2.369.433» — the row and the dialog are the release's own and are not pictured here; lane bl-accounts). The REAL client
// modules — the notice card (src/lib/chat-renderers.js over src/notification-senders.js noticeCardView and src/lib/account-wall-words.js
// markProofCardFacts), the created frame's toast (src/lib/session-lifecycle.js: the created branch's own line, lifted whole — it stands
// there once, or this suite stops red — and run over the created frame), Session Properties (src/lib/session-props.js openSessionProps
// over a stand-in window manager), the refresh's answer (account-wall-words refreshAnswerWords + utils showToast, as the usage meter
// says it), the roster's usage cell (src/lib/manage-agents.js) and the strip (src/lib/chat-status-bar.js) — bundled by esbuild into one
// page with the REAL public/style.css + chat.css, in a real headless Chrome, over the facts the REAL engine makes
// (scripts/lib/mark-proof-scenes.mjs: the usage-pool engine over a stand-in pool and a stand-in auto-resume: Work the default, Home
// marked reset by a person, Spare):
//   Ⓐ THE PROOF's CARDS READ BACK IN THE PAGE's LANGUAGE — a wall's proof: the «tries» card the engine wrote into its conversation, and
//      the «not tried» card it wrote when the continue's delivery answered no: a SHORT HEAD of the card's own words and the WHOLE
//      sentence, never folded, never cut; the «tries» card's time line joined as the language joins (Chinese: no space after «。»,
//      30/n) — en and zh, a desk (1200 px, the conversation 760 px wide) and a phone (390 px)
//   Ⓑ THE START ROAD's WORDS — a start bound as the mark's proof: the created frame's toast «Started on Home: you marked it reset, not
//      yet confirmed — its first turn tells.», and Session Properties › Billing › This run naming the pool on Home with the same
//      sentence under it, read whole — en and zh, a desk (1200 px) and a phone (390 px)
//   ⑥ 主开发 r8244 (3) A REFRESH THAT READ NOTHING — the toast in the page's words for a sign-in with no reading on demand and for a new
//      Claude Code being checked: no route word, no code word, NOT the error colour — en and zh, a desk and a phone
//   ⑧ 主开发 r8321 (3) / r8329 A GUESSED LIMIT SAID WHERE A PERSON LOOKS — Anthropic refused without naming a limit and the hub booked the
//      turn's family's own cap by a guess: the roster's usage cell (the REAL renderer over the REAL writer's own guessed mark: an
//      estimate beside its ring, one word in the ring's tooltip, the sentence at the head of the row's «…») and the strip's armed line, en and zh; the pool's notice in English (it is
//      English on every page — one language a sentence, r8329). Their reds are in the fast suite (test-fable-cap-pool-storm §2c (3)).
//   ⑨ 主开发 r8373 THE POOL's NOTICES IN THE PAGE's LANGUAGE — the blocked notice (with the guess) and a sign-in failure, each a REAL
//      frame (account-pool-auto's said tree: its English beside its i18n) said by the page's own noticeWords as app.js says it, en and
//      zh, a desk and a phone; zh says the WHOLE notice in Chinese, the vendor's words verbatim. Their reds: test-pool-auto (the census).
//   ⑩ 主开发 r9268 (ii) (B-87fd (3), the pool stage's cure) A PIN THAT IS A CROSS MOVE SAYS THE RESTART BEFORE THE PRESS — the pin submenu
//      as the billing switcher draws it (the REAL poolSubmenuModel rows and their words, the REAL showContextMenu) for a conversation a
//      provider's member serves: each row onto a subscription member says «moves to Anthropic — the conversation restarts», en, zh and ja.
//      Its red is in the fast suite (test-pool-placement-ui §4: the release's row says nothing)
//   RED CONTROL (law 1: judged on a witness — a plant never in force is named in the closing line, never a quiet pass): Ⓐ the renderer
//   WITHOUT the cards' page-language reader (chat-renderers' facts chain with its markProofCardFacts call anchored out, in an esbuild
//   copy; the planted counter is the witness) ⇒ the zh card folds or stays English. Ⓑ has no red here: the fast suite holds the start
//   road's reds (test-pool-mark-proof: the start scene, the created frame's bind, the toast's and the Billing row's own lines).
//   Gone with their roads (r8865: the release's press continues every stopped conversation itself): the strip's try button, the
//   dialog's try line, the second press's toast, the typed card, the riders' toast and card, the dialog for a member read only by a turn.
// PICTURES: VS_UI_SHOTS_DIR/test-pool-mark-proof-chrome (the kit's --shots) else the scratch dir: marktry-<scene>-<lang>-<width>.png
// (⑥ refresh-…, ⑧ guess-…).
// LAW 2: every position is read PAINTED (two animation frames). LAW 3: the run names its Chrome. No hub, no network, no sign-in, no
// vendor program; every /api read answers {}. Scratch: the suite's own scratch root only.
import './scratch.mjs';   // FIRST (§113): the scenes write data dirs — the re-home comes before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_QUIET, anchored } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';   // THE ONE assertion helper (B-1747): the condition FIRST, a boolean
import { markProofScenes, TITLES } from './lib/mark-proof-scenes.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-pool-mark-proof-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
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

// ── THE PRODUCT's FACTS (scripts/lib/mark-proof-scenes.mjs): the real engine over a stand-in pool and auto-resume ──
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
  const S9 = PA.poolBlockedSaid(d, { poolName: 'Pool', currentName: 'Member P' });
  const blockedFrame = { type: 'server-notice', key: 'pool-stuck-shot', level: 'warn', text: PA.enOfSaid(S9), i18n: PA.i18nOfSaid(S9) };
  const K9 = PA.POOL_NOTICE_KEYS, A9 = PA.said(K9.authStuck, { pool: 'Pool', name: 'Member W', state: PA.said(K9.authFailing, { why: { quote: 'invalid_grant: token revoked' } }) });
  const authFrame = { type: 'server-notice', key: 'pool-authfail-shot', level: 'warn', text: PA.enOfSaid(A9), i18n: PA.i18nOfSaid(A9) };
  const armed = { enabled: true, armed: true, resetsAt: R5 * 1000, cause: { scope: 'pool', soonest: { id: 'acct-p', name: 'Member P', bucket: { label: '5h', resetsAt: R5 * 1000 } }, rejector: { id: 'acct-w', name: 'Member W', ownWall: { label: 'opus', resetsAt: R * 1000, guess: 'cap' }, floor: [] } } };
  return { u, armed, blockedFrame, authFrame };
})();
if (SC.skip) { console.log(`SKIP: ${SC.skip}`); process.exit(0); }
// the engine's own English sentences (the card parser's templates, pinned equal to the engine's keys by the fast suite) and the start's
const KEY_TRIES = 'Pool "{pool}": conversation "{title}" tries {member} — you marked it reset; one turn tells.';
const KEY_NOT_DELIVERED = 'Pool "{pool}": conversation "{title}" was not tried on {member} — its continue could not be delivered. The pool decides its next turn as before.';
const KEY_TIME = 'Its continue goes at {time}.', KEY_START = 'Started on {name}: you marked it reset, not yet confirmed — its first turn tells.';
const fill = (k, p) => k.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m));
const norm = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const ttlA = ((/conversation "(.+?)" tries /.exec(String((SC.cards && SC.cards.tries) || '')) || [])[1]) || TITLES.s;   // the title as the engine named it (convName)
const PA = { pool: 'Pool', title: ttlA, member: 'Home' };
ok(!!SC.cards && SC.cards.on === 'Home' && typeof SC.cards.tries === 'string' && SC.cards.tries.startsWith(fill(KEY_TRIES, PA) + '\nIts continue goes at ') && SC.cards.notTried === fill(KEY_NOT_DELIVERED, PA) && SC.cards.said >= 2,
  `the product's facts Ⓐ: the wall placed "${ttlA}" on ${SC.cards && SC.cards.on}; the engine wrote its «tries» card, then its «not tried» card when the delivery answered no, each said as a notice too (${J(SC.cards && { tries: SC.cards.tries, notTried: SC.cards.notTried, said: SC.cards.said })})`);
ok(!!SC.start && SC.start.first === 'Home' && !!SC.start.billing.proof && SC.start.billing.proof.name === 'Home' && !!SC.start.auth.proofStart && SC.start.auth.proofStart.name === 'Home' && SC.start.auth.poolTarget === 'Home',
  `…Ⓑ: the start went to Home and was bound as the mark's proof — the created frame's billing.proof and the Billing row's proofStart name it (${J(SC.start && { first: SC.start.first, proof: SC.start.billing.proof, auth: SC.start.auth })})`);

// ── the page: the notice card, the created toast, Session Properties, the refresh's answer, the roster, the strip — one bundle ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const L = (p) => J(path.join(REPO, p));
const BAR = path.join(REPO, 'src/lib/chat-status-bar.js');
// Ⓑ the created branch's own line (src/lib/session-lifecycle.js), lifted whole: it stands once, or this suite stops red by name
const SL_SRC = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
const CREATED_LINES = SL_SRC.match(/^[ \t]*if \(msg\.billing && msg\.billing\.proof\) \{ try \{ showToast\(t\('Started on \{name\}: [^\n]*$/gm) || [];
if (CREATED_LINES.length !== 1) { ok(false, `Ⓑ the created branch's start-proof toast line stands once in src/lib/session-lifecycle.js (found ${CREATED_LINES.length}) — this suite runs that line as the page runs it`); report(); }
const CREATED_LINE = CREATED_LINES[0].trim();
const entry = `import { ChatStatusBar } from ${J(BAR)};
import { refreshAnswerWords } from ${L('src/lib/account-wall-words.js')};
import { showToast, usageDoorWords, showContextMenu } from ${L('src/lib/utils.js')};
import { poolSubmenuModel, submenuNoteWords } from ${L('src/lib/pool-priority-model.js')};
import { ChatRenderers } from ${L('src/lib/chat-renderers.js')};
import { openSessionProps } from ${L('src/lib/session-props.js')};
import { SettingsManager } from ${L('src/lib/settings.js')};
import { t } from ${L('src/lib/i18n.js')};
import { installManageAgents } from ${L('src/lib/manage-agents.js')};
import { noticeWords } from ${L('src/lib/notice-words.js')};
import { stampAt, durationMark } from ${L('src/lib/page-time.js')};
window.T = t;
const caption = (host, mark, s) => { const d = document.createElement('div'); d.className = 'acct-guess-caption'; d.style.cssText = 'font-size:12px;line-height:16px;color:var(--text-secondary);padding:4px 10px;white-space:normal'; d.textContent = mark + ' ' + s; host.appendChild(d); };
window.bootGuess = (u, width) => {   // ⑧ the roster's usage cell as Manage agents draws it (its tooltips written under it for the picture)
  const host = hostOf(width);
  class A { } installManageAgents(A, {}); const app = new A();
  host.innerHTML = '<div class="acct-guess-row" style="display:flex;align-items:center;gap:12px;padding:8px 10px;background:var(--bg-secondary);border-radius:6px"><span style="font-weight:600;min-width:90px">Member W</span>' + app._acctUsageHtml(u, null) + '</div>';
  // (row B-6631) the ring that a guess fills: its figure an estimate «≈…», one word in its tooltip; the sentence at the head of the row's «…» (data-old, program-cards.js)
  const col = [...host.querySelectorAll('.acct-donut-col')].find((c) => c.dataset.w === 'cap'), ring = col && col.querySelector('.acct-donut-about'), said = host.querySelector('.acct-usage').dataset.old || '';
  if (ring) caption(host, '◌', ring.getAttribute('title') || ''); if (said) caption(host, '▸', said);
  return { ring: ring ? ring.getAttribute('title') || '' : '', figure: col ? (col.querySelector('.acct-donut-pct') || {}).textContent || '' : '', said, rings: host.querySelectorAll('.acct-usage-donut').length };
};
window.armedLine = () => {   // ⑧ the armed chip's words (its title), written under the strip for the picture
  const c = window.sb && window.sb.element.querySelector('.chat-status-autoresume'), title = c ? (c.getAttribute('title') || '') : '';
  if (title) caption(document.getElementById('host'), '⏵', title);
  return title;
};
window.bootFrame = (msg) => { const w = noticeWords(msg, t, { when: (ms, form) => stampAt(ms, form === 'iso' ? { full: true } : undefined), dur: (ms) => durationMark(ms) }); showToast(w, { type: 'warning', duration: 600000 }); return w; };   // ⑨ as app.js says a server-notice frame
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
window.bootCard = async (card, width) => {   // Ⓐ the notice card as the conversation draws it: the real renderer, its own facts chain
  const app = await appOf(), host = hostOf(width);
  const list = document.createElement('div'); list.className = 'chat-messages'; host.appendChild(list);
  const cr = new ChatRenderers({ ws: { send() {}, onGlobal() {}, offGlobal() {} }, sessionId: 'sid-s', app, backend: 'claude', compact: false, messageList: list });
  list.appendChild(cr._renderVibespaceNotice({ peerFrom: 'VibeSpace', role: 'system' }, card));
  return true;
};
window.card = () => {
  const el = document.querySelector('.chat-vs-notice'), title = el ? el.querySelector('.chat-vs-notice-title') : null, body = el ? el.querySelector('.chat-text') : null;
  const r = el ? el.getBoundingClientRect() : null, b = body ? body.getBoundingClientRect() : null;
  return { title: title ? title.textContent.trim() : '', body: body ? body.textContent.replace(/\\s+/g, ' ').trim() : '', folded: !!(el && el.querySelector('details')), dots: !!el && /…/.test(el.textContent),
    whole: !!body && !!b && b.width > 0 && body.scrollWidth <= body.clientWidth + 1 && body.scrollHeight <= body.clientHeight + 1 && !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5 };
};
window.createdToast = (msg) => {   // Ⓑ the created branch's own line, over the created frame
  ${CREATED_LINE}
  return true;
};
window.bootProps = async (auth, title, width) => {   // Ⓑ Session Properties as its window draws it: the real openSessionProps, a stand-in window manager
  const app = await appOf(), host = hostOf(width);
  const s = { sessionId: 'sid-n1', webuiId: 'sid-n1', name: title, backend: 'claude', mode: 'chat', webuiMode: 'chat', cwd: '/home/u/notes', status: 'live', auth };
  app.sidebar = { _allSessions: [s], _getSessionStateKey: (x) => x.sessionId, getCustomName: () => null, getSessionStatus: () => null, getSessionConfig: () => ({}) };
  app.wm = { windows: new Map(), setTitle() {}, revealWindow() {}, createWindow: (o) => {
    const el = document.createElement('div'); el.className = 'sp-frame';
    el.style.cssText = 'width:' + (app.isMobile ? width : Math.min(width, (o && o.width) || 440)) + 'px;box-sizing:border-box;background:var(--bg-secondary);border-radius:var(--radius);overflow:hidden';
    const content = document.createElement('div'); el.appendChild(content); host.appendChild(el);
    const w = { id: 'w-props', element: el, content, _listenerCtl: new AbortController() }; app.wm.windows.set(w.id, w); return w; } };
  try { return !!openSessionProps(app, s); } catch (e) { return String((e && e.message) || e); }
};
window.props = () => {
  const fr = document.querySelector('.sp-frame'), q = fr ? fr.getBoundingClientRect() : null;
  const sec = fr ? [...fr.querySelectorAll('.task-detail-section')].find((x) => { const l = x.querySelector('.task-detail-label'); return !!l && l.textContent.trim() === t('Billing'); }) || null : null;
  if (sec) sec.setAttribute('data-shot', 'billing');
  const rows = sec ? [...sec.querySelectorAll('.session-detail-row')].map((r) => { const l = r.querySelector('.session-detail-label'), v = r.querySelector('.session-detail-value'), vr = v ? v.getBoundingClientRect() : null;
    return { label: l ? l.textContent.trim() : '', value: v ? v.textContent.replace(/\\s+/g, ' ').trim() : '',
      whole: !!v && !!vr && !!q && vr.width > 0 && v.scrollWidth <= v.clientWidth + 1 && v.scrollHeight <= v.clientHeight + 1 && vr.left >= q.left - 0.5 && vr.right <= q.right + 0.5 && vr.right <= innerWidth + 0.5 && vr.bottom <= innerHeight + 0.5 }; }) : [];
  return { open: !!fr, billing: !!sec, rows, width: q ? Math.round(q.width) : 0 };
};
window.bootRefresh = (answer) => {   // the meter's own call: the route's answer said through refreshAnswerWords, its type for the toast
  const w = refreshAnswerWords(answer, { t, name: 'Home', doorWords: usageDoorWords });
  showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 600000 });
  return w.text;
};
window.toastNow = () => { const els = [...document.querySelectorAll('#global-toasts .global-toast')], el = els[els.length - 1] || null, body = el ? el.querySelector('.global-toast-body') : null, r = el ? el.getBoundingClientRect() : null;
  return { text: body ? body.textContent.replace(/\\s+/g, ' ').trim() : '', cls: el ? el.className : '', whole: !!body && body.scrollWidth <= body.clientWidth + 1 && body.scrollHeight <= body.clientHeight + 1 && !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; };
window.bootPinMenu = (f) => {   // ⑩ the pin submenu's rows as showBillingSwitcher builds them (its row words through submenuNoteWords)
  const m = poolSubmenuModel({ pool: f.pool, auth: f.auth, pinId: null, live: true, applies: 'now', stateOf: () => null });
  const items = m.rows.map((r) => { const note = submenuNoteWords(r, t); return { label: (r.checked ? '✓ ' : '') + (r.act === 'auto' ? t(r.name) : r.name) + (note ? ' · ' + note : ''), title: note || undefined, action: () => {} }; });
  showContextMenu(24, 24, items); return true;
};
window.pinRows = () => [...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim());
// LAW 2: a position is read PAINTED — after two animation frames
window.painted = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(true))));
// LAW 1's witness: the planted call's counter (the red copy's renderer)
window.plants = () => ({ noFacts: window.__vsPlantNoFacts || 0 });
window.__ready = true;`;
const build = (name, plugins = []) => esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(ROOT, name + '.js'), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
await build('page');
// THE RED COPY (Ⓐ): the renderer without the cards' page-language reader — chat-renderers' facts chain with its markProofCardFacts call
// taken out (anchored: it stands once, or this throws); the planted counter is law 1's witness
const CR = path.join(REPO, 'src/lib/chat-renderers.js'), CR_SRC = fs.readFileSync(CR, 'utf8');
const FACTS_CALL = 'channelWakeFacts(body) || markProofCardFacts(body, { t });';
const FACTS_OUT = 'channelWakeFacts(body) || ((window.__vsPlantNoFacts = (window.__vsPlantNoFacts || 0) + 1), null);   /* RED CONTROL Ⓐ: the proof cards\' page-language reader taken out (the counter: its witness) */';
const noFacts = { name: 'no-card-facts', setup(b) { b.onLoad({ filter: /chat-renderers\.js$/ }, () => ({ contents: anchored(CR_SRC, FACTS_CALL, FACTS_OUT, 'the renderer without the proof cards\' reader'), loader: 'js', resolveDir: path.dirname(CR) })); } };
await build('nofacts', [noFacts]);

// ── the page server: the bundles, the real stylesheets; every /api read answers {} ──
const express = require(path.join(REPO, 'node_modules/express'));
const CSS0 = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8'), CSS1 = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8');
const web = express();
web.get('/s0.css', (req, res) => res.type('css').send(CSS0));
web.get('/s1.css', (req, res) => res.type('css').send(CSS1));
web.get('/:b.js', (req, res) => (/^(page|nofacts)$/.test(req.params.b) ? res.type('js').send(fs.readFileSync(path.join(ROOT, req.params.b + '.js'))) : res.status(404).end()));
web.all(/^\/api\//, (req, res) => res.json({}));   // every read of the page: nothing known
web.get('/', (req, res) => {
  const lang = req.query.lang === 'zh' || req.query.lang === 'ja' ? req.query.lang : 'en', w = Number(req.query.w) || 1200, pad = req.query.phone === '1' ? 0 : 12, bundle = req.query.b === 'nofacts' ? 'nofacts' : 'page';
  res.type('html').send(`<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}</script>
<link rel="stylesheet" href="/s0.css"><link rel="stylesheet" href="/s1.css">
<style>body{margin:0;background:var(--bg-root)} #stage{padding:${pad}px;width:${w + 2 * pad}px;box-sizing:border-box}</style>
</head><body><div id="stage"><div class="chat-view" style="display:block;position:relative;height:auto"><div id="host" style="position:relative"></div></div></div><script src="/${bundle}.js"></script></body></html>`);
});
const PORT = await freePort();
const server = await new Promise((r) => { const s = web.listen(PORT, '127.0.0.1', () => r(s)); });

// ── Chrome through the door (scripts/cdp-page-target.mjs): its own scratch profile, no keyring, no bus, no display ──
const CDP = await freePort();
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars',
  '--password-store=basic', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: ROOT, XDG_RUNTIME_DIR: ROOT, DISPLAY: '', DBUS_SESSION_BUS_ADDRESS: '' }, suite: 'test-pool-mark-proof-chrome' });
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
async function open(lang, S, { bundle = 'page' } = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width: S.vw, height: S.vh, deviceScaleFactor: S.dsf, mobile: S.phone });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?lang=${lang}&w=${S.w}${S.phone ? '&phone=1' : ''}&b=${bundle}` });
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
const frameOf = (sel, m = 6) => ev(`(() => { const r = document.querySelector(${J(sel)}).getBoundingClientRect(); return { x: Math.max(0, r.left - ${m}), y: Math.max(0, r.top - ${m}), width: Math.min(innerWidth, r.width + ${2 * m}), height: r.height + ${2 * m} }; })()`);
const T = (k, p = {}) => ev(`T(${J(k)}, ${J(p)})`);
/** Ⓐ a card read back by the page's own reader: its short head, the whole sentence in the page's language, never folded or cut; with
 *  `pre` (the «tries» card's time line, its words before the time) that line joined as the language joins — no space after a Chinese
 *  full stop (account-wall-words joinSaid), one after an English one */
const cardReads = (c, head, want, pre) => !!c && c.title === head && c.body.includes(want) && !c.folded && !c.dots && c.whole
  && (!pre || (c.body.includes(want + (/[。！？]$/.test(want) ? '' : ' ') + pre) && !/[。！？] /.test(c.body)));

try {
  // Ⓐ THE PROOF's CARDS — the «tries» card and the «not tried» card, read back in the page's language
  const CARDS = [['tries', SC.cards.tries, KEY_TRIES, 'Tries {member}: your reset mark', true], ['not-tried', SC.cards.notTried, KEY_NOT_DELIVERED, 'Not tried on {member}', false]];
  for (const lang of LANGS) for (const w of [1200, 390]) for (const [tag, text, key, headKey, timed] of CARDS) {
    const S = sizeOf(w), at = `Ⓐ ${tag} ${lang} ${w} px`;
    if (!ok(await open(lang, S) && (await ev(`window.bootCard(${J(text)}, ${S.phone ? w : 760})`)) === true, `${at}: the card drawn by the real renderer over the engine's own text`)) continue;
    const head = await T('VibeSpace · {what}', { what: await T(headKey, { member: 'Home' }) });
    const want = norm(await T(key, PA)), pre = timed ? norm(String(await T(KEY_TIME, { time: 'TIMEMARK' })).split('TIMEMARK')[0]) : '';
    const c = await ev('window.painted().then(() => window.card())');
    ok(cardReads(c, head, want, pre) && (lang === 'en' || want !== fill(key, PA)),
      `${at}: a short head of its own words («${c && c.title}») and the WHOLE sentence in the page's language, never folded, never cut${timed ? ', its time line joined as the language joins' : ''} («${c && c.body}»)`, { c, head, want, pre });
    ok(await shot(`marktry-card-${tag}-${lang}-${w}.png`, await frameOf('#host')), `${at}: pictured (marktry-card-${tag}-${lang}-${w}.png)`);
  }
  // Ⓑ THE START ROAD — the created frame's toast, said by the created branch's own line
  for (const lang of LANGS) for (const w of [1200, 390]) {
    const S = sizeOf(w), at = `Ⓑ toast ${lang} ${w} px`;
    if (!ok(await open(lang, S) && (await ev(`window.createdToast(${J({ type: 'created', billing: SC.start.billing })})`)) === true, `${at}: the created frame said as the created branch says it`)) continue;
    const want = norm(await T(KEY_START, { name: 'Home' }));
    const tn = await ev('window.painted().then(() => window.toastNow())');
    ok(!!tn && tn.text.includes(want) && tn.whole && !/error/.test(tn.cls) && (lang === 'en' || want !== fill(KEY_START, { name: 'Home' })),
      `${at}: «${tn && tn.text}» — the start's sentence in the page's words, whole, not the error colour (${tn && tn.cls})`, tn);
    ok(await shot(`marktry-start-toast-${lang}-${w}.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (marktry-start-toast-${lang}-${w}.png)`);
  }
  // Ⓑ …and Session Properties › Billing: «This run» names the pool on Home, the start's sentence under it, whole
  for (const lang of LANGS) for (const w of [1200, 390]) {
    const S = { ...sizeOf(w), vh: 1800 }, at = `Ⓑ billing ${lang} ${w} px`;   // a tall page: the window's Billing section stands inside the viewport its picture is taken of
    const errs0 = pageErrors.length;
    const booted = (await open(lang, S)) ? await ev(`window.bootProps(${J(SC.start.auth)}, ${J(SC.start.title)}, ${w})`) : null;
    if (!ok(booted === true, `${at}: Session Properties opened by the real openSessionProps over the Billing row's pooled identity (server.js poolAuth's shape, the engine's proofStart)`, booted)) continue;
    const want = norm(await T(KEY_START, { name: 'Home' })), thisRun = await T('This run');
    const p = await ev('window.painted().then(() => window.props())');
    const pr = p && Array.isArray(p.rows) ? p.rows.find((r) => r.value === want) : null;
    ok(!!p && p.billing && !!pr && pr.whole && p.rows.some((r) => r.label === thisRun && r.value.includes('Pool') && r.value.includes('Home')) && (lang === 'en' || want !== fill(KEY_START, { name: 'Home' })),
      `${at}: Billing › ${thisRun} names the pool on Home and the start's sentence stands under it WHOLE («${pr ? pr.value : '—'}», the window ${p && p.width} px; page errors in this scene: ${pageErrors.length - errs0})`, p);
    ok(await shot(`marktry-start-billing-${lang}-${w}.png`, await frameOf('[data-shot="billing"]')), `${at}: pictured (marktry-start-billing-${lang}-${w}.png)`);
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
  // ⑧ 主开发 r8321 (3): a guessed limit said where a person looks — the row and its ring, the armed line (en, zh); the notice (en)
  ok(!!G8.u && (G8.u.scopedWeekly || []).some((b) => /opus/i.test(b.name || '') && b.guess === 'cap'), '⑧ the REAL writer stored the guessed Opus cap with its `guess` mark', G8.u && G8.u.scopedWeekly);
  for (const lang of LANGS) {
    const S = sizeOf(1200), at = `⑧ ${lang}`;
    const g = (await open(lang, S)) ? await ev(`window.bootGuess(${J(G8.u)}, 760)`) : null;
    if (ok(!!g && g.rings >= 2, `${at}: the roster's usage cell drawn by the real renderer (${g && g.rings} rings)`, g)) {
      const noteW = await T('guessed');
      // 主开发 r8687 (1): the guess's SENTENCE is said ONCE — by the «guessed» mark's line; the ring says it in one word
      ok(g.figure === (lang === 'en' ? 'used up' : '用完') && g.ring.includes('≈100%') && g.ring.endsWith(' · ' + noteW) && (lang === 'en' ? !/a guess — Anthropic refused/.test(g.ring) && /a guess — Anthropic refused without naming a limit/.test(g.said) : !/推测——Anthropic/.test(g.ring) && /推测——Anthropic 拒绝时没有指明限额/.test(g.said)),
        `${at}: the ring says «${g.figure}», and where the pointer rests that it is an estimate, and why in one word («${g.ring.slice(-60)}»), the sentence stands once, at the head of the row's «…» («${g.said.slice(0, 160)}»)`, g);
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
    // 主开发 r8687 (2): the notice as the page says it — its frame through the page's own noticeWords (app.js): the time in the page's
    // zone and words, no seconds and no zone letter (the server's English with its ISO time is the journal's)
    if (ok(await open('en', S) && typeof (await ev(`window.bootFrame(${J(G8.blockedFrame)})`)) === 'string', `${at}: the pool's own notice shown as the page shows a server notice`)) {
      const tn = await ev('window.painted().then(() => window.toastNow())');
      ok(!!tn && /Member W \(opus 0% until [^)]*— a guess: the refusal named no limit\)/i.test(tn.text) && !/\d:\d\d:\d\d/.test(tn.text) && !/\d\dZ\b/.test(tn.text) && tn.whole, `${at}: «${tn && tn.text.slice(0, 200)}» — the guess said in its English sentence, whole, its time in the page's zone with no seconds and no zone letter`, tn);
      ok(await shot('guess-notice-en-1200.png', { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (guess-notice-en-1200.png)`);
    }
  }
  // ⑨ 主开发 r8373: the pool's notices in the page's language — the blocked notice with the guess, a sign-in failure: en and zh, a desk and a phone
  for (const lang of LANGS) for (const w of [1200, 390]) for (const [tag, frame] of [['blocked', G8.blockedFrame], ['authfail', G8.authFrame]]) {
    const S = sizeOf(w), at = `⑨ ${tag} ${lang} ${w} px`;
    if (!ok(await open(lang, S) && typeof (await ev(`window.bootFrame(${J(frame)})`)) === 'string', `${at}: the frame said by the page's own noticeWords`)) continue;
    const tn = await ev('window.painted().then(() => window.toastNow())');
    const zhOk = lang !== 'zh' || (/^池“Pool”：/.test(tn && tn.text) && !/Pool "Pool"|Out of quota|no other member|re-login or replace/.test(tn && tn.text));   // stale-pins: kept (an ABSENCE check: no English clause in the Chinese)
    const vendorOk = tag !== 'authfail' || /invalid_grant: token revoked/.test(tn && tn.text);
    const guessOk = tag !== 'blocked' || (lang === 'zh' ? /推测/.test(tn && tn.text) : /a guess: the refusal named no limit/.test(tn && tn.text));
    ok(!!tn && tn.whole && zhOk && vendorOk && guessOk && (lang !== 'en' || tag !== 'authfail' || tn.text === frame.text), `${at}: «${tn && tn.text.slice(0, 180)}» — one language, the guess said, the vendor's words verbatim, whole (an instant is the page's own words)`, tn);
    ok(await shot(`notice-${tag}-${lang}-${w}.png`, { x: 0, y: 0, width: S.vw, height: S.vh }), `${at}: pictured (notice-${tag}-${lang}-${w}.png)`);
  }
  // ⑩ 主开发 r9268 (ii): THE PIN's CROSS MOVE SAID BEFORE THE PRESS — a conversation the provider Router serves, its pool's two subscription
  // members: each row says the restart, in the page's language (en, zh, ja), pictured
  { const ANTH = { id: 'anthropic', kind: 'anthropic', label: 'Anthropic' };
    const F10 = { pool: { id: 'pool-x', name: 'Pool', current: 'acct-home', currentName: 'Home', memberOptions: [{ id: 'acct-home', name: 'Home', provider: ANTH }, { id: 'acct-work', name: 'Work', provider: ANTH }] },
      auth: { source: 'pooled', name: 'Pool', poolTarget: 'Router', poolTargetId: 'pv-router', poolTargetProvider: { id: 'pv-router', kind: 'openai-chat', label: 'Router' }, placement: 'automatic', poolDefault: 'Home' } };
    for (const lang of ['en', 'zh', 'ja']) {
      const S = sizeOf(1200), at = `⑩ the pin submenu ${lang}`;
      if (!ok(await open(lang, S) && (await ev(`window.bootPinMenu(${J(F10)})`)) === true, `${at}: the submenu drawn (the real model, the real menu)`)) continue;
      const rows = await ev('window.painted().then(() => window.pinRows())');
      const want = await T('moves to {provider} — the conversation restarts', { provider: 'Anthropic' });
      const said = Array.isArray(rows) ? rows.filter((r) => r.includes(want)) : [];
      ok(said.length === 2 && (lang === 'en' ? want === 'moves to Anthropic — the conversation restarts' : lang === 'zh' ? want === '移到 Anthropic——对话会重启' : want === 'Anthropic へ移す — 会話は再起動します'),
        `${at}: both subscription rows say «${want}» before the press (${J(rows)})`, rows);
      ok(await shot(`pin-cross-${lang}-1200.png`, await frameOf('.context-menu')), `${at}: pictured (pin-cross-${lang}-1200.png)`);
    } }
  // RED CONTROL Ⓐ — the renderer without the cards' page-language reader: the zh «tries» card folds or stays English
  if (await open('zh', sizeOf(1200), { bundle: 'nofacts' }) && (await ev(`window.bootCard(${J(SC.cards.tries)}, 760)`)) === true) {
    const c = await ev('window.painted().then(() => window.card())'), pl = await ev('window.plants()');
    const head = await T('VibeSpace · {what}', { what: await T('Tries {member}: your reset mark', { member: 'Home' }) }), want = norm(await T(KEY_TRIES, PA));
    if (!(pl && pl.noFacts >= 1)) skip(`RED CONTROL Ⓐ (the cards' reader taken out): its plant was not in force (the planted call ran ${pl && pl.noFacts} times) — not judged`);
    else ok(!!c && !cardReads(c, head, want, '') && (c.folded || c.dots || /you marked it reset; one turn tells/.test(c.title + ' ' + c.body)),
      `RED CONTROL Ⓐ: without its page-language reader the zh card folds or stays English («${c && c.title}» · «${c && String(c.body).slice(0, 160)}»; the plant ran ${pl.noFacts} times)`, { c, pl });
  } else ok(false, 'the red control Ⓐ\'s page booted');
  ok(pageErrors.length === 0, `no page error on the way (${pageErrors.length})`, pageErrors.slice(0, 3));
  console.log(`  pictures: ${SHOTS} (${pictures.length} PNGs)`);
} finally { try { cdp.close(); } catch { } try { server.close(); } catch { } try { chrome.kill('SIGKILL'); } catch { } }
if (notJudged) { console.log(`\n${counts.fail ? counts.fail + ' FAILED, ' : ''}${counts.pass} passed, ${notJudged} red control(s) not judged (named above) — not ALL PASS`); process.exit(counts.fail ? 1 : 0); }
report();
